// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// Jede id darf in einer Seite nur einmal vorkommen: $('#…') findet sonst das erste Element. Bis app-v388 war „stScan“ doppelt
// (Knopf „Wie gescannt“ und Schritt „Scanner“ der Einrichtung) – am Handy blieb so der Schritt mit den Windows-/Mac-Downloads
// sichtbar (Meldung der georgischen Fassung pdfmy.ge, 13.12.2026).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

const doppelt = file => {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<template[\s\S]*?<\/template>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const n = {};
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) n[m[1]] = (n[m[1]] || 0) + 1;
  return Object.keys(n).filter(k => n[k] > 1);
};

test('index.html: keine doppelten ids', () => {
  assert.deepStrictEqual(doppelt(path.join(root, 'index.html')), []);
});

test('Website-Seiten: keine doppelten ids', () => {
  const dir = path.join(root, 'tools', 'site');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) assert.deepStrictEqual(doppelt(path.join(dir, f)), [], f);
});

test('Einrichtung: Scanner-Schritt hat eine eigene id', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<div class="setstep" id="stScanner">/);
  assert.match(html, /<button type="button" id="stScan">/);
});

// Funktionssuche: am Handy gibt es kein Esc – Knopf ✕, Tippen daneben schließt, keine Tastatur-Hinweise (Meldung pdfmy.ge, 13.12.2026)
test('Funktionssuche lässt sich ohne Esc schließen', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), pro = fs.readFileSync(path.join(root, 'js', 'pro.js'), 'utf8');
  assert.match(html, /<dialog id="cmdDlg"[\s\S]*?id="cmdClose"[\s\S]*?<\/dialog>/);
  assert.match(html, /@media \(hover:none\),\(pointer:coarse\)\{\.cmdfoot\{display:none\}\}/);
  assert.match(pro, /\$\('#cmdClose'\)\.addEventListener\('click', \(\) => dialog\.close\(\)\);/);
  // nur Tipp außen beginnend und endend schließt, Klick in der Capture-Phase abgefangen; Tastatur/Drehung über visualViewport
  assert.match(pro, /dialog\.addEventListener\('pointerdown', e => \{ start = e\.isPrimary && e\.button === 0 && outside\(e\)/);
  assert.match(pro, /if \(dismiss\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); dialog\.close\(\); \} \}, true\);/);
  assert.match(pro, /window\.visualViewport\?\.addEventListener\('resize', fit\)/);
});
