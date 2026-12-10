// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Betrachter-Modus (app-v385, einbetten.html?ansicht=1): Eingang prüfen, Art am Inhalt erkennen, „gesehen“, Tasten, Einbindung
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const A = require('../js/ansicht.js');
const ROOT = path.join(__dirname, '..');
const buf = bytes => new Uint8Array(bytes).buffer;
const PDF = buf([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 10]);
const JPG = buf([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
const PNG = buf([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]);

test('Eingang: Art am Inhalt, Endung passend ergänzt, Name bereinigt', () => {
  assert.deepEqual(A.parseOpen({ type: 'pdfmy:open-file', name: 'Gewerbenachweis.pdf', bytes: PDF }), { name: 'Gewerbenachweis.pdf', type: 'application/pdf', bytes: PDF });
  assert.equal(A.parseOpen({ type: 'pdfmy:open-file', name: 'nachweis', bytes: PDF }).name, 'nachweis.pdf');
  // als .pdf benannt, aber ein Foto: als Bild öffnen
  const r = A.parseOpen({ type: 'pdfmy:open-file', name: 'Ausweis.pdf', bytes: JPG });
  assert.equal(r.type, 'image/jpeg'); assert.equal(r.name, 'Ausweis.pdf.jpg');
  assert.equal(A.parseOpen({ type: 'pdfmy:open-file', name: 'foto.JPEG', bytes: JPG }).name, 'foto.JPEG');
  assert.equal(A.parseOpen({ type: 'pdfmy:open-file', name: '../../a:b*.png', bytes: PNG }).name, '.._.._a_b_.png');
  assert.equal(A.parseOpen({ type: 'pdfmy:open-file', bytes: PNG }).name, 'Dokument.png');
});

test('Eingang: leer, falsches Format, fremde Nachricht', () => {
  assert.deepEqual(A.parseOpen({ type: 'pdfmy:open-file', name: 'x.pdf', bytes: new ArrayBuffer(0) }), { error: 'leer' });
  assert.deepEqual(A.parseOpen({ type: 'pdfmy:open-file', name: 'x.pdf', bytes: 'JVBERi0=' }), { error: 'leer' });
  // ZIP, HTML, Word: im Betrachter nicht (Angriffsfläche klein halten)
  assert.deepEqual(A.parseOpen({ type: 'pdfmy:open-file', name: 'x.zip', bytes: buf([0x50, 0x4b, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0]) }), { error: 'format' });
  assert.deepEqual(A.parseOpen({ type: 'pdfmy:open-file', name: 'x.html', bytes: buf([...Buffer.from('<html><script>')]) }), { error: 'format' });
  assert.equal(A.parseOpen({ type: 'pdfmy:ping' }), null);
  assert.equal(A.parseOpen(null), null);
});

test('Arten: PDF mit Vorlauf, GIF, WebP, BMP, HEIC, TIFF', () => {
  const s = a => A.sniff(new Uint8Array(a))?.ext;
  assert.equal(s([...Buffer.from('\r\n  junk'), 0x25, 0x50, 0x44, 0x46, 0x2d]), 'pdf');
  assert.equal(s([...Buffer.from('GIF89a')]), 'gif');
  assert.equal(s([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBPVP8 ')]), 'webp');
  assert.equal(s([...Buffer.from('BM'), 0, 0, 0, 0]), 'bmp');
  assert.equal(s([0, 0, 0, 24, ...Buffer.from('ftypheic'), 0, 0]), 'heic');
  assert.equal(s([0x49, 0x49, 0x2a, 0, 8, 0]), 'tif');
  assert.equal(s([0x4d, 0x4d, 0, 0x2a, 0, 8]), 'tif');
  assert.equal(s([0, 0, 0, 24, ...Buffer.from('ftypisom')]), undefined);   // Video: nein
});

test('„Gesehen“ erst, wenn jede Seite zur Hälfte im Bild war', () => {
  const t = A.tracker(3);
  assert.equal(t.see(0), false); assert.equal(t.see(0), false); assert.equal(t.see(2), false);
  assert.equal(t.see(7), false); assert.equal(t.see(-1), false); assert.equal(t.count, 2);
  assert.equal(t.see(1), true); assert.equal(t.all, true);
  assert.equal(A.tracker(0).all, false);
  // halb sichtbar: halbe Seite, oder halbes Fenster bei stark vergrößerter Seite
  assert.equal(A.halfVisible(0.5, 400, 800, 900), true);
  assert.equal(A.halfVisible(0.3, 240, 800, 900), false);
  assert.equal(A.halfVisible(0.2, 600, 3000, 900), true);
});

test('Tasten: nur Blättern, Scrollen und Zoom – Speichern, Drucken, Kopieren gesperrt', () => {
  const k = (key, o = {}) => A.keyAction({ key, ...o });
  for (const c of ['s', 'p', 'o', 'c', 'a', 'S']) assert.equal(k(c, { ctrlKey: true }), 'block', 'Strg+' + c);
  assert.equal(k('s', { metaKey: true }), 'block');
  assert.equal(k('+', { ctrlKey: true }), 'pass'); assert.equal(k('0', { ctrlKey: true }), 'pass');
  assert.equal(k('PageDown'), 'next'); assert.equal(k('PageUp'), 'prev'); assert.equal(k('Home'), 'first'); assert.equal(k('End'), 'last');
  assert.equal(k('ArrowDown'), 'scroll'); assert.equal(k(' '), 'scroll');
  assert.equal(k('Tab'), 'pass'); assert.equal(k('Enter', { inBar: true }), 'pass'); assert.equal(k('Enter'), 'block');
  assert.equal(k('0'), 'fit');   // app-v388: ganze Seite
  assert.equal(k('?'), 'block'); assert.equal(k('Delete'), 'block'); assert.equal(k('Escape'), 'block'); assert.equal(k('F4', { altKey: true }), 'block');
});

test('Einbindung: Skript in index.html, Service Worker, Web-Build, Selbstbetrieb mit einbetten.html; App legt nichts ab', () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  assert.match(read('index.html'), /<script src="js\/ansicht\.js"><\/script>/);
  assert.match(read('index.html'), /html\.ansicht body>:not\(main\):not\(#ansBar\)\{display:none!important\}/);
  assert.match(read('sw.js'), /'js\/ansicht\.js'/);
  const bw = read('tools/build-web.js');
  assert.equal((bw.match(/'js\/ansicht\.js'/g) || []).length, 2);
  assert.match(bw, /path: 'einbetten\.html', data: Buffer\.from\(SELF\.h/);
  const app = read('js/app.js');
  assert.match(app, /const VIEW_ONLY = new URLSearchParams\(location\.search\)\.get\('ansicht'\) === '1';/);
  assert.match(app, /set\(k, v\) \{ if \(VIEW_ONLY\) return;/);
  assert.match(app, /if \(VIEW_ONLY\) return this\._db \|\|=/);
  assert.match(app, /const scanOpts = fromCamera => VIEW_ONLY \? \{ crop: false, straighten: false, fromCamera: false, mode: 'original' \}/);
  // Nachrichten nur vom Elternfenster derselben Herkunft, Antworten nur an location.origin
  const v = read('js/ansicht.js');
  assert.match(v, /e\.origin !== location\.origin \|\| !parent \|\| e\.source !== parent/);
  assert.match(v, /parent\?\.postMessage\(\{ version: 1, \.\.\.msg \}, location\.origin\)/);
  assert.ok(!/postMessage\([^)]*'\*'/.test(v), 'nie an beliebige Herkunft');
});
