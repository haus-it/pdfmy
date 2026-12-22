// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// app-v412: Lücken K28 (PDF→Word Seitenformat je Seite), U26–U31 (Office-Add-ins, Offline), pdfmy.ge wieder Partner (22.12.2026)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const T = require('../js/tools.js'), Reflow = require('../js/reflow.js'), Office = require('../js/office.js');

const pg = (W, H) => {
  const ws = ['Anlage', 'mit', 'Text', 'auf', 'dieser', 'Seite'].map((t, i) => ({ t, x: (70 + i * 50) / W, y: 80 / H, w: 40 / W, h: 11 / H, f: { font: 'times', bold: false, italic: false } }));
  return { blocks: Reflow.blocks([ws], { words: true }), size: [W, H] };
};
const docXml = async z => new TextDecoder().decode(await Office.readZip(z).get('word/document.xml'));

test('K28: Seitenformat je Seite – A4 hoch, A4 quer, A3; gleiche Formate ohne Abschnittswechsel', async () => {
  const x = await docXml(T.docx([pg(595.3, 841.9), pg(595.3, 841.9), pg(841.9, 595.3), pg(841.9, 1190.6)]));
  const sz = [...x.matchAll(/<w:pgSz w:w="(\d+)" w:h="(\d+)"( w:orient="landscape")?\/>/g)].map(m => `${m[1]}x${m[2]}${m[3] ? 'q' : ''}`);
  assert.deepEqual(sz, ['11906x16838', '16838x11906q', '16838x23812'], 'je Formatwechsel ein Abschnitt, letzter im Dokumentende');
  assert.equal((x.match(/<w:br w:type="page"\/>/g) || []).length, 1, 'zwischen den beiden A4-Seiten nur ein Seitenumbruch');
  assert.match(x, /<\/w:body>/); assert.ok(x.lastIndexOf('<w:sectPr>') > x.lastIndexOf('</w:p>'), 'letzter Abschnitt am Dokumentende');
});

test('K28: nur eine Seite oder reiner Text – wie bisher ein Abschnitt', async () => {
  const x = await docXml(T.docx([pg(595.3, 841.9)]));
  assert.equal((x.match(/<w:sectPr>/g) || []).length, 1);
  const y = await docXml(T.docx(['Zeile 1', 'Zeile 2']));
  assert.equal((y.match(/<w:sectPr>/g) || []).length, 1); assert.match(y, /<w:pgSz w:w="11906" w:h="16838"\/>/);
});

test('U26–U31: Office-Add-ins und Offline-Vorrat', () => {
  const tp = R('tools/pdfmy-office/taskpane.js'), op = R('tools/pdfmy-office/open.js'), la = R('tools/pdfmy-office/launcher.js'), cm = R('tools/pdfmy-office/commands.js');
  const OPEN = new Function(tp.match(/const OPENABLE = [^;]+;/)[0] + ' return OPENABLE;')();
  for (const n of ['a.doc', 'b.xls', 'c.ppt', 'd.msg', 'e.epub', 'f.xlsm', 'g.zip', 'h.pdf']) assert.ok(OPEN.test(n), n);
  assert.ok(!OPEN.test('x.exe'));
  assert.match(tp, /typeof item\.getAttachmentContentAsync !== 'function'\) throw new Error/, 'U26');
  assert.match(tp, /setAttribute\('aria-label', `\$\{b\.textContent\}: \$\{a\.name\}`\)/, 'U31');
  assert.match(op, /setTimeout\(\(\) => \{ if \(!ready\)/, 'U28'); assert.match(op, /get\('fehler'\)/, 'U30 Fehlerfenster');
  assert.match(la, /function showError\(text/); assert.match(cm, /PdfmyOffice\.showError\(err, finish\)/, 'U30');
  assert.match(R('sw.js'), /'hilfe\.html', 'einbetten\.html'\]/, 'U29');
});

test('pdfmy.ge wieder Partner: Meldeweg, Korrekturseite, pdfmy Scan, Lizenz', () => {
  assert.match(R('tools/site/melden.php'), /const PARTNER = \['https:\/\/pdfmy\.ge' => 'pdfmy\.ge', 'https:\/\/www\.pdfmy\.ge' => 'pdfmy\.ge'\];/);
  assert.match(R('tools/site/korrektur-entwicklung.html'), /<option value="pdfmy\.ge">pdfmy\.ge \(Georgien\)<\/option>/);
  const cs = R('tools/pdfmy-scan/Program.cs');
  assert.match(cs, /public const string Version = "1\.27\.0";/); assert.equal((cs.match(/"https:\/\/pdfmy\.ge", "https:\/\/www\.pdfmy\.ge"/g) || []).length, 2);
  assert.match(R('tools/pdfmy-scan-mac/pdfmy-scan.pl'), /our \$VERSION = '1\.17\.0';[\s\S]*'https:\/\/pdfmy\.ge', 'https:\/\/www\.pdfmy\.ge'/);
  assert.match(R('js/app.js'), /const SCAN_LATEST = '1\.27\.0';/);
  assert.match(R('LIZENZEN.md'), /PDFMy-L-2026-002 · pdfmy\.ge/); assert.match(R('README.md'), /www\.pdfmy\.ge/);
});
