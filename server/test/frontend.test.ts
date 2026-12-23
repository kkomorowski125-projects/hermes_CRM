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

test('bez sesji: ekran logowania, a w nim rejestracja i przypomnienie hasła', async () => {
  const b = browser('');
  await until(() => b.d.querySelector('#authForm'), 'formularz logowania');
  assert.ok(b.d.body.classList.contains('auth-on'));
  (b.d.querySelector('[data-m="register"]') as HTMLElement).click();
  assert.ok(b.d.querySelector('#au-company'), 'pole nazwy firmy');
  (b.d.querySelector('[data-m="login"]') as HTMLElement).click();
  (b.d.querySelector('#au-email') as HTMLInputElement).value = owner.email;
  (b.d.querySelector('#au-password') as HTMLInputElement).value = 'zlehaslo12345';
  b.d.querySelector('#authForm')!.dispatchEvent(new b.w.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => b.d.querySelector('#authErr')?.textContent?.includes('Nieprawidłowy'), 'komunikat o błędnym haśle');
  assert.deepEqual(b.errs, []);
  b.close();
});

test('zalogowany: dane z serwera, zapis zmian i zmiany innych osób', async () => {
  const b = browser(A.cookie);
  await until(() => b.E('SRV.s'), 'sesja');
  assert.equal(b.E('SRV.on'), true);
  assert.equal(b.E('settings.company'), 'Przewaga');
  assert.equal(b.d.querySelector('#syncState')?.textContent, 'Zsynchronizowano');
  /* 0.22: Home nie ma listy „Zacznij tutaj”, dane demo wczytuje ta sama akcja */
  const demoBtn = b.d.createElement('button'); demoBtn.dataset.act = 'demo-quick'; b.d.body.appendChild(demoBtn); demoBtn.click(); demoBtn.remove();
  await b.E('srvSync()');
  const st = await A.get('/api/state');
  assert.equal(st.json.db.deal.length, b.E('db.deal.length'), 'szanse demo są na serwerze');
  assert.ok(st.json.db.activity.length > 0, 'historia jest na serwerze');
  assert.equal(b.E('localStorage.getItem("hermes-crm-v3")'), null, 'tryb serwera nie zapisuje danych w przeglądarce');

  /* zmiana od innej osoby trafia do otwartej aplikacji */
  const deal = st.json.db.deal[0];
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: deal.id, data: { ...deal, name: 'Zmiana z innego urządzenia' } }] });
  await b.E('srvPoll()');
  assert.equal(b.E(`find('deal', '${deal.id}').name`), 'Zmiana z innego urządzenia');

  /* usunięcie w aplikacji usuwa na serwerze */
  b.E(`db.deal = db.deal.filter(d => d.id !== '${deal.id}'); save()`);
  await b.E('srvSync()');
  assert.ok(!(await A.get('/api/state')).json.db.deal.some((d: any) => d.id === deal.id));

  /* ustawienia firmy (cel) zapisuje administrator */
  b.E('settings.target = 250000; save()');
  await b.E('srvSync()');
  assert.equal((await A.get('/api/state')).json.settings.target, 250000);
  assert.deepEqual(b.errs, []);
  b.close();
});

test('zespół: zaproszenie z Ustawień, rola podglądu i Hermes AI bez klucza', async () => {
  const b = browser(A.cookie);
  await until(() => b.E('SRV.s'), 'sesja');
  b.E("state.page = 'settings'; state.settingsObj = 'team'; render()");
  await until(() => b.d.querySelector('#inviteForm'), 'formularz zaproszenia');
  (b.d.querySelector('#iv-email') as HTMLInputElement).value = 'ola@przewaga.pl';
  (b.d.querySelector('#iv-role') as HTMLSelectElement).value = 'viewer';
  b.d.querySelector('#inviteForm')!.dispatchEvent(new b.w.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => b.d.querySelector('#srv-link'), 'link zaproszenia');
  const link = (b.d.querySelector('#srv-link') as HTMLInputElement).value;
  assert.match(link, /\?invite=/);

  const O = client(env.app);
  const token = new URL(link).searchParams.get('invite')!;
  const inv = browser('', '?invite=' + token);
  await until(() => inv.d.querySelector('#au-name'), 'formularz zaproszenia');
  assert.match(inv.d.querySelector('#authLayer h1')!.textContent!, /Przewaga/);
  inv.close();
  assert.equal((await O.post(`/api/invites/${token}/accept`, { name: 'Ola Lis', password: 'olahaslo1234' })).status, 200);

  const v = browser(O.cookie);
  await until(() => v.E('SRV.s'), 'sesja podglądu');
  assert.ok(v.d.querySelector('.ro-banner'), 'baner tylko do podglądu');
  assert.equal(v.d.querySelector('#syncState')?.textContent, 'Tylko podgląd');
  assert.equal(v.E('aiLive()'), false);
  v.E("state.page = 'settings'; render()");
  assert.equal(v.d.querySelectorAll('[data-act="stab"]').length, 2, 'podgląd widzi tylko Ogólne i Zespół');
  assert.deepEqual([...b.errs, ...v.errs], []);
  b.close(); v.close();
});

test('notatka po wygaśnięciu sesji wraca po ponownym logowaniu dokładnie raz', async () => {
  const box = memoryOutbox();
  const b = browser(A.cookie, '', { store: box.api });
  await ready(b);
  await loadDemo(b);
  addNote(b, 'Notatka po rozmowie z Anna Test');
  if (typeof b.w.srvOutboxFlush === 'function') await b.E('srvOutboxFlush()');
  await A.post('/api/auth/logout', {});
  const login = await A.post('/api/auth/login', { email: owner.email, password: owner.password });
  assert.equal(login.status, 200);
  await b.E('srvSync()');
  await until(() => b.d.querySelector('#authLayer'), 'ekran logowania po wygaśnięciu sesji');
  assert.match(b.d.querySelector('#authLayer')!.textContent || '', /Niewysłane zmiany: \d+/);
  assert.match(b.d.querySelector('#syncState')?.textContent || b.E('document.getElementById("syncState")?.textContent') || '', /Niewysłane zmiany: \d+/);
  b.close();

  const again = browser(A.cookie, '', { store: box.api });
  await ready(again);
  await until(() => notesOn({ db: { activity: again.E('db.activity') } }, 'Notatka po rozmowie z Anna Test').length === 1, 'notatka po ponownym wczytaniu');
  await again.E('srvSync()');
  const st = await A.get('/api/state');
  assert.equal(notesOn(st.json, 'Notatka po rozmowie z Anna Test').length, 1, 'notatka jest na serwerze raz');
  assert.deepEqual(again.errs, []);
  again.close();
});

test('notatka bez sieci zostaje po przeładowaniu karty', async () => {
  const box = memoryOutbox();
  let offline = false;
  const b = browser(A.cookie, '', {
    store: box.api,
    fetch: async (url, req, next) => {
      if (offline && String(url).includes('/api/sync')) throw new Error('offline');
      return next(url, req);
    }
  });
  await ready(b);
  await loadDemo(b);
  offline = true;
  addNote(b, 'Notatka bez sieci');
  if (typeof b.w.srvOutboxFlush === 'function') await b.E('srvOutboxFlush()');
  await b.E('srvSync()').catch(() => {});
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka bez sieci').length, 0);
  b.close();

  const again = browser(A.cookie, '', { store: box.api });
  await ready(again);
  await until(() => notesOn({ db: { activity: again.E('db.activity') } }, 'Notatka bez sieci').length === 1, 'notatka po przeładowaniu');
  await again.E('srvSync()');
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka bez sieci').length, 1);
  assert.deepEqual(again.errs, []);
  again.close();
});

test('serwer zapisał paczkę, a odpowiedź nie doszła: notatka zostaje raz', async () => {
  const box = memoryOutbox();
  let drop = false;
  const b = browser(A.cookie, '', {
    store: box.api,
    fetch: async (url, req, next) => {
      const res = await next(url, req);
      if (drop && String(url).includes('/api/sync') && (req.method || 'GET') === 'POST') throw new Error('odpowiedz nie doszla');
      return res;
    }
  });
  await ready(b);
  await loadDemo(b);
  drop = true;
  addNote(b, 'Notatka po utraconej odpowiedzi');
  await b.E('srvSync()').catch(() => {});
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka po utraconej odpowiedzi').length, 1, 'serwer zdążył zapisać');
  drop = false;
  await b.E('srvSync()');
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka po utraconej odpowiedzi').length, 1, 'ponowne wysłanie nie dubluje notatki');
  assert.deepEqual(b.errs, []);
  b.close();
});

test('dwa urządzenia: nowsza wersja z serwera zostaje, starsza nie ginie', async () => {
  const box = memoryOutbox();
  let offline = false;
  const a = browser(A.cookie, '', {
    store: box.api,
    fetch: async (url, req, next) => {
      if (offline && String(url).includes('/api/sync')) throw new Error('offline');
      return next(url, req);
    }
  });
  await ready(a);
  await loadDemo(a);
  const deal = (await A.get('/api/state')).json.db.deal[0];
  offline = true;
  a.E(`find('deal', ${JSON.stringify(deal.id)}).name = 'Nazwa z pierwszego urządzenia'; save()`);
  if (typeof a.w.srvOutboxFlush === 'function') await a.E('srvOutboxFlush()');
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: deal.id, data: { ...deal, name: 'Nazwa z drugiego urządzenia' } }] });
  a.close();

  const back = browser(A.cookie, '', { store: box.api });
  await ready(back);
  assert.equal(back.E(`find('deal', ${JSON.stringify(deal.id)}).name`), 'Nazwa z drugiego urządzenia');
  assert.equal((await A.get('/api/state')).json.db.deal.find((d: any) => d.id === deal.id).name, 'Nazwa z drugiego urządzenia');
  const kept = [...box.map.values()].some((v: any) => v && v.data && v.data.name === 'Nazwa z pierwszego urządzenia');
  assert.equal(kept, true, 'starsza zmiana zostaje w kolejce');
  assert.match(back.d.body.textContent || '', /Nie udało się zapisać|nowsze|Pobierz/);
  assert.deepEqual(back.errs, []);
  back.close();
});

test('kolejna zmiana po synchronizacji nadal trafia na serwer', async () => {
  const b = browser(A.cookie);
  await ready(b);
  await loadDemo(b);
  await b.E('srvSync()');
  await tick(500);
  await b.E('srvSync()');
  addNote(b, 'Notatka po pierwszej synchronizacji');
  await b.E('srvOutboxFlush()');
  await b.E('srvSync()');
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka po pierwszej synchronizacji').length, 1, 'kolejna notatka jest na serwerze');
  assert.equal(b.E('SRV.captureRun'), null, 'zapis kolejki nie zostaje zablokowany');
  assert.deepEqual(b.errs, []);
  b.close();
});

test('kolejka jednego konta nie trafia na inne konto', async () => {
  const box = memoryOutbox();
  let offline = false;
  const a = browser(A.cookie, '', {
    store: box.api,
    fetch: async (url, req, next) => {
      if (offline && String(url).includes('/api/sync')) throw new Error('offline');
      return next(url, req);
    }
  });
  await ready(a);
  await loadDemo(a);
  offline = true;
  addNote(a, 'Notatka tylko dla pierwszego konta');
  await a.E('srvOutboxFlush()');
  a.close();

  const B = client(env.app);
  assert.equal((await B.post('/api/auth/register', { name: 'Ewa Lis', company: 'Inna Firma', email: 'ewa@example.com', password: 'ewahaslo1234' })).status, 200);
  const other = browser(B.cookie, '', { store: box.api });
  await ready(other);
  assert.equal(notesOn({ db: { activity: other.E('db.activity') } }, 'Notatka tylko dla pierwszego konta').length, 0);
  await other.E('srvSync()');
  assert.equal(notesOn((await B.get('/api/state')).json, 'Notatka tylko dla pierwszego konta').length, 0);
  other.close();

  const back = browser(A.cookie, '', { store: box.api });
  await ready(back);
  await until(() => notesOn({ db: { activity: back.E('db.activity') } }, 'Notatka tylko dla pierwszego konta').length === 1, 'notatka wraca na swoje konto');
  await back.E('srvSync()');
  assert.equal(notesOn((await A.get('/api/state')).json, 'Notatka tylko dla pierwszego konta').length, 1);
  back.close();
});

test('stan Google po czasie: zamknięta karta bez błędu, a wpisywane hasło nie znika', async () => {
  let release!: () => void;
  const gate = new Promise<void>(r => { release = r; });
  const late = ['/api/google', '/api/me/identities', '/api/org/webhooks', '/api/org/forms'];
  const slow: BrowserOpt = { fetch: async (url, req, next) => { if (late.includes(url)) await gate; return next(url, req); } };
  const b = browser(A.cookie, '', slow), closed = browser(A.cookie, '', slow);
  for (const x of [b, closed]) { await ready(x); x.E("state.page = 'settings'; state.settingsObj = 'general'; render()"); await until(() => x.d.querySelector('#srv-p1'), 'hasło'); }
  await tick(200);
  const p = b.d.querySelector('#srv-p1') as HTMLInputElement;
  p.focus(); p.value = 'wpisuje';
  closed.close();
  release();
  await until(() => b.E('SRV.google'), 'stan Google');
  await tick(50);
  assert.equal((b.d.querySelector('#srv-p1') as HTMLInputElement).value, 'wpisuje');
  assert.deepEqual(b.errs, []); b.close();
});

test('dawny „następny krok” na serwerze zamienia się w jedno zadanie, także przy dwóch urządzeniach', async () => {
  await A.post('/api/sync', { upserts: [{ type: 'deal', id: 'krok1', data: { id: 'krok1', name: 'Stary format', stage: 'Oferta', contacts: [], owner: owner.name, nextStep: 'Zadzwonić po decyzję', nextDate: '2026-12-30' } }] });
  const one = browser(A.cookie), two = browser(A.cookie);
  await Promise.all([ready(one), ready(two)]);
  await Promise.all([one, two].map(x => until(() => x.E("db.task.some(t => t.rid === 'krok1')"), 'zadanie w aplikacji')));
  await one.E('srvSync()'); await two.E('srvSync()');
  const st = (await A.get('/api/state')).json.db;
  assert.deepEqual(st.task.filter((t: any) => t.rid === 'krok1').map((t: any) => [t.title, t.due, t.type, t.owner, t.done]), [['Zadzwonić po decyzję', '2026-12-30', 'call', owner.name, false]]);
  assert.equal(st.deal.find((d: any) => d.id === 'krok1').nextStep, '');
  assert.equal(st.deal.find((d: any) => d.id === 'krok1').name, 'Stary format');
  assert.deepEqual([...one.errs, ...two.errs], []);
  one.close(); two.close();
});
