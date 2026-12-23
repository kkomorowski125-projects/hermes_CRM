// Testy aplikacji w trybie serwera: index.html w jsdom rozmawia z prawdziwym API (fetch przez app.inject).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { freshApp, client, owner } from './helpers.js';

const HTML = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.html'), 'utf8');
const env = await freshApp();
const opened: any[] = [];
after(async () => { opened.forEach(w => w.close()); await env.close(); });
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
async function until(fn: () => unknown, what: string, ms = 3000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return; await tick(); }
  throw new Error('Nie doczekano: ' + what);
}

/** Magazyn w pamięci z tym samym interfejsem co kolejka w aplikacji. */
function memoryOutbox() {
  const map = new Map<string, unknown>();
  const clone = (v: unknown) => v == null ? v : JSON.parse(JSON.stringify(v));
  return {
    map,
    api: {
      async get(k: string) { return map.has(k) ? clone(map.get(k)) : null; },
      async put(k: string, v: unknown) { map.set(k, clone(v)); },
      async del(k: string) { map.delete(k); },
      async list(prefix = '') { return [...map.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => clone(v)); }
    }
  };
}

type BrowserOpt = {
  store?: ReturnType<typeof memoryOutbox>['api'];
  fetch?: (url: string, opt: any, next: (url: string, opt: any) => Promise<any>) => Promise<any>;
};

/** Otwiera aplikację jak przeglądarka z ciasteczkiem danej osoby (pusty = niezalogowany). */
function browser(cookie: string, search = '', opt: BrowserOpt = {}) {
  const errs: string[] = [];
  let jar = cookie;
  const store = opt.store || memoryOutbox().api;
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously', url: 'http://localhost/' + search, pretendToBeVisual: true,
    beforeParse(w: any) {
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
      w.HermesOutbox = store;
      const next = async (url: string, req: any = {}) => {
        const res = await env.app.inject({ method: req.method || 'GET', url, payload: req.body, headers: { ...(req.headers || {}), ...(jar ? { cookie: jar } : {}) } });
        const sc = res.headers['set-cookie'];
        if (sc) { const v = (Array.isArray(sc) ? sc[0] : sc).split(';')[0]; jar = v.endsWith('=') ? '' : v; }
        return { ok: res.statusCode < 400, status: res.statusCode, headers: { get: (k: string) => String(res.headers[k.toLowerCase()] || '') }, json: async () => JSON.parse(res.body) };
      };
      w.fetch = async (url: string, req: any = {}) => opt.fetch ? opt.fetch(url, req, next) : next(url, req);
    }
  });
  const w = dom.window as any;
  opened.push(w);
  w.addEventListener('error', (e: any) => errs.push(e.message));
  return { w, d: w.document as Document, E: (s: string) => w.eval(s), errs, close: () => w.close(), store };
}

async function ready(b: ReturnType<typeof browser>) {
  await until(() => b.E('SRV.s'), 'sesja');
}

async function loadDemo(b: ReturnType<typeof browser>) {
  const demoBtn = b.d.createElement('button'); demoBtn.dataset.act = 'demo-quick'; b.d.body.appendChild(demoBtn); demoBtn.click(); demoBtn.remove();
  await b.E('srvSync()');
}

function addNote(b: ReturnType<typeof browser>, text: string) {
  const id = b.E('db.deal[0].id');
  b.E(`logAct('deal', ${JSON.stringify(id)}, 'note', ${JSON.stringify(text)}); save()`);
  return id as string;
}

async function loginAs(b: ReturnType<typeof browser>, email: string, password: string) {
  await until(() => b.d.querySelector('#authForm'), 'formularz logowania');
  (b.d.querySelector('#au-email') as HTMLInputElement).value = email;
  (b.d.querySelector('#au-password') as HTMLInputElement).value = password;
  b.d.querySelector('#authForm')!.dispatchEvent(new b.w.Event('submit', { bubbles: true, cancelable: true }));
}

function notesOn(state: any, text: string) {
  return (state.db.activity || []).filter((a: any) => a.type === 'note' && a.text === text);
}

const A = client(env.app);
await A.post('/api/auth/register', owner);


const reg = async (n: string) => { const c = client(env.app); const r = await c.post('/api/auth/register', { name: 'Jan ' + n, company: 'Firma ' + n, email: n + '@example.com', password: 'haslo-testowe-1234' }); assert.equal(r.status, 200); return c; };
const deals = async (c: any) => (await c.get('/api/state')).json.db.deal;
const cnt = async (c: any, t: string) => notesOn((await c.get('/api/state')).json, t).length;

test('S1 edycja po konflikcie dociera na serwer albo zostaje w kolejce', async () => {
  const c = await reg('s1'), box = memoryOutbox(); let off = false;
  const f = async (u: string, r: any, n: any) => { if (off && u.includes('/api/sync')) throw new Error('offline'); return n(u, r); };
  const a = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(a); await loadDemo(a);
  const deal = (await deals(c))[0]; off = true;
  a.E(`find('deal','${deal.id}').name='stara'; save()`); await a.E('srvOutboxFlush()'); a.close();
  await c.post('/api/sync', { upserts: [{ type: 'deal', id: deal.id, data: { ...deal, name: 'nowsza' } }] });
  off = false;
  const b = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(b); await tick(700);
  b.E(`find('deal','${deal.id}').name='poprawka po konflikcie'; save()`); await b.E('srvOutboxFlush()'); await b.E('srvSync()'); await tick(700);
  const srv = (await deals(c)).find((d: any) => d.id === deal.id).name, q = [...box.map.values()].map((v: any) => v.data && v.data.name);
  b.close(); assert.ok(srv === 'poprawka po konflikcie' || q.includes('poprawka po konflikcie'), 'serwer: ' + srv + ', kolejka: ' + JSON.stringify(q));
});
test('S2 dwie karty: nowa notatka z karty A nie znika', async () => {
  const c = await reg('s2'), box = memoryOutbox();
  const a = browser(c.cookie, '', { store: box.api }); await ready(a); await loadDemo(a); await tick(600);
  const b = browser(c.cookie, '', { store: box.api }); await ready(b); await tick(700);
  b.E('save()'); await b.E('srvOutboxFlush()');
  addNote(a, 'z karty A'); await a.E('srvOutboxFlush()');
  await b.E('srvSync()'); const po = await cnt(c, 'z karty A');
  await a.E('srvSync()'); b.E('save()'); await b.E('srvOutboxFlush()'); await b.E('srvSync()');
  const koniec = await cnt(c, 'z karty A'); a.close(); b.close();
  assert.equal(koniec, 1, 'po wysylce ' + po + ', na koncu ' + koniec);
});
test('S3 dwie karty bez sieci: karta B nie kasuje kolejki karty A', async () => {
  const c = await reg('s3'), box = memoryOutbox(); let off = false;
  const f = async (u: string, r: any, n: any) => { if (off && u.includes('/api/sync')) throw new Error('offline'); return n(u, r); };
  const a = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(a); await loadDemo(a); await tick(600);
  const b = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(b); await tick(700); off = true;
  addNote(a, 'offline A'); await a.E('srvOutboxFlush()'); a.close();
  const przed = [...box.map.values()].some((v: any) => v.data && v.data.text === 'offline A');
  b.E('save()'); await b.E('srvOutboxFlush()'); const po = [...box.map.values()].some((v: any) => v.data && v.data.text === 'offline A'); b.close();
  assert.ok(przed && po, 'przed: ' + przed + ', po: ' + po);
});
test('S4 blad zapisu w IndexedDB nie blokuje wysylki', async () => {
  const c = await reg('s4'), box = memoryOutbox(); let bad = false;
  const a = browser(c.cookie, '', { store: { ...box.api, put: async (k: string, v: unknown) => { if (bad) throw new Error('Quota'); return box.api.put(k, v); } } as any });
  await ready(a); await loadDemo(a); await tick(600); bad = true;
  a.w.addEventListener('unhandledrejection', (e: any) => e.preventDefault());
  a.E(`logAct('deal', db.deal[0].id, 'note', 'pelny dysk')`); await a.E('SRV.captureDirty=true; srvSync()').catch(() => {}); await tick(300);
  const n = await cnt(c, 'pelny dysk'), st = a.E('SRV.status'); a.close();
  assert.equal(n, 1, 'na serwerze: ' + n + ', status: ' + st);
});

function syncFail(status: number, when: (body: any) => boolean) {
  return async (u: string, r: any, n: any) => {
    if (String(u).includes('/api/sync') && (r.method || 'GET') === 'POST') {
      const body = JSON.parse(r.body || '{}');
      if (when(body)) return { ok: false, status, headers: { get: () => '' }, json: async () => ({ message: 'odrzucone' }) };
    }
    return n(u, r);
  };
}

test('400: jeden wadliwy rekord jest odłożony, dziewięć trafia na serwer', async () => {
  const c = await reg('e400'), box = memoryOutbox();
  let badId = '', syncs = 0;
  const a = browser(c.cookie, '', { store: box.api, fetch: async (u, r, n) => {
    if (String(u).includes('/api/sync') && (r.method || 'GET') === 'POST') syncs++;
    return syncFail(400, body => (body.upserts || []).some((x: any) => x.id === badId))(u, r, n);
  } });
  await ready(a); await loadDemo(a);
  const ids: string[] = a.E('db.deal.slice(0, 10).map(d => d.id)');
  badId = ids[0];
  a.E(`db.deal.slice(0, 10).forEach((d, i) => { d.name = 'Zmiana ' + i; }); save()`);
  await a.E('srvOutboxFlush()');
  await a.E('srvSync()');
  const server = await deals(c);
  for (let i = 1; i < 10; i++) assert.equal(server.find((d: any) => d.id === ids[i]).name, 'Zmiana ' + i);
  assert.equal(server.find((d: any) => d.id === badId).name === 'Zmiana 0', false);
  assert.ok([...box.map.values()].some((v: any) => v && v.id === badId && v.status === 'deferred'));
  const after = syncs;
  await tick(5500);
  assert.equal(syncs, after, 'po odłożeniu nie ma kolejnych prób');
  a.close();
});

test('403 odkłada zmiany i nie ponawia', async () => {
  const c = await reg('e403'), box = memoryOutbox();
  let syncs = 0, deny = false;
  const a = browser(c.cookie, '', { store: box.api, fetch: async (u, r, n) => {
    if (deny && String(u).includes('/api/sync') && (r.method || 'GET') === 'POST') { syncs++; return { ok: false, status: 403, headers: { get: () => '' }, json: async () => ({ message: 'nie' }) }; }
    return n(u, r);
  } });
  await ready(a); await loadDemo(a); deny = true;
  const id = a.E('db.deal[0].id');
  const before = (await deals(c)).find((d: any) => d.id === id).name;
  a.E(`find('deal', ${JSON.stringify(id)}).name = 'po 403'; save()`);
  await a.E('srvOutboxFlush()'); await a.E('srvSync()');
  assert.equal((await deals(c)).find((d: any) => d.id === id).name, before);
  assert.ok([...box.map.values()].some((v: any) => v && v.data && v.data.name === 'po 403' && v.status === 'deferred'));
  const after = syncs;
  await tick(1200);
  assert.equal(syncs, after);
  a.close();
});

test('413 dzieli paczkę i zapisuje zmiany', async () => {
  const c = await reg('e413'), box = memoryOutbox();
  const a = browser(c.cookie, '', { store: box.api, fetch: syncFail(413, body => ((body.upserts || []).length + (body.deletes || []).length) > 3) });
  await ready(a); await loadDemo(a);
  a.E(`db.deal.slice(0, 8).forEach((d, i) => { d.name = 'Paczka ' + i; }); save()`);
  await a.E('srvOutboxFlush()'); await a.E('srvSync()');
  const server = await deals(c);
  for (let i = 0; i < 8; i++) assert.equal(server.find((d: any) => d.id === a.E(`db.deal[${i}].id`)).name, 'Paczka ' + i);
  a.close();
});

test('dwie karty bez sieci: obie wersje tego samego rekordu zostają', async () => {
  const c = await reg('dwie'), box = memoryOutbox();
  let off = false;
  const f = async (u: string, r: any, n: any) => { if (off && String(u).includes('/api/sync')) throw new Error('offline'); return n(u, r); };
  const a = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(a); await loadDemo(a);
  const b = browser(c.cookie, '', { store: box.api, fetch: f }); await ready(b); await tick(400);
  const id = (await deals(c))[0].id;
  off = true;
  a.E(`find('deal', ${JSON.stringify(id)}).name = 'wersja A'; save()`); await a.E('srvOutboxFlush()');
  b.E(`find('deal', ${JSON.stringify(id)}).name = 'wersja B'; save()`); await b.E('srvOutboxFlush()');
  const names = [...box.map.values()].map((v: any) => v && v.data && v.data.name);
  a.close(); b.close();
  assert.ok(names.includes('wersja A') && names.includes('wersja B'), JSON.stringify(names));
});

test('srvPoll zapisuje lokalną wersję, zanim pokaże nowszą z serwera', async () => {
  const c = await reg('poll'), box = memoryOutbox();
  let off = false;
  const a = browser(c.cookie, '', { store: box.api, fetch: async (u, r, n) => { if (off && String(u).includes('/api/sync')) throw new Error('offline'); return n(u, r); } });
  await ready(a); await loadDemo(a);
  const deal = (await deals(c))[0];
  off = true;
  a.E(`find('deal', ${JSON.stringify(deal.id)}).name = 'lokalna'; save()`); await a.E('srvOutboxFlush()');
  await c.post('/api/sync', { upserts: [{ type: 'deal', id: deal.id, data: { ...deal, name: 'z serwera' } }] });
  await a.E('srvPoll()');
  assert.equal(a.E(`find('deal', ${JSON.stringify(deal.id)}).name`), 'z serwera');
  assert.ok([...box.map.values()].some((v: any) => v && v.data && v.data.name === 'lokalna'));
  a.close();
});

test('wylogowanie z niewysłaną zmianą: pierwsze kliknięcie ostrzega, drugie wylogowuje', async () => {
  const c = await reg('logout'), box = memoryOutbox();
  let off = false, logouts = 0, answered = false;
  const a = browser(c.cookie, '', { store: box.api, fetch: async (u, r, n) => {
    if (String(u).includes('/api/auth/logout')) { logouts++; const res = await n(u, r); answered = true; return res; }
    if (off && String(u).includes('/api/sync')) throw new Error('offline');
    return n(u, r);
  } });
  await ready(a); await loadDemo(a);
  off = true;
  addNote(a, 'przed wylogowaniem'); await a.E('srvOutboxFlush()');
  a.E(`state.page = 'settings'; render()`);
  (a.d.querySelector('[data-act="srv-logout"]') as HTMLElement).click();
  await until(() => a.E('SRV.logoutAsk') === true, 'ostrzeżenie przed wylogowaniem');
  assert.match(a.d.querySelector('#toast')?.textContent || '', /Niewysłane zmiany|niewysłane zmiany/);
  assert.equal(logouts, 0, 'pierwsze kliknięcie nie wylogowuje');
  assert.equal(a.E('!!SRV.s'), true);
  (a.d.querySelector('[data-act="srv-logout"]') as HTMLElement).click();
  await until(() => logouts === 1, 'drugie kliknięcie wylogowuje');
  await until(() => answered, 'odpowiedź na wylogowanie'); await tick(50); /* okno zamykamy dopiero po obsłużeniu odpowiedzi */
  a.close();
});

/* 0.32: kolejka łączy się ze scalaniem pól po stronie serwera */
const poor = (st: { off: boolean }) => async (u: string, r: any, n: any) => { if (st.off && String(u).includes('/api/sync')) throw new Error('offline'); return n(u, r); };
const firm = async (c: any, id: string) => (await c.get('/api/state')).json.db.company.find((x: any) => x.id === id);
const seed = async (c: any, extra: object = {}) => c.post('/api/sync', { upserts: [{ type: 'company', id: 'f1', data: { id: 'f1', name: 'Alfa', city: 'Łódź', industry: 'IT', ...extra } }] });

test('zmiana bez sieci i zmiana innego pola przez inną osobę: po odświeżeniu zostają obie', async () => {
  const c = await reg('scal1'), box = memoryOutbox(), st = { off: false }; await seed(c);
  const a = browser(c.cookie, '', { store: box.api, fetch: poor(st) }); await ready(a); await tick(300);
  st.off = true;
  a.E(`find('company', 'f1').city = 'Gdynia'; settings.target = 77000; save()`); await a.E('srvOutboxFlush()'); a.close();
  await seed(c, { industry: 'Handel' }); await c.post('/api/sync', { settings: { activityTarget: 9 } });
  st.off = false;
  const b = browser(c.cookie, '', { store: box.api, fetch: poor(st) }); await ready(b);
  await until(() => ![...box.map.values()].length, 'pusta kolejka');
  const f = await firm(c, 'f1'), set = (await c.get('/api/state')).json.settings;
  assert.deepEqual([f.city, f.industry, set.target, set.activityTarget], ['Gdynia', 'Handel', 77000, 9]);
  assert.equal(b.E(`find('company', 'f1').industry`), 'Handel');
  assert.deepEqual(b.errs, []); b.close();
});

test('otwarta karta bez sieci: pobranie zmian innej osoby łączy różne pola zamiast odkładać', async () => {
  const c = await reg('scal2'), box = memoryOutbox(), st = { off: false }; await seed(c);
  const a = browser(c.cookie, '', { store: box.api, fetch: poor(st) }); await ready(a); await tick(300);
  st.off = true;
  a.E(`find('company', 'f1').city = 'Sopot'; save()`); await a.E('srvOutboxFlush()');
  await seed(c, { industry: 'Usługi' });
  await a.E('srvPoll()');
  assert.deepEqual(a.E(`[find('company', 'f1').city, find('company', 'f1').industry]`).join(), 'Sopot,Usługi');
  assert.ok(![...box.map.values()].some((v: any) => v.status === 'conflict'));
  st.off = false; await a.E('srvOutboxFlush()'); await a.E('srvSync()');
  const f = await firm(c, 'f1'); assert.deepEqual([f.city, f.industry], ['Sopot', 'Usługi']);
  a.close();
});

test('otwarty formularz nie cofa zmiany innej osoby', async () => {
  const c = await reg('scal3'); await seed(c);
  const a = browser(c.cookie); await ready(a); await tick(300);
  a.E(`document.querySelector('#modalLayer').innerHTML = '<div>formularz</div>'`);
  await seed(c, { industry: 'Usługi' }); await a.E('srvPoll()');
  a.E(`Object.assign(find('company', 'f1'), { city: 'Radom', industry: 'IT' }); document.querySelector('#modalLayer').innerHTML = ''; save()`);
  await a.E('srvOutboxFlush()'); await a.E('srvSync()'); await a.E('srvPoll()');
  const f = await firm(c, 'f1'); assert.deepEqual([f.city, f.industry], ['Radom', 'Usługi']);
  assert.equal(a.E(`find('company', 'f1').industry`), 'Usługi'); a.close();
});

test('to samo pole zmienione przez dwie osoby: komunikat z nazwą pola', async () => {
  const c = await reg('scal4'); await seed(c);
  const a = browser(c.cookie); await ready(a); await tick(300);
  await seed(c, { city: 'Kraków' });
  a.E(`find('company', 'f1').city = 'Hel'; save()`); await a.E('srvOutboxFlush()'); await a.E('srvSync()');
  assert.equal((await firm(c, 'f1')).city, 'Hel');
  assert.match(a.d.querySelector('#toast')!.textContent!.replace(/\s+/g, ' '), /to samo pole „Miasto” w „Alfa”/); a.close();
});

test('dane usunięte na podstawie RODO nie zostają w kolejce', async () => {
  const c = await reg('scal5'), box = memoryOutbox();
  await c.post('/api/sync', { upserts: [{ type: 'contact', id: 'k1', data: { id: 'k1', name: 'Jan Testowy' } }] });
  const a = browser(c.cookie, '', { store: box.api }); await ready(a); await tick(300);
  assert.equal((await c.del('/api/gdpr/contacts/k1')).status, 200);
  a.E(`find('contact', 'k1').name = 'Jan Zmieniony'; save()`); await a.E('srvOutboxFlush()'); await a.E('srvSync()');
  assert.equal(JSON.stringify([...box.map.values()]).includes('Jan'), false);
  assert.equal(a.E(`!!find('contact', 'k1')`), false); a.close();
});
