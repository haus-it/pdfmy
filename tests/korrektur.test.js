// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Korrekturen von Partnern (korrektur-entwicklung.html, GF 16.12.2026): Fehler, Verbesserungen, Text- und Code-Korrekturen direkt an
// melden.php – rein textbasiert, ohne Upload; Seite nur per Link, nicht in Suchmaschinen.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), crypto = require('node:crypto');
const php = (() => { try { return cp.spawnSync('php', ['-v'], { encoding: 'utf8' }).status === 0 ? 'php' : null; } catch { return null; } })();
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'tools', 'site', 'melden.php');

test('melden.php: Korrektur als reiner Text annehmen, keine Dateien, Grenzen', { skip: !php && 'PHP nicht installiert' }, async () => {
  const web = require('./_tmp.js')('pdfmy-korrektur-'), ablage = path.join(web, 'meldungen');
  const key = crypto.randomBytes(16).toString('hex');
  fs.writeFileSync(path.join(web, 'melden.php'), fs.readFileSync(SRC, 'utf8').replace(/const ADMIN_HASH = '[0-9a-f]{64}';/, `const ADMIN_HASH = '${crypto.createHash('sha256').update(key).digest('hex')}';`));
  const port = 19000 + Math.floor(Math.random() * 1000);
  const srv = cp.spawn(php, ['-S', `127.0.0.1:${port}`, '-t', web], { env: { ...process.env, PDFMY_MELDUNGEN_DIR: ablage, PDFMY_FORMULAR_MIN: '4' }, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/melden.php`;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    let post = (body, q = '', h = {}) => fetch(url + q, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) });
    // Spam-Schutz: Formular-Zeichen vorab holen und die Mindestzeit (im Test 4 s) abwarten
    const zeichen = async () => (await (await fetch(url + '?formular=1')).json()).formular;
    const sofort = await zeichen();
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, formular: sofort, text: 'zu schnell gesendet' })).status, 400, 'zu schnell');
    const vorrat = []; for (let i = 0; i < 20; i++) vorrat.push(await zeichen());
    await new Promise(r => setTimeout(r, 4300));
    const post0 = post; post = (body, ...rest) => post0(body.art === 'korrektur' && !('formular' in body) ? { ...body, formular: vorrat.shift() } : body, ...rest);
    const diff = '--- a/js/letter.js\n+++ b/js/letter.js\n@@ -1 +1 @@\n-alt\n+neu\n';
    // 1) Korrektur als reiner Text (Patch im Text)
    let r = await post({ art: 'korrektur', bestaetigt: true, typ: 'code', betreff: '[Code-Beitrag] Briefanalyse', text: 'Zweck: Lookbehind entfernen\nPatch:\n' + diff, partner: 'pdfmy.ge', bereich: 'js/letter.js' });
    const a = await r.json(); assert.equal(r.status, 200, JSON.stringify(a));
    const m = JSON.parse(fs.readFileSync(path.join(ablage, a.id + '.json'), 'utf8'));
    assert.deepEqual([m.art, m.typ, m.partner, m.bereich], ['korrektur', 'code', 'pdfmy.ge', 'js/letter.js']);
    assert.ok(m.text.includes('+neu'));
    // 1a) Einreicher erfährt den Stand: Stand-Link in der Antwort, jeder Schritt abrufbar (Status, Zeit, Antwort, Version)
    assert.equal(a.stand, `https://pdfmy.de/korrektur-entwicklung.html#stand=${a.id}.${a.token}`);
    for (const [st, extra] of [['in Arbeit', {}], ['in Prüfung', {}], ['erledigt', { version: 'app-v400', antwort: 'Übernommen, danke!' }]]) {
      const r = await post({ id: a.id, status: st, ...extra }, '?admin=status', { 'x-melde-key': key });
      assert.equal(r.status, 200);
      const sd = await (await fetch(`${url}?id=${a.id}&t=${a.token}`)).json();
      assert.equal(sd.status, st); assert.ok(sd.aktualisiert);
    }
    const fertig = await (await fetch(`${url}?id=${a.id}&t=${a.token}`)).json();
    assert.deepEqual([fertig.version, fertig.antwort], ['app-v400', 'Übernommen, danke!']);
    // 1b) Ohne Bestätigung durch einen Menschen keine Annahme (auch nicht „bestaetigt“ als Text)
    assert.equal((await post({ art: 'korrektur', text: 'automatisch gesendet' })).status, 400);
    assert.equal((await post({ art: 'korrektur', bestaetigt: 'true', text: 'automatisch gesendet' })).status, 400);
    // 2) Unbekannter typ wird bug
    const r2 = await (await post({ art: 'korrektur', bestaetigt: true, typ: 'boese', text: 'unbekannter Typ hier' })).json();
    assert.ok(r2.ok, JSON.stringify(r2));
    assert.equal(JSON.parse(fs.readFileSync(path.join(ablage, r2.id + '.json'), 'utf8')).typ, 'bug');
    // 3) Keine Dateien: Anhänge werden nicht gespeichert, kein Anhang-Abruf
    const r3 = await (await post({ art: 'korrektur', bestaetigt: true, text: 'genug Text hier', anhaenge: [{ name: 'x.php', inhalt: Buffer.from('<?php').toString('base64') }] })).json();
    const m3 = JSON.parse(fs.readFileSync(path.join(ablage, r3.id + '.json'), 'utf8'));
    assert.equal(m3.anhaenge, undefined); assert.ok(!fs.existsSync(path.join(ablage, 'anhaenge')));
    assert.equal((await post({ id: r3.id, n: 0 }, '?admin=anhang', { 'x-melde-key': key })).status, 400);
    // 3b) Spam-Schutz: ohne oder mit gefälschtem Zeichen, Zeichen doppelt benutzt, Lockfeld gefüllt, zu viele Links, doppelte Meldung
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, formular: '', text: 'ohne Zeichen gesendet' })).status, 400);
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, formular: '1700000000.abcd.' + 'a'.repeat(64), text: 'gefälschtes Zeichen' })).status, 400);
    const einmal = vorrat.shift();
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, formular: einmal, text: 'erste Nutzung des Zeichens' })).status, 200);
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, formular: einmal, text: 'zweite Nutzung des Zeichens' })).status, 400, 'Zeichen nur einmal');
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, webseite: 'http://spam.example', text: 'Lockfeld ausgefüllt' })).status, 400);
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, text: 'Links: ' + 'https://x.example/ '.repeat(21) })).status, 400);
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, text: 'erste Nutzung des Zeichens' })).status, 409, 'doppelte Meldung');
    // 4) Stand mit Token, ohne Text; Größe bleibt begrenzt
    const s = await (await fetch(`${url}?id=${a.id}&t=${a.token}`)).json();
    assert.equal(s.status, 'erledigt'); assert.equal(s.text, undefined);
    assert.equal((await post({ art: 'korrektur', bestaetigt: true, text: 'x'.repeat(70000) })).status, 413);
    // 5) Getrennt von „Problem melden“ in der App: Korrekturen haben eine eigene Grenze (10 je Stunde),
    //    normale Meldungen bleiben unverändert art bug/idea und werden davon nicht gebremst
    let r429 = 0; for (let i = 0; i < 8; i++) if ((await post({ art: 'korrektur', bestaetigt: true, text: 'genug Text hier ' + i })).status === 429) r429++;
    assert.equal(r429, 2, 'ab der 11. Korrektur in der Stunde wird abgelehnt');
    const normal = await post({ art: 'bug', betreff: 'Normale Meldung', text: 'Fehler in der App beim Speichern' });
    assert.equal(normal.status, 200, 'normale Meldung trotz ausgeschöpfter Korrektur-Grenze – ohne Formular-Zeichen, wie bisher');
    const mn = JSON.parse(fs.readFileSync(path.join(ablage, (await normal.json()).id + '.json'), 'utf8'));
    assert.equal(mn.art, 'bug'); assert.equal(mn.typ, undefined); assert.equal(mn.partner, undefined);
  } finally { srv.kill(); }
});

test('korrektur-entwicklung.html: nur per Link – noindex, robots.txt, nicht in Sitemap, nirgends verlinkt', () => {
  const web = fs.readFileSync(path.join(ROOT, 'tools', 'build-web.js'), 'utf8');
  assert.match(web, /write\('korrektur-entwicklung\.html', page\('[^']+', [^\n]*'<meta name="robots" content="noindex, nofollow">', false\)\)/);
  assert.match(web, /Disallow: \/korrektur-entwicklung\.html/);
  assert.doesNotMatch(web, /write\('korrektur\.html'/, 'alte Adresse korrektur.html gibt es nicht mehr');
  assert.match(web, /<Files "korrektur-entwicklung\.html">\s*Header set X-Robots-Tag "noindex, nofollow"/);
  const sitemap = web.match(/write\('sitemap\.xml', `([\s\S]*?)`\);/)[1];
  assert.doesNotMatch(sitemap, /korrektur/);
  assert.doesNotMatch(web.match(/write\('llms\.txt', `([\s\S]*?)`\);/)[1], /korrektur/);
  for (const f of ['index.html', path.join('tools', 'site', 'hilfe.html'), path.join('tools', 'site', 'beratung.html'), path.join('tools', 'site', 'presse.html')])
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /korrektur-entwicklung\.html/, 'kein Link in ' + f);
});

test('korrektur-entwicklung.js: genaue Angaben je Art, rein textbasiert, KI füllt nur aus, ein Mensch sendet', () => {
  const js = fs.readFileSync(path.join(ROOT, 'tools', 'site', 'korrektur-entwicklung.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'tools', 'site', 'korrektur-entwicklung.html'), 'utf8');
  for (const id of ['kSchritte', 'kIst', 'kSoll', 'kNutzen', 'kVorschlag', 'kTextAlt', 'kTextNeu', 'kPruefung', 'kGeraet', 'kVersion', 'kCodeZweck', 'kBasis', 'kDateienZeilen', 'kKonsole', 'kPatch', 'kTest', 'kAuswirkung']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(js, /art: 'korrektur', typ: art\(\)/); assert.match(js, /fetch\('melden\.php'/);
  // KI-Assistenten: nur Vorlage zum Ausfüllen und Einfügen – senden kann nur ein Mensch (Pflicht-Häkchen), keine Schnittstellen-Anleitung
  for (const id of ['kKi', 'kVorlage', 'kVorlageKopieren', 'kEinfuegen', 'kUebernehmen', 'kBestaetigt']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /id="kBestaetigt" required/);
  assert.doesNotMatch(html, /melden\.php|kApiBeispiel/, 'keine Anleitung für automatischen Versand');
  assert.match(js, /if \(!\$\('#kBestaetigt'\)\.checked\) return/); assert.match(js, /bestaetigt: true/);
  // Stand für den Einreicher: Stand-Link nach dem Senden, Link einfügen, verständliche Stufen
  for (const id of ['kStandLink', 'kStandHolen', 'kListe']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(js, /#stand=\$\{id\}\.\$\{t\}/); assert.match(js, /'in Prüfung': 'in Prüfung \(Test vor der Veröffentlichung\)'/);
  assert.match(js, /history\.replaceState/, 'Schlüssel nicht in der Adresszeile lassen');
  assert.doesNotMatch(html, /type="file"/, 'rein textbasiert, kein Upload'); assert.doesNotMatch(js, /FileReader|anhaenge/);
  assert.doesNotMatch(html, /\son[a-z]+=/, 'keine Inline-Handler (CSP)');
  assert.doesNotMatch(html, /<script>/, 'kein Inline-Skript (CSP)');
});

test('melden.php: Partner-Korrekturen melden jeden Schritt, App-Meldungen nur den Abschluss (unverändert)', () => {
  const php = fs.readFileSync(SRC, 'utf8');
  assert.match(php, /if \(\(\$m\['art'\] \?\? ''\) === 'korrektur'\) \{ if \(\$vorher !== \$s && !empty\(\$m\['email'\]\)\) \$gemailt = mailStand\(\$m\); \}/);
  assert.match(php, /elseif \(\$vorher !== \$s && in_array\(\$s, \['erledigt', 'kein Fehler', 'beantwortet'\], true\) && !empty\(\$m\['email'\]\)\) \$gemailt = mailErledigt\(\$m\);/);
  assert.match(php, /Den Stand sehen Sie auch in PDFMy unter „Problem melden“ → „Meine Meldungen“/, 'Text der App-Meldung unverändert');
});
