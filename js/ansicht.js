// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Betrachter-Modus (app-v385): einbetten.html?ansicht=1 – ein Portal derselben Herkunft zeigt ein Dokument an, ohne dass es
   heruntergeladen oder im Browser abgelegt wird (Anlass: Prüfung von Gewerbenachweisen und Ausweiskopien, caller-id.app).

   Protokoll „pdfmy-ansicht“ Version 1 – nur zwischen dem Elternfenster und dem iframe derselben Herkunft:
     PDFMy → Portal  { type: 'pdfmy:bereit', version: 1 }                       beim Start und als Antwort auf { type: 'pdfmy:ping' }
     Portal → PDFMy  { type: 'pdfmy:open-file', name, bytes: ArrayBuffer }      bytes am besten als Transfer übergeben
     PDFMy → Portal  { type: 'pdfmy:geoeffnet', version: 1, name, seiten }      erste Seite ist zu sehen
                     { type: 'pdfmy:gesehen', version: 1, name, seiten }        jede Seite war mindestens zur Hälfte im Bild
                     { type: 'pdfmy:fehler', version: 1, grund }                leer, format, unlesbar (mit Text)
   Angenommen werden PDF und Bilder (JPG, PNG, GIF, WebP, BMP, HEIC, TIFF) – keine Archive, Webseiten oder Office-Dateien.

   Was der Modus abschaltet (js/app.js: VIEW_ONLY): IndexedDB (Absturzschutz, Zuletzt geöffnet, Volltext), localStorage
   (Einstellungen, Leseposition), sessionStorage (Protokoll, Dateinamen), Texterkennung und Bildaufbereitung (Bilder bleiben im Original).
   Hier: Speichern, Drucken, Teilen, Menüs, Werkzeuge, Dialoge, Kontextmenü, Ziehen und alle Tastenkürzel außer Blättern und Zoom.
   Bildschirmfotos lassen sich in keinem Browser verhindern. */
(function (root) {
  'use strict';
  const BAD = /[\\/:*?"<>|\u0000-\u001f]/g;
  const KINDS = [
    { ext: 'pdf', type: 'application/pdf', test: b => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
    { ext: 'jpg', type: 'image/jpeg', test: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { ext: 'png', type: 'image/png', test: b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
    { ext: 'gif', type: 'image/gif', test: b => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
    { ext: 'webp', type: 'image/webp', test: b => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
    { ext: 'bmp', type: 'image/bmp', test: b => b[0] === 0x42 && b[1] === 0x4d },
    { ext: 'heic', type: 'image/heic', test: b => b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && /^(heic|heix|hevc|mif1|msf1|heim|heis)$/.test(String.fromCharCode(b[8], b[9], b[10], b[11])) },
    { ext: 'tif', type: 'image/tiff', test: b => (b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 0x2a) },
  ];
  // Art am Inhalt erkennen, nicht am Namen: Portale liefern Namen ohne oder mit falscher Endung (eingereichte Datei „nachweis“)
  function sniff(u8) {
    let pdf = -1;   // PDF darf etwas Vorlauf haben (bis 1 KB, wie in Adobe Reader)
    for (let i = 0; i < Math.min(1024, u8.length - 4) && pdf < 0; i++) if (u8[i] === 0x25 && u8[i + 1] === 0x50 && u8[i + 2] === 0x44 && u8[i + 3] === 0x46) pdf = i;
    if (pdf >= 0) return KINDS[0];
    return KINDS.find(k => k.test(u8)) || null;
  }
  // Nachricht des Portals prüfen → { name, type, bytes } oder { error }
  function parseOpen(d) {
    if (!d || d.type !== 'pdfmy:open-file') return null;
    if (!(d.bytes instanceof ArrayBuffer) || !d.bytes.byteLength) return { error: 'leer' };
    const kind = sniff(new Uint8Array(d.bytes, 0, Math.min(d.bytes.byteLength, 1100)));
    if (!kind) return { error: 'format' };
    let name = String(d.name || '').replace(BAD, '_').trim().slice(0, 180) || 'Dokument';
    // Endung passend zum Inhalt, damit PDFMy den richtigen Weg nimmt (ein „.pdf“, das ein JPEG ist, öffnet als Bild)
    const ext = (/\.([a-z0-9]{2,5})$/i.exec(name)?.[1] || '').toLowerCase();
    const same = ext === kind.ext || (kind.ext === 'jpg' && ext === 'jpeg') || (kind.ext === 'tif' && ext === 'tiff') || (kind.ext === 'heic' && ext === 'heif');
    if (!same) name += '.' + kind.ext;
    return { name, type: kind.type, bytes: d.bytes };
  }
  // „Gesehen“: jede Seite war mindestens zur Hälfte (der Seite oder des Fensters) im Bild
  function tracker(n) {
    const seen = new Set();
    return { see(i) { if (Number.isInteger(i) && i >= 0 && i < n) seen.add(i); return n > 0 && seen.size === n; }, get count() { return seen.size; }, get all() { return n > 0 && seen.size === n; } };
  }
  const halfVisible = (ratio, visH, elH, rootH) => ratio >= 0.5 || (rootH > 0 && visH >= 0.5 * rootH) || (elH > 0 && visH >= 0.5 * elH);
  // Tasten im Betrachter: 'pass' (Browser/PDFMy dürfen), 'block' (verschlucken) oder eine Aktion
  function keyAction(e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod) return /^(\+|=|-|0)$/.test(e.key) && !e.altKey ? 'pass' : 'block';   // nur Browser-Zoom; Speichern, Drucken, Öffnen, Kopieren gesperrt
    if (e.altKey) return 'block';
    if (e.key === 'Tab') return 'pass';
    if (e.key === 'Enter' || e.key === ' ') return e.inBar ? 'pass' : e.key === ' ' ? 'scroll' : 'block';
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.key)) return 'scroll';
    if (e.key === 'PageDown') return 'next';
    if (e.key === 'PageUp') return 'prev';
    if (e.key === 'Home') return 'first';
    if (e.key === 'End') return 'last';
    if (e.key === '+') return 'zoomIn';
    if (e.key === '-') return 'zoomOut';
    if (e.key === '0') return 'fit';   // app-v388: ganze Seite
    return 'block';
  }
  const api = { sniff, parseOpen, tracker, halfVisible, keyAction, VERSION: 1 };
  root.Ansicht = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined' || typeof VIEW_ONLY === 'undefined' || !VIEW_ONLY) return;

  /* ---------- Browser: Betrachter aufbauen ---------- */
  const T = s => (root.I18N ? I18N.t(s) : s);
  const parent = root.parent !== root ? root.parent : null;
  const tell = msg => { try { parent?.postMessage({ version: 1, ...msg }, location.origin); } catch {} };
  const bar = document.createElement('div');
  bar.id = 'ansBar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', T('Dokument ansehen'));
  bar.innerHTML = '<span id="ansName" class="ans-name" translate="no"></span><span id="ansMsg" class="ans-msg" role="status" aria-live="polite"></span>' +
    '<span class="ans-btns"><button type="button" id="ansPrev"></button><span id="ansPage" class="ans-page" aria-live="polite"></span><button type="button" id="ansNext"></button>' +
    '<button type="button" id="ansOut">−</button><button type="button" id="ansIn">+</button><button type="button" id="ansFit">⤢</button><button type="button" id="ansRot">↻</button></span>';
  document.body.prepend(bar);
  const $a = s => document.getElementById(s);
  for (const [id, label, sym] of [['ansPrev', 'Vorherige Seite', '‹'], ['ansNext', 'Nächste Seite', '›'], ['ansOut', 'Ansicht verkleinern', '−'], ['ansIn', 'Ansicht vergrößern', '+'], ['ansFit', 'Ganze Seite (Taste 0)', '⤢'], ['ansRot', 'Seite drehen', '↻']]) {
    const b = $a(id); b.textContent = sym; b.title = T(label); b.setAttribute('aria-label', T(label));
  }
  const say = s => { $a('ansMsg').textContent = s ? T(s) : ''; };
  say('Warte auf das Dokument …');

  // Nichts darf ein Fenster, einen Dialog oder eine Rückfrage öffnen (Speichern, Teilen, Willkommen, Passwort …)
  try { HTMLDialogElement.prototype.showModal = function () {}; HTMLDialogElement.prototype.show = function () {}; } catch {}
  root.alert = () => {}; root.confirm = () => false; root.prompt = () => null; root.open = () => null; root.print = () => {};
  for (const ev of ['contextmenu', 'dragstart', 'drop', 'dragover', 'paste', 'copy', 'cut']) addEventListener(ev, e => { e.preventDefault(); e.stopImmediatePropagation(); }, true);

  let name = '', pages = 0, track = tracker(0), sentSeen = false, opening = false;
  const go = i => { if (!state.pages.length) return; state.sel = Math.max(0, Math.min(state.pages.length - 1, i)); refresh(); };
  const zoom = f => { if (!state.pages.length) return; state.zoom = Math.max(0.4, Math.min(3, state.zoom * f)); renderStage(); };
  const showPage = () => {
    const n = state.pages.length;
    $a('ansPage').textContent = n ? T(`Seite ${state.sel + 1} von ${n}`) : '';
    $a('ansPrev').disabled = !n || state.sel <= 0; $a('ansNext').disabled = !n || state.sel >= n - 1;
    for (const id of ['ansOut', 'ansIn', 'ansFit', 'ansRot']) $a(id).disabled = !n;
  };
  $a('ansPrev').onclick = () => go(state.sel - 1);
  $a('ansNext').onclick = () => go(state.sel + 1);
  $a('ansIn').onclick = () => zoom(1.25);
  $a('ansOut').onclick = () => zoom(1 / 1.25);
  const fit = () => { if (!state.pages.length) return; state.zoom = 1; renderStage(); };
  $a('ansFit').onclick = fit;
  $a('ansRot').onclick = async () => { const p = state.pages[state.sel]; if (!p) return; await rotatePage(p, 90); state.dirty = false; refresh(); };   // nur die Anzeige – gespeichert wird nichts
  // Tasten (von js/app.js früh abgefangen, damit kein Kürzel der App zum Zug kommt)
  root.ansichtKey = e => {
    const a = keyAction(Object.assign({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey }, { inBar: !!e.target?.closest?.('#ansBar') }));
    if (a === 'pass') return;
    if (a === 'scroll') { e.stopImmediatePropagation(); return; }   // der Browser scrollt die Seitenansicht selbst
    e.preventDefault(); e.stopImmediatePropagation();
    if (a === 'next') go(state.sel + 1); else if (a === 'prev') go(state.sel - 1);
    else if (a === 'first') go(0); else if (a === 'last') go(state.pages.length - 1);
    else if (a === 'zoomIn') zoom(1.25); else if (a === 'zoomOut') zoom(1 / 1.25); else if (a === 'fit') fit();
  };

  // Sichtbarkeit der Seiten beobachten (aktive Seite #stage und die übrigen Seiten der fortlaufenden Ansicht)
  const viewer = document.getElementById('viewer');
  const seeIdx = el => el.id === 'stage' ? state.sel : +el.dataset.i;
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting && halfVisible(e.intersectionRatio, e.intersectionRect.height, e.boundingClientRect.height, e.rootBounds?.height || viewer.clientHeight)) track.see(seeIdx(e.target));
    checkSeen();
  }, { root: viewer, threshold: [0, 0.25, 0.5, 0.75, 1] });
  const watch = () => { io.disconnect(); for (const el of viewer.querySelectorAll('#stage, .flowpage')) io.observe(el); };
  new MutationObserver(() => { watch(); showPage(); }).observe(document.getElementById('flow'), { childList: true, subtree: true });
  function checkSeen() {
    if (!sentSeen && pages && track.all) { sentSeen = true; tell({ type: 'pdfmy:gesehen', name, seiten: pages }); }
  }
  // Die aktive Seite gilt als gesehen, sobald sie angezeigt wird (wie bei Unterschriftsanfragen) – sofern sie zur Hälfte im Bild ist
  const prevSeen = root.reqSeenPage;
  root.reqSeenPage = p => { prevSeen?.(p); showPage(); requestAnimationFrame(() => { const st = document.getElementById('stage'); if (st && !st.hidden) { io.unobserve(st); io.observe(st); } }); };

  async function open(d) {
    const r = parseOpen(d);
    if (!r) return;
    if (r.error) { say(r.error === 'leer' ? 'Die Datei ist leer.' : 'Dieses Format kann PDFMy hier nicht anzeigen (nur PDF und Bilder).'); return tell({ type: 'pdfmy:fehler', grund: r.error }); }
    if (opening) return tell({ type: 'pdfmy:fehler', grund: 'beschaeftigt' });
    opening = true; sentSeen = false; pages = 0; track = tracker(0);
    try {
      resetDoc(); state.zoom = 1;
      name = r.name; $a('ansName').textContent = name; say('Dokument wird geöffnet …');
      await importFiles([new File([r.bytes], r.name, { type: r.type })]);
      state.dirty = false;
      pages = state.pages.length;
      if (!pages) { const why = document.getElementById('msg')?.textContent || ''; say('Das Dokument lässt sich nicht öffnen.'); return tell({ type: 'pdfmy:fehler', grund: 'unlesbar' + (why ? ': ' + why : '') }); }
      state.sel = 0; refresh(); say(''); showPage();
      track = tracker(pages);
      tell({ type: 'pdfmy:geoeffnet', name, seiten: pages });
      requestAnimationFrame(() => { watch(); });
    } catch (err) {
      say('Das Dokument lässt sich nicht öffnen.');
      tell({ type: 'pdfmy:fehler', grund: 'unlesbar: ' + String(err?.message || err) });
    } finally { opening = false; }
  }
  addEventListener('message', e => {
    // nur das Elternfenster derselben Herkunft (wie die Gastgeber-Schnittstelle in js/app.js)
    if (e.origin !== location.origin || !parent || e.source !== parent) return;
    const d = e.data;
    if (d?.type === 'pdfmy:ping') return tell({ type: 'pdfmy:bereit' });
    if (d?.type === 'pdfmy:open-file') open(d);
    // app-v388: Portal nimmt das Dokument nach dem Prüfen aus dem Speicher (Seitenbilder, Bytes) – Antwort „pdfmy:geschlossen“
    if (d?.type === 'pdfmy:close' && !opening) { resetDoc(); refresh(); name = ''; pages = 0; track = tracker(0); sentSeen = false; $a('ansName').textContent = ''; showPage(); say('Warte auf das Dokument …'); tell({ type: 'pdfmy:geschlossen' }); }
  });
  showPage();
  tell({ type: 'pdfmy:bereit' });
})(typeof self !== 'undefined' ? self : this);
