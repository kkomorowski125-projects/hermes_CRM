// Wersja 0.22: edycja etapów prosto z pipeline szans i leadów (zmiana nazwy, dodawanie, usuwanie, kolejność, cofnięcie)
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, submit, inp, E } = kit(w);
click('[data-act="demo-quick"]');

/* szanse */
click('[data-act="go-obj"][data-obj="deal"]');
click('[data-act="stage-edit"][data-obj="deal"]');
ok(!!d.querySelector('#stageEdForm') && d.querySelectorAll('.se-row:not(.fixed)').length === E('settings.stages.length'), 'edytor pokazuje etapy szans');
ok(d.querySelectorAll('.se-row.fixed').length === 2, 'Wygrana i Przegrana są stałe');
const inOffer = E("db.deal.filter(x => x.stage === 'Oferta').length"), inContact = E("db.deal.filter(x => x.stage === 'Kontakt').length");
inp('#se-n-2', 'Propozycja');
click('[data-act="se-add"]'); inp(`#se-n-${E('settings.stages.length')}`, 'Demo');
click('[data-act="se-del"][data-i="1"]');
submit('#stageEdForm');
ok(!d.querySelector('#stageEdForm'), 'zapis zamyka okno');
ok(E("settings.stages.map(x => x.name).join('|')") === 'Nowe|Propozycja|Negocjacje|Demo', 'nowa lista etapów: ' + E("settings.stages.map(x => x.name).join('|')"));
ok(E("db.deal.filter(x => x.stage === 'Propozycja').length") === inOffer, 'zmiana nazwy przenosi szanse');
ok(E("db.deal.filter(x => x.stage === 'Kontakt').length") === 0 && E("db.deal.filter(x => x.stage === 'Nowe').length") >= inContact, 'szanse z usuniętego etapu trafiły etap wyżej');
ok(d.querySelectorAll('.kcol').length === 5 && !!d.querySelector('.kcol[data-stage="Demo"]'), 'kanban ma nowe kolumny');
click('#toast [data-act], #toast button');
ok(E("settings.stages.map(x => x.name).join('|')") === 'Nowe|Kontakt|Oferta|Negocjacje' && E("db.deal.filter(x => x.stage === 'Oferta').length") === inOffer, 'Cofnij przywraca etapy i szanse');

/* walidacja */
click('[data-act="stage-edit"][data-obj="deal"]');
inp('#se-n-0', 'Wygrana'); submit('#stageEdForm');
ok(!!d.querySelector('#stageEdForm') && /zamykającego/.test(d.querySelector('#seErr').textContent), 'nie można nazwać etapu jak etap zamykający');
inp('#se-n-0', 'Kontakt'); submit('#stageEdForm');
ok(/dwa razy/.test(d.querySelector('#seErr').textContent), 'nazwy etapów muszą być unikalne');
click('#stageEdForm [data-act="close-modal"]');
ok(E("settings.stages[0].name") === 'Nowe', 'Anuluj nic nie zmienia');

/* leady */
click('[data-act="go-obj"][data-obj="lead"]');
click('[data-act="stage-edit"][data-obj="lead"]');
const nNew = E("db.lead.filter(l => l.status === 'Nowy').length");
inp('#se-n-0', 'Do kontaktu'); click('[data-act="se-add"]'); inp('#se-n-3', 'Demo umówione');
submit('#stageEdForm');
ok(E("leadStages().map(x => x.name).join('|')") === 'Do kontaktu|W kontakcie|Kwalifikacja|Demo umówione', 'etapy leadów zapisane');
ok(E("db.lead.filter(l => l.status === 'Do kontaktu').length") === nNew && E('LEAD_NEW()') === 'Do kontaktu', 'leady przeniesione z nazwą etapu');
ok(!!d.querySelector('.kcol[data-status="Demo umówione"]') && E("field('lead','status').options.length") === 6, 'nowy etap na tablicy i w polu Status');
ok(E("db.lead.filter(isOpenLead).every(l => leadWait(l) === null || l.status === 'Do kontaktu')"), 'pierwszy etap dalej liczy czas oczekiwania');
done(errs);
