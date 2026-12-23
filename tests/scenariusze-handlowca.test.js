// Testy z perspektywy handlowca (0.24): nowy lead, pierwszy telefon, konwersja, etap z wymaganymi danymi, wygrana
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
const submit = sel => d.querySelector(sel).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const set = (sel, v) => { const x = d.querySelector(sel); x.value = v; x.dispatchEvent(new w.Event('input', { bubbles: true })); };

/* pusty start */
ok(!!d.querySelector('[data-act="add"][data-obj="lead"]') && !!d.querySelector('[data-act="demo-quick"]'), 'pusty Home: Dodaj leada i dane demo');
E(`(()=>{const c={id:uid('c'),name:'Pracownia Lipa',domain:'pracownialipa.pl',created:today};db.company.push(c);const p={id:uid('p'),name:'Anna Lis',email:'anna@pracownialipa.pl',company:c.id,created:today};db.contact.push(p);
 db.lead.push({id:'L1',name:'Pracownia Lipa',company:c.id,contacts:[p.id],status:LEAD_NEW(),value:18000,cur:'PLN',nextStep:'Pierwszy telefon: zbadać potrzebę',nextDate:today,created:today,createdAt:nowISO(),owner:''});stepsToTasks();render();})()`);
ok(/1 na dziś/.test(d.querySelector('.page-heading').textContent), 'Home: podtytuł liczy tak samo jak lista');

/* pierwszy telefon */
E("openRecord('lead','L1')");
ok(!!d.querySelector('.stagebar [data-act="rec-convert"]') && !d.querySelector('.rh-top [data-act="rec-convert"]'), 'lead: Konwertuj i Odrzuć na końcu paska statusów');
click('#rec-tasks [data-act="task-done"]');
ok(!/Podpowiedź: Pierwszy telefon/.test(d.querySelector('#fuForm').textContent), 'podpowiedź nie powtarza właśnie zrobionego zadania');
d.querySelector('#fuForm [name="outcome"][value="Rozmowa odbyta"]').checked = true;
set('#fu-title', 'Wysłać ofertę'); d.querySelector('#fu-due').value = E('addDays(3)');
submit('#fuForm');
ok(E("find('lead','L1').status") === E('LEAD_TOUCHED()'), 'rozmowa przesuwa leada do „W kontakcie”');
ok(!/Seria: 0/.test(d.querySelector('#toast').textContent), 'komunikat bez „Seria: 0 dni”');

/* konwersja przenosi zadania */
E("openConvert ? openConvert('L1') : 0");
if (!d.querySelector('#convForm')) click('.stagebar [data-act="rec-convert"]');
ok(/Wysłać ofertę/.test(d.querySelector('#convForm').textContent) && d.querySelector('#cv-step').value === '', 'konwersja zapowiada przeniesienie zadań leada');
submit('#convForm');
ok(!!d.querySelector('.check.need'), 'brak zaznaczeń podświetla warunki konwersji');
d.querySelectorAll('#convForm input[type=checkbox]').forEach(x => { x.checked = true; });
submit('#convForm');
const did = E("db.deal.find(x => x.leadId === 'L1').id");
ok(!!did && E(`planOf('deal', find('deal','${did}')).title`) === 'Wysłać ofertę' && E(`planOf('deal', find('deal','${did}')).due`) === E('addDays(3)') && !E("tasksOf('lead','L1').some(t => !t.done)"), 'zadanie leada przeszło na szansę z terminem');

/* dane kontaktowe przy szansie i leadzie */
E(`state.rec={obj:'deal',id:'${did}'}; render()`);
const ci = d.querySelector('.assoc-c .cinfo');
ok(!!ci && !!ci.querySelector('a[href="mailto:anna@pracownialipa.pl"]'), 'szansa: email kontaktu widoczny i klikalny');
ok(!!ci.querySelector('[data-act="open"][data-obj="contact"]') && /Dodaj telefon/.test(ci.textContent), 'brak telefonu: „Dodaj telefon” otwiera kartę osoby');
E("db.contact.find(c => c.name === 'Anna Lis').phone = '600100200'; render()");
ok(!!d.querySelector('.assoc-c .cinfo a[href^="tel:"]') && /600 100 200|600100200/.test(d.querySelector('.assoc-c .cinfo').textContent), 'telefon widoczny i klikalny');
E("openRecord('lead','L1')");
ok(!!d.querySelector('.assoc-c .cinfo a[href^="mailto:"]') && !!d.querySelector('.assoc-c .cinfo a[href^="tel:"]'), 'lead: email i telefon kontaktu widoczne');

/* etap z wymaganymi danymi */
E(`state.rec={obj:'deal',id:'${did}'}; render()`);
ok(/Ustaw datę/.test(d.querySelector('main').textContent) && !!d.querySelector('[data-act="focus-field"][data-f="e-close"]'), 'brak daty zamknięcia: „Ustaw datę” prowadzi do pola');
click('[data-act="rec-stage"][data-v="Oferta"]');
ok(!!d.querySelector('#pl-close'), 'zmiana na etap Oferta pyta o datę zamknięcia');
d.querySelector('#pl-close').value = E('addDays(20)');
submit('#planForm');
ok(E(`find('deal','${did}').close`) === E('addDays(20)') && E(`dealMissing(find('deal','${did}')).length`) === 0, 'data zapisana, karta bez flagi „Uzupełnij”');

/* wygrana */
click('.stagebar [data-act="rec-won"]');
ok(d.querySelectorAll('main [data-act="start-project"]').length === 1, 'po wygranej jeden przycisk „Rozpocznij projekt” na stronie');
ok(/Wygrana/.test([...d.querySelectorAll('.rec-kpis span, .kpis span, main span')].map(x => x.textContent).join('|')) && !/Planowane zamknięcie/.test(d.querySelector('main').textContent.split('Szczegóły')[0]), 'zamknięta szansa pokazuje datę wygranej zamiast planu');
done(errs);
