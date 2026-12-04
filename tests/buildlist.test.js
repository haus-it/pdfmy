// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Jede eigene Skriptdatei, die index.html lädt, muss der Web-Build mitkopieren (sonst bricht das Ausrollen ab, wie bei js/sigqr.js in v381).
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

test('Web-Build kopiert alle Skripte aus index.html', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const build = fs.readFileSync(path.join(root, 'tools', 'build' + '-web.js'), 'utf8');
  const scripts = [...html.matchAll(/<script[^>]+src="(js\/[^"?#]+\.js)"/g)].map(m => m[1]);
  assert.ok(scripts.length > 10, 'keine Skripte gefunden');
  const missing = scripts.filter(s => fs.existsSync(path.join(root, s)) && !build.includes(`'${s}'`));
  assert.deepEqual(missing, [], 'fehlen in der Build-Liste: ' + missing.join(', '));
});
