// Panel boczny w stylu HubSpot: menu CRM, zwijanie do ikon i zapamiętanie wyboru
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, key, E } = kit(w);
click('[data-act="demo-quick"]');

// 0.34: sześć stałych pozycji, reszta po pierwszym użyciu
const CORE = ['Home', 'Leady', 'Szanse', 'Klienci', 'Zadania', 'Kalendarz'];
const w0 = boot(), k0 = kit(w0), m0 = () => [...k0.d.querySelectorAll('#side .nav a')].map(a => a.dataset.label).join('|');
ok(m0() === CORE.join('|') && !k0.d.querySelector('#side .nav-sep'), 'nowa osoba widzi sześć pozycji: ' + m0());
ok(!k0.d.querySelector('#side .target'), 'cel sprzedaży dopiero po ustawieniu');
k0.E("db.project.push({ id: 'j1', name: 'Wdrożenie', phase: phaseNames()[0], status: 'Aktywny', contacts: [], created: today, mrr: 0 }); render()");
ok(m0() === [...CORE, 'Projekty'].join('|') && !!k0.d.querySelector('#side .nav-sep'), 'Projekty po pierwszym projekcie');
k0.E('db.project[0].mrr = 500; render()');
ok(m0() === [...CORE, 'Projekty', 'Abonamenty'].join('|'), 'Abonamenty po pierwszej opłacie miesięcznej');
k0.E("db.deal.push({ id: 'd1', name: 'Test', stage: 'Wygrana', closedAt: today, value: 100, contacts: [], created: today }); settings.targetSet = true; render()");
ok(m0().endsWith('|Analityka') && !!k0.d.querySelector('#side .target'), 'Analityka po pierwszej zamkniętej szansie, cel po ustawieniu');
k0.E('db.project = []; db.deal = []; state.page = \'analytics\'; render()');
ok(m0().endsWith('|Analityka'), 'otwarty moduł ma swoją pozycję');
k0.E('openCmd()');
ok(['Projekty', 'Abonamenty', 'Analityka', 'Dzwonienie', 'Kontakty'].every(x => k0.d.querySelector('#modalLayer, .cmd, body').textContent.includes(x)), 'wyszukiwarka otwiera także ukryte moduły');

const items = [...d.querySelectorAll('#side .nav a')].map(a => a.dataset.label);
ok(items[0] === 'Home' && d.querySelector('#side .nav a').dataset.home === '1', 'Home na samej górze');
ok(CORE.every((x, i) => items[i] === x) && ['Projekty', 'Abonamenty', 'Zespół', 'Analityka'].every(x => items.includes(x)), 'z danymi: stałe pozycje, a pod nimi używane moduły');
ok(!items.includes('Ustawienia') && !items.includes('Tablice'), 'bez Ustawień i Tablic w menu');
E("goObj('contact'); render()");
ok(d.querySelector('#side .nav a.on').dataset.label === 'Klienci' && !!d.querySelector('main [data-act="go-obj"][data-obj="company"][aria-pressed="false"]'), 'Kontakty są w Klientach, z przełącznikiem na Firmy');
E("goObj('lead'); render()");
ok(!!d.querySelector('main [data-act="go"][data-page="dialer"]'), 'Dzwonienie otwiera przycisk w Leadach');
click('[data-act="go-obj"][data-obj="company"]');
ok(E('state.page') === 'list' && E('state.obj') === 'company', 'Firmy otwierają listę');
ok(d.querySelector('[data-act="go-obj"][data-obj="company"]').classList.contains('on'), 'pozycja podświetlona');
click('[data-act="go-obj"][data-obj="deal"]');
ok(E('state.page') === 'pipeline' && E('state.pView') === 'deal' && !!d.querySelector('.kanban'), 'Szanse otwierają pipeline');
click('[data-act="oview"][data-obj="deal"][data-v="list"]');
ok(E('state.page') === 'list' && E('state.obj') === 'deal' && E('settings.objView.deal') === 'list', 'przełącznik Lista zapamiętany');
click('[data-act="go-obj"][data-obj="lead"]'); click('[data-act="go-obj"][data-obj="deal"]');
ok(E('state.page') === 'list', 'Szanse wracają do wybranego widoku listy');
click('[data-act="oview"][data-obj="deal"][data-v="board"]'); ok(E('state.page') === 'pipeline', 'powrót do widoku pipeline');
click('#side .profile'); ok(E('state.page') === 'settings' && !!d.querySelector('.profile-card'), 'profil otwiera ekran profilu z ustawieniami');

ok(!E('sideMin()'), 'panel domyślnie rozwinięty');
click('[data-act="side-toggle"]');
ok(E('sideMin()') && w.localStorage.getItem('hermes-side-min') === '1', 'zwijanie działa i jest zapamiętane');
ok(d.querySelector('[data-act="side-toggle"]').getAttribute('aria-label') === 'Rozwiń panel' && !!d.querySelector('#side .side-head [data-act="side-toggle"]'), 'przycisk proponuje rozwinięcie');
ok([...d.querySelectorAll('#side .nav a[data-label]')].every(a => a.dataset.label), 'każda pozycja ma podpis do podpowiedzi');
key(d.body, '[');
ok(!E('sideMin()') && w.localStorage.getItem('hermes-side-min') === '0', 'klawisz [ rozwija panel');

const w2 = boot(x => x.localStorage.setItem('hermes-side-min', '1'));
ok(w2.document.documentElement.classList.contains('side-min'), 'zwinięty panel po ponownym otwarciu');
done(errs);
