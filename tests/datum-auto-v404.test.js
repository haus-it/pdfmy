// app-v404: Datum automatisch neben/über der Unterschrift, Kontakt als CSV, verständliche Meldung bei leerer/fremder Datei
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
globalThis.window = globalThis;
const SigReq = require('../js/sigreq.js'), Scan = require('../js/scanplus.js');

test('Feldvorschlag: Datumslinie „Paderborn, ____“ über der Unterschrift gehört zur Spalte darunter', () => {
  const f = SigReq.suggest([
    { kind: 'sign', page: 0, x: 0.10, y: 0.62, w: 0.30, h: 0.004 }, { kind: 'sign', page: 0, x: 0.55, y: 0.62, w: 0.30, h: 0.004 },
    { kind: 'date', page: 0, x: 0.18, y: 0.50, w: 0.14, h: 0.012 }, { kind: 'date', page: 0, x: 0.62, y: 0.50, w: 0.14, h: 0.012 }], 2);
  const sign = f.filter(x => x.t === 'sign'), date = f.filter(x => x.t === 'date');
  assert.equal(date.length, 2);
  for (const d of date) { const s = sign.find(x => x.s === d.s); assert.ok(Math.abs(s.x - d.x) < 0.15, 'Datum in der Spalte des eigenen Unterzeichners'); }
});
test('Feldvorschlag: weit entfernte Datumslinie wird nicht zugeordnet', () => {
  const f = SigReq.suggest([{ kind: 'sign', page: 0, x: 0.1, y: 0.8, w: 0.3, h: 0.004 }, { kind: 'date', page: 0, x: 0.1, y: 0.3, w: 0.14, h: 0.012 }], 1);
  assert.equal(f.filter(x => x.t === 'date').length, 0);
});
test('Erkennung: vorgedruckter Ort mit Komma gilt als Datumsstelle, nur links in derselben Zeile', () => {
  const pro = R('js/pro.js');
  const m = pro.match(/const SPOT_CITY = (\/.*\/u);/); assert.ok(m);
  const re = vm.runInNewContext(m[1]);
  for (const ok of ['Paderborn,', 'Bad Oeynhausen,', 'St. Gallen,', 'Wien,']) assert.ok(re.test(ok), ok);
  for (const no of ['Unterschrift', 'Paderborn', 'den 18.12.2026,', 'gez.']) assert.ok(!re.test(no), no);
  assert.match(pro, /SPOT_CITY\.test\(sg\.before\.trim\(\)\)/);
  assert.match(pro, /l\.used \|\| l\.city \|\|/);
});
test('Beim Unterschreiben: Datum automatisch, wenn die Anfrage kein Datumsfeld hat – ohne Netz', () => {
  const pro = R('js/pro.js');
  new vm.Script(pro);
  assert.match(pro, /if \(t === 'sign' && !mine\.some\(x => x\.t === 'date'\)\) await reqAutoDate\(f, today\)/);
  const fn = pro.slice(pro.indexOf('async function reqAutoDate'), pro.indexOf('function reqDrawText'));
  assert.ok(fn.length > 100);
  assert.doesNotMatch(fn, /fetch\(|XMLHttpRequest|sendBeacon/);
  assert.match(fn, /spotDone\(p, s\)/, 'bereits ausgefüllte Stellen bleiben');
});
test('Kontakt als CSV: Outlook-Spalten, BOM, Formelschutz, Telefonnummern unverändert', () => {
  const csv = Scan.toCsv({ first: 'Anna', last: 'Müller', org: '=HACK()', title: '-1+1', tel: [{ type: 'CELL', nr: '+49 171 1234567' }], emails: ['a@x.example', 'b@x.example'], city: 'Wien' });
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const [head, row] = csv.slice(1).split('\r\n');
  assert.match(head, /^"First Name","Last Name"/);
  assert.match(row, /"'=HACK\(\)"/); assert.match(row, /"'-1\+1"/);
  assert.match(row, /"\+49 171 1234567"/); assert.match(row, /"a@x\.example","b@x\.example"/);
  assert.match(R('index.html'), /data-vc="csv"/);
});
test('Öffnen: leere oder fremde Datei bekommt eine verständliche Meldung mit Outlook-Hinweis', () => {
  const app = R('js/app.js'); new vm.Script(app);
  assert.match(app, /includes\('%' \+ 'PDF'\)/);
  assert.match(app, /Bei Anhängen aus Outlook: den Anhang zuerst speichern/);
});
