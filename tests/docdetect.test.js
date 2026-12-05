// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/docdetect.js');

test('Abbildungen finden: Foto und farbiges Logo, Schrift nicht', () => {
  const W = 600, H = 800, d = new Uint8ClampedArray(W * H * 4).fill(255);
  const px = (x, y, r, g, b) => { const o = (y * W + x) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; };
  let s = 3; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let y = 300; y < 500; y++) for (let x = 100; x < 400; x++) { const v = 60 + rnd() * 150; px(x, y, v, v * 0.9, v * 0.7); }   // Foto 300×200
  for (let y = 40; y < 90; y++) for (let x = 450; x < 560; x++) px(x, y, 200, 30, 40);                                            // rotes Logo
  const words = [];
  for (let row = 0; row < 6; row++) for (let k = 0; k < 8; k++) {                                                                  // schwarze Schrift
    const x0 = 60 + k * 60, y0 = 560 + row * 30; for (let y = y0; y < y0 + 12; y++) for (let x = x0; x < x0 + 40; x++) if ((x + y) % 3) px(x, y, 0, 0, 0);
    words.push({ x: x0 / W, y: y0 / H, w: 40 / W, h: 12 / H });
  }
  const f = D.findFigures(d, W, H, words);
  assert.equal(f.length, 2, JSON.stringify(f));
  assert.ok(Math.abs(f[0].x - 100 / W) < 0.02 && Math.abs(f[0].w - 300 / W) < 0.03 && Math.abs(f[0].h - 200 / H) < 0.03, 'Foto: ' + JSON.stringify(f[0]));
  assert.ok(Math.abs(f[1].x - 450 / W) < 0.02 && Math.abs(f[1].y - 40 / H) < 0.02, 'Logo: ' + JSON.stringify(f[1]));
});

test('Tabellenlinien entfernen: dünne Rahmen weg, Schrift und dicke Balken bleiben', () => {
  const W = 400, H = 300, d = new Uint8ClampedArray(W * H * 4).fill(255);
  const px = (x, y, v = 0) => { const o = (y * W + x) * 4; d[o] = d[o + 1] = d[o + 2] = v; };
  const isDark = (x, y) => d[(y * W + x) * 4] < 150;
  for (let x = 20; x < 380; x++) for (const y of [50, 51, 150, 250]) px(x, y);        // waagrechte Rahmenlinien (1–2 px)
  for (let y = 50; y <= 250; y++) for (const x of [20, 200, 379]) px(x, y);          // senkrechte Rahmenlinien
  for (let y = 80; y < 100; y++) for (let x = 40; x < 44; x++) px(x, y);             // „Buchstabe“: kurzer dicker Strich
  for (let x = 60; x < 70; x++) px(x, 120);                                          // kurzer waagrechter Strich (z. B. Querstrich „t“)
  for (let y = 270; y < 290; y++) for (let x = 20; x < 380; x++) px(x, y);           // dicker schwarzer Balken
  const n = D.removeLines(d, W, H);
  assert.ok(n > 1500, 'Linien entfernt: ' + n);
  assert.ok(!isDark(100, 50) && !isDark(100, 150) && !isDark(20, 120) && !isDark(200, 200), 'Rahmen weg');
  assert.ok(isDark(41, 90) && isDark(65, 120), 'Schrift bleibt');
  assert.ok(isDark(100, 280) && isDark(20, 280), 'Balken bleibt');
});

// Synthetisches Handyfoto: Blatt (Viereck) mit Schriftzeilen auf einem Untergrund, mit Licht, Schatten und Rauschen
function scene({ W = 480, H = 640, quad, bg = 'dark', light = 0, shadow = 0, seed = 7, text = true, hand = false, kopf = null, kante = 0, band = null, paper = null }) {
  let s = seed; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const Q = quad.map(([x, y]) => [x * W, y * H]);
  const inside = (x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = Q[i], [xj, yj] = Q[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const distOut = (x, y) => Math.min(...Q.map((a, i) => { const b = Q[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));
  const ys = Q.map(p => p[1]), top = Math.min(...ys), bot = Math.max(...ys);
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let cov = 0; for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) cov += inside(x + ox, y + oy) ? 0.25 : 0;
    const n = (rnd() - 0.5) * 10;
    let B;
    if (bg === 'dark') B = [62 + n, 52 + n, 48 + n];
    else if (bg === 'wood') { const st = Math.sin(x * 0.09 + Math.sin(y * 0.02) * 3) * 18; B = [188 + st + n, 146 + st + n, 104 + st * 0.6 + n]; }
    else if (bg === 'white') B = [226 + n, 226 + n, 222 + n];
    else if (bg === 'check') { const c = ((x / 12 | 0) + (y / 12 | 0)) % 2; B = c ? [235 + n, 235 + n, 235 + n] : [180 + n, 40 + n, 40 + n]; }   // karierte Tischdecke
    else if (bg === 'newspaper') { const v = (x % 5 < 2 && y % 9 < 3 && rnd() > 0.3) ? 60 : 215; B = [v + n, v + n, v - 4 + n]; }   // Zeitung als Unterlage
    else B = [120 + n * 3, 118 + n * 3, 125 + n * 3];
    if (shadow && cov < 1) { const dd = distOut(x + 0.5, y + 0.5); if (dd < 10) B = B.map(v => v - shadow * (1 - dd / 10)); }
    const lf = 1 - light * (x / W * 0.6 + y / H * 0.4);
    let p = 246 * lf + n * 0.5;
    if (text && cov > 0) { const rel = (y - top) / (bot - top); if (rel > 0.15 && rel < 0.8 && (y % 14) < 3 && distOut(x, y) > W * 0.08 && ((x * 7 + y) % 23) > 4) p = 40; }
    let C = paper ? paper.map(v => v * p / 246) : [p, p, p * 0.99];
    if (hand && cov > 0 && x < W * 0.33 && y > H * 0.82) C = [205, 160, 135];   // Daumen auf dem Blatt
    if (kopf && cov > 0) {   // Briefkopf: randloser Farbbalken bzw. durchgehende Linie, parallel zur oberen Blattkante
      const [a, b] = Q, L = Math.hypot(b[0] - a[0], b[1] - a[1]), dist = Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / L, hgt = bot - top;
      if (kopf.linie ? Math.abs(dist - kopf.linie * hgt) < 1.5 : dist < kopf.h * hgt) C = kopf.c;
    }
    if (kante && y < kante * H) B = [150 + n, 150 + n, 150 + n];   // Tischkante oberhalb des Blatts (zweiter Untergrund)
    const f = band && y > band[0] * H && y < band[1] * H ? band[2] : 1;   // Schatten von Handy oder Arm quer übers Bild
    for (let k = 0; k < 3; k++) d[(y * W + x) * 4 + k] = (B[k] * (1 - cov) + C[k] * cov) * f;
    d[(y * W + x) * 4 + 3] = 255;
  }
  return { d, W, H };
}
const err = (a, b) => Math.max(...a.map(([x, y], i) => Math.hypot(x - b[i][0], y - b[i][1])));
const straight = [[0.15, 0.12], [0.85, 0.12], [0.85, 0.9], [0.15, 0.9]];
const persp = [[0.22, 0.14], [0.8, 0.1], [0.9, 0.92], [0.1, 0.88]];
const rot = (() => { const c = [0.5, 0.5], a = 22 * Math.PI / 180; return [[-0.27, -0.33], [0.27, -0.33], [0.27, 0.33], [-0.27, 0.33]].map(([x, y]) => [c[0] + (x * Math.cos(a) - y * Math.sin(a) * 0.75), c[1] + (x * Math.sin(a) / 0.75 + y * Math.cos(a))]); })();

const cases = [
  ['dunkler Untergrund', { quad: straight, bg: 'dark' }],
  ['Perspektive', { quad: persp, bg: 'dark' }],
  ['Holztisch, schräge Perspektive', { quad: persp, bg: 'wood' }],
  ['gedreht um 22°', { quad: rot, bg: 'gray' }],
  ['weißer Tisch mit leichtem Schatten', { quad: persp, bg: 'white', shadow: 14 }],
  ['ungleichmäßiges Licht', { quad: persp, bg: 'gray', light: 0.35 }],
  ['Daumen am Rand', { quad: straight, bg: 'wood', hand: true }],
  ['heller Untergrund ohne Schrift', { quad: persp, bg: 'white', shadow: 10, text: false }],
  // Briefkopf darf nicht abgeschnitten werden (Rückmeldung 20.11.2026: Rechnung ohne Briefkopf und Logo gescannt)
  ['Briefkopf: blauer Balken randlos, dunkler Tisch', { quad: straight, bg: 'dark', kopf: { h: 0.12, c: [20, 60, 140] } }],
  ['Briefkopf: roter Balken randlos, Holztisch, Perspektive', { quad: persp, bg: 'wood', kopf: { h: 0.1, c: [190, 30, 30] } }],
  ['Briefkopf: grüner Balken 25 %, gedreht', { quad: rot, bg: 'gray', kopf: { h: 0.25, c: [0, 90, 60] } }],
  ['Briefkopf: durchgehende Linie darunter, weißer Tisch', { quad: persp, bg: 'white', shadow: 14, kopf: { linie: 0.15, c: [30, 30, 30] } }],
  ['Tischkante über dem Blatt wird nicht mitgenommen', { quad: straight, bg: 'dark', kante: 0.06 }],
  // Handy-Scan besser (Meldung 2026-0022): Schatten quer über dem Blatt, kleine Belege, farbiges Papier
  ['Handyschatten quer über dem Blatt, Holztisch', { quad: straight, bg: 'wood', band: [0.2, 0.5, 0.55] }],
  ['Postkarte klein im Bild (rund 10 %)', { quad: [[0.3, 0.38], [0.72, 0.37], [0.73, 0.6], [0.31, 0.61]], bg: 'dark' }],
  ['rosa Durchschlag', { quad: persp, bg: 'dark', paper: [250, 215, 225] }],
  ['hellblaues Formular auf Holz', { quad: persp, bg: 'wood', paper: [200, 220, 245] }],
  ['karierte Tischdecke in Live-Auflösung (Karo ist kein Schatten)', { W: 240, H: 320, quad: persp, bg: 'check' }],
  ['Handyschatten in Live-Auflösung, Holztisch', { W: 240, H: 320, quad: straight, bg: 'wood', band: [0.2, 0.5, 0.55] }],
  ['Blatt auf Zeitungspapier', { quad: persp, bg: 'newspaper' }],
  ['Blatt auf Zeitungspapier, Live-Auflösung', { W: 240, H: 320, quad: straight, bg: 'newspaper' }],
];
for (const [name, o] of cases) {
  test('Blatterkennung: ' + name, () => {
    const { d, W, H } = scene(o);
    const r = D.findDocument(d, W, H);
    assert.equal(r.found, true, `nicht gefunden (score ${r.score?.toFixed(2)})`);
    const e = err(D.order(r.corners), o.quad);
    assert.ok(e < 0.015, `Ecken weichen um ${(e * 100).toFixed(1)} % ab: ${JSON.stringify(r.corners.map(p => p.map(v => +v.toFixed(3))))}`);
  });
}

test('Nachführen in voller Auflösung auf Zeitungspapier: Ecken aus der Live-Erkennung werden genau', () => {
  const o = { W: 960, H: 1280, quad: persp, bg: 'newspaper' }, { d, W, H } = scene(o);
  const hint = o.quad.map(([x, y], i) => [x + (i % 2 ? 0.012 : -0.01), y + 0.01]);
  const r = D.findDocument(d, W, H, hint);
  assert.ok(err(D.order(r.corners), o.quad) < 0.006, JSON.stringify(r.corners));
});

test('Blatterkennung: kein Blatt im Bild → nicht erkannt', () => {
  const { d, W, H } = scene({ quad: [[0.49, 0.49], [0.5, 0.49], [0.5, 0.5], [0.49, 0.5]], bg: 'wood', text: false });
  assert.equal(D.findDocument(d, W, H).found, false);
});

test('Blatterkennung: Handyschatten auf grauem Tisch – richtig erkannt oder als Schatten gemeldet, nie falsch zugeschnitten', () => {
  const o = { quad: persp, bg: 'gray', band: [0.35, 0.6, 0.6] }, { d, W, H } = scene(o), r = D.findDocument(d, W, H);
  if (r.found) assert.ok(err(D.order(r.corners), o.quad) < 0.015, 'falsch zugeschnitten: ' + JSON.stringify(r.corners));
  else assert.equal(r.shadow, true);
});

test('Blatterkennung: Schattenstreifen oder leerer Tisch ist kein Blatt', () => {
  const tiny = [[0.49, 0.49], [0.5, 0.49], [0.5, 0.5], [0.49, 0.5]];
  for (const o of [{ bg: 'wood' }, { bg: 'dark', band: [0.3, 0.6, 0.6] }, { bg: 'gray' }, { bg: 'newspaper' }, { bg: 'newspaper', W: 240, H: 320 }]) {
    const { d, W, H } = scene({ quad: tiny, text: false, ...o });
    assert.equal(D.findDocument(d, W, H).found, false, JSON.stringify(o));
  }
});

test('Nachführen mit bekannten Ecken (volle Auflösung)', () => {
  const { d, W, H } = scene({ W: 900, H: 1200, quad: persp, bg: 'wood' });
  const rough = persp.map(([x, y], i) => [x + (i % 2 ? 0.012 : -0.01), y + 0.01]);
  const r = D.findDocument(d, W, H, rough);
  assert.ok(err(r.corners, persp) < 0.006, 'Abweichung ' + err(r.corners, persp));
});

// Fotos auf dem Scannerglas (findPhoto): heller Deckel, Foto mit vielen Mitteltönen – auch in einer Ecke
function glass({ W = 413, H = 585, photo, letter = false }) {
  const d = new Uint8ClampedArray(W * H * 4); let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; let r = 246, g = 246, b = 243;
    if (photo && x >= photo[0] && x < photo[0] + photo[2] && y >= photo[1] && y < photo[1] + photo[3]) {   // Verlauf mit Struktur wie ein Foto
      const u = (x - photo[0]) / photo[2], v = (y - photo[1]) / photo[3];
      r = 60 + 140 * u + 30 * Math.sin(y / 7); g = 90 + 80 * v + 25 * Math.cos(x / 9); b = 150 - 90 * u + 20 * Math.sin((x + y) / 11);
    }
    if (letter && y > 80 && y < H - 60 && y % 14 < 3 && x > 40 && x < W - 40 && rnd() > 0.3) r = g = b = 30;   // Schriftzeilen
    if (letter && x > 300 && x < 370 && y > 30 && y < 60) { r = 190; g = 40; b = 40; }                         // kleines Logo
    d[o] = r + (rnd() - 0.5) * 6; d[o + 1] = g + (rnd() - 0.5) * 6; d[o + 2] = b + (rnd() - 0.5) * 6; d[o + 3] = 255;
  }
  return { d, W, H };
}

test('Foto in der Glasecke wird gefunden und als Foto erkannt', () => {
  const { d, W, H } = glass({ photo: [20, 20, 250, 167] }), r = D.findPhoto(d, W, H);
  assert.ok(r.found); assert.ok(r.photoLike);
  const xs = r.corners.map(p => p[0] * W), ys = r.corners.map(p => p[1] * H);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  assert.ok(Math.abs(w / h - 1.5) < 0.08, 'Seitenverhältnis ' + (w / h).toFixed(2));
});
test('Brief mit Schrift und Logo ist kein Foto', () => {
  const { d, W, H } = glass({ letter: true }), r = D.findPhoto(d, W, H);
  assert.equal(r.photoLike, false);
});
test('randloses Foto über die ganze Fläche ist ein Foto (ohne Zuschnitt)', () => {
  const { d, W, H } = glass({ photo: [0, 0, 413, 585] }), r = D.findPhoto(d, W, H);
  assert.equal(r.found, false); assert.ok(r.photoLike);
});
test('Dokument mit Bild und Text ist kein Foto', () => {
  const { d, W, H } = glass({ photo: [40, 40, 200, 140], letter: true }), r = D.findPhoto(d, W, H);
  assert.equal(r.photoLike, false);
});
