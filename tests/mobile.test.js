// Wersja mobilna (0.19): nagłówek, karty zamiast tabel, menu Dodaj, zmiana etapu przytrzymaniem, gest na zadaniach
const { boot, kit, ok, wait, done } = require('./helpers');
const w = boot(win => { win.matchMedia = q => ({ matches: /max-width:\s*600px/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); });
const { d, errs, click, E } = kit(w);

(async () => {
  click('[data-act="demo-quick"]');
  ok(E('isPhone()') === true, 'tryb telefonu rozpoznany');
  const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('');
  ok(!/(?:^|[}\s,])(?:html|body)\s*\{[^}]*overscroll-behavior(?:-y)?\s*:\s*none/.test(css), 'strona nie blokuje przewijania palcem (overscroll-behavior na body)');
  ok(!!d.querySelector('#topbar .m-head .m-brand'), 'nagłówek z logo na pulpicie');

  E("state.page = 'list'; state.obj = 'lead'; render()");
  ok(!!d.querySelector('#rows .mcards .mcard') && !d.querySelector('#rows table'), 'lista leadów jako karty, bez tabeli');
  ok(d.querySelectorAll('#rows .mcard').length === E("db.lead.filter(isOpenLead).length"), 'tyle kart, ile otwartych leadów');
  ok(d.querySelector('#topbar .m-title').textContent === 'Leady', 'tytuł strony w nagłówku');

  const id = E("db.deal.find(isOpen).id");
  E(`openRecord('deal', '${id}')`);
  ok(!!d.querySelector('#topbar .m-back[data-act="rec-back"]'), 'na karcie rekordu przycisk powrotu');
  ok(d.querySelector('#main').classList.contains('m-in-push'), 'przejście do karty z animacją');
  click('#topbar .m-back');
  ok(E('state.page') === 'list', 'powrót do listy');

  E("state.page = 'pipeline'; render()");
  const cols = d.querySelectorAll('.kanban .kcol').length;
  ok(d.querySelectorAll('.k-jump button').length === cols, 'skróty do wszystkich etapów lejka');

  click('#mnav .mfab');
  ok(!!d.querySelector('.m-addsheet') && d.querySelectorAll('.m-addsheet [data-act="add"]').length === 6, 'plus otwiera wybór: lead, szansa, firma, kontakt, projekt, zadanie');
  ok(d.documentElement.classList.contains('m-add-open'), 'plus obraca się w krzyżyk');
  click('.m-addsheet [data-act="add"][data-obj="deal"]');
  ok(!!d.querySelector('#modalLayer form'), 'wybór otwiera formularz');
  E('closeModal()');

  E(`mStageSheet('deal', '${id}')`);
  const next = E(`openStages().find(s => s !== find('deal', '${id}').stage)`);
  ok(!!d.querySelector(`.m-stagesheet [data-act="m-stage"][data-v="${next}"]`), 'arkusz zmiany etapu');
  click(`.m-stagesheet [data-act="m-stage"][data-v="${next}"]`);
  ok(E(`find('deal', '${id}').stage`) === next, 'etap zmieniony z arkusza');
  E('closeModal()');

  E("state.page = 'overview'; render()");
  const task = d.querySelector('.tasks .task .task-check[data-act="task-done"]').closest('.task');
  const body = task.querySelector('.task-body');
  const T = (type, x) => { const t = { identifier: 1, target: body, clientX: x, clientY: 10 }; const e = new w.Event(type, { bubbles: true, cancelable: true }); e.touches = type === 'touchend' ? [] : [t]; e.changedTouches = [t]; body.dispatchEvent(e); };
  T('touchstart', 20); for (let i = 1; i <= 8; i++) T('touchmove', 20 + i * 20); T('touchend', 180);
  await wait(700);
  ok(E(`taskById('${task.querySelector('.task-check').dataset.id}').done`), 'przesunięcie zadania w prawo oznacza je jako zrobione');
  done(errs);
})();
