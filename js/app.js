// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hauptanwendung (Branding/Edition aus js/config.js) */
'use strict';
// Selten genutzte Module nachladen (app-v342, js/laden.js): ohne spätes Bündel (eigene Fassung, Selbstbetrieb ohne Bündel) sofort erfüllt
window.lateReady = window.lateReady || (() => Promise.resolve());
const { setCharacterSqueeze, PDFDocument, PDFName, PDFString, PDFHexString, PDFNumber, PDFOperator, PDFOperatorNames, degrees, pushGraphicsState, popGraphicsState, setTextRenderingMode, TextRenderingMode,
  concatTransformationMatrix, drawObject } = PDFLib;
// Graustufen-Speichern (buildPdf gray): rgb() liefert dann Grauwerte nach ITU-R BT.601 (wie Schwarzweiß-Druck)
let GRAY = false;
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const rgb = (r, g, b) => GRAY ? PDFLib.grayscale(lum(r, g, b)) : PDFLib.rgb(r, g, b);
const setFillingRgbColor = (r, g, b) => GRAY ? PDFLib.setFillingGrayscaleColor(lum(r, g, b)) : PDFLib.setFillingRgbColor(r, g, b);
// Leinwand in Graustufen umrechnen (in place)
function grayCanvas(c) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = Math.round(0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]); a[i] = a[i + 1] = a[i + 2] = v; }
  x.putImageData(d, 0, 0); return c;
}
// Bild (Daten-URL) in Graustufen – Unterschriften, Stempel, Logos; Transparenz bleibt (PNG)
async function grayDataUrl(url) {
  const img = new Image(); img.src = url; await img.decode();
  const c = Imaging.canvas(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0);
  return grayCanvas(c).toDataURL(url.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png', 0.9);
}
const abs = p => new URL(p, location.href).href;
// pdf.js kommt als ES-Modul (vendor/pdfjs/loader.js) – vor der ersten Nutzung darauf warten
// erst beim ersten Öffnen einer PDF laden (bzw. im Leerlauf nach dem Seitenaufbau, siehe unten)
let pdfjsP = null;
const pdfjsReady = () => window.pdfjsLib ? Promise.resolve() : (pdfjsP ||= import(abs('vendor/pdfjs/loader.js')).then(() => {}, e => { pdfjsP = null; throw e; }));
// Selten oder erst später gebrauchte Bibliotheken nicht beim Start laden (schnellerer Seitenaufbau): fontkit (Schriften einbetten),
// jsQR (QR-Codes lesen), qrcode (QR-Codes erzeugen). Der Service Worker hält sie trotzdem offline bereit.
const scriptP = {};
const loadScript = src => scriptP[src] ||= new Promise((ok, no) => {
  const s = Object.assign(document.createElement('script'), { src, async: true });
  s.onload = () => ok(); s.onerror = () => { delete scriptP[src]; no(new Error(`${src} konnte nicht geladen werden`)); };
  document.head.append(s);
});
const loadFontkit = () => window.fontkit ? Promise.resolve(window.fontkit) : loadScript('vendor/fontkit.umd.min.js').then(() => window.fontkit);
const loadQrcode = () => typeof qrcode === 'function' ? Promise.resolve() : loadScript('vendor/qrcode.js');
const loadJsQR = () => typeof jsQR === 'function' ? Promise.resolve() : loadScript('vendor/jsqr.js');
window.loadFontkit = loadFontkit; window.loadQrcode = loadQrcode;
// Nach dem Seitenaufbau im Leerlauf vorladen – beim ersten Scan oder Speichern ist dann alles da
addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => { pdfjsReady().catch(() => {}); loadJsQR().catch(() => {}); loadQrcode().catch(() => {}); loadFontkit().catch(() => {}); }, { timeout: 4000 }));
// Eingebettete Dateien: pdf.js ≥ 5 liefert eine Map ohne Inhalt – den Inhalt je Datei nachladen (ältere Versionen: Objekt mit content)
async function pdfAttachments(js) {
  const att = await js.getAttachments(); if (!att) return [];
  if (att instanceof Map) {
    const out = [];
    for (const [key, v] of att) { let content = v.content; if (!content && js.getAttachmentContent) try { content = await js.getAttachmentContent(key); } catch {} out.push({ filename: v.filename || key, content }); }
    return out;
  }
  return Object.values(att);
}
// fontExtraProperties: Schriftnamen (z. B. „ABCDEF+Calibri-Bold“) für fett/kursiv und die Originalschrift beim Textändern
async function openPdf(data, extra = {}) {
  await pdfjsReady();
  const noFonts = await webFontsBlocked() ? { disableFontFace: true } : {};
  return pdfjsLib.getDocument({ data, fontExtraProperties: true, ...window.PDFJS_OPTS, ...noFonts, ...extra }).promise;
}
/* Firefox mit abgeschalteten Seitenschriften („Seiten das Verwenden eigener Schriften erlauben“ aus): Die Schriften im PDF würden nicht
   geladen, der Text bliebe unsichtbar (Hinweis eines Lesers, Borns IT-Blog 02.11.2026). Dann zeichnet pdf.js die Buchstaben als Formen.
   Prüfung: Eine eigene Schrift (DejaVu Sans) muss anders breit sein als die Festbreitenschrift – sonst greift der Browser nicht auf sie zu. */
let webFontsOk = null;
async function webFontsBlocked() {
  if (webFontsOk === null) {
    try {
      const fam = '"DejaVu Sans"', px = 40 + 'px ';
      await Promise.race([document.fonts.load(px + fam), new Promise(r => setTimeout(r, 1500))]);
      const x = document.createElement('canvas').getContext('2d'), s = 'iiiiiiiiii';
      const mono = 'monospace'; x.font = px + fam + ',' + mono; const a = x.measureText(s).width;
      x.font = px + mono; const b = x.measureText(s).width;
      webFontsOk = Math.abs(a - b) > 4;
      if (!webFontsOk) console.info('pdfmy', 'disableFontFace');
    } catch { webFontsOk = true; }
  }
  return !webFontsOk;
}

const $ = s => document.querySelector(s);
// Beschriftung eines Knopfs ändern, Symbol behalten
const setLbl = (s, text) => { const el = $(s), l = el.querySelector('.lbl'); (l || el).textContent = text; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/* Betrachter-Modus (einbetten.html?ansicht=1, js/ansicht.js): nur ansehen – nichts im Browser ablegen (localStorage, sessionStorage,
   IndexedDB), keine Texterkennung, Bilder unverändert, keine Tastenkürzel außer Blättern und Zoom. Für Portale derselben Herkunft. */
const VIEW_ONLY = new URLSearchParams(location.search).get('ansicht') === '1';
if (VIEW_ONLY) {
  document.documentElement.classList.add('ansicht');
  addEventListener('keydown', e => window.ansichtKey?.(e), true);   // vor allen Kürzeln der App
}
const LS = {
  get(k, d) { try { const v = localStorage.getItem('mpdf.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { if (VIEW_ONLY) return; try { localStorage.setItem('mpdf.' + k, JSON.stringify(v)); } catch {} },
  del(k) { if (VIEW_ONLY) return; try { localStorage.removeItem('mpdf.' + k); } catch {} },
};

const DEFAULTS = { mode: 'auto', quality: 0.75, ownName: APP.ownName, autoOcr: true, autoDeskew: true, autoOrient: true,
  autoCrop: true, ocrLang: 'auto', hlColor: '#ffd400', hlStyle: 'hl', pdfa: true, byYear: false, byType: true, saveIcs: true, compact: true, scanPdf: true, author: '', autopilot: false, inStamp: false };
const S = Object.assign({}, DEFAULTS, LS.get('settings', {}), VIEW_ONLY ? { autoOcr: false, autopilot: false } : {});
if (APP.edition === 'local') document.title = APP.name;
/* Eigener Server (Selbstbetrieb, tools/selfhost.js): Links des Betreibers in der Fußzeile – Impressum, Datenschutz, Hilfe des Hauses.
   eigene-links.json neben index.html: [{ "text": "Impressum", "url": "https://…" }]; bleibt bei Updates erhalten. Nur http(s) oder relativ. */
if (APP.edition === 'selfhost') fetch('eigene-links.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(list => {
  const nav = $('#legalNav'); if (!nav || !Array.isArray(list)) return;
  for (const l of list.slice(0, 8).reverse()) {   // vorn einreihen, Reihenfolge wie in der Datei
    const url = String(l?.url || ''), text = String(l?.text || '').slice(0, 60); if (!text || !/^(https?:\/\/|\/|\.\/|[\w-]+\.html?(#.*)?$)/i.test(url)) continue;
    const a = document.createElement('a'); a.href = url; a.textContent = text; a.translate = false; if (/^https?:/i.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
    nav.prepend(a);
  }
}).catch(() => {});
if (APP.brandHtml) $('#brand').innerHTML = APP.brandHtml;
if (APP.homeTitleHtml) $('.home-title').innerHTML = APP.homeTitleHtml;
if (APP.homeSub) { const hs = $('.home-sub'); if (hs) hs.innerHTML = APP.homeSub; else $('.home-title').insertAdjacentHTML('afterend', `<span class="home-sub">${APP.homeSub}</span>`); }   // steht schon in index.html (kein Aufblitzen alter Texte)
// Touchscreen: „hierher ziehen“ ergibt keinen Sinn
if (matchMedia('(pointer:coarse)').matches) { const s = document.querySelector('.drop span'); if (s) s.textContent = 'PDF, JPG, PNG, E-Mails · auch mehrere'; }
const saveSettings = () => LS.set('settings', S);

const META_KEYS = ['date', 'type', 'sender', 'subject', 'deadline', 'amount', 'iban', 'invoiceNo', 'customerNo', 'reference'];
const emptyMeta = () => Object.fromEntries(META_KEYS.map(k => [k, '']));

const state = {
  files: [], filesDirty: false, pages: [], docs: [], sel: -1, tool: 'select', zoom: 1, spread: !!LS.get('spread', false), annSel: null, editing: null, query: '', crop: null, undo: [],
  meta: emptyMeta(), touched: {}, signature: LS.get('signature', null),
  outDir: null, inDir: null, seen: new Set(), sizes: {}, dirty: false,
  picked: new Set(), anchor: null, view: 'page', intent: null, inputBytes: 0,
};
let uid = 0;
window.pdfmyHandles = new WeakMap();   // Datei → Verweis auf die Originaldatei (für „In Originaldatei speichern“)
const cur = () => state.pages[state.sel];

/* ---------- Status ---------- */
// Letzte Meldungen und Programmfehler – für „Problem melden“. Sie überstehen ein Neuladen im selben Tab (z. B. nach einem Update),
// damit ein Bericht auch zeigt, was davor geschah; sessionStorage bleibt auf dem Gerät und endet mit dem Tab.
const appLog = (() => { try { return JSON.parse(sessionStorage.getItem('mpdf.log') || '[]').slice(-60); } catch { return []; } })();
if (appLog.length) appLog.push('— neu geladen —');
// Geöffnete Dateinamen merken, damit „Problem melden“ sie unkenntlich macht – auch nach einem Neuladen (Update), denn die Meldungen davor
// bleiben im Protokoll (Fehlerbericht 20.11.2026: „Importiere <Name>.pptx …“ stand nach dem Update-Neuladen im Klartext). Nur im Tab, nur auf dem Gerät.
window.seenFileNames = (() => { try { return new Set(JSON.parse(sessionStorage.getItem('mpdf.names') || '[]')); } catch { return new Set(); } })();
const rememberFileName = n => {
  if (!n || window.seenFileNames.has(n)) return;
  window.seenFileNames.add(n);
  if (!VIEW_ONLY) try { sessionStorage.setItem('mpdf.names', JSON.stringify([...window.seenFileNames].slice(-200))); } catch {}
};
const logLine = t => {
  appLog.push(new Date().toLocaleTimeString('de-DE') + ' ' + t); if (appLog.length > 60) appLog.shift();
  if (!VIEW_ONLY) try { sessionStorage.setItem('mpdf.log', JSON.stringify(appLog)); } catch {}
};
// Programmfehler mit gekürzter Aufrufkette für den Bug-Melder; nach dem ersten echten Fehler einmal je Sitzung das Melden anbieten
const appErrors = [];
const BENIGN_ERR = /ResizeObserver loop|AbortError|The user aborted|aborted a request|NotAllowedError|^Script error\.?$/i;
// Abgefangene Fehler (z. B. beim Öffnen einer Datei) mit Aufrufkette für den Bericht festhalten – ohne Hinweis, der Nutzer sah schon eine Meldung
function noteError(err, where) {
  console.error(where || '', err);
  if (!err || BENIGN_ERR.test(err.name || '') || BENIGN_ERR.test(String(err.message || ''))) return;
  appErrors.push({ time: new Date().toLocaleTimeString('de-DE'), msg: (where ? where + ': ' : '') + (err.message || err), stack: String(err.stack || '').split('\n').slice(0, 6).join('\n') });
  if (appErrors.length > 10) appErrors.shift();
  appErrors.count = (appErrors.count || 0) + 1;
}
function appError(msg, err, file) {
  msg = String(msg || 'Unbekannter Fehler');
  logLine('FEHLER ' + msg + (file ? ` (${file})` : ''));
  if (BENIGN_ERR.test(msg) || (err && BENIGN_ERR.test(err.name || ''))) return;
  appErrors.push({ time: new Date().toLocaleTimeString('de-DE'), msg, stack: String(err?.stack || '').split('\n').slice(0, 6).join('\n') });
  if (appErrors.length > 10) appErrors.shift();
  appErrors.count = (appErrors.count || 0) + 1;
  const b = document.getElementById('errBanner');
  if (b && !appErrors.offered) { appErrors.offered = true; b.dataset.msg = msg; b.hidden = false; }
}
addEventListener('error', e => {
  if (e.filename && !e.filename.startsWith(location.origin) && !/^(blob|file):/.test(e.filename)) return;   // Browser-Erweiterungen u. ä.: nicht unser Fehler
  appError(e.message || e.error, e.error, e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : '');
});
addEventListener('unhandledrejection', e => appError(e.reason?.message || e.reason, e.reason));
function status(msg, pct) {
  if (pct == null && msg !== $('#msg').textContent) logLine(msg);
  $('#msg').textContent = msg;
  document.querySelector('footer')?.classList.toggle('st-idle', !msg || msg === 'Bereit.');   // Leerlauf: am Handy Platz für die Pflichtlinks
  const bar = $('#bar');
  if (pct == null) bar.style.visibility = 'hidden';
  else { bar.style.visibility = 'visible'; bar.firstElementChild.style.width = Math.round(pct * 100) + '%'; }
  state.working = pct != null && pct < 1;   // Fortschrittsanzeige sichtbar = ein Vorgang läuft (kein automatisches Neuladen für Updates)
}

/* ---------- Import ---------- */
// Handys (Android, iPhone/iPad): weniger Speicher – iOS bricht ab etwa 300 MB Canvas-Speicher ab
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_MOBILE = IS_IOS || /Android|Mobile/i.test(navigator.userAgent);
// Android-App (tools/pdfmy-android): dieselbe Oberfläche, Scanner und Dateien über die App statt über Browser und pdfmy Scan. Die Daten
// bleiben auf dem Gerät; Stückweise über die Brücke, damit große PDFs den Speicher nicht sprengen.
const NATIVE = window.Capacitor?.isNativePlatform?.() ? (() => {
  const call = (m, o = {}) => window.Capacitor.nativePromise('PdfmyScan', m, o);
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const put = async data => {
    const u8 = new Uint8Array(await new Blob([data]).arrayBuffer());
    for (let i = 0, first = true; first || i < u8.length; i += 3145728, first = false) await call('writeChunk', { b64: b64(u8.subarray(i, i + 3145728)), first });
  };
  const n = {
    scan: async (path, opts = {}) => { const r = await call('request', { method: opts.method || 'GET', path, body: opts.body || null }); return new Response(bytes(r.b64), { status: r.status, headers: { 'Content-Type': r.mime } }); },
    save: async (data, name, mime) => { await put(data); const r = await call('saveFile', { name, mime: mime || 'application/octet-stream' }); if (r.saved) toast(name + ' (Downloads)', 5000); },
    opened: async () => {
      const out = [];
      for (;;) {
        const f = await call('nextOpened'); if (!f.name) return out;
        const parts = []; for (let o = 0; o < f.size; o += 3145728) parts.push(bytes((await call('readOpened', { offset: o, length: 3145728 })).b64));
        out.push(new File(parts, f.name, { type: f.mime || 'application/pdf' }));
      }
    }
  };
  document.documentElement.classList.add('native');   // Scan-Knopf auch auf kleinen Geräten (index.html)
  // Nur die Hilfe und die Rechtstexte liegen in der App; alles andere öffnet im Browser des Geräts
  document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'), h = a?.getAttribute('href') || ''; if (/^[\w-]+\.html/.test(h) && !/^(index|hilfe|datenschutz|impressum|barrierefreiheit)\.html/.test(h)) a.href = 'https://pdfmy.de/' + h; }, true);
  // Der App-Browser kennt kein Teilen-Menü: hier das von Android (alle Stellen im Code nutzen weiter navigator.share)
  navigator.canShare = () => true;
  navigator.share = async ({ files, text } = {}) => {
    if (files?.[0]) { await put(files[0]); await call('shareFile', { name: files[0].name, mime: files[0].type, text: text || null }); }
    else await call('shareText', { text: text || '' });
  };
  return n;
})() : null;
const IS_MAC = !IS_IOS && /Macintosh|Mac OS X/.test(navigator.userAgent);
/* Android-Tablet im Desktop-Modus von Chrome (z. B. Redmi Pad, Galaxy Tab – dort oft Voreinstellung): meldet sich als „X11; Linux x86_64“
   und bekam pdfmy Scan für Linux angeboten (Rückmeldung 19.11.2026). Erkennbar an Touch ohne Maus bzw. am ARM-Prozessor. */
// Samsung Internet (auch in Samsung DeX am Bildschirm mit Maus), Amazon Silk (Fire-Tablets) und Samsung-Tablets verraten sich an ihrer Kennung bzw. am ARM-Prozessor.
const ANDROID_DESKTOP_MODE = !/Android|CrOS/.test(navigator.userAgent) && /X11; Linux/.test(navigator.userAgent) &&
  (/SamsungBrowser\/|Silk\//.test(navigator.userAgent) || navigator.maxTouchPoints > 1 &&
  (!(window.matchMedia && matchMedia('(any-pointer: fine)').matches) || /arm|aarch64/i.test(navigator.platform || '')));
const IS_HANDHELD = IS_MOBILE || ANDROID_DESKTOP_MODE;   // Handy oder Tablet (Android, iPhone, iPad): kein pdfmy Scan – Kamera bzw. Scanner-App + Teilen
const IS_LINUX = !IS_MAC && !IS_IOS && !ANDROID_DESKTOP_MODE && /Linux|X11/.test(navigator.userAgent) && !/Android|CrOS/.test(navigator.userAgent);
const IS_CHROMEOS = /CrOS/.test(navigator.userAgent);   // Chromebook: kein pdfmy Scan (läuft dort nicht) – eingebaute Wege von Chrome OS   // Linux-PC: pdfmy Scan für Linux   // Mac: kein pdfmy Scan (Windows), Scannen über „Digitale Bilder“ + Scan-Ordner
const MAX_SIDE = IS_MOBILE ? 2600 : 3300;
document.documentElement.classList.toggle('mobile', IS_MOBILE);
// Bild laden, EXIF-Drehung beachten – mit Rückfall für ältere Safari-Versionen
async function loadBitmap(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    const url = URL.createObjectURL(file);
    try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}
// Canvas-Speicher sofort freigeben (iOS gibt ihn sonst erst spät zurück)
const freeCanvas = c => { if (c && c.width) { c.width = 0; c.height = 0; } };
// Aufgaben, bei denen PDF-Seiten ohne Textebene nicht automatisch erkannt werden müssen (schneller)
const NO_OCR_INTENTS = new Set(['merge', 'mergesmall', 'zipper', 'organize', 'compress', 'pdf2img', 'protect', 'unlock', 'stamp', 'form', 'sign', 'bates']);
async function importFiles(files, { fromCamera = false } = {}) {
  state.importing = (state.importing || 0) + 1;   // läuft – kein Update-Neuladen (das Dokument ist bis zur ersten Seite leer)
  try { await importFilesRun(files, fromCamera); } finally { state.importing--; }
}
/* ZIP und Comic-Archiv (CBZ) im Browser auspacken (js/office.js archive). Die Dateien laufen danach wie einzeln geöffnet durch,
   in natürlicher Reihenfolge. Comic-Seiten bleiben, wie sie sind: kein Zuschneiden, kein Geraderichten, Modus „Original“. */
let asIsImport = false, digitalImport = false;   // digitalImport: fertige Grafik/Bildschirmfoto (Meldung 2026-0009) – Farben unverändert, Text wird trotzdem erkannt
async function unpackArchive(f) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  const comic = /\.cbz$/i.test(f.name) || /cbz/.test(f.type);
  status(`${f.name} wird ausgepackt …`);
  const items = await Office.archive(new Uint8Array(await f.arrayBuffer()), { comic });
  if (!items.length) throw new Error(comic ? 'Im Comic-Archiv sind keine Bilder.' : 'Im Archiv ist keine Datei, die PDFMy öffnen kann (PDF, Bild, Word, Excel, Text …).');
  return items.map(it => Object.assign(new File([it.data], it.name, { type: it.type }), { fromArchive: true, asIs: comic, archiveName: f.name }));
}
async function importFilesRun(files, fromCamera) {
  // Neue Seiten an den Seitenobjekten erkennen, nicht an der Anzahl: Wird während des Imports (z. B. eines Scans) eine Seite gelöscht,
  // ergab die Differenz „−1 Seite(n) importiert“ bzw. 0 – und die neue Seite bekam keine Texterkennung (Meldung 2026-0008)
  const known = new Set(state.pages), before = state.pages.length, failed = [], whys = [], queue = [...files];
  for (let i = 0; i < queue.length; i++) {
    const f = queue[i], n = f.name.toLowerCase(); rememberFileName(f.name);   // für das Unkenntlichmachen im Fehlerbericht
    try {
      status(`Importiere ${f.name} …`);
      if (!f.fromArchive && (/\.(zip|cbz)$/.test(n) || /^application\/(x-)?(zip|zip-compressed|cbz)$/.test(f.type))) { queue.splice(i + 1, 0, ...await unpackArchive(f)); continue; }
      asIsImport = !!f.asIs; const knownF = new Set(state.pages);
      if (f.type === 'application/pdf' || n.endsWith('.pdf')) await importPdf(f);
      else if (OFFICE_FAITHFUL.test(n) && await officeViaHelper(f)) { /* originalgetreu über LibreOffice in pdfmy Scan */ }
      else if (/\.ps[db]$/.test(n) || f.type === 'image/vnd.adobe.photoshop') await importPsd(f);
      else if (f.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|heic|heif|tiff?)$/.test(n)) await importImage(f, fromCamera);
      else if (/\.(txt|md|markdown|csv)$/.test(n) || /^text\/(plain|markdown|csv)/.test(f.type)) await importText(f);
      else if (/\.(docx|docm|dotx|dotm|xlsx|xlsm|xltx|xltm|odt|ott|ods|ots|epub)$/.test(n)) await importOffice(f);   // auch Makro-Dokumente und Vorlagen (gleicher Aufbau; Makros werden nie ausgeführt)
      else if (/\.rtf$/.test(n)) await importRtf(f);
      else if (/\.(html?|xhtml|mht|mhtml)$/.test(n) || /^(text\/html|application\/xhtml\+xml|multipart\/related|message\/rfc822; ?.*mhtml)/.test(f.type)) await importHtml(f);
      else if (/\.o?xps$/.test(n)) await importXps(f);
      else if (/\.(pptx|ppsx|potx|pptm|ppsm|odp)$/.test(n)) await importSlides(f);
      else if (/\.(doc|dot|xls|xlt)$/.test(n)) await importOld(f);
      else if (/\.(ppt|pps|pot)$/.test(n)) await importSlides(f);   // PowerPoint 97–2003 direkt im Browser (app-v401)
      else if (/\.xml$/.test(n) || /xml/.test(f.type)) await importXml(f);
      else if (/\.(eml|msg)$/.test(n) || f.type === 'message/rfc822' || f.type === 'application/vnd.ms-outlook') await importMail(f);
      else { status(`Format nicht unterstützt: ${f.name} (bitte PDF, Bild, Word, Excel, PowerPoint, Text, RTF, XPS, Photoshop, Markdown, CSV, Webseite (HTML, MHTML), ZIP, Comic-Archiv CBZ oder E-Rechnung als XML)`); failed.push(f.name); continue; }
      state.inputBytes += f.size;
      // Name für den Vorschlag beim Speichern (ownName): Bilder und Seiten aus einem Archiv tragen den Namen ihrer Datei bzw. des Archivs
      // Nicht bei Scanner und Überwachtem Ordner: deren Namen („SKM_C258…“) sind nichtssagend, dort bleibt der Name aus den Briefdaten.
      if (!state.fromScanner && !window.hotfolderImport) for (const q of state.pages) { if (knownF.has(q)) continue; q.srcName ??= f.name; if (f.archiveName) q.archiveName ??= f.archiveName; }
    } catch (e) {
      noteError(e, 'Öffnen');
      const why = e.name === 'AbortError' ? `${f.name}: Öffnen abgebrochen.` : unreadable(f.name, e);
      status(why);
      if (e.name !== 'AbortError') { failed.push(f.name); whys.push(why); }
    } finally { asIsImport = false; }
  }
  // Bei mehreren Dateien überschrieb die nächste Meldung den Fehler – am Ende zusammenfassen
  if (failed.length && queue.length > 1) toast(`Nicht geöffnet: ${failed.join(', ')}`, 10000);
  // Eine Datei ließ sich nicht lesen: Ursache und Ausweg gut sichtbar zeigen, nicht nur in der Statuszeile (Lücke U34)
  else if (whys.length === 1) toast(whys[0], 15000);
  const added = state.pages.filter(q => !known.has(q)).length;
  if (!added) return;
  state.dirty = true;
  if (state.sel < 0) state.sel = 0;
  refresh();
  status(`${added} Seite(n) importiert.` + (failed.length ? ` Nicht geöffnet: ${failed.length} Datei(en).` : ''));
  applyIntent();
  if (!before) await restoreReadPos();
  if (S.autoOcr) runOcrAll(); else analyze();
}

/* Leseposition: längere PDFs öffnen dort, wo man aufgehört hat. Gemerkt wird nur Prüfsumme → Seite, im eigenen Browser, kein Dateiname. */
const READ_MIN = 5, READ_KEEP = 30;
async function restoreReadPos() {
  const d = state.docs[0]; if (state.docs.length !== 1 || !d?.bytes || !crypto.subtle) return;
  try {
    d.readKey = [...new Uint8Array(await crypto.subtle.digest('SHA-256', d.bytes))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
    const n = LS.get('readPos', {})[d.readKey];
    if (!state.intent && n > 0 && n < state.pages.length && state.pages.length >= READ_MIN && state.docs.length === 1 && state.sel === 0) {
      state.sel = n; refresh(); toast(`Weiter auf Seite ${n + 1}.`, 4000);
    }
  } catch (e) { console.warn('Leseposition', e); }
}
let readT = null;
function saveReadPos() {
  const d = state.docs.length === 1 && state.docs[0]; if (!d?.readKey || state.pages.length < READ_MIN) return;
  clearTimeout(readT);
  readT = setTimeout(() => {
    const all = LS.get('readPos', {}); delete all[d.readKey];
    if (state.sel > 0) all[d.readKey] = state.sel;
    const keys = Object.keys(all); for (const k of keys.slice(0, Math.max(0, keys.length - READ_KEEP))) delete all[k];
    LS.set('readPos', all);
  }, 800);
}

// Weitere Anhangsformate (Lücke K46): Office, Präsentation, RTF, Text, Webseite, XPS, weitergeleitete E-Mail, ZIP – sonst Fehler „Format“
async function mailAttachment(f, depth) {
  const n = f.name.toLowerCase();
  if (/\.(docx|docm|xlsx|xlsm|odt|ods|epub|doc|xls)$/.test(n)) return importOffice(f);
  if (/\.(pptx|ppsx|potx|pptm|ppsm|odp|ppt|pps|pot)$/.test(n)) return importSlides(f);
  if (/\.rtf$/.test(n)) return importRtf(f);
  if (/\.(txt|md|markdown|csv)$/.test(n) || /^text\/(plain|markdown|csv)/.test(f.type)) return importText(f);
  if (/\.(html?|xhtml|mht|mhtml)$/.test(n) || /^text\/html/.test(f.type)) return importHtml(f);
  if (/\.o?xps$/.test(n)) return importXps(f);
  if (/\.ps[db]$/.test(n)) return importPsd(f);
  if (depth < 3 && (/\.(eml|msg)$/.test(n) || f.type === 'message/rfc822')) { f._depth = depth + 1; return importMail(f); }   // weitergeleitete E-Mail, begrenzt verschachtelt
  if (depth < 3 && /\.(zip|cbz)$/.test(n)) {
    let ok = 0; for (const e of await unpackArchive(f)) { const en = e.name.toLowerCase();
      try { if (/\.pdf$/.test(en)) await importPdf(e); else if (/\.(jpe?g|png|webp|bmp|gif|heic|heif|tiff?)$/.test(en)) await importImage(e, false); else if (/\.xml$/.test(en)) await importXml(e); else await mailAttachment(e, depth + 1); ok++; } catch (x) { console.warn(x); } }
    if (!ok) throw new Error('Format'); return;
  }
  throw new Error('Format');
}
/* E-Mail (.eml aus Outlook im Web/Thunderbird, .msg aus Outlook): PDF-, Bild- und E-Rechnungs-Anhänge übernehmen.
   Ohne passenden Anhang wird der E-Mail-Text als Seite übernommen. Alles lokal – die E-Mail verlässt den Rechner nicht. */
async function importMail(file) {
  const m = Email.parseMail(new Uint8Array(await file.arrayBuffer()), file.name);
  let n = 0; const bad = [];
  for (const a of m.files) {
    const f = new File([a.data], a.name, { type: a.type });
    try {
      if (a.type === 'application/pdf') await importPdf(f);
      else if (a.type === 'application/xml') await importXml(f);
      else if (/^image\//.test(a.type)) await importImage(f, false);
      else await mailAttachment(f, file._depth || 0);   // weitere Formate wie beim Öffnen, statt sie zu verwerfen (Lücke K46)
      n++;
    } catch (e) { console.warn('Anhang', a.name, e); bad.push(a.name); }   // vorher still übergangen (app-v388)
  }
  const badMsg = bad.length ? ' ' + I18N.t(`Nicht übernommen: ${bad.join(', ')}`) : '';
  if (n) return status(`E-Mail „${m.subject || file.name}“: ${n > 1 ? `${n} Anhänge` : `${n} Anhang`} übernommen.` + badMsg);
  // Keine Anhänge: E-Mail selbst als lesbare Seite (Von, Datum, Betreff, Text)
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...s].filter(ch => cs.has(ch.codePointAt(0))).join('');
  let page = doc.addPage([595.28, 841.89]), y = 790;
  const line = (t, size = 10.5, bold) => {
    for (const l of wrapLines(safe(t), 495, s => font.widthOfTextAtSize(s, size))) {
      if (y < 60) { page = doc.addPage([595.28, 841.89]); y = 790; }
      page.drawText(l, { x: 50, y, size, font, color: bold ? rgb(0.1, 0.1, 0.1) : rgb(0.2, 0.2, 0.2) }); y -= size * 1.45;
    }
  };
  line(m.subject || '(ohne Betreff)', 15, true); y -= 6;
  if (m.from) line('Von: ' + m.from, 9.5); if (m.to) line('An: ' + m.to, 9.5); if (m.cc) line('Kopie: ' + m.cc, 9.5); if (m.date) line('Datum: ' + m.date, 9.5); y -= 10;
  // Ganze E-Mail statt nach 600 Zeilen abzubrechen (Lücke K45); Obergrenze nur gegen entgleiste Dateien, dann mit Hinweis im Dokument
  const rows = String(m.body || '(kein Text)').replace(/\r/g, '').split('\n'), MAXR = 20000;
  for (const t of rows.slice(0, MAXR)) t.trim() ? line(t) : (y -= 7);
  if (rows.length > MAXR) { y -= 10; line(`[… ${rows.length - MAXR} weitere Zeilen nicht übernommen]`, 9.5, true); }
  await importPdf(new File([await doc.save()], (m.subject || 'E-Mail').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) + '.pdf', { type: 'application/pdf' }));
  status(`E-Mail „${m.subject || file.name}“ ohne PDF-Anhang – der E-Mail-Text wurde als Seite übernommen.`);
}

/* E-Rechnung als reine XML-Datei (XRechnung): lesbare PDF-Seite erzeugen, Original-XML für die Ablage merken */
async function importXml(file) {
  const xml = EInvoice.decode(new Uint8Array(await file.arrayBuffer())), d = EInvoice.parse(xml);
  if (!d) throw new Error('keine E-Rechnung (XRechnung/ZUGFeRD) erkannt');
  const doc = await PDFDocument.create(); doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  const safe = s => [...s].filter(ch => cs.has(ch.codePointAt(0))).join('');
  let page = doc.addPage([595.28, 841.89]), y = 790;
  const line = (t, size = 10.5, bold) => {
    for (const l of wrapLines(safe(t), 500, s => font.widthOfTextAtSize(s, size))) {
      if (y < 60) { page = doc.addPage([595.28, 841.89]); y = 790; }
      page.drawText(l, { x: 50, y, size, font, color: bold ? rgb(0.1, 0.1, 0.1) : rgb(0.2, 0.2, 0.2) }); y -= size * 1.45;
    }
  };
  const [head, ...rest] = EInvoice.toText(d).split('\n');
  line(head, 15, true); y -= 8; rest.forEach(t => t ? line(t) : (y -= 8));
  y -= 10; line(`Erzeugt aus der elektronischen Rechnung „${file.name}“. Das XML ist das rechtlich maßgebliche Original und wird mit abgelegt.`, 8);
  const bytes = await doc.save();
  await importPdf(new File([bytes], file.name.replace(/\.xml$/i, '') + '.pdf', { type: 'application/pdf' }));
  state.einv = { data: d, xml, xmlName: file.name, original: null };
  status(`E-Rechnung gelesen (${d.format}): ${d.sender} · ${d.amount}`);
}
// Unverändert ablegen, wo möglich: Bei ZUGFeRD-PDFs ist die Originaldatei samt eingebettetem XML das Beleg-Original
function einvOriginal(pages, o = {}) {
  const e = state.einv; if (!e?.original || o.password || hasStamp(o)) return null;
  const n = state.docs[e.docIdx]?.js.numPages;
  const same = pages.length === n && pages.every((p, i) => p.kind === 'pdf' && p.docIdx === e.docIdx && p.pageIdx === i && !p.rotation && !p.annots.length);
  return same ? e.original : null;
}
// Digital signiertes PDF unverändert gespeichert (keine Anmerkungen, Drehungen, Umsortierungen, Stempel, Formulareingaben):
// Original-Bytes übernehmen – so bleiben vorhandene Signaturen gültig und eine weitere wird angehängt (Mitunterzeichnen)
// Unverändert geöffnete PDF (eine Datei, alle Seiten in Reihenfolge, keine Anmerkungen, Drehungen, Stempel, Formulareingaben, nicht repariert)
function untouchedOriginal(pages, o = {}) {
  const d = pages[0]?.kind === 'pdf' ? state.docs[pages[0].docIdx] : null;
  if (!d?.bytes || d.filled || d.repaired || d.unlocked || o.password || hasStamp(o)) return null;
  const same = pages.length === d.js?.numPages && pages.every((p, i) => p.kind === 'pdf' && state.docs[p.docIdx] === d && p.pageIdx === i && !p.rotation && !p.annots.length);
  return same ? d.bytes : null;
}
// Formular, an dem nur Felder ausgefüllt wurden: die Datei selbst ausgeben – die Felder bleiben ausfüllbar (Kopieren in eine neue PDF verlöre das Formular)
function keptForm(pages, o = {}) {
  const d = pages[0]?.kind === 'pdf' ? state.docs[pages[0].docIdx] : null;
  if (!d?.fields?.length || d.repaired || o.password || hasStamp(o) || state.meta.docProps) return null;
  const same = pages.length === d.js?.numPages && pages.every((p, i) => p.kind === 'pdf' && state.docs[p.docIdx] === d && p.pageIdx === i && !p.rotation && !p.annots.length);
  return same ? (d.filled ? d.filledForm : d.unlocked ? null : d.bytes) || null : null;
}
// Digital signieren in ein vorgesehenes leeres Signaturfeld (app-v322): die Datei selbst signieren (auch ausgefüllt), sonst ginge das
// Feld beim Neuaufbau verloren. Nur wenn die Seiten unverändert sind; mit Zeichnungen oder Stempeln entsteht weiter eine neue Datei.
const EMPTY_SIG = /\/FT\s*\/Sig\b/;
function sigFieldOriginal(pages, o = {}) {
  const d = pages[0]?.kind === 'pdf' ? state.docs[pages[0].docIdx] : null;
  if (!d?.bytes || d.repaired || d.unlocked || o.password || hasStamp(o) || state.meta.docProps) return null;
  const same = pages.length === d.js?.numPages && pages.every((p, i) => p.kind === 'pdf' && state.docs[p.docIdx] === d && p.pageIdx === i && !p.rotation && !p.annots.length);
  if (!same) return null;
  const src = d.filled && d.filledForm ? d.filledForm : d.bytes;
  let s = ''; for (let i = 0; i < src.length; i += 32768) s += String.fromCharCode.apply(null, src.subarray(i, i + 32768));
  return EMPTY_SIG.test(s) ? src : null;
}
function signedOriginal(pages, o = {}) {
  const d = pages[0]?.kind === 'pdf' ? state.docs[pages[0].docIdx] : null;
  if (!d?.sigs?.some(r => !r.usageRights) || d.filled || o.password || hasStamp(o)) return null;
  const same = pages.length === d.js.numPages && pages.every((p, i) => p.kind === 'pdf' && state.docs[p.docIdx] === d && p.pageIdx === i && !p.rotation && !p.annots.length);
  return same ? d.bytes : null;
}
// iPhone-Fotos (HEIC/HEIF) und TIFF (Fax, Scanner, mehrseitig) kann nur Safari selbst anzeigen – in Chrome, Edge und Firefox
// dekodiert PDFMy sie lokal (libheif als WebAssembly bzw. UTIF.js), erst beim ersten Bedarf geladen. Nichts wird hochgeladen.
const isHeic = f => /\.(heic|heif)$/i.test(f.name) || /^image\/hei[cf]/i.test(f.type);
const isTiff = f => /\.tiff?$/i.test(f.name) || /^image\/tiff/i.test(f.type);
let heifLoading = null, tiffLoading = null;
const loadHeif = () => heifLoading ||= (async () => {
  await loadScript('vendor/libheif/libheif.js');
  const wasmBinary = new Uint8Array(await (await fetch(abs('vendor/libheif/libheif.wasm'))).arrayBuffer());
  return await new Promise((res, rej) => { let m = null; m = libheif({ wasmBinary, onRuntimeInitialized: () => setTimeout(() => res(m)), onAbort: rej }); });   // Rückruf kann noch während libheif() kommen
})().catch(e => { heifLoading = null; throw e; });
/* Kompatibilität (app-v356): Safari unter 16 kennt AbortSignal.timeout nicht, Safari unter 16.4 kein DecompressionStream.
   Ersatz: Zeitgeber über AbortController; Entpacken mit pako (vendor/utif/pako_inflate.min.js, erst bei Bedarf geladen). */
if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout !== 'function') AbortSignal.timeout = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
self.loadPako = () => self.pako ? Promise.resolve(self.pako) : loadScript('vendor/utif/pako_inflate.min.js').then(() => self.pako);
const loadTiff = () => tiffLoading ||= (async () => { if (!self.pako) await loadScript('vendor/utif/pako_inflate.min.js'); await loadScript('vendor/utif/UTIF.js'); return self.UTIF; })().catch(e => { tiffLoading = null; throw e; });
// RGBA-Pixel → Leinwand (verkleinert auf MAX_SIDE)
function rgbaCanvas(rgba, w, h, sy = 1) {   // sy: Höhenfaktor bei ungleicher Auflösung (Fax 204×98/196 dpi)
  const src = Imaging.canvas(w, h); src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, w * h * 4), w, h), 0, 0);
  const k = Math.min(1, MAX_SIDE / Math.max(w, h * sy)); if (k === 1 && sy === 1) return src;
  const c = Imaging.canvas(Math.round(w * k), Math.round(h * sy * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); freeCanvas(src); return c;
}
async function heicCanvases(file) {
  const lib = await loadHeif(), dec = new lib.HeifDecoder(), imgs = dec.decode(new Uint8Array(await file.arrayBuffer()));
  if (!imgs?.length) throw new Error('HEIC-Bild konnte nicht gelesen werden');
  const out = [];
  for (const im of imgs.slice(0, 1)) {   // Hauptbild (Live-Photo-/Serienbilder: nur das erste)
    const w = im.get_width(), h = im.get_height(), buf = { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
    const d = await new Promise((res, rej) => im.display(buf, x => x ? res(x) : rej(new Error('HEIC-Bild konnte nicht dekodiert werden'))));
    out.push(rgbaCanvas(d.data, w, h)); im.free?.();
  }
  dec.decoder?.delete?.();
  return out;
}
async function tiffCanvases(file) {
  const U = await loadTiff(), buf = await file.arrayBuffer(), ifds = U.decode(buf), out = [];
  for (const ifd of ifds) {
    if (ifd.t254 && (ifd.t254[0] & 1)) continue;   // Vorschaubild (reduced-resolution image)
    U.decodeImage(buf, ifd, ifds);
    if (!ifd.width || !ifd.height) continue;
    const rx = ifd.t282?.[0], ry = ifd.t283?.[0], sy = rx > 0 && ry > 0 && Math.abs(rx / ry - 1) > 0.05 ? rx / ry : 1;
    out.push(rgbaCanvas(U.toRGBA8(ifd), ifd.width, ifd.height, sy));
  }
  if (!out.length) throw new Error('TIFF-Datei enthält kein lesbares Bild');
  return out;
}
// Word (.docx), Excel (.xlsx) und OpenDocument (.odt, .ods) → PDF (js/office.js liest, js/textpdf.js setzt) – auf dem Gerät, ohne Upload
/* Originalgetreu: Ist pdfmy Scan (ab 1.22.0 / Mac und Linux 1.12.0) mit einem installierten LibreOffice da, wandelt es Word, Excel und
   PowerPoint so um, wie LibreOffice sie druckt – mit Schriften, Tabellen, Diagrammen und Folienlayout. Die Datei bleibt auf dem Rechner.
   Klappt das nicht, übernimmt die eigene Umwandlung im Browser. */
const OFFICE_FAITHFUL = /\.(docx|docm|dotx|doc|odt|rtf|xlsx|xlsm|xls|ods|pptx|pptm|ppsx|potx|ppt|pps|pot|odp)$/;
async function officeViaHelper(f) {
  if (!state.scanConvert || f.size > 200e6) return false;
  try {
    status(`${f.name}: wird mit LibreOffice originalgetreu umgewandelt …`);
    const b = new Uint8Array(await f.arrayBuffer()); let s = '';
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    const r = await fetch(SCAN_API + '/office/convert', { method: 'POST', headers: { 'X-Pdfmy': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name, data: btoa(s) }), signal: AbortSignal.timeout(200000) }).then(x => x.json());
    if (!r.ok || !r.data) { console.warn('LibreOffice-Umwandlung:', r.error); logLine(`LibreOffice-Umwandlung nicht möglich (${String(r.error || 'ohne Angabe').slice(0, 120)}) – eigene Umwandlung im Browser`); return false; }
    const bin = atob(r.data), pdf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) pdf[i] = bin.charCodeAt(i);
    await importPdf(new File([pdf], f.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
    toast(`${f.name}: originalgetreu mit LibreOffice umgewandelt.`, 4000);
    return true;
  } catch (e) { console.warn('LibreOffice-Umwandlung:', e); logLine(`LibreOffice-Umwandlung nicht möglich (${String(e?.name === 'TimeoutError' ? 'Zeitüberschreitung' : e?.message || e).slice(0, 120)}) – eigene Umwandlung im Browser`); return false; }
}
/* Eigene Umwandlung lief, obwohl es originalgetreu ginge (Fehlerbericht 20.11.2026: dieselbe .pptx zweimal umgewandelt, ohne Hinweis, warum
   nicht über LibreOffice): einmal je Sitzung sagen, was fehlt – pdfmy Scan läuft, aber ohne LibreOffice, oder pdfmy Scan ist zu alt. */
let officeHintShown = false;
function officeHint() {
  if (officeHintShown || IS_MOBILE || state.scanConvert || !state.scanVersion) return;
  officeHintShown = true;
  const v = /^(\d+)\.(\d+)/.exec(state.scanVersion), alt = !v || (+v[1] === 1 && +v[2] < (state.scanMac ? 12 : 22));   // LibreOffice-Umwandlung ab 1.22.0, Mac/Linux ab 1.12.0
  logLine(alt ? 'Office-Umwandlung im Browser: pdfmy Scan zu alt für LibreOffice' : 'Office-Umwandlung im Browser: pdfmy Scan hat kein LibreOffice gefunden');
  setTimeout(() => toast(alt ? 'Tipp: Mit einem aktuellen pdfmy Scan und LibreOffice (kostenlos, libreoffice.org) wandelt PDFMy PowerPoint-, Word- und Excel-Dateien originalgetreu um.'
    : 'Tipp: Installieren Sie LibreOffice (kostenlos, libreoffice.org) auf diesem Rechner – dann wandelt PDFMy PowerPoint-, Word- und Excel-Dateien über pdfmy Scan originalgetreu um, mit allen Schriften und Diagrammen.', 12000), 10500);
}
async function importOffice(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  status(`${file.name} wird in PDF umgewandelt …`);
  const raw = file.name.toLowerCase().split('.').pop(), ext = ({ docm: 'docx', dotx: 'docx', dotm: 'docx', xlsm: 'xlsx', xltx: 'xlsx', xltm: 'xlsx', ott: 'odt', ots: 'ods' })[raw] || raw;
  const bytes = new Uint8Array(await file.arrayBuffer()), word = ext === 'docx' || ext === 'odt', loc = { locale: I18N.info.bcp || 'de-DE' };
  const r = ext === 'rtf' ? Office.rtfDoc(bytes) : ext === 'docx' ? await Office.docx(bytes) : ext === 'odt' ? await Office.odt(bytes) : ext === 'ods' ? await Office.ods(bytes, loc) : ext === 'epub' ? await Office.epub(bytes)
    : ext === 'doc' ? Office.doc(bytes) : ext === 'xls' ? Office.xls(bytes, loc) : await Office.xlsx(bytes, loc);
  const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
  const [italic, boldItalic] = await Promise.all([asset('font:vendor/dejavu/DejaVuSans-Oblique.ttf', 'vendor/dejavu/DejaVuSans-Oblique.ttf'), asset('font:vendor/dejavu/DejaVuSans-BoldOblique.ttf', 'vendor/dejavu/DejaVuSans-BoldOblique.ttf')]);
  let fonts = { fontkit: fk, regular, bold, mono, italic, boldItalic };
  // Laufweitengleiche Schrift zur Hauptschrift des Word-Dokuments (app-v345): Umbrüche und Seitenzahl wie im Original; fehlende Zeichen aus DejaVu
  const fam = officeFontFamily(r.font);
  if (fam) {
    try { const ff = await Promise.all([0, 1, 2, 3].map(k => { const fp = 'vendor/' + TEXT_FONTS[fam][k]; return asset('font:' + fp, fp); })); fonts = { ...fonts, regular: ff[0], bold: ff[1], italic: ff[2], boldItalic: ff[3], fallback: regular }; }
    catch (e) { console.warn('metric font', fam, e); }   // offline nicht geladen: DejaVu wie bisher
  }
  const pdf = await TextPdf.build(PDFLib, { blocks: r.blocks, page: r.page, title: file.name.replace(/\.[^.]+$/, ''), fonts });
  await importPdf(new File([pdf], file.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
  if (ext === 'rtf') status(`${file.name} umgewandelt: Text mit fett/kursiv, Überschriften, Listen, Tabellen und Bildern – vereinfacht.`);
  else if (word || ext === 'doc') status(`${file.name} umgewandelt. Textfelder, Spalten und besondere Schriften übernimmt PDFMy vereinfacht – für ein exaktes Abbild über den Drucker „PDFMy“ drucken oder in Word „Als PDF speichern“.`);
  if (OFFICE_FAITHFUL.test(file.name.toLowerCase())) officeHint();
}
// Schriftname aus Word (auch Listen „Liberation Sans;Arial“) → Familie in TEXT_FONTS mit gleicher Laufweite, sonst null (DejaVu)
function officeFontFamily(name) {
  const n = String(name || '').toLowerCase();
  if (/\b(arial|helvetica|liberation sans|arimo)\b/.test(n)) return 'arial';
  if (/\b(times|liberation serif|tinos)\b/.test(n)) return 'times';
  if (/\b(calibri|carlito)\b/.test(n)) return 'calibri';
  if (/\b(cambria|caladea)\b/.test(n)) return 'cambria';
  if (/\b(courier|liberation mono|cousine)\b/.test(n)) return 'courier';
  return null;
}
/* Alte Office-Dateien (.doc/.dot, .xls/.xlt, Word/Excel 97–2003): nach dem Inhalt entscheiden, nicht nach der Endung – viele
   „.xls“ aus Bank- und Behördenportalen sind HTML- oder XML-Tabellen, manche „.doc“ sind RTF oder eigentlich .docx/.xlsx. */
async function importOld(file) {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer()), s = String.fromCharCode(...head).replace(/^﻿|^\xEF\xBB\xBF/, '').trimStart();
  const word = /\.(doc|dot)$/i.test(file.name), base = file.name.replace(/\.[^.]+$/, '');
  const as = ext => new File([file], base + '.' + ext, { type: file.type });
  if (head[0] === 0xD0 && head[1] === 0xCF && head[2] === 0x11 && head[3] === 0xE0) return importOffice(as(word ? 'doc' : 'xls'));
  if (head[0] === 0x50 && head[1] === 0x4B) return importOffice(as(word ? 'docx' : 'xlsx'));
  if (/^\{\\rtf/.test(s)) return importRtf(as('rtf'));
  if (/^</.test(s)) return importHtml(as('html'));   // HTML-Tabelle (auch „XML-Tabelle 2003“ wird als Text gezeigt)
  if (!word) return importText(as('csv'));   // Text-Export mit .xls-Endung (Tabulator/Semikolon)
  throw new Error('Unbekanntes Word-Format – bitte in Word als .docx speichern.');
}
// Text, Markdown und CSV → PDF (js/textpdf.js), dann wie eine PDF weiterverarbeiten. Kodierung: UTF-8, sonst Windows-1252 (ältere Excel-CSV)
async function importText(file) {
  const raw = new Uint8Array(await file.arrayBuffer());
  let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { text = new TextDecoder('windows-1252').decode(raw); }
  const n = file.name.toLowerCase(), kind = /\.csv$/.test(n) || /csv/.test(file.type) ? 'csv' : /\.(md|markdown)$/.test(n) || /markdown/.test(file.type) ? 'md' : 'txt';
  status(`${file.name} wird in PDF umgewandelt …`);
  const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
  const bytes = await TextPdf.build(PDFLib, { text, kind, title: file.name.replace(/\.[^.]+$/, ''), fonts: { fontkit: fk, regular, bold, mono } });
  await importPdf(new File([bytes], file.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
}
/* Gespeicherte Webseite (.html/.htm/.xhtml) und MHTML (.mht/.mhtml, „Webseite als einzelne Datei“) → PDF über den Textsatz.
   Nichts wird ausgeführt und nichts aus dem Netz geladen (CSP, Leitplanke 2): Bilder nur, wenn sie in der Datei stecken. */
async function importHtml(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  status(`${file.name} wird in PDF umgewandelt …`);
  const bytes = new Uint8Array(await file.arrayBuffer()), mhtml = /\.mht(ml)?$/i.test(file.name) || /^MIME-Version:|^From:|^Content-Type:\s*multipart\/related/im.test(new TextDecoder('latin1').decode(bytes.subarray(0, 600)));
  const src = mhtml ? Email.parseMhtml(bytes) : null;
  const r = await Office.html(src ? src.html : bytes, { images: src?.images, name: src?.title || file.name.replace(/\.[^.]+$/, '') });
  const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
  const pdf = await TextPdf.build(PDFLib, { blocks: r.blocks, title: r.title, fonts: { fontkit: fk, regular, bold, mono } });
  await importPdf(new File([pdf], file.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
  // Einschübe einzeln übersetzen (die Sprachdatei kennt sie als eigene Texte)
  const withImg = src || r.blocks.some(b => b.type === 'img') ? ' ' + I18N.t('und Bilder') : '';
  const remote = r.remoteImages ? ' ' + I18N.t(`${r.remoteImages} Bild(er) aus dem Internet wurden nicht geladen (PDFMy ruft keine fremden Adressen ab).`) : '';
  status(`${file.name} umgewandelt: Text, Überschriften, Listen, Tabellen${withImg} – vereinfacht, ohne Seitengestaltung.${remote} Für ein genaues Abbild die Seite im Browser über „Drucken → Als PDF speichern“ sichern.`);
}
// RTF: nur der Text mit Absätzen, Formatierungen und Bilder übernimmt PDFMy nicht
async function importRtf(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  // Mit Formatierung (app-v388): fett/kursiv, Überschriften, Listen, Tabellen, Bilder über denselben Satz wie Word; sonst nur Text
  if (Office.rtfDoc) try { return await importOffice(new File([file], file.name.replace(/\.[^.]+$/, '') + '.rtf', { type: 'application/rtf' })); } catch (e) { console.warn('RTF formatiert', e); }
  const text = Office.rtf(new Uint8Array(await file.arrayBuffer()));
  await importText(new File([text], file.name.replace(/\.[^.]+$/, '') + '.txt', { type: 'text/plain' }));
  status(`${file.name} umgewandelt. Aus RTF übernimmt PDFMy hier nur den Text.`);
}
// XPS (Windows-Druckformat): Text an seiner Position, Bilder, Linien und Flächen (Office.xpsPaint)
async function importXps(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  status(`${file.name} wird in PDF umgewandelt …`);
  const pages = await Office.xps(new Uint8Array(await file.arrayBuffer())), L = PDFLib, doc = await PDFDocument.create();
  doc.registerFontkit(await loadFontkit());
  const font = await doc.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true }), cs = new Set(font.getCharacterSet());
  for (const pg of pages) {
    const k = 72 / 96, page = doc.addPage([pg.w * k, pg.h * k]);
    if (Office.xpsPaint) { await Office.xpsPaint(L, doc, page, pg, { font, has: cp => cs.has(cp) }); continue; }   // Linien, Flächen, Farben, Reihenfolge (app-v388)
    for (const im of pg.images) {
      try { const e = im.jpg ? await doc.embedJpg(im.data) : await doc.embedPng(im.data); page.drawImage(e, { x: im.x * k, y: (pg.h - im.y - im.h) * k, width: im.w * k, height: im.h * k }); } catch (err) { console.warn('XPS-Bild', err); }
    }
    for (const t of pg.texts) {
      const s = [...t.text].filter(ch => cs.has(ch.codePointAt(0))).join(''); if (!s.trim()) continue;
      page.drawText(s, { x: t.x * k, y: (pg.h - t.y) * k, size: Math.max(1, t.size * k), font, color: L.rgb(0, 0, 0) });
    }
  }
  await importPdf(new File([await doc.save()], file.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
  status(`${file.name} umgewandelt. Aus XPS übernimmt PDFMy Text, Bilder, Linien und Flächen vereinfacht. Für ein exaktes Abbild über den Drucker „PDFMy“ drucken.`);
}
/* PowerPoint (.pptx, .ppsx, .potx, seit app-v401 auch .ppt/.pps/.pot) und Impress (.odp) → PDF mit fester Lage wie im Original (js/slides.js): Schriften mit gleicher
   Laufweite wie Calibri/Arial/Times (TEXT_FONTS), Bilder in GIF/BMP/WebP/SVG über den Browser in PNG. Danach wie eine PDF. */
async function importSlides(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  status(`${file.name} wird in PDF umgewandelt …`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Inhalt statt Endung: OLE-Verbunddatei = PowerPoint 97–2003, ZIP = .pptx/.odp (auch umbenannte Dateien)
  const cfb = bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0;
  const model = cfb ? Slides.ppt(bytes) : /\.odp$/i.test(file.name) ? await Slides.odp(bytes) : await Slides.pptx(bytes);
  const font = async (fam, bold, italic) => { const fp = 'vendor/' + TEXT_FONTS[fam][(bold ? 1 : 0) + (italic && fam !== 'mono' ? 2 : 0)]; return new Uint8Array(await asset('font:' + fp, fp)); };
  const MIME_IMG = { gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff' };
  const image = async (data, ext) => {   // Bildformate, die pdf-lib nicht kennt: im Browser dekodieren, als PNG einbetten (EMF/WMF bleiben außen vor)
    const type = MIME_IMG[ext]; if (!type) return null;
    try {
      const url = URL.createObjectURL(new Blob([data], { type })), im = new Image();
      try { im.src = url; await im.decode(); } finally { URL.revokeObjectURL(url); }
      const k = Math.min(1, 2400 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1)), c = Imaging.canvas(Math.max(1, Math.round((im.naturalWidth || 800) * k)), Math.max(1, Math.round((im.naturalHeight || 600) * k)));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const png = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/png'))).arrayBuffer()); freeCanvas(c);
      return { png };
    } catch { return null; }
  };
  const { bytes: pdf, missing } = await Slides.render(PDFLib, model, { fontkit: await loadFontkit(), font, image, title: file.name.replace(/\.[^.]+$/, ''), locale: I18N.info.bcp || 'de-DE' });
  await importPdf(new File([pdf], file.name.replace(/\.[^.]+$/, '') + '.pdf', { type: 'application/pdf' }));
  const sk = model.skipped, notes = [];
  if (sk.hidden) notes.push(`${sk.hidden} ausgeblendete Folie(n) weggelassen`);
  if (sk.charts) notes.push(`${sk.charts} Diagramm(e) nur als Platzhalter`);
  if (sk.smartart) notes.push(`${sk.smartart} SmartArt-Grafik(en) nur als Platzhalter`);
  if (missing + sk.images) notes.push(`${missing + sk.images} Bild(er) in einem nicht lesbaren Format (z. B. EMF) fehlen`);
  status(`${file.name}: ${model.slides.length} Folie(n) umgewandelt.`);
  // als Einblendung: die Abschlussmeldung des Imports überschreibt die Statuszeile
  if (notes.length) toast(`${file.name}: ${model.slides.length} Folie(n) umgewandelt.` + ` Hinweis: ${notes.join(', ')} – für ein exaktes Abbild in PowerPoint bzw. Impress „Als PDF speichern“.`, 10000);
  officeHint();
}
// Photoshop (PSD/PSB): das gespeicherte Gesamtbild (js/office.js psd) – wie ein Bild, aber unverändert (Modus „Original“, kein Zuschneiden)
async function importPsd(file) {
  await window.lateReady();   // Office/Folien/Archive: spätes Bündel
  status(`${file.name}: Photoshop-Bild wird gelesen …`);
  const im = Office.psd(new Uint8Array(await file.arrayBuffer())), k = Math.min(1, MAX_SIDE / Math.max(im.width, im.height));
  const full = Imaging.canvas(im.width, im.height); full.getContext('2d').putImageData(new ImageData(im.rgba, im.width, im.height), 0, 0);
  const c = Imaging.canvas(Math.round(im.width * k), Math.round(im.height * k)); c.getContext('2d').drawImage(full, 0, 0, c.width, c.height); freeCanvas(full);
  const was = asIsImport; asIsImport = true;
  try { state.pages.push(await scanAsync(c, file.name)); } finally { asIsImport = was; }
}
async function importImage(file, fromCamera) {
  if (isTiff(file) || isHeic(file)) {
    let bmp = null;
    if (isHeic(file)) try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {}   // Safari kann HEIC selbst
    if (!bmp) {
      status(isHeic(file) ? `${file.name}: iPhone-Foto (HEIC) wird umgewandelt …` : `${file.name}: TIFF-Datei wird umgewandelt …`);
      const cs = isHeic(file) ? await heicCanvases(file) : await tiffCanvases(file);
      state.pages.push(...await Promise.all(cs.map((c, i) => scanAsync(c, cs.length > 1 ? `${file.name} (${i + 1}/${cs.length})` : file.name, fromCamera))));
      return;
    }
    bmp.close?.();
  }
  const bmp = await loadBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = Imaging.canvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  // Verlustfreie Bilddateien (PNG, GIF, WebP, BMP) mit glatten Farbflächen sind keine Scans: nicht aufbereiten (Meldung 2026-0009)
  const lossless = /^image\/(png|gif|webp|bmp)$/i.test(file.type) || /\.(png|gif|webp|bmp)$/i.test(file.name);
  let digital = false; if (!fromCamera && !state.fromScanner && lossless) try { digital = Imaging.isDigital(c); } catch {}
  const was = digitalImport; digitalImport = digital;
  try { state.pages.push(await scanAsync(c, file.name, fromCamera)); } finally { digitalImport = was; }
}
/* Scan-Aufbereitung für Fotos, Bilddateien und gescannte PDF-Seiten: zuschneiden, gerade richten, aufbereiten (Imaging.prepScan) */
// Foto-Scan (state.scanPhoto = 'color' | 'gray'): Foto ausschneiden, nicht geraderichten (das Geraderichten richtet sich nach Textzeilen),
// Farben bzw. Grautöne unverändert lassen; Fotos werden nicht per Texterkennung gelesen
const scanOpts = fromCamera => VIEW_ONLY ? { crop: false, straighten: false, fromCamera: false, mode: 'original' }   // Betrachter: genau wie eingereicht (Ausweiskopie nicht zuschneiden)
  : asIsImport ? { crop: false, straighten: false, fromCamera: false, mode: 'original', photo: true }
  : digitalImport ? { crop: false, straighten: false, fromCamera: false, mode: 'original' }
  : state.scanPhoto && state.scanPhoto !== 'auto' ? { crop: true, straighten: false, fromCamera: false, mode: state.scanPhoto === 'gray' ? 'gray' : 'original', photo: true }
  : { crop: S.autoCrop, straighten: S.autoDeskew, fromCamera, mode: state.scanPhoto === 'auto' ? 'auto' : S.mode, detectPhoto: state.scanPhoto === 'auto' };
// Erkannte Art beim Scan „Automatisch“ – steht in der Seitenbeschriftung
const SCAN_KIND_LABEL = r => I18N.t(r.photo ? 'Foto' : r.autoMode === 'original' ? 'Bildseite' : r.autoMode === 'colordoc' ? 'Farbdokument' : r.autoMode === 'bw' ? 'Schwarzweiß-Dokument' : 'Graustufen-Dokument');   // „Automatisch“: Fotos selbst erkennen
function scanPage(r, label, lowRes, mode) {
  const note = [r.cropped && 'zugeschnitten', r.angle && `${I18N.fmtNum(r.angle)}° gerade gerichtet`].filter(Boolean).join(', ');
  const p = { id: ++uid, kind: 'image', orig: r.orig, mode, rotation: 0, annots: [], ocr: null, native: null, label: label + (note ? ` (${note})` : ''), lowRes };
  if (r.autoMode) p.autoMode = r.autoMode;
  if (r.angle) p.skew = r.angle;   // automatisch weggedrehter Winkel – „Gerade ausrichten“ → „Wie gescannt“ nimmt ihn zurück
  p.processed = r.processed; p.w = p.processed.width; p.h = p.processed.height; p.thumb = null; p.thumbL = null;   // wie reprocess()
  return p;
}
function addScan(c, label, fromCamera = false) {
  const lowRes = !!c.lowRes || c.width < 1000;   // vor dem Zuschneiden merken
  const up = c.upScale || 1, p = scanPage(Imaging.prepScan(c, { ...scanOpts(fromCamera), up }), label, lowRes, S.mode);
  if (up > 1) p.upScale = up;   // kleine Handy-Aufnahme, vergrößert: beim Neu-Aufbereiten wieder nachschärfen
  readQr(p, p.orig);
  state.pages.push(p);
}
/* Wie addScan, aber in einem Worker (js/scanw.js) und ohne die Seite einzufügen – der Aufrufer fügt die Seiten in ihrer Reihenfolge ein.
   Ohne Worker-Unterstützung oder bei Fehlern im Hauptprogramm; das Ergebnis ist dasselbe. */
const scanPool = workerPool('js/scanw.js', 6);
/* Seitenbreite einer Bildseite in pt: A4-Breite – außer bei Fotos und Karten, die vom Scannerglas ausgeschnitten wurden: die behalten ihre
   echte Größe (Anteil der Glasbreite × Breite der Vorlage). Sonst würde eine Scheckkarte auf 21 cm aufgeblasen und grob (Meldung 2026-0021). */
const imgPageW = p => p.physW || 595.28;
function setPhysW(p, r, c, fromCamera) { if (!fromCamera && r.photo && r.cropped && r.frac > 0 && r.frac < 0.95) p.physW = r.frac * (c.ptW || 595.28); }
async function scanAsync(c, label, fromCamera = false) {
  const lowRes = !!c.lowRes || c.width < 1000, o = scanOpts(fromCamera), mode = o.mode;
  if (scanPool.ok() && typeof QR !== 'undefined') {
    try {
      const r = await scanPool.post({ bmp: await createImageBitmap(c), o }, m => [m.bmp]);
      if (!r.error) {
        const p = scanPage({ ...r, orig: r.orig ? bmpCanvas(r.orig) : c, processed: bmpCanvas(r.processed) }, label, lowRes, mode);
        if (o.photo || r.photo) { p.photo = true; p.mode = 'original'; }
        setPhysW(p, r, c, fromCamera);
        if (o.detectPhoto) p.label += ' – ' + SCAN_KIND_LABEL(r);
        qrTexts(p, r.qr);
        return p;
      }
      console.warn('Scan-Worker:', r.error);
    } catch (e) { console.warn('Scan-Worker:', e); }
  }
  const r = Imaging.prepScan(c, o), p = scanPage(r, label, lowRes, mode);
  if (o.photo || r.photo) { p.photo = true; p.mode = 'original'; }
  setPhysW(p, r, c, fromCamera);
  if (o.detectPhoto) p.label += ' – ' + SCAN_KIND_LABEL(r);
  readQr(p, p.orig);
  return p;
}
// ImageBitmap aus einem Worker → Canvas wie im Hauptprogramm
function bmpCanvas(b) {
  const c = Imaging.canvas(b.width, b.height); c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0); b.close?.();
  return c;
}
// Gescannte PDF-Seite = kein Text, aber Bildinhalt (typisch für Multifunktionsgeräte)
const IMG_OPS = () => new Set([pdfjsLib.OPS.paintImageXObject, pdfjsLib.OPS.paintInlineImageXObject, pdfjsLib.OPS.paintJpegXObject].filter(x => x != null));
async function isScannedPage(pg) {
  const ops = await pg.getOperatorList({ intent: 'print' }), img = IMG_OPS();
  return ops.fnArray.some(f => img.has(f));
}

// PDF-Reparatur ohne Server: alle noch lesbaren Objekte einlesen (pdf-lib, fehlertolerant), Seiten einsammeln
// und mit neuem Seitenbaum, Katalog und Querverweistabelle neu schreiben.
async function repairPdf(bytes) {
  const { PDFParser, PDFWriter, PDFDict, PDFRef, PDFArray } = PDFLib;
  // Abgeschnittene Datei: nur bis zum letzten vollständigen Objekt („endobj“) lesen
  const end = [101, 110, 100, 111, 98, 106]; let cut = bytes.length;
  for (let i = bytes.length - end.length; i >= 0; i--) if (end.every((c, k) => bytes[i + k] === c)) { cut = i + end.length; break; }
  const src = cut < bytes.length ? Uint8Array.from([...bytes.subarray(0, cut), 10]) : bytes;
  const ctx = await PDFParser.forBytesWithOptions(src, Infinity, false, false).parseDocument();
  const T = PDFName.of('Type'), pages = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj?.dict;
    if (dict?.get(T) === PDFName.of('Page') && dict.get(PDFName.of('MediaBox'))) pages.push([ref, dict]);
  }
  // Reihenfolge wie im Original: vorhandener Seitenbaum zuerst, sonst nach Objektnummer
  const order = [];
  const walk = node => { const d = node instanceof PDFRef ? ctx.lookup(node) : node; const kids = d?.get?.(PDFName.of('Kids')); if (kids instanceof PDFArray) kids.asArray().forEach(k => { const kd = ctx.lookup(k); if (kd?.get?.(T) === PDFName.of('Page')) order.push(k.toString()); else walk(k); }); };
  try { walk(ctx.lookup(ctx.trailerInfo.Root)?.get(PDFName.of('Pages'))); } catch {}
  const pos = r => { const i = order.indexOf(r.toString()); return i < 0 ? 1e6 + r.objectNumber : i; };
  pages.sort((a, b) => pos(a[0]) - pos(b[0]));
  if (!pages.length) throw new Error('keine Seiten');
  const pagesRef = ctx.nextRef();
  for (const [, d] of pages) d.set(PDFName.of('Parent'), pagesRef);
  ctx.assign(pagesRef, ctx.obj({ Type: 'Pages', Kids: pages.map(p => p[0]), Count: pages.length }));
  const root = ctx.register(ctx.obj({ Type: 'Catalog', Pages: pagesRef }));
  ctx.trailerInfo = { Root: root };
  const out = await PDFWriter.forContext(ctx, 50).serializeToBuffer();
  return { bytes: out, pages: pages.length };
}

/* Markierungen aus anderen PDF-Programmen bearbeitbar übernehmen (Highlight, Underline, StrikeOut, Squiggly):
   aus der Arbeitskopie entfernen – sonst stünden sie doppelt im Seitenbild und in der gespeicherten Datei – und als PDFMy-Markierung
   anlegen (Farbe, Art, Kommentar und Autor bleiben). Digital signierte PDFs und ausgeblendete Markierungen bleiben unangetastet. */
const MARKUP = { Highlight: 'hl', Underline: 'ul', Squiggly: 'ul', StrikeOut: 'st' };
// Gibt es auf irgendeiner Seite eine sichtbare Markierung? Über die Anmerkungsdaten von pdf.js, je 16 Seiten gleichzeitig
async function hasMarkup(js) {
  if (!js) return true;   // ohne pdf.js-Dokument wie bisher gründlich prüfen
  for (let a = 1; a <= js.numPages; a += 16) {
    const nums = []; for (let n = a; n < a + 16 && n <= js.numPages; n++) nums.push(n);
    const found = await Promise.all(nums.map(async n => {
      try { return (await (await js.getPage(n)).getAnnotations()).some(x => MARKUP[x.subtype] && !(x.annotationFlags & 2)); } catch { return true; }
    }));
    if (found.some(Boolean)) return true;
  }
  return false;
}
async function importMarkup(d) {
  const raw = d.bytes instanceof Uint8Array ? d.bytes : new Uint8Array(d.bytes);
  // Schnelltest direkt in den Bytes: Markierung im Klartext – oder komprimierte Objekt-Streams (dann steht sie nicht lesbar in der Datei).
  // Signierte Dateien bleiben unangetastet.
  const names = PdfVerify.scanNames(raw, ['Highlight', 'Underline', 'StrikeOut', 'Squiggly', 'ObjStm', 'ByteRange', 'Redact']);
  d.byteRange = names.has('ByteRange');   // gemerkt für das Öffnen und die Signaturprüfung – die Datei wird nur einmal durchsucht
  if (d.byteRange || !names.size) return null;
  // Nur komprimiert und groß: erst über pdf.js nachsehen, ob es überhaupt sichtbare Markierungen gibt – pdf-lib lädt sonst die ganze
  // Datei umsonst in den Speicher. Kleine Dateien lädt pdf-lib schneller, als pdf.js alle Seiten durchsieht (gemessen: 1500 Seiten, 0,4 MB).
  if (!['Highlight', 'Underline', 'StrikeOut', 'Squiggly', 'Redact'].some(n => names.has(n)) && raw.length > 8e6 && !(await hasMarkup(d.js))) return null;
  const lib = await PDFDocument.load(raw, { ignoreEncryption: true, updateMetadata: false });
  if (lib.isEncrypted) return null;
  // Schwärzungsmarkierungen aus anderen Programmen (S21, app-v388): werden zu PDFMy-Schwärzungen und beim Speichern angewendet
  let red = null;
  if (window.Schwaerzen) try { red = Schwaerzen.readRedacts(lib, PDFLib); if (red.size) Schwaerzen.dropRedacts(lib, PDFLib); else red = null; } catch (e) { console.warn('Schwärzungsmarkierungen', e); red = null; }
  const found = new Map(), num = x => (x && typeof x.asNumber === 'function') ? x.asNumber() : +String(x);
  let n = 0;
  lib.getPages().forEach((page, pi) => {
    const arr = page.node.Annots(); if (!arr) return;
    const drop = new Set(), replies = [];
    // Antworten und Status (Text-Anmerkungen mit /IRT) einsammeln – sie wandern mit der Markierung (js/kommentare.js)
    for (let k = 0; k < arr.size(); k++) {
      const ref = arr.get(k), dict = lib.context.lookup(ref);
      if (!(dict instanceof PDFLib.PDFDict) || String(dict.get(PDFName.of('Subtype'))) !== '/Text') continue;
      const irt = dict.get(PDFName.of('IRT')); if (!irt) continue;
      const s = key => { try { const v = dict.lookup(PDFName.of(key)); return v?.decodeText ? v.decodeText().trim() : v ? String(v).replace(/^\//, '') : ''; } catch { return ''; } };
      replies.push({ ref: String(ref), irt: String(irt), contents: s('Contents'), by: s('T'), m: s('M'), stateModel: s('StateModel'), state: s('State'), popup: dict.get(PDFName.of('Popup')) });
    }
    const thr = Kommentare.threads(replies);
    for (let k = 0; k < arr.size(); k++) {
      const ref = arr.get(k), dict = lib.context.lookup(ref);
      if (!(dict instanceof PDFLib.PDFDict)) continue;
      const style = MARKUP[String(dict.get(PDFName.of('Subtype')) || '').slice(1)]; if (!style) continue;
      if (num(dict.lookup(PDFName.of('F')) ?? 0) & 2) continue;   // ausgeblendet
      const q = dict.lookup(PDFName.of('QuadPoints')); if (!(q instanceof PDFLib.PDFArray) || q.size() < 8) continue;
      const col = dict.lookup(PDFName.of('C')), c = col instanceof PDFLib.PDFArray && col.size() === 3 ? col.asArray().map(num) : null;
      const txt = key => { try { return dict.lookup(PDFName.of(key))?.decodeText?.().trim() || ''; } catch { return ''; } };
      const list = found.get(pi) || []; found.set(pi, list);
      const th = thr.get(String(ref));
      list.push({ quads: q.asArray().map(num), style, color: c ? '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('') : '#ffd400', comment: txt('Contents'), author: txt('T'), ...(th ? { replies: th.replies, state: th.state, stateBy: th.stateBy, stateT: th.stateT } : {}) });
      drop.add(String(ref)); const pop = dict.get(PDFName.of('Popup')); if (pop) drop.add(String(pop));   // zugehöriges Kommentarfenster
      for (const r of replies) if (r.irt === String(ref)) { drop.add(r.ref); if (r.popup) drop.add(String(r.popup)); }   // Antworten und Status
    }
    for (let k = arr.size() - 1; k >= 0; k--) if (drop.has(String(arr.get(k)))) { arr.remove(k); n++; }
  });
  if (!found.size && !red) return null;
  d.base = d.filled = await lib.save(); d.lib = null; d.markup = found; d.redacts = red;
  if (red) toast(I18N.t(`Die Datei enthält ${[...red.values()].reduce((s, l) => s + l.length, 0)} Schwärzungsmarkierung(en) aus einem anderen Programm. PDFMy zeigt sie als Schwärzung an und entfernt den Text darunter beim Speichern endgültig.`), 12000);
  const oldJs = d.js; d.js = await openPdf(d.filled.slice()); freeJsLater(oldJs);
  status(`${[...found.values()].reduce((s, l) => s + l.length, 0)} Markierung(en) aus der Datei übernommen – lassen sich umfärben und löschen.`);
  return d.js;
}
// QuadPoints (PDF-Koordinaten) → PDFMy-Markierung (Seite normiert, ein Rechteck je Zeile)
function markupAnnot(m, vp) {
  const rs = [];
  for (let k = 0; k + 7 < m.quads.length; k += 8) {
    const pts = [0, 2, 4, 6].map(j => vp.convertToViewportPoint(m.quads[k + j], m.quads[k + j + 1]));
    const xs = pts.map(p => p[0] / vp.width), ys = pts.map(p => p[1] / vp.height);
    const r = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    if (r.w > 0.001 && r.h > 0.001) rs.push(r);
  }
  if (!rs.length) return null;
  const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.h));
  return { id: ++uid, type: 'hl', color: m.color, style: m.style, imp: true, comment: m.comment, author: m.author, text: '',
    ...(m.replies?.length ? { replies: m.replies } : {}), ...(m.state ? { state: m.state, stateBy: m.stateBy, stateT: m.stateT } : {}),
    x: x0, y: y0, w: x1 - x0, h: y1 - y0, rects: rs.map(r => ({ x: (r.x - x0) / (x1 - x0), y: (r.y - y0) / (y1 - y0), w: r.w / (x1 - x0), h: r.h / (y1 - y0) })) };
}
async function importPdf(file) {
  let bytes = new Uint8Array(await file.arrayBuffer()), password = null, retry = null, js;
  /* Leere oder fremde Datei statt PDF (Meldung 2026-0027): Anhänge aus dem klassischen Outlook kommen beim Ziehen oder „Öffnen mit“
     manchmal leer bzw. als Verweis an – dann verständlich sagen, wie es geht, statt „beschädigt“ */
  if (!bytes.length || !new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%' + 'PDF'))
    throw new Error(I18N.t(bytes.length ? 'Das ist keine PDF-Datei (der Inhalt passt nicht zur Endung .pdf).' : 'Die Datei ist leer.') + ' ' + I18N.t('Bei Anhängen aus Outlook: den Anhang zuerst speichern (Rechtsklick → „Speichern unter“) und dann in PDFMy öffnen.'));
  // Passwortgeschützt? Passwort abfragen, Datei für die Weiterverarbeitung entschlüsseln
  for (;;) {
    try { js = await openPdf(bytes.slice(), { password: password ?? undefined }); break; }
    catch (e) {
      if (e.name !== 'PasswordException') {
        // Beschädigte PDF (z. B. abgebrochener Download, unvollständiger Anhang): lesbare Seiten retten, einmal versuchen
        if (file.repaired) throw new Error('Die Datei ist zu stark beschädigt – es ließen sich keine Seiten retten.');
        const fixed = await repairPdf(bytes).catch(() => null);
        if (!fixed) throw new Error('Die Datei ist beschädigt und ließ sich nicht reparieren.');
        bytes = fixed.bytes; file.repaired = fixed.pages;
        continue;
      }
      // Zugangscode einer Unterschriftsanfrage: zweiter Versuch ohne Leerzeichen/Bindestriche und in Großbuchstaben (js/sigreq.js)
      if (retry != null) { password = retry; retry = null; continue; }
      password = await askPassword(file.name, e.code === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD);
      if (password == null) { const err = new Error('abgebrochen'); err.name = 'AbortError'; throw err; }
      const norm = password.replace(/[\s-]+/g, '').toUpperCase(); if (norm !== password && /^[A-Z0-9]{8,32}$/.test(norm)) retry = norm;
    }
  }
  if (file.repaired) { toast(`„${file.name}“ war beschädigt und wurde repariert: ${file.repaired === 1 ? `${file.repaired} Seite` : `${file.repaired} Seiten`} gerettet. Bitte prüfen und neu speichern.`, 9000); logLine(`Reparatur: ${file.name}, ${file.repaired} Seite(n)`); }
  if (password != null) {
    status(`Entsperre ${file.name} …`);
    const C = await getCrypt();
    const doc = await C.PDFDocument.load(bytes, { ignoreEncryption: true, password, updateMetadata: false });
    bytes = await doc.save();
    js = await openPdf(bytes.slice());
  }
  if (!js.numPages) throw new Error('Die PDF enthält keine Seiten.');
  const docIdx = state.docs.push({ bytes, js, lib: null, name: file.name, unlocked: password != null, repaired: file.repaired || 0, handle: window.pdfmyHandles?.get(file) || null }) - 1;
  try { js = (await importMarkup(state.docs[docIdx])) || js; } catch (e) { console.warn('Markierungen übernehmen:', e); }
  const formCheck = detectForm(docIdx);   // läuft parallel; Anzeige erst, wenn die Seiten da sind
  window.readOutline?.(docIdx);          // Lesezeichen für „Inhalt“ (js/pro.js)
  window.checkSignatures?.(docIdx, file);   // digitale Signaturen prüfen (js/pro.js, Original-Bytes der Datei)
  // ZUGFeRD/Factur-X/XRechnung im PDF eingebettet? Dann gelten die XML-Daten
  try {
    for (const a of await pdfAttachments(js)) {
      if (!/\.xml$/i.test(a.filename || '') || !a.content) continue;
      const xml = EInvoice.decode(a.content), d = EInvoice.parse(xml);
      if (d) { state.einv = { data: d, xml, xmlName: a.filename, original: password == null ? bytes.slice() : null, docIdx }; status(`E-Rechnung erkannt (${d.format}) – Daten aus dem eingebetteten XML übernommen.`); break; }
    }
  } catch (e) { console.warn('E-Rechnung:', e); }
  try { for (const a of await pdfAttachments(js)) if (a.filename === window.SigReq?.FILE && a.content) window.reqLoad?.(new TextDecoder().decode(a.content), docIdx, bytes, password); } catch (e) { console.warn('Unterschriftsanfrage:', e); }
  // Dateianhänge der Vorlage (Tabellen, Fotos, XML …) reisen beim Speichern mit – anzeigen, speichern, entfernen: Menü → Dateianhänge
  try {
    const own = (await pdfAttachments(js)).filter(a => a.content && a.filename && a.filename !== window.SigReq?.FILE);
    for (const a of own) state.files.push({ name: a.filename, data: new Uint8Array(a.content), desc: a.description || '', from: docIdx });
    if (own.length) setTimeout(() => status(own.length === 1 ? 'Die PDF enthält einen Dateianhang – Menü → Dateianhänge.' : `Die PDF enthält ${own.length} Dateianhänge – Menü → Dateianhänge.`), 1200);
    window.attRefresh?.();
  } catch (e) { console.warn('Dateianhänge:', e); }
  // Scanseiten werden parallel in Workern aufbereitet, während die nächsten Seiten gezeichnet werden; eingefügt wird in Seitenreihenfolge
  await formCheck;
  // Vollbild-Scan mit Formularfeldern oder Signatur: nicht als Bild übernehmen – Felder und Signatur gingen sonst ohne Meldung verloren
  const keepLive = state.docs[docIdx].fields?.length > 0 || (state.docs[docIdx].byteRange ?? PdfVerify.hasSignature(bytes));
  const pend = [], flush = async (keep = 0) => { while (pend.length > keep) state.pages.push(await pend.shift()); };
  const lost = []; let gone = 0;   // eine unlesbare Seite darf die folgenden nicht kosten
  for (let i = 1; i <= js.numPages; i++) {
    let pg; try { pg = await js.getPage(i); } catch (e) { noteError(e, `Seite ${i} lesen`); lost.push(i); gone++; continue; }
    const tc = await pg.getTextContent().catch(e => { noteError(e, `Text S. ${i}`); lost.push(i); return { items: [] }; });
    const text = tc.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').trim();
    const p = { id: ++uid, kind: 'pdf', docIdx, pageIdx: i - 1, rotation: pg.rotate || 0, annots: [], ocr: null,
      native: text.length > 20 ? text : null, hasText: /\S/.test(text), label: `${file.name} S. ${i}` };
    // Zusatzfunktionen pro Seite dürfen das Öffnen nicht abbrechen (Fehlerbericht 26.10.2026: nach Seite 1 abgebrochen)
    try {
      const mk = state.docs[docIdx].markup?.get(i - 1);
      if (mk) { const vp = pg.getViewport({ scale: 1, rotation: p.rotation }); for (const m of mk) { const an = markupAnnot(m, vp); if (an) p.annots.push(an); } }
      const rdm = state.docs[docIdx].redacts?.get(i - 1);
      if (rdm) { const vp = pg.getViewport({ scale: 1, rotation: p.rotation }); for (const m of rdm) for (const c of Schwaerzen.toCovers(m, (x, y) => vp.convertToViewportPoint(x, y), vp.width, vp.height)) p.annots.push({ id: ++uid, ...c }); }
    } catch (e) { noteError(e, `Markierungen S. ${i}`); }
    if (!p.native && S.scanPdf && !keepLive && await isScannedPage(pg)) {
      // Scan-PDF: Seite als Bild übernehmen und wie einen Scan aufbereiten (gerade richten, Ausrichtung, Kompakt-Speicherung)
      status(`Bereite Scan auf: ${file.name}, Seite ${i} von ${js.numPages} …`, (i - 1) / js.numPages);
      const vp = pg.getViewport({ scale: 1 });
      const dpi = Math.min(300, MAX_SIDE * 72 / Math.max(vp.width, vp.height));
      const rc = await renderPdf(p, dpi); rc.ptW = vp.width;   // Breite der Vorlage in pt – für Karten in echter Größe
      pend.push(scanAsync(rc, `${file.name} S. ${i}`));
      await flush(scanPool.size() + 2);   // höchstens so viele Seiten gleichzeitig in Arbeit (Speicher)
      continue;
    }
    // Große Dokumente: nur die ersten Seiten sofort zeichnen, die übrigen erst, wenn sie sichtbar werden (Maße aus dem Seitenformat)
    const lazy = () => { const vp = pg.getViewport({ scale: 120 / 72, rotation: p.rotation }); p.w = Math.round(vp.width); p.h = Math.round(vp.height); if (p.native || p.hasText) p.blank = false; };
    if (i <= PREVIEW_EAGER) { try { await renderPdfPreview(p); } catch (e) { noteError(e, `Vorschau S. ${i}`); lazy(); } }   // Vorschau später nachzeichnen statt abbrechen
    else lazy();
    if (i % 25 === 0) status(`Öffne ${file.name}: Seite ${i} von ${js.numPages} …`, i / js.numPages);
    if (i <= 2) try { readQr(p, await renderPdf(p, 200)); } catch (e) { console.warn('QR', e); }   // Zahl-QR steht auf den ersten Seiten
    await flush();
    state.pages.push(p);
  }
  await flush();
  await formCheck;
  if (lost.length) {
    if (gone === js.numPages) throw new Error('Die Datei ist zu stark beschädigt – es ließen sich keine Seiten retten.');
    toast(`„${file.name}“ ist beschädigt: ${lost.length} von ${js.numPages} Seiten fehlen oder sind unvollständig (S. ${lost.slice(0, 12).join(', ')}${lost.length > 12 ? ' …' : ''}). Bitte das Original neu beschaffen.`, 12000);
    logLine(`Beschädigte Seiten in ${file.name}: ${lost.join(', ')}`);
  }
  try { renderForm(); } catch (e) { noteError(e, 'Formular anzeigen'); }   // die Seiten sind schon da – nicht als „nicht geöffnet“ melden
  try { window.reqAfterImport?.(docIdx); } catch (e) { noteError(e, 'Unterschriftsanfrage'); }
}

// "Automatisch": Bildseiten (Titelbild, Plakat) bleiben unverändert, farbige Seiten behalten Farbe, alle anderen werden als Dokument
// (Graustufen, Papier weiß) aufbereitet
function effMode(p) {
  if (p.mode !== 'auto') return p.mode;
  return p.autoMode ||= Imaging.isPictorial(p.orig) || Imaging.isCardOnGlass(p.orig) ? 'original' : Imaging.isColorful(p.orig) ? 'colordoc' : 'document';
}
function reprocess(p) {
  p.processed = Imaging.enhance(p.orig, effMode(p), p.upScale || 1);
  p.w = p.processed.width; p.h = p.processed.height; p.thumb = null; p.thumbL = null; p.blank = p.separator ? true : undefined;
}

async function renderPdf(p, dpi) {
  const pg = await state.docs[p.docIdx].js.getPage(p.pageIdx + 1);
  // Browser-Canvas sind begrenzt: sehr große Seiten (Pläne) blieben sonst ohne Meldung leer
  const v0 = pg.getViewport({ scale: 1, rotation: p.rotation }), vp = pg.getViewport({ scale: Math.min(dpi / 72, 8000 / Math.max(v0.width, v0.height)), rotation: p.rotation });
  p.ptW = v0.width; p.ptH = v0.height;
  const c = Imaging.canvas(Math.round(vp.width), Math.round(vp.height));
  const ctx = c.getContext('2d');
  // intent 'print' rendert ohne requestAnimationFrame – läuft so auch in Hintergrund-Tabs weiter.
  // Manche Formularfelder bringen den Renderer zum Absturz („Cannot read properties of null“, Fehlerbericht 26.10.2026, S. 4–6
  // eines Formulars): dann mit den gespeicherten Feldansichten, notfalls ganz ohne Feldebene zeichnen – der Seiteninhalt kommt immer
  const AM = pdfjsLib.AnnotationMode, modes = [undefined, AM?.ENABLE_FORMS, AM?.DISABLE];   // Standard zeichnet alles; ENABLE_FORMS ohne Felder, aber mit Kommentaren
  for (const [k, mode] of modes.entries()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    try { await pg.render({ canvasContext: ctx, viewport: vp, intent: 'print', ...(mode != null ? { annotationMode: mode } : {}) }).promise; return c; }
    catch (e) {
      if (k === modes.length - 1) throw e;
      if (k === 0) {
        noteError(e, `Seite ${p.pageIdx + 1} zeichnen (Rückfall ohne Formularfelder)`);
        const d = state.docs[p.docIdx]; if (d && !d.renderWarned) { d.renderWarned = true; toast(I18N.t('Einige Formularfelder lassen sich nicht anzeigen – bitte die Eingaben rechts im Formularbereich prüfen.'), 9000); }
      }
    }
  }
  return c;
}
const PREVIEW_EAGER = 6;   // so viele Seiten werden beim Öffnen sofort gezeichnet
// Vorschaubild einer PDF-Seite bei Bedarf zeichnen (einmal, auch bei gleichzeitigen Anfragen)
function ensurePreview(p) {
  if (!p || p.processed || p.kind !== 'pdf') return Promise.resolve();
  return p._pv ||= renderPdfPreview(p).catch(e => console.warn('Vorschau', e)).finally(() => { p._pv = null; });
}
// Vorschauen in der Seitenleiste und in der Übersicht erst zeichnen, wenn sie in Sichtweite kommen
const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
const lazyObs = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  for (const e of es) {
    if (!e.isIntersecting) continue;
    const img = e.target; lazyObs.unobserve(img);
    const p = state.pages.find(x => x.id === +img.dataset.pid); if (!p) continue;
    ensurePreview(p).then(() => {
      if (!p.processed) return;
      if (img.dataset.large) { p.thumbL ||= makeThumbL(p.processed); img.src = p.thumbL; }
      else { p.thumb ||= makeThumb(p.processed); img.src = p.thumb; }
      if (p.blank === undefined) p.blank = Imaging.isBlank(p.processed);
    });
  }
}, { rootMargin: '600px 0px' }) : null;
function lazyImg(img, p, large) {
  img.src = BLANK_IMG; img.style.aspectRatio = `${p.w || 1} / ${p.h || 1.414}`; img.style.background = '#fff'; img.dataset.pid = p.id;
  if (large) img.dataset.large = '1';
  if (lazyObs) lazyObs.observe(img); else ensurePreview(p).then(() => { if (p.processed) img.src = large ? (p.thumbL ||= makeThumbL(p.processed)) : (p.thumb ||= makeThumb(p.processed)); });
}
const PREVIEW_KEEP = 60, previewLRU = [];
function previewUsed(p) {
  if (p.kind !== 'pdf') return;
  const k = previewLRU.indexOf(p); if (k >= 0) previewLRU.splice(k, 1); previewLRU.push(p);
  while (previewLRU.length > PREVIEW_KEEP) {
    const old = previewLRU.shift();
    if (old === cur() || old._pv) { previewLRU.push(old); if (previewLRU.length > PREVIEW_KEEP + 5) break; continue; }
    if (old.processed) { old.processed.width = 0; old.processed = null; }   // Bild freigeben – Vorschau (thumb) und Maße bleiben, neu zeichnen bei Bedarf
  }
}
// Seiten mit echtem Text (p.native, auch kurz: p.hasText) sind nie leer – auch wenn nur eine kurze Zeile darauf steht (sonst entfernte „Leerseiten weglassen“ sie)
async function renderPdfPreview(p) { p.processed = await renderPdf(p, 120); previewUsed(p); p.w = p.processed.width; p.h = p.processed.height; p.thumb = null; p.thumbL = null; p.blank = p.separator ? true : p.native || p.hasText ? false : undefined; }

const turn = (c, dir) => dir === 180 ? Imaging.rotate90(Imaging.rotate90(c, 90), 90) : Imaging.rotate90(c, dir);
function rotRect(r, dir) {
  const { x, y, w = 0, h = 0 } = r;
  if (dir === 90) { r.x = 1 - (y + h); r.y = x; } else { r.x = y; r.y = 1 - (x + w); }
  r.w = h; r.h = w;
}
async function rotatePage(p, dir) {
  const oldW = p.w;
  if (p.kind === 'image') { p.orig = turn(p.orig, dir); reprocess(p); }
  else { p.rotation = (p.rotation + dir + 360) % 360; await renderPdfPreview(p); }
  const steps = dir === 180 ? [90, 90] : [dir];
  for (const st of steps) {
    for (const a of p.annots) { rotRect(a, st); if (a.rects) a.rects.forEach(r => rotRect(r, st)); }
    if (p.ocr) { p.ocr.words.forEach(w => rotRect(w, st)); p.ocr.allWords?.forEach(w => rotRect(w, st)); }
  }
  for (const a of p.annots) if ((a.type === 'text' || a.type === 'note') && dir !== 180) a.fs *= oldW / p.w;
  for (const a of p.annots) if (a.type === 'note') { a.w = 0.26; a.x = clamp(a.x, 0, 0.74); }   // Notizen bleiben Notizzettel
  state.dirty = true;
}

/* ---------- Seitenleiste ---------- */
function makeThumb(c) {
  const t = Imaging.canvas(150, Math.round(c.height * 150 / c.width));
  t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.7);
}
const thumbBadge = p => p.photo ? 'Foto' : p.blank ? 'leer' : p.native ? 'Text' : p.ocr ? 'OCR ✓' : p.busy ? 'OCR …' : p.failed ? 'OCR ✗' : (S.autoOcr && p.kind === 'image' && !p.ocr && !p.failed) ? 'OCR wartet' : '';
function renderThumbs() {
  const box = $('#thumbs');
  const key = state.pages.map(p => `${p.id}:${thumbBadge(p)}:${hitCount(p)}:${state.picked.has(p.id) ? 1 : 0}:${p.splitAfter ? 1 : 0}`).join('|') + '#' + state.query;
  if (key === renderThumbs.key && box.children.length === state.pages.length) {
    [...box.children].forEach((d, i) => { const on = i === state.sel; d.classList.toggle('sel', on); if (on) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); });
    return;
  }
  // Fokus und Scrollposition beim Neuaufbau behalten – sonst springt beides, sobald die Texterkennung eine Seite fertig hat (Lücke U43)
  const focusIdx = box.contains(document.activeElement) ? [...box.children].indexOf(document.activeElement.closest('.thumb')) : -1, scroll = [box.scrollTop, box.scrollLeft];
  renderThumbs.key = key; box.innerHTML = '';
  state.pages.forEach((p, i) => {
    if (!p.thumb && p.processed && i < 24) p.thumb = makeThumb(p.processed);
    if (p.blank === undefined && p.processed) p.blank = Imaging.isBlank(p.processed);
    const d = document.createElement('div');
    d.className = 'thumb' + (i === state.sel ? ' sel' : '') + (state.picked.has(p.id) ? ' picked' : '') + (p.splitAfter ? ' split' : '');
    d.draggable = true; d.title = p.label + ' – ' + I18N.t('Strg/Umschalt+Klick für Mehrfachauswahl');
    d.tabIndex = 0; d.setAttribute('role', 'group'); d.setAttribute('aria-label', I18N.t(`Seite ${i + 1} von ${state.pages.length}`) + (p.blank ? ', ' + I18N.t('Leer') : ''));   // übersetzt (app-v395)
    if (i === state.sel) d.setAttribute('aria-current', 'page');
    d.onkeydown = e => { if (e.target !== d) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickPage(i, e); refresh(); $('#thumbs').children[i]?.focus(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); d.nextElementSibling?.focus(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); d.previousElementSibling?.focus(); } };
    const waiting = S.autoOcr && p.kind === 'image' && !p.ocr && !p.failed;
    const badge = p.blank ? I18N.t('Leer') : p.native ? 'Text' : p.ocr ? 'OCR ✓' : p.busy ? 'OCR …' : p.failed ? 'OCR ✗' : waiting ? 'OCR wartet' : '';
    const nHits = hitCount(p);
    if (nHits) d.classList.add('hit');
    d.innerHTML = `<img alt="Seite ${i + 1}"><div class="tmeta"><span>${i + 1}</span>${badge ? `<span class="badge">${badge}</span>` : ''}${nHits ? `<span class="hits" title="${nHits} Treffer für „${esc(state.query)}“">${nHits}×</span>` : ''}` +
      `<span><button class="tcut" title="${I18N.t('Hier endet ein Brief (für „Stapel trennen“)')}" aria-label="${I18N.t('Hier endet ein Brief (für „Stapel trennen“)')}"><span aria-hidden="true">✂</span></button><button class="tdel" title="${I18N.t('Seite löschen')}" aria-label="${I18N.t('Seite löschen')}"><span aria-hidden="true">×</span></button></span></div>`;   // U44, app-v402
    if (p.thumb) d.querySelector('img').src = p.thumb; else lazyImg(d.querySelector('img'), p);
    d.onclick = e => { if (e.target.closest('button')) return; pickPage(i, e); state.annSel = null; state.crop = null; refresh(); };
    d.querySelector('.tdel').onclick = () => deletePages([p.id]);
    d.querySelector('.tcut').onclick = () => { p.splitAfter = !p.splitAfter; renderThumbs(); };
    d.ondragstart = e => { e.dataTransfer.setData('text/x-page', String(i)); e.dataTransfer.effectAllowed = 'move'; };
    d.ondragover = e => { if (e.dataTransfer.types.includes('text/x-page')) { e.preventDefault(); d.classList.add('over'); } };
    d.ondragleave = () => d.classList.remove('over');
    d.ondrop = e => {
      if (!e.dataTransfer.types.includes('text/x-page')) return;
      e.preventDefault(); e.stopPropagation();
      const from = +e.dataTransfer.getData('text/x-page');
      pushPagesUndo();
      const selId = cur()?.id, [m] = state.pages.splice(from, 1);
      state.pages.splice(i, 0, m); state.sel = state.pages.findIndex(x => x.id === selId); state.dirty = true; refresh(); analyze();
    };
    box.append(d);
  });
  box.scrollTop = scroll[0]; box.scrollLeft = scroll[1];
  if (focusIdx >= 0) box.children[Math.min(focusIdx, box.children.length - 1)]?.focus({ preventScroll: true });
}

/* Auswahl: Klick = eine Seite, Strg = umschalten, Umschalt = Bereich */
function pickPage(i, e = {}) {
  const id = state.pages[i].id;
  if (e.shiftKey && state.anchor != null) {
    const a = state.pages.findIndex(x => x.id === state.anchor);
    const [lo, hi] = a < i ? [a, i] : [i, a];
    if (!(e.ctrlKey || e.metaKey)) state.picked.clear();
    for (let k = Math.max(0, lo); k <= hi; k++) state.picked.add(state.pages[k].id);
  } else if (e.ctrlKey || e.metaKey) {
    state.picked.has(id) ? state.picked.delete(id) : state.picked.add(id); state.anchor = id;
  } else { state.picked = new Set([id]); state.anchor = id; }
  state.sel = i;
}
// Ziel für Seitenaktionen: Mehrfachauswahl, sonst die aktuelle Seite
const targets = () => state.picked.size > 1 ? state.pages.filter(p => state.picked.has(p.id)) : (cur() ? [cur()] : []);

function deletePages(ids) {
  const set = new Set(ids);
  if (set.size > 1 && !confirm(`${set.size} Seiten löschen?`)) return;
  pushPagesUndo();
  const selId = cur()?.id;
  state.pages = state.pages.filter(p => !set.has(p.id));
  ids.forEach(id => state.picked.delete(id));
  state.sel = set.has(selId) ? Math.min(state.sel, state.pages.length - 1) : state.pages.findIndex(p => p.id === selId);
  state.crop = null; state.dirty = true; refresh(); analyze();
  status(`${set.size} Seite(n) gelöscht. Strg+Z holt sie zurück.`);
}
function duplicatePages(list) {
  pushPagesUndo();
  for (const p of [...list].reverse()) {
    const c = Object.assign({}, p, { id: ++uid, annots: JSON.parse(JSON.stringify(p.annots)), splitAfter: false, label: p.label + ' (Kopie)',
      ocr: p.ocr && { ...p.ocr, words: p.ocr.words.map(w => ({ ...w })), allWords: p.ocr.allWords?.map(w => ({ ...w })) } });
    state.pages.splice(state.pages.indexOf(p) + 1, 0, c);
  }
  state.dirty = true; refresh(); status(`${list.length} Seite(n) dupliziert.`);
}
function insertBlank() {
  const ref = cur(), c = Imaging.canvas(1240, 1754); // A4 bei 150 dpi
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  if (ref && ref.w > ref.h) { c.width = 1754; c.height = 1240; c.getContext('2d').fillStyle = '#fff'; c.getContext('2d').fillRect(0, 0, c.width, c.height); }
  const p = { id: ++uid, kind: 'image', orig: c, mode: 'original', rotation: 0, annots: [], ocr: null, native: null, label: 'Leerseite', keepBlank: true };
  reprocess(p); p.blank = false;
  const at = state.sel < 0 ? state.pages.length : state.sel + 1;
  pushPagesUndo();
  state.pages.splice(at, 0, p); state.sel = at; state.picked = new Set([p.id]);
  state.dirty = true; refresh(); status('Leerseite eingefügt – z. B. für Notizen mit dem Text-Werkzeug.');
}
// Reihenfolge umkehren bzw. nach Dateiname sortieren – markierte Seiten (Seitenübersicht) oder alle (app-v388)
function reorderPages(how) {
  const pk = state.picked.size > 1 ? state.pages.filter(p => state.picked.has(p.id)) : state.pages.slice();
  if (pk.length < 2) return;
  const coll = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });
  const ordered = how === 'reverse' ? pk.slice().reverse()
    : pk.map((p, i) => ({ p, i })).sort((a, b) => coll.compare(a.p.srcName || a.p.label || '', b.p.srcName || b.p.label || '') || a.i - b.i).map(x => x.p);
  pushPagesUndo();
  const slots = pk.map(p => state.pages.indexOf(p)), selId = cur()?.id;
  slots.forEach((at, k) => { state.pages[at] = ordered[k]; });
  state.sel = state.pages.findIndex(p => p.id === selId); state.dirty = true; refresh(); analyze();
  status(I18N.t(`${pk.length} Seiten ${how === 'reverse' ? 'in umgekehrter Reihenfolge' : 'nach Dateiname sortiert'}. Strg+Z macht es rückgängig.`));
}
window.reorderPages = reorderPages;
// Dateien an bestimmter Stelle einfügen bzw. die aktuelle Seite ersetzen (app-v388): normal importieren, dann die neuen Seiten umsetzen
function pickInsert(how) {
  const ref = cur(); if (!ref) return;
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = how === 'insert'; inp.accept = $('#fileIn')?.accept || '';
  inp.onchange = async () => {
    const files = [...inp.files]; if (!files.length) return;
    const before = new Set(state.pages);
    pushPagesUndo();
    await importFiles(files);
    const neu = state.pages.filter(p => !before.has(p)); if (!neu.length) return;
    const rest = state.pages.filter(p => before.has(p) && (how !== 'replace' || p !== ref));
    const at = how === 'replace' ? state.pages.filter(p => before.has(p)).indexOf(ref) : rest.indexOf(ref) + 1;
    rest.splice(at, 0, ...neu); state.pages = rest; state.sel = at; state.picked = new Set(neu.map(p => p.id));
    state.dirty = true; refresh(); analyze();
    status(I18N.t(how === 'replace' ? `Seite ${at + 1} ersetzt (${neu.length} neue Seite(n)). Strg+Z macht es rückgängig.` : `${neu.length} Seite(n) nach Seite ${at} eingefügt. Strg+Z macht es rückgängig.`));
  };
  inp.click();
}
async function rotateTargets(dir) {
  const list = targets(); if (!list.length) return;
  for (const p of list) await rotatePage(p, dir);
  pushRotUndo(list, dir);
  refresh();
}

/* ---------- Editor ---------- */
function refresh() {
  renderThumbs(); renderStage(); renderSide(); saveReadPos();
  const n = state.pages.length;
  $('#btnSave').disabled = $('#btnSaveAs').disabled = $('#btnHost').disabled = !n; $('#btnSplit').disabled = n < 2; $('#btnSplitAdv').disabled = n < 2; $('#btnHalve').disabled = $('#btnTranslate').disabled = $('#btnSummary').disabled = !n;
  $('#btnFile').hidden = !n || !!window.leanTask?.();   // „Ablegen & nächster“ ist für Briefe – bei Zusammenfügen, Unterschreiben … nicht anbieten
  window.syncLean?.();
  // Statuszeile: „Seite 2 von 11“ (wie in Word); Klick oder Strg+G springt zu einer Seite
  $('#pageNav').hidden = !n;
  if (n) $('#pageInd').textContent = state.view === 'grid' ? `${n === 1 ? `${n} Seite` : `${n} Seiten`}` : `Seite ${state.sel + 1} von ${n}`;
  $('#btnToc').hidden = !n;   // Inhalt/Lesezeichen: auch ohne vorhandene Lesezeichen, damit man welche anlegen kann
  document.body.classList.toggle('has-doc', n > 0);
  if (!n && !refresh.home) { refresh.home = true; window.renderRecent?.(); } else if (n) refresh.home = false;   // Startseite: „Zuletzt geöffnet“ auffrischen
  window.renderTabs?.();   // Reiter: Name und „ungespeichert“ aktuell halten
  window.renderSigBar?.();   // Signaturleiste
  window.rescueTick?.();   // Absturzschutz: Änderungen lokal sichern
  if (!n && $('#findBar')) { $('#findBar').hidden = true; state.findCur = null; }   // Suchleiste schließt mit dem Dokument
  $('#viewer').tabIndex = n ? 0 : -1;   // Seitenansicht nur mit Dokument per Tab erreichbar
  if (state.view === 'grid') renderGrid();
}

function renderStage() {
  const p = cur(), stage = $('#stage');
  $('#empty').hidden = !!p; stage.hidden = !p || state.view === 'grid';
  $('#grid').hidden = !p || state.view !== 'grid';
  $('#toolbar').classList.toggle('gridview', state.view === 'grid');
  const cropping = !!(p && state.crop && state.crop.id === p.id);
  $('#toolbar').classList.toggle('cropping', cropping);
  if (!p) { renderFlow(0); return; }
  window.reqSeenPage?.(p);   // Unterschriftsanfrage: „gelesen“, sobald jede Seite angezeigt wurde
  updateToolbar();
  if (p.kind === 'image') $('#mode').value = p.mode;
  $('#mode').disabled = p.kind !== 'image';
  $('#btnCrop').disabled = p.kind !== 'image'; $('#btnStraight').disabled = p.kind !== 'image' || !!p.photo;
  let src = cropping ? p.orig : p.processed;
  if (!src) {   // Vorschau noch nicht gezeichnet (großes Dokument): weiße Seite im richtigen Format, gleich danach das Bild
    ensurePreview(p).then(() => { if (cur() === p && p.processed) renderStage(); });
    src = { width: p.w || 1000, height: p.h || 1414, pending: true };
  }
  const avail = Math.max(240, $('#viewer').clientWidth - 32);
  // Zwei Seiten nebeneinander (wie ein aufgeschlagenes Buch) – nur in der fortlaufenden Ansicht und wenn genug Platz ist
  const two = state.spread && !cropping && state.pages.length > 1 && avail >= 600;
  $('#flow').classList.toggle('spread', two);
  const w = Math.round(Math.min(two ? (avail - 20) / 2 : avail, two ? 700 : 900) * state.zoom), h = Math.round(w * src.height / src.width);
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  const cv = $('#cv'), dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  if (src.pending) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); } else ctx.drawImage(src, 0, 0, cv.width, cv.height);
  cv.setAttribute('aria-label', I18N.t(`Seite ${state.sel + 1} von ${state.pages.length}`) + (state.meta.type || state.meta.sender ? `: ${[state.meta.type, state.meta.sender].filter(Boolean).join(' von ')}` : '') + '. ' + I18N.t('Der erkannte Text steht rechts unter „Erkannter Text“.'));
  renderAnns();
  renderFlow(w);
}

/* ---------- Fortlaufende Ansicht: Mausrad scrollt durch das ganze Dokument (wie in Word) ----------
   Die übrigen Seiten stehen als Bilder über und unter der aktiven Seite; sie werden erst gezeichnet, wenn sie in die Nähe kommen.
   Wer weiterscrollt, macht die Seite in der Bildmitte zur aktiven – „Seite X von Y“ und die Vorschau laufen mit. */
let flowKey = '', flowSel = -1, flowSync = false, flowObs = null, flowFar = null;
const pageRatio = p => { const s = p.processed || p.orig; return s && s.width ? s.height / s.width : p.w && p.h ? p.h / p.w : 1.4142; };
let flowTiles = [];
function renderFlow(w) {
  const before = $('#flowBefore'), after = $('#flowAfter'), p = cur();
  const off = !p || state.view === 'grid' || (state.crop && state.crop.id === p.id);
  // Aufbau (Seiten, Anmerkungen, Breite) und Auswahl getrennt: beim Blättern werden die Kacheln nur umgehängt –
  // schon gezeichnete Seiten bleiben erhalten (große Dokumente blättern so flüssig)
  const layout = off ? 'off' : state.pages.map(q => q.id + ':' + q.annots.length).join(',') + '|' + w;
  const key = layout + '|' + state.sel;
  if (key === flowKey) return;
  const rebuild = !flowKey || flowKey.slice(0, flowKey.lastIndexOf('|')) !== layout;
  flowKey = key;
  if (off) { before.innerHTML = after.innerHTML = ''; flowObs?.disconnect(); flowFar?.disconnect(); flowTiles = []; flowSel = -1; return; }
  if (rebuild) {
    flowObs?.disconnect(); flowFar?.disconnect();
    flowObs = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { drawFlowPage(e.target); flowObs.unobserve(e.target); } }, { root: $('#viewer'), rootMargin: '800px 0px' });
    // Weit aus dem Blick (U2, app-v388): gezeichnetes Bild wieder freigeben, bei Annäherung neu zeichnen – lange Dokumente bleiben speicherschonend
    flowFar = new IntersectionObserver(es => { for (const e of es) if (!e.isIntersecting) { const c = e.target.querySelector('canvas'); if (c) { c.width = c.height = 0; c.remove(); flowObs.observe(e.target); } } }, { root: $('#viewer'), rootMargin: '4000px 0px' });
    flowTiles = state.pages.map((q, i) => {
      const d = document.createElement('div');
      d.className = 'flowpage'; d.dataset.i = i; d.style.width = w + 'px'; d.style.height = Math.round(w * pageRatio(q)) + 'px';
      d.setAttribute('role', 'img'); d.setAttribute('aria-label', I18N.t(`Seite ${i + 1} von ${state.pages.length}`));
      d.innerHTML = `<span class="pnum" aria-hidden="true">${i + 1}</span>`;
      d.onclick = () => flowActivate(i, true);
      flowObs.observe(d); flowFar.observe(d);
      return d;
    });
  }
  before.replaceChildren(...flowTiles.slice(0, state.sel));
  after.replaceChildren(...flowTiles.slice(state.sel + 1));
  // Seitenwechsel von außen (Vorschau, Bild ab, Strg+G): aktive Seite in den Blick holen
  if (!flowSync && flowSel !== state.sel && flowSel !== -1) $('#stage').scrollIntoView({ block: 'start' });
  flowSel = state.sel;
}
async function drawFlowPage(d) {
  const q = state.pages[+d.dataset.i]; if (q && !q.processed && q.kind === 'pdf') await ensurePreview(q);
  const src = q && (q.processed || q.orig); if (!src || d.querySelector('canvas')) return;
  const dpr = window.devicePixelRatio || 1, cw = Math.round(d.clientWidth * dpr), ch = Math.round(d.clientHeight * dpr);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, cw, ch);
  try { await drawAnnotsCanvas(x, q, cw, ch); } catch {}
  d.prepend(c);
}
// Seite i aktiv machen und dabei die Bildposition halten (kein Springen)
function flowActivate(i, toTop) {
  if (i === state.sel || i < 0 || i >= state.pages.length) return;
  const v = $('#viewer'), el = document.querySelector(`.flowpage[data-i="${i}"]`);
  const off = el ? el.getBoundingClientRect().top - v.getBoundingClientRect().top : 0;
  flowSync = true; state.sel = i; refresh(); flowSync = false;
  const st = $('#stage').getBoundingClientRect().top - v.getBoundingClientRect().top;
  v.scrollTop += toTop ? st - 16 : st - off;
  $('#thumbs').children[i]?.scrollIntoView({ block: 'nearest' });
}
let flowTick = 0;
$('#viewer').addEventListener('scroll', () => {
  if (flowTick || state.view !== 'page' || !cur()) return;
  flowTick = requestAnimationFrame(() => {
    flowTick = 0;
    const v = $('#viewer'), r = v.getBoundingClientRect(), line = r.top + r.height * 0.4;
    const st = $('#stage').getBoundingClientRect();
    if (st.top <= line && st.bottom > line) return;   // aktive Seite ist noch im Blick
    for (const d of document.querySelectorAll('.flowpage')) { const b = d.getBoundingClientRect(); if (b.top <= line && b.bottom > line) { flowActivate(+d.dataset.i, false); break; } }
  });
}, { passive: true });

function placeEl(el, a) {
  el.style.left = a.x * 100 + '%'; el.style.top = a.y * 100 + '%';
  if (a.type !== 'text') { el.style.width = a.w * 100 + '%'; if (a.type !== 'note') el.style.height = a.h * 100 + '%'; }
  else {
    if (a.w > 0) { el.style.width = a.w / (a.sx || 1) * 100 + '%'; el.style.whiteSpace = 'pre-wrap'; }   // Absatz: Umbruch an der Absatzbreite
    if (a.sx) { el.style.transform = `scaleX(${a.sx})`; el.style.transformOrigin = 'left top'; }        // Laufweite wie im Original
  }
}
/* ---------- Textmarker: Wörter treffen, Farben, Unterstreichen/Durchstreichen ---------- */
const HL_DARK = { '#ffd400': '#c99a00', '#7ee081': '#1f9d3a', '#7cc4ff': '#1d6fd6', '#ff8fc8': '#d6337f', '#ffad5c': '#e06a00' };   // Linienfarbe beim Unter-/Durchstreichen
const hlRgba = (hex, al) => { const n = parseInt((hex || '#ffd400').slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${al})`; };
const hlLine = a => HL_DARK[a.color] || a.color || '#c99a00';
// Wörter der Seite (Texterkennung oder Textebene der PDF); lädt die Textebene bei Bedarf nach
function hlWordsRaw(p) {
  if (p.ocr?.words?.length) return p.ocr.words;
  if (p.kind === 'pdf' && p.native && p.nwords === undefined) { p.nwords = null; nativeWords(p).then(w => { p.nwords = w || []; if (coversOf(p).length && cur() === p) renderSide(); }).catch(() => { p.nwords = []; }); }
  return p.nwords || null;
}
const hlWords = p => unredacted(p, hlWordsRaw(p));
// Zeilen in Lesereihenfolge mit fortlaufender Wortnummer
function hlIndex(items) {
  // PDF-Textebene liefert ganze Textstücke: anteilig nach Zeichen in Wörter teilen
  const words = items.flatMap(w => {
    const t = String(w.t); if (!/\s/.test(t.trim())) return [w];
    // Breiten mit der Schrift messen (Proportionalschrift: „m“ ist breiter als „i“); Serifenschrift, wenn die PDF eine nutzt
    const g = hlIndex.g || (hlIndex.g = document.createElement('canvas').getContext('2d'));
    g.font = `100px ${/serif|times|roman|georgia|garamond/i.test(w.f?.font || '') && !/sans/i.test(w.f?.font || '') ? 'Times New Roman, serif' : 'Arial, Helvetica, sans-serif'}`;
    const full = g.measureText(t).width || 1, out = []; let pre = '';
    for (const part of t.split(/(\s+)/)) {
      if (part.trim()) { const x0 = g.measureText(pre).width / full, pw = g.measureText(part).width / full; out.push({ ...w, t: part, x: w.x + x0 * w.w, w: pw * w.w }); }
      pre += part;
    }
    return out;
  });
  const lines = textLines(words).map(ws => ({ ws, top: Math.min(...ws.map(w => w.y)), bot: Math.max(...ws.map(w => w.y + w.h)) }));
  const seq = []; lines.forEach((l, li) => l.ws.forEach(w => seq.push({ w, li })));
  return { lines, seq };
}
// Wort unter dem Zeiger (mit etwas Spielraum) – sonst -1 (dann Rechteck wie bisher)
function hlWordAt(ix, q) {
  let best = -1, bd = Infinity;
  ix.seq.forEach(({ w }, i) => {
    const dx = Math.max(w.x - q.x, 0, q.x - (w.x + w.w)), dy = Math.max(w.y - q.y, 0, q.y - (w.y + w.h)), d = Math.hypot(dx, dy * 1.5);
    if (d < bd) { bd = d; best = i; }
  });
  return best >= 0 && bd < Math.max(ix.seq[best].w.h * 0.6, 0.004) ? best : -1;
}
// Nächstes Wort zum Zeiger: erst die Zeile, dann in der Zeile das Wort (rechts vom Zeilenende → letztes Wort)
function hlNearest(ix, q) {
  let li = 0, bd = Infinity;
  ix.lines.forEach((l, i) => { const d = q.y < l.top ? l.top - q.y : q.y > l.bot ? q.y - l.bot : 0; if (d < bd) { bd = d; li = i; } });
  let best = -1, bx = Infinity;
  ix.seq.forEach(({ w, li: l }, i) => { if (l !== li) return; const d = Math.max(w.x - q.x, 0, q.x - (w.x + w.w)); if (d < bx) { bx = d; best = i; } });
  return best;
}
// Markierung auf die Wörter i…j legen: ein Rechteck je Zeile, relativ zur Gesamtbox gespeichert
function hlSnap(a, ix, i, j) {
  const [m, n] = i <= j ? [i, j] : [j, i], sel = ix.seq.slice(m, n + 1), by = new Map();
  for (const { w, li } of sel) { const r = by.get(li); if (r) { r.x0 = Math.min(r.x0, w.x); r.x1 = Math.max(r.x1, w.x + w.w); r.y0 = Math.min(r.y0, w.y); r.y1 = Math.max(r.y1, w.y + w.h); } else by.set(li, { x0: w.x, x1: w.x + w.w, y0: w.y, y1: w.y + w.h }); }
  const rs = [...by.values()].map(r => { const pad = (r.y1 - r.y0) * 0.12; return { x: r.x0 - pad * 0.4, y: r.y0 - pad, w: r.x1 - r.x0 + pad * 0.8, h: r.y1 - r.y0 + pad * 2 }; });
  const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.h));
  Object.assign(a, { x: x0, y: y0, w: x1 - x0, h: y1 - y0, rects: rs.map(r => ({ x: (r.x - x0) / (x1 - x0), y: (r.y - y0) / (y1 - y0), w: r.w / (x1 - x0), h: r.h / (y1 - y0) })), text: sel.map(o => o.w.t).join(' ') });
}
// Darstellung in der Seitenansicht
function hlPaint(el, a) {
  el.innerHTML = ''; el.classList.toggle('rects', !!a.rects || a.style === 'ul' || a.style === 'st');
  el.title = (a.style === 'ul' ? 'Unterstrichen' : a.style === 'st' ? 'Durchgestrichen' : 'Markiert') + (a.text ? `: „${a.text.length > 80 ? a.text.slice(0, 80) + ' …' : a.text}“` : '') + (a.comment ? ` – ${a.author ? a.author + ': ' : ''}${a.comment}` : '');
  for (const r of a.rects || [{ x: 0, y: 0, w: 1, h: 1 }]) {
    const d = document.createElement('div'); d.className = 'hr';
    d.style.left = r.x * 100 + '%'; d.style.top = r.y * 100 + '%'; d.style.width = r.w * 100 + '%'; d.style.height = r.h * 100 + '%';
    if (a.style === 'ul') d.style.borderBottom = `2px solid ${hlLine(a)}`;
    else if (a.style === 'st') d.style.background = `linear-gradient(transparent calc(55% - 1px), ${hlLine(a)} calc(55% - 1px), ${hlLine(a)} calc(55% + 1px), transparent calc(55% + 1px))`;
    else d.style.background = hlRgba(a.color, 0.42);
    el.append(d);
  }
}
/* Links in der Seitenansicht (app-v376, Meldung 2026-0020): Webadressen und Verweise einer PDF-Seite sind mit einem Klick zu öffnen –
   wie im Browser. Mauszeiger Hand, die Adresse steht im Hinweis. Beim Zeichnen oder Markieren öffnet Strg+Klick, damit ein Strich
   über einen Link nicht versehentlich eine Webseite öffnet. Webadressen öffnen in einem neuen Tab, Verweise springen zur Seite. */
// i18n-aus
async function pageLinks(p) {
  if (p.kind !== 'pdf') return [];
  if (p._links && p._links.rot === (p.rotation || 0)) return p._links.list;
  const d = state.docs[p.docIdx]; if (!d?.js) return [];
  let list = [];
  try {
    const pg = await d.js.getPage(p.pageIdx + 1), vp = pg.getViewport({ scale: 1, rotation: p.rotation || 0 });
    // Ecken einzeln umrechnen (diese pdf.js-Fassung hat nur convertToViewportPoint) – berücksichtigt Drehung und Seitenursprung
    const toView = r => { const a = vp.convertToViewportPoint(r[0], r[1]), b = vp.convertToViewportPoint(r[2], r[3]); return [a[0], a[1], b[0], b[1]]; };
    list = Kommentare.links(await pg.getAnnotations(), toView, vp.width, vp.height);
  } catch (e) { console.warn('Links lesen:', e); }
  p._links = { rot: p.rotation || 0, list };
  return list;
}
// i18n-an
async function linkTarget(p, dest) {   // Sprungziel im Dokument → Seitennummer in PDFMy
  try {
    const js = state.docs[p.docIdx].js, arr = typeof dest === 'string' ? await js.getDestination(dest) : dest;
    if (!Array.isArray(arr) || !arr[0]) return -1;
    const idx = typeof arr[0] === 'number' ? arr[0] : await js.getPageIndex(arr[0]);
    return state.pages.findIndex(q => q.kind === 'pdf' && q.docIdx === p.docIdx && q.pageIdx === idx);
  } catch { return -1; }
}
// Strg (Mac: Cmd) gedrückt: Links auch in Zeichen-/Markierwerkzeugen anklickbar
for (const ev of ['keydown', 'keyup']) addEventListener(ev, e => document.body.classList.toggle('ctrl-down', e.ctrlKey || e.metaKey));
addEventListener('blur', () => document.body.classList.remove('ctrl-down'));
function renderLinks(ov, p) {
  if (p.kind !== 'pdf') return;
  pageLinks(p).then(list => {
    if (cur() !== p || !list.length) return;
    for (const l of list) {
      const a = document.createElement('a');
      a.className = 'pdflink'; Object.assign(a.style, { left: l.x * 100 + '%', top: l.y * 100 + '%', width: l.w * 100 + '%', height: l.h * 100 + '%' });
      if (l.url) { a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = l.url.replace(/^mailto:/i, '') + (state.tool === 'select' ? '' : ' – ' + I18N.t('Strg+Klick öffnet den Link')); }
      else { a.href = '#'; a.title = I18N.t('Zur Seite springen'); }
      a.setAttribute('aria-label', l.url ? I18N.t(`Link öffnen: ${l.url}`) : I18N.t('Zur Seite springen'));
      a.addEventListener('pointerdown', e => { if (state.tool === 'select' || e.ctrlKey || e.metaKey) e.stopPropagation(); });
      a.addEventListener('click', async e => {
        if (state.tool !== 'select' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return; }
        if (l.url) return;   // Browser öffnet den neuen Tab
        e.preventDefault(); const i = await linkTarget(p, l.dest);
        if (i >= 0) { state.sel = i; renderThumbs(); renderStage(); }
      });
      ov.append(a);
    }
  });
}
// Fokus in einem Formularfeld auf der Seite merken und nach dem Neuzeichnen wiederherstellen
function ffSave() { const a = document.activeElement; if (!a?.closest?.('#overlay .ffw')) return null; return { i: [...$('#overlay').querySelectorAll('.ffld')].indexOf(a), s: a.selectionStart, e: a.selectionEnd }; }
function ffRestore(k) { if (!k) return; const el = $('#overlay').querySelectorAll('.ffld')[k.i]; if (!el) return; el.focus({ preventScroll: true }); try { if (k.s != null) el.setSelectionRange(k.s, k.e); } catch {} }
function renderAnns() {
  const ffKeep = ffSave();
  const ov = $('#overlay'), p = cur(); ov.innerHTML = ''; if (!p) return;
  if (state.crop && state.crop.id === p.id) { renderCrop(ov); return; }
  ov.className = 't-' + state.tool;
  const W = ov.clientWidth;
  // Treffer markieren – bei Scans aus der Texterkennung, bei normalen PDFs aus der vorhandenen Textebene
  if (state.query) {
    let words = p.ocr?.words;
    if (!words && p.kind === 'pdf' && p.native) {
      if (p.nwords === undefined) { p.nwords = null; nativeWords(p).then(w => { p.nwords = w || []; if (cur() === p) renderAnns(); }); }
      words = p.nwords;
    }
    const fc = state.findCur && state.findCur.id === p.id ? state.findCur.k : -1; let fi = 0;
    for (const ws of wordHits(p, words)) {
      const cls = fi++ === fc ? 'found cur' : 'found';
      for (const w of ws) { const f = document.createElement('div'); f.className = cls; placeEl(f, w); ov.append(f); }
    }
  }
  let editEl = null;
  // Zuschnitt zuerst einfügen: liegt unter allen anderen Anmerkungen und verdeckt sie nicht für Klicks
  for (const a of [...p.annots].sort((u, v) => (v.type === 'crop') - (u.type === 'crop'))) {
    const el = document.createElement('div');
    el.className = `ann ${a.type}${a.id === state.annSel ? ' sel' : ''}`; el.dataset.id = a.id;
    el.setAttribute('translate', 'no');   // Inhalt des Dokuments (Stempel, Notiz, Text) – nicht in die Oberflächensprache übersetzen
    placeEl(el, a);
    if (a.type === 'sign' || a.type === 'img') el.style.backgroundImage = `url(${a.img})`;
    if (a.type === 'shape') { el.innerHTML = shapeSvg(a, W, ov.clientHeight); if (isMeasure(a)) { const l = document.createElement('span'); l.className = 'mlabel'; l.textContent = measureValue(a, p); l.style.color = a.color; el.append(l); el.title = `Messung: ${measureValue(a, p)} (Maßstab 1:${+(a.scale || 1).toPrecision(4)})`; } }
    if (a.type === 'wo' && a.fill) { el.style.background = a.fill; el.style.boxShadow = 'none'; }
    if (a.type === 'wo' && a.mark) el.classList.add('mark');
    if (a.type === 'rd' && a.label) { const l = document.createElement('span'); l.className = 'rdl'; l.textContent = a.label; el.append(l); }
    if (a.type === 'link') { const l = document.createElement('span'); l.className = 'fl'; l.textContent = linkLabel(a); el.append(l); el.title = `Link: ${linkLabel(a)} – Doppelklick zum Ändern`; }
    if (a.type === 'field') { el.classList.add(a.ftype); const l = document.createElement('span'); l.className = 'fl'; l.textContent = fieldLabel(a); el.append(l); el.title = `Formularfeld „${a.name}“${a.req ? ' (Pflichtfeld)' : ''} – Doppelklick zum Ändern`; }
    if (a.type === 'ink') el.innerHTML = inkSvg(a, W);
    if (a.type === 'hl') hlPaint(el, a);
    if (a.type === 'stamp') { el.textContent = a.text; el.style.color = a.color; el.style.fontSize = a.h * ov.clientHeight * 0.3 + 'px'; el.style.borderWidth = Math.max(2, a.h * ov.clientHeight * 0.06) + 'px'; }
    if (a.type === 'text' || a.type === 'note') {
      el.textContent = a.text; el.style.fontSize = a.fs * W + 'px';
      if (a.type === 'text') { ofontCheck(a); el.style.color = a.color; el.style.fontFamily = origCss(a) + FONT_CSS[fontFam(a)]; if (a.lh) el.style.lineHeight = a.lh; if (a.bold && !origCss(a)) el.style.fontWeight = '700'; if (a.italic && fontFam(a) !== 'mono' && !origCss(a)) el.style.fontStyle = 'italic'; }
      else { el.dataset.head = noteHead(a); const rl = Kommentare.replyLines(a); if (rl.length) el.dataset.replies = rl.join('\n'); }
      if (state.editing === a.id) { el.contentEditable = 'true'; el.spellcheck = true; const sl = spellLang(p, a.text); if (sl) el.lang = sl; editEl = el; el.addEventListener('focusout', () => finishEdit(p, a, el)); }
    } else if (a.id === state.annSel) { const h = document.createElement('div'); h.className = 'handle'; el.append(h); }
    ov.append(el);
  }
  window.renderSignSpots?.(ov, p);   // „Hier unterschreiben“-Schilder beim Werkzeug „Unterschrift“
  window.reqRender?.(ov, p);   // Felder einer Unterschriftsanfrage (js/pro.js)
  formRenderPage(ov, p); ffRestore(ffKeep);   // Formular direkt auf der Seite (app-v408); die Schreibmarke bleibt beim Neuzeichnen
  window.renderSigFields?.(ov, p);   // sichtbare Signaturstempel anklickbar → Signaturdetails (js/pro.js)
  window.renderSigSlot?.(ov, p);   // gewählter Platz für den Signaturstempel (js/pro.js)
  renderLinks(ov, p);   // Links der PDF-Seite anklickbar (app-v376)
  if (state.docs.some(d => d.sigs?.length)) window.renderSigBar?.();   // Signaturleiste: „unverändert“/„Mitunterzeichnen“ aktuell halten
  // Notizen wachsen mit dem Text – Höhe für Auswahl, Drehen und Export merken
  for (const a of p.annots) if (a.type === 'note') { const el = ov.querySelector(`[data-id="${a.id}"]`); if (el && ov.clientHeight) a.h = el.offsetHeight / ov.clientHeight; }
  if (editEl) {
    editEl.focus();
    const r = document.createRange(); r.selectNodeContents(editEl); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
}
const noteHead = a => 'Notiz · ' + a.at + (a.by ? ' · ' + a.by : '') + (a.state ? ' · ' + Kommentare.label(a.state) : '');
// Notiztext mit Antworten darunter (für PDF und Bild; auf dem Bildschirm zeigt CSS die Antworten aus data-replies)
const noteBody = a => [a.text, ...Kommentare.replyLines(a)].join('\n');
// Zeilenumbruch nach Breite (für Notizen in PDF und Bild)
function wrapLines(text, maxW, meas) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      const t = line + word;
      if (line.trim() && word.trim() && meas(t.trimEnd()) > maxW) { out.push(line.trimEnd()); line = word; } else line = t;
    }
    out.push(line.trimEnd());
  }
  return out;
}
/* Formen (Rechteck, Ellipse, Linie, Pfeil): a.fx/a.fy = Linie beginnt rechts bzw. unten. Pfeilspitze am Ende. */
// Maßstab-Auswahl: gilt für neue Messungen und die markierte Messung; „Aus bekannter Strecke“ kalibriert an der markierten Strecke
function mscaleUi(a) {
  const on = ['mline', 'marea', 'mpoly'].includes($('#shapeKind').value) || isMeasure(a); $('#shapeScale').hidden = !on; if (!on) return;
  const s = isMeasure(a) ? a.scale || 1 : state.mscale || 1, sel = $('#shapeScale');
  if (![...sel.options].some(o => o.value === String(s))) { sel.querySelector('[data-own]')?.remove(); const o = new Option(`1:${+s.toPrecision(4)}`, String(s)); o.dataset.own = '1'; sel.insertBefore(o, sel.lastElementChild); }
  sel.value = String(s);
}
function shapeEnds(a) { return [[a.fx ? 1 : 0, a.fy ? 1 : 0], [a.fx ? 0 : 1, a.fy ? 0 : 1]]; }
function arrowHead(x0, y0, x1, y1, lw) {
  const L = Math.max(lw * 5, 10), ang = Math.atan2(y1 - y0, x1 - x0), sp = 0.42;
  return [[x1, y1], [x1 - L * Math.cos(ang - sp), y1 - L * Math.sin(ang - sp)], [x1 - L * Math.cos(ang + sp), y1 - L * Math.sin(ang + sp)]];
}
// Messen (wie Acrobat Pro/Xodo): Papiermaß aus der Seitengröße (PDF in Punkt, Scans/Fotos als A4) × Maßstab
const pageMm = p => p?.kind === 'pdf' && p.w ? [p.w * 25.4 / 120, p.h * 25.4 / 120] : [210, 210 * ((p?.h || 297) / (p?.w || 210))];
function measureValue(a, p) {
  const [mw, mh] = pageMm(p), s = a.scale || 1, fmt = (v, d) => v.toLocaleString(I18N.info.bcp || 'de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  if (a.kind === 'mline') { const mm = Math.hypot(a.w * mw, a.h * mh) * s; return mm >= 1000 || s > 1 ? `${fmt(mm / 1000, 2)} m` : `${fmt(mm / 10, 1)} cm`; }
  const area = mm2 => mm2 >= 1e6 || s > 1 ? `${fmt(mm2 / 1e6, 2)} m²` : `${fmt(mm2 / 100, 1)} cm²`, len = mm => mm >= 1000 || s > 1 ? `${fmt(mm / 1000, 2)} m` : `${fmt(mm / 10, 1)} cm`;
  if (a.kind === 'mpoly') {
    const P = (a.pts || []).map(([u, v]) => [(a.x + u * a.w) * mw, (a.y + v * a.h) * mh]);
    let A = 0, U = 0; P.forEach(([x1, y1], i) => { const [x2, y2] = P[(i + 1) % P.length]; A += x1 * y2 - x2 * y1; U += Math.hypot(x2 - x1, y2 - y1); });
    return `${area(Math.abs(A) / 2 * s * s)} · Umfang ${len(U * s)}`;
  }
  return area(a.w * mw * a.h * mh * s * s);
}
const isMeasure = a => a?.type === 'shape' && (a.kind === 'mline' || a.kind === 'marea' || a.kind === 'mpoly');
$('#shapeScale').addEventListener('change', e => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && isMeasure(x));
  let s = +e.target.value;
  if (e.target.value === 'cal') {
    if (a?.kind !== 'mline') { alert('Zuerst eine Strecke mit bekannter Länge messen und markieren, dann „Aus bekannter Strecke“ wählen.'); mscaleUi(a); return; }
    const v = prompt('Wie lang ist die markierte Strecke in Wirklichkeit (in Metern, z. B. 4,25)?', ''); const m = parseFloat(String(v || '').replace(',', '.'));
    if (!(m > 0)) { mscaleUi(a); return; }
    const [mw, mh] = pageMm(p); s = m * 1000 / Math.hypot(a.w * mw, a.h * mh);
  }
  state.mscale = s;
  if (a) { pushUndo(p); for (const x of p.annots) if (isMeasure(x) && (x === a || x.scale === a.scale)) x.scale = s; state.dirty = true; renderAnns(); }   // gleiche Zeichnung: alle Messungen mit demselben Maßstab mitziehen
  mscaleUi(a);
  status(`Maßstab 1:${+s.toPrecision(4)}${a ? ` – ${measureValue(a, p)}` : ''}.`);
});
$('#shapeKind').addEventListener('change', () => mscaleUi(cur()?.annots.find(x => x.id === state.annSel)));
function shapeSvg(a, pw, ph) {
  const w = a.w * pw, h = a.h * ph, lw = Math.max(1, a.lw * pw), c = a.color, f = a.fill ? `fill="${c}" fill-opacity="0.2"` : 'fill="none"';
  let body;
  if (a.kind === 'mpoly') body = `<polygon points="${(a.pts || []).map(([u, v]) => `${u * w},${v * h}`).join(' ')}" fill="${c}" fill-opacity="0.12" stroke="${c}" stroke-width="${lw}" stroke-dasharray="${lw * 3} ${lw * 2}" stroke-linejoin="round"/>`;
  else if (a.kind === 'marea') body = `<rect x="${lw / 2}" y="${lw / 2}" width="${Math.max(0, w - lw)}" height="${Math.max(0, h - lw)}" fill="${c}" fill-opacity="0.12" stroke="${c}" stroke-width="${lw}" stroke-dasharray="${lw * 3} ${lw * 2}"/>`;
  else if (a.kind === 'rect') body = `<rect x="${lw / 2}" y="${lw / 2}" width="${Math.max(0, w - lw)}" height="${Math.max(0, h - lw)}" ${f} stroke="${c}" stroke-width="${lw}"/>`;
  else if (a.kind === 'ellipse') body = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${Math.max(0, (w - lw) / 2)}" ry="${Math.max(0, (h - lw) / 2)}" ${f} stroke="${c}" stroke-width="${lw}"/>`;
  else {
    const [[sx, sy], [ex, ey]] = shapeEnds(a), x0 = sx * w, y0 = sy * h, x1 = ex * w, y1 = ey * h;
    body = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${c}" stroke-width="${lw}" stroke-linecap="round"/>`;
    if (a.kind === 'arrow') body += `<polygon points="${arrowHead(x0, y0, x1, y1, lw).map(q => q.join(',')).join(' ')}" fill="${c}"/>`;
    if (a.kind === 'mline') for (const [tx, ty] of [[x0, y0], [x1, y1]]) { const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, L = lw * 4; body += `<line x1="${tx - L * Math.cos(ang)}" y1="${ty - L * Math.sin(ang)}" x2="${tx + L * Math.cos(ang)}" y2="${ty + L * Math.sin(ang)}" stroke="${c}" stroke-width="${lw}"/>`; }   // Endstriche wie bei einer Bemaßung
  }
  return `<svg width="${Math.max(1, w)}" height="${Math.max(1, h)}" overflow="visible" aria-hidden="true">${body}</svg>`;
}
function inkSvg(a, W) {
  const pts = a.pts.map(([x, y]) => `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${a.color}" stroke-width="${Math.max(1, a.lw * W)}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
// Eigene Stempeltexte (app-v388): „Eigener Text …“ fragt nach dem Text und merkt sich bis zu 8 davon
{
  const sel = $('#stampText'), custom = sel?.querySelector('option[value=CUSTOM]');
  const addOpt = t => { const o = document.createElement('option'); o.textContent = t; o.dataset.own = '1'; sel.insertBefore(o, custom); return o; };
  if (custom) {
    for (const t of LS.get('stampCustom', [])) addOpt(t);
    let prev = sel.value;
    sel.addEventListener('change', () => {
      if (sel.value !== 'CUSTOM') { prev = sel.value; return; }
      const t = (prompt(I18N.t('Stempeltext (z. B. ZUR KENNTNIS, FREIGEGEBEN, AN BUCHHALTUNG):')) || '').trim().slice(0, 40);
      if (!t) { sel.value = prev; return; }
      const own = LS.get('stampCustom', []).filter(x => x !== t); own.unshift(t); LS.set('stampCustom', own.slice(0, 8));
      const ex = [...sel.options].find(o => o.textContent === t);
      sel.value = (ex || addOpt(t)).value; prev = sel.value;
    }, true);   // vor der Beleg-Umschaltung
  }
}
const STAMP_COLORS = { 'EINGEGANGEN': '#1d4ed8', 'BEZAHLT': '#15803d', 'ERLEDIGT': '#15803d', 'GEPRÜFT': '#15803d', 'GEBUCHT': '#1d4ed8' };
function finishEdit(p, a, el) {
  if (state.editing !== a.id) return;
  const text = el.innerText.replace(/\n$/, '');
  // „Text ändern“ ohne Änderung: Abdeckung und Ersatztext wieder entfernen
  if (a.cover && text === a.orig) {
    p.annots = p.annots.filter(x => x.id !== a.id && x.id !== a.cover); state.editing = null; state.annSel = null; renderAnns();
    return status('Text unverändert.');
  }
  if (text !== a.text) pushUndo(p);
  a.text = text; state.editing = null;
  if (!a.text.trim()) { p.annots.splice(p.annots.indexOf(a), 1); state.annSel = null; }
  state.dirty = true; renderAnns();
}

// Rückgängig: ein Eintrag je Seite – oder eine Gruppe { g: [...] }, wenn eine Aktion mehrere Seiten ändert (z. B. „Alle ersetzen“)
// full: auch Seitenbild und Texterkennung sichern (Entzerren/Zuschneiden einer Scanseite ersetzt beides, app-v388)
const pageSnap = p => ({ o: p.orig, ocr: p.ocr, auto: p.autoMode });
function pushUndo(p, full) {
  const snap = { id: p.id, a: JSON.stringify(p.annots), ...(full ? pageSnap(p) : {}) };
  if (state.undoBatch) { if (!state.undoBatch.some(x => x.id === p.id)) state.undoBatch.push(snap); return; }   // erster Stand je Seite zählt
  state.undo.push(snap); if (state.undo.length > 60) state.undo.shift(); state.redo = [];
}
// Seitenaktionen (Löschen, Verschieben, Duplizieren, Einfügen, Umkehren, Sortieren) rückgängig machen: Reihenfolge merken (app-v388)
function pushPagesUndo() {
  state.undo.push({ pages: [...state.pages], sel: state.sel }); if (state.undo.length > 60) state.undo.shift(); state.redo = [];
}
// Drehen rückgängig machen: Drehungen um ±90° sind verlustfrei umkehrbar, gemerkt werden nur Seiten und Richtung (Lücke E1, app-v402)
function pushRotUndo(list, dir) {
  if (state.undoBatch || !list.length || Math.abs(dir) !== 90) return;
  state.undo.push({ rot: list.map(p => p.id), dir }); if (state.undo.length > 60) state.undo.shift(); state.redo = [];
}
// Mehrseitige Aktion als EIN Rückgängig-Schritt: undoGroup(async () => { … pushUndo(p) … })
async function undoGroup(fn) {
  const outer = state.undoBatch; state.undoBatch = outer || [];
  try { return await fn(); }
  finally {
    if (!outer) {
      const b = state.undoBatch; state.undoBatch = null;
      if (b.length) { state.undo.push(b.length === 1 ? b[0] : { g: b }); if (state.undo.length > 60) state.undo.shift(); state.redo = []; }
    }
  }
}
function restoreSnap(from, to, empty) {
  const u = from.pop(); if (!u) return status(empty);
  if (u.pages) {
    to.push({ pages: [...state.pages], sel: state.sel });
    state.pages = u.pages; state.sel = Math.min(u.sel, state.pages.length - 1);
    const ids = new Set(state.pages.map(x => x.id)); state.picked = new Set([...state.picked].filter(id => ids.has(id)));
    state.annSel = null; state.editing = null; state.crop = null; state.dirty = true; refresh(); analyze();
    return status(I18N.t(from === state.undo ? 'Seitenänderung rückgängig gemacht.' : 'Seitenänderung wiederhergestellt.'));
  }
  if (u.rot) {
    const ps = u.rot.map(id => state.pages.find(x => x.id === id)).filter(Boolean);
    if (!ps.length) return restoreSnap(from, to, empty);
    to.push({ rot: ps.map(p => p.id), dir: -u.dir });
    (async () => {
      for (const p of ps) { await rotatePage(p, -u.dir); p.thumbL = null; }
      state.sel = state.pages.indexOf(ps[0]); state.annSel = null; state.editing = null; refresh();
      status(I18N.t(from === state.undo ? 'Drehung rückgängig gemacht.' : 'Drehung wiederhergestellt.'));
    })();
    return;
  }
  const items = (u.g || [u]).filter(s => state.pages.some(x => x.id === s.id));
  if (!items.length) return restoreSnap(from, to, empty);
  const back = items.map(s => { const pg = state.pages.find(x => x.id === s.id); return { id: s.id, a: JSON.stringify(pg.annots), ...('o' in s ? pageSnap(pg) : {}) }; });
  to.push(back.length === 1 ? back[0] : { g: back });
  for (const s of items) {
    const pg = state.pages.find(x => x.id === s.id); pg.annots = JSON.parse(s.a);
    if ('o' in s && s.o) { pg.orig = s.o; pg.ocr = s.ocr; pg.autoMode = s.auto; pg.failed = false; reprocess(pg); }
  }
  state.sel = state.pages.findIndex(x => x.id === items[0].id); state.annSel = null; state.editing = null; state.dirty = true; refresh();
  if (items.length > 1) status(`${from === state.undo ? 'Rückgängig' : 'Wiederhergestellt'}: ${items.length} Seiten`);
}
const undo = () => restoreSnap(state.undo, state.redo ||= [], 'Nichts zum Rückgängigmachen.');
const redo = () => restoreSnap(state.redo ||= [], state.undo, 'Nichts zum Wiederherstellen.');

function drag(e, move, up) {
  e.preventDefault();
  const mv = ev => move(ev);
  const u = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', u); up && up(ev); };
  addEventListener('pointermove', mv); addEventListener('pointerup', u);
}

$('#overlay').addEventListener('pointerdown', e => {
  const p = cur(); if (!p || e.target.isContentEditable || e.button !== 0) return;
  if (e.target.closest('.signspot, .reqf, .ffw')) return;   // Formularfeld auf der Seite (app-v408): normale Eingabe; „Hier unterschreiben“-Schild bzw. Feld einer Unterschriftsanfrage: eigener Klick (js/pro.js)
  const ov = $('#overlay'), r = ov.getBoundingClientRect();
  const pt = ev => ({ x: clamp((ev.clientX - r.left) / r.width), y: clamp((ev.clientY - r.top) / r.height) });
  const s = pt(e);
  if (window.reqPlaceClick?.(p, s)) { e.preventDefault(); return; }   // Unterschriftsanfrage: Feld für eine Person setzen (js/pro.js)
  if (window.sigSlotClick?.(p, s)) { e.preventDefault(); return; }   // Platz für den Signaturstempel wählen (js/pro.js, app-v381)
  if (state.crop) {
    const h = e.target.closest('.ch'); if (!h) return;
    const i = +h.dataset.i;
    drag(e, ev => { const q = pt(ev); state.crop.corners[i] = [q.x, q.y]; h.style.left = q.x * 100 + '%'; h.style.top = q.y * 100 + '%'; updateCropPoly(); });
    return;
  }
  const annEl = e.target.closest('.ann');
  if (state.tool === 'select') {
    if (!annEl) { if (state.annSel) { state.annSel = null; renderAnns(); } return; }
    const a = p.annots.find(x => x.id == annEl.dataset.id);
    if (state.annSel !== a.id) { state.annSel = a.id; renderAnns(); }
    const el = ov.querySelector(`[data-id="${a.id}"]`), resize = e.target.classList.contains('handle');
    const o = { x: a.x, y: a.y, w: a.w, h: a.h };
    let moved = false;
    drag(e, ev => {
      const q = pt(ev);
      if (!moved) { pushUndo(p); moved = true; }
      if (resize) {
        a.w = Math.max(0.01, o.w + q.x - s.x);
        a.h = a.type === 'sign' || a.type === 'img' ? a.w * a.ar * p.w / p.h : Math.max(a.type === 'shape' ? 0 : 0.005, o.h + q.y - s.y);
      } else { a.x = o.x + q.x - s.x; a.y = o.y + q.y - s.y; }
      placeEl(el, a); state.dirty = true;
      if (a.type === 'shape') { el.querySelector('svg')?.remove(); el.insertAdjacentHTML('afterbegin', shapeSvg(a, ov.clientWidth, ov.clientHeight)); const ml = el.querySelector('.mlabel'); if (ml) ml.textContent = measureValue(a, p); }
    });
  } else if (state.tool === 'hl') {
    e.preventDefault();
    const words = hlWords(p), ix = words?.length ? hlIndex(words) : null, i0 = ix ? hlWordAt(ix, s) : -1;
    pushUndo(p);
    const a = { id: ++uid, type: 'hl', x: s.x, y: s.y, w: 0, h: 0, color: S.hlColor, style: S.hlStyle };
    if (i0 >= 0) hlSnap(a, ix, i0, i0);
    p.annots.push(a); renderAnns();
    const el = ov.querySelector(`[data-id="${a.id}"]`);
    drag(e, ev => {
      const q = pt(ev);
      if (i0 >= 0) { const j = hlNearest(ix, q); if (j >= 0) hlSnap(a, ix, i0, j); }
      else { a.x = Math.min(s.x, q.x); a.y = Math.min(s.y, q.y); a.w = Math.abs(q.x - s.x); a.h = Math.abs(q.y - s.y); }
      placeEl(el, a); hlPaint(el, a);
    }, () => {
      if (i0 < 0 && (a.w < 0.005 || a.h < 0.003)) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); if (!ix && p.kind === 'image' && !p.ocr) status('Zum Markieren einzelner Wörter zuerst die Texterkennung abwarten – oder einen Bereich aufziehen.'); renderAnns(); return; }
      if (i0 < 0 && ix) {   // Rechteck aufgezogen: Text darunter merken (für Kommentarliste und PDF)
        a.text = ix.seq.filter(({ w }) => { const cx = w.x + w.w / 2, cy = w.y + w.h / 2; return cx >= a.x && cx <= a.x + a.w && cy >= a.y && cy <= a.y + a.h; }).map(o => o.w.t).join(' ');
      }
      state.dirty = true; state.annSel = a.id;
      status(`${a.style === 'ul' ? 'Unterstrichen' : a.style === 'st' ? 'Durchgestrichen' : 'Markiert'}${a.text ? `: „${a.text.length > 60 ? a.text.slice(0, 60) + ' …' : a.text}“` : ''} – Farbe und Art oben ändern, Entf löscht.`);
      renderAnns();
    });
  } else if (['rd', 'wo', 'field', 'link', 'crop'].includes(state.tool)) {
    if (state.tool === 'wo' && pageProt(p) !== 'urkunde' && sigWarn(p, () => status('Jetzt den Bereich zum Abdecken aufziehen.'))) { e.preventDefault(); return; }
    pushUndo(p);
    if (state.tool === 'crop') p.annots = p.annots.filter(o => o.type !== 'crop');   // je Seite ein Ausschnitt
    const a = { id: ++uid, type: state.tool, x: s.x, y: s.y, w: 0, h: 0, ...rdLabel(state.tool) };
    if (a.type === 'field') { a.ftype = $('#fieldType').value; a.name = $('#fieldName').value.trim(); a.req = $('#fieldReq').checked; if (CALC_TYPES.has(a.ftype) && $('#fieldCalc').value.trim()) a.calc = $('#fieldCalc').value.trim(); }
    p.annots.push(a); renderAnns();
    const el = ov.querySelector(`[data-id="${a.id}"]`);
    drag(e, ev => {
      const q = pt(ev);
      a.x = Math.min(s.x, q.x); a.y = Math.min(s.y, q.y); a.w = Math.abs(q.x - s.x); a.h = Math.abs(q.y - s.y); placeEl(el, a);
    }, () => {
      if (a.type === 'field') { fieldDone(p, a); renderAnns(); return; }
      if (a.type === 'crop') {
        if (a.w < 0.03 || a.h < 0.03) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); }
        else { state.dirty = true; state.annSel = a.id; status('Zuschnitt: Beim Speichern wird die Seite auf diesen Ausschnitt gesetzt (Rahmen verschieben oder an der Ecke ändern; Entf hebt ihn auf). Der Inhalt außerhalb bleibt in der Datei – zum Entfernen „Schwärzen“ nutzen.'); }
        renderAnns(); return;
      }
      if (a.type === 'link') { if (a.w < 0.01 || a.h < 0.006 || !linkAsk(p, a)) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); } renderAnns(); return; }
      const prot = a.type === 'wo' ? pageProt(p) : '';
      if (prot === 'urkunde') { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); status(PROT_MSG.urkunde); }
      else if (a.w < 0.005 || a.h < 0.003) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); }
      else if (prot) { a.mark = true; state.dirty = true; status(PROT_MSG[prot]); }
      else {
        state.dirty = true;
        status(`${a.type === 'rd' ? 'Schwärzung' : 'Abdeckung'}: Die Seite wird beim Speichern als Bild übernommen, der verdeckte Text wird entfernt.`);
      }
      renderAnns();
    });
  } else if (state.tool === 'shape' && $('#shapeKind').value === 'mpoly') {
    // Vieleck messen: jeder Klick setzt einen Eckpunkt; Doppelklick, Klick auf den ersten Punkt oder Eingabetaste schließt (mind. 3 Punkte)
    e.preventDefault();
    const pp = state.poly && state.poly.pid === p.id ? state.poly : (state.poly = { pid: p.id, pts: [] });
    const f = pp.pts[0], r0 = ov.getBoundingClientRect();
    if (f && pp.pts.length >= 3 && Math.hypot((s.x - f[0]) * r0.width, (s.y - f[1]) * r0.height) < 10) return polyDone(p);
    pp.pts.push([s.x, s.y]); polyPreview(ov);
    status(pp.pts.length < 3 ? `Vieleck: Punkt ${pp.pts.length} gesetzt – weitere Eckpunkte anklicken.` : `Vieleck: ${pp.pts.length} Punkte – Doppelklick, Klick auf den ersten Punkt oder Eingabetaste schließt; Esc bricht ab.`);
  } else if (state.tool === 'shape') {
    // Form aufziehen: Rechteck/Ellipse im Rahmen, Linie/Pfeil vom Startpunkt zum Endpunkt (Umschalt: waagerecht/senkrecht)
    e.preventDefault(); pushUndo(p);
    const a = { id: ++uid, type: 'shape', kind: $('#shapeKind').value, color: $('#shapeColor').value, lw: +$('#shapeLw').value, fill: $('#shapeFill').checked, x: s.x, y: s.y, w: 0, h: 0, fx: false, fy: false };
    if (isMeasure(a)) a.scale = state.mscale || 1;
    p.annots.push(a); renderAnns();
    const el = ov.querySelector(`[data-id="${a.id}"]`);
    drag(e, ev => {
      let q = pt(ev);
      if (ev.shiftKey && (a.kind === 'line' || a.kind === 'arrow' || a.kind === 'mline')) q = Math.abs(q.x - s.x) * r.width > Math.abs(q.y - s.y) * r.height ? { x: q.x, y: s.y } : { x: s.x, y: q.y };
      a.x = Math.min(s.x, q.x); a.y = Math.min(s.y, q.y); a.w = Math.abs(q.x - s.x); a.h = Math.abs(q.y - s.y); a.fx = q.x < s.x; a.fy = q.y < s.y;
      placeEl(el, a); el.innerHTML = shapeSvg(a, ov.clientWidth, ov.clientHeight);
      if (isMeasure(a)) { const l = document.createElement('span'); l.className = 'mlabel'; l.textContent = measureValue(a, p); l.style.color = a.color; el.append(l); }
    }, () => {
      if (a.w < 0.008 && a.h < 0.008) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); status('Form aufziehen: Maustaste gedrückt halten und ziehen.'); return renderAnns(); }
      state.dirty = true; state.annSel = a.id; renderAnns();
      status(isMeasure(a) ? `Gemessen: ${measureValue(a, p)} (Maßstab 1:${+(a.scale || 1).toPrecision(4)}) – Maßstab oben ändern; „Aus bekannter Strecke“ rechnet ihn aus einer Strecke mit bekannter Länge aus.` : 'Form gesetzt – Art, Farbe und Strichstärke oben ändern, zum Verschieben ziehen, Entf löscht.');
    });
  } else if (state.tool === 'edit') {
    e.preventDefault();
    const hitEl = e.target.closest('.ann.text');
    if (hitEl) { state.editing = +hitEl.dataset.id; state.annSel = state.editing; renderAnns(); return; }
    editLineAt(p, s);
  } else if (state.tool === 'text') {
    e.preventDefault();
    const add = () => {
      pushUndo(p);
      const a = { id: ++uid, type: 'text', x: s.x, y: s.y, w: 0, h: 0, text: '', fs: +$('#fs').value, color: $('#color').value, ...textStyle() };
      p.annots.push(a); state.editing = a.id; state.annSel = a.id; setTool('select');
    };
    if (!sigWarn(p, add)) add();
  } else if (state.tool === 'note') {
    e.preventDefault(); pushUndo(p);
    const w = 0.26, a = { id: ++uid, type: 'note', x: clamp(s.x, 0, 1 - w), y: s.y, w, h: 0.05, text: '', fs: 0.0135, at: new Date().toLocaleDateString('de-DE'), by: S.author || '' };
    p.annots.push(a); state.editing = a.id; state.annSel = a.id; setTool('select');
    status('Notiz schreiben – sie wird beim Speichern gut lesbar auf die Seite gedruckt. Doppelklick bearbeitet, Entf löscht.');
  } else if (state.tool === 'ink') {
    // Freihand: Punkte sammeln, am Ende auf das umschließende Rechteck normieren (dann verschieb- und skalierbar)
    pushUndo(p);
    const a = { id: ++uid, type: 'ink', x: 0, y: 0, w: 1, h: 1, pts: [[s.x, s.y]], color: $('#color').value, lw: 0.0035 };
    p.annots.push(a); renderAnns();
    let el = ov.querySelector(`[data-id="${a.id}"]`);
    drag(e, ev => { const q = pt(ev); a.pts.push([q.x, q.y]); el.innerHTML = inkSvg(a, ov.clientWidth); }, () => {
      if (a.pts.length < 2) { p.annots.splice(p.annots.indexOf(a), 1); state.undo.pop(); return renderAnns(); }
      const xs = a.pts.map(q => q[0]), ys = a.pts.map(q => q[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(0.004, Math.max(...xs) - x0), h = Math.max(0.004, Math.max(...ys) - y0);
      a.pts = a.pts.map(([x, y]) => [(x - x0) / w, (y - y0) / h]); Object.assign(a, { x: x0, y: y0, w, h });
      state.dirty = true; renderAnns();
    });
  } else if (state.tool === 'stamp') {
    e.preventDefault(); pushUndo(p);
    const beleg = $('#stampText').value === 'BELEG', today = new Date().toLocaleDateString('de-DE');
    const word = beleg ? belegNext() : $('#stampText').value;   // fortlaufende Belegnummer (js/pro.js)
    const w = 0.26, h0 = w * 0.36 * p.w / p.h;
    // app-v388: Name und Uhrzeit (z. B. „GEPRÜFT / 10.12.2026 / M. Muster, 14:05“)
    const who = $('#stampWho')?.checked ? [S.author || LS.get('signName', ''), new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(', ') : '';
    const lines = 1 + ($('#stampDate').checked ? 1 : 0) + (who ? 1 : 0), h = h0 * (lines > 2 ? 1.35 : 1);
    const a = { id: ++uid, type: 'stamp', text: word + ($('#stampDate').checked ? '\n' + today : '') + (who ? '\n' + who : ''), color: beleg ? '#1e3a8a' : STAMP_COLORS[word] || '#c8102e', ...(beleg ? { beleg: true } : {}),
      x: clamp(s.x - w / 2, 0, 1 - w), y: clamp(s.y - h / 2, 0, 1 - h), w, h };   // h: Höhe je nach Zeilenzahl
    p.annots.push(a); state.annSel = a.id; state.dirty = true; renderAnns();
    status(`Stempel „${word}“ gesetzt. Weitere Klicks setzen weitere Stempel, Esc beendet.`);
  } else if (state.tool === 'sign') {
    e.preventDefault();
    const place = kind => {
      $('#signKind').value = kind;
      const src = state.sigs[kind], im = new Image();
      im.onload = () => {
        pushUndo(p);
        const ar = im.height / im.width, w = kind === 'initials' ? 0.1 : kind === 'stamp' ? 0.24 : 0.28, h = w * ar * p.w / p.h;
        const a = { id: ++uid, type: 'sign', kind, img: src, ar, x: clamp(s.x - w / 2, 0, 1 - w), y: clamp(s.y - h / 2, 0, 1 - h), w, h };
        p.annots.push(a); state.annSel = a.id; state.dirty = true;
        const od = kind === 'sign' && sigDateMode() ? addPlaceDate(p, a) : '';
        setTool('select');
        status(`${SIG_KINDS[kind]} gesetzt${od ? ` mit „${od}“` : ''} – zum Verschieben ziehen, Größe am Anfasser unten rechts.`);
      };
      im.src = src;
    };
    const kind = $('#signKind').value;
    if (state.sigs[kind]) place(kind); else openSign(place, kind);
  }
});
// Werkzeug „Unterschrift“: halbdurchsichtige Vorschau folgt dem Mauszeiger, damit klar ist, wo sie landet
$('#overlay').addEventListener('pointermove', e => {
  const ov = $('#overlay'); let g = ov.querySelector('.sigghost');
  const kind = $('#signKind').value, src = state.tool === 'sign' && e.pointerType !== 'touch' && state.sigs[kind], p = cur();
  if (!src || !p) { g?.remove(); return; }
  if (!g || g.dataset.src !== kind + src.length) { g?.remove(); g = document.createElement('img'); g.className = 'sigghost'; g.alt = ''; g.src = src; g.dataset.src = kind + src.length; ov.append(g); }
  const r = ov.getBoundingClientRect(), w = (kind === 'initials' ? 0.1 : kind === 'stamp' ? 0.24 : 0.28) * r.width;
  g.style.width = w + 'px'; g.style.left = (e.clientX - r.left - w / 2) + 'px'; g.style.top = (e.clientY - r.top - (g.naturalHeight ? w * g.naturalHeight / g.naturalWidth : 0) / 2) + 'px';
});
$('#overlay').addEventListener('pointerleave', () => $('#overlay .sigghost')?.remove());
// „Pflichtfeld“ wirkt auch auf das gerade markierte Formularfeld (bei Optionsfeldern auf die ganze Gruppe)
$('#fieldReq').addEventListener('change', e => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'field'); if (!a) return;
  pushUndo(p); for (const x of p.annots) if (x === a || (a.ftype === 'radio' && x.type === 'field' && x.ftype === 'radio' && x.name === a.name)) x.req = e.target.checked;
  state.dirty = true; renderAnns();
});
/* Rechenfelder (js/formcalc.js): Zahl/Betrag mit Formel aus anderen Feldern – Eingabefeld „Berechnung“ nur bei diesen Arten */
const CALC_TYPES = new Set(['number', 'amount']), SCRIPT_TYPES = new Set(['number', 'amount', 'email', 'iban', 'plz']);
const allFieldNames = () => [...new Set(state.pages.flatMap(p => p.annots.filter(a => a.type === 'field').map(a => a.name)).filter(Boolean))];
function calcCheck(formula) {
  if (!formula) return '';
  const r = FormCalc.parse(formula, allFieldNames());
  return r.error ? `Berechnung: ${r.error}` : '';
}
const syncCalcUi = () => { const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'field'); $('#fieldCalc').hidden = !CALC_TYPES.has(a ? a.ftype : $('#fieldType').value); $('#fieldScriptHint').hidden = !SCRIPT_TYPES.has(a ? a.ftype : $('#fieldType').value); if (a && document.activeElement !== $('#fieldCalc')) $('#fieldCalc').value = a.calc || ''; };
$('#fieldType').addEventListener('change', syncCalcUi);
$('#fieldCalc').addEventListener('change', e => {
  const v = e.target.value.trim(), p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'field');
  if (a && CALC_TYPES.has(a.ftype)) { pushUndo(p); if (v) a.calc = v; else delete a.calc; state.dirty = true; renderAnns(); }
  const err = calcCheck(v);
  status(err ? err + ' – Feldnamen prüfen (Feld zuerst anlegen) oder in eckige Klammern setzen.' : v ? `Berechnung „${v}“ übernommen – im PDF rechnet das Feld selbst (Acrobat, Foxit, Firefox).` : 'Berechnung entfernt.');
});
// Vieleck: Vorschau während des Klickens und Abschluss
function polyPreview(ov) {
  ov.querySelector('.polyprev')?.remove(); const pp = state.poly; if (!pp?.pts.length) return;
  const W = ov.clientWidth, H = ov.clientHeight, c = $('#shapeColor').value;
  ov.insertAdjacentHTML('beforeend', `<svg class="polyprev" width="${W}" height="${H}" style="position:absolute;left:0;top:0;pointer-events:none" aria-hidden="true"><polyline points="${pp.pts.map(([x, y]) => `${x * W},${y * H}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="6 4"/>${pp.pts.map(([x, y]) => `<circle cx="${x * W}" cy="${y * H}" r="4" fill="${c}"/>`).join('')}</svg>`);
}
function polyDone(p) {
  const pp = state.poly; state.poly = null; document.querySelector('#overlay .polyprev')?.remove();
  if (!pp || pp.pts.length < 3) { status('Vieleck abgebrochen – mindestens drei Eckpunkte nötig.'); return; }
  const xs = pp.pts.map(q => q[0]), ys = pp.pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x || 0.001, h = Math.max(...ys) - y || 0.001;
  pushUndo(p);
  const a = { id: ++uid, type: 'shape', kind: 'mpoly', color: $('#shapeColor').value, lw: +$('#shapeLw').value, x, y, w, h, pts: pp.pts.map(([u, v]) => [(u - x) / w, (v - y) / h]), scale: state.mscale || 1 };
  p.annots.push(a); state.annSel = a.id; state.dirty = true; renderAnns();
  status(`Gemessen: ${measureValue(a, p)} (Maßstab 1:${+(a.scale || 1).toPrecision(4)}).`);
}
$('#overlay').addEventListener('dblclick', e => {
  if (state.poly) { e.preventDefault(); const p = cur(); if (p && state.poly.pts.length > 3) state.poly.pts.pop(); return p && polyDone(p); }   // Doppelklick setzt zuvor einen doppelten Punkt
  const le = e.target.closest('.ann.link');
  if (le) { const p = cur(), a = p?.annots.find(x => x.id === +le.dataset.id); if (a) { pushUndo(p); if (!linkAsk(p, a)) state.undo.pop(); renderAnns(); } return; }
  const fe = e.target.closest('.ann.field');
  if (fe) {   // Formularfeld umbenennen
    const p = cur(), a = p?.annots.find(x => x.id === +fe.dataset.id); if (!a) return;
    if (a.ftype === 'radio') {
      const g = prompt('Gruppe des Optionsfelds (gleiche Gruppe = nur eine Auswahl möglich):', a.name); if (g == null || !g.trim()) return;
      const v = prompt('Wert dieser Option:', a.val); if (v == null || !v.trim()) return;
      pushUndo(p); a.name = g.trim().slice(0, 60); a.val = v.trim().slice(0, 40); state.dirty = true; renderAnns(); return;
    }
    if (a.ftype === 'select') {
      const n = prompt('Name des Formularfelds:', a.name); if (n == null || !n.trim()) return;
      const o = { opts: a.opts }; if (!fieldOpts(o)) return;
      pushUndo(p); a.name = n.trim().slice(0, 60); a.opts = o.opts; state.dirty = true; renderAnns(); return;
    }
    const n = prompt('Name des Formularfelds:', a.name); if (n == null || !n.trim() || n.trim() === a.name) return;
    pushUndo(p); a.name = n.trim().slice(0, 60); state.dirty = true; renderAnns(); return;
  }
  const el = e.target.closest('.ann.text, .ann.note');
  if (el) { state.editing = +el.dataset.id; state.annSel = state.editing; renderAnns(); return; }
  // Doppelklick auf vorhandenen Seitentext (Werkzeug „Auswählen“) = „Text ändern“ – wie in Word/Acrobat; neben dem Text passiert nichts
  if (state.tool === 'select' && !e.target.closest('.ann')) dblEditText(e);
});
async function dblEditText(e) {
  const p = cur(); if (!p) return;
  const r = $('#overlay').getBoundingClientRect(), s = { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  const words = await pageWords(p); if (!words?.length) return;
  const pad = 0.004, hit = words.find(w => s.x >= w.x - pad && s.x <= w.x + w.w + pad && s.y >= w.y - pad && s.y <= w.y + w.h + pad);
  if (!hit || coveredWord(p, hit)) return;
  getSelection()?.removeAllRanges();   // Doppelklick markiert sonst ein Wort im Browser
  await editLineAt(p, s);
}
/* Jedes Fenster lässt sich ohne Tastatur schließen (app-v395): ein ✕ oben rechts und ein Tipp neben das
   Fenster. Beides wirkt wie Esc – über das cancel-Ereignis, damit Fenster mit eigener Abbruch-Logik (Kamera, Rückfragen) richtig reagieren.
   Ein Tipp daneben schließt nur, wenn noch nichts eingegeben wurde; sonst blinkt das ✕, damit keine Eingabe versehentlich verloren geht.
   Als „daneben“ zählt nur ein Tipp, der außerhalb des Fensters beginnt und dort endet (Ziehen, Markieren und Wischen schließen nicht). */
const dlgCancel = d => { if (!d.open) return; const ev = new Event('cancel', { cancelable: true }); if (d.dispatchEvent(ev)) d.close(); };
const DLG_OWN_X = '#cmdDlg, #camDlg, [data-no-x]';   // Suche und Kamera haben ein eigenes Schließen (Kamera: Vollbild mit Bedienleiste)
function dlgAddX(d) {
  if (d.matches(DLG_OWN_X) || d.querySelector(':scope > .dlgxbar, #geDismiss')) return;
  const bar = document.createElement('div'), b = document.createElement('button'); bar.className = 'dlgxbar'; b.type = 'button'; b.className = 'dlgx';
  b.setAttribute('aria-label', I18N.t('Schließen')); b.title = I18N.t('Schließen'); b.textContent = '✕';
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dlgCancel(d); });
  bar.append(b); d.prepend(bar); d.classList.add('hasx');   // vorn in einer flachen, klebenden Leiste: bleibt beim Scrollen langer Fenster oben
}
// Der Browser setzt den ersten Fokus beim Öffnen auf das erste bedienbare Element – das soll weiter das erste Eingabefeld sein, nicht das ✕
function dlgFocusFix(d) {
  const x = d.querySelector(':scope > .dlgxbar .dlgx'); if (!x || document.activeElement !== x) return;
  const next = [...d.querySelectorAll('input:not([type=hidden]),select,textarea,button,[href],[tabindex]:not([tabindex="-1"])')]
    .find(el => el !== x && !el.disabled && el.offsetParent !== null);
  (next || x).focus({ preventScroll: true });
}
const outside = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
let dlgPress = null;
document.addEventListener('pointerdown', e => {
  const d = e.target; dlgPress = null;
  if (!e.isPrimary || e.button > 0 || !(d instanceof HTMLDialogElement) || !d.open || d.matches(DLG_OWN_X) || !d.matches(':modal') || !outside(d, e)) return;
  dlgPress = { d, id: e.pointerId };
}, true);
document.addEventListener('pointercancel', () => { dlgPress = null; }, true);
document.addEventListener('pointerup', e => {
  const p = dlgPress; dlgPress = null;
  if (!p || p.id !== e.pointerId || !p.d.open || !outside(p.d, e)) return;
  const eat = ev => { ev.preventDefault(); ev.stopPropagation(); };
  document.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', eat, true), 400);
  if (p.d.dataset.dirty) { const x = p.d.querySelector(':scope > .dlgxbar .dlgx'); if (x) { x.classList.remove('blink'); void x.offsetWidth; x.classList.add('blink'); } return; }
  dlgCancel(p.d);
}, true);
for (const ev of ['input', 'change']) document.addEventListener(ev, e => { const d = e.target.closest?.('dialog'); if (d?.open && e.isTrusted) d.dataset.dirty = '1'; }, true);
// Beim Öffnen: ✕ ergänzen (auch für später angelegte Fenster) und „schon etwas eingegeben“ zurücksetzen
new MutationObserver(ms => { for (const m of ms) { const d = m.target; if (d instanceof HTMLDialogElement && d.open) { delete d.dataset.dirty; dlgAddX(d); dlgFocusFix(d); } } })
  .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
document.querySelectorAll('dialog').forEach(dlgAddX);
// Fußbereich am Handy (pdfmy.de): „Menü ☰“ klappt alle Links als Fläche auf (app-v395). Esc, ein Link oder „Schließen ×“ klappt zu.
{ const more = document.getElementById('footMore'), foot = more?.closest('footer');
  if (more && foot) {
    const set = open => { foot.classList.toggle('expanded', open); more.setAttribute('aria-expanded', String(open)); more.textContent = open ? I18N.t('Schließen') + ' ×' : I18N.t('Menü') + ' ☰'; };
    set(false); more.addEventListener('click', () => set(!foot.classList.contains('expanded')));
    foot.addEventListener('keydown', e => { if (e.key === 'Escape' && foot.classList.contains('expanded')) { set(false); more.focus(); } });
    foot.addEventListener('click', e => { if (e.target.closest('#footLinks a')) set(false); });
    matchMedia('(max-width:760px)').addEventListener('change', e => { if (!e.matches) set(false); });
  } }
// Enter in einem Eingabefeld eines Dialogs löst die Hauptaktion aus (z. B. „Öffnen“ bei einer geschützten PDF), nicht den ersten Knopf
// im Formular – der ist oft „Abbrechen“ (Meldung 14.12.2026). Die Reihenfolge der Knöpfe bleibt, wie man sie kennt.
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
  const el = e.target; if (!(el instanceof HTMLInputElement) || /^(button|submit|reset|checkbox|radio|file|range|color|image)$/.test(el.type)) return;
  const f = el.form; if (!f || f.getAttribute('method') !== 'dialog') return;
  const first = f.querySelector('button[type=submit],button:not([type]),input[type=submit]'), main = f.querySelector('button.primary[type=submit]');
  if (!main || main === first || main.disabled) return;
  e.preventDefault(); main.click();
}, true);
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!$('#expDlg').open) openExport({ saveAs: e.shiftKey }); return; }
  if (state.poly && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); if (e.key === 'Enter') polyDone(cur()); else { state.poly = null; document.querySelector('#overlay .polyprev')?.remove(); status('Vieleck abgebrochen.'); } return; }
  if (e.target.matches('input,textarea,select,[contenteditable="true"]')) return;
  const p = cur();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
  else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && state.pages.length) { e.preventDefault(); printDoc(); }
  else if (e.key === '?') $('#helpDlg').showModal();
  else if ((e.key === 'Delete' || e.key === 'Backspace') && state.annSel && p) {
    pushUndo(p); const del = p.annots.find(a => a.id === state.annSel); p.annots = p.annots.filter(a => a.id !== state.annSel && a.id !== del?.cover); state.annSel = null; state.dirty = true; renderAnns(); e.preventDefault();
  } else if (e.key === 'Escape') { state.annSel = null; if (state.crop) { state.crop = null; renderStage(); } else setTool('select'); }
  else if (e.key === 'PageDown' || e.key === 'ArrowDown' && e.altKey) { if (state.sel < state.pages.length - 1) { state.sel++; refresh(); } }
  else if (e.key === 'PageUp' || e.key === 'ArrowUp' && e.altKey) { if (state.sel > 0) { state.sel--; refresh(); } }
});

function setTool(t) {
  if (state.poly) { state.poly = null; document.querySelector('#overlay .polyprev')?.remove(); }
  state.tool = t;
  if (t === 'sign') window.findSignSpots?.();   // Unterschriftsstellen im Dokument suchen
  if (t === 'edit') status('Text ändern: in eine Zeile oder einen Absatz klicken, dann tippen – Schrift, Farbe, Hintergrund und Zeilenumbruch werden übernommen. Leeren entfernt die Zeile. Der alte Text wird beim Speichern entfernt.');
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  renderAnns(); updateToolbar();
}
// Nur zeigen, was gerade gebraucht wird
function updateToolbar() {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel);
  $('#textOpts').hidden = !(['text', 'ink'].includes(state.tool) || ['text', 'ink'].includes(a?.type));
  $('#stampOpts').hidden = state.tool !== 'stamp';
  $('#shapeOpts').hidden = !(state.tool === 'shape' || a?.type === 'shape');
  if (a?.type === 'shape') { $('#shapeKind').value = a.kind; $('#shapeColor').value = a.color; $('#shapeLw').value = String(a.lw); $('#shapeFill').checked = !!a.fill; }
  mscaleUi(a);
  $('#fieldOpts').hidden = state.tool !== 'field';
  if (!$('#fieldOpts').hidden) syncCalcUi();
  $('#signOpts').hidden = state.tool !== 'sign';
  $('#hlOpts').hidden = !(state.tool === 'hl' || a?.type === 'hl');
  if (!$('#hlOpts').hidden) hlSync(a?.type === 'hl' ? a : null);
  // Optionen des gewählten Werkzeugs sichtbar machen (die Leiste ist breiter als schmale Fenster)
  const og = ['#signOpts', '#fieldOpts', '#stampOpts', '#shapeOpts', '#rdOpts', '#cropOpts', '#hlOpts', '#textOpts'].map(id => $(id)).find(g => g && !g.hidden);
  if (og && state.tool !== updateToolbar.last) requestAnimationFrame(() => og.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  updateToolbar.last = state.tool;
  $('#rdOpts').hidden = state.tool !== 'rd';
  $('#cropOpts').hidden = state.tool !== 'crop';
  $('#scanOpts').hidden = !p || p.kind !== 'image';
}
// Zuschneiden: Ausschnitt der aktuellen Seite auf alle Seiten übertragen bzw. aufheben
$('#cropAll').onclick = () => undoGroup(() => {   // ein Rückgängig-Schritt für alle Seiten (vorher je Seite, ab 60 Seiten nicht mehr vollständig)
  const c = cur()?.annots.find(a => a.type === 'crop');
  if (!c) return status('Zuerst auf dieser Seite einen Ausschnitt aufziehen.');
  let n = 0;
  for (const q of state.pages) { if (q === cur()) continue; pushUndo(q); q.annots = q.annots.filter(a => a.type !== 'crop'); q.annots.push({ id: ++uid, type: 'crop', x: c.x, y: c.y, w: c.w, h: c.h }); n++; }
  state.dirty = true; renderThumbs(); status(n ? `Ausschnitt auf ${n} weitere Seite(n) übertragen.` : 'Das Dokument hat nur diese Seite.');
});
$('#cropOff').onclick = () => {
  const p = cur(); if (!p || !p.annots.some(a => a.type === 'crop')) return status('Diese Seite ist nicht zugeschnitten.');
  pushUndo(p); p.annots = p.annots.filter(a => a.type !== 'crop'); state.dirty = true; renderAnns(); status('Zuschnitt aufgehoben.');
};
document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { setTool(b.dataset.tool); if (b.dataset.tool === 'sign') { if ($('#signMenu').hidden) openSignMenu(); else closeSignMenu(); } else closeSignMenu(); });
// Textmarker: Farbe und Art – gilt für neue Markierungen und für die gewählte
function hlSync(a) {
  const c = a?.color || S.hlColor, st = a?.style || S.hlStyle;
  document.querySelectorAll('.hlsw button').forEach(b => { b.style.background = b.dataset.c; b.setAttribute('aria-checked', String(b.dataset.c === c)); b.tabIndex = b.dataset.c === c ? 0 : -1; });
  $('#hlStyle').value = st;
}
function hlSet(k, v) {
  S[k] = v; saveSettings();
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'hl');
  if (a) { pushUndo(p); a[k === 'hlColor' ? 'color' : 'style'] = v; state.dirty = true; renderAnns(); }
  hlSync(a);
}
document.querySelectorAll('.hlsw button').forEach(b => {
  b.onclick = () => hlSet('hlColor', b.dataset.c);
  b.onkeydown = e => {   // Pfeiltasten wie bei einer Radiogruppe
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); const all = [...document.querySelectorAll('.hlsw button')], i = all.indexOf(b), n = all[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? all.length - 1 : 1)) % all.length];
    hlSet('hlColor', n.dataset.c); n.focus();
  };
});
$('#hlStyle').onchange = e => hlSet('hlStyle', e.target.value);
// Formen: Änderungen gelten für neue Formen und für die gewählte
['shapeKind', 'shapeColor', 'shapeLw', 'shapeFill'].forEach(id => $('#' + id).onchange = () => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'shape'); mscaleUi(a); if (!a) return;
  pushUndo(p); Object.assign(a, { kind: $('#shapeKind').value, color: $('#shapeColor').value, lw: +$('#shapeLw').value, fill: $('#shapeFill').checked }); state.dirty = true; renderAnns();
});
// Bild oder Logo einfügen (PNG mit Transparenz bleibt PNG, Fotos als JPEG) – mittig auf die aktuelle Seite, dann verschieben/skalieren
$('#btnImgIns').onclick = () => { if (cur()) $('#imgIn').click(); };
$('#imgIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; const p = cur(); if (!f || !p) return;
  try {
    const url = URL.createObjectURL(f), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url);
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = Imaging.canvas(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k)));
    const jpg = /jpe?g/i.test(f.type), x = c.getContext('2d'); if (jpg) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(im, 0, 0, c.width, c.height);
    const type = jpg ? 'image/jpeg' : 'image/png', bytes = await canvasBlob(c, type, 0.9);
    const img = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(new Blob([bytes], { type })); });
    pushUndo(p);
    const ar = c.height / c.width, w = Math.min(0.4, 0.4 / Math.max(1, ar * p.h / p.w * 0.9)), h = w * ar * p.w / p.h;
    const a = { id: ++uid, type: 'img', img, ar, x: (1 - w) / 2, y: clamp(0.35 - h / 2, 0, 1 - h), w, h, alt: f.name.replace(/\.[a-z0-9]+$/i, '') };
    p.annots.push(a); state.annSel = a.id; state.dirty = true; setTool('select');
    status('Bild eingefügt – zum Verschieben ziehen, Größe am Anfasser unten rechts, Entf löscht.');
  } catch (err) { console.warn(err); status('Das Bild konnte nicht gelesen werden – bitte PNG oder JPG wählen.'); }
};
// Schriftart, Fett, Kursiv für das Text-Werkzeug (app-v388); wirken auch auf das ausgewählte Textfeld
const textStyle = () => { const o = {}, f = $('#tfont').value; if (f && f !== 'sans') o.font = f; if ($('#tbold').getAttribute('aria-pressed') === 'true') o.bold = true; if ($('#titalic').getAttribute('aria-pressed') === 'true') o.italic = true; return o; };
const textStyleApply = () => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'text' && !x.cover); if (!a) return;
  pushUndo(p); const st = textStyle(); delete a.font; delete a.bold; delete a.italic; delete a.ofont; Object.assign(a, st); state.dirty = true; renderAnns();
};
$('#tfont').onchange = textStyleApply;
for (const id of ['tbold', 'titalic']) $('#' + id).onclick = () => { const b = $('#' + id); b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); textStyleApply(); };
['fs', 'color'].forEach(id => $('#' + id).onchange = () => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && (x.type === 'text' || x.type === 'ink'));
  if (a) { pushUndo(p); if (a.type === 'text') a.fs = +$('#fs').value; a.color = $('#color').value; renderAnns(); }
});
$('#mode').onchange = () => {
  const p = cur(); S.mode = $('#mode').value; saveSettings();
  if (p?.kind === 'image') { p.mode = S.mode; reprocess(p); state.dirty = true; refresh(); }
};
/* Schwärzen-Vorschläge: IBAN, E-Mail, Telefon, Steuer-ID, Geburtsdatum … auf allen Seiten finden und als Schwärzung setzen */
async function suggestRedactions() {
  const { n, kinds } = await redactWhere(Letter.findSensitive);
  status(n ? `${n} Stelle(n) zum Schwärzen vorgeschlagen (${[...kinds].join(', ')}). Bitte prüfen – Unpassendes anklicken und mit Entf löschen. Beim Speichern wird der Inhalt entfernt.`
    : 'Keine persönlichen Daten gefunden (IBAN, E-Mail, Telefon, Steuer-ID, Geburtsdatum, SV-Nummer).');
}
// Suchen & Schwärzen: jedes Vorkommen eines Begriffs (ohne Groß-/Kleinschreibung, Leerzeichen flexibel)
// Suchmuster für alle Suchen (Liste, Markierung, Ersetzen, Schwärzen): Groß/klein egal, „ß“ = „ss“, Leerraum flexibel; optional nur ganze Wörter
function searchRe(term, flags = 'giu', gap = '\\s+') {
  const body = term.trim().split(/\s+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(gap).replace(/ss|ß/gi, '(?:ss|ß)');
  // „Nur ganze Wörter“: Safari unter 16.4 kennt keinen Lookbehind – dort wird nur das Wortende geprüft statt mit einem Fehler abzubrechen
  return new RegExp(state.qWhole ? `${LOOKBEHIND ? '(?<![\\p{L}\\p{N}])' : ''}${body}(?![\\p{L}\\p{N}])` : body, flags);
}
const LOOKBEHIND = (() => { try { return new RegExp('(?<!a)b').test('b'); } catch { return false; } })();
// Trifft das Muster genau die Wortfolge (beginnt im ersten, endet im letzten Wort)?
function wordsMatch(ws, re) {
  const s = ws.map(w => w.t).join(' '), m = re.exec(s); if (!m) return false;
  return m.index < ws[0].t.length && m.index + m[0].length > s.length - ws[ws.length - 1].t.length;
}
// Treffer auf einer Seite aus der Wortebene: je Treffer die beteiligten Wörter (auch Wortgruppen wie „15. November“)
function wordHits(p, words, q = state.query) {
  const n = q.trim().split(/\s+/).length, re = searchRe(q, 'iu'), out = [];
  if (!q.trim()) return out;
  // Bei PDFs mit Textebene ist ein „Wort“ oft eine ganze Zeile: Wortgruppen darum auch in weniger Einträgen suchen
  for (let i = 0; i < (words || []).length; i++) for (let k = 1; k <= n && i + k <= words.length; k++) {
    const ws = words.slice(i, i + k);
    if (wordsMatch(ws, re)) { if (!ws.some(w => coveredWord(p, w))) out.push(ws); i += k - 1; break; }
  }
  return out;
}
function findTerm(term) {
  if (!term.trim()) return () => [];
  const re = searchRe(term, 'giu', '\\s*');
  return text => [...text.matchAll(re)].map(m => ({ start: m.index, end: m.index + m[0].length, kind: `„${term.trim()}“` }));
}
async function redactSearch() {
  const term = $('#q').value.trim(); if (term.length < 2) return;
  const { n } = await redactWhere(findTerm(term));
  status(n ? `${n} Fundstelle(n) von „${term}“ geschwärzt – bitte prüfen. Beim Speichern wird der Inhalt entfernt (auch aus der Textebene).` : `„${term}“ kommt im Dokument nicht vor.`);
}
// Schwärzungen für alle Fundstellen setzen: find(text) → [{ start, end, kind }]
// Grund der Schwärzung (S19, app-v388): steht weiß in der schwarzen Fläche – nur als Bild, nicht als Text
function rdLabel(tool) { const v = tool === 'rd' && window.Schwaerzen ? Schwaerzen.cleanLabel($('#rdLabel')?.value || '') : ''; return v ? { label: v } : {}; }
$('#rdLabel')?.addEventListener('change', () => {
  const p = cur(), a = p?.annots.find(x => x.id === state.annSel && x.type === 'rd'); if (!a) return;
  pushUndo(p); const v = rdLabel('rd').label; if (v) a.label = v; else delete a.label; state.dirty = true; renderAnns();
});
async function redactWhere(find) {
  await waitForOcr(state.pages);
  let n = 0; const kinds = new Set();
  for (const p of state.pages) {
    const words = p.ocr?.allWords || p.ocr?.words || (p.kind === 'pdf' && p.native ? await nativeWords(p) : null);
    if (!words?.length) continue;
    let text = '', map = [];
    words.forEach((w, i) => { if (text) text += ' '; map.push([text.length, text.length + w.t.length, i]); text += w.t; });
    const hits = find(text); if (!hits.length) continue;
    pushUndo(p);
    for (const h of hits) {
      const ws = map.filter(([s, e]) => e > h.start && s < h.end).map(([, , i]) => words[i]);
      // je Zeile ein Rechteck
      const lines = [];
      for (const w of ws) { const l = lines.find(l => Math.abs(l.y + l.h / 2 - (w.y + w.h / 2)) < Math.max(l.h, w.h) * 0.6); if (l) { const x2 = Math.max(l.x + l.w, w.x + w.w), y2 = Math.max(l.y + l.h, w.y + w.h); l.x = Math.min(l.x, w.x); l.y = Math.min(l.y, w.y); l.w = x2 - l.x; l.h = y2 - l.y; } else lines.push({ x: w.x, y: w.y, w: w.w, h: w.h }); }
      for (const l of lines) {
        if (p.annots.some(a => a.type === 'rd' && overlaps(a, l))) continue;
        p.annots.push({ id: ++uid, type: 'rd', x: l.x - 0.003, y: l.y - 0.003, w: l.w + 0.006, h: l.h + 0.006, kind: h.kind, ...rdLabel('rd') }); n++;
      }
      kinds.add(h.kind);
    }
  }
  state.dirty = state.dirty || n > 0; refresh();
  return { n, kinds };
}
$('#rdAuto').onclick = suggestRedactions;
$('#qRedact').onclick = redactSearch;
$('#rotL').onclick = () => rotateTargets(-90);
$('#rotR').onclick = () => rotateTargets(90);
$('#zoomIn').onclick = () => { state.zoom = Math.min(3, state.zoom * 1.25); renderStage(); };
$('#zoomOut').onclick = () => { state.zoom = Math.max(0.4, state.zoom / 1.25); renderStage(); };
$('#undo').onclick = undo;
$('#reOcr').onclick = () => {
  const list = targets(); if (!list.length) return;
  for (const p of list) Object.assign(p, { ocr: null, native: null, failed: false, ocrRetried: false, orientChecked: false, forceOcr: true, blank: false });
  status(`Texterkennung für ${list.length} Seite(n) …`, 0); runOcrAll().then(() => status(`Texterkennung fertig: ${list.length} Seite(n). Der Text ist durchsuchbar und wird beim Speichern eingebettet.`));
};
$('#btnOcrAll').onclick = () => {
  // Alle Seiten ohne Text erkennen; Seiten mit vorhandener Textebene behalten ihren (genaueren) Originaltext
  const todo = state.pages.filter(p => !p.native && !p.ocr && !(p.blank && !p.keepBlank));
  todo.forEach(p => Object.assign(p, { failed: false, forceOcr: true }));
  if (!todo.length) return status('Alle Seiten haben bereits Text (erkannt oder im PDF vorhanden).');
  status(`Texterkennung für ${todo.length} Seite(n) …`, 0); runOcrAll().then(() => status(`Texterkennung fertig: ${todo.length} Seite(n).`));
};
addEventListener('resize', () => renderStage());

/* ---------- Erkannten Text prüfen (Lücke K24): unsichere Wörter der Texterkennung nacheinander zeigen und verbessern ----------
   Wie „Verdächtige Wörter korrigieren“ in Acrobat Pro – mit Bildausschnitt, Enter zum nächsten Wort, alles auf dem Gerät. */
const OCR_UNSURE = 75;
const ocrSuspects = () => state.pages.flatMap((p, pi) => (p.ocr?.words || []).map((w, i) => ({ p, pi, i, w }))
  .filter(({ w }) => w.c != null && w.c < OCR_UNSURE && !w.ok && /[\p{L}\p{N}]/u.test(w.t)));
let ocrChk = null;
async function ocrCheckOpen() {
  if (!state.pages.length) return status(I18N.t('Zuerst eine PDF oder einen Scan öffnen.'));
  const todo = state.pages.filter(p => !p.native && !p.ocr && !(p.blank && !p.keepBlank));
  if (todo.length) {
    todo.forEach(p => Object.assign(p, { failed: false, forceOcr: true }));
    status(I18N.t('Texterkennung läuft – danach zeigt PDFMy die unsicheren Wörter …'), 0); await runOcrAll();
  }
  if (!state.pages.some(p => p.ocr)) { toast(I18N.t('Diese Datei hat eine echte Textebene – es gibt keinen erkannten Text zu prüfen.'), 7000); return; }
  const list = ocrSuspects().map(({ p, w }) => ({ p, w }));
  if (!list.length) { toast(I18N.t('Keine unsicheren Wörter – die Texterkennung ist sich überall sicher.'), 7000); return; }
  ocrChk = { list, k: 0, fixed: 0 };
  $('#ocrChkDlg').showModal(); await ocrCheckShow();
}
async function ocrCheckShow() {
  const { list, k } = ocrChk, { p, w } = list[k], pi = state.pages.indexOf(p);
  $('#ocrChkPos').textContent = I18N.t(`Seite ${pi + 1} – Wort ${k + 1} von ${list.length}`);
  $('#ocrChkBack').disabled = k === 0;
  const inp = $('#ocrChkIn'); inp.value = w.t; inp.focus(); inp.select();
  if (state.sel !== pi && pi >= 0) { state.sel = pi; refresh(); }
  // Bildausschnitt: das Wort mit etwas Umgebung, das Wort gelb umrandet
  try {
    const img = p.kind === 'image' ? p.processed : (p._chkImg ||= await renderPdf(p, 160));
    if (ocrChk?.list[ocrChk.k]?.w !== w) return;   // inzwischen weitergeblättert
    const W = img.width, H = img.height, x0 = Math.max(0, (w.x - 0.1) * W), x1 = Math.min(W, (w.x + w.w + 0.1) * W), y0 = Math.max(0, (w.y - w.h * 1.2) * H), y1 = Math.min(H, (w.y + w.h * 2.2) * H);
    const cv = $('#ocrChkImg'), sc = Math.min(3, 560 / Math.max(1, x1 - x0)); cv.width = Math.round((x1 - x0) * sc); cv.height = Math.round((y1 - y0) * sc);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    if (img instanceof ImageData) { const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(img, 0, 0); g.drawImage(t, x0, y0, x1 - x0, y1 - y0, 0, 0, cv.width, cv.height); }
    else g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, cv.width, cv.height);
    g.strokeStyle = '#e0a800'; g.lineWidth = 3; g.strokeRect((w.x * W - x0) * sc - 3, (w.y * H - y0) * sc - 3, w.w * W * sc + 6, w.h * H * sc + 6);
    cv.hidden = false;
  } catch (e) { console.warn(e); $('#ocrChkImg').hidden = true; }
}
function ocrCheckApply(val) {
  const { p, w } = ocrChk.list[ocrChk.k], o = p.ocr, old = w.t, nv = String(val).replace(/\s+/g, ' ').trim();
  if (nv !== old) {
    // im Seitentext dieselbe Stelle ändern (n-tes Vorkommen des Worts)
    const n = o.words.slice(0, o.words.indexOf(w)).filter(x => x.t === old).length;
    let pos = -1; for (let j = 0; j <= n; j++) { pos = o.text.indexOf(old, pos + 1); if (pos < 0) break; }
    if (pos >= 0) o.text = o.text.slice(0, pos) + nv + o.text.slice(pos + old.length).replace(nv ? /^/ : /^ /, '');
    const a = (o.allWords || []).find(x => x.x === w.x && x.y === w.y && x.t === old);
    if (nv) { w.t = nv; if (a) a.t = nv; }
    else { o.words.splice(o.words.indexOf(w), 1); if (a) o.allWords.splice(o.allWords.indexOf(a), 1); }   // leer = Wort löschen (Fleck, Strich)
    p.nwords = null; ocrChk.fixed++; state.dirty = true;
  }
  w.ok = true;
  return ocrCheckNext(1);
}
function ocrCheckNext(step) {
  ocrChk.k += step;
  if (ocrChk.k < 0) ocrChk.k = 0;
  if (ocrChk.k >= ocrChk.list.length) return ocrCheckDone();
  return ocrCheckShow();
}
function ocrCheckDone() {
  if (!ocrChk) return;
  const n = ocrChk.fixed; ocrChk = null;
  if ($('#ocrChkDlg').open) $('#ocrChkDlg').close();
  state.pages.forEach(p => { delete p._chkImg; });
  if (n) { renderStage(); analyze(); }
  toast(I18N.t(`Erkannten Text geprüft: ${n} Wort/Wörter verbessert.`), 6000);
}
$('#btnOcrCheck').onclick = () => { if (typeof closeMenu === 'function') closeMenu(); ocrCheckOpen(); };
$('#ocrChkForm').onsubmit = e => { e.preventDefault(); ocrCheckApply($('#ocrChkIn').value); };
$('#ocrChkSkip').onclick = () => ocrCheckNext(1);
$('#ocrChkBack').onclick = () => ocrCheckNext(-1);
$('#ocrChkDone').onclick = () => ocrCheckDone();
$('#ocrChkDlg').addEventListener('close', () => { if (ocrChk) ocrCheckDone(); });

/* ---------- Zuschneiden / Entzerren ---------- */
function renderCrop(ov) {
  ov.className = 't-crop';
  ov.innerHTML = '<svg class="cropsvg" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>';
  state.crop.corners.forEach(([x, y], i) => {
    const h = document.createElement('div'); h.className = 'ch'; h.dataset.i = i;
    h.style.left = x * 100 + '%'; h.style.top = y * 100 + '%'; ov.append(h);
  });
  updateCropPoly();
}
function updateCropPoly() {
  const poly = $('#overlay polygon'); if (poly) poly.setAttribute('points', state.crop.corners.map(([x, y]) => `${x * 100},${y * 100}`).join(' '));
}
$('#btnCrop').onclick = () => {
  const p = cur(); if (!p || p.kind !== 'image') return;
  const det = Imaging.detectDocument(p.orig);
  state.crop = { id: p.id, corners: det.found ? det.corners : [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97]] };
  status(det.found ? 'Blattkanten erkannt – Ecken bei Bedarf verschieben, dann „Übernehmen“.' : 'Ecken auf die Blattkanten ziehen, dann „Übernehmen“.');
  renderStage();
};
$('#cropCancel').onclick = () => { state.crop = null; renderStage(); };
$('#cropFull').onclick = () => { state.crop.corners = [[0, 0], [1, 0], [1, 1], [0, 1]]; renderAnns(); };
$('#cropApply').onclick = () => {
  const p = cur(); if (!p || !state.crop) return;
  status('Entzerre Seite …');
  // Fotos: Seitenverhältnis behalten und nicht nach Textzeilen geraderichten
  let c = Imaging.warp(p.orig, state.crop.corners, !p.photo);
  if (S.autoDeskew && !p.photo) c = Imaging.deskew(c).canvas;
  // Anmerkungen passen nach dem Entzerren nicht mehr an ihre Stelle – entfernen, aber mit Rückgängig (vorher still verloren)
  const lost = p.annots.length; pushUndo(p, true);
  p.orig = c; p.autoMode = null; p.annots = []; p.ocr = null; p.failed = false; p.orientChecked = false;
  reprocess(p); state.crop = null; state.dirty = true; refresh();
  status(lost ? I18N.t(`Seite zugeschnitten – ${lost} Anmerkung(en) der Seite entfernt. Strg+Z holt sie zurück.`) : p.photo ? 'Foto zugeschnitten.' : 'Seite zugeschnitten.');
  if (S.autoOcr) runOcrAll();
};

/* ---------- Gerade ausrichten (app-v344): Scan um einen beliebigen Winkel drehen oder die automatische Begradigung zurücknehmen ----------
   Anlass Meldungen 2026-0005/0007: eine Urkunde, deren Druck minimal schräg zum Heftrand sitzt – PDFMy richtet nach den Textzeilen aus,
   wer lieber am Rand ausrichtet oder die Automatik zurücknehmen will, braucht eine Feindrehung (wie Acrobat Scan, PDF24). */
$('#btnStraight').onclick = async () => {
  const p = cur(); if (!p || p.kind !== 'image') return;
  const dlg = $('#stDlg'), cv = $('#stCanvas'), rng = $('#stRange'), base = Imaging.scaled(p.orig, 820);
  const draw = () => {
    const a = +rng.value; $('#stVal').textContent = `${I18N.fmtNum(Math.round(a * 10) / 10)}°`;
    const r = a ? Imaging.rotateBy(base, a) : base; cv.width = r.width; cv.height = r.height;
    const x = cv.getContext('2d'); x.drawImage(r, 0, 0); x.strokeStyle = 'rgba(37, 99, 235, .45)'; x.lineWidth = 1;
    for (let gx = 40; gx < cv.width; gx += 40) { x.beginPath(); x.moveTo(gx + 0.5, 0); x.lineTo(gx + 0.5, cv.height); x.stroke(); }
    for (let gy = 40; gy < cv.height; gy += 40) { x.beginPath(); x.moveTo(0, gy + 0.5); x.lineTo(cv.width, gy + 0.5); x.stroke(); }
  };
  rng.value = 0; rng.oninput = draw;
  $('#stAuto').onclick = () => {
    const s = Imaging.skewInfo(base); rng.value = s.ok ? -s.angle : 0; draw();
    if (!s.ok) status(I18N.t('Die Textzeilen zeigen keinen eindeutigen Winkel – bitte mit dem Regler ausrichten.'));
  };
  $('#stScan').disabled = !p.skew; $('#stScan').onclick = () => { rng.value = p.skew || 0; draw(); };
  draw(); dlg.returnValue = ''; dlg.showModal(); rng.focus();
  await new Promise(r => dlg.addEventListener('close', r, { once: true }));
  const a = Math.round(+rng.value * 100) / 100;
  if (dlg.returnValue !== 'ok' || !a) return;
  p.orig = Imaging.rotateBy(p.orig, a);
  p.skew = Math.round(((p.skew || 0) - a) * 100) / 100;
  p.label = p.label.replace(/-?[\d.,]+° gerade gerichtet/, '').replace(/\(, |, \)/g, m => m === '(, ' ? '(' : ')').replace(/ \(\)/, '') + (p.skew ? ` (${I18N.fmtNum(p.skew)}° gerade gerichtet)` : '');
  p.ocr = null; p.failed = false; p.orientChecked = true;   // Lage hat der Nutzer bestimmt – nicht automatisch weiterdrehen
  reprocess(p); state.dirty = true; refresh();
  status(I18N.t(`Seite um ${I18N.fmtNum(a)}° gedreht.`));
  if (S.autoOcr) runOcrAll();
};

/* ---------- Unterschrift, Kürzel, Firmenstempel: zeichnen, tippen oder Bild hochladen – alles lokal ---------- */
const SIG_KINDS = { sign: 'Unterschrift', initials: 'Kürzel', stamp: 'Firmenstempel' };
const SIG_FONTS = [['Sig Dancing', 'Schwungvoll'], ['Sig Vibes', 'Elegant'], ['Sig Allura', 'Klassisch'], ['Sig Caveat', 'Locker'], ['Sig Apple', 'Handschrift']];
state.sigs = LS.get('signatures', null) || { sign: LS.get('signature', null) };   // frühere einzelne Unterschrift übernehmen
let signCb = null, sigMode = 'draw', strokes = [], upImg = null, sigFont = SIG_FONTS[0][0];
const sigKindSel = () => document.querySelector('[name=sigKind]:checked').value;
const sigColorSel = () => document.querySelector('[name=sigColor]:checked').value;
// Gespeicherte Unterschriften (je Art getrennt) – frühere Einzel-Unterschrift wird übernommen; Speicher als dauerhaft anfordern
function sigStore(kind, data) {
  const st = LS.get('signatures', null) || {};
  if (data) st[kind] = data; else delete st[kind];
  for (const k of Object.keys(st)) if (!st[k]) delete st[k];
  if (Object.keys(st).length) LS.set('signatures', st); else LS.del('signatures');
  LS.del('signature');
  try { navigator.storage?.persist?.(); } catch {}
}
if (LS.get('signature', null) && !LS.get('signatures', null)) sigStore('sign', LS.get('signature', null));
function showSaved() {
  const k = sigKindSel(), src = state.sigs[k], box = $('#sgSaved');
  box.hidden = !src; if (src) { $('#sgSavedImg').src = src; $('#sgSavedImg').alt = `Gespeicherte ${SIG_KINDS[k]}`; }
}
// Nach dem Anlegen: Vorschau folgt dem Mauszeiger, Klick (oder Tippen) setzt sie – wie bei Adobe
function armSign(kind) {
  $('#signKind').value = kind;
  if (!state.pages.length) { status(`${SIG_KINDS[kind]} gespeichert. Dokument öffnen, dann Werkzeug „Unterschrift“ wählen und auf die Stelle klicken.`); return; }
  setTool('sign');
  status(`${SIG_KINDS[kind]} bereit – jetzt auf die Stelle im Dokument klicken bzw. tippen, an der sie stehen soll (Esc bricht ab).`);
  toast(`Jetzt auf die Stelle klicken, an der die ${SIG_KINDS[kind]} stehen soll.`, 6000);
}
const initialsOf = n => { n = (n || '').trim(); if (n.length <= 4) return n; return n.split(/[\s-]+/).filter(Boolean).map(w => w[0].toUpperCase()).join('').slice(0, 3); };
/* opts.lock: Art fest (Unterschriftsanfrage – sonst würde ein Kürzel oder Stempel stillschweigend übergangen), opts.name: Name vorbelegen */
function openSign(cb, kind = 'sign', opts = {}) {
  signCb = cb;
  document.querySelector(`[name=sigKind][value="${kind}"]`).checked = true;
  document.querySelector('#signDlg .sgrow').hidden = !!opts.lock;
  $('#signT').textContent = opts.lock ? I18N.t(kind === 'initials' ? 'Ihr Kürzel' : 'Ihre Unterschrift') + (opts.name ? ` – ${opts.name}` : '') : I18N.t('Unterschrift');
  strokes = []; upImg = null; drawPad(); $('#sgErr').textContent = '';
  const pv = $('#sgUpPrev'); pv.width = pv.height = 10; pv.hidden = true; $('#sgDropHint').hidden = false;
  $('#sgRemember').checked = !window.sigGuest && LS.get('keepSign', true);   // ab Werk merken – sonst ist die Unterschrift nach dem Neuladen weg
  $('#sgRemember').closest('label')?.toggleAttribute('hidden', !!window.sigGuest);   // vor Ort: nichts merken
  showSaved();
  const who = window.sigGuest || opts.name || S.author || '';
  $('#sgName').value = kind === 'initials' ? initialsOf(who) : (who.length > 4 ? who : '');
  $('#sgKeepColor').checked = kind === 'stamp';
  setSigMode(kind === 'stamp' ? 'upload' : 'draw');
  $('#signDlg').showModal();
}
function setSigMode(m) {
  sigMode = m;
  document.querySelectorAll('.sgtabs [data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  $('#sgDraw').hidden = m !== 'draw'; $('#sgType').hidden = m !== 'type'; $('#sgUp').hidden = m !== 'upload';
  $('#sgColors').hidden = m === 'upload' && $('#sgKeepColor').checked;
  if (m === 'type') { renderFonts(); setTimeout(() => $('#sgName').focus(), 30); }
}
document.querySelectorAll('.sgtabs [data-mode]').forEach(b => b.onclick = () => setSigMode(b.dataset.mode));
$('.sgtabs').addEventListener('keydown', e => {   // Pfeiltasten wechseln zwischen den Reitern
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const tabs = [...document.querySelectorAll('.sgtabs [data-mode]')], i = tabs.findIndex(t => t.dataset.mode === sigMode);
  const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; setSigMode(n.dataset.mode); n.focus();
});
document.querySelectorAll('[name=sigKind]').forEach(r => r.onchange = () => {
  const k = sigKindSel(); showSaved();
  if (k === 'initials' && (!$('#sgName').value || $('#sgName').value.length > 4)) $('#sgName').value = initialsOf($('#sgName').value || S.author || '');
  if (k === 'stamp') { $('#sgKeepColor').checked = true; setSigMode('upload'); } else if (sigMode === 'type') renderFonts();
});
document.querySelectorAll('[name=sigColor]').forEach(r => r.onchange = () => { drawPad(); if (sigMode === 'type') renderFonts(); if (upImg) previewUpload(); });
// Zeichnen: Striche merken (für „zurück“ und Farbwechsel), geglättet als Kurven durch die Mittelpunkte
function drawPad() {
  const c = $('#signPad'), x = c.getContext('2d'), col = sigColorSel();
  x.clearRect(0, 0, c.width, c.height); x.strokeStyle = x.fillStyle = col; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 5;
  for (const st of strokes) {
    if (st.length < 3) { x.beginPath(); x.arc(st[0][0], st[0][1], 2.8, 0, 7); x.fill(); if (st.length < 2) continue; }
    x.beginPath(); x.moveTo(st[0][0], st[0][1]);
    for (let i = 1; i < st.length - 1; i++) x.quadraticCurveTo(st[i][0], st[i][1], (st[i][0] + st[i + 1][0]) / 2, (st[i][1] + st[i + 1][1]) / 2);
    x.lineTo(st[st.length - 1][0], st[st.length - 1][1]); x.stroke();
  }
  c.dataset.empty = strokes.length ? '' : '1';
}
$('#signPad').addEventListener('pointerdown', e => {
  const c = $('#signPad'), r = c.getBoundingClientRect(), sx = c.width / r.width, sy = c.height / r.height;
  const pt = ev => [(ev.clientX - r.left) * sx, (ev.clientY - r.top) * sy];
  const st = [pt(e)]; strokes.push(st); drawPad();
  drag(e, ev => { st.push(pt(ev)); drawPad(); });
});
$('#signClear').onclick = () => { strokes = []; drawPad(); };
$('#signUndo').onclick = () => { strokes.pop(); drawPad(); };
/* Handy als Zeichenfläche ohne Cloud (app-v381, js/sigqr.js): am Handy zeichnen → QR-Code; am PC mit der Kamera lesen → Striche im
   Zeichenfeld, danach wie gewohnt „Übernehmen“. Kein Server, keine Kopplung, das Kamerabild bleibt im Browser. */
let sgQrStream = null, sgQrTimer = 0;
const sgQrStop = () => { clearInterval(sgQrTimer); sgQrTimer = 0; sgQrStream?.getTracks().forEach(t => t.stop()); sgQrStream = null; };
$('#sgQrClose').onclick = () => { sgQrStop(); $('#sgQrDlg').close(); };
$('#sgQrDlg').addEventListener('close', sgQrStop);
$('#sgQrShow').onclick = async () => {
  const t = SigQr.encode(strokes);
  if (!t) return void ($('#sgErr').textContent = I18N.t('Bitte zuerst ins Feld schreiben.'));
  await loadQrcode();
  const q = qrcode(0, 'M'); q.addData(t); q.make();
  const n = q.getModuleCount(), m = 4; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  $('#sgQrCode').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="${esc(I18N.t('QR-Code mit Ihrer Unterschrift'))}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  $('#sgQrShowBox').hidden = false; $('#sgQrScanBox').hidden = true; $('#sgQrDlg').showModal();
};
$('#sgQrScan').onclick = async () => {
  $('#sgQrShowBox').hidden = true; $('#sgQrScanBox').hidden = false; $('#sgQrMsg').textContent = I18N.t('Kamera wird gestartet …'); $('#sgQrDlg').showModal();
  try {
    await loadJsQR();
    sgQrStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    const v = $('#sgQrVideo'); v.srcObject = sgQrStream; await v.play();
    $('#sgQrMsg').textContent = I18N.t('QR-Code vom Handy vor die Kamera halten …');
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    sgQrTimer = setInterval(() => {
      if (!v.videoWidth) return;
      cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0);
      const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
      if (!r?.data) return;
      const c = $('#signPad'), st = SigQr.decode(r.data, c.width, c.height);
      if (!st) { $('#sgQrMsg').textContent = I18N.t('Das ist kein Unterschrifts-Code von PDFMy.'); return; }
      sgQrStop(); $('#sgQrDlg').close();
      strokes = st; setSigMode('draw'); drawPad(); $('#sgErr').textContent = '';
      status('Unterschrift vom Handy übernommen – prüfen und „Übernehmen“ klicken.');
    }, 250);
  } catch (e) {
    sgQrStop();
    $('#sgQrMsg').textContent = I18N.t('Die Kamera lässt sich nicht starten – bitte den Zugriff erlauben oder eine Kamera anschließen.');
  }
};
$('#signCancel').onclick = () => $('#signDlg').close();
$('#sgSavedDel').onclick = () => {
  const k = sigKindSel(); if (!confirm(`Gespeicherte ${SIG_KINDS[k]} löschen? Bereits gesetzte bleiben im Dokument.`)) return;
  state.sigs[k] = null; if (k === 'sign') state.signature = null; sigStore(k, null); showSaved(); status(`${SIG_KINDS[k]} gelöscht.`);
};
// Tippen: Name in fünf Handschrift-Stilen zur Auswahl (Schriften liegen lokal in vendor/fonts/sign, freie Lizenzen)
function renderFonts() {
  const box = $('#sgFonts'), name = $('#sgName').value.trim() || (sigKindSel() === 'initials' ? 'EM' : 'Ihr Name'), col = sigColorSel();
  box.replaceChildren(...SIG_FONTS.map(([f, label]) => {
    const l = document.createElement('label'); l.style.fontFamily = `"${f}", cursive`; l.style.color = col; l.title = label;
    const i = document.createElement('input'); i.type = 'radio'; i.name = 'sigFont'; i.value = f; i.checked = f === sigFont; i.setAttribute('aria-label', `Schriftstil ${label}`);
    i.onchange = () => { sigFont = f; };
    l.append(i, document.createTextNode(name)); return l;
  }));
}
$('#sgName').addEventListener('input', renderFonts);
async function typedCanvas() {
  const name = $('#sgName').value.trim(); if (!name) return null;
  try { await document.fonts.load(`80px "${sigFont}"`); } catch {}
  const c = Imaging.canvas(1600, 420), x = c.getContext('2d');
  let size = 170; x.font = `${size}px "${sigFont}"`; size = Math.min(size, size * 1480 / Math.max(1, x.measureText(name).width));
  x.font = `${size}px "${sigFont}"`; x.fillStyle = sigColorSel(); x.textBaseline = 'middle'; x.fillText(name, 50, 220);
  return c;
}
// Hochladen: Papier wird durchsichtig, Tinte bleibt (Farbe wählbar oder Originalfarben), zugeschnitten
function sigFromImage(img, color, keepColor) {
  const k = Math.min(1, 1800 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const c = Imaging.canvas(Math.round((img.naturalWidth || img.width) * k), Math.round((img.naturalHeight || img.height) * k)), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), px = d.data, n = c.width * c.height;
  let transparent = 0; const lum = new Uint8Array(n);
  for (let i = 0; i < n; i++) { lum[i] = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) | 0; if (px[i * 4 + 3] < 200) transparent++; }
  const [cr, cg, cb] = [1, 3, 5].map(j => parseInt(color.slice(j, j + 2), 16));
  if (transparent > n * 0.05) {   // PNG mit Transparenz: so übernehmen (auf Wunsch einfärben)
    if (!keepColor) for (let i = 0; i < n; i++) { px[i * 4] = cr; px[i * 4 + 1] = cg; px[i * 4 + 2] = cb; }
  } else {
    const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[lum[i]]++;
    const pct = q => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * q) return v; } return 255; };
    const paper = pct(0.7), ink = Math.min(pct(0.01), paper - 40), lo = ink + (paper - ink) * 0.15, hi = paper - Math.max(10, (paper - ink) * 0.22);
    for (let i = 0; i < n; i++) {
      const a = lum[i] >= hi ? 0 : lum[i] <= lo ? 1 : (hi - lum[i]) / (hi - lo);
      px[i * 4 + 3] = a < 0.06 ? 0 : Math.round(a * 255);
      if (!keepColor) { px[i * 4] = cr; px[i * 4 + 1] = cg; px[i * 4 + 2] = cb; }
    }
  }
  x.putImageData(d, 0, 0);
  return c;
}
// Rand abschneiden (Pixel mit Deckkraft), auf höchstens 900 px Breite verkleinern
function trimSig(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const pad = 6, w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2, k = Math.min(1, 900 / w);
  const t = Imaging.canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  t.getContext('2d').drawImage(c, x0 - pad, y0 - pad, w, h, 0, 0, t.width, t.height);
  return t;
}
function previewUpload() {
  const t = trimSig(sigFromImage(upImg, sigColorSel(), $('#sgKeepColor').checked)), pv = $('#sgUpPrev');
  if (!t) { pv.width = pv.height = 10; pv.hidden = true; $('#sgDropHint').hidden = false; $('#sgErr').textContent = 'Auf dem Bild wurde keine Unterschrift gefunden – bitte ein Foto mit dunkler Schrift auf hellem Papier verwenden.'; return; }
  $('#sgErr').textContent = ''; pv.width = t.width; pv.height = t.height; pv.getContext('2d').drawImage(t, 0, 0); pv.hidden = false; $('#sgDropHint').hidden = true;
}
const loadSigFile = async f => {
  if (!f) return;
  if (!/^image\//.test(f.type)) { $('#sgErr').textContent = 'Bitte ein Bild (JPG oder PNG) wählen.'; return; }
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => { upImg = im; previewUpload(); URL.revokeObjectURL(url); };
  im.onerror = () => { $('#sgErr').textContent = 'Das Bild konnte nicht gelesen werden.'; URL.revokeObjectURL(url); };
  im.src = url;
};
$('#sgFile').onchange = e => { loadSigFile(e.target.files[0]); e.target.value = ''; };
// Am Desktop bequem: Bild ins Fenster ziehen oder mit Strg+V einfügen (z. B. Ausschnitt aus dem Snipping-Tool)
const sigImageFile = list => [...(list || [])].find(f => /^image\//.test(f.type));
const sgDlg = $('#signDlg');
sgDlg.addEventListener('dragover', e => { if ([...e.dataTransfer.items].some(i => i.kind === 'file')) { e.preventDefault(); e.stopPropagation(); document.body.classList.remove('dropping'); sgDlg.classList.add('drag'); } });
sgDlg.addEventListener('dragleave', e => { if (!sgDlg.contains(e.relatedTarget)) sgDlg.classList.remove('drag'); });
sgDlg.addEventListener('drop', e => {
  e.preventDefault(); e.stopPropagation(); sgDlg.classList.remove('drag'); document.body.classList.remove('dropping');
  const f = sigImageFile(e.dataTransfer.files);
  if (!f) { $('#sgErr').textContent = 'Bitte ein Bild (JPG oder PNG) hierher ziehen.'; return; }
  setSigMode('upload'); loadSigFile(f);
});
sgDlg.addEventListener('paste', e => {
  const f = sigImageFile(e.clipboardData?.files); if (!f) return;
  e.preventDefault(); setSigMode('upload'); loadSigFile(f);
});
$('#signUpload').onclick = () => { openSign(null, $('#signKind').value); setSigMode('upload'); $('#sgFile').click(); };
$('#sgCam').onchange = e => { loadSigFile(e.target.files[0]); e.target.value = ''; };
$('#sgKeepColor').onchange = () => { $('#sgColors').hidden = sigMode === 'upload' && $('#sgKeepColor').checked; if (upImg) previewUpload(); };
$('#signOk').onclick = async () => {
  let c = null;
  if (sigMode === 'draw') { if (!strokes.length) return void ($('#sgErr').textContent = 'Bitte zuerst ins Feld schreiben.'); c = $('#signPad'); }
  else if (sigMode === 'type') { c = await typedCanvas(); if (!c) return void ($('#sgErr').textContent = 'Bitte einen Namen eingeben.'); }
  else { if (!upImg) return void ($('#sgErr').textContent = 'Bitte zuerst ein Bild wählen.'); c = sigFromImage(upImg, sigColorSel(), $('#sgKeepColor').checked); }
  const t = trimSig(c); if (!t) return void ($('#sgErr').textContent = 'Nichts zu übernehmen.');
  const kind = sigKindSel(); state.sigs[kind] = t.toDataURL('image/png');
  state.signature = state.sigs.sign || null;
  // Vor Ort (js/pro.js): Unterschrift einer anderen Person am Gerät – nie speichern, die eigene gespeicherte bleibt unberührt
  if (!window.sigGuest) {
    const keep = $('#sgRemember').checked; LS.set('keepSign', keep);
    sigStore(kind, keep ? state.sigs[kind] : null);   // nur diese Art speichern bzw. entfernen – die anderen bleiben
    $('#keepSign').checked = keep;
  }
  $('#signDlg').close();
  if (signCb) signCb(kind); else armSign(kind);   // ohne Ziel: Unterschrift hängt am Mauszeiger, Klick setzt sie
};
// Kürzel unten rechts auf jede Seite (wie bei Verträgen üblich) – Seiten, die schon ein Kürzel haben, bleiben unverändert
function initialsAllPages() {
  const go = () => {
    const src = state.sigs.initials, im = new Image();
    im.onload = () => {
      const ar = im.height / im.width; let n = 0;
      for (const p of state.pages) {
        if (p.annots.some(a => a.type === 'sign' && a.kind === 'initials')) continue;
        pushUndo(p);
        const w = 0.09, h = w * ar * (p.w || 1) / (p.h || 1.414);
        p.annots.push({ id: ++uid, type: 'sign', kind: 'initials', img: src, ar, x: 1 - w - 0.05, y: 1 - h - 0.03, w, h }); n++;
      }
      state.dirty = true; refresh();
      status(n ? `Kürzel auf ${n} Seite(n) gesetzt – unten rechts. Einzeln verschieben oder mit Entf löschen.` : 'Alle Seiten haben schon ein Kürzel.');
    };
    im.src = src;
  };
  if (state.sigs.initials) go(); else openSign(k => { if (k === 'initials') go(); }, 'initials');
}

/* ---------- OCR ---------- */
let ocrRunning = false;
const OCR_RECYCLE = 40, ocrTimeout = () => self.__ocrTimeoutMs || 120000;   // Zeitlimit pro Seite (für Tests einstellbar)
// Mehrere Rechenkerne parallel: mehrseitige Scans werden deutlich schneller erkannt (je Kern ca. 150 MB Speicher)
const OCR_PARALLEL = self.__ocrParallel || (IS_MOBILE ? 1 : Math.max(1, Math.min(3, Math.floor((navigator.hardwareConcurrency || 2) / 2), navigator.deviceMemory && navigator.deviceMemory < 4 ? 1 : 3)));
const pool = Array.from({ length: OCR_PARALLEL }, () => ({ w: null, jobs: 0, busy: false }));
const waiting = [];
let ocrBusyJobs = 0;
// Rechenkern verwerfen (hängt, abgestürzt oder nach vielen Seiten vorsorglich) – der nächste Aufruf startet einen frischen
function resetWorker(reason, slot) {
  for (const sl of slot ? [slot] : pool) {
    const w = sl.w; sl.w = null; sl.jobs = 0;
    if (w) Promise.resolve(w).then(x => x.terminate()).catch(() => {});
  }
  if (reason) console.warn('Texterkennung neu gestartet:', reason);
}
// Einstellungen der App für jeden Rechenkern (Sauvola-Schwellwert, siehe Imaging.OCR_PARAMS)
const ocrSetup = async w => { await w.setParameters(Imaging.OCR_PARAMS); return w; };
function startWorker(sl) {
  if (!pool.some(x => x.w)) status('Starte Texterkennung …', 0);
  LS.set('ocrGenutzt', 1);   // ab jetzt hält der Offline-Vorrat die Sprachdaten vor (vorher lädt der erste Besuch keine Binärdaten, Leitplanke 8)
  sl.w = Tesseract.createWorker(ocrPrimary(), 1, {
    workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/core'), langPath: abs('vendor/tesseract/lang'),
    logger: m => { if (m.status === 'recognizing text' && state.ocrLabel && ocrBusyJobs === 1) status(`Texterkennung ${state.ocrLabel}: ${Math.round(m.progress * 100)} %`, m.progress); },
  }).then(ocrSetup);
  sl.w.catch(() => { sl.w = null; });   // Start fehlgeschlagen → beim nächsten Mal neu versuchen
}
// Freien Rechenkern holen (oder warten, bis einer frei wird)
async function acquire() {
  let sl = pool.find(x => !x.busy && x.w) || pool.find(x => !x.busy);
  if (!sl) { await new Promise(res => waiting.push(res)); return acquire(); }
  sl.busy = true;
  if (sl.w && sl.jobs >= OCR_RECYCLE) resetWorker('Vorsorge nach ' + OCR_RECYCLE + ' Seiten', sl);
  if (!sl.w) startWorker(sl);
  return sl;
}
function release(sl) { sl.busy = false; const next = waiting.shift(); if (next) next(); }
// Erkennung mit Zeitlimit: hängt der Rechenkern, wird er verworfen und der Aufruf schlägt sauber fehl (statt ewig zu warten)
async function recognize(img) {
  const sl = await acquire();
  ocrBusyJobs++; sl.jobs++;
  let timer;
  try {
    const w = await sl.w;
    const job = w.recognize(Imaging.ocrCopy(img), {}, { text: true, blocks: true });   // ohne Tabellenlinien (sonst liest Tesseract „|“/„[“ und lässt Zellen aus), körnige Fotos geglättet
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('Zeitüberschreitung der Texterkennung')), ocrTimeout()); });
    var { data } = await Promise.race([job, timeout]);
  } catch (e) { resetWorker(e.message, sl); throw e; }
  finally { clearTimeout(timer); ocrBusyJobs--; release(sl); }
  return ocrResult(data, img);
}
// Ergebnis der Texterkennung in das PDFMy-Format (Text, Wörter mit Position) umwandeln
function ocrResult(data, img) {
  let words = data.words;
  if (!words || !words.length) words = (data.blocks || []).flatMap(b => b.paragraphs.flatMap(pa => pa.lines.flatMap(l => l.words)));
  // c = Sicherheit der Texterkennung je Wort (0–100) – für „Erkannten Text prüfen“ (K24)
  const box = x => ({ t: x.text.trim(), x: x.bbox.x0 / img.width, y: x.bbox.y0 / img.height, w: (x.bbox.x1 - x.bbox.x0) / img.width, h: (x.bbox.y1 - x.bbox.y0) / img.height, c: Math.round(x.confidence) });
  return {
    text: data.text || '', conf: data.confidence || 0,
    words: words.filter(x => x.confidence > 25 && x.text.trim()).map(box),
    // auch unsichere Wörter (für Schwärzen-Vorschläge: lieber eine Stelle zu viel finden als eine IBAN übersehen)
    allWords: words.filter(x => x.text.trim()).map(box),
  };
}
async function ocrPage(p) {
  p.busy = true; renderThumbs();
  if (!ocrRunning) state.ocrLabel = `Seite ${state.pages.indexOf(p) + 1}`;
  try {
    let img = p.kind === 'image' ? p.processed : await renderPdf(p, 220);
    let res = await recognize(img);
    // Auf dem Kopf oder quer eingescannt? Bei schlechter Erkennung die drei anderen Lagen probieren
    if (p.kind === 'image' && S.autoOrient && res.conf < 60 && !p.orientChecked) {
      p.orientChecked = true;
      const small = Imaging.scaled(img, 1400), lbl = state.ocrLabel;
      state.ocrLabel = '';
      let best = { dir: 0, conf: res.conf };
      // Zeilen senkrecht (Imaging.skewInfo) → die Seite liegt quer: zuerst ±90° prüfen
      const sideways = (() => { try { return Imaging.skewInfo(small).vertical; } catch { return false; } })();
      const seen = { 0: { conf: res.conf, words: ocrWords(res.text) } };   // je Lage: Sicherheit und Zahl echter Wörter (Modell der Dokumentsprache)
      for (const dir of sideways ? [90, -90, 180] : [180, 90, -90]) {
        status(`Prüfe Ausrichtung ${lbl} (${dir}°) …`);
        const r = await recognize(turn(small, dir));
        seen[dir] = { conf: r.conf, words: ocrWords(r.text), text: r.text };
        if (r.conf > best.conf) best = { dir, conf: r.conf };
      }
      // Nur drehen, wenn in der neuen Lage wirklich Text steht (Meldung 14.12.2026: auf einer leeren Seite las die Erkennung
      // eine einzelne „9“ mit hoher Sicherheit). Schriftneutral gezählt, damit auch arabische, chinesische … Seiten gedreht werden.
      const legible = r => ocrLetters(r.text) >= OCR_MIN_LETTERS;
      let turnTo = best.dir && legible(seen[best.dir]) && best.conf > res.conf + 15 && best.conf >= 60 ? best.dir : 0;   // klar lesbar
      // Quer, aber kaum lesbar (blasse Urkunde mit Zierrand, fremde Schrift – Meldungen 2026-0005/0007): Die Sicherheit der Erkennung
      // taugt hier nicht (Rauschen in der falschen Lage bekommt 40–50 %). Verlässlich ist die Zahl echter Wörter (≥ 4 Buchstaben mit
      // Vokal): quer liegend fast 0, in den Querlagen ±90° dutzende. Welche der beiden richtig ist, entscheidet die höhere Sicherheit.
      const sidePick = s => {
        const a = s[90], b = s[-90], w0 = s[0]?.words ?? 0; if (!a || !b) return 0;
        const sc = x => x.conf + x.words, [hi, lo, dir] = sc(a) >= sc(b) ? [a, b, 90] : [b, a, -90];   // Sicherheit + Wortzahl: beides spricht für die richtige Lage
        return Math.max(a.words, b.words) >= Math.max(8, 3 * (w0 + 1)) && hi.words >= 8 && sc(hi) >= sc(lo) + 5 ? dir : 0;
      };
      if (sideways && !turnTo) turnTo = sidePick(seen);
      if (sideways && !turnTo) {
        for (const c of scriptProbes(ocrPrimary())) {
          const langs = c === 'rus' ? ['rus', 'ukr'] : [c], s = {};
          try {
            for (const dir of [0, 90, -90]) {
              status(dir ? `Prüfe Ausrichtung ${lbl} (${dir}°, ${I18N.ocrName(c)}) …` : `${lbl || 'Seite'}: prüfe ${I18N.ocrName(c)} …`);
              const r = await recognizeLangs(dir ? turn(small, dir) : small, langs);
              s[dir] = { conf: r.conf, words: ocrWords(r.text) };
              if (dir && legible(r) && r.conf >= 60 && r.conf > res.conf + 15) { turnTo = dir; break; }   // klar lesbar
              // Aufrecht gut lesbar in dieser Schrift (z. B. russische Tabellenseite – die Tabellenlinien täuschen „quer“ vor):
              // nicht weiter drehen und keine weiteren Schriften probieren (Meldung 2026-0008: über 80 s Prüfung)
              if (!dir && r.conf >= 55 && s[0].words >= 8) break;
            }
          } catch (e) { console.warn('orient', c, e); }
          if (!turnTo && s[0] && s[0].conf >= 55 && s[0].words >= 8 && !s[90]) break;
          if (!turnTo) turnTo = sidePick(s);
          if (turnTo) break;
        }
      }
      best = { dir: turnTo, conf: 100 };
      state.ocrLabel = lbl;
      if (best.dir) {   // nur bei wirklich lesbarem Ergebnis bzw. eindeutiger Wortzahl – Zeichensalat nicht drehen
        await rotatePage(p, best.dir); img = p.processed; res = await recognize(img);
        p.label += ` (${best.dir === 180 ? 'auf dem Kopf' : 'quer'} → gedreht)`;
      }
    }
    // Andere Sprache oder Schrift? Mit der passenden Sprache noch einmal erkennen
    const prim = ocrPrimary();
    let lang = Letter.detectLang(res.text, prim);
    // Kyrillisch oder Griechisch: Die erste Erkennung (lateinische Schrift) liefert dann nur Zeichensalat mit geringer Sicherheit
    // Bildseite (Titelbild, Plakat – Imaging.isPictorial): unsicher, weil kaum Text da ist, nicht wegen fremder Schrift → nichts probieren (Meldung 2026-0014)
    const pictorial = p.autoMode === 'original';
    if (!pictorial && res.conf < 62 && (!(Letter.detectLang(res.text, 'xxx') === prim) || res.conf < 45)) {   // sehr unsicher: auch wenn der Zeichensalat „deutsch“ aussieht
      const small = Imaging.scaled(img, 1400), lbl = state.ocrLabel; let best = null;
      state.ocrLabel = '';
      for (const c of scriptProbes(prim)) {
        try {
          status(`${lbl || 'Seite'}: prüfe ${I18N.ocrName(c)} …`);
          const r = await recognizeLangs(small, c === 'rus' ? ['rus', 'ukr'] : [c]);   // zusammen, damit і/є/ї (Ukrainisch) und ы/э (Russisch) erhalten bleiben
          if (Letter.scriptWins(res, r) && (!best || r.conf > best.conf)) best = { c, conf: r.conf, text: r.text };   // nur wirklich lesbar (Meldung 2026-0014)
          if (best && (c === ocrHint || (c === 'rus' && NONLATIN_OCR.has(ocrHint) && ocrHint !== 'ell'))) break;
        } catch (e) { console.warn('Schrift', c, e); }
      }
      state.ocrLabel = lbl;
      // Immer noch unsicher (auch Kyrillisch/Griechisch passt kaum): Arabisch und Chinesisch probieren, die sicherste Schrift gewinnt
      if ((!best || best.conf < 70) && res.conf < 45 && res.text.replace(/\s/g, '').length > 15) {
        for (const c of ocrHint && EXTRA_SCRIPTS.includes(ocrHint) ? [ocrHint, ...EXTRA_SCRIPTS.filter(x => x !== ocrHint)] : EXTRA_SCRIPTS) {
          try {
            status(`${lbl || 'Seite'}: prüfe ${I18N.ocrName(c)} …`);
            const r = await recognizeLangs(small, [c]);
            if (r.conf > res.conf + 15 && r.conf > 60 && (!best || r.conf > best.conf)) best = { c, conf: r.conf, text: r.text };
            if (best?.c === c && best.conf >= 80) break;
          } catch (e) { console.warn('Schrift', c, e); }
        }
      }
      if (best) lang = Letter.scriptOf(best.text) === 'cyrl' ? (Letter.cyrLang(best.text) || best.c) : best.c;
      else if (lang && res.conf < 45) lang = null;   // Zeichensalat: lieber keine Sprache raten
    }
    if (lang) {
      try {
        status(`${state.ocrLabel || 'Seite'}: ${I18N.ocrName(lang)} erkannt – Texterkennung in dieser Sprache …`);
        const r2 = await recognizeLangs(img, LATIN_OCR.has(lang) === LATIN_OCR.has(prim) ? [prim, lang] : [lang, LATIN_OCR.has(lang) ? 'rus' : 'deu']);
        if (r2.conf >= res.conf - 3 || !LATIN_OCR.has(lang)) { res = r2; p.lang = lang; if (!LATIN_OCR.has(lang) && r2.conf >= 60) ocrHint = lang; }   // nur sicher erkannte Schrift als Vorgabe für die nächsten Seiten
      } catch (e) { console.warn('Sprache', lang, e); }
    } else if (prim !== 'deu') p.lang = prim;
    // Chinesisch/Japanisch: Tesseract liefert jedes Zeichen als Wort – im Text ohne Leerzeichen dazwischen
    if (/^(chi|jpn)/.test(p.lang || ocrPrimary())) res = { ...res, text: res.text.replace(new RegExp(`(${CJK_RE.source}) (?=${CJK_RE.source})`, 'g'), '$1') };
    p.ocr = res;
  } finally { p.busy = false; }
}
// Sprache der Texterkennung: Einstellung „Dokumentsprache“ (automatisch = Deutsch, weitere Sprachen werden erkannt)
const NONLATIN_OCR = new Set(['rus', 'ukr', 'bel', 'bul', 'srp', 'mkd', 'ell', 'ara', 'fas', 'heb', 'chi_sim', 'chi_tra', 'jpn', 'kor']);
// Chinesisch und Japanisch: Wörter ohne Leerzeichen dazwischen (Koreanisch trennt Wörter mit Leerzeichen)
const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const LATIN_OCR = { has: l => !NONLATIN_OCR.has(l) };
const EXTRA_SCRIPTS = ['ara', 'chi_sim'];   // automatisch geprüft; weitere (Persisch, Hebräisch, Japanisch, Koreanisch …) über die Einstellung „Dokumentsprache“
const ocrPrimary = () => S.ocrLang && S.ocrLang !== 'auto' && I18N.byOcr(S.ocrLang) ? S.ocrLang : 'deu';
/* Rechtschreibprüfung beim Text-Ändern in der Sprache des Dokuments – nicht der Oberfläche: erkannte Sprache der Seite,
   sonst am Text selbst und am Seitentext erkannt (lateinisch über häufige Wörter, kyrillisch über typische Buchstaben), sonst Erkennungssprache */
function spellLang(p, text) {
  try {
    const own = ocrPrimary(), s = [text, p?.ocr?.text].filter(Boolean).join('\n');
    const o = p?.lang || (Letter.scriptOf(s) === 'cyrl' ? Letter.cyrLang(s) : Letter.scriptOf(s) === 'grek' ? 'ell' : Letter.detectLang(s, own)) || own;
    return I18N.byOcr(o)?.bcp || '';
  } catch (e) { return ''; }
}
// Zuletzt gefundene nichtlateinische Sprache – die nächsten Seiten probieren sie zuerst (sonst die Sprache der Oberfläche)
let ocrHint = NONLATIN_OCR.has(I18N.info.ocr) ? I18N.info.ocr : null;
// Zahl „echter“ Wörter im erkannten Text: mindestens 4 Buchstaben einer Schrift mit mindestens einem Vokal (Rauschen erzeugt so etwas kaum)
const ocrWords = t => Letter.realWords(t);   // js/letter.js
// Buchstaben jeder Schrift (Ziffern, Striche, Rauschen zählen nicht) – Mindestmenge, ab der eine Drehung als belegt gilt
const ocrLetters = t => (String(t || '').match(/\p{L}/gu) || []).length;
const OCR_MIN_LETTERS = 20;
const scriptProbes = prim => NONLATIN_OCR.has(prim) ? ['deu'] : [...new Set([ocrHint === 'ell' ? 'ell' : ocrHint ? 'rus' : null, 'rus', 'ell'].filter(Boolean))];
// Weitere Sprachen: eigener Rechenkern, Sprachdatei wird erst bei Bedarf geladen (je 1–4 MB)
let langWorker = null, langCombo = '', langQueue = Promise.resolve();
const recognizeLang = (img, lang) => recognizeLangs(img, [ocrPrimary(), lang]);
function recognizeLangs(img, langs) {
  const run = langQueue.then(async () => {
    const combo = langs.join('+');
    if (langCombo !== combo) {
      if (langWorker) (await langWorker.catch(() => null))?.terminate().catch(() => {});
      langCombo = combo;
      langWorker = Tesseract.createWorker(langs, 1, { workerPath: abs('vendor/tesseract/worker.min.js'), corePath: abs('vendor/tesseract/core'), langPath: abs('vendor/tesseract/lang') }).then(ocrSetup);
      langWorker.catch(() => { langWorker = null; langCombo = ''; });
    }
    const w = await langWorker; let timer;
    try {
      const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('Zeitüberschreitung der Texterkennung')), ocrTimeout() * 1.5); });
      const { data } = await Promise.race([w.recognize(Imaging.ocrCopy(img), {}, { text: true, blocks: true }), timeout]);
      return ocrResult(data, img);
    } catch (e) { (await langWorker.catch(() => null))?.terminate().catch(() => {}); langWorker = null; langCombo = ''; throw e; }
    finally { clearTimeout(timer); }
  });
  langQueue = run.catch(() => {});
  return run;
}
// Sprache eines Dokuments (häufigste erkannte Seitensprache) als BCP-47 für PDF und Vorlesen
function docLang(pages) {
  const n = {}; for (const p of pages || []) { const l = p.lang || (p.ocr ? ocrPrimary() : null); if (l) n[l] = (n[l] || 0) + 1; }
  const top = Object.entries(n).sort((x, y) => y[1] - x[1])[0];
  return (top && I18N.byOcr(top[0])?.bcp) || 'de-DE';
}
let ocrPromise = null;
function runOcrAll() {
  // Läuft schon ein Durchgang, danach erneut prüfen – sonst gingen neue Aufträge verloren, wenn der alte gerade endet
  if (ocrPromise) return ocrPromise.then(() => runOcrAll());
  // Achtung: Hat die Erkennung nichts zu tun, endet sie sofort. Darum den Merker erst NACH dem Anlegen setzen
  // und nur zurücksetzen, wenn er noch auf diesen Lauf zeigt – sonst bliebe ein erledigter Lauf "hängen".
  const run = (async () => {
    await null;
    ocrRunning = true;
    if (!state.meta.sender && !state.einv) $('#anaHint').textContent = '· werden gerade aus dem Brief gelesen …';
    try {
      const next = () => state.pages.find(x => !x.ocr && !x.native && !x.failed && !x.blank && !x.busy && !x.photo && (x.kind === 'image' || x.forceOcr || !NO_OCR_INTENTS.has(state.intent)));
      const one = async p => {
        const todo = state.pages.filter(x => !x.ocr && !x.native && !x.failed && !x.blank).length, done = state.pages.filter(x => x.ocr).length;
        state.ocrLabel = `Seite ${state.pages.indexOf(p) + 1} (${done + 1} von ${done + todo})`;
        if (ocrBusyJobs) status(`Texterkennung: ${done} von ${done + todo} Seiten fertig …`, done / (done + todo));
        try { await ocrPage(p); }
        catch (e) {
          console.error(e);
          // Einmal mit frischem Rechenkern wiederholen, erst dann als fehlgeschlagen markieren
          if (!p.ocrRetried) { p.ocrRetried = true; status('Texterkennung wird neu gestartet …'); return; }
          p.failed = true; status(`Texterkennung fehlgeschlagen: ${e.message} – mit „Text erkennen (OCR)“ erneut versuchen.`);
        }
        refresh(); analyze();
      };
      // bis zu OCR_PARALLEL Seiten gleichzeitig; die Ausrichtungsprüfung einer Seite nutzt freie Kerne mit
      const active = new Set();
      for (;;) {
        let p;
        while (active.size < OCR_PARALLEL && (p = next())) { p.busy = true; const t = one(p).finally(() => active.delete(t)); active.add(t); }
        if (!active.size) break;
        await Promise.race(active);
      }
      if (state.pages.some(x => x.ocr)) status('Texterkennung abgeschlossen.');
    } finally { ocrRunning = false; state.ocrLabel = ''; if (/werden gerade/.test($('#anaHint').textContent)) $('#anaHint').textContent = state.meta.sender ? '· automatisch erkannt, bitte prüfen' : '· keine Briefdaten erkannt (z. B. kein Brief)'; window.renderTodo?.(); }   // Aktionszeile/Autopilot nach der Erkennung auswerten
  })();
  ocrPromise = run;
  run.finally(() => { if (ocrPromise === run) ocrPromise = null; });
  return run;
}
/* Schwärzen/Abdecken: verdeckte Wörter gibt es danach nirgends mehr – nicht in der Textansicht („Text kopieren“), Suche,
   Exporten (Word, Excel, Text, Markdown/HTML, PowerPoint) und Dokumenteigenschaften. Nicht nur in der gespeicherten PDF. */
const coversOf = p => p?.annots?.filter(a => a.type === 'rd' || a.type === 'wo') || [];
const unredacted = (p, ws) => { const c = coversOf(p); return c.length && ws ? ws.filter(w => !c.some(a => overlaps(a, w))) : ws; };
const pageText = p => {
  if (!coversOf(p).length) return p?.native || p?.ocr?.text || '';
  const ws = p.ocr?.words || hlWordsRaw(p);   // Textebene wird bei Bedarf nachgeladen – bis dahin lieber nichts als Verdecktes zeigen
  return ws ? textLines(unredacted(p, ws)).map(l => l.map(w => w.t).join(' ')).join('\n') : '';
};
// Kennwörter eines Textes: ab 2 Zeichen, ohne häufige Füllwörter – kurze Namen wie „Kim“ zählen (S42, app-v402)
const redTok = (STOP => v => String(v).normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t => t.length >= 2 && !STOP.has(t)))(new Set('der die das den dem des ein eine und oder mit von vom zum zur für auf aus bei bis ist im in an am als wie so zu es er sie wir ihr ich du the and or of to in on at by for an a is it as be we he'.split(' ')));
// Wörter unter Schwärzungen (für Dokumenteigenschaften und Dateiname): Briefdaten, die dort stehen, werden nicht mitgespeichert
function redactedTokens(pages) {
  const set = new Set();
  for (const p of pages) {
    const c = coversOf(p).filter(a => a.type === 'rd'); if (!c.length) continue;
    for (const w of p.ocr?.allWords || p.ocr?.words || p.nwords || []) if (c.some(a => overlaps(a, w)))
      for (const t of redTok(w.t)) set.add(t);
  }
  return set;
}
const leaks = (v, set) => !!v && set.size > 0 && redTok(v).some(t => set.has(t));
/* Fälschungsschutz (Betrügern die Arbeit nicht erleichtern): 'urkunde' (Urkunde, Zeugnis, Ausweis, Steuer-/Rentenbescheid, Urteil …: Inhalt nicht änderbar) |
   'konto' / 'nachweis' (Kontoauszug, Einkommen, Bescheid, Auskunft, Rechnung: Änderungen sichtbar markiert + Vermerk) | ''
   Bei PDFs zählt das ganze Dokument (Folgeseiten eines Kontoauszugs nennen das Wort oft nicht mehr). */
// Ergebnis je Seite merken (neu nur, wenn sich ihr Text ändert) – sonst prüft jede Seite alle anderen erneut: bei 1000 Seiten eine Million Prüfungen
const protMemo = new WeakMap();
function protOf(q) { const t = pageText(q), c = protMemo.get(q); if (c && c.t === t) return c.k; const k = Letter.protectedKind(t); protMemo.set(q, { t, k }); return k; }
function pageProt(p) {
  if (!p || typeof Letter === 'undefined' || !Letter.protectedKind) return '';
  const own = protOf(p);
  if (own === 'urkunde' || p.kind !== 'pdf') return own;
  const doc = state.pages.filter(q => q.kind === 'pdf' && q.docIdx === p.docIdx && q !== p).map(protOf);
  return doc.includes('urkunde') && !own ? 'urkunde' : own || (doc.includes('konto') ? 'konto' : doc.includes('nachweis') ? 'nachweis' : '');
}
const PROT_MSG = {
  urkunde: 'Urkunden, Zeugnisse, Ausweise, amtliche Bescheide (z. B. Steuerbescheid) und Gerichtsentscheidungen können in PDFMy nicht inhaltlich geändert werden (Schutz vor Fälschung). Möglich sind Schwärzen, Markieren, Notizen und Unterschrift.',
  konto: 'Kontoauszug: Änderungen werden sichtbar rot markiert, und die Seite erhält den Vermerk „nachträglich geändert“ (Schutz vor Fälschung).',
  nachweis: 'Nachweis/Beleg (z. B. Gehaltsabrechnung, Bescheid, Rechnung): Änderungen werden sichtbar rot markiert, und die Seite erhält den Vermerk „nachträglich geändert“ (Schutz vor Fälschung).',
};
/* Digital signierte PDFs (F3 in docs/Faelschungsschutz.md): vor der ersten inhaltlichen Änderung („Text ändern“, „Abdecken“, „Text“)
   einmal je Dokument deutlich warnen, dass die Signatur ungültig wird. true = Warnung offen, Aktion erst nach „trotzdem ändern“ (go). */
function sigWarn(p, go) {
  const d = p?.kind === 'pdf' ? state.docs[p.docIdx] : null;
  if (!d || !(d.sigs ? d.sigs.some(r => !r.usageRights) : d.signed) || d.sigWarned) return false;   // Nutzungsrechte-Signaturen: keine Warnung
  const dlg = $('#sigWarnDlg'), r = d.sigs?.[d.sigs.length - 1], who = r && [r.signer?.cn || r.name, r.signer?.o].filter(Boolean).join(', ');
  $('#sigWarnWho').textContent = `Diese Seite stammt aus einem digital signierten PDF${who ? ` (signiert von ${who})` : ''}.`;
  dlg.returnValue = '';
  dlg.onclose = () => {
    if (dlg.returnValue === 'go') { d.sigWarned = true; window.renderSigBar?.(); go?.(); }
    else status('Nicht geändert – die digitale Signatur bleibt gültig.');
  };
  dlg.showModal(); $('#sigWarnNo').focus();
  return true;
}
// Vermerk unten auf geschützten Seiten mit Änderungen – im PDF, im Bild und beim Drucken
const protChanged = p => p.annots.some(a => a.type === 'wo' || a.type === 'text');
const protNote = k => `Seite nachträglich geändert (PDFMy, ${new Date().toLocaleDateString('de-DE')}) – ${k === 'konto' ? 'kein Originalbeleg der Bank' : 'kein Originaldokument des Ausstellers'}`;
const PROT_RED = '#C00000';
function protMarkCanvas(x, p, W, H, ptScale) {
  const k = pageProt(p); if (!k || !protChanged(p)) return;
  x.save(); x.strokeStyle = PROT_RED; x.lineWidth = Math.max(1.5, W * 0.0015); x.setLineDash([x.lineWidth * 3, x.lineWidth * 2]);
  for (const a of p.annots) if (a.type === 'wo') x.strokeRect(a.x * W - 2, a.y * H - 2, a.w * W + 4, a.h * H + 4);
  x.setLineDash([]); x.fillStyle = PROT_RED; x.font = `bold ${8 * ptScale}px "DejaVu Sans"`; x.textBaseline = 'alphabetic';
  x.fillText(protNote(k), 28 * ptScale, H - 7 * ptScale);
  x.restore();
}

/* ---------- Briefdaten ---------- */
const metaFor = pages => Letter.analyzeLetter(pageText(pages[0]), pages.map(pageText).join('\n'), S.ownName);
function analyze() {
  if (state.pages.some(p => pageText(p).trim())) {
    const r = metaFor(state.pages.filter(p => !p.blank));
    let hint = '· automatisch erkannt, bitte prüfen';
    if (state.einv) {
      const d = state.einv.data;
      Object.assign(r, Object.fromEntries(Object.entries({ date: d.date, type: d.type, sender: d.sender, deadline: d.deadline, amount: d.amount, iban: d.iban,
        invoiceNo: d.invoiceNo, customerNo: d.reference !== d.invoiceNo ? d.reference : '', subject: `${d.type} ${d.invoiceNo}`.trim() }).filter(([, v]) => v)));
      hint = `· E-Rechnung: ${d.format} – Daten verbindlich aus dem XML`;
      window.einvChkShow?.();
    } else {
      window.einvChkShow?.(true);
      const pay = state.pages.find(p => p.payQr)?.payQr;
      if (pay) {
        r.iban = pay.iban; if (pay.amount) r.amount = pay.amount; if (!r.sender && pay.name) r.sender = pay.name;
        if (!r.type || r.type === 'Brief') r.type = 'Rechnung';
        hint = `· Zahldaten exakt aus dem ${pay.kind}`;
      }
      const learned = ruleFor(r.sender);       // js/pro.js: früher korrigierter Typ für diesen Absender
      if (learned && learned !== r.type) { r.type = learned; hint = '· erkannt, Typ wie zuletzt bei diesem Absender'; }
    }
    for (const k of META_KEYS) if (!state.touched[k]) state.meta[k] = r[k] || '';
    state.meta.appealRule = r.appealRule || '';   // Rechtsbehelfsbelehrung erkannt → Einspruchsfrist aus dem Bescheiddatum
    fristDefault();
    window.routeForLetter?.();
    window.suggestAkte?.();   // Akte vorschlagen (gleiches Aktenzeichen bzw. letzter Absender)
    window.suggestFields?.();   // eigene Felder (Mandant, Projekt …) ebenso
    $('#anaHint').textContent = hint;
    if ($('#expDlg').open && !$('#x-name').dataset.touched) $('#x-name').value = baseName();
  }
  renderSide();
}
/* Frist in die Fristenliste aufnehmen? (Meldung 2026-0011) Vorgabe ja – nein, wenn der Nutzer das für diese Dokumentart abgewählt hat
   (LS fristOffTypes) oder der Betrag abgebucht wird bzw. schon bezahlt ist (E-Rechnung: Zahlungsart 49/59, nichts mehr zu zahlen; sonst Text). */
const fristOffTypes = () => { const v = LS.get('fristOffTypes', []); return Array.isArray(v) ? v : []; };
function fristDefault() {
  if (state.touched.frist) return;
  const d = state.einv?.data, why = d?.debit ? 'Lastschrift' : d?.paid ? 'bezahlt' : Letter.noDeadlineReason(state.pages.map(pageText).join('\n'));
  state.fristWhy = why; state.fristOff = !!(why || (state.meta.type && fristOffTypes().includes(state.meta.type)));
}
$('#m-track').addEventListener('change', e => {
  state.fristOff = !e.target.checked; state.touched.frist = true; state.dirty = true;
  const t = state.meta.type; if (!t || state.fristWhy) { renderSide(); return; }   // erkannte Lastschrift o. Ä.: nur dieses Dokument
  const s = new Set(fristOffTypes()); const had = s.has(t);
  if (state.fristOff) s.add(t); else s.delete(t);
  LS.set('fristOffTypes', [...s]);
  if (state.fristOff && !had) toast(I18N.t(`Gemerkt: „${t}“ kommt künftig nicht mehr in die Fristenliste. Zum Ändern das Häkchen wieder setzen.`), 7000);
  renderSide();
});
function scrubMeta(meta, red = redactedTokens(state.pages)) {
  if (!red.size) return meta;
  const m = { ...meta };
  for (const k of ['sender', 'subject', 'invoiceNo', 'customerNo', 'reference', 'iban', 'amount', 'date', 'deadline']) if (leaks(m[k], red)) m[k] = '';
  return m;
}
function filename() {
  if (state.touched.fname) { const v = $('#fname').value.trim() || 'Scan'; return /\.pdf$/i.test(v) ? v : v + '.pdf'; }
  const own = ownName(); if (own) return own;
  return Letter.buildFilename(scrubMeta(state.meta));
}
/* Originalname einer geöffneten Datei behalten („Angebot.pdf“ bleibt „Angebot.pdf“) – nur nichtssagende Namen von Scannern,
   Kameras und Programmen („Scan0001“, „IMG_1234“, „Dokument (2)“, „20261023_101500“) ersetzt PDFMy durch einen Namen aus den Briefdaten. */
const GENERIC_NAME = /^([\d\s_\-.()]*|(scan|scans|scanned|img|image|bild|foto|photo|dok|doc|dokument|document|unbenannt|untitled|neu|new|file|datei|ocr|druck|print|kopie|copy|pdf|attachment|anhang|merged|zusammengefügt)[\s_\-.()]*[\d\s_\-.()]*|(dsc|img|pxl|scn|brn|epson|canon|hp|xerox|ricoh|kyocera)[\s_\-]?[\w\-]*\d[\w\-]*|scan_\d{4}-\d{2}-\d{2}.*)$/i;
function ownName() {
  const p = state.pages.find(q => q.kind === 'pdf') || state.pages[0], d = p && state.docs[p.docIdx];
  const raw = p?.archiveName || (p?.kind === 'pdf' ? d?.name : p?.srcName);
  const stem = String(raw || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
  if (stem && leaks(stem, redactedTokens(state.pages))) return '';   // Originalname enthält einen geschwärzten Begriff (S43, app-v402)
  return stem && !GENERIC_NAME.test(stem) ? stem + '.pdf' : '';
}
function targetPath(meta) {
  return [S.byYear && (meta.date || '').slice(0, 4), S.byType && Letter.folderName(meta.type || 'Sonstiges')].filter(Boolean).join('\\');
}
/* Briefdaten nur bei Post zeigen (Usability-Gutachten): Scans, oder erkannte Frist, Betrag, IBAN, Absender mit Datum/Typ, oder schon
   eingetragene Akte/Schlagwörter – sonst eingeklappt mit „Briefdaten eingeben …“. Der Dateiname bleibt immer sichtbar. */
function letterLike() {
  const m = state.meta || {};
  return state.metaShown || S.autopilot || state.pages.some(p => p.kind === 'image') || !!(m.deadline || m.amount || m.iban || m.wv || (m.sender && (m.date || m.type)))
    || !!($('#akte')?.value || $('#tags')?.value);
}
function renderSide() {
  window.renderTodo?.();
  { const show = letterLike(); $('#metaFields').hidden = !show; $('#metaShowRow').hidden = show;
    if (state.letterLikeWas !== show) { state.letterLikeWas = show; $('#secKey').open = show; } }   // Schlüsseldaten (Betrag, IBAN …) nur bei Post aufgeklappt – nur beim Wechsel, Nutzerwahl bleibt
  for (const k of META_KEYS) { const el = $('#m-' + k); if (el && document.activeElement !== el) el.value = state.meta[k] || ''; }
  if (document.activeElement !== $('#fname')) $('#fname').value = filename();
  $('#ptext').value = pageText(cur());
  const sub = targetPath(state.meta);
  $('#outHint').textContent = state.outDir ? `Ablage: ${state.outDir.name}${sub ? '\\' + sub : ''} (ohne Dialog)` : 'Ablage: Speichern-Dialog (Ablageordner wählen für automatische Ablage)';
  $('#btnIcs').disabled = !state.meta.deadline;
  $('#fristTrackRow').hidden = !state.meta.deadline; $('#m-track').checked = !state.fristOff;
  $('#fristWhy').textContent = state.fristOff && state.fristWhy ? I18N.t(state.fristWhy === 'Lastschrift' ? '(wird abgebucht)' : '(schon bezahlt)') : '';
  renderGiro();
  renderResults();
}
// GiroCode: Rechnung mit der Banking-App scannen statt IBAN abtippen
let giroLast = '';
function renderGiro() {
  const pl = state.pages.length ? Letter.epcPayload(state.meta) : null;
  $('#giro').hidden = !pl || /gutschrift/i.test(state.meta.type);
  if (!pl || pl === giroLast) return;
  if (typeof qrcode !== 'function') { loadQrcode().then(() => { if (typeof qrcode === 'function') renderGiro(); }, () => { $('#giro').hidden = true; }); return; }   // erst laden, dann zeichnen
  giroLast = pl;
  try {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const q = qrcode(0, 'M'); q.addData(pl, 'Byte'); q.make();
    $('#giroQr').innerHTML = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  } catch (e) { console.warn('GiroCode:', e); $('#giro').hidden = true; }
}
for (const k of META_KEYS) {
  $('#m-' + k).addEventListener('input', e => {
    state.meta[k] = e.target.value; state.touched[k] = true;
    if (document.activeElement !== $('#fname')) $('#fname').value = filename();
    $('#btnIcs').disabled = !state.meta.deadline;
    renderGiro(); window.renderTodo?.();
  });
}
// Dokumenttyp: Die Vorschlagsliste zeigt sonst nur, was zum Eingetragenen passt („Rechnung“ → nur Rechnung) – beim Antippen alle Typen zeigen
{ const t = $('#m-type');
  t.addEventListener('focus', () => { if (!t.value) return; t.placeholder = t.value; t.value = ''; });
  t.addEventListener('blur', () => { if (!t.value) t.value = state.meta.type || ''; t.placeholder = ''; });
}
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
  const v = $('#m-' + b.dataset.copy).value; if (!v) return;
  try { await navigator.clipboard.writeText(v); status(`Kopiert: ${v}`); } catch { status('Kopieren nicht möglich.'); }
});
$('#fname').addEventListener('input', () => { state.touched.fname = true; });
$('#copyText').onclick = async () => { try { await navigator.clipboard.writeText($('#ptext').value); status('Text kopiert.'); } catch { $('#ptext').select(); document.execCommand('copy'); } };
const MIMES = { pdf: 'application/pdf', xml: 'text/xml', txt: 'text/plain', csv: 'text/csv', json: 'application/json', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip', eml: 'message/rfc822', msg: 'application/vnd.ms-outlook' };
const mimeOf = name => MIMES[(/\.([a-z0-9]+)$/i.exec(name || '') || [])[1]?.toLowerCase()] || 'application/octet-stream';
// PDF/A-Datei? (Kennung pdfaid:part in den XMP-Metadaten)
const isPdfA = b => { if (!b || b[0] !== 0x25 || b[1] !== 0x50) return false; const s = new TextDecoder('latin1').decode(b.subarray(0, Math.min(b.length, 4 << 20))); return /pdfaid:part\s*(>|=)\s*["']?[1-4]/.test(s); };
function download(data, name, type) {
  if (NATIVE) { NATIVE.save(data, name, type).catch(e => status(e.message)); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('#btnIcs').onclick = () => {
  const ics = Letter.buildIcs(state.meta, filename()); if (!ics) return;
  download(ics, filename().replace(/\.pdf$/i, '') + '_Frist.ics', 'text/calendar');
  status('Kalendereintrag erstellt – Datei öffnen, um ihn in Outlook zu übernehmen.');
};

/* ---------- Suche ---------- */
$('#q').addEventListener('input', e => { state.query = e.target.value.trim().toLowerCase(); $('#qRedact').hidden = state.query.length < 2; renderResults(); renderAnns(); renderThumbs(); });
// „Nur ganze Wörter“ gilt für beide Suchfelder
function setWhole(on) { state.qWhole = on; $('#qWhole').checked = $('#findWhole').checked = on; renderResults(); renderAnns(); renderThumbs(); if (!$('#findBar').hidden) findFirst(); }
$('#qWhole').onchange = e => setWhole(e.target.checked);
$('#findWhole').onchange = e => setWhole(e.target.checked);
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nextHit(e.shiftKey ? -1 : 1); } });
// Suchtreffer je Seite (für Seitenvorschauen und „nächster Treffer“)
// Suche auf Seiten begrenzen („2-5, 8“); ungültige Angabe: ganzes Dokument
function setFindPages(v) {
  $('#qPages').value = $('#findPages').value = v;
  state.qRange = v.trim() ? new Set(Tools.parseRange(v, state.pages.length) || state.pages.map((_, i) => i)) : null;
  renderResults(); renderThumbs(); if (!$('#findBar').hidden) findFirst();
}
$('#qPages').addEventListener('input', e => setFindPages(e.target.value));
$('#findPages').addEventListener('input', e => setFindPages(e.target.value));
function hitCount(p) { const q = state.query; if (!q || q.length < 2) return 0; if (state.qRange && !state.qRange.has(state.pages.indexOf(p))) return 0; let n = 0; for (const m of pageText(p).replace(/\s+/g, ' ').matchAll(searchRe(q))) if (++n >= 99 || !m) break; return n; }
function nextHit(dir = 1) {
  const n = state.pages.length; if (!n || !state.query) return;
  for (let k = 1; k <= n; k++) { const i = (state.sel + dir * k + n * k) % n; if (hitCount(state.pages[i])) { state.sel = i; refresh(); return; } }
}
function renderResults() {
  const box = $('#results'); box.innerHTML = ''; const q = state.query; if (!q) return;
  let hits = 0;
  const pagesHit = state.pages.filter(hitCount).length, total = state.pages.reduce((s, p) => s + hitCount(p), 0);
  if (total) { const h = document.createElement('div'); h.className = 'hint'; h.textContent = `${total} Treffer auf ${pagesHit} Seite(n) – Enter springt zur nächsten Seite mit Treffer.`; box.append(h); }
  state.pages.forEach((p, i) => {
    if (state.qRange && !state.qRange.has(i)) return;
    const t = pageText(p).replace(/\s+/g, ' ');
    for (const m of t.matchAll(searchRe(q))) {
      if (hits >= 30) break;
      const b = document.createElement('button');
      b.textContent = `S. ${i + 1}: …${t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 40)}…`;
      b.onclick = () => { state.sel = i; refresh(); };
      box.append(b); hits++;
    }
  });
  if (!hits) box.innerHTML = '<div class="hint">Keine Treffer.</div>';
}

/* ---------- PDF erzeugen ---------- */
// Bild speichern als JPG, PNG, WebP (Browser) oder TIFF (UTIF.js, verlustfrei) – alles lokal
// Leinwand → Bytes. Bei zu großer Leinwand oder knappem Speicher liefert der Browser null – dann verständlich abbrechen statt endlos zu warten.
const canvasBlob = (c, type, q) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('Seite konnte nicht umgewandelt werden (Zeitüberschreitung) – bitte erneut versuchen oder eine geringere Auflösung wählen.')), 120000);
  c.toBlob(b => { if (!b) { clearTimeout(t); return rej(new Error('Zu wenig Arbeitsspeicher für diese Seite – bitte andere Programme oder Reiter schließen oder eine geringere Auflösung wählen.')); }
    b.arrayBuffer().then(a => { clearTimeout(t); res(new Uint8Array(a)); }, e => { clearTimeout(t); rej(e); }); }, type, q);
});
async function encodeImage(c, fmt, q) {
  if (fmt === 'png') return { data: await canvasBlob(c, 'image/png'), ext: 'png', mime: 'image/png' };
  if (fmt === 'webp' && WEBP_OK) return { data: await canvasBlob(c, 'image/webp', Math.max(q, 0.8)), ext: 'webp', mime: 'image/webp' };
  if (fmt === 'tiff') {
    const U = await loadTiff(), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    return { data: new Uint8Array(U.encodeImage(px.buffer, c.width, c.height)), ext: 'tif', mime: 'image/tiff' };
  }
  return { data: await canvasBlob(c, 'image/jpeg', q), ext: 'jpg', mime: 'image/jpeg' };
}
// WebP erzeugen kann nicht jeder Browser (ältere Safari liefern stattdessen PNG) – dann wird WebP nicht angeboten
const WEBP_OK = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 2; return c.toDataURL('image/webp').startsWith('data:image/webp'); } catch { return false; } })();
if (!WEBP_OK) $('#x-imgfmt').querySelector('[value=webp]')?.remove();
$('#x-imgfmt').value = LS.get('imgFmt', 'jpg'); if (!$('#x-imgfmt').value) $('#x-imgfmt').value = 'jpg';
$('#x-imgfmt').addEventListener('change', () => { LS.set('imgFmt', $('#x-imgfmt').value); updateExportUi(); });
const canvasToJpeg = (c, q) => canvasBlob(c, 'image/jpeg', q);
// Bild ins PDF: JPEG, wenn der Browser es erzeugen kann – sonst (manche WebKit-Varianten) verlustfrei als PNG
const isJpeg = b => b && b[0] === 0xFF && b[1] === 0xD8;
/* Absturzschutz (memo): fertig kodiertes JPEG je Seitenbild merken. Seitenbilder (p.processed) werden nie verändert, sondern bei jeder
   Bearbeitung ersetzt – das alte Bild fällt dann samt Eintrag weg (WeakMap). So kodiert nur die erste Sicherung alle Scanseiten,
   jede weitere nur die geänderten (gemessen 08.11.2026: 150 Scanseiten 31 s je Sicherung → einmalig, danach Sekundenbruchteile). */
const memoJpg = new WeakMap();
async function embedCanvas(out, c, q) {
  const j = await canvasToJpeg(c, q);
  if (isJpeg(j)) return out.embedJpg(j);
  return out.embedPng(await canvasBlob(c, 'image/png'));
}
const hexRgb = c => rgb(...[1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255));
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const assets = {};
const asset = (k, path) => assets[k] ||= fetch(abs(path)).then(r => { if (!r.ok) throw new Error(path + ' fehlt'); return r.arrayBuffer(); });
/* Ersatzschrift für Chinesisch, Japanisch, Koreanisch (vendor/cjk, tools/cjk-schrift.py): lädt erst, wenn ein umgewandeltes Dokument
   solche Zeichen enthält (js/textpdf.js), einmalig ca. 7 MB, danach offline aus dem Speicher des Service Workers. Die Datei ist gzip-gepackt;
   hat der Server sie schon entpackt (Content-Encoding), wird sie so genommen. Fehler: nicht merken, nächstes Mal neu versuchen. */
const cjkFont = () => assets.cjk ||= (status('Lade die Schrift für chinesische, japanische und koreanische Zeichen (einmalig, ca. 7 MB) …'),
  fetch(abs('vendor/cjk/PDFMyCJK-Regular.ttf.gz')).then(async r => {
    if (!r.ok) throw new Error('vendor/cjk fehlt');
    const b = new Uint8Array(await r.arrayBuffer());
    if (!(b[0] === 0x1f && b[1] === 0x8b)) return b;
    return typeof DecompressionStream === 'undefined' ? (await self.loadPako()).ungzip(b) : new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }).catch(e => {
    delete assets.cjk;
    // nicht still „?“ setzen: sagen, warum, und wie es offline künftig klappt
    status(navigator.onLine ? 'Die Schrift für chinesische, japanische und koreanische Zeichen ließ sich nicht laden – diese Zeichen erscheinen als „?“.'
      : 'Ohne Internet fehlt die Schrift für chinesische, japanische und koreanische Zeichen – sie erscheinen als „?“. Mit Internet einmal laden oder unten über „Offline bereit“ vorab bereithalten.');
    throw e;
  }));
self.pdfmyCjkFont = cjkFont;   // js/textpdf.js holt sie sich (unabhängig von der Ladereihenfolge der Skripte)
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Größenstufen: Qualität, Auflösung, ob auch Vektor-Seiten als Bild neu aufgebaut werden
const SIZES = {
  original: { q: 0.92, dpi: 300, rasterAll: false, label: 'Original' },
  balanced: { q: 0.75, dpi: 200, rasterAll: false, label: 'Ausgewogen' },
  small: { q: 0.55, dpi: 120, rasterAll: true, label: 'Klein' },
};
const A4W_IN = 8.27;
function scaleToDpi(c, dpi, inches = A4W_IN) {
  const target = Math.round(inches * dpi);
  if (c.width <= target * 1.05) return c;
  const k = Imaging.canvas(target, Math.round(c.height * target / c.width));
  const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, k.width, k.height);
  return k;
}

/* Schriften für Text: DejaVu Sans / Serif / Mono, je mit fett und kursiv – im Browser, im Bild und eingebettet im PDF identisch.
   Beim Ändern vorhandenen Textes zusätzlich Schriften mit gleicher Laufweite wie die Originale (Arial/Helvetica, Times, Courier,
   Calibri, Cambria): Liberation, Carlito, Caladea (SIL OFL) – der geänderte Text läuft so breit wie vorher. */
const TEXT_FONTS = {
  arial: ['fonts/metric/LiberationSans-Regular.ttf', 'fonts/metric/LiberationSans-Bold.ttf', 'fonts/metric/LiberationSans-Italic.ttf', 'fonts/metric/LiberationSans-BoldItalic.ttf'],
  times: ['fonts/metric/LiberationSerif-Regular.ttf', 'fonts/metric/LiberationSerif-Bold.ttf', 'fonts/metric/LiberationSerif-Italic.ttf', 'fonts/metric/LiberationSerif-BoldItalic.ttf'],
  courier: ['fonts/metric/LiberationMono-Regular.ttf', 'fonts/metric/LiberationMono-Bold.ttf', 'fonts/metric/LiberationMono-Italic.ttf', 'fonts/metric/LiberationMono-BoldItalic.ttf'],
  calibri: ['fonts/metric/PDFMySansC-Regular.ttf', 'fonts/metric/PDFMySansC-Bold.ttf', 'fonts/metric/PDFMySansC-Italic.ttf', 'fonts/metric/PDFMySansC-BoldItalic.ttf'],
  cambria: ['fonts/metric/Caladea-Regular.ttf', 'fonts/metric/Caladea-Bold.ttf', 'fonts/metric/Caladea-Italic.ttf', 'fonts/metric/Caladea-BoldItalic.ttf'],
  sans: ['DejaVuSans.ttf', 'dejavu/DejaVuSans-Bold.ttf', 'dejavu/DejaVuSans-Oblique.ttf', 'dejavu/DejaVuSans-BoldOblique.ttf'],
  serif: ['dejavu/DejaVuSerif.ttf', 'dejavu/DejaVuSerif-Bold.ttf', 'dejavu/DejaVuSerif-Italic.ttf', 'dejavu/DejaVuSerif-BoldItalic.ttf'],
  mono: ['dejavu/DejaVuSansMono.ttf', 'dejavu/DejaVuSansMono.ttf', 'dejavu/DejaVuSansMono.ttf', 'dejavu/DejaVuSansMono.ttf'],
};
const FONT_CSS = { sans: '"DejaVu Sans"', serif: '"DejaVu Serif"', mono: '"DejaVu Sans Mono"',
  arial: '"PDFMy Arial","DejaVu Sans"', times: '"PDFMy Times","DejaVu Serif"', courier: '"PDFMy Courier","DejaVu Sans Mono"', calibri: '"PDFMy Calibri","DejaVu Sans"', cambria: '"PDFMy Cambria","DejaVu Serif"' };
// Ersatz, wenn eine Laufweiten-Schrift ein Zeichen nicht hat (z. B. Arabisch, CJK): DejaVu derselben Art
const FONT_BASE = { arial: 'sans', calibri: 'sans', times: 'serif', cambria: 'serif', courier: 'mono' };
const FONT_EXACT = new Set(['arial', 'calibri', 'times', 'courier']);   // Laufweite wie das Original (Caladea dagegen schmaler als Cambria)
const ofontHas = (a, t) => { const fk = ORIG_FK.get(a.ofont); return !!fk && [...String(t || '')].every(ch => /\s/.test(ch) || fk.hasGlyphForCodePoint(ch.codePointAt(0))); };
/* Originalschrift fehlt ein (neu getipptes) Zeichen oder ist nach dem Neuladen nicht mehr da: ganze Zeile auf die Ersatzschrift,
   Laufweite über osx angleichen (beim Ändern gemessen) – keine Mischung zweier Schriften in einer Zeile */
function ofontCheck(a) {
  if (!a?.ofont || ofontHas(a, a.text)) return;
  const k = (a.sx || 1) * (a.osx || 1); delete a.ofont; delete a.osx;
  if (Math.abs(k - 1) < 0.01) delete a.sx; else a.sx = +k.toFixed(3);
}
const fontFam = a => TEXT_FONTS[a.font] ? a.font : 'sans';
const fontPath = (a, fam = fontFam(a)) => 'vendor/' + TEXT_FONTS[fam][(a.bold ? 1 : 0) + (a.italic && fam !== 'mono' ? 2 : 0)];
/* Originalschrift aus dem PDF (eingebettet, enthält alle Zeichen des Textes): Bytes je Schlüssel, im Browser als eigene Schriftfamilie.
   Sie trägt fett/kursiv schon in sich – deshalb kein künstliches Fett/Kursiv darüber. */
const ORIG_FONTS = new Map(), ORIG_FK = new Map();   // Bytes bzw. fontkit-Schrift je Schlüssel
const origCss = a => a.ofont && ORIG_FONTS.has(a.ofont) ? `"${a.ofont}",` : '';
const cssFont = (a, px) => origCss(a) ? `${px}px ${origCss(a)}${FONT_CSS[fontFam(a)]}` : `${a.italic && fontFam(a) !== 'mono' ? 'italic ' : ''}${a.bold ? 'bold ' : ''}${px}px ${FONT_CSS[fontFam(a)]}`;
// Eingebettete Schrift zu einem pdf.js-Schriftnamen (z. B. „ABCDEF+Arial-BoldMT“) aus den Seitenressourcen holen – nur TrueType/OpenType
const fontKey = s => String(s || '').replace(/^\/?[A-Z]{6}\+/, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
async function origFontFor(p, name, text) {
  if (p.kind !== 'pdf' || !name || !text) return null;
  const d = state.docs[p.docIdx]; if (!d) return null;
  const cache = d.ofonts ||= new Map(), want = fontKey(name);
  let hit = cache.get(want);
  if (hit === undefined) {
    hit = null;
    try {
      const L = PDFLib, lib = await libFor(d), page = lib.getPage(p.pageIdx);
      const fd = page.node.Resources()?.lookup(L.PDFName.of('Font'));
      for (const [, ref] of fd instanceof L.PDFDict ? fd.entries() : []) {
        const f = lib.context.lookup(ref); if (!(f instanceof L.PDFDict)) continue;
        if (fontKey(f.lookup(L.PDFName.of('BaseFont'))?.decodeText?.() || f.lookup(L.PDFName.of('BaseFont'))?.asString?.()) !== want) continue;
        const desc = f.lookup(L.PDFName.of('DescendantFonts'))?.lookup?.(0) || f, fdesc = desc.lookup(L.PDFName.of('FontDescriptor'));
        if (!(fdesc instanceof L.PDFDict)) continue;
        let st = fdesc.lookup(L.PDFName.of('FontFile2'));
        if (!st) { const f3 = fdesc.lookup(L.PDFName.of('FontFile3')); if (f3?.dict?.lookup(L.PDFName.of('Subtype'))?.asString?.() === '/OpenType') st = f3; }
        if (!st) continue;
        const bytes = st instanceof L.PDFRawStream ? L.decodePDFRawStream(st).decode() : st.getContents();
        const fk = await loadFontkit(), font = fk.create(bytes);
        if (!font || !font.numGlyphs) continue;
        hit = { key: 'PDFMyO' + p.docIdx + '_' + want.slice(0, 40), bytes, font };
        break;
      }
    } catch (e) { console.warn('Originalschrift:', e); hit = null; }
    cache.set(want, hit);
  }
  if (!hit) return null;
  // Nur wenn jedes Zeichen des Textes in der (meist verkleinerten) Originalschrift vorkommt
  if (![...text].every(ch => /\s/.test(ch) || hit.font.hasGlyphForCodePoint(ch.codePointAt(0)))) return null;
  if (!ORIG_FONTS.has(hit.key)) {
    try { const ff = new FontFace(hit.key, hit.bytes); await ff.load(); document.fonts.add(ff); } catch { return null; }
    ORIG_FONTS.set(hit.key, hit.bytes); ORIG_FK.set(hit.key, hit.font);
  }
  return hit.key;
}
// Schrift deckt den Text ab? (für Laufweiten-Schriften: sonst DejaVu derselben Art)
const LIB_RE = /^[\u0000-\u024F\u0259\u02B0-\u02FF\u0300-\u036F\u0370-\u03FF\u0400-\u04FF\u1E00-\u1EFF\u2000-\u206F\u20A0-\u20BF\u2100-\u2199\u2200-\u22FF\u25A0-\u25FF\uFB01\uFB02]*$/u;
function fontCovers(fam, text) {
  if (!FONT_BASE[fam]) return true;
  if (fam === 'cambria' && /[\u0370-\u04FF]/.test(text)) return false;   // Caladea: nur lateinische Schrift
  return LIB_RE.test(text);
}
// Schrift aus dem PDF deuten: Familie (pdf.js), fett/kursiv aus Schriftobjekt oder Name (z. B. „ABCDEF+Times-BoldItalic“)
function fontInfo(pg, styles, name) {
  let o = null; try { o = pg.commonObjs.get(name); } catch {}
  const n = String(o?.name || o?.loadedName || '') + ' ' + String(styles[name]?.fontFamily || '');
  const bn = String(o?.name || '').replace(/^[A-Z]{6}\+/, ''), pick = f => ({ font: f, name: o?.name || '', bold: !!(o?.bold || o?.black) || /bold|black|heavy|semibold|demi/i.test(n), italic: !!o?.italic || /italic|oblique/i.test(n) });
  // Bekannte Bürofamilien: Schrift mit gleicher Laufweite (Arial = Helvetica, Times, Courier, Calibri, Cambria)
  if (/calibri|carlito/i.test(bn)) return pick('calibri');
  if (/cambria|caladea/i.test(bn)) return pick('cambria');
  if (/courier|cousine|liberationmono/i.test(bn)) return pick('courier');
  if (/times|tinos|liberationserif|nimbusrom/i.test(bn)) return pick('times');
  if (/arial|helvetica|arimo|liberationsans|nimbussans/i.test(bn) && !/narrow|black|rounded/i.test(bn)) return pick('arial');
  const fam = /mono|courier|consol|menlo/i.test(n) ? 'mono' : /serif/i.test(styles[name]?.fontFamily || '') && !/sans-serif/i.test(styles[name]?.fontFamily || '') || /times|roman|georgia|garamond|cambria|book|minion|palatino/i.test(n) ? 'serif' : 'sans';
  return { font: fam, name: o?.name || '', bold: !!(o?.bold || o?.black) || /bold|black|heavy|semibold|demi/i.test(n), italic: !!o?.italic || /italic|oblique/i.test(n) };
}
// Farben der Zeile aus dem Seitenbild: Hintergrund (häufigste helle Farbe) und Schriftfarbe (dunkelste Pixel)
async function lineColors(p, r) {
  let c = p.processed;
  if (!c && p.kind === 'pdf') c = await renderPdf(p, 100);
  if (!c?.getContext) return null;
  const x = Math.max(0, Math.floor(r.x * c.width)), y = Math.max(0, Math.floor(r.y * c.height));
  const w = Math.min(c.width - x, Math.ceil(r.w * c.width)), h = Math.min(c.height - y, Math.ceil(r.h * c.height));
  if (w < 2 || h < 2) return null;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(x, y, w, h).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]]);
  px.sort((a, b) => a[3] - b[3]);
  const avg = arr => [0, 1, 2].map(k => Math.round(arr.reduce((s, q) => s + q[k], 0) / arr.length));
  const hex = v => '#' + v.map(n => n.toString(16).padStart(2, '0')).join('');
  const bg = avg(px.slice(Math.floor(px.length * 0.6))), ink = avg(px.slice(0, Math.max(1, Math.floor(px.length * 0.06))));
  const lum = v => 0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2];
  // kein erkennbarer Kontrast (leere Stelle): Standard behalten
  // Strichstärke (für „fett“ bei Scans): mittlere waagerechte Lauflänge der Schrift-Pixel im Verhältnis zur Zeilenhöhe
  const thr = (lum(bg) + lum(ink)) / 2, runs = [];
  for (let yy = 0; yy < h; yy++) {
    let run = 0;
    for (let xx = 0; xx <= w; xx++) {
      const i = (yy * w + xx) * 4, dark = xx < w && 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < thr;
      if (dark) run++; else if (run) { runs.push(run); run = 0; }
    }
  }
  runs.sort((a, b) => a - b);
  const stroke = runs.length > 20 ? runs[Math.floor(runs.length / 2)] / (h / 1.24) : 0;
  return { fill: hex(bg), color: lum(bg) - lum(ink) > 60 ? hex(ink) : null, stroke, px: h / 1.24 };
}
/* Serifen im Seitenbild erkennen (für Scans ohne Schriftdaten): Für jeden senkrechten Stamm in halber x-Höhe wird der Strich
   an der Grundlinie darunter betrachtet – ist er nach beiden Seiten breiter, ist es ein Serifenfuß, ist er gleich breit, ein
   serifenloser Stamm (einseitige Bodenstriche wie bei E, L, 2 zählen nicht). Ergebnis: [Füße, gerade Stämme] oder null.
   Kalibriert an Times, Georgia, Cambria, DejaVu Serif gegen Arial, Calibri, Verdana, Segoe UI, DejaVu Sans; Zeile vorher vergrößert. */
function serifVotes(src, x, y, w, h) {
  if (h / 1.24 < 18) return null;   // zu klein für eine verlässliche Aussage (Erkennungsfeld ≈ Versalhöhe; 18 px ≈ 25 px Schrift)
  const k = Math.max(1, Math.ceil(100 / h)), c = Imaging.canvas(w * k, h * k), cx = c.getContext('2d', { willReadFrequently: true });
  cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(src, x, y, w, h, 0, 0, c.width, c.height);
  const W = c.width, H = c.height, d = cx.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const srt = Float32Array.from(L).sort(), thr = (srt[Math.floor(srt.length * 0.03)] + srt[Math.floor(srt.length * 0.7)]) / 2;
  const runsAt = yy => { const out = []; let s0 = -1; for (let xx = 0; xx <= W; xx++) { const dark = xx < W && L[yy * W + xx] < thr; if (dark && s0 < 0) s0 = xx; else if (!dark && s0 >= 0) { out.push([s0, xx]); s0 = -1; } } return out; };
  const rows = []; for (let yy = 0; yy < H; yy++) rows.push(runsAt(yy).reduce((s2, r) => s2 + r[1] - r[0], 0));
  const mx = Math.max(...rows); let base = -1, top = -1;
  for (let yy = 0; yy < H; yy++) if (rows[yy] > mx * 0.35) { if (top < 0) top = yy; base = yy; }   // x-Höhe: oberste/unterste volle Zeile
  if (base - top < 8) return null;
  const mid = runsAt(Math.round((top + base) / 2)), sv = mid.map(r => r[1] - r[0]).sort((m, n) => m - n)[mid.length >> 1] || 1;
  let foot = 0, plain = 0;
  for (const yy of [base - 1, base]) for (const [b0, b1] of runsAt(yy)) {
    const stems = mid.filter(([m0, m1]) => m0 >= b0 - sv * 0.2 && m1 <= b1 + sv * 0.2 && m1 - m0 < sv * 1.8);
    if (stems.length !== 1) continue;
    const [m0, m1] = stems[0], l = m0 - b0, r = b1 - m1;
    if (l > sv * 0.35 && r > sv * 0.35) foot++; else if (l < sv * 0.25 && r < sv * 0.25) plain++;
  }
  return [foot, plain];
}
// Serifen über mehrere Zeilen (Absatz/Block) zählen – Anteil der Füße 0–1, -1 = keine sichere Aussage
async function serifOfLines(p, lines) {
  let c = p.processed; if (!c && p.kind === 'pdf') c = await renderPdf(p, 100);
  if (!c?.getContext) return -1;
  let foot = 0, plain = 0;
  for (const l of lines.slice(0, 6)) {
    const x0 = Math.min(...l.map(w => w.x)), x1 = Math.max(...l.map(w => w.x + w.w)), y0 = Math.min(...l.map(w => w.y)), y1 = Math.max(...l.map(w => w.y + w.h)), h = y1 - y0;
    const X = Math.max(0, Math.floor((x0 - h * 0.1) * c.width)), Y = Math.max(0, Math.floor((y0 - h * 0.12) * c.height));
    const W = Math.min(c.width - X, Math.ceil((x1 - x0 + h * 0.2) * c.width)), H = Math.min(c.height - Y, Math.ceil(h * 1.24 * c.height));
    if (W < 4 || H < 4) continue;
    const v = serifVotes(c, X, Y, W, H); if (v) { foot += v[0]; plain += v[1]; }
  }
  return foot + plain >= 6 ? foot / (foot + plain) : -1;
}

/* „Text ändern“: Zeile unter dem Klick finden, in Hintergrundfarbe abdecken und als bearbeitbaren Text darüberlegen –
   mit gleicher Schrift (mit/ohne Serifen, Festbreite, fett, kursiv), Farbe und Breite wie das Original */
async function editLineAt(p, s) {
  let words = p.ocr?.words || null;
  if (!words && p.kind === 'pdf' && p.native) words = p.nwords || (p.nwords = await nativeWords(p));
  if (!words || !words.length) return status(p.busy ? 'Texterkennung läuft noch – gleich noch einmal klicken.' : 'Auf dieser Seite ist kein Text erkannt. Zuerst „Text erkennen (OCR)“ – oder mit „Abdecken“ und „Text“ arbeiten.');
  const prot = pageProt(p);
  if (prot === 'urkunde') return status(PROT_MSG.urkunde);
  const pad = 0.004, hit = words.find(w => s.x >= w.x - pad && s.x <= w.x + w.w + pad && s.y >= w.y - pad && s.y <= w.y + w.h + pad);
  if (!hit) return status('Bitte direkt auf eine Textzeile klicken.');
  if (sigWarn(p, () => editLineAt(p, s))) return;
  // ganzer Absatz (mehrere Zeilen fließen beim Ändern neu); eine einzelne Zeile wie bisher
  const para = Letter.paragraphAround(words, hit, (p.h || 1.414) / (p.w || 1));
  const { cover, a } = await buildEdit(p, para, prot);
  pushUndo(p);
  p.annots.push(cover, a);
  if (prot) status(PROT_MSG[prot]); state.editing = a.id; state.annSel = a.id; state.dirty = true;
  renderAnns();
}
/* Abdeckung + originalgetreuer Ersatztext für einen Absatz/eine Zeile (Schrift, Farbe, Hintergrund, Breite, Zeilenabstand) –
   gemeinsam für „Text ändern“ und „Suchen & Ersetzen“. para: { lines, text, spacing, right, flow } wie Letter.paragraphAround */
async function buildEdit(p, para, prot) {
  const line = para.lines.flat(), first = para.lines[0], multi = para.lines.length > 1;
  const x0 = Math.min(...line.map(w => w.x)), x1 = Math.max(...line.map(w => w.x + w.w)), Y1 = Math.max(...line.map(w => w.y + w.h));
  const y0 = Math.min(...first.map(w => w.y)), h = Math.max(...first.map(w => w.y + w.h)) - y0, H = p.h || 1, W = p.w || 1;
  const y1 = multi ? Y1 : y0 + h;
  const cover = { id: ++uid, type: 'wo', x: x0 - h * 0.12, y: y0 - h * 0.12, w: x1 - x0 + h * 0.24, h: y1 - y0 + h * 0.24 };
  const text = para.text;
  // Schrift: häufigste in der Zeile (PDF-Text); bei OCR ohne Serifen
  const fi = line.map(w => w.f).filter(Boolean), key = f => `${f.font}${+f.bold}${+f.italic}`;
  const f = fi.sort((a, b) => fi.filter(x => key(x) === key(b)).length - fi.filter(x => key(x) === key(a)).length)[0] || { font: 'sans', bold: false, italic: false };
  const col = await lineColors(p, multi ? { x: cover.x, y: cover.y, w: cover.w, h: h * 1.24 } : cover).catch(() => null);   // erste Zeile (Strichstärke je Zeilenhöhe)
  if (col) cover.fill = col.fill;
  // Scan/OCR ohne Schriftdaten: fett an der Strichstärke erkennen (normal ≈ 0,09–0,10, fett ≈ 0,2 der Zeilenhöhe; erst ab ~24 px Zeilenhöhe verlässlich)
  if (!fi.length && col?.px >= 24 && col.stroke > 0.145) f.bold = true;
  if (!fi.length && await serifOfLines(p, para.lines).catch(() => -1) >= 0.5) f.font = 'serif';   // Scan: Serifenfüße an der Grundlinie erkannt
  let sz = h * H / W * 0.95;   // Schriftgröße relativ zur Seitenbreite (wie beim Text-Werkzeug)
  if (!fontCovers(f.font, text)) f.font = FONT_BASE[f.font];
  const a = { id: ++uid, type: 'text', x: x0, y: 0, w: 0, h: 0, text, fs: sz, color: col?.color || '#111111', font: f.font, bold: f.bold, italic: f.italic, orig: text, cover: cover.id };
  const of = await origFontFor(p, f.name, text).catch(() => null);   // eingebettete Originalschrift, wenn sie alle Zeichen enthält
  if (of) {
    // Gegenprobe: Breite im Browser und im PDF (fontkit) müssen übereinstimmen – bei verkleinerten Schriften mit abweichenden Breitenangaben nicht
    try { await document.fonts.load(cssFont({ ...a, ofont: of }, 40)); const m = document.createElement('canvas').getContext('2d'); m.font = cssFont({ ...a, ofont: of }, 100);
      const fk = ORIG_FK.get(of), cw = m.measureText(text).width / 100, kw = fk.layout(text).advanceWidth / fk.unitsPerEm;
      if (kw > 0 && Math.abs(cw - kw) / kw < 0.015) {
        a.ofont = of;
        // Laufweite der Ersatzschrift im Verhältnis zur Originalschrift (falls später ein Zeichen fehlt)
        await document.fonts.load(cssFont({ ...a, ofont: '' }, 40)); m.font = cssFont({ ...a, ofont: '' }, 100);
        const fw = m.measureText(text).width / 100; if (fw > 0) a.osx = +(cw / fw).toFixed(3);
      } else console.info('Originalschrift: Breiten weichen ab', f.name, cw, kw);
    } catch {}
  }
  // Breite angleichen: Ersatztext so groß, dass er so breit läuft wie das Original (in Grenzen, damit die Höhe passt)
  try {
    await document.fonts.load(cssFont(a, 40));
    const m = document.createElement('canvas').getContext('2d'); m.font = cssFont(a, 100);
    // Bezug: breiteste Zeile (bei Absätzen ohne die kurze letzte Zeile) – Ersatztext läuft so breit wie das Original
    const ref = (multi ? para.lines.slice(0, -1) : para.lines).map(l => ({ t: l.map(w => w.t).join(' '), w: Math.max(...l.map(w => w.x + w.w)) - Math.min(...l.map(w => w.x)) })).sort((m1, m2) => m2.w - m1.w)[0];
    const tw = m.measureText(ref.t).width / 100;   // Breite bei Schriftgröße 1 (in Seitenbreiten je fs)
    // Höhe wie im Original behalten, Breite über die Laufweite angleichen (DejaVu läuft z. B. breiter als Times); erst darüber hinaus die Größe
    // Originalschrift oder Schrift mit gleicher Laufweite: Größe genau aus der Breite (kein Strecken); sonst Laufweite angleichen
    if (tw > 0 && (a.ofont || FONT_EXACT.has(a.font))) { const k = ref.w / (tw * sz); if (k > 0.85 && k < 1.18) sz *= k; else { a.sx = +clamp(k, 0.75, 1.2).toFixed(3); sz = clamp(sz * k / a.sx, sz * 0.8, sz * 1.2); if (Math.abs(a.sx - 1) < 0.01) delete a.sx; } }
    else if (tw > 0) { const k = ref.w / (tw * sz); a.sx = +clamp(k, 0.75, 1.2).toFixed(3); sz = clamp(sz * k / a.sx, sz * 0.8, sz * 1.2); if (Math.abs(a.sx - 1) < 0.01) delete a.sx; }
  } catch {}
  a.fs = sz; a.y = y0 + 0.8 * h - 0.95 * sz * W / H;
  if (multi) {
    // Block (Anschrift, Liste): Zeilen bleiben, kein Umbruch nötig – breit genug, damit nichts unerwartet umbricht
    a.w = para.flow ? para.right - x0 + sz * 0.15 * (a.sx || 1) : 0;                              // Umbruchbreite = rechter Rand des Absatzes
    a.lh = +(para.spacing * H / (sz * W)).toFixed(3) || 1.2;        // Zeilenabstand wie im Original
  }
  if (prot) cover.mark = true;
  return { cover, a };
}
// Wort liegt unter einer Abdeckung (schon ersetzt/abgedeckt) – zählt bei der Suche nicht mehr
const coveredWord = (p, w) => p.annots.some(a => a.type === 'wo' && overlaps(a, w));
// Text einer Seite gegliedert (Absätze, Überschriften, Aufzählungen, Tabellen – js/reflow.js) für Lesemodus und „PDF → Word“
async function pageBlocks(p) {
  const words = await pageWords(p).catch(() => null);
  return words?.length ? Reflow.blocks(textLines(words)) : Reflow.fromText(pageText(p));
}
/* Für „PDF → Word“ mit Formatierung (app-v357, Meldung 2026-0012): Blöcke mit ihren Wörtern (Schrift, fett/kursiv, Größe, Lage)
   und Seitengröße in pt; ohne Wortpositionen wie bisher nur der gegliederte Text */
async function pageRich(p) {
  const words = await pageWords(p).catch(() => null);
  let size = null;
  try {
    if (p.kind === 'pdf') { const vp = (await state.docs[p.docIdx].js.getPage(p.pageIdx + 1)).getViewport({ scale: 1, rotation: p.rotation }); size = [vp.width, vp.height]; }
    else if (p.w && p.h) { const q = p.rotation % 180 ? p.w / p.h : p.h / p.w; size = p.physW ? [p.physW, p.physW * q] : q >= 1 ? [595.3, 595.3 * q] : [841.9, 841.9 * q]; }   // Scan: A4-Breite (quer: A4-Länge), Karte in echter Größe
  } catch {}
  if (!words?.length) return Reflow.fromText(pageText(p));
  return { blocks: Reflow.blocks(textLines(words), { words: true }), size: size || [595.3, 841.9], ocr: !words.some(w => w.f) };
}
async function pageWords(p) {
  if (p.ocr?.words) return unredacted(p, p.ocr.words);
  if (p.kind === 'pdf' && p.native) return unredacted(p, p.nwords || (p.nwords = await nativeWords(p) || []));
  return null;
}
/* Suchen & Ersetzen auf einer Seite: jede betroffene Zeile wird wie bei „Text ändern“ originalgetreu ersetzt.
   only = Nummer des Treffers auf der Seite (nur diesen), sonst alle. Urkunden/Bescheide: gesperrt; Kontoauszüge/Nachweise: markiert. */
async function replaceOnPage(p, q, repl, only = null) {
  const words = await pageWords(p);
  if (!words || !words.length) return { n: 0 };
  const prot = pageProt(p);
  if (prot === 'urkunde') return { n: 0, blocked: true };
  let hits = wordHits(p, words, q).map(ws => ws[0]);
  if (only != null) hits = hits[only] ? [hits[only]] : [];
  const seen = new Set(), lines = [];
  for (const h of hits) {
    const l = Letter.lineAround(words, h), key = l.map(w => words.indexOf(w)).join(',');
    if (!seen.has(key)) { seen.add(key); lines.push(l); }
  }
  if (!lines.length) return { n: 0 };
  const re = searchRe(q);
  pushUndo(p);
  let n = 0;
  for (const l of lines) {
    const orig = l.map(w => w.t).join(' '), text = orig.replace(re, () => repl);
    if (text === orig) continue;
    const { cover, a } = await buildEdit(p, { lines: [l], text, spacing: 0, right: Math.max(...l.map(w => w.x + w.w)), flow: false }, prot);
    a.orig = orig;
    p.annots.push(cover);
    if (text.trim()) p.annots.push(a);
    n += (orig.match(re) || []).length;
  }
  if (n) state.dirty = true;
  else if (state.undoBatch) state.undoBatch = state.undoBatch.filter(x => x.id !== p.id);   // nichts geändert: Seite nicht im Rückgängig-Schritt
  else state.undo.pop();
  return { n, prot };
}

/* QR-Codes einer Seite: PDFMy-Trennblatt (Seite wird zur Trennstelle) oder GiroCode/QR-Rechnung (exakte Zahldaten) */
function readQr(p, img) {
  if (typeof QR === 'undefined') return;
  // jsQR noch nicht geladen (Datei direkt beim Start geöffnet): nachladen, dann diese Seite prüfen und die Briefdaten aktualisieren
  if (typeof jsQR !== 'function') { loadJsQR().then(() => { if (typeof jsQR !== 'function') return; const had = !!(p.payQr || p.separator); readQr(p, img); if (!had && (p.payQr || p.separator)) { analyze(); refresh(); } }).catch(() => {}); return; }
  qrTexts(p, QR.scan(img));
}
function qrTexts(p, list) {
  for (const t of list) {
    if (t === QR.SEPARATOR) { p.blank = true; p.separator = true; p.label += ' (Trennblatt)'; }
    else if (/^(BEGIN:VCARD|MECARD:)/i.test(t)) { if (!p.cardQr && window.ScanPlus) p.cardQr = ScanPlus.parseCardQr(t) || undefined; }   // Visitenkarte (K42)
    else { const pay = Letter.parsePaymentQr(t); if (pay && !p.payQr) p.payQr = pay; }
  }
}

/* Textebene aus vorhandenem PDF-Text (schneller und genauer als OCR), nur für ungedrehte Seiten */
async function nativeWords(p) {
  if (p.rotation % 180 !== 0) return null;
  const pg = await state.docs[p.docIdx].js.getPage(p.pageIdx + 1);
  const vp = pg.getViewport({ scale: 1, rotation: p.rotation }), tc = await pg.getTextContent(), out = [], fonts = {};
  try { await pg.getOperatorList(); } catch {}   // lädt die Schriftobjekte (fett/kursiv)
  let prevStr = '';
  for (const it of tc.items) {
    const t = it.str.trim(); if (!t || !it.width) { prevStr = it.str || ' '; continue; }
    const fs = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10, tx = it.transform[4], ty = it.transform[5];
    const [x1, y1] = vp.convertToViewportPoint(tx, ty - fs * 0.2), [x2, y2] = vp.convertToViewportPoint(tx + it.width, ty + fs * 0.8);
    const wd = { t, x: Math.min(x1, x2) / vp.width, y: Math.min(y1, y2) / vp.height, w: Math.abs(x2 - x1) / vp.width, h: Math.abs(y2 - y1) / vp.height,
      f: fonts[it.fontName] ||= fontInfo(pg, tc.styles || {}, it.fontName) };
    // Ligaturen und Silbenstücke („Tre“ + „ff“ + „punkt“): Stücke ohne Abstand in derselben Zeile ohne Leerzeichen anhängen
    const prev = out[out.length - 1], gapPt = prev ? (wd.x - prev.x - prev.w) * vp.width : 1e9;
    if (prev && !/\s$/.test(prevStr) &&Math.abs(prev.y - wd.y) * vp.height < fs * 0.25 && gapPt > -fs * 0.1 && gapPt < fs * 0.06) {
      prev.t += t; prev.w = wd.x + wd.w - prev.x; prev.h = Math.max(prev.h, wd.h);
    } else out.push(wd);
    prevStr = it.str;
  }
  return out;
}

/* Quelldokument für pdf-lib: ausgefülltes Formular bevorzugen, Rechte-Schutz (nur Besitzer-Passwort) entfernen */
async function plainLib(bytes) {
  const lib = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (!lib.isEncrypted) return lib;
  const C = await getCrypt();
  const plain = await (await C.PDFDocument.load(bytes, { ignoreEncryption: true, password: '', updateMetadata: false })).save();
  return PDFDocument.load(plain, { updateMetadata: false });
}
async function libFor(d) {
  if (d.lib) return d.lib;
  return d.lib = await plainLib(d.filled || d.bytes);
}

// Kopfzeile oben mittig, Fußzeile unten links, Bates-Nummer unten rechts – mit Platzhaltern {seite} {seiten} {datum} {datei} {bates}
// Seitenzahl (app-v388): Lage (unten mittig/rechts/links, oben rechts/mittig), Form („1 / 5“, „Seite 1 von 5“, „1“),
// Startwert und „erste Seite ohne Nummer“ (Deckblatt zählt mit). Ergebnis null = auf dieser Seite keine Nummer.
function pnInfo(i, n, o) {
  if (!o.pageNumbers || o.pageNumbers === 'none' || (o.pnSkipFirst && i === 0)) return null;
  const st = Math.max(0, Math.floor(+o.pnStart || 1)), k = st + i, m = st + n - 1;
  const t = o.pnFmt === 'seite' ? I18N.t(`Seite ${k} von ${m}`) : o.pnFmt === 'n' ? String(k) : `${k} / ${m}`;
  const pos = o.pageNumbers, h = /right/.test(pos) ? 'right' : /left/.test(pos) ? 'left' : 'center';
  return { t, h, top: /^top/.test(pos) };
}
function stampTexts(i, n, o) {
  const v = { seite: i + 1, seiten: n, datum: o.date || new Date().toLocaleDateString('de-DE'), datei: o.docName || '', bates: o.bates ? Tools.bates(o.bates.prefix, o.bates.start + i) : '',
    uhrzeit: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), name: S.author || LS.get('signName', '') || '' };
  // Wasserzeichen mit Platzhaltern, z. B. „KOPIE {datum} – {name}“ (app-v388)
  return { head: Tools.fillStamp(o.header, v).trim(), foot: Tools.fillStamp(o.footer, v).trim(), bates: v.bates, wm: Tools.fillStamp(o.watermark, v).trim() };
}
const hasStamp = o => !!o.filesDirty || (o.pageNumbers && o.pageNumbers !== 'none') || !!o.watermark || !!o.header || !!o.footer || !!o.bates || !!o.letterhead || !!o.clean || !!o.trim || !!o.a4 || !!o.gray || !!o.invert || !!o.flat || !!o.romanFront || (!!o.sheet && o.sheet !== '1');
// Bereich mit Inhalt je Seite (PDF-Koordinaten) für „Weiße Ränder entfernen“: die fertige PDF grob zeichnen und dunkle Pixel suchen.
// Einzelne Staubkörner (Scans) zählen nicht – eine Zeile/Spalte gilt erst ab einigen dunklen Pixeln als Inhalt.
async function inkBoxes(bytes) {
  const js = await openPdf(bytes.slice()), res = [];
  try {
    for (let i = 1; i <= js.numPages; i++) {
      const pg = await js.getPage(i), sc = 0.6, vp = pg.getViewport({ scale: sc, rotation: 0 });
      const c = Imaging.canvas(Math.max(1, Math.round(vp.width)), Math.max(1, Math.round(vp.height))), x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp, intent: 'print' }).promise;
      const { data } = x.getImageData(0, 0, c.width, c.height), W = c.width, H = c.height, rows = new Uint32Array(H), cols = new Uint32Array(W);
      for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) { const o = (y * W + k) * 4; if (data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114 < 225) { rows[y]++; cols[k]++; } }
      c.width = 0;
      const minR = Math.max(1, W * 0.004), minC = Math.max(1, H * 0.004);
      let y0 = rows.findIndex(v => v >= minR), x0 = cols.findIndex(v => v >= minC);
      const y1 = H - 1 - [...rows].reverse().findIndex(v => v >= minR), x1 = W - 1 - [...cols].reverse().findIndex(v => v >= minC);
      if (y0 < 0 || x0 < 0) { res.push(null); continue; }
      const v = pg.view;   // [x0, y0, x1, y1] des sichtbaren Bereichs
      res.push([v[0] + x0 / sc, v[3] - (y1 + 1) / sc, v[0] + (x1 + 1) / sc, v[3] - y0 / sc]);
    }
  } finally { js.destroy?.(); }
  return res;
}
// Briefbogen unter jede Seite (wie „PDF Overlay“ bei PDF24): Seite 1 des Briefbogens unter die erste Seite, Seite 2 (falls vorhanden)
// unter alle weiteren. Als eigener Inhaltsstrom VOR dem Seiteninhalt und als Artefakt markiert (PDF/UA: kein Inhalt fürs Vorlesen).
async function underlay(out, lhBytes) {
  const L = PDFLib, N = n => L.PDFName.of(n), ctx = out.context;
  const n = (await L.PDFDocument.load(lhBytes, { ignoreEncryption: true })).getPageCount();
  const [first, rest] = await out.embedPdf(lhBytes, n > 1 ? [0, 1] : [0]);
  for (const [i, page] of out.getPages().entries()) {
    const e = i === 0 || !rest ? first : rest, mb = page.getMediaBox();
    const name = page.node.newXObject('Lh', e.ref), sx = mb.width / e.width, sy = mb.height / e.height;
    const ref = ctx.register(ctx.flateStream(`q\n/Artifact BMC\n${sx} 0 0 ${sy} ${mb.x} ${mb.y} cm\n/${name.asString().slice(1)} Do\nEMC\nQ\n`));
    const raw = page.node.get(N('Contents')), cur = page.node.lookup(N('Contents'));
    if (cur instanceof L.PDFArray) cur.insert(0, ref);
    else page.node.set(N('Contents'), ctx.obj(raw ? [ref, raw] : [ref]));
  }
}

const WM_COLORS = { rot: [0.75, 0.1, 0.1], grau: [0.35, 0.35, 0.35], blau: [0.1, 0.25, 0.7], gruen: [0.1, 0.5, 0.2] };
function stampPdf(page, font, W, H, ox, oy, i, n, o) {
  const T = stampTexts(i, n, o), sf = o.safe || (t => t), size = 9, grey = rgb(0.3, 0.3, 0.3);
  if (T.head) { const t = sf(T.head), tw = font.widthOfTextAtSize(t, size); page.drawText(t, { x: ox + (W - tw) / 2, y: oy + H - 24, size, font, color: grey }); }
  if (T.foot) page.drawText(sf(T.foot), { x: ox + 28, y: oy + 18, size, font, color: grey });
  if (T.bates) { const t = sf(T.bates), sz = 10, tw = font.widthOfTextAtSize(t, sz); page.drawText(t, { x: ox + W - 28 - tw, y: oy + (o.pageNumbers === 'right' ? 32 : 18), size: sz, font, color: rgb(0, 0, 0) }); }
  const pn = pnInfo(i, n, o);
  if (pn) {
    const t = sf(pn.t), size = 9, tw = font.widthOfTextAtSize(t, size);
    page.drawText(t, { x: ox + (pn.h === 'right' ? W - 28 - tw : pn.h === 'left' ? 28 : (W - tw) / 2), y: oy + (pn.top ? H - 24 - (T.head && pn.h === 'center' ? 12 : 0) : 18 + (T.foot && pn.h === 'left' ? 12 : 0)), size, font, color: rgb(0.35, 0.35, 0.35) });
  }
  if (T.wm) {
    // app-v388: Lage (schräg, waagrecht mittig, oben), Deckkraft und Farbe wählbar
    const t = sf(T.wm), pos = o.wmPos || 'diag', ang = pos === 'diag' ? Math.atan2(H, W) : 0, op = +o.wmOpacity || 0.18, col = WM_COLORS[o.wmColor] || WM_COLORS.rot;
    const size = pos === 'top' ? Math.min(28, (W - 56) / font.widthOfTextAtSize(t, 1)) : Math.min((pos === 'diag' ? Math.hypot(W, H) : W) * 0.7 / font.widthOfTextAtSize(t, 1), H * 0.2), tw = font.widthOfTextAtSize(t, size);
    const x = pos === 'diag' ? ox + W / 2 - Math.cos(ang) * tw / 2 + Math.sin(ang) * size * 0.35 : ox + (W - tw) / 2;
    const y = pos === 'diag' ? oy + H / 2 - Math.sin(ang) * tw / 2 - Math.cos(ang) * size * 0.35 : pos === 'top' ? oy + H - 60 : oy + H / 2 - size * 0.35;
    page.drawText(t, { x, y, size, font, color: rgb(...col), opacity: op, rotate: degrees(ang * 180 / Math.PI) });
  }
}

/* PDF/UA-1 (ISO 14289-1): Strukturbaum und Kennzeichnung der Inhalte.
   Echter Inhalt (Text, Unterschrift, Notiz, Stempel) wird getaggt, alles Übrige (Scanbild, Markierung, Seitenzahlen …) ist Artefakt. */
function makeTagger(out) {
  const ctx = out.context, rootRef = ctx.nextRef(), docRef = ctx.nextRef(), kids = [], nums = [], objs = [];
  let pageNo = -1, mcid = 0, elems = null, pg = null;
  const op = (name, args = []) => pg.pushOperators(PDFOperator.of(name, args));
  const groups = [];   // Gruppen ohne eigenen Inhalt (Table, TR, L, LI): Kinder werden am Ende eingetragen
  return {
    page(page) { pageNo++; mcid = 0; elems = []; pg = page; page.node.set(PDFName.of('StructParents'), PDFNumber.of(pageNo)); nums.push([pageNo, elems]); },
    // parent: Gruppe aus group() – sonst direkt unter „Document“
    open(tag, extra = {}, parent = null) {
      const id = mcid++, ref = ctx.register(ctx.obj({ Type: 'StructElem', S: tag, P: parent ? parent.ref : docRef, Pg: pg.ref, K: id, ...extra }));
      (parent ? parent.kids : kids).push(ref); elems.push(ref);
      op(PDFOperatorNames.BeginMarkedContentSequence, [PDFName.of(tag), ctx.obj({ MCID: id })]);
    },
    group(tag, parent = null, extra = {}) {
      const g = { ref: ctx.nextRef(), tag, parent, kids: [], extra, pg: pg.ref };
      (parent ? parent.kids : kids).push(g.ref); groups.push(g); return g;
    },
    artifact() { op(PDFOperatorNames.BeginMarkedContent, [PDFName.of('Artifact')]); },
    // Formularfeld (Widget) in die Struktur: StructElem „Form“ mit Objektverweis, Widget bekommt StructParent (PDF/UA-1 7.18)
    widget(wdict, page, tag = 'Form', extra = {}) {
      const key = pageNo + 1 + objs.length, wref = ctx.getObjectRef(wdict);
      const se = ctx.register(ctx.obj({ Type: 'StructElem', S: tag, P: docRef, Pg: page.ref, K: ctx.obj({ Type: 'OBJR', Obj: wref, Pg: page.ref }), ...extra }));
      kids.push(se); wdict.set(PDFName.of('StructParent'), PDFNumber.of(key)); objs.push([key, se]);
    },
    close() { op(PDFOperatorNames.EndMarkedContent); },
    finish() {
      for (const g of groups) ctx.assign(g.ref, ctx.obj({ Type: 'StructElem', S: g.tag, P: g.parent ? g.parent.ref : docRef, Pg: g.pg, K: g.kids, ...g.extra }));
      ctx.assign(docRef, ctx.obj({ Type: 'StructElem', S: 'Document', P: rootRef, K: kids }));
      const flat = []; for (const [n, list] of nums) flat.push(n, ctx.obj(list));
      for (const [n, se] of objs) flat.push(n, se);
      ctx.assign(rootRef, ctx.obj({ Type: 'StructTreeRoot', K: docRef, ParentTree: ctx.obj({ Nums: flat }), ParentTreeNextKey: pageNo + 1 + objs.length }));
      out.catalog.set(PDFName.of('StructTreeRoot'), rootRef);
      out.catalog.set(PDFName.of('MarkInfo'), ctx.obj({ Marked: true }));
      out.catalog.set(PDFName.of('ViewerPreferences'), ctx.obj({ DisplayDocTitle: true }));
    },
  };
}
// Formularfelder anlegen (Werkzeug „Formularfeld“): Textfeld, mehrzeilig, Datum, Kontrollkästchen – mit Tooltip (TU) für Screenreader,
// eingebetteter Schrift in den Erscheinungsbildern (PDF/A) und Struktur-Tags (PDF/UA). Kein JavaScript (in PDF/A verboten).
function addFormFields(out, list, T, font) {
  const form = out.getForm(), used = new Map(), tabbed = new Set();
  const uniq = n => { n = String(n || 'Feld').replace(/[.]/g, ' ').trim().slice(0, 60) || 'Feld'; const k = (used.get(n) || 0) + 1; used.set(n, k); return k > 1 ? `${n} ${k}` : n; };
  const radios = new Map(), pgs = out.getPages();   // Optionsfelder: eine Gruppe je Name und Seite
  const made = [];   // Textfelder für Formate, Prüfungen und Berechnungen
  for (const { page, x, y, w, h, a } of list) {
    if (a.ftype === 'radio') {
      const s = Math.min(w, h), key = a.name + '|' + pgs.indexOf(page);
      let g = radios.get(key);
      if (!g) {
        g = form.createRadioGroup(uniq(a.name)); radios.set(key, g);
        g.acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText(a.name + (a.req ? ' (Pflichtfeld)' : '')));
        if (a.req) g.enableRequired();
      }
      g.addOptionToPage(a.val || 'Option', page, { x, y, width: s, height: s, borderWidth: 0.75, borderColor: rgb(0.45, 0.48, 0.6), backgroundColor: rgb(0.95, 0.96, 1) });
      const wds = g.acroField.getWidgets(), wd = wds[wds.length - 1];
      wd.dict.set(PDFName.of('F'), PDFNumber.of(4));   // drucken
      if (T) T.widget(wd.dict, page);
      if (!tabbed.has(page)) { page.node.set(PDFName.of('Tabs'), PDFName.of('S')); tabbed.add(page); }
      continue;
    }
    const name = uniq(a.name), box = { x, y, width: w, height: h, borderWidth: 0.75, borderColor: rgb(0.45, 0.48, 0.6), backgroundColor: rgb(0.95, 0.96, 1) };
    let f;
    if (a.ftype === 'check') { const s = Math.min(w, h); f = form.createCheckBox(name); f.addToPage(page, { ...box, width: s, height: s }); }
    else if (a.ftype === 'select') { f = form.createDropdown(name); f.setOptions(a.opts?.length ? a.opts : ['Ja', 'Nein']); f.addToPage(page, { ...box, font }); f.updateAppearances(font); }
    else {
      f = form.createTextField(name);
      if (a.ftype === 'multi') f.enableMultiline();
      if (a.ftype === 'date') f.setMaxLength(10);
      if (a.ftype === 'plz') f.setMaxLength(5);
      f.addToPage(page, { ...box, font });   // eingebettete Schrift im Erscheinungsbild (PDF/A)
      f.updateAppearances(font);
    }
    if (a.req) f.enableRequired();
    const tip = (a.ftype === 'date' ? `${name} (Datum, TT.MM.JJJJ)` : a.ftype === 'select' ? `${name} (Auswahl: ${(a.opts || []).join(', ')})` : a.calc ? `${name} (wird berechnet: ${a.calc})` : { amount: `${name} (Betrag in Euro)`, number: `${name} (Zahl)`, email: `${name} (E-Mail-Adresse)`, iban: `${name} (IBAN)`, plz: `${name} (Postleitzahl, 5 Ziffern)` }[a.ftype] || name) + (a.req ? ' (Pflichtfeld)' : '');
    made.push({ a, f, name });
    f.acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText(tip));
    for (const wd of f.acroField.getWidgets()) {
      wd.dict.set(PDFName.of('F'), PDFNumber.of(4));   // drucken
      if (T) T.widget(wd.dict, page);
    }
    if (!tabbed.has(page)) { page.node.set(PDFName.of('Tabs'), PDFName.of('S')); tabbed.add(page); }   // Tab-Reihenfolge nach Struktur
  }
  formScripts(out, form, made, !!T);
  form.updateFieldAppearances(font);
  // PDF/A: nur das normale Erscheinungsbild (N) – „gedrückt“ (D) entfernen, auch nach dem Neuaufbau oben
  for (const fld of form.getFields()) for (const wd of fld.acroField.getWidgets()) { const ap = wd.dict.lookup(PDFName.of('AP')); if (ap instanceof PDFLib.PDFDict) ap.delete(PDFName.of('D')); }
}
/* Formate, Prüfungen und Berechnungen als Acrobat-Formularskripte (js/formcalc.js) – Acrobat, Foxit, Firefox u. a. führen sie aus.
   PDF/A verbietet Skripte: dort nur die Felder (mit Hinweis). Rechenfelder sind schreibgeschützt; /CO legt die Rechenreihenfolge fest. */
function formScripts(out, form, made, pdfa) {
  const names = made.map(m => m.a.name), real = new Map();
  for (const m of made) if (!real.has(m.a.name)) real.set(m.a.name, m.name);   // Name im PDF (doppelte Namen wurden durchnummeriert)
  // Skripte nur für Felder, die wirklich rechnen oder prüfen (Konzept: so wenig aktive Inhalte wie möglich; Datumsfelder bleiben ohne)
  const want = made.filter(m => m.a.calc || SCRIPT_TYPES.has(m.a.ftype));
  if (!want.length) return;
  if (pdfa) { status('Hinweis: PDF/A erlaubt keine Formularskripte – Berechnungen und Eingabeprüfungen stehen nur im normalen PDF.'); return; }
  const calcs = {}, js = t => out.context.obj({ S: 'JavaScript', JS: PDFHexString.fromText(t) });
  for (const m of want) {
    let ast = null;
    if (m.a.calc) {
      const r = FormCalc.parse(m.a.calc, names);
      if (r.error) console.warn('Berechnung', m.name, r.error);
      else {
        const map = n => n.ref ? { ref: real.get(n.ref) || n.ref } : n.num != null ? n : { ...n, a: n.a && map(n.a), b: n.b && map(n.b), args: n.args && n.args.map(map) };
        ast = map(r.ast); calcs[m.name] = { refs: r.refs.map(x => real.get(x) || x), f: m.f };
      }
    }
    const s = FormCalc.scripts(m.a.ftype, m.a.calc, ast), aa = {};
    for (const k of ['C', 'F', 'K', 'V']) if (s[k]) aa[k] = js(s[k]);
    if (Object.keys(aa).length) m.f.acroField.dict.set(PDFName.of('AA'), out.context.obj(aa));
    if (ast) m.f.enableReadOnly();
  }
  const o = FormCalc.order(calcs);
  if (o.cycle) status(`Hinweis: Die Berechnungen beziehen sich im Kreis (${o.cycle.join(' → ')}) – bitte eine Formel ändern.`);
  const co = o.order.filter(n => calcs[n]).map(n => calcs[n].f.ref);
  if (co.length) form.acroForm.dict.set(PDFName.of('CO'), out.context.obj(co));
}
// Links (Werkzeug „Link“): Webadresse, E-Mail oder Seite im Dokument. Nur http(s) und mailto – keine anderen Aktionen (Sicherheit, PDF/A).
function linkTarget(v) {
  v = String(v || '').trim(); if (!v) return null;
  const pg = v.match(/^(?:s(?:eite)?\.?\s*)?(\d{1,4})$/i);
  if (pg) { const i = +pg[1] - 1; return i >= 0 && i < state.pages.length ? { pid: state.pages[i].id } : { error: `Seite ${pg[1]} gibt es nicht (Dokument hat ${state.pages.length} Seiten).` }; }
  if (/^mailto:/i.test(v) || /^[^\s@/]+@[^\s@/]+\.[a-z]{2,}$/i.test(v)) return { url: /^mailto:/i.test(v) ? v : 'mailto:' + v };
  if (!/^https?:\/\//i.test(v)) { if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) v = 'https://' + v; else return { error: 'Bitte eine Webadresse (z. B. pdfmy.de), eine E-Mail-Adresse oder eine Seitenzahl eingeben.' }; }
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? { url: u.href } : { error: 'Nur Web- und E-Mail-Links sind erlaubt.' }; } catch { return { error: 'Diese Adresse ist ungültig.' }; }
}
function linkLabel(a) {
  if (a.pid != null) { const i = state.pages.findIndex(p => p.id === a.pid); return i < 0 ? '→ Seite fehlt' : `→ Seite ${i + 1}`; }
  return a.url ? a.url.replace(/^mailto:/i, '✉ ').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : '?';
}
function linkAsk(p, a) {
  const cur0 = a.pid != null ? String(state.pages.findIndex(x => x.id === a.pid) + 1) : (a.url || '').replace(/^mailto:/i, '');
  for (;;) {
    const v = prompt('Ziel des Links – Webadresse, E-Mail-Adresse oder Seitenzahl:', cur0); if (v == null) return false;
    const t = linkTarget(v); if (!t) return false;
    if (t.error) { alert(t.error); continue; }
    delete a.url; delete a.pid; Object.assign(a, t);
    state.dirty = true; state.annSel = a.id; status(`Link angelegt: ${linkLabel(a)} – in der gespeicherten PDF anklickbar. Doppelklick ändert das Ziel.`);
    return true;
  }
}
function addLinks(out, list, pages, T) {
  const ctx = out.context, outPages = out.getPages(), tabbed = new Set();
  for (const { page, x, y, w, h, a } of list) {
    let target, desc;
    if (a.pid != null) { const i = pages.findIndex(p => p.id === a.pid); if (i < 0) continue; target = { Dest: ctx.obj([outPages[i].ref, 'Fit']) }; desc = `Gehe zu Seite ${i + 1}`; }
    else if (a.url) { target = { A: ctx.obj({ Type: 'Action', S: 'URI', URI: PDFString.of(a.url) }) }; desc = a.url.startsWith('mailto:') ? `E-Mail an ${a.url.slice(7)}` : `Link zu ${a.url}`; }
    else continue;
    const dict = ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, y, x + w, y + h], Border: [0, 0, 0], F: 4, Contents: PDFHexString.fromText(desc), ...target });
    const ref = ctx.register(dict);
    page.node.addAnnot(ref);
    if (T) T.widget(dict, page, 'Link', { Alt: PDFHexString.fromText(desc) });   // PDF/UA: Link-Struktur mit Beschreibung
    if (!tabbed.has(page)) { page.node.set(PDFName.of('Tabs'), PDFName.of('S')); tabbed.add(page); }
  }
}
// Markierungen als echte PDF-Anmerkungen (Highlight/Underline/StrikeOut mit QuadPoints und Erscheinungsbild):
// andere PDF-Programme zeigen sie als Kommentar und können sie entfernen; PDF/A: Erscheinungsbild /N, Druck-Flag; PDF/UA: Annot-Struktur mit Text
function addHighlights(out, list, T) {
  const ctx = out.context, tabbed = new Set(), f = n => +n.toFixed(2);
  for (const { page, x, y, w, h, a } of list) {
    const rs = (a.rects || [{ x: 0, y: 0, w: 1, h: 1 }]).map(r => ({ x: x + r.x * w, y: y + (1 - r.y - r.h) * h, w: r.w * w, h: r.h * h }));
    const col = hexRgb(a.style === 'ul' || a.style === 'st' ? hlLine(a) : (a.color || '#ffd400')), c = [col.red, col.green, col.blue].map(f);
    const quads = rs.flatMap(r => [r.x, r.y + r.h, r.x + r.w, r.y + r.h, r.x, r.y, r.x + r.w, r.y].map(f));
    const rect = [f(x), f(y), f(x + w), f(y + h)];
    let ops;
    if (a.style === 'ul' || a.style === 'st') {
      ops = `${c.join(' ')} RG ` + rs.map(r => { const lw = Math.max(0.8, r.h * 0.07), ly = a.style === 'ul' ? r.y + r.h * 0.1 : r.y + r.h * 0.45; return `${f(lw)} w ${f(r.x)} ${f(ly)} m ${f(r.x + r.w)} ${f(ly)} l S`; }).join(' ');
    } else ops = `/GS0 gs ${c.join(' ')} rg ` + rs.map(r => `${f(r.x)} ${f(r.y)} ${f(r.w)} ${f(r.h)} re f`).join(' ');
    const res = a.style === 'ul' || a.style === 'st' ? ctx.obj({}) : ctx.obj({ ExtGState: ctx.obj({ GS0: ctx.obj({ Type: 'ExtGState', BM: 'Multiply', ca: 0.45 }) }) });
    const ap = ctx.register(ctx.stream(ops, { Type: 'XObject', Subtype: 'Form', BBox: rect, Resources: res }));
    const what = a.style === 'ul' ? 'Unterstrichen' : a.style === 'st' ? 'Durchgestrichen' : 'Markiert', text = (a.text || '').slice(0, 2000);
    const dict = ctx.obj({ Type: 'Annot', Subtype: a.style === 'ul' ? 'Underline' : a.style === 'st' ? 'StrikeOut' : 'Highlight', Rect: rect, QuadPoints: quads, C: c, F: 4,
      Contents: PDFHexString.fromText(a.comment || (text ? `${what}: ${text}` : what)), AP: ctx.obj({ N: ap }), ...((a.author || S.author) ? { T: PDFHexString.fromText(a.author || S.author) } : {}) });
    const ref = ctx.register(dict);
    page.node.addAnnot(ref);
    if (T) T.widget(dict, page, 'Annot', { Alt: PDFHexString.fromText(a.comment || (text ? `${what}: ${text}` : what)) });
    threadAnnots(ctx, page, ref, rect, a, T);
    if (!tabbed.has(page)) { page.node.set(PDFName.of('Tabs'), PDFName.of('S')); tabbed.add(page); }
  }
}
/* Antworten und Status (js/kommentare.js) wie in Acrobat: je Antwort eine Text-Anmerkung mit /IRT auf den Kommentar
   und /RT /R, der Status als Text-Anmerkung mit /StateModel (Review) und /State. Erscheinungsbild leer (unsichtbar,
   die Notiz selbst steht schon auf der Seite), Druck-Flag gesetzt und nicht versteckt – so bleibt PDF/A erfüllt. */
function threadAnnots(ctx, page, parent, rect, a, T) {
  if (!Kommentare.hasThread(a)) return;
  const ap = ctx.register(ctx.stream('', { Type: 'XObject', Subtype: 'Form', BBox: rect }));
  const add = (contents, by, t, extra = {}) => {
    const dict = ctx.obj({ Type: 'Annot', Subtype: 'Text', Rect: rect, F: 4, Name: 'Comment', IRT: parent, RT: 'R', Contents: PDFHexString.fromText(contents),
      AP: ctx.obj({ N: ap }), ...(by ? { T: PDFHexString.fromText(by) } : {}), ...(t ? { M: PDFString.of(Kommentare.pdfDate(t)) } : {}), ...extra });
    page.node.addAnnot(ctx.register(dict));
    if (T) T.widget(dict, page, 'Annot', { Alt: PDFHexString.fromText(contents) });
  };
  for (const r of a.replies || []) add(r.text, r.by, r.t);
  if (a.state) add(`Status: ${Kommentare.label(a.state)}`, a.stateBy, a.stateT, { StateModel: PDFString.of('Review'), State: PDFString.of(a.state) });
}
// Notiz mit Verlauf: zusätzlich als Kommentar (Text-Anmerkung) über dem Notizzettel, damit Acrobat Antworten und Status zuordnen kann
function addNoteThreads(out, list, T) {
  const ctx = out.context;
  for (const { page, rect, a } of list) {
    const ap = ctx.register(ctx.stream('', { Type: 'XObject', Subtype: 'Form', BBox: rect }));
    const dict = ctx.obj({ Type: 'Annot', Subtype: 'Text', Rect: rect, F: 4, Name: 'Comment', Contents: PDFHexString.fromText(a.text || 'Notiz'), AP: ctx.obj({ N: ap }),
      ...(a.by ? { T: PDFHexString.fromText(a.by) } : {}) });
    const ref = ctx.register(dict); page.node.addAnnot(ref);
    if (T) T.widget(dict, page, 'Annot', { Alt: PDFHexString.fromText('Notiz: ' + (a.text || '')) });
    threadAnnots(ctx, page, ref, rect, a, T);
  }
}
// beA (ERVB 2025): aus übernommenen Seiten Anhänge, Medien, JavaScript- und Startbefehle entfernen (Links und Formularfelder bleiben)
function beaClean(out, page) {
  const ctx = out.context, N = PDFName.of, arr = page.node.Annots(); page.node.delete(N('AA'));
  if (!arr) return;
  const bad = new Set(['FileAttachment', 'RichMedia', 'Sound', 'Movie', 'Screen', '3D']), badAct = /^\/(JavaScript|Launch|ImportData|Rendition|Movie|Sound)$/;
  for (let k = arr.size() - 1; k >= 0; k--) {
    const dict = ctx.lookup(arr.get(k)); if (!(dict instanceof PDFLib.PDFDict)) continue;
    if (bad.has(String(dict.get(N('Subtype')) || '').slice(1))) { arr.remove(k); continue; }
    dict.delete(N('AA'));
    const act = dict.lookup(N('A')); if (act instanceof PDFLib.PDFDict && badAct.test(String(act.get(N('S'))))) dict.delete(N('A'));
  }
}
// „Dokument bereinigen“ (wie „Bereinigen“ in Acrobat Pro): zusätzlich zu beaClean alle Anmerkungen der Vorlage außer Links
// (Kommentare, Notizen, Markierungen, Formular-Widgets) sowie Seiten-Metadaten, Programmdaten (PieceInfo) und Vorschaubilder entfernen
function deepClean(out, page) {
  beaClean(out, page);
  const ctx = out.context, N = PDFName.of;
  for (const k of ['Metadata', 'PieceInfo', 'Thumb', 'LastModified']) page.node.delete(N(k));
  const arr = page.node.Annots(); if (!arr) return;
  for (let k = arr.size() - 1; k >= 0; k--) { const d = ctx.lookup(arr.get(k)); if (!(d instanceof PDFLib.PDFDict) || String(d.get(N('Subtype'))) !== '/Link') arr.remove(k); }
}
// Beschriftung des Felds in der Bearbeitungsansicht: Art, Name, Auswahlwerte, Pflichtfeld
function fieldLabel(a) {
  const ico = { date: '📅 ', multi: '¶ ', select: '▾ ', number: '# ', amount: '€ ', email: '@ ', iban: 'IBAN ', plz: 'PLZ ' }[a.ftype] || '';
  const tail = a.ftype === 'select' && a.opts?.length ? ` (${a.opts.join(' | ')})` : a.ftype === 'radio' ? `: ${a.val}` : a.calc ? ` = ${a.calc}` : '';
  return ico + a.name + tail + (a.req ? ' *' : '');
}
// Auswahlliste: Einträge abfragen (durch Komma oder Semikolon getrennt)
function fieldOpts(a) {
  const v = prompt('Einträge der Auswahlliste, durch Komma getrennt (z. B. Herr, Frau, Divers):', (a.opts || []).join(', '));
  if (v == null) return false;
  const o = [...new Set(v.split(/[,;]/).map(s => s.trim().slice(0, 80)).filter(Boolean))];
  if (!o.length) return false;
  a.opts = o; return true;
}
// Neues Formularfeld fertigstellen: Klick ohne Ziehen → Standardgröße; Name aus der Beschriftung links daneben
function fieldDone(p, a) {
  const ar = (p.w && p.h) ? p.w / p.h : 0.707;
  if (a.ftype === 'radio') return radioDone(p, a, ar);
  if (a.ftype === 'check') { const s = Math.max(a.w, a.h * (1 / ar), 0.022); a.w = s; a.h = s * ar; }
  else if (a.w < 0.02 || a.h < 0.008) { a.w = ['date', 'plz', 'number', 'amount'].includes(a.ftype) ? 0.16 : 0.32; a.h = a.ftype === 'multi' ? 0.08 : 0.026; a.y = Math.max(0, a.y - a.h / 2); }
  a.x = Math.min(a.x, 1 - a.w); a.y = Math.min(a.y, 1 - a.h);
  if (!a.name) {
    const words = p.ocr?.words || p.nwords || [], cy = a.y + a.h / 2;
    const left = words.filter(w => Math.abs(w.y + w.h / 2 - cy) < Math.max(a.h, w.h) * 0.7 && w.x + w.w <= a.x + 0.01 && a.x - (w.x + w.w) < 0.3).sort((m, n) => m.x - n.x);
    const above = words.filter(w => w.y + w.h <= a.y + 0.005 && a.y - (w.y + w.h) < 0.03 && w.x < a.x + a.w && w.x + w.w > a.x).sort((m, n) => m.x - n.x);
    const right = words.filter(w => Math.abs(w.y + w.h / 2 - cy) < Math.max(a.h, w.h) * 0.7 && w.x >= a.x + a.w - 0.01 && w.x - (a.x + a.w) < 0.05).sort((m, n) => m.x - n.x);
    const pick = a.ftype === 'check' ? (right.length ? right.slice(0, 4) : left.slice(-4)) : (left.length ? left.slice(-4) : above.slice(0, 4));   // Ankreuzfeld: Beschriftung meist rechts
    const label = pick.map(w => w.t).join(' ').replace(/[:_.…]+$/, '').trim();
    const n = p.annots.filter(x => x.type === 'field').length;
    a.name = label.slice(0, 40) || ({ text: 'Textfeld', multi: 'Text', date: 'Datum', check: 'Ankreuzfeld', select: 'Auswahl', number: 'Zahl', amount: 'Betrag', email: 'E-Mail', iban: 'IBAN', plz: 'PLZ' }[a.ftype] + ' ' + n);
  }
  if (a.calc) { const err = calcCheck(a.calc); if (err) { state.dirty = true; state.annSel = a.id; status(`Formularfeld „${a.name}“ angelegt. ${err} – bitte unter „Berechnung“ korrigieren.`); return; } }
  if (a.ftype === 'select' && !a.opts?.length && !fieldOpts(a)) a.opts = ['Ja', 'Nein'];
  state.dirty = true; state.annSel = a.id;
  status(`Formularfeld „${a.name}“ angelegt – Doppelklick zum Umbenennen. Beim Speichern wird es ein ausfüllbares Feld.`);
}
// Optionsfeld (Radiobutton): Felder mit gleichem Namen bilden eine Gruppe, von der nur eine Option gewählt werden kann.
// Gruppenname: Eingabefeld „Name“ oder die letzte Gruppe auf dieser Seite; Wert der Option: Beschriftung rechts daneben.
function radioDone(p, a, ar) {
  const s = Math.max(a.w, a.h * (1 / ar), 0.022); a.w = s; a.h = s * ar;
  a.x = Math.min(a.x, 1 - a.w); a.y = Math.min(a.y, 1 - a.h);
  const others = p.annots.filter(x => x.type === 'field' && x.ftype === 'radio' && x !== a), prev = others[others.length - 1];
  if (!a.name) a.name = prev?.name || 'Auswahl ' + (others.length + 1);
  const words = p.ocr?.words || p.nwords || [], cy = a.y + a.h / 2;
  const right = words.filter(w => Math.abs(w.y + w.h / 2 - cy) < Math.max(a.h, w.h) * 0.7 && w.x >= a.x + a.w - 0.01 && w.x - (a.x + a.w) < 0.05).sort((m, n) => m.x - n.x);
  const same = others.filter(x => x.name === a.name).map(x => x.val);
  let v = right.slice(0, 3).map(w => w.t).join(' ').replace(/[:_.…]+$/, '').trim().slice(0, 40) || 'Option ' + (same.length + 1);
  while (same.includes(v)) v += ' 2';
  a.val = v; if (prev?.name === a.name && prev.req) a.req = true;
  state.dirty = true; state.annSel = a.id;
  status(`Option „${a.val}“ der Gruppe „${a.name}“ angelegt – weitere Optionen daneben setzen. Doppelklick ändert Wert und Gruppe.`);
}
// Erkannte Wörter zu Zeilen in Lesereihenfolge gruppieren (Reihenfolge der Texterkennung beibehalten)
function textLines(words) {
  const lines = []; let cur = null;
  for (const w of words) {
    const cy = w.y + w.h / 2;
    if (cur && w.x >= cur.right - 0.015 && Math.abs(cy - cur.cy) < Math.max(cur.h, w.h) * 0.6) { cur.words.push(w); cur.right = w.x + w.w; }
    else lines.push(cur = { words: [w], cy, h: w.h, right: w.x + w.w });
  }
  return lines.map(l => l.words);
}

/* Worker-Pool (bis zu 4 Worker, erst bei Bedarf gestartet): Auftrag an den am wenigsten belegten Worker, Antwort mit derselben id.
   ok() = falsch ohne Worker-/OffscreenCanvas-Unterstützung – dann rechnet der Aufrufer im Hauptprogramm. */
function workerPool(url, max = 4) {
  let ws = null, seq = 0, dead = false; const wait = new Map(), busy = new Map();
  const can = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
  function start() {
    if (ws || !can()) return ws;
    const n = Math.max(1, Math.min(max, (navigator.hardwareConcurrency || 2) - 1));
    try {
      ws = Array.from({ length: n }, () => { const w = new Worker(url); busy.set(w, 0);
        w.onmessage = e => { const j = wait.get(e.data.id); if (!j) return; wait.delete(e.data.id); busy.set(w, busy.get(w) - 1); j(e.data); };
        w.onerror = () => { dead = true; for (const [id, j] of wait) j({ id, error: 'worker' }); wait.clear(); };   // z. B. Skript nicht ladbar: ab jetzt ohne Worker
        return w; });
    } catch { ws = null; }
    return ws;
  }
  // msg ohne id; transfer(msg) → zu übertragende Objekte (ImageBitmap). Nur nach ok() aufrufen.
  function post(msg, transfer) {
    const id = ++seq, w = ws.reduce((a, b) => busy.get(a) <= busy.get(b) ? a : b);
    busy.set(w, busy.get(w) + 1);
    return new Promise(res => { wait.set(id, res); w.postMessage({ ...msg, id }, transfer(msg)); });
  }
  return { ok: () => !dead && !!start(), post, size: () => (start() || []).length };
}
/* Scanseiten beim Speichern parallel zerlegen (js/compactw.js): je Seite ein Auftrag; ohne Worker-Unterstützung
   oder bei Fehlern wie bisher im Hauptprogramm. Liefert dasselbe wie Imaging.compactLayers (bg als Canvas). */
const compactPool = (() => {
  const pool = workerPool('js/compactw.js');
  async function run(c, ms, bs) {
    if (pool.ok()) {
      try {
        const r = await pool.post({ bmp: await createImageBitmap(c), ms, bs }, m => [m.bmp]);
        if (!r.error) {
          let bg = null;
          if (r.bg) { bg = Imaging.canvas(r.bg.width, r.bg.height); bg.getContext('2d').drawImage(r.bg, 0, 0); r.bg.close?.(); }
          return { w: r.w, h: r.h, bits: r.bits, color: r.color, inkShare: r.inkShare, bg };
        }
        console.warn('Kompakt-Worker:', r.error);
      } catch (e) { console.warn('Kompakt-Worker:', e); }
    }
    return Imaging.compactLayers(c, ms, bs);
  }
  return { run };
})();
/* Link-Ziele und Verweise einer kopierten Seite (/Dest, /A /D, /P) zeigen auf die Quellseite – pdf-lib kopiert sie als eigenes, verwaistes
   Seitenobjekt mit vollem Inhalt. Eine geschwärzte oder nicht mitgespeicherte Seite stünde so im Klartext in der Datei (Prüfung 30.10.2026).
   Darum: Link-Ziele auf die Seiten der Ausgabe umbiegen, danach alles entfernen, was vom Dokument aus nicht mehr erreichbar ist. */
function linkDest(annot) {
  const L = PDFLib; if (!(annot instanceof L.PDFDict)) return null;
  let dest = annot.lookup(L.PDFName.of('Dest'));
  if (!dest) { const a = annot.lookup(L.PDFName.of('A')); if (a instanceof L.PDFDict && a.lookup(L.PDFName.of('S')) === L.PDFName.of('GoTo')) dest = a.lookup(L.PDFName.of('D')); }
  return dest instanceof L.PDFArray && dest.size() ? dest : null;
}
/* Beim Neuaufbau erhalten, was sonst nur im Quelldokument steht: Seitenbezeichnungen, benannte Sprungziele, Ebenen, XMP, Struktur-Tags.
   Tags nur, wenn das ganze Dokument unverändert aufgebaut wird: Fehlende Seiten ließen Verweise ins Leere zeigen. */
const samePageSet = (pages, d) => pages.length === d.js?.numPages && new Set(pages.map(p => p.pageIdx)).size === pages.length && pages.every(p => p.kind === 'pdf' && state.docs[p.docIdx] === d);
async function keepStructure(out, pages, { placed, copiers, pdfa, clean, bea, rasterOf, docProps }) {
  const L = PDFLib, N = L.PDFName.of, ctx = out.context, cat = out.catalog;
  const ids = [...new Set(pages.filter(p => p.kind === 'pdf').map(p => p.docIdx))]; if (!ids.length) return;
  const docs = ids.map(i => [i, state.docs[i]]);
  // Geschwärzte Begriffe dürfen auch nicht über Seitenbezeichnungen, Sprungziel-Namen oder Link-Adressen herauskommen (Lücke S44)
  const red = redactedTokens(pages);
  if (red.size) for (const pg of out.getPages()) {
    const an = pg.node.lookup(N('Annots')); if (!(an instanceof L.PDFArray)) continue;
    for (let k = an.size() - 1; k >= 0; k--) {
      const a = an.lookup(k); if (!(a instanceof L.PDFDict)) continue;
      const act = a.lookup(N('A')), txt = o => o?.decodeText ? o.decodeText() : o instanceof L.PDFName ? o.decodeText?.() ?? String(o).slice(1) : '';
      const vals = [txt(a.lookup(N('Dest'))), txt(a.lookup(N('Contents'))), act instanceof L.PDFDict ? txt(act.lookup(N('URI'))) + ' ' + txt(act.lookup(N('D'))) + ' ' + txt(act.lookup(N('F'))) : ''];
      if (vals.some(v => leaks(v, red))) an.remove(k);
    }
  }
  // Seitenbezeichnungen: je Seite als Text, damit sie auch nach dem Umsortieren oder Zusammenfügen stimmen
  if (out.getPageCount() === pages.length) {
    const labels = new Map(); for (const [i, d] of docs) { const l = await d.js.getPageLabels().catch(() => null); if (l) labels.set(i, l); }
    if (labels.size) {
      const nums = []; pages.forEach((p, k) => { const t = p.kind === 'pdf' ? labels.get(p.docIdx)?.[p.pageIdx] : null; nums.push(k, ctx.obj({ P: L.PDFHexString.fromText(t && !leaks(t, red) ? t : String(k + 1)) })); });
      cat.set(N('PageLabels'), ctx.obj({ Nums: nums }));
    }
  }
  if (clean || bea) return;
  // Benannte Sprungziele: Links in den kopierten Seiten verweisen weiter über den Namen. Bei gleichen Namen gilt die erste Datei.
  const dests = ctx.obj({});
  for (const [i, d] of docs) {
    // pdf.js listet Ziele aus /Dests nicht zuverlässig auf, deshalb die Namen selbst lesen und jedes Ziel einzeln auflösen
    const names = new Set(Object.keys(await d.js.getDestinations().catch(() => null) || {})), lib = await libFor(d);
    const old = lib.catalog.lookup(N('Dests')); if (old instanceof L.PDFDict) for (const k of old.keys()) names.add(k.decodeText());
    const walk = (t, depth = 0) => {
      if (!(t instanceof L.PDFDict) || depth > 30) return;
      const ns = t.lookup(N('Names')); if (ns instanceof L.PDFArray) for (let k = 0; k < ns.size(); k += 2) { const v = ns.lookup(k); if (v?.decodeText) names.add(v.decodeText()); }
      const ks = t.lookup(N('Kids')); if (ks instanceof L.PDFArray) for (let k = 0; k < ks.size(); k++) walk(ks.lookup(k), depth + 1);
    };
    const nt = lib.catalog.lookup(N('Names')); if (nt instanceof L.PDFDict) walk(nt.lookup(N('Dests')));
    for (const name of names) {
      const a = await d.js.getDestination(name).catch(() => null);
      if (!Array.isArray(a) || dests.has(N(name)) || leaks(name, red)) continue;   // S44
      const idx = typeof a[0] === 'number' ? a[0] : await d.js.getPageIndex(a[0]).catch(() => -1), to = placed.get(`${i}:${idx}`); if (!to) continue;
      dests.set(N(name), ctx.obj([to.ref, N(a[1]?.name || 'Fit'), ...a.slice(2).map(v => v == null ? L.PDFNull : ctx.obj(v))]));
    }
  }
  if (dests.keys().length) cat.set(N('Dests'), ctx.register(dests));
  if (pdfa) return;
  // Ebenen: nur aus Quelldateien, deren Seiten nicht zu Bildern werden
  const merged = { OCGs: [], Order: [], ON: [], OFF: [] }; let base = null;
  for (const [i] of docs) {
    const c = copiers.get(i); if (!c || pages.some(p => p.docIdx === i && rasterOf(p))) continue;
    const oc = c.lib.catalog.lookup(N('OCProperties')); if (!(oc instanceof L.PDFDict)) continue;
    const co = c.copier.copy(oc), D = co.lookup(N('D')), arr = (o, k) => { const a = o?.lookup?.(N(k)); return a instanceof L.PDFArray ? a.asArray() : []; };
    merged.OCGs.push(...arr(co, 'OCGs')); merged.Order.push(...arr(D, 'Order')); merged.ON.push(...arr(D, 'ON')); merged.OFF.push(...arr(D, 'OFF'));
    base ||= { co, D };
  }
  if (base) {
    for (const k of ['Order', 'ON', 'OFF']) if (merged[k].length) base.D.set(N(k), ctx.obj(merged[k])); else base.D.delete(N(k));
    base.co.set(N('OCGs'), ctx.obj(merged.OCGs)); cat.set(N('OCProperties'), ctx.register(base.co));
  }
  if (docs.length !== 1) return;
  const [i, d] = docs[0], c = copiers.get(i); if (!c) return;
  // XMP: PDF/A- und PDF/UA-Angaben stimmen nach dem Neuaufbau nicht mehr, solche Metadaten bleiben weg
  const meta = c.lib.catalog.lookup(N('Metadata'));
  if (meta instanceof L.PDFStream && !docProps) {
    const xml = new TextDecoder().decode(meta instanceof L.PDFRawStream ? L.decodePDFRawStream(meta).decode() : meta.getContents());
    if (!/pdfa(?:id|Extension)|pdfuaid/.test(xml)) {
      const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
      const x = xml.replace(/(xmp:(?:ModifyDate|MetadataDate)\s*=\s*")[^"]*/g, `$1${now}`).replace(/(<xmp:(?:ModifyDate|MetadataDate)>)[^<]*/g, `$1${now}`);
      cat.set(N('Metadata'), ctx.register(ctx.stream(new TextEncoder().encode(x), { Type: 'Metadata', Subtype: 'XML' })));
    }
  }
  // Struktur-Tags
  const root = c.lib.catalog.lookup(N('StructTreeRoot'));
  if (root instanceof L.PDFDict && samePageSet(pages, d) && !pages.some(rasterOf)) {
    cat.set(N('StructTreeRoot'), ctx.register(c.copier.copy(root)));
    const mi = c.lib.catalog.lookup(N('MarkInfo')); if (mi) cat.set(N('MarkInfo'), c.copier.copy(mi));
  }
}
async function retargetLinks(linked, placed) {
  const L = PDFLib, index = new Map();
  for (const { p, page } of linked) {
    try {
      const lib = await libFor(state.docs[p.docIdx]);
      if (!index.has(lib)) index.set(lib, new Map(lib.getPages().map((q, i) => [q.ref.tag, i])));
      const sa = lib.getPages()[p.pageIdx]?.node.Annots(), da = page.node.Annots();
      if (!sa || !da || sa.size() !== da.size()) continue;   // z. B. „Bereinigen“ hat Anmerkungen entfernt
      for (let k = 0; k < sa.size(); k++) {
        const sd = linkDest(sa.lookup(k)), dd = linkDest(da.lookup(k)), t = sd?.get(0);
        if (!dd || !(t instanceof L.PDFRef)) continue;
        const to = placed.get(`${p.docIdx}:${index.get(lib).get(t.tag)}`);
        if (to) dd.set(0, to.ref);
      }
    } catch (e) { noteError(e, 'Link-Ziele'); }
  }
}
function pruneOrphans(out) {
  const L = PDFLib, ctx = out.context, tree = new Set(out.getPages().map(p => p.ref.tag)), T = L.PDFName.of('Type'), PG = L.PDFName.of('Page');
  const orphan = r => { if (tree.has(r.tag)) return false; const o = ctx.lookup(r); return o instanceof L.PDFDict && o.get(T) === PG; };
  const seen = new Set(), todo = [];
  const see = r => { if (!seen.has(r.tag)) { seen.add(r.tag); todo.push(ctx.lookup(r)); } };
  const ti = ctx.trailerInfo;
  for (const v of [ti.Root, ti.Info, ti.Encrypt, ti.ID]) { if (v instanceof L.PDFRef) see(v); else if (v) todo.push(v); }
  while (todo.length) {
    let o = todo.pop();
    if (o instanceof L.PDFStream) o = o.dict;
    if (o instanceof L.PDFDict) {
      for (const [k, v] of o.entries()) {
        if (v instanceof L.PDFRef) { if (orphan(v)) o.delete(k); else see(v); }
        else if (v instanceof L.PDFDict || v instanceof L.PDFArray) todo.push(v);
      }
    } else if (o instanceof L.PDFArray) {
      for (let i = 0; i < o.size(); i++) {
        const v = o.get(i);
        if (v instanceof L.PDFRef) { if (orphan(v)) o.set(i, L.PDFNull); else see(v); }
        else if (v instanceof L.PDFDict || v instanceof L.PDFArray) todo.push(v);
      }
    }
  }
  for (const [r] of ctx.enumerateIndirectObjects()) if (!seen.has(r.tag)) ctx.delete(r);
}
async function buildPdf(pages, meta, { pdfa = false, bea = false, onPage, size = 'balanced', pageNumbers = 'none', watermark = '', noOcr = false,
  header = '', footer = '', bates = null, docName = '', date = '', bookmarks = true, letterhead: lhBytes = null, clean = false, trim = false, a4 = false, files = null, gray = false, invert = false, flat = false, romanFront = 0 } = {}) {
  // Nacheinander statt gleichzeitig: GRAY und lastTagStats sind global – eine parallel laufende Sicherung (Absturzschutz)
  // würde sonst eine Graustufen-PDF teilweise farbig machen oder den Barrierefreiheits-Bericht verfälschen
  const args = arguments, prev = buildPdf.queue;
  let done; buildPdf.queue = new Promise(r => { done = r; }); buildPdf.active = (buildPdf.active || 0) + 1;
  try {
    await prev;
    GRAY = gray;
    await flushForms();   // letzte Formulareingabe nicht verlieren (wird sonst erst nach 600 ms übernommen)
    return await buildPdfInner(...args);
  } finally { GRAY = false; buildPdf.active--; done(); }
}
buildPdf.queue = Promise.resolve();
async function buildPdfInner(pages, meta, { pdfa = false, bea = false, onPage, size = 'balanced', pageNumbers = 'none', watermark = '', noOcr = false,
  header = '', footer = '', bates = null, docName = '', date = '', bookmarks = true, letterhead: lhBytes = null, clean = false, trim = false, a4 = false, files = null, gray = false, invert = false, flat = false, romanFront = 0, memo = false, pnFmt = '', pnStart = 1, pnSkipFirst = false, wmPos = 'diag', wmOpacity = 0.18, wmColor = 'rot' } = {}) {
  const preset = SIZES[size] || SIZES.balanced, stamps = { pageNumbers, pnFmt, pnStart, pnSkipFirst, wmPos, wmOpacity, wmColor, watermark: (watermark || '').trim(), header, footer, bates, docName, date };
  const hasStamps = hasStamp(stamps);
  const out = await PDFDocument.create({ updateMetadata: false });
  out.registerFontkit(await loadFontkit());
  const font = await out.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true });
  const charset = new Set(font.getCharacterSet());
  let glf = null;   // Platzhalterschrift für Zeichen ohne Glyphe (einmal je Dokument)
  const safe = s => [...s].filter(ch => charset.has(ch.codePointAt(0))).join('');
  stamps.watermark = safe(stamps.watermark); stamps.safe = safe;
  const T = pdfa ? makeTagger(out) : null;   // barrierefrei (PDF/UA-1) zusammen mit PDF/A
  const fieldQ = [], linkQ = [], hlQ = [], noteQ = [];   // Formularfelder und Links: nach den Seiten als echte PDF-Objekte anlegen
  const heads = [];   // erkannte Überschriften (barrierefrei): werden Lesezeichen, wenn das Dokument keine eigenen hat
  lastTagStats = { h: 0, table: 0, list: 0, fig: 0 };
  const isRunning = T ? await runningCheck(pages) : () => false;
  const tagged = async (kind, fn, extra) => { if (T) kind === 'Artifact' ? T.artifact() : T.open(kind, extra); await fn(); if (T) T.close(); };
  // weitere Schriftschnitte (Serif, fett, kursiv …) nur bei Bedarf einbetten
  const fontsUsed = {};
  const fontFor = async a => {
    const txt = String(a.text || ''); ofontCheck(a);
    if (a.ofont && ORIG_FONTS.has(a.ofont)) {
      if (!fontsUsed[a.ofont]) { try { const f = await out.embedFont(ORIG_FONTS.get(a.ofont), { subset: false })   /* schon verkleinert – unverändert einbetten (erneutes Verkleinern kann fremde Schriften beschädigen) */, cs = new Set(f.getCharacterSet()); fontsUsed[a.ofont] = { f, cs, safe: t => [...t].filter(ch => cs.has(ch.codePointAt(0))).join('') }; } catch { fontsUsed[a.ofont] = { bad: true }; } }
      const o = fontsUsed[a.ofont]; if (!o.bad && [...txt].every(ch => /\s/.test(ch) || o.cs.has(ch.codePointAt(0)))) return o;
    }
    const fam = fontCovers(fontFam(a), txt) ? fontFam(a) : FONT_BASE[fontFam(a)];
    const path = fontPath(a, fam); if (path === 'vendor/DejaVuSans.ttf') return { f: font, safe };
    if (!fontsUsed[path]) { const f = await out.embedFont(await asset('font:' + path, path), { subset: true }), cs = new Set(f.getCharacterSet()); fontsUsed[path] = { f, safe: t => [...t].filter(ch => cs.has(ch.codePointAt(0))).join('') }; }
    return fontsUsed[path];
  };

  const rasterOf = p => p.kind === 'image' || p.annots.some(a => a.type === 'rd' || a.type === 'wo') || pdfa || preset.rasterAll || gray || flat ||
    (p.rotation !== 0 && (p.annots.length > 0 || !!p.ocr || hasStamps));
  /* Unveränderte PDF-Seiten je Quelldokument in einem Durchgang kopieren: gemeinsame Schriften und Bilder werden dabei nur einmal
     übernommen – bei Hunderten Seiten viel schneller und die Datei bleibt klein (Seite für Seite kopiert jede Seite ihre Schriften neu) */
  const preCopied = new Map();
  // Ein Kopierer je Quelldatei: Struktur-Tags und Ebenen verweisen danach auf genau die kopierten Seiten und Objekte (keepStructure)
  const copiers = new Map();
  const copyPage = async (docIdx, pageIdx) => {
    const lib = await libFor(state.docs[docIdx]);
    let c = copiers.get(docIdx);
    if (!c) { await lib.flush(); c = { lib, copier: PDFLib.PDFObjectCopier.for(lib.context, out.context), pages: lib.getPages() }; copiers.set(docIdx, c); }
    const src = c.pages[pageIdx], node = c.copier.copy(src.node), ref = out.context.register(node);
    if (!c.copier.traversedObjects.has(src.ref)) c.copier.traversedObjects.set(src.ref, ref);
    return PDFLib.PDFPage.of(node, ref, out);
  };
  {
    const byDoc = new Map();
    for (const p of pages) {
      if (p.kind !== 'pdf' || rasterOf(p)) continue;
      const g = byDoc.get(p.docIdx) || byDoc.set(p.docIdx, { idx: [], ps: [], seen: new Set() }).get(p.docIdx);
      if (g.seen.has(p.pageIdx)) continue;   // doppelte Seite: einzeln kopieren (sonst zweimal dasselbe Seitenobjekt)
      g.seen.add(p.pageIdx); g.idx.push(p.pageIdx); g.ps.push(p);
    }
    for (const [docIdx, g] of byDoc) {
      if (g.idx.length < 2) continue;
      for (const [k, p] of g.ps.entries()) preCopied.set(p, await copyPage(docIdx, g.idx[k]));
    }
  }

  const compactOf = p => p.kind === 'image' && S.compact && !memo && size !== 'original' && effMode(p) !== 'original' && !p.lowRes;
  const layerArgs = c => { const small = size === 'small', pxPerIn = c.width / A4W_IN; return [Math.min(2.5, (small ? 240 : 300) / pxPerIn), Math.min(1, (small ? 72 : 100) / pxPerIn)]; };
  const ahead = new Map(), AHEAD = 6;
  const prefetch = from => {
    for (let k = from; k < Math.min(pages.length, from + AHEAD); k++) {
      const q = pages[k];
      if (ahead.has(q) || !compactOf(q) || gray || q.annots.some(a => a.type === 'rd' || a.type === 'wo') || !q.processed) continue;
      ahead.set(q, compactPool.run(q.processed, ...layerArgs(q.processed)));
    }
  };

  const placed = new Map(), linked = [];   // Quellseite → Seite der Ausgabe (für Link-Ziele)
  for (const [i, p] of pages.entries()) {
    onPage ? onPage(i) : status(`Erzeuge Seite ${i + 1} von ${pages.length} …`, i / pages.length);
    prefetch(i);
    const cover = p.annots.filter(a => a.type === 'rd' || a.type === 'wo');
    const raster = rasterOf(p);
    let page, W, H, ox = 0, oy = 0, words = null, figSrc = null;
    if (raster) {
      // Als Bild übernommene PDF-Seiten brauchen eine Textebene: vorhandenen Text übernehmen, sonst OCR
      if (p.kind === 'pdf' && !p.ocr) {
        if (p.native !== false) { const nw = await nativeWords(p); if (nw?.length) words = nw; }   // auch noch nicht angezeigte Seiten (Stapel)
        if (!words && !noOcr && !flat) { try { await ocrPage(p); } catch (e) { console.warn(e); } }
      }
      // Abdeckung ohne Text: immer erkennen – sonst greift der Fälschungsschutz (Urkunde/Kontoauszug/Nachweis) bei Scans nicht
      if (!words && !p.ocr && cover.some(a => a.type === 'wo')) { try { await ocrPage(p); } catch (e) { console.warn(e); } }
      // Scans kompakt (MRC): Schrift als scharfe 1-Bit-Ebene, Hintergrund nur bei Bedarf – sonst klassisch als JPEG
      // Kompakt (1-Bit-Schrift) nur bei ausreichender Auflösung – sehr kleine Fotos würden klumpig
      const compact = compactOf(p);
      let c = p.kind === 'image' ? (compact ? p.processed : scaleToDpi(p.processed, preset.dpi, imgPageW(p) / 72)) : await renderPdf(p, preset.dpi);
      if (gray) { const k = Imaging.canvas(c.width, c.height); k.getContext('2d').drawImage(c, 0, 0); c = grayCanvas(k); }
      if (cover.length) {
        const k = Imaging.canvas(c.width, c.height), x = k.getContext('2d');
        x.drawImage(c, 0, 0);
        for (const a of cover) { x.fillStyle = a.type === 'rd' ? '#000' : a.fill || '#fff'; x.fillRect(a.x * c.width - 1, a.y * c.height - 1, a.w * c.width + 2, a.h * c.height + 2); if (a.type === 'rd' && a.label) window.Schwaerzen?.drawLabel(x, a, c.width, c.height, { scale: c.width / 595 }); }
        protMarkCanvas(x, p, c.width, c.height, c.width / 595);   // Kontoauszug/Urkunde: Änderungen rot markiert + Vermerk
        c = k;
      }
      figSrc = c;   // für beschriebene Abbildungen (barrierefrei)
      if (p.kind === 'image') {
        W = imgPageW(p); H = W * c.height / c.width;
        if (!p.physW && Math.abs(H / 841.89 - 1) < 0.04) H = 841.89; // A4 glätten
      } else { W = p.ptW || c.width * 72 / preset.dpi; H = p.ptH || c.height * 72 / preset.dpi; }
      page = out.addPage([W, H]);
      T?.page(page);
      T?.artifact();   // das Scanbild selbst ist Artefakt – der Inhalt steckt in der getaggten Textebene
      if (compact) {
        const small = size === 'small', pxPerIn = c.width / A4W_IN;
        // Maske mindestens in Druckauflösung: kleine Handyfotos werden weich hochgerechnet, dann erst in Schwarz/Weiß – glatte statt klumpiger Buchstaben
        const pre = ahead.get(p); ahead.delete(p);
        const L = pre && c === p.processed ? await pre : Imaging.compactLayers(c, Math.min(2.5, (small ? 240 : 300) / pxPerIn), Math.min(1, (small ? 72 : 100) / pxPerIn));
        if (L.bg) page.drawImage(await embedCanvas(out, L.bg, small ? 0.4 : 0.5), { x: 0, y: 0, width: W, height: H });
        if (L.inkShare > 0) {
          const ctx = out.context;
          const xo = ctx.register(ctx.flateStream(L.bits, { Type: 'XObject', Subtype: 'Image', Width: L.w, Height: L.h, ImageMask: true, BitsPerComponent: 1, Decode: [1, 0] }));
          const name = page.node.newXObject('Ink', xo);
          page.pushOperators(pushGraphicsState(), setFillingRgbColor(...L.color), concatTransformationMatrix(W, 0, 0, H, 0, 0), drawObject(name), popGraphicsState());
        }
      } else if (memo && p.kind === 'image' && p.processed && !gray && !cover.length) {
        let j = memoJpg.get(p.processed);
        if (!j) { j = await canvasToJpeg(c, preset.q); if (isJpeg(j)) memoJpg.set(p.processed, j); }
        page.drawImage(isJpeg(j) ? await out.embedJpg(j) : await embedCanvas(out, c, preset.q), { x: 0, y: 0, width: W, height: H });
      } else {
        page.drawImage(await embedCanvas(out, c, preset.q), { x: 0, y: 0, width: W, height: H });
      }
      T?.close();
      words = (p.ocr?.words || words || []).filter(w => !cover.some(a => overlaps(a, w)));
    } else {
      const d = state.docs[p.docIdx];
      page = preCopied.get(p); preCopied.delete(p);
      if (!page) page = await copyPage(p.docIdx, p.pageIdx);
      out.addPage(page);
      if (clean) deepClean(out, page); else if (bea) beaClean(out, page);
      T?.page(page);
      page.setRotation(degrees(p.rotation));
      const mb = page.getCropBox(); W = mb.width; H = mb.height; ox = mb.x; oy = mb.y;   // sichtbarer Bereich – Ansicht und Eingaben beziehen sich darauf
      if (!p.native && !p.hasText) words = p.ocr?.words;   // kurzer vorhandener Text bekäme sonst eine zweite, unsichtbare Textebene
    }
    if (p.kind === 'pdf') { const k = `${p.docIdx}:${p.pageIdx}`; if (!placed.has(k)) placed.set(k, page); if (!raster) linked.push({ p, page }); }
    /* Barrierefrei: vom Nutzer beschriebene Abbildungen (Dialog „Bilder beschreiben“) als Figure mit Alternativtext – der Bildausschnitt
       liegt deckungsgleich über dem Seitenbild und steht in der Lesereihenfolge dort, wo er auf der Seite steht. */
    const figs = T && figSrc ? (p.figs || []).filter(f => !f.deco && f.alt?.trim()).sort((a, b) => a.y - b.y) : [];
    const emitFigs = async upto => {
      while (figs.length && figs[0].y <= upto) {
        const f = figs.shift(), sw = Math.max(1, Math.round(f.w * figSrc.width)), sh = Math.max(1, Math.round(f.h * figSrc.height));
        const k = Imaging.canvas(sw, sh); k.getContext('2d').drawImage(figSrc, Math.round(f.x * figSrc.width), Math.round(f.y * figSrc.height), sw, sh, 0, 0, sw, sh);
        const img = await embedCanvas(out, k, preset.q);
        T.open('Figure', { Alt: PDFHexString.fromText(f.alt.trim()), A: out.context.obj({ O: 'Layout', BBox: [f.x * W, H - (f.y + f.h) * H, (f.x + f.w) * W, H - f.y * H] }) });
        page.drawImage(img, { x: f.x * W, y: H - (f.y + f.h) * H, width: f.w * W, height: f.h * H }); T.close(); lastTagStats.fig++;
      }
    };
    // Unsichtbare Textebene (Render-Modus 3) → durchsuchbar und kopierbar
    if (words?.length && !flat) {
      page.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Invisible));
      let glfName = null;
      const lineItems = line =>
        // Wörter mit Zeichen außerhalb der eingebetteten Schrift (Chinesisch, Japanisch, Koreanisch …) über die Platzhalterschrift (js/glyphless.js)
        line.map(w => { const t = safe(w.t); return t === w.t ? { w, t } : { w, t: w.t, g: true }; }).filter(o => o.t && (o.g ? Glyphless.hex(o.t) : font.widthOfTextAtSize(o.t, 1)))
          // aufeinanderfolgende chinesische/japanische Zeichen (je ein „Wort“ von Tesseract) zu einem Textstück – sonst Leerzeichen beim Kopieren
          .reduce((acc, o) => {
            const prev = acc[acc.length - 1];
            if (prev?.g && o.g && CJK_RE.test(prev.t.slice(-1)) && CJK_RE.test(o.t[0])) {
              const x1 = Math.max(prev.w.x + prev.w.w, o.w.x + o.w.w), y0 = Math.min(prev.w.y, o.w.y), y1 = Math.max(prev.w.y + prev.w.h, o.w.y + o.w.h);
              prev.w = { ...prev.w, w: x1 - prev.w.x, y: y0, h: y1 - y0 }; prev.t += o.t;
            } else acc.push({ ...o });
            return acc;
          }, []);
      const drawItems = items => items.forEach(({ w, t, g }, k) => {
          const last = k === items.length - 1, cjkPair = !last && CJK_RE.test(t.slice(-1)) && CJK_RE.test(items[k + 1].t[0]);   // CJK: keine Leerzeichen zwischen Wörtern
          if (g) {
            const hx = Glyphless.hex(last || cjkPair ? t : t + ' '), n = hx.length / 4, size = w.h * H; if (!n || !(size > 0.5)) return;
            if (!glfName) { glf ||= Glyphless.embed(PDFLib, out); glfName = page.node.newFontDictionary('GLF', glf); }
            page.pushOperators(PDFLib.beginText(), PDFLib.setFontAndSize(glfName, size), setCharacterSqueeze(Math.max(1, 100 * (w.w * W) / (n * 0.5 * size))),
              PDFLib.moveText(ox + w.x * W, oy + H - (w.y + w.h) * H + w.h * H * 0.18), PDFLib.showText(PDFHexString.of(hx)), PDFLib.endText(), setCharacterSqueeze(100));
            return;
          }
          const unit = font.widthOfTextAtSize(t, 1), sz = Math.min((w.w * W) / unit, w.h * H * 1.6); if (!(sz > 0.5)) return;
          page.drawText(last || cjkPair ? t : t + ' ', { x: ox + w.x * W, y: oy + H - (w.y + w.h) * H + w.h * H * 0.18, size: sz, font });
        });
      const drawWords = ws => { for (const line of textLines(ws)) { const items = lineItems(line); if (items.length) drawItems(items); } };
      if (T) {
        /* Barrierefrei (PDF/UA-1): Text nach seiner Gliederung (js/reflow.js) taggen – Überschriften H1/H2, Absätze P, Listen L/LI/LBody,
           Tabellen Table/TR/TH/TD (Kopfzeile mit Scope); die Reihenfolge ist die Lesereihenfolge. Überschriften werden Lesezeichen. */
        let list = null;
        for (const { b, kind } of Reflow.joined(readingBlocks(p, words, isRunning).items)) {   // verbundene Blöcke als ein Tag
          if (figs.length) await emitFigs(Math.min(...Reflow.wordsOf(b).map(w => w.y)));
          if (kind === 'table') {
            list = null;
            const tb = T.group('Table'); lastTagStats.table++;
            b.cws.forEach((r, ri) => {
              const tr = T.group('TR', tb);
              for (const ws of r) {
                const tag = ri === 0 ? 'TH' : 'TD', extra = ri === 0 ? { A: out.context.obj({ O: 'Table', Scope: 'Column' }) } : {};
                if (!ws.length) { T.group(tag, tr, extra); continue; }   // leere Zelle: Element ohne Inhalt
                T.open(tag, extra, tr); drawWords(ws); T.close();
              }
            });
          } else if (kind === 'li') {
            if (!list) { list = T.group('L'); lastTagStats.list++; }
            // Aufzählungszeichen bzw. Nummer als eigenes Lbl, der Text als LBody (Screenreader sagen „Listenpunkt“ statt „Punkt“)
            const li = T.group('LI', list), lbl = /^([•·▪◦‣–\-*]|\d{1,2}[.)]|[a-z][.)])$/.test(b.ws[0]?.t || '') && b.ws.length > 1;
            if (lbl) { T.open('Lbl', {}, li); drawWords(b.ws.slice(0, 1)); T.close(); }
            T.open('LBody', {}, li); drawWords(lbl ? b.ws.slice(1) : b.ws); T.close();
          } else if (kind === 'art') {   // Kopf-/Fußzeile, Seitenzahl, von Hand „nicht vorlesen“: Artefakt, aber weiter durchsuchbar
            T.artifact(); drawWords(Reflow.wordsOf(b)); T.close();
          } else {
            list = null;
            const n = kind === 'h1' ? 1 : kind === 'h2' ? 2 : 0, level = n ? (heads.some(h => h.level === 1) ? n : 1) : 0;   // keine Ebene überspringen: die erste Überschrift ist H1
            T.open(level ? 'H' + level : 'P'); drawWords(b.ws); T.close();
            if (level) { heads.push({ title: b.text.replace(/\s+/g, ' ').slice(0, 120), level, pageIndex: i }); lastTagStats.h++; }
          }
        }
      } else drawWords(words);
      page.pushOperators(popGraphicsState());
    }
    if (figs.length) await emitFigs(2);   // Abbildungen unter dem letzten Text bzw. auf Seiten ohne Text
    for (const a of p.annots) {
      const x = ox + a.x * W, y = oy + H - (a.y + a.h) * H, w = a.w * W, h = a.h * H;
      if (a.type === 'crop') { page.setMediaBox(x, y, w, h); page.setCropBox(x, y, w, h); continue; }   // Zuschneiden
      if (flat && (a.type === 'field' || a.type === 'link')) continue;   // Seite als Bild: keine Felder, keine Links
      if (a.type === 'field') fieldQ.push({ page, x, y, w, h, a });
      else if (a.type === 'link') linkQ.push({ page, x, y, w, h, a });
      else if (a.type === 'hl') hlQ.push({ page, x, y, w, h, a });
      else if (a.type === 'sign') { const img = await out.embedPng(gray ? await grayDataUrl(a.img) : a.img); await tagged('Figure', () => page.drawImage(img, { x, y, width: w, height: h }), { Alt: PDFHexString.fromText({ initials: 'Kürzel', stamp: 'Firmenstempel' }[a.kind] || 'Unterschrift') }); }
      else if (a.type === 'img') { const src = gray ? await grayDataUrl(a.img) : a.img, img = src.startsWith('data:image/jpeg') ? await out.embedJpg(src) : await out.embedPng(src); await tagged('Figure', () => page.drawImage(img, { x, y, width: w, height: h }), { Alt: PDFHexString.fromText(a.alt || 'Bild') }); }
      else if (a.type === 'shape') await tagged('Artifact', () => {
        const col = hexRgb(a.color), lw = Math.max(0.5, a.lw * W), fill = a.fill ? { color: col, opacity: 0.2 } : {};
        if (a.kind === 'rect') page.drawRectangle({ x: x + lw / 2, y: y + lw / 2, width: Math.max(0, w - lw), height: Math.max(0, h - lw), borderColor: col, borderWidth: lw, ...fill });
        else if (a.kind === 'mpoly') page.drawSvgPath((a.pts || []).map(([u, v], k) => `${k ? 'L' : 'M'}${(u * w).toFixed(2)} ${(v * h).toFixed(2)}`).join(' ') + ' Z', { x, y: y + h, borderColor: col, borderWidth: lw, borderDashArray: [lw * 3, lw * 2], color: col, opacity: 0.12, borderOpacity: 1 });
        else if (a.kind === 'marea') page.drawRectangle({ x: x + lw / 2, y: y + lw / 2, width: Math.max(0, w - lw), height: Math.max(0, h - lw), borderColor: col, borderWidth: lw, borderDashArray: [lw * 3, lw * 2], color: col, opacity: 0.12 });
        else if (a.kind === 'ellipse') page.drawEllipse({ x: x + w / 2, y: y + h / 2, xScale: Math.max(0.1, (w - lw) / 2), yScale: Math.max(0.1, (h - lw) / 2), borderColor: col, borderWidth: lw, ...fill });
        else {
          const [[sx, sy], [ex, ey]] = shapeEnds(a), P = (u, v) => ({ x: x + u * w, y: y + h - v * h }), s0 = P(sx, sy), e0 = P(ex, ey);
          page.drawLine({ start: s0, end: e0, thickness: lw, color: col, lineCap: PDFLib.LineCapStyle?.Round });
          if (a.kind === 'arrow') { const t = arrowHead(s0.x, s0.y, e0.x, e0.y, lw); page.drawSvgPath(`M${t[0][0]} ${-t[0][1]} L${t[1][0]} ${-t[1][1]} L${t[2][0]} ${-t[2][1]} Z`, { x: 0, y: 0, color: col, borderWidth: 0 }); }
        }
      });
      if (isMeasure(a)) { const t = safe(measureValue(a, p)), sz = Math.max(6, Math.min(14, W * 0.016)); T?.open('P'); page.drawText(t, { x: x + w / 2 - font.widthOfTextAtSize(t, sz) / 2, y: a.kind === 'mline' ? y + h / 2 + sz * 0.4 : y + h / 2 - sz / 3, size: sz, font, color: hexRgb(a.color) }); T?.close(); }   // Messwert als echter Text
      else if (a.type === 'ink') {
        const d = a.pts.map(([px, py], k) => `${k ? 'L' : 'M'}${((a.x + px * a.w) * W).toFixed(2)} ${((a.y + py * a.h) * H).toFixed(2)}`).join(' ');
        await tagged('Artifact', () => page.drawSvgPath(d, { x: ox, y: oy + H, borderColor: hexRgb(a.color), borderWidth: a.lw * W, borderLineCap: PDFLib.LineCapStyle?.Round }));
      } else if (a.type === 'stamp') { T?.open('P');
        const col = hexRgb(a.color), lines = a.text.split('\n').map(safe).filter(Boolean);
        page.drawRectangle({ x, y, width: w, height: h, borderColor: col, borderWidth: Math.max(1, h * 0.06), opacity: 0 , borderOpacity: 0.9 });
        lines.forEach((t, li) => {
          let sz = h * (li ? 0.24 : 0.3); const unit = font.widthOfTextAtSize(t, 1); sz = Math.min(sz, (w * 0.88) / unit);
          const total = lines.length, lineY = y + h / 2 + (total - 1) * h * 0.17 - li * h * 0.34 - sz * 0.35;
          page.drawText(t, { x: x + (w - unit * sz) / 2, y: lineY, size: sz, font, color: col, opacity: 0.9 });
        });
        T?.close();
      }
      else if (a.type === 'note') {
        T?.open('P');
        const sz = a.fs * W, pad = sz * 0.45, lh = sz * 1.25, meas = t => font.widthOfTextAtSize(t, sz);
        const lines = wrapLines(noteBody(a).split('\n').map(safe).join('\n'), w - 2 * pad, meas), head = safe(noteHead(a)), top = oy + H - a.y * H;
        const bh = pad * 2 + lh * (lines.length + 1);
        if (Kommentare.hasThread(a)) noteQ.push({ page, a, rect: [x, top - bh, x + w, top].map(v => +v.toFixed(2)) });
        page.drawRectangle({ x, y: top - bh, width: w, height: bh, color: rgb(1, 0.953, 0.64), borderColor: rgb(0.88, 0.71, 0), borderWidth: 0.6 });
        page.drawText(head, { x: x + pad, y: top - pad - sz * 0.85, size: sz * 0.8, font, color: rgb(0.54, 0.43, 0) });
        lines.forEach((t, li) => { if (t) page.drawText(t, { x: x + pad, y: top - pad - lh * (li + 1) - sz * 0.9, size: sz, font, color: rgb(0.23, 0.18, 0) }); });
        T?.close();
      }
      else if (a.type === 'text') {
        const sz = a.fs * W, [r, g, b] = [1, 3, 5].map(k => parseInt(a.color.slice(k, k + 2), 16) / 255), tf = await fontFor(a);
        T?.open('P');
        const sx = a.sx || 1, lines = a.w > 0 ? wrapLines(tf.safe(a.text), a.w * W, t => tf.f.widthOfTextAtSize(t, sz) * sx) : a.text.split('\n');
        if (sx !== 1) page.pushOperators(setCharacterSqueeze(sx * 100));   // Laufweite (Tz) wie im Original
        lines.forEach((line, li) => {
          const t = tf.safe(line); if (t) page.drawText(t, { x, y: oy + H - (a.y * H + sz * (0.95 + (a.lh || 1.2) * li)), size: sz, font: tf.f, color: rgb(r, g, b) });
        });
        if (sx !== 1) page.pushOperators(setCharacterSqueeze(100));
        T?.close();
      }
    }
    // Kontoauszug/Urkunde mit hinzugefügtem Text, aber ohne Abdeckung (Seite nicht als Bild): Vermerk als Text
    const protK = pageProt(p);
    if (protK && protChanged(p) && !cover.length) await tagged('P', () => page.drawText(safe(protNote(protK)), { x: ox + 28, y: oy + 7, size: 8, font, color: rgb(0.753, 0, 0) }));
    if (hasStamps) await tagged('Artifact', () => stampPdf(page, font, W, H, ox, oy, i, pages.length, stamps));   // Seitenzahlen, Kopf-/Fußzeile, Bates, Wasserzeichen
  }

  if (lhBytes) await underlay(out, lhBytes);   // Briefbogen unter alle Seiten
  if (fieldQ.length) addFormFields(out, fieldQ, T, font);
  if (linkQ.length) addLinks(out, linkQ, pages, T);
  if (hlQ.length) addHighlights(out, hlQ, T);
  if (noteQ.length) addNoteThreads(out, noteQ, T);
  // Seitenformat: weiße Ränder entfernen und/oder alles auf A4 (js/layout.js) – nach Links, Markierungen, Feldern, damit alles mitwandert
  if (trim || a4) Layout.fit(out, { trim, a4, boxes: trim ? await inkBoxes(await out.save()) : [] });
  if (invert) Layout.invert(out);
  await keepStructure(out, pages, { placed, copiers, pdfa, clean, bea, rasterOf, docProps: !!meta.docProps }).catch(e => noteError(e, 'Struktur erhalten'));
  if (romanFront) Layout.romanFront(out, romanFront);
  // Dateianhänge (Menü → Dateianhänge): nicht beim Bereinigen; PDF/A-2b erlaubt nur PDF/A-Dateien als Anhang (ISO 19005-2, 6.8)
  for (const f of clean ? [] : (files ?? state.files ?? []).filter(f => !pdfa || isPdfA(f.data))) {
    await out.attach(f.data, f.name, { mimeType: mimeOf(f.name), description: f.desc || undefined, modificationDate: f.date || undefined });
  }
  if (bookmarks) {
    let marks = outlineFor(pages);
    if (T && !state.marks && !marks.length && heads.length > 1) marks = headOutline(heads);   // barrierefrei: Inhaltsverzeichnis aus den Überschriften
    // Lesezeichen mit geschwärzten Begriffen heißen nur „Seite N“ (Lücke S44)
    const redM = redactedTokens(pages), scrub = ns => ns.map(n => ({ ...n, title: leaks(n.title, redM) ? `Seite ${n.pageIndex + 1}` : n.title, children: scrub(n.children || []) }));
    if (redM.size) marks = scrub(marks);
    if (marks.length > 1 || marks[0]?.children.length || (state.marks && marks.length)) addOutline(out, marks);
  }
  // Metadaten (Info und XMP identisch, sekundengenau)
  const now = new Date(Math.floor(Date.now() / 1000) * 1000);
  const { title, author, subject, keywords } = await docProps(pages, meta);
  // Nachvollziehbarkeit: wurde vorhandener Text ersetzt oder abgedeckt, steht das in den Stichwörtern (Info und XMP)
  if (pages.some(p => p.annots.some(a => a.type === 'wo')) && !keywords.includes('nachträglich geändert (PDFMy)')) keywords.push('nachträglich geändert (PDFMy)');
  const lang = docLang(pages);
  out.setTitle(title); out.setLanguage(lang);
  if (author && !clean) out.setAuthor(author);   // bereinigt: keine Personen- und Inhaltsangaben in den Dokumenteigenschaften
  if (subject && !clean) out.setSubject(subject);
  const VERMERK = 'nachträglich geändert (PDFMy)', kw = clean ? keywords.filter(k => k === VERMERK) : keywords;   // Fälschungsschutz-Vermerk bleibt auch bereinigt (S39)
  out.setKeywords(kw.length ? [kw.join('; ')] : []);   // „;“ – Windows zeigt die Stichwörter so als einzelne Markierungen
  out.setCreator(APP.name); out.setProducer(APP.name + ' (pdf-lib)');
  out.setCreationDate(now); out.setModificationDate(now);
  if (!pdfa && !clean) await window.reqInfo?.(out, pages, now);   // Unterschriftsanfrage reist in der PDF mit (js/pro.js, js/sigreq.js); nicht bei PDF/A-2b (keine solche Anlage erlaubt)
  if (T) T.finish();
  await retargetLinks(linked, placed);
  if (pdfa) await makePdfA(out, { title, author: clean ? '' : author, subject: clean ? '' : subject, keywords: kw.join('; '), now, ua: !!T, lang });   // XMP wie Info (S38)
  // Geschwärzte Begriffe auch aus Metadaten, Lesezeichen, Anhängen, Formularwerten und Kommentaren entfernen (app-v388)
  const redT = window.Schwaerzen && redactedTokens(pages);
  if (redT?.size) { try { const r = await Schwaerzen.scrubPdf(out, redT, { pdfa, prune: false }); const msg = Schwaerzen.summary(r); if (msg) toast(msg, r.remaining?.length ? 15000 : 9000); } catch (e) { console.warn('Schwärzen-Prüfung', e); throw new Error(I18N.t('Die Nachprüfung der Schwärzungen ist fehlgeschlagen – die Datei wurde nicht gespeichert, damit kein geschwärzter Begriff in Metadaten, Lesezeichen oder Anhängen bleibt.')); } }   // nicht still weiter speichern (S41)
  pruneOrphans(out);
  return out.save();
}

/* Dokumenteigenschaften (Titel, Autor, Thema, Stichwörter):
   1. vom Nutzer im Dialog „Dokumenteigenschaften“ gesetzt (meta.docProps),
   2. sonst aus der Briefanalyse, 3. sonst aus der geöffneten PDF (bleiben wie in anderen PDF-Programmen erhalten). */
async function sourceInfo(pages) {
  const ids = new Set(pages.map(p => p.kind === 'pdf' ? p.docIdx : -1));
  if (ids.size !== 1 || ids.has(-1)) return {};
  const d = state.docs[[...ids][0]];
  if (!d) return {};
  d.meta ||= await d.js.getMetadata().catch(() => null);
  return d.meta?.info || {};
}
async function docProps(pages, meta) {
  for (const p of pages) if (coversOf(p).length) await pageWords(p).catch(() => null);
  // Geschwärzte Angaben (z. B. Absender, Kundennummer) nicht über Titel, Autor oder Stichwörter verraten – auch nicht aus der Quell-PDF
  const red = redactedTokens(pages), clip = v => leaks(v, red) ? '' : v;
  const isCur = meta === state.meta; meta = scrubMeta(meta, red);
  const pr = meta.docProps || {}, src0 = await sourceInfo(pages), src = Object.fromEntries(Object.entries(src0 || {}).map(([k, v]) => [k, clip(v)])), s = v => typeof v === 'string' ? v.trim() : '';
  const kwSplit = v => s(v).split(/\s*[,;]\s*/).filter(Boolean);
  const letterKw = [meta.type, meta.sender, meta.date, meta.deadline && 'Frist ' + meta.deadline, meta.invoiceNo, meta.customerNo, meta.reference].filter(Boolean);
  return {
    title: pr.title ?? (meta.subject || s(src.Title) || Letter.buildFilename(meta).replace(/\.pdf$/i, '')),
    author: pr.author ?? (meta.sender || s(src.Author)),
    subject: pr.subject ?? (meta.type || s(src.Subject)),
    // Schlagwörter des aktuellen Dokuments kommen in die Stichwörter der PDF (Windows-Suche, andere Programme finden sie)
    keywords: [...(pr.keywords != null ? kwSplit(pr.keywords) : letterKw.length ? letterKw : kwSplit(src.Keywords)), ...(isCur ? [...Journal.tagList(state.tags), ...Object.entries(state.cf || {}).filter(([, v]) => String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`)] : [])].filter((v, i, a) => a.indexOf(v) === i && (!red.size || !leaks(v, red) || pr.keywords != null)),
  };
}

/* Lesezeichen: je Quelldatei bzw. je Brief (✂-Markierung) ein Eintrag – wie in Acrobat Pro beim Zusammenfügen.
   Vorhandene Lesezeichen der Quell-PDFs bleiben erhalten (bei einer Datei als Gliederung, bei mehreren unter dem Dateinamen). */
function outlineFor(pages) {
  // Vom Nutzer bearbeitete Lesezeichen (Inhalt-Dialog) haben Vorrang – als Baum aus Ebene 0–2, nur Seiten, die mitgespeichert werden
  if (state.marks) {
    const at = new Map(pages.map((p, i) => [p.id, i])), root = [], stack = [];
    for (const m of state.marks) {
      const i = at.get(m.pid); if (i == null) continue;
      const node = { title: m.title.slice(0, 120), pageIndex: i, children: [] };
      while (stack.length && stack[stack.length - 1].level >= m.level) stack.pop();
      (stack.length ? stack[stack.length - 1].node.children : root).push(node); stack.push({ level: m.level, node });
    }
    return root;
  }
  const groups = []; let g = null;
  pages.forEach((p, i) => {
    const doc = p.kind === 'pdf' ? p.docIdx : -1;
    if (!g || g.doc !== doc || pages[i - 1].splitAfter) groups.push(g = { start: i, doc, pages: [] });
    g.pages.push(p);
  });
  const at = new Map(); pages.forEach((p, i) => { const k = p.kind === 'pdf' ? p.docIdx + ':' + p.pageIdx : null; if (k && !at.has(k)) at.set(k, i); });
  const own = (doc, from, to) => {   // Lesezeichen der Quelldatei, die auf Seiten dieser Gruppe zeigen, als Baum
    const root = [], stack = [];
    for (const e of state.docs[doc]?.outline || []) {
      const i = at.get(doc + ':' + e.pageIdx); if (i == null || i < from || i > to) continue;
      const node = { title: e.title.slice(0, 120), pageIndex: i, children: [] };
      while (stack.length && stack[stack.length - 1].level >= e.level) stack.pop();
      (stack.length ? stack[stack.length - 1].node.children : root).push(node); stack.push({ level: e.level, node });
    }
    return root;
  };
  const items = groups.map((g, k) => {
    let title = g.doc >= 0 ? state.docs[g.doc].name.replace(/\.pdf$/i, '') : '';
    if (!title || g.pages.some(pageText)) {
      const m = metaFor(g.pages), t = [m.type, m.sender, m.subject].filter(Boolean).join(' – ');
      if (t && (!title || g.doc < 0)) title = t;
    }
    return { title: (title || `Teil ${k + 1}`).slice(0, 120), pageIndex: g.start, children: g.doc >= 0 ? own(g.doc, g.start, g.start + g.pages.length - 1) : [] };
  });
  if (items.length === 1) return items[0].children;   // eine Datei: deren eigene Gliederung (oder keine)
  return items;
}
/* Barrierefrei: Kopf- und Fußzeilen und Seitenzahlen sind Artefakte (Screenreader lesen sie sonst auf jeder Seite vor).
   Kopf-/Fußzeile = gleiche erste bzw. letzte Zeile (Ziffern egal) auf mindestens der Hälfte der Seiten, ab 2 Seiten. */
async function runningCheck(pages) {
  const runKey = t => t.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
  const running = new Set();
  if (pages.length > 1) {
    const cnt = new Map();
    for (const p of pages) {
      const ws = p.ocr?.words || (p.kind === 'pdf' && p.native ? await pageWords(p).catch(() => null) : null); if (!ws?.length) continue;
      const ls = textLines(ws), keys = new Set([ls[0], ls[ls.length - 1]].map(l => runKey(l.map(w => w.t).join(' '))));
      for (const k of keys) if (k) cnt.set(k, (cnt.get(k) || 0) + 1);
    }
    for (const [k, n] of cnt) if (n >= 2 && n >= pages.length / 2) running.add(k);
  }
  const PAGE_NO = /^(?:seite|page|blatt|s\.)?\s*[-–]?\s*\d{1,4}\s*[-–]?\s*(?:(?:von|of|\/)\s*\d{1,4})?$/i;
  return b => !!b.ws?.length && (running.has(runKey(b.text)) ||
    (PAGE_NO.test(b.text.trim()) && b.ws.every(w => w.y < 0.1 || w.y > 0.9)));   // Seitenzahl im oberen/unteren Rand
}
// Gliederung einer Seite in Lesereihenfolge: automatisch (js/reflow.js) oder von Hand korrigiert (p.ro, Dialog „Lesereihenfolge prüfen“ in js/pro.js)
const autoKind = (b, isRunning) => b.type === 'table' ? 'table' : isRunning(b) ? 'art' : b.type === 'h' ? 'h' + b.level : b.type === 'li' ? 'li' : 'p';
function readingBlocks(p, words, isRunning = () => false) {
  const bs = Reflow.blocks(textLines(words), { words: true });
  return { bs, items: Reflow.ordered(bs, bs.map(b => autoKind(b, isRunning)), p.ro) };
}
// Wörter, aus denen beim Speichern die getaggte Textebene entsteht (wie in buildPdf: ohne Geschwärztes)
async function taggedWords(p) {
  const ws = p.ocr?.words || (p.kind === 'pdf' && p.native !== false ? await nativeWords(p).catch(() => null) : null);
  return ws?.length ? (coversOf(p).length ? ws.filter(w => !coversOf(p).some(a => overlaps(a, w))) : ws) : [];
}
// „PDF barrierefrei machen“ (Kachel, Menü, Prüfdialog): Speichern als PDF/A + PDF/UA mit Gliederung; danach prüft a11yAfterSave die Datei
async function a11yMake() {
  if (!state.pages.length) { status('Zuerst eine PDF oder einen Scan öffnen – dann lässt sie sich barrierefrei machen.'); return; }
  window.a11yWanted = true;
  try { await a11yFigures(); } catch (e) { console.warn('Bilder suchen', e); }   // Bilder finden und beschreiben lassen (js/pro.js)
  try { await readingOrder({ flow: true }); } catch (e) { console.warn(e); }   // Reihenfolge und Art der Blöcke prüfen (js/pro.js)
  openExport({ format: 'pdfa', task: { title: 'Barrierefrei speichern', hint: 'Gespeichert wird als PDF/UA (zugleich PDF/A) mit Überschriften, Listen, Tabellen und Bildbeschreibungen für Screenreader. Die Datei wird dadurch meist größer, weil Schriften und Seitenbilder eingebettet werden. Nach dem Speichern prüft PDFMy die Datei.' } });
  status('PDF barrierefrei machen: auf „Speichern“ klicken. PDFMy erkennt Überschriften, Absätze, Listen und Tabellen, speichert als PDF/UA (zugleich PDF/A) und prüft danach die Datei.');
}
let lastTagStats = { h: 0, table: 0, list: 0, fig: 0 };   // Gliederung der zuletzt barrierefrei erzeugten PDF (für den Prüfbericht)
// Lesezeichen aus erkannten Überschriften: Ebene 2 unter die vorangehende Ebene 1
function headOutline(heads) {
  const root = []; let top = null;
  for (const h of heads) {
    const node = { title: h.title, pageIndex: h.pageIndex, children: [] };
    if (h.level === 1 || !top) { root.push(node); if (h.level === 1) top = node; } else top.children.push(node);
  }
  return root;
}
function addOutline(out, items) {
  const ctx = out.context, pages = out.getPages(), root = ctx.nextRef();
  const level = (list, parent) => {
    const refs = list.map(() => ctx.nextRef());
    list.forEach((it, i) => {
      const d = { Title: PDFHexString.fromText(it.title), Parent: parent, Dest: [pages[it.pageIndex].ref, 'Fit'] };
      if (i) d.Prev = refs[i - 1];
      if (i < list.length - 1) d.Next = refs[i + 1];
      if (it.children?.length) { const sub = level(it.children, refs[i]); Object.assign(d, { First: sub.first, Last: sub.last, Count: -sub.n }); }   // Unterpunkte zugeklappt
      ctx.assign(refs[i], ctx.obj(d));
    });
    return { first: refs[0], last: refs[refs.length - 1], n: list.length };
  };
  const top = level(items, root);
  ctx.assign(root, ctx.obj({ Type: 'Outlines', First: top.first, Last: top.last, Count: top.n }));
  out.catalog.set(PDFName.of('Outlines'), root);
  out.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

/* PDF/A-2b: sRGB-Output-Intent, XMP-Metadaten, Dokument-ID; Inhalte sind gerastert, Schrift eingebettet */
async function makePdfA(out, m) {
  const ctx = out.context;
  // ISO 19005-2, 6.3.2: jede Anmerkung außer Popup druckbar und nicht versteckt – übernommene Links aus der Quelle oft ohne F (S45, app-v402)
  for (const pg of out.getPages()) {
    const an = pg.node.lookup(PDFName.of('Annots'));
    if (an instanceof PDFLib.PDFArray) for (let i = 0; i < an.size(); i++) {
      const a = an.lookup(i); if (!(a instanceof PDFLib.PDFDict) || String(a.get(PDFName.of('Subtype'))) === '/Popup') continue;
      const f = Number(String(a.get(PDFName.of('F')) ?? 0)) || 0, g = (f | 4) & ~(1 | 2 | 32);
      if (g !== f) a.set(PDFName.of('F'), PDFLib.PDFNumber.of(g));
    }
  }
  const icc = ctx.register(ctx.flateStream(new Uint8Array(await asset('icc', 'vendor/sRGB.icc')), { N: 3 }));
  const intent = ctx.obj({ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
    Info: PDFString.of('sRGB IEC61966-2.1'), RegistryName: PDFString.of('http://www.color.org'), DestOutputProfile: icc });
  out.catalog.set(PDFName.of('OutputIntents'), ctx.obj([intent]));
  const iso = m.now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const alt = v => `<rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(v)}</rdf:li></rdf:Alt>`;
  // PDF/A-Erweiterungsschemata für eigene XMP-Eigenschaften (PDF/UA-Kennung, Factur-X/ZUGFeRD)
  const prop = (name, type, cat, desc) => `<rdf:li rdf:parseType="Resource"><pdfaProperty:name>${name}</pdfaProperty:name><pdfaProperty:valueType>${type}</pdfaProperty:valueType><pdfaProperty:category>${cat}</pdfaProperty:category><pdfaProperty:description>${desc}</pdfaProperty:description></rdf:li>`;
  const schemas = [];
  if (m.ua) schemas.push(`<rdf:li rdf:parseType="Resource"><pdfaSchema:schema>PDF/UA Universal Accessibility Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>http://www.aiim.org/pdfua/ns/id/</pdfaSchema:namespaceURI><pdfaSchema:prefix>pdfuaid</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>${prop('part', 'Integer', 'internal', 'Teil von ISO 14289, dem das Dokument entspricht')}</rdf:Seq></pdfaSchema:property></rdf:li>`);
  if (m.facturx) schemas.push(`<rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>${prop('DocumentFileName', 'Text', 'external', 'Name of the embedded XML invoice file')}${prop('DocumentType', 'Text', 'external', 'INVOICE')}${prop('Version', 'Text', 'external', 'The actual version of the Factur-X XML schema')}${prop('ConformanceLevel', 'Text', 'external', 'The conformance level of the embedded Factur-X data')}</rdf:Seq></pdfaSchema:property></rdf:li>`);
  const extBlock = schemas.length ? `
  <rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
   <pdfaExtension:schemas><rdf:Bag>${schemas.join('')}</rdf:Bag></pdfaExtension:schemas>
  </rdf:Description>` : '';
  const fxDesc = m.facturx ? `
  <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#">
   <fx:DocumentType>INVOICE</fx:DocumentType>
   <fx:DocumentFileName>factur-x.xml</fx:DocumentFileName>
   <fx:Version>1.0</fx:Version>
   <fx:ConformanceLevel>${m.facturx.level || 'EN 16931'}</fx:ConformanceLevel>
  </rdf:Description>` : '';
  // ZUGFeRD/Factur-X: XML als zugeordnete Datei (PDF/A-3, AFRelationship /Alternative)
  if (m.facturx) {
    const ef = ctx.register(ctx.flateStream(m.facturx.xml, { Type: 'EmbeddedFile', Subtype: PDFName.of('text/xml'), Params: ctx.obj({ ModDate: PDFString.fromDate(m.now), Size: m.facturx.xml.length }) }));
    const fspec = ctx.register(ctx.obj({ Type: 'Filespec', F: PDFString.of('factur-x.xml'), UF: PDFHexString.fromText('factur-x.xml'), Desc: PDFString.of('Factur-X/ZUGFeRD-Rechnung (EN 16931)'), AFRelationship: PDFName.of('Alternative'), EF: ctx.obj({ F: ef, UF: ef }) }));
    out.catalog.set(PDFName.of('AF'), ctx.obj([fspec]));
    out.catalog.set(PDFName.of('Names'), ctx.obj({ EmbeddedFiles: ctx.obj({ Names: ctx.obj([PDFString.of('factur-x.xml'), fspec]) }) }));
  }
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:pdfuaid="http://www.aiim.org/pdfua/ns/id/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdfaid:part>${m.part || 2}</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>${m.ua ? `
   <pdfuaid:part>1</pdfuaid:part>` : ''}
   <dc:format>application/pdf</dc:format>
   <dc:title>${alt(m.title)}</dc:title>${m.author ? `
   <dc:creator><rdf:Seq><rdf:li>${xmlEsc(m.author)}</rdf:li></rdf:Seq></dc:creator>` : ''}${m.subject ? `
   <dc:description>${alt(m.subject)}</dc:description>` : ''}
   <dc:language><rdf:Bag><rdf:li>${m.lang || 'de-DE'}</rdf:li></rdf:Bag></dc:language>
   <pdf:Keywords>${xmlEsc(m.keywords)}</pdf:Keywords>
   <pdf:Producer>${xmlEsc(APP.name)} (pdf-lib)</pdf:Producer>
   <xmp:CreatorTool>${xmlEsc(APP.name)}</xmp:CreatorTool>
   <xmp:CreateDate>${iso}</xmp:CreateDate>
   <xmp:ModifyDate>${iso}</xmp:ModifyDate>
   <xmp:MetadataDate>${iso}</xmp:MetadataDate>
  </rdf:Description>${fxDesc}${extBlock}
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  const ms = ctx.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' });
  out.catalog.set(PDFName.of('Metadata'), ctx.register(ms));
  const id = PDFHexString.of([...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
}

/* ---------- Speichern & Ablage ---------- */
const sha256 = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function exists(dir, name) { try { await dir.getFileHandle(name); return true; } catch { return false; } }
async function writeUnique(dir, name, data) {
  let fn = name, k = 2;
  while (await exists(dir, fn)) fn = name.replace(/(\.[^.]+)$/, ` (${k++})$1`);
  const fh = await dir.getFileHandle(fn, { create: true }), w = await fh.createWritable();
  await w.write(data); await w.close();
  return fn;
}
// Aus der Ablage geöffnetes Dokument erneut speichern: an derselben Stelle ersetzen, bisherige Fassung unverändert nach „_Versionen“
async function saveVersion(bytes, rel) {
  try {
    const parts = rel.split('\\'), fn = parts.pop(); let dir = state.outDir;
    for (const p of parts) dir = await dir.getDirectoryHandle(p);
    const fh = await dir.getFileHandle(fn), old = new Uint8Array(await (await fh.getFile()).arrayBuffer());
    let vdir = await state.outDir.getDirectoryHandle('_Versionen', { create: true });
    for (const p of parts) vdir = await vdir.getDirectoryHandle(p, { create: true });
    const d = new Date(), z = n => String(n).padStart(2, '0'), ts = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`;
    const vname = await writeUnique(vdir, fn.replace(/(\.[^.]+)$/, `_${ts}$1`), old);
    const w = await fh.createWritable(); await w.write(bytes); await w.close();
    (state.hashes ||= {})[rel] = await sha256(bytes);
    state.fromArchive.saved = { prev: ['_Versionen', ...parts, vname].join('\\') };
    return rel;
  } catch (e) {
    console.warn('Version:', e);
    if (e?.name === 'NotFoundError') return null;   // Original nicht mehr da → normal neu ablegen
    // Gesperrt (z. B. auf dem Netzlaufwerk geöffnet) o. Ä.: melden statt still eine zweite Datei anzulegen
    throw new Error(`Die abgelegte Datei „${rel.split('\\').pop()}“ konnte nicht als neue Version gespeichert werden (${e?.message || e}) – ist sie noch in einem anderen Programm geöffnet?`);
  }
}
async function saveToOutDir(bytes, name, meta) {
  if (state.fromArchive?.file && state.docs.length === 1 && /\.pdf$/i.test(name)) { const rel = await saveVersion(bytes, state.fromArchive.file); if (rel) return rel; }
  let dir = state.outDir;
  for (const part of targetPath(meta).split('\\').filter(Boolean)) dir = await dir.getDirectoryHandle(part, { create: true });
  const fn = await writeUnique(dir, name, bytes);
  if (S.saveIcs && meta.deadline && !state.fristOff) await writeUnique(dir, fn.replace(/\.pdf$/i, '') + '_Frist.ics', Letter.buildIcs(meta, fn));
  if (state.einv?.xml) await writeUnique(dir, fn.replace(/\.pdf$/i, '') + '.xml', state.einv.xml);   // E-Rechnung: Original-XML (GoBD)
  const rel = [targetPath(meta), fn].filter(Boolean).join('\\');
  (state.hashes ||= {})[rel] = await sha256(bytes);
  return rel;
}
$('#btnSave').onclick = () => openExport();

/* ---------- Export: PDF, PDF/A, Bilder, Text ---------- */
let cryptLib = null;
// pdf-lib-Variante mit Verschlüsselung erst bei Bedarf laden (überschreibt sonst das globale PDFLib)
async function getCrypt() {
  if (cryptLib) return cryptLib;
  const orig = window.PDFLib;
  await new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'vendor/pdf-lib-crypt.min.js';
    s.onload = res; s.onerror = () => rej(new Error('Verschlüsselungsmodul fehlt')); document.head.append(s);
  });
  cryptLib = window.PDFLib; window.PDFLib = orig;
  return cryptLib;
}
const randomPw = () => [...crypto.getRandomValues(new Uint8Array(18))].map(b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('');
// Passwortstärke (S22, app-v388): grobe Schätzung nach Länge und Zeichenarten – nur Anzeige, nichts verlässt das Gerät
function pwScore(pw) {
  if (!pw) return -1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(pw)).length;
  let s = pw.length >= 16 ? 3 : pw.length >= 12 ? 2 : pw.length >= 8 ? 1 : 0;
  if (kinds >= 3 && s < 3 && pw.length >= 10) s++;
  if (/^(.)\1+$/.test(pw) || /^(123|abc|passw|qwert|hallo)/i.test(pw)) s = 0;
  return s;
}
window.pwScore = pwScore;
function pwStrength() {
  const el = $('#x-pwStr'); if (!el) return;
  const lock = $('#x-lockOnly').checked; $('#x-pw').disabled = $('#x-pw2').disabled = lock;
  const s = lock ? -1 : pwScore($('#x-pw').value);
  el.textContent = s < 0 ? '' : I18N.t(['Passwort: sehr schwach', 'Passwort: schwach', 'Passwort: gut', 'Passwort: stark'][s]);
  el.style.color = s < 0 ? '' : ['#b91c1c', '#c2410c', '#15803d', '#15803d'][s];
}
$('#x-pw')?.addEventListener('input', pwStrength);
$('#x-lockOnly')?.addEventListener('change', pwStrength);
async function encryptPdf(bytes, o) {
  const C = await getCrypt();
  const doc = await C.PDFDocument.load(bytes, { updateMetadata: false }), ownerPw = randomPw();
  // AES-256 (AESV3): pdf-lib wählt es nur bei Kopfzeile „1.7ext3“ – danach PDF 1.7 mit Adobe-Erweiterungsstufe 8 (wie Acrobat)
  doc.context.header = C.PDFHeader.forVersion(1, '7ext3');
  doc.encrypt({ userPassword: o.password || '', ownerPassword: ownerPw, permissions: {
    printing: o.allowPrint ? 'highResolution' : undefined, copying: !!o.allowCopy, modifying: false, annotating: false,
    fillingForms: true, contentAccessibility: true, documentAssembly: false } });
  doc.context.header = C.PDFHeader.forVersion(1, 7);
  doc.catalog.set(C.PDFName.of('Extensions'), doc.context.obj({ ADBE: { BaseVersion: C.PDFName.of('1.7'), ExtensionLevel: 8 } }));
  // Passwort-Einträge nach ISO 32000-2 Revision 6 (Hash 2.B) statt Revision 5
  const fk = doc.context.security.encryptionKey, fileKey = Uint8Array.from({ length: fk.sigBytes }, (_, i) => fk.words[i >> 2] >>> (24 - 8 * (i & 3)) & 255);
  const r6 = await PdfCrypt.entries(o.password || '', ownerPw, fileKey), ed = doc.context.lookup(doc.context.trailerInfo.Encrypt);
  const hex = b => C.PDFHexString.of([...b].map(x => x.toString(16).padStart(2, '0')).join(''));
  ed.set(C.PDFName.of('R'), C.PDFNumber.of(6));
  for (const k of ['U', 'UE', 'O', 'OE']) ed.set(C.PDFName.of(k), hex(r6[k]));
  return doc.save();
}

function askPassword(name, wrong) {
  return new Promise(res => {
    const dlg = $('#pwDlg'), inp = $('#pwIn');
    $('#pwTitle').textContent = `„${name}“ ist passwortgeschützt`;
    $('#pwHint').textContent = wrong ? 'Das Passwort war falsch. Bitte erneut versuchen.' : 'Passwort eingeben, um die Datei zu öffnen. Es wird nur in diesem Browser verwendet.';
    inp.value = '';
    const form = dlg.querySelector('form');
    const done = v => { form.onsubmit = dlg.oncancel = null; res(v); };
    form.onsubmit = e => done(e.submitter?.value === 'ok' || !e.submitter ? inp.value : null);
    dlg.oncancel = () => done(null);
    dlg.showModal(); inp.focus();
  });
}

async function drawAnnotsCanvas(x, p, W, H) {
  try { await drawAnnotsInner(x, p, W, H); } finally { protMarkCanvas(x, p, W, H, W / 595); }
}
async function drawAnnotsInner(x, p, W, H) {
  for (const a of p.annots) {
    const ax = a.x * W, ay = a.y * H, aw = a.w * W, ah = a.h * H;
    if (a.type === 'hl') { x.save(); x.globalCompositeOperation = a.style === 'ul' || a.style === 'st' ? 'source-over' : 'multiply';
      for (const r of a.rects || [{ x: 0, y: 0, w: 1, h: 1 }]) { const rx = ax + r.x * aw, ry = ay + r.y * ah, rw = r.w * aw, rh = r.h * ah;
        if (a.style === 'ul' || a.style === 'st') { x.fillStyle = hlLine(a); const lw = Math.max(1.5, rh * 0.07); x.fillRect(rx, a.style === 'ul' ? ry + rh * 0.9 - lw / 2 : ry + rh * 0.55 - lw / 2, rw, lw); }
        else { x.fillStyle = hlRgba(a.color, 0.42); x.fillRect(rx, ry, rw, rh); } }
      x.restore(); }
    else if (a.type === 'rd' || a.type === 'wo') { x.fillStyle = a.type === 'rd' ? '#000' : a.fill || '#fff'; x.fillRect(ax - 1, ay - 1, aw + 2, ah + 2); if (a.type === 'rd' && a.label) window.Schwaerzen?.drawLabel(x, a, W, H, { scale: W / 595 }); }
    else if (a.type === 'sign' || a.type === 'img') { const im = new Image(); im.src = a.img; await im.decode(); x.drawImage(im, ax, ay, aw, ah); }
    else if (a.type === 'shape') {
      const lw = Math.max(1, a.lw * W); x.save(); x.strokeStyle = x.fillStyle = a.color; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath();
      if (a.kind === 'mpoly') { (a.pts || []).forEach(([u, v], k) => k ? x.lineTo(ax + u * aw, ay + v * ah) : x.moveTo(ax + u * aw, ay + v * ah)); x.closePath(); }
      else if (a.kind === 'rect' || a.kind === 'marea') x.rect(ax + lw / 2, ay + lw / 2, Math.max(0, aw - lw), Math.max(0, ah - lw));
      else if (a.kind === 'ellipse') x.ellipse(ax + aw / 2, ay + ah / 2, Math.max(0.1, (aw - lw) / 2), Math.max(0.1, (ah - lw) / 2), 0, 0, Math.PI * 2);
      else { const [[sx, sy], [ex, ey]] = shapeEnds(a); x.moveTo(ax + sx * aw, ay + sy * ah); x.lineTo(ax + ex * aw, ay + ey * ah); }
      if ((a.fill && (a.kind === 'rect' || a.kind === 'ellipse')) || a.kind === 'marea' || a.kind === 'mpoly') { x.globalAlpha = a.kind === 'marea' || a.kind === 'mpoly' ? 0.12 : 0.2; x.fill(); x.globalAlpha = 1; }
      x.stroke();
      if (a.kind === 'arrow') { const [[sx, sy], [ex, ey]] = shapeEnds(a), t = arrowHead(ax + sx * aw, ay + sy * ah, ax + ex * aw, ay + ey * ah, lw); x.beginPath(); x.moveTo(...t[0]); x.lineTo(...t[1]); x.lineTo(...t[2]); x.closePath(); x.fill(); }
      if (isMeasure(a)) { const sz = Math.max(10, Math.min(28, W * 0.016)); x.font = `600 ${sz}px "DejaVu Sans"`; x.textAlign = 'center'; x.fillText(measureValue(a, p), ax + aw / 2, a.kind === 'mline' ? ay + ah / 2 - sz * 0.4 : ay + ah / 2 + sz / 3); }
      x.restore();
    }
    else if (a.type === 'ink') {
      x.save(); x.strokeStyle = a.color; x.lineWidth = Math.max(1, a.lw * W); x.lineCap = x.lineJoin = 'round'; x.beginPath();
      a.pts.forEach(([px, py], k) => (k ? x.lineTo : x.moveTo).call(x, ax + px * aw, ay + py * ah)); x.stroke(); x.restore();
    } else if (a.type === 'stamp') {
      x.save(); x.globalAlpha = 0.9; x.strokeStyle = x.fillStyle = a.color; x.lineWidth = Math.max(2, ah * 0.06); x.strokeRect(ax, ay, aw, ah);
      const lines = a.text.split('\n'); x.textAlign = 'center'; x.textBaseline = 'middle';
      lines.forEach((t, li) => { x.font = `${ah * (li ? 0.24 : 0.3)}px "DejaVu Sans"`; x.fillText(t, ax + aw / 2, ay + ah / 2 + (li - (lines.length - 1) / 2) * ah * 0.34, aw * 0.9); });
      x.restore();
    }
    else if (a.type === 'note') {
      const sz = a.fs * W, pad = sz * 0.45, lh = sz * 1.25;
      x.save(); x.font = `${sz}px "DejaVu Sans"`;
      const lines = wrapLines(noteBody(a), aw - 2 * pad, t => x.measureText(t).width), bh = pad * 2 + lh * (lines.length + 1);
      x.fillStyle = '#fff3a3'; x.fillRect(ax, ay, aw, bh); x.strokeStyle = '#e0b400'; x.lineWidth = Math.max(1, sz * 0.06); x.strokeRect(ax, ay, aw, bh);
      x.textBaseline = 'alphabetic'; x.fillStyle = '#8a6d00'; x.font = `bold ${sz * 0.8}px "DejaVu Sans"`; x.fillText(noteHead(a), ax + pad, ay + pad + sz * 0.85);
      x.fillStyle = '#3a2f00'; x.font = `${sz}px "DejaVu Sans"`; lines.forEach((t, li) => x.fillText(t, ax + pad, ay + pad + lh * (li + 1) + sz * 0.9));
      x.restore();
    }
    else if (a.type === 'text') {
      ofontCheck(a); const sz = a.fs * W; x.fillStyle = a.color; try { await document.fonts.load(cssFont(a, 20)); } catch {} x.font = cssFont(a, sz); x.textBaseline = 'alphabetic';
      const sx = a.sx || 1, lines = a.w > 0 ? wrapLines(a.text, aw, t => x.measureText(t).width * sx) : a.text.split('\n');
      x.save(); x.translate(ax, 0); x.scale(sx, 1);
      lines.forEach((l, li) => x.fillText(l, 0, ay + sz * (0.95 + (a.lh || 1.2) * li)));
      x.restore();
    }
  }
}
function stampCanvas(x, W, H, i, n, o, ptScale) {
  const T = stampTexts(i, n, o);
  x.save(); x.textBaseline = 'alphabetic'; x.fillStyle = '#4d4d4d'; x.font = `${9 * ptScale}px "DejaVu Sans"`;
  if (T.head) x.fillText(T.head, (W - x.measureText(T.head).width) / 2, 24 * ptScale);
  if (T.foot) x.fillText(T.foot, 28 * ptScale, H - 18 * ptScale);
  if (T.bates) { x.fillStyle = '#000'; x.font = `${10 * ptScale}px "DejaVu Sans"`; x.fillText(T.bates, W - 28 * ptScale - x.measureText(T.bates).width, H - (o.pageNumbers === 'right' ? 32 : 18) * ptScale); }
  x.restore();
  const pn = pnInfo(i, n, o);
  if (pn) {
    const t = pn.t; x.font = `${9 * ptScale}px "DejaVu Sans"`; x.fillStyle = '#595959'; x.textBaseline = 'alphabetic';
    const tw = x.measureText(t).width;
    x.fillText(t, pn.h === 'right' ? W - 28 * ptScale - tw : pn.h === 'left' ? 28 * ptScale : (W - tw) / 2,
      pn.top ? (24 + (T.head && pn.h === 'center' ? 12 : 0)) * ptScale : H - (18 + (T.foot && pn.h === 'left' ? 12 : 0)) * ptScale);
  }
  if (T.wm) {
    const pos = o.wmPos || 'diag', col = (WM_COLORS[o.wmColor] || WM_COLORS.rot).map(c => Math.round(c * 255));
    x.save(); x.translate(W / 2, pos === 'top' ? 60 * ptScale : H / 2); if (pos === 'diag') x.rotate(-Math.atan2(H, W));
    x.font = '100px "DejaVu Sans"'; const unit = x.measureText(T.wm).width / 100;
    const sz = pos === 'top' ? Math.min(28 * ptScale, (W - 56 * ptScale) / unit) : Math.min((pos === 'diag' ? Math.hypot(W, H) : W) * 0.7 / unit, H * 0.2);
    x.font = `${sz}px "DejaVu Sans"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = +o.wmOpacity || 0.18; x.fillStyle = `rgb(${col.join(',')})`;
    x.fillText(T.wm, 0, 0); x.restore();
  }
}

const baseName = () => filename().replace(/\.pdf$/i, '');
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
// Stempel-Optionen aus dem Export-Dialog für PDF und Bilder
const stampOpts = (o, base) => ({ pageNumbers: o.pageNumbers, pnFmt: o.pnFmt, pnStart: o.pnStart, pnSkipFirst: o.pnSkipFirst, wmPos: o.wmPos, wmOpacity: o.wmOpacity, wmColor: o.wmColor, watermark: o.watermark, header: o.header, footer: o.footer,
  bates: o.batesOn ? { prefix: o.batesPrefix, start: o.batesStart } : null, docName: base, date: new Date().toLocaleDateString('de-DE'),
  clean: !!o.clean, gray: !!o.gray && (o.format === 'pdf' || o.format === 'pdfa'), invert: !!o.invert && o.format === 'pdf', flat: !!o.flat && o.format === 'pdf', romanFront: o.format === 'pdf' || o.format === 'pdfa' ? +o.romanFront || 0 : 0, filesDirty: !!state.filesDirty, trim: !!o.trim, a4: !!o.a4, letterhead: o.letterhead && o.format === 'pdf' && typeof letterhead !== 'undefined' && letterhead?.bytes ? letterhead.bytes : null });
// Kleiner Dialog „fertig – jetzt speichern“: Der Klick darauf darf das Speichern-Fenster öffnen
function readyToSave(name, pick) {
  return new Promise(resolve => {
    const d = document.createElement('dialog'); d.className = 'readydlg'; d.setAttribute('aria-labelledby', 'readyT');
    d.innerHTML = `<h3 id="readyT">Fertig zum Speichern</h3><p></p><div class="row"><button type="button" class="ghost">Abbrechen</button><button type="button" class="primary">Speichern …</button></div>`;
    d.querySelector('p').textContent = `„${name}“ ist erstellt. Wählen Sie jetzt, wo es gespeichert werden soll.`;
    const done = v => { d.close(); d.remove(); resolve(v); };
    d.querySelector('.ghost').onclick = () => done(null);
    d.addEventListener('cancel', e => { e.preventDefault(); done(null); });
    d.querySelector('.primary').onclick = async () => { try { done(await pick()); } catch (e) { if (e.name === 'AbortError') done(null); else { done(null); status(`Speichern nicht möglich: ${e.message}`); } } };
    document.body.append(d); d.showModal(); d.querySelector('.primary').focus();
  });
}
// saveAs: immer nach Ort und Namen fragen (auch wenn ein Ablageordner eingestellt ist)
async function deliver(data, name, mime, meta, saveAs = false) {
  const kind = { [DOCX]: ['Word-Dokument', '.docx'], 'application/xml': ['XRechnung (XML)', '.xml'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['Excel-Tabelle', '.xlsx'], 'text/csv': ['CSV-Tabelle (Excel)', '.csv'], 'application/pdf': ['PDF-Dokument', '.pdf'], 'application/zip': ['ZIP-Archiv', '.zip'], 'image/jpeg': ['JPG-Bild', '.jpg'], 'image/png': ['PNG-Bild', '.png'], 'text/plain': ['Textdatei', '.txt'], 'text/markdown': ['Markdown', '.md'], 'text/html': ['Webseite (HTML)', '.html'], 'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['PowerPoint-Präsentation', '.pptx'] }[mime];
  if (state.outDir && !saveAs) {
    const path = mime === 'application/pdf' && meta ? await saveToOutDir(data, name, meta) : await writeUnique(state.outDir, name, data);
    return `${state.outDir.name}\\${path}`;
  }
  if (window.showSaveFilePicker) {
    let fh;
    const pick = () => showSaveFilePicker({ suggestedName: name, id: 'mpdf-save', types: [{ description: kind[0], accept: { [mime]: [kind[1]] } }] });
    try { fh = await pick(); }
    catch (e) {
      if (e.name === 'AbortError') return null;
      // Der Browser erlaubt das Speichern-Fenster nur kurz nach einem Klick – dauerte das Erstellen länger, einmal bestätigen lassen
      if (e.name !== 'SecurityError' && e.name !== 'NotAllowedError') throw e;
      fh = await readyToSave(name, pick); if (!fh) return null;
    }
    const w = await fh.createWritable(); await w.write(data); await w.close();
    return fh.name;
  }
  if (IS_MOBILE && navigator.canShare && !NATIVE) {   // die Android-App legt direkt in „Downloads“ ab
    const file = new File([data], name, { type: mime });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name.replace(/\.[^.]+$/, '') }); return name + ' (geteilt/gesichert)'; }
      catch (e) { if (e.name === 'AbortError') return null; /* NotAllowedError (keine Nutzeraktion mehr) → Download */ }
    }
  }
  download(data, name, mime);
  return name + (IS_IOS ? ' (Dateien → Downloads)' : ' (Downloads)');
}

/* Export-Optionen aus dem Dialog → Datei(en) */
async function waitForOcr(pages) {
  for (const p of pages) if (!p.ocr && !p.native && !p.blank) p.forceOcr = true;
  await runOcrAll();
}
async function doExport(o) {
  let pages = o.pages;
  if (o.dropBlank) pages = pages.filter(p => !(p.blank && !p.keepBlank));
  if (!pages.length) { status('Keine Seiten zum Speichern.'); return; }
  const meta = state.meta, t0 = performance.now(), base = (o.name || baseName()).replace(/\.pdf$/i, '');
  let data, name, mime, keptOrig = false;
  const st = stampOpts(o, base);
  if (o.format === 'docx') {
    await waitForOcr(pages);
    const rich = await Promise.all(pages.map(pageRich));
    // Bilder der PDF-Seiten mit ins Word-Dokument (E25, app-v388): Lage aus der Befehlsliste, Ausschnitt aus dem gerenderten Bild –
    // samt Schwärzungen und Stempeln, damit nichts Abgedecktes in Word wieder auftaucht
    if (Tools.imageBoxes) for (const [i, p] of pages.entries()) {
      if (p.kind !== 'pdf' || !rich[i]) continue;
      try {
        const pg = await state.docs[p.docIdx].js.getPage(p.pageIdx + 1), vp = pg.getViewport({ scale: 1, rotation: p.rotation });
        const boxes = Tools.imageBoxes(await pg.getOperatorList(), pdfjsLib.OPS, vp); if (!boxes.length) continue;
        status(`Bilder für Word: Seite ${i + 1} …`, i / pages.length);
        const c = await renderPdf(p, 150), x = c.getContext('2d'); await drawAnnotsCanvas(x, p, c.width, c.height);
        const images = [];
        for (const b of boxes.slice(0, 20)) {
          const w = Math.max(1, Math.round(b.w * c.width)), h = Math.max(1, Math.round(b.h * c.height)), k = Imaging.canvas(w, h);
          k.getContext('2d').drawImage(c, Math.round(b.x * c.width), Math.round(b.y * c.height), w, h, 0, 0, w, h);
          images.push({ data: await canvasToJpeg(k, 0.85), x: b.x, y: b.y, w: b.w, h: b.h }); freeCanvas(k);
        }
        freeCanvas(c); rich[i] = { ...rich[i], images };
      } catch (e) { console.warn('Word-Bilder', e); }
    }
    data = Tools.docx(rich, { title: meta.subject || base, author: meta.sender, lang: docLang(pages) });
    name = base + '.docx'; mime = DOCX;
  } else if (o.format === 'xlsx') {
    await waitForOcr(pages);
    const pw = [];
    for (const p of pages) pw.push(unredacted(p, p.ocr?.words || (p.kind === 'pdf' && p.native ? await nativeWords(p) : null) || []));
    // Tabellen über mehrere Seiten zusätzlich als ein Blatt (E23, app-v388); die Blätter „Seite n“ bleiben vollständig
    const sheets = Tools.tableSheets ? Tools.tableSheets(pw) : pw.map((w, i) => ({ name: `Seite ${i + 1}`, rows: Tools.tableRows(w) }));
    data = Tools.xlsx(sheets); name = base + '.xlsx'; mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else if (o.format === 'csv') {
    // CSV für Excel und Buchhaltung (E23, app-v388): erste (ggf. seitenübergreifende) Tabelle, sonst alle Zeilen
    await waitForOcr(pages);
    const pw = [];
    for (const p of pages) pw.push(unredacted(p, p.ocr?.words || (p.kind === 'pdf' && p.native ? await nativeWords(p) : null) || []));
    const sh = Tools.tableSheets(pw), t = sh.find(s => s.pages) || { rows: sh.filter(s => !s.pages).flatMap(s => s.rows) };
    data = new TextEncoder().encode(Tools.csv(t.rows)); name = base + '.csv'; mime = 'text/csv';
  } else if (o.format === 'md' || o.format === 'html') {
    // Markdown/HTML mit Gliederung (Überschriften, Absätze, Aufzählungen, Tabellen) – z. B. für KI-Werkzeuge oder Webseiten
    await waitForOcr(pages);
    const words = [];
    for (const p of pages) words.push(unredacted(p, p.ocr?.words || (p.kind === 'pdf' && p.native ? await nativeWords(p) : null) || []));
    const blocks = Tools.docBlocks(words), title = meta.subject || '';
    const aiHead = o.ai ? `---\nsource: ${JSON.stringify(base)}\npages: ${pages.length}\nlanguage: ${docLang(pages)}\ncreated_with: PDFMy\n---\n\n` : '';   // „Für KI vorbereiten“: Angaben zum Dokument, Seitenmarken stehen schon im Text
    data = new TextEncoder().encode(o.format === 'md' ? aiHead + Tools.toMarkdown(blocks, { title }) : Tools.toHtml(blocks, { title: title || base, lang: docLang(pages) }));
    name = base + (o.ai ? '_KI' : '') + (o.format === 'md' ? '.md' : '.html'); mime = o.format === 'md' ? 'text/markdown' : 'text/html';
  } else if (o.format === 'txt') {
    await waitForOcr(pages);
    for (const p of pages) if (coversOf(p).length) await pageWords(p);   // Textebene laden, damit Geschwärztes sicher fehlt
    data = new TextEncoder().encode(pages.map((p, i) => `--- Seite ${i + 1} ---\n${pageText(p).trim()}\n`).join('\n').replace(/\n/g, '\r\n'));
    name = base + '.txt'; mime = 'text/plain';
  } else if (o.format === 'pptx') {
    // PowerPoint: je Seite eine Folie mit Seitenbild (inkl. Stempel/Markierungen) und unsichtbarem Text zum Suchen/Kopieren (js/pptx.js)
    await waitForOcr(pages); await document.fonts.load('16px "DejaVu Sans"');
    const preset = SIZES[o.size] || SIZES.balanced, slides = [];
    for (const [i, p] of pages.entries()) {
      status(`Erzeuge Folie ${i + 1} von ${pages.length} …`, i / pages.length);
      const src = p.kind === 'image' ? scaleToDpi(p.processed, preset.dpi, imgPageW(p) / 72) : await renderPdf(p, preset.dpi);
      const k = Imaging.canvas(src.width, src.height), x = k.getContext('2d');
      x.drawImage(src, 0, 0); await drawAnnotsCanvas(x, p, k.width, k.height);
      stampCanvas(x, k.width, k.height, i, pages.length, st, p.kind === 'image' ? k.width / imgPageW(p) : preset.dpi / 72);
      const words = unredacted(p, p.ocr?.words || (p.kind === 'pdf' && p.native !== false ? await nativeWords(p) : null) || []);
      const lines = textLines(words).map(l => { const x0 = Math.min(...l.map(w => w.x)), y0 = Math.min(...l.map(w => w.y)), x1 = Math.max(...l.map(w => w.x + w.w)), y1 = Math.max(...l.map(w => w.y + w.h)); return { t: l.map(w => w.t).join(' '), x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; });
      const wPt = p.kind === 'image' ? imgPageW(p) : k.width * 72 / preset.dpi, hPt = p.kind === 'image' ? imgPageW(p) * k.height / k.width : k.height * 72 / preset.dpi;
      // Bearbeitbar (E24, app-v388): Textfelder decken den Text im Bild mit der Hintergrundfarbe links neben der Zeile ab
      if (o.pptxEdit) for (const l of lines) {
        const px = clamp(Math.round(l.x * k.width) - 4, 0, k.width - 1), py = clamp(Math.round((l.y + l.h / 2) * k.height), 0, k.height - 1), c = x.getImageData(px, py, 1, 1).data;
        l.fill = [c[0], c[1], c[2]].map(v => v.toString(16).padStart(2, '0')).join('');
      }
      slides.push({ jpeg: await canvasToJpeg(k, preset.q), w: wPt, h: hPt, lines, lang: docLang([p]) });
    }
    await window.lateReady(); data = Pptx.build(slides, { title: meta.subject || base, author: S.author || '', editable: !!o.pptxEdit }); name = base + '.pptx'; mime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  } else if (o.format === 'img') {
    await document.fonts.load('16px "DejaVu Sans"');
    const preset = SIZES[o.size] || SIZES.balanced, files = [];
    for (const [i, p] of pages.entries()) {
      status(`Erzeuge Bild ${i + 1} von ${pages.length} …`, i / pages.length);
      // Fotos und „Hohe Qualität“: volle Scan-Auflösung (sonst würde ein 600-dpi-Foto verkleinert)
      const src = p.kind === 'image' ? (p.photo || o.size === 'original' ? p.processed : scaleToDpi(p.processed, preset.dpi, imgPageW(p) / 72)) : await renderPdf(p, preset.dpi);
      const k = Imaging.canvas(src.width, src.height), x = k.getContext('2d');
      x.drawImage(src, 0, 0);
      await drawAnnotsCanvas(x, p, k.width, k.height);
      stampCanvas(x, k.width, k.height, i, pages.length, st, p.kind === 'image' ? k.width / imgPageW(p) : preset.dpi / 72);
      const img = await encodeImage(k, o.imgFmt, preset.q);
      files.push({ name: `${base}_Seite_${String(i + 1).padStart(3, '0')}.${img.ext}`, data: img.data, mime: img.mime });
    }
    if (files.length === 1) { data = files[0].data; name = files[0].name; mime = files[0].mime; }
    else { data = Tools.zip(files); name = base + '_Bilder.zip'; mime = 'application/zip'; }
  } else {
    if (o.format === 'pdfa' && pages.some(p => p.kind === 'pdf' && !p.native)) await waitForOcr(pages);
    else if (pages.some(p => p.kind === 'image' && !p.ocr && !p.blank)) await waitForOcr(pages.filter(p => p.kind === 'image'));
    await flushForms();
    const opts = { pdfa: o.format === 'pdfa', size: o.size, ...st };
    const orig = einvOriginal(pages, { ...st, password: o.password || o.lockOnly });
    const sOrig = !orig && signedOriginal(pages, { ...st, password: o.password || o.lockOnly });
    const fKeep = !orig && !sOrig && o.format === 'pdf' ? (o.sign ? sigFieldOriginal(pages, { ...st, password: o.password || o.lockOnly }) : keptForm(pages, { ...st, password: o.password || o.lockOnly })) : null;
    if (orig) { data = orig; status('E-Rechnung: Original unverändert gespeichert (mit eingebettetem XML).'); }
    else if (sOrig) { data = sOrig.slice(); status(o.sign ? 'Signiertes Original unverändert übernommen – Ihre Signatur wird angehängt.' : 'Signiertes Original unverändert gespeichert – die Signaturen bleiben gültig.'); }
    else if (fKeep) { data = fKeep.slice(); keptOrig = false; }
    else data = await buildPdf(pages, meta, opts);
    if (o.size === 'small' && !orig && !sOrig && !fKeep) {
      // "Klein" darf nie größer werden als "Ausgewogen" (z. B. bei reinen Text-PDFs)
      const alt = await buildPdf(pages, meta, { ...opts, size: 'balanced' });
      if (alt.length < data.length) data = alt;
      // Schon optimal (z. B. schlanke Text-PDF): wird nichts kleiner und wurde nichts geändert, das Original unverändert behalten
      const u = !o.password && !o.lockOnly && !o.sign ? untouchedOriginal(pages, st) : null;
      if (u && u.length <= data.length) { data = u.slice(); keptOrig = true; }
    }
    if (o.format === 'pdf' && o.sheet && o.sheet !== '1' && !keptOrig) { status('Seiten auf Bögen verteilen …'); data = await sheetLayout(data, o.sheet); }
    if (o.password || o.lockOnly) { status('Verschlüsseln …'); data = await encryptPdf(data, o); }
    if (o.sign) { const sd = await signFlow(data); if (!sd) { status('Nicht gespeichert – Signieren abgebrochen.'); return; } data = sd; }
    name = o.name || filename(); mime = 'application/pdf';
  }
  if (mime === 'application/pdf' && !/\.pdf$/i.test(name)) name += '.pdf';
  const od = o.orig && !o.saveAs && mime === 'application/pdf' ? origDoc() : null;
  if (od) {
    try {
      let perm = await od.handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') perm = await od.handle.requestPermission({ mode: 'readwrite' });
      if (perm !== 'granted') { status('Nicht gespeichert – ohne Ihre Erlaubnis kann PDFMy die Originaldatei nicht überschreiben.'); return; }
      const w = await od.handle.createWritable(); await w.write(data); await w.close();
      state.dirty = false; refresh();
      status(`Gespeichert in die Originaldatei: ${od.name} (${Tools.formatBytes(data.length)})` + (o.sign ? ` · digital signiert (${state.signer?.name || ''})` : ''));
      return;
    } catch (err) {
      // Der Browser verbietet das Überschreiben (Datei aus Download- oder Systemordner, schreibgeschützt): statt der englischen
      // Fehlermeldung mit derselben, schon signierten Fassung gleich „Speichern unter“ (Meldung 18.12.2026)
      console.error(err);
      status(I18N.t('Die Originaldatei darf hier nicht überschrieben werden (Schutz des Browsers oder schreibgeschützt) – bitte einen Speicherort wählen.'));
      o = { ...o, saveAs: true, orig: false };
    }
  }
  if (state.outDir && !o.saveAs && mime === 'application/pdf' && !await confirmNotDuplicate(meta)) { status('Nicht gespeichert (Dublette).'); return; }
  const where = await deliver(data, name, mime, mime === 'application/pdf' && !o.password ? meta : null, o.saveAs);
  if (!where) { status('Speichern abgebrochen.'); return; }
  // Nur eine PDF gilt als gesichert – ein Export als Text, Word, Bild … enthält Anmerkungen, Unterschriften, Formular nicht
  if (mime === 'application/pdf') { state.dirty = false; window.recAfterSave?.(); }
  if (o.batesOn && !['txt', 'docx', 'md', 'html', 'pptx'].includes(o.format)) LS.set('batesNext', o.batesStart + pages.length);   // nächstes Dokument zählt weiter
  if (mime === 'application/pdf' && !o.password) journalAdd(meta, where, pages.length);
  $('#btnNew').classList.add('next'); setTimeout(() => $('#btnNew').classList.remove('next'), 8000);
  const secs = I18N.fmtNum((performance.now() - t0) / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const before = state.inputBytes ? ` · vorher ${Tools.formatBytes(state.inputBytes)}` : '';
  status(`Gespeichert: ${where} (${Tools.formatBytes(data.length)}${before}, ${secs} s)` +
    (o.password ? ' · passwortgeschützt' : '') + (o.sign ? ` · digital signiert (${state.signer?.name || ''})` : '') + (state.outDir && S.saveIcs && meta.deadline && mime === 'application/pdf' ? ' + Fristtermin' : '') +
    (keptOrig ? ' · Die Datei war bereits optimal komprimiert – das Original wurde unverändert gespeichert.' : ''));
  if (o.format === 'pdfa' && !o.password) a11yAfterSave(data, pages.length);
}
/* Nach „PDF/A“ bzw. „PDF barrierefrei machen“: die gespeicherte Datei selbst prüfen (js/a11ycheck.js) und das Ergebnis zeigen –
   mit der erkannten Gliederung (Überschriften, Tabellen, Listen). */
async function a11yAfterSave(bytes, nPages) {
  try {
    const r = await A11yCheck.check(bytes, { pages: nPages, pagesWithText: nPages }), checked = r.filter(x => x.ok !== null), ok = checked.filter(x => x.ok).length;
    const s = lastTagStats, parts = [s.h && `${s.h} Überschrift(en)`, s.table && `${s.table} Tabelle(n)`, s.list && `${s.list} Liste(n)`, s.fig && `${s.fig} beschriebene(s) Bild(er)`].filter(Boolean).join(', ');
    const msg = I18N.t(`Barrierefreiheit geprüft: ${ok} von ${checked.length} Punkten erfüllt (PDF/UA-1)`) + (parts ? ' · ' + I18N.t(`erkannt: ${parts}`) : '');
    status($('#msg').textContent + ' · ' + msg);
    // Beim gewöhnlichen Speichern als PDF/A wirkte das Fenster wie ein weiterer Pflichtschritt – nur nach „PDF barrierefrei machen“ öffnen
    if (!window.a11yWanted) return; window.a11yWanted = false;
    // Ergebnis als Fenster (nicht nur in der Statuszeile): Prüfbericht der gespeicherten Datei
    const esc1 = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('#a11yWhat').textContent = I18N.t('Prüfung der gespeicherten Datei');
    $('#a11yList').innerHTML = r.map(x => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'bad' : 'info'}"><span class="st" aria-hidden="true">${x.ok === true ? '✓' : x.ok === false ? '✗' : 'i'}</span><span><b>${esc1(I18N.t(x.title))}</b><small>${esc1(I18N.t(x.detail))}</small></span></li>`).join('');
    $('#a11yHint').textContent = msg; $('#a11yFix').hidden = true;
    $('#a11yDlg').showModal(); $('#a11yDlg').addEventListener('close', () => { $('#a11yFix').hidden = false; }, { once: true });
  } catch (e) { console.warn('Barrierefreiheit prüfen', e); }
}

/* ---------- Export-Dialog ---------- */
// Die geöffnete PDF, in die zurückgespeichert werden kann: alle Seiten stammen aus genau einem Dokument mit Datei-Verweis
function origDoc() {
  const ids = new Set(state.pages.map(p => p.kind === 'pdf' ? p.docIdx : -1));
  if (ids.size !== 1 || ids.has(-1)) return null;
  const d = state.docs[[...ids][0]];
  return d && d.handle && d.handle.createWritable ? d : null;
}
const xv = name => document.querySelector(`#expForm [name="${name}"]:checked`)?.value;
const allScans = () => state.pages.every(p => p.kind === 'image' || !p.native);
function exportPages() {
  const which = xv('x-pages');
  if (which === 'picked') return state.pages.filter(p => state.picked.has(p.id));
  if (which === 'range') { const idx = Tools.parseRange($('#x-range').value, state.pages.length); return idx ? idx.map(i => state.pages[i]) : null; }
  return state.pages;
}
// Hinweis im Speichern-Dialog: was bei dieser Datei und diesem Format nicht erhalten bleibt
function exportLosses(format) {
  if (format !== 'pdf' && format !== 'pdfa') return '';
  const pdfa = format === 'pdfa', out = [], docs = state.docs.filter(d => d?.lossy), any = k => docs.some(d => d.lossy[k]);
  const parts = [];
  // Bleibt beim Neuaufbau erhalten (keepStructure), außer Seiten werden zu Bildern; Tags zudem nur bei vollständigem Dokument
  const toImage = pdfa || $('#x-gray')?.checked || $('#x-flat')?.checked || $('#x-clean')?.checked || state.pages.some(p => p.annots?.some(a => a.type === 'rd' || a.type === 'wo'));
  if (any('ocg') && toImage) parts.push('Ebenen');
  if (any('tags') && !pdfa && (toImage || docs.length !== 1 || !samePageSet(state.pages, docs[0]))) parts.push('Struktur-Tags');
  if (parts.length) out.push(`Diese PDF enthält ${parts.join(', ')}. Werden Seiten beim Speichern neu aufgebaut, gehen sie verloren.`);
  if (any('xfa')) out.push('XFA-Formular: Dynamische Teile gehen beim Speichern verloren.');
  // Mit Kennwort geöffnet, aber ohne Kennwort gespeichert: nicht unbemerkt ungeschützt weitergeben (Lücke S37)
  if (state.docs.some(d => d?.unlocked) && !$('#x-pw')?.value && !$('#x-lockOnly')?.checked) out.push('Die Datei war mit einem Passwort geschützt. Ohne Eintrag bei „Passwort“ wird sie ungeschützt gespeichert.');
  if (pdfa) {
    if (state.docs.some(d => d?.fields?.length)) out.push('PDF/A: Die Formularfelder werden fest in die Seiten übernommen und lassen sich danach nicht mehr ausfüllen.');
    const n = (state.files || []).filter(f => !isPdfA(f.data)).length;
    if (n) out.push(`PDF/A: ${n} Dateianhang/-anhänge sind nicht PDF/A und werden nicht übernommen.`);
  }
  return out.map(t => I18N.t(t)).join(' ');
}
function readExport() {
  return {
    format: xv('x-format'), size: xv('x-size'), imgFmt: $('#x-imgfmt').value || 'jpg', pages: exportPages(), name: $('#x-name').value.trim(),
    pageNumbers: $('#x-pnum').value, pnFmt: $('#x-pnfmt')?.value || '', pnStart: +($('#x-pnstart')?.value || 1), pnSkipFirst: !!$('#x-pnskip')?.checked, wmPos: $('#x-wmpos')?.value || 'diag', wmOpacity: +($('#x-wmop')?.value || 0.18), wmColor: $('#x-wmcol')?.value || 'rot', watermark: $('#x-wm').value.trim(), dropBlank: $('#x-blank').checked,
    header: $('#x-head').value.trim(), footer: $('#x-foot').value.trim(), batesOn: $('#x-bates').checked,
    batesPrefix: $('#x-bpre').value.trim(), batesStart: Math.max(1, parseInt($('#x-bstart').value, 10) || 1),
    pptxEdit: !!$('#x-pptx-edit')?.checked, password: $('#x-lockOnly').checked ? '' : $('#x-pw').value, lockOnly: $('#x-lockOnly').checked, allowPrint: $('#x-print').checked, allowCopy: $('#x-copy').checked, sign: $('#x-sign').checked,
    orig: !$('#x-orig-row').hidden && $('#x-orig').checked, letterhead: $('#x-lh').checked, clean: $('#x-clean').checked,
    trim: $('#x-trim').checked, a4: $('#x-a4').checked, gray: $('#x-gray').checked, sheet: $('#x-sheet').value,
    invert: $('#x-invert').checked, flat: $('#x-flat').checked, romanFront: $('#x-roman').checked ? Math.max(1, parseInt($('#x-roman-n').value, 10) || 1) : 0, ai: !!state.exportAi && xv('x-format') === 'md',
  };
}
// Abläufe (wie „Workflows“ bei iLovePDF und Sejda): Speichern-Einstellungen unter einem Namen merken und mit einem Klick
// wieder anwenden – im Speichern-Dialog und in der Stapelverarbeitung. Passwort und Signatur werden bewusst nicht gespeichert.
const FLOW_KEYS = ['format', 'size', 'pageNumbers', 'watermark', 'dropBlank', 'header', 'footer', 'batesOn', 'batesPrefix', 'letterhead', 'clean', 'trim', 'a4', 'gray', 'invert', 'flat', 'romanFront', 'sheet'];
const flows = () => { const l = LS.get('flows', []); return Array.isArray(l) ? l.filter(f => f && f.name && f.o) : []; };
const flowFrom = o => Object.fromEntries(FLOW_KEYS.map(k => [k, o[k]]));
// Zusatzangaben zur Seitenzahl nur zeigen, wenn eine gewählt ist (app-v388)
const pnSync = (o = null) => {
  if (o) { $('#x-pnfmt').value = o.pnFmt || ''; $('#x-pnstart').value = o.pnStart ?? 1; $('#x-pnskip').checked = !!o.pnSkipFirst; }
  $('#x-pnopts').hidden = $('#x-pnum').value === 'none';
};
$('#x-pnum').addEventListener('change', () => pnSync());
// Wasserzeichen-Optionen nur zeigen, wenn ein Text eingetragen ist (app-v388)
const wmSync = () => { $('#x-wmopts').hidden = !$('#x-wm').value.trim(); };
$('#x-wm').addEventListener('input', wmSync);
function flowApply(f) {
  setRadio('x-format', f.format || 'pdf'); setRadio('x-size', f.size || 'balanced');
  $('#x-pnum').value = f.pageNumbers || 'none'; pnSync(f); $('#x-wm').value = f.watermark || ''; wmSync(); $('#x-head').value = f.header || ''; $('#x-foot').value = f.footer || '';
  if (!$('#x-blank-row').hidden) $('#x-blank').checked = !!f.dropBlank;
  $('#x-bates').checked = !!f.batesOn; $('#x-bpre').value = f.batesPrefix || '';
  $('#x-lh').checked = !!f.letterhead && !$('#x-lh').disabled; $('#x-clean').checked = !!f.clean; $('#x-trim').checked = !!f.trim; $('#x-a4').checked = !!f.a4; $('#x-gray').checked = !!f.gray; $('#x-invert').checked = !!f.invert; $('#x-flat').checked = !!f.flat; $('#x-roman').checked = !!f.romanFront; $('#x-roman-n').value = f.romanFront || 1;
  $('#x-sheet').value = f.sheet || '1';
  $('#x-more').open = !!(f.pageNumbers && f.pageNumbers !== 'none') || !!f.header || !!f.footer || !!f.watermark || !!f.batesOn || !!f.letterhead || !!f.clean || !!f.trim || !!f.a4 || !!f.gray || !!f.invert || !!f.flat || !!f.romanFront || (f.sheet && f.sheet !== '1');
  updateExportUi();
}
function flowList(sel = '') {
  const l = flows(), s = $('#x-flow');
  s.replaceChildren(new Option('– keiner –', ''), ...l.map((f, i) => { const o = new Option(f.name, String(i)); o.setAttribute('translate', 'no'); return o; }));
  s.value = sel; $('#x-flow-del').hidden = sel === '';
}
$('#x-flow').addEventListener('change', e => {
  const f = flows()[e.target.value]; $('#x-flow-del').hidden = !f;
  if (f) { flowApply(f.o); status(`Ablauf „${f.name}“ übernommen.`); }
});
$('#x-flow-save').onclick = () => {
  const cur = flows()[$('#x-flow').value]?.name || '';
  const n = prompt('Name des Ablaufs (z. B. „Rechnung an Kunden“ oder „Archiv“):', cur); if (!n?.trim()) return;
  const name = n.trim().slice(0, 60), l = flows().filter(f => f.name !== name);
  l.push({ name, o: flowFrom(readExport()) }); LS.set('flows', l); flowList(String(l.length - 1));
  status(`Ablauf „${name}“ gespeichert – auch in der Stapelverarbeitung wählbar. Passwort und Signatur werden nicht gespeichert.`);
};
$('#x-flow-del').onclick = () => {
  const i = +$('#x-flow').value, l = flows(), f = l[i];
  if (!f || !confirm(`Ablauf „${f.name}“ löschen?`)) return;
  l.splice(i, 1); LS.set('flows', l); flowList(); status(`Ablauf „${f.name}“ gelöscht.`);
};
function setRadio(name, v) { const r = document.querySelector(`#expForm [name="${name}"][value="${v}"]`); if (r) r.checked = true; }
function openExport(pre = {}) {
  if (!state.pages.length) return;
  { const sum = formSummary(); if (sum) toast(`Formular: ${sum} – Sie können trotzdem speichern.`, 8000); }
  const last = LS.get('export', {});
  setRadio('x-format', pre.format || (allScans() && S.pdfa ? 'pdfa' : 'pdf'));
  setRadio('x-size', pre.size || last.size || 'balanced');
  const nPicked = state.pages.filter(p => state.picked.has(p.id)).length;
  setRadio('x-pages', pre.pages || (nPicked > 1 ? 'picked' : 'all'));
  $('#x-all-n').textContent = state.pages.length; $('#x-picked-n').textContent = nPicked;
  $('#x-picked').disabled = nPicked < 1;
  $('#x-name').value = filename().replace(/\.pdf$/i, ''); delete $('#x-name').dataset.touched;
  $('#x-pnum').value = last.pageNumbers || 'none'; pnSync(last); $('#x-wm').value = ''; wmSync();
  $('#x-head').value = last.header || ''; $('#x-foot').value = last.footer || ''; $('#x-bates').checked = !!pre.bates;
  $('#x-bpre').value = last.batesPrefix ?? ''; $('#x-bstart').value = LS.get('batesNext', 1);
  $('#x-trim').checked = !!pre.trim; $('#x-a4').checked = !!pre.a4; $('#x-gray').checked = !!pre.gray; $('#x-sheet').value = pre.sheet || '1';
  $('#x-invert').checked = !!pre.invert; $('#x-flat').checked = !!pre.flat; $('#x-roman').checked = !!pre.roman; $('#x-roman-n').value = 1; if (pre.clean) $('#x-clean').checked = true;
  state.exportAi = !!pre.ai;
  $('#x-pw').value = ''; $('#x-pw2').value = ''; $('#x-lockOnly').checked = false; pwStrength(); $('#x-print').checked = true; $('#x-copy').checked = false;
  const blanks = state.pages.filter(p => p.blank && !p.keepBlank).length;
  $('#x-blank').checked = blanks > 0; $('#x-blank-n').textContent = blanks; $('#x-blank-row').hidden = !blanks;
  // In Originaldatei speichern: nur wenn alles aus einer geöffneten PDF mit Datei-Verweis stammt (Chrome/Edge)
  const od = origDoc();
  $('#x-orig-row').hidden = !od; if (od) { $('#x-orig-n').textContent = od.name; $('#x-orig').checked = !state.outDir; }
  $('#x-dest').textContent = state.outDir ? `Ziel: ${state.outDir.name}${targetPath(state.meta) ? '\\' + targetPath(state.meta) : ''}` : '';
  $('#x-more').open = pre.focus === 'password' || pre.focus === 'stamp' || !!pre.bates || !!pre.more || (!!last.pageNumbers && last.pageNumbers !== 'none') || !!last.header || !!last.footer;
  $('#x-go').textContent = state.outDir ? 'In Ablage speichern' : 'Speichern';
  flowList();
  updateExportUi();
  // Aufgabe im Titel nennen (z. B. „Barrierefrei speichern“), damit klar ist, wozu dieser Dialog gerade dient
  $('#x-title').textContent = I18N.t(pre.task?.title || 'Speichern'); $('#x-task').hidden = !pre.task?.hint; $('#x-task').textContent = pre.task?.hint ? I18N.t(pre.task.hint) : '';
  $('#expDlg').showModal();
  if (pre.focus === 'password') $('#x-pw').focus(); else if (pre.focus === 'stamp') $('#x-pnum').focus();
  else (pre.saveAs ? $('#x-saveas') : $('#x-go')).focus();
}
$('#btnSaveAs').onclick = () => openExport({ saveAs: true });
let estTimer = null, estSeq = 0;
function updateExportUi() {
  const o = readExport(), isPdf = o.format === 'pdf' || o.format === 'pdfa', textOnly = ['txt', 'docx', 'xlsx', 'csv', 'md', 'html'].includes(o.format);
  $('#x-size-row').hidden = textOnly;
  $('#x-imgfmt-row').hidden = o.format !== 'img';
  $('#x-sec-pdf').hidden = !isPdf;
  $('#x-lh-row').hidden = o.format !== 'pdf';
  $('#x-invert-wrap').hidden = $('#x-flat-wrap').hidden = o.format !== 'pdf';
  $('#x-sheet-wrap').hidden = o.format !== 'pdf';   // Bögen (2/4 pro Blatt, Broschüre) nur für normale PDF – zum Drucken gedacht   // Briefbogen nur für normale PDF (bei PDF/A wird die Seite als Bild neu aufgebaut)
  if (origDoc()) $('#x-orig-row').hidden = !isPdf;
  for (const id of ['#x-stamp-row', '#x-hf-row', '#x-bates-row', '#x-ph']) $(id).hidden = textOnly;
  $('#x-fmt-row').hidden = !isPdf;
  $('#x-pptx-row').hidden = o.format !== 'pptx';   // Ränder, A4 und Bögen nur für PDF
  $('#x-range').disabled = false;
  let err = '';
  if (!o.pages) err = 'Seitenbereich ungültig – z. B. „1-3, 5“.';
  else if (!o.pages.length) err = 'Keine Seiten ausgewählt.';
  else if (o.password && o.password !== $('#x-pw2').value) err = 'Die Passwörter stimmen nicht überein.';
  else if ((o.password || o.lockOnly) && o.format === 'pdfa') err = 'PDF/A erlaubt keine Verschlüsselung – bitte Format „PDF“ wählen.';
  else if (o.sign && (o.password || o.lockOnly)) err = 'Signieren und Passwortschutz gleichzeitig geht nicht – bitte eines von beiden wählen.';
  else if (o.sign && !window.signCertName?.()) err = 'Zum Signieren zuerst „Zertifikat wählen …“ (.p12/.pfx).';
  { const w = exportLosses(o.format); $('#x-warn').hidden = !w; $('#x-warn').textContent = w; }
  $('#x-err').textContent = err; $('#x-go').disabled = $('#x-saveas').disabled = !!err;
  $('#x-ext').textContent = { pdf: '.pdf', pdfa: '.pdf', img: o.pages?.length > 1 ? '_Bilder.zip' : '.' + (o.imgFmt === 'tiff' ? 'tif' : o.imgFmt), txt: '.txt', docx: '.docx', xlsx: '.xlsx', md: '.md', html: '.html', pptx: '.pptx' }[o.format];
  clearTimeout(estTimer); $('#x-est').textContent = '';
  if (err || !isPdf || o.pages.length > 40) return;
  const seq = ++estSeq;
  $('#x-est').textContent = 'Größe wird berechnet …';
  estTimer = setTimeout(async () => {
    try {
      const opts = { pdfa: o.format === 'pdfa', size: o.size, ...stampOpts(o, o.name), noOcr: true, onPage: () => {} };
      let b = await buildPdf(o.pages, state.meta, opts);
      if (o.format === 'pdf' && o.sheet && o.sheet !== '1') b = await sheetLayout(b, o.sheet);
      let kept = false;
      if (o.size === 'small') {
        const alt = await buildPdf(o.pages, state.meta, { ...opts, size: 'balanced' }); if (alt.length < b.length) b = alt;
        // wie beim Speichern (doExport): wird nichts kleiner und wurde nichts geändert, bleibt das Original – das auch hier anzeigen,
        // sonst stand bei „PDF verkleinern“ z. B. „≈ 5 KB (Original: 2 KB)“ und man brach ab (Prüfung 07.11.2026)
        const u = !o.password && !o.sign && !(o.format === 'pdf' && o.sheet && o.sheet !== '1') ? untouchedOriginal(o.pages, stampOpts(o, o.name)) : null;
        if (u && u.length <= b.length) { b = u; kept = true; }
      }
      if (seq === estSeq) $('#x-est').textContent = kept ? I18N.t(`≈ ${Tools.formatBytes(b.length)} – die Datei ist schon optimal komprimiert, das Original bleibt unverändert`)
        : `≈ ${Tools.formatBytes(b.length)}` + (state.inputBytes ? ` (Original: ${Tools.formatBytes(state.inputBytes)})` : '');
    } catch (e) { if (seq === estSeq) $('#x-est').textContent = ''; console.warn(e); }
  }, 350);
}
$('#expForm').addEventListener('input', updateExportUi);
$('#x-name').addEventListener('input', () => { $('#x-name').dataset.touched = '1'; });
$('#expForm').addEventListener('change', updateExportUi);
$('#x-range').addEventListener('focus', () => { setRadio('x-pages', 'range'); updateExportUi(); });
$('#expDlg').addEventListener('cancel', () => { estSeq++; });
$('#expForm').addEventListener('submit', async e => {
  estSeq++;
  const how = e.submitter?.value || 'ok';
  if (how !== 'ok' && how !== 'saveas') return;
  if ($('#x-go').disabled) { e.preventDefault(); return; }
  const o = readExport();
  o.saveAs = how === 'saveas';
  LS.set('export', { size: o.size, pageNumbers: o.pageNumbers, header: o.header, footer: o.footer, batesPrefix: o.batesPrefix });
  if (o.name && o.name + '.pdf' !== filename()) { state.touched.fname = true; $('#fname').value = o.name + '.pdf'; }
  try { await doExport(o); } catch (e) { console.error(e); status(`Fehler beim Speichern: ${e.message}`); }
});

/* Jede Seite (bzw. jede ausgewählte Seite) als eigene PDF – als ZIP oder in den Ablageordner */
async function exportEach() {
  const pages = targets().length > 1 ? targets() : state.pages;
  const files = [];
  for (const [i, p] of pages.entries()) {
    status(`Seite ${i + 1} von ${pages.length} …`, i / pages.length);
    files.push({ name: `${baseName()}_Seite_${String(state.pages.indexOf(p) + 1).padStart(3, '0')}.pdf`, data: await buildPdf([p], state.meta, { onPage: () => {}, noOcr: true }) });
  }
  let where;
  if (state.outDir) { for (const f of files) await writeUnique(state.outDir, f.name, f.data); where = state.outDir.name; }
  else where = await deliver(Tools.zip(files), baseName() + '_Einzelseiten.zip', 'application/zip');
  status(where ? `${files.length} Einzel-PDFs gespeichert: ${where}` : 'Speichern abgebrochen.');
}

/* PDF aufteilen (wie bei Sejda, PDF24, iLovePDF): alle N Seiten, an den Lesezeichen, nach Dateigröße oder nach Seitenbereichen –
   Ausgabe als ZIP bzw. einzeln in den Ablageordner */
const spMode = () => document.querySelector('[name=sp-mode]:checked')?.value || 'n';
const spLimit = () => Math.max(0.5, +$('#sp-mb').value || 5) * 1024 * 1024;
const safeName = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+\s*/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80);
function splitGroups2(mode) {
  const P = state.pages, n = P.length;
  if (mode === 'n') { const k = Math.max(1, Math.floor(+$('#sp-n').value) || 1), g = []; for (let i = 0; i < n; i += k) g.push({ pages: P.slice(i, i + k) }); return g; }
  if (mode === 'marks') {
    const marks = outlineFor(P).filter(m => m.pageIndex >= 0);
    if (!marks.length) return null;
    const starts = [...new Map([[0, null], ...marks.map(m => [m.pageIndex, m.title])]).entries()].sort((x, y) => x[0] - y[0]);
    return starts.map(([s, title], i) => ({ pages: P.slice(s, i + 1 < starts.length ? starts[i + 1][0] : n), title }));
  }
  if (mode === 'ranges') {
    const parts = $('#sp-ranges').value.split(/[;,]/).map(x => x.trim()).filter(Boolean), g = [];
    for (const part of parts) { const idx = Tools.parseRange(part, n); if (!idx || !idx.length) return null; g.push({ pages: idx.map(i => P[i]) }); }
    return g.length ? g : null;
  }
  return null;   // Größe: erst beim Aufteilen (dafür werden die Seiten einzeln gemessen)
}
function splitInfo() {
  const mode = spMode(), g = splitGroups2(mode);
  $('#sp-info').textContent = mode === 'size' ? 'PDFMy misst die Seiten und füllt jede Datei bis zur gewählten Größe.'
    : !g ? (mode === 'marks' ? 'Dieses Dokument hat keine Lesezeichen – „Inhalt“ im Menü legt welche an.' : 'Bitte Seitenbereiche angeben, z. B. 1-3, 4-7, 8-.')
    : `Ergibt ${g.length} Datei(en).`;
  $('#spGo').disabled = mode !== 'size' && !g;
}
function openSplit() {
  if (state.pages.length < 2) return status('Zum Aufteilen braucht das Dokument mindestens zwei Seiten.');
  splitInfo(); $('#splitDlg').showModal();
}
$('#splitForm').addEventListener('input', splitInfo);
$('#splitForm').addEventListener('change', splitInfo);
$('#spCancel').onclick = () => $('#splitDlg').close();
$('#btnSplitAdv').onclick = () => { closeMenu(); openSplit(); };
// Seiten halbieren (js/layout.js halve): aktuelles Dokument als PDF erzeugen, Seiten teilen und neu laden – Briefdaten bleiben
$('#btnHalve').onclick = () => { closeMenu(); if (state.pages.length) $('#halveDlg').showModal(); };
$('#hvCancel').onclick = () => $('#halveDlg').close();
$('#halveForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#halveDlg').close();
  const o = { dir: document.querySelector('[name=hv-dir]:checked').value, only: document.querySelector('[name=hv-only]:checked').value, rtl: $('#hv-rtl').checked };
  try {
    status('Seiten werden halbiert …', 0.1);
    const name = filename(), meta = state.meta, files = state.files;
    const doc = await PDFDocument.load(await buildPdf(state.pages, meta, { noOcr: true, onPage: () => {}, bookmarks: false }));
    const n = await Layout.halve(doc, o);
    if (!n) { status(o.only === 'landscape' ? 'Keine Seite im Querformat gefunden – für Hochformat-Seiten „Alle Seiten“ wählen.' : 'Keine Seiten zum Halbieren.'); return; }
    const total = doc.getPageCount(), bytes = await doc.save();
    resetDoc(); state.meta = meta; state.files = files;
    await importFiles([new File([bytes], /\.pdf$/i.test(name) ? name : name + '.pdf', { type: 'application/pdf' })]);
    state.dirty = true; renderForm?.();
    status(`${n} Seite(n) halbiert – das Dokument hat jetzt ${total} Seiten.`);
  } catch (err) { console.error(err); status(`Halbieren nicht möglich: ${err.message}`); }
});
$('#splitForm').addEventListener('submit', async ev => {
  ev.preventDefault(); $('#splitDlg').close();
  try {
    const mode = spMode(), base = baseName(), build = pages => buildPdf(pages, state.meta, { onPage: () => {}, noOcr: true });
    let groups = splitGroups2(mode);
    if (mode === 'size') {
      const sizes = [];
      for (const [i, p] of state.pages.entries()) { status(`Messe Seite ${i + 1} von ${state.pages.length} …`, i / state.pages.length); sizes.push((await build([p])).length); }
      groups = []; let cur = [], sum = 0;
      state.pages.forEach((p, i) => { if (cur.length && sum + sizes[i] > spLimit()) { groups.push({ pages: cur }); cur = []; sum = 0; } cur.push(p); sum += sizes[i]; });
      if (cur.length) groups.push({ pages: cur });
    }
    if (!groups?.length) return status('Nichts aufzuteilen.');
    const files = [], w = Math.max(2, String(groups.length).length);
    for (const [i, g] of groups.entries()) {
      status(`Erzeuge Datei ${i + 1} von ${groups.length} …`, i / groups.length);
      files.push({ name: `${base}_Teil_${String(i + 1).padStart(w, '0')}${g.title ? '_' + safeName(g.title) : ''}.pdf`, data: await build(g.pages) });
    }
    let where;
    if (state.outDir) { for (const f of files) await writeUnique(state.outDir, f.name, f.data); where = state.outDir.name; }
    else where = await deliver(Tools.zip(files), base + '_aufgeteilt.zip', 'application/zip');
    const big = mode === 'size' ? files.filter(f => f.data.length > spLimit()).length : 0;
    status(where ? `${files.length} PDF-Dateien gespeichert: ${where}` + (big ? ` – ${big} davon größer als gewünscht (eine einzelne Seite ist zu groß; vorher „Verkleinern“ hilft).` : '') : 'Speichern abgebrochen.');
  } catch (e) { console.error(e); status(`Aufteilen nicht möglich: ${e.message}`); }
});

/* Stapel trennen: Leerseiten oder ✂-Markierungen teilen den Scan in einzelne Briefe */
function splitGroups() {
  const groups = []; let g = [];
  for (const p of state.pages) if (p.blank === undefined && p.processed) p.blank = Imaging.isBlank(p.processed);
  const sheetBlank = s => state.pages.filter(x => x.sheet === s).every(x => x.blank);
  for (const p of state.pages) {
    if (p.blank) {
      // leere Rückseite eines beschriebenen Blatts: nur weglassen, nicht trennen
      if (p.sheet && !sheetBlank(p.sheet)) continue;
      // Trennblatt beidseitig: nur einmal trennen (bei der Vorderseite)
      if (p.sheet && p.side === 'Rückseite') continue;
      if (g.length) groups.push(g); g = []; continue;
    }
    g.push(p);
    if (p.splitAfter) { groups.push(g); g = []; }
  }
  if (g.length) groups.push(g);
  return groups;
}
$('#btnSplit').onclick = async () => {
  let groups = splitGroups(), auto = false;
  if (groups.length < 2 && state.pages.length > 1) {
    // Ohne Trennblatt: am Inhalt erkennen, wo ein neuer Brief beginnt (Anrede, Datum, neuer Absender, „Seite 1 von“)
    status('Suche Briefanfänge …'); await runOcrAll();
    const pages = state.pages.filter(p => !p.blank), starts = Letter.splitPoints(pages.map(pageText), S.ownName);
    if (starts.length) { starts.forEach(i => { pages[i - 1].splitAfter = true; }); auto = true; groups = splitGroups(); refresh(); }
  }
  if (groups.length < 2) return status('Keine Trennung gefunden. Ein leeres Blatt zwischen die Briefe legen oder mit ✂ markieren, wo ein Brief endet.');
  if (!confirm(`${groups.length} Briefe erkannt (${groups.map(g => g.length).join(' + ')} Seiten)${auto ? ' – automatisch am Inhalt erkannt, die Trennstellen sind in der Seitenleiste mit ✂ markiert' : ''}. Jeden Brief einzeln erkennen und ablegen?`)) return;
  if (!state.outDir) { await chooseOutDir(); if (!state.outDir) return status('Für „Stapel trennen“ wird ein Ablageordner benötigt.'); }
  await runOcrAll();
  const saved = [];
  try {
    for (const [i, grp] of groups.entries()) {
      const meta = Object.assign(emptyMeta(), metaFor(grp));
      const bytes = await buildPdf(grp, meta, { onPage: k => status(`Brief ${i + 1}/${groups.length}: Seite ${k + 1} …`, (i + k / grp.length) / groups.length) });
      const rel = await saveToOutDir(bytes, Letter.buildFilename(meta), meta);
      saved.push(rel); await journalAdd(meta, `${state.outDir.name}\\${rel}`, grp.length, grp.map(pageText).join('\n'));
    }
    state.dirty = false;
    status(`${saved.length} Briefe abgelegt in „${state.outDir.name}“: ${saved.join(' · ')}`);
  } catch (e) { console.error(e); status(`Fehler beim Trennen: ${e.message}`); }
};

/* ---------- Ordner ---------- */
// Ordner-Freigaben im Browser merken (IndexedDB), damit nach dem Neustart ein Klick zum Wiederverbinden reicht
const idb = {
  db() {
    // Betrachter-Modus: keine Datenbank – Lesen ergibt nichts, Schreiben läuft ins Leere (nichts landet auf der Platte)
    if (VIEW_ONLY) return this._db ||= Promise.resolve({ transaction: () => { const t = { objectStore: () => ({ get: () => { const q = {}; setTimeout(() => { q.result = undefined; q.onsuccess?.(); }); return q; }, put() {}, delete() {} }) }; setTimeout(() => t.oncomplete?.()); return t; } });
    return this._db ||= new Promise((res, rej) => {
      const r = indexedDB.open('mpdf', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async get(k) {
    try { const db = await this.db(); return await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
    catch { return null; }
  },
  // Wie set, meldet aber Fehler (Speicher voll bricht die Transaktion ab, ohne onerror)
  async put(k, v) {
    const db = await this.db();
    await new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error || new Error('IndexedDB abgebrochen')); });
  },
  async set(k, v) { try { await this.put(k, v); } catch {} },
  async del(k) {
    const db = await this.db();
    await new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error || new Error('IndexedDB abgebrochen')); });
  },
};
async function permitted(h, mode, ask) {
  const o = { mode };
  if (await h.queryPermission(o) === 'granted') return true;
  return ask && await h.requestPermission(o) === 'granted';
}

function useOutDir(dir) {
  state.outDir = dir; idb.set('outDir', dir);
  $('#btnOut').classList.add('on'); setLbl('#btnOut', `Ablage: ${dir.name}`);
  renderSide(); status(`Ablageordner: ${dir.name}`);
}
async function chooseOutDir() {
  if (!window.showDirectoryPicker) return status('Ablageordner benötigt Edge oder Chrome.');
  try { useOutDir(await showDirectoryPicker({ id: 'mpdf-out', mode: 'readwrite' })); }
  catch (e) { if (e.name !== 'AbortError') status(e.message); }
}
$('#btnOut').onclick = async () => {
  const saved = !state.outDir && await idb.get('outDir');
  if (saved && await permitted(saved, 'readwrite', true)) return useOutDir(saved);
  chooseOutDir();
};

/* Scan-Ordner: neue Dateien automatisch übernehmen. Was eintraf, während die App geschlossen war, wird beim Wiederverbinden nachgeholt. */
async function useInbox(dir, catchUp) {
  state.inDir = dir; state.seen.clear(); state.sizes = {};
  const since = catchUp ? LS.get('inboxSince', 0) : Infinity;
  let missed = 0;
  for await (const [name, h] of dir.entries()) {
    if (h.kind !== 'file') continue;
    const f = await h.getFile();
    if (f.lastModified > since && /\.(pdf|jpe?g|png|webp|bmp|tiff?|heic|heif)$/i.test(name)) missed++;
    else state.seen.add(name + '|' + f.lastModified);
  }
  idb.set('inDir', dir); LS.set('inboxSince', Date.now());
  clearInterval(state.poll); state.poll = setInterval(pollInbox, 2000);
  $('#btnInbox').classList.add('on'); setLbl('#btnInbox', `Scanner ✓ (${dir.name})`); $('#btnInbox').title = `Neue Scans aus „${dir.name}“ erscheinen automatisch. Klicken, um einen anderen Ordner zu wählen.`;
  status(`Scanner verbunden (Ordner „${dir.name}“). Neue Scans erscheinen automatisch.` + (missed ? ` ${missed} neue Scan(s) seit dem letzten Mal werden geladen …` : ''));
  if (missed) pollInbox();
}
/* ---------- Scannen: über das Programm "pdfmy Scan" (lokal, 127.0.0.1:52880) ---------- */
// Mehrere Benutzer auf einem Rechner (Terminalserver, Mac/Linux mit mehreren Konten): jeder hat seinen eigenen pdfmy Scan auf dem
// ersten freien Port 52880–52889, die Helfer der anderen Benutzer antworten 403 (KONZEPT.md, 25.10.2026). Gefundener Port wird gemerkt.
const SCAN_PORTS = Array.from({ length: 10 }, (_, i) => 52880 + i);
let SCAN_API = 'http://127.0.0.1:' + (SCAN_PORTS.includes(LS.get('scanPort')) ? LS.get('scanPort') : 52880);
const scanApi = async (path, opts = {}, ms = 30000) => {
  if (NATIVE) return NATIVE.scan(path, opts);   // Android-App: gleiche Schnittstelle, aber ohne Port und Hilfsprogramm
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(SCAN_API + path, { ...opts, signal: ctl.signal, headers: { 'X-Pdfmy': '1', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
    return r;
  } finally { clearTimeout(t); }
};
// Aktuelle Version von pdfmy Scan – muss zu tools/pdfmy-scan/Program.cs passen (der Web-Build prüft das)
const SCAN_LATEST = '1.27.0';
const SCAN_MAC_LATEST = '1.17.0';   // pdfmy Scan für Mac und Linux (tools/pdfmy-scan-mac, gemeinsames Programm)
const scanLatest = () => state.scanMac ? SCAN_MAC_LATEST : SCAN_LATEST;   // scanMac: Mac oder Linux (gemeinsames Programm)
/* Linux: passendes Paket (Doppelklick, meist ohne Terminal; sonst linuxPkgCmd) – .deb für Mint/Ubuntu/Debian, .rpm für Fedora/openSUSE/RHEL, Arch-Paket für Arch/Manjaro.
   Läuft pdfmy Scan schon, sagt es selbst, welches System es ist; sonst Hinweise aus dem Browser (Firefox nennt Ubuntu/Fedora) oder die letzte Wahl. */
const LINUX_PKGS = { deb: 'pdfmy-scan-linux.deb', rpm: 'pdfmy-scan-linux.rpm', arch: 'pdfmy-scan-linux.pkg.tar.gz' };
function linuxPkg() {
  if (LINUX_PKGS[state.scanPkg]) return state.scanPkg;
  try { const v = localStorage.getItem('pdfmy.linuxPkg'); if (LINUX_PKGS[v]) return v; } catch {}
  const ua = navigator.userAgent;
  return /Fedora|Red Hat|CentOS|Rocky|Alma|SUSE|Mageia/i.test(ua) ? 'rpm' : /Arch|Manjaro|Endeavour/i.test(ua) ? 'arch' : 'deb';
}
const linuxPkgFile = k => LINUX_PKGS[k || linuxPkg()];
// Ausweg, wenn der Doppelklick keine Installation öffnet (z. B. Ubuntu, Rückmeldung GF 15.11.2026): Befehl je Paket, Download-Ordner in jeder Systemsprache
const LINUX_CMD = { deb: 'sudo apt install', rpm: 'sudo dnf install', arch: 'sudo pacman --upgrade' }, XDG_DL = ['xdg-user-dir', 'DOWNLOAD'].join(' ');   // Befehle, kein Oberflächentext
const linuxPkgCmd = k => `${LINUX_CMD[k || linuxPkg()]} "$(${XDG_DL})/${linuxPkgFile(k)}"`;
const SCAN_FILE_UNIX = () => state.scanLinux ? linuxPkgFile() : 'pdfmy-Scan-Mac.zip';
// „Jetzt aktualisieren“: pdfmy Scan lädt die neue Fassung, prüft Prüfsumme und Signatur, ersetzt sich und startet neu – kein Download, kein Terminal, kein Passwort
async function scanSelfUpdate() {
  const b = $('#scanUpdateNow'), label = b.textContent, name = 'pdfmy Scan'; b.disabled = true; b.textContent = '…';
  try {
    const r = await fetch(SCAN_API + '/self-update', { method: 'POST', headers: { 'X-Pdfmy': '1' }, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Fehler ' + r.status);
    // neu gestartet? bis 60 s auf die neue Version warten
    for (let i = 0; i < 30 && j.installed; i++) { await new Promise(k => setTimeout(k, 2000)); if (await scanHelperRunning() && !verLess(state.scanVersion, j.version)) break; }
    $('#scanUpdate').hidden = !scanOutdated(); $('#scanVerInfo').textContent = `pdfmy Scan ${state.scanVersion}`;
    toast(`${name} wurde auf die neue Version aktualisiert${state.scanVersion ? ` (${state.scanVersion})` : ''}.`);
  } catch (e) { status(e.message); $('#scanUpdateLink').focus(); }
  finally { b.disabled = false; b.textContent = label; }
}
const scanOutdated = () => !!state.scanVersion && !state.scanManaged && verLess(state.scanVersion, scanLatest());   // von der IT verteilt: Updates kommen von dort
const SCAN_FILE = `pdfmy-Scan-${SCAN_LATEST}.exe`;
// Download-Zähler (KONZEPT.md, 25.10.2026): beim Herunterladen eine leere, statische Zählseite je Plattform abrufen (download/zaehlung/…) –
// IONOS WebAnalytics zählt sie wie jeden Seitenabruf; ohne Cookie, ohne Kennung, ohne weitere Daten. Gleiche Regel in tools/site/sprache.js.
const DL_KIND = [[/pdfmy-Scan(-[\d.]+)?\.exe$/, 'windows'], [/(pdfmy-Scan-Mac\.zip|pdfmy-scan-mac\.sh)$/, 'mac'], [/pdfmy-scan-linux\.sh$/, 'linux'], [/pdfmy-erweiterung-[\d.]+\.zip$/, 'erweiterung']];
function countDownload(href) {
  const u = new URL(href, location.href), kind = u.pathname.includes('/download/') && (DL_KIND.find(([re]) => re.test(u.pathname)) || [])[1];
  if (kind) fetch(new URL(`zaehlung/${kind}.html`, u).href, { cache: 'no-store', credentials: 'omit', mode: 'no-cors', keepalive: true }).catch(() => {});
  return href;
}
document.addEventListener('click', e => { const a = e.target.closest?.('a[href*="download/"]'); if (a) countDownload(a.href); }, true);
const verLess = (a, b) => { const x = String(a).split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== y[i]) return (x[i] || 0) < y[i]; return false; };
// Antwortet auf diesem Port der eigene pdfmy Scan? Helfer anderer Benutzer antworten 403, freie Ports gar nicht.
const scanProbe = port => fetch(`http://127.0.0.1:${port}/status`, { signal: AbortSignal.timeout(1500), cache: 'no-store' })
  .then(r => r.ok ? r.json() : null).then(d => d && d.app === 'pdfmy-scan' ? d : null).catch(() => null);
let scanSearched = false, scanFinding = null;
// Eigenen pdfmy Scan finden: zuerst der gemerkte Port, sonst alle 52880–52889 gleichzeitig. Ab 1.15.0 (Windows) bzw. 1.7.0 (Mac/Linux)
// meldet /status „ownUser: true“ – der Helfer hat selbst geprüft, dass die Anfrage vom eigenen Benutzer kommt. Ältere Helfer prüfen das
// nicht; antwortet einer, wird einmal je Seitenaufruf nach einem eigenen neueren gesucht (Übergang, bis alle Helfer aktualisiert sind).
function scanFind() {
  if (VIEW_ONLY) return Promise.resolve(null);   // Betrachter: kein Scanner, keine Anfragen an 127.0.0.1
  if (NATIVE) return NATIVE.scan('/status').then(r => r.json()).then(d => ({ ...d, version: SCAN_LATEST }));
  return scanFinding || (scanFinding = (async () => {
    const cur = +SCAN_API.split(':').pop(), d = await scanProbe(cur);
    if (d && (d.ownUser || scanSearched)) return d;
    scanSearched = true;
    const all = await Promise.all(SCAN_PORTS.filter(p => p !== cur).map(async p => [p, await scanProbe(p)]));
    const hit = all.find(([, x]) => x && x.ownUser) || (!d && all.find(([, x]) => x));
    if (!hit) return d;
    SCAN_API = 'http://127.0.0.1:' + hit[0]; LS.set('scanPort', hit[0]);
    return hit[1];
  })().finally(() => { scanFinding = null; }));
}
async function scanHelperRunning() {
  try {
    const d = await scanFind(); if (!d) return false;
    const changed = state.scanVersion !== d.version;
    state.scanVersion = d.version; state.scanPades = d.pades === true; state.scanTsa = d.tsa === true; state.pdfDefault = d.pdfDefault; state.pdfBrowserApp = d.pdfBrowserApp === true; state.scanMac = d.platform === 'mac' || d.platform === 'linux'; state.scanLinux = d.platform === 'linux'; state.scanPkg = d.pkg || ''; state.scanManaged = d.managed === true; state.scanSelfUpdate = d.selfUpdate === true; state.scanConvert = d.convert === true; state.scanRev = d.revocation === true; state.scanPrinter = d.printer || ''; state.scanPrinterName = d.printerName || 'PDFMy';
    // Ab 1.5.0: pdfmy Scan merkt sich, welche PDFMy-Version (pdfmy.de oder /mentor) PDFs per Doppelklick öffnen soll
    if (changed && !verLess(d.version, '1.5.0')) fetch(SCAN_API + '/status?app=' + encodeURIComponent(location.origin + location.pathname), { cache: 'no-store', headers: { 'X-Pdfmy': '1' } }).catch(() => {});   // ab pdfmy Scan 1.14.1 nur mit eigenem Kopf
    if (changed && typeof renderVerBar === 'function') setTimeout(renderVerBar, 0);   // Statuszeile sofort nachziehen (z. B. nach einem Update)
    return true;
  } catch { return false; }
}
function showScan(view) {
  $('#scanReady').hidden = view !== 'ready'; $('#scanSetup').hidden = view !== 'setup'; $('#scanWait').hidden = view !== 'wait';
}
async function loadScanners(refresh) {
  showScan('wait'); $('#scanWait').textContent = 'Suche Scanner … (bis zu 20 Sekunden)';
  try {
    const r = await scanApi('/scanners' + (refresh ? '?refresh=1' : ''), {}, 40000), d = await r.json().catch(() => ({}));
    if (!Array.isArray(d.scanners)) throw new Error(d.error || `Antwort ${r.status}`);   // Fehlermeldung von pdfmy Scan anzeigen statt „Failed to fetch“
    if (d.error) status(d.error);
    const box = $('#scanList'); box.innerHTML = '';
    const last = LS.get('scanner', null);
    d.scanners.forEach((sc, i) => {
      const l = document.createElement('label');
      l.innerHTML = `<input type="radio" name="scanner"><span><b></b><small></small></span>`;
      const inp = l.querySelector('input'); inp.value = sc.id; inp.checked = sc.id === last || (!last && i === 0);
      l.querySelector('b').textContent = sc.name;
      l.querySelector('small').textContent = (sc.kind === 'escl' ? 'Netzwerk, ohne Treiber' : sc.kind === 'wsd' ? 'Netzwerk (WSD), ohne Treiber' : 'Windows-Treiber') + (sc.feeder ? ' · Einzug' : '') + (sc.duplex ? ' · beidseitig möglich' : '');
      inp.dataset.duplex = sc.duplex; inp.dataset.feeder = sc.feeder; inp.dataset.kind = sc.kind;
      box.append(l);
    });
    if (!d.scanners.length) box.innerHTML = '<p class="hint">Kein Scanner gefunden. Ist das Gerät eingeschaltet und im selben Netzwerk? Sie können es auch per IP-Adresse hinzufügen (steht am Gerätedisplay unter Netzwerk/TCP-IP).</p><p class="hint">Ihr Gerät ist nicht dabei? <a href="https://pdfmy.de/scanner.html#geraet-fehlt" target="_blank" rel="noopener">Kurz melden – wir machen den Rest</a>.</p>';
    if (!box.querySelector('input:checked') && box.querySelector('input')) box.querySelector('input').checked = true;
    updateScanOpts(); showScan('ready');
  } catch (e) { $('#scanWait').textContent = 'pdfmy Scan antwortet nicht: ' + e.message; }
}
function updateScanOpts() {
  const sel = document.querySelector('#scanList input:checked');
  $('#scanDuplexRow').hidden = !(sel && sel.dataset.duplex === 'true');
  $('#scanDuplex').checked = LS.get('scanDuplex', false);
  // Einzug ohne Duplex (z. B. Epson L5290, viele Brother-DCP, Dell-Einstiegsgeräte): beidseitig durch Wenden des Stapels
  $('#scanFlipRow').hidden = !(sel && sel.dataset.feeder === 'true' && sel.dataset.duplex !== 'true');
  $('#scanFlip').checked = LS.get('scanFlip', false);
  if ($('#scanKind').value === 'photo') { $('#scanDuplexRow').hidden = true; $('#scanFlipRow').hidden = true; }   // Fotos: einzeln vom Glas
  $('#scanGo').disabled = !sel;
  scanSourceUi();
}
// Papierquelle: Gerät ohne Einzug kann nur vom Glas; der Hinweis sagt, was „Automatisch“ bei diesem Gerät tatsächlich tut
function scanSourceUi() {
  const sel = document.querySelector('#scanList input:checked'), src = $('#scanSource'), photo = $('#scanKind').value === 'photo', noFeeder = !!sel && sel.dataset.feeder !== 'true';
  src.disabled = photo || noFeeder;
  if (photo || noFeeder) src.value = 'platen'; else if (src.value === 'platen' && src.dataset.forced) src.value = LS.get('scanSource', 'auto');
  if (photo || noFeeder) src.dataset.forced = '1'; else delete src.dataset.forced;
  $('#scanSrcHint').textContent = photo ? 'Fotos werden einzeln vom Glas gescannt.'
    : noFeeder ? 'Dieser Scanner hat keinen Einzug: Bitte das Papier aufs Glas legen.'
    : src.value === 'feeder' ? 'Es wird nur der Einzug gescannt.'
    : src.value === 'platen' ? 'Es wird nur das Glas gescannt. Der Einzug muss dafür meist leer sein.'
    : sel?.dataset.kind === 'escl' ? 'PDFMy fragt den Scanner, ob Papier im Einzug liegt, sonst scannt es das Glas.'
    : 'Dieser Scanner meldet nicht, wo das Papier liegt. PDFMy versucht zuerst den Einzug, dann das Glas. Das Glas ist schneller, wenn Sie es oben fest einstellen.';
}
$('#scanSource').addEventListener('change', scanSourceUi);
// Art „Dokument“ oder „Foto“: Fotos in Farbe oder Schwarzweiß (Graustufen), immer vom Glas
const SCAN_COLORS = { auto: [['auto', 'Automatisch erkennen'], ['gray', 'Graustufen'], ['color', 'Farbe'], ['bw', 'Schwarzweiß']], doc: [['gray', 'Graustufen (empfohlen)'], ['color', 'Farbe'], ['bw', 'Schwarzweiß']], photo: [['color', 'Farbe'], ['gray', 'Schwarzweiß']] };
function applyScanKind() {
  const kind = $('#scanKind').value, photo = kind === 'photo', c = $('#scanColor'), src = $('#scanSource');
  c.textContent = ''; for (const [v, t] of SCAN_COLORS[kind] || SCAN_COLORS.doc) c.append(new Option(t, v));
  c.value = LS.get({ auto: 'scanAutoColor', photo: 'scanPhotoColor' }[kind] || 'scanColor', { auto: 'auto', photo: 'color' }[kind] || 'gray'); if (!c.value) c.selectedIndex = 0;
  src.disabled = photo; src.value = photo ? 'platen' : LS.get('scanSource', 'auto');
  if ($('#scanDpi')) { $('#scanDpiRow').hidden = photo; $('#scanDpi').value = LS.get('scanDpi', '300'); }   // Fotos: immer 600 dpi
  $('#scanPhotoHint').hidden = !photo; $('#scanHint').hidden = photo;
  updateScanOpts();
}
$('#scanKind').addEventListener('change', applyScanKind);
$('#scanList').addEventListener('change', updateScanOpts);
$('#scanKind').value = LS.get('scanKind', 'auto'); applyScanKind();

// "Scanner verbinden": mit pdfmy Scan → Scanner wählen und scannen; ohne → Programm anbieten (oder gemerkten Scan-Ordner)
async function openScanDialog() {
  // Beide Systeme anbieten: das erkannte als Hauptknopf, das andere daneben
  const dlBase = (APP.edition === 'web' ? '' : 'https://pdfmy.de/') + 'download/';
  $('#scanDownload').href = dlBase + SCAN_FILE; $('#scanMacDownload').href = dlBase + 'pdfmy-Scan-Mac.zip';
  document.querySelectorAll('.scanAltMac').forEach(a => a.href = dlBase + 'pdfmy-Scan-Mac.zip');
  document.querySelectorAll('.scanAltWin').forEach(a => a.href = dlBase + SCAN_FILE);
  document.querySelectorAll('.scanAltLinux').forEach(a => a.href = dlBase + linuxPkgFile());
  $('#scanLinuxDownload').href = dlBase + linuxPkgFile();
  document.querySelectorAll('.linuxPkgName').forEach(e => e.textContent = linuxPkgFile());
  document.querySelectorAll('.linuxPkgCmd').forEach(e => e.textContent = linuxPkgCmd());
  document.querySelectorAll('.linuxPkgLink').forEach(a => {
    a.href = dlBase + linuxPkgFile(a.dataset.pkg); a.hidden = a.dataset.pkg === linuxPkg();
    a.onclick = () => { try { localStorage.setItem('pdfmy.linuxPkg', a.dataset.pkg); } catch {} document.querySelectorAll('.linuxPkgName').forEach(e => e.textContent = linuxPkgFile(a.dataset.pkg)); document.querySelectorAll('.linuxPkgCmd').forEach(e => e.textContent = linuxPkgCmd(a.dataset.pkg)); };
  });
  // Partnerfassungen ohne eigene Scanner-Seiten verweisen per APP.seiten.scannerBasis auf pdfmy.de (sonst 404, Meldung 13.12.2026)
  const scanBase = APP.seiten?.scannerBasis ?? (APP.edition === 'web' ? '' : 'https://pdfmy.de/');
  document.querySelectorAll('.linuxGuide').forEach(a => a.href = scanBase + 'scanner.html#linux');
  document.querySelectorAll('.devList').forEach(a => a.href = scanBase + 'scanner-geraete.html');
  document.querySelectorAll('.scanVerNew').forEach(e => e.textContent = IS_MAC || IS_LINUX ? SCAN_MAC_LATEST : SCAN_LATEST);
  $('#guideLink').href = APP.seiten?.scanner || (APP.edition === 'web' ? 'scanner.html' : 'https://pdfmy.de/scanner.html');
  if (APP.seiten?.scanner && typeof APP.seiteOeffnen === 'function') {   // eigene Anleitung der Partnerfassung, im selben Fenster wie deren übrige Seiten
    $('#guideLink').removeAttribute('target'); $('#guideLink').onclick = e => { e.preventDefault(); APP.seiteOeffnen(APP.seiten.scanner); };
  }
  document.querySelectorAll('#scanDlg [data-connect]').forEach(b => b.disabled = !window.showDirectoryPicker);
  $('#scanSetupMac').hidden = !IS_MAC; $('#scanSetupLinux').hidden = !IS_LINUX; $('#scanSetupCros').hidden = !IS_CHROMEOS; $('#scanSetupWin').hidden = IS_MAC || IS_LINUX || IS_CHROMEOS || IS_HANDHELD; $('#scanMacSafari').hidden = !!window.showDirectoryPicker;
  // Handy und Tablet: kein Programm nötig – Kamera oder Scanner-App mit „Teilen → PDFMy“ (Android) bzw. „In Dateien sichern“ (iPhone, iPad)
  $('#scanSetupMobile').hidden = !IS_HANDHELD;
  if (IS_HANDHELD) {
    $('#scanMobAndroid').hidden = IS_IOS; $('#scanMobIos').hidden = !IS_IOS;
    $('#scanMobInstall').hidden = IS_IOS || (typeof runsAsApp === 'function' && runsAsApp());   // Teilen-Ziel gibt es nur für die installierte App
    showScan('setup'); if (!$('#scanDlg').open) $('#scanDlg').showModal();
    return;
  }
  showScan('wait'); $('#scanWait').textContent = 'Verbinde …';
  $('#scanHereRow').hidden = !(state.pages.length > 1 && state.sel < state.pages.length - 1); $('#scanHere').checked = false;
  if (!$('#scanDlg').open) $('#scanDlg').showModal();
  if (await scanHelperRunning()) {
    // Ältere Programmversion? Update anbieten (die neue ersetzt die alte beim Öffnen automatisch)
    $('#scanUpdate').hidden = !scanOutdated(); $('#scanUpdateLink').href = $('#scanDownload').href;
    $('#scanUpdateNow').hidden = !state.scanSelfUpdate; $('#scanUpdateNow').onclick = scanSelfUpdate;   // ab pdfmy Scan 1.20.0 (Windows) bzw. 1.10.0 (Mac, Linux): ein Klick, Rest automatisch
    $('#scanVerOld').textContent = state.scanVersion; $('#scanVerInfo').textContent = `pdfmy Scan ${state.scanVersion}`;
    setScanReady(true); loadScanners(false); return;
  }
  setScanReady(false);
  // Früher verbundener Scan-Ordner? Dann mit einem Klick wieder verbinden
  const saved = window.showDirectoryPicker && !state.inDir && await idb.get('inDir');
  if (saved && await permitted(saved, 'read', true).catch(() => false)) { $('#scanDlg').close(); return useInbox(saved, true); }
  showScan('setup');
}
function setScanReady(ok) {
  state.scanHelper = ok;
  setLbl('#btnInbox', ok ? 'Scannen' : (state.inDir ? `Scanner ✓ (${state.inDir.name})` : 'Scanner verbinden'));
  $('#btnInbox').classList.toggle('on', ok || !!state.inDir);
}
$('#btnInbox').onclick = openScanDialog;
$('#scanRecheck').onclick = $('#scanRecheckMac').onclick = $('#scanRecheckLinux').onclick = openScanDialog;
$('#scanRefresh').onclick = () => loadScanners(true);
// Scanner im Energiesparmodus: pdfmy Scan weckt die bekannten Geräte und sucht neu (ab Windows 1.8.6, Mac/Linux 1.1.6)
$('#scanWake').onclick = async () => {
  showScan('wait'); $('#scanWait').textContent = 'Wecke die Scanner … (bis zu 30 Sekunden)';
  try {
    const r = await scanApi('/wake', { method: 'POST' }, 60000), d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Antwort ${r.status} – bitte pdfmy Scan aktualisieren`);
    status(d.woken ? `${d.woken} Gerät(e) angesprochen – ${d.devices} Scanner gefunden.` : 'Noch kein Gerät bekannt – bitte „Neu suchen“ oder das Gerät per IP-Adresse hinzufügen.');
  } catch (e) { status(`Aufwecken nicht möglich: ${e.message}`); }
  loadScanners(false);
};
$('#scanAddIp').onclick = async () => {
  const ip = prompt('IP-Adresse des Scanners (z. B. 192.168.1.50):'); if (!ip) return;
  showScan('wait'); $('#scanWait').textContent = `Prüfe ${ip} …`;
  try {
    const r = await scanApi('/scanners/add', { method: 'POST', body: JSON.stringify({ ip }) }), d = await r.json();
    if (!r.ok) { alert(d.error); } else LS.set('scanner', d.id);
  } catch (e) { alert(`Fehler: ${e.message}`); }
  loadScanners(false);
};
$('#scanCancel').onclick = $('#scanClose').onclick = () => $('#scanDlg').close();
$('#scanPhone').onclick = $('#scanPhoneMac').onclick = () => { $('#scanDlg').close(); $('#camIn').click(); };
// Verbundenen Scan-Ordner anzeigen und trennen können (app-v395): sonst verband er sich bei jedem Start wieder,
// und man konnte ihn nur durch einen anderen Ordner ersetzen
// Partnerfassungen mit eigener Startseite haben die Zeile evtl. noch nicht – dann fehlt nur sie, der Start läuft weiter
// (Meldung 14.12.2026: ohne #scanInboxOff brach die Initialisierung ab, die Funktionssuche öffnete sich nicht)
function inboxRow() { const row = $('#scanInboxRow'), on = !!state.inDir; if (!row) return; row.hidden = !on; if (on && $('#scanInboxName')) $('#scanInboxName').textContent = state.inDir.name; }
$('#scanDlg').addEventListener('toggle', () => { if ($('#scanDlg').open) inboxRow(); });
async function disconnectInbox() {
  const name = state.inDir?.name || '';
  clearInterval(state.poll); state.poll = null; state.inDir = null; state.seen.clear(); state.sizes = {}; state.polling = false;
  await idb.del('inDir').catch(() => {});
  setScanReady(!!state.scanHelper); $('#btnInbox').title = '';
  inboxRow(); status(I18N.t('Scan-Ordner „{0}“ getrennt – neue Dateien dort werden nicht mehr übernommen.').replace('{0}', name));
}
if ($('#scanInboxOff')) $('#scanInboxOff').onclick = () => disconnectInbox();
document.querySelectorAll('#scanDlg [data-connect]').forEach(b => b.onclick = async () => {
  try {
    const dir = await showDirectoryPicker({ id: 'mpdf-in', mode: 'read' });
    $('#scanDlg').close();
    await useInbox(dir, false);
  } catch (e) { if (e.name !== 'AbortError') status(e.message); }
});

// Scannen: Auftrag starten, Seiten abholen, sobald sie fertig sind – sie erscheinen sofort im Dokument
// Läuft noch ein Scan (z. B. Netzwerk-Scanner ohne Treiber, die für den Einzug 30–60 s brauchen), keinen zweiten starten –
// pdfmy Scan würde ihn ohnehin mit „Es läuft bereits ein Scan“ ablehnen (Meldung 2026-0002).
const SCAN_BUSY_MSG = 'Der Scanner arbeitet noch am vorigen Auftrag – die Seiten erscheinen, sobald er fertig ist. Netzwerk-Scanner ohne Treiber (WSD) brauchen für den Einzug oft 30 bis 60 Sekunden.';
$('#scanGo').onclick = async () => {
  const sel = document.querySelector('#scanList input:checked'); if (!sel) return;
  if (state.scanning > 0) { $('#scanDlg').close(); toast(I18N.t(SCAN_BUSY_MSG), 9000); return; }
  const kind = $('#scanKind').value, photo = kind === 'photo';
  LS.set('scanner', sel.value); LS.set('scanKind', kind); LS.set({ auto: 'scanAutoColor', photo: 'scanPhotoColor' }[kind] || 'scanColor', $('#scanColor').value);
  if (!photo && !$('#scanSource').disabled) LS.set('scanSource', $('#scanSource').value);
  if (!photo && $('#scanDpi')) LS.set('scanDpi', $('#scanDpi').value);   // Auflösung wählbar (app-v388)
  if (!$('#scanDuplexRow').hidden) LS.set('scanDuplex', $('#scanDuplex').checked);
  const flip = !$('#scanFlipRow').hidden && $('#scanFlip').checked;
  if (!$('#scanFlipRow').hidden) LS.set('scanFlip', flip);
  // Fotos: vom Glas, 600 dpi, Farbe oder Graustufen
  const req = photo ? { id: sel.value, duplex: false, color: $('#scanColor').value === 'gray' ? 'gray' : 'color', dpi: 600, source: 'platen', photo: true }
    : { id: sel.value, duplex: $('#scanDuplex').checked && !$('#scanDuplexRow').hidden, color: $('#scanColor').value === 'auto' ? 'color' : $('#scanColor').value, dpi: +($('#scanDpi')?.value || 300), source: flip ? 'feeder' : $('#scanSource').value };
  $('#scanDlg').close();
  state.scanPhoto = photo ? req.color : kind === 'auto' ? 'auto' : null;
  // An der aktuellen Stelle einfügen (app-v388): nach dem Scan hinter die angezeigte Seite umsetzen
  const here = !$('#scanHereRow').hidden && $('#scanHere').checked ? cur() : null;
  const placeHere = list => {
    if (!here || !list.length || !state.pages.includes(here)) return;
    const set = new Set(list), rest = state.pages.filter(p => !set.has(p)), at = rest.indexOf(here) + 1;
    rest.splice(at, 0, ...list); state.pages = rest; state.sel = at; state.dirty = true; refresh();
  };
  try {
    const fronts = await scanRun(req, flip ? 'Vorderseite' : 'Seite');
    if (!flip || !fronts.length) return placeHere(fronts);
    if (!await askFlip(fronts.length)) { status(`${fronts.length} Vorderseite(n) gescannt – ohne Rückseiten.`); return; }
    const backs = await scanRun(req, 'Rückseite');
    flipMerge(fronts, backs); placeHere(state.pages.filter(p => fronts.includes(p) || backs.includes(p)));
  } catch (e) { if (e.busy) { status(e.message); toast(e.message, 9000); } else showScanError(e); } finally { state.scanPhoto = null; }
};
// Ein Scanauftrag: Seiten abholen, sobald sie fertig sind (sie erscheinen sofort im Dokument); liefert die neuen Seiten
async function scanRun(req, word) {
  logLine(`Scan gestartet: ${$('#scanList input:checked')?.closest('label')?.textContent.trim().slice(0, 60) || req.id} · ${req.source} · ${req.duplex ? 'beidseitig' : 'einseitig'} · ${req.color} · ${req.dpi} dpi`);
  status('Scanne … bitte warten', 0.05);
  const added = [];
  state.scanning = (state.scanning || 0) + 1;
  // Abbrechen (app-v388): weitere Seiten nicht mehr abholen; ein Blatt, das der Scanner schon einzieht, läuft noch durch
  let stopped = false; const stopBtn = $('#scanStop');
  stopBtn.hidden = false; stopBtn.onclick = () => { stopped = true; stopBtn.hidden = true; status(I18N.t('Scan wird abgebrochen …'), 0.9); };
  try {
    const r = await scanApi('/scan', { method: 'POST', body: JSON.stringify(req) }), d = await r.json();
    if (r.status === 409) { const err = new Error(I18N.t('pdfmy Scan arbeitet noch an einem vorigen Scan (vielleicht aus einem anderen Fenster). Bitte warten, bis er fertig ist, und dann erneut scannen.')); err.busy = true; throw err; }
    if (!r.ok) throw new Error(d.error || 'Scan nicht möglich');
    let got = 0, st; const t0 = Date.now(); let slowShown = false;
    for (;;) {
      st = await (await scanApi('/scan/' + d.job)).json();
      // Noch keine Seite nach 15 s: Bescheid geben, dass der Scanner noch arbeitet (sonst wirkt es wie hängen geblieben)
      if (!got && !st.pages && !slowShown && Date.now() - t0 > 15000) { slowShown = true; status(I18N.t('Der Scanner zieht noch ein … Netzwerk-Scanner ohne Treiber brauchen dafür oft bis zu einer Minute.'), 0.1); }
      while (got < st.pages) {
        const blob = await (await scanApi(`/scan/${d.job}/page/${got}`, {}, 60000)).blob();
        got++;
        status(`${word} ${got} gescannt …`, 0.5);
        const ext = st.mime === 'application/pdf' ? 'pdf' : 'jpg';
        const n0 = state.pages.length;
        state.fromScanner = true; state.scanDone = false;   // Autopilot: erst nach dem letzten Blatt
        await importFiles([new File([blob], `Scan_${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}_${got}.${ext}`, { type: st.mime })]);
        if (req.duplex) state.pages.slice(n0).forEach(p => { p.sheet = d.job + ':' + Math.floor((got - 1) / 2); p.side = (got - 1) % 2 ? 'Rückseite' : 'Vorderseite'; });
        added.push(...state.pages.slice(n0));
      }
      if (st.state !== 'running' || stopped) break;
      await new Promise(res => setTimeout(res, 600));
    }
    state.scanDone = true; window.renderTodo?.();
    if (st.state === 'error') { const err = new Error(st.error); err.detail = st.detail; throw err; }
    status(got ? (req.photo ? `${got} Foto(s) gescannt – als Bild speichern: „Speichern“ → Format „Bilder“ (JPG, PNG, TIFF oder WebP); Zuschneiden mit dem Werkzeug „Zuschneiden“.` : `${got} Seite(n) gescannt.`) + (st.note ? ' ' + st.note : '') : (req.photo ? 'Kein Foto gescannt – liegt das Foto auf dem Glas?' : 'Keine Seiten gescannt – liegt Papier im Einzug?'));
    if (st.note) toast(st.note, 9000);
    else if (req.duplex && got % 2 === 1) toast(`Beidseitig angefordert, aber ${got} Seite(n) erhalten. Falls Rückseiten fehlen: im Scan-Fenster auf „Protokoll“ klicken und es uns schicken.`, 12000);
  } catch (e) { logLine('Scan fehlgeschlagen: ' + (e?.message || e)); throw e; }
  finally { state.scanning--; stopBtn.hidden = true; }
  if (stopped) { state.scanDone = true; window.renderTodo?.(); status(I18N.t(`Scan abgebrochen – ${added.length} Seite(n) übernommen. Liegt noch Papier im Einzug, bitte herausnehmen.`)); }
  return added;
}
// Beidseitig durch Wenden: nach den Vorderseiten um das Wenden des Stapels bitten
function askFlip(n) {
  return new Promise(res => {
    const d = $('#flipDlg');
    $('#flipWhat').textContent = `${n === 1 ? `${n} Vorderseite` : `${n} Vorderseiten`} gescannt.`;
    d.onclick = e => { const b = e.target.closest('[data-flip]'); if (!b) return; d.close(); res(b.dataset.flip === 'go'); };
    d.oncancel = () => res(false);
    d.showModal(); d.querySelector('[data-flip="go"]').focus();
  });
}
// Vorder- und Rückseiten verzahnen. Ein gewendeter Stapel liefert die Rückseiten meist in umgekehrter Reihenfolge (letztes Blatt zuerst).
function flipMerge(fronts, backs, reversed = true) {
  const set = new Set([...fronts, ...backs]), at = state.pages.findIndex(p => set.has(p));
  if (at < 0) return;
  const b = reversed ? backs.slice().reverse() : backs.slice(), id = 'flip' + Date.now(), out = [];
  fronts.forEach((f, i) => { f.sheet = id + ':' + i; f.side = 'Vorderseite'; out.push(f); if (b[i]) { b[i].sheet = id + ':' + i; b[i].side = 'Rückseite'; out.push(b[i]); } });
  out.push(...b.slice(fronts.length));
  state.pages = state.pages.filter(p => !set.has(p)); state.pages.splice(at, 0, ...out);
  state.sel = at; state.dirty = true; refresh();
  if (backs.length !== fronts.length) toast(`${fronts.length} Vorderseiten, aber ${backs.length} Rückseiten – bitte die Reihenfolge prüfen (Seitenübersicht, Taste G).`, 10000);
  status(`Beidseitig: ${fronts.length} Blatt sortiert (Vorderseite, Rückseite, …).`);
  const c = $('#flipCheck');
  $('#flipCheckN').textContent = `${fronts.length} Blatt, ${out.length} Seiten.`;
  c.onclick = e => {
    const btn = e.target.closest('[data-fc]'); if (!btn) return; c.close();
    if (btn.dataset.fc === 'swap') { flipMerge(fronts, backs, !reversed); c.close(); status('Rückseiten andersherum einsortiert.'); }
  };
  if (!c.open) c.show();
}
// Verständliches Fehlerfenster statt nur einer Statuszeile – mit Tipps, Details und "Erneut versuchen"
async function showScanError(e) {
  status(`Scannen fehlgeschlagen: ${e.message}`);
  const others = [...document.querySelectorAll('#scanList label')].filter(l => !l.querySelector('input').checked).map(l => l.querySelector('b').textContent);
  const otherHint = others.length ? ` Tipp: Es gibt noch ${others.length === 1 ? 'einen weiteren Eintrag' : 'weitere Einträge'} in der Scannerliste (${others.join(', ')}) – oft ist es dasselbe Gerät über einen anderen Weg. Bitte damit versuchen.` : '';
  $('#scanErrMsg').textContent = (/falscher parameter/i.test(e.message)
    ? 'Ihr Scanner-Treiber hat die Einstellungen abgelehnt. Bitte pdfmy Scan aktualisieren (neu herunterladen und öffnen) – die neue Version weicht automatisch auf passende Einstellungen aus.'
    : e.message) + otherHint;
  let detail = e.detail || '';
  try { const l = await (await scanApi('/log', {}, 3000)).json(); detail += (detail ? '\n\n' : '') + `pdfmy Scan ${l.version}\n` + l.lines.slice(-8).join('\n'); }
  catch { detail += `\npdfmy Scan ${state.scanVersion || '?'}`; }
  $('#scanErrDetail').textContent = detail;
  $('#scanErrDlg').showModal();
}
$('#scanErrClose').onclick = () => $('#scanErrDlg').close();
// Protokoll von pdfmy Scan ansehen und kopieren (auch ohne Fehler – z. B. wenn beidseitig nur Vorderseiten kamen)
$('#scanLog').onclick = async () => {
  let text = '';
  try { const l = await (await scanApi('/log', {}, 3000)).json(); text = `pdfmy Scan ${l.version}\n` + l.lines.slice(-25).join('\n'); }
  catch (e) { text = 'Protokoll nicht abrufbar: ' + e.message; }
  try { await navigator.clipboard.writeText(text); status('Protokoll von pdfmy Scan in die Zwischenablage kopiert.'); } catch {}
  $('#scanErrMsg').textContent = 'Das Protokoll ist bereits in die Zwischenablage kopiert und kann z. B. per E-Mail an den Support geschickt werden.';
  $('#scanErrDetail').textContent = text;
  $('#scanErrDlg').querySelector('h3, .dlgtitle').textContent = 'Protokoll von pdfmy Scan';
  $('#scanErrDlg').querySelector('details').open = true;
  $('#scanErrDlg').classList.add('logmode');
  $('#scanErrDlg').showModal();
};
$('#scanErrDlg').addEventListener('close', () => { $('#scanErrDlg').classList.remove('logmode'); $('#scanErrDlg').querySelector('h3, .dlgtitle').textContent = 'Scannen hat nicht geklappt'; });
$('#scanErrRetry').onclick = () => { $('#scanErrDlg').close(); openScanDialog(); };
$('#scanSource').value = LS.get('scanSource', 'auto');
// Beim Start: läuft pdfmy Scan schon? Dann heißt der Knopf direkt "Scannen"
scanHelperRunning().then(ok => { if (ok) setScanReady(true); });
// Beim Start: gemerkte Ordner anzeigen und – falls der Browser die Freigabe noch hat – sofort verbinden
(async () => {
  if (!window.showDirectoryPicker) return;
  const [inDir, outDir] = [await idb.get('inDir'), await idb.get('outDir')];
  if (inDir) {
    // Ordner inzwischen gelöscht/umbenannt? Dann nicht abstürzen, sondern zum Neu-Verbinden auffordern
    const gone = () => { setLbl('#btnInbox', 'Scanner verbinden'); status(`Der Scan-Ordner „${inDir.name}“ wurde nicht gefunden – bitte über „Scanner verbinden“ neu wählen.`); };
    if (await permitted(inDir, 'read', false).catch(() => false)) useInbox(inDir, true).catch(gone);
    else { setLbl('#btnInbox', `Scanner verbinden (${inDir.name})`); $('#btnInbox').title = 'Ein Klick genügt – der Browser fragt nach der Freigabe.'; }
  }
  if (outDir) {
    if (await permitted(outDir, 'readwrite', false).catch(() => false)) useOutDir(outDir);
    else setLbl('#btnOut', `Ablage „${outDir.name}“ verbinden`);
  }
})();
async function pollInbox() {
  if (state.polling || !state.inDir || /[?&]automatik=1/.test(location.search)) return;   // Fenster „Ordner überwachen“ (js/hotfolder.js) holt selbst
  // Während des Durchgangs getrennt oder anderen Ordner gewählt: nichts mehr aus dem alten Ordner übernehmen (Meldung 14.12.2026)
  state.polling = true; const watched = state.inDir, gone = () => state.inDir !== watched;
  try {
    const fresh = [];
    for await (const [name, h] of watched.entries()) {
      if (gone()) return;
      if (h.kind !== 'file' || !/\.(pdf|jpe?g|png|webp|bmp|tiff?|heic|heif)$/i.test(name)) continue;   // Multifunktionsgeräte scannen oft als (mehrseitiges) TIFF
      const f = await h.getFile(), key = name + '|' + f.lastModified;
      if (state.seen.has(key)) continue;
      if (!f.size || state.sizes[key] !== f.size) { state.sizes[key] = f.size; continue; } // Scanner schreibt noch (leer angelegt oder Größe ändert sich)
      state.seen.add(key); fresh.push(f);
    }
    if (gone()) return;
    if (fresh.length) { fresh.sort((a, b) => a.lastModified - b.lastModified); state.fromScanner = true; state.scanDone = false; await importFiles(fresh); state.scanDone = true; window.renderTodo?.(); }
    if (!Object.keys(state.sizes).some(k => !state.seen.has(k))) LS.set('inboxSince', Date.now() - 5000);
  } catch (e) {
    // Ordner weg (Netzlaufwerk getrennt, umbenannt) oder Zugriff entzogen: einmal melden statt still keine Scans mehr (app-v388)
    console.warn(e);
    if (gone()) return;
    if (!state.inboxErr) { state.inboxErr = true; status(I18N.t('Scan-Ordner nicht erreichbar – neue Scans kommen erst wieder an, wenn er verfügbar ist. Über „Scanner“ neu verbinden.')); }
    return;
  } finally { state.polling = false; }
  state.inboxErr = false;
}

/* ---------- Import-Wege, Neu ---------- */
$('#fileIn').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (!state.pages.length) state.intent = null; if (window.pdfmyAdd) { window.pdfmyAdd = false; importFiles(f); } else (window.openWithChoice || importFiles)(f); };
$('#camIn').onchange = e => { importFiles([...e.target.files], { fromCamera: true }); e.target.value = ''; };
addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
// Strg+V: Bild (Bildschirmausschnitt) oder Datei aus der Zwischenablage als Seite übernehmen (app-v388) – nicht in Eingabefeldern und Dialogen
addEventListener('paste', e => {
  if (VIEW_ONLY || e.defaultPrevented || e.target.closest?.('input, textarea, [contenteditable], dialog') || document.querySelector('dialog[open]')) return;
  const stamp = new Date().toLocaleString('sv').replace(/[: ]/g, '-').slice(0, 16);
  const files = [...(e.clipboardData?.files || [])].filter(f => /^image\/|^application\/pdf$/.test(f.type))
    .map((f, i) => new File([f], f.name && f.name !== 'image.png' ? f.name : `Zwischenablage-${stamp}${i ? '-' + (i + 1) : ''}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type: f.type }));
  if (!files.length) { if (annClip && cur() && state.view === 'page') { e.preventDefault(); pasteAnn(annClip); } return; }
  e.preventDefault(); importFiles(files);
});
// Touch (app-v388): Erklärungen stehen im title und sind am Handy/Tablet unsichtbar – langes Drücken zeigt sie unten an.
// Tastenkürzel in Klammern („(Strg+Z)“, georgisch „(Ctrl+Z)“, „(Umschalt: Linie gerade)“) helfen am Handy nicht und fallen weg
// (Meldung 13.12.2026). Erkannt an Tastennamen oder an „Taste+Taste“ – sprachunabhängig.
function touchTip(s) {
  const key = /(^|[\s+\/,:-])(Strg|Ctrl|Control|Umschalt|Shift|Alt|AltGr|Cmd|Command|⌘|⇧|⌥|Entf|Del|Delete|Enter|Return|Esc|Tab|Space|Leertaste|Pos1|Home|End|Ende|Bild|PgUp|PgDn|F\d{1,2})(?=$|[\s+\/,:-])/i;
  const out = String(s || '').replace(/\s*\(([^()]*)\)/g, (m, inner) => key.test(inner) || /\S\+\S/.test(inner) ? '' : m).replace(/\s{2,}/g, ' ').trim();
  return out || String(s || '').trim();
}
{
  let t = null, sx = 0, sy = 0;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest?.('[title]:not(svg):not(iframe)'); if (!el || !el.title.trim() || el.closest('#overlay')) return;
    sx = e.clientX; sy = e.clientY; clearTimeout(t);
    t = setTimeout(() => { t = null; toast(touchTip(el.title), 5000); el.dataset.tipShown = '1'; }, 550);
  }, { passive: true });
  const stop = e => { if (t && (e.type !== 'pointermove' || Math.hypot(e.clientX - sx, e.clientY - sy) > 10)) { clearTimeout(t); t = null; } };
  for (const ev of ['pointerup', 'pointercancel', 'pointermove']) addEventListener(ev, stop, { passive: true });
  // Nach einem langen Druck nicht zusätzlich auslösen (Kontextmenü bzw. Klick verschlucken)
  addEventListener('click', e => { const el = e.target.closest?.('[data-tip-shown]'); if (el) { delete el.dataset.tipShown; e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener('contextmenu', e => { if (e.target.closest?.('[data-tip-shown]')) e.preventDefault(); }, true);
}
// Objekte (Text, Stempel, Formen, Unterschrift …): Strg+C kopiert, Strg+V fügt auf der aktuellen Seite ein, Strg+D dupliziert (app-v388)
let annClip = null;
function pasteAnn(src, dx = 0.02) {
  const p = cur(); if (!p) return;
  pushUndo(p);
  const a = JSON.parse(JSON.stringify(src)); a.id = ++uid;
  a.x = clamp((a.x || 0) + dx, 0, 1 - (a.w || 0)); a.y = clamp((a.y || 0) + dx, 0, 1 - (a.h || 0));
  delete a.cover; delete a.orig; delete a.beleg;
  p.annots.push(a); state.annSel = a.id; state.dirty = true; renderAnns();
  status(I18N.t('Objekt eingefügt – mit den Pfeiltasten verschieben, Entf löscht.'));
}
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || VIEW_ONLY || state.view !== 'page' || !cur()) return;
  if (e.target.matches?.('input,textarea,select,[contenteditable="true"]') || document.querySelector('dialog[open]') || state.editing) return;
  const k = e.key.toLowerCase(), a = cur().annots.find(x => x.id === state.annSel);
  if (!a || (k !== 'c' && k !== 'd' && k !== 'x') || (k !== 'd' && getSelection()?.toString())) return;   // markierter Text: normales Kopieren
  if (a.type === 'rd' || a.cover) return;   // Schwärzungen und „Text ändern“ nicht vervielfältigen
  e.preventDefault();
  if (k === 'd') return pasteAnn(a);
  annClip = JSON.parse(JSON.stringify(a));
  if (k === 'x') { pushUndo(cur()); cur().annots = cur().annots.filter(x => x !== a); state.annSel = null; state.dirty = true; renderAnns(); }
  status(I18N.t(k === 'x' ? 'Objekt ausgeschnitten – Strg+V fügt es ein (auch auf einer anderen Seite).' : 'Objekt kopiert – Strg+V fügt es ein (auch auf einer anderen Seite).'));
});
addEventListener('drop', e => {
  document.body.classList.remove('dropping');
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  // Verweise für „Zuletzt geöffnet“ (nur Chrome/Edge; muss noch während des Ereignisses abgefragt werden)
  const hs = [...e.dataTransfer.items].filter(i => i.kind === 'file' && i.getAsFileSystemHandle).map(i => i.getAsFileSystemHandle().catch(() => null));
  const files = [...e.dataTransfer.files];
  Promise.all(hs).then(l => {
    const fh = l.filter(h => h && h.kind === 'file');
    files.forEach(f => { const h = fh.find(x => x.name === f.name); if (h) window.pdfmyHandles?.set(f, h); });
    (window.openWithChoice || importFiles)(files);
    window.rememberRecent?.(fh);
  });
});
/* Speicher von pdf.js freigeben (app-v388): vorher blieb jedes geöffnete Dokument bis zum Schließen des Fensters im Speicher.
   Erst nach 30 s und nur, was weder der aktuelle Reiter, ein anderer Reiter noch „Wieder öffnen“ (20 s) braucht. */
function freeDocsLater(docs) {
  const old = (docs || []).filter(d => d?.js);
  if (old.length) setTimeout(() => {
    const live = new Set([...(state.docs || []), ...(window.liveDocs?.() || [])].map(d => d?.js).filter(Boolean));
    for (const d of old) if (d.js && !live.has(d.js)) { try { d.js.destroy(); } catch {} }
  }, 30000);
}
function freeJsLater(js) { if (js) setTimeout(() => { if (!(state.docs || []).some(d => d?.js === js) && !(window.liveDocs?.() || []).some(d => d?.js === js)) try { js.destroy(); } catch {} }, 10000); }
function resetDoc() {
  freeDocsLater(state.docs);
  if ($('#taskBar')) $('#taskBar').hidden = true;   // Aufgabenleiste gehört zum vorigen Dokument
  $('#assignee').value = ''; $('#akte').value = ''; state.akteTouched = false; $('#tags').value = '';
  $('#formHint').hidden = true;
  Object.assign(state, { files: [], filesDirty: false, marks: null, einv: null, assignee: '', akte: '', fromArchive: null, tags: '', cf: {}, cfTouched: false, pages: [], docs: [], sel: -1, annSel: null, editing: null, crop: null, undo: [], touched: {}, fristOff: false, fristWhy: '', dirty: false, meta: emptyMeta(),
    picked: new Set(), anchor: null, view: 'page', intent: null, inputBytes: 0, fromScanner: false, scanDone: false, autoArmed: null, wv: '', metaShown: false, letterLikeWas: undefined, formJumped: false });
  if ($('#m-wv')) $('#m-wv').value = '';
  window.cfRender?.(); window.reqReset?.();
  setLbl('#btnGrid', 'Seitenübersicht'); renderForm();
  $('#anaHint').textContent = ''; refresh();
}
$('.brand').title = 'Zur Startseite';
$('.brand').addEventListener('click', () => { if (state.pages.length) $('#btnNew').click(); else window.scrollTo(0, 0); });
$('#btnNew').onclick = () => {
  if (state.dirty && state.pages.length && !confirm('Aktuelles Dokument verwerfen? Es wurde noch nicht gespeichert.')) return;
  resetDoc(); status('Bereit.');
};
addEventListener('beforeunload', e => { if ((state.dirty && state.pages.length) || window.Camera?.shots?.length) { e.preventDefault(); e.returnValue = ''; } });
// "Öffnen mit" für die installierte App
// Doppelklick im Explorer/Finder (installierte App): neue Datei ersetzt das offene Dokument – nach Rückfrage, wenn ungespeichert
// Übergebene Datei sofort vollständig einlesen: Outlook (v. a. am Mac) legt Anhänge nur als kurzlebige Kopie ab und entfernt
// oder sperrt sie wieder – ein späteres Lesen (z. B. nach der Auswahl „Wie öffnen?“) scheitert dann mit „NotReadableError“.
async function readNow(h, tries = 5) {
  for (let i = 0; ; i++) {
    try { const f = await h.getFile(), buf = await f.arrayBuffer(); return new File([buf], f.name, { type: f.type, lastModified: f.lastModified }); }
    catch (e) { if (i >= tries - 1 || e.name === 'NotFoundError') throw e; await new Promise(r => setTimeout(r, 250 * (i + 1))); }   // Datei wird evtl. noch geschrieben
  }
}
window.readNow = readNow;
const noRead = e => ['NotReadableError', 'NotFoundError', 'SecurityError'].includes(e?.name);
// Darf der Browser die übergebene Datei nicht lesen (Outlook-Anhang im geschützten Ordner am Mac, neues Outlook unter Windows,
// Thunderbird-Anhang in /tmp bei Chromium als Snap): pdfmy Scan sucht die frisch abgelegte Datei gleichen Namens
// und reicht sie über 127.0.0.1 nach (ab Windows 1.8.7, Mac/Linux 1.1.7). Die Datei verlässt das Gerät nicht.
// Seit Chrome 157 (Fehlerbericht 10.11.2026) darf der Browser übergebene Dateien aus Programmordnern (AppData, ProgramData –
// Outlook-Kopien, Drucker „PDFMy“) gar nicht lesen. Darum nach dem ersten Fehlversuch sofort pdfmy Scan fragen statt erst
// fünfmal zu warten (spart 2–3 s); findet pdfmy Scan nichts, wie bisher erneut selbst versuchen (Datei evtl. noch im Entstehen).
async function readLaunched(h) {
  let first;
  try { return await readNow(h, 1); }
  catch (e) { if (!noRead(e)) throw e; first = e; }
  {
    // Warum es nicht klappt, für eine genaue Meldung merken: pdfmy Scan fehlt/zu alt, kein Zugriff (macOS-Datenschutz) oder Datei nicht gefunden
    let why = 'nohelper';
    try {
      if (!state.scanVersion && typeof scanHelperRunning === 'function') await scanHelperRunning();
      if (state.scanVersion && verLess(state.scanVersion, state.scanMac ? '1.1.7' : '1.8.7')) why = 'old';
      else if (state.scanVersion) {
        const r = await scanApi('/attachment?name=' + encodeURIComponent(h.name), {}, 20000);
        const ext = (h.name.match(/\.(\w+)$/) || [])[1]?.toLowerCase(), type = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff' }[ext] || '';
        if (r.ok) { const b = await r.blob(); if (b.size) return new File([b], h.name, { type }); }
        const j = await r.json().catch(() => ({}));
        why = j.denied ? 'denied' : 'notfound';
      }
    } catch {}
    try { return await readNow(h, 4); }
    catch (e) {
      const err = noRead(e) ? e : first;
      try { err.pdfmyWhy = why; } catch {}
      throw err;
    }
  }
}
window.readLaunched = readLaunched;
// Meldung je nach Ursache – mit dem passenden Ausweg (Ursache aus readLaunched)
const unreadable = (name, e) => {
  if (!noRead(e)) return `Fehler bei ${name}: ${e?.message || e}`;
  // Ausdruck über den Drucker „PDFMy“ (pdfmy Scan legt ihn als „Druck JJJJ-MM-TT …pdf“ ab) – hier nicht von Outlook reden
  if (/^Druck \d{4}-\d\d-\d\d/.test(name)) {
    const w = e?.pdfmyWhy;
    if (w === 'old') return `Der Ausdruck „${name}“ konnte nicht geöffnet werden – das installierte pdfmy Scan (${state.scanVersion}) ist zu alt. Bitte aktualisieren (pdfmy.de/scanner.html) und noch einmal drucken.`;
    if (w === 'nohelper') return `Der Ausdruck „${name}“ konnte nicht geöffnet werden – pdfmy Scan läuft nicht. Bitte starten und noch einmal drucken.`;
    return `Der Ausdruck „${name}“ konnte nicht geöffnet werden. Bitte noch einmal drucken; hilft das nicht, über „Problem melden“ Bescheid geben.`;
  }
  const head = `„${name}“ konnte nicht gelesen werden – Outlook legt Anhänge in einem geschützten Ordner ab, den der Browser nicht lesen darf.`, save = 'Sofort-Lösung: den Anhang in Outlook sichern („Speichern unter“) und dann öffnen.';
  const why = e?.pdfmyWhy;
  if (why === 'denied') return `${head} pdfmy Scan läuft, aber macOS verweigert ihm den Zugriff auf die Outlook-Anhänge. Dauerhafte Lösung: „PDFMy (pdfmy Scan)“ als Standardprogramm für PDF-Dateien einstellen (Menü → „Als Standard für PDFs festlegen …“) – dann gibt Outlook die Datei direkt weiter. Alternativ in den Systemeinstellungen → Datenschutz & Sicherheit → Festplattenvollzugriff „perl“ erlauben. ${save}`;
  if (why === 'notfound') return `${head} pdfmy Scan hat die Datei nicht gefunden – Outlook hat die vorübergehende Kopie vermutlich schon entfernt. Bitte den Anhang in Outlook noch einmal öffnen. ${save}`;
  if (why === 'old') return `${head} Das installierte pdfmy Scan (${state.scanVersion}) ist zu alt, um solche Anhänge nachzureichen – bitte aktualisieren (Anleitung: pdfmy.de/scanner.html). ${save}`;
  return `${head} pdfmy Scan, das solche Anhänge automatisch nachreicht, läuft auf diesem Gerät nicht – bitte starten oder installieren (Anleitung: pdfmy.de/scanner.html). ${save}`;
};
window.unreadable = unreadable;
// „Fehler melden“ von Hilfe- und Webseiten: ./?melden öffnet das Melde-Fenster (mit Versionen und Protokoll)
addEventListener('load', () => {
  const q = new URLSearchParams(location.search); if (!q.has('melden')) return;
  q.delete('melden'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
  let n = 0; const go = () => window.openReport ? setTimeout(() => window.openReport(''), 400) : ++n < 50 && setTimeout(go, 200);   // warten, bis pro.js geladen ist
  go();
});
// Android: über „Teilen“ / „Öffnen mit → PDFMy“ übergebene Dateien (share_target; der Service Worker hat sie kurz im Gerätespeicher abgelegt)
addEventListener('load', async () => {   // erst wenn alle Programmteile geladen sind
  const q = new URLSearchParams(location.search);
  if (!q.has('geteilt')) {
    // Liegt noch eine geteilte Datei von einer gescheiterten Übernahme? Nicht unbemerkt im Gerätespeicher lassen (app-v388)
    try {
      if (VIEW_ONLY || !(await caches.has('pdfmy-teilen'))) return;
      const c = await caches.open('pdfmy-teilen'), keys = await c.keys(); if (!keys.length) return caches.delete('pdfmy-teilen');
      if (!confirm(I18N.t(`Eine geteilte Datei wartet noch auf dem Gerät (${keys.length}). Jetzt öffnen? „Abbrechen“ löscht sie.`))) return caches.delete('pdfmy-teilen');
    } catch { return; }
  }
  history.replaceState(null, '', location.pathname + location.hash);
  state.importing = (state.importing || 0) + 1;   // kein Update-Neuladen, bis die Datei übernommen ist
  try {
    const c = await caches.open('pdfmy-teilen'), files = [];
    for (const req of await c.keys()) { const res = await c.match(req); const name = decodeURIComponent(res.headers.get('x-name') || 'Datei'); files.push(new File([await res.blob()], name, { type: res.headers.get('content-type') || '' })); }
    if (!files.length) {
      // Grund vom Service Worker (app-v324, Fehlerbericht 20.11.2026 Android): Link/Text statt Datei, leere Übergabe, fremde Seite
      const grund = q.get('grund') || '', was = q.get('inhalt') || '';
      logLine(`Teilen ohne Datei (Grund: ${grund || 'unbekannt'}${was ? ', erhalten: ' + was : ''})`);
      const msg = grund === 'text' ? 'Geteilt wurde ein Link oder Text, keine Datei. Bitte die Datei selbst teilen (z. B. lange auf die Datei tippen → Teilen → PDFMy) oder in PDFMy „Öffnen“ wählen.'
        : grund === 'fremd' ? 'Die Übergabe kam von einer fremden Webseite und wurde aus Sicherheitsgründen nicht angenommen.'
        : 'Es wurde keine Datei übergeben – bitte noch einmal „Teilen → PDFMy“ wählen. Klappt es nicht, die Datei in PDFMy über „Öffnen“ wählen.';
      status(msg); toast(msg, 9000); return;
    }
    await importFiles(files);
    await caches.delete('pdfmy-teilen');   // erst nach dem Import löschen – scheitert er, liegt die Datei beim nächsten Start noch da
  } catch (e) { console.warn('Geteilte Datei', e); status(`Die geteilte Datei ließ sich nicht übernehmen: ${e.message}`); }
  finally { state.importing--; }
});
// Android-App: aus anderen Apps geöffnete oder geteilte Dateien
if (NATIVE) { const take = () => NATIVE.opened().then(fs => { if (fs.length) (window.openWithChoice || importFiles)(fs); }).catch(e => status(e.message)); addEventListener('pdfmyOpen', take); setTimeout(take, 0); }
if ('launchQueue' in window) launchQueue.setConsumer(async params => {
  // Schnellstart aus der Taskleiste (Rechtsklick → „Scannen“, „Zusammenfügen“ …): läuft die App schon, kommt die Adresse hierher statt als Seitenaufruf
  if (!params.files?.length) {
    const t = params.targetURL || '';
    if (/[?&]start=/.test(t)) { window.pdfmyStartUrl = t; window.pdfmyStart?.(); }
    // Rechtsklick im Explorer „In PDFMy zusammenfügen“ (pdfmy Scan): Kennwörter im #-Teil → js/pro.js openFromHash
    else if (/#open=[a-f0-9,]+(&task=[a-z]+)?$/.test(t)) location.hash = new URL(t).hash;
    return;
  }
  let files;
  try { files = await Promise.all(params.files.map(readLaunched)); }
  catch (e) {
    console.warn('Datei übernehmen', e); status(unreadable(params.files[0]?.name || 'Datei', e));
    // Dauerhafte Lösung anbieten: Ist nicht „PDFMy (pdfmy Scan)“ Standard (sondern z. B. die Chrome-App), gibt Outlook die Datei
    // direkt an den Browser – ohne den Umweg über pdfmy Scan, der sie sichern könnte
    if (noRead(e) && !state.pdfDefault && typeof scanHelperRunning === 'function' && await scanHelperRunning() && !state.pdfDefault &&
      confirm('Damit sich Anhänge aus Outlook künftig zuverlässig öffnen, sollte „PDFMy (pdfmy Scan)“ das Standardprogramm für PDF-Dateien sein.\n\nJetzt einstellen?')) $('#btnDefaultPdf')?.click();
    return;
  }
  files.forEach((f, i) => window.pdfmyHandles?.set(f, params.files[i]));
  window.rememberRecent?.(params.files);
  if (window.openWithChoice) return window.openWithChoice(files);
  await importFiles(files);
});
// Import-Schnittstelle für die Browser-Erweiterung „PDFMy öffnen“ (tools/pdfmy-extension): Deren Content-Script reicht
// die im Browser geladene PDF per postMessage aus demselben Fenster herein – die Datei verlässt das Gerät nicht.
// Nur Nachrichten aus diesem Fenster und dieser Herkunft; fremde Frames und Fenster werden ignoriert.
/* Gastgeber-Schnittstelle (app-v254): Office-Add-in (Outlook, Word, Excel, PowerPoint; tools/pdfmy-office), Thunderbird
   (tools/pdfmy-thunderbird) und Teams betten PDFMy auf pdfmy.de ein bzw. öffnen es und reichen die Datei auf dem Gerät herein.
   Angenommen wird nur aus diesem Fenster (Content-Script) oder vom Elternfenster derselben Herkunft (Seite /office/ auf pdfmy.de).
   Kann der Gastgeber das Ergebnis zurücknehmen ('pdfmy:host' mit Aktion 'attach'), erscheint „An E-Mail anhängen“. */
const fromHost = e => e.origin === location.origin && (e.source === window || (window.parent !== window && e.source === window.parent));
let hostTarget = null;
const OPEN_EXT = /^(pdf|docx|xlsx|doc|xls|pptx|ppsx|potx|odt|ods|odp|rtf|txt|csv|md|epub|xps|oxps|png|jpe?g|gif|webp|bmp|tiff?|heic|heif|xml|eml|msg)$/;
addEventListener('message', e => {
  if (!fromHost(e)) return;
  const d = e.data, back = e.source;
  if (d?.type === 'pdfmy:ping') return back.postMessage({ type: 'pdfmy:ready' }, location.origin);
  if (d?.type === 'pdfmy:host') {
    hostTarget = Array.isArray(d.actions) && d.actions.includes('attach') ? back : null;
    $('#btnHost').hidden = !hostTarget; $('#btnHost').disabled = !state.pages.length;
    return;
  }
  if (d?.type === 'pdfmy:host-result') return status(d.ok ? 'Das PDF hängt jetzt an der E-Mail.' : 'Anhängen hat nicht geklappt – bitte speichern und von Hand anhängen.');
  if (d?.type !== 'pdfmy:open-file' || VIEW_ONLY) return;   // Betrachter-Modus: js/ansicht.js öffnet
  if (d.error) return status(`PDF konnte nicht übernommen werden: ${d.error}`);
  if (!(d.bytes instanceof ArrayBuffer) || !d.bytes.byteLength) return status('PDF konnte nicht übernommen werden: Datei ist leer.');
  const name = String(d.name || 'Dokument.pdf').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180);
  if (state.dirty && state.pages.length && !confirm(`„${name}“ öffnen? Der aktuelle Brief wurde noch nicht gespeichert und wird verworfen.`)) return;
  resetDoc(); state.intent = null;
  // Office-Dateien (z. B. Excel aus dem Add-in) behalten ihre Endung und werden umgewandelt; alles andere gilt als PDF
  const ext = (/\.([a-z0-9]{2,5})$/i.exec(name)?.[1] || '').toLowerCase(), keep = OPEN_EXT.test(ext);
  // Das Original liegt weiter auf der Webseite: erst eigene Änderungen gelten als „nicht gespeichert“ (kein Rückfrage-Dialog bei „Zurück“)
  importFiles([new File([d.bytes], keep ? name : name + '.pdf', { type: !keep || ext === 'pdf' ? 'application/pdf' : '' })]).then(() => { state.dirty = false; if (hostTarget) $('#btnHost').disabled = !state.pages.length; });
});
// Fertiges PDF an den Gastgeber zurückgeben (Outlook/Thunderbird hängen es an die E-Mail an)
async function hostReturn() {
  if (!state.pages.length || !hostTarget) return;
  try {
    status('PDF für die E-Mail wird erstellt …');
    if (ocrRunning) await runOcrAll();
    const out = await buildPdf(docPages(), state.meta, { noOcr: true, onPage: () => {} }), name = filename();
    const buf = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
    hostTarget.postMessage({ type: 'pdfmy:host-action', id: 'attach', name, bytes: buf }, location.origin, [buf]);
    state.dirty = false; status(`„${name}“ wird an die E-Mail angehängt …`);
  } catch (err) { console.error(err); status(`Anhängen nicht möglich: ${err.message}`); }
}
$('#btnHost').onclick = hostReturn;
document.documentElement.dataset.pdfmyImport = '1';
postMessage({ type: 'pdfmy:ready' }, location.origin);

/* ---------- Startseite: Hinweis auf eigene Angebote ---------- */
// Alle Texte stehen fest in der Seite, nichts wird nachgeladen oder gezählt. Je Aufruf ein zufällig gewählter Hinweis, kein Wechsel während man arbeitet.
// Nichts wird im Browser gespeichert (15.11.2026): Ein Zähler für Werbung wäre nach § 25 TDDDG nicht „unbedingt erforderlich“
// (DSK-Orientierungshilfe Digitale Dienste 1.2, Rn. 74, 78, 86) und bräuchte eine Einwilligung. Alten Zähler entfernen.
{ const ads = [...document.querySelectorAll('.promo')], i = Math.floor(Math.random() * ads.length);
  ads.forEach((a, k) => { a.hidden = k !== i; }); LS.del('promoNext'); }

/* ---------- Startseite: Aufgaben ---------- */
const INTENTS = {
  scan: 'image/*,application/pdf,.pdf,.xml,.eml,.msg', merge: 'application/pdf,.pdf', mergesmall: 'application/pdf,.pdf', zipper: 'application/pdf,.pdf', organize: 'application/pdf,.pdf,image/*',
  compress: 'application/pdf,.pdf', img2pdf: 'image/*', pdf2img: 'application/pdf,.pdf', redact: 'application/pdf,.pdf,image/*',
  sign: 'application/pdf,.pdf,image/*', form: 'application/pdf,.pdf', protect: 'application/pdf,.pdf', unlock: 'application/pdf,.pdf',
  stamp: 'application/pdf,.pdf', pdfa: 'application/pdf,.pdf,image/*', a11y: 'application/pdf,.pdf,image/*', preflight: 'application/pdf,.pdf,image/*', text: 'application/pdf,.pdf,image/*',
  docx: 'application/pdf,.pdf,image/*', bates: 'application/pdf,.pdf,image/*',
  booklet: 'application/pdf,.pdf,image/*', nup: 'application/pdf,.pdf,image/*', poster: 'application/pdf,.pdf,image/*', a4: 'application/pdf,.pdf,image/*', trim: 'application/pdf,.pdf,image/*', gray: 'application/pdf,.pdf,image/*', invert: 'application/pdf,.pdf,image/*', labels: 'application/pdf,.pdf,image/*', clean: 'application/pdf,.pdf,image/*', flat: 'application/pdf,.pdf,image/*', ai: 'application/pdf,.pdf,image/*',
  bewerbung: 'application/pdf,.pdf,image/*,.docx,.doc,.odt,.rtf,.txt',
  compare: 'application/pdf,.pdf,image/*', split: 'application/pdf,.pdf', batch: 'application/pdf,.pdf,image/*', imgout: 'application/pdf,.pdf', repair: 'application/pdf,.pdf',
};
document.querySelectorAll('[data-intent]').forEach(b => b.onclick = () => {
  state.intent = b.dataset.intent;
  const inp = $('#intentIn'); inp.accept = INTENTS[state.intent]; inp.multiple = true; inp.click();
});
$('#intentIn').onchange = e => {
  const files = [...e.target.files]; e.target.value = '';
  if (state.intent === 'compare') return compareFiles(files);      // js/pro.js
  if (state.intent === 'batch') return batchFiles(files);
  importFiles(files);
};
$('#dropIn').onchange = e => { state.intent = null; importFiles([...e.target.files]); e.target.value = ''; };

/* ---------- Bewerbungen (app-v359) ----------
   Bewerbungsmappe: Teile erkennen (Anschreiben, Lebenslauf, Zeugnisse …), in die übliche Reihenfolge bringen, je Teil ein Lesezeichen,
   Dateiname „Bewerbung_Vorname_Nachname“, klein speichern, danach Vorabprüfung „Bewerbung“. Liste der Bewerbungen als Nachweis der
   Eigenbemühungen für Jobcenter und Agentur für Arbeit. Logik in js/bewerbung.js. */
/* Sprache der Dokumente (app-v366): Lebenslauf und Bewerbungsmappe auf Deutsch (Standard) oder Englisch – unabhängig von der Oberfläche.
   Wer PDFMy auf Arabisch, Ukrainisch … bedient, bekommt seine Unterlagen trotzdem auf Deutsch für Arbeitgeber, Jobcenter und Agentur für Arbeit. */
const ausgabeSprache = () => { const v = LS.get('docLang', 'de'); return Bewerbung.DOC_LANGS.includes(v) ? v : 'de'; };
const docLangSync = () => {
  for (const s of document.querySelectorAll('.docLangSel')) s.value = ausgabeSprache();
  const notDe = !/^de\b/.test(I18N.lang);
  for (const p of document.querySelectorAll('.lvNotDe, .bwgNotDe')) p.hidden = !notDe;
};
for (const s of document.querySelectorAll('.docLangSel')) s.addEventListener('change', e => { LS.set('docLang', e.target.value); docLangSync(); });
docLangSync();
/* Land (app-v367, js/land.js): Funktionen je Land ein-/ausblenden und benennen; Auswahl unter „Mehr → Land“ */
{
  const sel = $('#landSel'), cur = Land.get(), h = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  sel.innerHTML = Land.LAENDER.map(([c, n]) => `<option value="${c}"${c === cur ? ' selected' : ''}>${h(I18N.t(n))}</option>`).join('');
  sel.onclick = e => e.stopPropagation();
  sel.onchange = () => { Land.set(sel.value); Land.apply(); status(I18N.t(`Land: ${I18N.t(Land.LAENDER.find(([c]) => c === sel.value)[1])} – Funktionen und Bezeichnungen sind angepasst.`)); };
  Land.apply();
}
/* QR-Rechnung (Schweiz, js/qrrechnung.js – app-v367): Zahlteil mit Empfangsschein; eigene Seite oder an die geöffnete Rechnung angehängt */
{
  const F = { konto: 'qrrKonto', eName: 'qrrEName', eStr: 'qrrEStr', eNr: 'qrrENr', ePlz: 'qrrEPlz', eOrt: 'qrrEOrt', eLand: 'qrrELand', sprache: 'qrrSprache' };
  const qrUtf8 = t => { qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; const q = qrcode(0, 'M'); q.addData(t, 'Byte'); q.make(); return q; };
  const daten = () => {
    const v = id => $('#' + id).value.trim(), betrag = v('qrrBetrag').replace(/['’\s]/g, '').replace(',', '.');
    return { konto: v('qrrKonto'), empfaenger: { name: v('qrrEName'), strasse: v('qrrEStr'), nr: v('qrrENr'), plz: v('qrrEPlz'), ort: v('qrrEOrt'), land: v('qrrELand') },
      betrag: betrag === '' ? '' : +betrag, waehrung: v('qrrWaehrung'), sprache: v('qrrSprache'), referenz: v('qrrRef'), mitteilung: v('qrrMitt'),
      zahler: v('qrrZName') ? { name: v('qrrZName'), strasse: v('qrrZStr'), nr: v('qrrZNr'), plz: v('qrrZPlz'), ort: v('qrrZOrt'), land: v('qrrZLand') || 'CH' } : null };
  };
  window.qrrOpen = () => {
    closeMenu?.();
    const g = LS.get('qrrEmpf', {}) || {}; { const l = (I18N.lang || 'de').slice(0, 2); $('#qrrSprache').value = QrRechnung.SPRACHEN.includes(l) ? l : 'de'; } for (const [k, id] of Object.entries(F)) if (g[k] != null) $('#' + id).value = g[k];
    if (!$('#qrrEName').value) { const p = LS.get('profile', {}) || {}; $('#qrrEName').value = p.firma || [p.vorname, p.nachname].filter(Boolean).join(' '); $('#qrrEStr').value = p.strasse || ''; $('#qrrENr').value = p.hausnr || ''; $('#qrrEPlz').value = p.plz || ''; $('#qrrEOrt').value = p.ort || ''; }
    $('#qrrAnhangL').hidden = !state.pages.length; $('#qrrMsg').textContent = ''; $('#qrrDlg').showModal(); ($('#qrrKonto').value ? $('#qrrBetrag') : $('#qrrKonto')).focus();
  };
  $('#btnQrr').onclick = () => window.qrrOpen();
  $('#qrrClose').onclick = () => $('#qrrDlg').close();
  // Referenz aus der Rechnungsnummer: QR-Referenz bei QR-IBAN, sonst Creditor Reference (RF)
  $('#qrrRefMach').onclick = () => {
    const nr = $('#qrrNr').value.trim(); if (!nr) { $('#qrrNr').focus(); return; }
    if (QrRechnung.ibanOk($('#qrrKonto').value) && QrRechnung.istQrIban($('#qrrKonto').value)) $('#qrrRef').value = QrRechnung.refAnzeige('QRR', QrRechnung.qrrAus(nr));
    else { const s = nr.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 21), r = (s + 'RF00').replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55)); let m = 0; for (const d of r) m = (m * 10 + +d) % 97; $('#qrrRef').value = 'RF' + String(98 - m).padStart(2, '0') + s; }
    if (!$('#qrrMitt').value) $('#qrrMitt').value = I18N.t(`Rechnung ${nr}`);
  };
  $('#qrrForm').onsubmit = async ev => {
    ev.preventDefault();
    const d = daten(), fehler = QrRechnung.pruefe(d);
    if (fehler.length) { $('#qrrMsg').textContent = fehler.map(f => I18N.t(f)).join(' '); return; }
    LS.set('qrrEmpf', Object.fromEntries(Object.entries(F).map(([k, id]) => [k, $('#' + id).value.trim()])));
    try {
      await loadQrcode();
      const titel = d.mitteilung || 'QR-Rechnung', bytes = await QrRechnung.pdf(PDFLib, d, { qr: qrUtf8, titel: state.pages.length && $('#qrrAnhang').checked ? '' : titel });
      $('#qrrDlg').close();
      if (state.pages.length && $('#qrrAnhang').checked) {
        await importFiles([new File([bytes], 'QR-Zahlteil.pdf', { type: 'application/pdf' })]);
        status(I18N.t('QR-Zahlteil als letzte Seite angehängt – jetzt speichern oder senden.'));
      } else {
        const where = await deliver(bytes, (titel.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'QR-Rechnung') + '.pdf', 'application/pdf');
        if (where) status(I18N.t(`Gespeichert: ${where}`));
      }
    } catch (e) { console.error(e); $('#qrrMsg').textContent = I18N.t('QR-Rechnung nicht möglich: ') + e.message; }
  };
}
window.ausgabeSprache = ausgabeSprache;
const bwgPerson = () => { const p = LS.get('profile', {}) || {}; return [p.vorname, p.nachname].filter(Boolean).join(' ') || S.author || ''; };
function bwgMappe() {
  const groups = []; let g = null;
  for (const p of state.pages) { const k = p.kind === 'pdf' ? 'd' + p.docIdx : p.srcName || p.label; if (!g || g.key !== k) groups.push(g = { key: k, pages: [] }); g.pages.push(p); }
  const teile = groups.map(gr => {
    const first = gr.pages[0], doc = first.kind === 'pdf' ? state.docs[first.docIdx] : null, name = doc?.name || first.srcName || first.label || '';
    return { ...gr, name, kind: Bewerbung.kindOf(gr.pages.slice(0, 2).map(pageText).join('\n'), name) };
  });
  const sorted = Bewerbung.order(teile), titles = Bewerbung.titles(sorted, ausgabeSprache());
  state.pages = sorted.flatMap(t => t.pages);
  state.marks = sorted.map((t, i) => ({ pid: t.pages[0].id, title: titles[i], level: 0 }));
  const an = sorted.find(t => t.kind === 'anschreiben'), txt = an ? an.pages.map(pageText).join('\n') : '';
  state.bwg = { firma: Bewerbung.employer(txt), stelle: Bewerbung.position(txt) };
  state.dirty = true; refresh(); setView('grid');
  status(I18N.t(`Bewerbungsmappe: ${sorted.length} Teil(e) geordnet – ${titles.join(', ')}. Reihenfolge per Ziehen ändern, dann „Fertig“.`));
}
window.bwgMappe = bwgMappe; window.bwgPerson = bwgPerson;
// „Fertig“ in der Aufgabenleiste: klein speichern, Dateiname für Portale
window.bwgExport = () => {
  openExport({ size: 'small' });
  $('#x-name').value = Bewerbung.fileName(bwgPerson(), '', ausgabeSprache()).replace(/\.pdf$/, ''); $('#x-name').dataset.touched = '1';
};
const bwgEsc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BWG_KEY = 'bewerbungen';
const bwgList = () => { const v = LS.get(BWG_KEY, []); return Array.isArray(v) ? v : []; };
let bwgEdit = -1;
function bwgRender() {
  const l = bwgList(), de = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('.') : bwgEsc(d || '');
  $('#bwgList').innerHTML = l.length ? `<thead><tr><th>${bwgEsc(I18N.t('Datum'))}</th><th>${bwgEsc(I18N.t('Arbeitgeber'))}</th><th>${bwgEsc(I18N.t('Stelle'))}</th><th>${bwgEsc(I18N.t('Ergebnis'))}</th><th></th></tr></thead><tbody>` +
    l.map((e, i) => `<tr><td>${de(e.datum)}</td><td>${bwgEsc([e.arbeitgeber, e.ort].filter(Boolean).join(', '))}</td><td>${bwgEsc(e.stelle || '')}</td><td>${bwgEsc(I18N.t(e.ergebnis || ''))}</td><td style="white-space:nowrap"><button type="button" data-e="${i}" title="${bwgEsc(I18N.t('Ändern'))}" aria-label="${bwgEsc(I18N.t('Ändern'))}">✎</button> <button type="button" data-d="${i}" title="${bwgEsc(I18N.t('Löschen'))}" aria-label="${bwgEsc(I18N.t('Löschen'))}">✕</button></td></tr>`).join('') + '</tbody>'
    : `<tbody><tr><td>${bwgEsc(I18N.t('Noch keine Bewerbung eingetragen.'))}</td></tr></tbody>`;
  $('#bwgMsg').textContent = l.length ? I18N.t(`${l.length} Bewerbung(en) eingetragen.`) : '';
}
function bwgFill(e = {}) {
  $('#bwgDatum').value = e.datum || new Date().toISOString().slice(0, 10); $('#bwgFirma').value = e.arbeitgeber || ''; $('#bwgOrt').value = e.ort || '';
  $('#bwgStelle').value = e.stelle || ''; $('#bwgArt').value = e.art || 'Online-Portal'; $('#bwgQuelle').value = e.quelle || ''; $('#bwgErgebnis').value = e.ergebnis || 'offen'; $('#bwgNotiz').value = e.notiz || '';
}
window.bwgOpen = (pre = {}) => {
  bwgEdit = -1; bwgFill(pre); $('#bwgAdd').textContent = I18N.t('Eintragen'); $('#bwgNeu').hidden = true;
  const today = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (!$('#bwgVon').value) $('#bwgVon').value = iso(new Date(today.getFullYear(), today.getMonth(), 1));
  if (!$('#bwgBis').value) $('#bwgBis').value = iso(today);
  $('#bwgName').value = LS.get('bwgName', '') || bwgPerson(); $('#bwgNr').value = LS.get('bwgNr', '');
  leseSelectFill($('#bwgLese')); Land.apply();
  bwgRender(); $('#bwgDlg').showModal(); (pre.arbeitgeber ? $('#bwgStelle') : $('#bwgFirma')).focus();
};
$('#btnBwg').onclick = () => window.bwgOpen();
// Menü „Bewerbungsmappe …“: ist schon ein Dokument offen, dieses ordnen – sonst Dateien wählen wie über die Kachel
$('#btnBwgMappe').onclick = () => {
  state.intent = 'bewerbung';
  if (state.pages.length) { bwgMappe(); window.showTask?.('bewerbung'); return; }
  const inp = $('#intentIn'); inp.accept = INTENTS.bewerbung; inp.multiple = true; inp.click();
};
$('#bwgClose').onclick = () => $('#bwgDlg').close();
$('#bwgForm').onsubmit = ev => {
  ev.preventDefault();
  const e = { datum: $('#bwgDatum').value, arbeitgeber: $('#bwgFirma').value.trim(), ort: $('#bwgOrt').value.trim(), stelle: $('#bwgStelle').value.trim(), art: $('#bwgArt').value, quelle: $('#bwgQuelle').value.trim(), ergebnis: $('#bwgErgebnis').value, notiz: $('#bwgNotiz').value.trim() };
  if (!e.arbeitgeber) return $('#bwgFirma').focus();
  const l = bwgList(); if (bwgEdit >= 0) l[bwgEdit] = e; else l.push(e);
  l.sort((a, b) => String(b.datum).localeCompare(String(a.datum))); LS.set(BWG_KEY, l);
  bwgEdit = -1; bwgFill(); $('#bwgAdd').textContent = I18N.t('Eintragen'); $('#bwgNeu').hidden = true; bwgRender(); $('#bwgFirma').focus();
};
$('#bwgNeu').onclick = () => { bwgEdit = -1; bwgFill(); $('#bwgAdd').textContent = I18N.t('Eintragen'); $('#bwgNeu').hidden = true; };
$('#bwgList').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const l = bwgList();
  if (b.dataset.d != null) { if (!confirm(I18N.t('Diese Bewerbung aus der Liste löschen?'))) return; l.splice(+b.dataset.d, 1); LS.set(BWG_KEY, l); bwgRender(); }
  else if (b.dataset.e != null) { bwgEdit = +b.dataset.e; bwgFill(l[bwgEdit]); $('#bwgAdd').textContent = I18N.t('Änderung übernehmen'); $('#bwgNeu').hidden = false; $('#bwgFirma').focus(); }
};
/* ---------- Lesefassung in der Sprache des Nutzers (app-v366) ----------
   Für Dokumente, die auf Deutsch an Behörden oder Arbeitgeber gehen (Nachweis der Eigenbemühungen, Antwortbrief aus Textbausteinen):
   dazu eine Fassung in der Sprache der Oberfläche, nur zum Verstehen. Der Browser setzt jede Schrift richtig (Arabisch und Persisch
   verbunden und von rechts nach links, Georgisch, Tigrinya …) – deshalb werden die Seiten im Canvas gezeichnet und als Bild in eine PDF
   gelegt. Oben steht deutlich: nur zum Lesen, eingereicht wird die deutsche Fassung. blocks: wie js/textpdf.js (h, p, table). */
async function lesefassungPdf(blocks, { title = '', note = '', lang = I18N.lang } = {}) {
  const info = I18N.byCode(lang) || I18N.info;
  const W = 1240, H = 1754, M = 96, dpr = 1, rtl = (info.dir || 'ltr') === 'rtl';
  const FONT = 'system-ui, "Segoe UI", "Noto Sans", "Noto Sans Arabic", "Noto Sans Ethiopic", "Noto Sans Georgian", Nyala, Sylfaen, Tahoma, sans-serif';
  const pages = []; let cv, cx, y;
  const newPage = () => {
    cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.direction = rtl ? 'rtl' : 'ltr'; cx.textBaseline = 'top'; pages.push(cv); y = M;
  };
  const font = (size, bold) => { cx.font = `${bold ? 700 : 400} ${size}px ${FONT}`; };
  const wrap = (text, width) => {
    const out = [];
    for (const para of String(text ?? '').split('\n')) {
      let line = '';
      for (const w of para.split(/\s+/).filter(Boolean)) { const t = line ? line + ' ' + w : w; if (cx.measureText(t).width <= width || !line) line = t; else { out.push(line); line = w; } }
      out.push(line);
    }
    return out;
  };
  // x0 = linker Rand der Spalte, w = Breite; bei Rechts-nach-links rechtsbündig gesetzt
  const draw = (s, x0, w, size, bold, color = '#1d2939', align) => { font(size, bold); cx.fillStyle = color; const a = align || (rtl ? 'right' : 'left'); cx.textAlign = a; cx.fillText(s, a === 'right' ? x0 + w : a === 'center' ? x0 + w / 2 : x0, y); };
  const ensure = h => { if (y + h > H - M) newPage(); };
  newPage();
  // Hinweis oben: gelber Kasten
  if (note) {
    font(22, true); const ls = wrap(note, W - 2 * M - 40), bh = ls.length * 31 + 28;
    cx.fillStyle = '#fff6e0'; cx.strokeStyle = '#d97706'; cx.lineWidth = 3; cx.fillRect(M, y, W - 2 * M, bh); cx.strokeRect(M, y, W - 2 * M, bh);
    y += 14; for (const l of ls) { draw(l, M + 20, W - 2 * M - 40, 22, true, '#5b3d00'); y += 31; } y += 30;
  }
  for (const b of blocks) {
    if (b.type === 'h') { font(40, true); for (const l of wrap(b.text, W - 2 * M)) { ensure(54); draw(l, M, W - 2 * M, 40, true); y += 54; } y += 10; continue; }
    if (b.type === 'p') {
      const size = b.small ? 18 : 24, lh = b.small ? 26 : 34; font(size, false);
      for (const l of wrap(b.text, W - 2 * M)) { ensure(lh); if (l.trim()) draw(l.replace(/\s{6,}/g, '     '), M, W - 2 * M, size, false, b.small ? '#667085' : '#1d2939'); y += lh; }
      y += 16; continue;
    }
    if (b.type === 'table') {
      const tw = W - 2 * M, ws = (b.widths || b.rows[0].map(() => 1 / b.rows[0].length)).map(f => f * tw), pad = 8;
      const xs = []; let acc = 0; for (const w of ws) { xs.push(rtl ? M + tw - acc - w : M + acc); acc += w; }
      b.rows.forEach((r, ri) => {
        const head = b.head && ri === 0; font(20, head);
        const cells = r.map((c, ci) => wrap(c, ws[ci] - 2 * pad)), rh = Math.max(1, ...cells.map(c => c.length)) * 28 + 2 * pad;
        ensure(rh);
        if (head) { cx.fillStyle = '#eef1f5'; cx.fillRect(M, y, tw, rh); }
        cx.strokeStyle = '#c9ced6'; cx.lineWidth = 1.5; cx.strokeRect(M, y, tw, rh);
        const y0 = y;
        cells.forEach((ls, ci) => { y = y0 + pad; for (const l of ls) { draw(l, xs[ci] + pad, ws[ci] - 2 * pad, 20, head); y += 28; } });
        y = y0 + rh;
      });
      y += 24;
    }
  }
  // Seiten als JPEG in eine PDF (A4)
  const doc = await PDFLib.PDFDocument.create();
  for (const c of pages) {
    const jpg = await doc.embedJpg(await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/jpeg', 0.9)));
    doc.addPage([595.28, 841.89]).drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  if (title) doc.setTitle(title);
  doc.setLanguage(info.bcp); doc.setCreator('PDFMy (pdfmy.de)'); doc.setProducer('PDFMy');
  return doc.save();
}
window.lesefassungPdf = lesefassungPdf;
// Übersetzer für eine beliebige Sprache (nicht nur die der Oberfläche): Wörterbuch i18n/<code>.json laden, exakte Schlüssel nachschlagen
const leseDicts = {};
async function leseUebersetzer(code) {
  if (code === I18N.lang) return s => I18N.t(s);
  if (!leseDicts[code]) { const r = await fetch(`i18n/${code}.json`); if (!r.ok) throw new Error(I18N.t('Die Sprache ist offline noch nicht geladen. Bitte einmal mit Internet öffnen.')); leseDicts[code] = await r.json(); }
  const d = leseDicts[code];
  return s => { const k = String(s).replace(/\s+/g, ' ').trim(); return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : s; };
}
window.leseUebersetzer = leseUebersetzer;
// Auswahl „Lesefassung in …“: Voreinstellung ist die Sprache der Oberfläche, wenn sie nicht Deutsch ist; sonst „keine“
function leseSelectFill(sel) {
  const vor = LS.get('leseLang', null) ?? (/^de\b/.test(I18N.lang) ? '' : I18N.lang);
  sel.innerHTML = `<option value="">${bwgEsc(I18N.t('keine'))}</option>` + I18N.LANGS.filter(l => l.code !== 'de').slice().sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .map(l => `<option value="${l.code}" lang="${l.code}" translate="no"${l.code === vor ? ' selected' : ''}>${bwgEsc(l.name)}</option>`).join('');
  sel.onchange = () => LS.set('leseLang', sel.value);
}
window.leseSelectFill = leseSelectFill;
// Feste Texte des Nachweises (js/bewerbung.js nachweisBlocks) – hier ausgeschrieben, damit tools/i18n-extract.js sie für die Lesefassung findet
void ['Nachweis der Eigenbemühungen', 'Zeitraum: {0} bis {1}', 'Zeitraum: gesamt', 'Nr.', 'Datum', 'Arbeitgeber', 'Stelle', 'Art', 'Ergebnis', 'Name: {0}', 'Kunden-/BG-Nummer: {0}',
  'Anzahl Bewerbungen: {0}', 'Ich versichere, dass die Angaben vollständig und richtig sind.', 'Ort, Datum', 'Unterschrift', 'Erstellt am {0} mit PDFMy (pdfmy.de) – die Angaben stammen vom Antragsteller.',
  'Lesefassung in Ihrer Sprache – nur zum Verstehen. Abgeschickt wird der deutsche Brief.', 'Sehr geehrte Damen und Herren,', 'Mit freundlichen Grüßen'];
$('#bwgPdf').onclick = async () => {
  const l = bwgList(); if (!l.length) { $('#bwgMsg').textContent = I18N.t('Noch keine Bewerbung eingetragen.'); return; }
  LS.set('bwgName', $('#bwgName').value.trim()); LS.set('bwgNr', $('#bwgNr').value.trim());
  try {
    const [fk, regular, bold, mono] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf'), asset('font:vendor/dejavu/DejaVuSansMono.ttf', 'vendor/dejavu/DejaVuSansMono.ttf')]);
    // Der Nachweis geht an eine Behörde: in Deutschland und Österreich immer auf Deutsch (Jobcenter, Agentur für Arbeit, AMS), unabhängig von der
    // Oberflächensprache. In der Schweiz in der Sprache der Dokumente, wenn Französisch (ORP) oder Italienisch (URC) gewählt ist (app-v377).
    const chLang = Land.get() === 'CH' && Bewerbung.NW_CH[ausgabeSprache()] ? ausgabeSprache() : '';
    const NW = { von: $('#bwgVon').value, bis: $('#bwgBis').value, name: $('#bwgName').value.trim(), nummer: $('#bwgNr').value.trim(), titel: Land.text('nachweisTitel'), nummerText: Land.text('nummerText') };
    const NWabgabe = chLang ? { ...NW, titel: Bewerbung.NW_CH[chLang].titel, nummerText: Bewerbung.NW_CH[chLang].nummerText, t: Bewerbung.nachweisT(chLang) } : NW;
    const blocks = Bewerbung.nachweisBlocks(l, NWabgabe);
    const pdf = await TextPdf.build(PDFLib, { blocks, title: NWabgabe.titel, fonts: { fontkit: fk, regular, bold, mono } });
    const stamp = $('#bwgBis').value || new Date().toISOString().slice(0, 10);
    const where = await deliver(pdf, (chLang ? Bewerbung.NW_CH[chLang].datei : Land.text('nachweisDatei')) + '_' + stamp + '.pdf', 'application/pdf');
    if (!where) return;
    $('#bwgMsg').textContent = I18N.t(`Gespeichert: ${where}`);
    // Zweite Fassung in der Sprache des Nutzers – zum Verstehen, nicht zum Einreichen
    const leseLang = $('#bwgLese').value;
    if (leseLang) {
      // Eigener Fehlerzweig: scheitert die Lesefassung (z. B. offline ohne Wörterbuch), bleibt klar, dass der deutsche Nachweis gespeichert ist
      try {
        const t = await leseUebersetzer(leseLang);
        const tb = Bewerbung.nachweisBlocks(l, { ...NW, t });
        const lese = await lesefassungPdf(tb, { lang: leseLang, title: t(NW.titel), note: t(Land.text('lesefassungNachweis')) });
        const w2 = await deliver(lese, `${Land.text('nachweisDatei')}_${stamp}_${leseLang}.pdf`, 'application/pdf');
        $('#bwgMsg').textContent = w2 ? I18N.t(`Zum Abgeben: ${where} (Deutsch). Für Sie zum Lesen: ${w2}`) : I18N.t(`Gespeichert: ${where}`);
      } catch (e) {
        console.warn(e);
        const grund = e instanceof TypeError ? I18N.t('Die Sprache ist offline noch nicht geladen. Bitte einmal mit Internet öffnen.') : e.message;
        $('#bwgMsg').textContent = I18N.t(`Gespeichert: ${where}`) + ' – ' + I18N.t('Lesefassung nicht möglich: ') + grund;
      }
    }
  } catch (e) { console.error(e); $('#bwgMsg').textContent = I18N.t('Nachweis nicht möglich: ') + e.message; }
};
$('#bwgCsv').onclick = async () => {
  const l = bwgList(); if (!l.length) return;
  const where = await deliver(new TextEncoder().encode(Bewerbung.toCsv(l)), 'Bewerbungen.csv', 'text/csv');
  if (where) $('#bwgMsg').textContent = I18N.t(`Gespeichert: ${where}`);
};
$('#bwgCsvIn').onclick = () => $('#bwgIn').click();
$('#bwgIn').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  // Excel speichert CSV oft in Windows-1252 („ANSI“): erst streng UTF-8, sonst windows-1252 (B44, app-v402)
  const roh = new Uint8Array(await f.arrayBuffer());
  let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(roh); } catch { txt = new TextDecoder('windows-1252').decode(roh); }
  const neu = Bewerbung.parseCsv(txt).filter(e => e.arbeitgeber || e.stelle);
  const l = bwgList(), key = e => [e.datum, e.arbeitgeber, e.stelle].join('|'), have = new Set(l.map(key));
  const add = neu.filter(e => !have.has(key(e))); l.push(...add); l.sort((a, b) => String(b.datum).localeCompare(String(a.datum))); LS.set(BWG_KEY, l);
  bwgRender(); $('#bwgMsg').textContent = I18N.t(`${add.length} Bewerbung(en) übernommen.`);
};

/* ---------- Lebenslauf (app-v361) ----------
   Tabellarischer Lebenslauf: Dialog → Bewerbung.lebenslaufPdf (js/bewerbung.js). Entwurf in LS 'lebenslauf' (nur dieser Browser),
   Foto verkleinert (max. 600 px, JPEG) im Entwurf. „In die Bewerbungsmappe übernehmen“ fügt die PDF dem Dokument hinzu und ordnet neu. */
const LV_KEY = 'lebenslauf';
const lvEsc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let lvFoto = null;   // { data: 'data:image/jpeg;base64,…' }
const LV_FIELDS = { name: 'lvName', geburt: 'lvGeburt', strasse: 'lvStrasse', ort: 'lvOrt', telefon: 'lvTel', email: 'lvMail', nationalitaet: 'lvNat', sprachen: 'lvSprachen', edv: 'lvEdv', fs: 'lvFs', sonst: 'lvSonst', interessen: 'lvInteressen', uort: 'lvUOrt' };
// „Von“ ist in diesen Sprachen als Absender/Quelle übersetzt (E-Mail) – im Lebenslauf dort das Wort für „Beginn“
const LV_VON_BEGINN = new Set(["tr", "fi", "et", "hu"]);
function lvEntryHtml(e = {}) {
  return `<div class="lvent"><div class="anlrow"><div class="field"><label>${lvEsc(I18N.t(LV_VON_BEGINN.has(I18N.lang) ? 'Beginn' : 'Von'))}<input data-k="von" value="${lvEsc(e.von)}" placeholder="${lvEsc(I18N.t('MM/JJJJ'))}"></label></div><div class="field"><label>${lvEsc(I18N.t('Bis'))}<input data-k="bis" value="${lvEsc(e.bis)}" placeholder="${lvEsc(I18N.t('MM/JJJJ oder heute'))}"></label></div></div>
    <div class="anlrow"><div class="field"><label>${lvEsc(I18N.t('Tätigkeit, Abschluss oder Kurs'))}<input data-k="titel" value="${lvEsc(e.titel)}"></label></div><div class="field"><label>${lvEsc(I18N.t('Firma, Schule oder Anbieter und Ort'))}<input data-k="wo" value="${lvEsc(e.wo)}"></label></div></div>
    <label>${lvEsc(I18N.t('Aufgaben oder Schwerpunkte (je Zeile ein Punkt, freiwillig)'))}<textarea data-k="text" rows="2">${lvEsc(e.text)}</textarea></label>
    <div class="lvrow"><span></span><button type="button" data-del="1">${lvEsc(I18N.t('Eintrag entfernen'))}</button></div></div>`;
}
function lvRenderSecs(secs) {
  // Überschriften der Abschnitte (Bewerbung.LV_ABSCHNITTE) – hier ausgeschrieben, damit tools/i18n-extract.js sie fürs Wörterbuch findet
  void ['Berufserfahrung', 'Schule und Ausbildung', 'Weiterbildung'];
  $('#lvSecs').innerHTML = Bewerbung.LV_ABSCHNITTE.map((t, i) => {
    const es = (secs?.[i]?.eintraege?.length ? secs[i].eintraege : [{}]);
    return `<h4 class="lvh">${lvEsc(I18N.t(t))}</h4><div class="lvsec" data-sec="${i}">${es.map(lvEntryHtml).join('')}<div class="lvrow"><span></span><button type="button" data-add="${i}">${lvEsc(I18N.t('Eintrag hinzufügen'))}</button></div></div>`;
  }).join('');
}
function lvRead() {
  const d = {}; for (const [k, id] of Object.entries(LV_FIELDS)) d[k] = $('#' + id).value.trim();
  d.abschnitte = Bewerbung.LV_ABSCHNITTE.map((titel, i) => ({ titel, eintraege: [...document.querySelectorAll(`#lvSecs .lvsec[data-sec="${i}"] .lvent`)].map(el => Object.fromEntries([...el.querySelectorAll('[data-k]')].map(x => [x.dataset.k, x.value.trim()]))) }));
  d.foto = lvFoto; return d;
}
const lvStore = () => { try { LS.set(LV_KEY, lvRead()); } catch (e) { console.warn('Lebenslauf merken:', e); } };
function lvFill(d) {
  const p = LS.get('profile', {}) || {};
  const pre = { name: [p.vorname, p.nachname].filter(Boolean).join(' '), strasse: [p.strasse, p.hausnr].filter(Boolean).join(' '), ort: [p.plz, p.ort].filter(Boolean).join(' '), telefon: p.telefon || '', email: p.email || '', geburt: p.geburtsdatum || '', uort: p.ort || '' };
  for (const [k, id] of Object.entries(LV_FIELDS)) $('#' + id).value = d?.[k] ?? pre[k] ?? '';
  lvFoto = d?.foto || null; $('#lvFotoImg').hidden = !lvFoto; if (lvFoto) $('#lvFotoImg').src = lvFoto.data; $('#lvFotoDel').hidden = !lvFoto;
  lvRenderSecs(d?.abschnitte);
}
window.lvOpen = () => { lvFill(LS.get(LV_KEY, null)); $('#lvMsg').textContent = ''; $('#lvDlg').showModal(); $('#lvName').focus(); };
$('#btnLv').onclick = () => window.lvOpen();
$('#lvClose').onclick = () => { lvStore(); $('#lvDlg').close(); };
$('#lvForm').addEventListener('input', () => lvStore());
$('#lvSecs').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.add != null) { b.closest('.lvrow').insertAdjacentHTML('beforebegin', lvEntryHtml()); const n = b.closest('.lvsec').querySelectorAll('.lvent'); n[n.length - 1].querySelector('input').focus(); }
  else if (b.dataset.del) { const sec = b.closest('.lvsec'); b.closest('.lvent').remove(); if (!sec.querySelector('.lvent')) sec.querySelector('.lvrow:last-child').insertAdjacentHTML('beforebegin', lvEntryHtml()); }
  lvStore();
};
$('#lvLeeren').onclick = () => { if (!confirm(I18N.t('Alle Eingaben dieses Lebenslaufs löschen und neu beginnen?'))) return; LS.set(LV_KEY, null); lvFill(null); lvStore(); };
$('#lvFotoBtn').onclick = () => $('#lvFotoIn').click();
$('#lvFotoDel').onclick = () => { lvFoto = null; $('#lvFotoImg').hidden = true; $('#lvFotoDel').hidden = true; lvStore(); };
$('#lvFotoIn').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try {
    const bmp = await loadBitmap(f), k = Math.min(1, 600 / Math.max(bmp.width, bmp.height)), c = Imaging.canvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    lvFoto = { data: c.toDataURL('image/jpeg', 0.85) }; $('#lvFotoImg').src = lvFoto.data; $('#lvFotoImg').hidden = false; $('#lvFotoDel').hidden = false; lvStore();
  } catch (e) { console.warn(e); $('#lvMsg').textContent = I18N.t('Dieses Bild lässt sich nicht verwenden.'); }
};
async function lvBuild() {
  const d = lvRead();
  if (!d.name) { $('#lvMsg').textContent = I18N.t('Bitte zuerst Ihren Namen eintragen.'); $('#lvName').focus(); return null; }
  const [fk, regular, bold] = await Promise.all([loadFontkit(), asset('font', 'vendor/DejaVuSans.ttf'), asset('font:vendor/dejavu/DejaVuSans-Bold.ttf', 'vendor/dejavu/DejaVuSans-Bold.ttf')]);
  const foto = d.foto ? { bytes: Uint8Array.from(atob(d.foto.data.split(',')[1]), c => c.charCodeAt(0)), png: false } : null;
  const z = n => String(n).padStart(2, '0'), h = new Date();
  // Überschriften und Bezeichnungen in der Sprache der Dokumente (Standard Deutsch) – nie in der Sprache der Oberfläche
  return Bewerbung.lebenslaufPdf(PDFLib, { ...d, foto, unterschriftOrt: d.uort, datum: `${z(h.getDate())}.${z(h.getMonth() + 1)}.${h.getFullYear()}`,
    kenntnisse: [{ art: 'Sprachen', wert: d.sprachen }, { art: 'Computer', wert: d.edv }, { art: 'Führerschein', wert: d.fs }, { art: 'Sonstiges', wert: d.sonst }] }, { fontkit: fk, regular, bold, lang: ausgabeSprache(), unterschrift: Land.get() !== 'CH' });
}
$('#lvSave').onclick = async () => {
  lvStore();
  try { const pdf = await lvBuild(); if (!pdf) return; const where = await deliver(pdf, (ausgabeSprache() !== 'de' ? 'CV_' : 'Lebenslauf_') + Bewerbung.fileName(lvRead().name).replace(/^Bewerbung_|\.pdf$/g, '') + '.pdf', 'application/pdf'); if (where) $('#lvMsg').textContent = I18N.t(`Gespeichert: ${where}`); }
  catch (e) { console.error(e); $('#lvMsg').textContent = I18N.t('Lebenslauf nicht möglich: ') + e.message; }
};
$('#lvForm').onsubmit = async ev => {
  ev.preventDefault(); lvStore();
  try {
    const pdf = await lvBuild(); if (!pdf) return;
    $('#lvDlg').close();
    // vorhandenen Lebenslauf aus dieser Hilfe ersetzen, dann neu ordnen
    const alt = state.pages.filter(p => p.kind === 'pdf' && state.docs[p.docIdx]?.name === 'Lebenslauf.pdf');
    if (alt.length) { state.pages = state.pages.filter(p => !alt.includes(p)); }
    state.intent = 'bewerbung';
    await importFiles([new File([pdf], 'Lebenslauf.pdf', { type: 'application/pdf' })]);
  } catch (e) { console.error(e); $('#lvMsg').textContent = I18N.t('Lebenslauf nicht möglich: ') + e.message; }
};

// Aufgaben, die eine Einstellung im Speichern-Dialog sind: direkt mit dieser Einstellung öffnen
const EXPORT_INTENTS = {
  booklet: { sheet: 'booklet' }, nup: { sheet: '2' }, poster: { sheet: 'poster4' }, a4: { a4: true }, trim: { trim: true }, gray: { gray: true }, invert: { invert: true }, labels: { roman: true },
  clean: { clean: true }, flat: { flat: true, clean: true },
};
function applyIntent() {
  if (state.intent === 'ai') return openExport({ format: 'md', ai: true, task: { title: 'Für KI vorbereiten', hint: 'Gespeichert wird Markdown mit Überschriften, Tabellen und Seitenmarken. Die Datei bleibt auf Ihrem Gerät – erst wenn Sie sie selbst bei einem KI-Dienst hochladen, verlässt der Inhalt Ihr Gerät.' } });
  if (EXPORT_INTENTS[state.intent]) return openExport({ format: 'pdf', more: true, ...EXPORT_INTENTS[state.intent] });
  window.showTask?.(state.intent);   // Aufgabenleiste: nächster Schritt, Hilfsknopf, „Fertig & speichern“ (js/pro.js)
  switch (state.intent) {
    case 'merge': setView('grid'); status(`${state.docs.length} Datei(en), ${state.pages.length} Seiten. Reihenfolge per Ziehen ändern, dann „Speichern“.`); break;
    case 'bewerbung': bwgMappe(); break;
    case 'mergesmall': setView('grid'); status(`${state.docs.length} Datei(en), ${state.pages.length} Seiten. Reihenfolge prüfen, dann „Fertig“.`); break;
    case 'zipper': setView('grid'); window.zipperPages?.(false); break;
    case 'organize': setView('grid'); status('Seiten anklicken (Strg/Umschalt für mehrere), ziehen, drehen, löschen – dann „Speichern“.'); break;
    case 'img2pdf': setView('grid'); status('Reihenfolge prüfen, dann „Speichern“.'); break;
    case 'compress': openExport({ size: 'small' }); break;
    case 'pdf2img': openExport({ format: 'img' }); break;
    case 'imgout': window.extractImages?.(); break;
    case 'repair': status(state.docs.some(d => d.repaired) ? 'Reparierte Seiten prüfen, dann speichern.' : 'Die Datei ist in Ordnung – keine Reparatur nötig. Beim Speichern wird sie sauber neu geschrieben.'); openExport({ format: 'pdf' }); break;
    case 'redact': setTool('rd'); status('Bereiche aufziehen – oder „Persönliche Daten finden“ für Vorschläge. Der Inhalt darunter wird beim Speichern entfernt.'); break;
    case 'sign': setTool('sign'); status('Auf die Stelle klicken, an der die Unterschrift stehen soll.'); break;
    case 'form': {
      const d = state.docs[state.pages[0]?.docIdx];
      if (d?.fields?.length) { status(`Formular mit ${d.fields.length} Feldern erkannt – Felder ausfüllen, dann speichern.`); $('#formSec')?.scrollIntoView({ behavior: 'smooth' }); }
      else { status('Keine ausfüllbaren Felder – PDFMy sucht Schreiblinien und Kästchen …'); window.autoForm?.(true); }
      break;
    }
    case 'protect': openExport({ format: 'pdf', focus: 'password' }); break;
    case 'unlock':
      status(state.docs.some(d => d.unlocked) ? 'Entsperrt. Jetzt ohne Passwort speichern.' : 'Diese Datei war nicht passwortgeschützt.');
      openExport({ format: 'pdf' }); break;
    case 'stamp': openExport({ format: 'pdf', focus: 'stamp' }); break;
    case 'pdfa': openExport({ format: 'pdfa' }); break;
    case 'a11y': a11yMake(); break;
    case 'preflight': preflightOpen(); break;
    case 'text': openExport({ format: 'txt' }); break;
    case 'docx': openExport({ format: 'docx' }); break;
    case 'bates': setView('grid'); openExport({ format: 'pdf', bates: true }); break;
    case 'split': openSplit(); break;
  }
}

/* ---------- Seitenübersicht ---------- */
function setView(v) { state.view = v; setLbl('#btnGrid', v === 'grid' ? 'Einzelseite' : 'Seitenübersicht'); refresh(); }
// Zwei-Seiten-Ansicht ein/aus – bleibt für das nächste Dokument gespeichert
function setSpread(on) {
  state.spread = on; LS.set('spread', on);
  $('#btnSpread').setAttribute('aria-pressed', String(on)); $('#btnSpread').classList.toggle('on', on);
  if (state.view === 'grid') setView('page'); else renderStage();
  status(on ? 'Zwei Seiten nebeneinander – zurück mit „Zwei Seiten“ (Taste D).' : 'Eine Seite je Zeile.');
}
$('#btnSpread').onclick = () => setSpread(!state.spread);
$('#btnSpread').setAttribute('aria-pressed', String(state.spread)); $('#btnSpread').classList.toggle('on', state.spread);
$('#btnGrid').onclick = () => setView(state.view === 'grid' ? 'page' : 'grid');
function makeThumbL(c) {
  const t = Imaging.canvas(320, Math.round(c.height * 320 / c.width));
  const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.75);
}
function renderGrid() {
  const g = $('#grid'); if (g.hidden) return;
  const n = state.pages.length, k = state.picked.size;
  g.innerHTML = `<div class="gridbar"><span class="count">${k > 1 ? `${k} von ${n} Seiten ausgewählt` : `${n === 1 ? `${n} Seite` : `${n} Seiten`}`}</span>
    <button data-a="all">${k === n ? 'Auswahl aufheben' : 'Alle auswählen'}</button>
    <button data-a="rotl" title="Links drehen">⟲</button><button data-a="rotr" title="Rechts drehen">⟳</button>
    <button data-a="dup">Duplizieren</button><button data-a="blank">Leerseite einfügen</button><button data-a="del">Löschen</button>
    <select class="gsort" aria-label="Seiten anordnen, einfügen, ersetzen" title="Markierte Seiten (oder alle) umsortieren, Dateien an dieser Stelle einfügen oder eine Seite ersetzen – Strg+Z macht es rückgängig"><option value="">Anordnen …</option><option value="reverse">Reihenfolge umkehren</option><option value="name">Nach Dateiname sortieren</option><option value="insert">Datei nach der aktuellen Seite einfügen …</option><option value="replace">Aktuelle Seite durch Datei ersetzen …</option></select>
    <button data-a="add">Dateien hinzufügen</button><button data-a="extract">Auswahl speichern …</button><button data-a="each">Einzelseiten speichern</button></div>
    <div class="cards"></div>`;
  const cards = g.querySelector('.cards');
  state.pages.forEach((p, i) => {
    if (p.processed && i < 24) p.thumbL ||= makeThumbL(p.processed);
    const c = document.createElement('div');
    c.className = 'card' + (state.picked.has(p.id) ? ' picked' : ''); c.draggable = true; c.tabIndex = 0;
    c.innerHTML = `<img alt="Seite ${i + 1}"><span class="chk">${state.picked.has(p.id) ? '✓' : ''}</span>
      <div class="acts"><button data-r="-90" title="${I18N.t('Links drehen')}" aria-label="${I18N.t('Links drehen')}"><span aria-hidden="true">⟲</span></button><button data-r="90" title="${I18N.t('Rechts drehen')}" aria-label="${I18N.t('Rechts drehen')}"><span aria-hidden="true">⟳</span></button><button data-d title="${I18N.t('Löschen')}" aria-label="${I18N.t('Löschen')}"><span aria-hidden="true">×</span></button></div>
      <div class="no"><span>${i + 1}</span><span>${p.blank && !p.keepBlank ? I18N.t('Leer') : ''}</span></div>`;
    if (p.thumbL) c.querySelector('img').src = p.thumbL; else lazyImg(c.querySelector('img'), p, true);
    c.onclick = e => {
      const b = e.target.closest('button');
      if (b?.dataset.r) { rotatePage(p, +b.dataset.r).then(() => { pushRotUndo([p], +b.dataset.r); p.thumbL = null; refresh(); }); return; }
      if (b?.hasAttribute('data-d')) { deletePages([p.id]); return; }
      if (e.target.classList.contains('chk')) e = { ctrlKey: true };
      pickPage(i, e); refresh();
    };
    c.ondblclick = e => { if (!e.target.closest('button')) { state.sel = i; setView('page'); } };
    c.onkeydown = e => { if (e.key === 'Enter') { state.sel = i; setView('page'); } else if (e.key === ' ') { e.preventDefault(); pickPage(i, { ctrlKey: true }); refresh(); } };
    c.ondragstart = e => {
      if (!state.picked.has(p.id)) { state.picked = new Set([p.id]); state.anchor = p.id; }
      e.dataTransfer.setData('text/x-page', String(i)); e.dataTransfer.effectAllowed = 'move';
    };
    c.ondragover = e => { if (e.dataTransfer.types.includes('text/x-page')) { e.preventDefault(); c.classList.add('over'); } };
    c.ondragleave = () => c.classList.remove('over');
    c.ondrop = e => {
      if (!e.dataTransfer.types.includes('text/x-page')) return;
      e.preventDefault(); e.stopPropagation();
      // Alle ausgewählten Seiten gemeinsam vor die Zielseite verschieben
      const moving = state.pages.filter(x => state.picked.has(x.id));
      if (moving.includes(p)) return refresh();
      const rest = state.pages.filter(x => !state.picked.has(x.id));
      const at = rest.indexOf(p) + (i > state.pages.indexOf(moving[0]) ? 1 : 0);
      rest.splice(at, 0, ...moving);
      pushPagesUndo();
      const selId = cur()?.id; state.pages = rest; state.sel = state.pages.findIndex(x => x.id === selId);
      state.dirty = true; refresh(); analyze();
    };
    cards.append(c);
  });
  g.querySelector('.gsort').onchange = e => { const v = e.target.value; e.target.value = ''; if (v === 'insert' || v === 'replace') pickInsert(v); else if (v) reorderPages(v); };
  g.querySelector('.gridbar').onclick = async e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'all') { state.picked = k === n ? new Set() : new Set(state.pages.map(p => p.id)); refresh(); }
    else if (a === 'rotl' || a === 'rotr') { for (const p of targets()) p.thumbL = null; await rotateTargets(a === 'rotl' ? -90 : 90); }
    else if (a === 'dup') duplicatePages(targets());
    else if (a === 'blank') insertBlank();
    else if (a === 'del') deletePages(targets().map(p => p.id));
    else if (a === 'add') $('#fileIn').click();
    else if (a === 'extract') openExport({ pages: k > 0 ? 'picked' : 'all' });
    else if (a === 'each') exportEach();
  };
}

/* ---------- Formulare ---------- */
async function detectForm(docIdx) {
  const d = state.docs[docIdx];
  try {
    const lib = await plainLib(d.bytes);
    // Was beim Neuaufbau der Seiten nicht mitkommt: im Speichern-Dialog sagen, nicht still verlieren (exportLosses)
    { const N = PDFLib.PDFName.of, cat = lib.catalog, acro = cat.lookup(N('AcroForm'));
      d.lossy = { ocg: cat.has(N('OCProperties')), tags: cat.has(N('StructTreeRoot')), labels: cat.has(N('PageLabels')), xfa: !!acro?.has?.(N('XFA')) };
      if (d.lossy.xfa) setTimeout(() => toast('Dieses Formular nutzt XFA (Adobe LiveCycle). PDFMy zeigt nur die hinterlegte Ansicht, dynamische Teile gehen beim Speichern verloren.', 10000), 900); }
    const L = PDFLib, fields = []; let odd = 0;
    for (const f of lib.getForm().getFields()) try {
      const name = f.getName(), ro = f.isReadOnly();
      if (/^pdfmy_[a-z0-9]+_\d+$/.test(name)) continue;   // Felder einer Unterschriftsanfrage (js/pro.js) – nicht als eigenes Formular zeigen
      if (f instanceof L.PDFTextField) { const sc = FormCalc.readScripts(fieldScripts(f)); fields.push({ name, kind: 'text', value: f.getText() || '', multi: f.isMultiline(), max: f.getMaxLength(), ro, req: f.isRequired(), fmt: sc.kind || '', calc: sc.calc || '' }); }
      else if (f instanceof L.PDFCheckBox) fields.push({ name, kind: 'check', value: f.isChecked(), ro });
      else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) { const sel = f.getSelected()[0] || ''; fields.push({ name, kind: 'select', options: f.getOptions(), value: optionPairs(f).find(o => o.value === sel)?.display ?? sel, ro }); }
      else if (f instanceof L.PDFRadioGroup) fields.push({ name, kind: 'select', options: f.getOptions(), value: f.getSelected() || '', ro });
      if (fields.at(-1)?.name === name) try { fields.at(-1).tip = f.acroField.dict.lookup(L.PDFName.of('TU'))?.decodeText?.() || ''; } catch {}   // Kurzinfo (für „Meine Angaben“)
    } catch (e) { odd++; console.warn('Formularfeld:', e); }   // ein ungewöhnliches Feld darf nicht das ganze Formular verstecken
    // Lage der Felder auf den Seiten (app-v408): zum Ausfüllen direkt auf der Seite. Gedrehte Seiten und versteckte Felder: nur rechts im Bereich „Formular“
    try {
      const pages = lib.getPages(), where = new Map(), byName = new Map(fields.map(x => [x.name, x]));
      pages.forEach((pg, i) => { const an = pg.node.Annots(); if (an) for (let k = 0; k < an.size(); k++) { const r = an.get(k); if (r instanceof L.PDFRef) where.set(r.toString(), i); } });
      for (const f of lib.getForm().getFields()) {
        const e = byName.get(f.getName()); if (!e) continue;
        const opts = f instanceof L.PDFRadioGroup ? f.getOptions() : null, ws = f.acroField.getWidgets(), at = [];
        if (opts) e.radio = true;
        ws.forEach((w, k) => {
          if (w.getFlags() & 2) return;   // versteckt
          const ref = lib.context.getObjectRef(w.dict); let pi = ref ? where.get(ref.toString()) : undefined;
          if (pi === undefined) { const P = w.P(); const j = P ? pages.findIndex(pg => pg.ref.toString() === P.toString()) : -1; if (j >= 0) pi = j; }
          if (pi === undefined || pages[pi].getRotation().angle % 360) return;
          const cb = pages[pi].getCropBox(), r = w.getRectangle(); if (!cb.width || !cb.height || !(r.width > 0) || !(r.height > 0)) return;
          if (opts && ws.length !== opts.length) return;   // Optionsfeld ohne eindeutige Zuordnung der Kästchen
          at.push({ pg: pi, x: (r.x - cb.x) / cb.width, y: 1 - (r.y - cb.y + r.height) / cb.height, w: r.width / cb.width, h: r.height / cb.height, ...(opts ? { opt: opts[k] } : {}) });
        });
        if (at.length) e.at = at;
      }
    } catch (e) { console.warn(e); }   // Lage der Formularfelder
    d.fields = fields; d.values = {};
    if (odd) setTimeout(() => toast(I18N.t(`${odd} Formularfeld(er) lassen sich hier nicht bearbeiten.`), 8000), 800);
  } catch (e) { noteError(e, 'Formular lesen'); d.fields = []; }
  try { renderForm(); } catch (e) { noteError(e, 'Formular anzeigen'); }   // Anzeigefehler darf das Öffnen nicht abbrechen
  if (d.fields.length) {
    status(d.fields.some(f => f.at) ? `Formular mit ${d.fields.length} Feldern erkannt – direkt auf der Seite ausfüllen (Tab = nächstes Feld), dann speichern.` : `Formular mit ${d.fields.length} Feldern erkannt – Felder ausfüllen, dann speichern.`);
    if (d.fields.some(f => f.at)) { try { renderAnns(); } catch {} }   // Eingabefelder auf der Seite sofort zeigen
    else if (state.intent === 'form') $('#formSec').scrollIntoView({ behavior: 'smooth' });
  } else if (state.intent !== 'form') formHint(docIdx);   // Kachel „Formular“: Suche nach Schreiblinien startet in applyIntent, wenn die Seiten da sind
}
// Skripte eines Formularfelds (Berechnen, Formatieren, Tastatur, Prüfen) als Text – für FormCalc.readScripts
function fieldScripts(f) {
  const L = PDFLib, out = {};
  try {
    const aa = f.acroField.dict.lookup(L.PDFName.of('AA')); if (!(aa instanceof L.PDFDict)) return out;
    for (const k of ['C', 'F', 'K', 'V']) {
      const act = aa.lookup(L.PDFName.of(k)); if (!(act instanceof L.PDFDict)) continue;
      const v = act.lookup(L.PDFName.of('JS'));
      out[k] = v instanceof L.PDFRawStream ? new TextDecoder().decode(L.decodePDFRawStream(v).decode()) : v?.decodeText?.() || '';
    }
  } catch (e) { console.warn('Formularskript', e); }
  return out;
}
/* Rechnen und prüfen beim Ausfüllen: Rechenfelder neu berechnen (Reihenfolge nach Abhängigkeit), jedes Feld prüfen.
   → { errors: Map(Name → Meldung), missing: Anzahl leerer Pflichtfelder, calcs } */
function formEvaluate(d) {
  const names = d.fields.map(f => f.name), calcs = {};
  for (const f of d.fields) if (f.calc) { const r = FormCalc.parse(f.calc, names); if (!r.error) calcs[f.name] = { ...r, f }; }
  const val = n => d.values[n] ?? d.fields.find(x => x.name === n)?.value ?? '';
  for (const n of FormCalc.order(calcs).order) { const c = calcs[n]; if (c) d.values[n] = FormCalc.fmt(FormCalc.evaluate(c.ast, val), c.f.fmt === 'amount' ? 'amount' : 'number'); }
  const errors = new Map(); let missing = 0;
  for (const f of d.fields) {
    if (f.ro || calcs[f.name]) continue;
    const v = val(f.name), empty = f.kind === 'check' ? !v : !String(v).trim();
    const msg = f.kind === 'text' ? FormCalc.check(f.fmt || 'text', v, f.req) : (f.req && empty ? 'Pflichtfeld – bitte ausfüllen.' : '');
    if (msg) { errors.set(f.name, msg); if (empty) missing++; }
  }
  return { errors, missing, calcs };
}
// Kurzfassung für Formular-Bereich und Speichern: „2 Pflichtfelder fehlen · 1 Angabe ungültig“ ('' = alles in Ordnung)
function formSummary() {
  let missing = 0, bad = 0;
  for (const d of state.docs) if (d?.fields?.length) { const r = formEvaluate(d); missing += r.missing; bad += r.errors.size - r.missing; }
  return [missing ? (missing === 1 ? '1 Pflichtfeld fehlt' : `${missing} Pflichtfelder fehlen`) : '', bad ? (bad === 1 ? '1 Angabe ist ungültig' : `${bad} Angaben sind ungültig`) : ''].filter(Boolean).join(' · ');
}
/* Nicht ausfüllbares Formular (nur gedruckte Linien): typische Feld-Beschriftungen auf den ersten Seiten → Angebot „Felder erkennen“ */
const FORM_LABEL = /^(firma|firmenname|name|nachname|vorname|straße|strasse|straße,\s*hausnummer|hausnummer|postleitzahl|plz|ort|wohnort|e-?mail(\s*adresse)?|telefon|telefax|fax|mobil|geburtsdatum|geburtsort|kundennummer|vertragsnummer|iban|bic|kontoinhaber|steuernummer|anschrift)\b/i;
async function formHint(docIdx, tries = 0) {
  const pages = state.pages.filter(p => p.kind === 'pdf' && p.docIdx === docIdx).slice(0, 3), found = new Set();
  if (!pages.length) { if (tries < 10) setTimeout(() => formHint(docIdx, tries + 1), 400); return; }   // Seiten werden gerade angelegt
  const all = [];
  for (const p of pages) for (const w of (await pageWords(p).catch(() => null)) || []) {
    const t = (w.t || '').trim(); all.push(t); if (t.length <= 40 && FORM_LABEL.test(t)) found.add(t.toLowerCase().replace(/[^a-zäöüß]/g, '').slice(0, 8));
  }
  if (found.size < 3 || state.docs[docIdx]?.fields?.length) return;
  // Lebenslauf, Anschreiben, Zeugnis: Beschriftungen wie „Geburtsdatum“, „Telefon“ stehen dort mit ausgefüllten Angaben – kein leeres Formular
  if (state.intent === 'bewerbung') return;
  const txt = all.join(' '), doc = state.docs[docIdx];
  if (/Arbeitszeugnis|Zwischenzeugnis|stets zu unserer (vollsten )?Zufriedenheit/i.test(txt)) return;
  if (window.Bewerbung && /Lebenslauf|Curriculum Vitae|Sehr geehrte/i.test(txt) && ['lebenslauf', 'anschreiben'].includes(Bewerbung.kindOf(txt, doc?.name))) return;
  $('#formHintText').textContent = 'Dieses Formular ist nicht ausfüllbar. PDFMy kann die Felder (z. B. Name, Straße, Telefon) erkennen und daraus ein ausfüllbares Formular machen.';
  $('#formHint').hidden = false;
}
$('#formHintGo').onclick = () => { $('#formHint').hidden = true; window.autoForm?.(false); };
$('#formHintNo').onclick = () => { $('#formHint').hidden = true; };
const formTimers = {};
const ffLabel = f => f.tip && f.tip.trim().length <= 120 ? f.tip.trim() : f.name.replace(/^.*\.(?=[^.\]]+(\[\d+\])?$)/, '').replace(/\[\d+\]$/, '');
/* ---------- Formular direkt auf der Seite ausfüllen (app-v408) ----------
   Eingabefelder genau über den Feldern des Formulars – ohne Konto und ohne Upload. Gleicher Wert wie im Bereich „Formular“ rechts;
   nach kurzer Pause wird er in die PDF geschrieben (applyForm). Reihenfolge für Tab und Enter: von oben nach unten. */
function formRenderPage(ov, p) {
  if (p.kind !== 'pdf' || S.formOnPage === false || state.tool !== 'select' || state.crop || (p.rotation || 0) % 360) return;
  const d = state.docs[p.docIdx]; if (!d?.fields?.length || !d.fields.some(f => f.at)) return;
  const H = ov.clientHeight || 800, r = formEvaluate(d), list = [];
  // „Meine Angaben“ (nur in diesem Browser): passender Wert als Vorschlag im leeren Feld; dazu die Autofill-Angabe des Browsers
  const prof = LS.get('profile', null), sug = prof && window.FormProfile ? FormProfile.fill(d.fields.map(f => ({ ...f, value: '' })), prof).values : {};
  const AUTO = { vorname: 'given-name', nachname: 'family-name', geburtsdatum: 'bday', strasse: 'address-line1', plz: 'postal-code', ort: 'address-level2', land: 'country-name', telefon: 'tel', email: 'email', firma: 'organization', iban: 'off' };
  for (const f of d.fields) for (const a of f.at || []) if (a.pg === p.pageIdx) list.push({ f, a });
  list.sort((u, v) => Math.abs(u.a.y - v.a.y) > 0.006 ? u.a.y - v.a.y : u.a.x - v.a.x);
  for (const { f, a } of list) {
    const v = d.values[f.name] ?? f.value, wrap = document.createElement('div'); let el;
    wrap.className = 'ffw'; placeEl(wrap, { x: a.x, y: a.y, w: a.w, h: a.h });
    if (f.kind === 'check') { el = document.createElement('input'); el.type = 'checkbox'; el.checked = !!v; }
    else if (f.radio) { el = document.createElement('input'); el.type = 'radio'; el.name = 'ffr-' + f.name; el.value = a.opt; el.checked = v === a.opt; }
    else if (f.kind === 'select') { el = document.createElement('select'); el.append(new Option('', '')); for (const o of f.options) el.append(new Option(o, o, false, o === v)); el.style.fontSize = clamp(a.h * H * 0.6, 8, 18) + 'px'; }
    else {
      el = document.createElement(f.multi ? 'textarea' : 'input'); el.value = v ?? ''; if (f.max) el.maxLength = f.max;
      if (f.calc) { el.readOnly = true; el.classList.add('calc'); }
      if (f.fmt === 'amount' || f.fmt === 'number') el.inputMode = 'decimal'; else if (f.fmt === 'plz') el.inputMode = 'numeric';
      el.style.fontSize = clamp(a.h * H * (f.multi ? 0.28 : 0.6), 8, 20) + 'px';
      if (!f.multi && !f.calc) {
        el.autocomplete = window.FormProfile ? AUTO[FormProfile.match(f.tip) || FormProfile.match(f.name)] || 'off' : 'off';
        if (sug[f.name] && !String(v ?? '').trim()) { const dl = document.createElement('datalist'); dl.id = 'ffs-' + Math.random().toString(36).slice(2, 9); dl.append(new Option(sug[f.name])); wrap.append(dl); el.setAttribute('list', dl.id); el.placeholder = I18N.t('Vorschlag') + ': ' + sug[f.name]; el.classList.add('sug'); }
      }
    }
    el.classList.add('ffld'); el.dataset.ff = f.name; el.disabled = !!f.ro; el.required = !!f.req;
    el.setAttribute('aria-label', ffLabel(f) + (f.radio ? ': ' + a.opt : '')); el.title = ffLabel(f);
    if (d.values[f.name] !== undefined && r.errors.has(f.name)) el.setAttribute('aria-invalid', 'true');
    wrap.append(el); ov.append(wrap);
  }
}
// Wert eines Felds überall zeigen: andere Kästchen desselben Felds auf der Seite und Bereich „Formular“
function ffMirror(name, v, from) {
  for (const o of $('#overlay').querySelectorAll('.ffld')) if (o !== from && o.dataset.ff === name) { if (o.type === 'checkbox') o.checked = !!v; else if (o.type === 'radio') o.checked = o.value === v; else o.value = v ?? ''; }
  const side = $('#formFields').querySelector(`.field[data-name="${CSS.escape(name)}"]`)?.querySelector('input,select,textarea');
  if (side && side !== from) { if (side.type === 'checkbox') side.checked = !!v; else side.value = v ?? ''; }
}
// Rechenfelder und Prüfung auf der Seite nachziehen
function ffSync(d) {
  const r = formEvaluate(d);
  for (const o of $('#overlay').querySelectorAll('.ffld')) {
    const f = d.fields.find(x => x.name === o.dataset.ff); if (!f) continue;
    if (f.calc && r.calcs[f.name] && o !== document.activeElement) o.value = d.values[f.name];
    if (d.values[f.name] !== undefined && r.errors.has(f.name)) o.setAttribute('aria-invalid', 'true'); else o.removeAttribute('aria-invalid');
  }
}
function ffChange(e) {
  const el = e.target.closest?.('.ffld'); if (!el) return;
  const p = cur(), d = p && state.docs[p.docIdx], f = d?.fields?.find(x => x.name === el.dataset.ff); if (!f || f.ro || f.calc) return;
  const typed = f.kind === 'text'; if (typed ? e.type !== 'input' : e.type !== 'change') return;
  if (f.radio && !el.checked) return;
  const v = f.kind === 'check' ? el.checked : el.value;
  d.values[f.name] = v; state.dirty = true;
  ffMirror(f.name, v, el); formLive(d, $('#formFields')); ffSync(d);
  clearTimeout(formTimers[d.name]); formTimers[d.name] = setTimeout(() => { delete formTimers[d.name]; applyForm(d); }, 600);
}
$('#overlay').addEventListener('input', ffChange);
$('#overlay').addEventListener('change', ffChange);
// Enter im einzeiligen Feld: weiter zum nächsten Feld (Tab geht ohnehin der Reihe nach)
$('#overlay').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || !e.target.matches?.('input.ffld')) return;
  e.preventDefault(); const all = [...$('#overlay').querySelectorAll('.ffld:not([disabled])')], i = all.indexOf(e.target);
  if (all[i + 1]) all[i + 1].focus(); else { e.target.blur(); status(I18N.t('Letztes Feld auf dieser Seite.')); }
});
// Während der Eingabe nicht neu zeichnen (sonst ginge die Schreibmarke verloren) – erst, wenn das letzte Feld verlassen wird
$('#overlay').addEventListener('focusout', () => setTimeout(() => { if (state.ffStale && !document.activeElement?.closest?.('#overlay .ffw')) { state.ffStale = false; renderStage(); } }, 0));
function renderForm() {
  const box = $('#formFields'); box.innerHTML = '';
  const docs = state.docs.filter(d => d.fields?.length && state.pages.some(p => p.kind === 'pdf' && state.docs[p.docIdx] === d));
  $('#formSec').hidden = !docs.length;
  for (const d of docs) {
    if (docs.length > 1) { const h = document.createElement('div'); h.className = 'formdoc'; h.textContent = d.name; box.append(h); }
    for (const f of d.fields) {
      const wrap = document.createElement('div'); wrap.className = 'field';
      const id = 'f-' + Math.random().toString(36).slice(2, 9), v = d.values[f.name] ?? f.value;
      // Beschriftung: Kurzinfo (TU) des Felds, wenn vorhanden – statt technischer Namen wie „Text1“ oder „form1[0].Seite1[0]…“ (app-v388)
      const shown = ffLabel(f).replace(/[<>&]/g, '');
      const label = `<label for="${id}" title="${f.name.replace(/[<>&"]/g, '')}">${shown}</label>`;
      if (f.kind === 'check') wrap.innerHTML = `<label class="cb" title="${f.name.replace(/[<>&"]/g, '')}"><input id="${id}" type="checkbox" ${v ? 'checked' : ''} ${f.ro ? 'disabled' : ''}> ${shown}</label>`;
      else if (f.kind === 'select') {
        wrap.innerHTML = label + `<select id="${id}" ${f.ro ? 'disabled' : ''}><option value=""></option></select>`;
        for (const o of f.options) { const op = new Option(o, o, false, o === v); wrap.querySelector('select').append(op); }
      } else {
        wrap.innerHTML = label + (f.multi ? `<textarea id="${id}" rows="3"></textarea>` : `<input id="${id}">`);
        const el = wrap.querySelector('input,textarea'); el.value = v; el.disabled = f.ro; if (f.max) el.maxLength = f.max;
        if (f.calc) { el.readOnly = true; el.classList.add('calc'); el.title = `Wird berechnet: ${f.calc}`; }
        if (f.fmt === 'amount' || f.fmt === 'number') el.inputMode = 'decimal'; else if (f.fmt === 'plz') el.inputMode = 'numeric'; else if (f.fmt === 'email') el.type = 'email';
      }
      if (f.req) wrap.querySelector('label')?.append(' *');
      wrap.dataset.name = f.name;
      const el = wrap.querySelector('input,select,textarea');
      el.addEventListener(f.kind === 'text' ? 'input' : 'change', () => {
        d.values[f.name] = f.kind === 'check' ? el.checked : el.value;
        state.dirty = true; formLive(d, box); ffMirror(f.name, d.values[f.name], el); ffSync(d);
        clearTimeout(formTimers[d.name]); formTimers[d.name] = setTimeout(() => { delete formTimers[d.name]; applyForm(d); }, 600);
      });
      box.append(wrap);
    }
    formLive(d, box, true);
  }
  if (!docs.length) $('#formCheckMsg').hidden = true;
  $('#formJump').hidden = !docs.length || state.formJumped || !matchMedia('(max-width:900px)').matches;   // am Handy liegen die Felder weit unterhalb der Seite
}
$('#formJump').onclick = () => { state.formJumped = true; $('#formJump').hidden = true; $('#formSec').scrollIntoView({ behavior: 'smooth' }); $('#formFields').querySelector('input:not([disabled]),select:not([disabled]),textarea:not([disabled])')?.focus({ preventScroll: true }); };
// Rechenfelder aktualisieren, Meldungen an die Felder schreiben (still = beim ersten Anzeigen nur Rechnen, Fehler erst nach Eingabe)
function formLive(d, box, still) {
  const r = formEvaluate(d);
  for (const wrap of box.querySelectorAll('.field')) {
    const f = d.fields.find(x => x.name === wrap.dataset.name); if (!f) continue;
    const el = wrap.querySelector('input,select,textarea'); if (!el) continue;
    if (f.calc && r.calcs[f.name]) el.value = d.values[f.name];
    const msg = still ? '' : r.errors.get(f.name) || '';
    let m = wrap.querySelector('.ferr');
    if (msg && (d.values[f.name] !== undefined || f.req && !still)) { if (!m) { m = document.createElement('small'); m.className = 'ferr'; m.id = el.id + '-e'; wrap.append(m); } m.textContent = msg; el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', m.id); }
    else { m?.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  }
  const sum = formSummary(); $('#formCheckMsg').hidden = !sum || still; $('#formCheckMsg').textContent = sum ? `Formular: ${sum}.` : '';
}
// Formularbereich: Eingaben eintragen. d.filledForm behält die Felder (Ausgabe, wenn sonst nichts geändert wurde), d.filled ist flach (Anzeige,
// Zusammenstellen mit anderen Seiten). Ein einzelnes Feld oder das Flachmachen darf die übrigen Eingaben nicht kosten.
function applyForm(d) {
  const run = (d.applying || Promise.resolve()).then(() => applyFormRun(d));
  return d.applying = run.finally(() => { if (d.applying === run) d.applying = null; });
}
// Formular zurücksetzen (app-v388): alle Eingaben leeren – berechnete und schreibgeschützte Felder bleiben
$('#fReset').onclick = async () => {
  const docs = state.docs.filter(d => d?.fields?.length && state.pages.some(p => p.kind === 'pdf' && state.docs[p.docIdx] === d));
  if (!docs.length || !confirm(I18N.t('Alle Eingaben im Formular leeren?'))) return;
  for (const d of docs) { for (const f of d.fields) if (!f.ro && !f.calc) d.values[f.name] = f.kind === 'check' ? false : ''; await applyForm(d); }
  state.dirty = true; renderForm(); status(I18N.t('Formular geleert.'));
};
async function flushForms() {
  for (const d of state.docs) {
    if (!d) continue;
    if (formTimers[d.name]) { clearTimeout(formTimers[d.name]); delete formTimers[d.name]; await applyForm(d); }
    else if (d.applying) await d.applying;
  }
}
// Auswahlfelder können je Eintrag einen Anzeigetext und einen abweichenden Exportwert haben; gespeichert ist der Exportwert
const optionPairs = f => { try { return f.acroField.getOptions().map(o => ({ value: o.value.decodeText(), display: (o.display || o.value).decodeText() })); } catch { return []; } };
async function applyFormRun(d) {
  try {
    const { keep, filled, bad } = await fillFormBytes(d.base || d.bytes, d.values);   // base: ohne übernommene Markierungen
    const js = await openPdf(filled.slice());
    const oldJs = d.js; d.filledForm = keep; d.filled = filled; d.lib = null; d.js = js; if (oldJs !== js) freeJsLater(oldJs);
    for (const p of state.pages) if (p.kind === 'pdf' && state.docs[p.docIdx] === d) { await renderPdfPreview(p); p.thumbL = null; }
    renderThumbs(); if (document.activeElement?.closest?.('#overlay .ffw')) state.ffStale = true; else renderStage(); if (state.view === 'grid') renderGrid();
    if (bad) toast(I18N.t(`${bad} Feld(er) konnten nicht übernommen werden.`), 8000);
  } catch (e) { noteError(e, 'Formular'); status(`Formular konnte nicht übernommen werden: ${e.message}`); toast(`Formular konnte nicht übernommen werden: ${e.message}`, 10000); }
}
/* Werte in eine Formular-PDF schreiben → { keep: mit Feldern, filled: Felder fest in den Seiten, bad: Anzahl nicht übernommener Felder }.
   Auch für die Serienausfüllung (js/pro.js): jede Zeile einer Tabelle ergibt eine eigene PDF. */
async function fillFormBytes(src, values, { flatten = true } = {}) {
  const lib = await plainLib(src);   // verschlüsselte Dateien entschlüsselt
  lib.registerFontkit(await loadFontkit());
  const font = await lib.embedFont(await asset('font', 'vendor/DejaVuSans.ttf'), { subset: true });
  const form = lib.getForm(), L = PDFLib, exported = []; let bad = 0;
  for (const [name, v] of Object.entries(values)) {
    try {
      const f = form.getField(name);
      if (f instanceof L.PDFTextField) f.setText(String(v));
      else if (f instanceof L.PDFCheckBox) v ? f.check() : f.uncheck();
      else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) {
        v ? f.select(v) : f.clear();
        const o = v && optionPairs(f).find(x => x.display === v); if (o && o.value !== v) exported.push([f, o.value]);
      }
      else if (f instanceof L.PDFRadioGroup) v ? f.select(v) : f.clear();
    } catch (e) { bad++; noteError(e, `Feld „${name}“`); }
  }
  // Feld für Feld: ein Rich-Text-Feld o. Ä. darf die übrigen Eingaben nicht kosten.
  // Die Ansicht (AP) zeichnet PDFMy mit eigener Schrift (alle Zeichen), die Schriftangabe des Felds (DA) bleibt aber die des Formulars
  // (z. B. „/Helv 0 Tf“ mit automatischer Größe): Sie muss im Schriftverzeichnis des Formulars stehen, sonst finden Acrobat und Foxit
  // die Schrift beim späteren Bearbeiten nicht (Formular-Rundlauf 18.11.2026; ISO 32000-1, 12.7.3.3).
  const DA = L.PDFName.of('DA'), daOf = dict => ({ dict, had: dict.has(DA), v: dict.get(DA) });
  // NeedAppearances im Original: Die vorhandenen Ansichten gelten als veraltet – Text- und Auswahlfelder alle neu zeichnen
  const NA = L.PDFName.of('NeedAppearances'), naWas = form.acroForm.dict.get(NA)?.toString() === 'true';
  for (const f of form.getFields()) {
    try {
      const stale = naWas && (f instanceof L.PDFTextField || f instanceof L.PDFDropdown || f instanceof L.PDFOptionList);
      if (!f.needsAppearancesUpdate() && !stale) continue;
      const keepDa = [f.acroField.dict, ...f.acroField.getWidgets().map(w => w.dict)].filter((x, i, a) => a.indexOf(x) === i).map(daOf);
      f.defaultUpdateAppearances(font);
      for (const k of keepDa) k.had ? k.dict.set(DA, k.v) : k.dict.delete(DA);
    } catch (e) { console.warn('Feldansicht', e); }
  }
  // Alle Felder haben jetzt eine Ansicht → andere Programme sollen sie nicht neu aufbauen (sonst andere Schrift, bei PDF/A verboten)
  if (naWas && form.getFields().every(f => f instanceof L.PDFSignature || f.acroField.getWidgets().every(w => w.dict.has(L.PDFName.of('AP')))))
    form.acroForm.dict.set(NA, L.PDFBool.False);
  for (const [f, val] of exported) f.acroField.dict.set(L.PDFName.of('V'), L.PDFHexString.fromText(val));   // erst jetzt: Die Ansicht zeigt den Anzeigetext, gespeichert wird der Exportwert
  const keep = await lib.save({ updateFieldAppearances: false });
  if (!flatten) return { keep, filled: keep, bad };
  // Flache Fassung: Schaltflächen, versteckte Felder und Signaturfelder ohne Ansicht würden sonst auf die Seite gemalt bzw. brächen das Flachmachen ab
  let filled = keep;
  try {
    const flat = await PDFDocument.load(keep, { updateMetadata: false }), ff = flat.getForm(), AP = L.PDFName.of('AP');
    for (const f of ff.getFields()) {
      const ws = f.acroField.getWidgets();
      const skip = f instanceof L.PDFButton || ws.every(w => (w.getFlags() & 34) !== 0) || (f instanceof L.PDFSignature && ws.every(w => !w.dict.has(AP)));
      if (skip) try { ff.removeField(f); } catch {}
    }
    ff.flatten({ updateFieldAppearances: false }); filled = await flat.save({ updateFieldAppearances: false });
  } catch (e) { noteError(e, 'Formular flach machen'); }   // dann mit den Feldern weiter – die Eingaben bleiben erhalten
  return { keep, filled, bad };
}

// Ein-Tasten-Kürzel abschaltbar (WCAG 2.1.4, app-v388): Spracheingabe und Screenreader lösen sonst Aktionen aus
const oneKey = e => S.oneKeys !== false && !e.ctrlKey && !e.metaKey && !e.altKey;
window.oneKey = oneKey;
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,select,[contenteditable="true"]') || !state.pages.length || $('#expDlg').open) return;
  // Zoom wie in jedem Betrachter: Strg+Plus/Minus, Strg+0 = 100 % (app-v388)
  if ((e.ctrlKey || e.metaKey) && !e.altKey && state.view === 'page' && cur() && !document.querySelector('dialog[open]') && ['+', '=', '-', '0'].includes(e.key)) {
    e.preventDefault(); state.zoom = e.key === '0' ? 1 : clamp(state.zoom * (e.key === '-' ? 1 / 1.2 : 1.2), 0.4, 4); renderStage(); status(I18N.t(`Zoom ${Math.round(state.zoom * 100)} %`)); return;
  }
  if (e.key.toLowerCase() === 'g' && oneKey(e)) setView(state.view === 'grid' ? 'page' : 'grid');
  else if (e.key.toLowerCase() === 'd' && oneKey(e) && !document.querySelector('dialog[open]')) setSpread(!state.spread);
  else if (e.key.toLowerCase() === 'i' && oneKey(e) && !$('#btnToc').hidden && !document.querySelector('dialog[open]')) window.openToc?.();
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && state.view === 'grid') { e.preventDefault(); state.picked = new Set(state.pages.map(p => p.id)); refresh(); }
  else if (e.key === 'Delete' && state.view === 'grid' && state.picked.size) deletePages([...state.picked]);
  // Alt+Pfeil: aktuelle bzw. markierte Seite(n) eine Stelle nach vorn/hinten (Tastatur statt Ziehen, app-v388)
  else if (e.altKey && !e.ctrlKey && !e.metaKey && state.view === 'grid' && /^Arrow(Left|Right|Up|Down)$/.test(e.key) && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    const back = /Left|Up/.test(e.key), sel = state.picked.size ? state.pages.filter(p => state.picked.has(p.id)) : [cur()].filter(Boolean);
    if (!sel.length) return;
    const idx = sel.map(p => state.pages.indexOf(p));
    if (back ? Math.min(...idx) === 0 : Math.max(...idx) === state.pages.length - 1) return;
    pushPagesUndo();
    const order = back ? idx.slice().sort((a, b) => a - b) : idx.slice().sort((a, b) => b - a), selId = cur()?.id;
    for (const i of order) { const j = back ? i - 1 : i + 1; [state.pages[i], state.pages[j]] = [state.pages[j], state.pages[i]]; }
    state.sel = state.pages.findIndex(p => p.id === selId); state.dirty = true; refresh(); analyze();
    status(I18N.t(`Seite verschoben – jetzt an Stelle ${state.sel + 1}.`));
  }
});
// Zwei-Finger-Zoom am Handy/Tablet (app-v388): während der Geste nur per CSS skalieren, beim Loslassen scharf neu zeichnen
{
  const v = $('#viewer'); let d0 = 0, z0 = 1, f = 1;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  v.addEventListener('touchstart', e => { if (e.touches.length === 2 && state.view === 'page' && cur()) { d0 = dist(e.touches); z0 = state.zoom; f = 1; } }, { passive: true });
  v.addEventListener('touchmove', e => {
    if (!d0 || e.touches.length !== 2) return;
    e.preventDefault();
    f = clamp(z0 * dist(e.touches) / d0, 0.4, 4) / z0;
    const st = $('#stage'); if (st) { st.style.transformOrigin = 'center top'; st.style.transform = `scale(${f})`; }
  }, { passive: false });
  v.addEventListener('touchend', e => {
    if (!d0 || e.touches.length >= 2) return;
    d0 = 0; const st = $('#stage'); if (st) st.style.transform = '';
    if (Math.abs(f - 1) > 0.02) { state.zoom = clamp(z0 * f, 0.4, 4); renderStage(); }
  }, { passive: true });
}
$('#viewer').addEventListener('wheel', e => {
  if (!e.ctrlKey || state.view !== 'page' || !cur()) return;
  e.preventDefault(); state.zoom = clamp(state.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), 0.4, 4); renderStage();   // bis 400 % (Pläne, Kleingedrucktes)
}, { passive: false });

/* ---------- Mehr-Menü: Drucken, Teilen, Einstellungen, Hilfe ---------- */
const docPages = () => state.pages.filter(p => !(p.blank && !p.keepBlank));
async function quickPdf(pages = docPages()) {
  status('Bereite Dokument vor …');
  return buildPdf(pages, state.meta, { noOcr: true, onPage: () => {}, bookmarks: false, files: [] });
}
// Drucken: erst fragen, welche Seiten (alle, diese, bestimmte), dann den Druckdialog des Browsers öffnen
function printDoc() {
  if (!state.pages.length) return;
  closeMenu?.();
  const n = state.pages.length;
  $('#prAllN').textContent = `(${n})`; $('#prCurN').textContent = `(Seite ${state.sel + 1})`;
  $('#prErr').hidden = true; $('#prRange').value = '';
  const pk = state.view === 'grid' ? state.picked.size : 0;   // app-v388: in der Seitenübersicht markierte Seiten
  $('#prPickRow').hidden = !pk; $('#prPickN').textContent = pk ? `(${pk})` : '';
  document.querySelector(`input[name=prWhat][value=${pk ? 'picked' : 'all'}]`).checked = true;
  $('#prParity').value = 'all';
  $('#printDlg').showModal();
}
// 2 oder 4 Seiten pro Blatt bzw. Broschüre (js/layout.js)
const sheetLayout = (bytes, sheet) => sheet === 'booklet' ? Layout.booklet(bytes) : sheet === 'poster4' ? Layout.poster(bytes, 2) : sheet === 'poster9' ? Layout.poster(bytes, 3) : Layout.nup(bytes, +sheet);
async function printPages(pages, sheet = '1') {
  try {
    let bytes = await quickPdf(pages);
    if (sheet !== '1') bytes = await sheetLayout(bytes, sheet);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    let f = $('#printFrame');
    if (!f) { f = document.createElement('iframe'); f.id = 'printFrame'; f.title = 'Druckvorschau'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; document.body.append(f); }
    f.onload = () => {
      setTimeout(() => {
        try { f.contentWindow.focus(); f.contentWindow.print(); status('Druckdialog geöffnet.'); }
        catch { window.open(url, '_blank'); status('PDF in neuem Tab geöffnet – dort drucken.'); }
      }, 300);
    };
    f.src = url;
  } catch (e) { console.error(e); status(`Drucken nicht möglich: ${e.message}`); }
}
async function shareDoc() {
  if (!state.pages.length) return;
  try {
    status('Bereite PDF zum Teilen vor …');
    if (ocrRunning) await runOcrAll();   // Text mitgeben, damit das PDF beim Empfänger durchsuchbar ist
    const bytes = await buildPdf(docPages(), state.meta, { noOcr: true, onPage: () => {} });
    sharePdf(bytes, filename(), { ...state.meta });   // js/pro.js
  } catch (e) { console.error(e); status(`Teilen nicht möglich: ${e.message}`); }
}
const closeMenu = () => { $('#moreMenu').open = false; };
// Menü „Mehr“ beim Öffnen ganz ins Fenster schieben (am Knopf rechtsbündig – im Editor steht der Knopf mittig, das breite Menü ragte links hinaus)
$('#moreMenu').addEventListener('toggle', () => {
  const ml = $('#moreMenu .menu-list'); if (!ml) return;
  ml.style.right = '';
  if (!$('#moreMenu').open || matchMedia('(max-width:700px)').matches) return;
  const r = ml.getBoundingClientRect(); if (r.left < 8) ml.style.right = (r.left - 8) + 'px';
});
$('#moreMenu').addEventListener('click', e => { if (e.target.closest('.mi') && !e.target.closest('label')) closeMenu(); });
$('#moreMenu').addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#moreMenu').open) { e.stopPropagation(); closeMenu(); $('#moreMenu summary')?.focus(); return; }
  // Pfeiltasten, Pos1/Ende zwischen den Einträgen (app-v388; vorher nur Tab durch ~60 Einträge)
  if (!$('#moreMenu').open || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = [...$('#moreMenu').querySelectorAll('.menu-list .mi, .menu-list label[role=button]')].filter(x => x.offsetParent && !x.disabled);
  if (!items.length) return;
  const i = items.indexOf(document.activeElement.closest('.mi, label[role=button]'));
  const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : i < 0 ? (e.key === 'ArrowDown' ? 0 : items.length - 1) : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  e.preventDefault(); items[n].focus();
});
// Wegtabben schließt das Menü (vorher blieb es offen über dem Inhalt stehen)
$('#moreMenu').addEventListener('focusout', e => { if ($('#moreMenu').open && e.relatedTarget && !$('#moreMenu').contains(e.relatedTarget)) closeMenu(); });
// Dialog geschlossen: Fokus zurück an den Auslöser (WCAG 2.4.3), sonst auf „Mehr“
let lastFocus = null;
document.addEventListener('focusin', e => { if (!e.target.closest?.('dialog')) lastFocus = e.target; });
document.addEventListener('close', e => {
  if (e.target?.tagName !== 'DIALOG') return;
  setTimeout(() => {
    if (document.activeElement !== document.body || document.querySelector('dialog[open]')) return;
    const back = lastFocus?.isConnected && lastFocus.offsetParent && !lastFocus.closest('#moreMenu .menu-list') ? lastFocus : $('#moreMenu summary');
    back?.focus({ preventScroll: true });
  }, 0);
}, true);
$('#camIn').addEventListener('change', closeMenu);
document.addEventListener('click', e => { if (!e.target.closest('#moreMenu')) closeMenu(); });
$('#btnPrint').onclick = $('#btnPrintTb').onclick = printDoc;
$('#prRange').addEventListener('focus', () => { document.querySelector('input[name=prWhat][value=range]').checked = true; });
$('#prCancel').onclick = () => $('#printDlg').close();
$('#printForm').addEventListener('submit', e => {
  e.preventDefault();
  const what = document.querySelector('input[name=prWhat]:checked').value, n = state.pages.length;
  let idx;
  if (what === 'cur') idx = [state.sel];
  else if (what === 'picked') idx = state.pages.map((p, i) => state.picked.has(p.id) ? i : -1).filter(i => i >= 0);
  else if (what === 'range') {
    idx = Tools.parseRange($('#prRange').value, n);
    if (!idx) { $('#prErr').textContent = `Bitte Seiten von 1 bis ${n} angeben, z. B. „1-3, 5“.`; $('#prErr').hidden = false; $('#prRange').focus(); return; }
  }
  // app-v388: ungerade/gerade (Nummern im Dokument, für beidseitigen Druck von Hand) und ohne Anmerkungen
  let pages = idx ? idx.map(i => state.pages[i]) : docPages();
  const par = $('#prParity').value;
  if (par !== 'all') pages = pages.filter(p => (state.pages.indexOf(p) % 2 === 0) === (par === 'odd'));
  if (!pages.length) { $('#prErr').textContent = I18N.t('Keine Seite passt zu dieser Auswahl.'); $('#prErr').hidden = false; return; }
  if ($('#prNoAnn').checked) pages = pages.map(p => ({ ...p, annots: (p.annots || []).filter(a => a.type !== 'note' && a.type !== 'hl') }));   // nur Kommentare und Textmarker – Schwärzungen, Text, Unterschriften bleiben
  $('#printDlg').close();
  printPages(pages, $('#prSheet').value);
});
$('#btnShare').onclick = shareDoc;
$('#btnHelp').onclick = () => $('#helpDlg').showModal();
$('#btnSettings').onclick = () => { const d = $('#settings'); d.open = true; document.body.classList.add('has-doc-tmp'); d.scrollIntoView({ behavior: 'smooth' }); };
$('#redo').onclick = () => redo();

/* ---------- Einstellungen ---------- */
$('#mode').value = S.mode;
$('#ownName').value = S.ownName;
$('#ownName').oninput = e => { S.ownName = e.target.value; saveSettings(); analyze(); };
$('#author').value = S.author || '';
$('#author').oninput = e => { S.author = e.target.value.trim(); saveSettings(); };
$('#quality').value = S.quality; $('#qv').textContent = Math.round(S.quality * 100) + ' %';
$('#quality').oninput = e => { S.quality = +e.target.value; saveSettings(); $('#qv').textContent = Math.round(S.quality * 100) + ' %'; };
// Sprachen: Oberfläche (lädt die Seite in der gewählten Sprache neu) und Texterkennung
{
  const opt = (v, t, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${t}</option>`;
  const byName = l => [...l].sort((x, y) => x.name.localeCompare(y.name, 'de'));
  // Alle Sprachen bleiben auf dieser Seite – keine Weiterleitung zu Partnerfassungen (GF 14.12.2026)
  $('#uiLang').innerHTML = byName(I18N.UI_LANGS).map(l => opt(l.code, l.name, l.code === I18N.lang)).join('');
  $('#uiLang').onchange = e => I18N.setLang(e.target.value);
  $('#uiLang').onclick = e => e.stopPropagation();
  $('#docLang').onclick = e => e.stopPropagation();
  const ocrL = [...I18N.LANGS.filter(l => l.ocr && !l.code.startsWith('en-')), { ocr: 'eng', name: 'English' }, ...I18N.OCR_EXTRA];
  $('#ocrLang').innerHTML = opt('auto', I18N.t('Automatisch (Deutsch + Erkennung)'), S.ocrLang === 'auto') + byName(ocrL).map(l => opt(l.ocr, l.name, S.ocrLang === l.ocr)).join('');
  $('#ocrLang').onchange = e => { S.ocrLang = e.target.value; saveSettings(); resetWorker('Dokumentsprache geändert'); };
}
for (const k of ['autoOcr', 'autoDeskew', 'autoOrient', 'autoCrop', 'pdfa', 'byYear', 'byType', 'saveIcs', 'compact', 'scanPdf', 'autopilot', 'inStamp', 'oneKeys']) {
  const el = $('#s-' + k); if (!el) continue; el.checked = k === 'oneKeys' ? S.oneKeys !== false : !!S[k];
  el.onchange = () => { S[k] = el.checked; saveSettings(); renderSide(); };
}
// Erscheinungsbild hell/dunkel/System (app-v388) – die Farben stehen schon für [data-theme] in index.html
const applyTheme = t => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
applyTheme(LS.get('theme', ''));
if ($('#s-theme')) { $('#s-theme').value = LS.get('theme', ''); $('#s-theme').onchange = e => { LS.set('theme', e.target.value); applyTheme(e.target.value); }; }
$('#keepSign').checked = LS.get('keepSign', true);
$('#keepSign').onchange = e => {
  LS.set('keepSign', e.target.checked);
  if (e.target.checked) { for (const k of Object.keys(SIG_KINDS)) if (state.sigs[k]) sigStore(k, state.sigs[k]); }
  else if (confirm('Gespeicherte Unterschrift, Kürzel und Stempel von diesem Gerät löschen?')) { for (const k of Object.keys(SIG_KINDS)) sigStore(k, null); }
  else e.target.checked = true;
};
$('#signEdit').onclick = () => openSign(null, $('#signKind').value);
$('#signAllPages').onclick = initialsAllPages;
// Auswahl beim Werkzeug „Unterschrift“ (wie bei Adobe): gespeicherte Unterschrift, Kürzel, Stempel als Bild – Klick wählt, dann auf die Seite klicken
// „Ort, Datum“ unter die Unterschrift (passt es nicht mehr auf die Seite, darüber) – normaler Text, verschieb- und änderbar
// „Dazusetzen“: '' = nichts, 'date' = nur Datum, 'placedate' = Ort und Datum (frühere Einstellung true = Ort und Datum)
const sigDateMode = () => { const v = LS.get('signDate', ''); return v === true ? 'placedate' : v || ''; };
function addPlaceDate(p, a) {
  const place = sigDateMode() === 'placedate' ? (LS.get('signPlace', '') || '').trim() : '', today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const text = place ? `${place}, ${today}` : today, fs = 0.016;
  let y = a.y + a.h + 0.006; if (y > 0.965) y = Math.max(0, a.y - fs * (p.w || 1) / (p.h || 1.414) * 1.6);
  p.annots.push({ id: ++uid, type: 'text', x: a.x, y, w: 0, h: 0, text, fs, color: '#1B1D23' });
  return text;
}
function openSignMenu() {
  const m = $('#signMenu'), list = $('#smList'), btn = document.querySelector('[data-tool="sign"]');
  list.replaceChildren(...Object.entries(SIG_KINDS).map(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.kind = k;
    if (state.sigs[k]) {
      b.className = 'smitem'; const im = document.createElement('img'); im.src = state.sigs[k]; im.alt = '';
      const t = document.createElement('span'); t.innerHTML = `<b></b><small>Auswählen, dann auf die Stelle im Dokument klicken bzw. tippen</small>`; t.querySelector('b').textContent = label;
      b.append(im, t); b.setAttribute('aria-label', `${label} auswählen und auf die Seite setzen`);
    } else { b.className = 'smitem add'; b.innerHTML = `<span><b></b><small>noch nicht angelegt – zeichnen, tippen oder Bild hochladen</small></span>`; b.querySelector('b').textContent = `＋ ${label} anlegen`; }
    return b;
  }));
  window.spotsSummary?.();
  $('#smDate').value = sigDateMode(); $('#smPlace').value = LS.get('signPlace', ''); $('#smPlace').hidden = sigDateMode() !== 'placedate';
  m.hidden = false; btn?.setAttribute('aria-expanded', 'true');
  // unter dem Knopf ausrichten – erst nachdem die Werkzeugleiste zu den Optionen gescrollt hat
  const place = () => { const r = btn?.getBoundingClientRect(); if (r && innerWidth > 700) { m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left)) + 'px'; m.style.top = (r.bottom + 6) + 'px'; } };
  place(); requestAnimationFrame(() => requestAnimationFrame(place)); setTimeout(place, 350);
  (list.querySelector('.smitem') || $('#smNew')).focus();
}
const closeSignMenu = () => { $('#signMenu').hidden = true; document.querySelector('[data-tool="sign"]')?.setAttribute('aria-expanded', 'false'); };
// Wegtabben aus der Auswahl schließt sie (Lücke U46) – wie ein Klick daneben
$('#signMenu').addEventListener('focusout', e => { if (!$('#signMenu').hidden && e.relatedTarget && !e.relatedTarget.closest('#signMenu,[data-tool="sign"]')) closeSignMenu(); });
$('#smList').addEventListener('click', e => {
  const b = e.target.closest('[data-kind]'); if (!b) return;
  const k = b.dataset.kind; closeSignMenu();
  if (state.sigs[k]) armSign(k); else openSign(null, k);
});
$('#smNew').onclick = () => { closeSignMenu(); openSign(null, $('#signKind').value); };
$('#smAll').onclick = () => { closeSignMenu(); initialsAllPages(); };
$('#smClose').onclick = () => closeSignMenu();
$('#smDate').onchange = e => { LS.set('signDate', e.target.value); $('#smPlace').hidden = e.target.value !== 'placedate'; if (e.target.value === 'placedate' && !$('#smPlace').value) $('#smPlace').focus(); };
$('#smPlace').oninput = e => LS.set('signPlace', e.target.value.trim().slice(0, 60));
$('#signMenu').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSignMenu(); document.querySelector('[data-tool="sign"]')?.focus(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); const items = [...$('#signMenu').querySelectorAll('#smList button, .smfoot button')], i = items.indexOf(document.activeElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
  }
});
document.addEventListener('pointerdown', e => { if (!$('#signMenu').hidden && !e.target.closest('#signMenu,[data-tool="sign"]')) closeSignMenu(); });
$('#signNew').onclick = () => openSign(null, 'sign');

// Offline-Speicher + Update-Hinweis: Ein offener Tab läuft mit dem Stand weiter, mit dem er geladen wurde.
// Kommt eine neue Version, bieten wir das Neuladen an (nie automatisch – ungespeicherte Arbeit bleibt erhalten).
/* ---------- Updates: automatisch erkennen, ohne offenes Dokument sofort anwenden; „Updates suchen“ im Menü ---------- */
// Versionsstand = Name des Offline-Speichers (Build-Zeitstempel und Nummer, z. B. pdfmy-202610150012-v215 → „Stand 15.10.2026, 02:12 Uhr“, „v215“)
async function versionKey() {
  // Stand der aktiven Fassung: der Service Worker legt ihn im dauerhaften Speicher ab (Name „pdfmy-dateien“ trägt keine Version mehr)
  const mark = await caches.match('__version__').catch(() => null);
  if (mark) return (await mark.text()).trim();
  const k = (await caches.keys()).find(x => /^(pdfmy|mentor|app)-\d/.test(x));
  if (k) return k;
  // erster Besuch: der Service Worker ist noch nicht eingerichtet – Kennung direkt aus sw.js lesen (eigener Server, einmal je Sitzung)
  versionKey.sw ??= fetch('sw.js', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(/const VERSION = '([^']+)'/) || [])[1] || '').catch(() => '');
  return versionKey.sw;
}
/* Stand, mit dem diese Seite geladen wurde (app-v373, Meldung 2026-0018): Der Service Worker kann im Hintergrund schon eine neuere
   Fassung aktiviert haben, während die offene Seite noch mit dem alten Programmcode läuft. Dann muss die Seite neu laden – und der
   Fehlerbericht nennt beide Stände, statt nur den neuen. */
const loadedVersion = (async () => { try { return await versionKey(); } catch { return ''; } })();
// i18n-aus
async function loadedVersionNote() {   // nur für den (immer deutschen) Fehlerbericht
  try {
    const was = await loadedVersion, jetzt = await versionKey(), nr = k => (String(k).match(/(?:^app-|-)v(\d+)$/) || [])[1];
    return was && jetzt && was !== jetzt ? ` – geladen ist noch Version ${nr(was) || was}, neu laden steht aus` : '';
  } catch { return ''; }
}
// i18n-an
async function versionNo() { try { return ((await versionKey()).match(/(?:^app-|-)(v\d+)$/) || [])[1] || ''; } catch { return ''; } }
async function versionLabel(report) {   // report: für Fehlerberichte immer deutsch, sonst im Format der Oberfläche
  try {
    const k = await versionKey();
    const m = k.match(/(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/);
    if (!m) return k ? `Version ${k.replace(/^app-/, '')}` : '';   // Entwicklungsstand: „Version v215“
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]));
    if (report) return `Stand ${d.toLocaleDateString('de-DE')}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
    return `Stand ${I18N.fmtDate(d)}, ${I18N.fmtTime(d)} Uhr`;
  } catch { return ''; }
}
// Neuerungen für den Hinweis nach einem Update – bei jeder Auslieferung mit Neuem für Nutzer die id ändern (höchstens 3 kurze Punkte)
const NEWS = { id: '2026-12-v402', items: ['Alte PowerPoint-Dateien (.ppt) öffnen direkt im Browser', 'Auch das Drehen von Seiten lässt sich mit Strg+Z zurücknehmen', 'Briefe: Fristen ohne Jahreszahl, Beträge in Franken und Klagefristen werden erkannt'] };
function toast(msg, ms = 6000) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false; requestAnimationFrame(() => t.classList.add('show'));
  const hide = () => { t.classList.remove('show'); setTimeout(() => { if (!t.classList.contains('show')) t.hidden = true; }, 250); };
  clearTimeout(t._h); t._h = setTimeout(hide, ms);
  // Hinweis bleibt, solange Maus oder Fokus darauf liegen (WCAG 2.2.1, Lücke U45) – danach noch 3 Sekunden zum Weiterlesen
  if (!t._hold) {
    t._hold = true;
    const stay = () => clearTimeout(t._h), go = () => { clearTimeout(t._h); t._h = setTimeout(() => { if (!t.matches(':hover') && !t.contains(document.activeElement)) { t.classList.remove('show'); setTimeout(() => { if (!t.classList.contains('show')) t.hidden = true; }, 250); } }, 3000); };
    t.addEventListener('pointerenter', stay); t.addEventListener('focusin', stay);
    t.addEventListener('pointerleave', go); t.addEventListener('focusout', go);
  }
}
const upd = { reg: null, ready: false, manual: false };
// Auch ein laufender Scan zählt: bis die erste Seite ankommt, ist das Dokument leer und das Scan-Fenster schon zu – früher lud
// PDFMy dann für ein Update neu und der Scan ging verloren (Fehlerbericht 25.10.2026)
const busyNow = () => (state.dirty && state.pages.length > 0) || !!document.querySelector('dialog[open]') || ocrRunning || state.scanning > 0 || state.importing > 0 || !!state.working || !!window.otherTabsDirty?.() || !!window.hotfolderActive;
/* Updates ohne Bestätigung (19.11.2026): Die neue Version wird im ersten ruhigen Moment übernommen – sofort, wenn nichts offen ist;
   sonst sobald das Dokument geschlossen ist oder (bei gespeicherten, unveränderten PDFs) wenn das Fenster seit einer Minute im
   Hintergrund liegt bzw. 10 Minuten nicht bedient wurde. Die geöffneten PDFs werden dabei mitgenommen (IndexedDB, nur lokal) und
   nach dem Neuladen wieder geöffnet – samt Seite und Verweis auf die Originaldatei. Ungespeicherte Arbeit wird nie angetastet. */
let lastInput = Date.now(), hiddenSince = document.hidden ? Date.now() : 0;
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { hiddenSince = document.hidden ? Date.now() : 0; });
// Lassen sich die geöffneten Seiten nach dem Neuladen genau so wiederherstellen? Nur unveränderte PDFs (ganz, in Reihenfolge)
function resumable() {
  if (state.dirty) return null;
  const docs = [];
  for (const [i, p] of state.pages.entries()) {
    const d = p.kind === 'pdf' ? state.docs[p.docIdx] : null;
    if (!d?.bytes || d.unlocked || d.filled || d.repaired || p.rotation || p.annots.length) return null;
    const last = docs[docs.length - 1];
    if (last?.d === d) { if (p.pageIdx !== last.n) return null; last.n++; }
    else { if (p.pageIdx !== 0 || docs.some(x => x.d === d)) return null; docs.push({ d, n: 1 }); }
    if (i === state.pages.length - 1 && docs.some(x => x.n !== x.d.js?.numPages)) return null;
  }
  return docs.map(x => x.d);
}
async function applyUpdateNow(docs) {
  if (docs?.length) {
    try {
      await idb.put('updResume', { files: docs.map(d => ({ name: d.name, bytes: d.bytes instanceof Uint8Array ? d.bytes : new Uint8Array(d.bytes), handle: d.handle || null })),
        sel: state.sel, fromArchive: state.fromArchive || null, akte: state.akte || '', at: Date.now() });
      sessionStorage.setItem('mpdf.resume', '1');
    } catch (e) { console.warn('Update: Dokument merken', e); return; }   // nicht merken können → lieber warten
  }
  try { sessionStorage.setItem('mpdf.updated', '1'); } catch {}
  state.dirty = false; location.reload();
}
function quietUpdate() {
  if (!upd.ready || busyNow()) return;
  if (!state.pages.length) return applyUpdateNow(null);
  if (VIEW_ONLY) return;   // Betrachter: das Dokument kam vom Portal und ließe sich nach dem Neuladen nicht wiederherstellen
  const idle = (hiddenSince && Date.now() - hiddenSince > 60 * 1000) || Date.now() - lastInput > 10 * 60 * 1000;
  const docs = idle && resumable(); if (docs) applyUpdateNow(docs);
}
function newVersionActive() {
  upd.ready = true;
  // Nichts in Arbeit? Dann gleich auf die neue Version wechseln – sonst im ersten ruhigen Moment (ungespeicherte Arbeit bleibt erhalten)
  if (!state.pages.length && !busyNow()) { applyUpdateNow(null); return; }
  $('#updBtn').hidden = false;
  if (!upd.quiet) { upd.quiet = setInterval(quietUpdate, 20 * 1000); document.addEventListener('visibilitychange', () => setTimeout(quietUpdate, 61 * 1000)); }
  status(`Eine neue Version von ${APP.name} ist bereit – sie wird automatisch übernommen, sobald das Dokument gespeichert und gerade nicht in Arbeit ist (oder jetzt unten rechts „neu laden“).`);
  if (upd.manual) toast('Update geladen – wird automatisch übernommen, sobald gerade nichts in Arbeit ist.');
}
// Nach dem Wechsel: mitgenommene PDFs wieder öffnen (nur einmal, nur kurz nach dem Neuladen)
async function resumeAfterUpdate() {
  let s = null;
  try { if (!sessionStorage.getItem('mpdf.resume')) return; sessionStorage.removeItem('mpdf.resume'); s = await idb.get('updResume'); await idb.del('updResume'); } catch {}
  if (!s?.files?.length || Date.now() - s.at > 10 * 60 * 1000) return;
  const files = s.files.map(f => { const file = new File([f.bytes], f.name, { type: 'application/pdf' }); if (f.handle) window.pdfmyHandles.set(file, f.handle); return file; });
  await importFiles(files);
  if (s.fromArchive) state.fromArchive = s.fromArchive;
  if (s.akte) { state.akte = s.akte; const a = $('#akte'); if (a) a.value = s.akte; }
  if (s.sel > 0 && s.sel < state.pages.length) { state.sel = s.sel; renderThumbs(); renderStage(); }
  state.dirty = false;
}
async function checkUpdates(manual) {
  upd.manual = manual;
  if (!upd.reg) { if (manual) toast('Updates können nur online geprüft werden.'); return; }
  if (upd.ready) { newVersionActive(); return; }
  if (manual) status('Suche nach Updates …');
  try { await upd.reg.update(); } catch { if (manual) toast('Keine Verbindung zum Server – bitte später erneut versuchen.'); return; }
  // Neue Fassung ist schon aktiv (z. B. von einem anderen Tab oder vom Browser übernommen), diese Seite läuft aber noch mit der alten:
  // wie ein gefundenes Update behandeln – neu laden, sobald nichts in Arbeit ist (Meldung 2026-0018)
  try { const was = await loadedVersion, jetzt = await versionKey(); if (was && jetzt && was !== jetzt && !upd.reg.installing && !upd.reg.waiting) { newVersionActive(); return; } } catch {}
  if (!manual) return;
  const scanOld = scanOutdated() ? ` · pdfmy Scan ${scanLatest()} ist verfügbar (installiert: ${state.scanVersion}) – unter „Scannen“ aktualisieren` : '';
  if (upd.reg.installing || upd.reg.waiting) { status(`Update gefunden – wird geladen …${scanOld}`); toast('Update gefunden – wird geladen …'); }
  else {
    const nr = await versionNo(), l = await versionLabel(), v = [nr, l].filter((x, i) => x && !(i && nr && x.endsWith(nr))).join(', '), msg = `Sie haben die neueste Version${v ? ` (${v})` : ''}.`;
    status(msg + scanOld); toast(msg + (scanOld ? ' pdfmy Scan kann aktualisiert werden.' : ''));
  }
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !NATIVE) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    upd.reg = reg;
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'activated' && hadController) newVersionActive(); });
    });
    const check = () => checkUpdates(false);
    setInterval(check, 10 * 60 * 1000);                                                                 // alle 10 Minuten
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });   // beim Zurückkehren zum Tab
    addEventListener('online', check);                                                                   // wenn die Verbindung wieder da ist
    setTimeout(check, 3 * 1000);                                                                         // und gleich nach dem Start (z. B. beim Öffnen eines Outlook-Anhangs)
    offlineReady();
  }).catch(e => console.warn('Service Worker:', e));
  $('#updBtn').onclick = () => {
    if (state.dirty && state.pages.length && !confirm('Es gibt ungespeicherte Änderungen. Trotzdem neu laden?')) return;
    if (upd.ready && !state.dirty && state.pages.length) { const docs = resumable(); if (docs) return applyUpdateNow(docs); }   // geöffnete PDFs mitnehmen
    state.dirty = false; location.reload();
  };
  // Nach einem automatischen Wechsel kurz Bescheid geben
  try {
    if (sessionStorage.getItem('mpdf.updated')) {
      sessionStorage.removeItem('mpdf.updated');
      const back = !!sessionStorage.getItem('mpdf.resume');
      setTimeout(() => resumeAfterUpdate().catch(e => console.warn('Nach Update wieder öffnen', e)), 300);
      // „Was ist neu“ (app-v388): einmal je Neuerungsstand nach dem Update-Hinweis zeigen
      if (LS.get('newsSeen', '') !== NEWS.id) setTimeout(() => { LS.set('newsSeen', NEWS.id); toast(I18N.t('Neu:') + ' ' + NEWS.items.map(s => I18N.t(s)).join(' · '), 15000); }, 7500);
      versionLabel().then(v => { status(`${APP.name} wurde aktualisiert${v ? ` (${v})` : ''}.`); toast(back ? `${APP.name} wurde automatisch aktualisiert${v ? ` (${v})` : ''} – Ihr Dokument ist wieder geöffnet.` : `${APP.name} wurde auf die neue Version aktualisiert${v ? ` (${v})` : ''}.`, 7000); });
    }
  } catch {}
}
/* Offline-Betrieb sichern und anzeigen: kurz nach dem Start fragt die Seite den Service Worker, was offline fehlt, und lässt es
   nachladen (Pflichtdateien, iPhone-Fotos, Schriften, OCR-Sprache der Oberfläche; große Schriften nur im WLAN). Unten erscheint
   „offline bereit“. Der Browser wird gebeten, den Speicher dauerhaft zu behalten (sonst kann er ihn bei Platzmangel löschen). */
function offlineReady() {
  const el = $('#offState'); if (!el || !navigator.serviceWorker) return;
  const c = navigator.connection, heavy = !!c && !c.saveData && c.type !== 'cellular' && !/^(slow-)?2g$/.test(c.effectiveType || '');
  // Offline-Vorrat (Dialog unten): gewählte Sprachen, Office-Schriften und CJK-Schrift bei jedem Start vollständig halten
  const ask = id => navigator.serviceWorker.ready.then(reg => {
    // Sprache der Texterkennung erst vorhalten, wenn sie schon einmal lief (Leitplanke 8: der erste Besuch lädt keine Binärdaten)
    const v = offVorrat(), used = !!LS.get('ocrGenutzt', 0), langs = [...new Set([...(used && typeof ocrPrimary === 'function' ? String(ocrPrimary() || '').split('+') : []), ...v.langs])].filter(Boolean);
    reg.active?.postMessage({ type: 'pdfmy:offline', id, langs, ui: I18N.lang, heavy: heavy || v.heavy, cjk: v.cjk, load: navigator.onLine });   // ui: Wörterbuch der Oberflächensprache offline vorhalten
  });
  offAsk = ask;
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data?.type !== 'pdfmy:offline') return;
    offLast = e.data; if ($('#offDlg')?.open) offShow();
    el.hidden = false;
    el.textContent = e.data.ready ? I18N.t('Offline bereit') : I18N.t('Offline-Speicher unvollständig');   // getrennte Aufrufe: das Sammelwerkzeug der Übersetzungen erkennt nur Texte direkt in I18N.t(…)
    el.title = I18N.t(e.data.ready ? (e.data.extraMissing ? 'PDFMy funktioniert ohne Internet. Einige Zusatzdateien (z. B. Schriften für Word-Dateien) lädt PDFMy, sobald WLAN da ist.' : 'PDFMy funktioniert ohne Internet – alle Dateien sind auf diesem Gerät gespeichert.')
      : 'Noch nicht alle Programmteile sind auf diesem Gerät gespeichert – mit Internet öffnen, PDFMy lädt sie automatisch nach.');
    el.classList.toggle('bad', !e.data.ready);
    if (e.data.ready) iosOfflineHint();
  });
  setTimeout(ask, 4000); addEventListener('online', () => setTimeout(ask, 2000));
  navigator.storage?.persist?.().catch(() => {});
}
/* Dialog „Offline-Vorrat“ (Klick auf „Offline bereit“ unten): Speicher, dauerhafte Speicherung, Auswahl zusätzlicher Dateien.
   Die Auswahl merkt sich der Browser (nur Einstellungen, keine Dokumente) und offlineReady hält sie bei jedem Start vollständig. */
let offAsk = null, offLast = null, offWarten = false;
const offVorrat = () => { const v = LS.get('offVorrat', {}) || {}; return { langs: Array.isArray(v.langs) ? v.langs.filter(l => /^[a-z_]{3,8}$/.test(l)) : [], heavy: !!v.heavy, cjk: !!v.cjk }; };
async function offShow() {
  const T = (k, ...v) => String(I18N.t(k)).replace(/\{(\d+)\}/g, (a, n) => v[n] ?? a);
  const d = offLast;
  $('#offStatus').textContent = !navigator.onLine ? T('Gerade ohne Internet – PDFMy arbeitet mit dem, was gespeichert ist.')
    : offWarten ? T('Lädt …') : !d ? T('Prüfe den Offline-Speicher …')
    : !d.ready ? T('Noch nicht alle Programmteile gespeichert – sie werden nachgeladen.')
    : d.extraMissing ? T('Offline bereit. {0} gewählte Zusatzdatei(en) fehlen noch – „Jetzt laden“ holt sie.', d.extraMissing) : T('Offline bereit – alles Gewählte ist auf diesem Gerät gespeichert.');
  try {
    const e = await navigator.storage?.estimate?.(), dauer = await navigator.storage?.persisted?.();
    const mb = n => (n / 1048576).toLocaleString(I18N.info?.bcp || 'de-DE', { maximumFractionDigits: 0 });
    $('#offSpeicher').textContent = (e ? T('Belegt: {0} MB von {1} MB, die der Browser für PDFMy erlaubt.', mb(e.usage || 0), mb(e.quota || 0)) + ' ' : '')
      + (dauer ? T('Der Browser behält den Speicher dauerhaft.') : T('Der Browser darf den Speicher bei Platzmangel löschen – als App installieren hilft.'));
  } catch { $('#offSpeicher').textContent = ''; }
}
function offOpen() {
  const v = offVorrat(), box = $('#offLangs'); box.textContent = '';
  const ocrL = [...I18N.LANGS.filter(l => l.ocr && !l.code.startsWith('en-')), { ocr: 'eng', name: 'English' }, ...I18N.OCR_EXTRA].filter(l => l.ocr)
    .filter((l, i, a) => a.findIndex(x => x.ocr === l.ocr) === i).sort((x, y) => x.name.localeCompare(y.name, 'de'));
  for (const l of ocrL) {
    const lab = document.createElement('label'), c = document.createElement('input'); lab.className = 'cb'; lab.translate = false;
    c.type = 'checkbox'; c.value = l.ocr; c.checked = v.langs.includes(l.ocr); lab.append(c, ' ' + l.name); box.append(lab);
  }
  $('#offHeavy').checked = v.heavy; $('#offCjk').checked = v.cjk;
  $('#offDlg').showModal(); offShow(); offAsk?.();
}
$('#offState').onclick = offOpen;
$('#offGo').onclick = async () => {
  const langs = [...$('#offLangs').querySelectorAll('input:checked')].map(c => c.value);
  LS.set('offVorrat', { langs, heavy: $('#offHeavy').checked, cjk: $('#offCjk').checked });
  if (!navigator.onLine) { offShow(); return; }
  navigator.storage?.persist?.().catch(() => {});
  offWarten = true; offShow();
  // auf die Antwort genau dieser Anfrage warten (nicht auf eine frühere vom Start)
  const id = 'vorrat-' + Date.now();
  const fertig = new Promise(res => { const h = e => { if (e.data?.type === 'pdfmy:offline' && e.data.id === id) { navigator.serviceWorker.removeEventListener('message', h); res(); } }; navigator.serviceWorker.addEventListener('message', h); });
  offAsk?.(id); await Promise.race([fertig, new Promise(r => setTimeout(r, 10 * 60 * 1000))]);
  offWarten = false; offShow();
};
// iPhone/iPad (Safari): ohne Installation löscht Safari den Offline-Speicher nach etwa 7 Tagen ohne Nutzung – einmal darauf hinweisen
function iosOfflineHint() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Merker nur im Arbeitsspeicher (höchstens einmal je Sitzung): Ein ohne Zutun gesetzter Eintrag im Browser wäre nach § 25 TDDDG
  // nicht erforderlich (DSK-Orientierungshilfe Digitale Dienste 1.2, Rn. 80). Alten Eintrag entfernen.
  LS.del('iosOfflineHint');
  if (!ios || navigator.standalone || matchMedia('(display-mode: standalone)').matches || iosOfflineHint.shown) return;
  iosOfflineHint.shown = true;
  toast(I18N.t('Tipp für den Offline-Betrieb: In Safari auf „Teilen“ und „Zum Home-Bildschirm“ tippen. Dann bleibt PDFMy auch ohne Internet dauerhaft verfügbar – sonst löscht Safari den Offline-Speicher nach etwa 7 Tagen ohne Nutzung.'), 12000);
}
$('#btnUpdate').onclick = () => checkUpdates(true);
// Sprache gewählt, aber Wörterbuch offline nicht vorhanden: nicht still deutsch bleiben, sondern erklären (zweisprachig, da unübersetzt)
I18N.ready().then(() => { if (I18N.missing()) toast('Die gewählte Sprache ist offline noch nicht verfügbar – bitte PDFMy einmal mit Internet öffnen. · This language is not available offline yet – please open PDFMy once while online.', 12000); });
I18N.ready().then(versionLabel).then(async v => { const nr = await versionNo(); if (v) { $('#verInfo').textContent = `${APP.name}${nr && !v.includes(nr) ? ' ' + nr : ''} · ${I18N.t(v)}`; $('#btnUpdate').title = `Nach einer neuen Version suchen – installiert: ${v}`; } });
refresh();
