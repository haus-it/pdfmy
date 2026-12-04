// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Handy als Zeichenfläche: Unterschrift als QR-Text (js/sigqr.js)
const test = require('node:test'), assert = require('node:assert/strict');
const Q = require('../js/sigqr.js');

// Eine „lange“ Unterschrift: drei Striche mit vielen Punkten (wie beim Zeichnen mit dem Finger)
const wave = (x0, n, f) => Array.from({ length: n }, (_, i) => [x0 + i * 2, 100 + Math.sin(i / f) * 40]);
const sig = [wave(20, 300, 7), wave(80, 200, 4), [[500, 60], [505, 62]]];

test('Kodieren und Dekodieren: Striche bleiben erhalten, Größe passt in einen gut lesbaren QR-Code', () => {
  const t = Q.encode(sig);
  assert.ok(t.startsWith(Q.PREFIX)); assert.ok(t.length < Q.MAX_BYTES * 4 / 3 + Q.PREFIX.length + 4, 'zu lang: ' + t.length);
  const back = Q.decode(t, 600, 200);
  assert.equal(back.length, 3);
  for (const s of back) for (const [x, y] of s) { assert.ok(x >= 0 && x <= 600); assert.ok(y >= 0 && y <= 200); }
  assert.ok(back[0].length >= 10, 'Strich zu stark vereinfacht');
});

test('Leere Unterschrift, fremde und beschädigte Codes werden abgewiesen', () => {
  assert.equal(Q.encode([]), '');
  assert.equal(Q.decode('https://pdfmy.de'), null);
  assert.equal(Q.decode(Q.PREFIX + '!!!'), null);
  const t = Q.encode(sig);
  assert.equal(Q.decode(t.slice(0, -6)), null);   // abgeschnitten
});

test('Vereinfachung behält Anfang und Ende jedes Strichs', () => {
  const s = wave(0, 100, 5), r = Q.simplify(s, 2);
  assert.deepEqual(r[0], s[0]); assert.deepEqual(r[r.length - 1], s[s.length - 1]); assert.ok(r.length < s.length);
});
