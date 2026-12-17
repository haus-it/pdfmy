// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Schwärzen – Hilfsfunktionen ohne DOM (app-v388), im Test (node) und im Browser gleich:
   S18  scrubPdf: Nach dem Aufbau der Ausgabe (vor dem Speichern) die Stellen außerhalb des Seiteninhalts prüfen, in denen
        geschwärzte Begriffe sonst weiterleben: Dokumenteigenschaften (Info), XMP-Metadaten, Lesezeichen, Dateianhänge,
        Formularfelder (Werte, Vorgaben, Auswahllisten, Kurzinfo) und Kommentare. Treffer werden durch „[geschwärzt]“ ersetzt,
        Anhänge mit Treffer entfernt; was sich nicht prüfen oder ändern lässt, steht im Ergebnis (remaining) – nichts bleibt stumm.
   S19  Schwärzungsgrund („§ 5 IFG“, „Datenschutz“ …) weiß in die schwarze Fläche schreiben (labelFit/drawLabel).
   S21  Schwärzungsmarkierungen anderer Programme (/Subtype /Redact, z. B. Acrobat) lesen und als PDFMy-Schwärzung übernehmen
        (Flächen aus /QuadPoints, sonst /Rect; /OverlayText wird Schwärzungsgrund). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Schwaerzen = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MASK = '[geschwärzt]';
  const lib = L => L || (typeof PDFLib !== 'undefined' ? PDFLib : null);

  /* Kennwörter wie in js/app.js (redTok): ab 2 Zeichen, ohne Füllwörter wie „der“, „und“ */
  // Kurze Namen („Kim“, „Ott“, „Ali“) zählen mit; nur häufige Füllwörter nicht (S42, app-v402)
  const STOP = new Set('der die das den dem des ein eine und oder mit von vom zum zur für auf aus bei bis ist im in an am als wie so zu es er sie wir ihr ich du the and or of to in on at by for an a is it as be we he'.split(' '));
  const keep = t => t.length >= 2 && !STOP.has(t);
  const tokens = v => String(v == null ? '' : v).normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(keep);
  // Menge der geschwärzten Kennwörter: aus einer Menge (redactedTokens) oder einer Liste von Wörtern/Begriffen
  function termSet(red) {
    const set = new Set();
    for (const v of red || []) for (const t of tokens(v)) set.add(t);
    return set;
  }
  // Ein Wort (Folge aus Buchstaben, Zeichen und Ziffern) ist geschwärzt, wenn es selbst oder ein Teil davon in der Menge steht
  // (Teile: Text aus pdf.js kann zerlegte Umlaute enthalten – „u“ + „¨“ –, dann stehen nur die Teilstücke in der Menge)
  const hit = (run, set) => {
    const w = run.normalize('NFC').toLowerCase();
    if (keep(w) && set.has(w)) return true;
    return run.normalize('NFD').toLowerCase().split(/[^\p{L}\p{N}]+/u).some(t => keep(t) && set.has(t));
  };
  const leaks = (v, set) => !!v && set.size > 0 && String(v).split(/[^\p{L}\p{M}\p{N}]+/u).some(r => r && hit(r, set));
  // Geschwärzte Wörter durch „[geschwärzt]“ ersetzen; mehrere hintereinander werden zu einem (verrät nicht die Zahl der Wörter)
  function mask(text, set) {
    const s = String(text == null ? '' : text);
    if (!set.size) return s;
    let n = 0;
    const out = s.replace(/[\p{L}\p{M}\p{N}]+/gu, r => hit(r, set) ? (n++, MASK) : r);
    if (!n) return s;
    return out.replace(/\[geschwärzt\](?:\s+\[geschwärzt\])+/g, MASK);
  }

  /* XML (XMP, Rich-Text-Kommentare, XML-Anhänge): Textknoten und Attributwerte maskieren, Namensräume und RDF-Verweise bleiben */
  const unesc = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (a, hx, dc, nm) => hx ? String.fromCodePoint(parseInt(hx, 16)) : dc ? String.fromCodePoint(+dc) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[nm.toLowerCase()]);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cdata = xml => xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (a, c) => esc(c));
  function maskXml(xml, set) {
    let n = 0;
    const fix = s => { const u = unesc(s), m = mask(u, set); if (m === u) return s; n++; return esc(m); };
    const out = cdata(String(xml)).replace(/(<[^>]*>)|([^<]+)/g, (all, tag, text) => {
      if (text != null) return fix(text);
      if (/^<[?!/]/.test(tag)) return tag;
      return tag.replace(/(\s[\w:.-]+\s*=\s*)(?:"([^"]*)"|'([^']*)')/g, (a, pre, d, s) => {
        if (/^\s*(xmlns\b|rdf:(about|resource|parseType|ID|nodeID|datatype)\b|xml:lang\b)/.test(pre)) return a;
        const v = d != null ? d : s, f = fix(v);
        return f === v ? a : pre + '"' + f + '"';
      });
    });
    return { xml: out, n };
  }
  // Lesbarer Text einer XML-Datei: Textknoten und Attributwerte (Elementnamen wie <cbc:Name> zählen nicht als Treffer)
  const xmlText = xml => cdata(xml).replace(/<[?!][^>]*>/g, ' ').replace(/<[^>]*>/g, t => ' ' + (t.match(/=\s*("[^"]*"|'[^']*')/g) || []).map(v => v.replace(/^=\s*['"]|['"]$/g, '')).join(' ') + ' ').replace(/&[^;\s]{1,10};/g, e => unesc(e));

  /* Inhalt eines Dateianhangs als Text – oder null, wenn er sich nicht zuverlässig lesen lässt (PDF, Bilder, Office, Archive …) */
  const BINARY = /\.(pdf|png|jpe?g|jfif|gif|tiff?|bmp|webp|heic|heif|zip|7z|rar|gz|tgz|docx?|xlsx?|pptx?|od[tspg]|rtf|p7[smc]|pfx|p12|der|cer|msg|eml\.gz|mp[34]|m4a|wav|avi|mov|exe|dll)$/i;
  function fileText(name, bytes, max = 20e6) {
    if (BINARY.test(name || '') || !bytes || bytes.length > max) return null;
    let s;
    try {
      if (bytes[0] === 0xff && bytes[1] === 0xfe) s = new TextDecoder('utf-16le').decode(bytes.subarray(2));
      else if (bytes[0] === 0xfe && bytes[1] === 0xff) s = new TextDecoder('utf-16be').decode(bytes.subarray(2));
      else { s = new TextDecoder('utf-8').decode(bytes); if (s.includes('�')) s = new TextDecoder('windows-1252').decode(bytes); }
    } catch { return null; }
    if (/^%PDF-/.test(s) || s.includes('\u0000')) return null;
    const ctrl = (s.match(/[\u0001-\u0008\u000B\u000E-\u001F\u007F]/g) || []).length;
    if (ctrl > Math.max(2, s.length * 0.005)) return null;
    return /\.(xml|html?|xhtml|svg|xmp|rdf)$/i.test(name || '') || /^\s*(<\?xml|<!doctype|<html|<[a-z][\w:.-]*[\s>])/i.test(s) ? xmlText(s) : s;
  }

  const INFO = { Title: 'Titel', Subject: 'Thema', Keywords: 'Stichwörter', Author: 'Autor', Creator: 'Anwendung', Producer: 'PDF-Erzeuger' };

  /* S18: geschwärzte Begriffe außerhalb des Seiteninhalts entfernen. doc = pdf-lib-PDFDocument (Ausgabe, noch nicht gespeichert),
     red = Menge der geschwärzten Kennwörter (redactedTokens in js/app.js) oder Liste geschwärzter Begriffe.
     Optionen: pdfa (keine /NeedAppearances setzen – in PDF/A verboten), dropUnreadable (Anhänge, deren Inhalt sich nicht prüfen
     lässt, ebenfalls entfernen), prune (danach unerreichbare Objekte löschen, Standard: ja), L (pdf-lib, sonst globales PDFLib).
     Ergebnis: { changed: [{ area, item, action }], remaining: [{ area, item, reason }] } – item ist schon maskiert. */
  async function scrubPdf(doc, red, { pdfa = false, dropUnreadable = false, prune = true, L: Lp } = {}) {
    const L = lib(Lp), N = n => L.PDFName.of(n), ctx = doc.context, set = termSet(red);
    const changed = [], remaining = [];
    if (!set.size) return { changed, remaining };
    await doc.flush();   // Anhänge, Schriften, Bilder werden in pdf-lib erst hier ins Dokument geschrieben
    const isStr = v => v instanceof L.PDFString || v instanceof L.PDFHexString;
    const text = v => { try { return isStr(v) || v instanceof L.PDFName ? v.decodeText() : null; } catch { return null; } };
    const put = s => L.PDFHexString.fromText(s);
    const bytesOf = st => { try { return st instanceof L.PDFRawStream ? L.decodePDFRawStream(st).decode() : st.getContents(); } catch { return null; } };
    // Zeichenkette in einem Wörterbuch maskieren; true, wenn geändert
    const fixKey = (d, k) => {
      const v = d.lookup(N(k)), t = isStr(v) ? text(v) : null;
      if (t == null || !leaks(t, set)) return false;
      d.set(N(k), put(mask(t, set))); return true;
    };
    // Zeichenketten in Feldern (auch verschachtelt, z. B. /Opt [[Exportwert Anzeige] …]) maskieren
    const fixArr = a => {
      let n = 0;
      for (let i = 0; i < a.size(); i++) {
        const v = a.lookup(i);
        if (v instanceof L.PDFArray) n += fixArr(v);
        else if (isStr(v)) { const t = text(v); if (t != null && leaks(t, set)) { a.set(i, put(mask(t, set))); n++; } }
      }
      return n;
    };
    const cat = doc.catalog;

    // 1. Dokumenteigenschaften (Info)
    const ir = ctx.trailerInfo.Info, info = ir instanceof L.PDFRef ? ctx.lookup(ir) : ir;
    if (info instanceof L.PDFDict) for (const [k] of info.entries()) {
      const key = k.decodeText();
      if (fixKey(info, key)) changed.push({ area: 'Dokumenteigenschaften', item: INFO[key] || key, action: 'ersetzt' });
    }

    // 2. XMP-Metadaten: jeder Metadaten-Datenstrom (Dokument, Seiten, Bilder), danach unkomprimiert (PDF/A-1 verlangt das ohnehin)
    for (const [ref, o] of ctx.enumerateIndirectObjects()) {
      if (!(o instanceof L.PDFStream) || o.dict.get(N('Type')) !== N('Metadata')) continue;
      const b = bytesOf(o);
      if (!b) { remaining.push({ area: 'XMP-Metadaten', item: 'Datenstrom ' + ref.objectNumber, reason: 'nicht lesbar' }); continue; }
      const r = maskXml(new TextDecoder().decode(b), set); if (!r.n) continue;
      const d = o.dict.clone(ctx); d.delete(N('Filter')); d.delete(N('DecodeParms'));
      const nb = new TextEncoder().encode(r.xml); d.set(N('Length'), L.PDFNumber.of(nb.length));
      ctx.assign(ref, L.PDFRawStream.of(d, nb));
      changed.push({ area: 'XMP-Metadaten', item: cat.get(N('Metadata')) === ref ? 'Dokument' : 'Datenstrom ' + ref.objectNumber, action: `${r.n}× ersetzt` });
    }

    // 3. Lesezeichen (Titel); die Sprungziele bleiben
    {
      const seen = new Set(); let n = 0;
      const walk = (node, depth) => {
        let it = node instanceof L.PDFDict ? node.lookup(N('First')) : null;
        while (it instanceof L.PDFDict && !seen.has(it) && depth < 64) {
          seen.add(it); if (fixKey(it, 'Title')) n++;
          walk(it, depth + 1); it = it.lookup(N('Next'));
        }
      };
      walk(cat.lookup(N('Outlines')), 0);
      if (n) changed.push({ area: 'Lesezeichen', item: `${n} Lesezeichen`, action: 'Titel ersetzt' });
    }

    // 4. Dateianhänge (Namensbaum /EmbeddedFiles und Anhang-Kommentare): Treffer in Name, Beschreibung oder Inhalt → Anhang entfernen
    const pages = doc.getPages();
    const dropSpecs = new Set();
    const specInfo = spec => {
      const nm = text(spec.lookup(N('UF'))) || text(spec.lookup(N('F'))) || '';
      const ef = spec.lookup(N('EF')), st = ef instanceof L.PDFDict ? (ef.lookup(N('F')) || ef.lookup(N('UF'))) : null;
      return { nm, desc: text(spec.lookup(N('Desc'))) || '', st: st instanceof L.PDFStream ? st : null };
    };
    const judged = new Map();
    const judge = (spec, key) => { if (!judged.has(spec)) judged.set(spec, judgeOnce(spec, key)); return judged.get(spec); };
    const judgeOnce = (spec, key) => {
      const { nm, desc, st } = specInfo(spec), label = mask(nm || key || 'ohne Namen', set);
      const b = st ? bytesOf(st) : null, body = b ? fileText(nm || key, b) : null;
      if (leaks(nm, set) || leaks(key, set) || leaks(desc, set) || (body != null && leaks(body, set))) {
        changed.push({ area: 'Dateianhang', item: label, action: 'entfernt (enthielt geschwärzten Text)' }); return true;
      }
      if (st && body == null) {
        if (dropUnreadable) { changed.push({ area: 'Dateianhang', item: label, action: 'entfernt (Inhalt nicht prüfbar)' }); return true; }
        remaining.push({ area: 'Dateianhang', item: label, reason: 'Inhalt nicht prüfbar (z. B. PDF, Bild, Office-Datei)' });
      }
      return false;
    };
    {
      const tree = cat.lookup(N('Names')), ef = tree instanceof L.PDFDict ? tree.lookup(N('EmbeddedFiles')) : null, seen = new Set();
      const walk = (t, depth) => {
        if (!(t instanceof L.PDFDict) || seen.has(t) || depth > 30) return; seen.add(t);
        const ns = t.lookup(N('Names'));
        if (ns instanceof L.PDFArray) for (let k = ns.size() - 2; k >= 0; k -= 2) {
          const raw = ns.get(k + 1), spec = ns.lookup(k + 1); if (!(spec instanceof L.PDFDict)) continue;
          if (judge(spec, text(ns.lookup(k)) || '')) { dropSpecs.add(spec); if (raw instanceof L.PDFRef) dropSpecs.add(raw); ns.remove(k + 1); ns.remove(k); }
        }
        const ks = t.lookup(N('Kids')); if (ks instanceof L.PDFArray) for (let k = 0; k < ks.size(); k++) walk(ks.lookup(k), depth + 1);
      };
      walk(ef, 0);
    }
    const gone = v => dropSpecs.has(v) || (v instanceof L.PDFRef && dropSpecs.has(ctx.lookup(v)));
    // Verweise auf entfernte Anhänge (/AF des Dokuments) ebenfalls weg
    const af = cat.lookup(N('AF')); if (af instanceof L.PDFArray) for (let k = af.size() - 1; k >= 0; k--) if (gone(af.get(k)) || gone(af.lookup(k))) af.remove(k);

    // 5. Formularfelder und 6. Kommentare – über alle Seiten und den Feldbaum
    const fields = new Set(), leaked = new Set();
    const addField = d => { for (let x = d, i = 0; x instanceof L.PDFDict && i < 32; x = x.lookup(N('Parent')), i++) fields.add(x); };
    const form = cat.lookup(N('AcroForm'));
    if (form instanceof L.PDFDict) {
      const walk = (a, depth) => { if (!(a instanceof L.PDFArray) || depth > 32) return; for (let k = 0; k < a.size(); k++) { const f = a.lookup(k); if (f instanceof L.PDFDict && !fields.has(f)) { fields.add(f); walk(f.lookup(N('Kids')), depth + 1); } } };
      walk(form.lookup(N('Fields')), 0);
    }
    const widgets = [];
    let nComments = 0;
    pages.forEach((pg, pi) => {
      const arr = pg.node.Annots(); if (!arr) return;
      for (let k = arr.size() - 1; k >= 0; k--) {
        const a = arr.lookup(k); if (!(a instanceof L.PDFDict)) continue;
        const sub = a.get(N('Subtype')), st = sub instanceof L.PDFName ? sub.decodeText() : '';
        if (st === 'Widget') { widgets.push(a); addField(a); continue; }
        if (st === 'FileAttachment') {
          const fs = a.lookup(N('FS'));
          if (fs instanceof L.PDFDict && (dropSpecs.has(fs) || judge(fs, ''))) { arr.remove(k); continue; }
        }
        let n = 0;
        for (const key of ['Contents', 'T', 'Subj']) if (fixKey(a, key)) n++;
        const rc = a.lookup(N('RC'));
        if (rc && (isStr(rc) || rc instanceof L.PDFStream)) {
          const s = isStr(rc) ? text(rc) : new TextDecoder().decode(bytesOf(rc) || new Uint8Array());
          const r = maskXml(s || '', set); if (r.n) { a.set(N('RC'), put(r.xml)); n++; }
        }
        if (n) {
          nComments++;
          // Sichtbarer Text im Erscheinungsbild (Textkommentar, Stempel …) lässt sich nicht sicher umschreiben: melden
          if (a.lookup(N('AP')) && (st === 'FreeText' || st === 'Stamp')) remaining.push({ area: 'Kommentar', item: `Seite ${pi + 1}`, reason: 'zeigt den Begriff im Erscheinungsbild – bitte Kommentar löschen' });
        }
      }
    });
    if (nComments) changed.push({ area: 'Kommentar', item: `${nComments} Kommentar(e)`, action: 'Text ersetzt' });
    let nFields = 0;
    for (const f of fields) {
      let n = 0;
      for (const key of ['V', 'DV']) {
        const v = f.lookup(N(key));
        if (isStr(v)) { if (fixKey(f, key)) { n++; leaked.add(f); } }
        else if (v instanceof L.PDFArray) { if (fixArr(v)) { n++; leaked.add(f); } }
        else if (v instanceof L.PDFName && leaks(text(v), set)) remaining.push({ area: 'Formularfeld', item: mask(text(f.lookup(N('T'))) || 'ohne Namen', set), reason: 'Ankreuz-/Auswahlwert enthält den Begriff' });
      }
      if (fixKey(f, 'TU')) n++;
      const opt = f.lookup(N('Opt')); if (opt instanceof L.PDFArray && fixArr(opt)) n++;
      const t = text(f.lookup(N('T'))); if (t && leaks(t, set)) remaining.push({ area: 'Formularfeld', item: mask(t, set), reason: 'Feldname enthält den Begriff' });
      if (n) nFields++;
    }
    // Erscheinungsbild der geänderten Felder leeren (zeigte den alten Wert); Betrachter bauen es aus dem neuen Wert neu auf
    let needAp = false;
    for (const w of widgets) {
      let hitW = false; for (let x = w, i = 0; x instanceof L.PDFDict && i < 32; x = x.lookup(N('Parent')), i++) if (leaked.has(x)) { hitW = true; break; }
      if (!hitW) continue;
      const r = w.lookup(N('Rect')), nums = r instanceof L.PDFArray ? r.asArray().map(v => v.asNumber ? v.asNumber() : 0) : [0, 0, 0, 0];
      const bw = Math.abs(nums[2] - nums[0]), bh = Math.abs(nums[3] - nums[1]);
      const xo = ctx.register(ctx.formXObject([], { BBox: [0, 0, bw, bh] }));
      w.set(N('AP'), ctx.obj({ N: xo })); needAp = true;
    }
    if (needAp && !pdfa && form instanceof L.PDFDict) form.set(N('NeedAppearances'), L.PDFBool.True);
    if (nFields) changed.push({ area: 'Formularfeld', item: `${nFields} Feld(er)`, action: 'Wert ersetzt' });
    // Abgehängte Objekte (alte Erscheinungsbilder, entfernte Anhänge, alte XMP-Fassung) dürfen nicht in der Datei bleiben
    if (prune && (changed.length || remaining.length)) pruneUnreachable(doc, L);
    return { changed, remaining };
  }
  // Alles löschen, was vom Dokument (Trailer) aus nicht mehr erreichbar ist
  function pruneUnreachable(doc, Lp) {
    const L = lib(Lp), ctx = doc.context, seen = new Set(), todo = [];
    const see = r => { if (!seen.has(r.tag)) { seen.add(r.tag); todo.push(ctx.lookup(r)); } };
    const ti = ctx.trailerInfo;
    for (const v of [ti.Root, ti.Info, ti.Encrypt, ti.ID]) { if (v instanceof L.PDFRef) see(v); else if (v) todo.push(v); }
    while (todo.length) {
      let o = todo.pop();
      if (o instanceof L.PDFStream) o = o.dict;
      const vals = o instanceof L.PDFDict ? o.values() : o instanceof L.PDFArray ? o.asArray() : [];
      for (const v of vals) { if (v instanceof L.PDFRef) see(v); else if (v instanceof L.PDFDict || v instanceof L.PDFArray) todo.push(v); }
    }
    let n = 0;
    for (const [r] of ctx.enumerateIndirectObjects()) if (!seen.has(r.tag)) { ctx.delete(r); n++; }
    return n;
  }

  // Kurzmeldung für die Statuszeile / den Speichern-Dialog
  function summary(res) {
    if (!res) return '';
    const parts = [];
    if (res.changed.length) {
      const by = new Map(); for (const c of res.changed) by.set(c.area, (by.get(c.area) || 0) + 1);
      parts.push('Geschwärzte Begriffe auch entfernt aus: ' + [...by].map(([a, n]) => n > 1 ? `${a} (${n})` : a).join(', ') + '.');
    }
    if (res.remaining.length) parts.push('Bitte prüfen: ' + res.remaining.map(r => `${r.area} „${r.item}“ – ${r.reason}`).join('; ') + '.');
    return parts.join(' ');
  }

  /* S19: Schwärzungsgrund. Vorschläge für die Auswahl (Informationsfreiheit, Datenschutz) und Einpassen in die Fläche. */
  const REASONS = ['§ 3 IFG', '§ 4 IFG', '§ 5 IFG', '§ 6 IFG', 'Datenschutz', 'Personenbezogene Daten', 'Betriebs- und Geschäftsgeheimnis', 'Art. 6 DSGVO'];
  const cleanLabel = s => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  /* Schriftgröße und Text für eine Fläche von w × h Bildpunkten. measure(text, size) → Breite. Passt der Text auch in der kleinsten
     Größe nicht, wird er mit „…“ gekürzt; ist die Fläche zu niedrig, bleibt sie ohne Text (null). */
  function labelFit(label, w, h, measure, { min = 5, max = 14, pad = 0.08 } = {}) {
    const t = cleanLabel(label); if (!t || !(w > 0) || !(h > 0)) return null;
    const room = w * (1 - 2 * pad), top = Math.min(max, h * 0.72);
    if (top < min) return null;
    let size = top;
    const wd = measure(t, size); if (wd > room) size = Math.max(min, size * room / wd);
    if (measure(t, size) <= room) return { text: t, size };
    let s = t; while (s.length > 1 && measure(s + '…', size) > room) s = s.slice(0, -1).trimEnd();
    return measure(s + '…', size) <= room ? { text: s + '…', size } : null;
  }
  /* Auf eine Zeichenfläche (Canvas 2D) zeichnen – nach dem schwarzen Rechteck, nur innerhalb der Fläche. a = Schwärzung mit .label
     (Anteile der Seite), W/H = Größe der Zeichenfläche. */
  function drawLabel(x, a, W, H, { font = '"DejaVu Sans", Arial, sans-serif', color = '#fff', scale = 1 } = {}) {
    if (!a || !a.label) return false;
    const ax = a.x * W, ay = a.y * H, aw = a.w * W, ah = a.h * H;
    const fit = labelFit(a.label, aw, ah, (t, s) => { x.font = `bold ${s}px ${font}`; return x.measureText(t).width; }, { min: 5 * scale, max: 14 * scale });
    if (!fit) return false;
    x.save();
    x.beginPath(); x.rect(ax, ay, aw, ah); x.clip();
    x.font = `bold ${fit.size}px ${font}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(fit.text, ax + aw / 2, ay + ah / 2);
    x.restore();
    return true;
  }

  /* S21: Schwärzungsmarkierungen anderer Programme. readRedacts(lib) → Map Seitenindex → [{ ref, quads, rect, label }]
     (PDF-Koordinaten). Ausgeblendete Markierungen zählen mit: Sicherheit vor Optik. */
  function readRedacts(doc, Lp) {
    const L = lib(Lp), N = n => L.PDFName.of(n), out = new Map();
    const num = v => v && typeof v.asNumber === 'function' ? v.asNumber() : NaN;
    doc.getPages().forEach((pg, pi) => {
      const arr = pg.node.Annots(); if (!arr) return;
      for (let k = 0; k < arr.size(); k++) {
        const a = arr.lookup(k); if (!(a instanceof L.PDFDict) || a.get(N('Subtype')) !== N('Redact')) continue;
        const q = a.lookup(N('QuadPoints')), r = a.lookup(N('Rect'));
        const quads = q instanceof L.PDFArray ? q.asArray().map(num).filter(Number.isFinite) : [];
        const rect = r instanceof L.PDFArray && r.size() === 4 ? r.asArray().map(num) : null;
        let label = ''; try { const o = a.lookup(N('OverlayText')); label = o && o.decodeText ? cleanLabel(o.decodeText()) : ''; } catch { /* unlesbar: ohne Grund */ }
        if (quads.length < 8 && !(rect && rect.every(Number.isFinite))) continue;
        const list = out.get(pi) || []; out.set(pi, list);
        list.push({ ref: arr.get(k), quads: quads.length >= 8 ? quads.slice(0, quads.length - quads.length % 8) : [], rect, label });
      }
    });
    return out;
  }
  /* Eine Markierung → PDFMy-Schwärzungen (Anteile der Seite, oben links). toView(x, y) → [vx, vy] in Bildpunkten der Ansicht
     (pdf.js viewport.convertToViewportPoint), vw/vh = Größe der Ansicht. Je Viereck eine Fläche (mehrzeilige Markierungen). */
  function toCovers(m, toView, vw, vh) {
    const boxes = [];
    const add = pts => {
      const v = pts.map(([px, py]) => toView(px, py)), xs = v.map(p => p[0] / vw), ys = v.map(p => p[1] / vh);
      const x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), x1 = Math.min(1, Math.max(...xs)), y1 = Math.min(1, Math.max(...ys));
      if (x1 - x0 > 0.0005 && y1 - y0 > 0.0005) boxes.push({ type: 'rd', x: x0, y: y0, w: x1 - x0, h: y1 - y0, from: 'redact', ...(m.label ? { label: m.label } : {}) });
    };
    for (let k = 0; k + 7 < m.quads.length; k += 8) add([0, 2, 4, 6].map(j => [m.quads[k + j], m.quads[k + j + 1]]));
    if (!boxes.length && m.rect) { const [a, b, c, d] = m.rect; add([[a, b], [c, b], [c, d], [a, d]]); }
    return boxes;
  }
  // Übernommene Markierungen (und ihre Kommentarfenster) aus der Arbeitskopie entfernen – sonst stünden sie doppelt in der Datei
  function dropRedacts(doc, Lp) {
    const L = lib(Lp), N = n => L.PDFName.of(n); let n = 0;
    for (const pg of doc.getPages()) {
      const arr = pg.node.Annots(); if (!arr) continue;
      const pops = new Set();
      for (let k = 0; k < arr.size(); k++) { const a = arr.lookup(k); if (a instanceof L.PDFDict && a.get(N('Subtype')) === N('Redact')) { const p = a.get(N('Popup')); if (p) pops.add(String(p)); } }
      for (let k = arr.size() - 1; k >= 0; k--) {
        const a = arr.lookup(k);
        if ((a instanceof L.PDFDict && a.get(N('Subtype')) === N('Redact')) || pops.has(String(arr.get(k)))) { arr.remove(k); n++; }
      }
    }
    return n;
  }

  return { MASK, REASONS, tokens, termSet, leaks, mask, maskXml, fileText, scrubPdf, summary, cleanLabel, labelFit, drawLabel, readRedacts, toCovers, dropRedacts };
});
