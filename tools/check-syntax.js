// Wyciąga skrypt z index.html i sprawdza jego składnię, bez uruchamiania aplikacji.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// sprawdza każdy blok <script> w pliku, nie tylko pierwszy (pierwszy to jednolinijkowy skrypt motywu)
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
let bad = 0;
blocks.forEach((m, n) => {
  const line = html.slice(0, m.index).split('\n').length;
  try { new vm.Script(m[1], { filename: `index.html#script${n + 1}`, lineOffset: line - 1 }); }
  catch (e) { bad++; console.error(`Skrypt ${n + 1} (od linii ${line}): ${e.message}`); }
});
if (bad) process.exit(1);
console.log(`Składnia skryptu poprawna (${blocks.length} ${blocks.length === 1 ? 'blok' : 'bloki'})`);
const appVersion = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
const serverVersion = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'server', 'package.json'), 'utf8')).version;
if (appVersion !== serverVersion) {
  console.error(`Wersje się różnią: aplikacja ${appVersion}, serwer ${serverVersion}`);
  process.exit(1);
}
console.log(`Wersje zgodne: ${appVersion}`);
