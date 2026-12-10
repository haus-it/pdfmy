// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Digitale Signaturen in PDFs prüfen – lokal im Browser (wie die Signaturleiste in Acrobat).
   Unterstützt CMS/PKCS#7 (adbe.pkcs7.detached, ETSI.CAdES.detached, adbe.pkcs7.sha1) mit RSA (PKCS#1 v1.5) und ECDSA.
   Prüft: (1) signierte Bytes unverändert (Prüfsumme = messageDigest), (2) kryptografische Signatur mit dem Zertifikat (WebCrypto),
   (3) Zertifikat zum Signaturzeitpunkt gültig, (4) wurde nach der Signatur etwas angehängt? Vertrauen in den Aussteller: trust() gleicht
   gegen den statischen Schnappschuss der EU-Vertrauensliste ab (app-v310); fehlt der Aussteller dort, wird das ehrlich so angezeigt. Bausteine: node-forge (ASN.1), WebCrypto. Auch in Node nutzbar.
   (app-v388) Zusätzlich: (5) Zeitstempel (Signatur-Zeitstempel und Dokumentzeitstempel) kryptografisch geprüft → r.ts { time, ok, why, tsa };
   (6) Nachträge nach der Signatur aufgeschlüsselt → r.changes [{ art, text, warn }] (Abwehr von Shadow-/ISA-Angriffen). */
(function (root) {
  'use strict';
  const OID = {
    md: '1.2.840.113549.1.9.4', time: '1.2.840.113549.1.9.5', tsa: '1.2.840.113549.1.9.16.2.14',
    sha1: '1.3.14.3.2.26', sha256: '2.16.840.1.101.3.4.2.1', sha384: '2.16.840.1.101.3.4.2.2', sha512: '2.16.840.1.101.3.4.2.3',
    rsa: '1.2.840.113549.1.1.1', rsaSha1: '1.2.840.113549.1.1.5', rsaSha256: '1.2.840.113549.1.1.11', rsaSha384: '1.2.840.113549.1.1.12', rsaSha512: '1.2.840.113549.1.1.13', pss: '1.2.840.113549.1.1.10',
    ec: '1.2.840.10045.2.1', ecSha1: '1.2.840.10045.4.1', ecSha256: '1.2.840.10045.4.3.2', ecSha384: '1.2.840.10045.4.3.3', ecSha512: '1.2.840.10045.4.3.4',
    p256: '1.2.840.10045.3.1.7', p384: '1.3.132.0.34', p521: '1.3.132.0.35', qc: '1.3.6.1.5.5.7.1.3',
    cn: '2.5.4.3', o: '2.5.4.10', email: '1.2.840.113549.1.9.1', c: '2.5.4.6',
  };
  const HASH = { [OID.sha1]: 'SHA-1', [OID.sha256]: 'SHA-256', [OID.sha384]: 'SHA-384', [OID.sha512]: 'SHA-512' };
  const latin1 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
  const fromBin = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
  const subtle = () => (root.crypto && root.crypto.subtle) || (typeof require === 'function' ? require('crypto').webcrypto.subtle : null);
  const pdfStr = s => s ? s.replace(/\\(\d{3})/g, (m, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\([()\\])/g, '$1') : '';
  const decodeText = s => { if (!s) return ''; if (s.charCodeAt(0) === 0xfe && s.charCodeAt(1) === 0xff) { let o = ''; for (let i = 2; i + 1 < s.length; i += 2) o += String.fromCharCode((s.charCodeAt(i) << 8) | s.charCodeAt(i + 1)); return o; } return s; };
  const pdfDate = s => { const m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Zz+-])?(\d{2})?'?(\d{2})?/.exec(s || ''); if (!m) return null; const p = [+m[1], (+m[2] || 1) - 1, +m[3] || 1, +m[4] || 0, +m[5] || 0, +m[6] || 0]; if (!m[7]) return new Date(...p); const off = m[7] === '+' || m[7] === '-' ? (m[7] === '-' ? -1 : 1) * ((+m[8] || 0) * 60 + (+m[9] || 0)) : 0; return new Date(Date.UTC(...p) - off * 60000); };
  // PDF-Zeichenketten (…) bzw. <Hex> aus einem Stück PDF-Text als Klartext (app-v388: Feldnamen in FieldMDP und /T)
  const hexText = h => { h = h.replace(/\s/g, ''); let t = ''; for (let i = 0; i + 1 < h.length; i += 2) t += String.fromCharCode(parseInt(h.slice(i, i + 2), 16)); return decodeText(t); };
  const pdfStrings = s => [...String(s || '').matchAll(/\(((?:\\[\s\S]|[^\\)])*)\)|<([0-9a-fA-F\s]*)>/g)].map(m => m[1] != null ? decodeText(pdfStr(m[1])) : hexText(m[2]));

  // Alle Signaturen finden: /ByteRange [a b c d]; die Signatur (Hex) steht genau zwischen den beiden Bereichen
  function find(u8) {
    const s = latin1(u8), out = [], re = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g; let m;
    while ((m = re.exec(s))) {
      const [o1, l1, o2, l2] = m.slice(1, 5).map(Number);
      if (o1 !== 0 || o2 <= l1 || o2 + l2 > u8.length) continue;
      const hex = s.slice(l1, o2).replace(/[<>\s]/g, '');
      if (!/^[0-9a-f]+$/i.test(hex)) continue;
      // Wörterbuch der Signatur grob abgrenzen (rund um /ByteRange) für SubFilter, Name, Grund, Ort, Datum
      const from = s.lastIndexOf('obj', m.index), to = s.indexOf('endobj', m.index), dict = s.slice(from < 0 ? m.index - 4000 : from, to < 0 ? m.index + 4000 : to).replace(/<[0-9a-fA-F\s]{2000,}>/g, '<…>');   // nur den Signaturwert ausblenden – Grund/Name in UTF-16 (Hex) können einige hundert Zeichen lang sein
      const val = k => {   // Literal (…) oder Hex <…>
        const r = new RegExp('/' + k + '\\s*\\(((?:\\\\.|[^\\\\)])*)\\)').exec(dict); if (r) return decodeText(pdfStr(r[1]));
        const h = new RegExp('/' + k + '\\s*<([0-9a-fA-F\\s]*)>').exec(dict); if (!h) return '';
        const hx = h[1].replace(/\s/g, ''); let t = ''; for (let i = 0; i + 1 < hx.length; i += 2) t += String.fromCharCode(parseInt(hx.slice(i, i + 2), 16)); return decodeText(t);
      };
      const sub = (/\/SubFilter\s*\/([\w.]+)/.exec(dict) || [])[1] || '';
      // Nutzungsrechte-Signatur (UR/UR3): technische Freischaltung von Reader-Funktionen durch einen Software-Hersteller,
      // keine Unterschrift einer Person – wird nicht als „Signiert von …“ angezeigt
      const objNo = (/(\d+)\s+\d+\s+obj\s*$/.exec(s.slice(Math.max(0, from - 30), from + 3)) || [])[1];
      const usageRights = /\/TransformMethod\s*\/UR3?\b/.test(dict) || (!!objNo && new RegExp('/Perms\\s*<<[^>]*/UR3?\\s+' + objNo + '\\s+0\\s+R').test(s));
      // Erlaubte Änderungen (app-v388, für die Aufschlüsselung der Nachträge): Zertifizierung DocMDP /P 1–3 (ISO 32000-1, 12.8.2.2;
      // fehlt /P, gilt 2) und Feldsperre FieldMDP { action All|Include|Exclude, fields, p } (12.8.2.4, /P aus ISO 32000-2)
      const docMdp = /\/TransformMethod\s*\/DocMDP\b/.test(dict) ? +((/\/TransformParams\s*<<[^>]*?\/P\s+([123])\b/.exec(dict) || [])[1] || 2) : null;
      let fieldLock = null;
      if (/\/TransformMethod\s*\/FieldMDP\b/.test(dict)) {
        const fl = /\/Fields\s*\[([^\]]*)\]/.exec(dict), p = /\/TransformParams\s*<<[^>]*?\/P\s+([123])\b/.exec(dict);
        fieldLock = { action: (/\/Action\s*\/(All|Include|Exclude)\b/.exec(dict) || [])[1] || 'All', fields: fl ? pdfStrings(fl[1]) : [], p: p && !docMdp ? +p[1] : null };
      }
      out.push({ range: [o1, l1, o2, l2], hex, subFilter: sub, usageRights, name: val('Name'), reason: val('Reason'), location: val('Location'), m: pdfDate(val('M')), end: o2 + l2, docMdp, fieldLock });
    }
    return out;
  }

  const ab = u8 => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  function nameOf(forge, asn) { const o = {}; try { for (const a of forge.pki.RDNAttributesAsArray(asn)) o[a.type] = a.value; } catch {} return { cn: o[OID.cn] || '', o: o[OID.o] || '', email: o[OID.email] || '', c: o[OID.c] || '' }; }
  const timeOf = (forge, n) => n.type === forge.asn1.Type.UTCTIME ? forge.asn1.utcTimeToDate(n.value) : forge.asn1.generalizedTimeToDate(n.value);
  // Zertifikat ohne RSA-Beschränkung von forge lesen: Seriennummer, Aussteller, Inhaber, Gültigkeit, öffentlicher Schlüssel (SPKI)
  /* eIDAS-Kennzeichen im Zertifikat (app-v336, ETSI EN 319 412-5 und 319 412-2):
     QCStatements (1.3.6.1.5.5.7.1.3): QcCompliance 0.4.0.1862.1.1 (EU-qualifiziert), QcSSCD 0.4.0.1862.1.4 (Schlüssel in einer
     qualifizierten Signaturerstellungseinheit, QSCD), QcType 0.4.0.1862.1.6 mit .1 Signatur / .2 Siegel / .3 Website;
     Zertifikatsrichtlinien (2.5.29.32): QCP-n 0.4.0.194112.1.0, QCP-l .1.1, QCP-n-qscd .1.2, QCP-l-qscd .1.3.
     Ergebnis: { compliance, qscd, type: 'esign'|'eseal'|'web'|null, policy: 'n'|'l'|null } */
  const QC = { compliance: '0.4.0.1862.1.1', sscd: '0.4.0.1862.1.4', type: '0.4.0.1862.1.6', types: { '0.4.0.1862.1.6.1': 'esign', '0.4.0.1862.1.6.2': 'eseal', '0.4.0.1862.1.6.3': 'web' },
    pol: { '0.4.0.194112.1.0': ['n', false], '0.4.0.194112.1.1': ['l', false], '0.4.0.194112.1.2': ['n', true], '0.4.0.194112.1.3': ['l', true] }, cp: '2.5.29.32' };
  function qcStatements(forge, ext) {
    const r = { compliance: false, qscd: false, type: null, policy: null };
    if (!ext) return r;
    try {
      for (const e of ext.value[0].value) {
        const id = forge.asn1.derToOid(e.value[0].value), oct = e.value[e.value.length - 1];
        if (id !== OID.qc && id !== QC.cp) continue;
        const inner = forge.asn1.fromDer(oct.value, { strict: false });
        for (const st of inner.value) {
          const sid = forge.asn1.derToOid(st.value[0].value);
          if (id === QC.cp) { const p = QC.pol[sid]; if (p) { r.policy = p[0]; if (p[1]) r.qscd = true; } continue; }
          if (sid === QC.compliance) r.compliance = true;
          else if (sid === QC.sscd) r.qscd = true;
          else if (sid === QC.type && st.value[1]) for (const t of st.value[1].value || []) { const k = QC.types[forge.asn1.derToOid(t.value)]; if (k && !r.type) r.type = k; }
        }
      }
    } catch (e) { /* unlesbare Erweiterung: keine Kennzeichen */ }
    return r;
  }
  /* Stufe der Signatur nach eIDAS (vereinfachte Fassung von ETSI TS 119 615 / EN 319 102-1), nur wenn die Signatur selbst gültig ist:
     'qes'    qualifizierte elektronische Signatur: Aussteller zum Signaturzeitpunkt qualifiziert für Signaturen (EU-Liste), Zertifikat
              EU-qualifiziert (QcCompliance oder QCP-n), Schlüssel in einer QSCD (QcSSCD oder QCP-*-qscd), Art Signatur;
     'qeseal' qualifiziertes elektronisches Siegel (dasselbe für juristische Personen, QcType eseal bzw. QCP-l);
     'adesqc' fortgeschritten mit qualifiziertem Zertifikat (ohne QSCD-Nachweis);
     'ades'   fortgeschritten (gültig, aber kein qualifiziertes Zertifikat bzw. Aussteller nicht in der Liste); null = nicht gültig. */
  function level(r) {
    if (!r || !r.intact || !r.valid) return null;
    const q = r.qcs || {}, t = r.trust, okAt = !!t && t.atTime !== false;
    const seal = q.type === 'eseal' || (!q.type && q.policy === 'l');
    const use = t && t.u && t.u.length ? t.u : ['s', 'e'];   // ältere Listen ohne Angabe: beides zulassen
    const qualified = okAt && (q.compliance || !!q.policy) && use.includes(seal ? 'e' : 's');
    if (qualified && q.qscd && q.type !== 'web') return seal ? 'qeseal' : 'qes';
    if (qualified) return 'adesqc';
    return 'ades';
  }
  function certInfo(forge, c) {
    const tbs = c.value[0], v = tbs.value, k = v[0].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC ? 1 : 0;
    const spki = v[k + 5], algo = spki.value[0].value, ext = v.find(x => x.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && x.type === 3);
    let qc = false; if (ext) { try { qc = latin1(fromBin(forge.asn1.toDer(ext).getBytes())).includes(latin1(fromBin(forge.asn1.oidToDer(OID.qc).getBytes()))); } catch {} }
    const qcs = qcStatements(forge, ext);
    return {
      serial: forge.util.bytesToHex(v[k].value), issuer: nameOf(forge, v[k + 2]), subject: nameOf(forge, v[k + 4]),
      from: timeOf(forge, v[k + 3].value[0]), to: timeOf(forge, v[k + 3].value[1]),
      spki: fromBin(forge.asn1.toDer(spki).getBytes()), keyAlg: forge.asn1.derToOid(algo[0].value), curve: algo[1] && algo[1].type === forge.asn1.Type.OID ? forge.asn1.derToOid(algo[1].value) : null, qc, qcs,
      // für die Prüfung gegen die EU-Vertrauensliste: signierter Teil, Verfahren und Signatur des Ausstellers (BIT STRING ohne Füllbyte)
      ...issuerSig(forge, c, tbs),
    };
  }
  // Signatur des Ausstellers aus dem Zertifikat – direkt aus dem DER des BIT STRING (forge zerlegt ihn bei ECDSA in ASN.1);
  // darf nie scheitern, sonst fiele das ganze Zertifikat weg
  function issuerSig(forge, c, tbs) {
    try {
      const d = fromBin(forge.asn1.toDer(c.value[2]).getBytes()), hdr = d[1] < 0x80 ? 2 : 2 + (d[1] & 0x7f);
      return { tbs: fromBin(forge.asn1.toDer(tbs).getBytes()), certSigAlg: forge.asn1.derToOid(c.value[1].value[0].value), certSig: d.subarray(hdr + 1) };
    } catch { return {}; }
  }
  /* Hat der Aussteller mit diesem Schlüssel (SPKI, DER) das Zertifikat child signiert? RSA (PKCS#1 v1.5) und ECDSA; RSA-PSS → null */
  const CERT_HASH = { [OID.rsaSha1]: 'SHA-1', [OID.rsaSha256]: 'SHA-256', [OID.rsaSha384]: 'SHA-384', [OID.rsaSha512]: 'SHA-512', [OID.ecSha1]: 'SHA-1', [OID.ecSha256]: 'SHA-256', [OID.ecSha384]: 'SHA-384', [OID.ecSha512]: 'SHA-512' };
  async function signedBy(forge, child, spki) {
    const S = subtle(), hash = CERT_HASH[child.certSigAlg]; if (!S || !hash) return null;
    try {
      if (child.certSigAlg.startsWith('1.2.840.113549')) {
        const key = await S.importKey('spki', ab(spki), { name: 'RSASSA-PKCS1-v1_5', hash }, false, ['verify']);
        return await S.verify('RSASSA-PKCS1-v1_5', key, ab(child.certSig), ab(child.tbs));
      }
      for (const [curve, size] of [['P-256', 32], ['P-384', 48], ['P-521', 66]]) {
        let key; try { key = await S.importKey('spki', ab(spki), { name: 'ECDSA', namedCurve: curve }, false, ['verify']); } catch { continue; }
        return await S.verify({ name: 'ECDSA', hash }, key, ab(ecRaw(forge, latin1(child.certSig), size)), ab(child.tbs));
      }
    } catch { return false; }
    return null;
  }
  const b64u8 = b => typeof atob === 'function' ? fromBin(atob(b)) : new Uint8Array(Buffer.from(b, 'base64'));
  /* Prüfung gegen die EU-Vertrauensliste (vendor/eutl/eutl.json, statischer Schnappschuss von pdfmy.de): Ist das Zertifikat des
     Unterzeichners – direkt oder über eine Zwischenstelle aus der Signatur – von einem qualifizierten Zertifizierungsdienst ausgestellt,
     dessen Schlüssel in der Liste steht? Geprüft wird kryptografisch (Signatur des Zertifikats), nicht nur am Namen.
     Ergebnis: { c: Land, p: Anbieter, n: Dienst, atTime: zum Signaturzeitpunkt erteilt, u: Verwendung } oder null. */
  async function trust(r, list) {
    const forge = root.forge, path = r && r._path; if (!forge || !path || !path.length || !list || !list.dienste) return null;
    const when = r.time || r.m || new Date(), day = when instanceof Date && !isNaN(when) ? when.toISOString().slice(0, 10) : null;
    const signer = path[0], steps = [signer, ...path.slice(1).filter(c => c !== signer && c.subject.cn === signer.issuer.cn && c.subject.cn !== c.issuer.cn)];
    for (const x of steps) {
      for (const s of list.dienste.filter(s => s.cn && s.cn === x.issuer.cn)) {
        if (!(await signedBy(forge, x, b64u8(s.k)))) continue;
        if (x !== signer && !(await signedBy(forge, signer, x.spki))) continue;   // Zwischenstelle muss den Unterzeichner wirklich ausgestellt haben
        const atTime = !day ? null : s.st === 'g' ? !s.from || day >= s.from : !!s.from && day >= s.from && (!s.to || day < s.to);
        return { c: s.c, p: s.p, n: s.n, u: s.u || [], atTime, stand: list.stand };
      }
    }
    return null;
  }
  // RSASSA-PSS-params: Hash aus [0] (sonst SHA-1), Salzlänge aus [2] (sonst 20)
  function pssParams(forge, p) {
    let pssHash = 'SHA-1', salt = 20;
    try {
      for (const x of (p && p.value) || []) {
        if (x.tagClass !== forge.asn1.Class.CONTEXT_SPECIFIC) continue;
        if (x.type === 0) pssHash = HASH[forge.asn1.derToOid(x.value[0].value[0].value)] || pssHash;
        if (x.type === 2) salt = parseInt(forge.util.bytesToHex(x.value[0].value), 16) || salt;
      }
    } catch {}
    return { pssHash, salt };
  }
  // ECDSA-Signatur (DER: SEQUENCE{r,s}) → r||s für WebCrypto
  function ecRaw(forge, der, size) {
    const a = forge.asn1.fromDer(der), pad = b => { b = b.replace(/^\x00+/, ''); return '\x00'.repeat(Math.max(0, size - b.length)) + b; };
    return fromBin(pad(a.value[0].value) + pad(a.value[1].value));
  }
  /* Kryptografische Prüfung eines SignerInfo (app-v388 ausgelagert, damit Signatur und Zeitstempel dieselbe Prüfung nutzen):
     RSA PKCS#1 v1.5, ECDSA (P-256/384/521), RSA-PSS. algNode = AlgorithmIdentifier der Signatur. true/false; null = Verfahren unbekannt */
  async function sigCheck(forge, S, cert, algNode, hash, signature, toVerify) {
    const sigAlg = forge.asn1.derToOid(algNode.value[0].value);
    const rsa = [OID.rsa, OID.rsaSha1, OID.rsaSha256, OID.rsaSha384, OID.rsaSha512].includes(sigAlg) && cert.keyAlg === OID.rsa;
    const ec = [OID.ec, OID.ecSha1, OID.ecSha256, OID.ecSha384, OID.ecSha512].includes(sigAlg) || cert.keyAlg === OID.ec;
    if (rsa) {
      const key = await S.importKey('spki', ab(cert.spki), { name: 'RSASSA-PKCS1-v1_5', hash }, false, ['verify']);
      return S.verify('RSASSA-PKCS1-v1_5', key, ab(signature), ab(toVerify));
    }
    if (ec) {
      const curve = { [OID.p256]: ['P-256', 32], [OID.p384]: ['P-384', 48], [OID.p521]: ['P-521', 66] }[cert.curve];
      if (!curve) throw new Error('Kurve wird nicht unterstützt');
      const key = await S.importKey('spki', ab(cert.spki), { name: 'ECDSA', namedCurve: curve[0] }, false, ['verify']);
      return S.verify({ name: 'ECDSA', hash }, key, ab(ecRaw(forge, latin1(signature), curve[1])), ab(toVerify));
    }
    if (sigAlg === OID.pss) {
      // RSASSA-PSS (RFC 4055): Parameter { [0] Hash, [1] MGF1(Hash), [2] Salzlänge (Vorgabe 20) } – manche Signaturkarten und Behörden-PKIs
      const { pssHash, salt } = pssParams(forge, algNode.value[1]);
      const key = await S.importKey('spki', ab(cert.spki), { name: 'RSA-PSS', hash: pssHash || hash }, false, ['verify']);
      return S.verify({ name: 'RSA-PSS', saltLength: salt }, key, ab(signature), ab(toVerify));
    }
    return null;
  }
  // GeneralizedTime des Zeitstempels (JJJJMMTThhmmss[.fff]Z) → Date (app-v388: auch mit Sekundenbruchteilen)
  function genTime(g) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:[.,](\d+))?/.exec(g || ''); if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), m[7] ? Math.round(+('0.' + m[7]) * 1000) : 0));
  }
  /* Zeitstempel (TimeStampToken = ContentInfo → SignedData mit TSTInfo, RFC 3161) prüfen (app-v388, Lücke S4):
     (a) messageImprint im TSTInfo = Prüfwert von imprintOf (beim Signatur-Zeitstempel: der Signaturwert), (b) messageDigest im
     SignerInfo = Prüfwert des TSTInfo, (c) Signatur des Zeitstempeldienstes mathematisch gültig, (d) dessen Zertifikat zur Zeit gültig.
     extraCerts: Zertifikate der umgebenden Signatur (falls der Dienst sein Zertifikat dort statt im Zeitstempel ablegt). */
  async function checkToken(forge, S, token, imprintOf, extraCerts = []) {
    const A = forge.asn1, ts = { time: null, ok: false, why: '', tsa: '' };
    try {
      const sd = token.value[1].value[0], parts = sd.value;
      const c = parts[2].value[1].value[0], content = c.constructed ? c.value.map(x => x.value).join('') : c.value;
      const tst = A.fromDer(content, { strict: false }), mi = tst.value[2];
      ts.time = genTime(tst.value[4].value);
      const ih = HASH[A.derToOid(mi.value[0].value[0].value)];
      if (!ih) { ts.why = 'Unbekanntes Prüfsummenverfahren im Zeitstempel'; return ts; }
      const want = latin1(new Uint8Array(await S.digest(ih, imprintOf)));
      if (mi.value[1].value !== want) { ts.why = 'Der Zeitstempel gehört nicht zu dieser Signatur'; return ts; }
      const certsNode = parts.find(x => x.tagClass === A.Class.CONTEXT_SPECIFIC && x.type === 0);
      const own = certsNode ? certsNode.value.filter(x => x.type === A.Type.SEQUENCE).map(x => { try { return certInfo(forge, x); } catch { return null; } }).filter(Boolean) : [];
      const si = parts[parts.length - 1].value[0], sv = si.value, sid = sv[1];
      const serial = sid.type === A.Type.SEQUENCE ? forge.util.bytesToHex(sid.value[1].value) : null;
      const cert = [...own, ...extraCerts].find(x => x.serial === serial) || (serial ? null : own[0]);
      if (!cert) { ts.why = 'Das Zertifikat des Zeitstempeldienstes fehlt'; return ts; }
      ts.tsa = [cert.subject.cn, cert.subject.o].filter(Boolean).join(', ');
      const hash = HASH[A.derToOid(sv[2].value[0].value)]; if (!hash) { ts.why = 'Unbekanntes Prüfsummenverfahren im Zeitstempel'; return ts; }
      let k = 3, signed = null; if (sv[k].tagClass === A.Class.CONTEXT_SPECIFIC && sv[k].type === 0) signed = sv[k++];
      const signature = fromBin(sv[k + 1].value), tstBytes = fromBin(content);
      let toVerify = tstBytes;
      if (signed) {
        const digest = new Uint8Array(await S.digest(hash, tstBytes)); let md = null;
        for (const at of signed.value) if (A.derToOid(at.value[0].value) === OID.md) md = fromBin(at.value[1].value[0].value);
        if (!md || md.length !== digest.length || !md.every((b, j) => b === digest[j])) { ts.why = 'Der Zeitstempel wurde nachträglich verändert'; return ts; }
        toVerify = fromBin(A.toDer(signed).getBytes()); toVerify[0] = 0x31;
      }
      const ok = await sigCheck(forge, S, cert, sv[k], hash, signature, toVerify);
      if (ok === null) { ts.why = 'Signaturverfahren des Zeitstempels wird nicht unterstützt'; return ts; }
      if (!ok) { ts.why = 'Die Signatur des Zeitstempeldienstes ist ungültig'; return ts; }
      if (ts.time && cert.from && (ts.time < cert.from || ts.time > cert.to)) { ts.why = 'Das Zertifikat des Zeitstempeldienstes war zu dem Zeitpunkt nicht gültig'; return ts; }
      ts.ok = true;
    } catch (e) { ts.ok = false; ts.why = ts.why || 'Zeitstempel nicht prüfbar: ' + e.message; }
    return ts;
  }

  async function verifyOne(forge, u8, sig) {
    const r = { ...sig, intact: false, valid: false, problems: [] };
    const [o1, l1, o2, l2] = sig.range;
    r.wholeFile = sig.end >= u8.length - 2;   // nach der Signatur nichts angehängt (ein Zeilenende darf folgen)
    // Nicht die Null-Auffüllung abschneiden: endet die Signatur selbst auf 00-Bytes, wäre sie sonst verstümmelt.
    // Das ASN.1-Objekt bringt seine Länge mit; alles danach (Auffüllung) wird beim Lesen ignoriert.
    let der = sig.hex; if (der.length % 2) der += '0';
    let p7; try { p7 = forge.asn1.fromDer(forge.util.hexToBytes(der), { parseAllBytes: false, strict: false }); } catch (e) { r.problems.push('Signatur ist nicht lesbar'); return r; }
    // ContentInfo → SignedData { version, digestAlgorithms, contentInfo, [0] certificates, [1] crls, signerInfos }
    const sd = p7.value[1].value[0], parts = sd.value;
    const certsNode = parts.find(x => x.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && x.type === 0);
    const certs = certsNode ? certsNode.value.filter(x => x.type === forge.asn1.Type.SEQUENCE).map(c => { try { return certInfo(forge, c); } catch { return null; } }).filter(Boolean) : [];
    const si = parts[parts.length - 1].value[0], sv = si.value;
    const sid = sv[1], serial = sid.type === forge.asn1.Type.SEQUENCE ? forge.util.bytesToHex(sid.value[1].value) : null;
    const cert = certs.find(c => c.serial === serial) || certs[0];
    const digestOid = forge.asn1.derToOid(sv[2].value[0].value), hash = HASH[digestOid];
    let i = 3, signed = null; if (sv[i].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && sv[i].type === 0) signed = sv[i++];
    const sigAlg = forge.asn1.derToOid(sv[i].value[0].value), signature = fromBin(sv[i + 1].value);
    const unsigned = sv.find((x, k) => k > i + 1 && x.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && x.type === 1);
    r.timestamp = !!unsigned && latin1(fromBin(forge.asn1.toDer(unsigned).getBytes())).includes(latin1(fromBin(forge.asn1.oidToDer(OID.tsa).getBytes())));
    r.algorithm = hash || '?';
    if (cert) Object.assign(r, { signer: cert.subject, issuer: cert.issuer, certFrom: cert.from, certTo: cert.to, selfSigned: cert.issuer.cn === cert.subject.cn && cert.issuer.o === cert.subject.o, qualified: cert.qc, qcs: cert.qcs });
    if (cert) Object.defineProperty(r, '_path', { value: [cert, ...certs.filter(c => c !== cert)], enumerable: false });   // für trust() – nicht mitspeichern
    if (!hash) { r.problems.push('Unbekanntes Prüfsummenverfahren'); return r; }
    const S = subtle(); if (!S) { r.problems.push('Prüfung im Browser nicht möglich'); return r; }
    /* Signatur-Zeitstempel (RFC 3161 Anh. A, unsigniertes Attribut id-aa-signatureTimeStampToken) kryptografisch prüfen (app-v388):
       messageImprint = Prüfwert des Signaturwerts, Signatur des Zeitstempeldienstes mathematisch gültig. Ergebnis r.ts { time, ok, why, tsa } */
    if (r.timestamp && sig.subFilter !== 'ETSI.RFC3161') {
      let token = null;
      try { for (const at of unsigned.value) if (forge.asn1.derToOid(at.value[0].value) === OID.tsa) { token = at.value[1].value[0]; break; } } catch {}
      r.ts = token ? await checkToken(forge, S, token, signature, certs) : { time: null, ok: false, why: 'Zeitstempel nicht lesbar', tsa: '' };
      if (!r.ts.ok) r.problems.push('Zeitstempel ungültig: ' + r.ts.why);
    }
    // (1) Prüfsumme der signierten Bytes
    const data = new Uint8Array(l1 + l2); data.set(u8.subarray(o1, o1 + l1), 0); data.set(u8.subarray(o2, o2 + l2), l1);
    // Dokumentzeitstempel (ETSI.RFC3161): Der Dienst bestätigt den Prüfwert der Datei im TSTInfo (messageImprint);
    // seine Signatur gilt dem TSTInfo. Also: (a) messageImprint = Prüfwert der Bytes, (b) messageDigest = Prüfwert des TSTInfo.
    let mdOver = data, imprintOk = true;
    if (sig.subFilter === 'ETSI.RFC3161') {
      r.docTimestamp = true;
      const encap = sd.value[2]; let c = encap.value[1].value[0];
      const content = c.constructed ? c.value.map(x => x.value).join('') : c.value;
      const tst = forge.asn1.fromDer(content, { strict: false }), mi = tst.value[2], ih = HASH[forge.asn1.derToOid(mi.value[0].value[0].value)];
      if (!ih) { r.problems.push('Unbekanntes Prüfsummenverfahren'); return r; }
      const fileHash = latin1(new Uint8Array(await S.digest(ih, data)));
      imprintOk = mi.value[1].value === fileHash;
      try { r.time = genTime(tst.value[4].value); } catch {}
      r.timestamp = true; mdOver = fromBin(content);
      // Ergebnis wie beim Signatur-Zeitstempel (app-v388); ok wird nach der Signaturprüfung gesetzt
      r.ts = { time: r.time || null, ok: false, why: 'Zeitstempel nicht prüfbar', tsa: cert ? cert.subject.cn || cert.subject.o : '' };
    }
    const digest = new Uint8Array(await S.digest(hash, mdOver));
    let toVerify = mdOver;
    if (signed) {
      let md = null;
      for (const at of signed.value) {
        const oid = forge.asn1.derToOid(at.value[0].value), v0 = at.value[1].value[0];
        if (oid === OID.md) md = fromBin(v0.value);
        if (oid === OID.time) { try { r.time = timeOf(forge, v0); } catch {} }
      }
      r.intact = imprintOk && !!md && md.length === digest.length && md.every((b, k) => b === digest[k]);
      // signierte Attribute als SET (Tag 0x31) – das ist, was tatsächlich signiert wurde
      const derAttrs = fromBin(forge.asn1.toDer(signed).getBytes()); derAttrs[0] = 0x31; toVerify = derAttrs;
    } else r.intact = imprintOk;   // ohne Attribute wird direkt über die Daten signiert (wird unten mitgeprüft)
    if (!r.intact) r.problems.push('Das Dokument wurde nach dem Signieren verändert');
    // (2) Kryptografische Signatur
    if (!cert) { r.problems.push('Kein Zertifikat in der Signatur'); return r; }
    try {
      const ok = await sigCheck(forge, S, cert, sv[i], hash, signature, toVerify);
      if (ok === null) { r.problems.push('Signaturverfahren wird nicht unterstützt'); return r; }
      r.valid = ok;
    } catch (e) { r.problems.push('Signatur nicht prüfbar: ' + e.message); return r; }
    if (!r.valid) r.problems.push('Die Signatur passt nicht zum Zertifikat');
    if (r.docTimestamp) {   // Dokumentzeitstempel: die Signatur ist der Zeitstempel selbst (app-v388)
      Object.assign(r.ts, { ok: r.intact && r.valid, why: !imprintOk ? 'Der Zeitstempel passt nicht zum Dokument' : !r.valid ? 'Die Signatur des Zeitstempeldienstes ist ungültig' : r.intact ? '' : 'Der Zeitstempel wurde nachträglich verändert' });
      if (r.ts.ok && cert.from && r.ts.time && (r.ts.time < cert.from || r.ts.time > cert.to)) Object.assign(r.ts, { ok: false, why: 'Das Zertifikat des Zeitstempeldienstes war zu dem Zeitpunkt nicht gültig' });
    }
    // (3) Zertifikat zum Signaturzeitpunkt gültig? Mit geprüftem Zeitstempel zählt dessen Zeit (vertrauenswürdig, PAdES B-T),
    // sonst die vom Unterzeichner selbst angegebene (app-v388)
    const when = (r.ts && r.ts.ok && !r.docTimestamp && r.ts.time) || r.time || sig.m || new Date();
    r.certValidAtTime = !!cert.from && when >= cert.from && when <= cert.to;
    if (!r.certValidAtTime) r.problems.push('Das Zertifikat war zum Signaturzeitpunkt nicht gültig');
    if (!r.wholeFile) r.problems.push('Nach dem Signieren wurden Änderungen angehängt');
    return r;
  }

  /* ---------- Nachträge nach einer Signatur aufschlüsseln (app-v388, Lücke S8: Shadow- und ISA-Angriffe) ----------
     Alles zwischen dem Ende des signierten Bytebereichs und dem Dateiende sind inkrementelle Updates. Jedes Objekt darin wird mit
     seiner signierten Fassung verglichen (gleiche Nummer, letzte Fassung vor dem Signaturende – auch aus Objektströmen) und
     eingeordnet: sig (weitere Signatur/Zeitstempel), sigfield, form (Formularwerte), annot (Anmerkungen), content (Seiteninhalt,
     Bilder, Schriften, Ressourcen), page (Seiten hinzugefügt/entfernt), ltv (Langzeitprüfdaten), other. Neue Objekte, auf die kein
     geändertes Objekt verweist, sind wirkungslos und zählen nicht. Erlaubt nach ISO 32000-1, 12.8.2.2: Signieren immer außer bei
     DocMDP P=1; Formularwerte bei P=2 und 3 (sofern das Feld nicht per FieldMDP gesperrt ist); Anmerkungen nur bei P=3; ohne
     Zertifizierung gelten Formular- und Anmerkungsänderungen als Warnung (die Signatur deckt sie nicht ab). */
  const skipWs = (s, i) => { for (;;) { const c = s.charCodeAt(i); if (c === 37) { while (i < s.length && s[i] !== '\n' && s[i] !== '\r') i++; } else if (c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0) i++; else return i; } };
  const NAME_END = /[\s()<>[\]{}/%]/;
  // Ende des PDF-Werts ab Position i (Name, Zahl, Verweis „n g R“, Zeichenkette, Hex, Feld, Wörterbuch, Schlüsselwort)
  function valEnd(s, i, depth = 0) {
    i = skipWs(s, i); if (i >= s.length || depth > 60) return s.length;
    const c = s[i];
    if (c === '/') { i++; while (i < s.length && !NAME_END.test(s[i])) i++; return i; }
    if (c === '(') { let d = 0; for (; i < s.length; i++) { const x = s[i]; if (x === '\\') i++; else if (x === '(') d++; else if (x === ')' && --d === 0) return i + 1; } return i; }
    if ((c === '<' && s[i + 1] === '<') || c === '[') {
      const close = c === '[' ? ']' : '>>'; i += c === '[' ? 1 : 2;
      for (;;) { i = skipWs(s, i); if (i >= s.length) return i; if (s.startsWith(close, i)) return i + close.length; const n = valEnd(s, i, depth + 1); if (n <= i) return s.length; i = n; }
    }
    if (c === '<') { const e = s.indexOf('>', i); return e < 0 ? s.length : e + 1; }
    const m = /^(?:[+-]?(?:\d+\.?\d*|\.\d+)(?:\s+\d+\s+R(?!\w))?|[A-Za-z]+)/.exec(s.slice(i, i + 64));
    return i + (m && m[0].length ? m[0].length : 1);
  }
  // Wörterbuch ab i lesen: { d: Map Schlüssel → Wert (Text), end } oder null
  function readDict(s, i) {
    i = skipWs(s, i); if (s[i] !== '<' || s[i + 1] !== '<') return null;
    const d = new Map(); i += 2;
    for (let n = 0; n < 5000; n++) {
      i = skipWs(s, i); if (i >= s.length) break;
      if (s[i] === '>' && s[i + 1] === '>') return { d, end: i + 2 };
      if (s[i] !== '/') { i = Math.max(i + 1, valEnd(s, i)); continue; }
      const k = valEnd(s, i), e = valEnd(s, k); d.set(s.slice(i + 1, k), s.slice(k, e).trim()); i = e;
    }
    return { d, end: s.length };
  }
  const norm = v => v == null ? '' : String(v).replace(/\s+/g, ' ').replace(/ ?([[\]<>/()]) ?/g, '$1').trim();
  const nm = v => v && v[0] === '/' ? v.slice(1) : '';
  const refsIn = v => [...String(v || '').matchAll(/(\d+)\s+(\d+)\s+R(?!\w)/g)].map(m => m[1] + ' ' + m[2]);
  const txt = v => (pdfStrings(v)[0] || '').trim();
  // Objekt ab Position p (direkt hinter „obj“): { d, stream } bei Wörterbuch/Strom, sonst { raw }
  function objAt(s, p) {
    const r = readDict(s, p);
    if (!r) { const e = valEnd(s, p); return { raw: norm(s.slice(p, e)) }; }
    let q = skipWs(s, r.end);
    if (!s.startsWith('stream', q)) return { d: r.d };
    q += 6; if (s[q] === '\r') q++; if (s[q] === '\n') q++;
    const len = /^\d+$/.test(r.d.get('Length') || '') ? +r.d.get('Length') : -1;
    let e = len >= 0 && s.startsWith('endstream', skipWs(s, q + len)) ? q + len : s.indexOf('endstream', q);
    if (e < 0) e = s.length; if (len < 0) while (e > q && (s[e - 1] === '\n' || s[e - 1] === '\r')) e--;
    return { d: r.d, stream: s.slice(q, e) };
  }
  async function inflate(bin) {
    if (typeof DecompressionStream === 'undefined' || typeof Response !== 'function') return null;
    try { return latin1(new Uint8Array(await new Response(new Blob([fromBin(bin)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())); } catch { return null; }
  }
  // Verzeichnis aller Objekte der Datei (Klartext und Objektströme), einmal je Prüfung
  function objIndex(s) {
    const plain = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) { if (m.index && s.charCodeAt(m.index - 1) >= 48 && s.charCodeAt(m.index - 1) <= 57) continue; const k = (+m[1]) + ' ' + (+m[2]); (plain.get(k) || plain.set(k, []).get(k)).push(m.index + m[0].length); }
    let stms = null;
    const streams = async () => {   // Objektströme (/Type /ObjStm): { pos, objs: Map Schlüssel → Text } – erst bei Bedarf entpacken
      if (stms) return stms; stms = [];
      const rs = /\/Type\s*\/ObjStm\b/g; let x, budget = 64e6;
      while ((x = rs.exec(s)) && budget > 0) {
        const hs = [...s.slice(Math.max(0, x.index - 2000), x.index).matchAll(/(\d+)\s+(\d+)\s+obj\b/g)].pop(); if (!hs) continue;   // Kopf „n g obj“ davor
        const at = (plain.get((+hs[1]) + ' ' + (+hs[2])) || []).filter(p => p <= x.index).pop(); if (at == null) continue;
        const o = objAt(s, at); if (!o.d || o.stream == null || !/FlateDecode/.test(o.d.get('Filter') || '') || /DecodeParms/.test([...o.d.keys()].join(' '))) continue;
        budget -= o.stream.length; const data = await inflate(o.stream); if (data == null) continue;
        const first = +o.d.get('First'), n = +o.d.get('N'), nums = data.slice(0, first).trim().split(/\s+/).map(Number), objs = new Map();
        for (let j = 0; j < n; j++) { const a = first + nums[2 * j + 1], b = j + 1 < n ? first + nums[2 * j + 3] : data.length; objs.set(nums[2 * j] + ' 0', data.slice(a, b)); }
        stms.push({ pos: at, objs });
      }
      return stms;
    };
    const hasStm = /\/ObjStm\b/.test(s);
    // letzte Fassung eines Objekts vor (before=true) bzw. ab (false) der Grenze end
    async function version(key, end, before) {
      const ps = (plain.get(key) || []).filter(p => before ? p < end : p >= end), p = ps.length ? ps[ps.length - 1] : -1;
      let best = p >= 0 ? { pos: p, o: () => objAt(s, p) } : null;
      if (hasStm) for (const st of await streams()) if ((before ? st.pos < end : st.pos >= end) && st.objs.has(key) && (!best || st.pos > best.pos)) { const body = st.objs.get(key); best = { pos: st.pos, o: () => objAt(body, 0) }; }
      return best ? best.o() : null;
    }
    async function tailKeys(end) {
      const keys = new Set(); for (const [k, ps] of plain) if (ps[ps.length - 1] >= end) keys.add(k);
      if (hasStm) for (const st of await streams()) if (st.pos >= end) for (const k of st.objs.keys()) keys.add(k);
      return [...keys];
    }
    // unter welchen Schlüsseln verweist die signierte Fassung auf das Objekt? (/Contents 12 0 R, /Annots [… 12 0 R …], /Im1 12 0 R)
    function refKeys(key, end) {
      const [n, g] = key.split(' '), ks = new Set();
      for (const re of [new RegExp('/([A-Za-z][\\w.]*)\\s+' + n + '\\s+' + g + '\\s+R(?!\\w)', 'g'), new RegExp('/([A-Za-z][\\w.]*)\\s*\\[[^\\]]{0,20000}?[\\s[]' + n + '\\s+' + g + '\\s+R(?!\\w)', 'g')]) {
        let x; while ((x = re.exec(s)) && x.index < end) ks.add(x[1]);
      }
      return ks;
    }
    return { version, tailKeys, refKeys };
  }
  async function changesAfter(s, idx, sigs, k) {
    const sig = sigs[k], end = sig.end, out = new Map();
    const add = (art, text, warn) => { const x = out.get(text); if (x) x.n++; else out.set(text, { art, text, warn: !!warn, n: 1 }); };
    // strengste Regel der Signaturen bis einschließlich dieser (die Zertifizierung steht vorn und gilt für alle späteren Nachträge)
    const ps = sigs.slice(0, k + 1).flatMap(x => [x.docMdp, x.fieldLock && x.fieldLock.p]).filter(Number.isFinite), P = ps.length ? Math.min(...ps) : null;
    const locks = sigs.slice(0, k + 1).map(x => x.fieldLock).filter(Boolean);
    const locked = name => locks.some(l => l.action === 'All' || (l.action === 'Include' ? l.fields.includes(name) : l.action === 'Exclude' && !l.fields.includes(name)));
    const formOk = P === 2 || P === 3, annotOk = P === 3, sigOkP = P !== 1;
    const keys = await idx.tailKeys(end), cache = new Map();
    const now = async key => { if (!cache.has(key)) cache.set(key, { neu: await idx.version(key, end, false), alt: await idx.version(key, end, true) }); return cache.get(key); };
    const get = async key => { const v = await now(key); return v.neu || v.alt; };
    const ftOf = async (d, depth = 0) => { if (!d) return ''; const f = nm(d.get('FT')); if (f || depth > 5) return f; const par = refsIn(d.get('Parent'))[0]; return par ? ftOf((await get(par))?.d, depth + 1) : ''; };
    const fieldName = async (d, depth = 0) => { if (!d) return ''; const t = txt(d.get('T')); if (t || depth > 5) return t; const par = refsIn(d.get('Parent'))[0]; return par ? fieldName((await get(par))?.d, depth + 1) : ''; };
    const isSig = d => !!d && (d.has('ByteRange') || /^\/(Sig|DocTimeStamp)$/.test(d.get('Type') || ''));
    const annotsDiff = async (oldRefs, newRefs) => {
      for (const r of oldRefs) if (!newRefs.includes(r)) add('annot', 'Anmerkung oder Formularfeld von einer Seite entfernt', !annotOk);
      for (const r of newRefs) if (!oldRefs.includes(r)) { const v = await now(r); if (v.alt && v.alt.d) add('annot', 'Vorhandene Anmerkung zusätzlich auf eine Seite gesetzt', !annotOk); }   // neue Objekte werden selbst eingeordnet
    };
    if (keys.length > 2000) add('other', 'Sehr umfangreicher Nachtrag – nur teilweise aufgeschlüsselt', true);
    for (const key of keys.slice(0, 2000)) {
      const { neu: o, alt: old } = await now(key), n = key.split(' ')[0];
      if (!o) continue;
      if (!o.d) {   // Feld oder einzelner Wert
        if (!old || old.raw === o.raw) continue;
        const ks = idx.refKeys(key, end);
        if (ks.has('Contents')) add('content', `Seiteninhalt ersetzt (Liste der Inhaltsströme, Objekt ${n})`, true);
        else if (ks.has('Annots')) await annotsDiff(refsIn(old.raw), refsIn(o.raw));
        else if (ks.has('Kids')) { const first = refsIn(old.raw)[0] || refsIn(o.raw)[0], t = first && nm((await get(first))?.d?.get('Type') || ''); if (t === 'Page' || t === 'Pages') add('page', 'Seiten hinzugefügt, entfernt oder umsortiert', true); }
        else if (!['Fields', 'K', 'Nums', 'ParentTree', 'CO'].some(x => ks.has(x))) add('other', `Objekt ${n} überschrieben`, true);
        continue;
      }
      const d = o.d, t = nm(d.get('Type') || ''), st = nm(d.get('Subtype') || '');
      if (t === 'XRef' || t === 'ObjStm') continue;
      if (isSig(d)) {
        if (old && old.d && norm(old.d.get('ByteRange')) === norm(d.get('ByteRange'))) continue;
        if (t === 'DocTimeStamp' || /ETSI\.RFC3161/.test(d.get('SubFilter') || '')) add('sig', 'Dokumentzeitstempel hinzugefügt', false);
        else add('sig', 'Weitere Signatur hinzugefügt' + (sigOkP ? '' : ' – laut Zertifizierung sind keine Änderungen erlaubt'), !sigOkP);
        continue;
      }
      if (t === 'DSS' || t === 'VRI' || d.has('VRI') || (d.has('Certs') && (d.has('OCSPs') || d.has('CRLs')))) { add('ltv', 'Langzeitprüfdaten (Zertifikate, Sperrauskünfte) ergänzt', false); continue; }
      if (!old) {   // neues Objekt
        const ft = await ftOf(d);
        if (t === 'Page') add('page', 'Neue Seite hinzugefügt', true);
        else if (ft === 'Sig') { if (!d.get('V')) add('sigfield', 'Leeres Signaturfeld hinzugefügt', !sigOkP); }
        else if (ft || d.has('FT')) add('form', `Neues Formularfeld „${await fieldName(d) || '?'}“ hinzugefügt`, true);
        else if (st && st !== 'Widget' && st !== 'Popup' && (t === 'Annot' || d.has('Rect'))) add('annot', `Anmerkung hinzugefügt (${st})` + (annotOk ? ' – laut Zertifizierung erlaubt' : ''), !annotOk);
        continue;   // sonstige neue Objekte (Schriften, Bilder, Darstellungen) wirken erst über ein geändertes Objekt – das wird eingeordnet
      }
      if (!old.d) { add('other', `Objekt ${n} überschrieben`, true); continue; }
      const od = old.d, all = new Set([...od.keys(), ...d.keys()]);
      const diff = [...all].filter(x => norm(od.get(x)) !== norm(d.get(x))), sdiff = (o.stream || '') !== (old.stream || '');
      if (!diff.length && !sdiff) continue;
      const ot = nm(od.get('Type') || '') || t, ost = nm(od.get('Subtype') || '') || st, list = diff.map(x => '/' + x).join(', ');
      if (ot === 'Page') {
        const rest = diff.filter(x => x !== 'Annots' && x !== 'Tabs');
        if (rest.length) add('content', `Seite verändert (Objekt ${n}: ${rest.map(x => '/' + x).join(', ')})`, true);
        if (diff.includes('Annots')) await annotsDiff(refsIn(od.get('Annots')), refsIn(d.get('Annots')));
        continue;
      }
      if (ot === 'Pages') {
        if (diff.some(x => x === 'Kids' || x === 'Count')) add('page', 'Seiten hinzugefügt, entfernt oder umsortiert', true);
        if (diff.some(x => x !== 'Kids' && x !== 'Count')) add('content', `Seitenbaum verändert (${list})`, true);
        continue;
      }
      if (ot === 'Catalog') {
        for (const x of diff) {
          if (x === 'Pages') add('page', 'Seiten hinzugefügt, entfernt oder umsortiert', true);
          else if (x === 'Metadata') add('other', 'Metadaten (XMP) geändert', false);
          else if (!['AcroForm', 'DSS', 'Extensions', 'StructTreeRoot', 'MarkInfo'].includes(x)) add('other', `Dokumentkatalog geändert (/${x})`, true);
        }
        continue;
      }
      const ft = (await ftOf(d)) || (await ftOf(od));
      if (ft || ost === 'Widget') {   // Formularfeld bzw. sein Widget
        const name = await fieldName(d) || await fieldName(od) || '?';
        if (ft === 'Sig') { add('sigfield', `Signaturfeld „${name}“ ${!od.get('V') && d.get('V') ? 'signiert' : 'geändert'}` + (sigOkP ? '' : ' – laut Zertifizierung sind keine Änderungen erlaubt'), !sigOkP); continue; }
        if (diff.every(x => ['V', 'AS', 'AP', 'MK'].includes(x)) && !sdiff) {
          const lk = locked(name);
          add('form', `Formularfeld „${name}“ ausgefüllt bzw. geändert` + (lk ? ' – das Feld ist durch eine Signatur gesperrt' : formOk ? ' – laut Zertifizierung erlaubt' : ''), lk || !formOk);
        } else add('form', `Formularfeld „${name}“ in Lage, Art oder Eigenschaften verändert (${list})`, true);
        continue;
      }
      if (ost && ost !== 'Popup' && (ot === 'Annot' || od.has('Rect')) && o.stream == null) { add('annot', `Anmerkung geändert (${ost})` + (annotOk ? ' – laut Zertifizierung erlaubt' : ''), !annotOk); continue; }
      if (od.has('Fields')) {   // AcroForm
        const rest = diff.filter(x => x !== 'Fields' && x !== 'SigFlags');
        if (rest.length) add('form', `Formulareinstellungen geändert (${rest.map(x => '/' + x).join(', ')})`, true);
        continue;
      }
      if (['StructTreeRoot', 'StructElem', 'OBJR', 'MCR'].includes(ot) || od.has('Nums') || od.has('ParentTreeNextKey')) continue;   // Dokumentstruktur (Barrierefreiheit)
      if (ot === 'Metadata') { add('other', 'Metadaten (XMP) geändert', false); continue; }
      if (o.stream != null || old.stream != null) {
        const ks = idx.refKeys(key, end);
        if (['AP', 'N', 'D'].some(x => ks.has(x)) && !ks.has('Contents')) add('form', 'Darstellung eines Formularfelds oder einer Anmerkung geändert' + (formOk ? ' – laut Zertifizierung erlaubt' : ''), !formOk);
        else add('content', `Seiteninhalt überschrieben (${ost === 'Image' ? 'Bild' : ost === 'Form' ? 'eingebettete Grafik' : ot === 'Font' || /^FontFile/.test([...ks][0] || '') ? 'Schrift' : 'Inhaltsstrom'}, Objekt ${n})`, true);
        continue;
      }
      if (['Font', 'FontDescriptor', 'XObject', 'ExtGState', 'Pattern', 'Shading', 'Encoding', 'CMap'].includes(ot) || od.has('Font') || od.has('XObject') || od.has('ProcSet')) { add('content', `Seiteninhalt: Schriften bzw. Ressourcen ersetzt (Objekt ${n})`, true); continue; }
      add('other', `Objekt ${n}${ot ? ' (' + ot + ')' : ''} überschrieben`, true);
    }
    return [...out.values()].map(x => ({ art: x.art, text: x.text + (x.n > 1 ? ` (${x.n}×)` : ''), warn: x.warn }));
  }
  // Für Tests und die Anzeige: Nachträge nach Signatur k (Liste aus find) aufschlüsseln
  async function changes(bytes, sigs, k) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), s = latin1(u8);
    return changesAfter(s, objIndex(s), sigs, k);
  }

  async function verify(bytes) {
    const forge = root.forge; if (!forge) throw new Error('Signatur-Baustein nicht geladen.');
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const sigs = find(u8), out = [];
    for (const s of sigs) { try { out.push(await verifyOne(forge, u8, s)); } catch (e) { out.push({ ...s, intact: false, valid: false, problems: ['Signatur nicht prüfbar: ' + e.message] }); } }
    // Nachträge aufschlüsseln (app-v388): was wurde nach jeder Signatur geändert? Warnungen zusätzlich als Problem (ohne „angehängt“,
    // damit sie bei früheren Signaturen nicht als „danach weiter signiert“ ausgefiltert werden)
    if (out.some(r => r.wholeFile === false)) {
      const s = latin1(u8), idx = objIndex(s);
      for (let k = 0; k < out.length; k++) {
        const r = out[k]; if (r.wholeFile !== false) { r.changes = []; continue; }
        try { r.changes = await changesAfter(s, idx, sigs, k); } catch (e) { r.changes = [{ art: 'other', text: 'Nachtrag nicht auswertbar', warn: true }]; }
        const w = r.changes.filter(c => c.warn);
        if (w.length) r.problems.push('Nicht von der Signatur gedeckte Änderung: ' + w.map(c => c.text).join('; '));
      }
    } else out.forEach(r => { r.changes = []; });
    // Nur die letzte Signatur darf das ganze Dokument abdecken; frühere decken ihre Fassung ab – „angehängt“ ist dort normal
    out.forEach((r, k) => { if (k < out.length - 1 && !r.wholeFile) { r.laterSigned = true; r.problems = r.problems.filter(p => !/angehängt/.test(p)); } });
    // Langzeitprüfdaten (PAdES B-LT): Document Security Store mit Sperrauskünften bzw. Sperrlisten eingebettet
    if (out.length && scanNames(u8, ['DSS']).has('DSS')) { const t = latin1(u8.subarray(Math.max(0, u8.length - 4000000))); const rev = /\/(OCSPs|CRLs)\s*\[/.test(t); out.forEach(r => { if (!r.docTimestamp && !r.usageRights) r.ltv = rev; }); }
    return out;
  }
  /* PDF-Namen (/ByteRange, /Highlight …) direkt in den Bytes suchen – ohne die ganze Datei in eine Zeichenkette zu wandeln
     (bei 100 MB sonst mehrere hundert MB Speicher). Ein Durchlauf für alle gesuchten Namen; ein Name zählt nur, wenn danach ein
     PDF-Trennzeichen folgt (/Highlight ja, /HighlightX nein). Liefert die Menge der gefundenen Namen ohne Schrägstrich. */
  const DELIM = new Uint8Array(256); for (const c of [0, 9, 10, 12, 13, 32, 40, 41, 60, 62, 91, 93, 123, 125, 47, 37]) DELIM[c] = 1;   // Leerraum und ( ) < > [ ] { } / %
  function scanNames(bytes, names) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), want = names.map(n => [n, Uint8Array.from(n, c => c.charCodeAt(0))]), hit = new Set();
    const first = new Uint8Array(256); for (const [, t] of want) first[t[0]] = 1;
    for (let i = u8.indexOf(47); i >= 0 && hit.size < want.length; i = u8.indexOf(47, i + 1)) {   // indexOf: im Browser gut doppelt so schnell wie eine eigene Schleife
      if (!first[u8[i + 1]]) continue;
      for (const [n, t] of want) {
        if (hit.has(n) || i + t.length + 1 > u8.length) continue;
        let k = 0; while (k < t.length && u8[i + 1 + k] === t[k]) k++;
        if (k === t.length && (i + 1 + k === u8.length || DELIM[u8[i + 1 + k]])) hit.add(n);
      }
    }
    return hit;
  }
  const hasSignature = bytes => scanNames(bytes, ['ByteRange']).has('ByteRange');
  /* Sichtbare Signaturfelder: Seite und Lage (Anteile der Seite, oben links, nach Drehung rot° im Uhrzeigersinn wie in pdf.js) –
     zugeordnet zur Signatur über ihren Bytebereich (range wie in find/verify). Damit führt ein Klick auf den Stempel auf der Seite
     zu genau dieser Signatur. Unsichtbare Felder (0×0) fehlen. rotOf(i) = Drehung der Seite i in der Anzeige. */
  async function fields(PL, bytes, rotOf = () => 0) {
    const doc = await PL.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }), ctx = doc.context, N = PL.PDFName.of, out = [];
    const num = o => o?.asNumber?.() ?? NaN;
    doc.getPages().forEach((pg, i) => {
      const ann = pg.node.lookup(N('Annots')); if (!(ann instanceof PL.PDFArray)) return;
      const box = pg.getCropBox(), rot = ((rotOf(i) % 360) + 360) % 360;
      for (const ref of ann.asArray()) {
        const a = ref instanceof PL.PDFRef ? ctx.lookup(ref) : ref; if (!(a instanceof PL.PDFDict)) continue;
        let ft = a.get(N('FT')), par = a.lookup(PL.PDFName.of('Parent')), v = a.lookup(N('V'));
        if (!ft && par instanceof PL.PDFDict) { ft = par.get(N('FT')); v = v || par.lookup(N('V')); }
        if (String(ft) !== '/Sig' || !(v instanceof PL.PDFDict)) continue;
        const br = v.lookup(N('ByteRange')), R = a.lookup(N('Rect'));
        if (!(br instanceof PL.PDFArray) || !(R instanceof PL.PDFArray)) continue;
        const r = R.asArray().map(num); if (r.length < 4 || r.some(n => !Number.isFinite(n))) continue;
        const x0 = Math.min(r[0], r[2]), x1 = Math.max(r[0], r[2]), y0 = Math.min(r[1], r[3]), y1 = Math.max(r[1], r[3]);
        if (x1 - x0 < 1 || y1 - y0 < 1) continue;
        // ungedreht: u nach rechts, v von oben
        const f = { x: (x0 - box.x) / box.width, y: (box.y + box.height - y1) / box.height, w: (x1 - x0) / box.width, h: (y1 - y0) / box.height };
        out.push({ page: i, ...drehen(f, rot), range: br.asArray().map(num) });
      }
    });
    return out;
  }
  // Lage {x,y,w,h} (Anteile, oben links) einer ungedrehten Seite in die Anzeige mit Drehung rot° im Uhrzeigersinn (wie pdf.js) umrechnen –
  // die Anzeige ruft das bei jedem Zeichnen mit der aktuellen Drehung auf (Seite nach der Prüfung gedreht: Flächen sitzen trotzdem richtig)
  function drehen({ x, y, w, h }, rot = 0) {
    rot = ((rot % 360) + 360) % 360;
    if (rot === 90) return { x: 1 - y - h, y: x, w: h, h: w };
    if (rot === 180) return { x: 1 - x - w, y: 1 - y - h, w, h };
    if (rot === 270) return { x: y, y: 1 - x - w, w: h, h: w };
    return { x, y, w, h };
  }
  const sameRange = (a, b) => !!a && !!b && a.length === 4 && a.every((n, k) => n === b[k]);

  const api = { verify, trust, level, qcStatements, find, hasSignature, scanNames, fields, sameRange, drehen, changes };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PdfVerify = api;
})(typeof self !== 'undefined' ? self : globalThis);
