// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Bildverarbeitung für Scans und Handyfotos: Aufbereitung, Geraderichten, Kantenerkennung, Entzerren, Leerseiten. */
(function (root) {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // im Worker (js/compactw.js) gibt es kein document – dort OffscreenCanvas
  function canvas(w, h) { if (typeof document === 'undefined') return new OffscreenCanvas(Math.max(1, w), Math.max(1, h)); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function scaled(src, maxSide) {
    const s = Math.min(1, maxSide / Math.max(src.width, src.height));
    const c = canvas(Math.max(1, Math.round(src.width * s)), Math.max(1, Math.round(src.height * s)));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  /* Bildpunkte lesen, höchstens maxSide groß. Passt das Bild schon, ohne Kopie; sonst die verkleinerte Zwischenfläche sofort freigeben –
     Safari (iPhone) gibt Canvas-Speicher sonst erst spät frei und meldet bei vollem Speicher „InvalidStateError“ (Live-Erkennung alle 150 ms). */
  function pixels(src, maxSide) {
    if (src.getContext && Math.max(src.width, src.height) <= maxSide) return { d: src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data, W: src.width, H: src.height };
    const s = scaled(src, maxSide), W = s.width, H = s.height, d = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    s.width = 0; s.height = 0;
    return { d, W, H };
  }
  function grayData(c) {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    const g = new Uint8Array(c.width * c.height);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0;
    return g;
  }

  function otsu(hist, n) {
    let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
    let sumB = 0, wB = 0, best = 0, t = 128;
    for (let v = 0; v < 256; v++) {
      wB += hist[v]; if (!wB) continue; const wF = n - wB; if (!wF) break;
      sumB += v * hist[v]; const mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) ** 2;
      if (between > best) { best = between; t = v; }
    }
    return t;
  }

  /* Farbige Inhalte (Logo, Stempel, Unterschrift in Blau)? → dann Farbe erhalten */
  function isColorful(src) {
    const { d, W, H } = pixels(src, 400);
    return colorfulData(d, W, H);
  }
  /* Farbseite? Viele farbige Punkte – oder eine kleine, dichte Farbfläche wie ein Firmenlogo im Briefkopf (vorher ging ein kleines Logo
     unter 0,3 % der Fläche als Graustufen-Seite durch und wurde blass). Verstreute Farbsäume vom Kamerarauschen zählen nicht. */
  function colorfulData(d, W, H) {
    const cs = 6, cw = Math.ceil(W / cs), cells = new Uint16Array(cw * Math.ceil(H / cs));
    let colored = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4, r = d[j], g = d[j + 1], b = d[j + 2], l = r * 0.299 + g * 0.587 + b * 0.114;
      if (Math.max(r, g, b) - Math.min(r, g, b) > 50 && l > 30 && l < 235) { colored++; cells[((y / cs) | 0) * cw + ((x / cs) | 0)]++; }
    }
    if (colored / (W * H) > 0.003) return true;
    let dense = 0; for (const c of cells) if (c >= cs * cs * 0.5) dense++;
    return dense >= 4;
  }
  /* Bildseite (Titelbild, Plakat, Fotoseite – Meldung 2026-0013): kaum Papierfläche. „Papier“ = so hell wie das 95. Perzentil der
     Helligkeit (−30); bei Briefen sind das 50–100 % der Punkte (Messkorpus beispiel/, tests/ocr-korpus), beim Titelbild ~17 %, beim
     dunklen Plakat ~23 %. Solche Seiten bleiben unverändert – die Papier-weiß-Aufbereitung würde Fotos ausbleichen und QR-Codes zerstören. */
  function isPictorial(src) { const { d, W, H } = pixels(src, 400); return pictorialData(d, W, H); }
  function pictorialData(d, W, H) {
    const n = W * H, hist = new Uint32Array(256);
    for (let j = 0; j < d.length; j += 4) hist[(d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0]++;
    const pct = q => { let acc = 0; for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= n * q) return v; return 255; };
    const P = pct(0.95), med = pct(0.5); let paper = 0;
    for (let v = Math.max(0, P - 30); v < 256; v++) paper += hist[v];
    return paper / n < 0.35 && med < P - 40;
  }
  /* Farbige Karte allein auf dem Scannerglas (Führerschein, Ausweis, Versichertenkarte, Foto – Meldung 2026-0015): Die Seite ist fast nur
     Deckel-Weiß, deshalb sah sie wie ein Brief aus, und „Papier weiß“ bleichte die zarten Sicherheitsfarben aus. Erkannt über die
     Foto-Suche (rechteckige Fläche, die sich vom Deckel abhebt, außerhalb keine Schrift), höchstens 60 % der Seite, innen Mitteltöne
     (Pastell-Sicherheitsdruck, Passbild) oder farbig – ein fast weißer Kassenbon wird weiter aufbereitet. */
  function isCardOnGlass(src) {
    if (typeof DocDetect === 'undefined' || !DocDetect.findPhoto) return false;
    const { d, W, H } = pixels(src, 600);
    return cardData(d, W, H);
  }
  function cardData(d, W, H) {
    const f = DocDetect.findPhoto(d, W, H);
    return !!(f.found && f.clean && f.area < 0.6 && (f.photoLike || colorfulData(d, W, H)));   // Mitteltöne statt Papierweiß, oder farbig
  }
  /* Digital erzeugtes Bild (Grafik, Logo, Bildschirmfoto – Meldung 2026-0009)? Glatte Farbflächen: In den Mitteltönen gleicht ein Punkt
     meist exakt seinem rechten Nachbarn (Grafik 0,99, Bildschirmfoto 0,92), bei Scans und Fotos verhindert das Rauschen das (0,01–0,17).
     d: RGBA-Zeilen in Originalauflösung (jede 8. Zeile genügt). */
  function digitalData(d, W, H) {
    let cnt = 0, eq = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) {
      const j = (y * W + x) * 4, l = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
      if (l < 15 || l > 240) continue;
      cnt++; if (d[j] === d[j + 4] && d[j + 1] === d[j + 5] && d[j + 2] === d[j + 6]) eq++;
    }
    return cnt >= 2000 && eq / cnt >= 0.6;
  }
  function isDigital(src) {
    const ctx = src.getContext('2d', { willReadFrequently: true }), W = src.width, rows = [];
    for (let y = 0; y < src.height; y += 8) rows.push(ctx.getImageData(0, y, W, 1).data);
    const d = new Uint8ClampedArray(rows.length * W * 4); rows.forEach((r, i) => d.set(r, i * W * 4));
    return digitalData(d, W, rows.length);
  }

  /* Reiner Text (Schwarzweiß-Dokument)? Fast nur Papierweiß und dunkle Schrift – Grautöne nur an den Buchstabenkanten.
     Graue Flächen, Schattierungen oder Schwarzweiß-Bilder bringen viele Mitteltöne → Graustufen-Dokument. */
  function isBilevel(src) {
    const s = scaled(src, 700), g = grayData(s), n = g.length, hist = new Uint32Array(256); for (const v of g) hist[v]++;
    let acc = 0, paper = 255; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.6) { paper = v; break; } }
    // Schrift: deutlich weniger Grautöne als Schwarz (nur Kanten); hellgraue Flächen (Schattierung, Tabellenköpfe) würden als Schwarzweiß verloren gehen
    const darkT = Math.min(110, paper - 80), midHi = paper - 40, lightLo = paper - 38, lightHi = paper - 14;
    let dark = 0, mid = 0, light = 0;
    for (let v = 0; v < 256; v++) { if (v < darkT) dark += hist[v]; else if (v < midHi) mid += hist[v]; if (v >= lightLo && v < lightHi) light += hist[v]; }
    return paper > 150 && dark > n * 0.002 && mid < dark * 0.8 && light / n < 0.04;
  }

  // Maximum über die Nachbarn (Schrift-Lücken schließen), dann glätten
  function backdrop(sm, sw, sh) {
    const mx = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { let m = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < sh && xx >= 0 && xx < sw && sm[yy * sw + xx] > m) m = sm[yy * sw + xx]; } mx[y * sw + x] = m; }
    const bl = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { let s = 0, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < sh && xx >= 0 && xx < sw) { s += mx[yy * sw + xx]; n++; } } bl[y * sw + x] = s / n; }
    return bl;
  }

  /* Papierhintergrund schätzen und herausrechnen (Schatten, Lichtverlauf bei Handyfotos):
     grob verkleinern, Schrift per Maximum-Filter entfernen, weich vergrößern; Pixel / Hintergrund → Papier wird gleichmäßig hell */
  function flatten(g, W, H) {
    const k = Math.max(8, Math.round(Math.max(W, H) / 64)), sw = Math.ceil(W / k), sh = Math.ceil(H / k), sm = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let m = 0; const y1 = Math.min(H, (y + 1) * k), x1 = Math.min(W, (x + 1) * k);
      for (let yy = y * k; yy < y1; yy += 2) for (let xx = x * k; xx < x1; xx += 2) { const v = g[yy * W + xx]; if (v > m) m = v; }
      sm[y * sw + x] = m;
    }
    const bl = backdrop(sm, sw, sh), out = new Uint8ClampedArray(W * H);
    for (let y = 0; y < H; y++) {
      const fy = Math.min(sh - 1.001, Math.max(0, y / k - 0.5)), y0 = fy | 0, ty = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = Math.min(sw - 1.001, Math.max(0, x / k - 0.5)), x0 = fx | 0, tx = fx - x0, i = y0 * sw + x0;
        const b = (bl[i] * (1 - tx) + bl[i + 1] * tx) * (1 - ty) + (bl[i + sw] * (1 - tx) + bl[i + sw + 1] * tx) * ty;
        out[y * W + x] = b > 40 ? g[y * W + x] * 250 / b : g[y * W + x];
      }
    }
    return out;
  }
  /* Wie flatten, aber für Farbseiten: Licht nur aus grauen, hellen Papierflächen schätzen, die Lücken (Logos, Bilder) von den Nachbarn füllen,
     alle drei Kanäle gleich aufhellen. Farbiges Papier oder zu wenig Papierfläche: keine Änderung (false). */
  function colorFlatten(d, W, H) {
    const k = Math.max(8, Math.round(Math.max(W, H) / 64)), sw = Math.ceil(W / k), sh = Math.ceil(H / k), sm = new Float32Array(sw * sh), vals = [];
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let m = 0, grey = 0, all = 0; const y1 = Math.min(H, (y + 1) * k), x1 = Math.min(W, (x + 1) * k);
      for (let yy = y * k; yy < y1; yy += 2) for (let xx = x * k; xx < x1; xx += 2) {
        const j = (yy * W + xx) * 4, r = d[j], g = d[j + 1], b = d[j + 2]; all++;
        if (Math.max(r, g, b) - Math.min(r, g, b) < 28) { grey++; const v = r * 0.299 + g * 0.587 + b * 0.114; if (v > m) m = v; }
      }
      if (grey >= all * 0.25) { sm[y * sw + x] = m; vals.push(m); }
    }
    if (vals.length < sw * sh * 0.3) return false;
    const floor = vals.sort((a, b) => a - b)[Math.floor(vals.length * 0.9)] * 0.45;
    for (let i = 0; i < sm.length; i++) if (sm[i] < floor) sm[i] = 0;
    for (let open = true; open;) {
      open = false; const prev = sm.slice();
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        if (prev[y * sw + x]) continue;
        let s = 0, n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < sw && yy < sh && prev[yy * sw + xx]) { s += prev[yy * sw + xx]; n++; } }
        if (n) sm[y * sw + x] = s / n; else open = true;
      }
    }
    const bl = backdrop(sm, sw, sh);
    for (let y = 0; y < H; y++) {
      const fy = Math.min(sh - 1.001, Math.max(0, y / k - 0.5)), y0 = fy | 0, ty = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = Math.min(sw - 1.001, Math.max(0, x / k - 0.5)), x0 = fx | 0, tx = fx - x0, i = y0 * sw + x0, j = (y * W + x) * 4;
        const b = (bl[i] * (1 - tx) + bl[i + 1] * tx) * (1 - ty) + (bl[i + sw] * (1 - tx) + bl[i + sw + 1] * tx) * ty, gain = Math.min(3, 250 / b);
        d[j] = Math.min(255, d[j] * gain); d[j + 1] = Math.min(255, d[j + 1] * gain); d[j + 2] = Math.min(255, d[j + 2] * gain);
      }
    }
    return true;
  }

  /* Lochung finden: dunkle, runde, gefüllte Flecken am Blattrand. Es zählen nur mindestens zwei gleich große, auf einer Linie am selben Rand –
     so bleiben einzelne Punkte und Logos unberührt. d: RGBA. → [{ x, y, r }] in Pixeln */
  function findHoles(d, W, H) {
    const S = Math.min(W, H), L = Math.max(W, H), st = Math.max(1, Math.floor(S / 700)), w = Math.floor(W / st), h = Math.floor(H / st), band = 0.1 * S / st;
    const lum = (x, y) => { const j = (y * st * W + x * st) * 4; return d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114; };
    const hist = new Uint32Array(256); let n = 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { hist[lum(x, y) | 0]++; n++; }
    let paper = 0; for (let acc = 0; paper < 255 && (acc += hist[paper]) < n * 0.55;) paper++;
    const thr = paper * 0.6, seen = new Uint8Array(w * h), blobs = [];
    const inBand = (x, y) => x < band || y < band || x >= w - band || y >= h - band;
    for (let y0 = 0; y0 < h; y0++) for (let x0 = 0; x0 < w; x0++) {
      if (seen[y0 * w + x0] || !inBand(x0, y0) || lum(x0, y0) >= thr) continue;
      let a = x0, b = x0, c = y0, e = y0, count = 0; const stack = [y0 * w + x0]; seen[stack[0]] = 1;
      while (stack.length) {
        const i = stack.pop(), x = i % w, y = (i - x) / w; count++;
        if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y;
        for (const [xx, yy] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (xx >= 0 && yy >= 0 && xx < w && yy < h && !seen[yy * w + xx] && inBand(xx, yy) && lum(xx, yy) < thr) { seen[yy * w + xx] = 1; stack.push(yy * w + xx); }
      }
      const bw = b - a + 1, bh = e - c + 1, dia = Math.max(bw, bh);
      if (a === 0 || c === 0 || b === w - 1 || e === h - 1 || dia * st < 0.018 * S || dia * st > 0.05 * S || dia / Math.min(bw, bh) > 1.3 || count / (bw * bh) < 0.68) continue;
      const cx = (a + b + 1) / 2, cy = (c + e + 1) / 2, r = dia / 2;
      let light = 0; for (let t = 0; t < 16; t++) { const x = Math.round(cx + Math.cos(t * Math.PI / 8) * r * 1.5), y = Math.round(cy + Math.sin(t * Math.PI / 8) * r * 1.5); if (x >= 0 && y >= 0 && x < w && y < h && lum(x, y) >= thr) light++; }
      if (light >= 14) blobs.push({ x: cx * st, y: cy * st, r: r * st });
    }
    const out = new Set(), sides = [b => b.x < 0.1 * S, b => b.x >= W - 0.1 * S, b => b.y < 0.1 * S, b => b.y >= H - 0.1 * S];
    sides.forEach((on, s) => {
      // Richtung Blattmitte muss neben dem Fleck Papier liegen: Aufzählungspunkte haben dort ihren Text
      const clear = b => { for (let q = 1.5; q <= 3.5; q += 0.25) for (let t = -1; t <= 1; t += 0.25) { const u = q * b.r * (s % 2 ? -1 : 1), v = t * b.r, x = Math.round((b.x + (s < 2 ? u : v)) / st), y = Math.round((b.y + (s < 2 ? v : u)) / st); if (x >= 0 && y >= 0 && x < w && y < h && lum(x, y) < thr) return false; } return true; };
      const list = blobs.filter(b => on(b) && clear(b)), vert = s < 2;
      for (const p of list) for (const q of list) {
        if (p === q) continue;
        const across = vert ? Math.abs(p.x - q.x) : Math.abs(p.y - q.y), along = vert ? Math.abs(p.y - q.y) : Math.abs(p.x - q.x);
        if (across < 0.015 * S && along > 0.15 * L && Math.max(p.r, q.r) / Math.min(p.r, q.r) < 1.3) { out.add(p); out.add(q); }
      }
    });
    return [...out];
  }
  // Lochung mit der Papierfarbe aus dem Ring darum füllen
  function fillHoles(d, W, H, holes) {
    for (const { x, y, r } of holes) {
      const c = [0, 0, 0]; let n = 0;
      for (let t = 0; t < 32; t++) { const xx = Math.round(x + Math.cos(t * Math.PI / 16) * r * 1.6), yy = Math.round(y + Math.sin(t * Math.PI / 16) * r * 1.6); if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = (yy * W + xx) * 4; c[0] += d[j]; c[1] += d[j + 1]; c[2] += d[j + 2]; n++; }
      if (!n) continue;
      const R = r * 1.3, y1 = Math.min(H - 1, Math.ceil(y + R)), x1 = Math.min(W - 1, Math.ceil(x + R));
      for (let yy = Math.max(0, Math.floor(y - R)); yy <= y1; yy++) for (let xx = Math.max(0, Math.floor(x - R)); xx <= x1; xx++) {
        if ((xx - x) ** 2 + (yy - y) ** 2 > R * R) continue;
        const j = (yy * W + xx) * 4; d[j] = c[0] / n; d[j + 1] = c[1] / n; d[j + 2] = c[2] / n;
      }
    }
    return holes.length;
  }
  /* Grauen Scannerrand entfernen: nur graue Streifen, die am äußersten Pixel beginnen, schmal bleiben (max. 1,5 % der kurzen Seite) und
     auf mindestens 30 % der Kantenlänge vorkommen. Farbige oder breite Randstreifen gehören zum Dokument und bleiben. */
  function cleanEdges(d, W, H) {
    const depth = Math.max(2, Math.round(Math.min(W, H) * 0.015));
    const at = [(p, q) => q * W + p, (p, q) => (H - 1 - q) * W + p, (p, q) => p * W + q, (p, q) => p * W + W - 1 - q];
    let cleaned = 0;
    at.forEach((idx, s) => {
      const len = s < 2 ? W : H, runs = new Uint16Array(len); let hit = 0;
      for (let p = 0; p < len; p++) {
        let q = 0;
        for (; q < depth; q++) { const j = idx(p, q) * 4, r = d[j], g = d[j + 1], b = d[j + 2]; if (Math.max(r, g, b) - Math.min(r, g, b) >= 40 || r * 0.299 + g * 0.587 + b * 0.114 >= 225) break; }
        if (q > 0 && q < depth) { runs[p] = q; hit++; }
      }
      if (hit < len * 0.3) return;
      cleaned++;
      for (let p = 0; p < len; p++) for (let q = 0; q < runs[p]; q++) { const j = idx(p, q) * 4; d[j] = d[j + 1] = d[j + 2] = 255; }
    });
    return cleaned;
  }

  // Leicht nachschärfen (unscharfe Handyfotos): v + a·(v − Mittel 3×3)
  function sharpen(g, W, H, a = 0.6) {
    const out = new Uint8ClampedArray(g.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { out[i] = g[i]; continue; }
      const m = (g[i - W - 1] + g[i - W] + g[i - W + 1] + g[i - 1] + g[i] + g[i + 1] + g[i + W - 1] + g[i + W] + g[i + W + 1]) / 9;
      out[i] = g[i] + a * (g[i] - m);
    }
    return out;
  }

  /* Tonwertkurve für Farbseiten: Graues (Papier, Schrift, Durchscheinen) je Kanal wie bisher; farbige Punkte (Logo, Stempel, Briefkopf)
     nur in der Helligkeit verschieben und höchstens 40 % zum Weiß hin aufhellen – sonst bleicht ein hellblaues oder gelbes Logo aus. */
  function colorLut(d, lut) {
    for (let j = 0; j < d.length; j += 4) {
      const r = d[j], g = d[j + 1], b = d[j + 2], ch = Math.max(r, g, b) - Math.min(r, g, b), w = clamp((ch - 25) / 50);
      if (!w) { d[j] = lut[r]; d[j + 1] = lut[g]; d[j + 2] = lut[b]; continue; }
      const l = r * 0.299 + g * 0.587 + b * 0.114, s = Math.min(lut[l | 0], l + 0.4 * (255 - l)) - l;
      d[j] = lut[r] * (1 - w) + (r + s) * w; d[j + 1] = lut[g] * (1 - w) + (g + s) * w; d[j + 2] = lut[b] * (1 - w) + (b + s) * w;
    }
    return d;
  }

  /* Unscharfe Maske mit Kastenfilter (Radius r, Stärke a) – für kleine Handy-Aufnahmen, die vergrößert wurden (Meldung 2026-0022):
     dort ist die Schrift weich und breit, ohne Nachschärfen wird sie nach der Aufbereitung fett und läuft zu. g: Graustufen, W×H. */
  function unsharp(g, W, H, r, a) {
    const t = new Float32Array(W * H), out = new Uint8ClampedArray(W * H);
    for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -r; x < W; x++) { if (x + r < W) s += g[o + x + r]; if (x - r - 1 >= 0) s -= g[o + x - r - 1]; if (x >= 0) t[o + x] = s / (Math.min(W - 1, x + r) - Math.max(0, x - r) + 1); } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += t[(y + r) * W + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * W + x];
      if (y >= 0) { const i = y * W + x, b = s / (Math.min(H - 1, y + r) - Math.max(0, y - r) + 1); out[i] = g[i] + a * (g[i] - b); } } }
    return out;
  }
  /* Whiteboard und Tafel (app-v383): Spiegelungen und ungleiches Licht ausgleichen (Hintergrund → weiß), Stiftfarben kräftig.
     Blasse Marker auf grauem Grund werden so wieder lesbar; Reste von Gewischtem (sehr hell) verschwinden. d: RGBA, wird verändert. */
  function whiteboardData(d, W, H) {
    if (!colorFlatten(d, W, H)) {
      // kaum graue Fläche gefunden: einfache Streckung auf das hellste Prozent
      const hist = new Uint32Array(256); for (let j = 0; j < d.length; j += 4) hist[(d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0]++;
      let acc = 0, top = 255; for (let v = 255; v > 0; v--) { acc += hist[v]; if (acc > d.length / 4 * 0.3) { top = v; break; } }
      const k = 250 / Math.max(60, top); for (let j = 0; j < d.length; j += 4) for (let c = 0; c < 3; c++) d[j + c] = Math.min(255, d[j + c] * k);
    }
    for (let j = 0; j < d.length; j += 4) {
      const r = d[j], g = d[j + 1], b = d[j + 2], l = r * 0.299 + g * 0.587 + b * 0.114;
      if (l > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 40) { d[j] = d[j + 1] = d[j + 2] = 255; continue; }
      // Strich: dunkler und farbiger, sanfter Übergang zum Weiß (keine Treppen an den Rändern)
      const t = clamp((235 - l) / 90), m = (r + g + b) / 3, dk = 1 - 0.35 * t;
      for (let c = 0; c < 3; c++) { const v = d[j + c], s = m + (v - m) * (1 + 0.9 * t); d[j + c] = Math.round(255 * (1 - t) + s * dk * t); }
    }
    return d;
  }

  /* Aufbereitung: document = Papier weiß, Schrift kräftig; colordoc = dasselbe, aber Farben bleiben;
     whiteboard = Tafel/Whiteboard; bw = Otsu-Schwarzweiß; gray; original */
  // up: Vergrößerungsfaktor einer kleinen Aufnahme (ab 2: kräftig nachschärfen, Schrift dünner auslegen – Meldung 2026-0022)
  function enhance(src, mode, up = 1) {
    if (mode === 'whiteboard') {
      const c = canvas(src.width, src.height), ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(src, 0, 0);
      const img = ctx.getImageData(0, 0, c.width, c.height);
      whiteboardData(img.data, c.width, c.height);
      ctx.putImageData(img, 0, 0);
      return c;
    }
    if (mode === 'colordoc') {
      const c = canvas(src.width, src.height), ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(src, 0, 0);
      const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, n = d.length / 4, hist = new Uint32Array(256);
      fillHoles(d, c.width, c.height, findHoles(d, c.width, c.height));
      colorFlatten(d, c.width, c.height);
      for (let j = 0; j < d.length; j += 4) hist[(d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0]++;
      const pct = q => { let acc = 0; const t = n * q; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= t) return v; } return 255; };
      const paper = pct(0.55), lo = Math.min(pct(0.005), paper - 80), t = otsu(hist, n);
      const hi = Math.max(lo + 20, Math.min(paper - 10, t + Math.round((paper - t) * 0.45)));   // Durchscheinen entfernen
      const lut = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) lut[v] = Math.round(Math.pow(clamp((v - lo) / (hi - lo)), 1.3) * 255);
      colorLut(d, lut);
      cleanEdges(d, c.width, c.height);
      ctx.putImageData(img, 0, 0);
      return c;
    }
    const c = canvas(src.width, src.height);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0);
    if (mode === 'original') return c;
    const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, n = d.length / 4;
    if (mode !== 'gray') fillHoles(d, c.width, c.height, findHoles(d, c.width, c.height));
    let g = new Uint8Array(n); const hist = new Uint32Array(256);
    for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0;
    if (mode === 'document' || mode === 'bw') { g = flatten(g, c.width, c.height); if (up >= 2) g = unsharp(g, c.width, c.height, Math.round(2 * up), 2.5); else if (Math.max(c.width, c.height) < 2600) g = sharpen(g, c.width, c.height, 0.5); }
    for (let i = 0; i < n; i++) hist[g[i]]++;
    const lut = new Uint8ClampedArray(256);
    const pct = q => { let acc = 0; const t = n * q; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= t) return v; } return 255; };
    if (mode === 'gray') for (let v = 0; v < 256; v++) lut[v] = v;
    else if (mode === 'document') {
      // Papierhelligkeit = Median; Schwarzpunkt mind. 80 darunter, damit leere Seiten weiß bleiben.
      // Weißpunkt zwischen Schrift (Otsu-Grenze) und Papier: hellgraue, durchscheinende Rückseite wird weiß.
      const paper = pct(0.55), lo = Math.min(pct(0.005), paper - 80), t = otsu(hist, n);
      const hi = Math.max(lo + 20, Math.min(paper - 10, t + Math.round((paper - t) * (up >= 2 ? 0.35 : 0.55))));
      // sanfte Kurve (1,15 statt 1,5): Kantenübergänge bleiben grau, die Schrift wird nicht fett
      for (let v = 0; v < 256; v++) lut[v] = Math.round(Math.pow(clamp((v - lo) / (hi - lo)), 1.15) * 255);
    } else {
      const t = otsu(hist, n);
      for (let v = 0; v < 256; v++) lut[v] = v > t ? 255 : 0;
    }
    for (let i = 0, j = 0; i < n; i++, j += 4) { const v = lut[g[i]]; d[j] = d[j + 1] = d[j + 2] = v; }
    if (mode !== 'gray') cleanEdges(d, c.width, c.height);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function rotate90(src, dir) {
    const c = canvas(src.height, src.width), ctx = c.getContext('2d');
    ctx.translate(c.width / 2, c.height / 2); ctx.rotate(dir * Math.PI / 180); ctx.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  /* Schräglage schätzen (app-v341, Meldung 2026-0005): Projektionsprofil der dunklen Pixel, bewertet nach Postl (Energie der
     Unterschiede benachbarter Profilwerte – scharfe Zeilenkanten zählen, nicht die bloße Menge). Geprüft werden waagerechte UND
     senkrechte Zeilen (quer liegende Seiten, z. B. eine Urkunde im Querformat auf dem Glas). Zuverlässig ist der Winkel nur, wenn
     beide Hälften des Blatts entlang der Zeilen denselben Winkel ergeben – Ränder, Ornamente, Stempel oder Fotos liefern zufällige
     Spitzen und werden so nicht mehr „gerade gezogen“ (vorher wurde ein gerade aufgelegtes Blatt um 3° schief gedreht).
     Ergebnis: { angle (positiv = im Uhrzeigersinn gekippt), vertical (Zeilen senkrecht = Seite quer), ok } */
  function skewInfo(src) {
    const s = scaled(src, 1000), g = grayData(s), W = s.width, H = s.height;
    const hist = new Uint32Array(256); for (const v of g) hist[v]++;
    const t = Math.min(otsu(hist, g.length), 160);
    const xs = [], ys = [];
    const step = Math.max(1, Math.round(Math.sqrt((W * H) / 400000)));
    for (let y = Math.round(H * 0.03); y < H * 0.97; y += step) for (let x = Math.round(W * 0.03); x < W * 0.97; x += step) {
      if (g[y * W + x] < t) { xs.push(x); ys.push(y); }
    }
    if (xs.length < 200 || xs.length > g.length / step / step * 0.45) return { angle: 0, vertical: false, ok: false };   // leer oder Foto ohne Text
    const L = W + H + 2, bins = new Float64Array(L * 2);
    let part = 0;   // 0 = alle Punkte, 1/2 = erste/zweite Hälfte entlang der Zeilen
    const score = (deg, vert) => {
      const a = deg * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a);
      bins.fill(0);
      for (let i = 0; i < xs.length; i++) {
        if (part && ((vert ? ys[i] < H / 2 : xs[i] < W / 2) ? 1 : 2) !== part) continue;
        bins[Math.round(vert ? xs[i] * cs + ys[i] * sn : ys[i] * cs - xs[i] * sn) + L]++;
      }
      let e = 0; for (let k = 1; k < bins.length; k++) { const df = bins[k] - bins[k - 1]; e += df * df; }
      return e;
    };
    const search = vert => {
      let best = 0, bestS = -1;
      for (let d = -6; d <= 6.001; d += 0.25) { const sc = score(d, vert); if (sc > bestS) { bestS = sc; best = d; } }
      const c0 = best;
      for (let d = c0 - 0.25; d <= c0 + 0.25; d += 0.05) { const sc = score(d, vert); if (sc > bestS) { bestS = sc; best = d; } }
      return { deg: Math.round(best * 100) / 100, s: bestS };
    };
    const h = search(false), v = search(true), vertical = v.s > h.s * 1.1, r = vertical ? v : h;
    part = 1; const a1 = search(vertical).deg; part = 2; const a2 = search(vertical).deg; part = 0;
    const ok = Math.abs(a1 - a2) <= 0.35 && Math.abs(r.deg - (a1 + a2) / 2) <= 0.3;
    return { angle: r.deg, vertical, ok };
  }
  /* Schräglage in Grad (positiv = im Uhrzeigersinn gekippt); 0, wenn nicht sicher messbar */
  function estimateSkew(src) {
    const r = skewInfo(src);
    return r.ok ? r.angle : 0;
  }

  function rotateBy(src, deg) {
    const c = canvas(src.width, src.height), ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.translate(c.width / 2, c.height / 2); ctx.rotate(deg * Math.PI / 180);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  /* Gibt geraderichtetes Bild und Winkel zurück; kleine Winkel (< 0,15°) werden ignoriert */
  function deskew(src) {
    const a = estimateSkew(src);
    return Math.abs(a) < 0.15 ? { canvas: src, angle: 0 } : { canvas: rotateBy(src, -a), angle: a };
  }

  /* Papierblatt auf einem Foto finden → 4 Ecken (normiert 0..1, Reihenfolge tl,tr,br,bl). Rechenkern: js/docdetect.js.
     hint: bereits bekannte Ecken (z. B. aus der Live-Erkennung) → nur an den echten Kanten nachführen */
  function detectDocument(src, maxSide = 600, hint) {
    const { d, W, H } = pixels(src, maxSide);
    return DocDetect.findDocument(d, W, H, hint);
  }

  /* Liegt das Blatt vor einem andersartigen Untergrund? (Helligkeit/Farbe außerhalb deutlich anders als das Papier) */
  function hasBackground(src, corners) {
    const { d, W, H } = pixels(src, 240);
    const Q = corners.map(([x, y]) => [x * W, y * H]);
    const inside = (x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = Q[i], [xj, yj] = Q[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    // Papierweiß = 75-%-Wert innen (Schrift zählt nicht), Untergrund = Median außen
    const hi = new Uint32Array(256), ho = new Uint32Array(256); let ni = 0, no = 0, co = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4, r = d[j], g = d[j + 1], b = d[j + 2], l = (r * 0.299 + g * 0.587 + b * 0.114) | 0;
      if (inside(x + 0.5, y + 0.5)) { hi[l]++; ni++; } else { ho[l]++; co += Math.max(r, g, b) - Math.min(r, g, b); no++; }
    }
    if (!ni || no < W * H * 0.04) return false;
    const pct = (h, n, q) => { let a = 0; for (let v = 0; v < 256; v++) { a += h[v]; if (a >= n * q) return v; } return 255; };
    return pct(hi, ni, 0.75) - pct(ho, no, 0.5) > 10 || co / no > 28;
  }

  /* Mehrere ausgerichtete Aufnahmen derselben Seite mitteln: Bildrauschen sinkt (bei 4 Bildern etwa auf die Hälfte),
     Schrift wird klarer. Alle Bilder werden auf die Größe des ersten gebracht. */
  function average(list) {
    if (list.length < 2) return list[0];
    const W = list[0].width, H = list[0].height, sum = new Uint16Array(W * H * 3);
    for (const c of list) {
      let src = c;
      if (c.width !== W || c.height !== H) { src = canvas(W, H); src.getContext('2d').drawImage(c, 0, 0, W, H); }
      const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
      for (let i = 0, j = 0; i < sum.length; i += 3, j += 4) { sum[i] += d[j]; sum[i + 1] += d[j + 1]; sum[i + 2] += d[j + 2]; }
    }
    const out = canvas(W, H), x = out.getContext('2d'), img = x.createImageData(W, H), o = img.data, n = list.length;
    for (let i = 0, j = 0; i < sum.length; i += 3, j += 4) { o[j] = sum[i] / n; o[j + 1] = sum[i + 1] / n; o[j + 2] = sum[i + 2] / n; o[j + 3] = 255; }
    x.putImageData(img, 0, 0);
    return out;
  }

  /* Homographie, die Punkte src[i] auf dst[i] abbildet (je 4 Punkte) */
  function homography(src, dst) {
    const A = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    }
    for (let c = 0; c < 8; c++) {
      let piv = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]];
      for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; }
    }
    const h = A.map((row, i) => row[8] / row[i]);
    return [...h, 1];
  }

  /* Viereck (normierte Ecken tl,tr,br,bl) zu Rechteck entzerren; din: Seitenverhältnis nahe DIN A auf genau DIN A bringen (Briefe) –
     für Fotos aus, sonst würde z. B. 10 × 15 cm verzerrt */
  function warp(src, corners, din = true) {
    const P = corners.map(([x, y]) => [x * src.width, y * src.height]);
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let w = Math.round(Math.max(dist(P[0], P[1]), dist(P[3], P[2])));
    let h = Math.round(Math.max(dist(P[0], P[3]), dist(P[1], P[2])));
    // Perspektive verfälscht das Seitenverhältnis: nahe an DIN A (1 : 1,414) → genau DIN A (Briefe sehen wie gescannt aus)
    const ratio = Math.max(w, h) / Math.min(w, h);
    if (din && Math.abs(ratio - Math.SQRT2) / Math.SQRT2 < 0.12) { if (h >= w) h = Math.round(w * Math.SQRT2); else w = Math.round(h * Math.SQRT2); }
    const k = Math.min(1, 3300 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    const H = homography([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]], P);
    const sd = src.getContext ? src.getContext('2d', { willReadFrequently: true }) : null;
    const srcC = sd ? src : (() => { const c = canvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; })();
    const S = srcC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, srcC.width, srcC.height), sdat = S.data, SW = S.width, SH = S.height;
    const out = canvas(w, h), octx = out.getContext('2d'), O = octx.createImageData(w, h), od = O.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const z = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / z, sy = (H[3] * x + H[4] * y + H[5]) / z;
      const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, o = (y * w + x) * 4;
      if (x0 < 0 || y0 < 0 || x0 >= SW - 1 || y0 >= SH - 1) { od[o] = od[o + 1] = od[o + 2] = 255; od[o + 3] = 255; continue; }
      const i00 = (y0 * SW + x0) * 4, i10 = i00 + 4, i01 = i00 + SW * 4, i11 = i01 + 4;
      for (let ch = 0; ch < 3; ch++) {
        od[o + ch] = (sdat[i00 + ch] * (1 - fx) + sdat[i10 + ch] * fx) * (1 - fy) + (sdat[i01 + ch] * (1 - fx) + sdat[i11 + ch] * fx) * fy;
      }
      od[o + 3] = 255;
    }
    octx.putImageData(O, 0, 0);
    return out;
  }

  /* Anteil dunkler Pixel im Innenbereich – unter ~0,04 % gilt eine Seite als leer (Trennblatt) */
  function inkRatio(src) {
    const s = scaled(src, 600), g = grayData(s), W = s.width, H = s.height;
    let dark = 0, n = 0;
    for (let y = Math.round(H * 0.06); y < H * 0.94; y++) for (let x = Math.round(W * 0.06); x < W * 0.94; x++) { n++; if (g[y * W + x] < 110) dark++; }
    return n ? dark / n : 0;
  }
  /* Leerseite: kaum dunkle Pixel UND kaum Farbe UND kaum größere Flächen, die deutlich vom Papier abweichen.
     Früher zählten nur dunkle Pixel – helle oder farbige Grafiken (Pastell-Logo, Textmarker, Comic-Seite) galten als leer und
     „leere Seiten weglassen“ war beim Speichern vorab angehakt. Durchscheinende Rückseiten bleiben leer (blass, ohne Farbe). */
  function blankOf(d, W, H) {
    const x0 = Math.round(W * 0.06), x1 = Math.floor(W * 0.94), y0 = Math.round(H * 0.06), y1 = Math.floor(H * 0.94), hist = new Uint32Array(256), g = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hist[g[y * W + x]]++;
    let bg = 255; for (let v = 0; v < 256; v++) if (hist[v] > hist[bg]) bg = v;   // häufigster Grauwert = Papier
    const off = i => Math.abs(g[i] - bg) > 40;
    let n = 0, dark = 0, solid = 0, color = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, j = i * 4; n++;
      if (g[i] < 110) dark++;
      if (Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]) > 50) color++;
      // Fläche statt Strich: auch die Nachbarn im Abstand 2 weichen ab (dünne, blasse Linien = durchscheinende Rückseite)
      if (off(i) && y >= y0 + 2 && y < y1 - 2 && x >= x0 + 2 && x < x1 - 2 && off(i - 2) && off(i + 2) && off(i - 2 * W) && off(i + 2 * W)) solid++;
    }
    return { dark: n ? dark / n : 0, solid: n ? solid / n : 0, color: n ? color / n : 0 };
  }
  const blankData = (d, W, H) => { const s = blankOf(d, W, H); return s.dark < 0.0004 && s.solid < 0.003 && s.color < 0.002; };
  const isBlank = src => { const { d, W, H } = pixels(src, 600); return blankData(d, W, H); };

  /* Kompakt-Speicherung nach dem MRC-Prinzip (wie ABBYY/Acrobat):
     Ebene 1 = Schrift als 1-Bit-Maske in hoher Auflösung (scharf, sehr klein mit Flate),
     Ebene 2 = Hintergrund nur, wenn es Farbe/Graustufen-Inhalte gibt – dann stark verkleinert.
     src: aufbereitete Seite; maskScale/bgScale: Faktoren relativ zu src. */
  function compactLayers(src, maskScale, bgScale) {
    const mw = Math.max(1, Math.round(src.width * maskScale)), mh = Math.max(1, Math.round(src.height * maskScale));
    const mc = canvas(mw, mh), mx = mc.getContext('2d', { willReadFrequently: true });
    mx.imageSmoothingQuality = 'high'; mx.drawImage(src, 0, 0, mw, mh);
    const img = mx.getImageData(0, 0, mw, mh), d = img.data, n = mw * mh;
    const g = new Uint8Array(n), chroma = new Uint8Array(n), hist = new Uint32Array(256);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const r = d[j], gg = d[j + 1], b = d[j + 2];
      g[i] = (r * 0.299 + gg * 0.587 + b * 0.114) | 0; chroma[i] = Math.max(r, gg, b) - Math.min(r, gg, b); hist[g[i]]++;
    }
    // Schwelle zwischen Schrift (dunkelste 2 %) und Papier (hellste 50 %) bei 42 %: Kantenhalos unscharfer Fotos zählen nicht zur Schrift
    const pctH = q => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= n * q) return v; } return 255; };
    const inkV = pctH(0.02), paperV = pctH(0.5), t = clamp(Math.min(otsu(hist, n), Math.round(inkV + 0.42 * (paperV - inkV))), 70, 180);
    const ink = new Uint8Array(n);
    let inks = 0, sr = 0, sg = 0, sb = 0;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      if (g[i] < t && chroma[i] < 70) { ink[i] = 1; inks++; sr += d[j]; sg += d[j + 1]; sb += d[j + 2]; }
    }
    // 1-Bit packen (MSB zuerst, Zeilen auf Bytegrenze); 1 = Schrift (Decode [1 0])
    const rowBytes = (mw + 7) >> 3, bits = new Uint8Array(rowBytes * mh);
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (ink[y * mw + x]) bits[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
    // Gibt es außer Schrift noch Bildinhalt (Farbe, Grauflächen)?
    let other = 0;
    for (let i = 0; i < n; i++) if (!ink[i] && (g[i] < 225 || chroma[i] > 35)) other++;
    let bg = null;
    if (other / n > 0.004) {
      // Schrift (plus 1 Pixel Rand) aus dem Hintergrund entfernen, damit keine Schatten bleiben
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const i = y * mw + x;
        if (ink[i] || (x > 0 && ink[i - 1]) || (x < mw - 1 && ink[i + 1]) || (y > 0 && ink[i - mw]) || (y < mh - 1 && ink[i + mw])) {
          const j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255;
        }
      }
      mx.putImageData(img, 0, 0);
      bg = canvas(Math.max(1, Math.round(src.width * bgScale)), Math.max(1, Math.round(src.height * bgScale)));
      const bx = bg.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(mc, 0, 0, bg.width, bg.height);
    }
    // Schriftfarbe: Mittel der Schriftpixel, etwas abgedunkelt
    const color = inks ? [sr, sg, sb].map(v => Math.min(1, (v / inks) / 255 * 0.85)) : [0, 0, 0];
    return { w: mw, h: mh, bits, color, bg, inkShare: inks / n };
  }

  /* Scan aufbereiten wie beim Import (js/app.js, parallel im Worker js/scanw.js): zuschneiden, wenn das Blatt vor einem Untergrund liegt
     (Kamera: immer), gerade richten, Modus „Automatisch“ auflösen, aufbereiten. → { orig, processed, cropped, angle, autoMode } */
  function prepScan(c, { crop, straighten, fromCamera, mode, photo, detectPhoto, up = 1 }) {   // detectPhoto: Scan „Automatisch“ – Foto und Dokumentart selbst erkennen
    let cropped = false, angle = 0;
    // Foto (gewählt oder bei „Automatisch“ erkannt): ausschneiden, Seitenverhältnis und Farben unverändert, kein Geraderichten nach Text
    if (photo || detectPhoto) {
      const px = pixels(c, 900), f = DocDetect.findPhoto(px.d, px.W, px.H), w0 = c.width;
      if (photo || f.photoLike) {
        if (f.found) { c = warp(c, f.corners, false); cropped = true; }
        // frac: Breite des Ausschnitts als Anteil der Glasbreite – damit landet eine Karte in echter Größe in der PDF (Meldung 2026-0021)
        return { orig: c, processed: enhance(c, 'original'), cropped, angle: 0, autoMode: null, photo: true, frac: cropped ? c.width / w0 : null };
      }
    }
    if (crop) {
      // Andere Bilder als Kamerafotos nur, wenn das Blatt sichtbar vor einem Untergrund liegt (Tisch o. Ä.) –
      // echte Scans und Seiten mit Rahmen/Tabellen bleiben unverändert
      let det = detectDocument(c);
      if (det.found && (fromCamera || (det.score > 0.6 && det.area < 0.93 && hasBackground(c, det.corners)))) {
        det = detectDocument(c, 1400, det.corners); const w = warp(c, det.corners, !photo);
        // Kein Blatt, sondern ein Bild im Bild (Foto auf dunklem Plakat, Titelbild): nicht ausschneiden – außer bei Kamerafotos
        if (fromCamera || mode !== 'auto' || !isPictorial(w)) { c = w; cropped = true; }
      }
    }
    if (straighten) { const r = deskew(c); c = r.canvas; angle = r.angle; }
    // Automatisch: Bildseite unverändert (nicht bei Kamerafotos – dort braucht es die Aufhellung), Farbdokument, sonst Graustufen-Dokument;
    // beim Scan „Automatisch“ reiner Text als Schwarzweiß-Dokument
    const autoMode = mode === 'auto' ? (!fromCamera && (isPictorial(c) || isCardOnGlass(c)) ? 'original' : isColorful(c) ? 'colordoc' : detectPhoto && isBilevel(c) ? 'bw' : 'document') : null;
    return { orig: c, processed: enhance(c, autoMode || mode, up), cropped, angle, autoMode };
  }

  /* Körnung auf dem Papier (Handyfoto bei wenig Licht): mittlerer Helligkeitssprung zwischen Nachbarpunkten auf hellen Flächen
     abseits der Schrift. Saubere Scans liegen unter 1, körnige Fotos nach der Aufbereitung bei 10 und mehr (Messkorpus tests/ocr-korpus). */
  function grain(d, W, H) {
    let s = 0, n = 0;
    for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 2; x += 2) {
      const i = (y * W + x) * 4, v = d[i], r = d[i + 4];
      if (v < 170 || r < 170) continue;
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 2; dx++) if (d[((y + dy) * W + x + dx) * 4] < 140) { ok = false; break; }
      if (ok) { s += Math.abs(v - r); n++; }
    }
    return n ? s / n : 0;
  }
  // 3×3-Mittelwert (Graustufen) – glättet die Körnung, damit die Schwellwertbildung der Texterkennung keine Punkte als Zeichen liest
  function smooth(d, W, H) {
    const g = new Float32Array(W * H), t = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; t[i] = (g[x ? i - 1 : i] + g[i] + g[x < W - 1 ? i + 1 : i]) / 3; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = (t[y ? i - W : i] + t[i] + t[y < H - 1 ? i + W : i]) / 3; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
  }
  const GRAIN_MAX = 4;
  // Einstellungen für Tesseract: Sauvola-Schwellwert (örtlich statt global) – hält Lichtverlauf und Körnung aus (Messkorpus: Zeichenfehler 18 % → 0,4 %)
  const OCR_PARAMS = { thresholding_method: '2' };

  /* Störpunkte entfernen (Fax, Staub auf dem Vorlagenglas) – nur für die Texterkennung, das Seitenbild bleibt unverändert.
     Nur bei Schwarzweiß-Seiten (kaum Grautöne). Entfernt werden kleine dunkle Flecken, neben denen in der Zeile keine Schrift steht:
     i-Punkte, Umlaut-Punkte, Satzpunkte, Kommas und Bruchstücke schwacher Buchstaben liegen nahe an größeren Formen und bleiben.
     Andere Flecken schützen einen Fleck nicht (Störpunkte liegen oft in Gruppen). Gibt die Zahl der entfernten Flecken zurück. */
  function despeckle(d, W, H, opt = {}) {
    const N = W * H, ink = new Uint8Array(N);
    let dark = 0, mid = 0;
    for (let i = 0; i < N; i++) { const v = d[i * 4]; if (v < 128) { ink[i] = 1; dark++; } else if (v < 200) mid++; }
    if (!dark || mid > dark * (opt.midMax ?? 0.35)) return 0;           // Graustufen-Seite: nichts tun
    const s = Math.max(1, W / 1728), amax = Math.round((opt.area ?? 16) * s * s), box = Math.ceil((opt.box ?? 5) * s);
    const RX = Math.ceil((opt.rx ?? 20) * s), RY = Math.ceil((opt.ry ?? 7) * s);
    // 1. Zusammenhängende Flecken (8er-Nachbarschaft) beschriften, kleine merken
    const lab = new Int32Array(N), stack = [], small = [], isSmall = [0];   // Stapel wächst nur bei Bedarf (Speicher auf Handys)
    let id = 0;
    for (let i0 = 0; i0 < N; i0++) {
      if (!ink[i0] || lab[i0]) continue;
      id++; let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; stack.push(i0); lab[i0] = id; const pts = [];
      while (stack.length) {
        const i = stack.pop(), x = i % W, y = (i / W) | 0; n++; if (n <= amax) pts.push(i);
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = yy * W + xx; if (ink[j] && !lab[j]) { lab[j] = id; stack.push(j); }
        }
      }
      const sm = n <= amax && x1 - x0 < box && y1 - y0 < box; isSmall[id] = sm ? 1 : 0;
      if (sm) small.push({ x0, x1, y0, y1, pts });
    }
    // 2. Kleiner Fleck ohne Schrift (größere Form) im Fenster ±RX/±RY → weiß
    let removed = 0;
    for (const f of small) {
      let alone = true;
      for (let y = Math.max(0, f.y0 - RY); y <= Math.min(H - 1, f.y1 + RY) && alone; y++)
        for (let x = Math.max(0, f.x0 - RX), e = Math.min(W - 1, f.x1 + RX); x <= e; x++) { const l = lab[y * W + x]; if (l && !isSmall[l]) { alone = false; break; } }
      if (!alone) continue;
      for (const i of f.pts) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
      removed++;
    }
    return removed;
  }

  // Arbeitskopie für die Texterkennung: ohne Tabellenlinien (DocDetect.removeLines), körnige Fotos geglättet, Schwarzweiß-Seiten ohne Störpunkte; sonst das Original
  function ocrCopy(src) {
    if (!src?.width) return src;
    const c = canvas(src.width, src.height), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const lines = typeof DocDetect !== 'undefined' && DocDetect.removeLines ? DocDetect.removeLines(img.data, c.width, c.height) : false;
    const grainy = grain(img.data, c.width, c.height) > GRAIN_MAX;
    if (grainy) smooth(img.data, c.width, c.height);
    const specks = grainy ? 0 : despeckle(img.data, c.width, c.height);   // Fax/Staub (Messung 26.11.2026: verrauschte Faxe 23 % → 6 % Zeichenfehler)
    if (!lines && !grainy && !specks) return src;
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // Arbeitskopie ohne Tabellenlinien für die Texterkennung (DocDetect.removeLines); ohne Linien das Original
  function unline(src) {
    if (!src?.width || typeof DocDetect === 'undefined' || !DocDetect.removeLines) return src;
    const c = canvas(src.width, src.height), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    if (!DocDetect.removeLines(img.data, c.width, c.height)) return src;
    ctx.putImageData(img, 0, 0);
    return c;
  }

  root.Imaging = { unsharp, whiteboardData, pixels, isPictorial, pictorialData, isCardOnGlass, cardData, isDigital, digitalData, grain, smooth, despeckle, ocrCopy, OCR_PARAMS, colorFlatten, findHoles, fillHoles, cleanEdges, canvas, scaled, unline, enhance, hasBackground, average, isColorful, colorfulData, colorLut, isBilevel, compactLayers, rotate90, estimateSkew, skewInfo, rotateBy, deskew, detectDocument, homography, warp, inkRatio, isBlank, blankData, prepScan };
})(self);
