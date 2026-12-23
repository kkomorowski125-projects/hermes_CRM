// 0.29.3: test QA umawiania: błędy przy polach, podpowiedź emaila, pusty miesiąc, cofnięcie odwołania, potwierdzenie przy rezerwacji z linku
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, txt, E } = kit(w);
click('[data-act="demo-quick"]');
(async () => {
  const tick = () => new Promise(r => setTimeout(r, 30));
  const F = () => d.querySelector('#bkPrev form');
  click('[data-page="calendar"]');
  E(`openBookPreview(bk().types.find(t => t.loc !== 'phone').slug)`);
  await tick();
  ok(!!d.querySelector('#bkPrev [data-bk="time"]'), 'podgląd: godziny');

  /* pusty miesiąc nie pokazuje godzin z innego miesiąca */
  const dd = d.querySelector('#bkPrev .bkp-day.bkp-d-on').dataset.v;
  const view = E(`BKV.view({ owner: 'A', active: true, types: [{ slug: 'x', title: 'X', duration: 30 }], type: 'x', step: 'pick', days: { '${dd}': ['${dd}T09:00'] }, month: '2099-01', day: '${dd}', time: '', form: {} })`);
  ok(/nie ma już wolnych terminów/.test(view) && !/09:00/.test(view.split('bkp-times')[1] || ''), 'miesiąc bez terminów: komunikat zamiast godzin z innego miesiąca');

  click('#bkPrev [data-bk="time"]'); click('#bkPrev [data-bk="next"]');
  /* błąd przy konkretnym polu */
  F().elements.name.value = 'Jan Test'; F().elements.email.value = 'jan@gmail';
  submit('#bkPrev form');
  ok(F().elements.email.getAttribute('aria-invalid') === 'true' && /niepełny/.test(txt('#bkPrev #bkp-e-email')) && d.activeElement === F().elements.email, 'zły email: komunikat przy polu i kursor w nim');
  ok(F().elements.name.value === 'Jan Test', 'wpisane imię zostaje');
  F().elements.email.value = 'jan@gmial.com'; F().elements.email.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(!F().elements.email.hasAttribute('aria-invalid') && !d.querySelector('#bkp-e-email'), 'poprawianie zdejmuje błąd');
  F().elements.email.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true }));
  ok(/Czy chodziło o jan@gmail\.com/.test(txt('#bkPrev .bkp-hint')), 'podpowiedź literówki w domenie');
  click('#bkPrev [data-bk="fix-email"]');
  ok(F().elements.email.value === 'jan@gmail.com' && !d.querySelector('#bkPrev .bkp-hint'), 'klik poprawia adres');
  F().elements.email.value = 'jan@firma-xyz.pl'; F().elements.email.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true }));
  ok(!d.querySelector('#bkPrev .bkp-hint'), 'firmowa domena bez podpowiedzi');
  F().elements.email.value = 'jan@gmail.com';
  submit('#bkPrev form');
  ok(F().elements.phone.getAttribute('aria-invalid') === 'true' && d.activeElement === F().elements.phone, 'brak telefonu: kursor w polu telefonu');
  F().elements.phone.value = '600 100 200';
  submit('#bkPrev form');
  await tick();
  ok(/Spotkanie umówione/.test(txt('#bkPrev')) && d.activeElement.tagName === 'H1', 'potwierdzenie z fokusem na nagłówku');
  click('[data-act="bk-prev-x"]');

  /* odwołanie lokalne da się cofnąć */
  const a = E(`db.activity.find(a => a.type === 'appt' && a.via === 'booking' && !a.cancelled)`);
  const rec0 = E(`(r => [planOf('lead', r), db.task.length])(apptRec(db.activity.find(x => x.id === '${a.id}')))`);
  const n0 = E('db.activity.length');
  E(`openAppt('${a.id}')`);
  click('#apptCard [data-act="appt-cancel"]');
  ok(E(`!!db.activity.find(x => x.id === '${a.id}').cancelled`) && /Cofnij/.test(txt('#toast')), 'odwołano, z przyciskiem Cofnij');
  click('#toast [data-act="toast-act"]');
  ok(!E(`db.activity.find(x => x.id === '${a.id}').cancelled`) && E('db.activity.length') === n0 && JSON.stringify(E(`(r => [planOf('lead', r), db.task.length])(apptRec(db.activity.find(x => x.id === '${a.id}')))`)) === JSON.stringify(rec0), 'Cofnij przywraca spotkanie, zadania i historię');

  /* rezerwacja z linku na serwerze: odwołanie wymaga drugiego kliknięcia */
  E(`SRV.on = true; db.activity.find(x => x.id === '${a.id}').bookingId = 'bk_x'`);
  E(`openAppt('${a.id}')`);
  click('#apptCard [data-act="appt-cancel"]');
  ok(!!d.querySelector('#apptCard') && !E(`db.activity.find(x => x.id === '${a.id}').cancelled`) && /Klient dostanie email/.test(txt('#apptCard [data-act="appt-cancel"]')), 'pierwszy klik pyta o potwierdzenie');
  E(`closeModal(); SRV.on = false; delete db.activity.find(x => x.id === '${a.id}').bookingId`);

  /* telefon w karcie spotkania z numerem kierunkowym */
  E(`openAppt('${a.id}')`);
  const tel = d.querySelector('#apptCard a[href^="tel:"]');
  ok(tel && /^tel:\+48/.test(tel.getAttribute('href')), 'link tel: z +48');
  E('closeModal()');
  ok(!errs.length, 'bez błędów w konsoli: ' + errs.join(' | '));
  done();
})();
