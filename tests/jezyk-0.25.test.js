// Audyt językowy 0.25: zasady języka z docs/jezyk-interfejsu.md pilnowane testem
const fs = require('fs');
const path = require('path');
const { boot, kit, ok, done } = require('./helpers');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
/* tylko teksty w cudzysłowach i szablonach, bez komentarzy w kodzie */
const code = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^const OUTCOME_FIX = .*$/m, ''); /* mapa migracji zawiera stare wartości celowo */
const strings = (code.match(/'[^'\n]*'|`[^`]*`|>[^<>{}\n]+</g) || []).join('\n');
const none = (re, msg) => { const m = strings.match(re); ok(!m, msg + (m ? ` (znaleziono: ${m[0]})` : '')); };

none(/odebrał\(a\)|umówił\(a\)/, 'bez form „(a)”: wyniki rozmów są bezosobowe');
none(/\b(rozmawiałeś|przeszedłeś|wygrałeś|dzwoniłem|będziesz gotowy|bądź gotowy)\b/, 'bez form zależnych od płci użytkownika');
none(/Przywróciłem|użyłem rozpoznawania|Nic nie usłyszałem|ponowię|Utworzę też/, 'komunikaty systemu bez pierwszej osoby');
none(/[Ff]ollow up/, '„follow-up” pisany zawsze z łącznikiem');
none(/go-live|Go-live|delivery|\bchurn \$|'Churn'/, 'bez żargonu: uruchomienie, realizacja, utracony MRR');
none(/ vs poprzedni/, 'porównania po polsku, bez „vs”');
none(/w Ustawieniach/, 'ustawienia nazywane jak w aplikacji: „Profil i ustawienia”');
none(/dane demo/, 'jedna nazwa: „przykładowe dane”');
none(/Cisza (od )?30\+/, 'jedna etykieta: „Bez kontaktu 30+ dni”');
none(/Dobra robota!|Oby tak dalej!|Czysto!|Cel osiągnięty!|Zrobione! /, 'bez wykrzykników w komunikatach');
none(/Zmiana netto w \$\{esc\(monthName/, 'poprawna odmiana: „w tym miesiącu” zamiast „w grudzień”');

/* stare wyniki rozmów zapisane w przeglądarce dostają nową nazwę przy wczytaniu */
const old = { app: 'hermes-crm', v: 3, db: { company: [], contact: [], lead: [{ id: 'L1', name: 'Test', status: 'Nowy', contacts: [] }], deal: [], project: [], activity: [{ id: 'a1', obj: 'lead', rid: 'L1', type: 'call', text: 'x', at: '2026-12-01T10:00', outcome: 'Nie odebrał(a)' }, { id: 'a2', obj: 'lead', rid: 'L1', type: 'call', text: 'y', at: '2026-12-01T11:00', outcome: 'Odebrał(a) przy zajętej linii' }], task: [] }, settings: {} };
const w = boot(win => win.localStorage.setItem('hermes-crm-v3', JSON.stringify(old)));
const { errs, E } = kit(w);
ok(E("db.activity.find(a => a.id === 'a1').outcome") === 'Nie odebrano', 'migracja: „Nie odebrał(a)” → „Nie odebrano”');
ok(E("db.activity.find(a => a.id === 'a2').outcome") === 'Odebrano przy zajętej linii', 'migracja: „Odebrał(a) przy zajętej linii” → „Odebrano przy zajętej linii”');

done(errs);
