// Dialer równoległy: lista do dzwonienia, przykładowa lista, linie, łączenie z pierwszą odebraną, wyniki, tryb z własnego telefonu
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, chg, txt, E, key } = kit(w);
click('[data-act="demo-quick"]');
const seen = []; const look = () => seen.push(txt('main'), txt('#modalLayer') || '');

/* menu i pusta lista */
ok(!!d.querySelector('[data-page="dialer"]'), 'Dzwonienie w menu');
click('[data-page="dialer"]');
ok(E('state.page') === 'dialer' && /Dzwonienie/.test(txt('main h1')), 'strona Dzwonienie');
look(); ok(/art\. 398/.test(txt('main')), 'przypomnienie o zgodzie na telefon');
const before = E('dialQueue().length');
ok(before >= 1 && E(`dialQueue().every(it => isOpenLead(find('lead', it.lid)) && find('contact', it.cid).phone)`), 'kolejka: otwarte leady z numerem');

/* przykładowa lista */
click('[data-act="dl-demo"]');
ok(E('db.lead.filter(l => l.seed === "dialer").length') === 40, 'dodano 40 leadów do zadzwonienia');
ok(E('dialQueue().length') === before + 40, 'kolejka z przykładową listą');
ok(E(`find('lead', dialQueue()[0].lid).status`) === 'Nowy', 'najpierw nowe leady');
ok(d.querySelectorAll('.dl-row').length === before + 40, 'wiersze na liście');
const skipId = d.querySelector('.dl-row input').dataset.id;
{ const cb = d.querySelector(`[data-role="dl-skip"][data-id="${skipId}"]`); cb.checked = false; cb.dispatchEvent(new w.Event('change', { bubbles: true })); }
ok(E(`DIAL.skip.has('${skipId}')`) && d.querySelector(`[data-role="dl-skip"][data-id="${skipId}"]`).closest('.dl-row').classList.contains('off'), 'odznaczony lead wyszarzony');
ok(/do zadzwonienia/.test(txt('main .eyebrow')), 'licznik osób');

/* ustawienia */
click('[data-act="dl-set"][data-k="lines"][data-v="3"]');
ok(E('dl().lines') === 3, 'trzy linie naraz');
chg('#dl-script', 'Dzień dobry, {imie}! Tu {ja}. Dzwonię do {firma}.');
ok(/\{imie\}/.test(E('dl().script')), 'skrypt zapisany w ustawieniach');

/* sesja równoległa ze sterowanym czasem i losowaniem */
let T = 1e12; const seq = [];
E(`DIAL.auto = false; DIAL.now = () => window.__T; DIAL.rng = () => window.__R.length ? window.__R.shift() : 0.5;`);
w.__T = T; w.__R = seq;
// linia 1 nie odbiera (0.55), linia 2 odbiera (0.1), linia 3 poczta głosowa (0.3); czasy dzwonienia z kolejnych losowań
seq.push(0.55, 0.5, 0.1, 0.1, 0.3, 0.9);
click('[data-act="dl-start"]');
ok(!!E('DIAL.s') && E('DIAL.s.n') === 3, 'sesja na trzech liniach');
ok(!E('DIAL.s.queue').some(it => it.lid === skipId), 'odznaczony lead pominięty');
E('dialTick()');
ok(E('DIAL.s.lines.every(L => L.st === "dial")') && E('DIAL.s.st.dialed') === 3, 'trzy numery wybierane naraz');
ok(d.querySelectorAll('.dl-line').length === 3 && /Wybieranie/.test(txt('#dl-lines')), 'linie na ekranie');
w.__T = T + 1000; E('dialTick()');
ok(E('DIAL.s.lines.every(L => L.st === "ring")'), 'dzwoni');
const l2 = E('DIAL.s.lines[1].it.lid'), l1 = E('DIAL.s.lines[0].it.lid'), q0 = E('DIAL.s.queue.length');
w.__T = T + 5000; E('dialTick()');
ok(E('DIAL.s.conn && DIAL.s.conn.it.lid') === l2, 'połączono z pierwszą osobą, która odebrała');
ok(E('DIAL.s.lines[0].st') === 'held' && E('DIAL.s.lines[2].st') === 'held', 'pozostałe linie rozłączone');
ok(E('DIAL.s.queue[0].lid') === l1 && E('DIAL.s.queue.length') === q0 + 2, 'rozłączone leady wracają na początek kolejki');
ok(E('DIAL.s.st.dialed') === 1 && E('DIAL.s.st.ans') === 1, 'statystyki liczą tylko prawdziwe połączenia');
look(); ok(/Rozmowa/.test(txt('#dl-conn')) && /Dzień dobry/.test(txt('.dl-script')), 'karta rozmowy ze skryptem');
ok(!/\{imie\}|\{firma\}|\{ja\}/.test(txt('.dl-script')), 'pola skryptu podstawione');
w.__T = T + 9000; E('dialTick()');
ok(E('DIAL.s.lines.filter(L => L.st === "idle").length') === 2 && E('DIAL.s.st.dialed') === 1, 'podczas rozmowy Hermes nie wybiera nowych numerów');

/* wynik: umówione spotkanie */
key(d.body, '1');
ok(E('DIAL.s.pick') === 'meet' && !!d.querySelector('.dl-when .chip-btn.on'), 'klawisz 1: spotkanie z terminami z dostępności');
const when = E('DIAL.s.when');
d.querySelector('#dl-note').value = 'Chcą pokazu w przyszłym tygodniu, decyduje właściciel.';
seq.push(0.55, 0.5, 0.3, 0.5, 0.97, 0.5);
key(d.body, 'Enter');
const L2 = E(`find('lead', '${l2}')`);
ok(L2.status === 'W kontakcie' && E(`planOf('lead', find('lead', '${l2}')).kind`) === 'appt' && E(`planOf('lead', find('lead', '${l2}')).due`) === when.slice(0, 10), 'lead w kontakcie, spotkanie jest jego planem');
ok(E(`db.activity.some(a => a.type === 'appt' && a.rid === '${l2}' && a.at === '${when}' && a.via === 'dialer')`), 'spotkanie w kalendarzu');
ok(E(`db.activity.some(a => a.type === 'call' && a.rid === '${l2}' && /pokazu/.test(a.text) && a.outcome === 'Rozmowa odbyta')`), 'rozmowa z notatką w historii');
ok(E('DIAL.s.st.meet') === 1 && E('DIAL.s.st.talk') === 1 && !E('DIAL.s.conn'), 'statystyki sesji');
look(); ok(/Umówione spotkanie/.test(txt('#dl-log')), 'wynik na liście sesji');

/* kolejna runda: nieodebrane i poczta głosowa trafiają do historii */
const ids = E('DIAL.s.lines.map(L => L.it.lid)');
w.__T = T + 20000; E('dialTick()'); w.__T = T + 30000; E('dialTick()');
ok(E(`db.activity.some(a => a.rid === '${ids[0]}' && a.outcome === 'Nie odebrano')`), 'nieodebrane w historii');
ok(E(`db.activity.some(a => a.rid === '${ids[1]}' && a.outcome === 'Wiadomość głosowa' && /nagraną/.test(a.text))`), 'poczta głosowa z nagraną wiadomością');
ok(E(`find('contact', find('lead', '${ids[2]}').contacts[0]).phoneBad`) === true, 'zły numer oznaczony na kontakcie');
ok(E(`DIAL.s.queue.some(it => it.lid === '${ids[0]}')`) && !E(`DIAL.s.queue.some(it => it.lid === '${ids[1]}')`), 'nieodebrane wraca na koniec listy, poczta głosowa nie');
ok(E(`planOf('lead', find('lead', '${ids[0]}')).type`) === 'call' && E(`planOf('lead', find('lead', '${ids[0]}')).due`) === E('addDays(1)'), 'zadanie: telefon przełożony na jutro');

/* dwie osoby odbierają naraz: druga jest porzucona i dostaje oddzwonienie */
seq.length = 0; seq.push(0.1, 0.1, 0.1, 0.1, 0.55, 0.9);
w.__T = T + 40000; E('dialTick()');
w.__T = T + 50000; E('dialTick()'); w.__T = T + 60000; E('dialTick()');
ok(!!E('DIAL.s.conn') && E('DIAL.s.st.drop') === 1, 'porzucone połączenie policzone');
ok(E(`db.activity.some(a => a.via === 'dialer' && /przeprosił/.test(a.text))`), 'porzucone: przeprosiny i oddzwonienie');

/* nie dzwonić więcej */
const cur = E('DIAL.s.conn.it');
click('[data-act="dl-pick"][data-k="dnc"]');
click('[data-act="dl-save"]');
ok(E(`find('lead', '${cur.lid}').status`) === 'Odrzucony' && E(`find('contact', '${cur.cid}').noCall`) === true, 'nie dzwonić więcej: lead odrzucony, kontakt wykluczony');
ok(!E(`dialQueue({ ...dl(), filter: 'open', skipToday: false }).some(it => it.cid === '${cur.cid}')`), 'osoba nie trafia do kolejnych sesji');

/* pauza i zakończenie */
key(d.body, ' ');
ok(E('DIAL.s.paused') === true && E('DIAL.s.lines.every(L => L.st === "idle" || L.st === "conn")'), 'spacja: pauza zwalnia linie');
click('[data-act="dl-stop"]');
ok(!E('DIAL.s') && /Podsumowanie sesji/.test(txt('.modal')), 'podsumowanie po zakończeniu');
look(); ok(/Spotkania\s*1/.test(txt('.modal')), 'w podsumowaniu jedno spotkanie');
click('.modal [data-act="close-modal"]');
ok(E('dialQueue().every(it => !find("lead", it.lid).dialN || true)') && E(`!dialQueue().some(it => it.lid === '${l2}')`), 'dziś wybrane numery pominięte przy kolejnej sesji');

/* tryb z własnego telefonu */
click('[data-act="dl-set"][data-k="mode"][data-v="phone"]');
ok(E('dl().mode') === 'phone' && !d.querySelector('[data-k="lines"]'), 'tryb telefonu bez wyboru linii');
click('[data-act="dl-start"]');
ok(E('DIAL.s.n') === 1 && !!E('DIAL.s.conn.manual'), 'jedna osoba naraz');
look(); ok(/^tel:\+?\d+$/.test(d.querySelector('.dl-tel').getAttribute('href')), 'link do połączenia w telefonie');
const m1 = E('DIAL.s.conn.it.lid');
key(d.body, 'w');
ok(E('DIAL.s.pick') === 'vm', 'klawisz W: poczta głosowa');
click('[data-act="dl-save"]');
ok(E(`db.activity.some(a => a.rid === '${m1}' && a.outcome === 'Wiadomość głosowa')`) && E('DIAL.s.conn.it.lid') !== m1, 'zapis i od razu kolejna osoba');
click('[data-act="dl-pick"][data-k="later"]');
click('[data-act="dl-when"]:nth-of-type(2)');
const m2 = E('DIAL.s.conn.it.lid'), w2 = E('DIAL.s.when');
click('[data-act="dl-save"]');
ok(E(`tasksOf('lead', '${m2}').some(t => !t.done && t.title === 'Oddzwonić' && t.due === '${w2}'.slice(0, 10) && t.time === '${w2}'.slice(11, 16))`), 'oddzwonić w wybranym terminie');
click('[data-act="dl-stop"]');
ok(!E('DIAL.s'), 'koniec sesji');

/* teksty bez myślników jako interpunkcji */
const src = seen.join(' ') + E('JSON.stringify(DL_OUT) + JSON.stringify(DL_MISS) + JSON.stringify(DL_ST) + DL_DEF.script');
ok(!/ [-–—] /.test(src), 'bez myślników w tekstach dialera');

done(errs);
