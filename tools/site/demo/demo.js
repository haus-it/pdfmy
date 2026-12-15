/* PDFMy – Vorführung für Beratungsstellen (Quelle: werbung/demo-beratung/demo.src.html, Skript ausgelagert wegen CSP) */
{
const IMG = {scannen:'../hilfe-bilder/de/scannen.webp', lebenslauf:'../hilfe-bilder/de/lebenslauf.webp', lebenslauf2:'../hilfe-bilder/de/lebenslauf2.webp', bewerbung:'../hilfe-bilder/de/bewerbung.webp'};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Begriffe je Land – aus js/land.js und js/fristen.js von PDFMy übernommen */
const LAND = {
 DE:{name:'Deutschland', stelle:'Jobcenter und Agentur für Arbeit', stelleKurz:'das Jobcenter', leute:'Arbeitsuchende', kunden:'Kundinnen und Kunden',
  mappe:'Bewerbungsmappe', ort:'Paderborn',
  nachweisDlg:'Bewerbungen und Nachweis der Eigenbemühungen', nachweisTitel:'Nachweis der Eigenbemühungen', nachweisMenu:'Bewerbungen und Nachweis …',
  nachweisHint:'Tragen Sie jede Bewerbung ein. Für das Jobcenter oder die Agentur für Arbeit speichert PDFMy daraus den Nachweis Ihrer Eigenbemühungen als PDF – zum Ausdrucken, Unterschreiben oder Hochladen. Die Liste bleibt nur in diesem Browser.',
  abgabe:'Ausdrucken und unterschreiben – oder hochladen, zum Beispiel bei jobcenter.digital.',
  sprache:'Der Nachweis ist immer deutsch, so braucht ihn das Jobcenter. Wer möchte, speichert dazu eine Lesefassung in der eigenen Sprache.',
  nummer:'Kunden- oder BG-Nummer (freiwillig)', nummerText:'Kunden-/BG-Nummer: 123D456789',
  quellen:['Jobbörse der Agentur für Arbeit','Vermittlungsvorschlag Jobcenter/Agentur','Zeitung','Internet-Stellenbörse','Firmen-Website','Initiativbewerbung','Empfehlung'],
  rows:[['01.12.2026','Muster GmbH, Paderborn','Sachbearbeiterin Kundenservice','Online-Portal','Vorstellungsgespräch'],['04.12.2026','Beispiel Markt, Bielefeld','Verkäuferin','E-Mail','Absage'],['08.12.2026','Stadtwerke Musterstadt','Bürokauffrau','Post','offen']],
  neu:['Pflegedienst Sonnenschein, Paderborn','Empfangskraft'],
  bescheid:{abs:'Jobcenter Musterstadt', typ:'Änderungsbescheid', titel:'Änderungsbescheid', datum:'11.01.2027', anrede:'wir haben Ihre Leistungen ab 01.02.2027 neu berechnet. Die Gründe finden Sie in der Anlage.',
   beleg:'Rechtsbehelfsbelehrung', satz:'Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.', rest:' Der Widerspruch ist schriftlich, zur Niederschrift oder elektronisch beim Jobcenter Musterstadt einzulegen.',
   frist:'15.02.2027', fristArt:'Widerspruch', fristNote:'aus dem Bescheiddatum gerechnet',
   antw:'Widerspruch gegen Ihren Bescheid vom 11.01.2027', baustein:'Textbaustein „Widerspruch“ wählen – Anschrift und Bezug stehen schon da.',
   tr:{English:'You can lodge an objection (Widerspruch) against this decision within one month of its notification.', 'Türkçe':'Bu karara, tebliğinden itibaren bir ay içinde itiraz (Widerspruch) edebilirsiniz.', 'Українська':'Ви можете подати заперечення (Widerspruch) проти цього рішення протягом одного місяця після його оголошення.'}},
  frist:{art:'Widerspruch gegen Bescheid (Jobcenter, Krankenkasse, Rentenversicherung …) – § 84 SGG', start:'Datum des Bescheids', datum:'11.01.2027', region:['Bundesland','Nordrhein-Westfalen'],
   ende:'Montag, 15.02.2027', vor:'Montag, 08.02.2027',
   schritte:['Bescheid vom Montag, 11.01.2027 – gilt am vierten Tag als bekannt gegeben: Freitag, 15.01.2027 (§ 37 Abs. 2 SGB X)','+ 1 Monat (§ 84 Abs. 1 SGG) → Montag, 15.02.2027','Fristende: Montag, 15.02.2027, 24:00 Uhr'],
   hinweis:'Rechenhilfe nach §§ 187 ff. BGB, § 222 ZPO und § 108 AO – die Fristenkontrolle bleibt bei Ihnen. Bitte Fristen immer zusätzlich im Fristenkalender eintragen und gegenprüfen.'}},
 AT:{name:'Österreich', stelle:'das AMS', stelleKurz:'das AMS', leute:'Arbeitsuchende', kunden:'Kundinnen und Kunden',
  mappe:'Bewerbungsmappe', ort:'Linz',
  nachweisDlg:'Bewerbungen und Liste der Eigenbewerbungen (AMS)', nachweisTitel:'Liste der Eigenbewerbungen', nachweisMenu:'Bewerbungen und Liste für das AMS …',
  nachweisHint:'Tragen Sie jede Bewerbung ein. PDFMy speichert daraus eine Liste Ihrer Eigenbewerbungen für das AMS als PDF – zum Mitnehmen zum Termin. Tragen Sie Ihre Bewerbungen zusätzlich in MeinAMS ein. Die Liste bleibt nur in diesem Browser.',
  abgabe:'Ausdrucken und zum Termin beim AMS mitnehmen. Die Bewerbungen zusätzlich in MeinAMS eintragen.',
  sprache:'Die Liste ist immer deutsch, so braucht sie das AMS. Wer möchte, speichert dazu eine Lesefassung in der eigenen Sprache.',
  nummer:'Kundennummer (freiwillig)', nummerText:'Kundennummer: 12345678',
  quellen:['Stellenangebot des AMS','Vermittlungsvorschlag AMS','Zeitung','Internet-Stellenbörse','Firmen-Website','Initiativbewerbung','Empfehlung'],
  rows:[['01.12.2026','Muster GmbH, Linz','Sachbearbeiterin Kundenservice','Online-Portal','Vorstellungsgespräch'],['04.12.2026','Beispiel Markt, Wels','Verkäuferin','E-Mail','Absage'],['08.12.2026','Stadtwerke Musterstadt','Bürokauffrau','Post','offen']],
  neu:['Pflegedienst Sonnenschein, Linz','Empfangskraft'],
  bescheid:{abs:'AMS Musterstadt, regionale Geschäftsstelle', typ:'Bescheid', titel:'Bescheid', datum:'11.01.2027', anrede:'über Ihren Anspruch auf Arbeitslosengeld wird wie folgt entschieden. Die Begründung finden Sie in der Anlage.',
   beleg:'Rechtsmittelbelehrung', satz:'Sie haben das Recht, gegen diesen Bescheid binnen drei Wochen nach Zustellung schriftlich Beschwerde zu erheben.', rest:' Die Beschwerde ist bei der regionalen Geschäftsstelle des AMS einzubringen, die den Bescheid erlassen hat.',
   frist:'01.02.2027', fristArt:'Beschwerde', fristNote:'ab Briefdatum gerechnet – damit nie zu spät',
   antw:'Beschwerde gegen Ihren Bescheid vom 11.01.2027', baustein:'„Antworten“ – Anschrift und Bezug stehen schon da, Sie schreiben nur noch die Begründung.',
   tr:{English:'You have the right to file a written complaint (Beschwerde) against this decision within three weeks of its delivery.', 'Türkçe':'Bu karara, tebliğinden itibaren üç hafta içinde yazılı olarak şikâyette (Beschwerde) bulunma hakkınız vardır.', 'Українська':'Ви маєте право подати письмову скаргу (Beschwerde) на це рішення протягом трьох тижнів після його вручення.'}},
  frist:{art:'Frist laut Schreiben: 3 Wochen (Rechtsmittelbelehrung)', start:'Zugestellt am', datum:'13.01.2027', region:null,
   ende:'Mittwoch, 03.02.2027', vor:'Mittwoch, 27.01.2027',
   schritte:['Zustellung am Mittwoch, 13.01.2027 (dieser Tag zählt nicht mit, § 32 Abs. 1 AVG)','+ 3 Wochen (laut Rechtsmittelbelehrung) → Mittwoch, 03.02.2027','Fristende: Mittwoch, 03.02.2027, 24:00 Uhr'],
   hinweis:'Rechenhilfe nach §§ 32, 33 AVG, § 108 BAO und §§ 125, 126 ZPO – die Fristenkontrolle bleibt bei Ihnen. Bitte Fristen immer zusätzlich im Fristenkalender eintragen und gegenprüfen.'}},
 CH:{name:'Schweiz', stelle:'das RAV', stelleKurz:'das RAV', leute:'Stellensuchende', kunden:'Stellensuchende',
  mappe:'Bewerbungsdossier', ort:'Bern',
  nachweisDlg:'Bewerbungen und Nachweis der persönlichen Arbeitsbemühungen (RAV)', nachweisTitel:'Nachweis der persönlichen Arbeitsbemühungen', nachweisMenu:'Bewerbungen und Nachweis für das RAV …',
  nachweisHint:'Tragen Sie jede Bewerbung ein. PDFMy speichert daraus den Nachweis Ihrer persönlichen Arbeitsbemühungen für das RAV als PDF. Abgabe jeden Monat bis zum 5. des Folgemonats – vollständig, datiert und unterschrieben, oder direkt über die eServices auf arbeit.swiss. Die Liste bleibt nur in diesem Browser.',
  abgabe:'Jeden Monat bis zum 5. des Folgemonats abgeben – datiert und unterschrieben, oder über die eServices auf arbeit.swiss.',
  sprache:'Den Nachweis erstellt PDFMy auf Deutsch, Französisch (ORP) oder Italienisch (URC) – je nach gewählter Dokumentsprache.',
  nummer:'Kunden- oder Personennummer (freiwillig)', nummerText:'Kunden- oder Personennummer: 756.1234.5678.97',
  quellen:['Job-Room (arbeit.swiss)','Zuweisung RAV','Zeitung','Internet-Stellenbörse','Firmen-Website','Initiativbewerbung','Empfehlung'],
  rows:[['01.12.2026','Muster AG, Bern','Sachbearbeiterin Kundendienst','Online-Portal','Vorstellungsgespräch'],['04.12.2026','Beispiel Markt, Thun','Verkäuferin','E-Mail','Absage'],['08.12.2026','Stadtwerke Musterstadt','Kauffrau EFZ','Post','offen']],
  neu:['Spitex Sonnenschein, Bern','Empfangsmitarbeiterin'],
  bescheid:{abs:'Arbeitslosenkasse Musterstadt', typ:'Verfügung', titel:'Verfügung', datum:'11.01.2027', anrede:'über Ihren Anspruch auf Arbeitslosenentschädigung wird wie folgt verfügt. Die Begründung finden Sie in der Beilage.',
   beleg:'Rechtsmittelbelehrung', satz:'Gegen diese Verfügung kann innert 30 Tagen seit Eröffnung schriftlich Einsprache erhoben werden.', rest:' Die Einsprache ist zu begründen und zu unterzeichnen.',
   frist:'10.02.2027', fristArt:'Einsprache', fristNote:'ab Briefdatum gerechnet – damit nie zu spät',
   antw:'Einsprache gegen Ihre Verfügung vom 11.01.2027', baustein:'„Antworten“ – Anschrift und Bezug stehen schon da, Sie schreiben nur noch die Begründung.',
   tr:{English:'You can file a written objection (Einsprache) against this ruling within 30 days of its notification.', 'Türkçe':'Bu karara, tebliğinden itibaren 30 gün içinde yazılı olarak itiraz (Einsprache) edebilirsiniz.', 'Українська':'Ви можете подати письмове заперечення (Einsprache) проти цього рішення протягом 30 днів після його оголошення.'}},
  frist:{art:'Frist laut Schreiben: 30 Tage (Rechtsmittelbelehrung)', start:'Zugestellt am', datum:'13.01.2027', region:['Kanton','Bern'],
   ende:'Freitag, 12.02.2027', vor:'Freitag, 05.02.2027',
   schritte:['Zustellung am Mittwoch, 13.01.2027 (dieser Tag zählt nicht mit)','+ 30 Tage (laut Rechtsmittelbelehrung) → Freitag, 12.02.2027','Fristende: Freitag, 12.02.2027, 24:00 Uhr'],
   hinweis:'Rechenhilfe nach Art. 142–145 ZPO und Art. 20–22a VwVG – die Fristenkontrolle bleibt bei Ihnen. Bitte Fristen immer zusätzlich im Fristenkalender eintragen und gegenprüfen.'}}
};

let land = null, step = 0, state = {};
const STEPS = [
 {tab:'Start', r:L => ({start:true})},
 {tab:'Überblick', r:L => ({kap:'Was ist PDFMy?', h:'Eine PDF-Werkstatt im Browser – kostenlos und ohne Upload',
  lead:`PDFMy läuft auf dem Handy und am PC direkt im Browser. ${L.leute} brauchen kein Konto, kein Abo und keine teure Software.`,
  facts:['kostenlos','ohne Anmeldung','nichts wird hochgeladen','funktioniert offline','48 Sprachen'],
  steps:['<b>pdfmy.de</b> im Browser öffnen – fertig. Wer will, installiert PDFMy als App.','Die Startseite zeigt Kacheln für die häufigsten Aufgaben, z. B. <b>Mit dem Handy scannen</b>.','Lebenslauf, Zeugnisse und Bescheide bleiben auf dem eigenen Gerät (DSGVO).'],
  say:`„Sie können Ihre Unterlagen mit PDFMy selbst fertig machen – kostenlos, und Ihre Daten bleiben bei Ihnen.“`,
  screen:`<div class="laptop"><div class="scr"><img class="shot" src="${IMG.scannen}" alt="Startseite von PDFMy mit den Kacheln Scannen und Text erkennen sowie Mit dem Handy scannen"></div></div>`})},
 {tab:'Handy-Scan', r:L => ({kap:'Unterlagen scannen', h:'Zeugnisse und Briefe mit dem Handy scannen',
  lead:'Kein Scanner nötig: Die Kamera erkennt das Blatt, löst selbst aus und entzerrt die Seite. Daraus wird eine saubere, durchsuchbare PDF.',
  steps:['Auf dem Handy <b>pdfmy.de</b> öffnen und oben <b>Mit der Kamera scannen</b> tippen.','Blatt hinlegen – PDFMy erkennt die Ränder und löst selbst aus. Mehrere Seiten am Stück.','<b>Fertig</b>: PDFMy richtet die Seiten gerade aus und erkennt den Text.'],
  say:'„Legen Sie das Zeugnis einfach auf den Tisch und halten Sie das Handy darüber – den Rest macht PDFMy.“',
  screen:`<div class="phone"><div class="scr" id="cam">${camHTML()}</div></div><p class="note" style="text-align:center">Tippen Sie auf den Auslöser.</p>`})},
 {tab:'Lebenslauf', r:L => ({kap:'Lebenslauf erstellen', h:'Ein sauberer Lebenslauf – ohne Word',
  lead:'Ein Formular ausfüllen, PDFMy macht daraus einen tabellarischen Lebenslauf als PDF. Die neueste Station kommt automatisch nach oben.',
  steps:['<b>Mehr → Lebenslauf erstellen …</b> öffnen. Name und Anschrift stehen schon da.','Foto wählen – freiwillig, genau wie Geburtsdatum und Staatsangehörigkeit.','Stationen eintragen: Von, Bis, Tätigkeit, Firma.',`<b>Als PDF speichern</b> – oder gleich <b>In die ${L.mappe} übernehmen</b>.`],
  say:'„Füllen Sie einfach aus, was zutrifft – leere Felder lässt PDFMy weg.“',
  note:'Die Eingaben bleiben im Browser und stehen beim nächsten Mal wieder da. Auch auf Englisch, Französisch und Italienisch.',
  seg:[['Angaben',IMG.lebenslauf,'Formular Lebenslauf erstellen mit persönlichen Daten und Berufserfahrung'],['Speichern',IMG.lebenslauf2,'Unterer Teil des Formulars mit Kenntnissen und den Knöpfen Als PDF speichern und In die Bewerbungsmappe übernehmen']]})},
 {tab:L => L.mappe, r:L => ({kap:`${L.mappe} zusammenstellen`, h:`Alle Unterlagen in einer kleinen PDF`,
  lead:`Anschreiben, Lebenslauf und Zeugnisse – als PDF, Word-Datei oder Foto. PDFMy ordnet sie, setzt Lesezeichen und speichert eine Datei, die ins Bewerbungsportal passt.`,
  steps:[`Auf der Startseite die Kachel <b>${L.mappe}</b> wählen und alle Unterlagen auswählen.`,'PDFMy ordnet: Anschreiben, Lebenslauf, Anlagen. Reihenfolge per Ziehen ändern.',`<b>In die Bewerbungsliste eintragen</b> – Firma und Stelle landen gleich im Nachweis.`,'<b>Fertig &amp; speichern</b> – klein, mit Namen wie <i>Bewerbung_Erika_Mustermann.pdf</i>.'],
  say:'„Vor dem Absenden prüft PDFMy die Datei: Größe, Dateiname, Text – und behebt Fehler auf Knopfdruck.“',
  note:'Vorabprüfung „Bewerbung“: höchstens 5 MB, ohne Kennwort, Text maschinenlesbar, keine alten Angaben aus früheren Bewerbungen in der Datei.',
  screen:`<div class="laptop"><div class="scr"><img class="shot" src="${IMG.bewerbung}" alt="PDFMy mit geordneter Bewerbungsmappe: Anschreiben, Lebenslauf und Anlage, Knöpfe In die Bewerbungsliste eintragen und Fertig und speichern"></div></div>`})},
 {tab:L => L.stelle === 'das AMS' ? 'Liste fürs AMS' : 'Nachweis', r:L => ({kap:L.nachweisTitel, h:`${L.nachweisTitel} – als PDF auf Knopfdruck`,
  lead:`PDFMy führt die Liste aller Bewerbungen und macht daraus für einen Zeitraum ${L.stelle === 'das AMS' ? 'die Liste' : 'den Nachweis'} für ${L.stelle} – mit Zeile für die Unterschrift.`,
  steps:[`<b>Mehr → ${L.nachweisMenu}</b> öffnen.`,'Arbeitgeber, Stelle, Datum und Art eintragen – dann <b>Eintragen</b>.','Später das Ergebnis ändern, z. B. „Vorstellungsgespräch“ oder „Absage“.',`Zeitraum wählen und <b>${L.stelle === 'das AMS' ? 'Liste' : 'Nachweis'} als PDF</b> klicken. ${L.abgabe}`],
  say:`„Tragen Sie jede Bewerbung gleich ein – dann ist ${L.stelle === 'das AMS' ? 'die Liste' : 'der Nachweis'} zum Termin mit einem Klick fertig.“`,
  note:L.sprache, screen:nachweisHTML(L)})},
 {tab:'Bescheid verstehen', r:L => ({kap:'Briefe und Bescheide verstehen', h:`Was steht ${land === 'CH' ? 'in der' : 'im'} ${L.bescheid.titel} – und bis wann muss ich reagieren?`,
  lead:`Foto oder Scan genügt: PDFMy erkennt den Text, liest Absender, Datum und Art des Schreibens – und findet die Frist in der ${L.bescheid.beleg}.`,
  steps:['Brief scannen oder öffnen. Rechts stehen die <b>Briefdaten</b> – bitte kurz prüfen.','<b>Vorlesen</b>: mit einer Stimme des eigenen Geräts, ohne Online-Dienst.',`<b>Übersetzen</b>: in Chrome am Computer, auf dem Gerät – nichts wird hochgeladen.`,`<b>Antworten</b>: ${L.bescheid.baustein}`],
  say:'„Lassen Sie sich den Brief vorlesen oder übersetzen – und tragen Sie die Frist sofort in Ihren Kalender ein.“',
  note:'Übersetzungen sind maschinell und nur zum Verstehen. Maßgeblich ist immer das deutsche Original.',
  screen:briefHTML(L)})},
 {tab:'Frist berechnen', r:L => ({kap:'Frist berechnen', h:`Bis wann ist ${L.bescheid.fristArt === 'Widerspruch' ? 'der Widerspruch' : L.bescheid.fristArt === 'Beschwerde' ? 'die Beschwerde' : 'die Einsprache'} fällig?`,
  lead:'PDFMy rechnet das Fristende aus – mit Wochenenden, Feiertagen und einem Rechenweg zum Nachprüfen. Auf Wunsch mit Vorfrist und Kalendereintrag.',
  steps:['<b>Mehr → Frist berechnen …</b> öffnen.',`Fristart wählen, ${L.frist.start === 'Zugestellt am' ? 'Zustelldatum' : 'Datum des Bescheids'} eintragen${L.frist.region ? ', ' + L.frist.region[0] + ' wählen' : ''}.`,'Das Fristende steht sofort da – mit Rechenweg.','<b>In Kalender (.ics)</b> legt einen Termin für Outlook, Google oder das Handy an.'],
  say:'„Die Frist steht schwarz auf weiß da – und das Handy erinnert Sie eine Woche vorher.“',
  note:'Eine Rechenhilfe – die Fristenkontrolle bleibt bei der Person selbst. Beispieldaten.', screen:fristHTML(L)})},
 {tab:'Weitergeben', r:L => ({kap:'Weitergeben', h:'So kommen Ihre ' + (land === 'CH' ? 'Stellensuchenden' : 'Kundinnen und Kunden') + ' zu PDFMy',
  lead:'PDFMy ist kostenlos, ohne Konto, ohne Werbung von Dritten und ohne Tracking. Es reicht der Hinweis auf eine Adresse.',
  steps:['<b>pdfmy.de</b> nennen oder den QR-Code vom Merkblatt zeigen.','Das <b>Merkblatt zum Ausdrucken</b> gibt es in 47 Sprachen: <a href="https://www.pdfmy.de/merkblatt/" target="_blank" rel="noopener">pdfmy.de/merkblatt</a>.','Fragen oder Wünsche? In PDFMy unten rechts <b>Fehler melden</b> – ohne dass Dokumente mitgeschickt werden.'],
  say:`„Probieren Sie es zu Hause aus: pdfmy.de – auf dem Handy oder am PC. Es kostet nichts.“`,
  note:'PDFMy wird von der Mentor GmbH in Paderborn entwickelt und kostenlos bereitgestellt.',
  screen:`<div class="laptop"><div class="scr"><div class="app" style="place-items:center"><div class="dlg" style="text-align:center">
   <h3>Alles auf einen Blick</h3><p class="h">für ${esc(L.leute)} in ${esc(L.name)}</p>
   <table class="t" style="text-align:left"><tr><th>Aufgabe</th><th>In PDFMy</th></tr>
   <tr><td>Unterlagen scannen</td><td>Kachel „Mit dem Handy scannen“</td></tr>
   <tr><td>Lebenslauf</td><td>Mehr → Lebenslauf erstellen …</td></tr>
   <tr><td>${esc(L.mappe)}</td><td>Kachel „Bewerbungsmappe“</td></tr>
   <tr><td>${esc(L.nachweisTitel)}</td><td>Mehr → ${esc(L.nachweisMenu)}</td></tr>
   <tr><td>Brief verstehen</td><td>Vorlesen, Übersetzen, Antworten</td></tr>
   <tr><td>Frist</td><td>Mehr → Frist berechnen …</td></tr></table>
   <p style="font-size:26px;font-weight:800;margin:16px 0 0">pdfmy.de</p></div></div></div></div>`})}
];
const tabName = s => typeof s.tab === 'function' ? s.tab(LAND[land || 'DE']) : s.tab;

function camHTML(){return `<div class="cam"><div class="blatt"><i style="width:40%"></i><i></i><i></i><i style="width:80%"></i><i></i><i style="width:60%"></i><i></i><i style="width:70%"></i></div><div class="rahmen"></div><div class="hint">Blatt erkannt – gleich löst PDFMy aus</div><button class="ausl" id="ausl" aria-label="Auslösen"></button></div>`}
function scannedHTML(){return `<div class="scanned"><b style="font-size:15px">3 Seiten gescannt</b><div class="thumbs">${'<div><i style="width:60%"></i><i></i><i></i><i style="width:80%"></i><i></i><i></i><i style="width:50%"></i></div>'.repeat(3)}</div>
 <div style="font-size:13px">✓ gerade ausgerichtet<br>✓ Text erkannt – durchsuchbare PDF<br>✓ Dateiname: <i>Zeugnis_Muster_GmbH.pdf</i></div>
 <button class="btn p" id="again" style="margin-top:auto">Noch einmal scannen</button></div>`}

function nachweisHTML(L){
 const rows = (state.rows ||= L.rows.map(r => r.slice()));
 return `<div class="laptop"><div class="scr"><div class="app"><div class="dlg" id="nw"><h3>${esc(L.nachweisDlg)}</h3><p class="h">${esc(L.nachweisHint)}</p>
 <div class="f2">
  <div class="fl"><label for="nd">Datum</label><input id="nd" value="10.12.2026"></div>
  <div class="fl"><label for="na">Art der Bewerbung</label><select id="na"><option>Online-Portal</option><option>E-Mail</option><option>Post</option><option>persönlich</option><option>telefonisch</option></select></div>
  <div class="fl"><label for="ng">Arbeitgeber</label><input id="ng" value="${esc(L.neu[0])}"></div>
  <div class="fl"><label for="ns">Stelle</label><input id="ns" value="${esc(L.neu[1])}"></div>
  <div class="fl"><label for="nq">Stellenangebot gefunden über</label><select id="nq">${L.quellen.map(q => `<option>${esc(q)}</option>`).join('')}</select></div>
  <div class="fl"><label for="ne">Ergebnis</label><select id="ne"><option>offen</option><option>Vorstellungsgespräch</option><option>Absage</option><option>Zusage</option></select></div>
 </div>
 <div class="row" style="justify-content:flex-start"><button class="btn p" id="nadd">Eintragen</button></div>
 <table class="t"><thead><tr><th>Datum</th><th>Arbeitgeber</th><th>Stelle</th><th>Ergebnis</th></tr></thead><tbody id="nrows">${rowsHTML(rows)}</tbody></table>
 <p class="h" style="margin-top:6px" id="ncount">${rows.length} Bewerbung(en) eingetragen.</p>
 <div class="f2"><div class="fl"><label>Zeitraum</label><div class="fake">01.12.2026 – 31.12.2026</div></div><div class="fl"><label>${esc(L.nummer)}</label><div class="fake">${esc(L.nummerText.split(': ')[1])}</div></div></div>
 <div class="row"><button class="btn">Als Excel-Liste</button><button class="btn p" id="npdf">${L.stelle === 'das AMS' ? 'Liste' : 'Nachweis'} als PDF</button></div>
 </div></div></div></div><p class="note">Probieren Sie es aus: Bewerbung eintragen, dann die PDF ansehen.</p>`}
function rowsHTML(rows, neu){return rows.map((r,i) => `<tr${neu && i === rows.length - 1 ? ' class="new"' : ''}><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[4])}</td></tr>`).join('')}
function paperHTML(L){
 return `<div class="paper" role="dialog" aria-label="Vorschau der PDF"><div style="display:flex;justify-content:space-between;gap:10px"><h4>${esc(L.nachweisTitel)}</h4><button class="btn" id="pclose">Schließen</button></div>
 <div>Erika Mustermann · Zeitraum 01.12.2026 – 31.12.2026<br>${esc(L.nummerText)}</div>
 <table class="t"><thead><tr><th>Datum</th><th>Arbeitgeber</th><th>Stelle</th><th>Art</th><th>Ergebnis</th></tr></thead><tbody>${state.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <div class="sig"><span>Ort, Datum</span><span>Unterschrift</span></div>
 <p style="margin-top:14px;color:#47485A">Vorschau in der Demo – PDFMy speichert daraus eine PDF-Datei, z. B. <i>${esc({DE:'Nachweis_Eigenbemuehungen',AT:'Eigenbewerbungen_AMS',CH:'Arbeitsbemuehungen_RAV'}[land])}_2026-12.pdf</i>.</p></div>`}

function briefHTML(L){const b = L.bescheid;
 return `<div class="laptop"><div class="scr"><div class="letter" id="brief">
 <div><div class="sheet"><div class="abs">${esc(b.abs)} · Musterstraße 1 · Musterstadt</div>
  Frau<br>Erika Mustermann<br>Lindenweg 3<br>Musterstadt<p style="text-align:right">${esc(b.datum)}</p>
  <b>${esc(b.titel)}</b><p>Sehr geehrte Frau Mustermann,<br>${esc(b.anrede)}</p>
  <p><b>${esc(b.beleg)}</b><br><mark>${esc(b.satz)}</mark>${esc(b.rest)}</p><p>Mit freundlichen Grüßen<br>${esc(b.abs.split(',')[0])}</p></div></div>
 <div class="side"><h5>BRIEFDATEN</h5><dl class="kv"><dt>Absender</dt><dd>${esc(b.abs.split(',')[0])}</dd><dt>Datum</dt><dd>${esc(b.datum)}</dd><dt>Art</dt><dd>${esc(b.typ)}</dd>
  <dt>Frist</dt><dd id="bfr">– <button class="btn" id="bscan" style="padding:2px 8px;min-height:28px">Text erkennen</button></dd></dl>
  <div class="row" style="justify-content:flex-start"><button class="btn" id="bvor">Vorlesen</button><button class="btn" id="btr">Übersetzen</button><button class="btn p" id="bant">Antworten</button></div>
  <div id="bout"></div></div></div></div></div><p class="note">Klicken Sie auf „Text erkennen“, dann auf Vorlesen, Übersetzen oder Antworten.</p>`}

function fristHTML(L){const f = L.frist;
 return `<div class="laptop"><div class="scr"><div class="app"><div class="dlg"><h3>Frist berechnen</h3>
 <div class="fl"><label>Fristart</label><div class="fake">${esc(f.art)}</div></div>
 <div class="f2" style="margin-top:8px"><div class="fl"><label>${esc(f.start)}</label><div class="fake">${esc(f.datum)}</div></div>
 ${f.region ? `<div class="fl"><label>${esc(f.region[0])}</label><div class="fake">${esc(f.region[1])}</div></div>` : '<div class="fl"><label>Vorfrist</label><div class="fake">1 Woche vorher</div></div>'}</div>
 ${f.region ? '<div class="f2" style="margin-top:8px"><div class="fl"><label>Vorfrist</label><div class="fake">1 Woche vorher</div></div></div>' : ''}
 <div id="fres">${state.fshow ? fresHTML(f) : '<div class="row" style="justify-content:flex-start"><button class="btn p" id="fgo">Fristende anzeigen</button></div>'}</div>
 <p class="h" style="margin-top:10px">${esc(f.hinweis)}</p>
 <div class="row"><button class="btn">Schließen</button><button class="btn" id="fics">In Kalender (.ics)</button></div><div id="fout"></div>
 </div></div></div></div>`}
const fresHTML = f => `<div class="res"><strong>Fristende: ${esc(f.ende)}</strong><div>Vorfrist: ${esc(f.vor)}</div><ol>${f.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`;

const app = document.getElementById('app'), tabs = document.getElementById('tabs');
function render(){
 const L = LAND[land || 'DE'], s = STEPS[step].r(L);
 document.querySelectorAll('.land button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === land)));
 tabs.innerHTML = STEPS.map((x,i) => `<button data-i="${i}"${i === step ? ' aria-current="step"' : ''}${i < step ? ' class="done"' : ''}${!land && i ? ' disabled' : ''}>${esc(tabName(x))}</button>`).join('');
 tabs.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 if (s.start) {
  app.innerHTML = `<p class="kap">Klickbare Demo · etwa 5 Minuten</p><h1>Wie Arbeitsuchende mit PDFMy ihre Unterlagen selbst schaffen</h1>
  <p class="lead">Für Beraterinnen und Berater in Jobcentern, Agenturen für Arbeit, beim AMS, im RAV und bei Bildungsträgern. Zeigen Sie in wenigen Minuten, wie Ihre Kundinnen und Kunden kostenlos und ohne Upload Lebenslauf, Bewerbung, Nachweis und Fristen erledigen.</p>
  <h2>In welchem Land beraten Sie?</h2>
  <div class="start">
   <button data-go="DE"><b>Deutschland</b><span>Jobcenter · Agentur für Arbeit · Nachweis der Eigenbemühungen · Widerspruch</span><em>Demo starten →</em></button>
   <button data-go="AT"><b>Österreich</b><span>AMS · Liste der Eigenbewerbungen · Beschwerde gegen den Bescheid</span><em>Demo starten →</em></button>
   <button data-go="CH"><b>Schweiz</b><span>RAV · Job-Room · Nachweis der persönlichen Arbeitsbemühungen · Einsprache</span><em>Demo starten →</em></button>
  </div>
  <ul class="facts"><li>kostenlos</li><li>ohne Anmeldung</li><li>nichts wird hochgeladen</li><li>Handy und PC</li><li>48 Sprachen</li></ul>
  <p class="foot">Bedienung: Weiter und Zurück unten oder Pfeiltasten. Alle Namen, Firmen und Bescheide in der Demo sind erfunden. Die echte App: <a href="https://www.pdfmy.de" target="_blank" rel="noopener">pdfmy.de</a></p>`;
 } else {
  let screen = s.screen || '';
  if (s.seg) { const k = state.seg || 0;
   screen = `<div class="seg" role="group" aria-label="Bildschirm wählen">${s.seg.map((x,i) => `<button data-seg="${i}" aria-pressed="${i === k}">${i + 1}. ${esc(x[0])}</button>`).join('')}</div><div class="crop"><img src="${s.seg[k][1]}" alt="${esc(s.seg[k][2])}"></div>`; }
  app.innerHTML = `<div class="grid"><section><p class="kap">${step} von ${STEPS.length - 1} · ${esc(s.kap)} · ${esc(L.name)}</p><h1>${esc(s.h)}</h1><p class="lead">${esc(s.lead)}</p>
   ${s.facts ? `<ul class="facts">${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
   <ol class="steps">${s.steps.map(x => `<li>${x}</li>`).join('')}</ol>
   <div class="say"><b>Im Gespräch sagen</b>${esc(s.say)}</div>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}</section>
   <section aria-label="Bildschirm">${screen}</section></div>`;
 }
 if (land === 'CH') swiss(app);   // Schweizer Rechtschreibung: kein ß
 document.getElementById('prev').disabled = step === 0;
 document.getElementById('next').disabled = !land || step === STEPS.length - 1;
 document.getElementById('pg').style.width = (step / (STEPS.length - 1) * 100) + '%';
 document.getElementById('pos').textContent = land ? `${step} / ${STEPS.length - 1}` : '';
 const h = land ? (step ? `${land.toLowerCase()}-${step}` : land.toLowerCase()) : '';
 if (location.hash.slice(1) !== h) history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
 try { if (land) localStorage.setItem('pdfmy-demo-land', land); } catch (e) {}
}
function swiss(root){const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.includes('ß')) n.nodeValue = n.nodeValue.replace(/ß/g, 'ss');
 root.querySelectorAll('input').forEach(i => { i.value = i.value.replace(/ß/g, 'ss'); });}
function go(i){ step = Math.max(0, Math.min(STEPS.length - 1, i)); state = {rows:state.rows}; render(); window.scrollTo({top:0}); }
function setLand(l){ if (l !== land) state = {}; land = l; }
function stopSpeak(){ try { speechSynthesis.cancel(); } catch (e) {} }

document.querySelector('.land').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setLand(b.dataset.l); if (!step) step = 1; render(); });
tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { stopSpeak(); go(+b.dataset.i); } });
document.getElementById('prev').onclick = () => { stopSpeak(); go(step - 1); };
document.getElementById('next').onclick = () => { stopSpeak(); go(step + 1); };
document.addEventListener('keydown', e => { if (e.target.closest('input,select,textarea')) return;
 if (e.key === 'ArrowRight' && land) { stopSpeak(); go(step + 1); } if (e.key === 'ArrowLeft') { stopSpeak(); go(step - 1); } });

app.addEventListener('click', e => {
 const t = e.target.closest('button'); if (!t) return; const L = LAND[land || 'DE'];
 if (t.dataset.go) { setLand(t.dataset.go); go(1); return; }
 if (t.dataset.seg) { state.seg = +t.dataset.seg; render(); return; }
 const out = (id, html) => { const o = document.getElementById(id); o.innerHTML = html; if (land === 'CH') swiss(o); };
 switch (t.id) {
  case 'ausl': document.getElementById('cam').innerHTML = scannedHTML(); break;
  case 'again': document.getElementById('cam').innerHTML = camHTML(); break;
  case 'nadd': { const v = id => document.getElementById(id).value.trim();
   if (!v('ng')) { document.getElementById('ng').focus(); return; }
   state.rows.push([v('nd') || '10.12.2026', v('ng'), v('ns'), v('na'), v('ne')]);
   document.getElementById('nrows').innerHTML = rowsHTML(state.rows, true);
   document.getElementById('ncount').textContent = state.rows.length + ' Bewerbung(en) eingetragen.';
   document.getElementById('ng').value = ''; document.getElementById('ns').value = ''; document.getElementById('ng').focus(); break; }
  case 'npdf': document.querySelector('#nw').closest('.scr').insertAdjacentHTML('beforeend', paperHTML(L)); if (land === 'CH') swiss(document.querySelector('.paper')); document.getElementById('pclose').focus(); break;
  case 'pclose': document.querySelector('.paper').remove(); break;
  case 'bscan': document.getElementById('brief').classList.add('found');
   out('bfr', `${esc(L.bescheid.frist)} <span class="tag">${esc(L.bescheid.fristArt)}</span><br><span style="font-weight:400;font-size:12px;color:#47485A">erkannt in der ${esc(L.bescheid.beleg)}, ${esc(L.bescheid.fristNote)}</span>`); break;
  case 'bvor': { let ok = false; try { stopSpeak(); const u = new SpeechSynthesisUtterance(L.bescheid.satz); u.lang = land === 'CH' ? 'de-CH' : land === 'AT' ? 'de-AT' : 'de-DE'; speechSynthesis.speak(u); ok = true; } catch (err) {}
   out('bout', `<div class="out">🔊 ${ok ? 'PDFMy liest vor' : 'In PDFMy wird hier vorgelesen'} – mit einer Stimme Ihres Geräts, ohne Online-Dienst. Am Handy hilft zusätzlich der <b>Lesemodus</b> mit großer Schrift.</div>`); break; }
  case 'btr': out('bout', `<div class="out"><label for="trl" style="font-size:12px">Lesefassung in</label> <select id="trl" class="btn" style="padding:2px 6px">${Object.keys(L.bescheid.tr).map(k => `<option>${k}</option>`).join('')}</select><p id="trt" style="margin:8px 0 0"></p><p style="margin:6px 0 0;font-size:12px;color:#47485A">Maschinell übersetzt, nur zum Verstehen – maßgeblich ist das deutsche Original.</p></div>`);
   showTr(L); document.getElementById('trl').onchange = () => showTr(L); break;
  case 'bant': out('bout', `<div class="out"><b>Antwortbrief</b><br>An: ${esc(L.bescheid.abs)}<br>Ihr Zeichen / Bezug: ${esc(L.bescheid.titel)} vom ${esc(L.bescheid.datum)}<br><b>${esc(L.bescheid.antw)}</b><br><span style="color:#47485A">Hier steht Ihre Begründung.</span><br><span style="font-size:12px;color:#47485A">Fertig als Brief im Normformat – ausdrucken, unterschreiben, abschicken.</span></div>`); break;
  case 'fgo': state.fshow = true; out('fres', fresHTML(L.frist)); break;
  case 'fics': out('fout', `<div class="out">📅 In PDFMy entsteht hier eine Kalenderdatei mit dem Fristende ${esc(L.frist.ende)} und der Vorfrist ${esc(L.frist.vor)} – für Outlook, Google Kalender oder das Handy.</div>`); break;
 }
});
function showTr(L){ const k = document.getElementById('trl').value, p = document.getElementById('trt'); p.textContent = L.bescheid.tr[k]; p.dir = 'auto'; }

function fromHash(){ const m = location.hash.slice(1).match(/^(de|at|ch)(?:-(\d))?$/);
 if (m) { setLand(m[1].toUpperCase()); step = Math.min(+(m[2] || 1), STEPS.length - 1); } else { step = 0; } render(); }
window.addEventListener('hashchange', () => { const h = land ? (step ? `${land.toLowerCase()}-${step}` : land.toLowerCase()) : ''; if (location.hash.slice(1) !== h) fromHash(); });
try { const l = localStorage.getItem('pdfmy-demo-land'); if (l && LAND[l] && !location.hash) land = l; } catch (e) {}
fromHash();
}
