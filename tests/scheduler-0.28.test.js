// 0.28: meeting scheduler w Kalendarzu: typy spotkań, godziny na każdy dzień, zasady i strona dla klienta
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, chg, txt, E } = kit(w);
click('[data-act="demo-quick"]');
click('[data-page="calendar"]');

/* trzy zakładki */
ok(d.querySelectorAll('.cal-tabs [data-act="cal-tab"]').length === 3, 'zakładki Spotkania, Typy spotkań, Dostępność');
ok(!!d.querySelector('.wk-panel'), 'Spotkania: domyślnie tydzień');
click('[data-act="cal-view"][data-v="list"]');
ok(/Typy spotkań/.test(txt('main')) && /Najbliższe wolne terminy/.test(txt('main')), 'lista: agenda, typy i wolne terminy obok');

/* domyślne typy i migracja starych ustawień */
ok(E('bk().types.length') === 2 && E('bk().types.map(t => t.slug).join()') === 'rozmowa,spotkanie', 'dwa gotowe typy spotkań');
const legacy = E(`bkNorm({ title: 'Konsultacja', duration: 45, days: [1, 3], from: '10:00', to: '12:00' })`);
ok(legacy.types.length === 1 && legacy.types[0].title === 'Konsultacja' && legacy.types[0].duration === 45, 'stary jeden typ przechodzi na listę');
ok(legacy.week.map(x => x.on).join() === 'true,false,true,false,false,false,false' && legacy.week[0].from === '10:00', 'stare dni i godziny przechodzą na tydzień');
ok(E(`bkNorm(null).buffer`) === 10 && E(`bkNorm({ buffer: 0 }).buffer`) === 0, 'brak ustawień nie psuje strony, zero to zero');
ok(E(`bkSlug('Spotkanie łączone', ['spotkanie-laczone'])`) === 'spotkanie-laczone-2', 'adres bez polskich znaków i bez powtórzeń');

/* nowy typ spotkania */
click('[data-act="cal-tab"][data-v="types"]');
ok(d.querySelectorAll('.bt-row').length === 2, 'lista typów');
click('[data-act="bt-new"]');
ok(!!d.querySelector('#btForm'), 'okno nowego typu');
d.querySelector('#bt-title').value = 'Demo produktu';
click('#btForm [data-act="bt-dur"][data-v="60"]');
click('#btForm [data-act="bt-loc"][data-v="place"]');
d.querySelector('#bt-where').value = 'Biuro, Warszawa';
submit('#btForm');
const t3 = E(`bk().types.find(t => t.title === 'Demo produktu')`);
ok(t3 && t3.duration === 60 && t3.loc === 'place' && t3.location === 'Biuro, Warszawa' && t3.slug === 'demo-produktu', 'typ zapisany z długością, miejscem i adresem');
ok(d.querySelectorAll('.bt-row').length === 3 && /demo-produktu/.test(txt('main')), 'nowy typ na liście');

/* ukrycie typu */
click(`[data-act="bt-toggle"][data-id="${t3.id}"]`);
ok(E(`bk().types.find(t => t.id === '${t3.id}').active`) === false && /Ukryty/.test(txt('.bt-row:last-child')), 'typ można ukryć');
click(`[data-act="bt-toggle"][data-id="${t3.id}"]`);

/* godziny na dzień: dłuższe spotkanie ma mniej terminów */
click('[data-act="cal-tab"][data-v="avail"]');
chg('[data-bk-week="0"][data-k="from"]', '09:00'); chg('[data-bk-week="0"][data-k="to"]', '11:00');
ok(E('bk().week[0].to') === '11:00' && /Zapisano/.test(txt('#bk-saved')), 'godziny dnia zapisane od razu');
chg('[data-bk-week="0"][data-k="to"]', '08:00');
ok(E('bk().week[0].to') === '11:00', 'koniec przed początkiem nie zapisuje się');
chg('#av-buf', '0'); chg('#av-not', '0');
const mon = E(`(() => { const s = { ...bk(), horizon: 14 }; const t = bk().types.find(x => x.slug === 'demo-produktu'); return bkSlots({ ...s, duration: t.duration }, [], new Date(2026, 10, 1, 20, 0).getTime()).find(x => x.day === '2026-11-02'); })()`);
ok(mon && mon.times.join() === '2026-11-02T09:00,2026-11-02T09:30,2026-11-02T10:00', 'godzinne demo w poniedziałek 9:00 do 11:00');

/* wyłączenie umawiania */
click('[data-act="bk-active"]');
ok(E('bk().active') === false && /Umawianie wyłączone/.test(txt('.cal-bar')), 'umawianie można wyłączyć');
click('[data-act="bk-active"]');

/* strona dla klienta w podglądzie */
(async () => {
  const tick = () => new Promise(r => setTimeout(r, 30));
  click('[data-act="cal-preview"]');
  ok(d.querySelectorAll('#bkPrev .bkp-type').length === 3 && /Podgląd strony dla klienta/.test(txt('#bkPrev')), 'podgląd: trzy typy do wyboru');
  click('#bkPrev .bkp-type[data-v="demo-produktu"]');
  await tick();
  ok(/Demo produktu/.test(txt('#bkPrev .bkp-info')) && /60 min/.test(txt('#bkPrev .bkp-info')) && /Biuro, Warszawa/.test(txt('#bkPrev .bkp-info')), 'opis spotkania obok kalendarza');
  ok(d.querySelectorAll('#bkPrev .bkp-day.bkp-d-av').length > 0, 'dni z wolnymi terminami');
  const at = d.querySelector('#bkPrev [data-bk="time"]').dataset.v;
  click('#bkPrev [data-bk="time"]');
  ok(!!d.querySelector('#bkPrev .bkp-pair [data-bk="next"]'), 'wybrana godzina pokazuje Dalej');
  click('#bkPrev [data-bk="next"]');
  submit('#bkPrev form');
  ok(!!d.querySelector('#bkPrev form') && !/Spotkanie umówione/.test(txt('#bkPrev')), 'bez imienia i maila nie umawia');
  d.querySelector('#bkPrev [name="name"]').value = 'Jan Klient';
  d.querySelector('#bkPrev [name="email"]').value = 'jan@klient.pl'; d.querySelector('#bkPrev [name="phone"]').value = '600 200 300';
  submit('#bkPrev form');
  await tick();
  ok(/Spotkanie umówione/.test(txt('#bkPrev')) && /Otwórz w CRM/.test(txt('#bkPrev')), 'potwierdzenie i przejście do CRM');
  const a = E(`db.activity.find(x => x.via === 'booking' && /^Demo produktu/.test(x.text))`);
  ok(a && a.at === at && a.location === 'Biuro, Warszawa', 'spotkanie zapisane z typem i miejscem');
  ok(+a.end.slice(11, 13) * 60 + +a.end.slice(14, 16) - (+at.slice(11, 13) * 60 + +at.slice(14, 16)) === 60, 'trwa 60 minut');
  E(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  ok(!d.querySelector('#bkPrev'), 'Escape zamyka podgląd');

  /* usunięcie typu z cofnięciem */
  click('[data-act="cal-tab"][data-v="types"]');
  click(`[data-act="bt-edit"][data-id="${t3.id}"]`);
  click('#btForm [data-act="bt-del"]');
  ok(!E(`bk().types.some(t => t.id === '${t3.id}')`), 'typ usunięty');
  ok(!/ [-–—] /.test(txt('main')), 'bez myślników jako interpunkcji');
  ok(!errs.length, 'bez błędów w konsoli: ' + errs.join(' | '));
  done();
})();
