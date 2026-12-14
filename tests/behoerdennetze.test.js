// Leitplanke 8 (KONZEPT.md Abschnitt 4, GF 14.12.2026): Der erste Besuch darf in Firmen- und Behördennetzen nicht wie ein
// ungefragter Datei-Download aussehen. Anlass: Sperre von pdfmy.de im Kanton Thurgau (Service Worker lud deu.traineddata.gz vorab).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const list = (s, n) => eval(s.match(new RegExp(`const ${n} = (\\[[\\s\\S]*?\\]);`))[1]);

test('Startumfang des Service Workers enthält keine Binärdaten, Archive oder Dokumente', () => {
  const sw = read('sw.js'), start = [...list(sw, 'CORE'), ...list(sw, 'VENDOR')];
  const bad = start.filter(f => /\.(gz|zip|7z|bin|traineddata|pdf|exe|msi|pkg|dmg|deb|rpm|xpi|oxt)$/i.test(f));
  assert.deepStrictEqual(bad, [], 'erst bei Nutzung laden: ' + bad.join(', '));
});

test('Sprachdaten der Texterkennung werden erst nach der ersten Erkennung vorgehalten', () => {
  const app = read('js/app.js');
  assert.match(app, /LS\.set\('ocrGenutzt', 1\)/, 'Merker beim Start der Texterkennung');
  assert.match(app, /used = !!LS\.get\('ocrGenutzt', 0\)/, 'Offline-Vorrat fragt den Merker ab');
  assert.match(app, /\(used && typeof ocrPrimary === 'function'/, 'ohne Nutzung keine Sprachdaten im Vorrat');
});

test('Server liefert .gz mit eindeutigem Typ und nosniff', () => {
  const b = read(path.join('tools', 'build-web.js'));
  assert.match(b, /AddType application\/gzip \.gz/);
  assert.doesNotMatch(b, /AddType application\/octet-stream \.gz/);
  assert.match(b, /X-Content-Type-Options "nosniff"/);
});

test('Sicherheitsseite erklärt IT-Abteilungen, was wann geladen wird', () => {
  const b = read(path.join('tools', 'build-web.js'));
  assert.match(b, /id="erster-besuch"/);
});
