// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Text, Markdown und CSV → PDF (A4, eingebettete DejaVu-Schriften). Ohne DOM: läuft im Browser und in Node-Tests.
   TextPdf.build(PDFLib, { text, kind: 'txt'|'md'|'csv', title, fonts: { regular, bold, mono }, aiNote }) → Uint8Array
   aiNote: Hinweis für KI-erzeugte Inhalte (Betreff + Stichwörter in den Dokumenteigenschaften) */
(function (root) {
  'use strict';

  // CSV lesen: Trennzeichen (; , Tab |) aus der ersten Zeile, Anführungszeichen mit "" als Escape, Zeilenumbrüche in Feldern
  function parseCsv(text) {
    text = String(text).replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0] || '';
    const counts = [';', ',', '\t', '|'].map(d => [d, first.split(d).length - 1]).sort((a, b) => b[1] - a[1]);
    const d = counts[0][1] > 0 ? counts[0][0] : ';';
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
      if (c === '"' && f === '') q = true;
      else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    while (rows.length && rows[rows.length - 1].every(x => x === '')) rows.pop();
    const n = Math.max(0, ...rows.map(r => r.length));
    return rows.map(r => Array.from({ length: n }, (_, i) => (r[i] ?? '').trim()));
  }

  // Markdown (vereinfachtes CommonMark): Überschriften, Absätze, Listen, Zitate, Code-Blöcke, Tabellen, Trennlinien
  const inline = s => String(s).replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|[^*\w])[*_]([^*_\s][^*_]*?)[*_](?=[^*\w]|$)/g, '$1$2').replace(/`([^`]+)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|<>])/g, '$1');
  const isRow = l => /^\s*\|.*\|\s*$/.test(l);
  const cellsOf = l => l.trim().replace(/^\||\|$/g, '').replace(/\\\|/g, '\u0001').split('|').map(c => inline(c.replace(/\u0001/g, '\\|').trim()));   // ohne Lookbehind (Safari < 16.4)
  function parseMarkdown(text) {
    const lines = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n'), out = [];
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^\s*(```|~~~)/))) {
        const code = []; i++;
        while (i < lines.length && !lines[i].trim().startsWith(m[1])) code.push(lines[i++]);
        i++; out.push({ type: 'code', text: code.join('\n') }); continue;
      }
      if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) { out.push({ type: 'h', level: m[1].length, text: inline(m[2]) }); i++; continue; }
      if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push({ type: 'hr' }); i++; continue; }
      if (isRow(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        const rows = [cellsOf(l)]; i += 2;
        while (i < lines.length && isRow(lines[i])) rows.push(cellsOf(lines[i++]));
        out.push({ type: 'table', rows, head: true }); continue;
      }
      if ((m = l.match(/^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/))) {
        const ord = /\d/.test(m[2]); let text = m[3]; i++;
        while (i < lines.length && lines[i].trim() && !/^\s*([-*+]|\d{1,3}[.)])\s+/.test(lines[i]) && /^\s{2,}/.test(lines[i])) text += ' ' + lines[i++].trim();
        out.push({ type: 'li', ordered: ord, label: ord ? m[2].replace(')', '.') : '•', depth: Math.min(3, Math.floor(m[1].replace(/\t/g, '    ').length / 2)), text: inline(text.replace(/^\[( |x)\]\s+/i, (s, x) => x.trim() ? '☑ ' : '☐ ')) });
        continue;
      }
      if (/^\s*>/.test(l)) {
        const q = []; while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
        out.push({ type: 'quote', text: inline(q.join(' ')) }); continue;
      }
      const p = [];
      while (i < lines.length && lines[i].trim() && !/^\s{0,3}(#{1,6}\s|```|~~~|>|[-*+]\s|\d{1,3}[.)]\s)/.test(lines[i]) && !isRow(lines[i])) p.push(lines[i++].trim());
      if (!p.length) { out.push({ type: 'p', text: inline(lines[i++].trim()) }); continue; }
      out.push({ type: 'p', text: inline(p.join(' ')) });
    }
    return out;
  }

  // Satz: A4 hoch (Tabellen mit vielen Spalten: quer), Ränder 2 cm, Umbruch nach Wortbreite, Seitenzahl unten
  /* blocks: fertige Bausteine (z. B. aus js/office.js) statt text; page: { size: [w, h] in pt, margin, top, bottom, header: [Bausteine], footer: [Bausteine] }
     (sonst A4, 2 cm). Absätze mit runs: [{ t, b, i }] wechseln innerhalb der Zeile zwischen normal, fett und kursiv. {PAGE}/{NUMPAGES} in Kopf-/Fußzeile. */
  async function build(L, { text, kind = 'txt', title = '', fonts, blocks: given = null, page: pg = null, aiNote = '' }) {
    const doc = await L.PDFDocument.create();
    if (fonts.fontkit) doc.registerFontkit(fonts.fontkit);
    const F = { r: await doc.embedFont(fonts.regular, { subset: true }), b: await doc.embedFont(fonts.bold, { subset: true }), m: await doc.embedFont(fonts.mono, { subset: true }) };
    if (fonts.italic) F.i = await doc.embedFont(fonts.italic, { subset: true });
    if (fonts.boldItalic) F.bi = await doc.embedFont(fonts.boldItalic, { subset: true });
    F.i ||= F.r; F.bi ||= F.b;   // ohne Kursivschnitt: aufrecht
    const sets = {}; for (const k in F) sets[k] = new Set(F[k].getCharacterSet());
    let blocks;
    if (given) blocks = given;
    else if (kind === 'csv') blocks = [{ type: 'table', rows: parseCsv(text), head: true }];
    else if (kind === 'md') blocks = parseMarkdown(text);
    else blocks = [{ type: 'pre', text: String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n') }];
    /* Ersatzschrift für Chinesisch, Japanisch, Koreanisch (vendor/cjk, aus Noto Sans CJK, tools/cjk-schrift.py): nur laden und einbetten,
       wenn der Text Zeichen enthält, die DejaVu nicht hat – als Teilmenge, also nur die benutzten Zeichen. Fehlt sie (offline, nicht
       geladen), bleibt es beim „?“ wie bisher. */
    const all = JSON.stringify([title, blocks, pg?.header, pg?.footer], (k, v) => k === 'bytes' ? undefined : v);
    // nur Zeichen aus den Bereichen, die die Ersatzschrift abdeckt (tools/cjk-schrift.py) – ein Emoji lädt keine 7 MB
    const CJK = /[ᄀ-ᇿ⺀-⿟　-㏿㐀-䶿一-鿿ꥠ-꥿가-퟿豈-﫿︰-﹏＀-￯]/;
    const fehlt = [...new Set(all)].some(ch => CJK.test(ch) && !sets.r.has(ch.codePointAt(0)));
    const loadCjk = fonts.cjk || api.cjk || root.pdfmyCjkFont;
    if (fehlt && loadCjk) { try { F.x = await doc.embedFont(await loadCjk(), { subset: true }); sets.x = new Set(F.x.getCharacterSet()); } catch (e) { console.warn(e); } }
    /* Allgemeine Ersatzschrift (app-v345): Laufweitengleiche Schriften (Liberation, Caladea …) haben nicht jedes Zeichen (☐ ☑, manche
       Symbole) – was fehlt, kommt aus fonts.fallback (DejaVu Sans), nur eingebettet, wenn es gebraucht wird. */
    if (fonts.fallback) {
      const miss = [...new Set(all)].some(ch => !/\s/.test(ch) && !sets.r.has(ch.codePointAt(0)) && !(sets.x && sets.x.has(ch.codePointAt(0))));
      if (miss) { try { F.y = await doc.embedFont(fonts.fallback, { subset: true }); sets.y = new Set(F.y.getCharacterSet()); } catch (e) { console.warn(e); } }
    }
    const setOf = new Map(Object.keys(F).map(k => [F[k], sets[k]]));
    const safe = (s, k) => [...String(s).replace(/\t/g, '    ')].map(ch => ch === '\n' || sets[k].has(ch.codePointAt(0)) || sets.x?.has(ch.codePointAt(0)) || sets.y?.has(ch.codePointAt(0)) ? ch : '?').join('');
    // Text in Stücke je Schrift: was die Hauptschrift nicht hat, kommt aus der Ersatzschrift (allgemein F.y, CJK F.x)
    const parts = (t, font) => {
      if (!F.x && !F.y) return [{ t, f: font }];
      const s = setOf.get(font) || sets.r, out = [];
      for (const ch of t) {
        const cp = ch.codePointAt(0), f = s.has(cp) ? font : sets.y?.has(cp) ? F.y : sets.x?.has(cp) ? F.x : font, last = out[out.length - 1];
        if (last && last.f === f) last.t += ch; else out.push({ t: ch, f });
      }
      return out;
    };
    const wOf = (font, t, size) => parts(t, font).reduce((n, p) => n + p.f.widthOfTextAtSize(p.t, size), 0);
    const drawT = (pg2, t, o) => { let x = o.x; for (const p of parts(t, o.font)) { pg2.drawText(p.t, { ...o, x, font: p.f }); x += p.f.widthOfTextAtSize(p.t, o.size); } };
    // Chinesisch und Japanisch kennen keine Leerzeichen: zwischen allen Zeichen darf umbrochen werden
    const SPLIT = /(\s+|[⺀-鿿豈-﫿＀-￯])/;
    const cols = Math.max(0, ...blocks.filter(b => b.type === 'table').map(b => b.rows[0]?.length || 0));
    const sz = pg?.size && pg.size[0] > 100 && pg.size[1] > 100 ? pg.size : null, land = !sz && cols > 6;
    const PW = sz ? sz[0] : land ? 841.89 : 595.28, PH = sz ? sz[1] : land ? 595.28 : 841.89, M0 = pg?.margin || 56.7, W0 = PW - 2 * M0, gray = L.rgb(0.45, 0.45, 0.45);
    let M = M0, W = W0;   // linker Rand und Breite des Satzes – bei mehrspaltigem Satz die der aktuellen Spalte
    let Mt = pg?.top || M0; const Mb = pg?.bottom || M0;   // Rand oben/unten (Word: getrennt einstellbar); oben ggf. unter die Kopfzeile verschoben
    let paginate = true;   // Kopf-/Fußzeilen: ohne Seitenumbruch
    let page, y;
    /* Mehrspaltiger Satz (app-v304, Word w:cols): Bausteine mit cols > 1 laufen von oben nach unten durch die Spalten;
       ist die letzte Spalte voll, geht es auf der nächsten Seite in Spalte 1 weiter. Danach geht es unter der längsten Spalte weiter. */
    let colN = 1, colI = 0, colTop = 0, colLow = Infinity, colGap = 18;
    const newPage = () => {
      if (colN > 1 && paginate && colI < colN - 1) { colLow = Math.min(colLow, y); colI++; M = M0 + colI * (W + colGap); y = colTop; return; }
      page = doc.addPage([PW, PH]); y = PH - Mt;
      if (colN > 1) { colI = 0; M = M0; colTop = y; colLow = Infinity; }
    };
    const setCols = (n, gap = 36) => {
      if (n === colN) return;
      if (colN > 1) { y = Math.min(colLow, y); M = M0; W = W0; colN = 1; }
      if (n > 1) { colN = n; colI = 0; colTop = y; colLow = Infinity; colGap = gap; W = (W0 - gap * (n - 1)) / n; M = M0; }
    };
    newPage();
    const need = h => { if (paginate && y - h < Mb) newPage(); };
    const wrap = (s, font, size, width) => {
      const out = [];
      for (const para of String(s).split('\n')) {
        let line = '';
        for (const word of para.split(SPLIT)) {
          if (!word) continue;
          const t = line + word;
          if (wOf(font, t.trimEnd(), size) <= width || !line.trim()) {
            if (!line.trim() && wOf(font, word, size) > width) {   // überlanges Wort hart trennen
              let w = '';
              for (const ch of word) { if (wOf(font, w + ch, size) > width) { out.push(w); w = ''; } w += ch; }
              line = w;
            } else line = t;
          } else { out.push(line.trimEnd()); line = word.trimStart(); }
        }
        out.push(line.trimEnd());
      }
      return out;
    };
    // Text mit wechselnden Schnitten: Wörter je Schnitt messen und zeilenweise setzen
    /* Anklickbare Links (app-v375): Link-Anmerkung über der Textstelle; nur Webadressen und E-Mail. Blau und unterstrichen wie in Word. */
    const LINK = L.rgb(0.02, 0.39, 0.76);
    const addLink = (pg2, x, yb, w, h, url) => {
      if (!/^(https?:\/\/|mailto:)/i.test(url || '') || w <= 0) return;
      const ctx = doc.context, a = ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, yb, x + w, yb + h], Border: [0, 0, 0], F: 4,
        A: { Type: 'Action', S: 'URI', URI: L.PDFString.of(url) } }));
      let arr = pg2.node.lookup(L.PDFName.of('Annots')); if (!arr) { arr = ctx.obj([]); pg2.node.set(L.PDFName.of('Annots'), arr); }
      arr.push(a);
    };
    const runs1 = (runs, { size = 10.5, x = M, width = W, color, lead = 1.38, align } = {}) => {
      const kOf = r => r.b && r.i ? 'bi' : r.b ? 'b' : r.i ? 'i' : 'r', toks = [];
      for (const rn of runs) for (const part of String(rn.t).split(/(\n|\s+|[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF])/)) if (part) toks.push({ t: part === '\n' ? '\n' : safe(part, 'r'), k: kOf(rn), ...(rn.h ? { h: rn.h } : {}) });
      const lines = [[]]; let wl = 0;
      for (const t of toks) {
        if (t.t === '\n') { lines.push([]); wl = 0; continue; }
        const tw = wOf(F[t.k], t.t, size), cur = lines[lines.length - 1];
        if (/^\s+$/.test(t.t)) { if (cur.length) { cur.push({ ...t, w: tw }); wl += tw; } continue; }
        if (wl + tw > width && cur.length) { while (cur.length && /^\s+$/.test(cur[cur.length - 1].t)) wl -= cur.pop().w; lines.push([]); wl = 0; }
        lines[lines.length - 1].push({ ...t, w: tw }); wl += tw;
      }
      const dx = x - M;   // Einzug relativ zum Rand – springt der Absatz in die nächste Spalte, wandert er mit
      for (const ln of lines) {
        while (ln.length && /^\s+$/.test(ln[ln.length - 1].t)) ln.pop();
        need(size * lead); y -= size * lead; x = M + dx;
        const tw = ln.reduce((a, t) => a + t.w, 0); let lx = align === 'center' ? x + (width - tw) / 2 : align === 'right' ? x + width - tw : x;
        // aufeinanderfolgende Wörter gleichen Schnitts als ein Stück (beim Kopieren bleiben die Leerzeichen erhalten)
        const segs = []; for (const t of ln) { const g = segs[segs.length - 1]; if (g && g.k === t.k && g.h === t.h) { g.t += t.t; g.w += t.w; } else segs.push({ ...t }); }
        for (const g of segs) {
          if (g.t.trim()) drawT(page, g.t, { x: lx, y: y + size * 0.25, size, font: F[g.k], color: g.h ? LINK : color });
          if (g.h && g.t.trim()) { const lead0 = g.t.length - g.t.trimStart().length ? wOf(F[g.k], g.t.slice(0, g.t.length - g.t.trimStart().length), size) : 0, tw0 = wOf(F[g.k], g.t.trim(), size);
            addLink(page, lx + lead0, y, tw0, size * 1.25, g.h); page.drawLine({ start: { x: lx + lead0, y: y + size * 0.12 }, end: { x: lx + lead0 + tw0, y: y + size * 0.12 }, thickness: 0.5, color: LINK }); }
          lx += g.w;
        }
      }
    };
    const text1 = (s, { k = 'r', size = 10.5, x = M, width = W, color, lead = 1.38, align } = {}) => {
      const font = F[k], dx = x - M;   // Einzug relativ zum Rand (mehrspaltiger Satz)
      for (const ln of wrap(safe(s, k), font, size, width)) {
        need(size * lead); y -= size * lead; x = M + dx;
        const tw = align ? wOf(font, ln, size) : 0, lx = align === 'center' ? x + (width - tw) / 2 : align === 'right' ? x + width - tw : x;
        drawT(page, ln, { x: lx, y: y + size * 0.25, size, font, color });
      }
    };
    // ims[r][c]: { list: [{ im, w, h }], before } – Bilder in Zellen (Word), before: Bild über dem Text; bare: ohne Rahmen
    const table = (rows, head, widths, aligns, ims = null, bare = false, wpt = 0, lks = null) => {
      if (!rows.length) return;
      const n = rows[0].length, size = n > 10 ? 7.5 : n > 6 ? 8.5 : 9.5, pad = 3;
      const TW = wpt > 40 ? Math.min(W, wpt) : W;   // feste Breite aus Word (app-v374), höchstens Satzbreite
      // Spaltenbreite wie im Original (z. B. Word-Tabellenraster), sonst nach Inhalt (gekappt), mindestens 6 %
      const want = widths?.length === n ? widths.map(f => f * TW) : Array.from({ length: n }, (_, c) => Math.min(220, Math.max(24, ...rows.slice(0, 200).map(r => wOf(F[head && r === rows[0] ? 'b' : 'r'], safe(r[c], 'r'), size) + 2 * pad))));
      const sum = want.reduce((a, b) => a + b, 0), cw = want.map(w => Math.max(TW * 0.06, w * TW / sum));
      const scale = TW / cw.reduce((a, b) => a + b, 0); for (let c = 0; c < n; c++) cw[c] *= scale;
      // Bildgröße in der Zelle: höchstens Zellbreite und 200 pt hoch, Seitenverhältnis bleibt
      const picsOf = (ri, c) => (ims?.[ri]?.[c]?.list || []).map(p => { const k = Math.min(1, (cw[c] - 2 * pad) / p.w, 200 / p.h); return { ...p, dw: p.w * k, dh: p.h * k }; });
      const layout = (r, bold, ri = rows.indexOf(r)) => {
        const k = bold ? 'b' : 'r', lines = r.map((v, c) => v ? wrap(safe(v, k), F[k], size, cw[c] - 2 * pad) : []);
        const ph = r.map((_, c) => picsOf(ri, c).reduce((s, p) => s + p.dh + 2, 0));
        return { k, lines, h: Math.max(1, ...lines.map((l, c) => l.length * size * 1.3 + ph[c])) * 1 + 2 * pad };
      };
      const drawRow = (r, bold, lay = layout(r, bold), ri = rows.indexOf(r)) => {
        const { k, lines, h } = lay; let x = M;
        for (let c = 0; c < n; c++) {
          if (!bare) page.drawRectangle({ x, y: y - h, width: cw[c], height: h, borderColor: L.rgb(0.7, 0.7, 0.7), borderWidth: 0.5, color: bold ? L.rgb(0.93, 0.93, 0.93) : undefined });
          // Bilder der Zelle (über oder unter dem Text, wie im Dokument), Text rückt entsprechend
          const pics = picsOf(ri, c), before = !!ims?.[ri]?.[c]?.before, th = lines[c].length * size * 1.3;
          let py = y - pad - (before ? 0 : th);
          for (const p of pics) { const al0 = aligns?.[ri]?.[c]; page.drawImage(p.im, { x: al0 === 'center' ? x + (cw[c] - p.dw) / 2 : al0 === 'right' ? x + cw[c] - pad - p.dw : x + pad, y: py - p.dh, width: p.dw, height: p.dh }); py -= p.dh + 2; }
          const ty = before ? pics.reduce((s, p) => s + p.dh + 2, 0) : 0;
          // rahmenlose Zeile mit Bild (z. B. QR-Code ⇥ Titel): Text ohne Bild senkrecht mittig daneben, wie „zentriert“ in Word
          const mid = bare && !pics.length && ims?.[ri]?.some(Boolean) ? Math.max(0, (h - 2 * pad - th) / 2) : 0;
          // Ausrichtung wie im Original (Word), sonst Zahlen rechtsbündig
          const al = aligns?.[ri]?.[c] || (!bold && /^-?[\d.,\s]+(?:€|EUR|%)?$/.test(r[c]) && /\d/.test(r[c]) ? 'right' : 'left');
          const lk = lks?.[ri]?.[c] || [];
          lines[c].forEach((ln, j) => {
            const tw = wOf(F[k], ln, size), lx = al === 'right' ? x + cw[c] - pad - tw : al === 'center' ? x + (cw[c] - tw) / 2 : x + pad, ly = y - pad - ty - mid - (j + 1) * size * 1.3 + size * 0.3;
            // Link in dieser Zeile: ganzer Linktext oder (bei Umbruch) ein Teil davon – blau, unterstrichen, anklickbar
            let hit = null;
            for (const l of lk) { const t = safe(l.t, k), i = ln.indexOf(t); if (i >= 0) { hit = { i, n: t.length, u: l.u }; break; } if (ln.trim() && t.includes(ln.trim())) { hit = { i: ln.indexOf(ln.trim()), n: ln.trim().length, u: l.u }; break; } }
            if (!hit) { drawT(page, ln, { x: lx, y: ly, size, font: F[k] }); return; }
            const pre = ln.slice(0, hit.i), mid0 = ln.slice(hit.i, hit.i + hit.n), post = ln.slice(hit.i + hit.n), wp = wOf(F[k], pre, size), wm = wOf(F[k], mid0, size);
            if (pre) drawT(page, pre, { x: lx, y: ly, size, font: F[k] });
            drawT(page, mid0, { x: lx + wp, y: ly, size, font: F[k], color: LINK });
            if (post) drawT(page, post, { x: lx + wp + wm, y: ly, size, font: F[k] });
            page.drawLine({ start: { x: lx + wp, y: ly - size * 0.13 }, end: { x: lx + wp + wm, y: ly - size * 0.13 }, thickness: 0.5, color: LINK });
            addLink(page, lx + wp, ly - size * 0.25, wm, size * 1.25, hit.u);
          });
          // QR-Code/Bild in derselben Zeile wie genau ein Link: das Bild führt zum selben Ziel (wie „Titel anklicken“)
          if (pics.length && !lk.length) { const rowL = (lks?.[ri] || []).flat().filter(Boolean); if (rowL.length === 1) { let qy = y - pad - (before ? 0 : th); for (const p of pics) { const al0 = aligns?.[ri]?.[c]; addLink(page, al0 === 'center' ? x + (cw[c] - p.dw) / 2 : al0 === 'right' ? x + cw[c] - pad - p.dw : x + pad, qy - p.dh, p.dw, p.dh, rowL[0].u); qy -= p.dh + 2; } } }
          x += cw[c];
        }
        y -= h;
      };
      const hd = head ? layout(rows[0], true) : null;
      if (hd) { need(hd.h + size * 3); drawRow(rows[0], true, hd); }
      for (const r of rows.slice(head ? 1 : 0)) {
        const lay = layout(r, false);
        if (paginate && y - lay.h < Mb) { newPage(); if (hd) drawRow(rows[0], true, hd); }   // Tabellenkopf auf jeder neuen Seite wiederholen
        drawRow(r, false, lay);
      }
      y -= 8;
    };
    /* Kopfzeile höher als der obere Rand (app-v372, Meldung 2026-0017): wie Word beginnt der Text dann unter der Kopfzeile,
       statt dass Logo und Überschrift übereinanderliegen. Höhe der Kopfzeile aus ihren Bausteinen geschätzt. */
    const hfHeight = list => list.reduce((s, b) => {
      if (b.type === 'img') { const k = Math.min(1, W0 / b.w), h = b.h * k; return s + h + 6; }
      if (b.type === 'hr') return s + (b.thin ? 8 : 14);
      if (b.type === 'gap') return s + 10.5 * 1.1;
      if (b.type === 'p' || b.type === 'h') { const size = b.type === 'h' ? [0, 20, 16, 13.5, 12, 11, 10.5][b.level] : b.small ? 8.5 : 10.5; return s + wrap(b.text || '', F.r, size, W0).length * size * 1.38 + 2; }
      if (b.type === 'table') return s + b.rows.length * 14 + 8;
      return s + 14;
    }, 0);
    if (pg?.header?.length) {
      const unter = (pg.headerY || Math.max(20, Mt * 0.45)) + hfHeight(pg.header) + 6;
      if (unter > Mt) { Mt = Math.min(unter, PH / 3); y = PH - Mt; }
    }
    if (title && kind !== 'md' && !given) { text1(title, { k: 'b', size: 15 }); y -= 6; }
    async function render(list) {
    for (const b of list) {
      if (paginate) setCols(Math.max(1, Math.min(4, +b.cols || 1)), b.colGap);
      if (b.type === 'h') { const size = [0, 20, 16, 13.5, 12, 11, 10.5][b.level]; y -= b.level <= 2 ? 10 : 6; need(size * 2.4); text1(b.text, { k: 'b', size, lead: 1.25 }); y -= 4; }
      else if (b.type === 'p' && b.tabRight) {
        // „links ⇥ rechts“ in einer Zeile (rechter Tabstopp); passt es nicht, wie ein normaler Absatz
        const size = Math.max(6, Math.min(20, b.size || 10.5)), [l, r] = b.text.split('\t').map(s => safe(s.trim(), b.bold ? 'b' : 'r')), font = b.bold ? F.b : F.r;
        const c = /^[0-9a-f]{6}$/i.test(b.color || '') ? L.rgb(parseInt(b.color.slice(0, 2), 16) / 255, parseInt(b.color.slice(2, 4), 16) / 255, parseInt(b.color.slice(4, 6), 16) / 255) : undefined;
        const wl = wOf(font, l, size), wr = wOf(font, r, size);
        if (wl + wr + 12 <= W) { need(size * 1.38); y -= size * 1.38; drawT(page, l, { x: M, y: y + size * 0.25, size, font, color: c }); drawT(page, r, { x: M + W - wr, y: y + size * 0.25, size, font, color: c }); }
        else text1(l + ' ' + r, { k: b.bold ? 'b' : 'r', size, color: c });
        y -= b.tight ? 2 : 6;
      }
      else if (b.type === 'p') { const size = b.small ? 8.5 : 10.5; if (b.runs?.length) runs1(b.runs, { align: b.align, size }); else text1(b.text, { k: b.bold ? 'b' : 'r', align: b.align, size }); y -= b.tight ? 2 : 6; }   // small: Fußnoten
      else if (b.type === 'gap') { y -= 10.5 * 1.1; if (paginate && y < Mb) newPage(); }
      else if (b.type === 'pagebreak') { if (paginate && y < PH - Mt - 1) newPage(); }
      else if (b.type === 'img') {
        // Bild (PNG/JPEG) in Originalgröße, höchstens Satzbreite bzw. -höhe
        let im; try { im = b.mime === 'image/png' ? await doc.embedPng(b.bytes) : await doc.embedJpg(b.bytes); } catch { text1('[Bild]', { color: gray }); continue; }
        const k = Math.min(1, W / b.w, (PH - Mt - Mb) / b.h), w = b.w * k, h = b.h * k;
        need(h + 4); y -= h + 2;
        page.drawImage(im, { x: b.align === 'center' ? M + (W - w) / 2 : b.align === 'right' ? M + W - w : M, y, width: w, height: h });
        // Text rechts neben dem Bild (Kopfzeile „Logo ⇥ Titel“), senkrecht mittig zum Bild
        if (b.side?.text) {
          const size = Math.max(6, Math.min(20, b.side.size || 10.5)), t = safe(b.side.text, 'r'), tw = wOf(F.r, t, size), c = b.side.color;
          drawT(page, t, { x: Math.max(M + w + 8, M + W - tw), y: y + (h - size * 0.7) / 2, size, font: F.r, color: c ? L.rgb(parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255) : undefined });
        }
        y -= 4;
      }
      else if (b.type === 'chart') {
        // Diagramm aus Word (app-v353): Vektorgrafik mit dem Zeichner der Folien (js/slides.js), Größe wie im Dokument, höchstens Satzbreite
        const S = root.Slides || (typeof require === 'function' ? require('./slides.js') : null);
        const k = Math.min(1, W / b.w, (PH - Mt - Mb) / b.h), w = b.w * k, h = b.h * k;
        if (!S?.drawChart) { text1('[Diagramm]', { color: gray }); continue; }
        need(h + 4); y -= h + 2;
        const x = b.align === 'center' ? M + (W - w) / 2 : b.align === 'right' ? M + W - w : M;
        try { S.drawChart(L, page, { x, y: PH - y - h, w, h, chart: b.chart }, { f: F.r, fb: F.b, has: cp => sets.r.has(cp), locale: (typeof document !== 'undefined' && document.documentElement.lang) || 'de-DE' }); } catch (e) { console.warn(e); }
        y -= 4;
      }
      else if (b.type === 'li') { const ind = 14 + b.depth * 16; need(16); drawT(page, safe(b.label, 'r'), { x: M + ind - (b.ordered ? 14 : 9), y: y - 10.5 * 1.38 + 10.5 * 0.25, size: 10.5, font: F.r }); if (b.runs?.length) runs1(b.runs, { x: M + ind, width: W - ind }); else text1(b.text, { x: M + ind, width: W - ind }); y -= 2; }   // Aufzählungszeichen zuerst (Lesereihenfolge)
      else if (b.type === 'quote') { const y0 = y, p0 = page; text1(b.text, { x: M + 14, width: W - 14, color: gray }); if (page === p0) page.drawLine({ start: { x: M + 4, y: y0 - 2 }, end: { x: M + 4, y: y + 2 }, thickness: 2, color: L.rgb(0.75, 0.75, 0.75) }); y -= 6; }
      else if (b.type === 'code' || b.type === 'pre') { text1(b.text, { k: 'm', size: b.type === 'pre' ? 9.5 : 9, lead: 1.3 }); y -= 6; }
      else if (b.type === 'hr') { const d = b.thin ? 4 : 7; need(2 * d); y -= d; page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: b.thin ? 0.5 : 0.6, color: L.rgb(0.7, 0.7, 0.7) }); y -= d; }
      else if (b.type === 'table') {
        // Bilder in Zellen vorab einbetten (PNG/JPEG); was sich nicht einbetten lässt, entfällt
        let ims = null;
        if (b.imgs) {
          ims = [];
          for (const r of b.imgs) { const row = []; for (const cell of r || []) { if (!cell?.list?.length) { row.push(null); continue; } const list = [];
            for (const p of cell.list) { try { list.push({ im: p.mime === 'image/png' ? await doc.embedPng(p.bytes) : await doc.embedJpg(p.bytes), w: p.w, h: p.h }); } catch { /* Bild nicht lesbar */ } }
            row.push(list.length ? { list, before: cell.before } : null); } ims.push(row); }
        }
        table(b.rows, b.head, b.widths, b.aligns, ims, !!b.bare, b.wpt, b.links);
      }
    }
    }
    await render(blocks);
    setCols(1);   // Kopf-/Fußzeilen und Seitenzahl immer über die volle Breite
    const pages = doc.getPages();
    // Kopf- und Fußzeilen (z. B. aus Word): auf jede Seite, {PAGE}/{NUMPAGES} ersetzt; Kopf oben im Rand, Fuß unter dem Satzspiegel
    const hf = (list, i) => JSON.parse(JSON.stringify(list, (k, v) => k === 'bytes' ? undefined : v), (k, v) => typeof v === 'string' ? v.replace(/\{PAGE\}/g, String(i + 1)).replace(/\{NUMPAGES\}/g, String(pages.length)) : v)
      .map((b, j) => list[j].bytes ? { ...b, bytes: list[j].bytes } : b);
    if (pg?.header?.length || pg?.footer?.length) {
      paginate = false;
      for (const [i, p] of pages.entries()) {
        page = p;
        if (pg.header?.length) { y = PH - (pg.headerY || Math.max(20, Mt * 0.45)); await render(hf(pg.header, i).map(b => b.type === 'p' ? { ...b, tight: true } : b)); }
        if (pg.footer?.length) { y = Math.min(Mb - 4, (pg.footerY || Mb * 0.45) + 30); await render(hf(pg.footer, i).map(b => b.type === 'p' ? { ...b, tight: true } : b)); }
      }
      paginate = true;
    } else if (pages.length > 1) pages.forEach((p, i) => { const s = `${i + 1} / ${pages.length}`; p.drawText(s, { x: PW / 2 - F.r.widthOfTextAtSize(s, 8) / 2, y: M0 / 2, size: 8, font: F.r, color: gray }); });
    doc.setTitle(title || 'Dokument'); doc.setProducer('PDFMy (pdfmy.de)'); doc.setCreator('PDFMy');
    // Maschinenlesbare Kennzeichnung KI-erzeugter Inhalte (vorsorglich nach Art. 50 Abs. 2 VO (EU) 2024/1689): Betreff und Stichwörter
    if (aiNote) { doc.setSubject(aiNote); doc.setKeywords(['KI-generiert', 'AI-generated', 'machine-translated']); }
    return doc.save();
  }

  const api = { parseCsv, parseMarkdown, build, cjk: null };   // cjk: () => Promise<Bytes> der Ersatzschrift (js/app.js)
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TextPdf = api;
})(typeof self !== 'undefined' ? self : this);
