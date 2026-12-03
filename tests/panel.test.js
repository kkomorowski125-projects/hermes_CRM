// Panel boczny w stylu HubSpot: menu CRM, zwijanie do ikon i zapamiętanie wyboru
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, key, E } = kit(w);
click('[data-act="demo-quick"]');

const fly = () => d.querySelector('#sideFly');
ok(!d.querySelector('#side .nav-label'), 'bez nagłówków sekcji, tylko separatory');
ok(d.querySelectorAll('#side .nav-sep').length === 2, 'dwa separatory grup');
ok(!!d.querySelector('#side .nav-trigger[aria-haspopup="menu"]'), 'przycisk CRM z menu');
ok(fly().hidden, 'menu CRM zamknięte na starcie');
click('#side .nav-trigger');
ok(!fly().hidden && d.querySelector('#side .nav-trigger').getAttribute('aria-expanded') === 'true', 'kliknięcie otwiera menu CRM');
ok(fly().querySelectorAll('a[role="menuitem"]').length === 5, 'w menu leady, szanse, projekty, firmy i kontakty');
click('#sideFly [data-obj="company"]');
ok(E('state.page') === 'list' && E('state.obj') === 'company', 'wybór z menu otwiera listę firm');
ok(d.querySelector('#side .nav-trigger').classList.contains('on'), 'CRM podświetlone na liście obiektu');
ok(fly().hidden, 'menu zamyka się po przejściu');
key(d.querySelector('#side .nav-trigger'), 'ArrowDown');
ok(!fly().hidden && d.activeElement === fly().querySelector('a.on'), 'strzałka otwiera menu i ustawia fokus na bieżącym obiekcie');
key(d.activeElement, 'Escape');
ok(fly().hidden && d.activeElement === d.querySelector('#side .nav-trigger'), 'Esc zamyka menu i wraca na przycisk');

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
