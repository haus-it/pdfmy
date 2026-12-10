// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// SEPA-Lastschrift für den Beitragseinzug (app-v317): Mitgliederliste → pain.008.001.08
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('../js/sepalastschrift.js');
const heute = new Date(2026, 10, 20);   // Freitag, 20.11.2026
const verein = { name: 'TuS Musterdorf 1920 e.V.', iban: 'DE89 3704 0044 0532 0130 00', bic: 'COBADEFFXXX', glaeubigerId: 'DE98ZZZ09999999999', faellig: new Date(2026, 11, 1) };
const rows = [['Vorname', 'Nachname', 'IBAN', 'BIC', 'Beitrag', 'Mandatsreferenz', 'Mandatsdatum', 'Lastschriftart'],
  ['Ayşe', 'Yılmaz', 'DE02 1203 0000 0000 2020 51', '', '60,00', 'M-0001', '15.03.2024', ''],
  ['Jürgen', 'Groß & Söhne', 'DE02120300000000202051', 'BYLADEM1001', '30', 'M-0002', '2026-11-01', 'Erstlastschrift'],
  ['Kein', 'Geld', 'DE02120300000000202051', '', '0', 'M-0003', '01.01.2025', ''],
  ['Falsche', 'IBAN', 'DE02120300000000202052', '', '10', 'M-0004', '01.01.2025', ''],
  ['Ohne', 'Referenz', 'DE02120300000000202051', '', '12,50', '', '01.01.2025', ''],
  ['Doppelt', 'Ref', 'DE02120300000000202051', '', '5', 'M-0001', '01.01.2025', ''],
  ['Zukunft', 'Mandat', 'DE02120300000000202051', '', '5', 'M-0009', '01.01.2027', '']];

test('Prüfziffern: IBAN, BIC, Gläubiger-ID', () => {
  assert.ok(S.ibanOk('DE89 3704 0044 0532 0130 00')); assert.ok(!S.ibanOk('DE89370400440532013001'));
  assert.ok(S.bicOk('COBADEFFXXX')); assert.ok(S.bicOk('BYLADEM1')); assert.ok(!S.bicOk('BYLADEM'));
  assert.ok(S.glaeubigerOk('DE98ZZZ09999999999')); assert.ok(S.glaeubigerOk('DE98ABC09999999999'), 'Geschäftsbereich zählt nicht zur Prüfziffer'); assert.ok(!S.glaeubigerOk('DE99ZZZ09999999999'));
});

test('SEPA-Zeichensatz und Referenzen', () => {
  assert.equal(S.sepaText('Ayşe Yılmaz – Groß & Söhne „Fan“'), "Ayse Yilmaz - Gross + Soehne 'Fan'");
  assert.equal(S.sepaText('Łukasz Żółć <x>@'), 'Lukasz Zolc x (at)');
  assert.equal(S.sepaRef('/M 2026//01/'), 'M2026/01');
  assert.equal(S.sepaText('a'.repeat(80), 70).length, 70);
});

test('Mitgliederliste: Fehler je Zeile, Sequenz, Mandatsreferenzen vergeben', () => {
  const t = S.ausTabelle(rows, { heute, zweck: 'Mitgliedsbeitrag 2027' });
  assert.equal(t.posten.length, 2);
  assert.deepEqual(t.fehler.map(f => f.replace(/:.*/, '')), ['Zeile 4 (Kein Geld)', 'Zeile 5 (Falsche IBAN)', 'Zeile 6 (Ohne Referenz)', 'Zeile 7 (Doppelt Ref)', 'Zeile 8 (Zukunft Mandat)']);
  assert.equal(t.posten[0].name, 'Ayse Yilmaz'); assert.equal(t.posten[0].seq, 'RCUR'); assert.equal(t.posten[0].zweck, 'Mitgliedsbeitrag 2027');
  assert.equal(t.posten[1].name, 'Juergen Gross + Soehne'); assert.equal(t.posten[1].seq, 'FRST'); assert.equal(t.posten[1].betrag, 30);
  const v = S.ausTabelle(rows, { heute, vergeben: true, praefix: 'MITGL-' });
  assert.deepEqual(v.vergeben, [{ name: 'Ohne Referenz', mandat: 'MITGL-0001' }]);
  assert.equal(v.posten.length, 3);
  assert.match(S.vergebenCsv([{ name: '=HYPERLINK("x")', mandat: 'M-1' }]), /'=HYPERLINK\(""x""\)/);
  assert.match(S.ausTabelle([['Name', 'Betrag']]).fehler[0], /IBAN/);
});

test('Fälligkeit: Bankarbeitstage (TARGET), frühestes Datum, Vorabankündigung', () => {
  assert.equal(S.bankarbeitstag(new Date(2026, 11, 25)), false); assert.equal(S.bankarbeitstag(new Date(2026, 3, 3)), false, 'Karfreitag 2026');
  assert.equal(S.bankarbeitstag(new Date(2026, 3, 6)), false, 'Ostermontag 2026'); assert.equal(S.bankarbeitstag(new Date(2026, 10, 23)), true);
  assert.equal(S.fruehestens(heute).toDateString(), new Date(2026, 10, 24).toDateString(), 'Fr → Di (Mo ist Einreichungstag)');
  assert.equal(S.faelligkeitPruefen(new Date(2026, 10, 23), heute).ok, false);
  assert.match(S.faelligkeitPruefen(new Date(2026, 10, 26), heute).hinweis, /Vorabankündigung/);
  assert.equal(S.faelligkeitPruefen(new Date(2026, 11, 15), heute).hinweis, '');
  assert.match(S.faelligkeitPruefen(new Date(2026, 11, 26), heute).hinweis, /kein Bankarbeitstag/);
});

test('pain.008.001.08: Aufbau, Reihenfolge, Summen, ohne BIC NOTPROVIDED', () => {
  const { posten } = S.ausTabelle(rows, { heute });
  const x = S.xml(verein, posten, { jetzt: new Date(Date.UTC(2026, 10, 20, 10, 0, 0)) });
  assert.match(x, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain\.008\.001\.08"/);
  assert.match(x, /<GrpHdr><MsgId>PDFMY-20261120100000<\/MsgId><CreDtTm>2026-11-20T10:00:00<\/CreDtTm><NbOfTxs>2<\/NbOfTxs><CtrlSum>90\.00<\/CtrlSum><InitgPty><Nm>TuS Musterdorf 1920 e\.V\.<\/Nm><\/InitgPty><\/GrpHdr>/);
  assert.equal((x.match(/<PmtInf>/g) || []).length, 2, 'FRST und RCUR getrennt');
  assert.match(x, /<SeqTp>FRST<\/SeqTp><\/PmtTpInf>\n<ReqdColltnDt>2026-12-01<\/ReqdColltnDt><Cdtr><Nm>TuS Musterdorf 1920 e\.V\.<\/Nm><\/Cdtr><CdtrAcct><Id><IBAN>DE89370400440532013000<\/IBAN><\/Id><\/CdtrAcct>/);
  assert.match(x, /<CdtrAgt><FinInstnId><BICFI>COBADEFFXXX<\/BICFI><\/FinInstnId><\/CdtrAgt><ChrgBr>SLEV<\/ChrgBr>\n<CdtrSchmeId><Id><PrvtId><Othr><Id>DE98ZZZ09999999999<\/Id><SchmeNm><Prtry>SEPA<\/Prtry><\/SchmeNm><\/Othr><\/PrvtId><\/Id><\/CdtrSchmeId>/);
  assert.match(x, /<InstdAmt Ccy="EUR">60\.00<\/InstdAmt>\n<DrctDbtTx><MndtRltdInf><MndtId>M-0001<\/MndtId><DtOfSgntr>2024-03-15<\/DtOfSgntr><\/MndtRltdInf><\/DrctDbtTx>\n<DbtrAgt><FinInstnId><Othr><Id>NOTPROVIDED<\/Id><\/Othr><\/FinInstnId><\/DbtrAgt><Dbtr><Nm>Ayse Yilmaz<\/Nm><\/Dbtr>/);
  assert.match(x, /<DbtrAgt><FinInstnId><BICFI>BYLADEM1001<\/BICFI><\/FinInstnId><\/DbtrAgt><Dbtr><Nm>Juergen Gross \+ Soehne<\/Nm>/);
  assert.ok(!/[^\x09\x0a\x0d\x20-\x7e]/.test(x), 'nur ASCII');
  const ids = [...x.matchAll(/<EndToEndId>([^<]+)</g)].map(m => m[1]); assert.equal(new Set(ids).size, 2); assert.ok(ids.every(i => i.length <= 35));
  assert.throws(() => S.xml({ ...verein, glaeubigerId: 'DE99ZZZ09999999999' }, posten), /Gläubiger/);
  assert.throws(() => S.xml(verein, []), /Keine/);
});

test('Oberfläche angebunden', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), src = fs.readFileSync(path.join(__dirname, '..', 'js', 'pro.js'), 'utf8');
  assert.match(html, /id="btnSepa"/); assert.match(html, /<script src="js\/sepalastschrift\.js"><\/script>/);
  assert.match(src, /SepaLastschrift\.ausTabelle\(await fdReadTable\(f\)/); assert.match(src, /SepaLastschrift\.xml\(/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), /js\/sepalastschrift\.js/);
});

test('pain.008.001.08 gültig nach amtlichem ISO-20022-Schema (Python/lxml, sonst übersprungen)', (t) => {
  const { spawnSync } = require('node:child_process'), os = require('node:os');
  const py = ['python', 'py', 'python3'].find(c => spawnSync(c, ['-I', '-c', 'import lxml'], { stdio: 'ignore' }).status === 0);
  if (!py) { t.skip('Python mit lxml nicht installiert'); return; }
  const dir = require('./_tmp.js')('pain008-'), lang = 'Ä'.repeat(90), datei = [];
  const liste = [rows[0], ...rows.slice(1, 3), ['Łukasz', 'Żółć ' + lang, 'AT611904300234573201', '', '0,01', 'M/2026/3', '01.01.2025', '', 'x'.repeat(200)]];
  for (let i = 0; i < 30; i++) liste.push(['Mitglied', String(i), 'DE02120300000000202051', i % 2 ? 'BYLADEM1001' : '', String(10 + i), 'M-1' + i, '01.01.2025', i % 3 ? '' : 'FRST', '']);
  const { posten, fehler } = S.ausTabelle(liste, { heute, zweck: 'Mitgliedsbeitrag 2027' });
  assert.equal(fehler.length, 0); assert.equal(posten.length, 33);
  for (const [n, v, p] of [['mit-bic', verein, posten], ['ohne-bic', { ...verein, bic: '' }, posten.filter(x => x.seq === 'RCUR')], ['einzeln', verein, posten.slice(0, 1)],
    // app-v388: Mandatsänderungen (gleiche Bank, Bankwechsel SMNDA, neue Referenz, alles zusammen) nach Schema gültig
    ['aenderung', verein, posten.slice(0, 4).map((x, i) => ({ ...x, prevIban: i % 2 ? 'DE89370400440532013000' : i ? '' : 'DE62120300000000202051', prevMandat: i > 1 ? 'ALT-' + i : '' }))]]) {
    const f = path.join(dir, n + '.xml'); fs.writeFileSync(f, S.xml(v, p, { jetzt: new Date(Date.UTC(2026, 10, 20, 10)) })); datei.push(f);
  }
  const r = spawnSync(py, ['-I', path.join(__dirname, 'sepa-xsd', 'pruefe.py'), path.join(__dirname, 'sepa-xsd', 'pain.008.001.08.xsd'), ...datei], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('Vorabankündigung (v326): je Mitglied ein Schreiben, Klartextname, gekürzte IBAN, Frist für Brief und E-Mail', async () => {
  const L = require('../vendor/pdf-lib.min.js'), fontkit = require('../vendor/fontkit.umd.min.js');
  const regular = fs.readFileSync(path.join(__dirname, '..', 'vendor', 'DejaVuSans.ttf')), bold = fs.readFileSync(path.join(__dirname, '..', 'vendor', 'dejavu', 'DejaVuSans-Bold.ttf'));
  const liste = [['Vorname', 'Nachname', 'Straße', 'PLZ', 'Ort', 'E-Mail', 'IBAN', 'Betrag', 'Mandatsreferenz', 'Mandatsdatum'],
    ['Ayşe', 'Yılmaz', 'Lindenweg 3', '33100', 'Paderborn', 'a@example.org', 'DE02 1203 0000 0000 2020 51', '60,00', 'M-0001', '15.03.2024'],
    ['Jürgen', 'Groß', '', '', '', '', 'DE89370400440532013000', '30', 'M-0002', '01.02.2025']];
  const t = S.ausTabelle(liste, { heute, zweck: 'Mitgliedsbeitrag 2027' });
  assert.deepEqual(t.posten.map(p => [p.klar, p.strasse, p.plzOrt, p.email, p.zweckKlar]), [['Ayşe Yılmaz', 'Lindenweg 3', '33100 Paderborn', 'a@example.org', 'Mitgliedsbeitrag 2027'], ['Jürgen Groß', '', '', '', 'Mitgliedsbeitrag 2027']]);
  assert.equal(t.posten[0].name, 'Ayse Yilmaz', 'in der Bankdatei weiter im SEPA-Zeichensatz');
  assert.equal(S.ibanKurz('DE02 1203 0000 0000 2020 51'), 'DE02 **** 2051');
  // Frist: 14 Tage vor Fälligkeit; Brief drei Werktage (ohne Sonntag) Laufzeit
  assert.deepEqual(S.vorabFrist(new Date(2026, 11, 8), heute), { mail: true, brief: true, tageMail: 18, tageBrief: 14, tage: 14 }, 'Brief Fr → Di (Samstag zählt)');
  assert.deepEqual(S.vorabFrist(new Date(2026, 11, 7), heute), { mail: true, brief: false, tageMail: 17, tageBrief: 13, tage: 14 });
  assert.equal(S.vorabFrist(new Date(2026, 11, 1), heute).mail, false);
  const b = await S.vorab(L, { ...verein, anschrift: 'Sportplatzweg 1\n33100 Musterdorf', faellig: new Date(2026, 11, 7), kontakt: 'kasse@example.org' }, t.posten, { fontkit, regular, bold, heute });
  const d = await L.PDFDocument.load(b);
  assert.equal(d.getPageCount(), 2);
  assert.equal(d.getTitle(), 'Vorabankündigung SEPA-Lastschrift 07.12.2026 – TuS Musterdorf 1920 e.V.');
  const raw = Buffer.from(b).toString('latin1');
  assert.doesNotMatch(raw, /DE02120300000000202051|0000 2020/, 'volle IBAN steht nicht im Schreiben');
  assert.doesNotMatch(raw, /\/JavaScript|\/JS\s/);
  await assert.rejects(S.vorab(L, verein, []), /Keine Lastschriften/);
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'pro.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="sepaVorab" checked/); assert.match(src, /await SepaLastschrift\.vorab\(PDFLib, \{ \.\.\.g, anschrift, faellig \}, t\.posten, await zuwOpts\(\)\)/);
});

test('app-v388: Mandatsänderung (AmdmntInd, OrgnlDbtrAcct, SMNDA, OrgnlMndtId) und Verfall nach 36 Monaten', () => {
  const liste = [['Name', 'IBAN', 'Bisherige IBAN', 'Alte Mandatsreferenz', 'Betrag', 'Mandatsreferenz', 'Mandatsdatum', 'Datum letzter Einzug', 'Lastschriftart'],
    ['Gleiche Bank', 'DE89370400440532013000', 'DE62370400440532013001', '', '10', 'M-1', '01.01.2020', '01.12.2025', ''],
    ['Andere Bank', 'DE89370400440532013000', 'DE02120300000000202051', '', '10', 'M-2', '01.01.2020', '01.12.2025', ''],
    ['Neue Referenz', 'DE89370400440532013000', '', 'ALT-3', '10', 'M-3', '01.01.2020', '', ''],
    ['Unverändert', 'DE89370400440532013000', 'DE89 3704 0044 0532 0130 00', '', '10', 'M-4', '01.01.2020', '', ''],
    ['Verfallen', 'DE89370400440532013000', '', '', '10', 'M-5', '01.01.2020', '15.11.2023', ''],
    ['Erst alt', 'DE89370400440532013000', '', '', '10', 'M-6', '30.11.2023', '', 'FRST'],
    ['Erst knapp', 'DE89370400440532013000', '', '', '10', 'M-7', '02.12.2023', '', 'FRST'],
    ['Bisher falsch', 'DE89370400440532013000', 'DE00123', '', '10', 'M-8', '01.01.2020', '', '']];
  const t = S.ausTabelle(liste, { heute, faellig: verein.faellig });
  assert.deepEqual(t.fehler.map(f => f.replace(/:.*/, '')), ['Zeile 6 (Verfallen)', 'Zeile 7 (Erst alt)', 'Zeile 9 (Bisher falsch)'], t.fehler.join('\n'));
  assert.match(t.fehler[0], /letzte Einzug am 15\.11\.2023 liegt über 36 Monate zurück/); assert.match(t.fehler[1], /Mandat vom 30\.11\.2023 wurde über 36 Monate nicht genutzt/);
  assert.equal(t.posten.length, 5); assert.equal(t.posten[0].letzterEinzug.getFullYear(), 2025, 'Spalte „Datum letzter Einzug“ ist nicht das Mandatsdatum');
  assert.equal(t.posten[0].mandatsdatum.getFullYear(), 2020);
  assert.deepEqual(t.posten.map(p => S.aenderung(p) && [S.aenderung(p).iban, S.aenderung(p).bank, S.aenderung(p).mandat]), [[true, false, false], [true, true, false], [false, false, true], null, null]);
  assert.equal(t.hinweise.length, 3); assert.match(t.hinweise[1], /anderen Bank \(bisher DE02 \*\*\*\* 2051\)/);
  const x = S.xml(verein, t.posten, { jetzt: new Date(Date.UTC(2026, 10, 20, 10)) });
  assert.match(x, /<MndtId>M-1<\/MndtId><DtOfSgntr>2020-01-01<\/DtOfSgntr><AmdmntInd>true<\/AmdmntInd><AmdmntInfDtls><OrgnlDbtrAcct><Id><IBAN>DE62370400440532013001<\/IBAN><\/Id><\/OrgnlDbtrAcct><\/AmdmntInfDtls><\/MndtRltdInf>/);
  assert.match(x, /<MndtId>M-2<\/MndtId><DtOfSgntr>2020-01-01<\/DtOfSgntr><AmdmntInd>true<\/AmdmntInd><AmdmntInfDtls><OrgnlDbtrAgt><FinInstnId><Othr><Id>SMNDA<\/Id><\/Othr><\/FinInstnId><\/OrgnlDbtrAgt><\/AmdmntInfDtls>/);
  assert.match(x, /<MndtId>M-3<\/MndtId><DtOfSgntr>2020-01-01<\/DtOfSgntr><AmdmntInd>true<\/AmdmntInd><AmdmntInfDtls><OrgnlMndtId>ALT-3<\/OrgnlMndtId><\/AmdmntInfDtls>/);
  assert.match(x, /<MndtId>M-4<\/MndtId><DtOfSgntr>2020-01-01<\/DtOfSgntr><\/MndtRltdInf>/);
  // Bankvergleich: BIC vor BLZ, andere Länder, unbekanntes Land → Bankwechsel
  assert.equal(S.gleicheBank('DE02120300000000202051', 'DE89370400440532013000', 'COBADEFFXXX', 'COBADEFF001'), true);
  assert.equal(S.gleicheBank('AT611904300234573201', 'DE89370400440532013000'), false);
  assert.equal(S.gleicheBank('MT84MALT011000012345MTLCAST001S', 'MT84MALT011000012345MTLCAST001S'), false);
  // xml() verweigert verfallene Mandate auch bei direkt übergebenen Posten
  assert.throws(() => S.xml(verein, [{ ...t.posten[0], letzterEinzug: new Date(2023, 0, 1) }]), /Mandat verfallen.*Gleiche Bank/);
  // gemerkter Stand: merken, vergleichen (über Mandatsreferenz, sonst eindeutigen Namen)
  const stand = S.standMerken(t.posten, verein.faellig);
  assert.deepEqual(stand[3], { name: 'Unverändert', mandat: 'M-4', iban: 'DE89370400440532013000', bic: '', einzug: '2026-12-01' });
  const neu = S.mitStand([{ ...t.posten[3], prevIban: '', iban: 'DE02120300000000202051', letzterEinzug: null }, { ...t.posten[2], mandat: 'M-33', prevMandat: '' }, { klar: 'Fremd', mandat: 'X' }], stand);
  assert.deepEqual([neu[0].prevIban, neu[0].letzterEinzug.getDate(), S.aenderung(neu[0]).bank], ['DE89370400440532013000', 1, true]);
  assert.equal(neu[1].prevMandat, 'M-3'); assert.equal(neu[2].prevIban, undefined);
});
