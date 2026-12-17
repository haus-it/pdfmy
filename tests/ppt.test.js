// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// PowerPoint 97–2003 (.ppt) direkt im Browser (app-v401) – Lücke aus dem Wettbewerbsvergleich: .ppt ging bisher nur mit LibreOffice.
// tests/alt-office/vortrag.ppt: mit python-pptx gebaut (Titelfolie mit €/Umlauten/Chinesisch, Aufzählung mit zwei Ebenen,
// Textfeld fett/blau 32 pt, grün gefülltes Rechteck mit Text, PNG-Bild) und von LibreOffice als „MS PowerPoint 97“ gespeichert.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.Email = require('../js/email.js');
const Slides = require('../js/slides.js');
const L = require('../vendor/pdf-lib.min.js'), fontkit = require('../vendor/fontkit.umd.min.js');
const root = path.join(__dirname, '..'), R = p => fs.readFileSync(path.join(root, p), 'utf8');
const bytes = fs.readFileSync(path.join(__dirname, 'alt-office', 'vortrag.ppt'));
const rgb = c => [c.r, c.g, c.b].map(v => Math.round(v * 255)).join(',');
const text = it => it.text ? it.text.paras.map(p => p.runs.map(r => r.t).join('')).join('\n') : '';

test('.ppt: Foliengröße, Reihenfolge, Titel und Untertitel mit €, Umlauten und Chinesisch', () => {
  const m = Slides.ppt(bytes);
  assert.equal(m.w, 720); assert.equal(m.h, 540);   // 10 × 7,5 Zoll
  assert.equal(m.slides.length, 3);
  const [t, sub] = m.slides[0].items;
  assert.equal(text(t), 'Vereinsversammlung 2027');
  assert.equal(text(sub), 'Müller GmbH – Preis 120 € (北京)');
  assert.equal(t.text.paras[0].algn, 'ctr');
  assert.equal(t.text.paras[0].runs[0].size, 44);
  assert.ok(Math.abs(t.x - 54) < 1 && Math.abs(t.y - 167.75) < 1, 'Lage aus ClientAnchor (Mastereinheiten / 8)');
});

test('.ppt: Aufzählung mit Ebenen, Einzug und Größen je Ebene', () => {
  const m = Slides.ppt(bytes), body = m.slides[1].items.find(i => /Begrüßung/.test(text(i)));
  const ps = body.text.paras;
  assert.deepEqual(ps.map(p => p.runs.map(r => r.t).join('')), ['Begrüßung', 'Bericht des Vorstands', 'Kassenbericht', 'Wahlen']);
  assert.deepEqual(ps.map(p => p.lvl), [0, 0, 1, 0]);
  assert.ok(ps.every(p => p.bullet), 'Aufzählungszeichen');
  assert.ok(ps[2].marL > ps[0].marL, 'zweite Ebene weiter eingerückt');
  assert.ok(ps[2].runs[0].size < ps[0].runs[0].size, 'zweite Ebene kleiner');
});

test('.ppt: Zeichenformat, Füllung, Bild aus „Pictures“', () => {
  const its = Slides.ppt(bytes).slides[2].items;
  const fett = its.find(i => text(i) === 'Fett und blau').text.paras[0].runs[0];
  assert.equal(fett.bold, true); assert.equal(fett.size, 32); assert.equal(rgb(fett.color), '0,0,204');
  const kasten = its.find(i => text(i) === 'Grüner Kasten');
  assert.equal(rgb(kasten.fill.color), '34,170,68');
  assert.ok(Math.abs(kasten.x - 72) < 1 && Math.abs(kasten.y - 216) < 1 && Math.abs(kasten.w - 216) < 1 && Math.abs(kasten.h - 108) < 1);
  const bild = its.find(i => i.kind === 'image');
  assert.equal(bild.image.ext, 'png'); assert.deepEqual([...bild.image.data.subarray(0, 4)], [0x89, 0x50, 0x4E, 0x47]);
  assert.ok(Math.abs(bild.x - 432) < 1 && Math.abs(bild.w - 144) < 1);
});

test('.ppt → PDF: drei Seiten in Foliengröße, Text als echter Text', async () => {
  const F = { arial: 'fonts/metric/LiberationSans', calibri: 'fonts/metric/PDFMySansC', times: 'fonts/metric/LiberationSerif', courier: 'fonts/metric/LiberationMono', cambria: 'fonts/metric/Caladea' };
  const font = async (fam, b, i) => fs.readFileSync(path.join(root, 'vendor', F[fam] ? F[fam] + '-' + (b && i ? 'BoldItalic' : b ? 'Bold' : i ? 'Italic' : 'Regular') + '.ttf' : 'DejaVuSans.ttf'));
  const { bytes: pdf } = await Slides.render(L, Slides.ppt(bytes), { fontkit, font, title: 'Vortrag' });
  const d = await L.PDFDocument.load(pdf);
  assert.equal(d.getPageCount(), 3);
  assert.deepEqual(d.getPage(0).getSize(), { width: 720, height: 540 });
});

test('.ppt: verständliche Meldungen statt Absturz', () => {
  assert.throws(() => Slides.ppt(new Uint8Array(600)), /Keine PowerPoint-Datei/);
  const kaputt = new Uint8Array(bytes.subarray(0, 4096));
  assert.throws(() => Slides.ppt(kaputt), /PowerPoint/);
});

test('.ppt in der App: Öffnen, Ordnerüberwachung, Dateiauswahl, Hilfe', () => {
  const app = R('js/app.js');
  assert.match(app, /\/\\\.\(ppt\|pps\|pot\)\$\/\.test\(n\)\) await importSlides\(f\)/, '.ppt öffnet im Browser statt Hinweis auf LibreOffice');
  assert.match(app, /cfb \? Slides\.ppt\(bytes\)/, 'Inhalt statt Endung');
  assert.match(R('js/hotfolder.js'), /\|ppt\|pps\|pot\|/);
  assert.equal((R('index.html').match(/\.pptx,\.ppsx,\.potx,\.ppt,\.pps,\.pot,/g) || []).length, 2, 'beide Dateiauswahlen');
  const hilfe = R('tools/site/hilfe.html');
  assert.ok(hilfe.includes('Alte PowerPoint-Dateien (.ppt, .pps, .pot) öffnet PDFMy ebenfalls direkt'));
  assert.ok(!hilfe.includes('Alte .ppt-Dateien bitte in PowerPoint als .pptx speichern.'));
});
