// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v402: Lücken der zweiten Runde (docs/Luecken-2026-12.md), deren Änderung in js/pro.js liegt. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const PRO = fs.readFileSync(path.join(__dirname, '..', 'js', 'pro.js'), 'utf8');

test('S33: ungültiger Zeitstempel lässt die Signaturleiste nicht grün', () => {
  assert.match(PRO, /const sigOk = r => [^\n]*!\(r\.ts && r\.ts\.ok === false\)/);
});

test('B29: Klagefrist aus dem Widerspruchsbescheid wählt die passende Fristart', () => {
  assert.match(PRO, /KLAGE = \{ klagesg: 'sggklage', klagefg: 'klagefg', klagevg: 'klagevg' \}/);
});
