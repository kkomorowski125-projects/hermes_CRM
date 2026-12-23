// 0.29.1: „Umów spotkanie” działa także bez leada i szansy: nowa osoba albo dowolny kontakt
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
const form = () => d.querySelector('#schForm');
const pick = v => { const s = d.querySelector('#sch-rec'); s.value = v; s.dispatchEvent(new w.Event('change', { bubbles: true })); };
const save = () => form().querySelector('button[type=submit]').click();
const appts = () => E(`db.activity.filter(a => a.type === 'appt').length`);

/* pusty CRM: okno od razu z nową osobą */
click('[data-page="calendar"]');
click('[data-act="appt-new"]');
ok(d.querySelector('#sch-rec').value === 'new' && !!d.querySelector('#sch-nn'), 'pusty CRM: od razu „Nowa osoba”');
save();
ok(!!form() && appts() === 0, 'bez imienia nie zapisuje');
d.querySelector('#sch-nn').value = 'Anna Nowa';
d.querySelector('#sch-ne').value = 'zly-email';
save();
ok(!!form() && appts() === 0, 'zły email zatrzymuje');
d.querySelector('#sch-ne').value = 'anna@nowa.pl';
d.querySelector('#sch-nc').value = 'Nowa sp. z o.o.';
d.querySelector('[data-act="sch-type"][data-v="online"], [data-act="sch-type"]:nth-child(2)').click();
ok(d.querySelector('#sch-nn').value === 'Anna Nowa', 'zmiana typu nie kasuje danych osoby');
save();
ok(appts() === 1, 'spotkanie zapisane');
const a = E(`db.activity.find(a => a.type === 'appt')`);
const p = E(`db.contact.find(c => c.email === 'anna@nowa.pl')`);
const l = E(`db.lead.find(l => l.source === 'Kalendarz')`);
ok(p && p.name === 'Anna Nowa' && l && a.rid === l.id && a.who === p.id, 'powstał kontakt i lead ze źródłem Kalendarz');
ok(E(`!!db.company.find(c => c.name === 'Nowa sp. z o.o.')`), 'i firma');
ok(E(`planOf('lead', find('lead', '${l.id}')).due`) === a.at.slice(0, 10) && l.owner === E('me()') && p.owner === E('me()'), 'spotkanie jest planem leada, nowe rekordy mają właściciela');
E('closeModal()');

/* kontakty na liście „Z kim”, ten sam email nie dubluje osoby */
E(`openSchedule()`);
ok(!!d.querySelector('#sch-rec option[value="contact:' + p.id + '"]'), 'kontakty są na liście');
pick('new');
d.querySelector('#sch-nn').value = 'Anna N.';
d.querySelector('#sch-ne').value = 'ANNA@nowa.pl';
save();
ok(E('db.contact.length') === 1 && appts() === 2 && E(`db.activity.filter(a => a.type === 'appt').every(a => a.who === '${p.id}')`), 'ten sam email: bez duplikatu kontaktu');
E('closeModal()');

/* kontakt bez leada i szansy: spotkanie przy kontakcie */
E(`db.contact.push({ id: 'pX', name: 'Olek Solo', email: 'olek@solo.pl', phone: '', company: '', role: '', created: today }); db.lead.forEach(l => l.status = 'disq')`);
E(`openSchedule()`);
pick('contact:pX');
save();
const b = E(`db.activity.find(a => a.type === 'appt' && a.rid === 'pX')`);
ok(b && b.obj === 'contact' && b.rid === 'pX', 'kontakt bez rekordów: spotkanie przy kontakcie');
ok(errs.length === 0, 'bez błędów JS ' + errs.join(' | '));
done();
