// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Korrekturen von Partnern (korrektur.html, GF 16.12.2026): Fehler, Verbesserungen, Text- und Code-Korrekturen direkt an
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
  const srv = cp.spawn(php, ['-S', `127.0.0.1:${port}`, '-t', web], { env: { ...process.env, PDFMY_MELDUNGEN_DIR: ablage }, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/melden.php`;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const post = (body, q = '', h = {}) => fetch(url + q, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) });
    const diff = '--- a/js/letter.js\n+++ b/js/letter.js\n@@ -1 +1 @@\n-alt\n+neu\n';
    // 1) Korrektur als reiner Text (Patch im Text)
    let r = await post({ art: 'korrektur', typ: 'code', betreff: '[Code-Beitrag] Briefanalyse', text: 'Zweck: Lookbehind entfernen\nPatch:\n' + diff, partner: 'pdfmy.ge', bereich: 'js/letter.js' });
    assert.equal(r.status, 200); const a = await r.json();
    const m = JSON.parse(fs.readFileSync(path.join(ablage, a.id + '.json'), 'utf8'));
    assert.deepEqual([m.art, m.typ, m.partner, m.bereich], ['korrektur', 'code', 'pdfmy.ge', 'js/letter.js']);
    assert.ok(m.text.includes('+neu'));
    // 2) Unbekannter typ wird bug
    const r2 = await (await post({ art: 'korrektur', typ: 'boese', text: 'genug Text hier' })).json();
    assert.equal(JSON.parse(fs.readFileSync(path.join(ablage, r2.id + '.json'), 'utf8')).typ, 'bug');
    // 3) Keine Dateien: Anhänge werden nicht gespeichert, kein Anhang-Abruf
    const r3 = await (await post({ art: 'korrektur', text: 'genug Text hier', anhaenge: [{ name: 'x.php', inhalt: Buffer.from('<?php').toString('base64') }] })).json();
    const m3 = JSON.parse(fs.readFileSync(path.join(ablage, r3.id + '.json'), 'utf8'));
    assert.equal(m3.anhaenge, undefined); assert.ok(!fs.existsSync(path.join(ablage, 'anhaenge')));
    assert.equal((await post({ id: r3.id, n: 0 }, '?admin=anhang', { 'x-melde-key': key })).status, 400);
    // 4) Stand mit Token, ohne Text; Größe bleibt begrenzt
    const s = await (await fetch(`${url}?id=${a.id}&t=${a.token}`)).json();
    assert.equal(s.status, 'neu'); assert.equal(s.text, undefined);
    assert.equal((await post({ art: 'korrektur', text: 'x'.repeat(70000) })).status, 413);
  } finally { srv.kill(); }
});

test('korrektur.html: nur per Link – noindex, robots.txt, nicht in Sitemap, nirgends verlinkt', () => {
  const web = fs.readFileSync(path.join(ROOT, 'tools', 'build-web.js'), 'utf8');
  assert.match(web, /write\('korrektur\.html', page\('[^']+', [^\n]*'<meta name="robots" content="noindex, nofollow">', false\)\)/);
  assert.match(web, /Disallow: \/korrektur\.html/);
  assert.match(web, /<Files "korrektur\.html">\s*Header set X-Robots-Tag "noindex, nofollow"/);
  const sitemap = web.match(/write\('sitemap\.xml', `([\s\S]*?)`\);/)[1];
  assert.doesNotMatch(sitemap, /korrektur/);
  assert.doesNotMatch(web.match(/write\('llms\.txt', `([\s\S]*?)`\);/)[1], /korrektur/);
  for (const f of ['index.html', path.join('tools', 'site', 'hilfe.html'), path.join('tools', 'site', 'beratung.html'), path.join('tools', 'site', 'presse.html')])
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /korrektur\.html/, 'kein Link in ' + f);
});

test('korrektur.js: genaue Angaben je Art, rein textbasiert, Vorlage für KI-Assistenten', () => {
  const js = fs.readFileSync(path.join(ROOT, 'tools', 'site', 'korrektur.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'tools', 'site', 'korrektur.html'), 'utf8');
  for (const id of ['kSchritte', 'kIst', 'kSoll', 'kNutzen', 'kVorschlag', 'kTextAlt', 'kTextNeu', 'kPruefung', 'kGeraet', 'kVersion', 'kCodeZweck', 'kBasis', 'kDateienZeilen', 'kKonsole', 'kPatch', 'kTest', 'kAuswirkung']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(js, /art: 'korrektur', typ: art\(\)/); assert.match(js, /fetch\('melden\.php'/);
  // KI-Assistenten: Vorlage zum Ausfüllen und Einfügen, Schnittstelle mit Beispiel
  for (const id of ['kKi', 'kVorlage', 'kVorlageKopieren', 'kEinfuegen', 'kUebernehmen', 'kApiBeispiel']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /POST https:\/\/pdfmy\.de\/melden\.php/);
  const bsp = html.match(/<pre class="kcode" id="kApiBeispiel">([\s\S]*?)<\/pre>/)[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const j = JSON.parse(bsp); assert.equal(j.art, 'korrektur'); assert.ok(['bug', 'idea', 'text', 'code'].includes(j.typ));
  assert.doesNotMatch(html, /type="file"/, 'rein textbasiert, kein Upload'); assert.doesNotMatch(js, /FileReader|anhaenge/);
  assert.doesNotMatch(html, /\son[a-z]+=/, 'keine Inline-Handler (CSP)');
  assert.doesNotMatch(html, /<script>/, 'kein Inline-Skript (CSP)');
});
