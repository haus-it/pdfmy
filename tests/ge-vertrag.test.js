// Vertrag zwischen PDFMy-Kern und der Startseite der Partnerfassung (docs/Partnerfassungen.md Abschnitt 8):
// Jedes Element, das ein Kern-Skript ohne Prüfung anspricht ($('#id').…), muss in index.html vorhanden sein.
// Anlass 14.12.2026: In der Live-Startseite einer Partnerfassung fehlte #scanInboxOff – mit den v395-Kerndateien brach der Start ab.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');

test('Partner-Startseite enthält alle Elemente, die der Kern ungeprüft anspricht', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const missing = [], files = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'));
  const srcs = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(root, 'js', f), 'utf8')]));
  // Elemente, die ein Skript selbst erzeugt (HTML-Vorlage mit id="…" oder el.id = '…'), zählen als vorhanden
  const prefixes = [];
  for (const src of Object.values(srcs)) {
    for (const m of src.matchAll(/\bid=\\?"([A-Za-z0-9_-]+)\\?"|\.id\s*=\s*'([A-Za-z0-9_-]+)'|\bid:\s*'([A-Za-z0-9_-]+)'/g)) ids.add(m[1] || m[2] || m[3]);
    for (const m of src.matchAll(/\bid[=:]\s*\\?["'`]([A-Za-z_-]+)\$\{/g)) prefixes.push(m[1]);   // z. B. id="cfN${i}"
  }
  const known = id => ids.has(id) || prefixes.some(p => new RegExp(`^${p}\\d+$`).test(id));
  for (const [f, src] of Object.entries(srcs)) {
    for (const m of src.matchAll(/\$\('#([A-Za-z0-9_-]+)'\)(?!\?)\s*\.(?!\.)/g)) {
      // abgesichert, z. B. if ($('#x')) $('#x').onclick = … oder on && $('#x') && $('#x').text …
      const line = src.slice(src.lastIndexOf('\n', m.index) + 1, m.index), id = m[1];
      if (line.includes(`$('#${id}'))`) || line.includes(`$('#${id}') &&`)) continue;
      if (!known(id)) missing.push(`${f}: #${id}`);
    }
  }
  assert.deepStrictEqual([...new Set(missing)], [], 'fehlt in index.html: ' + [...new Set(missing)].join(', '));
});
