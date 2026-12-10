// Alle Skripte aus index.html teilen sich einen globalen Gültigkeitsbereich: Ein const/let/class auf oberster Ebene, das in einer
// anderen Datei schon (auch als function) deklariert ist, verhindert, dass die zweite Datei überhaupt startet (app-v388: Zusatzmodul
// lief nicht, weil zwei Dateien „sigWarn“ deklarierten). Dieser Test findet solche Doppelungen vor dem Ausliefern.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

test('keine doppelten globalen Namen zwischen den Skripten', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="(js\/[^"?]+\.js)"/g)].map(m => m[1]).filter(f => fs.existsSync(path.join(root, f)));
  assert.ok(files.length > 5);
  const lex = new Map(), all = new Map();   // Name → Datei
  for (const f of files) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    if (/^\s*\(\s*(function|\(\)\s*=>)|^\s*\(\s*\(/.test(src.replace(/^(\s*\/\/.*\n|\s*\/\*[\s\S]*?\*\/\s*)*/, ''))) continue;   // ganz in eine Funktion verpackt
    for (const m of src.matchAll(/^(const|let|class|function|async function)\s+([A-Za-z_$][\w$]*)/gm)) {
      const [, kind, name] = m, lexical = kind === 'const' || kind === 'let' || kind === 'class';
      const other = all.get(name);
      if (other && other !== f && (lexical || lex.has(name))) assert.fail(`„${name}“ ist in ${other} und ${f} global deklariert – ${f} würde nicht starten`);
      if (!all.has(name)) all.set(name, f);
      if (lexical) lex.set(name, f);
    }
  }
});
