// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Signaturprüfung (js/pdfverify.js): gültig, verändert, nachträglich angehängt, fremde Signaturen (OpenSSL: RSA und ECDSA)
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), cp = require('node:child_process');
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.forge = require('../vendor/forge.min.js');
globalThis.PDFLib = require('../vendor/pdf-lib.min.js');
const Sign = require('../js/pdfsign.js'), Verify = require('../js/pdfverify.js');
const forge = globalThis.forge;
forge.random.seedFileSync = n => crypto.randomBytes(n).toString('latin1');

function p12(cn, days = 365) {
  const keys = forge.pki.rsa.generateKeyPair(2048), cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey; cert.serialNumber = '0a1b';
  cert.validity.notBefore = new Date(Date.now() - 864e5); cert.validity.notAfter = new Date(Date.now() + days * 864e5);
  const attrs = [{ name: 'commonName', value: cn }, { name: 'organizationName', value: 'Mentor GmbH' }];
  cert.setSubject(attrs); cert.setIssuer(attrs); cert.sign(keys.privateKey, forge.md.sha256.create());
  return Uint8Array.from(forge.asn1.toDer(forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], 'pw', { algorithm: '3des' })).getBytes(), c => c.charCodeAt(0));
}
async function signedPdf() {
  const doc = await PDFLib.PDFDocument.create(); doc.addPage([595, 842]).drawText('Vertrag über Wartung', { x: 50, y: 780, size: 20 });
  return Sign.signPdf(await doc.save(), Sign.readP12(p12('Erika Muster'), 'pw'), { reason: 'Freigabe', location: 'Paderborn' });
}

test('Gültige Signatur: unverändert, Signatur passt, Name, Grund, ganzes Dokument', async () => {
  const [r] = await Verify.verify(await signedPdf());
  assert.equal(r.intact, true); assert.equal(r.valid, true); assert.equal(r.wholeFile, true);
  assert.equal(r.signer.cn, 'Erika Muster'); assert.equal(r.signer.o, 'Mentor GmbH');
  assert.equal(r.reason, 'Freigabe'); assert.equal(r.selfSigned, true); assert.equal(r.certValidAtTime, true);
  assert.deepEqual(r.problems, []);
});

test('Nach dem Signieren verändert: wird erkannt', async () => {
  const s = await signedPdf(), t = Buffer.from(s), i = t.indexOf('Vertrag'.split('').map(c => c.charCodeAt(0).toString(16)).join('')) ;
  // ein Byte im abgedeckten Bereich ändern (am Anfang, im Kopf)
  const k = t.indexOf('/Type'); t[k + 1] = 'X'.charCodeAt(0);
  const [r] = await Verify.verify(new Uint8Array(t));
  assert.equal(r.intact, false); assert.ok(r.problems.some(p => /verändert/.test(p)));
});

test('Nachträglich angehängt (inkrementelles Update): wird gemeldet', async () => {
  const s = await signedPdf(), more = Buffer.from('\n% Nachtrag nach der Signatur\n1 0 obj\n<< /Type /Catalog >>\nendobj\n');
  const [r] = await Verify.verify(new Uint8Array(Buffer.concat([Buffer.from(s), more])));
  assert.equal(r.intact, true); assert.equal(r.valid, true); assert.equal(r.wholeFile, false);
  assert.ok(r.problems.some(p => /angehängt/.test(p)));
});

test('Ohne Signatur: nichts gefunden', async () => {
  const doc = await PDFLib.PDFDocument.create(); doc.addPage();
  assert.deepEqual(await Verify.verify(await doc.save()), []);
});

// Fremde Signaturen: dieselbe PDF, die CMS-Signatur aber von OpenSSL erzeugt (anderer Kodierer, mit signierten Attributen)
const hasOpenssl = (() => { try { cp.execFileSync('openssl', ['version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
async function opensslSigned(kind, extra = []) {
  const dir = require('./_tmp.js')('pdfmy-verify-'), f = n => path.join(dir, n);
  const keyArgs = kind === 'ec' ? ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256'] : ['-newkey', 'rsa:2048'];
  cp.execFileSync('openssl', ['req', '-x509', ...keyArgs, '-nodes', '-keyout', f('k.pem'), '-out', f('c.pem'), '-days', '30', '-subj', `/CN=OpenSSL ${kind.toUpperCase()} Test/O=Fremd AG`], { stdio: 'ignore' });
  const pdf = Buffer.from(await signedPdf()), s = pdf.toString('latin1');
  const [, a, b, c, d] = s.match(/\/ByteRange \[ (\d+) (\d+) (\d+) (\d+) \]/).map(Number);
  fs.writeFileSync(f('data.bin'), Buffer.concat([pdf.subarray(0, b), pdf.subarray(c)]));
  cp.execFileSync('openssl', ['cms', '-sign', '-binary', '-in', f('data.bin'), '-signer', f('c.pem'), '-inkey', f('k.pem'), '-outform', 'DER', '-out', f('sig.der'), '-md', 'sha256', ...extra], { stdio: 'ignore' });
  const hex = fs.readFileSync(f('sig.der')).toString('hex'), room = c - b - 2;
  assert.ok(hex.length <= room, 'Signatur zu groß');
  Buffer.from(hex + '0'.repeat(room - hex.length), 'latin1').copy(pdf, b + 1);
  return new Uint8Array(pdf);
}
test('Fremde Signatur (OpenSSL, RSA): gültig', { skip: !hasOpenssl && 'OpenSSL fehlt' }, async () => {
  const [r] = await Verify.verify(await opensslSigned('rsa'));
  assert.equal(r.intact, true); assert.equal(r.valid, true, r.problems.join('; ')); assert.equal(r.signer.cn, 'OpenSSL RSA Test');
});
test('Fremde Signatur (OpenSSL, ECDSA P-256): gültig', { skip: !hasOpenssl && 'OpenSSL fehlt' }, async () => {
  const [r] = await Verify.verify(await opensslSigned('ec'));
  assert.equal(r.intact, true); assert.equal(r.valid, true, r.problems.join('; ')); assert.equal(r.signer.cn, 'OpenSSL EC Test'); assert.equal(r.signer.o, 'Fremd AG');
});

test('Fremde Signatur (OpenSSL, RSA-PSS, Salz 32): gültig – manche Signaturkarten und Behörden-PKIs (app-v388)', { skip: !hasOpenssl && 'OpenSSL fehlt' }, async () => {
  const [r] = await Verify.verify(await opensslSigned('rsa', ['-keyopt', 'rsa_padding_mode:pss', '-keyopt', 'rsa_pss_saltlen:32']));
  assert.equal(r.intact, true); assert.equal(r.valid, true, r.problems.join('; '));
});

test('Nutzungsrechte-Signatur (UR3) wird als solche erkannt, normale Signatur nicht', () => {
  const mk = extra => {
    const hex = 'ab'.repeat(32);
    const head = `%PDF-1.7\n1 0 obj\n<< /Type /Sig /SubFilter /adbe.pkcs7.sha1 ${extra}/ByteRange [0 AAAAAAAAAA BBBBBBBBBB CCCCCCCCCC] /Contents <`;
    const tail = `> >>\nendobj\n%%EOF\n`;
    let s = head + hex + tail;
    const l1 = head.length - 1, o2 = head.length + hex.length + 1, l2 = s.length - o2;
    s = s.replace('AAAAAAAAAA', String(l1).padEnd(10)).replace('BBBBBBBBBB', String(o2).padEnd(10)).replace('CCCCCCCCCC', String(l2).padEnd(10));
    return new Uint8Array(Buffer.from(s, 'latin1'));
  };
  const [ur] = Verify.find(mk('/Reference [ << /Type /SigRef /TransformMethod /UR3 >> ] '));
  const [nor] = Verify.find(mk(''));
  assert.equal(ur.usageRights, true);
  assert.equal(nor.usageRights, false);
});

test('Mehrere Personen signieren nacheinander: alle Signaturen bleiben gültig (inkrementelles Update)', async () => {
  const first = await signedPdf();                                              // Erika Muster
  const second = await Sign.signPdf(first, Sign.readP12(p12('Max Beispiel'), 'pw'), { reason: 'Gegenzeichnung' });
  // die ersten Bytes sind unverändert – angehängt, nicht neu geschrieben
  assert.equal(Buffer.compare(Buffer.from(second.subarray(0, first.length)), Buffer.from(first)), 0);
  const third = await Sign.signPdf(second, Sign.readP12(p12('Dritte Person'), 'pw'), { reason: 'Kenntnisnahme' });
  const rs = await Verify.verify(third);
  assert.equal(rs.length, 3);
  assert.deepEqual(rs.map(r => r.signer.cn), ['Erika Muster', 'Max Beispiel', 'Dritte Person']);
  for (const r of rs) { assert.equal(r.intact, true); assert.equal(r.valid, true); assert.deepEqual(r.problems, []); }
  assert.equal(rs[2].wholeFile, true); assert.equal(rs[0].laterSigned, true); assert.equal(rs[1].laterSigned, true);
  // pdf-lib kann die Datei weiterhin lesen (Querverweise in Ordnung)
  const doc = await PDFLib.PDFDocument.load(third);
  assert.equal(doc.getPageCount(), 1);
});

test('PDF-Namen direkt in den Bytes finden (Signatur, Markierungen) – nur ganze Namen, auch am Dateiende, auch bei 50 MB', () => {
  const b = s => new Uint8Array(Buffer.from(s, 'latin1'));
  assert.deepEqual([...Verify.scanNames(b('<</Subtype/Highlight/C[1 0 0]>> 4 0 obj<</Type/ObjStm>>'), ['Highlight', 'Underline', 'ObjStm'])].sort(), ['Highlight', 'ObjStm']);
  assert.equal(Verify.scanNames(b('/HighlightX /Underlined'), ['Highlight', 'Underline']).size, 0);
  assert.ok(Verify.scanNames(b('x /StrikeOut'), ['StrikeOut']).has('StrikeOut'));
  assert.ok(Verify.hasSignature(b('/Sig/ByteRange [0 10 20 30]')));
  assert.ok(!Verify.hasSignature(b('/ByteRang /Byte Range')));
  const dense = new Uint8Array(1e5).fill(47); dense.set(b('/ByteRange '), dense.length - 11);   // lauter Schrägstriche
  assert.ok(Verify.hasSignature(dense)); assert.ok(!Verify.hasSignature(dense.subarray(0, 1e5 - 11)));
  const big = new Uint8Array(50e6); for (let o = 0; o < big.length; o += 65536) crypto.randomFillSync(big.subarray(o, o + 65536));   // wie Bild- und Schriftdaten
  big.set(b('/ByteRange '), big.length - 11);
  const t0 = Date.now(); assert.ok(Verify.hasSignature(big)); assert.ok(Date.now() - t0 < 1500, `${Date.now() - t0} ms`);
});

/* ---------- Zeitstempel kryptografisch prüfen (app-v388, Lücke S4) ---------- */
const A1 = forge.asn1, T1 = A1.Type, U1 = A1.Class.UNIVERSAL, binS = u8 => Buffer.from(u8).toString('latin1');
// Zeitstempeldienst zum Testen (wie tests/siegel.test.js): TimeStampToken über den gefragten Prüfwert, mit forge signiert
const tsaKeys = forge.pki.rsa.generateKeyPair(2048), tsaCert = forge.pki.createCertificate();
tsaCert.publicKey = tsaKeys.publicKey; tsaCert.serialNumber = '0d';
tsaCert.validity.notBefore = new Date(Date.now() - 864e5); tsaCert.validity.notAfter = new Date(Date.now() + 365 * 864e5);
tsaCert.setSubject([{ name: 'commonName', value: 'Test-TSA' }]); tsaCert.setIssuer([{ name: 'commonName', value: 'Test-TSA' }]);
tsaCert.sign(tsaKeys.privateKey, forge.md.sha256.create());
async function fakeTsa(reqU8) {
  const q = A1.fromDer(binS(reqU8)), g = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z';
  const tst = A1.create(U1, T1.SEQUENCE, true, [A1.create(U1, T1.INTEGER, false, '\x01'), A1.create(U1, T1.OID, false, A1.oidToDer('1.2.3.4.1').getBytes()), q.value[1],
    A1.create(U1, T1.INTEGER, false, '\x2a'), A1.create(U1, T1.GENERALIZEDTIME, false, g), q.value[2]]);
  const p7 = forge.pkcs7.createSignedData(); p7.content = forge.util.createBuffer(A1.toDer(tst).getBytes()); p7.addCertificate(tsaCert);
  p7.addSigner({ key: tsaKeys.privateKey, certificate: tsaCert, digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [{ type: forge.pki.oids.contentType, value: forge.pki.oids.data }, { type: forge.pki.oids.messageDigest }] });
  p7.sign();
  return Buffer.from(A1.toDer(A1.create(U1, T1.SEQUENCE, true, [A1.create(U1, T1.SEQUENCE, true, [A1.create(U1, T1.INTEGER, false, '\x00')]), p7.toAsn1()])).getBytes(), 'latin1');
}
async function signedWithTs(tsa, text = 'Vertrag mit Zeitstempel') {
  const doc = await PDFLib.PDFDocument.create(); doc.addPage([595, 842]).drawText(text, { x: 50, y: 780, size: 20 });
  return Sign.signPdf(await doc.save(), Sign.readP12(p12('Erika Muster'), 'pw'), { reason: 'Freigabe', tsa });
}
// CMS der (einzigen) Signatur lesen bzw. zurückschreiben
function cmsOf(pdf) {
  const s = binS(pdf), [, , b, c] = s.match(/\/ByteRange \[ (\d+) (\d+) (\d+) (\d+) \]/).map(Number);
  return { b, c, asn: A1.fromDer(forge.util.hexToBytes(s.slice(b + 1, c - 1)), { parseAllBytes: false, strict: false }) };
}
function putCms(pdf, { b, c, asn }) {
  const out = Buffer.from(pdf), hex = Buffer.from(A1.toDer(asn).getBytes(), 'latin1').toString('hex'), room = c - b - 2;
  assert.ok(hex.length <= room); Buffer.from(hex + '0'.repeat(room - hex.length), 'latin1').copy(out, b + 1); return new Uint8Array(out);
}
const unsignedOf = asn => { const sd = asn.value[1].value[0], si = sd.value[sd.value.length - 1].value[0]; return si.value.find(x => x.tagClass === A1.Class.CONTEXT_SPECIFIC && x.type === 1); };

test('Signatur-Zeitstempel (RFC 3161): Prüfwert und Signatur des Dienstes geprüft, Zeit und Dienst angegeben (app-v388)', async () => {
  const [r] = await Verify.verify(await signedWithTs(fakeTsa));
  assert.equal(r.timestamp, true); assert.equal(r.valid, true);
  assert.equal(r.ts.ok, true, r.ts.why); assert.equal(r.ts.why, ''); assert.equal(r.ts.tsa, 'Test-TSA');
  assert.ok(r.ts.time instanceof Date && Math.abs(r.ts.time - Date.now()) < 120000);
  assert.deepEqual(r.problems, []);
});

test('Signatur-Zeitstempel einer anderen Signatur untergeschoben: „gehört nicht zu dieser Signatur“ (app-v388)', async () => {
  const a = cmsOf(await signedWithTs(fakeTsa, 'A')), bPdf = await signedWithTs(fakeTsa, 'B'), b = cmsOf(bPdf);
  unsignedOf(b.asn).value = unsignedOf(a.asn).value;   // Zeitstempel von A in B
  const [r] = await Verify.verify(putCms(bPdf, b));
  assert.equal(r.intact, true); assert.equal(r.valid, true);
  assert.equal(r.ts.ok, false); assert.match(r.ts.why, /gehört nicht zu dieser Signatur/);
  assert.ok(r.problems.some(p => /^Zeitstempel ungültig/.test(p)));
});

test('Signatur-Zeitstempel verändert (Inhalt bzw. Signatur des Dienstes): wird erkannt (app-v388)', async () => {
  const pdf = await signedWithTs(fakeTsa), x = cmsOf(pdf), token = unsignedOf(x.asn).value[0].value[1].value[0];
  const sd = token.value[1].value[0], c = sd.value[2].value[1].value[0], tst = A1.fromDer(c.value);
  tst.value[3].value = '\x2b'; c.value = A1.toDer(tst).getBytes();   // andere Seriennummer im TSTInfo
  const [r] = await Verify.verify(putCms(pdf, x));
  assert.equal(r.ts.ok, false); assert.match(r.ts.why, /nachträglich verändert/);
  // Signaturwert des Dienstes verfälschen
  const y = cmsOf(pdf), t2 = unsignedOf(y.asn).value[0].value[1].value[0], sd2 = t2.value[1].value[0], si2 = sd2.value[sd2.value.length - 1].value[0];
  const sv = si2.value.find((v, k) => k > 3 && v.type === T1.OCTETSTRING); sv.value = String.fromCharCode(sv.value.charCodeAt(0) ^ 1) + sv.value.slice(1);
  const [r2] = await Verify.verify(putCms(pdf, y));
  assert.equal(r2.ts.ok, false); assert.match(r2.ts.why, /Signatur des Zeitstempeldienstes ist ungültig/);
});

test('Dokumentzeitstempel (ETSI.RFC3161): ts-Angabe wie beim Signatur-Zeitstempel (app-v388)', async () => {
  const doc = await PDFLib.PDFDocument.create(); doc.addPage();
  const { bytes } = await Sign.docTimestamp(await doc.save({ useObjectStreams: false }), fakeTsa);
  const [r] = await Verify.verify(bytes);
  assert.equal(r.docTimestamp, true); assert.equal(r.ts.ok, true, r.ts.why); assert.equal(r.ts.tsa, 'Test-TSA'); assert.ok(r.ts.time instanceof Date);
});

// Echter Zeitstempeldienst von OpenSSL (anderer Kodierer; Zertifikat mit Verwendungszweck timeStamping)
function opensslTsa(kind) {
  const dir = require('./_tmp.js')('pdfmy-tsa-'), f = n => path.join(dir, n), fw = n => f(n).replace(/\\/g, '/');
  const keyArgs = kind === 'ec' ? ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256'] : ['-newkey', 'rsa:2048'];
  cp.execFileSync('openssl', ['req', '-x509', ...keyArgs, '-nodes', '-keyout', f('k.pem'), '-out', f('c.pem'), '-days', '30', '-subj', '/CN=OpenSSL TSA/O=Zeit AG', '-addext', 'extendedKeyUsage=critical,timeStamping'], { stdio: 'ignore' });
  fs.writeFileSync(f('serial'), '01\n');
  fs.writeFileSync(f('tsa.cnf'), `[ tsa ]\ndefault_tsa = t\n[ t ]\nserial = ${fw('serial')}\nsigner_cert = ${fw('c.pem')}\nsigner_key = ${fw('k.pem')}\nsigner_digest = sha256\ndefault_policy = 1.2.3.4.1\ndigests = sha256\naccuracy = secs:1\ness_cert_id_alg = sha256\n`);
  return async req => {
    fs.writeFileSync(f('q.tsq'), req);
    cp.execFileSync('openssl', ['ts', '-reply', '-config', f('tsa.cnf'), '-queryfile', f('q.tsq'), '-out', f('r.tsr')], { stdio: 'ignore' });
    return fs.readFileSync(f('r.tsr'));
  };
}
for (const kind of ['rsa', 'ec']) {
  test(`Signatur-Zeitstempel von OpenSSL ts (${kind.toUpperCase()}): gültig (app-v388)`, { skip: !hasOpenssl && 'OpenSSL fehlt' }, async () => {
    const [r] = await Verify.verify(await signedWithTs(opensslTsa(kind)));
    assert.equal(r.valid, true); assert.equal(r.ts.ok, true, r.ts.why); assert.equal(r.ts.tsa, 'OpenSSL TSA, Zeit AG');
    assert.deepEqual(r.problems, []);
  });
}

/* ---------- Nachträge aufschlüsseln (app-v388, Lücke S8: Shadow- und ISA-Angriffe) ---------- */
// Nachtrag ohne Querverweis anhängen (für die Auswertung genügt das): objs = [[Nummer, Inhalt], …]
const appendObjs = (pdf, objs) => new Uint8Array(Buffer.concat([Buffer.from(pdf), Buffer.from('\n' + objs.map(([n, body]) => `${n} 0 obj\n${body}\nendobj\n`).join('') + '%%EOF\n', 'latin1')]));
function objOf(pdf, re) {   // erstes Objekt, dessen Inhalt re erfüllt: [Nummer, Inhalt]
  for (const m of binS(pdf).matchAll(/(\d+) 0 obj\s*([\s\S]*?)\s*endobj/g)) if (re.test(m[2])) return [+m[1], m[2]];
  throw new Error('Objekt nicht gefunden');
}

test('Nachtrag mit überschriebenem Seiteninhalt (Shadow-Angriff): deutliche Warnung (app-v388)', async () => {
  const s = await signedPdf(), [, page] = objOf(s, /\/Type \/Page\b(?!s)/), cn = +page.match(/\/Contents \[? ?(\d+) 0 R/)[1];
  const evil = appendObjs(s, [[cn, '<< /Length 44 >>\nstream\nBT /F1 20 Tf 50 780 Td (Gefaelscht) Tj ET\nendstream']]);
  const [r] = await Verify.verify(evil);
  assert.equal(r.intact, true); assert.equal(r.wholeFile, false);
  const c = r.changes.find(x => x.art === 'content'); assert.ok(c, JSON.stringify(r.changes)); assert.equal(c.warn, true);
  assert.match(c.text, /Seiteninhalt überschrieben/);
  assert.ok(r.problems.some(p => /Nicht von der Signatur gedeckte Änderung/.test(p)));
});

test('Nachtrag: Seite mit anderer /Contents bzw. neue Seite → Warnung; nur neue Anmerkung → Anmerkung, erlaubt erst bei DocMDP P=3 (app-v388)', async () => {
  const s = await signedPdf(), [pn, page] = objOf(s, /\/Type \/Page\b(?!s)/);
  const swapped = appendObjs(s, [[pn, page.replace(/\/Contents (\[[^\]]*\]|\d+ 0 R)/, '/Contents [ 950 0 R ]')], [950, '<< /Length 0 >>\nstream\n\nendstream']]);
  const [a] = await Verify.verify(swapped);
  assert.ok(a.changes.some(x => x.art === 'content' && x.warn && /Seite verändert.*\/Contents/.test(x.text)), JSON.stringify(a.changes));

  const annot = appendObjs(s, [[pn, page.replace(/\/Annots \[/, '/Annots [ 900 0 R')], [900, '<< /Type /Annot /Subtype /FreeText /Rect [50 700 300 750] /Contents (Hinweis) /DA (/Helv 12 Tf 0 g) >>']]);
  const [b] = await Verify.verify(annot);
  assert.deepEqual(b.changes.map(x => [x.art, x.warn]), [['annot', true]], JSON.stringify(b.changes));
  assert.match(b.changes[0].text, /Anmerkung hinzugefügt \(FreeText\)/);
  assert.ok(!b.changes.some(x => x.art === 'content'));
  // mit Zertifizierung: P=3 erlaubt Anmerkungen, P=2 nicht
  const sigs = Verify.find(annot);
  sigs[0].docMdp = 3; assert.deepEqual((await Verify.changes(annot, sigs, 0)).map(x => [x.art, x.warn]), [['annot', false]]);
  sigs[0].docMdp = 2; assert.deepEqual((await Verify.changes(annot, sigs, 0)).map(x => [x.art, x.warn]), [['annot', true]]);
});

test('Nachtrag: Formularwert geändert → erlaubt bei DocMDP P=2, Warnung ohne Zertifizierung oder bei FieldMDP-Sperre (app-v388)', async () => {
  const doc = await PDFLib.PDFDocument.create(), pg = doc.addPage([595, 842]);
  doc.getForm().createTextField('Name').addToPage(pg, { x: 50, y: 700, width: 200, height: 20 });
  const s = await Sign.signPdf(await doc.save({ useObjectStreams: false }), Sign.readP12(p12('Erika Muster'), 'pw'), { reason: 'Formular' });
  const [fn, field] = objOf(s, /\/FT \/Tx/);   // pdf-lib schreibt den Feldnamen als <FEFF…>
  const filled = appendObjs(s, [[fn, field.replace('/FT /Tx', '/FT /Tx /V (Max Beispiel)')]]);
  const [r] = await Verify.verify(filled);
  assert.deepEqual(r.changes.map(x => [x.art, x.warn]), [['form', true]], JSON.stringify(r.changes));
  assert.match(r.changes[0].text, /Formularfeld „Name“ ausgefüllt/);
  const sigs = Verify.find(filled); sigs[0].docMdp = 2;
  const ok = await Verify.changes(filled, sigs, 0); assert.equal(ok[0].warn, false); assert.match(ok[0].text, /erlaubt/);
  sigs[0].fieldLock = { action: 'Include', fields: ['Name'], p: null };
  const lk = await Verify.changes(filled, sigs, 0); assert.equal(lk[0].warn, true); assert.match(lk[0].text, /gesperrt/);
});

test('Mehrere Signaturen: Nachträge sind nur weitere Signaturen, keine Warnung (app-v388)', async () => {
  const first = await signedPdf(), second = await Sign.signPdf(first, Sign.readP12(p12('Max Beispiel'), 'pw'), { reason: 'Gegenzeichnung' });
  const [r] = await Verify.verify(second);
  assert.equal(r.laterSigned, true); assert.deepEqual(r.problems, []);
  assert.deepEqual(r.changes, [{ art: 'sig', text: 'Weitere Signatur hinzugefügt', warn: false }]);
});

test('DocMDP und FieldMDP werden aus dem Signaturwörterbuch gelesen (app-v388)', () => {
  const mk = extra => {
    const hex = 'ab'.repeat(32), head = `%PDF-1.7\n1 0 obj\n<< /Type /Sig ${extra}/ByteRange [0 AAAAAAAAAA BBBBBBBBBB CCCCCCCCCC] /Contents <`, tail = `> >>\nendobj\n%%EOF\n`;
    let s = head + hex + tail; const l1 = head.length - 1, o2 = head.length + hex.length + 1, l2 = s.length - o2;
    s = s.replace('AAAAAAAAAA', String(l1).padEnd(10)).replace('BBBBBBBBBB', String(o2).padEnd(10)).replace('CCCCCCCCCC', String(l2).padEnd(10));
    return new Uint8Array(Buffer.from(s, 'latin1'));
  };
  assert.equal(Verify.find(mk('/Reference [ << /Type /SigRef /TransformMethod /DocMDP /TransformParams << /Type /TransformParams /P 1 /V /1.2 >> >> ] '))[0].docMdp, 1);
  assert.equal(Verify.find(mk('/Reference [ << /TransformMethod /DocMDP >> ] '))[0].docMdp, 2);
  assert.equal(Verify.find(mk(''))[0].docMdp, null);
  assert.deepEqual(Verify.find(mk('/Reference [ << /TransformMethod /FieldMDP /TransformParams << /Action /Include /Fields [(Name)(Betrag)] >> >> ] '))[0].fieldLock, { action: 'Include', fields: ['Name', 'Betrag'], p: null });
});
