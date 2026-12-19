// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v407 (GF 19.12.2026: „Signatur-Workflow so einfach wie möglich, bester Anbieter“):
   Versand am Handy, Zeichenfeld, echte Unterschriftsfelder, gesperrte Art, Vor Ort ohne E-Mail, Einstieg von den Werkzeugseiten. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const S = require('../js/sigreq.js');

test('Kürzel oder Datum ersetzen keine Unterschrift: noSign meldet die Person', () => {
  const r = S.create({ requester: { name: 'A', email: 'a@b.de' }, signers: [{ name: 'B', email: 'b@x.de' }, { name: 'C', email: 'c@x.de' }] });
  r.fields = [{ s: 0, t: 'initials' }, { s: 0, t: 'date' }, { s: 1 }];
  assert.deepEqual(S.noSign(r), [0]);
  r.fields.push({ s: 0, t: 'sign' });
  assert.deepEqual(S.noSign(r), []);
  r.fields = [{ s: 0, t: 'sign', pg: null }, { s: 1, t: 'sign', pg: {} }];   // Feld auf gelöschter Seite zählt nicht
  assert.deepEqual(S.noSign(r), [0]);
});

test('Vor Ort: E-Mail-Adressen freiwillig, ungültige werden trotzdem gemeldet', () => {
  const r = S.create({ requester: { name: 'Büro' }, signers: [{ name: 'Mieter' }, { name: 'Vermieter', email: 'kaputt' }] });
  assert.ok(S.problems(r).some(p => /E-Mail-Adresse von Mieter/.test(p)), 'per E-Mail weiter Pflicht');
  const here = S.problems(r, new Date(), { here: true });
  assert.ok(!here.some(p => /Mieter|eigene E-Mail/.test(p)), here.join(' | '));
  assert.ok(here.some(p => /Vermieter/.test(p)), 'ungültige Adresse bleibt ein Fehler');
  assert.ok(S.problems(S.create({ requester: {}, signers: [{ email: 'x@y.de' }] }), new Date(), { here: true }).some(p => /Name von Person 1/.test(p)), 'Name bleibt Pflicht');
});

test('Senden prüft echte Unterschriftsfelder und springt zur fehlenden Person', () => {
  const pro = R('js/pro.js');
  assert.match(pro, /function reqSignCheck\(\) \{\s*const miss = SigReq\.noSign\(req\)/);
  assert.equal((pro.match(/if \(!reqSignCheck\(\)\) return;/g) || []).length, 3, 'E-Mail, Messenger, Vor Ort');
  assert.match(pro, /reqArm = SigReq\.noSign\(req\)\[0\] \?\? -1;/);
});

test('Handy ohne pdfmy Scan: Teilen-Menü mit PDF und Text statt .eml', () => {
  const pro = R('js/pro.js');
  assert.match(pro, /matchMedia\('\(pointer: coarse\)'\)\.matches && navigator\.canShare/);
  assert.match(pro, /m\.opened = 'share'; return m;/);
  assert.match(pro, /opened === 'share' \?/);
  assert.match(pro, /opened === 'abort' \?/);
});

test('Unterschreiben in einer Anfrage: Art gesperrt, Name vorbelegt', () => {
  const app = R('js/app.js'), pro = R('js/pro.js');
  assert.match(app, /function openSign\(cb, kind = 'sign', opts = \{\}\)/);
  assert.match(app, /querySelector\('#signDlg \.sgrow'\)\.hidden = !!opts\.lock/);
  assert.match(app, /window\.sigGuest \|\| opts\.name \|\| S\.author/);
  assert.match(pro, /openSign\(\(\) => res\(true\), k, \{ lock: true, name: req\.signers\[i\]\.name \}\)/);
});

test('Zeichenfeld behält sein Seitenverhältnis (keine verzerrte Unterschrift am Handy)', () => {
  const html = R('index.html');
  assert.match(html, /#signPad\{[^}]*aspect-ratio:1040\/380/);
  assert.doesNotMatch(html, /#signPad\{[^}]*height:190px/);
  assert.match(html, /@media \(pointer:coarse\) and \(orientation:landscape\)[^{]*\{\.signdlg\{/);
});

test('Vor-Ort-Modus im Dialog: Haken, keine Versandknöpfe, kein Mailzwang am Ende', () => {
  const html = R('index.html'), pro = R('js/pro.js');
  assert.match(html, /<input id="reqHereMode" type="checkbox">/);
  assert.match(pro, /SigReq\.problems\(r, new Date\(\), \{ here \}\)/);
  assert.match(pro, /reqHereOnly \? b\('here', 'Vor Ort unterschreiben lassen …', ' strong'\)/);
  assert.match(pro, /const m = req\.requester\.email \|\| req\.signers\.some\(s => s\.email\) \? await reqMail/);
  assert.match(pro, /if \(r\.requester\.email\) LS\.set\('reqMail'/, 'leere Adresse überschreibt die gemerkte nicht');
});

test('Einstieg von den Werkzeugseiten: Dialog öffnet sich nach dem Öffnen der PDF von selbst', () => {
  const pro = R('js/pro.js');
  assert.match(pro, /if \(!req && !\$\('#reqDlg'\)\.open\) \$\('#btnSigReq'\)\.click\(\);/);
});
