// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Ordner überwachen mit Unterordnern (app-v388, Lücke K11)
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/hotfolder.js');

// Nachbildung der File System Access API: Ordner als Objekt { name: Inhalt | {Unterordner} }
function dirOf(tree, name = 'root') {
  const kids = new Map();
  for (const [n, v] of Object.entries(tree)) kids.set(n, typeof v === 'object' ? dirOf(v, n) : { kind: 'file', name: n, data: v });
  return {
    kind: 'directory', name, kids,
    async *entries() { for (const [n, h] of kids) yield [n, h]; },
    async getDirectoryHandle(n, { create } = {}) { if (!kids.has(n)) { if (!create) throw new Error('NotFound'); kids.set(n, dirOf({}, n)); } return kids.get(n); },
  };
}
const rel = list => list.map(x => [...x.path, x.name].join('/')).sort();

test('Hot Folder: Unterordner werden mit gelesen, eigene Ordner und versteckte ausgenommen', async () => {
  const root = dirOf({
    'a.pdf': 1, 'notiz.exe': 1, '~$temp.docx': 1,
    Kunde: { 'b.jpg': 1, Rechnungen: { 'c.docx': 1 } },
    _erledigt: { 'alt.pdf': 1 }, _fehler: { 'kaputt.pdf': 1 },
    '.git': { 'x.pdf': 1 }, Ziel: { 'ergebnis.pdf': 1 },
  });
  assert.deepEqual(rel(await H.scanDir(root, { skip: [['Ziel']] })), ['Kunde/Rechnungen/c.docx', 'Kunde/b.jpg', 'a.pdf']);
  assert.deepEqual(rel(await H.scanDir(root, { sub: false })), ['a.pdf'], 'ohne Unterordner wie bisher');
  // „_erledigt“ nur auf oberster Ebene ausgenommen – ein Kundenordner gleichen Namens tiefer bleibt drin
  const r2 = dirOf({ X: { _erledigt: { 'd.pdf': 1 } } });
  assert.deepEqual(rel(await H.scanDir(r2)), ['X/_erledigt/d.pdf']);
});

test('Hot Folder: Tiefe begrenzt, Elternordner der Datei bekannt', async () => {
  let t = { 'tief.pdf': 1 };
  for (let i = 8; i >= 1; i--) t = { ['E' + i]: t, ['f' + i + '.pdf']: 1 };
  const list = await H.scanDir(dirOf(t));
  assert.equal(Math.max(...list.map(x => x.path.length)), H.MAX_DEPTH);
  assert.ok(!rel(list).some(p => p.endsWith('tief.pdf')));
  const it = list.find(x => x.name === 'f3.pdf');
  assert.deepEqual(it.path, ['E1', 'E2']);
  assert.ok(it.dir.kids.has('f3.pdf'), 'dir = Elternordner (zum Entfernen nach dem Verschieben)');
});

test('Hot Folder: Unterordnerstruktur im Ziel anlegen', async () => {
  const out = dirOf({});
  const d = await H.subDir(out, ['Kunde', 'Rechnungen']);
  assert.equal(d.name, 'Rechnungen');
  assert.ok(out.kids.get('Kunde').kids.has('Rechnungen'));
  assert.equal(await H.subDir(out, []), out);
});
