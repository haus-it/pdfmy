// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Unterschriftsanfrage per E-Mail – ohne Server. Die Anfrage reist in der PDF mit (eingebettete Datei „pdfmy-unterschriften.json“):
   Unterzeichner in Reihenfolge, ihre Unterschriftsfelder (Seite und Lage, relativ 0..1), Status und ein Protokoll.
   Je Unterschrift wird die SHA-256-Prüfsumme der empfangenen Datei festgehalten – so ist nachvollziehbar, auf welcher Fassung unterschrieben wurde.
   Rechtlich ist eine gezeichnete Unterschrift eine einfache elektronische Signatur (eIDAS Art. 3 Nr. 10); für mehr: digital signieren. */
(function (root) {
  const KEY = 'PDFMyUnterschriften', FILE = 'pdfmy-unterschriften.json', DONE = 'unterschrieben', DECLINED = 'abgelehnt';
  // Feldarten: Unterschrift, Kürzel (Paraphe), Datum und Name (setzt PDFMy beim Unterschreiben ein), Text (Person trägt ein), Ankreuzfeld
  const TYPES = { sign: 'Unterschrift', initials: 'Kürzel', date: 'Datum', name: 'Name', text: 'Text', check: 'Ankreuzfeld' };
  // Größe eines neuen Feldes (Anteil von Seitenbreite bzw. -höhe)
  const SIZE = { sign: [0.3, 0.06], initials: [0.1, 0.05], date: [0.16, 0.025], name: [0.26, 0.025], text: [0.32, 0.025], check: [0.025, 0.018] };
  const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const clean = s => String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 200);
  const isMail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
  // Sprache der unterschreibenden Person (P2, app-v379): Sprachcode wie in der App (de, en-GB, ar …); leer = Sprache des Absenders
  const langOk = c => typeof c === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(c);
  // Unterschriftsbild in der Anfrage (nur bei gleichzeitigen Stufen, zum Zusammenführen): PNG als data-URL, höchstens 300 KB
  const isImg = s => typeof s === 'string' && s.length <= 300000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s);

  const utcDay = t => Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !isNaN(new Date(d + 'T00:00:00Z'));
  const day = d => isDay(d) ? d.split('-').reverse().join('.') : '';
  // „Zur Kenntnis“: Adressen, die nicht unterschreiben, aber das Ergebnis in Kopie bekommen (Komma, Semikolon oder Leerzeichen getrennt)
  const ccList = v => [...new Set((Array.isArray(v) ? v : String(v || '').split(/[\s,;]+/)).map(x => clean(x).toLowerCase()).filter(Boolean))].slice(0, 20);
  /* Zahlung anfordern (GiroCode auf der Abschlussseite): Empfänger, IBAN, Betrag in Euro (oder null = Banking-App fragt), Verwendungszweck.
     Die genaue Prüfung (IBAN-Prüfziffer, Länge) macht QrStempel.epc beim Anlegen im Dialog; hier nur säubern. */
  const cleanPay = p => {
    if (!p || !p.iban) return null;
    const amount = typeof p.amount === 'number' && p.amount >= 0.01 && p.amount <= 999999999.99 ? Math.round(p.amount * 100) / 100 : null;
    return { name: clean(p.name).slice(0, 70), iban: String(p.iban).replace(/\s+/g, '').toUpperCase().slice(0, 34), amount, purpose: clean(p.purpose).slice(0, 140) };
  };
  /* expires: Ablaufdatum (danach weist PDFMy beim Öffnen darauf hin – nur ein Hinweis, ohne Server lässt sich das nicht erzwingen);
     lock: die PDF reist mit Zugangscode (AES-256), den der Absender auf einem zweiten Weg mitteilt – der Code selbst steht nie in der Anfrage */
  /* attach: Text „Bitte beifügen“ (z. B. „Kopie des Personalausweises“) – die unterschreibende Person kann Dateien als Anlage
     in die PDF legen (Name, Größe und SHA-256 stehen in der Anfrage und im Prüfprotokoll) */
  const cleanAtt = a => (Array.isArray(a) ? a : []).filter(x => x && x.name && /^[0-9a-f]{64}$/.test(x.sha)).slice(0, 10)
    .map(x => ({ name: clean(x.name).replace(/[\/:*?"<>|]+/g, '_').slice(0, 120), sha: x.sha, size: Number.isFinite(+x.size) && +x.size >= 0 ? Math.round(+x.size) : 0, at: isNaN(new Date(x.at)) ? '' : x.at }));
  /* Stufen (app-v247): par = „gleichzeitig mit der vorherigen Person“. Gespeichert wird je Person die Stufe g (0, 1, 2 …) –
     nur wenn mindestens zwei Personen gleichzeitig unterschreiben; sonst bleibt die Anfrage Byte für Byte wie bisher. */
  function withStages(list) {
    if (!list.some((s, i) => i > 0 && s.par)) return list.map(({ par, ...s }) => s);
    let g = -1; return list.map(({ par, ...s }, i) => ({ ...s, g: i > 0 && par ? g : ++g }));
  }
  function create({ title, requester = {}, signers = [], message = '', id, due = '', cc = '', expires = '', lock = false, pay = null, attach = '' } = {}) {
    const list = withStages(signers.map(s => ({ name: clean(s.name), email: clean(s.email).toLowerCase(), par: !!s.par, ...(langOk(s.lang) ? { lang: s.lang } : {}) })).filter(s => s.name || s.email));
    const kn = ccList(cc), py = cleanPay(pay);
    return {
      v: 1, id: id || Date.now().toString(36) + Math.random().toString(36).slice(2, 8), title: clean(title) || 'Dokument', created: now(),
      requester: { name: clean(requester.name), email: clean(requester.email).toLowerCase() }, message: String(message || '').slice(0, 2000), ...(isDay(due) ? { due } : {}), ...(kn.length ? { cc: kn } : {}),
      ...(isDay(expires) ? { expires } : {}), ...(lock ? { lock: true } : {}), ...(py ? { pay: py } : {}), ...(clean(attach) ? { attach: clean(attach) } : {}),
      signers: list.map(s => ({ ...s, status: 'offen', signedAt: '', hash: '' })), fields: [],
      log: [{ at: now(), what: 'angefragt', by: clean(requester.name) || clean(requester.email) }],
    };
  }
  // Fehler beim Anlegen (für den Dialog): leere Liste, fehlende Namen/E-Mails, eigene Adresse
  // here: alle unterschreiben vor Ort auf diesem Gerät (app-v407) – E-Mail-Adressen sind dann freiwillig, ungültige werden trotzdem gemeldet
  function problems(r, today = new Date(), { here = false } = {}) {
    const p = [], mailOk = e => here ? !e || isMail(e) : isMail(e);
    if (!r.signers.length) p.push('Mindestens eine Person eintragen, die unterschreiben soll.');
    r.signers.forEach((s, i) => { if (!s.name) p.push(`Name von Person ${i + 1} fehlt.`); if (!mailOk(s.email)) p.push(`E-Mail-Adresse von ${s.name || 'Person ' + (i + 1)} fehlt oder ist ungültig.`); });
    if (!mailOk(r.requester.email)) p.push('Ihre eigene E-Mail-Adresse fehlt – dorthin kommt das unterschriebene Dokument zurück.');
    const bad = (r.cc || []).filter(x => !isMail(x)); if (bad.length) p.push(`Ungültige Adresse bei „Zur Kenntnis“: ${bad.join(', ')}.`);
    if (r.expires && Date.parse(r.expires + 'T00:00:00Z') < utcDay(today)) p.push('Das Ablaufdatum liegt in der Vergangenheit.');
    if (r.expires && r.due && r.expires < r.due) p.push('Das Ablaufdatum liegt vor der Frist – bitte ein späteres Datum wählen.');
    if (r.pay && !r.pay.name) p.push('Bei „Zahlung anfordern“ fehlt der Empfänger.');
    return p;
  }
  // Personen ohne eigenes Unterschriftsfeld (app-v407): Kürzel, Datum, Name, Text oder Haken ersetzen die Unterschrift nicht
  function noSign(r) { return r.signers.map((s, i) => i).filter(i => !r.fields.some(f => f.s === i && (!('pg' in f) || f.pg) && (f.t || 'sign') === 'sign')); }
  function parse(json) {
    try {
      const r = typeof json === 'string' ? JSON.parse(json) : json;
      if (!r || r.v !== 1 || !Array.isArray(r.signers) || !Array.isArray(r.fields) || !r.id) return null;
      r.log = Array.isArray(r.log) ? r.log : []; if (r.due && !isDay(r.due)) delete r.due; if (r.expires && !isDay(r.expires)) delete r.expires;
      if (r.lock !== true) delete r.lock; if (r.withdrawn && isNaN(new Date(r.withdrawn))) delete r.withdrawn;
      if (r.pay) { r.pay = cleanPay(r.pay); if (!r.pay) delete r.pay; }
      if (r.cc) { r.cc = ccList(r.cc).filter(isMail); if (!r.cc.length) delete r.cc; }
      if (r.attach != null) { r.attach = clean(r.attach); if (!r.attach) delete r.attach; }
      r.signers = r.signers.map(x => { if (!x || typeof x !== 'object') return x; const y = { ...x }; if (y.att != null) { y.att = cleanAtt(y.att); if (!y.att.length) delete y.att; } if (y.ret != null && !/^[0-9a-f]{64}$/.test(y.ret)) delete y.ret; if (y.lang != null && !langOk(y.lang)) delete y.lang; return y; });
      // Stufen: ganze Zahlen ab 0, nicht fallend, lückenlos – sonst (beschädigt, von Hand geändert) wieder nacheinander
      const gs = r.signers.map(s => s?.g);
      if (gs.some(g => g != null) && !(Number.isInteger(gs[0]) && gs[0] === 0 && gs.every((g, i) => Number.isInteger(g) && (i === 0 || g === gs[i - 1] || g === gs[i - 1] + 1)))) r.signers = r.signers.map(s => { if (!s || typeof s !== 'object') return s; const { g, ...y } = s; return y; });
      r.fields = r.fields.filter(f => Number.isInteger(f.s) && f.s >= 0 && f.s < r.signers.length && Number.isInteger(f.page) && [f.x, f.y, f.w, f.h].every(v => typeof v === 'number' && v >= 0 && v <= 1))
        .map(f => { const { img, opts, ...o } = f; const op = f.t === 'text' ? cleanOpts(opts) : []; return { ...o, ...(op.length ? { opts: op } : {}), t: TYPES[f.t] ? f.t : 'sign', label: clean(f.label).slice(0, 80), v: f.v == null ? '' : String(f.v).slice(0, 500), ...(isImg(img) && f.t !== 'date' && f.t !== 'name' && f.t !== 'text' && f.t !== 'check' ? { img } : {}) }; });
      return r;
    } catch { return null; }
  }
  // Für die PDF: nur die gespeicherten Angaben, ohne Verweise auf Seiten im Speicher
  function serialize(r, pageIndex = f => f.page) {
    const out = { ...r, fields: r.fields.map(f => ({ s: f.s, t: f.t || 'sign', ...(f.label ? { label: f.label } : {}), ...(f.opts?.length ? { opts: f.opts.slice() } : {}), ...(f.v ? { v: String(f.v) } : {}), ...(isImg(f.img) ? { img: f.img } : {}), page: pageIndex(f), x: +f.x.toFixed(4), y: +f.y.toFixed(4), w: +f.w.toFixed(4), h: +f.h.toFixed(4) })).filter(f => f.page >= 0) };
    return JSON.stringify(out);
  }
  // Abgelehnt? Dann ist die Anfrage beendet (Index der Person, sonst -1)
  const declined = r => r.signers.findIndex(s => s.status === DECLINED);
  // Wer ist dran? Erste Person in der Reihenfolge, die noch nicht unterschrieben hat (-1: alle fertig oder abgelehnt)
  const next = r => declined(r) >= 0 || r.withdrawn ? -1 : r.signers.findIndex(s => s.status !== DONE);
  /* Stufen: Personen derselben Stufe unterschreiben gleichzeitig, die nächste Stufe ist erst dran, wenn alle unterschrieben haben.
     Ohne g ist jede Person ihre eigene Stufe (nacheinander). next() bleibt „die erste offene Person“ – sie steht in der aktuellen Stufe. */
  const stageOf = (r, i) => Number.isInteger(r.signers[i]?.g) ? r.signers[i].g : i;
  const members = (r, g) => r.signers.map((s, i) => i).filter(i => stageOf(r, i) === g);
  const together = (r, i) => i >= 0 && i < r.signers.length && members(r, stageOf(r, i)).length > 1;
  const parallel = r => r.signers.some((s, i) => together(r, i));
  // Alle offenen Personen der aktuellen Stufe ([] = fertig, abgelehnt oder zurückgezogen)
  function open(r) { const i = next(r); return i < 0 ? [] : members(r, stageOf(r, i)).filter(j => r.signers[j].status !== DONE); }
  // Stufennummer zum Anzeigen (1, 2 …) und Zahl der Stufen
  const stages = r => [...new Set(r.signers.map((s, i) => stageOf(r, i)))];
  const stageNo = (r, i) => stages(r).indexOf(stageOf(r, i)) + 1;
  // Wer unterschreibt nach der Stufe von i? (Index der ersten Person der nächsten Stufe, -1: niemand)
  const afterStage = (r, i) => { const m = members(r, stageOf(r, i)); const k = m[m.length - 1] + 1; return k < r.signers.length ? k : -1; };
  // Gleichzeitig unterschrieben, aber noch nicht alle der Stufe in dieser Fassung → zurück an den Absender zum Zusammenführen
  const backToSender = (r, i) => together(r, i) && open(r).some(j => stageOf(r, j) === stageOf(r, i));
  // Alle offenen Personen der Stufe als „gesendet“ vermerken (nacheinander: genau die nächste Person, wie bisher)
  const markSentOpen = (r, at = now()) => open(r).reduce((x, j) => markSent(x, j, at), r);
  // Abgelaufen? (Ablaufdatum vorbei, Anfrage noch offen)
  const expired = (r, today = new Date()) => isDay(r.expires) && utcDay(today) > Date.parse(r.expires + 'T00:00:00Z') && next(r) >= 0;
  const doneCount = r => r.signers.filter(s => s.status === DONE).length;
  const complete = r => r.signers.length > 0 && doneCount(r) === r.signers.length;
  // ext: in einem anderen PDF-Programm unterschrieben; here: vor Ort auf dem Gerät des Absenders
  function markSigned(r, i, { hash = '', at = now(), ext = false, here = false } = {}) {
    const signers = r.signers.map((s, j) => j === i ? { ...s, status: DONE, signedAt: at, hash, ...(ext ? { ext: true } : {}), ...(here ? { here: true } : {}) } : s);
    const out = { ...r, signers, log: [...r.log, { at, what: ext ? DONE + ' (anderes PDF-Programm)' : here ? DONE + ' (vor Ort)' : DONE, by: r.signers[i].name || r.signers[i].email, hash }] };
    if (complete(out)) out.log.push({ at, what: 'abgeschlossen', by: '' });
    return out;
  }
  function decline(r, i, { reason = '', at = now() } = {}) {
    const why = String(reason || '').replace(/\s+/g, ' ').trim().slice(0, 500);
    const signers = r.signers.map((s, j) => j === i ? { ...s, status: DECLINED, signedAt: at, reason: why } : s);
    return { ...r, signers, log: [...r.log, { at, what: DECLINED, by: r.signers[i].name || r.signers[i].email, reason: why }] };
  }
  /* Weitergeben an eine Vertretung (z. B. Urlaub, falsche Ansprechperson): Die Person wird in der Reihenfolge ersetzt, ihre Felder
     gehen auf die Vertretung über; im Protokoll steht, wer an wen weitergegeben hat. Wirft einen verständlichen Fehler. */
  function delegate(r, i, { name = '', email = '', reason = '', at = now() } = {}) {
    const s = r.signers[i];
    if (!s || s.status === DONE || s.status === DECLINED) throw new Error('Diese Person kann die Anfrage nicht mehr weitergeben.');
    const nn = clean(name), ne = clean(email).toLowerCase(), why = clean(reason);
    if (!nn || !isMail(ne)) throw new Error('Bitte Name und gültige E-Mail-Adresse der Vertretung angeben.');
    if (ne === s.email || r.signers.some((x, j) => j !== i && x.email === ne)) throw new Error('Diese Person steht schon in der Reihenfolge.');
    const signers = r.signers.map((x, j) => j === i ? { name: nn, email: ne, status: 'offen', signedAt: '', hash: '', ...(Number.isInteger(s.g) ? { g: s.g } : {}), from: { name: s.name, email: s.email }, ...(why ? { why } : {}) } : x);
    return { ...r, signers, log: [...r.log, { at, what: 'weitergegeben', by: s.name || s.email, to: nn, ...(why ? { reason: why } : {}) }] };
  }
  /* Anlage der unterschreibenden Person (Nachweis, Vollmacht, Ausweiskopie …): Name, Größe, SHA-256; die Datei selbst legt
     PDFMy als Anlage in die PDF. Gleicher Prüfwert ein zweites Mal = nichts tun. Höchstens 10 Anlagen je Person. */
  function addAttachment(r, i, { name = '', sha = '', size = 0, at = now() } = {}) {
    const s = r.signers[i];
    if (!s || s.status === DONE || s.status === DECLINED) throw new Error('Diese Person kann keine Anlage mehr beifügen.');
    const [a] = cleanAtt([{ name, sha, size, at }]); if (!a) throw new Error('Die Anlage ist ungültig.');
    const have = s.att || []; if (have.some(x => x.sha === a.sha)) return r;
    if (have.length >= 10) throw new Error('Höchstens 10 Anlagen je Person.');
    return { ...r, signers: r.signers.map((x, j) => j === i ? { ...x, att: [...have, a] } : x), log: [...r.log, { at, what: 'Anlage beigefügt', by: s.name || s.email, to: a.name }] };
  }
  function removeAttachment(r, i, sha) {
    const s = r.signers[i]; if (!s?.att || s.status === DONE) return r;
    const att = s.att.filter(x => x.sha !== sha); if (att.length === s.att.length) return r;
    const signers = r.signers.map((x, j) => { if (j !== i) return x; const y = { ...x, att }; if (!att.length) delete y.att; return y; });
    return { ...r, signers, log: r.log.filter(l => !(l.what === 'Anlage beigefügt' && l.by === (s.name || s.email) && l.to === s.att.find(x => x.sha === sha)?.name)) };
  }
  // Zurückziehen (Absender): Die Anfrage ist beendet; öffnet der Absender später eine zurückkommende Fassung, zeigt PDFMy das an.
  function withdraw(r, { reason = '', at = now() } = {}) {
    const why = clean(reason);
    return { ...r, withdrawn: at, log: [...r.log, { at, what: 'zurückgezogen', by: r.requester.name || r.requester.email, ...(why ? { reason: why } : {}) }] };
  }
  /* Zustellstand je Person – wie bei einem Messenger, aber ohne Server und deshalb ehrlich benannt:
     gesendet  = PDFMy hat die E-Mail mit der PDF an diese Person vorbereitet (sentAt),
     empfangen = die Person hat die PDF in PDFMy geöffnet (openedAt),
     gelesen   = sie hat dabei jede Seite angesehen (readAt).
     Die Zeitpunkte stehen in der PDF und reisen mit; der Absender sieht sie, sobald eine neuere Fassung zurückkommt. */
  const setS = (r, i, patch, what) => {
    const s = r.signers[i]; if (!s) return r;
    return { ...r, signers: r.signers.map((x, j) => j === i ? { ...x, ...patch } : x), log: [...r.log, { at: Object.values(patch)[0], what, by: s.name || s.email }] };
  };
  const markSent = (r, i, at = now()) => r.signers[i] ? setS(r, i, { sentAt: at }, 'gesendet') : r;
  // Vor Ort: Der Absender reicht sein Gerät weiter (Tablet, Laptop) – zählt als gesendet und empfangen
  const markHere = (r, i, at = now()) => r.signers[i] ? setS(r, i, { sentAt: at, openedAt: at }, 'vor Ort übergeben') : r;
  const markOpened = (r, i, at = now()) => r.signers[i] && !r.signers[i].openedAt && r.signers[i].status !== DONE ? setS(r, i, { openedAt: at }, 'empfangen') : r;
  function markRead(r, i, at = now()) {
    const s = r.signers[i]; if (!s || s.readAt || s.status === DONE) return r;
    return setS(markOpened(r, i, at), i, { readAt: at }, 'gelesen');
  }
  // Letzter erreichter Schritt einer Person: { key, label, at } – key: offen | gesendet | empfangen | gelesen | unterschrieben | abgelehnt
  const STAGE = { offen: 'Offen', gesendet: '✓ Gesendet', empfangen: '✓✓ Empfangen', gelesen: '✓✓ Gelesen', [DONE]: '✍ Unterschrieben', [DECLINED]: '✕ Abgelehnt' };
  function stage(s) {
    const key = s.status === DONE || s.status === DECLINED ? s.status : s.readAt ? 'gelesen' : s.openedAt ? 'empfangen' : s.sentAt ? 'gesendet' : 'offen';
    return { key, label: STAGE[key], at: { [DONE]: s.signedAt, [DECLINED]: s.signedAt, gelesen: s.readAt, empfangen: s.openedAt, gesendet: s.sentAt }[key] || '' };
  }
  // Alle Schritte einer Person mit Zeitpunkt (für Übersicht und Prüfprotokoll)
  const steps = s => [['gesendet', s.sentAt], ['empfangen', s.openedAt], ['gelesen', s.readAt], [s.status === DECLINED ? DECLINED : DONE, s.status === DONE || s.status === DECLINED ? s.signedAt : '']]
    .filter(([, at]) => at).map(([key, at]) => ({ key, label: STAGE[key], at }));
  // Wer ist dran, seit wann wartet die Anfrage auf ihn, und wie steht die Frist? (Tage, ganzzahlig; due < 0: überfällig)
  function waiting(r, today = new Date()) {
    const o = open(r), i = o[0]; if (!o.length) return null;
    // Gleichzeitige Stufe: alle offenen Personen; seit dem frühesten Versand, Stand der am wenigsten weit gekommenen Person
    const ss = o.map(j => r.signers[j]), f = members(r, stageOf(r, i))[0], ord = ['offen', 'gesendet', 'empfangen', 'gelesen'];
    const s = ss.slice().sort((a, b) => ord.indexOf(stage(a).key) - ord.indexOf(stage(b).key))[0];
    const since = ss.map(x => x.sentAt).filter(Boolean).sort()[0] || (f > 0 ? r.signers[f - 1].signedAt : '') || r.created;
    const t0 = utcDay(today), d0 = iso => { const d = new Date(iso); return isNaN(d) ? 0 : Math.max(0, Math.round((t0 - utcDay(d)) / 86400000)); };
    const nx = afterStage(r, i), aft = nx < 0 ? [] : members(r, stageOf(r, nx)).map(j => r.signers[j].name || r.signers[j].email);
    return { i, open: o, name: ss.map(x => x.name || x.email).join(', '), email: ss.map(x => x.email).join(', '), stage: stage(s), since, days: d0(since), after: aft.join(', '),
      ...(isDay(r.due) ? { due: r.due, dueDays: Math.round((new Date(r.due + 'T00:00:00Z') - t0) / 86400000) } : {}),
      ...(isDay(r.expires) ? { expires: r.expires, expDays: Math.round((new Date(r.expires + 'T00:00:00Z') - t0) / 86400000) } : {}) };
  }
  /* Nächster sinnvoller Schritt für den Absender (aus waiting()): { text, urgent } oder null, wenn nichts zu tun ist.
     Der Mehrwert gegenüber bloßen Häkchen: PDFMy sagt, wo es hängt und was hilft. */
  function advice(w) {
    if (!w) return null;
    if (w.expDays < 0) return { urgent: true, text: 'Die Anfrage ist abgelaufen – neu senden oder im Posteingangsbuch zurückziehen.' };
    if (w.dueDays < 0) return { urgent: true, text: `Die Frist ist überschritten – ${w.name} erinnern oder eine neue Frist vereinbaren.` };
    if (w.dueDays <= 1) return { urgent: true, text: `Die Frist läuft ab – jetzt an ${w.name} erinnern.` };
    if (w.stage.key === 'gelesen' && w.days >= 2) return { urgent: true, text: `${w.name} hat das Dokument gelesen, aber noch nicht unterschrieben – vielleicht gibt es Fragen. Kurz anrufen oder nachfragen.` };
    if (w.stage.key === 'empfangen' && w.days >= 2) return { urgent: false, text: `${w.name} hat das Dokument geöffnet, aber noch nicht ganz angesehen.` };
    if (w.stage.key === 'gesendet' && w.days >= 3) return { urgent: true, text: `Seit ${w.days} Tagen keine Reaktion von ${w.name} – erinnern; vielleicht liegt die E-Mail im Spam-Ordner.` };
    return null;
  }
  // Drängt es? (für das Posteingangsbuch, das nur Kurzangaben speichert: seit = ISO-Zeitpunkt, due = JJJJ-MM-TT)
  function urgent(since, due, today = new Date()) {
    const t0 = utcDay(today), d = new Date(since || '');
    return (!isNaN(d) && t0 - utcDay(d) >= 3 * 86400000) || (isDay(due) && new Date(due + 'T00:00:00Z') - t0 <= 86400000);
  }
  // Felder einer Person, die vor dem Unterschreiben noch ausgefüllt werden müssen (Textfelder ohne Eintrag)
  const missing = (r, i) => r.fields.filter(f => f.s === i && f.t === 'text' && !String(f.v || '').trim());
  /* Formatprüfung und Auswahl für Textfelder (P5, app-v380). Das Format ergibt sich aus der Beschriftung (IBAN, E-Mail, PLZ, Datum,
     Betrag/Anzahl) – keine zusätzliche Frage beim Setzen; opts: feste Auswahl (z. B. „Ja; Nein“), dann nur diese Werte. */
  // Beschriftungen auch in anderen Sprachen der Oberfläche (Absender setzt Felder z. B. auf Englisch, Französisch, Türkisch, Ukrainisch)
  const FMT = [['iban', /iban/i], ['email', /e-?mail|courriel|correo|posta elettronica|e-posta|почт/i],
    ['plz', /\bplz\b|postleitzahl|post ?code|\bzip\b|code postal|c[oó]digo postal|\bcap\b|posta kodu|kod pocztowy|індекс|индекс/i],
    ['datum', /datum|geburtstag|geboren|\bdate\b|date de naissance|fecha|\bdata\b|tarih|дата|birth/i],
    ['zahl', /betrag|anzahl|summe|euro|€|amount|montant|importe|importo|tutar|kwota|сума|сумма/i]];
  const fmtOf = f => f && f.t === 'text' && !f.opts?.length ? (FMT.find(([, re]) => re.test(f.label || '')) || [''])[0] : '';
  const ibanOk = v => { const s = String(v).replace(/\s+/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    const n = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, c => c.charCodeAt(0) - 55); let m = 0; for (const d of n) m = (m * 10 + +d) % 97; return m === 1; };
  const CHECK = { iban: ibanOk, email: isMail, plz: v => /^\d{4,5}$/.test(String(v).trim()), datum: v => /^\d{1,2}[./-]\d{1,2}[./-](\d{2}|\d{4})$/.test(String(v).trim()) || isDay(String(v).trim()), zahl: v => /^-?\d{1,3}([.\s]?\d{3})*(,\d+)?$|^-?\d+([.,]\d+)?$/.test(String(v).trim().replace(/\s*(€|EUR)$/i, '')) };
  const FMT_HINT = { iban: 'eine gültige IBAN', email: 'eine gültige E-Mail-Adresse', plz: 'eine Postleitzahl (4 oder 5 Ziffern)', datum: 'ein Datum (TT.MM.JJJJ)', zahl: 'eine Zahl' };
  const cleanOpts = o => (Array.isArray(o) ? o : String(o || '').split(/\s*;\s*/)).map(x => clean(x).slice(0, 60)).filter(Boolean).slice(0, 20);
  // Felder der Person i mit Wert, der nicht zum Format bzw. zur Auswahl passt (leere Felder meldet missing)
  const invalid = (r, i) => r.fields.filter(f => {
    if (f.s !== i || f.t !== 'text') return false; const v = String(f.v || '').trim(); if (!v) return false;
    if (f.opts?.length) return !f.opts.includes(v);
    const k = fmtOf(f); return !!k && !CHECK[k](v);
  });
  const fmtHint = f => f.opts?.length ? 'einen Wert aus der Auswahl' : FMT_HINT[fmtOf(f)] || '';
  const fmt = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  // Kurzfassung fürs Posteingangsbuch (Excel-Spalte „Unterschriften“)
  function summaryText(r) {
    return `${doneCount(r)}/${r.signers.length}: ` + r.signers.map(s => s.status === DONE ? `${s.name} ✓ ${fmt(s.signedAt)}` : s.status === DECLINED ? `${s.name} abgelehnt ${fmt(s.signedAt)}${s.reason ? ` („${s.reason}“)` : ''}` : (st => st.key === 'offen' ? `${s.name} offen` : `${s.name} ${st.key} ${fmt(st.at)}`)(stage(s))).join('; ');
  }
  /* Texte der E-Mails in der Sprache der Oberfläche: tr übersetzt einen deutschen Satz mit Platzhaltern {0}, {1} … (in PDFMy: I18N.t);
     die Werte (Namen, Titel, Daten) werden erst danach eingesetzt und nie übersetzt. Ohne tr bleibt alles Deutsch. */
  const say = (tr, key, ...v) => String(tr(key)).replace(/\{(\d+)\}/g, (all, n) => v[n] != null ? v[n] : all);
  const para = (...p) => p.filter(x => x != null && x !== '').join('\n\n');
  const hello = (tr, name) => name ? say(tr, 'Guten Tag {0},', name) : say(tr, 'Guten Tag,');
  const bye = (tr, sig) => say(tr, 'Viele Grüße') + (sig ? '\n' + sig : '');
  /* In welcher Sprache geht die nächste E-Mail hinaus (P2)? Nur Anfragen an unterschreibende Personen – nicht zurück an den Absender,
     nicht Abschluss oder Ablehnung: haben alle Empfänger dieselbe Sprache gewählt, diese, sonst '' (Sprache des Absenders). */
  function mailLang(r, { back = -1, who = null } = {}) {
    if (back >= 0 || r.withdrawn || declined(r) >= 0 || next(r) < 0) return '';
    const o = (who || open(r)).filter(j => r.signers[j] && r.signers[j].status !== DONE);
    const l = [...new Set((o.length ? o : [next(r)]).map(j => r.signers[j]?.lang || ''))];
    return l.length === 1 ? l[0] : '';
  }
  // E-Mail an die nächste Person bzw. – wenn alle unterschrieben haben – zurück an den Absender
  /* back: Index der Person, die gleichzeitig mit anderen unterschrieben hat – die Fassung geht zurück an den Absender, der zusammenführt.
     who: an wen (Indizes; Voreinstellung: alle offenen Personen der aktuellen Stufe – nacheinander also genau die nächste Person). */
  function mail(r, { from = '', tr = s => s, back = -1, who = null } = {}) {
    if (back >= 0 && r.signers[back]) return backMail(r, back, { tr });
    const o = (who || open(r)).filter(j => r.signers[j] && r.signers[j].status !== DONE);
    const i = o.length ? o[0] : next(r), n = r.signers.length, sig = from || r.requester.name, di = declined(r), req = r.requester.name || r.requester.email;
    if (di >= 0) {
      const d = r.signers[di], done = r.signers.filter(s => s.status === DONE).map(s => s.name).join(', ');
      return { to: r.requester.email, cc: [...r.signers.filter(s => s.status === DONE).map(s => s.email), ...(r.cc || [])].filter(Boolean).join(', '), subject: say(tr, 'Abgelehnt: {0}', r.title),
        body: para(hello(tr), say(tr, '{0} hat „{1}“ nicht unterschrieben.', d.name || d.email, r.title), d.reason ? say(tr, 'Begründung: {0}', d.reason) : say(tr, 'Ohne Begründung.'),
          say(tr, 'Die Anfrage ist damit beendet. Bereits unterschrieben: {0}.', done || say(tr, 'niemand')), bye(tr, sig)) };
    }
    if (i < 0) {
      return { to: r.requester.email, cc: [...r.signers.map(s => s.email), ...(r.cc || [])].filter(Boolean).join(', '), subject: say(tr, 'Unterschrieben: {0}', r.title),
        body: para(hello(tr), say(tr, 'Alle {0} Personen haben „{1}“ unterschrieben:', n, r.title), r.signers.map(s => `• ${s.name} – ${fmt(s.signedAt)}`).join('\n'),
          say(tr, 'Das unterschriebene Dokument ist angehängt. In PDFMy (https://pdfmy.de) zeigt es beim Öffnen die Übersicht mit Prüfsummen.'), payText(r, tr, true), bye(tr, sig)) };
    }
    const s = r.signers[i], par = together(r, i), ak = afterStage(r, i), after = ak >= 0 ? r.signers[ak] : null;
    const to = o.length > 1 ? o.map(j => r.signers[j].email) : [s.email], mine = r.requester.email && to.includes(r.requester.email);
    const cc = (i > 0 || s.from || o.length > 1) && r.requester.email && !mine ? r.requester.email : '';
    const names = j => members(r, stageOf(r, j)).map(k => r.signers[k].name || r.signers[k].email).join(', ');
    return { to: to.join(', '), cc, notify: r.requester.email && !mine ? r.requester.email : '', subject: say(tr, 'Bitte unterschreiben: {0}', r.title),
      body: para(o.length > 1 ? hello(tr) : hello(tr, s.name),
        par ? say(tr, '{0} bittet Sie, „{1}“ zu unterschreiben. Gleichzeitig unterschreiben: {2}.', req, r.title, names(i))
          : n > 1 ? say(tr, '{0} bittet Sie, „{1}“ zu unterschreiben (Person {2} von {3}).', req, r.title, i + 1, n) : say(tr, '{0} bittet Sie, „{1}“ zu unterschreiben.', req, r.title),
        s.from ? say(tr, '{0} hat diese Anfrage an Sie weitergegeben.', s.from.name || s.from.email) + (s.why ? ' ' + say(tr, 'Begründung: {0}', s.why) : '') : '',
        r.due ? say(tr, 'Bitte bis {0}.', day(r.due)) : '',
        r.expires ? say(tr, 'Die Anfrage gilt bis {0}.', day(r.expires)) : '',
        r.message,
        r.attach ? say(tr, 'Bitte fügen Sie bei: {0}. In PDFMy geht das mit „Anlage beifügen …“ – die Datei reist in der PDF mit.', r.attach) : '',
        r.lock ? say(tr, 'Die PDF ist mit einem Zugangscode geschützt. Den Code bekommen Sie von {0} auf einem anderen Weg, z. B. per Telefon oder SMS – er steht bewusst nicht in dieser E-Mail.', req) : '',
        payText(r, tr),
        [say(tr, 'So geht’s – kostenlos, ohne Anmeldung, die Datei wird nicht hochgeladen:'),
          say(tr, '1. Die angehängte PDF speichern, https://pdfmy.de/#unterschreiben öffnen und die PDF mit „Öffnen“ wählen (am PC auch ins Fenster ziehen). Ihr Unterschriftsfeld ist markiert.'),
          say(tr, 'Am Handy: den Anhang antippen, „Teilen“ oder „Öffnen mit“ wählen und PDFMy antippen – oder die PDF speichern und auf https://pdfmy.de/#unterschreiben öffnen.'),
          say(tr, '2. Auf „Hier unterschreiben“ klicken und unterschreiben.'),
          par && open(r).filter(j => stageOf(r, j) === stageOf(r, i)).length > 1 ? say(tr, '3. Auf „Unterschrieben – zurücksenden“ klicken. PDFMy bereitet die E-Mail zurück an {0} vor; dort werden die Unterschriften zusammengeführt.', req)
            : after ? say(tr, '3. Auf „Unterschrieben – weitersenden“ klicken. PDFMy bereitet die E-Mail an {0} vor.', after.name || after.email)
            : say(tr, '3. Auf „Unterschrieben – weitersenden“ klicken. PDFMy bereitet die E-Mail zurück an {0} vor.', req)].join('\n'),
        say(tr, 'Kurze Anleitung in Ihrer Sprache: https://pdfmy.de/unterschreiben.html'),
        say(tr, 'Ohne PDFMy geht es auch: die PDF in Ihrem PDF-Programm öffnen (z. B. Adobe Acrobat Reader, Vorschau am Mac, Microsoft Edge), die markierten Felder ausfüllen und unterschreiben, speichern und an {0} zurücksenden.', req + (r.requester.email && r.requester.name ? ` (${r.requester.email})` : '')),
        r.signers.some(x => x.status === DONE) ? say(tr, 'Bereits unterschrieben: {0}.', r.signers.filter(x => x.status === DONE).map(x => x.name).join(', ')) : '',
        bye(tr, sig)) };
  }
  // E-Mail zurück an den Absender: Person i hat gleichzeitig mit anderen unterschrieben – der Absender führt die Fassungen zusammen
  function backMail(r, i, { tr = s => s } = {}) {
    const s = r.signers[i], g = stageOf(r, i), all = members(r, g).map(j => r.signers[j].name || r.signers[j].email);
    const miss = open(r).filter(j => stageOf(r, j) === g).map(j => r.signers[j].name || r.signers[j].email);
    return { to: r.requester.email, cc: '', subject: say(tr, 'Unterschrieben, bitte zusammenführen: {0}', r.title),
      body: para(hello(tr, r.requester.name), say(tr, '{0} hat „{1}“ unterschrieben.', s.name || s.email, r.title),
        say(tr, 'Gleichzeitig unterschreiben: {0}. In dieser Fassung fehlt noch: {1}.', all.join(', '), miss.join(', ')),
        say(tr, 'Bitte die angehängte PDF in PDFMy (https://pdfmy.de) öffnen. Sobald die Fassungen aller Personen dieser Stufe geöffnet sind, führt PDFMy die Unterschriften zusammen und bereitet die E-Mail für den nächsten Schritt vor.'),
        s.att?.length ? say(tr, 'Beigefügt: {0}.', s.att.map(a => a.name).join(', ')) : '',
        bye(tr, s.name)) };
  }
  /* Zusammenführen beim Absender: r = geöffnete Fassung (Grundlage), copies = [{ r, ret }] die übrigen zurückgesandten Fassungen
     derselben Stufe (ret = SHA-256 der zurückgesandten Datei). Übernommen werden je Person der Stufe, die in einer Kopie unterschrieben
     hat: ihr Stand, ihre Feldwerte und ihr Unterschriftsbild sowie die Protokolleinträge. Ergebnis: { r, added: [{ i, fields, imgs, copy }] } –
     die Unterschriften zeichnet PDFMy danach an die Grundlage an (inkrementell). Die Bilder werden aus der Anfrage entfernt, sobald die
     Stufe vollständig ist (sie stehen dann gezeichnet in der PDF). Wirft einen verständlichen Fehler. */
  function merge(r, copies = [], { at = now(), by = '' } = {}) {
    const i0 = next(r); if (i0 < 0) throw new Error('Diese Anfrage ist schon abgeschlossen.');
    const g = stageOf(r, i0), mem = members(r, g);
    const out = { ...r, signers: r.signers.map(s => ({ ...s })), fields: r.fields.map(f => ({ ...f })), log: [...r.log] };
    const key = l => [l.at, l.what, l.by, l.to || ''].join('|'), have = new Set(out.log.map(key)), added = [];
    for (const c of copies) {
      const cr = c && c.r;
      if (!cr || cr.id !== r.id || cr.signers.length !== r.signers.length || cr.fields.length !== r.fields.length) throw new Error('Eine Fassung gehört nicht zu dieser Anfrage.');
      for (const j of mem) {
        const s = cr.signers[j]; if (!s || s.status !== DONE || out.signers[j].status === DONE) continue;
        out.signers[j] = { ...s, ...(Number.isInteger(r.signers[j].g) ? { g: r.signers[j].g } : {}), ...(c.ret ? { ret: c.ret } : {}) };
        const fields = [], imgs = {};
        cr.fields.forEach((f, k) => { if (f.s !== j) return; out.fields[k] = { ...out.fields[k], v: f.v || '' }; if (f.img) imgs[k] = f.img; fields.push(k); });
        added.push({ i: j, fields, imgs, copy: c });
      }
      for (const l of cr.log) if (!have.has(key(l)) && l.what !== 'abgeschlossen') { out.log.push(l); have.add(key(l)); }
    }
    if (!added.length) return { r, added };
    out.log = out.log.map((l, k) => [l, k]).sort((a, b) => a[0].at < b[0].at ? -1 : a[0].at > b[0].at ? 1 : a[1] - b[1]).map(x => x[0]);
    out.log.push({ at, what: 'zusammengeführt', by: by || r.requester.name || r.requester.email, to: added.map(a => out.signers[a.i].name || out.signers[a.i].email).join(', ') });
    if (mem.every(j => out.signers[j].status === DONE)) out.fields = out.fields.map(f => { if (!mem.includes(f.s) || !f.img) return f; const { img, ...o } = f; return o; });
    if (complete(out)) out.log.push({ at, what: 'abgeschlossen', by: '' });
    return { r: out, added };
  }
  // Welche Personen der Stufe g haben in dieser Fassung unterschrieben? (für die Zwischenstände beim Absender)
  const signedIn = (r, g) => members(r, g).filter(j => r.signers[j].status === DONE);
  // Zahlungsaufforderung als Text (Betrag deutsch formatiert, IBAN in Vierergruppen); qr: der GiroCode steht schon auf der Abschlussseite
  const money = a => a.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const ibanFmt = i => String(i || '').replace(/(.{4})(?=.)/g, '$1 ');
  function payText(r, tr = s => s, qr = false) {
    const p = r.pay; if (!p) return '';
    return [p.amount != null ? say(tr, 'Zahlung: Bitte überweisen Sie {0} an {1}.', money(p.amount), p.name) : say(tr, 'Zahlung: Bitte überweisen Sie den vereinbarten Betrag an {0}.', p.name),
      say(tr, 'IBAN: {0}', ibanFmt(p.iban)) + (p.purpose ? ' · ' + say(tr, 'Verwendungszweck: {0}', p.purpose) : ''),
      qr ? say(tr, 'Der GiroCode steht auf der letzten Seite der PDF – mit der Banking-App scannen.') : say(tr, 'Nach der letzten Unterschrift steht ein GiroCode auf der letzten Seite der PDF – mit der Banking-App scannen.')].join('\n');
  }
  // E-Mail: Anfrage zurückgezogen – an die Person, die das Dokument gerade hat
  function withdrawMail({ title = 'Dokument', to = '', name = '', from = '', reason = '', tr = s => s } = {}) {
    return { to, cc: '', subject: say(tr, 'Zurückgezogen: {0}', title),
      body: para(hello(tr, name), say(tr, 'die Anfrage zur Unterschrift von „{0}“ ist zurückgezogen. Bitte nicht mehr unterschreiben.', title),
        reason ? say(tr, 'Begründung: {0}', clean(reason)) : '',
        say(tr, 'Falls Sie schon unterschrieben haben, ist das gegenstandslos. Eine neue Fassung bekommen Sie gegebenenfalls gesondert.'), bye(tr, from)) };
  }
  /* Kalender (.ics, RFC 5545): ganztägige Termine mit Erinnerung um 9 Uhr – ohne Dienst, die Datei öffnet der eigene Kalender.
     Absender: nachfassen nach 3 und 7 Tagen, am Fristtag und am Ablaufdatum. Unterzeichner: Frist mit Erinnerung am Vortag. */
  function ics(events, at = new Date()) {
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/[;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
    const stamp = at.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'), dd = d => d.replace(/-/g, '');
    const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; if (n + b > 75) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };   // nach UTF-8-Bytes, max. 75 Oktette (RFC 5545 3.1) – B48, app-v402
    const plus1 = d => new Date(Date.parse(d + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PDFMy//Unterschriften//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      ...events.flatMap(e => ['BEGIN:VEVENT', `UID:${e.uid}@pdfmy.de`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${dd(e.date)}`, `DTEND;VALUE=DATE:${dd(plus1(e.date))}`,
        `SUMMARY:${esc(e.summary)}`, ...(e.desc ? [`DESCRIPTION:${esc(e.desc)}`] : []), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.summary)}`, `TRIGGER:${e.trigger || 'PT9H'}`, 'END:VALARM', 'END:VEVENT']),
      'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  function senderIcs({ id = '', title = 'Dokument', due = '', expires = '', name = '' } = {}, { today = new Date(), tr = s => s, at = new Date() } = {}) {
    const t0 = utcDay(today), add = n => new Date(t0 + n * 86400000).toISOString().slice(0, 10), end = [due, expires].filter(isDay).sort()[0] || '';
    const ev = [];
    for (const n of [3, 7]) {
      const d = add(n); if (end && d >= end) continue;
      ev.push({ uid: `${id}-n${n}`, date: d, summary: say(tr, 'Unterschrift nachfassen: {0}', title),
        desc: say(tr, 'Noch nicht zurück? In PDFMy im Posteingangsbuch auf „Erinnern“ klicken.') + (name ? ' ' + say(tr, 'Zuletzt dran: {0}', name) : '') });
    }
    if (isDay(due) && Date.parse(due + 'T00:00:00Z') >= t0) ev.push({ uid: `${id}-due`, date: due, summary: say(tr, 'Frist für Unterschriften: {0}', title) });
    if (isDay(expires) && Date.parse(expires + 'T00:00:00Z') >= t0 && expires !== due) ev.push({ uid: `${id}-exp`, date: expires, summary: say(tr, 'Anfrage läuft ab: {0}', title) });
    return ics(ev, at);
  }
  function signerIcs(r, i, { tr = s => s, at = new Date() } = {}) {
    if (!isDay(r.due) || !r.signers[i]) return '';
    return ics([{ uid: `${r.id}-s${i}`, date: r.due, trigger: '-PT15H', summary: say(tr, 'Unterschreiben: {0}', r.title),
      desc: say(tr, '{0} bittet um Ihre Unterschrift bis {1}. Die PDF steckt in der E-Mail – auf https://pdfmy.de/#unterschreiben öffnen.', r.requester.name || r.requester.email, day(r.due)) }], at);
  }
  // Zugangscode: 12 Zeichen ohne verwechselbare Zeichen (kein 0/O, 1/I/L), ≈ 59 Bit; zum Vorlesen in Vierergruppen
  function newCode() {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = new Uint32Array(12); crypto.getRandomValues(b);
    return [...b].map(x => A[x % A.length]).join('');
  }
  const codeFmt = c => String(c || '').replace(/(.{4})(?=.)/g, '$1-');
  // Eingabe normalisieren: Leerzeichen und Bindestriche weg, Großbuchstaben (zweiter Versuch beim Öffnen)
  const codeNorm = c => String(c || '').replace(/[\s-]+/g, '').toUpperCase();
  // Erinnerung an die Person, die gerade dran ist (aus dem Posteingangsbuch)
  function reminder({ title = 'Dokument', to = '', name = '', due = '', from = '', attached = false, tr = s => s } = {}) {
    return { to, cc: '', subject: say(tr, 'Erinnerung: Bitte unterschreiben: {0}', title),
      body: para(hello(tr, name),
        say(tr, 'ich möchte freundlich an „{0}“ erinnern – Ihre Unterschrift fehlt noch.', title) + (isDay(due) ? ' ' + say(tr, 'Bitte bis {0}.', day(due)) : ''),
        (attached ? say(tr, 'Das Dokument hänge ich zur Sicherheit noch einmal an.') : say(tr, 'Das Dokument haben Sie mit der ersten E-Mail bekommen.')) + ' ' +
          say(tr, 'Zum Unterschreiben die PDF auf https://pdfmy.de/#unterschreiben öffnen (oder in Ihrem PDF-Programm), im markierten Feld unterschreiben und weitersenden.'),
        bye(tr, from)) };
  }
  // Echte PDF-Formularfelder (für andere PDF-Programme): Name „pdfmy_<Anfrage>_<Feld>“
  const formName = (r, k) => `pdfmy_${r.id}_${k}`;
  const formField = (r, name) => { const m = /^pdfmy_([a-z0-9]+)_(\d+)$/.exec(String(name || '')); return m && m[1] === r.id && +m[2] < r.fields.length ? +m[2] : -1; };
  // Vorlagen: Personen, Felder, Nachricht und Frist (in Tagen) für wiederkehrende Dokumente
    function template(r, name, pageIndex = f => f.page, today = new Date()) {
    const days = isDay(r.due) ? Math.max(0, Math.round((new Date(r.due + 'T00:00:00Z') - utcDay(today)) / 86400000)) : 0;
    return { name: clean(name).slice(0, 80) || r.title, title: r.title, message: r.message, days, ...(r.cc ? { cc: r.cc.slice() } : {}), signers: r.signers.map((s, i) => ({ name: s.name, email: s.email, ...(s.lang ? { lang: s.lang } : {}), ...(i > 0 && stageOf(r, i) === stageOf(r, i - 1) ? { par: true } : {}) })),
      fields: r.fields.map(f => ({ s: f.s, t: f.t || 'sign', label: f.label || '', ...(f.opts?.length ? { opts: f.opts.slice() } : {}), page: pageIndex(f), x: f.x, y: f.y, w: f.w, h: f.h })).filter(f => f.page >= 0) };
  }
  /* Vorlage als Datei weitergeben (P8, app-v380): „PDFMy-Vorlage“ mit Kennung und Version; beim Einlesen alles prüfen und
     bereinigen wie bei parse() – eine fremde Datei darf nichts Unerwartetes einschleusen. Liefert die Vorlage oder null. */
  const TPL_KIND = 'pdfmy-unterschriftsvorlage';
  const templateFile = t => JSON.stringify({ kind: TPL_KIND, v: 1, ...t }, null, 1);
  function parseTemplate(json) {
    try {
      const t = typeof json === 'string' ? JSON.parse(json) : json;
      if (!t || t.kind !== TPL_KIND || t.v !== 1 || !Array.isArray(t.signers) || !Array.isArray(t.fields)) return null;
      const signers = t.signers.slice(0, 10).map(s => ({ name: clean(s?.name), email: isMail(s?.email) ? clean(s.email).toLowerCase() : '', ...(langOk(s?.lang) ? { lang: s.lang } : {}), ...(s?.par ? { par: true } : {}) }));
      const fields = t.fields.filter(f => f && Number.isInteger(f.s) && f.s >= 0 && f.s < signers.length && Number.isInteger(f.page) && f.page >= 0 && [f.x, f.y, f.w, f.h].every(v => typeof v === 'number' && v >= 0 && v <= 1))
        .slice(0, 200).map(f => ({ s: f.s, t: TYPES[f.t] ? f.t : 'sign', label: clean(f.label).slice(0, 80), ...(f.t === 'text' && cleanOpts(f.opts).length ? { opts: cleanOpts(f.opts) } : {}), page: f.page, x: f.x, y: f.y, w: f.w, h: f.h }));
      const days = Number.isInteger(t.days) && t.days >= 0 && t.days <= 365 ? t.days : 0;
      return { name: clean(t.name).slice(0, 80) || 'Vorlage', title: clean(t.title), message: String(t.message || '').slice(0, 2000), days, ...(Array.isArray(t.cc) && ccList(t.cc).filter(isMail).length ? { cc: ccList(t.cc).filter(isMail) } : {}), signers, fields };
    } catch { return null; }
  }
  const dueIn = (days, today = new Date()) => days > 0 ? new Date(utcDay(today) + days * 86400000).toISOString().slice(0, 10) : '';
  // Zeilen der Prüfprotokoll-Seite (wird nach der letzten Unterschrift an die PDF angehängt)
  // tr wie bei mail(): jede Zeile über eine Vorlage mit Platzhaltern; Namen, Titel, Prüfsummen, Daten werden nie übersetzt
  const LOGW = { zusammengeführt: 'zusammengeführt (gleichzeitig unterschriebene Fassungen)', 'Anlage beigefügt': 'Anlage beigefügt', weitergegeben: 'weitergegeben', zurückgezogen: 'zurückgezogen', 'vor Ort übergeben': 'vor Ort übergeben (Gerät des Absenders)', [DONE + ' (vor Ort)']: 'unterschrieben (vor Ort, Gerät des Absenders)', gesendet: 'gesendet', empfangen: 'empfangen (in PDFMy geöffnet)', gelesen: 'gelesen (alle Seiten angesehen)', angefragt: 'angefragt', [DONE]: 'unterschrieben', abgeschlossen: 'abgeschlossen', [DECLINED]: 'abgelehnt', [DONE + ' (anderes PDF-Programm)']: 'unterschrieben (anderes PDF-Programm)' };
  function auditLines(r, docHash = '', tr = s => s) {
    const L = [['h', say(tr, 'Prüfprotokoll – Unterschriftsanfrage')], ['p', say(tr, 'Dokument: {0}', r.title)], ['p', say(tr, 'Anfrage-ID: {0}', r.id)],
      ['p', say(tr, 'Erstellt: {0} von {1}{2}', fmt(r.created), r.requester.name || '', r.requester.email ? ` <${r.requester.email}>` : '')],
      ['p', say(tr, 'Status: {0}', complete(r) ? say(tr, 'abgeschlossen – alle haben unterschrieben') : r.withdrawn ? say(tr, 'zurückgezogen') : declined(r) >= 0 ? say(tr, 'abgelehnt') : say(tr, 'offen'))],
      ...(r.cc?.length ? [['p', say(tr, 'Zur Kenntnis: {0}', r.cc.join(', '))]] : []),
      ...(r.expires ? [['p', say(tr, 'Gültig bis: {0}', day(r.expires))]] : []),
      ...(r.attach ? [['p', say(tr, 'Angeforderte Anlage: {0}', r.attach)]] : []),
      ...(r.lock ? [['p', say(tr, 'Zugangscode: ja – die PDF wurde verschlüsselt (AES-256) versendet, der Code auf einem anderen Weg mitgeteilt.')]] : []), ['g', '']];
    L.push(['s', say(tr, 'Unterzeichner')]);
    r.signers.forEach((s, i) => {
      L.push(['b', `${i + 1}. ${s.name}${s.email ? ` <${s.email}>` : ''}`]);
      if (parallel(r)) { const w = members(r, stageOf(r, i)).filter(j => j !== i).map(j => r.signers[j].name || r.signers[j].email); L.push(['p', say(tr, 'Stufe {0} von {1}', stageNo(r, i), stages(r).length) + (w.length ? ' – ' + say(tr, 'gleichzeitig mit {0}', w.join(', ')) : '')]); }
      const st = s.status === DONE ? (s.ext ? say(tr, 'Unterschrieben in einem anderen PDF-Programm') : s.here ? say(tr, 'Unterschrieben vor Ort auf dem Gerät des Absenders') : say(tr, 'Unterschrieben')) : s.status === DECLINED ? say(tr, 'Abgelehnt') : say(tr, 'Offen');
      L.push(['p', st + (s.signedAt ? ' ' + say(tr, 'am {0}', fmt(s.signedAt)) : '') + (s.reason ? ' – ' + say(tr, 'Begründung: {0}', s.reason) : '')]);
      if (s.from) L.push(['p', say(tr, 'Vertretung für {0}', s.from.name + (s.from.email ? ` <${s.from.email}>` : '')) + (s.why ? ' – ' + say(tr, 'Begründung: {0}', s.why) : '')]);
      const vals = r.fields.filter(f => f.s === i && f.v && (f.t === 'text' || f.t === 'check')).map(f => `${f.label || say(tr, TYPES[f.t])}: ${f.t === 'check' ? (f.v ? say(tr, 'angekreuzt') : say(tr, 'nicht angekreuzt')) : f.v}`);
      const tl = steps(s).filter(x => x.key !== DONE && x.key !== DECLINED);
      if (tl.length) L.push(['p', tl.map(x => say(tr, { gesendet: 'Gesendet am {0}', empfangen: 'Empfangen am {0}', gelesen: 'Gelesen am {0}' }[x.key], fmt(x.at))).join(' · ')]);
      if (vals.length) L.push(['p', say(tr, 'Angaben: {0}', vals.join('; '))]);
      for (const a of s.att || []) L.push(['p', say(tr, 'Anlage: {0} ({1})', a.name, a.size >= 1048576 ? (a.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(a.size / 1024)) + ' KB')], ['m', say(tr, 'SHA-256 der Anlage: {0}', a.sha)]);
      if (s.hash) L.push(['m', say(tr, 'SHA-256 der erhaltenen Fassung: {0}', s.hash)]);
      if (s.ret) L.push(['m', say(tr, 'SHA-256 der zurückgesandten Fassung: {0}', s.ret)]);
      L.push(['g', '']);
    });
    L.push(['g', ''], ['s', say(tr, 'Ablauf')]);
    for (const l of r.log) L.push(['p', `${fmt(l.at)} – ${LOGW[l.what] ? say(tr, LOGW[l.what]) : l.what}${l.by ? ` – ${l.by}` : ''}${l.to ? ` → ${l.to}` : ''}${l.reason ? ` („${l.reason}“)` : ''}`]);
    // Zahlung: Text und Platz für den GiroCode (Zeile „q“ zeichnet PDFMy als QR-Code)
    if (r.pay && complete(r)) L.push(['g', ''], ['s', say(tr, 'Zahlung')], ...payText(r, tr, true).split('\n').map(t => ['p', t]), ['q', '']);
    if (docHash) L.push(['g', ''], ['m', say(tr, 'SHA-256 der letzten Fassung vor dieser Seite: {0}', docHash)]);
    // Prüfcode (P4): QR-Code „k“ mit pdfmy.de/#pruefen=<Prüfsumme> – jeder kann ohne Upload nachrechnen, auch von Papier aus
    const ck = checkHash(r);
    if (ck) L.push(['g', ''], ['s', say(tr, 'Echtheit prüfen')], ['p', say(tr, 'QR-Code scannen und die fertige PDF wählen: PDFMy rechnet auf Ihrem Gerät nach, ob die Fassung, die zuletzt unterschrieben wurde, unverändert in der Datei steckt. Nichts wird hochgeladen.')], ['k', checkUrl(r)], ['m', say(tr, 'Prüfsumme: {0}', ck)]);
    L.push(['g', ''], ['n', say(tr, 'Erstellt mit PDFMy (pdfmy.de) – ohne Server: Die Angaben stehen auch als Anlage „pdfmy-unterschriften.json“ in dieser PDF. Gezeichnete Unterschriften sind einfache elektronische Signaturen (eIDAS Art. 3 Nr. 10); die Prüfsummen machen spätere Änderungen erkennbar. PDFMy hängt jede Unterschrift an, statt die Datei neu zu schreiben – unter „Übersicht“ prüft PDFMy, dass jede unterschriebene Fassung unverändert enthalten ist.')]);
    return L;
  }
  /* Prüfcode (P4, app-v379): Prüfsumme der Fassung, die zuletzt unterschrieben wurde. Weil PDFMy Unterschrift und Prüfprotokoll
     ANHÄNGT, steckt diese Fassung Byte für Byte am Anfang der fertigen Datei (PdfInc.contains). Nicht bei Zugangscode (für jede Person
     neu verschlüsselt) und nicht vor dem Abschluss. */
  function checkHash(r) {
    if (!complete(r) || r.lock) return '';
    const s = r.signers.filter(x => /^[0-9a-f]{64}$/.test(x.hash || '')).sort((a, b) => String(a.signedAt) < String(b.signedAt) ? -1 : String(a.signedAt) > String(b.signedAt) ? 1 : 0);
    return s.length ? s[s.length - 1].hash : '';
  }
  const checkUrl = (r, base = 'https://pdfmy.de/') => { const h = checkHash(r); return h ? `${base}#pruefen=${h}` : ''; };
  const parseCheck = hash => { const m = /^#pruefen=([0-9a-f]{64})$/.exec(String(hash || '')); return m ? m[1] : ''; };
  // Vorschlag für Felder aus erkannten Unterschriftsstellen: Unterschriften der Reihe nach den Personen zuordnen,
  // ein Datum der Person, deren Unterschrift in derselben Zeile steht
  function suggest(spots, n) {
    const out = []; let k = 0;
    const signs = spots.filter(s => s.kind === 'sign');
    for (const s of signs) { const [w, h] = SIZE.sign; out.push({ page: s.page, s: k++ % n, t: 'sign', x: s.x, y: Math.max(0, s.y + s.h - h), w: Math.max(0.18, Math.min(0.35, s.w || w)), h }); }
    for (const s of spots.filter(x => x.kind === 'date')) {
      const dist = o => Math.abs(o.y + o.h - s.y - s.h) * 4 + Math.abs(o.x - s.x), near = out.filter(o => o.page === s.page && o.t === 'sign').sort((a, b) => dist(a) - dist(b))[0];
      // nur neben einer Unterschrift derselben Seite – oder in derselben Spalte darüber („Paderborn, ____“ über der Unterschriftslinie, app-v404)
      const above = near && near.x < s.x + (s.w || 0.1) + 0.03 && near.x + near.w > s.x - 0.03 && near.y - (s.y + s.h) > -0.01 && near.y - (s.y + s.h) < 0.16;
      if (!near || (Math.abs(near.y + near.h - s.y - s.h) > 0.08 && !above)) continue;
      const [w, h] = SIZE.date; out.push({ page: s.page, s: near.s, t: 'date', x: s.x, y: Math.max(0, s.y + s.h - h), w: Math.max(w, Math.min(0.25, s.w || w)), h, ...(s.place ? { place: true } : {}) });   // „Ort, Datum“: Ort mit einsetzen
    }
    return out;
  }
  /* Serienversand: Empfängerliste lesen – eingefügte Zeilen („Name; E-Mail“, „Name <E-Mail>“, nur E-Mail) oder CSV aus Excel/Outlook
     (Trennzeichen ; , Tab; Kopfzeile mit Spalten wie „Name“/„E-Mail“ wird erkannt). Doppelte Adressen entfallen. → { list, bad } */
  function recipients(text, max = 200) {
    const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const first = lines[0] || '', delim = [';', '\t', ','].find(d => first.includes(d)) || ';';
    const cells = l => l.split(delim).map(c => c.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"').trim());
    let nameCol = -1, mailCol = -1, start = 0;
    const head = cells(first).map(c => c.toLowerCase());
    if (!head.some(isMail)) {
      mailCol = head.findIndex(c => /mail|adresse|address|courriel|correo|posta|poczta|почта|пошта|пошта|sähköposti|e-?post|ηλεκτρονικ/.test(c));   // auch Kopfzeilen anderer Sprachen
      nameCol = head.findIndex(c => /^(name|vollständiger name|anzeigename|display name|full name|kontakt|empfänger)$/.test(c));
      const first2 = head.findIndex(c => /vorname|first name|given/.test(c)), last2 = head.findIndex(c => /^nachname|last name|surname|family/.test(c));
      if (nameCol < 0 && (first2 >= 0 || last2 >= 0)) nameCol = { first: first2, last: last2 };
      if (mailCol >= 0) start = 1;
    }
    const list = [], bad = [], seen = new Set();
    for (const l of lines.slice(start)) {
      let name = '', email = '';
      const ang = /^(.*?)<([^>]+)>\s*$/.exec(l);
      if (ang && !l.includes(delim)) { name = ang[1].replace(/["',;]+/g, ' ').trim(); email = ang[2].trim(); }
      else {
        const c = cells(l);
        email = mailCol >= 0 ? c[mailCol] || '' : c.find(isMail) || '';
        if (typeof nameCol === 'object') name = [c[nameCol.first], c[nameCol.last]].filter(Boolean).join(' ');
        else name = nameCol >= 0 ? c[nameCol] || '' : c.filter(x => x && x !== email).join(' ');
      }
      email = email.replace(/^mailto:/i, '').trim();
      if (!isMail(email)) { bad.push(l); continue; }
      const k = email.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
      list.push({ name: name.replace(/\s+/g, ' ').trim() || email.split('@')[0], email });
      if (list.length >= max) break;
    }
    return { list, bad };
  }
  /* Lesebestätigung ohne Server (Versand per Messenger): Der Empfänger schickt dem Absender einen Link
     pdfmy.de/#gelesen=<Kennung>/<Person>/<Zeit>/<Name>/<Prüfwert>. Der #-Teil geht nie an den Server. Prüfwert = SHA-256 aus dem
     Schlüssel der Anfrage (rt, steht in der PDF und im Posteingangsbuch des Absenders) und den Angaben – Fremde können keinen fälschen. */
  const hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  function newToken() { const a = new Uint8Array(12); crypto.getRandomValues(a); return hexOf(a); }
  async function readMac(rt, id, i, t, name) {
    return hexOf(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([rt, id, i, t, name].join('|')))).slice(0, 16);
  }
  async function readLink(r, i, at = now(), base = 'https://pdfmy.de/') {
    const name = r.signers[i]?.name || '', t = Date.parse(at).toString(36);
    return base + '#gelesen=' + [r.id, i, t, encodeURIComponent(name), await readMac(r.rt || '', r.id, i, t, name)].join('/');
  }
  function parseRead(hash) {
    const m = /#gelesen=([^&#]+)/.exec(hash || ''); if (!m) return null;
    const p = m[1].split('/'); if (p.length !== 5 || !/^\d+$/.test(p[1]) || !/^[0-9a-z]+$/.test(p[2]) || !/^[0-9a-f]{16}$/.test(p[4])) return null;
    let name = ''; try { name = decodeURIComponent(p[3]); } catch { return null; }
    const ms = parseInt(p[2], 36); if (!isFinite(ms)) return null;
    return { id: p[0], i: +p[1], t: p[2], at: new Date(ms).toISOString(), name, mac: p[4] };
  }
  async function verifyRead(rt, p) { return !!(rt && p) && await readMac(rt, p.id, p.i, p.t, p.name) === p.mac; }

  /* Kürzel (Paraphe) auf jeder Seite (app-v405): je Person ein Kürzelfeld unten rechts, nebeneinander;
     Seiten, auf denen die Person schon unterschreibt oder ein Kürzel hat, bleiben frei */
  function paraphs(fields, pages, n) {
    const [w, h] = SIZE.initials, out = [];
    for (let pg = 0; pg < pages; pg++) for (let k = 0; k < n; k++) {
      if ((fields || []).some(f => f.page === pg && f.s === k && (f.t === 'sign' || f.t === 'initials' || !f.t))) continue;
      out.push({ page: pg, s: k, t: 'initials', x: Math.max(0.02, 1 - 0.04 - (n - k) * (w + 0.01)), y: 0.9, w, h });
    }
    return out;
  }

  const api = { noSign, paraphs, invalid, fmtOf, fmtHint, cleanOpts, ibanOk, templateFile, parseTemplate, checkHash, checkUrl, parseCheck, mailLang, langOk, stageOf, members, together, parallel, open, stages, stageNo, afterStage, backToSender, markSentOpen, backMail, merge, signedIn, isImg, addAttachment, removeAttachment, expired, delegate, withdraw, markHere, withdrawMail, payText, ics, senderIcs, signerIcs, newCode, codeFmt, codeNorm, ibanFmt, money, newToken, readLink, parseRead, verifyRead, advice, urgent, markSent, markOpened, markRead, stage, steps, waiting, STAGE, recipients, reminder, formName, formField, template, dueIn, day, KEY, FILE, DONE, DECLINED, TYPES, SIZE, declined, decline, missing, auditLines, suggest, create, problems, parse, serialize, next, doneCount, complete, markSigned, summaryText, mail, fmt, isMail };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SigReq = api;
})(typeof self !== 'undefined' ? self : globalThis);
