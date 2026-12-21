// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Scan-Ergänzungen (app-v383), alles auf dem Gerät:
   – mehrere Belege, Karten oder Fotos auf einem Scan in einzelne Seiten trennen
   – Ausweiskopie: Vorder- und Rückseite auf einem A4-Blatt in Originalgröße (ID-1, 85,6 × 54 mm)
   – Buch: Doppelseite am Bundsteg in zwei Seiten teilen (Kamera-Modus „Buch“)
   – Visitenkarte als Kontakt (.vcf) speichern – aus der Texterkennung, ohne Upload
   Oben die reine Logik (auch in Node-Tests), unten die Anbindung im Browser. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Mehrere Vorlagen auf einem Scan (Kassenbons, Karten, Fotos auf dem Glas, Deckel zu): Alles, was sich vom Hintergrund abhebt
     (Schrift, Ränder, Schatten an den Papierkanten), wird zu Gruppen zusammengefasst; Gruppen mit sichtbarem Abstand sind eigene Belege.
     d: RGBA, W×H. → [{ x0, y0, x1, y1 }] als Anteile, in Lesereihenfolge; leer, wenn weniger als zwei Belege gefunden wurden. */
  function findItems(d, W, H) {
    const lum = i => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    // Hintergrund = Median des äußeren Rands (Scannerdeckel weiß oder grau, Glas schwarz)
    const ring = [];
    for (let x = 0; x < W; x += 3) { ring.push(lum((1 * W + x) * 4), lum(((H - 2) * W + x) * 4)); }
    for (let y = 0; y < H; y += 3) { ring.push(lum((y * W + 1) * 4), lum((y * W + W - 2) * 4)); }
    ring.sort((a, b) => a - b);
    const bg = ring[ring.length >> 1];
    const L = Math.max(W, H), cs = Math.max(2, Math.round(L / 220)), gw = Math.ceil(W / cs), gh = Math.ceil(H / cs), on = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      let hit = 0;
      const y1 = Math.min(H, (gy + 1) * cs), x1 = Math.min(W, (gx + 1) * cs);
      for (let y = gy * cs; y < y1 && hit < 2; y++) for (let x = gx * cs; x < x1; x++) {
        const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
        if (Math.abs(lum(i) - bg) > 26 || Math.max(r, g, b) - Math.min(r, g, b) > 40) { if (++hit >= 2) break; }
      }
      if (hit >= 2) on[gy * gw + gx] = 1;
    }
    // Rand des Scans (Kante des Glases, Deckelschatten) zählt nicht
    for (let gx = 0; gx < gw; gx++) { on[gx] = 0; on[(gh - 1) * gw + gx] = 0; }
    for (let gy = 0; gy < gh; gy++) { on[gy * gw] = 0; on[gy * gw + gw - 1] = 0; }
    // Zeilen und Absätze eines Belegs verbinden: Zellen im Abstand bis r zusammenfassen (≈ 6 mm auf A4)
    const r = Math.max(2, Math.round(gw * gh > 0 ? 0.022 * Math.max(gw, gh) : 2)), lab = new Int32Array(gw * gh).fill(-1), boxes = [];
    for (let s = 0; s < on.length; s++) {
      if (!on[s] || lab[s] >= 0) continue;
      const id = boxes.length, st = [s], bx = { x0: gw, y0: gh, x1: 0, y1: 0, n: 0 }; lab[s] = id;
      while (st.length) {
        const c = st.pop(), cx = c % gw, cy = (c / gw) | 0;
        bx.n++; if (cx < bx.x0) bx.x0 = cx; if (cy < bx.y0) bx.y0 = cy; if (cx > bx.x1) bx.x1 = cx; if (cy > bx.y1) bx.y1 = cy;
        for (let yy = Math.max(0, cy - r); yy <= Math.min(gh - 1, cy + r); yy++) for (let xx = Math.max(0, cx - r); xx <= Math.min(gw - 1, cx + r); xx++) {
          const k = yy * gw + xx; if (on[k] && lab[k] < 0) { lab[k] = id; st.push(k); }
        }
      }
      boxes.push(bx);
    }
    // Staub und einzelne Punkte weglassen; überlappende Kästen (z. B. Logo über dem Bon) zusammenlegen
    let items = boxes.filter(b => b.n >= 6 && (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1) >= gw * gh * 0.004);
    for (let merged = true; merged;) {
      merged = false;
      for (let i = 0; i < items.length && !merged; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.x0 <= b.x1 + 1 && b.x0 <= a.x1 + 1 && a.y0 <= b.y1 + 1 && b.y0 <= a.y1 + 1) {
          items[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: a.n + b.n };
          items.splice(j, 1); merged = true; break;
        }
      }
    }
    if (items.length < 2) return [];
    const m = 0.02;   // Rand um die Schrift: der Papierrand selbst hebt sich vom weißen Deckel oft kaum ab
    const out = items.map(b => ({ x0: clamp(b.x0 * cs / W - m, 0, 1), y0: clamp(b.y0 * cs / H - m, 0, 1), x1: clamp((b.x1 + 1) * cs / W + m, 0, 1), y1: clamp((b.y1 + 1) * cs / H + m, 0, 1) }));
    // Lesereihenfolge: Reihen von oben nach unten (gleiche Reihe, wenn sich die Höhen überlappen), darin von links nach rechts
    out.sort((a, b) => a.y0 - b.y0);
    const rows = [];
    for (const b of out) { const row = rows.find(rw => rw.some(o => b.y0 < o.y1 && o.y0 < b.y1)); if (row) row.push(b); else rows.push([b]); }
    return rows.flatMap(rw => rw.sort((a, b) => a.x0 - b.x0));
  }

  /* Bundsteg einer Doppelseite: dunkelste Stelle (Schatten der Bindung) im mittleren Viertel. profile: mittlere Helligkeit je Spalte.
     → Anteil 0–1; ohne deutlichen Schatten genau die Mitte. */
  function gutter(profile) {
    const n = profile.length; if (n < 8) return 0.5;
    const k = Math.max(1, Math.round(n / 150)), sm = profile.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) { s += profile[j]; c++; } return s / c; });
    const a = Math.floor(n * 0.38), b = Math.ceil(n * 0.62);
    let mi = -1, mv = Infinity; for (let i = a; i <= b; i++) if (sm[i] < mv) { mv = sm[i]; mi = i; }
    const ref = [...sm.slice(a, b + 1)].sort((x, y) => x - y)[Math.floor((b - a) * 0.6)];
    return ref - mv > 8 ? mi / (n - 1) : 0.5;
  }

  // ISO/IEC 7810 ID-1 (Personalausweis, Führerschein, Gesundheitskarte, Bankkarte)
  const ID1 = { w: 85.6, h: 53.98 }, A4MM = { w: 210, h: 297 };
  /* Ausweiskopie: Vorder- und Rückseite untereinander, waagerecht mittig, oben mit Abstand – wie am Kopierer.
     → Blattgröße und Kästen in Bildpunkten bei dpi */
  function idLayout(dpi = 300) {
    const px = mm => Math.round(mm / 25.4 * dpi), W = px(A4MM.w), H = px(A4MM.h), w = px(ID1.w), h = px(ID1.h), x = Math.round((W - w) / 2), y0 = px(40), gap = px(25);
    return { W, H, rects: [{ x, y: y0, w, h }, { x, y: y0 + h + gap, w, h }] };
  }

  /* Visitenkarte → Kontakt. text: erkannter Text (Zeilen). → { prefix, first, last, org, title, tel: [{ type, nr }], email, url, street, zip, city } */
  const COMPANY = /\b(GmbH|AG|KG|OHG|UG|e\.\s?V\.|eG|GbR|mbB|PartG|SE|Ltd\.?|Inc\.?|LLC|S\.?A\.?|S\.?à\.?r\.?l\.?|B\.?V\.?|Co\.|Kanzlei|Praxis|Steuerberatung|Rechtsanwälte|Verlag|Bank|Sparkasse|Versicherung|Stadt|Gemeinde|Universität|Hochschule)\b/i;
  const ROLE = /\b(Geschäftsführer(in)?|Inhaber(in)?|Vorstand|Prokurist(in)?|Leiter(in)?|Leitung|Manager(in)?|Berater(in)?|Referent(in)?|Sachbearbeiter(in)?|Vertrieb|Verkauf|Einkauf|Marketing|Rechtsanwalt|Rechtsanwältin|Steuerberater(in)?|Notar(in)?|Ingenieur(in)?|Architekt(in)?|Projekt\w*|Assistenz|Assistent(in)?|Partner(in)?|CEO|CFO|CTO|COO|Director|Head of|Sales|Consultant|Engineer|Owner|Founder|Gründer(in)?|Meister(in)?|Dipl\.-\w+|M\.\s?Sc\.|B\.\s?Sc\.|Dr\.\s?med\.)\b/i;
  const STREET = /(str(\.|asse|aße)|weg|platz|allee|gasse|ring|damm|ufer|chaussee|markt|hof)\b.*\d|\d+\s?[a-z]?$/i;
  function parseCard(text) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const c = { prefix: '', first: '', last: '', org: '', title: '', tel: [], email: '', emails: [], url: '', street: '', zip: '', city: '', country: '' };
    const LAND = { D: 'Deutschland', DE: 'Deutschland', A: 'Österreich', AT: 'Österreich', CH: 'Schweiz' };
    const used = new Set();
    lines.forEach((l, i) => {
      // alle E-Mail-Adressen der Zeile (K37, app-v402); die erste bleibt die Haupt-Adresse
      const ems = l.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || [], em = ems[0];
      for (const a of ems) { const x = a.toLowerCase(); if (!c.emails.includes(x)) c.emails.push(x); used.add(i); }
      if (em && !c.email) c.email = em.toLowerCase();
      // Land als eigene Zeile (K38)
      if (!used.has(i) && /^(Deutschland|Germany|Österreich|Austria|Schweiz|Switzerland|Suisse|Svizzera|Liechtenstein)$/i.test(l)) { c.country = l; used.add(i); return; }
      const u = l.match(/\b((https?:\/\/)?www\.[\w.-]+\.[a-z]{2,}(\/\S*)?|https?:\/\/[\w.-]+\.[a-z]{2,}(\/\S*)?)/i); if (u && !c.url && !(em && u[0].includes('@'))) { c.url = u[0].replace(/[.,;]$/, ''); used.add(i); }
      // Telefon: Kennung (Tel., Mobil, Fax …) oder eine Ziffernfolge mit mindestens 7 Ziffern; mehrere Nummern in einer Zeile möglich
      const parts = l.split(/(?=\b(?:Tel|Telefon|Phone|Fon|Mobil|Mobile|Handy|Mob|Cell|Fax|Telefax|T|M|F)\b\.?\s*[:.]?\s*[+(0-9])/i);
      for (const p of parts) {
        const m = p.match(/(\+?\(?\d[\d\s()/.-]{5,}\d)/); if (!m) continue;
        const digits = m[1].replace(/^(\+\d{1,3})\s*\(0\)/, '$1').replace(/\D/g, ''); if (digits.length < 7 || digits.length > 15 || /\b\d{5}\s+[A-ZÄÖÜ]/.test(p) && !/tel|fon|mob|fax|handy|phone|cell/i.test(p)) continue;
        if (em && p.includes('@')) continue;
        const type = /fax/i.test(p) || /^\s*F\b/.test(p) ? 'FAX' : /mobil|mobile|handy|mob\b|cell|^\s*M\b/i.test(p) || /^(\+49\s?1[5-7]|01[5-7])/.test(m[1].replace(/[\s()/-]/g, '')) ? 'CELL' : 'WORK';
        // „+49 (0) 5251 …“ → „+49 5251 …“: die (0) ist international falsch (K40, app-v402)
        const nr = m[1].replace(/^(\+\d{1,3})\s*\(0\)\s*/, '$1 ').replace(/\s+/g, ' ').trim();
        if (!c.tel.some(t => t.nr.replace(/\D/g, '') === digits)) c.tel.push({ type, nr });
        used.add(i);
      }
      const z = l.match(/\b(?:(D|A|CH|DE|AT)-\s?)?(\d{4,5})\s+([A-ZÄÖÜ][\wäöüßÄÖÜ .()/-]+)$/);
      if (z && !c.zip && !used.has(i)) { c.zip = z[2]; c.city = z[3].trim(); used.add(i); if (z[1] && !c.country) c.country = LAND[z[1].toUpperCase()] || '';
        const prev = lines[i - 1];
        if (prev && !used.has(i - 1) && STREET.test(prev) && !/@|www\./i.test(prev)) { c.street = prev; used.add(i - 1); }
        else { const st = l.slice(0, z.index).replace(/[,·|]\s*$/, '').trim(); if (st && STREET.test(st)) c.street = st; }
      }
    });
    lines.forEach((l, i) => { if (!used.has(i) && !c.org && COMPANY.test(l)) { c.org = l; used.add(i); } });
    lines.forEach((l, i) => { if (!used.has(i) && !c.title && ROLE.test(l) && l.split(' ').length <= 8) { c.title = l; used.add(i); } });
    // Name: 2–4 Wörter mit großem Anfangsbuchstaben, ohne Ziffern, nicht Firma/Funktion; „Dr.“, „Prof.“ werden Namenszusatz
    for (const [i, l] of lines.entries()) {
      if (used.has(i) || /\d|@|www\./.test(l)) continue;
      const pre = (l.match(/^((?:Prof\.|Dr\.(?:\s?(?:med|jur|rer\.\s?nat|phil|ing)\.)?|Dipl\.-\w+\.?)\s?)+/i) || [''])[0];
      // Namen in Großbuchstaben („MAX MUSTERMANN“) wie üblich schreiben (K39, app-v402)
      const cap = x => x === x.toUpperCase() && /\p{Lu}{2}/u.test(x) ? x.toLowerCase().replace(/(^|[-'])(\p{L})/gu, (a, b, ch) => b + ch.toUpperCase()) : x;
      const w = l.slice(pre.length).trim().split(' ').filter(Boolean).map(x => /^(VON|VAN|DE|DER|ZU|DI|DA|LE|LA)$/.test(x) ? x.toLowerCase() : cap(x));
      if (w.length < 2 || w.length > 4 || !w.every(x => /^[A-ZÄÖÜ][a-zäöüßéèáàç'-]+(?:-[A-ZÄÖÜ][a-zäöüßéèáàç']+)*\.?$|^(von|van|de|der|zu|di|da|le|la)$/.test(x))) continue;
      const lastIdx = w.length - 1, pIdx = w.findIndex((x, k) => k > 0 && /^(von|van|de|der|zu|di|da|le|la)$/.test(x));
      c.prefix = pre.trim().replace(/\b(PROF|DR|DIPL)\./g, x => x[0] + x.slice(1).toLowerCase()); c.first = w.slice(0, pIdx > 0 ? pIdx : lastIdx).join(' '); c.last = w.slice(pIdx > 0 ? pIdx : lastIdx).join(' ');
      used.add(i); break;
    }
    if (!c.org) { const dom = (c.email.split('@')[1] || '').split('.')[0]; const l = lines.find((x, i) => !used.has(i) && dom && x.toLowerCase().replace(/[^a-z0-9]/g, '').includes(dom.replace(/[^a-z0-9]/g, ''))); if (l) c.org = l; }
    return c;
  }
  // vCard 3.0 (RFC 2426): von Outlook, Android, iOS, Thunderbird und Nextcloud gelesen
  function toVcf(c) {
    const e = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const fn = [c.prefix, c.first, c.last].filter(Boolean).join(' ') || c.org || 'Kontakt';
    const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(c.last)};${e(c.first)};;${e(c.prefix)};`, `FN:${e(fn)}`];
    if (c.org) L.push(`ORG:${e(c.org)}`);
    if (c.title) L.push(`TITLE:${e(c.title)}`);
    for (const t of c.tel || []) L.push(`TEL;TYPE=${t.type === 'CELL' ? 'CELL' : t.type === 'FAX' ? 'WORK,FAX' : 'WORK,VOICE'}:${t.nr}`);
    for (const a of c.emails && c.emails.length ? c.emails : c.email ? [c.email] : []) L.push(`EMAIL;TYPE=INTERNET,WORK${a === c.email ? ',PREF' : ''}:${a}`);
    if (c.url) L.push(`URL:${/^https?:/i.test(c.url) ? c.url : 'https://' + c.url}`);
    if (c.street || c.city || c.zip) L.push(`ADR;TYPE=WORK:;;${e(c.street)};${e(c.city)};;${e(c.zip)};${e(c.country)}`);
    L.push('END:VCARD');
    return L.join('\r\n') + '\r\n';
  }

  /* Kontakt als CSV (Meldung 2026-0025, app-v404): Spalten wie der Outlook-Export – Outlook, Google Kontakte, Apple (über Google)
     und Excel lesen das. UTF-8 mit BOM, Werte in Anführungszeichen, Formelschutz gegen eingeschleuste Excel-Formeln
     (Telefonnummern wie „+49 171 …“ bleiben unverändert). */
  // i18n-aus – Spaltennamen des Outlook-Formats, bleiben englisch
  const CSV_COLS = ['First Name', 'Last Name', 'Title', 'Company', 'Job Title', 'Business Phone', 'Mobile Phone', 'Business Fax', 'E-mail Address', 'E-mail 2 Address', 'Web Page', 'Business Street', 'Business City', 'Business Postal Code', 'Business Country/Region'];
  // i18n-an
  function toCsv(list) {
    const q = v => { let t = String(v ?? '').replace(/\r?\n/g, ' '); if (/^(?:[=@\t\r]|[+\-](?![\d ()]+$))/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const rows = (Array.isArray(list) ? list : [list]).map(c => {
      const tel = t => ((c.tel || []).find(x => x.type === t) || {}).nr || '', mails = c.emails && c.emails.length ? c.emails : c.email ? [c.email] : [];
      return [c.first, c.last, c.prefix, c.org, c.title, tel('WORK'), tel('CELL'), tel('FAX'), mails[0], mails[1], c.url, c.street, c.city, c.zip, c.country].map(q).join(',');
    });
    return '\ufeff' + [CSV_COLS.map(q).join(','), ...rows].join('\r\n') + '\r\n';
  }

  // Kontakt aus einem QR-Code der Visitenkarte (vCard oder MeCard) – genauer als die Texterkennung (Lücke K42)
  function parseCardQr(text) {
    const t = String(text || '').trim(), c = { prefix: '', first: '', last: '', org: '', title: '', tel: [], email: '', emails: [], url: '', street: '', zip: '', city: '', country: '' };
    const un = v => String(v || '').replace(/\\n/gi, '\n').replace(/\\([,;:\\])/g, '$1').trim();
    const split = (v, sep) => { const out = []; let cur = ''; for (let i = 0; i < v.length; i++) { if (v[i] === '\\' && i + 1 < v.length) { cur += v[i] + v[++i]; continue; } if (v[i] === sep) { out.push(cur); cur = ''; } else cur += v[i]; } out.push(cur); return out; };
    const adr = parts => { const [, ext = '', street = '', city = '', , zip = '', country = ''] = parts.map(un); c.street = [street, ext].filter(Boolean).join(', '); c.city = city; c.zip = zip; c.country = country; };
    const mail = v => { if (v && !c.emails.includes(v)) c.emails.push(v); if (!c.email) c.email = v; };
    if (/^BEGIN:VCARD/i.test(t)) {
      for (const line of t.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
        const i = line.indexOf(':'); if (i < 0) continue;
        const key = line.slice(0, i).split(';')[0].replace(/^item\d+\./i, '').toUpperCase(), val = line.slice(i + 1);
        if (key === 'N') { const [last, first, , prefix] = split(val, ';').map(un); c.last = last || ''; c.first = first || ''; c.prefix = prefix || ''; }
        else if (key === 'FN' && !c.last && !c.first) { const n = un(val).split(' '); c.last = n.pop() || ''; c.first = n.join(' '); }
        else if (key === 'ORG') c.org = split(val, ';').map(un).filter(Boolean).join(', ');
        else if (key === 'TITLE') c.title = un(val);
        else if (key === 'TEL') { const v = un(val).replace(/^tel:/i, ''), ty = line.slice(0, i).toUpperCase(); if (v) c.tel.push({ type: /FAX/.test(ty) ? 'FAX' : /CELL|MOBILE/.test(ty) ? 'CELL' : 'WORK', nr: v }); }
        else if (key === 'EMAIL') mail(un(val));
        else if (key === 'URL' && !c.url) c.url = un(val);
        else if (key === 'ADR' && !c.street && !c.city) adr(split(val, ';'));
      }
    } else if (/^MECARD:/i.test(t)) {
      for (const f of split(t.slice(7), ';')) {
        const i = f.indexOf(':'); if (i < 0) continue;
        const key = f.slice(0, i).toUpperCase(), val = f.slice(i + 1);
        if (key === 'N') { const [last, first] = split(val, ',').map(un); c.last = last || ''; c.first = first || ''; }
        else if (key === 'ORG') c.org = un(val);
        else if (key === 'TEL') { const v = un(val); if (v) c.tel.push({ type: /^(\+49\s?1[5-7]|01[5-7])/.test(v.replace(/[\s()/-]/g, '')) ? 'CELL' : 'WORK', nr: v }); }
        else if (key === 'EMAIL') mail(un(val));
        else if (key === 'URL' && !c.url) c.url = un(val);
        else if (key === 'ADR') { const parts = split(val, ','); if (parts.length >= 6) adr(parts); else c.street = un(val); }
        else if (key === 'TITLE') c.title = un(val);
      }
    } else return null;
    return c.last || c.first || c.org || c.email || c.tel.length ? c : null;
  }

  const api = { findItems, gutter, idLayout, ID1, parseCard, parseCardQr, toVcf, toCsv };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }

  /* ------------------------------ Browser ------------------------------ */
  const $ = s => document.querySelector(s);
  const grayProfile = (c, vertical) => {
    const s = Imaging.scaled(c, 900), x = s.getContext('2d', { willReadFrequently: true }), W = s.width, H = s.height, d = x.getImageData(0, 0, W, H).data;
    const n = vertical ? W : H, prof = new Array(n).fill(0);
    for (let y = Math.floor(H * 0.1); y < H * 0.9; y += 2) for (let xx = Math.floor(W * 0.1); xx < W * 0.9; xx += 2) {
      const i = (y * W + xx) * 4; prof[vertical ? xx : y] += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    }
    const cnt = vertical ? Math.ceil(H * 0.4) : Math.ceil(W * 0.4);
    if (s !== c) { s.width = 0; s.height = 0; }
    return prof.map((v, i) => (vertical ? (i < W * 0.1 || i >= W * 0.9) : (i < H * 0.1 || i >= H * 0.9)) ? 255 : v / cnt);
  };
  // Doppelseite an der längeren Seite teilen (Buch quer oder hochkant fotografiert) – erste Hälfte in Leserichtung zuerst
  function splitSpread(c) {
    const vertical = c.width >= c.height, f = gutter(grayProfile(c, vertical));
    const cut = Math.round((vertical ? c.width : c.height) * f), parts = [];
    for (const [x, y, w, h] of vertical ? [[0, 0, cut, c.height], [cut, 0, c.width - cut, c.height]] : [[0, 0, c.width, cut], [0, cut, c.width, c.height - cut]]) {
      const p = Imaging.canvas(w, h); p.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); parts.push(p);
    }
    return parts;
  }
  // Ausweiskopie: Karten (Canvas) quer legen und in Originalgröße auf ein weißes A4-Blatt (300 dpi) setzen
  function composeId(cards) {
    const L = idLayout(300), out = Imaging.canvas(L.W, L.H), x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, L.W, L.H); x.imageSmoothingQuality = 'high';
    cards.slice(0, 2).forEach((c, i) => { const q = c.height > c.width ? Imaging.rotate90(c, 90) : c, r = L.rects[i]; x.drawImage(q, r.x, r.y, r.w, r.h); });
    return out;
  }
  // Belege eines Scans ausschneiden → [{ canvas, frac }]
  function cropItems(c) {
    const px = Imaging.pixels(c, 1400), items = findItems(px.d, px.W, px.H);
    return items.map(b => {
      const x = Math.round(b.x0 * c.width), y = Math.round(b.y0 * c.height), w = Math.max(1, Math.round((b.x1 - b.x0) * c.width)), h = Math.max(1, Math.round((b.y1 - b.y0) * c.height));
      const k = Imaging.canvas(w, h); k.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
      return { canvas: k, frac: b.x1 - b.x0 };
    });
  }

  // Neue Bildseite aus einem Canvas (wie ein Scan, Aufbereitung wie die Ausgangsseite)
  function imagePage(c, label, mode, physW) {
    const p = { id: ++uid, kind: 'image', orig: c, mode: mode || 'auto', rotation: 0, annots: [], ocr: null, native: null, label };
    if (physW) p.physW = physW;
    reprocess(p);
    return p;
  }
  function wire() {
    if (!$('#btnItems')) return;
    // Mehrere Belege auf einer Seite → je Beleg eine Seite in echter Größe
    $('#btnItems').onclick = () => {
      if (typeof closeMenu === 'function') closeMenu();
      const p = cur(); if (!p || p.kind !== 'image') { toast(I18N.t('Bitte zuerst eine gescannte Seite oder ein Foto wählen.'), 5000); return; }
      const items = cropItems(p.orig);
      if (items.length < 2) { toast(I18N.t('Auf dieser Seite wurden keine getrennt liegenden Belege gefunden. Tipp: Belege mit etwa 1 cm Abstand auflegen.'), 8000); return; }
      const base = p.physW || 595.28, at = state.pages.indexOf(p);
      const pages = items.map((it, i) => imagePage(it.canvas, `${p.label.replace(/ \(.*\)$/, '')} – ${I18N.t('Beleg')} ${i + 1}`, p.mode, Math.min(base, it.frac * base)));
      state.pages.splice(at, 1, ...pages); state.sel = at; state.picked = new Set([pages[0].id]);
      state.dirty = true; refresh(); if (typeof analyze === 'function') analyze();
      status(I18N.t('{n} Belege getrennt – jeder ist jetzt eine eigene Seite.').replace('{n}', pages.length));
      if (S.autoOcr && typeof runOcrAll === 'function') runOcrAll();
    };
    // Ausweiskopie aus zwei Seiten (Vorder- und Rückseite, z. B. vom Scannerglas oder als Fotos)
    $('#btnIdCopy').onclick = () => {
      if (typeof closeMenu === 'function') closeMenu();
      const sel = state.pages.filter(p => state.picked?.has(p.id) && p.kind === 'image');
      const list = sel.length >= 2 ? sel.slice(0, 2) : (() => { const i = state.sel; return [state.pages[i], state.pages[i + 1]].filter(p => p?.kind === 'image'); })();
      if (list.length < 2) { toast(I18N.t('Für die Ausweiskopie zwei gescannte Seiten wählen: Vorderseite und Rückseite (Strg + Klick in der Seitenleiste).'), 8000); return; }
      const cards = list.map(p => { const px = Imaging.pixels(p.orig, 900), f = DocDetect.findPhoto(px.d, px.W, px.H); return f.found ? Imaging.warp(p.orig, f.corners, false) : p.orig; });
      const page = imagePage(composeId(cards), I18N.t('Ausweiskopie'), 'colordoc');
      const at = state.pages.indexOf(list[0]);
      state.pages = state.pages.filter(p => !list.includes(p)); state.pages.splice(at, 0, page);
      state.sel = at; state.picked = new Set([page.id]); state.dirty = true; refresh();
      status(I18N.t('Ausweiskopie erstellt: Vorder- und Rückseite in Originalgröße auf einem A4-Blatt.'));
      toast(I18N.t('Tipp: Kopien von Ausweisen dürfen geschwärzt werden (z. B. Zugangsnummer, Foto) – Werkzeug „Schwärzen“.'), 8000);
    };
    // Visitenkarte → Kontakt (.vcf)
    $('#btnVcard').onclick = async () => {
      if (typeof closeMenu === 'function') closeMenu();
      const p = cur(); if (!p) return;
      // Steht auf der Karte ein QR-Code mit Kontakt (vCard/MeCard), gilt er – genauer als die Texterkennung (K42)
      if (!p.cardQr && p.kind === 'image' && typeof QR !== 'undefined') try { await loadJsQR(); if (typeof jsQR === 'function') qrTexts(p, QR.scan(p.orig)); } catch (e) { console.warn('QR', e); }
      let text = p.cardQr ? '' : pageText(p);
      if (!text && !p.cardQr && p.kind === 'image') { status(I18N.t('Text der Visitenkarte wird erkannt …')); await ocrPage(p); text = pageText(p); }
      const c = p.cardQr ? { ...p.cardQr, tel: p.cardQr.tel.map(t => ({ ...t })), emails: [...p.cardQr.emails] } : parseCard(text);
      if (!c.last && !c.org && !c.email && !c.tel.length) { toast(I18N.t('Auf dieser Seite wurden keine Kontaktdaten erkannt.'), 6000); return; }
      vcardDialog(c);
    };
  }
  // Kontrolle vor dem Speichern: erkannte Angaben als Formular, alles änderbar
  function vcardDialog(c) {
    const d = $('#vcardDlg'), f = d.querySelector('form');
    const tel = t => (c.tel.find(x => x.type === t) || {}).nr || '';
    const v = { prefix: c.prefix, first: c.first, last: c.last, org: c.org, title: c.title, work: tel('WORK'), cell: tel('CELL'), fax: tel('FAX'), email: c.email, url: c.url, street: c.street, zip: c.zip, city: c.city };
    for (const [k, val] of Object.entries(v)) { const el = f.elements['vc-' + k]; if (el) el.value = val || ''; }
    d.showModal();
    d.querySelector('[data-vc="save"]').onclick = e => {
      e.preventDefault();
      const g = k => f.elements['vc-' + k].value.trim();
      const out = { prefix: g('prefix'), first: g('first'), last: g('last'), org: g('org'), title: g('title'), email: g('email'), url: g('url'), street: g('street'), zip: g('zip'), city: g('city'),
        tel: [['WORK', g('work')], ['CELL', g('cell')], ['FAX', g('fax')]].filter(([, nr]) => nr).map(([type, nr]) => ({ type, nr })) };
      const name = ([out.first, out.last].filter(Boolean).join(' ') || out.org || 'Kontakt').replace(/[\\/:*?"<>|]+/g, '').trim();
      download(toVcf(out), name + '.vcf', 'text/vcard');
      d.close();
      status(I18N.t('Kontakt gespeichert – die .vcf-Datei öffnen, um ihn in Outlook, im Handy-Adressbuch oder in Thunderbird zu übernehmen.'));
    };
    const csvBtn = d.querySelector('[data-vc="csv"]');
    if (csvBtn) csvBtn.onclick = e => {
      e.preventDefault();
      const g = k => f.elements['vc-' + k].value.trim();
      const out = { prefix: g('prefix'), first: g('first'), last: g('last'), org: g('org'), title: g('title'), email: g('email'), url: g('url'), street: g('street'), zip: g('zip'), city: g('city'), country: c.country,
        tel: [['WORK', g('work')], ['CELL', g('cell')], ['FAX', g('fax')]].filter(([, nr]) => nr).map(([type, nr]) => ({ type, nr })) };
      const name = ([out.first, out.last].filter(Boolean).join(' ') || out.org || 'Kontakt').replace(/[\\/:*?"<>|]+/g, '').trim();
      download(toCsv(out), name + '.csv', 'text/csv');
      d.close();
      status(I18N.t('Kontakt als CSV gespeichert – in Outlook (Importieren), Google Kontakte oder Excel einlesen.'));
    };
    d.querySelector('[data-vc="cancel"]').onclick = e => { e.preventDefault(); d.close(); };
  }
  if (document.readyState !== 'loading') setTimeout(wire); else document.addEventListener('DOMContentLoaded', wire);
  root.ScanPlus = { ...api, splitSpread, composeId, cropItems, imagePage };
})(typeof self !== 'undefined' ? self : this);
