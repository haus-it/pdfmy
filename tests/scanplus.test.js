// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/scanplus.js');

// Scan mit weißem Deckel; Belege = Papier mit Schriftzeilen und leichtem Kantenschatten
function glass(W, H, items, bg = 238) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = bg; d[i * 4 + 3] = 255; }
  const set = (x, y, v) => { const j = (y * W + x) * 4; d[j] = d[j + 1] = d[j + 2] = v; };
  for (const [x0, y0, x1, y1] of items) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || y === y0 || y === y1;
      const ink = (y - y0) % 16 < 3 && x > x0 + 8 && x < x1 - 8 && (y - y0) > 10 && (y1 - y) > 10 && (x * 7 + y) % 11 > 3;
      set(x, y, edge ? 190 : ink ? 40 : 250);
    }
  }
  return d;
}

test('Mehrere Belege auf dem Scannerglas: einzeln, in Lesereihenfolge', () => {
  const W = 840, H = 1188;
  const items = [[60, 80, 360, 600], [460, 90, 780, 520], [80, 720, 520, 1050]];
  const r = P.findItems(glass(W, H, items), W, H);
  assert.equal(r.length, 3);
  r.forEach((b, i) => {
    const [x0, y0, x1, y1] = items[i];
    assert.ok(Math.abs(b.x0 - x0 / W) < 0.03 && Math.abs(b.x1 - x1 / W) < 0.03, `Beleg ${i + 1} waagerecht`);
    assert.ok(Math.abs(b.y0 - y0 / H) < 0.03 && Math.abs(b.y1 - y1 / H) < 0.03, `Beleg ${i + 1} senkrecht`);
  });
});

test('Ein einzelnes Blatt und ein leerer Scan ergeben keine Trennung', () => {
  const W = 600, H = 850;
  assert.deepEqual(P.findItems(glass(W, H, [[40, 40, 560, 810]]), W, H), []);
  assert.deepEqual(P.findItems(glass(W, H, []), W, H), []);
});

test('Absätze eines Kassenbons bleiben ein Beleg', () => {
  const W = 840, H = 1188, d = glass(W, H, [[100, 100, 400, 1000], [520, 100, 760, 400]]);
  // Leerraum von 12 px (≈ 3 mm) mitten im Bon: kein Kantenschatten dort – bleibt trotzdem zusammen
  for (let y = 500; y < 512; y++) for (let x = 100; x <= 400; x++) { const j = (y * W + x) * 4; if (x > 100 && x < 400) d[j] = d[j + 1] = d[j + 2] = 250; }
  assert.equal(P.findItems(d, W, H).length, 2);
});

test('Bundsteg: Schatten der Bindung wird gefunden, sonst Mitte', () => {
  const n = 400, prof = Array.from({ length: n }, (_, i) => 230 - (Math.abs(i - 212) < 6 ? 60 : 0));
  assert.ok(Math.abs(P.gutter(prof) - 212 / 399) < 0.01);
  assert.equal(P.gutter(Array(n).fill(230)), 0.5);
  // dunkle Abbildung weit außen zählt nicht
  const p2 = Array.from({ length: n }, (_, i) => (i < 60 ? 40 : 230));
  assert.equal(P.gutter(p2), 0.5);
});

test('Ausweiskopie: Karten in Originalgröße (85,6 × 54 mm) auf A4', () => {
  const L = P.idLayout(300);
  assert.deepEqual([L.W, L.H], [2480, 3508]);
  for (const r of L.rects) {
    assert.ok(Math.abs(r.w / 300 * 25.4 - 85.6) < 0.1 && Math.abs(r.h / 300 * 25.4 - 54) < 0.1);
    assert.ok(Math.abs(r.x + r.w / 2 - L.W / 2) <= 1, 'mittig');
  }
  assert.ok(L.rects[1].y > L.rects[0].y + L.rects[0].h, 'Rückseite unter der Vorderseite, ohne Überlappung');
});

test('Visitenkarte: Name, Firma, Funktion, Telefon, Mobil, E-Mail, Web, Anschrift', () => {
  const c = P.parseCard(`Mustermann & Partner GmbH
Dr. Erika Mustermann
Geschäftsführerin
Hauptstraße 12a
33102 Paderborn
Tel. +49 5251 123456 · Fax +49 5251 123457
Mobil 0171 2345678
erika.mustermann@mustermann-partner.de
www.mustermann-partner.de`);
  assert.equal(c.prefix, 'Dr.');
  assert.equal(c.first, 'Erika'); assert.equal(c.last, 'Mustermann');
  assert.equal(c.org, 'Mustermann & Partner GmbH');
  assert.equal(c.title, 'Geschäftsführerin');
  assert.deepEqual(c.tel.map(t => t.type), ['WORK', 'FAX', 'CELL']);
  assert.equal(c.tel[0].nr, '+49 5251 123456');
  assert.equal(c.email, 'erika.mustermann@mustermann-partner.de');
  assert.equal(c.url, 'www.mustermann-partner.de');
  assert.deepEqual([c.street, c.zip, c.city], ['Hauptstraße 12a', '33102', 'Paderborn']);
});

test('Visitenkarte: Adelsprädikat, Anschrift in einer Zeile, Firma ohne Rechtsform aus der E-Mail-Domain', () => {
  const c = P.parseCard(`Hans von Berg
Vertrieb
Bergwerk Werkzeuge
Am Markt 3, 80331 München
T +49 89 9876543
hans.vonberg@bergwerk.de`);
  assert.equal(c.first, 'Hans'); assert.equal(c.last, 'von Berg');
  assert.equal(c.title, 'Vertrieb');
  assert.equal(c.org, 'Bergwerk Werkzeuge');
  assert.deepEqual([c.street, c.zip, c.city], ['Am Markt 3', '80331', 'München']);
  assert.equal(c.tel.length, 1); assert.equal(c.tel[0].type, 'WORK');
});

test('vCard 3.0: Pflichtfelder, Sonderzeichen maskiert, CRLF', () => {
  const v = P.toVcf({ prefix: 'Dr.', first: 'Erika', last: 'Mustermann', org: 'A; B, C GmbH', title: '', tel: [{ type: 'CELL', nr: '0171 2345678' }], email: 'e@x.de', url: 'www.x.de', street: 'Weg 1', zip: '12345', city: 'Ort' });
  const L = v.split('\r\n');
  assert.equal(L[0], 'BEGIN:VCARD'); assert.equal(L[1], 'VERSION:3.0');
  assert.ok(L.includes('N:Mustermann;Erika;;Dr.;'));
  assert.ok(L.includes('FN:Dr. Erika Mustermann'));
  assert.ok(L.includes('ORG:A\\; B\\, C GmbH'));
  assert.ok(L.includes('TEL;TYPE=CELL:0171 2345678'));
  assert.ok(L.includes('URL:https://www.x.de'));
  assert.ok(L.includes('ADR;TYPE=WORK:;;Weg 1;Ort;;12345;'));
  assert.ok(v.endsWith('END:VCARD\r\n'));
  assert.ok(!L.some(l => l.startsWith('TITLE')), 'leere Felder weggelassen');
});
