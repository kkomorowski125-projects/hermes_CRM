// Wersja 0.12: nawyki (cel dnia, seria, tydzień), follow-up po zadaniu, kolejka ze skrótami, wdrożenia i abonamenty (MRR)
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, chg, inp, key, txt, E } = kit(w);
const radio = (sel) => { const r = d.querySelector(sel); r.checked = true; r.dispatchEvent(new w.Event('change', { bubbles: true })); };
click('[data-act="demo-quick"]');

/* ---------- cel dnia, seria, tydzień ---------- */
click('[data-act="go"][data-page="settings"]');
chg('[data-setting="taskGoal"]', '2');
ok(E('taskGoal()') === 2 && E('settings.taskGoal') === 2, 'ustawienie dziennego celu');
click('[data-act="go"][data-page="tasks"]');
ok(!!d.querySelector('.habit .ring') && d.querySelectorAll('.wday').length === 7 && /Cel dnia/.test(txt('.habit')), 'panel nawyków: pierścień celu i 7 dni');
const base = E('doneOn(today)');
click('[data-act="task-done"][data-id="t2"]');
ok(E('doneOn(today)') === base + 1, 'zamknięte zadanie liczy się do celu');
E("taskDone('t3')");
ok(base + 2 >= 2 && (base >= 2 || /Cel dnia osiągnięty/.test(txt('#toast'))), 'komunikat o osiągnięciu celu');
['-1', '-2', '-3'].forEach((n, i) => E(`db.activity.unshift({ id: 'hx${i}', obj: 'deal', rid: 'd1', type: 'task', text: 'x', at: addDays(${n}) + 'T10:00' })`));
E("settings.taskGoal = 1");
ok(E('streakDays()') >= 3, 'seria liczy kolejne dni z celem: ' + E('streakDays()'));
E("settings.taskGoal = 5"); E('render()');
ok(/Pulpit|Zadania/.test(txt('.nav')) && !!d.querySelector('.streak'), 'seria widoczna w panelu');
const tomorrow = E('addDays(1)');
click(`[data-act="tday"][data-d="${tomorrow}"]`);
ok(E('state.tDay') === tomorrow && d.querySelectorAll('.trow').length > 0 && E(`taskList().every(t=>t.due==='${tomorrow}')`) && !!d.querySelector('.tday-chip'), 'klik w dzień tygodnia filtruje listę');
click(`.tday-chip [data-act="tday"]`); ok(E('state.tDay') === '', 'czyszczenie filtra dnia');

/* ---------- szybkie przekładanie ---------- */
click('[data-act="tview"][data-v="open"]');
click('[data-act="task-snooze"][data-id="t7"][data-d="3"]');
ok(E("db.task.find(t=>t.id==='t7').due") === E('addDays(3)'), 'przełożenie zadania o 3 dni z wiersza');
click('[data-act="toast-act"]'); ok(E("db.task.find(t=>t.id==='t7').due") === E('addDays(1)'), 'cofnięcie przełożenia');
const d2 = E("tasksOf('deal','d2').find(t => !t.done).id");
click(`[data-act="task-snooze"][data-id="${d2}"][data-d="mon"]`);
ok(E(`taskById('${d2}').due`) === E('nextMonday()'), 'przełożenie zadania szansy na poniedziałek');

/* ---------- follow-up po zadaniu (Pipedrive) ---------- */
E("['d10', 'd5'].forEach(x => dropTasks('deal', x)); db.task.push({ id: 'tc', title: 'Telefon: Ola Kępa', type: 'call', priority: 2, due: today, time: '', obj: 'deal', rid: 'd10', owner: me(), notes: '', recur: '', done: false })"); E('render()');
ok(E("recordNeedsPlan('deal','d10')") === false, 'otwarte zadanie to plan dla rekordu');
click('[data-act="task-done"][data-id="tc"]');
ok(!!d.querySelector('#fuForm') && d.querySelectorAll('#fuForm [name="outcome"]').length === 4, 'rekord bez planu: okno „Zrobione. Co dalej?” z wynikiem rozmowy');
radio('#fuForm [name="outcome"][value="Nie odebrano"]');
ok(/^Ponowić telefon/.test(d.querySelector('#fu-title').value) && d.querySelector('#fu-due').value === E('addDays(1)'), '„Nie odebrał” podpowiada ponowny telefon jutro');
d.querySelector('#fu-note').value = 'Poczta głosowa.'; submit('#fuForm');
ok(E("db.activity.some(a=>a.obj==='deal'&&a.rid==='d10'&&a.type==='call'&&a.outcome==='Nie odebrano'&&a.text==='Poczta głosowa.')"), 'wynik i notatka w historii');
ok(E("db.task.some(t=>!t.done&&t.obj==='deal'&&t.rid==='d10'&&/^Ponowić telefon/.test(t.title)&&t.due===addDays(1)&&t.type==='call')"), 'kolejne zadanie zaplanowane');
E("db.task.push({ id: 'td', title: 'Wysłać ofertę', type: 'email', priority: 4, due: today, time: '', obj: 'deal', rid: 'd5', owner: me(), notes: '', recur: '', done: false })"); E('render()');
click('[data-act="task-done"][data-id="td"]'); click('[data-act="fu-skip"]');
ok(!d.querySelector('#fuForm') && /nie ma kolejnego zadania/.test(txt('#toast')), 'świadome pominięcie follow-upu');

/* ---------- zadanie „już zrobione” ---------- */
click('[data-act="add"][data-obj="task"]');
inp('#tk-recq', E("recKey('lead', find('lead','l1'))"));
ok(d.querySelector('#tk-title').value === 'Telefon: Agata Kwiatkowska', 'domyślnie telefon z imieniem kontaktu');
d.querySelector('[name="already"]').checked = true; submit('#taskForm');
ok(E("db.activity.some(a=>a.obj==='lead'&&a.rid==='l1'&&a.type==='call'&&a.text==='Telefon: Agata Kwiatkowska')") && E("db.task.some(t=>t.done&&t.obj==='lead'&&t.rid==='l1')"), '„Już zrobione” zapisuje rozmowę w historii');
E('closeModal()');
click('[data-act="add"][data-obj="task"]'); inp('#tk-recq', 'Coś bez sensu'); d.querySelector('#tk-title').value = 'X'; submit('#taskForm');
ok(/Wybierz rekord z listy/.test(txt('#tkErr')), 'walidacja pola „Dotyczy”'); E('closeModal()');

/* ---------- zadanie z terminem: wynik rozmowy ---------- */
E("taskDone(tasksOf('lead','l2').find(t => !t.done).id)");
ok(d.querySelectorAll('#fuForm [name="outcome"]').length === 4 && !!d.querySelector('#fu-note'), 'zadanie „Oddzwonić” pyta o wynik rozmowy');
radio('#fuForm [name="outcome"][value="Rozmowa odbyta"]');
d.querySelector('#fu-note').value = 'Chce demo w przyszłym tygodniu.'; d.querySelector('#fu-title').value = 'Demo produktu'; submit('#fuForm');
ok(E("db.activity.some(a=>a.obj==='lead'&&a.rid==='l2'&&a.type==='call'&&a.outcome==='Rozmowa odbyta'&&/demo/.test(a.text))") && E("planOf('lead', find('lead','l2')).title") === 'Demo produktu', 'wynik i notatka z okna „Co dalej?”');

/* ---------- kolejka: wynik, czas, skróty ---------- */
E("state.queue = { ids: ['t1', 't6', 't5', 't9'], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }; state.page = 'tasks'; render()");
ok(E('state.qatype') === 'call' && d.querySelectorAll('[data-act="q-outcome"]').length === 4 && !!d.querySelector('#q-hours'), 'kolejka: telefon z wynikiem i czasem pracy dla projektu');
click('[data-act="q-outcome"][data-v="Rozmowa odbyta"]');
d.querySelector('#qact-text').value = 'Płatności przetestowane.'; d.querySelector('#q-hours').value = '1,5';
const h0 = E("hoursOf(find('project','j1'))");
click('[data-act="q-done"]');
ok(E("db.activity.some(a=>a.obj==='project'&&a.rid==='j1'&&a.type==='call'&&a.outcome==='Rozmowa odbyta'&&a.text==='Płatności przetestowane.')") && E("hoursOf(find('project','j1'))") === h0 + 1.5, '„Zrobione i dalej” zapisuje wynik, notatkę i czas');
ok(E("db.task.find(t=>t.id==='t1').done") && E('queueCur().id') === 't6', 'kolejka przechodzi dalej');
key(d.body, 's'); ok(E('state.queue.skipped') === 1 && E('queueCur().id') === 't5', 'skrót S: pomiń');
key(d.body, '3'); ok(E("db.task.find(t=>t.id==='t5').due") === E('addDays(3)') && E('queueCur().id') === 't9', 'skrót 3: przełóż o 3 dni');
key(d.body, 'Escape'); ok(!E('state.queue'), 'Esc kończy kolejkę');

/* ---------- MRR ---------- */
const m = E('mrrMoves()');
ok(E('mrrNow()') === 6100 && m.end === 6100 && m.net === m.end - m.start && m.new + m.exp - m.con - m.churn === m.net, 'MRR i ruchy miesiąca są spójne');
ok(E("mrrAt(find('project','j6'), addDays(-30))") === 1500 && E("mrrAt(find('project','j6'), today)") === 1200 && E("mrrAt(find('project','j7'), today)") === 0, 'MRR w czasie z historii zmian i churnu');
click('[data-act="go"][data-page="subs"]');
ok(txt('h1').startsWith('Abonamenty') && /6\s100 zł/.test(txt('.dir-stats')) && d.querySelectorAll('.mrr-bars .mb').length === 6, 'widok Abonamenty: MRR, wykres 6 miesięcy');
ok(/Kancelaria Lex/.test(txt('.subs-grid')) && /Studio Forma/.test(txt('.subs-grid')), 'odnowienia i klienci do uwagi');
ok(d.querySelectorAll('.panel tbody tr').length === 4, 'tabela aktywnych abonamentów');
click('[data-act="sub-all"]'); ok(d.querySelectorAll('.panel tbody tr').length === 5, 'pokaż zakończone');

/* ---------- odnowienia ---------- */
const rt = E("taskById('r:project:j5')");
ok(rt && rt.renewal && rt.due === E("dateAdd(find('project','j5').renewal, -30)"), 'odnowienie jako zadanie 30 dni przed terminem');
click('[data-act="go"][data-page="tasks"]'); click('[data-act="tview"][data-v="open"]');
ok(!!d.querySelector('.trow[data-id="r:project:j5"] .kind-pill.renew'), 'zadanie odnowienia na liście');
const ren0 = E("find('project','j5').renewal");
click('[data-act="task-done"][data-id="r:project:j5"]');
ok(!!d.querySelector('#renewForm'), 'zamknięcie zadania otwiera okno odnowienia');
d.querySelector('#rn-mrr').value = '2 000'; submit('#renewForm');
ok(E("find('project','j5').mrr") === 2000 && E("find('project','j5').renewal") === E(`addMonths('${ren0}', 12)`) && !E("taskById('r:project:j5')"), 'przedłużenie z podwyżką MRR');
ok(E('mrrMoves().exp') >= 200 && E("db.activity.some(a=>a.rid==='j5'&&/Rozszerzenie abonamentu/.test(a.text))"), 'ekspansja MRR w historii i wskaźnikach');
click('[data-act="toast-act"]'); ok(E("find('project','j5').mrr") === 1800 && E("find('project','j5').renewal") === ren0, 'cofnięcie odnowienia');
E("openRenewal('j8')"); radio('#renewForm [name="decision"][value="end"]');
ok(!d.querySelector('.rn-end').hidden && d.querySelector('.rn-keep').hidden, 'rezygnacja pokazuje powody');
submit('#renewForm'); ok(/Wybierz powód/.test(txt('#rnErr')), 'rezygnacja wymaga powodu');
radio('#renewForm [name="reason"][value="Cena"]'); submit('#renewForm');
ok(E("find('project','j8').status") === 'Zakończony' && E("find('project','j8').churnReason") === 'Cena' && E('mrrNow()') === 3600, 'churn kończy abonament i zmniejsza MRR');
click('[data-act="toast-act"]'); ok(E('mrrNow()') === 6100, 'cofnięcie churnu');

/* ---------- wdrożenie → abonament ---------- */
E("db.task.forEach(t => { if (t.obj === 'project' && t.rid === 'j1' && t.id.startsWith('s_')) t.done = true; }); openRecord('project','j1')");
ok(/Godziny\s*\d+(,\d)? h z 80 h/.test(txt('.rh-kpis')) && E("progressOf(find('project','j1')).pct") === 100 && !E("burnWarn(find('project','j1'))"), 'wdrożenie: budżet godzin, bez ostrzeżenia przy 100% zadań');
ok(E("burnWarn(find('project','j2'))") === true && E("(()=>{ db.task.find(t=>t.id==='t5').done = true; return burnWarn(find('project','j2')); })()") === false, 'ostrzeżenie, gdy godziny palą się szybciej niż postęp zadań');
click('[data-act="log-time"]'); click('[data-act="tm-quick"][data-h="2"]'); d.querySelector('#tm-t').value = 'Szkolenie'; const hb = E("hoursOf(find('project','j1'))"); submit('#timeForm');
ok(E("hoursOf(find('project','j1'))") === hb + 2 && E("db.activity.some(a=>a.type==='time'&&a.rid==='j1'&&a.text==='Szkolenie'&&a.hours===2)"), 'logowanie czasu pracy');
click('[data-act="proj-status"][data-v="Zakończony"]');
ok(/Uruchom abonament/.test(txt('#toast')), 'koniec wdrożenia z MRR proponuje abonament');
click('[data-act="toast-act"]');
ok(!!d.querySelector('#addForm input[name="_parent"][value="j1"]') && d.querySelector('#n-mrr').value === '900', 'formularz abonamentu z MRR z wdrożenia');
submit('#addForm');
const sid = E("find('project','j1').childId"), sp = E(`find('project','${sid}')`);
ok(sp && sp.kind === 'Abonament' && sp.parentId === 'j1' && sp.mrr === 900 && sp.renewal === E('addMonths(today, 12)') && sp.contacts.join() === 'p6' && sp.mrrLog.length === 1, 'abonament po wdrożeniu: MRR, odnowienie, kontakty');
ok(E('mrrNow()') === 7000 && E('state.rec.id') === sid && !!d.querySelector('.subbar') && /MRR/.test(txt('.rh-kpis')), 'karta abonamentu i MRR firmy');
E("openRecord('project','j4')"); click('[data-act="proj-status"][data-v="Zakończony"]');
ok(/Cofnij/.test(txt('#toast')) && !/Uruchom/.test(txt('#toast')), 'wdrożenie bez MRR: zwykłe cofnięcie');
click('[data-act="toast-act"]');

/* ---------- formularz: rodzaj projektu ---------- */
E("openAdd('project')"); click('[data-act="proj-kind"][data-v="Abonament"]');
ok(d.querySelector('#addForm [name="kind"]').value === 'Abonament' && !!d.querySelector('#n-mrr') && !d.querySelector('#n-phase'), 'przełącznik na abonament');
d.querySelector('#n-name').value = 'Opieka'; d.querySelector('#n-_company').value = 'Nowy Klient'; d.querySelector('#n-task').value = 'Onboarding'; submit('#addForm');
ok(/Podaj miesięczną kwotę/.test(txt('#addErr')), 'abonament wymaga MRR');
d.querySelector('#n-mrr').value = '500'; d.querySelector('#n-term').value = '6'; submit('#addForm');
ok(E("db.project.some(p=>p.name==='Opieka'&&p.kind==='Abonament'&&p.mrr===500&&p.term===6&&p.renewal===addMonths(today,6))"), 'nowy abonament z okresem umowy');

/* ---------- integracje ---------- */
click('[data-act="go"][data-page="pipeline"]'); click('[data-act="pview"][data-v="project"]');
ok(!d.querySelector('.proj-card[data-id="j5"]') && !!d.querySelector('.proj-card[data-id="j2"] .card-prog.hours'), 'tablica: tylko wdrożenia, z godzinami');
E("openRecord('deal','d4')"); ok(!!d.querySelector('#e-mrr'), 'szansa ma pole MRR');
click('[data-act="go"][data-page="analytics"]'); click('[data-act="aedit"]'); click('[data-act="mod-add"][data-id="mrr"]');
ok(!!d.querySelector('[data-mod="mrr"] .mrr-bars'), 'moduł Analityki: MRR i abonamenty'); click('[data-act="aedit"]');
click('[data-act="go"][data-page="overview"]'); ok(/Cel dnia/.test(txt('.metrics')) && !!d.querySelector('.goalbar'), 'Pulpit: cel dnia');
ok(!/[—–]/.test(d.body.textContent), 'bez myślników w interfejsie');
done(errs);
