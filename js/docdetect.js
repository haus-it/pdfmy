// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Blatterkennung für Handyfotos: findet die vier Ecken eines Papierblatts – auch auf hellem Untergrund,
   bei Schatten, ungleichmäßigem Licht und schräger Perspektive.
   Vorgehen: mehrere Kandidaten (Helligkeit, Bereich ab Bildmitte, von Kanten begrenzte Fläche) → konvexe Hülle → Viereck
   → jede Kante an der stärksten Helligkeitskante nachführen (Geradenausgleich) → Kandidat mit der besten Kantenbestätigung.
   Reine Rechenfunktionen auf RGBA-Daten (auch in Node-Tests). */
(function (root) {
  'use strict';

  function blur(f, W, H) {
    const t = new Float32Array(f.length), o = new Float32Array(f.length);
    for (let y = 0; y < H; y++) { const r = y * W; for (let x = 0; x < W; x++) { const a = x > 0 ? x - 1 : x, b = x < W - 1 ? x + 1 : x; t[r + x] = (f[r + a] + f[r + x] + f[r + b]) / 3; } }
    for (let y = 0; y < H; y++) { const a = (y > 0 ? y - 1 : y) * W, b = (y < H - 1 ? y + 1 : y) * W, r = y * W; for (let x = 0; x < W; x++) o[r + x] = (t[a + x] + t[r + x] + t[b + x]) / 3; }
    return o;
  }

  // „Papierhaftigkeit“ P = hell und farblos; Gradient (Sobel) von P
  function prepare(rgba, W, H) {
    const n = W * H, P0 = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const r = rgba[j], g = rgba[j + 1], b = rgba[j + 2];
      P0[i] = r * 0.299 + g * 0.587 + b * 0.114 - 0.8 * (Math.max(r, g, b) - Math.min(r, g, b));
    }
    const P = blur(blur(P0, W, H), W, H);
    const gx = new Float32Array(n), gy = new Float32Array(n), mag = new Float32Array(n), hist = new Uint32Array(256);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const ax = P[i - W + 1] + 2 * P[i + 1] + P[i + W + 1] - P[i - W - 1] - 2 * P[i - 1] - P[i + W - 1];
      const ay = P[i + W - 1] + 2 * P[i + W] + P[i + W + 1] - P[i - W - 1] - 2 * P[i - W] - P[i - W + 1];
      gx[i] = ax; gy[i] = ay; const m = Math.hypot(ax, ay); mag[i] = m; hist[Math.min(255, m | 0)]++;
    }
    let acc = 0, med = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n / 2) { med = v; break; } }
    return { W, H, P, gx, gy, mag, edgeT: Math.max(10, med * 4) };
  }

  function otsu(f) {
    const hist = new Uint32Array(256); let n = 0;
    for (let i = 0; i < f.length; i++) { hist[Math.max(0, Math.min(255, f[i] | 0))]++; n++; }
    let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
    let sumB = 0, wB = 0, best = 0, t = 128;
    for (let v = 0; v < 256; v++) {
      wB += hist[v]; if (!wB) continue; const wF = n - wB; if (!wF) break;
      sumB += v * hist[v]; const mB = sumB / wB, mF = (sum - sumB) / wF, bt = wB * wF * (mB - mF) ** 2;
      if (bt > best) { best = bt; t = v; }
    }
    return t;
  }

  // Zusammenhängende Fläche ab Startpunkten, solange ok(i) gilt
  function grow(W, H, seeds, ok) {
    const m = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0, n = 0;
    for (const s of seeds) if (!m[s] && ok(s)) { m[s] = 1; st[sp++] = s; }
    while (sp) {
      const p = st[--sp]; n++; const x = p % W;
      if (x > 0 && !m[p - 1] && ok(p - 1)) { m[p - 1] = 1; st[sp++] = p - 1; }
      if (x < W - 1 && !m[p + 1] && ok(p + 1)) { m[p + 1] = 1; st[sp++] = p + 1; }
      if (p >= W && !m[p - W] && ok(p - W)) { m[p - W] = 1; st[sp++] = p - W; }
      if (p < W * (H - 1) && !m[p + W] && ok(p + W)) { m[p + W] = 1; st[sp++] = p + W; }
    }
    return { m, n };
  }
  // Größte Fläche einer Maske
  function largest(W, H, mask) {
    const lbl = new Int32Array(W * H), st = new Int32Array(W * H); let best = 0, bestId = 0, id = 0;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || lbl[i]) continue; id++;
      let sp = 0, n = 0; st[sp++] = i; lbl[i] = id;
      while (sp) {
        const p = st[--sp]; n++; const x = p % W;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < mask.length && mask[q] && !lbl[q]) { lbl[q] = id; st[sp++] = q; }
      }
      if (n > best) { best = n; bestId = id; }
    }
    const m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = lbl[i] === bestId && bestId ? 1 : 0;
    return { m, n: best };
  }

  // Konvexe Hülle (Randpunkte je Zeile) → auf 4 Ecken reduzieren (jeweils die Ecke mit dem kleinsten Flächenverlust weg)
  function maskQuad(W, H, m) {
    const pts = [];
    for (let y = 0; y < H; y++) {
      let a = -1, b = -1; const r = y * W;
      for (let x = 0; x < W; x++) if (m[r + x]) { if (a < 0) a = x; b = x; }
      if (a >= 0) { pts.push([a, y]); if (b !== a) pts.push([b, y]); }
    }
    if (pts.length < 6) return null;
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const hull = lo.slice(0, -1).concat(up.slice(0, -1));
    if (hull.length < 4) return null;
    const out = [];
    while (hull.length > 4) {
      let bi = 0, bv = Infinity;
      for (let i = 0; i < hull.length; i++) {
        const v = Math.abs(cr(hull[(i + hull.length - 1) % hull.length], hull[i], hull[(i + 1) % hull.length]));
        if (v < bv) { bv = v; bi = i; }
      }
      hull.splice(bi, 1);
      // Verdeckte oder abgeknickte Ecke (Daumen, Eselsohr): die 4 längsten Kanten des 5- bis 8-Ecks verlängern und schneiden
      if (hull.length >= 5 && hull.length <= 8) {
        const idx = hull.map((p, i) => [i, Math.hypot(hull[(i + 1) % hull.length][0] - p[0], hull[(i + 1) % hull.length][1] - p[1])]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0]).sort((a, b) => a - b);
        const L = idx.map(i => [hull[i], hull[(i + 1) % hull.length]]), q = [];
        for (let k = 0; k < 4; k++) { const x = intersect(L[(k + 3) % 4], L[k]); if (!x || x[0] < -0.05 * W || x[1] < -0.05 * H || x[0] > 1.05 * W || x[1] > 1.05 * H) break; q.push(x); }
        if (q.length === 4) out.push(order(q));
      }
    }
    out.unshift(order(hull));
    return out;
  }
  function intersect([p1, p2], [p3, p4]) {
    const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
    if (Math.abs(d) < 1e-9) return null;
    const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0];
    return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d];
  }
  // Reihenfolge oben-links, oben-rechts, unten-rechts, unten-links
  function order(q) {
    const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
    const s = q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let k = 0; for (let i = 1; i < 4; i++) if (s[i][0] + s[i][1] < s[k][0] + s[k][1]) k = i;
    return [0, 1, 2, 3].map(i => s[(k + i) % 4]);
  }
  const area = q => Math.abs(q.reduce((a, [x, y], i) => { const [x2, y2] = q[(i + 1) % 4]; return a + x * y2 - x2 * y; }, 0)) / 2;
  function anglesOk(q, lo = 45, hi = 135) {
    return q.every((p, i) => {
      const a = q[(i + 3) % 4], b = q[(i + 1) % 4], v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
      const deg = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)))) * 180 / Math.PI;
      return deg > lo && deg < hi;
    });
  }

  // Stärke der Kante senkrecht zur Richtung n an Punkt (x, y)
  function edgeAt(E, x, y, nx, ny) {
    const xi = Math.round(x), yi = Math.round(y);
    if (xi < 1 || yi < 1 || xi >= E.W - 1 || yi >= E.H - 1) return 0;
    const i = yi * E.W + xi, v = E.gx[i] * nx + E.gy[i] * ny;
    return Math.abs(v) > 0.7 * E.mag[i] ? v : 0;   // nur Kanten, die ungefähr parallel zur Blattkante laufen
  }
  function fitLine(pts) {
    let mx = 0, my = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length;
    let sxx = 0, syy = 0, sxy = 0; for (const p of pts) { const dx = p[0] - mx, dy = p[1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    return { p: [mx, my], d: [Math.cos(th), Math.sin(th)] };
  }
  /* Jede Kante an der stärksten passenden Helligkeitskante im Umkreis r nachführen, Gerade ausgleichen, Ecken neu schneiden */
  function refine(E, q, r) {
    const lines = [];
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, N = Math.max(16, Math.min(80, Math.round(L / 4)));
      let pts = [], pos = 0, neg = 0;
      for (let s = 0; s < N; s++) {
        const t = 0.07 + 0.86 * s / (N - 1), px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
        let best = 0, bd = 0, bv = 0;
        for (let d = -r; d <= r; d++) { const v = edgeAt(E, px + nx * d, py + ny * d, nx, ny); if (Math.abs(v) > best) { best = Math.abs(v); bd = d; bv = v; } }
        if (best < E.edgeT) continue;
        // Unterpixel: Parabel durch die Nachbarn
        const v0 = Math.abs(edgeAt(E, px + nx * (bd - 1), py + ny * (bd - 1), nx, ny)), v2 = Math.abs(edgeAt(E, px + nx * (bd + 1), py + ny * (bd + 1), nx, ny));
        const den = v0 - 2 * best + v2, off = den < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (v0 - v2) / den)) : 0;
        pts.push([px + nx * (bd + off), py + ny * (bd + off), bv > 0]); bv > 0 ? pos++ : neg++;
      }
      pts = pts.filter(p => p[2] === (pos >= neg));   // alle Punkte einer Kante haben dieselbe Hell/Dunkel-Richtung
      let line = null;
      for (let it = 0; it < 3 && pts.length >= Math.max(8, N * 0.25); it++) {
        line = fitLine(pts);
        const res = pts.map(p => Math.abs((p[0] - line.p[0]) * line.d[1] - (p[1] - line.p[1]) * line.d[0]));
        const rms = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / res.length);
        const keep = pts.filter((p, i) => res[i] <= Math.max(1, 2 * rms));
        if (keep.length === pts.length) break; pts = keep;
      }
      lines.push(line && pts.length >= Math.max(8, N * 0.25) ? [line.p, [line.p[0] + line.d[0], line.p[1] + line.d[1]]] : [a, b]);
    }
    const out = [];
    for (let k = 0; k < 4; k++) {
      const x = intersect(lines[(k + 3) % 4], lines[k]);
      out.push(x && Math.hypot(x[0] - q[k][0], x[1] - q[k][1]) < Math.max(4 * r, 0.08 * (E.W + E.H)) ? x : q[k]);
    }
    return out;
  }
  // Anteil der Kantenpunkte, an denen wirklich eine Blattkante liegt (je Kante; schwächste Kante zählt mit)
  function support(E, q) {
    const per = [];
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
      let hit = 0, pos = 0, neg = 0, n = 0;
      for (let s = 0; s < 40; s++) {
        const t = 0.05 + 0.9 * s / 39, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; n++;
        let best = 0, bv = 0; for (let d = -2; d <= 2; d++) { const v = edgeAt(E, px + nx * d, py + ny * d, nx, ny); if (Math.abs(v) > best) { best = Math.abs(v); bv = v; } }
        if (best >= E.edgeT) { hit++; bv > 0 ? pos++ : neg++; }
      }
      // Blatt am Bildrand abgeschnitten: Kante auf dem Bildrand zählt halb
      const onBorder = [a, b].every(p => p[0] < 2 || p[1] < 2 || p[0] > E.W - 3 || p[1] > E.H - 3);
      per.push(onBorder ? 0.5 : Math.max(pos, neg) / n);
    }
    return 0.6 * per.reduce((s, v) => s + v, 0) / 4 + 0.4 * Math.min(...per);
  }

  /* Stark gemusterter Untergrund (Zeitung, Prospekt): Das Druckmuster treibt die Kantenschwelle so hoch, dass die echte Blattkante nicht mehr
     zählt. Dann zählt der Helligkeitsunterschied quer zur Kante: innen (Papierrand, gemittelt) gleichmäßig heller als außen.
     Je Kante Anteil der Stellen mit klarem Unterschied in derselben Richtung; kombiniert wie support(). */
  function sideSupport(E, q) {
    const per = [], P = E.P, W = E.W, H = E.H, at = (x, y) => P[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
      const onBorder = [a, b].every(p => p[0] < 2 || p[1] < 2 || p[0] > W - 3 || p[1] > H - 3);
      if (onBorder) { per.push(0.5); continue; }
      let pos = 0, neg = 0, n = 0;
      for (let s = 0; s < 40; s++) {
        const t = 0.05 + 0.9 * s / 39, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; n++;
        let inn = 0, out = 0; for (let d = 3; d <= 7; d++) { inn += at(px - nx * d, py - ny * d); out += at(px + nx * d, py + ny * d); }
        const diff = (inn - out) / 5; if (diff > 12) pos++; else if (diff < -12) neg++;
      }
      per.push(Math.max(pos, neg) / n);
    }
    return 0.6 * per.reduce((s, v) => s + v, 0) / 4 + 0.4 * Math.min(...per);
  }
  /* Kanten auf gemustertem Untergrund nachführen: jede Kante als Ganzes quer verschieben (±r) und leicht kippen, bis der Sprung zwischen
     innen und außen am größten ist; neue Ecken = Schnittpunkte der Kanten. */
  function sideRefine(E, q, r) {
    const P = E.P, W = E.W, H = E.H, at = (x, y) => P[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
    const lines = [];
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
      let best = -1, ba = a, bb = b;
      for (let da = -r; da <= r; da++) for (let db = -r; db <= r; db++) {
        const A = [a[0] + nx * da, a[1] + ny * da], B = [b[0] + nx * db, b[1] + ny * db];
        let s = 0;
        for (let i = 0; i < 24; i++) { const t = 0.08 + 0.84 * i / 23, px = A[0] + (B[0] - A[0]) * t, py = A[1] + (B[1] - A[1]) * t;
          s += at(px - nx * 2, py - ny * 2) + at(px - nx * 4, py - ny * 4) - at(px + nx * 2, py + ny * 2) - at(px + nx * 4, py + ny * 4); }
        if (s > best) { best = s; ba = A; bb = B; }
      }
      lines.push([ba, bb]);
    }
    const out = [];
    for (let k = 0; k < 4; k++) { const x = intersect(lines[(k + 3) % 4], lines[k]); if (!x) return q; out.push(x); }
    return anglesOk(out) ? out : q;
  }
  // Anteil der Punkte von a nach b, an denen eine Kante parallel zu ab liegt (gleiche Hell/Dunkel-Richtung)
  function segEdge(E, a, b, r = 2) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, N = Math.max(6, Math.min(40, Math.round(L / 2)));
    let pos = 0, neg = 0;
    for (let s = 0; s < N; s++) {
      const t = (s + 0.5) / N, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      let best = 0, bv = 0; for (let d = -r; d <= r; d++) { const v = edgeAt(E, px + nx * d, py + ny * d, nx, ny); if (Math.abs(v) > best) { best = Math.abs(v); bv = v; } }
      if (best >= E.edgeT) bv > 0 ? pos++ : neg++;
    }
    return Math.max(pos, neg) / N;
  }
  /* Wie segEdge mit Suchradius r, aber die Treffer müssen eine gerade Linie bilden (gleicher Abstand zur Strecke, gleiche Hell/Dunkel-Richtung):
     Karomuster oder Holzmaserung haben überall Kanten, aber keine durchgehende Gerade. */
  function lineEdge(E, a, b, r) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, N = Math.max(6, Math.min(40, Math.round(L / 2)));
    const hits = [];
    for (let s = 0; s < N; s++) {
      const t = (s + 0.5) / N, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      let best = 0, bd = 0, bv = 0; for (let d = -r; d <= r; d++) { const v = edgeAt(E, px + nx * d, py + ny * d, nx, ny); if (Math.abs(v) > best) { best = Math.abs(v); bd = d; bv = v; } }
      if (best >= E.edgeT) hits.push([bd, bv > 0]);
    }
    if (!hits.length) return 0;
    const sign = hits.filter(h => h[1]).length * 2 >= hits.length, ds = hits.filter(h => h[1] === sign).map(h => h[0]).sort((x, y) => x - y), md = ds[ds.length >> 1];
    // Steht die Gerade allein? Weitere parallele Kanten daneben (Karo, Streifen, Zeitungsspalten) → Muster des Untergrunds, kein Schatten
    let alt = 0;
    for (let s = 0; s < N; s++) {
      const t = (s + 0.5) / N, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      for (let d = md - 3 * r; d <= md + 3 * r; d++) if (Math.abs(d - md) > 3 && Math.abs(edgeAt(E, px + nx * d, py + ny * d, nx, ny)) >= E.edgeT) { alt++; break; }
    }
    if (alt > N * 0.3) return 0;
    return ds.filter(d => Math.abs(d - md) <= 1.5).length / N;
  }
  /* Schattenkante statt Blattkante? Eine echte Blattkante endet an den Ecken. Die Kante eines Schattens (Handy, Arm, Lampe) oder einer
     Tischkante läuft dagegen über die Ecken hinaus auf dem Untergrund gerade weiter. Zählt die Kanten des Vierecks, die das tun. */
  function throughEdges(E, q) {
    let n = 0;
    const inImg = p => p[0] >= 2 && p[1] >= 2 && p[0] <= E.W - 3 && p[1] <= E.H - 3;
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const g0 = Math.max(4, L * 0.04), g1 = g0 + Math.max(8, L * 0.15);
      const rr = Math.max(3, Math.round(0.012 * (E.W + E.H)));   // etwas weiter suchen: die Kante ist auf dem Blatt nachgeführt, auf dem Untergrund nicht
      // Stück der Verlängerung von g0 bis g1 hinter dem Punkt p (Richtung s), am Bildrand gekürzt; zu kurz → nicht beurteilbar (null)
      const ext = (p, s) => {
        const at = g => [p[0] + s * u[0] * g, p[1] + s * u[1] * g];
        let g = g1; while (g > g0 && !inImg(at(g))) g--;
        return g - g0 >= 8 && inImg(at(g0)) ? lineEdge(E, at(g0), at(g), rr) : null;
      };
      const sa = ext(a, -1), sb = ext(b, 1);
      /* nur beidseitig: Läuft eine Kante nur an einem Ende weiter, ist sie die Seitenkante eines größeren Blatts (z. B. Briefkopf über
         einer durchgehenden Linie) – das gleicht extend() aus; eine Schattenkante läuft an beiden Enden über das Blatt hinaus */
      if (sa != null && sb != null && sa >= 0.6 && sb >= 0.6) n++;
    }
    return n;
  }
  // Anteil eines Vierecks, der in der Maske liegt (Abtastung im Raster)
  function maskFill(W, H, m, q) {
    const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys))), st = Math.max(1, Math.round(Math.sqrt((x1 - x0) * (y1 - y0) / 6000)));
    let n = 0, hit = 0;
    for (let y = y0; y <= y1; y += st) for (let x = x0; x <= x1; x += st) {
      let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = q[i], [xj, yj] = q[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
      if (c) { n++; hit += m[y * W + x]; }
    }
    return n ? hit / n : 0;
  }

  /* Briefkopf nicht abschneiden: Ein randloser farbiger Kopfbalken oder eine durchgehende Linie unter dem Briefkopf sieht für die Papiersuche
     wie die Blattkante aus. Laufen die beiden Seitenkanten des Blatts über eine Kante hinaus gerade weiter und endet dort eine äußere Kante
     (oder der Bildrand), gehört der Streifen zum Blatt → Kante bis dorthin verschieben (je Kante höchstens drei Viertel der gefundenen Seitenlänge). */
  function extend(E, q) {
    q = q.map(p => p.slice());
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], pa = q[(k + 3) % 4], pb = q[(k + 2) % 4];
      const la = Math.hypot(a[0] - pa[0], a[1] - pa[1]) || 1, lb = Math.hypot(b[0] - pb[0], b[1] - pb[1]) || 1;
      const ua = [(a[0] - pa[0]) / la, (a[1] - pa[1]) / la], ub = [(b[0] - pb[0]) / lb, (b[1] - pb[1]) / lb], side = Math.min(la, lb);
      const inImg = p => p[0] >= 0 && p[1] >= 0 && p[0] <= E.W - 1 && p[1] <= E.H - 1, onBorder = p => p[0] < 3 || p[1] < 3 || p[0] > E.W - 4 || p[1] > E.H - 4;
      let best = 0;
      for (let d = 4; d <= side * 0.75; d++) {
        const A = [a[0] + ua[0] * d, a[1] + ua[1] * d], B = [b[0] + ub[0] * d, b[1] + ub[1] * d];
        if (!inImg(A) || !inImg(B)) break;
        // Seitenkanten müssen bis hierher durchgehend weiterlaufen – sonst endet das Blatt (die ersten Punkte an der Ecke sind verwischt)
        if (d <= 12) continue;
        const a2 = [a[0] + ua[0] * 6, a[1] + ua[1] * 6], b2 = [b[0] + ub[0] * 6, b[1] + ub[1] * 6];
        if (segEdge(E, a2, A) < 0.7 || segEdge(E, B, b2) < 0.7) break;
        if (segEdge(E, A, B) >= 0.6 || (onBorder(A) && onBorder(B))) best = d;
      }
      if (best > 12) {
        q[k] = [a[0] + ua[0] * best, a[1] + ua[1] * best];
        q[(k + 1) % 4] = [b[0] + ub[0] * best, b[1] + ub[1] * best];
      }
    }
    return q;
  }

  /* kleinste Fläche (Anteil am Bild) für Kandidaten bzw. das gefundene Blatt: auch Postkarte, Überweisungsträger oder Kassenbon,
     die mit Abstand fotografiert werden (bei kleinen Flächen verlangt camera.js eine sichere Erkennung) */
  const MIN_FRAC = 0.03, MIN_AREA = 0.05;
  /* rgba: Bilddaten W×H. hint: bekannte Ecken (normiert) → nur nachführen (z. B. bei voller Auflösung nach der Live-Erkennung) */
  function findDocument(rgba, W, H, hint) {
    const E = prepare(rgba, W, H), full = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const norm = q => q.map(([x, y]) => [Math.max(0, Math.min(1, x / (W - 1))), Math.max(0, Math.min(1, y / (H - 1)))]);
    const R = Math.max(3, Math.round(0.02 * Math.max(W, H)));
    if (hint) {
      let q = hint.map(([x, y]) => [x * (W - 1), y * (H - 1)]);
      if (E.edgeT > 100) q = order(sideRefine(E, order(q), Math.max(2, R >> 1)));   // Zeitung o. Ä.: Druckmuster würde die Kantensuche ablenken
      else { q = refine(E, q, R); q = refine(E, q, Math.max(2, R >> 1)); }
      const sc = E.edgeT > 100 ? Math.max(support(E, q), 0.9 * sideSupport(E, q)) : support(E, q);
      return { corners: anglesOk(q) ? norm(inset(q, W, H)) : hint, found: true, score: sc };
    }
    const n = W * H, cands = [];
    // Startpunkte: Bildmitte (dort liegt das Blatt fast immer)
    const seeds = []; for (let y = Math.round(H * 0.4); y <= H * 0.6; y += 2) for (let x = Math.round(W * 0.4); x <= W * 0.6; x += 2) seeds.push(y * W + x);
    const cvals = seeds.map(i => E.P[i]).sort((a, b) => a - b), ref = cvals[Math.round(cvals.length * 0.7)];
    // 1) heller als die Otsu-Schwelle (dunkler Untergrund)
    const t = otsu(E.P), m1 = new Uint8Array(n); for (let i = 0; i < n; i++) m1[i] = E.P[i] > t ? 1 : 0;
    cands.push(largest(W, H, m1));
    // 2) ähnlich hell wie die Bildmitte (Untergrund mit wenig Kontrast)
    for (const tol of [18, 32, 50]) cands.push(grow(W, H, seeds, i => Math.abs(E.P[i] - ref) < tol));
    // 3) von Kanten begrenzte Fläche (weißes Blatt auf hellem Tisch)
    cands.push(grow(W, H, seeds, i => E.mag[i] < E.edgeT * 0.8 && E.P[i] > ref - 70));
    /* 4) gleicher Farbton wie die Bildmitte (Farbanteile r/(r+g+b), g/(r+g+b) – ändern sich im Schatten nicht): Der Schatten von Handy oder Arm
       quer über dem Blatt teilt es nach der Helligkeit in zwei Teile, nach dem Farbton nicht. Hilft auf farbigem Untergrund (Holztisch). */
    {
      const ch = new Float32Array(2 * n), lum = new Float32Array(n);
      for (let i = 0, j = 0; i < n; i++, j += 4) { const s = rgba[j] + rgba[j + 1] + rgba[j + 2] + 1; ch[2 * i] = rgba[j] / s; ch[2 * i + 1] = rgba[j + 1] / s; lum[i] = s / 3; }
      const med = k => seeds.map(i => ch[2 * i + k]).sort((a, b) => a - b)[seeds.length >> 1], r0 = med(0), g0 = med(1);
      const m4 = new Uint8Array(n); for (let i = 0; i < n; i++) m4[i] = lum[i] > 45 && Math.abs(ch[2 * i] - r0) < 0.02 && Math.abs(ch[2 * i + 1] - g0) < 0.02 ? 1 : 0;
      cands.push(largest(W, H, m4));
    }
    // Alle Flächen zusammen: ein Schatten quer über dem Blatt teilt es in zwei Flächen, das ganze Blatt ist dann in keiner einzelnen voll enthalten
    const uni = new Uint8Array(n); for (const c of cands) { const frac = c.n / n; if (frac >= MIN_FRAC && frac <= 0.985) for (let i = 0; i < n; i++) uni[i] |= c.m[i]; }
    cands.push(largest(W, H, uni));   // … deshalb auch die Vereinigung als eigener Kandidat
    let best = null;
    // Mehrere Kandidaten liefern oft dasselbe Viereck: Nachführen und Kantenprüfung nur einmal je Viereck (Live-Erkennung auf älteren Handys)
    const seen = new Map(), key = q => q.map(p => Math.round(p[0] / 2) + ',' + Math.round(p[1] / 2)).join(';');
    for (const c of cands) {
      const frac = c.n / n; if (frac < MIN_FRAC || frac > 0.985) continue;
      const qs = maskQuad(W, H, c.m); if (!qs) continue;
      for (const q0 of qs) {
        const k0 = key(q0);
        let v = seen.get(k0);
        if (!v) {
          let q = order(refine(E, q0, R)); q = order(refine(E, q, Math.max(2, R >> 1)));
          const A = area(q) / n;
          // Liegen drei Kanten auf dem Bildrand, ist nur eine echte Kante zu sehen (Schattenstreifen, Tischkante, leerer Tisch) – kein Blatt
          const bad = A < MIN_AREA || A > 0.985 || !anglesOk(q) || q.filter((p, k) => [p, q[(k + 1) % 4]].every(r => r[0] < 3 || r[1] < 3 || r[0] > W - 4 || r[1] > H - 4)).length >= 3;
          v = bad ? { bad } : { q, A, sup: E.edgeT > 100 ? Math.max(support(E, q), 0.9 * sideSupport(E, q)) : support(E, q) };
          seen.set(k0, v);
        }
        if (v.bad) continue;
        const { q, A } = v;
        // Füllgrad: Anteil der Maske im Viereck (ohne Löcher durch Schrift → großzügig); die Vereinigung aller Flächen nur bei Bedarf zählen
        let fill = Math.min(1, c.n / (area(q) || 1));
        if (fill <= 0.55) fill = Math.max(fill, v.uf ??= maskFill(W, H, uni, q));
        const pre = v.sup * (fill > 0.55 ? 1 : fill / 0.55);
        if (best && pre <= best.score + 0.01) continue;   // kann nicht gewinnen – Schattenprüfung sparen
        // Kanten, die über die Ecken hinaus weiterlaufen, sind Schatten- oder Tischkanten → abwerten
        const th = v.th ??= throughEdges(E, q), sc = pre * 0.6 ** th;
        if (!best || sc > best.score + 0.01) best = { q, score: sc, fill, area: A, th };
      }
    }
    if (!best || best.score < 0.4) return { corners: full, found: false, score: best ? best.score : 0, shadow: !!best?.th };
    // Bestes Ergebnis wird von einer Schattenkante begrenzt: lieber nicht erkannt (Hinweis in der Kamera) als falsch zugeschnitten
    if (best.th) return { corners: full, found: false, score: best.score, shadow: true };
    if (E.edgeT > 100) best = { ...best, q: order(sideRefine(E, best.q, Math.max(2, R >> 1))) };   // Zeitung o. Ä. als Unterlage
    const ext = order(extend(E, best.q));
    if (ext.some((p, i) => Math.hypot(p[0] - best.q[i][0], p[1] - best.q[i][1]) > 2)) {
      const r = order(refine(E, ext, Math.max(2, R >> 1))), A = area(r) / n;
      if (A <= 0.985 && anglesOk(r)) best = { ...best, q: r, area: A, fill: Math.min(1, best.fill * best.area / A) };
    }
    return { corners: norm(inset(best.q, W, H)), found: true, score: best.score, fill: Math.max(best.fill, Math.min(1, best.score + 0.25)), area: best.area };
  }
  /* Foto auf dem Scannerglas: Untergrund = Farbe am Bildrand (Deckel, meist weiß); das Foto ist die größte zusammenhängende Fläche,
     die sich davon abhebt – egal wo sie liegt (Fotos liegen oft in einer Ecke). photoLike: viele Mitteltöne, wenig Papierweiß
     (Briefe sind überwiegend weiß mit dunkler Schrift). → { corners, found, area, photoLike } */
  function findPhoto(rgba, W, H) {
    const n = W * H, full = [[0, 0], [1, 0], [1, 1], [0, 1]], band = Math.max(2, Math.round(Math.min(W, H) * 0.01));
    const rs = [], gs = [], bs = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (x >= band && x < W - band && y >= band && y < H - band) continue;
      const j = (y * W + x) * 4; rs.push(rgba[j]); gs.push(rgba[j + 1]); bs.push(rgba[j + 2]);
    }
    const med = a => a.sort((p, q) => p - q)[a.length >> 1], br = med(rs), bgc = med(gs), bb = med(bs);
    const lum = j => rgba[j] * 0.299 + rgba[j + 1] * 0.587 + rgba[j + 2] * 0.114;
    const tone = inside => {   // Anteil Mitteltöne und Papierweiß
      let k = 0, mid = 0, white = 0;
      for (let i = 0, j = 0; i < n; i++, j += 4) { if (inside && !inside[i]) continue; k++; const l = lum(j); if (l >= 225) white++; else if (l > 40) mid++; }
      return k ? { mid: mid / k, white: white / k } : { mid: 0, white: 1 };
    };
    const like = t => t.mid > 0.5 && t.white < 0.35;
    const m = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) m[i] = Math.abs(rgba[j] - br) + Math.abs(rgba[j + 1] - bgc) + Math.abs(rgba[j + 2] - bb) > 36 ? 1 : 0;
    const c = largest(W, H, m), frac = c.n / n;
    if (frac > 0.01 && frac < 0.97) {
      const qs = maskQuad(W, H, c.m);
      let best = null;
      for (let q of qs || []) { q = order(q); const A = area(q) / n; if (A < 0.01 || A > 0.97 || !anglesOk(q, 60, 120)) continue; if (!best || A > best.A) best = { q, A }; }
      if (best && c.n / (area(best.q) || 1) > 0.8) {   // die Fläche füllt das Viereck fast ganz – ein rechteckiges Foto, kein Text
        // Foto auf dem Glas: außerhalb liegt nur der Deckel. Steht dort Schrift, ist es ein Dokument mit Bild
        let outN = 0, ink = 0; for (let i = 0, j = 0; i < n; i++, j += 4) { if (c.m[i]) continue; outN++; if (lum(j) < 120) ink++; }
        const norm = q => q.map(([x, y]) => [Math.max(0, Math.min(1, x / (W - 1))), Math.max(0, Math.min(1, y / (H - 1)))]);
        // clean: außerhalb der Fläche keine Schrift – sie liegt allein auf dem Glas (Karte, Ausweis, Foto; Meldung 2026-0015)
        return { corners: norm(inset(best.q, W, H)), found: true, area: best.A, photoLike: like(tone(c.m)) && ink / (outN || 1) < 0.004, clean: ink / (outN || 1) < 0.004 };
      }
    }
    return { corners: full, found: false, area: 1, photoLike: like(tone(null)) };   // randloses Foto oder Dokument
  }
  // Ecken minimal nach innen ziehen, damit kein Untergrund-Streifen am Rand bleibt
  function inset(q, W, H) {
    const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4, d = 0.0025 * Math.hypot(W, H) + 0.6;
    return q.map(([x, y]) => { const l = Math.hypot(cx - x, cy - y) || 1; return [x + (cx - x) / l * d, y + (cy - y) / l * d]; });
  }

  /* Tabellenlinien vor der Texterkennung entfernen (nur in einer Arbeitskopie): Tesseract hält Rahmenlinien für Zeichen („|“, „[“, „_“)
     und lässt Zellen daneben aus. Lange, dünne waagrechte und senkrechte Striche werden weiß; dicke Balken (z. B. weiße Schrift auf
     schwarzem Grund) und Schrift bleiben. rgba wird verändert. → Anzahl entfernter Pixel */
  function removeLines(rgba, W, H, { minH = Math.max(40, Math.round(W * 0.06)), minV = Math.max(30, Math.round(H * 0.025)), thick = Math.max(3, Math.round(Math.min(W, H) * 0.004)) } = {}) {
    const n = W * H, dark = new Uint8Array(n);
    for (let i = 0, o = 0; i < n; i++, o += 4) dark[i] = rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114 < 185 ? 1 : 0;   // auch hellgraue, geglättete Linien
    const mark = new Uint8Array(n);   // 1 = Teil einer langen waagrechten, 2 = senkrechten Linie
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      if (!dark[y * W + x]) { x++; continue; }
      let e = x; while (e < W && dark[y * W + e]) e++;
      if (e - x >= minH) for (let k = x; k < e; k++) mark[y * W + k] |= 1;
      x = e;
    }
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) {
      if (!dark[y * W + x]) { y++; continue; }
      let e = y; while (e < H && dark[e * W + x]) e++;
      if (e - y >= minV) for (let k = y; k < e; k++) mark[k * W + x] |= 2;
      y = e;
    }
    // nur dünne Linien: Dicke quer zur Linie höchstens „thick“ Pixel
    let removed = 0;
    const gone = new Uint8Array(n);
    const clear = i => { const o = i * 4; rgba[o] = rgba[o + 1] = rgba[o + 2] = 255; gone[i] = 1; removed++; };
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) {   // waagrechte Linien: senkrechte Ausdehnung der Markierung
      if (!(mark[y * W + x] & 1)) { y++; continue; }
      let e = y; while (e < H && mark[e * W + x] & 1) e++;
      if (e - y <= thick) for (let k = y; k < e; k++) clear(k * W + x);
      y = e;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {   // senkrechte Linien: waagrechte Ausdehnung
      if (!(mark[y * W + x] & 2)) { x++; continue; }
      let e = x; while (e < W && mark[y * W + e] & 2) e++;
      if (e - x <= thick) for (let k = x; k < e; k++) if (rgba[(y * W + k) * 4] !== 255 || rgba[(y * W + k) * 4 + 1] !== 255) clear(y * W + k);
      x = e;
    }
    // hellgraue Kantenpixel der Kantenglättung neben entfernten Linien (sonst liest Tesseract dort „C“ oder „l“); dunkle Schrift bleibt
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!gone[y * W + x]) continue;
      for (const [dx, dy] of [[1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, 2], [0, -1], [0, -2]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X, o = j * 4; if (gone[j]) continue;
        if (rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114 >= 150) { rgba[o] = rgba[o + 1] = rgba[o + 2] = 255; }
      }
    }
    return removed;
  }

  /* Abbildungen auf einer Seite finden (Fotos, Logos, Grafiken) – für Alternativtexte in barrierefreien PDFs.
     Bildartige Pixel = farbig oder mittleres Grau; Flächen der erkannten Wörter (words: [{x,y,w,h}] 0…1) zählen nicht.
     → [{ x, y, w, h }] (0…1), größte zuerst, höchstens max */
  function findFigures(rgba, W, H, words = [], { minArea = 0.004, max = 8 } = {}) {
    const n = W * H, m = new Uint8Array(n), hist = new Uint32Array(256);
    for (let o = 0; o < n * 4; o += 16) hist[Math.round(rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114)]++;
    let paper = 255; for (let acc = 0, k = 255; k >= 0; k--) { acc += hist[k]; if (acc > n / 4 * 0.4) { paper = k; break; } }   // Papierhelligkeit (graues Recyclingpapier, Scan)
    const hi = Math.min(215, paper - 35);
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (r * 0.299 + g * 0.587 + b * 0.114);
      m[i] = (mx - mn > 40 && mx > 60) || (l > 40 && l < hi) ? 1 : 0;   // Farbe oder Grauton (Schrift ist nach der Kantenglättung fast nur Schwarz/Weiß)
    }
    // Wörter ausblenden (mit etwas Rand)
    for (const w of words) {
      const x0 = Math.max(0, Math.floor((w.x - 0.004) * W)), x1 = Math.min(W, Math.ceil((w.x + w.w + 0.004) * W));
      const y0 = Math.max(0, Math.floor((w.y - 0.004) * H)), y1 = Math.min(H, Math.ceil((w.y + w.h + 0.004) * H));
      for (let y = y0; y < y1; y++) m.fill(0, y * W + x0, y * W + x1);
    }
    // grob rastern (Zellen 1 % der Breite), damit Fotos mit hellen Stellen eine Fläche bleiben
    const cs = Math.max(2, Math.round(W / 100)), gw = Math.ceil(W / cs), gh = Math.ceil(H / cs), cell = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      let c = 0, t = 0;
      for (let y = gy * cs; y < Math.min(H, (gy + 1) * cs); y++) for (let x = gx * cs; x < Math.min(W, (gx + 1) * cs); x++) { t++; c += m[y * W + x]; }
      cell[gy * gw + gx] = c > t * 0.15 ? 1 : 0;
    }
    // zusammenhängende Flächen (8er-Nachbarschaft, eine Zelle Lücke erlaubt)
    const seen = new Uint8Array(gw * gh), out = [];
    for (let s = 0; s < cell.length; s++) {
      if (!cell[s] || seen[s]) continue;
      const st = [s]; seen[s] = 1; let x0 = gw, y0 = gh, x1 = -1, y1 = -1, cnt = 0;
      while (st.length) {
        const c = st.pop(), cx = c % gw, cy = (c - cx) / gw; cnt++;
        x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = cx + dx, ny = cy + dy, k = ny * gw + nx;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && cell[k] && !seen[k]) { seen[k] = 1; st.push(k); }
        }
      }
      const f = { x: x0 * cs / W, y: y0 * cs / H, w: Math.min(W, (x1 + 1) * cs) / W - x0 * cs / W, h: Math.min(H, (y1 + 1) * cs) / H - y0 * cs / H };
      // genug Fläche, nicht nur ein Strich (Linien, Rahmen), ausreichend gefüllt
      if (f.w * f.h >= minArea && f.w > 0.03 && f.h > 0.02 && cnt / ((x1 - x0 + 1) * (y1 - y0 + 1)) > 0.3) out.push(f);
    }
    return out.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, max);
  }

  const api = { findDocument, findPhoto, order, area, anglesOk, removeLines, findFigures, _intern: { prepare, segEdge, extend } };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DocDetect = api;
})(typeof self !== 'undefined' ? self : this);
