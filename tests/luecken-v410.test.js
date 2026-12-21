// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// app-v410: weitere Lücken ohne Entscheidung (B34 …)
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../vendor/pdf-lib.min.js');
const Z = require('../js/zuwendung.js');

const verein = { aussteller: { name: 'SV Musterdorf e.V.', anschrift: 'Hauptstraße 1\n33100 Paderborn' }, art: 'frei', zwecke: 'des Sports', finanzamt: 'Paderborn', stnr: '339/5555/1234', bescheidVom: '2025-03-14', vz: '2023', ort: 'Paderborn' };

test('B34: Anlage der Sammelbestätigung läuft über mehrere Seiten weiter', async () => {
  const z = n => Array.from({ length: n }, (_, i) => ({ betrag: 10 + i, datum: new Date(2025, i % 12, 1 + (i % 27)), verzicht: false, art: 'geld' }));
  const seiten = async n => (await L.PDFDocument.load(await Z.erzeugen(L, { ...verein, zuwendender: { name: 'Erika Muster', anschrift: 'Lindenweg 5' }, zuwendungen: z(n) }))).getPageCount();
  assert.equal(await seiten(5), 2, 'wenige Zuwendungen: Vorderseite + eine Seite Anlage');
  const viele = await seiten(120);
  assert.ok(viele >= 4, `120 Zuwendungen brauchen mehrere Seiten Anlage (gefunden: ${viele})`);
  assert.ok(await seiten(250) > viele, 'mehr Zuwendungen → mehr Seiten, nichts wird abgeschnitten');
});

test('B41: Vereinslisten auch aus .ods und .xls', () => {
  const fs = require('node:fs'), path = require('node:path'), Office = require('../js/office.js');
  const pro = fs.readFileSync(path.join(__dirname, '..', 'js', 'pro.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(pro, /\/\\\.ods\$\/i\.test\(file\.name\) \? await Office\.ods\(buf\)/);
  assert.match(pro, /\/\\\.xls\$\/i\.test\(file\.name\) \? Office\.xls\(buf\)/);
  assert.match(pro, /const fdIsTable = n => \/\\\.\(csv\|txt\|xlsx\|xlsm\|ods\|xls\)\$\/i/);
  for (const id of ['zuwIn', 'sepaIn', 'bwListe', 'mvIn', 'kbIn', 'fdIn']) assert.match(html, new RegExp(`id="${id}" hidden accept="[^"]*\\.ods,\\.xls`), id);
  // die erste Tabelle einer .xls-Mappe wird zur Liste (wie bei .xlsx)
  const t = Office.xls(fs.readFileSync(path.join(__dirname, 'alt-office', 'tabelle.xls'))).blocks.find(b => b.type === 'table');
  assert.deepEqual(t.rows[0], ['Kunde', 'Betrag', 'Datum', 'Anteil']);
});

test('S44: Schwärzen – auch Links, Sprungziele, Seitenbezeichnungen und Lesezeichen ohne geschwärzte Begriffe', () => {
  const fs = require('node:fs'), path = require('node:path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const grab = re => { const m = app.match(re); assert.ok(m, 'fehlt: ' + re); return m[0]; };
  const H = new Function(grab(/^const redTok = .*$/m) + '\n' + grab(/^const leaks = .*$/m) + '\nreturn { leaks };')();
  const red = new Set(['mustermann']);
  assert.ok(H.leaks('mailto:max.mustermann@firma.de', red), 'E-Mail-Link mit dem geschwärzten Namen');
  assert.ok(H.leaks('https://firma.de/kunden/Mustermann/akte', red), 'Web-Adresse mit dem geschwärzten Namen');
  assert.ok(!H.leaks('https://firma.de/impressum', red));
  const ks = grab(/^async function keepStructure[\s\S]*?\n\}/m);
  assert.match(ks, /const red = redactedTokens\(pages\);/);
  assert.match(ks, /if \(vals\.some\(v => leaks\(v, red\)\)\) an\.remove\(k\);/, 'Link-Anmerkung wird entfernt');
  assert.match(ks, /t && !leaks\(t, red\) \? t : String\(k \+ 1\)/, 'Seitenbezeichnung wird zur Seitenzahl');
  assert.match(ks, /dests\.has\(N\(name\)\) \|\| leaks\(name, red\)\) continue;/, 'Sprungziel-Name fällt weg');
  assert.match(app, /if \(redM\.size\) marks = scrub\(marks\);/, 'Lesezeichen heißt nur „Seite N“');
  assert.ok(ks.indexOf('const red = redactedTokens(pages);') < ks.indexOf('if (clean || bea) return;'), 'auch beim Bereinigen');
});

test('K42: Visitenkarte – Kontakt aus vCard- und MeCard-QR-Code', () => {
  const S = require('../js/scanplus.js');
  const v = S.parseCardQr('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Müller;Anna;;Dr.;\r\nFN:Dr. Anna Müller\r\nORG:Muster GmbH;Vertrieb\r\nTITLE:Leiterin\r\nTEL;TYPE=WORK:+49 5251 123\r\nTEL;TYPE=CELL:+49 170 555\r\nEMAIL:anna@muster.de\r\nURL:https://muster.de\r\nADR;TYPE=WORK:;;Hauptstr. 1\\, Hof;Paderborn;;33102;Deutschland\r\nNOTE:lange\r\n  Notiz\r\nEND:VCARD');
  assert.equal(v.last, 'Müller'); assert.equal(v.first, 'Anna'); assert.equal(v.prefix, 'Dr.');
  assert.equal(v.org, 'Muster GmbH, Vertrieb'); assert.equal(v.title, 'Leiterin');
  assert.deepEqual(v.tel, [{ type: 'WORK', nr: '+49 5251 123' }, { type: 'CELL', nr: '+49 170 555' }]); assert.equal(v.email, 'anna@muster.de'); assert.equal(v.url, 'https://muster.de');
  assert.equal(v.street, 'Hauptstr. 1, Hof'); assert.equal(v.zip, '33102'); assert.equal(v.city, 'Paderborn'); assert.equal(v.country, 'Deutschland');
  const m = S.parseCardQr('MECARD:N:Schmidt,Jan;TEL:05251 9;EMAIL:jan@x.de;ORG:Verein e.V.;ADR:Weg 2\\, 33100 Paderborn;;');
  assert.equal(m.last, 'Schmidt'); assert.equal(m.first, 'Jan'); assert.deepEqual(m.tel, [{ type: 'WORK', nr: '05251 9' }]); assert.equal(m.email, 'jan@x.de');
  assert.equal(m.org, 'Verein e.V.'); assert.equal(m.street, 'Weg 2, 33100 Paderborn');
  assert.equal(S.parseCardQr('https://pdfmy.de'), null); assert.equal(S.parseCardQr('BEGIN:VCARD\nEND:VCARD'), null);
  assert.ok(S.toVcf(v).includes('Müller'), 'als .vcf speicherbar');
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /\/\^\(BEGIN:VCARD\|MECARD:\)\/i\.test\(t\)\) \{ if \(!p\.cardQr && window\.ScanPlus\) p\.cardQr = ScanPlus\.parseCardQr\(t\)/);
});
