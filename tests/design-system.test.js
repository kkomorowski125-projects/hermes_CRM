// Wersja 0.14: panel skrótów, zwijanie listy „Zacznij tutaj”, tokeny design systemu w arkuszu
// Wersja 0.20: skróty w oknie Pomocy, tokeny design systemu 2.0 i warstwa dla Projektów, Zadań i animacji
const { boot, kit, ok, done } = require('./helpers');
const fs = require('fs'), path = require('path');
const w = boot();
const { d, errs, click, key, txt, E } = kit(w);
key(d.body, '?');
ok(!!d.querySelector('.keys-sheet') && /Skróty klawiszowe/.test(txt('.modal')) && d.querySelectorAll('.keys-sheet dt').length >= 15, 'klawisz ? otwiera pomoc ze skrótami');
click('.modal [data-act="close-modal"]'); ok(!d.querySelector('.keys-sheet'), 'zamknięcie panelu skrótów');
E("openCmd('')"); ok(/skróty/.test(txt('.cmd-foot')), 'wyszukiwarka podpowiada skrót ?'); E('closeModal()');
ok(!!d.querySelector('.onb') && !d.querySelector('.onb.collapsed'), 'lista „Zacznij tutaj” rozwinięta');
click('[data-act="onb-toggle"]');
ok(!!d.querySelector('.onb.collapsed') && E('settings.onboardingCollapsed') === true && /Rozwiń/.test(txt('.onb')), 'zwinięcie listy „Zacznij tutaj”');
ok(JSON.parse(w.localStorage.getItem('hermes-crm-v3')).settings.onboardingCollapsed === true, 'stan zwinięcia zapisany');
click('[data-act="onb-toggle"]'); ok(!d.querySelector('.onb.collapsed'), 'ponowne rozwinięcie');
const css = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const tokens = ['--ui', '--serif', '--accent', '--accent-soft', '--accent-ink', '--ink', '--mute', '--faint', '--line', '--paper', '--surface', '--success', '--danger', '--shadow-pop'];
ok(tokens.every(t => css.includes(t + ':')), 'tokeny design systemu 2.0 i warstwy modułów zdefiniowane');
ok(!/DM Sans|Space Grotesk/.test(css), 'jedna rodzina krojów (bez starych fontów)');
ok(/prefers-reduced-motion/.test(css) && /\.tablewrap,\.seg,\.kanban[^{]*\{position:relative\}/.test(css), 'ograniczony ruch i kontenery przewijania');
done(errs);
