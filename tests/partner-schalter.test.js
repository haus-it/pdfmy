// Partnerfassungen (docs/Partnerfassungen.md): Abweichungen über Einstellungen in js/config.js statt Änderungen am Kern.
// Anlass 14.12.2026: Eine Partnerfassung musste dafür js/app.js und js/pro.js selbst ändern (Hilfe im selben Fenster, eigene Scanner-Anleitung).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

test('Hilfe und Scanner-Anleitung lassen sich per APP.seiten / APP.seiteOeffnen umleiten', () => {
  const app = read('js', 'app.js'), pro = read('js', 'pro.js');
  assert.match(pro, /APP\.seiten\?\.hilfe \|\| 'hilfe\.html'/);
  assert.match(pro, /typeof APP\.seiteOeffnen === 'function'\) APP\.seiteOeffnen\(url\)/);
  assert.match(app, /const scanBase = APP\.seiten\?\.scannerBasis \?\?/);
  assert.match(app, /\$\('#guideLink'\)\.href = APP\.seiten\?\.scanner \|\|/);
});

test('Funktionssuche: per Finger geöffnet ohne Tastatur, mit Maus/Tastenkürzel mit Cursor im Feld', () => {
  const pro = read('js', 'pro.js');
  const src = pro.match(/const cmdByTouch = (ev => [^\n]+);/)[1];
  const matchMedia = q => ({ matches: q === '(hover: none)' ? globalThis.__hoverNone : false });
  const cmdByTouch = new Function('matchMedia', `return ${src}`)(matchMedia);
  globalThis.__hoverNone = false;
  assert.strictEqual(cmdByTouch({ type: 'click', pointerType: 'touch' }), true);
  assert.strictEqual(cmdByTouch({ type: 'click', pointerType: 'pen' }), true);
  assert.strictEqual(cmdByTouch({ type: 'click', pointerType: 'mouse' }), false);
  assert.strictEqual(cmdByTouch(undefined), false, 'Strg/Cmd+K ruft openCmd() ohne Ereignis auf');
  globalThis.__hoverNone = true;   // ältere Safari: click ohne pointerType auf einem Touch-Gerät
  assert.strictEqual(cmdByTouch({ type: 'click' }), true);
  assert.match(pro, /\(touch \? dlg : field\)\.focus\(\{ preventScroll: true \}\)/);
  assert.match(pro, /finally \{ field\.readOnly = false; dlg\.removeAttribute\('autofocus'\); \}/, 'Feld bleibt danach normal antippbar');
});
