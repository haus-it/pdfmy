// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const O = require('../js/einvoice-out.js');
const E = require('../js/einvoice.js');

const inv = {
  number: 'RE-2026-0001', date: '2026-10-16', delivery: '2026-10-15', due: '2026-10-30', buyerRef: '04011000-12345-67',
  seller: { name: 'Mertens GmbH', street: 'Am Hoppenhof 30A', zip: '33104', city: 'Paderborn', vatId: 'DE123456789', iban: 'DE89 3704 0044 0532 0130 00', bic: 'COBADEFFXXX', contact: 'Wolfgang-Udo Mertens', phone: '+49 5251 123456', email: 'rechnung@mertens.example' },
  buyer: { name: 'Stadt Musterstadt', street: 'Rathausplatz 1', zip: '45127', city: 'Musterstadt', email: 'eingang@musterstadt.example' },
  lines: [{ name: 'Beratung PDFMy-Einführung', qty: 6, unit: 'Std', price: 120 }, { name: 'Schulungsunterlagen', qty: 10, unit: 'Stück', price: 12.5, vat: 7 }],
};

test('E-Rechnung: Summen je Steuersatz korrekt gerundet', () => {
  const t = O.totals(inv);
  assert.equal(t.net, 845); assert.equal(t.tax, 145.55); assert.equal(t.gross, 990.55);   // 720 × 19 % = 136,80; 125 × 7 % = 8,75
  assert.deepEqual(t.taxes.map(x => [x.rate, x.basis, x.tax]), [[19, 720, 136.8], [7, 125, 8.75]]);
});

test('XRechnung (CII): Pflichtangaben, Rundreise mit dem eigenen E-Rechnungs-Leser', () => {
  const { xml, errors } = O.build(inv, { xrechnung: true });
  assert.deepEqual(errors, []);
  assert.match(xml, /xrechnung_3\.0/); assert.match(xml, /<ram:BuyerReference>04011000-12345-67</);
  const d = E.parse(xml);
  assert.equal(d.invoiceNo, 'RE-2026-0001'); assert.equal(d.sender, 'Mertens GmbH'); assert.match(d.amount, /990,55/); assert.equal(d.iban, 'DE89370400440532013000');
  fs.writeFileSync(path.join(os.tmpdir(), 'pdfmy-xrechnung.xml'), xml);
});

test('Pflichtangaben fehlen → verständliche Hinweise', () => {
  const e = O.check({ lines: [] }, true);
  assert.ok(e.includes('Rechnungsnummer fehlt')); assert.ok(e.some(x => /Leitweg-ID/.test(x))); assert.ok(e.some(x => /IBAN/.test(x)));
});

test('Kleinunternehmer (0 %): Steuerbefreiung mit Begründung; Rechnungsnummern fortlaufend', () => {
  const { xml } = O.build({ ...inv, lines: [{ name: 'Leistung', qty: 1, price: 100, vat: 0 }] });
  assert.match(xml, /<ram:CategoryCode>E<\/ram:CategoryCode>/); assert.match(xml, /§ 19 UStG/);
  const ku = O.build({ ...inv, seller: { ...inv.seller, vatId: '', taxNo: '339/5712/9999' }, lines: [{ name: 'X', qty: 1, price: 10, vat: 0 }] }).xml;
  assert.match(ku, /<ram:SellerTradeParty>\s*<ram:ID>339\/5712\/9999<\/ram:ID>/);   // BR-CO-26
  assert.equal(O.nextNumber('RE-2026-0041', 2026), 'RE-2026-0042'); assert.equal(O.nextNumber('RE-2025-0099', 2026), 'RE-2026-0001');
});

test('Einzelpreis mit bis zu 4 Nachkommastellen (app-v388)', () => {
  const E = require('../js/einvoice-out.js');
  const inv = { number: '1', date: '2026-12-10', seller: { name: 'A', street: 'x', zip: '1', city: 'c', country: 'DE', vatId: 'DE123456789' }, buyer: { name: 'B', street: 'y', zip: '2', city: 'd', country: 'DE' },
    lines: [{ name: 'Strom', qty: 1000, price: 0.1234, vat: 19 }, { name: 'X', qty: 1, price: 10, vat: 19 }] };
  const x = String(E.build(inv).xml || E.build(inv));
  assert.match(x, /<ram:ChargeAmount>0\.1234</); assert.match(x, /<ram:ChargeAmount>10\.00</); assert.match(x, /LineTotalAmount>123\.40</);
});

// Steuerfälle, Nachlass/Zuschlag, Skonto, Leistungszeitraum (app-v388)
const ok = xml => { const r = E.check(xml); assert.equal(r.ok, true, JSON.stringify(r.items.filter(i => i.level === 'fehler'))); return r; };
const base = { ...inv, buyer: { ...inv.buyer, vatId: 'DE987654321' } };

test('Reverse Charge (AE, § 13b UStG): Befreiungsgrund, USt-IdNr. beider Seiten, 0 % (app-v388)', () => {
  const rc = { ...base, taxCase: 'AE', lines: [{ name: 'Bauleistung', qty: 1, price: 1000 }] };
  const { xml, errors, totals: t } = O.build(rc, { xrechnung: true });
  assert.deepEqual(errors, []); ok(xml);
  assert.equal(t.net, 1000); assert.equal(t.tax, 0); assert.equal(t.gross, 1000);
  assert.match(xml, /<ram:ExemptionReason>Steuerschuldnerschaft des Leistungsempfängers \(§ 13b UStG\)<\/ram:ExemptionReason><ram:BasisAmount>1000\.00<\/ram:BasisAmount><ram:CategoryCode>AE<\/ram:CategoryCode><ram:ExemptionReasonCode>VATEX-EU-AE<\/ram:ExemptionReasonCode><ram:RateApplicablePercent>0</);
  assert.match(xml, /<ram:BuyerTradeParty>[\s\S]*schemeID="VA">DE987654321</);
  const e = O.check({ ...rc, buyer: { ...rc.buyer, vatId: '' } });
  assert.ok(e.includes('Reverse Charge: USt-IdNr. des Leistungsempfängers fehlt'));
});

test('Innergemeinschaftliche Lieferung (K): Lieferland und Lieferdatum Pflicht (app-v388)', () => {
  const ig = { ...base, buyer: { ...base.buyer, country: 'AT', vatId: 'ATU12345678' }, lines: [{ name: 'Ware', qty: 2, price: 250, cat: 'K' }] };
  const { xml, errors } = O.build(ig);
  assert.deepEqual(errors, []); ok(xml);
  assert.match(xml, /<ram:ShipToTradeParty><ram:PostalTradeAddress><ram:CountryID>AT</); assert.match(xml, /VATEX-EU-IC/); assert.match(xml, /§ 6a UStG/);
  const e = O.check({ ...ig, delivery: '', buyer: { ...ig.buyer, country: 'DE' } });
  assert.ok(e.some(x => /Lieferland/.test(x))); assert.ok(e.some(x => /Leistungszeitraum fehlt/.test(x)));
});

test('Ausfuhr (G) und nicht steuerbar (O) (app-v388)', () => {
  const g = O.build({ ...base, buyer: { ...base.buyer, country: 'US', vatId: '' }, taxCase: 'G', lines: [{ name: 'Maschine', qty: 1, price: 5000 }] });
  assert.deepEqual(g.errors, []); ok(g.xml); assert.match(g.xml, /<ram:CategoryCode>G<\/ram:CategoryCode><ram:ExemptionReasonCode>VATEX-EU-G</);
  const oi = { ...base, seller: { ...base.seller, taxNo: '339/5712/9999' }, taxCase: 'O', lines: [{ name: 'Schadenersatz', qty: 1, price: 300 }] };
  const o = O.build(oi);
  assert.deepEqual(o.errors, []); ok(o.xml);
  assert.doesNotMatch(o.xml, /schemeID="VA"/);   // BR-O-02 bis -04
  assert.doesNotMatch(o.xml, /<ram:CategoryCode>O<\/ram:CategoryCode>(<ram:ExemptionReasonCode>[^<]*<\/ram:ExemptionReasonCode>)?<ram:RateApplicablePercent>/);
  assert.match(o.xml, /<ram:SellerTradeParty>\s*<ram:ID>339\/5712\/9999</);
  const mix = O.check({ ...oi, lines: [...oi.lines, { name: 'X', qty: 1, price: 1, cat: 'S', vat: 19 }] });
  assert.ok(mix.some(x => /nicht mit anderen Steuerarten/.test(x)));
});

test('Gemischte Steuerarten je Position: Gruppen nach Kategorie und Satz (app-v388)', () => {
  const t = O.totals({ ...base, lines: [{ name: 'a', qty: 1, price: 100 }, { name: 'b', qty: 1, price: 50, cat: 'AE' }, { name: 'c', qty: 1, price: 10, vat: 7 }] });
  assert.deepEqual(t.taxes.map(x => [x.cat, x.rate, x.basis, x.tax]), [['S', 19, 100, 19], ['S', 7, 10, 0.7], ['AE', 0, 50, 0]]);
  ok(O.build({ ...base, lines: [{ name: 'a', qty: 1, price: 100 }, { name: 'b', qty: 1, price: 50, cat: 'AE' }] }).xml);
});

test('Nachlass und Zuschlag auf Belegebene (BT-107/108), Skonto, Leistungszeitraum (app-v388)', () => {
  const r = { ...inv, periodStart: '2026-10-01', periodEnd: '2026-10-31', skonto: { days: 14, percent: 2 },
    allowances: [{ reason: 'Treuerabatt', percent: 10 }, { charge: true, reason: 'Versandkosten', amount: 15, vat: 19 }, { reason: 'Mengenrabatt', amount: 5, vat: 7 }] };
  const { xml, errors, totals: t } = O.build(r, { xrechnung: true });
  assert.deepEqual(errors, []); ok(xml);
  // 720 − 72 + 15 = 663 × 19 % = 125,97; 125 − 5 = 120 × 7 % = 8,40
  assert.equal(t.lineTotal, 845); assert.equal(t.allowanceTotal, 77); assert.equal(t.chargeTotal, 15); assert.equal(t.net, 783);
  assert.deepEqual(t.taxes.map(x => [x.rate, x.basis, x.tax]), [[19, 663, 125.97], [7, 120, 8.4]]);
  assert.equal(t.tax, 134.37); assert.equal(t.gross, 917.37);
  assert.match(xml, /<ram:ChargeTotalAmount>15\.00<\/ram:ChargeTotalAmount>\s*<ram:AllowanceTotalAmount>77\.00</);
  assert.match(xml, /<udt:Indicator>false<\/udt:Indicator><\/ram:ChargeIndicator>\s*<ram:CalculationPercent>10\.00<\/ram:CalculationPercent>\s*<ram:BasisAmount>720\.00</);
  assert.match(xml, /<ram:Reason>Versandkosten<\/ram:Reason>/);
  assert.match(xml, /<ram:BillingSpecifiedPeriod><ram:StartDateTime><udt:DateTimeString format="102">20261001<[\s\S]*20261031/);
  assert.match(xml, /bei Zahlung innerhalb von 14 Tagen 2 % Skonto\n#SKONTO#TAGE=14#PROZENT=2\.00#\n</);
  assert.match(E.parse(xml).amount, /917,37/);
  const e = O.check({ ...r, allowances: [{ amount: 5 }], periodEnd: '2026-09-01', skonto: { days: 14 } });
  assert.ok(e.includes('Nachlass 1: Grund fehlt')); assert.ok(e.some(x => /Ende liegt vor dem Beginn/.test(x))); assert.ok(e.some(x => /^Skonto/.test(x)));
});

test('Verkäufer in AT/CH: Landessätze und CHF (app-v388)', () => {
  const at = { ...inv, seller: { ...inv.seller, country: 'AT', vatId: 'ATU12345678' }, lines: [{ name: 'a', qty: 1, price: 100, vat: 20 }, { name: 'b', qty: 1, price: 100, vat: 13 }, { name: 'c', qty: 1, price: 100, vat: 10 }] };
  const a = O.build(at); assert.deepEqual(a.errors, []); ok(a.xml); assert.equal(a.totals.tax, 43);
  assert.ok(O.check({ ...at, lines: [{ name: 'a', qty: 1, price: 1, vat: 19 }] }).some(x => /19 % ist in AT nicht zulässig/.test(x)));
  const ch = { ...inv, currency: 'CHF', seller: { ...inv.seller, country: 'CH', vatId: 'CHE-123.456.789 MWST', iban: 'CH93 0076 2011 6238 5295 7' }, buyer: { ...inv.buyer, country: 'CH' },
    lines: [{ name: 'a', qty: 1, price: 100, vat: 8.1 }, { name: 'b', qty: 1, price: 100, vat: 2.6 }, { name: 'c', qty: 1, price: 100, vat: 3.8 }] };
  const c = O.build(ch); assert.deepEqual(c.errors, []); ok(c.xml);
  assert.match(c.xml, /<ram:InvoiceCurrencyCode>CHF</); assert.match(c.xml, /<ram:TaxTotalAmount currencyID="CHF">14\.50</);
  assert.ok(O.check({ ...inv, lines: [{ name: 'a', qty: 1, price: 1, vat: 16 }] }).some(x => /16 % ist in DE nicht zulässig/.test(x)));
});

test('Gutschrift und Rechnungskorrektur mit Bezug (app-v388)', () => {
  const O = require('../js/einvoice-out.js'), E = require('../js/einvoice.js');
  const inv = { number: 'K-1', date: '2026-12-10', kind: 'korrektur', refNo: 'R-2026-17', refDate: '2026-11-30', seller: { name: 'A', street: 'x', zip: '1', city: 'c', country: 'DE', vatId: 'DE123456789', iban: 'DE89370400440532013000' },
    buyer: { name: 'B', street: 'y', zip: '2', city: 'd', country: 'DE' }, lines: [{ name: 'Korrektur', qty: 1, price: 10, vat: 19 }] };
  const r = O.build(inv); assert.deepEqual(r.errors, []);
  assert.match(r.xml, /<ram:TypeCode>384</); assert.match(r.xml, /<ram:InvoiceReferencedDocument><ram:IssuerAssignedID>R-2026-17</);
  assert.equal(E.check(r.xml).ok, true);
  assert.ok(O.build({ ...inv, refNo: '' }).errors.some(x => /ursprünglichen Rechnung/.test(x)));
  assert.match(O.build({ ...inv, kind: 'gutschrift' }).xml, /<ram:TypeCode>381</);
});
