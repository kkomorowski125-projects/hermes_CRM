// 0.31: kolejka zadań jak w HubSpocie: przechodzi ekran po ekranie przez karty leadów, szans i projektów,
// zadania bez takiego rekordu zostają na ekranie kolejki. Pasek kolejki, skróty, poprzednie, powrót, zakończenie.
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, txt, E, key } = kit(w);
click('[data-act="demo-quick"]');

/* przygotowanie: szansa z zadaniem i drugim zadaniem na później (bez okna follow-up), zadanie bez rekordu,
   zadanie przy kontakcie, jedyne zadanie leada, drugie zadanie tej samej szansy */
const deal = E("db.deal.find(isOpen).id"), lead = E("db.lead.find(isOpenLead).id"), contact = E("db.contact[0].id");
E(`(() => { const d = find('deal', '${deal}'); d.nextStep = 'Spotkanie zamykające'; d.nextDate = addDays(5); const l = find('lead', '${lead}'); l.nextStep = 'Pierwszy telefon do leada'; l.nextDate = today; dropTasks('deal', d.id); dropTasks('lead', l.id); stepsToTasks(); })()`);
const lt = E(`tasksOf('lead', '${lead}').find(t => !t.done).id`);
const T = (id, title, obj, rid, type = 'call') => E(`db.task.push({ id: '${id}', title: '${title}', type: '${type}', priority: 2, due: today, time: '', obj: '${obj}', rid: '${rid}', owner: me(), notes: 'Notatka ${id}', recur: '', done: false, doneAt: '', created: today })`);
T('k1', 'Telefon w sprawie oferty', 'deal', deal);
T('k2', 'Przygotować listę pytań', '', '', 'todo');
T('k3', 'Mail do kontaktu', 'contact', contact, 'email');
T('k5', 'Wysłać umowę', 'deal', deal, 'email');
E(`state.page = 'tasks'; render(); state.queue = { ids: ['k1', 'k2', '${lt}', 'k3', 'k5'], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }; queueShow(); render()`);

/* 1. zadanie szansy otwiera kartę szansy z paskiem kolejki */
ok(E('state.page') === 'record' && E('state.rec.obj') === 'deal' && E('state.rec.id') === deal, 'zadanie szansy otwiera kartę szansy');
ok(!!d.querySelector('.qbar') && /Zadanie 1 z 5/.test(txt('.qbar')) && /Telefon w sprawie oferty/.test(txt('.qbar h2')), 'pasek kolejki: pozycja i treść zadania');
ok(/Notatka k1/.test(txt('.qbar')) && /Następne:/.test(txt('.qbar .qb-next')) && /Przygotować listę pytań/.test(txt('.qbar .qb-next')), 'pasek: notatka i podgląd następnego zadania');
ok(!!d.querySelector('#rec-tasks .trow.q-cur[data-id="k1"]'), 'bieżące zadanie wyróżnione na karcie');
ok(!!d.querySelector('#rec-composer') && !!d.querySelector('#rec-tl'), 'pełna karta: historia i pole wpisu');
ok(!!d.querySelector('.qbar [data-act="q-prev"][disabled]'), 'pierwsze zadanie: brak „Poprzednie”');

/* 2. D: zrobione i dalej → zadanie bez rekordu zostaje na ekranie kolejki */
key(d.body, 'd');
ok(E("db.task.find(t => t.id === 'k1').done") && E('state.queue.done') === 1, 'D: zadanie zrobione');
ok(E('state.page') === 'tasks' && !!d.querySelector('.q-grid') && /Przygotować listę pytań/.test(txt('.q-task')), 'zadanie bez rekordu: ekran kolejki');
ok(E("db.activity.some(a => a.rid === '" + deal + "' && a.type === 'task' && /Telefon w sprawie oferty/.test(a.text))"), 'zrobione zadanie w historii szansy');

/* 3. S: pomiń → zadanie leada otwiera kartę leada */
key(d.body, 's');
ok(E('state.page') === 'record' && E('state.rec.obj') === 'lead' && E('state.rec.id') === lead && E('state.queue.skipped') === 1, 'S: pominięcie, karta leada');
ok(/Pierwszy telefon do leada/.test(txt('.qbar h2')), 'pasek: zadanie leada');

/* 4. ← wraca do poprzedniego zadania i cofa licznik pominiętych */
key(d.body, 'ArrowLeft');
ok(E('queueCur().id') === 'k2' && E('state.page') === 'tasks' && E('state.queue.skipped') === 0, '←: poprzednie zadanie, licznik cofnięty');
key(d.body, 's');
ok(E('state.rec.obj') === 'lead', 'ponownie na karcie leada');

/* 5. otwarcie innego rekordu w trakcie kolejki: pasek proponuje powrót */
E(`openRecord('deal', '${deal}')`);
ok(!!d.querySelector('.qbar.away') && /Wróć do zadania/.test(txt('.qbar')), 'inny rekord: pasek z powrotem do zadania');
key(d.body, 'd');
ok(!E(`taskById('${lt}').done`) && E('queueCur().obj') === 'lead', 'D na obcym rekordzie nic nie zamyka');
key(d.body, 'Enter');
ok(E('state.rec.obj') === 'lead' && !d.querySelector('.qbar.away'), 'Enter: powrót do rekordu zadania');

/* 6. zadanie leada: okno „Co dalej?”, po zapisaniu kolejka przechodzi dalej (zadanie przy kontakcie → ekran kolejki) */
click('.qbar [data-act="q-done"]');
ok(!!d.querySelector('#fuForm') && E('state.queue.waitStep'), 'zadanie leada: okno „Co dalej?”');
d.querySelector('#fu-title').value = 'Wysłać ofertę'; submit('#fuForm');
ok(E('queueCur().id') === 'k3' && E('state.page') === 'tasks' && !!d.querySelector('.q-ctx'), 'kontakt: ekran kolejki z kontekstem');

/* 7. przełożenie klawiszem 1 → ostatnie zadanie wraca na kartę szansy */
key(d.body, '1');
ok(E("db.task.find(t => t.id === 'k3').due") === E('addDays(1)') && E('state.queue.moved') === 1, '1: przełożone na jutro');
ok(E('state.page') === 'record' && E('state.rec.id') === deal && /Wysłać umowę/.test(txt('.qbar h2')) && /To ostatnie zadanie/.test(txt('.qbar')), 'ostatnie zadanie: karta szansy');

/* 8. Enter na przycisku nie zamyka zadania */
const btn = d.querySelector('.qbar [data-act="q-skip"]'); btn.focus();
key(btn, 'Enter');
ok(!E("db.task.find(t => t.id === 'k5').done"), 'Enter na przycisku nie zamyka zadania');

/* 9. zamknięcie kółkiem na karcie zamiast paska: pasek proponuje „Dalej” */
E("completeTask(db.task.find(t => t.id === 'k5'))");
E('closeModal()');
ok(/Kolejka zakończona/.test(txt('.qbar')) && !!d.querySelector('.qbar [data-act="q-back"]'), 'ostatnie zrobione poza paskiem: pasek „Kolejka zakończona”');

/* 10. koniec i wyjście */
click('.qbar [data-act="q-back"]');
ok(E('state.page') === 'tasks' && !!d.querySelector('.q-end') && /3\s*zrobione/.test(txt('.q-sum')), 'podsumowanie: zadania zrobione poza paskiem też się liczą');
key(d.body, 'Escape');
ok(!E('state.queue') && E('state.page') === 'tasks' && !d.querySelector('.qbar'), 'Esc kończy kolejkę i wraca do Zadań');

/* 11. Esc w trakcie kolejki na karcie wraca do Zadań, a nie do poprzedniej karty */
E(`state.queue = { ids: ['k3'], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }`);
T('k6', 'Zadanie projektu', 'project', E('db.project.find(isOpenProject).id'));
E(`state.queue = { ids: ['k6'], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }; queueShow(); render()`);
ok(E('state.rec.obj') === 'project' && !!d.querySelector('.qbar'), 'projekt: karta projektu z paskiem');
key(d.body, 'Escape');
ok(!E('state.queue') && E('state.page') === 'tasks', 'Esc na karcie kończy kolejkę');

/* 12. start z przycisku na stronie Zadań */
click('[data-act="tview"][data-v="open"]');
click('[data-act="q-start"]');
const first = E('queueCur()');
ok(E('state.page') === (['lead', 'deal', 'project'].includes(first.obj) ? 'record' : 'tasks'), 'start z przycisku: ekran zależy od rekordu pierwszego zadania');
click('[data-act="q-exit"]');
ok(!E('state.queue') && E('state.page') === 'tasks', 'Zakończ wraca do Zadań');
done(errs);
