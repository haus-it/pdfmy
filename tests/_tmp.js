// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Temporäre Ordner für Tests: wie fs.mkdtempSync, aber beim Ende des Testprozesses wieder gelöscht
// (12/2026: liegengebliebene Ordner hatten die Platte gefüllt). Keine Testdatei – Name beginnt mit „_“.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const dirs = [];
process.once('exit', () => { for (const d of dirs) try { fs.rmSync(d, { recursive: true, force: true }); } catch {} });
module.exports = prefix => { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix)); dirs.push(d); return d; };
