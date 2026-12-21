// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// app-v409: E-Mail-Import, E-Rechnung, Signaturprüfung, Barrierefreiheit (Lücken K43–K46, B35/B37/B40, S32/S34/S37, U34/U37/U45–U48)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const Email = require('../js/email.js');
const E = require('../js/einvoice.js');
const O = require('../js/einvoice-out.js');

test('K43/K44: Kopfzeilen in rohem UTF-8, An und Kopie', () => {
  const raw = 'Subject: Prüfung Größe\r\nFrom: Jürgen <j@example.org>\r\nTo: Anna <a@example.org>\r\nCc: =?utf-8?B?w5ZsZg==?= <o@example.org>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nHallo';
  const m = Email.parseEml(new TextEncoder().encode(raw));
  assert.equal(m.subject, 'Prüfung Größe');
  assert.equal(m.from, 'Jürgen <j@example.org>');
  assert.equal(m.to, 'Anna <a@example.org>');
  assert.equal(m.cc, 'Ölf <o@example.org>');   // =?utf-8?B?w5ZsZg==?= – vorher fehlte durch den Base64-Fehler das „f“
  // Latin-1 bleibt Latin-1 (kein gültiges UTF-8)
  const lat = new Uint8Array([...'Subject: Gr'].map(c => c.charCodeAt(0)).concat([0xfc], [...'n\r\n\r\nx'].map(c => c.charCodeAt(0))));
  assert.equal(Email.parseEml(lat).subject, 'Grün');
});

test('K45/K46: E-Mail-Seite ohne 600-Zeilen-Grenze, weitere Anhangsformate', () => {
  const app = read('js/app.js');
  assert.doesNotMatch(app, /split\('\\n'\)\.slice\(0, 600\)/);
  assert.match(app, /async function mailAttachment\(f, depth\)/);
  const mk = (name, type, body) => `--b\r\nContent-Type: ${type}; name="${name}"\r\nContent-Disposition: attachment; filename="${name}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(body).toString('base64')}\r\n`;
  const eml = 'Subject: A\r\nContent-Type: multipart/mixed; boundary="b"\r\n\r\n' + mk('Notiz.txt', 'text/plain', 'Hallo') + mk('Folien.pptx', 'application/octet-stream', 'PK') + mk('Archiv.zip', 'application/zip', 'PK') + '--b--\r\n';
  const files = Email.parseMail(new TextEncoder().encode(eml)).files;
  assert.deepEqual(files.map(f => f.name), ['Notiz.txt', 'Folien.pptx', 'Archiv.zip']);
  // Base64 mit Füllzeichen: keine Bytes am Ende verlieren (vorher fehlten 1–2 Bytes, Umlaute wurden zu „Ã¤“)
  assert.equal(Buffer.from(files[0].data).toString(), 'Hallo');
  const prev = globalThis.atob; globalThis.atob = s => Buffer.from(s, 'base64').toString('latin1');
  try {
    const one = Email.parseMail(new TextEncoder().encode('Subject: A\r\nContent-Type: multipart/mixed; boundary="b"\r\n\r\n' + mk('U.txt', 'text/plain', 'äöü!') + '--b--\r\n')).files[0];
    assert.equal(Buffer.from(one.data).toString(), 'äöü!');
  } finally { globalThis.atob = prev; }
});

test('B35: BR-CO-26 – Steuernummer allein genügt nicht, USt-IdNr. oder Registernummer schon', () => {
  const inv = { number: 'R1', date: '2026-10-16', delivery: '2026-10-15', due: '2026-10-30', buyerRef: '04011000-12345-67',
    seller: { name: 'Muster GmbH', street: 'Weg 1', zip: '33104', city: 'Paderborn', vatId: 'DE123456789', iban: 'DE89 3704 0044 0532 0130 00', contact: 'A B', phone: '0', email: 'a@example.org' },
    buyer: { name: 'Stadt', street: 'Platz 1', zip: '45127', city: 'X', email: 'b@example.org' }, lines: [{ name: 'B', qty: 1, unit: 'Std', price: 10 }] };
  const has = x => E.check(x).items.some(i => i.rule === 'BR-CO-26');
  const { xml } = O.build(inv, { xrechnung: true });
  assert.equal(has(xml), false);
  const fc = xml.replace(/<ram:ID schemeID="VA">[^<]*<\/ram:ID>/, '<ram:ID schemeID="FC">123/456/789</ram:ID>');
  assert.equal(has(fc), true);
  assert.equal(has(fc.replace(/(<ram:SellerTradeParty>)/, '$1<ram:SpecifiedLegalOrganization><ram:ID>HRB 9</ram:ID></ram:SpecifiedLegalOrganization>')), false);
});

test('B36: Steuersätze Österreich und Schweiz in der E-Rechnung', () => {
  assert.match(read('js/pro.js'), /const EI_VAT = \{ DE: \[19, 7\], AT: \[20, 13, 10\], CH: \[8\.1, 3\.8, 2\.6\] \}/);
  const inv = c => ({ number: 'R1', date: '2026-12-21', seller: { name: 'M', zip: '1010', city: 'Wien', country: c }, buyer: { name: 'K', zip: '1020', city: 'Wien', country: c },
    currency: c === 'CH' ? 'CHF' : undefined, lines: [{ name: 'B', qty: 3, unit: 'Std', price: 100, vat: c === 'CH' ? 8.1 : 13 }] });
  assert.equal(O.totals(inv('AT')).gross, 339);
  assert.equal(O.totals(inv('CH')).gross, 324.3);
});

test('B38: Rechnungsnummer im eigenen Format fortzählen, doppelte Nummer warnen', () => {
  assert.equal(O.nextNumber('R/2026/17', 2026), 'R/2026/18');
  assert.equal(O.nextNumber('A-0099', 2026), 'A-0100');
  assert.equal(O.nextNumber('RG2025-7', 2026), 'RG2026-1');
  assert.equal(O.nextNumber('RE-2026-0041', 2026), 'RE-2026-0042');
  assert.equal(O.nextNumber('', 2026), 'RE-2026-0001');
  assert.match(read('js/pro.js'), /\$\('#ei-err'\)\.dataset\.dup !== inv\.number/);
});

test('B50: einmalige SEPA-Lastschrift (OOFF)', () => {
  const S = require('../js/sepalastschrift.js');
  const heute = new Date(2026, 10, 20), verein = { name: 'TuS Musterdorf', iban: 'DE89 3704 0044 0532 0130 00', bic: 'COBADEFFXXX', glaeubigerId: 'DE98ZZZ09999999999', faellig: new Date(2026, 11, 1) };
  const rows = [['Name', 'IBAN', 'Betrag', 'Mandatsreferenz', 'Mandatsdatum', 'Lastschriftart'],
    ['Anna A', 'DE02120300000000202051', '25', 'E-1', '01.11.2026', 'einmalig'], ['Bert B', 'DE02120300000000202051', '30', 'M-2', '01.01.2025', '']];
  const t = S.ausTabelle(rows, { heute });
  assert.deepEqual(t.posten.map(p => p.seq), ['OOFF', 'RCUR']);
  const x = S.xml(verein, t.posten, { jetzt: new Date(Date.UTC(2026, 10, 20, 10)) });
  assert.match(x, /<SeqTp>OOFF<\/SeqTp>/); assert.match(x, /<SeqTp>RCUR<\/SeqTp>/);
  assert.deepEqual(S.ausTabelle(rows, { heute, einmalig: true }).posten.map(p => p.seq), ['OOFF', 'OOFF']);
});

test('B40: Zeichensatz aus der XML-Kopfzeile und &#x…;', () => {
  const s = '<?xml version="1.0" encoding="ISO-8859-1"?><a>M' + String.fromCharCode(0xfc) + 'ller</a>';
  assert.match(E.decode(new Uint8Array([...s].map(c => c.charCodeAt(0)))), /Müller/);
  assert.match(read('js/einvoice.js'), /&#x\(\[0-9a-f\]\+\);/);
});

test('B37/S32/S34/S37: Einzelpreis 4 Stellen, Identität und Zeit nicht bestätigt, Passwort-Hinweis', () => {
  const pro = read('js/pro.js'), app = read('js/app.js');
  assert.match(pro, /maximumFractionDigits: 4 \}\), cols\.price/);
  assert.match(pro, /Identität nicht bestätigt: selbst ausgestelltes Zertifikat/);
  assert.match(pro, /Zeitpunkt nur vom Rechner des Unterzeichners angegeben/);
  assert.match(app, /d\?\.unlocked\) && !\$\('#x-pw'\)\?\.value/);
});

test('U34/U37: Ursache als Hinweis, Manifest mit weiteren Dateitypen', () => {
  assert.match(read('js/app.js'), /else if \(whys\.length === 1\) toast\(whys\[0\], 15000\)/);
  const man = JSON.parse(read('manifest.webmanifest'));
  const exts = new Set(man.file_handlers.flatMap(h => Object.values(h.accept).flat()));
  for (const e of ['.ppt', '.epub', '.txt', '.md', '.mht', '.psd', '.webp', '.ppsx']) assert.ok(exts.has(e), e);
  const st = man.share_target.params.files[0].accept;
  for (const e of ['.ppt', '.epub', '.rtf', '.msg', '.html']) assert.ok(st.includes(e), e);
});

test('U45–U48: Hinweise bleiben bei Maus/Fokus, Menü „Unterschrift“, Hilfe-Suche', () => {
  const app = read('js/app.js'), html = read('index.html'), hilfe = read('tools/site/hilfe.js');
  assert.match(app, /t\.addEventListener\('pointerenter', stay\)/);
  assert.match(html, /\.toast\.show\{[^}]*pointer-events:auto/);
  assert.match(html, /data-tool="sign"[^>]*aria-expanded="false"[^>]*aria-controls="signMenu"/);
  assert.match(app, /#signMenu'\)\.addEventListener\('focusout'/);
  assert.match(hilfe, /preventScroll/);
  assert.match(hilfe, /oneKeys/);
});
