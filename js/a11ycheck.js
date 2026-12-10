// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Barrierefreiheit eines PDFs prüfen (angelehnt an PDF/UA-1 bzw. den Acrobat-Prüfbericht) – lokal mit pdf-lib.
   check(bytes, { pagesWithText, pages }) → [{ id, ok: true|false|null (Hinweis), title, detail }] */
(function (root) {
  'use strict';
  async function check(bytes, info = {}) {
    const PL = root.PDFLib, N = n => PL.PDFName.of(n), out = [];
    const add = (id, ok, title, detail) => out.push({ id, ok, title, detail });
    let doc;
    try { doc = await PL.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }); }
    catch (e) { return [{ id: 'open', ok: false, title: 'Datei lesbar', detail: 'Die Datei lässt sich nicht öffnen: ' + e.message }]; }
    const cat = doc.catalog, ctx = doc.context, get = (d, k) => d && d.lookup ? d.lookup(N(k)) : undefined;
    const str = v => v == null ? '' : (v.decodeText ? v.decodeText() : String(v)).trim();

    const mark = get(cat, 'MarkInfo'), marked = mark && String(get(mark, 'Marked')) === 'true', tree = get(cat, 'StructTreeRoot');
    add('tagged', !!(marked && tree), 'Getaggtes PDF (Struktur für Screenreader)', marked && tree ? 'Strukturbaum vorhanden.' : 'Ohne Tags können Screenreader Überschriften, Absätze und Lesereihenfolge nicht erkennen.');
    const lang = str(get(cat, 'Lang'));
    add('lang', !!lang, 'Dokumentsprache festgelegt', lang ? `Sprache: ${lang}` : 'Ohne Sprachangabe liest der Screenreader mit falscher Aussprache vor.');
    const title = (() => { try { return doc.getTitle() || ''; } catch { return ''; } })(), vp = get(cat, 'ViewerPreferences'), showTitle = vp && String(get(vp, 'DisplayDocTitle')) === 'true';
    add('title', !!(title && showTitle), 'Titel vorhanden und wird angezeigt', title ? (showTitle ? `Titel: ${title}` : `Titel „${title}“ ist gesetzt, wird aber nicht in der Titelleiste angezeigt (DisplayDocTitle).`) : 'Ohne Titel sehen Screenreader-Nutzer nur den Dateinamen.');
    if (info.pages != null) {
      const t = info.pagesWithText || 0;
      add('text', t === info.pages, 'Text ist lesbar (keine reinen Bilder)', t === info.pages ? 'Alle Seiten enthalten echten Text.' : `${info.pages - t} von ${info.pages} Seite(n) sind nur Bilder – Texterkennung nötig.`);
    }
    // Abbildungen mit Alternativtext
    if (tree) {
      let figs = 0, noAlt = 0, heads = 0, paras = 0, links = 0, linkNoDesc = 0; const seen = new Set(), tables = [], levels = [];   // tables: je Tabelle „hat Kopfzellen“
      (function walk(n, depth, tbl) {
        if (!n || depth > 60) return;
        if (n instanceof PL.PDFArray) { for (let i = 0; i < n.size(); i++) walk(n.lookup(i), depth + 1, tbl); return; }
        if (!(n instanceof PL.PDFDict) || seen.has(n)) return; seen.add(n);
        const s = String(get(n, 'S'));
        if (s === '/Figure') { figs++; if (!str(get(n, 'Alt')) && !str(get(n, 'ActualText'))) noAlt++; }
        else if (/^\/H[1-6]?$/.test(s)) { heads++; if (s.length === 3) levels.push(+s[2]); }
        // Link ohne Beschreibung: weder Alt/ActualText/Contents noch sichtbarer Linktext (markierter Inhalt) im Element
        else if (s === '/Link') { links++; if (!str(get(n, 'Alt')) && !str(get(n, 'ActualText')) && !str(get(n, 'Contents'))) { const k = get(n, 'K'), mc = k instanceof PL.PDFNumber || (k instanceof PL.PDFArray && k.asArray().some(x => x instanceof PL.PDFNumber || (x instanceof PL.PDFRef && ctx.lookup(x) instanceof PL.PDFDict && String(get(ctx.lookup(x), 'Type')) === '/MCR'))); if (!mc) linkNoDesc++; } }
        else if (s === '/P') paras++;
        else if (s === '/Table') { tables.push(false); tbl = tables.length - 1; }
        else if (s === '/TH' && tbl != null) tables[tbl] = true;
        walk(get(n, 'K'), depth + 1, tbl);
      })(get(tree, 'K'), 0, null);
      add('alt', noAlt === 0, 'Abbildungen haben Alternativtext', figs ? (noAlt ? `${noAlt} von ${figs} Abbildung(en) ohne Alternativtext.` : `${figs} Abbildung(en) beschrieben.`) : 'Keine Abbildungen gekennzeichnet.');
      // Überschriften (Navigation mit dem Screenreader) und Tabellen mit Kopfzellen (BITV 2.0 / EN 301 549, Matterhorn 14, 15)
      if (heads || paras > 3) add('headings', heads ? true : null, 'Überschriften gekennzeichnet', heads ? `${heads} Überschrift(en) – Screenreader können von Abschnitt zu Abschnitt springen.` : 'Keine Überschriften gekennzeichnet – bei längeren Texten können Screenreader-Nutzer nicht springen (Hinweis).');
      // Überschriftenfolge ohne Sprünge (H1 → H3 ohne H2), erste Überschrift H1 (Matterhorn 14-003, BITV 9.1.3.1)
      if (levels.length) {
        const jumps = levels.filter((l, k) => k && l > levels[k - 1] + 1).length, first = levels[0];
        add('headorder', jumps === 0 && first === 1 ? true : null, 'Überschriften in sinnvoller Reihenfolge', jumps ? `${jumps} Sprung/Sprünge in der Gliederung (z. B. von H1 direkt zu H3).` : first !== 1 ? `Die erste Überschrift ist H${first} statt H1 (Hinweis).` : 'Gliederung ohne Sprünge.');
      }
      if (links) add('links', linkNoDesc === 0, 'Links haben eine Beschreibung', linkNoDesc ? `${linkNoDesc} von ${links} Link(s) ohne Linktext oder Beschreibung (Alt/Contents).` : `${links} Link(s) beschrieben.`);
      if (tables.length) { const bad = tables.filter(x => !x).length; add('tableheads', bad === 0, 'Tabellen haben Kopfzellen', bad ? `${bad} von ${tables.length} Tabelle(n) ohne Kopfzellen (TH).` : `${tables.length} Tabelle(n) mit Kopfzellen.`); }
    }
    // Schriften eingebettet, Tab-Reihenfolge bei Seiten mit Feldern/Anmerkungen
    let fonts = 0, notEmb = new Set(), tabsBad = 0, fields = 0, fieldNoTu = 0;
    for (const page of doc.getPages()) {
      const annots = get(page.node, 'Annots');
      // Formularfelder mit Beschreibung (/TU) – sonst liest der Screenreader nur den technischen Feldnamen (Matterhorn 28-005)
      if (annots instanceof PL.PDFArray) for (let i = 0; i < annots.size(); i++) {
        const a = annots.lookup(i); if (!(a instanceof PL.PDFDict) || String(get(a, 'Subtype')) !== '/Widget') continue;
        let f = a, ft = get(f, 'FT'), tu = str(get(f, 'TU'));
        for (let d = 0; !ft && d < 10 && get(f, 'Parent'); d++) { f = get(f, 'Parent'); ft = get(f, 'FT'); tu = tu || str(get(f, 'TU')); }
        if (!ft || String(ft) === '/Sig') continue;
        fields++; if (!tu) fieldNoTu++;
      }
      if (annots instanceof PL.PDFArray && annots.size() && String(get(page.node, 'Tabs')) !== '/S') tabsBad++;
      const res = page.node.Resources?.() || get(page.node, 'Resources'), fd = res && get(res, 'Font');
      if (!(fd instanceof PL.PDFDict)) continue;
      for (const [k] of fd.entries()) {
        const f = fd.lookup(k); if (!(f instanceof PL.PDFDict)) continue; fonts++;
        const sub = String(get(f, 'Subtype'));
        if (sub === '/Type3') continue;
        let desc = get(f, 'FontDescriptor');
        if (!desc && sub === '/Type0') { const df = get(f, 'DescendantFonts'); desc = df instanceof PL.PDFArray ? get(df.lookup(0), 'FontDescriptor') : null; }
        if (!desc || !(get(desc, 'FontFile') || get(desc, 'FontFile2') || get(desc, 'FontFile3'))) notEmb.add(str(get(f, 'BaseFont')).replace(/^\//, '') || k.toString());
      }
    }
    if (fonts) add('fonts', notEmb.size === 0, 'Schriften eingebettet', notEmb.size ? `Nicht eingebettet: ${[...notEmb].slice(0, 5).join(', ')}` : `${fonts} Schrift(en) eingebettet.`);
    if (fields) add('fielddesc', fieldNoTu === 0, 'Formularfelder haben eine Beschreibung', fieldNoTu ? `${fieldNoTu} von ${fields} Feld(ern) ohne Beschreibung (Kurzinfo/TU) – der Screenreader liest nur den technischen Namen.` : `${fields} Feld(er) beschrieben.`);
    add('tabs', tabsBad === 0, 'Tab-Reihenfolge folgt der Struktur', tabsBad ? `${tabsBad} Seite(n) mit Feldern/Anmerkungen ohne Tab-Reihenfolge „Struktur“.` : 'In Ordnung.');
    // Schutz: Verschlüsselung darf Hilfsprogramme nicht aussperren
    const enc = ctx.trailerInfo.Encrypt;
    if (enc) { const ed = ctx.lookup(enc), P = ed ? Number(String(get(ed, 'P'))) : -1; add('security', (P & 512) !== 0, 'Zugriff für Hilfsprogramme erlaubt', (P & 512) ? 'Verschlüsselt, Screenreader-Zugriff erlaubt.' : 'Die Verschlüsselung sperrt Screenreader aus.'); }
    // PDF/UA-Kennung und Lesezeichen (Hinweise)
    const meta = get(cat, 'Metadata'); let xmp = '';
    try { if (meta) xmp = new TextDecoder().decode(PL.decodePDFRawStream ? PL.decodePDFRawStream(meta).decode() : meta.getContents()); } catch { xmp = ''; }
    add('ua', /pdfuaid:part\W+1|pdfuaid:part="1"/.test(xmp) ? true : null, 'Als PDF/UA gekennzeichnet', /pdfuaid/.test(xmp) ? 'PDF/UA-Kennung vorhanden.' : 'Keine PDF/UA-Kennung (Hinweis).');
    if (doc.getPageCount() > 20) add('outline', get(cat, 'Outlines') ? true : null, 'Lesezeichen bei langen Dokumenten', get(cat, 'Outlines') ? 'Lesezeichen vorhanden.' : `Bei ${doc.getPageCount()} Seiten helfen Lesezeichen bei der Navigation (Hinweis).`);
    return out;
  }
  const api = { check };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.A11yCheck = api;
})(typeof self !== 'undefined' ? self : globalThis);
