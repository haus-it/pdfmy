// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const L = require('../vendor/pdf-lib.min.js');
const fontkit = require('../vendor/fontkit.umd.min.js');
const Office = require('../js/office.js');
const TP = require('../js/textpdf.js');
const T = require('../js/tools.js');

// ZIP wie aus Word/Excel: Einträge mit Deflate (Methode 8)
async function zipDeflate(files) {
  const enc = s => typeof s === 'string' ? new TextEncoder().encode(s) : s, parts = [], central = []; let off = 0;
  for (const [name, data] of Object.entries(files)) {
    const raw = enc(data), comp = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const nm = new TextEncoder().encode(name), crc = T.crc32(raw);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nm.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, nm, comp); central.push(Buffer.concat([ch, nm])); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';
const p = (inner, ppr = '') => `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${inner}</w:p>`;
const r = (t, rpr = '') => `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space="preserve">${t}</w:t></w:r>`;
async function sampleDocx() {
  const body = [
    p(r('Angebot Nr. 4711'), '<w:pStyle w:val="berschrift1"/>'),
    p(r('Mentor GmbH · Paderborn'), '<w:jc w:val="center"/>'),
    p(r('Sehr geehrte Damen und Herren, ') + r('vielen Dank') + r(' für Ihre Anfrage &amp; Ihr Vertrauen.')),
    p(r('Wichtig:', '<w:b/>') + r(' bitte bis 15.11. bestätigen.', '<w:b/>')),
    p(r('Glasfaser'), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'),
    p(r('Cloud-Telefonie'), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'),
    p(r('Erster Schritt'), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>'),
    p(r('Zweiter Schritt'), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>'),
    `<w:tbl><w:tr><w:trPr><w:tblHeader/></w:trPr><w:tc>${p(r('Pos'))}</w:tc><w:tc>${p(r('Leistung'))}</w:tc><w:tc>${p(r('Preis'))}</w:tc></w:tr><w:tr><w:tc>${p(r('1'))}</w:tc><w:tc>${p(r('Einrichtung'))}</w:tc><w:tc>${p(r('99,00 €'))}</w:tc></w:tr></w:tbl>`,
    p('<w:r><w:drawing><wp:inline><wp:extent cx="1270000" cy="635000"/><a:graphic><a:graphicData><a:blip r:embed="rIdImg1"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>', '<w:jc w:val="right"/>'),
    p(r('Versteckt', '<w:vanish/>') + r('Gelöscht?') + '<w:del><w:r><w:delText>weg</w:delText></w:r></w:del>'),
    p('<w:r><w:br w:type="page"/></w:r>'),
    p(r('Seite zwei') + '<w:r><w:tab/></w:r>' + r('mit Tab')),
    '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:left="1440" w:right="1440" w:top="1440" w:bottom="1440"/></w:sectPr>',
  ].join('');
  return zipDeflate({
    '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}</w:body></w:document>`,
    'word/styles.xml': `<w:styles ${W}><w:style w:type="paragraph" w:styleId="berschrift1"><w:name w:val="heading 1"/></w:style></w:styles>`,
    'word/numbering.xml': `<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`,
    'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdImg1" Type="image" Target="media/image1.png"/></Relationships>',
    'word/media/image1.png': PNG,
  });
}
const V = p => fs.readFileSync(path.join(__dirname, '..', 'vendor', p));
const fonts = { fontkit, regular: V('DejaVuSans.ttf'), bold: V('dejavu/DejaVuSans-Bold.ttf'), mono: V('dejavu/DejaVuSansMono.ttf') };
// PDF über die Standardeingabe statt Zwischendatei im Temp-Ordner (dort verschwand sie beim Deploy-Testlauf gelegentlich)
const pdfText = bytes => execFileSync('python', ['-I', '-c', 'import io,pypdf,sys;sys.stdout.reconfigure(encoding="utf-8");r=pypdf.PdfReader(io.BytesIO(sys.stdin.buffer.read()),strict=True);print(len(r.pages));print("\\n".join(p.extract_text() for p in r.pages))'], { input: Buffer.from(bytes), maxBuffer: 64 << 20 }).toString();

test('Word: Überschrift, Ausrichtung, fett, Listen, Tabelle, Bild, Seitenumbruch, Seitenformat', async () => {
  const { blocks, page } = await Office.docx(await sampleDocx());
  const kinds = blocks.map(b => b.type + (b.level || '') + (b.ordered ? 'o' : '') + (b.bold ? 'B' : '') + (b.align ? '@' + b.align : ''));
  assert.deepEqual(kinds, ['h1', 'p@center', 'p', 'pB', 'li', 'li', 'lio', 'lio', 'table', 'img@right', 'p', 'pagebreak', 'p']);
  assert.equal(blocks[2].text, 'Sehr geehrte Damen und Herren, vielen Dank für Ihre Anfrage & Ihr Vertrauen.');
  assert.deepEqual(blocks.filter(b => b.type === 'li').map(b => b.label), ['•', '•', '1.', '2.']);
  assert.deepEqual(blocks[8].rows, [['Pos', 'Leistung', 'Preis'], ['1', 'Einrichtung', '99,00 €']]); assert.equal(blocks[8].head, true);
  assert.equal(blocks[9].mime, 'image/png'); assert.equal(blocks[9].w, 100); assert.equal(blocks[9].h, 50);
  assert.equal(blocks[10].text, 'Gelöscht?');   // versteckter und gelöschter Text entfällt
  assert.equal(blocks[12].text, 'Seite zwei\tmit Tab');
  assert.deepEqual(page.size, [612, 792]); assert.equal(page.margin, 72);   // US-Letter aus der Datei
  const pdf = await TP.build(L, { blocks, page, title: 'angebot', fonts });
  const t = pdfText(pdf);
  assert.match(t, /^2\r?\n/);
  for (const w of ['Angebot Nr. 4711', 'Mentor GmbH', 'Wichtig:', 'Glasfaser', 'Erster Schritt', 'Einrichtung', '99,00 €', 'Seite zwei']) assert.ok(t.includes(w), w);
  const d = await L.PDFDocument.load(pdf); assert.deepEqual(Object.values(d.getPage(0).getSize()).map(Math.round), [612, 792]);
});

test('Excel: Text, Zahlen, Datum, mehrere Blätter', async () => {
  const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const x = await zipDeflate({
    'xl/workbook.xml': `<workbook ${S}><sheets><sheet name="Rechnungen" sheetId="1" r:id="rId1"/><sheet name="Leer" sheetId="2" r:id="rId2"/><sheet name="Geheim" sheetId="3" state="hidden" r:id="rId3"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>',
    'xl/sharedStrings.xml': `<sst ${S}><si><t>Kunde</t></si><si><t>Betrag</t></si><si><t>Datum</t></si><si><r><t>Müller </t></r><r><t>GmbH</t></r></si></sst>`,
    'xl/styles.xml': `<styleSheet ${S}><numFmts><numFmt numFmtId="164" formatCode="#,##0.00 &quot;€&quot;"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="10"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet ${S}><sheetData><row r="1"><c r="B1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c><c r="D1" t="s"><v>2</v></c></row><row r="2"><c r="B2" t="s"><v>3</v></c><c r="C2" s="2"><v>1250.5</v></c><c r="E2" s="3"><v>0.19</v></c><c r="D2" s="1"><v>46325</v></c></row><row r="3"><c r="B3" t="inlineStr"><is><t>Schmidt</t></is></c><c r="C3"><f>C2*2</f><v>2501</v></c></row></sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet ${S}><sheetData/></worksheet>`,
    'xl/worksheets/sheet3.xml': `<worksheet ${S}><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>geheim</t></is></c></row></sheetData></worksheet>`,
  });
  const { blocks } = await Office.xlsx(x);
  assert.equal(blocks.length, 1);   // leeres und verstecktes Blatt entfallen, Überschrift nur bei mehreren Blättern
  assert.deepEqual(blocks[0].rows, [['Kunde', 'Betrag', 'Datum', ''], ['Müller GmbH', '1.250,50 €', '30.10.2026', '19,00 %'], ['Schmidt', '2501', '', '']]);   // Standardformat: ohne Tausenderpunkt wie Excel (Messung 24.11.2026)
});

test('Keine Office-Datei: verständlicher Fehler', async () => {
  await assert.rejects(Office.docx(new Uint8Array([1, 2, 3])), /Keine gültige Office-Datei/);
  await assert.rejects(Office.docx(await zipDeflate({ 'a.txt': 'x' })), /Keine Word-Datei/);
});

const ODF = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"';
test('OpenDocument-Text: Überschrift, Ausrichtung, fett, Listen, Tabelle, Bild, Leerzeichen-Elemente', async () => {
  const content = `<office:document-content ${ODF}><office:automatic-styles>
    <style:style style:name="P1" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/></style:style>
    <style:style style:name="T1" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style>
    <text:list-style style:name="L1"><text:list-level-style-number text:level="1"/></text:list-style></office:automatic-styles>
    <office:body><office:text>
      <text:h text:outline-level="1">Vereinssatzung</text:h>
      <text:p text:style-name="P1">Fassung 2026</text:p>
      <text:p>Der Verein<text:s text:c="2"/>heißt<text:tab/>„Mentor e.&#x202F;V.“</text:p>
      <text:p><text:span text:style-name="T1">Alles fett</text:span></text:p>
      <text:list><text:list-item><text:p>Punkt A</text:p></text:list-item><text:list-item><text:p>Punkt B</text:p></text:list-item></text:list>
      <text:list text:style-name="L1"><text:list-item><text:p>Erstens</text:p></text:list-item></text:list>
      <table:table><table:table-header-rows><table:table-row><table:table-cell><text:p>Amt</text:p></table:table-cell><table:table-cell><text:p>Name</text:p></table:table-cell></table:table-row></table:table-header-rows>
        <table:table-row><table:table-cell><text:p>Vorsitz</text:p></table:table-cell><table:table-cell><text:p>Anna</text:p></table:table-cell><table:table-cell table:number-columns-repeated="1000"/></table:table-row></table:table>
      <text:p><draw:frame svg:width="2cm" svg:height="1cm"><draw:image xlink:href="Pictures/logo.png"/></draw:frame></text:p>
    </office:text></office:body></office:document-content>`;
  const styles = `<office:document-styles ${ODF}><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-left="2.5cm"/></style:page-layout></office:automatic-styles></office:document-styles>`;
  const z = await zipDeflate({ mimetype: 'application/vnd.oasis.opendocument.text', 'content.xml': content, 'styles.xml': styles, 'Pictures/logo.png': PNG });
  const { blocks, page } = await Office.odt(z);
  assert.deepEqual(blocks.map(b => b.type + (b.level || '') + (b.ordered ? 'o' : '') + (b.bold ? 'B' : '') + (b.align && b.type === 'p' ? '@' + b.align : '')), ['h1', 'p@center', 'p', 'pB', 'li', 'li', 'lio', 'table', 'img']);
  assert.equal(blocks[2].text, 'Der Verein  heißt\t„Mentor e. V.“');
  assert.deepEqual(blocks[7].rows, [['Amt', 'Name'], ['Vorsitz', 'Anna']]); assert.equal(blocks[7].head, true);
  assert.equal(Math.round(blocks[8].w), 57); assert.equal(Math.round(page.size[0]), 595); assert.equal(Math.round(page.margin), 71);
  const pdf = await TP.build(L, { blocks, page, fonts });
  const t = pdfText(pdf); for (const w of ['Vereinssatzung', 'Fassung 2026', 'Punkt B', 'Erstens', 'Vorsitz']) assert.ok(t.includes(w), w);
});

test('OpenDocument-Tabelle: Werte, Währung, Prozent, Datum, wiederholte Zeilen/Spalten', async () => {
  const content = `<office:document-content ${ODF}><office:body><office:spreadsheet><table:table table:name="Kasse">
    <table:table-row><table:table-cell office:value-type="string"><text:p>Posten</text:p></table:table-cell><table:table-cell office:value-type="string"><text:p>Betrag</text:p></table:table-cell><table:table-cell office:value-type="string"><text:p>Anteil</text:p></table:table-cell><table:table-cell office:value-type="string"><text:p>Datum</text:p></table:table-cell><table:table-cell table:number-columns-repeated="16380"/></table:table-row>
    <table:table-row><table:table-cell office:value-type="string"><text:p>Beitrag</text:p></table:table-cell><table:table-cell office:value-type="currency" office:value="1250.5"><text:p>1.250,50 €</text:p></table:table-cell><table:table-cell office:value-type="percentage" office:value="0.19"><text:p>19 %</text:p></table:table-cell><table:table-cell office:value-type="date" office:date-value="2026-10-21"><text:p>21.10.26</text:p></table:table-cell></table:table-row>
    <table:table-row table:number-rows-repeated="1048570"><table:table-cell table:number-columns-repeated="16384"/></table:table-row>
  </table:table></office:spreadsheet></office:body></office:document-content>`;
  const z = await zipDeflate({ mimetype: 'application/vnd.oasis.opendocument.spreadsheet', 'content.xml': content });
  const { blocks } = await Office.ods(z);
  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0].rows, [['Posten', 'Betrag', 'Anteil', 'Datum'], ['Beitrag', '1.250,50 €', '19 %', '21.10.2026']]);
  await assert.rejects(Office.ods(await zipDeflate({ mimetype: 'application/vnd.oasis.opendocument.text', 'content.xml': content })), /Keine OpenDocument-Tabelle/);
});

test('EPUB: Titel, Kapitel mit Seitenwechsel, Überschriften, Absätze mit Zeilenumbruch, Liste, Tabelle, Bild', async () => {
  const x = (body, t = 'K') => `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${t}</title><style>p{}</style></head><body>${body}</body></html>`;
  const z = await zipDeflate({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf': '<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Vereinschronik</dc:title></metadata><manifest><item id="c1" href="text/kap1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="text/kap2.xhtml" media-type="application/xhtml+xml"/><item id="css" href="s.css" media-type="text/css"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>',
    'OEBPS/text/kap1.xhtml': x('<h1>Gründung</h1><p>Der Verein wurde<br/>1921 gegründet &amp; wuchs.</p><div><p>Im Container</p></div><ul><li>Fußball</li><li>Tennis<ul><li>Halle</li></ul></li></ul>'),
    'OEBPS/text/kap2.xhtml': x('<h2>Heute</h2><table><tr><th>Jahr</th><th>Mitglieder</th></tr><tr><td>2026</td><td>412</td></tr></table><p><img src="../img/logo.png" alt="Logo"/></p>'),
    'OEBPS/img/logo.png': PNG,
  });
  const { blocks, page, title } = await Office.epub(z);
  assert.equal(title, 'Vereinschronik');
  assert.deepEqual(blocks.map(b => b.type + (b.level || '') + (b.depth ? 'd' + b.depth : '')), ['h1', 'h2', 'p', 'p', 'li', 'li', 'lid1', 'pagebreak', 'h3', 'table', 'img']);
  assert.equal(blocks[2].text, 'Der Verein wurde\n1921 gegründet & wuchs.');
  assert.deepEqual(blocks[9].rows, [['Jahr', 'Mitglieder'], ['2026', '412']]);
  assert.equal(Math.round(page.size[0]), 420);   // A5
  const pdf = await TP.build(L, { blocks, page, fonts });
  const t = pdfText(pdf); for (const w of ['Vereinschronik', 'Gründung', 'Fußball', 'Halle', 'Mitglieder']) assert.ok(t.includes(w), w);
  await assert.rejects(Office.epub(await zipDeflate({ 'a.txt': 'x' })), /Keine EPUB-Datei/);
});

test('Word: Kopfzeile mit Logo, Fußzeile mit Seitenzahl auf jeder Seite, fett und kursiv im Satz', async () => {
  const body = p(r('Sehr geehrte ') + r('Frau Müller', '<w:b/>') + r(', das ist ') + r('wichtig', '<w:i/>') + r('.'))
    + p('<w:r><w:br w:type="page"/></w:r>') + p(r('Zweite Seite'))
    + '<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="2268" w:bottom="1701" w:left="1418" w:right="1134" w:header="709" w:footer="709"/></w:sectPr>';
  const hdr = `<w:hdr ${W}>${p(r('Mentor GmbH · Paderborn'), '<w:jc w:val="right"/>')}${p('<w:r><w:drawing><wp:inline><wp:extent cx="635000" cy="317500"/><a:graphic><a:graphicData><a:blip r:embed="rIdLogo"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>')}</w:hdr>`;
  const ftr = `<w:ftr ${W}>${p(r('Seite ') + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>9</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>' + r(' von ') + '<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>9</w:t></w:r></w:fldSimple>', '<w:jc w:val="center"/>')}</w:ftr>`;
  const z = await zipDeflate({
    'word/document.xml': `<w:document ${W}><w:body>${body}</w:body></w:document>`,
    'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdH" Type="header" Target="header1.xml"/><Relationship Id="rIdF" Type="footer" Target="footer1.xml"/></Relationships>',
    'word/header1.xml': hdr, 'word/footer1.xml': ftr,
    'word/_rels/header1.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLogo" Type="image" Target="media/logo.png"/></Relationships>',
    'word/media/logo.png': PNG,
  });
  const { blocks, page } = await Office.docx(z);
  assert.deepEqual(blocks[0].runs.map(x => x.t + (x.b ? '[b]' : '') + (x.i ? '[i]' : '')), ['Sehr geehrte ', 'Frau Müller[b]', ', das ist ', 'wichtig[i]', '.']);
  assert.equal(page.header.length, 2); assert.equal(page.header[1].type, 'img');
  assert.equal(page.footer[0].text, 'Seite {PAGE} von {NUMPAGES}');
  assert.equal(Math.round(page.top), 113); assert.equal(Math.round(page.bottom), 85);
  const pdf = await TP.build(L, { blocks, page, fonts: { ...fonts, italic: V('dejavu/DejaVuSans-Oblique.ttf'), boldItalic: V('dejavu/DejaVuSans-BoldOblique.ttf') } });
  const t = pdfText(pdf);
  assert.match(t, /^2\r?\n/);
  assert.equal((t.match(/Mentor GmbH · Paderborn/g) || []).length, 2, 'Kopfzeile auf beiden Seiten');
  assert.ok(t.includes('Seite 1 von 2') && t.includes('Seite 2 von 2'), 'Seitenzahlen: ' + t);
  assert.ok(/Sehr geehrte\s*Frau Müller\s*,\s*das ist\s*wichtig\s*\./.test(t), 'Satz vollständig');   // pypdf trennt beim Schnittwechsel
  const d = await L.PDFDocument.load(pdf);
  const fontsUsed = new Set(); for (const [, o] of d.context.enumerateIndirectObjects()) { const bf = o?.get?.(L.PDFName.of('BaseFont')); if (bf) fontsUsed.add(String(bf).replace(/^\/[A-Z]{6}\+/, '/')); }
  assert.ok([...fontsUsed].some(x => /Bold/.test(x)) && [...fontsUsed].some(x => /Oblique/.test(x)), 'fett und kursiv eingebettet: ' + [...fontsUsed]);
});

test('Word: Tabelle mit Spaltenbreiten aus dem Raster, fetter Kopfzeile und Ausrichtung wie im Original', async () => {
  const tc = (t, ppr = '', rpr = '') => `<w:tc>${p(r(t, rpr), ppr)}</w:tc>`;
  const tbl = '<w:tbl><w:tblGrid><w:gridCol w:w="1000"/><w:gridCol w:w="3000"/><w:gridCol w:w="2000"/></w:tblGrid>'
    + `<w:tr>${tc('Pos', '', '<w:b/>')}${tc('Leistung', '', '<w:b/>')}${tc('Preis', '', '<w:b/>')}</w:tr>`
    + `<w:tr>${tc('1')}${tc('Einrichtung')}${tc('450,00 €', '<w:jc w:val="right"/>')}</w:tr></w:tbl>`;
  const z = await zipDeflate({ 'word/document.xml': `<w:document ${W}><w:body>${tbl}</w:body></w:document>` });
  const { blocks } = await Office.docx(z);
  const t = blocks.find(b => b.type === 'table');
  assert.equal(t.head, true, 'fette erste Zeile = Kopfzeile');
  assert.deepEqual(t.widths.map(w => Math.round(w * 6)), [1, 3, 2]);
  assert.deepEqual(t.aligns[1], ['left', 'left', 'right']);
  const pdf = await TP.build(L, { blocks, fonts });
  assert.ok(pdfText(pdf).includes('450,00 €'));
});

test('RTF: Text, Sonderzeichen, Tabellen der Datei werden übersprungen', () => {
  const bs = String.fromCharCode(92);
  const r = `{${bs}rtf1${bs}ansi${bs}ansicpg1252{${bs}fonttbl{${bs}f0 Arial;}}{${bs}*${bs}generator X}Gr${bs}'fc${bs}'dfe ${bs}u8364? {${bs}b fett}${bs}par Zeile 2}`;
  assert.equal(Office.rtf(new TextEncoder().encode(r)), 'Grüße € fett\n\nZeile 2');
  assert.throws(() => Office.rtf(new TextEncoder().encode('kein rtf')));
});

test('ZIP und CBZ: öffnbare Dateien in natürlicher Reihenfolge, Systemdateien und Archive im Archiv bleiben liegen', async () => {
  const z = await zipDeflate({ 'Heft/Seite 10.jpg': PNG, 'Heft/Seite 2.png': PNG, 'Heft/Seite 1.png': PNG, 'ComicInfo.xml': '<ComicInfo/>', '__MACOSX/Heft/._Seite 1.png': PNG, '.DS_Store': 'x', 'innen.zip': 'PK', 'Rechnung.pdf': '%PDF-1.4', 'leer/': '' });
  const comic = await Office.archive(z, { comic: true });
  assert.deepEqual(comic.map(f => f.name), ['Seite 1.png', 'Seite 2.png', 'Seite 10.jpg']);
  assert.equal(comic[2].type, 'image/jpeg');
  assert.deepEqual([...comic[0].data], [...PNG]);
  const all = await Office.archive(z);
  assert.deepEqual(all.map(f => f.path), ['ComicInfo.xml', 'Heft/Seite 1.png', 'Heft/Seite 2.png', 'Heft/Seite 10.jpg', 'Rechnung.pdf']);
});

test('ZIP: Schutz vor ZIP-Bomben und verschlüsselten Archiven', async () => {
  const many = {}; for (let i = 0; i < 2001; i++) many[`b${i}.png`] = PNG;
  await assert.rejects(Office.archive(await zipDeflate(many)), /höchstens 2000/);
  const big = await zipDeflate({ 'a.png': PNG }); big.set([0xff, 0xff, 0xff, 0x7f], big.length - 22 - 46 - 5 + 24);   // ausgepackte Größe im Verzeichnis ≈ 2 GB
  await assert.rejects(Office.archive(big), /größer als 1500 MB/);
  const enc = await zipDeflate({ 'a.png': PNG }); enc[enc.length - 22 - 46 - 5 + 8] |= 1;   // Bit 0 = verschlüsselt
  await assert.rejects(Office.archive(enc), /Kennwort/);
});

test('ZIP: Auspacken bricht ab, wenn mehr herauskommt als erlaubt (falsche Größe im Verzeichnis)', async () => {
  const z = Office.readZip(await zipDeflate({ 'null.txt': new Uint8Array(3e6) }));
  await assert.rejects(z.get('null.txt', 1e6), e => e.tooBig === true);
  assert.equal((await z.get('null.txt', 4e6)).length, 3e6);
});

// PSD bauen: planes = Kanäle (je w*h Bytes bzw. bei 16 Bit 2*w*h), comp 0 = roh, 1 = PackBits (je Zeile ein Literal-Lauf)
function makePsd({ w, h, mode, depth = 8, planes, comp = 0, palette = null, psb = false }) {
  const rowB = depth === 1 ? Math.ceil(w / 8) : w * depth / 8, parts = [];
  const hd = Buffer.alloc(26); hd.write('8BPS', 0); hd.writeUInt16BE(psb ? 2 : 1, 4); hd.writeUInt16BE(planes.length, 12); hd.writeUInt32BE(h, 14); hd.writeUInt32BE(w, 18); hd.writeUInt16BE(depth, 22); hd.writeUInt16BE(mode, 24);
  const cm = palette ? Buffer.from(palette) : Buffer.alloc(0), u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  parts.push(hd, u32(cm.length), cm, u32(0), psb ? Buffer.alloc(8) : u32(0));
  const c = Buffer.alloc(2); c.writeUInt16BE(comp); parts.push(c);
  if (comp === 0) parts.push(...planes.map(p => Buffer.from(p)));
  else {
    const rows = planes.map(p => Uint8Array.from(p)).flatMap(p => Array.from({ length: h }, (_, y) => { const r = Buffer.from(p.subarray(y * rowB, (y + 1) * rowB)); return Buffer.concat([Buffer.from([r.length - 1]), r]); }));
    parts.push(...rows.map(r => { const b = Buffer.alloc(psb ? 4 : 2); psb ? b.writeUInt32BE(r.length) : b.writeUInt16BE(r.length); return b; }), ...rows);
  }
  return new Uint8Array(Buffer.concat(parts));
}
const px = (im, i) => [...im.rgba.subarray(i * 4, i * 4 + 4)];
test('Photoshop: Gesamtbild in RGB, Graustufen (RLE), CMYK, 16 Bit, Indiziert, Bitmap und PSB', () => {
  let im = Office.psd(makePsd({ w: 2, h: 1, mode: 3, planes: [[255, 0], [0, 0], [0, 255], [9, 9]] }));   // 4. Kanal (Alpha) bleibt unbeachtet
  assert.deepEqual([im.width, im.height, px(im, 0), px(im, 1)], [2, 1, [255, 0, 0, 255], [0, 0, 255, 255]]);
  im = Office.psd(makePsd({ w: 3, h: 2, mode: 1, comp: 1, planes: [new Uint8Array([0, 128, 255, 10, 20, 30])] }));
  assert.deepEqual([px(im, 1), px(im, 5)], [[128, 128, 128, 255], [30, 30, 30, 255]]);
  im = Office.psd(makePsd({ w: 1, h: 1, mode: 4, planes: [[255], [0], [0], [255]] }));   // invertiert: Magenta und Gelb voll → Rot
  assert.deepEqual(px(im, 0), [255, 0, 0, 255]);
  im = Office.psd(makePsd({ w: 1, h: 1, mode: 3, depth: 16, planes: [[0xff, 0x00], [0x80, 0x00], [0x00, 0xff]] }));
  assert.deepEqual(px(im, 0), [255, 128, 0, 255]);
  const pal = new Uint8Array(768); pal[5] = 10; pal[256 + 5] = 20; pal[512 + 5] = 30;
  im = Office.psd(makePsd({ w: 1, h: 1, mode: 2, planes: [[5]], palette: pal }));
  assert.deepEqual(px(im, 0), [10, 20, 30, 255]);
  im = Office.psd(makePsd({ w: 9, h: 1, mode: 0, depth: 1, planes: [[0b10000000, 0b10000000]] }));
  assert.deepEqual([px(im, 0)[0], px(im, 1)[0], px(im, 8)[0]], [0, 255, 0]);
  im = Office.psd(makePsd({ w: 2, h: 2, mode: 3, comp: 1, psb: true, planes: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]] }));
  assert.deepEqual(px(im, 3), [4, 8, 12, 255]);
});
test('Photoshop: klare Fehler bei ZIP-gepacktem Gesamtbild, Lab-Modus, Übergröße und fremden Dateien', () => {
  const zipd = makePsd({ w: 1, h: 1, mode: 3, planes: [[1], [2], [3]] }); zipd[26 + 12 + 1] = 2;
  assert.throws(() => Office.psd(zipd), /Kompatibilität maximieren/);
  assert.throws(() => Office.psd(makePsd({ w: 1, h: 1, mode: 9, planes: [[1], [2], [3]] })), /Farbmodus/);
  assert.throws(() => Office.psd(makePsd({ w: 20000, h: 20000, mode: 1, planes: [] })), /zu groß/);
  assert.throws(() => Office.psd(new Uint8Array(40)), /Keine gültige Photoshop-Datei/);
});

test('Webseite (HTML): nachsichtig wie ein Browser, ohne Skripte, ohne Nachladen', async () => {
  const page = `<!DOCTYPE html><html><head><meta charset="windows-1252"><title>Satzung &amp; Beitr\xe4ge</title><script>alert("x")</script><style>p{color:red}</style></head>
<body onload=evil()><h1 class=top>Satzung</h1><p>Erster Absatz mit &auml;, &szlig;, &euro; und&nbsp;Leerzeichen<p>Zweiter Absatz ohne End-Tag
<ul><li>Eins<li>Zwei<ul><li>Unterpunkt</ul></ul>
<table border=1><tr><th>Jahr<th>Beitrag<tr><td>2026<td>48 \x80</table>
<table><tr><td><table><tr><td>Layout-Zelle mit Text</td></tr></table></td></tr></table>
<div>Direkter Text<br>zweite Zeile<div>Block</div>Nachsatz</div>
<img src="data:image/png;base64,${PNG.toString('base64')}"><img src="https://tracker.example/pixel.gif"><img src="bilder/lokal.png">
<!-- <p>Kommentar</p> --><noscript><p>Bitte JavaScript einschalten</p></noscript></body></html>`;
  const bytes = Buffer.from(page, 'latin1');
  const r = await Office.html(new Uint8Array(bytes), { name: 'satzung' });
  const kinds = r.blocks.map(b => b.type + (b.level || '') + (b.depth ? 'd' + b.depth : ''));
  assert.equal(r.title, 'Satzung & Beiträge', 'Titel aus <title>, Zeichensatz windows-1252');
  assert.deepEqual(kinds.slice(0, 9), ['h1', 'h1', 'p', 'p', 'li', 'li', 'lid1', 'table', 'p'], kinds.join(','));
  assert.match(r.blocks[2].text, /^Erster Absatz mit ä, ß, € und\s+Leerzeichen$/, 'Entities aufgelöst');
  assert.equal(r.blocks[3].text, 'Zweiter Absatz ohne End-Tag', 'fehlendes </p> ergänzt');
  assert.deepEqual(r.blocks[7].rows, [['Jahr', 'Beitrag'], ['2026', '48 €']]);
  assert.equal(r.blocks[8].text, 'Layout-Zelle mit Text', 'Layout-Tabelle als Inhalt');
  const texts = r.blocks.map(b => b.text || '').join('|');
  assert.ok(texts.includes('Direkter Text\nzweite Zeile') && texts.includes('Block') && texts.includes('Nachsatz'), texts);
  for (const bad of ['alert', 'color:red', 'Kommentar', 'JavaScript einschalten', 'evil']) assert.ok(!texts.includes(bad), bad);
  assert.equal(r.blocks.filter(b => b.type === 'img').length, 1, 'nur das eingebettete Bild');
  assert.equal(r.remoteImages, 1, 'Bild aus dem Internet gezählt, nicht geladen');
  const pdf = await TP.build(L, { blocks: r.blocks, title: r.title, fonts });
  const t = pdfText(pdf); for (const w of ['Satzung', 'Beitrag', 'Unterpunkt', 'Layout-Zelle']) assert.ok(t.includes(w), w);
  await assert.rejects(Office.html('<html><body><script>x</script></body></html>'), /keinen lesbaren Text/);
});

test('MHTML („Webseite als einzelne Datei“): HTML-Teil in quoted-printable, Bild über Content-Location und cid:', async () => {
  const Email = require('../js/email.js');
  const b = '----=_NextPart_01';
  const mht = [
    'From: <Saved by Blink>', 'Subject: Vereinsseite', 'MIME-Version: 1.0', `Content-Type: multipart/related; type="text/html"; boundary="${b}"`, '',
    `--${b}`, 'Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: quoted-printable', 'Content-Location: https://verein.example/seite.html', '',
    '<html><head><title>Vereinsseite</title></head><body><h1>Willkommen</h1><p>Mitglieder=C3=BCbersicht f=C3=BCr 2026</p><img src=3D"https://verein.example/logo.png"><img src=3D"cid:foto@x"></body></html>', '',
    `--${b}`, 'Content-Type: image/png', 'Content-Transfer-Encoding: base64', 'Content-Location: https://verein.example/logo.png', '', PNG.toString('base64'), '',
    `--${b}`, 'Content-Type: image/png', 'Content-Transfer-Encoding: base64', 'Content-ID: <foto@x>', '', PNG.toString('base64'), '',
    `--${b}--`, '',
  ].join('\r\n');
  const m = Email.parseMhtml(new Uint8Array(Buffer.from(mht, 'latin1')));
  assert.equal(m.images.size, 2);
  const r = await Office.html(m.html, { images: m.images });
  assert.equal(r.title, 'Vereinsseite');
  assert.ok(r.blocks.some(x => x.type === 'p' && x.text === 'Mitgliederübersicht für 2026'));
  assert.equal(r.blocks.filter(x => x.type === 'img').length, 2, 'Bilder aus der Datei, obwohl die Adresse https:// lautet');
  assert.equal(r.remoteImages, 0);
  assert.throws(() => Email.parseMhtml(new Uint8Array(Buffer.from('From: a\r\n\r\nnur Text'))), /Keine MHTML-Datei/);
});

test('Word: Fußnoten, Endnoten, Textfelder (auch mc:AlternateContent), mehrspaltiger Abschnitt mit Abschnittswechsel (app-v304)', async () => {
  const MC = ' xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:v="urn:schemas-microsoft-com:vml"';
  const box = inner => `<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor><wp:extent cx="100" cy="100"/><a:graphic><a:graphicData><wps:wsp><wps:txbx><w:txbxContent>${inner}</w:txbxContent></wps:txbx></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice><mc:Fallback><w:pict><v:shape><v:textbox><w:txbxContent>${inner}</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback></mc:AlternateContent></w:r>`;
  const long = 'Spaltentext '.repeat(400).trim();
  const body = [
    p(r('Einleitung mit Fußnote') + '<w:r><w:footnoteReference w:id="2"/></w:r>' + r(' und Endnote') + '<w:r><w:endnoteReference w:id="1"/></w:r>'),
    p(r('Vor dem Kasten') + box(p(r('Text im Kasten'))), ''),
    p(r('Links ' + long)), p(r('Weiter ' + long)), p(r('ENDE-SPALTEN'), '<w:sectPr><w:cols w:num="2" w:space="720"/></w:sectPr>'),
    p(r('Nach dem Abschnitt einspaltig')),
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:left="1134" w:right="1134" w:top="1134" w:bottom="1134"/></w:sectPr>',
  ].join('');
  const notes = (tag, extra) => `<w:${tag}s ${W}><w:${tag} w:type="separator" w:id="0"><w:p><w:r><w:separator/></w:r></w:p></w:${tag}>${extra}</w:${tag}s>`;
  const z = await zipDeflate({
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document ${W}${MC}><w:body>${body}</w:body></w:document>`,
    'word/footnotes.xml': notes('footnote', `<w:footnote w:id="2"><w:p><w:r><w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> Quelle: Handbuch, S. 12.</w:t></w:r></w:p></w:footnote>`),
    'word/endnotes.xml': notes('endnote', `<w:endnote w:id="1"><w:p><w:r><w:t>Gilt ab 2027.</w:t></w:r></w:p></w:endnote>`),
  });
  const { blocks, page } = await Office.docx(z);
  assert.equal(blocks[0].text, 'Einleitung mit Fußnote¹ und Endnote¹');
  const txt = blocks.map(b => b.text || b.type);
  assert.ok(txt.includes('Text im Kasten'), 'Textfeld nicht verloren'); assert.equal(txt.filter(t => t === 'Text im Kasten').length, 1, 'nur einmal (nicht Choice und Fallback)');
  assert.ok(txt.indexOf('Text im Kasten') > txt.indexOf('Vor dem Kasten'));
  const end = txt.indexOf('ENDE-SPALTEN');
  assert.ok(blocks.slice(txt.indexOf('Einleitung mit Fußnote¹ und Endnote¹'), end + 1).every(b => b.cols === 2 && b.colGap === 36), 'Abschnitt zweispaltig');
  assert.equal(blocks[end + 1].type, 'pagebreak', 'Abschnittswechsel „nächste Seite“');
  assert.equal(blocks[end + 2].cols, undefined, 'danach einspaltig');
  assert.deepEqual(txt.slice(-6), ['hr', 'Fußnoten', '¹ Quelle: Handbuch, S. 12.', 'hr', 'Endnoten', '¹ Gilt ab 2027.']);
  assert.ok(blocks.slice(-6).every(b => b.type === 'hr' || b.small));
  // Satz: zweite Spalte rechts von der Mitte, nach dem Abschnitt wieder ab dem linken Rand
  const pdf = await TP.build(L, { blocks, page, title: 'spalten', fonts });
  const f = path.join(os.tmpdir(), 'pdfmy-spalten.pdf'); fs.writeFileSync(f, pdf);
  const xs = JSON.parse(execFileSync('python', ['-I', '-c', `import pypdf,sys,json
r=pypdf.PdfReader(sys.argv[1]);out={}
for i,pg in enumerate(r.pages):
  def v(t,cm,tm,fd,fs,i=i):
    for w in ('Weiter','ENDE-SPALTEN','Nach dem Abschnitt','Einleitung'):
      if t.startswith(w) and w not in out: out[w]=[i,round(tm[4])]
  pg.extract_text(visitor_text=v)
print(json.dumps(out))`, f]).toString());
  assert.ok(xs['Einleitung'][1] < 100, 'Spalte 1 links');
  assert.ok(xs['Weiter'][1] > 595 / 2 || xs['Weiter'][0] > 0 || xs['ENDE-SPALTEN'][1] > 595 / 2, 'Text läuft in die zweite Spalte: ' + JSON.stringify(xs));
  assert.ok(xs['Nach dem Abschnitt'][1] < 100 && xs['Nach dem Abschnitt'][0] > xs['ENDE-SPALTEN'][0], 'nach dem Abschnittswechsel: neue Seite, volle Breite');
});

test('Word: Kopfzeile „Logo ⇥ Titel“ mit Linie, höher als der Rand – Text beginnt darunter; Fußzeile „Firma ⇥ Seite“ (app-v372, Meldung 2026-0017)', async () => {
  const tabR = '<w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs>', grau = '<w:color w:val="7A7A7A"/><w:sz w:val="18"/>';
  const body = p(r('Erster Absatz')) + '<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:bottom="1000" w:left="1134" w:right="1134" w:header="708" w:footer="708"/></w:sectPr>';
  const hdr = `<w:hdr ${W}>${p('<w:r><w:drawing><wp:inline><wp:extent cx="1123950" cy="247650"/><a:graphic><a:graphicData><a:blip r:embed="rIdLogo"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>' + r('\tWebex Kurzanleitung', grau), '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="DDDDDD"/></w:pBdr>' + tabR)}</w:hdr>`;
  const ftr = `<w:ftr ${W}>${p(r('Haus iT · Webex', grau) + r('\tSeite ', grau) + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>PAGE</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', tabR)}</w:ftr>`;
  const z = await zipDeflate({
    'word/document.xml': `<w:document ${W}><w:body>${body}</w:body></w:document>`,
    'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdH" Type="header" Target="header1.xml"/><Relationship Id="rIdF" Type="footer" Target="footer1.xml"/></Relationships>',
    'word/header1.xml': hdr, 'word/footer1.xml': ftr,
    'word/_rels/header1.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLogo" Type="image" Target="media/logo.png"/></Relationships>',
    'word/media/logo.png': PNG,
  });
  const { blocks, page } = await Office.docx(z);
  assert.deepEqual(page.header.map(b => b.type), ['img', 'hr'], 'Logo mit Text daneben, dann Linie – nicht Text und Bild untereinander');
  assert.deepEqual(page.header[0].side, { text: 'Webex Kurzanleitung', size: 9, color: '7A7A7A' });
  assert.ok(page.footer[0].tabRight && page.footer[0].text === 'Haus iT · Webex\tSeite {PAGE}');
  const pdf = await TP.build(L, { blocks, page, fonts });
  const t = pdfText(pdf); for (const w of ['Webex Kurzanleitung', 'Seite 1', 'Erster Absatz']) assert.ok(t.includes(w), w);
  // erster Textbaustein im Inhaltsstrom ist der Haupttext: er muss unter Kopfzeile (35,4 pt + Logo 19,5 pt + Linie) stehen, nicht am Rand 56,7 pt
  const d = await L.PDFDocument.load(pdf), pg1 = d.getPage(0), H = pg1.getHeight();
  const c = pg1.node.Contents(), raw = c instanceof L.PDFArray ? d.context.lookup(c.get(0)) : c;
  const s = require('node:zlib').inflateSync(Buffer.from(raw.contents)).toString('latin1');
  const y = +s.match(/[\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+ ([\d.-]+) Tm/)[1];
  assert.ok(H - y > 35.4 + 19.5 + 8 + 10, `Text beginnt ${Math.round(H - y)} pt unter der Oberkante`);
});

test('Word: QR-Code in rahmenloser Tabellenzelle neben dem Titel, auch in verschachtelter Layout-Tabelle (app-v374, Meldung 2026-0019)', async () => {
  const none = '<w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders>';
  const pic = '<w:r><w:drawing><wp:inline><wp:extent cx="723900" cy="723900"/><a:graphic><a:graphicData><a:blip r:embed="rIdQ"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  const qr = t => `<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="4699"/></w:tblPr><w:tblGrid><w:gridCol w:w="1300"/><w:gridCol w:w="3399"/></w:tblGrid><w:tr><w:tc><w:tcPr>${none}</w:tcPr>${p(pic)}</w:tc><w:tc><w:tcPr>${none}</w:tcPr>${p(r('▶ ' + t))}${p(r('Placetel Academy'))}</w:tc></w:tr></w:tbl>`;
  const outer = `<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4800"/></w:tblGrid><w:tr><w:tc>${qr('Anruf halten')}${p('')}</w:tc><w:tc>${qr('Anruf übergeben')}${p('')}</w:tc></w:tr></w:tbl>`;
  const z = await zipDeflate({
    'word/document.xml': `<w:document ${W}><w:body>${p(r('Video ansehen'))}${qr('Telefonieren')}${outer}<w:sectPr/></w:body></w:document>`,
    'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdQ" Type="image" Target="media/qr.png"/></Relationships>',
    'word/media/qr.png': PNG,
  });
  const { blocks, page } = await Office.docx(z);
  const t = blocks.filter(b => b.type === 'table');
  assert.equal(t.length, 3, 'äußere Layout-Tabelle aufgelöst: drei QR-Tabellen');
  for (const b of t) {
    assert.ok(b.bare && !b.head, 'rahmenlos, keine Kopfzeile');
    assert.equal(b.imgs[0][0].list.length, 1); assert.equal(b.imgs[0][1], null);
    assert.equal(Math.round(b.wpt), 235, 'Breite wie in Word (4699 Twips)');
    assert.match(b.rows[0][1], /^▶ /);
  }
  const pdf = await TP.build(L, { blocks, page, fonts });
  const d = await L.PDFDocument.load(pdf); let n = 0;
  for (const [, o] of d.context.enumerateIndirectObjects()) if (String(o?.dict?.get?.(L.PDFName.of('Subtype'))) === '/Image') n++;
  assert.ok(n >= 3, 'QR-Codes im PDF: ' + n);
  const s = pdfText(pdf); for (const w of ['Anruf halten', 'Anruf übergeben', 'Telefonieren']) assert.ok(s.includes(w), w);
});

test('Word: Links bleiben anklickbar – im Absatz, in Tabellenzellen (QR-Code führt zum selben Ziel), nur http(s)/mailto (app-v375)', async () => {
  const none = '<w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders>';
  const pic = '<w:r><w:drawing><wp:inline><wp:extent cx="723900" cy="723900"/><a:graphic><a:graphicData><a:blip r:embed="rIdQ"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  const body = p(r('Mehr unter ') + '<w:hyperlink r:id="rIdW"><w:r><w:t>pdfmy.de</w:t></w:r></w:hyperlink>' + r(' und ') + '<w:hyperlink r:id="rIdJ"><w:r><w:t>hier</w:t></w:r></w:hyperlink>')
    + `<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="4699"/></w:tblPr><w:tblGrid><w:gridCol w:w="1300"/><w:gridCol w:w="3399"/></w:tblGrid><w:tr><w:tc><w:tcPr>${none}</w:tcPr>${p(pic)}</w:tc><w:tc><w:tcPr>${none}</w:tcPr>${p(r('▶ ') + '<w:hyperlink r:id="rIdV"><w:r><w:t>Video ansehen</w:t></w:r></w:hyperlink>')}</w:tc></w:tr></w:tbl><w:sectPr/>`;
  const z = await zipDeflate({
    'word/document.xml': `<w:document ${W}><w:body>${body}</w:body></w:document>`,
    'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdQ" Type="image" Target="media/qr.png"/>'
      + '<Relationship Id="rIdW" Type="hyperlink" Target="https://www.pdfmy.de/" TargetMode="External"/><Relationship Id="rIdJ" Type="hyperlink" Target="javascript:alert(1)" TargetMode="External"/>'
      + '<Relationship Id="rIdV" Type="hyperlink" Target="https://www.youtube.com/watch?v=abc" TargetMode="External"/></Relationships>',
    'word/media/qr.png': PNG,
  });
  const { blocks, page } = await Office.docx(z);
  assert.deepEqual(blocks[0].runs.filter(x => x.h).map(x => x.t + '→' + x.h), ['pdfmy.de→https://www.pdfmy.de/'], 'javascript: wird kein Link');
  assert.deepEqual(blocks[1].links[0][1], [{ t: 'Video ansehen', u: 'https://www.youtube.com/watch?v=abc' }]);
  const d = await L.PDFDocument.load(await TP.build(L, { blocks, page, fonts })), ziele = [];
  for (const pg of d.getPages()) { const a = pg.node.lookup(L.PDFName.of('Annots')); if (a) for (let i = 0; i < a.size(); i++) ziele.push(a.lookup(i).lookup(L.PDFName.of('A')).lookup(L.PDFName.of('URI')).decodeText()); }
  assert.deepEqual(ziele.sort(), ['https://www.pdfmy.de/', 'https://www.youtube.com/watch?v=abc', 'https://www.youtube.com/watch?v=abc'], 'Absatz-Link, Titel und QR-Code');
});
