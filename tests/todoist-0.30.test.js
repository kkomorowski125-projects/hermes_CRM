// 0.30: zadania wzorem Todoist. Parser (pory dnia, przyszły tydzień, dni robocze, co poniedziałek, bez terminu),
// wyłączanie rozpoznania kliknięciem, kolory terminów, „Przełóż wszystkie”, klawisz Q, przeciąganie na dzień tygodnia
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, txt, E, key, inp } = kit(w);
click('[data-act="demo-quick"]');

const P = (s, o = '{ defaultToday: true }') => E(`parseQuick(${JSON.stringify(s)}, ${o})`);
let q = P('Zadzwonić do Jana jutro rano');
ok(q.due === E('addDays(1)') && q.time === '09:00' && q.title === 'Zadzwonić do Jana', 'jutro rano = 9:00');
q = P('Podsumowanie wieczorem');
ok(q.time === '19:00' && q.due === E('today'), 'wieczorem = 19:00');
q = P('Oferta w przyszłym tygodniu');
ok(q.due === E('nextMonday()') && q.title === 'Oferta', 'w przyszłym tygodniu = poniedziałek');
q = P('Raport w dni robocze');
ok(q.recur === 'workdays' && q.title === 'Raport' && ![0, 6].includes(new Date(q.due + 'T12:00:00').getDay()), 'w dni robocze');
q = P('Status co poniedziałek');
ok(q.recur === 'weekly' && new Date(q.due + 'T12:00:00').getDay() === 1 && q.title === 'Status', 'co poniedziałek ustawia termin');
q = P('Przegląd co 2 tygodnie');
ok(q.recur === 'biweekly', 'co 2 tygodnie');
q = P('Kiedyś przeczytać raport bez terminu');
ok(q.due === '' && q.title === 'Kiedyś przeczytać raport', 'bez terminu wyłącza domyślne dziś');
q = P('Wysłać raport jutro', "{ defaultToday: true, ignore: ['jutro'] }");
ok(q.title === 'Wysłać raport jutro' && q.due === E('today'), 'zignorowany fragment zostaje w treści');
ok(E("nextDue('2026-12-18', 'workdays')") > E('today') && ![0, 6].includes(new Date(E("nextDue(today, 'workdays')") + 'T12:00:00').getDay()), 'nextDue dla dni roboczych pomija weekend');

const wdName = E("['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'][new Date(today + 'T12:00:00').getDay()]");
q = P('Telefon w ' + wdName);
ok(q.due === E('addDays(7)'), 'nazwa dzisiejszego dnia oznacza ten dzień za tydzień');
/* klik w rozpoznany element zamienia go w tekst */
click('[data-act="go"][data-page="tasks"]');
inp('#tq-main', 'Wysłać ofertę jutro p1');
ok(d.querySelectorAll('#taskQuick [data-act="tq-ignore"]').length >= 2, 'rozpoznane elementy są klikalne');
click('#taskQuick [data-act="tq-ignore"][data-raw="jutro"]');
ok(!/Jutro/.test(txt('#taskQuick .tq-prev')) && /Pilny/.test(txt('#taskQuick .tq-prev')), 'po kliknięciu termin znika z podglądu');
submit('#taskQuick');
const t1 = E("db.task.find(t => t.title === 'Wysłać ofertę jutro')");
ok(t1 && t1.priority === 1 && t1.due === E('today'), 'zadanie zapisane z „jutro” w treści');

/* kolory terminów */
E(`db.task.push({ id: 'tw', title: 'Za cztery dni', type: 'todo', priority: 4, due: addDays(4), time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today })`);
E(`db.task.push({ id: 'tl1', title: 'Zaległe A', type: 'todo', priority: 4, due: addDays(-3), time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today })`);
E(`db.task.push({ id: 'tl2', title: 'Zaległe B', type: 'todo', priority: 4, due: addDays(-1), time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today })`);
click('[data-act="tview"][data-v="open"]');
ok(!!d.querySelector('.trow[data-id="tw"] .due-week') && !!d.querySelector('.trow[data-id="tl1"] .due-late'), 'kolor terminu: tydzień i po terminie');
ok(/^[A-ZŚŁ]/.test(txt('.trow[data-id="tw"] .tdue')), 'termin w tym tygodniu jako nazwa dnia');
ok(/Dziś/.test(txt('.trow[data-id="tl1"] .tsnooze')), 'zaległe można przełożyć na dziś jednym kliknięciem');

/* Przełóż wszystkie */
ok(!!d.querySelector('[data-act="task-move-late"]'), 'sekcja Po terminie ma „Przełóż wszystkie”');
click('[data-act="task-move-late"][data-d="0"]');
ok(E("taskById('tl1').due") === E('today') && E("taskById('tl2').due") === E('today'), 'wszystkie zaległe przełożone na dziś');
ok(!E('allTasks().some(t => !t.done && t.due && t.due < today)'), 'brak zaległych po przełożeniu');
click('#toast button');
ok(E("taskById('tl1').due") === E('addDays(-3)'), 'Cofnij przywraca terminy');

/* przeciągnięcie na dzień tygodnia */
E("moveTasks([taskById('tl2')], addDays(2))");
ok(E("taskById('tl2').due") === E('addDays(2)'), 'przeniesienie zadania na wybrany dzień');
ok(!!d.querySelector('.trow[data-id="tw"][draggable="true"]'), 'otwarte zadanie da się przeciągnąć');

/* Q z dowolnego miejsca */
click('[data-act="go"][data-page="overview"]');
key(d.body, 'q');
ok(!!d.querySelector('#qaForm #qa-in'), 'Q otwiera szybkie dodawanie');
inp('#qa-in', 'Telefon do Anny pojutrze o 10');
submit('#qaForm');
const t2 = E("db.task.find(t => t.title === 'Telefon do Anny')");
ok(t2 && t2.due === E('addDays(2)') && t2.time === '10:00' && t2.type === 'call' && !d.querySelector('#qaForm'), 'zadanie z okna Q zapisane, okno zamknięte');
const deal = E('db.deal.find(isOpen).id');
E(`openRecord('deal', '${deal}')`);
key(d.body, 'q');
ok(d.querySelector('#qaForm').dataset.id === deal, 'Q na karcie szansy dodaje zadanie do niej');
E('closeModal()');

/* 0.30.1: przegląd CTO i UX */
// wyróżnienie rozpoznanych fragmentów w samym polu
click('[data-act="go"][data-page="tasks"]');
inp('#tq-main', 'Oferta jutro p1');
const marks = [...d.querySelectorAll('#taskQuick .tq-hl mark')].map(m => m.className + ':' + m.textContent);
ok(marks.includes('due:jutro') && marks.includes('prio:p1'), 'pole wyróżnia rozpoznane fragmenty');
ok(d.querySelector('#taskQuick .tq-hl').textContent.trim() === 'Oferta jutro p1', 'warstwa wyróżnień ma ten sam tekst co pole');
inp('#tq-main', '');
ok(!d.querySelector('#taskQuick .tq-hl mark'), 'puste pole czyści wyróżnienia');
// termin w linii pod tytułem
ok(!!d.querySelector('.trow .tdue-m [class^="due-"]'), 'termin w linii pod tytułem');
// Home: wszystkie zaległe na dziś
E(`db.task.push({ id: 'th1', title: 'Zaległe na Home', type: 'todo', priority: 4, due: addDays(-2), time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today })`);
click('[data-act="go"][data-page="overview"]');
ok(!!d.querySelector('[data-act="home-move-late"]'), 'Home: przycisk przy zaległych');
click('[data-act="home-move-late"]');
ok(E("taskById('th1').due") === E('today') && !E("todayItems().some(i => i.late && i.kind !== 'nostep')"), 'Home: wszystkie zaległe przełożone na dziś');
// Q nie przejmuje klawisza w trakcie sesji dzwonienia
E("state.page = 'dialer'; DIAL.s = DIAL.s || {}");
key(d.body, 'q');
ok(!d.querySelector('#qaForm'), 'Q nie otwiera okna w trakcie dzwonienia');
done(errs);
