// H-07: limity prób, adres klienta za proxy i odpowiedzi, które nie zdradzają istnienia konta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshApp, client, owner } from './helpers.js';
import { memoryMailer } from '../src/mail.js';

const H = (ip?: string) => ({ 'x-hermes': '1', ...(ip ? { 'x-forwarded-for': ip } : {}) });
const bad = { email: owner.email, password: 'zle-haslo-123' };

test('zmiana X-Forwarded-For nie omija limitu logowania', async () => {
  const env = await freshApp();
  try {
    await client(env.app).post('/api/auth/register', owner);
    const got: number[] = [];
    for (let i = 0; i < 14; i++) got.push((await client(env.app).raw('POST', '/api/auth/login', bad, H(`203.0.113.${i}`))).status);
    assert.deepEqual(got, [...Array(10).fill(401), ...Array(4).fill(429)]);
  } finally { await env.close(); }
});

test('za zaufanym proxy limit widzi prawdziwy adres klienta', async () => {
  const env = await freshApp({ trustProxy: 'loopback' });
  try {
    await client(env.app).post('/api/auth/register', owner);
    const login = (ip: string, body: object) => client(env.app).raw('POST', '/api/auth/login', body, H(ip));
    for (let i = 0; i < 10; i++) assert.equal((await login('203.0.113.1', bad)).status, 401);
    assert.equal((await login('203.0.113.1', { email: owner.email, password: owner.password })).status, 429);
    assert.equal((await login('203.0.113.2', { email: owner.email, password: owner.password })).status, 200, 'inny adres loguje się normalnie');
    /* klient dopisuje własny wpis na początku nagłówka: liczy się adres dodany przez proxy */
    assert.equal((await login('198.51.100.9, 203.0.113.1', bad)).status, 429);
  } finally { await env.close(); }
});

test('limit na adres i limit na konto z wielu adresów', async () => {
  const env = await freshApp({ trustProxy: 'loopback' });
  try {
    const login = (ip: string, email: string) => client(env.app).raw('POST', '/api/auth/login', { email, password: 'zle-haslo-123' }, H(ip));
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await login('203.0.113.7', `osoba${i}@firma.pl`)).status;
    assert.equal(last, 429, 'jeden adres, wiele kont');
    for (let i = 0; i < 51; i++) last = (await login(`198.51.100.${i}`, owner.email)).status;
    assert.equal(last, 429, 'jedno konto, wiele adresów');
  } finally { await env.close(); }
});

test('reset hasła odpowiada tak samo dla każdego adresu i ma limit', async () => {
  const mailer = memoryMailer();
  const env = await freshApp({ dev: false }, { mailer });
  try {
    await client(env.app).post('/api/auth/register', owner);
    const before = mailer.outbox.length, C = client(env.app);
    const yes = await C.post('/api/auth/reset/request', { email: owner.email }), no = await C.post('/api/auth/reset/request', { email: 'nikt@firma.pl' });
    assert.equal(yes.status, 200); assert.deepEqual([no.status, no.json], [yes.status, yes.json]);
    for (let i = 0; i < 8; i++) assert.equal((await C.post('/api/auth/reset/request', { email: owner.email })).status, 200);
    assert.equal(mailer.outbox.slice(before).filter(m => /hasło/.test(m.subject)).length, 3, 'najwyżej 3 maile na konto');
    assert.equal((await C.post('/api/auth/reset/request', { email: owner.email })).status, 429);
  } finally { await env.close(); }
});

test('rejestracja i 2FA mają limit, a konto bez hasła daje zwykłą odmowę', async () => {
  const env = await freshApp();
  try {
    const A = client(env.app);
    await A.post('/api/auth/register', owner);
    await A.post('/api/auth/2fa/setup');
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await A.post('/api/auth/2fa/enable', { code: 'xxxxxx' })).status;
    assert.equal(last, 429);
    await env.db.run('UPDATE users SET password_hash = ? WHERE email = ?', ['', owner.email]);
    assert.equal((await client(env.app).post('/api/auth/login', { email: owner.email, password: owner.password })).status, 401);
    for (let i = 0; i < 20; i++) last = (await client(env.app).post('/api/auth/register', { ...owner, email: `f${i}@firma.pl` })).status;
    assert.equal(last, 429);
  } finally { await env.close(); }
});
