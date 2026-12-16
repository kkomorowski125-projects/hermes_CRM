#!/usr/bin/env node
/* Zrzuty ekranu do dokumentacji (docs/img), bez zależności: wystarczy Google Chrome albo Chromium.
   Użycie:  node tools/screenshots.js              wszystkie zrzuty
            node tools/screenshots.js pulpit karta-szansy
   Inna przeglądarka: CHROME=/ścieżka/do/chrome node tools/screenshots.js
   Każdy zrzut startuje z czystym profilem przeglądarki i przykładowymi danymi; animacje są wyłączone, żeby obraz był powtarzalny.
   Zrzuty telefonu (390 × 844) powstają w ramce iframe, bo Chrome bez okna nie zwęża się poniżej 500 px; na macOS przycina je `sips`. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'img');
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(p => fs.existsSync(p));
if (!CHROME) { console.error('Nie znaleziono Chrome. Podaj ścieżkę: CHROME=/ścieżka/do/chrome node tools/screenshots.js'); process.exit(1); }

/* pomocnicze funkcje dostępne w scenariuszach jako H */
const HELPERS = `const H = {
  demo() { settings.userName = 'Kamil Komorowski'; settings.company = 'Hermes'; settings.targetSet = true;
    const b = document.createElement('button'); b.dataset.act = 'demo-quick'; document.body.appendChild(b); b.click(); b.remove(); },
  click(s) { const e = document.querySelector(s); if (!e) throw new Error('Brak elementu: ' + s); e.click(); },
  obj(o, v) { settings.objView = { ...settings.objView, [o]: v }; H.click('[data-act="go-obj"][data-obj="' + o + '"]'); },
  page(p, extra) { state.page = p; state.rec = null; Object.assign(state, extra || {}); render(); },
  dark() { document.documentElement.dataset.theme = 'dark'; },
  top() { window.scrollTo(0, 0); document.querySelectorAll('.main, #main').forEach(m => m.scrollTop = 0); }
};`;

const D = { w: 1440, h: 900 }, TALL = { w: 1440, h: 1400 }, PHONE = { w: 390, h: 844, phone: true };
const SHOTS = {
  'start-pusty': [D, ''],
  'pulpit': [D, 'H.demo()'],
  'pulpit-ciemny': [D, 'H.demo(); H.dark()'],
  'lejek-szans': [D, "H.demo(); H.obj('deal', 'board')"],
  'lejek-szans-ciemny': [D, "H.demo(); H.obj('deal', 'board'); H.dark()"],
  'lejek-leadow': [D, "H.demo(); H.obj('lead', 'board')"],
  'lista-leadow': [D, "H.demo(); H.obj('lead', 'list')"],
  'karta-szansy': [TALL, "H.demo(); openRecord('deal', 'd3')"],
  'karta-leada': [TALL, "H.demo(); openRecord('lead', 'l6')"],
  'karta-projektu': [TALL, "H.demo(); openRecord('project', db.project.find(p => !isSub(p)).id)"],
  'karta-abonamentu': [TALL, "H.demo(); openRecord('project', db.project.find(isSub).id)"],
  'follow-up': [D, "H.demo(); H.page('tasks'); openFollowUp(db.task.find(t => !t.done && t.obj), false)"],
  'nastepny-krok': [D, "H.demo(); openRecord('lead', 'l2'); H.click('.rec-next [data-act=\"done\"]')"],
  'wyszukiwarka': [D, "H.demo(); H.click('.search'); setTimeout(() => { const i = document.querySelector('#cmdq'); i.value = 'ka'; i.dispatchEvent(new Event('input', { bubbles: true })); }, 50)"],
  'analityka': [TALL, "H.demo(); H.page('analytics')"],
  'analityka-uklad': [D, "H.demo(); H.page('analytics'); H.click('[data-act=\"aedit\"]')"],
  'zadania': [D, "H.demo(); H.page('tasks')"],
  'kolejka-zadan': [D, "H.demo(); H.page('tasks'); startQueue()"],
  'kalendarz': [TALL, `H.demo(); const open = db.deal.filter(isOpen), sl = bkSlots();
    addAppt('deal', open[0].id, { title: 'Rozmowa wstępna', topic: 'Cennik dla 20 osób', at: sl[0].times[2], duration: 30, who: (contactsOf(open[0])[0] || {}).id, location: 'Google Meet', via: 'booking' });
    addAppt('deal', open[1].id, { title: 'Demo produktu', at: sl[1].times[4], duration: 45, who: (contactsOf(open[1])[0] || {}).id, location: 'Biuro klienta' });
    H.page('calendar', { calTab: 'meet', calView: 'list' })`],
  'kalendarz-tydzien': [D, `H.demo(); const open = db.deal.filter(isOpen), mon = wkMon(addDays(7)), at = (n, h) => wkAdd(mon, n) + 'T' + h, who = r => (contactsOf(r)[0] || {}).id;
    addAppt('deal', open[0].id, { title: 'Rozmowa wstępna', at: at(0, '09:30'), duration: 15, who: who(open[0]), location: 'Telefon', via: 'booking' });
    addAppt('deal', open[1].id, { title: 'Demo produktu', topic: 'Wdrożenie', at: at(1, '10:00'), duration: 60, who: who(open[1]), location: 'Biuro klienta' });
    addAppt('deal', open[2].id, { title: 'Spotkanie online', at: at(1, '10:30'), duration: 30, who: who(open[2]), location: 'Google Meet' });
    addAppt('deal', open[3].id, { title: 'Spotkanie online', topic: 'Oferta', at: at(2, '13:00'), duration: 45, who: who(open[3]), location: 'Google Meet', via: 'booking' });
    addAppt('deal', open[4].id, { title: 'Rozmowa wstępna', at: at(3, '11:00'), duration: 15, who: who(open[4]), location: 'Telefon' });
    addAppt('deal', open[5].id, { title: 'Prezentacja oferty', at: at(4, '14:00'), duration: 90, who: who(open[5]), location: 'Biuro klienta' });
    H.page('calendar', { calTab: 'meet', calView: 'week', calWeek: mon })`],
  'kalendarz-spotkanie': [D, `H.demo(); const r = db.deal.filter(isOpen)[1], mon = wkMon(addDays(7));
    const a = addAppt('deal', r.id, { title: 'Demo produktu', topic: 'Wdrożenie', at: wkAdd(mon, 1) + 'T10:00', duration: 60, who: (contactsOf(r)[0] || {}).id, location: 'Biuro klienta' });
    H.page('calendar', { calTab: 'meet', calView: 'week', calWeek: mon }); openAppt(a.id)`],
  'kalendarz-przeloz': [D, `H.demo(); const r = db.deal.filter(isOpen)[1], mon = wkMon(addDays(7));
    const a = addAppt('deal', r.id, { title: 'Demo produktu', topic: 'Wdrożenie', at: wkAdd(mon, 1) + 'T10:00', duration: 60, who: (contactsOf(r)[0] || {}).id, location: 'Biuro klienta' });
    H.page('calendar', { calTab: 'meet', calView: 'week', calWeek: mon }); openSchedule('', '', '', a.id)`],
  'kalendarz-typy': [D, "H.demo(); H.page('calendar', { calTab: 'types' })"],
  'kalendarz-dostepnosc': [D, "H.demo(); H.page('calendar', { calTab: 'avail' })"],
  'strona-klienta': [D, "H.demo(); H.page('calendar'); openBookPreview()"],
  'strona-klienta-termin': [D, "H.demo(); H.page('calendar'); openBookPreview('spotkanie'); setTimeout(() => { const t = document.querySelector('#bkPrev [data-bk=time]'); if (t) t.click(); }, 150)"],
  'strona-klienta-formularz': [D, "H.demo(); H.page('calendar'); openBookPreview('spotkanie'); setTimeout(() => { const t = document.querySelector('#bkPrev [data-bk=time]'); if (t) t.click(); const n = document.querySelector('#bkPrev [data-bk=next]'); if (n) n.click(); }, 150)"],
  'strona-klienta-telefon': [PHONE, "H.demo(); H.page('calendar'); openBookPreview('spotkanie')"],
  'projekty-tablica': [D, "H.demo(); H.obj('project', 'board')"],
  'abonamenty': [D, "H.demo(); H.page('subs')"],
  'ustawienia-etapy': [D, "H.demo(); H.page('settings', { settingsObj: 'stages' })"],
  'ustawienia-zespol': [D, "H.demo(); H.page('settings', { settingsObj: 'team' })"],
  'glos-nasluch': [D, "H.demo(); vc.open = true; vc.phase = 'listen'; vc.listening = true; vc.text = 'Nowy lead Kwiaciarnia Róża z Krakowa, kontakt Anna Mazur,'; vc.interim = 'właścicielka, telefon 501 300'; renderVoice()"],
  'glos-podglad': [D, "H.demo(); vc.open = true; vc.phase = 'listen'; renderVoice(); vc.text = VOICE_EX[0]; vc.interim = ''; vc.listening = false; renderVoice(); H.click('[data-act=\"vc-process\"]')"],
  'dialer-lista': [D, "H.demo(); H.page('dialer'); H.click('[data-act=\"dl-demo\"]')"],
  'dialer-rozmowa': [TALL, "H.demo(); DIAL.rng = (() => { const q = [0.55, 0.5, 0.1, 0.1, 0.3, 0.9]; return () => q.length ? q.shift() : Math.random(); })(); H.page('dialer'); H.click('[data-act=\"dl-demo\"]'); H.click('[data-act=\"dl-start\"]')"],
  'telefon-pulpit': [PHONE, 'H.demo()'],
  'telefon-lejek': [PHONE, "H.demo(); H.obj('deal', 'board')"],
  'telefon-lista': [PHONE, "H.demo(); H.obj('deal', 'list')"],
  'telefon-dodaj': [PHONE, "H.demo(); H.click('[data-act=\"m-add\"]')"],
  'telefon-etap': [PHONE, "H.demo(); H.obj('deal', 'board'); mStageSheet('deal', db.deal.find(isOpen).id)"]
};

const app = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const base = 'file://' + ROOT.split(path.sep).map(encodeURIComponent).join('/') + '/';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-zrzuty-'));
const want = process.argv.slice(2);
const names = want.length ? want : Object.keys(SHOTS);
const bad = names.filter(n => !SHOTS[n]);
if (bad.length) { console.error('Nieznane zrzuty: ' + bad.join(', ') + '\nDostępne: ' + Object.keys(SHOTS).join(', ')); process.exit(1); }

let ok = 0;
for (const name of names) {
  const [size, steps] = SHOTS[name];
  /* scenariusz uruchamia się po starcie aplikacji; błąd pokazuje się na zrzucie jako czerwony pasek */
  const inject = `<style>*,*::before,*::after{animation:none!important;transition:none!important}#toast{display:none!important}</style>
<script>${HELPERS}
window.addEventListener('load', () => setTimeout(() => { try { ${steps}; H.top(); } catch (e) {
  const d = document.createElement('div'); d.textContent = 'Błąd scenariusza: ' + e.message;
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;padding:12px;background:#c00;color:#fff;font:600 16px sans-serif';
  document.body.appendChild(d); } }, 300));
</script>`;
  const html = app.replace('<head>', `<head><base href="${base}">`).replace(/<\/body>\s*<\/html>\s*$/, inject + '</body></html>');
  const page = path.join(tmp, name + '.html');
  fs.writeFileSync(page, html);
  let url = 'file://' + page, win = `${size.w},${size.h}`;
  if (size.phone) {
    const frame = path.join(tmp, name + '-ramka.html');
    fs.writeFileSync(frame, `<!DOCTYPE html><body style="margin:0;display:flex;justify-content:center;background:#fff"><iframe src="file://${page}" style="width:${size.w}px;height:${size.h}px;border:0"></iframe></body>`);
    url = 'file://' + frame; win = `600,${size.h}`;
  }
  const out = path.join(OUT, name + '.png');
  const profile = fs.mkdtempSync(path.join(tmp, 'profil-'));
  try {
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${profile}`, '--force-device-scale-factor=1', '--virtual-time-budget=5000',
      `--window-size=${win}`, `--screenshot=${out}`, url], { stdio: 'ignore', timeout: 60000 });
    if (size.phone) {
      try { execFileSync('sips', ['-c', String(size.h), String(size.w), out], { stdio: 'ignore' }); }
      catch (e) { console.warn(`  ${name}: brak sips, zrzut ma 600 px szerokości (telefon na środku)`); }
    }
    ok++; console.log('  ✓ ' + name);
  } catch (e) { console.error('  ✗ ' + name + ': ' + e.message.split('\n')[0]); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Zapisano ${ok} z ${names.length} zrzutów w ${path.relative(ROOT, OUT)}`);
