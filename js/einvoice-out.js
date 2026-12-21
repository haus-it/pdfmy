// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ausgehende E-Rechnungen nach EN 16931 (CII-Syntax): ZUGFeRD 2.3 / Factur-X 1.07 (Profil EN 16931) und XRechnung 3.0.
   build(inv, { xrechnung }) → { xml, totals, errors }. Reine Funktion – auch in Node-Tests nutzbar. */
(function (root) {
  'use strict';
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100, f2 = n => r2(n).toFixed(2);
  // Einzelpreis: bis zu 4 Nachkommastellen (z. B. 0,1234 €/kWh) – EN 16931 erlaubt sie beim Preis, nur Beträge haben 2 (app-v388)
  const pr = n => { const s = (Math.round(n * 10000) / 10000).toFixed(4).replace(/0{1,2}$/, ''); return s; };
  const esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
  const d102 = iso => String(iso || '').replace(/-/g, '');
  const UNITS = { Stück: 'H87', Stk: 'H87', Std: 'HUR', Stunde: 'HUR', Tag: 'DAY', Monat: 'MON', Pauschale: 'LS', kg: 'KGM', m: 'MTR', km: 'KMT', l: 'LTR', 'm²': 'MTK' };
  const KU_REASON = 'Kein Ausweis von Umsatzsteuer, da Kleinunternehmer gemäß § 19 UStG';
  /* Steuerfälle (app-v388): Kategorie je Position (line.cat) oder je Rechnung (inv.taxCase).
     S = Regelsteuersatz, E = steuerfrei (Kleinunternehmer), AE = Reverse Charge, K = innergemeinschaftliche Lieferung,
     G = Ausfuhr in ein Drittland, O = nicht steuerbar. Befreiungsgrund (BT-120) und Code (BT-121) je Land des Verkäufers. */
  const CATS = ['S', 'E', 'AE', 'K', 'G', 'O'];
  const VATEX = { AE: 'VATEX-EU-AE', K: 'VATEX-EU-IC', G: 'VATEX-EU-G', O: 'VATEX-EU-O' };
  const REASONS = {
    DE: { E: KU_REASON, AE: 'Steuerschuldnerschaft des Leistungsempfängers (§ 13b UStG)', K: 'Steuerfreie innergemeinschaftliche Lieferung (§ 4 Nr. 1 Buchst. b, § 6a UStG)', G: 'Steuerfreie Ausfuhrlieferung (§ 4 Nr. 1 Buchst. a, § 6 UStG)', O: 'Nicht im Inland steuerbare Leistung' },
    AT: { E: 'Umsatzsteuerfrei aufgrund der Kleinunternehmerregelung (§ 6 Abs. 1 Z 27 UStG)', AE: 'Übergang der Steuerschuld auf den Leistungsempfänger (§ 19 Abs. 1 UStG)', K: 'Steuerfreie innergemeinschaftliche Lieferung (Art. 6 Abs. 1 UStG)', G: 'Steuerfreie Ausfuhrlieferung (§ 6 Abs. 1 Z 1, § 7 UStG)', O: 'Nicht im Inland steuerbare Leistung' },
    '*': { E: 'Steuerbefreiter Umsatz', AE: 'Steuerschuldnerschaft des Leistungsempfängers', K: 'Steuerfreie innergemeinschaftliche Lieferung', G: 'Steuerfreie Ausfuhrlieferung', O: 'Nicht steuerbarer Umsatz' },
  };
  // Zulässige Regelsteuersätze je Land des Verkäufers (andere Länder werden nicht geprüft)
  const RATES = { DE: [19, 7], AT: [20, 13, 10], CH: [8.1, 2.6, 3.8] };
  const land = inv => String((inv.seller || {}).country || 'DE').toUpperCase();
  const reasonFor = (inv, cat) => cat === 'S' ? '' : inv.taxReason || (REASONS[land(inv)] || REASONS['*'])[cat] || REASONS['*'][cat];
  const currency = inv => /^[A-Za-z]{3}$/.test(String(inv.currency || '').trim()) ? String(inv.currency).trim().toUpperCase() : 'EUR';
  // Kategorie einer Position: ausdrücklich gewählt, sonst Steuerfall der Rechnung, sonst wie bisher (Satz > 0 → S, 0 → E)
  const catOf = (inv, l) => { const c = String(l.cat || inv.taxCase || '').toUpperCase(); return CATS.includes(c) ? c : null; };
  const rateOf = (cat, vat) => cat && cat !== 'S' ? 0 : vat === '' || vat == null ? 19 : +vat;
  const gkey = (cat, rate) => cat + '|' + rate;   // Steuergruppe = Kategorie + Satz

  // Summen je Steuerkategorie und Satz (BR-CO-14 ff., BR-CO-13; BT-106 bis BT-112)
  // Art des Belegs (BT-3, app-v388): 380 Rechnung, 381 Gutschrift, 384 Rechnungskorrektur – Bezug auf die ursprüngliche Rechnung in BT-25/26
  const typeCode = inv => inv.kind === 'korrektur' ? 384 : inv.kind === 'gutschrift' || inv.credit ? 381 : 380;
  function totals(inv) {
    const lines = (inv.lines || []).map((l, i) => { const c = catOf(inv, l), vat = rateOf(c, l.vat); return { ...l, n: i + 1, qty: +l.qty || 0, price: +l.price || 0, vat, cat: c || (vat > 0 ? 'S' : 'E') }; })
      .map(l => ({ ...l, net: r2(l.qty * l.price) }));
    const groups = {}, grp = (cat, rate) => (groups[gkey(cat, rate)] ||= { rate, cat, lineBasis: 0, allowance: 0, charge: 0, basis: 0 });
    for (const l of lines) { const g = grp(l.cat, l.vat); g.lineBasis = r2(g.lineBasis + l.net); }
    const first = lines[0] || { cat: 'S', vat: 19 };
    // Nachlässe (charge falsch) und Zuschläge (charge wahr) auf Belegebene: Betrag oder Prozent der Positionen derselben Steuergruppe
    const allowances = (inv.allowances || []).map((a, i) => {
      // ohne Angabe gilt die Steuergruppe der ersten Position
      let c = catOf(inv, a), rate;
      if (a.vat == null || a.vat === '') { c ||= first.cat; rate = c === first.cat ? first.vat : rateOf(c, ''); }
      else { c ||= +a.vat > 0 ? 'S' : 'E'; rate = rateOf(c, a.vat); }
      const g = grp(c, rate), pct = a.percent === '' || a.percent == null ? null : +a.percent;
      const base = pct != null ? (a.base === '' || a.base == null ? g.lineBasis : +a.base) : null;
      const amount = r2(pct != null ? base * pct / 100 : +a.amount || 0);
      return { n: i + 1, charge: !!a.charge, reason: String(a.reason || '').trim(), cat: c, rate, percent: pct, base: base == null ? null : r2(base), amount };
    });
    for (const a of allowances) { const g = groups[gkey(a.cat, a.rate)]; if (a.charge) g.charge = r2(g.charge + a.amount); else g.allowance = r2(g.allowance + a.amount); }
    const taxes = Object.values(groups).sort((a, b) => b.rate - a.rate || CATS.indexOf(a.cat) - CATS.indexOf(b.cat)).map(g => {
      const basis = r2(g.lineBasis - g.allowance + g.charge);
      return { rate: g.rate, basis, cat: g.cat, tax: r2(basis * g.rate / 100), reason: reasonFor(inv, g.cat), code: VATEX[g.cat] || '' };
    });
    const lineTotal = r2(lines.reduce((s, l) => s + l.net, 0)), allowanceTotal = r2(allowances.filter(a => !a.charge).reduce((s, a) => s + a.amount, 0)), chargeTotal = r2(allowances.filter(a => a.charge).reduce((s, a) => s + a.amount, 0));
    const net = r2(lineTotal - allowanceTotal + chargeTotal), tax = r2(taxes.reduce((s, t) => s + t.tax, 0));
    return { lines, taxes, allowances, lineTotal, allowanceTotal, chargeTotal, net, tax, gross: r2(net + tax), currency: currency(inv) };
  }
  // Skonto als Zahlungsbedingung im XRechnung-Format „#SKONTO#TAGE=14#PROZENT=2.00#“ (BR-DE-18); inv.skonto = { days, percent } oder Liste davon
  const skontoList = inv => (Array.isArray(inv.skonto) ? inv.skonto : inv.skonto ? [inv.skonto] : []).filter(k => k && (k.days || k.percent));
  const skontoLines = inv => skontoList(inv).map(k => `#SKONTO#TAGE=${Math.round(+k.days || 0)}#PROZENT=${(+k.percent || 0).toFixed(2)}#${k.base ? `BASISBETRAG=${f2(+k.base)}#` : ''}`);
  const dDE = iso => String(iso || '').split('-').reverse().join('.');
  const pctDE = p => String(+(+p).toFixed(2)).replace('.', ',');
  // Pflichtangaben prüfen (EN 16931 + XRechnung-Zusatzregeln BR-DE-*) – verständliche Meldungen statt kryptischer Validator-Fehler
  function check(inv, xr) {
    const e = [], s = inv.seller || {}, b = inv.buyer || {};
    if (!inv.number) e.push('Rechnungsnummer fehlt');
    if (!inv.date) e.push('Rechnungsdatum fehlt');
    if (inv.kind === 'korrektur' && !inv.refNo) e.push('Rechnungskorrektur: Nummer der ursprünglichen Rechnung angeben');
    if (!(inv.lines || []).length) e.push('Mindestens eine Position angeben');
    if (!s.name) e.push('Ihr Firmenname fehlt'); if (!s.street || !s.zip || !s.city) e.push('Ihre Anschrift (Straße, PLZ, Ort) ist unvollständig');
    if (!s.vatId && !s.taxNo) e.push('USt-IdNr. oder Steuernummer (Verkäufer) fehlt');
    if (!s.iban) e.push('Ihre IBAN fehlt (für die Überweisung)');
    if (!b.name) e.push('Name des Rechnungsempfängers fehlt'); if (!b.zip || !b.city) e.push('Anschrift des Empfängers (PLZ, Ort) fehlt');
    if (xr) {
      if (!inv.buyerRef) e.push('XRechnung: Leitweg-ID bzw. Käuferreferenz fehlt');
      if (!s.contact || !s.phone || !s.email) e.push('XRechnung: Ansprechpartner, Telefon und E-Mail (Verkäufer) sind Pflicht');
      if (!b.email) e.push('XRechnung: E-Mail-Adresse des Empfängers fehlt');
    }
    // Steuerfälle, Nachlässe/Zuschläge, Skonto, Leistungszeitraum, Währung (app-v388)
    const t = totals(inv), cats = new Set(t.lines.map(l => l.cat)), sc = land(inv), bc = String(b.country || 'DE').toUpperCase();
    const tc = String(inv.taxCase || '').toUpperCase();
    if (tc && !CATS.includes(tc)) e.push(`Unbekannter Steuerfall „${inv.taxCase}“`);
    t.lines.forEach(l => { const c = String(l.cat || '').toUpperCase(); if (inv.lines[l.n - 1].cat && !CATS.includes(String(inv.lines[l.n - 1].cat).toUpperCase())) e.push(`Position ${l.n}: unbekannte Steuerart „${inv.lines[l.n - 1].cat}“`);
      if (c === 'S' && !(l.vat > 0)) e.push(`Position ${l.n}: Bei Regelbesteuerung muss der Steuersatz größer als 0 % sein`);
      else if (c === 'S' && RATES[sc] && !RATES[sc].includes(l.vat)) e.push(`Position ${l.n}: Steuersatz ${String(l.vat).replace('.', ',')} % ist in ${sc} nicht zulässig (zulässig: ${RATES[sc].map(r => String(r).replace('.', ',') + ' %').join(', ')})`); });
    if (cats.has('AE')) { if (!s.vatId) e.push('Reverse Charge: Ihre USt-IdNr. fehlt'); if (!b.vatId) e.push('Reverse Charge: USt-IdNr. des Leistungsempfängers fehlt'); }
    if (cats.has('K')) {
      if (!s.vatId) e.push('Innergemeinschaftliche Lieferung: Ihre USt-IdNr. fehlt');
      if (!b.vatId) e.push('Innergemeinschaftliche Lieferung: USt-IdNr. des Käufers fehlt');
      const dc = String(inv.deliveryCountry || b.country || '').toUpperCase();
      if (!dc || dc === sc) e.push('Innergemeinschaftliche Lieferung: Lieferland (anderer EU-Staat) fehlt');
      if (!inv.delivery && !inv.periodStart && !inv.periodEnd) e.push('Innergemeinschaftliche Lieferung: Liefer- bzw. Leistungsdatum oder Leistungszeitraum fehlt');
    }
    if (cats.has('G') && !s.vatId) e.push('Ausfuhrlieferung: Ihre USt-IdNr. fehlt');
    if (cats.has('O')) {
      if (cats.size > 1) e.push('Nicht steuerbare Positionen dürfen nicht mit anderen Steuerarten in einer Rechnung stehen');
      if (!s.taxNo) e.push('Nicht steuerbar: bitte Ihre Steuernummer angeben – die USt-IdNr. darf auf dieser Rechnung nicht erscheinen');
    }
    t.allowances.forEach(a => { const k = `${a.charge ? 'Zuschlag' : 'Nachlass'} ${a.n}`;
      if (!a.reason) e.push(`${k}: Grund fehlt`);
      if (!(a.amount > 0)) e.push(`${k}: Betrag fehlt`);
      if (!t.lines.some(l => l.cat === a.cat && l.vat === a.rate)) e.push(`${k}: Steuerart und Satz kommen in keiner Position vor`); });
    t.taxes.forEach(x => { if (x.basis < 0) e.push(`Nachlässe übersteigen die Positionen (${x.cat === 'S' ? `USt ${String(x.rate).replace('.', ',')} %` : 'Steuerart ' + x.cat})`); });
    skontoList(inv).forEach(k => { if (!(+k.days > 0) || !(+k.percent > 0) || +k.percent >= 100) e.push('Skonto: Tage und Prozentsatz angeben (z. B. 14 Tage, 2 %)'); });
    if (inv.periodStart && inv.periodEnd && inv.periodEnd < inv.periodStart) e.push('Leistungszeitraum: Ende liegt vor dem Beginn');
    if (inv.currency && !/^[A-Za-z]{3}$/.test(String(inv.currency).trim())) e.push('Währung bitte als dreistelligen Code angeben (z. B. EUR oder CHF)');
    return e;
  }
  function party(p, role, xr, noVat) {
    if (noVat) p = { ...p, vatId: '' };   // BR-O-02 bis -04: bei „nicht steuerbar“ keine USt-IdNr. ausgeben (app-v388)
    const contact = role === 'seller' && (p.contact || p.phone || p.email) ? `
        <ram:DefinedTradeContact>${p.contact ? `<ram:PersonName>${esc(p.contact)}</ram:PersonName>` : ''}${p.phone ? `
          <ram:TelephoneUniversalCommunication><ram:CompleteNumber>${esc(p.phone)}</ram:CompleteNumber></ram:TelephoneUniversalCommunication>` : ''}${p.email ? `
          <ram:EmailURIUniversalCommunication><ram:URIID>${esc(p.email)}</ram:URIID></ram:EmailURIUniversalCommunication>` : ''}
        </ram:DefinedTradeContact>` : '';
    const tax = role === 'seller' ? [p.taxNo && `<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">${esc(p.taxNo)}</ram:ID></ram:SpecifiedTaxRegistration>`, p.vatId && `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${esc(p.vatId)}</ram:ID></ram:SpecifiedTaxRegistration>`].filter(Boolean).join('\n        ')
      : p.vatId ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${esc(p.vatId)}</ram:ID></ram:SpecifiedTaxRegistration>` : '';
    // BR-CO-26: ohne USt-IdNr. braucht der Verkäufer eine Kennung (BT-29) – dann die Steuernummer
    const sid = role === 'seller' && !p.vatId && p.taxNo ? `
        <ram:ID>${esc(p.taxNo)}</ram:ID>` : '';
    return `${sid}
        <ram:Name>${esc(p.name)}</ram:Name>${contact}
        <ram:PostalTradeAddress><ram:PostcodeCode>${esc(p.zip)}</ram:PostcodeCode><ram:LineOne>${esc(p.street)}</ram:LineOne><ram:CityName>${esc(p.city)}</ram:CityName><ram:CountryID>${esc(p.country || 'DE')}</ram:CountryID></ram:PostalTradeAddress>${p.email ? `
        <ram:URIUniversalCommunication><ram:URIID schemeID="EM">${esc(p.email)}</ram:URIID></ram:URIUniversalCommunication>` : ''}${tax ? '\n        ' + tax : ''}`;
  }
  function build(inv, { xrechnung = false } = {}) {
    const errors = check(inv, xrechnung), t = totals(inv);
    const guideline = xrechnung ? 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0' : 'urn:cen.eu:en16931:2017';
    const lineXml = t.lines.map(l => `
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>${l.n}</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>${esc(l.name)}</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${pr(l.price)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="${UNITS[l.unit] || 'H87'}">${l.qty}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${l.cat}</ram:CategoryCode>${l.cat === 'O' ? '' : `<ram:RateApplicablePercent>${l.vat}</ram:RateApplicablePercent>`}</ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${f2(l.net)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`).join('');
    const taxXml = t.taxes.map(x => `
      <ram:ApplicableTradeTax><ram:CalculatedAmount>${f2(x.tax)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>${x.reason ? `<ram:ExemptionReason>${esc(x.reason)}</ram:ExemptionReason>` : ''}<ram:BasisAmount>${f2(x.basis)}</ram:BasisAmount><ram:CategoryCode>${x.cat}</ram:CategoryCode>${x.code ? `<ram:ExemptionReasonCode>${x.code}</ram:ExemptionReasonCode>` : ''}${x.cat === 'O' ? '' : `<ram:RateApplicablePercent>${x.rate}</ram:RateApplicablePercent>`}</ram:ApplicableTradeTax>`).join('');
    const s = inv.seller || {}, b = inv.buyer || {}, cur = t.currency, noVat = t.lines.some(l => l.cat === 'O');
    // Nachlässe/Zuschläge auf Belegebene (BG-20/BG-21) mit Steuerkategorie (app-v388)
    const acXml = t.allowances.map(a => `
      <ram:SpecifiedTradeAllowanceCharge>
        <ram:ChargeIndicator><udt:Indicator>${a.charge}</udt:Indicator></ram:ChargeIndicator>${a.percent != null ? `
        <ram:CalculationPercent>${f2(a.percent)}</ram:CalculationPercent>
        <ram:BasisAmount>${f2(a.base)}</ram:BasisAmount>` : ''}
        <ram:ActualAmount>${f2(a.amount)}</ram:ActualAmount>
        <ram:Reason>${esc(a.reason)}</ram:Reason>
        <ram:CategoryTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${a.cat}</ram:CategoryCode>${a.cat === 'O' ? '' : `<ram:RateApplicablePercent>${a.rate}</ram:RateApplicablePercent>`}</ram:CategoryTradeTax>
      </ram:SpecifiedTradeAllowanceCharge>`).join('');
    // Leistungszeitraum (BG-14, BT-73/74)
    const dt = (tag, iso) => `<ram:${tag}><udt:DateTimeString format="102">${d102(iso)}</udt:DateTimeString></ram:${tag}>`;
    const periodXml = inv.periodStart || inv.periodEnd ? `
      <ram:BillingSpecifiedPeriod>${inv.periodStart ? dt('StartDateTime', inv.periodStart) : ''}${inv.periodEnd ? dt('EndDateTime', inv.periodEnd) : ''}</ram:BillingSpecifiedPeriod>` : '';
    // Lieferland (BT-80) – Pflicht bei innergemeinschaftlicher Lieferung (BR-IC-12)
    const shipTo = inv.deliveryCountry || (t.lines.some(l => l.cat === 'K') ? b.country : '');
    const shipXml = shipTo ? `
      <ram:ShipToTradeParty><ram:PostalTradeAddress><ram:CountryID>${esc(String(shipTo).toUpperCase())}</ram:CountryID></ram:PostalTradeAddress></ram:ShipToTradeParty>` : '';
    const sk = skontoList(inv);
    const terms = inv.terms || (sk.length
      ? `${inv.due ? `Zahlbar bis ${dDE(inv.due)} ohne Abzug` : 'Zahlbar ohne Abzug'}, ${sk.map(k => `bei Zahlung innerhalb von ${Math.round(+k.days)} Tagen ${pctDE(k.percent)} % Skonto`).join(', ')}`
      : inv.due ? `Zahlbar ohne Abzug bis ${dDE(inv.due)}` : 'Zahlbar sofort ohne Abzug');
    const termsText = sk.length ? `${terms}\n${skontoLines(inv).join('\n')}\n` : terms;
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:BusinessProcessSpecifiedDocumentContextParameter><ram:ID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</ram:ID></ram:BusinessProcessSpecifiedDocumentContextParameter>
    <ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>${guideline}</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${esc(inv.number)}</ram:ID>
    <ram:TypeCode>${typeCode(inv)}</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${d102(inv.date)}</udt:DateTimeString></ram:IssueDateTime>${inv.note ? `
    <ram:IncludedNote><ram:Content>${esc(inv.note)}</ram:Content></ram:IncludedNote>` : ''}
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>${lineXml}
    <ram:ApplicableHeaderTradeAgreement>${inv.buyerRef ? `
      <ram:BuyerReference>${esc(inv.buyerRef)}</ram:BuyerReference>` : ''}
      <ram:SellerTradeParty>${party(s, 'seller', xrechnung, noVat)}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>${party(b, 'buyer', xrechnung, noVat)}
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery>${shipXml}${inv.delivery ? `
      <ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">${d102(inv.delivery)}</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent>` : ''}
    </ram:ApplicableHeaderTradeDelivery>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:PaymentReference>${esc(inv.number)}</ram:PaymentReference>
      <ram:InvoiceCurrencyCode>${cur}</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${esc(String(s.iban || '').replace(/\s/g, ''))}</ram:IBANID>${s.bankName ? `<ram:AccountName>${esc(s.name)}</ram:AccountName>` : ''}</ram:PayeePartyCreditorFinancialAccount>${s.bic ? `
        <ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>${esc(s.bic)}</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution>` : ''}
      </ram:SpecifiedTradeSettlementPaymentMeans>${taxXml}${periodXml}${acXml}
      <ram:SpecifiedTradePaymentTerms><ram:Description>${esc(termsText)}</ram:Description>${inv.due ? `<ram:DueDateDateTime><udt:DateTimeString format="102">${d102(inv.due)}</udt:DateTimeString></ram:DueDateDateTime>` : ''}</ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${f2(t.lineTotal)}</ram:LineTotalAmount>${t.allowances.length ? `
        <ram:ChargeTotalAmount>${f2(t.chargeTotal)}</ram:ChargeTotalAmount>
        <ram:AllowanceTotalAmount>${f2(t.allowanceTotal)}</ram:AllowanceTotalAmount>` : ''}
        <ram:TaxBasisTotalAmount>${f2(t.net)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${cur}">${f2(t.tax)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${f2(t.gross)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${f2(t.gross)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>${inv.refNo ? `
      <ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${esc(inv.refNo)}</ram:IssuerAssignedID>${inv.refDate ? `<ram:FormattedIssueDateTime><qdt:DateTimeString format="102">${d102(inv.refDate)}</qdt:DateTimeString></ram:FormattedIssueDateTime>` : ''}</ram:InvoiceReferencedDocument>` : ''}
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
    return { xml, totals: t, errors };
  }
  // Fortlaufende Rechnungsnummer: RE-2026-0001 …
  /* Nächste Rechnungsnummer im Format der letzten (Lücke B38): „RE-2026-0042“ → „RE-2026-0043“, „R/2026/17“ → „R/2026/18“, „A-0099“ → „A-0100“.
     Steht ein Jahr vor der laufenden Nummer und ist ein neues Jahr angebrochen: Jahr tauschen, wieder bei 1 beginnen. */
  const nextNumber = (last, year) => {
    const s = String(last || '').trim(), t = s.match(/^(.*?)(\d+)$/);
    if (!t || !t[1] && t[2].length === 4) return `RE-${year}-${'1'.padStart(4, '0')}`;
    const y = t[1].match(/(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/);
    if (y && +y[0] !== year) return t[1].slice(0, y.index) + year + t[1].slice(y.index + 4) + '1'.padStart(t[2].length, '0');
    return t[1] + String(BigInt(t[2]) + 1n).padStart(t[2].length, '0');
  };
  const api = { build, totals, check, nextNumber, KU_REASON, REASONS, RATES, CATS, reasonFor, skontoLines };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.EInvoiceOut = api;
})(typeof self !== 'undefined' ? self : globalThis);
