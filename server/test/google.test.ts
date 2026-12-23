// Integracja Google z podstawionym Google: łączenie konta, szyfrowanie tokenów, Kalendarz w obie strony,
// zajętość w linku do umawiania, Gmail (zapis maili z klientami i wysyłka) oraz odłączenie.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { freshApp, client, owner } from './helpers.js';
import { seal, unseal, mime, bodyText, syncAccount, googleOn } from '../src/google.js';
import { warsaw } from '../src/routes-growth.js';

const G = 'https://g.test';
const env = await freshApp({
  googleClientId: 'g-id', googleClientSecret: 'g-secret', tokenKey: 'klucz-testowy', googlePushMs: 0,
  oauthOverride: { google: { token: `${G}/token` } }, googleApiOverride: { cal: `${G}/cal`, gmail: `${G}/gmail`, revoke: `${G}/revoke` }
});
after(() => env.close());
const A = client(env.app);
await A.post('/api/auth/register', owner);

/* ---- podstawione Google ---- */
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
const state = {
  tokens: 0, revoked: '', calls: [] as string[], fail: '' as string, inserted: [] as any[], deleted: [] as string[], sent: [] as string[],
  events: [
    { id: 'ev1', status: 'confirmed', summary: 'Demo z Anną', start: { dateTime: `${day(2)}T10:00:00+01:00` }, end: { dateTime: `${day(2)}T11:00:00+01:00` }, attendees: [{ email: owner.email, self: true, responseStatus: 'accepted' }, { email: 'anna@alfa.pl', displayName: 'Anna Nowak' }] },
    { id: 'ev2', status: 'confirmed', summary: 'Dentysta', start: { dateTime: `${day(3)}T12:00:00+01:00` }, end: { dateTime: `${day(3)}T13:00:00+01:00` } },
    { id: 'ev3', status: 'confirmed', summary: 'Wolne', transparency: 'transparent', start: { dateTime: `${day(3)}T14:00:00+01:00` }, end: { dateTime: `${day(3)}T15:00:00+01:00` } },
    { id: 'ev4', status: 'confirmed', summary: 'Kawa z nieznajomym', start: { dateTime: `${day(4)}T09:00:00+01:00` }, end: { dateTime: `${day(4)}T09:30:00+01:00` }, attendees: [{ email: 'ktos@inny.pl' }] }
  ] as any[],
  mails: {
    m1: { id: 'm1', internalDate: String(Date.now() - 3600e3), labelIds: ['INBOX'], payload: { headers: [{ name: 'From', value: 'Anna Nowak <anna@alfa.pl>' }, { name: 'To', value: owner.email }, { name: 'Subject', value: 'Pytanie o ofertę' }, { name: 'Message-ID', value: '<m1@alfa.pl>' }], mimeType: 'multipart/alternative', parts: [{ mimeType: 'text/plain', body: { data: b64('Dzień dobry, czy cena obejmuje wdrożenie?\n\n> stara wiadomość') } }] } },
    m2: { id: 'm2', internalDate: String(Date.now() - 1800e3), labelIds: ['SENT'], payload: { headers: [{ name: 'From', value: owner.email }, { name: 'To', value: 'Bartek <bartek@alfa.pl>' }, { name: 'Subject', value: 'Umowa' }, { name: 'Message-ID', value: '<m2@x>' }], mimeType: 'text/html', body: { data: b64('<p>W załączniku <b>umowa</b>.</p>') } } },
    m3: { id: 'm3', internalDate: String(Date.now()), labelIds: ['INBOX'], payload: { headers: [{ name: 'From', value: 'newsletter@sklep.pl' }, { name: 'To', value: owner.email }, { name: 'Subject', value: 'Promocja' }], mimeType: 'text/plain', body: { data: b64('Kup teraz') } } }
  } as Record<string, any>
};
const json = (o: unknown, status = 200) => new Response(o == null ? null : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: any, init: any = {}) => {
  const u = new URL(String(url));
  if (u.origin !== G) return realFetch(url, init);
  const m = init.method || 'GET', body = init.body ? String(init.body) : '';
  assert.ok(u.pathname === '/token' || u.pathname === '/revoke' || /^Bearer at-\d+$/.test(init.headers?.authorization || ''), 'wywołania API z tokenem dostępu');
  state.calls.push(`${m} ${u.pathname}${u.search}`);
  if (state.fail && `${m} ${u.pathname}`.includes(state.fail)) return json({ error: { message: 'awaria' } }, 500);
  if (u.pathname === '/token') {
    const p = new URLSearchParams(body);
    if (p.get('grant_type') === 'authorization_code') {
      assert.ok(p.get('code_verifier'), 'PKCE');
      return json({ access_token: `at-${++state.tokens}`, expires_in: 3600, refresh_token: 'rt-secret', scope: p.get('code') === 'cal' ? 'openid email https://www.googleapis.com/auth/calendar.events' : 'openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly', id_token: ['e30', b64(JSON.stringify({ email: owner.email })), 's'].join('.') });
    }
    assert.equal(p.get('refresh_token'), 'rt-secret');
    return json({ access_token: `at-${++state.tokens}`, expires_in: 3600 });
  }
  if (u.pathname === '/revoke') { state.revoked = u.searchParams.get('token') || ''; return json({}); }
  if (u.pathname === '/cal/calendars/primary/events' && m === 'GET') return json({ items: state.events });
  if (u.pathname === '/cal/calendars/primary/events' && m === 'POST') { const e = JSON.parse(body); assert.match(e.id, /^[a-v0-9]{5,1024}$/, 'identyfikator w alfabecie Google');
    if (state.inserted.some(x => x.id === e.id)) return json({ error: { message: 'duplicate' } }, 409);
    if (e.conferenceData) e.hangoutLink = 'https://meet.google.com/abc-defg-hij';
    state.inserted.push(e); return json(e); }
  if (u.pathname.startsWith('/cal/calendars/primary/events/') && m === 'PATCH') { const e = { ...JSON.parse(body), id: decodeURIComponent(u.pathname.split('/').pop()!), ...(body.includes('conferenceData') ? { hangoutLink: 'https://meet.google.com/abc-defg-hij' } : {}) }; state.inserted.push(e); return json(e); }
  if (u.pathname.startsWith('/cal/calendars/primary/events/') && m === 'DELETE') { state.deleted.push(u.pathname.split('/').pop()!); return json(null, 204); }
  if (u.pathname === '/gmail/users/me/messages') return json({ messages: Object.keys(state.mails).map(id => ({ id })) });
  if (u.pathname.startsWith('/gmail/users/me/messages/') && m === 'GET') return json(state.mails[u.pathname.split('/').pop()!]);
  if (u.pathname === '/gmail/users/me/messages/send') { state.sent.push(JSON.parse(body).raw); return json({ id: 'sent1' }); }
  return json({ error: { message: 'nieznany adres ' + u.pathname } }, 404);
}) as typeof fetch;

async function connect(code = 'all', f = 'calendar,gmail', as = A.cookie) {
  const s = await env.app.inject({ method: 'GET', url: `/api/google/connect?f=${f}`, headers: { cookie: A.cookie } });
  assert.equal(s.statusCode, 302);
  const auth = new URL(String(s.headers.location));
  const cb = await env.app.inject({ method: 'GET', url: `/api/google/callback?code=${code}&state=${encodeURIComponent(auth.searchParams.get('state')!)}`, headers: { cookie: as } });
  return { auth, location: String(cb.headers.location) };
}
const state0 = async () => (await A.get('/api/state')).json.db;
const acts = async () => (await state0()).activity;

test('szyfrowanie tokenów i budowa wiadomości', () => {
  const k = Buffer.alloc(32, 7);
  const s = seal(k, 'rt-secret');
  assert.ok(!s.includes('rt-secret'));
  assert.equal(unseal(k, s), 'rt-secret');
  assert.throws(() => unseal(Buffer.alloc(32, 8), s), 'inny klucz nie odszyfruje');
  const raw = Buffer.from(mime({ from: 'k@x.pl', fromName: 'Kamil Ł', to: 'a@y.pl', subject: 'Zażółć gęślą', text: 'Treść\nz polskimi znakami: ąę' }), 'base64url').toString('utf8');
  assert.match(raw, /^From: =\?UTF-8\?B\?/);
  assert.match(raw, /Subject: =\?UTF-8\?B\?/);
  assert.match(raw, /Content-Type: text\/plain; charset=UTF-8/);
  const enc = raw.split('\r\n\r\n')[1].replace(/\r\n/g, '');
  assert.equal(Buffer.from(enc, 'base64').toString('utf8'), 'Treść\r\nz polskimi znakami: ąę');
  assert.equal(Buffer.from(mime({ from: 'k@x.pl', fromName: '', to: 'a@y.pl\r\nBcc: zly@z.pl', subject: 's', text: '' }), 'base64url').toString().includes('\r\nBcc:'), false, 'bez wstrzykiwania nagłówków');
  assert.equal(bodyText({ mimeType: 'text/html', body: { data: b64('<p>A <b>b</b>&amp;c</p><style>x{}</style>B') } }).trim(), 'A b&c\nB');
});

test('stan bez połączenia i ochrona przed obcym stanem', async () => {
  const s = await A.get('/api/google');
  assert.equal(s.json.available, true);
  assert.equal(s.json.account, null);
  assert.equal(s.json.redirectUri, 'http://test/api/google/callback');
  const anon = await env.app.inject({ method: 'GET', url: '/api/google/connect' });
  assert.match(String(anon.headers.location), /google_error=session/);
  const bad = await env.app.inject({ method: 'GET', url: '/api/google/callback?code=x&state=obcy' });
  assert.match(String(bad.headers.location), /google_error=state/);
  assert.equal((await A.post('/api/google/sync')).status, 404);
});

test('połączenie konta: zakresy, dostęp offline, token zaszyfrowany w bazie', async () => {
  await A.post('/api/sync', { upserts: [
    { type: 'company', id: 'c1', data: { id: 'c1', name: 'Alfa', domain: 'alfa.pl' } },
    { type: 'contact', id: 'p1', data: { id: 'p1', name: 'Anna Nowak', email: 'anna@alfa.pl', company: 'c1' } },
    { type: 'deal', id: 'd1', data: { id: 'd1', name: 'Wdrożenie', company: 'c1', contacts: ['p1'], stage: 'Oferta', value: 10000, owner: owner.name } }
  ] });
  const { auth, location } = await connect();
  assert.equal(auth.searchParams.get('access_type'), 'offline');
  assert.equal(auth.searchParams.get('code_challenge_method'), 'S256');
  assert.match(auth.searchParams.get('scope')!, /calendar\.events.*gmail\.send.*gmail\.readonly/);
  assert.equal(location, 'http://test/?google=ok');
  const row = await env.db.one('SELECT * FROM google_accounts');
  assert.ok(row && !String(row.refresh_token).includes('rt-secret') && !String(row.access_token).includes('at-'), 'tokeny tylko zaszyfrowane');
  const s = await A.get('/api/google');
  assert.equal(s.json.account.email, owner.email);
  assert.equal(s.json.account.calendar, true);
  assert.equal(s.json.account.gmail, true);
});

test('Kalendarz z Google do CRM: spotkanie z kontaktem przy szansie, reszta tylko jako zajętość', async () => {
  const r = await A.post('/api/google/sync');
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const list = await acts();
  const demo = list.find((a: any) => a.gcal === 'ev1');
  assert.ok(demo, 'spotkanie z Anną w CRM');
  assert.equal(demo.obj, 'deal'); assert.equal(demo.rid, 'd1'); assert.equal(demo.type, 'appt'); assert.equal(demo.who, 'p1');
  assert.equal(demo.at, warsaw(new Date(`${day(2)}T10:00:00+01:00`)).at);
  assert.ok(!list.some((a: any) => a.gcal === 'ev2' || a.gcal === 'ev4'), 'prywatne i nieznane osoby nie trafiają do CRM');
  const busy = await env.db.all('SELECT gid, busy FROM google_events ORDER BY gid');
  assert.deepEqual(busy.map(b => [b.gid, b.busy]), [['ev1', 1], ['ev2', 1], ['ev3', 0], ['ev4', 1]]);
  /* druga synchronizacja nie dubluje, a zmiana godziny w Google aktualizuje spotkanie */
  state.events[0].start.dateTime = `${day(2)}T11:00:00+01:00`; state.events[0].end.dateTime = `${day(2)}T12:00:00+01:00`;
  await A.post('/api/google/sync');
  const again = (await acts()).filter((a: any) => a.gcal === 'ev1');
  assert.equal(again.length, 1);
  assert.equal(again[0].at, warsaw(new Date(`${day(2)}T11:00:00+01:00`)).at);
  state.events[0].status = 'cancelled';
  await A.post('/api/google/sync');
  assert.equal((await acts()).find((a: any) => a.gcal === 'ev1').cancelled, true, 'odwołane w Google = odwołane w CRM');
});

test('link do umawiania pomija zajęte godziny z Google', async () => {
  const put = await A.raw('PUT', '/api/booking', { settings: { duration: 60, buffer: 0, days: [1, 2, 3, 4, 5, 6, 7], from: '08:00', to: '18:00', notice: 0, horizon: 7, holidays: false } });
  const slots = (await client(env.app).get(`/api/public/booking/${put.json.page.id}/slots`)).json.days;
  const d3 = slots.find((d: any) => d.day === day(3));
  const at = (t: string) => warsaw(new Date(t)).at.slice(11);
  const times = d3.times.map(at);
  assert.ok(!times.includes(at(`${day(3)}T12:00:00+01:00`)), 'Dentysta blokuje 12:00');
  assert.ok(times.includes(at(`${day(3)}T14:00:00+01:00`)), 'wydarzenie oznaczone jako wolne nie blokuje');
});

test('Kalendarz z CRM do Google: nowe spotkanie, zmiana godziny i odwołanie', async () => {
  const at = `${day(5)}T09:00`, end = `${day(5)}T09:45`;
  await A.post('/api/sync', { upserts: [{ type: 'activity', id: 'ap1', data: { id: 'ap1', obj: 'deal', rid: 'd1', type: 'appt', who: 'p1', text: 'Prezentacja', at, end, by: owner.name, location: 'Biuro' } }] });
  await A.post('/api/google/sync');
  const ins = state.inserted.at(-1);
  assert.equal(ins.summary, 'Prezentacja');
  assert.equal(ins.attendees, undefined, 'bez kliknięcia klient nie dostaje zaproszenia');
  const h1 = ins.id;
  assert.equal(ins.extendedProperties.private.hermes, 'ap1');
  assert.equal(warsaw(new Date(ins.start.dateTime)).at, at, 'godzina w czasie polskim');
  let ap = (await acts()).find((a: any) => a.id === 'ap1');
  assert.equal(ap.gcal, h1);
  const n = state.inserted.length;
  await A.post('/api/google/sync');
  assert.equal(state.inserted.length, n, 'bez zmian nie wysyła ponownie');
  await A.post('/api/sync', { upserts: [{ type: 'activity', id: 'ap1', data: { ...ap, at: `${day(5)}T10:00`, end: `${day(5)}T10:45` } }] });
  await A.post('/api/google/sync');
  assert.equal(state.inserted.at(-1).id, h1, 'zmiana godziny aktualizuje to samo wydarzenie');
  ap = (await acts()).find((a: any) => a.id === 'ap1');
  await A.post('/api/sync', { upserts: [{ type: 'activity', id: 'ap1', data: { ...ap, cancelled: true } }] });
  await A.post('/api/google/sync');
  assert.deepEqual(state.deleted, [h1]);
});

test('Gmail: maile z klientami w historii, nowy kontakt z domeny firmy, bez newsletterów i duplikatów', async () => {
  const list = await acts();
  const got = list.find((a: any) => a.mid === '<m1@alfa.pl>');
  assert.ok(got, 'mail od Anny w historii');
  assert.equal(got.rid, 'p1');
  assert.match(got.text, /^Otrzymano: Pytanie o ofertę\n\nDzień dobry, czy cena obejmuje wdrożenie\?$/);
  const sent = list.find((a: any) => a.mid === '<m2@x>');
  assert.match(sent.text, /^Wysłano: Umowa\n\nW załączniku umowa\./);
  const contacts = (await state0()).contact;
  const bartek = contacts.find((c: any) => c.email === 'bartek@alfa.pl');
  assert.ok(bartek && bartek.company === 'c1', 'nowy kontakt przypisany do firmy po domenie');
  assert.ok(!contacts.some((c: any) => c.email === 'newsletter@sklep.pl'), 'obce adresy pomijane');
  const before = (await acts()).length;
  await A.post('/api/google/sync');
  assert.equal((await acts()).length, before, 'ponowna synchronizacja nie dubluje');
});

test('Gmail: wysyłka z Hermesa', async () => {
  assert.equal((await A.post('/api/google/gmail/send', { to: 'zly adres', subject: 'x', text: '' })).status, 400);
  const r = await A.post('/api/google/gmail/send', { to: 'anna@alfa.pl', subject: 'Oferta', text: 'Dzień dobry' });
  assert.equal(r.status, 200);
  const raw = Buffer.from(state.sent[0], 'base64url').toString('utf8');
  assert.match(raw, /To: anna@alfa\.pl/);
  assert.match(raw, new RegExp(`<${owner.email.replace('.', '\\.')}>`));
  assert.ok(await env.db.one("SELECT 1 AS x FROM google_seen WHERE mid = 'sent1'"), 'wysłany mail nie wróci drugi raz z synchronizacją');
});

test('tylko Kalendarz: Gmail niedostępny; wygasły dostęp; odłączenie', async () => {
  await connect('cal', 'calendar');
  const s = (await A.get('/api/google')).json.account;
  assert.equal(s.calendar, true); assert.equal(s.gmail, false);
  assert.equal((await A.post('/api/google/gmail/send', { to: 'a@b.pl', subject: 'x', text: '' })).status, 409);
  /* Google cofa dostęp: konto oznaczone, synchronizacja prosi o ponowne połączenie */
  await env.db.run("UPDATE google_accounts SET access_expires = '2000-01-01'");
  const prev = globalThis.fetch;
  globalThis.fetch = (async (url: any, init: any) => String(url) === `${G}/token` ? json({ error: 'invalid_grant' }, 400) : prev(url, init)) as typeof fetch;
  const uid = (await env.db.one('SELECT user_id FROM google_accounts'))!.user_id;
  await assert.rejects(syncAccount(env.app, uid));
  globalThis.fetch = prev;
  assert.equal((await A.get('/api/google')).json.account.status, 'expired');
  assert.equal((await A.post('/api/google/sync')).status, 409);
  assert.equal((await A.del('/api/google')).status, 200);
  assert.equal(state.revoked, 'rt-secret', 'token cofnięty w Google');
  assert.equal((await A.get('/api/google')).json.account, null);
  assert.equal(Number((await env.db.one('SELECT COUNT(*) AS n FROM google_events'))!.n), 0);
});

/* ---- 0.33: poprawki przed wdrożeniem ---- */
const appt = (id: string, o: Record<string, unknown> = {}) => ({ type: 'activity', id, data: { id, obj: 'deal', rid: 'd1', type: 'appt', who: 'p1', text: 'Prezentacja: Anna', at: `${day(6)}T09:00`, end: `${day(6)}T09:30`, by: owner.name, location: 'Biuro', ...o } });
const act = async (id: string) => (await acts()).find((a: any) => a.id === id);
const gEvent = (e: any, o: Record<string, unknown> = {}) => ({ status: 'confirmed', summary: e.summary, start: e.start, end: e.end, id: e.id, extendedProperties: e.extendedProperties, ...o });
const sync = () => A.post('/api/google/sync');

test('zgody nie dokończy inna osoba ani inna sesja', async () => {
  const before = await env.db.all('SELECT user_id, email FROM google_accounts');
  assert.match((await connect('all', 'calendar,gmail', '')).location, /google_error=session/);
  const B = client(env.app);
  await B.post('/api/auth/register', { ...owner, email: 'obcy@inna.pl', company: 'Inna' });
  assert.match((await connect('all', 'calendar,gmail', B.cookie)).location, /google_error=session/);
  assert.deepEqual(await env.db.all('SELECT user_id, email FROM google_accounts'), before);
});

test('odznaczone uprawnienia: jasny błąd zamiast pustego połączenia', async () => {
  assert.match((await connect('cal', 'gmail')).location, /google_error=scope/);
});

test('link Google Meet, zaproszenie po kliknięciu i zmiana terminu w Google', async () => {
  assert.equal((await connect()).location, 'http://test/?google=ok');
  await A.post('/api/sync', { upserts: [appt('mt1', { location: 'Google Meet' }), { type: 'deal', id: 'd1', data: { id: 'd1', name: 'Wdrożenie', company: 'c1', contacts: ['p1'], stage: 'Oferta', owner: owner.name, nextStep: 'Prezentacja: Anna', nextDate: day(6) } }] });
  await sync();
  let a = await act('mt1');
  assert.equal(a.location, 'https://meet.google.com/abc-defg-hij');
  const n = state.inserted.length;
  await sync();
  assert.equal(state.inserted.length, n, 'zapisany link nie wywołuje kolejnej zmiany');
  const inv = await A.post('/api/google/invite', { id: 'mt1' });
  assert.equal(inv.status, 200, inv.body);
  assert.equal(state.inserted.at(-1).attendees[0].email, 'anna@alfa.pl');
  assert.match(state.calls.at(-1)!, /^PATCH .*sendUpdates=all/);
  assert.equal((await A.post('/api/google/invite', { id: 'ap1' })).status, 404, 'odwołanego nie wysyła');
  a = await act('mt1');
  assert.equal(a.ginv, true);
  const ev = gEvent(state.inserted.at(-1), { start: { dateTime: new Date(`${day(7)}T11:00:00Z`).toISOString() }, end: { dateTime: new Date(`${day(7)}T11:30:00Z`).toISOString() } });
  state.events.push(ev);
  await sync();
  const moved = await act('mt1');
  assert.equal(moved.at, warsaw(new Date(`${day(7)}T11:00:00Z`)).at);
  const deal = async () => (await state0()).deal.find((d: any) => d.id === 'd1');
  assert.equal((await deal()).nextStep, 'Prezentacja: Anna', 'zmiana terminu nie rusza szansy');
  assert.ok((await acts()).some((x: any) => x.type === 'system' && /Przełożono spotkanie w Kalendarzu Google/.test(x.text)));
  /* zmiana po obu stronach naraz: wygrywa Hermes */
  ev.summary = 'Zmiana w Google';
  await A.post('/api/sync', { upserts: [{ type: 'activity', id: 'mt1', data: { ...moved, text: 'Zmiana w Hermesie' } }] });
  await sync();
  assert.equal((await act('mt1')).text, 'Zmiana w Hermesie');
  assert.equal(state.inserted.at(-1).summary, 'Zmiana w Hermesie');
  Object.assign(ev, { summary: 'Zmiana w Hermesie', status: 'cancelled' });
  await sync();
  assert.equal((await act('mt1')).cancelled, true, 'odwołane w Google = odwołane w CRM');
  const tasks = (await state0()).task.filter((t: any) => t.rid === 'd1' && !t.done);
  assert.deepEqual(tasks.map((t: any) => [t.title, t.obj, t.owner]), [['Ustalić nowy termin spotkania', 'deal', owner.name]], 'odwołanie w Google tworzy jedno zadanie');
  state.events = state.events.filter(e => e !== ev);
});

test('przerwana synchronizacja nie dubluje spotkań, a usunięte nie wracają', async () => {
  const realTx = env.db.tx;
  await A.post('/api/sync', { upserts: [appt('br1', { at: `${day(8)}T09:00`, end: `${day(8)}T09:30` })] });
  /* Google przyjął wydarzenie, a zapis identyfikatora w CRM się nie udał */
  let failNext = true;
  env.db.tx = (async (fn: any) => { if (failNext && state.inserted.some(e => e.extendedProperties?.private?.hermes === 'br1')) { failNext = false; throw new Error('baza niedostępna'); } return realTx.call(env.db, fn); }) as any;
  assert.equal((await sync()).status, 502);
  env.db.tx = realTx;
  assert.equal((await sync()).status, 200);
  const ids = new Set(state.inserted.filter(e => e.extendedProperties?.private?.hermes === 'br1').map(e => e.id));
  assert.equal(ids.size, 1, 'jedno wydarzenie w Google');
  const br = await act('br1');
  await A.post('/api/sync', { deletes: [{ type: 'activity', id: 'br1' }] });
  await sync();
  assert.ok(state.deleted.includes(br.gcal), 'usunięte w CRM znika z Google');
  /* spotkanie z Google usunięte w CRM nie wraca i zostaje w Google */
  state.events.push({ id: 'ev9', status: 'confirmed', summary: 'Rozmowa', start: { dateTime: `${day(9)}T10:00:00Z` }, end: { dateTime: `${day(9)}T10:30:00Z` }, attendees: [{ email: 'anna@alfa.pl' }] });
  await sync();
  const g = (await acts()).find((a: any) => a.gcal === 'ev9');
  assert.ok(g);
  await A.post('/api/sync', { deletes: [{ type: 'activity', id: g.id }] });
  await sync(); await sync();
  assert.ok(!(await acts()).some((a: any) => a.gcal === 'ev9'));
  assert.ok(!state.deleted.includes('ev9'));
});

test('całodniowy urlop blokuje dzień, a zajętość dla aplikacji nie zdradza nazw', async () => {
  state.events.push({ id: 'ev10', status: 'confirmed', summary: 'Urlop', start: { date: day(5) }, end: { date: day(6) } });
  await sync();
  const url = (await A.get('/api/booking')).json.page.id;
  const days = (await client(env.app).get(`/api/public/booking/${url}/slots`)).json.days;
  assert.ok(!days.some((d: any) => d.day === day(5)));
  const g = (await A.get('/api/google')).json;
  assert.ok(g.busy.length && g.busy.every((b: any) => Object.keys(b).join() === 's,e'));
});

test('Gmail: przerwana synchronizacja nie gubi maila, a treść obcych nie jest pobierana', async () => {
  const mail = (id: string, from: string) => ({ id, internalDate: String(Date.now()), labelIds: ['INBOX'], payload: { headers: [{ name: 'From', value: from }, { name: 'To', value: owner.email }, { name: 'Subject', value: 'Temat ' + id }, { name: 'Message-ID', value: `<${id}@x>` }], mimeType: 'text/plain', body: { data: b64('Treść ' + id) } } });
  Object.assign(state.mails, { m7: mail('m7', 'anna@alfa.pl'), m8: mail('m8', 'obcy@nieznany.pl') });
  state.fail = 'messages/m7';
  assert.equal((await sync()).status, 502);
  state.fail = '';
  state.calls = [];
  assert.equal((await sync()).status, 200);
  assert.equal((await acts()).filter((a: any) => a.mid === '<m7@x>').length, 1);
  assert.ok(!state.calls.some(c => /messages\/m8\?format=full/.test(c)));
});

test('dostęp cofnięty w Google: od razu „połącz ponownie”, a odłączenie nadal działa', async () => {
  const prev = globalThis.fetch;
  globalThis.fetch = (async (url: any, init: any) => {
    const u = String(url);
    if (u === `${G}/token`) return json({ error: 'invalid_grant' }, 400);
    if (u.startsWith(`${G}/revoke`)) return json({ error: 'invalid_token' }, 400);
    return u.startsWith(G) ? json({ error: { message: 'Invalid Credentials' } }, 401) : prev(url, init);
  }) as typeof fetch;
  try {
    const r = await sync();
    assert.equal(r.status, 502); assert.match(r.json.message, /Połącz konto ponownie/);
    assert.equal((await A.get('/api/google')).json.account.status, 'expired');
    assert.equal((await A.del('/api/google')).status, 200);
    assert.equal((await A.get('/api/google')).json.account, null);
  } finally { globalThis.fetch = prev; }
  assert.equal((await connect()).location, 'http://test/?google=ok', 'ponowne połączenie');
  await sync();
});

test('do CRM trafiają tylko klienci: nie dostawca, nie prywatne wydarzenie, nie automat', async () => {
  const mail = (id: string, from: string) => ({ id, internalDate: String(Date.now()), labelIds: ['INBOX'], payload: { headers: [{ name: 'From', value: from }, { name: 'To', value: owner.email }, { name: 'Subject', value: 'Temat ' + id }, { name: 'Message-ID', value: `<${id}@x>` }], mimeType: 'text/plain', body: { data: b64('Treść ' + id) } } });
  const ev = (id: string, h: string, emails: string[], o = {}) => ({ id, status: 'confirmed', summary: 'Nazwa ' + id, start: { dateTime: `${day(11)}T${h}:00:00Z` }, end: { dateTime: `${day(11)}T${h}:30:00Z` }, attendees: emails.map(email => ({ email })), ...o });
  await A.post('/api/sync', { upserts: [
    { type: 'company', id: 'c5', data: { id: 'c5', name: 'Biuro', domain: 'biuro.pl' } },
    { type: 'contact', id: 'p5', data: { id: 'p5', name: 'Księgowa', email: 'ewa@biuro.pl', company: 'c5' } },
    { type: 'company', id: 'c6', data: { id: 'c6', name: 'Projektowa', domain: 'projektowa.pl' } },
    { type: 'project', id: 'pr6', data: { id: 'pr6', name: 'Wdrożenie', company: 'c6', status: 'Aktywny' } },
    { type: 'contact', id: 'p7', data: { id: 'p7', name: 'Jan', email: 'jan@gmail.com' } },
    { type: 'lead', id: 'l7', data: { id: 'l7', name: 'Jan', contacts: ['p7'], status: 'Odrzucony' } }
  ] });
  Object.assign(state.mails, { k1: mail('k1', 'ewa@biuro.pl'), k2: mail('k2', 'nowy@biuro.pl'), k3: mail('k3', 'ola@projektowa.pl'), k4: mail('k4', 'noreply@projektowa.pl'), k5: mail('k5', 'jan@gmail.com') });
  state.events.push(ev('ek1', '08', ['ewa@biuro.pl']), ev('ek2', '10', ['anna@alfa.pl'], { visibility: 'private' }), ev('ek3', '12', ['ewa@biuro.pl', 'anna@alfa.pl']));
  state.calls = [];
  assert.equal((await sync()).status, 200);
  const list = await acts(), mids = list.map((a: any) => a.mid), gids = list.map((a: any) => a.gcal);
  assert.deepEqual(['k1', 'k2', 'k3', 'k4', 'k5'].filter(k => mids.includes(`<${k}@x>`)), ['k3'], 'tylko firma z projektem');
  assert.ok(!state.calls.some(c => /messages\/k[1245]\?format=full/.test(c)), 'treść pozostałych nie jest pobierana');
  assert.deepEqual(['ek1', 'ek2', 'ek3'].filter(k => gids.includes(k)), ['ek3']);
  assert.equal(list.find((a: any) => a.gcal === 'ek3').who, 'p1', 'klient nie musi być pierwszym gościem');
  const emails = (await state0()).contact.map((c: any) => c.email);
  assert.ok(emails.includes('ola@projektowa.pl') && !emails.includes('nowy@biuro.pl') && !emails.includes('noreply@projektowa.pl'));
  assert.equal((await env.db.all("SELECT gid FROM google_events WHERE gid IN ('ek1', 'ek2') AND busy = 1")).length, 2, 'godziny nadal zajęte');
  /* nowy lead: od teraz jego spotkania i nowe maile się zapisują; spotkanie, które już jest w CRM, nie zmienia nazwy po oznaczeniu jako prywatne */
  Object.assign(state.events.find(e => e.id === 'ek3'), { visibility: 'private', summary: 'Tajne' });
  state.mails.k6 = mail('k6', 'ewa@biuro.pl');
  await A.post('/api/sync', { upserts: [{ type: 'lead', id: 'l5', data: { id: 'l5', name: 'Biuro', company: 'c5', status: 'Nowy' } }] });
  await sync();
  const after = await acts();
  assert.ok(after.some((a: any) => a.mid === '<k6@x>') && after.some((a: any) => a.gcal === 'ek1'));
  assert.equal(after.find((a: any) => a.gcal === 'ek3').text, 'Nazwa ek3');
});

test('rezerwacja z linku: Google zaprasza klienta, a odwołanie kasuje wydarzenie', async () => {
  const page = (await A.get('/api/booking')).json.page.id;
  const days = (await client(env.app).get(`/api/public/booking/${page}/slots`)).json.days;
  const start = days.at(-1).times.at(-1);
  const r = await client(env.app).post(`/api/public/booking/${page}`, { start, name: 'Anna Nowak', email: 'anna@alfa.pl', phone: '501502503' });
  assert.equal(r.status, 200, r.body);
  await sync();
  const a = (await acts()).find((x: any) => x.bookingId && !x.cancelled);
  assert.equal(state.inserted.at(-1).attendees[0].email, 'anna@alfa.pl');
  assert.ok(state.calls.some(c => /^POST .*events\?sendUpdates=all/.test(c)));
  await A.post(`/api/bookings/${a.bookingId}/cancel`);
  await sync();
  assert.ok(state.deleted.includes(a.gcal));
});

test('zmiana w CRM trafia do Google sama, a podgląd nie synchronizuje', async () => {
  env.app.cfg.googlePushMs = 10;
  await A.post('/api/sync', { upserts: [appt('au1', { at: `${day(10)}T09:00`, end: `${day(10)}T09:30` })] });
  for (let i = 0; i < 100 && !state.inserted.some(e => e.extendedProperties?.private?.hermes === 'au1'); i++) await new Promise(ok => setTimeout(ok, 20));
  env.app.cfg.googlePushMs = 0;
  assert.ok(state.inserted.some(e => e.extendedProperties?.private?.hermes === 'au1'));
  await new Promise(ok => setTimeout(ok, 50));
  await env.db.run("UPDATE memberships SET role = 'viewer' WHERE user_id = (SELECT user_id FROM google_accounts)");
  const u = await env.db.one('SELECT user_id FROM google_accounts');
  assert.equal(await syncAccount(env.app, u!.user_id), null);
});

test('PostgreSQL bez TOKEN_KEY: integracja wyłączona', () => {
  const base = { ...env.app.cfg, databaseUrl: 'postgres://x' };
  assert.equal(googleOn({ ...base, tokenKey: '' }), false);
  assert.equal(googleOn(base), true);
});

test('polityka prywatności jest publiczna i podaje kontakt z konfiguracji', async () => {
  const e = await freshApp({ privacyContact: 'dane@firma.pl<b>' });
  try {
    const r = await e.app.inject({ url: '/prywatnosc' });
    assert.equal(r.statusCode, 200);
    assert.match(r.body, /Limited Use/);
    assert.ok(r.body.includes('mailto:dane@firma.pl&lt;b&gt;'), 'kontakt jest escapowany');
  } finally { await e.close(); }
});
