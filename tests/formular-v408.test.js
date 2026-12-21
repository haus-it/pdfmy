// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v408 (GF 20.12.2026: „besser als die Mitbewerber“): PDF-Formulare direkt auf der Seite ausfüllen,
   Vorschläge aus „Meine Angaben“ im leeren Feld, Hinweise führen auf die Seite statt in den Bereich rechts. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const FP = require('../js/formprofile.js');
const app = R('js/app.js'), html = R('index.html');

test('Lage der Felder wird beim Lesen des Formulars ermittelt (Seite, relative Box, Optionsfelder je Kästchen)', () => {
  assert.match(app, /e\.at = at/);
  assert.match(app, /getCropBox\(\)/, 'relativ zur sichtbaren Seite');
  assert.match(app, /w\.getFlags\(\) & 2\) return;\s*\/\/ versteckt/, 'versteckte Felder nicht auf der Seite');
  assert.match(app, /getRotation\(\)\.angle % 360\) return/, 'gedrehte Seiten bleiben beim Bereich rechts');
  assert.match(app, /opt: opts\[k\]/, 'Optionsfelder: jedes Kästchen mit seinem Wert');
});

test('Eingabefelder auf der Seite: gleicher Wert wie rechts, verzögert in die PDF, Fokus bleibt beim Neuzeichnen', () => {
  assert.match(app, /function formRenderPage\(ov, p\)/);
  assert.match(app, /formRenderPage\(ov, p\); ffRestore\(ffKeep\)/, 'in renderAnns eingebunden');
  assert.match(app, /ffMirror\(f\.name, v, el\); formLive\(d, \$\('#formFields'\)\)/, 'Seite → Bereich rechts');
  assert.match(app, /ffMirror\(f\.name, d\.values\[f\.name\], el\); ffSync\(d\)/, 'Bereich rechts → Seite');
  assert.match(app, /state\.ffStale = true; else renderStage\(\)/, 'kein Neuzeichnen während der Eingabe');
  assert.match(app, /closest\('\.signspot, \.reqf, \.ffw'\)\) return/, 'Klick ins Feld löst kein Werkzeug aus');
  assert.match(app, /e\.key !== 'Enter' \|\| e\.shiftKey/, 'Enter springt zum nächsten Feld');
  assert.match(html, /\.ffld\{[^}]*background:rgba\(214,232,255/, 'Felder hellblau sichtbar');
  assert.match(html, /\.ffld\[aria-invalid=true\]/, 'ungültige Angabe rot markiert');
});

test('Vorschlag aus „Meine Angaben“: nur für leere Felder, Wert passt zur Beschriftung', () => {
  const fields = [{ name: 'Vorname', kind: 'text', value: '' }, { name: 'Nachname', kind: 'text', value: '' }, { name: 'Ort', kind: 'text', value: '' }, { name: 'Text7', kind: 'text', value: '' }];
  const v = FP.fill(fields, { vorname: 'Max', nachname: 'Muster', ort: 'Paderborn' }).values;
  assert.equal(v.Vorname, 'Max'); assert.equal(v.Nachname, 'Muster'); assert.equal(v.Ort, 'Paderborn');
  assert.equal(v.Text7, undefined, 'technische Feldnamen bekommen keinen Vorschlag');
  assert.match(app, /FormProfile\.fill\(d\.fields\.map\(f => \(\{ \.\.\.f, value: '' \}\)\), prof\)/);
  assert.match(app, /!String\(v \?\? ''\)\.trim\(\)\) \{ const dl = document\.createElement\('datalist'\)/, 'nur im leeren Feld');
  assert.match(app, /I18N\.t\('Vorschlag'\)/);
});

test('Hinweise, Übersetzungen und Hilfe', () => {
  assert.match(app, /direkt auf der Seite ausfüllen \(Tab = nächstes Feld\)/);
  assert.ok(+R('sw.js').match(/const VERSION = 'app-v(\d+)'/)[1] >= 408);   // ab app-v408
  for (const k of ['Vorschlag', 'Letztes Feld auf dieser Seite.']) assert.ok(JSON.parse(R('i18n/en-US.json'))[k], k);
  assert.match(R('tools/site/hilfe.html'), /<b>Direkt auf der Seite:<\/b>/);
});
