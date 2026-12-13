// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// Erklärung bei langem Drücken (Handy/Tablet): ohne Tastenkürzel, in allen Sprachen (Meldung der georgischen Fassung pdfmy.ge, 13.12.2026)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const src = app.match(/function touchTip\(s\) \{[\s\S]*?\n\}/)[0];
const touchTip = new Function(src + '; return touchTip;')();

test('Tastenkürzel fallen weg – deutsch', () => {
  assert.strictEqual(touchTip('Rückgängig (Strg+Z)'), 'Rückgängig');
  assert.strictEqual(touchTip('Ort und Dateinamen selbst wählen (Strg+Umschalt+S)'), 'Ort und Dateinamen selbst wählen');
  assert.strictEqual(touchTip('Vergrößern (Strg+Mausrad)'), 'Vergrößern');
  assert.strictEqual(touchTip('Formen zeichnen: Rechteck, Ellipse, Linie oder Pfeil aufziehen (Umschalt: Linie gerade)'), 'Formen zeichnen: Rechteck, Ellipse, Linie oder Pfeil aufziehen');
});

test('Tastenkürzel fallen weg – georgisch und englisch', () => {
  assert.strictEqual(touchTip('გაუქმება (Ctrl+Z)'), 'გაუქმება');
  assert.strictEqual(touchTip('წინა შედეგი (Shift+Enter)'), 'წინა შედეგი');
  assert.strictEqual(touchTip('გადიდება (Ctrl+თაგვის ბორბალი)'), 'გადიდება');
  assert.strictEqual(touchTip('Undo (Ctrl+Z)'), 'Undo');
});

test('andere Klammern bleiben', () => {
  assert.strictEqual(touchTip('Speichern als PDF (auch PDF/A)'), 'Speichern als PDF (auch PDF/A)');
  assert.strictEqual(touchTip('Seite drehen (90°)'), 'Seite drehen (90°)');
  assert.strictEqual(touchTip('Ohne Klammer'), 'Ohne Klammer');
  assert.strictEqual(touchTip('(Strg+K)'), '(Strg+K)');   // nichts anderes da: lieber das Kürzel als eine leere Meldung
});

test('langes Drücken nutzt touchTip', () => {
  assert.match(app, /toast\(touchTip\(el\.title\), 5000\)/);
});
