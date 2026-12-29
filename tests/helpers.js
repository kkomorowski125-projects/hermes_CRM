// Wspólne narzędzia testów: ładują index.html w jsdom i liczą wyniki.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function boot(pre) {
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously', url: 'http://localhost/',
    beforeParse(w) {
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.URL.createObjectURL = () => 'blob:x';
      w.URL.revokeObjectURL = () => {};
      if (pre) pre(w);
    }
  });
  return dom.window;
}
function navTo(s) {
  let m;
  if ((m = /data-page="list"\]\[data-obj="(\w+)"\]$/.exec(s))) return ['list', m[1]];
  if (/^\[data-act="go"\]\[data-page="pipeline"\]$/.test(s)) return ['board', 'deal'];
  if ((m = /^\[data-act="pview"\]\[data-v="(\w+)"\]$/.exec(s))) return ['board', m[1]];
  return null;
}
function kit(w) {
  const d = w.document, errs = [];
  w.addEventListener('error', e => errs.push(e.message));
  const click = s => {
    /* 0.22: Home nie ma już listy „Zacznij tutaj”, więc dane demo wczytujemy tą samą akcją przez tymczasowy przycisk */
    if (s === '[data-act="demo-quick"]' && !d.querySelector(s)) { const b = d.createElement('button'); b.dataset.act = 'demo-quick'; d.body.appendChild(b); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); b.remove(); return; }
    let el = typeof s === 'string' ? d.querySelector(s) : s;
    /* 0.22: leady, szanse i projekty otwiera pozycja w sekcji panelu (data-act="go-obj"), a widok Lista albo Pipeline jest zapamiętany */
    const nav = typeof s === 'string' && !el && navTo(s);
    if (nav) { w.eval(`settings.objView = { ...settings.objView, ${nav[1]}: '${nav[0]}' }`); el = d.querySelector(`[data-act="go-obj"][data-obj="${nav[1]}"]`); }
    /* 0.34: menu pokazuje tylko używane moduły, a Kontakty są w Klientach. Ukryte pozycje otwieramy tą samą akcją, co wyszukiwarka ⌘K */
    const hid = !el && typeof s === 'string' && (nav ? ['', 'obj', nav[1]] : /^(?:\[data-act="go(?:-obj)?"\])?\[data-(page|obj)="(\w+)"\]$/.exec(s));
    if (hid && ['contact', 'project', 'dialer', 'analytics', 'subs'].includes(hid[2])) { el = d.createElement('button'); el.dataset.act = hid[1] === 'obj' ? 'go-obj' : 'go'; el.dataset[hid[1]] = hid[2]; el.hidden = true; d.body.appendChild(el); setTimeout(() => el.remove(), 0); }
    if (!el) throw new Error('Brak elementu: ' + s); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  };
  const submit = s => d.querySelector(s).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const chg = (s, v) => { const i = d.querySelector(s); i.value = v; i.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const inp = (s, v) => { const i = d.querySelector(s); i.value = v; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const key = (t, k, o = {}) => t.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, ...o }));
  const txt = s => d.querySelector(s)?.textContent.replace(/\s+/g, ' ').trim();
  const E = s => w.eval(s);
  return { d, errs, click, submit, chg, inp, key, txt, E };
}
let failed = 0, passed = 0;
const ok = (c, m) => { if (c) passed++; else failed++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const wait = ms => new Promise(r => setTimeout(r, ms));
function done(errs) {
  if (errs && errs.length) { failed++; console.log('  ✗ błędy JavaScript: ' + errs.join(' | ')); }
  console.log(`  ${passed} zaliczonych, ${failed} niezaliczonych`);
  if (failed) process.exitCode = 1;
}
module.exports = { boot, kit, ok, wait, done };
