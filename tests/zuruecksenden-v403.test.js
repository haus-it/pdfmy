// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v403: Unterschriebenes Dokument mit Prüfprotokoll zurücksenden (Zeitpunkt des ersten Öffnens, ohne Tracking)
   und verständlicher Ausweichweg, wenn der Browser das Überschreiben der Originaldatei verbietet. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PRO = R('js/pro.js'), APP = R('js/app.js'), HTML = R('index.html');

test('Skripte lassen sich übersetzen', () => {
  for (const s of [PRO, APP]) assert.doesNotThrow(() => new vm.Script(s));
});

test('Signaturleiste hat „Zurücksenden“ mit Beschreibung', () => {
  assert.match(HTML, /<button type="button" class="linkbtn" id="sigSend" title="[^"]*Prüfprotokoll[^"]*">Zurücksenden<\/button><button type="button" class="linkbtn" id="sigMore">/);
  assert.match(PRO, /\$\('#sigSend'\)\.hidden = !!bad\.length/);
});

test('Rücksendung: signierte Fassung + Prüfprotokoll mit erstem Öffnen, Rücksendezeit und Prüfsumme', () => {
  assert.match(PRO, /async function sigReportBytes\(extra = \[\], titel = 'Prüfbericht Signaturprüfung'\)/);
  assert.match(PRO, /\$\('#sigReport'\)\.onclick = async \(\) => download\(await sigReportBytes\(\)/);
  assert.match(PRO, /sigReportBytes\(extra, 'Prüfprotokoll zur Rücksendung'\)/);
  for (const k of ['Erstmals in PDFMy geöffnet', 'Zurückgesendet am', "'SHA-256: ' + d._sha"]) assert.ok(PRO.includes(k), k);
  assert.match(PRO, /navigator\.share\(\{ files, title: subject, text: body \}\)/);
  assert.match(PRO, /mailto:\?subject=\$\{encodeURIComponent\(subject\)\}/);
});

test('Erstes Öffnen wird nur lokal vermerkt – kein Zählpixel, kein Server', () => {
  const a = PRO.indexOf('const OPENED_KEY'), b = PRO.indexOf("$('#sigSend').onclick"), e = PRO.indexOf('\n};', b);
  const teil = PRO.slice(a, e);
  assert.ok(a > 0 && b > a && e > b);
  assert.match(teil, /localStorage\.setItem\(OPENED_KEY/);
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|new Image\(|https?:\/\/(?!pdfmy)/.test(teil), 'keine Netzwerkzugriffe');
  assert.match(PRO, /for \(const d of sigDocs\(\)\) if \(!d\._sha\) noteOpened\(d\)/);
});

test('Erstes Öffnen: bleibt beim zweiten Aufruf gleich und begrenzt auf 300 Einträge', async () => {
  const a = PRO.indexOf('const OPENED_KEY'), e = PRO.indexOf("$('#sigSend').onclick");
  const store = {};
  const ctx = vm.createContext({ crypto: globalThis.crypto, Uint8Array, JSON, Object, Date,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } } });
  vm.runInContext(PRO.slice(a, e) + '\nthis.noteOpened = noteOpened;', ctx);
  const d = { bytes: new TextEncoder().encode('%PDF-1.7 Test') };
  const t1 = await ctx.noteOpened(d);
  await new Promise(r => setTimeout(r, 5));
  const t2 = await ctx.noteOpened({ bytes: d.bytes });
  assert.equal(t1.toISOString(), t2.toISOString());
  assert.match(d._sha, /^[0-9a-f]{64}$/);
  for (let i = 0; i < 320; i++) await ctx.noteOpened({ bytes: new TextEncoder().encode('x' + i) });
  assert.ok(Object.keys(JSON.parse(store['pdfmy.sigOpened'])).length <= 300);
});

test('Überschreiben verboten → verständliche Meldung und gleich „Speichern unter“, ohne erneutes Signieren', () => {
  const i = APP.indexOf('await od.handle.createWritable()');
  const teil = APP.slice(i, APP.indexOf('const where = await deliver(', i));
  assert.match(teil, /I18N\.t\('Die Originaldatei darf hier nicht überschrieben werden/);
  assert.match(teil, /o = \{ \.\.\.o, saveAs: true, orig: false \};/);
  assert.ok(!/konnte nicht überschrieben werden: \$\{err\.message\}/.test(APP), 'keine englische Rohmeldung mehr');
  assert.ok(!/signFlow/.test(teil), 'nicht erneut signieren');
});
