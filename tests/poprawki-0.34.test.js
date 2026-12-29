// Poprawki po audycie z grudnia 2026: powiadomienie nie blokuje kliknięć, AI zna waluty i nie dostaje całej bazy, głos na serwerze używa AI
const { boot, kit, ok, done } = require('./helpers');
const w = boot();
const { d, errs, click, E } = kit(w);
click('[data-act="demo-quick"]');

const toast = d.querySelector('#toast'), pe = () => w.getComputedStyle(toast).pointerEvents;
E("toast('Zapisano', { label: 'Cofnij', fn() {} })");
ok(pe() === 'auto', 'przycisk w widocznym powiadomieniu działa');
toast.classList.remove('show');
ok(pe() === 'none', 'niewidoczne powiadomienie nie przechwytuje kliknięć');

/* waluty */
E("openAI(null); settings.rates = { ...settings.rates, EUR: 4 }; Object.assign(db.deal.find(isOpen), { name: 'Eurotest', value: 1000, cur: 'EUR' })");
let c = JSON.parse(E('JSON.stringify(crmContext())'));
const e = c.szanse.find(x => x.nazwa === 'Eurotest');
ok(e.wartosc === 1000 && e.waluta === 'EUR' && e.w_przeliczeniu_na_PLN === 4000, 'szansa w euro ma walutę i przeliczenie');
ok(c.szanse.every(x => x.waluta) && c.leady.every(x => x.waluta) && !JSON.stringify(c).includes('_zl"'), 'każda kwota ma walutę');
ok(!c.uwaga && c.szanse.length === E('db.deal.length'), 'mała baza trafia do AI w całości');

/* duża baza */
E(`for (let i = 0; i < 1500; i++) {
  db.company.push({ id: 'X' + i, name: 'Spółka ' + i });
  db.contact.push({ id: 'Y' + i, name: 'Osoba ' + i, company: 'X' + i, email: 'o' + i + '@x.example' });
  db.deal.push({ id: 'Z' + i, name: 'Projekt ' + i, company: 'X' + i, contacts: ['Y' + i], value: 10, cur: 'PLN', stage: 'Nowe', created: today, stageAt: today });
}
db.company.push({ id: 'XK', name: 'Zakład Kowalska' }); db.contact.push({ id: 'YK', name: 'Anna Kowalska', company: 'XK' });
db.deal.push({ id: 'ZK', name: 'Serwis', company: 'XK', contacts: ['YK'], value: 1, cur: 'PLN', stage: 'Nowe', created: today, stageAt: today });
_ix = null;`);
c = JSON.parse(E("JSON.stringify(crmContext('Co słychać u Kowalskiej?'))"));
ok(JSON.stringify(c).length < 120000, 'kontekst ma limit przy 1500 szansach: ' + JSON.stringify(c).length);
ok(c.podsumowanie.szanse_otwarte === E('db.deal.filter(isOpen).length') && /szanse 80 z/.test(c.uwaga), 'liczby obejmują całą bazę, a skrót jest opisany');
ok(c.szanse.some(x => x.nazwa === 'Serwis') && c.kontakty.some(x => x.imie_nazwisko === 'Anna Kowalska'), 'rekord z pytania jest w skrócie, także w odmianie');
E("openAI({ obj: 'deal', id: 'Z1499' })");
c = JSON.parse(E('JSON.stringify(crmContext())'));
ok(c.szanse[0].nazwa === 'Projekt 1499' && c.kontakty.some(x => x.imie_nazwisko === 'Osoba 1499'), 'otwarta karta jest w skrócie');
E('closeAI()');

/* głos w trybie serwera */
(async () => {
  E("SRV.on = true; SRV.s = { ai: { enabled: true, model: 'x' }, user: { name: 'Ja' } }; aiCfg.key = ''");
  let calls = 0;
  w.fetch = async u => { if (String(u).includes('/api/ai/messages')) calls++; return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ text: '{"company":{"name":"Meble Dębowe"}}', stop: 'end_turn' }), text: async () => '' }; };
  E("Object.assign(vc, { open: true, text: 'dodaj firmę', interim: '', hint: '' })");
  await E('processVoice()');
  ok(calls === 1 && E('vc.data.company.name') === 'Meble Dębowe', 'głos na serwerze z AI korzysta z AI');
  E("SRV.s.ai.enabled = false; Object.assign(vc, { open: true, text: 'dodaj firmę', interim: '' })");
  await E('processVoice()');
  ok(calls === 1, 'głos na serwerze bez AI nie wysyła zapytania');
  E('SRV.on = false; vc.open = false');
  done(errs);
})();
