// Wersja 0.21: design system „Modern Precision”: tokeny jasnego i ciemnego motywu, kontrast WCAG AA,
// przełącznik motywu (Ustawienia i paleta poleceń), kolory tylko z tokenów
const { boot, kit, ok, done } = require('./helpers');
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

/* tokeny: ostatnia definicja w :root (jasny) i w html[data-theme=dark] */
const block = sel => { const i = css.lastIndexOf(sel + '{'); return css.slice(i, css.indexOf('}', i)); };
const vars = b => Object.fromEntries([...b.matchAll(/(--[\w-]+):([^;]+);?/g)].map(m => [m[1], m[2].trim()]));
const light = vars(block(':root')), dark = { ...light, ...vars(block('html[data-theme=dark]')) };
const need = ['--bg', '--surface', '--surface-2', '--surface-3', '--border', '--border-strong', '--text-1', '--text-2', '--text-3', '--text-4', '--accent', '--accent-solid', '--accent-soft', '--accent-ink', '--success', '--warning', '--danger', '--info', '--s-1', '--s-4', '--s-16', '--r-sm', '--r-lg', '--h-md', '--sh-pop', '--side-w', '--side-min'];
ok(need.every(t => light[t]), 'tokeny: kolor, odstępy co 4 px, promienie, wysokości, cień warstw, panel');
ok(light['--accent'].toUpperCase() === '#6757F5' && light['--bg'].toUpperCase() === '#F7F7F5', 'akcent Electric Violet i tło z briefu');
ok(['--bg', '--surface', '--text-1', '--text-3', '--border', '--accent', '--accent-solid'].every(t => dark[t] !== light[t]), 'tryb ciemny ma własne, osobne wartości');
ok(/--ui:'Inter'/.test(block(':root')) && light['--serif'] === 'var(--ui)' && !/Source\+Serif/.test(html), 'jedna rodzina: Inter, bez szeryfu');
ok(parseInt(light['--side-w']) >= 220 && parseInt(light['--side-w']) <= 248 && parseInt(light['--side-min']) >= 60 && parseInt(light['--side-min']) <= 72, 'panel boczny: 220 do 248 px, zwinięty 60 do 72 px');

/* kontrast WCAG 2.2 AA liczony z tokenów (kolory nieprzezroczyste) */
const hex = v => { const h = v.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
const L = c => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const cr = (a, b) => { const x = L(hex(a)), y = L(hex(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
for (const [name, T] of [['jasny', light], ['ciemny', dark]]) {
  const pairs = [['--text-1', '--surface'], ['--text-2', '--surface'], ['--text-3', '--surface'], ['--text-4', '--surface'], ['--text-4', '--bg'], ['--text-3', '--surface-3'], ['--on-accent', '--accent-solid'], ['--on-strong', '--success-solid'], ['--on-inverse', '--inverse'], ['--danger', '--surface'], ['--success', '--surface'], ['--warning', '--surface'], ['--accent-ink', '--surface']];
  const bad = pairs.filter(([f, b]) => T[f].startsWith('#') && T[b].startsWith('#') && cr(T[f], T[b]) < 4.5).map(([f, b]) => `${f}/${b} ${cr(T[f], T[b]).toFixed(2)}`);
  ok(!bad.length, `motyw ${name}: tekst i etykiety z kontrastem AA (4,5:1)${bad.length ? ' ' + bad.join(', ') : ''}`);
}

/* kolory tylko z tokenów: poza definicjami zmiennych zostają pojedyncze wyjątki (cienie, logo) */
const loose = [...css.matchAll(/([\w-]+)\s*:\s*([^;{}]*#[0-9a-fA-F]{3,6}\b[^;{}]*)/g)].filter(m => !m[1].startsWith('--') && !/shadow|filter/.test(m[1]));
ok(loose.length <= 20, `kolory na sztywno poza tokenami: ${loose.length} (limit 20)`);
ok(/@media \(prefers-reduced-motion:reduce\)/.test(css), 'ograniczony ruch respektowany');

/* przełącznik motywu */
const w = boot();
const { d, errs, click, E } = kit(w);
ok(['light', 'dark'].includes(d.documentElement.dataset.theme), 'motyw ustawiony przed pierwszym renderem');
E("state.page = 'settings'; state.settingsObj = 'general'; render()");
ok(d.querySelectorAll('.theme-seg [data-act="theme"]').length === 3, 'Ustawienia: jasny, ciemny, systemowy');
click('.theme-seg [data-v="dark"]');
ok(d.documentElement.dataset.theme === 'dark' && w.localStorage.getItem('hermes-theme') === 'dark', 'wybór ciemnego motywu działa i jest zapamiętany');
ok(d.querySelector('.theme-seg [data-v="dark"]').getAttribute('aria-checked') === 'true', 'zaznaczony motyw ma aria-checked');
click('.theme-seg [data-v="light"]');
ok(d.documentElement.dataset.theme === 'light', 'powrót do jasnego');
E("openCmd('motyw')");
const rows = [...d.querySelectorAll('#cmdres [data-act="theme"]')];
ok(rows.length === 2 && rows.some(r => r.dataset.v === 'dark'), 'paleta poleceń: przełączanie motywu');
click('#cmdres [data-act="theme"][data-v="dark"]');
ok(d.documentElement.dataset.theme === 'dark' && !d.querySelector('#modalLayer .modal'), 'polecenie zmienia motyw i zamyka paletę');
E("openCmd('panel')");
ok(!!d.querySelector('#cmdres [data-act="side-toggle-cmd"]'), 'paleta poleceń: zwijanie panelu');
E('closeModal()');
done(errs);
