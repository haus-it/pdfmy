// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Kontoauszug abgleichen: Umsätze aus dem Online-Banking (CAMT.053/.052 als XML oder CSV) lesen und offenen Rechnungen
   im Posteingangsbuch zuordnen – bezahlte Rechnungen werden erkannt. Lokal, ohne Server. Auch in Node-Tests nutzbar. */
(function (root) {
  'use strict';
  // auch Schweizer Schreibweise 1'520.25 bzw. 1’520.25 und CHF (Lücke app-v388)
  const num = s => { s = String(s || '').trim().replace(/\s|€|EUR|CHF|Fr\.|['’]/g, ''); if (!s) return NaN; if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,(?=\d{3}\b)/g, ''); return parseFloat(s); };
  const isoDate = s => { s = String(s || '').trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/); if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return ''; };

  /* CAMT (ISO 20022): Ntry → Datum, Betrag (Soll negativ), Gegenpartei, Verwendungszweck */
  function parseCamt(xml) {
    const out = [], tag = (s, n) => { const m = s.match(new RegExp(`<(?:\\w+:)?${n}\\b[^>]*>([\\s\\S]*?)</(?:\\w+:)?${n}>`)); return m ? m[1] : ''; };
    const txt = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    for (const m of String(xml).matchAll(/<(?:\w+:)?Ntry\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Ntry>/g)) {
      const e = m[1], debit = /DBIT/.test(tag(e, 'CdtDbtInd')), amount = num(txt(tag(e, 'Amt')));
      const date = isoDate(txt(tag(tag(e, 'BookgDt'), 'Dt')) || txt(tag(tag(e, 'BookgDt'), 'DtTm')) || txt(tag(tag(e, 'ValDt'), 'Dt')));
      const purpose = [...e.matchAll(/<(?:\w+:)?Ustrd>([\s\S]*?)<\/(?:\w+:)?Ustrd>/g)].map(x => txt(x[1])).join(' ') + ' ' + txt(tag(tag(e, 'Strd'), 'Ref')) + ' ' + txt(tag(e, 'EndToEndId')).replace(/NOTPROVIDED/, '');
      // Rücklastschrift (app-v388): Rückgabegrund (RtrInf/Rsn), Buchungscode (UPDD bzw. GVC 108/109), Mandatsreferenz, Ende-zu-Ende-Referenz, Entgelt
      const roh = { amount: debit ? -amount : amount, purpose: purpose.trim(), code: txt(tag(tag(e, 'RtrInf'), 'Rsn')), bankCode: txt(tag(e, 'BkTxCd')),
        mandat: txt(tag(e, 'MndtId')), e2e: txt(tag(e, 'EndToEndId')).replace(/NOTPROVIDED/, ''), text: txt(tag(e, 'AddtlNtryInf')) + ' ' + txt(tag(tag(e, 'RtrInf'), 'AddtlInf')) };
      const rueck = rueckInfo(roh);
      // bei der Rücklastschrift ist das Mitglied der Zahlungspflichtige (Dbtr), obwohl der Betrag abgeht
      const party = debit && !(rueck && tag(e, 'Dbtr')) ? tag(e, 'Cdtr') : tag(e, 'Dbtr'), acct = debit && !(rueck && tag(e, 'DbtrAcct')) ? tag(e, 'CdtrAcct') : tag(e, 'DbtrAcct');
      const t = { date, amount: roh.amount, name: txt(tag(party, 'Nm')), iban: txt(tag(acct, 'IBAN')), purpose: roh.purpose };
      if (rueck) { const ch = num(txt(tag(tag(e, 'Chrgs'), 'Amt'))); Object.assign(t, { ruecklastschrift: true, ...rueck }, ch > 0 ? { entgelt: ch } : {}); }
      out.push(t);
    }
    return out;
  }

  /* ---------- Rücklastschriften (app-v388) ----------
     Im Kontoauszug des Vereins: abgehende Buchung mit Rückgabegrund (CAMT RtrInf), Buchungscode „Rücklastschrift“ (UPDD bzw. GVC 108/109),
     Stichwörtern wie „Rücklastschrift“, „Rückbelastung“, „RETOURE“ oder einem Rückgabecode zusammen mit einem Bezug auf einen Einzug
     (Mandatsreferenz MREF, Ende-zu-Ende-Referenz EREF, „Lastschrift“). Grund im Klartext, damit die Kasse das Mitglied ansprechen kann. */
  const GRUENDE = {
    AC01: 'IBAN fehlerhaft', AC04: 'Konto erloschen', AC06: 'Konto gesperrt', AC13: 'Kontoart passt nicht zur Lastschrift', AG01: 'Lastschrift auf diesem Konto nicht erlaubt (z. B. Sparkonto)',
    AG02: 'Ungültiger Buchungscode', AM04: 'Konto nicht gedeckt', AM05: 'Doppelte Einreichung', BE05: 'Zahlungsempfänger der Bank nicht bekannt', CNOR: 'Bank des Vereins nicht erreichbar',
    CUST: 'Vom Zahler abgelehnt', DNOR: 'Bank des Zahlers nicht erreichbar', DUPL: 'Doppelte Zahlung', FF01: 'Ungültiges Dateiformat', FOCR: 'Rückruf auf Wunsch des Vereins',
    MD01: 'Kein gültiges Mandat', MD02: 'Mandatsdaten fehlen oder sind falsch', MD06: 'Widerspruch des Zahlers', MD07: 'Zahler verstorben',
    MS02: 'Widerspruch des Zahlers ohne Angabe von Gründen', MS03: 'Rückgabe durch die Bank ohne Angabe von Gründen', RC01: 'BIC fehlerhaft',
    RR01: 'Rückgabe aus regulatorischen Gründen', RR02: 'Rückgabe aus regulatorischen Gründen', RR03: 'Rückgabe aus regulatorischen Gründen', RR04: 'Rückgabe aus regulatorischen Gründen',
    SL01: 'Lastschriftsperre oder Positivliste beim Zahler', TECH: 'Technischer Fehler' };
  const HINWEISE = [
    [/^AM04$/, 'Mitglied ansprechen: Betrag überweisen lassen oder den Einzug nach Absprache wiederholen.'],
    [/^(AC01|AC04|AC06|AC13|AG01|RC01)$/, 'Neue Bankverbindung und neues Mandat beim Mitglied erfragen.'],
    [/^(MD06|MS02|CUST)$/, 'Mitglied ansprechen und die Forderung klären – nicht ohne Rücksprache erneut einziehen.'],
    [/^(MD01|MD02)$/, 'Mandat prüfen (Mandatsreferenz und Datum wie unterschrieben?) und bei Bedarf ein neues Mandat einholen.'],
    [/^MD07$/, 'Mitgliedschaft und offene Beiträge mit den Angehörigen bzw. dem Nachlass klären.'],
    [/^SL01$/, 'Mitglied bitten, die Lastschriften des Vereins (Gläubiger-ID) bei seiner Bank freizugeben.'],
    [/^(AM05|DUPL|FOCR)$/, 'Prüfen, ob der Betrag schon auf anderem Weg eingezogen wurde.']];
  const CODES = /\b(AC0[146]|AC13|AG0[12]|AM0[45]|BE05|CNOR|CUST|DNOR|DUPL|FF01|FOCR|MD0[1267]|MS0[23]|RC01|RR0[1-4]|SL01|TECH)\b/;
  const STICHWORT = /r(?:ü|ue|u)ck-?\s?lastschrift|r(?:ü|ue)ckbelastung|retoure|lastschrift-?\s?r(?:ü|ue)ckgabe|unpaid|returned debit/i;
  const KLARTEXT = [[/mangels deckung|keine deckung|nicht gedeckt/i, 'AM04'], [/konto erloschen|konto aufgel(?:ö|oe)st/i, 'AC04'], [/konto gesperrt/i, 'AC06'], [/widerspruch/i, 'MD06'], [/verstorben/i, 'MD07']];
  // t: Umsatz { amount, purpose, name, text?, code?, bankCode?, mandat?, e2e? } → null oder { code, grund, hinweis, mandat, e2e }
  function rueckInfo(t) {
    if (!t || !(t.amount < 0)) return null;
    const text = [t.text, t.purpose, t.name].filter(Boolean).join(' ');
    const mref = String(t.mandat || (text.match(/\bMREF\s*[+:]\s*(\S+)/i) || text.match(/\bMandatsref(?:erenz)?\.?\s*:?\s*([A-Za-z0-9][^\s,;]*)/i) || [])[1] || '').trim();
    const eref = String(t.e2e || (text.match(/\bEREF\s*[+:]\s*(\S+)/i) || [])[1] || '').replace(/^NOTPROVIDED$/, '').trim();
    const codeText = (text.match(CODES) || [])[1] || '', rsn = String(t.code || '').trim().toUpperCase();
    const ist = t.ruecklastschrift || !!rsn || /\bUPDD\b|\+10[89]\b/.test(String(t.bankCode || '')) || STICHWORT.test(text) ||
      (!!codeText && (!!mref || !!eref || /lastschrift/i.test(text)));
    if (!ist) return null;
    const code = rsn || codeText || (KLARTEXT.find(([re]) => re.test(text)) || [])[1] || '';
    const hinweis = (HINWEISE.find(([re]) => re.test(code)) || [])[1] || 'Mitglied ansprechen und den offenen Betrag klären.';
    return { code, grund: GRUENDE[code] || (code ? `Rückgabegrund ${code}` : 'Rücklastschrift (Grund nicht angegeben)'), hinweis, mandat: mref, e2e: eref };
  }
  // txs: Umsätze aus parse(); opts.posten: Posten der SEPA-Lastschrift (Mandatsreferenz, IBAN, Name) → Mitglied zuordnen
  function ruecklastschriften(txs, opts = {}) {
    const posten = opts.posten || [], ib = s => String(s || '').replace(/\s/g, '').toUpperCase();
    const out = [];
    for (const t of txs) {
      const r = rueckInfo(t); if (!r) continue;
      const p = (r.mandat && posten.find(x => x.mandat && ib(x.mandat) === ib(r.mandat))) || (t.iban && posten.find(x => x.iban && ib(x.iban) === ib(t.iban))) || null;
      out.push({ tx: t, datum: t.date, betrag: Math.abs(t.amount), name: t.name || '', iban: t.iban || '', ...r, entgelt: t.entgelt || 0, mitglied: p ? (p.klar || p.name) : '', posten: p });
    }
    return out;
  }
  /* CSV aus dem Online-Banking (Sparkasse, Volksbank, Deutsche Bank, Commerzbank, DKB …): Spalten über die Kopfzeile finden */
  function parseCsv(text) {
    const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    // auch englische Exporte (N26, Revolut, Wise, PayPal: „Date“, „Amount (EUR)“) – B32, app-v402
    const hi = lines.findIndex(l => /buchung|datum|valuta|\bdate\b/i.test(l) && /betrag|umsatz|soll|haben|\bamount\b/i.test(l)); if (hi < 0) return [];
    // Tabulator zuerst: ohne Semikolon und Komma wurde sonst „;“ gewählt und nichts gelesen (B31, app-v402)
    const cnt = c => lines[hi].split(c).length - 1, sep = cnt('\t') > Math.max(cnt(';'), cnt(',')) ? '\t' : cnt(';') >= cnt(',') ? ';' : ',';
    const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); };
    const head = split(lines[hi]).map(h => h.toLowerCase()), col = (...res) => { for (const re of res) { const i = head.findIndex(h => re.test(h)); if (i >= 0) return i; } return -1; };
    const cDate = col(/^(buchungstag|buchungsdatum|buchung|datum)/, /^(booking date|completed date|date|started date)/), cAmt = col(/^betrag/, /^umsatz(?!typ|art)/, /^amount/, /^(net|brutto|gross)/)   /* DKB: „Umsatztyp“ steht vor „Betrag (€)“ */, cSoll = col(/soll|lastschrift|belastung/), cHaben = col(/haben|gutschrift/);
    const cPurp = col(/verwendungszweck/, /beschreibung/, /buchungstext|vorgang/, /payment reference|^reference|description|betreff/), cName = col(/beg(ue|ü)nstigter|zahlungspflichtig|zahlungsempf|empf(ae|ä)nger|auftraggeber/, /name|gegenpartei|payee|counterparty|partner/),
      /* DKB u. a.: getrennte Spalten für Zahlungspflichtige und Empfänger – je nach Richtung die Gegenpartei nehmen */
      cPayer = col(/zahlungspflichtig|auftraggeber/), cPayee = col(/zahlungsempf|beg(ue|ü)nstigter|empf(ae|ä)nger/), cIban = col(/iban/, /kontonummer/),
      /* Rücklastschrift (app-v388): Buchungstext (z. B. „RUECKLASTSCHRIFT“), Mandatsreferenz und Ende-zu-Ende-Referenz (Sparkasse u. a.) */
      cText = col(/buchungstext|vorgang|umsatzart|umsatztyp/), cMref = col(/mandatsref/), cE2e = col(/end-to-end|endtoend|kundenreferenz/);
    return lines.slice(hi + 1).map(split).map(r => {
      let amount = cAmt >= 0 ? num(r[cAmt]) : NaN;
      if (isNaN(amount) && (cSoll >= 0 || cHaben >= 0)) { const s = num(r[cSoll]), h = num(r[cHaben]); amount = !isNaN(h) && h ? Math.abs(h) : !isNaN(s) ? -Math.abs(s) : NaN; }
      const name = cPayer >= 0 && cPayee >= 0 && cPayer !== cPayee ? r[amount < 0 ? cPayee : cPayer] : r[cName];
      const t = { date: isoDate(r[cDate]), amount, name: name || '', iban: (r[cIban] || '').replace(/\s/g, ''), purpose: r[cPurp] || '' };
      const rueck = rueckInfo({ ...t, text: cText >= 0 && cText !== cPurp ? r[cText] : '', mandat: cMref >= 0 ? r[cMref] : '', e2e: cE2e >= 0 ? r[cE2e] : '' });
      return rueck ? Object.assign(t, { ruecklastschrift: true }, rueck) : t;
    }).filter(t => t.date && !isNaN(t.amount));
  }
  const parse = (text, name = '') => /<\?xml|<Document|BkToCstmrStmt|BkToCstmrAcctRpt/.test(text) || /\.xml$/i.test(name) ? parseCamt(text) : parseCsv(text);

  /* Zuordnung: Zahlung (Abgang) mit gleichem Betrag + Rechnungsnummer/Zeichen im Verwendungszweck oder Absender als Empfänger */
  const refund = e => /gutschrift|erstattung|rückzahlung|rueckzahlung|guthaben/i.test(`${e.type || ''} ${e.subject || ''}`);
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
  function match(txs, entries) {
    const used = new Set(), out = [];
    const open = entries.filter(e => e.amount && !/bezahlt|erledigt/.test(e.status || '') && !e.extra);
    for (const e of open) {
      const amt = num(String(e.amount).replace(/[^\d.,-]/g, '')); if (!(amt > 0)) continue;
      let best = null;
      for (const [i, t] of txs.entries()) {
        if (used.has(i)) continue;
        if (t.ruecklastschrift || rueckInfo(t)) continue;   // Rücklastschriften sind keine Rechnungszahlungen (app-v388)
        // Richtung: Rechnungen im Posteingang werden bezahlt (Abgang); nur Gutschriften/Erstattungen kommen herein
        if (t.amount > 0 !== refund(e)) continue;
        const paid = Math.abs(t.amount), exact = Math.abs(paid - amt) <= 0.005;
        const skonto = !exact && paid < amt && paid >= amt * 0.95 - 0.005;   // bis 5 % Skonto – nur mit Rechnungs-Nr. im Verwendungszweck
        if (!exact && !skonto) continue;
        const p = norm(t.purpose), n = norm(t.name), why = [];
        let score = 0;
        const refs = [e.invoiceNo, e.reference].filter(x => x && String(x).length >= 4).map(norm);
        const refHit = refs.some(r => p.includes(r) || p.replace(/ /g, '').includes(r.replace(/ /g, '')));
        if (skonto && !refHit) continue;
        if (refHit) { score += 3; why.push('Rechnungs-Nr./Zeichen im Verwendungszweck'); }
        if (skonto) { score -= 1; why.push('mit Skonto bezahlt'); }
        const words = norm(e.sender).split(' ').filter(w => w.length > 3 && !/gmbh|stadt|und|der|die|das/.test(w));
        if (words.length && words.some(w => n.includes(w) || p.includes(w))) { score += 1; why.push('Empfänger passt'); }
        if (e.date && t.date && t.date < e.date) score -= 2;   // vor dem Briefdatum gebucht: unwahrscheinlich
        if (score >= 1 && (!best || score > best.score)) best = { i, t, score, why };
      }
      if (best) { used.add(best.i); out.push({ entry: e, tx: best.t, sure: best.score >= 3 && !best.why.includes('mit Skonto bezahlt'), why: ['Betrag', ...best.why].join(', ') }); }   // Skonto: höchstens 2 → nie „sicher“
    }
    return out;
  }
  // Abgleichergebnis mit eigener Kategorie für Rücklastschriften (app-v388); opts.posten wie bei ruecklastschriften()
  const abgleich = (txs, entries, opts = {}) => ({ zuordnungen: match(txs, entries || []), ruecklastschriften: ruecklastschriften(txs, opts) });
  const api = { parse, parseCamt, parseCsv, match, num, rueckInfo, ruecklastschriften, abgleich, GRUENDE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Bank = api;
})(typeof self !== 'undefined' ? self : globalThis);
