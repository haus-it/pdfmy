// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Web Worker: Live-Blatterkennung der Kamera im Hintergrund (app-v384). Das Kamerabild bleibt auch auf einfachen Handys flüssig,
   weil die Erkennung (mehrere Kandidaten, Nachführen, Schattenprüfung) nicht mehr im Hauptprogramm rechnet.
   Ein: { id, buf (RGBA-Puffer, übertragen), W, H }   Aus: { id, r (Ergebnis von DocDetect.findDocument) } oder { id, error } */
importScripts('docdetect.js');
self.onmessage = e => {
  const { id, buf, W, H } = e.data;
  try { self.postMessage({ id, r: DocDetect.findDocument(new Uint8ClampedArray(buf), W, H) }); }
  catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
};
