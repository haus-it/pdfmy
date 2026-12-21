// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* E-Mails ablegen: Anhänge (PDF, Bilder, E-Rechnungs-XML) aus gespeicherten E-Mails holen – lokal, ohne Server.
   .eml (MIME, z. B. Outlook im Web, Thunderbird, Apple Mail) und .msg (klassisches Outlook, OLE-Verbunddatei).
   Reine Funktionen auf Uint8Array, auch in Node-Tests nutzbar. */
(function (root) {
  'use strict';
  const latin1 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
  const bytesOf = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
  const decodeText = (bytes, cs) => { try { return new TextDecoder(/^(utf-?8|)$/i.test(cs || '') ? 'utf-8' : cs).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); } };

  /* ---------------- .eml (MIME) ---------------- */
  // =?utf-8?B?...?= / =?iso-8859-1?Q?...?=
  // Kopfzeilen in rohem UTF-8 (RFC 6532, viele Mailprogramme schreiben Umlaute ohne =?utf-8?…?=): als UTF-8 lesen, wenn es gültiges UTF-8 ist (Lücke K43)
  const raw8 = s => { if (!/[\x80-\xff]/.test(s) || /[^\x00-\xff]/.test(s)) return s; try { return new TextDecoder('utf-8', { fatal: true }).decode(bytesOf(s)); } catch { return s; } };
  function decodeWords(s) {
    return raw8(String(s || '')).replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (m, cs, enc, txt) => {
      try {
        const b = enc.toLowerCase() === 'b' ? b64(txt) : bytesOf(txt.replace(/_/g, ' ').replace(/=([0-9a-f]{2})/gi, (x, h) => String.fromCharCode(parseInt(h, 16))));
        return decodeText(b, cs);
      } catch { return m; }
    });
  }
  function b64(s) {
    // Füllzeichen „=“ wurden mit entfernt und die letzte Gruppe abgeschnitten – dabei fehlten am Ende 1–2 Bytes (Umlaute, Dateiende)
    s = String(s).replace(/[^A-Za-z0-9+/]/g, ''); if (s.length % 4 === 1) s = s.slice(0, -1); s += '='.repeat((4 - s.length % 4) % 4);
    if (typeof atob === 'function') return bytesOf(atob(s));
    return new Uint8Array(Buffer.from(s, 'base64'));
  }
  const qp = s => bytesOf(s.replace(/=\r?\n/g, '').replace(/=([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))));
  function headers(block) {
    const h = {};
    for (const line of block.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
      const i = line.indexOf(':'); if (i > 0) { const k = line.slice(0, i).trim().toLowerCase(); if (!(k in h)) h[k] = line.slice(i + 1).trim(); }
    }
    return h;
  }
  // Parameter wie name="…", filename*=utf-8''…, filename*0*=…
  function param(v, name) {
    v = v || '';
    const ext = [...v.matchAll(new RegExp(name + '\\*(\\d+)?\\*?=("([^"]*)"|[^;]*)', 'gi'))];
    if (ext.length) {
      let raw = ext.sort((a, b) => (+a[1] || 0) - (+b[1] || 0)).map(m => (m[3] ?? m[2]).trim()).join('');
      const m = raw.match(/^([^']*)'[^']*'(.*)$/);
      if (m) { try { return decodeText(bytesOf(unescape(m[2])), m[1]); } catch { return m[2]; } }
      return decodeWords(raw);
    }
    const m = v.match(new RegExp('(?:^|;)\\s*' + name + '\\s*=\\s*("([^"]*)"|[^;]+)', 'i'));
    return m ? decodeWords((m[2] ?? m[1]).trim()) : '';
  }
  function parseEml(bytes) {
    const text = latin1(bytes), out = { subject: '', from: '', date: '', body: '', attachments: [], parts: [] };   // parts: alle Einzelteile (MHTML: Seite und Bilder)
    (function part(raw, depth) {
      const sep = raw.search(/\r?\n\r?\n/); if (sep < 0) return;
      const h = headers(raw.slice(0, sep)), body = raw.slice(sep).replace(/^\r?\n\r?\n/, '');
      if (depth === 0) { out.subject = decodeWords(h.subject); out.from = decodeWords(h.from); out.date = h.date || ''; out.to = decodeWords(h.to); out.cc = decodeWords(h.cc); }
      const ct = h['content-type'] || 'text/plain', type = ct.split(';')[0].trim().toLowerCase(), enc = (h['content-transfer-encoding'] || '').toLowerCase();
      if (type.startsWith('multipart/')) {
        const bd = param(ct, 'boundary'); if (!bd || depth > 8) return;
        const pieces = body.split(new RegExp('\\r?\\n?--' + bd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:--)?[ \\t]*\\r?\\n?'));
        for (const p of pieces.slice(1)) if (p.trim()) part(p, depth + 1);
        return;
      }
      const data = enc === 'base64' ? b64(body) : enc === 'quoted-printable' ? qp(body) : bytesOf(body);
      if (type === 'message/rfc822') { const inner = parseEml(data); out.attachments.push(...inner.attachments); return; }   // weitergeleitete E-Mail
      out.parts.push({ type, charset: param(ct, 'charset'), location: (h['content-location'] || '').trim(), cid: (h['content-id'] || '').replace(/[<>\s]/g, ''), data });
      const name = param(h['content-disposition'], 'filename') || param(ct, 'name');
      const disp = (h['content-disposition'] || '').toLowerCase();
      if (name || disp.startsWith('attachment')) out.attachments.push({ name: name || 'Anhang', type, data });
      else if (type === 'text/plain' && !out.body) out.body = decodeText(data, param(ct, 'charset'));
      else if (type === 'text/html' && !out.body) out.body = decodeText(data, param(ct, 'charset')).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
    })(text, 0);
    return out;
  }

  /* ---------------- .msg (OLE/CFB, MS-OXMSG) ---------------- */
  // OLE-Verbunddatei (CFB) – auch für alte Word- und Excel-Dateien (js/office.js doc/xls); notMsg: Fehlertext, wenn es keine ist
  function readCfb(bytes, notMsg = 'keine Outlook-Nachricht (.msg)') {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.length < 512 || dv.getUint32(0, true) !== 0xE011CFD0 || dv.getUint32(4, true) !== 0xE11AB1A1) throw new Error(notMsg);
    const shift = dv.getUint16(30, true), mshift = dv.getUint16(32, true);
    if (![9, 12].includes(shift) || mshift > shift) throw new Error(notMsg);   // Sektorgröße 512 oder 4096 Byte (MS-CFB 2.2)
    const ss = 1 << shift, mss = 1 << mshift;
    const nFat = dv.getUint32(44, true), dirStart = dv.getUint32(48, true), cutoff = dv.getUint32(56, true);
    const miniFatStart = dv.getUint32(60, true), difStart = dv.getUint32(68, true);
    // Schutz vor beschädigten oder präparierten Dateien (Fehlersuche 19.11.2026): keine Kette ist länger als die Datei Sektoren hat,
    // jeder Sektor zählt je Kette nur einmal (Zyklen), Lesen nur innerhalb der Datei
    const SEKTOREN = Math.floor(bytes.length / ss) - 1;
    const off = s => (s + 1) * ss;
    const u32 = o => o + 4 <= bytes.length ? dv.getUint32(o, true) : 0xFFFFFFFE;
    const fatSecs = [], fatMax = Math.min(nFat, SEKTOREN);
    for (let i = 0; i < 109 && fatSecs.length < fatMax; i++) fatSecs.push(u32(76 + i * 4));
    for (let d = difStart, seen = new Set(); d < 0xFFFFFFFA && fatSecs.length < fatMax && !seen.has(d) && d < SEKTOREN; ) {
      seen.add(d);
      for (let i = 0; i < ss / 4 - 1 && fatSecs.length < fatMax; i++) fatSecs.push(u32(off(d) + i * 4));
      d = u32(off(d) + ss - 4);
    }
    const fat = []; for (const s of fatSecs) if (s < SEKTOREN) for (let i = 0; i < ss / 4; i++) fat.push(u32(off(s) + i * 4));
    const chain = (start, table, max = SEKTOREN) => { const c = [], seen = new Set(); for (let s = start; s < 0xFFFFFFFA && s < table.length + 1 && !seen.has(s) && c.length < max; s = table[s]) { seen.add(s); c.push(s); } return c; };
    const readChain = (start, size) => {
      const c = chain(start, fat, size == null ? SEKTOREN : Math.ceil(size / ss)).filter(s => s < SEKTOREN), b = new Uint8Array(c.length * ss);
      c.forEach((s, i) => b.set(bytes.subarray(off(s), off(s) + ss), i * ss)); return size == null ? b : b.subarray(0, size);
    };
    const dirBytes = readChain(dirStart), dirs = [];
    for (let i = 0; i + 128 <= dirBytes.length; i += 128) {
      const e = new DataView(dirBytes.buffer, dirBytes.byteOffset + i, 128), nl = e.getUint16(64, true);
      let name = ''; for (let k = 0; k < Math.max(0, nl / 2 - 1); k++) name += String.fromCharCode(e.getUint16(k * 2, true));
      dirs.push({ name, type: e.getUint8(66), left: e.getUint32(68, true), right: e.getUint32(72, true), child: e.getUint32(76, true), start: e.getUint32(116, true), size: e.getUint32(120, true) });
    }
    const rootE = dirs[0], miniStream = rootE && rootE.start < 0xFFFFFFFA ? readChain(rootE.start, rootE.size) : new Uint8Array(0);
    const miniFat = miniFatStart < 0xFFFFFFFA ? (b => { const t = []; for (let i = 0; i + 4 <= b.length; i += 4) t.push(new DataView(b.buffer, b.byteOffset + i, 4).getUint32(0, true)); return t; })(readChain(miniFatStart)) : [];
    const stream = e => {
      if (e.size < cutoff) { const c = chain(e.start, miniFat, Math.ceil(e.size / mss)), b = new Uint8Array(c.length * mss); c.forEach((s, i) => b.set(miniStream.subarray(s * mss, s * mss + mss), i * mss)); return b.subarray(0, e.size); }
      return readChain(e.start, e.size);
    };
    // jeden Eintrag nur einmal besuchen (sonst exponentiell bei Einträgen, die mehrfach als Kind genannt werden)
    const children = id => { const out = [], seen = new Set(); (function walk(i, g) { if (i >= dirs.length || i === 0xFFFFFFFF || g > 1e4 || seen.has(i)) return; seen.add(i); const d = dirs[i]; walk(d.left, g + 1); out.push(d); walk(d.right, g + 1); })(dirs[id]?.child ?? 0xFFFFFFFF, 0); return out; };
    return { dirs, stream, children };
  }
  // Sendezeitpunkt PR_CLIENT_SUBMIT_TIME (0x0039, PT_SYSTIME) aus __properties_version1.0: 8-Byte-FILETIME im Eintrag der Eigenschaft
  function msgTime(c) {
    try {
      const d = c.children(0).find(x => /^__properties_version1\.0$/i.test(x.name)); if (!d) return '';
      const b = c.stream(d), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
      for (let o = 32; o + 16 <= b.length; o += 16) {
        const tag = v.getUint32(o, true); if (tag !== 0x00390040 && tag !== 0x0E060040) continue;
        const ft = v.getUint32(o + 8, true) + v.getUint32(o + 12, true) * 4294967296, ms = ft / 1e4 - 11644473600000;
        if (ms > 0) return new Date(ms).toUTCString();
      }
    } catch { /* kein Datum */ }
    return '';
  }
  function parseMsg(bytes) {
    const c = readCfb(bytes), out = { subject: '', from: '', date: '', body: '', attachments: [] };
    const props = id => { const m = {}; for (const d of c.children(id)) { const k = d.name.match(/^__substg1\.0_([0-9A-F]{4})([0-9A-F]{4})$/i); if (k && d.type === 2) m[k[1].toUpperCase() + k[2].toUpperCase()] = d; } return m; };
    const str = (p, id) => { const u = p[id + '001F'], a = p[id + '001E']; if (u) return new TextDecoder('utf-16le').decode(c.stream(u)).replace(/\0+$/, ''); if (a) return decodeText(c.stream(a), 'windows-1252').replace(/\0+$/, ''); return ''; };
    const top = props(0);
    out.subject = str(top, '0037'); out.from = [str(top, '0C1A'), str(top, '5D01') || str(top, '0C1F')].filter(Boolean).join(' '); out.body = str(top, '1000');
    out.to = str(top, '0E04'); out.cc = str(top, '0E03');   // Anzeige-Empfänger (PR_DISPLAY_TO / PR_DISPLAY_CC), Lücke K44
    // Datum: aus den mitgespeicherten Kopfzeilen (PR_TRANSPORT_MESSAGE_HEADERS), sonst aus dem Sendezeitpunkt im Eigenschaften-Strom
    { const hd = str(top, '007D').match(/^Date:[ \t]*(.+)$/im); if (hd) out.date = hd[1].trim(); else out.date = msgTime(c) || ''; }
    for (const d of c.children(0)) {
      if (d.type !== 1 || !/^__attach_version1\.0_/i.test(d.name)) continue;
      const p = props(c.dirs.indexOf(d)), data = p['37010102'];
      if (data) { out.attachments.push({ name: str(p, '3707') || str(p, '3704') || 'Anhang', type: str(p, '370E'), data: c.stream(data) }); continue; }
      // eingebettete E-Mail (weitergeleitet): Unterordner __substg1.0_3701000D
      const sub = c.children(c.dirs.indexOf(d)).find(x => /^__substg1\.0_3701000D$/i.test(x.name));
      if (sub) for (const a of c.children(c.dirs.indexOf(sub))) {
        if (a.type !== 1 || !/^__attach_version1\.0_/i.test(a.name)) continue;
        const q = props(c.dirs.indexOf(a)); if (q['37010102']) out.attachments.push({ name: str(q, '3707') || str(q, '3704') || 'Anhang', type: str(q, '370E'), data: c.stream(q['37010102']) });
      }
    }
    return out;
  }

  // Für PDFMy relevante Anhänge: PDF, Bilder, E-Rechnungs-XML (keine Signaturen, Logos aus der Signatur < 15 KB)
  // Fax-zu-Mail liefert TIFF, Handys HEIC; Office-Anhänge wandelt die App wie beim Öffnen um (app-v388)
  const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', xml: 'application/xml', tif: 'image/tiff', tiff: 'image/tiff', heic: 'image/heic', heif: 'image/heif' };
  function usable(list) {
    return list.map(a => ({ ...a, ext: (a.name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '' }))
      // auch Präsentationen, RTF, Text, Webseiten, XPS, weitergeleitete E-Mails und ZIP (Lücke K46); kleine Bilder sind meist Logos der Signatur
      .filter(a => /^(pdf|xml|tiff?|heic|heif|docx|docm|xlsx|xlsm|odt|ods|doc|xls|epub|pptx|ppsx|potx|odp|ppt|pps|rtf|txt|md|csv|html?|mht|mhtml|xps|oxps|psd|eml|msg|zip)$/.test(a.ext) || (/^(jpe?g|png|webp)$/.test(a.ext) && a.data.length > 15000))
      .map(a => ({ name: a.name, type: MIME[a.ext] || a.type, data: a.data }));
  }
  function parseMail(bytes, name = '') {
    const isMsg = bytes[0] === 0xD0 && bytes[1] === 0xCF;
    const m = isMsg ? parseMsg(bytes) : parseEml(bytes);
    return { ...m, kind: isMsg ? 'msg' : 'eml', files: usable(m.attachments) };
  }
  /* MHTML (.mht/.mhtml, „Webseite als einzelne Datei“ aus Edge/Chrome/Word): HTML-Hauptteil und Bilder nach Adresse.
     Nur Teile aus der Datei selbst – nichts wird nachgeladen. */
  function parseMhtml(bytes) {
    const m = parseEml(bytes), page = m.parts.find(p => p.type === 'text/html');
    if (!page) throw new Error('Keine MHTML-Datei (kein HTML-Teil gefunden).');
    const images = new Map();
    for (const p of m.parts) if (p.type.startsWith('image/')) { if (p.location) images.set(p.location, p.data); if (p.cid) images.set('cid:' + p.cid, p.data); }
    return { html: decodeText(page.data, page.charset), images, title: m.subject };
  }
  const api = { parseEml, parseMsg, parseMail, parseMhtml, readCfb, decodeWords };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Email = api;
})(typeof self !== 'undefined' ? self : this);
