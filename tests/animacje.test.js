// Wersja 0.15: animacje (odhaczenie zadania, kolejka, wygrana, cel dnia), przełącznik świętowania,
// ograniczony ruch, fokus w oknach dialogowych, nazwa „Tablice” w menu
// Wersja 0.16: strefy Wygrana/Przegrana przy przeciąganiu, rosnący postęp celu, „+1”, potwierdzenie kroku
const { boot, kit, ok, wait, done } = require('./helpers');
const mm = reduce => w => { w.matchMedia = q => ({ matches: reduce && /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };

(async () => {
  /* 1. przeglądarka z animacjami */
  let w = boot(mm(false));
  let { d, errs, click, key, txt, E } = kit(w);
  click('[data-act="demo-quick"]');
  ok(/Szanse/.test(txt('.sidebar')) && /Leady/.test(txt('.sidebar')) && !/Tablice|\bLejek\b/.test(txt('.sidebar')), 'menu 0.22: Leady i Szanse w sekcji CRM, bez „Tablic”');

  click('[data-act="go"][data-page="tasks"]');
  click('[data-act="tview"][data-v="open"]');
  const btn = d.querySelector('.trow:not(.done) .tcheck:not([data-id^="r:"])'), id = btn.dataset.id;
  click(btn);
  ok(!!d.querySelector('.trow.completing') && E(`taskById('${id}').done`) === false, 'odhaczenie: najpierw animacja, zadanie jeszcze otwarte');
  click(btn);
  await wait(480);
  ok(E(`taskById('${id}').done`) === true, 'po animacji zadanie zamknięte (podwójny klik nie przywraca)');
  E('closeModal()');

  /* wygrana szansa: konfetti i zielone powiadomienie */
  E("state.page='pipeline'; state.pView='deal'; render()");
  E("setStage(find('deal','d3'),'Wygrana')");
  ok(d.querySelectorAll('#fx .fx-burst i').length >= 20 && d.querySelectorAll('#fx .fx-burst i').length <= 26 && d.querySelector('#toast').classList.contains('win'), 'wygrana: subtelne świętowanie (ok. 24 elementy) i zielone powiadomienie');
  ok(/% celu na|Cel na .* osiągnięty/.test(txt('#toast')), 'wygrana: powiadomienie pokazuje postęp celu miesiąca');
  ok(d.querySelector('.kmini[data-id="d3"]').classList.contains('landed'), 'wygrana: karta podświetlona w kolumnie Wygrana');
  await wait(2000); /* wygrana, która domyka cel miesiąca, dokłada drugą porcję po 380 ms, a każda znika po 1400 ms */
  ok(!d.querySelector('#fx .fx-burst'), 'cząsteczki usuwane po animacji');

  /* 0.16: przeciąganie szansy pokazuje strefy Wygrana / Przegrana */
  E("state.page='pipeline'; state.pView='deal'; render()");
  const dt = id => ({ setData() {}, getData: () => 'deal:' + id, effectAllowed: '', files: [] });
  const fire = (el, type, id) => { const ev = new w.Event(type, { bubbles: true, cancelable: true }); ev.dataTransfer = dt(id); el.dispatchEvent(ev); return ev; };
  const openId = E("db.deal.find(x => isOpen(x) && x.id !== 'd3').id");
  fire(d.querySelector(`.deal-card[data-id="${openId}"]`), 'dragstart', openId);
  ok(d.querySelector('#dock.show .dz.won') && d.querySelector('#dock.show .dz.lost'), 'przeciąganie: pojawiają się strefy Wygrana i Przegrana');
  const over = fire(d.querySelector('#dock .dz.won'), 'dragover', openId);
  ok(over.defaultPrevented && d.querySelector('#dock .dz.won').classList.contains('over'), 'strefa Wygrana przyjmuje kartę i podświetla się');
  E('settings.targetSet = true; renderSide()');
  const att0 = E('pct(sum(wonIn(db.deal)), settings.target) || 0');
  fire(d.querySelector('#dock .dz.won'), 'drop', openId);
  fire(d.body, 'dragend', openId);
  ok(E(`find('deal','${openId}').stage`) === 'Wygrana' && !d.querySelector('#dock.show'), 'upuszczenie na Wygrana zamyka szansę, strefy chowają się');
  const att1 = E('pct(sum(wonIn(db.deal)), settings.target) || 0');
  ok(att1 > att0 && d.querySelector('.side-bottom .target > b').textContent === att0 + '%', 'cel miesiąca: procent rośnie od starej wartości');
  await wait(800);
  ok(d.querySelector('.side-bottom .target > b').textContent === att1 + '%', 'cel miesiąca: po animacji pokazuje nową wartość');
  E('closeModal()');
  E("state.page='pipeline'; render()");
  const lostId = E("db.deal.find(x => isOpen(x)).id");
  fire(d.querySelector(`.deal-card[data-id="${lostId}"]`), 'dragstart', lostId);
  fire(d.querySelector('#dock .dz.lost'), 'drop', lostId);
  ok(E(`find('deal','${lostId}').stage`) === 'Przegrana' && !!d.querySelector('#lostForm'), 'upuszczenie na Przegrana pyta o powód');
  E('closeModal()');
  E("state.page='pipeline'; state.showLost = false; render()");
  const wonCard = d.querySelector('.deal-card.won');
  if (wonCard) { fire(wonCard, 'dragstart', wonCard.dataset.id); ok(!d.querySelector('#dock.show'), 'zamknięta szansa: bez stref'); fire(d.body, 'dragend', ''); }

  /* 0.16: zapisane zadanie jest potwierdzone na karcie */
  const nsId = E("db.deal.find(x => isOpen(x)).id");
  E(`openPlan('deal','${nsId}','Co dalej?')`);
  d.querySelector('#pl-text').value = 'Zadzwonić po decyzję';
  E(`dropTasks('deal','${nsId}')`); /* wcześniejsze zadania nie zasłaniają nowego */
  d.querySelector('#planForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok(d.querySelector(`.deal-card[data-id="${nsId}"] .next.fresh`), 'nowe zadanie: karta potwierdza zaplanowanie');
  await wait(2000); /* wygrana może też domknąć cel miesiąca: druga animacja startuje po 380 ms */

  /* przełącznik świętowania */
  E("state.page='settings'; state.settingsObj='general'; render()");
  const sw = d.querySelector('[data-act="celebrate-toggle"]');
  ok(sw && sw.getAttribute('role') === 'switch' && sw.getAttribute('aria-checked') === 'true', 'ustawienia: przełącznik świętowania (role=switch)');
  click(sw);
  ok(E('settings.celebrate') === false && d.querySelector('[data-act="celebrate-toggle"]').getAttribute('aria-checked') === 'false', 'wyłączenie świętowania');
  ok(JSON.parse(w.localStorage.getItem('hermes-crm-v3')).settings.celebrate === false, 'ustawienie zapisane');
  E("state.page='pipeline'; state.pView='deal'; render(); setStage(find('deal','d4'),'Wygrana')");
  ok(!d.querySelector('#fx .fx-burst'), 'bez świętowania: brak konfetti');
  ok(d.querySelector('.kmini[data-id="d4"]').classList.contains('landed'), 'bez świętowania mikroanimacje działają');
  E('settings.celebrate = true; closeModal()');

  /* 0.16: „+1” przy odhaczeniu zadania */
  E("state.page='tasks'; state.tView='open'; render()");
  const b3 = d.querySelector('.trow:not(.done) .tcheck:not([data-id^="r:"])');
  if (b3) { click(b3); ok(!!d.querySelector('#fx .fx-plus'), 'odhaczenie: „+1” unosi się nad zadaniem'); await wait(480); E('closeModal()'); }

  /* cel dnia */
  E('settings.taskGoal = 1; db.activity = db.activity.filter(a => !(a.type === "task" && a.at.slice(0,10) === today))');
  E("state.page='tasks'; render()");
  const open = E("allTasks().find(t => !t.done && !t.step && !t.renewal && !recOfTask(t))") ? E("allTasks().find(t => !t.done && !t.step && !t.renewal && !recOfTask(t)).id") : E("allTasks().find(t => !t.done && !t.step && !t.renewal).id");
  E(`completeTask(taskById('${open}'))`);
  await wait(60);
  ok(/Cel dnia osiągnięty|Czysta lista/.test(txt('#toast')) && !!d.querySelector('#fx .fx-burst'), 'cel dnia: komunikat i animacja');
  E('closeModal()');

  /* kolejka */
  E("state.page='tasks'; render()");
  E("db.task.push({ id: 'qa1', title: 'Bez rekordu A', type: 'todo', priority: 4, due: today, time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today }, { id: 'qa2', title: 'Bez rekordu B', type: 'todo', priority: 4, due: today, time: '', obj: '', rid: '', owner: me(), notes: '', recur: '', done: false, doneAt: '', created: today })");
  E("state.queue = { ids: ['qa1', 'qa2', db.task.find(t => !t.done && t.obj === 'deal').id], i: 0, done: 0, moved: 0, skipped: 0, waitStep: false, finished: false, view: 'Test' }; queueShow(); render()");
  const first = E('queueCur().id');
  click('[data-act="q-skip"]');
  ok(d.querySelector('.q-grid').classList.contains('q-leave') && E('queueCur().id') === first, 'kolejka: zadanie wyjeżdża, zanim przejdzie dalej');
  await wait(220);
  ok(E('queueCur().id') !== first && d.querySelector('.q-grid').classList.contains('q-enter'), 'kolejka: następne zadanie wjeżdża');
  click('[data-act="q-skip"]'); await wait(220);
  ok(E('state.page') === 'record' && d.querySelector('.rec-grid').classList.contains('q-enter'), 'kolejka: karta rekordu wjeżdża');
  key(d.body, 'Escape');

  /* fokus w oknach dialogowych */
  E("state.page='tasks'; render()");
  const opener = d.querySelector('#main [data-act="add"][data-obj="task"], #main [data-act="add"]');
  opener.focus(); click(opener);
  await wait(10);
  const m = d.querySelector('#modalLayer .modal');
  ok(m && m.contains(d.activeElement), 'okno dialogowe: fokus przenosi się do środka');
  ok(m && m.getAttribute('aria-labelledby') && d.getElementById(m.getAttribute('aria-labelledby')), 'okno dialogowe ma nazwę z nagłówka (aria-labelledby)');
  E('closeModal()');
  ok(d.activeElement === opener, 'po zamknięciu fokus wraca do przycisku');
  done(errs);

  /* 2. ograniczony ruch w systemie: wszystko natychmiast, bez konfetti */
  w = boot(mm(true));
  ({ d, errs, click, E } = kit(w));
  click('[data-act="demo-quick"]');
  click('[data-act="go"][data-page="tasks"]');
  click('[data-act="tview"][data-v="open"]');
  const b2 = d.querySelector('.trow:not(.done) .tcheck:not([data-id^="r:"])'), id2 = b2.dataset.id;
  click(b2);
  ok(E(`taskById('${id2}').done`) === true && !d.querySelector('.completing'), 'ograniczony ruch: zadanie zamyka się od razu');
  E("closeModal(); settings.targetSet = true; state.page='pipeline'; state.pView='deal'; render(); setStage(find('deal','d3'),'Wygrana')");
  ok(!d.querySelector('#fx .fx-burst') && !d.querySelector('.landed'), 'ograniczony ruch: bez animacji wygranej');
  ok(/%/.test(txt('.side-bottom .target > b')) && !d.querySelector('.fx-plus'), 'ograniczony ruch: liczby od razu w nowej wartości, bez „+1”');
  done(errs);
})();
