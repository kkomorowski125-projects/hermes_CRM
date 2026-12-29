// Wersja 0.13: format kwot, waluty (PLN, EUR, GBP, USD) z przeliczaniem sum i numery telefonów z numerem kierunkowym
const { boot, kit, ok, done } = require('./helpers');
let w = boot();
let { d, errs, click, submit, chg, inp, txt, E } = kit(w);
click('[data-act="demo-quick"]');
const M = (...a) => E(`money(${a.map(x => JSON.stringify(x)).join(',')})`);

/* ---------- format kwot ---------- */
ok(M(54000) === '54 000 zł' && M(1250.5, 'EUR') === '1 250,50 €' && M(-300) === '−300 zł' && M(0, 'USD') === '0 $' && M(999, 'GBP') === '999 £', 'format: grupy cyfr, grosze tylko gdy są, znak minus, symbol waluty');
ok(E("moneyH(54000, 'EUR')") === '<span class="amt">54 000<small> €</small></span>', 'kwota w HTML: liczba i mniejszy symbol waluty');
ok(E("kzlC(61000)") === '61 tys. zł' && E("kzlC(-1500,'EUR')") === '−1,5 tys. €', 'skrót „tys.” z walutą');
ok(!!d.querySelector('.metric strong .amt small') && /\d\szł$/.test(txt('.metric.featured strong')) && /pokrycie/.test(txt('.metric.featured')), 'Home: kwoty z mniejszym symbolem waluty, kafel celu z pokryciem');

/* ---------- waluty i przeliczanie ---------- */
ok(E("curOf(find('lead','l2'))") === 'EUR' && E("curOf(find('deal','d1'))") === 'PLN', 'rekord ma walutę, brak waluty = waluta podstawowa');
ok(Math.round(E("vb(find('lead','l2'))")) === 8925, 'przeliczenie EUR na PLN po kursie 4,25');
ok(Math.round(E("sum([{ value: 100, cur: 'EUR' }, { value: 100, cur: 'GBP' }, { value: 100 }])")) === 1020, 'suma mieszanych walut w walucie podstawowej');
E("openRecord('lead','l2')");
ok(/2\s100\s€/.test(txt('.rh-kpis')) && /≈ 8\s925\szł/.test(txt('.rh-kpis')), 'karta: kwota w walucie rekordu i przeliczenie');
click('[data-act="go"][data-page="settings"]');
chg('[data-rate="EUR"]', '4,5');
ok(E("rate('EUR')") === 4.5 && Math.round(E("vb(find('lead','l2'))")) === 9450, 'zmiana kursu przelicza sumy');
E('settings.targetSet = true');
chg('[data-setting="currency"]', 'EUR');
ok(E('baseCur()') === 'EUR' && E("find('deal','d1').cur") === 'PLN' && E("find('lead','l2').cur") === 'EUR' && Math.round(E("vb(find('deal','d1'))")) === 12000, 'zmiana waluty podstawowej: rekordy zachowują swoje waluty');
ok(/€/.test(txt('.side-bottom')), 'cel w menu w nowej walucie');
chg('[data-setting="currency"]', 'PLN');
chg('[data-rate="EUR"]', '4,25');

/* ---------- formularze i konwersje ---------- */
E("openAdd('deal')");
ok(!!d.querySelector('#addForm .money-in select[name="cur"]') && d.querySelector('#addForm [name="cur"]').value === 'PLN', 'formularz szansy: wybór waluty');
d.querySelector('#n-name').value = 'Licencja Berlin'; d.querySelector('#n-_company').value = 'Berlin GmbH'; d.querySelector('#n-value').value = '12 000'; d.querySelector('#addForm [name="cur"]').value = 'EUR'; d.querySelector('#n-task').value = 'Demo'; submit('#addForm');
const nd = E("db.deal.find(x=>x.name==='Licencja Berlin')");
ok(nd && nd.cur === 'EUR' && nd.value === 12000, 'nowa szansa w euro');
E("openConvert('l2')");
ok(d.querySelector('#convForm [name="cur"]').value === 'EUR', 'konwersja leada przenosi walutę');
d.querySelector('[name="icp"]').checked = true; d.querySelector('[name="interest"]').checked = true; submit('#convForm');
ok(E("find('deal', find('lead','l2').dealId).cur") === 'EUR', 'szansa z leada w euro');
E(`openAddRec('project', { deal: '${nd.id}' })`);
ok(d.querySelector('#addForm [name="cur"]').value === 'EUR', 'wdrożenie z szansy przejmuje walutę'); E('closeModal()');
E("find('project','j8').cur = 'GBP'");
ok(Math.round(E("mrrNow()")) === Math.round(3600 + 2500 * 4.95), 'MRR abonamentu w funtach przeliczony do PLN');
E("find('project','j8').cur = ''");
chg('#e-cur', 'USD');
ok(E("find('deal', find('lead','l2').dealId).cur") === 'USD' && /\$/.test(txt('.rh-kpis')), 'zmiana waluty na karcie rekordu');

/* ---------- telefony ---------- */
const N = v => E(`normPhone(${JSON.stringify(v)})`);
ok(N('531349225') === '+48 531 349 225' && N('531 349 225') === '+48 531 349 225' && N('531-349-225') === '+48 531 349 225', 'polski numer bez kierunkowego dostaje +48');
ok(N('+48531349225') === '+48 531 349 225' && N('0048 531 349 225') === '+48 531 349 225' && N('48531349225') === '+48 531 349 225', 'zapis z +48, 0048 i 48');
ok(N('+44 7911 123456') === '+44 791 112 3456' && N('+1 (415) 555-0132') === '+1 415 555 0132' && N('+420 601 123 456') === '+420 601 123 456', 'numery zagraniczne z plusem');
ok(N('123') === '123' && N('') === '' && N('wew. 25') === 'wew. 25', 'krótkie i nietypowe wpisy bez zmian');
ok(E("find('contact','p1').phone") === '+48 602 114 870' && E("telHref(find('contact','p1').phone)") === 'tel:+48602114870', 'dane demo i link tel: z kierunkowym');
click('[data-act="go"][data-page="list"][data-obj="contact"]');
ok(/\+48 602 114 870/.test(txt('#rows')) && !!d.querySelector('#rows .phone'), 'lista kontaktów pokazuje numer z kierunkowym');
E("openRecord('contact','p2')"); chg('#e-phone', '0 600 100 200');
ok(E("find('contact','p2').phone") === '+48 600 100 200' && d.querySelector('#e-phone').value === '+48 600 100 200', 'edycja telefonu normalizuje numer');
click('[data-act="close-drawer"]');
click('[data-act="go"][data-page="settings"]'); chg('[data-setting="phoneCC"]', '49');
ok(N('30 1234 5678') === '+49 301 234 5678' && /\+49\s531\s349\s225/.test(d.body.textContent), 'domyślny numer kierunkowy z ustawień');
chg('[data-setting="phoneCC"]', '48');
E("openCmd('602 114')"); ok(/Jan Dąb/.test(txt('#cmdres')), 'wyszukiwanie po numerze nadal działa'); E('closeModal()');
E("openAdd('lead')"); ok(d.querySelector('#n-_cphone').placeholder === '+48 600 000 000', 'podpowiedź formatu w formularzu');
d.querySelector('#n-_company').value = 'Nowa Firma'; d.querySelector('#n-_cname').value = 'Ola Test'; d.querySelector('#n-_cphone').value = '501300200'; submit('#addForm');
ok(E("db.contact.find(c=>c.name==='Ola Test').phone") === '+48 501 300 200', 'nowy kontakt z formularza leada');
ok(!/[—–]/.test(d.body.textContent), 'bez myślników w interfejsie');
done(errs);

/* stare dane: telefony bez kierunkowego, brak walut */
w = boot(win => win.localStorage.setItem('hermes-crm-v3', JSON.stringify({ app: 'hermes-crm', v: 3, db: { company: [], contact: [{ id: 'p1', name: 'Jan', phone: '602 114 870' }], lead: [], deal: [{ id: 'd1', name: 'S', stage: 'Nowe', value: 1000, contacts: [] }], activity: [] }, settings: {} })));
({ d, errs, E } = kit(w));
ok(E("db.contact[0].phone") === '+48 602 114 870' && E("curOf(db.deal[0])") === 'PLN' && E("sum(db.deal)") === 1000, 'migracja: telefony z +48, kwoty w PLN');
/* 0.20: produkty i oferta w walucie szansy */
E("db.deal[0].cur = 'EUR'; db.deal[0].items = [{ name: 'Licencja', qty: 2, unit: 'szt.', price: 500, discount: 0, vat: 23 }]; openRecord('deal', 'd1')");
ok(/1[\s\u00a0]?000,00\u00a0€/.test(d.querySelector('#rec-items .items-sum').textContent) && !/zł/.test(d.querySelector('#rec-items').textContent), 'pozycje oferty w euro, bez złotych');
done(errs);
