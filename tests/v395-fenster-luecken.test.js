// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* app-v395 (GF 14.12.2026): Übernahmen aus einer Partnerfassung – jedes Fenster mit ✕ und Schließen per Tipp daneben (ohne Datenverlust),
   Fußbereich mit „Menü ☰“ am Handy und die allgemeinen Lücken (Scan-Ordner trennen, Kameragröße, 16-px-Felder, Volltextsuche,
   Dateiname Lebenslauf, Kamera-Absicherungen, Nummerierung der Einrichtung, übersetzte Seitenbeschreibungen). */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Jedes Fenster bekommt ein ✕ und schließt bei Tipp daneben – außer es wurde schon etwas eingegeben', () => {
  const app = R('js/app.js'), html = R('index.html');
  assert.match(app, /function dlgAddX\(d\)/);
  assert.match(app, /const DLG_OWN_X = '#cmdDlg, #camDlg, \[data-no-x\]'/, 'Suche und Kamera behalten ihr eigenes Schließen');
  assert.match(app, /setAttribute\('aria-label', I18N\.t\('Schließen'\)\)/, '✕ hat einen zugänglichen Namen');
  assert.match(app, /d\.dataset\.dirty[\s\S]{0,200}blink/, 'mit Eingaben blinkt das ✕ statt zu schließen');
  assert.match(app, /addEventListener\('pointerup', e => \{\s*const p = dlgPress; dlgPress = null;[\s\S]{0,900}dlgCancel\(p\.d\)/, 'Schließen erst beim Loslassen außerhalb, nicht schon beim Drücken');
  assert.match(html, /\.dlgxbar\{position:sticky/, '✕ bleibt beim Scrollen sichtbar');
});

test('Fußbereich: am Handy „Menü ☰“ mit allen Links, am PC unverändert', () => {
  const web = R('tools/build-web.js'), app = R('js/app.js');
  assert.match(web, /id="footMore"[^>]*aria-controls="footLinks"/);
  assert.match(web, /<nav class="legal" id="footLinks">/);
  assert.match(web, /footer \.footmore\{display:none\}/, 'am PC kein Menüknopf');
  assert.match(web, /footer\.expanded\{flex-wrap:wrap!important/, 'aufgeklappt bricht der Fuß um – auch gegen die Handy-Regel nowrap');
  const appFoot = web.slice(web.indexOf("rep('</style>', 'footer .legal a")).split('\n')[0];
  assert.ok(appFoot.length > 50, 'Fußzeilen-Regel der App nicht gefunden');
  assert.doesNotMatch(appFoot, /footer:not\(\.st-idle\) \.legal\{display:none\}/, 'Links verschwinden nicht mehr bei Statusmeldungen');
  assert.match(app, /I18N\.t\('Menü'\) \+ ' ☰'/);
});

test('Scan-Ordner lässt sich anzeigen und trennen', () => {
  const app = R('js/app.js'), html = R('index.html');
  assert.match(html, /id="scanInboxOff"/);
  assert.match(app, /async function disconnectInbox\(\)[\s\S]{0,300}idb\.del\('inDir'\)/);
  assert.match(app, /clearInterval\(state\.poll\); state\.poll = null; state\.inDir = null/);
});

test('Kamera: keine volle Sensorgröße, Absicherungen gegen Doppeltipp und Schließen während der Aufnahme', () => {
  const cam = R('js/camera.js');
  assert.doesNotMatch(cam, /imageWidth: caps\.imageWidth\.max, imageHeight: caps\.imageHeight\.max/);
  assert.match(cam, /navigator\.deviceMemory \|\| 4, LIM = mem >= 8 \? 5600 : mem >= 4 \? 4200 : 3000/);
  assert.match(cam, /async function cornApply\(\) \{\s*if \(!edit \|\| busy\) return;/);
  assert.match(cam, /if \(closing \|\| busy\) return;/);
  assert.match(cam, /b\.onclick = \(\) => \{ if \(!busy && !edit\) review\(i\); \}/);
});

test('Eingabefelder am Handy mit 16 px (kein Zoomsprung auf dem iPhone)', () => {
  assert.match(R('index.html'), /@media \(max-width:760px\) and \(pointer:coarse\)\{input:not\(\[type=checkbox\]\)[^}]*font-size:16px\}/);
});

test('Volltextsuche: Seiten werden aufgeräumt, beschädigte PDFs später neu gelesen', () => {
  const pro = R('js/pro.js');
  assert.match(pro, /pg\?\.cleanup\(\)/);
  assert.match(pro, /await js\?\.destroy\(\)/);
  assert.match(pro, /m: ok \? f\.lastModified : -1/);
});

test('Lebenslauf-Dateiname behält Namen in nicht-lateinischer Schrift', () => {
  const src = R('js/bewerbung.js'), m = src.match(/const ascii = (s => [\s\S]+?);\n/);
  assert.ok(m, 'ascii() nicht gefunden');
  const ascii = eval(m[1]);
  assert.equal(ascii('Jürgen Weiß'), 'Juergen_Weiss');
  assert.equal(ascii('José Núñez'), 'Jose_Nunez');
  assert.equal(ascii('Олена Коваль'), 'Олена_Коваль');
  assert.equal(ascii('ნინო ბერიძე'), 'ნინო_ბერიძე');
  assert.equal(ascii('Γιώργος'), 'Γιώργος');
  assert.equal(ascii('  a / b  '), 'a_b');
});

test('Einrichtung nummeriert die sichtbaren Schritte fortlaufend', () => {
  assert.match(R('js/pro.js'), /finally \{ let n = 0; for \(const s of document\.querySelectorAll\('#setupDlg \.setstep'\)\)/);
});

test('Seitenbeschreibungen für Screenreader laufen über die Übersetzung', () => {
  const app = R('js/app.js');
  assert.doesNotMatch(app, /aria-label', `Seite \$\{/);
  assert.match(app, /p\.blank \? I18N\.t\('Leer'\)/);
  const keys = JSON.parse(R('i18n/_keys.json')), list = Array.isArray(keys) ? keys : Object.keys(keys);
  for (const k of ['Leer', 'Ordner trennen', 'Die Aufnahme hat nicht geklappt – bitte noch einmal auslösen.'])
    assert.ok(list.includes(k) || JSON.parse(R('i18n/_html.json')).includes(k), `Schlüssel fehlt: ${k}`);
});
