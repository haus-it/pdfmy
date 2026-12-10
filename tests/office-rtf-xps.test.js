// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// RTF mit Formatierung und XPS mit Linien und Flächen (app-v388, Lücke K25)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const L = require('../vendor/pdf-lib.min.js');
const fontkit = require('../vendor/fontkit.umd.min.js');
const Office = require('../js/office.js');
const TP = require('../js/textpdf.js');
const T = require('../js/tools.js');

const V = f => fs.readFileSync(path.join(__dirname, '..', 'vendor', f));
const fonts = { fontkit, regular: V('DejaVuSans.ttf'), bold: V('dejavu/DejaVuSans-Bold.ttf'), mono: V('dejavu/DejaVuSansMono.ttf') };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const b = String.fromCharCode(92);   // Backslash
const latin1 = s => Uint8Array.from(s, c => c.charCodeAt(0));

// ZIP ohne Kompression (Methode 0) – reicht für XPS-Testdateien
function zipStored(files) {
  const parts = [], central = []; let off = 0;
  for (const [name, data] of Object.entries(files)) {
    const raw = typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data), nm = Buffer.from(name, 'utf8'), crc = T.crc32(raw);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(raw.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nm.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(raw.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, nm, raw); central.push(Buffer.concat([ch, nm])); off += 30 + nm.length + raw.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}

const RTF = [
  `{${b}rtf1${b}ansi${b}ansicpg1252${b}deff0{${b}fonttbl{${b}f0${b}fswiss${b}fcharset0 Arial;}{${b}f1${b}fnil${b}fcharset2 Symbol;}}`,
  `{${b}*${b}generator Test;}{${b}info{${b}title Geheim}}${b}paperw11906${b}paperh16838${b}margl1134`,
  `${b}pard${b}qc${b}b${b}fs36 Angebot${b}b0${b}fs24${b}par`,
  `${b}pard Normal {${b}b fett}, {${b}i kursiv} und {${b}ul unterstrichen}. Gr${b}'fc${b}'dfe ${b}u8364? {${b}v versteckt}${b}par`,
  `${b}par`,
  `{${b}listtext${b}pard${b}plain${b}f1 ${b}'b7${b}tab}${b}pard${b}fi-360${b}li720${b}ls1${b}ilvl0 Glasfaser${b}par`,
  `{${b}listtext${b}pard${b}plain 2.${b}tab}${b}pard${b}ls2${b}ilvl1 Zweiter Schritt${b}par`,
  `${b}pard${b}qr${b}outlinelevel1 Abschnitt${b}par`,
  `${b}trowd${b}cellx3000${b}cellx6000${b}pard${b}intbl{${b}b Leistung}${b}cell{${b}b Preis}${b}cell${b}row`,
  `${b}trowd${b}cellx3000${b}cellx6000${b}pard${b}intbl Einrichtung${b}cell 99,00 ${b}'80${b}cell${b}row`,
  `${b}pard Siehe {${b}field{${b}*${b}fldinst{HYPERLINK "https://pdfmy.de"}}{${b}fldrslt{${b}ul pdfmy.de}}}.${b}par`,
  `${b}pard{${b}*${b}shppict{${b}pict${b}pngblip${b}picwgoal1440${b}pichgoal720 ${PNG.toString('hex')}}}{${b}nonshppict{${b}pict${b}wmetafile8 0102}}${b}par`,
  `${b}pard${b}fs14 Kleingedrucktes${b}page Seite zwei}`,
].join('\r\n');

test('RTF mit Formatierung: fett, kursiv, unterstrichen, Größe, Listen, Tabelle, Link, Bild, Seite', async () => {
  const { blocks, page, font } = Office.rtfDoc(latin1(RTF));
  assert.equal(font, 'Arial');
  assert.deepEqual(page.size.map(Math.round), [595, 842]);
  assert.equal(Math.round(page.margin), 57);
  assert.deepEqual(blocks[0], { type: 'h', level: 1, text: 'Angebot' }, 'große fette Zeile = Überschrift');
  const p = blocks[1];
  assert.equal(p.text, 'Normal fett, kursiv und unterstrichen. Grüße €');
  assert.deepEqual(p.runs.filter(r => r.b || r.i || r.u), [{ t: 'fett', b: true }, { t: 'kursiv', i: true }, { t: 'unterstrichen', u: true }]);
  assert.equal(blocks[2].type, 'gap', 'Leerzeile');
  assert.deepEqual(blocks[3], { type: 'li', ordered: false, label: '•', depth: 0, text: 'Glasfaser' });
  assert.deepEqual(blocks[4], { type: 'li', ordered: true, label: '2.', depth: 1, text: 'Zweiter Schritt' });
  assert.deepEqual(blocks[5], { type: 'h', level: 2, text: 'Abschnitt' }, '\\outlinelevel');
  assert.deepEqual(blocks[6], { type: 'table', rows: [['Leistung', 'Preis'], ['Einrichtung', '99,00 €']], head: true });
  assert.deepEqual(blocks[7].runs.find(r => r.h), { t: 'pdfmy.de', u: true, h: 'https://pdfmy.de' });
  const img = blocks.find(x => x.type === 'img');
  assert.equal(img.mime, 'image/png'); assert.equal(img.w, 72); assert.equal(img.h, 36);
  assert.ok(Buffer.from(img.bytes).equals(PNG), 'Bild aus \\shppict, nicht die WMF-Ersatzdarstellung');
  assert.equal(blocks.filter(x => x.type === 'img').length, 1);
  const small = blocks.find(x => x.text === 'Kleingedrucktes');
  assert.equal(small.small, true);
  assert.equal(blocks[blocks.indexOf(small) + 1].type, 'pagebreak');
  assert.equal(blocks[blocks.length - 1].text, 'Seite zwei');
  assert.ok(!JSON.stringify(blocks).includes('versteckt') && !JSON.stringify(blocks).includes('Geheim'), 'verborgener Text und Dokumentinfo bleiben außen vor');
  // durch den Textsatz: gültige PDF mit zwei Seiten
  const pdf = await TP.build(L, { blocks, page, fonts });
  const d = await L.PDFDocument.load(pdf);
  assert.equal(d.getPageCount(), 2);
  // die einfache Textfassung bleibt unverändert verfügbar
  assert.match(Office.rtf(latin1(RTF)), /Glasfaser/);
  assert.throws(() => Office.rtfDoc(latin1('kein rtf')));
});

test('RTF: alte WordPad-Liste (\\pntext) und Tabelle ohne \\intbl', () => {
  const r = `{${b}rtf1${b}ansi{${b}pntext${b}f1${b}'B7${b}tab}{${b}*${b}pn${b}pnlvlblt${b}pnf1{${b}pntxtb${b}'B7}}Eins${b}par{${b}pntext 1)${b}tab}Zwei${b}par${b}pard A${b}cell B${b}cell${b}row${b}pard Ende}`;
  const { blocks } = Office.rtfDoc(latin1(r));
  assert.deepEqual(blocks.map(x => x.type), ['li', 'li', 'table', 'p']);
  assert.equal(blocks[1].label, '1)'); assert.equal(blocks[1].ordered, true);
  assert.deepEqual(blocks[2].rows, [['A', 'B']]);
});

const FPAGE = `<FixedPage xmlns="http://schemas.microsoft.com/xps/2005/06" xmlns:x="http://schemas.microsoft.com/xps/2005/06/resourcedictionary-key" Width="816" Height="1056">
 <FixedPage.Resources><ResourceDictionary>
  <SolidColorBrush x:Key="b1" Color="#FF0000FF"/>
  <PathGeometry x:Key="g1" Figures="M 0,0 L 10,0 L 10,10 Z" FillRule="NonZero"/>
 </ResourceDictionary></FixedPage.Resources>
 <Path Data="M 100,100 L 300,100 L 300,200 L 100,200 Z" Fill="#FFFFFF00" Stroke="#000000" StrokeThickness="2"/>
 <Canvas RenderTransform="2,0,0,2,10,20">
  <Path Data="{StaticResource g1}" Fill="{StaticResource b1}"/>
  <Path Data="M 0 50 h 40 v 10" Stroke="#80FF0000" StrokeThickness="1.5" StrokeDashArray="2 1"/>
 </Canvas>
 <Path><Path.RenderTransform><MatrixTransform Matrix="1,0,0,1,500,500"/></Path.RenderTransform>
  <Path.Fill><SolidColorBrush Color="sc#1,0,1,0" Opacity="0.5"/></Path.Fill>
  <Path.Data><PathGeometry><PathFigure StartPoint="0,0" IsClosed="true"><ArcSegment Point="100,0" Size="50,50" RotationAngle="0" IsLargeArc="false" SweepDirection="Clockwise"/><PolyLineSegment Points="100,20 0,20"/></PathFigure></PathGeometry></Path.Data>
 </Path>
 <Path Data="M 0 0 L 10 10" Fill="#00000000"/>
 <Glyphs OriginX="100" OriginY="300" FontRenderingEmSize="16" UnicodeString="Hallo XPS" Fill="#FF0000"/>
 <Path Data="M 600,600 L 700,600 L 700,700 Z"><Path.Fill><ImageBrush ImageSource="/Resources/bild.png" Viewport="600,600,100,100" ViewportUnits="Absolute" Viewbox="0,0,1,1" ViewboxUnits="Absolute"/></Path.Fill></Path>
</FixedPage>`;

test('XPS: Linien und Flächen (Path) mit Farben, Ressourcen, Transformation, Bogen, Strichelung', async () => {
  const z = zipStored({ 'Documents/1/Pages/1.fpage': FPAGE, 'Resources/bild.png': PNG });
  const [pg] = await Office.xps(z);
  assert.equal(pg.paths.length, 4, 'unsichtbare Fläche (Alpha 0) und Bildfläche entfallen');
  const [rect, res, dashed, arcP] = pg.paths;
  assert.deepEqual(rect.fill, [1, 1, 0]); assert.deepEqual(rect.stroke, [0, 0, 0]); assert.equal(rect.width, 2);
  assert.deepEqual(rect.segs, [['M', 100, 100], ['L', 300, 100], ['L', 300, 200], ['L', 100, 200], ['Z']]);
  assert.deepEqual(res.fill, [0, 0, 1]); assert.equal(res.evenOdd, false, 'FillRule NonZero');
  assert.deepEqual(res.segs[2], ['L', 30, 40], 'Canvas-Transformation 2× + Verschiebung');
  assert.equal(rect.evenOdd, true, 'XPS-Standard EvenOdd');
  assert.deepEqual(dashed.segs, [['M', 10, 120], ['L', 90, 120], ['L', 90, 140]], 'h/v relativ');
  assert.equal(dashed.fill, null); assert.equal(dashed.width, 3); assert.deepEqual(dashed.dash, [6, 3]);
  assert.ok(Math.abs(dashed.strokeOpacity - 128 / 255) < 1e-9);
  assert.deepEqual(arcP.fill, [0, 1, 0]); assert.equal(arcP.fillOpacity, 0.5);
  const c = arcP.segs.filter(s => s[0] === 'C');
  assert.equal(c.length, 2, 'Halbkreis = 2 Bézierstücke');
  assert.deepEqual(c[1].slice(5).map(Math.round), [600, 500], 'Bogen endet am Zielpunkt');
  assert.ok(Math.abs(c[0][6] - 450) < 1e-6 || Math.abs(c[0][6] - 550) < 1e-6, 'Scheitel 50 über/unter der Sehne');
  assert.equal(pg.texts[0].text, 'Hallo XPS'); assert.deepEqual(pg.texts[0].color, [1, 0, 0]);
  assert.equal(pg.images.length, 1);
  const zs = [...pg.paths, ...pg.texts, ...pg.images].map(x => x.z);
  assert.equal(new Set(zs).size, zs.length, 'eindeutige Zeichenreihenfolge');
  // Zeichnen mit pdf-lib: Fläche mit f*/B*, Linie mit S, gültige PDF
  const doc = await L.PDFDocument.create(); doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fonts.regular, { subset: true }), cs = new Set(font.getCharacterSet());
  const page = doc.addPage([pg.w * 0.75, pg.h * 0.75]), ops = [], push = page.pushOperators.bind(page);
  page.pushOperators = (...o) => { ops.push(...o.map(String)); return push(...o); };
  await Office.xpsPaint(L, doc, page, pg, { font, has: cp => cs.has(cp) });
  const s = ops.join('\n');
  assert.match(s, /^B\*$/m); assert.match(s, /^f$/m); assert.match(s, /^S$/m); assert.match(s, /^f\*$/m);
  assert.match(s, /^75 717 m$/m, 'Rechteck links oben in PDF-Koordinaten (y gespiegelt, 72/96)');
  assert.match(s, /\[4\.5 2\.25\] 0 d/, 'Strichelung');
  assert.match(s, /\/GS-?\w* gs|gs$/m, 'Deckkraft über ExtGState');
  const out = await L.PDFDocument.load(await doc.save());
  assert.equal(out.getPageCount(), 1);
});

test('XPS: Kurzschreibweise mit C, S, Q, A, relativ, F1 und Exponent', async () => {
  const f = `<FixedPage Width="100" Height="100"><Path Data="F1 m 1e1,10 c 0,10 10,10 10,0 s 10,-10 10,0 Q 40,0 50,10 A 5,5 0 0 1 60,10 z" Stroke="#000000"/><Path Data="F1 M 0,0 C 1,1 2,2 3,3" Stroke="#000"/></FixedPage>`;
  const [pg] = await Office.xps(zipStored({ '1.fpage': f }));
  assert.equal(pg.paths.length, 1, '#000 ist keine gültige XPS-Farbe → kein Strich');
  const p = pg.paths[0];
  assert.equal(p.evenOdd, false);
  assert.deepEqual(p.segs[0], ['M', 10, 10]);
  assert.deepEqual(p.segs[1], ['C', 10, 20, 20, 20, 20, 10]);
  assert.deepEqual(p.segs[2], ['C', 20, 0, 30, 0, 30, 10], 'S spiegelt den letzten Kontrollpunkt');
  assert.deepEqual(p.segs[3].slice(5), [50, 10]);
  assert.deepEqual(p.segs[p.segs.length - 2].slice(5).map(v => Math.round(v * 1e6) / 1e6), [60, 10]);
  assert.deepEqual(p.segs[p.segs.length - 1], ['Z']);
});
