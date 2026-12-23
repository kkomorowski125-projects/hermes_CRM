// Integracja Google w aplikacji: Ustawienia, zajęte godziny, zaproszenie, odwołanie z potwierdzeniem i wysyłka z Gmaila.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { freshApp, client, owner } from './helpers.js';

const HTML = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.html'), 'utf8');
const G = 'https://g.test';
const env = await freshApp({ googleClientId: 'g-id', googleClientSecret: 'g-secret', tokenKey: 'k', googlePushMs: 0, oauthOverride: { google: { token: `${G}/token` } }, googleApiOverride: { cal: `${G}/cal`, gmail: `${G}/gmail`, revoke: `${G}/revoke` } });
const opened: any[] = [];
after(async () => { opened.forEach(w => w.close()); await env.close(); });
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
async function until(fn: () => unknown, what: string, ms = 3000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return; await tick(); }
  throw new Error('Nie doczekano: ' + what);
}

/** Kolejka zmian w pamięci zamiast IndexedDB. */
function memoryOutbox() {
  const map = new Map<string, unknown>(), clone = (v: unknown) => v == null ? v : JSON.parse(JSON.stringify(v));
  return {
    async get(k: string) { return map.has(k) ? clone(map.get(k)) : null; }, async put(k: string, v: unknown) { map.set(k, clone(v)); }, async del(k: string) { map.delete(k); },
    async list(prefix = '') { return [...map.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => clone(v)); }
  };
}

/** Otwiera aplikację jak przeglądarka z ciasteczkiem danej osoby (pusty = niezalogowany). */
function browser(cookie: string, search = '') {
  const errs: string[] = [];
  let jar = cookie;
  const store = memoryOutbox();
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously', url: 'http://localhost/' + search, pretendToBeVisual: true,
    beforeParse(w: any) {
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
      w.HermesOutbox = store;
      w.fetch = async (url: string, req: any = {}) => {
        const res = await env.app.inject({ method: req.method || 'GET', url, payload: req.body, headers: { ...(req.headers || {}), ...(jar ? { cookie: jar } : {}) } });
        const sc = res.headers['set-cookie'];
        if (sc) { const v = (Array.isArray(sc) ? sc[0] : sc).split(';')[0]; jar = v.endsWith('=') ? '' : v; }
        return { ok: res.statusCode < 400, status: res.statusCode, headers: { get: (k: string) => String(res.headers[k.toLowerCase()] || '') }, json: async () => JSON.parse(res.body) };
      };
    }
  });
  const w = dom.window as any;
  opened.push(w);
  w.addEventListener('error', (e: any) => errs.push(e.message));
  return { w, d: w.document as Document, E: (s: string) => w.eval(s), errs, close: () => w.close() };
}


/* ---- podstawione Google ---- */
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const calls: { m: string; url: URL; body: any }[] = [];
const events = new Map<string, any>();
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: any, init: any = {}) => {
  const u = new URL(String(url));
  if (u.origin !== G) return realFetch(url, init);
  const m = init.method || 'GET', json = (o: unknown, status = 200) => new Response(o == null ? null : JSON.stringify(o), { status });
  if (u.pathname === '/token') return json({ access_token: 'at', expires_in: 3600, refresh_token: 'rt', scope: 'openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly', id_token: ['e30', Buffer.from(JSON.stringify({ email: owner.email })).toString('base64url'), 's'].join('.') });
  const body = init.body ? JSON.parse(String(init.body)) : null;
  calls.push({ m, url: u, body });
  if (u.pathname === '/revoke') return json({});
  if (u.pathname.endsWith('/messages/send')) return json({ id: 's1' });
  if (u.pathname.endsWith('/messages')) return json({ messages: [] });
  if (m === 'GET') return json({ items: [...events.values()] });
  const id = body?.id || u.pathname.split('/').pop()!;
  if (m === 'DELETE') { events.delete(id); return json(null, 204); }
  const e = { ...(events.get(id) || {}), ...body, id, ...(body.conferenceData ? { hangoutLink: 'https://meet.google.com/abc-defg-hij' } : {}) };
  events.set(id, e); return json(e);
}) as typeof fetch;

const A = client(env.app);
await A.post('/api/auth/register', owner);
await A.post('/api/sync', { upserts: [
  { type: 'company', id: 'c1', data: { id: 'c1', name: 'Alfa', domain: 'alfa.pl' } },
  { type: 'contact', id: 'p1', data: { id: 'p1', name: 'Anna Nowak', email: 'anna@alfa.pl', company: 'c1' } },
  { type: 'deal', id: 'd1', data: { id: 'd1', name: 'Wdrożenie', company: 'c1', contacts: ['p1'], stage: 'Oferta', value: 10000, owner: owner.name } }
] });
const click = (b: ReturnType<typeof browser>, sel: string) => { const el = b.d.querySelector(sel); assert.ok(el, 'jest ' + sel); el!.dispatchEvent(new b.w.MouseEvent('click', { bubbles: true, cancelable: true })); };
async function open(search = '') { const b = browser(A.cookie, search); await until(() => b.E('SRV.s && SRV.google'), 'sesja i stan Google'); return b; }
/** Czeka na zapytania w tle, sprawdza błędy i zamyka kartę. */
async function done(b: ReturnType<typeof browser>) { await until(() => !b.E('SRV.busy || SRV.unsent || SRV.captureDirty'), 'koniec zapisu'); await tick(250); assert.deepEqual(b.errs, []); b.close(); }
async function connect() {
  const s = await env.app.inject({ method: 'GET', url: '/api/google/connect', headers: { cookie: A.cookie } });
  const cb = await env.app.inject({ method: 'GET', url: `/api/google/callback?code=x&state=${encodeURIComponent(new URL(String(s.headers.location)).searchParams.get('state')!)}`, headers: { cookie: A.cookie } });
  assert.match(String(cb.headers.location), /google=ok/);
  await A.post('/api/google/sync');
}

test('Ustawienia: propozycja połączenia, a błąd z Google wyjaśniony po polsku', async () => {
  const b = await open('?google_error=scope');
  await until(() => b.d.querySelector('#googleRow'), 'wiersz Google');
  assert.ok(b.d.querySelector('#googleRow a[href="/api/google/connect?f=calendar,gmail"]') && b.d.querySelector('#googleRow a[href="/api/google/connect?f=calendar"]'));
  assert.match(b.d.querySelector('#googleRow')!.textContent!, /treść zobaczy cały zespół/);
  assert.match(b.d.body.textContent!, /zaznacz dostęp do Kalendarza lub Gmaila/);
  assert.equal(b.w.location.search, '');
  await done(b);
});

test('spotkanie z Hermesa: Meet, zaproszenie z Google i odwołanie po drugim kliknięciu', async () => {
  events.set('prywatne', { id: 'prywatne', status: 'confirmed', summary: 'Dentysta', start: { dateTime: `${day(3)}T11:00:00Z` }, end: { dateTime: `${day(3)}T12:00:00Z` } });
  await connect();
  const b = await open('?google=ok');
  await until(() => /Połączono kamil@przewaga\.pl/.test(b.d.querySelector('#googleRow')?.textContent || ''), 'stan połączenia');
  const s = Date.parse(`${day(3)}T11:00:00Z`);
  assert.ok(b.E('bkBusy()').some((x: any) => x.s === s), 'zajęte godziny z Google w planowaniu');
  assert.match(b.E(`schWarn(toAt(new Date(${s})), 30)`), /W Kalendarzu Google masz wtedy zajęte/);
  b.E(`window.__a = addAppt('deal', 'd1', { title: 'Prezentacja', at: '${day(4)}T10:00', duration: 30, who: 'p1', location: 'Google Meet' }); save(); apptSaved(window.__a)`);
  assert.match(b.d.querySelector('.modal')!.textContent!, /utworzy link Meet/);
  click(b, '[data-act="appt-ginvite"]');
  await until(() => calls.some(c => c.body?.attendees?.[0]?.email === 'anna@alfa.pl' && c.url.searchParams.get('sendUpdates') === 'all'), 'zaproszenie z Google', 9000);
  await until(() => b.E('db.activity.find(a => a.id === window.__a.id).location') === 'https://meet.google.com/abc-defg-hij', 'link Meet w CRM', 9000);
  assert.ok(b.E(`db.activity.some(a => a.type === 'email' && /Wysłano zaproszenie z Kalendarza Google/.test(a.text))`));
  b.E('openAppt(window.__a.id)');
  assert.ok(b.d.querySelector('#apptCard a[href="https://meet.google.com/abc-defg-hij"]'), 'link do rozmowy na karcie');
  click(b, '#apptCard [data-act="appt-cancel"]');
  assert.match(b.d.querySelector('#apptCard [data-act="appt-cancel"]')!.textContent!, /Klient dostanie email/);
  assert.ok(!b.E('db.activity.find(a => a.id === window.__a.id).cancelled'));
  click(b, '#apptCard [data-act="appt-cancel"]');
  assert.equal(b.E('db.activity.find(a => a.id === window.__a.id).cancelled'), true);
  await done(b);
});

test('wiadomość wychodzi z Gmaila i zostaje w historii', async () => {
  const b = await open();
  b.E(`openMsg('deal', 'd1')`);
  assert.match(b.d.querySelector('#msgForm [type="submit"]')!.textContent!, /^\s*Wyślij$/);
  (b.d.querySelector('#mg-subj') as any).value = 'Oferta'; (b.d.querySelector('#mg-body') as any).value = 'Dzień dobry';
  b.d.querySelector('#msgForm')!.dispatchEvent(new b.w.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => !b.d.querySelector('#msgForm'), 'wysłanie');
  const raw = Buffer.from(calls.find(c => c.url.pathname.endsWith('/messages/send'))!.body.raw, 'base64url').toString();
  assert.match(raw, /To: anna@alfa\.pl/);
  assert.equal(b.E(`db.activity.filter(a => a.type === 'email' && a.text === 'Wysłano: Oferta\\n\\nDzień dobry').length`), 1);
  await done(b);
});

test('Ustawienia: synchronizacja i odłączenie konta przyciskami', async () => {
  await connect();
  const b = await open();
  b.E("state.page = 'settings'; state.settingsObj = 'general'; render()");
  await until(() => b.d.querySelector('[data-act="google-off"]'), 'przycisk odłączenia');
  const n = calls.length;
  click(b, '[data-act="google-sync"]');
  await until(() => calls.length > n && b.d.querySelector('[data-act="google-sync"]:not([disabled])'), 'synchronizacja');
  await tick(200);
  click(b, '[data-act="google-off"]');
  assert.match(b.d.querySelector('[data-act="google-off"]')!.textContent!, /Na pewno odłączyć/);
  assert.equal((await env.db.all('SELECT user_id FROM google_accounts')).length, 1, 'pierwsze kliknięcie tylko pyta');
  click(b, '[data-act="google-off"]');
  await until(() => b.d.querySelector('#googleRow a[href="/api/google/connect?f=calendar,gmail"]'), 'odłączone');
  assert.equal((await env.db.all('SELECT user_id FROM google_accounts')).length, 0);
  assert.equal((await env.db.all('SELECT gid FROM google_events')).length, 0);
  assert.ok(calls.some(c => c.url.pathname === '/revoke'), 'dostęp cofnięty w Google');
  await done(b);
});
test('każdy przycisk z obsługą w srvAction reaguje na kliknięcie', () => {
  const src = HTML.slice(HTML.indexOf('async function srvAction'), HTML.indexOf("document.addEventListener('click', e => {\n  const t = e.target.closest('[data-act]'); if (!t) return;\n  const a = t.dataset.act;\n  if (a === 'auth-mode'"));
  const acts = [...src.matchAll(/case '([a-z0-9-]+)'/g)].map(m => m[1]);
  assert.ok(acts.includes('google-off') && acts.includes('hook-del'));
  assert.deepEqual(acts.filter(a => a !== 'auth-mode' && !/^(srv|google|hook)-/.test(a)), []);
});
