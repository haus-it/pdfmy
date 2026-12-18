// app-v405: geführter Durchlauf mit Schrittanzeige, Kürzel (Paraphe) auf jeder Seite, Ort bei „Ort, Datum“ automatisch
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
globalThis.window = globalThis;
const SigReq = require('../js/sigreq.js');

test('Paraphe: je Person ein Kürzelfeld unten rechts auf jeder Seite ohne ihre Unterschrift', () => {
  const f = SigReq.paraphs([{ page: 2, s: 0, t: 'sign' }, { page: 2, s: 1, t: 'sign' }], 3, 2);
  assert.equal(f.length, 4);                                  // Seiten 0 und 1, je 2 Personen
  assert.ok(f.every(x => x.t === 'initials' && x.page < 2 && x.y + x.h <= 1 && x.x >= 0 && x.x + x.w <= 1));
  const p0 = f.filter(x => x.page === 0).sort((a, b) => a.x - b.x);
  assert.ok(p0[0].x + p0[0].w <= p0[1].x, 'nebeneinander, ohne Überlappung');
});
test('Paraphe: kein zweites Kürzel, wenn schon eins da ist (Ändern, Vorlage)', () => {
  const first = SigReq.paraphs([], 2, 1);
  assert.equal(SigReq.paraphs(first, 2, 1).length, 0);
});
test('Feldvorschlag: „Ort, Datum“ trägt die Ort-Kennung ins Datumsfeld', () => {
  const f = SigReq.suggest([{ kind: 'sign', page: 0, x: 0.1, y: 0.8, w: 0.3, h: 0.004 }, { kind: 'date', page: 0, x: 0.5, y: 0.8, w: 0.2, h: 0.004, place: true }], 1);
  assert.equal(f.find(x => x.t === 'date').place, true);
  const g = SigReq.suggest([{ kind: 'sign', page: 0, x: 0.1, y: 0.8, w: 0.3, h: 0.004 }, { kind: 'date', page: 0, x: 0.5, y: 0.8, w: 0.2, h: 0.004 }], 1);
  assert.equal(g.find(x => x.t === 'date').place, undefined);
});
test('Ablauf: Schrittanzeige, Sprung ins erste Feld, Ort gemerkt, Paraphe im Dialog', () => {
  const pro = R('js/pro.js'); new vm.Script(pro);
  assert.match(pro, /function reqStepText\(i\)/);
  assert.match(pro, /Schritt \$\{k\} von \$\{steps\.length\}:/);
  assert.match(pro, /setTimeout\(\(\) => \{ if \(req && reqMine\(\) === i && !reqSigned\) reqNextField\(\); \}, 250\)/);
  assert.match(pro, /function reqPlace\(\)/);
  assert.match(pro, /LS\.get\('signPlace'/);
  assert.match(pro, /SigReq\.paraphs\(/);
  const ort = vm.runInNewContext(pro.match(/const SPOT_ORT = (\/.*\/i);/)[1]);
  for (const ok of ['Ort, Datum', 'Ort/Datum', 'Place, date']) assert.ok(ort.test(ok), ok);
  for (const no of ['sofort', 'Wohnort', 'Datum']) assert.ok(!ort.test(no), no);
  assert.match(R('index.html'), /id="reqPara"/);
});
test('Übersetzungen: neue Texte in allen Sprachen', () => {
  const keys = ['Angaben ausfüllen', 'Gerät zurückgeben', 'Schritt {0} von {1}:', 'Kürzel (Paraphe) auf jeder Seite – bei Verträgen üblich'];
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'i18n')).filter(f => /^[a-z]{2,3}(-[A-Z]{2})?\.json$/.test(f))) {
    const j = JSON.parse(R('i18n/' + f));
    for (const k of keys) assert.ok(j[k], `${f}: ${k}`);
  }
});
