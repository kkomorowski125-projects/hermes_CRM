// Dzwonienie z własnego telefonu: lista, sesja osoba po osobie, automatyczne kolejne połączenie, wyniki, ponowienia
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, chg, txt, E, key } = kit(w);
click('[data-act="demo-quick"]');
const seen = []; const look = () => seen.push(txt('main'), txt('#modalLayer') || '');
w.__calls = [];
E('DIAL.open = href => window.__calls.push(href)');
const calls = w.__calls;
/* leady do sesji: n sztuk z numerami +48600000001 i dalej */
E(`window.__add = (n, extra = {}) => { const out = []; for (let i = 0; i < n; i++) { const k = (window.__n = (window.__n || 0) + 1);
  const c = { id: 'tc' + k, name: 'Firma ' + k, created: today }, p = { id: 'tp' + k, name: 'Osoba ' + k, phone: '600 000 ' + String(k).padStart(3, '0'), company: c.id, created: today };
  const l = { id: 'tl' + k, name: c.name, company: c.id, contacts: [p.id], source: 'Targi', status: LEAD_NEW(), statusAt: today, owner: me(), created: today, disqReason: '', dealId: '', ...extra };
  db.company.push(c); db.contact.push(p); db.lead.push(l); out.push(l.id); } return out; }`);

/* menu i lista */
click('[data-page="dialer"]');
ok(E('state.page') === 'dialer' && /Dzwonienie/.test(txt('main h1')), 'strona Dzwonienie');
look(); ok(/art\. 398/.test(txt('main')), 'przypomnienie o zgodzie na telefon');
const before = E('dialQueue().length');
ok(before >= 1 && E(`dialQueue().every(it => isOpenLead(find('lead', it.lid)) && find('contact', it.cid).phone)`), 'kolejka: otwarte leady z numerem');
ok(!d.querySelector('.dl-mode') && !d.querySelector('[data-act="dl-demo"]') && !d.querySelector('[data-k="lines"]'), 'bez wyboru trybu, linii i przykładowej listy');
ok(!/symulacj|równoległ/i.test(txt('main')), 'bez wzmianki o symulacji');
E('__add(8)'); E('__add(1, { seed: "dialer" })'); E('renderMain()');
ok(E('dialQueue().length') === before + 8 && !E('dialQueue().some(it => it.lid === "tl9")'), 'leady z dawnej przykładowej listy nie trafiają do kolejki');
const skipId = d.querySelector('.dl-row input').dataset.id;
{ const cb = d.querySelector(`[data-role="dl-skip"][data-id="${skipId}"]`); cb.checked = false; cb.dispatchEvent(new w.Event('change', { bubbles: true })); }
ok(E(`DIAL.skip.has('${skipId}')`) && d.querySelector(`[data-role="dl-skip"][data-id="${skipId}"]`).closest('.dl-row').classList.contains('off'), 'odznaczony lead wyszarzony');
chg('#dl-script', 'Dzień dobry, {imie}! Tu {ja}. Dzwonię do {firma}.');
ok(/\{imie\}/.test(E('dl().script')), 'skrypt zapisany w ustawieniach');

/* dawne ustawienie symulacji nie włącza jej z powrotem */
E(`settings.dialer = { ...settings.dialer, mode: 'sim', lines: 3, vmDrop: true }`);
const acts0 = E('db.activity.length');
click('[data-act="dl-start"]');
const cur = () => E('DIAL.s.conn.it.lid'), tel = id => E(`telHref(find('contact', find('lead', '${id}').contacts[0]).phone)`);
ok(!!E('DIAL.s') && calls.length === 1 && calls[0] === tel(cur()) && /^tel:\+48\d{9}$/.test(calls[0]), 'start od razu dzwoni do pierwszej osoby');
ok(E('db.activity.length') === acts0 && !E('db.contact.some(c => c.phoneBad)'), 'sam start niczego nie zapisuje przy leadach');
ok(!E('DIAL.s.queue').some(it => it.lid === skipId) && cur() !== skipId, 'odznaczony lead pominięty');
look(); ok(/Dzień dobry/.test(txt('.dl-script')) && !/\{imie\}|\{firma\}|\{ja\}/.test(txt('.dl-script')), 'skrypt z podstawionymi polami');
ok(/^tel:\+48\d{9}$/.test(d.querySelector('.dl-tel').getAttribute('href')), 'link do połączenia');
d.querySelector('.dl-tel').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); key(d.body, 'd');
ok(calls.length === 3 && calls.every(c => c === calls[0]) && E('DIAL.s.st.dialed') === 1, 'przycisk i klawisz D dzwonią ponownie, numer liczony raz');

/* notatka przetrwa odświeżenie */
{ const n = d.querySelector('#dl-note'); n.value = 'Decyduje właściciel.'; n.dispatchEvent(new w.Event('input', { bubbles: true })); }
E('renderMain()');
ok(d.querySelector('#dl-note').value === 'Decyduje właściciel.', 'notatka zostaje po odświeżeniu ekranu');

/* bez wyniku nic się nie zapisuje i nie dzwoni */
key(d.body, 'Enter');
ok(calls.length === 3 && E('db.activity.length') === acts0, 'Enter bez wyniku nic nie robi');

/* krótka lista wyników */
ok(d.querySelectorAll('#dl-res option').length === 8 && d.querySelector('.dl-do .primary-button').disabled, 'siedem wyników na liście rozwijanej, bez wyniku nie da się zapisać');
chg('#dl-res', 'no'); ok(!!d.querySelector('[data-role="dl-dnc"]') && !d.querySelector('.dl-do .primary-button').disabled, 'nie zainteresowany: pole „Nie dzwonić więcej”');
chg('#dl-res', ''); ok(E('DIAL.s.pick') === '' && !d.querySelector('[data-role="dl-dnc"]') && d.querySelector('#dl-note').value === 'Decyduje właściciel.', 'zmiana wyniku nie rusza notatki');

/* spotkanie */
const a = cur();
key(d.body, '1');
ok(E('DIAL.s.pick') === 'meet' && !!d.querySelector('.dl-when .chip-btn.on'), 'klawisz 1: spotkanie z terminami z dostępności');
const when = E('DIAL.s.when');
key(d.body, 'Enter');
ok(E(`find('lead', '${a}').status`) === 'W kontakcie' && E(`planOf('lead', find('lead', '${a}')).kind`) === 'appt', 'lead w kontakcie, spotkanie jest jego planem');
ok(E(`db.activity.some(x => x.type === 'appt' && x.rid === '${a}' && x.at === '${when}' && x.via === 'dialer')`), 'spotkanie w kalendarzu');
ok(E(`db.activity.some(x => x.type === 'call' && x.rid === '${a}' && /Decyduje/.test(x.text) && x.outcome === 'Rozmowa odbyta' && x.dur === undefined)`), 'rozmowa z notatką w historii, bez zgadywania czasu rozmowy');
ok(calls.length === 4 && cur() !== a && calls[3] === tel(cur()), 'zapis od razu dzwoni do kolejnej osoby');
ok(d.querySelector('#dl-note').value === '' && E('DIAL.s.pick') === '', 'kolejna osoba zaczyna od pustej notatki i wyniku');
look(); ok(/Umówione spotkanie/.test(txt('#dl-log')), 'wynik na liście sesji');

/* nieodebrane: wraca raz na koniec listy, zadanie na jutro */
const b = cur();
key(d.body, 'q');
ok(cur() !== b && calls.length === 5 && calls[4] === tel(cur()), 'nieodebrane zapisuje się jednym klawiszem i dzwoni dalej');
ok(E(`db.activity.some(x => x.rid === '${b}' && x.outcome === 'Nie odebrano')`) && E(`planOf('lead', find('lead', '${b}')).due`) === E('addDays(1)'), 'nieodebrane w historii, telefon jutro');
ok(E(`DIAL.s.queue[DIAL.s.queue.length - 1].lid`) === b, 'nieodebrane wraca na koniec listy');

/* poczta głosowa, oddzwonić, zły numer */
const v = cur(); key(d.body, '5'); key(d.body, 'Enter');
ok(E(`db.activity.some(x => x.rid === '${v}' && x.outcome === 'Wiadomość głosowa')`) && !E(`DIAL.s.queue.some(it => it.lid === '${v}')`), 'poczta głosowa zapisana, bez ponowienia');
const m2 = cur(); chg('#dl-res', 'later'); click('[data-act="dl-when"]:nth-of-type(2)');
const w2 = E('DIAL.s.when'); click('[data-act="dl-save"]');
ok(E(`tasksOf('lead', '${m2}').some(t => !t.done && t.title === 'Oddzwonić' && t.due === '${w2}'.slice(0, 10))`), 'oddzwonić w wybranym terminie');
const z = cur(); chg('#dl-res', 'bad'); click('[data-act="dl-save"]');
ok(E(`find('contact', find('lead', '${z}').contacts[0]).phoneBad`) === true, 'zły numer oznaczony na kontakcie');

/* pomiń: pokazuje kolejną osobę, ale nie dzwoni */
const n0 = calls.length, s0 = cur(); click('[data-act="dl-skipone"]');
ok(cur() !== s0 && calls.length === n0 && /^Zadzwoń \+/.test(txt('.dl-tel')), 'pomiń nie dzwoni samo');

/* nie dzwonić więcej: także gdy ta sama osoba czeka przy innym leadzie */
const x = cur(), px = E(`find('lead', '${x}').contacts[0]`);
E(`db.lead.push({ ...find('lead', '${x}'), id: 'tdup' }); DIAL.s.queue.unshift({ lid: 'tdup', cid: '${px}' })`);
chg('#dl-res', 'no');
{ const c = d.querySelector('[data-role="dl-dnc"]'); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true })); }
click('[data-act="dl-save"]');
ok(E(`find('lead', '${x}').status`) === 'Odrzucony' && E(`find('contact', '${px}').noCall`) === true, 'nie dzwonić więcej: lead odrzucony, kontakt wykluczony');
ok(cur() !== 'tdup' && calls.slice(n0).every(c => c !== tel('tdup')), 'Hermes nie dzwoni do tej osoby przy innym leadzie');
ok(!E(`dialQueue({ ...dl(), filter: 'open', skipToday: false }).some(it => it.cid === '${px}')`), 'osoba nie trafia do kolejnych sesji');

/* cofnij: przywraca leada, zadania, kontakt i osobę na ekranie, bez dzwonienia */
const state0 = id => E(`JSON.stringify([find('lead', '${id}'), find('contact', find('lead', '${id}').contacts[0]), db.task.filter(t => t.rid === '${id}'), db.activity.filter(x => x.rid === '${id}' || x.rid === find('lead', '${id}').contacts[0])])`);
E('__add(3).forEach(id => DIAL.s.queue.push({ lid: id, cid: id.replace("tl", "tp") }))');
for (const k of ['6', 'q', '1', '2', '3', '4', '5']) {
  const u = cur(), was = state0(u), qn = E('DIAL.s.queue.length'), ln = E('DIAL.s.log.length'), st = E('JSON.stringify(DIAL.s.st)');
  key(d.body, k); if (/\d/.test(k)) key(d.body, 'Enter');
  ok(cur() !== u && state0(u) !== was, `klawisz ${k}: zapisany`);
  const cn = calls.length; click('[data-act="dl-undo"]');
  ok(cur() === u && state0(u) === was && E('DIAL.s.queue.length') === qn && E('DIAL.s.log.length') === ln && E('JSON.stringify(DIAL.s.st)') === st && calls.length === cn, `klawisz ${k}: cofnięty w całości`);
}
/* cofnięcie nie kasuje wpisów, które w międzyczasie doszły przy innych rekordach */
key(d.body, 'q'); E(`logAct('lead', 'l1', 'note', 'Wpis w międzyczasie')`); click('[data-act="dl-undo"]');
ok(E(`db.activity.some(x => x.text === 'Wpis w międzyczasie')`), 'cofnięcie zostawia nowsze wpisy');

/* zmiana danych po zapisie blokuje cofnięcie, żeby jej nie nadpisać */
{ const u = cur(); key(d.body, 'q'); const nxt = cur(); E(`find('lead', '${u}').source = 'Targi 2027'`); click('[data-act="dl-undo"]');
  ok(cur() === nxt && E(`find('lead', '${u}').source`) === 'Targi 2027', 'cofnięcie nie nadpisuje późniejszych zmian'); }
{ const sl = E('dlSlots()'); ok(sl.length <= 4 && new Set(sl.map(t => t.slice(0, 10))).size >= 2, 'propozycje terminów z różnych dni'); }

/* własny termin: tylko w przyszłości */
{ const u = cur(); key(d.body, '2'); const i = d.querySelector('#dl-at');
  i.value = '2020-01-01T10:00'; i.dispatchEvent(new w.Event('change', { bubbles: true })); key(d.body, 'Enter');
  ok(cur() === u, 'termin w przeszłości nie przechodzi');
  const at = E('addDays(5)') + 'T14:30'; i.value = at; i.dispatchEvent(new w.Event('change', { bubbles: true }));
  ok(!d.querySelector('.dl-when .chip-btn.on'), 'własny termin odznacza podpowiedzi');
  key(d.body, 'Enter');
  ok(E(`tasksOf('lead', '${u}').some(t => t.title === 'Oddzwonić' && t.due === '${at.slice(0, 10)}' && t.time === '14:30')`), 'oddzwonić o podanej godzinie'); }

/* dzwoń po kolei wyłączone: zapis pokazuje następną osobę, ale nie dzwoni */
{ const cb = d.querySelector('.dl-bar [data-k="auto"]'); cb.checked = false; cb.dispatchEvent(new w.Event('change', { bubbles: true }));
  const cn = calls.length, u = cur(); key(cb, '2'); click('[data-act="dl-when"]:nth-of-type(5)');
  ok(E('DIAL.s.pick') === 'later' && E('DIAL.s.when') === E('addDays(90)') && /pokaż następną/.test(txt('.dl-save')) && /Oddzwonić/.test(txt('.dl-next')), 'skróty działają po kliknięciu przełącznika, widać co się stanie');
  key(d.body, 'Enter');
  ok(cur() !== u && calls.length === cn && d.querySelector('.dl-tel').classList.contains('primary-button'), 'bez dzwonienia po kolei: zapis nie dzwoni, czeka przycisk Zadzwoń'); }
click('[data-act="dl-stop"]'); ok(!E('DIAL.s'), 'koniec sesji');
look(); ok(/Podsumowanie sesji/.test(txt('.modal')) && /Spotkania\s*1/.test(txt('.modal')), 'podsumowanie po zakończeniu');
click('.modal [data-act="close-modal"]');
ok(!E(`dialQueue().some(it => it.lid === '${a}')`), 'dziś wybrane numery pominięte przy kolejnej sesji');

/* start od wybranej osoby i zaznaczanie wszystkich */
E(`db.lead = []; __add(3); DIAL.skip.clear(); dlSet({ auto: true })`); E('renderMain()'); calls.length = 0;
{ const all = () => d.querySelector('[data-role="dl-all"]'), set = v => { all().checked = v; all().dispatchEvent(new w.Event('change', { bubbles: true })); };
  set(false); ok(d.querySelectorAll('.dl-row.off').length === 3 && d.querySelector('[data-act="dl-start"]').disabled, 'odznaczenie wszystkich');
  set(true); ok(!d.querySelector('.dl-row.off') && !d.querySelector('[data-act="dl-start"]').disabled, 'zaznaczenie wszystkich');
  const third = E('dialQueue()[2].lid'); click(`[data-act="dl-one"][data-id="${third}"]`);
  ok(cur() === third && calls.length === 1 && calls[0] === tel(third) && E('DIAL.s.queue.length') === 2, 'słuchawka przy osobie zaczyna sesję od niej');
  key(d.body, 'q'); for (let i = 0; i < 3; i++) { key(d.body, '5'); key(d.body, 'Enter'); }
  ok(!E('DIAL.s') && /Podsumowanie/.test(txt('.modal')), 'po ostatniej osobie podsumowanie');
  click('[data-act="toast-act"]');
  ok(!!E('DIAL.s') && !d.querySelector('.modal'), 'cofnięcie ostatniego wyniku wznawia sesję');
  E('dialStop(false)'); }

/* ponowienie: najwyżej dwie próby, a ostatniej osoby nie wybieramy dwa razy z rzędu */
E(`db.lead = []; __add(2)`); E('renderMain()');
calls.length = 0; click('[data-act="dl-start"]');
for (let i = 0; i < 6 && E('DIAL.s'); i++) key(d.body, 'q');
ok(!E('DIAL.s') && calls.length === 4 && calls.every((c, i) => !i || c !== calls[i - 1]), 'każdy numer najwyżej dwa razy, nigdy dwa razy z rzędu');
click('.modal [data-act="close-modal"]');

/* tel: wywołuje beforeunload, ale nie zamyka strony: bez pytania o niewysłane zmiany */
const leave = () => { const e = new w.Event('beforeunload', { cancelable: true }); w.dispatchEvent(e); return e.defaultPrevented; };
E('window.__srv = { on: SRV.on, unsent: SRV.unsent, busy: SRV.busy }; SRV.on = true; SRV.unsent = true; SRV.busy = true; DIAL.leaving = 0');
ok(leave(), 'zamykanie strony z niewysłanymi zmianami nadal pyta');
E('DIAL.leaving = Date.now()');
ok(!leave(), 'otwarcie połączenia nie pyta o zamknięcie strony');
E('Object.assign(SRV, window.__srv)');

/* teksty bez myślników jako interpunkcji */
const src = seen.join(' ') + E('JSON.stringify(DL_OUT) + JSON.stringify(DL_MISS) + DL_DEF.script');
ok(!/ [-–—] /.test(src), 'bez myślników w tekstach dzwonienia');

done(errs);
