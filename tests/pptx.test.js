// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.Tools = require('../js/tools.js');
const Pptx = require('../js/pptx.js');

// kleinstes gültiges JPEG (1×1 Pixel)
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64');

test('PowerPoint: Folien in Seitengröße, Bild und unsichtbarer Text (python-pptx)', () => {
  const bytes = Pptx.build([
    { jpeg: JPG, w: 595.28, h: 841.89, lines: [{ t: 'Angebot Nr. 4711', x: 0.1, y: 0.1, w: 0.5, h: 0.03 }, { t: 'Preis & <Rabatt>', x: 0.1, y: 0.2, w: 0.4, h: 0.02 }] },
    { jpeg: JPG, w: 841.89, h: 595.28, lines: [] },   // Querformat in Hochformat-Präsentation: eingepasst
  ], { title: 'Angebot', author: 'Mentor GmbH' });
  const f = path.join(os.tmpdir(), 'pdfmy-test.pptx'); fs.writeFileSync(f, bytes);
  const out = execFileSync('python', ['-I', '-c', `
import sys
from pptx import Presentation
sys.stdout.reconfigure(encoding="utf-8")
p = Presentation(sys.argv[1])
print(len(p.slides), p.slide_width, p.slide_height, p.core_properties.title)
for s in p.slides:
    kinds = [sh.shape_type for sh in s.shapes]
    texts = [sh.text_frame.text for sh in s.shapes if sh.has_text_frame]
    pics = [sh for sh in s.shapes if sh.shape_type == 13]
    print(len(pics), "|".join(texts), pics[0].left, pics[0].top, pics[0].width, pics[0].height)
`, f]).toString().trim().split(/\r?\n/);
  assert.equal(out[0], '2 7560056 10692003 Angebot');   // A4 hoch in EMU
  const [n1, t1] = out[1].split(' ');
  assert.equal(n1, '1'); assert.match(out[1], /Angebot Nr\. 4711\|Preis & <Rabatt>/);
  const s2 = out[2].split(' '); assert.equal(s2[0], '1');
  assert.ok(+s2[4] === 7560056 && +s2[5] < 10692003 && +s2[3] > 0, 'Querformat-Seite eingepasst und mittig: ' + out[2]);
});

// PowerPoint bearbeitbar (app-v388, E24): sichtbare Textfelder an der Originalstelle, Seitenbild gesperrt dahinter
test('PowerPoint bearbeitbar: sichtbarer Text, Abdeckung oder Hintergrund ohne Text, gesperrtes Seitenbild (python-pptx)', () => {
  const BG = Buffer.concat([JPG.subarray(0, 2), Buffer.from([0xFF, 0xFE, 0x00, 0x0C]), Buffer.from('HINTERGR10'), JPG.subarray(2)]);   // gültiges JPEG mit Kommentar: erkennbar als Hintergrund
  const bytes = Pptx.build([
    { jpeg: JPG, w: 595.28, h: 841.89, lines: [{ t: 'Angebot Nr. 4711', x: 0.1, y: 0.1, w: 0.5, h: 0.03, b: true, color: '1F3864', fill: 'F2F2F2', font: 'Arial' }, { t: 'Preis', x: 0.1, y: 0.2, w: 0.2, h: 0.02 }] },
    { jpeg: JPG, bg: BG, w: 595.28, h: 841.89, lines: [{ t: 'Folie zwei', x: 0.2, y: 0.5, w: 0.3, h: 0.02 }] },
  ], { title: 'Angebot', editable: true });
  const f = path.join(os.tmpdir(), 'pdfmy-test-edit.pptx'); fs.writeFileSync(f, bytes);
  const out = execFileSync('python', ['-I', '-c', `
import sys
from pptx import Presentation
sys.stdout.reconfigure(encoding="utf-8")
p = Presentation(sys.argv[1])
for s in p.slides:
    for sh in s.shapes:
        if sh.has_text_frame:
            r = sh.text_frame.paragraphs[0].runs[0]
            fill = sh.fill.fore_color.rgb if sh.fill.type == 1 else "keine"
            print("T", sh.text_frame.text, r.font.bold, r.font.color.rgb, fill, r.font.name, round(r.font.size.pt))
        else:
            print("P", sh._element.xpath(".//a:picLocks/@noSelect")[0], sh.image.size)
`, f]).toString().trim().split(/\r?\n/);
  assert.equal(out[0], 'P 1 (1, 1)');
  assert.equal(out[1], `T Angebot Nr. 4711 True 1F3864 F2F2F2 Arial ${Math.round(0.03 * 841.89 * 0.85)}`);   // sichtbar, fett, Farbe, Abdeckung
  assert.match(out[2], /^T Preis None 000000 FFFFFF None /);   // Standard: schwarz auf weißer Abdeckung
  assert.match(out[4], /^T Folie zwei None 000000 keine /);    // mit Hintergrund ohne Text: keine Abdeckung
  const s = Buffer.from(bytes).toString('latin1');
  assert.ok(!s.includes('<a:alpha val="0"/>'), 'kein unsichtbarer Text');
  assert.equal(s.split('HINTERGR10').length - 1, 1, 'Hintergrund ohne Text eingebettet, nur auf Folie 2');
});
