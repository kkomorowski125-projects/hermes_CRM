// 0.29: tydzień w Kalendarzu, karta spotkania, przekładanie, typy w „Umów spotkanie”, ostrzeżenia, święta, telefon przy rozmowie telefonicznej
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, chg, txt, E } = kit(w);
click('[data-act="demo-quick"]');

/* święta: lista i wolne terminy */
ok(E(`holidayOf('2026-12-25')`) === 'Boże Narodzenie' && E(`holidayOf('2026-12-24')`) === 'Wigilia' && E(`holidayOf('2026-04-06')`) === 'Poniedziałek Wielkanocny' && E(`holidayOf('2026-06-04')`) === 'Boże Ciało', 'polskie święta z Wielkanocą i Bożym Ciałem');
ok(E(`holidayOf('2024-12-24')`) === '', 'Wigilia wolna dopiero od 2025');
const base = `{ ...bk(), week: [1,2,3,4,5,6,7].map(i => ({ on: i <= 5, from: '09:00', to: '11:00' })), duration: 30, buffer: 0, notice: 0, horizon: 14 }`;
const xmas = E(`bkSlots(${base}, [], new Date(2026, 11, 21, 8, 0).getTime()).map(x => x.day)`);
ok(!xmas.includes('2026-12-24') && !xmas.includes('2026-12-25') && xmas.includes('2026-12-23'), 'bez Wigilii i świąt');
ok(E(`bkSlots({ ...${base}, holidays: false }, [], new Date(2026, 11, 21, 8, 0).getTime()).some(x => x.day === '2026-12-25')`), 'święta można włączyć');

/* zakładka Dostępność: przełącznik świąt */
click('[data-page="calendar"]');
click('[data-act="cal-tab"][data-v="avail"]');
click('[data-act="bk-hol"]');
ok(E('bk().holidays') === false, 'przełącznik Bez świąt zapisuje się');
click('[data-act="bk-hol"]');
ok(E('bk().holidays') === true, 'i wraca');

/* tydzień: spotkania na siatce, nawigacja */
const id = E(`db.deal.find(x => isOpen(x) && contactsOf(x).some(c => c.email)).id`);
const mon = E(`wkMon(addDays(7))`);
const at1 = mon + 'T10:00';
E(`addAppt('deal', '${id}', { title: 'Demo produktu', at: '${at1}', duration: 60, who: contactsOf(find('deal', '${id}'))[0].id, location: 'Biuro' })`);
click('[data-act="cal-tab"][data-v="meet"]');
ok(!!d.querySelector('.wk-panel') && d.querySelectorAll('.wk-col').length === 7, 'tydzień: siedem kolumn');
click('[data-act="wk-nav"][data-v="1"]');
ok(E('state.calWeek') === mon && /Demo produktu/.test(txt('.wk-panel')), 'następny tydzień pokazuje spotkanie');
const ev = d.querySelector('.wk-ev');
ok(ev && parseFloat(ev.style.height) > 40, 'godzinne spotkanie zajmuje wysokość godziny');
click('[data-act="wk-nav"][data-v="0"]');
ok(!E('state.calWeek'), 'Dziś wraca do bieżącego tygodnia');
click('[data-act="wk-nav"][data-v="1"]');

/* karta spotkania */
const appt = E(`db.activity.find(a => a.type === 'appt' && a.rid === '${id}' && a.at === '${at1}')`);
click(`.wk-ev[data-id="${appt.id}"]`);
ok(!!d.querySelector('#apptCard') && /Demo produktu/.test(txt('#apptCard')) && !!d.querySelector('#apptCard [data-act="appt-move"]'), 'karta spotkania z działaniami');
ok(/@/.test(txt('#apptCard .ap-who')), 'karta pokazuje kontakt');

/* przełożenie: nowy termin, krok idzie za spotkaniem, historia */
E(`find('deal', '${id}').nextStep = 'Demo produktu: x'; find('deal', '${id}').nextDate = '${mon}'`);
click('#apptCard [data-act="appt-move"]');
ok(/Przełóż spotkanie/.test(txt('.modal')) && !d.querySelector('#sch-rec'), 'okno przełożenia bez wyboru klienta');
const at2 = E(`wkAdd('${mon}', 1)`) + 'T13:00';
d.querySelector('#sch-d').value = at2.slice(0, 10); d.querySelector('#sch-t').value = '13:00';
submit('#schForm');
const moved = E(`db.activity.find(a => a.id === '${appt.id}')`);
ok(moved.at === at2 && moved.end === at2.slice(0, 11) + '14:00' && moved.seq === 1, 'spotkanie przełożone z tą samą długością');
ok(E(`find('deal', '${id}').nextDate`) === at2.slice(0, 10), 'następny krok przesunięty');
ok(E(`db.activity.some(a => a.rid === '${id}' && /Przełożono spotkanie/.test(a.text))`), 'wpis w historii');
ok(/Spotkanie przełożone/.test(txt('.modal')) && /SEQUENCE:1/.test(E(`apptIcs(db.activity.find(a => a.id === '${appt.id}'))`)), 'potwierdzenie i zaproszenie z nowym numerem wersji');
click('[data-act="close-modal"]');

/* Umów spotkanie: typy, ostrzeżenia, przeszłość */
click('[data-act="appt-new"]');
ok(d.querySelectorAll('[data-act="sch-type"]').length === 3, 'typy spotkań i Inne');
click('[data-act="sch-type"][data-v="spotkanie"]');
ok(d.querySelector('#sch-title').value === 'Spotkanie online' && d.querySelector('#sch-dur').value === '30' && d.querySelector('#sch-loc').value === 'Google Meet', 'typ wypełnia nazwę, czas i miejsce');
chg('#sch-rec', `deal:${id}`);
d.querySelector('#sch-d').value = at2.slice(0, 10); chg('#sch-t', '13:15');
ok(/Koliduje z: Demo produktu/.test(txt('#sch-warn')) && d.querySelector('#sch-warn').classList.contains('on'), 'ostrzeżenie o kolizji');
d.querySelector('#sch-d').value = '2026-12-25'; chg('#sch-t', '10:00');
ok(/dzień wolny/.test(txt('#sch-warn')) || /minął/.test(txt('#sch-warn')), 'ostrzeżenie o święcie');
d.querySelector('#sch-d').value = '2020-01-02'; chg('#sch-t', '10:00');
submit('#schForm');
ok(/minął/.test(txt('#sch-warn')) && !E(`db.activity.some(a => a.at === '2020-01-02T10:00')`), 'przeszłego terminu nie zapisuje');
d.querySelector('#sch-d').value = at2.slice(0, 10); d.querySelector('#sch-t').value = '15:00';
d.querySelector('#sch-topic').value = 'Wdrożenie';
submit('#schForm');
ok(E(`db.activity.some(a => a.type === 'appt' && a.text === 'Spotkanie online: Wdrożenie' && a.location === 'Google Meet' && a.end.endsWith('15:30'))`), 'spotkanie zapisane z typu i tematu');
click('[data-act="close-modal"]');

/* lista: Przełóż i jedna nazwa, gdy lead nazywa się jak osoba */
click('[data-act="cal-view"][data-v="list"]');
ok(!!d.querySelector('.agenda [data-act="appt-move"]'), 'lista ma Przełóż');

/* strona klienta: rozmowa telefoniczna wymaga numeru */
(async () => {
  const tick = () => new Promise(r => setTimeout(r, 30));
  click('[data-act="cal-preview"]');
  click('#bkPrev .bkp-type[data-v="rozmowa"]');
  await tick();
  click('#bkPrev [data-bk="time"]'); click('#bkPrev [data-bk="next"]');
  ok(d.querySelector('#bkPrev [name="phone"]').required, 'telefon wymagany przy rozmowie telefonicznej');
  d.querySelector('#bkPrev [name="name"]').value = 'Ewa Tel'; d.querySelector('#bkPrev [name="email"]').value = 'ewa@tel.pl';
  submit('#bkPrev form');
  ok(/numer telefonu/.test(txt('#bkPrev .bkp-ferr')), 'bez numeru prosi o telefon');
  d.querySelector('#bkPrev [name="phone"]').value = '600 100 200';
  submit('#bkPrev form');
  await tick();
  ok(/Spotkanie umówione/.test(txt('#bkPrev')) && E(`db.contact.find(c => c.email === 'ewa@tel.pl').phone`) === '600 100 200', 'z numerem umawia i zapisuje telefon');
  click('[data-act="bk-prev-x"]');
  ok(!/ [-–—] /.test(txt('main')), 'bez myślników jako interpunkcji');
  ok(!errs.length, 'bez błędów w konsoli: ' + errs.join(' | '));
  done();
})();
