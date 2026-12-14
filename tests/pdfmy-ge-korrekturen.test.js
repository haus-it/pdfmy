// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// Allgemeine Korrekturen aus der Prüfliste der georgischen Fassung pdfmy.ge (Davit Kidzinidze, 14.12.2026), für pdfmy.de übernommen:
// Drehung nur bei echtem Text, Enter in Dialogen = Hauptaktion, Scan-Ordner nach dem Trennen still, unsichere Blatterkennung → Ecken.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('js/app.js'), cam = read('js/camera.js'), hot = read('js/hotfolder.js'), html = read('index.html');

test('Drehung: eine einzelne erkannte Ziffer auf einer leeren Seite reicht nicht, Text jeder Schrift schon', () => {
  const line = app.match(/^const ocrLetters = .*$/m)[0], min = +app.match(/^const OCR_MIN_LETTERS = (\d+);/m)[1];
  const ocrLetters = new Function(line + '; return ocrLetters;')();
  const legible = t => ocrLetters(t) >= min;
  assert.equal(legible('9'), false);
  assert.equal(legible('| — 9 . 1 2'), false);
  assert.equal(legible('Sehr geehrte Damen und Herren, vielen Dank'), true);
  assert.equal(legible('السلام عليكم ورحمة الله وبركاته يا صديقي'), true);    // Arabisch: zählt wie Latein
  assert.equal(legible('这是一封来自税务局的信件请在十四天内回复谢谢合作'), true);   // Chinesisch: ohne Leerzeichen
  // beide Stellen, an denen gedreht wird, verlangen lesbaren Text
  assert.match(app, /let turnTo = best\.dir && legible\(seen\[best\.dir\]\)/);
  assert.match(app, /if \(dir && legible\(r\) && r\.conf >= 60/);
});

test('Enter in einem Dialog-Eingabefeld löst die Hauptaktion aus, nicht „Abbrechen“', () => {
  assert.match(app, /e\.key !== 'Enter'[\s\S]{0,400}el\.form[\s\S]{0,200}button\.primary\[type=submit\][\s\S]{0,120}main\.click\(\)/);
  // der Passwortdialog hat „Abbrechen“ zuerst – genau der Fall, den der Handler abdeckt
  const pw = html.match(/<dialog id="pwDlg"[\s\S]*?<\/dialog>/)[0];
  assert.ok(pw.indexOf('value="cancel"') < pw.indexOf('class="primary"'));
  assert.match(pw, /<input id="pwIn"/);
});

test('Scan-Ordner: nach dem Trennen nichts mehr übernehmen, leere Dateien abwarten', () => {
  const poll = app.slice(app.indexOf('async function pollInbox'), app.indexOf('/* ---------- Import-Wege'));
  assert.match(poll, /const watched = state\.inDir, gone = \(\) => state\.inDir !== watched/);
  assert.ok((poll.match(/if \(gone\(\)\) return;/g) || []).length >= 3);
  assert.ok(poll.indexOf('if (gone()) return;\n    if (fresh.length)') > 0, 'vor dem Import erneut prüfen');
  assert.match(poll, /if \(!f\.size \|\| state\.sizes\[key\] !== f\.size\)/);
  assert.match(hot, /if \(!f\.size \|\| sizes\.get\(rel\) !== f\.size\)/);
});

test('Kamera: unsicher erkanntes Blatt öffnet die Ecken, Auslöser ruht beim Prüfen', () => {
  assert.match(cam, /if \(!use && made\.length === 1 && sh\.source && shots\.includes\(sh\)\) \{\s*review\(shots\.indexOf\(sh\)\); cornOpen\(\);/);
  assert.match(cam, /if \(!v\.videoWidth \|\| busy \|\| edit \|\| reviewIdx >= 0 \|\| t - lastTick < 150\) return;/);
  assert.match(cam, /if \(!v\.videoWidth \|\| busy \|\| edit \|\| reviewIdx >= 0\) return;/);
  // Schließen mit aufgenommenen Seiten fragt nach (gab es schon – bleibt)
  assert.match(cam, /\$\('#camClose'\)\.onclick = \(\) => \{ if \(shots\.length && !confirm\(/);
});
