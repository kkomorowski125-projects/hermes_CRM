// Wersja 0.23: panel bez bloku firmy, ikona leadów, wskaźnik aktywności, karty kompaktowe, szybkie filtry, edycja w komórce, domena, kafel celu
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, chg, E } = kit(w);
click('[data-act="demo-quick"]');

ok(!d.querySelector('#side .workspace') && !/Moja firma/.test(d.querySelector('#side').textContent), 'panel bez bloku „Moja firma”');
ok(E("SCHEMA.lead.icon") === 'lead' && !d.querySelector('[data-obj="lead"] svg')?.innerHTML.includes('M12 3l1.8'), 'leady mają własną ikonę, iskra zostaje dla AI');
ok(/pokrycie|Cel osiągnięty/.test(d.querySelector('.metric.featured').textContent), 'Home: kafel celu z pokryciem');

/* pipeline */
click('[data-act="go-obj"][data-obj="deal"]');
ok(d.querySelectorAll('.deal-card .act-ind').length === E("db.deal.filter(isOpen).length"), 'każda otwarta szansa ma wskaźnik aktywności');
ok(!!d.querySelector('.act-ind.late') && !!d.querySelector('.act-ind.none'), 'wskaźnik rozróżnia po terminie i brak zadania');
click('[data-act="dense"]');
ok(E('settings.cardDense') === true && d.querySelectorAll('.deal-card.dense').length > 0 && !d.querySelector('.deal-card.dense p.next'), 'karty kompaktowe');
click('[data-act="dense"]');
E("settings.stages[2].req = true; db.deal.find(x => x.stage === 'Oferta').close = ''; render()");
ok(/Uzupełnij: .*data zamknięcia/.test(d.querySelector('.kcol[data-stage="Oferta"]').textContent), 'etap z wymaganymi danymi pokazuje brak daty');
E("settings.stages[0].rot = 1; render()");
ok(d.querySelector('.kcol[data-stage="Nowe"] .stale') !== null, 'alarm etapu ustawiany per etap');

/* lista: szybkie filtry i edycja w komórce */
click('[data-act="oview"][data-obj="deal"][data-v="list"]');
ok(!!d.querySelector('.quick-bar') && d.querySelectorAll('.qchip').length === 5, 'szybkie filtry nad listą szans');
const all = d.querySelectorAll('#rows tbody tr').length;
click('[data-act="qf"][data-v="noplan"]');
ok(d.querySelectorAll('#rows tbody tr').length === E("db.deal.filter(r => isOpen(r) && noPlan('deal', r)).length") && d.querySelectorAll('#rows tbody tr').length < all, 'filtr „Bez zadania” zawęża listę');
click('[data-act="qf"][data-v="noplan"]');
ok(d.querySelectorAll('#rows tbody tr').length === all, 'ponowne kliknięcie zdejmuje filtr');
const td = d.querySelector('#rows td[data-k="value"]'), id = td.dataset.id;
click(td.querySelector('[data-act="ie"]'));
ok(E('state.page') === 'list' && !!td.querySelector('input'), 'ołówek otwiera pole w komórce, nie rekord');
const inp = td.querySelector('input'); inp.value = '77 777';
inp.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
ok(E(`find('deal','${id}').value`) === 77777, 'Enter zapisuje wartość');

/* domena */
E("db.company[0].domain = 'meble-debowe.pl'; db.company[0].name");
ok(E("companyByEmail('anna@meble-debowe.pl')") === E('db.company[0].id') && E("companyByEmail('anna@gmail.com')") === '', 'kontakt przypina się po domenie firmy, pomija skrzynki publiczne');

/* czas reakcji na leada */
E("db.lead[0].status = LEAD_NEW(); db.lead[0].createdAt = nowISO(); db.activity = db.activity.filter(a => a.rid !== db.lead[0].id)");
ok(/odezwij się teraz|czeka \d+ min/.test(E('waitLabel(db.lead[0])')), 'czas oczekiwania leada w minutach: ' + E('waitLabel(db.lead[0])'));
E("logAct('lead', db.lead[0].id, 'note', 'notatka')");
ok(E('leadWait(db.lead[0])') !== null, 'notatka nie liczy się jako kontakt z klientem');

/* profil */
click('#side .profile');
ok(!!d.querySelector('.profile-card') && /Przypomnienia/.test(d.querySelector('main').textContent), 'profil: karta, ustawienia i przypomnienia');
done(errs);
