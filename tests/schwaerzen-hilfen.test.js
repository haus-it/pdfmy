// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Schwärzen-Hilfen (js/schwaerzen.js, app-v388): S18 Lesezeichen/XMP/Info/Anhänge/Formularfelder prüfen, S19 Schwärzungsgrund,
// S21 Schwärzungsmarkierungen anderer Programme (/Redact) übernehmen.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.PDFLib = require('../vendor/pdf-lib.min.js');
const S = require('../js/schwaerzen.js');
const L = PDFLib, N = n => L.PDFName.of(n), hex = s => L.PDFHexString.fromText(s), enc = s => new TextEncoder().encode(s);

// Alles Lesbare einer gespeicherten PDF: Zeichenketten, Namen und entpackte Datenströme
async function everything(bytes) {
  const doc = await L.PDFDocument.load(bytes, { updateMetadata: false }), out = [];
  const visit = (o, depth = 0) => {
    if (depth > 40 || o == null) return;
    if (o instanceof L.PDFString || o instanceof L.PDFHexString) { try { out.push(o.decodeText()); } catch { out.push(o.asString?.() || ''); } }
    else if (o instanceof L.PDFName) out.push(o.decodeText());
    else if (o instanceof L.PDFStream) {
      try { out.push(new TextDecoder().decode(o instanceof L.PDFRawStream ? L.decodePDFRawStream(o).decode() : o.getContents())); } catch { /* nicht entpackbar */ }
      visit(o.dict, depth + 1);
    } else if (o instanceof L.PDFDict) for (const [k, v] of o.entries()) { out.push(k.decodeText()); if (!(v instanceof L.PDFRef)) visit(v, depth + 1); }
    else if (o instanceof L.PDFArray) for (const v of o.asArray()) if (!(v instanceof L.PDFRef)) visit(v, depth + 1);
  };
  for (const [, o] of doc.context.enumerateIndirectObjects()) visit(o);
  visit(doc.context.trailerInfo.Info && doc.context.lookup(doc.context.trailerInfo.Info));
  return { doc, text: out.join('\n') };
}

const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" pdf:Keywords="Geheimname; 77341">
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">Mahnung Hans Geheimname &amp; Co</rdf:li></rdf:Alt></dc:title>
<dc:description><![CDATA[Kunde <Geheimname>]]></dc:description><dc:creator><rdf:Seq><rdf:li>Erika Muster</rdf:li></rdf:Seq></dc:creator>
</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

async function sample() {
  const doc = await L.PDFDocument.create({ updateMetadata: false }), ctx = doc.context;
  const page = doc.addPage([595, 842]);
  doc.setTitle('Mahnung Hans Geheimname'); doc.setSubject('Rechnung'); doc.setAuthor('Geheimname GmbH'); doc.setKeywords(['Geheimname; 77341; Rechnung']);
  doc.catalog.set(N('Metadata'), ctx.register(ctx.flateStream(enc(XMP), { Type: 'Metadata', Subtype: 'XML' })));
  // Lesezeichen
  const o = ctx.nextRef(), i1 = ctx.nextRef(), i2 = ctx.nextRef(), i3 = ctx.nextRef();
  ctx.assign(i1, ctx.obj({ Title: hex('Brief an Herrn Geheimname'), Parent: o, Next: i2, First: i3, Last: i3, Count: 1, Dest: [page.ref, 'Fit'] }));
  ctx.assign(i3, ctx.obj({ Title: hex('Anlage Hans'), Parent: i1, Dest: [page.ref, 'Fit'] }));
  ctx.assign(i2, ctx.obj({ Title: hex('Anlagen'), Parent: o, Prev: i1, Dest: [page.ref, 'Fit'] }));
  ctx.assign(o, ctx.obj({ Type: 'Outlines', First: i1, Last: i2, Count: 3 }));
  doc.catalog.set(N('Outlines'), o);
  // Dateianhänge
  await doc.attach(enc('Kunde: Hans Geheimname, Kd.-Nr. 77341'), 'notiz.txt', { mimeType: 'text/plain' });
  await doc.attach(enc('<?xml version="1.0"?><rsm:Invoice xmlns:rsm="urn:x"><ram:Name>M&#252;ller &amp; Geheimname GmbH</ram:Name></rsm:Invoice>'), 'factur-x.xml', { mimeType: 'text/xml' });
  await doc.attach(enc('<?xml version="1.0"?><x><cbc:Name>Kunde</cbc:Name></x>'), 'harmlos.xml', { mimeType: 'text/xml' });
  await doc.attach(enc('%PDF-1.7\n1 0 obj<</Length 9/Filter/FlateDecode>>stream\nxxxxxxxxx\nendstream endobj'), 'anlage.pdf', { mimeType: 'application/pdf' });
  await doc.attach(enc('nichts Besonderes'), 'liesmich.txt', { mimeType: 'text/plain' });
  await doc.attach(enc('nichts Besonderes'), 'Geheimname.txt', { mimeType: 'text/plain', description: 'Akte' });
  // Formularfelder
  const form = doc.getForm();
  const tf = form.createTextField('kunde'); tf.setText('Hans Geheimname'); tf.addToPage(page, { x: 50, y: 700, width: 220, height: 20 });
  tf.acroField.dict.set(N('TU'), hex('Name (z. B. Geheimname)'));
  const dd = form.createDropdown('firma'); dd.addOptions(['Geheimname GmbH', 'Andere AG']); dd.select('Geheimname GmbH'); dd.addToPage(page, { x: 50, y: 650, width: 220, height: 20 });
  const ok = form.createTextField('betrag'); ok.setText('120,00 EUR'); ok.addToPage(page, { x: 50, y: 600, width: 220, height: 20 });
  // Kommentar
  page.node.addAnnot(ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Text', Rect: [300, 300, 320, 320], Contents: hex('Herrn Geheimname anrufen'), T: hex('Erika') })));
  return doc;
}

test('S18: Lesezeichen, XMP, Info, Anhänge, Formularfelder und Kommentare ohne geschwärzten Begriff', async () => {
  const doc = await sample();
  const red = S.termSet(['Hans Geheimname']);
  assert.deepEqual([...red].sort(), ['geheimname', 'hans']);
  const res = await S.scrubPdf(doc, red);
  const { doc: back, text } = await everything(await doc.save());
  assert.doesNotMatch(text, /geheimname/i, 'nirgends mehr in der Datei');
  assert.doesNotMatch(text, /\bHans\b/, 'auch der Vorname nicht');
  // Erscheinungsbild der Felder schreibt den Text als Hex-Folge („Geheimname“ = 47656865696D6E616D65): alte Fassung ist mit weg
  assert.doesNotMatch(text, /47656865696D6E616D65/i, 'altes Erscheinungsbild entfernt');
  assert.match((await everything(await (await sample()).save())).text, /47656865696D6E616D65/i, 'Gegenprobe: ohne Prüfung steht er drin');
  // Info und XMP gleich maskiert (PDF/A verlangt gleiche Angaben)
  assert.equal(back.getTitle(), 'Mahnung [geschwärzt]');
  assert.equal(back.getAuthor(), '[geschwärzt] GmbH');
  assert.equal(back.getSubject(), 'Rechnung', 'Unverfängliches bleibt');
  assert.match(back.getKeywords(), /77341/);
  assert.match(text, /<rdf:li xml:lang="x-default">Mahnung \[geschwärzt\] &amp; Co<\/rdf:li>/);
  assert.match(text, /pdf:Keywords="\[geschwärzt\]; 77341"/);
  assert.match(text, /xmlns:dc="http:\/\/purl\.org\/dc\/elements\/1\.1\/"/, 'Namensräume unverändert');
  assert.match(text, /Erika Muster/);
  // Lesezeichen behalten ihr Ziel, nur der Titel ändert sich
  const ol = back.catalog.lookup(N('Outlines')), first = ol.lookup(N('First'));
  assert.equal(first.lookup(N('Title')).decodeText(), 'Brief an Herrn [geschwärzt]');
  assert.equal(first.lookup(N('First')).lookup(N('Title')).decodeText(), 'Anlage [geschwärzt]');
  assert.equal(first.lookup(N('Next')).lookup(N('Title')).decodeText(), 'Anlagen');
  // Anhänge: mit Treffer weg, harmlose bleiben, unlesbare werden gemeldet
  const names = []; const ns = back.catalog.lookup(N('Names')).lookup(N('EmbeddedFiles')).lookup(N('Names'));
  for (let k = 0; k < ns.size(); k += 2) names.push(ns.lookup(k).decodeText());
  assert.deepEqual(names.sort(), ['anlage.pdf', 'harmlos.xml', 'liesmich.txt']);
  assert.ok(res.remaining.some(r => r.area === 'Dateianhang' && r.item === 'anlage.pdf' && /nicht prüfbar/.test(r.reason)));
  assert.equal(res.changed.filter(c => c.area === 'Dateianhang').length, 3);
  assert.ok(res.changed.some(c => c.area === 'Dateianhang' && c.item === '[geschwärzt].txt'), 'Name im Bericht maskiert');
  // Formular: Wert ersetzt, Erscheinungsbild neu, unberührtes Feld bleibt
  const f = back.getForm();
  assert.equal(f.getTextField('kunde').getText(), '[geschwärzt]');
  assert.equal(f.getTextField('betrag').getText(), '120,00 EUR');
  assert.deepEqual(f.getDropdown('firma').getSelected(), ['[geschwärzt] GmbH']);
  assert.deepEqual(f.getDropdown('firma').getOptions(), ['[geschwärzt] GmbH', 'Andere AG']);
  assert.equal(back.catalog.lookup(N('AcroForm')).get(N('NeedAppearances')), L.PDFBool.True);
  // Kommentar
  assert.match(text, /Herrn \[geschwärzt\] anrufen/);
  // Meldung
  const msg = S.summary(res);
  assert.match(msg, /^Geschwärzte Begriffe auch entfernt aus: Dokumenteigenschaften \(\d\), XMP-Metadaten, Lesezeichen, Dateianhang \(3\)/);
  assert.match(msg, /Bitte prüfen: Dateianhang „anlage\.pdf“ – Inhalt nicht prüfbar/);
});

test('S18: PDF/A ohne NeedAppearances, unlesbare Anhänge auf Wunsch entfernen, ohne Schwärzung keine Änderung', async () => {
  const doc = await sample();
  const res = await S.scrubPdf(doc, new Set(['geheimname']), { pdfa: true, dropUnreadable: true });
  assert.equal(doc.catalog.lookup(N('AcroForm')).get(N('NeedAppearances')), undefined);
  assert.ok(res.changed.some(c => c.item === 'anlage.pdf' && /nicht prüfbar/.test(c.action)));
  assert.ok(!res.remaining.some(r => r.area === 'Dateianhang'));
  const d2 = await sample(), before = (await d2.save()).length;
  const r2 = await S.scrubPdf(d2, new Set());
  assert.deepEqual(r2, { changed: [], remaining: [] });
  assert.equal((await d2.save()).length, before);
});

test('S18: Maskieren wie die Briefdaten-Prüfung – Füllwörter zählen nicht, zerlegte Umlaute werden erkannt', () => {
  const red = S.termSet(['Herr Müller', 'IBAN DE12', 'der']);
  assert.ok(red.has('müller') && red.has('de12') && !red.has('der'));
  assert.equal(S.mask('Brief an Herrn Müller, IBAN DE12 3456', red), 'Brief an Herrn [geschwärzt], [geschwärzt] 3456');
  assert.equal(S.mask('Müller', red), '[geschwärzt]', 'NFD-Umlaut');
  assert.equal(S.mask('der Müllermeister', red), 'der Müllermeister', 'nur ganze Wörter');
  assert.equal(S.leaks('nur Rechnung', red), false);
  assert.equal(S.maskXml('<a b="Müller" xmlns:m="http://Müller.example/">Müller &amp; Söhne</a>', red).xml, '<a b="[geschwärzt]" xmlns:m="http://Müller.example/">[geschwärzt] &amp; Söhne</a>');
  assert.equal(S.fileText('a.xml', enc('<x><cbc:Name>Kunde</cbc:Name></x>')).includes('Name'), false, 'Elementnamen zählen nicht');
  assert.equal(S.fileText('bild.png', enc('Müller')), null);
  assert.equal(S.fileText('daten.csv', new Uint8Array([0x4d, 0xfc, 0x6c, 0x6c, 0x65, 0x72])), 'Müller', 'Windows-1252');
});

test('S19: Schwärzungsgrund passt in die Fläche, wird gekürzt oder entfällt', () => {
  const m = (t, s) => t.length * s * 0.6;
  assert.deepEqual(S.labelFit('§ 5 IFG', 200, 20, m), { text: '§ 5 IFG', size: 14 });
  const small = S.labelFit('§ 5 IFG', 40, 20, m); assert.ok(small.size < 14 && small.size >= 5 && m(small.text, small.size) <= 40 * 0.84 + 1e-9);
  const cut = S.labelFit('Betriebs- und Geschäftsgeheimnis', 50, 20, m); assert.match(cut.text, /…$/); assert.equal(cut.size, 5);
  assert.equal(S.labelFit('§ 5 IFG', 200, 5, m), null, 'zu niedrig: ohne Text');
  assert.equal(S.labelFit('  ', 200, 20, m), null);
  assert.equal(S.cleanLabel(' § 5\n IFG '), '§ 5 IFG');
  assert.ok(S.REASONS.includes('§ 5 IFG') && S.REASONS.includes('Datenschutz'));
  // Zeichnen: weiße Schrift, nur innerhalb der Fläche
  const calls = [], ctx = { save: () => calls.push('save'), restore: () => calls.push('restore'), beginPath() {}, rect: (...a) => calls.push(['rect', ...a]), clip: () => calls.push('clip'),
    measureText: t => ({ width: t.length * 6 }), fillText: (...a) => calls.push(['text', ...a]) };
  assert.equal(S.drawLabel(ctx, { x: 0.1, y: 0.5, w: 0.5, h: 0.05, label: 'Datenschutz' }, 1000, 1000), true);
  assert.deepEqual(calls.find(c => c[0] === 'rect'), ['rect', 100, 500, 500, 50]);
  assert.deepEqual(calls.find(c => c[0] === 'text'), ['text', 'Datenschutz', 350, 525]);
  assert.equal(ctx.fillStyle, '#fff');
  assert.equal(S.drawLabel(ctx, { x: 0, y: 0, w: 1, h: 1 }, 10, 10), false, 'ohne Grund nichts');
});

test('S21: Schwärzungsmarkierungen (/Redact) aus Acrobat lesen, übernehmen und entfernen', async () => {
  const doc = await L.PDFDocument.create(), ctx = doc.context;
  doc.addPage([600, 800]); const p2 = doc.addPage([600, 800]);
  const pop = ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Popup', Rect: [0, 0, 10, 10] }));
  p2.node.addAnnot(ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Redact', Rect: [90, 590, 410, 630], Popup: pop, OverlayText: hex('§ 5 IFG'),
    QuadPoints: [100, 620, 400, 620, 100, 600, 400, 600, 100, 610, 250, 610, 100, 595, 250, 595] })));
  p2.node.addAnnot(pop);
  p2.node.addAnnot(ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Redact', Rect: [500, 100, 300, 50] })));
  p2.node.addAnnot(ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 20, 20], Contents: hex('bleibt') })));
  const lib = await L.PDFDocument.load(await doc.save());
  const marks = S.readRedacts(lib);
  assert.deepEqual([...marks.keys()], [1]);
  const [m1, m2] = marks.get(1);
  assert.equal(m1.quads.length, 16); assert.equal(m1.label, '§ 5 IFG'); assert.equal(m2.quads.length, 0);
  // pdf.js-Ansicht ohne Drehung: y nach unten
  const toView = (x, y) => [x, 800 - y];
  const c1 = S.toCovers(m1, toView, 600, 800), c2 = S.toCovers(m2, toView, 600, 800);
  assert.equal(c1.length, 2, 'je Zeile eine Fläche');
  const r = v => Math.round(v * 1000) / 1000;
  assert.deepEqual(c1.map(c => [r(c.x), r(c.y), r(c.w), r(c.h)]), [[r(100 / 600), r(180 / 800), r(300 / 600), r(20 / 800)], [r(100 / 600), r(190 / 800), r(150 / 600), r(15 / 800)]]);
  assert.ok(c1.every(c => c.type === 'rd' && c.label === '§ 5 IFG' && c.from === 'redact'));
  assert.deepEqual(c2.map(c => [r(c.x), r(c.y), r(c.w), r(c.h)]), [[r(300 / 600), r(700 / 800), r(200 / 600), r(50 / 800)]], 'ohne QuadPoints: Rect (Ecken vertauscht)');
  assert.equal(c2[0].label, undefined);
  // gedrehte Ansicht (90°): pdf.js-Umrechnung wird einfach benutzt
  const rot = S.toCovers(m2, (x, y) => [y, x], 800, 600);
  assert.deepEqual(rot.map(c => [r(c.x), r(c.y)]), [[r(50 / 800), r(300 / 600)]]);
  assert.equal(S.dropRedacts(lib), 3, 'zwei Markierungen und ihr Kommentarfenster');
  assert.equal(lib.getPages()[1].node.Annots().size(), 1, 'andere Kommentare bleiben');
  assert.equal(S.readRedacts(lib).size, 0);
});
