// Poprawki po audycie z grudnia 2026: adresy wychodzące, sprawdzanie rekordów, akceptacja oferty, przekierowanie formularza.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { allowedUrl, isPublicIp, postPublic, publicLookup } from '../src/outbound.js';
import { freshApp, client, owner } from './helpers.js';

const env = await freshApp({ dev: false });
after(() => env.close());
const A = client(env.app);
await A.post('/api/auth/register', owner);
const state = async () => (await A.get('/api/state')).json.db;
const put = async (type: string, data: any, was: any = null) => (await A.post('/api/sync', { upserts: [{ type, id: data.id, data, was }] })).json;

test('adres publiczny i wewnętrzny', async () => {
  for (const ip of ['8.8.8.8', '2606:4700::1111']) assert.ok(isPublicIp(ip), ip);
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.5', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::', 'abc']) assert.ok(!isPublicIp(ip), ip);
  assert.ok(allowedUrl('https://hooks.zapier.com/a'));
  for (const u of ['http://hooks.zapier.com', 'https://localhost', 'https://app', 'https://db.internal', 'https://2130706433', 'https://0x7f.1', 'https://[::1]/', 'https://[::ffff:7f00:1]/', 'https://user:pass@example.com', 'nic']) assert.ok(!allowedUrl(u), u);
  await assert.rejects(postPublic('https://127.0.0.1/', {}, '{}'));
  const err = await new Promise<any>(r => publicLookup('localhost', {}, e => r(e)));
  assert.equal(err?.code, 'EBLOCKED', 'nazwa wskazująca na sieć wewnętrzną jest odrzucona przy połączeniu');
});

test('webhook na adres wewnętrzny nie zapisuje się', async () => {
  for (const url of ['https://127.0.0.1/x', 'https://169.254.169.254/', 'https://postgres:5432/']) assert.equal((await A.post('/api/org/webhooks', { url, events: ['deal.won'] })).status, 400, url);
  assert.equal((await A.post('/api/org/webhooks', { url: 'https://hooks.zapier.com/abc', events: ['deal.won'] })).status, 200);
});

test('serwer odrzuca rekord z błędnym polem, a poprawne zapisuje', async () => {
  const good = { id: 'd1', name: 'Wdrożenie', stage: 'Oferta', value: 1000, contacts: ['p1'], close: '2027-01-10', owner: owner.name };
  assert.deepEqual((await put('deal', good)).rejected, []);
  for (const [k, v] of [['value', 'abc'], ['value', -5], ['stage', { a: 1 }], ['close', 'jutro'], ['contacts', 'p1'], ['name', 7]] as const) {
    const r = await put('deal', { ...good, [k]: v }, { [k]: (good as any)[k] });
    assert.deepEqual(r.rejected, [{ type: 'deal', id: 'd1', reason: 'invalid', field: k }], k);
  }
  assert.deepEqual((await put('lead', { id: 'l1', name: 'Lead', value: '', contacts: [], close: null })).rejected, [], 'puste pola są dozwolone');
  assert.equal((await state()).deal[0].value, 1000);
});

test('stary błędny zapis nie blokuje zmiany innego pola', async () => {
  const org = (await env.db.one('SELECT id FROM orgs'))!.id;
  await env.db.run("INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, 'deal', 'old', ?, NULL, ?, NULL, 0)", [org, JSON.stringify({ id: 'old', name: 'Stara', stage: 'Nowe', value: '500 zł' }), new Date().toISOString()]);
  assert.deepEqual((await put('deal', { id: 'old', name: 'Stara', stage: 'Oferta', value: '500 zł' }, { stage: 'Nowe' })).rejected, []);
});

test('akceptacja oferty: ostatni otwarty etap i jedno zadanie na dziś', async () => {
  const offer = async (dealId: string) => new URL((await A.post('/api/offers', { dealId, buyer: { name: 'Alfa' }, items: [{ name: 'Licencja', qty: 1, price: 100, discount: 0, vat: 23 }] })).json.url).pathname.split('/').pop();
  const accept = (id: any) => env.app.inject({ method: 'POST', url: `/api/public/offers/${id}/accept`, payload: { name: 'Anna Nowak' } });
  const id = await offer('d1');
  const codes = (await Promise.all([accept(id), accept(id)])).map(r => r.statusCode).sort();
  assert.deepEqual(codes, [200, 409], 'dwa kliknięcia to jedna akceptacja');
  let s = await state();
  const d = s.deal.find((x: any) => x.id === 'd1'), tasks = s.task.filter((t: any) => t.rid === 'd1');
  assert.equal(d.stage, 'Negocjacje');
  assert.match(d.stageAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(tasks.length, 1);
  assert.ok(/zaakceptowana/.test(tasks[0].title) && tasks[0].owner === owner.name && !tasks[0].done && tasks[0].due === d.stageAt);

  await put('deal', { id: 'd2', name: 'Wygrana', stage: 'Wygrana', value: 5, owner: owner.name });
  assert.equal((await accept(await offer('d2'))).statusCode, 200);
  s = await state();
  assert.equal(s.deal.find((x: any) => x.id === 'd2').stage, 'Wygrana', 'zamknięta szansa nie wraca do lejka');
  assert.equal(s.task.filter((t: any) => t.rid === 'd2').length, 0);
});

test('własne etapy: przejście do ostatniego z nich', async () => {
  await A.post('/api/sync', { settings: { stages: [{ name: 'Start', prob: 10 }, { name: 'Umowa', prob: 90 }] } });
  await put('deal', { id: 'd3', name: 'Trzecia', stage: 'Start', value: 5, owner: owner.name });
  const url = (await A.post('/api/offers', { dealId: 'd3', buyer: { name: 'Alfa' }, items: [{ name: 'A', qty: 1, price: 1, discount: 0, vat: 23 }] })).json.url;
  await env.app.inject({ method: 'POST', url: `/api/public/offers/${url.split('/').pop()}/accept`, payload: { name: 'Anna Nowak' } });
  assert.equal((await state()).deal.find((x: any) => x.id === 'd3').stage, 'Umowa');
});

test('formularz przekierowuje tylko w domenie, z której wysłano zgłoszenie', async () => {
  const url = new URL((await A.post('/api/org/forms')).json.url).pathname;
  const send = (headers: Record<string, string>) => env.app.inject({ method: 'POST', url, headers: { accept: 'text/html', ...headers }, payload: { name: 'Jan', redirect: 'https://beta.pl/dzieki' } });
  assert.equal((await send({ origin: 'https://www.beta.pl' })).statusCode, 303);
  for (const h of [{ origin: 'https://inna.pl' }, { origin: 'null' }, { referer: 'https://inna.pl/x' }] as Record<string, string>[]) {
    const r = await send(h);
    assert.equal(r.statusCode, 200); assert.ok(r.body.includes('Dziękujemy'));
  }
});
