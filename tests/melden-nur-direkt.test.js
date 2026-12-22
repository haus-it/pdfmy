// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* GF 14.12.2026: Auf pdfmy.de gehen Meldungen nur direkt ins Meldesystem – kein Weg per E-Mail,
   keine Adresse sichtbar. Eigene Server behalten den Weg per E-Mail, weil pdfmy.de von dort keine Meldungen annimmt. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Schalter ist gesetzt und gilt nur auf pdfmy.de', () => {
  assert.match(R('js/config.js'), /meldenNurDirekt: true/);
  const pro = R('js/pro.js'), m = pro.match(/const NUR_DIREKT = (.+);/);
  assert.ok(m, 'NUR_DIREKT fehlt');
  const nur = (host, flag = true) => new Function('APP', 'location', `return ${m[1]};`)({ meldenNurDirekt: flag }, { hostname: host });
  assert.equal(nur('pdfmy.de'), true); assert.equal(nur('www.pdfmy.de'), true); assert.equal(nur('pdfmy.ge'), false, 'Partnerfassung mit eigener Gestaltung und eigenem Meldefenster');
  assert.equal(nur('pdf.firma.example'), false, 'eigener Server behält den Weg per E-Mail');
  assert.equal(nur('pdfmy.de.example.com'), false); assert.equal(nur('pdfmy.de', false), false);
});

test('Im Modus „nur direkt“ keine E-Mail-Knöpfe, keine Adresse und kein Verweis aufs Mailprogramm', () => {
  const pro = R('js/pro.js');
  assert.match(pro, /\$\('#repTo'\)\.textContent = NUR_DIREKT \? 'PDFMy \(pdfmy\.de\)' : SUPPORT/);
  assert.match(pro, /\$\('#repOutlook'\)\.hidden = IS_MOBILE \|\| NUR_DIREKT; \$\('#repMailto'\)\.hidden = NUR_DIREKT;/);
  assert.match(pro, /textContent = NUR_DIREKT \? I18N\.t\('Direkt senden ist gerade nicht möglich – bitte in ein paar Minuten noch einmal versuchen\./);
});

test('Hilfe nennt keinen Meldeweg per E-Mail-Programm mehr', () => {
  assert.doesNotMatch(R('tools/site/hilfe.html'), /Wer lieber eine E-Mail schickt/);
});
