// Układ: style, które rozjeżdżały ekrany (opisy przełączników, przyciski bez tła, wykres MRR, szerokość ustawień)
const fs = require('fs'), path = require('path');
const { boot, kit, ok, done } = require('./helpers');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');

ok(!/<label class="[^"]*\bswitch\b/.test(src), 'klasa switch tylko na przycisku, opis z polem wyboru ma klasę check-line');
ok((src.match(/<label class="check-line">/g) || []).length === 2 && /\.check-line\{[^}]*inline-flex/.test(src), 'plan dnia i zdarzenia webhooków używają check-line');

const css = src.slice(0, src.indexOf('</style>'));
const rule = sel => css.split('\n').filter(l => l.startsWith(sel + '{')).join('');
ok(/background:/.test(rule('.sq-btn')), 'przycisk z ikoną ma własne tło, nie systemowe');
ok(/\.money-in \.cur-sel[^{]*\{[^}]*background:/.test(css), 'wybór waluty ma własne tło');
ok(/background:/.test(rule('.mrr-bars .mb b')), 'słupki MRR mają kolor');
ok(/\.save-alert\.err\{background:[^}]*var\(--surface\)/.test(css), 'pasek konfliktu zasłania treść pod spodem także w ciemnym motywie');
ok(!/style="max-width:1\d\d\dpx/.test(src.slice(src.indexOf('function renderSrvTeam'), src.indexOf('function renderSrvTeam') + 9000)), 'zespół na serwerze: panele na pełną szerokość');

for (const o of ['general', 'stages', 'project', 'products', 'auto', 'deal', 'templates']) {
  E(`state.page = 'settings'; state.settingsObj = '${o}'; render()`);
  ok([...d.querySelectorAll('#main .panel')].every(p => !p.style.maxWidth), `ustawienia ${o}: panele na pełną szerokość`);
}
done(errs);
