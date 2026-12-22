// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v402 (GF 17.12.2026: „die nächsten 100 Lücken“): offene Punkte aus docs/Luecken-2026-12.md und neue Lücken.
   Je Lücke ein Test; Nummern wie in docs/Luecken-2026-12.md. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('E1: Drehen lässt sich rückgängig machen und wiederherstellen (Knopf, Seitenleiste, Kontextmenü)', () => {
  const app = R('js/app.js');
  assert.match(app, /function pushRotUndo\(list, dir\)/);
  assert.match(app, /for \(const p of list\) await rotatePage\(p, dir\);\s*pushRotUndo\(list, dir\);/, 'Knopf und Kontextmenü');
  assert.match(app, /rotatePage\(p, \+b\.dataset\.r\)\.then\(\(\) => \{ pushRotUndo\(\[p\], \+b\.dataset\.r\)/, 'Drehen in der Seitenleiste');
  assert.match(app, /if \(u\.rot\) \{[\s\S]{0,300}to\.push\(\{ rot: [^}]*dir: -u\.dir \}\)[\s\S]{0,200}rotatePage\(p, -u\.dir\)/, 'Rückgängig dreht zurück, Wiederherstellen erneut');
});

test('B6: Schweizer Franken im Brief und in der Belegliste', () => {
  const L = require('../js/letter.js'), J = require('../js/journal.js');
  assert.equal(L.analyzeLetter("Betreibungsamt Zürich\nZahlungsbefehl\nForderung: CHF 1'234.50\nKosten Fr. 73.–").amount, "1'234.50 CHF");
  assert.equal(L.analyzeLetter('Rechnung\nGesamtbetrag 1.520,24 €').amount, '1.520,24 EUR', 'Euro unverändert');
  assert.deepStrictEqual(J.splitAmount("1'234.50 CHF"), { value: '1234,50', cur: 'CHF' });
  assert.deepStrictEqual(J.splitAmount('Fr. 73.–'), { value: '73,00', cur: 'CHF' });
  assert.deepStrictEqual(J.splitAmount('1.520,24 EUR'), { value: '1520,24', cur: 'EUR' });
});

test('K32: Silbentrennung auch bei é/ñ/ø und weichem Trennzeichen aufheben', () => {
  const R = require('../js/reflow.js');
  const t = R.fromText('la conti-\nnuité et Woh­nung\nund Stra-\nße').map(b => b.text || b).join(' ');
  assert.equal(t, 'la continuité et Wohnung und Straße');
});

test('K35/K36: Excel-Export erkennt mehr Zahlen, Prozent als Anteil, ganze Zahlen ohne Nachkommastellen', () => {
  const T = require('../js/tools.js');
  assert.deepStrictEqual(T.numCell('12,50-'), { n: -12.5, s: 1 }, 'nachgestelltes Minus');
  assert.deepStrictEqual(T.numCell('−12'), { n: -12, s: 2 }, 'typografisches Minus');
  assert.deepStrictEqual(T.numCell("1'234.50"), { n: 1234.5, s: 1 }, 'Schweiz');
  assert.deepStrictEqual(T.numCell('1,234.56'), { n: 1234.56, s: 1 }, 'englisch');
  assert.deepStrictEqual(T.numCell('19 %'), { n: 0.19, s: 3 }, 'Prozent');
  assert.deepStrictEqual(T.numCell('42'), { n: 42, s: 2 });
  for (const t of ['12.5', '007', '07.10.2026', '2026-48213', 'DE12 3456']) assert.equal(T.numCell(t), null, t);
  const x = new TextDecoder().decode(T.xlsx([{ name: 'A', rows: [['19 %', '42']] }]));
  assert.match(x, /numFmtId="10"/);
});

test('B26: Beträge ohne Tausenderpunkt werden vollständig gelesen', () => {
  const L = require('../js/letter.js');
  assert.equal(L.analyzeLetter('Rechnung\nGesamtbetrag 1234,56 €').amount, '1234,56 EUR');
  assert.equal(L.analyzeLetter('Rechnung\nzu zahlen EUR 12345,00').amount, '12345,00 EUR');
  assert.equal(L.analyzeLetter('Rechnung\nBetrag 1.234,56 EUR').amount, '1.234,56 EUR');
});

test('S46/S47: Service Worker fängt melden.php nicht ab und speichert keine no-store-Antworten', () => {
  const sw = R('sw.js');
  assert.match(sw, /if \(\/\\\.php\$\/i\.test\(url\.pathname\)\) return;/);
  assert.match(sw, /!\/no-store\/i\.test\(res\.headers\.get\('cache-control'\)/);
});

test('S48–S50: melden.php nimmt nur JSON von eigener oder Partner-Herkunft, räumt täglich auf, begrenzt Mails je Adresse', async (t) => {
  const cp = require('node:child_process');
  const php = (() => { try { return cp.spawnSync('php', ['-v']).status === 0; } catch { return false; } })();
  const src = R('tools/site/melden.php');
  assert.match(src, /function mailErlaubt\(string \$DIR, string \$an\)[\s\S]{0,400}if \(\$n >= 3\) return false;/);
  assert.match(src, /if \(\$email !== '' && mailErlaubt\(\$DIR, \$email\)\) mailEingang/);
  assert.match(src, /aufraeumenTaeglich\(\$DIR\);/);
  if (!php) return t.skip('PHP nicht installiert');
  const web = require('./_tmp.js')('pdfmy-csrf-'), ablage = path.join(web, 'meldungen');
  fs.writeFileSync(path.join(web, 'melden.php'), src);
  const port = 19000 + Math.floor(Math.random() * 900);
  const srv = cp.spawn('php', ['-S', `127.0.0.1:${port}`, '-t', web], { env: { ...process.env, PDFMY_MELDUNGEN_DIR: ablage }, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/melden.php`;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const body = JSON.stringify({ art: 'bug', betreff: 'Test', text: 'Art: Fehler\nWas ist passiert: Test der Herkunft' });
    const post = h => fetch(url, { method: 'POST', headers: h, body });
    assert.equal((await post({ 'content-type': 'text/plain' })).status, 415, 'Formular ohne JSON (CSRF ohne Vorabfrage)');
    assert.equal((await post({ 'content-type': 'application/json', origin: 'https://boese.example' })).status, 403, 'fremde Herkunft');
    assert.equal((await post({ 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' })).status, 403, 'cross-site ohne Origin');
    assert.equal((await post({ 'content-type': 'application/json', origin: 'https://partner.example' })).status, 403, 'kein freigegebener Partner');
    assert.equal((await post({ 'content-type': 'application/json', origin: 'https://pdfmy.ge' })).status, 200, 'Partner pdfmy.ge (wieder seit 22.12.2026)');
    assert.equal((await post({ 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` })).status, 200, 'eigene Herkunft');
    assert.ok(fs.existsSync(path.join(ablage, '.rate', 'aufraeumen')), 'Aufräumen lief ohne Betreiber-Abruf');
  } finally { srv.kill(); }
});

test('S38/S39/S41/S43: Bereinigen und Schwärzen lassen nichts durch und entfernen keinen Fälschungsvermerk', () => {
  const app = R('js/app.js');
  assert.match(app, /kw = clean \? keywords\.filter\(k => k === VERMERK\) : keywords/, 'S39: Vermerk bleibt');
  assert.match(app, /makePdfA\(out, \{ title, author: clean \? '' : author, subject: clean \? '' : subject, keywords: kw\.join/, 'S38: XMP wie Info');
  assert.match(app, /console\.warn\('Schwärzen-Prüfung', e\); throw new Error/, 'S41: nicht still weiter speichern');
  assert.match(app, /if \(stem && leaks\(stem, redactedTokens\(state\.pages\)\)\) return '';/, 'S43: Dateiname');
});

test('S42: auch kurze geschwärzte Namen zählen, Füllwörter nicht', () => {
  const S = require('../js/schwaerzen.js');
  const set = S.termSet(['Kim', 'Ott und der Ali']);
  for (const t of ['kim', 'ott', 'ali']) assert.ok(set.has(t), t);
  for (const t of ['und', 'der']) assert.ok(!set.has(t), t);
});

test('S26: Signieren mit noch nicht gültigem Zertifikat wird abgelehnt', async () => {
  globalThis.window = globalThis; globalThis.self = globalThis;
  globalThis.forge = globalThis.forge || require('../vendor/forge.min.js');
  globalThis.PDFLib = globalThis.PDFLib || require('../vendor/pdf-lib.min.js');
  const Sign = require('../js/pdfsign.js');
  const doc = await PDFLib.PDFDocument.create(); doc.addPage(); const bytes = await doc.save();
  const signer = { name: 'Test', notBefore: new Date(Date.now() + 5 * 864e5), notAfter: new Date(Date.now() + 365 * 864e5), cms: async () => new Uint8Array(0) };
  await assert.rejects(Sign.signPdf(bytes, signer, { tsa: 'x' }), /gilt erst ab/);
});

test('S45: PDF/A – Links müssen druckbar sein; PDFMy setzt das Kennzeichen beim Speichern', () => {
  assert.match(R('js/pdfacheck.js'), /if \(sub === '\/Popup'\) continue;\s*if \(!\(F & 4\)/);
  assert.match(R('js/app.js'), /const f = Number\(String\(a\.get\(PDFName\.of\('F'\)\) \?\? 0\)\) \|\| 0, g = \(f \| 4\) & ~\(1 \| 2 \| 32\);/);
});

test('B27/B28/B29: Kurzmonate, Fristen ohne Jahr, Klagefrist im Widerspruchsbescheid', () => {
  const L = require('../js/letter.js');
  assert.deepStrictEqual(L.parseDates('12. Dez. 2026, 5. Sept 2027, 3. Jänner 2027'), ['2026-12-12', '2027-09-05', '2027-01-03']);
  let r = L.analyzeLetter('Stadtwerke Paderborn\nPaderborn, 12.11.2026\nRechnung\nBitte überweisen Sie den Betrag bis zum 30.11. auf unser Konto.\nGesamtbetrag 120,00 €');
  assert.equal(r.deadline, '2026-11-30');
  r = L.analyzeLetter('Firma\nPaderborn, 20.12.2026\nRechnung\nzahlbar bis 15.01.\nBetrag 5,00 €');
  assert.equal(r.deadline, '2027-01-15', 'Jahreswechsel');
  r = L.analyzeLetter('Landkreis Paderborn\nPaderborn, 02.12.2026\nWiderspruchsbescheid\nGegen diesen Widerspruchsbescheid kann innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht Detmold erhoben werden.');
  assert.equal(r.appealRule, 'klagesg'); assert.equal(r.deadline, '2027-01-07');
});

test('S35: zertifizierte Dokumente (DocMDP P=1) nicht mitunterzeichnen', () => {
  assert.match(R('js/pdfsign.js'), /if \(already && !o\.allowDocMdp\)[\s\S]{0,300}DocMDP/);
});

test('B30: Beitragsabgleich – „B2026-1“ nimmt nicht die Zahlung von „B2026-12“', () => {
  const B = require('../js/beitrag.js');
  const r = B.abgleich([{ name: 'Anna A', ref: 'B2026-1', betrag: 60 }, { name: 'Bert B', ref: 'B2026-12', betrag: 60 }],
    [{ amount: 60, name: 'Bert B', purpose: 'Beitrag B2026-12', date: '2026-02-01' }, { amount: 60, name: 'Anna A', purpose: 'Beitrag B2026-1', date: '2026-02-01' }]);
  assert.deepStrictEqual(r.mitglieder.map(m => m.zahlungen.map(t => t.purpose)), [['Beitrag B2026-1'], ['Beitrag B2026-12']]);
});

test('B31/B32: Kontoauszug als Tabulator-CSV und englische Bank-Exporte', () => {
  const B = require('../js/bank.js');
  assert.deepStrictEqual(B.parseCsv('Buchungstag\tBetrag\tName\tVerwendungszweck\n01.12.2026\t-12,50\tStadtwerke\tRE 4711\n'),
    [{ date: '2026-12-01', amount: -12.5, name: 'Stadtwerke', iban: '', purpose: 'RE 4711' }]);
  const n26 = '"Booking Date","Value Date","Partner Name","Partner Iban",Type,"Payment Reference","Account Name","Amount (EUR)"\n"2026-12-01","2026-12-01","Max Muster","DE89370400440532013000",Income,"Beitrag B2026-1","Main","60.00"\n';
  assert.deepStrictEqual(B.parseCsv(n26), [{ date: '2026-12-01', amount: 60, name: 'Max Muster', iban: 'DE89370400440532013000', purpose: 'Beitrag B2026-1' }]);
});

test('B44/B45: Bewerbungsliste – Formelschutz, Komma-/Tabulator-CSV, Windows-1252', () => {
  const B = require('../js/bewerbung.js');
  const csv = B.toCsv([{ datum: '2026-12-01', arbeitgeber: '=HYPERLINK("x")', stelle: 'Koch' }]);
  assert.match(csv, /"'=HYPERLINK/, 'Formel entschärft');
  assert.equal(B.parseCsv(csv)[0].arbeitgeber, '=HYPERLINK("x")', 'beim Einlesen zurückgenommen');
  assert.equal(B.parseCsv('Datum,Arbeitgeber,Stelle\n01.12.2026,Müller GmbH,Koch\n')[0].arbeitgeber, 'Müller GmbH');
  assert.equal(B.parseCsv('Datum\tArbeitgeber\tStelle\n01.12.2026\tMüller GmbH\tKoch\n')[0].stelle, 'Koch');
  assert.match(R('js/app.js'), /new TextDecoder\('windows-1252'\)\.decode\(roh\)[\s\S]{0,80}Bewerbung\.parseCsv\(txt\)/);
});

test('B48: Kalenderdateien falten nach UTF-8-Bytes (max. 75 Oktette je Zeile)', () => {
  const L = require('../js/letter.js');
  const ics = L.buildIcs({ deadline: '2026-12-30', type: 'Rechnung', sender: 'Müllabfuhr Gemeindeverwaltung Großbüllesheim-Überäußerstädt', subject: 'Gebührenbescheid für Grundstücksgrößen ÄÖÜäöüß €€€ ' + 'ä'.repeat(60) }, 'Bescheid.pdf');
  for (const z of ics.split('\r\n')) assert.ok(Buffer.byteLength(z, 'utf8') <= 75, `${Buffer.byteLength(z, 'utf8')}: ${z}`);
  assert.match(ics.replace(/\r\n /g, ''), /Großbüllesheim-Überäußerstädt/, 'Entfalten ergibt den Text');
});

test('B49: Vereinsbriefe – auch 4-stellige PLZ (AT/CH) stehen nicht in der Ortszeile', () => {
  for (const f of ['js/beitrag.js', 'js/sepalastschrift.js', 'js/versammlung.js']) assert.match(R(f), /replace\(\/\^\\s\*\(\?:\(\?:D\|A\|CH\|FL\)-\)\?\\d\{4,5\}\\s\+\/, ''\)/, f);
  const re = /^\s*(?:(?:D|A|CH|FL)-)?\d{4,5}\s+/;
  assert.equal('8010 Graz'.replace(re, ''), 'Graz'); assert.equal('CH-8001 Zürich'.replace(re, ''), 'Zürich'); assert.equal('33104 Paderborn'.replace(re, ''), 'Paderborn');
});

test('K48/B47: Excel-Import – Uhrzeit, Datum mit Uhrzeit, Datumssystem 1904, ohne Zeitzonen-Versatz', async () => {
  const O = require('../js/office.js');
  for (const f of ['zeiten.xlsx', 'zeiten1904.xlsx']) {
    const r = await O.xlsx(fs.readFileSync(path.join(__dirname, 'fixtures', f)));
    assert.deepStrictEqual(r.blocks[0].rows[0], ['17.12.2026', '08:30', '17.12.2026 14:05', '1.234,50'], f);
  }
});

test('K37–K40: Visitenkarte – mehrere E-Mails, Land, Großbuchstaben, +49 (0)', () => {
  const S = require('../js/scanplus.js');
  const c = S.parseCard('DR. ANNA-LENA MÜLLER\nGeschäftsführerin\nMuster GmbH\nHauptstraße 5\nD-33098 Paderborn\nTel. +49 (0) 5251 12345\nMobil +49 (0)171 2345678\ninfo@muster.de · anna@muster.de');
  assert.deepStrictEqual([c.prefix, c.first, c.last], ['Dr.', 'Anna-Lena', 'Müller']);
  assert.deepStrictEqual(c.emails, ['info@muster.de', 'anna@muster.de']);
  assert.equal(c.country, 'Deutschland');
  assert.deepStrictEqual(c.tel.map(t => t.nr), ['+49 5251 12345', '+49 171 2345678']);
  const v = S.toVcf(c);
  assert.match(v, /EMAIL;TYPE=INTERNET,WORK,PREF:info@muster\.de\r\nEMAIL;TYPE=INTERNET,WORK:anna@muster\.de/);
  assert.match(v, /ADR;TYPE=WORK:;;Hauptstraße 5;Paderborn;;33098;Deutschland/);
});
