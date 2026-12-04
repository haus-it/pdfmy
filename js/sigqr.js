// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Handy als Zeichenfläche ohne Cloud (app-v381, Lücke aus docs/Wettbewerb-2026-11.md): Die gezeichnete Unterschrift wird am Handy
   als QR-Code angezeigt und am PC mit der Kamera gelesen – kein Server, kein Konto, nichts wird übertragen außer dem Bild auf dem
   Bildschirm. Apple Vorschau kann das nur über iCloud.
   Format „PDFMYSIG1:“ + Base64url: [Anzahl Striche] je Strich [Punkte hi, lo] und je Punkt [x, y] als Byte (0–255 im Rahmen der
   Unterschrift, Seitenverhältnis bleibt). Vorher vereinfacht (Ramer–Douglas–Peucker), bis die Daten in einen gut lesbaren QR-Code passen. */
(function (root) {
  'use strict';
  const PREFIX = 'PDFMYSIG1:', MAX_BYTES = 900;
  // Abstand Punkt–Strecke für die Vereinfachung
  const dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; if (!l) return Math.hypot(p[0] - a[0], p[1] - a[1]);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    let max = 0, k = 0; for (let i = 1; i < pts.length - 1; i++) { const d = dist(pts[i], pts[0], pts[pts.length - 1]); if (d > max) { max = d; k = i; } }
    if (max <= tol) return [pts[0], pts[pts.length - 1]];
    return [...simplify(pts.slice(0, k + 1), tol).slice(0, -1), ...simplify(pts.slice(k), tol)];
  }
  const b64u = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'latin1').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = s => { const t = s.replace(/-/g, '+').replace(/_/g, '/'), bin = typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('latin1'); return Uint8Array.from(bin, c => c.charCodeAt(0)); };
  // strokes: [[[x, y], …], …] in Pixeln des Zeichenfelds → Text für den QR-Code (oder '' bei leerer Unterschrift)
  function encode(strokes) {
    const all = (strokes || []).filter(s => s && s.length).flat(); if (!all.length) return '';
    const x0 = Math.min(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1]));
    const span = Math.max(1, Math.max(...all.map(p => p[0])) - x0, Math.max(...all.map(p => p[1])) - y0), k = 255 / span;
    const q = strokes.filter(s => s && s.length).map(s => s.map(p => [Math.round((p[0] - x0) * k), Math.round((p[1] - y0) * k)]));
    for (let tol = 0.6; tol < 40; tol *= 1.4) {
      const st = q.map(s => simplify(s, tol)).slice(0, 255), n = st.reduce((a, s) => a + 2 + 2 * s.length, 1);
      if (n > MAX_BYTES) continue;
      const out = new Uint8Array(n); let o = 0; out[o++] = st.length;
      for (const s of st) { out[o++] = s.length >> 8; out[o++] = s.length & 255; for (const [x, y] of s) { out[o++] = x; out[o++] = y; } }
      return PREFIX + b64u(out);
    }
    return '';
  }
  /* Text aus dem QR-Code → Striche, eingepasst in ein Feld w×h (mit Rand) – oder null, wenn es keine PDFMy-Unterschrift ist.
     Strenge Prüfung: Länge muss genau stimmen, sonst null (fremder oder beschädigter Code). */
  function decode(text, w = 600, h = 200) {
    if (typeof text !== 'string' || !text.startsWith(PREFIX)) return null;
    let b; try { b = unb64u(text.slice(PREFIX.length)); } catch { return null; }
    if (!b.length) return null;
    const out = []; let o = 1;
    for (let i = 0; i < b[0]; i++) {
      if (o + 2 > b.length) return null;
      const n = (b[o] << 8) | b[o + 1]; o += 2; if (!n || o + 2 * n > b.length) return null;
      const s = []; for (let j = 0; j < n; j++) { s.push([b[o], b[o + 1]]); o += 2; } out.push(s);
    }
    if (o !== b.length || !out.length) return null;
    const all = out.flat(), bw = Math.max(1, Math.max(...all.map(p => p[0]))), bh = Math.max(1, Math.max(...all.map(p => p[1])));
    const pad = 0.08, k = Math.min(w * (1 - 2 * pad) / bw, h * (1 - 2 * pad) / bh), ox = (w - bw * k) / 2, oy = (h - bh * k) / 2;
    return out.map(s => s.map(([x, y]) => [ox + x * k, oy + y * k]));
  }
  const api = { encode, decode, simplify, PREFIX, MAX_BYTES };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SigQr = api;
})(typeof self !== 'undefined' ? self : this);
