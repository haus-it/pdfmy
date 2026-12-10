// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../js/bank.js');

const camt = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08"><BkToCstmrStmt><Stmt>
<Ntry><Amt Ccy="EUR">1520.24</Amt><CdtDbtInd>DBIT</CdtDbtInd><BookgDt><Dt>2026-10-20</Dt></BookgDt>
 <NtryDtls><TxDtls><RltdPties><Cdtr><Nm>Stadtwerke Musterstadt GmbH</Nm></Cdtr><CdtrAcct><Id><IBAN>DE89370400440532013000</IBAN></Id></CdtrAcct></RltdPties>
 <RmtInf><Ustrd>Rechnung 2026-48213 Kd 4711</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>
<Ntry><Amt Ccy="EUR">89.90</Amt><CdtDbtInd>DBIT</CdtDbtInd><BookgDt><Dt>2026-10-21</Dt></BookgDt>
 <NtryDtls><TxDtls><RltdPties><Cdtr><Nm>Telekom Deutschland GmbH</Nm></Cdtr></RltdPties><RmtInf><Ustrd>Kundenkonto 55 1234</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>
<Ntry><Amt Ccy="EUR">250.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><BookgDt><Dt>2026-10-21</Dt></BookgDt>
 <NtryDtls><TxDtls><RltdPties><Dbtr><Nm>Kunde AG</Nm></Dbtr></RltdPties><RmtInf><Ustrd>RE 77</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>
</Stmt></BkToCstmrStmt></Document>`;

test('CAMT.053: Datum, Betrag (Soll negativ), Gegenpartei, Verwendungszweck', () => {
  const t = B.parse(camt, 'auszug.xml');
  assert.equal(t.length, 3);
  assert.deepEqual(t[0], { date: '2026-10-20', amount: -1520.24, name: 'Stadtwerke Musterstadt GmbH', iban: 'DE89370400440532013000', purpose: 'Rechnung 2026-48213 Kd 4711' });
  assert.equal(t[2].amount, 250);
});

test('CSV (Sparkasse-Format): Spalten an der Kopfzeile erkannt', () => {
  const csv = '﻿"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"Betrag";"Waehrung"\r\n' +
    '"DE00";"20.10.26";"20.10.26";"LASTSCHRIFT";"Rechnung 2026-48213";"Stadtwerke Musterstadt GmbH";"DE89370400440532013000";"-1.520,24";"EUR"\r\n' +
    '"DE00";"21.10.26";"21.10.26";"GUTSCHRIFT";"RE 77";"Kunde AG";"DE44";"250,00";"EUR"\r\n';
  const t = B.parse(csv, 'umsaetze.csv');
  assert.equal(t.length, 2);
  assert.deepEqual(t[0], { date: '2026-10-20', amount: -1520.24, name: 'Stadtwerke Musterstadt GmbH', iban: 'DE89370400440532013000', purpose: 'Rechnung 2026-48213' });
});

test('Abgleich: Rechnung sicher (Betrag + Nummer), Telekom über Betrag + Name, falscher Betrag bleibt offen', () => {
  const entries = [
    { id: 'a', sender: 'Stadtwerke Musterstadt GmbH', amount: '1.520,24 EUR', invoiceNo: '2026-48213', date: '2026-10-07', status: 'offen' },
    { id: 'b', sender: 'Telekom Deutschland GmbH', amount: '89,90 EUR', date: '2026-10-05', status: 'offen' },
    { id: 'c', sender: 'Versicherung AG', amount: '300,00 EUR', date: '2026-10-01', status: 'offen' },
    { id: 'd', sender: 'Stadtwerke', amount: '1.520,24 EUR', status: 'bezahlt' },
  ];
  const m = B.match(B.parse(camt, 'a.xml'), entries);
  assert.deepEqual(m.map(x => [x.entry.id, x.sure]), [['a', true], ['b', false]]);
  assert.match(m[0].why, /Rechnungs-Nr/);
});

test('app-v388: Zahlungsrichtung, DKB-Spalten, Skonto, Schweizer Zahlen', () => {
  const B = require('../js/bank.js');
  const offen = [{ amount: '100,00', invoiceNo: 'RE-12345', sender: 'Firma Muster GmbH', date: '2026-11-20', status: 'offen' }];
  // Eingang in gleicher Höhe ist keine Zahlung einer Eingangsrechnung
  assert.deepEqual(B.match([{ date: '2026-12-01', amount: 100, name: 'Firma Muster', purpose: 'RE-12345' }], offen), []);
  // Gutschrift: Eingang passt
  assert.equal(B.match([{ date: '2026-12-01', amount: 100, name: 'Firma Muster', purpose: 'RE-12345' }], [{ ...offen[0], type: 'Gutschrift' }]).length, 1);
  // Skonto: 2 % weniger, nur mit Rechnungsnummer, nie „sicher“
  const sk = B.match([{ date: '2026-12-02', amount: -98, name: 'Firma Muster', purpose: 'RE-12345' }], offen);
  assert.equal(sk.length, 1); assert.equal(sk[0].sure, false); assert.match(sk[0].why, /Skonto/);
  assert.deepEqual(B.match([{ date: '2026-12-02', amount: -98, name: 'Firma Muster', purpose: 'Miete' }], offen), []);
  // DKB: „Umsatztyp“ vor „Betrag (€)“, Gegenpartei je nach Richtung
  const dkb = B.parseCsv('Buchungsdatum;Wertstellung;Status;Zahlungspflichtige*r;Zahlungsempfänger*in;Verwendungszweck;Umsatztyp;IBAN;Betrag (€)\n01.12.26;01.12.26;Gebucht;Ich;Stadtwerke;RE 77;Ausgang;DE00;-55,20\n02.12.26;02.12.26;Gebucht;Arbeitgeber;Ich;Gehalt;Eingang;DE01;2.000,00');
  assert.deepEqual(dkb.map(t => [t.amount, t.name]), [[-55.2, 'Stadtwerke'], [2000, 'Arbeitgeber']]);
  assert.equal(B.num("1'520.25"), 1520.25); assert.equal(B.num('CHF 99.90'), 99.9); assert.equal(B.num('1.234,50 €'), 1234.5);
});

test('app-v388: Rücklastschriften erkennen (CAMT, CSV), Grund im Klartext, Mitglied zuordnen, kein Rechnungsabgleich', () => {
  const camtR = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08"><BkToCstmrStmt><Stmt>
<Ntry><Amt Ccy="EUR">63.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><BookgDt><Dt>2026-12-04</Dt></BookgDt>
 <BkTxCd><Domn><Cd>PMNT</Cd><Fmly><Cd>IDDT</Cd><SubFmlyCd>UPDD</SubFmlyCd></Fmly></Domn></BkTxCd>
 <NtryDtls><TxDtls><Refs><EndToEndId>PDFMY-2026-1</EndToEndId><MndtId>M-0001</MndtId></Refs>
 <Chrgs><Rcrd><Amt Ccy="EUR">3.00</Amt></Rcrd></Chrgs>
 <RltdPties><Dbtr><Nm>Ayse Yilmaz</Nm></Dbtr><DbtrAcct><Id><IBAN>DE02120300000000202051</IBAN></Id></DbtrAcct><Cdtr><Nm>TuS Musterdorf</Nm></Cdtr></RltdPties>
 <RmtInf><Ustrd>Mitgliedsbeitrag 2027</Ustrd></RmtInf><RtrInf><Rsn><Cd>AM04</Cd></Rsn></RtrInf></TxDtls></NtryDtls></Ntry>
<Ntry><Amt Ccy="EUR">60.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><BookgDt><Dt>2026-12-05</Dt></BookgDt>
 <NtryDtls><TxDtls><RltdPties><Cdtr><Nm>Sporthaus</Nm></Cdtr></RltdPties><RmtInf><Ustrd>RE-4711</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>
</Stmt></BkToCstmrStmt></Document>`;
  const t = B.parse(camtR, 'a.xml');
  assert.equal(t[0].ruecklastschrift, true); assert.equal(t[0].code, 'AM04'); assert.equal(t[0].grund, 'Konto nicht gedeckt');
  assert.equal(t[0].name, 'Ayse Yilmaz', 'Gegenpartei ist das Mitglied'); assert.equal(t[0].mandat, 'M-0001'); assert.equal(t[0].entgelt, 3);
  assert.equal(t[1].ruecklastschrift, undefined, 'normale Zahlung unverändert');
  const r = B.ruecklastschriften(t, { posten: [{ mandat: 'M-0001', iban: 'DE02120300000000202051', klar: 'Ayşe Yılmaz' }] });
  assert.equal(r.length, 1); assert.equal(r[0].mitglied, 'Ayşe Yılmaz'); assert.equal(r[0].betrag, 63); assert.match(r[0].hinweis, /Mitglied ansprechen/);
  // Rechnung über 63,00 darf nicht mit der Rücklastschrift „bezahlt“ werden
  const a = B.abgleich(t, [{ sender: 'Ayse Yilmaz', amount: '63,00', status: 'offen' }, { sender: 'Sporthaus', amount: '60,00', invoiceNo: 'RE-4711', status: 'offen' }]);
  assert.equal(a.zuordnungen.length, 1); assert.equal(a.zuordnungen[0].entry.sender, 'Sporthaus'); assert.equal(a.ruecklastschriften.length, 1);
  // CSV (Sparkasse): Buchungstext, Rückgabecode im Verwendungszweck, MREF/EREF
  const csv = '"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Mandatsreferenz";"Kundenreferenz (End-to-End)";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"Betrag";"Waehrung"\n' +
    '"DE00";"03.12.26";"03.12.26";"RUECKLASTSCHRIFT";"Mitgliedsbeitrag MD06";"M-0002";"E2E-7";"Juergen Gross";"DE89370400440532013000";"-30,00";"EUR"\n' +
    '"DE00";"03.12.26";"03.12.26";"LASTSCHRIFT";"Strom Dezember";"";"";"Stadtwerke";"DE89370400440532013000";"-80,00";"EUR"\n';
  const c = B.parse(csv, 'x.csv');
  assert.deepEqual([c[0].ruecklastschrift, c[0].code, c[0].grund, c[0].mandat, c[0].e2e], [true, 'MD06', 'Widerspruch des Zahlers', 'M-0002', 'E2E-7']);
  assert.equal(c[1].ruecklastschrift, undefined);
  // Nur Text: Stichwort, Code mit MREF, Klartextgrund; positive Beträge und Code ohne Einzugsbezug nicht
  assert.equal(B.rueckInfo({ amount: -12, purpose: 'RETOURE SEPA-LASTSCHRIFT AC04 MREF+M-9 EREF+X1' }).grund, 'Konto erloschen');
  assert.equal(B.rueckInfo({ amount: -12, purpose: 'Rückbelastung mangels Deckung' }).code, 'AM04');
  assert.equal(B.rueckInfo({ amount: -12, purpose: 'SEPA-Lastschrift SL01 MREF+M-3' }).grund, 'Lastschriftsperre oder Positivliste beim Zahler');
  assert.equal(B.rueckInfo({ amount: -12, purpose: 'Rücklastschrift' }).grund, 'Rücklastschrift (Grund nicht angegeben)');
  assert.equal(B.rueckInfo({ amount: 12, purpose: 'Rücklastschrift AM04' }), null);
  assert.equal(B.rueckInfo({ amount: -12, purpose: 'Bestellung MS02 Zubehör' }), null);
  assert.equal(B.GRUENDE.AC06, 'Konto gesperrt'); assert.equal(B.GRUENDE.MS03, 'Rückgabe durch die Bank ohne Angabe von Gründen');
});
