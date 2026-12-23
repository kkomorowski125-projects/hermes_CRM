// Karta leada i szansy po usunięciu pola „Następny krok”: zadania, układ, historia, właściciel i sortowanie list, zamiana starych danych
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, chg, inp, txt, E } = kit(w);
click('[data-act="demo-quick"]');

/* układ: produkty w lewej kolumnie, zadania nad historią */
E("openRecord('deal','d3')");
const heads = s => [...d.querySelectorAll(s)].map(x => x.id || x.querySelector('h3')?.textContent.replace(/\d+$/, '').trim());
const side = heads('.rec-side > .panel');
ok(side[0].startsWith('Kontakty') && side[1].startsWith('Firma') && side[2] === 'rec-items', 'lewa kolumna: Kontakty, Firma, Produkty i oferta: ' + side.join(', '));
ok(heads('.rec-main > .panel').join() === 'rec-tasks,rec-composer,rec-tl', 'prawa kolumna: zadania, wpis, historia');
ok(!/[Nn]astępny krok/.test(d.querySelector('#main').textContent), 'karta bez „Następnego kroku”');
ok(!/Opiekun/i.test(d.querySelector('#main').textContent) && /Właściciel/.test(d.querySelector('#main').textContent), 'karta: „Właściciel” zamiast „Opiekun”');

/* zadanie z karty: rodzaj i termin z przycisków */
E("dropTasks('deal','d3'); render()");
ok(!!d.querySelector('#rec-tasks .no-plan'), 'bez zadań: podpowiedź planu');
click('#rec-tasks [data-act="tq-type"][data-v="call"]');
click('#rec-tasks [data-act="tq-due"][data-v="' + E('today') + '"]');
d.querySelector('#rec-tasks [data-role="tquick"]').value = 'Ustalić zakres';
submit('#rec-tasks .task-quick');
const t1 = E("tasksOf('deal','d3').find(t => !t.done)");
ok(t1.title === 'Ustalić zakres' && t1.type === 'call' && t1.due === E('today') && t1.owner === E("find('deal','d3').owner"), 'zadanie z karty: rodzaj, termin i osoba (właściciel szansy)');
ok(!!d.querySelector(`#rec-tasks [data-act="task-done"][data-id="${t1.id}"]`) && !/Ustalić zakres/.test(txt('#rec-tl')), 'otwarte zadanie na karcie, nie w historii');

/* odhaczenie z wynikiem: jeden wpis z efektem i datą */
click(`#rec-tasks [data-act="task-done"][data-id="${t1.id}"]`);
d.querySelector('#fuForm [name="outcome"][value="Rozmowa odbyta"]').checked = true;
d.querySelector('#fu-note').value = 'Zakres: 3 stanowiska.'; d.querySelector('#fu-title').value = ''; submit('#fuForm');
const li = [...d.querySelectorAll('#rec-tl .timeline li')].filter(x => /Ustalić zakres|3 stanowiska/.test(x.textContent));
ok(li.length === 1 && /Ustalić zakres/.test(li[0].textContent) && /3 stanowiska/.test(li[0].textContent) && li[0].querySelector('.tl-out').textContent === 'Rozmowa odbyta' && /^\d\d:\d\d$/.test(li[0].querySelector('time').textContent), 'historia: jedno działanie z efektem, notatką i godziną');
ok(txt('#rec-tl .tl-day') === 'Dziś', 'historia pogrupowana po dniach');
ok(!d.querySelector(`#rec-tasks [data-id="${t1.id}"]`), 'zrobione zadanie znika z listy do zrobienia');

/* zadanie bez wyniku: wpis „Zadanie wykonane”, a cofnięcie go usuwa */
E("addPlan('deal', find('deal','d3'), 'Wysłać umowę', today); addPlan('deal', find('deal','d3'), 'Zadzwonić po podpis', addDays(4)); render()");
const t2 = E("tasksOf('deal','d3').find(t => t.title === 'Wysłać umowę').id");
click(`#rec-tasks [data-act="task-done"][data-id="${t2}"]`);
ok(!d.querySelector('#fuForm') && /Zadanie wykonane/.test(txt('#rec-tl')) && /Wysłać umowę/.test(txt('#rec-tl')), 'historia: „Zadanie wykonane”');
click('[data-act="toast-act2"]');
ok(!E(`taskById('${t2}').done`) && !/Zadanie wykonane\s*\d\d:\d\d\s*Wysłać umowę/.test(txt('#rec-tl')), 'cofnięcie przywraca zadanie i czyści historię');

/* zamknięcie szansy zamyka zadania, cofnięcie je przywraca, historia ich nie udaje */
click('[data-act="rec-lost"]');
if (d.querySelector('#lostForm')) { const r = d.querySelector('#lostForm [name="reason"]'); if (r && r.type === 'radio') r.checked = true; submit('#lostForm'); }
ok(E("find('deal','d3').stage") === 'Przegrana' && E("tasksOf('deal','d3').every(t => t.done)") && !E("taskList('late').some(t => t.rid === 'd3')"), 'przegrana zamyka otwarte zadania');
ok(!E(`db.activity.some(a => a.type === 'task' && a.tid === '${t2}')`), 'zamknięte razem z szansą nie są pokazane jako wykonane');

/* właściciel: kolumna, sortowanie i filtr dla każdego obiektu */
for (const o of ['company', 'contact', 'lead', 'deal']) {
  E(`closeModal(); settings.objView = { ...settings.objView, ${o}: 'list' }; state.lOwner = ''; db['${o}'][1].owner = 'Adam A.'; db['${o}'][2].owner = 'Zofia Ż.'; db['${o}'][3].owner = ''`);
  click(`[data-act="go-obj"][data-obj="${o}"]`);
  const own = () => [...d.querySelectorAll('#rows td[data-k="owner"]')].map(x => x.textContent.trim());
  ok(d.querySelector('#rows [data-act="sort"][data-k="owner"]')?.textContent.includes('Właściciel'), `${o}: kolumna Właściciel z sortowaniem`);
  click('#rows [data-act="sort"][data-k="owner"]'); const a = own();
  click('#rows [data-act="sort"][data-k="owner"]'); const b = own();
  const full = L => L.filter(x => x && !/^(brak|Ustaw|Dodaj|–|·)?$/i.test(x));
  const cmp = (x, y) => x.localeCompare(y, 'pl');
  ok(full(a).join('|') === [...full(a)].sort(cmp).join('|') && full(b).join('|') === [...full(b)].sort(cmp).reverse().join('|') && new Set(full(a)).size > 1, `${o}: sortowanie po właścicielu w obie strony`);
  ok(E(`field('${o}','owner').label`) === 'Właściciel', `${o}: etykieta pola`);
}
E("state.lOwner = '__none'; render()");
ok(E("db.deal.filter(x => !x.owner).length") >= 1 && [...d.querySelectorAll('#rows tbody tr')].length === E("db.deal.filter(x => isOpen(x) && !x.owner).length"), 'filtr „Bez właściciela”');

/* stare dane: krok staje się zadaniem raz, bez utraty treści; zamknięte rekordy bez zmian */
const w2 = boot(), k = kit(w2);
const old = { v: 3, db: { company: [], contact: [], project: [], task: [], activity: [{ id: 'a1', obj: 'deal', rid: 'x3', type: 'appt', text: 'Demo: oferta', at: '2099-01-05T10:00', end: '2099-01-05T10:30' }],
  lead: [{ id: 'x1', name: 'Lead', status: 'Nowy', contacts: [], owner: 'Ola', nextStep: 'Zadzwonić do Anny', nextDate: '2026-11-20' }],
  deal: [{ id: 'x2', name: 'Zamknięta', stage: 'Przegrana', contacts: [], nextStep: 'Stary krok', nextDate: '2026-11-01' }, { id: 'x3', name: 'Ze spotkaniem', stage: 'Oferta', contacts: [], nextStep: 'Demo: oferta', nextDate: '2099-01-05' }, { id: 'x4', name: 'Sam termin', stage: 'Oferta', contacts: [], nextStep: '', nextDate: '2026-11-25' }] },
  settings: { labels: { deal: { owner: 'Opiekun' } } } };
k.E(`applyState(${JSON.stringify(old)}); render()`);
const conv = k.E('db.task.map(t => [t.rid, t.title, t.due, t.type, t.owner, t.done].join())');
ok(conv.join('|') === 'x1,Zadzwonić do Anny,2026-11-20,call,Ola,false|x4,Odezwać się do klienta,2026-11-25,todo,,false' || conv.length === 2 && conv[0] === 'x1,Zadzwonić do Anny,2026-11-20,call,Ola,false', 'stary krok zamieniony na zadanie: ' + conv.join('|'));
ok(k.E("find('lead','x1').nextStep") === '' && k.E("find('deal','x2').nextStep") === 'Stary krok', 'zamknięty rekord zachowuje dane');
ok(k.E("planOf('deal', find('deal','x3')).kind") === 'appt', 'krok powtarzający spotkanie nie tworzy zadania');
const snap = k.E('JSON.stringify(db.task)');
k.E('applyState(JSON.parse(JSON.stringify(snapshot())))');
ok(k.E('JSON.stringify(db.task)') === snap, 'ponowne wczytanie niczego nie dubluje');
k.E(`find('lead','x1').nextStep = 'Zadzwonić do Anny'; find('lead','x1').nextDate = '2026-11-20'; stepsToTasks()`);
ok(k.E('db.task.length') === 2, 'ten sam krok z drugiego urządzenia to nadal jedno zadanie');
ok(k.E("field('deal','owner').label") === 'Właściciel', 'zapisana dawna nazwa pola zmienia się na „Właściciel”');

/* kolejka: po oknie „Co dalej?” przechodzi do następnego zadania, nie o dwa */
k.E("db.task.push({ ...db.task[0], id: 'q2', rid: 'x3', title: 'Drugie', done: false }, { ...db.task[0], id: 'q3', rid: 'x4', title: 'Trzecie', done: false }); state.queue = { ids: [db.task[0].id, 'q2', 'q3'], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }; queueShow(); render()");
k.click('[data-act="q-done"]');
k.d.querySelector('#fu-title').value = 'Dalej'; k.submit('#fuForm');
ok(k.E('queueCur().id') === 'q2' && k.E('state.queue.i') === 1, 'kolejka nie gubi zadania po oknie „Co dalej?”');

/* podpowiedź nie powtarza zadania, które jest już zrobione; pusty Home nie mówi o „każdej szansie” */
const w3 = boot(), z = kit(w3);
ok(z.txt('#main').includes('Brak otwartych szans') && !/0 otwartych szans/.test(z.txt('#main')), 'pusty Home: „Brak otwartych szans”');
z.E("db.lead.push({ id: 'n1', name: 'Nowy lead', status: 'Nowy', contacts: [] }); _ix = null; openRecord('lead','n1')");
const h1 = z.d.querySelector('[data-act="plan-hint"]').dataset.t;
z.E(`db.task.push({ id: 'n2', title: ${JSON.stringify(h1)}, type: 'call', priority: 4, due: today, time: '', obj: 'lead', rid: 'n1', owner: '', done: true, doneAt: today }); _ix = null; render()`);
const h2 = z.d.querySelector('[data-act="plan-hint"]');
ok(!h2 || h2.dataset.t !== h1, 'podpowiedź po wykonaniu: ' + (h2 ? h2.dataset.t : 'brak'));
done(errs.concat(k.errs, z.errs));
