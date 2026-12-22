// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Service Worker: hält App, Bibliotheken und OCR-Daten offline vor.
   App-Dateien (CORE) und vendor/: Offline-Speicher zuerst – die App startet sofort, auch ohne Netz (app-v229); Updates kommen über
   eine geänderte sw.js. Übrige Dateien: zuerst Netz mit 4-s-Zeitlimit, sonst Offline-Speicher.
   Updates laden nur geänderte Dateien (Update-Strategie, KONZEPT.md): Der Offline-Speicher bleibt über Versionen bestehen; beim
   Installieren wird jede gespeicherte Datei mit ihrer Prüfsumme in pruefsummen.json verglichen und nur bei Abweichung neu geladen.
   Bei 100.000 Nutzern spart das je Veröffentlichung Terabytes (vorher: alle ~18 MB je Gerät bei jeder neuen VERSION). */
const VERSION = 'app-v412';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'js/app.js', 'js/config.js', 'js/i18n.js', 'js/bea.js', 'js/letter.js', 'js/fristen.js', 'js/formdaten.js', 'js/kommentare.js', 'js/schwaerzen.js', 'js/qrstempel.js', 'js/qr.js', 'js/patchcode.js', 'js/formdetect.js', 'js/formcalc.js', 'js/formprofile.js', 'js/reflow.js', 'js/pdfbild.js', 'js/fragen.js', 'js/zuwendung.js', 'js/vereinsvorlagen.js', 'js/kassenbericht.js', 'js/sepalastschrift.js', 'js/versammlung.js', 'js/beitrag.js', 'js/bewerbung.js', 'js/land.js', 'js/qrrechnung.js','js/preflight.js', 'js/hotfolder.js', 'js/a11ycheck.js', 'js/bank.js', 'js/pdfsign.js', 'js/pdfcrypt.js', 'js/sigreq.js', 'js/sigqr.js', 'js/pdfinc.js', 'js/layout.js', 'js/textpdf.js', 'js/glyphless.js', 'js/office.js', 'js/pdfacheck.js', 'js/pptx.js', 'js/slides.js', 'js/pdfverify.js', 'js/docdetect.js', 'js/imaging.js', 'js/compactw.js', 'js/scanw.js', 'js/camera.js', 'js/camw.js', 'js/scanplus.js', 'js/ansicht.js', 'js/tools.js', 'js/journal.js', 'js/einvoice.js', 'js/einvoice-out.js', 'js/email.js', 'js/pro.js', 'js/laden.js',
  'icons/mentor-192.png', 'icons/mentor-512.png', 'icons/mentor-group.png', 'icons/app-192.png', 'icons/badge-96.png'];
const VENDOR = ['vendor/pdf-lib.min.js', 'vendor/fontkit.umd.min.js', 'vendor/pdfjs/loader.js', 'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js', 'vendor/pdfjs/wasm/openjpeg.wasm', 'vendor/pdfjs/wasm/jbig2.wasm', 'vendor/pdfjs/wasm/qcms_bg.wasm',
  'vendor/tesseract/tesseract.min.js', 'vendor/tesseract/worker.min.js', 'vendor/DejaVuSans.ttf', 'vendor/dejavu/DejaVuSerif.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/sRGB.icc', 'vendor/pdf-lib-crypt.min.js', 'vendor/qrcode.js', 'vendor/jsqr.js', 'vendor/utif/UTIF.js', 'vendor/utif/pako_inflate.min.js',
  'vendor/tesseract/core/tesseract-core-simd-lstm.wasm.js', 'vendor/tesseract/core/tesseract-core-lstm.wasm.js'];
// Sprachdaten der Texterkennung (*.traineddata.gz) gehören NICHT in CORE/VENDOR (Leitplanke 8, KONZEPT.md; Anlass Sperre im Kanton
// Thurgau 14.12.2026): Webfilter in Behörden und Firmen werten eine Binärdatei beim ersten Besuch als ungefragten Download. Sie lädt
// beim ersten Erkennen (vendor/-Abruf unten speichert sie) und danach über den Offline-Vorrat (Nachricht pdfmy:offline, langs).


const STORE = 'pdfmy-dateien';   // dauerhafter Offline-Speicher (nicht je VERSION)
const STAGE = 'pdfmy-neu-' + VERSION;   // geänderte Dateien einer neuen Fassung – erst beim Aktivieren in STORE übernommen (abgebrochene Installation lässt STORE unberührt)
const NOCACHE = /(^|\/)(pruefsummen\.(json|txt)|sw\.js)$/;   // nie zwischenspeichern – sonst vergliche ein Gerät offline mit alten Prüfsummen
const BASE = new URL('./', self.location).href;
const rel = url => { const u = new URL(url, BASE); u.search = ''; const r = u.href.startsWith(BASE) ? u.href.slice(BASE.length) : null; return r === '' ? 'index.html' : r; };
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const shaOf = async res => hex(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));

// Prüfsummen der veröffentlichten Fassung (Web-Version: pruefsummen.json; lokale Ausgabe ohne Liste → alles neu laden wie bisher)
async function published() {
  try { const r = await fetch('pruefsummen.json', { cache: 'reload' }); if (r.ok) return (await r.json()).dateien || null; } catch {}
  return null;
}
// Abruf am HTTP-Cache vorbei, mit Wiederholung (Mobilfunk) → Antwort oder null
// want: erwartete Prüfsumme – eine abweichende Datei (z. B. mitten im Hochladen einer neuen Fassung erwischt) gilt als nicht geladen
async function fetchRetry(f, tries = 3, want = null) {
  for (let i = 0; i < tries; i++) {
    try { const res = await fetch(new Request(f, { cache: 'reload' })); if (res.ok && (!want || await shaOf(res) === want)) return res; if (res.status === 404) return null; } catch {}
    await new Promise(r => setTimeout(r, 800 * (i + 1)));
  }
  return null;
}
/* Weitere Dateien für den Offline-Betrieb, die nicht beim Installieren, sondern danach im Hintergrund geladen werden (Seite fragt an):
   klein und wichtig (iPhone-Fotos HEIC, Schriften der Unterschrift und Oberfläche, Verschlüsselung) immer; die großen Schriften für
   Word-Import und „Text ändern“ (~10 MB) nur im WLAN bzw. ohne Datensparmodus. Dazu die OCR-Sprache der Oberfläche. */
const EXTRA = ['vendor/libheif/libheif.js', 'vendor/libheif/libheif.wasm', 'vendor/forge.min.js',
  'vendor/fonts/bricolage-grotesque-latin-standard-normal.woff2', 'vendor/fonts/instrument-sans-latin-wght-normal.woff2', 'vendor/fonts/ibm-plex-mono-latin-400-normal.woff2', 'vendor/fonts/ibm-plex-mono-latin-500-normal.woff2',
  ...['allura', 'caveat', 'dancing-script', 'great-vibes', 'homemade-apple'].map(n => `vendor/fonts/sign/${n}.woff2`),
  'hilfe.html', 'einbetten.html'];   // einbetten.html: Teams/Portale auch offline (U29); Hilfe auch offline, ohne vorher besucht worden zu sein (app-v388); die Sprachfassung kommt über d.ui dazu
const HEAVY = [...['Sans-Oblique', 'Sans-BoldOblique', 'SansMono', 'Serif-Bold', 'Serif-Italic', 'Serif-BoldItalic'].map(n => `vendor/dejavu/DejaVu${n}.ttf`),
  ...['Caladea', 'LiberationMono', 'LiberationSans', 'LiberationSerif', 'PDFMySansC'].flatMap(f => ['Regular', 'Bold', 'Italic', 'BoldItalic'].map(s => `vendor/fonts/metric/${f}-${s}.ttf`))];
// Offline-Stand prüfen und fehlende Dateien nachladen: { want: [...], load: true|false } → { missing: [...], total }
async function ensure(list, load) {
  const store = await caches.open(STORE), missing = [];
  for (const f of list) {
    if (await store.match(new Request(f), { ignoreSearch: true })) continue;
    const res = load ? await fetchRetry(f, 2) : null;
    if (res) await store.put(new Request(f), res); else if (!/hilfe\.html$/.test(f)) missing.push(f);   // Hilfe: optional (fehlt im Selbstbetrieb-Paket)
  }
  return { missing, total: list.length };
}
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'pdfmy:offline') return;
  const langs = (Array.isArray(d.langs) ? d.langs : []).filter(l => /^[a-z_]{3,8}$/.test(l)).map(l => `vendor/tesseract/lang/${l}.traineddata.gz`);
  const ui = /^[a-z]{2,3}(-[A-Z]{2})?$/.test(d.ui || '') && d.ui !== 'de' ? [`i18n/${d.ui}.json`, `${d.ui}/hilfe.html`] : [];   // Wörterbuch und Hilfe der Oberflächensprache
  // d.cjk: Schrift für Chinesisch/Japanisch/Koreanisch (Dialog „Offline-Vorrat“, js/app.js) – sonst nur bei Bedarf geladen
  const base = [...CORE, ...VENDOR], more = [...EXTRA, ...langs, ...ui, ...(d.heavy ? HEAVY : []), ...(d.cjk ? ['vendor/cjk/PDFMyCJK-Regular.ttf.gz'] : [])];
  e.waitUntil((async () => {
    const core = await ensure(base, true), extra = await ensure(more, d.load !== false);
    e.source?.postMessage({ type: 'pdfmy:offline', id: d.id, ready: !core.missing.length, coreMissing: core.missing.length, extraMissing: extra.missing.length, heavy: !!d.heavy });
  })());
});
// Gespeicherte Antwort zu einer Datei – im dauerhaften Speicher oder in einem alten Speicher je VERSION (Übergang)
async function stored(req) {
  for (const name of [STORE, ...(await caches.keys()).filter(k => k !== STORE && !k.startsWith('pdfmy-neu-'))]) {
    const hit = await (await caches.open(name)).match(req, { ignoreSearch: true });
    if (hit) return hit;
  }
  return null;
}

// Klick auf die Fristen-Mitteilung (js/pro.js remindDeadlines): offenes PDFMy-Fenster nach vorn und Frist zeigen, sonst PDFMy mit ?frist= öffnen
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data?.frist;
  e.waitUntil((async () => {
    const win = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => new URL(c.url).pathname.startsWith(new URL(self.registration.scope).pathname) && !/einbetten|hilfe/.test(c.url));
    if (win) { await win.focus().catch(() => {}); if (id != null) win.postMessage({ type: 'pdfmy:frist', id }); return; }
    await self.clients.openWindow('./' + (id != null ? '?frist=' + encodeURIComponent(id) : ''));
  })());
});

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('pdfmy-neu-') && k !== STAGE) await caches.delete(k);   // Reste abgebrochener Installationen
    const sums = await published(), stage = await caches.open(STAGE), store = await caches.open(STORE);
    let kept = 0, loaded = 0;
    // Pflichtdateien: unverändert behalten, geändert oder fehlend neu laden (in den Zwischenspeicher). 'reload' umgeht den HTTP-Cache.
    // App-Dateien (CORE) sind Pflicht – fehlt eine, bleibt die bisherige Fassung aktiv. Bibliotheken (VENDOR) mit Wiederholung;
    // scheitert eine trotzdem (schwaches Mobilfunknetz), installiert die Fassung dennoch – die Datei lädt die Seite später nach (ensure).
    let missed = 0;
    await Promise.all([...CORE, ...VENDOR].map(async f => {
      const req = new Request(f), want = sums?.[rel(req.url)], have = want && await stored(req);
      if (have && await shaOf(have) === want) { if (!await store.match(req, { ignoreSearch: true })) await stage.put(req, have); kept++; return; }   // aus altem Speicher je VERSION übernehmen
      const res = await fetchRetry(f, 3, want);
      if (!res) { if (CORE.includes(f)) throw new Error(`${f}: nicht ladbar oder Prüfsumme falsch`); missed++; return; }
      await stage.put(req, res); loaded++;
    }));
    // Zur Laufzeit gespeicherte Dateien (z. B. weitere OCR-Sprachen): veraltete merken – beim Aktivieren entfernt, bei Bedarf neu geladen
    const stale = [];
    if (sums) for (const req of await store.keys()) {
      const r = rel(req.url), want = r && sums[r];
      if (want && !CORE.includes(r) && !VENDOR.includes(r)) { const hit = await store.match(req); if (!hit || await shaOf(hit) !== want) stale.push(req.url); }
    }
    else for (const req of await store.keys()) if (/^i18n\/[A-Za-z-]+\.json$/.test(rel(req.url) || '')) stale.push(req.url);   // ohne Prüfsummen (lokale Ausgabe): Wörterbücher neu laden
    await stage.put('__veraltet__', new Response(JSON.stringify(stale)));
    console.info(`PDFMy ${VERSION}: ${loaded} Datei(en) geladen, ${kept} unverändert übernommen${missed ? `, ${missed} später` : ''}`);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // neue Fassung übernehmen: Zwischenspeicher → dauerhafter Speicher, veraltete Laufzeit-Dateien entfernen
    const store = await caches.open(STORE);
    if (await caches.has(STAGE)) {
      const stage = await caches.open(STAGE);
      for (const req of await stage.keys()) {
        if (req.url.endsWith('/__veraltet__')) { for (const u of await (await stage.match(req)).json()) await store.delete(u); continue; }
        await store.put(req, await stage.match(req));
      }
    }
    await store.put('__version__', new Response(VERSION));   // Stand der aktiven Fassung für die Versionsanzeige der App
    // alte Speicher je VERSION und Zwischenspeicher entfernen
    for (const k of await caches.keys()) if (k !== STORE && k !== SHARE) await caches.delete(k);   // geteilte Dateien (Android) bleiben, bis die App sie übernommen hat
    await self.clients.claim();
  })());
});
/* Android „Teilen“ / „Öffnen mit → PDFMy“ (share_target im Manifest): Die installierte App bekommt die Datei per POST an ./teilen.
   Der Service Worker legt sie nur kurz im Gerätespeicher ab (SHARE) und öffnet die App; die App übernimmt sie und löscht den Speicher.
   Die Datei geht nie an den Server – die Anfrage beantwortet der Service Worker selbst. */
const SHARE = 'pdfmy-teilen';
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'POST' || u.origin !== location.origin || !u.pathname.endsWith('/teilen')) return;
  // Ein echtes „Teilen“ vom Handy hat keine Herkunftsseite (oder eine App-Herkunft wie android-app://…); ein Formular einer fremden
  // Website hat eine http(s)-Herkunft – nur das abweisen (app-v324: vorher wurde jede fremde Herkunft abgewiesen, auch Apps)
  const ref = e.request.referrer, back = (grund, inhalt = '') => Response.redirect(new URL(`./?geteilt=0&grund=${grund}${inhalt ? '&inhalt=' + encodeURIComponent(inhalt) : ''}`, BASE).href, 303);
  let fremd = false; try { const r = ref && ref !== 'about:client' ? new URL(ref) : null; fremd = !!r && /^https?:$/.test(r.protocol) && r.origin !== location.origin; } catch { fremd = false; }
  if (fremd) { e.respondWith(back('fremd')); return; }
  e.respondWith((async () => {
    try {
      const fd = await e.request.formData(), files = fd.getAll('dateien').filter(f => f && typeof f !== 'string' && f.size);
      if (!files.length) {   // Grund für die App (ohne Inhalte – nur welche Felder ankamen), z. B. Link statt Datei geteilt
        const da = [...new Set([...fd.entries()].filter(([, v]) => typeof v === 'string' ? v.trim() : v?.size >= 0).map(([k, v]) => typeof v === 'string' ? k : `${k}(${v.size} B, ${v.type || '?'})`))].join(',').slice(0, 120);
        return back(['text', 'url', 'title'].some(k => (fd.get(k) || '').trim?.()) ? 'text' : 'leer', da);
      }
      const c = await caches.open(SHARE);
      for (const k of await c.keys()) await c.delete(k);
      for (const [i, f] of files.entries()) await c.put(new Request(`__teilen__/${i}`), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'Datei') } }));
      return Response.redirect(new URL(`./?geteilt=${files.length}`, BASE).href, 303);
    } catch (err) { return back('fehler', String(err?.name || 'Fehler').slice(0, 40)); }
  })());
});
const fromStore = req => caches.open(STORE).then(c => c.match(req, { ignoreSearch: true }));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/download/')) return;   // Downloads direkt vom Server, nicht im Offline-Speicher ablegen
  // Dynamische Antworten (melden.php: Stand mit Zugangs-Token, Formular-Zeichen) nie abfangen und nie speichern – sonst lieferte der
  // Rückfall nach 4 s wegen ignoreSearch die Antwort einer anderen Meldung (S46/S47, app-v402)
  if (/\.php$/i.test(url.pathname)) return;
  if (url.pathname.includes('/vendor/')) {
    // am HTTP-Cache vorbei (Bibliotheken haben 30 Tage max-age ohne Versionsnamen – sonst käme nach einem Update evtl. die alte Fassung)
    e.respondWith(fromStore(e.request).then(hit => hit || fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(STORE).then(c => c.put(e.request, copy)); }
      return res;
    })));
  } else {
    /* Schnellstart (07.11.2026): Die App selbst (CORE: index.html und js/…) kommt sofort aus dem Gerätespeicher – wie eine installierte
       App. Vorher ging jede Datei zuerst ans Netz, ohne Zeitlimit: Im WLAN ohne Internet oder bei schwachem Mobilfunk wartete der Start,
       bis das Netz aufgab, und die App startete nicht. Aktuell bleibt sie trotzdem: Jede Veröffentlichung ändert sw.js, der Browser
       prüft sw.js bei jedem Start, lädt die neue Fassung im Hintergrund vollständig und geprüft (Prüfsummen) und meldet „aktualisiert“. */
    const r = rel(e.request.url), nav = e.request.mode === 'navigate';
    // Aufruf aus mysupermail.app oder Nextcloud (?quelle=…): Seite vom Server holen – nur dessen Antwort lässt das öffnende Fenster
    // verbunden (kein COOP same-origin); die gespeicherte index.html trägt COOP same-origin und würde die Übergabe trennen (app-v256)
    if (nav && /(^|&)quelle=(mysupermail|nextcloud|onlyoffice)(&|$)/.test(url.search.slice(1))) {
      e.respondWith(fetch(e.request).catch(() => fromStore(new Request(new URL('index.html', BASE).href)).then(hit => hit || Response.error())));
      return;
    }
    // Wörterbücher der Oberflächensprache ebenso (09.11.2026): vorher bei hängendem Netz 2,8 s leere Seite, dann deutsch, nach 4,3 s
    // übersetzt. Aktuell bleiben sie trotzdem – beim Installieren einer neuen Fassung prüft der Service Worker jede gespeicherte Datei
    // gegen pruefsummen.json und entfernt veraltete beim Aktivieren; dann lädt die App das neue Wörterbuch frisch.
    if (r && (CORE.includes(r) || /^i18n\/[A-Za-z-]+\.json$/.test(r)) && !NOCACHE.test(url.pathname)) {
      e.respondWith(fromStore(new Request(new URL(r, BASE).href)).then(hit => hit ? (hit.redirected ? new Response(hit.body, hit) : hit) : fresh(e.request, url, nav)));
      return;
    }
    e.respondWith(fresh(e.request, url, nav));
  }
});
// Übrige Dateien (Wörterbücher, Hilfe, Bilder): frisch vom Server (am HTTP-Cache vorbei, „304“ bei unveränderter Datei). Antwortet das
// Netz nicht binnen 4 s und liegt die Datei im Gerät, gilt die gespeicherte – ein hängendes Netz hält die App nicht mehr auf.
function fresh(req, url, nav) {
  // Hilfe offline: fehlt die Sprachfassung, die deutsche Hilfe statt der App zeigen
  const offline = () => fromStore(req).then(hit => hit || (nav && /hilfe\.html$/.test(url.pathname) ? fromStore(new Request(new URL('hilfe.html', BASE).href)) : null))
    .then(hit => hit || (nav ? fromStore(new Request(new URL('index.html', BASE).href)) : null))
    .then(hit => hit || new Response('Offline – nicht im Gerätespeicher', { status: 504, headers: { 'content-type': 'text/plain; charset=utf-8' } }));
  return new Promise(resolve => {
    let done = false; const fin = res => { if (!done) { done = true; resolve(res); } };
    (nav ? fetch(req) : fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
      if (res.ok && !NOCACHE.test(url.pathname) && !/no-store/i.test(res.headers.get('cache-control') || '')) { const copy = res.clone(); caches.open(STORE).then(c => c.put(req, copy)); }   // no-store achten (S46)
      fin(res);
    // Offline nur aus dem eigenen Speicher (nicht aus dem Zwischenspeicher einer halb geladenen neuen Fassung); index.html nur für
    // Seitenaufrufe – ein fehlendes Skript als HTML auszuliefern erzeugte verwirrende Folgefehler
    }).catch(() => offline().then(fin));
    setTimeout(() => fromStore(req).then(hit => { if (hit) fin(hit); }), 4000);
  });
}
