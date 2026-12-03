// Erzeugt das Merkblatt für Bewerberinnen und Bewerber in allen Sprachen der App als PDF (headless Chrome).
// Quelle: tools/merkblatt/vorlage.html + texte/<sprache>.json → tools/site/merkblatt/PDFMy-Merkblatt-<sprache>.pdf
// Die Website stellt sie unter https://pdfmy.de/merkblatt/ bereit (Links in Anschreiben an Arbeitsagenturen, Jobcenter, Beratungsstellen).
// QR-Code mit Herkunft ?von=merkblatt-<sprache> für die Zugriffsstatistik. Amtliche Begriffe bleiben in Klammern auf Deutsch.
// Aufruf: node tools/merkblatt/erzeugen.js [sprache …]
const fs = require('node:fs'), path = require('node:path');
const { launch } = require('../cdp.js');
const q = require('../../vendor/qrcode.js');
const dir = __dirname, OUT = path.join(dir, '..', 'site', 'merkblatt');
const RTL = new Set(['ar', 'fa', 'ps', 'ckb']);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const qrSvg = url => {
  const qr = q(0, 'M'); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), m = 2; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1b2330"/></svg>`;
};
const vorlage = fs.readFileSync(path.join(dir, 'vorlage.html'), 'utf8');
const de = JSON.parse(fs.readFileSync(path.join(dir, 'texte', 'de.json'), 'utf8'));
const wahl = process.argv.slice(2);
const sprachen = fs.readdirSync(path.join(dir, 'texte')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(s => !wahl.length || wahl.includes(s));
// Aufträge: je Sprache das Merkblatt für Bewerber; dazu Sonder-Merkblätter (tools/merkblatt/sonder/<name>.json mit _datei, _von, _lang) – z. B. für Behörden
const auftraege = [...sprachen.map(s => ({ key: s, file: path.join(dir, 'texte', s + '.json'), lang: s, out: `PDFMy-Merkblatt-${s}.pdf`, von: `merkblatt-${s}` })),
  ...fs.readdirSync(path.join(dir, 'sonder')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => !wahl.length || wahl.includes(n)).map(n => { const t = JSON.parse(fs.readFileSync(path.join(dir, 'sonder', n + '.json'), 'utf8')); return { key: n, file: path.join(dir, 'sonder', n + '.json'), lang: t._lang || 'de', out: t._datei, von: t._von }; })];
// Übersichtsseite https://pdfmy.de/merkblatt/ – alle vorhandenen Fassungen, Sprachname in Eigenbezeichnung und auf Deutsch.
const NAMEN = { de: ['Deutsch', 'Deutsch'], en: ['English', 'Englisch'], fr: ['Français', 'Französisch'], it: ['Italiano', 'Italienisch'], es: ['Español', 'Spanisch'],
  pt: ['Português', 'Portugiesisch'], nl: ['Nederlands', 'Niederländisch'], pl: ['Polski', 'Polnisch'], cs: ['Čeština', 'Tschechisch'], sk: ['Slovenčina', 'Slowakisch'],
  hu: ['Magyar', 'Ungarisch'], ro: ['Română', 'Rumänisch'], bg: ['Български', 'Bulgarisch'], el: ['Ελληνικά', 'Griechisch'], hr: ['Hrvatski', 'Kroatisch'],
  sl: ['Slovenščina', 'Slowenisch'], sr: ['Српски', 'Serbisch'], bs: ['Bosanski', 'Bosnisch'], mk: ['Македонски', 'Mazedonisch'], sq: ['Shqip', 'Albanisch'],
  da: ['Dansk', 'Dänisch'], sv: ['Svenska', 'Schwedisch'], nb: ['Norsk', 'Norwegisch'], fi: ['Suomi', 'Finnisch'], et: ['Eesti', 'Estnisch'], lv: ['Latviešu', 'Lettisch'],
  lt: ['Lietuvių', 'Litauisch'], ga: ['Gaeilge', 'Irisch'], mt: ['Malti', 'Maltesisch'], is: ['Íslenska', 'Isländisch'], ca: ['Català', 'Katalanisch'], eu: ['Euskara', 'Baskisch'],
  gl: ['Galego', 'Galicisch'], lb: ['Lëtzebuergesch', 'Luxemburgisch'], cy: ['Cymraeg', 'Walisisch'], tr: ['Türkçe', 'Türkisch'], ru: ['Русский', 'Russisch'],
  uk: ['Українська', 'Ukrainisch'], be: ['Беларуская', 'Belarussisch'], ar: ['العربية', 'Arabisch'], fa: ['فارسی / دری', 'Persisch (Dari)'], ps: ['پښتو', 'Paschtu'],
  ckb: ['کوردی (سۆرانی)', 'Kurdisch (Sorani)'], kmr: ['Kurdî (Kurmancî)', 'Kurdisch (Kurmanci)'], so: ['Soomaali', 'Somali'], ti: ['ትግርኛ', 'Tigrinya'], ka: ['ქართული', 'Georgisch'] };
const uebersicht = () => {
  const da = Object.keys(NAMEN).filter(s => fs.existsSync(path.join(OUT, `PDFMy-Merkblatt-${s}.pdf`)));
  const li = da.map(s => `<li><a href="PDFMy-Merkblatt-${s}.pdf" hreflang="${s}"><b lang="${s}" dir="${RTL.has(s) ? 'rtl' : 'ltr'}">${esc(NAMEN[s][0])}</b>${s === 'de' ? '' : `<span>${esc(NAMEN[s][1])}</span>`}</a></li>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>PDFMy – Merkblatt für Bewerberinnen und Bewerber in ${da.length} Sprachen</title>
<meta name="description" content="Kostenloses Merkblatt zu PDFMy für Arbeitsuchende in ${da.length} Sprachen – zum Ausdrucken, Auslegen und Weiterleiten in Jobcentern, Agenturen für Arbeit und Beratungsstellen.">
<link rel="canonical" href="https://pdfmy.de/merkblatt/"><link rel="icon" href="../icons/mentor-192.png">
<style>
:root { --navy: #0f6e8c; --ink: #1b2330; --line: #d3dde3; --bg: #fff; --card: #f6fafb; }
@media (prefers-color-scheme: dark) { :root { --navy: #6cc3e0; --ink: #e8edf2; --line: #34424d; --bg: #141a20; --card: #1c242c; } }
* { box-sizing: border-box; } body { margin: 0; font-family: "Segoe UI", system-ui, Ebrima, Sylfaen, Arial, sans-serif; color: var(--ink); background: var(--bg); }
main { max-width: 900px; margin: 0 auto; padding: 24px 16px 40px; } h1 { color: var(--navy); font-size: 1.6rem; margin: .2em 0 .4em; }
.lead { line-height: 1.5; } ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
li a { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--card); color: var(--ink); text-decoration: none; }
li a:hover, li a:focus-visible { border-color: var(--navy); } li b { font-size: 1.05rem; } li span { font-size: .85rem; opacity: .75; }
.top a { color: var(--navy); font-weight: 700; text-decoration: none; font-size: 1.3rem; } footer { margin-top: 24px; font-size: .85rem; opacity: .75; } footer a { color: inherit; }
</style></head><body><main>
<p class="top"><a href="../">PDFMy</a></p>
<h1>Merkblatt für Bewerberinnen und Bewerber – in ${da.length} Sprachen</h1>
<p class="lead">Eine Seite zum Ausdrucken, Auslegen oder Weiterleiten: Was PDFMy kann und wie man startet – kostenlos, ohne Anmeldung, die Unterlagen bleiben auf dem eigenen Gerät. Amtliche Begriffe wie „Nachweis der Eigenbemühungen“ stehen in jeder Sprache zusätzlich auf Deutsch dabei.</p>
<ul>
${li}
</ul>
<footer>© ${new Date().getFullYear()} Mentor GmbH, Paderborn · <a href="../impressum.html">Impressum</a> · <a href="../datenschutz.html">Datenschutz</a></footer>
</main></body></html>
`);
  console.log('Übersicht:', da.length, 'Sprachen');
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await launch({ W: 794, H: 1123 });
  try {
    for (const a of auftraege) {
      const s = a.lang, t = JSON.parse(fs.readFileSync(a.file, 'utf8'));
      const fehlt = Object.keys(de).filter(k => !t[k]);
      if (fehlt.length) throw new Error(`${s}: es fehlen ${fehlt.join(', ')}`);
      let html = vorlage.replace('{{LANG}}', s).replace('{{DIR}}', RTL.has(s) ? 'rtl' : 'ltr').replace('{{QR}}', qrSvg(`https://pdfmy.de/?von=${a.von}`));
      // Rechts-nach-links: lateinische/kyrillische Einschübe (z. B. „Nachweis der Eigenbemühungen“) isolieren, sonst springen Klammern und Wortfolge.
      const iso = RTL.has(s) ? v => v.replace(/[\p{Script=Latin}\p{Script=Cyrillic}][\p{Script=Latin}\p{Script=Cyrillic}0-9 .,\-]*[\p{Script=Latin}\p{Script=Cyrillic}]/gu, '<bdi dir="ltr">$&</bdi>') : v => v;
      html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => k in t ? (k === 'titel' ? esc(t[k]) : iso(esc(t[k]))) : m);
      if (/\{\{\w+\}\}/.test(html)) throw new Error(`${s}: offener Platzhalter`);
      const tmp = path.join(dir, '_druck.html'); fs.writeFileSync(tmp, html);
      await b.nav('file:///' + tmp.replace(/\\/g, '/'), 1200);
      await b.ev('await document.fonts.ready; return true;');
      // Passt alles auf eine Seite? Längere Sprachen werden stufenweise enger gesetzt; reicht das nicht, Fehler statt abgeschnittenem Text.
      const ENGER = ['', '.page{padding-top:12mm} h1{margin-top:4mm} .lead{margin-bottom:3.5mm} .grid{gap:2.5mm 5mm} .start{margin-top:3.5mm;padding:4mm 5mm} .langs{margin-top:3mm}',
        '.lead{font-size:10.5pt} .card p{font-size:9.5pt} .card{padding:3mm 4mm} h1{font-size:18pt} .start ol{font-size:10pt}',
        '.lead{font-size:10pt;line-height:1.4} .card p{font-size:9pt;line-height:1.4} .card h2{font-size:11.5pt} h1{font-size:17pt} .qr{width:36mm;height:36mm}'];
      let stufe = 0;
      for (;; stufe++) {
        const zuHoch = await b.ev('const p = document.querySelector(".page"); return p.scrollHeight > p.clientHeight + 1;');
        if (!zuHoch) break;
        if (stufe + 1 >= ENGER.length) throw new Error(`${s}: Text passt nicht auf eine Seite`);
        await b.ev(`const st = document.createElement("style"); st.textContent = ${JSON.stringify(ENGER[stufe + 1])}; document.head.append(st); return true;`);
      }
      const r = await b.cmd('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
      if (!r.result?.data) throw new Error(JSON.stringify(r.error || r));
      fs.writeFileSync(path.join(OUT, a.out), Buffer.from(r.result.data, 'base64'));
      if (process.env.MERKBLATT_BILD) await b.shot(path.join(process.env.MERKBLATT_BILD, `merkblatt-${a.key}.png`));
      fs.rmSync(tmp, { force: true });
      console.log('ok', a.key, stufe ? `(enger gesetzt, Stufe ${stufe})` : '');
    }
  } finally { await b.close?.(); }
  uebersicht();
})().catch(e => { console.error(e.message || e); process.exit(1); });
