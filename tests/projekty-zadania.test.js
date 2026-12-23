// Projekty (tablica delivery, fazy, szansa → projekt) i Zadania (widoki, szybkie dodawanie, kolejka)
const { boot, kit, ok, done } = require('./helpers');
let w = boot();
let { d, errs, click, submit, chg, inp, txt, E } = kit(w);
const ev = (type, el, id) => { const e = new w.Event(type, { bubbles: true, cancelable: true }); e.dataTransfer = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k] || id; }, files: [] }; el.dispatchEvent(e); return e; };
click('[data-act="demo-quick"]');

/* ---------- dane ---------- */
ok(E('db.project.length') === 9 && E('subs().length') === 5 && E("db.task.filter(t => /^t\\d+$/.test(t.id)).length") === 10 && !E('REC_OBJS.some(o => db[o].some(r => isLive(o, r) && r.nextStep))'), 'dane demo: 4 wdrożenia, 5 abonamentów, 10 zadań i dawne kroki zamienione na zadania');
ok(E("find('deal','d6').projectId") === 'j1' && E("find('project','j1').dealId") === 'd6', 'szansa i projekt powiązane w obie strony');
ok(/Projekty\s*7/.test(txt('.nav')) && /Zadania\s*\d+/.test(txt('.nav')) && /Abonamenty\s*6,1\stys\./.test(txt('.nav')), 'menu: Projekty, Abonamenty z MRR i Zadania z licznikiem');

/* ---------- tablica projektów ---------- */
click('[data-act="go"][data-page="pipeline"]');
click('[data-act="pview"][data-v="project"]');
ok(txt('h1').startsWith('Tablica wdrożeń'), 'widok tablicy wdrożeń w Lejku');
ok(d.querySelectorAll('.kcol[data-phase]').length === E('settings.phases.length') && !!d.querySelector('.kcol[data-pstatus="Zakończony"]'), 'kolumny = fazy + Zakończone');
ok(d.querySelectorAll('.proj-card').length === 4, 'karty: 3 aktywne i 1 zakończony');
ok(/1 z 5/.test(txt('.proj-card[data-id="j1"]')), 'karta pokazuje postęp zadań');
ok(E('addTarget()[0]') === 'project' && !!d.querySelector('#addMenu .am-item.cur[data-obj="project"]'), 'menu Dodaj wyróżnia projekt na tablicy projektów');

ev('drop', d.querySelector('.kcol[data-phase="Odbiór"]'), 'project:j1');
ok(E("find('project','j1').phase") === 'Odbiór' && !d.querySelector('#planForm') && /Faza: Odbiór/.test(txt('#toast')), 'przeciągnięcie zmienia fazę, a projekt z zadaniami nie pyta o plan');
click('[data-act="toast-act"]');
ok(E("find('project','j1').phase") === 'Realizacja' && !E("db.activity.some(a=>a.obj==='project'&&a.rid==='j1'&&a.text==='Realizacja → Odbiór')"), 'cofnięcie zmiany fazy');

ev('drop', d.querySelector('.kcol[data-pstatus="Zakończony"]'), 'project:j4');
ok(E("find('project','j4').status") === 'Zakończony' && E("find('project','j4').closedAt") === E('today') && E("todayItems().every(i => i.id !== 'j4')"), 'upuszczenie na Zakończone zamyka projekt');
click('[data-act="toast-act"]');
ok(E("find('project','j4').status") === 'Aktywny', 'cofnięcie zakończenia');

click('[data-act="phase-add"]');
d.querySelector('#pq-name').value = 'Szkolenie'; submit('#phaseQuickForm');
ok(E('phaseNames().join()') === 'Start,Planowanie,Realizacja,Odbiór,Szkolenie' && !!d.querySelector('.kcol[data-phase="Szkolenie"]'), 'dodanie fazy z tablicy');
click('[data-act="phase-add"]'); d.querySelector('#pq-name').value = 'odbiór'; submit('#phaseQuickForm');
ok(/już istnieje/.test(txt('#pqErr')), 'duplikat fazy odrzucony'); E('closeModal()');

/* ---------- ustawienia faz ---------- */
click('[data-act="go"][data-page="settings"]'); click('[data-act="stab"][data-obj="phases"]');
ok(d.querySelectorAll('[data-phs="name"]').length === 5, 'ustawienia: tabela faz');
chg('#ph-n-2', 'Wykonanie');
ok(E("find('project','j1').phase") === 'Wykonanie' && E("field('project','phase').options.some(o=>o[0]==='Wykonanie')"), 'zmiana nazwy fazy przenosi projekty');
chg('#ph-c-0', 'violet'); ok(E('settings.phases[0].color') === 'violet', 'zmiana koloru fazy');
click('[data-act="phase-move"][data-i="4"][data-d="-1"]'); ok(E('phaseNames()[3]') === 'Szkolenie', 'zmiana kolejności faz');
click('[data-act="phase-del"][data-i="0"]'); click('[data-act="phase-del"][data-i="0"]');
ok(!E("phaseNames().includes('Start')") && E("find('project','j4').phase") === 'Planowanie', 'usunięcie fazy przenosi projekty do sąsiedniej');
click('[data-act="toast-act"]'); ok(E('phaseNames()[0]') === 'Start' && E("find('project','j4').phase") === 'Start', 'cofnięcie usunięcia fazy');
d.querySelector('#pf-name').value = 'Analiza'; d.querySelector('#pf-pos').value = '1'; submit('#phaseForm');
ok(E('phaseNames()[1]') === 'Analiza', 'dodanie fazy na wybranej pozycji');

/* ---------- szansa → projekt ---------- */
E("openRecord('deal','d1')");
click('[data-act="rec-won"]');
ok(E("find('deal','d1').stage") === 'Wygrana' && /Rozpocznij projekt/.test(txt('#toast')), 'wygrana proponuje start projektu');
click('[data-act="toast-act"]');
ok(!!d.querySelector('#addForm[data-obj="project"] input[name="_deal"]') && d.querySelector('#n-name').value === 'Wyposażenie salonu', 'formularz projektu z danymi szansy');
submit('#addForm');
const pid = E("find('deal','d1').projectId");
ok(!!pid && E(`find('project','${pid}').dealId`) === 'd1' && E(`find('project','${pid}').company`) === 'c1' && E(`find('project','${pid}').contacts.join()`) === 'p1' && E(`find('project','${pid}').value`) === 54000, 'projekt z szansy: firma, kontakty, budżet, powiązanie');
ok(E('state.page') === 'record' && E('state.rec.obj') === 'project' && /z szansy/i.test(txt('.rh-title .eyebrow')), 'otwiera kartę nowego projektu');
ok(E(`db.activity.some(a=>a.obj==='deal'&&a.rid==='d1'&&/Rozpoczęto wdrożenie/.test(a.text))`), 'historia szansy zapisuje start projektu');
E("openRecord('deal','d1')");
ok(/Otwórz projekt/.test(txt('.banner.ok')) && !d.querySelector('.rh-acts [data-act="start-project"]'), 'wygrana szansa linkuje do projektu');

/* ---------- karta projektu ---------- */
E("openRecord('project','j1')");
ok(d.querySelectorAll('.stagebar .sb').length === E('settings.phases.length') + 1 && !!d.querySelector('#rec-tasks'), 'karta: pasek faz i zadania projektu');
ok(/Postęp zadań\s*20%/.test(txt('.rh-kpis')), 'KPI postępu zadań');
click('[data-act="proj-status"][data-v="Wstrzymany"]');
ok(E("find('project','j1').status") === 'Wstrzymany' && /wstrzymany/i.test(txt('.banner')), 'wstrzymanie projektu');
click('.banner [data-act="proj-status"]'); ok(E("find('project','j1').status") === 'Aktywny', 'wznowienie projektu');
click('#rec-head [data-act="rec-stage"][data-v="Odbiór"]'); ok(E("find('project','j1').phase") === 'Odbiór', 'zmiana fazy z paska');
chg('#e-health', 'Zagrożony'); ok(E("find('project','j1').health") === 'Zagrożony' && /Budżet godzin pali się/.test(txt('.banner')) && /Zagrożony/.test(txt('.rh-meta')), 'kondycja i ostrzeżenie o budżecie godzin');
const keep = E("dropTasks('project','j1').map(t => t.id)"); E("find('project','j1').nextStep='Odbiór z klientem'; stepsToTasks(); render()");
click('#rec-tasks .trow:not(.done) [data-act="task-done"]');
ok(!!d.querySelector('[data-act="fu-close"][data-v="pdone"]'), 'zamknięcie ostatniego zadania oferuje zakończenie projektu');
ok(/Umówić odbiór/.test(txt('.sugg') || ''), 'podpowiedź zadania z ustawień fazy');
click('[data-act="fu-close"][data-v="pdone"]');
ok(E("find('project','j1').status") === 'Zakończony' && /zakończon/i.test(txt('.banner.ok')) && !!d.querySelector('.banner [data-act="start-sub"]'), 'zakończenie wdrożenia z okna „Co dalej?” proponuje abonament');
click('.banner [data-act="proj-status"]'); E('closeModal()'); E(`undropTasks(db.task.filter(t => ${JSON.stringify(keep)}.includes(t.id)))`);

/* ---------- lista projektów ---------- */
click('[data-act="go"][data-page="list"][data-obj="project"]');
ok(txt('h1').startsWith('Projekty') && d.querySelectorAll('#rows tbody tr').length === E('db.project.filter(isOpenProject).length'), 'lista aktywnych projektów');
ok(!!d.querySelector('#rows .pprog') && /MRR z abonamentów/.test(txt('.dir-stats')), 'kolumna postępu i statystyki z MRR');
click('[data-act="lfilter"][data-v="done"]'); ok(d.querySelectorAll('#rows tbody tr').length === 2, 'filtr zakończonych');
click('[data-act="lfilter"][data-v="sub"]'); ok(d.querySelectorAll('#rows tbody tr').length === 4, 'filtr abonamentów');

/* ---------- usuwanie projektu z zadaniami ---------- */
const tN = E('db.task.length'), tJ = E("tasksOf('project','j1').length");
E("deleteRecord('project','j1')");
ok(!E("find('project','j1')") && E('db.task.length') === tN - tJ && tJ >= 4 && !E("db.task.some(t => t.obj === 'project' && t.rid === 'j1')") && E("find('deal','d6').projectId") === '', 'usunięcie projektu usuwa jego zadania i link w szansie');
click('[data-act="toast-act"]');
ok(!!E("find('project','j1')") && E('db.task.length') === tN && E("find('deal','d6').projectId") === 'j1', 'cofnięcie przywraca projekt, zadania i link');

/* ---------- szybkie dodawanie ---------- */
const P = s => E(`parseQuick(${JSON.stringify(s)})`);
let q = P('Zadzwonić do Jana jutro 10:00 p1 #Meble');
ok(q.title === 'Zadzwonić do Jana' && q.due === E('addDays(1)') && q.time === '10:00' && q.priority === 1 && q.type === 'call' && q.obj === 'project' && q.rid === pid, 'parser: termin, godzina, priorytet, typ i rekord #Meble (otwarty projekt firmy)');
q = P('przegląd lejka co tydzień w piątek');
ok(q.recur === 'weekly' && E(`new Date('${q.due}T12:00:00').getDay()`) === 5 && q.title === 'Przegląd lejka', 'parser: powtarzanie i dzień tygodnia');
q = P('Wysłać fakturę za 3 dni #Szprycha');
ok(q.due === E('addDays(3)') && q.type === 'email' && q.obj === 'project' && q.rid === 'j1', 'parser: „za 3 dni”, email, projekt po nazwie firmy');
q = P('Spotkanie 15.12 o 9');
ok(/-12-15$/.test(q.due) && q.time === '09:00' && q.type === 'meeting' && q.title === 'Spotkanie', 'parser: data 15.12 i „o 9”');
q = P('Coś #nieistnieje');
ok(q.hits.some(h => h[0] === 'miss') && !q.obj, 'parser: nieznany rekord');

click('[data-act="go"][data-page="tasks"]');
ok(txt('h1').startsWith('Zadania') && d.querySelectorAll('.trow').length === E("taskList('today').length"), 'strona Zadania: widok Na dziś');
inp('#tq-main', 'Sprawdzić umowę jutro p2 #Lingua');
ok(/jutro/i.test(txt('#taskQuick .tq-prev')) && /Lead: Szkoła Językowa Lingua/.test(txt('#taskQuick .tq-prev')), 'podgląd rozpoznanych pól');
submit('#taskQuick');
const nt = E('db.task[db.task.length-1]');
ok(nt.title === 'Sprawdzić umowę' && nt.priority === 2 && nt.obj === 'lead' && nt.rid === 'l6' && nt.due === E('addDays(1)'), 'szybkie dodanie zapisuje zadanie');
inp('#tq-main', 'Bez daty i rekordu'); submit('#taskQuick');
ok(E('db.task[db.task.length-1].due') === E('today'), 'domyślny termin: dziś');

/* ---------- widoki i filtry ---------- */
const cnt = v => E(`taskList('${v}').length`);
ok(cnt('late') === E("allTasks().filter(t=>!t.done&&t.due&&t.due<today).length") && cnt('late') > 0, 'widok Po terminie');
ok(cnt('open') === E('allTasks().filter(t=>!t.done).length'), 'widok Wszystkie otwarte');
click('[data-act="tview"][data-v="open"]'); click('[data-act="ttype"][data-v="call"]');
ok([...d.querySelectorAll('.trow')].every(r => /Telefon/.test(r.textContent)) && d.querySelectorAll('.trow').length > 0, 'filtr typu: telefony');
click('[data-act="ttype"][data-v=""]');
ok(!d.querySelector('[data-role="tsrc"]') && E('taskList("open").every(t => t.renewal || db.task.includes(t))'), 'jedno źródło zadań, bez osobnych następnych kroków');
ok(d.querySelectorAll('.tgroup').length >= 3 && txt('.tgroup') .startsWith('Po terminie'), 'grupy według terminu');

/* ---------- zamykanie zadań ---------- */
click('[data-act="task-done"][data-id="t2"]');
ok(E("db.task.find(t=>t.id==='t2').done") && E("db.activity.some(a=>a.obj==='project'&&a.rid==='j1'&&a.type==='task'&&a.text==='Wysłać harmonogram wdrożenia')"), 'zamknięcie zadania zapisuje historię rekordu');
ok(/Wynik i follow-up/.test(txt('#toast')) && !d.querySelector('#fuForm'), 'rekord ma inne zadania: bez okna follow-up, przycisk w powiadomieniu');
click('[data-act="toast-act2"]'); ok(!E("db.task.find(t=>t.id==='t2').done") && !E("db.activity.some(a=>a.type==='task'&&a.text==='Wysłać harmonogram wdrożenia')"), 'cofnięcie zamknięcia');
const t8due = E("db.task.find(t=>t.id==='t8').due");
click('[data-act="task-done"][data-id="t8"]');
ok(E("db.task.some(t=>t.id!=='t8'&&t.title===db.task.find(x=>x.id==='t8').title&&!t.done&&t.recur==='weekly')") && E(`db.task.filter(t=>t.recur==='weekly'&&!t.done)[0].due`) === E(`nextDue('${t8due}','weekly')`), 'zadanie cykliczne tworzy kolejne');
const d3 = E("tasksOf('deal','d3').filter(t => !t.done).map(t => t.id)"); E(`${JSON.stringify(d3.slice(1))}.forEach(i => { taskById(i).done = true; }); render()`);
click(`[data-act="task-done"][data-id="${d3[0]}"]`);
ok(!!d.querySelector('#fuForm') && E(`taskById('${d3[0]}').done`), 'ostatnie zadanie szansy otwiera „Co dalej?”');
d.querySelector('#fu-title').value = 'Wysłać umowę'; submit('#fuForm');
ok(E("planOf('deal', find('deal','d3')).title") === 'Wysłać umowę', 'kolejne zadanie z okna „Co dalej?”');

/* ---------- formularz zadania ---------- */
click('[data-act="add"][data-obj="task"]');
ok(!!d.querySelector('#taskForm') && d.querySelectorAll('.ttile').length === 4 && d.querySelectorAll('#dl-recs option').length > 20, 'formularz: kafle typu i wyszukiwanie rekordu');
ok(d.querySelector('#taskForm [data-act="close-modal"]') && d.querySelector('#taskForm [data-act="close-modal"]').getAttribute('aria-label') === 'Zamknij', 'okno zadania ma przycisk Zamknij');
click('#taskForm [data-act="close-modal"]');
ok(!d.querySelector('#taskForm'), 'Zamknij zamyka okno zadania');
click('[data-act="add"][data-obj="task"]');
inp('#tk-recq', E("recKey('deal', find('deal','d4'))"));
ok(d.querySelector('#tk-rec').value === 'deal:d4' && d.querySelector('#tk-title').value === 'Telefon: Marta Lis', 'wybór rekordu ustawia powiązanie i tytuł z kontaktem');
d.querySelector('[name="type"][value="meeting"]').checked = true; chg('[name="type"][value="meeting"]', 'meeting');
ok(d.querySelector('#tk-title').value === 'Spotkanie: Marta Lis' && !d.querySelector('.tk-dur').hidden, 'zmiana typu zmienia tytuł i pokazuje czas trwania');
d.querySelector('#tk-title').value = 'Przygotować prezentację'; inp('#tk-title', 'Przygotować prezentację');
click('[data-act="tk-prio"]'); click('[data-act="tk-prio"]'); click('[data-act="tk-prio"]');
ok(d.querySelector('[name="priority"]').value === '1' && d.querySelector('.tkx-prio').textContent.includes('Pilny'), 'priorytet zmieniany kliknięciem');
d.querySelector('#tk-time').value = '14:00'; ok(d.querySelector('#tk-time').value === '14:00', 'godzina');
submit('#taskForm');
const ft = E("db.task.find(t=>t.title==='Przygotować prezentację')");
ok(ft && ft.obj === 'deal' && ft.rid === 'd4' && ft.priority === 1 && ft.type === 'meeting' && ft.time === '14:00', 'zapis nowego zadania z formularza');
click(`.trow[data-id="${ft.id}"]`); ok(d.querySelector('#tk-title').value === 'Przygotować prezentację', 'klik w wiersz otwiera edycję');
d.querySelector('#tk-title').value = 'Prezentacja dla wspólników'; submit('#taskForm');
ok(E(`db.task.find(t=>t.id==='${ft.id}').title`) === 'Prezentacja dla wspólników', 'edycja zadania');
click(`.trow[data-id="${ft.id}"]`); click('[data-act="task-del"]');
ok(!E(`db.task.some(t=>t.id==='${ft.id}')`), 'usunięcie zadania'); click('[data-act="toast-act"]'); ok(E(`db.task.some(t=>t.id==='${ft.id}')`), 'cofnięcie usunięcia zadania');
d.querySelector('[data-act="add"][data-obj="task"]').click && click('[data-act="add"][data-obj="task"]'); d.querySelector('#tk-title').value = ''; submit('#taskForm');
ok(/kilku słowach/.test(txt('#tkErr')), 'walidacja pustego zadania'); E('closeModal()');
click('[data-act="add"][data-obj="task"]');
click('.tkx-chip[data-d="' + E('addDays(1)') + '"]');
ok(d.querySelector('#tk-due').value === E('addDays(1)') && d.querySelector('.tkx-chip.on').textContent === 'Jutro', 'szybki termin podświetla wybrany dzień');
d.querySelector('#tk-title').value = 'Pierwsze z serii'; d.querySelector('[name="more"]').checked = true; submit('#taskForm');
ok(!!d.querySelector('#taskForm') && d.querySelector('#tk-title').value !== 'Pierwsze z serii' && d.querySelector('[name="more"]').checked, 'Dodaj kolejne otwiera puste okno');
E('tkMore = false'); E('closeModal()');

/* ---------- kolejka ---------- */
click('[data-act="tview"][data-v="open"]');
const openN = E("taskList('open').length");
click('[data-act="q-start"]');
ok(!!E('state.queue') && E('state.queue.ids.length') === openN && /Zadanie 1 z/.test(txt('.q-top h1, .qbar .qb-ttl')), 'start kolejki z bieżącego widoku');
click('[data-act="q-skip"]'); ok(E('state.queue.i') === 1 && E('state.queue.skipped') === 1, 'pominięcie zadania');
const cur = E('queueCur()');
click('[data-act="q-move"][data-d="3"]');
ok(E(`db.task.find(t=>t.id==='${cur.id}').due`) === E('addDays(3)') && E('state.queue.moved') === 1, 'przełożenie zadania');
const d2 = E("tasksOf('deal','d2').find(t => !t.done).id");
E("state.queue.ids=['" + d2 + "','t1','t9']; state.queue.i=0; queueShow(); render()");
click('[data-act="q-done"]');
ok(!!d.querySelector('#fuForm') && E('state.queue.waitStep'), 'ostatnie zadanie rekordu w kolejce: okno „Co dalej?”');
d.querySelector('#fu-title').value = 'Zadzwonić po decyzję'; submit('#fuForm');
ok(E('state.queue.i') === 1 && E('queueCur().id') === 't1', 'po zapisaniu zadania kolejka idzie dalej');
ok(E("state.page") === 'record' && E("state.rec.id") === E("db.task.find(t=>t.id==='t1').rid") && /Bartek Sowa/.test(txt('#main')) && !!d.querySelector('#main a[href^="tel:"]'), 'kolejka otwiera kartę rekordu z kontaktem i telefonem');
click('[data-act="q-done"]'); ok(E("db.task.find(t=>t.id==='t1').done") && E('queueCur().id') === 't9', 'zrobione i dalej');
click('[data-act="q-done"]');
ok(!!d.querySelector('#fuForm') && E('state.queue.waitStep'), 'kolejka: rekord bez planu otwiera follow-up');
click('[data-act="fu-skip"]');
ok(!!d.querySelector('.q-end') && /3\s*zrobione/.test(txt('.q-sum')), 'podsumowanie kolejki');
click('[data-act="q-exit"]'); ok(!E('state.queue') && !d.querySelector('.q-top, .qbar') && E('state.page') === 'tasks', 'wyjście z kolejki');

/* ---------- integracje ---------- */
click('[data-act="go"][data-page="overview"]');
ok(d.querySelectorAll('.task [data-act="task-done"]').length > 0, 'Pulpit: zadania w „Na dziś”');
const pt = d.querySelector('.task [data-act="task-done"]'); const ptId = pt.dataset.id; click(pt);
ok(E(`db.task.find(t=>t.id==='${ptId}').done`), 'Pulpit: zamknięcie zadania');
E("openRecord('deal','d3')");
ok(/Wysłać umowę/.test(txt('#rec-tasks')) && !!d.querySelector('#rec-tasks [data-act="task-done"]'), 'karta szansy: sekcja zadań z odhaczaniem');
inp('#rec-tasks [data-role="tquick"]', 'Wysłać próbne wydruki w piątek'); submit('#rec-tasks .task-quick');
ok(E("db.task.some(t=>t.title==='Wysłać próbne wydruki'&&t.obj==='deal'&&t.rid==='d3')"), 'zadanie dodane z karty jest powiązane z rekordem');
E("openRecord('company','c6')");
ok(/Projekty\s*1/.test(txt('.drawer')) && /Zadania/.test(txt('.drawer')), 'panel firmy: projekty i zadania');
click('[data-act="close-drawer"]');
E("openCmd('harmonogram')");
ok(!!d.querySelector('#cmdres [data-act="task-open"]'), 'wyszukiwarka znajduje zadania'); E('closeModal()');
E("openCmd('Wdrożenie sklepu')");
ok(!!d.querySelector('#cmdres [data-obj="project"]'), 'wyszukiwarka znajduje projekty'); E('closeModal()');

/* ---------- zapis i migracja ---------- */
E('save()');
const saved = JSON.parse(w.localStorage.getItem('hermes-crm-v3'));
ok(saved.db.project.length === E('db.project.length') && saved.db.task.length === E('db.task.length') && saved.settings.phases.length === E('settings.phases.length'), 'zapis lokalny obejmuje projekty, zadania i fazy');
ok(!/[—–]/.test(d.body.textContent), 'bez myślników w interfejsie');
done(errs);

/* stara kopia bez projektów i zadań */
w = boot(win => win.localStorage.setItem('hermes-crm-v3', JSON.stringify({ app: 'hermes-crm', v: 3, db: { company: [{ id: 'c1', name: 'Stara Firma' }], contact: [], lead: [], deal: [{ id: 'd1', name: 'Stara szansa', stage: 'Wygrana', value: 1000, contacts: [] }], activity: [] }, settings: { target: 50000 } })));
({ d, errs, click, txt, E } = kit(w));
ok(E('db.project.length') === 0 && E('db.task.length') === 0 && E('settings.phases.length') === 4, 'stara kopia: puste projekty i zadania, domyślne fazy');
click('[data-act="go"][data-page="tasks"]'); ok(!!d.querySelector('.empty'), 'pusta lista zadań bez błędów');
click('[data-act="go"][data-page="pipeline"]'); click('[data-act="pview"][data-v="project"]'); ok(d.querySelectorAll('.proj-card').length === 0 && d.querySelectorAll('.kcol[data-phase]').length === 4, 'pusta tablica projektów');
E("openRecord('deal','d1')"); ok(!!d.querySelector('[data-act="start-project"]'), 'stara wygrana szansa: „Rozpocznij projekt”');
done(errs);
