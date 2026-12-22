// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Korrekturen und Meldungen von Partnern (korrektur-entwicklung.html, GF 16.12.2026) → melden.php mit art 'korrektur'.
// Senden nur durch einen Menschen (GF 16.12.2026): Pflicht-Häkchen „selbst geprüft“; eine KI darf nur die Vorlage ausfüllen.
// Gesendete Meldungen (Nummer und Abfrage-Token) merkt sich nur dieser Browser, um den Stand anzuzeigen.
'use strict';
{
  const $ = s => document.querySelector(s);
  const form = $('#kForm'), erg = $('#kErgebnis'), btn = $('#kSenden');
  const SPEICHER = 'pdfmyKorrekturen', MAX_TEXT = 60000;   // nur Text, keine Dateien (GF 16.12.2026)
  const ARTEN = { bug: 'Fehler', idea: 'Verbesserung', text: 'Übersetzung oder Text', code: 'Code-Beitrag' };
  const wert = id => $(id).value.trim();
  const art = () => form.querySelector('input[name="kArt"]:checked').value;
  const zeige = (html, fehler) => { erg.hidden = false; erg.classList.toggle('fehler', !!fehler); erg.innerHTML = html; erg.scrollIntoView({ block: 'nearest' }); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const liesListe = () => { try { return JSON.parse(localStorage.getItem(SPEICHER) || '[]'); } catch { return []; } };
  const merke = e => { try { localStorage.setItem(SPEICHER, JSON.stringify([e, ...liesListe()].slice(0, 50))); } catch {} };

  // Vorlage für KI-Assistenten: Überschrift „## Feld“ je Formularfeld; ausgefüllt wieder einfügen → Formular wird gefüllt
  const FELDER = [
    ['Titel', '#kTitel'], ['Art (bug | idea | text | code)', 'art'], ['Fassung (pdfmy.ge | pdfmy.de | andere | entwicklung)', '#kPartner'],
    ['Name oder Kennung', '#kName'], ['Betroffen (Seite, Funktion oder Datei)', '#kBereich'], ['Version', '#kVersion'],
    ['Gerät, System und Browser', '#kGeraet'], ['Sprache der Oberfläche', '#kSprache'],
    ['Schritte zum Nachstellen', '#kSchritte'], ['Was passiert', '#kIst'], ['Was sollte passieren', '#kSoll'],
    ['Nutzen und Anlass', '#kNutzen'], ['Vorschlag', '#kVorschlag'],
    ['Ort des Textes', '#kTextOrt'], ['Bisheriger Text', '#kTextAlt'], ['Richtiger Text', '#kTextNeu'],
    ['Zweck des Code-Beitrags', '#kCodeZweck'], ['Git-Basis', '#kBasis'], ['Dateien und Zeilen', '#kDateienZeilen'],
    ['Konsole oder Stacktrace', '#kKonsole'], ['Patch (unified diff)', '#kPatch'], ['Testfall', '#kTest'], ['Auswirkungen', '#kAuswirkung'],
    ['Prüfung', '#kPruefung'], ['E-Mail für die Rückmeldung', '#kEmail'],
  ];
  const VORLAGE = '# PDFMy-Meldung\n(Nur ausfüllen, was zutrifft. Überschriften nicht ändern. Keine Zugangsdaten oder persönlichen Daten.)\n\n'
    + FELDER.map(([t, id]) => `## ${t}\n${id === 'art' ? 'bug' : id === '#kPartner' ? 'pdfmy.de' : ''}\n`).join('\n');
  $('#kVorlage').textContent = VORLAGE;
  $('#kVorlageKopieren').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(VORLAGE); $('#kVorlageOk').textContent = 'Kopiert.'; }
    catch { $('#kVorlageOk').textContent = 'Bitte die Vorlage oben markieren und kopieren.'; }
  });
  const schluessel = t => t.toLowerCase().replace(/\s*\(.*$/, '').trim();
  function uebernehmen(text) {
    const teile = String(text).replace(/\r\n/g, '\n').split(/^##[ \t]+(.+)$/m), werte = {};
    for (let i = 1; i < teile.length; i += 2) werte[schluessel(teile[i])] = teile[i + 1].replace(/^\n+|\n+$/g, '');
    let n = 0;
    for (const [t, id] of FELDER) {
      const v = werte[schluessel(t)]; if (v === undefined || v === '') continue;
      if (id === 'art') { const r = form.querySelector(`input[name="kArt"][value="${CSS.escape(v.trim().toLowerCase())}"]`); if (r) { r.checked = true; form.dataset.art = r.value; if (r.value === 'code') $('#kDev').open = true; n++; } continue; }
      const el = $(id);
      if (el.tagName === 'SELECT') { if ([...el.options].some(o => o.value === v.trim())) { el.value = v.trim(); n++; } continue; }
      el.value = v; n++;
      if (['#kBasis', '#kDateienZeilen', '#kKonsole', '#kPatch', '#kTest', '#kAuswirkung'].includes(id)) $('#kDev').open = true;
    }
    return n;
  }
  $('#kUebernehmen').addEventListener('click', () => {
    const n = uebernehmen($('#kEinfuegen').value);
    $('#kUebernehmenOk').textContent = n ? `${n} Felder übernommen – bitte prüfen, bestätigen und dann „Direkt senden“.` : 'Keine Felder erkannt – bitte die Überschriften der Vorlage beibehalten.';
    if (n) $('#kTitel').focus();
  });

  // Spam-Schutz: einmaliges Formular-Zeichen vom Server (gilt frühestens nach 5 s), Lockfeld „webseite“ bleibt leer
  let formular = '';
  const zeichenHolen = () => fetch('melden.php?formular=1', { cache: 'no-store' }).then(r => r.json()).then(d => { formular = d.formular || ''; }).catch(() => { formular = ''; });
  zeichenHolen();

  form.addEventListener('change', e => { if (e.target.name === 'kArt') { form.dataset.art = art(); if (art() === 'code') $('#kDev').open = true; } });

  function bericht() {
    const a = art(), zeilen = [`Art: ${ARTEN[a]}`, `Fassung: ${wert('#kPartner')}`];
    const feld = (titel, id) => { const v = wert(id); if (v) zeilen.push('', `${titel}:`, v); };
    if (wert('#kName')) zeilen.push(`Von: ${wert('#kName')}`);
    if (wert('#kBereich')) zeilen.push(`Betroffen: ${wert('#kBereich')}`);
    if (wert('#kVersion')) zeilen.push(`Version: ${wert('#kVersion')}`);
    if (wert('#kGeraet')) zeilen.push(`Gerät/Browser: ${wert('#kGeraet')}`);
    zeilen.push(`Browser (automatisch): ${navigator.userAgent}`);
    if (a === 'bug') { feld('Schritte zum Nachstellen', '#kSchritte'); feld('Was passiert', '#kIst'); feld('Was sollte passieren', '#kSoll'); }
    if (a === 'idea') { feld('Nutzen und Anlass', '#kNutzen'); feld('Vorschlag', '#kVorschlag'); }
    if (a === 'text') { feld('Ort des Textes', '#kTextOrt'); feld('Bisheriger Text', '#kTextAlt'); feld('Richtiger Text', '#kTextNeu'); }
    if (a === 'code') feld('Zweck des Beitrags', '#kCodeZweck');
    if (wert('#kBasis')) zeilen.push('', `Basis (Git): ${wert('#kBasis')}`);
    if (wert('#kDateienZeilen')) zeilen.push(`Dateien/Zeilen: ${wert('#kDateienZeilen')}`);
    feld('Konsole/Stacktrace', '#kKonsole'); feld('Patch', '#kPatch'); feld('Testfall', '#kTest'); feld('Auswirkungen', '#kAuswirkung');
    feld('Prüfung', '#kPruefung');
    return zeilen.join('\n');
  }

  function pflichtFehlt() {
    if (!wert('#kTitel')) return 'Bitte einen kurzen Titel angeben.';
    const a = art();
    if (a === 'bug' && !(wert('#kIst') || wert('#kSchritte'))) return 'Bitte beschreiben, was passiert, oder die Schritte zum Nachstellen angeben.';
    if (a === 'idea' && !(wert('#kNutzen') || wert('#kVorschlag'))) return 'Bitte den Vorschlag oder seinen Nutzen beschreiben.';
    if (a === 'text' && !wert('#kTextNeu')) return 'Bitte den richtigen Text angeben.';
    if (a === 'code' && !wert('#kCodeZweck')) return 'Bitte beschreiben, was der Beitrag ändert und warum.';
    if (a === 'code' && !wert('#kPatch')) return 'Bitte den Patch als Text einfügen.';
    if (bericht().length > MAX_TEXT) return 'Die Meldung ist zu lang (höchstens 60 000 Zeichen) – bitte auf mehrere Meldungen verteilen.';
    if (!$('#kBestaetigt').checked) return 'Bitte bestätigen, dass Sie die Angaben selbst geprüft haben und als Mensch absenden.';
    const mail = wert('#kEmail'); if (mail && !$('#kEmail').checkValidity()) return 'Die E-Mail-Adresse ist ungültig.';
    return '';
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fehlt = pflichtFehlt(); if (fehlt) { zeige(esc(fehlt), true); return; }
    btn.disabled = true; zeige('Wird gesendet …');
    try {
      const body = { art: 'korrektur', typ: art(), betreff: `[${ARTEN[art()]}] ${wert('#kTitel')}`, text: bericht(), email: wert('#kEmail'),
        app: wert('#kVersion'), sprache: wert('#kSprache'), partner: wert('#kPartner'), bereich: wert('#kBereich'), bestaetigt: true, formular, webseite: $('#kWebseite').value };
      const r = await fetch('melden.php', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { zeichenHolen(); throw new Error(d.fehler === 'zu schnell' ? 'Bitte einen Moment warten und erneut senden.' : d.fehler === 'doppelt' ? 'Diese Meldung ist schon angekommen.' : /^formular/.test(d.fehler || '') ? 'Die Seite war zu lange offen – bitte erneut senden.' : r.status === 429 ? 'Zu viele Meldungen in kurzer Zeit – bitte in einer Stunde erneut senden.' : r.status === 413 ? 'Die Meldung ist zu lang – bitte auf mehrere Meldungen verteilen.' : 'Senden ist gerade nicht möglich. Bitte später erneut versuchen.'); }
      merke({ id: d.id, t: d.token, titel: body.betreff, datum: new Date().toLocaleDateString('de-DE') });
      const link = standLink(d.id, d.token);
      zeige(`<b>Danke! Ihre Meldung ${esc(d.id)} ist angekommen.</b> Wir bearbeiten sie${body.email ? ' und schreiben Ihnen bei jedem Schritt' : ''}. `
        + `Ihr persönlicher Stand-Link – bitte aufbewahren, er zeigt den Stand auf jedem Gerät:<span class="klink"><code>${esc(link)}</code> <button type="button" class="kneben" id="kLinkKopieren">Link kopieren</button></span>`);
      $('#kLinkKopieren').addEventListener('click', async e => { try { await navigator.clipboard.writeText(link); e.target.textContent = 'Kopiert'; } catch { e.target.textContent = 'Bitte markieren und kopieren'; } });
      zeichenHolen(); form.reset(); form.dataset.art = 'bug'; $('#kDev').open = false; liste();
    } catch (err) { zeige(esc(err.message || String(err)), true); }
    finally { btn.disabled = false; }
  });

  // Stand: verständliche Stufen, Datum der letzten Änderung, Version, Antwort; Stand-Link für jedes Gerät
  const STUFEN = { 'neu': 'eingegangen', 'in Arbeit': 'in Bearbeitung', 'in Prüfung': 'in Prüfung (Test vor der Veröffentlichung)',
    'erledigt': 'erledigt', 'kein Fehler': 'geprüft – kein Fehler', 'beantwortet': 'beantwortet' };
  const standLink = (id, t) => `${location.origin}${location.pathname}#stand=${id}.${t}`;
  const datum = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }); };
  async function liste() {
    const eintraege = liesListe(), ul = $('#kListe');
    $('#kKeine').hidden = eintraege.length > 0;
    ul.innerHTML = eintraege.map(e => `<li data-id="${esc(e.id)}"><b>${esc(e.id)}</b> – ${esc(e.titel || 'Meldung')}${e.datum ? ` (gesendet ${esc(e.datum)})` : ''}<br>Stand: <span class="kst">…</span> <small class="kzeit"></small><span class="kant" hidden></span></li>`).join('');
    for (const e of eintraege) {
      const li = ul.querySelector(`li[data-id="${CSS.escape(e.id)}"]`), st = li.querySelector('.kst');
      try {
        const d = await fetch(`melden.php?id=${encodeURIComponent(e.id)}&t=${encodeURIComponent(e.t)}`, { cache: 'no-store' }).then(r => r.json());
        if (!d.ok) { st.textContent = 'nicht abrufbar'; continue; }
        st.textContent = (STUFEN[d.status] || d.status) + (d.status === 'erledigt' && d.version ? ` – enthalten in PDFMy ${d.version}` : '');
        li.querySelector('.kzeit').textContent = d.aktualisiert ? `(zuletzt geändert ${datum(d.aktualisiert)})` : '';
        if (d.antwort) { const a = li.querySelector('.kant'); a.hidden = false; a.textContent = 'Antwort: ' + d.antwort; }
      } catch { st.textContent = 'nicht abrufbar'; }
    }
  }
  function standUebernehmen(text) {
    const m = String(text).match(/(\d{4}-\d{4,6})\.([0-9a-f]{32})/);
    if (!m) return false;
    if (!liesListe().some(e => e.id === m[1])) merke({ id: m[1], t: m[2], titel: '', datum: '' });
    return true;
  }
  $('#kStandHolen').addEventListener('click', () => {
    const ok = standUebernehmen($('#kStandLink').value);
    $('#kStandOk').textContent = ok ? 'Übernommen – der Stand steht unten.' : 'Kein gültiger Stand-Link erkannt.';
    if (ok) { $('#kStandLink').value = ''; liste(); }
  });
  if (/^#stand=/.test(location.hash) && standUebernehmen(location.hash)) {
    history.replaceState(null, '', location.pathname + '#stand');   // Schlüssel nicht in der Adresszeile stehen lassen
    $('#stand').scrollIntoView();
  }
  liste();
}
