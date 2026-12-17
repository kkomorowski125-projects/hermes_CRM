// 0.27: Wstecz do poprzedniej karty lub widoku oraz strefy Wygrana / Przegrana, które zawsze znikają po upuszczeniu
const { boot, kit, ok, done } = require('./helpers');

const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');

/* historia: Home → Szanse → szansa → lead → Wstecz ×3 */
E("state.page = 'overview'; render()");
ok(!!d.querySelector('#topbar .nav-back[data-act="nav-back"]'), 'przycisk Wstecz jest w górnym pasku');
click('[data-act="go-obj"][data-obj="deal"]');
const deal = E('db.deal.find(x => isOpen(x)).id'), lead = E('db.lead[0].id');
E(`openRecord('deal', '${deal}')`);
E(`openRecord('lead', '${lead}')`);
ok(/Wstecz: /.test(d.querySelector('.nav-back').title), 'podpowiedź mówi, dokąd prowadzi Wstecz');
click('[data-act="nav-back"]');
ok(E('state.page') === 'record' && E('state.rec.id') === deal, 'Wstecz wraca do poprzedniej karty (szansy)');
click('[data-act="nav-back"]');
ok(E('state.page') !== 'record' && E('state.obj') === 'deal', 'drugi raz: wraca do widoku Szanse');
click('[data-act="nav-back"]');
ok(E('state.page') === 'overview', 'trzeci raz: wraca na Home');
ok(d.querySelector('.nav-back').disabled, 'na początku historii przycisk jest nieaktywny');

/* skrót ⌘[ i usunięty rekord pomijany w historii */
E(`openRecord('lead', '${lead}')`);
E(`state.page = 'overview'; state.rec = null; render()`);
E(`db.lead = db.lead.filter(x => x.id !== '${lead}')`);
d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '[', metaKey: true, bubbles: true }));
ok(E('state.page') !== 'record', 'usunięty rekord jest pomijany, ⌘[ nie otwiera pustej karty');

/* strefy Wygrana / Przegrana: karta znika przy przerysowaniu, strefy i tak się chowają */
E("state.page = 'pipeline'; state.pView = 'deal'; render()");
const card = d.querySelector('.kcol:not(.kclosed) .deal-card');
const ev = (t, el) => { const e = new w.Event(t, { bubbles: true, cancelable: true }); e.dataTransfer = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k] || ''; }, files: [] }; return e; };
const ds = ev('dragstart'); card.dispatchEvent(ds);
ok(d.querySelector('#dock').classList.contains('show'), 'przeciąganie szansy pokazuje strefy Wygrana / Przegrana');
const cols = d.querySelectorAll('.kcol[data-stage]:not(.kclosed)');
const dr = ev('drop'); dr.dataTransfer = ds.dataTransfer; cols[cols.length - 1].dispatchEvent(dr);
E('if (isModal()) { modalLock = false; closeModal(); }');
ok(!card.isConnected, 'po upuszczeniu karta została przerysowana (stary element zniknął z DOM)');
ok(!d.querySelector('#dock').classList.contains('show'), 'po upuszczeniu na kolumnę strefy znikają, nawet bez „dragend”');
const ds2 = ev('dragstart'); d.querySelector('.kcol:not(.kclosed) .deal-card').dispatchEvent(ds2);
d.dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
ok(!d.querySelector('#dock').classList.contains('show'), 'kliknięcie gdziekolwiek chowa zawieszone strefy');

ok(errs.length === 0, 'brak błędów: ' + errs.join(' | '));
done();
