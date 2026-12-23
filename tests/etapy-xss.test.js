// H-02: nazwa etapu, fazy albo kolor z importu nie może uruchomić kodu ani wstawić znacznika
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');
E(`window.evil = n => '<img src=x data-p=' + n + '>"\\' & ' + n;
  const ren = (list, coll, prop, tag) => list.forEach((s, i) => { const old = s.name; s.name = evil(tag + i); s.color = 'red"><img src=x data-p=kolor>'; db[coll].forEach(r => { if (r[prop] === old) r[prop] = s.name; }); });
  ren(settings.stages, 'deal', 'stage', 'szansa'); ren(settings.leadStages, 'lead', 'status', 'lead'); ren(settings.phases, 'project', 'phase', 'faza');
  window.snap = JSON.parse(JSON.stringify({ v: 3, db, settings, labels: {}, custom: {} })); applyState(window.snap);`);
const hits = () => { const n = d.querySelectorAll('[data-p]').length; d.querySelectorAll('[data-p]').forEach(x => x.remove()); return n; };
const clean = (what, code) => { E(code); ok(hits() === 0, `${what}: nazwa etapu to zwykły tekst`); };
for (const [o, label] of [['lead', 'leady'], ['deal', 'szanse'], ['project', 'projekty']]) {
  clean(`lista, ${label}`, `state.page = 'list'; state.obj = '${o}'; settings.objView.${o} = 'list'; render()`);
  clean(`pipeline, ${label}`, `state.page = 'pipeline'; state.pView = '${o}'; settings.objView.${o} = 'board'; render()`);
}
for (const p of ['overview', 'tasks', 'calendar', 'analytics']) clean(`ekran ${p}`, `state.page = '${p}'; render()`);
for (const o of ['general', 'lead', 'deal', 'project', 'auto']) clean(`ustawienia ${o}`, `state.page = 'settings'; state.settingsObj = '${o}'; render()`);
const openCard = (o, id) => { const b = d.createElement('button'); b.dataset.act = 'open'; b.dataset.obj = o; b.dataset.id = id; d.body.appendChild(b); click(b); b.remove(); };
for (const [o, test] of [['lead', 'isOpenLead'], ['deal', 'isOpen'], ['project', 'isOpenProject']]) {
  openCard(o, E(`db.${o}.find(r => ${test}(r)${o === 'project' ? ' && !isSub(r)' : ''}).id`));
  ok(d.querySelectorAll('.stagebar .sb[data-v]').length > 1 && hits() === 0, `karta ${o}: pasek etapów pokazuje nazwę jako tekst`);
}

/* zmiana etapu działa dla nazwy z cudzysłowem i & */
const id = E('db.deal.find(isOpen).id'); openCard('deal', id);
const next = [...d.querySelectorAll('.stagebar .sb[data-v]')].find(b => !b.classList.contains('on'));
const want = next.dataset.v; click(next);
ok(E(`find('deal', '${id}').stage`) === want && /["&]/.test(want), 'zmiana etapu działa dla nazwy z cudzysłowem i &');

/* czyszczenie przy wczytaniu */
E(`window.snap.settings.stages[0].name = 'A'.repeat(80); window.snap.db.deal[0].stage = 'A'.repeat(80); window.snap.settings.stages.push({ name: '   ' }, null); applyState(window.snap)`);
ok(E("settings.stages[0].name === 'A'.repeat(60) && db.deal[0].stage === settings.stages[0].name"), 'długa nazwa skrócona do 60 znaków razem z rekordami');
ok(E('settings.stages.every(s => s.name.trim())'), 'puste nazwy etapów odpadają');
ok(E('[...settings.stages, ...settings.leadStages, ...settings.phases].every(s => !s.color || Object.hasOwn(TONE, s.color))'), 'kolor etapu tylko z palety');
done(errs);
