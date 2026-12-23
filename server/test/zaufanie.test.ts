// Testy wersji 0.30 „Zaufanie”: potwierdzony zapis nie ginie, limity prób działają, oferta ma właściwą walutę.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { proxyTrust } from '../src/config.js';
import { freshApp, client, owner } from './helpers.js';

const env = await freshApp({ anthropicKey: 'test-key' });
after(() => env.close());
const A = client(env.app);
await A.post('/api/auth/register', owner);
const deal = async (id: string) => (await A.get('/api/state')).json.db.deal.find((d: any) => d.id === id);
const base = { id: 'd1', name: 'Wdrożenie', value: 1000, stage: 'Nowa', nextStep: 'Telefon' };

test('dwie osoby zmieniają różne pola tej samej szansy: zostają obie zmiany', async () => {
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd1', data: base, was: null }] });
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd1', data: { ...base, value: 5000 }, was: { value: 1000 } }] });
  const r = await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd1', data: { ...base, stage: 'Oferta' }, was: { stage: 'Nowa' } }] });
  assert.deepEqual(r.json.conflicts, []);
  const d = await deal('d1');
  assert.equal(d.value, 5000); assert.equal(d.stage, 'Oferta');
});

test('to samo pole: wygrywa późniejszy zapis, a serwer zgłasza konflikt', async () => {
  const r = await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd1', data: { ...base, value: 7000 }, was: { value: 1000 } }] });
  assert.deepEqual(r.json.conflicts, [{ type: 'deal', id: 'd1', fields: ['value'] }]);
  assert.equal((await deal('d1')).value, 7000);
});

test('usunięte pole znika, a ponowienie tego samego zapisu nie jest konfliktem', async () => {
  const { nextStep, ...data } = await deal('d1');
  const u = { upserts: [{ type: 'deal', id: 'd1', data, was: { nextStep } }] };
  await A.post('/api/sync', u);
  assert.equal('nextStep' in (await deal('d1')), false);
  assert.deepEqual((await A.post('/api/sync', u)).json.conflicts, []);
});

test('ponowione dodanie rekordu nie kasuje pól dopisanych w międzyczasie', async () => {
  const data = { id: 'd2', name: 'Nowa szansa', value: 10 };
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd2', data, was: null }] });
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd2', data: { ...data, nextStep: 'Oferta' }, was: { nextStep: null } }] });
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd2', data, was: null }] });
  assert.equal((await deal('d2')).nextStep, 'Oferta');
});

test('dane usunięte na podstawie RODO nie wracają ze starej karty', async () => {
  const data = { id: 'p1', name: 'Jan Testowy', email: 'jan@example.com' };
  await A.post('/api/sync', { upserts: [{ type: 'contact', id: 'p1', data, was: null }] });
  assert.equal((await A.del('/api/gdpr/contacts/p1')).status, 200);
  const r = await A.post('/api/sync', { upserts: [{ type: 'contact', id: 'p1', data: { ...data, name: 'Jan' }, was: { name: 'Jan Testowy' } }] });
  assert.equal(r.json.rejected[0].reason, 'erased');
  assert.ok(!(await A.get('/api/state')).json.db.contact.some((c: any) => c.id === 'p1'));
});

test('SQLite: wycofana transakcja nie zabiera zapisów innych żądań', async () => {
  const db = await openDb({ sqlitePath: ':memory:' });
  await db.run('CREATE TABLE x (v TEXT)');
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  const failing = db.tx(async t => { await t.run("INSERT INTO x VALUES ('A')"); await wait(30); throw new Error('A pada'); }).catch(() => {});
  await wait(5);
  await Promise.all([db.tx(t => t.run("INSERT INTO x VALUES ('B')")), db.run("INSERT INTO x VALUES ('C')")]);
  await failing;
  assert.deepEqual((await db.all('SELECT v FROM x ORDER BY v')).map(r => r.v), ['B', 'C']);
  /* zapytania z wnętrza transakcji, także przez główny obiekt i zagnieżdżone, nie blokują się */
  await db.tx(async t => { await db.run("INSERT INTO x VALUES ('D')"); await t.tx(u => u.run("INSERT INTO x VALUES ('E')")); await db.tx(u => u.run("INSERT INTO x VALUES ('F')")); });
  assert.equal((await db.all('SELECT v FROM x')).length, 5);
  await db.close();
});

test('limitu logowania nie da się obejść nagłówkiem X-Forwarded-For', async () => {
  const codes: number[] = [];
  for (let i = 0; i < 12; i++) codes.push((await A.raw('POST', '/api/auth/login', { email: 'ofiara@example.com', password: 'zle' }, { 'x-hermes': '1', 'x-forwarded-for': `203.0.113.${i}` })).status);
  assert.deepEqual(codes.slice(9), [401, 429, 429]);
});

test('za zaufanym proxy każdy klient ma własny limit', async () => {
  assert.equal(proxyTrust(''), false); assert.equal(proxyTrust('false'), false); assert.equal(proxyTrust('true'), 'loopback,uniquelocal');
  const { buildApp } = await import('../src/app.js');
  const app = await buildApp({ trustProxy: 'loopback' }, { db: env.db, logger: false });
  const c = client(app);
  const login = (ip: string) => c.raw('POST', '/api/auth/login', { email: 'ofiara@example.com', password: 'zle' }, { 'x-hermes': '1', 'x-forwarded-for': ip });
  for (let i = 0; i < 11; i++) await login('203.0.113.1');
  assert.equal((await login('203.0.113.1')).status, 429);
  assert.equal((await login('203.0.113.2')).status, 401);
  /* adres dopisany przez klienta stoi przed adresem od proxy i nie ma znaczenia */
  assert.equal((await login('198.51.100.7, 203.0.113.1')).status, 429);
  await app.close();
});

test('oferta w euro nie pokazuje złotych', async () => {
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'd3', data: { id: 'd3', name: 'Export', value: 100, currency: 'EUR', items: [{ name: 'Audyt', qty: 1, unit: 'szt.', price: 100, vat: 23 }] }, was: null }] });
  const o = await A.post('/api/offers', { dealId: 'd3', cur: 'EUR', items: [{ name: 'Audyt', qty: 1, unit: 'szt.', price: 100, vat: 23 }] });
  const page = await A.get(new URL(o.json.url).pathname);
  assert.match(page.body, /100,00\u00a0€/); assert.doesNotMatch(page.body, /\d\u00a0zł/);
});

test('AI: serwer przekazuje powód zakończenia i daje miejsce na myślenie', async () => {
  const real = globalThis.fetch; let sent: any;
  globalThis.fetch = (async (_u: any, init: any) => { sent = JSON.parse(init.body); return new Response(JSON.stringify({ stop_reason: 'max_tokens', content: [{ type: 'text', text: 'Dzień dob' }] }), { status: 200 }); }) as any;
  try {
    const r = await A.post('/api/ai/messages', { messages: [{ role: 'user', content: 'Hej' }], max_tokens: 16000 });
    assert.deepEqual(r.json, { text: 'Dzień dob', stop: 'max_tokens' }); assert.equal(sent.max_tokens, 16000);
  } finally { globalThis.fetch = real; }
});
