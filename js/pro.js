// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Pro-Funktionen: Posteingangsbuch mit Fristen, "Ablegen & nächster", Dokumente vergleichen, Stapelverarbeitung.
   Läuft nach app.js und nutzt dessen Zustand und Funktionen (state, buildPdf, recognize …). */
'use strict';

/* ---------- Posteingangsbuch ---------- */
// Lokal im Browser – und, wenn ein Ablageordner verbunden ist, zusätzlich als "Posteingangsbuch.csv" darin.
// Liegt die Ablage in SharePoint/OneDrive, sieht so das ganze Team dasselbe Buch (Excel-tauglich).
const JOURNAL_FILE = 'Posteingangsbuch.csv';
const jLocal = () => LS.get('journal', []);
async function jReadDir() {
  if (!state.outDir) return [];
  try { return Journal.parseCsv(await (await (await state.outDir.getFileHandle(JOURNAL_FILE)).getFile()).text()); }
  catch { return []; }
}
async function jWriteDir(list) {
  if (!state.outDir) return true;
  try {
    const w = await (await state.outDir.getFileHandle(JOURNAL_FILE, { create: true })).createWritable();
    await w.write(Journal.toCsv(list)); await w.close(); return true;
  } catch (e) { console.warn('Posteingangsbuch:', e); return false; }   // z. B. gerade in Excel geöffnet
}
async function journalAll() { return Journal.merge(await jReadDir(), jLocal()); }
// Land für die Aufbewahrungsfristen (DE, AT, CH; sonst die deutschen Fristen) – app-v388
function retLand() { const l = window.Land ? Land.get() : 'DE'; return l === 'AT' || l === 'CH' ? l : 'DE'; }
async function journalSave(list) {
  LS.set('journal', list.slice(0, 2000));
  const ok = await jWriteDir(list);
  if (!ok) status(`Posteingangsbuch: „${JOURNAL_FILE}“ ist gerade gesperrt (in Excel geöffnet?) – der Eintrag ist lokal gespeichert und wird beim nächsten Mal übernommen.`);
  renderDeadlines(list);
}
const updStamp = () => stamp() + ':' + String(new Date().getSeconds()).padStart(2, '0');
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
// Nach jedem Ablegen eines Briefs: Eintrag anlegen (where = Anzeigepfad, z. B. "Ablage\Rechnung\2026-…pdf")
async function journalAdd(meta, where, pages, text = docPages().map(pageText).join('\n')) {
  const rel = state.outDir && where?.startsWith(state.outDir.name + '\\') ? where.slice(state.outDir.name.length + 1) : where;
  if (state.outDir && rel && text) ftPut(rel, text);
  if (!meta || !(meta.sender || meta.type || meta.deadline || meta.subject)) return;
  learnRule(meta);
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), savedAt: stamp(), date: meta.date, sender: meta.sender, type: meta.type,
    subject: meta.subject, deadline: meta.deadline, nofrist: meta.deadline && state.fristOff ? '1' : '', amount: meta.amount, reference: meta.reference || meta.customerNo, invoiceNo: meta.invoiceNo,
    file: rel || '', pages, done: false, by: S.author || '', sha256: state.hashes?.[rel] || '', inNo: meta.inNo || '',
    assignee: state.assignee || '', status: 'offen', upd: updStamp(), wv: state.wv || '', akte: state.akte || '', tags: Journal.tagList(state.tags).join(', '), fields: Journal.fieldsText(state.cf) };
  try {
    const all = await journalAll(), fa = state.fromArchive;
    const old = fa?.saved && fa.id ? all.find(x => x.id === fa.id) : null;
    if (old) {   // neue Version desselben Dokuments: Eintrag fortschreiben statt neuen anlegen
      const upd = { ...old, ...Object.fromEntries(['date', 'sender', 'type', 'subject', 'deadline', 'amount', 'reference', 'invoiceNo', 'akte', 'tags', 'fields'].map(k => [k, e[k] || old[k] || ''])),
        nofrist: e.nofrist, file: old.file, sha256: e.sha256 || old.sha256, pages, ver: String((+old.ver || 1) + 1), upd: updStamp() };
      upd.seal = await sha256(new TextEncoder().encode(Journal.sealText(upd)));
      await journalSave(all.map(x => x.id === old.id ? upd : x));
      status(`Neue Version gespeichert (v${upd.ver}) – die bisherige Fassung liegt unverändert in „${fa.saved.prev}“.`);
      fa.saved = null; return;
    }
    e.ver = '1'; e.seal = await sha256(new TextEncoder().encode(Journal.sealText(e)));
    await journalSave(Journal.merge(all, [e]));
  } catch (err) { console.warn(err); }
}

/* Lernende Ablage: Typ je Absender merken (der zuletzt abgelegte gewinnt). Mit Ablageordner teamweit als JSON-Datei. */
const RULES_FILE = 'pdfmy-Regeln.json', normSender = s => String(s || '').toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
let rules = LS.get('rules', {});
function ruleFor(sender) { const k = normSender(sender); return k.length > 2 ? rules[k]?.type || '' : ''; }
async function learnRule(meta) {
  const k = normSender(meta.sender); if (k.length < 3 || !meta.type) return;
  if (state.outDir) { try { rules = { ...JSON.parse(await (await (await state.outDir.getFileHandle(RULES_FILE)).getFile()).text()), ...rules }; } catch {} }
  rules[k] = { type: meta.type, at: stamp() };
  LS.set('rules', rules);
  if (state.outDir) { try { const w = await (await state.outDir.getFileHandle(RULES_FILE, { create: true })).createWritable(); await w.write(JSON.stringify(rules, null, 1)); await w.close(); } catch {} }
}
setTimeout(async () => { if (state.outDir) try { rules = { ...JSON.parse(await (await (await state.outDir.getFileHandle(RULES_FILE)).getFile()).text()), ...rules }; } catch {} }, 1500);

/* Dubletten: wurde dieser Brief schon abgelegt? (gleicher Absender + gleiche Rechnungs-Nr./Zeichen, oder gleiches Datum + Betreff) */
function findDuplicate(meta, list = jLocal()) {
  const n = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!n(meta.sender)) return null;
  return list.find(e => n(e.sender) === n(meta.sender) && (
    (n(meta.invoiceNo) && n(e.invoiceNo) === n(meta.invoiceNo)) ||
    (n(meta.reference) && n(e.reference) === n(meta.reference) && n(e.date) === n(meta.date)) ||
    (n(meta.date) && n(e.date) === n(meta.date) && n(meta.subject) && n(e.subject) === n(meta.subject)))) || null;
}
async function confirmNotDuplicate(meta) {
  const d = findDuplicate(meta, await journalAll());
  return !d || confirm(`Dieser Brief scheint schon abgelegt zu sein:\n\n${[d.type, d.sender, d.subject].filter(Boolean).join(' · ')}\nEingang ${d.savedAt}${d.by ? ' (' + d.by + ')' : ''}\n${d.file}\n\nTrotzdem noch einmal ablegen?`);
}

/* ---------- Archivsuche: Volltext aller PDFs in der Ablage (auch von Kollegen abgelegte) ---------- */
// Index im Browser (IndexedDB): Pfad → { m: Änderungszeit, t: Text }. Geänderte/neue Dateien werden nachgelesen.
let FT = null, ftTimer = null, ftScanning = null;
async function ftLoad() { if (!FT) FT = new Map(Object.entries((await idb.get('fulltext')) || {})); return FT; }
const ftSave = () => { clearTimeout(ftTimer); ftTimer = setTimeout(() => idb.set('fulltext', Object.fromEntries([...FT].map(([k, v]) => [k, { m: v.m, t: v.t }]))), 600); };
const ftClean = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 30000);
async function ftPut(rel, text) { await ftLoad(); FT.set(rel, { m: 0, t: ftClean(text) }); ftSave(); }
async function ftScan() {
  if (!state.outDir) return;
  if (ftScanning) return ftScanning;
  ftScanning = (async () => {
    await ftLoad();
    const todo = [];
    const walk = async (dir, prefix, depth) => {
      for await (const [n, h] of dir.entries()) {
        if (h.kind === 'directory' && depth < 4 && !n.startsWith('.')) await walk(h, prefix + n + '\\', depth + 1);
        else if (h.kind === 'file' && /\.pdf$/i.test(n)) todo.push([prefix + n, h]);
      }
    };
    await walk(state.outDir, '', 0);
    let k = 0;
    for (const [rel, h] of todo) {
      const f = await h.getFile(), e = FT.get(rel);
      if (e && (e.m === f.lastModified || e.m === 0)) { if (e.m === 0) e.m = f.lastModified; continue; }
      $('#jIdx').textContent = `Ablage wird durchsuchbar gemacht … ${++k}`;
      // Seite für Seite mit Aufräumen; scheitert eine Seite, wird die Datei beim nächsten Mal erneut gelesen (m: -1), statt mit halbem
      // Text für immer als „fertig“ zu gelten; das PDF wird in jedem Fall wieder freigegeben (app-v395)
      let t = '', ok = true, js = null;
      try {
        js = await openPdf(new Uint8Array(await f.arrayBuffer()));
        for (let i = 1; i <= Math.min(js.numPages, 40); i++) {
          let pg = null;
          try { pg = await js.getPage(i); t += (await pg.getTextContent()).items.map(x => x.str).join(' ') + ' '; }
          catch { ok = false; } finally { try { pg?.cleanup(); } catch {} }
        }
      } catch { ok = false; } finally { try { await js?.destroy(); } catch {} }
      FT.set(rel, { m: ok ? f.lastModified : -1, t: ftClean(t) });
    }
    const live = new Set(todo.map(x => x[0]));
    for (const key of [...FT.keys()]) if (!live.has(key)) FT.delete(key);
    ftSave();
    $('#jIdx').textContent = `Volltextsuche über ${todo.length} PDF(s) der Ablage`;
    if ($('#jDlg').open && $('#jq').value.trim().length >= 3) renderJournal();
  })().catch(e => console.warn('Archivsuche:', e)).finally(() => { ftScanning = null; });
  return ftScanning;
}
function ftHit(rel, q) {
  const e = FT?.get(rel); if (!e || !e.t) return null;
  const lo = e.lo ||= e.t.toLowerCase(), at = lo.indexOf(q);
  return at < 0 ? null : (at > 40 ? '…' : '') + e.t.slice(Math.max(0, at - 40), at + q.length + 60) + '…';
}
const hl = (s, q) => esc(s).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[&<>"]/g, c => esc(c)), 'gi'), m => `<mark>${m}</mark>`);

/* Fristen-Überblick auf der Startseite */
const fmtDate = iso => iso ? I18N.fmtDate(iso.slice(0, 10)) : '';   // Anzeige im Format der Oberflächensprache
const inDays = d => d < -1 ? `seit ${-d} Tagen überfällig` : d === -1 ? 'seit gestern überfällig' : d === 0 ? 'heute' : d === 1 ? 'morgen' : `in ${d} Tagen`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Art des Schreibens (Rechnung, Bescheid …) in der Oberflächensprache, Absender bzw. Dateiname unverändert (Inhalt des Nutzers)
const dlWhat = e => (e.type ? esc(I18N.t(e.type)) + (e.sender ? ' · ' : '') : '') + (e.sender || (!e.type && e.file) ? `<span translate="no">${esc(e.sender || e.file)}</span>` : '');
function renderDeadlines(list = jLocal()) {
  const box = $('#deadlines'); if (!box) return;
  const due = Journal.deadlines(list), n = list.length;
  if (!n) { box.hidden = true; return; }
  box.hidden = false;
  const urgent = due.filter(e => e.state !== 'later').length;
  const my = S.author ? list.filter(e => Journal.mine(e, S.author) && !Journal.isClosed(e)).length : 0;
  // „Fristen“ und „N dringend“ als eigene Elemente – zusammen in einem Element fand die Übersetzung keinen passenden Schlüssel
  box.innerHTML = `<div class="dl-head"><b>${due.length ? `<span>Fristen</span>${urgent ? ` <span class="dl-badge">${esc(I18N.t(`Dringend (${urgent})`))}</span>` : ''}` : 'Keine offenen Fristen'}</b>
    <span>${my ? `<button type="button" class="linkbtn" data-j="mine">Meine Post (${my})</button> · ` : ''}<button type="button" class="linkbtn" data-j="open">Posteingangsbuch (${n}) →</button></span></div>
    <div class="dl-list">${Journal.resubmit(list).slice(0, 5).map(e => `<button type="button" class="dl wv" data-id="${esc(e.id)}"><span class="dl-when">Wiedervorlage</span><span class="dl-what">${dlWhat(e)}</span><span class="dl-date">${fmtDate(e.wv)}</span></button>`).join('')}${due.slice(0, 5).map(e => `<button type="button" class="dl ${e.state}" data-id="${esc(e.id)}"><span class="dl-when">${inDays(e.days)}</span>
    <span class="dl-what">${dlWhat(e)}</span><span class="dl-date">${fmtDate(e.deadline)}</span></button>`).join('')}</div>`;
  box.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.j === 'remind') return enableReminders();
    openJournal('', b.dataset.id, b.dataset.j === 'mine' ? 'mine' : b.dataset.j === 'expired' ? 'expired' : '');
  };
  if (due.length && 'Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied' && !IS_IOS)
    box.querySelector('.dl-head > span').insertAdjacentHTML('afterbegin', '<button type="button" class="linkbtn" data-j="remind" title="Einmal am Tag eine Erinnerung, wenn Fristen heute fällig oder überfällig sind">Erinnern</button> · ');
  remindDeadlines(due);
  const expired = list.filter(e => e.file && !e.retainMoved && Journal.retention(e, new Date(), retLand()).expired).length;
  if (expired) box.insertAdjacentHTML('beforeend', `<div class="hint retainhint"><button type="button" class="linkbtn" data-j="expired">${expired} Beleg(e) über der gesetzlichen Aufbewahrungsfrist</button> – können aussortiert werden.</div>`);
  fillTeam(list);
}

/* ---------- Fristen-Erinnerung: Zahl am App-Symbol und im Fenstertitel, auf Wunsch einmal täglich eine Mitteilung ---------- */
function remindDeadlines(due) {
  const urgent = due.filter(e => e.days <= 0).length, soon = due.filter(e => e.state !== 'later').length;
  try { soon ? navigator.setAppBadge?.(soon) : navigator.clearAppBadge?.(); } catch {}
  document.title = (urgent ? `(${urgent}) ` : '') + document.title.replace(/^\(\d+\) /, '');
  const today = todayStr();
  if (urgent && 'Notification' in window && Notification.permission === 'granted' && LS.get('remindDay', '') !== today) {
    LS.set('remindDay', today);
    const first = due[0], what = [first.type, first.sender].filter(Boolean).join(' · ') || first.file;
    const title = I18N.t(`PDFMy: ${urgent > 1 ? `${urgent} Fristen` : `${urgent} Frist`} heute fällig oder überfällig`);   /* Benachrichtigung ist kein DOM – selbst übersetzen */
    /* App-Symbol in der Mitteilung, einfarbiges Blatt in der Statusleiste (badge). Über den Service Worker – Android kennt
       „new Notification()“ nicht (warf still, die Erinnerung kam am Handy nie an); Klick öffnet die Frist (sw.js notificationclick). */
    const opts = { body: what + (urgent > 1 ? ' ' + I18N.t(`und ${urgent - 1} weitere`) : ''), icon: 'icons/app-192.png', badge: 'icons/badge-96.png', tag: 'pdfmy-fristen', data: { frist: first.id } };
    const viaWindow = () => { try { const n = new Notification(title, opts); n.onclick = () => { focus(); openJournal('', first.id, 'open'); n.close(); }; } catch {} };
    if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(viaWindow);
    else viaWindow();
  }
}
async function enableReminders() {
  const r = await Notification.requestPermission().catch(() => 'denied');
  if (r === 'granted') { LS.set('remindDay', ''); toast('Erinnerung eingeschaltet: Einmal am Tag eine Mitteilung, wenn Fristen fällig sind (solange PDFMy geöffnet ist bzw. beim Start).', 7000); }
  else toast('Mitteilungen sind im Browser gesperrt – die Fristen stehen weiterhin auf der Startseite.', 6000);
  renderDeadlines();
}
// Läuft PDFMy den ganzen Tag: einmal pro Stunde nachsehen (neuer Tag → neue Erinnerung)
setInterval(() => { try { renderDeadlines(); } catch {} }, 3600 * 1000);
// Klick auf die Fristen-Mitteilung (sw.js): offenes Fenster bekommt eine Nachricht, ein neues Fenster startet mit ?frist=
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.type === 'pdfmy:frist') openJournal('', e.data.id, 'open').catch(() => {}); });
{ const q = new URLSearchParams(location.search), id = q.get('frist');
  if (id) { q.delete('frist'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); setTimeout(() => openJournal('', /^\d+$/.test(id) ? +id : id, 'open').catch(() => {}), 0); } }

/* Posteingangsbuch-Fenster: suchen, filtern, erledigt abhaken, Brief öffnen, als Excel speichern */
let jList = [], jShown = null;   // jShown: zuletzt angezeigte Zeilen (Umfang für „KI fragen …“)
async function openJournal(q = '', focusId, filter) {
  jList = await journalAll(); await teamLoad(); fillTeam(jList); jFillFilters();
  $('#jq').value = q; $('#jf').value = filter || (focusId ? 'open' : 'all');
  renderJournal(focusId);
  if (!$('#jDlg').open) $('#jDlg').showModal();
  $('#jIdx').textContent = state.outDir ? '' : 'Volltextsuche: mit Ablageordner auch im Text aller abgelegten Briefe.';
  ftScan();
  $('#jHint').textContent = state.outDir ? `Gemeinsame Datei: ${state.outDir.name}\\${JOURNAL_FILE} (für das Team, wenn die Ablage in SharePoint/OneDrive liegt)`
    : 'Nur in diesem Browser gespeichert. Mit einem Ablageordner wird das Buch dort als Excel-Datei geführt – für das ganze Team.';
}
// Filter „Akte“ und „Jahr“ aus den Einträgen füllen (Auswahl bleibt erhalten)
function jFillFilters() {
  const ak = $('#jAkte').value, yr = $('#jYear').value, tg = $('#jTag').value, names = fillCases(jList);
  $('#jTag').innerHTML = `<option value="">Alle Schlagwörter</option>` + Journal.allTags(jList).map(t => `<option value="${esc(t.tag)}"${t.tag.toLowerCase() === tg.toLowerCase() && tg ? ' selected' : ''}>${esc(t.tag)} (${t.n})</option>`).join('');
  $('#jAkte').innerHTML = `<option value="">Alle Akten</option>` + names.map(n => `<option${n === ak ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const years = [...new Set(jList.map(e => (e.date || e.savedAt || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)))].sort().reverse();
  $('#jYear').innerHTML = `<option value="">Alle Jahre</option>` + years.map(y => `<option${y === yr ? ' selected' : ''}>${y}</option>`).join('');
}
function jSetView(cases) {
  $('#jvList').setAttribute('aria-pressed', String(!cases)); $('#jvCases').setAttribute('aria-pressed', String(cases));
  $('#jCases').hidden = !cases; $('#jWrap').hidden = cases; if (cases) $('#jPrev').hidden = true;
  if (cases) renderCases(); else renderJournal();
}
function renderCases() {
  const list = Journal.cases(jList, todayStr()), q = $('#jq').value.trim().toLowerCase();
  const rows = list.filter(c => !q || c.name.toLowerCase().includes(q));
  $('#jCount').textContent = `${rows.length} Akte(n)`;
  $('#jCases').innerHTML = rows.map(c => `<div class="jcase" data-akte="${esc(c.name)}"><b>${esc(c.name)}</b>
    <div class="acts"><button type="button" class="linkbtn" data-show>Dokumente anzeigen</button>${state.outDir ? '<button type="button" class="linkbtn" data-openall>Akte öffnen</button>' : ''}</div>
    <span class="meta">${c.count === 1 ? '1 Dokument' : `${c.count} Dokumente`}${c.open ? ` · ${c.open} offen` : ''}${c.last ? ` · zuletzt ${esc(fmtDate(c.last))}` : ''}${c.next ? ` · <span class="due">Frist ${esc(fmtDate(c.next))}</span>` : ''}${c.people.length ? ` · ${esc(c.people.join(', '))}` : ''}</span></div>`).join('')
    || `<p class="hint" style="padding:12px">${jList.length ? 'Noch keine Akten. Beim Ablegen einfach eine Akte eintragen (Feld „Akte“ in den Briefdaten) – oder hier in der Liste „Dokumente“ in der Spalte „Akte“.' : 'Noch leer.'}</p>`;
}
$('#jvList').onclick = () => jSetView(false);
$('#jvCases').onclick = () => jSetView(true);
$('#jAkte').onchange = () => renderJournal();
$('#jYear').onchange = () => renderJournal();
$('#jTag').onchange = () => renderJournal();
$('#jBody').addEventListener('focusin', ev => { if (ev.target.matches('[data-tags]')) tagSuggest(ev.target, jList, jList.find(x => x.id === ev.target.closest('tr')?.dataset.id)?.tags); });
$('#jBody').addEventListener('input', ev => { if (ev.target.matches('[data-tags]')) tagSuggest(ev.target, jList, jList.find(x => x.id === ev.target.closest('tr')?.dataset.id)?.tags); });
$('#jCases').addEventListener('click', async ev => {
  const card = ev.target.closest('[data-akte]'); if (!card) return;
  const name = card.dataset.akte;
  if (ev.target.closest('[data-show]')) { jFillFilters(); $('#jAkte').value = name; jSetView(false); }
  else if (ev.target.closest('[data-openall]')) await openCase(name);
});
// Akte öffnen: alle Dokumente der Akte nach Datum als ein Dokument (zum Lesen, Drucken, Zusammen-Speichern)
async function openCase(name) {
  const docs = jList.filter(e => String(e.akte || '').trim().toLowerCase() === name.toLowerCase() && e.file).sort((a, b) => String(a.date || a.savedAt).localeCompare(String(b.date || b.savedAt)));
  if (!docs.length) return status('In dieser Akte sind keine Dateien abgelegt.');
  if (state.dirty && state.pages.length && !confirm('Aktuelles Dokument verwerfen? Es wurde noch nicht gespeichert.')) return;
  const files = [], missing = [];
  for (const e of docs) {
    try { let dir = state.outDir; const parts = e.file.split('\\'), fn = parts.pop(); for (const p of parts) dir = await dir.getDirectoryHandle(p); files.push(await (await dir.getFileHandle(fn)).getFile()); }
    catch { missing.push(e.file); }
  }
  if (!files.length) return status('Die Dateien dieser Akte wurden nicht gefunden (verschoben oder umbenannt?).');
  $('#jDlg').close(); resetDoc(); await importFiles(files);
  state.akte = name; $('#akte').value = name; state.akteTouched = true;
  status(`Akte „${name}“: ${files.length === 1 ? '1 Dokument' : `${files.length} Dokumente`} geöffnet${missing.length ? ` – ${missing.length} nicht gefunden` : ''}.`);
}
// Unterschriftsanfrage im Posteingangsbuch: Termine zum Nachfassen und Zurückziehen (app-v243)
const jSigBtns = e => ` <button type="button" class="linkbtn" data-sigics title="Termine zum Nachfassen in den eigenen Kalender (.ics)">Kalender</button> <button type="button" class="linkbtn" data-sigwd title="${esc(I18N.t(`Anfrage beenden und ${e.sigName || e.sigTo} per E-Mail informieren`))}">Zurückziehen</button>`;
function renderJournal(focusId) {
  if (!$('#jCases').hidden) return renderCases();
  const q = $('#jq').value.trim().toLowerCase(), f = $('#jf').value, today = Journal.deadlines(jList);
  const dueIds = new Map(today.map(e => [e.id, e]));
  const deep = q.length >= 3 && FT, snip = new Map();
  let rows = jList.filter(e => {
    if (!q || Object.values(e).join(' ').toLowerCase().includes(q)) return true;
    const s = deep && ftHit(e.file, q); if (s) snip.set(e.id, s); return !!s;
  });
  // Treffer in Ablage-PDFs ohne Eintrag im Buch (z. B. früher oder von Kollegen abgelegt)
  if (deep && f === 'all') {
    const known = new Set(jList.map(e => e.file));
    for (const rel of FT.keys()) if (!known.has(rel)) { const s = ftHit(rel, q); if (s) { const id = 'f:' + rel; snip.set(id, s); rows.push({ id, file: rel, savedAt: '', sender: '', type: '', subject: rel.split('\\').pop().replace(/\.pdf$/i, ''), extra: true }); } }
  }
  const ak = $('#jAkte').value.toLowerCase(), yr = $('#jYear').value;
  if (ak) rows = rows.filter(e => String(e.akte || '').trim().toLowerCase() === ak);
  if (yr) rows = rows.filter(e => (e.date || e.savedAt || '').startsWith(yr));
  const tg = $('#jTag').value.toLowerCase(); if (tg) rows = rows.filter(e => Journal.tagList(e.tags).some(t => t.toLowerCase() === tg));
  if (f === 'mine') {
    if (!S.author) { $('#jIdx').textContent = 'Für „Meine Post“ unter Einstellungen Ihr Name oder Kürzel eintragen.'; }
    rows = rows.filter(e => !e.extra && Journal.mine(e, S.author) && !Journal.isClosed(e));
  }
  if (f === 'open') rows = rows.filter(e => !e.extra && !Journal.isClosed(e));
  if (f === 'due') rows = rows.filter(e => dueIds.has(e.id)).sort((a, b) => dueIds.get(a.id).days - dueIds.get(b.id).days);
  if (f === 'paid') rows = rows.filter(e => e.status === 'bezahlt');
  if (f === 'expired') rows = rows.filter(e => !e.extra && e.file && !e.retainMoved && Journal.retention(e, new Date(), retLand()).expired);
  $('#jRetainMove').hidden = f !== 'expired' || !rows.length || !state.outDir;
  if (f === 'done') rows = rows.filter(e => e.status === 'erledigt');
  $('#jCount').textContent = q ? `${rows.length} Treffer` : `${rows.length} von ${jList.length} Einträgen`;
  jShown = rows;
  $('#jBody').innerHTML = rows.map(e => {
    const d = dueIds.get(e.id);
    const closed = !e.extra && Journal.isClosed(e);
    return `<tr data-id="${esc(e.id)}" class="${closed ? 'done' : ''}${e.id === focusId ? ' focus' : ''} st-${(e.status || '').replace(' ', '-')}">
      <td>${e.extra ? '' : `<select data-st title="Status">${Journal.STATUS.map(s => `<option${s === e.status ? ' selected' : ''}>${s}</option>`).join('')}</select>`}</td>
      <td>${e.extra ? '' : `<input data-as list="teamList" value="${esc(e.assignee)}" placeholder="–" title="Zuständig" size="6">`}</td><td>${e.extra ? '' : `<input data-akte list="caseList" value="${esc(e.akte)}" placeholder="–" title="Akte" aria-label="Akte">`}</td><td>${e.extra ? '<span class="hint">Ablage</span>' : esc(fmtDate(e.savedAt))}${e.inNo ? `<br><small class="hint">Nr. ${esc(e.inNo)}</small>` : ''}</td>
      <td>${esc(e.sender)}</td><td>${esc(e.type)}</td><td class="jsub">${esc(e.subject)}${e.sigs ? `<small class="jcf" translate="no">✍ ${esc(e.sigs)}</small>` : ''}${e.sigReads?.length ? `<small class="jcf" translate="no">✓✓ ${esc(I18N.t('Gelesen'))}: ${e.sigReads.map(x => esc(x.n) + ' (' + esc(SigReq.fmt(x.at)) + ')').join(', ')}</small>` : ''}${+e.remN ? `<small class="jcf">Erinnert: ${esc(e.remN)}× · zuletzt ${esc(fmtDate(e.remAt))}</small>` : ''}${e.sigCode && e.status === 'in Arbeit' ? `<small class="jcf">${esc(I18N.t('Zugangscode'))}: <code translate="no">${esc(SigReq.codeFmt(e.sigCode))}</code></small>` : ''}${e.sigWd ? `<small class="jcf">${esc(I18N.t('Zurückgezogen'))} ${esc(fmtDate(e.sigWd))}</small>` : ''}${e.sigSeal ? `<small class="jcf">🔒 ${esc(I18N.t('Versiegelt'))} ${esc(fmtDate(e.sigSealAt))} · <span translate="no">${esc(e.sigSeal === 'Zeitstempel' ? I18N.t('Dokumentzeitstempel') : e.sigSeal)}</span>${e.sigSealFile ? ` · <span translate="no">${esc(e.sigSealFile)}</span>` : ''}</small>` : ''}${e.fields ? `<small class="jcf" translate="no">${esc(String(e.fields).replace(/; /g, ' · '))}</small>` : ''}${snip.has(e.id) ? `<small class="snip">${hl(snip.get(e.id), q)}</small>` : ''}${e.extra ? '' : `<div class="jtags">${Journal.tagList(e.tags).map(t => `<span class="tagw"><button type="button" class="tag" data-tag="${esc(t)}" title="Nur Dokumente mit diesem Schlagwort zeigen">${esc(t)}</button><button type="button" class="untag" data-untag="${esc(t)}" aria-label="${esc(`Schlagwort „${t}“ entfernen`)}" title="Entfernen">×</button></span>`).join('')}<input data-tags list="tagList" value="" placeholder="+ Schlagwort" aria-label="Schlagwort hinzufügen"></div>`}</td>
      <td class="jdl ${d ? d.state : ''}">${e.deadline ? fmtDate(e.deadline) + (d ? `<small>${inDays(d.days)}</small>` : '') : ''}${e.wv ? `<small class="wvtag">WV ${fmtDate(e.wv)} <button type="button" class="linkbtn" data-wvclear="${esc(e.id)}" title="Wiedervorlage erledigt" aria-label="Wiedervorlage entfernen">✕</button></small>` : ''}</td>
      <td>${esc(e.amount)}</td><td>${esc(e.reference || e.invoiceNo)}</td>
      <td class="jact">${+e.ver > 1 ? `<small class="ver" title="${esc(`${e.ver} Fassungen – frühere liegen unverändert im Ordner „_Versionen“`)}">v${esc(e.ver)}</small> ` : ''}${e.file && state.outDir ? `<button type="button" class="linkbtn" data-open title="${esc(e.file)}">Öffnen</button>` : `<span class="hint" title="${esc(e.file)}">${esc((e.file || '').split('\\').pop().slice(0, 28))}</span>`}${e.file && state.outDir ? ` <button type="button" class="linkbtn" data-share title="Per WhatsApp, Telegram, Webex oder E-Mail senden">Teilen</button>` : ''}${e.extra ? '' : ` <button type="button" class="linkbtn" data-fwd title="An Kollegen weitergeben: zuständig setzen und E-Mail mit allen Briefdaten öffnen">Weiterleiten</button>`}${e.sigreq && e.sigTo && e.status === 'in Arbeit' ? ` <button type="button" class="linkbtn" data-sigrem${SigReq.urgent(e.sigSince || e.savedAt, e.deadline) ? ' data-urgent' : ''} title="${esc(`Erinnerungs-E-Mail an ${e.sigName || e.sigTo} vorbereiten`)}">Erinnern</button>` + jSigBtns(e) : ''}</td></tr>`;
  }).join('') || `<tr><td colspan="11" class="hint" style="padding:18px">${jList.length ? 'Keine Treffer.' : 'Noch leer. Jeder abgelegte Brief wird hier automatisch eingetragen – mit Absender, Betreff, Betrag und Frist.'}</td></tr>`;
  $('#jBody tr.focus')?.scrollIntoView({ block: 'center' });
  // Vorschau behalten, solange die Zeile noch in der Liste steht
  const sel = jSel && [...$('#jBody').rows].find(r => r.dataset.id === jSel);
  if (sel) sel.classList.add('sel'); else { jSel = null; $('#jPrev').hidden = true; }
}
// Status und Zuständig direkt in der Tabelle ändern – mit Zeitstempel, damit im Team die letzte Änderung gilt
async function updateEntry(id, patch) {
  const all = (await journalAll()).map(x => x.id === id ? { ...x, ...patch, upd: updStamp() } : x);
  jList = all; LS.set('journal', all.slice(0, 2000));
  if (!await jWriteDir(all)) status(`Posteingangsbuch: „${JOURNAL_FILE}“ ist gerade gesperrt (in Excel geöffnet?) – die Änderung ist lokal gespeichert.`);
  renderDeadlines(all);
  return all.find(x => x.id === id);
}
$('#jBody').addEventListener('change', async ev => {
  const tr = ev.target.closest('tr[data-id]'); if (!tr) return;
  if (ev.target.matches('[data-st]')) {
    const e = await updateEntry(tr.dataset.id, { status: ev.target.value });
    tr.classList.toggle('done', Journal.isClosed(e)); tr.className = tr.className.replace(/\bst-\S+/, 'st-' + e.status.replace(' ', '-'));
    status(`Status: ${e.status} – ${[e.type, e.sender].filter(Boolean).join(' ')}`);
  } else if (ev.target.matches('[data-tags]')) {
    const cur = jList.find(x => x.id === tr.dataset.id)?.tags || '';
    const e = await updateEntry(tr.dataset.id, { tags: Journal.tagList(cur + ',' + ev.target.value).join(', ') }); jFillFilters(); renderJournal();
    status(e.tags ? `Schlagwörter: ${e.tags}` : 'Schlagwörter entfernt.');
  } else if (ev.target.matches('[data-akte]')) {
    const e = await updateEntry(tr.dataset.id, { akte: ev.target.value.trim() }); jFillFilters();
    status(e.akte ? `Akte: ${e.akte} – ${[e.type, e.sender].filter(Boolean).join(' ')}` : 'Aus der Akte entfernt.');
  } else if (ev.target.matches('[data-as]')) {
    const e = await updateEntry(tr.dataset.id, { assignee: ev.target.value.trim() });
    status(e.assignee ? `Zuständig: ${e.assignee} – ${[e.type, e.sender].filter(Boolean).join(' ')}` : 'Zuständigkeit entfernt.');
  }
});

/* ---------- Team: Namen/Kürzel und E-Mail-Adressen (lokal und, mit Ablage, als pdfmy-Team.json für alle) ---------- */
const TEAM_FILE = 'pdfmy-Team.json';
let team = LS.get('team', {});
async function teamLoad() {
  if (!state.outDir) return team;
  try { team = { ...JSON.parse(await (await (await state.outDir.getFileHandle(TEAM_FILE)).getFile()).text()), ...team }; } catch {}
  return team;
}
async function teamSave() {
  LS.set('team', team);
  if (state.outDir) try { const w = await (await state.outDir.getFileHandle(TEAM_FILE, { create: true })).createWritable(); await w.write(JSON.stringify(team, null, 1)); await w.close(); } catch {}
}
function fillTeam(list = jList) {
  const names = new Set([S.author, ...Object.keys(team), ...list.flatMap(e => [e.by, e.assignee])].map(x => String(x || '').trim()).filter(Boolean));
  $('#teamList').innerHTML = [...names].sort((a, b) => a.localeCompare(b, 'de')).map(n => `<option value="${esc(n)}">${team[n] ? esc(team[n]) : ''}</option>`).join('');
}

/* ---------- Weiterleiten: zuständig setzen + E-Mail mit allen Briefdaten und Ablagepfad ---------- */
let fwdEntry = null;
function openForward(e) {
  fwdEntry = e;
  $('#fwdWhat').textContent = [e.type, e.sender, e.subject].filter(Boolean).join(' · ') || e.file;
  $('#fwdTo').value = e.assignee && !Journal.mine(e, S.author) ? e.assignee : '';
  $('#fwdMail').value = team[$('#fwdTo').value] || ''; $('#fwdNote').value = '';
  $('#fwdErr').textContent = '';
  $('#fwdDlg').showModal(); $('#fwdTo').focus();
}
$('#fwdTo').addEventListener('input', () => { const m = team[$('#fwdTo').value.trim()]; if (m) $('#fwdMail').value = m; });
$('#fwdCancel').onclick = () => $('#fwdDlg').close();
$('#fwdForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  const to = $('#fwdTo').value.trim(), mail = $('#fwdMail').value.trim(), note = $('#fwdNote').value.trim();
  if (!to) { $('#fwdErr').textContent = 'Bitte Namen oder Kürzel angeben.'; return; }
  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { $('#fwdErr').textContent = 'Die E-Mail-Adresse sieht nicht gültig aus.'; return; }
  if (mail && team[to] !== mail) { team[to] = mail; await teamSave(); }
  // Aus dem geöffneten Brief (noch nicht abgelegt): Zuständigkeit für die Ablage vormerken
  const e = fwdEntry.id ? await updateEntry(fwdEntry.id, { assignee: to, status: fwdEntry.status === 'offen' ? 'in Arbeit' : fwdEntry.status })
    : (state.assignee = to, $('#assignee').value = to, { ...fwdEntry, assignee: to });
  $('#fwdDlg').close(); renderJournal(); fillTeam();
  if (mail) {
    const a = document.createElement('a');
    a.href = Journal.forwardMail(e, { to: mail, note, from: S.author, folder: state.outDir?.name || '' }); a.click();
    status(`Weitergeleitet an ${to}: Zuständigkeit gesetzt, E-Mail ist vorbereitet.`);
  } else status(`Zuständig: ${to}. (Mit E-Mail-Adresse öffnet sich zusätzlich eine vorbereitete E-Mail.)`);
});
$('#assignee').addEventListener('input', e => { state.assignee = e.target.value.trim(); });
/* ---------- Akten ---------- */
$('#akte').addEventListener('input', e => { state.akte = e.target.value.trim(); state.akteTouched = true; });
function fillCases(list = jLocal()) {
  const names = [...new Set(list.map(e => String(e.akte || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  $('#caseList').innerHTML = names.map(n => `<option value="${esc(n)}"></option>`).join('');
  return names;
}
window.suggestAkte = () => {
  if (state.akteTouched || !state.pages.length) return;
  const s = Journal.suggestCase(jLocal(), state.meta);
  if (s !== (state.akte || '')) { state.akte = s; $('#akte').value = s; $('#akte').title = s ? 'Vorschlag aus früher abgelegten Briefen (gleiches Aktenzeichen bzw. gleicher Absender)' : ''; }
};
fillCases();
/* ---------- Eigene Felder (Mandant, Projekt …): Namen fürs Büro (mit Ablage als pdfmy-Felder.json für alle), Werte je Brief ---------- */
const FIELDS_FILE = 'pdfmy-Felder.json';
let cfNames = Journal.fieldNames(LS.get('fields', []));
state.cf = state.cf || {};
async function cfLoad() {
  if (state.outDir) try {
    const f = JSON.parse(await (await (await state.outDir.getFileHandle(FIELDS_FILE)).getFile()).text());
    if (Array.isArray(f.names)) { cfNames = Journal.fieldNames(f.names); LS.set('fields', cfNames); }
  } catch {}
  cfRender();
}
async function cfSave(names) {
  cfNames = Journal.fieldNames(names); LS.set('fields', cfNames);
  if (state.outDir) try { const w = await (await state.outDir.getFileHandle(FIELDS_FILE, { create: true })).createWritable(); await w.write(JSON.stringify({ names: cfNames }, null, 1)); await w.close(); } catch {}
  cfRender();
}
function cfRender() {
  const list = jLocal();
  $('#cfBox').innerHTML = cfNames.map((n, i) => `<div class="field"><label for="cf-${i}" translate="no">${esc(n)}</label><input id="cf-${i}" data-cf="${esc(n)}" list="cfl-${i}" autocomplete="off" value="${esc(state.cf?.[n] || '')}"><datalist id="cfl-${i}">${Journal.fieldValues(list, n).slice(0, 30).map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist></div>`).join('');
  $('#cfEdit').textContent = cfNames.length ? 'Eigene Felder ändern …' : 'Eigene Felder festlegen …';
}
window.cfRender = cfRender;
$('#cfBox').addEventListener('input', ev => { const n = ev.target.dataset.cf; if (n == null) return; state.cf = { ...state.cf, [n]: ev.target.value }; state.cfTouched = true; });
// Vorschlag aus früheren Briefen (gleiches Aktenzeichen bzw. gleicher Absender), solange nichts selbst eingetragen wurde
window.suggestFields = () => {
  if (state.cfTouched || !state.pages.length || !cfNames.length) return;
  const s = Journal.suggestFields(jLocal(), state.meta);
  state.cf = Object.fromEntries(cfNames.map(n => [n, s[n] || ''])); cfRender();
};
$('#cfEdit').onclick = () => {
  const ph = ['z. B. Mandant', 'z. B. Projekt', 'z. B. Kostenstelle', '', ''];
  $('#cfNames').innerHTML = [0, 1, 2, 3, 4].map(i => `<div class="field"><label for="cfN${i}">${`Feld ${i + 1}`}</label><input id="cfN${i}" maxlength="30" autocomplete="off" value="${esc(cfNames[i] || '')}" placeholder="${esc(ph[i])}"></div>`).join('');
  $('#cfDlg').showModal(); $('#cfN0').focus();
};
$('#cfCancel').onclick = () => $('#cfDlg').close();
$('#cfForm').onsubmit = async ev => {
  ev.preventDefault();
  await cfSave([0, 1, 2, 3, 4].map(i => $('#cfN' + i).value));
  $('#cfDlg').close();
  status(cfNames.length ? `Eigene Felder: ${cfNames.join(', ')}` : 'Keine eigenen Felder.');
};
cfRender(); cfLoad();
/* ---------- Unterschriftsanfrage per E-Mail (js/sigreq.js): Unterzeichner festlegen, Felder setzen, nacheinander unterschreiben lassen ---------- */
let req = null, reqDoc = -1, reqArm = -1, reqDraft = false, reqHash = '', reqSigned = false, reqStart = 0, reqType = 'sign', reqAudit = false, reqExt = false;
let reqTrack = -1, reqSeen = new Set(), reqFromMe = false;   // reqFromMe: dieser Rechner ist der Absender (für Handlungstipps)   // Person, deren Lesen gerade festgehalten wird, und angesehene Seiten
const RQ_ICON = { sign: '✍', initials: '✍', date: '📅', name: '👤', text: '✎', check: '☑' };
/* Wer unterschreibt auf diesem Gerät? Nacheinander: die nächste Person (wie bisher). Gleichzeitige Stufe (app-v247): die Person, die sich
   gemeldet hat („Ich bin …“, reqWho) bzw. deren Adresse zu diesem Gerät passt; beim Absender nur er selbst, falls er in der Stufe steht. */
let reqWho = -1, reqPar = null;   // reqPar: Zwischenstand beim Absender { g, have: [Index], miss: [Index] }
function reqMine() {
  if (!req || reqDraft) return -1;
  const o = SigReq.open(req); if (!o.length) return -1;
  if (o.length === 1 && !SigReq.together(req, o[0])) return o[0];
  if (reqHere) return o[0];
  if (o.includes(reqWho)) return reqWho;
  if (reqFromMe) { const k = o.find(j => req.signers[j].email === req.requester.email); return k == null || reqPar?.have.includes(k) ? -1 : k; }   // eigene Fassung schon gemerkt → zusammenführen statt erneut unterschreiben
  return o.length === 1 ? o[0] : -1;
}
/* Signatur-Paket (app-v243): reqPw = Zugangscode dieser Anfrage (nur im Speicher; beim Absender zusätzlich im Posteingangsbuch),
   reqHere = Vor-Ort-Modus (Gerät wird weitergereicht), reqPin = PIN zum Zurückholen, reqWantIcs = Kalender-Erinnerungen beim Senden */
let reqPw = '', reqHere = false, reqPin = '', reqWantIcs = false;
// Anlagen der unterschreibenden Person (app-v246): SHA-256 → { name, bytes, mime } – reisen beim Weitersenden als Anlage in der PDF mit
const reqAttNew = new Map();
let reqHereOnly = false;   // Anfrage nur für „Vor Ort“ angelegt (app-v407): ohne E-Mail-Adressen, kein Versand
window.reqReset = () => { reqHereOnly = false; reqWho = -1; reqPar = null; reqAttNew.clear(); reqPw = ''; reqHere = false; reqPin = ''; reqFromMe = false; reqConfirmed = false; reqTrack = -1; reqSeen = new Set(); req = null; reqDoc = -1; reqArm = -1; reqDraft = false; reqHash = ''; reqSigned = false; reqExt = false; reqBytes = null; reqBase = null; reqIsSealed = false; renderReqBar(); };
const RQ_PAR = 'Gleichzeitig mit der vorherigen Person';
/* Sprache je Person (P2, app-v379): E-Mail, Frist-Termin und Erinnerung gehen in dieser Sprache hinaus; leer = Sprache der Oberfläche.
   Das Prüfprotokoll bleibt in der Sprache des Absenders. Sprachnamen in Eigenbezeichnung (nicht übersetzen). */
function reqLangSel(cur = '') {
  const opts = I18N.LANGS.slice().sort((a, b) => a.name.localeCompare(b.name, 'de')).map(l => `<option value="${l.code}" lang="${l.code}" translate="no"${l.code === cur ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
  return `<select data-rl class="reqlang" aria-label="${esc(I18N.t('Sprache der E-Mail an diese Person'))}" title="${esc(I18N.t('Sprache der E-Mail an diese Person'))}"><option value="">${esc(I18N.t('Sprache: wie ich'))}</option>${opts}</select>`;
}
// Zeile je Person; ab der zweiten „gleichzeitig mit der vorherigen Person“ (Stufen, app-v247). s.par aus Vorlagen, s.g aus einer Anfrage im Entwurf
function reqRow(s = {}, i = 0, all = []) {
  const par = s.par || (i > 0 && Number.isInteger(s.g) && s.g === all[i - 1]?.g);
  return `<div class="reqrow"><b>${i + 1}.</b><input data-rn aria-label="Name" placeholder="Name" list="teamList" autocomplete="off" value="${esc(s.name || '')}"><input data-rm type="email" aria-label="E-Mail-Adresse" placeholder="E-Mail-Adresse" value="${esc(s.email || '')}">${reqLangSel(s.lang)}<button type="button" class="linkbtn" data-rdel aria-label="Person entfernen" title="Person entfernen">✕</button><label class="reqpar" translate="no"><input type="checkbox" data-rp${par ? ' checked' : ''}> ${esc(I18N.t(RQ_PAR))}</label></div>`;
}
// Nummern zeigen die Stufe: gleichzeitige Personen tragen dieselbe Nummer; die erste Zeile hat keinen Haken
function reqRenumber() {
  let g = 0; [...$('#reqRows').children].forEach((r, i) => {
    const cb = r.querySelector('[data-rp]'); r.querySelector('.reqpar').hidden = i === 0; if (i === 0) cb.checked = false;
    if (i > 0 && !cb.checked) g++; r.querySelector('b').textContent = `${g + 1}.`; r.classList.toggle('par', i > 0 && cb.checked);
  });
}
$('#btnSigReq').onclick = () => {
  if (!state.pages.length) return status('Zuerst ein Dokument öffnen, das unterschrieben werden soll.');
  const cur = reqDraft && req ? req : null;
  $('#reqTitle').value = cur?.title || state.meta?.subject || filename().replace(/\.pdf$/i, '');
  $('#reqRows').innerHTML = (cur?.signers.length ? cur.signers : [{}]).map(reqRow).join(''); reqRenumber();
  $('#reqMe').value = cur?.requester.name || S.author || ''; $('#reqMeMail').value = cur?.requester.email || LS.get('reqMail', '') || team[S.author] || '';
  $('#reqMsg').value = cur?.message || ''; $('#reqDue').value = cur?.due || ''; $('#reqCc').value = (cur?.cc || []).join(', '); $('#reqErr').textContent = '';
  reqTplFill(cur ? '' : null);
  $('#reqHereMode').checked = !!cur && reqHereOnly;
  $('#reqSerial').checked = !!cur?.serial; $('#reqList').value = cur?.serial ? cur.serial.map(s => `${s.name}; ${s.email}`).join('\n') : ''; reqSerialUi();
  // Mehr: Gültigkeit, Zugangscode, Zahlung (Empfänger und IBAN wie beim GiroCode-Stempel vorbelegt), Kalender
  const g = LS.get('qrGiro', {}) || {};
  $('#reqExp').value = cur?.expires || ''; $('#reqAttach').value = cur?.attach || ''; $('#reqLock').checked = !!cur?.lock; $('#reqIcs').checked = cur ? reqWantIcs : true; $('#reqPara').checked = !!LS.get('reqPara', false);
  $('#reqPay').checked = !!cur?.pay; $('#reqPayAmt').value = cur?.pay?.amount != null ? SigReq.money(cur.pay.amount).replace(/\s*€$/, '') : '';
  $('#reqPayName').value = cur?.pay?.name || g.name || S.ownName || ''; $('#reqPayIban').value = cur?.pay ? SigReq.ibanFmt(cur.pay.iban) : g.iban || ''; $('#reqPayPurp').value = cur?.pay?.purpose || '';
  $('#reqPayBox').hidden = !$('#reqPay').checked; $('#reqMore').open = !!(cur?.expires || cur?.lock || cur?.pay);
  $('#reqDlg').showModal(); $('#reqRows input').focus();
};
$('#reqPay').onchange = () => { $('#reqPayBox').hidden = !$('#reqPay').checked; if ($('#reqPay').checked && !$('#reqPayPurp').value) $('#reqPayPurp').value = $('#reqTitle').value.slice(0, 140); };
// Serienversand: Empfängerliste statt Reihenfolge
function reqSerialUi() {
  const on = $('#reqSerial').checked; $('#reqSerialBox').hidden = !on; document.querySelector('#reqDlg .reqsig').hidden = on;
  if (!on) { $('#reqListInfo').textContent = ''; return; }
  const { list, bad } = SigReq.recipients($('#reqList').value);
  $('#reqListInfo').textContent = !$('#reqList').value.trim() ? '' : `${list.length} Empfänger erkannt${bad.length ? ` · ${bad.length} Zeile(n) ohne gültige E-Mail-Adresse: ${bad.slice(0, 3).join(' | ')}` : ''}`;
}
$('#reqSerial').onchange = reqSerialUi;
$('#reqList').addEventListener('input', reqSerialUi);
$('#reqListFile').onclick = () => $('#reqListIn').click();
// CSV als Text: UTF-8, sonst Windows-1252 (Sparkassen- und ältere Excel-Exporte – sonst zerfallen Umlaute im Namensabgleich)
async function csvText(f) {
  const raw = new Uint8Array(await f.arrayBuffer());
  try { return new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { return new TextDecoder('windows-1252').decode(raw); }
}
$('#reqListIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const raw = new Uint8Array(await f.arrayBuffer());
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { t = new TextDecoder('windows-1252').decode(raw); }   // ältere Excel-CSV
  $('#reqList').value = t; reqSerialUi();
};
// Vorlagen für wiederkehrende Dokumente (Personen, Felder, Nachricht, Frist in Tagen) – nur auf diesem Gerät
const reqTpls = () => LS.get('reqTpl', []);
function reqTplFill(sel) {
  const list = reqTpls(); $('#reqTplRow').hidden = !list.length;
  $('#reqTpl').innerHTML = '<option value="">– keine –</option>' + list.map((t, i) => `<option value="${i}" translate="no">${esc(t.name)}</option>`).join('');
  $('#reqTpl').value = sel ?? ''; $('#reqTplDel').hidden = $('#reqTplOut').hidden = !$('#reqTpl').value;
}
// Vorlage als Datei weitergeben und übernehmen (P8, app-v380) – ohne Konto: die Datei per E-Mail, USB-Stick oder gemeinsamem Laufwerk
$('#reqTplOut').onclick = () => {
  const t = reqTpls()[+$('#reqTpl').value]; if (!t) return;
  download(new TextEncoder().encode(SigReq.templateFile(t)), `PDFMy-Vorlage – ${t.name.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}.json`, 'application/json');
  status(`Vorlage „${t.name}“ als Datei gespeichert – weitergeben und dort mit „Vorlage aus Datei übernehmen …“ einlesen.`);
};
$('#reqTplIn').onclick = () => $('#reqTplFile').click();
$('#reqTplFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const t = f.size < 2e6 ? SigReq.parseTemplate(await f.text()) : null;
  if (!t) { $('#reqErr').textContent = I18N.t('Diese Datei ist keine PDFMy-Vorlage für Unterschriftsanfragen.'); return; }
  const list = reqTpls().filter(x => x.name.toLowerCase() !== t.name.toLowerCase());
  LS.set('reqTpl', [t, ...list].slice(0, 30)); reqTplFill('0'); $('#reqTpl').onchange();
  status(`Vorlage „${t.name}“ übernommen – Personen, Felder, Nachricht und Frist sind eingetragen.`);
};
$('#reqTpl').onchange = () => {
  const t = reqTpls()[+$('#reqTpl').value]; $('#reqTplDel').hidden = !t; if (!t) return;
  $('#reqTitle').value = t.title || $('#reqTitle').value; $('#reqMsg').value = t.message || '';
  $('#reqDue').value = SigReq.dueIn(t.days); $('#reqCc').value = (t.cc || []).join(', ');
  $('#reqRows').innerHTML = (t.signers.length ? t.signers : [{}]).map(reqRow).join(''); reqRenumber();
};
$('#reqTplDel').onclick = () => {
  const i = +$('#reqTpl').value, t = reqTpls()[i]; if (!t || !confirm(`Vorlage „${t.name}“ löschen?`)) return;
  LS.set('reqTpl', reqTpls().filter((x, k) => k !== i)); reqTplFill(''); status(`Vorlage „${t.name}“ gelöscht.`);
};
function reqTplSave() {
  if (!req?.fields.length) return status('Zuerst Felder setzen – die Vorlage speichert Personen, Felder, Nachricht und Frist.');
  const name = (prompt('Name der Vorlage (z. B. Mietvertrag, Arbeitsvertrag)', req.title) || '').trim(); if (!name) return;
  const pages = docPages(), t = SigReq.template(req, name, f => pages.indexOf(f.pg));
  const list = reqTpls().filter(x => x.name.toLowerCase() !== t.name.toLowerCase());
  LS.set('reqTpl', [t, ...list].slice(0, 30));
  status(`Vorlage „${t.name}“ gespeichert – beim nächsten „Zur Unterschrift senden …“ oben auswählbar.`);
}
$('#reqAdd').onclick = () => { if ($('#reqRows').children.length >= 10) return; $('#reqRows').insertAdjacentHTML('beforeend', reqRow({}, $('#reqRows').children.length)); reqRenumber(); $('#reqRows').lastElementChild.querySelector('input').focus(); };
$('#reqRows').addEventListener('change', ev => { if (ev.target.matches('[data-rp]')) reqRenumber(); });
$('#reqRows').addEventListener('click', ev => { if (!ev.target.closest('[data-rdel]')) return; ev.target.closest('.reqrow').remove(); if (!$('#reqRows').children.length) $('#reqRows').innerHTML = reqRow({}, 0); reqRenumber(); });
// Name aus dem Team gewählt → E-Mail-Adresse ergänzen
$('#reqRows').addEventListener('change', ev => { if (!ev.target.matches('[data-rn]')) return; const m = ev.target.parentElement.querySelector('[data-rm]'); if (!m.value && team[ev.target.value.trim()]) m.value = team[ev.target.value.trim()]; });
$('#reqCancel').onclick = () => $('#reqDlg').close();
$('#reqForm').onsubmit = ev => {
  ev.preventDefault();
  const serial = $('#reqSerial').checked ? SigReq.recipients($('#reqList').value).list : null;
  if (serial && !serial.length) { $('#reqErr').textContent = 'Bitte mindestens einen Empfänger mit E-Mail-Adresse eintragen.'; return; }
  const signers = serial ? [serial[0]] : [...$('#reqRows').children].map((r, i) => ({ name: r.querySelector('[data-rn]').value, email: r.querySelector('[data-rm]').value, lang: r.querySelector('[data-rl]').value, par: i > 0 && r.querySelector('[data-rp]').checked }));
  let pay = null;
  if ($('#reqPay').checked) {
    try { const e = QrStempel.epc({ name: $('#reqPayName').value, iban: $('#reqPayIban').value, amount: $('#reqPayAmt').value, purpose: $('#reqPayPurp').value }); pay = { name: $('#reqPayName').value, iban: e.iban, amount: e.amount, purpose: $('#reqPayPurp').value }; }
    catch (e) { $('#reqMore').open = true; $('#reqErr').textContent = I18N.t('Zahlung anfordern:') + ' ' + I18N.t(e.message); return; }
  }
  if (serial && $('#reqLock').checked) { $('#reqMore').open = true; $('#reqErr').textContent = 'Der Zugangscode ist beim Serienversand nicht möglich – bitte einzeln senden oder den Haken entfernen.'; return; }
  const r = SigReq.create({ title: $('#reqTitle').value, requester: { name: $('#reqMe').value, email: $('#reqMeMail').value }, signers, message: $('#reqMsg').value, due: $('#reqDue').value, cc: $('#reqCc').value, id: reqDraft && req ? req.id : undefined,
    expires: $('#reqExp').value, lock: $('#reqLock').checked, pay, attach: $('#reqAttach').value });
  const here = !serial && $('#reqHereMode').checked;
  const pr = SigReq.problems(r, new Date(), { here }); if (pr.length) { $('#reqErr').textContent = pr.join(' '); return; }
  reqWantIcs = !here && $('#reqIcs').checked;
  // Felder behalten, soweit die Person noch dabei ist (vor Ort ohne Adresse: über den Namen)
  if (reqDraft && req) r.fields = req.fields.map(f => { const o = req.signers[f.s]; return { ...f, s: r.signers.findIndex(s => o && (s.email && o.email ? s.email === o.email : s.name === o.name)) }; }).filter(f => f.s >= 0);
  // Vorlage gewählt: ihre Felder übernehmen (Seiten, die es im Dokument nicht gibt, entfallen; Personen über die Reihenfolge)
  const tpl = reqTpls()[+$('#reqTpl').value];
  if (tpl && !r.fields.length) { const pages = docPages(); r.fields = tpl.fields.filter(f => f.page < pages.length && f.s < r.signers.length).map(f => ({ ...f, v: '', pg: pages[f.page] })); }
  if (serial) r.serial = serial;   // Felder werden für die erste Person gesetzt und für alle übernommen
  req = r; reqDraft = true; reqDoc = -1; reqFromMe = true; reqHereOnly = here; if (r.requester.email) LS.set('reqMail', r.requester.email);
  $('#reqDlg').close();
  const para = $('#reqPara').checked; LS.set('reqPara', para);
  reqSuggest().then(n => {
    // Kürzel (Paraphe) auf jeder Seite (app-v405): je Person unten rechts, außer auf Seiten mit ihrer Unterschrift
    if (para) { const pages = docPages(); for (const f of SigReq.paraphs(req.fields.map(f => ({ ...f, page: pages.indexOf(f.pg) })), pages.length, req.signers.length)) req.fields.push({ ...f, v: '', pg: pages[f.page] }); }
    reqArm = SigReq.noSign(req)[0] ?? -1;   // Kürzel und Datum ersetzen keine Unterschrift (app-v407)
    renderReqBar(); renderAnns();
    if (here && reqArm < 0) toast('Felder prüfen, dann „Vor Ort unterschreiben lassen …“ – PDFMy führt jede Person durch ihre Felder.', 8000);
    else if (tpl && req.fields.length) toast(`Felder aus der Vorlage „${tpl.name}“ übernommen – bitte prüfen, dann „Senden …“.`, 8000);
    else if (n) toast(`${n} Felder an erkannten Unterschriftsstellen vorgeschlagen – bitte prüfen. Ein Klick auf den Namen im Feld ordnet es einer anderen Person zu.`, 9000);
    else if (reqArm >= 0) toast(`Jetzt auf die Stelle klicken, an der ${req.signers[reqArm].name} unterschreiben soll.`, 7000);
  });
};
// Erkannte Unterschrifts- und Datumsstellen („Unterschrift …“, „Ort, Datum“) als Felder vorschlagen
async function reqSuggest() {
  if (req.fields.length) return 0;
  const pages = docPages(), spots = [];
  try {
    for (const [i, p] of pages.entries()) { await spotsFor(p); for (const s of p.signSpots || []) spots.push({ ...s, page: i }); }
  } catch (e) { console.warn('Feldvorschläge', e); return 0; }
  const sg = SigReq.suggest(spots, req.signers.length);
  for (const f of sg) req.fields.push({ ...f, pg: pages[f.page] });
  return sg.length;
}
// Klick auf die Seite: Feld für die gewählte Person setzen (Größe einer Unterschriftszeile)
window.reqPlaceClick = (p, s) => {
  if (!req || !reqDraft || reqArm < 0) return false;
  const t = reqType; let [w, h] = SigReq.SIZE[t]; if (t === 'check') h = w * (p.w || 1) / (p.h || 1.414);
  let label = '';
  let opts = [];
  if (t === 'text') {
    label = (prompt('Was soll die Person hier eintragen? (z. B. Anschrift, IBAN)', '') || '').trim(); if (!label) return true;
    // Auswahl (P5): feste Werte, mit Semikolon getrennt – leer = freie Eingabe (IBAN, E-Mail, PLZ, Datum, Betrag prüft PDFMy dann am Format)
    opts = SigReq.cleanOpts(prompt('Feste Auswahl? Werte mit Semikolon trennen, z. B. „Ja; Nein“ oder „Mitglied; Fördermitglied“. Leer lassen für freie Eingabe.', '') || '');
  }
  if (t === 'check') { label = (prompt('Text zum Ankreuzen (z. B. „Ich habe die AGB gelesen“)', '') || '').trim(); if (!label) return true; }
  req.fields.push({ s: reqArm, t, label, ...(opts.length ? { opts } : {}), v: '', pg: p, x: clamp(s.x - w / 2, 0, 1 - w), y: clamp(s.y - h / 2, 0, 1 - h), w, h });
  const nxt = t === 'sign' ? SigReq.noSign(req)[0] ?? -1 : reqArm;   // nach einer Unterschrift weiter zur nächsten Person ohne Feld
  reqArm = nxt;
  renderAnns(); renderReqBar();
  const msg = nxt >= 0 ? `Feld gesetzt. Jetzt die Stelle für ${req.signers[nxt].name} anklicken.` : 'Alle Felder gesetzt. Weitere Felder über die Namen in der Leiste, dann „Senden …“.';
  status(msg); toast(msg, 5000);
  return true;
};
window.reqRender = (ov, p) => {
  if (!req) return;
  const mine = reqMine();
  req.fields.forEach((f, k) => {
    if (f.pg !== p) return;
    const sg = req.signers[f.s]; if (!sg || (!reqDraft && sg.status === SigReq.DONE)) return;
    const t = f.t || 'sign', el = document.createElement('div'); el.className = 'reqf' + (f.s === mine ? ' mine' : ''); placeEl(el, f); el.dataset.rfk = k;
    const lb = document.createElement('span'); lb.className = 'rfl'; lb.setAttribute('translate', 'no');
    lb.textContent = `${RQ_ICON[t]} ${t === 'sign' ? '' : (f.label || SigReq.TYPES[t]) + ' – '}${sg.name}`;
    if (reqDraft) { lb.dataset.rfcycle = k; lb.title = 'Klick: anderer Person zuordnen'; }
    if (f.s === mine && !reqSigned && t === 'text' && f.opts?.length) { el.insertAdjacentHTML('beforeend', `<select data-rfval="${k}" aria-label="${esc(f.label || 'Text')}" translate="no"><option value="">${esc(f.label || '')} …</option>${f.opts.map(o => `<option${o === f.v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`); el.title = f.label || ''; }
    else if (f.s === mine && !reqSigned && t === 'text') { const im = { iban: 'text', email: 'email', plz: 'numeric', zahl: 'decimal' }[SigReq.fmtOf(f)] || 'text'; el.insertAdjacentHTML('beforeend', `<input type="text" inputmode="${im}" data-rfval="${k}" aria-label="${esc(f.label || 'Text')}" placeholder="${esc(f.label || '')}" value="${esc(f.v || '')}">`); el.title = f.label || ''; }
    else if (f.s === mine && !reqSigned && t === 'check') el.insertAdjacentHTML('beforeend', `<label translate="no"><input type="checkbox" data-rfchk="${k}"${f.v ? ' checked' : ''}> ${esc(f.label || '')}</label>`);
    else el.append(lb);
    if (reqDraft) el.insertAdjacentHTML('beforeend', `<button type="button" data-rfdel="${k}" aria-label="Feld entfernen" title="Feld entfernen">✕</button>`);
    else if (f.s === mine && !reqSigned && t === 'sign') el.insertAdjacentHTML('beforeend', '<button type="button" data-rsign>Hier unterschreiben</button>');
    ov.append(el);
  });
};
// Eingaben der Person in Text- und Ankreuzfeldern merken (überleben das Neuzeichnen)
// Geführtes Ausfüllen: Felder der Person in Lesereihenfolge (Seite, von oben nach unten, links nach rechts); zuerst offene Pflichtangaben
const reqMyFields = () => { const i = reqMine(); return i < 0 ? [] : req.fields.map((f, k) => ({ f, k })).filter(x => x.f.s === i && x.f.pg).sort((a, b) => reqIdx(a.f) - reqIdx(b.f) || a.f.y - b.f.y || a.f.x - b.f.x); };
let reqCursor = -1;
function reqNextField() {
  const list = reqMyFields(); if (!list.length) return;
  const open = list.filter(x => x.f.t === 'text' && !String(x.f.v || '').trim());
  const pick = open.length ? open.find(x => list.indexOf(x) > reqCursor) || open[0] : list[(reqCursor + 1) % list.length];
  reqCursor = list.indexOf(pick); reqGoto(pick.f); renderAnns();
  setTimeout(() => {
    const el = document.querySelector(`#overlay [data-rfk="${pick.k}"]`); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); (el.querySelector('input') || el.querySelector('button'))?.focus({ preventScroll: true });
  }, 80);
  status(`Feld ${reqCursor + 1} von ${list.length}: ${pick.f.label || SigReq.TYPES[pick.f.t || 'sign']}`);
}
// Enter in einem Textfeld: weiter zum nächsten Feld
$('#overlay').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches?.('[data-rfval]') && req) { ev.preventDefault(); reqNextField(); } });
$('#overlay').addEventListener('input', ev => { const k = ev.target.dataset.rfval ?? ev.target.dataset.rfchk; if (k == null || !req) return; req.fields[+k].v = ev.target.type === 'checkbox' ? (ev.target.checked ? 'ja' : '') : ev.target.value; renderReqBar(); });
$('#overlay').addEventListener('change', ev => { if (ev.target.dataset.rfchk != null && req) req.fields[+ev.target.dataset.rfchk].v = ev.target.checked ? 'ja' : ''; });
$('#overlay').addEventListener('click', ev => {
  const d = ev.target.closest('[data-rfdel]'); if (d && req) { req.fields.splice(+d.dataset.rfdel, 1); renderAnns(); renderReqBar(); return; }
  const c = ev.target.closest('[data-rfcycle]'); if (c && req && reqDraft) { const f = req.fields[+c.dataset.rfcycle]; f.s = (f.s + 1) % req.signers.length; renderAnns(); renderReqBar(); status(`Feld gehört jetzt zu ${req.signers[f.s].name}.`); return; }
  if (ev.target.closest('[data-rsign]')) reqSignNow();
});
const reqIdx = f => state.pages.indexOf(f.pg);
function reqGoto(f) { const i = reqIdx(f); if (i >= 0 && i !== state.sel) { state.sel = i; refresh(); } }
// Unterschrift in alle Felder der Person setzen, die gerade dran ist
async function reqSignNow() {
  const i = reqMine(); if (i < 0) return;
  const mine = req.fields.filter(f => f.s === i && f.pg); if (!mine.length) return status('Für Sie ist in diesem Dokument kein Unterschriftsfeld gesetzt.');
  const miss = SigReq.missing(req, i).filter(f => f.pg);
  if (miss.length) { reqGoto(miss[0]); renderAnns(); document.querySelector(`#overlay [data-rfval="${req.fields.indexOf(miss[0])}"]`)?.focus(); return status(`Bitte zuerst ausfüllen: ${miss.map(f => f.label || 'Text').join(', ')}.`); }
  // Formatprüfung (P5): falsche IBAN, E-Mail, PLZ, Datum oder Zahl – vor dem Unterschreiben, nicht erst beim Empfänger
  const bad = SigReq.invalid(req, i).filter(f => f.pg);
  if (bad.length) { const f = bad[0]; reqGoto(f); renderAnns(); document.querySelector(`#overlay [data-rfval="${req.fields.indexOf(f)}"]`)?.focus(); return status(`„${f.label || 'Text'}“: Bitte ${I18N.t(SigReq.fmtHint(f))} eintragen.`); }
  // gezeichnete Unterschrift bzw. Kürzel holen (gespeichert oder neu zeichnen).
  // Vor Ort: immer neu zeichnen lassen – die gespeicherte Unterschrift des Absenders darf hier nie erscheinen und bleibt unverändert.
  const own = reqHere ? { sigs: state.sigs, signature: state.signature } : null;
  if (own) { state.sigs = {}; state.signature = null; window.sigGuest = req.signers[i].name || ' '; }
  const need = k => mine.some(f => (f.t || 'sign') === k) && !state.sigs[k] ? new Promise(res => {
    reqGoto(mine.find(f => (f.t || 'sign') === k)); openSign(() => res(true), k, { lock: true, name: req.signers[i].name });   // Art fest, Name vorbelegt (app-v407)
    $('#signDlg').addEventListener('close', () => setTimeout(() => res(false), 0), { once: true });   // abgebrochen
  }) : Promise.resolve(true);
  let ok;
  try { ok = await need('sign') && await need('initials'); }
  finally { if (own) { window.reqGuestSigs = state.sigs; state.sigs = own.sigs; state.signature = own.signature; window.sigGuest = null; } }
  if (!ok) return status('Unterschrift abgebrochen.');
  const sigs = own ? window.reqGuestSigs : state.sigs;
  const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  for (const f of mine) {
    const p = f.pg, t = f.t || 'sign'; pushUndo(p);
    if (t === 'sign' || t === 'initials') {
      const src = sigs[t]; if (!src) continue;
      if (SigReq.together(req, i) && !reqHere) f.img = src;   // gleichzeitige Stufe: Bild reist in der Anfrage mit – der Absender führt zusammen
      await reqDrawSig(f, src);
      if (t === 'sign' && !mine.some(x => x.t === 'date')) await reqAutoDate(f, today);   // „Paderborn, ____“ über oder neben der Unterschrift
      continue;
    }
    const text = t === 'date' ? (f.place && reqPlace() ? `${reqPlace()}, ${today}` : today) : t === 'name' ? req.signers[i].name : t === 'check' ? (f.v ? '✓' : '') : String(f.v || '').trim();
    if (t === 'date' || t === 'name') f.v = text;
    reqDrawText(f, text);
  }
  window.reqGuestSigs = null;
  reqSigned = true; state.dirty = true; reqGoto(mine[0]); renderAnns(); renderReqBar();
  const done = reqHere ? 'Unterschrift gesetzt. Jetzt „Fertig – Gerät zurückgeben“.' : 'Unterschrift gesetzt. Jetzt „Unterschrieben – weitersenden“.';
  status(done); toast(I18N.t(done), 7000);   // geführt (app-v405): nächster Schritt deutlich sichtbar
  setTimeout(() => $('#reqBtns [data-rq="fwd"], #reqBtns [data-rq="herefin"]')?.focus(), 100);
}
// Unterschriftsbild bzw. Text in ein Feld setzen – beim Unterschreiben und beim Zusammenführen gleichzeitiger Unterschriften
async function reqDrawSig(f, src) {
  const p = f.pg, im = new Image(); im.src = src; await im.decode();
  const ar = im.height / im.width; let w = f.w, h = w * ar * p.w / p.h;
  if (h > f.h) { h = f.h; w = h / (ar * p.w / p.h); }
  p.annots.push({ id: ++uid, type: 'sign', kind: f.t || 'sign', img: src, ar, x: f.x + (f.w - w) / 2, y: f.y + f.h - h, w, h }); reqSignedIds.add(uid);
}
/* Datum automatisch (app-v404): Hat die Anfrage kein Datumsfeld, trägt PDFMy das heutige Datum an der erkannten Datumsstelle
   („Ort, Datum ____“ oder vorgedruckter Ort „Paderborn, ____“) derselben Spalte ein – darüber (bis knapp 2 Zeilenhöhen Abstand
   über dem Unterschriftsfeld) oder in derselben Zeile. Andere Spalten (Gegenpartei) bleiben unberührt. */
async function reqAutoDate(f, today) {
  const p = f.pg; let spots;
  try { spots = await spotsFor(p); } catch { return; }
  const over = s => s.x < f.x + f.w + 0.03 && s.x + s.w > f.x - 0.03;
  const gap = s => f.y - (s.y + s.h);   // positiv: Linie liegt über dem Feld
  const s = (spots || []).filter(s => s.kind === 'date' && over(s) && !spotDone(p, s) && gap(s) < 0.16 && gap(s) > -(f.h + 0.03))
    .filter(s => !(req?.fields || []).some(o => o.pg === p && o.t === 'date' && Math.abs(o.x - s.x) < 0.05 && Math.abs(o.y + o.h - s.y - s.h) < 0.03))
    .sort((a, b) => Math.abs(gap(a)) - Math.abs(gap(b)))[0];
  if (!s) return;
  const [, h] = SigReq.SIZE.date, at = o => Math.max(0, (o.line ? o.y + o.h * 0.9 : o.y + o.h) - h);
  // eigenes Feld „Ort“ in derselben Zeile (app-v405): gespeicherten Ort dort einsetzen, sonst „Ort, Datum“ auf eine Linie
  const pl = spots.find(o => o.kind === 'place' && Math.abs(o.y - s.y) < 0.02 && !spotDone(p, o));
  if (pl && reqPlace()) reqDrawText({ pg: p, t: 'text', x: pl.x, y: at(pl), w: pl.w, h }, reqPlace());
  reqDrawText({ pg: p, t: 'date', x: s.x, y: at(s), w: s.w, h }, s.place && !pl && reqPlace() ? `${reqPlace()}, ${today}` : today);
}
/* Ort für „Ort, Datum“ (app-v405): derselbe gespeicherte Ort wie beim Werkzeug „Unterschreiben“ (Einstellung „Ort“);
   fehlt er, einmal fragen und merken – Abbrechen setzt nur das Datum. */
let reqPlaceAsked = false;
function reqPlace() {
  let v = String(LS.get('signPlace', '') || '').trim();
  if (!v && !reqPlaceAsked) {
    reqPlaceAsked = true;
    v = (prompt(I18N.t('Ort für Ihre Unterschriften (wird gespeichert):'), '') || '').trim().slice(0, 60);
    if (v) LS.set('signPlace', v);
  }
  return v;
}
function reqDrawText(f, text) {
  if (!text) return;
  const p = f.pg, t = f.t, asp = (p.w || 1) / (p.h || 1.414), fs = Math.min(0.016, f.h / asp * (t === 'check' ? 0.95 : 0.72));
  p.annots.push({ id: ++uid, type: 'text', x: f.x + (t === 'check' ? f.w * 0.15 : 0.004), y: f.y + Math.max(0, f.h - fs * asp * 1.2), w: 0, h: 0, text, fs, color: '#1B1D23' }); reqSignedIds.add(uid);
}
// Als eingebettete Datei (lesbar in jedem PDF-Programm unter „Anlagen“); pdf.js liefert eigene Info-Einträge nicht zuverlässig
window.reqInfo = async (out, pages, when = new Date()) => {
  if (!req) return;
  if (reqAudit) await reqAuditPage(out);
  try { await reqFormFields(out, pages); } catch (e) { console.warn('Formularfelder der Unterschriftsanfrage:', e); }
  for (const a of reqAttNew.values()) await out.attach(a.bytes, a.name, { mimeType: a.mime || 'application/octet-stream', description: a.who ? `Anlage von ${a.who} (Unterschriftsanfrage)` : 'Anlage (Unterschriftsanfrage)', creationDate: when, modificationDate: when });
  await out.attach(new TextEncoder().encode(SigReq.serialize(req, f => pages.indexOf(f.pg))), SigReq.FILE, { mimeType: 'application/json', description: 'PDFMy – Unterschriftsanfrage (Unterzeichner, Felder, Protokoll)', creationDate: when, modificationDate: when });
};
// Echte PDF-Formularfelder für die Person, die dran ist: So kann sie auch in Adobe Acrobat Reader, Vorschau (Mac) oder Edge
// ausfüllen und unterschreiben. Felder der empfangenen Fassung (beim Kopieren der Seiten mitgekommen) werden vorher entfernt.
async function reqFormFields(out, pages) {
  const L = PDFLib, N = n => L.PDFName.of(n), ctx = out.context, outPages = out.getPages(), hex = t => L.PDFHexString.fromText(t);
  for (const pg of outPages) {
    const an = pg.node.lookup(N('Annots')); if (!(an instanceof L.PDFArray)) continue;
    for (let k = an.size() - 1; k >= 0; k--) { const d = an.lookup(k), t = d instanceof L.PDFDict ? d.lookup(N('T')) : null; if (t?.decodeText && /^pdfmy_/.test(t.decodeText())) an.remove(k); }
  }
  // … und aus dem Formularverzeichnis (beim Anhängen an die empfangene Fassung bleibt es sonst bestehen)
  const af = out.catalog.lookup(N('AcroForm')), flds = af instanceof L.PDFDict ? af.lookup(N('Fields')) : null;
  if (flds instanceof L.PDFArray) for (let k = flds.size() - 1; k >= 0; k--) { const d = flds.lookup(k), t = d instanceof L.PDFDict ? d.lookup(N('T')) : null; if (t?.decodeText && /^pdfmy_/.test(t.decodeText())) flds.remove(k); }
  const o = SigReq.open(req); if (!o.length) return;   // gleichzeitige Stufe: Felder aller offenen Personen der Stufe
  const mine = req.fields.map((f, k) => ({ f, k })).filter(({ f }) => o.includes(f.s) && pages.indexOf(f.pg) >= 0); if (!mine.length) return;
  const form = out.getForm(), helv = await out.embedFont(L.StandardFonts.Helvetica), red = [0.78, 0.06, 0.18];
  for (const { f, k } of mine) {
    const who = req.signers[f.s].name;
    const page = outPages[pages.indexOf(f.pg)], mb = page.getMediaBox(), W = mb.width, H = mb.height, t = f.t || 'sign', name = SigReq.formName(req, k);
    const box = { x: mb.x + f.x * W, y: mb.y + H - (f.y + f.h) * H, width: f.w * W, height: f.h * H, borderWidth: 0.75, borderColor: L.rgb(...red), backgroundColor: L.rgb(1, 0.95, 0.95) };
    const tip = `${f.label || SigReq.TYPES[t]} – ${who}`;
    if (t === 'sign' || t === 'initials') {   // Signaturfeld: Klick darauf signiert in Acrobat Reader & Co.
      const ref = ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Widget', FT: 'Sig', Rect: [box.x, box.y, box.x + box.width, box.y + box.height], T: hex(name), TU: hex(tip), F: 4, P: page.ref, MK: ctx.obj({ BC: red, BG: [1, 0.95, 0.95] }) }));
      page.node.addAnnot(ref); form.acroForm.addField(ref); continue;
    }
    let fld;
    if (t === 'check') { const sz = Math.min(box.width, box.height); fld = form.createCheckBox(name); fld.addToPage(page, { ...box, width: sz, height: sz }); if (f.v) fld.check(); }
    else { fld = form.createTextField(name); if (t === 'date') fld.setMaxLength(10); const v = t === 'name' ? who : f.v; if (v) fld.setText(String(v)); fld.addToPage(page, { ...box, font: helv }); }
    fld.acroField.dict.set(N('TU'), hex(tip));
    for (const wd of fld.acroField.getWidgets()) wd.dict.set(N('F'), L.PDFNumber.of(4));
  }
  form.updateFieldAppearances(helv);
}
// Kommt die Fassung aus einem anderen PDF-Programm zurück: Feldwerte übernehmen und erkennen, ob die Person dort unterschrieben hat
async function reqReadForm(r, bytes) {
  const L = PDFLib, lib = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }), o = SigReq.open(r); let ext = false;
  for (const f of lib.getForm().getFields()) {
    const k = SigReq.formField(r, f.getName()); if (k < 0) continue;
    const fd = r.fields[k], own = o.includes(fd.s);
    if (f instanceof L.PDFTextField) { const v = (f.getText() || '').trim(); if (v && fd.t !== 'name') { fd.v = v; ext ||= own; } }
    else if (f instanceof L.PDFCheckBox) { if (f.isChecked()) { fd.v = 'ja'; ext ||= own; } }
    else if (f.acroField.dict.lookup(L.PDFName.of('V'))) ext ||= own;   // digital signiert
  }
  // „Ausfüllen & unterschreiben“ (Acrobat), Signatur in Vorschau: neue Freihand-, Text- oder Stempel-Anmerkungen auf den Seiten der Person
  const pgs = lib.getPages();
  for (const n of new Set(r.fields.filter(f => o.includes(f.s)).map(f => f.page))) {
    const an = pgs[n]?.node.lookup(L.PDFName.of('Annots')); if (!(an instanceof L.PDFArray)) continue;
    for (let k = 0; k < an.size(); k++) { const d = an.lookup(k), st = d instanceof L.PDFDict ? d.lookup(L.PDFName.of('Subtype'))?.asString?.() : ''; if (['/Ink', '/FreeText', '/Stamp'].includes(st)) ext = true; }
  }
  return ext;
}
window.reqLoad = (json, docIdx, bytes, pw) => {
  let r = SigReq.parse(json); if (!r) return;
  reqPw = r.lock && pw ? pw : ''; reqHere = false; reqPin = '';   // Zugangscode: beim Weitersenden wieder damit verschlüsseln
  // Vom Absender zurückgezogen (steht nur auf seinem Gerät – ohne Server erfährt es der Empfänger über die E-Mail)
  const wd = (LS.get('reqWithdrawn', []) || []).find(x => x.id === r.id); if (wd && !r.withdrawn) r = { ...r, withdrawn: wd.at };
  // „Empfangen“: die Person, die dran ist, hat die PDF in PDFMy geöffnet – nicht, wenn der Absender seine Kopie ansieht
  const me = String(LS.get('reqMail', '') || '').toLowerCase(), nx = SigReq.next(r), mineReq = me ? me === r.requester.email : !!S.author && S.author === r.requester.name;
  reqTrack = -1; reqSeen = new Set(); reqFromMe = mineReq; reqWho = -1; reqPar = null;
  // Gleichzeitige Stufe: wer hier unterschreibt, ergibt sich aus der Adresse dieses Geräts – sonst fragt die Leiste („Ich bin …“)
  const o = SigReq.open(r), par = o.length > 1 || (nx >= 0 && SigReq.together(r, nx));
  const cand = mineReq ? o.filter(j => r.signers[j].email === r.requester.email) : par ? (o.length === 1 ? o : o.filter(j => r.signers[j].email === me)) : o;
  if (cand.length === 1 && !(mineReq && par)) { r = SigReq.markOpened(r, cand[0]); reqTrack = cand[0]; if (par && !mineReq) reqWho = cand[0]; }
  req = r; reqDoc = docIdx; reqDraft = false; reqArm = -1; reqSigned = false; reqHash = ''; reqStart = state.pages.length;   // Seiten dieses Dokuments folgen ab hier (auch als Scan aufbereitete)
  reqBytes = new Uint8Array(bytes); reqCursor = -1;   // empfangene Fassung: Unterschriften werden daran angehängt (js/pdfinc.js)
  reqIsSealed = SigReq.complete(r) && reqSealedIn(reqBytes);   // fertig und zuletzt versiegelt (Signatur bzw. Zeitstempel deckt die ganze Datei ab)
  sha256(bytes).then(h => { reqHash = h; });
  reqExt = false;
  reqReadForm(r, bytes).then(ext => { if (req === r && ext) { reqExt = true; renderReqBar(); renderAnns(); toast(`${r.signers[reqMine()]?.name || 'Die Person'} hat offenbar in einem anderen PDF-Programm unterschrieben – bitte prüfen und „Als unterschrieben übernehmen …“.`, 9000); } }).catch(e => console.warn('Formularfelder lesen:', e));
  reqJournal(r);
  if (mineReq && par) reqParKeep(r, json, bytes);   // Absender: zurückgekommene Fassung merken, Zwischenstand zeigen
};
window.reqAfterImport = docIdx => {
  if (!req || reqDoc !== docIdx) return;
  const pages = state.pages.slice(reqStart);
  req.fields.forEach(f => { f.pg = pages[f.page]; });
  reqBase = { pages: pages.slice(), rot: pages.map(p => p.rotation), ids: new Set(pages.flatMap(p => p.annots.map(a => a.id))) };   // Stand beim Öffnen
  renderReqBar(); renderAnns();
  const i = reqMine();
  // Geführt (app-v405): direkt zum ersten Feld der Person springen – offene Angaben zuerst, Fokus ins Feld
  if (i >= 0 && SigReq.open(req).includes(i)) setTimeout(() => { if (req && reqMine() === i && !reqSigned) reqNextField(); }, 250);
  else if (i >= 0) { const f = req.fields.find(x => x.s === i && x.pg); if (f) reqGoto(f); }
  window.reqSeenPage(cur());
};
// „Gelesen“: jede Seite der empfangenen Fassung wurde angezeigt
window.reqSeenPage = p => {
  if (reqTrack < 0 || !req || reqDraft || !reqBase || !p || !reqBase.pages.includes(p)) return;
  reqSeen.add(p.id);
  if (reqBase.pages.every(x => reqSeen.has(x.id)) && SigReq.open(req).includes(reqTrack)) { req = SigReq.markRead(req, reqTrack); reqTrack = -1; renderReqBar(); }
};
// Prüfprotokoll-Seite (A4) nach der letzten Unterschrift: Personen, Zeitpunkte, Prüfsummen, Ablauf
async function reqAuditPage(out) {
  out.registerFontkit(await loadFontkit());
  const font = await out.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), bold = await out.embedFont(await asset('fontB', 'vendor/dejavu/DejaVuSans-Bold.ttf'), { subset: true });
  const W = 595.28, H = 841.89, L = 56, RW = W - 2 * L, cs = new Set(font.getCharacterSet()), safe = x => [...String(x ?? '')].filter(ch => cs.has(ch.codePointAt(0))).join('');
  let page = out.addPage([W, H]), y = H - 64;
  const style = { h: [16, bold, 26], s: [12, bold, 20], b: [10.5, bold, 15], p: [10, font, 14], m: [8, font, 11.5], n: [8.5, font, 12], g: [6, font, 6] };
  for (const [k, text] of SigReq.auditLines(req, '', s => I18N.t(s))) {   // Prüfprotokoll in der Sprache der Oberfläche
    if (k === 'q') {   // GiroCode (EPC-QR) für „Zahlung anfordern“: 4 cm, Ruhezone 4 Module, darunter „GiroCode“
      try {
        await loadQrcode();
        const pl = QrStempel.epc({ name: req.pay.name, iban: req.pay.iban, amount: req.pay.amount, purpose: req.pay.purpose }).payload, q = qrMatrix(pl), n = q.getModuleCount(), size = 113, cell = size / n;
        if (y - size - 30 < 60) { page = out.addPage([W, H]); y = H - 64; }
        const x0 = L, y0 = y - size - 6;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) page.drawRectangle({ x: x0 + c * cell, y: y0 + size - (r + 1) * cell, width: cell + 0.15, height: cell + 0.15, color: rgb(0, 0, 0) });
        page.drawText('GiroCode', { x: x0 + (size - bold.widthOfTextAtSize('GiroCode', 9)) / 2, y: y0 - 13, size: 9, font: bold, color: rgb(0.1, 0.1, 0.1) });
        y = y0 - 30;
      } catch (e) { console.warn('GiroCode im Prüfprotokoll:', e); }
      continue;
    }
    if (k === 'k') {   // Prüfcode (P4): QR-Code mit pdfmy.de/#pruefen=<Prüfsumme>, 3 cm, daneben die Adresse
      try {
        await loadQrcode();
        const q = qrMatrix(text), n = q.getModuleCount(), size = 85, cell = size / n;
        if (y - size - 12 < 60) { page = out.addPage([W, H]); y = H - 64; }
        const x0 = L, y0 = y - size - 2;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) page.drawRectangle({ x: x0 + c * cell, y: y0 + size - (r + 1) * cell, width: cell + 0.15, height: cell + 0.15, color: rgb(0, 0, 0) });
        page.drawText('pdfmy.de/#pruefen', { x: x0 + size + 12, y: y0 + size / 2 - 4, size: 9, font: bold, color: rgb(0.1, 0.1, 0.1) });
        y = y0 - 14;
      } catch (e) { console.warn('Prüfcode im Prüfprotokoll:', e); }
      continue;
    }
    const [size, f, lh] = style[k] || style.p;
    for (const line of k === 'g' ? [''] : wrapLines(safe(text), RW, x => f.widthOfTextAtSize(x, size))) {
      if (y < 60) { page = out.addPage([W, H]); y = H - 64; }
      if (line) page.drawText(line, { x: L, y, size, font: f, color: k === 'm' || k === 'n' ? rgb(0.35, 0.35, 0.35) : rgb(0.1, 0.1, 0.1) });
      y -= lh;
    }
  }
}
async function reqPdf() { if (ocrRunning) await runOcrAll(); return buildPdf(docPages(), state.meta, { noOcr: true, onPage: () => {} }); }
/* Abschluss versiegeln (wie das „Certificate of Completion“ bei DocuSign, aber ohne Server): Nach der letzten Unterschrift wird die
   ganze PDF samt Prüfprotokoll versiegelt – mit dem eigenen Zertifikat (PAdES, mit Zeitstempel B-T, falls eingeschaltet) oder ohne
   Zertifikat mit einem Dokumentzeitstempel (RFC 3161 über pdfmy Scan; übertragen wird nur der SHA-256-Prüfwert). Das Siegel wird
   ANGEHÄNGT: Die Fassungen der einzelnen Personen bleiben Byte für Byte erhalten. Jede spätere Änderung macht das Siegel ungültig –
   das zeigt jedes PDF-Programm (Acrobat: Signaturleiste; PDFMy: Signaturleiste und „Übersicht“). */
let reqIsSealed = false;
const reqSealWay = () => typeof signCert !== 'undefined' && signCert ? 'cert' : state.scanTsa ? 'ts' : '';
const reqSealedIn = bytes => { if (!bytes || !PdfVerify.hasSignature(bytes)) return false; const f = PdfVerify.find(bytes), l = f[f.length - 1]; return !!l && !l.usageRights && l.end >= bytes.length - 2; };
async function reqSealBytes(bytes) {
  const reason = `${I18N.t('Abschluss versiegelt')} – ${req.title} (${req.id})`;
  if (reqSealWay() === 'cert') { const out = await signFlow(bytes, { append: true, reason }); return out && { bytes: out, kind: 'cert', by: state.signer?.name || signCert.name }; }
  if (reqSealWay() === 'ts') {
    status('Versiegele mit Dokumentzeitstempel …'); await loadForge();
    const r = await PdfSign.docTimestamp(bytes, tsaCall); return { bytes: r.bytes, kind: 'ts', at: r.time };
  }
  return null;
}
// Beim Abschluss auf dem Gerät des Absenders: versiegeln, wenn möglich – Abbruch oder Fehler lassen die PDF unversiegelt
async function reqTrySeal(bytes) {
  if (!reqSealWay()) return { bytes, sealed: null };
  try { const s = await reqSealBytes(bytes); if (s) { reqIsSealed = true; return { bytes: s.bytes, sealed: s }; } }
  catch (e) { console.warn('Versiegeln:', e); toast(`${I18N.t('Versiegeln nicht möglich')}: ${e.message}`, 8000); }
  return { bytes, sealed: null };
}
async function reqSealNote(s, rel = '') {
  const e = (await journalAll()).find(x => x.sigreq === req.id); if (!e) return;
  await updateEntry(e.id, { sigSeal: s.kind === 'cert' ? s.by : 'Zeitstempel', sigSealAt: stamp(), ...(rel ? { sigSealFile: rel } : {}) });
}
const reqSealMsg = s => !s ? '' : s.kind === 'cert' ? ' ' + I18N.t(`Versiegelt mit dem Zertifikat von ${s.by}.`) : ' ' + I18N.t('Versiegelt mit Dokumentzeitstempel.');
// Knopf „Abschluss versiegeln …“ in der Leiste (z. B. wenn die fertige PDF per E-Mail zurückkommt)
let reqSealPending = 0;
async function reqSealNow() {
  if (!req || !reqBytes) return;
  if (!reqSealWay()) {
    if (confirm(I18N.t('Zum Versiegeln brauchen Sie ein eigenes Zertifikat (.p12 oder .pfx) – oder pdfmy Scan für einen Dokumentzeitstempel. Jetzt eine Zertifikatsdatei wählen?'))) { reqSealPending = Date.now(); $('#x-sign-file').click(); }
    return;
  }
  try {
    const s = await reqSealBytes(reqBytes); if (!s) return status('Versiegeln abgebrochen.');
    const name = reqFile(req, ' – unterschrieben, versiegelt.pdf');
    let rel = ''; if (state.outDir) { const w = await deliver(s.bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; } else download(s.bytes, name, 'application/pdf');
    reqBytes = s.bytes; reqIsSealed = true; await reqSealNote(s, rel); renderReqBar();
    const d = state.docs[reqDoc]; if (d) { d.byteRange = true; window.checkSignatures?.(reqDoc, new Blob([s.bytes])); }   // Signaturleiste zeigt das Siegel
    status(`${I18N.t('Abschluss versiegelt.')}${reqSealMsg(s)}${rel ? ' ' + I18N.t(`Abgelegt: ${rel}.`) : ''}`);
    if (!req.lock && reqFromMe && confirm(I18N.t('Die versiegelte Fassung jetzt allen Beteiligten per E-Mail senden?'))) {
      const m = await reqMail(req, s.bytes, name); status(emlDone(m.opened, m.to));
    }
  } catch (e) { console.error(e); status(`${I18N.t('Versiegeln nicht möglich')}: ${e.message}`); }
}
// Prüfprotokoll als eigene PDF/A-2b für die Akte (ISO 19005-2): dieselbe Seite wie in der PDF, ohne Anlagen
async function reqAuditPdf() {
  if (!req) return;
  try {
    const doc = await PDFLib.PDFDocument.create(), now = new Date(Math.floor(Date.now() / 1000) * 1000);
    await reqAuditPage(doc);
    const title = `${I18N.t('Prüfprotokoll')} – ${req.title}`, author = req.requester.name || req.requester.email || '', keywords = `${I18N.t('Unterschriftsanfrage')} ${req.id}`;
    doc.setTitle(title); doc.setLanguage(I18N.lang || 'de-DE'); if (author) doc.setAuthor(author); doc.setKeywords([keywords]);
    doc.setCreator(APP.name); doc.setProducer(APP.name + ' (pdf-lib)'); doc.setCreationDate(now); doc.setModificationDate(now);
    await makePdfA(doc, { title, author, subject: '', keywords, now, ua: false, lang: I18N.lang || 'de-DE' });
    const bytes = await doc.save(), name = reqFile(req, ' – ' + I18N.t('Prüfprotokoll') + '.pdf');
    let rel = ''; if (state.outDir) { const w = await deliver(bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; } else download(bytes, name, 'application/pdf');
    status(rel ? I18N.t(`Prüfprotokoll als PDF/A abgelegt: ${rel}.`) : I18N.t('Prüfprotokoll als PDF/A gespeichert.'));
  } catch (e) { console.error(e); status(`${I18N.t('Prüfprotokoll nicht möglich')}: ${e.message}`); }
}
/* Nachweisbare Echtheit: Die Unterschrift wird an die empfangene Fassung ANGEHÄNGT statt die PDF neu zu schreiben (inkrementelles
   Speichern, ISO 32000). So bleibt jede Fassung Byte für Byte erhalten, und die Prüfsumme, die jede Person beim Unterschreiben
   festhält, lässt sich in der fertigen PDF nachrechnen. Nur wenn am Dokument sonst nichts geändert wurde (gleiche Seiten, gleiche
   Drehung, keine weiteren Anmerkungen) – sonst wie bisher neu schreiben. */
let reqBytes = null, reqBase = null;
function reqIncOk() {
  if (!reqBytes || !reqBase || !window.PdfInc) return false;
  const pages = docPages();
  if (pages.length !== reqBase.pages.length || pages.some((p, i) => p !== reqBase.pages[i] || p.rotation !== reqBase.rot[i])) return false;
  return pages.every(p => p.annots.every(a => reqBase.ids.has(a.id) || reqSignedIds.has(a.id)));
}
// Vorhandene Anlage der Anfrage entfernen (sonst stünde die alte neben der neuen)
function reqDropJson(doc) {
  const L = PDFLib, N = n => L.PDFName.of(n), names = doc.catalog.lookup(N('Names'));
  const ef = names instanceof L.PDFDict ? names.lookup(N('EmbeddedFiles')) : null; if (!(ef instanceof L.PDFDict)) return;
  const walk = node => {
    const arr = node.lookup(N('Names'));
    if (arr instanceof L.PDFArray) for (let i = arr.size() - 2; i >= 0; i -= 2) if (arr.lookup(i)?.decodeText?.() === SigReq.FILE) { arr.remove(i + 1); arr.remove(i); }
    const kids = node.lookup(N('Kids')); if (kids instanceof L.PDFArray) for (let i = 0; i < kids.size(); i++) walk(kids.lookup(i));
  };
  walk(ef);
}
async function reqIncremental(audit) {
  if (!reqIncOk()) return null;
  try {
    const L = PDFLib, doc = await PdfInc.load(reqBytes), pages = docPages(), lp = doc.getPages();
    if (lp.length !== pages.length) return null;
    doc.registerFontkit(await loadFontkit());
    const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true });   // auch ✓ und Namen in kyrillischer Schrift
    for (const [k, p] of pages.entries()) {
      const page = lp[k], mb = page.getMediaBox(), W = mb.width, H = mb.height, ox = mb.x, oy = mb.y;
      for (const a of p.annots) {
        if (!reqSignedIds.has(a.id)) continue;
        const x = ox + a.x * W, y = oy + H - (a.y + a.h) * H;
        if (a.type === 'sign') page.drawImage(await doc.embedPng(a.img), { x, y, width: a.w * W, height: a.h * H });
        else if (a.type === 'text') {
          const sz = a.fs * W, [r, g, b] = [1, 3, 5].map(i => parseInt(a.color.slice(i, i + 2), 16) / 255);
          a.text.split('\n').forEach((t, li) => { if (t) page.drawText(t, { x, y: oy + H - (a.y * H + sz * (0.95 + (a.lh || 1.2) * li)), size: sz, font, color: L.rgb(r, g, b) }); });
        }
      }
    }
    reqDropJson(doc);
    reqAudit = audit; try { await window.reqInfo(doc, pages, new Date()); } finally { reqAudit = false; }   // Prüfprotokoll, Formularfelder, neue Anlage
    return await PdfInc.save(reqBytes, doc);
  } catch (e) { console.warn('Anhängen nicht möglich – die PDF wird neu geschrieben:', e); return null; }
}
const reqFile = (r, suffix) => `${r.title.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80)}${suffix}`;
// E-Mail-Entwurf öffnen: mit pdfmy Scan unter Windows (ab 1.8.8) direkt im Mail-Programm – Outlook zeigt ihn als neue,
// sendebereite Nachricht mit Anhang –, sonst wie bisher als .eml-Datei herunterladen. true = direkt geöffnet.
async function openEml(bytes, name) {
  if (state.scanVersion && !state.scanMac) try {
    let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const r = await scanApi('/maildraft', { method: 'POST', body: JSON.stringify({ name, data: btoa(bin) }) }, 20000);
    if (r.ok) return true;
  } catch {}
  download(bytes, name, 'message/rfc822'); return false;
}
window.openEml = openEml;
const emlDone = (opened, to) => opened === 'share' ? `Geteilt – in der Mail-App ${to} als Empfänger wählen, falls noch nicht geschehen (Adresse und Text stehen in der Nachricht).`
  : opened === 'abort' ? `Teilen abgebrochen – die PDF ist gespeichert. Bitte an ${to} senden.`
  : opened ? `E-Mail an ${to} ist in Ihrem Mail-Programm geöffnet – prüfen und senden.` : `E-Mail an ${to} vorbereitet – die .eml-Datei öffnen und senden.`;
// Zugangscode: die PDF für den Versand verschlüsseln (AES-256, wie „Speichern mit Passwort“); die Ablage-Kopie bleibt unverschlüsselt
async function reqSeal(bytes) { return req?.lock && reqPw ? encryptPdf(bytes, { password: reqPw, allowPrint: true, allowCopy: true }) : bytes; }
// Nach dem Senden: Kalender-Erinnerungen für den Absender, Zugangscode anzeigen
function reqAfterSend(r) {
  if (reqWantIcs) download(new TextEncoder().encode(SigReq.senderIcs({ id: r.id, title: r.title, due: r.due, expires: r.expires, name: r.signers[0]?.name }, { tr: s => I18N.t(s) })), reqFile(r, ' – Erinnerungen.ics'), 'text/calendar');
  if (r.lock && reqPw) reqShowCode(reqPw, r);
}
function reqShowCode(code, r) {
  $('#reqCode').innerHTML = SigReq.codeFmt(code).split('-').map(x => `<span>${esc(x)}</span>`).join('');
  const sms = $('#reqCodeSms'); sms.hidden = !matchMedia('(pointer: coarse)').matches;
  sms.href = 'sms:?&body=' + encodeURIComponent(I18N.t(`Zugangscode für „${r.title}“:`) + ' ' + code);
  $('#reqCodeDlg').showModal();
}
$('#reqCodeCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#reqCode').textContent); status('Zugangscode kopiert.'); } catch { status('Kopieren nicht möglich – bitte den Code markieren und kopieren.'); } };
$('#reqCodeOk').onclick = () => $('#reqCodeDlg').close();
// opts: { back: Index } = zurück an den Absender (gleichzeitige Stufe), { who: [Index] } = nur an diese Personen
// Übersetzer für die Sprache der Empfänger (P2); nicht ladbar (offline, nie geöffnet) → Sprache der Oberfläche mit Hinweis
async function reqTr(code) {
  if (!code) return s => I18N.t(s);
  const f = await I18N.dictFor(code); if (f) return f;
  status(`Die Sprache ${I18N.byCode(code)?.name || code} ist gerade nicht verfügbar (offline?) – die E-Mail ist in der Sprache der Oberfläche vorbereitet.`);
  return s => I18N.t(s);
}
async function reqMail(r, bytes, pdfName, opts = {}) {
  const tr = await reqTr(SigReq.mailLang(r, opts));   // E-Mail in der Sprache der Empfänger, sonst der Oberfläche
  const m = SigReq.mail(r, { from: S.author, tr, ...opts });
  const att = [{ name: pdfName, mime: 'application/pdf', bytes }], nx = opts.back >= 0 ? -1 : SigReq.next(r);
  // Frist als Kalendertermin für die Person, die unterschreiben soll (öffnet ihr eigener Kalender, Erinnerung am Vortag)
  if (nx >= 0 && r.due) { const c = SigReq.signerIcs(r, nx, { tr }); if (c) att.push({ name: tr('Frist') + '.ics', mime: 'text/calendar', bytes: new TextEncoder().encode(c) }); }
  // Handy/Tablet ohne pdfmy Scan (app-v407): Teilen-Menü mit PDF und fertigem Text statt einer .eml-Datei, die dort keine Mail-App öffnet
  if (!(state.scanVersion && !state.scanMac) && matchMedia('(pointer: coarse)').matches && navigator.canShare) {
    const files = att.map(a => new File([a.bytes], a.name, { type: a.mime }));
    if (navigator.canShare({ files })) try {
      await navigator.share({ files, title: m.subject, text: '✉ ' + [m.to, m.cc].filter(Boolean).join(', ') + `\n${I18N.t('Betreff')}: ${m.subject}\n\n${m.body}` });
      m.opened = 'share'; return m;
    } catch (e) { if (e?.name === 'AbortError') { m.opened = 'abort'; download(bytes, pdfName, 'application/pdf'); return m; } }   // abgebrochen: PDF bleibt da
  }
  const eml = Journal.emlDraft({ to: m.to, cc: m.cc, notify: m.notify, subject: m.subject, body: m.body, attachments: att });
  m.opened = await openEml(new TextEncoder().encode(eml), pdfName.replace(/\.pdf$/i, '') + '.eml');
  return m;
}
// Posteingangsbuch: Eintrag beim Senden anlegen, beim Öffnen einer zurückgekommenen Fassung fortschreiben
async function reqJournal(r, add) {
  const all = await journalAll(), has = all.some(x => x.sigreq === r.id);
  const nx = SigReq.next(r), o = SigReq.open(r), cur = o.length > 1 ? { email: o.map(j => r.signers[j].email).join(', '), name: o.map(j => r.signers[j].name || r.signers[j].email).join(', ') } : r.signers[nx];   // gleichzeitige Stufe: alle offenen Personen
  // Frist erscheint unter „Fristen“ (erledigt → erledigt sich mit); wer gerade dran ist, für „Erinnern“
  const patch = { sigs: SigReq.summaryText(r) + (r.withdrawn ? ` · ${I18N.t('zurückgezogen')}` : ''), status: SigReq.complete(r) || r.withdrawn ? 'erledigt' : SigReq.declined(r) >= 0 ? 'offen' : 'in Arbeit', upd: updStamp(),
    deadline: nx >= 0 && r.due ? r.due : '', ...(r.rt ? { sigRt: r.rt } : {}), ...(r.lock && reqPw && reqFromMe ? { sigCode: reqPw } : {}), ...(r.expires ? { sigExp: r.expires } : {}), sigSince: SigReq.waiting(r)?.since || '', sigTo: cur?.email || '', sigName: cur?.name || '', sigLang: SigReq.mailLang(r), sigN: SigReq.doneCount(r) };
  let list;
  if (has) list = all.map(x => x.sigreq === r.id ? { ...x, ...patch } : x);
  else if (add) {
    const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), savedAt: stamp(), date: todayStr(), sender: r.requester.name || r.requester.email, type: 'Unterschriftsanfrage',
      subject: r.title, file: add.rel || '', pages: docPages().length, done: false, by: S.author || '', sha256: add.sha || '', sigreq: r.id, ...patch };
    e.seal = await sha256(new TextEncoder().encode(Journal.sealText(e)));
    list = [e, ...all];
  } else return;
  jList = list; LS.set('journal', list.slice(0, 2000)); await jWriteDir(list); renderDeadlines(list);
}
// Erinnerung aus dem Posteingangsbuch: E-Mail an die Person, die dran ist; hat noch niemand unterschrieben, hängt die abgelegte PDF an
async function reqRemind(e) {
  let bytes = null;
  if (!+e.sigN && e.file && state.outDir) try { bytes = new Uint8Array(await (await archiveFile(e.file)).arrayBuffer()); if (e.sigCode) bytes = await encryptPdf(bytes, { password: e.sigCode, allowPrint: true, allowCopy: true }); } catch { bytes = null; }
  const m = SigReq.reminder({ title: e.subject, to: e.sigTo, name: e.sigName, due: e.deadline, from: S.author, attached: !!bytes, tr: await reqTr(SigReq.langOk(e.sigLang) ? e.sigLang : '') });
  const name = (e.file || 'Dokument.pdf').split('\\').pop();
  const opened = await openEml(new TextEncoder().encode(Journal.emlDraft({ ...m, notify: LS.get('reqMail', '') || '', attachments: bytes ? [{ name, mime: 'application/pdf', bytes }] : [] })), `Erinnerung – ${String(e.subject || 'Dokument').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}.eml`);
  try { await updateEntry(e.id, { remN: (+e.remN || 0) + 1, remAt: stamp() }); renderJournal(); } catch {}
  status(opened ? `Erinnerung an ${e.sigName || e.sigTo} ist in Ihrem Mail-Programm geöffnet – prüfen und senden.` : `Erinnerung an ${e.sigName || e.sigTo} vorbereitet – die .eml-Datei öffnen und senden.`);
}
/* Zurückziehen aus dem Posteingangsbuch: E-Mail an die Person, die das Dokument gerade hat; Eintrag „zurückgezogen“.
   Öffnet der Absender später eine zurückkommende Fassung, zeigt PDFMy „zurückgezogen“ (nur auf diesem Gerät – ohne Server
   erfährt der Empfänger es allein über die E-Mail). */
async function reqWithdraw(e) {
  const why = prompt(I18N.t(`Anfrage „${e.subject}“ zurückziehen? ${e.sigName || e.sigTo} bekommt eine vorbereitete E-Mail. Begründung (optional):`), '');
  if (why == null) return;
  const m = SigReq.withdrawMail({ title: e.subject, to: e.sigTo, name: e.sigName, from: S.author, reason: why, tr: await reqTr(SigReq.langOk(e.sigLang) ? e.sigLang : '') });
  const opened = await openEml(new TextEncoder().encode(Journal.emlDraft(m)), `Zurückgezogen – ${String(e.subject || 'Dokument').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}.eml`);
  const at = new Date().toISOString();
  LS.set('reqWithdrawn', [{ id: e.sigreq, at }, ...(LS.get('reqWithdrawn', []) || []).filter(x => x.id !== e.sigreq)].slice(0, 500));
  try { await updateEntry(e.id, { status: 'erledigt', sigWd: stamp(), deadline: '', sigTo: '', sigs: `${e.sigs || ''} · ${I18N.t('zurückgezogen')}` }); renderJournal(); renderDeadlines(jList); } catch {}
  if (req?.id === e.sigreq) { req = SigReq.withdraw(req, { reason: why }); renderReqBar(); }
  status(opened ? `Zurückgezogen. Die E-Mail an ${e.sigName || e.sigTo} ist in Ihrem Mail-Programm geöffnet – prüfen und senden.` : `Zurückgezogen. Die E-Mail an ${e.sigName || e.sigTo} ist vorbereitet – die .eml-Datei öffnen und senden.`);
}
// Serienversand: je Empfänger eine eigene Anfrage (eigene Kennung, gleiche Felder), E-Mail-Entwurf und Eintrag im Posteingangsbuch.
// Bis 10 Empfänger mit pdfmy Scan direkt im Mail-Programm, sonst alle Entwürfe als ZIP (in Outlook per Doppelklick öffnen).
async function reqSendSerial() {
  const base = req, list = base.serial, direct = state.scanVersion && !state.scanMac && list.length <= 10;
  if (!base.fields.some(f => f.s === 0 && f.pg && (f.t || 'sign') === 'sign')) return status('Bitte zuerst das Unterschriftsfeld für die Empfänger setzen.');
  if (!confirm(`Für ${list.length} Empfänger je ein eigenes Exemplar mit E-Mail-Entwurf vorbereiten?`)) return;
  const files = [], rows = [['Name', 'E-Mail', 'Datei']], safe = s => s.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 40);
  let opened = 0;
  try {
    for (const [i, rc] of list.entries()) {
      status(`Serienversand: ${i + 1} von ${list.length} – ${rc.name} …`, i / list.length);
      const r = SigReq.create({ title: base.title, requester: base.requester, signers: [rc], message: base.message, due: base.due, cc: (base.cc || []).join(', '), attach: base.attach });
      r.fields = base.fields.filter(f => f.s === 0).map(f => ({ ...f, v: '', s: 0 }));
      req = SigReq.markSent(r, 0);
      const bytes = await reqPdf(), name = reqFile(r, ` – ${safe(rc.name)} – zur Unterschrift.pdf`);
      const m = SigReq.mail(r, { from: S.author, tr: await reqTr(SigReq.mailLang(r)) });
      const eml = new TextEncoder().encode(Journal.emlDraft({ to: m.to, cc: m.cc, subject: m.subject, body: m.body, attachments: [{ name, mime: 'application/pdf', bytes }] }));
      let rel = '', sha = '';
      if (state.outDir) { const w = await deliver(bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; sha = await sha256(bytes); }
      const emlName = name.replace(/\.pdf$/i, '') + '.eml';
      if (direct && await openEml(eml, emlName)) opened++; else files.push({ name: emlName, data: eml });
      rows.push([rc.name, rc.email, emlName]);
      await reqJournal(req, { rel, sha });
    }
  } catch (e) { console.error(e); req = base; return status(`Serienversand abgebrochen: ${e.message}`); }
  req = base;
  let zipName = '';
  if (files.length) {
    files.push({ name: 'Empfänger.csv', data: new TextEncoder().encode('\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n')) });
    zipName = `Serienversand – ${reqFile(base, '')}.zip`; download(Tools.zip(files), zipName, 'application/zip');
  }
  window.reqReset(); renderAnns();
  status(`Serienversand vorbereitet: ${list.length} Exemplare.${opened ? ` ${opened} E-Mail(s) sind im Mail-Programm geöffnet – prüfen und senden.` : ''}${zipName ? ` Die E-Mail-Entwürfe liegen in „${zipName}“ – entpacken und jede .eml-Datei öffnen und senden.` : ''} Den Stand je Person zeigt das Posteingangsbuch.`);
}
/* Nach dem Versand ist die gesendete Fassung der Stand dieses Geräts: Unterschreibt der Absender selbst (z. B. in einer gleichzeitigen
   Stufe), wird seine Unterschrift daran angehängt und seine Prüfsumme belegt die Fassung, die alle bekommen haben. */
async function reqSentBase(bytes) {
  const pages = docPages();
  reqBytes = new Uint8Array(bytes); reqHash = await sha256(reqBytes); reqSignedIds.clear();
  reqBase = { pages: pages.slice(), rot: pages.map(p => p.rotation), ids: new Set(pages.flatMap(p => p.annots.map(a => a.id))) };
}
/* Vor dem Senden (app-v407): Jede Person braucht ein echtes Unterschriftsfeld – Kürzel oder Datum allein genügen nicht.
   Fehlt eines, springt die Leiste direkt zur Person, damit ein Klick auf die Seite reicht. */
function reqSignCheck() {
  const miss = SigReq.noSign(req); if (!miss.length) return true;
  reqType = 'sign'; reqArm = miss[0]; renderReqBar();
  const msg = `Für ${miss.map(i => req.signers[i].name).join(', ')} fehlt noch ein Unterschriftsfeld – jetzt auf die Stelle klicken, an der ${req.signers[miss[0]].name} unterschreiben soll.`;
  status(msg); toast(msg, 8000); return false;
}
async function reqSend() {
  if (req.serial) return reqSendSerial();
  if (!reqSignCheck()) return;
  try {
    status('Bereite die Unterschriftsanfrage vor …');
    if (req.lock && !reqPw) reqPw = SigReq.newCode();
    req = SigReq.markSentOpen(req);   // alle Personen der ersten Stufe (nacheinander: die erste Person)
    const bytes = await reqPdf(), name = reqFile(req, ' – zur Unterschrift.pdf');
    let rel = '', sha = '';
    if (state.outDir) { const w = await deliver(bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; sha = await sha256(bytes); }
    const m = await reqMail(req, await reqSeal(bytes), name);
    await reqJournal(req, { rel, sha });
    reqDraft = false; reqArm = -1; await reqSentBase(bytes); renderReqBar(); renderAnns();
    status(`${emlDone(m.opened, m.to)}${rel ? ` Kopie in der Ablage: ${rel}.` : ''} Den Stand sehen Sie im Posteingangsbuch.`);
    reqAfterSend(req);
  } catch (e) { console.error(e); status(`Senden nicht möglich: ${e.message}`); }
}
/* ---------- Unterschriftsanfrage per Messenger (WhatsApp, Signal, Teams …) mit Lesebestätigung – ohne Server ----------
   Absender: PDF über das Teilen-Menü des Systems senden; die Anfrage bekommt einen Schlüssel (rt), der auch im Posteingangsbuch steht.
   Empfänger: hat er alle Seiten gesehen, schickt er mit einem Tipp „✓✓ Gelesen“ samt Link zurück.
   Absender: der Link (#gelesen=…, geht nie an den Server) wird mit dem Schlüssel geprüft und setzt im Posteingangsbuch „Gelesen“. */
let reqConfirmed = false;   // Lesebestätigung in dieser Sitzung schon gesendet
async function reqSendMessenger() {
  if (!reqSignCheck()) return;
  try {
    status('Bereite die Unterschriftsanfrage vor …');
    req.rt ||= SigReq.newToken(); req.via = 'messenger';
    if (req.lock && !reqPw) reqPw = SigReq.newCode();
    req = SigReq.markSentOpen(req);
    const plain = await reqPdf(), name = reqFile(req, ' – zur Unterschrift.pdf');
    let rel = '', sha = '';
    if (state.outDir) { const w = await deliver(plain, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; sha = await sha256(plain); }
    await reqJournal(req, { rel, sha });
    reqDraft = false; reqArm = -1; await reqSentBase(plain); renderReqBar(); renderAnns();
    const bytes = await reqSeal(plain), sent = req;
    setTimeout(() => reqAfterSend(sent), 0);   // Code und Kalender nach dem Teilen-Menü
    const file = new File([bytes], name, { type: 'application/pdf' });
    const text = I18N.t(`Bitte unterschreiben: „${req.title}“. Die PDF in PDFMy öffnen (pdfmy.de, Datei ins Fenster ziehen) – die Felder sind markiert.`);
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text, title: req.title }); status(I18N.t('Gesendet – sobald die Lesebestätigung kommt, darauf tippen: PDFMy vermerkt „Gelesen“ im Posteingangsbuch.')); return; }
      catch (e) { if (e.name === 'AbortError') { status('Teilen abgebrochen. Die Anfrage steht im Posteingangsbuch; die PDF liegt hier zum Anhängen bereit.'); download(bytes, name, 'application/pdf'); return; } }
    }
    download(bytes, name, 'application/pdf');
    try { await navigator.clipboard.writeText(text); } catch {}
    status('PDF gespeichert – in WhatsApp, Signal oder Teams anhängen und senden (der Begleittext ist in der Zwischenablage).');
  } catch (e) { console.error(e); status(`Senden nicht möglich: ${e.message}`); }
}
async function reqReadConfirm() {
  const i = reqMine(); if (i < 0 || !req?.rt) return;
  const base = APP.edition === 'web' ? location.origin + location.pathname : 'https://pdfmy.de/';
  const link = await SigReq.readLink(req, i, req.signers[i].readAt || new Date().toISOString(), base);
  const text = `✓✓ ${I18N.t(`Gelesen: „${req.title}“ – ${req.signers[i].name}.`)} ${I18N.t('Zum Vermerken in PDFMy antippen:')} ${link}`;
  const done = msg => { reqConfirmed = true; renderReqBar(); status(msg); };
  if (navigator.share) {
    try { await navigator.share({ text }); return done('Lesebestätigung gesendet.'); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); } catch {}
  done('Lesebestätigung in die Zwischenablage kopiert – im Messenger an den Absender einfügen und senden.');
}
// Absender: Lesebestätigung aus dem Messenger angetippt → prüfen und im Posteingangsbuch vermerken
async function readFromHash() {
  const p = SigReq.parseRead(location.hash); if (!p) return;
  history.replaceState(null, '', location.pathname + location.search);
  const all = await journalAll(), e = all.find(x => x.sigreq === p.id);
  if (!e || !e.sigRt) { status('Diese Lesebestätigung gehört zu einer Anfrage, die in diesem Browser nicht im Posteingangsbuch steht.'); return; }
  if (!await SigReq.verifyRead(e.sigRt, p)) { status('Diese Lesebestätigung ist ungültig oder unvollständig – bitte den Link vollständig antippen.'); return; }
  const reads = (e.sigReads || []).filter(x => x.n !== p.name).concat({ n: p.name, at: p.at });
  await updateEntry(e.id, { sigReads: reads }); renderJournal();
  const msg = I18N.t(`✓✓ ${p.name} hat „${e.subject}“ gelesen (${SigReq.fmt(p.at)}).`);
  status(msg); toast(msg, 8000);
}
readFromHash(); addEventListener('hashchange', readFromHash);

async function reqForward(ext = false) {
  const i = reqMine(); if (i < 0) return;
  if (!reqSigned) return status('Bitte zuerst im markierten Feld unterschreiben.');
  if (req.attach && !req.signers[i].att?.length && !confirm(I18N.t(`Angefordert ist: ${req.attach}. Es ist noch keine Anlage beigefügt. Trotzdem weitersenden?`))) return;
  try {
    req = SigReq.markSigned(req, i, { hash: reqHash, ext: ext === true });
    reqExt = false;
    if (SigReq.backToSender(req, i)) return await reqBack(i);   // gleichzeitige Stufe: zurück an den Absender, der zusammenführt
    const done = SigReq.complete(req);
    if (!done) req = SigReq.markSentOpen(req);   // nächste Stufe (nacheinander: die nächste Person)
    let bytes = await reqIncremental(done);
    if (!bytes) { reqAudit = done; try { bytes = await reqPdf(); } finally { reqAudit = false; } }
    // Der Absender unterschreibt als Letzter: gleich versiegeln (mit Zugangscode nicht – die verschlüsselte Kopie würde das Siegel brechen)
    let sealed = null; if (done && reqFromMe && !req.lock) { const sl = await reqTrySeal(bytes); bytes = sl.bytes; sealed = sl.sealed; }
    const name = reqFile(req, done ? ' – unterschrieben.pdf' : ' – zur Unterschrift.pdf');
    const m = await reqMail(req, await reqSeal(bytes), name);
    if (sealed) await reqSealNote(sealed);
    reqSigned = false; reqAttNew.clear(); state.dirty = false; renderReqBar(); renderAnns();
    status(done ? `Alle haben unterschrieben. ${emlDone(m.opened, m.to) + reqSealMsg(sealed)}` : `Danke! ${emlDone(m.opened, m.to)}`);
  } catch (e) { console.error(e); status(`Weitersenden nicht möglich: ${e.message}`); }
}
/* ---------- Gleichzeitig unterschreiben (Stufen, app-v247) ----------
   Unterzeichner: Die Fassung geht zurück an den Absender. Unterschreibt der Absender selbst in der Stufe, bleibt sie auf seinem Gerät.
   Absender: Jede zurückgekommene Fassung wird beim Öffnen gemerkt (IndexedDB „sigpar:<ID>“, nur dieses Gerät, gelöscht nach dem
   Zusammenführen). Sind alle der Stufe da, hängt PDFMy die Unterschriften der übrigen Fassungen an die geöffnete an (inkrementell) –
   alle haben dieselbe Fassung erhalten, sie bleibt am Anfang der Datei unverändert: „Echtheit geprüft“ gilt für alle. */
const reqParKey = id => 'sigpar:' + id;
const reqSafe = s => String(s || '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60);
async function reqBack(i) {
  let bytes = await reqIncremental(false);
  if (!bytes) bytes = await reqPdf();
  const s = req.signers[i], json = SigReq.serialize(req, f => docPages().indexOf(f.pg));
  if (reqFromMe || (req.requester.email && s.email === req.requester.email)) {   // der Absender selbst: nichts senden, Fassung merken
    await reqParKeep(req, json, bytes);
    reqSigned = false; reqAttNew.clear(); state.dirty = false; renderReqBar(); renderAnns();
    return status(I18N.t('Ihre Unterschrift ist gespeichert. Sobald die Fassungen der anderen zurück sind, diese hier öffnen – PDFMy führt dann zusammen.'));
  }
  const m = await reqMail(req, await reqSeal(bytes), reqFile(req, ` – ${reqSafe(s.name || s.email)} – unterschrieben.pdf`), { back: i });
  reqSigned = false; reqAttNew.clear(); state.dirty = false; renderReqBar(); renderAnns();
  status(`Danke! ${emlDone(m.opened, m.to)}`);
}
// Absender: zurückgekommene Fassung merken (nur, wenn darin jemand dieser Stufe unterschrieben hat) und Zwischenstand zeigen
async function reqParKeep(r, json, bytes) {
  try {
    const nx = SigReq.next(r); if (nx < 0) return;
    const g = SigReq.stageOf(r, nx), who = SigReq.signedIn(r, g), list = (await idb.get(reqParKey(r.id))) || [];
    if (who.length) {
      const sha = await sha256(bytes);
      if (!list.some(x => x.sha === sha)) { list.push({ g, who, json, bytes: new Uint8Array(bytes), sha, at: new Date().toISOString() }); await idb.put(reqParKey(r.id), list); }
    }
    await reqParUpdate(list);
  } catch (e) { console.warn('Zwischenstand merken:', e); toast(I18N.t('Diese Fassung ließ sich in diesem Browser nicht merken – bitte erneut öffnen.'), 8000); }
}
async function reqParUpdate(list) {
  const r = req, nx = r && !reqDraft ? SigReq.next(r) : -1; if (nx < 0) { reqPar = null; return renderReqBar(); }
  list ||= (await idb.get(reqParKey(r.id))) || [];
  const g = SigReq.stageOf(r, nx), mem = SigReq.members(r, g), have = new Set(SigReq.signedIn(r, g));
  for (const x of list) if (x.g === g) for (const j of x.who) have.add(j);
  reqPar = { g, have: mem.filter(j => have.has(j)), miss: mem.filter(j => !have.has(j)) };
  renderReqBar();
}
// Anlagen einer Person aus ihrer zurückgesandten Fassung holen (Prüfsumme muss zur Anfrage passen)
async function reqParAtt(bytes, s) {
  if (!s.att?.length || !bytes) return;
  const list = await pdfAttachments(await openPdf(bytes.slice()));
  for (const a of s.att) {
    const f = list.find(x => x.filename === a.name && x.content); if (!f) continue;
    const data = new Uint8Array(f.content); if (await sha256(data) !== a.sha) continue;
    reqAttNew.set(a.sha, { name: a.name, bytes: data, mime: 'application/octet-stream', who: s.name });
  }
}
async function reqMerge() {
  if (!req || reqDraft || !reqFromMe) return;
  const nx = SigReq.next(req); if (nx < 0) return;
  try {
    status('Führe die Unterschriften zusammen …');
    if (!reqHash && reqBytes) reqHash = await sha256(reqBytes);
    const g = SigReq.stageOf(req, nx), list = ((await idb.get(reqParKey(req.id))) || []).filter(x => x.g === g);
    // Grundlage = die geöffnete Fassung; wer darin unterschrieben hat, bekommt deren Prüfsumme als „zurückgesandte Fassung“
    for (const j of SigReq.signedIn(req, g)) if (!req.signers[j].ret && !req.signers[j].here && req.signers[j].email !== req.requester.email && reqHash) req.signers[j] = { ...req.signers[j], ret: reqHash };
    const copies = list.filter(x => x.sha !== reqHash).map(x => ({ r: SigReq.parse(x.json), ret: x.sha, bytes: x.bytes })).filter(c => c.r);
    const { r, added } = SigReq.merge(req, copies, { by: S.author || req.requester.name });
    const miss = SigReq.members(r, g).filter(j => r.signers[j].status !== SigReq.DONE);
    if (miss.length) return status(I18N.t(`Es fehlt noch die Fassung von ${miss.map(j => r.signers[j].name).join(', ')}.`));
    req = r;
    for (const a of added) {
      const s = req.signers[a.i];
      let drawn = true;
      for (const k of a.fields) {
        const f = req.fields[k], t = f.t || 'sign'; if (!f.pg) continue;
        pushUndo(f.pg);
        if (t === 'sign' || t === 'initials') { if (a.imgs[k]) await reqDrawSig(f, a.imgs[k]); else drawn = false; }
        else reqDrawText(f, t === 'check' ? (f.v ? '✓' : '') : String(f.v || '').trim());
      }
      await reqParAtt(a.copy.bytes, s);
      // Nicht übertragbar (anderes PDF-Programm) oder andere Ausgangsfassung (z. B. nach Weitergeben): zurückgesandte Fassung unverändert beilegen
      const inBase = reqBytes && s.hash && window.PdfInc ? (await PdfInc.contains(reqBytes, [s.hash]))[0] : false;
      if ((!drawn || s.ext || !inBase) && a.copy.bytes) {
        const nm = `${I18N.t('Fassung')} – ${reqSafe(s.name || s.email)}.pdf`, sha = a.copy.ret || await sha256(a.copy.bytes);
        req.signers[a.i] = { ...s, att: [...(s.att || []), { name: nm, sha, size: a.copy.bytes.length, at: new Date().toISOString() }].slice(-10) };
        reqAttNew.set(sha, { name: nm, bytes: a.copy.bytes, mime: 'application/pdf', who: s.name });
      }
    }
    const done = SigReq.complete(req);
    if (!done) req = SigReq.markSentOpen(req);
    let bytes = await reqIncremental(done);
    if (!bytes) { reqAudit = done; try { bytes = await reqPdf(); } finally { reqAudit = false; } }
    let sealed = null; if (done && !req.lock) { const sl = await reqTrySeal(bytes); bytes = sl.bytes; sealed = sl.sealed; }
    const name = reqFile(req, done ? ' – unterschrieben.pdf' : ' – zur Unterschrift.pdf');
    let rel = ''; if (state.outDir) { const w = await deliver(bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; }
    const m = await reqMail(req, await reqSeal(bytes), name);
    if (sealed) await reqSealNote(sealed, rel);
    await reqJournal(req);
    try { await idb.del(reqParKey(req.id)); } catch {}
    // Die zusammengeführte Datei ist ab jetzt der Stand dieses Geräts (Übersicht, Versiegeln)
    reqBytes = bytes; reqHash = await sha256(bytes); reqBase = { pages: docPages().slice(), rot: docPages().map(p => p.rotation), ids: new Set(docPages().flatMap(p => p.annots.map(a => a.id))) };
    reqIsSealed = !!sealed; reqSignedIds.clear(); reqPar = null; reqSigned = false; reqAttNew.clear(); state.dirty = false; renderReqBar(); renderAnns();
    const put = rel ? ' ' + I18N.t(`Abgelegt: ${rel}.`) : '';
    status(done ? `${I18N.t('Zusammengeführt – alle haben unterschrieben.')} ${emlDone(m.opened, m.to) + reqSealMsg(sealed)}${put}` : `${I18N.t('Die Unterschriften sind zusammengeführt.')} ${emlDone(m.opened, m.to)}${put}`);
  } catch (e) { console.error(e); status(`${I18N.t('Zusammenführen nicht möglich')}: ${I18N.t(e.message)}`); }
}
// Absender: In einer zurückgekommenen Fassung hat jemand der Stufe in einem anderen PDF-Programm unterschrieben
async function reqParExt(k) {
  const s = req.signers[k]; if (!s || !confirm(I18N.t(`${s.name} hat diese Fassung in einem anderen PDF-Programm ausgefüllt und unterschrieben?`))) return;
  if (!reqHash && reqBytes) reqHash = await sha256(reqBytes);
  req = SigReq.markSigned(req, k, { hash: reqHash, ext: true }); reqExt = false;
  await reqParKeep(req, SigReq.serialize(req, f => docPages().indexOf(f.pg)), reqBytes);
  renderAnns(); status(I18N.t(`Als unterschrieben übernommen: ${s.name}.`));
}
$('#reqDecCancel').onclick = () => $('#reqDecDlg').close();
$('#reqDecForm').onsubmit = async ev => {
  ev.preventDefault(); $('#reqDecDlg').close();
  const i = reqMine(); if (i < 0) return;
  try {
    req.fields.forEach(f => { if (f.s === i) delete f.img; });
    req = SigReq.decline(req, i, { reason: $('#reqDecWhy').value });
    for (const p of docPages()) p.annots = p.annots.filter(a => !reqSignedIds.has(a.id));   // eigene, noch nicht versendete Unterschrift wieder entfernen
    const bytes = await reqSeal(await reqIncremental(false) || await reqPdf()), m = await reqMail(req, bytes, reqFile(req, ' – abgelehnt.pdf'));
    reqSigned = false; state.dirty = false; renderReqBar(); renderAnns();
    status(`Abgelehnt. ${emlDone(m.opened, m.to)}`);
  } catch (e) { console.error(e); status(`Ablehnen nicht möglich: ${e.message}`); }
};
/* ---------- Weitergeben an Vertretung: Person ersetzen, E-Mail an die Vertretung (Absender in Kopie) ---------- */
$('#reqDelCancel').onclick = () => $('#reqDelDlg').close();
$('#reqDelName').addEventListener('change', () => { const m = $('#reqDelMail'); if (!m.value && team[$('#reqDelName').value.trim()]) m.value = team[$('#reqDelName').value.trim()]; });
$('#reqDelForm').onsubmit = async ev => {
  ev.preventDefault();
  const i = reqMine(); if (i < 0) return $('#reqDelDlg').close();
  let r; try { r = SigReq.delegate(req, i, { name: $('#reqDelName').value, email: $('#reqDelMail').value, reason: $('#reqDelWhy').value }); }
  catch (e) { $('#reqDelErr').textContent = I18N.t(e.message); return; }
  $('#reqDelDlg').close();
  try {
    for (const p of docPages()) p.annots = p.annots.filter(a => !reqSignedIds.has(a.id));   // eigene, noch nicht versendete Eintragungen entfernen
    reqSignedIds.clear(); reqSigned = false; r.fields.forEach(f => { if (f.s === i) delete f.img; });
    req = SigReq.markSent(r, i);
    const bytes = await reqSeal(await reqIncremental(false) || await reqPdf()), m = await reqMail(req, bytes, reqFile(req, ' – zur Unterschrift.pdf'), { who: [i] });
    state.dirty = false; renderReqBar(); renderAnns();
    status(`Weitergegeben an ${req.signers[i].name}. ${emlDone(m.opened, m.to)}${req.lock ? ' Den Zugangscode bekommt die Vertretung vom Absender.' : ''}`);
  } catch (e) { console.error(e); status(`Weitergeben nicht möglich: ${e.message}`); }
};
/* ---------- Vor Ort unterschreiben: der Absender reicht sein Gerät (Tablet, Laptop) weiter ----------
   Kein Versand nötig; im Protokoll steht „vor Ort, Gerät des Absenders“ und die Prüfsumme der gezeigten Fassung.
   Optional mit PIN: Zurück zum Absender nur mit der PIN, damit am weitergereichten Gerät nichts anderes geändert wird. */
async function reqHereHash() { reqHash = await sha256(await reqPdf()); }
async function reqHereStart() {
  if (!reqSignCheck()) return;
  const pin = prompt(I18N.t('Gerät weitergeben: Optional eine PIN festlegen, die Sie zum Zurückholen eingeben (leer lassen = ohne PIN).'), '');
  if (pin == null) return;
  try {
    status('Bereite die Unterschrift vor Ort vor …');
    reqPin = pin.trim(); reqHere = true; reqFromMe = true; req.via = 'vorort'; delete req.lock;   // vor Ort reist keine Datei – kein Zugangscode
    await reqHereHash();
    req = SigReq.markHere(req, 0); reqDraft = false; reqArm = -1; reqSigned = false; reqSignedIds.clear();
    await reqJournal(req, { rel: '', sha: reqHash });
    renderReqBar(); renderAnns(); reqCursor = -1; reqNextField();   // geführt (app-v405): direkt ins erste Feld
    try { await document.documentElement.requestFullscreen?.(); } catch {}
    status(`Bitte das Gerät an ${req.signers[0].name} weitergeben.`);
  } catch (e) { console.error(e); reqHere = false; status(`Vor Ort nicht möglich: ${e.message}`); }
}
function reqHerePin() {
  if (!reqPin) return true;
  for (;;) {
    const v = prompt(I18N.t('Zurück zum Absender: Bitte die PIN eingeben.'), ''); if (v == null) return false;
    if (v.trim() === reqPin) return true; alert(I18N.t('Die PIN stimmt nicht.'));
  }
}
async function reqHereFinish() {
  const i = reqMine(); if (i < 0 || !reqSigned) return;
  if (!reqHerePin()) return;
  try {
    req = SigReq.markSigned(req, i, { hash: reqHash, here: true }); reqSigned = false; reqSignedIds.clear();
    const j = SigReq.next(req);
    if (j >= 0) {
      if (!req.signers[j].email || confirm(I18N.t(`${req.signers[i].name} hat unterschrieben. Unterschreibt ${req.signers[j].name} ebenfalls hier vor Ort?`))) {   // ohne Adresse: nur hier möglich
        await reqHereHash(); req = SigReq.markHere(req, j); await reqJournal(req);
        renderReqBar(); renderAnns(); reqCursor = -1; reqNextField();   // geführt: nächste Person beginnt im ersten eigenen Feld
        return status(`Bitte das Gerät an ${req.signers[j].name} weitergeben.`);
      }
      // Rest per E-Mail: wie gewohnt weiter zur nächsten Person
      reqHere = false; try { await document.exitFullscreen?.(); } catch {}
      req = SigReq.markSentOpen(req);
      const bytes = await reqPdf(), m = await reqMail(req, bytes, reqFile(req, ' – zur Unterschrift.pdf'));
      await reqJournal(req); state.dirty = false; renderReqBar(); renderAnns();
      return status(`${req.signers[i].name} hat vor Ort unterschrieben. ${emlDone(m.opened, m.to)}`);
    }
    // Alle fertig: Prüfprotokoll anhängen, ablegen und allen eine Kopie anbieten
    reqHere = false; try { await document.exitFullscreen?.(); } catch {}
    let bytes; reqAudit = true; try { bytes = await reqPdf(); } finally { reqAudit = false; }
    const sl = await reqTrySeal(bytes); bytes = sl.bytes;   // Abschluss versiegeln (eigenes Zertifikat oder Dokumentzeitstempel)
    const name = reqFile(req, ' – unterschrieben.pdf');
    let rel = ''; if (state.outDir) { const w = await deliver(bytes, name, 'application/pdf'); rel = w?.slice(state.outDir.name.length + 1) || ''; } else download(bytes, name, 'application/pdf');
    await reqJournal(req, { rel, sha: await sha256(bytes) });
    if (sl.sealed) await reqSealNote(sl.sealed);
    const m = req.requester.email || req.signers.some(s => s.email) ? await reqMail(req, bytes, name) : null;   // vor Ort ohne Adressen (app-v407): nur speichern
    state.dirty = false; renderReqBar(); renderAnns();
    status(`Alle haben vor Ort unterschrieben.${rel ? ` Abgelegt: ${rel}.` : ' Die PDF ist gespeichert.'} ${(m ? emlDone(m.opened, m.to) : '') + reqSealMsg(sl.sealed)}`);
  } catch (e) { console.error(e); status(`Abschließen nicht möglich: ${e.message}`); }
}
async function reqHereCancel() {
  if (!reqHerePin()) return;
  for (const p of docPages()) p.annots = p.annots.filter(a => !reqSignedIds.has(a.id));
  reqSignedIds.clear(); reqSigned = false; reqHere = false;
  try { await document.exitFullscreen?.(); } catch {}
  const j = SigReq.next(req);
  if (!SigReq.doneCount(req)) { reqDraft = true; renderReqBar(); renderAnns(); return status('Vor Ort abgebrochen – die Anfrage ist wieder im Entwurf.'); }
  // Einige haben schon vor Ort unterschrieben: Rest per E-Mail oder später
  if (j >= 0 && req.signers[j].email && confirm(I18N.t(`Vor Ort beendet. Die Anfrage per E-Mail an ${req.signers[j].name} weitersenden?`))) {
    try {
      req = SigReq.markSentOpen(req);
      const m = await reqMail(req, await reqPdf(), reqFile(req, ' – zur Unterschrift.pdf'));
      await reqJournal(req); state.dirty = false; renderReqBar(); renderAnns();
      return status(emlDone(m.opened, m.to));
    } catch (e) { console.error(e); return status(`Weitersenden nicht möglich: ${e.message}`); }
  }
  await reqJournal(req); renderReqBar(); renderAnns();
  status('Vor Ort beendet. Der Stand steht im Posteingangsbuch.');
}
const reqSignedIds = new Set();
async function reqInfoShow() {
  if (!req) return;
  // Echtheit: Steckt die Fassung, die jede Person bekommen hat, unverändert in dieser Datei? (nur bei einer geöffneten Fassung)
  // Mit Zugangscode wird die Datei für jede Person neu verschlüsselt – „unverändert enthalten“ lässt sich dann nicht nachrechnen
  const ok = reqBytes && !reqDraft && !req.lock && window.PdfInc ? await PdfInc.contains(reqBytes, req.signers.map(s => s.hash)) : null;
  const signed = req.signers.filter(s => s.hash), good = ok ? req.signers.filter((s, i) => s.hash && ok[i]).length : 0;
  const head = !ok || !signed.length ? '' : good === signed.length
    ? `<p class="reqok">✓ Echtheit geprüft: Alle ${signed.length} unterschriebenen Fassungen sind unverändert in dieser Datei enthalten – spätere Schritte haben nur ergänzt.</p>`
    : `<p class="reqwarn">${good} von ${signed.length} Fassungen sind unverändert enthalten. Die übrigen lassen sich nicht nachweisen – die Datei wurde dazwischen neu gespeichert (z. B. in einem anderen PDF-Programm) oder verändert.</p>`;
  const cell = i => !ok || !req.signers[i].hash ? '–' : ok[i] ? '✓ unverändert enthalten' : '– nicht nachweisbar';
  const w = SigReq.waiting(req);
  const seit = n => n === 0 ? 'Seit heute' : n === 1 ? 'seit 1 Tag' : `seit ${n} Tagen`, late = n => n === 1 ? 'überfällig seit 1 Tag' : `überfällig seit ${n} Tagen`;
  // Teile einzeln übersetzen und erst dann zusammensetzen – zusammengesetztes HTML erkennen die Übersetzungsmuster nicht
  const T = (k, ...v) => String(I18N.t(k)).replace(/\{(\d+)\}/g, (all, n) => v[n] != null ? v[n] : all), L = k => esc(I18N.t(k));
  const due = !w?.due ? '' : ' ' + T('· Frist {0}: {1}', esc(SigReq.day(w.due)), w.dueDays < 0 ? `<b class="reqlate">${L(late(-w.dueDays))}</b>` : w.dueDays === 0 ? `<b class="reqlate">${L('heute fällig')}</b>` : L(w.dueDays === 1 ? 'noch 1 Tag' : `noch ${w.dueDays} Tage`));
  const wl = w ? `<p class="reqwait" translate="no">${T('Wartet auf <b translate="no">{0}</b>{1} · {2}{3}{4}', esc(w.name), w.stage.key === 'offen' ? '' : ` – ${L(w.stage.label)} ${esc(SigReq.fmt(w.stage.at))}`, L(seit(w.days)), due, w.after ? ' ' + T('· danach: <span translate="no">{0}</span>', esc(w.after)) : '')}</p>` : '';
  const last = req.log.filter(l => l.what === 'abgeschlossen').pop(), dur = last ? Math.round((new Date(last.at) - new Date(req.created)) / 86400000) : -1;
  const fin = dur >= 0 ? `<p class="reqok" translate="no">${T('✓ Abgeschlossen {0} – {1}.', esc(SigReq.fmt(last.at)), L(dur < 1 ? 'am selben Tag' : dur === 1 ? 'nach 1 Tag' : `nach ${dur} Tagen`))}</p>` : '';
  // Siegel: Signatur bzw. Dokumentzeitstempel über die ganze fertige Datei – gültig und seitdem unverändert?
  let seal = '';
  if (reqBytes && SigReq.complete(req) && reqSealedIn(reqBytes)) try {
    await loadForge(); const v = await PdfVerify.verify(reqBytes), sl = v[v.length - 1], when = sl.time || sl.m;
    const by = sl.docTimestamp ? T('Dokumentzeitstempel von {0}', esc(sl.signer?.cn || sl.signer?.o || '?')) : T('Zertifikat von {0}', esc([sl.signer?.cn || sl.name, sl.signer?.o].filter(Boolean).join(', ') || '?'));
    seal = sl.intact && sl.valid ? `<p class="reqok" translate="no">🔒 ${T('Versiegelt {0} – {1}. Die Datei ist seitdem unverändert.', esc(when ? SigReq.fmt(when.toISOString()) : ''), by)}</p>`
      : `<p class="reqwarn">🔓 ${L('Das Siegel ist verletzt: Die Datei wurde nach dem Versiegeln verändert oder das Siegel ist nicht prüfbar.')}</p>`;
  } catch (e) { console.warn('Siegel prüfen:', e); }
  const adv = reqFromMe ? SigReq.advice(w) : null;
  const wa = adv ? `<p class="${adv.urgent ? 'reqwarn' : 'hint'}" translate="no">➜ ${L(adv.text)}</p>` : '';
  const steps = s => SigReq.steps(s).map(x => `${x.label} <small>${esc(SigReq.fmt(x.at))}</small>`).join('<br>') || 'Offen – noch nicht gesendet';
  const extra = [req.withdrawn ? `<p class="reqwarn">${L('Zurückgezogen')} ${esc(SigReq.fmt(req.withdrawn))}</p>` : '',
    req.expires ? `<p class="${SigReq.expired(req) ? 'reqwarn' : 'hint'}" translate="no">${T('Gültig bis {0}', esc(SigReq.day(req.expires)))}${SigReq.expired(req) ? ' – ' + L('abgelaufen') : ''}</p>` : '',
    req.pay ? `<p class="hint" translate="no">${esc(SigReq.payText(req, s => I18N.t(s), SigReq.complete(req))).replace(/\n/g, '<br>')}</p>` : '',
    req.lock ? `<p class="hint">Diese Anfrage reist mit Zugangscode: Die PDF wird für jede Person neu verschlüsselt. Die Prüfsummen belegen die Fassung je Person; der Nachweis „unverändert enthalten“ entfällt.</p>` : ''].join('');
  $('#reqInfoBody').innerHTML = `<p><b translate="no">${esc(req.title)}</b> · ${SigReq.doneCount(req)} von ${req.signers.length} unterschrieben</p>${fin + seal}${wl}${wa + extra}${head}<table class="reqtab"><thead><tr><th>Person</th><th>Verlauf</th>${ok ? '<th>Echtheit</th>' : ''}<th>Prüfsumme (SHA-256)</th></tr></thead><tbody>${req.signers.map((s, i) => `<tr><td translate="no">${esc(s.name)}<br><small>${esc(s.email)}</small>${SigReq.parallel(req) ? `<br><small>${SigReq.together(req, i) ? T('Stufe {0} – gleichzeitig', SigReq.stageNo(req, i)) : T('Stufe {0}', SigReq.stageNo(req, i))}</small>` : ''}</td><td class="reqsteps">${steps(s)}${reqAttList(s, i)}${s.ext ? '<br><small>in einem anderen PDF-Programm</small>' : ''}${s.reason ? `<br><small translate="no">${esc(s.reason)}</small>` : ''}</td>${ok ? `<td>${cell(i)}</td>` : ''}<td><code>${esc(s.hash || '–')}</code></td></tr>`).join('')}</tbody></table><p class="hint">„Gesendet“: PDFMy hat die E-Mail vorbereitet. „Empfangen“ und „Gelesen“ hält PDFMy fest, wenn die Person die PDF in PDFMy öffnet und jede Seite ansieht – ohne Server sehen Sie das, sobald eine neuere Fassung bei Ihnen ankommt. Schneller geht es mit der Lesebestätigung, die jede Anfrage-E-Mail anfordert, wenn das Mail-Programm sie unterstützt.</p>`;
  $('#reqInfoDlg').showModal();
}
$('#reqInfoClose').onclick = () => $('#reqInfoDlg').close();
// Anlagen je Person in der Übersicht; eigene, noch nicht versandte Anlagen lassen sich wieder entfernen
const reqAttList = (s, i) => (s.att || []).map(a => `<br><small translate="no">📎 ${esc(a.name)}</small>${i === reqMine() && reqAttNew.has(a.sha) ? ` <button type="button" class="linkbtn" data-attrm="${esc(a.sha)}">${esc(I18N.t('Entfernen'))}</button>` : ''}`).join('');
$('#reqInfoBody').addEventListener('click', ev => {
  const b = ev.target.closest('[data-attrm]'); if (!b || !req) return;
  req = SigReq.removeAttachment(req, reqMine(), b.dataset.attrm); reqAttNew.delete(b.dataset.attrm);
  renderReqBar(); reqInfoShow(); status('Anlage entfernt.');
});
// „Anlage beifügen …“: Datei(en) wählen – höchstens 20 MB je Datei und 25 MB zusammen (E-Mail-Anhang)
$('#reqAttFile').onchange = async ev => {
  const files = [...ev.target.files]; ev.target.value = '';
  const i = reqMine(); if (i < 0 || !files.length) return;
  let added = 0;
  for (const f of files) {
    const total = [...reqAttNew.values()].reduce((n, a) => n + a.bytes.length, 0);
    if (f.size > 20 * 1048576 || total + f.size > 25 * 1048576) { toast(I18N.t(`„${f.name}“ ist zu groß – Anlagen dürfen zusammen höchstens 25 MB haben (E-Mail).`), 8000); continue; }
    try {
      const bytes = new Uint8Array(await f.arrayBuffer()), sha = await sha256(bytes);
      req = SigReq.addAttachment(req, i, { name: f.name, sha, size: f.size });
      reqAttNew.set(sha, { name: req.signers[i].att.find(a => a.sha === sha).name, bytes, mime: f.type, who: req.signers[i].name }); added++;
    } catch (e) { toast(I18N.t(e.message), 6000); }
  }
  if (!added) return;
  state.dirty = true; renderReqBar();
  status(added === 1 ? 'Anlage beigefügt – sie reist beim Weitersenden in der PDF mit (unter „Übersicht“ wieder entfernen).' : `${added} Anlagen beigefügt – sie reisen beim Weitersenden in der PDF mit.`);
};
// „Ich bin …“: Person einer gleichzeitigen Stufe meldet sich auf diesem Gerät
function reqIam(k) {
  if (!req || !SigReq.open(req).includes(k)) return;
  reqWho = k; req = SigReq.markOpened(req, k); reqTrack = k; reqSeen = new Set();
  renderReqBar(); renderAnns(); const f = req.fields.find(x => x.s === k && x.pg); if (f) reqGoto(f);
  window.reqSeenPage?.(cur());
}
/* Schrittanzeige für die unterschreibende Person (app-v405): „Schritt 2 von 3: Unterschreiben · …“
   Schritte: Angaben ausfüllen (nur wenn es Textfelder gibt) → Unterschreiben → Zurücksenden bzw. Gerät zurückgeben */
function reqStepText(i) {
  if (!req || i < 0) return '';
  const need = req.fields.some(f => f.s === i && f.t === 'text' && f.pg), filled = !SigReq.missing(req, i).some(f => f.pg);
  const steps = [...(need ? ['Angaben ausfüllen'] : []), 'Unterschreiben', reqHere ? 'Gerät zurückgeben' : 'Zurücksenden'];
  const k = reqSigned ? steps.length : need && !filled ? 1 : steps.length - 1;
  return I18N.t(`Schritt ${k} von ${steps.length}:`) + ' ' + I18N.t(steps[k - 1]) + ' · ';
}
function renderReqBar() {
  const bar = $('#reqBar'); bar.hidden = !req; if (!req) return;
  const n = req.signers.length, d = SigReq.doneCount(req), i = reqMine(), b = (id, t, cls = '') => `<button type="button" class="linkbtn${cls}" data-rq="${id}">${t}</button>`;
  let text, btns;
  const di = SigReq.declined(req);
  if (reqDraft) {
    text = req.serial ? `Serienversand „${req.title}“ an ${req.serial.length} Empfänger: Felder setzen` : `Unterschriftsanfrage „${req.title}“: Felder setzen`;
    btns = `<label class="hint">Feldart <select id="reqType">${Object.entries(SigReq.TYPES).map(([k, v]) => `<option value="${k}"${k === reqType ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` + req.signers.map((s, k) => { const c = req.fields.filter(f => f.s === k).length; return `<button type="button" class="linkbtn" data-rarm="${k}"${k === reqArm ? ' aria-pressed="true"' : ''}>${k === reqArm ? '➜ ' : ''}${req.serial ? 'Feld für Empfänger' : `Feld für ${esc(s.name)}`}${c ? ` (${c})` : ''}</button>`; }).join('') + (reqHereOnly ? b('here', 'Vor Ort unterschreiben lassen …', ' strong') : b('send', req.serial ? `An ${req.serial.length} Empfänger senden …` : 'Per E-Mail senden …') + (req.serial ? '' : b('msend', 'Per Messenger senden …') + b('here', 'Vor Ort unterschreiben lassen …'))) + b('edit', 'Ändern …') + b('tpl', 'Als Vorlage speichern …') + b('cancel', 'Abbrechen');
  } else if (req.withdrawn) {
    text = I18N.t(`Diese Anfrage wurde am ${SigReq.fmt(req.withdrawn)} zurückgezogen – bitte nicht mehr unterschreiben.`);
    btns = b('info', 'Übersicht');
  } else if (di >= 0) {
    text = `„${req.title}“ wurde von ${req.signers[di].name} abgelehnt${req.signers[di].reason ? `: ${req.signers[di].reason}` : ''}`;
    btns = b('info', 'Übersicht');
  } else if (i >= 0 && reqHere) {
    // Vor Ort: großes, klares Feld für die Person am Gerät; zurück nur über „Fertig“ (mit PIN, falls gesetzt)
    text = reqStepText(i) + I18N.t(`Vor Ort: ${req.signers[i].name} unterschreibt auf diesem Gerät (${d} von ${n} unterschrieben)`);
    btns = (reqSigned ? b('herefin', 'Fertig – Gerät zurückgeben', ' strong') : (reqMyFields().length > 1 ? b('nextf', 'Nächstes Feld →') : '') + b('sign', 'Hier unterschreiben', ' strong')) + b('hereback', 'Abbrechen');
  } else if (i >= 0) {
    const parts = [`${req.requester.name || req.requester.email} bittet um Unterschrift: ${req.signers[i].name} ist dran (${d} von ${n} unterschrieben)`];
    const tw = SigReq.together(req, i) ? SigReq.members(req, SigReq.stageOf(req, i)).filter(j => j !== i).map(j => req.signers[j].name) : [];
    if (tw.length) parts.push(`– gleichzeitig mit ${tw.join(', ')}`);
    const need = req.fields.filter(f => f.s === i && f.t === 'text' && f.pg);
    if (need.length && !reqSigned) parts.push(`– ${need.filter(f => String(f.v || '').trim()).length} von ${need.length} Angaben ausgefüllt`);
    const wt = SigReq.waiting(req);
    if (wt?.due) parts.push(wt.dueDays < 0 ? `– Frist ${SigReq.day(wt.due)} ist überschritten` : wt.dueDays === 0 ? '– Frist: heute' : `– Frist: ${SigReq.day(wt.due)}`);
    if (reqExt && !reqSigned) parts.push(`– ${req.signers[i].name} hat offenbar in einem anderen PDF-Programm unterschrieben`);
    if (SigReq.expired(req)) parts.push(`– abgelaufen am ${SigReq.day(req.expires)}: bitte beim Absender eine neue Anfrage anfordern`);
    const nAtt = req.signers[i].att?.length || 0;
    if (req.attach && !reqSigned) parts.push(nAtt ? `– beigefügt: ${nAtt === 1 ? '1 Anlage' : nAtt + ' Anlagen'}` : `– bitte beifügen: ${req.attach}`);
    text = reqStepText(i) + parts.map(p => I18N.t(p)).join(' ');   // jeden Teil für sich übersetzen
    const ready = !SigReq.missing(req, i).some(f => f.pg);   // alle Angaben da → Unterschreiben ist der nächste Schritt
    btns = (reqSigned ? b('fwd', SigReq.backToSender(SigReq.markSigned(req, i), i) ? 'Unterschrieben – zurücksenden' : 'Unterschrieben – weitersenden', ' strong') : (reqExt ? b('ext', 'Als unterschrieben übernehmen …', ' strong') : '') + (reqMyFields().length > 1 ? b('nextf', 'Nächstes Feld →') : '') + b('sign', 'Hier unterschreiben', ready && !reqExt ? ' strong' : '')) + (reqSigned ? '' : b('att', req.signers[i].att?.length ? `Anlage beifügen (${req.signers[i].att.length}) …` : 'Anlage beifügen …', req.attach && !req.signers[i].att?.length ? ' strong' : '')) + b('info', 'Übersicht') + (req.via === 'messenger' && req.rt && req.signers[i].readAt && !reqConfirmed ? b('rconf', 'Lesebestätigung senden', ' strong') : '') + b('decline', 'Ablehnen …') + (reqSigned ? '' : b('deleg', 'Weitergeben …')) + (reqSigned || reqExt ? '' : b('ext', 'In anderem Programm unterschrieben …'));
  } else if (SigReq.open(req).length && reqFromMe) {
    // Absender, gleichzeitige Stufe: Zwischenstand der zurückgekommenen Fassungen, Zusammenführen sobald alle da sind
    const o = SigReq.open(req), g = SigReq.stageOf(req, o[0]), mem = SigReq.members(req, g), nm = j => req.signers[j].name || req.signers[j].email;
    const have = reqPar?.g === g ? reqPar.have : SigReq.signedIn(req, g), miss = mem.filter(j => !have.includes(j));
    const parts = [`„${req.title}“: ${mem.map(nm).join(', ')} unterschreiben gleichzeitig (Stufe ${SigReq.stageNo(req, o[0])} von ${SigReq.stages(req).length})`];
    if (have.length) parts.push(`– eingegangen: ${have.map(nm).join(', ')}`);
    parts.push(miss.length ? `– es fehlt noch: ${miss.map(nm).join(', ')}` : '– alle Fassungen sind da');
    text = parts.map(p => I18N.t(p)).join(' ');
    btns = (miss.length ? '' : b('pmerge', SigReq.afterStage(req, o[0]) >= 0 ? 'Zusammenführen und weitersenden' : 'Zusammenführen und abschließen', ' strong'))
      + (reqExt ? o.map(j => `<button type="button" class="linkbtn" data-rext="${j}">${esc(I18N.t(`${nm(j)}: in anderem Programm unterschrieben …`))}</button>`).join('') : '') + b('info', 'Übersicht');
  } else if (SigReq.open(req).length) {
    // Gleichzeitige Stufe, Person unbekannt: „Ich bin …“
    const o = SigReq.open(req), nm = j => req.signers[j].name || req.signers[j].email;
    text = I18N.t(`„${req.title}“: ${o.map(nm).join(', ')} unterschreiben gleichzeitig. Wer unterschreibt auf diesem Gerät?`);
    btns = o.map(j => `<button type="button" class="linkbtn strong" data-rwho="${j}">${esc(I18N.t(`Ich bin ${nm(j)}`))}</button>`).join('') + b('info', 'Übersicht');
  } else {
    text = reqIsSealed ? `Alle ${n} haben „${req.title}“ unterschrieben ✓ – versiegelt 🔒` : `Alle ${n} haben „${req.title}“ unterschrieben ✓`;
    btns = b('info', 'Übersicht') + (reqIsSealed ? '' : b('seal', 'Abschluss versiegeln …', ' strong')) + b('audit', 'Prüfprotokoll als PDF/A');
  }
  $('#reqText').textContent = text; bar.classList.toggle('reqhere', reqHere && i >= 0);
  $('#reqText').toggleAttribute('translate', (i >= 0 || SigReq.open(req).length > 0) && !reqDraft && SigReq.declined(req) < 0 && !req.withdrawn); if ($('#reqText').hasAttribute('translate')) $('#reqText').setAttribute('translate', 'no');
  $('#reqBtns').innerHTML = btns;
}
$('#reqBtns').addEventListener('click', ev => {
  const a = ev.target.closest('[data-rarm]'); if (a) { reqArm = +a.dataset.rarm; renderReqBar(); toast(`Jetzt auf die Stelle klicken, an der ${req.signers[reqArm].name} unterschreiben soll.`, 6000); return; }
  const w = ev.target.closest('[data-rwho]'); if (w) { reqIam(+w.dataset.rwho); return; }
  const x = ev.target.closest('[data-rext]'); if (x) { reqParExt(+x.dataset.rext); return; }
  const k = ev.target.closest('[data-rq]')?.dataset.rq;
  if (k === 'send') reqSend();
  else if (k === 'msend') reqSendMessenger();
  else if (k === 'rconf') reqReadConfirm();
  else if (k === 'edit') $('#btnSigReq').click();
  else if (k === 'cancel') { window.reqReset(); renderAnns(); status('Unterschriftsanfrage verworfen.'); }
  else if (k === 'sign') { if (SigReq.expired(req) && !reqHere && !confirm(I18N.t(`Diese Anfrage ist am ${SigReq.day(req.expires)} abgelaufen. Trotzdem unterschreiben?`))) return; reqSignNow(); }
  else if (k === 'fwd') reqForward();
  else if (k === 'here') reqHereStart();
  else if (k === 'herefin') reqHereFinish();
  else if (k === 'att') $('#reqAttFile').click();
  else if (k === 'hereback') reqHereCancel();
  else if (k === 'deleg') { $('#reqDelName').value = ''; $('#reqDelMail').value = ''; $('#reqDelWhy').value = ''; $('#reqDelErr').textContent = ''; $('#reqDelDlg').showModal(); $('#reqDelName').focus(); }
  else if (k === 'tpl') reqTplSave();
  else if (k === 'nextf') reqNextField();
  else if (k === 'ext') {
    const s = req.signers[reqMine()]; if (!s) return;
    if (!confirm(`${s.name} hat diese Fassung in einem anderen PDF-Programm ausgefüllt und unterschrieben?\n\nBitte vorher auf der Seite prüfen. Danach bereitet PDFMy die E-Mail an die nächste Person vor.`)) return;
    reqSigned = true; reqForward(true);
  }
  else if (k === 'info') reqInfoShow();
  else if (k === 'decline') { $('#reqDecWhy').value = ''; $('#reqDecDlg').showModal(); $('#reqDecWhy').focus(); }
  else if (k === 'seal') reqSealNow();
  else if (k === 'pmerge') reqMerge();
  else if (k === 'audit') reqAuditPdf();
});
/* ---------- Schlagwörter ---------- */
// Vorschläge auch für das zweite, dritte … Wort: die Liste enthält „bisherige Eingabe, Vorschlag“
function tagSuggest(input, list, existing = '') {
  const v = input.value, i = v.lastIndexOf(','), head = i >= 0 ? v.slice(0, i + 1) + ' ' : '', have = new Set(Journal.tagList(v + ',' + existing).map(t => t.toLowerCase()));
  $('#tagList').innerHTML = Journal.allTags(list).filter(t => !have.has(t.tag.toLowerCase())).slice(0, 30).map(t => `<option value="${esc(head + t.tag)}"></option>`).join('');
}
$('#tags').addEventListener('focus', e => tagSuggest(e.target, jLocal()));
$('#tags').addEventListener('input', e => { state.tags = e.target.value; tagSuggest(e.target, jLocal()); });
fillTeam();
teamLoad().then(() => fillTeam());

$('#jq').addEventListener('input', () => renderJournal());
$('#jf').addEventListener('change', () => renderJournal());
$('#jBody').addEventListener('click', async ev => {
  const tr = ev.target.closest('tr[data-id]'); if (!tr) return;
  const e = jList.find(x => x.id === tr.dataset.id) || (tr.dataset.id.startsWith('f:') && { file: tr.dataset.id.slice(2) }); if (!e) return;
  if (ev.target.closest('[data-untag]')) {
    const t = ev.target.closest('[data-untag]').dataset.untag.toLowerCase();
    const e2 = await updateEntry(e.id, { tags: Journal.tagList(e.tags).filter(x => x.toLowerCase() !== t).join(', ') }); jFillFilters(); renderJournal();
    status(e2.tags ? `Schlagwörter: ${e2.tags}` : 'Schlagwörter entfernt.'); return;
  }
  if (ev.target.closest('[data-tag]')) { jFillFilters(); $('#jTag').value = ev.target.closest('[data-tag]').dataset.tag; renderJournal(); return; }
  if (!ev.target.closest('button, a, input, select, textarea, label')) return jPreview(e, tr);
  if (ev.target.closest('[data-fwd]')) openForward(e);
  else if (ev.target.closest('[data-sigrem]')) reqRemind(e);
  else if (ev.target.closest('[data-sigics]')) download(new TextEncoder().encode(SigReq.senderIcs({ id: e.sigreq, title: e.subject, due: e.deadline, expires: e.sigExp, name: e.sigName }, { tr: s => I18N.t(s) })), `${String(e.subject || 'Dokument').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)} – Erinnerungen.ics`, 'text/calendar');
  else if (ev.target.closest('[data-sigwd]')) reqWithdraw(e);
  else if (ev.target.closest('[data-open]')) {
    try {
      let dir = state.outDir; const parts = e.file.split('\\'), name = parts.pop();
      for (const p of parts) dir = await dir.getDirectoryHandle(p);
      const file = await (await dir.getFileHandle(name)).getFile();
      if (state.dirty && state.pages.length && !confirm('Aktuelles Dokument verwerfen? Es wurde noch nicht gespeichert.')) return;
      $('#jDlg').close(); resetDoc(); await importFiles([file]);
      state.fromArchive = { id: e.id && !String(e.id).startsWith('f:') ? e.id : null, file: e.file };   // Speichern → neue Version an derselben Stelle
      if (e.akte) { state.akte = e.akte; $('#akte').value = e.akte; state.akteTouched = true; }
      if (e.tags) { state.tags = e.tags; $('#tags').value = e.tags; }
      if (e.fields) { state.cf = Journal.fieldsParse(e.fields); state.cfTouched = true; cfRender(); }
    } catch (err) { status(`Datei nicht gefunden: ${e.file} (verschoben oder umbenannt?)`); }
  }
});
/* ---------- Vorschau: erste Seite des angeklickten Dokuments neben der Liste (ab 900 px Breite) ---------- */
let jSel = null;
const jPrevCache = new Map();
async function archiveFile(rel) {
  let dir = state.outDir; const parts = rel.split('\\'), name = parts.pop();
  for (const p of parts) dir = await dir.getDirectoryHandle(p);
  return (await dir.getFileHandle(name)).getFile();
}
async function jPreview(e, tr) {
  const box = $('#jPrev');
  if (!state.outDir || !e.file || matchMedia('(max-width: 899px)').matches) return;
  if (jSel === tr.dataset.id && !box.hidden) return;
  $('#jBody tr.sel')?.classList.remove('sel'); tr.classList.add('sel');
  jSel = tr.dataset.id; box.hidden = false; box.setAttribute('aria-busy', 'true');
  const name = e.file.split('\\').pop();
  let p = jPrevCache.get(e.file);
  if (!p) {
    try {
      const doc = await openPdf(new Uint8Array(await (await archiveFile(e.file)).arrayBuffer()));
      const pg = await doc.getPage(1), vp = pg.getViewport({ scale: 500 / pg.getViewport({ scale: 1 }).width });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      p = { url: c.toDataURL('image/jpeg', 0.85), pages: doc.numPages }; doc.loadingTask?.destroy?.();
    } catch (err) {
      if (err?.name === 'PasswordException') p = { err: `„${name}“ ist passwortgeschützt` };
      else if (err?.name === 'NotFoundError') p = { err: `Datei nicht gefunden: ${e.file} (verschoben oder umbenannt?)` };
      else { if (jSel === tr.dataset.id) box.hidden = true; return; }   // keine Vorschau möglich (z. B. beschädigte Datei) – Öffnen geht weiter über die Zeile
    }
    if (!p.err) { jPrevCache.set(e.file, p); if (jPrevCache.size > 30) jPrevCache.delete(jPrevCache.keys().next().value); }
  }
  if (jSel !== tr.dataset.id) return;   // inzwischen andere Zeile gewählt
  box.removeAttribute('aria-busy');
  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), text != null ? { textContent: text } : {}, props);
  if (p.err) return box.replaceChildren(el('p', p.err));
  const img = el('img', null, { src: p.url, alt: 'Vorschau' }), btn = el('button', 'Öffnen', { type: 'button', className: 'primary' });
  img.dataset.popen = btn.dataset.popen = '';
  box.replaceChildren(img, el('p', name, { translate: false }), el('p', `Seite ${1} von ${p.pages}`), btn);   // Vorlage = vorhandener Text „Seite {0} von {1}“
}
$('#jPrev').addEventListener('click', ev => {
  if (!ev.target.closest('[data-popen]')) return;
  [...$('#jBody').rows].find(r => r.dataset.id === jSel)?.querySelector('[data-open]')?.click();
});
// Tastatur: Vorschau, sobald „Öffnen“ in einer Zeile den Fokus bekommt
$('#jBody').addEventListener('focusin', ev => {
  if (!ev.target.matches('[data-open]')) return;
  const tr = ev.target.closest('tr[data-id]'), e = jList.find(x => x.id === tr.dataset.id) || (tr.dataset.id.startsWith('f:') && { file: tr.dataset.id.slice(2) });
  if (e) jPreview(e, tr);
});
$('#jExport').onclick = async () => {
  const where = await deliver(new TextEncoder().encode(Journal.toCsv(jList)), `Posteingangsbuch_${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)}.csv`, 'text/csv', null, true);
  if (where) status(`Posteingangsbuch gespeichert: ${where} – öffnet sich in Excel.`);
};
$('#jClose').onclick = () => $('#jDlg').close();
// Unverändert? Prüfsumme (SHA-256) jeder abgelegten Datei mit dem Eintrag im Buch vergleichen
$('#jVerify').onclick = async () => {
  if (!state.outDir) return status('Für die Prüfung den Ablageordner verbinden.');
  const list = jList.filter(e => e.sha256 && e.file); let ok = 0; const bad = [], gone = [];
  for (const [i, e] of list.entries()) {
    status(`Prüfe ${i + 1} von ${list.length} …`, i / list.length);
    try {
      let dir = state.outDir; const parts = e.file.split('\\'), name = parts.pop();
      for (const p of parts) dir = await dir.getDirectoryHandle(p);
      (await sha256(await (await (await dir.getFileHandle(name)).getFile()).arrayBuffer())) === e.sha256 ? ok++ : bad.push(e.file);
    } catch { gone.push(e.file); }
  }
  status(`Prüfung: ${ok} von ${list.length} Datei(en) unverändert` + (bad.length ? ` · VERÄNDERT: ${bad.join(', ')}` : '') + (gone.length ? ` · nicht gefunden (verschoben?): ${gone.length}` : '') + '.');
};
/* ---------- GoBD-Prüfprotokoll: Dateien (SHA-256), Siegel der Einträge, Lücken der Eingangsnummern, Verfahrensbeschreibung ---------- */
async function auditPdf(r) {
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...String(s)].filter(ch => cs.has(ch.codePointAt(0))).join('');
  const W = 595.28, H = 841.89, L = mm(20), R = W - mm(20), dark = rgb(0.1, 0.1, 0.1);
  let page = doc.addPage([W, H]), y = mm(22);
  const nl = (h = 14) => { y += h; if (y > H - mm(20)) { page = doc.addPage([W, H]); y = mm(20); } };
  const txt = (t, x = L, s = 10, c = dark) => { const words = safe(t).split(' '); let line = ''; for (const w of words) { const tt = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(tt, s) > R - x) { page.drawText(line, { x, y: H - y, size: s, font, color: c }); nl(s + 4); line = w; } else line = tt; } if (line) page.drawText(line, { x, y: H - y, size: s, font, color: c }); };
  txt('GoBD-Prüfprotokoll der Ablage', L, 16); nl(22);
  txt(`Erstellt: ${r.when} · von: ${r.by || '–'} · Ablageordner: ${r.dir}`, L, 9); nl(18);
  txt(`Einträge im Posteingangsbuch: ${r.total} · Dateien geprüft: ${r.checked}`, L, 11); nl(16);
  txt(`Unverändert: ${r.ok} · Verändert: ${r.changed.length} · Nicht gefunden: ${r.missing.length} · Ohne Prüfsumme: ${r.noHash} · Siegel ungültig: ${r.badSeal.length} · Ohne Siegel (vor Einführung): ${r.noSeal}`, L, 10); nl(16);
  txt(`Lücken in den Eingangsnummern: ${r.gaps.length ? r.gaps.join(', ') : 'keine'}`, L, 10); nl(16);
  txt(`Dokumente mit mehreren Fassungen: ${r.versioned}`, L, 10); nl(22);
  const list = (title, items) => { if (!items.length) return; txt(title, L, 11); nl(15); for (const it of items) { txt('• ' + it, L + 8, 9); nl(12); } nl(6); };
  list('Verändert (Prüfsumme stimmt nicht mehr):', r.changed); list('Nicht gefunden (verschoben, umbenannt oder gelöscht):', r.missing); list('Eintrag nachträglich geändert (Siegel ungültig):', r.badSeal);
  nl(6); txt('Verfahrensbeschreibung (Grundlage für die Verfahrensdokumentation)', L, 12); nl(16);
  for (const para of [
    'Eingang: Papierpost wird gescannt (Scanner, Kamera) oder digital empfangen (PDF, E-Mail, E-Rechnung). Die Texterkennung läuft lokal im Browser; Dokumente werden nicht hochgeladen.',
    'Erfassung: PDFMy liest Absender, Datum, Typ, Betrag, Frist und Aktenzeichen aus; der Bearbeiter prüft und ergänzt die Angaben (Akte, Zuständigkeit).',
    'Ablage: Speicherung als PDF/A im Ablageordner (Unterordner nach Typ/Jahr), bei E-Rechnungen zusätzlich das Original-XML. Für jede Datei wird die SHA-256-Prüfsumme im Posteingangsbuch festgehalten, dazu ein Siegel über die unveränderlichen Angaben des Eintrags und auf Wunsch eine fortlaufende Eingangsnummer.',
    'Änderungen: Wird ein abgelegtes Dokument geändert, bleibt die bisherige Fassung unverändert im Ordner „_Versionen“ erhalten; der Eintrag zählt die Version hoch und erhält die neue Prüfsumme.',
    'Aufbewahrung: Die Aufbewahrungsfristen werden je Dokumenttyp angezeigt; abgelaufene Belege werden nur verschoben („_Aufbewahrung abgelaufen“), nie gelöscht.',
    'Grenzen: Prüfsumme und Siegel machen Änderungen erkennbar. Unveränderbarkeit im Sinne der GoBD muss zusätzlich der Speicherort sicherstellen (z. B. Aufbewahrungsrichtlinien in SharePoint/Microsoft 365 oder ein WORM-Speicher) – ebenso Zugriffsrechte und Datensicherung.']) { txt(para, L, 9.5); nl(16); }
  doc.setTitle('GoBD-Prüfprotokoll'); doc.setLanguage('de-DE');
  return doc.save();
}
async function runAudit() {
  const list = await journalAll(); jList = list;
  const r = { when: new Date().toLocaleString('de-DE'), by: S.author, dir: state.outDir?.name || '(kein Ablageordner – nur Einträge geprüft)', total: list.length, checked: 0, ok: 0, changed: [], missing: [], noHash: 0, badSeal: [], noSeal: 0, versioned: 0, gaps: Journal.inNoGaps(list) };
  for (const [i, e] of list.entries()) {
    status(`Prüfe ${i + 1} von ${list.length} …`, i / list.length);
    if (+e.ver > 1) r.versioned++;
    if (!e.seal) r.noSeal++;
    else if (await sha256(new TextEncoder().encode(Journal.sealText(e))) !== e.seal) r.badSeal.push(`${e.savedAt} · ${e.sender || ''} · ${e.file || ''}`);
    if (!e.file) continue;
    if (!e.sha256) { r.noHash++; continue; }
    if (!state.outDir) continue;
    r.checked++;
    try {
      let dir = state.outDir; const parts = e.file.split('\\'), fn = parts.pop();
      for (const p of parts) dir = await dir.getDirectoryHandle(p);
      (await sha256(await (await (await dir.getFileHandle(fn)).getFile()).arrayBuffer())) === e.sha256 ? r.ok++ : r.changed.push(e.file);
    } catch { r.missing.push(e.file); }
  }
  const bytes = await auditPdf(r), d = new Date(), z = n => String(n).padStart(2, '0'), name = `GoBD-Pruefprotokoll_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}.pdf`;
  let where;
  if (state.outDir) { const dir = await state.outDir.getDirectoryHandle('_Protokolle', { create: true }); where = `${state.outDir.name}\\_Protokolle\\${await writeUnique(dir, name, bytes)}`; }
  else where = await deliver(bytes, name, 'application/pdf', null, true);
  const problems = r.changed.length + r.missing.length + r.badSeal.length + r.gaps.length;
  status(where ? `GoBD-Prüfprotokoll gespeichert: ${where} – ${problems ? `${problems} Auffälligkeit(en), siehe Protokoll` : 'keine Auffälligkeiten'}.` : 'Speichern abgebrochen.');
  return { r, bytes };
}
$('#jAudit').onclick = () => runAudit();
$('#btnJournal').onclick = () => openJournal();
renderDeadlines();
// Mit verbundener Ablage: gemeinsames Buch des Teams laden (Fristen der Kollegen erscheinen auch hier)
setTimeout(async () => { if (state.outDir) renderDeadlines(await journalAll()); }, 1500);

/* ---------- Ablegen & nächster Brief: ein Klick, ohne Dialog ---------- */
async function fileAndNext() {
  if (!state.pages.length) return;
  // Handy/Browser ohne Ordnerzugriff (Android, iPhone, Firefox): sichern über Teilen/Download, Buch wird lokal geführt
  if (!window.showDirectoryPicker) return fileAndNextSimple();
  if (!state.outDir) {
    status('Zuerst einmalig einen Ablageordner wählen – danach legt „Ablegen & nächster“ jeden Brief mit einem Klick ab.');
    await chooseOutDir(); if (!state.outDir) return;
  }
  // Ablage je Firma: Schreibrecht für den gewählten Ordner (einmal pro Sitzung bestätigen)
  if (!await permitted(state.outDir, 'readwrite', true)) return status(`Kein Schreibzugriff auf „${state.outDir.name}“.`);
  const pages = docPages();
  if (!pages.length) return status('Keine Seiten zum Ablegen.');
  const btn = $('#btnFile'); btn.disabled = true;
  try {
    await waitForOcr(pages); analyze();
    const meta = { ...state.meta }, name = filename();
    if (!await confirmNotDuplicate(meta)) return status('Nicht abgelegt (Dublette).');
    await stampInNo(pages, meta);
    const bytes = einvOriginal(pages) || await buildPdf(pages, meta, { pdfa: S.pdfa && allScans() });
    const where = `${state.outDir.name}\\${await saveToOutDir(bytes, name, meta)}`;
    // Die Datei liegt schon – scheitert nur der Bucheintrag, nicht „fehlgeschlagen“ melden (erneutes Ablegen ergäbe eine Dublette)
    const jErr = await journalAdd(meta, where, pages.length).then(() => '', e => e?.message || String(e));
    state.dirty = false; resetDoc();
    status(jErr ? `✓ Abgelegt: ${where}. Hinweis: Posteingangsbuch nicht aktualisiert (${jErr}).` : `✓ Abgelegt: ${where} (${Tools.formatBytes(bytes.length)}). Bereit für den nächsten Brief.`);
    if (state.scanHelper) openScanDialog();          // mit Scanner: gleich weiterscannen
  } catch (e) { console.error(e); status(`Ablegen fehlgeschlagen: ${e.message}`); }
  finally { btn.disabled = false; }
}
async function fileAndNextSimple() {
  const pages = docPages();
  if (!pages.length) return status('Keine Seiten zum Ablegen.');
  const btn = $('#btnFile'); btn.disabled = true;
  try {
    await waitForOcr(pages); analyze();
    const meta = { ...state.meta }, name = filename();
    if (!await confirmNotDuplicate(meta)) return status('Nicht abgelegt (Dublette).');
    await stampInNo(pages, meta);
    const bytes = einvOriginal(pages) || await buildPdf(pages, meta, { pdfa: S.pdfa && allScans() });
    const where = await deliver(bytes, name, 'application/pdf', null, false);
    if (!where) return status('Abgebrochen – der Brief ist noch offen.');
    const jErr = await journalAdd(meta, name, pages.length).then(() => '', e => e?.message || String(e));
    // Am Handy kann der Download-Weg still scheitern (z. B. installierte iPhone-App) – deshalb 20 s „Wieder öffnen“ anbieten
    const snap = snapshot(), nm = tabName(tabCur);
    state.dirty = false; resetDoc(); offerReopen(snap, nm);
    status(jErr ? `✓ Gespeichert: ${where}. Hinweis: Posteingangsbuch nicht aktualisiert (${jErr}).` : `✓ Gespeichert: ${where} (${Tools.formatBytes(bytes.length)}). Bereit für den nächsten Brief.`);
  } catch (e) { console.error(e); status(`Speichern fehlgeschlagen: ${e.message}`); }
  finally { btn.disabled = false; }
}
$('#btnFile').onclick = fileAndNext;

/* ---------- Teilen: per WhatsApp, Telegram, Webex, Signal, E-Mail … ----------
   Handy (Android, iPhone) und Windows: das System-Teilen-Menü zeigt alle installierten Apps.
   Zusätzlich am PC: E-Mail-Entwurf mit Anhang für Outlook (.eml) und Herunterladen. */
let shareFile = null;
const canShareFiles = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
async function sharePdf(bytes, name, meta = {}) {
  shareFile = { file: new File([bytes], name, { type: 'application/pdf' }), bytes, name, meta };
  // Direkt teilen, solange der Klick noch „frisch“ ist; sonst (Browser verlangt erneuten Tipp) den Teilen-Dialog zeigen
  if (canShareFiles(shareFile.file)) {
    try { await navigator.share({ files: [shareFile.file], title: name.replace(/\.pdf$/i, '') }); status(`Geteilt: ${name}`); return; }
    catch (e) { if (e.name === 'AbortError') { status('Teilen abgebrochen.'); return; } }
  }
  openShareDlg();
}
function openShareDlg() {
  const f = shareFile; if (!f) return;
  $('#shName').textContent = `${f.name} · ${Tools.formatBytes(f.bytes.length)}`;
  $('#shSystem').hidden = !canShareFiles(f.file);
  $('#shSystemHint').textContent = IS_MOBILE ? 'WhatsApp, Telegram, Webex, Signal, E-Mail, Google Drive, In Dateien sichern …' : 'Windows-Teilen: Outlook, Teams, WhatsApp, Telegram, Webex – je nachdem, was installiert ist';
  $('#shMail').hidden = IS_MOBILE;
  $('#shareDlg').showModal();
}
$('#shSystem').onclick = async () => {
  try { await navigator.share({ files: [shareFile.file], title: shareFile.name.replace(/\.pdf$/i, '') }); $('#shareDlg').close(); status(`Geteilt: ${shareFile.name}`); }
  catch (e) { if (e.name !== 'AbortError') status(`Teilen nicht möglich: ${e.message}`); }
};
$('#shMail').onclick = async () => {
  const f = shareFile, m = f.meta || {};
  const subject = [m.type, m.sender, m.subject].filter(Boolean).join(' – ') || f.name.replace(/\.pdf$/i, '');
  const body = `Guten Tag,\n\nanbei ${m.type ? 'die ' + m.type : 'das Dokument'}${m.sender ? ' von ' + m.sender : ''}${m.date ? ' vom ' + m.date.split('-').reverse().join('.') : ''}.\n\nViele Grüße${S.author ? '\n' + S.author : ''}`;
  const eml = Journal.emlDraft({ subject, body, attachments: [{ name: f.name, mime: 'application/pdf', bytes: f.bytes }] });
  $('#shareDlg').close();
  const opened = await openEml(new TextEncoder().encode(eml), f.name.replace(/\.pdf$/i, '') + '.eml');
  status(opened ? 'Neue E-Mail mit dem PDF ist in Ihrem Mail-Programm geöffnet – Empfänger eintragen und senden.' : 'E-Mail-Entwurf mit Anhang gespeichert – die .eml-Datei öffnen (unten im Browser), dann erscheint eine neue Outlook-Nachricht mit dem PDF.');
};
$('#shSave').onclick = async () => { $('#shareDlg').close(); const w = await deliver(shareFile.bytes, shareFile.name, 'application/pdf', null, true); if (w) status(`Gespeichert: ${w}`); };
$('#shCancel').onclick = () => $('#shareDlg').close();
$('#btnShareTop').onclick = () => shareDoc();
// Abgelegte Briefe direkt aus dem Posteingangsbuch teilen
$('#jBody').addEventListener('click', async ev => {
  const b = ev.target.closest('[data-share]'); if (!b) return;
  const e = jList.find(x => x.id === b.closest('tr').dataset.id); if (!e) return;
  try { const bytes = await readAblage(e.file); $('#jDlg').close(); sharePdf(bytes, e.file.split('\\').pop(), e); }
  catch { status(`Datei nicht gefunden: ${e.file}`); }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && state.pages.length && !document.querySelector('dialog[open]')) { e.preventDefault(); fileAndNext(); }
});

/* ---------- Dokumente vergleichen ---------- */
// Text einer Datei holen, ohne das offene Dokument anzutasten: PDF-Text direkt, Scans per Texterkennung
async function textOfFile(f, label) {
  const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name), parts = [];
  const ocrCanvas = async (c, i, n) => { status(`${label}: Texterkennung Seite ${i} von ${n} …`, i / n); return (await recognize(Imaging.enhance(c, 'document'))).text; };
  if (!isPdf) {
    const bmp = await loadBitmap(f), k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = Imaging.canvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return ocrCanvas(c, 1, 1);
  }
  const js = await openPdf(new Uint8Array(await f.arrayBuffer()));
  for (let i = 1; i <= js.numPages; i++) {
    const pg = await js.getPage(i), tc = await pg.getTextContent();
    let t = tc.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').trim();
    if (t.length < 20) {
      const vp = pg.getViewport({ scale: 220 / 72 }), c = Imaging.canvas(Math.round(vp.width), Math.round(vp.height)), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp, intent: 'print' }).promise;
      t = await ocrCanvas(c, i, js.numPages);
    }
    parts.push(t);
  }
  return parts.join('\n\n');
}
// Seiten einer Fassung als Bild zeichnen – für den visuellen Vergleich (offenes Dokument oder Datei)
const CMP_DPI = 96;
function cmpPagesOfOpen() { return docPages().map(p => async () => p.kind === 'pdf' ? renderPdf(p, CMP_DPI) : p.processed); }
async function cmpPagesOfFile(f) {
  if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) {
    const bmp = await loadBitmap(f), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = Imaging.canvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return [async () => c];
  }
  const js = await openPdf(new Uint8Array(await f.arrayBuffer()));
  return Array.from({ length: js.numPages }, (_, i) => async () => {
    const pg = await js.getPage(i + 1), vp = pg.getViewport({ scale: CMP_DPI / 72 }), c = Imaging.canvas(Math.round(vp.width), Math.round(vp.height)), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp, intent: 'print' }).promise; return c;
  });
}
let cmpSrc = null, cmpPage = 0, cmpShares = [];
async function cmpDiffPage(i, maxW = 900) {
  const A = cmpSrc.a[i] ? await cmpSrc.a[i]() : null, B = cmpSrc.b[i] ? await cmpSrc.b[i]() : null, ref = A || B;
  const k = Math.min(1, maxW / ref.width), w = Math.max(1, Math.round(ref.width * k)), h = Math.max(1, Math.round(ref.height * k));
  const px = src => { const c = Imaging.canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); if (src) x.drawImage(src, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  return { w, h, ...Tools.pixelDiff(px(A), px(B), w, h) };
}
async function cmpShowPage(i) {
  const n = Math.max(cmpSrc.a.length, cmpSrc.b.length); cmpPage = Math.max(0, Math.min(n - 1, i));
  $('#cmpPg').textContent = `Seite ${cmpPage + 1} von ${n}`; $('#cmpPrev').disabled = cmpPage === 0; $('#cmpNextPg').disabled = cmpPage >= n - 1;
  const r = await cmpDiffPage(cmpPage), c = $('#cmpCanvas'); c.width = r.w; c.height = r.h;
  const x = c.getContext('2d'); x.putImageData(new ImageData(r.data, r.w, r.h), 0, 0);
  x.strokeStyle = '#d97706'; x.lineWidth = 2; x.setLineDash([6, 4]); for (const b of r.regions) x.strokeRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
  const miss = !cmpSrc.a[cmpPage] ? ' – fehlt in der ersten Fassung' : !cmpSrc.b[cmpPage] ? ' – fehlt in der zweiten Fassung' : '';
  $('#cmpVisSum').textContent = r.changed ? (r.regions.length === 1 ? `1 geänderte Stelle auf dieser Seite${miss}` : `${r.regions.length} geänderte Stellen auf dieser Seite${miss}`) : 'Diese Seite sieht gleich aus.';
  c.setAttribute('aria-label', $('#cmpVisSum').textContent);
}
async function cmpVisual() {
  $('#cmpText').hidden = true; $('#cmpVis').hidden = false; $('#cmpModeText').setAttribute('aria-pressed', 'false'); $('#cmpModeVis').setAttribute('aria-pressed', 'true');
  await cmpShowPage(cmpPage);
  // Überblick: auf welchen Seiten gibt es Unterschiede? (grob, bis 60 Seiten)
  const n = Math.min(60, Math.max(cmpSrc.a.length, cmpSrc.b.length)), seq = cmpSrc;
  if (cmpShares.length) return;
  for (let i = 0; i < n; i++) { if (cmpSrc !== seq || $('#cmpVis').hidden) return; cmpShares[i] = (await cmpDiffPage(i, 300)).changed > 0; }
  const pages = cmpShares.map((v, i) => v ? i + 1 : 0).filter(Boolean);
  $('#cmpVisAll').textContent = pages.length ? `Unterschiede auf Seite ${pages.join(', ')}` : 'Alle Seiten sehen gleich aus.';
}
function cmpTextMode() { $('#cmpText').hidden = false; $('#cmpVis').hidden = true; $('#cmpModeText').setAttribute('aria-pressed', 'true'); $('#cmpModeVis').setAttribute('aria-pressed', 'false'); }
$('#cmpModeText').onclick = cmpTextMode;
$('#cmpModeVis').onclick = () => cmpVisual().catch(e => { console.error(e); status(`Visueller Vergleich nicht möglich: ${e.message}`); });
$('#cmpPrev').onclick = () => cmpShowPage(cmpPage - 1);
$('#cmpNextPg').onclick = () => cmpShowPage(cmpPage + 1);
async function compareFiles(files) {
  try {
    let a, b, nameA, nameB;
    cmpSrc = null; cmpPage = 0; cmpShares = []; $('#cmpVisAll').textContent = '';
    if (files.length === 1 && state.pages.length) {
      cmpSrc = { a: cmpPagesOfOpen(), b: await cmpPagesOfFile(files[0]) };
      status('Lese das offene Dokument …'); await waitForOcr(docPages());
      a = docPages().map(pageText).join('\n\n'); nameA = filename(); nameB = files[0].name;
      b = await textOfFile(files[0], nameB);
    } else if (files.length === 2) {
      [nameA, nameB] = files.map(f => f.name);
      cmpSrc = { a: await cmpPagesOfFile(files[0]), b: await cmpPagesOfFile(files[1]) };
      a = await textOfFile(files[0], nameA); b = await textOfFile(files[1], nameB);
    } else return status('Zum Vergleichen bitte genau zwei Dateien wählen (alte und neue Fassung).');
    showCompare(Tools.diffWords(a, b), nameA, nameB);
  } catch (e) { console.error(e); status(`Vergleich nicht möglich: ${e.message}`); }
}
function showCompare(d, nameA, nameB) {
  const ins = d.filter(x => x.op === '+').length, del = d.filter(x => x.op === '-').length;
  $('#cmpNames').innerHTML = `<del>${esc(nameA)}</del> → <ins>${esc(nameB)}</ins>`;
  $('#cmpSum').textContent = ins + del ? `${ins + del} Änderung(en): ${ins} × eingefügt, ${del} × entfernt` : 'Keine inhaltlichen Unterschiede gefunden.';
  $('#cmpOut').innerHTML = d.map(x => x.op === '=' ? esc(x.t) : `<${x.op === '+' ? 'ins' : 'del'}>${esc(x.t)}</${x.op === '+' ? 'ins' : 'del'}>`).join('');
  $('#cmpOnly').checked = false; $('#cmpOut').classList.remove('only');
  state.cmpAt = -1; cmpTextMode(); $('#cmpModeVis').disabled = !cmpSrc; $('#cmpDlg').showModal(); status('Vergleich fertig.');
}
$('#cmpOnly').onchange = e => $('#cmpOut').classList.toggle('only', e.target.checked);
$('#cmpNext').onclick = () => {
  const ch = [...$('#cmpOut').querySelectorAll('ins,del')]; if (!ch.length) return;
  ch.forEach(x => x.classList.remove('cur'));
  state.cmpAt = (state.cmpAt + 1) % ch.length; ch[state.cmpAt].classList.add('cur'); ch[state.cmpAt].scrollIntoView({ block: 'center' });
};
$('#cmpClose').onclick = () => $('#cmpDlg').close();
$('#btnCompare').onclick = () => { state.intent = 'compare'; const i = $('#intentIn'); i.accept = 'application/pdf,.pdf,image/*'; i.multiple = !state.pages.length; i.click(); };

/* ---------- Stapelverarbeitung: viele Dateien auf einmal – verkleinern, PDF/A, durchsuchbar machen oder Briefe ablegen ----------
   Läuft in einem eigenen Reiter, das geöffnete Dokument bleibt erhalten. Ergebnis als ZIP oder in einen Ordner. */
let batchStop = false;
function batchAsk(files, preset) {
  return new Promise(res => {
    const d = $('#batchDlg'), n = files.length, mb = files.reduce((s, f) => s + f.size, 0);
    $('#batchWhat').textContent = `${n === 1 ? `${n} Datei` : `${n} Dateien`} ausgewählt (${Tools.formatBytes(mb)}).`;
    $('#batchSetup').hidden = false; $('#batchRun').hidden = true; $('#batchResult').hidden = true;
    $('#batchGo').hidden = false; $('#batchGo').textContent = 'Starten'; $('#batchCancel').textContent = 'Abbrechen';
    $('#batchDirRow').hidden = !window.showDirectoryPicker;
    // eigene Abläufe (Speichern-Dialog → „Als Ablauf speichern“) – nur PDF und PDF/A
    const fl = flows().map((f, i) => [f, i]).filter(([f]) => f.o.format === 'pdf' || f.o.format === 'pdfa');
    $('#batchFlows').replaceChildren(...fl.map(([f, i]) => {
      const l = document.createElement('label'); l.className = 'prrow';
      l.innerHTML = `<input type="radio" name="batchAct" value="flow:${i}"> <span><b translate="no"></b> <small>– eigener Ablauf</small></span>`;
      l.querySelector('b').textContent = f.name; return l;
    }));
    const last = preset || LS.get('batchAct', 'small'); const r = d.querySelector(`[name=batchAct][value="${last}"]`) || d.querySelector('[name=batchAct][value=small]'); if (r) r.checked = true;
    const sync = () => { $('#batchOutSet').hidden = d.querySelector('[name=batchAct]:checked').value === 'file'; };
    d.querySelectorAll('[name=batchAct]').forEach(x => x.onchange = sync); sync();
    $('#batchGo').onclick = () => { const act = d.querySelector('[name=batchAct]:checked').value; LS.set('batchAct', act); res({ act, out: d.querySelector('[name=batchOut]:checked').value }); };
    $('#batchCancel').onclick = () => { if ($('#batchRun').hidden) { d.close(); res(null); } else { batchStop = true; $('#batchNow').textContent = 'Wird nach der aktuellen Datei angehalten …'; } };
    d.oncancel = e => { if (!$('#batchRun').hidden) { e.preventDefault(); batchStop = true; } else res(null); };
    if (!d.open) d.showModal(); $('#batchGo').focus();
  });
}
async function batchFiles(files, preset) {
  if (!files.length) return;
  const choice = await batchAsk(files, preset); if (!choice) return;
  if (choice.act !== 'file') return batchConvert(files, choice);
  $('#batchDlg').close();
  if (state.pages.length && state.dirty && !confirm('Aktuelles Dokument verwerfen? Es wurde noch nicht gespeichert.')) return;
  if (!state.outDir) { await chooseOutDir(); if (!state.outDir) return status('Für die Stapelverarbeitung wird ein Ablageordner benötigt.'); }
  const done = [], failed = [], skipped = [];
  for (const [i, f] of files.entries()) {
    resetDoc(); state.intent = 'batch';
    try {
      status(`Stapel: Datei ${i + 1} von ${files.length} – ${f.name}`, i / files.length);
      await importFiles([f]);
      const pages = docPages(); if (!pages.length) throw new Error('keine Seiten');
      await waitForOcr(pages); analyze();
      const meta = { ...state.meta };
      const dup = findDuplicate(meta, await journalAll());
      if (dup) { skipped.push(`${f.name} (schon abgelegt: ${dup.file.split('\\').pop()})`); continue; }
      const bytes = einvOriginal(pages) || await buildPdf(pages, meta, { pdfa: S.pdfa && allScans(), onPage: k => status(`Stapel: Datei ${i + 1} von ${files.length}, Seite ${k + 1} …`, (i + k / pages.length) / files.length) });
      const where = `${state.outDir.name}\\${await saveToOutDir(bytes, filename(), meta)}`;
      await journalAdd(meta, where, pages.length); done.push(where);
    } catch (e) { console.error(e); failed.push(`${f.name} (${e.message})`); }
  }
  resetDoc();
  status(`Stapel fertig: ${done.length} von ${files.length} Datei(en) abgelegt in „${state.outDir.name}“` + (skipped.length ? ` · übersprungen (Dublette): ${skipped.join(', ')}` : '') + (failed.length ? ` · Fehler: ${failed.join(', ')}` : ''));
  if (done.length) openJournal();
}
// Verkleinern / PDF/A / durchsuchbar: jede Datei einzeln laden, umwandeln, sammeln
const BATCH_TPL = {
  share: { name: 'Weitergabe', o: { format: 'pdf', size: 'small', clean: true } },
  gray: { name: 'Graustufen', o: { format: 'pdf', size: 'small', gray: true } },
  number: { name: 'Seitenzahlen', o: { format: 'pdf', size: 'balanced', pageNumbers: 'right' } },
};
async function batchConvert(files, { act, out }) {
  let dir = null;
  if (out === 'dir') { try { dir = await showDirectoryPicker({ id: 'mpdf-batch', mode: 'readwrite' }); } catch (e) { if (e.name === 'AbortError') return; throw e; } }
  batchStop = false;
  $('#batchSetup').hidden = true; $('#batchRun').hidden = false; $('#batchGo').hidden = true; $('#batchCancel').textContent = 'Anhalten';
  const hadDoc = state.pages.length > 0;
  if (hadDoc) newTab();   // eigener Reiter: das geöffnete Dokument bleibt unangetastet
  const flow = act.startsWith('tpl:') ? BATCH_TPL[act.slice(4)] : act.startsWith('flow:') ? flows()[+act.slice(5)] : null;   // Vorlage oder eigener Ablauf aus dem Speichern-Dialog
  if (act.startsWith('flow:') && !flow) { status('Dieser Ablauf existiert nicht mehr.'); return; }
  const results = [], suffix = flow ? '_' + flow.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().replace(/\s+/g, '_').slice(0, 30) : { small: '_klein', pdfa: '_PDFA', ocr: '_durchsuchbar' }[act], used = new Set();
  const label = flow ? flow.name : { small: 'Verkleinern', pdfa: 'PDF/A', ocr: 'Texterkennung' }[act];
  for (const [i, f] of files.entries()) {
    if (batchStop) break;
    const prog = k => { $('#batchBar').value = (i + (k || 0)) / files.length; $('#batchNow').textContent = `${label}: Datei ${i + 1} von ${files.length} – ${f.name}`; };
    prog(0);
    resetDoc(); state.intent = null;
    try {
      await importFiles([f]);
      let pages = docPages(); if (!pages.length) throw new Error('keine Seiten');
      if (flow) {
        const fo = flow.o, base = f.name.replace(/\.[^.]+$/, '');
        if (fo.dropBlank) pages = pages.filter(p => !(p.blank && !p.keepBlank));
        if (fo.format === 'pdfa') await waitForOcr(pages);
        let data = await buildPdf(pages, state.meta, { ...stampOpts({ ...fo, letterhead: fo.letterhead && fo.format === 'pdf' }, base), size: fo.size || 'balanced', pdfa: fo.format === 'pdfa', noOcr: fo.format !== 'pdfa', bookmarks: true, onPage: k => prog(k / Math.max(1, pages.length)) });
        if (fo.sheet && fo.sheet !== '1' && fo.format === 'pdf') data = await sheetLayout(data, fo.sheet);
        let name = base + suffix + '.pdf';
        for (let k = 2; used.has(name.toLowerCase()); k++) name = base + suffix + ` (${k}).pdf`;
        used.add(name.toLowerCase());
        if (dir) { const h = await dir.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(data); await w.close(); }
        results.push({ name, from: f.name, before: f.size, after: data.length, data: dir ? null : data });
        continue;
      }
      const opts = n => ({ onPage: k => prog(k / Math.max(1, pages.length)), size: n || (act === 'small' ? 'small' : 'balanced'), pdfa: act === 'pdfa', noOcr: act === 'small', bookmarks: true });
      if (act !== 'small') await waitForOcr(pages);
      let data = await buildPdf(pages, state.meta, opts());
      if (act === 'small') {
        const alt = await buildPdf(pages, state.meta, opts('balanced')); if (alt.length < data.length) data = alt;
        if (/\.pdf$/i.test(f.name) && f.size <= data.length) data = new Uint8Array(await f.arrayBuffer());   // Original ist schon kleiner
      }
      let name = f.name.replace(/\.[^.]+$/, '') + suffix + '.pdf';
      for (let k = 2; used.has(name.toLowerCase()); k++) name = f.name.replace(/\.[^.]+$/, '') + suffix + ` (${k}).pdf`;
      used.add(name.toLowerCase());
      if (dir) { const h = await dir.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(data); await w.close(); }
      results.push({ name, from: f.name, before: f.size, after: data.length, data: dir ? null : data });
    } catch (e) { console.error(e); results.push({ from: f.name, error: e.message || String(e) }); }
  }
  resetDoc();
  if (hadDoc) closeTab(tabCur);
  const ok = results.filter(r => !r.error), bad = results.length - ok.length;
  const before = ok.reduce((s, r) => s + r.before, 0), after = ok.reduce((s, r) => s + r.after, 0);
  let where = '';
  if (ok.length && !dir) { const zipName = `PDFMy_${label.replace('/', '')}_${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)}.zip`; download(Tools.zip(ok.map(r => ({ name: r.name, data: r.data }))), zipName, 'application/zip'); where = `ZIP „${zipName}“ heruntergeladen`; }
  else if (dir) where = `gespeichert in „${dir.name}“`;
  $('#batchRun').hidden = true; $('#batchResult').hidden = false; $('#batchCancel').textContent = 'Schließen';
  $('#batchSum').textContent = `${ok.length} von ${files.length} Datei(en) fertig${batchStop ? ' (angehalten)' : ''}${where ? ' – ' + where : ''}.` + (act === 'small' && before ? ` Zusammen ${Tools.formatBytes(before)} → ${Tools.formatBytes(after)} (−${Math.max(0, Math.round((1 - after / before) * 100))} %).` : '') + (bad ? ` ${bad} Fehler.` : '');
  $('#batchList').innerHTML = results.map(r => r.error ? `<li><span class="bn">${esc(r.from)}</span><span class="bs bad">Fehler: ${esc(r.error)}</span></li>` : `<li><span class="bn" title="${esc(r.name)}">${esc(r.name)}</span><span class="bs">${Tools.formatBytes(r.before)} → ${Tools.formatBytes(r.after)}</span></li>`).join('');
  $('#batchCancel').onclick = () => $('#batchDlg').close();
  status($('#batchSum').textContent);
}

/* ---------- Übersetzen ohne Upload: eingebauter Übersetzer des Browsers (Translator API, Chrome ab 138) – läuft auf dem Gerät ----------
   Wie „PDF übersetzen“ bei iLovePDF, Smallpdf und PDFgear, aber ohne den Text an einen Dienst zu schicken. Ergebnis: neue PDF in einem
   eigenen Reiter mit Überschriften, Absätzen, Listen und Tabellen (Gliederung aus Tools.docBlocks, Satz mit js/textpdf.js). */
// Sprachen der Oberfläche, je Sprache einmal (Englisch, Serbisch …): Kürzel nach BCP 47 ohne Region
const trLangs = () => [...new Map(I18N.LANGS.map(l => [l.code.split('-')[0], l])).entries()].map(([code, l]) => ({ code, name: code === 'en' ? 'English' : l.name }));
const trFill = (sel, v) => { sel.replaceChildren(...trLangs().map(l => { const o = new Option(l.name, l.code); o.setAttribute('translate', 'no'); return o; })); sel.value = [...sel.options].some(o => o.value === v) ? v : 'en'; };
function openTranslate() {
  if (!state.pages.length) return;
  if (aiMode() === 'off') return openAi();
  $('#trHint').textContent = aiMode() === 'local' ? `Die Übersetzung macht die lokale KI auf diesem PC (${localCfg().model}) – der Text verlässt den Rechner nicht. Ergebnis: eine neue PDF im eigenen Reiter.` : 'Die Übersetzung läuft mit dem eingebauten Übersetzer des Browsers auf diesem Gerät – der Text wird nicht hochgeladen. Beim ersten Mal lädt der Browser das Sprachpaket. Ergebnis: eine neue PDF im eigenen Reiter.';
  if (aiMode() !== 'local' && !('Translator' in self)) {
    alert('Übersetzen ohne Upload nutzt den eingebauten Übersetzer des Browsers. Er steht in Google Chrome ab Version 138 am Computer zur Verfügung – bitte PDFMy dort öffnen. Ihr Dokument wird dabei nicht hochgeladen.');
    return;
  }
  const from = docLang(state.pages).split('-')[0], ui = I18N.lang.split('-')[0];
  trFill($('#trFrom'), from);
  trFill($('#trTo'), LS.get('trTo', '') || (ui === from ? (from === 'en' ? 'de' : 'en') : ui));
  $('#trInfo').textContent = ''; $('#trGo').disabled = false;
  $('#trDlg').showModal();
}
$('#trCancel').onclick = () => $('#trDlg').close();
$('#trForm').addEventListener('submit', async e => {
  e.preventDefault();
  const to = $('#trTo').value, from = $('#trFrom').value;
  LS.set('trTo', to);
  if (to === from) { $('#trInfo').textContent = 'Das Dokument ist bereits in dieser Sprache.'; return; }
  $('#trGo').disabled = true;
  let tr;
  if (aiMode() === 'local') tr = { translate: async s => (await localChat({ system: `Du übersetzt Text aus einem Dokument von „${from}“ nach „${to}“. Gib nur die Übersetzung aus, ohne Erklärung. Zahlen, Beträge, Daten, IBAN, Aktenzeichen, Namen und Adressen bleiben unverändert. Ist der Text mit „ | “ in Spalten geteilt, behalte genau diese Trennzeichen und die Spaltenzahl.`, prompt: s })) || s };
  else try {
    const av = await Translator.availability({ sourceLanguage: from, targetLanguage: to });
    if (av === 'unavailable') { $('#trInfo').textContent = 'Diese Sprachkombination kann der eingebaute Übersetzer nicht.'; $('#trGo').disabled = false; return; }
    // Sprachpaket einmalig laden (vom Browser-Hersteller, nicht von PDFMy) – Klick zählt als Bestätigung
    tr = await Translator.create({ sourceLanguage: from, targetLanguage: to, monitor(m) { m.addEventListener('downloadprogress', ev => { $('#trInfo').textContent = `Sprachpaket wird geladen … ${Math.round(ev.loaded * 100)} %`; }); } });
  } catch (err) { console.error(err); $('#trInfo').textContent = 'Übersetzer nicht verfügbar: ' + err.message; $('#trGo').disabled = false; return; }
  $('#trDlg').close();
  try {
    const pages = docPages(), name = baseName();
    await waitForOcr(pages);
    const words = [];
    for (const p of pages) words.push(p.ocr?.words || (p.kind === 'pdf' && p.native !== false ? await nativeWords(p) : null) || []);
    const blocks = Tools.docBlocks(words), cache = new Map();
    let done = 0; const total = blocks.reduce((n, b) => n + (b.type === 'table' ? b.rows.flat().length : b.text ? 1 : 0), 0) || 1;
    const t = async s => {
      if (!s || !/\p{L}/u.test(s)) return s;   // Zahlen, Beträge, Daten bleiben
      if (!cache.has(s)) cache.set(s, await tr.translate(s));
      status(`Übersetze … ${Math.round(++done / total * 100)} %`, done / total);
      return cache.get(s);
    };
    for (const b of blocks) {
      // Tabellen zeilenweise im Zusammenhang übersetzen (einzelne Wörter ohne Kontext werden oft falsch), Zellen danach wieder trennen
      if (b.type === 'table') b.rows = await Promise.all(b.rows.map(async r => {
        if (r.filter(c => /\p{L}/u.test(c)).length < 2) return Promise.all(r.map(t));
        const whole = await t(r.join(' | ')), parts = whole.split(/\s*\|\s*/);
        return parts.length === r.length ? parts.map((x, i) => /\p{L}/u.test(r[i]) ? x : r[i]) : Promise.all(r.map(t));
      }));
      else if (b.text) b.text = await t(b.text);
    }
    // Kennzeichnung (vorsorglich nach Art. 50 Abs. 2 VO (EU) 2024/1689): sichtbar als erste Zeile, maschinenlesbar in den Metadaten
    const aiNote = I18N.t('Maschinell übersetzt mit der KI auf diesem Gerät – bitte vor dem Versand prüfen.');
    const md = `_${aiNote}_\n\n` + Tools.toMarkdown(blocks);
    const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
    const bytes = await TextPdf.build(PDFLib, { text: md, kind: 'md', title: name, fonts: { fontkit: fk, regular, bold, mono }, aiNote });
    newTab();
    await importFiles([new File([bytes], `${name}_${to.toUpperCase()}.pdf`, { type: 'application/pdf' })]);
    state.dirty = true;
    status(`Übersetzung fertig (${from.toUpperCase()} → ${to.toUpperCase()}) – im neuen Reiter. Maschinell übersetzt: bitte vor dem Versand prüfen.`);
  } catch (err) { console.error(err); status(`Übersetzen nicht möglich: ${err.message}`); }
  finally { tr?.destroy?.(); }
});
$('#btnTranslate').onclick = () => { closeMenu(); openTranslate(); };

/* ---------- Zusammenfassen und Fragen ohne Upload: eingebaute KI des Browsers (Summarizer- und Prompt-API, Chrome ab 138) ----------
   Wie „AI Summarizer“ und „Chat mit PDF“ bei Acrobat, Smallpdf, iLovePDF und PDFgear – aber das Modell läuft auf dem Gerät,
   der Text verlässt den Computer nicht. Lange Dokumente: abschnittsweise zusammenfassen, dann die Teilergebnisse zusammenfassen. */
const aiLang = () => I18N.lang.split('-')[0];
const AI_BROWSER_LANGS = ['de', 'en', 'es', 'ja', 'fr', 'it', 'pt', 'nl', 'pl'];   // Sprachen der Browser-KI
const aiBLang = () => AI_BROWSER_LANGS.includes(aiLang()) ? aiLang() : 'en';
/* ---------- KI-Assistent – Einstellung unter „… Mehr → KI-Assistent …“. Oberstes Ziel: alles bleibt auf dem Rechner des Kunden (KONZEPT.md, Abschnitt 4).
   KI des Browsers (Voreinstellung) oder – auf eigenen Wunsch – eine lokale KI auf demselben PC (Ollama, LM Studio; OpenAI-kompatible
   Schnittstelle unter localhost). Andere Adressen werden abgelehnt, die CSP erlaubt nur den eigenen Rechner. Aus: Zusammenfassen und
   Übersetzen erscheinen nicht im Menü. */
const aiMode = () => LS.get('aiMode', 'browser');
function aiApply() { for (const id of ['#btnSummary', '#btnTranslate']) { const b = $(id); if (b) b.hidden = aiMode() === 'off'; } }
window.aiApply = aiApply;
const AI_STATE = {
  available: 'Bereit – die KI des Browsers läuft auf diesem Gerät.',
  downloadable: 'Noch nicht eingerichtet: „KI des Browsers einrichten“ lädt das KI-Modell einmalig über den Browser (einige GB, je nach Gerät).',
  downloading: 'Das KI-Modell wird gerade geladen …',
  unavailable: 'Auf diesem Gerät nicht verfügbar – zu wenig Arbeitsspeicher oder Grafikleistung.',
};
async function aiStatus() {
  const el = $('#aiState'), btn = $('#aiSetup');
  if (!('Summarizer' in self) && !('LanguageModel' in self)) {
    el.textContent = 'Dieser Browser bringt keine KI mit. Sie steht in Google Chrome ab Version 138 am Computer zur Verfügung (mindestens 16 GB Arbeitsspeicher oder eine Grafikkarte mit 4 GB).' + ('Translator' in self ? ' Übersetzen ist verfügbar.' : '');
    btn.hidden = true; return;
  }
  let av = 'unavailable';
  try {
    const lang = aiBLang();
    const a = 'Summarizer' in self ? await Summarizer.availability({ type: 'key-points', format: 'plain-text', length: 'medium', expectedInputLanguages: [lang], outputLanguage: lang }) : 'unavailable';
    const b = 'LanguageModel' in self ? await LanguageModel.availability({ expectedOutputs: [{ type: 'text', languages: [lang] }] }) : 'unavailable';
    const rank = { available: 3, downloading: 2, downloadable: 1, unavailable: 0 };
    av = rank[a] >= rank[b] ? a : b;
  } catch (e) { console.warn('KI-Zustand', e); }
  el.textContent = (AI_STATE[av] || AI_STATE.unavailable) + ('Translator' in self ? ' Übersetzen ist verfügbar.' : '');
  btn.hidden = !(av === 'downloadable' || av === 'downloading');
}
/* ---------- Lokale KI auf diesem PC ---------- */
const LOCAL_APPS = { ollama: 'http://localhost:11434', lmstudio: 'http://localhost:1234' };
const localCfg = () => ({ app: 'ollama', url: LOCAL_APPS.ollama, model: '', ...(LS.get('aiLocal', null) || {}) });
// nur der eigene Rechner – nie ein Server im Netz oder im Internet
function localUrl(u) {
  try { const x = new URL(String(u || '').trim()); if (!/^https?:$/.test(x.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(x.hostname)) return null; return x.origin; } catch { return null; }
}
const localHow = app => app === 'lmstudio'
  ? 'In LM Studio unter „Developer“ den lokalen Server starten und in dessen Einstellungen „Enable CORS“ einschalten. Ein Modell laden – fertig.'
  : app === 'ollama'
    ? `Ollama einmalig für PDFMy freigeben (ohne Konsole): In Windows „Umgebungsvariablen für dieses Konto bearbeiten“ öffnen, eine neue Variable OLLAMA_ORIGINS mit dem Wert ${location.origin} anlegen und Ollama neu starten. Ein Modell, z. B. „llama3.2“ oder „qwen3“, in der Ollama-App laden.`
    : 'Das Programm muss eine OpenAI-kompatible Schnittstelle auf diesem PC anbieten und Anfragen von PDFMy zulassen (CORS).';
async function localModels(url) {
  const r = await fetch(url + '/v1/models', { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Die lokale KI antwortet mit Fehler ${r.status}.`);
  return ((await r.json()).data || []).map(m => m.id).filter(Boolean);
}
const localNetErr = e => e instanceof TypeError ? 'Keine Verbindung zur lokalen KI – läuft das Programm, und ist PDFMy dort freigegeben (siehe Hinweis darunter)?' : (e.message || String(e));
// Eine Anfrage an die lokale KI (OpenAI-kompatibel, gestreamt): Antwort fortlaufend über onText
async function localChat({ system, prompt, onText }) {
  const c = localCfg(), url = localUrl(c.url);
  if (!url) throw new Error('Die lokale KI ist nicht eingerichtet – bitte unter „… Mehr → KI-Assistent“ wählen.');
  if (!c.model) throw new Error('Kein Modell gewählt – bitte unter „… Mehr → KI-Assistent“ „Verbindung prüfen“ und ein Modell wählen.');
  let r;
  try { r = await fetch(url + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: c.model, stream: true, temperature: 0.2, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] }) }); }
  catch (e) { throw new Error(localNetErr(e)); }
  if (!r.ok) throw new Error(`Die lokale KI meldet einen Fehler (${r.status})${r.status === 404 ? ' – ist das Modell geladen?' : ''}.`);
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', text = '';
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const d = line.slice(5).trim(); if (d === '[DONE]') continue;
      try { const j = JSON.parse(d), t = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? ''; if (t) { text += t; onText?.(text); } } catch {}
    }
  }
  return text.replace(/<think>[\s\S]*?<\/think>\s*/g, '').trim();   // Denkmodelle (z. B. qwen3): Gedankengang nicht anzeigen
}
const localNote = () => `\n\n— Maschinell erstellt mit ${localCfg().model} auf diesem PC: bitte mit dem Dokument abgleichen.`;
const localSys = () => `Du bist der KI-Assistent von PDFMy. Arbeite ausschließlich mit dem Dokument, das du bekommst. Antworte in der Sprache „${aiLang()}“, sachlich und ohne Einleitung. Steht etwas nicht im Dokument, sage das. Erfinde nichts. Beträge, Daten, Fristen und Namen genau wie im Dokument.`;
async function localFill(sel, url, keep) {
  $('#aiLocalState').textContent = 'Verbinde …';
  try {
    const ms = await localModels(url);
    sel.replaceChildren(...ms.map(m => { const o = new Option(m, m); o.setAttribute('translate', 'no'); return o; }));
    if (keep && ms.includes(keep)) sel.value = keep;
    $('#aiLocalState').textContent = ms.length ? `✓ Verbunden – ${ms.length === 1 ? '1 Modell' : ms.length + ' Modelle'} verfügbar.` : 'Verbunden, aber es ist noch kein Modell geladen – bitte im KI-Programm ein Modell laden.';
    return ms.length > 0;
  } catch (e) { console.warn(e); $('#aiLocalState').textContent = localNetErr(e); return false; }
}
$('#aiLocalApp').addEventListener('change', e => { if (LOCAL_APPS[e.target.value]) $('#aiLocalUrl').value = LOCAL_APPS[e.target.value]; $('#aiLocalHow').textContent = localHow(e.target.value); $('#aiLocalModel').replaceChildren(); $('#aiLocalState').textContent = ''; });
$('#aiLocalTest').onclick = () => { const u = localUrl($('#aiLocalUrl').value); if (!u) { $('#aiLocalState').textContent = 'Nur Adressen auf diesem PC sind erlaubt (localhost oder 127.0.0.1) – Ihre Dokumente sollen den Rechner nicht verlassen.'; return; } localFill($('#aiLocalModel'), u, localCfg().model); };
function openAi() {
  closeMenu?.();
  const d = $('#aiDlg'), m = ['off', 'local'].includes(aiMode()) ? aiMode() : 'browser';
  const c = localCfg(); $('#aiLocalApp').value = c.app; $('#aiLocalUrl').value = c.url; $('#aiLocalHow').textContent = localHow(c.app);
  $('#aiLocalModel').replaceChildren(...(c.model ? [new Option(c.model, c.model)] : [])); $('#aiLocalState').textContent = '';
  d.querySelector(`[name=aiMode][value="${m}"]`).checked = true;
  aiSync(); if (!d.open) d.showModal();
}
window.openAi = openAi;
function aiSync() {
  const m = $('#aiDlg').querySelector('[name=aiMode]:checked')?.value || 'browser';
  $('#aiBrowserSet').hidden = m !== 'browser'; $('#aiLocalSet').hidden = m !== 'local';
  if (m === 'browser') aiStatus();
  if (m === 'local' && !$('#aiLocalModel').options.length) { const u = localUrl($('#aiLocalUrl').value); if (u) localFill($('#aiLocalModel'), u, localCfg().model); }
}
$('#aiDlg').addEventListener('change', e => { if (e.target.name === 'aiMode') aiSync(); });
$('#btnAi').onclick = () => openAi();
$('#aiClose').onclick = () => $('#aiDlg').close();

/* ---------- Datenschutz selbst prüfen: welche Verbindungen dieses Fenster aufgebaut hat und ob Daten gesendet wurden.
   Abrufe liefert die Resource-Timing-Liste des Browsers; gesendete Daten zählt ein Mitschnitt von fetch und XMLHttpRequest. */
const netSent = [];   // { host, local, bytes }
(() => {
  const size = b => b == null ? 0 : typeof b === 'string' ? new Blob([b]).size : b.byteLength ?? b.size ?? 0;
  const note = (url, method, body) => {
    try {
      const u = new URL(url, location.href), m = String(method || 'GET').toUpperCase();
      if (!/^https?:$/.test(u.protocol) || (m === 'GET' && body == null)) return;
      netSent.push({ host: u.host, local: netLocal(u.hostname), same: u.origin === location.origin, bytes: size(body) });
    } catch {}
  };
  const f = window.fetch; window.fetch = function (input, init) { note(input?.url || input, init?.method || input?.method, init?.body); return f.apply(this, arguments); };
  const o = XMLHttpRequest.prototype.open, s = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.netReq = [u, m]; return o.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) { if (this.netReq) note(this.netReq[0], this.netReq[1], b); return s.apply(this, arguments); };
})();
function netLocal(h) { return ['127.0.0.1', 'localhost', '[::1]', '::1'].includes(h); }
function netBytes(n) { return n < 1024 ? n + ' Byte' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
function netShow() {
  const T = (k, ...v) => String(I18N.t(k)).replace(/\{(\d+)\}/g, (all, n) => v[n] != null ? v[n] : all);
  $('#netOnline').textContent = navigator.onLine ? T('● Mit dem Internet verbunden.') : T('● Offline – PDFMy arbeitet trotzdem weiter.');
  const hosts = new Map();
  for (const e of [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]) {
    let u; try { u = new URL(e.name); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    hosts.set(u.host, (hosts.get(u.host) || 0) + 1);
  }
  const away = netSent.filter(x => !x.local).reduce((a, x) => a + x.bytes, 0), here = netSent.filter(x => x.local).reduce((a, x) => a + x.bytes, 0);
  $('#netSent').textContent = T('Ins Internet gesendete Daten: {0}', netBytes(away)) + (here ? ' · ' + T('an Programme auf diesem PC: {0}', netBytes(here)) : '');
  const list = $('#netList'); list.textContent = '';
  for (const [h, n] of hosts) {
    const li = document.createElement('li'), local = netLocal(h.replace(/:\d+$/, ''));
    li.textContent = h === location.host ? T('{0} · {1}× geladen – Programmteile, Schriften, Sprachdateien', h, n)
      : local ? T('{0} · {1}× – Programm auf diesem PC (pdfmy Scan oder lokale KI)', h, n) : T('{0} · {1}×', h, n);
    list.append(li);
  }
  for (const x of netSent.filter(x => !x.local && !hosts.has(x.host))) { const li = document.createElement('li'); li.textContent = T('{0} · Daten gesendet', x.host); list.append(li); }
}
const netOpen = () => { closeMenu?.(); netShow(); $('#netDlg').showModal(); netVerify(); };
$('#btnNet').onclick = netOpen; if ($('#trustNet')) $('#trustNet').onclick = netOpen;
$('#netRefresh').onclick = netShow;

/* Programmstand prüfen: die laufenden Programmdateien mit der Prüfsummenliste des Releases vergleichen (pruefsummen.json,
   nur auf pdfmy.de). Der Fingerabdruck der Liste steht im Release-Protokoll auf GitHub – unabhängig von pdfmy.de. */
const RELEASES_URL = 'https://github.com/haus-it/pdfmy/blob/main/docs/RELEASES.md';
async function netVerify() {
  const box = $('#netVer'), T = (k, ...v) => String(I18N.t(k)).replace(/\{(\d+)\}/g, (all, n) => v[n] != null ? v[n] : all);
  let list, txt;
  try {
    const [j, t] = await Promise.all([fetch('pruefsummen.json', { cache: 'no-store' }), fetch('pruefsummen.txt', { cache: 'no-store' })]);
    if (!j.ok || !t.ok) return void (box.hidden = true);
    list = await j.json(); txt = await t.text();
  } catch { return void (box.hidden = true); }
  const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  const finger = await hex(new TextEncoder().encode(txt));
  const base = new URL('.', location.href).href, files = [...new Set([...document.scripts].map(s => s.src).filter(u => u.startsWith(base)).map(u => u.slice(base.length).split(/[?#]/)[0]))];
  const bad = [];
  for (const f of files) {
    try { const r = await fetch(f); if (!list.dateien[f] || await hex(await r.arrayBuffer()) !== list.dateien[f]) bad.push(f); } catch { bad.push(f); }
  }
  const ok = finger === list.fingerabdruck && !bad.length;
  box.innerHTML = '';
  const p = (cls, text) => { const e = document.createElement('p'); e.style.margin = '0 0 4px'; if (cls) e.style.fontWeight = '600'; e.textContent = text; box.append(e); return e; };
  p(true, ok ? T('✓ Programmstand geprüft: {0} von {0} geladenen Programmdateien stimmen mit der veröffentlichten Prüfsummenliste überein.', files.length)
    : T('⚠ {0} Programmdatei(en) weichen von der Prüfsummenliste ab: {1}. Nach einem Update bitte die Seite neu laden und erneut prüfen.', bad.length || 1, bad.join(', ') || 'pruefsummen.txt'));
  const f = p(false, T('Stand {0} · Fingerabdruck', list.stand) + ' '); const c = document.createElement('code'); c.translate = false; c.textContent = finger.slice(0, 16); f.append(c);
  const l = p(false, ''), a = document.createElement('a'); a.href = RELEASES_URL; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = T('Mit dem Release-Protokoll auf GitHub vergleichen'); l.append(a, ' ' + T('(dort steht derselbe Fingerabdruck, unabhängig von pdfmy.de).'));
  box.hidden = false;
}
addEventListener('online', () => $('#netDlg').open && netShow());
addEventListener('offline', () => $('#netDlg').open && netShow());
$('#aiForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = $('#aiDlg').querySelector('[name=aiMode]:checked').value;
  if (m === 'local') {
    const u = localUrl($('#aiLocalUrl').value), model = $('#aiLocalModel').value;
    if (!u) { $('#aiLocalState').textContent = 'Nur Adressen auf diesem PC sind erlaubt (localhost oder 127.0.0.1) – Ihre Dokumente sollen den Rechner nicht verlassen.'; $('#aiLocalUrl').focus(); return; }
    if (!model) { $('#aiLocalState').textContent = 'Bitte zuerst „Verbindung prüfen“ und ein Modell wählen.'; return; }
    LS.set('aiLocal', { app: $('#aiLocalApp').value, url: u, model });
  }
  LS.set('aiMode', m); $('#aiDlg').close(); aiApply();
  toast(m === 'off' ? 'KI-Assistent ausgeschaltet.' : m === 'local' ? `KI-Assistent: lokale KI auf diesem PC (${localCfg().model}).` : 'KI-Assistent: KI des Browsers auf diesem Gerät.');
});
$('#aiSetup').onclick = async () => {
  const el = $('#aiState'), btn = $('#aiSetup'), lang = aiBLang();
  btn.disabled = true;
  const mon = what => m => m.addEventListener('downloadprogress', ev => { el.textContent = `${what} wird geladen … ${Math.round(ev.loaded * 100)} % (einmalig, vom Browser)`; });
  try {
    if ('Summarizer' in self) (await Summarizer.create({ type: 'key-points', format: 'plain-text', length: 'medium', expectedInputLanguages: [lang], outputLanguage: lang, monitor: mon('KI-Modell') })).destroy?.();
    if ('LanguageModel' in self) (await LanguageModel.create({ expectedOutputs: [{ type: 'text', languages: [lang] }], monitor: mon('KI-Modell für Fragen') })).destroy?.();
    toast('Die KI des Browsers ist eingerichtet.');
  } catch (e) { console.warn(e); el.textContent = 'Einrichten nicht möglich: ' + (e.message || e); btn.disabled = false; return; }
  btn.disabled = false; aiStatus();
};

aiApply();
let aiText = '', aiBusy = false;
async function aiDocText() {
  const pages = docPages(); await waitForOcr(pages);
  return pages.map(p => pageText(p).trim()).filter(Boolean).join('\n\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
}
// Text in Abschnitte von höchstens n Zeichen – an Absatz-, Zeilen- oder Satzgrenzen; nichts geht verloren
const aiChunks = (t, n) => {
  const out = []; let cur = '';
  const pieces = t.split(/\n\n/).flatMap(p => { if (p.length <= n) return [p]; const r = []; let s = ''; for (const part of p.replace(/([.!?\n])\s+/g, '$1\u0001').split('\u0001')) { if ((s + ' ' + part).length > n && s) { r.push(s); s = ''; } s = s ? s + ' ' + part : part; while (s.length > n) { r.push(s.slice(0, n)); s = s.slice(n); } } if (s) r.push(s); return r; });
  for (const p of pieces) { if ((cur + '\n\n' + p).length > n && cur) { out.push(cur); cur = ''; } cur = cur ? cur + '\n\n' + p : p; }
  if (cur) out.push(cur); return out;
};
const aiOut = (txt, busy) => { $('#sumOut').textContent = txt; $('#sumCopy').hidden = busy || !txt; };
const aiProgress = m => (ev => { aiOut(`KI-Modell wird geladen … ${Math.round(ev.loaded * 100)} % (einmalig, vom Browser)`, true); });
function openSummary() {
  if (!state.pages.length) return;
  if (aiMode() === 'off') return openAi();
  $('#sumHint').textContent = aiMode() === 'local' ? `Mit der lokalen KI auf diesem PC (${localCfg().model}) – das Dokument verlässt den Rechner nicht.` : 'Mit der eingebauten KI des Browsers – sie läuft auf diesem Gerät, das Dokument wird nicht hochgeladen. Beim ersten Mal lädt der Browser das KI-Modell (einmalig, mehrere GB).';
  if (aiMode() === 'local') { aiText = ''; aiOut('', false); $('#sumAsk').disabled = $('#sumQ').disabled = false; $('#sumDlg').showModal(); return; }
  if (!('Summarizer' in self) && !('LanguageModel' in self)) {
    alert('Zusammenfassen ohne Upload nutzt die eingebaute KI des Browsers. Sie steht in Google Chrome ab Version 138 am Computer zur Verfügung (Windows, macOS, Linux; mindestens 16 GB Arbeitsspeicher oder eine Grafikkarte mit 4 GB). Ihr Dokument wird dabei nicht hochgeladen.');
    return;
  }
  aiText = ''; aiOut('', false); $('#sumAsk').disabled = !('LanguageModel' in self); $('#sumQ').disabled = !('LanguageModel' in self);
  $('#sumDlg').showModal();
}
$('#sumClose').onclick = () => $('#sumDlg').close();
$('#sumCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#sumOut').textContent + '\n\n— ' + I18N.t('KI-Zusammenfassung – erstellt mit der KI auf diesem Gerät, bitte prüfen.')); toast('In die Zwischenablage kopiert.'); } catch { toast('Kopieren nicht möglich.'); } };
$('#sumGo').onclick = async () => {
  if (aiBusy) return; aiBusy = true; $('#sumGo').disabled = true; aiOut('Wird zusammengefasst …', true);
  let sm;
  if (aiMode() === 'local') {   // lokale KI: lange Dokumente abschnittsweise, dann die Teilergebnisse zusammenfassen
    try {
      aiText ||= await aiDocText(); if (!aiText.trim()) throw new Error('Das Dokument enthält keinen lesbaren Text.');
      const how = { 'key-points': 'die wichtigsten Kernpunkte als Liste mit „• “', tldr: 'eine Kurzfassung in wenigen Sätzen', teaser: 'in zwei, drei Sätzen, worum es geht und was zu tun ist', headline: 'eine einzige treffende Überschrift' }[$('#sumType').value];
      const len = { short: 'Sehr knapp.', medium: 'Mittlere Länge.', long: 'Ausführlich, aber ohne Wiederholungen.' }[$('#sumLen').value] || '';
      const parts = aiChunks(aiText, 6000); let res;
      if (parts.length === 1) res = await localChat({ system: localSys(), prompt: `Dokument:\n"""\n${parts[0]}\n"""\n\nFasse das Dokument zusammen: ${how}. ${len}`, onText: t => aiOut(t, true) });
      else {
        const sums = [];
        for (const [i, p] of parts.entries()) { aiOut(`Fasse Abschnitt ${i + 1} von ${parts.length} zusammen …`, true); sums.push(await localChat({ system: localSys(), prompt: `Abschnitt eines Dokuments:\n"""\n${p}\n"""\n\nFasse diesen Abschnitt knapp zusammen.` })); }
        res = await localChat({ system: localSys(), prompt: `Zusammenfassungen der Abschnitte eines Dokuments:\n"""\n${sums.join('\n\n')}\n"""\n\nFasse das ganze Dokument zusammen: ${how}. ${len}`, onText: t => aiOut(t, true) });
      }
      aiOut(res + localNote(), false);
    } catch (e) { console.error(e); aiOut('Zusammenfassen nicht möglich: ' + e.message, false); }
    finally { aiBusy = false; $('#sumGo').disabled = false; }
    return;
  }
  try {
    if (!('Summarizer' in self)) throw new Error('Diese Chrome-Version kann noch nicht zusammenfassen.');
    const opts = { type: $('#sumType').value, length: $('#sumLen').value, format: 'plain-text', outputLanguage: aiBLang(), expectedInputLanguages: [docLang(state.pages).split('-')[0]], sharedContext: 'Ein Brief oder Dokument (z. B. Rechnung, Bescheid, Vertrag) für ein Büro.' };
    if (await Summarizer.availability(opts) === 'unavailable') throw new Error('Die eingebaute KI ist auf diesem Gerät nicht verfügbar (zu wenig Arbeitsspeicher oder Grafikleistung).');
    sm = await Summarizer.create({ ...opts, monitor(m) { m.addEventListener('downloadprogress', aiProgress()); } });   // Klick zählt als Bestätigung für das Herunterladen
    aiOut('Text wird gelesen …', true);
    aiText ||= await aiDocText();
    if (!aiText.trim()) throw new Error('Das Dokument enthält keinen lesbaren Text.');
    const size = Math.max(2000, Math.min(12000, (sm.inputQuota || 6000) * 2.5));   // grob 2,5 Zeichen je Token
    const parts = aiChunks(aiText, size);
    let res;
    if (parts.length === 1) res = await sm.summarize(parts[0]);
    else {
      const sums = [];
      for (const [i, p] of parts.entries()) { aiOut(`Fasse Abschnitt ${i + 1} von ${parts.length} zusammen …`, true); sums.push(await sm.summarize(p)); }
      res = await sm.summarize(sums.join('\n\n'));
    }
    aiOut(res.trim() + '\n\n— Maschinell erstellt (KI auf diesem Gerät): bitte mit dem Dokument abgleichen.', false);
  } catch (e) { console.error(e); aiOut('Zusammenfassen nicht möglich: ' + e.message, false); }
  finally { sm?.destroy?.(); aiBusy = false; $('#sumGo').disabled = false; }
};
$('#sumForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('#sumQ').value.trim(); if (!q || aiBusy) return;
  aiBusy = true; $('#sumAsk').disabled = true; aiOut('Denke nach …', true);
  let lm;
  if (aiMode() === 'local') {
    try {
      aiText ||= await aiDocText(); if (!aiText.trim()) throw new Error('Das Dokument enthält keinen lesbaren Text.');
      const room = 24000, doc = aiText.length > room ? aiText.slice(0, room) + '\n[… gekürzt]' : aiText;
      const a = await localChat({ system: localSys(), prompt: `Dokument:\n"""\n${doc}\n"""\n\nFrage: ${q}`, onText: t => aiOut(t, true) });
      aiOut(a + (aiText.length > room ? '\n\n(Das Dokument war zu lang – nur der Anfang wurde berücksichtigt.)' : '') + localNote(), false);
    } catch (err) { console.error(err); aiOut('Antwort nicht möglich: ' + err.message, false); }
    finally { aiBusy = false; $('#sumAsk').disabled = false; }
    return;
  }
  try {
    const lang = aiBLang();
    if (await LanguageModel.availability({ expectedOutputs: [{ type: 'text', languages: [lang] }] }) === 'unavailable') throw new Error('Die eingebaute KI ist auf diesem Gerät nicht verfügbar.');
    aiOut('Text wird gelesen …', true);
    aiText ||= await aiDocText();
    if (!aiText.trim()) throw new Error('Das Dokument enthält keinen lesbaren Text.');
    lm = await LanguageModel.create({ expectedOutputs: [{ type: 'text', languages: [lang] }], monitor(m) { m.addEventListener('downloadprogress', aiProgress()); },
      initialPrompts: [{ role: 'system', content: `Du beantwortest Fragen ausschließlich anhand des folgenden Dokuments. Antworte kurz und sachlich in der Sprache „${lang}“. Steht die Antwort nicht im Dokument, sage das. Erfinde nichts.` }] });
    const room = Math.max(1500, ((lm.inputQuota || 6000) - 600) * 2.5), doc = aiText.length > room ? aiText.slice(0, room) + '\n[… gekürzt]' : aiText;
    aiOut('Denke nach …', true);
    const a = await lm.prompt(`Dokument:\n"""\n${doc}\n"""\n\nFrage: ${q}`);
    aiOut(a.trim() + (aiText.length > room ? '\n\n(Das Dokument war zu lang – nur der Anfang wurde berücksichtigt.)' : '') + '\n\n— Maschinell erstellt (KI auf diesem Gerät): bitte mit dem Dokument abgleichen.', false);
  } catch (err) { console.error(err); aiOut('Antwort nicht möglich: ' + err.message, false); }
  finally { lm?.destroy?.(); aiBusy = false; $('#sumAsk').disabled = false; }
});
$('#btnSummary').onclick = () => { closeMenu(); openSummary(); };

/* ---------- Fragen an die Ablage (Wettbewerbsanalyse Rang 9, js/fragen.js): eine Frage über viele abgelegte Dokumente ----------
   Die Volltextsuche der Ablage (Index im Browser) wählt die passenden Dokumente, die KI auf diesem Gerät antwortet nur aus Ausschnitten
   und nennt die Quellen [1], [2] … – jede lässt sich öffnen. Aus dem Posteingangsbuch: nur die gerade angezeigten Dokumente (Akte, Jahr,
   Schlagwort, Suche). Nichts wird hochgeladen: Browser-KI oder lokale KI auf demselben PC (CSP erlaubt nur den eigenen Rechner). */
let askScope = null, askItems = [], askBusy = false;
async function openAsk(fromJournal = false) {
  closeMenu?.();
  if (aiMode() === 'off') return openAi();
  // Nur wenn im Posteingangsbuch gefiltert oder gesucht wird, gilt die Auswahl – sonst die ganze Ablage (auch PDFs ohne Eintrag im Buch)
  const filtered = fromJournal && ($('#jq').value.trim() || $('#jAkte').value || $('#jYear').value || $('#jTag').value || $('#jf').value !== 'all');
  askScope = filtered && jShown ? jShown.filter(e => e.file).map(e => e.file) : null;
  $('#askHint').textContent = aiMode() === 'local' ? I18N.t(`Mit der lokalen KI auf diesem PC (${localCfg().model}) – die Dokumente verlassen den Rechner nicht.`)
    : I18N.t('Mit der eingebauten KI des Browsers – sie läuft auf diesem Gerät, die Dokumente werden nicht hochgeladen.');
  $('#askScope').textContent = !state.outDir ? I18N.t('Zuerst unter „… Mehr → Ablageordner wählen …“ den Ordner mit Ihren Briefen und Verträgen wählen – PDFMy macht ihn dann durchsuchbar.')
    : askScope ? I18N.t(`Gefragt werden die ${askScope.length} Dokument(e), die im Posteingangsbuch gerade angezeigt sind.`) : I18N.t('Gefragt werden alle PDFs der Ablage.');
  $('#askGo').disabled = !state.outDir;
  $('#askOut').textContent = ''; $('#askSrcBox').hidden = true; $('#askCopy').hidden = true;
  if (!$('#askDlg').open) $('#askDlg').showModal();
  $('#askQ').focus();
  if (state.outDir) ftScan();   // Index nachziehen (neue oder geänderte Dateien)
}
async function askDocs() {
  await ftLoad(); if (ftScanning) { $('#askOut').textContent = I18N.t('Ablage wird durchsuchbar gemacht …'); await ftScanning; }
  const meta = new Map((await journalAll()).filter(e => e.file).map(e => [e.file, e]));
  const keys = askScope ? askScope.filter(k => FT.has(k)) : [...FT.keys()];
  return keys.map(key => {
    const e = meta.get(key) || {}, name = key.split('\\').pop();
    const label = [e.type, e.sender, e.subject, e.date && fmtDate(e.date), e.akte && I18N.t('Akte') + ' ' + e.akte].filter(Boolean).join(' · ');
    return { key, text: FT.get(key).t, meta: [e.type, e.sender, e.subject, e.akte, e.tags, name].filter(Boolean).join(' '), label: (label ? label + ' – ' : '') + name };
  });
}
function askSources(answer) {
  const used = Fragen.cited(answer, askItems.length), ol = $('#askSrc'); ol.textContent = '';
  for (const it of askItems) {
    const li = document.createElement('li'); li.className = used.includes(it.n) ? 'cited' : '';
    const t = document.createElement('span'); t.translate = false; t.textContent = it.label;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn'; b.textContent = I18N.t('Öffnen'); b.onclick = () => askOpen(it.key);
    li.append(t, ' ', b); if (!used.includes(it.n) && used.length) li.append(' ', Object.assign(document.createElement('span'), { className: 'hint', textContent: I18N.t('(nicht zitiert)') }));
    ol.append(li);
  }
  $('#askSrcBox').hidden = !askItems.length;
}
async function askOpen(rel) {
  await window.lateReady();   // Fragen an die Ablage: spätes Bündel (app-v342)
  try {
    let dir = state.outDir; const parts = rel.split('\\'), name = parts.pop();
    for (const p of parts) dir = await dir.getDirectoryHandle(p);
    const file = await (await dir.getFileHandle(name)).getFile();
    if (state.dirty && state.pages.length && !confirm('Aktuelles Dokument verwerfen? Es wurde noch nicht gespeichert.')) return;
    $('#askDlg').close(); if ($('#jDlg').open) $('#jDlg').close();
    resetDoc(); await importFiles([file]);
    const e = (await journalAll()).find(x => x.file === rel);
    state.fromArchive = { id: e?.id || null, file: rel };
  } catch { status(I18N.t(`Datei nicht gefunden: ${rel} (verschoben oder umbenannt?)`)); }
}
$('#askForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  const q = $('#askQ').value.trim(); if (!q || askBusy || !state.outDir) return;
  askBusy = true; $('#askGo').disabled = true; $('#askCopy').hidden = true; $('#askSrcBox').hidden = true;
  const out = t => { $('#askOut').textContent = t; };
  let lm;
  try {
    const docs = await askDocs();
    if (!docs.length) throw new Error(I18N.t('In der Ablage wurden noch keine durchsuchbaren PDFs gefunden.'));
    let room = 20000;
    if (aiMode() !== 'local') {
      if (!('LanguageModel' in self)) throw new Error(I18N.t('Fragen an die Ablage nutzt die eingebaute KI des Browsers (Google Chrome ab Version 138 am Computer) oder eine lokale KI auf diesem PC – einzurichten unter „… Mehr → KI-Assistent“.'));
      const lang = aiBLang();
      if (await LanguageModel.availability({ expectedOutputs: [{ type: 'text', languages: [lang] }] }) === 'unavailable') throw new Error(I18N.t('Die eingebaute KI ist auf diesem Gerät nicht verfügbar.'));
      lm = await LanguageModel.create({ expectedOutputs: [{ type: 'text', languages: [lang] }], monitor(m) { m.addEventListener('downloadprogress', e => out(I18N.t(`KI-Modell wird geladen … ${Math.round(e.loaded * 100)} % (einmalig, vom Browser)`))); },
        initialPrompts: [{ role: 'system', content: 'Du beantwortest Fragen ausschließlich anhand der Dokumente, die du bekommst, und nennst die Quellen als [1], [2]. Erfinde nichts.' }] });
      room = Math.max(2000, ((lm.inputQuota || 6000) - 900) * 2.5);
    }
    const b = Fragen.build(docs, q, { maxChars: room, maxDocs: aiMode() === 'local' ? 8 : 5 });
    askItems = b.items;
    if (!b.items.length) throw new Error(I18N.t(`Kein Dokument der Ablage passt zu dieser Frage (${docs.length} durchsucht). Tipp: Begriffe verwenden, die im Brief stehen, z. B. „Kündigungsfrist“ oder den Namen des Absenders.`));
    askSources('');
    out(I18N.t(`${b.items.length} passende(s) Dokument(e) gefunden – die KI liest …`));
    const p = Fragen.prompt(q, b.items, aiMode() === 'local' ? aiLang() : aiBLang());
    const a = aiMode() === 'local' ? await localChat({ system: localSys(), prompt: Fragen.prompt(q, b.items, aiLang()), onText: t => out(t) }) : (await lm.prompt(p)).trim();
    out(a + '\n\n— ' + I18N.t('Maschinell erstellt mit der KI auf diesem Gerät aus den genannten Quellen: bitte dort nachprüfen.'));
    askSources(a); $('#askCopy').hidden = false;
  } catch (e) { console.warn(e); out(I18N.t('Antwort nicht möglich: ') + (e.message || e)); }
  finally { lm?.destroy?.(); askBusy = false; $('#askGo').disabled = !state.outDir; }
});
$('#askCopy').onclick = async () => {
  const src = askItems.map(it => `[${it.n}] ${it.label} (${it.key})`).join('\n');
  try { await navigator.clipboard.writeText($('#askOut').textContent + '\n\n' + I18N.t('Quellen') + ':\n' + src); toast(I18N.t('In die Zwischenablage kopiert.')); } catch { toast(I18N.t('Kopieren nicht möglich.')); }
};
$('#askClose').onclick = () => $('#askDlg').close();
$('#btnAsk').onclick = () => openAsk(false);
$('#jAsk').onclick = () => openAsk(true);
window.openAsk = openAsk;


/* ---------- Befehlssuche (Strg+K): jede Funktion per Tastatur finden – Kacheln, Werkzeuge, Menü, Kopfzeile ---------- */
const CMD_SYNONYMS = { booklet: 'heft falten drucken', nup: 'n-up seiten pro blatt drucken', poster: 'groß plakat kacheln drucken mehrere blätter', a4: 'seitengröße letter format', trim: 'zuschneiden ränder', gray: 'schwarzweiß grau toner', invert: 'invertieren negativ dunkel hell', labels: 'römisch seitenbeschriftung seitenzahlen vorspann', clean: 'metadaten bereinigen sanitize autor kommentare anmerkungen annotationen entfernen', zipper: 'abwechselnd alternate duplex vorderseiten rückseiten reißverschluss mischen wenden', mergesmall: 'kombinieren komprimieren kleiner mailen', flat: 'kopieren sperren rastern bild abflachen flatten', ai: 'ki chatgpt claude markdown llm', scan: 'scanner einlesen', merge: 'kombinieren verbinden', compress: 'komprimieren kleiner', redact: 'anonymisieren dsgvo',
  protect: 'verschlüsseln sperren', btnTranslate: 'übersetzen sprache englisch translate', btnPreflight: 'prüfen pdf/a archiv validieren konform langzeit iso 19005 verapdf bea gericht justiz erv ervb einreichen barrierefreiheit barrierefrei bitv pdf/ua screenreader epa patientenakte gobd preflight', btnSummary: 'ki zusammenfassung zusammenfassen frage chat kernpunkte ai', docx: 'word umwandeln konvertieren', compare: 'unterschiede diff', batch: 'mehrere dateien automatisch',
  bates: 'nummerieren akte', btnCam: 'foto handy smartphone kamera abfotografieren', tileCam: 'foto handy smartphone kamera abfotografieren', btnTax: 'datev buchhaltung steuer belege monat export', tileTax: 'datev buchhaltung steuer belege monat export', pdfa: 'archiv revisionssicher', btnJournal: 'fristen post liste', btnSettings: 'optionen kürzel', btnFile: 'ablage archivieren' };
function commands() {
  const out = [], seen = new Set();
  const add = (el, label, group) => {
    label = (label || '').replace(/\s+/g, ' ').trim();
    if (!label || el.id === 'btnCmd' || seen.has(label) || el.disabled || el.closest('[hidden]') || el.hidden) return;
    seen.add(label);
    const key = el.dataset.intent || el.id || el.dataset.tool || '';
    out.push({ label, group, el, hay: (label + ' ' + (el.title || '') + ' ' + (CMD_SYNONYMS[key] || '')).toLowerCase() });
  };
  const hasDoc = state.pages.length > 0;
  document.querySelectorAll('.actions > button, .actions > label.btn').forEach(b => add(b, b.querySelector('.lbl')?.textContent || b.textContent, 'Allgemein'));
  document.querySelectorAll('.menu-list .mi').forEach(b => { if (hasDoc || !b.classList.contains('doc')) add(b, b.querySelector('span')?.textContent || b.textContent, 'Menü'); });
  if (hasDoc) document.querySelectorAll('[data-tool]').forEach(b => add(b, 'Werkzeug: ' + b.textContent, 'Bearbeiten'));
  if (hasDoc) ['#btnGrid', '#reOcr', '#rotL', '#rotR', '#undo', '#redo', '#btnCrop', '#rdAuto'].forEach(s => { const b = $(s); if (b) add(b, b.querySelector('.lbl,span')?.textContent || b.title.split('(')[0], 'Seite'); });
  document.querySelectorAll('.tile').forEach(b => add(b, b.querySelector('b').textContent, 'Aufgaben'));
  // Mit offenem Dokument ist die Startseite ausgeblendet: Aufgaben, die nur den Speichern-Dialog voreinstellen, bleiben trotzdem auffindbar
  if (hasDoc) document.querySelectorAll('.tile[data-intent]').forEach(b => {
    const k = b.dataset.intent, label = b.querySelector('b').textContent.trim(); if (seen.has(label) || !(k === 'ai' || EXPORT_INTENTS[k])) return;
    seen.add(label);
    out.push({ label, group: 'Aufgaben', el: { click() { state.intent = k; applyIntent(); }, querySelector: q => b.querySelector(q), dataset: b.dataset }, hay: (label + ' ' + b.querySelector('span').textContent + ' ' + (CMD_SYNONYMS[k] || '')).toLowerCase() });
  });
  return out;
}
let cmdList = [], cmdSel = 0;
const cmdFold = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '');
// Wortanfang t ≈ w: höchstens ein Zeichen anders, fehlend oder zu viel (Präfix von t mit Länge |w| oder |w|+1)
function cmdNear(t, w) {
  const a = t.slice(0, w.length), b = t.slice(0, w.length + 1);
  const d1 = [...a].filter((ch, i) => ch !== w[i]).length;
  if (a.length === w.length && d1 <= 1) return true;
  for (let i = 0; i <= w.length; i++) if (w.slice(0, i) + w.slice(i + 1) === a.slice(0, w.length - 1) || (w.slice(0, i) + b[i] + w.slice(i)) === b) return true;
  return false;
}
function renderCmds() {
  const q = cmdFold($('#cmdQ').value.trim()), words = q.split(/\s+/).filter(Boolean);
  const all = commands();
  // Umlaute/Akzente gleich („loeschen“ = „löschen“), ein Tippfehler je Wort ab 5 Buchstaben erlaubt (app-v388)
  for (const c of all) { c.fold ??= cmdFold(c.hay); c.toks ??= c.fold.split(/[^\p{L}\p{N}]+/u).filter(t => t.length >= 4); }
  const hit = (c, w) => c.fold.includes(w) || w.length >= 5 && c.toks.some(t => cmdNear(t.slice(0, w.length + 1), w));
  cmdList = words.length ? all.filter(c => words.every(w => hit(c, w))).sort((a, b) => (cmdFold(b.label).startsWith(words[0]) - cmdFold(a.label).startsWith(words[0])) || (words.every(w => b.fold.includes(w)) - words.every(w => a.fold.includes(w)))) : all;
  $('#cmdCount').textContent = words.length ? (cmdList.length ? I18N.t(`${cmdList.length} Treffer`) : I18N.t('Nichts gefunden.')) : '';
  cmdSel = Math.min(cmdSel, Math.max(0, cmdList.length - 1));
  $('#cmdOut').innerHTML = cmdList.slice(0, 40).map((c, i) => `<button type="button" tabindex="-1" role="option" id="cmd-${i}" aria-selected="${i === cmdSel}" class="cmd${i === cmdSel ? ' on' : ''}" data-i="${i}">${c.el.querySelector('.ic')?.outerHTML || ''}<span>${esc(c.label)}</span><small>${c.group}</small></button>`).join('')
    || '<p class="hint" role="option" aria-disabled="true" aria-selected="false" style="padding:10px 12px">Nichts gefunden.</p>';
  $('#cmdOut .cmd.on')?.scrollIntoView({ block: 'nearest' });
  if (cmdList.length) $('#cmdQ').setAttribute('aria-activedescendant', 'cmd-' + cmdSel); else $('#cmdQ').removeAttribute('aria-activedescendant');
}
function runCmd(c) { if (!c) return; $('#cmdDlg').close(); setTimeout(() => c.el.click(), 30); }
// Schließen ohne Esc: Knopf ✕ und Tippen/Klicken neben das Fenster – am Handy gibt es kein Esc
// (14.12.2026): Nur ein Tipp, der außerhalb beginnt UND endet, schließt; der folgende Klick wird abgefangen, damit kein
// Treffer und nichts unter dem Fenster ausgelöst wird. Markieren/Ziehen/Scrollen im Fenster schließt nicht.
(function installSearchDismissal(dialog) {
  const outside = e => { const box = dialog.getBoundingClientRect(); return e.clientX < box.left || e.clientX >= box.right || e.clientY < box.top || e.clientY >= box.bottom; };
  let start = null;
  dialog.addEventListener('pointerdown', e => { start = e.isPrimary && e.button === 0 && outside(e) ? e.pointerId : null; }, true);
  dialog.addEventListener('pointercancel', () => { start = null; });
  dialog.addEventListener('pointerup', e => { if (e.pointerId !== start || !outside(e)) start = null; }, true);
  dialog.addEventListener('click', e => { const dismiss = start !== null; start = null; if (dismiss) { e.preventDefault(); e.stopPropagation(); dialog.close(); } }, true);
  dialog.addEventListener('close', () => { start = null; });
  $('#cmdClose').addEventListener('click', () => dialog.close());
  // Eingeblendete Tastatur und Drehen: Höhe und Versatz nachführen – Suchzeile und ✕ bleiben sichtbar, nur die Liste scrollt
  const fit = () => { const v = window.visualViewport; if (!v) return; dialog.style.setProperty('--searchTop', v.offsetTop + 'px'); dialog.style.setProperty('--searchH', v.height + 'px'); };
  fit(); window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);
})($('#cmdDlg'));
// Per Finger geöffnet (Handy, Tablet): erst stöbern und wischen, die Bildschirmtastatur kommt erst beim Tippen ins Suchfeld – sonst
// verdeckt sie die halbe Trefferliste (14.12.2026). Mit Maus oder Strg/Cmd+K steht der Cursor wie bisher im Feld.
const cmdByTouch = ev => !!ev && (ev.pointerType === 'touch' || ev.pointerType === 'pen' || (ev.type === 'click' && !ev.pointerType && matchMedia('(hover: none)').matches));
function openCmd(ev) {
  if ($('#cmdDlg').open) return; document.querySelectorAll('dialog[open]').forEach(d => d.close()); closeMenu(); $('#cmdQ').value = ''; cmdSel = 0; renderCmds();
  const dlg = $('#cmdDlg'), field = $('#cmdQ'), touch = cmdByTouch(ev);
  dlg.classList.toggle('touchSearch', touch);
  if (touch) { dlg.setAttribute('autofocus', ''); dlg.tabIndex = -1; field.readOnly = true; }   // showModal fokussiert sonst das Suchfeld und öffnet die Tastatur
  try { dlg.showModal(); $('#cmdOut').scrollTop = 0; (touch ? dlg : field).focus({ preventScroll: true }); }
  finally { field.readOnly = false; dlg.removeAttribute('autofocus'); }
}
$('#cmdQ').addEventListener('input', () => { cmdSel = 0; renderCmds(); });
$('#cmdQ').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cmdSel = Math.min(cmdSel + 1, cmdList.length - 1); renderCmds(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdSel = Math.max(cmdSel - 1, 0); renderCmds(); }
  else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdList[cmdSel]); }
});
$('#cmdOut').addEventListener('click', e => { const b = e.target.closest('.cmd'); if (b) runCmd(cmdList[+b.dataset.i]); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); } });
$('#btnCmd').onclick = openCmd;

/* ---------- Export für den Steuerberater: Belege eines Monats als ZIP mit Belegliste (CSV) und DATEV-Importdatei ---------- */
const ymPrev = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const monthName = ym => new Date(ym + '-15T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });   // für Steuerberater (DATEV, E-Mail)
const monthNameUi = ym => I18N.fmtDate(new Date(ym + '-15T12:00'), { month: 'long', year: 'numeric' });
let taxAll = [];
async function openTax() {
  taxAll = await journalAll();
  closeMenu(); if ($('#jDlg').open) $('#jDlg').close();
  $('#taxMonth').value = $('#taxMonth').value || ymPrev();
  $('#taxMail').value = LS.get('taxMail', '');
  $('#taxSoft').value = LS.get('taxSoft', '') || (LS.get('taxDatev', true) ? 'datev' : 'none');   // früher: Haken „DATEV-Importdatei“
  renderTax(true);
  $('#taxDlg').showModal();
}
function taxTypes() { return [...document.querySelectorAll('#taxTypes input:checked')].map(i => i.value); }
function renderTax(resetTypes) {
  const month = $('#taxMonth').value || ymPrev(), inMonth = Journal.taxSelect(taxAll, month);
  const counts = {}; inMonth.forEach(e => { const t = e.type || 'Brief'; counts[t] = (counts[t] || 0) + 1; });
  const keep = resetTypes ? null : new Set(taxTypes());
  $('#taxTypes').innerHTML = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map(t =>
    `<label><input type="checkbox" value="${esc(t)}" ${(keep ? keep.has(t) : Journal.TAX_TYPES.includes(t)) ? 'checked' : ''}><span>${esc(t)} (${counts[t]})</span></label>`).join('')
    || '<span class="hint">Keine abgelegten Belege in diesem Monat.</span>';
  const sel = Journal.taxSelect(taxAll, month, taxTypes());
  const sums = {}; sel.forEach(e => { const a = Journal.splitAmount(e.amount); if (a.value) sums[a.cur] = (sums[a.cur] || 0) + +a.value.replace(',', '.'); });
  $('#taxSum').textContent = sel.length ? `${sel.length} Beleg(e) aus ${monthNameUi(month)}` + (Object.keys(sums).length ? ' · Summe ' + Object.entries(sums).map(([c, v]) => I18N.fmtMoney(v, c)).join(' + ') : '') : 'Keine Belege ausgewählt.';
  $('#taxGo').disabled = !sel.length || !state.outDir;
  $('#taxErr').innerHTML = state.outDir ? '' : 'Die Belege liegen im Ablageordner. <button type="button" class="linkbtn" id="taxConnect">Ablageordner jetzt verbinden</button>';
  $('#taxConnect')?.addEventListener('click', async () => { await $('#btnOut').onclick(); for (let k = 0; !state.outDir && k < 200; k++) await new Promise(r => setTimeout(r, 300)); taxAll = await journalAll(); renderTax(false); });
}
$('#taxMonth').addEventListener('input', () => renderTax(true));
$('#taxTypes').addEventListener('change', () => renderTax(false));
$('#taxCancel').onclick = () => $('#taxDlg').close();
async function readAblage(rel) {
  let dir = state.outDir; const parts = rel.split('\\'), name = parts.pop();
  for (const p of parts) dir = await dir.getDirectoryHandle(p);
  return new Uint8Array(await (await (await dir.getFileHandle(name)).getFile()).arrayBuffer());
}
// ZIP zusammenstellen (ohne Speichern) – getrennt, damit es sich testen lässt
// soft: 'datev' (document.xml), 'agenda' (document.xml + Anleitung für den DATEV-Import-Assistenten von Agenda), 'none' (nur Belege)
async function buildTaxZip(month, types, soft = 'datev') {
  const withDatev = soft === 'datev' || soft === 'agenda' || soft === true;
  const sel = Journal.taxSelect(taxAll, month, types);
  const names = Journal.zipNames(sel.map(e => e.file)), files = [], rows = [], missing = [], docNames = [];
  for (const [i, e] of sel.entries()) {
    status(`Sammle Belege: ${i + 1} von ${sel.length} …`, i / sel.length);
    try {
      const pdf = await readAblage(e.file);
      files.push({ name: names[i], data: pdf }); rows.push({ e, zipName: names[i] });
      // E-Rechnung: Original-XML mitgeben (liegt neben dem PDF). Für DATEV jeden Beleg nur einmal melden:
      // ZUGFeRD-PDF (XML eingebettet) → das PDF; reine XRechnung → das XML (unser PDF ist nur die Lesefassung)
      let lead = names[i];
      try {
        const xn = names[i].replace(/\.pdf$/i, '.xml'); files.push({ name: xn, data: await readAblage(e.file.replace(/\.pdf$/i, '.xml')) });
        if (!new TextDecoder('latin1').decode(pdf).includes('/EmbeddedFile')) lead = xn;
      } catch {}
      docNames.push(lead);
    } catch { missing.push(e.file); rows.push({ e, zipName: '' }); }
  }
  const tag = month.replace('-', '_');
  files.push({ name: `Belegliste_${tag}.csv`, data: new TextEncoder().encode(Journal.taxCsv(rows)) });
  if (withDatev && docNames.length) files.push({ name: 'document.xml', data: new TextEncoder().encode(Journal.datevXml(docNames, { description: `Belege ${monthName(month)} – ${APP.name}`, system: APP.name })) });
  if (soft === 'agenda' && docNames.length) files.push({ name: 'Import_in_Agenda.txt', data: new TextEncoder().encode('﻿' + Journal.agendaReadme({ month: monthName(month), count: rows.length - missing.length, system: APP.name, zipName: `Belege_${tag}_Steuerberater.zip` })) });
  return { zip: Tools.zip(files), files, count: rows.length - missing.length, missing, tag };
}
$('#taxGo').onclick = async () => {
  const month = $('#taxMonth').value, mail = $('#taxMail').value.trim(), soft = $('#taxSoft').value || 'datev';
  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { $('#taxErr').textContent = 'Die E-Mail-Adresse sieht nicht gültig aus.'; return; }
  LS.set('taxMail', mail); LS.set('taxSoft', soft);
  $('#taxGo').disabled = true;
  try {
    const r = await buildTaxZip(month, taxTypes(), soft);
    // E-Mail an die Kanzlei: was beiliegt und wie es eingelesen wird (Text für den Steuerberater, deshalb Deutsch)
    // i18n-aus
    const inside = soft === 'datev' ? ', DATEV-Importdatei document.xml' : soft === 'agenda' ? ', Importdatei im DATEV-Format für Agenda (Transfer → DATEV-Import-Assistent, Anleitung liegt bei)' : '';
    // i18n-an
    const where = await deliver(r.zip, `Belege_${r.tag}_Steuerberater.zip`, 'application/zip', null, true);
    if (!where) { status('Export abgebrochen.'); return; }
    $('#taxDlg').close();
    status(`Steuerberater-Export gespeichert: ${where} (${r.count} Beleg(e)` + (r.missing.length ? `, ${r.missing.length} Datei(en) nicht gefunden: ${r.missing.map(f => f.split('\\').pop()).join(', ')}` : '') + ').');
    if (mail) {
      const a = document.createElement('a');
      a.href = `mailto:${mail}?subject=${encodeURIComponent(`Belege ${monthName(month)}`)}&body=${encodeURIComponent(`Guten Tag,\n\nanbei die Belege für ${monthName(month)} (${r.count} Belege, Belegliste als CSV${inside}).\nBitte die Datei „Belege_${r.tag}_Steuerberater.zip“ anhängen.\n\nViele Grüße${S.author ? '\n' + S.author : ''}`)}`;
      a.click();
    }
  } catch (e) { console.error(e); status(`Export fehlgeschlagen: ${e.message}`); }
  finally { $('#taxGo').disabled = false; }
};
$('#btnTax').onclick = openTax;
$('#jTax').onclick = openTax;
$('#tileTax').onclick = openTax;


/* ---------- Mit Kamera scannen (js/camera.js): Live-Kantenerkennung, Auto-Auslöser, mehrere Seiten am Stück ---------- */
function addCameraPages(list) {
  const before = state.pages.length;
  list.forEach((c, i) => {
    const kind = c.scanMode, label = `Kamera S. ${before + i + 1}`;
    // Ausweiskopie (Kamera-Art „Ausweis“): fertiges A4-Blatt mit beiden Seiten in Originalgröße – nicht noch einmal zuschneiden
    if (kind === 'id') { state.pages.push(ScanPlus.imagePage(c, `${label} – ${I18N.t('Ausweiskopie')}`, 'colordoc')); return; }
    // Kleine Aufnahmen (ältere Kameras, Webcam) hochskalieren – die Texterkennung braucht etwa 150–200 dpi
    const low = c.width < 1000;   // sehr kleines Bild (ältere Kamera/Webcam): später nicht in 1-Bit wandeln
    let upScale = 1;
    if (c.width < 1200) { upScale = 1600 / c.width; const k = Imaging.canvas(1600, Math.round(c.height * 1600 / c.width)), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, k.width, k.height); c = k; }
    c.lowRes = low; c.upScale = upScale;   // ab Faktor 2 schärft die Aufbereitung kräftig nach, sonst läuft die Schrift zu (Meldung 2026-0022)
    addScan(c, label);   // bereits zugeschnitten → gerade richten und aufbereiten
    // Whiteboard/Tafel: Hintergrund ausgleichen, Stiftfarben kräftig (änderbar über die Bildaufbereitung der Seite)
    if (kind === 'whiteboard') { const p = state.pages.at(-1); p.mode = 'whiteboard'; p.autoMode = null; reprocess(p); }
  });
  state.dirty = true; if (state.sel < 0) state.sel = 0;
  refresh(); status(`${list.length} Seite(n) mit der Kamera aufgenommen.`);
  applyIntent();
  if (S.autoOcr) runOcrAll(); else analyze();
}
function openCamera() { closeMenu(); if ($('#scanDlg').open) $('#scanDlg').close(); Camera.open(addCameraPages, () => $('#camIn').click()); }
$('#btnCam').onclick = openCamera;
// Scannen auf Handy und Tablet (Scan-Dialog, app-v307): Kamera oder Scanner-App mit „Teilen → PDFMy“ – dafür PDFMy als App installieren
$('#scanMobCam').onclick = openCamera;
$('#scanMobInstallBtn').onclick = () => {
  $('#scanDlg').close();
  if (installEvt || miBrowser) $('#btnInstall').click();
  else toast(I18N.t('So geht es: im Browser-Menü (⋮) „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen.'), 9000);
};
$('#tileCam').onclick = openCamera;
$('#homeCam').onclick = openCamera;
$('#scanPhone').onclick = openCamera;
$('#scanPhoneMac').onclick = openCamera;   // am Mac dieselbe Kamera wie unter Windows (vorher Dateiauswahl)


// Aufrufe an pdfmy Scan mit Zeitlimit: hängt das Hilfsprogramm, bleibt die Oberfläche nicht auf „wird vorbereitet …“ stehen
// (Abfragen 15 s; Aufträge 3 min – Windows kann dabei nach einer Bestätigung fragen)
const scanFetch = (p, o = {}) => fetch(SCAN_API + p, { signal: AbortSignal.timeout(o.method === 'POST' ? 180000 : 15000), ...o });

/* ---------- Installierte Versionen immer sichtbar (Statuszeile unten): PDFMy-Stand und pdfmy Scan ---------- */
async function renderVerBar() {
  const nr = await versionNo(), v = [nr, (await versionLabel()).replace(/^(Stand|Version) /, '').replace(/, (.+?) Uhr$/, ' $1')].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ');
  if (!$('#verBar').textContent) $('#verBar').textContent = `${APP.name} ${v}`;   // sofort zeigen – die Abfrage von pdfmy Scan kann einige Sekunden dauern
  const running = await scanHelperRunning();
  let scan = '';
  if (running) scan = scanOutdated() ? ` · <span class="vs">pdfmy Scan ${esc(state.scanVersion)} <b>(Update ${scanLatest()})</b></span>` : ` · <span class="vs">pdfmy Scan ${esc(state.scanVersion)}</span>`;
  // „nicht gestartet“ nur, wenn pdfmy Scan auf diesem Gerät schon einmal lief – sonst sah jeder Webbesucher einen vermeintlichen Fehler
  if (running) LS.set('scanSeen', 1);
  const missing = !running && !IS_MOBILE && !IS_CHROMEOS && LS.get('scanSeen', 0);
  if (missing) scan = ' · <span class="vs">pdfmy Scan: nicht gestartet</span>';
  $('#verBar').innerHTML = `${esc(APP.name)} ${esc(v)}${scan}`;
  $('#verBar').title = `Installiert: ${APP.name} (${v || 'unbekannt'})` + (running ? `, pdfmy Scan ${state.scanVersion}` + (scanOutdated() ? ` – Version ${scanLatest()} ist verfügbar` : ' – aktuell') : missing ? ', pdfmy Scan nicht gestartet' : '') + '. Klicken: nach Updates suchen.';
  offerScanUpdate();
}
$('#verBar').onclick = async () => {
  await checkUpdates(true);
  if (state.scanVersion && scanOutdated()) openScanDialog();   // dort steht der Download des neuen pdfmy Scan
  renderVerBar();
};
setTimeout(renderVerBar, 1200);
setInterval(renderVerBar, 20 * 1000);          // pdfmy Scan gestartet/beendet/aktualisiert → Anzeige folgt
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') renderVerBar(); });


/* ---------- Problem melden: Fehlerbericht mit Protokoll per E-Mail an den Support ---------- */
const SUPPORT = APP.supportMail || 'wumertens@mentor-group.de';
// Meldungen nur direkt ins Meldesystem auf pdfmy.de – kein Weg per E-Mail, keine Adresse sichtbar (GF 14.12.2026). Gilt nur auf
// pdfmy.de; eigene Server (Selbstbetrieb) behalten den Weg per E-Mail, weil pdfmy.de von dort keine Meldungen annimmt.
const NUR_DIREKT = !!APP.meldenNurDirekt && /(^|\.)pdfmy\.de$/.test(location.hostname);
let repBase = '';
async function buildReport(context) {
  const nr = await versionNo(), v = [nr && nr.replace(/^v/, 'Version '), await versionLabel(true)].filter(Boolean).join(', '), running = await scanHelperRunning();
  let scanLog = '', net = '';
  if (running) {
    try {
      const l = await (await scanApi('/log', {}, 3000)).json(); scanLog = l.lines.slice(-60).join('\n');
      // Interne IP-Adresse und Rechnername liefert pdfmy Scan ab 1.14.0 (Mac/Linux 1.6.0); die öffentliche Adresse kennt der Browser nicht
      if (l.net) net = `Netzwerk (intern): ${l.net}${l.host ? ' – Rechner: ' + l.host : ''}`;
    } catch (e) { scanLog = 'Protokoll nicht abrufbar: ' + e.message; }
  }
  return [
    `Fehlerbericht ${APP.name} – ${new Date().toLocaleString('de-DE')}`,
    context ? `Anlass: ${context}` : '',
    '',
    `${APP.name}: ${v || 'unbekannt'} (${location.host || 'lokal'})${await loadedVersionNote()}`,
    `pdfmy Scan: ${running ? state.scanVersion + (scanOutdated() ? ` (veraltet, aktuell ${scanLatest()})` : ' (aktuell)') + (state.scanConvert ? ' · Office-Umwandlung: LibreOffice bereit' : ' · Office-Umwandlung: ohne LibreOffice (im Browser)') : IS_MOBILE ? 'Handy – nicht verwendet' : 'nicht gestartet'}`,
    `Browser: ${navigator.userAgent}`,
    `Bildschirm: ${screen.width}×${screen.height}, Kürzel: ${S.author || '–'}`,
    net || `Netzwerk (intern): ${running ? 'erst ab pdfmy Scan 1.14.0 (Mac/Linux 1.6.0)' : 'unbekannt – pdfmy Scan läuft nicht'}`,
    `Dokument: ${state.pages.length} Seite(n)${state.meta.type ? ', ' + state.meta.type : ''}`,
    '',
    `Programmfehler seit dem Start: ${appErrors.count || 0}`,
    ...appErrors.slice(-3).flatMap(x => [`${x.time} ${x.msg}`, ...x.stack.split('\n').map(l => l.trim()).filter(l => l && !/^\w*Error\b/.test(l) && !x.msg.includes(l)).map(l => '    ' + l)]),
    '',
    '--- Letzte Meldungen von ' + APP.name + ' ---',
    ...appLog.slice(-30),
    '',
    '--- Protokoll pdfmy Scan ---',
    scanLog || '(keins)',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
let repKind = 'Fehlerbericht';
async function openReport(context) {
  closeMenu();
  const idea = /^Herausforderung/.test(context || '');
  document.querySelector(`input[name="repType"][value="${idea ? 'idea' : 'bug'}"]`).checked = true; repTypeChanged();
  document.querySelectorAll('dialog[open]').forEach(d => { if (d.id !== 'reportDlg') d.close(); });
  repBase = await buildReport(context);
  $('#repTo').textContent = NUR_DIREKT ? 'PDFMy (pdfmy.de)' : SUPPORT; $('#repMask').checked = true; $('#repText').textContent = repShown();
  $('#repDid').value = $('#repExpect').value = ''; $('#repWhat').value = /^Programmfehler: /.test(context || '') ? 'Fehlermeldung: ' + context.slice(16) : '';
  $('#repOutlook').hidden = IS_MOBILE || NUR_DIREKT; $('#repMailto').hidden = NUR_DIREKT;
  $('#reportDlg').showModal(); $('#repWhat').focus();
}
// Datenschutz durch Voreinstellung (Art. 25 Abs. 2 DSGVO): Dateinamen, Absender, E-Mail-Adressen und Windows-Benutzernamen werden unkenntlich gemacht
const maskReport = t => {
  const names = [state.meta.sender].filter(s => s && s.length > 2);
  for (const n of names) t = t.split(n).join('[Absender]');
  // Dateinamen mit Leerzeichen („26-09-25 Finanzamt … Bescheid.pdf“) wurden nur ab dem letzten Leerzeichen ersetzt (Fehlerbericht
  // 26.10.2026): bekannte Namen ganz ersetzen, außerdem alles nach einem Pfadtrenner bzw. nach „: “ bis zur Endung
  // auch Präsentationen, Office-Vorlagen, Web- und Austauschformate (Fehlerbericht 20.11.2026: „….pptx“ stand im Klartext)
  const EXT = 'pdf|jpe?g|png|tiff?|heic|heif|webp|bmp|gif|svg|eml|msg|xml|json|csv|xlsx?|xlsm|docx?|docm|dotx|odt|ods|odp|odg|pptx?|ppsx?|potx|rtf|pages|key|numbers|html?|epub|xps|oxps|ofd|txt|md|zip|p7m|ics|vcf';
  const known = [...new Set([...state.docs.map(d => d?.name), ...(window.seenFileNames || [])].filter(n => n && n.length > 4))].sort((a, b) => b.length - a.length);
  for (const n of known) t = t.split(n).join('[Datei]' + (/\.[^.]+$/.exec(n)?.[0].toLowerCase() || ''));
  // Benutzernamen dürfen Leerzeichen enthalten („Haus iT“): bis zum nächsten Pfadtrenner unkenntlich machen
  return t.replace(/\b([A-Za-z]:\\(?:Users|Benutzer)\\)[^\\\r\n]+/gi, '$1[Benutzer]').replace(/(\/(?:Users|Benutzer|home)\/)[^/\r\n]+/gi, '$1[Benutzer]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, m => m === SUPPORT ? m : '[E-Mail]')
    .replace(new RegExp(`([\\\\/]|:\\s)([^\\\\/\\r\\n„“"]+?)\\.(${EXT})\\b`, 'gi'), (m, pre, name, ext) => name === '[Datei]' ? m : pre + '[Datei].' + ext.toLowerCase())
    // Namen mit Leerzeichen, Komma, „&“ oder Klammern am Zeilenanfang des Protokolls („10:22:36 Importiere <Name>.pptx …“,
    // „10:22:39 <Name>.pptx wird in PDF umgewandelt …“, „<Name>.pptx: 24 Folie(n) umgewandelt.“) – auch nach einem Neuladen ohne bekannte Namen
    .replace(new RegExp(`((?:^|\\n)\\d{1,2}:\\d{2}:\\d{2} (?:Importiere |Öffne |Lade )?)([^\\r\\n„“":]+?)\\.(${EXT})(?=[:\\s]|$)`, 'gi'), (m, pre, name, ext) => name.includes('[Datei]') ? m : pre + '[Datei].' + ext.toLowerCase())
    .replace(new RegExp(`[^\\s\\\\/„“"'()\\[\\]]+\\.(${EXT})\\b`, 'gi'), (m, ext) => '[Datei].' + ext.toLowerCase())
    .replace(/„[^“\n]{2,80}“/g, '„…“');
};
const repShown = () => $('#repMask').checked ? maskReport(repBase) : repBase;
$('#repMask').onchange = () => { $('#repText').textContent = repShown(); };
// Art und die drei Fragen (alle freiwillig) stehen vor den technischen Angaben
function repTypeChanged() {
  const idea = document.querySelector('input[name="repType"]:checked')?.value === 'idea';
  repKind = idea ? 'Verbesserungsvorschlag' : 'Fehlerbericht';
  $('#repWhatL').textContent = idea ? I18N.t('Was wünschen Sie sich? (optional)') : I18N.t('Was ist passiert? (optional)');
  $('#repExpectF').hidden = idea;
}
document.querySelectorAll('input[name="repType"]').forEach(r => r.onchange = repTypeChanged);
const reportText = () => {
  const idea = repKind === 'Verbesserungsvorschlag', f = (label, id) => $(id).value.trim() ? `${label}: ${$(id).value.trim()}\n` : '';
  return `Art: ${idea ? 'Verbesserungsvorschlag' : 'Fehler'}\n` + f('Was habe ich gemacht', '#repDid') + f(idea ? 'Was wünsche ich mir' : 'Was ist passiert', '#repWhat')
    + (idea ? '' : f('Was hätte ich erwartet', '#repExpect')) + '\n' + repShown();
};
const reportSubject = () => `${APP.name} ${repKind} – ${state.scanVersion ? 'pdfmy Scan ' + state.scanVersion + ' – ' : ''}${new Date().toLocaleDateString('de-DE')}`;
// Ohne Beschreibung sagt ein Bericht kaum etwas – einmal nachfragen; „Abbrechen“ führt ins Feld
function reportReady() {
  if (['#repDid', '#repWhat', '#repExpect'].some(id => $(id).value.trim())) return true;
  if (confirm('Ohne Beschreibung lässt sich das Problem schwer finden.\n\nTrotzdem senden? „Abbrechen“ führt zurück zum Eintragen.')) return true;
  $('#repWhat').focus(); return false;
}
// E-Mail-Text: Angaben und die letzten Meldungen – das vollständige Protokoll liegt im Anhang (so bleibt der Text auch kopiert aussagekräftig)
function reportMailBody(txt) {
  const [head, rest = ''] = txt.split('\n--- Letzte Meldungen'), msgs = rest.split('\n--- Protokoll')[0].split('\n').slice(1).filter(Boolean).slice(-10);
  return head + (msgs.length ? '\n--- Letzte Meldungen ---\n' + msgs.join('\n') + '\n' : '');
}
/* Bericht nicht verlieren (app-v328): Nach „Senden“ hebt PDFMy den Bericht lokal auf, bis der Nutzer „Ja, gesendet“ bestätigt –
   öffnet sich kein Mailprogramm (Webmail-Nutzer), gibt es Ausweichwege: Gmail bzw. Outlook im Browser (nur auf Klick, mit dem
   eigenen Konto des Nutzers), Text kopieren, als Datei speichern. Beim nächsten Start erinnert PDFMy einmal an unbestätigte Berichte.
   Gespeichert wird nur der Bericht, wie er gesendet werden sollte (unkenntlich gemacht, wenn so gewählt) – nichts geht an uns. */
const REP_KEEP_DAYS = 14;
const repMerken = (subject, txt) => LS.set('repPending', { subject, txt, kind: repKind, at: Date.now() });
const repOffen = () => { const p = LS.get('repPending', null); if (!p || !p.txt) return null; if (Date.now() - p.at > REP_KEEP_DAYS * 864e5) { LS.del('repPending'); return null; } return p; };
const repKurz = txt => {   // für Webmail-Adressen (Länge begrenzt): Kopf + neueste Zeilen; vollständig über „Text kopieren“ / „Als Datei speichern“
  if (txt.length <= 1800) return txt;
  const head = txt.split('\n--- Letzte Meldungen')[0].slice(0, 700), tail = txt.slice(-(1750 - head.length));
  return head + '\n…\n' + tail.slice(tail.indexOf('\n') + 1) + '\n\n' + I18N.t('(Vollständiger Bericht: in PDFMy über „Text kopieren“ bzw. „Als Datei speichern“.)');
};
function repNachfragen(p = repOffen(), { beimStart = false } = {}) {
  if (!p) return;
  const enc = encodeURIComponent, body = repKurz(p.txt);
  $('#repGmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(SUPPORT)}&su=${enc(p.subject)}&body=${enc(body)}`;
  $('#repOutlookWeb').href = `https://outlook.live.com/mail/0/deeplink/compose?to=${enc(SUPPORT)}&subject=${enc(p.subject)}&body=${enc(body)}`;
  $('#repSentTo').textContent = I18N.t('Empfänger: {0} · Betreff: {1}').replace('{0}', SUPPORT).replace('{1}', p.subject);
  $('#repSentInfo').textContent = beimStart
    ? I18N.t('Ihr Bericht vom {0} ist noch nicht als gesendet bestätigt. Ist er angekommen? Sonst schicken Sie ihn hier auf einem anderen Weg.').replace('{0}', new Date(p.at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }))
    : I18N.t('Hat sich Ihr E-Mail-Programm geöffnet und haben Sie auf „Senden“ geklickt? Bis Sie das bestätigen, hebt PDFMy den Bericht auf diesem Gerät auf – so geht nichts verloren.');
  if (!$('#repSentDlg').open) $('#repSentDlg').showModal();
}
$('#repSentOk').onclick = () => { LS.del('repPending'); $('#repSentDlg').close(); toast('Danke! Wir kümmern uns darum.', 4000); };
$('#repLater').onclick = () => { $('#repSentDlg').close(); status('Der Bericht bleibt aufgehoben – PDFMy erinnert beim nächsten Start daran.'); };
$('#repDrop').onclick = () => { if (!confirm(I18N.t('Bericht wirklich verwerfen?'))) return; LS.del('repPending'); $('#repSentDlg').close(); };
$('#repCopy').onclick = async () => { const p = repOffen(); if (!p) return; try { await navigator.clipboard.writeText(`${p.subject}\n${I18N.t('An')}: ${SUPPORT}\n\n${p.txt}`); toast('Bericht kopiert – in eine E-Mail an die angegebene Adresse einfügen.', 5000); } catch { toast('Kopieren nicht möglich – bitte „Als Datei speichern“ wählen.', 5000); } };
$('#repFile').onclick = () => { const p = repOffen(); if (!p) return; download(new TextEncoder().encode(`${p.subject}\n${I18N.t('An')}: ${SUPPORT}\n\n${p.txt}`), `PDFMy-${p.kind}-${new Date(p.at).toISOString().slice(0, 10)}.txt`, 'text/plain'); };
$('#repGmail').onclick = $('#repOutlookWeb').onclick = () => status('Webmail geöffnet – bitte dort auf „Senden“ klicken und danach hier „Ja, gesendet“ wählen.');
// beim Start: einmal je Sitzung an unbestätigte Berichte erinnern (nicht sofort – erst wenn PDFMy bereit ist)
setTimeout(() => { try { const p = repOffen(); if (!sessionStorage.getItem('repErinnert') && p && Date.now() - p.at > 120000 && !document.querySelector('dialog[open]')) { sessionStorage.setItem('repErinnert', '1'); repNachfragen(repOffen(), { beimStart: true }); } } catch {} }, 6000);
$('#repOutlook').onclick = async () => {
  if (!reportReady()) return;
  const txt = reportText(), enc = new TextEncoder();
  repMerken(reportSubject(), txt);
  const eml = Journal.emlDraft({ to: SUPPORT, subject: reportSubject(), body: reportMailBody(txt) + '\n\nDas vollständige Protokoll ist angehängt.\n\nViele Grüße' + (S.author ? '\n' + S.author : ''),
    attachments: [{ name: `Protokoll_${new Date().toISOString().slice(0, 16).replace(/\D/g, '')}.txt`, mime: 'text/plain', bytes: enc.encode(txt) }] });
  $('#reportDlg').close();
  setTimeout(() => repNachfragen(), 2500);   // nachfragen, ob er wirklich rausging (sonst Ausweichwege)
  if (await openEml(enc.encode(eml), 'Fehlerbericht_PDFMy.eml')) return status(`Fehlerbericht ist in Ihrem Mail-Programm geöffnet – bitte auf „Senden“ klicken (an ${SUPPORT}).`);
  status(`Fehlerbericht als E-Mail vorbereitet – die heruntergeladene Datei öffnen, in Outlook auf „Senden“ klicken (an ${SUPPORT}).`);
  toast('E-Mail vorbereitet: Datei „Fehlerbericht_PDFMy.eml“ öffnen und senden.', 8000);
};
$('#repMailto').onclick = async () => {
  if (!reportReady()) return;
  const txt = reportText();
  repMerken(reportSubject(), txt); setTimeout(() => repNachfragen(), 2500);   // öffnet sich kein Mailprogramm, bleiben Ausweichwege
  try { await navigator.clipboard.writeText(txt); } catch {}
  // mailto-Links sind in der Länge begrenzt: Kopf (Versionen) + die NEUESTEN Protokollzeilen behalten, vollständig in der Zwischenablage
  let body = txt;
  if (txt.length > 1800) {
    const head = txt.split('\n--- Letzte Meldungen')[0].slice(0, 700);
    const tail = txt.slice(-(1750 - head.length));
    body = head + '\n…\n' + tail.slice(tail.indexOf('\n') + 1) + '\n\n(Vollständiges Protokoll: in der Zwischenablage – hier mit Strg+V einfügen.)';
  }
  const a = document.createElement('a'); a.href = `mailto:${SUPPORT}?subject=${encodeURIComponent(reportSubject())}&body=${encodeURIComponent(body)}`; a.click();
  $('#reportDlg').close();
  status('E-Mail-Programm geöffnet – das vollständige Protokoll liegt in der Zwischenablage (Strg+V).');
};
$('#repCancel').onclick = () => $('#reportDlg').close();
$('#btnReport').onclick = () => openReport('');
/* Direkt senden an pdfmy.de (app-v329, Entscheidung GF 22.11.2026): ohne Mailprogramm, gleicher Inhalt wie in der Vorschau, keine
   Dokumente. Antwort: Meldungsnummer und Token (nur auf diesem Gerät gespeichert) für „Meine Meldungen“. Klappt es nicht (offline,
   eigener Server ohne Empfänger), bleiben die Wege über das Mailprogramm. */
// Meldungen gehen immer an pdfmy.de: auf pdfmy.de selbst relativ, sonst (eigener Server) absolut. melden.php
// nimmt fremde Herkunft nur von freigegebenen Partnern an (CORS) – bei allen anderen scheitert die Vorabfrage, es geht nichts raus,
// und PDFMy bietet wie bisher den Weg per E-Mail an (Ziel GF 13.12.2026).
const MELDE_URL = APP.edition === 'web' && /(^|\.)pdfmy\.de$/.test(location.hostname) ? 'melden.php' : 'https://pdfmy.de/melden.php';
const meineMeldungen = () => { const l = LS.get('meineMeldungen', []); return Array.isArray(l) ? l : []; };
const MELDE_STAND = { neu: 'angekommen', 'in Arbeit': 'in Arbeit', 'in Prüfung': 'wird geprüft', erledigt: 'erledigt', 'kein Fehler': 'geprüft – kein Fehler gefunden', beantwortet: 'beantwortet' };
const meldeStandText = s => I18N.t(MELDE_STAND[s.status] || s.status) + (s.status === 'erledigt' && s.version ? ' ' + I18N.t('(in Version {0})').replace('{0}', String(s.version).replace(/^app-/, '')) : '');
async function meldeStand(m) {
  const r = await fetch(`${MELDE_URL}?id=${encodeURIComponent(m.id)}&t=${encodeURIComponent(m.token)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function meineMeldungenZeigen() {
  const l = meineMeldungen(); $('#repMeine').hidden = !l.length; if (!l.length) return;
  const ul = $('#repMeineListe'); ul.replaceChildren();
  for (const m of [...l].reverse().slice(0, 10)) {
    const li = document.createElement('li'); li.textContent = `${m.id} – ${m.betreff || ''} – ${I18N.t('Stand wird abgefragt …')}`; ul.append(li);
    meldeStand(m).then(s => { li.textContent = `${m.id} – ${m.betreff || ''} – ${meldeStandText(s)}${s.antwort ? ': ' + s.antwort : ''}`; }).catch(() => { li.textContent = `${m.id} – ${m.betreff || ''} – ${I18N.t('Stand gerade nicht abrufbar')}`; });
  }
}
$('#reportDlg').addEventListener('toggle', () => { if ($('#reportDlg').open) { $('#repDirektMsg').textContent = ''; meineMeldungenZeigen().catch(() => {}); } });
$('#repDirekt').onclick = async () => {
  if (!reportReady()) return;
  const email = $('#repEmail').value.trim();
  if (email && !$('#repEmail').checkValidity()) { $('#repDirektMsg').textContent = I18N.t('Bitte die E-Mail-Adresse prüfen oder das Feld leer lassen.'); $('#repEmail').focus(); return; }
  const txt = reportText(), subject = reportSubject(), btn = $('#repDirekt');
  btn.disabled = true; $('#repDirektMsg').textContent = I18N.t('Wird gesendet …');
  try {
    const r = await fetch(MELDE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ art: repKind === 'Verbesserungsvorschlag' ? 'idea' : 'bug', betreff: subject, text: txt, email, app: ((txt.match(/PDFMy: ([^\n,(]+)/) || [])[1] || '').trim(), sprache: document.documentElement.lang || '' }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok || !d.id) throw new Error(d.fehler || 'HTTP ' + r.status);
    LS.set('meineMeldungen', [...meineMeldungen(), { id: d.id, token: d.token, at: Date.now(), betreff: repKind === 'Verbesserungsvorschlag' ? I18N.t('Verbesserungsvorschlag') : I18N.t('Fehlerbericht'), status: 'neu' }].slice(-30));
    $('#reportDlg').close();
    $('#repDankText').textContent = (email ? I18N.t('Ihre Meldung Nr. {0} ist angekommen. Wir kümmern uns darum – meist noch am selben Tag – und schreiben Ihnen, sobald sie erledigt ist.') : I18N.t('Ihre Meldung Nr. {0} ist angekommen. Wir kümmern uns darum – meist noch am selben Tag.')).replace('{0}', d.id);
    $('#repDankDlg').showModal();
  } catch (e) {
    console.warn('Direkt senden', e);
    $('#repDirektMsg').textContent = NUR_DIREKT ? I18N.t('Direkt senden ist gerade nicht möglich – bitte in ein paar Minuten noch einmal versuchen. Ihr Text bleibt so lange hier stehen.')
      : e.message === 'zu viele' ? I18N.t('Gerade sind sehr viele Meldungen eingegangen – bitte später noch einmal oder per E-Mail senden.')
      : I18N.t('Direkt senden ist gerade nicht möglich – bitte „E-Mail-Programm“ wählen; der Bericht geht dann über Ihr Mailprogramm.');
  } finally { btn.disabled = false; }
};
$('#repDankOk').onclick = () => $('#repDankDlg').close();
// Beim Start (höchstens einmal am Tag): ist eine eigene Meldung erledigt? Dann einmal Bescheid sagen – mit Dank.
setTimeout(async () => {
  try {
    const l = meineMeldungen().filter(m => !['erledigt', 'kein Fehler', 'beantwortet'].includes(m.status) && Date.now() - m.at < 180 * 864e5);
    if (!l.length || LS.get('meldeStandTag', '') === new Date().toISOString().slice(0, 10)) return;
    LS.set('meldeStandTag', new Date().toISOString().slice(0, 10));
    const alle = meineMeldungen();
    for (const m of l) {
      const s = await meldeStand(m).catch(() => null); if (!s) continue;
      const e = alle.find(x => x.id === m.id); if (e) e.status = s.status;
      if (['erledigt', 'kein Fehler', 'beantwortet'].includes(s.status)) toast(I18N.t('Danke für Ihre Unterstützung! Ihre Meldung {0}: {1}').replace('{0}', m.id).replace('{1}', meldeStandText(s) + (s.antwort ? ' – ' + s.antwort : '')), 12000);
    }
    LS.set('meineMeldungen', alle);
  } catch {}
}, 8000);

/* ---------- PDFMy weiterempfehlen (07.11.2026) ----------
   Nur einfache Links bzw. das Teilen-Menü des Geräts – keine Teilen-Skripte von Facebook, LinkedIn & Co. (die senden schon beim
   Laden der Seite Daten). Erst der Klick öffnet den jeweiligen Dienst; PDFMy zählt nichts (Leitplanke 3). Einmaliger Hinweis nach einem
   erfolgreichen Speichern ab dem 60. Nutzungstag (Vorgabe GF 08.11.2026) – dann hat man den Nutzen erlebt; er kommt nur einmal. */
const REC_URL = 'https://pdfmy.de/';
const recText = () => I18N.t('PDFMy – das kostenlose PDF-Programm: scannen, bearbeiten, unterschreiben, zusammenfügen. Alles bleibt auf dem eigenen Rechner – ohne Upload, ohne Konto.');
function openRecommend() {
  $('#recHint').hidden = true;
  $('#recSystem').hidden = !navigator.share;
  $('#recDlg').showModal();
}
$('#recSystem').onclick = () => navigator.share?.({ title: 'PDFMy', text: recText(), url: REC_URL }).then(() => $('#recDlg').close()).catch(() => {});
$('#recDlg').addEventListener('click', async e => {
  const b = e.target.closest('[data-rec]'); if (!b) return;
  const t = recText(), u = REC_URL, enc = encodeURIComponent;
  if (b.dataset.rec === 'copy') {
    try { await navigator.clipboard.writeText(t + ' ' + u); toast(I18N.t('Link kopiert – jetzt einfügen, wo Sie möchten.')); } catch { toast(u); }
    return;
  }
  if (b.dataset.rec === 'mail') { location.href = `mailto:?subject=${enc(I18N.t('Tipp: PDFMy – kostenloses PDF-Programm'))}&body=${enc(t + '\n\n' + u)}`; return; }
  const href = { wa: `https://wa.me/?text=${enc(t + ' ' + u)}`, li: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}`, xing: `https://www.xing.com/spi/shares/new?url=${enc(u)}`,
    fb: `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`, x: `https://x.com/intent/post?text=${enc(t)}&url=${enc(u)}` }[b.dataset.rec];
  if (href) window.open(href, '_blank', 'noopener');
});
$('#recClose').onclick = () => $('#recDlg').close();
$('#btnRecommend').onclick = () => { $('#moreMenu').open = false; openRecommend(); };
$('#recHintGo').onclick = () => openRecommend();
$('#recHintX').onclick = () => { $('#recHint').hidden = true; };
// Kein automatischer Empfehlungs-Hinweis mehr (15.11.2026): Das Zählen von Nutzungstagen im Browser für einen Werbehinweis ist nach
// § 25 TDDDG nicht „unbedingt erforderlich“ (DSK-Orientierungshilfe Digitale Dienste 1.2, Rn. 74, 78, 80) und bräuchte eine Einwilligung.
// „Weiterempfehlen“ bleibt im Menü „Mehr“ und in der Fußzeile. Früher gespeicherte Zähler entfernen.
['recDay', 'recDays', 'recAsked'].forEach(k => LS.del(k));
window.recAfterSave = () => {};
// Link „Weiterempfehlen“ in der Fußzeile und von den Infoseiten (…/#weiterempfehlen)
const recHash = () => { if (location.hash === '#weiterempfehlen') { history.replaceState(null, '', location.pathname + location.search); openRecommend(); } };
addEventListener('hashchange', recHash); setTimeout(recHash, 800);
$('#bugBtn').onclick = () => openReport('');
$('#errBannerGo').onclick = () => { $('#errBanner').hidden = true; openReport('Programmfehler: ' + ($('#errBanner').dataset.msg || '')); };
$('#errBannerLater').onclick = () => { $('#errBanner').hidden = true; };
$('#fbReport').onclick = () => openReport('Herausforderung / Verbesserungsvorschlag');
$('#scanErrMail').onclick = () => openReport($('#scanErrDlg').classList.contains('logmode') ? 'Protokoll von pdfmy Scan' : 'Scannen: ' + $('#scanErrMsg').textContent);

/* ---------- Veraltete pdfmy-Scan-Version: gut sichtbar zur Aktualisierung anbieten ---------- */
function offerScanUpdate() {
  if (!state.scanVersion || !scanOutdated()) { $('#updBanner').hidden = true; return; }
  try { if (sessionStorage.getItem('mpdf.scanUpdLater') === scanLatest()) return; } catch {}
  $('#updBannerText').textContent = `pdfmy Scan ${scanLatest()} ist verfügbar – installiert ist ${state.scanVersion}.`;
  $('#updBannerGo').href = (APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/' + (state.scanMac ? SCAN_FILE_UNIX() : SCAN_FILE);
  $('#updBanner').hidden = false;
}
$('#updBannerGo').addEventListener('click', () => {
  $('#updBanner').hidden = true;
  status(`pdfmy Scan ${scanLatest()} wird heruntergeladen – die Datei öffnen, das Update ersetzt die alte Version automatisch.`);
  toast(state.scanLinux ? `Die heruntergeladene Datei „${SCAN_FILE_UNIX()}“ doppelklicken und „Installieren“ wählen – das Update ersetzt die alte Version. Öffnet sich keine Installation (z. B. unter Ubuntu), im Terminal eingeben: ${linuxPkgCmd()}` : state.scanMac ? 'ZIP öffnen und „pdfmy-Scan-Mac.command“ doppelklicken – das Update ersetzt die alte Version.' : 'Heruntergeladene Datei öffnen – pdfmy Scan aktualisiert sich selbst.', 9000);
});
$('#updBannerLater').onclick = () => { $('#updBanner').hidden = true; try { sessionStorage.setItem('mpdf.scanUpdLater', scanLatest()); } catch {} };


/* ---------- Datenschutz: alle lokal im Browser gespeicherten Daten löschen (ISO 27001 A.8.10, DSGVO Art. 17) ---------- */
$('#wipeLocal').onclick = async () => {
  // Löschen lädt neu und verwirft die Absturzschutz-Kopien – ein offenes, ungespeichertes Dokument vorher ausdrücklich nennen
  const open = (state.dirty && state.pages.length) || window.otherTabsDirty?.();
  if (open && !confirm(I18N.t('Achtung: Es ist noch ein Dokument offen, das nicht gespeichert ist. Es geht beim Löschen verloren.\n\nTrotzdem fortfahren?'))) return;
  if (!confirm('Alle in diesem Browser gespeicherten PDFMy-Daten löschen?\n\nEinstellungen, Posteingangsbuch (lokale Kopie), Volltext-Index, gelernte Absender-Regeln, Team-Adressen, eigene Anschrift, Briefbogen, Firmendaten der E-Rechnung, gemerkte Unterschrift, Signatur-Zertifikat, Liste „Zuletzt geöffnet“ und Ordner-Freigaben.\n\nDie Dateien in Ihrer Ablage (auch Posteingangsbuch.csv) bleiben erhalten.')) return;
  try { Object.keys(localStorage).filter(k => k.startsWith('mpdf.')).forEach(k => localStorage.removeItem(k)); } catch {}
  try { sessionStorage.clear(); } catch {}
  try { (await idb._db)?.close(); } catch {}
  try { await new Promise(res => { idb._db = null; const r = indexedDB.deleteDatabase('mpdf'); r.onsuccess = r.onerror = r.onblocked = res; }); } catch {}
  state.dirty = false;
  status('Alle lokal gespeicherten Daten wurden gelöscht.');
  setTimeout(() => location.reload(), 600);
};


/* ---------- Barrierefreiheit: Tastaturbedienung (WCAG 2.1.1) ---------- */
// Datei-Knöpfe (label mit verstecktem Dateifeld) mit Enter/Leertaste öffnen
document.querySelectorAll('label[role=button]').forEach(l => l.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); l.querySelector('input[type=file]')?.click(); }
}));
// Seitenansicht: Enter setzt das gewählte Werkzeug (Text, Notiz, Stempel, Unterschrift) in die Seitenmitte,
// Pfeiltasten verschieben das ausgewählte Element (mit Umschalt in größeren Schritten)
$('#viewer').addEventListener('keydown', e => {
  if (e.target !== $('#viewer') || !cur() || state.view !== 'page') return;
  const p = cur();
  if (e.key === 'Enter' && ['text', 'note', 'stamp', 'sign'].includes(state.tool)) {
    e.preventDefault();
    const r = $('#overlay').getBoundingClientRect();
    $('#overlay').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: r.left + r.width * 0.3, clientY: r.top + r.height * 0.4 }));
    dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    status('Element in die Seite gesetzt – mit den Pfeiltasten verschieben, Entf löscht.');
    return;
  }
  const a = p.annots.find(x => x.id === state.annSel);
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (a && d) {
    e.preventDefault(); pushUndo(p);
    const step = e.shiftKey ? 0.05 : 0.01;
    a.x = clamp(a.x + d[0] * step, 0, 1 - (a.w || 0)); a.y = clamp(a.y + d[1] * step, 0, 1 - (a.h || 0));
    state.dirty = true; renderAnns();
  } else if (e.key.toLowerCase() === 'n' && window.oneKey(e) && p.annots.length) {   // N: nächstes Element auswählen (abschaltbar, WCAG 2.1.4)
    e.preventDefault();
    const i = p.annots.findIndex(x => x.id === state.annSel);
    state.annSel = p.annots[(i + 1) % p.annots.length].id; renderAnns();
  }
});


/* ---------- PDFs per Doppelklick im Explorer öffnen (über pdfmy Scan, Datei bleibt lokal) ---------- */
// Rechtsklick „In PDFMy zusammenfügen“ / „Mit PDFMy verkleinern“ (pdfmy Scan 1.19.0): mehrere Kennwörter und die Aufgabe – #open=a,b,c&task=merge
const HASH_TASKS = new Set(['merge', 'compress']);
async function openFromHash() {
  const m = location.hash.match(/^#open=([a-f0-9]{16,64}(?:,[a-f0-9]{16,64}){0,49})(?:&task=([a-z]+))?$/); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);   // Einmal-Kennwort aus der Adresszeile entfernen
  try {
    await scanHelperRunning();   // eigenen pdfmy Scan finden (auf Terminalservern ggf. nicht Port 52880)
    const files = [];
    for (const tok of m[1].split(',')) {
      const r = await fetch(`${SCAN_API}/file/${tok}`, { headers: { 'X-Pdfmy': '1' }, cache: 'no-store' });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Fehler ' + r.status);
      const name = decodeURIComponent(r.headers.get('X-Pdfmy-Name') || 'Dokument.pdf');
      // Rechtsklick „In PDFMy öffnen“ (pdfmy Scan 1.18.0): auch Word, Excel, Bilder, E-Mails – Dateityp aus dem Namen
      files.push(new File([await r.blob()], name, { type: /\.pdf$/i.test(name) ? 'application/pdf' : mimeOf(name) }));
    }
    // Mehrere PDFs „Mit PDFMy verkleinern“: jede Datei einzeln (Stapel, „Verkleinern“ vorgewählt) – nicht zu einer zusammenfügen
    if (m[2] === 'compress' && files.length > 1) return batchFiles(files, 'small');
    const name = files.length > 1 ? files.map(f => f.name).join(', ') : files[0].name;
    if (state.pages.length) { if (state.dirty && !confirm(`„${name}“ öffnen? Das aktuelle Dokument wurde noch nicht gespeichert und wird geschlossen.`)) return; resetDoc(); }
    if (m[2] && HASH_TASKS.has(m[2])) state.intent = m[2];
    await importFiles(files);
    state.dirty = false;   // Original liegt unverändert auf dem Rechner
  } catch (e) { status(`Die Datei konnte nicht geöffnet werden: ${e.message}`); toast('Datei konnte nicht geöffnet werden – bitte noch einmal doppelt anklicken.', 6000); }
}
openFromHash(); addEventListener('hashchange', openFromHash);   // auch wenn PDFMy schon offen ist
/* ---------- Drucker „PDFMy“: in jedem Programm „Drucken“ → das Dokument öffnet sich in PDFMy. Windows: pdfmy Scan ab 1.10.0 legt
   je Benutzer einen Drucker mit dem eingebauten Treiber „Microsoft Print to PDF“ an (eine Windows-Bestätigung, nicht auf Terminalservern).
   Mac: pdfmy Scan für Mac ab 1.3.0 trägt „In PDFMy öffnen“ ins PDF-Menü des Druckdialogs ein. Die Druckdatei bleibt auf dem Rechner. */
$('#btnPrinter').onclick = async () => {
  closeMenu();
  const T = (k, ...v) => String(I18N.t(k)).replace(/\{(\d+)\}/g, (all, n) => v[n] != null ? v[n] : all);
  const dl = f => countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/' + f);   // nur beim Herunterladen aufgerufen → zählen
  if (IS_MOBILE) { toast(T('Auf dem Handy: in der App „Teilen“ → „PDFMy“ wählen (PDFMy muss als App installiert sein).'), 8000); return; }
  if (IS_CHROMEOS) { alert(T('Auf dem Chromebook: im Druckdialog als Ziel „Als PDF speichern“ wählen und die Datei in PDFMy öffnen. Ist PDFMy als App installiert, geht es noch schneller: in der App „Dateien“ Rechtsklick auf die PDF → „Öffnen mit“ → „PDFMy“. Einen eigenen Drucker „PDFMy“ gibt es auf Chromebooks nicht.')); return; }
  if (IS_LINUX) { alert(T('Unter Linux hat der Druckdialog „In Datei drucken“: als PDF speichern und die Datei in PDFMy öffnen. Ein eigener Drucker „PDFMy“ ist für Linux nicht vorgesehen.')); return; }
  const running = await scanHelperRunning();
  if (IS_MAC) {
    if (running && state.scanMac && !verLess(state.scanVersion, '1.3.0') && state.scanPrinter === 'on') { alert(T('So drucken Sie in PDFMy:\n\nIm Druckdialog eines beliebigen Programms unten links auf „PDF“ klicken und „In PDFMy öffnen“ wählen. Das Dokument öffnet sich sofort in PDFMy – es bleibt auf Ihrem Mac.')); return; }
    if (confirm(T('Dafür wird „pdfmy Scan für Mac“ ab Version 1.3.0 benötigt: Es trägt „In PDFMy öffnen“ ins PDF-Menü des Druckdialogs ein – ohne Administratorrechte.\n\nJetzt herunterladen (ZIP öffnen, „pdfmy-Scan-Mac.command“ doppelklicken)?'))) location.href = dl('pdfmy-Scan-Mac.zip');
    return;
  }
  if (!running || verLess(state.scanVersion, '1.10.0')) {
    if (confirm(T('Dafür wird das kleine Windows-Programm „pdfmy Scan“ ab Version 1.10.0 benötigt. Es legt einen Drucker „PDFMy“ nur für Sie an – mit dem in Windows eingebauten PDF-Treiber, die Dateien bleiben auf Ihrem Rechner.\n\nJetzt herunterladen?'))) location.href = dl(SCAN_FILE);
    return;
  }
  const st = state.scanPrinter, name = state.scanPrinterName;
  if (st === 'policy') { alert(T('Den Drucker „PDFMy“ hat Ihre IT-Abteilung auf diesem Rechner abgeschaltet.')); return; }
  if (st === 'ts') { alert(T('Auf diesem Rechner melden sich mehrere Benutzer gleichzeitig an (Terminalserver). Ein Drucker „PDFMy“ gälte dort für alle – deshalb bietet PDFMy ihn hier nicht an. Alternative: im Druckdialog „Microsoft Print to PDF“ wählen und die Datei in PDFMy öffnen.')); return; }
  if (st === 'nodriver') {   // pdfmy Scan ab 1.10.1 öffnet das Windows-Fenster zum Einschalten selbst (unabhängig von der Sprache)
    if (verLess(state.scanVersion, '1.10.1')) { alert(T('Der in Windows eingebaute Drucker „Microsoft Print to PDF“ ist ausgeschaltet.\n\nEinschalten: Windows-Suche „Windows-Features aktivieren oder deaktivieren“ → Haken bei „Microsoft Print to PDF“ → OK. Danach hier noch einmal klicken.')); return; }
    if (!confirm(T('Der in Windows eingebaute PDF-Treiber „Microsoft Print to PDF“ ist ausgeschaltet.\n\nSoll pdfmy Scan das Windows-Fenster zum Einschalten öffnen? Dort den Haken bei „Microsoft Print to PDF“ setzen und OK klicken – danach den Drucker hier noch einmal einrichten.'))) return;
    const r = await scanFetch('/printer?on=1', { method: 'POST', headers: { 'X-Pdfmy': '1' } }).then(x => x.json()).catch(() => ({}));
    status(r.error || T('Das hat nicht geklappt.'));
    return;
  }
  const on = st !== 'on';
  if (on ? !confirm(T('Drucker „{0}“ einrichten?\n\nDanach wählen Sie in jedem Programm (Word, Browser, Warenwirtschaft …) beim Drucken den Drucker „{0}“ – das Dokument öffnet sich sofort in PDFMy.\n\nWindows fragt einmal nach Ihrer Bestätigung. Nur Sie können diesen Drucker benutzen; die Dateien bleiben auf Ihrem Rechner.', name))
         : !confirm(T('Der Drucker „{0}“ ist eingerichtet. Wieder entfernen?\n\nWindows fragt dafür einmal nach Ihrer Bestätigung.', name))) return;
  status(on ? T('Drucker wird eingerichtet – bitte die Windows-Abfrage bestätigen …') : T('Drucker wird entfernt – bitte die Windows-Abfrage bestätigen …'));
  try {
    const r = await scanFetch('/printer?on=' + (on ? 1 : 0), { method: 'POST', headers: { 'X-Pdfmy': '1' } }).then(x => x.json());
    state.scanPrinter = r.printer || state.scanPrinter;
    if (!r.ok) { const m = r.error || T('Das hat nicht geklappt.'); status(m); alert(m); return; }
    status(on ? T('Drucker „{0}“ ist eingerichtet. Zum Ausprobieren: in einem beliebigen Programm drucken und „{0}“ wählen.', name) : T('Drucker „{0}“ wurde entfernt.', name));
    toast(on ? T('Fertig: Beim Drucken „{0}“ wählen – das Dokument öffnet sich in PDFMy.', name) : T('Drucker „{0}“ wurde entfernt.', name), 8000);
  } catch { status(T('pdfmy Scan antwortet nicht. Bitte prüfen, ob es läuft (Symbol unten rechts), und noch einmal versuchen.')); }
};

/* ---------- In Office-Programm öffnen: Jeder Nutzer wählt selbst, mit welchem installierten Programm er was macht (ONLYOFFICE,
   LibreOffice, Collabora Office, Microsoft Word). pdfmy Scan erkennt die Programme, legt die PDF lokal ab und startet das gewählte
   Programm – die Datei verlässt den Rechner nicht. Die letzte Wahl merkt sich der Browser (je Nutzer). Zurück: Drucker „PDFMy“. */
const b64Bytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); };
const OFFICE_WHAT = {
  pdf: 'PDF direkt bearbeiten – Text, Seiten, Formulare',
  text: 'als Textdokument bearbeiten – der Text wird übernommen, das Layout kann sich ändern',
  draw: 'als Zeichnung bearbeiten – das Layout bleibt weitgehend, Text steht in Blöcken',
  word: 'als Word-Dokument bearbeiten – Word wandelt die PDF dabei um',
  docx: 'als Word-Dokument bearbeiten – PDFMy übernimmt Absätze, Überschriften und Tabellen',
  graphic: 'als Grafik bearbeiten – Linien, Formen und Text als Vektoren',
};
$('#btnOffice').onclick = async () => {
  closeMenu();
  if (!state.pages.length) { status('Zuerst ein Dokument öffnen – dann lässt es sich in einem Office-Programm bearbeiten.'); return; }
  if (IS_MOBILE) { toast('Auf dem Handy: das Dokument speichern und in der Office-App öffnen.', 7000); return; }
  if (IS_CHROMEOS) { alert(I18N.t('Auf dem Chromebook: das Dokument speichern – als PDF oder über „PDF in Word“ als Word-Dokument – und in der App „Dateien“ mit einer Office-App öffnen, z. B. ONLYOFFICE aus dem Play Store oder LibreOffice in der Linux-Umgebung. Zurück zu PDFMy: im Office-Programm „Als PDF speichern“ und die Datei in PDFMy öffnen.')); return; }
  const dl = f => countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/' + f);   // nur beim Herunterladen aufgerufen → zählen
  const running = await scanHelperRunning(), need = state.scanMac ? '1.4.0' : '1.11.0';
  if (!running || verLess(state.scanVersion, need)) {
    const mac = IS_MAC || state.scanMac;
    if (confirm(mac ? 'Dafür wird „pdfmy Scan“ für Mac bzw. Linux ab Version 1.4.0 benötigt. Es erkennt Ihre Office-Programme und öffnet das Dokument darin – die Datei bleibt auf Ihrem Rechner.\n\nJetzt herunterladen?'
      : 'Dafür wird das kleine Windows-Programm „pdfmy Scan“ ab Version 1.11.0 benötigt. Es erkennt Ihre Office-Programme und öffnet das Dokument darin – die Datei bleibt auf Ihrem Rechner.\n\nJetzt herunterladen?')) location.href = dl(mac ? SCAN_FILE_UNIX() : SCAN_FILE);
    return;
  }
  const r = await scanFetch('/office', { headers: { 'X-Pdfmy': '1' }, cache: 'no-store' }).then(x => x.json()).catch(() => ({ apps: [] }));
  const apps = r.apps || [], list = $('#officeList'), last = LS.get('officeChoice', '');
  list.textContent = '';
  for (const [i, a] of apps.entries()) {
    const l = document.createElement('label'); l.className = 'prrow';
    const inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'officeApp'; inp.value = a.id; inp.dataset.fmt = a.fmt || 'pdf'; inp.checked = a.id === last || (!apps.some(x => x.id === last) && i === 0);
    const sp = document.createElement('span'), b = document.createElement('b'), sm = document.createElement('small');
    b.textContent = a.app; b.translate = false; sm.textContent = ' – ' + I18N.t(OFFICE_WHAT[a.what] || '');
    sp.append(b, sm); l.append(inp, ' ', sp); list.append(l);
  }
  $('#officeNone').hidden = apps.length > 0; $('#officeSet').hidden = !apps.length; $('#officeGo').hidden = !apps.length;
  $('#officeDlg').showModal();
};
$('#officeClose').onclick = () => $('#officeDlg').close();
$('#officeForm').addEventListener('submit', async e => {
  e.preventDefault();
  const sel = $('#officeDlg').querySelector('[name=officeApp]:checked'); if (!sel) return;
  const app = sel.closest('label').querySelector('b').textContent;
  LS.set('officeChoice', sel.value); $('#officeDlg').close();
  status(`Dokument wird für ${app} vorbereitet …`);
  try {
    const docx = sel.dataset.fmt === 'docx';   // Textprogramme bekommen das gegliederte Word-Dokument (Absätze, Überschriften, Tabellen)
    let bytes;
    // Fehler beim Erzeugen nicht als „pdfmy Scan antwortet nicht“ melden (wie beim Speichern im Cloud-Ordner)
    try {
      if (docx) { await waitForOcr(state.pages); bytes = Tools.docx(await Promise.all(state.pages.map(pageRich)), { title: state.meta.subject || baseName(), author: state.meta.sender, lang: docLang(state.pages) }); }
      else bytes = await buildPdf(state.pages, state.meta, { onPage: () => {} });
    } catch (err) { console.error(err); status(`Dokument konnte nicht erzeugt werden: ${err.message}`); return; }
    const res = await scanFetch('/office', { method: 'POST', headers: { 'X-Pdfmy': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sel.value, name: baseName() + (docx ? '.docx' : '.pdf'), data: b64Bytes(bytes) }) }).then(x => x.json());
    if (!res.ok) { status(res.error || 'Das hat nicht geklappt.'); alert(res.error || 'Das hat nicht geklappt.'); return; }
    status(sel.value === 'word' ? `Geöffnet in ${app}. Word fragt einmal, ob es die PDF umwandeln soll – mit „OK“ bestätigen. Zurück zu PDFMy: in Word drucken und den Drucker „PDFMy“ wählen.`
      : `Geöffnet in ${app}. Ergebnis dort mit „Speichern unter“ sichern – zurück zu PDFMy: im Programm drucken und den Drucker „PDFMy“ wählen.`);
    toast(`Geöffnet in ${app}.`, 6000);
  } catch { status('pdfmy Scan antwortet nicht. Bitte prüfen, ob es läuft (Symbol unten rechts), und noch einmal versuchen.'); }
});

$('#btnDefaultPdf').onclick = async () => {
  closeMenu();
  if (IS_MOBILE) { toast('Auf dem Handy: eine PDF in der Dateien-App antippen und „Öffnen mit … PDFMy“ wählen (PDFMy muss als App installiert sein).', 8000); return; }
  if (IS_CHROMEOS) {   // Chromebook: die installierte Web-App meldet sich bei Chrome OS für PDF-Dateien an (file_handlers im Manifest)
    if (!runsAsApp() && installEvt) { if (confirm(I18N.t('Dafür PDFMy zuerst als App installieren – dann erscheint es in der App „Dateien“ unter „Öffnen mit“. Jetzt installieren?'))) $('#btnInstall').click(); return; }
    alert(I18N.t('So öffnen sich PDFs auf dem Chromebook in PDFMy:\n\n1. In der App „Dateien“ Rechtsklick auf eine PDF → „Öffnen mit“.\n2. „PDFMy“ wählen – oder „Standard ändern …“ und „PDFMy“, damit jede PDF per Doppelklick in PDFMy öffnet.\n\n(PDFMy muss dafür als App installiert sein – Knopf „App herunterladen“.)')); return;
  }
  if (IS_LINUX) {   // Linux: pdfmy Scan für Linux trägt „PDFMy“ in mimeapps.list ein (gilt für GNOME, KDE, Xfce, Cinnamon …)
    const fm = 'So öffnet ein Doppelklick im Dateimanager jede PDF in PDFMy:\n\n1. Rechtsklick auf eine PDF → „Öffnen mit“ bzw. „Mit anderer Anwendung öffnen“.\n2. „PDFMy“ wählen und „Als Standard festlegen“ bzw. „Immer verwenden“ anhaken.';
    if (await scanHelperRunning() && state.scanLinux) {
      if (state.pdfDefault) { toast('PDFMy ist bereits Ihr Standard-Programm für PDF-Dateien.', 5000); return; }
      const r = await scanFetch('/defaultapps', { method: 'POST', headers: { 'X-Pdfmy': '1' } }).then(x => x.json()).catch(() => ({}));
      if (r.isDefault) { state.pdfDefault = true; toast('Fertig: PDF-Dateien öffnen sich jetzt per Doppelklick im Dateimanager in PDFMy.', 7000); } else alert(fm);
      return;
    }
    if (confirm('Dafür gibt es das kleine Programm „pdfmy Scan für Linux“: Es legt „PDFMy“ im Anwendungsmenü an, meldet es als PDF-Programm an und verbindet gleich Ihren Scanner. Die Dateien bleiben auf Ihrem Rechner.\n\nJetzt herunterladen? (Danach die Datei doppelklicken und „Installieren“ wählen.)')) scanDl('linux');
    return;
  }
  if (IS_MAC) {   // Mac: pdfmy Scan für Mac meldet die App „PDFMy“ bei macOS an (auch für Safari); sonst die installierte Web-App (Chrome/Edge)
    const finder = 'So öffnet ein Doppelklick im Finder jede PDF in PDFMy:\n\n1. Im Finder eine PDF mit Rechtsklick (oder ctrl-Klick) anklicken → „Informationen“.\n2. Unter „Öffnen mit“ „PDFMy“ wählen.\n3. Auf „Alle ändern …“ klicken und bestätigen.';
    if (await scanHelperRunning() && state.scanMac) {
      if (state.pdfDefault) { toast('PDFMy ist bereits Ihr Standard-Programm für PDF-Dateien.', 5000); return; }
      const r = await scanFetch('/defaultapps', { method: 'POST', headers: { 'X-Pdfmy': '1' } }).then(x => x.json()).catch(() => ({}));
      if (r.isDefault) { state.pdfDefault = true; toast('Fertig: PDF-Dateien öffnen sich jetzt per Doppelklick im Finder in PDFMy.', 7000); } else alert(finder);
      return;
    }
    if (runsAsApp()) { alert(finder); return; }
    if (confirm('Dafür gibt es das kleine Programm „pdfmy Scan für Mac“: Es meldet PDFMy bei macOS als PDF-Programm an – auch für Safari – und verbindet gleich Ihren Scanner. Die Dateien bleiben auf Ihrem Mac.\n\nJetzt herunterladen?')) location.href = countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/pdfmy-Scan-Mac.zip');
    return;
  }
  if (await scanHelperRunning() && !verLess(state.scanVersion, '1.5.0')) {
    if (state.pdfDefault) { toast('PDFMy ist bereits Ihr Standard-Programm für PDF-Dateien.', 5000); return; }
    await scanFetch('/defaultapps', { method: 'POST', headers: { 'X-Pdfmy': '1' } }).catch(() => {});
    alert('Die Windows-Einstellungen öffnen sich.\n\nDort bei „.pdf“ auf das bisherige Programm klicken, „PDFMy (pdfmy Scan)“ wählen und mit „Standard festlegen“ bestätigen.\n\nDanach öffnet ein Doppelklick auf eine PDF-Datei sie direkt in PDFMy.');
    return;
  }
  if (confirm('Dafür wird das kleine Windows-Programm „pdfmy Scan“ (ab Version 1.5.0) benötigt. Es meldet PDFMy bei Windows als PDF-Programm an – die Dateien bleiben dabei auf Ihrem Rechner.\n\nJetzt herunterladen?')) location.href = countDownload('https://pdfmy.de/download/pdfmy-Scan.exe');
};


/* ---------- Kopfzeile „App herunterladen“: nur solange PDFMy auf diesem Gerät nicht als App installiert ist ---------- */
let installEvt = null, justInstalled = false;
const runsAsApp = () => matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui)').matches || navigator.standalone === true;
const iosSafari = IS_IOS && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);   // iPhone: Installation nur über Safari „Zum Home-Bildschirm“
const macSafari = IS_MAC && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg\/|Firefox/.test(navigator.userAgent);   // Mac-Safari 17+: „Zum Dock hinzufügen“
// Firefox am PC kann Web-Apps nicht installieren (kein „beforeinstallprompt“) – der Knopf erklärt dort den passenden Weg (Fehlerbericht 14.11.2026, Linux Mint)
const firefoxDesk = /Firefox\//.test(navigator.userAgent) && !IS_MOBILE && !IS_IOS;
/* Xiaomi, Redmi, POCO mit HyperOS bzw. MIUI (app-v306): Im Xiaomi-Browser (Mi Browser) lässt sich PDFMy nicht als App installieren –
   der Knopf erklärt den Weg über Chrome. Nach der Installation mit Chrome legt HyperOS das Symbol je nach Einstellung nur in die
   App-Übersicht, oder Chrome darf keine Startbildschirm-Verknüpfungen anlegen – dann sagt PDFMy, wo man nachsieht.
   Erkennung: Gerätename aus dem Browser (Chrome meldet ihn nur über User-Agent Client Hints), Xiaomi-Browser an seiner Kennung. */
const IS_ANDROID = /Android/i.test(navigator.userAgent) || ANDROID_DESKTOP_MODE;   // auch Tablets im Desktop-Modus (Redmi Pad meldet „X11; Linux“)
const miBrowser = IS_ANDROID && /MiuiBrowser|XiaoMi\//i.test(navigator.userAgent);
const XIAOMI_MODEL = /^(Redmi|POCO|Xiaomi|Mi \w+|MIX|M2\d{3}[A-Z0-9]{3,6}|2\d{3}[A-Z0-9]{4,8})\b/i;
let xiaomi = IS_ANDROID && (miBrowser || /\b(Redmi|POCO|Xiaomi|HyperOS|MIUI)\b/i.test(navigator.userAgent));
if (IS_ANDROID && !xiaomi) navigator.userAgentData?.getHighEntropyValues?.(['model']).then(v => { if (XIAOMI_MODEL.test(String(v?.model || '').trim())) { xiaomi = true; renderInstall(); } }).catch(() => {});
const XIAOMI_ICON_HINT = 'Kein Symbol auf dem Startbildschirm? Auf Xiaomi-, Redmi- und POCO-Handys (HyperOS) landen neue Apps je nach Einstellung nur in der App-Übersicht – dort nach „PDFMy“ suchen. Fehlt PDFMy ganz: in den Einstellungen unter Apps → Chrome → Berechtigungen erlauben, dass Chrome Verknüpfungen auf dem Startbildschirm anlegt, und noch einmal installieren.';
/* Samsung Galaxy mit One UI (app-v308): Samsung Internet ist dort der vorinstallierte Browser. Er bietet „Installieren“ nicht immer über
   das Ereignis an, das PDFMy hört – der Knopf erklärt dann den Weg über das Menü. One UI legt neue Apps nur auf den Startbildschirm,
   wenn das eingestellt ist; nach der Installation sagt PDFMy, wo man nachsieht. Samsung DeX und Tablets im Desktop-Modus zählen als Android. */
const samsungBrowser = IS_ANDROID && /SamsungBrowser\//.test(navigator.userAgent);
const SAMSUNG_MODEL = /^(SM-[A-Z]\d{3,4}|Galaxy\b)/i;
let samsung = IS_ANDROID && (samsungBrowser || /\bSAMSUNG\b|\bSM-[A-Z]\d{3}/.test(navigator.userAgent));
if (IS_ANDROID && !samsung && !xiaomi) navigator.userAgentData?.getHighEntropyValues?.(['model']).then(v => { if (SAMSUNG_MODEL.test(String(v?.model || '').trim())) { samsung = true; renderInstall(); } }).catch(() => {});
const SAMSUNG_ICON_HINT = 'Kein Symbol auf dem Startbildschirm? Auf Samsung Galaxy (One UI) landen neue Apps je nach Einstellung nur in der App-Übersicht – dort nach „PDFMy“ suchen. Damit sie künftig auch auf dem Startbildschirm erscheinen: Startbildschirm lange gedrückt halten → Einstellungen → „Neue Apps zum Startbildschirm hinzufügen“ einschalten.';
// Opera am PC (in Deutschland rund 6 % der Desktop-Browser) und Amazon Silk auf Fire-Tablets (rund 5 % der Tablets): kein „App installieren“-Ereignis –
// der Knopf erklärt den passenden Weg statt still zu fehlen (StatCounter, Oktober 2026)
const operaDesk = /\bOPR\//.test(navigator.userAgent) && !IS_MOBILE && !IS_IOS && !ANDROID_DESKTOP_MODE;
const silk = /\bSilk\//.test(navigator.userAgent);
function renderInstall() { $('#btnInstall').hidden = justInstalled || runsAsApp() || !!window.Capacitor?.isNativePlatform?.() || !(installEvt || iosSafari || macSafari || firefoxDesk || miBrowser || samsungBrowser || operaDesk || silk); }
// Chrome/Edge/Android melden, dass die App installierbar ist – bei bereits installierter App kommt dieses Ereignis nicht
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderInstall(); });
addEventListener('appinstalled', () => { installEvt = null; justInstalled = true; renderInstall(); toast(I18N.t('PDFMy ist jetzt als App installiert – Sie finden es im Startmenü bzw. auf dem Startbildschirm.') + (xiaomi ? ' ' + I18N.t(XIAOMI_ICON_HINT) : samsung ? ' ' + I18N.t(SAMSUNG_ICON_HINT) : ''), xiaomi || samsung ? 16000 : 7000); });
matchMedia('(display-mode: standalone)').addEventListener?.('change', renderInstall);
$('#btnInstall').onclick = async () => {
  if (installEvt) {
    installEvt.prompt();
    const { outcome } = await installEvt.userChoice.catch(() => ({}));
    if (outcome === 'accepted') { installEvt = null; justInstalled = true; }
    renderInstall(); return;
  }
  if (firefoxDesk) { await firefoxApp(); return; }
  if (miBrowser) { alert(I18N.t('Im Xiaomi-Browser lässt sich PDFMy nicht als App installieren.\n\nSo geht es: pdfmy.de in Google Chrome öffnen (auf Xiaomi-Handys vorinstalliert oder im Play Store), oben rechts auf ⋮ tippen und „App installieren“ wählen.\n\nTipp: Chrome als Standardbrowser festlegen (Einstellungen → Apps → Standard-Apps → Browser), dann öffnen sich Links zu PDFMy gleich dort.')); return; }
  if (operaDesk) { alert(I18N.t('Opera kann PDFMy nicht als eigene App installieren.\n\nSo bekommt PDFMy ein eigenes Fenster und ein Symbol: pdfmy.de in Google Chrome oder Microsoft Edge öffnen und dort oben auf „App herunterladen“ klicken.\n\nIn Opera funktioniert PDFMy genauso – am besten als Lesezeichen oder in der Schnellwahl ablegen.')); return; }
  if (silk) { alert(I18N.t('So kommt PDFMy auf Ihr Fire-Tablet:\n\nIm Silk-Browser das Menü öffnen und „Zum Startbildschirm hinzufügen“ wählen, falls der Eintrag angeboten wird. Sonst PDFMy als Lesezeichen speichern – im Browser funktioniert es genauso.\n\nDokumente scannen: mit „Kamera“ in PDFMy.')); return; }
  if (samsungBrowser) { alert(I18N.t('So kommt PDFMy als App auf Ihr Samsung Galaxy:\n\n1. In Samsung Internet unten rechts auf das Menü ≡ tippen.\n2. „Seite hinzufügen zu“ → „Startbildschirm“ wählen (oder oben in der Adressleiste auf das Symbol „Installieren“ tippen, falls es erscheint).\n3. „Hinzufügen“ bestätigen.\n\nIn Google Chrome geht es auch: oben rechts ⋮ → „App installieren“.')); return; }
  if (macSafari) { alert('So kommt PDFMy als App in Ihr Dock:\n\nIn Safari oben im Menü „Ablage“ → „Zum Dock hinzufügen …“ → „Hinzufügen“.\n\nTipp: Für den Scan-Ordner und „PDF per Doppelklick öffnen“ eignen sich Chrome oder Edge besser.'); return; }
  if (iosSafari) alert('So kommt PDFMy als App auf Ihr iPhone:\n\n1. Unten in Safari auf „Teilen“ tippen (Quadrat mit Pfeil nach oben).\n2. „Zum Home-Bildschirm“ wählen.\n3. Oben rechts auf „Hinzufügen“ tippen.\n\nDanach startet PDFMy wie eine App über das neue Symbol.');
};
renderInstall();
async function firefoxApp() {
  const site = APP.edition === 'web' ? '' : 'https://pdfmy.de/';
  if (IS_LINUX || IS_MAC) {
    const ok = await scanHelperRunning() && state.scanMac;
    if (ok) { alert(IS_LINUX ? 'PDFMy ist auf diesem Rechner schon eingerichtet: „PDFMy“ steht im Anwendungsmenü, und unter „Öffnen mit“ öffnen sich PDFs per Doppelklick darin.\n\nEin eigenes Fenster ohne Browserleiste kann Firefox nicht anlegen. Dafür pdfmy.de in Chromium, Google Chrome oder Microsoft Edge öffnen und dort „App herunterladen“ wählen.' : 'PDFMy ist auf diesem Mac schon eingerichtet: „PDFMy“ steht bei den Programmen und unter „Öffnen mit“.\n\nEin eigenes Fenster ohne Browserleiste kann Firefox nicht anlegen. Dafür pdfmy.de in Safari („Ablage → Zum Dock hinzufügen“), Chrome oder Edge öffnen.'); return; }
    if (confirm(IS_LINUX ? 'Firefox kann PDFMy nicht als App installieren. Das kleine Programm „pdfmy Scan für Linux“ legt „PDFMy“ ins Anwendungsmenü, öffnet PDFs per Doppelklick darin und verbindet Ihren Scanner – die Dateien bleiben auf Ihrem Rechner.\n\nZur Anleitung (zwei Schritte)?' : 'Firefox kann PDFMy nicht als App installieren. Das kleine Programm „pdfmy Scan für Mac“ meldet PDFMy als Programm an, öffnet PDFs per Doppelklick darin und verbindet Ihren Scanner – die Dateien bleiben auf Ihrem Mac.\n\nZur Anleitung?')) location.href = site + 'scanner.html#' + (IS_LINUX ? 'linux' : 'mac');
    return;
  }
  alert('Firefox kann PDFMy nicht als App installieren.\n\nSo bekommt PDFMy ein eigenes Fenster und ein Symbol im Startmenü: pdfmy.de in Microsoft Edge oder Google Chrome öffnen und dort oben auf „App herunterladen“ klicken.\n\nPDFs per Doppelklick in PDFMy öffnen geht zusätzlich mit „pdfmy Scan“ (Menü → „Als Standard für PDFs festlegen …“).');
}


/* ---------- Handy: untere Aktionsleiste spiegelt Teilen / Ablegen / Speichern der Kopfzeile ---------- */
$('#mbShare').onclick = () => $('#btnShareTop').click();
$('#mbFile').onclick = () => $('#btnFile').click();
$('#mbSave').onclick = () => $('#btnSave').click();
const syncMobBar = () => {
  $('#mbSave').disabled = $('#btnSave').disabled; $('#mbFile').hidden = $('#btnFile').hidden; $('#mbShare').disabled = $('#btnShareTop').disabled;
  // Mit Ablageordner ist „Ablegen“ die Hauptaktion
  $('#mbFile').classList.toggle('primary', !$('#btnFile').hidden); $('#mbSave').classList.toggle('primary', $('#btnFile').hidden);
};
new MutationObserver(syncMobBar).observe($('header'), { subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
syncMobBar();


/* ---------- Einrichtung beim ersten Start: Name, Ablageordner, Scanner, PDF-Standard ---------- */
async function renderSetup() {
  try { await renderSetupInner(); }
  // Sichtbare Schritte fortlaufend nummerieren – am Handy/Safari fehlen Ablage oder Scanner, sonst stünde dort 1, 3, 4 (app-v395)
  finally { let n = 0; for (const s of document.querySelectorAll('#setupDlg .setstep')) { const num = s.querySelector('.setnum'); if (num && !s.hidden) num.textContent = String(++n); } }
}
async function renderSetupInner() {
  $('#setAuthor').value = S.author || '';
  $('#stName').classList.toggle('ok', !!S.author);
  const saved = state.outDir || await idb.get('outDir').catch(() => null);
  $('#stOut').hidden = !window.showDirectoryPicker;   // Handy/Safari: keine Ordner-Freigabe
  $('#stOut').classList.toggle('ok', !!saved);
  $('#setOutInfo').textContent = saved ? `Ablage: ${saved.name} – jeder Brief wird dort mit erkanntem Namen abgelegt.` : 'Dorthin legt „Ablegen“ jeden Brief mit erkanntem Namen – z. B. ein mit SharePoint/OneDrive synchronisierter Ordner.';
  $('#setOut').textContent = saved ? 'Anderen Ordner wählen …' : 'Ordner wählen …';
  $('#setAutoRow').hidden = !saved; $('#setAuto').checked = !!S.autopilot;
  const helper = !IS_HANDHELD && await scanHelperRunning();
  // Schritt „Scanner“ heißt #stScanner – #stScan ist der Knopf „Wie gescannt“ im Geraderücken-Dialog (bis app-v388 doppelt vergeben:
  // am Handy wurde dann dieser Knopf ausgeblendet statt der Windows-/Mac-Downloads; Meldung 13.12.2026)
  $('#stScanner').hidden = IS_HANDHELD;   // auch Tablets im Desktop-Modus (z. B. Redmi Pad): kein pdfmy Scan
  $('#stScanner').classList.toggle('ok', helper || (IS_MAC && !!state.inDir));
  $('#setScanInfo').textContent = helper ? `pdfmy Scan ${state.scanVersion} läuft – Scanner im Netzwerk und am PC werden gefunden.` : 'Für Scanner und Multifunktionsgeräte am PC braucht PDFMy das kleine Programm „pdfmy Scan“ (einmal öffnen, es richtet sich selbst ein).';
  // Beide Systeme anbieten: das erkannte als Hauptknopf, das andere daneben
  $('#setScan').hidden = $('#setScanAlt').hidden = helper;
  $('#setScan').textContent = IS_MAC ? 'pdfmy Scan für Mac laden' : IS_LINUX ? 'pdfmy Scan für Linux laden' : 'pdfmy Scan für Windows laden';
  $('#setScanAlt').textContent = IS_MAC || IS_LINUX ? 'Für Windows' : 'Für Mac';
  if (IS_MAC && !helper) { $('#setScanInfo').textContent = state.inDir ? `Scan-Ordner „${state.inDir.name}“ ist verbunden – neue Scans erscheinen automatisch.` : 'Für Scanner am Mac: das kleine Programm „pdfmy Scan für Mac“ (Netzwerkscanner ohne Treiber, auch Dell und Samsung). Alternativ mit „Digitale Bilder“ in einen Ordner scannen.'; $('#setScan').hidden = $('#setScanAlt').hidden = false; }
  if (IS_CHROMEOS) {   // Chromebook: Scannen mit der App „Scannen“ von Chrome OS in einen Ordner, den PDFMy überwacht – kein Zusatzprogramm
    $('#setScanInfo').textContent = state.inDir ? I18N.t(`Scan-Ordner „${state.inDir.name}“ ist verbunden – neue Scans erscheinen automatisch.`) : I18N.t('Chromebook: mit der eingebauten App „Scannen“ in einen Ordner scannen und diesen hier verbinden – kein Zusatzprogramm nötig.');
    $('#setScan').hidden = false; $('#setScan').textContent = I18N.t('Scan-Ordner verbinden …'); $('#setScanAlt').hidden = true;
    $('#stScanner').classList.toggle('ok', !!state.inDir);
  }
  if (IS_LINUX && !helper) $('#setScanInfo').textContent = 'Für Scanner unter Linux: das kleine Programm „pdfmy Scan für Linux“ – Netzwerkscanner ohne Treiber (z. B. Epson, Dell, Samsung), USB-Scanner über SANE. Einrichtung im Terminal, ohne sudo.';
  // Schritt 4: am PC PDF-Standard (über pdfmy Scan), am Handy die App installieren
  if (IS_HANDHELD) {
    $('#setPdfT').textContent = 'PDFMy als App'; $('#setPdfInfo').textContent = 'Eigenes Symbol auf dem Startbildschirm, startet ohne Browserleiste.';
    $('#stPdf').classList.toggle('ok', runsAsApp()); $('#setPdf').textContent = 'App installieren'; $('#setPdf').hidden = runsAsApp() || (!installEvt && !iosSafari);
  } else {
    $('#stPdf').classList.toggle('ok', !!state.pdfDefault);
    $('#setPdfInfo').textContent = state.pdfDefault ? 'PDFMy ist Ihr Standard für PDF-Dateien.' : state.pdfBrowserApp ? 'Bei PDF ist die Browser-App eingestellt – PDF-Dateien zeigen dann kein PDFMy-Logo. Bitte „PDFMy (pdfmy Scan)“ wählen; geöffnet wird weiter im App-Fenster.' : IS_MAC ? 'Doppelklick auf eine PDF im Finder öffnet sie in PDFMy (mit pdfmy Scan für Mac – auch für Safari).' : IS_LINUX ? 'Doppelklick auf eine PDF im Dateimanager öffnet sie in PDFMy (mit pdfmy Scan für Linux).' : 'Doppelklick auf eine PDF im Explorer öffnet sie in PDFMy (benötigt pdfmy Scan).';
    $('#setPdf').hidden = !!state.pdfDefault;
  }
}
async function openSetup() { closeMenu(); await renderSetup(); if (!$('#setupDlg').open) $('#setupDlg').showModal(); }
$('#btnSetup').onclick = openSetup;
$('#setAuthor').oninput = e => { S.author = e.target.value.trim(); saveSettings(); $('#author').value = S.author; $('#stName').classList.toggle('ok', !!S.author); };
$('#setOut').onclick = async () => { await chooseOutDir(); renderSetup(); };
const scanDl = kind => {
  if (kind === 'linux') { const f = linuxPkgFile(); location.href = countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/' + f); $('#setScanInfo').textContent = `Download gestartet – die Datei „${f}“ doppelklicken und „Installieren“ wählen. Öffnet sich keine Installation (z. B. unter Ubuntu), im Terminal eingeben: ${linuxPkgCmd()}. Dieses Fenster erkennt es automatisch.`; return; }
  if (kind === 'mac' || kind === true) { location.href = countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/pdfmy-Scan-Mac.zip'); $('#setScanInfo').textContent = 'Download gestartet – die ZIP-Datei öffnen und „pdfmy-Scan-Mac.command“ doppelklicken. Dieses Fenster erkennt es automatisch.'; return; }
  location.href = countDownload('https://pdfmy.de/download/pdfmy-Scan.exe'); $('#setScanInfo').textContent = 'Download gestartet – die Datei „pdfmy-Scan.exe“ unten im Browser öffnen. Dieses Fenster erkennt es automatisch.';
};
$('#setScan').onclick = async () => {
  if (IS_CHROMEOS) { try { await useInbox(await showDirectoryPicker({ id: 'mpdf-in', mode: 'read' }), false); renderSetup(); } catch (e) { if (e.name !== 'AbortError') status(e.message); } return; }
  scanDl(IS_MAC ? 'mac' : IS_LINUX ? 'linux' : 'win');
};
$('#setScanAlt').onclick = () => scanDl(IS_MAC || IS_LINUX ? 'win' : 'mac');
$('#setPdf').onclick = () => { if (IS_HANDHELD) $('#btnInstall').click(); else $('#btnDefaultPdf').click(); setTimeout(renderSetup, 1500); };
$('#setDone').onclick = $('#setLater').onclick = () => { LS.set('setupSeen', 1); $('#setupDlg').close(); };
$('#setupDlg').addEventListener('close', () => { LS.set('setupSeen', 1); renderSetupHint(); });
// Während der Dialog offen ist: pdfmy Scan nach dem Download automatisch erkennen
setInterval(() => { if ($('#setupDlg').open && !$('#stScanner').classList.contains('ok')) renderSetup(); }, 4000);
// Erster Start: früher öffnete sich hier das Einrichtungsfenster von selbst. Wer nur schnell PDFs zusammenfügen oder unterschreiben
// wollte, musste es erst wegklicken, und es verdeckte die Werkzeuge (Prüfung 06.11.2026 – PDF24, iLovePDF, Smallpdf zeigen sofort die
// Werkzeuge). Jetzt nur ein Hinweis auf der Startseite; die Einrichtung öffnet sich erst auf Klick.
function renderSetupHint() {
  const box = $('#setupHint'); if (!box) return;
  if (!LS.get('setupSeen', 0) && (S.author || LS.get('journal', []).length)) LS.set('setupSeen', 1);   // bestehende Nutzer nicht stören
  box.hidden = !!LS.get('setupSeen', 0);
}
$('#setupHintGo').onclick = () => openSetup();
$('#setupHintX').onclick = () => { LS.set('setupSeen', 1); renderSetupHint(); $('.drop')?.focus(); };
renderSetupHint();


/* ---------- Aktionszeile „Was will dieser Brief von mir?“ über der Seite ---------- */
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
window.renderTodo = () => {
  const t = state.pages.length && !ocrRunningNow() ? Letter.todoFor(state.meta, todayStr()) : null;
  $('#todo').hidden = !t; if (!t) return;
  const ap = autopilot();
  $('#todo').className = 'todo ' + (ap?.armed ? 'auto' : t.tone);
  $('#todoText').textContent = t.text;
  if (ap) { const sm = document.createElement('small'); sm.textContent = ap.text; $('#todoText').append(sm); }
  for (const b of $('#todo').querySelectorAll('[data-act]')) b.hidden = b.dataset.act === 'stop' ? !ap?.armed : b.dataset.act === 'reply' ? !state.meta.sender : !t.actions.includes(b.dataset.act);
  $('#todo [data-act=file]').lastChild.textContent = $('#btnFile').hidden ? 'Speichern' : 'Ablegen';
};
const ocrRunningNow = () => typeof ocrRunning !== 'undefined' && ocrRunning && !state.meta.sender;
$('#todo').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'pay') { const g = $('#giro'); g.scrollIntoView({ behavior: 'smooth', block: 'center' }); g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); toast('GiroCode mit der Banking-App scannen – Empfänger, IBAN, Betrag und Verwendungszweck sind ausgefüllt.', 6000); }
  else if (a === 'cal') $('#btnIcs').click();
  else if (a === 'fwd') openForward({ ...state.meta, file: filename(), assignee: '' });
  else if (a === 'file') { stopAutopilot(); ($('#btnFile').hidden ? $('#btnSave') : $('#btnFile')).click(); }
  else if (a === 'reply') openReply();
  else if (a === 'stop') { stopAutopilot(true); status('Autopilot gestoppt – dieser Brief bleibt offen.'); window.renderTodo(); }
});

/* ---------- Autopilot-Ablage: Briefe vom Scanner ohne Klick ablegen, wenn alles sicher erkannt ist ---------- */
let apTimer = null, apLeft = 0;
const ocrComplete = () => !ocrRunning && state.pages.every(p => p.ocr || p.native || p.failed || p.blank);
function stopAutopilot(user) { clearInterval(apTimer); apTimer = null; if (state.autoArmed) state.autoArmed = user ? 'stopped' : null; }
// Liefert den Hinweis für die Aktionszeile (oder null) und startet bei sicherer Erkennung den Countdown
function autopilot() {
  if (!S.autopilot || !state.fromScanner || !state.scanDone || !state.pages.length || !ocrComplete()) return null;
  if (!state.outDir || !window.showDirectoryPicker) return { text: 'Autopilot: zuerst unter „Mehr → Einrichtung“ einen Ablageordner wählen.' };
  if (state.autoArmed === 'stopped') return { text: 'Autopilot gestoppt – zum Ablegen auf „Ablegen“ klicken.' };
  const k = normSender(state.meta.sender), known = k.length > 2 && (!!rules[k] || jLocal().some(e => normSender(e.sender) === k));
  const pages = docPages(), letters = Math.max(1, Letter.splitPoints(pages.map(pageText), S.ownName).length);
  const chk = Letter.autopilotCheck(state.meta, { known, duplicate: !!findDuplicate(state.meta), letters });
  if (!chk.ok) { stopAutopilot(); return { text: 'Autopilot wartet: ' + chk.reason + '.' }; }
  if (!apTimer) {
    const token = state.autoArmed = Symbol('ap'); apLeft = 6;
    apTimer = setInterval(() => {
      if (state.autoArmed !== token) return stopAutopilot();
      if (--apLeft > 0) return window.renderTodo();
      stopAutopilot(); state.autoArmed = null; fileAndNext();
    }, 1000);
  }
  return { armed: true, text: `Autopilot: wird in ${apLeft} s automatisch abgelegt …` };
}
// Eingriff des Nutzers in die Briefdaten stoppt den Countdown
document.addEventListener('input', e => { if (apTimer && e.target.closest('#side')) { stopAutopilot(true); window.renderTodo(); } }, true);


$('#setAuto').onchange = e => { S.autopilot = e.target.checked; saveSettings(); $('#s-autopilot').checked = S.autopilot; };


/* ---------- Trennblatt drucken: QR-Code „PDFMY:TRENNBLATT“ – zwischen die Briefe legen, ganzen Stapel scannen ---------- */
$('#btnSeparator').onclick = async () => {
  closeMenu();
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true });
  const page = doc.addPage([595.28, 841.89]);
  await loadQrcode(); qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'H'); q.addData(QR.SEPARATOR, 'Byte'); q.make();
  const n = q.getModuleCount(), size = 260, cell = size / n, x0 = (595.28 - size) / 2, y0 = 420;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) page.drawRectangle({ x: x0 + c * cell, y: y0 + size - (r + 1) * cell, width: cell + 0.2, height: cell + 0.2, color: rgb(0, 0, 0) });
  const center = (t, y, sz) => page.drawText(t, { x: (595.28 - font.widthOfTextAtSize(t, sz)) / 2, y, size: sz, font, color: rgb(0.15, 0.15, 0.15) });
  center('PDFMy – Trennblatt', 740, 30);
  center('Zwischen zwei Briefe legen und den ganzen Stapel auf einmal scannen.', 370, 12.5);
  center('PDFMy erkennt dieses Blatt, trennt die Briefe und lässt es weg.', 350, 12.5);
  center('Mehrfach verwendbar · nicht knicken · Vorderseite nach oben bzw. wie die Briefe einlegen', 120, 9.5);
  download(await doc.save(), 'PDFMy_Trennblatt.pdf', 'application/pdf');
  status('Trennblatt erstellt – ausdrucken (gern mehrere), zwischen die Briefe legen und den Stapel scannen. „Stapel trennen“ legt dann jeden Brief einzeln ab.');
};


/* ---------- Patchcode-Trennblatt (Kodak-Patchcode T): vier senkrechte Balken breit-schmal-schmal-schmal, schmal 0,08″, breit 0,2″,
   Abstand 0,2″. PDFMy erkennt alle Patchcode-Typen (js/patchcode.js) – auch die Blätter, die im Büro schon für den Dokumentenscanner liegen. */
$('#btnPatch').onclick = async () => {
  closeMenu();
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true });
  const page = doc.addPage([595.28, 841.89]), N = 0.08 * 72, Wd = 0.2 * 72, G = 0.2 * 72;
  const widths = [Wd, N, N, N], total = widths.reduce((a, b) => a + b, 0) + 3 * G;
  let x = (595.28 - total) / 2;
  for (const w of widths) { page.drawRectangle({ x, y: 120, width: w, height: 600, color: rgb(0, 0, 0) }); x += w + G; }
  const center = (t, y, sz) => page.drawText(t, { x: (595.28 - font.widthOfTextAtSize(t, sz)) / 2, y, size: sz, font, color: rgb(0.15, 0.15, 0.15) });
  center('PDFMy – Trennblatt (Patchcode T)', 770, 24);
  center('Zwischen zwei Briefe legen und den ganzen Stapel auf einmal scannen.', 80, 11.5);
  center('PDFMy erkennt dieses Blatt, trennt die Briefe und lässt es weg – viele Dokumentenscanner auch.', 62, 11.5);
  center('In Originalgröße drucken (100 %, nicht „an Seite anpassen“) · nicht knicken · mehrfach verwendbar', 36, 8.5);
  download(await doc.save(), 'PDFMy_Patchcode_Trennblatt.pdf', 'application/pdf');
  status('Patchcode-Trennblatt erstellt – in Originalgröße drucken, zwischen die Briefe legen und den Stapel scannen. Vorhandene Patchcode-Blätter (Typ 1, 2, 3, 4, 6, T) erkennt PDFMy ebenfalls.');
};

/* ---------- Digitale Signatur mit eigenem Zertifikat (.p12/.pfx) – lokal, ohne Server ---------- */
let signCert = null;   // { name, bytes } – die Zertifikatsdatei ist selbst passwortgeschützt; das Passwort wird nie gespeichert
window.signCertName = () => signCert?.name || '';
idb.get('signCert').then(c => { if (c?.bytes || c?.thumb) { signCert = c; renderSignInfo(); } }).catch(() => {});
function renderSignInfo() {
  $('#x-sign-info').textContent = signCert ? (signCert.type === 'win' ? `${signCert.name}${signCert.qualified ? ' (qualifiziert)' : ''} · Windows · gültig bis ${I18N.fmtDate(new Date(signCert.notAfter))}`
    : state.signer ? `${state.signer.name} · gültig bis ${I18N.fmtDate(state.signer.notAfter)}` : signCert.name) : '';
  $('#x-sign-cert').textContent = signCert && signCert.type !== 'win' ? 'Andere Datei …' : 'Zertifikat wählen …';
  // Windows-Zertifikate nur mit pdfmy Scan ab 1.6.0 (am PC)
  $('#x-sign-win').hidden = IS_MOBILE || state.scanMac || !state.scanVersion || verLess(state.scanVersion, '1.6.0');
  $('#x-sign-ts-l').hidden = !state.scanTsa;   // Zeitstempel nur über pdfmy Scan (ab 1.9.0 / 1.1.9)
  $('#x-sign-ts').checked = !!state.scanTsa && LS.get('signTs', true);
}
$('#x-sign-ts').addEventListener('change', e => LS.set('signTs', e.target.checked));
$('#x-sign-vis').checked = LS.get('signVis', true);
$('#x-sign-vis').addEventListener('change', e => LS.set('signVis', e.target.checked));
/* Sichtbarer Signaturstempel (js/pdfsign.js o.look): „Digital signiert“, Name, Zeitpunkt, Grund – als Pfade aus DejaVu (keine Schrift
   im Dokument nötig, PDF/A-tauglich). Platz: unter der eigenen gezeichneten Unterschrift, sonst frei auf der letzten Seite (ohne Text darunter). */
const SIGLOOK_W = 196, SIGLOOK_H = 54;
function glyphPath(font, text, size, x, y) {
  const run = font.layout(text), s = size / font.unitsPerEm, f = v => +v.toFixed(2);
  let ops = '', px = x;
  run.glyphs.forEach((g, i) => {
    const pos = run.positions[i], ox = px + pos.xOffset * s, oy = y + pos.yOffset * s, X = v => f(ox + v * s), Y = v => f(oy + v * s);
    let cx = 0, cy = 0;
    for (const { command: c, args: a } of g.path.commands) {
      if (c === 'moveTo' || c === 'lineTo') { ops += `${X(a[0])} ${Y(a[1])} ${c === 'moveTo' ? 'm' : 'l'}\n`; cx = a[0]; cy = a[1]; }
      else if (c === 'quadraticCurveTo') {   // quadratisch → kubisch
        const [qx, qy, ex, ey] = a;
        ops += `${X(cx + 2 / 3 * (qx - cx))} ${Y(cy + 2 / 3 * (qy - cy))} ${X(ex + 2 / 3 * (qx - ex))} ${Y(ey + 2 / 3 * (qy - ey))} ${X(ex)} ${Y(ey)} c\n`; cx = ex; cy = ey;
      } else if (c === 'bezierCurveTo') { ops += `${X(a[0])} ${Y(a[1])} ${X(a[2])} ${Y(a[3])} ${X(a[4])} ${Y(a[5])} c\n`; cx = a[4]; cy = a[5]; }
      else if (c === 'closePath') ops += 'h\n';
    }
    px += pos.xAdvance * s;
  });
  return { ops, width: px - x };
}
/* Freie Stelle aus der tatsächlich zu signierenden PDF bestimmen (Fehlersuche 19.11.2026): Seitenauswahl, Bögen und kleine Formate
   ändern Seitenzahl und Geometrie gegenüber der Arbeitsansicht. Liefert { n, W, H, words: [{x,y,w,h} Anteile, oben links] } der Seite. */
async function sigPageFacts(bytes, index) {
  const doc = await openPdf(bytes.slice()), n = doc.numPages, i = index >= 0 && index < n ? index : n - 1;
  const pg = await doc.getPage(i + 1), [x0, y0, x1, y1] = pg.view, W = x1 - x0, H = y1 - y0;
  const words = (await pg.getTextContent()).items.filter(t => t.str?.trim()).map(t => {
    const h = Math.abs(t.transform[3]) || t.height || 10;
    return { t: t.str, x: (t.transform[4] - x0) / W, y: (y1 - t.transform[5] - h) / H, w: (t.width || h) / W, h: h * 1.25 / H };
  });
  doc.destroy?.();
  return { n, i, W, H, words, rotiert: pg.rotate % 360 !== 0 };
}
/* Mehrere freie Signaturfelder (Vertrag mit Auftraggeber und Auftragnehmer): das Feld wählen, an dem der Name der signierenden
   Person steht – im Feldnamen oder im Text daneben (app-v323). Unklar → undefined, dann das erste freie Feld. */
async function sigFieldFor(bytes, name) {
  try {
    const fs = await PdfSign.freeSigFields(bytes.slice()); if (fs.length < 2) return undefined;
    const words = {}; for (const p of new Set(fs.map(f => f.page))) words[p] = (await sigPageFacts(bytes, p)).words;
    return PdfSign.pickSigField(fs, name, words) ?? undefined;
  } catch (e) { console.warn('Signaturfeld wählen', e); return undefined; }
}
async function sigLook({ name, reason, when = new Date(), bytes = null }) {
  const fk = await loadFontkit(), [r, b] = await Promise.all([asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf')]);
  const R = fk.create(new Uint8Array(r)), B = fk.create(new Uint8Array(b));
  const head = I18N.t('Digital signiert von'), date = I18N.t('am') + ' ' + I18N.fmtDateTime(when), why = reason ? I18N.t('Grund:') + ' ' + reason : '';
  const alt = [head, name, date, why].filter(Boolean).join(' ');
  // Platz: unter der gezeichneten Unterschrift (Seite mit „sign“), sonst letzte Seite von unten nach oben, rechts vor links
  const pages = state.pages;
  let si = pages.findIndex(p => p.annots.some(a => a.type === 'sign' && a.kind === 'sign'));
  // Seiten und Text der fertigen PDF; die gezeichnete Unterschrift nur nutzen, wenn die Seiten 1:1 der Arbeitsansicht entsprechen
  const facts = bytes ? await sigPageFacts(bytes, si).catch(() => null) : null;
  if (facts && facts.n !== pages.length) si = -1;
  const pi = facts ? (si >= 0 ? si : facts.n - 1) : si >= 0 ? si : pages.length - 1, p = pages[pi];
  const W = facts?.W || 595.28, H = facts?.H || 595.28 * (p?.h || 842) / (p?.w || 595), fw = SIGLOOK_W / W, fh = SIGLOOK_H / H;
  const words = facts ? facts.words : ((p ? await pageWords(p).catch(() => null) : null) || []);
  const marks = si >= 0 ? (pages[si].annots || []).filter(a => a.w > 0 && a.h > 0) : [];
  const free = (x, y) => x >= 0.01 && y >= 0.01 && x + fw <= 0.99 && y + fh <= 0.99 && ![...words, ...marks].some(o => x < o.x + o.w && x + fw > o.x && y < o.y + o.h && y + fh > o.y);
  const at = [];
  if (si >= 0) { const a = pages[si].annots.find(o => o.type === 'sign' && o.kind === 'sign'); at.push(...[{ x: a.x, y: a.y + a.h + 0.004 }, { x: a.x + a.w + 0.01, y: a.y }, { x: a.x, y: a.y - fh - 0.004 }].filter(c => free(c.x, c.y))); }
  for (let y = 0.94 - fh; y > 0.08; y -= 0.02) for (const x of [0.92 - fw, 0.08, 0.5 - fw / 2]) if (free(x, y)) at.push({ x, y });
  const draw = (w, h) => {
    const pad = 6, ic = 15, tx = pad + ic + 6, avail = w - tx - pad;
    const line = (font, t, size, y) => { let sz = size, g = glyphPath(font, t, sz, tx, y); if (g.width > avail) { sz = size * avail / g.width; g = glyphPath(font, t, sz, tx, y); } return g.ops; };
    // neutrales Siegel (Kreis mit Ring), kein Haken: der Stempel ist nur ein Bild – ob die Signatur gültig ist, zeigt allein die Prüfung
    const ring = (r, op) => `${pad + ic / 2 - r} ${h / 2} m ${pad + ic / 2 - r} ${h / 2 + r * 0.552} ${pad + ic / 2 - r * 0.552} ${h / 2 + r} ${pad + ic / 2} ${h / 2 + r} c ${pad + ic / 2 + r * 0.552} ${h / 2 + r} ${pad + ic / 2 + r} ${h / 2 + r * 0.552} ${pad + ic / 2 + r} ${h / 2} c ${pad + ic / 2 + r} ${h / 2 - r * 0.552} ${pad + ic / 2 + r * 0.552} ${h / 2 - r} ${pad + ic / 2} ${h / 2 - r} c ${pad + ic / 2 - r * 0.552} ${h / 2 - r} ${pad + ic / 2 - r} ${h / 2 - r * 0.552} ${pad + ic / 2 - r} ${h / 2} c ${op}\n`;
    const icon = `q 0.13 0.45 0.25 rg ${ring(ic / 2, 'f')} 1 1 1 RG 1.1 w ${ring(ic * 0.3, 'S')} Q\n`;
    const rows = [[B, head, 7.5, '0.13 0.45 0.25'], [B, name, 10, '0.1 0.12 0.15'], [R, date, 7.5, '0.25 0.28 0.32'], ...(why ? [[R, why, 7, '0.25 0.28 0.32']] : [])];
    const lh = (h - 2 * pad) / rows.length;
    let body = '';
    rows.forEach(([font, t, size, col], k) => { body += `${col} rg\n` + line(font, t, Math.min(size, lh * 0.9), h - pad - lh * (k + 1) + lh * 0.25) + 'f\n'; });
    return `q 0.94 0.98 0.95 rg 0.13 0.55 0.29 RG 0.8 w 0.4 0.4 ${w - 0.8} ${h - 0.8} re B Q\n` + icon + `q\n${body}Q\n`;
  };
  // Selbst gewählter Platz (app-v381) hat Vorrang – nur wenn die fertige PDF Seite für Seite der Arbeitsansicht entspricht
  const slotI = sigSlot ? pages.indexOf(sigSlot.pg) : -1;
  if (slotI >= 0) {
    const sf = bytes ? await sigPageFacts(bytes, slotI).catch(() => null) : null;
    if (!bytes || (sf && sf.n === pages.length)) { const s = sigSlot; sigSlot = null; return { pageIndex: slotI, at: [{ x: s.x, y: s.y }, ...(slotI === pi ? at : [])], w: SIGLOOK_W, h: SIGLOOK_H, draw, alt }; }
    toast('Der gewählte Platz für den Stempel passt nicht zur gespeicherten Fassung (Seiten ausgewählt oder umgestellt) – PDFMy wählt selbst einen freien Platz.', 7000);
  }
  return { pageIndex: pi, at, w: SIGLOOK_W, h: SIGLOOK_H, draw, alt };
}
/* Platz für den Signaturstempel selbst wählen (app-v381, Lücke aus docs/Wettbewerb-2026-11.md): Menü „Unterschreiben“ →
   „Platz für den Stempel der digitalen Signatur …“, dann ein Klick auf die Seite. Gestrichelter Rahmen in Stempelgröße, ✕ entfernt ihn.
   Gilt für die nächste digitale Signatur (sichtbarer Stempel); ohne Wahl bleibt die automatische Platzsuche. */
let sigSlot = null, sigSlotArm = false;
const slotSize = p => { const W = p?.w || 595.28, H = p?.h || 841.89; return { fw: SIGLOOK_W / W, fh: SIGLOOK_H / H }; };
window.sigSlotClick = (p, s) => {
  if (!sigSlotArm) return false;
  sigSlotArm = false;
  const { fw, fh } = slotSize(p);
  sigSlot = { pg: p, x: clamp(s.x - fw / 2, 0.01, 0.99 - fw), y: clamp(s.y - fh / 2, 0.01, 0.99 - fh) };
  renderAnns();
  status('Platz für den Stempel gewählt – beim nächsten „Digital signieren“ (mit sichtbarem Stempel) steht er dort. ✕ entfernt den Platz.');
  return true;
};
window.renderSigSlot = (ov, p) => {
  if (!sigSlot || sigSlot.pg !== p) return;
  const { fw, fh } = slotSize(p), el = document.createElement('div');
  el.className = 'sigslot'; Object.assign(el.style, { left: sigSlot.x * 100 + '%', top: sigSlot.y * 100 + '%', width: fw * 100 + '%', height: fh * 100 + '%' });
  el.innerHTML = `<span>${esc(I18N.t('Platz für den Stempel der digitalen Signatur'))}</span><button type="button" aria-label="${esc(I18N.t('Platz entfernen'))}" title="${esc(I18N.t('Platz entfernen'))}">✕</button>`;
  el.querySelector('button').addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); sigSlot = null; renderAnns(); status('Platz entfernt – PDFMy wählt selbst einen freien Platz.'); });
  ov.append(el);
};
$('#smSlot').onclick = () => {
  if (!state.pages.length) return status('Zuerst ein Dokument öffnen.');
  closeSignMenu(); sigSlotArm = true;
  status('Auf die Stelle klicken, an der der Stempel „Digital signiert von …“ stehen soll.');
};
// Zeitstempel (RFC 3161) über pdfmy Scan – Zeitstempeldienste erlauben keine direkten Anfragen aus dem Browser (kein CORS).
// Übertragen wird nur der Hashwert der Signatur (32 Byte in der Anfrage), nicht das Dokument. Bei Ausfall nächster Dienst.
const tsaFetch = () => !$('#x-sign-ts').checked || !state.scanTsa ? undefined : tsaCall;
const tsaCall = async req => {
  let s = ''; for (const b of req) s += String.fromCharCode(b);
  let last = null;
  for (const url of PdfSign.TSA) {
    try {
      const r = await scanApi('/tsa', { method: 'POST', body: JSON.stringify({ url, data: btoa(s) }) }, 30000), d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Zeitstempel nicht möglich');
      return Uint8Array.from(atob(d.data), c => c.charCodeAt(0));
    } catch (e) { last = e; }
  }
  throw new Error('Kein Zeitstempeldienst erreichbar' + (last ? ' (' + last.message + ')' : '') + ' – ohne Zeitstempel erneut speichern oder später versuchen.');
};
const tsNote = o => {
  // in ein vorhandenes leeres Signaturfeld signiert (app-v322) – eigene Meldung, danach die zum Zeitstempel
  if (o.inField) toast(typeof o.inField === 'string' ? `In das vorgesehene Signaturfeld „${o.inField}“ signiert.` : 'In das vorgesehene Signaturfeld signiert.', 5000);
  if (o.tsTime) setTimeout(() => toast(`Signiert mit Zeitstempel vom ${I18N.fmtDate(o.tsTime)}, ${o.tsTime.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} Uhr${o.ltv ? ' – mit Langzeitprüfdaten (LTV): bleibt auch nach Ablauf des Zertifikats prüfbar' : ''}.`, o.ltv ? 7000 : 5000), o.inField ? 5200 : 0); };
/* Langzeitprüfdaten (PAdES B-LTA, app-v311): gekoppelt an „mit Zeitstempel“, ab pdfmy Scan 1.23.0 / 1.13.0. pdfmy Scan holt die
   Sperrauskunft bei der Stelle, die das Zertifikat ausgestellt hat (Browser dürfen das nicht direkt); dann /DSS und ein
   Dokumentzeitstempel darüber. Klappt etwas nicht, bleibt die gültige Fassung mit Zeitstempel – nichts geht verloren. */
const revCall = async q => {
  const body = { kind: q.kind, url: q.url };
  if (q.data) { let s = ''; for (const b of q.data) s += String.fromCharCode(b); body.data = btoa(s); }
  const r = await scanApi('/revocation', { method: 'POST', body: JSON.stringify(body) }, 30000), d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Sperrauskunft nicht möglich');
  return Uint8Array.from(atob(d.data), c => c.charCodeAt(0));
};
async function withLtv(out, so) {
  if (!so.tsa || !state.scanRev || so.docTs) return out;
  try {
    status('Langzeitprüfdaten werden eingebettet …');
    const l = await PdfSign.addLtv(out, revCall), t = await PdfSign.docTimestamp(l.bytes, so.tsa);
    so.ltv = true; return t.bytes;
  } catch (e) { console.warn('Langzeitprüfdaten', e); toast('Langzeitprüfdaten konnten nicht eingebettet werden – die Signatur ist mit Zeitstempel gültig.', 6000); return out; }
}
$('#x-sign-win').onclick = async () => {
  let certs = [];
  try { certs = (await (await scanApi('/certs', {}, 15000)).json()).certs || []; } catch (e) { return toast('pdfmy Scan antwortet nicht – bitte starten.', 5000); }
  if (!certs.length) return toast('In Windows ist kein Zertifikat mit privatem Schlüssel für Signaturen vorhanden (Signaturkarte eingesteckt?).', 7000);
  $('#certList').innerHTML = certs.map((c, i) => `<label class="certopt"><input type="radio" name="cert" value="${i}" ${signCert?.thumb === c.thumb || (!signCert && !i) ? 'checked' : ''}><span><b>${esc(c.name)}</b>${c.qualified ? '<span class="qbadge">qualifiziert</span>' : ''}<small>ausgestellt von ${esc(c.issuer)} · gültig bis ${new Date(c.notAfter).toLocaleDateString('de-DE')}</small></span></label>`).join('');
  $('#certOk').onclick = () => {
    const c = certs[+document.querySelector('#certList input:checked')?.value || 0];
    signCert = { type: 'win', thumb: c.thumb, name: c.name, notAfter: c.notAfter, qualified: c.qualified }; state.signer = null;
    idb.set('signCert', signCert);   // nur Fingerabdruck und Name – der Schlüssel bleibt in Windows bzw. auf der Karte
    $('#certDlg').close(); $('#x-sign').checked = true; renderSignInfo(); updateExportUi();
  };
  $('#certCancel').onclick = () => $('#certDlg').close();
  $('#certDlg').showModal();
};
$('#expDlg').addEventListener('toggle', renderSignInfo);
scanHelperRunning().then(renderSignInfo);
$('#x-sign-cert').onclick = () => $('#x-sign-file').click();
$('#x-sign-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  signCert = { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }; state.signer = null;
  idb.set('signCert', signCert);   // nur die (verschlüsselte) Zertifikatsdatei – nicht das Passwort
  $('#x-sign').checked = true; renderSignInfo(); updateExportUi();
  if (reqSealPending && Date.now() - reqSealPending < 600000) { reqSealPending = 0; reqSealNow(); }   // „Abschluss versiegeln“ wartete auf das Zertifikat
};
let forgeLoading = null;
const loadForge = () => forgeLoading ||= new Promise((res, rej) => { if (window.forge) return res(); const s = document.createElement('script'); s.src = 'vendor/forge.min.js'; s.onload = res; s.onerror = () => { forgeLoading = null; rej(new Error('Signatur-Baustein konnte nicht geladen werden.')); }; document.head.append(s); });
// Passwort abfragen (einmal pro Sitzung), signieren; null = abgebrochen
// extra: zusätzliche Signatur-Optionen, z. B. { append: true, reason } beim Versiegeln einer Unterschriftsanfrage
async function signFlow(bytes, extra = {}) {
  if (signCert.type === 'win') {
    // Windows-Zertifikat/Signaturkarte: pdfmy Scan fragt nach und Windows nach der PIN – hier kein Passwort
    status(`Signiere mit ${signCert.name} – bitte im Fenster von pdfmy Scan bestätigen …`);
    await scanHelperRunning();   // ab pdfmy Scan 1.8.0 meldet /status „pades: true“ (CMS mit signing-certificate-v2) → SubFilter ETSI.CAdES.detached
    const signer = { name: signCert.name, notAfter: new Date(signCert.notAfter + 'T23:59:59'), pades: !!state.scanPades, cms: async covered => {
      let s = ''; for (let i = 0; i < covered.length; i += 8192) s += String.fromCharCode.apply(null, covered.subarray(i, i + 8192));
      const r = await scanApi('/sign', { method: 'POST', body: JSON.stringify({ thumb: signCert.thumb, name: $('#x-name').value || 'Dokument', data: btoa(s) }) }, 300000);
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Signatur nicht möglich');
      return Uint8Array.from(atob(d.cms), c => c.charCodeAt(0));
    } };
    state.signer = signer;
    const so = { contact: S.author || '', tsa: tsaFetch(), ...extra };
    so.field = await sigFieldFor(bytes, signCert.name);
    if ($('#x-sign-vis').checked) so.look = await sigLook({ name: signCert.name, reason: so.reason, bytes }).catch(e => { console.warn(e); return undefined; });
    if (so.tsa) await loadForge();   // Zeitstempel einbauen braucht den Signatur-Baustein
    try { const out = await withLtv(await PdfSign.signPdf(bytes, signer, so), so); tsNote(so); lookNote(so); return out; }
    catch (e) { if (/abgelehnt/.test(e.message)) return null; throw e; }
  }
  await loadForge();
  if (!state.signer) {
    const ok = await new Promise(resolve => {
      $('#pwSignWhat').textContent = `Zertifikat: ${signCert.name}`; $('#pwSignPw').value = ''; $('#pwSignErr').textContent = '';
      $('#pwSignForm').onsubmit = ev => {
        ev.preventDefault();
        try { state.signer = PdfSign.readP12(signCert.bytes, $('#pwSignPw').value); $('#pwSignPw').value = ''; $('#pwSignDlg').close(); resolve(true); }
        catch (err) { $('#pwSignErr').textContent = err.message; $('#pwSignPw').select(); }
      };
      $('#pwSignCancel').onclick = () => { $('#pwSignPw').value = ''; $('#pwSignDlg').close(); resolve(false); };
      $('#pwSignDlg').oncancel = () => resolve(false);
      $('#pwSignDlg').showModal(); $('#pwSignPw').focus();
    });
    if (!ok) return null;
    renderSignInfo();
  } else $('#pwSignReason').value = $('#pwSignReason').value || '';
  status(`Signiere als ${state.signer.name} …`);
  if (tsaFetch()) await loadForge();
  const so = { reason: $('#pwSignReason').value.trim(), contact: S.author || '', tsa: tsaFetch(), ...extra };
  so.field = await sigFieldFor(bytes, state.signer.name);
  if ($('#x-sign-vis').checked) so.look = await sigLook({ name: state.signer.name, reason: so.reason, bytes }).catch(e => { console.warn(e); return undefined; });
  const out = await withLtv(await PdfSign.signPdf(bytes, state.signer, so), so); tsNote(so); lookNote(so); return out;
}
// Sichtbarer Stempel konnte nicht gesetzt werden (S3, app-v388): Bescheid geben statt still wegzulassen – die Signatur selbst gilt
function lookNote(so) {
  if (!so.look || so.lookShown) return;
  toast(I18N.t('Signiert – der sichtbare Stempel ließ sich auf dieser Seite nicht sicher anbringen (z. B. gedrehte Seite, kein freier Platz oder besondere Barrierefreiheits-Struktur). Die Signatur ist trotzdem gültig und in jedem PDF-Programm unter „Signaturen“ zu sehen.'), 12000);
}


/* ---------- Antwortbrief nach DIN 5008 (Form B), optional auf dem eigenen Briefbogen – lokal erzeugt ---------- */
let letterhead = null;   // { name, bytes } – eigener Briefbogen (PDF, erste Seite als Hintergrund)
idb.get('letterhead').then(l => { if (l?.bytes) letterhead = l; }).catch(() => {});
function renderLh() { $('#rpLhInfo').textContent = letterhead ? `Briefbogen: ${letterhead.name}` : 'Ohne Briefbogen schreibt PDFMy einen schlichten Briefkopf.'; $('#rpLhOff').hidden = !letterhead; }
function openReply() {
  closeMenu();
  const text = state.pages.filter(p => !p.blank).map(pageText)[0] || '';
  const addr = Letter.senderAddress(text, S.ownName, state.meta.sender), d = Letter.replyDraft(state.meta);
  $('#rpTo').value = addr.length ? addr.join('\n') : (state.meta.sender || '');
  $('#rpSubject').value = d.subject;
  $('#rpBody').value = `${d.salutation}\n\n\n\n${d.closing}`;
  $('#rpFrom').value = LS.get('ownAddress', '');
  $('#rpName').value = LS.get('signName', '') || S.author || '';
  $('#rpTpl').value = ''; rpTplText = ''; renderLh(); window.leseSelectFill?.($('#rpLese')); $('#replyDlg').showModal();
  // Cursor in die Leerzeile nach der Anrede
  const ta = $('#rpBody'), pos = d.salutation.length + 2; ta.focus(); ta.setSelectionRange(pos, pos);
}
$('#btnReply').onclick = openReply;
$('#rpCancel').onclick = () => $('#replyDlg').close();
$('#rpLh').onclick = () => $('#rpLhFile').click();
// Speichern-Dialog: denselben Briefbogen unter jede Seite legen (js/app.js underlay)
const lhInfo = () => { $('#x-lh-info').textContent = letterhead ? letterhead.name : 'noch keiner gewählt'; $('#x-lh').disabled = !letterhead; if (!letterhead) $('#x-lh').checked = false; };
$('#x-lh-pick').onclick = () => { $('#rpLhFile').click(); };
$('#expDlg').addEventListener('toggle', lhInfo); new MutationObserver(lhInfo).observe($('#expDlg'), { attributes: true, attributeFilter: ['open'] });
$('#rpLhFile').addEventListener('change', () => setTimeout(() => { lhInfo(); if (letterhead) $('#x-lh').checked = true; }, 300));
$('#rpLhFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; letterhead = { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }; idb.set('letterhead', letterhead); renderLh(); };
$('#rpLhOff').onclick = () => { letterhead = null; idb.set('letterhead', null); renderLh(); };
const mm = v => v * 72 / 25.4;
async function buildLetterPdf({ to, subject, body, from, name }) {
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...String(s)].filter(ch => cs.has(ch.codePointAt(0))).join('');
  const W = 595.28, H = 841.89, L = mm(25), R = W - mm(20), dark = rgb(0.1, 0.1, 0.1);
  let bg = null;
  if (letterhead) { try { [bg] = await doc.embedPdf(letterhead.bytes, [0]); } catch (e) { console.warn('Briefbogen', e); bg = null; } }
  const newPage = () => {
    const p = doc.addPage([W, H]);
    if (bg) p.drawPage(bg, { x: 0, y: 0, width: W, height: H });
    // Falzmarken (105 / 210 mm) und Lochmarke (148,5 mm) nach DIN 5008 Form B
    for (const y of [105, 210]) p.drawLine({ start: { x: mm(3), y: H - mm(y) }, end: { x: mm(8), y: H - mm(y) }, thickness: 0.5, color: rgb(0.55, 0.55, 0.55) });
    p.drawLine({ start: { x: mm(3), y: H - mm(148.5) }, end: { x: mm(10), y: H - mm(148.5) }, thickness: 0.5, color: rgb(0.55, 0.55, 0.55) });
    return p;
  };
  let page = newPage();
  const txt = (t, x, yTop, size = 11, bold = false) => { const s = safe(t); page.drawText(s, { x, y: H - yTop, size, font, color: dark }); if (bold) page.drawText(s, { x: x + 0.35, y: H - yTop, size, font, color: dark }); };
  const fromLines = from.split('\n').map(s => s.trim()).filter(Boolean);
  // Schlichter Briefkopf, wenn kein Briefbogen hinterlegt ist
  if (!bg && fromLines.length) { txt(fromLines[0], L, mm(20), 15, true); fromLines.slice(1).forEach((l, i) => txt(l, L, mm(26) + i * 12, 9.5)); }
  // Rücksendeangabe und Anschriftfeld (Form B: ab 45 mm, Anschriftzone ab 62,7 mm)
  if (fromLines.length) txt(fromLines.join(' · '), L, mm(60), 7);
  to.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 6).forEach((l, i) => txt(l, L, mm(66.5) + i * 13.5, 11));
  // Informationsblock rechts
  txt('Datum: ' + new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), mm(125), mm(55), 10);
  // Betreff (fett) und Text
  let y = mm(107);
  for (const l of wrapLines(safe(subject), R - L, s => font.widthOfTextAtSize(s, 11))) { txt(l, L, y, 11, true); y += 15; }
  y += 15;
  for (const para of body.replace(/\r/g, '').split('\n')) {
    const ls = para.trim() ? wrapLines(safe(para), R - L, s => font.widthOfTextAtSize(s, 11)) : [''];
    for (const l of ls) {
      if (y > H - mm(25)) { page = newPage(); y = mm(30); }
      if (l) txt(l, L, y, 11); y += 15;
    }
  }
  if (name) { y += 30; if (y > H - mm(25)) { page = newPage(); y = mm(30); } txt(name, L, y, 11); }
  doc.setTitle(subject); doc.setAuthor(fromLines[0] || ''); doc.setLanguage('de-DE');
  return doc.save();
}
function replyValues() {
  LS.set('ownAddress', $('#rpFrom').value.trim()); LS.set('signName', $('#rpName').value.trim());
  return { to: $('#rpTo').value, subject: $('#rpSubject').value.trim(), body: $('#rpBody').value, from: $('#rpFrom').value, name: $('#rpName').value.trim() };
}
const replyName = v => `${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)}_Antwort_${(v.to.split('\n')[0] || 'Brief').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 50)}.pdf`;
$('#replyForm').onsubmit = async e => {
  e.preventDefault();
  const v = replyValues(), bytes = await buildLetterPdf(v);
  $('#replyDlg').close();
  const where = await deliver(bytes, replyName(v), 'application/pdf', null, true);
  status(where ? `Antwortbrief gespeichert: ${where}` : 'Speichern abgebrochen.');
  if (where) { try { const w2 = await replyLesefassung(v, replyName(v)); if (w2) status(I18N.t(`Antwortbrief gespeichert: ${where} (Deutsch). Für Sie zum Lesen: ${w2}`)); } catch (e) { toast(e.message, 6000); } }
};
$('#rpOpen').onclick = async () => {
  const v = replyValues(), bytes = await buildLetterPdf(v);
  if (state.dirty && state.pages.length && !confirm('Der aktuelle Brief ist noch nicht gespeichert. Trotzdem den Antwortbrief öffnen?')) return;
  try { await replyLesefassung(v, replyName(v)); } catch (e) { toast(e.message, 6000); }   // Lesefassung vorher sichern – danach wird das Fenster geschlossen
  $('#replyDlg').close(); resetDoc();
  await importFiles([new File([bytes], replyName(v), { type: 'application/pdf' })]);
  status('Antwortbrief geöffnet – jetzt unterschreiben, digital signieren, teilen oder speichern.');
};

/* ---------- Vorlesen (Sprachausgabe des Browsers, lokal) ---------- */
let speaking = false;
const localVoice = (voices, lang) => {
  const own = voices.filter(v => v.localService), base = lang.slice(0, 2);
  return own.find(v => v.lang === lang) || own.find(v => v.lang.replace('_', '-').slice(0, 2) === base) || null;
};
try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch {}
$('#readAloud').onclick = () => {
  const synth = window.speechSynthesis; if (!synth) return toast('Ihr Browser kann nicht vorlesen.', 4000);
  if (speaking) { synth.cancel(); speaking = false; $('#readAloud').lastChild.textContent = 'Vorlesen'; return; }
  const text = (cur() ? pageText(cur()) : '').trim(); if (!text) return toast('Auf dieser Seite ist noch kein Text erkannt.', 4000);
  const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, ' ')), lang = (cur().lang && I18N.byOcr(cur().lang)?.bcp) || 'de-DE';
  // Datenschutz: nur Stimmen, die auf dem Gerät laufen. Online-Stimmen (z. B. „Google Deutsch“ in Chrome) würden den Brieftext an einen fremden Server senden.
  const voice = localVoice(synth.getVoices(), lang);
  if (!voice) return toast('Für diese Sprache ist auf dem Gerät keine Offline-Stimme installiert. PDFMy liest nicht über Online-Dienste vor, damit der Brief das Gerät nicht verlässt. Stimmen lassen sich in den Spracheinstellungen des Systems hinzufügen.', 9000);
  u.lang = voice.lang; u.voice = voice; u.rate = 0.95;
  u.onend = u.onerror = () => { speaking = false; $('#readAloud').lastChild.textContent = 'Vorlesen'; };
  synth.cancel(); synth.speak(u); speaking = true; $('#readAloud').lastChild.textContent = 'Stopp';
};

// Textbausteine: Auswahl ersetzt den Text zwischen Anrede und Gruß
$('#rpTpl').innerHTML += Object.entries(Letter.TEMPLATES).map(([k, t]) => `<option value="${k}">${esc(t.label)}</option>`).join('');
$('#rpTpl').onchange = () => {
  const k = $('#rpTpl').value, d = Letter.replyDraft(state.meta);
  if (!k) return;
  // Kündigung, Widerspruch → Betreff passend ergänzen
  const label = Letter.TEMPLATES[k].label;
  if (['objection', 'cancel', 'install', 'extend'].includes(k) && !$('#rpSubject').value.startsWith(label)) $('#rpSubject').value = `${label} – ${d.subject}`;
  $('#rpBody').value = rpTplText = `${d.salutation}\n\n${Letter.fillTemplate(k, state.meta)}\n\n${d.closing}`;
};
/* Lesefassung des Antwortbriefs (app-v366): nur für einen unveränderten Textbaustein – dessen Übersetzung ist geprüft. Eigener Text würde
   eine Maschinenübersetzung brauchen; dann gibt es keine Lesefassung, und PDFMy sagt das. */
let rpTplText = '';
async function replyLesefassung(v, base) {
  const lang = $('#rpLese').value; if (!lang) return '';
  const k = $('#rpTpl').value;
  if (!k || $('#rpBody').value !== rpTplText) { toast(I18N.t('Eine Lesefassung gibt es nur für einen unveränderten Textbaustein. Der deutsche Brief ist gespeichert.'), 6000); return ''; }
  const t = await window.leseUebersetzer(lang), d = Letter.replyDraft(state.meta);
  const body = `${t(d.salutation)}\n\n${Letter.fillTemplate(k, state.meta, new Date(), t)}\n\n${t(d.closing)}${v.name ? '\n\n' + v.name : ''}`;
  const blocks = [{ type: 'p', text: v.to }, { type: 'h', level: 1, text: `${t(Letter.TEMPLATES[k].label)} – ${v.subject}` }, { type: 'p', text: body }];
  const pdf = await window.lesefassungPdf(blocks, { lang, title: t(Letter.TEMPLATES[k].label), note: t('Lesefassung in Ihrer Sprache – nur zum Verstehen. Abgeschickt wird der deutsche Brief.') });
  return deliver(pdf, base.replace(/\.pdf$/, `_${lang}.pdf`), 'application/pdf');
}


/* ---------- Formularfelder erkennen: aus einem „flachen“ Formular (Scan/PDF) ein ausfüllbares machen ---------- */
window.autoForm = async (fromIntent) => {
  closeMenu();
  const pages = docPages(); if (!pages.length) return;
  status('Suche Formularfelder …', 0.1);
  await waitForOcr(pages);
  const found = [];
  for (const [i, p] of pages.entries()) {
    status(`Suche Formularfelder: Seite ${i + 1} von ${pages.length} …`, (i + 1) / pages.length);
    const src = p.kind === 'image' ? p.processed : await renderPdf(p, 150);
    const k = Math.min(1, 1240 / src.width), c = Imaging.canvas(Math.round(src.width * k), Math.round(src.height * k)), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height);
    for (let j = 0; j < g.length; j++) g[j] = (d[j * 4] * 0.299 + d[j * 4 + 1] * 0.587 + d[j * 4 + 2] * 0.114) | 0;
    const words = p.ocr?.words || (p.kind === 'pdf' && p.native ? await nativeWords(p) : null) || [];
    for (const f of FormDetect.detectFields(g, c.width, c.height, words)) found.push({ ...f, page: i });
    c.width = 0;
  }
  if (!found.length) { status(fromIntent ? 'Keine Schreiblinien, Kästen oder Ankreuzfelder gefunden. Mit dem Text-Werkzeug können Sie direkt auf die Seite schreiben.' : 'Keine Schreiblinien, Kästen oder Ankreuzfelder gefunden.'); if (fromIntent) setTool('text'); return; }
  const nT = found.filter(f => f.type === 'text').length, nC = found.length - nT;
  if (!confirm(`${nT} Eingabefeld(er) und ${nC} Ankreuzfeld(er) gefunden.\n\nDaraus ein ausfüllbares Formular machen? Es öffnet sich als neues Dokument – direkt auf der Seite ausfüllen, dann speichern.`)) return status('Abgebrochen.');
  const bytes = await buildPdf(pages, state.meta, { pdfa: false });
  const doc = await PDFDocument.load(bytes), form = doc.getForm(), seen = new Map();
  const uniq = n => { const k = (seen.get(n) || 0) + 1; seen.set(n, k); return k > 1 ? `${n} ${k}` : n; };
  for (const f of found) {
    const pg = doc.getPage(f.page), { width: PW, height: PH } = pg.getSize(), box = { x: f.x * PW, y: PH - (f.y + f.h) * PH, width: f.w * PW, height: f.h * PH, borderWidth: 0 };
    if (f.type === 'check') form.createCheckBox(uniq(f.name)).addToPage(pg, { ...box, borderWidth: 0 });
    else { const t = form.createTextField(uniq(f.name)); t.addToPage(pg, box); t.setFontSize(0); }
  }
  const out = await doc.save(), name = filename().replace(/\.pdf$/i, '') + '_ausfuellbar.pdf';
  resetDoc(); state.intent = 'form';
  await importFiles([new File([out], name, { type: 'application/pdf' })]);
  status(`Ausfüllbares Formular erstellt: ${nT + nC} Felder – direkt auf der Seite ausfüllen, dann speichern.`);
};
$('#btnAutoForm').onclick = () => window.autoForm(false);

/* ---------- E-Rechnung prüfen (EN 16931, XRechnung) ---------- */
// Beim Zusammenlegen der Prüfwege (5b0e3ee) mit entfernt, aber hier noch gebraucht – ohne sie öffnete sich der Prüfdialog nicht
const BEA_ICON = { ok: '✓', fehler: '✗', hinweis: 'i' };
const BEA_LABEL = { ok: I18N.t('erfüllt'), fehler: I18N.t('nicht erfüllt'), hinweis: I18N.t('Hinweis') };
function einvChkRender(r, name) {
  $('#einvChkInfo').textContent = r.format ? `${name ? name + ' · ' : ''}${r.format}` : (name || '');
  const items = r.items.filter(i => i.level !== 'ok' || r.ok);
  $('#einvChkList').innerHTML = items.map(i => `<li class="${i.level}"><span class="bi" aria-hidden="true">${BEA_ICON[i.level]}</span><span><span class="sr">${BEA_LABEL[i.level]}: </span>${esc(i.text)}${i.rule ? ` <small>(${esc(i.rule)})</small>` : ''}</span></li>`).join('');
}
// Knopf in den Briefdaten: Ergebnis auf einen Blick
window.einvChkShow = hide => {
  const b = $('#einvChkBtn'); if (!b) return;
  if (hide || !state.einv?.xml) { b.hidden = true; return; }
  const r = state.einv.check ||= EInvoice.check(state.einv.xml), n = r.items.filter(i => i.level === 'fehler').length;
  b.hidden = false; b.textContent = r.ok ? '✓ geprüft' : `${n} Fehler – anzeigen`; b.classList.toggle('bad', !r.ok);
  b.title = r.ok ? 'E-Rechnung: Pflichtangaben und Rechenregeln erfüllt – Details anzeigen' : 'E-Rechnung enthält Fehler – Details anzeigen';
};
function openEinvChk() {
  if (!state.einv?.xml) { $('#einvChkInfo').textContent = 'Keine E-Rechnung geöffnet.'; $('#einvChkList').innerHTML = ''; }
  else einvChkRender(state.einv.check ||= EInvoice.check(state.einv.xml), state.einv.xmlName);
  $('#einvChkDlg').showModal();
}
$('#einvChkBtn').onclick = openEinvChk;
$('#btnEinvChk').onclick = openEinvChk;
$('#einvChkClose').onclick = () => $('#einvChkDlg').close();
$('#einvChkOpen').onclick = () => $('#einvChkFile').click();
// Andere Datei prüfen, ohne sie zu öffnen: XML direkt, bei PDF das eingebettete XML (ZUGFeRD/Factur-X)
$('#einvChkFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    let xml = null;
    if (/\.xml$/i.test(f.name) || /xml/.test(f.type)) xml = await f.text();
    else { const js = await openPdf(new Uint8Array(await f.arrayBuffer())); for (const a of await pdfAttachments(js)) if (/\.xml$/i.test(a.filename || '') && a.content) { xml = new TextDecoder().decode(a.content); break; } }
    if (!xml) { einvChkRender({ ok: false, format: '', items: [{ level: 'fehler', rule: '', text: 'Keine E-Rechnung gefunden (kein XML eingebettet)' }] }, f.name); return; }
    einvChkRender(EInvoice.check(xml), f.name);
  } catch (err) { einvChkRender({ ok: false, format: '', items: [{ level: 'fehler', rule: '', text: 'Datei lässt sich nicht lesen: ' + err.message }] }, f.name); }
};

/* ---------- Anlagen nummerieren (Anlage K 1, B 1 …), Verzeichnis, einzelne Dateien ---------- */
// Jede Datei (bzw. jeder Scan-Stapel) in der Reihenfolge der Seitenübersicht ist eine Anlage
function anlGroups() {
  const out = []; let key = null;
  for (const p of state.pages) {
    const k = p.kind === 'pdf' ? 'd' + p.docIdx : 'i' + (p.batch || p.label || p.id);
    if (k !== key) { out.push({ pages: [], title: p.kind === 'pdf' ? (state.docs[p.docIdx]?.name || 'Dokument') : (p.label || 'Scan') }); key = k; }
    out[out.length - 1].pages.push(p);
  }
  for (const g of out) g.title = g.title.replace(/\.(pdf|jpe?g|png|tiff?|heic)$/i, '').replace(/ S\. \d+$/, '').trim();
  return out;
}
let anlList = [];
// Anlagen (DE) bzw. Beilagen (AT ./A, CH 1) – Bezeichnungen aus js/land.js (app-v371)
const anlLand = () => { const l = window.Land ? Land.get() : 'DE'; return l === 'AT' || l === 'CH' ? l : 'DE'; };
const anlWidth = () => String((+$('#anlStart').value || 1) + anlList.length - 1).length;
const anlInfo = i => Land.anlage(anlLand(), $('#anlPre').value, (+$('#anlStart').value || 1) + i, anlWidth());
function anlLabel(i) { return anlInfo(i).label; }
function anlRender() {
  $('#anlRows').innerHTML = anlList.map((g, i) => {
    const a = state.pages.indexOf(g.pages[0]) + 1, b = state.pages.indexOf(g.pages[g.pages.length - 1]) + 1;
    return `<div class="ar"><b translate="no">${esc(anlLabel(i))}</b><input data-i="${i}" value="${esc(g.title)}" aria-label="Bezeichnung ${esc(anlLabel(i))}"><small>${a === b ? `S. ${a}` : `S. ${a}–${b}`}</small></div>`;
  }).join('');
  $('#anlRows').querySelectorAll('input').forEach(inp => inp.oninput = () => { anlList[+inp.dataset.i].title = inp.value; });
}
/* ---------- Frist berechnen (js/fristen.js): Gerichts- und Behördenfristen mit Vorfrist ---------- */
// Fristarten passend zum Land (app-v367): Deutschland, Österreich, Schweiz
function fristArten() {
  const grp = {}, cur = $('#frArt').value;
  for (const a of Fristen.artenFuer($('#frLand').value)) (grp[a.grp] ||= []).push(a);
  $('#frArt').innerHTML = Object.entries(grp).map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(a => `<option value="${a.id}">${esc(a.label)}${a.law ? ' – ' + esc(a.law) : ''}</option>`).join('')}</optgroup>`).join('');
  const opts = [...$('#frArt').options];
  if (opts.some(o => o.value === cur)) $('#frArt').value = cur;
  else $('#frArt').value = (opts.find(o => o.value !== 'eigen') || opts[0])?.value || '';   // nicht „Eigene Frist“ vorwählen
  // Rechtsgrundlagen im Hinweis passend zum gewählten Staat (app-v368)
  if (window.Land && $('#frHinweis')) $('#frHinweis').textContent = I18N.t(Land.text('fristHinweis', Fristen.staat($('#frLand').value)));
}
{
  $('#frLand').innerHTML = `<optgroup label="${esc(I18N.t('Deutschland'))}"><option value="">– nur bundesweite Feiertage –</option>` + Fristen.LAENDER.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('') + '</optgroup>'
    + Fristen.STAATEN.map(([c, n]) => c === 'CH' && Fristen.KANTONE
      // Schweiz mit Kantonen (kantonale Feiertage, app-v388)
      ? `<optgroup label="${esc(I18N.t('Schweiz'))}"><option value="CH">${esc(I18N.t('– nur gemeinsame Feiertage –'))}</option>${Fristen.KANTONE.map(([k, kn]) => `<option value="${k}">${esc(I18N.t(kn))}</option>`).join('')}</optgroup>`
      : `<option value="${c}">${esc(n)}</option>`).join('');
  fristArten();
}
let fristRes = null;
function fristCalc() {
  if (!Fristen.artenFuer($('#frLand').value).some(a => a.id === $('#frArt').value)) fristArten();
  const art = Fristen.ARTEN.find(a => a.id === $('#frArt').value) || Fristen.artenFuer($('#frLand').value)[0], bek = art.start === 'bekanntgabe';
  $('#frEigen').hidden = art.id !== 'eigen'; $('#frWegRow').hidden = !bek;
  $('#frDatumL').textContent = art.startLabel || (bek ? ($('#frWeg').value === 'abruf' ? 'Bereitgestellt am' : $('#frWeg').value === 'datum' ? 'Zugestellt am' : 'Datum des Bescheids') : art.start === 'zugang' ? 'Zugegangen am' : 'Zugestellt am');
  LS.set('frLand', $('#frLand').value); LS.set('frVor', $('#frVor').value);
  fristRes = Fristen.berechne({ art: art.id, n: art.id === 'eigen' ? +$('#frN').value : undefined, unit: art.id === 'eigen' ? $('#frUnit').value : undefined,
    datum: $('#frDatum').value, land: $('#frLand').value, weg: $('#frWeg').value, vorfrist: +$('#frVor').value });
  const r = fristRes, de = Fristen.de, wd = s => ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][new Date(s + 'T00:00:00Z').getUTCDay()];
  $('#frIcs').disabled = $('#frTake').disabled = !r; $('#frTake').hidden = !state.pages.length;
  $('#frOut').innerHTML = !r ? '<span class="hint">Bitte das Datum eintragen.</span>'
    : `<div class="frend">Fristende: ${wd(r.ende)}, ${de(r.ende)}</div>${r.vorfrist ? `<div class="frvor">Vorfrist: ${wd(r.vorfrist)}, ${de(r.vorfrist)}</div>` : ''}
       <ol>${r.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${r.hinweise.map(h => `<p class="frwarn">${esc(h)}</p>`).join('')}`;
}
function openFrist() {
  // Vorbelegung aus dem geöffneten Schreiben: Bescheid mit Rechtsbehelfsbelehrung → Einspruch/Widerspruch ab Bescheiddatum
  const m = state.meta || {};
  // Erst das Land (gemerkte Auswahl nur, wenn sie zum eingestellten Land passt), dann die Fristarten dazu, dann die Fristart wählen
  const gemerkt = LS.get('frLand', null), landJetzt = window.Land ? Land.get() : 'DE';
  $('#frLand').value = gemerkt != null && Fristen.staat(gemerkt) === (landJetzt === 'XX' ? 'DE' : landJetzt) ? gemerkt : (window.Land ? Land.fristLand() : 'NW');
  fristArten();
  // Bescheid mit Rechtsbehelfsbelehrung → passende Frist des Landes ab Bescheiddatum; sonst die zuletzt gewählte Fristart
  const st = Fristen.staat($('#frLand').value), MAP = { DE: ['widerspruch', 'einspruchao'], AT: ['at_bescheid', 'at_abgaben'], CH: ['ch_verfuegung', 'ch_steuer'] }[st];
  // app-v388: Wochen-/Tagesfristen aus dem Brief („binnen vier Wochen“, „innert 30 Tagen“) als eigene Frist übernehmen
  const ar = String(m.appealRule || '').split(':');
  const KLAGE = { klagesg: 'sggklage', klagefg: 'klagefg', klagevg: 'klagevg' };   // Klagefrist aus dem Widerspruchsbescheid (B29, app-v402)
  const wunsch = ar.length >= 3 ? 'eigen' : KLAGE[m.appealRule] && st === 'DE' ? KLAGE[m.appealRule] : m.appealRule ? MAP[m.appealRule === 'widerspruch' ? 0 : 1] : LS.get('frArt', 'berufung');
  if ([...$('#frArt').options].some(o => o.value === wunsch)) $('#frArt').value = wunsch;
  if (wunsch === 'eigen' && ar.length >= 3) { $('#frN').value = ar[1]; if ([...$('#frUnit').options].some(o => o.value === ar[2])) $('#frUnit').value = ar[2]; }
  $('#frWeg').value = 'post';
  $('#frDatum').value = m.appealRule && m.date ? m.date : new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  $('#frVor').value = LS.get('frVor', '7');
  fristCalc(); $('#fristDlg').showModal();
}
['frArt', 'frN', 'frUnit', 'frDatum', 'frWeg', 'frLand', 'frVor'].forEach(id => $('#' + id).addEventListener('input', () => { if (id === 'frArt') LS.set('frArt', $('#frArt').value); if (id === 'frLand') fristArten(); fristCalc(); }));
$('#btnFrist').onclick = () => { closeMenu?.(); openFrist(); };
$('#btnFristCalc').onclick = openFrist;
$('#frClose').onclick = () => $('#fristDlg').close();
const fristTitle = () => { const a = Fristen.ARTEN.find(x => x.id === $('#frArt').value); return [a.id === 'eigen' ? 'Frist' : a.label, state.meta?.reference, state.meta?.sender].filter(Boolean).join(' – '); };
$('#frIcs').onclick = () => {
  if (!fristRes) return;
  download(Fristen.ics(fristRes, fristTitle()), `Frist_${fristRes.ende}.ics`, 'text/calendar');
  status('Kalenderdatei mit Fristablauf' + (fristRes.vorfrist ? ' und Vorfrist' : '') + ' erstellt – öffnen, um sie in Outlook zu übernehmen.');
};
$('#fristForm').onsubmit = e => {
  e.preventDefault(); if (!fristRes || !state.pages.length) return;
  state.meta.deadline = fristRes.ende; state.touched.deadline = true; state.dirty = true;
  $('#btnIcs').disabled = false; renderSide(); $('#fristDlg').close();
  status(`Frist ${Fristen.de(fristRes.ende)} übernommen${fristRes.vorfrist ? ` – Vorfrist ${Fristen.de(fristRes.vorfrist)} bitte im Kalender eintragen („In Kalender“)` : ''}.`);
};

/* ---------- Belegnummer: fortlaufend je Vorsatz (z. B. „2026-0001“), merkt sich die nächste Nummer ---------- */
const belegPre = () => $('#belegPre').value;
function belegSync() {
  const on = $('#stampText').value === 'BELEG'; $('#belegOpts').hidden = !on; if (!on) return;
  if (!$('#belegPre').value) $('#belegPre').value = LS.get('belegPre', new Date().getFullYear() + '-');
  $('#belegNext').value = LS.get('belegNr:' + belegPre(), 1);
}
// nächste Nummer vergeben und weiterzählen
function belegNext() {
  const pre = belegPre(), n = Math.max(1, +$('#belegNext').value || 1);
  LS.set('belegPre', pre); LS.set('belegNr:' + pre, n + 1); $('#belegNext').value = n + 1;
  return `Beleg-Nr. ${pre}${String(n).padStart(4, '0')}`;
}
$('#stampText').addEventListener('change', belegSync);
$('#belegPre').addEventListener('change', () => { LS.set('belegPre', belegPre()); $('#belegNext').value = LS.get('belegNr:' + belegPre(), 1); });
$('#belegNext').addEventListener('change', () => LS.set('belegNr:' + belegPre(), Math.max(1, +$('#belegNext').value || 1)));
$('#belegAll').onclick = async () => {
  if (!state.pages.length) return;
  const groups = anlGroups(), date = $('#stampDate').checked ? '\n' + new Date().toLocaleDateString('de-DE') : '';
  let first = '', last = '', kept = 0;
  await undoGroup(async () => {
    for (const g of groups) {
      const p = g.pages[0];
      if (p.annots.some(a => a.beleg)) { kept++; continue; }   // bereits nummeriert: Nummer behalten – keine Lücken in der Folge
      pushUndo(p);
      const text = belegNext(), w = 0.26, h = w * 0.36 * (p.w && p.h ? p.w / p.h : 0.707);
      p.annots.push({ id: ++uid, type: 'stamp', beleg: true, text: text + date, color: '#1e3a8a', x: 1 - w - 0.03, y: 0.02, w, h });
      first ||= text; last = text;
    }
  });
  state.dirty = true; renderAnns(); renderThumbs();
  const n = groups.length - kept, keptTxt = kept ? ` ${kept} hatte(n) schon eine Nummer und behalten sie.` : '';
  status(!n ? 'Alle Belege haben schon eine Nummer.' : (n === 1 ? `${first} gesetzt.` : `${n} Belege nummeriert: ${first} bis ${last.replace('Beleg-Nr. ', '')}.`) + keptTxt);
};

/* ---------- Bewirtungsbeleg: Angaben nach § 4 Abs. 5 Satz 1 Nr. 2 EStG als Seite hinter dem Beleg ---------- */
/* ---------- Vereinsvorlagen: Mitgliedsantrag/SEPA, Fotos, Fahrten (js/vereinsvorlagen.js, app-v315) ---------- */
const vvArt = () => document.querySelector('input[name="vvArt"]:checked')?.value || 'mitglied';
const vvShow = () => { $('#vvMitglied').hidden = vvArt() !== 'mitglied'; $('#vvFotoF').hidden = vvArt() !== 'foto'; };
document.querySelectorAll('input[name="vvArt"]').forEach(r => r.addEventListener('change', vvShow));
$('#btnVV').onclick = async () => {
  closeMenu?.(); await window.lateReady();   // Vereinswerkzeuge im späten Bündel (app-v342)
  const v = LS.get('vvVerein', null), z = LS.get('zuwVerein', null);   // Vereinsangaben aus der Zuwendungsbestätigung übernehmen
  $('#vvName').value = v?.verein || z?.aussteller?.name || ''; $('#vvAdr').value = v?.anschrift || z?.aussteller?.anschrift || '';
  $('#vvGlId').value = v?.glaeubigerId || ''; $('#vvBeitr').value = v?.beitraege || ''; $('#vvZweck').value = v?.zweck || ''; $('#vvKontakt').value = v?.kontakt || '';
  $('#vvMsg').textContent = ''; vvShow(); $('#vvDlg').showModal(); $('#vvName').focus();
};
$('#vvCancel').onclick = () => $('#vvDlg').close();
$('#vvForm').onsubmit = async e => {
  e.preventDefault();
  const v = { verein: $('#vvName').value.trim(), anschrift: $('#vvAdr').value.trim(), glaeubigerId: $('#vvGlId').value.replace(/\s+/g, '').toUpperCase(), beitraege: $('#vvBeitr').value.trim(), zweck: $('#vvZweck').value.trim(), kontakt: $('#vvKontakt').value.trim() };
  if (!v.verein) { $('#vvName').focus(); return; }
  // Gläubiger-ID: Länderkennzeichen, Prüfziffern, Geschäftsbereich, nationale Kennung – Prüfziffer wie bei der IBAN (ohne Geschäftsbereich)
  if (vvArt() === 'mitglied' && v.glaeubigerId && !(/^[A-Z]{2}\d{2}[A-Z0-9]{3}[A-Z0-9]{1,28}$/.test(v.glaeubigerId) && QrStempel.ibanValid(v.glaeubigerId.slice(0, 4) + v.glaeubigerId.slice(7)))) {
    $('#vvMsg').textContent = I18N.t('Diese Gläubiger-Identifikationsnummer ist ungültig – bitte die Schreibweise prüfen (z. B. DE98ZZZ09999999999).'); $('#vvGlId').focus(); return;
  }
  LS.set('vvVerein', v); $('#vvDlg').close();
  const bytes = await Vereinsvorlagen.erzeugen(PDFLib, vvArt(), v, await zuwOpts());
  await importFiles([new File([bytes], `${Vereinsvorlagen.VORLAGEN[vvArt()].datei} ${v.verein.replace(/[\\/:*?"<>|]+/g, ' ')}.pdf`, { type: 'application/pdf' })]);
  status('Formular erstellt – speichern und per E-Mail verschicken. Ausgefüllt zurück: „Formulardaten …“ → „Ausgefüllte PDFs wählen …“ für eine Excel-Liste.');
};
/* ---------- Zuwendungsbestätigung (Spendenquittung) nach amtlichem Muster (js/zuwendung.js, app-v314) ---------- */
const zuwArt = () => document.querySelector('input[name="zuwArt"]:checked')?.value || 'frei';
const zuwVerein = () => ({ aussteller: { name: $('#zuwVName').value.trim(), anschrift: $('#zuwVAdr').value.trim() }, ort: $('#zuwVOrt').value.trim(), zwecke: $('#zuwZweck').value.trim(),
  art: zuwArt(), finanzamt: $('#zuwFA').value.trim(), stnr: $('#zuwStNr').value.trim(), bescheidVom: $('#zuwVom').value, vz: $('#zuwVz').value.trim(), keinMitgliedsbeitragAusschluss: $('#zuwMitgl').checked });
function zuwPruef() {   // Fristen nach § 63 Abs. 5 AO sofort zeigen
  $('#zuwVzF').hidden = zuwArt() === '60a';
  const f = $('#zuwVom').value ? Zuwendung.fristOk(zuwArt(), $('#zuwVom').value) : { ok: true };
  $('#zuwFrist').textContent = f.ok ? '' : f.grund; return f.ok;
}
['#zuwVom'].forEach(s => $(s).addEventListener('input', zuwPruef)); document.querySelectorAll('input[name="zuwArt"]').forEach(r => r.addEventListener('change', zuwPruef));
$('#btnZuw').onclick = async () => {
  closeMenu?.(); await window.lateReady();
  const v = LS.get('zuwVerein', null), prof = LS.get('profile', {}) || {};
  $('#zuwVName').value = v?.aussteller?.name || prof.firma || ''; $('#zuwVAdr').value = v?.aussteller?.anschrift || ''; $('#zuwVOrt').value = v?.ort || prof.ort || '';
  $('#zuwZweck').value = v?.zwecke || ''; $('#zuwFA').value = v?.finanzamt || ''; $('#zuwStNr').value = v?.stnr || ''; $('#zuwVom').value = v?.bescheidVom || ''; $('#zuwVz').value = v?.vz || '';
  $('#zuwMitgl').checked = !!v?.keinMitgliedsbeitragAusschluss; document.querySelector(`input[name="zuwArt"][value="${v?.art === '60a' ? '60a' : 'frei'}"]`).checked = true;
  $('#zuwSerMsg').textContent = ''; zuwPruef(); $('#zuwDlg').showModal(); ($('#zuwVName').value ? $('#zuwPers') : $('#zuwVName')).focus();
};
$('#zuwCancel').onclick = () => $('#zuwDlg').close();
let zuwFonts = null;   // DejaVu Sans für Namen wie „Şahin“, „Yılmaz“, „Łukasz“
const zuwOpts = async () => zuwFonts ||= { fontkit: await loadFontkit(), regular: await asset('font', 'vendor/DejaVuSans.ttf'), bold: await asset('font', 'vendor/dejavu/DejaVuSans-Bold.ttf') };
const zuwNr = () => { const y = new Date().getFullYear(), n = LS.get('zuwNr', {}); n[y] = (n[y] || 0) + 1; LS.set('zuwNr', n); return `Nr. ${y}-${String(n[y]).padStart(4, '0')}`; };   // fortlaufende Nummer je Jahr (zulässig)
function zuwVereinOk() {
  const f = $('#zuwForm'), need = ['#zuwVName', '#zuwVAdr', '#zuwVOrt', '#zuwZweck', '#zuwFA', '#zuwStNr', '#zuwVom'];
  const leer = need.find(s => !$(s).value.trim()); if (leer) { $(leer).focus(); f.reportValidity?.(); return false; }
  if (!zuwPruef()) { $('#zuwVom').focus(); return false; }
  LS.set('zuwVerein', zuwVerein()); return true;
}
$('#zuwForm').onsubmit = async e => {
  e.preventDefault(); if (!zuwVereinOk()) return;
  const betrag = QrStempel.parseAmount($('#zuwBetrag').value), pers = $('#zuwPers').value.trim().split(/\r?\n/);
  if (!pers[0] || !(betrag > 0)) { status('Bitte Name und Anschrift des Spenders und den Betrag eintragen.'); (pers[0] ? $('#zuwBetrag') : $('#zuwPers')).focus(); return; }
  const d = { ...zuwVerein(), zuwendender: { name: pers[0], anschrift: pers.slice(1).join('\n') }, betrag, datum: $('#zuwTag').value || new Date(), verzicht: $('#zuwVerz').checked, nummer: zuwNr() };
  const bytes = await Zuwendung.erzeugen(PDFLib, d, await zuwOpts());
  $('#zuwDlg').close();
  await importFiles([new File([bytes], `Zuwendungsbestaetigung ${pers[0].replace(/[\\/:*?"<>|]+/g, ' ')}.pdf`, { type: 'application/pdf' })]);
  status('Zuwendungsbestätigung erstellt – unterschreiben (Werkzeug „Unterschrift“) und speichern. Ein Doppel aufbewahren (§ 50 Abs. 4 EStDV).');
};
$('#zuwSerie').onclick = () => { if (zuwVereinOk()) $('#zuwIn').click(); };
/* Spenden aus dem Kontoauszug (app-v330): Kontoauszug (CSV/CAMT) und wahlweise Mitgliederliste zusammen wählen → Spenderliste
   eines Jahres (je Spender, Anschriften aus der Mitgliederliste) zum Prüfen; danach „Spenderliste wählen …“. Alles lokal. */
$('#zuwKonto').onclick = () => $('#zuwKontoIn').click();
$('#zuwKontoIn').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  try {
    let txs = [], mitglieder = [];
    for (const f of files) {
      const t = /\.xml$/i.test(f.name) ? Bank.parse(await f.text(), f.name) : /\.(csv|txt)$/i.test(f.name) ? Bank.parse(await csvText(f), f.name) : [];
      if (t.length) { txs = txs.concat(t); continue; }
      const m = Versammlung.ausTabelle(await fdReadTable(f)).mitglieder; if (m.length) mitglieder = mitglieder.concat(m);
    }
    if (!txs.length) { fdMsg($('#zuwSerMsg'), ['Im gewählten Kontoauszug wurden keine Buchungen gefunden – bitte den Export als CSV oder CAMT (XML) aus dem Online-Banking wählen.']); return; }
    const r = Zuwendung.ausKontoauszug(txs, { mitglieder });
    if (!r.personen.length) { fdMsg($('#zuwSerMsg'), [`Im Kontoauszug wurden keine Spenden gefunden (gesucht: „Spende“, „Zuwendung“, „Kollekte“ im Verwendungszweck; Mitgliedsbeiträge zählen nicht).`]); return; }
    const name = `Spenderliste ${r.jahr}.csv`;
    download(new TextEncoder().encode(Zuwendung.spenderCsv(r.personen)), name, 'text/csv');
    const eur = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    fdMsg($('#zuwSerMsg'), [`${r.personen.length} Spender mit ${r.anzahl} Spenden über zusammen ${eur(r.summe)} im Jahr ${r.jahr} – gespeichert als „${name}“.`,
      r.ohneAnschrift ? `Bei ${r.ohneAnschrift} Spender(n) fehlt die Anschrift (steht nicht im Kontoauszug): bitte in der Liste ergänzen.` : 'Alle Anschriften sind ergänzt.',
      r.jahre.length > 1 ? `Der Kontoauszug enthält auch ${r.jahre.filter(j => j !== r.jahr).join(', ')} – für ein anderes Jahr bitte nur dessen Buchungen exportieren.` : '',
      'Liste prüfen, dann „Spenderliste wählen …“ – PDFMy erstellt daraus die Bestätigungen.']);
  } catch (err) { noteError(err, 'Spenden aus dem Kontoauszug'); fdMsg($('#zuwSerMsg'), [`Abgebrochen: ${err.message}`]); }
};
$('#zuwIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const t = Zuwendung.ausTabelle(await fdReadTable(f)), fehler = t.fehler;
    // amtliches Muster: „Name und Anschrift des Zuwendenden“ – ohne Anschrift keine Bestätigung (app-v330)
    const ohne = t.personen.filter(p => !String(p.anschrift || '').trim()), personen = t.personen.filter(p => String(p.anschrift || '').trim());
    if (ohne.length) fehler.push(ohne.length === 1 ? `Ohne Anschrift übersprungen: ${ohne[0].name}.` : `${ohne.length} Spender ohne Anschrift übersprungen: ${ohne.slice(0, 5).map(p => p.name).join(', ')}${ohne.length > 5 ? ' …' : ''}.`);
    if (!personen.length) { fdMsg($('#zuwSerMsg'), fehler.length ? fehler.slice(0, 3) : ['Keine Spender in der Liste gefunden.']); return; }
    const verein = zuwVerein(), opts = await zuwOpts(), files = [];
    for (const [i, p] of personen.entries()) {
      status(`Zuwendungsbestätigungen: ${i + 1} von ${personen.length} …`, (i + 1) / personen.length);
      const bytes = await Zuwendung.erzeugen(PDFLib, { ...Zuwendung.fuerPerson(verein, p), nummer: zuwNr() }, opts);
      files.push({ name: FormDaten.fileName('Zuwendungsbestaetigung', i, personen.length, p.name), data: new Uint8Array(bytes) });
    }
    const zipName = `Zuwendungsbestaetigungen-${new Date().toISOString().slice(0, 10)}.zip`;
    download(Tools.zip(files), zipName, 'application/zip');
    const sammel = personen.filter(p => p.zuwendungen.length > 1).length;
    fdMsg($('#zuwSerMsg'), [`${personen.length} Bestätigungen erstellt („${zipName}“), davon ${sammel} Sammelbestätigungen.`, fehler.length ? `${fehler.length} Zeilen übersprungen: ${fehler.slice(0, 3).join(' ')}` : '', 'Bitte unterschreiben und ein Doppel aufbewahren.']);
    status(`${personen.length} Zuwendungsbestätigungen erstellt.`);
  } catch (err) { noteError(err, 'Zuwendungsbestätigung'); fdMsg($('#zuwSerMsg'), [`Abgebrochen: ${err.message}`]); }
};
/* ---------- SEPA-Lastschrift für Beiträge: Mitgliederliste → pain.008.001.08 (js/sepalastschrift.js, app-v317) ---------- */
const sepaPruef = () => {
  const f = SepaLastschrift.faelligkeitPruefen($('#sepaFaellig').value); let t = I18N.t(f.ok ? f.hinweis || '' : f.grund);
  // Vorabankündigung (app-v326): reicht die Zeit für Brief bzw. E-Mail (14 Tage vor Fälligkeit)?
  $('#sepaVorabF').hidden = !$('#sepaVorab').checked;
  const v = f.ok && $('#sepaVorab').checked ? SepaLastschrift.vorabFrist($('#sepaFaellig').value) : null;
  if (v) t = (v.brief ? I18N.t('Die Vorabankündigung kommt per Brief und per E-Mail rechtzeitig an (14 Tage vor dem Einzug).')
    : v.mail ? I18N.t('Die Vorabankündigung kommt nur per E-Mail noch rechtzeitig an – für Briefe das Fälligkeitsdatum später wählen.')
    : I18N.t('Für die Vorabankündigung ist es zu knapp (14 Tage vor dem Einzug) – bitte ein späteres Fälligkeitsdatum wählen, sofern Satzung oder Mandat keine kürzere Frist vorsehen.'));
  $('#sepaHinweis').textContent = t; return f.ok;
};
$('#sepaVorab').addEventListener('change', sepaPruef);
$('#sepaFaellig').addEventListener('input', sepaPruef);
$('#btnSepa').onclick = async () => {
  closeMenu?.(); await window.lateReady();
  const v = LS.get('sepaVerein', null), vv = LS.get('vvVerein', null), z = LS.get('zuwVerein', null), kb = LS.get('kbVerein', null);
  $('#sepaName').value = v?.name || vv?.verein || z?.aussteller?.name || kb?.verein || ''; $('#sepaIban').value = v?.iban || ''; $('#sepaBic').value = v?.bic || '';
  $('#sepaGlId').value = v?.glaeubigerId || vv?.glaeubigerId || ''; $('#sepaZweck').value = v?.zweck || `Mitgliedsbeitrag ${new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0)}`;
  $('#sepaKontakt').value = v?.kontakt || vv?.kontakt || '';
  // Vorschlag: so, dass die Vorabankündigung auch per Brief rechtzeitig ankommt (drei Werktage Post + 14 Tage) – app-v326
  const f = new Date(); f.setDate(f.getDate() + 18); let d = f; while (!SepaLastschrift.bankarbeitstag(d) || !SepaLastschrift.vorabFrist(d).brief) d.setDate(d.getDate() + 1);
  $('#sepaFaellig').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  $('#sepaVergeben').checked = false; $('#sepaMsg').textContent = ''; sepaPruef(); $('#sepaDlg').showModal(); ($('#sepaName').value ? $('#sepaIban') : $('#sepaName')).focus();
};
$('#sepaCancel').onclick = () => $('#sepaDlg').close();
const sepaVerein = () => ({ name: $('#sepaName').value.trim(), iban: $('#sepaIban').value.replace(/\s+/g, '').toUpperCase(), bic: $('#sepaBic').value.replace(/\s+/g, '').toUpperCase(), glaeubigerId: $('#sepaGlId').value.replace(/\s+/g, '').toUpperCase(), zweck: $('#sepaZweck').value.trim(), kontakt: $('#sepaKontakt').value.trim() });
$('#sepaForm').onsubmit = e => {
  e.preventDefault();
  const g = sepaVerein(), bad = (sel, msg) => { $('#sepaMsg').textContent = I18N.t(msg); $(sel).focus(); };
  if (!g.name) return bad('#sepaName', 'Bitte den Namen des Vereins eintragen.');
  if (!SepaLastschrift.ibanOk(g.iban)) return bad('#sepaIban', 'Die IBAN des Vereinskontos ist ungültig – bitte die Schreibweise prüfen.');
  if (g.bic && !SepaLastschrift.bicOk(g.bic)) return bad('#sepaBic', 'Die BIC ist ungültig – bitte prüfen oder leer lassen.');
  if (!SepaLastschrift.glaeubigerOk(g.glaeubigerId)) return bad('#sepaGlId', 'Diese Gläubiger-Identifikationsnummer ist ungültig – bitte die Schreibweise prüfen (z. B. DE98ZZZ09999999999).');
  if (!sepaPruef()) return $('#sepaFaellig').focus();
  LS.set('sepaVerein', g); $('#sepaMsg').textContent = ''; $('#sepaIn').click();
};
$('#sepaIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    // app-v388: gemerkter Stand des letzten Einzugs → Mandatsänderung (neue IBAN/Bank) und Verfall nach 36 Monaten
    const g = sepaVerein(), faellig = $('#sepaFaellig').value, t = SepaLastschrift.ausTabelle(await fdReadTable(f), { zweck: g.zweck, vergeben: $('#sepaVergeben').checked, faellig });
    t.posten = SepaLastschrift.mitStand(t.posten, LS.get('sepaStand', []));
    const verfallen = t.posten.filter(p => SepaLastschrift.verfall(p, faellig));
    if (verfallen.length) { t.posten = t.posten.filter(p => !verfallen.includes(p)); t.fehler.push(I18N.t(`Mandat verfallen (über 36 Monate ohne Einzug): ${verfallen.map(p => p.name).join(', ')}. Bitte neue Mandate einholen.`)); }
    if (!t.posten.length) { fdMsg($('#sepaMsg'), t.fehler.length ? t.fehler.slice(0, 4) : ['In der Liste wurden keine Lastschriften gefunden.']); return; }
    const xml = SepaLastschrift.xml({ ...g, faellig }, t.posten), tag = new Date().toISOString().slice(0, 10);
    download(new TextEncoder().encode(xml), `SEPA-Lastschrift-${faellig}.xml`, 'application/xml');
    // Stand fortschreiben: Mitglieder, die diesmal nicht eingezogen wurden, behalten ihren alten Eintrag
    const neu = SepaLastschrift.standMerken(t.posten, faellig), alt = LS.get('sepaStand', []);
    LS.set('sepaStand', [...neu, ...alt.filter(a => !neu.some(n => (a.mandat && n.mandat === a.mandat) || n.name === a.name))]);
    const geaendert = t.posten.filter(p => p.prevIban || p.prevMandat).length;
    if (geaendert) (t.hinweise ||= []).push(I18N.t(`${geaendert} Mandatsänderung(en) seit dem letzten Einzug (neue Bankverbindung oder Mandatsreferenz) – die Datei meldet sie der Bank.`));
    if (t.vergeben.length) download(new TextEncoder().encode(SepaLastschrift.vergebenCsv(t.vergeben)), `Mandatsreferenzen-${tag}.csv`, 'text/csv');
    // Vorabankündigung je Mitglied (app-v326): ein PDF, je Mitglied eine Seite – Anschrift des Vereins aus den anderen Vereinsdialogen
    if ($('#sepaVorab').checked) {
      const anschrift = LS.get('vvVerein', null)?.anschrift || LS.get('mvVerein', null)?.anschrift || '';
      const vb = await SepaLastschrift.vorab(PDFLib, { ...g, anschrift, faellig }, t.posten, await zuwOpts());
      await importFiles([new File([vb], `Vorabankündigung SEPA-Lastschrift ${faellig} ${g.name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\.+$/, '')}.pdf`, { type: 'application/pdf' })]);
    }
    const summe = t.posten.reduce((s, p) => s + p.betrag, 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const n = t.posten.length, nf = t.fehler.length, nv = t.vergeben.length, fz = t.fehler.slice(0, 3).join(' ');
    fdMsg($('#sepaMsg'), [n === 1 ? `1 Lastschrift über ${summe} € in „SEPA-Lastschrift-${faellig}.xml“ gespeichert – im Online-Banking unter „SEPA-Datei hochladen“ einreichen.` : `${n} Lastschriften über ${summe} € in „SEPA-Lastschrift-${faellig}.xml“ gespeichert – im Online-Banking unter „SEPA-Datei hochladen“ einreichen.`,
      !nf ? '' : nf === 1 ? `1 Zeile nicht übernommen: ${fz}` : `${nf} Zeilen nicht übernommen: ${fz}`,
      ...(t.hinweise || []).slice(0, 5),
      !nv ? '' : nv === 1 ? `1 Mandatsreferenz neu vergeben – bitte dem Mitglied mitteilen (Liste gespeichert).` : `${nv} Mandatsreferenzen neu vergeben – bitte den Mitgliedern mitteilen (Liste gespeichert).`,
      !$('#sepaVorab').checked ? '' : n === 1 ? 'Die Vorabankündigung ist geöffnet – drucken oder als PDF versenden.' : `${n} Vorabankündigungen sind geöffnet (je Mitglied eine Seite) – drucken, oder mit „PDF aufteilen …“ (1 Seite je Datei) einzeln per E-Mail versenden.`]);
    status(n === 1 ? `SEPA-Lastschrift erstellt: 1 Lastschrift, ${summe} €.` : `SEPA-Lastschrift erstellt: ${n} Lastschriften, ${summe} €.`);
  } catch (err) { noteError(err, 'SEPA-Lastschrift'); fdMsg($('#sepaMsg'), [`Abgebrochen: ${err.message}`]); }
};
/* ---------- Beiträge per Überweisung: Beitragsrechnung mit GiroCode, Abgleich mit dem Kontoauszug (js/beitrag.js, app-v327) ----------
   Die Mitgliederliste bleibt nur im Arbeitsspeicher dieser Sitzung (für den Abgleich nach dem Erstellen), nicht im Gerätespeicher. */
let bwListe = null, bwModus = 'rechnung';
const bwQr = async () => { await loadQrcode(); return p => { const q = qrMatrix(p); return { n: q.getModuleCount(), dark: (r, c) => q.isDark(r, c) }; }; };
const bwVerein = () => ({ verein: $('#bwName').value.trim(), anschrift: $('#bwAdr').value.trim(), iban: $('#bwIban').value.replace(/\s+/g, '').toUpperCase(), bic: $('#bwBic').value.replace(/\s+/g, '').toUpperCase(),
  zweck: $('#bwZweck').value.trim() || 'Mitgliedsbeitrag', faellig: $('#bwFaellig').value, kontakt: $('#bwKontakt').value.trim(), praefix: $('#bwPraefix').value.trim() || 'B' });
const bwSchritt = t => { $('#bwAbgleich').textContent = I18N.t(t); };
$('#btnBw').onclick = async () => {
  closeMenu?.(); await window.lateReady();
  const b = LS.get('bwVerein', null), s = LS.get('sepaVerein', null), vv = LS.get('vvVerein', null), mv = LS.get('mvVerein', null), jahr = new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0);
  $('#bwName').value = b?.verein || s?.name || vv?.verein || mv?.verein || ''; $('#bwAdr').value = b?.anschrift || vv?.anschrift || mv?.anschrift || '';
  $('#bwIban').value = b?.iban || s?.iban || ''; $('#bwBic').value = b?.bic || s?.bic || ''; $('#bwKontakt').value = b?.kontakt || s?.kontakt || vv?.kontakt || '';
  // Neues Beitragsjahr (B13, app-v388): Jahreszahl in Zweck und Rechnungspräfix aus dem Vorjahr fortschreiben – sonst stünde „Beitrag 2026“
  // auf den Rechnungen 2027 und die Nummern B26-… kämen doppelt vor
  const yy = n => String(n).slice(2), roll = (t, re, neu) => t && re.test(t) ? t.replace(re, neu) : t;
  const zweckAlt = b?.zweck && roll(b.zweck, new RegExp(`\\b(20\\d\\d)\\b`), m => +m < jahr ? String(jahr) : m);
  const praefAlt = b?.praefix && roll(b.praefix, /(\d{2})$/, m => +m < +yy(jahr) && +m >= +yy(jahr) - 5 ? yy(jahr) : m);
  $('#bwZweck').value = zweckAlt || `Beitrag ${jahr}`; $('#bwPraefix').value = praefAlt || `B${yy(jahr)}`;
  if (b && (zweckAlt !== b.zweck || praefAlt !== b.praefix)) toast(I18N.t(`Neues Beitragsjahr: Zweck und Rechnungsnummern auf ${jahr} umgestellt – bitte kurz prüfen.`), 8000);
  const f = new Date(); f.setDate(f.getDate() + 28); $('#bwFaellig').value = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  $('#bwMsg').textContent = ''; bwModus = 'rechnung'; bwSchritt(bwListe ? 'Kontoauszug abgleichen …' : 'Zahlungen abgleichen …');
  $('#bwDlg').showModal(); ($('#bwName').value ? $('#bwIban') : $('#bwName')).focus();
};
$('#bwCancel').onclick = () => $('#bwDlg').close();
function bwPruef() {
  const v = bwVerein(), bad = (sel, msg) => { $('#bwMsg').textContent = I18N.t(msg); $(sel).focus(); return null; };
  if (!v.verein) return bad('#bwName', 'Bitte den Namen des Vereins angeben.');
  if (!QrStempel.ibanValid(v.iban)) return bad('#bwIban', 'Die IBAN des Vereinskontos ist ungültig – bitte die Schreibweise prüfen.');
  if (v.bic && !SepaLastschrift.bicOk(v.bic)) return bad('#bwBic', 'Die BIC ist ungültig – bitte prüfen oder leer lassen.');
  if (!v.faellig) return bad('#bwFaellig', 'Bitte angeben, bis wann gezahlt werden soll.');
  LS.set('bwVerein', { verein: v.verein, anschrift: v.anschrift, iban: v.iban, bic: v.bic, zweck: v.zweck, kontakt: v.kontakt, praefix: v.praefix });
  return v;
}
const bwDateiname = (t, v) => `${t} ${v.zweck} ${v.verein}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\.+$/, '').replace(/\s+/g, ' ').trim() + '.pdf';
$('#bwForm').onsubmit = e => { e.preventDefault(); if (!bwPruef()) return; bwModus = 'rechnung'; $('#bwListe').click(); };
$('#bwAbgleich').onclick = () => {
  if (!bwPruef()) return;
  if (bwListe) { $('#bwKonto').click(); return; }   // Liste schon da (z. B. gerade Rechnungen erstellt): gleich den Kontoauszug
  bwModus = 'abgleich'; $('#bwListe').click();
};
$('#bwListe').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const v = bwVerein(), t = Beitrag.ausTabelle(await fdReadTable(f), { praefix: v.praefix });
    if (!t.mitglieder.length) { fdMsg($('#bwMsg'), t.fehler.slice(0, 4)); return; }
    bwListe = t.mitglieder;
    const nf = t.fehler.length, fz = t.fehler.slice(0, 3).join(' '), n = t.mitglieder.length;
    if (bwModus === 'abgleich') {
      bwSchritt('Kontoauszug abgleichen …');
      fdMsg($('#bwMsg'), [n === 1 ? '1 Mitglied gelesen. Jetzt „Kontoauszug abgleichen …“ wählen (CSV oder CAMT-XML aus dem Online-Banking).' : `${n} Mitglieder gelesen. Jetzt „Kontoauszug abgleichen …“ wählen (CSV oder CAMT-XML aus dem Online-Banking).`, !nf ? '' : `${nf} Zeile(n) nicht übernommen: ${fz}`]);
      $('#bwAbgleich').focus(); return;
    }
    const bytes = await Beitrag.aufforderung(PDFLib, v, t.mitglieder, { ...(await zuwOpts()), qr: await bwQr(), epc: QrStempel.epc });
    const summe = t.mitglieder.reduce((s, m) => s + m.betrag, 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    bwSchritt('Kontoauszug abgleichen …');
    fdMsg($('#bwMsg'), [n === 1 ? `1 Beitragsrechnung über ${summe} € erstellt und geöffnet.` : `${n} Beitragsrechnungen über zusammen ${summe} € erstellt und geöffnet (je Mitglied eine Seite).`,
      'Nach Eingang der Zahlungen hier „Kontoauszug abgleichen …“ wählen.', !nf ? '' : `${nf} Zeile(n) nicht übernommen: ${fz}`]);
    await importFiles([new File([bytes], bwDateiname('Beitragsrechnungen', v), { type: 'application/pdf' })]);
  } catch (err) { noteError(err, 'Beiträge'); fdMsg($('#bwMsg'), [`Abgebrochen: ${err.message}`]); }
};
$('#bwKonto').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !bwListe) return;
  try {
    const v = bwVerein(), txs = Bank.parse(/\.xml$/i.test(f.name) ? await f.text() : await csvText(f), f.name);
    if (!txs.length) { fdMsg($('#bwMsg'), ['Im Kontoauszug wurden keine Buchungen gefunden – bitte den Export als CSV oder CAMT (XML) aus dem Online-Banking wählen.']); return; }
    // Zahlungen über den Namen erst ab 4 Monate vor der Fälligkeit zählen (Vorjahresbeitrag nicht doppelt werten)
    const fd = v.faellig ? new Date(v.faellig) : null, ab = fd && !isNaN(fd) ? new Date(fd.getTime() - 120 * 864e5).toISOString().slice(0, 10) : '';
    const a = Beitrag.abgleich(bwListe, txs, { ab }), opts = await zuwOpts();
    $('#bwDlg').close();
    await importFiles([new File([await Beitrag.uebersicht(PDFLib, v, a, opts)], bwDateiname('Beitragsübersicht', v), { type: 'application/pdf' })]);
    const offen = a.mitglieder.filter(m => m.status !== 'bezahlt');
    if (offen.length) {
      download(new TextEncoder().encode(Beitrag.offenCsv(a)), `Offene Beiträge ${v.zweck}.csv`.replace(/[\\/:*?"<>|]+/g, ' '), 'text/csv');
      if ($('#bwErinn').checked) await importFiles([new File([await Beitrag.aufforderung(PDFLib, v, offen, { ...opts, qr: await bwQr(), epc: QrStempel.epc, erinnerung: true })], bwDateiname('Zahlungserinnerungen', v), { type: 'application/pdf' })]);
    }
    const eur = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    // app-v388: Rücklastschriften mit Grund und Handlungshinweis melden (Mitglied über Mandatsreferenz/IBAN zugeordnet)
    const rl = Bank.ruecklastschriften(txs, { posten: LS.get('sepaStand', []) });
    if (rl.length) toast(I18N.t(`${rl.length} Rücklastschrift(en): `) + rl.slice(0, 4).map(r => `${r.mitglied || r.name || '–'} ${eur(Math.abs(r.betrag))} – ${I18N.t(r.grund)}`).join(' · ') + '. ' + I18N.t(rl[0].hinweis), 20000);
    status(`Abgleich: ${a.anzahl.bezahlt} bezahlt, ${a.anzahl.teilweise} teilweise, ${a.anzahl.offen} offen – offen zusammen ${eur(a.summe.offen)}.${a.nichtZugeordnet ? ` ${a.nichtZugeordnet} Gutschrift(en) ohne Zuordnung.` : ''}`);
  } catch (err) { noteError(err, 'Beiträge abgleichen'); fdMsg($('#bwMsg'), [`Abgebrochen: ${err.message}`]); }
};
/* ---------- Mitgliederversammlung: Einladung, Anwesenheitsliste, Protokoll (js/versammlung.js, app-v321) ---------- */
const mvDatum = () => { const s = $('#mvDatum').value; if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mvAngaben = () => ({ verein: $('#mvName').value.trim(), anschrift: $('#mvAdr').value.trim(), ort: $('#mvOrt').value.trim(), online: $('#mvOnline').value.trim(),
  datum: mvDatum(), uhrzeit: $('#mvZeit').value, art: document.querySelector('input[name="mvArt"]:checked')?.value || 'ordentliche', tops: $('#mvTops').value,
  wochen: +$('#mvFrist').value, antragsTage: +$('#mvAntrag').value, unterzeichner: $('#mvUnt').value.trim(), funktion: $('#mvFunk').value.trim(),
  teile: { einladung: $('#mvEinl').checked, anwesenheit: $('#mvAnw').checked, protokoll: $('#mvProt').checked } });
function mvFristZeigen() {
  const d = mvDatum(), out = $('#mvFristOut'); if (!d) { out.textContent = ''; return; }
  const f = Versammlung.fristen(d, { wochen: +$('#mvFrist').value, antragsTage: +$('#mvAntrag').value });
  out.textContent = f.hinweise.length ? f.hinweise.map(h => I18N.t(h)).join(' ') : I18N.t(`Die Einladung muss bis ${Versammlung.datum(f.zugang)} zugehen: per E-Mail spätestens am ${Versammlung.datum(f.email)} senden, per Brief spätestens am ${Versammlung.datum(f.brief)} einwerfen.`);
  out.classList.toggle('warn', f.hinweise.length > 0);
}
['#mvDatum', '#mvFrist', '#mvAntrag'].forEach(s => $(s).addEventListener('input', mvFristZeigen));
$('#btnMv').onclick = async () => {
  closeMenu?.(); await window.lateReady();
  const v = LS.get('mvVerein', null), alt = LS.get('vvVerein', null) || LS.get('kbVerein', null), z = LS.get('zuwVerein', null);   // Vereinsangaben aus anderen Vereinsdialogen übernehmen
  $('#mvName').value = v?.verein || alt?.verein || z?.aussteller?.name || ''; $('#mvAdr').value = v?.anschrift || alt?.anschrift || z?.aussteller?.anschrift || '';
  if (v) { $('#mvOrt').value = v.ort || ''; $('#mvOnline').value = v.online || ''; $('#mvTops').value = v.tops || ''; $('#mvUnt').value = v.unterzeichner || ''; $('#mvFunk').value = v.funktion || ''; $('#mvFrist').value = String(v.wochen || 2); $('#mvAntrag').value = String(v.antragsTage ?? 7); }
  $('#mvMsg').textContent = ''; mvFristZeigen(); $('#mvDlg').showModal(); $('#mvName').focus();
};
$('#mvCancel').onclick = () => $('#mvDlg').close();
async function mvErstellen(mitglieder) {
  const v = mvAngaben();
  if (!v.verein) { $('#mvName').focus(); return; }
  if (!v.datum) { $('#mvMsg').textContent = I18N.t('Bitte das Datum der Versammlung angeben.'); $('#mvDatum').focus(); return; }
  const { datum, teile, ...merken } = v; LS.set('mvVerein', merken);
  try {
    const r = await Versammlung.erzeugen(PDFLib, { ...v, mitglieder }, await zuwOpts());
    $('#mvDlg').close();
    const name = `Mitgliederversammlung ${Versammlung.datum(v.datum)} ${v.verein.replace(/[\\/:*?"<>|]+/g, ' ')}`.replace(/\.+$/, '');
    await importFiles([new File([r.bytes], name + '.pdf', { type: 'application/pdf' })]);
    const f = r.fristen;
    status(f.hinweise.length ? I18N.t(f.hinweise[0]) : r.briefe ? I18N.t(`${r.briefe} Einladungen erstellt – per Brief spätestens am ${Versammlung.datum(f.brief)} einwerfen, per E-Mail spätestens am ${Versammlung.datum(f.email)} senden.`)
      : I18N.t(`Unterlagen erstellt – Einladung per E-Mail spätestens am ${Versammlung.datum(f.email)} senden, per Brief spätestens am ${Versammlung.datum(f.brief)} einwerfen.`));
  } catch (err) { noteError(err, 'Mitgliederversammlung'); $('#mvMsg').textContent = I18N.t('Abgebrochen:') + ' ' + err.message; }
}
$('#mvForm').onsubmit = e => { e.preventDefault(); mvErstellen(null); };
$('#mvListe').onclick = () => { if (!$('#mvName').value.trim()) { $('#mvName').focus(); return; } if (!mvDatum()) { $('#mvDatum').focus(); $('#mvMsg').textContent = I18N.t('Bitte das Datum der Versammlung angeben.'); return; } $('#mvIn').click(); };
$('#mvIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const t = Versammlung.ausTabelle(await fdReadTable(f));
    if (!t.mitglieder.length) { $('#mvMsg').textContent = I18N.t(t.fehler[0]); return; }
    await mvErstellen(t.mitglieder);
  } catch (err) { noteError(err, 'Mitgliederversammlung'); $('#mvMsg').textContent = I18N.t('Abgebrochen:') + ' ' + err.message; }
};
/* ---------- Kassenbericht für die Mitgliederversammlung (js/kassenbericht.js, app-v316) ---------- */
$('#btnKb').onclick = async () => {
  closeMenu?.(); await window.lateReady();
  const v = LS.get('kbVerein', null), z = LS.get('zuwVerein', null), vv = LS.get('vvVerein', null), prof = LS.get('profile', {}) || {};
  $('#kbVerein').value = v?.verein || z?.aussteller?.name || vv?.verein || ''; $('#kbWart').value = v?.kassenwart || [prof.vorname, prof.nachname].filter(Boolean).join(' ');
  $('#kbOrt').value = v?.ort || z?.ort || prof.ort || ''; $('#kbAnfang').value = ''; $('#kbEnde').value = ''; $('#kbCsv').checked = !!v?.csv;
  $('#kbMsg').textContent = ''; $('#kbDlg').showModal(); ($('#kbVerein').value ? $('#kbAnfang') : $('#kbVerein')).focus();
};
$('#kbCancel').onclick = () => $('#kbDlg').close();
$('#kbForm').onsubmit = e => { e.preventDefault(); if (!$('#kbVerein').value.trim()) { $('#kbVerein').focus(); return; } $('#kbIn').click(); };
$('#kbIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    // CAMT.053 (XML) über den Kontoabgleich lesen, sonst CSV/Excel
    const rows = /\.xml$/i.test(f.name) ? [['Datum', 'Name', 'Verwendungszweck', 'Betrag'], ...Bank.parseCamt(await f.text()).map(t => [t.date, t.name, t.purpose, t.amount])] : null;
    const t = Kassenbericht.ausTabelle(rows || await fdReadTable(f));
    if (!t.buchungen.length) { fdMsg($('#kbMsg'), t.fehler.length ? t.fehler.slice(0, 3) : ['In der Datei wurden keine Buchungen gefunden.']); return; }
    const num = s => { const n = Kassenbericht.zahl(s); return isFinite(n) ? n : null; };   // auch negativ (Konto im Minus)
    const anfang = num($('#kbAnfang').value) ?? t.anfang ?? 0, kontostand = num($('#kbEnde').value) ?? t.ende ?? null;
    const d = { verein: $('#kbVerein').value.trim(), kassenwart: $('#kbWart').value.trim(), ort: $('#kbOrt').value.trim(), buchungen: t.buchungen, anfang, kontostand };
    LS.set('kbVerein', { verein: d.verein, kassenwart: d.kassenwart, ort: d.ort, csv: $('#kbCsv').checked });
    const a = Kassenbericht.auswerten(d.buchungen, { anfang, kontostand });
    const bytes = await Kassenbericht.erzeugen(PDFLib, d, await zuwOpts());
    if ($('#kbCsv').checked) download(new TextEncoder().encode(Kassenbericht.toCsv(d.buchungen)), `Buchungen-${a.jahr}-mit-Kategorien.csv`, 'text/csv');
    $('#kbDlg').close();
    await importFiles([new File([bytes], `Kassenbericht ${a.jahr} ${d.verein.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\.+$/, '')}.pdf`, { type: 'application/pdf' })]);
    status(`Kassenbericht ${a.jahr} erstellt: ${a.anzahl} Buchungen, Endbestand ${a.ende.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €.${t.fehler.length ? ` ${t.fehler.length} Zeilen übersprungen.` : ''} ${a.hinweise.find(h => /weicht|Freigrenze/.test(h)) || ''}`.trim());
    // Übungsleiter- und Ehrenamtszahlungen je Person (app-v323): Namen nur hier für den Kassenwart, im PDF ohne Namen
    const pp = a.pauschalen.filter(p => p.status !== 'ok');
    if (pp.length) {
      const eur = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
      const lab = { ueber: I18N.t('über dem Freibetrag'), pruefen: I18N.t('über der Ehrenamtspauschale – nur als Übungsleiter steuerfrei'), nah: I18N.t('Freibetrag fast erreicht') };
      toast(I18N.t('Übungsleiter- und Ehrenamtszahlungen prüfen:') + ' ' + pp.slice(0, 6).map(p => `${p.name} ${p.jahr}: ${eur(p.summe)} (${lab[p.status]}, ${I18N.t('Grenze')} ${eur(p.art === 'offen' && p.status === 'ueber' ? Kassenbericht.freibetrag(p.jahr).ul : p.grenze)})`).join(' · ') + (pp.length > 6 ? ' …' : ''), 15000);
    }
  } catch (err) { noteError(err, 'Kassenbericht'); fdMsg($('#kbMsg'), [`Abgebrochen: ${err.message}`]); }
};
$('#btnBewirt').onclick = () => {
  closeMenu?.();
  if (!state.pages.length) return status('Zuerst den Gaststättenbeleg öffnen oder fotografieren.');
  const m = state.meta || {};
  $('#bewTag').value = m.date || ''; $('#bewOrt').value = m.sender || ''; $('#bewBetrag').value = m.amount || '';
  const prof = LS.get('profile', {}) || {};   // Vorschlag aus „Meine Angaben“
  $('#bewGast').value = LS.get('bewGast', [[prof.vorname, prof.nachname].filter(Boolean).join(' ') || S.author, prof.firma].filter(Boolean).join(', '));
  $('#bewDlg').showModal(); (m.date ? $('#bewPers') : $('#bewTag')).focus();
};
$('#bewCancel').onclick = () => $('#bewDlg').close();
async function bewPdf(v) {
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...String(s)].filter(ch => ch === '\n' || cs.has(ch.codePointAt(0))).join('');
  const W = 595.28, H = 841.89, L = mm(22), R = W - mm(20), dark = rgb(0.1, 0.1, 0.1), grey = rgb(0.4, 0.4, 0.4), page = doc.addPage([W, H]);
  let y = mm(25);
  const txt = (t, x, yy, s = 11, c = dark) => page.drawText(safe(t), { x, y: H - yy, size: s, font, color: c });
  const wrap = (t, x, s = 11) => { for (const para of safe(t).split('\n')) { let line = '';
    for (const w of para.split(/\s+/)) { const tt = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(tt, s) > R - x) { txt(line, x, y, s); y += s * 1.45; line = w; } else line = tt; }
    txt(line, x, y, s); y += s * 1.45; } };
  txt('Bewirtungsbeleg', L, y, 17); y += 16;
  y += 2; wrap('Angaben zum Nachweis der Höhe und der betrieblichen Veranlassung von Bewirtungsaufwendungen (§ 4 Abs. 5 Satz 1 Nr. 2 EStG)', L, 8.5); y += 14;
  const field = (label, value) => { txt(label, L, y, 9, grey); y += 14; wrap(value || '–', L); y += 10; page.drawLine({ start: { x: L, y: H - y + 6 }, end: { x: R, y: H - y + 6 }, thickness: 0.4, color: rgb(0.8, 0.8, 0.8) }); y += 8; };
  field('Tag der Bewirtung', v.tag ? Fristen.de(v.tag) : '');
  field('Ort der Bewirtung', v.ort);
  field('Bewirtete Personen', v.pers);
  field('Anlass der Bewirtung', v.anlass);
  field('Höhe der Aufwendungen', [v.betrag && 'Betrag laut Rechnung: ' + v.betrag, v.trink && 'Trinkgeld: ' + v.trink].filter(Boolean).join('\n'));
  field('Gastgeber', v.gast);
  y += 30; txt('Ort, Datum', L, y + 14, 8.5, grey); txt('Unterschrift des Gastgebers', L + mm(80), y + 14, 8.5, grey);
  page.drawLine({ start: { x: L, y: H - y }, end: { x: L + mm(65), y: H - y }, thickness: 0.6, color: dark });
  page.drawLine({ start: { x: L + mm(80), y: H - y }, end: { x: R, y: H - y }, thickness: 0.6, color: dark });
  y += 40; wrap('Gehört zur beigefügten Rechnung der Gaststätte (maschinell erstellt, mit Angaben der technischen Sicherheitseinrichtung). Die Rechnung muss den Namen des bewirtenden Unternehmens enthalten, wenn der Rechnungsbetrag 250 € übersteigt.', L, 8);
  doc.setTitle('Bewirtungsbeleg'); doc.setLanguage('de-DE');
  return doc.save();
}
$('#bewForm').onsubmit = async e => {
  e.preventDefault();
  const v = { tag: $('#bewTag').value, ort: $('#bewOrt').value.trim(), pers: $('#bewPers').value.trim(), anlass: $('#bewAnlass').value.trim(),
    betrag: $('#bewBetrag').value.trim(), trink: $('#bewTrink').value.trim(), gast: $('#bewGast').value.trim() };
  LS.set('bewGast', v.gast); $('#bewDlg').close();
  // hinter der letzten Seite des aktuellen Belegs einfügen (nicht ans Ende aller geöffneten Dateien)
  const g = anlGroups().find(x => x.pages.includes(cur())) || { pages: [state.pages[state.pages.length - 1]] }, after = g.pages[g.pages.length - 1];
  const before = state.pages.length;
  await importFiles([new File([await bewPdf(v)], 'Bewirtungsbeleg.pdf', { type: 'application/pdf' })]);
  const added = state.pages.splice(before);
  if (added.length) { const at = state.pages.indexOf(after) + 1; state.pages.splice(at, 0, ...added); state.sel = at; state.dirty = true; refresh(); }
  status('Bewirtungsbeleg angefügt – jetzt unterschreiben (Werkzeug „Unterschrift“) und speichern.');
};

$('#btnAnl').onclick = () => {
  if (!state.pages.length) return;
  anlList = anlGroups();
  const l = anlLand(), key = l === 'DE' ? 'anlPre' : 'anlPre' + l;
  $('#anlPre').setAttribute('list', l === 'DE' ? 'anlPreL' : 'anlPre' + l);
  $('#anlPre').value = LS.get(key, Land.anlageVorgabe(l)); anlRender(); $('#anlDlg').showModal();
};
['anlPre', 'anlStart'].forEach(id => $('#' + id).oninput = anlRender);
$('#anlCancel').onclick = () => $('#anlDlg').close();
async function anlIndexPdf(rows) {
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...String(s)].filter(ch => cs.has(ch.codePointAt(0))).join('');
  const W = 595.28, H = 841.89, L = mm(25), dark = rgb(0.1, 0.1, 0.1);
  let page = doc.addPage([W, H]), y = mm(30);
  const txt = (t, x, yy, s = 11) => page.drawText(safe(t), { x, y: H - yy, size: s, font, color: dark });
  const verz = Land.anlage(anlLand()).verz;
  txt(verz, L, y, 16); y += 12;
  if (state.meta?.reference) { y += 14; txt('Aktenzeichen: ' + state.meta.reference, L, y, 10); }
  y += 26;
  for (const r of rows) {
    if (y > H - mm(25)) { page = doc.addPage([W, H]); y = mm(25); }
    txt(r.label, L, y, 11); const words = safe(r.title).split(/\s+/); let line = '', yy = y;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(t, 11) > W - L - mm(35) - mm(20) - 60) { txt(line, L + mm(35), yy); yy += 14; line = w; } else line = t; }
    if (line) txt(line, L + mm(35), yy);
    txt(r.pages, W - mm(20) - 50, y, 9); y = yy + 22;
  }
  doc.setTitle(verz); doc.setLanguage({ AT: 'de-AT', CH: 'de-CH' }[anlLand()] || 'de-DE');
  return doc.save();
}
$('#anlForm').onsubmit = async e => {
  e.preventDefault();
  const pre = $('#anlPre').value.trim(), land = anlLand(), wort = Land.anlage(land).wort; LS.set(land === 'DE' ? 'anlPre' : 'anlPre' + land, pre); $('#anlDlg').close();
  // Stempel: alte Anlagen-Stempel ersetzen
  await undoGroup(async () => {
    for (const p of state.pages) if (p.annots.some(a => a.anl)) { pushUndo(p); p.annots = p.annots.filter(a => !a.anl); }
    if ($('#anlStamp').checked) anlList.forEach((g, i) => {
      const p = g.pages[0], w = 0.2, ar = (p.w && p.h) ? p.w / p.h : 0.707, h = 0.05 * ar;
      pushUndo(p); p.annots.push({ id: ++uid, type: 'stamp', anl: true, text: anlLabel(i), color: '#111111', x: 1 - w - 0.04, y: 0.025, w, h });
    });
  });
  state.dirty = true; renderAnns(); renderThumbs();
  const rows = anlList.map((g, i) => { const a = state.pages.indexOf(g.pages[0]) + 1, b = state.pages.indexOf(g.pages[g.pages.length - 1]) + 1; return { label: anlLabel(i), title: g.title, pages: g.pages.length === 1 ? '1 S.' : `${g.pages.length} S.`, from: a, to: b }; });
  if ($('#anlEach').checked) {
    const files = [];
    if ($('#anlIndex').checked) files.push({ name: BeaCheck.safeName(anlInfo(0).verzDatei) + '.pdf', data: await anlIndexPdf(rows) });   // sortiert vor der ersten Anlage
    for (const [i, g] of anlList.entries()) {
      status(`Speichere ${anlLabel(i)} (${i + 1} von ${anlList.length}) …`, i / anlList.length);
      const stem = BeaCheck.safeName(`${anlInfo(i).datei}_${g.title}`, BeaCheck.MAX_NAME - 4);
      files.push({ name: stem + '.pdf', data: await buildPdf(g.pages, state.meta, { pdfa: true, bea: true, onPage: () => {}, noOcr: true }) });
    }
    const batch = BeaCheck.checkBatch(files.map(f => ({ name: f.name, size: f.data.length }))), bad = [];
    for (const f of files) { const r = await BeaCheck.checkPdf(f.data, { name: f.name }); if (!r.ok) bad.push(f.name); }
    let where;
    if (state.outDir) { for (const f of files) await writeUnique(state.outDir, f.name, f.data); where = state.outDir.name; }
    else where = await deliver(Tools.zip(files), BeaCheck.safeName(`${wort}n_${pre}_${baseName()}`) + '.zip', 'application/zip');
    const ok = batch.ok && !bad.length, tail = ok ? (land === 'DE' ? ' – beA-tauglich (ERVB 2025).' : '') : ' – bitte prüfen: ' + [...batch.items.map(i => i.text), ...bad].join('; ');
    status(!where ? 'Speichern abgebrochen.' : land === 'DE' ? `${anlList.length} Anlage(n) gespeichert: ${where}${tail}` : `${anlList.length} Beilage(n) gespeichert: ${where}${tail}`);
  } else if ($('#anlIndex').checked) {
    const before = state.pages.length;
    await importFiles([new File([await anlIndexPdf(rows)], Land.anlage(land).verz + '.pdf', { type: 'application/pdf' })]);
    const added = state.pages.splice(before);   // Verzeichnis an den Anfang
    state.pages.unshift(...added); state.sel = 0; refresh();
    status(land === 'DE' ? `${anlList.length} Anlage(n) nummeriert, Anlagenverzeichnis als erste Seite eingefügt.` : `${anlList.length} Beilage(n) nummeriert, Beilagenverzeichnis als erste Seite eingefügt.`);
  } else status(land === 'DE' ? `${anlList.length} Anlage(n) nummeriert.` : `${anlList.length} Beilage(n) nummeriert.`);
};


/* ---------- Prüfbericht der Barrierefreiheit (nach „Barrierefrei speichern“); die Prüfung selbst steckt in der Vorabprüfung ---------- */
$('#a11yClose').onclick = () => $('#a11yDlg').close();
$('#a11yFix').onclick = () => { $('#a11yDlg').close(); a11yMake(); };
$('#btnA11yMake').onclick = () => { closeMenu(); a11yMake(); };


/* ---------- Eingangsstempel mit fortlaufender Eingangsnummer (beim Ablegen) ---------- */
async function stampInNo(pages, meta) {
  if (!S.inStamp || !pages.length) return;
  const year = new Date().getFullYear(), inNo = Journal.nextInNo(await journalAll().catch(() => jLocal()), year, LS.get('inNoLast', ''));
  LS.set('inNoLast', inNo); meta.inNo = inNo;
  const p = pages[0], w = 0.3, h = w * 0.3 * p.w / p.h;
  // oben rechts, wo meist Platz ist (Briefkopf-Bereich wird überdeckt, darum leicht transparent wirkende Farbe)
  p.annots = p.annots.filter(a => !a.inNo);
  p.annots.push({ id: ++uid, type: 'stamp', inNo: true, text: `EINGANG ${new Date().toLocaleDateString('de-DE')}\nNr. ${inNo}`, color: '#1d4ed8', x: 1 - w - 0.035, y: 0.02, w, h });
}


/* ---------- Aufbewahrung abgelaufen: Belege in einen Unterordner verschieben (nichts wird gelöscht) ---------- */
$('#jRetainMove').onclick = async () => {
  const list = jList.filter(e => !e.extra && e.file && !e.retainMoved && Journal.retention(e, new Date(), retLand()).expired);
  if (!list.length || !state.outDir) return;
  if (!confirm(`${list.length} Beleg(e) haben die gesetzliche Aufbewahrungsfrist überschritten.\n\nIn den Unterordner „_Aufbewahrung abgelaufen“ verschieben? Es wird nichts gelöscht – dort können Sie die Dateien prüfen und selbst entsorgen.\n\nHinweis: Die Fristen (${retLand() === 'AT' ? '7 Jahre nach § 132 BAO' : retLand() === 'CH' ? '10 Jahre nach Art. 958f OR' : '8 Jahre Buchungsbelege, 6 Jahre Geschäftsbriefe, 10 Jahre Bücher'}) sind eine Orientierung, keine Rechtsberatung. Bei laufenden Prüfungen oder Verfahren gelten längere Fristen.`)) return;
  const target = await state.outDir.getDirectoryHandle('_Aufbewahrung abgelaufen', { create: true });
  let moved = 0;
  for (const e of list) {
    try {
      const parts = e.file.split('\\'); let dir = state.outDir;
      for (const seg of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(seg);
      const name = parts[parts.length - 1], f = await (await dir.getFileHandle(name)).getFile();
      const w = await (await target.getFileHandle(name, { create: true })).createWritable(); await w.write(await f.arrayBuffer()); await w.close();
      await dir.removeEntry(name);
      await updateEntry(e.id, { file: '_Aufbewahrung abgelaufen\\' + name, retainMoved: true });
      moved++;
    } catch (err) { console.warn('Verschieben', e.file, err); }
  }
  jList = await journalAll(); renderJournal(); renderDeadlines();
  status(`${moved} Beleg(e) nach „_Aufbewahrung abgelaufen“ verschoben.`);
};


/* ---------- Kontoauszug abgleichen: bezahlte Rechnungen im Posteingangsbuch erkennen ---------- */
$('#jBank').onclick = () => $('#jBankFile').click();
$('#jBankFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const buf = new Uint8Array(await f.arrayBuffer());
  let text = new TextDecoder('utf-8').decode(buf); if (text.includes('\uFFFD')) text = new TextDecoder('windows-1252').decode(buf);   // ältere CSV-Exporte
  const txs = Bank.parse(text, f.name);
  if (!txs.length) return toast('In der Datei wurden keine Umsätze gefunden. Bitte im Online-Banking „CSV“ oder „CAMT (XML)“ exportieren.', 7000);
  const matches = Bank.match(txs, await journalAll());
  const eur = n => I18N.fmtMoney(Math.abs(n)), de = d => d ? I18N.fmtDate(d) : '';
  $('#bankWhat').textContent = `${txs.length} Umsätze gelesen (${f.name}). ${matches.length ? `${matches.length} offene Rechnung(en) wurden bezahlt:` : 'Keine offene Rechnung aus dem Posteingangsbuch passt dazu.'}`;
  const rl = Bank.ruecklastschriften(txs, {});   // app-v388: zurückgegebene Lastschriften gesondert zeigen
  $('#bankList').innerHTML = matches.map((m, i) => `<label class="bankrow"><input type="checkbox" data-i="${i}" ${m.sure ? 'checked' : ''}>
    <span><b>${esc([m.entry.type, m.entry.sender].filter(Boolean).join(' · '))}</b>${m.sure ? '' : ' <span class="qbadge" style="background:#fff3c4;color:#7a5a00">prüfen</span>'}
    <small>bezahlt am ${de(m.tx.date)} an ${esc(m.tx.name || '–')} · ${esc(m.why)}${m.tx.purpose ? ` · „${esc(m.tx.purpose.slice(0, 60))}“` : ''}</small></span><span class="amt">${eur(m.tx.amount)}</span></label>`).join('')
    + (rl.length ? `<h4 style="margin:12px 0 4px">${esc(I18N.t('Rücklastschriften'))}</h4>` + rl.map(r => `<div class="bankrow"><span><b>${esc(r.name || '–')}</b> <span class="qbadge" style="background:#fde2e1;color:#8a1c14">${esc(I18N.t(r.grund))}</span>
    <small>${de(r.datum)}${r.mandat ? ` · Mandat ${esc(r.mandat)}` : ''}${r.entgelt ? ` · ${esc(I18N.t('Entgelt'))} ${eur(r.entgelt)}` : ''} · ${esc(I18N.t(r.hinweis))}</small></span><span class="amt">${eur(r.betrag)}</span></div>`).join('') : '');
  $('#bankOk').hidden = !matches.length;
  $('#bankOk').onclick = async () => {
    const pick = [...document.querySelectorAll('#bankList input:checked')].map(x => matches[+x.dataset.i]);
    for (const m of pick) await updateEntry(m.entry.id, { status: 'bezahlt', done: true, paidOn: m.tx.date });
    $('#bankDlg').close(); jList = await journalAll(); renderJournal(); renderDeadlines();
    status(`${pick.length} Rechnung(en) als bezahlt markiert.`);
  };
  $('#bankCancel').onclick = () => $('#bankDlg').close();
  $('#bankDlg').showModal();
};


/* ---------- Wiedervorlage: Brief erscheint am gewählten Tag wieder auf der Startseite ---------- */
const isoIn = days => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
$('#m-wv').addEventListener('input', e => { state.wv = e.target.value; });
$('#m-wvq').onchange = e => { if (!e.target.value) return; state.wv = $('#m-wv').value = isoIn(+e.target.value); e.target.value = ''; status(`Wiedervorlage am ${fmtDate(state.wv)} – der Brief erscheint dann wieder auf der Startseite.`); };
$('#jBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-wvclear]'); if (!b) return;
  e.stopPropagation(); await updateEntry(b.dataset.wvclear, { wv: '' }); jList = await journalAll(); renderJournal();
});


/* ---------- Ablage je Firma: mehrere Ablageordner, Zuordnung über den Empfänger im Anschriftfeld ---------- */
let routes = [];   // [{ key: 'Mentor GmbH', handle: FileSystemDirectoryHandle }]
idb.get('routes').then(r => { routes = Array.isArray(r) ? r.filter(x => x?.handle) : []; renderRoutes(); }).catch(() => {});
function renderRoutes() {
  $('#routeList').innerHTML = routes.map((r, i) => `<div class="routerow"><span><b>${esc(r.key)}</b> → ${esc(r.handle.name)}</span><button type="button" class="linkbtn" data-rdel="${i}">entfernen</button></div>`).join('');
  $('#routeAdd').hidden = !window.showDirectoryPicker;
}
$('#routeList').addEventListener('click', e => { const b = e.target.closest('[data-rdel]'); if (!b) return; routes.splice(+b.dataset.rdel, 1); idb.set('routes', routes); renderRoutes(); });
$('#routeAdd').onclick = async () => {
  const key = (prompt('Firmenname, wie er im Anschriftfeld der Briefe steht (z. B. „Mentor GmbH“ oder „Mertens GmbH“):') || '').trim();
  if (key.length < 3) return;
  try { const handle = await showDirectoryPicker({ id: 'mpdf-route', mode: 'readwrite' }); routes.push({ key, handle }); idb.set('routes', routes); renderRoutes(); status(`Briefe an „${key}“ werden in „${handle.name}“ abgelegt.`); }
  catch (e) { if (e.name !== 'AbortError') status(e.message); }
};
// Nach der Briefanalyse: passenden Ablageordner wählen (Rechte werden beim Ablegen – mit Klick – abgefragt)
let routeBase = null;
window.routeForLetter = () => {
  if (!routes.length || !state.pages.length) return;
  const i = Letter.pickRoute(pageText(state.pages.find(p => !p.blank)), routes);
  if (i < 0) { if (routeBase && state.outDir !== routeBase) { state.outDir = routeBase; } return; }
  if (!routeBase || !routes.some(r => r.handle === state.outDir)) routeBase = state.outDir;
  if (state.outDir !== routes[i].handle) { state.outDir = routes[i].handle; state.route = routes[i].key; status(`Brief an ${routes[i].key} – Ablage: ${routes[i].handle.name}`); }
};


/* ---------- E-Rechnung schreiben (ZUGFeRD-PDF / XRechnung nach EN 16931) – lokal erzeugt ---------- */
const EI_S = ['name', 'street', 'zip', 'city', 'vatId', 'taxNo', 'iban', 'bic', 'contact', 'phone', 'email'], EI_B = ['name', 'street', 'zip', 'city', 'email'];
const eur = n => I18N.fmtMoney(n);   // nur Anzeige im Formular; die Rechnung selbst formatiert deutsch (money)
// Steuersätze je Land des Verkäufers (Lücke B36): Deutschland 19/7, Österreich 20/13/10, Schweiz 8,1/3,8/2,6 (seit 2024)
const EI_VAT = { DE: [19, 7], AT: [20, 13, 10], CH: [8.1, 3.8, 2.6] };
const einvVatOpts = (c, sel) => { const r = [...(EI_VAT[c] || EI_VAT.DE), 0], v = sel !== '' && sel != null && r.includes(+sel) ? +sel : r[0];
  return r.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x ? String(x).replace('.', ',') + ' %' : '0 % (Kleinunternehmer)'}</option>`).join(''); };
function einvLine(l = {}) {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td><input data-k="name" aria-label="Bezeichnung" value="${esc(l.name || '')}" placeholder="z. B. Beratung"></td>
    <td><input data-k="qty" aria-label="Menge" type="number" min="0" step="any" value="${l.qty ?? 1}" style="width:80px"></td>
    <td><select data-k="unit" aria-label="Einheit">${['Stück', 'Std', 'Tag', 'Monat', 'Pauschale', 'kg', 'm', 'km', 'l'].map(u => `<option ${u === (l.unit || 'Stück') ? 'selected' : ''}>${u}</option>`).join('')}</select></td>
    <td><input data-k="price" aria-label="Einzelpreis netto in Euro" type="number" step="any" min="0" value="${l.price ?? ''}" placeholder="0,00" style="width:120px"></td>
    <td><select data-k="vat" aria-label="Umsatzsteuer">${einvVatOpts($('#ei-s-country')?.value, l.vat)}</select></td>
    <td class="num" data-sum></td><td><button type="button" class="linkbtn" data-del aria-label="Position entfernen" title="Position entfernen">✕</button></td>`;
  $('#ei-lines').append(tr);
}
function einvRead() {
  const v = id => $('#' + id).value.trim(), today = new Date(), days = +$('#ei-days').value, skD = +$('#ei-sk-days').value || 0, skP = +$('#ei-sk-pct').value || 0;
  // in UTC rechnen – lokales setDate über die Zeitumstellung ergab einen Tag zu früh (app-v388)
  const due = (() => { const s = v('ei-date') || new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); })();
  const r = {
    number: v('ei-no'), date: v('ei-date'), delivery: v('ei-deliv'), due: days ? due : '', buyerRef: v('ei-ref'),
    terms: skD && skP ? `${days ? `Zahlbar bis ${due.split('-').reverse().join('.')} ohne Abzug` : 'Zahlbar ohne Abzug'}, bei Zahlung innerhalb von ${skD} Tagen ${String(skP).replace('.', ',')} % Skonto`
      : days ? `Zahlbar ohne Abzug innerhalb von ${days} Tagen bis ${due.split('-').reverse().join('.')}` : 'Zahlbar sofort ohne Abzug',
    seller: { ...Object.fromEntries(EI_S.map(k => [k, v('ei-s-' + k)])), country: $('#ei-s-country').value },
    buyer: { ...Object.fromEntries(EI_B.map(k => [k, v('ei-b-' + k)])), vatId: v('ei-b-vatId'), country: (v('ei-b-country') || $('#ei-s-country').value).toUpperCase() },
    // app-v388: Steuerfall, Leistungszeitraum, Skonto, Nachlass (je Steuersatz, damit die Steuer stimmt), Währung
    taxCase: $('#ei-case').value || undefined, periodStart: v('ei-from') || undefined, periodEnd: v('ei-to') || undefined,
    skonto: skD && skP ? { days: skD, percent: skP } : undefined,
    currency: $('#ei-s-country').value === 'CH' ? 'CHF' : undefined,
    kind: $('#ei-kind').value || undefined, refNo: $('#ei-kind').value ? v('ei-refNo') : '', refDate: $('#ei-kind').value ? v('ei-refDate') : '',
    lines: [...$('#ei-lines').children].map(tr => Object.fromEntries([...tr.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.dataset.k === 'name' || i.dataset.k === 'unit' ? i.value.trim() : i.value === '' ? '' : +i.value])))
      .filter(l => l.name || l.price),
  };
  const al = +$('#ei-al-pct').value || 0;
  if (al > 0) r.allowances = [...new Set(r.lines.map(l => r.taxCase ? 0 : +l.vat))].map(vat => ({ reason: 'Nachlass', percent: al, ...(r.taxCase ? {} : { vat }) }));
  return r;
}
function einvRender() {
  const inv = einvRead(), t = EInvoiceOut.totals(inv);
  [...$('#ei-lines').children].forEach(tr => { const q = +tr.querySelector('[data-k=qty]').value || 0, p = +tr.querySelector('[data-k=price]').value || 0; tr.querySelector('[data-sum]').textContent = eur(Math.round(q * p * 100) / 100); });
  $('#ei-sum').innerHTML = `${t.allowances?.length ? `Positionen ${eur(t.lineTotal)}<br>${t.allowances.map(a => `${a.charge ? 'Zuschlag' : 'Nachlass'}${a.percent != null ? ` ${a.percent} %` : ''}: ${a.charge ? '' : '−'}${eur(a.amount)}`).join('<br>')}<br>` : ''}Netto ${eur(t.net)}<br>${t.taxes.map(x => x.cat !== 'S' ? `Keine USt – ${esc(x.reason || '')}` : `USt ${x.rate} % auf ${eur(x.basis)}: ${eur(x.tax)}`).join('<br>')}<br><b>Gesamt ${eur(t.gross)}${t.currency && t.currency !== 'EUR' ? ' ' + t.currency : ''}</b>`;
}
async function openEinv() {
  await window.lateReady();   // EInvoiceOut im späten Bündel
  closeMenu();
  const s = LS.get('einvSeller', null), today = todayStr();   // lokaler Kalendertag (nicht UTC)
  for (const k of EI_S) $('#ei-s-' + k).value = s?.[k] || '';
  if (!s) { const own = (LS.get('ownAddress', '') || '').split('\n'); $('#ei-s-name').value = own[0] || ''; $('#ei-s-street').value = own[1] || ''; const m = (own[2] || '').match(/^(\d{5})\s+(.+)$/); if (m) { $('#ei-s-zip').value = m[1]; $('#ei-s-city').value = m[2]; } $('#ei-s-contact').value = LS.get('signName', '') || ''; }
  for (const k of EI_B) $('#ei-b-' + k).value = '';
  for (const id of ['ei-b-vatId', 'ei-b-country', 'ei-from', 'ei-to', 'ei-sk-days', 'ei-sk-pct', 'ei-al-pct']) $('#' + id).value = '';
  $('#ei-case').value = ''; $('#ei-s-country').value = s?.country || 'DE';
  $('#ei-kind').value = ''; $('#ei-refNo').value = $('#ei-refDate').value = ''; einvKindSync();
  // Kundenliste (app-v388): frühere Empfänger zur Auswahl
  $('#ei-buyers').innerHTML = LS.get('einvBuyers', []).map(b => `<option value="${esc(b.name)}">${esc([b.zip, b.city].filter(Boolean).join(' '))}</option>`).join('');
  $('#ei-ref').value = ''; $('#ei-no').value = EInvoiceOut.nextNumber(LS.get('einvLast', ''), new Date().getFullYear());
  $('#ei-date').value = $('#ei-deliv').value = today;
  $('#ei-lines').innerHTML = ''; einvLine(); $('#ei-err').innerHTML = '';
  einvRender(); $('#einvDlg').showModal(); $(s ? '#ei-b-name' : '#ei-s-name').focus();
}
$('#tileEinv').onclick = openEinv; $('#btnEinv').onclick = openEinv;
// Gutschrift/Rechnungskorrektur: Bezug auf die ursprüngliche Rechnung (app-v388)
function einvKindSync() { const k = $('#ei-kind').value; $('#ei-refRow').hidden = $('#ei-refDRow').hidden = !k; }
$('#ei-kind').addEventListener('change', einvKindSync);
// Land gewechselt: Steuersätze der Positionen anpassen (gleicher Satz bleibt, sonst Regelsatz des Landes)
$('#ei-s-country').addEventListener('change', () => { for (const sel of $('#ei-lines').querySelectorAll('[data-k=vat]')) sel.innerHTML = einvVatOpts($('#ei-s-country').value, sel.value); einvRender(); });
// Gewählten früheren Empfänger mit Anschrift übernehmen
$('#ei-b-name').addEventListener('change', () => {
  const b = LS.get('einvBuyers', []).find(x => x.name === $('#ei-b-name').value.trim()); if (!b) return;
  for (const k of EI_B) if (b[k] != null && k !== 'name') $('#ei-b-' + k).value = b[k];
  $('#ei-b-vatId').value = b.vatId || ''; $('#ei-b-country').value = b.country && b.country !== 'DE' ? b.country : ''; if (b.ref) $('#ei-ref').value = b.ref;
  einvRender();
});
// Liste der Ausgangsrechnungen als CSV (Excel, Semikolon, UTF-8 mit BOM)
$('#ei-listCsv').onclick = () => {
  const l = LS.get('einvList', []); if (!l.length) return toast(I18N.t('Noch keine Ausgangsrechnung mit PDFMy erstellt.'), 5000);
  const q = x => /[";\n]/.test(String(x ?? '')) ? `"${String(x).replace(/"/g, '""')}"` : String(x ?? '');
  const csv = '﻿' + [['Nummer', 'Art', 'Datum', 'Empfänger', 'Netto', 'USt', 'Brutto', 'Währung', 'Fällig', 'Bezug'], ...l.map(r => [r.number, r.kind, r.date, r.buyer, r.net, r.tax, r.gross, r.cur, r.due, r.ref].map(x => typeof x === 'number' ? x.toFixed(2).replace('.', ',') : x))].map(r => r.map(q).join(';')).join('\r\n');
  download(new TextEncoder().encode(csv), 'Ausgangsrechnungen.csv', 'text/csv');
};
$('#ei-add').onclick = () => { einvLine(); einvRender(); $('#ei-lines').lastElementChild.querySelector('input').focus(); };
$('#ei-lines').addEventListener('click', e => { if (e.target.closest('[data-del]')) { e.target.closest('tr').remove(); if (!$('#ei-lines').children.length) einvLine(); einvRender(); } });
$('#einvForm').addEventListener('input', einvRender);
$('#ei-cancel').onclick = () => $('#einvDlg').close();
$('#einvForm').onsubmit = async e => {
  e.preventDefault();
  const inv = einvRead(), xr = document.querySelector('input[name=ei-fmt]:checked').value === 'xrechnung';
  const r = EInvoiceOut.build(inv, { xrechnung: xr });
  if (r.errors.length) { $('#ei-err').innerHTML = r.errors.map(x => `<li>${esc(x)}</li>`).join(''); return; }
  // Doppelte Rechnungsnummer (Lücke B38): einmal warnen; ein zweites „Erstellen“ gibt dieselbe Rechnung bewusst neu aus
  const dup = LS.get('einvList', []).find(x => x.number === inv.number);
  if (dup && $('#ei-err').dataset.dup !== inv.number) {
    $('#ei-err').dataset.dup = inv.number;
    $('#ei-err').innerHTML = `<li>${esc(I18N.t(`Die Rechnungsnummer ${inv.number} wurde bereits am ${dup.date ? I18N.fmtDate(dup.date) : '–'} vergeben (${dup.buyer || '–'}). Rechnungsnummern müssen einmalig sein – bitte eine andere Nummer wählen oder noch einmal „Erstellen“, um dieselbe Rechnung neu auszugeben.`))}</li>`;
    return;
  }
  delete $('#ei-err').dataset.dup;
  LS.set('einvSeller', inv.seller); LS.set('einvLast', inv.number);
  // Kundenliste und Ausgangsrechnungen fortschreiben (nur auf diesem Gerät; je höchstens 200 bzw. 2000 Einträge)
  if (inv.buyer.name) LS.set('einvBuyers', [{ ...inv.buyer, ref: inv.buyerRef }, ...LS.get('einvBuyers', []).filter(b => b.name !== inv.buyer.name)].slice(0, 200));
  LS.set('einvList', [...LS.get('einvList', []).filter(x => x.number !== inv.number), { number: inv.number, kind: { gutschrift: 'Gutschrift', korrektur: 'Rechnungskorrektur' }[inv.kind] || 'Rechnung', date: inv.date, buyer: inv.buyer.name,
    net: r.totals.net, tax: r.totals.tax, gross: r.totals.gross, cur: r.totals.currency || 'EUR', due: inv.due, ref: inv.refNo || '' }].slice(-2000));
  const base = `${inv.number}_${(inv.buyer.name || 'Rechnung').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40)}`;
  const xmlBytes = new TextEncoder().encode(r.xml);
  $('#einvDlg').close();
  let where;
  if (xr) where = await deliver(xmlBytes, base + '_XRechnung.xml', 'application/xml', null, true);
  else { status('Erzeuge ZUGFeRD-PDF …'); where = await deliver(await buildInvoicePdf(inv, r.totals, xmlBytes), base + '.pdf', 'application/pdf', null, true); }
  status(where ? `E-Rechnung ${inv.number} (${xr ? 'XRechnung' : 'ZUGFeRD'}) gespeichert: ${where}` : 'Speichern abgebrochen.');
};
// Lesbare Rechnung (DIN 5008, Briefbogen) als PDF/A-3b mit eingebetteter factur-x.xml
async function buildInvoicePdf(inv, t, xmlBytes) {
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = x => [...String(x ?? '')].filter(ch => cs.has(ch.codePointAt(0))).join('');
  const W = 595.28, H = 841.89, L = mm(25), R = W - mm(20), dark = rgb(0.1, 0.1, 0.1), grey = rgb(0.4, 0.4, 0.4), s = inv.seller, b = inv.buyer;
  let bg = null; if (letterhead) { try { [bg] = await doc.embedPdf(letterhead.bytes, [0]); } catch { bg = null; } }
  let page;
  const txt = (x, at, yTop, size = 10, bold = false, color = dark, right = false) => { const str = safe(x); const px = right ? at - font.widthOfTextAtSize(str, size) : at; page.drawText(str, { x: px, y: H - yTop, size, font, color }); if (bold) page.drawText(str, { x: px + 0.3, y: H - yTop, size, font, color }); };
  const footer = () => {
    const f = [s.name, s.street, `${s.zip} ${s.city}`, s.vatId && 'USt-IdNr. ' + s.vatId, s.taxNo && 'St.-Nr. ' + s.taxNo, s.iban && 'IBAN ' + s.iban, s.bic && 'BIC ' + s.bic].filter(Boolean).join(' · ');
    wrapLines(safe(f), R - L, x => font.widthOfTextAtSize(x, 7.5)).forEach((l, i) => txt(l, L, H - mm(14) + i * 10, 7.5, false, grey));
  };
  const newPage = () => { page = doc.addPage([W, H]); if (bg) page.drawPage(bg, { x: 0, y: 0, width: W, height: H }); for (const y of [105, 210]) page.drawLine({ start: { x: mm(3), y: H - mm(y) }, end: { x: mm(8), y: H - mm(y) }, thickness: 0.5, color: rgb(0.55, 0.55, 0.55) }); footer(); };
  newPage();
  if (!bg) { txt(s.name, L, mm(20), 15, true); txt([s.street, `${s.zip} ${s.city}`, s.phone, s.email].filter(Boolean).join(' · '), L, mm(26), 8.5, false, grey); }
  txt([s.name, s.street, `${s.zip} ${s.city}`].filter(Boolean).join(' · '), L, mm(60), 7, false, grey);
  [b.name, b.street, `${b.zip} ${b.city}`].filter(x => x && x.trim()).forEach((l, i) => txt(l, L, mm(66.5) + i * 13.5, 11));
  const de = d => d ? d.split('-').reverse().join('.') : '';
  [['Rechnungs-Nr.', inv.number], ['Datum', de(inv.date)], ['Leistungsdatum', de(inv.delivery)], ['Ihr Zeichen', inv.buyerRef], ['Ansprechpartner', s.contact]].filter(([, v]) => v)
    .forEach(([k, v], i) => { txt(k + ':', mm(125), mm(52) + i * 12.5, 9, false, grey); txt(v, mm(155), mm(52) + i * 12.5, 9); });
  txt(`${{ gutschrift: 'Gutschrift', korrektur: 'Rechnungskorrektur' }[inv.kind] || 'Rechnung'} ${inv.number}`, L, mm(105), 15, true);
  if (inv.refNo) txt(`zu Rechnung ${inv.refNo}${inv.refDate ? ' vom ' + inv.refDate.split('-').reverse().join('.') : ''}`, L, mm(111), 9.5, false, grey);
  // Positionen
  const cols = { pos: L, name: L + 26, qty: R - 215, unit: R - 175, price: R - 85, vat: R - 55, sum: R };
  let y = mm(118);
  const head = () => { [['Pos.', cols.pos], ['Bezeichnung', cols.name], ['Menge', cols.qty, 1], ['Einheit', cols.unit], ['Einzelpreis', cols.price, 1], ['USt', cols.vat, 1], ['Betrag', cols.sum, 1]].forEach(([h, x, r]) => txt(h, x, y, 8.5, true, grey, !!r)); y += 6; page.drawLine({ start: { x: L, y: H - y }, end: { x: R, y: H - y }, thickness: 0.6, color: grey }); y += 13; };
  head();
  const money = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  for (const l of t.lines) {
    const nameLines = wrapLines(safe(l.name), cols.qty - 40 - cols.name, x => font.widthOfTextAtSize(x, 9.5));
    if (y + nameLines.length * 12 > H - mm(45)) { newPage(); y = mm(30); head(); }
    txt(String(l.n), cols.pos, y, 9.5); nameLines.forEach((nl, i) => txt(nl, cols.name, y + i * 12, 9.5));
    txt(String(l.qty).replace('.', ','), cols.qty, y, 9.5, false, dark, true); txt(l.unit || 'Stück', cols.unit, y, 9.5);
    // Einzelpreis wie in der XML mit bis zu 4 Nachkommastellen (z. B. 0,0125 €) – sonst weicht die sichtbare Rechnung ab (Lücke B37)
    txt(l.price.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 4 }), cols.price, y, 9.5, false, dark, true); txt(l.vat + ' %', cols.vat, y, 9.5, false, dark, true); txt(money(l.net), cols.sum, y, 9.5, false, dark, true);
    y += Math.max(1, nameLines.length) * 12 + 4;
  }
  page.drawLine({ start: { x: L, y: H - y + 6 }, end: { x: R, y: H - y + 6 }, thickness: 0.6, color: grey }); y += 10;
  if (y > H - mm(80)) { newPage(); y = mm(30); }
  const sumRow = (k, v, bold) => { txt(k, R - 200, y, 10, bold); txt(v, R, y, 10, bold, dark, true); y += 15; };
  const cur = t.currency && t.currency !== 'EUR' ? ' ' + t.currency : ' €';
  if (t.allowances?.length) { sumRow('Summe Positionen', money(t.lineTotal) + cur); for (const a of t.allowances) sumRow(`${a.charge ? 'Zuschlag' : 'Nachlass'}${a.percent != null ? ` ${String(a.percent).replace('.', ',')} %` : ''}${a.rate ? ` (USt ${a.rate} %)` : ''}`, (a.charge ? '' : '−') + money(a.amount) + cur); }
  sumRow('Nettobetrag', money(t.net) + cur);
  for (const x of t.taxes) sumRow(x.cat !== 'S' ? 'Umsatzsteuer' : `USt ${x.rate} % auf ${money(x.basis)}${cur}`, money(x.tax) + cur);
  sumRow('Gesamtbetrag', money(t.gross) + cur, true);
  y += 10;
  const notes = inv.kind === 'gutschrift' ? [`Den Betrag von ${money(t.gross)}${cur} überweisen wir Ihnen bzw. verrechnen ihn mit offenen Forderungen.`] : [inv.terms + '.', `Bitte überweisen Sie ${money(t.gross)}${cur} unter Angabe der Rechnungsnummer ${inv.number} auf: IBAN ${s.iban}${s.bic ? ', BIC ' + s.bic : ''}.`];
  notes.push(
    ...[...new Set(t.taxes.filter(x => x.cat !== 'S').map(x => x.reason || (x.cat === 'E' ? EInvoiceOut.KU_REASON : '')))].filter(Boolean).map(x => x + '.'),
    inv.periodStart || inv.periodEnd ? `Leistungszeitraum: ${[inv.periodStart, inv.periodEnd].filter(Boolean).map(d => d.split('-').reverse().join('.')).join(' bis ')}.` : '',
    inv.buyer.vatId ? `USt-IdNr. des Leistungsempfängers: ${inv.buyer.vatId}.` : '', 'Diese Rechnung enthält die strukturierten Rechnungsdaten nach EN 16931 (ZUGFeRD/Factur-X) als eingebettete Datei „factur-x.xml“.');
  for (let i = notes.length - 1; i >= 0; i--) if (!notes[i]) notes.splice(i, 1);
  for (const n of notes) for (const l of wrapLines(safe(n), R - L - 110, x => font.widthOfTextAtSize(x, 9))) { txt(l, L, y, 9); y += 12.5; }
  // GiroCode zum Bezahlen mit der Banking-App
  try {
    // GiroCode gibt es nur in Euro
    const pl = cur !== ' €' || inv.kind === 'gutschrift' ? null : Letter.epcPayload({ sender: s.name, iban: s.iban, amount: money(t.gross) + ' EUR', invoiceNo: inv.number });
    if (pl) {
      await loadQrcode(); qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      const q = qrcode(0, 'M'); q.addData(pl, 'Byte'); q.make();
      const n = q.getModuleCount(), size = 82, cell = size / n, x0 = R - size, y0 = H - (y - 12.5 * notes.length) - size + 20;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) page.drawRectangle({ x: x0 + c * cell, y: y0 + size - (r + 1) * cell, width: cell + 0.15, height: cell + 0.15, color: rgb(0, 0, 0) });
      txt('GiroCode', x0, H - y0 + 9, 7, false, grey);
    }
  } catch (e) { console.warn('GiroCode', e); }
  const now = new Date(), title = `Rechnung ${inv.number}`;
  doc.setTitle(title); doc.setAuthor(s.name); doc.setSubject('Rechnung'); doc.setKeywords(['Rechnung', 'ZUGFeRD', 'Factur-X', inv.number]);
  doc.setLanguage('de-DE'); doc.setCreator(APP.name); doc.setProducer(APP.name + ' (pdf-lib)'); doc.setCreationDate(now); doc.setModificationDate(now);
  await makePdfA(doc, { title, author: s.name, subject: 'Rechnung', keywords: `Rechnung ZUGFeRD Factur-X ${inv.number}`, now, ua: false, part: 3, facturx: { xml: xmlBytes, level: 'EN 16931' } });
  return doc.save();
}


/* ---------- Präsentationsmodus: Seiten bildschirmfüllend (F5), Fernbedienung, Wischen, B = schwarz ---------- */
let pres = null;   // { i, cache: Map }
const presPages = () => state.pages.filter(p => !p.blank || p.keepBlank);
// Seite in Bildschirmauflösung vorbereiten (mit Anmerkungen), zwischengespeichert
async function presCanvas(p) {
  const key = p.id + ':' + p.rotation + ':' + p.annots.length;
  let c = pres.cache.get(key); if (c) return c;
  const W = innerWidth * devicePixelRatio, H = innerHeight * devicePixelRatio;
  if (p.kind === 'pdf') {
    const pg = await state.docs[p.docIdx].js.getPage(p.pageIdx + 1), vp = pg.getViewport({ scale: 1, rotation: p.rotation });
    c = await renderPdf(p, 72 * Math.min(W / vp.width, H / vp.height));
  } else { const src = p.processed, k = Math.min(W / src.width, H / src.height); c = Imaging.canvas(Math.round(src.width * k), Math.round(src.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); }
  if (p.annots.length) { const k = Imaging.canvas(c.width, c.height), x = k.getContext('2d'); x.drawImage(c, 0, 0); await drawAnnotsCanvas(x, p, k.width, k.height); c = k; }
  if (pres) { pres.cache.set(key, c); if (pres.cache.size > 8) pres.cache.delete(pres.cache.keys().next().value); }
  return c;
}
async function presRender() {
  if (!pres) return;
  const pages = presPages(), i = pres.i, p = pages[i]; if (!p) return;
  $('#presNum').textContent = `${i + 1} / ${pages.length}`;
  const c = await presCanvas(p);
  if (!pres || pres.i !== i) return;   // inzwischen weitergeblättert
  const cv = $('#presCv'), k = Math.min(innerWidth * devicePixelRatio / c.width, innerHeight * devicePixelRatio / c.height);
  cv.width = c.width; cv.height = c.height;
  cv.style.width = Math.round(c.width * k / devicePixelRatio) + 'px'; cv.style.height = Math.round(c.height * k / devicePixelRatio) + 'px';
  cv.getContext('2d').drawImage(c, 0, 0);
  if (pages[i + 1]) presCanvas(pages[i + 1]).catch(() => {});   // nächste Seite schon vorbereiten
}
function presGo(d) {
  if (!pres) return;
  const n = presPages().length, i = Math.max(0, Math.min(n - 1, pres.i + d));
  $('#presBlack').hidden = true;
  if (i !== pres.i) { pres.i = i; presRender(); }
}
async function startPresent() {
  if (!state.pages.length) return toast('Zuerst ein PDF oder Bilder öffnen.', 4000);
  closeMenu();
  const visible = state.pages.filter(p => !p.blank || p.keepBlank);
  pres = { i: Math.max(0, visible.indexOf(cur())), cache: new Map() };
  $('#present').hidden = false; $('#presBlack').hidden = true; $('#present').focus();
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch {}
  await new Promise(r => setTimeout(r, 120));   // Vollbildgröße abwarten
  presRender();
}
function endPresent() {
  if (!pres) return;
  const visible = state.pages.filter(p => !p.blank || p.keepBlank), p = visible[pres.i];
  pres = null; $('#present').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (p) { state.sel = state.pages.indexOf(p); refresh(); }
}
$('#btnPresent').onclick = startPresent;

/* ---------- Dokumenteigenschaften (wie Acrobat, Strg+D): Beschreibung bearbeiten, Dateiangaben ansehen ---------- */
const pdfDate = v => {
  // PDF-Datum D:JJJJMMTThhmmss mit Zeitzone (Z, +hh'mm', -hh'mm') – Anzeige in Ortszeit
  const m = typeof v === 'string' && v.match(/^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Zz+-])?(\d{2})?'?(\d{2})?/);
  if (!m) return '';
  const parts = [+m[1], (+m[2] || 1) - 1, +m[3] || 1, +m[4] || 0, +m[5] || 0, +m[6] || 0];
  let d;
  if (m[7]) { const off = m[7] === '+' || m[7] === '-' ? (m[7] === '-' ? -1 : 1) * ((+m[8] || 0) * 60 + (+m[9] || 0)) : 0; d = new Date(Date.UTC(...parts) - off * 60000); }
  else d = new Date(...parts);
  return isNaN(d) ? '' : I18N.fmtDateTime(d, { dateStyle: 'medium', timeStyle: m[4] ? 'short' : undefined });
};
function paperName(wmm, hmm) {
  const [a, b] = [Math.min(wmm, hmm), Math.max(wmm, hmm)], near = (x, y) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2;
  const n = [['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210], ['A6', 105, 148], ['Letter', 216, 279], ['Legal', 216, 356]].find(([, x, y]) => near(x, y));
  return n ? n[0] + (wmm > hmm ? ' quer' : '') : '';
}
async function openProps() {
  if (!state.pages.length) return;
  const { title, author, subject, keywords } = await docProps(state.pages, state.meta);
  $('#pr-title').value = title; $('#pr-author').value = author || ''; $('#pr-subject').value = subject || ''; $('#pr-keywords').value = keywords.join(', ');
  const rows = [], add = (k, v) => { if (v !== '' && v != null) rows.push(`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`); };
  const ids = [...new Set(state.pages.map(p => p.kind === 'pdf' ? p.docIdx : -1))];
  const pdfIds = ids.filter(i => i >= 0), scans = state.pages.filter(p => p.kind !== 'pdf').length;
  add('Seiten', state.pages.length);
  if (pdfIds.length === 1 && !scans) {
    const d = state.docs[pdfIds[0]];
    d.meta ||= await d.js.getMetadata().catch(() => null);
    const info = d.meta?.info || {}, md = d.meta?.metadata;
    add('Datei', d.name); add('Dateigröße', Tools.formatBytes(d.bytes?.length || d.bytes?.byteLength || 0));
    let pdfa = ''; try { const part = md?.get('pdfaid:part'); if (part) pdfa = `PDF/A-${part}${(md.get('pdfaid:conformance') || '').toLowerCase()}`; } catch {}
    add('PDF-Version', [info.PDFFormatVersion, pdfa].filter(Boolean).join(' · '));
    add('Erstellt', pdfDate(info.CreationDate)); add('Geändert', pdfDate(info.ModDate));
    add('Erstellt mit', info.Creator); add('PDF-Erzeuger', info.Producer);
    add('Sicherheit', d.unlocked ? 'Passwortgeschützt (für diese Sitzung entsperrt)' : info.IsEncrypted ? 'Verschlüsselt (Rechte eingeschränkt)' : 'Kein Passwortschutz');
    if (info.IsAcroFormPresent) add('Formular', 'Ausfüllbare Felder vorhanden');
    if (d.repaired) add('Reparatur', 'Die Datei war beschädigt und wurde beim Öffnen repariert');
  } else {
    add('Zusammengestellt aus', [pdfIds.length && `${pdfIds.length} ${pdfIds.length === 1 ? 'PDF' : 'PDFs'}`, scans && `${scans} ${scans === 1 ? 'Scan/Bild' : 'Scans/Bildern'}`].filter(Boolean).join(' und '));
  }
  try {
    const p = state.pages[Math.max(0, state.sel)];
    let w, h;
    if (p.kind === 'pdf') { const vp = (await state.docs[p.docIdx].js.getPage(p.pageIdx + 1)).getViewport({ scale: 1, rotation: p.rotation || 0 }); w = vp.width * 25.4 / 72; h = vp.height * 25.4 / 72; }
    if (w) { const n = paperName(w, h); add('Seitengröße (diese Seite)', `${Math.round(w)} × ${Math.round(h)} mm${n ? ' (' + n + ')' : ''}`); }
  } catch {}
  add('Sprache', 'Deutsch (wird beim Speichern gesetzt)');
  $('#propInfo').innerHTML = rows.join('');
  document.querySelectorAll('dialog[open]').forEach(x => x.close()); closeMenu?.();
  $('#propDlg').showModal(); $('#pr-title').focus(); $('#pr-title').select();
}
$('#btnProps').onclick = openProps;

/* ---------- Unterschriftsstellen automatisch finden (wie „Hier unterschreiben“ bei DocuSign) ----------
   Sucht in Textebene bzw. Texterkennung: Beschriftungen („Unterschrift“, „Unterzeichner“, „Ort, Datum“) und Unterstrich-/Punktlinien
   daneben, darüber oder darunter. Nur kurze Beschriftungen zählen – Fließtext („… die Unterschrift des Kunden …“) nicht. */
const SPOT_SIGN = /(unterschrift|unterzeichne|signatur\b|signature|sign here|gez\.)/i, SPOT_DATE = /(ort\s*[,/]?\s*datum|^datum\b|\bdate\b)/i;
// „Ort“ allein (eigenes Feld neben „Datum“); lange Beschriftungen zählen, wenn sie mit „Unterschrift …“ beginnen
const SPOT_PLACE = /^(ort|place)\s*[:.]?$/i, SPOT_SIGN_START = /^(unterschrift|unterzeichne|signatur\b|signature|gez\.)/i;
// Vorgedruckter Ort mit Komma vor der Linie („Paderborn, ________“): dort fehlt nur noch das Datum (app-v404)
const SPOT_CITY = /^\p{Lu}[\p{L}. \-]{1,30},$/u;
// „Ort, Datum“ in einer Beschriftung: Ort und Datum gehören auf dieselbe Linie (app-v405)
const SPOT_ORT = /\b(ort|place)\b/i;
async function spotsFor(p) {
  if (p.signSpots) return p.signSpots;
  let words = p.ocr?.words || p.nwords;
  if (!words && p.kind === 'pdf' && p.native) { p.nwords = await nativeWords(p).catch(() => null) || []; words = p.nwords; }
  words = words || [];
  const segs = [], labels = [];
  for (const w of words) {
    const t = w.t || '';
    // Linien „_____“ oder „.........“ innerhalb eines Textabschnitts – Lage anteilig aus der Zeichenposition
    for (const m of t.matchAll(/_{5,}|\.{8,}|…{3,}/g)) {
      const k = w.w / Math.max(1, t.length);
      segs.push({ x: w.x + m.index * k, y: w.y, w: m[0].length * k, h: w.h, before: t.slice(0, m.index) });
    }
    const clean = t.replace(/[_.…]{4,}/g, ' ').trim();
    if (clean && clean.length <= 40) {
      const kind = SPOT_PLACE.test(clean) ? 'place' : SPOT_DATE.test(clean) ? 'date' : SPOT_SIGN.test(clean) ? 'sign' : SPOT_CITY.test(clean) ? 'date' : null;
      if (kind) labels.push({ ...w, kind, clean, city: SPOT_CITY.test(clean) && !SPOT_DATE.test(clean) });
    } else if (clean && clean.length <= 160 && SPOT_SIGN_START.test(clean)) labels.push({ ...w, kind: 'sign' });   // „Unterschrift des Grundstückseigentümers …“
  }
  const near = (a, b) => Math.abs((a.y + a.h / 2) - (b.y + b.h / 2)) < Math.max(a.h, b.h) * 0.8;
  // „Ort“ allein gehört nur dann zur Unterschrift, wenn in derselben Zeile ein Datum verlangt wird (sonst: Anschrift → normales Formularfeld)
  for (let i = labels.length - 1; i >= 0; i--) if (labels[i].kind === 'place' && !labels.some(o => o.kind === 'date' && near(o, labels[i]))) labels.splice(i, 1);
  const spots = [];
  for (const sg of segs) {
    if (sg.w < 0.08) continue;
    // Beschriftung im selben Textabschnitt, links in derselben Zeile, direkt darunter oder darüber
    let kind = SPOT_DATE.test(sg.before) || SPOT_CITY.test(sg.before.trim()) ? 'date' : SPOT_SIGN.test(sg.before) ? 'sign' : null;
    if (!kind) {
      // ein vorgedruckter Ort („Paderborn,“) zählt nur links in derselben Zeile, nicht darüber oder darunter
      const l = labels.filter(l => (near(l, sg) && l.x + l.w <= sg.x + 0.02) || (!l.city && Math.abs(l.y - (sg.y + sg.h)) < 0.035 && l.x < sg.x + sg.w && l.x + l.w > sg.x - 0.02) || (!l.city && Math.abs(sg.y - (l.y + l.h)) < 0.03 && l.x < sg.x + sg.w && l.x + l.w > sg.x - 0.02))
        .sort((a, b) => Math.abs(a.y - sg.y) - Math.abs(b.y - sg.y))[0];
      kind = l?.kind || null; if (l) l.used = true;
      if (l && kind === 'date' && !l.city && SPOT_ORT.test(l.clean)) sg.place = true;
    } else if (kind === 'date' && SPOT_ORT.test(sg.before)) sg.place = true;
    if (kind) spots.push({ kind, x: sg.x, y: sg.y, w: Math.min(sg.w, 0.45), h: sg.h, line: true, ...(sg.place ? { place: true } : {}) });
  }
  // Beschriftung ohne Linie (Linie ist oft gezeichnet, nicht Text): Platz direkt darüber – bis zur nächsten Beschriftung derselben Zeile
  for (const l of labels) {
    // schon eine Stelle für genau diese Beschriftung? (gleiche Zeile UND waagerecht überlappend – Nachbarn wie „Datum“ zählen nicht)
    const overX = s => s.x < l.x + l.w && s.x + s.w > l.x;
    if (l.used || l.city || spots.some(s => (near(s, l) && overX(s)) || (Math.abs(l.y - (s.y + s.h)) < 0.035 && Math.abs(l.x - s.x) < 0.03))) continue;
    // Breite: bis zur nächsten Beschriftung derselben Zeile (so lang wie die gezeichnete Linie), sonst nach Art
    const next = labels.filter(o => o !== l && near(o, l) && o.x > l.x + 0.01).map(o => o.x - 0.015);
    const w = next.length ? Math.min(...next) - l.x : Math.min(1 - 0.02 - l.x, Math.max(Math.min(l.w, 0.45), l.kind === 'sign' ? 0.26 : 0.16));
    spots.push({ kind: l.kind, x: l.x, y: Math.max(0.01, l.y - 0.006), w: Math.max(0.06, Math.min(w, 0.6)), h: 0.004, line: false, ...(l.kind === 'date' && SPOT_ORT.test(l.clean) ? { place: true } : {}) });
  }
  // Doppelte (gleiche Stelle) entfernen, von oben nach unten
  return p.signSpots = spots.filter((s, i) => !spots.some((o, j) => j < i && Math.abs(o.x - s.x) < 0.03 && Math.abs(o.y - s.y) < 0.02)).sort((a, b) => a.y - b.y || a.x - b.x);
}
// Oberkante für Text, der auf der Linie steht (Unterstrich-Linie im Text bzw. gezeichnete Linie über der Beschriftung)
const spotTextY = (p, s, fs) => Math.max(0, (s.line ? s.y + s.h * 0.9 : s.y + s.h) - fs * (p.w || 1) / (p.h || 1.414) * 1.2);
// Ist an der Stelle schon unterschrieben bzw. ein Datum gesetzt?
const spotDone = (p, s) => p.annots.some(a => (s.kind === 'sign' ? a.type === 'sign' : a.type === 'text') && a.x < s.x + s.w && a.x + (a.w || 0.15) > s.x && Math.abs((a.y + (a.h || 0.02)) - (s.y + s.h)) < 0.06);
let spotsBusy = null, spotsShownHere = false;
window.findSignSpots = () => spotsBusy ||= (async () => {
  try { for (const p of state.pages) await spotsFor(p); } catch (e) { console.warn('Unterschriftsstellen', e); }
  spotsBusy = null; spotsSummary(); if (state.tool === 'sign') renderAnns();
})();
function openSpots() { const out = []; state.pages.forEach((p, i) => (p.signSpots || []).forEach(s => { if (!spotDone(p, s)) out.push({ i, p, s }); })); return out; }
function spotsSummary() {
  const open = openSpots(), signs = open.filter(o => o.s.kind === 'sign');
  $('#signNextSpot').hidden = !open.length;
  $('#signNextSpot').textContent = open.length ? `Nächste Stelle (${open.length})` : 'Nächste Stelle';
  const sm = $('#smSpots'); if (sm) { sm.hidden = !open.length; const pages = [...new Set(open.map(o => o.i + 1))]; // ganze Sätze je Fall, damit die Übersetzung greift (verschachtelte Teilsätze blieben in anderen Sprachen halb deutsch)
    const s = signs.length, d = open.length - s, pg = pages.join(', ');
    const was = !open.length ? '' : s && d ? (s === 1 ? I18N.t(`1 Unterschriftsstelle und ${d}× Ort/Datum gefunden (Seite ${pg})`) : I18N.t(`${s} Unterschriftsstellen und ${d}× Ort/Datum gefunden (Seite ${pg})`))
      : s ? (s === 1 ? I18N.t(`1 Unterschriftsstelle gefunden (Seite ${pg})`) : I18N.t(`${s} Unterschriftsstellen gefunden (Seite ${pg})`)) : I18N.t(`${d}× Ort/Datum gefunden (Seite ${pg})`);
    sm.textContent = was ? was + ' – ' + I18N.t('gelb markiert. Ein Klick auf „Hier unterschreiben“ setzt die Unterschrift genau dort.') : ''; }
}
window.renderSignSpots = (ov, p) => {
  if (state.tool !== 'sign' || !p.signSpots) return;
  p.signSpots.forEach((s, k) => {
    if (spotDone(p, s)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'signspot' + (s.kind !== 'sign' ? ' date' : ''); b.dataset.spot = k;
    b.textContent = s.kind === 'date' ? '📅 Datum einsetzen' : s.kind === 'place' ? '📍 Ort einsetzen' : '✍ Hier unterschreiben';
    b.style.left = (s.x * 100) + '%'; b.style.top = (s.y * 100) + '%';
    b.setAttribute('aria-label', s.kind === 'date' ? 'Hier das Datum einsetzen' : s.kind === 'place' ? 'Hier den Ort einsetzen' : `Hier unterschreiben (${SIG_KINDS[$('#signKind').value] || 'Unterschrift'})`);
    ov.append(b);
    if (s.line) { const l = document.createElement('div'); l.className = 'spotline'; Object.assign(l.style, { left: s.x * 100 + '%', top: s.y * 100 + '%', width: s.w * 100 + '%', height: s.h * 100 + '%' }); ov.append(l); }
  });
};
// Klick auf ein Schild: Unterschrift passend auf die Linie setzen bzw. Datum einsetzen
$('#overlay').addEventListener('click', e => {
  const b = e.target.closest('.signspot'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const p = cur(), s = p?.signSpots?.[+b.dataset.spot]; if (!s) return;
  if (s.kind === 'place') {   // eigenes Feld „Ort“: gespeicherten Ort einsetzen (einmal fragen und merken)
    let place = (LS.get('signPlace', '') || '').trim();
    if (!place) { place = (prompt('Ort für Ihre Unterschriften (wird gespeichert):', '') || '').trim().slice(0, 60); if (!place) return; LS.set('signPlace', place); }
    pushUndo(p);
    const fs = 0.016;
    p.annots.push({ id: ++uid, type: 'text', x: s.x + 0.005, y: spotTextY(p, s, fs), w: 0, h: 0, text: place, fs, color: '#1B1D23' });
    state.dirty = true; renderAnns(); spotsSummary(); status(`Ort „${place}“ eingesetzt – Doppelklick ändert den Text.`); return;
  }
  if (s.kind === 'date') {
    pushUndo(p);
    const hasPlaceField = (p.signSpots || []).some(o => o.kind === 'place' && Math.abs(o.y - s.y) < 0.02);   // Ort steht im eigenen Feld daneben
    const mode = !hasPlaceField && (LS.get('signDate', '') === 'placedate' || LS.get('signDate', '') === true) ? 'placedate' : 'date', place = mode === 'placedate' ? (LS.get('signPlace', '') || '').trim() : '';
    const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), fs = 0.016;
    p.annots.push({ id: ++uid, type: 'text', x: s.x + 0.005, y: spotTextY(p, s, fs), w: 0, h: 0, text: place ? `${place}, ${today}` : today, fs, color: '#1B1D23' });
    state.dirty = true; renderAnns(); spotsSummary(); status(`Datum eingesetzt${place ? ' mit Ort' : ''} – Doppelklick ändert den Text.`); return;
  }
  const kind = $('#signKind').value;
  const go = k => {
    const src = state.sigs[k], im = new Image();
    im.onload = () => {
      pushUndo(p);
      const ar = im.height / im.width, asp = (p.w || 1) / (p.h || 1.414);
      let w = Math.min(k === 'initials' ? 0.1 : 0.28, Math.max(0.12, s.w));
      const bottom = s.line ? s.y + s.h * 1.08 : s.y;   // Unterschrift steht auf der Linie und reicht leicht darunter – wie mit dem Stift
      // nicht in den Text darüber ragen: Höhe auf den freien Platz bis zur nächsten Textzeile oberhalb begrenzen (mind. ~1,5 Zeilen)
      const words = p.ocr?.words || p.nwords || [];
      const above = words.filter(o => o.y + o.h <= bottom - 0.004 && o.x < s.x + w && o.x + o.w > s.x).reduce((m, o) => Math.max(m, o.y + o.h), 0);
      if (above) { const free = Math.max(0.03, bottom - above - 0.004); if (w * ar * asp > free) w = Math.max(0.08, free / (ar * asp)); }
      const h = w * ar * asp;
      const a = { id: ++uid, type: 'sign', kind: k, img: src, ar, x: Math.min(1 - w, s.x + Math.max(0, (s.w - w) / 2)), y: Math.max(0, bottom - h), w, h };
      p.annots.push(a); state.annSel = a.id; state.dirty = true; renderAnns(); spotsSummary();
      const rest = openSpots().filter(o => o.s.kind === 'sign').length;
      status(`${SIG_KINDS[k]} gesetzt.` + (rest ? ` Noch ${rest === 1 ? `${rest} Stelle` : `${rest} Stellen`} offen – „Nächste Stelle“ springt hin.` : ' Alle Unterschriftsstellen erledigt.'));
    };
    im.src = src;
  };
  if (state.sigs[kind]) go(kind); else openSign(k => go(k), kind);
});
$('#signNextSpot').onclick = () => {
  const open = openSpots(); if (!open.length) return;
  // erst die aktuelle Seite (falls dort noch etwas offen ist), sonst die nächste – am Ende wieder von vorn
  const target = open.find(o => o.i === state.sel && !spotsShownHere) || open.find(o => o.i > state.sel) || open[0];
  spotsShownHere = target.i === state.sel ? !spotsShownHere : false;
  state.sel = target.i; setView('page');
  requestAnimationFrame(() => document.querySelector('#overlay .signspot')?.scrollIntoView({ block: 'center' }));
  status(`Seite ${target.i + 1}: ${target.s.kind === 'date' ? 'Ort/Datum' : 'Unterschriftsstelle'} – gelb markiert.`);
};

/* ---------- Digitale Signaturen prüfen (wie die Signaturleiste in Acrobat) ---------- */
window.checkSignatures = async (docIdx, file) => {
  const d = state.docs[docIdx]; if (!d || !file?.arrayBuffer) return;
  // beim Öffnen schon durchsucht (js/app.js importMarkup): keine Signatur – keine zweite Kopie der Datei. Reparierte und entsperrte
  // Dateien sind neu geschrieben (Signaturangaben können darin komprimiert stehen) – dort zählt weiter das Original.
  if (d.byteRange === false && !d.repaired && !d.unlocked) return;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!PdfVerify.hasSignature(bytes)) return;
    d.signed = true;   // sofort merken – die Warnung vor dem Ändern (js/app.js sigWarn) braucht die Prüfung nicht abzuwarten
    await loadForge();
    // Nutzungsrechte-Signaturen (technische Freischaltung von Formularfunktionen) werden als Information gezeigt, nicht als Unterschrift;
    // vor dem Bearbeiten wird nur bei echten Unterschriften gewarnt
    const sigs = await PdfVerify.verify(bytes);
    await eutlCheck(sigs);
    d.signed = sigs.some(r => !r.usageRights);
    if (sigs.length) {
      d.sigs = sigs; renderSigBar();
      // sichtbare Stempel auf den Seiten: anklickbar → Details genau dieser Signatur (renderSigFields)
      // ungedreht speichern – renderSigFields dreht bei jedem Zeichnen mit der aktuellen Seitendrehung
      d.sigFields = (await PdfVerify.fields(PDFLib, bytes).catch(e => { console.warn(e); return []; }))
        .map(f => ({ ...f, k: sigs.findIndex(r => PdfVerify.sameRange(r.range, f.range)) })).filter(f => f.k >= 0);
      if (d.sigFields.length) renderAnns();
    }
  } catch (e) { console.warn('Signaturprüfung', e); }
};
/* EU-Vertrauensliste (app-v310): statischer Schnappschuss von pdfmy.de (vendor/eutl/eutl.json, ~1,3 MB), nur geladen, wenn eine
   gültige, nicht selbst ausgestellte Signatur vorliegt. Keine Verbindung zu Dritten – das Dokument bleibt auf dem Gerät. */
let eutlList = null;
async function eutlCheck(sigs) {
  const todo = sigs.filter(r => !r.usageRights && !r.selfSigned && r.valid); if (!todo.length) return;
  try { eutlList = eutlList || await fetch('vendor/eutl/eutl.json').then(x => { if (!x.ok) throw new Error(x.status); return x.json(); }); }
  catch (e) { console.warn('EU-Vertrauensliste', e); for (const r of todo) r.trustMissing = true; return; }
  for (const r of todo) { try { r.trust = await PdfVerify.trust(r, eutlList); r.trustChecked = true; } catch (e) { console.warn('EU-Vertrauensliste', e); } }
}
const trustOk = r => !!r.trust && r.trust.atTime !== false;
function trustLine(r) {
  if (r.usageRights || r.selfSigned) return '';
  const stand = eutlList?.stand ? ` <small class="hint">(Stand der Liste ${esc(I18N.fmtDate(new Date(eutlList.stand), { dateStyle: 'medium' }))})</small>` : '';
  if (trustOk(r)) return `<li><span class="y">✓</span> Aussteller laut EU-Vertrauensliste qualifiziert: ${esc(r.trust.p)} (${esc(r.trust.c)})${r.qualified ? ' – qualifiziertes Zertifikat, Voraussetzung für eine qualifizierte elektronische Signatur' : ''}${stand}</li>`;
  if (r.trust) return `<li><span class="m">?</span> ${esc(r.trust.p)} (${esc(r.trust.c)}) steht in der EU-Vertrauensliste, war zum Signaturzeitpunkt aber nicht als qualifiziert geführt${stand}</li>`;
  if (r.trustMissing) return '<li><span class="m">?</span> EU-Vertrauensliste nicht geladen (ohne Internet) – Aussteller nicht abgeglichen</li>';
  if (r.trustChecked) return `<li><span class="m">?</span> Aussteller nicht in der EU-Vertrauensliste – das ist bei Firmen- und Behördenzertifikaten normal; die Signatur kann trotzdem gültig sein${stand}</li>`;
  return '';
}
/* Stufe der Signatur nach eIDAS (app-v336, PdfVerify.level): QES, qualifiziertes Siegel, fortgeschritten mit qualifiziertem Zertifikat.
   Nur nach dem Abgleich mit der EU-Vertrauensliste – ohne Liste nie „qualifiziert“. */
const LEVEL_SHORT = { qes: 'Qualifizierte elektronische Signatur (QES).', qeseal: 'Qualifiziertes elektronisches Siegel.' };
function levelLine(r) {
  if (r.usageRights || r.selfSigned || !r.trustChecked) return '';
  const lv = PdfVerify.level(r);
  if (lv === 'qes') return '<li><span class="y">✓</span> <b>Qualifizierte elektronische Signatur (QES)</b> – qualifiziertes Zertifikat, Schlüssel in einer qualifizierten Signaturerstellungseinheit, Aussteller zum Signaturzeitpunkt in der EU-Vertrauensliste. Rechtlich der handschriftlichen Unterschrift gleichgestellt (Art. 25 Abs. 2 eIDAS, § 126a BGB).</li>';
  if (lv === 'qeseal') return '<li><span class="y">✓</span> <b>Qualifiziertes elektronisches Siegel</b> – Siegel einer Organisation; Herkunft und Unversehrtheit gelten als vermutet (Art. 35 Abs. 2 eIDAS).</li>';
  if (lv === 'adesqc') return '<li><span class="m">i</span> Fortgeschrittene Signatur mit qualifiziertem Zertifikat – das Zertifikat weist keine qualifizierte Signaturerstellungseinheit aus, darum keine QES (für die Schriftform nach § 126a BGB nicht ausreichend).</li>';
  if (lv === 'ades') return '<li><span class="m">i</span> Fortgeschrittene elektronische Signatur – keine qualifizierte Signatur nach eIDAS; ersetzt nicht die gesetzliche Schriftform (§ 126a BGB).</li>';
  return '';
}
const sigOk = r => r.intact && r.valid && r.certValidAtTime !== false && !(r.ts && r.ts.ok === false);   // ungültiger Zeitstempel ist nicht grün (S33, app-v402)
// Nachträge, die laut Zertifizierung bzw. Feldsperre nicht gedeckt sind (app-v388)
const sigChgWarn = r => !!r.changes?.some(c => c.warn);
const fmtWhen = d => d instanceof Date && !isNaN(d) ? I18N.fmtDateTime(d) : '';
const sigWho = r => [r.signer?.cn || r.name, r.signer?.o].filter(Boolean).join(', ') || 'unbekannt';
// „Anna Muster (12.11.2026, 10:05), Ben Beispiel (13.11.2026, 09:12) und …“ – Reihenfolge wie im Dokument (zuerst die erste Signatur)
const sigNames = rs => { const n = rs.map(r => sigWho(r) + (fmtWhen(r.time || r.m) ? ` (${fmtWhen(r.time || r.m)})` : '')); return n.length > 1 ? n.slice(0, -1).join(', ') + ' ' + I18N.t('und') + ' ' + n[n.length - 1] : n[0] || ''; };
function sigDocs() { const ids = new Set(state.pages.filter(p => p.kind === 'pdf').map(p => p.docIdx)); return [...ids].map(i => state.docs[i]).filter(d => d?.sigs?.length); }
function renderSigBar() {
  const bar = $('#sigBar'); if (!bar) return;
  const docs = sigDocs(); if (!docs.length) { bar.hidden = true; return; }
  const every = docs.flatMap(d => d.sigs), all = every.filter(r => !r.usageRights);
  if (!all.length) {   // nur Nutzungsrechte-Signatur: neutrale Information, keine Unterschrift
    const u = every[every.length - 1];
    bar.className = 'sigbar ok'; $('#sigCosign').hidden = true; $('#sigIcon')?.setAttribute('href', '#i-shield-check');
    $('#sigText').textContent = `Hinweis: Dieses Formular enthält eine technische Freischaltung für Formularfunktionen (Nutzungsrechte-Signatur von ${sigWho(u)}${fmtWhen(u.time || u.m) ? ', ' + fmtWhen(u.time || u.m) : ''}). Das ist keine Unterschrift einer Person – Sie können das Formular normal ausfüllen und unterschreiben.`;
    bar.hidden = false; return;
  }
  const last = all[all.length - 1], bad = all.filter(r => !sigOk(r)), appended = all.some(r => sigOk(r) && ((!r.wholeFile && !r.laterSigned) || sigChgWarn(r)));
  // Selbst ausgestelltes Zertifikat: mathematisch gültig, aber niemand hat die Identität bestätigt – nicht grün (Lücke S32)
  const selfOnly = !bad.length && all.some(r => r.selfSigned && !r.usageRights);
  bar.className = 'sigbar ' + (bad.length ? 'bad' : appended || selfOnly ? 'warn' : 'ok');
  $('#sigIcon')?.setAttribute('href', bad.length ? '#i-shield-x' : appended || selfOnly ? '#i-shield-alert' : '#i-shield-check');   // Zustand auch ohne Farbe erkennbar
  let t;
  if (bad.length) t = `Signatur ungültig: ${bad[0].problems[0] || 'nicht prüfbar'}${bad[0].signer ? ` (${sigWho(bad[0])})` : ''}.`;
  else if (appended) t = `Signiert von ${sigWho(last)}${fmtWhen(last.time || last.m) ? ' am ' + fmtWhen(last.time || last.m) : ''} – gültig, aber nach dem Signieren wurden Änderungen angehängt.`;
  // alle Unterzeichner nennen (nicht nur den letzten) – wer mitunterschrieben hat, soll man auf einen Blick sehen
  else if (all.length > 1) t = `${all.length} Signaturen, alle gültig: ${sigNames(all)}. Dokument seit der letzten Signatur unverändert.`;
  else t = `Signiert von ${sigWho(last)}${fmtWhen(last.time || last.m) ? ' am ' + fmtWhen(last.time || last.m) : ''}. Dokument seit der Signatur unverändert.`;
  if (selfOnly) t += ' ' + I18N.t('Identität nicht bestätigt: selbst ausgestelltes Zertifikat – bitte beim Unterzeichner nachfragen.');
  if (!bad.length && trustOk(last)) t += ` Aussteller laut EU-Vertrauensliste qualifiziert (${last.trust.p}, ${last.trust.c}).`;
  if (!bad.length && last.trustChecked) { const lv = PdfVerify.level(last); if (LEVEL_SHORT[lv]) t += ' ' + LEVEL_SHORT[lv]; }   // Stufe nach eIDAS (app-v336)
  // unverändert = dieselbe Prüfung wie beim Speichern (Original wird übernommen, Signatur angehängt)
  const unchanged = typeof signedOriginal === 'function' && !!signedOriginal(state.pages);
  if (!unchanged) t += ' Hinweis: Speichern mit Änderungen entfernt die Signatur – das Original bleibt gültig.';
  else if (!bad.length) t += ' Weitere Personen können mitunterzeichnen – die vorhandenen Signaturen bleiben gültig.';
  if ($('#sigText').textContent !== t) $('#sigText').textContent = t;
  bar.hidden = false;
  $('#sigCosign').hidden = !!bad.length || !unchanged;
  $('#sigSend').hidden = !!bad.length;   // nur gültig Signiertes zurücksenden
  for (const d of sigDocs()) if (!d._sha) noteOpened(d).catch(() => {});   // Zeitpunkt des ersten Öffnens für das Rücksende-Protokoll
}
window.renderSigBar = renderSigBar;
$('#sigMore').onclick = () => sigDetails();
// Signierte Fassung (S9, app-v388): die Datei bis zum Ende des signierten Bereichs ist genau die unterschriebene Revision
$('#sigList').addEventListener('click', async e => {
  const b = e.target.closest('[data-sigrev]'); if (!b) return;
  const [di, k] = b.dataset.sigrev.split(':').map(Number), d = state.docs[di], r = d?.sigs?.[k]; if (!r?.end || !d.bytes) return;
  const raw = d.bytes instanceof Uint8Array ? d.bytes : new Uint8Array(d.bytes);
  $('#sigDlg').close(); newTab();
  await importFiles([new File([raw.slice(0, r.end)], `${(d.name || 'Dokument').replace(/\.pdf$/i, '')} – ${I18N.t('signierte Fassung')} ${k + 1}.pdf`, { type: 'application/pdf' })]);
  status(I18N.t(`Signierte Fassung von ${sigWho(r)} geöffnet – so sah das Dokument beim Unterschreiben aus.`));
});
// Prüfbericht der Signaturprüfung als PDF (S10, app-v388): Inhalt des Fensters mit Dateiname und Prüfzeitpunkt
async function sigReportBytes(extra = [], titel = 'Prüfbericht Signaturprüfung') {
  if (!$('#sigDlg').open) sigListRender();   // ohne offenes Fenster: Liste aktuell aufbauen (auch für das Rücksende-Protokoll)
  const docs = sigDocs(), when = I18N.fmtDateTime(new Date());
  const md = [`# ${I18N.t(titel)}`, '', `${I18N.t('Datei')}: ${docs.map(d => d.name || '').filter(Boolean).join(', ') || '–'}  `, `${I18N.t('Geprüft am')}: ${when} (PDFMy)`, ...extra.map(x => x + '  '), '',
    ...[...$('#sigList').querySelectorAll('.sigcard')].flatMap(c => [`## ${c.querySelector('h4')?.textContent.trim() || ''}`, '', ...[...c.querySelectorAll(':scope > .hint, :scope > p')].map(x => x.textContent.trim()).filter(Boolean).map(t => t + '  '), '',
      ...[...c.querySelectorAll(':scope > ul > li')].map(li => '- ' + li.textContent.replace(/\s+/g, ' ').trim()), '']),
    '', `_${I18N.t('Die Prüfung lief vollständig auf diesem Gerät. Die rechtliche Bewertung im Einzelfall ersetzt sie nicht.')}_`].join('\n');
  const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
  return TextPdf.build(PDFLib, { text: md, kind: 'md', title: I18N.t(titel), fonts: { fontkit: fk, regular, bold, mono } });
}
$('#sigReport').onclick = async () => download(await sigReportBytes(), `${I18N.t('Prüfbericht Signatur')} ${new Date().toISOString().slice(0, 10)}.pdf`, 'application/pdf');
/* Zurücksenden mit Protokoll (app-v403): signierte Fassung + Prüfprotokoll mit Prüfsumme und dem Zeitpunkt, zu dem das Dokument auf
   diesem Gerät zuerst in PDFMy geöffnet wurde. So sieht der Absender, wann es geöffnet und wann es unterschrieben wurde – ohne
   Zählpixel oder Server (Leitplanke 3 „ohne Tracking“): Die Angabe kommt nur mit, weil der Empfänger selbst zurückschickt. */
const OPENED_KEY = 'pdfmy.sigOpened';
const hexSha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function noteOpened(d) {
  if (!d?.bytes) return null;
  if (!d._sha) d._sha = await hexSha(d.bytes instanceof Uint8Array ? d.bytes : new Uint8Array(d.bytes));
  let m = {}; try { m = JSON.parse(localStorage.getItem(OPENED_KEY) || '{}'); } catch { /* leer */ }
  if (!m[d._sha]) { m[d._sha] = new Date().toISOString(); const k = Object.keys(m); if (k.length > 300) for (const x of k.sort((a, b) => m[a].localeCompare(m[b])).slice(0, k.length - 300)) delete m[x]; try { localStorage.setItem(OPENED_KEY, JSON.stringify(m)); } catch { /* voll */ } }
  return new Date(m[d._sha]);
}
$('#sigSend').onclick = async () => {
  const docs = sigDocs(), d = docs[docs.length - 1]; if (!d?.bytes) return;
  const raw = d.bytes instanceof Uint8Array ? d.bytes : new Uint8Array(d.bytes);
  const base = (d.name || 'Dokument').replace(/\.pdf$/i, ''), now = new Date();
  const opened = await noteOpened(d), last = d.sigs[d.sigs.length - 1];
  const extra = [`${I18N.t('Erstmals in PDFMy geöffnet')}: ${opened ? I18N.fmtDateTime(opened) : '–'}`, `${I18N.t('Zurückgesendet am')}: ${I18N.fmtDateTime(now)}`, 'SHA-256: ' + d._sha];
  status(I18N.t('Prüfprotokoll wird erstellt …'));
  const rep = await sigReportBytes(extra, 'Prüfprotokoll zur Rücksendung');
  const files = [new File([raw], `${base}.pdf`, { type: 'application/pdf' }), new File([rep], `${I18N.t('Prüfprotokoll')} – ${base}.pdf`, { type: 'application/pdf' })];
  const subject = I18N.t(`Unterschrieben zurück: ${base}`);
  const body = [I18N.t('Guten Tag,'), '', I18N.t('anbei das unterschriebene Dokument und das Prüfprotokoll.'), '',
    `${I18N.t('Erstmals in PDFMy geöffnet')}: ${opened ? I18N.fmtDateTime(opened) : '–'}`, `${I18N.t('Unterschrieben')}: ${sigWho(last)}${fmtWhen(last.time || last.m) ? ', ' + fmtWhen(last.time || last.m) : ''}`,
    'SHA-256: ' + d._sha, '', I18N.t('Die Signatur lässt sich in jedem PDF-Programm prüfen, kostenlos auch auf pdfmy.de.'), '', I18N.t('Viele Grüße')].join('\n');
  let ok = false; try { ok = !!navigator.canShare?.({ files }); } catch { /* nein */ }
  if (ok) { try { await navigator.share({ files, title: subject, text: body }); status(I18N.t('Zurückgesendet – mit Prüfprotokoll.')); return; } catch (e) { if (e?.name === 'AbortError') { status(I18N.t('Nicht gesendet.')); return; } } }
  // ohne Teilen-Funktion: beide Dateien speichern und den Mailentwurf öffnen
  download(raw, files[0].name, 'application/pdf'); download(rep, files[1].name, 'application/pdf');
  const a = document.createElement('a'); a.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + '\n\n' + I18N.t('(Bitte die beiden Dateien aus dem Download-Ordner anhängen.)'))}`; a.click();
  status(I18N.t('Die beiden Dateien liegen im Download-Ordner – im Mailfenster anhängen und senden.'));
};
/* Klick auf einen sichtbaren Signaturstempel auf der Seite → Details genau dieser Signatur (wie in Acrobat). Die Fläche liegt
   über dem Stempel, ist per Tastatur erreichbar und nennt Unterzeichner und Zustand. */
window.renderSigFields = (ov, p) => {
  const d = p.kind === 'pdf' && state.docs[p.docIdx]; if (!d?.sigFields?.length || !d.sigs) return;
  for (const f of d.sigFields.filter(f => f.page === p.pageIdx)) {
    const r = d.sigs[f.k], st = !sigOk(r) ? 'bad' : sigChgWarn(r) || (r.selfSigned && !r.usageRights) ? 'warn' : r.wholeFile || r.laterSigned ? 'ok' : 'warn';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sigspot ' + st; placeEl(b, PdfVerify.drehen(f, p.rotation || 0));
    const what = I18N.t(st === 'bad' ? 'Signatur ungültig' : st === 'warn' ? (sigChgWarn(r) || !(r.wholeFile || r.laterSigned) ? 'Signatur gültig, danach geändert' : 'Signatur gültig, Identität nicht bestätigt') : 'Signatur gültig');
    b.title = `${what}: ${sigWho(r)}${fmtWhen(r.time || r.m) ? ', ' + fmtWhen(r.time || r.m) : ''} – ${I18N.t('Klicken für Signaturdetails')}`;
    b.setAttribute('aria-label', b.title);
    b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#${st === 'bad' ? 'i-shield-x' : st === 'warn' ? 'i-shield-alert' : 'i-shield-check'}"/></svg>`;
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.onclick = e => { e.stopPropagation(); sigDetails(d, f.k); };
    ov.append(b);
  }
};
function sigDetails(only, focusK = -1) {
  sigListRender(only, focusK);
  $('#sigDlg').showModal();
  const fc = $('#sigList .sigcard.focus');   // vom Stempel aus geöffnet: diese Signatur zeigen und hervorheben
  if (fc) { fc.scrollIntoView({ block: 'nearest' }); fc.focus(); } else $('#sigClose').focus();
}
function sigListRender(only, focusK = -1) {
  const yn = (ok, yes, no, mid) => ok === true ? `<span class="y">✓</span> ${yes}` : ok === false ? `<span class="n">✗</span> ${no}` : `<span class="m">?</span> ${mid || no}`;
  $('#sigList').innerHTML = sigDocs().flatMap(d => d.sigs.map((r, k) => `<div class="sigcard${d === only && k === focusK ? ' focus' : ''}" tabindex="-1"><h4>${esc(sigWho(r))}${d.sigs.length > 1 ? ` <small class="hint">(Signatur ${k + 1} von ${d.sigs.length})</small>` : ''}</h4>
    ${r.usageRights ? '<p class="hint"><b>Art:</b> Nutzungsrechte-Signatur – technische Freischaltung von Formularfunktionen durch den Hersteller der Erstellungssoftware, <b>keine Unterschrift einer Person</b>.</p>' : ''}
    <div class="hint">${[fmtWhen(r.time || r.m) && 'Zeitpunkt: ' + fmtWhen(r.time || r.m), r.reason && 'Grund: ' + esc(r.reason), r.location && 'Ort: ' + esc(r.location), r.signer?.email && 'E-Mail: ' + esc(r.signer.email)].filter(Boolean).join(' · ')}</div>
    <ul class="ck">
      <li>${yn(r.intact, 'Dokument seit der Signatur unverändert', 'Dokument wurde nach dem Signieren verändert')}</li>
      <li>${yn(r.valid, `Signatur passt zum Zertifikat (${esc(r.algorithm || '')})`, 'Signatur passt nicht zum Zertifikat', 'Signatur nicht prüfbar')}</li>
      <li>${yn(r.certValidAtTime, `Zertifikat zum Signaturzeitpunkt gültig${r.certFrom ? ` (${I18N.fmtDate(r.certFrom, { dateStyle: 'medium' })} – ${I18N.fmtDate(r.certTo, { dateStyle: 'medium' })})` : ''}`, 'Zertifikat war zum Signaturzeitpunkt nicht gültig')}</li>
      <li>${r.laterSigned ? '<span class="y">✓</span> Danach weiter signiert (normal bei mehreren Signaturen)' : yn(r.wholeFile, 'Umfasst das ganze Dokument', 'Nach dem Signieren wurden Änderungen angehängt', '')}</li>
      <li>Aussteller: ${esc([r.issuer?.cn, r.issuer?.o].filter(Boolean).join(', ') || '–')}${r.selfSigned ? ' <span class="m">(selbst ausgestellt – nur mit dem Unterzeichner abgleichen)</span>' : ''}</li>
      ${r.qualified ? '<li><span class="y">✓</span> Qualifiziertes Zertifikat (eIDAS-Kennzeichnung)</li>' : ''}
      ${trustLine(r)}
      ${levelLine(r)}
      ${r.ts ? (r.ts.ok ? `<li><span class="y">✓</span> ${esc(I18N.t('Zeitstempel geprüft'))}: ${esc(fmtWhen(r.ts.time))}${r.ts.tsa ? ', ' + esc(r.ts.tsa) : ''}</li>` : `<li><span class="n">✗</span> ${esc(I18N.t(r.ts.why || 'Zeitstempel nicht prüfbar'))}</li>`) : r.timestamp ? '<li><span class="y">✓</span> Mit Zeitstempel</li>' : (r.usageRights ? '' : `<li><span class="m">?</span> ${esc(I18N.t('Zeitpunkt nur vom Rechner des Unterzeichners angegeben – ohne Zeitstempel nicht bestätigt'))}</li>`)}
      ${r.changes?.length ? `<li>${esc(I18N.t('Danach geändert'))}:<ul class="ck">${r.changes.map(c => `<li>${c.warn ? '<span class="n">!</span>' : '<span class="y">✓</span>'} ${esc(I18N.t(c.text))}</li>`).join('')}</ul></li>` : ''}
      ${r.ltv ? '<li><span class="y">✓</span> Langzeitprüfdaten (LTV) eingebettet – bleibt auch nach Ablauf des Zertifikats prüfbar</li>' : ''}
      ${r.problems.length ? `<li class="hint">${esc(r.problems.join(' · '))}</li>` : ''}
    </ul>${!r.wholeFile && r.end > 0 && d.bytes ? `<button type="button" class="linkbtn" data-sigrev="${state.docs.indexOf(d)}:${k}" title="${esc(I18N.t('Öffnet das Dokument genau so, wie es unterschrieben wurde – ohne spätere Änderungen und Signaturen'))}">${esc(I18N.t('Signierte Fassung anzeigen'))}</button>` : ''}</div>`)).join('');
}
$('#sigClose').onclick = () => $('#sigDlg').close();
// Mitunterzeichnen bzw. „Digital signieren …“ (Menü): Speichern-Dialog mit „Digital signieren“ und sichtbarem Stempel – bei schon
// signierten Dokumenten wird das Original übernommen und die Signatur angehängt. Ohne Zertifikat gleich die Auswahl öffnen.
function digSignOpen() {
  closeMenu?.();
  if (!state.pages.length) { status('Zuerst eine PDF öffnen – dann lässt sie sich digital signieren.'); return; }
  openExport({ format: 'pdf', pages: 'all' });
  const x = $('#x-sign'); if (x && !x.checked) { x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); }
  const signed = sigDocs().length > 0;
  if (!signCert) status(signed ? 'Mitunterzeichnen: zuerst „Zertifikat wählen …“ – die vorhandenen Signaturen bleiben gültig.' : 'Digital signieren: zuerst „Zertifikat wählen …“ (.p12/.pfx, Windows-Zertifikat oder Signaturkarte), dann „Speichern“.');
  else status(signed ? 'Mitunterzeichnen: auf „Speichern“ klicken – die vorhandenen Signaturen bleiben gültig.' : `Digital signieren als ${signCert.name}: auf „Speichern“ klicken.`);
}
$('#sigCosign').onclick = digSignOpen;
$('#btnDigSign').onclick = digSignOpen;

/* ---------- Kommentare und Markierungen (wie die Kommentarleiste in Acrobat): alle Anmerkungen auf einen Blick ---------- */
const CMT_KIND = { link: 'Link', note: 'Notiz', hl: 'Markierung', text: 'Text', stamp: 'Stempel', sign: 'Unterschrift', ink: 'Freihand', shape: 'Form', img: 'Bild', field: 'Formularfeld', rd: 'Schwärzung', wo: 'Abdeckung' };
let cmtRows = [];
// Kommentare anderer Programme auf PDF-Seiten (js/kommentare.js, fromPdfJs) – je Dokument einmal lesen, nur Anzeige
async function extComments(p) {
  const d = state.docs[p.docIdx]; if (p.kind !== 'pdf' || !d?.js) return [];
  if (p.extFor === d.js) return p.extCmt;
  let list = [];
  try { const pg = await d.js.getPage(p.pageIdx + 1); list = Kommentare.fromPdfJs(await pg.getAnnotations()).map(e => ({ ...e, id: ++uid, pid: e.id })); } catch (e) { console.warn('Kommentare lesen:', e); }
  p.extCmt = list; p.extFor = d.js; return list;
}
async function cmtCollect() {
  const rows = [];
  for (const [i, p] of state.pages.entries()) {
    const ext = await extComments(p);
    if (!p.annots.length) { for (const e of ext) rows.push({ i, p, a: e, ext: true, kind: 'ext', label: e.label, text: e.text, by: [e.at, e.by].filter(Boolean).join(' · ') }); continue; }
    let words = p.ocr?.words || p.nwords;
    if (!words && p.kind === 'pdf' && p.native && p.annots.some(a => a.type === 'hl')) { p.nwords = await nativeWords(p).catch(() => null) || []; words = p.nwords; }
    for (const a of p.annots) {
      if (!CMT_KIND[a.type]) continue;
      let t = '';
      if (a.type === 'note' || a.type === 'text') t = a.text || '';
      else if (a.type === 'stamp') t = (a.text || '').replace(/\n/g, ' · ');
      else if (a.type === 'link') t = linkLabel(a);
      else if (a.type === 'field') t = `${a.name} (${{ text: 'Textfeld', multi: 'mehrzeilig', date: 'Datum', check: 'Kontrollkästchen', select: 'Auswahlliste', radio: 'Optionsfeld' }[a.ftype] || ''})`;
      else if (a.type === 'hl') t = a.text || (words || []).filter(w => { const cx = w.x + w.w / 2, cy = w.y + w.h / 2; return cx >= a.x && cx <= a.x + a.w && cy >= a.y && cy <= a.y + a.h; }).map(w => w.t).join(' ');
      t = t.replace(/\s+/g, ' ').trim();
      rows.push({ i, p, a, kind: a.type, label: a.type === 'sign' && a.kind ? SIG_KINDS[a.kind] : CMT_KIND[a.type], text: t,
        by: a.type === 'note' ? [a.at, a.by].filter(Boolean).join(' · ') : a.type === 'hl' ? a.author || '' : '', thread: a.type === 'note' || a.type === 'hl' });
    }
    for (const e of ext) rows.push({ i, p, a: e, ext: true, kind: 'ext', label: e.label, text: e.text, by: [e.at, e.by].filter(Boolean).join(' · ') });
  }
  return rows;
}
let cmtReply = null;   // Kommentar, unter dem gerade das Antwortfeld offen ist
const cmtHay = r => [r.text, r.label, r.by, ...(r.a.replies || []).map(x => x.by + ' ' + x.text)].join(' ').toLowerCase();
function cmtThread(r) {
  if (r.ext) {   // aus einem anderen Programm: Verlauf nur anzeigen
    const reps = (r.a.replies || []).map(x => `<li><span><small class="hint">${esc([x.at, x.by].filter(Boolean).join(' · '))}</small> ${esc(x.text)}</span></li>`).join('');
    return reps ? `<div class="cthr"><ul>${reps}</ul></div>` : '';
  }
  if (!r.thread) return '';
  const id = r.a.id, reps = (r.a.replies || []).map((x, k) => `<li><span><small class="hint">${esc([x.at, x.by].filter(Boolean).join(' · '))}</small> ${esc(x.text)}</span><button type="button" class="tocact" data-crdel="${id}:${k}" title="Antwort löschen" aria-label="Antwort ${k + 1} löschen">✕</button></li>`).join('');
  const form = cmtReply === id ? `<div class="crform"><input type="text" data-crin="${id}" autocomplete="off" aria-label="Antwort auf ${esc(r.label)} auf Seite ${r.i + 1}" placeholder="Antwort schreiben …"><button type="button" class="primary" data-crsend="${id}">Antworten</button></div>` : '';
  return reps || form ? `<div class="cthr">${reps ? `<ul>${reps}</ul>` : ''}${form}</div>` : '';
}
function cmtRender() {
  const q = $('#cmtQ').value.trim().toLowerCase(), k = $('#cmtType').value, st = $('#cmtState').value;
  const list = cmtRows.filter(r => (!k || r.kind === k) && (!st || ((r.thread || r.ext) && (st === 'open' ? !r.a.state : r.a.state === st))) && (!q || cmtHay(r).includes(q)));
  const by = {}; cmtRows.forEach(r => by[r.label] = (by[r.label] || 0) + 1);
  $('#cmtSum').textContent = cmtRows.length ? `${cmtRows.length} Einträge: ` + Object.entries(by).map(([l, n]) => `${n} × ${l}`).join(', ') + (list.length !== cmtRows.length ? ` – ${list.length} angezeigt` : '') : '';
  const stSel = r => `<select class="cstate${r.a.state ? ' set' : ''}" data-cst="${r.a.id}" aria-label="Status von ${esc(r.label)} auf Seite ${r.i + 1}">${Kommentare.STATES.map(([v, l]) => `<option value="${v}"${(r.a.state || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  $('#cmtList').innerHTML = list.map(r => `<li class="${r.thread || r.ext ? 'cmtl' : ''}"><button type="button" class="tocgo" data-cmt="${r.a.id}"${r.ext ? ' title="Aus einem anderen PDF-Programm – nur Anzeige"' : ''}><span><span class="ckind">${esc(r.label)}</span>${esc(r.text || '–')}${r.by ? ` <small class="hint">(${esc(r.by)})</small>` : ''}</span><span class="pg">S. ${r.i + 1}</span></button>${r.thread ? stSel(r) + `<button type="button" class="tocact crep" data-crep="${r.a.id}" title="Antworten" aria-label="Auf ${esc(r.label)} auf Seite ${r.i + 1} antworten" aria-expanded="${cmtReply === r.a.id}"><svg class="ic" aria-hidden="true"><use href="#i-reply"/></svg></button>` : ''}${r.ext ? (r.a.state ? `<span class="cstate set ro">${esc(Kommentare.label(r.a.state))}</span>` : '') : `<button type="button" class="tocact" data-cdel="${r.a.id}" title="Löschen" aria-label="${esc(r.label)} auf Seite ${r.i + 1} löschen">✕</button>`}${cmtThread(r)}</li>`).join('')
    || `<li class="empty">${cmtRows.length ? 'Nichts gefunden.' : 'Dieses Dokument hat noch keine Kommentare oder Markierungen. Werkzeuge dafür: Notiz, Markieren, Text, Stempel, Unterschrift.'}</li>`;
}
async function openComments() {
  if (!state.pages.length) return;
  closeMenu?.(); cmtRows = await cmtCollect();
  $('#cmtQ').value = ''; $('#cmtType').value = ''; $('#cmtState').value = ''; cmtReply = null; cmtRender();
  if (!$('#cmtDlg').open) $('#cmtDlg').showModal(); $('#cmtQ').focus();
}
$('#btnComments').onclick = openComments;
// Kommentar-Zusammenfassung als PDF bzw. Tabelle (E21, app-v388): alle Einträge mit Seite, Art, Verfasser, Status und Antworten
const cmtState = r => r.a.state ? Kommentare.label(r.a.state) : '';
$('#cmtPdf').onclick = async () => {
  if (!cmtRows.length) return;
  const name = state.docs[state.pages[0]?.docIdx]?.name || baseName?.() || '';
  const md = [`# ${I18N.t('Kommentare')}${name ? ': ' + name : ''}`, '', `${I18N.t('Stand')}: ${I18N.fmtDateTime(new Date())} · ${cmtRows.length} ${I18N.t('Einträge')}`, '',
    ...cmtRows.flatMap(r => [`**${I18N.t('Seite')} ${r.i + 1} – ${r.label}**${r.by ? ' (' + r.by + ')' : ''}${cmtState(r) ? ' – ' + cmtState(r) : ''}  `, (r.text || '–').replace(/[*_#`]/g, '\\$&'), ...(r.a.replies || []).map(x => `- ${[x.at, x.by].filter(Boolean).join(' · ')}: ${x.text}`), ''])].join('\n');
  const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
  download(await TextPdf.build(PDFLib, { text: md, kind: 'md', title: I18N.t('Kommentare'), fonts: { fontkit: fk, regular, bold, mono } }), `${I18N.t('Kommentare')} ${String(name).replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}.pdf`.replace(/ \.pdf$/, '.pdf'), 'application/pdf');
};
$('#cmtCsv').onclick = () => {
  if (!cmtRows.length) return;
  const rows = [[I18N.t('Seite'), I18N.t('Art'), I18N.t('Text'), I18N.t('Verfasser / Datum'), I18N.t('Status'), I18N.t('Antworten')],
    ...cmtRows.map(r => [r.i + 1, r.label, r.text, r.by, cmtState(r), (r.a.replies || []).map(x => `${[x.at, x.by].filter(Boolean).join(' · ')}: ${x.text}`).join(' | ')])];
  download(new TextEncoder().encode(Tools.csv ? Tools.csv(rows) : rows.map(r => r.join(';')).join('\r\n')), `${I18N.t('Kommentare')}.csv`, 'text/csv');
};
$('#cmtQ').oninput = cmtRender; $('#cmtType').onchange = cmtRender; $('#cmtState').onchange = cmtRender;
// Antworten und Status (js/kommentare.js): gehen mit in die PDF, Acrobat zeigt sie als Verlauf
const cmtFind = id => cmtRows.find(x => x.a.id === +id);
function cmtSend(id) {
  const r = cmtFind(id), inp = $(`[data-crin="${id}"]`); if (!r || !inp) return;
  if (!inp.value.trim()) { inp.focus(); return; }
  pushUndo(r.p); Kommentare.reply(r.a, inp.value, S.author); state.dirty = true; cmtReply = null; refresh(); cmtRender();
  status(`Antwort auf ${r.label} (Seite ${r.i + 1}) hinzugefügt.`);
  $(`[data-crep="${id}"]`)?.focus();
}
$('#cmtList').addEventListener('change', e => {
  const sel = e.target.closest('[data-cst]'); if (!sel) return;
  const r = cmtFind(sel.dataset.cst); if (!r) return;
  pushUndo(r.p); Kommentare.setState(r.a, sel.value, S.author); state.dirty = true; refresh();
  sel.classList.toggle('set', !!sel.value);
  status(`Status von ${r.label} (Seite ${r.i + 1}): ${Kommentare.label(sel.value)}.`);
  if ($('#cmtState').value) cmtRender();
});
$('#cmtList').addEventListener('keydown', e => {
  const inp = e.target.closest('[data-crin]'); if (!inp) return;
  if (e.key === 'Enter') { e.preventDefault(); cmtSend(inp.dataset.crin); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const id = cmtReply; cmtReply = null; cmtRender(); $(`[data-crep="${id}"]`)?.focus(); }
});
$('#cmtClose').onclick = () => $('#cmtDlg').close();
$('#cmtList').addEventListener('click', async e => {
  const rep = e.target.closest('[data-crep]'), send = e.target.closest('[data-crsend]'), rdel = e.target.closest('[data-crdel]');
  if (rep) { cmtReply = cmtReply === +rep.dataset.crep ? null : +rep.dataset.crep; cmtRender(); (cmtReply ? $(`[data-crin="${cmtReply}"]`) : $(`[data-crep="${rep.dataset.crep}"]`))?.focus(); return; }
  if (send) { cmtSend(send.dataset.crsend); return; }
  if (rdel) {
    const [id, k] = rdel.dataset.crdel.split(':').map(Number), r = cmtFind(id); if (!r?.a.replies?.[k]) return;
    pushUndo(r.p); r.a.replies.splice(k, 1); if (!r.a.replies.length) delete r.a.replies; state.dirty = true; refresh(); cmtRender();
    status('Antwort gelöscht (Strg+Z macht es rückgängig).'); $(`[data-crep="${id}"]`)?.focus(); return;
  }
  const del = e.target.closest('[data-cdel]'), go = e.target.closest('[data-cmt]');
  const r = cmtRows.find(x => x.a.id === +(del || go)?.dataset[del ? 'cdel' : 'cmt']); if (!r) return;
  if (del) {
    pushUndo(r.p); r.p.annots.splice(r.p.annots.indexOf(r.a), 1); state.dirty = true; refresh();
    cmtRows = await cmtCollect(); cmtRender(); status(`${r.label} auf Seite ${r.i + 1} gelöscht (Strg+Z macht es rückgängig).`);
    ($('#cmtList [data-cdel]') || $('#cmtQ')).focus(); return;
  }
  $('#cmtDlg').close(); state.sel = r.i; state.annSel = r.a.id; setView('page');
  status(`Seite ${r.i + 1}: ${r.label}${r.text ? ' – ' + r.text.slice(0, 80) : ''}`);
});
$('#cmtCopy').onclick = async () => {
  const name = (state.docs.length === 1 && state.docs[0].name) || filename();
  const txt = `Kommentare und Markierungen – ${name}\n\n` + cmtRows.map(r => [`Seite ${r.i + 1} · ${r.label}${r.by ? ' (' + r.by + ')' : ''}: ${r.text || '–'}`, ...Kommentare.plain(r.a)].join('\n')).join('\n');
  try { await navigator.clipboard.writeText(txt); status(`${cmtRows.length} Einträge in die Zwischenablage kopiert.`); } catch { status('Kopieren nicht möglich.'); }
};

/* ---------- QR-Code einfügen (Mehr-Menü): GiroCode nach EPC oder Link/Text als Bild auf die aktuelle Seite (js/qrstempel.js) ---------- */
// Wie „Bild einfügen“: danach verschieben und skalieren; Alt-Text für PDF/UA. Eigene Bankdaten bleiben nur auf diesem Gerät (localStorage).
let qrTried = false, qrErr = '';
const qrKind = () => $('#qrForm input[name="qrKind"]:checked').value;
function qrData() {
  if (qrKind() === 'giro') {
    const d = { name: $('#qrName').value.trim(), iban: $('#qrIban').value, bic: $('#qrBic').value.trim(), amount: $('#qrAmount').value, purpose: $('#qrPurpose').value.trim() };
    const r = QrStempel.epc(d);
    return { ...r, caption: 'GiroCode', alt: QrStempel.alt('giro', { name: d.name, iban: r.iban, amount: r.amount, purpose: d.purpose }), save: { name: d.name, iban: QrStempel.ibanFmt(r.iban), bic: d.bic.toUpperCase() } };
  }
  const r = QrStempel.link($('#qrText').value);
  return { ...r, alt: QrStempel.alt('link', { text: r.payload }) };
}
function qrMatrix(payload) { qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; const q = qrcode(0, 'M'); q.addData(payload, 'Byte'); q.make(); return q; }
function qrPreview() {
  let d; try { d = qrData(); } catch (e) { qrErr = e.message; $('#qrPrev').innerHTML = ''; $('#qrMsg').textContent = qrTried ? e.message : ''; return null; }
  try { $('#qrPrev').innerHTML = qrMatrix(d.payload).createSvgTag({ cellSize: 3, margin: 2, scalable: true }); } catch { $('#qrPrev').innerHTML = ''; }
  $('#qrMsg').textContent = ''; return d;
}
function qrSwitch() { const g = qrKind() === 'giro'; $('#qrGiro').hidden = !g; $('#qrLink').hidden = g; qrPreview(); }
// QR als PNG: 10 px je Modul, Ruhezone 4 Module (ISO/IEC 18004), darunter auf Wunsch „GiroCode“
function qrCanvas(d) {
  const q = qrMatrix(d.payload), n = q.getModuleCount(), cell = 10, m = 4 * cell, size = n * cell + 2 * m, capH = d.caption ? Math.round(size * 0.12) : 0;
  const c = Imaging.canvas(size, size + capH), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(m + k * cell, m + r * cell, cell, cell);
  if (capH) { x.font = `600 ${Math.round(capH * 0.7)}px "DejaVu Sans", Verdana, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.caption, size / 2, size - m / 2 + capH / 2); }
  return c;
}
$('#btnQrIns').onclick = async () => {
  closeMenu?.();
  if (!cur()) { status('Zuerst ein Dokument öffnen – der QR-Code kommt auf die aktuelle Seite.'); return; }
  try { await loadQrcode(); } catch { status('Der QR-Code-Baustein konnte nicht geladen werden.'); return; }
  const v = QrStempel.prefill(state.meta || {}, LS.get('qrGiro', {}) || {}, S.ownName || '');
  $('#qrName').value = v.name; $('#qrIban').value = v.iban; $('#qrBic').value = v.bic; $('#qrAmount').value = v.amount; $('#qrPurpose').value = v.purpose; $('#qrText').value = '';
  qrTried = false; qrSwitch(); $('#qrDlg').showModal();
  (qrKind() === 'giro' ? [...document.querySelectorAll('#qrGiro input')].find(i => !i.value && i.id !== 'qrBic') || $('#qrName') : $('#qrText')).focus();
};
$('#qrForm').addEventListener('input', () => qrPreview());
document.querySelectorAll('#qrForm input[name="qrKind"]').forEach(r => r.onchange = () => { qrSwitch(); (qrKind() === 'giro' ? $('#qrName') : $('#qrText')).focus(); });
$('#qrCancel').onclick = () => $('#qrDlg').close();
$('#qrForm').addEventListener('submit', e => {
  e.preventDefault(); qrTried = true;
  const d = qrPreview(), p = cur();
  if (!d || !p) {   // Cursor ins betroffene Feld
    const m = qrErr, id = qrKind() !== 'giro' ? 'qrText' : /IBAN/.test(m) ? 'qrIban' : /BIC/.test(m) ? 'qrBic' : /Betrag/.test(m) ? 'qrAmount' : /Verwendungszweck/.test(m) ? 'qrPurpose' : 'qrName';
    $('#' + id).focus(); return;
  }
  const c = qrCanvas(d), ar = c.height / c.width, w = d.caption ? 0.17 : 0.15, h = w * ar * p.w / p.h;
  pushUndo(p);
  const a = { id: ++uid, type: 'img', img: c.toDataURL('image/png'), ar, x: 1 - w - 0.05, y: clamp(1 - h - 0.05, 0, 1 - h), w, h, alt: d.alt };
  p.annots.push(a); state.annSel = a.id; state.dirty = true;
  if (d.save) LS.set('qrGiro', d.save);
  $('#qrDlg').close(); setTool('select'); refresh();
  status(d.caption ? 'GiroCode unten rechts eingefügt – zum Verschieben ziehen, Größe am Anfasser unten rechts, Entf löscht.' : 'QR-Code unten rechts eingefügt – zum Verschieben ziehen, Größe am Anfasser unten rechts, Entf löscht.');
});

/* ---------- Suchen im Dokument (Strg+F, wie Acrobat/Word): Leiste über der Seite, „3 von 12“, Treffer für Treffer ---------- */
// Nutzt dieselbe Suche wie „Suche im Dokument“ rechts (state.query); Treffer je Seite zählt hitCount()
// Treffer je Seite: aus der Wortebene (wie die Markierungen), ohne schon ersetzte/abgedeckte Stellen; sonst aus dem Seitentext
function findHits() {
  const out = [], q = state.query;
  state.pages.forEach((p, i) => {
    if (state.qRange && !state.qRange.has(i)) return;
    const ws = p.ocr?.words || p.nwords, n = ws && q ? wordHits(p, ws).length : hitCount(p);
    for (let k = 0; k < n; k++) out.push({ i, k });
  });
  return out;
}
function findShow(pos) {
  const hits = findHits(), q = state.query;
  if (!q || q.length < 2) { state.findCur = null; $('#findN').textContent = ''; renderAnns(); return; }
  if (!hits.length) {
    state.findCur = null; renderAnns();
    const anyText = state.pages.some(p => pageText(p).trim());
    $('#findN').textContent = anyText ? 'Keine Treffer' : 'Kein Text – erst Texterkennung';
    return;
  }
  pos = ((pos % hits.length) + hits.length) % hits.length;
  const h = hits[pos]; findShow.pos = pos;
  state.findCur = { id: state.pages[h.i].id, k: h.k };
  $('#findN').textContent = `${pos + 1} von ${hits.length}`;
  if (state.sel !== h.i) { state.sel = h.i; refresh(); } else renderAnns();
  requestAnimationFrame(() => document.querySelector('#overlay .found.cur')?.scrollIntoView({ block: 'center', inline: 'nearest' }));
}
// Ersten Treffer ab der aktuellen Seite wählen
function findFirst() {
  const hits = findHits(), at = hits.findIndex(h => h.i >= Math.max(0, state.sel));
  findShow(at < 0 ? 0 : at);
}
function findStep(d) { if (!state.findCur) return findFirst(); findShow((findShow.pos || 0) + d); }
function openFind() {
  if (!state.pages.length) return;
  const bar = $('#findBar'); bar.hidden = false;
  const f = $('#findQ'); if (!f.value && $('#q').value) f.value = $('#q').value;
  f.focus(); f.select();
  if (f.value.trim().length >= 2) findFirst();
}
function closeFind() {
  $('#findBar').hidden = true; state.findCur = null; $('#findRepl').hidden = true; $('#findReplT').setAttribute('aria-expanded', 'false');
  $('#findQ').value = ''; const q = $('#q'); if (q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
  renderAnns(); $('#viewer').focus({ preventScroll: true });
}
let findT = 0;
$('#findQ').addEventListener('input', () => {
  clearTimeout(findT);
  findT = setTimeout(() => { const q = $('#q'); q.value = $('#findQ').value; q.dispatchEvent(new Event('input')); findFirst(); }, 150);
});
$('#findQ').addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === 'F3') { e.preventDefault(); clearTimeout(findT); if ($('#q').value !== $('#findQ').value) { $('#q').value = $('#findQ').value; $('#q').dispatchEvent(new Event('input')); findFirst(); } else findStep(e.shiftKey ? -1 : 1); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFind(); }
});
/* Suchen & Ersetzen: aktueller Treffer oder alle – originalgetreu wie „Text ändern“, mit Fälschungsschutz */
$('#findReplT').onclick = () => {
  const on = $('#findRepl').hidden; $('#findRepl').hidden = !on; $('#findReplT').setAttribute('aria-expanded', String(on));
  if (on) $('#replQ').focus();
};
async function replaceCurrent() {
  const q = $('#findQ').value.trim(), repl = $('#replQ').value;
  if (q.length < 2) return status('Bitte zuerst einen Suchbegriff mit mindestens 2 Zeichen eingeben.');
  if (!state.findCur) { findFirst(); if (!state.findCur) return; }
  const p = state.pages.find(x => x.id === state.findCur.id); if (!p) return;
  if (sigWarn(p, replaceCurrent)) return;
  const r = await replaceOnPage(p, q, repl, state.findCur.k);
  if (r.blocked) status(PROT_MSG.urkunde);
  else if (r.n) status(`Ersetzt: „${q}“ → „${repl}“${r.prot ? ' – ' + PROT_MSG[r.prot] : ''}`);
  renderAnns(); renderThumbs();
  findShow(findShow.pos || 0);   // gleiche Position = nächster Treffer (der ersetzte zählt nicht mehr)
}
async function replaceAll() {
  const q = $('#findQ').value.trim(), repl = $('#replQ').value;
  if (q.length < 2) return status('Bitte zuerst einen Suchbegriff mit mindestens 2 Zeichen eingeben.');
  const signed = state.pages.find(p => { const d = p.kind === 'pdf' && state.docs[p.docIdx]; return d && (d.sigs ? d.sigs.some(r => !r.usageRights) : d.signed) && !d.sigWarned; });
  if (signed && sigWarn(signed, replaceAll)) return;
  let n = 0, pages = 0, blocked = 0, marked = 0;
  await undoGroup(async () => {   // alle Seiten zusammen mit einem Strg+Z rückgängig
    for (const [i, p] of state.pages.entries()) {
      status(`Ersetze auf Seite ${i + 1} von ${state.pages.length} …`, i / state.pages.length);
      const r = await replaceOnPage(p, q, repl);
      if (r.blocked) blocked++;
      if (r.n) { n += r.n; pages++; if (r.prot) marked++; }
    }
  });
  renderAnns(); renderThumbs();
  status(n ? `${n}× „${q}“ ersetzt auf ${pages} Seite(n).${marked ? ` ${marked} Seite(n) als Nachweis markiert.` : ''}${blocked ? ` ${blocked} Seite(n) übersprungen (Urkunde/Bescheid – Schutz vor Fälschung).` : ''}`
           : blocked ? PROT_MSG.urkunde : `„${q}“ nicht gefunden.`);
  findFirst();
}
/* Alle Treffer markieren: jede Fundstelle (auch Wortgruppen wie „15. November“) wird eine Markierung in der Farbe/Art des Textmarkers */
async function markAll() {
  const q = $('#findQ').value.trim().toLowerCase().replace(/\s+/g, ' ');
  if (q.length < 2) return status('Bitte zuerst einen Suchbegriff mit mindestens 2 Zeichen eingeben.');
  const signed = state.pages.find(p => { const d = p.kind === 'pdf' && state.docs[p.docIdx]; return d && (d.sigs ? d.sigs.some(r => !r.usageRights) : d.signed) && !d.sigWarned; });
  if (signed && sigWarn(signed, markAll)) return;
  const n0 = q.split(' ').length, re = searchRe(q, 'iu');
  // Treffer ab Wort i: dasselbe Muster wie die Suche („ß“ = „ss“, optional ganze Wörter), auch über mehrere Wörter
  const matchAt = (seq, i) => i + n0 <= seq.length && wordsMatch(seq.slice(i, i + n0).map(x => x.w), re) ? i + n0 - 1 : -1;
  let n = 0, pages = 0, noText = 0, already = 0;
  await undoGroup(async () => {   // alles zusammen mit einem Strg+Z rückgängig
    for (const [pi, p] of state.pages.entries()) {
      status(`Markiere auf Seite ${pi + 1} von ${state.pages.length} …`, pi / state.pages.length);
      let items = p.ocr?.words;
      if (!items?.length && p.kind === 'pdf' && p.native) { if (!p.nwords) p.nwords = await nativeWords(p).catch(() => null) || []; items = p.nwords; }
      if (!items?.length) { noText++; continue; }
      const ix = hlIndex(items), covered = w => { const cx = w.x + w.w / 2, cy = w.y + w.h / 2; return coveredWord(p, w) || p.annots.some(a => a.type === 'hl' && cx >= a.x && cx <= a.x + a.w && cy >= a.y && cy <= a.y + a.h && (!a.rects || a.rects.some(r => { const rx = a.x + r.x * a.w, ry = a.y + r.y * a.h; return cx >= rx && cx <= rx + r.w * a.w && cy >= ry && cy <= ry + r.h * a.h; }))); };
      let added = 0;
      for (let i = 0; i < ix.seq.length; i++) {
        const j = matchAt(ix.seq, i); if (j < 0) continue;
        if (covered(ix.seq[i].w)) { already++; i = j; continue; }
        if (!added) pushUndo(p);
        const a = { id: ++uid, type: 'hl', color: S.hlColor, style: S.hlStyle }; hlSnap(a, ix, i, j); p.annots.push(a);
        added++; i = j;
      }
      if (added) { n += added; pages++; }
    }
  });
  if (n) state.dirty = true;
  renderAnns(); renderThumbs();
  status(n ? `${n}× „${$('#findQ').value.trim()}“ markiert auf ${pages} Seite(n) – Strg+Z nimmt alle zurück.`
           : already ? 'Alle Treffer sind schon markiert.' : noText === state.pages.length ? 'Kein Text – erst Texterkennung' : `„${$('#findQ').value.trim()}“ nicht gefunden.`);
}
$('#findMark').onclick = markAll;
$('#replOne').onclick = replaceCurrent;
$('#replAll').onclick = replaceAll;
$('#replQ').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); (e.ctrlKey || e.metaKey ? replaceAll : replaceCurrent)(); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFind(); }
});
$('#findNext').onclick = () => findStep(1);
$('#findPrev').onclick = () => findStep(-1);
$('#findClose').onclick = closeFind;
addEventListener('keydown', e => {
  if (!state.pages.length || document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); openFind(); }
  else if (e.key === 'F3' && !$('#findBar').hidden && document.activeElement !== $('#findQ')) { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); }
});
// Hilfe-Fenster: Suchbegriff an die ausführliche Hilfe (pdfmy.de/hilfe.html) übergeben
// Partnerfassungen können Hilfeseite und Art des Öffnens in js/config.js festlegen (APP.seiten.hilfe, APP.seiteOeffnen) – ohne den Kern zu ändern
const helpGo = () => { const v = $('#helpQ').value.trim(), url = (APP.seiten?.hilfe || 'hilfe.html') + (v ? '#suche=' + encodeURIComponent(v) : ''); if (typeof APP.seiteOeffnen === 'function') APP.seiteOeffnen(url); else window.open(url, '_blank', 'noopener'); };
$('#helpQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); helpGo(); } });
$('#helpQBtn').onclick = helpGo;
$('#prpCancel').onclick = () => $('#propDlg').close();
$('#propForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = id => $(id).value.trim();
  const next = { title: v('#pr-title'), author: v('#pr-author'), subject: v('#pr-subject'), keywords: v('#pr-keywords') };
  const cur = await docProps(state.pages, state.meta);
  $('#propDlg').close();
  if (next.title === cur.title && next.author === (cur.author || '') && next.subject === (cur.subject || '') && next.keywords === cur.keywords.join(', ')) return status('Dokumenteigenschaften unverändert.');
  state.meta.docProps = next; state.dirty = true; refresh();
  status('Dokumenteigenschaften übernommen – sie werden beim Speichern in die PDF geschrieben.');
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'd' && state.pages.length && !document.querySelector('dialog[open]')) { e.preventDefault(); openProps(); } });

/* ---------- Mehrere Dokumente: hinzufügen, ersetzen oder parallel in einem neuen Fenster ---------- */
function askOpen(files) {
  return new Promise(res => {
    const d = $('#openDlg'), n = files.length;
    $('#openWhat').textContent = `${n === 1 ? `„${files[0].name}“` : `${n} Dateien`} öffnen – es ist bereits ein Dokument geöffnet.`;
    $('#openReplHint').textContent = state.dirty ? 'Achtung: Das geöffnete Dokument ist noch nicht gespeichert und wird geschlossen.' : 'Das geöffnete Dokument wird geschlossen.';
    d.onclick = e => { const b = e.target.closest('[data-open]'); if (!b) return; d.close(); res(b.dataset.open || null); };
    d.oncancel = () => res(null);
    d.showModal(); d.querySelector('[data-open="add"]').focus();
  });
}
window.openWithChoice = async files => {
  if (!files?.length) return;
  // Unverändert geöffnete PDFs gelten nicht als „ungespeichert“ (das Original liegt ja auf dem Rechner)
  const fresh = async () => { await importFiles(files); if (files.every(f => /\.pdf$/i.test(f.name))) { state.dirty = false; refresh(); } };
  if (!state.pages.length) return fresh();
  const c = await askOpen(files);
  if (c === 'add') return importFiles(files);
  if (c === 'window') { newTab(); return fresh(); }
  if (c === 'replace') {
    if (state.pages.length) offerReopen(snapshot(), tabName(tabCur));   // „Ersetzen“ ist rückgängig zu machen wie „Schließen“
    resetDoc(); await importFiles(files);
    if (files.every(f => /\.pdf$/i.test(f.name))) { state.dirty = false; refresh(); }   // ein umgewandeltes Bild/Office-Dokument ist noch nicht gespeichert
  }
};
// Datei an ein neues PDFMy-Fenster übergeben: nur zwischen Fenstern derselben Herkunft, nichts verlässt das Gerät
const pendingOpen = new Map();
function openInNewWindow(files) {
  const w = window.open(location.pathname + '#empfang', '_blank');
  if (!w) return toast('Der Browser hat das neue Fenster blockiert. Bitte Pop-ups für pdfmy.de erlauben.', 7000);
  if (files?.length) pendingOpen.set(w, files);
}
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
  if (e.data.type === 'pdfmy:empfang-bereit' && pendingOpen.has(e.source)) { e.source.postMessage({ type: 'pdfmy:dateien', files: pendingOpen.get(e.source) }, location.origin); pendingOpen.delete(e.source); }
  else if (e.data.type === 'pdfmy:dateien' && e.source === window.opener && Array.isArray(e.data.files)) importFiles(e.data.files.filter(f => f instanceof File));
});
if (location.hash === '#empfang') {
  history.replaceState(null, '', location.pathname + location.search);
  try { window.opener?.postMessage({ type: 'pdfmy:empfang-bereit' }, location.origin); } catch {}
}
$('#btnNewWin').onclick = () => newTab();

/* ---------- Reiter: mehrere Dokumente im selben Fenster (wie in Acrobat) ----------
   Jeder Reiter hält seinen eigenen Dokument-Zustand; beim Wechsel wird er ausgetauscht. */
// Alles, was resetDoc() zum Dokument zählt – fehlte ein Feld (z. B. Anhänge, Akte, Schlagwörter, Ablage-Herkunft), ging es beim
// Reiterwechsel verloren oder rutschte in den anderen Reiter
const DOC_KEYS = ['files', 'filesDirty', 'marks', 'einv', 'assignee', 'akte', 'akteTouched', 'tags', 'cf', 'cfTouched', 'fromArchive', 'pages', 'docs', 'sel', 'annSel', 'editing', 'crop', 'undo', 'touched', 'dirty', 'meta', 'picked', 'anchor', 'view', 'intent', 'inputBytes', 'fromScanner', 'scanDone', 'autoArmed', 'wv', 'metaShown', 'letterLikeWas'];
const newRid = () => Math.random().toString(36).slice(2);
const tabs = [{ snap: null, rid: newRid() }]; let tabCur = 0;
const snapshot = () => Object.fromEntries(DOC_KEYS.map(k => [k, state[k]]));
// Für freeDocsLater (js/app.js): Dokumente, die andere Reiter oder „Wieder öffnen“ noch brauchen
window.liveDocs = () => [...tabs.flatMap(t => t.snap?.docs || []), ...(lastClosed?.snap?.docs || [])];
function restoreTab(i) {
  tabCur = i; const s = tabs[i].snap;
  if (s) Object.assign(state, s); else { resetDoc(); return renderTabs(); }
  $('#assignee').value = state.assignee || ''; if ($('#m-wv')) $('#m-wv').value = state.wv || '';
  $('#akte').value = state.akte || ''; $('#tags').value = state.tags || '';
  setLbl('#btnGrid', state.view === 'grid' ? 'Einzelseite' : 'Seitenübersicht');
  window.cfRender?.(); window.attRefresh?.();
  renderForm(); refresh(); renderTabs();
}
// Lange Vorgänge (Ablegen, PDF erzeugen, Scan, Import) arbeiten am Ende auf dem sichtbaren Reiter – solange nicht wechseln
const docBusy = () => !!state.working || state.scanning > 0 || state.importing > 0 || !!$('#btnFile')?.disabled;
const busyToast = () => toast(I18N.t('Bitte warten, bis der laufende Vorgang fertig ist.'));
// Für busyNow() (js/app.js): ein ungespeicherter Reiter im Hintergrund verhindert das automatische Update-Neuladen
window.otherTabsDirty = () => tabs.some((t, i) => i !== tabCur && t.snap && t.snap.dirty && t.snap.pages?.length);
function switchTab(i) { if (i === tabCur || !tabs[i]) return; if (docBusy()) return busyToast(); rescueFlush(); tabs[tabCur].snap = snapshot(); restoreTab(i); status(`Reiter: ${tabName(i)}`); }
function newTab() {
  if (docBusy()) return busyToast();
  rescueFlush(); tabs[tabCur].snap = snapshot();
  tabs.push({ snap: null, rid: newRid() }); tabCur = tabs.length - 1;
  resetDoc(); renderTabs(); status('Neuer Reiter – Datei öffnen, scannen oder hierher ziehen.');
}
// Schließen verwirft nichts endgültig: 20 s lang „Wieder öffnen“ (Fehlerbericht vom Handy 25.10.2026 – nach einem Kamerascan
// waren 5 Seiten mit einem Tipp auf „ד und „OK“ weg)
let lastClosed = null;
function offerReopen(snap, name) {
  lastClosed = { snap, name };
  // Lange Dateinamen in der Mitte kürzen (Anfang und Endung bleiben lesbar), voller Name im Tooltip
  const short = name.length > 42 ? name.slice(0, 26).replace(/[\s_-]+$/, '') + '…' + name.slice(-13).replace(/^[\s_-]+/, '') : name;
  const np = snap.pages.length;
  $('#closedText').textContent = np === 1 ? `„${short}“ geschlossen (1 Seite).` : `„${short}“ geschlossen (${np} Seiten).`;
  $('#closedText').title = name;
  const b = $('#closedBanner'); b.hidden = false;
  const arm = () => { clearTimeout(b._h); b._h = setTimeout(() => { b.hidden = true; lastClosed = null; }, 20000); };
  arm(); b.onmouseenter = () => clearTimeout(b._h); b.onmouseleave = arm;
  $('#closedUndo').focus({ preventScroll: true });   // sonst viele Tabulatorschritte – die Frist wäre abgelaufen
}
$('#closedUndo').onclick = () => {
  const c = lastClosed; $('#closedBanner').hidden = true; lastClosed = null; if (!c) return;
  if (state.pages.length) { rescueFlush(); tabs[tabCur].snap = snapshot(); tabs.push({ snap: c.snap, rid: newRid() }); restoreTab(tabs.length - 1); }
  else { tabs[tabCur].snap = c.snap; restoreTab(tabCur); }
  logLine(`Dokument wiederhergestellt: ${c.snap.pages.length} Seite(n)`);
  status(`„${c.name}“ wiederhergestellt – jetzt „Speichern“, „Ablegen“ oder „Teilen“.`);
};
$('#closedX').onclick = () => { $('#closedBanner').hidden = true; lastClosed = null; };
function closeTab(i) {
  const s = i === tabCur ? snapshot() : tabs[i].snap, unsaved = s && s.dirty && s.pages.length;
  if (unsaved && !confirm(`„${tabName(i)}“ schließen? Die ${s.pages.length} Seite(n) wurden noch nicht gespeichert.\n\nZum Behalten „Abbrechen“ wählen und dann „Speichern“, „Ablegen“ oder „Teilen“ wählen.`)) return;
  if (s && s.pages.length) { offerReopen(s, tabName(i)); logLine(`Dokument geschlossen: ${s.pages.length} Seite(n)${unsaved ? ', nicht gespeichert' : ''}`); }
  if (i === tabCur) Camera.handed.slice().forEach(Camera.dropBackup);
  if (tabs.length === 1) { resetDoc(); tabs[0].snap = null; renderTabs(); status('Bereit.'); return; }
  if (i !== tabCur) tabs[tabCur].snap = snapshot();
  rescueDrop(tabs[i].rid); tabs.splice(i, 1); freeDocsLater(s?.docs);   // Speicher nach Ablauf von „Wieder öffnen“ freigeben
  const next = i < tabCur ? tabCur - 1 : i === tabCur ? Math.min(i, tabs.length - 1) : tabCur;
  restoreTab(next);
}
function tabName(i) {
  const s = i === tabCur ? state : tabs[i].snap;
  if (!s || !s.pages.length) return 'Neues Dokument';
  return (s.docs[0] && s.docs[0].name) || [s.meta && s.meta.type, s.meta && s.meta.sender].filter(Boolean).join(' – ') || 'Scan';
}
function renderTabs() {
  const box = $('#doctabs'); if (!box) return;
  box.hidden = tabs.length < 2;
  if (box.hidden) return;
  box.innerHTML = tabs.map((t, i) => {
    const s = i === tabCur ? state : t.snap, n = tabName(i), dirty = s && s.dirty && s.pages.length;
    return `<div class="dt${i === tabCur ? ' on' : ''}"><button type="button" class="dt-name" data-tab="${i}"${i === tabCur ? ' aria-current="page"' : ''} title="${esc(n)}">${esc(n)}${dirty ? '<span class="dt-dirty" aria-label="nicht gespeichert"> ●</span>' : ''}</button><button type="button" class="dt-close" data-close="${i}" aria-label="${esc(n)} schließen" title="Reiter schließen">✕</button></div>`;
  }).join('') + '<button type="button" class="dt-add" title="Neuer Reiter" aria-label="Neuer Reiter">+</button>';
}
$('#doctabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab != null) switchTab(+b.dataset.tab);
  else if (b.dataset.close != null) { if (+b.dataset.close === tabCur && docBusy()) busyToast(); else closeTab(+b.dataset.close); }
  else if (b.classList.contains('dt-add')) newTab();
});
// „Schließen“ in der Kopfzeile schließt den aktuellen Reiter
$('#btnNew').onclick = () => docBusy() ? busyToast() : closeTab(tabCur);
window.renderTabs = renderTabs;

/* ---------- Absturzschutz (wie Word): ungespeicherte Arbeit laufend lokal sichern und beim nächsten Start anbieten ----------
   Nur im Browser (IndexedDB), nichts verlässt das Gerät. Gelöscht beim Speichern oder Schließen, per „Verwerfen“ oder nach 7 Tagen. */
// Grenze nach Größe statt Seitenzahl (08.11.2026): gemessen sichert PDFMy 1.200 Textseiten in 1,1 s – die frühere Grenze von 300 Seiten
// ließ große Dokumente still ohne Schutz. Große Dokumente werden seltener gesichert (BIG_*), über RESCUE_MB gar nicht – mit Hinweis.
const SID = newRid(), RESCUE_DAYS = 7, RESCUE_MAX = 5, RESCUE_MB = 400, BIG_MB = 40, BIG_PAGES = 300, BIG_QUIET = 15000, BIG_GAP = 60000;
const docMB = () => state.docs.reduce((n, d) => n + (d?.bytes?.length || d?.bytes?.byteLength || 0), 0) / 1e6;
let rescueLast = 0, rescueTooBig = '';
// Solange dieses Fenster offen ist, hält es eine Sperre – andere Fenster bieten seine Sicherungen dann nicht an
navigator.locks?.request('pdfmy-sess-' + SID, () => new Promise(() => {})).catch(() => {});
let rescueTimer = null, rescueBusy = false, rescueSig = '', rescueUndo = null, rescueWasDirty = false;
// Die Liste „rescue“ enthält nur Name, Zeit und Seitenzahl; die PDF jeder Sicherung liegt unter einem eigenen Schlüssel. Früher stand alles
// in einem Wert – jede Sicherung schrieb dann alle (bis zu 5) gesicherten PDFs komplett neu, bei großen Dateien Hunderte MB je Änderung.
const rescueKey = rid => 'rescue:' + rid;
const rescueList = async () => (await idb.get('rescue')) || [];
const rescueBytes = async e => e.bytes || await idb.get(rescueKey(e.rid));   // e.bytes: Sicherungen bis app-v225
async function rescueDrop(rid) {
  const l = await rescueList();
  if (l.some(x => x.rid === rid)) await idb.set('rescue', l.filter(x => x.rid !== rid));
  await idb.del(rescueKey(rid)).catch(() => {});
}
const rescueJob = () => ({ rid: tabs[tabCur].rid, mb: docMB(), pages: state.pages.slice(), meta: state.meta, dirty: state.dirty && state.pages.length > 0, name: (state.docs.length === 1 && state.docs[0].name) || filename(), cam: Camera.handed.slice() });
async function rescueSave(job) {
  // nicht während eines Speichervorgangs sichern – der Nutzer soll nicht auf die Sicherung warten
  if (rescueBusy || buildPdf.active) { clearTimeout(rescueTimer); rescueTimer = setTimeout(() => rescueSave(job), 1500); return; }
  rescueBusy = true;
  try {
    if (!job.dirty) { await rescueDrop(job.rid); job.cam.forEach(Camera.dropBackup); }
    else if (job.mb > RESCUE_MB) {
      // zu groß für den Gerätespeicher des Browsers: ehrlich sagen statt still nicht zu sichern (einmal je Dokument)
      if (rescueTooBig !== job.rid) { rescueTooBig = job.rid; toast(I18N.t('Dieses Dokument ist zu groß für den Absturzschutz – bitte zwischendurch speichern (Strg+S).'), 10000); }
    } else {
      rescueLast = Date.now();
      // memo: Scanseiten als JPEG (ohne die teure Zerlegung in Schrift-/Hintergrundebene), unveränderte Seiten aus dem Zwischenspeicher
      const bytes = await buildPdf(job.pages, job.meta, { noOcr: true, onPage: () => {}, memo: true });
      let meta = null; try { meta = JSON.parse(JSON.stringify(job.meta)); } catch {}
      await idb.put(rescueKey(job.rid), bytes);   // erst die Datei, dann der Eintrag – ein Eintrag zeigt nie auf eine fehlende Datei
      const l = (await rescueList()).filter(x => x.rid !== job.rid);
      l.unshift({ rid: job.rid, sid: SID, name: job.name, at: Date.now(), pages: job.pages.length, meta });
      await idb.put('rescue', l.slice(0, RESCUE_MAX));
      for (const x of l.slice(RESCUE_MAX)) await idb.del(rescueKey(x.rid)).catch(() => {});
      job.cam.forEach(Camera.dropBackup);   // Seiten sind jetzt im Absturzschutz, der Kamera-Zwischenstand wird nicht mehr gebraucht
    }
  } catch (e) {
    console.warn('Absturzschutz', e);
    // Bisher nur in der Konsole – der Nutzer verließ sich auf eine Sicherung, die es nicht gab (z. B. Speicher voll)
    if (!rescueSave.warned) { rescueSave.warned = true; logLine('Absturzschutz: ' + (e?.name || '') + ' ' + (e?.message || e)); toast(I18N.t('Absturzschutz konnte nicht sichern (Gerätespeicher voll?) – bitte zwischendurch speichern.'), 10000); }
  }
  rescueBusy = false;
}
// Bei jeder Bildschirm-Auffrischung: hat sich am Dokument etwas geändert? Dann nach kurzer Ruhe sichern.
window.rescueTick = () => {
  const dirty = state.dirty && state.pages.length > 0;
  if (!dirty) { if (rescueWasDirty) { rescueWasDirty = false; rescueSig = ''; clearTimeout(rescueTimer); rescueTimer = null; rescueSave(rescueJob()); } return; }
  let sig = state.pages.map(p => `${p.id}:${p.rotation || 0}:${p.annots ? p.annots.length : 0}`).join(',');   // Drehung: p.rotation (früher fälschlich p.rot)
  try { sig += JSON.stringify(state.meta); } catch {}
  const u = state.undo[state.undo.length - 1];
  if (rescueWasDirty && sig === rescueSig && u === rescueUndo) return;
  rescueWasDirty = true; rescueSig = sig; rescueUndo = u;
  // große Dokumente: längere Ruhe und höchstens einmal je Minute, damit das Bearbeiten nicht stockt (beim Verlassen wird trotzdem gesichert)
  const big = state.pages.length > BIG_PAGES || docMB() > BIG_MB, wait = big ? Math.max(BIG_QUIET, rescueLast + BIG_GAP - Date.now()) : 3000;
  clearTimeout(rescueTimer); rescueTimer = setTimeout(() => { rescueTimer = null; rescueSave(rescueJob()); }, wait);
};
function rescueFlush() { if (rescueTimer) { clearTimeout(rescueTimer); rescueTimer = null; rescueSave(rescueJob()); } }
addEventListener('pagehide', rescueFlush);
document.addEventListener('visibilitychange', () => { if (document.hidden) rescueFlush(); });

async function renderRescue() {
  const box = $('#rescue'); if (!box) return;
  let list = await rescueList();
  const fresh = list.filter(e => Date.now() - e.at < RESCUE_DAYS * 864e5);
  // Sicherungen im alten Format (PDF in der Liste) einmal auf eigene Schlüssel umziehen
  let moved = false;
  for (const e of fresh) if (e.bytes) { try { await idb.put(rescueKey(e.rid), e.bytes); delete e.bytes; moved = true; } catch {} }
  if (fresh.length !== list.length || moved) {
    for (const e of list) if (!fresh.includes(e)) await idb.del(rescueKey(e.rid)).catch(() => {});
    list = fresh; await idb.set('rescue', list);
  }
  let held = new Set();
  try { held = new Set(((await navigator.locks?.query())?.held || []).map(l => l.name)); } catch {}
  const cams = (await Camera.backups()).map(e => ({ cam: e.cid, sid: e.sid, name: I18N.t('Kamera-Scan'), at: e.at, pages: e.items.length }));
  const show = [...cams, ...list].filter(e => e.sid !== SID && !held.has('pdfmy-sess-' + e.sid));
  renderRescue.list = show;
  if (!show.length || state.pages.length) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<div class="dl-head"><b id="rescueT">Nicht gespeicherte Arbeit</b>${show.length > 1 ? '<span><button type="button" class="linkbtn" data-rsall>Alle verwerfen</button></span>' : ''}</div>
    <p class="rs-hint">PDFMy wurde geschlossen, bevor gespeichert wurde. Ihre Änderungen sind hier sicher aufbewahrt – nur auf diesem Gerät.</p>
    <div class="rc-list">${show.map((e, i) => `<div class="rc"><button type="button" class="rc-open" data-rs="${i}" title="${esc(e.name)} wiederherstellen"><svg class="ic" aria-hidden="true"><use href="#i-file-text"/></svg><span class="rc-name">${esc(e.name)} <small>(${esc(I18N.t(e.pages === 1 ? '1 Seite' : `${e.pages} Seiten`))})</small></span><span class="rc-when">${whenStr(e.at)}</span></button><button type="button" class="rs-go" data-rs="${i}">Wiederherstellen</button><button type="button" class="rc-del" data-rsdel="${i}" aria-label="${esc(e.name)} verwerfen" title="Verwerfen">✕</button></div>`).join('')}</div>`;
}
$('#rescue').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const list = renderRescue.list || [];
  if (b.dataset.rsall != null) {
    if (!confirm(`Alle ${list.length} gesicherten Dokumente endgültig verwerfen?`)) return;
    for (const e of list) { if (e.cam) await Camera.dropBackup(e.cam); else await rescueDrop(e.rid); }
    renderRescue(); status('Gesicherte Änderungen verworfen.'); return;
  }
  if (b.dataset.rsdel != null) {
    const e = list[+b.dataset.rsdel]; if (!e || !confirm(`Die gesicherten Änderungen an „${e.name}“ endgültig verwerfen?`)) return;
    if (e.cam) await Camera.dropBackup(e.cam); else await rescueDrop(e.rid);
    renderRescue(); status('Gesicherte Änderungen verworfen.'); return;
  }
  const e = list[+b.dataset.rs]; if (!e) return;
  $('#rescue').hidden = true;
  state.intent = null;
  if (e.cam) {
    const pages = await Camera.restoreBackup(e.cam);
    if (!pages.length) { await Camera.dropBackup(e.cam); renderRescue(); return status('Die gesicherten Aufnahmen konnten nicht gelesen werden.'); }
    addCameraPages(pages);
    status(`Wiederhergestellt: ${pages.length} Seite(n) aus dem Kamera-Scan – bitte jetzt speichern.`);
    return;
  }
  const bytes = await rescueBytes(e);
  if (!bytes) { await rescueDrop(e.rid); renderRescue(); return status('Die gesicherten Änderungen konnten nicht gelesen werden.'); }
  await importFiles([new File([bytes], e.name, { type: 'application/pdf' })]);
  if (e.meta) { Object.assign(state.meta, e.meta); renderForm(); }
  tabs[tabCur].rid = e.rid;   // weitere Änderungen ersetzen diese Sicherung
  state.dirty = true; rescueWasDirty = false; refresh();
  status(`Wiederhergestellt: ${e.name} – bitte jetzt speichern.`);
});
// Vor dem Verlassen warnen, wenn irgendein Reiter ungespeichert ist
addEventListener('beforeunload', e => { if (tabs.some((t, i) => { const s = i === tabCur ? state : t.snap; return s && s.dirty && s.pages.length; })) { e.preventDefault(); e.returnValue = ''; } });
$('#btnAddDoc').onclick = () => { window.pdfmyAdd = true; $('#fileIn').click(); };
$('#mbAdd').onclick = () => { closeMenu(); $('#btnAddDoc').click(); };
$('#mbNewTab').onclick = () => { closeMenu(); $('#btnNewWin').click(); };

/* ---------- Sprung von den Werkzeug-Seiten (pdfmy.de/pdf-zusammenfuegen.html …): #werkzeug=merge hebt das Werkzeug hervor ---------- */
// Schnellstarts der Taskleiste (manifest.webmanifest → shortcuts): ./?start=merge – beim Start als Adresse, bei laufender App über launchQueue (app.js)
function startTarget() {
  const u = new URL(window.pdfmyStartUrl || location.href); window.pdfmyStartUrl = null;
  const s = u.searchParams.get('start'); if (!s || !/^[a-z0-9]+$/.test(s)) return null;
  if (u.href === location.href) { const q = new URLSearchParams(location.search); q.delete('start'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); }
  return s;
}
window.pdfmyStart = () => {
  const s = startTarget(); if (!s) return;
  // geöffnetes Dokument bleibt unangetastet (wie beim Sprung von den Werkzeug-Seiten) – aber mit Rückmeldung statt totem Klick (app-v388)
  if (state.pages.length) { toast(I18N.t('Ein Dokument ist geöffnet. Für die gewählte Aufgabe einen neuen Reiter öffnen oder das Dokument zuerst schließen.'), 7000); return; }
  // Kamera braucht keine Dateiauswahl → sofort starten; alles andere öffnet eine Dateiauswahl, die der Browser nur nach einem Klick erlaubt
  if (s === 'cam' && $('#btnCam')) { $('#btnCam').click(); return; }
  showTool(s);
};
function showTool(name) {
  if (typeof name !== 'string') {
    // #pruefen=<SHA-256>: Prüfcode vom Prüfprotokoll (P4, app-v379) – PDF wählen, PDFMy rechnet lokal nach
    const ck = SigReq.parseCheck(location.hash);
    if (ck) { history.replaceState(null, '', location.pathname + location.search); return pruefOpen(ck); }
    // #unterschreiben: Link aus der Anfrage-E-Mail (P3, app-v379) – „PDF öffnen“ hervorheben, mit Satz für Unterzeichnende
    if (location.hash === '#unterschreiben') {
      history.replaceState(null, '', location.pathname + location.search);
      const t = $('#fileIn')?.closest('label'); if (!t || state.pages.length) return;
      t.scrollIntoView({ block: 'center' }); t.classList.add('tile-hi'); setTimeout(() => t.classList.remove('tile-hi'), 8000); t.focus({ preventScroll: true });
      return status('Sie sollen etwas unterschreiben? Auf „Öffnen“ klicken und die PDF aus der E-Mail wählen – Ihr Unterschriftsfeld ist markiert. Nichts wird hochgeladen.');
    }
    const m = location.hash.match(/^#werkzeug=([a-z0-9]+)$/); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search); name = m[1];
  }
  // open: Knopf „Öffnen“ (Office, beliebige PDF bearbeiten), printer: Menü „Mehr“ aufklappen → „Drucker „PDFMy“ einrichten …“
  // sigreq (Werkzeugseiten „Unterschrift anfordern“, app-v379): zuerst die PDF öffnen, dann Mehr → Büro → Zur Unterschrift senden
  if (name === 'sigreq') {
    const t = $('#fileIn')?.closest('label'); if (!t || state.pages.length) return;
    t.scrollIntoView({ block: 'center' }); t.classList.add('tile-hi'); setTimeout(() => t.classList.remove('tile-hi'), 6000); t.focus({ preventScroll: true });
    // app-v407: sobald die PDF offen ist, öffnet sich „Zur Unterschrift senden“ von selbst – kein Suchen im Menü
    const iv = setInterval(() => { if (!state.pages.length) return; clearInterval(iv); setTimeout(() => { if (!req && !$('#reqDlg').open) $('#btnSigReq').click(); }, 600); }, 500);
    setTimeout(() => clearInterval(iv), 15 * 60000);
    return status('Hier geht\'s los: die PDF mit „Öffnen“ wählen – danach öffnet sich „Zur Unterschrift senden“ von selbst.');
  }
  const special = { open: () => $('#fileIn')?.closest('label'), printer: () => { const d = $('#btnPrinter')?.closest('details'); if (d) d.open = true; return $('#btnPrinter'); } };
  const t = name === 'einv' ? $('#tileEinv') : special[name] ? special[name]() : document.querySelector(`.tile[data-intent="${name}"]`);
  if (!t || state.pages.length) return;
  t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  t.classList.add('tile-hi'); setTimeout(() => t.classList.remove('tile-hi'), 6000);
  t.focus({ preventScroll: true });
  status(`Hier geht's los: auf „${(t.querySelector('b') || t.querySelector('span'))?.textContent || ''}“ klicken.`);
}
/* Prüfcode (P4): Steckt die zuletzt unterschriebene Fassung unverändert in der gewählten Datei? Ganz ohne Upload: Prüfsummen aller
   Fassungen der Datei (jede endet mit %%EOF) werden lokal berechnet (PdfInc.contains); die Datei selbst zählt auch. */
let pruefHash = '';
function pruefOpen(h) {
  pruefHash = h; $('#pruefHash').textContent = h; $('#pruefErg').textContent = ''; $('#pruefErg').className = '';
  $('#pruefDlg').showModal();
}
$('#pruefClose').onclick = () => $('#pruefDlg').close();
$('#pruefIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !pruefHash) return;
  const erg = $('#pruefErg'); erg.className = ''; erg.textContent = I18N.t('Prüfe …');
  try {
    const b = new Uint8Array(await f.arrayBuffer());
    const ganz = await sha256(b) === pruefHash, drin = ganz || (window.PdfInc && (await PdfInc.contains(b, [pruefHash]))[0]);
    erg.className = drin ? 'reqok' : 'reqwarn';
    erg.textContent = I18N.t(drin
      ? '✓ Echt: Die Fassung, die zuletzt unterschrieben wurde, steckt unverändert in dieser Datei. Danach wurde nur ergänzt (Unterschrift, Prüfprotokoll, ggf. Siegel).'
      : '✕ Nicht nachweisbar: Diese Datei enthält die unterschriebene Fassung nicht unverändert – sie wurde verändert, neu gespeichert (z. B. in einem anderen PDF-Programm) oder es ist eine andere Datei.');
  } catch (err) { erg.className = 'reqwarn'; erg.textContent = I18N.t('Die Datei lässt sich nicht lesen.') + ' ' + err.message; }
};
showTool(); addEventListener('hashchange', () => showTool()); window.pdfmyStart();

/* ---------- Zuletzt geöffnet: Verweise auf die letzten Dateien (nur im Browser, keine Inhalte), Klick öffnet erneut ---------- */
const RECENT_MAX = 10, canRecent = !!window.showOpenFilePicker;
window.rememberRecent = async handles => {
  if (!canRecent || !handles?.length) return;
  let list = (await idb.get('recent')) || [];
  for (const h of [...handles].reverse()) {
    const keep = [];
    for (const e of list) { let same = false; try { same = await e.handle.isSameEntry(h); } catch {} if (!same) keep.push(e); }
    list = [{ name: h.name, handle: h, at: Date.now() }, ...keep];
  }
  await idb.set('recent', list.slice(0, RECENT_MAX));
  if (!state.pages.length) renderRecent();
};
const whenStr = t => {
  const d = new Date(t), now = new Date(), hm = I18N.fmtTime(d);
  if (d.toDateString() === now.toDateString()) return I18N.t(`heute, ${hm}`);   // als Ganzes übersetzbar (vorher blieb „heute“ deutsch)
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return I18N.t(`gestern, ${hm}`);
  return I18N.fmtDate(d, { day: '2-digit', month: '2-digit', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
};
const fileIcon = n => /\.pdf$/i.test(n) ? '#i-file-text' : /\.(eml|msg)$/i.test(n) ? '#i-send' : /\.xml$/i.test(n) ? '#i-file-type-2' : '#i-image';
window.renderRecent = renderRecent;
async function renderRecent() {
  renderRescue();
  const box = $('#recent'); if (!box) return;
  const list = canRecent ? (await idb.get('recent')) || [] : [];
  if (!list.length || state.pages.length) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<div class="dl-head"><b id="recentT">Zuletzt geöffnet</b><span><button type="button" class="linkbtn" data-clear>Liste leeren</button></span></div>
    <div class="rc-list">${list.map((e, i) => `<div class="rc"><button type="button" class="rc-open" data-i="${i}" title="${esc(e.name)} öffnen"><svg class="ic" aria-hidden="true"><use href="${fileIcon(e.name)}"/></svg><span class="rc-name">${esc(e.name)}</span><span class="rc-when">${whenStr(e.at)}</span></button><button type="button" class="rc-del" data-del="${i}" aria-label="${esc(e.name)} aus der Liste entfernen" title="Aus der Liste entfernen">✕</button></div>`).join('')}</div>`;
}
async function openRecent(i) {
  const list = (await idb.get('recent')) || [], e = list[i]; if (!e) return;
  try {
    let perm = await e.handle.queryPermission({ mode: 'read' });
    if (perm !== 'granted') perm = await e.handle.requestPermission({ mode: 'read' });
    if (perm !== 'granted') return toast('Ohne Ihre Erlaubnis kann PDFMy die Datei nicht öffnen.', 5000);
    const file = await (window.readLaunched || window.readNow)(e.handle);   // sofort lesen (Outlook-Anhänge sind nur kurz verfügbar)
    window.pdfmyHandles.set(file, e.handle);
    state.intent = null;
    await window.openWithChoice([file]);
    window.rememberRecent([e.handle]);
  } catch (err) {
    console.warn('Zuletzt geöffnet', err);
    list.splice(i, 1); await idb.set('recent', list); renderRecent();
    toast(err?.name === 'NotReadableError' ? window.unreadable(e.name, err) + ' Der Eintrag wurde aus der Liste entfernt.' : `„${e.name}“ ist nicht mehr vorhanden (verschoben oder gelöscht) und wurde aus der Liste entfernt.`, 9000);
  }
}
$('#recent').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.clear != null) { await idb.set('recent', []); renderRecent(); status('Liste „Zuletzt geöffnet“ geleert.'); return; }
  if (b.dataset.del != null) { const l = (await idb.get('recent')) || []; l.splice(+b.dataset.del, 1); await idb.set('recent', l); renderRecent(); return; }
  if (b.dataset.i != null) openRecent(+b.dataset.i);
});
// „Öffnen“ und „Dateien wählen“: in Chrome/Edge über den Dateidialog, der Verweise liefert (sonst wie bisher)
const PICK_TYPES = [{ description: 'PDF, Bilder, E-Mails, E-Rechnungen', accept: { 'application/pdf': ['.pdf'], 'image/*': ['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp', '.heic', '.gif', '.bmp'], 'message/rfc822': ['.eml'], 'application/vnd.ms-outlook': ['.msg'], 'application/xml': ['.xml'] } }];
let pickFallback = false;
for (const id of ['#fileIn', '#dropIn']) $(id).addEventListener('click', async e => {
  if (!canRecent || pickFallback) { pickFallback = false; return; }
  e.preventDefault();
  let hs; try { hs = await showOpenFilePicker({ multiple: true, id: 'mpdf-open', types: PICK_TYPES }); } catch (err) { if (err.name !== 'AbortError') { pickFallback = true; $(id).click(); } else window.pdfmyAdd = false; return; }
  const files = await Promise.all(hs.map(h => h.getFile()));
  files.forEach((f, i) => window.pdfmyHandles.set(f, hs[i]));
  if (id === '#dropIn' || !state.pages.length) state.intent = null;
  if (window.pdfmyAdd) { window.pdfmyAdd = false; importFiles(files); } else window.openWithChoice(files);
  window.rememberRecent(hs);
});
renderRecent();

/* ---------- Statuszeile: zu einer Seite springen (Klick auf „Seite X von Y“ oder Strg+G) ---------- */
function openPageGo() {
  if (!state.pages.length) return;
  const g = $('#pageGo'); g.max = state.pages.length; g.value = state.sel + 1;
  $('#pageInd').hidden = true; g.hidden = false; g.focus(); g.select();
}
function closePageGo(jump) {
  const g = $('#pageGo'); if (g.hidden) return;
  const n = Math.round(+g.value);
  g.hidden = true; $('#pageInd').hidden = false;
  if (jump && n >= 1 && n <= state.pages.length) {
    state.sel = n - 1; if (state.view === 'grid') setView('page'); else refresh(); status(`Seite ${n} von ${state.pages.length}`);
    $('#thumbs').children[state.sel]?.scrollIntoView({ block: 'nearest' });   // Seitenvorschau mitführen
  }
  else if (jump) status(`Bitte eine Seitenzahl von 1 bis ${state.pages.length} eingeben.`);
  $('#pageInd').focus();
}
$('#pageInd').onclick = openPageGo;
$('#pageGo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); closePageGo(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePageGo(false); } });
$('#pageGo').addEventListener('blur', () => closePageGo(false));
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'g' && state.pages.length && !document.querySelector('dialog[open]')) { e.preventDefault(); openPageGo(); } });

/* ---------- Seitenleisten ein-/ausklappen: links Seitenvorschau, rechts Briefdaten (gemerkt, Tasten [ und ]) ---------- */
const panels = LS.get('panels', { l: false, r: false });
const LEFT = '<path d="m15 18-6-6 6-6"/>', RIGHT = '<path d="m9 18 6-6-6-6"/>';
// Aufgaben von der Startseite, bei denen die Briefdaten (Absender, Ablage, Schlüsseldaten, erkannter Text) nur ablenken: rechte Leiste
// zu, „Ablegen & nächster“ aus – wie bei PDF24/iLovePDF nur das, was die Aufgabe braucht (Prüfung 07.11.2026). Mit ] oder dem Pfeil
// lässt sich die Leiste trotzdem öffnen. Nicht dabei: Scannen (Briefe), Formular (Felder stehen rechts), Text, Word, KI, Prüfen.
const LEAN = new Set(['merge', 'mergesmall', 'zipper', 'organize', 'compress', 'img2pdf', 'pdf2img', 'imgout', 'sign', 'stamp', 'protect', 'unlock', 'split', 'repair', 'booklet', 'nup', 'poster', 'a4', 'trim', 'gray', 'invert', 'labels', 'bates']);
let leanRight = false, leanWas = false;   // leanRight: Nutzer hat die Leiste in dieser Aufgabe selbst geöffnet
window.leanTask = () => LEAN.has(state.intent) && state.pages.length > 0;
window.syncLean = () => { const l = window.leanTask(); if (l === leanWas) return; leanWas = l; leanRight = false; applyPanels(); };
const rightHidden = () => !!panels.r || (window.leanTask() && !leanRight);
function applyPanels() {
  document.body.classList.toggle('hide-left', !!panels.l); document.body.classList.toggle('hide-right', rightHidden());
  const set = (b, hidden, what, key, openDir, closeDir) => {
    b.setAttribute('aria-expanded', String(!hidden));
    const t = `${what} ${hidden ? 'einblenden' : 'ausblenden'} ( ${key} )`;
    b.title = t; b.querySelector('.sr-only').textContent = t.replace(/ \(.*\)$/, '');
    b.querySelector('svg').innerHTML = hidden ? openDir : closeDir;
  };
  set($('#tglLeft'), panels.l, 'Seitenvorschau', '[', RIGHT, LEFT);
  set($('#tglRight'), rightHidden(), 'Briefdaten', ']', LEFT, RIGHT);
  dispatchEvent(new Event('resize'));   // Seite an die neue Breite anpassen
}
const togglePanel = side => {
  if (side === 'r' && window.leanTask()) {   // in einer Aufgabe nur für diese Aufgabe umschalten; Öffnen hebt ein gemerktes „zu“ auf
    leanRight = rightHidden(); if (leanRight && panels.r) { panels.r = false; LS.set('panels', panels); }
    return applyPanels();
  }
  panels[side] = !panels[side]; LS.set('panels', panels); applyPanels();
};
$('#tglLeft').onclick = () => togglePanel('l');
$('#tglRight').onclick = () => togglePanel('r');
addEventListener('keydown', e => {
  if (!window.oneKey(e) || !state.pages.length || document.querySelector('dialog[open]') || e.target.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  if (e.key === '[') { e.preventDefault(); togglePanel('l'); } else if (e.key === ']') { e.preventDefault(); togglePanel('r'); }
});
applyPanels();

/* ---------- Bilder aus der PDF speichern: eingebettete Fotos, Logos, Grafiken in Originalauflösung (lokal, pdf.js) ---------- */
const objGet = (pg, id) => new Promise((res, rej) => {
  const store = id.startsWith('g_') ? pg.commonObjs : pg.objs;
  const t = setTimeout(() => rej(new Error('Zeitüberschreitung')), 8000);
  store.get(id, o => { clearTimeout(t); res(o); });
});
function imgToCanvas(o) {
  const w = o?.width, h = o?.height; if (!w || !h) return null;
  const c = Imaging.canvas(w, h), x = c.getContext('2d');
  if (o.bitmap) { x.drawImage(o.bitmap, 0, 0); return c; }
  if (!o.data) return null;
  const id = x.createImageData(w, h), d = id.data, src = o.data;
  if (o.kind === 3) d.set(src.subarray(0, d.length));
  else if (o.kind === 2) for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { d[i] = src[j]; d[i + 1] = src[j + 1]; d[i + 2] = src[j + 2]; d[i + 3] = 255; }
  else if (o.kind === 1) { const row = (w + 7) >> 3; for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const v = (src[y * row + (xx >> 3)] >> (7 - (xx & 7))) & 1 ? 255 : 0, i = (y * w + xx) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } }
  else return null;
  x.putImageData(id, 0, 0); return c;
}
const hasAlpha = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) return true; return false; };
const canvasToPng = c => canvasBlob(c, 'image/png');
async function collectImages(pages, onPage) {
  const OPS = pdfjsLib.OPS, seen = new Set(), out = [];
  for (const [n, p] of pages.entries()) {
    onPage?.(n);
    if (p.kind !== 'pdf') continue;
    const pg = await state.docs[p.docIdx].js.getPage(p.pageIdx + 1), ops = await pg.getOperatorList();
    let k = 0;
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i], args = ops.argsArray[i];
      let o = null, key = null;
      try {
        if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) { key = p.docIdx + ':' + args[0]; if (seen.has(key)) continue; o = await objGet(pg, args[0]); }
        else if (fn === OPS.paintInlineImageXObject) o = args[0];
        else continue;
      } catch { continue; }
      if (!o || o.width < 32 || o.height < 32) continue;   // Linien, Punkte, Mini-Symbole auslassen
      const c = imgToCanvas(o); if (!c) continue;
      if (key) seen.add(key);
      const alpha = hasAlpha(c), photo = !alpha && c.width * c.height > 600000;
      out.push({ page: n + 1, nr: ++k, w: c.width, h: c.height, data: photo ? await canvasToJpeg(c, 0.92) : await canvasToPng(c), ext: photo ? 'jpg' : 'png' });
    }
  }
  return out;
}
window.extractImages = async () => {
  closeMenu?.();
  const pages = state.pages; if (!pages.length) return;
  if (!pages.some(p => p.kind === 'pdf')) return toast('Hier gibt es keine eingebetteten Bilder: Fotos und Scans sind schon Bilder. Zum Speichern als JPG „Speichern unter → Bilder“ wählen.', 7000);
  status('Suche Bilder in der PDF …', 0);
  let imgs;
  try { imgs = await collectImages(pages, n => status(`Suche Bilder: Seite ${n + 1} von ${pages.length} …`, n / pages.length)); }
  catch (e) { console.error(e); return status(`Bilder konnten nicht gelesen werden: ${e.message}`); }
  if (!imgs.length) { status('Keine Bilder gefunden.'); return toast('In dieser PDF sind keine Fotos oder Grafiken eingebettet (nur Text und Linien).', 6000); }
  const base = baseName(), files = imgs.map(m => ({ name: `${base}_S${String(m.page).padStart(3, '0')}_Bild${m.nr}.${m.ext}`, data: m.data }));
  const single = files.length === 1;
  const where = await deliver(single ? files[0].data : Tools.zip(files), single ? files[0].name : base + '_Bilder_aus_PDF.zip', single ? (imgs[0].ext === 'png' ? 'image/png' : 'image/jpeg') : 'application/zip');
  if (where) status(`${single ? `${files.length} Bild` : `${files.length} Bilder`} in Originalauflösung gespeichert: ${where}`);
  else status(`${single ? `${files.length} Bild` : `${files.length} Bilder`} gefunden – Speichern abgebrochen.`);
};
$('#btnImgOut').onclick = () => window.extractImages();
// Strg+B: Lesezeichen für die aktuelle Seite (wie Acrobat)
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && state.pages.length && !document.querySelector('dialog[open]')) { e.preventDefault(); addMark(); } });

/* ---------- Inhalt: Lesezeichen (Gliederung) der geöffneten PDFs anzeigen und hinspringen ---------- */
window.readOutline = async docIdx => {
  const d = state.docs[docIdx]; if (!d?.js) return;
  try {
    const ol = await d.js.getOutline(); if (!ol?.length) return;
    const out = [];
    const walk = async (items, level) => {
      for (const it of items) {
        if (out.length >= 500) return;
        let pageIdx = null;
        try {
          const dest = typeof it.dest === 'string' ? await d.js.getDestination(it.dest) : it.dest;
          if (Array.isArray(dest) && dest[0]) pageIdx = typeof dest[0] === 'number' ? dest[0] : await d.js.getPageIndex(dest[0]);
        } catch {}
        const title = String(it.title || '').replace(/\s+/g, ' ').trim();
        if (title) out.push({ title, pageIdx, level: Math.min(level, 2) });
        if (it.items?.length) await walk(it.items, level + 1);
      }
    };
    await walk(ol, 0);
    if (out.some(e => e.pageIdx != null)) { d.outline = out; refresh(); }
  } catch (e) { console.warn('Inhalt', e); }
};
// Seitenposition im aktuellen Dokument (nach Sortieren/Löschen) zum Lesezeichen finden
const tocTarget = e => state.pages.findIndex(p => p.kind === 'pdf' && p.docIdx === e.docIdx && p.pageIdx === e.pageIdx);
/* Lesezeichen bearbeiten (wie Acrobat): beim ersten Bearbeiten wird die Gliederung, die beim Speichern entstünde,
   als eigene Liste übernommen (state.marks: Titel, Seite über die Seiten-ID, Ebene). Sortieren/Löschen von Seiten wirkt automatisch. */
const pageIdxOf = pid => state.pages.findIndex(p => p.id === pid);
function marksTake() {
  if (state.marks) return state.marks;
  const flat = [], walk = (list, level) => list.forEach(n => { const p = state.pages[n.pageIndex]; if (p) flat.push({ id: Math.random().toString(36).slice(2), title: n.title, pid: p.id, level: Math.min(level, 2) }); walk(n.children || [], level + 1); });
  walk(outlineFor(state.pages), 0);
  return state.marks = flat;
}
function marksSort() { state.marks = state.marks.map((m, k) => ({ m, k, i: pageIdxOf(m.pid) })).sort((a, b) => (a.i - b.i) || (a.k - b.k)).map(x => x.m); }
function marksChanged(msg) { state.dirty = true; renderToc(); refresh(); if (msg) status(msg); }
let tocEditId = null;
function pageTitle(p) {   // Vorschlag: erste sinnvolle Textzeile der Seite
  const line = (pageText(p) || '').split(/\n+/).map(s => s.replace(/\s+/g, ' ').trim()).find(s => s.length >= 4 && /[a-zäöü]{3}/i.test(s));
  return (line || '').slice(0, 80);
}
function addMark() {
  if (!state.pages.length) return;
  const i = Math.max(0, state.sel), p = state.pages[i];
  marksTake();
  const m = { id: Math.random().toString(36).slice(2), title: pageTitle(p) || `Seite ${i + 1}`, pid: p.id, level: 0 };
  state.marks.push(m); marksSort(); tocEditId = m.id;
  if (!$('#tocDlg').open) { $('#tocQ').value = ''; $('#tocDlg').showModal(); }
  marksChanged(`Lesezeichen für Seite ${i + 1} angelegt – Namen eintippen, Enter übernimmt.`);
}
function renderTocEdit() {
  const q = $('#tocQ').value.trim().toLowerCase(), rows = [];
  for (const m of state.marks) {
    const i = pageIdxOf(m.pid); if (i < 0) continue;
    if (q && !m.title.toLowerCase().includes(q)) continue;
    const lv = q ? 0 : m.level;
    if (m.id === tocEditId) { rows.push(`<li class="l${lv}"><input class="tocedit" data-edit="${m.id}" value="${esc(m.title)}" aria-label="Name des Lesezeichens auf Seite ${i + 1}" maxlength="120"></li>`); continue; }
    rows.push(`<li class="l${lv}"><button type="button" class="tocgo" data-i="${i}"><span>${esc(m.title)}</span><span class="pg">S. ${i + 1}</span></button>`
      + `<button type="button" class="tocact" data-lvl="${m.id}" title="${m.level ? 'Eine Ebene höher' : 'Als Unterpunkt einrücken'}" aria-label="${esc(m.title)}: ${m.level ? 'eine Ebene höher' : 'einrücken'}">${m.level ? '⇤' : '⇥'}</button>`
      + `<button type="button" class="tocact" data-ren="${m.id}" title="Umbenennen" aria-label="${esc(m.title)} umbenennen">✎</button>`
      + `<button type="button" class="tocact" data-del="${m.id}" title="Lesezeichen löschen" aria-label="${esc(m.title)} löschen">✕</button></li>`);
  }
  $('#tocList').innerHTML = rows.join('') || `<li class="empty">${q ? 'Kein Kapitel gefunden.' : 'Noch keine Lesezeichen. „Lesezeichen für Seite …“ legt eines für die aktuelle Seite an.'}</li>`;
  const inp = $('#tocList .tocedit'); if (inp) { inp.focus(); inp.select(); }
}
function renderToc() {
  $('#tocAddL').textContent = `Lesezeichen für Seite ${Math.max(0, state.sel) + 1}`;
  // Bearbeitete Liste – oder die Gliederung, die beim Speichern entsteht, sobald sie aus mehreren Teilen besteht
  if (state.marks) return renderTocEdit();
  const q = $('#tocQ').value.trim().toLowerCase(), multi = new Set(state.pages.filter(p => p.kind === 'pdf').map(p => p.docIdx)).size > 1;
  const rows = [];
  state.docs.forEach((d, docIdx) => {
    if (!d?.outline?.length || !state.pages.some(p => p.docIdx === docIdx)) return;
    if (multi) rows.push(`<li class="l0"><button type="button" disabled><b>${esc(d.name)}</b></button></li>`);
    for (const e of d.outline) {
      if (q && !e.title.toLowerCase().includes(q)) continue;
      const i = tocTarget({ ...e, docIdx });
      rows.push(`<li class="l${q ? 0 : e.level}"><button type="button" data-i="${i}"${i < 0 ? ' disabled title="Diese Seite ist nicht mehr im Dokument"' : ''}><span>${esc(e.title)}</span><span class="pg">${i < 0 ? '–' : 'S. ' + (i + 1)}</span></button></li>`);
    }
  });
  if (!rows.length && !q) { marksTake(); return renderTocEdit(); }   // keine Lesezeichen in der Datei: gleich bearbeitbar zeigen
  $('#tocList').innerHTML = rows.join('').replace(/<li class="(l\d)"><button type="button"/g, '<li class="$1"><button type="button" class="tocgo"') || '<li class="empty">Kein Kapitel gefunden.</li>';
  if (rows.length) $('#tocList').insertAdjacentHTML('beforeend', '<li class="empty"><button type="button" class="linkbtn" id="tocEditAll" style="width:auto;padding:0">Lesezeichen bearbeiten</button></li>');
}
window.openToc = () => { $('#tocQ').value = ''; tocEditId = null; renderToc(); $('#tocDlg').showModal(); $('#tocQ').focus(); };
$('#btnToc').onclick = window.openToc;
$('#tocQ').oninput = renderToc;
$('#tocQ').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#tocList button[data-i]:not([disabled])')?.click(); } };
$('#tocClose').onclick = () => $('#tocDlg').close();
$('#tocAdd').onclick = addMark;
const tocSave = (inp, keep) => {
  const m = state.marks?.find(x => x.id === inp.dataset.edit); tocEditId = null; if (!m) return renderToc();
  const t = inp.value.replace(/\s+/g, ' ').trim();
  if (keep && t && t !== m.title) { m.title = t.slice(0, 120); marksChanged('Lesezeichen umbenannt.'); } else renderToc();
  $('#tocList [data-ren="' + m.id + '"]')?.focus();
};
$('#tocList').addEventListener('keydown', e => {
  const inp = e.target.closest('.tocedit'); if (!inp) return;
  if (e.key === 'Enter') { e.preventDefault(); tocSave(inp, true); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tocSave(inp, false); }
});
$('#tocList').addEventListener('focusout', e => { const inp = e.target.closest?.('.tocedit'); if (inp && tocEditId) setTimeout(() => { if (tocEditId === inp.dataset.edit) tocSave(inp, true); }, 0); });
$('#tocList').addEventListener('click', e => {
  if (e.target.closest('#tocEditAll')) { marksTake(); return renderToc(); }
  const act = e.target.closest('button[data-ren],button[data-del],button[data-lvl]');
  if (act) {
    const id = act.dataset.ren || act.dataset.del || act.dataset.lvl, m = state.marks.find(x => x.id === id); if (!m) return;
    if (act.dataset.ren) { tocEditId = id; return renderToc(); }
    if (act.dataset.del) { state.marks = state.marks.filter(x => x !== m); marksChanged(`Lesezeichen „${m.title}“ gelöscht.`); $('#tocList .tocact')?.focus(); return; }
    m.level = m.level ? m.level - 1 : 1; marksChanged(m.level ? 'Als Unterpunkt eingerückt.' : 'Eine Ebene höher gesetzt.'); $(`#tocList [data-lvl="${id}"]`)?.focus(); return;
  }
  const b = e.target.closest('button[data-i]'); if (!b || b.disabled) return;
  state.sel = +b.dataset.i; $('#tocDlg').close(); setView('page');
  status(`Seite ${state.sel + 1}: ${b.firstElementChild.textContent}`);
});
$('#presPrev').onclick = e => { e.stopPropagation(); presGo(-1); };
$('#presNext').onclick = e => { e.stopPropagation(); presGo(1); };
$('#presExit').onclick = e => { e.stopPropagation(); endPresent(); };
$('#present').addEventListener('click', e => { if (e.target.closest('#presBar')) return; presGo(e.clientX < innerWidth * 0.25 ? -1 : 1); });
let presTimer = 0;
$('#present').addEventListener('mousemove', () => { $('#present').classList.add('ptr'); clearTimeout(presTimer); presTimer = setTimeout(() => $('#present').classList.remove('ptr'), 2000); });
let sx = null;
$('#present').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
$('#present').addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) presGo(dx < 0 ? 1 : -1); }, { passive: true });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && pres) endPresent(); });
addEventListener('resize', () => { if (pres) { pres.cache.clear(); presRender(); } });
let goTo = '';
addEventListener('keydown', e => {
  if (!pres) {
    if (e.key === 'F5' && state.pages.length && !document.querySelector('dialog[open]')) { e.preventDefault(); startPresent(); }
    return;
  }
  const k = e.key;
  e.preventDefault(); e.stopImmediatePropagation();
  if (/^[0-9]$/.test(k)) { goTo += k; return; }
  if (k === 'Enter' && goTo) { const n = +goTo; goTo = ''; presGo(n - 1 - pres.i); return; }
  goTo = '';
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N'].includes(k)) presGo(1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P'].includes(k)) presGo(-1);
  else if (k === 'Home') presGo(-1e6);
  else if (k === 'End') presGo(1e6);
  else if (k === 'b' || k === 'B' || k === '.') $('#presBlack').hidden = !$('#presBlack').hidden;
  else if (k === 'Escape' || k === 'F5') endPresent();
}, true);

/* ---------- Dateianhänge (wie „Anhänge“ in Acrobat): eingebettete Dateien anzeigen, speichern, entfernen, hinzufügen ---------- */
function attRender() {
  const list = state.files || [];
  $('#attNone').hidden = list.length > 0;
  $('#attList').hidden = !list.length;
  $('#attList').innerHTML = list.map((f, i) => `<li><span class="tocgo attname" id="attN${i}">${esc(f.name)} <small class="hint">${Tools.formatBytes(f.data.length)}</small></span>` +
    `<button type="button" class="linkbtn" data-att-save="${i}" aria-describedby="attN${i}">Speichern</button><button type="button" class="linkbtn" data-att-del="${i}" aria-describedby="attN${i}">Entfernen</button></li>`).join('');
  const n = list.length; $('#btnAttach .attn').textContent = n ? ` (${n})` : '';
}
window.attRefresh = () => { if ($('#attDlg').open) attRender(); else { const n = state.files?.length || 0; $('#btnAttach .attn').textContent = n ? ` (${n})` : ''; } };
$('#btnAttach').onclick = () => { if (!state.pages.length) return; closeMenu?.(); attRender(); $('#attDlg').showModal(); };
$('#attClose').onclick = () => $('#attDlg').close();
$('#attAdd').onclick = () => $('#attIn').click();
$('#attIn').onchange = async e => {
  for (const f of e.target.files) state.files.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()), desc: '', date: new Date(f.lastModified || Date.now()) });
  e.target.value = ''; state.filesDirty = true; state.dirty = true; attRender();
  status('Datei angehängt – sie wird beim Speichern in die PDF eingebettet.');
};
$('#attList').addEventListener('click', e => {
  const s = e.target.closest('[data-att-save]'), d = e.target.closest('[data-att-del]');
  if (s) { const f = state.files[+s.dataset.attSave]; download(f.data, f.name, mimeOf(f.name)); }
  if (d) { state.files.splice(+d.dataset.attDel, 1); state.filesDirty = true; state.dirty = true; attRender(); $('#attAdd').focus(); status('Anhang entfernt – wird beim nächsten Speichern nicht mehr eingebettet.'); }
});

/* ---------- Schnittstelle mysupermail.app (Protokoll „mysupermail-pdfmy“ Version 1) ----------
   mysupermail.app öffnet https://pdfmy.de/?quelle=mysupermail und reicht eine Datei von Fenster zu Fenster herein:
   1. PDFMy meldet sich: { type: 'pdfmy:bereit', version: 1 }
   2. mysupermail schickt: { type: 'mysupermail:datei', version: 1, name, contentType, bytes (ArrayBuffer) }
   3. „Zurück an mysupermail.app“ schickt: { type: 'pdfmy:ergebnis', version: 1, name, contentType, bytes }
      Abbrechen: { type: 'pdfmy:abbruch', version: 1 } · abgelehnte Datei: { type: 'pdfmy:fehler', version: 1, grund }
   Kein Server, kein Upload. Nur Nachrichten des öffnenden Fensters von diesen Herkünften werden angenommen;
   damit das Fenster überhaupt verbunden bleibt, sendet der Server für ?quelle=mysupermail kein COOP same-origin. */
(() => {
  const MSM_ORIGINS = ['https://app.mysupermail.app', 'https://tauri.localhost'];
  if (new URLSearchParams(location.search).get('quelle') !== 'mysupermail' || !window.opener) return;
  let from = null;      // Herkunft, von der die Datei kam – nur dorthin geht das Ergebnis
  let got = false;
  let origName = 'Dokument.pdf';   // Name der hereingereichten Datei – das Ergebnis heißt wieder so (als .pdf)
  const send = (msg) => { try { window.opener?.postMessage({ version: 1, ...msg }, from); } catch {} };

  const bar = document.createElement('div');
  bar.className = 'msm-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'mysupermail.app');
  bar.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:none;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:#1f2333;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px system-ui,sans-serif;max-width:calc(100vw - 32px);flex-wrap:wrap';
  bar.innerHTML = '<span class="msm-text"></span>' +
    '<button type="button" class="msm-back" style="border:0;border-radius:8px;padding:7px 14px;background:#f08c00;color:#fff;font-weight:600;cursor:pointer">Fertig – zurück an mysupermail.app</button>' +
    '<button type="button" class="msm-cancel" style="border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:6px 12px;background:transparent;color:#fff;cursor:pointer">Abbrechen</button>';
  document.body.appendChild(bar);
  const back = bar.querySelector('.msm-back');

  bar.querySelector('.msm-cancel').onclick = () => { send({ type: 'pdfmy:abbruch' }); bar.style.display = 'none'; window.close(); };
  back.onclick = async () => {
    if (!state.pages.length) return toast('Es ist kein Dokument geöffnet.');
    back.disabled = true; back.textContent = 'PDF wird erstellt …';
    try {
      if (typeof ocrRunning !== 'undefined' && ocrRunning) await runOcrAll();
      const bytes = await buildPdf(docPages(), state.meta, { noOcr: true, onPage: () => {} });
      const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      window.opener.postMessage({ type: 'pdfmy:ergebnis', version: 1, name: origName.replace(/\.[^.]+$/, '') + '.pdf', contentType: 'application/pdf', bytes: buf }, from, [buf]);
      state.dirty = false;
      bar.querySelector('.msm-text').textContent = 'An mysupermail.app übergeben ✓';
      back.hidden = true; bar.querySelector('.msm-cancel').hidden = true;
      setTimeout(() => window.close(), 1200);
    } catch (e) {
      console.error(e);
      back.disabled = false; back.textContent = 'Fertig – zurück an mysupermail.app';
      toast(`Übergabe nicht möglich: ${e.message}`);
    }
  };

  addEventListener('message', async (e) => {
    if (e.source !== window.opener || !MSM_ORIGINS.includes(e.origin)) return;
    const d = e.data;
    if (!d || d.version !== 1 || d.type !== 'mysupermail:datei' || got) return;
    from = e.origin;
    if (!(d.bytes instanceof ArrayBuffer) || !d.bytes.byteLength) return send({ type: 'pdfmy:fehler', grund: 'leer' });
    got = true;
    const name = String(d.name || 'Dokument.pdf').replace(/[\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180);
    origName = name;
    const type = typeof d.contentType === 'string' && d.contentType ? d.contentType : mimeOf(name);
    try {
      if (state.pages.length) resetDoc();
      await importFiles([new File([d.bytes], name, { type })]);
      state.dirty = false;
      bar.querySelector('.msm-text').textContent = `„${name}“ aus mysupermail.app`;
      bar.style.display = 'flex';
    } catch (err) {
      console.error(err);
      send({ type: 'pdfmy:fehler', grund: String(err?.message || err) });
    }
  });
  // Bereit melden – an jede erlaubte Herkunft (der Browser stellt nur bei passender Herkunft zu).
  // Mehrfach, falls mysupermail.app den Empfänger erst kurz nach dem Öffnen einrichtet.
  let tries = 0;
  const hello = () => {
    if (got || tries++ > 10 || !window.opener) return;
    for (const o of MSM_ORIGINS) { try { window.opener.postMessage({ type: 'pdfmy:bereit', version: 1 }, o); } catch {} }
    setTimeout(hello, 500);
  };
  hello();
})();

/* ---------- Schnittstelle Nextcloud und ONLYOFFICE Docs (Protokoll „host-pdfmy“ Version 1, app-v256) ----------
   Die PDFMy-App für Nextcloud (tools/pdfmy-nextcloud) bzw. das ONLYOFFICE-Plugin (tools/pdfmy-onlyoffice) öffnet
   https://pdfmy.de/?quelle=nextcloud bzw. ?quelle=onlyoffice und reicht die Datei herein:
   1. PDFMy meldet sich: { type: 'pdfmy:bereit', version: 1 } (an das öffnende Fenster, jede Herkunft – verrät nichts)
   2. Der Gastgeber schickt: { type: 'host:datei', version: 1, name, bytes, speichern }
   3. „In Nextcloud speichern“: { type: 'pdfmy:ergebnis', version: 1, name, contentType, bytes } – nur an die Herkunft der Datei
   4. Der Gastgeber bestätigt: { type: 'host:gespeichert', version: 1, name } oder { type: 'host:fehler', version: 1, grund }
   Beide laufen auf beliebigen Servern der Kunden, darum fragt PDFMy vor dem Öffnen, ob die Datei von dieser Adresse kommen soll. */
(() => {
  const HOST = { nextcloud: 'Nextcloud', onlyoffice: 'ONLYOFFICE' }[new URLSearchParams(location.search).get('quelle')];
  if (!HOST || !window.opener) return;
  let from = null, got = false, origName = 'Dokument.pdf';
  const bar = document.createElement('div');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', HOST);
  bar.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:none;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:#1f2333;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px system-ui,sans-serif;max-width:calc(100vw - 32px);flex-wrap:wrap';
  bar.innerHTML = '<span class="nc-text" role="status"></span><button type="button" class="nc-save" style="border:0;border-radius:8px;padding:7px 14px;background:#0082c9;color:#fff;font-weight:600;cursor:pointer"></button>';
  document.body.appendChild(bar);
  const text = bar.querySelector('.nc-text'), save = bar.querySelector('.nc-save');
  save.textContent = I18N.t(`In ${HOST} speichern`);
  const say = s => { text.textContent = I18N.t(s); };   // Wörterbuch mit Platzhaltern: deutscher Text mit eingesetzten Werten
  save.onclick = async () => {
    if (!state.pages.length) return toast('Es ist kein Dokument geöffnet.');
    save.disabled = true; say('PDF wird erstellt …');
    try {
      if (typeof ocrRunning !== 'undefined' && ocrRunning) await runOcrAll();
      const bytes = await buildPdf(docPages(), state.meta, { noOcr: true, onPage: () => {} });
      const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      window.opener.postMessage({ type: 'pdfmy:ergebnis', version: 1, name: origName.replace(/\.[^.]+$/, '') + '.pdf', contentType: 'application/pdf', bytes: buf }, from, [buf]);
      say(`Wird in ${HOST} gespeichert …`);
    } catch (e) { console.error(e); save.disabled = false; toast(`Speichern nicht möglich: ${e.message}`); }
  };
  addEventListener('message', async e => {
    if (e.source !== window.opener || (from && e.origin !== from)) return;
    const d = e.data;
    if (!d || d.version !== 1) return;
    if (d.type === 'host:gespeichert') { state.dirty = false; save.disabled = false; return say(`In ${HOST} gespeichert: ${String(d.name || '')}`); }
    if (d.type === 'host:fehler') { save.disabled = false; return say(`${HOST} meldet einen Fehler: ${String(d.grund || '')}`); }
    if (d.type !== 'host:datei' || got) return;
    if (!(d.bytes instanceof ArrayBuffer) || !d.bytes.byteLength) return;
    const name = String(d.name || 'Dokument.pdf').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180);
    // Fremde Server: nur nach Rückfrage öffnen (wie ein Download)
    if (!confirm(I18N.t(`„${name}“ aus ${HOST} (${new URL(e.origin).host}) in PDFMy öffnen?`))) return;
    got = true; from = e.origin; origName = name;
    try {
      if (state.pages.length) resetDoc();
      await importFiles([new File([d.bytes], name, { type: mimeOf(name) })]);
      state.dirty = false;
      say(`„${name}“ aus ${HOST}`);
      save.hidden = !d.speichern;
      bar.style.display = 'flex';
    } catch (err) { console.error(err); toast(`Öffnen nicht möglich: ${err.message}`); }
  });
  let tries = 0;
  const hello = () => { if (got || tries++ > 20 || !window.opener) return; try { window.opener.postMessage({ type: 'pdfmy:bereit', version: 1 }, '*'); } catch {} setTimeout(hello, 500); };
  hello();
})();

/* ---------- „Meine Angaben“: Formulare mit eigenen Daten ausfüllen (js/formprofile.js) ----------
   Die Angaben liegen nur in diesem Browser (localStorage) – kein Konto, keine Übertragung. */
const FP_AUTO = { anrede: 'honorific-prefix', vorname: 'given-name', nachname: 'family-name', geburtsdatum: 'bday', strasse: 'address-line1', plz: 'postal-code', ort: 'address-level2', land: 'country-name', telefon: 'tel', email: 'email', firma: 'organization' };
const fpDocs = () => state.docs.filter(d => d?.fields?.length && state.pages.some(p => p.kind === 'pdf' && state.docs[p.docIdx] === d));
function fpOpen(note) {
  closeMenu?.();
  const prof = LS.get('profile', {}) || {};
  $('#fpGrid').innerHTML = FormProfile.KEYS.map(([k, label]) =>
    `<label for="fp-${k}">${esc(I18N.t(label))}<input id="fp-${k}" data-k="${k}" autocomplete="${FP_AUTO[k] || 'off'}" value="${esc(prof[k] || '')}"${k === 'iban' ? ' spellcheck="false"' : ''}></label>`).join('');
  $('#fpLearn').hidden = !fpDocs().length;
  $('#fpDlg').returnValue = '';
  $('#fpDlg').showModal();
  if (note) status(note);
}
$('#fpDlg').addEventListener('close', () => {
  if ($('#fpDlg').returnValue !== 'save') return;
  const prof = {};
  for (const el of $('#fpGrid').querySelectorAll('input')) { const v = el.value.trim(); if (v) prof[el.dataset.k] = v; }
  Object.keys(prof).length ? LS.set('profile', prof) : LS.del('profile');
  status(Object.keys(prof).length ? 'Meine Angaben gespeichert – nur in diesem Browser.' : 'Meine Angaben gelöscht.');
  if (fpPending) { fpPending = false; if (Object.keys(prof).length) fpFill(); }
});
$('#fpClear').onclick = () => { for (const el of $('#fpGrid').querySelectorAll('input')) el.value = ''; };
$('#fpLearn').onclick = () => {
  let n = 0;
  for (const d of fpDocs()) for (const [k, v] of Object.entries(FormProfile.learn(d.fields, d.values))) { const el = $('#fp-' + k); if (el && el.value !== v) { el.value = v; n++; } }
  status(n ? `${n} Angabe(n) aus dem Formular übernommen – bitte prüfen und speichern.` : 'Im Formular sind keine passenden Angaben ausgefüllt.');
};
let fpPending = false;
function fpFill() {
  const prof = LS.get('profile', null);
  if (!prof || !Object.keys(prof).length) { fpPending = true; return fpOpen('Einmal Ihre Angaben eintragen – danach füllt PDFMy Formulare mit einem Klick aus.'); }
  let n = 0;
  for (const d of fpDocs()) {
    const cur = d.fields.map(f => ({ ...f, value: d.values[f.name] ?? f.value }));
    const r = FormProfile.fill(cur, prof);
    if (!r.n) continue;
    Object.assign(d.values, r.values); n += r.n; state.dirty = true;
    applyForm(d);
  }
  renderForm();
  status(n ? `${n} Feld(er) mit Ihren Angaben ausgefüllt – bitte prüfen.` : 'Keine passenden leeren Felder gefunden. Felder wie Name, Anschrift oder IBAN erkennt PDFMy an ihrer Beschriftung.');
}
$('#fpFill').onclick = fpFill;
$('#fpEdit').onclick = () => fpOpen();
$('#btnProfile').onclick = () => fpOpen();

/* ---------- Formulardaten: speichern/laden (XFDF, FDF, CSV, Excel) und Serienausfüllung aus einer Tabelle (js/formdaten.js) ---------- */
// Formular der aktuellen Seite, sonst das erste geöffnete Formular
const fdDoc = () => { const p = cur(), d = p?.kind === 'pdf' ? state.docs[p.docIdx] : null; return d?.fields?.length ? d : fpDocs()[0] || null; };
const fdBase = d => d.name.replace(/\.[^.]+$/, '');
const fdCurrent = d => Object.fromEntries(d.fields.map(f => [f.name, d.values[f.name] ?? f.value]));
let fdTable = null;
// Meldung aus ganzen Sätzen, je Satz ein eigenes Element – so wird jeder Satz für sich übersetzt
const fdMsg = (el, parts) => el.replaceChildren(...parts.filter(Boolean).flatMap((t, i) => { const s = document.createElement('span'); s.textContent = t; return i ? [' ', s] : [s]; }));
async function fdReadTable(file) {
  await window.lateReady();   // Office.xlsx im späten Bündel
  const buf = new Uint8Array(await file.arrayBuffer());
  // Tabellen auch aus LibreOffice (.ods) und älterem Excel (.xls) – Lücke B41; erste Tabelle der Mappe
  const sheet = /\.(xlsx|xlsm)$/i.test(file.name) ? await Office.xlsx(buf) : /\.ods$/i.test(file.name) ? await Office.ods(buf) : /\.xls$/i.test(file.name) ? Office.xls(buf) : null;
  if (sheet) { const t = sheet.blocks.find(b => b.type === 'table'); return t ? t.rows : []; }
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); }   // ältere Excel-CSV
  return TextPdf.parseCsv(t);
}
const fdIsTable = n => /\.(csv|txt|xlsx|xlsm|ods|xls)$/i.test(n);
function fdOpen() {
  const d = fdDoc(); if (!d) return;
  fdTable = null; $('#fdSer').hidden = true; $('#fdLoadMsg').textContent = ''; $('#fdSerProg').hidden = true;
  $('#fdDlg').showModal();
}
$('#fdBtn').onclick = fdOpen;
$('#fdXfdf').onclick = () => { const d = fdDoc(); if (!d) return; download(new TextEncoder().encode(FormDaten.toXfdf(fdCurrent(d), d.name)), fdBase(d) + '.xfdf', 'application/vnd.adobe.xfdf'); status(`Formulardaten als „${fdBase(d)}.xfdf“ gespeichert – lassen sich in PDFMy oder Acrobat wieder laden.`); };
$('#fdCsv').onclick = () => { const d = fdDoc(); if (!d) return; download(new TextEncoder().encode(FormDaten.toCsv(d.fields, d.values)), fdBase(d) + '.csv', 'text/csv'); status(`Formulardaten als „${fdBase(d)}.csv“ gespeichert – in Excel öffnen, weitere Zeilen ergänzen und für die Serienausfüllung verwenden.`); };
$('#fdLoad').onclick = () => { $('#fdIn').dataset.mode = 'load'; $('#fdIn').click(); };
// Rücklauf zusammenführen: viele ausgefüllte PDFs → eine CSV für Excel (FormDaten.readValues/collectCsv); nichts verlässt das Gerät
$('#fdCollect').onclick = () => $('#fdCollectIn').click();
$('#fdCollectIn').onchange = async e => {
  const files = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })); e.target.value = ''; if (!files.length) return;
  const recs = [], empty = [], bad = [];
  for (const [i, f] of files.entries()) {
    status(`Formulare zusammenführen: ${i + 1} von ${files.length} …`, (i + 1) / files.length);
    try { const v = await FormDaten.readValues(PDFLib, new Uint8Array(await f.arrayBuffer())); if (v.length) recs.push({ file: f.name, fields: v }); else empty.push(f.name); }
    catch (err) { console.warn('Formular lesen', f.name, err); bad.push(f.name); }
  }
  if (!recs.length) { fdMsg($('#fdCollectMsg'), ['In den gewählten PDFs wurden keine Formularfelder gefunden.']); status('Bereit.'); return; }
  const name = `Formular-Ruecklauf-${new Date().toISOString().slice(0, 10)}.csv`;
  download(new TextEncoder().encode(FormDaten.collectCsv(recs)), name, 'text/csv');
  fdMsg($('#fdCollectMsg'), [`${recs.length} ausgefüllte Formulare zu „${name}“ zusammengeführt – in Excel öffnen.`,
    empty.length ? `Ohne Formularfelder (z. B. ausgedruckt und gescannt): ${empty.join(', ')}.` : '', bad.length ? `Nicht lesbar: ${bad.join(', ')}.` : '']);
  status(`${recs.length} Formulare zusammengeführt.`);
};
$('#fdSerTable').onclick = () => { $('#fdIn').dataset.mode = 'serie'; $('#fdIn').accept = '.csv,.txt,.xlsx'; $('#fdIn').click(); };
$('#fdIn').onchange = async e => {
  const file = e.target.files[0], mode = e.target.dataset.mode; e.target.value = ''; e.target.accept = '.xfdf,.fdf,.xml,.json,.csv,.txt,.xlsx';
  const d = fdDoc(); if (!file || !d) return;
  try {
    if (mode === 'serie') return fdSerie(d, await fdReadTable(file), file.name);
    let rec, more = 0;
    if (fdIsTable(file.name)) {
      const rows = (await fdReadTable(file)).filter(r => r.some(Boolean));
      if (rows.length < 2) throw new Error('Die Tabelle braucht eine Kopfzeile mit den Feldnamen und darunter eine Zeile mit Werten.');
      rec = Object.fromEntries(rows[0].map((h, i) => [h, rows[1][i] ?? ''])); more = rows.length - 2;
    } else rec = FormDaten.parse(await file.text(), file.name);
    const r = FormDaten.applyRecord(rec, d.fields), n = Object.keys(r.values).length;
    if (!n) throw new Error('Keines der Felder in der Datei passt zu diesem Formular.');
    Object.assign(d.values, r.values); state.dirty = true; renderForm(); applyForm(d);
    const notes = [`${n} Feld(er) übernommen.`];
    if (r.bad.length) notes.push(`Nicht passende Auswahl: ${r.bad.slice(0, 3).join(' · ')}`);
    if (r.unknown.length) notes.push(`Ohne passendes Feld: ${r.unknown.slice(0, 5).join(', ')}${r.unknown.length > 5 ? ' …' : ''}`);
    if (more) notes.push(`Die Tabelle hat ${more + 1} Datenzeilen – übernommen wurde die erste. Für alle Zeilen: „Serienausfüllung“.`);
    fdMsg($('#fdLoadMsg'), notes);
    status(`Formulardaten aus „${file.name}“ geladen: ${n} Feld(er) – bitte prüfen.`);
  } catch (err) { $('#fdLoadMsg').textContent = `Konnte nicht geladen werden: ${err.message}`; }
};
function fdSerie(d, rows, name) {
  rows = rows.filter(r => r.some(Boolean));
  const header = rows[0] || [], data = rows.slice(1), map = FormDaten.matchColumns(header, d.fields);
  fdTable = { header, data, map, name };
  const miss = header.filter((h, i) => h && !map.some(m => m.col === i));
  fdMsg($('#fdSerMsg'), !data.length ? [`„${name}“ enthält keine Datenzeilen unter der Kopfzeile.`]
    : !map.length ? [`Keine Spalte von „${name}“ passt zu einem Formularfeld. Die erste Zeile muss die Feldnamen enthalten – am einfachsten erst „Als CSV“ speichern und diese Datei ergänzen.`]
    : [`${data.length} Datensätze · ${map.length} von ${header.length} Spalten passen zu Feldern.`, miss.length && `Ohne passendes Feld: ${miss.slice(0, 5).join(', ')}${miss.length > 5 ? ' …' : ''}`]);
  const sel = $('#fdSerName'); sel.innerHTML = '';
  sel.append(new Option(I18N.t('nur fortlaufende Nummer'), ''));
  header.forEach((h, i) => h && sel.append(new Option(h, String(i))));
  const pref = map.find(m => /name|firma|empf|kunde|mitglied/i.test(header[m.col])) || map[0];
  sel.value = pref ? String(pref.col) : '';
  $('#fdSer').hidden = false; $('#fdSerGo').disabled = !data.length || !map.length; $('#fdSerProg').hidden = true;
}
$('#fdSerGo').onclick = async () => {
  const d = fdDoc(), t = fdTable; if (!d || !t) return;
  const go = $('#fdSerGo'), prog = $('#fdSerProg'), flatten = $('#fdSerFlat').checked, col = $('#fdSerName').value;
  const base = Object.fromEntries(Object.entries(d.values).filter(([k]) => !d.fields.find(f => f.name === k)?.ro));
  go.disabled = true; prog.hidden = false; prog.max = t.data.length; prog.value = 0;
  const files = [], bad = []; let fieldErr = 0;
  try {
    for (const [i, row] of t.data.entries()) {
      const r = FormDaten.rowValues(row, t.map, d.fields);
      if (r.bad.length) bad.push(`${I18N.t(`Zeile ${i + 2}`)}: ${r.bad[0]}`);
      const out = await fillFormBytes(d.base || d.bytes, { ...base, ...r.values }, { flatten });
      fieldErr += out.bad;
      files.push({ name: FormDaten.fileName(fdBase(d), i, t.data.length, col === '' ? '' : row[+col]), data: out.filled });
      prog.value = i + 1; status(`Serienausfüllung: ${i + 1} von ${t.data.length} …`, (i + 1) / t.data.length);
      if (i % 5 === 4) await new Promise(r => setTimeout(r));   // Oberfläche bleibt bedienbar
    }
    const zipName = `${fdBase(d)}_Serie_${files.length}.zip`;
    download(Tools.zip(files), zipName, 'application/zip');
    fdMsg($('#fdSerMsg'), [`${files.length} PDFs erstellt und als „${zipName}“ heruntergeladen.`, bad.length && `Nicht passende Auswahl: ${bad.slice(0, 3).join(' · ')}${bad.length > 3 ? ' …' : ''}`, fieldErr && `${fieldErr} Feld(er) konnten nicht übernommen werden.`]);
    status(`Serienausfüllung fertig: ${files.length} PDFs („${zipName}“).`);
  } catch (err) { noteError(err, 'Serienausfüllung'); fdMsg($('#fdSerMsg'), [`Serienausfüllung abgebrochen: ${err.message}`]); status('Bereit.'); }
  finally { go.disabled = false; prog.hidden = true; }
};

/* ---------- Lesemodus: Text neu umbrechen (js/reflow.js) – bequem lesen auf dem Handy ---------- */
const readFont = () => Math.min(32, Math.max(12, LS.get('readFont', 18)));
async function readOpen() {
  closeMenu?.();
  if (!state.pages.length) return;
  const body = $('#readBody'), toc = $('#readToc'); body.textContent = ''; toc.textContent = '';
  body.style.setProperty('--rf', readFont());
  const multi = state.pages.length > 1; let heads = 0, empty = 0, start = null;
  toc.append(new Option(I18N.t('Springen zu …'), ''));
  for (const [i, p] of state.pages.entries()) {
    const blocks = await pageBlocks(p);
    const sec = document.createElement('section'); sec.id = 'rd-pg' + i;
    if (p.lang && I18N.byOcr?.(p.lang)?.bcp) sec.lang = I18N.byOcr(p.lang).bcp;
    if (multi) { const h = document.createElement('div'); h.className = 'rpg'; h.textContent = I18N.t(`Seite ${i + 1}`); sec.append(h); toc.append(new Option(I18N.t(`Seite ${i + 1}`), sec.id)); }
    if (!blocks.length) { empty++; const n = document.createElement('p'); n.className = 'rnone'; n.textContent = I18N.t('Auf dieser Seite ist noch kein Text erkannt („… Mehr → Texterkennung (OCR) für alle Seiten“).'); sec.append(n); }
    let list = null;
    for (const b of blocks) {
      if (b.type === 'li') { if (!list) sec.append(list = document.createElement('ul')); const li = document.createElement('li'); li.textContent = b.text.replace(/^[•·▪◦‣–\-*]\s*/, ''); list.append(li); continue; }
      list = null;
      if (b.type === 'table') {   // Tabelle: auf dem Handy waagrecht scrollbar statt zerquetscht
        const wrap = document.createElement('div'); wrap.className = 'rtbl'; wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', I18N.t('Tabelle'));
        const t = document.createElement('table');
        b.rows.forEach((r, ri) => { const tr = t.insertRow(); r.forEach(c => { const td = document.createElement(ri ? 'td' : 'th'); td.textContent = c; tr.append(td); }); });
        wrap.append(t); sec.append(wrap); continue;
      }
      const el = document.createElement(b.type === 'h' ? (b.level === 1 ? 'h2' : 'h3') : 'p'); el.textContent = b.text;
      if (b.type === 'h') { el.id = 'rd-h' + (++heads); toc.append(new Option('  ' + b.text.slice(0, 60), el.id)); }
      sec.append(el);
    }
    body.append(sec);
    if (p === cur()) start = sec;
  }
  toc.hidden = toc.options.length < 3;
  $('#readDlg').showModal();
  if (start && multi) start.scrollIntoView(); else body.scrollTop = 0;
  body.focus();
  if (empty === state.pages.length) status('Noch kein Text erkannt – zuerst die Texterkennung laufen lassen, dann zeigt der Lesemodus den Text.');
}
$('#readToc').onchange = e => { const t = document.getElementById(e.target.value); if (t) t.scrollIntoView({ behavior: 'smooth' }); e.target.value = ''; };
const readZoom = d => { const v = Math.min(32, Math.max(12, readFont() + d)); LS.set('readFont', v); $('#readBody').style.setProperty('--rf', v); };
$('#readSm').onclick = () => readZoom(-2); $('#readLg').onclick = () => readZoom(2);
$('#btnReader').onclick = readOpen; $('#readMode').onclick = readOpen;

/* ---------- In Cloud-Ordner speichern (Nextcloud, ownCloud, Seafile, Dropbox, OneDrive, Google Drive, iCloud) – wie „In Office-Programm öffnen“ ----------
   pdfmy Scan findet die Sync-Ordner der Programme, die der Nutzer selbst installiert hat, und legt die PDF im Unterordner „PDFMy“ ab.
   PDFMy baut keine Verbindung zur Cloud auf – das Hochladen übernimmt das Sync-Programm des Nutzers (KONZEPT.md, Entscheidung 23.10.2026). */
let cloudSaved = '';
$('#btnCloud').onclick = async () => {
  closeMenu();
  if (!state.pages.length) { status('Zuerst ein Dokument öffnen – dann lässt es sich im Cloud-Ordner speichern.'); return; }
  if (IS_MOBILE) { toast('Auf dem Handy: „Teilen …“ wählen und die App Ihres Cloud-Speichers (z. B. Nextcloud) antippen.', 7000); return; }
  if (IS_CHROMEOS) { alert(I18N.t('Auf dem Chromebook ist Google Drive in der App „Dateien“ eingebunden (OneDrive und andere über „Dateien → Dienst hinzufügen“). Unter „… Mehr → Ablageordner wählen …“ einen Ordner dort wählen – dann legt „Ablegen“ jede PDF direkt hinein, und Chrome OS lädt sie hoch. Oder beim Speichern den Ordner direkt auswählen.')); return; }
  const dl = f => countDownload((APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/' + f);   // nur beim Herunterladen aufgerufen → zählen
  const running = await scanHelperRunning(), need = state.scanMac ? '1.5.0' : '1.12.0';
  if (!running || verLess(state.scanVersion, need)) {
    const mac = IS_MAC || state.scanMac;
    if (confirm(mac ? 'Dafür wird „pdfmy Scan“ für Mac bzw. Linux ab Version 1.5.0 benötigt. Es findet die Ordner von Nextcloud, Dropbox & Co. auf Ihrem Rechner und legt die PDF dort ab – PDFMy selbst lädt nichts hoch.\n\nJetzt herunterladen?'
      : 'Dafür wird das kleine Windows-Programm „pdfmy Scan“ ab Version 1.12.0 benötigt. Es findet die Ordner von Nextcloud, Dropbox & Co. auf Ihrem Rechner und legt die PDF dort ab – PDFMy selbst lädt nichts hoch.\n\nJetzt herunterladen?')) location.href = dl(mac ? SCAN_FILE_UNIX() : SCAN_FILE);
    return;
  }
  const r = await scanFetch('/cloud', { headers: { 'X-Pdfmy': '1' }, cache: 'no-store' }).then(x => x.json()).catch(() => ({ folders: [] }));
  const fl = r.folders || [], list = $('#cloudList'), last = LS.get('cloudChoice', '');
  list.textContent = '';
  for (const [i, f] of fl.entries()) {
    const l = document.createElement('label'); l.className = 'prrow';
    const inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'cloudF'; inp.value = f.id; inp.checked = f.id === last || (!fl.some(x => x.id === last) && i === 0);
    const sp = document.createElement('span'), b = document.createElement('b'), sm = document.createElement('small');
    b.textContent = f.name; b.translate = false; sm.textContent = ' – ' + f.path; sm.translate = false;
    sp.append(b, sm); l.append(inp, ' ', sp); list.append(l);
  }
  cloudSaved = '';
  $('#cloudNone').hidden = fl.length > 0; $('#cloudSet').hidden = !fl.length; $('#cloudGo').hidden = !fl.length;
  $('#cloudDone').hidden = true; $('#cloudShow').hidden = true; $('#cloudClose').textContent = I18N.t('Abbrechen');
  $('#cloudDlg').showModal();
};
$('#cloudClose').onclick = () => $('#cloudDlg').close();
$('#cloudShow').onclick = () => scanFetch('/cloud/show', { method: 'POST', headers: { 'X-Pdfmy': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ path: cloudSaved }) }).catch(() => {});
$('#cloudForm').addEventListener('submit', async e => {
  e.preventDefault();
  const sel = $('#cloudDlg').querySelector('[name=cloudF]:checked'); if (!sel) return;
  const name = sel.closest('label').querySelector('b').textContent;
  LS.set('cloudChoice', sel.value); $('#cloudGo').disabled = true;
  status(`Wird in ${name} gespeichert …`);
  let bytes;
  // PDF-Fehler nicht als „pdfmy Scan antwortet nicht“ melden – das schickte Nutzer auf die falsche Spur
  try { bytes = await buildPdf(state.pages, state.meta, { onPage: () => {} }); }
  catch (err) { console.error(err); status(`PDF konnte nicht erzeugt werden: ${err.message}`); $('#cloudGo').disabled = false; return; }
  try {
    const res = await scanFetch('/cloud', { method: 'POST', headers: { 'X-Pdfmy': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sel.value, name: baseName() + '.pdf', data: b64Bytes(bytes) }) }).then(x => x.json());
    if (!res.ok) { status(res.error || 'Das hat nicht geklappt.'); alert(res.error || 'Das hat nicht geklappt.'); return; }
    cloudSaved = res.path || ''; state.dirty = false;
    const msg = I18N.t(`Gespeichert in ${name}: ${res.path} – Ihr Sync-Programm lädt die Datei hoch.`);
    $('#cloudDone').textContent = msg; $('#cloudDone').hidden = false; $('#cloudShow').hidden = false; $('#cloudGo').hidden = true;
    $('#cloudClose').textContent = I18N.t('Schließen'); status(msg);
  } catch { status('pdfmy Scan antwortet nicht. Bitte prüfen, ob es läuft (Symbol unten rechts), und noch einmal versuchen.'); }
  finally { $('#cloudGo').disabled = false; }
});

/* ---------- Barrierefrei: Bilder finden und beschreiben (Alternativtexte) ----------
   DocDetect.findFigures sucht auf jeder Seite Fotos, Logos und Grafiken (ohne die erkannten Wörter). Der Nutzer beschreibt sie kurz
   oder markiert sie als Schmuck; beim Speichern als PDF/UA werden beschriebene Bilder zu „Figure“ mit Alternativtext (buildPdf). */
async function a11yFigures() {
  const pages = state.pages.slice(0, 60);
  const img = pages.filter(p => p.kind === 'image' && !p.ocr && !p.blank && !p.photo);
  if (img.length) { status('Texterkennung für die Bildsuche …'); await waitForOcr(img); }
  const found = [];
  for (const [i, p] of pages.entries()) {
    if (p.blank) continue;
    status(`Suche Bilder auf Seite ${i + 1} von ${pages.length} …`, i / pages.length);
    const src = p.kind === 'image' ? p.processed : await renderPdf(p, 110).catch(() => null); if (!src) continue;
    const s = Imaging.scaled(src, 1000), words = p.ocr?.words || await pageWords(p).catch(() => null) || [];
    const figs = p.photo ? [{ x: 0, y: 0, w: 1, h: 1 }] : DocDetect.findFigures(s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height).data, s.width, s.height, words);
    for (const f of figs) {
      const old = (p.figs || []).find(o => Math.abs(o.x - f.x) < 0.02 && Math.abs(o.y - f.y) < 0.02);
      found.push({ p, page: i + 1, f: { ...f, alt: old?.alt ?? (f.y < 0.15 && f.w * f.h < 0.05 && state.meta?.sender ? I18N.t(`Logo ${state.meta.sender}`) : ''), deco: old?.deco ?? false }, src });
    }
  }
  status(found.length ? `${found.length} Bild(er) gefunden – bitte kurz beschreiben.` : 'Keine Bilder gefunden.');
  if (!found.length) return;
  const list = $('#figList'); list.textContent = '';
  for (const [k, x] of found.entries()) {
    const li = document.createElement('li'), c = document.createElement('canvas'), sc = Math.min(1, 240 / Math.max(x.f.w * x.src.width, x.f.h * x.src.height));
    c.width = Math.max(1, Math.round(x.f.w * x.src.width * sc)); c.height = Math.max(1, Math.round(x.f.h * x.src.height * sc));
    c.getContext('2d').drawImage(x.src, x.f.x * x.src.width, x.f.y * x.src.height, x.f.w * x.src.width, x.f.h * x.src.height, 0, 0, c.width, c.height);
    c.setAttribute('aria-hidden', 'true');
    const box = document.createElement('div');
    box.innerHTML = `<label for="fig-${k}">${esc(I18N.t(`Bild ${k + 1} (Seite ${x.page}) – Beschreibung`))}<input type="text" id="fig-${k}" maxlength="250"></label>
      <label class="deco"><input type="checkbox" id="figd-${k}"> ${esc(I18N.t('Nur Schmuck – nicht vorlesen'))}</label>`;
    box.querySelector('input[type=text]').value = x.f.alt; box.querySelector('input[type=checkbox]').checked = x.f.deco;
    li.append(c, box); list.append(li);
  }
  const dlg = $('#figDlg'); dlg.returnValue = ''; dlg.showModal();
  await new Promise(r => dlg.addEventListener('close', r, { once: true }));
  if (dlg.returnValue !== 'ok') { status('Bilder nicht beschrieben – sie bleiben Teil des Seitenbilds und werden nicht vorgelesen.'); return; }
  for (const p of new Set(found.map(x => x.p))) p.figs = [];
  let n = 0;
  found.forEach((x, k) => { const alt = $('#fig-' + k).value.trim(), deco = $('#figd-' + k).checked; x.p.figs.push({ ...x.f, alt, deco }); if (alt && !deco) n++; });
  status(`${n} Bild(er) beschrieben – sie werden beim Speichern mit Alternativtext gekennzeichnet.`);
}

/* ---------- Barrierefrei: Lesereihenfolge und Art der Blöcke von Hand korrigieren (wie „Lesereihenfolge“ in Acrobat Pro) ----------
   Je Seite die erkannten Blöcke nummeriert auf dem Seitenbild und als Liste; Reihenfolge per Knopf, Alt + Pfeiltaste oder Ziehen,
   Art per Auswahl. Ergebnis in p.ro (readingBlocks in js/app.js) – wirkt beim Speichern als PDF/UA auf Tags und Lesezeichen.
   flow: Schritt in „PDF barrierefrei machen“ (Knöpfe „Weiter“ / „Automatisch lassen“). */
const RO_LABEL = { h1: 'Überschrift 1', h2: 'Überschrift 2', p: 'Absatz', li: 'Listenpunkt', table: 'Tabelle', art: 'Nicht vorlesen' };
const RO_COLOR = { h1: '#b91c1c', h2: '#c2410c', p: '#2563eb', li: '#15803d', table: '#7c3aed', art: '#6b7280' };
async function readingOrder({ flow = false } = {}) {
  closeMenu?.();
  if (!state.pages.length) { status('Zuerst eine PDF oder einen Scan öffnen – dann lässt sich die Lesereihenfolge prüfen.'); return; }
  const todo = state.pages.filter(p => p.kind === 'image' && !p.ocr && !p.blank && !p.photo);
  if (todo.length) { status('Texterkennung läuft …'); await waitForOcr(todo); }
  status('Gliederung wird erkannt …');
  const isRunning = await runningCheck(state.pages), edits = new Map(), pages = state.pages.filter(p => !p.blank);
  let at = 0, cur = null, sel = -1, view = null;
  const dlg = $('#roDlg'), list = $('#roList'), cv = $('#roCanvas');
  $('#roOk').textContent = I18N.t(flow ? 'Weiter' : 'Übernehmen'); $('#roCancel').textContent = I18N.t(flow ? 'Automatisch lassen' : 'Abbrechen');
  const load = async p => {
    if (edits.has(p)) return edits.get(p);
    const { bs, items } = readingBlocks(p, await taggedWords(p), isRunning), e = { bs, items: items.map(x => ({ ...x })) };
    edits.set(p, e); return e;
  };
  // Verbundene Blöcke („mit vorigem verbinden“): gleiche Nummer und Art wie der Block davor – wird beim Speichern ein Tag
  const joinable = (n) => n > 0 && cur.items[n].b.type !== 'table' && cur.items[n - 1].b.type !== 'table';
  const groups = () => { let g = 0, head = null; return cur.items.map((it, n) => { if (!(it.merge && joinable(n))) { g++; head = it; } return { nr: g, kind: head.kind }; }); };
  const draw = () => {
    if (!view) return;
    const gs = groups();
    const x = cv.getContext('2d'); x.drawImage(view, 0, 0, cv.width, cv.height);
    cur.items.forEach((it, n) => {
      const r = Reflow.box(it.b); if (!r) return;
      const c = RO_COLOR[gs[n].kind] || '#2563eb', bx = r.x * cv.width, by = r.y * cv.height, bw = r.w * cv.width, bh = r.h * cv.height;
      x.lineWidth = n === sel ? 3 : 1.5; x.strokeStyle = c; x.setLineDash(gs[n].kind === 'art' ? [5, 4] : []); x.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
      x.globalAlpha = n === sel ? 0.16 : 0.07; x.fillStyle = c; x.fillRect(bx - 2, by - 2, bw + 4, bh + 4); x.globalAlpha = 1; x.setLineDash([]);
      const rad = 11, cx = Math.max(rad, bx - 2), cy = Math.max(rad, by - 2);
      x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fillStyle = c; x.fill();
      x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(gs[n].nr), cx, cy + 0.5);
    });
  };
  const move = (n, d) => {
    const m = n + d; if (m < 0 || m >= cur.items.length) return;
    const [it] = cur.items.splice(n, 1); cur.items.splice(m, 0, it); sel = m; fill(); list.children[m]?.querySelector(`[data-d="${d}"]`)?.focus();
  };
  const fill = () => {
    list.textContent = '';
    const gs = groups();
    cur.items.forEach((it, n) => {
      const verbunden = !!it.merge && joinable(n);
      const li = document.createElement('li'), txt = it.b.type === 'table' ? I18N.t('Tabelle') + ': ' + Reflow.wordsOf(it.b).map(w => w.t).join(' ') : it.b.text;
      li.className = (n === sel ? 'sel ' : '') + (gs[n].kind === 'art' ? 'art ' : '') + (verbunden ? 'merged' : ''); li.draggable = true; li.dataset.n = n;
      const opts = (it.b.type === 'table' ? ['table', 'art'] : ['h1', 'h2', 'p', 'li', 'art']).map(k => `<option value="${k}"${k === it.kind ? ' selected' : ''}>${esc(I18N.t(RO_LABEL[k]))}</option>`).join('');
      li.innerHTML = `<span class="ronum" style="color:${RO_COLOR[gs[n].kind]}">${verbunden ? '↳' : gs[n].nr}</span><span class="rotx" title="${esc(txt.slice(0, 300))}">${esc(txt.replace(/\s+/g, ' ').slice(0, 90))}</span>
        <select aria-label="${esc(I18N.t(`Art von Block ${n + 1}`))}"${verbunden ? ' disabled' : ''}>${opts}</select>
        <button type="button" class="rojoin" aria-pressed="${verbunden}" aria-label="${esc(I18N.t(`Block ${n + 1} mit dem vorigen verbinden`))}" title="${esc(I18N.t('Mit dem vorigen Block verbinden (ein Absatz bzw. eine Überschrift)'))}"${joinable(n) ? '' : ' disabled'}>⤒</button>
        <button type="button" class="rosplit" aria-label="${esc(I18N.t(`Block ${n + 1} teilen`))}" title="${esc(I18N.t('In Zeilen bzw. Spalten teilen – danach Teile ordnen oder wieder verbinden'))}"${Reflow.cuts(it.b).length > 2 ? '' : ' disabled'}>✂</button>
        <button type="button" data-d="-1" aria-label="${esc(I18N.t(`Block ${n + 1} nach vorn`))}" title="${esc(I18N.t('Früher vorlesen'))}"${n ? '' : ' disabled'}>↑</button>
        <button type="button" data-d="1" aria-label="${esc(I18N.t(`Block ${n + 1} nach hinten`))}" title="${esc(I18N.t('Später vorlesen'))}"${n < cur.items.length - 1 ? '' : ' disabled'}>↓</button>`;
      li.querySelector('select').onchange = e => { it.kind = e.target.value; sel = n; fill(); list.children[n]?.querySelector('select')?.focus(); };
      li.querySelectorAll('button[data-d]').forEach(b => b.onclick = () => move(n, +b.dataset.d));
      li.querySelector('.rojoin').onclick = () => { it.merge = !verbunden; sel = n; fill(); list.children[n]?.querySelector('.rojoin')?.focus(); };
      li.querySelector('.rosplit').onclick = () => {
        const parts = Reflow.splitItem(cur.bs, it); if (!parts) return;
        cur.items.splice(n, 1, ...parts); sel = n; fill(); list.children[n]?.querySelector('select')?.focus();
        status(I18N.t(`Block in ${parts.length} Teile geteilt – Teile mit ↑ ↓ ordnen oder mit ⤒ wieder verbinden.`));
      };
      li.addEventListener('keydown', e => { if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(n, e.key === 'ArrowUp' ? -1 : 1); } });
      li.addEventListener('focusin', () => { if (sel !== n) { sel = n; list.querySelectorAll('li').forEach((o, k) => o.classList.toggle('sel', k === n)); draw(); } });
      li.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', String(n)); li.classList.add('dragging'); });
      li.addEventListener('dragend', () => li.classList.remove('dragging'));
      li.addEventListener('dragover', e => e.preventDefault());
      li.addEventListener('drop', e => { e.preventDefault(); const d = e.dataTransfer.getData('text/plain'), from = /^\d+$/.test(d) ? +d : NaN; if (cur.items[from] && from !== n) { const [it2] = cur.items.splice(from, 1); cur.items.splice(n, 0, it2); sel = n; fill(); } });
      list.append(li);
    });
    if (!cur.items.length) { const li = document.createElement('li'); li.textContent = I18N.t('Auf dieser Seite wurde kein Text gefunden.'); list.append(li); }
    draw();
  };
  const show = async () => {
    const p = pages[at]; cur = await load(p); sel = -1;
    $('#roPage').textContent = I18N.t(`Seite ${state.pages.indexOf(p) + 1} von ${state.pages.length}`);
    $('#roPrev').disabled = at === 0; $('#roNext').disabled = at >= pages.length - 1;
    view = p.kind === 'image' ? p.processed : await renderPdf(p, 90).catch(() => null);
    if (view) { const s = Math.min(1, 900 / view.width); cv.width = Math.round(view.width * s); cv.height = Math.round(view.height * s); }
    fill();
  };
  $('#roPrev').onclick = () => { if (at > 0) { at--; show(); } };
  $('#roNext').onclick = () => { if (at < pages.length - 1) { at++; show(); } };
  $('#roReset').onclick = () => { const auto = new Map(cur.items.map(it => [it.i, it.auto])); cur.items = cur.bs.map((b, i) => ({ b, i, auto: auto.get(i), kind: auto.get(i) })); sel = -1; fill(); };   // auch Teilungen aufheben
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
    const n = cur.items.findIndex(it => { const b = Reflow.box(it.b); return b && u >= b.x - 0.01 && u <= b.x + b.w + 0.01 && v >= b.y - 0.01 && v <= b.y + b.h + 0.01; });
    if (n >= 0) list.children[n]?.querySelector('select')?.focus();
  };
  if (!pages.length) { status('Keine Seiten mit Inhalt.'); return; }
  await show(); status('');
  dlg.returnValue = ''; dlg.showModal();
  await new Promise(r => dlg.addEventListener('close', r, { once: true }));
  if (dlg.returnValue !== 'ok') { status(flow ? 'Lesereihenfolge automatisch.' : 'Lesereihenfolge nicht geändert.'); return; }
  let n = 0;
  for (const [p, e] of edits) { const ro = Reflow.toRo(e.bs, e.items); if (ro) { p.ro = ro; n++; } else delete p.ro; }
  if (n) state.dirty = true;
  status(n ? I18N.t(`Lesereihenfolge auf ${n} Seite(n) angepasst – wirkt beim Speichern als barrierefreie PDF (PDF/UA).`) : 'Lesereihenfolge automatisch.');
}
$('#btnReadOrder').onclick = () => readingOrder();

/* ---------- Vorhandene Bilder bearbeiten (Wettbewerbsanalyse Rang 8, js/pdfbild.js): verschieben, skalieren, ersetzen, löschen ----------
   Direkt im Seiteninhalt der PDF – Text, Linien und Schriften bleiben, die Seite wird nicht gerastert. Vorschau: die Seite wird mit den
   Änderungen als Einzelseiten-PDF neu gezeichnet. Fälschungsschutz: Urkunden und Belege nie, digital signierte PDFs erst nach Warnung. */
async function imageEdit() {
  await window.lateReady();   // PdfBild im späten Bündel
  closeMenu?.();
  const pdfPages = state.pages.filter(q => q.kind === 'pdf');
  if (!pdfPages.length) return toast(I18N.t('Bilder bearbeiten geht in PDF-Dateien. Gescannte Seiten und Fotos sind selbst ein Bild – dort helfen „Abdecken“ und „Text“.'), 8000);
  const start = cur()?.kind === 'pdf' ? cur() : pdfPages[0];
  const prot = pdfPages.map(pageProt).find(Boolean);
  if (prot) return toast(I18N.t(prot === 'urkunde' ? 'Bilder in Urkunden, Zeugnissen, Ausweisen und Bescheiden lassen sich in PDFMy nicht ändern (Schutz vor Fälschung).' : 'Bilder in Kontoauszügen und Belegen lassen sich in PDFMy nicht ändern (Schutz vor Fälschung).'), 9000);
  for (const p of pdfPages) if (sigWarn(p, () => imageEdit())) return;   // je signiertem Dokument einmal warnen
  const dlg = $('#biDlg'), cv = $('#biCanvas'), list = $('#biList');
  const edits = new Map(), undo = [];   // Seite → Map(n → { del, to, img }); undo: frühere Stände als JSON-fähige Kopie
  let at = pdfPages.indexOf(start), page = null, sel = -1, view = null, rs = 1, tok = 0, drag = null, timer = 0;
  const mm = v => Math.round(v * 25.4 / 72);
  // Bildschirm-Pixel → Leinwand-Pixel: Griff und Trefferbereich bleiben auf dem Handy groß genug zum Antippen
  const cssPx = n => { const w = cv.getBoundingClientRect().width; return w ? n * cv.width / w : n; };
  const E = () => { if (!edits.has(page.p)) edits.set(page.p, new Map()); return edits.get(page.p); };
  const snap = () => { undo.push([page.p, new Map([...E()].map(([n, e]) => [n, { ...e }]))]); $('#biUndo').disabled = false; };
  // Lage eines Bilds: in Seitenkoordinaten (PDF) und in der Ansicht (Pixel bei Maßstab 1, oben links)
  const rectNow = n => E().get(n)?.to || page.imgs[n].rect;
  const obj = n => page.imgs[n], label = n => I18N.t(obj(n).kind === 'txt' ? `Text ${obj(n).k}` : obj(n).kind === 'vec' ? `Grafik ${obj(n).k}` : `Bild ${obj(n).k}`);
  const KCOL = { img: '#2563eb', vec: '#7c3aed', txt: '#059669' };   // blau Bild, lila Grafik, grün Text (app-v335)
  const objsOf = new Map();   // Seite → Objektliste (Änderungen anderer Seiten beziehen sich auf deren Liste)
  const asChange = p => ([n, e]) => { const o = (objsOf.get(p) || [])[n]; return o ? { ...e, n: o.n, vec: o.kind === 'vec', txt: o.kind === 'txt' } : null; };
  const toView = r => PdfBild.mapRect(r, page.vt), toPage = r => PdfBild.mapRect(r, page.vti);
  const loadPage = async p => {
    const d = state.docs[p.docIdx], lib = await libFor(d), one = await PDFDocument.create({ updateMetadata: false });
    const [cp] = await one.copyPages(lib, [p.pageIdx]); one.addPage(cp);
    const bytes = await one.save(), again = await PDFDocument.load(bytes, { updateMetadata: false });
    // Bilder und Vektorgrafiken (app-v333) in einer Liste; n = Platz in dieser Liste, o.n = Nummer innerhalb der Art
    let imgs = []; try { const o = PdfBild.pageObjects(PDFLib, again.getPage(0)); imgs = [...o.imgs.map(x => ({ ...x, kind: 'img' })), ...o.vecs, ...o.txts.map(x => ({ ...x, kind: 'txt' }))]; } catch (e) { console.warn('Bilder lesen', e); }
    let ki = 0, kv = 0, kt = 0; for (const x of imgs) x.k = x.kind === 'vec' ? ++kv : x.kind === 'txt' ? ++kt : ++ki;
    objsOf.set(p, imgs);
    return { p, bytes, imgs, nVec: kv + kt };
  };
  const draw = () => {
    if (!view) return;
    const x = cv.getContext('2d'); x.drawImage(view, 0, 0);
    const many = page.nVec > 150;   // viele Linien (Tabellen, Pläne): nur gewählte und geänderte Grafiken umranden
    page.imgs.forEach((im, n) => {
      const e = E().get(n), on = n === sel;
      if (im.kind !== 'img' && !on && !e && (many || im.bg)) return;
      const r = toView(drag?.n === n ? drag.r : rectNow(n));
      x.save(); x.lineWidth = on ? 3 : 1.5; x.strokeStyle = e?.del ? '#b42318' : KCOL[im.kind] || KCOL.img; x.setLineDash(e?.del ? [6, 4] : on ? [] : [4, 3]);
      x.strokeRect(r.x * rs, r.y * rs, r.w * rs, r.h * rs);
      if (drag?.n === n) { x.globalAlpha = 0.15; x.fillStyle = '#2563eb'; x.fillRect(r.x * rs, r.y * rs, r.w * rs, r.h * rs); x.globalAlpha = 1; }
      if (e?.del) { x.beginPath(); x.moveTo(r.x * rs, r.y * rs); x.lineTo((r.x + r.w) * rs, (r.y + r.h) * rs); x.moveTo((r.x + r.w) * rs, r.y * rs); x.lineTo(r.x * rs, (r.y + r.h) * rs); x.stroke(); }
      if (on && !e?.del) { const hs = Math.max(14, cssPx(16)); x.fillStyle = '#2563eb'; x.fillRect((r.x + r.w) * rs - hs / 2, (r.y + r.h) * rs - hs / 2, hs, hs); }   // Griff zum Skalieren
      x.restore();
    });
  };
  const render = async () => {
    const my = ++tok, lib1 = await PDFDocument.load(page.bytes, { updateMetadata: false });
    const changes = [...E()].map(asChange(page.p)).filter(Boolean);
    if (changes.length) await PdfBild.editPage(PDFLib, lib1, lib1.getPage(0), changes);
    const js = await openPdf(await lib1.save());
    try {
      const pg = await js.getPage(1), vp1 = pg.getViewport({ scale: 1, rotation: page.p.rotation });
      rs = Math.min(2, 860 / vp1.width);
      const vp = pg.getViewport({ scale: rs, rotation: page.p.rotation }), c = Imaging.canvas(Math.round(vp.width), Math.round(vp.height)), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp, intent: 'print' }).promise;   // ohne requestAnimationFrame (wie renderPdf)
      if (my !== tok) return;
      page.vt = vp1.transform; page.vti = PdfBild.inv(vp1.transform);
      cv.width = c.width; cv.height = c.height; view = c; draw();
    } finally { js.destroy?.(); }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => render().catch(e => console.warn(e)), 150); };
  const info = () => {
    const e = sel >= 0 ? E().get(sel) : null, r = sel >= 0 ? rectNow(sel) : null;
    $('#biSel').textContent = sel < 0 ? I18N.t('Nichts gewählt.') : e?.del ? I18N.t(`${label(sel)} wird gelöscht.`) : `${label(sel)}: ${mm(r.w)} × ${mm(r.h)} mm` + (e?.img ? ' – ' + I18N.t('ersetzt') : '') + (e?.color ? ' – ' + I18N.t('umgefärbt') : '');
    $('#biDel').disabled = sel < 0;
    $('#biRep').disabled = sel < 0 || obj(sel).kind !== 'img';   // ersetzen nur für Bilder
    $('#biColor').disabled = sel < 0 || obj(sel).kind === 'img' || !!e?.del;   // umfärben für Grafiken (v334) und Text (v335)
    if (sel >= 0 && obj(sel).kind !== 'img') $('#biColor').value = e?.color || '#000000';
    $('#biDel').textContent = I18N.t(e?.del ? 'Nicht löschen' : 'Löschen');
    list.querySelectorAll('button').forEach(b => { const n = +b.dataset.n; b.setAttribute('aria-pressed', String(n === sel)); b.classList.toggle('del', !!E().get(n)?.del); });
  };
  const pick = n => { sel = n; info(); draw(); };
  const show = async () => {
    status(I18N.t('Bilder werden gesucht …'));
    page = await loadPage(pdfPages[at]); sel = page.imgs.length === 1 ? 0 : -1; view = null;
    $('#biPage').textContent = I18N.t(`Seite ${state.pages.indexOf(page.p) + 1} von ${state.pages.length}`);
    $('#biPrev').disabled = at === 0; $('#biNext').disabled = at >= pdfPages.length - 1;
    $('#biNone').hidden = page.imgs.length > 0;
    list.textContent = '';
    // Knöpfe: alle Bilder, Grafiken bis 80 (Tabellenlinien zuhauf wählt man auf der Seite), Hintergründe zuletzt
    const order = page.imgs.map((im, n) => n).filter(n => obj(n).kind === 'img').concat(page.imgs.map((im, n) => n).filter(n => obj(n).kind === 'vec' && !obj(n).bg).slice(0, 80), page.imgs.map((im, n) => n).filter(n => obj(n).kind === 'txt' && !obj(n).bg).slice(0, 80),page.imgs.map((im, n) => n).filter(n => obj(n).bg).slice(0, 5));
    for (const n of order) { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = label(n); b.onclick = () => { pick(n); b.focus(); }; list.append(b); }
    await render(); info(); status('');
  };
  // Ziehen: verschieben, an der Ecke skalieren (Seitenverhältnis bleibt)
  const posOf = ev => { const b = cv.getBoundingClientRect(); return { x: (ev.clientX - b.left) * (cv.width / b.width) / rs, y: (ev.clientY - b.top) * (cv.height / b.height) / rs }; };
  const hit = (q, r, pad = 0) => q.x >= r.x - pad && q.x <= r.x + r.w + pad && q.y >= r.y - pad && q.y <= r.y + r.h + pad;
  cv.onpointerdown = ev => {
    if (!page?.imgs.length) return;
    const q = posOf(ev);
    if (sel >= 0 && !E().get(sel)?.del) { const r = toView(rectNow(sel)), g = cssPx(18) / rs; if (Math.abs(q.x - (r.x + r.w)) <= g && Math.abs(q.y - (r.y + r.h)) <= g) { drag = { n: sel, mode: 'size', q, r0: r, r }; cv.setPointerCapture(ev.pointerId); return; } }
    // kleinstes getroffenes Objekt zuerst (eine Linie über einem Foto, ein Logo in einem Kasten); Hintergründe nur über die Liste
    let best = -1, area = Infinity;
    for (let n = page.imgs.length - 1; n >= 0; n--) {
      if (obj(n).bg) continue;
      const r = toView(rectNow(n)); if (!hit(q, r, Math.max(2, cssPx(4)) / rs)) continue;
      const a = Math.max(r.w, 1) * Math.max(r.h, 1); if (a < area) { area = a; best = n; }
    }
    if (best < 0) return pick(-1);
    const r = toView(rectNow(best)); pick(best); if (!E().get(best)?.del) { drag = { n: best, mode: 'move', q, r0: r, r }; cv.setPointerCapture(ev.pointerId); }
  };
  cv.onpointermove = ev => {
    if (!drag) { if (page && sel >= 0) { const q = posOf(ev), r = toView(rectNow(sel)), g = cssPx(18) / rs; cv.style.cursor = Math.abs(q.x - (r.x + r.w)) <= g && Math.abs(q.y - (r.y + r.h)) <= g ? 'nwse-resize' : hit(q, r) ? 'move' : 'default'; } return; }
    const q = posOf(ev), dx = q.x - drag.q.x, dy = q.y - drag.q.y, r0 = drag.r0;
    if (drag.mode === 'move') drag.r = { ...r0, x: r0.x + dx, y: r0.y + dy };
    else { const w = Math.max(6, r0.w + Math.max(dx, r0.h > 0.5 ? dy * r0.w / r0.h : dx)); drag.r = { ...r0, w, h: w * r0.h / r0.w }; }
    draw();
  };
  const setRect = (n, vr) => { snap(); const e = E().get(n) || {}; E().set(n, { ...e, to: toPage(vr) }); info(); later(); };
  cv.onpointerup = () => { if (!drag) return; const d = drag; drag = null; if (Math.abs(d.r.x - d.r0.x) + Math.abs(d.r.y - d.r0.y) + Math.abs(d.r.w - d.r0.w) > 0.5) setRect(d.n, d.r); else draw(); };
  cv.onpointercancel = () => { drag = null; draw(); };
  dlg.onkeydown = ev => {
    if (sel < 0 || !page || ev.target.closest?.('.dlgrow') || E().get(sel)?.del) return;
    const r = toView(rectNow(sel)), st = ev.shiftKey ? 10 : 2;
    const k = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[ev.key];
    if (k) { ev.preventDefault(); setRect(sel, { ...r, x: r.x + k[0], y: r.y + k[1] }); draw(); return; }
    if (ev.key === '+' || ev.key === '-') { ev.preventDefault(); const f = ev.key === '+' ? 1.05 : 1 / 1.05; setRect(sel, { x: r.x, y: r.y, w: r.w * f, h: r.h * f }); draw(); return; }
    if (ev.key === 'Delete') { ev.preventDefault(); $('#biDel').click(); }
  };
  $('#biColor').onchange = () => { if (sel < 0 || obj(sel).kind === 'img') return; snap(); const e = E().get(sel) || {}; E().set(sel, { ...e, color: $('#biColor').value }); info(); later(); };
  $('#biDel').onclick = () => { if (sel < 0) return; snap(); const e = E().get(sel) || {}; if (e.del) { delete e.del; E().set(sel, e); } else E().set(sel, { ...e, del: true }); info(); draw(); later(); };
  $('#biRep').onclick = () => { if (sel >= 0) { $('#biFile').value = ''; $('#biFile').click(); } };
  $('#biFile').onchange = async () => {
    const f = $('#biFile').files?.[0]; if (!f || sel < 0) return;
    try {
      let bytes = new Uint8Array(await f.arrayBuffer()), png = f.type === 'image/png';
      if (!png && f.type !== 'image/jpeg') {   // WebP, GIF, BMP: als PNG einbetten
        const bm = await createImageBitmap(f), c = Imaging.canvas(bm.width, bm.height); c.getContext('2d').drawImage(bm, 0, 0); bm.close?.();
        bytes = await canvasToPng(c); png = true;
      }
      snap(); const e = E().get(sel) || {}; delete e.del; E().set(sel, { ...e, img: { bytes, png } }); info(); await render();
    } catch (err) { console.warn(err); toast(I18N.t('Dieses Bild lässt sich nicht einsetzen. Bitte ein JPG- oder PNG-Bild wählen.'), 7000); }
  };
  $('#biUndo').onclick = () => { const u = undo.pop(); if (!u) return; edits.set(u[0], u[1]); $('#biUndo').disabled = !undo.length; if (u[0] === page.p) { info(); render(); } };
  const docOf = q => state.docs[q.docIdx];
  $('#biOrig').hidden = !pdfPages.some(q => docOf(q)?.imgOrig);
  $('#biOrig').onclick = async () => {
    for (const d of new Set(pdfPages.map(docOf))) if (d?.imgOrig) {
      const o = d.imgOrig; delete d.imgOrig;
      d.base = o.base; if (o.base === undefined) delete d.base;
      if (d.fields?.length) await applyForm(d);
      else { d.filled = o.filled; if (o.filled === undefined) delete d.filled; d.lib = null; d.js = o.js; for (const q of state.pages) if (q.kind === 'pdf' && docOf(q) === d) await renderPdfPreview(q); }
    }
    edits.clear(); undo.length = 0; $('#biUndo').disabled = true; $('#biOrig').hidden = true;
    renderThumbs(); renderStage(); await show(); status(I18N.t('Ursprüngliche Bilder wiederhergestellt.'));
  };
  $('#biPrev').onclick = () => { if (at > 0) { at--; show(); } };
  $('#biNext').onclick = () => { if (at < pdfPages.length - 1) { at++; show(); } };
  $('#biUndo').disabled = true;
  await show();
  dlg.returnValue = ''; dlg.showModal();
  await new Promise(r => dlg.addEventListener('close', r, { once: true }));
  clearTimeout(timer); tok++;
  const todo = [...edits].filter(([, m]) => m.size);
  if (dlg.returnValue !== 'ok' || !todo.length) { status(I18N.t('Bilder nicht geändert.')); return; }
  status(I18N.t('Bilder werden geändert …'));
  let n = 0;
  try {
    const byDoc = new Map();
    for (const [p, m] of todo) { const d = docOf(p); if (!byDoc.has(d)) byDoc.set(d, []); byDoc.get(d).push([p.pageIdx, [...m].map(asChange(p)).filter(Boolean)]); }
    for (const [d, pagesOf] of byDoc) {
      const lib2 = await plainLib(d.base || d.bytes); let k = 0;
      for (const [pi, ch] of pagesOf) k += await PdfBild.editPage(PDFLib, lib2, lib2.getPage(pi), ch);
      if (!k) continue;
      const bytes = await lib2.save();
      if (!d.imgOrig) d.imgOrig = { base: d.base, filled: d.filled, js: d.js };   // „Ursprüngliche Bilder wiederherstellen“
      d.base = bytes; n += k;
      if (d.fields?.length) await applyForm(d);
      else { d.filled = bytes; d.lib = null; d.js = await openPdf(bytes.slice()); for (const q of state.pages) if (q.kind === 'pdf' && docOf(q) === d) { await renderPdfPreview(q); q.thumbL = null; } }
    }
  } catch (e) { noteError?.(e, 'Bilder bearbeiten'); return status(I18N.t(`Bilder konnten nicht geändert werden: ${e.message}`)); }
  state.dirty = true; renderThumbs(); renderStage(); if (state.view === 'grid') renderGrid();
  status(I18N.t(`${n} Objekt(e) geändert – alles andere auf der Seite ist unverändert. Zurück: „Bilder und Grafiken bearbeiten“ → „Ursprüngliche Bilder wiederherstellen“.`));
}
window.imageEdit = imageEdit;
$('#btnImgEdit').onclick = () => imageEdit();

/* ---------- Vorabprüfung (js/preflight.js): beA/Gericht, ePA, barrierefrei (BITV), Archiv (GoBD) ----------
   Geprüft wird die Datei, wie sie gespeichert würde: das unveränderte Original oder – nach Änderungen – die neu erzeugte PDF. */
let pfLast = null;
async function preflightBytes() {
  const o = untouchedOriginal(state.pages) || einvOriginal(state.pages);
  return o ? o.slice() : await buildPdf(state.pages, state.meta, { noOcr: true, onPage: () => {} });
}
const pfInfo = name => ({ name, pages: state.pages.length, textPages: state.pages.filter(p => p.native || p.ocr?.text?.trim()).length, title: state.meta?.subject || '', einvoice: !!state.einv, person: window.bwgPerson?.() || '' });
function preflightShow(res, name, after = false) {
  const profile = res.profile; pfLast = { res, name };
  $('#pfList').innerHTML = res.items.map(x => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'bad' : 'info'}"><span class="st" aria-hidden="true">${x.ok === true ? '✓' : x.ok === false ? '✗' : 'i'}</span><span><b>${esc(I18N.t(x.title))}</b><span class="sr-only">: ${x.ok === true ? I18N.t('erfüllt') : x.ok === false ? I18N.t('nicht erfüllt') : I18N.t('Hinweis')}</span>${x.detail ? `<small>${esc(I18N.t(x.detail))}</small>` : ''}</span></li>`).join('');
  const bad = res.items.filter(x => x.ok === false).length, hint = res.items.filter(x => x.ok === null).length, h = hint ? ' ' + I18N.t(`${hint} Hinweis(e).`) : '';
  $('#pfSum').textContent = (after ? I18N.t(`Gespeichert als „${name}“ und erneut geprüft: `) : '') + (bad ? I18N.t(`${bad} Fehler – vor dem Versand beheben.`) : I18N.t('Keine Fehler gefunden.')) + h;
  // beA: „beA-tauglich speichern“ immer anbieten (wie früher im Dialog „Für beA prüfen“), sonst nur bei Fehlern
  // Druckerei: beheben lassen sich nur fehlende Schriften (PDF/A bettet alle ein) – grobe Bilder oder fehlender Beschnitt nicht
  $('#pfFix').hidden = after || (profile === 'druck' ? !res.items.some(x => x.ok === false && x.title === 'Alle Schriften eingebettet') : (!bad && !(profile === 'bitv' && hint) && profile !== 'bea'));
  $('#pfFix').textContent = I18N.t(!bad && profile === 'bea' ? 'beA-tauglich speichern' : 'Automatisch beheben');
  $('#pfBasis').textContent = I18N.t('Grundlage: ' + Preflight.PROFILES[profile].basis + '. Kurzprüfung der häufigsten Ablehnungsgründe – ersetzt keine vollständige Validierung.');
}
async function preflightRun() {
  await window.lateReady();   // Preflight im späten Bündel
  const profile = $('#pfProfile').value; LS.set('pfProfile', profile);
  $('#pfList').innerHTML = ''; $('#pfBasis').textContent = ''; $('#pfFix').hidden = true;
  try {
    // erst die Texterkennung abwarten – sonst meldet die Prüfung „ohne Text“, obwohl der Text gleich da ist
    const todo = state.pages.filter(p => p.kind === 'image' && !p.ocr && !p.blank && !p.photo);
    if (todo.length) { $('#pfSum').textContent = I18N.t('Texterkennung läuft …'); await waitForOcr(todo); }
    $('#pfSum').textContent = I18N.t('Prüfe …');
    $('#pfNameRow').hidden = profile !== 'bea';
    const name = pfName(profile), res = await Preflight.run(profile, await preflightBytes(), pfInfo(name));
    // beA: jede geöffnete Datei auch einzeln (wie früher „Für beA prüfen“) – wichtig, wenn mehrere Dateien unverändert eingereicht werden
    const docs = [...new Set(state.pages.filter(q => q.kind === 'pdf').map(q => q.docIdx))].map(i => state.docs[i]).filter(Boolean);
    if (profile === 'bea' && docs.length > 1) for (const d of docs) {
      const r = await BeaCheck.checkPdf(d.filled || d.bytes, { name: d.name }), bad = r.items.filter(i => i.level !== 'ok');
      if (!bad.length) res.items.push({ ok: true, title: I18N.t(`Einzeldatei „${d.name}“: keine Beanstandung`), detail: '' });
      for (const i of bad) res.items.push({ ok: null, title: I18N.t(`Einzeldatei „${d.name}“: `) + I18N.t(i.text), detail: I18N.t('Nur wichtig, wenn diese Datei unverändert eingereicht wird – „Automatisch beheben“ speichert alles zusammen beA-tauglich.') });
    }
    // Scans und Fotos: werden erst beim Speichern zu PDF/A bzw. PDF/UA (wie früher in „Barrierefreiheit prüfen“ / „PDF/A prüfen“ erklärt)
    if (profile !== 'bea' && state.pages.some(q => q.kind === 'image')) res.items.push({ ok: null, title: I18N.t('Scans und Fotos'), detail: I18N.t('Werden mit „Automatisch beheben“ als PDF/A erzeugt – zugleich barrierefrei nach PDF/UA, mit Texterkennung, Sprache und Titel.') });
    preflightShow(res, name);
  } catch (e) { console.error(e); $('#pfSum').textContent = I18N.t('Prüfung nicht möglich: ') + e.message; }
}
// Dateiname: beA mit eigenem Feld (Vorschlag nach ERVB, änderbar), sonst der Name, unter dem gespeichert würde
const pfName = profile => profile === 'bea' ? (() => { const v = $('#pfName').value.trim() || BeaCheck.checkName(filename()).suggestion; return /\.pdf$/i.test(v) ? v : v + '.pdf'; })() : baseName() + '.pdf';
// profile: optional fest vorgeben (z. B. 'bea'); sonst die letzte Wahl
async function preflightOpen(profile) {
  await window.lateReady();
  closeMenu?.();
  if (!state.pages.length) { status('Zuerst eine PDF oder einen Scan öffnen – dann lässt sie sich prüfen.'); return; }
  const want = typeof profile === 'string' ? profile : LS.get('pfProfile', 'bea'); $('#pfProfile').value = Preflight.PROFILES[want] ? want : 'bea';
  $('#pfName').value = BeaCheck.checkName(filename()).suggestion; $('#pfName').removeAttribute('aria-invalid');
  $('#pfDlg').showModal(); await preflightRun();
}
let pfNameTimer = null;
$('#pfName').oninput = () => {
  const r = BeaCheck.checkName(pfName('bea')); $('#pfName').setAttribute('aria-invalid', String(!r.ok));
  clearTimeout(pfNameTimer); pfNameTimer = setTimeout(preflightRun, 600);
};
$('#btnPreflight').onclick = () => preflightOpen();
$('#pfProfile').onchange = preflightRun;
$('#pfClose').onclick = () => $('#pfDlg').close();
/* Automatisch beheben – im selben Dialog: passende Datei erzeugen (beA-tauglich, PDF/A „Klein“, barrierefrei, PDF/A),
   Speicherort wählen, die gespeicherte Datei sofort erneut prüfen und das Ergebnis hier zeigen */
$('#pfFix').onclick = async () => {
  const p = $('#pfProfile').value, btn = $('#pfFix'); btn.disabled = true;
  try {
    if (p === 'bitv') { await a11yFigures().catch(e => console.warn(e)); await readingOrder({ flow: true }).catch(e => console.warn(e)); }   // Bilder beschreiben, Lesereihenfolge (optional)
    $('#pfSum').textContent = I18N.t('Erzeuge die korrigierte Datei …'); $('#pfList').innerHTML = '';
    const name = p === 'bea' ? (n => n.ok ? pfName('bea') : n.suggestion)(BeaCheck.checkName(pfName('bea'))) : p === 'bewerbung' ? Bewerbung.fileName(window.bwgPerson?.() || '', '', window.ausgabeSprache?.() || 'de') : baseName() + '.pdf';
    if (p === 'bea' || p === 'bewerbung') $('#pfName').value = name;
    // Bewerbung: klein, ohne Kennwort, kein PDF/A nötig (PDF/A bettet Schriften ein und macht die Datei größer)
    let bytes = await buildPdf(state.pages, state.meta, { pdfa: p !== 'bewerbung', bea: p === 'bea', size: p === 'epa' || p === 'bewerbung' ? 'small' : 'balanced', onPage: () => {} });
    if (p === 'epa' && bytes.length > Preflight.EPA_MAX) bytes = await buildPdf(state.pages, state.meta, { pdfa: true, size: 'small', gray: true, onPage: () => {} });   // notfalls Graustufen
    const where = await deliver(bytes, name, 'application/pdf', state.meta, true);
    if (!where) { $('#pfSum').textContent = I18N.t('Speichern abgebrochen.'); btn.disabled = false; return preflightRun(); }
    preflightShow(await Preflight.run(p, bytes, pfInfo(name)), name, true);
    status(I18N.t(`Gespeichert: ${where}`));
  } catch (e) { console.error(e); $('#pfSum').textContent = I18N.t('Beheben nicht möglich: ') + e.message; }
  btn.disabled = false;
};
// Bericht als PDF (Nachweis für Akte bzw. Verfahrensdokumentation)
$('#pfReport').onclick = async () => {
  if (!pfLast) return;
  try {
    const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
    const blocks = Preflight.reportBlocks(pfLast.res, { file: pfLast.name, app: APP.name }).map(b => b.type === 'table' ? { ...b, rows: b.rows.map(r => r.map(c => I18N.t(c))) } : { ...b, text: I18N.t(b.text) });
    const pdf = await TextPdf.build(PDFLib, { blocks, title: I18N.t('Vorabprüfung') + ' – ' + pfLast.name, fonts: { fontkit: fk, regular, bold, mono } });
    const where = await deliver(pdf, pfLast.name.replace(/\.pdf$/i, '') + '_Pruefbericht.pdf', 'application/pdf');
    if (where) status(I18N.t(`Prüfbericht gespeichert: ${where}`));
  } catch (e) { console.error(e); status(`Bericht nicht möglich: ${e.message}`); }
};

// „Briefdaten eingeben …“: eingeklappte Briefdaten für dieses Dokument aufklappen
$('#metaShow').onclick = () => { state.metaShown = true; renderSide(); $('#m-date').focus(); };

/* ---------- Aufgabenleiste (Usability-Gutachten: Anleitungen nicht nur in der Statuszeile) ----------
   Nach einer Kachel-Aufgabe steht über der Seite, was jetzt zu tun ist – mit passendem Hilfsknopf und „Fertig & speichern“. */
// Vorder- und Rückseiten aus zwei Dateien mischen, etwa nach dem Scannen ohne Duplex. Rechnet immer vom Original aus, Umdrehen ist also wiederholbar.
window.zipperPages = rev => {
  // Aufbereitete Scan-Seiten sind Bilder ohne docIdx/pageIdx, ihre Herkunft steht in der Bezeichnung („vorn.pdf S. 2“)
  const src = p => { const s = p.kind === 'pdf' ? null : /^(.*) S\. (\d+)/.exec(p.label || ''); return s ? [s[1], +s[2]] : [p.docIdx, p.pageIdx]; };
  const m = new Map();
  for (const p of state.pages) { const k = src(p)[0]; if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
  const groups = [...m.values()].map(g => g.sort((a, b) => src(a)[1] - src(b)[1]));
  if (groups.length < 2) return status('Bitte eine zweite PDF hinzufügen, zum Beispiel die Rückseiten.');
  if (rev) groups.at(-1).reverse();
  state.pages = Tools.interleave(groups); state.zipRev = !!rev; state.dirty = true; refresh();
  status(`${groups.length} Dateien abwechselnd zusammengefügt, ${state.pages.length} Seiten. Vorschau prüfen, dann „Speichern“.`);
};
const TASKS = {
  zipper: { text: 'Abwechselnd zusammenfügen: Stehen die Rückseiten falsch herum, die zweite Datei umdrehen.', help: ['Zweite Datei umdrehen', () => window.zipperPages(!state.zipRev)] },
  mergesmall: { text: 'Zusammenfügen und verkleinern: Reihenfolge per Ziehen ändern, dann „Fertig“ – die Datei wird klein gespeichert.', help: ['Weitere Dateien hinzufügen', () => $('#fileIn').click()] },
  bewerbung: { text: 'Bewerbungsmappe: Anschreiben, Lebenslauf und Anlagen sind geordnet, jeder Teil hat ein Lesezeichen. Reihenfolge per Ziehen ändern, dann „Fertig“ – die Datei wird klein und mit passendem Namen gespeichert.', help: ['In die Bewerbungsliste eintragen', () => window.bwgOpen({ arbeitgeber: state.bwg?.firma || '', stelle: state.bwg?.stelle || '', art: 'Online-Portal' })] },
  merge: { text: 'Zusammenfügen: Reihenfolge per Ziehen ändern – weitere Dateien lassen sich hinzufügen.', help: ['Weitere Dateien hinzufügen', () => $('#fileIn').click()] },
  organize: { text: 'Seiten organisieren: anklicken (Strg/Umschalt für mehrere), ziehen, drehen oder löschen.' },
  img2pdf: { text: 'Bilder in PDF: Reihenfolge prüfen – weitere Bilder lassen sich hinzufügen.', help: ['Weitere Bilder hinzufügen', () => $('#fileIn').click()] },
  redact: { text: 'Schwärzen: Bereiche aufziehen. Der Inhalt darunter wird beim Speichern wirklich entfernt.', help: ['Persönliche Daten finden', () => $('#rdAuto').click()] },
  sign: { text: 'Unterschreiben: auf die Stelle klicken, an der die Unterschrift stehen soll.' },
  form: { text: 'Formular: die Felder im Bereich „Formular“ ausfüllen.', help: ['Mit meinen Angaben ausfüllen', () => fpFill()] },
  repair: { text: 'Reparieren: Seiten prüfen – beim Speichern wird die Datei sauber neu geschrieben.' },
};
window.showTask = intent => {
  const t = TASKS[intent], bar = $('#taskBar');
  if (!t || !state.pages.length) { bar.hidden = true; return; }
  $('#taskText').textContent = I18N.t(t.text);
  const h = $('#taskHelp'); h.hidden = !t.help; if (t.help) { h.textContent = I18N.t(t.help[0]); h.onclick = t.help[1]; }
  bar.hidden = false;
};
$('#taskDone').onclick = () => { $('#taskBar').hidden = true; if (state.intent === 'bewerbung') return window.bwgExport(); openExport(state.intent === 'mergesmall' ? { size: 'small' } : undefined); };
$('#taskClose').onclick = () => { $('#taskBar').hidden = true; };
