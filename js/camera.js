// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Handy-Scan: Kamera mit Live-Kantenerkennung und automatischer Aufnahme, mehrseitig am Stück.
   Oben die reine Logik (auch in Node-Tests), unten die Kamera-Ansicht (nur im Browser). */
(function (root) {
  'use strict';
  const quadArea = c => Math.abs(c.reduce((a, [x, y], i) => { const [x2, y2] = c[(i + 1) % 4]; return a + x * y2 - x2 * y; }, 0)) / 2;
  const quadDelta = (a, b) => Math.max(...a.map(([x, y], i) => Math.hypot(x - b[i][0], y - b[i][1])));
  // Innenwinkel zwischen 50° und 130° → ein plausibles (perspektivisch verzerrtes) Rechteck
  function anglesOk(c) {
    return c.every((p, i) => {
      const a = c[(i + 3) % 4], b = c[(i + 1) % 4];
      const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
      const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
      const deg = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
      return deg > 50 && deg < 130;
    });
  }
  // Ist die Erkennung gut genug für eine automatische Aufnahme?
  function plausible(det) {
    if (!det || !det.found) return false;
    // kleine Belege (Postkarte, Überweisungsträger, Kassenbon mit Abstand) nur bei sicherer Erkennung – sonst löst ein Bilderrahmen aus
    const A = quadArea(det.corners), sure = det.score != null && det.score >= 0.8;
    return A > (sure ? 0.05 : 0.16) && A < 0.97 && (det.score != null ? det.score > 0.4 : det.fill == null || det.fill > 0.8) && anglesOk(det.corners);
  }
  // Unterschied zweier kleiner Graustufen-Abdrücke (0–255): hat sich das Blatt geändert?
  const fpDiff = (a, b) => { if (!a || !b || a.length !== b.length) return 255; let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

  /* Auto-Auslöser: löst aus, wenn ein Blatt erkannt ist und das Bild kurz ruhig steht.
     Danach wartet er, bis ein neues Blatt da ist (Blatt weg oder Inhalt deutlich anders) – so entstehen keine Doppelten. */
  class AutoShutter {
    constructor({ steadyMs = 900, move = 0.025, cooldownMs = 1200, changeDiff = 14, goneMs = 350 } = {}) {
      Object.assign(this, { steadyMs, move, cooldownMs, changeDiff, goneMs });
      this.anchor = null; this.since = 0; this.lastFire = -1e9; this.lastFp = null; this.waiting = false; this.goneSince = null;
    }
    update(det, t, fp) {
      const ok = plausible(det);
      if (this.waiting) {
        if (!ok) { this.goneSince ??= t; if (t - this.goneSince >= this.goneMs) this.waiting = false; }
        else { this.goneSince = null; if (t - this.lastFire > this.cooldownMs && fpDiff(fp, this.lastFp) > this.changeDiff) this.waiting = false; }
        if (this.waiting) return { state: 'wait', progress: 0 };
        this.anchor = null;
      }
      if (!ok) { this.anchor = null; return { state: 'search', progress: 0 }; }
      if (!this.anchor || quadDelta(det.corners, this.anchor) > this.move) { this.anchor = det.corners; this.since = t; }
      const progress = Math.min(1, (t - this.since) / this.steadyMs);
      if (progress >= 1) { this.fire(t, fp); return { state: 'fire', progress: 1 }; }
      return { state: 'hold', progress };
    }
    fire(t, fp) { this.lastFire = t; this.lastFp = fp; this.waiting = true; this.goneSince = null; this.anchor = null; }
  }

  // Ecken weich nachführen: kleine Zitterbewegungen glätten, große Sprünge (neues Blatt) sofort übernehmen
  function smoothCorners(prev, cur, k = 0.45) {
    if (!prev || quadDelta(prev, cur) > 0.08) return cur.map(p => p.slice());
    return cur.map(([x, y], i) => [prev[i][0] + (x - prev[i][0]) * k, prev[i][1] + (y - prev[i][1]) * k]);
  }
  const tooDark = mean => mean < 45;   // mittlere Helligkeit 0–255: Texterkennung und Blatterkennung werden darunter unzuverlässig
  // Licht auf dem Blatt: Grauwerte (0–255) → Mittel, Anteil ausgebrannter Stellen (≥ 250) und Median
  function lightStats(gray) {
    const h = new Uint32Array(256); let s = 0;
    for (const v of gray) { h[v]++; s += v; }
    const n = gray.length || 1; let sat = 0; for (let v = 250; v < 256; v++) sat += h[v];
    let p50 = 0; for (let c = 0; p50 < 255 && (c += h[p50]) < n / 2; p50++);
    return { mean: s / n, sat: sat / n, p50 };
  }
  /* 'dark': zu wenig Licht. 'glare': Spiegelung – ein Teil des Blatts ist ausgebrannt (Schrift dort verloren), während das übrige
     Papier normal belichtet ist. Gleichmäßig sehr helles Papier (Median ≥ 235) gilt nicht als Spiegelung. */
  function lightIssue({ mean, sat, p50 }) {
    if (tooDark(mean)) return 'dark';
    if (sat > 0.03 && sat < 0.5 && p50 < 235) return 'glare';
    return '';
  }
  /* Spiegelung entfernen (app-v369): zwei Aufnahmen desselben Blatts aus leicht verschiedenem Winkel, beide an den Blattkanten entzerrt.
     Glanz wandert mit dem Winkel; die Schrift bleibt. Ausgebrannte Stellen der ersten Aufnahme (A) werden aus der zweiten (B) ersetzt –
     Helligkeit von B an A angeglichen, weicher Übergang, Rest bleibt unverändert aus A. a, b: RGBA gleicher Größe (w × h). */
  const lum = (d, i) => (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  // kleine Verschiebung von B gegen A (Graustufen la/lb, w × h), die am besten passt – nur auf Stellen ohne Glanz in beiden
  function bestShift(la, lb, w, h, r = 4) {
    let best = { dx: 0, dy: 0, e: Infinity };
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      let e = 0, n = 0;
      for (let y = r; y < h - r; y += 2) for (let x = r; x < w - r; x += 2) {
        const va = la[y * w + x], vb = lb[(y + dy) * w + x + dx];
        if (va >= 245 || vb >= 245) continue;
        e += Math.abs(va - vb); n++;
      }
      if (n && e / n < best.e) best = { dx, dy, e: e / n };
    }
    return best;
  }
  function glareMerge(a, b, w, h) {
    const n = w * h, la = new Uint8Array(n), lb = new Uint8Array(n);
    for (let p = 0; p < n; p++) { la[p] = lum(a, p * 4); lb[p] = lum(b, p * 4); }
    // Helligkeit angleichen: Median des Papiers (ohne Glanz) in beiden Bildern
    const med = (l, o) => { const h0 = new Uint32Array(256); let c = 0; for (let p = 0; p < n; p += 7) if (l[p] < 245 && o[p] < 245) { h0[l[p]]++; c++; } let v = 0; for (let s = 0; v < 255 && (s += h0[v]) < c / 2; v++); return v || 1; };
    const pA = med(la, lb), k = Math.max(0.7, Math.min(1.4, pA / med(lb, la)));
    /* Maske: A heller als das Papier (Glanz samt aufgehelltem Rand) UND B dort dunkler – Glanz hellt nur auf, darum stammt das Dunklere
       aus B nur dort, wo A überstrahlt ist; Schrift außerhalb des Glanzes bleibt aus A (kein Doppelbild bei kleinem Versatz) */
    const m = new Uint8Array(n); let glare = 0;
    for (let p = 0; p < n; p++) {
      const ex = la[p] - (pA + 2); if (la[p] >= 248) glare++;
      if (ex <= 0) continue;
      const d = (la[p] - lb[p] * k - 2) / 6;
      if (d > 0) m[p] = Math.round(255 * Math.min(1, ex / 8) * Math.min(1, d));
    }
    // Maske weich ausdehnen (Rand des Glanzflecks ist ebenfalls aufgehellt): Kastenfilter waagerecht und senkrecht, Maximum mit Original
    const r = Math.max(2, Math.round(Math.max(w, h) / 400)), t = new Uint16Array(n);
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x < w; x++) { if (x + r < w) s += m[o + x + r]; if (x - r - 1 >= 0) s -= m[o + x - r - 1]; if (x >= 0) t[o + x] = s; } }
    const d = 2 * r + 1, out = new Uint8ClampedArray(a.length); let fixed = 0;
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += t[(y + r) * w + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x]; if (y >= 0) {
      const p = y * w + x, q = p * 4, mm = Math.min(255, Math.max(m[p], (s / (d * d)) * 2)) / 255;
      if (mm > 0.5) fixed++;
      for (let c = 0; c < 3; c++) out[q + c] = a[q + c] * (1 - mm) + Math.min(255, b[q + c] * k) * mm;
      out[q + 3] = 255; } } }
    return { data: out, k, glare: glare / n, fixed: fixed / n };
  }
  // Seite in der Liste um d Stellen verschieben (Prüfansicht der Kamera) → neue Stelle; Liste wird verändert
  function moveItem(list, i, d) {
    const j = Math.max(0, Math.min(list.length - 1, i + d));
    if (j !== i && list[i] !== undefined) list.splice(j, 0, list.splice(i, 1)[0]);
    return j;
  }
  /* Aufnahmen der Arten „Ausweis“ paarweise zusammenfassen (Vorder-, Rückseite), alle anderen einzeln. modes: Art je Aufnahme.
     → Gruppen von Stellen, z. B. ['doc','id','id','id'] → [[0],[1,2],[3]] */
  function groupShots(modes) {
    const out = [];
    for (let i = 0; i < modes.length; i++) {
      if (modes[i] === 'id' && modes[i + 1] === 'id') { out.push([i, i + 1]); i++; }
      else out.push([i]);
    }
    return out;
  }
  /* Kamera auswählen (app-v388): verständliche Namen für die Auswahlliste. devs: videoinput-Geräte aus enumerateDevices().
     Android liefert „camera2 0, facing back“ → „Rückkamera“ (mehrere: „Rückkamera 2“ …); andere Namen (Dokumentenkamera am PC,
     iPhone „Ultraweitwinkel“) bleiben, wie sie sind; ohne Namen „Kamera 1“, „Kamera 2“ … */
  function camLabels(devs) {
    const base = devs.map((d, i) => {
      const m = /^camera\d*\s+\d+,\s*facing\s+(back|front)$/i.exec(String(d.label || '').trim());
      return m ? (m[1].toLowerCase() === 'back' ? 'Rückkamera' : 'Frontkamera') : (String(d.label || '').trim() || `Kamera ${i + 1}`);
    });
    const seen = {};
    return base.map(b => { const n = base.filter(x => x === b).length; if (n < 2) return b; seen[b] = (seen[b] || 0) + 1; return `${b} ${seen[b]}`; });
  }
  // Anforderung an getUserMedia: mit gemerkter Kamera genau diese (statt „Rückkamera bevorzugt“), sonst die Grundeinstellung (app-v388)
  function camConstraints(base, id) {
    if (!id) return base;
    const { facingMode, ...video } = base.video;
    return { ...base, video: { ...video, deviceId: { exact: id } } };
  }
  /* Antippen zum Scharfstellen (app-v388): Bildschirmpunkt → Stelle im Videobild (0–1). Das Video wird mit object-fit:contain
     gezeigt (Ränder oben/unten oder links/rechts); Tippen auf den Rand → null. r: getBoundingClientRect() des Videos. */
  function toVideoPoint(cx, cy, r, vw, vh) {
    if (!vw || !vh || !r.width || !r.height) return null;
    const k = Math.min(r.width / vw, r.height / vh), w = vw * k, h = vh * k, ox = r.left + (r.width - w) / 2, oy = r.top + (r.height - h) / 2;
    const x = (cx - ox) / w, y = (cy - oy) / h;
    return x < 0 || x > 1 || y < 0 || y > 1 ? null : { x, y };
  }
  // Zoom mit zwei Fingern (app-v388): Abstand d0 → d1 bei Start-Zoom z0, begrenzt auf die Kamera (cap: { min, max, step })
  function pinchZoom(z0, d0, d1, cap) {
    const step = cap.step > 0 ? cap.step : 0.1, z = z0 * (d1 / (d0 || 1));
    const v = Math.max(cap.min, Math.min(cap.max, Math.round((z - cap.min) / step) * step + cap.min));
    return +v.toFixed(4);
  }
  // Buch von rechts nach links (Arabisch, Hebräisch, Japanisch): die rechte Hälfte der Doppelseite ist die erste Seite (app-v388)
  const spreadOrder = (parts, rtl) => rtl ? parts.slice().reverse() : parts.slice();
  /* Reisepass (ID-3, 125 × 88 mm) in Originalgröße auf A4 (app-v388). Quer aufgenommen = Datenseite 125 × 88 mm; hochkant = aufgeschlagene
     Doppelseite 125 × 176 mm (beide haben fast dasselbe Seitenverhältnis, darum entscheidet die Lage). w, h: Bildgröße in Pixel. */
  const A4 = { w: 210, h: 297 }, ID3 = { w: 125, h: 88 };
  function passLayout(w, h, dpi = 300) {
    const px = mm => Math.round(mm / 25.4 * dpi), spread = h > w;
    const mw = ID3.w, mh = spread ? ID3.h * 2 : ID3.h;
    return { W: px(A4.w), H: px(A4.h), spread, rect: { x: Math.round((px(A4.w) - px(mw)) / 2), y: px(40), w: px(mw), h: px(mh) } };
  }
  // Seite löschen mit Rückgängig (app-v388): herausnehmen → Merkzettel; zurücklegen an die alte Stelle (oder ans Ende, falls kürzer)
  function removeAt(list, i) { if (!(i >= 0 && i < list.length)) return null; return { item: list.splice(i, 1)[0], i }; }
  function restoreAt(list, rec) { if (!rec) return -1; const j = Math.min(rec.i, list.length); list.splice(j, 0, rec.item); return j; }
  const api = { camLabels, camConstraints, toVideoPoint, pinchZoom, spreadOrder, passLayout, removeAt, restoreAt, moveItem, groupShots, quadArea, quadDelta, anglesOk, plausible, fpDiff, AutoShutter, smoothCorners, tooDark, lightStats, lightIssue, bestShift, glareMerge };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.CamLogic = api;

  /* ------------------------------ Kamera-Ansicht ------------------------------ */
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const BLUR_LIMIT = 45;
  /* Größte Seitenlänge einer Aufnahme: 3508 px = A4 mit 300 dpi auf Geräten mit mindestens 4 GB Arbeitsspeicher (Meldung 2026-0016),
     sonst 2600 px (rund 220 dpi) – iPhone und kleine Android-Geräte schließen den Tab sonst bei langen Stapeln. */
  const CAP = (navigator.deviceMemory || 0) >= 4 ? 3508 : 2600;
  let glareFix = null;   // { idx, fp, corners, gone } – letzte Seite hat eine Spiegelung, zweite Aufnahme aus anderem Winkel erwartet
  let mode = 'doc', retake = -1, spreadNo = 0;   // Art der Vorlage; Seite, die neu aufgenommen wird; Nummer der Buch-Doppelseite
  let stream = null, raf = 0, shots = [], shutter = null, auto = true, lastDet = null, busy = false, onDone = null, lastTick = 0, smooth = null, searchSince = 0, reviewIdx = -1;
  const small = document.createElement('canvas');
  function fingerprint(cv, det) {
    // 16×16-Abdruck des erkannten Blatts (grob über das umschließende Rechteck)
    const xs = det.corners.map(p => p[0]), ys = det.corners.map(p => p[1]);
    const x0 = Math.min(...xs) * cv.width, y0 = Math.min(...ys) * cv.height, w = (Math.max(...xs) - Math.min(...xs)) * cv.width, h = (Math.max(...ys) - Math.min(...ys)) * cv.height;
    const f = document.createElement('canvas'); f.width = f.height = 16;
    const x = f.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, x0, y0, Math.max(1, w), Math.max(1, h), 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data, out = new Uint8Array(256);
    for (let i = 0; i < 256; i++) out[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0;
    return out;
  }
  // Schärfe (Varianz des Laplace-Filters) – verwackelte Bilder nicht automatisch aufnehmen
  function sharpness(cv) {
    const x = cv.getContext('2d', { willReadFrequently: true }), { width: W, height: H } = cv, d = x.getImageData(0, 0, W, H).data;
    let s = 0, s2 = 0, n = 0;
    for (let y = 1; y < H - 1; y += 2) for (let xx = 1; xx < W - 1; xx += 2) {
      const g = i => d[i * 4 + 1], i = y * W + xx;
      const l = 4 * g(i) - g(i - 1) - g(i + 1) - g(i - W) - g(i + W);
      s += l; s2 += l * l; n++;
    }
    return n ? s2 / n - (s / n) ** 2 : 0;
  }
  // Fertige Seite unscharf? Nur ein Hinweis, die Aufnahme bleibt. Fast leere Seiten haben keine Kanten und gelten nicht als unscharf.
  function looksBlurry(cv) {
    const s = Imaging.scaled(cv, 800), d = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height).data;
    let dark = 0; for (let i = 1; i < d.length; i += 16) if (d[i] < 120) dark++;
    const blurry = dark / (d.length / 16) > 0.004 && sharpness(s) < BLUR_LIMIT;
    s.width = 0; s.height = 0;   // iPhone: Canvas-Speicher sofort freigeben
    return blurry;
  }
  // Grauwerte eines Ausschnitts (Anteile 0–1, ohne Rand) – jeder 3. Bildpunkt reicht
  function grayOf(cv, x0 = 0, y0 = 0, x1 = 1, y1 = 1) {
    const W = cv.width, H = cv.height, ix = Math.max(0, Math.floor(x0 * W)), iy = Math.max(0, Math.floor(y0 * H));
    const w = Math.max(1, Math.min(W - ix, Math.floor((x1 - x0) * W))), h = Math.max(1, Math.min(H - iy, Math.floor((y1 - y0) * H)));
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(ix, iy, w, h).data, out = [];
    for (let i = 0; i < d.length; i += 12) out.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) | 0);
    return out;
  }
  // Licht im erkannten Blatt (umschließendes Rechteck, 10 % eingerückt, damit der Untergrund nicht mitzählt)
  function sheetLight(cv, det) {
    const xs = det.corners.map(p => p[0]), ys = det.corners.map(p => p[1]);
    const ax = Math.min(...xs), bx = Math.max(...xs), ay = Math.min(...ys), by = Math.max(...ys), mx = (bx - ax) * 0.1, my = (by - ay) * 0.1;
    return lightIssue(lightStats(grayOf(cv, ax + mx, ay + my, bx - mx, by - my)));
  }
  // Seiten als JPEG im Speicher: unkomprimiert wären es rund 19 MB je Seite, bei langen Stapeln schließt Android sonst den Tab
  // Art der Aufnahme (Ausweis, Whiteboard, Buch) und Doppelseiten-Zuordnung beim Drehen, Ecken-Anpassen und Entspiegeln behalten (app-v388)
  const keepKind = (from, to) => { if (from.mode) to.mode = from.mode; if (from.spread) to.spread = from.spread; };
  async function packShot(c, cropped) {
    const sh = { w: c.width, h: c.height, cropped, blurry: false, glare: false, thumb: Imaging.scaled(c, 120).toDataURL('image/jpeg', 0.7) };
    try { sh.blurry = looksBlurry(c); } catch (e) { console.warn('Schärfe:', e); }
    try { if (cropped) { const s = Imaging.scaled(c, 400); sh.glare = lightIssue(lightStats(grayOf(s, 0.05, 0.05, 0.95, 0.95))) === 'glare'; if (s !== c) s.width = 0; } } catch (e) { console.warn('Licht:', e); }
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.92));
    if (blob) { sh.blob = blob; c.width = 0; c.height = 0; } else sh.canvas = c;   // ohne JPEG (Speicher knapp) bleibt das Bild, wie es ist
    return sh;
  }
  /* Zwischenstand: Stürzt der Browser beim Scannen ab, wären die Aufnahmen weg, denn der Absturzschutz greift erst im Dokument.
     Jede Aufnahme liegt deshalb sofort in der IndexedDB dieses Browsers (nichts verlässt das Gerät). Gelöscht beim Verwerfen,
     sobald der Absturzschutz die Seiten übernommen hat oder gespeichert wurde, sonst nach 7 Tagen (renderRescue in pro.js). */
  const BACKUP_DAYS = 7;
  let cid = '', shotNo = 0, saveQ = Promise.resolve(), saveWarned = false;
  const handed = [];
  const shotKey = id => 'camshot-' + id;
  const queue = fn => (saveQ = saveQ.then(fn).catch(e => {
    console.warn('Kamera-Zwischenstand:', e);
    if (!saveWarned) { saveWarned = true; window.toast?.(I18N.t('Zwischenstand konnte nicht gesichert werden (Gerätespeicher voll?). Die Aufnahmen bleiben, solange diese Seite offen ist.'), 8000); }
  }));
  const manifests = async () => (await idb.get('camscans')) || [];
  // Erst die Bilder, dann die Liste: Bricht es dazwischen ab, zeigt die Liste nie auf ein fehlendes Bild
  function persist() {
    if (!cid) return;
    const id = cid, list = shots.filter(s => s.blob);
    queue(async () => {
      for (const sh of list) if (!sh.saved) { sh.id ||= `${id}-${++shotNo}`; await idb.put(shotKey(sh.id), sh.blob); sh.saved = true; }
      const all = await manifests(), old = all.find(x => x.cid === id), keep = new Set(list.map(s => s.id));
      const rest = all.filter(x => x.cid !== id);
      if (list.length) rest.unshift({ cid: id, sid: SID, at: Date.now(), items: list.map(s => s.id) });
      await idb.put('camscans', rest);
      for (const k of old?.items || []) if (!keep.has(k)) await idb.del(shotKey(k));
    });
  }
  function dropBackup(id) {
    const h = handed.indexOf(id); if (h >= 0) handed.splice(h, 1);
    return queue(async () => {
      const all = await manifests(), e = all.find(x => x.cid === id); if (!e) return;
      await idb.put('camscans', all.filter(x => x.cid !== id));
      for (const k of e.items) await idb.del(shotKey(k));
    });
  }
  // Zwischenstände anderer, beendeter Sitzungen; zu alte werden dabei gelöscht
  async function backups() {
    const all = await manifests();
    for (const e of all) if (Date.now() - e.at >= BACKUP_DAYS * 864e5) await dropBackup(e.cid);
    return all.filter(e => Date.now() - e.at < BACKUP_DAYS * 864e5);
  }
  async function restoreBackup(id) {
    const e = (await manifests()).find(x => x.cid === id), list = [];
    for (const k of e?.items || []) {
      const blob = await idb.get(shotKey(k)); if (!blob) continue;
      list.push(await shotCanvas({ blob }));
    }
    if (list.length) handed.push(id);
    return list;
  }
  async function shotCanvas(sh) {
    if (sh.canvas) return sh.canvas;
    const bmp = await createImageBitmap(sh.blob), c = Imaging.canvas(bmp.width, bmp.height);
    c.getContext('2d').drawImage(bmp, 0, 0); bmp.close?.();
    return c;
  }
  function drawOverlay(det, st) {
    const v = $('#camVideo'), o = $('#camOverlay'), r = v.getBoundingClientRect();
    o.width = r.width * devicePixelRatio; o.height = r.height * devicePixelRatio;
    const x = o.getContext('2d'); x.clearRect(0, 0, o.width, o.height);
    if (!det || !plausible(det)) return;
    // Video wird mit object-fit:contain dargestellt → Koordinaten umrechnen
    const k = Math.min(o.width / v.videoWidth, o.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k, ox = (o.width - w) / 2, oy = (o.height - h) / 2;
    x.beginPath(); det.corners.forEach(([px, py], i) => (i ? x.lineTo : x.moveTo).call(x, ox + px * w, oy + py * h)); x.closePath();
    const col = st.state === 'wait' ? '255,255,255' : '74,222,128';
    x.fillStyle = `rgba(${col},${st.state === 'hold' ? 0.12 + st.progress * 0.2 : 0.1})`; x.fill();
    x.lineWidth = 3 * devicePixelRatio; x.strokeStyle = `rgba(${col},.95)`; x.stroke();
  }
  function setHint(t) { $('#camHint').textContent = t; }
  // Rückseite fehlt noch: Zahl der Ausweis-Aufnahmen am Ende der Liste ist ungerade
  const idOpen = () => { let n = 0; for (let i = shots.length - 1; i >= 0 && shots[i].mode === 'id'; i--) n++; return n % 2 === 1; };
  const isBook = m => m === 'book' || m === 'bookr';   // „bookr“: Buch von rechts nach links (app-v388)
  function modeHint() {
    if (retake >= 0) return `Seite ${retake + 1} neu aufnehmen – Blatt ins Bild halten`;
    if (mode === 'id') return idOpen() ? 'Ausweis: jetzt die Rückseite ins Bild' : 'Ausweis: Vorderseite auf eine dunkle Fläche legen';
    if (mode === 'pass') return 'Reisepass: Datenseite (oder die aufgeschlagene Doppelseite) auf eine dunkle Fläche legen';
    if (mode === 'bookr') return 'Buch aufgeschlagen ins Bild halten – PDFMy teilt die Doppelseite, rechte Seite zuerst';
    if (mode === 'book') return 'Buch aufgeschlagen ins Bild halten – PDFMy teilt die Doppelseite';
    if (mode === 'wb') return 'Whiteboard oder Tafel ganz ins Bild nehmen und auslösen';
    return '';
  }
  const darkHint = () => stream?.getVideoTracks()[0]?.getCapabilities?.().torch ? 'Zu dunkel – mehr Licht oder die Taschenlampe einschalten' : 'Zu dunkel – bitte für mehr Licht sorgen';
  // Hinweis zu einer fertigen Seite (leer, wenn alles gut aussieht); die Aufnahme bleibt immer erhalten
  const shotNote = (sh, n) => sh?.blurry ? `Seite ${n} wirkt unscharf – antippen zum Prüfen` : sh?.glare ? `Seite ${n} hat eine Spiegelung – antippen zum Prüfen` : '';
  function meanLight(cv) {
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data;
    let s = 0, n = 0; for (let i = 1; i < d.length; i += 40) { s += d[i]; n++; }
    return n ? s / n : 255;
  }
  /* Live-Erkennung im Hintergrund (js/camw.js): Das Bild geht an den Worker, sobald er frei ist; verwendet wird das jeweils letzte Ergebnis
     (höchstens ein Bild alt). Ohne Worker-Unterstützung oder nach einem Fehler wie bisher im Hauptprogramm. */
  let camW = null, camWBusy = false, camWDet = null, camWOff = false, camWId = 0;
  function liveDetect(cv) {
    if (!camW && !camWOff) {
      try {
        camW = new Worker('js/camw.js');
        camW.onmessage = e => { camWBusy = false; if (e.data.error) { console.warn('Kamera-Worker:', e.data.error); return; } if (e.data.id === camWId) camWDet = e.data.r; };
        camW.onerror = e => { console.warn('Kamera-Worker nicht verfügbar:', e.message || e); camWOff = true; camWBusy = false; camW = null; };
      } catch (e) { camWOff = true; camW = null; }
    }
    if (camW && !camWOff) {
      if (!camWBusy) {
        const im = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height);
        camWBusy = true; camW.postMessage({ id: ++camWId, buf: im.data.buffer, W: cv.width, H: cv.height }, [im.data.buffer]);
      }
      return camWDet;   // null, bis das erste Ergebnis da ist (gilt als „kein Blatt“)
    }
    return Imaging.detectDocument(cv, 320);
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const v = $('#camVideo');
    if (!v.videoWidth || busy || edit || reviewIdx >= 0 || t - lastTick < 150) return;   // ruht beim Prüfen/Ecken anpassen (pdfmy.ge 14.12.2026)
    lastTick = t;
    const k = Math.min(1, 320 / Math.max(v.videoWidth, v.videoHeight));
    small.width = Math.round(v.videoWidth * k); small.height = Math.round(v.videoHeight * k);
    small.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, small.width, small.height);
    // iPhone: ist der Grafikspeicher kurz voll (InvalidStateError), dieses Bild auslassen statt einen Programmfehler zu melden
    let det; try { det = liveDetect(small); } catch (e) { if (e?.name !== 'InvalidStateError') console.warn('Live-Erkennung:', e); return; }
    if (plausible(det)) { smooth = smoothCorners(smooth, det.corners); det.corners = smooth; } else smooth = null;
    lastDet = det;
    const ok = plausible(det), fp = ok ? fingerprint(small, det) : null;
    if (ok) searchSince = 0; else if (!searchSince) searchSince = t;
    // Blatt verschwindet länger aus dem Bild → keine zweite Aufnahme mehr erwartet (das nächste Blatt ist eine neue Seite)
    if (glareFix) { if (!ok) { glareFix.gone ??= t; if (t - glareFix.gone > 700) glareFix = null; } else glareFix.gone = null; }
    if (glareFix && auto && ok && shutter.waiting && quadDelta(det.corners, glareFix.corners) > 0.035) shutter.waiting = false;   // Winkel geändert → erneut auslösen
    let st = auto ? shutter.update(det, t, fp) : { state: ok ? 'hold' : 'search', progress: 0 };
    if (st.state === 'fire' && sharpness(small) < 40) { shutter.waiting = false; st = { state: 'hold', progress: 0.9 }; setHint('Ruhig halten …'); }
    drawOverlay(det, st);
    $('#camRing').style.setProperty('--p', st.state === 'hold' ? st.progress : 0);
    if (st.state === 'fire') capture(det);
    else if (glareFix && (st.state === 'wait' || st.state === 'hold')) setHint(st.state === 'hold' && quadDelta(det.corners, glareFix.corners) > 0.035 ? 'Ruhig halten – zweite Aufnahme gegen die Spiegelung …' : auto ? 'Spiegelung erkannt – Handy etwas kippen, dann nimmt PDFMy das Blatt noch einmal auf und entfernt sie' : 'Spiegelung erkannt – Handy etwas kippen und noch einmal auslösen, PDFMy entfernt sie');
    else if (st.state === 'wait') setHint(shotNote(shots.at(-1), shots.length) || (mode === 'id' && idOpen() ? 'Vorderseite aufgenommen – Karte umdrehen für die Rückseite' : isBook(mode) ? 'Doppelseite aufgenommen – umblättern' : mode === 'pass' ? 'Reisepass aufgenommen – nächste Seite ins Bild oder „Fertig“' : `Seite ${shots.length} aufgenommen – nächstes Blatt hinlegen oder „Fertig“`));
    else if (st.state === 'hold') {
      const li = ok ? sheetLight(small, det) : '';
      setHint(li === 'dark' ? darkHint() : li === 'glare' ? 'Spiegelung auf dem Blatt – Handy etwas schräg halten oder Licht von der Seite' : auto ? 'Blatt erkannt – ruhig halten …' : 'Blatt erkannt – auf den Auslöser tippen');
    }
    else if (tooDark(meanLight(small))) setHint(darkHint());
    else if (det?.shadow) setHint('Schatten quer über dem Blatt – Handy etwas höher halten oder Licht von oben, dann nimmt PDFMy es auf');
    else if (searchSince && t - searchSince > 4500) setHint('Kein Blatt erkannt – auf einen dunklen Untergrund legen, etwas Abstand halten oder selbst auslösen');
    else setHint(modeHint() || (shots.length ? `${shots.length} Seite(n) – nächstes Blatt ins Bild` : 'Blatt auf eine dunkle Fläche legen und ins Bild halten'));
  }
  async function capture(det) {
    const v = $('#camVideo'); if (!v.videoWidth || busy || edit || reviewIdx >= 0) return;
    busy = true;
    try {
      // Echtes Foto in voller Sensorauflösung (Android/Chrome: ImageCapture, z. B. 4000×3000) statt des Videobilds (oft nur 1280×720)
      let full = null;
      try {
        const track = stream?.getVideoTracks()[0];
        if (track && 'ImageCapture' in window) {
          const ic = new ImageCapture(track), caps = await ic.getPhotoCapabilities().catch(() => null);
          // Nicht blind die volle Sensorgröße: 50–200-Megapixel-Kameras brächten den Tab mit Hunderten MB an Bilddaten zum Absturz
          // (nach pdfmy.ge, app-v395). A4 mit 300 dpi braucht ~3500 px, 400 dpi ~4700 px – die Grenze richtet sich nach dem Speicher.
          const mem = navigator.deviceMemory || 4, LIM = mem >= 8 ? 5600 : mem >= 4 ? 4200 : 3000;
          let opts = {};
          if (caps?.imageWidth?.max && caps?.imageHeight?.max) {
            const s = Math.min(1, LIM / Math.max(caps.imageWidth.max, caps.imageHeight.max)), st = caps.imageWidth.step || 1;
            opts = { imageWidth: Math.max(caps.imageWidth.min || 1, Math.floor(caps.imageWidth.max * s / st) * st), imageHeight: Math.round(caps.imageHeight.max * s) };
          }
          const blob = await ic.takePhoto(opts).catch(() => ic.takePhoto());
          const bmp = await createImageBitmap(blob);
          if (bmp.width > v.videoWidth) {
            const k = Math.min(1, LIM / Math.max(bmp.width, bmp.height)), W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
            full = Imaging.canvas(W, H); const g = full.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, W, H);
          }
          bmp.close?.();
        }
      } catch (e) { console.warn('Foto in voller Auflösung nicht möglich, nehme Videobild:', e); }
      const sameAspect = full && Math.abs(full.width / full.height - v.videoWidth / v.videoHeight) < 0.02, fromPhoto = !!full;
      // Ohne echtes Foto (z. B. iPhone): mehrere Videobilder kurz hintereinander – werden unten einzeln entzerrt und gemittelt
      const extra = [];
      if (!full) {
        full = Imaging.canvas(v.videoWidth, v.videoHeight); full.getContext('2d').drawImage(v, 0, 0);
        for (let k = 0; k < 3; k++) {
          await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
          const f = Imaging.canvas(v.videoWidth, v.videoHeight); f.getContext('2d').drawImage(v, 0, 0); extra.push(f);
        }
      }
      // Ecken in hoher Auflösung genau auf die Blattkanten setzen; ohne Live-Erkennung (Auslöser von Hand) ganzes Foto untersuchen
      let use = null;
      try {
        if (det && plausible(det) && (sameAspect || full.width === v.videoWidth)) use = Imaging.detectDocument(full, 1400, det.corners);
        else { const d2 = Imaging.detectDocument(full, 700); if (plausible(d2)) use = Imaging.detectDocument(full, 1400, d2.corners); }
      } catch (e) { console.warn('Blatterkennung:', e); use = det && plausible(det) ? det : null; }
      // Ausgangsbild für „Ecken anpassen“ aufbewahren (als JPEG, höchstens 2600 px)
      let source = null;
      try { const s = Imaging.scaled(full, Math.round(CAP * 1.25)); source = await new Promise(res => s.toBlob(res, 'image/jpeg', 0.85)); if (s !== full) s.width = 0; } catch (e) { console.warn('Ausgangsbild:', e); }
      const corners = use ? use.corners.map(p => p.slice()) : [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97]];
      let page = use ? Imaging.warp(full, use.corners) : full;
      if (use && extra.length) {
        // jedes weitere Bild an den eigenen Blattkanten ausrichten; verwackelte (Ecken weit weg) auslassen
        const pages = [page];
        for (const f of extra) {
          try {
            const d3 = Imaging.detectDocument(f, 1400, use.corners);
            if (quadDelta(d3.corners, use.corners) < 0.012) pages.push(Imaging.warp(f, d3.corners));
          } catch (e) { console.warn(e); }
          f.width = 0;
        }
        if (pages.length > 1) { const avg = Imaging.average(pages); pages.forEach(x => { x.width = 0; }); page = avg; }
      } else extra.forEach(f => { f.width = 0; });
      // Speicher sparen (wichtig auf dem iPhone): Seite auf CAP begrenzen, Vollbild sofort freigeben
      if (Math.max(page.width, page.height) > CAP) { const s = Imaging.scaled(page, CAP); if (page !== full) { page.width = 0; page.height = 0; } page = s; }
      if (page !== full) { full.width = 0; full.height = 0; }
      const fp = lastDet && plausible(lastDet) ? fingerprint(small, lastDet) : null;
      // Zweite Aufnahme desselben Blatts nach einer Spiegelung: beide zusammensetzen statt eine neue Seite anzulegen
      const gi = glareFix ? glareFix.idx : -1;
      if (glareFix && use && shots[gi] && (!fp || !glareFix.fp || fpDiff(fp, glareFix.fp) < 30)) {
        glareFix = null;
        let msg = '';
        try {
          const prev = shots[gi], a = await shotCanvas(prev), m = mergeGlare(a, page);
          if (a !== prev.canvas) { a.width = 0; a.height = 0; }
          page.width = 0; page.height = 0;
          const n = await packShot(m.canvas, true); n.source = prev.source; n.corners = prev.corners; n.deglared = true; keepKind(prev, n);
          shots[gi] = n; persist();
          msg = n.glare ? `Seite ${gi + 1}: Spiegelung verringert – antippen zum Prüfen` : `Seite ${gi + 1}: Spiegelung entfernt`;
        } catch (e) { console.warn('glareMerge:', e); msg = 'Spiegelung ließ sich nicht entfernen – die erste Aufnahme bleibt.'; }
        $('#camFlash').classList.remove('go'); void $('#camFlash').offsetWidth; $('#camFlash').classList.add('go');
        navigator.vibrate?.(35);
        renderStrip(); window.toast?.(msg, 3500);
        shutter.fire(performance.now(), fp);   // wartet danach auf das nächste Blatt
        return;
      }
      // Buch: Doppelseite am Bundsteg in zwei Seiten teilen (Ecken anpassen gilt dann für beide Hälften nicht – Ausgangsbild bleibt beim Neu-Aufnehmen)
      // von rechts nach links (Arabisch, Hebräisch, Japanisch): rechte Hälfte zuerst (app-v388)
      const parts = isBook(mode) && typeof ScanPlus !== 'undefined' ? spreadOrder(ScanPlus.splitSpread(page), mode === 'bookr') : [page];
      if (parts.length > 1) { page.width = 0; page.height = 0; }
      const made = [], sp = parts.length > 1 ? ++spreadNo : 0;
      for (const part of parts) {
        const sh = await packShot(part, !!use); sh.mode = mode;
        if (sp) sh.spread = sp; else { sh.source = source; sh.corners = corners; }
        made.push(sh);
      }
      const sh = made[0];
      if (retake >= 0 && shots[retake]) {
        // Neu aufnehmen: an derselben Stelle ersetzen (bei einer Buch-Doppelseite beide Hälften)
        const old = shots[retake], at = old.spread ? shots.findIndex(x => x.spread === old.spread) : retake, n = old.spread ? shots.filter(x => x.spread === old.spread).length : 1;
        shots.splice(at, n, ...made); glareFix = null;
        window.toast?.(`Seite ${at + 1} neu aufgenommen`, 3000);
        retake = -1;
      } else {
        retake = -1;
        glareFix = sh.glare && use && made.length === 1 ? { idx: shots.length, fp, corners: use.corners.map(p => p.slice()), gone: null } : null;
        shots.push(...made);
      }
      persist();
      $('#camFlash').classList.remove('go'); void $('#camFlash').offsetWidth; $('#camFlash').classList.add('go');
      navigator.vibrate?.(35);
      renderStrip();
      if (!auto) shutter.fire(performance.now(), lastDet && plausible(lastDet) ? fingerprint(small, lastDet) : null);
      // Blatt nicht sicher erkannt: nicht stillschweigend das ganze Foto (mit Tisch) als Seite lassen, sondern gleich die Ecken
      // zum Anpassen zeigen (Meldung pdfmy.ge 14.12.2026). „Abbrechen“ dort behält die Aufnahme, wie sie ist.
      if (!use && made.length === 1 && sh.source && shots.includes(sh)) {
        review(shots.indexOf(sh)); cornOpen();
        window.toast?.(T('Blatt nicht sicher erkannt – bitte die vier Ecken auf die Blattkanten ziehen'), 4500);
      }
    } catch (e) { console.warn('capture', e); window.toast?.(T('Die Aufnahme hat nicht geklappt – bitte noch einmal auslösen.'), 6000); }   // statt still zu scheitern (nach pdfmy.ge)
    finally { busy = false; }
  }
  // Reisepass in Originalgröße auf ein weißes A4-Blatt (300 dpi) setzen – wie die Ausweiskopie, nur im Format ID-3 (app-v388)
  function composePass(c) {
    const L = passLayout(c.width, c.height), out = Imaging.canvas(L.W, L.H), x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, L.W, L.H); x.imageSmoothingQuality = 'high';
    x.drawImage(c, L.rect.x, L.rect.y, L.rect.w, L.rect.h);
    return out;
  }
  function mergeGlare(a, b) {
    const w = a.width, h = a.height, sw = Math.min(1, 480 / Math.max(w, h)), W2 = Math.max(1, Math.round(w * sw)), H2 = Math.max(1, Math.round(h * sw));
    const gray = src => { const c = Imaging.canvas(W2, H2), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, W2, H2);
      const d = x.getImageData(0, 0, W2, H2).data, l = new Uint8Array(W2 * H2); for (let p = 0; p < l.length; p++) l[p] = d[p * 4] * 0.3 + d[p * 4 + 1] * 0.59 + d[p * 4 + 2] * 0.11; c.width = 0; return l; };
    const s = bestShift(gray(a), gray(b), W2, H2, 6);
    const bb = Imaging.canvas(w, h), x = bb.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(b, -s.dx / sw, -s.dy / sw, w, h);
    const r = glareMerge(a.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, x.getImageData(0, 0, w, h).data, w, h);
    bb.width = 0; bb.height = 0;
    const out = Imaging.canvas(w, h); out.getContext('2d').putImageData(new ImageData(r.data, w, h), 0, 0);
    return { canvas: out, fixed: r.fixed, glare: r.glare };
  }
  function renderStrip() {
    const s = $('#camStrip'); s.innerHTML = '';
    shots.forEach((sh, i) => {
      const im = new Image(); im.src = sh.thumb ||= Imaging.scaled(sh.canvas, 120).toDataURL('image/jpeg', 0.7); im.alt = `Seite ${i + 1}`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'camthumb' + (sh.blurry || sh.glare ? ' camblur' : ''); b.title = shotNote(sh, i + 1) || `Seite ${i + 1} ansehen, drehen oder löschen`;
      b.append(im); const n = document.createElement('span'); n.textContent = i + 1; b.append(n);
      b.onclick = () => { if (!busy && !edit) review(i); };   // nicht mitten in eine Aufnahme oder das Ecken-Anpassen springen (nach pdfmy.ge)
      s.append(b);
    });
    $('#camDone').textContent = shots.length ? `Fertig (${shots.length})` : 'Fertig';
    $('#camDone').disabled = !shots.length;
    s.scrollLeft = s.scrollWidth;
  }
  // Prüfansicht einer aufgenommenen Seite: groß ansehen, drehen, löschen
  function review(i) {
    reviewIdx = i; const sh = shots[i]; if (!sh) return closeReview();
    if (revUrl) URL.revokeObjectURL(revUrl);
    revUrl = sh.blob ? URL.createObjectURL(sh.blob) : '';
    $('#camRevImg').src = revUrl || Imaging.scaled(sh.canvas, 1400).toDataURL('image/jpeg', 0.85);
    $('#camRevTitle').textContent = `Seite ${i + 1} von ${shots.length}`;
    $('#camRevCorners').hidden = !sh.source;
    $('#camRevPrev').disabled = i === 0; $('#camRevNext').disabled = i === shots.length - 1;
    $('#camRevLeft').disabled = i === 0; $('#camRevRight').disabled = i === shots.length - 1;
    $('#camReview').hidden = false;
    if (!$('#camReview').contains(document.activeElement)) $('#camReview').focus({ preventScroll: true });   // Pfeiltasten blättern
  }
  let revUrl = '';
  // Ecken von Hand: falls die Blatterkennung danebenlag. Griffe per Finger, Maus oder Pfeiltasten verschieben.
  let edit = null, cornUrl = '';
  const cornDraw = () => {
    if (!edit) return;
    $$('.camhandle').forEach((b, k) => { const [x, y] = edit.c[k]; b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; });
    $('#camCornPoly').setAttribute('points', edit.c.map(([x, y]) => `${x * 100},${y * 100}`).join(' '));
  };
  function cornFit() {
    const im = $('#camCornImg'), a = $('#camCornArea'), box = $('#camCornBox'); if (!im.naturalWidth) return;
    const cs = getComputedStyle(a), W = a.clientWidth - parseFloat(cs.paddingLeft) * 2, H = a.clientHeight - parseFloat(cs.paddingTop) * 2, k = Math.min(W / im.naturalWidth, H / im.naturalHeight);
    box.style.width = im.naturalWidth * k + 'px'; box.style.height = im.naturalHeight * k + 'px';
  }
  function cornOpen() {
    const sh = shots[reviewIdx]; if (!sh?.source) return;
    edit = { i: reviewIdx, c: sh.corners.map(p => p.slice()) };
    if (cornUrl) URL.revokeObjectURL(cornUrl);
    cornUrl = URL.createObjectURL(sh.source);
    $('#camCornImg').onload = cornFit; $('#camCornImg').src = cornUrl;
    $('#camCorners').hidden = false; cornDraw(); $$('.camhandle')[0].focus();
  }
  function cornClose() { edit = null; $('#camCorners').hidden = true; $('#camCornImg').removeAttribute('src'); if (cornUrl) { URL.revokeObjectURL(cornUrl); cornUrl = ''; } }
  // Doppeltipp auf „Übernehmen“ rechnet nicht zweimal; ein Fehler erscheint als Hinweis, die Seite bleibt wie sie war (nach pdfmy.ge)
  async function cornApply() {
    if (!edit || busy) return;
    const { i, c } = edit, sh = shots[i]; if (!sh) return cornClose();
    busy = true;
    try {
      const src = await shotCanvas({ blob: sh.source });
      let page = Imaging.warp(src, c);
      src.width = 0; src.height = 0;
      if (Math.max(page.width, page.height) > CAP) { const s = Imaging.scaled(page, CAP); if (s !== page) page.width = 0; page = s; }
      const n = await packShot(page, true); n.source = sh.source; n.corners = c; keepKind(sh, n);
      shots[i] = n; persist(); cornClose(); renderStrip(); review(i);
    } catch (e) { console.warn('cornApply', e); window.toast?.(T('Die Ecken ließen sich nicht übernehmen – bitte noch einmal versuchen.'), 6000); }
    finally { busy = false; }
  }
  function closeReview() { reviewIdx = -1; $('#camReview').hidden = true; }
  // Übersetzung, wo vorhanden (neue Texte ab app-v388); {n} wird ersetzt
  const T = (s, n) => { const t = typeof I18N !== 'undefined' && I18N.t ? I18N.t(s) : s; return n == null ? t : t.replace('{n}', n); };
  const mk = (tag, props = {}, style = {}) => { const e = Object.assign(document.createElement(tag), props); Object.assign(e.style, style); return e; };
  /* Rückgängig nach dem Löschen (app-v388): Leiste über dem Auslöser, verschwindet nach 7 Sekunden. Nur das zuletzt Gelöschte
     lässt sich zurückholen. Der Zwischenstand hat das Bild schon entfernt – beim Zurückholen wird es neu gesichert. */
  let undoRec = null, undoTimer = 0;
  function undoBar() {
    let b = $('#camUndo'); if (b) return b;
    b = mk('div', { id: 'camUndo' }, { position: 'absolute', left: '50%', bottom: 'calc(130px + env(safe-area-inset-bottom))', transform: 'translateX(-50%)', zIndex: '6', display: 'none', alignItems: 'center', gap: '12px', padding: '8px 8px 8px 18px', borderRadius: '999px', background: 'rgba(0,0,0,.82)', color: '#fff', fontSize: '15px', whiteSpace: 'nowrap' });
    const t = mk('span', { id: 'camUndoText' }), btn = mk('button', { type: 'button', id: 'camUndoBtn', className: 'camrevbtn ok', textContent: T('Rückgängig') });
    btn.onclick = undoDelete; b.append(t, btn); $('#camDlg').append(b);
    return b;
  }
  function showUndo(rec) {
    undoRec = rec; const b = undoBar();
    $('#camUndoText').textContent = T('Seite {n} gelöscht', rec.i + 1); b.style.display = 'flex';
    clearTimeout(undoTimer); undoTimer = setTimeout(hideUndo, 7000);
  }
  function hideUndo() { clearTimeout(undoTimer); undoRec = null; const b = $('#camUndo'); if (b) b.style.display = 'none'; }
  function undoDelete() {
    const rec = undoRec; hideUndo(); if (!rec) return;
    rec.item.saved = false;   // Bild im Zwischenstand neu ablegen
    const j = restoreAt(shots, rec); glareFix = null; persist(); renderStrip();
    window.toast?.(T('Seite {n} ist wieder da', j + 1), 2500);
  }
  async function torch(on) {
    const tr = stream?.getVideoTracks()[0];
    try { await tr.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch { return false; }
  }
  // Zurück-Geste und Herunterziehen zum Neuladen passieren beim Ausrichten leicht und würden die Seite verlassen, die Aufnahmen wären weg:
  // eigener Verlaufseintrag und kein Neuladen per Geste, solange die Kamera offen ist
  let histGuard = false;
  function guardOn() {
    document.documentElement.classList.add('camguard');
    if (!histGuard) { try { history.pushState({ pdfmyCam: 1 }, ''); histGuard = true; } catch {} }
  }
  function guardOff() {
    document.documentElement.classList.remove('camguard');
    if (histGuard) { histGuard = false; try { if (history.state?.pdfmyCam) history.back(); } catch {} }
  }
  // Zurück: ohne Aufnahmen die Kamera schließen, mit Aufnahmen weiterscannen (beenden über „Fertig“ oder ×)
  function onBack() {
    if (!$('#camDlg').open) return;
    if (edit) cornClose();
    if (reviewIdx >= 0) closeReview();
    if (shots.length) { window.toast?.('Ihre Aufnahmen sind sicher. Zum Beenden auf „Fertig“ tippen.', 4000); return true; }
    close(false); return false;
  }
  addEventListener('popstate', () => { if (!histGuard) return; histGuard = false; if (onBack()) guardOn(); });
  // Bildschirm während des Scannens anlassen (lange Stapel); der Browser gibt die Sperre im Hintergrund selbst frei
  let wake = null;
  async function wakeOn() { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) { console.warn('Bildschirm wach halten:', e); } }
  function wakeOff() { wake?.release().catch(() => {}); wake = null; }
  const CAM_VIDEO = { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 4096 }, height: { ideal: 3072 }, aspectRatio: { ideal: 4 / 3 } } };   // 4:3 nutzt den ganzen Kamerasensor (16:9 schneidet oben/unten ab) – das Blatt bekommt mehr Bildpunkte
  // Zurück aus Anruf oder App-Wechsel: Bild kann eingefroren sein, die Kamera dann neu holen
  async function resume() {
    wakeOn();
    const v = $('#camVideo'), tr = stream?.getVideoTracks()[0];
    if (tr && tr.readyState === 'live' && !tr.muted) { try { await v.play(); } catch {} return; }
    try {
      stream?.getTracks().forEach(t => t.stop());
      stream = await getStream();
      v.srcObject = stream; await v.play(); await setupTrack();
    } catch (e) { console.warn('Kamera neu starten:', e); setHint('Kamera startet …'); }
  }
  /* Kamera auswählen (app-v388): Dokumentenkamera am PC, Weitwinkel/Tele am Handy. Die Wahl bleibt in diesem Browser gemerkt;
     ist die Kamera nicht mehr da (abgesteckt), gilt wieder die Grundeinstellung (Rückkamera). */
  const DEV_KEY = 'mpdf.camDev';
  const savedDev = () => { try { return localStorage.getItem(DEV_KEY) || ''; } catch { return ''; } };
  const saveDev = id => { try { id ? localStorage.setItem(DEV_KEY, id) : localStorage.removeItem(DEV_KEY); } catch {} };
  async function getStream(id = savedDev()) {
    if (!id) return navigator.mediaDevices.getUserMedia(CAM_VIDEO);
    try { return await navigator.mediaDevices.getUserMedia(camConstraints(CAM_VIDEO, id)); }
    catch (e) {
      if (e.name !== 'OverconstrainedError' && e.name !== 'NotFoundError' && e.name !== 'NotReadableError') throw e;
      console.warn('Gemerkte Kamera nicht verfügbar:', e); saveDev('');
      return navigator.mediaDevices.getUserMedia(CAM_VIDEO);
    }
  }
  // Auswahlliste neben „Art der Vorlage“ – nur sichtbar, wenn es mehr als eine Kamera gibt
  function devSelect() {
    let s = $('#camDev'); if (s) return s;
    s = mk('select', { id: 'camDev', className: 'cammode', hidden: true, title: T('Kamera wählen, z. B. Dokumentenkamera oder Weitwinkel') });
    s.setAttribute('aria-label', T('Kamera wählen'));
    s.onchange = () => switchCam(s.value);
    $('#camMode').after(s);
    return s;
  }
  async function fillDevices() {
    const s = devSelect();
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId);
      const cur = stream?.getVideoTracks()[0]?.getSettings?.().deviceId || '', names = camLabels(devs);
      s.replaceChildren(...devs.map((d, i) => mk('option', { value: d.deviceId, textContent: names[i], selected: d.deviceId === cur })));
      s.hidden = devs.length < 2;
    } catch (e) { console.warn('Kameras auflisten:', e); s.hidden = true; }
  }
  let switching = false;
  async function switchCam(id) {
    if (switching || !stream) return;
    switching = true; busy = true;
    const v = $('#camVideo');
    try {
      stream.getTracks().forEach(t => t.stop());
      stream = await getStream(id); saveDev(id);
      v.srcObject = stream; try { await v.play(); } catch {}
      smooth = null; lastDet = null; camWDet = null; shutter = new AutoShutter();
      await setupTrack();
    } catch (e) {
      console.warn('Kamera wechseln:', e); window.toast?.(T('Diese Kamera lässt sich nicht öffnen – PDFMy nimmt wieder die Standardkamera.'), 5000);
      try { saveDev(''); stream = await getStream(''); v.srcObject = stream; await v.play(); await setupTrack(); } catch (e2) { console.warn(e2); }
    } finally { switching = false; busy = false; }
  }
  /* Nach jedem Kamerastart: höchste Auflösung, Dauerfokus, Licht, Zoom und Antippen-Fokus nach den Fähigkeiten der Kamera.
     Was die Kamera nicht kann, bleibt unsichtbar (app-v388; vorher fest in open). */
  let caps = {};
  async function setupTrack() {
    const v = $('#camVideo'), track = stream?.getVideoTracks()[0]; if (!track) return;
    caps = track.getCapabilities?.() || {};
    // Viele Handys starten mit mittlerer Auflösung – die höchste anfordern (iPhone oft 4K), damit auch kleine Schrift scharf ist
    if (caps.width?.max && caps.height?.max && caps.width.max > (v.videoWidth || 0)) {
      try { await track.applyConstraints({ width: { ideal: caps.width.max }, height: { ideal: caps.height.max } }); } catch (e) { console.warn('Auflösung:', e); }
    }
    if (caps.focusMode?.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    $('#camTorch').hidden = !caps.torch; $('#camTorch').setAttribute('aria-pressed', 'false');
    const z = zoomInput(), zc = caps.zoom;
    if (zc && zc.max > zc.min) {
      Object.assign(z, { min: zc.min, max: zc.max, step: zc.step || 0.1, value: track.getSettings?.().zoom ?? zc.min }); z.hidden = false;
    } else z.hidden = true;
    fillDevices();
  }
  /* Zoom (app-v388): Schieberegler oben und zwei Finger auf dem Bild – nur wenn die Kamera Zoom meldet (Chrome/Android). */
  function zoomInput() {
    let z = $('#camZoom'); if (z) return z;
    z = mk('input', { id: 'camZoom', type: 'range', hidden: true, title: T('Zoom') }, { width: '110px', accentColor: '#4ade80' });
    z.setAttribute('aria-label', T('Zoom'));
    z.oninput = () => setZoom(+z.value);
    $('#camMode').parentNode.append(z);
    return z;
  }
  let zoomRaf = 0, zoomWant = null;
  function setZoom(val) {
    if (!caps.zoom) return;
    zoomWant = val; $('#camZoom').value = val;
    if (zoomRaf) return;
    zoomRaf = requestAnimationFrame(() => { zoomRaf = 0; stream?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ zoom: zoomWant }] }).catch(e => console.warn('Zoom:', e)); });
  }
  /* Antippen zum Scharfstellen (app-v388): Stelle für Fokus und Belichtung (pointsOfInterest), wo der Browser das kann – sonst geschieht nichts.
     Mit Dauerfokus bleibt die Kamera an dieser Stelle scharf, sonst einmal scharfstellen. */
  const canFocusTap = () => !!(navigator.mediaDevices?.getSupportedConstraints?.().pointsOfInterest && caps.focusMode?.length);
  async function focusAt(cx, cy) {
    const v = $('#camVideo'), p = toVideoPoint(cx, cy, v.getBoundingClientRect(), v.videoWidth, v.videoHeight);
    if (!p || !canFocusTap()) return;
    const fm = caps.focusMode.includes('continuous') ? 'continuous' : caps.focusMode.includes('single-shot') ? 'single-shot' : null;
    try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ pointsOfInterest: [p], ...(fm ? { focusMode: fm } : {}) }] }); } catch (e) { console.warn('Fokus:', e); return; }
    // kurzer Ring an der Stelle als Rückmeldung
    const st = $('.camstage'), r = st.getBoundingClientRect(), ring = mk('div', {}, { position: 'absolute', left: cx - r.left - 32 + 'px', top: cy - r.top - 32 + 'px', width: '64px', height: '64px', border: '2px solid #fde047', borderRadius: '50%', pointerEvents: 'none', transition: 'opacity .6s', zIndex: '1' });
    st.append(ring); setTimeout(() => { ring.style.opacity = '0'; }, 700); setTimeout(() => ring.remove(), 1400);
  }
  function wireGestures() {
    const st = $('.camstage'); if (!st) return;
    st.style.touchAction = 'none';   // zwei Finger zoomen die Kamera, nicht die Seite
    const pts = new Map(); let pinch = null, tap = null;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    st.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) tap = { x: e.clientX, y: e.clientY, t: performance.now() };
      else { tap = null; if (pts.size === 2 && caps.zoom && caps.zoom.max > caps.zoom.min) pinch = { d0: dist(), z0: +$('#camZoom').value || caps.zoom.min }; }
    });
    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) tap = null;
      if (pinch && pts.size === 2) setZoom(pinchZoom(pinch.z0, pinch.d0, dist(), caps.zoom));
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (e.type === 'pointerup' && tap && !pts.size && performance.now() - tap.t < 400) focusAt(e.clientX, e.clientY);
      if (!pts.size) tap = null;
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  }
  /* Kamera nicht erlaubt (app-v388): Bisher öffnete „Galerie“ wieder die Kamera (Dateiauswahl mit capture). Jetzt ein eigenes Fenster;
     dessen Knopf öffnet die echte Galerie – #camIn kurz ohne capture-Merkmal, danach wieder wie vorher (für „Foto-App“). */
  function pickGallery() {
    const inp = $('#camIn'); if (!inp) return;
    const cap = inp.getAttribute('capture');
    inp.removeAttribute('capture');
    const back = () => { if (cap != null) inp.setAttribute('capture', cap); inp.removeEventListener('change', back); inp.removeEventListener('cancel', back); removeEventListener('focus', later); };
    const later = () => setTimeout(back, 1500);   // ältere Browser ohne „cancel“: nach Rückkehr aus der Auswahl
    inp.addEventListener('change', back); inp.addEventListener('cancel', back); addEventListener('focus', later);
    inp.click();
  }
  function deniedDialog() {
    let d = $('#camDenied');
    if (!d) {
      d = mk('dialog', { id: 'camDenied', className: 'sharedlg' });
      const h = mk('h3', { className: 'dlgtitle', textContent: T('Kamera nicht freigegeben') });
      const p = mk('p', { textContent: T('Der Kamerazugriff wurde nicht erlaubt. Sie können die Kamera in den Browser-Einstellungen für diese Seite freigeben – oder ein vorhandenes Foto aus der Galerie wählen.') });
      const row = mk('div', { className: 'dlgrow' });
      const gal = mk('button', { type: 'button', className: 'primary', textContent: T('Foto aus der Galerie wählen') });
      const no = mk('button', { type: 'button', textContent: T('Schließen') });
      gal.onclick = () => { d.close(); pickGallery(); };   // eigener Klick → der Browser lässt die Dateiauswahl sicher zu
      no.onclick = () => d.close();
      row.append(no, gal); d.append(h, p, row); document.body.append(d);
      h.id = 'camDeniedT'; d.setAttribute('aria-labelledby', 'camDeniedT');
    }
    d.showModal(); d.querySelector('.primary').focus();
  }
  let closing = false;
  async function close(deliver) {
    if (closing || busy) return;   // läuft gerade eine Aufnahme, nicht mittendrin schließen – sie käme sonst nicht mehr an (nach pdfmy.ge)
    if (edit) cornClose();
    closing = true;
    guardOff(); wakeOff();
    cancelAnimationFrame(raf); raf = 0;
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    $('#camDlg').close(); hideUndo();
    if (revUrl) { URL.revokeObjectURL(revUrl); revUrl = ''; }
    const list = [], id = cid;
    cid = '';
    try {
      if (deliver) for (const g of groupShots(shots.map(s => s.mode))) {
        const cs = []; for (const k of g) cs.push(await shotCanvas(shots[k]));
        const m = shots[g[0]].mode;
        if (m === 'id' && typeof ScanPlus !== 'undefined') { const c = ScanPlus.composeId(cs); cs.forEach(x => { x.width = 0; }); c.scanMode = 'id'; list.push(c); }
        else if (m === 'pass') for (const c of cs) { const p = composePass(c); c.width = 0; p.scanMode = 'id'; list.push(p); }   // Reisepass ID-3 (app-v388)
        else for (const c of cs) { if (m === 'wb') c.scanMode = 'whiteboard'; list.push(c); }
      }
      shots = [];
    }
    finally { closing = false; }
    // Übergeben: Der Zwischenstand bleibt, bis der Absturzschutz die Seiten gesichert hat (rescueSave in pro.js)
    if (deliver && list.length && onDone) { handed.push(id); onDone(list); }
    else dropBackup(id);
  }
  async function open(done, fallback) {
    onDone = done;
    if (!navigator.mediaDevices?.getUserMedia) { fallback?.(); return; }
    try {
      stream = await getStream();
    } catch (e) {
      console.warn('Kamera:', e);
      // nicht erlaubt: Fenster mit „Foto aus der Galerie wählen“ (öffnet wirklich die Galerie, nicht wieder die Kamera) (app-v388)
      if (e.name === 'NotAllowedError' && $('#camIn')) { deniedDialog(); return; }
      fallback?.(); return;
    }
    shots = []; glareFix = null; retake = -1; mode = 'doc'; if ($('#camMode')) $('#camMode').value = 'doc'; cid = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); shutter = new AutoShutter(); auto =(() => { try { return localStorage.getItem('mpdf.camAuto') !== '0'; } catch { return true; } })();
    $('#camAuto').checked = auto;
    const v = $('#camVideo'); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.muted = true; v.playsInline = true; v.srcObject = stream;
    $('#camDlg').showModal(); guardOn(); wakeOn(); renderStrip();
    try { await v.play(); } catch {}
    await setupTrack();
    smooth = null; searchSince = 0; lastDet = null; camWDet = null; closeReview(); hideUndo();
    raf = requestAnimationFrame(tick);
  }
  document.addEventListener('DOMContentLoaded', () => {});
  if (document.readyState !== 'loading') wire(); else document.addEventListener('DOMContentLoaded', wire);
  function wire() {
    if (!$('#camDlg')) return;
    // Weitere Arten der Vorlage (app-v388): Buch von rechts nach links und Reisepass (ID-3) – nur ergänzen, falls index.html sie noch nicht hat
    const ms = $('#camMode');
    if (ms && !ms.querySelector('option[value="bookr"]')) ms.querySelector('option[value="book"]')?.after(mk('option', { value: 'bookr', textContent: T('Buch (rechts → links)') }));
    if (ms && !ms.querySelector('option[value="pass"]')) ms.querySelector('option[value="id"]')?.after(mk('option', { value: 'pass', textContent: T('Reisepass') }));
    wireGestures();
    $('#camDlg').addEventListener('cancel', e => { e.preventDefault(); onBack(); });   // Android-Zurück schließt Dialoge sonst selbst, die Kamera liefe weiter
    $('#camShutter').onclick = () => capture(lastDet);
    // Foto-App: volle Auflösung der Handykamera (iPhone liefert im Browser nur ein Videobild); bisherige Aufnahmen werden übernommen
    $('#camPhotoApp').onclick = () => { const had = shots.length; close(true); setTimeout(() => document.querySelector('#camIn')?.click(), had ? 400 : 0); };
    $('#camRevBack').onclick = closeReview;
    $('#camRevOk').onclick = closeReview;   // vorher Inline-onclick – auf pdfmy.de von der CSP blockiert, „Passt“ tat nichts
    $('#camRevCorners').onclick = cornOpen; $('#camCornCancel').onclick = cornClose; $('#camCornOk').onclick = cornApply;
    addEventListener('resize', () => { if (edit) cornFit(); });
    $$('.camhandle').forEach((b, k) => {
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); b.dataset.drag = '1'; e.preventDefault(); };
      b.onpointerup = b.onpointercancel = () => { delete b.dataset.drag; };
      b.onpointermove = e => { if (!b.dataset.drag || !edit) return; const r = $('#camCornBox').getBoundingClientRect(); edit.c[k] = [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; cornDraw(); };
      b.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !edit) return; e.preventDefault(); const s = e.shiftKey ? 0.002 : 0.01; edit.c[k] = [Math.max(0, Math.min(1, edit.c[k][0] + d[0] * s)), Math.max(0, Math.min(1, edit.c[k][1] + d[1] * s))]; cornDraw(); };
    });
    // Löschen mit Rückgängig (app-v388): Seite verschwindet sofort, lässt sich aber einige Sekunden lang zurückholen
    $('#camRevDel').onclick = () => { const i = reviewIdx, rec = removeAt(shots, i); if (!rec) return; glareFix = null; persist(); renderStrip(); closeReview(); showUndo(rec); };
    $('#camRevRot').onclick = async () => { const i = reviewIdx, sh = shots[i]; if (!sh) return; const c = await shotCanvas(sh), r = Imaging.rotate90(c, 90); c.width = 0; const { blurry, glare } = sh; shots[i] = await packShot(r, sh.cropped); Object.assign(shots[i], { blurry, glare }); keepKind(sh, shots[i]); persist(); renderStrip(); review(i); };
    $('#camDone').onclick = () => close(true);
    // Neu aufnehmen, Blättern, Reihenfolge ändern (app-v383)
    $('#camRevRetake').onclick = () => { if (reviewIdx < 0) return; retake = reviewIdx; mode = shots[retake].mode || 'doc'; $('#camMode').value = mode; closeReview(); shutter = new AutoShutter(); setHint(modeHint()); };
    const go = d => { if (reviewIdx >= 0 && shots[reviewIdx + d]) review(reviewIdx + d); };
    $('#camRevPrev').onclick = () => go(-1); $('#camRevNext').onclick = () => go(1);
    const mv = d => { if (reviewIdx < 0) return; const j = moveItem(shots, reviewIdx, d); glareFix = null; persist(); renderStrip(); review(j); };
    $('#camRevLeft').onclick = () => mv(-1); $('#camRevRight').onclick = () => mv(1);
    $('#camReview').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); e.altKey ? mv(-1) : go(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); e.altKey ? mv(1) : go(1); } });
    let sx = null;
    $('#camRevImg').addEventListener('pointerdown', e => { sx = e.clientX; });
    $('#camRevImg').addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
    $('#camMode').onchange = e => { mode = e.target.value; retake = -1; shutter = new AutoShutter(); setHint(modeHint()); };
    // Anruf oder App-Wechsel: Das Handy kann die Seite im Hintergrund beenden – bisherige Aufnahmen ins Dokument übernehmen
    // (dort greift der Absturzschutz); weiterscannen mit „Kamera“ hängt neue Seiten hinten an
    document.addEventListener('visibilitychange', () => { if (document.hidden && stream && shots.length) close(true); else if (!document.hidden && $('#camDlg').open) resume(); });
    $('#camClose').onclick = () => { if (shots.length && !confirm(`${shots.length} aufgenommene Seite(n) verwerfen?`)) return; close(false); };
    $('#camAuto').onchange = e => { auto = e.target.checked; try { localStorage.setItem('mpdf.camAuto', auto ? '1' : '0'); } catch {} shutter = new AutoShutter(); };
    $('#camTorch').onclick = async () => { const on = $('#camTorch').getAttribute('aria-pressed') !== 'true'; if (await torch(on)) $('#camTorch').setAttribute('aria-pressed', String(on)); };
  }
  root.Camera = { open, close, backups, restoreBackup, dropBackup, get handed() { return handed; }, get shots() { return shots; } };
})(typeof self !== 'undefined' ? self : this);
