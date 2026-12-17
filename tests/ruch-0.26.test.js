// Ruch 0.26: animacje są krótkie, wyłączają się przy „ogranicz ruch” i nie zmieniają logiki (zamknięte okno znika z DOM od razu)
const fs = require('fs');
const path = require('path');
const { boot, kit, ok, done } = require('./helpers');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

ok(/@media \(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:\.01ms!important;transition-duration:\.01ms!important\}\}/.test(css), 'ograniczenie ruchu w systemie wyłącza wszystkie animacje');
ok(/--t-fast:120ms;--t-base:180ms;--t-slow:240ms/.test(css), 'jedna skala czasu: 120, 180 i 240 ms');
const durs = [...css.matchAll(/animation:\s*[\w-]+ (\.?\d+(?:\.\d+)?)(m?s)/g)].map(m => m[2] === 'ms' ? +m[1] : +m[1] * 1000);
ok(durs.length > 20 && durs.every(v => v <= 1800), 'żadna jednorazowa animacja nie trwa dłużej niż 1,8 s');
ok(/#main\.d-in>\*\{animation:d-in/.test(css) && /details\.rec-more\[open\]>\.rec-more-pop\{[^}]*animation:pop/.test(css), 'wejście ekranu i menu „⋯” mają animację');

const w = boot(win => { win.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); });
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');

/* zmiana ekranu włącza d-in, ponowne rysowanie tego samego ekranu już nie */
E("state.page = 'overview'; render()");
click('[data-act="go-obj"][data-obj="deal"]');
ok(d.querySelector('#main').classList.contains('d-in'), 'przejście na inny ekran: treść wchodzi animacją');
E("document.querySelector('#main').classList.remove('d-in'); render()");
ok(!d.querySelector('#main').classList.contains('d-in'), 'ponowne rysowanie tego samego ekranu nie animuje go od nowa');

/* zamknięcie okna: oryginał znika od razu, kopia nie ma identyfikatorów ani interakcji */
E("openNextStep(db.deal[0] ? 'deal' : 'lead', (db.deal[0] || db.lead[0]).id, 'Następny krok', 'edit')");
ok(!!d.querySelector('#modalLayer .modal'), 'okno otwarte');
E('closeModal()');
const g = d.querySelector('body>.ghost');
ok(!d.querySelector('#modalLayer .modal') && !!g, 'zamknięcie: okno znika od razu, zostaje gasnąca kopia');
ok(g && !g.querySelector('[id]') && g.getAttribute('aria-hidden') === 'true', 'kopia nie ma identyfikatorów i jest ukryta dla czytników ekranu');
E("openNextStep(db.deal[0] ? 'deal' : 'lead', (db.deal[0] || db.lead[0]).id, 'Następny krok', 'edit')");
ok(!d.querySelector('body>.ghost'), 'nowe okno usuwa kopię poprzedniego');
E('closeModal()');

/* ograniczony ruch: bez kopii i bez animacji wejścia */
const w2 = boot(win => { win.matchMedia = q => ({ matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); });
const k2 = kit(w2);
k2.click('[data-act="demo-quick"]');
k2.E("state.page = 'overview'; render()");
k2.click('[data-act="go-obj"][data-obj="deal"]');
ok(!k2.d.querySelector('#main').classList.contains('d-in'), 'ograniczony ruch: ekran zmienia się bez animacji');
k2.E("openNextStep(db.deal[0] ? 'deal' : 'lead', (db.deal[0] || db.lead[0]).id, 'Następny krok', 'edit'); closeModal()");
ok(!k2.d.querySelector('body>.ghost'), 'ograniczony ruch: okno znika bez kopii');

done(errs.concat(k2.errs));
