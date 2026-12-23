// Wersja 0.24: widoczny błąd zapisu, porcje wierszy, okruszki, Wygrana i Przegrana przy etapach, lżejszy pipeline, grupa Zaległe
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');

/* Home */
const groups = [...d.querySelectorAll('.task-group span')].map(x => x.textContent);
ok(groups[0] === 'Zaległe' && groups.includes('Na dziś'), 'Home: zaległe na górze, osobną grupą');
ok(!d.querySelector('.dash-grid small[style*="--late"]') && !!d.querySelector('.when-late'), 'Home: na czerwono tylko termin, nie cała linia');

/* pipeline */
click('[data-act="go-obj"][data-obj="deal"]');
ok(!!d.querySelector('#pOwnerPick') && !d.querySelector('[data-act="powner"]'), 'pipeline: jedno pole właściciela zamiast przycisków');
ok(!!d.querySelector('.rec-more [data-act="stage-edit"]') && !!d.querySelector('.rec-more [data-act="lost"]'), 'Edytuj etapy i przegrane w menu „⋯”');
ok(!!d.querySelector('.kanban-line') && !d.querySelector('.kanban-note'), 'alert lejka w jednej linii');
const sel = d.querySelector('#pOwnerPick'); sel.value = sel.options[1].value; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
ok(E('state.pOwner') === sel.options[1].value && d.querySelectorAll('.kcol:not(.kclosed) .deal-card').length === E(`db.deal.filter(x => isOpen(x) && x.owner === state.pOwner).length`), 'filtr właściciela działa');
E("state.pOwner = ''; render()");

/* rekord */
const id = E("db.deal.find(isOpen).id");
click(`.deal-card[data-id="${id}"]`);
const crumbs = [...d.querySelectorAll('.crumbs .crumb')].map(x => x.textContent.trim());
ok(crumbs.length === 1 && crumbs[0] === 'Szanse', 'okruszki bez powtórzenia: ' + crumbs.join(' / '));
ok(!!d.querySelector('.stagebar [data-act="rec-won"]') && !d.querySelector('.rh-top [data-act="rec-won"], .rec-acts [data-act="rec-won"]') && !/Zamknięcie/.test(d.querySelector('.stagebar').textContent), 'Wygrana i Przegrana na końcu paska etapów');
ok(!!d.querySelector('.rec-more [data-act="del"]') && !d.querySelector('.sq-btn[data-act="del"]'), 'usuwanie w menu „⋯”');

/* listy w porcjach */
E("(()=>{const b=db.contact[0];for(let i=0;i<250;i++)db.contact.push({...b,id:'cx'+i,name:'Osoba '+i});})()");
E("settings.objView.contact='list'"); click('[data-act="go-obj"][data-obj="contact"]');
ok(d.querySelectorAll('#rows tbody tr').length === 100 && !!d.querySelector('[data-act="rows-more"]'), 'lista pokazuje 100 wierszy i „Pokaż jeszcze”');
click('[data-act="rows-more"]');
ok(d.querySelectorAll('#rows tbody tr').length === 200, 'kolejna porcja po kliknięciu');
ok(E("actsOf('company', db.company[0]).length") === E("db.activity.filter(a => linkedIds('company', db.company[0]).some(([o,i]) => a.obj===o && a.rid===i)).length"), 'indeks historii daje te same wpisy co pełne przeszukanie');

/* zapis */
E("Storage.prototype._s = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('quota'); }"); E('save()');
ok(d.querySelector('#save-alert.err') && /nie zapisały się/.test(d.querySelector('#save-alert').textContent) && !!d.querySelector('#save-alert [data-act="backup"]'), 'nieudany zapis pokazuje alarm z kopią zapasową');
E("Storage.prototype.setItem = Storage.prototype._s"); E('save()');
ok(!d.querySelector('#save-alert'), 'alarm znika po udanym zapisie');
done(errs);
