// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// app-v411: Erkannten Text prüfen – unsichere Wörter der Texterkennung nacheinander verbessern (Lücke K24, wie Acrobat Pro)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const app = R('js/app.js'), html = R('index.html');
const grab = re => { const m = app.match(re); assert.ok(m, 'fehlt: ' + re); return m[0]; };

test('K24: Sicherheit je Wort aus der Texterkennung', () => {
  assert.match(app, /h: \(x\.bbox\.y1 - x\.bbox\.y0\) \/ img\.height, c: Math\.round\(x\.confidence\) \}\);/);
});

test('K24: unsichere Wörter finden, verbessern, löschen – Seitentext wird mit geändert', () => {
  const code = [grab(/^const OCR_UNSURE = .*$/m), grab(/^const ocrSuspects = [\s\S]*?\n  \.filter\(.*\n/m), 'let ocrChk = null;',
    grab(/^function ocrCheckApply\(val\) \{[\s\S]*?\n\}/m)].join('\n');
  const H = new Function('state', 'ocrCheckNext', code + '\nreturn { ocrSuspects, ocrCheckApply, set: v => { ocrChk = v; }, get: () => ocrChk };');
  const words = [{ t: 'Stadtwerke', c: 96 }, { t: 'Rechmmg', c: 41 }, { t: 'Nr.', c: 90 }, { t: '~', c: 20 }, { t: 'Betrag', c: 88 }, { t: 'Rechmmg', c: 50 }, { t: '|', c: 30 }, { t: '1.234,S6', c: 60 }]
    .map((w, i) => ({ ...w, x: i / 10, y: 0.1, w: 0.05, h: 0.02 }));
  const p = { ocr: { text: 'Stadtwerke\nRechmmg Nr. ~\nBetrag Rechmmg | 1.234,S6', words, allWords: words.map(w => ({ ...w })) } };
  const state = { pages: [p], dirty: false }; let next = 0;
  const h = H(state, () => { next++; });
  const list = h.ocrSuspects();
  assert.deepEqual(list.map(x => x.w.t), ['Rechmmg', 'Rechmmg', '1.234,S6'], 'nur Wörter mit Buchstaben/Ziffern unter 75 %');
  h.set({ list: list.map(({ p, w }) => ({ p, w })), k: 1, fixed: 0 });
  h.ocrCheckApply('Rechnung');   // zweites „Rechmmg“ – nur diese Stelle
  assert.equal(p.ocr.text, 'Stadtwerke\nRechmmg Nr. ~\nBetrag Rechnung | 1.234,S6');
  assert.equal(words[5].t, 'Rechnung'); assert.equal(p.ocr.allWords[5].t, 'Rechnung'); assert.equal(words[5].ok, true);
  h.get().k = 2; h.ocrCheckApply('');   // leer = Wort löschen
  assert.equal(p.ocr.text, 'Stadtwerke\nRechmmg Nr. ~\nBetrag Rechnung | ');
  assert.ok(!p.ocr.words.some(w => w.t === '1.234,S6')); assert.ok(!p.ocr.allWords.some(w => w.t === '1.234,S6'));
  assert.equal(h.get().fixed, 2); assert.equal(state.dirty, true); assert.equal(next, 2);
  assert.deepEqual(h.ocrSuspects().map(x => x.w.t), ['Rechmmg'], 'geprüfte Wörter kommen nicht wieder');
});

test('K24: Menü, Dialog, Tastatur und Übersetzungen', () => {
  assert.match(html, /id="btnOcrAll"[\s\S]*?<\/button>\s*<button class="mi doc" id="btnOcrCheck"/, 'gleich nach „Texterkennung für alle Seiten“');
  for (const id of ['ocrChkDlg', 'ocrChkForm', 'ocrChkPos', 'ocrChkImg', 'ocrChkIn', 'ocrChkDone', 'ocrChkBack', 'ocrChkSkip']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /<label for="ocrChkIn">Erkanntes Wort<\/label>/, 'Eingabefeld mit Beschriftung (Screenreader)');
  assert.match(html, /id="ocrChkPos" aria-live="polite"/, 'Fortschritt wird angesagt');
  assert.match(html, /<button type="submit" class="primary">Übernehmen<\/button>/, 'Enter übernimmt');
  const en = JSON.parse(R('i18n/en-GB.json'));
  for (const k of ['Erkannten Text prüfen', 'Erkanntes Wort', 'Seite {0} – Wort {1} von {2}', 'Erkannten Text geprüft: {0} Wort/Wörter verbessert.', 'Überspringen', 'Zurück']) assert.ok(en[k], k);
  assert.match(R('tools/site/hilfe.html'), /Erkannten Text prüfen/);
});
