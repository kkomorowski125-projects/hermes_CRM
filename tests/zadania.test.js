// Zadania na karcie leada i szansy, lista „Na dziś”, pobieranie danych firmy po NIP
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, txt, E, key, inp } = kit(w);
click('[data-act="demo-quick"]');
// 0.20: zadania z modelu lokalnego (formularz w oknie), lista „Na dziś” i historia
const id = E('db.deal.find(isOpen).id'), n0 = E('db.task.length');
E(`openRecord('deal', '${id}')`);
ok(!!d.querySelector('#rec-tasks'), 'panel Zadania na karcie szansy');
click('#rec-tasks [data-act="task-new"]');
d.querySelector('#tk-title').value = '';
submit('#taskForm');
ok(E('db.task.length') === n0 && /Opisz zadanie/.test(txt('#tkErr')), 'puste zadanie nie zapisuje się');
d.querySelector('#tk-title').value = 'Przygotować umowę';
d.querySelector('#tk-due').value = E('today');
submit('#taskForm');
const tid = E("db.task.find(t => t.title === 'Przygotować umowę').id");
ok(E('db.task.length') === n0 + 1 && E(`taskById('${tid}').rid`) === id && E(`taskById('${tid}').done`) === false, 'zadanie zapisane przy szansie');
ok(/Przygotować umowę/.test(txt('#rec-tasks')), 'zadanie widać na karcie');
ok(!E(`db.activity.some(a => a.rid === '${id}' && /Dodano zadanie/.test(a.text))`), 'dodanie zadania nie zaśmieca historii');
click('#rec-tasks [data-act="task-new"]');
d.querySelector('#tk-title').value = 'Zadanie na później';
d.querySelector('#tk-due').value = E('addDays(5)');
submit('#taskForm');
click('[data-act="go"][data-page="overview"]');
ok(/Przygotować umowę/.test(txt('.dash-grid')) && !/Zadanie na później/.test(txt('.dash-grid')), 'Na dziś pokazuje zadania z dzisiejszym terminem');
click(`.dash-grid [data-act="task-done"][data-id="${tid}"]`);
ok(E(`taskById('${tid}').done`) === true && E(`taskById('${tid}').doneAt`) === E('today'), 'zrobione z listy Na dziś');
ok(!/Przygotować umowę/.test(txt('.dash-grid')), 'zrobione znika z listy');
E('closeModal()');
E(`completeTask(taskById('${tid}'))`);
ok(E(`taskById('${tid}').done`) === false, 'ponowne kliknięcie przywraca zadanie');
const n1 = E('db.task.length');
E(`openRecord('deal', '${id}')`);
click(`#rec-tasks [data-act="task-open"][data-id="${tid}"]`);
click('[data-act="task-del"]');
ok(E('db.task.length') === n1 - 1, 'usunięcie zadania');
ok(JSON.parse(w.localStorage.getItem('hermes-crm-v3')).db.task.length === n1 - 1, 'zadania zapisują się w przeglądarce');
/* zadania w starym formacie (done jako data) wczytują się poprawnie */
E("applyState({ db: { ...JSON.parse(JSON.stringify(db)), task: [{ id: 'tx', obj: 'deal', rid: db.deal[0].id, title: 'Stare zadanie', due: today, owner: '', done: '2026-11-30', created: '2026-11-20' }, { id: 'ty', obj: 'deal', rid: db.deal[0].id, title: 'Otwarte stare', due: today, owner: '', done: '', created: '2026-11-20' }] }, settings })");
ok(E("taskById('tx').done") === true && E("taskById('tx').doneAt") === '2026-11-30' && E("taskById('ty').done") === false && E("taskById('ty').type") === 'todo' && E("taskById('ty').priority") === 4, 'stary format zadań przeliczony przy wczytaniu');
/* automatyzacja tworzy zadanie w nowym modelu */
E("db.task = []; settings.rules = [{ id: 'r1', on: 'won', do: 'task', title: 'Wystawić fakturę', days: 0 }]");
E("setStage(db.deal.find(isOpen), 'Wygrana')"); E('closeModal()');
ok(E("db.task.length") === 1 && E("db.task[0].done") === false && E("db.task[0].type") === 'todo' && E("db.task[0].priority") === 4, 'automatyzacja dodaje zadanie z typem i priorytetem');
/* NIP: walidacja sumy kontrolnej i komunikat bez dostępu do rejestru */
click('[data-act="go"][data-page="list"][data-obj="company"]');
E("openAdd('company')");
ok(!!d.querySelector('#n-nip') && !!d.querySelector('[data-act="nip-fetch"]'), 'pole NIP z pobieraniem danych w formularzu firmy');
d.querySelector('#n-nip').value = '1234567890';
click('[data-act="nip-fetch"]');
ok(d.querySelector('#n-nip').classList.contains('err'), 'błędny NIP oznaczony');
ok(E('nipOk("5260250995")') && !E('nipOk("5260250996")'), 'suma kontrolna NIP');
/* pomoc w aplikacji */
E('closeModal()');
key(d.body, '?');
ok(/Jak pracować w Hermesie/.test(txt('.modal')), 'klawisz ? otwiera pomoc');
inp('#help-q', 'pipedrive');
ok(d.querySelectorAll('.help-item').length === 1 && /Import z innego CRM/.test(txt('#help-res')), 'wyszukiwanie w pomocy');
inp('#help-q', 'xyzxyz');
ok(/Nic nie znaleziono/.test(txt('#help-res')), 'brak wyników');
done(errs);
