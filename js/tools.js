// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Werkzeuge ohne DOM: ZIP-Archiv, Seitenbereiche, Größenangaben. Läuft im Browser und in Node-Tests. */
(function (root) {
  'use strict';

  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* ZIP ohne Kompression (JPG/PDF sind bereits komprimiert). files: [{name, data: Uint8Array}] */
  function zip(files, date = new Date()) {
    const enc = new TextEncoder();
    const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
    const dosDate = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    const locals = [], centrals = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); // UTF-8-Namen
      lh.setUint16(8, 0, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      locals.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      if (f.mode) { ch.setUint16(4, (3 << 8) | 20, true); ch.setUint32(38, (f.mode << 16) >>> 0, true); }   // Unix-Rechte (z. B. 0o100755: am Mac ausführbar)
      centrals.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = centrals.reduce((s, a) => s + a.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    const parts = [...locals, ...centrals, new Uint8Array(end.buffer)];
    const out = new Uint8Array(parts.reduce((s, a) => s + a.length, 0));
    let p = 0; for (const a of parts) { out.set(a, p); p += a.length; }
    return out;
  }

  /* "1-3, 5, 8-" → [0,1,2,4,7,8,…] (0-basiert, sortiert, ohne Doppelte). Ungültig → null */
  function parseRange(text, count) {
    const s = String(text || '').replace(/\s+/g, '');
    if (!s) return null;
    const out = new Set();
    for (const part of s.split(/[,;]/)) {
      if (!part) continue;
      const m = part.match(/^(\d*)(?:(-)(\d*))?$/);
      if (!m) return null;
      let a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : count) : a;
      if (!m[1] && !m[2]) return null;
      if (a > b) [a, b] = [b, a];
      if (a < 1 || b > count) return null;
      for (let i = a; i <= b; i++) out.add(i - 1);
    }
    return out.size ? [...out].sort((x, y) => x - y) : null;
  }

  // Dateigröße für die Anzeige – Dezimalzeichen nach Oberflächensprache (ohne I18N, z. B. in Tests: deutsch)
  const formatBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB'
    : (typeof I18N !== 'undefined' && I18N.fmtNum ? I18N.fmtNum(n / 1048576, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : (n / 1048576).toFixed(1).replace('.', ',')) + ' MB';

  const xml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

  /* Word-Dokument (.docx, Office Open XML), Seitenumbruch je Seite. Eine Seite ist entweder Text (ein Absatz je Zeile)
     oder gegliedert (js/reflow.js): [{ type: 'h', level } | 'p' | 'li' | { type: 'table', rows }] → Word-Überschriften
     (Formatvorlagen „Überschrift 1/2“, im Navigationsbereich und für Screenreader), Absätze, Aufzählung, Tabellen mit Rahmen. */
  /* Mit Formatierung (app-v357, Meldung 2026-0012): Eine Seite darf auch { blocks, size: [Breite, Höhe] in pt, ocr } sein; Blöcke mit
     Wörtern (Reflow.blocks(…, { words: true }): ws = [{ t, x, y, w, h, f: { font, bold, italic } }], Seitenmaße 0…1). Dann übernimmt
     Word Schriftart, Größe, fett/kursiv, Ausrichtung (zentriert/rechts), Einzug sowie Seitenformat und Ränder des Originals.
     Mit Bildern (app-v388, E25): zusätzlich images: [{ data, x, y, w, h, alt }] je Seite (Lage z. B. aus imageBoxes). */
  const FONT = { arial: 'Arial', sans: 'Arial', times: 'Times New Roman', serif: 'Times New Roman', calibri: 'Calibri', cambria: 'Cambria', courier: 'Courier New', mono: 'Courier New' };
  function richPages(pages) {
    const rich = pages.filter(p => p && !Array.isArray(p) && typeof p === 'object' && p.blocks);
    if (!rich.length) return null;
    // Größe je Wort in halben Punkten: Textebene = Wortbox (Höhe = Schriftgrad); Texterkennung: relativ zur üblichen Höhe, Grundschrift 11 pt
    const all = [];
    for (const p of rich) for (const b of p.blocks) for (const w of b.ws || []) all.push({ p, w });
    const med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    const medH = new Map(rich.map(p => [p, med(p.blocks.flatMap(b => (b.ws || []).map(w => w.h)))]));
    const rawSz = (p, w) => (p = p.src || p, p.ocr || !w.f ? 22 * (w.h / (medH.get(p) || w.h || 1)) : w.h * (p.size?.[1] || 842) * 2);
    const baseSz = Math.min(28, Math.max(16, Math.round(med(all.map(({ p, w }) => rawSz(p, w))) || 22)));
    const fonts = {}; for (const { w } of all) if (w.f?.font) fonts[w.f.font] = (fonts[w.f.font] || 0) + 1;
    const baseFont = FONT[Object.entries(fonts).sort((a, b) => b[1] - a[1])[0]?.[0]] || 'Calibri';
    const sz = (p, w) => { const v = Math.round(rawSz(p, w)); return Math.abs(v - baseSz) <= Math.max(1, baseSz * (p.ocr || !w.f ? 0.15 : 0.05)) ? baseSz : Math.min(144, Math.max(10, v)); };
    return { baseSz, baseFont, fmt: (p, w) => ({ font: FONT[w.f?.font] || '', b: !!w.f?.bold, i: !!w.f?.italic, sz: sz(p, w), known: !!w.f }) };   // known: Schriftangaben aus der Textebene (nicht Texterkennung)
  }
  function docx(pages, { title = '', author = '', lang = 'de-DE' } = {}, date = new Date()) {
    const enc = new TextEncoder(), iso = date.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const R = richPages(pages), base = R ? { font: R.baseFont, sz: R.baseSz } : { font: 'Calibri', sz: 22 };
    const rPr = (f, force) => {   // force: in Überschriften Größe und fett ausdrücklich (sonst gilt die Formatvorlage)
      if (!f) return '';
      const p = [];
      if (f.font && f.font !== base.font) p.push(`<w:rFonts w:ascii="${f.font}" w:hAnsi="${f.font}" w:cs="${f.font}"/>`);
      if (f.b) p.push('<w:b/>'); else if (force && f.known) p.push('<w:b w:val="0"/>'); if (f.i) p.push('<w:i/>');
      if (f.sz && (force || f.sz !== base.sz)) p.push(`<w:sz w:val="${f.sz}"/><w:szCs w:val="${f.sz}"/>`);
      return p.length ? `<w:rPr>${p.join('')}</w:rPr>` : '';
    };
    const run = (t, b, f, force) => `<w:r>${f ? rPr(f, force) : b ? '<w:rPr><w:b/></w:rPr>' : ''}${String(t).split('\n').map(s => `<w:t xml:space="preserve">${xml(s)}</w:t>`).join('<w:br/>')}</w:r>`;   // \n = Zeilenumbruch im Absatz
    const para = (t, style) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}${run(t)}</w:p>`;
    /* Läufe eines Blocks: jedes Wort im Blocktext wiederfinden (auch getrennt: „Woh-“ in „Wohnung“), Zeichen dazwischen erben die
       Formatierung davor; gleiche Formatierung hintereinander = ein Lauf */
    const runsOf = (b, pg, force) => {
      const s = b.text, fm = new Array(s.length).fill(null); let pos = 0;
      for (const w of b.ws || []) for (const t of [w.t, w.t.replace(/[-‐]$/, '')]) {
        const i = t ? s.indexOf(t, pos) : -1;
        if (i >= 0 && i - pos <= 3) { const f = R.fmt(pg, w); for (let j = i; j < i + t.length; j++) fm[j] = f; pos = i + t.length; break; }
      }
      const first = fm.find(Boolean) || null;
      for (let j = 0; j < s.length; j++) if (!fm[j]) fm[j] = j ? fm[j - 1] : first;
      const key = f => f ? `${f.font}|${f.b}|${f.i}|${f.sz}|${f.known}` : '';
      let out = '', from = 0;
      for (let j = 1; j <= s.length; j++) if (j === s.length || key(fm[j]) !== key(fm[from])) { out += run(s.slice(from, j), false, fm[from] || {}, force); from = j; }
      return out;
    };
    // Ausrichtung und Einzug aus der Lage des Blocks zwischen den Rändern der Seite (L, Rr: äußerster Text links/rechts, 0…1)
    const pPrOf = (b, pg, style) => {
      const ws = b.ws || [], o = [];
      if (style) o.push(`<w:pStyle w:val="${style}"/>`);
      if (ws.length && pg.L != null) {
        const x0 = Math.min(...ws.map(w => w.x)), x1 = Math.max(...ws.map(w => w.x + w.w)), span = pg.Rr - pg.L;
        const center = Math.abs((x0 - pg.L) - (pg.Rr - x1)) < span * 0.025 && x0 - pg.L > span * 0.08;   // links und rechts fast gleich viel Platz
        const right = !center && pg.Rr - x1 < span * 0.02 && x0 - pg.L > span * 0.35;
        const ind = !center && !right && x0 - pg.L > span * 0.04 ? Math.round((x0 - pg.L) * pg.size[0] * 20) : 0;
        if (ind) o.push(`<w:ind w:left="${ind}"/>`);
        if (center) o.push('<w:jc w:val="center"/>'); else if (right) o.push('<w:jc w:val="right"/>');
      }
      return o.length ? `<w:pPr>${o.join('')}</w:pPr>` : '';
    };
    const richPara = (b, pg, style) => `<w:p>${pPrOf(b, pg, style)}${runsOf(b, pg, /^berschrift/.test(style || ''))}</w:p>`;
    const table = (rows, widths, cws, pg) => {
      const n = Math.max(...rows.map(r => r.length)), ws = Array.from({ length: n }, (_, k) => Math.max(400, Math.round(9354 * (widths?.length === n ? widths[k] : 1 / n))));   // Breite wie im Original
      const isNum = v => /\d/.test(v) && /^[-+]?[\d.,]+\s?(€|EUR|%)?$/.test(v.trim());
      const numCol = ws.map((_, k) => { const body = rows.slice(1).map(r => String(r[k] ?? '').trim()).filter(Boolean); return body.length > 0 && body.filter(isNum).length / body.length >= 0.6; });
      return '<w:tbl><w:tblPr><w:tblStyle w:val="Tabellengitter"/><w:tblW w:w="0" w:type="auto"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr>' +
        `<w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>` +
        rows.map((r, i) => `<w:tr>${i === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}` + Array.from({ length: n }, (_, k) => {
          const v = String(r[k] ?? ''), num = i === 0 ? numCol[k] : isNum(v);   // Zahlen und Beträge rechtsbündig, Kopfzelle wie ihre Spalte
          // Mit Wörtern je Zelle: Formatierung wie im Original (fett, Schrift, Größe des ersten Worts); sonst Kopfzeile fett
          const cw = cws?.[i]?.[k], f = cw?.length && R ? R.fmt(pg, cw[0]) : null;
          if (f) f.b = cw.filter(w => w.f?.bold).length * 2 > cw.length;
          return `<w:tc><w:tcPr><w:tcW w:w="${ws[k]}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="0"/>${num ? '<w:jc w:val="right"/>' : ''}</w:pPr>${run(v, i === 0, f)}</w:p></w:tc>`;
        }).join('') + '</w:tr>').join('') + '</w:tbl><w:p/>';
    };
    const plain = t => t.map(b => b.type === 'table' ? table(b.rows, b.widths) : b.type === 'h' ? para(b.text, b.level === 1 ? 'berschrift1' : 'berschrift2')
      : b.type === 'li' ? para('• ' + b.text.replace(/^[•·▪◦‣–\-*]\s*/, ''), 'Listenabsatz') : para(b.text)).join('');
    // Seite mit Formatierung: Ränder aus dem äußersten Text der Seite
    /* Bilder der Seite (app-v388, E25): pg.images = [{ data: Uint8Array (JPEG/PNG), x, y, w, h (0…1, y von oben), alt? }] →
       word/media, Beziehung im Dokument und <w:drawing> als eingebettetes Bild an der Stelle im Textfluss, an der es auf der Seite steht.
       Andere Bildformate werden übergangen (Word kann sie nicht sicher anzeigen). */
    const media = [];
    const imgType = d => d?.[0] === 0xFF && d[1] === 0xD8 ? 'jpeg' : d?.[0] === 0x89 && d[1] === 0x50 && d[2] === 0x4E && d[3] === 0x47 ? 'png' : null;
    const drawing = (im, g) => {
      const type = imgType(im.data); if (!type || !(im.w > 0) || !(im.h > 0)) return '';
      const [W, H] = g.size, n = media.length + 1, rid = `rIdImg${n}`, EMU = 12700;
      // Größe wie im Original, höchstens Satzspiegelbreite (äußerster Text, sonst Seite abzüglich üblicher Ränder)
      const maxW = (g.L != null && g.Rr - g.L > 0.3 ? g.Rr - g.L : 1 - 2 * 70 / W) * W;
      let wPt = im.w * W, hPt = im.h * H; if (wPt > maxW) { hPt *= maxW / wPt; wPt = maxW; }
      const cx = Math.max(EMU, Math.round(wPt * EMU)), cy = Math.max(EMU, Math.round(hPt * EMU));
      media.push({ name: `image${n}.${type}`, data: im.data, type, rid });
      // mittig, wenn links und rechts auf der Seite fast gleich viel Platz ist; sonst Einzug ab dem linken Textrand
      const L = g.L ?? 70 / W, gapL = im.x - L, center = Math.abs(im.x - (1 - im.x - im.w)) < 0.05 && im.x > 0.1;
      const ind = !center && gapL > 0.02 ? Math.round(gapL * W * 20) : 0, alt = xml(im.alt || `Bild ${n}`);
      const pPr = ind ? `<w:ind w:left="${ind}"/>` : center ? '<w:jc w:val="center"/>' : '';
      return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Bild ${n}" descr="${alt}"/>` +
        '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        `<pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.${type}" descr="${alt}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    };
    // Oberkante eines Blocks (0…1) aus seinen Wörtern; ohne Wörter: unbekannt
    const topOf = b => { const ws = b.ws || (b.cws ? b.cws.flat(2) : []); return ws.length ? Math.min(...ws.map(w => w.y)) : null; };
    const rich = pg => {
      const ws = pg.blocks.flatMap(b => b.ws || (b.cws ? b.cws.flat(2) : []));
      const g = { ...pg, src: pg, size: pg.size || [595.3, 841.9], L: ws.length ? Math.min(...ws.map(w => w.x)) : null, Rr: ws.length ? Math.max(...ws.map(w => w.x + w.w)) : null };
      const imgs = (pg.images || []).filter(im => im && im.data).slice().sort((a, b) => a.y - b.y || a.x - b.x);
      let out = '';
      for (const b of pg.blocks) {
        const top = topOf(b);
        while (imgs.length && top != null && imgs[0].y <= top) out += drawing(imgs.shift(), g);   // Bild steht über diesem Block
        out += b.type === 'table' ? table(b.rows, b.widths, b.cws, g)
          : !b.ws ? plain([b])
          : b.type === 'h' ? richPara(b, g, b.level === 1 ? 'berschrift1' : 'berschrift2')
          : b.type === 'li' ? richPara(b, g, 'Listenabsatz') : richPara(b, g);
      }
      return out + imgs.map(im => drawing(im, g)).join('');   // Bilder unter dem letzten Text
    };
    const page = t => Array.isArray(t) ? plain(t)
      : t && typeof t === 'object' && t.blocks ? (R ? rich(t) : plain(t.blocks))
      : String(t || '').replace(/\r/g, '').split('\n').map(l => para(l)).join('');
    /* Seitenformat und Ränder je Seite (K28, app-v412): vorher galt das Format der ersten Seite für alles – ein A4-Brief mit einer
       Anlage im Querformat oder in A3 wurde in Word ganz A4 hoch. Wechselt das Format, beginnt ein neuer Abschnitt (Abschnittswechsel
       „Nächste Seite“) mit eigener Größe, Ausrichtung und Rändern aus dem äußersten Text dieser Seite; Ränder 0,5–3,5 cm.
       Seiten ohne Formatierung übernehmen das Format der Seite davor (sonst A4 mit üblichen Rändern). */
    const tw = v => Math.round(v * 20), cl = v => Math.min(1984, Math.max(283, v));
    const DEF = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/>';
    const sectOf = pg => {
      if (!(pg && pg.blocks && pg.size && R)) return null;
      const [W, H] = pg.size, ws = pg.blocks.flatMap(b => b.ws || (b.cws ? b.cws.flat(2) : []));
      const m = ws.length ? { l: cl(tw(Math.min(...ws.map(w => w.x)) * W)), r: cl(tw((1 - Math.max(...ws.map(w => w.x + w.w))) * W)), t: cl(tw(Math.min(...ws.map(w => w.y)) * H)), b: cl(tw((1 - Math.max(...ws.map(w => w.y + w.h))) * H)) } : { l: 1418, r: 1134, t: 1134, b: 1134 };
      return { key: `${tw(W)}x${tw(H)}`, xml: `<w:pgSz w:w="${tw(W)}" w:h="${tw(H)}"${W > H ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${m.t}" w:right="${m.r}" w:bottom="${m.b}" w:left="${m.l}" w:header="709" w:footer="709" w:gutter="0"/>` };
    };
    let cur = sectOf(pages.find(p => sectOf(p))) || { key: 'A4', xml: DEF }, body = '';
    pages.forEach((t, i) => {
      const s = sectOf(t) || cur;
      if (i) body += s.key !== cur.key ? `<w:p><w:pPr><w:sectPr>${cur.xml}</w:sectPr></w:pPr></w:p>` : '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (s.key !== cur.key || !i) cur = s;
      body += page(t);
    });
    const sect = cur.xml;
    const sty = (id, name, extra) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:qFormat/>${extra}</w:style>`;
    const border = k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`;
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${base.font}" w:hAnsi="${base.font}" w:eastAsia="${base.font}" w:cs="${base.font}"/><w:sz w:val="${base.sz}"/><w:szCs w:val="${base.sz}"/><w:lang w:val="${xml(lang)}"/></w:rPr></w:rPrDefault>` +
      '<w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Standard"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      sty('berschrift1', 'heading 1', '<w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr>') +
      sty('berschrift2', 'heading 2', '<w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>') +
      sty('Listenabsatz', 'List Paragraph', '<w:pPr><w:spacing w:after="60"/><w:ind w:left="357" w:hanging="357"/></w:pPr>') +
      `<w:style w:type="table" w:styleId="Tabellengitter"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders>` +
      '<w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
    const files = {
      '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        [...new Set(media.map(m => m.type))].map(t => `<Default Extension="${t}" ContentType="image/${t}"/>`).join('') +   // Bilder (app-v388)
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>',
      'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
        'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        `<dc:title>${xml(title)}</dc:title><dc:creator>${xml(author)}</dc:creator><dc:language>${xml(lang)}</dc:language>` +
        `<dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created></cp:coreProperties>`,
      'word/document.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"' +
        (media.length ? ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"' : '') + '>' +
        `<w:body>${body}<w:sectPr>${sect}</w:sectPr></w:body></w:document>`,
      'word/styles.xml': styles,
      'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        media.map(m => `<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('') + '</Relationships>',
    };
    return zip([...Object.entries(files).map(([name, s]) => ({ name, data: enc.encode(s) })), ...media.map(m => ({ name: 'word/media/' + m.name, data: m.data }))], date);
  }

  /* Wortweiser Vergleich zweier Texte (Myers-Diff). Ergebnis: [{op:'='|'+'|'-', t:'…'}], Leerraum bleibt beim Wort. */
  /* Visueller Vergleich (wie „Dateien vergleichen“ in Acrobat Pro): zwei gleich große RGBA-Bilder → Überlagerung.
     Unverändertes blass grau, nur in der zweiten Fassung (neu) grün, nur in der ersten (entfernt) rot.
     Kleine Helligkeitsunterschiede (Kantenglättung, JPEG) unter thr zählen nicht; einzelne Pixel ohne geänderten Nachbarn ebenso. */
  function pixelDiff(a, b, w, h, thr = 60, cs = 24) {
    const n = w * h, d = new Int8Array(n), out = new Uint8ClampedArray(n * 4);
    const lum = (p, o) => p[o] * 0.299 + p[o + 1] * 0.587 + p[o + 2] * 0.114;
    for (let i = 0; i < n; i++) { const la = lum(a, i * 4), lb = lum(b, i * 4); d[i] = lb < la - thr ? 1 : la < lb - thr ? -1 : 0; }
    let changed = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    const gw = Math.ceil(w / cs), gh = Math.ceil(h / cs), cell = new Uint8Array(gw * gh);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4;
      let v = d[i];
      if (v && !((x > 0 && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y > 0 && d[i - w]) || (y < h - 1 && d[i + w]))) v = 0;
      if (v > 0) { out[o] = 0; out[o + 1] = 150; out[o + 2] = 60; }
      else if (v < 0) { out[o] = 215; out[o + 1] = 30; out[o + 2] = 30; }
      else { const g = 255 - (255 - Math.min(lum(a, o), lum(b, o))) * 0.28; out[o] = out[o + 1] = out[o + 2] = g; }
      out[o + 3] = 255;
      if (v) { changed++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; cell[Math.floor(y / cs) * gw + Math.floor(x / cs)] = 1; }
    }
    // Geänderte Stellen zu Bereichen zusammenfassen (Raster cs × cs, benachbarte Zellen gehören zusammen) – je Bereich ein Rahmen
    const regions = [];
    for (let s = 0; s < cell.length; s++) {
      if (cell[s] !== 1) continue;
      const st = [s]; cell[s] = 2; let cx0 = gw, cy0 = gh, cx1 = -1, cy1 = -1;
      while (st.length) {
        const c = st.pop(), cx = c % gw, cy = (c - cx) / gw;
        cx0 = Math.min(cx0, cx); cx1 = Math.max(cx1, cx); cy0 = Math.min(cy0, cy); cy1 = Math.max(cy1, cy);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy, k = ny * gw + nx;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && cell[k] === 1) { cell[k] = 2; st.push(k); }
        }
      }
      const rx = cx0 * cs, ry = cy0 * cs; regions.push({ x: rx, y: ry, w: Math.min(w, (cx1 + 1) * cs) - rx, h: Math.min(h, (cy1 + 1) * cs) - ry });
    }
    return { data: out, changed, share: changed / n, regions, box: x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  }
  function diffWords(a, b, maxD = 4000) {
    const tok = s => String(s || '').match(/\s*\S+/g) || [];
    const A = tok(a), B = tok(b), key = t => t.trim();
    // Gemeinsamen Anfang/Ende abschneiden (schnell bei kleinen Änderungen in langen Texten)
    let pre = 0; while (pre < A.length && pre < B.length && key(A[pre]) === key(B[pre])) pre++;
    let suf = 0; while (suf < A.length - pre && suf < B.length - pre && key(A[A.length - 1 - suf]) === key(B[B.length - 1 - suf])) suf++;
    const a2 = A.slice(pre, A.length - suf), b2 = B.slice(pre, B.length - suf), N = a2.length, M = b2.length;
    const out = A.slice(0, pre).map(t => ({ op: '=', t }));
    const mid = [];
    const off = N + M + 1, V = new Int32Array(2 * off + 1), trace = [];
    let found = N === 0 && M === 0;
    for (let d = 0; d <= Math.min(N + M, maxD) && !found; d++) {
      trace.push(V.slice());
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && V[off + k - 1] < V[off + k + 1]) ? V[off + k + 1] : V[off + k - 1] + 1;
        let y = x - k;
        while (x < N && y < M && key(a2[x]) === key(b2[y])) { x++; y++; }
        V[off + k] = x;
        if (x >= N && y >= M) { found = true; break; }
      }
    }
    if (!found) { a2.forEach(t => mid.push({ op: '-', t })); b2.forEach(t => mid.push({ op: '+', t })); }
    else {
      let x = N, y = M;
      for (let d = trace.length - 1; d >= 0 && (x > 0 || y > 0); d--) {
        const v = trace[d], k = x - y;
        const prevK = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? k + 1 : k - 1;
        const px = d === 0 ? 0 : v[off + prevK], py = px - prevK;
        while (x > px && y > py) { mid.push({ op: '=', t: b2[--y] }); x--; }
        if (d > 0) { if (x === px) mid.push({ op: '+', t: b2[--y] }); else mid.push({ op: '-', t: a2[--x] }); }
      }
      mid.reverse();
    }
    out.push(...mid, ...B.slice(B.length - suf).map(t => ({ op: '=', t })));
    // Gleichartige Nachbarn zusammenfassen
    const merged = [];
    for (const s of out) { const l = merged[merged.length - 1]; if (l && l.op === s.op) l.t += s.t; else merged.push({ ...s }); }
    return merged;
  }

  /* Platzhalter in Kopf-/Fußzeilen: {seite} {seiten} {datum} {datei} {bates} */
  function fillStamp(tpl, v) {
    return String(tpl || '').replace(/\{(seite|seiten|datum|uhrzeit|datei|bates|name)\}/gi, (_, k) => String(v[k.toLowerCase()] ?? ''));   // uhrzeit, name: app-v388
  }
  /* Bates-Nummer: Präfix + fortlaufende Nummer mit festen Stellen, z. B. "MG-000042" */
  const bates = (prefix, n, digits = 6) => String(prefix || '') + String(n).padStart(digits, '0');

  /* Tabellen aus Wortpositionen: Wörter → Zeilen (gleiche Höhe) → Zellen (große Lücken) → Spalten (gemeinsame linke Kanten).
     words: [{ t, x, y, w, h }] normiert 0..1. Ergebnis: Zeilen mit Zellen (Text) in gemeinsamen Spalten. */
  function tableRows(words) { return tableGrid(words).rows; }
  // Wie tableRows, dazu die Spalten mit ihrer Lage (linke Kanten min/max, 0…1) – Grundlage für mergeTables (app-v388)
  function tableGrid(words) {
    const ws = words.filter(w => w.t && w.t.trim()).slice().sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2) || a.x - b.x);
    const rows = [];
    for (const w of ws) {
      const r = rows[rows.length - 1];
      if (r && Math.abs((w.y + w.h / 2) - r.cy) < Math.max(w.h, r.h) * 0.55) { r.words.push(w); r.cy = (r.cy * (r.words.length - 1) + w.y + w.h / 2) / r.words.length; r.h = Math.max(r.h, w.h); }
      else rows.push({ cy: w.y + w.h / 2, h: w.h, words: [w] });
    }
    // Zellen: Lücke größer als ~1,1 Zeichenhöhen trennt Zellen
    const cellsOf = r => {
      const s = r.words.sort((a, b) => a.x - b.x), cells = [];
      for (const w of s) { const c = cells[cells.length - 1]; if (c && w.x - (c.x + c.w) < r.h * 1.1) { c.t += ' ' + w.t; c.w = w.x + w.w - c.x; } else cells.push({ t: w.t, x: w.x, w: w.w }); }
      return cells;
    };
    const lines = rows.map(cellsOf);
    // Spalten: linke Kanten (und für Beträge rechte Kanten) sammeln und zusammenfassen
    const edges = [];
    for (const l of lines) for (const c of l) edges.push(c.x);
    edges.sort((a, b) => a - b);
    const cols = [];
    for (const x of edges) { const c = cols[cols.length - 1]; if (c && x - c.max < 0.012) { c.max = x; c.n++; } else cols.push({ min: x, max: x, n: 1 }); }
    const col = x => { let best = 0, d = Infinity; cols.forEach((c, i) => { const dd = x < c.min ? c.min - x : x > c.max ? x - c.max : 0; if (dd < d) { d = dd; best = i; } }); return best; };
    const out = lines.map(l => { const r = []; for (const c of l) { const i = col(c.x); r[i] = r[i] ? r[i] + ' ' + c.t : c.t; } return Array.from({ length: Math.max(r.length, 0) }, (_, i) => r[i] || ''); });
    return { rows: out, cols: cols.map(c => ({ min: c.min, max: c.max })) };
  }
  /* Tabellen über mehrere Seiten zusammenführen (app-v388, E23). grids: je Seite das Ergebnis von tableGrid.
     Tabelle einer Seite = längster Block aufeinanderfolgender Zeilen mit mindestens zwei gefüllten Zellen (mind. 2 Zeilen).
     Sie wird mit der Tabelle der nächsten Seite verbunden, wenn sie nahe am Seitenende endet, die nächste nahe am Seitenanfang
     beginnt (höchstens edge Zeilen Kopf-/Fußzeile dazwischen) und beide gleich viele Spalten an gleicher Stelle haben (± tol).
     Eine wiederholte Kopfzeile erscheint nur einmal. Ergebnis: nur Tabellen über mindestens zwei Seiten:
     [{ pages: [Seitenindex 0-basiert], rows }] – Zeilen auf die Spalten der Tabelle verdichtet. */
  function mergeTables(grids, { tol = 0.03, edge = 4 } = {}) {
    const norm = r => r.map(c => String(c || '').replace(/\s+/g, ' ').trim().toLowerCase()).join('\u0001');
    const tabs = grids.map(g => {
      const rows = g?.rows || [], filled = r => r.filter(c => String(c || '').trim()).length;
      let best = null;
      for (let i = 0; i < rows.length;) {
        if (filled(rows[i]) < 2) { i++; continue; }
        let j = i; while (j + 1 < rows.length && filled(rows[j + 1]) >= 2) j++;
        if (j > i && (!best || j - i > best.end - best.start)) best = { start: i, end: j };
        i = j + 1;
      }
      if (!best) return null;
      const body = rows.slice(best.start, best.end + 1);
      const used = [...new Set(body.flatMap(r => r.map((c, k) => String(c || '').trim() ? k : -1)).filter(k => k >= 0))].sort((a, b) => a - b);
      return { ...best, n: rows.length, xs: used.map(k => g.cols?.[k] ? (g.cols[k].min + g.cols[k].max) / 2 : null), rows: body.map(r => used.map(k => r[k] || '')) };
    });
    const fits = (a, b) => a && b && a.end >= a.n - 1 - edge && b.start <= edge && a.xs.length === b.xs.length
      && a.xs.every((x, k) => x != null && b.xs[k] != null && Math.abs(x - b.xs[k]) <= tol);
    const out = [];
    for (let i = 0; i < tabs.length; i++) {
      if (!tabs[i]) continue;
      const chain = { pages: [i], rows: tabs[i].rows.slice() }, head = norm(tabs[i].rows[0]);
      let j = i;
      while (j + 1 < tabs.length && fits(tabs[j], tabs[j + 1])) {
        j++; const r = tabs[j].rows;
        chain.pages.push(j); chain.rows.push(...(norm(r[0]) === head ? r.slice(1) : r));   // wiederholte Kopfzeile weglassen
      }
      if (chain.pages.length > 1) out.push(chain);
      i = j;
    }
    return out;
  }
  /* Excel-Blätter aus den Wörtern aller Seiten (app-v388): je Seite ein Blatt „Seite n“ wie bisher; mit merge (Standard) davor je
     seitenübergreifender Tabelle ein Blatt „Tabelle k (Seiten a–b)“ mit allen Zeilen am Stück. pagesWords: [[{ t, x, y, w, h }]] */
  function tableSheets(pagesWords, { merge = true } = {}) {
    const grids = pagesWords.map(w => tableGrid(w || []));
    const pagesSheets = grids.map((g, i) => ({ name: `Seite ${i + 1}`, rows: g.rows }));
    if (!merge) return pagesSheets;
    const tabs = mergeTables(grids).map((t, k) => ({ name: `Tabelle ${k + 1} (Seiten ${t.pages[0] + 1}–${t.pages[t.pages.length - 1] + 1})`, rows: t.rows, pages: t.pages }));
    return [...tabs, ...pagesSheets];
  }
  /* CSV für Excel (app-v388, E23): Semikolon, CRLF, UTF-8 mit BOM (Umlaute richtig in Excel). Zellen mit ; " oder Zeilenumbruch in
     Anführungszeichen; Zellen, die Excel als Formel lesen würde (=, @, +/- ohne Zahl), mit vorangestelltem ' entschärft. */
  function csv(rows, { sep = ';', bom = true } = {}) {
    const cell = v => {
      let s = v == null ? '' : String(v);
      if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s.,()/-]*$/.test(s))) s = "'" + s;
      return s.includes(sep) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return (bom ? '﻿' : '') + (rows || []).map(r => (r || []).map(cell).join(sep)).join('\r\n') + '\r\n';
  }
  /* Lage der Bilder einer PDF-Seite aus der pdf.js-Befehlsliste (app-v388, E25) – ohne DOM, damit testbar.
     ops = await page.getOperatorList(), OPS = pdfjsLib.OPS, vp = page.getViewport(…) (transform, width, height).
     Ergebnis: [{ x, y, w, h }] 0…1 (y von oben), ohne Winzlinge (< minSide der Seitenbreite/-höhe) und ohne ganzseitige
     Bilder (Scan-Hintergrund, Anteil ≥ maxShare), Doppelte zusammengefasst. Ausschneiden aus dem gerenderten Seitenbild macht der Aufrufer. */
  function imageBoxes(ops, OPS, vp, { minSide = 0.04, maxShare = 0.85 } = {}) {
    const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    let ctm = [1, 0, 0, 1, 0, 0]; const stack = [], out = [];
    const paint = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintJpegXObject, OPS.paintImageXObjectRepeat].filter(v => v != null));
    const fn = ops?.fnArray || [], args = ops?.argsArray || [];
    for (let i = 0; i < fn.length; i++) {
      const f = fn[i], a = args[i];
      if (f === OPS.save) stack.push(ctm);
      else if (f === OPS.restore) ctm = stack.pop() || ctm;
      else if (f === OPS.transform && a) ctm = mul(ctm, a);
      else if (f === OPS.paintFormXObjectBegin) { stack.push(ctm); if (Array.isArray(a?.[0]) && a[0].length === 6) ctm = mul(ctm, a[0]); }
      else if (f === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
      else if (paint.has(f)) {
        const m = mul(vp.transform, ctm), pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]);
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        const x0 = Math.max(0, Math.min(...xs) / vp.width), x1 = Math.min(1, Math.max(...xs) / vp.width), y0 = Math.max(0, Math.min(...ys) / vp.height), y1 = Math.min(1, Math.max(...ys) / vp.height);
        const b = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
        if (b.w < minSide || b.h < minSide || b.w * b.h >= maxShare) continue;
        if (!out.some(o => Math.abs(o.x - b.x) < 0.005 && Math.abs(o.y - b.y) < 0.005 && Math.abs(o.w - b.w) < 0.005 && Math.abs(o.h - b.h) < 0.005)) out.push(b);
      }
    }
    return out.sort((a, b) => a.y - b.y || a.x - b.x);
  }
  // Deutsche Zahl/Beträge als Zahl: „1.501,34“, „-12,5“, „1.520,24 EUR“ → 1501.34 (Datumsangaben, Nummern bleiben Text)
  // Erweitert (K35/K36, app-v402): Minus auch als „−“ oder nachgestellt („12,50-“), Schweizer „1'234.50“, englisch „1,234.56“
  // (nur mit Tausender- UND Dezimaltrennzeichen, „12.5“ bleibt Text – könnte ein Datum sein), ganze Zahlen ohne führende Null, Prozent.
  // numCell liefert Wert und Excel-Stil: 1 = #,##0.00 (Beträge), 2 = 0 (ganze Zahlen), 3 = 0.00 % (Prozent als Anteil)
  function numCell(raw) {
    let t = String(raw).trim().replace(/\u2212/g, '-'), neg = false;
    if (/^\d.*\d-$/.test(t)) { neg = true; t = t.slice(0, -1); }
    const pct = /\s?%$/.test(t); t = t.replace(/\s?(?:EUR|€|CHF|%)$/, '').replace(/^(?:EUR|€|CHF)\s?/, '');
    if (t.startsWith('-')) { neg = !neg; t = t.slice(1); }
    let v = null, int = false, m;
    if ((m = t.match(/^(\d{1,3}(?:\.\d{3})+|\d+),(\d{1,2})$/))) v = +(m[1].replace(/\./g, '') + '.' + m[2]);
    else if ((m = t.match(/^\d{1,3}(?:\.\d{3})+$/))) v = +t.replace(/\./g, '');
    else if ((m = t.match(/^(\d{1,3}(?:['’]\d{3})+|\d+)\.(\d{2})$/)) && /['’]/.test(t)) v = +(m[1].replace(/['’]/g, '') + '.' + m[2]);
    else if ((m = t.match(/^(\d{1,3}(?:,\d{3})+)\.(\d{1,2})$/))) v = +(m[1].replace(/,/g, '') + '.' + m[2]);
    else if (/^(?:0|[1-9]\d{0,11})$/.test(t)) { v = +t; int = true; }
    if (v == null || !isFinite(v)) return null;
    if (neg) v = -v;
    if (pct) return { n: +(v / 100).toFixed(10), s: 3 };
    return { n: v, s: int ? 2 : 1 };
  }
  const deNumber = s => { const c = numCell(s); return c && c.s !== 3 ? c.n : c ? c.n * 100 : null; };
  /* Minimale Excel-Datei (.xlsx): sheets = [{ name, rows: [[text|zahl, …]] }] – Beträge als Zahlen mit 2 Nachkommastellen */
  function xlsx(sheets) {
    const enc = s => new TextEncoder().encode(s), esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
    const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    const sheetXml = rows => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>` +
      rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => {
        if (v === '' || v == null) return '';
        const ref = colName(ci) + (ri + 1), c = typeof v === 'number' ? { n: v, s: Number.isInteger(v) ? 2 : 1 } : numCell(v);
        return c ? `<c r="${ref}" s="${c.s}"><v>${c.n}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
      }).join('') + '</row>').join('') + '</sheetData></worksheet>';
    const names = sheets.map((s, i) => (String(s.name || 'Seite ' + (i + 1)).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)) || 'Seite ' + (i + 1));
    const files = [
      { name: '[Content_Types].xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`) },
      { name: '_rels/.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
      { name: 'xl/workbook.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`) },
      { name: 'xl/_rels/workbook.xml.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
      { name: 'xl/styles.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf numFmtId="4" xfId="0" applyNumberFormat="1"/><xf numFmtId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="10" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`) },
      ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc(sheetXml(s.rows)) })),
    ];
    return zip(files);
  }
  // Gliederung aus Wortpositionen (pdf.js-Text oder Texterkennung): Überschriften (Schriftgröße/fett), Aufzählungen,
  // Absätze (Zeilenabstand, Silbentrennung) und Tabellen (mehrere Zeilen mit gleich vielen Spalten). Grundlage für Markdown und HTML.
  // pages: [[{ t, x, y, w, h, f?: { bold } }]] mit Koordinaten 0…1 (y von oben)
  // Wörter verbinden – zwischen chinesischen/japanischen Zeichen ohne Leerzeichen
  const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
  const cat = (a, b) => CJK.test(a.slice(-1)) && CJK.test(b[0]) ? a + b : a + ' ' + b;
  function docBlocks(pages) {
    const all = pages.flat().filter(w => w && w.t && w.t.trim());
    const hs = all.map(w => w.h).sort((a, b) => a - b), body = hs.length ? hs[Math.floor(hs.length / 2)] : 0.012;
    const blocks = [];
    pages.forEach((words, pi) => {
      if (pi > 0) blocks.push({ type: 'page', n: pi + 1 });
      const ws = (words || []).filter(w => w && w.t && w.t.trim()).slice().sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2) || a.x - b.x);
      const rows = [];
      for (const w of ws) {
        const r = rows[rows.length - 1];
        if (r && Math.abs((w.y + w.h / 2) - r.cy) < Math.max(w.h, r.h) * 0.55) { r.words.push(w); r.h = Math.max(r.h, w.h); }
        else rows.push({ cy: w.y + w.h / 2, h: w.h, words: [w] });
      }
      const lines = rows.map(r => {
        const s = r.words.sort((a, b) => a.x - b.x), cells = [];
        for (const w of s) { const c = cells[cells.length - 1]; if (c && w.x - (c.x + c.w) < Math.max(r.h * 1.6, 0.02)) { c.t = cat(c.t, w.t); c.w = w.x + w.w - c.x; } else cells.push({ t: w.t, x: w.x, w: w.w }); }
        const hMed = r.words.map(w => w.h).sort((a, b) => a - b)[Math.floor(r.words.length / 2)];
        return { cells, text: cells.map(c => c.t).reduce((a, t) => a ? cat(a, t) : t, '').replace(/\s+/g, ' ').trim(), y: r.cy - r.h / 2, h: hMed, bottom: r.cy + r.h / 2, x: s[0].x,
          bold: r.words.every(w => w.f?.bold) };
      });
      let i = 0;
      while (i < lines.length) {
        // Tabelle: mindestens 2 aufeinanderfolgende Zeilen mit je ≥ 2 Spalten, ähnlich vielen Spalten
        let j = i;
        while (j < lines.length && lines[j].cells.length >= 2 && Math.abs(lines[j].cells.length - lines[i].cells.length) <= 1) j++;
        if (j - i >= 3 || (j - i >= 2 && lines[i].cells.length >= 3)) {
          const n = Math.max(...lines.slice(i, j).map(l => l.cells.length));
          const edges = lines[i].cells.length === n ? lines[i].cells.map(c => c.x) : lines.slice(i, j).find(l => l.cells.length === n).cells.map(c => c.x);
          const col = x => { let b = 0, d = Infinity; edges.forEach((e, k) => { const dd = Math.abs(e - x); if (dd < d) { d = dd; b = k; } }); return b; };
          const rowsT = lines.slice(i, j).map(l => { const r = Array(n).fill(''); for (const c of l.cells) { const k = col(c.x); r[k] = r[k] ? r[k] + ' ' + c.t : c.t; } return r; });
          blocks.push({ type: 'table', rows: rowsT }); i = j; continue;
        }
        const l = lines[i], t = l.text;
        const ratio = l.h / body;
        if (t.length <= 120 && !/[.,;:]$/.test(t) && (ratio >= 1.3 || (l.bold && t.length <= 80 && !lines.slice(i + 1, i + 2).every(n => n.bold)))) {
          blocks.push({ type: 'h', level: ratio >= 1.8 ? 1 : ratio >= 1.3 ? 2 : 3, text: t }); i++; continue;
        }
        const li = t.match(/^(?:[•●▪◦‣\-–*]|(\d{1,3})[.)])\s+(.+)$/);
        if (li) { blocks.push({ type: 'li', ordered: !!li[1], n: li[1] ? +li[1] : 0, text: li[2] }); i++; continue; }
        // Absatz: Folgezeilen mit normalem Zeilenabstand, keine Überschrift/Aufzählung/Tabelle
        let text = t, k = i + 1;
        while (k < lines.length) {
          const prev = lines[k - 1], nx = lines[k];
          if (nx.cells.length >= 2 || nx.y - prev.bottom > Math.max(prev.h, nx.h) * 0.9 || /^(?:[•●▪◦‣\-–*]|\d{1,3}[.)])\s/.test(nx.text) || nx.h / body >= 1.3) break;
          text = /\p{L}[-\u00AD\u2010]$/u.test(text) && /^\p{Ll}/u.test(nx.text) ? text.slice(0, -1) + nx.text : text + ' ' + nx.text;
          k++;
        }
        blocks.push({ type: 'p', text }); i = k;
      }
    });
    return blocks;
  }
  function toMarkdown(blocks, { title = '' } = {}) {
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/([*_`[\]<>])/g, '\\$1');
    const lead = s => s.replace(/^(#|>|\+|-|=|\d+[.)])(?=\s|$)/, '\\$1');
    const out = []; if (title) out.push('# ' + esc(title), '');
    let prevLi = false;
    for (const b of blocks) {
      if (b.type !== 'li' && prevLi) out.push('');
      if (b.type === 'page') out.push(`<!-- Seite ${b.n} -->`, '');
      else if (b.type === 'h') out.push('#'.repeat(Math.min(6, b.level + (title ? 1 : 0))) + ' ' + esc(b.text), '');
      else if (b.type === 'li') out.push((b.ordered ? b.n + '. ' : '- ') + esc(b.text));
      else if (b.type === 'p') out.push(lead(esc(b.text)), '');
      else if (b.type === 'table') {
        const cell = s => esc(s).replace(/\|/g, '\\|');
        out.push('| ' + b.rows[0].map(cell).join(' | ') + ' |', '|' + b.rows[0].map(() => ' --- ').join('|') + '|');
        for (const r of b.rows.slice(1)) out.push('| ' + r.map(cell).join(' | ') + ' |');
        out.push('');
      }
      prevLi = b.type === 'li';
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function toHtml(blocks, { title = '', lang = 'de' } = {}) {
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const own = blocks[0]?.type === 'h', out = [], off = title && !own ? 1 : 0; let list = null;   // eigene Überschrift des Dokuments geht vor
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
    if (off) out.push(`<h1>${esc(title)}</h1>`);
    for (const b of blocks) {
      if (b.type === 'li') { const t = b.ordered ? 'ol' : 'ul'; if (list !== t) { close(); out.push(`<${t}>`); list = t; } out.push(`<li>${esc(b.text)}</li>`); continue; }
      close();
      if (b.type === 'page') out.push(`<hr aria-label="Seite ${b.n}">`);
      else if (b.type === 'h') { const l = Math.min(6, b.level + off); out.push(`<h${l}>${esc(b.text)}</h${l}>`); }
      else if (b.type === 'p') out.push(`<p>${esc(b.text)}</p>`);
      else if (b.type === 'table') out.push('<table>', '<thead><tr>' + b.rows[0].map(c => `<th scope="col">${esc(c)}</th>`).join('') + '</tr></thead>', '<tbody>', ...b.rows.slice(1).map(r => '<tr>' + r.map(c => `<td>${esc(c)}</td>`).join('') + '</tr>'), '</tbody>', '</table>');
    }
    close();
    return `<!doctype html>\n<html lang="${esc(lang)}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="generator" content="PDFMy (pdfmy.de)">\n<title>${esc(title || 'Dokument')}</title>\n` +
      `<style>body{font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1a1a1a;background:#fff}table{border-collapse:collapse;margin:1rem 0}th,td{border:1px solid #bbb;padding:.3rem .5rem;text-align:left;vertical-align:top}th{background:#f2f2f2}hr{border:0;border-top:1px dashed #bbb;margin:2rem 0}</style>\n</head>\n<body>\n<main>\n${out.join('\n')}\n</main>\n</body>\n</html>\n`;
  }
  // Abwechselnd aus mehreren Listen: 1. aus A, 1. aus B, 2. aus A …; Überhang der längeren Liste am Ende
  function interleave(groups) {
    const out = [], n = Math.max(0, ...groups.map(g => g.length));
    for (let i = 0; i < n; i++) for (const g of groups) if (i < g.length) out.push(g[i]);
    return out;
  }
  const api = { numCell, interleave, crc32, zip, parseRange, formatBytes, docx, diffWords, pixelDiff, fillStamp, bates, tableRows, tableGrid, mergeTables, tableSheets, csv, imageBoxes, deNumber, xlsx, docBlocks, toMarkdown, toHtml };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Tools = api;
})(typeof self !== 'undefined' ? self : this);
