// Panel boczny w stylu HubSpot: menu CRM, zwijanie do ikon i zapamiętanie wyboru
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, key, E } = kit(w);
click('[data-act="demo-quick"]');

// 0.22: Home osobno, sekcje CRM, Sales Activities i Projects, bez Ustawień w menu
const items = [...d.querySelectorAll('#side .nav a')].map(a => a.textContent.replace(/\d+/g, '').trim());
ok(items[0] === 'Home' && d.querySelector('#side .nav a').dataset.home === '1', 'Home na samej górze');
ok(!!d.querySelector('#side .nav-sep.home-sep'), 'Home oddzielony mocniejszą linią');
ok([...d.querySelectorAll('#side .nav-sec')].map(x => x.textContent).join('|') === 'CRM|Sales Activities|Projects', 'trzy sekcje: CRM, Sales Activities, Projects');
ok(['Kontakty', 'Firmy', 'Leady', 'Szanse'].every((x, i) => items[1 + i] === x), 'w CRM kontakty, firmy, leady i szanse');
ok(['Zadania', 'Kalendarz', 'Dzwonienie'].every((x, i) => items[5 + i] === x), 'w Sales Activities zadania, kalendarz i dzwonienie');
ok(items[8] === 'Projekty' && items[9].startsWith('Abonamenty'), 'Projekty razem z Abonamentami');
ok(!items.includes('Ustawienia') && !items.includes('Tablice'), 'bez Ustawień i Tablic w menu');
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
