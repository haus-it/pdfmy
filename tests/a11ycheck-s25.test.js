// Barrierefreiheitsprüfung: Links, Feldbeschreibungen, Überschriftenfolge (S25, app-v388)
const test = require('node:test'), assert = require('node:assert');
globalThis.PDFLib = require('../vendor/pdf-lib.min.js');
const A = require('../js/a11ycheck.js'), L = globalThis.PDFLib;

test('Überschriftensprung, Link ohne Text und Feld ohne Beschreibung werden gemeldet', async () => {
  const d = await L.PDFDocument.create(), pg = d.addPage([300, 300]), ctx = d.context;
  const el = (S, extra = {}) => ctx.register(ctx.obj({ Type: 'StructElem', S, ...extra }));
  const root = ctx.register(ctx.obj({ Type: 'StructTreeRoot', K: ctx.obj([el('H1'), el('H3'), el('Link')]) }));
  d.catalog.set(L.PDFName.of('StructTreeRoot'), root);
  d.catalog.set(L.PDFName.of('MarkInfo'), ctx.obj({ Marked: true }));
  const form = d.getForm(); form.createTextField('feld1').addToPage(pg, { x: 10, y: 10, width: 100, height: 20 });
  const r = Object.fromEntries((await A.check(await d.save())).map(x => [x.id, x]));
  assert.equal(r.headorder.ok, null); assert.match(r.headorder.detail, /Sprung/);
  assert.equal(r.links.ok, false);
  assert.equal(r.fielddesc.ok, false);
});
