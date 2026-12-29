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
key(d.body, 'q'); click('[data-act="dl-save"]');
ok(E(`db.activity.some(x => x.rid === '${b}' && x.outcome === 'Nie odebrano')`) && E(`planOf('lead', find('lead', '${b}')).due`) === E('addDays(1)'), 'nieodebrane w historii, telefon jutro');
ok(E(`DIAL.s.queue[DIAL.s.queue.length - 1].lid`) === b, 'nieodebrane wraca na koniec listy');

/* poczta głosowa, oddzwonić, zły numer */
const v = cur(); key(d.body, 'w'); key(d.body, 'Enter');
ok(E(`db.activity.some(x => x.rid === '${v}' && x.outcome === 'Wiadomość głosowa')`) && !E(`DIAL.s.queue.some(it => it.lid === '${v}')`), 'poczta głosowa zapisana, bez ponowienia');
const m2 = cur(); click('[data-act="dl-pick"][data-k="later"]'); click('[data-act="dl-when"]:nth-of-type(2)');
const w2 = E('DIAL.s.when'); click('[data-act="dl-save"]');
ok(E(`tasksOf('lead', '${m2}').some(t => !t.done && t.title === 'Oddzwonić' && t.due === '${w2}'.slice(0, 10))`), 'oddzwonić w wybranym terminie');
const z = cur(); key(d.body, 'r'); key(d.body, 'Enter');
ok(E(`find('contact', find('lead', '${z}').contacts[0]).phoneBad`) === true, 'zły numer oznaczony na kontakcie');

/* pomiń: pokazuje kolejną osobę, ale nie dzwoni */
const n0 = calls.length, s0 = cur(); click('[data-act="dl-skipone"]');
ok(cur() !== s0 && calls.length === n0 && /^Zadzwoń \+/.test(txt('.dl-tel')), 'pomiń nie dzwoni samo');

/* nie dzwonić więcej: także gdy ta sama osoba czeka przy innym leadzie */
const x = cur(), px = E(`find('lead', '${x}').contacts[0]`);
E(`db.lead.push({ ...find('lead', '${x}'), id: 'tdup' }); DIAL.s.queue.unshift({ lid: 'tdup', cid: '${px}' })`);
click('[data-act="dl-pick"][data-k="dnc"]'); click('[data-act="dl-save"]');
ok(E(`find('lead', '${x}').status`) === 'Odrzucony' && E(`find('contact', '${px}').noCall`) === true, 'nie dzwonić więcej: lead odrzucony, kontakt wykluczony');
ok(cur() !== 'tdup' && calls.slice(n0).every(c => c !== tel('tdup')), 'Hermes nie dzwoni do tej osoby przy innym leadzie');
ok(!E(`dialQueue({ ...dl(), filter: 'open', skipToday: false }).some(it => it.cid === '${px}')`), 'osoba nie trafia do kolejnych sesji');

/* zapisz i zakończ */
const n1 = calls.length, e1 = cur(); key(d.body, '4'); click('[data-act="dl-save"][data-stop]');
ok(!E('DIAL.s') && calls.length === n1 && E(`db.activity.some(x => x.type === 'call' && x.rid === '${e1}')`), 'zapisz i zakończ: wynik zapisany, bez kolejnego połączenia');
look(); ok(/Podsumowanie sesji/.test(txt('.modal')) && /Spotkania\s*1/.test(txt('.modal')), 'podsumowanie po zakończeniu');
click('.modal [data-act="close-modal"]');
ok(!E(`dialQueue().some(it => it.lid === '${a}')`), 'dziś wybrane numery pominięte przy kolejnej sesji');

/* ponowienie: najwyżej dwie próby, a ostatniej osoby nie wybieramy dwa razy z rzędu */
E(`db.lead = []; __add(2)`); E('renderMain()');
calls.length = 0; click('[data-act="dl-start"]');
for (let i = 0; i < 6 && E('DIAL.s'); i++) { key(d.body, 'q'); key(d.body, 'Enter'); }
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
