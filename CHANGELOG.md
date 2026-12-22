# Änderungsprotokoll PDFMy

Versionen von **pdfmy Scan** folgen der Semantischen Versionierung. Die Web-Anwendung **PDFMy** trägt einen Build-Stand (Zeitstempel bzw. `app-vNN`). Jede Veröffentlichung ist zusätzlich in `docs/RELEASES.md` protokolliert.

## 2026-12-22

### pdfmy.ge wieder Partner, 7 Lücken geschlossen – app-v412 (GF 22.12.2026)

- **pdfmy.ge wieder eingerichtet (GF 22.12.2026):** Lizenz PDFMy-L-2026-002 und Hinweis im README, Meldeweg (pdfmy.ge darf Meldungen direkt senden, Korrekturseite mit „pdfmy.ge“), Updates über den Partnerweg und die Freigabe in **pdfmy Scan 1.27.0** (Windows) und **1.17.0** (Mac/Linux), Start mit 10 %. Namen und Firmenangaben des Betreibers bleiben wegen des Löschwunschs vom 19.12.2026 draußen.
- **PDF → Word mit gemischten Seitenformaten:** Jede Seite behält im Word-Dokument ihr Format und ihre Ausrichtung (eigener Abschnitt), etwa ein A4-Brief mit einer Anlage im Querformat oder in A3. Bisher galt das Format der ersten Seite für alles (K28).
- **Outlook-Add-in:** Öffnet jetzt alle Anhänge, die PDFMy kann, auch .doc, .xls, .xlsm, .ppt, .msg, .epub, .zip und HTML (U27). Eine Outlook-Fassung, die Anhänge nicht weitergibt, zeigt eine verständliche Meldung statt eines Skriptfehlers (U26). Die Knöpfe nennen für Screenreader den Dateinamen (U31).
- **Word, Excel, PowerPoint:** „In PDFMy öffnen“ zeigt Fehler in einem kleinen Fenster statt nur in der Konsole (U30). Antwortet PDFMy nach 30 Sekunden nicht, erscheint ein Hinweis statt endlosen Wartens (U28).
- **Offline:** Die Einbettungsseite (Teams, Portale) liegt jetzt im Offline-Vorrat (U29).

## 2026-12-21

### Erkannten Text prüfen – app-v411 (GF 21.12.2026)

- **Neu: „Erkannten Text prüfen“** (Mehr → Erfassen & lesen): PDFMy zeigt die Wörter, bei denen sich die Texterkennung unsicher war, eins nach dem anderen mit dem Ausschnitt aus der Seite (Wort gelb umrandet). Richtig schreiben und Enter drücken, „Überspringen“ lässt das Wort, „Zurück“ geht ein Wort zurück, ein leeres Feld löscht Flecken und Striche. Der verbesserte Text gilt sofort für Suche, Kopieren, Briefdaten, Exporte und die Textebene der gespeicherten PDF; geprüfte Wörter kommen nicht wieder. Bisher gab es das nur in Acrobat Pro („Verdächtige Wörter korrigieren“) – bei PDFMy kostenlos und ohne Upload (K24).
- Die Texterkennung merkt sich dafür je Wort, wie sicher sie war.

### 5 weitere Lücken geschlossen – app-v410 (GF 21.12.2026)

- **Vereine – Sammelbestätigung:** Die Anlage mit den einzelnen Zuwendungen läuft bei vielen Einträgen auf Folgeseiten weiter (Kopfzeile wiederholt, Summe am Ende). Bisher endete sie nach einer Seite, ab etwa 40 Zuwendungen fehlten Einträge (B34).
- **Vereine – Listen:** Mitglieder-, Spender- und Beitragslisten dürfen auch aus LibreOffice (.ods) oder älterem Excel (.xls) kommen – für SEPA-Lastschrift, Zuwendungsbestätigungen, Beiträge, Mitgliederversammlung, Kassenbericht und Serienformulare (B41).
- **Schwärzen:** Steht ein geschwärzter Begriff in einem Link (z. B. einer E-Mail-Adresse), einer Seitenbezeichnung, einem Sprungziel oder einem Lesezeichen, wird der Link beim Speichern entfernt bzw. die Bezeichnung durch die Seitenzahl ersetzt (S44).
- **Seitenleiste:** Wenn die Texterkennung eine Seite fertig hat, bleiben Tastatur-Fokus und Scrollposition in der Seitenleiste erhalten; bisher sprangen beide an den Anfang (U43).
- **Visitenkarte als Kontakt:** Trägt die Karte einen QR-Code mit Kontaktdaten (vCard oder MeCard), übernimmt PDFMy Name, Firma, Telefon, E-Mail und Anschrift genau aus dem Code statt aus der Texterkennung (K42).

### 20 Lücken geschlossen – app-v409 (GF 21.12.2026)
- **E-Mails öffnen (.eml, .msg):** Anhänge als Präsentation, RTF, Text, Webseite, XPS, weitergeleitete E-Mail und ZIP werden jetzt übernommen statt verworfen (K46). Umlaute in Betreff und Absender ohne Kodierung werden richtig gelesen (K43). Die E-Mail als Seite zeigt auch Empfänger, Kopie und bei Outlook-.msg das Datum (K44) und bricht nicht mehr nach 600 Zeilen ab (K45). Behoben: Bei Base64-kodierten Anhängen und Betreffzeilen fehlten am Ende 1–2 Bytes – Umlaute in Textanhängen wurden verstümmelt, Betreffzeilen verloren ihre letzten Zeichen.
- **Signaturprüfung:** Ein selbst ausgestelltes Zertifikat zeigt gelb „Identität nicht bestätigt“ statt grün (S32). Ohne Zeitstempel ist die Uhrzeit als nur vom Rechner des Unterzeichners angegeben gekennzeichnet (S34).
- **Mit Passwort geöffnete PDF:** Der Speichern-Dialog weist darauf hin, wenn sie ohne Passwort ungeschützt gespeichert würde (S37).
- **E-Rechnung:** BR-CO-26 nach EN 16931 – Verkäuferkennung, Registernummer oder USt-IdNr.; die Steuernummer allein genügt nicht (B35). Beim Erstellen bietet PDFMy je nach Land die passenden Steuersätze an: Österreich 20/13/10 %, Schweiz 8,1/3,8/2,6 % (B36). Die nächste Rechnungsnummer folgt dem eigenen Format (z. B. „R/2026/17“ → „R/2026/18“, neues Jahr beginnt wieder bei 1), und eine schon vergebene Nummer wird vor dem Erstellen gemeldet (B38).
- **Vereine – SEPA-Lastschrift:** Steht in der Spalte „Lastschriftart“ „einmalig“ (oder „OOFF“), entsteht eine einmalige Lastschrift, etwa für Aufnahmegebühr oder Veranstaltung (B50). Einzelpreise mit bis zu 4 Nachkommastellen auch in der sichtbaren Rechnung (B37). XML mit eigenem Zeichensatz (ISO-8859-1) und hexadezimalen Zeichenverweisen wird richtig gelesen (B40).
- **Öffnen:** Lässt sich eine einzelne Datei nicht lesen, erscheinen Ursache und Ausweg als Hinweis statt nur in der Statuszeile (U34). Die installierte App bietet sich für weitere Dateitypen an (PowerPoint 97–2003, EPUB, Text, Webarchiv, Photoshop, WebP; U37).
- **Barrierefreiheit:** Hinweise bleiben stehen, solange Maus oder Tastaturfokus darauf liegen (WCAG 2.2.1, U45). Das Auswahlmenü „Unterschrift“ meldet seinen Zustand (aria-expanded) und schließt beim Wegtabben (U46). In der Hilfe-Suche landet der Fokus auf dem Treffer (U47); das Kürzel „/“ reagiert nicht mit Strg/Alt, nicht in Eingabefeldern und lässt sich mit den Ein-Tasten-Kürzeln abschalten (WCAG 2.1.4, U48).
- Übersetzungen und Hilfe in 47 Sprachen.

## 2026-12-20

### Formulare direkt auf der Seite ausfüllen – app-v408 (GF 20.12.2026)
- **Felder auf der Seite:** Text-, Ankreuz-, Auswahl- und Optionsfelder erscheinen als hellblaue Eingabefelder genau dort, wo sie im Formular stehen – wie in Acrobat, aber ohne Konto und ohne Upload. Bisher ging das nur über die Feldliste rechts, am Handy weit unter der Seite.
- **Weiter mit Tab oder Enter:** Reihenfolge von oben nach unten; ungültige Angaben werden rot markiert, Rechenfelder rechnen sofort mit.
- **Gleicher Stand überall:** Eingaben auf der Seite und im Bereich „Formular“ rechts gleichen sich sofort ab; beim Schreiben wird die Seite nicht neu aufgebaut, die Schreibmarke bleibt.
- **Vorschläge aus „Meine Angaben“:** Im leeren Feld steht der passende Wert (Name, Anschrift, Ort …) als Vorschlag – nur aus diesem Browser, nichts wird übertragen. Die Felder tragen dazu die Autofill-Angaben des Browsers.
- **Papierformulare:** Nach „Felder erkennen“ lässt sich das neue Formular ebenfalls direkt auf der Seite ausfüllen.
- Gedrehte Seiten und versteckte Felder bleiben wie bisher im Bereich rechts.

## 2026-12-19

### Unterschriften noch einfacher – app-v407 (GF 19.12.2026)
- **Handy ohne pdfmy Scan:** Die Anfrage geht über das Teilen-Menü direkt in die Mail-App (PDF, Frist-Termin, fertiger Text mit Adresse). Bisher kam dort nur eine .eml-Datei an, die viele Handys nicht öffnen.
- **Echte Unterschriftsfelder:** Vor dem Senden (E-Mail, Messenger, vor Ort) prüft PDFMy, dass jede Person ein Unterschriftsfeld hat. Kürzel, Datum oder Text allein genügen nicht mehr; fehlt eines, springt die Leiste direkt zur Person.
- **Unterschreiben in einer Anfrage:** Die Art (Unterschrift bzw. Kürzel) ist fest, der Name ist vorbelegt – vorher konnte man versehentlich „Stempel“ wählen und das Feld blieb leer.
- **Zeichenfeld am Handy:** behält sein Seitenverhältnis (keine gestauchte Unterschrift mehr) und nutzt quer gehalten fast den ganzen Bildschirm.
- **Vor Ort ohne E-Mail:** Neuer Haken „Vor Ort auf diesem Gerät“ im Dialog – E-Mail-Adressen sind dann freiwillig, die Leiste zeigt nur noch „Vor Ort unterschreiben lassen …“, am Ende wird gespeichert statt gemailt.
- **Einstieg von den Werkzeugseiten** (`#werkzeug=sigreq`): Nach dem Öffnen der PDF öffnet sich „Zur Unterschrift senden“ von selbst.
- Übersetzungen (47 Sprachen) und Hilfe ergänzt; Tests: `tests/signatur-v407.test.js`.

### Zusammenarbeit mit der georgischen Partnerfassung beendet (GF 19.12.2026)
- Lizenzeintrag aus LIZENZEN.md und der Hinweis auf die georgische Fassung aus dem README entfernt.
- Meldeweg: melden.php nimmt keine Meldungen mehr von der Partnerfassung an; die Partner-Korrekturseite bietet sie nicht mehr an.
- **pdfmy Scan 1.26.0 (Windows) und 1.16.0 (Mac/Linux):** die Partnerfassung ist nicht mehr als Webseite zugelassen – nur noch pdfmy.de. Ausrollen schrittweise (10 %).
- Die Georgisch-Oberfläche von pdfmy.de bleibt.
- Löschwunsch des früheren Partners umgesetzt: Namen und Firmenangaben aus Website, Datenschutzerklärung, Code-Kommentaren, Tests und Doku entfernt; „Problem melden“ gilt nur noch auf pdfmy.de als direkter Meldeweg. Neu: `node tools/meldungen.js loeschen <id>`.

## 2026-12-18

### PDFMy app-v405: Vertragssignatur geführt – Schrittanzeige, Kürzel auf jeder Seite, Ort automatisch
- **Geführter Durchlauf:** Wer eine Unterschriftsanfrage öffnet (auch vor Ort), landet direkt im ersten eigenen Feld – offene Angaben zuerst. Die Leiste zeigt „Schritt 1 von 3: Angaben ausfüllen“ → „Unterschreiben“ → „Zurücksenden“ bzw. „Gerät zurückgeben“. Der jeweils nächste Knopf ist hervorgehoben und hat den Fokus.
- **Kürzel (Paraphe) auf jeder Seite:** Neuer Haken beim Anlegen der Anfrage. Jede Person bekommt unten rechts ein Kürzelfeld auf allen Seiten ohne ihre Unterschrift; die Wahl wird gemerkt.
- **Ort automatisch:** Bei „Ort, Datum“ setzt PDFMy den gespeicherten Ort (dieselbe Einstellung wie beim Werkzeug „Unterschreiben“) zusammen mit dem Datum ein; beim ersten Mal wird einmal gefragt. Ein eigenes Feld „Ort“ daneben wird mit ausgefüllt.
- ISO 25010: Benutzbarkeit (Erlernbarkeit, Bedienbarkeit, Schutz vor Fehlbedienung), Funktionale Eignung.

### PDFMy app-v404: Datum automatisch beim Unterschreiben, Kontakt als CSV, klarere Meldung beim Öffnen
- **Datum automatisch (Meldung 2026-0028):** Steht über oder neben der Unterschrift „Ort, Datum ____“ oder ein vorgedruckter Ort wie „Paderborn, ____“, trägt PDFMy beim Unterschreiben einer Signaturanfrage das heutige Datum dort ein – auch wenn die Anfrage kein eigenes Datumsfeld hat. Die Spalte der Gegenpartei bleibt unberührt. Die Feldvorschläge ordnen solche Datumslinien jetzt dem Unterzeichner in derselben Spalte zu.
- **Kontakt als CSV (Meldung 2026-0025):** Im Visitenkarten-Dialog speichert „Als CSV“ den Kontakt im Outlook-Spaltenformat (UTF-8, für Outlook, Google Kontakte und Excel) – zusätzlich zur .vcf-Datei. Formelschutz gegen eingeschleuste Excel-Formeln, Telefonnummern bleiben unverändert.
- **Öffnen aus Outlook (Meldung 2026-0027):** Ist die Datei leer oder keine PDF, sagt PDFMy das jetzt deutlich und erklärt, den Anhang zuerst zu speichern – statt „beschädigt“.
- ISO 25010: Funktionale Eignung (Datum, Kontaktformate), Benutzbarkeit (verständliche Fehlermeldung), Sicherheit (CSV-Formelschutz, keine Netzwerkzugriffe).

### PDFMy app-v403: Unterschriebenes Dokument mit Prüfprotokoll zurücksenden
- **Zurücksenden:** Bei gültig signierten Dokumenten steht in der Signaturleiste der neue Knopf „Zurücksenden“. PDFMy schickt die unterschriebene Fassung (unverändert, Signatur bleibt gültig) zusammen mit einem „Prüfprotokoll zur Rücksendung“: Prüfergebnis aller Signaturen, Zeitpunkt der Unterschrift, wann das Dokument auf diesem Gerät erstmals in PDFMy geöffnet wurde, Zeitpunkt der Rücksendung und SHA-256-Prüfsumme. Auf Handy und Tablet über „Teilen“ (Mail, Messenger), sonst landen beide Dateien im Download-Ordner und ein Mailentwurf mit Betreff und Text öffnet sich.
- **Wann geöffnet – ohne Tracking:** Der Absender erfährt den Zeitpunkt des ersten Öffnens aus dem Protokoll, das der Empfänger selbst zurückschickt. Kein Zählpixel, kein Server, keine Übertragung im Hintergrund (Leitplanke 3). Gespeichert wird nur Prüfsumme und Zeitpunkt im Browser, höchstens 300 Dokumente.
- **Speichern in die Originaldatei:** Verbietet der Browser das Überschreiben (Datei aus Download- oder Systemordner, schreibgeschützt), erscheint statt der englischen Fehlermeldung ein verständlicher Hinweis, und PDFMy fragt gleich nach einem Speicherort – mit der schon signierten Fassung, ohne erneut zu signieren.
- Übersetzungen in 47 Sprachen, Hilfe ergänzt, Tests in `tests/zuruecksenden-v403.test.js`.

### PDFMy app-v402: 39 weitere Lücken geschlossen (zweite Runde, docs/Luecken-2026-12.md)
- **Seiten:** Drehen lässt sich mit Strg+Z zurücknehmen und mit Strg+Y wiederherstellen (E1). Die Mini-Knöpfe ✂, ×, ⟲ und ⟳ haben zugängliche Namen für Screenreader (U44).
- **Briefe verstehen:** Beträge in Franken („1'234.50 CHF“, B6), Euro-Beträge ohne Tausenderpunkt vor „€“ (B26), Monate in Kurzform („Dez.“, „Sept“, „Jänner“, B27), Zahlungsfristen ohne Jahreszahl („bis zum 30.11.“, auch über den Jahreswechsel, B28) und die Klagefrist im Widerspruchsbescheid mit passender Fristart Sozial-, Finanz- oder Verwaltungsgericht (B29).
- **Verein und Bank:** Beitragsabgleich verwechselt „B2026-1“ nicht mehr mit „B2026-12“ (B30); Kontoauszüge als Tabulator-CSV (B31) und englische Exporte von N26, Revolut, Wise (B32). Ortszeile der Vereinsbriefe ohne vierstellige PLZ aus Österreich und der Schweiz (B49).
- **Bewerbungen:** Liste als CSV mit Formelschutz gegen eingeschleuste Excel-Formeln (B45); Einlesen auch mit Komma oder Tabulator und in Windows-1252 aus Excel (B44).
- **Kalender:** .ics-Zeilen werden nach Bytes gefaltet (RFC 5545) – Umlaute brechen Termine in Outlook nicht mehr (B48).
- **Excel und Office:** Uhrzeiten, Datum mit Uhrzeit, Datumssystem 1904 (Mac) und kein Tag Versatz in Zeitzonen westlich von UTC (B47/K48); Zahlen beim Export nach Excel als echte Zahlen mit Format, auch Prozent, Minus am Ende, Schweizer Apostroph (K35/K36); Silbentrennung beim Umfließen auch mit weichem Trennstrich und in anderen Sprachen (K32).
- **Visitenkarten:** alle E-Mail-Adressen, Land der Anschrift, Namen in Großbuchstaben und Doppelnamen, „+49 (0)“ international richtig (K37–K40).
- **Signieren und Prüfen:** keine Signatur mit einem noch nicht gültigen Zertifikat (S26); ungültiger Zeitstempel lässt die Prüfanzeige nicht grün (S33); zertifizierte Dokumente ohne Änderungsrecht werden nicht mitunterzeichnet (S35).
- **Schwärzen:** Titel, Thema und Stichwörter werden beim Schwärzen geleert, nur der Vermerk bleibt (S38/S39); schlägt die Nachprüfung fehl, wird nicht gespeichert (S41); Füllwörter lösen keine Fehlalarme mehr aus (S42); der Dateiname verrät keinen geschwärzten Begriff (S43). PDF/A-Prüfung und -Ausgabe setzen das Druck-Merkmal aller Anmerkungen (S45).
- **Meldungen und Offline:** Der Service Worker speichert keine Server-Antworten mit „no-store“ und keine PHP-Seiten (S46/S47); melden.php begrenzt Bestätigungsmails je Adresse, nimmt nur JSON und lehnt fremde Herkunft ab, räumt täglich auf (S48–S50). „Problem melden“ verspricht keine E-Mail mehr (U50); „Neu in PDFMy“ zeigt die aktuellen Neuerungen (U49).
- Übersetzungen der neuen Texte und drei neuer Hilfe-Absätze in allen 47 Fremdsprachen. Geprüft: tests/luecken-v402.test.js und tests/luecken-v402-pro.test.js.

## 2026-12-17

### PDFMy app-v401: Alte PowerPoint-Dateien (.ppt, .pps, .pot) direkt im Browser
- **Öffnen ohne LibreOffice:** Präsentationen aus PowerPoint 97–2003 werden jetzt wie .pptx und .odp direkt in PDF umgewandelt – eine Folie je Seite in Originalgröße, der Text bleibt echter Text (durchsuchbar, kopierbar). Bisher kam nur der Hinweis, LibreOffice zu installieren oder die Datei als .pptx zu speichern. Ist LibreOffice mit pdfmy Scan vorhanden, wird es wie bisher bevorzugt.
- **Was übernommen wird:** Lage aller Formen (auch in Gruppen), Text aus der Form oder aus der Gliederung, Ausrichtung, Einzug, Aufzählung mit Ebenen, Zeilen- und Absatzabstand, Schriftgröße, fett/kursiv, Farben (auch aus dem Farbschema), Schrift, Füllung und Rahmen, Drehung, Bilder (JPEG, PNG, BMP) mit Zuschnitt, Hintergrund, Formen des Masters; ausgeblendete Folien werden weggelassen. Auch nach „Schnellspeichern“ gilt der neueste Stand der Datei.
- **Grenzen:** Eingebettete Diagramme und Objekte ohne Bildvorschau sowie EMF/WMF-Grafiken erscheinen als Platzhalter; Kennwortgeschützte und beschädigte Dateien melden das verständlich.
- **Auch** in der Ordnerüberwachung, beim Hineinziehen und in der Dateiauswahl; Inhalt statt Endung (eine umbenannte .pptx mit Endung .ppt öffnet richtig). Hilfe in allen 48 Sprachen ergänzt.
- Geprüft: tests/ppt.test.js mit einer von LibreOffice gespeicherten PowerPoint-97-Datei (Titel, Aufzählung mit zwei Ebenen, Fett/Farbe, Füllung, Bild, Umlaute/€/Chinesisch), Darstellung neben dem PDF von LibreOffice verglichen. Nicht geprüft: Dateien, die PowerPoint selbst gespeichert hat (Text in der Gliederung) – hier ist kein Muster vorhanden.

## 2026-12-16

### PDFMy app-v400: Einreicher erfährt jeden Bearbeitungsschritt (korrektur-entwicklung.html)
- **Stand-Link:** Nach dem Senden erhält der Einreicher einen persönlichen Link, der den Stand auf jedem Gerät zeigt (auch für seinen KI-Assistenten). Er steht in der Eingangs-Mail und lässt sich auf der Seite einfügen; der Schlüssel wird danach aus der Adresszeile entfernt.
- **Verständliche Stufen:** eingegangen → in Bearbeitung → in Prüfung → erledigt (mit Version), oder geprüft – kein Fehler / beantwortet; dazu Zeit der letzten Änderung und unsere Antwort.
- **Mail bei jedem Schritt** für Partner-Korrekturen mit E-Mail-Adresse. Die normale Fehlermeldung aus der App bleibt unverändert (Mail nur beim Abschluss).

### PDFMy app-v399: Meldeweg heißt jetzt korrektur-entwicklung.html
- Die Seite für Partner und Entwickler liegt unter `pdfmy.de/korrektur-entwicklung.html`; die Adresse `korrektur.html` aus app-v398 gibt es nicht mehr. Weiterhin nur per Link, nicht in Suchmaschinen, rein textbasiert.
- **Senden nur durch einen Menschen:** Pflicht-Häkchen „selbst geprüft“; eine KI darf nur die Vorlage ausfüllen. Ohne Bestätigung nimmt der Server nichts an; die Anleitung für automatischen Versand ist entfernt.
- **Spam-Schutz ohne fremde Dienste und ohne CAPTCHA:** einmaliges, signiertes Formular-Zeichen (frühestens nach 5 s, höchstens 24 h gültig), verstecktes Lockfeld, höchstens 20 Links, keine doppelte Meldung binnen 24 h.
- **Getrennt von „Problem melden“:** Partner-Korrekturen haben eine eigene Grenze von 10 je Stunde und eine eigene Eingangs-Mail; die normale Fehlermeldung aus der App bleibt unverändert und wird davon nicht gebremst.

### PDFMy app-v398: Meldeweg für Partner und Entwickler (korrektur.html, ab app-v399 korrektur-entwicklung.html)
- **Neue Seite** `pdfmy.de/korrektur.html` für Partnerfassungen, Übersetzer und Entwickler: Fehler, Verbesserungen, Textkorrekturen und Code-Beiträge gehen direkt ins Meldesystem von pdfmy.de.
- **Genaue Angaben je Art:** Schritte zum Nachstellen, Ist und Soll, Nutzen und Vorschlag, bisheriger und richtiger Text; für Entwickler Git-Basis, Dateien und Zeilen, Konsole/Stacktrace, Patch, Testfall und Auswirkungen; Gerät, Version und Sprache. Gesendete Meldungen und ihr Stand stehen unter dem Formular.
- **Für KI-Assistenten:** Vorlage kopieren, vom Assistenten ausfüllen lassen, einfügen und übernehmen; dazu die Schnittstelle `POST /melden.php` mit JSON-Beispiel (`typ`: bug, idea, text, code).
- **Rein textbasiert:** kein Datei-Upload (Sicherheit); Patches als Text, bis 60 000 Zeichen.
- **Nur per Link:** nirgends verlinkt, `noindex`, `X-Robots-Tag`, Sperre in `robots.txt`, nicht in Sitemap und `llms.txt`.
- **Empfang:** `melden.php` nimmt die Art `korrektur` mit Typ, Partner und Bereich an; mitgeschickte Dateien werden verworfen.
- **Test:** `tests/korrektur.test.js` (Annahme, keine Dateien, Grenzen, Sperre für Suchmaschinen, keine Links, Vorlage und Beispiel).

## 2026-12-15

### PDFMy app-v397: Seite für Beratungsstellen und Behörden, Vorführung auf pdfmy.de
- **Anlass:** Nach dem Gespräch mit dem waff (Wien) mussten Vorführung, Merkblatt und IT-Unterlagen einzeln zusammengesucht werden; die Vorführung lag nur als Datei vor.
- **Neue Seite** `beratung.html` „Für Beratungsstellen und Behörden“: was PDFMy für Kundinnen und Kunden leistet, Merkblatt in 47 Sprachen, Hilfe, Presse und alle Unterlagen für die IT (Sicherheit, erster Besuch und Webfilter, Verteilung, eigener Server, Datenschutz, Barrierefreiheit) sowie Kontakt für eine Vorstellung.
- **Vorführung** unter `pdfmy.de/demo/` (DE, AT, CH; direkt mit `#de`, `#at`, `#ch`): ohne Google Fonts und ohne Inline-Skript, damit sie unter der Sicherheitsrichtlinie (CSP) der Website läuft; Bilder aus der Hilfe statt eingebetteter Daten.
- **Verweise:** Sicherheitsseite, Hilfe, Sitemap und `llms.txt` verweisen auf die neue Seite.

## 2026-12-14

### PDFMy app-v396: Erster Besuch ohne Binärdaten (Leitplanke 8), Georgisch wieder auf pdfmy.de ohne Weiterleitung
- **Anlass:** Das Informatikamt des Kantons Thurgau sperrte pdfmy.de, weil der Aufruf „einen automatischen Download“ auslöse. Ein PDF lud die Seite nie; der Service Worker speicherte beim ersten Besuch aber die deutschen Texterkennungsdaten (`deu.traineddata.gz`, 1,3 MB, als `application/octet-stream`) vorab – für Webfilter ein ungefragter Binär-Download.
- **Erster Besuch:** lädt nur noch HTML, CSS, JavaScript, Schriften, Bilder und WebAssembly. Die Sprachdaten der Texterkennung kommen beim ersten Erkennen und werden ab dann im Offline-Vorrat gehalten; im Dialog „Offline-Vorrat“ ist jetzt auch Deutsch wählbar.
- **Dateitypen:** `.gz` wird als `application/gzip` ausgeliefert (vorher `application/octet-stream`).
- **Sicherheitsseite:** neuer Abschnitt „Erster Besuch, Webfilter und Freigabe“ (`sicherheit.html#erster-besuch`) für IT-Abteilungen: was beim Aufruf, was erst bei Nutzung und was nur auf Klick geladen wird, Dateitypen, Empfehlung für die Freigabe, Meldeweg und Selbstbetrieb. Hilfe ergänzt.
- **Test:** `tests/behoerdennetze.test.js` verhindert Binärdaten, Archive und Dokumente im Startumfang.
- **pdfmy.de und Partnerfassung unabhängig (GF 14.12.2026):** Georgisch ist auf pdfmy.de wieder als Oberfläche wählbar (48 Sprachen) und bleibt auf pdfmy.de – keine Weiterleitung mehr zur Partnerfassung, auch nicht von `/ka/` oder `?lang=ka`. Die georgische Website-Fassung `/ka/` ist wieder da.
- **Robuster Start für Partnerfassungen:** Fehlt in einer eigenen Startseite die Zeile „Verbundener Scan-Ordner“ (`#scanInboxOff`), startet PDFMy trotzdem vollständig; vorher brach die Initialisierung ab und die Funktionssuche öffnete sich nicht (Meldung 14.12.2026).
- **Funktionssuche am Handy:** Per Finger geöffnet zeigt sie zuerst die Liste ohne Bildschirmtastatur – man kann sofort blättern; die Tastatur kommt beim Tippen ins Suchfeld. Mit Maus und Strg/Cmd+K steht der Cursor wie bisher im Feld (nach einer Partnerfassung).
- **Einstellungen für Partnerfassungen:** Hilfeseite, Scanner-Anleitung und die Art, wie diese Seiten öffnen, lassen sich in `js/config.js` festlegen (`APP.seiten.hilfe`, `APP.seiten.scanner`, `APP.seiten.scannerBasis`, `APP.seiteOeffnen`) – Partner müssen dafür den Kern nicht mehr ändern. Test: `tests/partner-schalter.test.js`.

### PDFMy app-v395: ✕ und Tipp daneben für alle Fenster, „Menü ☰“ im Fußbereich, weitere Lücken nach einer Partnerfassung geschlossen
- **Jedes Fenster hat ein ✕** oben rechts, das beim Scrollen sichtbar bleibt. Ein Tipp neben das Fenster schließt es ebenfalls – erst beim Loslassen und ohne dass darunter etwas ausgelöst wird. Wurde im Fenster schon etwas eingetippt, bleibt es offen und das ✕ blinkt kurz, damit keine Eingabe verloren geht. Suche und Kamera behalten ihr eigenes Schließen.
- **Fußbereich am Handy:** eine Zeile mit „Menü ☰“; ein Tipp klappt alle Links auf (Hilfe, Werkzeuge, Presse, Impressum, Datenschutz, Nutzungsbedingungen, Barrierefreiheit, Quellcode). Vorher fehlten diese am Handy, bei einer Statusmeldung sogar die Pflichtangaben. Am PC unverändert. Lösung nach einer Partnerfassung.
- **Scan-Ordner trennen:** Das Scan-Fenster zeigt den verbundenen Ordner und bietet „Ordner trennen“; danach verbindet er sich auch beim nächsten Start nicht wieder.
- **Kamera:** fordert nicht mehr die volle Sensorgröße an (50–200-Megapixel-Kameras konnten den Tab abstürzen lassen); die Obergrenze richtet sich nach dem Arbeitsspeicher. Doppeltipp auf „Ecken übernehmen“ und Schließen während einer Aufnahme werden abgefangen, Fehler erscheinen als Hinweis.
- **Eingabefelder am Handy mit 16 px** – kein Zoomsprung mehr auf dem iPhone beim Antippen.
- **Volltextsuche im Archiv:** Seiten werden aufgeräumt, das PDF immer freigegeben; eine beschädigte Datei wird beim nächsten Mal erneut gelesen statt mit halbem Text als fertig zu gelten.
- **Lebenslauf-Dateiname:** Namen in Kyrillisch, Griechisch, Arabisch, Georgisch … bleiben erhalten (vorher nur „CV_Bewerbung.pdf“).
- **Einrichtung:** die sichtbaren Schritte sind fortlaufend nummeriert (am Handy vorher 1, 3, 4).
- **Screenreader:** Seitenbeschreibungen („Seite 3 von 5“, „Leer“) sind übersetzt.
- Hilfe in allen Sprachen ergänzt (✕, Tipp daneben, „Menü ☰“, „Ordner trennen“). Tests: tests/v395-fenster-luecken.test.js.

### PDFMy app-v394: Meldungen auf pdfmy.de nur noch direkt ins Meldesystem
- „Problem melden“ bietet auf pdfmy.de nur noch „Direkt senden“: keine Knöpfe „E-Mail-Programm“ und „E-Mail mit Anhang (Outlook)“, keine Mailadresse im Fenster (GF 14.12.2026). Scheitert das Senden, bleibt der Text stehen und PDFMy bittet, es in ein paar Minuten noch einmal zu versuchen.
- Eigene Server (Selbstbetrieb) behalten den Weg per E-Mail, weil pdfmy.de von dort keine Meldungen annimmt.
- Hilfe: der Absatz zum Melden per Mailprogramm entfällt, in allen Sprachen.

### PDFMy app-v393: Korrekturen aus der Prüfliste von der Partnerfassung übernommen
- **Drehung bei wenig Text:** Eine Seite wird nur noch gedreht, wenn in der neuen Lage wirklich Text steht (mindestens 20 Buchstaben, schriftneutral – auch Arabisch, Chinesisch …). Vorher reichte auf einer leeren Seite eine einzelne zufällig erkannte „9“.
- **Enter in Dialogen:** Enter in einem Eingabefeld löst die Hauptaktion aus – bei einer geschützten PDF also „Öffnen“, nicht mehr „Abbrechen“. Gilt für alle Fenster, in denen „Abbrechen“ zuerst steht; die Reihenfolge der Knöpfe bleibt.
- **Scan-Ordner:** Nach dem Trennen oder Wechseln des Ordners wird aus dem alten nichts mehr übernommen; leer angelegte Dateien (Scanner schreibt noch) werden abgewartet – auch im Fenster „Ordner überwachen“.
- **Kamera:** Wird das Blatt nicht sicher erkannt, öffnet sich gleich „Ecken anpassen“, statt das ganze Foto samt Tisch zu übernehmen. Solange eine Seite geprüft oder ihre Ecken angepasst werden, löst die Kamera nicht aus.
- Hilfe (alle Sprachen) und Tests (`tests/pdfmy-ge-korrekturen.test.js`) ergänzt. Bereits gleichwertig vorhanden und daher unverändert: Rückfrage beim Schließen der Kamera mit Aufnahmen, kein Neuladen bei ungespeicherter Arbeit.

### PDFMy app-v392: Georgisch nur noch in der Partnerfassung (Entscheidung GF 14.12.2026)
- Georgisch ist auf pdfmy.de keine Oberflächensprache mehr: In der Sprachauswahl steht ein Hinweis und führt zur damaligen Partnerfassung; `?lang=ka` und die bisherigen Seiten unter pdfmy.de/ka/ leiten dauerhaft (301) dorthin. Wer Georgisch gespeichert hatte, bekommt die Sprache seines Browsers. E-Mails an unterschreibende Personen und Übersetzen gibt es weiter auf Georgisch.
- Angaben „48 Sprachen“ auf Startseite, Hilfe und Presse in allen Sprachen auf 47 geändert.
- pdfmy Scan für Windows: Die Dateiversion in den Eigenschaften zeigt jetzt 1.25.0 statt 1.24.0.0 (Meldung einer Partnerfassung); ein Test hält beide Angaben gleich.

### PDFMy app-v391: Funktionssuche nach der Lösung einer Partnerfassung
- Die Funktionssuche übernimmt die Lösung einer Partnerfassung: großes, gut sichtbares ✕ (46 × 46 Pixel); ein Tipp neben das Fenster schließt nur, wenn er außen beginnt und endet – dabei wird kein Treffer und nichts unter dem Fenster ausgelöst. Bei eingeblendeter Tastatur und nach dem Drehen bleiben Suchzeile und ✕ sichtbar (visualViewport), nur die Trefferliste scrollt.

## 2026-12-13

### PDFMy app-v389/v390: Meldungen einer Partnerfassung
- Behoben: Die id `stScan` war doppelt vergeben (Knopf „Wie gescannt“ im Geraderücken und Schritt „Scanner“ der Einrichtung). Der Schritt heißt jetzt `stScanner`; am Handy werden die Downloads für Windows und Mac wieder ausgeblendet, der Knopf „Wie gescannt“ bleibt. Neuer Test: keine doppelten ids in `index.html` und den Website-Seiten.
- Behoben: Die Funktionssuche (Lupe, Strg+K) ließ sich nur mit Esc schließen – am Handy gar nicht. Jetzt mit Knopf ✕ und durch Tippen neben das Fenster; am Handy ohne Tastatur-Hinweise.
- Behoben: Langes Drücken am Handy zeigt die Erklärung ohne Tastenkürzel wie „(Strg+Z)“ – in allen Sprachen.
- Behoben: Im Paket für eigene Server führten „Hilfe“ und „Scanner einrichten“ im Scan-Fenster auf fehlende Seiten (404); sie zeigen jetzt auf pdfmy.de.
- Neu: Meldungen („Direkt senden“) gehen von freigegebenen Partnerfassungen direkt an pdfmy.de; `melden.php` erlaubt dafür nur diese Herkunft und vermerkt sie. Datenschutzerklärung ergänzt.

### pdfmy Scan 1.25.0 (Windows) und 1.15.0 (Mac/Linux): auch für die Partnerfassung
- pdfmy Scan nimmt Aufträge jetzt auch von der damaligen Partnerfassung an. Dasselbe gilt für pdfmy Scan für Mac und Linux ab 1.15.0. Andere Seiten bleiben ausgeschlossen. Die Fassung ist wie bisher von der Mentor GmbH signiert.
- Neu: `LIZENZEN.md` listet die erteilten kommerziellen Lizenzen (Verweis in `NOTICE` und `README.md`).

## 2026-12-10

### 100 Lücken geschlossen (app-v388)
Abgleich mit Acrobat, Foxit, PDF24, Adobe Scan und den Behörden-/Vereinsabläufen; Liste mit Stand je Punkt in `docs/Luecken-2026-12.md`.
- **Bearbeiten:** Strg+Z auch für Löschen, Verschieben, Sortieren, Einfügen und Ersetzen von Seiten; Seiten per Alt+Pfeil verschieben; Reihenfolge umkehren oder nach Dateiname sortieren; Dateien hinter der aktuellen Seite einfügen oder eine Seite ersetzen; Objekte mit Strg+C/X/V/D kopieren, auch auf andere Seiten; Textwerkzeug mit Schriftart, Fett, Kursiv und mehr Farben; Stempel mit eigenem Text, Name und Uhrzeit; Seitenzahlen mit Startwert, „Seite x von y“, ab Seite 2 und Position; Wasserzeichen mit Lage, Deckkraft, Farbe und Platzhaltern; Zoom per Strg+Plus/Minus/0 und mit zwei Fingern.
- **Drucken und Speichern:** nur ausgewählte, gerade oder ungerade Seiten, ohne Notizen; Word mit Bildern; Excel führt Tabellen über mehrere Seiten zusammen, neu CSV; PowerPoint wahlweise mit bearbeitbarem Text; Passwortschutz mit Stärkeanzeige und „nur Bearbeiten sperren“.
- **Signaturen:** Zeitstempel kryptografisch geprüft; Nachträge nach dem Signieren aufgeschlüsselt (Zertifizierung, Feldsperren); „Signierte Fassung anzeigen“; Prüfbericht als PDF; RSA-PSS; Hinweis, wenn der sichtbare Stempel nicht gesetzt werden konnte.
- **Schwärzen:** geschwärzte Begriffe auch aus Metadaten, Lesezeichen, Anhängen, Formularwerten und Kommentaren; Grund in der Schwärzung (z. B. § 5 IFG); Schwärzungsmarkierungen anderer Programme werden übernommen und beim Speichern angewendet; mehr Vorschläge (Kreditkarte, KVNR, Ausweis, BIC, Kennzeichen, AHV).
- **Rechnungen, Bank, Verein:** E-Rechnung mit Reverse Charge, innergemeinschaftlicher Lieferung, Ausfuhr, AT/CH-Sätzen, Nachlass, Skonto, Leistungszeitraum, Gutschrift und Rechnungskorrektur, Kundenliste und Liste der Ausgangsrechnungen; Prüfung von USt je Kategorie, IBAN und Fälligkeit; SEPA mit Mandatsänderung, Mandatsverfall und Rücklastschriften; Kontoabgleich mit Zahlungsrichtung, Skonto und Windows-1252; Beitragsjahr wird fortgeschrieben, Vorjahreszahlungen zählen nicht.
- **Fristen und Länder:** Sozial- und Arbeitsrecht, Mahnbescheid, Zahlungsziel ohne Datum; Schweiz mit Kantonen und Feiertagen; Rechtsbehelfsfristen AT/CH; Aufbewahrungsfristen nach Land.
- **Scannen und Öffnen:** Scan-Auflösung wählbar, Scan abbrechen, Scans hinter der aktuellen Seite einfügen; Kamera wählbar, Zoom und Fokus per Antippen, Löschen mit Rückgängig, Buch rechts→links, Reisepass; Galerie, wenn die Kamera verweigert wird; Ordner überwachen mit Unterordnern und allen Formaten; RTF mit Formatierung, XPS mit Linien und Flächen; weitere Office-Vorlagenformate; Strg+V fügt Bilder und PDFs ein.
- **Bedienung:** Hell/Dunkel/System; Ein-Tasten-Kürzel abschaltbar (WCAG 2.1.4); Menü per Pfeiltasten; Erklärungen per langem Drücken am Handy; „Was ist neu“ nach dem Update; Hilfe offline; fortlaufende Ansicht gibt Speicher frei; Barrierefreiheitsprüfung mit Links, Feldbeschreibungen und Überschriftenfolge; Kommentar-Zusammenfassung als PDF und Tabelle.
- **Qualität:** `i18n-check --streng` im Freigabeweg; neuer Test `tests/globale-namen.test.js` verhindert doppelte globale Namen zwischen den Skripten (hätte das Zusatzmodul still lahmgelegt).

## 2026-12-09

### Nachlieferung Statusleisten-Symbol (app-v387)
- `icons/badge-96.png` fehlte im Web-Paket von v386 (feste Symbol-Liste in `tools/build-web.js`) – jetzt dabei, damit der Offline-Vorrat vollständig ist.

### Fristen-Mitteilung auch am Handy, mit PDFMy-Symbol (app-v386)
Anlass: Frage, ob am Handy statt des Chrome-Symbols das PDFMy-Symbol erscheinen kann.
- **Android:** Die tägliche Fristen-Erinnerung lief über `new Notification()`, das Android nicht kennt – sie kam am Handy nie an. Jetzt über den Service Worker (`showNotification`), so wie Android es verlangt.
- **Symbol:** In der Mitteilung steht das PDFMy-App-Symbol (bisher Mentor-Logo), in der Statusleiste ein einfarbiges Blatt (`icons/badge-96.png`) statt einer leeren Glocke. Beide liegen im Offline-Vorrat.
- **Antippen** öffnet das Posteingangsbuch mit der fälligen Frist – im offenen Fenster oder in einem neuen (`?frist=`).
- Mitteilungen, die Chrome selbst zeigt (z. B. „Kamera wird verwendet“, Downloads), tragen weiter das Chrome-Symbol; darauf hat eine Web-App keinen Einfluss.

## 2026-12-07

### Betrachter-Modus für Portale: ansehen ohne Download, nichts im Browser abgelegt (app-v385)
Anlass: Im Portal caller-id.app der Mentor GmbH sollen Gewerbenachweise und Ausweiskopien geprüft werden, ohne dass die Datei auf dem Rechner des Prüfers landet.
- **Einbindung:** PDFMy liegt auf demselben Server wie das Portal (Selbstbetrieb), das Portal bettet `einbetten.html?ansicht=1` ein und reicht die Datei per Nachricht hinein. Die Rückmeldungen „bereit“, „geoeffnet“, „gesehen“ (jede Seite war mindestens halb im Bild) und „fehler“ erlauben es, „Nachweis annehmen“ erst nach dem Ansehen freizuschalten. Beschreibung: `docs/Betrachter-Modus.md`.
- **Nichts abgelegt:** keine Einträge in IndexedDB, localStorage oder sessionStorage, keine Texterkennung, kein Update-Neuladen bei offenem Dokument, keine Anfragen an den lokalen Scanner-Dienst. Im Browser-Test war danach keine Datenbank und kein Eintrag vorhanden.
- **Nur ansehen:** Speichern, Drucken (auch Strg+P, die Seite druckt leer), Teilen, Menüs, Werkzeuge, Dialoge, Kontextmenü, Ziehen und Kopieren sind gesperrt. Es bleiben Blättern, Zoom und Drehen der Anzeige.
- **Datei-Art am Inhalt erkannt:** PDF und Bilder, auch mit fehlender oder falscher Endung. Bilder erscheinen genau wie eingereicht. Archive, Webseiten und Office-Dateien weist der Betrachter ab.
- Das Selbstbetriebspaket enthält jetzt `einbetten.html`. Tests in `tests/ansicht.test.js`, Hilfe-Eintrag in allen Sprachen.

## 2026-12-05

### Handy-Scan: saubere Schrift bei kleinen Aufnahmen, Zeitung als Unterlage, Erkennung im Hintergrund (app-v384)
Aus Meldung 2026-0022 („Darstellung verbessern, noch zu unsauber beim Scannen mit dem Handy“, Android 10, einfaches Gerät):
- **Ursache nachgestellt:** Liefert die Kamera nur ein Videobild (z. B. 1280×720), ist das Blatt rund 620 Bildpunkte breit, leicht unscharf und JPEG-komprimiert. Nach dem Vergrößern und Aufbereiten war die Schrift 2,4-mal so fett wie im Original, Buchstaben liefen zusammen.
- **Behoben:** Kleine Aufnahmen (ab Faktor 2 vergrößert) werden nach dem Lichtausgleich kräftig nachgeschärft (unscharfe Maske, Radius nach Vergrößerung), der Weißpunkt liegt näher an der Schrift – Striche dünn und klar. Mittlere und große Aufnahmen unverändert (dort brachte es nichts).
- **Blatt auf Zeitungspapier:** Bei stark gemustertem Untergrund zählt zusätzlich der Helligkeitssprung innen/außen entlang der Kanten, die Kanten werden daran nachgeführt (Live- und volle Auflösung). Belastungstest 21 von 21; Gegenprobe „nur Zeitung“ ohne Fehlfund.
- **Live-Erkennung im Hintergrund:** neuer Worker `js/camw.js`; das Kamerabild bleibt auf einfachen Handys flüssig. Ohne Worker-Unterstützung wie bisher im Hauptprogramm. Im Browser mit simuliertem Kamerabild geprüft (Blatt auf Zeitung erkannt und automatisch aufgenommen).
- Tests in `tests/docdetect.test.js` und `tests/imaging.test.js`; Hilfe in allen Sprachen.

### Zehn Lücken beim Scannen geschlossen, Karten in echter Größe (app-v383)
Abgeglichen mit Adobe Scan, Microsoft Lens, Genius Scan und den Scan-Funktionen von PDF24 – alles auf dem Gerät, ohne Upload (KONZEPT Abschnitt 4 gewahrt):
- **Karten vom Scannerglas in echter Größe (Meldung 2026-0021):** Ein Ausweis oder eine Scheckkarte allein auf dem Glas landet mit 8,6 cm Breite in der PDF statt auf A4-Breite aufgeblasen (vorher 210 mm bei rund 120 dpi, jetzt 83,6 mm bei 300 dpi). Gilt beim Speichern, Stempeln, Neu-Umbrechen und Verkleinern.
- **Kamera „Neu aufnehmen“:** In der Prüfansicht ersetzt die nächste Aufnahme die Seite an derselben Stelle (bei einer Buch-Doppelseite beide Hälften).
- **Kamera: Reihenfolge ändern:** « und » (oder Alt + Pfeiltaste) schieben die Seite nach vorn oder hinten.
- **Kamera: Blättern:** ‹ und ›, Wischen oder Pfeiltasten in der Prüfansicht.
- **Kamera-Art „Buch“:** Jede Doppelseite wird am Bundsteg (Schatten der Bindung, sonst Mitte) in zwei Seiten geteilt.
- **Kamera-Art „Ausweis“:** Vorder- und Rückseite nacheinander aufnehmen – beide stehen in Originalgröße (ID-1, 85,6 × 54 mm) untereinander auf einem A4-Blatt.
- **Ausweiskopie aus zwei Seiten:** Mehr → „Ausweiskopie (Vorder- und Rückseite)“ für Scans vom Glas oder Fotos; Karte wird ausgeschnitten und in Originalgröße gesetzt.
- **Whiteboard und Tafel:** neue Bildaufbereitung (auch als Kamera-Art): ungleiches Licht und Spiegelungen werden weiß, blasse Stiftfarben kräftig.
- **Mehrere Belege auf einer Seite trennen:** Kassenbons oder Karten mit Abstand auf dem Glas → je Beleg eine Seite in echter Größe, in Lesereihenfolge.
- **Visitenkarte als Kontakt:** Name, Firma, Funktion, Telefon/Mobil/Fax, E-Mail, Webseite und Anschrift aus der Texterkennung, zum Prüfen im Formular, gespeichert als vCard (.vcf) für Outlook, Thunderbird und Handy.
- **Hilfe „Wofür PDFMy besonders gut ist“:** Stärken je Zweck (Dokumente, Formulare, Behörden/Archiv, Grafik/Druck) – offen aus `docs/Wettbewerb-2026-11.md`.
- Neues Modul `js/scanplus.js`; Tests in `tests/scanplus.test.js`, `tests/camera.test.js`, `tests/imaging.test.js`; Übersetzungs-Sammler überspringt vCard-/iCalendar-Zeilen. Hilfe in allen Sprachen.

### Handy-Scan erkennt Blätter zuverlässiger (app-v382)
Aus Meldung 2026-0022 („zu unsauber beim Scannen mit dem Handy“) und einem Belastungstest mit 21 schwierigen Alltagsfällen und 7 Gegenproben ohne Blatt (`js/docdetect.js`):
- **Schatten von Handy oder Arm quer über dem Blatt:** Bisher schnitt die Erkennung das Blatt an der Schattenkante ab – und war sich dabei sicher. Neu: Kanten, die über die Blattecken hinaus als einzelne Gerade auf dem Tisch weiterlaufen, gelten als Schatten- oder Tischkante; zusätzlich ein Kandidat nach Farbton (bleibt im Schatten gleich) und die Vereinigung aller hellen Flächen. Lässt sich ein Schatten nicht vom Blattrand unterscheiden, nimmt die Kamera nicht auf und zeigt „Schatten quer über dem Blatt – Handy etwas höher halten …“ statt falsch zuzuschneiden.
- **Karomuster bleibt Untergrund:** Steht eine Gerade nicht allein (weitere parallele Kanten daneben), ist sie Muster, kein Schatten.
- **Kleine Belege:** Postkarte, Überweisungsträger und Kassenbon mit Abstand (ab 5 % des Bilds statt 12 %); die automatische Aufnahme löst bei kleinen Flächen nur bei sicherer Erkennung aus.
- **Fehlfunde verworfen:** Vierecke mit drei Kanten auf dem Bildrand (Schattenstreifen, leerer Tisch) gelten nicht mehr als Blatt – vorher hätte ein Schattenstreifen auf dunklem Tisch eine Aufnahme ausgelöst.
- **Schneller:** gleiche Vierecke aus mehreren Kandidaten nur einmal nachführen; Live-Erkennung auf älteren Handys flüssig.
- Ergebnis Live-Auflösung: 20 von 21 Fällen richtig (vorher 17), alle Gegenproben ohne Fehlfund. Offen: Blatt auf Zeitungspapier. Neue Fälle in `tests/docdetect.test.js` und `tests/camera.test.js`; Hilfe ergänzt, in allen Sprachen.
- **Build:** Test `tests/buildlist.test.js` – jedes Skript aus index.html muss im Web-Build stehen (Ausfall beim ersten Ausrollen von v381).

## 2026-12-04

### Kostenlos belegt, Merkblatt für Behörden, Signaturen unabhängig geprüft, Stempelplatz selbst wählen (app-v381)
Weitere Lücken aus `docs/Wettbewerb-Signatur.md` (V8, V4, P10):
- **Hilfe „Wo ist der Haken?“ (V8):** warum PDFMy dauerhaft kostenlos ist – Projekt der Mentor GmbH, keine Dokumente beim Anbieter, kein Konto, kein Tracking, gekennzeichneter Hinweis auf eigene Angebote ohne Zählung, Quellcode auf GitHub. In allen Sprachen.
- **Merkblatt „Unterschriftsabläufe ohne Cloud“ für Kommunen und Behörden (V4):** eine Seite (PDF) unter pdfmy.de/merkblatt/PDFMy-Unterschriften-Behoerden.pdf – Umlauf, Prüfprotokoll, welche Signatur wofür (§ 3a VwVfG, § 126a, § 623 BGB), QES und Siegel, Datenschutz, Selbstbetrieb, Barrierefreiheit; verlinkt auf der Seite „Sicherheit und Compliance“. Erzeugt mit `tools/merkblatt/erzeugen.js` (neu: Sonder-Merkblätter in `tools/merkblatt/sonder/`).
- **Platz für den Signaturstempel selbst wählen:** Menü „Unterschreiben“ → „Platz für den Stempel der digitalen Signatur …“, dann ein Klick auf die Seite; gestrichelter Rahmen, ✕ entfernt ihn. Der nächste sichtbare Stempel steht genau dort (im Browser geprüft: Rechteck der signierten PDF an der gewählten Stelle). Passt die gespeicherte Fassung nicht zur Ansicht (Seiten ausgewählt), sucht PDFMy wie bisher selbst einen freien Platz. Offene Lücke aus `docs/Wettbewerb-2026-11.md`.
- **Handy als Zeichenfläche ohne Cloud (P11):** Im Fenster „Unterschrift“ am Handy „Zum PC übertragen (QR-Code) …“, am PC „Vom Handy übernehmen (Kamera) …“ – die Striche kommen über einen QR-Code (vereinfacht, unter 900 Byte) ins Zeichenfeld. Kein Server, keine Kopplung; das Kamerabild bleibt im Browser. Apple Vorschau braucht dafür iCloud. Neues Modul `js/sigqr.js`, Test `tests/sigqr.test.js`; im Browser geprüft (QR erzeugt, mit jsQR zurückgelesen, Meldung ohne Kamera).
- **Interoperabilität (P10):** Test prüft jede PDFMy-Signatur zusätzlich mit dem unabhängigen Prüfer pyHanko – unverändert, kryptografisch gültig, ganze Datei abgedeckt (PAdES).

## 2026-12-03

### Unterschriftsanfragen: Auswahl- und Formatfelder, Vorlagen als Datei, QES-Wegweiser (app-v380)
Weitere Lücken aus `docs/Wettbewerb-Signatur.md` (P5, P8, P6a):
- **Auswahl und Formatprüfung (P5):** Beim Setzen eines Textfelds optional eine feste Auswahl („Ja; Nein“) – die Person wählt aus einer Liste. Heißt das Feld IBAN, E-Mail, PLZ, Geburtsdatum/Datum oder Betrag/Anzahl (auch auf Englisch, Französisch, Spanisch, Italienisch, Polnisch, Türkisch, Russisch, Ukrainisch), prüft PDFMy die Eingabe vor dem Unterschreiben (IBAN mit Prüfziffer); passende Handy-Tastatur (inputmode). Auswahl reist in der PDF und in Vorlagen mit.
- **Vorlagen weitergeben (P8):** „Als Datei weitergeben …“ speichert eine Vorlage als .json; „Vorlage aus Datei übernehmen …“ liest sie ein – geprüft und bereinigt wie eine Anfrage, fremde Dateien werden abgewiesen. Ohne Konto.
- **QES-Wegweiser (P6a):** Hilfe-Abschnitt „Wann reicht eine elektronische Unterschrift – und wann braucht es eine QES?“ (§ 623, § 766, § 126a BGB, § 3a VwVfG), QES mit eigener Signaturkarte, Fernsignatur-Dienste, EUDI-Wallet ab 2027; als Überblick, keine Rechtsberatung. Die Seite für Unterzeichnende verweist darauf.
- **Werkzeuge:** Tests löschen ihre temporären Ordner wieder (`tests/_tmp.js`); die Browser-Hilfe räumt liegengebliebene Profile weg.
- Tests in `tests/sigreq.test.js`; im Browser geprüft (Vorlage einlesen, fremde Datei abgewiesen, Sprache übernommen).


### Unterschriftsanfragen: Sprache je Person, leichter Einstieg, Prüfcode, neue Seiten (app-v379)
Aus dem Wettbewerbsvergleich `docs/Wettbewerb-Signatur.md` (P2, P3, P4, P7, V2, V5):
- **Sprache je Person:** Im Dialog „Zur Unterschrift senden“ steht neben jeder E-Mail-Adresse eine Sprachauswahl (alle 48 Sprachen). Anfrage-E-Mail, Frist-Termin (.ics), Erinnerung und Zurückziehen gehen in dieser Sprache hinaus; das Prüfprotokoll bleibt in der Sprache des Absenders. Gleichzeitige Personen mit verschiedenen Sprachen bekommen die gemeinsame E-Mail in der Sprache des Absenders. Wörterbuch wird bei Bedarf geladen (`I18N.dictFor`), offline mit Hinweis.
- **Einstieg für Unterzeichnende:** Die Anfrage-E-Mail verlinkt `pdfmy.de/#unterschreiben` (hebt „Öffnen“ hervor, mit Hinweis), nennt den Weg am Handy (Anhang → Teilen/Öffnen mit → PDFMy) und die neue Seite `pdfmy.de/unterschreiben.html` – Ablauf am PC und Handy, echte Anfrage erkennen (eigenes Postfach statt Signaturdienst), ohne PDFMy, Rechtsgültigkeit.
- **Prüfcode auf dem Prüfprotokoll:** QR-Code mit `pdfmy.de/#pruefen=<SHA-256 der zuletzt unterschriebenen Fassung>`. PDFMy öffnet ein Prüffenster; die gewählte PDF wird lokal geprüft (Fassungen bis jedem %%EOF, `PdfInc.contains`) – „Echt“ oder „Nicht nachweisbar“. Kein Prüfcode bei Zugangscode.
- **Neue Werkzeugseiten:** „PDF zur Unterschrift senden“, „Unterschrift anfordern ohne Konto“, „PDF-Signatur prüfen“ (`tools/site/werkzeuge.json`); Sprung `#werkzeug=sigreq`.
- **Hilfe:** Sprache je Person, „Aus Ihrem eigenen Postfach“, Prüfcode. **Merkblatt:** Karte „Formulare ausfüllen und unterschreiben“ nennt `pdfmy.de/#unterschreiben` (47 Sprachen).
- Tests in `tests/sigreq.test.js`; im Browser geprüft (Dialog am PC und Handy, Prüffenster echt/verändert, Protokollseite mit QR-Code).
- **Startseite:** Hinweis auf eigene Angebote um **Partner Connect** (partner-connect.app, Mentor GmbH – Geschäftsbereich OnDev) ergänzt – statisch, ohne Zählung, Aussagen von der Website; Datenschutzerklärung (6c) nennt die Adresse.

## 2026-12-01

### Website: Merkblatt für Bewerberinnen und Bewerber in 47 Sprachen (app-v378)
- Neue Seite https://pdfmy.de/merkblatt/ mit dem einseitigen Merkblatt (A4, PDF) in allen Sprachen der App – zum Ausdrucken, Auslegen und Weiterleiten in Jobcentern, Agenturen für Arbeit und Beratungsstellen.
- Amtliche Begriffe („Nachweis der Eigenbemühungen“, Jobcenter, Agentur für Arbeit) stehen in jeder Fassung zusätzlich auf Deutsch; Arabisch, Persisch, Paschtu und Sorani von rechts nach links mit sauber isolierten deutschen Einschüben.
- Erzeugt mit `node tools/merkblatt/erzeugen.js` (Vorlage + Texte je Sprache); längere Sprachen werden stufenweise enger gesetzt, nie abgeschnitten. QR-Code je Sprache mit Herkunft `?von=merkblatt-<sprache>`.
- Hilfe (Bewerbungen) verweist auf das Merkblatt; Hinweis in allen 48 Sprachen.

## 2026-11-29

### Schweiz: Nachweis für das RAV auf Französisch und Italienisch; Unterlagen auf FR/IT (app-v377)
- *Sprache der Dokumente* bietet neben Deutsch und Englisch jetzt Französisch und Italienisch: Lebenslauf, Bewerbungsmappe/-dossier, Lesezeichen und Dateinamen (Candidature_…, Candidatura_…) in dieser Sprache.
- Land Schweiz: Bei Französisch oder Italienisch entsteht auch der Nachweis der persönlichen Arbeitsbemühungen in dieser Sprache (ORP in der Romandie, URC im Tessin) – Titel, Spalten, Art und Ergebnis der Bewerbung, Versicherung und Unterschriftszeile; Datei Recherches_emploi_ORP_… bzw. Ricerche_lavoro_URC_…. In Deutschland und Österreich bleibt der Nachweis deutsch.
- Hinweis zur Sprache der Dokumente (Schweiz) und Hilfe angepasst; Texte in allen 48 Sprachen; Test in tests/bewerbung.test.js.

### Links in der Seitenansicht anklickbar (app-v376, Meldung 2026-0020)
- Links einer PDF (Webadressen, E-Mail, Verweise auf andere Seiten) öffnen in PDFMy mit einem Klick: Hand als Mauszeiger, Adresse im Hinweis, Markierung beim Überfahren; Webseiten in neuem Tab, Verweise springen zur Seite.
- In Zeichen- und Markierwerkzeugen öffnet Strg+Klick (Mac: Cmd+Klick), damit Striche über einem Link keine Webseite öffnen.
- Nur http(s)- und mailto-Ziele; Logik in js/kommentare.js (links), Test in tests/kommentare.test.js; im Browser mit dem gemeldeten Dokument geprüft.

### Word-Umwandlung: Links anklickbar (app-v375)
- Links aus Word (Hyperlinks und HYPERLINK-Felder) sind im PDF anklickbar – blau und unterstrichen wie in Word, im Fließtext, in Aufzählungen und in Tabellenzellen. Nur Webadressen (http/https) und E-Mail (mailto), nie javascript: o. Ä.
- Steht ein QR-Code in derselben Tabellenzeile wie genau ein Link, führt auch der QR-Code im PDF zum selben Ziel.
- Links bleiben beim Speichern aus PDFMy erhalten; Test in tests/office.test.js.

### Word-Umwandlung: Bilder in Tabellen, z. B. QR-Codes (app-v374, Meldung 2026-0019)
- Bilder in Tabellenzellen werden übernommen (bisher nur der Text) – z. B. QR-Code links, Titel rechts daneben, senkrecht mittig.
- Rahmenlose Tabellen bleiben ohne Rahmen; feste Tabellenbreite aus Word (schmale Tabellen bleiben schmal).
- Layout-Tabellen mit verschachtelten Tabellen werden aufgelöst (innere Tabellen als eigene Tabellen), statt alles in eine Zelle zu ziehen.
- Test in tests/office.test.js; mit dem gemeldeten Dokument im Browser geprüft (alle 12 QR-Codes).

### Updates: offene Seite lädt nach, Fehlerbericht nennt den geladenen Stand (app-v373, Meldung 2026-0018)
- Hat der Browser (z. B. über ein anderes Fenster) die neue Fassung schon aktiviert, lief eine länger offene Seite weiter mit dem alten Programmcode – die Korrektur aus v372 kam so nicht an. Die regelmäßige Update-Prüfung erkennt das jetzt und lädt im nächsten ruhigen Moment neu (js/app.js).
- Fehlerbericht: Weicht der geladene Stand von der aktiven Fassung ab, steht das dabei („geladen ist noch Version …, neu laden steht aus“).

### Word-Umwandlung: Kopfzeile mit Logo (app-v372, Meldung 2026-0017)
- Kopfzeile höher als der obere Rand (z. B. Logo unter dem Kopfzeilenabstand): Der Text beginnt wie in Word unter der Kopfzeile – Logo und Überschrift bzw. Titelbild liegen nicht mehr übereinander (js/textpdf.js).
- „Logo ⇥ Titel“ in einer Zeile: Logo links, Text rechts daneben in Größe und Farbe des Originals; Linie unter dem Absatz (Absatzrahmen unten) wird gezeichnet (js/office.js).
- „Links ⇥ rechts“ mit rechtem Tabstopp (z. B. Fußzeile „Firma ⇥ Seite 1“): rechter Teil rechtsbündig.
- Test in tests/office.test.js; im Browser mit dem gemeldeten Dokument geprüft.

### Beilagen für Österreich und die Schweiz (app-v371)
- „Anlagen nummerieren“ heißt bei Land Österreich „Beilagen nummerieren“: Stempel und Verzeichnis mit **Beilage ./A, ./B …** (Buchstaben) oder **./1, ./2 …** (Ziffern), Beilagenverzeichnis, Dateinamen Beilage_A_…; in der Schweiz **Beilage 1, 2 …** oder mit Kürzel **KB 1** (Klagebeilage), **BB 1** (Beklagtenbeilage).
- Hinweise ohne beA-Bezug außerhalb Deutschlands (ERV bzw. elektronische Eingabe); Verzeichnis-PDF mit Sprache de-AT bzw. de-CH.
- Bezeichnungen als reine Logik in js/land.js (anlage, anlageVorgabe); Test in tests/land.test.js; Texte in allen 48 Sprachen; Hilfe ergänzt.

## 2026-11-28

### Österreich und Schweiz: Hinweise und Vorschläge (app-v370)
- Bewerbungsliste: Vorschläge für „Stellenangebot gefunden über“ je Land – Österreich „Stellenangebot des AMS“, „Vermittlungsvorschlag AMS“; Schweiz „Job-Room (arbeit.swiss)“, „Zuweisung RAV“ statt Jobbörse der Agentur für Arbeit und Jobcenter. Die Werte bleiben deutsch, weil sie im deutschen Nachweis stehen.
- Hinweise beim Überfahren (Bewerbungen und Nachweis, Sprache der Dokumente, Frist berechnen) und die Beschriftung „Bundesland“ im Fristenrechner passen sich dem Land an (neu: data-land-title, data-land-placeholder, data-land-liste in js/land.js).
- Texte in allen 48 Sprachen; Test in tests/land.test.js.

### Handy-Scan: Spiegelung entfernen und 300 dpi (app-v369, Meldung 2026-0016)
- **Spiegelung entfernen:** Hat eine Kamera-Aufnahme einen Glanzfleck, bittet PDFMy darum, das Handy etwas zu kippen, und nimmt dasselbe Blatt noch einmal auf (automatisch, sobald sich der Winkel geändert hat, oder per Auslöser). Beide Aufnahmen werden an den Blattkanten entzerrt, um wenige Bildpunkte nachjustiert, in der Helligkeit angeglichen; nur die ausgebrannte Stelle wird mit weichem Übergang aus der zweiten Aufnahme ersetzt. Liegt stattdessen ein neues Blatt im Bild, entsteht wie gewohnt eine neue Seite.
- **300 dpi:** Auf Geräten mit mindestens 4 GB Arbeitsspeicher bis 3508 Bildpunkte je Seite (A4 mit 300 dpi) statt 2600; iPhone und kleinere Geräte unverändert (Speicher).
- Hilfe „Mit der Kamera scannen“ ergänzt; Test mit synthetischen Aufnahmen (Glanz an verschiedenen Stellen, Versatz, Helligkeit) in tests/camera.test.js.

### Österreich und Schweiz: Vereine, Fristen, Bewerbung (app-v368)
- Fristenrechner: Der Hinweis nennt die Rechtsgrundlagen des gewählten Staates (AT: AVG, BAO, ZPO; CH: ZPO, VwVG) statt immer BGB/ZPO/AO.
- Verein in Österreich und der Schweiz: „Statuten“ statt „Satzung“ in Mitgliederversammlung, Protokoll und Mitgliedsantrag; Prüfer heißen „Rechnungsprüfer“ (AT, § 21 VerG) bzw. „Rechnungsrevisoren“ (CH) in Tagesordnung und Prüfvermerk des Kassenberichts; Online-Teilnahme ohne Verweis auf das BGB.
- Vereinsvorlagen: Übungsleiter- und Ehrenamtspauschale (§ 3 Nr. 26/26a EStG) nur in Deutschland; Mitgliedsantrag in der Schweiz ohne SEPA-Lastschriftmandat (dort kein SEPA-Lastschriftverfahren für Beiträge).
- Schweiz: „Bewerbungsdossier“ statt „Bewerbungsmappe“ im Menü und auf der Startseite.
- Texte in allen 48 Sprachen; Hilfe (Land) ergänzt; Tests in tests/land.test.js.

### QR-Rechnung für die Schweiz und Liechtenstein (app-v367)
- Neu bei Land Schweiz: *Mehr → QR-Rechnung erstellen …* – Zahlteil mit Empfangsschein und Swiss QR Code nach den Swiss Implementation Guidelines QR-bill (SIX, Version 2.4, strukturierte Adressen), als eigene A4-Seite oder als letzte Seite an die geöffnete Rechnung angehängt.
- Prüfung vor dem Erstellen: IBAN aus CH/LI mit Prüfziffer, QR-IBAN nur mit QR-Referenz (Modulo 10 rekursiv), normale IBAN mit Creditor Reference (ISO 11649) oder ohne Referenz, Betrag, Währung CHF/EUR, Pflichtadressen, Längen. „Referenz bilden“ erzeugt die passende Referenz aus der Rechnungsnummer.
- Zahlteil auf Deutsch, Französisch, Italienisch oder Englisch (vorbelegt nach der Sprache der Oberfläche); ohne Betrag oder Zahlungspflichtigen bleiben Felder zum Ausfüllen von Hand.
- Angaben des Rechnungsstellers bleiben nur auf dem Gerät. Dialog und Meldungen in allen 48 Sprachen, Hilfe-Abschnitt „QR-Rechnung“.
- tests/qrrechnung.test.js mit den Beispielwerten aus den SIX-Richtlinien; QR-Inhalt im Browser mit dem eigenen QR-Leser zurückgelesen (31 Zeilen).

### PDFMy passt sich dem Land an: Deutschland, Österreich, Schweiz (app-v366)
- Neu: *Mehr → Land*. PDFMy vermutet das Land aus Zeitzone und Browsersprache – lokal, ohne Ortung, ohne Netzabfrage – und passt Funktionen und Bezeichnungen an; die eigene Wahl gilt immer.
- **Österreich:** „Bewerbungen und Liste für das AMS“ (Liste der Eigenbewerbungen, Hinweis auf MeinAMS); „Belege für Steuerberater (DATEV/RZL)“; Zuwendungsbestätigung nach deutschem Muster ausgeblendet (Spenden meldet der Verein automatisch ans Finanzamt). Fristenrechner mit den 13 bundesweiten Feiertagen und den Fristen Beschwerde gegen Bescheid (4 Wochen, § 7 Abs. 4 VwGVG), Beschwerde gegen Abgabenbescheid (1 Monat, § 245 BAO), Einspruch gegen Strafverfügung, Berufung, Einspruch gegen Zahlungsbefehl.
- **Schweiz:** „Bewerbungen und Nachweis für das RAV“ (Nachweis der persönlichen Arbeitsbemühungen, Abgabe bis zum 5. des Folgemonats); „Belege für den Treuhänder“; Zuwendungsbestätigung, SEPA-Lastschrift und Überweisung mit GiroCode ausgeblendet (in der Schweiz QR-Rechnung, LSV+ endet 2028); Lebenslauf ohne Unterschriftszeile. Fristenrechner mit Tagesfristen (30 bzw. 10 Tage) und Fristenstillstand nach Art. 145 ZPO / Art. 22a VwVG; berücksichtigt nur die Feiertage, die in allen Kantonen gelten (vorsichtig gerechnet, Hinweis).
- Deutschland bleibt unverändert; gemerkte Fristenrechner-Einstellungen passen sich beim Wechsel des Landes an.
- tests/fristen-land.test.js; Recherche mit Quellen (AMS, RAV/SECO, BMF, SIX QR-Rechnung, ZPO CH, VwGVG, BAO).

### Sprache der Dokumente einstellbar (app-v366)
- Neu: *Mehr → Sprache der Dokumente* (auch im Fenster „Lebenslauf erstellen“): Lebenslauf und Bewerbungsmappe (Überschriften, Lesezeichen, Dateiname) auf **Deutsch (Standard)** oder Englisch – unabhängig von der Sprache der Oberfläche. Wer PDFMy z. B. auf Arabisch bedient, bekommt seine Unterlagen für Arbeitgeber in Deutschland trotzdem auf Deutsch.
- Der Nachweis der Eigenbemühungen bleibt immer deutsch (Jobcenter, Agentur für Arbeit); Art und Ergebnis der Bewerbungen stehen darin auf Deutsch, auch wenn sie in der eigenen Sprache ausgewählt wurden. Bei fremdsprachiger Oberfläche sagen Hinweise im Lebenslauf- und im Nachweis-Fenster das ausdrücklich.
- Neu: **Lesefassung in der eigenen Sprache.** Beim Nachweis der Eigenbemühungen und beim Antwortbrief aus einem unveränderten Textbaustein (Widerspruch, Kündigung, Ratenzahlung, Fristverlängerung …) speichert PDFMy zusätzlich eine Fassung in einer wählbaren Sprache (Voreinstellung: Sprache der Oberfläche) – deutlich markiert „nur zum Verstehen, abgegeben wird die deutsche Fassung“. Der Browser setzt dabei jede Schrift richtig (Arabisch und Persisch von rechts nach links, Georgisch, Tigrinya …). Auch eine Beraterin mit deutscher Oberfläche kann so einem Bewerber eine Fassung auf Arabisch mitgeben.
- Geprüft: Antwortbrief, Stempel, Spendenquittung, Kassenbericht, Beitragsbrief und E-Rechnung schreiben Text und Datum bereits fest auf Deutsch.
- Bedienung: Die Knopfzeile langer Fenster (Nachweis, Lebenslauf …) bleibt unten sichtbar; im Menü „Mehr“ überlappen zweizeilige Einträge nicht mehr; „Sprache der Dokumente“ steht in der Gruppe „Bewerbung“. Im Antwortbrief zeigt das Feld „Ihre Anschrift“ eine neutrale Musteranschrift statt einer echten Firmenanschrift.
- Behoben: Arabisch – „Funktion suchen“ las sich als „Arbeitsstelle suchen“ (31 Stellen berichtigt). In der Liste „Nicht gespeicherte Arbeit“ blieben „heute“, „gestern“ und „(2 Seiten)“ deutsch; „Version“ in neun Sprachen übersetzt.

### Hilfe und Website von rechts nach links richtig gesetzt (app-v365)
- Arabisch, Persisch, Paschtu, Sorani: Schrittnummern und die Zeichen der Kästen „Kurz gesagt“, „Tipp“ und „Wichtig“ stehen jetzt am Textanfang (rechts) statt am anderen Ende der Zeile; Einzüge und Randlinien folgen der Schreibrichtung (CSS-Logikeigenschaften, ab Safari 15.4/Firefox 115/Chrome 109).
- Behoben: Hilfe und Geräteliste ließen sich in diesen Sprachen rund 10 000 Pixel seitwärts scrollen (verstecktes Suchfeld-Etikett mit `left:-9999px`); jetzt unsichtbar ohne Verschiebung.
- Pfeile an Links in Leserichtung: „→ zurück zu PDFMy“, „… jetzt in PDFMy öffnen ←“ (162 Stellen).

### Seite in schmalen Fenstern ganz sichtbar; Menüwege in Rechts-nach-links-Sprachen (app-v364)
- Behoben: War die Seite breiter als das Fenster (kleines Fenster, Tablet hochkant, starkes Vergrößern), ragte sie links über den Rand und dieser Teil war auch durch Scrollen nicht zu erreichen. Jetzt beginnt sie am linken Rand und lässt sich vollständig scrollen; schmalere Seiten bleiben mittig.
- Arabisch, Persisch, Paschtu und Sorani: Menüwege zeigen den Pfeil in Leserichtung („المزيد ← اللغة“ statt „→“); deutsche Menünamen in Klammern behalten „→“ (558 Stellen).

### Georgisch (app-v363)
- Neue Oberflächensprache Georgisch (ქართული, Mchedruli-Schrift, von links nach rechts) – App und Website mit Hilfe vollständig übersetzt, Knöpfe aus einem Grundwortschatz. Jetzt 48 Sprachen. Texterkennung für georgische Briefe: keine Erkennungsdaten; die Oberfläche funktioniert vollständig.

### Sieben neue Sprachen: Arabisch, Persisch (Dari), Paschtu, Kurdisch (Sorani, Kurmanci), Somali, Tigrinya (app-v362)
- Grundlage: Statistik der Bundesagentur für Arbeit (Arbeitslose nach Staatsangehörigkeit, 11/2026) – nach Ukrainisch/Russisch und Türkisch sind Arabisch und Dari/Paschtu die größten Sprachgruppen bei Jobcenter und Agentur für Arbeit; sie fehlten bisher. Jetzt 47 Sprachen.
- App (4 542 Texte) und Website mit Hilfe (2 570 Texte) vollständig übersetzt; Knöpfe und Menüs aus einem Grundwortschatz je Sprache, damit Hilfe und App gleich heißen. Deutsche Behördenbegriffe (Jobcenter, Bescheid …) stehen in Klammern dabei.
- Arabisch, Persisch, Paschtu und Sorani: Oberfläche von rechts nach links; das Dokument bleibt wie gedruckt; Eingaben und erkannter Text richten sich nach ihrem Inhalt (ein deutscher Brief bleibt linksbündig). Datum und Zahlen mit den Ziffern 0–9 wie in deutschen Formularen.
- Browsersprache: Dari (prs) → Persisch, Kurdisch (ku) → Kurmanci bzw. Sorani (arabische Schrift, Irak/Iran).
- Texterkennung: Arabisch und Persisch wie bisher; für die übrigen fünf gibt es keine Erkennungsdaten – die Oberfläche funktioniert vollständig, die Texterkennung nutzt dann Deutsch.
- Behoben: Platzhalter „MM/JJJJ“ im Lebenslauf war in keiner Sprache übersetzt; Sprachdateien mit dreibuchstabigem Code (ckb, kmr) wurden von Build, Vorab-Übersetzung und Tests übersehen.

### Hilfe leicht verständlich und bebildert; Lebenslauf-Assistent (app-v361)
- Hilfe komplett überarbeitet: Jedes Thema beginnt mit „Kurz gesagt“ (ein bis zwei kurze Sätze), danach nummerierte Schritte, wo passend ein Bild aus der echten App, ein grüner Tipp-Kasten und ein gelber Kasten „Wichtig“ bei echten Stolperfallen. Der bisherige ausführliche Text steht unverändert unter „Genauer erklärt“ zum Aufklappen. „PDFs bearbeiten“ ist von einer Liste mit 114 Punkten zu 31 Themen geworden; die häufigen Fragen sind nach 6 Themen gruppiert.
- 30 bebilderte Anleitungen: neu „Lebenslauf erstellen“, „Bewerbungsmappe zusammenstellen“ und „Nachweis der Eigenbemühungen“ (neue Themengruppe „Bewerbung und Jobcenter“). Bilder in den Themenabschnitten sagen, zu welcher Anleitung ihre roten Zahlen gehören.
- Die Hilfe-Suche findet auch Text unter „Genauer erklärt“ und klappt ihn beim Sprung auf. Alle neuen Texte in allen 39 Sprachen.
- Neu: *Mehr → Lebenslauf erstellen …* – tabellarischer Lebenslauf aus einem Formular (Persönliches, Berufserfahrung, Schule und Ausbildung, Weiterbildung, Kenntnisse), optional mit Foto, neueste Station oben, Ort/Datum und Unterschriftslinie; als PDF speichern oder direkt in die Bewerbungsmappe übernehmen. Eingaben bleiben nur im Browser.
- Behoben: Lebenslauf, Anschreiben und Arbeitszeugnis lösten den Hinweis „Dieses Formular ist nicht ausfüllbar … Felder erkennen“ aus (Beschriftungen wie „Geburtsdatum“, „Telefon“). In der Bewerbungsliste liefen lange Einträge über den Fensterrand; jetzt umbrochen, Bearbeiten-Knöpfe immer sichtbar. Im Lebenslauf gilt „Bis“ mit einem Wort statt Jahr („heute“, „today“, „danes“ …) in jeder Sprache als laufend und kommt nach oben; auf Türkisch, Finnisch, Estnisch und Ungarisch heißt das Feld „Beginn“ statt des dort als „Quelle/Absender“ übersetzten „Von“. Kaputtes Zeichen in der Hilfe („ד“ statt „✕“) in allen Sprachen berichtigt.

### Menü „Mehr“ nach Arbeitsschritten gegliedert (app-v360)
- Vorher 65 Einträge in 4 Gruppen, „Dokument“ allein mit 27 Einträgen (Dateiaktionen, KI, Bearbeiten und Vereinsvorlagen gemischt). Jetzt 11 beschriftete Gruppen in der Reihenfolge des Arbeitsablaufs – Dokument, Erfassen & lesen, Seiten & Inhalte, Prüfen & Formulare, Unterschreiben & antworten, Büro & Ablage, Rechnungen & Steuer, Verein & Ehrenamt, Bewerbung, Einstellungen, PDFMy – mit je 2 bis 8 Einträgen (Richtwert 7±2), die häufigsten zuerst. Gruppen, die nur mit geöffnetem Dokument Sinn ergeben, erscheinen erst dann.
- Neu im Menü: „Bewerbungsmappe …“ (ordnet ein offenes Dokument oder fragt nach Dateien).
- Alle Funktionen behalten Namen, Tastenkürzel und Hinweistexte; nur die Anordnung ist neu. Geprüft in der App am Rechner (drei Spalten) und am Handy (eine Spalte).

## 2026-11-27

### Bewerbungen: Mappe, Prüfprofil, Nachweis der Eigenbemühungen (app-v359)
- **Bewerbungsmappe** (Kachel auf der Startseite): Anschreiben, Lebenslauf und Zeugnisse als PDF, Word oder Foto wählen – PDFMy erkennt die Teile (Text und Dateiname), ordnet sie (Deckblatt, Anschreiben, Lebenslauf, Anlagen in Auswahlreihenfolge), setzt je Teil ein Lesezeichen und speichert mit „Fertig“ klein unter „Bewerbung_Vorname_Nachname.pdf“ (ASCII, wie Portale es verlangen; Name aus „Meine Angaben“). Arbeitgeber und Stelle werden aus dem Anschreiben vorgeschlagen.
- **Prüfprofil „Bewerbung (Portal oder E-Mail)“** in der Vorabprüfung: höchstens 5 MB (Hinweis ab 2 MB), ohne Kennwort, ohne Skripte/Anhänge, Text maschinenlesbar, Dateiname, Titel und Autor zum Prüfen (nichts von einer früheren Bewerbung), Umfang; „Automatisch beheben“ speichert klein, ohne Kennwort, mit passendem Namen.
- **Bewerbungen und Nachweis …** (Menü): Liste der Bewerbungen (Datum, Arbeitgeber, Ort, Stelle, Art, Quelle, Ergebnis, Bemerkung), nur im Browser; Nachweis der Eigenbemühungen für Jobcenter und Agentur für Arbeit als PDF für einen Zeitraum mit Name, Kunden-/BG-Nummer und Unterschriftszeile – immer auf Deutsch, auch bei anderer Oberflächensprache; Excel-Liste speichern und wieder laden.
- Neuer Baustein js/bewerbung.js, Test tests/bewerbung.test.js (Erkennung, Reihenfolge, Lesezeichen, Dateiname, Arbeitgeber/Stelle, Nachweis, CSV-Rundlauf, Prüfprofil). In der App durchgespielt: drei Dateien in falscher Reihenfolge → Anschreiben, Lebenslauf, Zeugnis mit Lesezeichen; Liste und Nachweis-PDF.
- Hilfe: neuer Abschnitt „Bewerbungen“; Satz zu Ausweisen und Karten auf dem Scannerglas (v358).

### Keine Fehlerkennung fremder Schrift auf Bildseiten, Ausweis-Scans in Originalfarben (app-v358)
- Meldung 2026-0014: Beim Scan eines Hefts meldete PDFMy auf einer Seite „Ukrainisch erkannt“ und las sie kyrillisch. Ursache: Bei unsicherer deutscher Erkennung gewann eine andere Schrift schon, wenn sie 12 Punkte „sicherer“ war – auch Zeichensalat auf Fotos. Jetzt gewinnt eine andere Schrift nur, wenn sie für sich lesbar ist (≥ 60 %, mindestens 6 echte Wörter, mindestens 35 % der Bruchstücke echte Wörter; Letter.scriptWins). Bildseiten (Titelbild, Plakat) überspringen die Schriftproben ganz; eine unsicher erkannte Schrift wird nicht mehr Vorgabe für die folgenden Seiten.
- Gemessen im Browser mit echter Texterkennung: nachgestelltes Titelbild bleibt Deutsch, zwei Bildseiten in 11 s statt rund 30 s je Seite; ukrainischer Brief weiterhin als Ukrainisch erkannt (95 %).
- Neuer Test tests/schrift-erkennung.test.js.
- Meldung 2026-0015: Ein Führerschein auf dem Scannerglas kam mit verfälschten Farben an (Pastell-Sicherheitsdruck grell, Passbild fast schwarz). Die Seite ist fast nur Deckel-Weiß und galt deshalb als Farbbrief („Papier weiß“). Jetzt erkennt PDFMy eine Karte allein auf dem Glas (Ausweis, Führerschein, Versichertenkarte, Foto – Foto-Suche: rechteckige Fläche, außerhalb keine Schrift, höchstens 60 % der Seite, innen Mitteltöne oder farbig) und lässt sie unverändert; Kassenbons und Briefe werden weiter aufbereitet. Nachgestellt im Browser (Musterkarte): vorher grell/schwarz, jetzt wie gescannt; Briefe aus beispiel/ weiter „Dokument“. Test in tests/imaging.test.js.

### Fristen selbst wählen, PDF in Word mit Formatierung (app-v357)
- Meldung 2026-0011: Unter „Frist / zahlbar bis“ steht jetzt „In die Fristenliste aufnehmen“. Abgewählt kommt das Dokument ins Posteingangsbuch, aber nicht unter „Fristen“ (auch kein Fristtermin .ics); PDFMy merkt sich die Wahl je Dokumentart. Lastschrift oder schon bezahlt erkennt PDFMy selbst – bei E-Rechnungen aus der Zahlungsart (49/59) bzw. „nichts mehr zu zahlen“, sonst aus dem Text; fordert der Text zugleich zur Überweisung auf, bleibt die Frist. Team-Datei des Posteingangsbuchs: neue Spalte „Ohne Fristüberwachung“ (am Ende, ältere Fassungen lesen weiter).
- Meldung 2026-0012: „PDF → Word“ übernimmt jetzt auch Schriftart, Schriftgröße, fett/kursiv, zentrierte und rechtsbündige Zeilen, Einzüge, Seitenformat (auch quer) und Ränder des Originals; bei Scans Größe nach der erkannten Zeichenhöhe. Gemessen an zwei Korpus-Dokumenten (Brief, Newsletter → PDF → Word): Ränder auf 2–30 Twips wie im Original, Überschriften in Originalschrift und -größe.
- Neue Tests tests/frist-wahl.test.js und tests/word-export-format.test.js.

### Titelbilder und Grafiken unverändert, ältere Browser (app-v356)
- Meldung 2026-0013: Ein gescanntes Titelbild mit Fotos und QR-Code wurde wie ein Brief aufbereitet („Papier weiß“) – Fotos ausgebleicht, QR-Code kontrastarm. PDFMy erkennt solche Seiten jetzt als **Bildseite** (kaum Papierfläche: Titelbild ~17 %, Plakat ~23 %, Briefe 50–100 %) und lässt sie unverändert; die Texterkennung läuft weiter. Ein Bild im Bild (Foto auf dunklem Plakat) wird nicht mehr als „Blatt auf dem Tisch“ ausgeschnitten.
- Meldung 2026-0009: Fertige Grafiken und Bildschirmfotos (PNG, GIF, WebP, BMP mit glatten Farbflächen) werden nicht mehr wie Scans aufbereitet, die Farben bleiben.
- Kompatibilität (Mindestbasis Safari/iOS 15.4, Firefox 115 ESR, Chrome 109): Regex-Lookbehind ersetzt – auf Safari unter 16.4 luden js/slides.js und js/textpdf.js sonst gar nicht (keine Word-/PowerPoint-Umwandlung); Ausweichwege für AbortSignal.timeout (Safari < 16) und DecompressionStream (Safari < 16.4: Office-Dateien und CJK-Schrift mit pako); Tastatur-Fokusrahmen ohne color-mix() sichtbar (Safari < 16.2, Chrome < 111).
- Neuer Test tests/kompatibilitaet.test.js (Sprachmittel und Schnittstellen jenseits der Mindestbasis, Word-Datei ohne DecompressionStream) im Test-Gate; tests/imaging.test.js um Bildseite und digitale Grafik erweitert.

### Punkt-, Netz- und Kombinationsdiagramme (app-v355)
- Word (.docx), OpenDocument (.odt, .odp) und PowerPoint (.pptx): Punktdiagramme (XY, mit oder ohne Verbindungslinie), Netzdiagramme (mit Linien, Markierungen oder gefüllt) und Kombinationen aus Säulen, Linien und Flächen werden jetzt gezeichnet statt als Hinweis „[Diagramm: Titel]“ zu erscheinen. Reihen auf der zweiten Größenachse bekommen rechts eine eigene Skala, auch im Prozentformat.
- OpenDocument: Reihen werden über ihre Zellbereiche gelesen (x-Werte einer Punktreihe in chart:domain), nicht mehr nur Spalte für Spalte.
- Weiterhin nur als Hinweis: Blasen-, Kurs- und Oberflächendiagramme.
- Gemessen: Bericht mit Kombi-, Punkt- und Netzdiagramm als .docx und (mit LibreOffice gespeichert) als .odt – gleiche Werte, Achsen und Farben; LibreOffice selbst lässt in dieser Datei die Säulen weg.
- tests/word-diagramm.test.js um drei Tests erweitert (tests/office-korpus/diagramm/word-kombi.docx, odt-kombi.odt).

### Diagramme in OpenDocument-Text (.odt) und Hinweis in alten Word-Dateien (app-v354)
- .odt-Dateien (LibreOffice Writer): Diagramme kamen bisher nur als „[Bild]“ an (das Ersatzbild ist kein PNG/JPEG). Jetzt zeichnet PDFMy sie aus der eingebetteten Datentabelle wie bei Impress – Säulen, Balken, Linie, Fläche, Kreis, Ring; andere Arten mit Titel als Hinweis.
- Alte Word-Dateien (.doc): Eingebettete Diagramme (MS Graph, Excel-Diagramm, LibreOffice-Diagramm im ObjectPool) fehlten still. Jetzt steht an ihrer Stelle der Hinweis „[Diagramm]“; liegt ein lesbares Vorschaubild bei, wird es gezeigt.
- Gemessen: derselbe Jahresbericht als .docx, .odt und .doc – .odt mit denselben Werten wie .docx, .doc mit drei Hinweisen an den richtigen Stellen; .doc-Korpus ohne falsche Hinweise.
- tests/word-diagramm.test.js erweitert (tests/office-korpus/diagramm).

### Diagramme in Word-Dateien (app-v353)
- Diagramme in .docx-Dateien (Jahresbericht, Vereinsstatistik, Angebot) fehlten im PDF bisher ganz. Jetzt zeichnet PDFMy Säulen-, Balken-, Linien-, Flächen-, Kreis- und Ringdiagramme aus den im Dokument gespeicherten Werten – als Vektorgrafik (scharf beim Vergrößern und Drucken), in der Größe aus Word und in den Designfarben des Dokuments (theme1.xml, mit Helligkeitsstufen) bzw. den eigenen Farben einzelner Reihen und Kreisstücke.
- Andere Diagrammarten (z. B. Netz, Punkt) erscheinen als sichtbarer Hinweis „[Diagramm: Titel]“ statt still zu fehlen.
- Derselbe Zeichner wie bei PowerPoint (js/slides.js drawChart, jetzt eigenständig) – PowerPoint-Ausgabe unverändert.
- Neuer Test tests/word-diagramm.test.js (tests/office-korpus/diagramm/word-diagramm.docx); im Browser geprüft.

### Alte Word-Dateien (.doc): Textfelder und mehrspaltiger Satz (app-v352)
- Textfelder aus .doc-Dateien (Infokästen, Termine, Kontaktblöcke) gehen nicht mehr verloren: Ihr Inhalt steht wie bei .docx direkt hinter dem Absatz, an dem das Textfeld verankert ist.
- Mehrspaltiger Satz (Vereinszeitung, Gemeindebrief, Flyer) wird je Abschnitt übernommen – Spaltenzahl und Spaltenabstand wie im Original.
- Abschnittswechsel „fortlaufend“ beginnt jetzt keine neue Seite mehr – das galt auch für .docx: Dort wurde die Art des Wechsels bisher dem falschen Abschnitt zugeordnet (Word speichert sie beim Abschnitt, der damit beginnt). Ein Absatz, der nur den Abschnittswechsel trägt, erzeugt keine Leerzeile mehr.
- Gemessen: zwei Testdokumente (Textfelder + fortlaufender Wechsel auf zwei Spalten; Seitenwechsel auf drei Spalten) als .doc und .docx – gleiche Bausteine, Spalten und Umbrüche; alle bisherigen Korpusdateien unverändert.
- tests/doc97.test.js erweitert (tests/office-korpus/doc97/13-textfeld, 14-abschnitt).

### Alte Word-Dateien (.doc): Fuß- und Endnoten (app-v351)
- Fuß- und Endnoten aus .doc-Dateien (Word 97–2003) kommen jetzt wie bei .docx an: hochgestellte Nummer an der Verweisstelle, die Notentexte am Ende unter „Fußnoten“ bzw. „Endnoten“ – wichtig für Schriftsätze, Gutachten und Abschlussarbeiten. Bisher fehlten sie ganz.
- Gemessen: Testdokument mit zwei Fußnoten und einer Endnote, als .doc und .docx gespeichert – gleiche Bausteine und gleicher Wortlaut; die 10 Korpusdateien unverändert; Robustheitstest mit beschädigten Dateien ohne technischen Fehler.
- tests/doc97.test.js erweitert (tests/office-korpus/doc97/12-fussnoten).

### Hilfe-Center: 27 bebilderte Anleitungen, „Wenn es nicht klappt“ (app-v350)
- 9 neue Anleitungen mit Bildschirmfoto und Klick-Nummern: Suchen und ersetzen, Stempel setzen, PDF aufteilen, Drucken, Teilen und per E-Mail senden, Zur Unterschrift senden, Spendenquittung ausstellen, Anlagen für Gericht und Behörde, Datenschutz selbst prüfen (Deutsch und Englisch, aus der echten App erzeugt).
- Genauere Erklärungen: Öffnen, Scannen, Unterschreiben, Speichern und Briefe ablegen haben jetzt einen aufklappbaren Abschnitt „Wenn es nicht klappt“ mit den häufigsten Stolpersteinen und ihrer Lösung (gegen den Programmcode geprüft).
- Neue Themengruppe „Kanzlei, Behörde, Datenschutz“; „Speichern, drucken, teilen“ zusammengefasst – 7 Gruppen.
- tests/hilfe-center.test.js prüft jetzt mindestens 27 Anleitungen und die Fehlerhilfe.

## 2026-11-26

### Alte Word-Dateien (.doc, Word 97–2003) mit Formatierung wie .docx (app-v349)
- Bisher übernahm PDFMy aus .doc nur Text und Tabellen. Jetzt liest js/office.js auch die Formatierung (MS-DOC): Überschriften aus Formatvorlage bzw. Gliederungsebene, Aufzählungen und nummerierte Listen mit Nummernformat, fett und kursiv (auch mitten im Satz), Ausrichtung, Seitenumbruch vor Absatz, Bilder im Text und frei platzierte Bilder (auch mehrfach verwendete aus dem Bildspeicher), Kopf- und Fußzeile mit Seitenzahl, Seitenformat und Ränder sowie die Hauptschrift – damit greift die laufweitengleiche Schrift (app-v345) auch bei .doc.
- Gemessen: die 10 Word-Dokumente des Office-Korpus als „MS Word 97“ gespeichert. Vorher fehlten 54 Überschriften, 37 Listenpunkte, Fettdruck, 2 Bilder und die Schrift; jetzt stimmen Bausteine, Wortlaut, Schrift und Seitenzahl mit der .docx-Fassung überein.
- Beschädigte .doc-Dateien melden „Die Word-Datei ist beschädigt“ statt eines technischen Fehlers; leicht beschädigte öffnen weiter.
- tests/doc97.test.js mit tests/office-korpus/doc97 (11 Dateien) als Test-Gate.

### Texterkennung: Störpunkte bei Fax und Staub werden ausgeblendet (app-v348)
- Kleine schwarze Punkte auf Schwarzweiß-Seiten (Fax-Leitungsstörungen, Staub auf dem Vorlagenglas) entfernt PDFMy jetzt in der Arbeitskopie für die Texterkennung (js/imaging.js `despeckle`); das Seitenbild bleibt unverändert. Ein Fleck gilt nur als Störung, wenn er klein ist und in seiner Zeile im Umkreis keine Schrift steht – i- und Umlaut-Punkte, Satzpunkte, Kommas, Trennpunkte „·“ und Bruchstücke schwacher Buchstaben bleiben. Andere Flecken schützen einen Fleck nicht (Störpunkte kommen in Gruppen). Graustufen-Seiten und körnige Fotos bleiben unberührt.
- Gemessen im echten App-Weg mit den 6 Korpusbriefen als Fax: gestörte Faxe (1500 Punkte, 120 Kleckse, 20 Striche je Seite) 28 % → 5,8 % (fein) bzw. 6,0 % (normal) Zeichenfehler; saubere Faxe 2,1 % → 1,8 % (fein) bzw. 2,9 % → 2,6 % (normal), keine Seite schlechter; 300-dpi-Korpus unverändert 0,40 %. Rechenzeit rund 0,2 s je 300-dpi-Seite.
- Neues Test-Gate: tests/ocr-korpus/fax-gestoert (6 Seiten) in tests/ocr.test.js, dazu ein Test, dass i-Punkte, Satz- und Trennpunkte bleiben und Graustufen-Seiten unberührt sind. tools/ocr-mess.js misst auf Wunsch einen anderen Bildordner.

## 2026-11-25

### Hilfe: Knopf „Nach oben“ (app-v347)
- Auf der Hilfe-Seite erscheint unten rechts ein Knopf „Nach oben“, sobald man eine Bildschirmhöhe weit gescrollt hat. Er springt zurück zur Suche und zu den Themen-Kacheln, der Cursor steht gleich im Suchfeld. Bei „Bewegung reduzieren“ ohne Animation, beim Drucken ausgeblendet. Test: tests/hilfe-center.test.js.

## 2026-11-24

### Hilfe-Center: 18 bebilderte Schritt-für-Schritt-Anleitungen in sechs Themen (app-v346)
- Die Hilfe-Seite beginnt jetzt mit einem Hilfe-Center: Kacheln nach Themen (Erste Schritte, Scannen und Post, Bearbeiten, Speichern und umwandeln, Unterschreiben und Rechnungen, Für Vereine), jede führt zu einer Anleitung mit Bildschirmfoto, roten Klick-Nummern und nummerierten Schritten.
- Neu bebildert (11): Einmal einrichten, Briefe ablegen, Scan gerade ausrichten, Frist berechnen, Seiten ordnen, Bilder/Grafiken/Text verschieben, Schwärzen, Speichern (PDF/A, Word, kleiner), Word und Excel in PDF, Mit Passwort schützen, E-Rechnung schreiben. Bisher 7.
- Die Bilder entstehen automatisch aus der echten App (Deutsch und Englisch, fiktive Beispieldokumente); die Sofortsuche der Hilfe findet auch die Schritte der Anleitungen.
- tests/hilfe-center.test.js: jede Kachel führt zu einer Anleitung, jedes Bild liegt in Deutsch und Englisch vor, die Bildmaße im HTML stimmen mit der Datei überein, Verweise zeigen auf vorhandene Abschnitte.

### Word und Excel in PDF: gemessen gegen LibreOffice – Seiten wie im Original, Excel-Zahlen wie in Excel (app-v345)
- Neuer Messkorpus (tests/office-korpus): 10 Word-Dokumente (Brief, Angebot, Bericht, Protokoll, Rechnung, Lebenslauf, Vertrag, Newsletter mit Bildern, Formular, Sonderzeichen) und 3 Excel-Mappen, umgewandelt mit PDFMy und mit LibreOffice als Referenz. Ergebnis vorher: alle Wörter kommen an, aber 2 von 13 Seitenzahlen wichen ab, und Excel zeigte im Standardformat Tausenderpunkte („1.222“ statt „1222“).
- Word: PDFMy erkennt die Hauptschrift des Dokuments (Standard-Absatz, direkte Formatierung, Designschrift) und setzt bei Arial, Times New Roman, Calibri, Cambria und Courier eine gleich breite freie Schrift ein (Liberation, Caladea, PDFMy Sans C) – Zeilen- und Seitenumbrüche wie im Original. Zeichen, die dieser Schrift fehlen (z. B. ☐ ☑), kommen aus DejaVu statt als „?“.
- Excel und LibreOffice Calc: Tausendertrennung nur, wenn das Zahlenformat sie vorsieht (#,##0 …), wie in Excel.
- Ergebnis jetzt: 12 von 13 Seitenzahlen wie LibreOffice (die breite Excel-Tabelle passt bei PDFMy quer auf eine Seite statt auf zwei), Wörter vollständig; bei Excel zeigt PDFMy lange Zellinhalte vollständig, LibreOffice schneidet sie ab.
- tests/office-korpus.test.js (Seitenzahl gegen die Referenz, Schrifterkennung, Ersatzschrift, Excel-Format) als Test-Gate.

### Neu: „Gerade ausrichten“ – Scan um einen beliebigen Winkel drehen, automatische Begradigung zurücknehmen (app-v344)
- Werkzeug neben „Zuschneiden“: Vorschau mit Hilfslinien, Regler von −10° bis +10° (Pfeiltasten: 0,1°-Schritte), „Automatisch“ (nach den Textzeilen) und „Wie gescannt“ (nimmt die automatische Begradigung zurück). Danach wird die Seite neu erkannt; die Lage gilt als vom Nutzer bestimmt und wird nicht automatisch weitergedreht.
- Anlass: Meldungen 2026-0005/0007 – bei einer Urkunde sitzt der Druck minimal schräg zum Heftrand; PDFMy richtet nach der Schrift aus, wer am Rand ausrichten möchte, kann das jetzt selbst. Vorbild: Adobe Scan, PDF24 (Feindrehung); bisher gab es in PDFMy nur 90°-Schritte.
- tests/schraeglage.test.js; Durchlauf in der App (2,5° automatisch begradigt → „Wie gescannt“ → exakt zurück; „Automatisch“ → wieder gerade).

### Behoben (Meldung 2026-0008): „−1 Seite(n) importiert“ beim Löschen während eines Scans; lange Ausrichtungsprüfung bei Tabellenseiten (app-v343)
- Wurde während des Einlesens eines Scans eine Seite gelöscht, zählte PDFMy die Seiten über die Differenz der Seitenzahl: „−1 Seite(n) importiert“, und bei gleichbleibender Anzahl bekam die neue Seite keine Texterkennung. Jetzt zählen die neuen Seiten selbst.
- Aufrechte Seiten mit Tabellenlinien (die Linien täuschen „quer“ vor) wurden in fremder Schrift über eine Minute in allen Lagen und Schriften geprüft. Liest die Seite aufrecht schon gut, endet die Prüfung jetzt sofort.
- tests/schraeglage.test.js; Durchlauf in der App mit Urkunden, russischen Tabellenseiten und Testbriefen (alle richtig).

### Behoben (Meldung 2026-0007): Blasse Urkunde im Querformat wurde nicht gedreht; seltene Programmteile werden nachgeladen (app-v342)
- Die Prüfung „quer?“ aus v341 erkannte die Lage, drehte aber nicht: Bei blasser Schrift auf Ornamentgrund erreicht die Texterkennung auch in der richtigen Lage keine 60 % Sicherheit, und quer liegendes Rauschen bekommt 40–50 %. Jetzt entscheidet bei quer liegenden Seiten die Zahl echter Wörter (mindestens 4 Buchstaben mit Vokal): quer fast keine, in den Querlagen dutzende; welche der beiden Querlagen richtig ist, entscheidet Sicherheit plus Wortzahl. Geprüft mit den drei gemeldeten Urkundenseiten (alle richtig herum) und Testbriefen (aufrecht nicht gedreht, quer gedreht).
- Schnellerer Start: 13 selten genutzte Programmteile (Vereinswerkzeuge, Office/PowerPoint öffnen, Vorabprüfung, Fragen an die Ablage, Bilder und Grafiken bearbeiten, E-Rechnung schreiben – ≈ 125 KB komprimiert) lädt pdfmy.de erst, wenn die Seite bedienbar ist und der Browser Zeit hat, oder sofort beim ersten Klick auf eine dieser Funktionen. Offline unverändert (Service Worker).
- tests/schraeglage.test.js (Wortzählung, Entscheidungsregel mit den Messwerten der Meldung), tests/spaet-laden.test.js.

### Behoben (Meldung 2026-0005): Gerade aufgelegtes Blatt wurde schief „gerade gerichtet“, quer liegende Seite in kyrillischer Schrift nicht gedreht (app-v341)
- Eine russische Urkunde im Querformat, gerade auf dem Glas, kam um rund 3–4° schief und quer im PDF an. Zwei Ursachen: (1) Das Geraderichten suchte nur waagerechte Textzeilen und nahm den „besten“ Winkel auch dann, wenn er kaum besser passte – bei senkrechten Zeilen, Zierrand und Siegel ein Zufallswert. (2) Die Prüfung „quer oder auf dem Kopf?“ las nur mit dem Modell der Dokumentsprache (Deutsch) und fand bei kyrillischem Text in keiner Lage etwas.
- Jetzt: Schräglage nach dem Verfahren von Postl, für waagerechte und senkrechte Zeilen; gedreht wird nur, wenn linke und rechte Blatthälfte denselben Winkel ergeben. Liegen die Zeilen senkrecht, prüft PDFMy zuerst ±90° und – wenn die Dokumentsprache nichts liest – zusätzlich mit Kyrillisch und Griechisch.
- Gemessen im Browser: Testbriefe gekippt um 0/±0,5/1/2/−3° und quer – Winkel wie vorher exakt; der gemeldete Scan bekommt keine Drehung mehr; eine russische Seite im Querformat wird gedreht und mit 95 % Sicherheit gelesen. Nebenbefund: bei Briefen mit sehr kleinen Winkeln (±0,5°) unterbleibt die Korrektur manchmal – unsichtbar klein, dafür keine Fehldrehungen.
- tests/schraeglage.test.js; Hilfe ergänzt.

## 2026-11-23

### pdfmy Scan 1.24.0 (Windows) und 1.14.0 (Mac, Linux): leerer Einzug bei Netzwerk-Scannern richtig gemeldet (Meldung 2026-0002, app-v340)
- Brother-Geräte (hier MFC-9142CDN) lehnen über WSD einen Einzugs-Auftrag mit „ServerErrorNotAcceptingJobs“ ab, wenn der Einzug leer ist oder das Gerät belegt ist. pdfmy Scan zeigte dann den Hinweis für Kyocera und Ricoh („WSD-Scan am Bedienfeld starten“) und wiederholte sechsmal mit je 2 Sekunden Pause.
- Jetzt: Wird nur der Einzug abgelehnt, heißt es „Im Einzug liegt offenbar kein Papier … oder das Gerät ist gerade belegt“, nach höchstens vier statt sechs Versuchen; bei „Automatisch“ geht es wie bisher weiter zum Glas. Der Kyocera-Hinweis bleibt für Ablehnungen am Glas.
- Windows-Treiber (WIA, eine gemeinsame Quelle für Glas und Einzug): zusätzlicher Versuch mit einer Seite je Abruf an der Quelle, nachdem der Brother-Treiber „Seiten = 0“ als ungültig abgelehnt hatte (am Gerät noch zu bestätigen).
- Gleiche Unterscheidung im Quelltext der Android-App (noch nicht veröffentlicht; hier ohne Java nicht übersetzt). Geräteliste: Hinweis ergänzt.
- tests/wsd-einzug.test.js: echte pdfmy-Scan.exe (neuer Prüfschalter --wsd-test) gegen einen nachgebildeten WSD-Scanner – leerer Einzug, automatisch zum Glas, Normalfall.

### Behoben (Meldung 2026-0002): Zweiter Scan während eines laufenden, „Es läuft bereits ein Scan“ als Fehler (app-v339)
- Ein Netzwerk-Scanner ohne Treiber (WSD, hier Brother MFC-9142CDN) brauchte für den Einzug über 30 Sekunden; in der Zwischenzeit ließ die App einen zweiten Scan starten, pdfmy Scan lehnte ihn ab und die App zeigte das als Fehler mit Fehlerbericht.
- Jetzt: Läuft noch ein Scan, startet die App keinen zweiten, sondern sagt, dass der Scanner noch arbeitet. Lehnt pdfmy Scan trotzdem ab (z. B. Scan aus einem anderen Fenster), kommt ein verständlicher Hinweis statt des Fehlerdialogs. Kommt nach 15 Sekunden noch keine Seite, zeigt die Statuszeile, dass der Scanner noch einzieht.
- tests/scan-laeuft.test.js; Durchlauf in der App (laufender Scan, Ablehnung durch pdfmy Scan nachgestellt).
- Noch offen aus derselben Meldung (pdfmy Scan, Windows-Treiber): Der WIA-Treiber des Brother MFC-9142CDN meldet „Papier im Einzug“, liefert beim Abruf aber „Einzug leer“; ein TWAIN-Treiber von Brother ist nicht installiert. Wird mit dem Gerät geprüft (siehe docs/Rueckmeldungen.md).

### Schnellerer Erstbesuch auf dem Handy: Dialoge erst nach dem ersten Bild aufbauen (app-v338)
- Messung des Erstbesuchs auf pdfmy.de mit Handy-Drosselung wie Lighthouse (150 ms Latenz, 1,6 Mbit/s, CPU vierfach verlangsamt), in der Seite selbst gemessen (scratchpad-Werkzeug, Median aus 5 Durchläufen): Die rund 70 Dialoge (≈ 130 KB HTML) wurden vor dem ersten Bild als Elemente mit Stilen aufgebaut.
- Jetzt liefert pdfmy.de sie als HTML-Vorlagen aus; js/laden.js setzt sie an derselben Stelle ein, unmittelbar bevor die Programmteile starten. Übersetzung und Programm finden sie wie vorher. Ergebnis (Median): erster Inhalt 4,8 → 3,9 s, größtes Element 6,8 → 5,6 s, Seite geparst 12,3 → 10,4 s, bedienbar 21,0 → 18,6 s.
- tests/dialogvorlagen.test.js, tests/seo.test.js (Reihenfolge: Dialoge vor dem ersten Skript).

### EU-Vertrauensliste nur mit geprüften Signaturen (app-v337)
- Beim Erstellen des Schnappschusses (tools/eutl.js, läuft beim Veröffentlichen wöchentlich) werden jetzt die XML-Signaturen geprüft: die Liste der Listen der EU-Kommission gegen verankerte Zertifikate (tools/eutl-anker.json, mit automatischem Zertifikatswechsel), jede Länderliste gegen das Zertifikat, das die EU-Liste für dieses Land nennt, und immer über das ganze Dokument (Schutz vor „Signature Wrapping“). Eine veränderte oder falsch signierte Liste wird nicht übernommen.
- Prüfung mit .NET SignedXml (tools/xmlsig.ps1, in Windows enthalten), ergänzt um ECDSA und RSA-PSS, die einige Länder verwenden (u. a. Deutschland, Griechenland, Ungarn, Slowenien). Ergebnis am 23.11.2026: 31 Länder, 1.869 Dienste, alle Signaturen gültig.
- Schützt die Anzeige „qualifiziert“ bzw. „QES“ (v336) gegen eine manipulierte Liste. tests/eutl.test.js (Regel, Zertifikate aus der LOTL, echte Prüfung mit signierter Testliste und Gegenprobe).

### Signaturprüfung: Art der Signatur nach eIDAS – QES, qualifiziertes Siegel, fortgeschritten (app-v336)
- Die Signaturdetails und die Leiste nennen jetzt die Art: „Qualifizierte elektronische Signatur (QES)“ (qualifiziertes Zertifikat, Schlüssel in einer qualifizierten Signaturerstellungseinheit, Aussteller zum Signaturzeitpunkt für Signaturen in der EU-Vertrauensliste), „Qualifiziertes elektronisches Siegel“, „Fortgeschrittene Signatur mit qualifiziertem Zertifikat“ oder „Fortgeschrittene elektronische Signatur“ – mit Hinweis, was davon die gesetzliche Schriftform ersetzt.
- Ausgewertet werden die eIDAS-Kennzeichen im Zertifikat (QCStatements nach ETSI EN 319 412-5: QcCompliance, QcSSCD, QcType; Zertifikatsrichtlinien QCP-n/-l/-qscd nach EN 319 411-2) und die Verwendung des Dienstes in der EU-Vertrauensliste (Signatur/Siegel). Ohne geladene Liste wird nie „qualifiziert“ angezeigt.
- tests/qscd.test.js (Testzertifikate mit allen Kennzeichen-Kombinationen); Durchlauf in der App.

### Text als Objekt: Textabschnitte verschieben, skalieren, umfärben, löschen (app-v335)
- „Bilder und Grafiken bearbeiten“ bietet jetzt auch Textabschnitte an (grün umrandet): eine Adresse, Überschrift oder ein Stempeltext lässt sich an eine andere Stelle ziehen, vergrößern, verkleinern, umfärben oder löschen – wie das Objektwerkzeug in Acrobat Pro. Den Wortlaut ändert weiterhin „Text ändern“.
- Text bleibt echter Text (durchsuchbar, kopierbar, Schrift unverändert); geändert wird nur der gewählte Abschnitt. Der Umriss wird aus den Zeichenbreiten der Schrift berechnet (Textlauf nach ISO 32000-1 9.4).
- Unsichtbarer Text der Texterkennung über Scans wird nicht angeboten – sonst passte er nicht mehr zum Bild. Abschnitte, die fast die ganze Seite füllen, nur über die Liste. Fälschungsschutz wie bei Bildern und Grafiken.
- tests/pdftext-objekt.test.js; Durchlauf in der App (Text verschoben und umgefärbt, danach weiter auslesbar).

## 2026-11-22

### Grafiken umfärben (app-v334)
- „Bilder und Grafiken bearbeiten“: Neues Feld „Farbe“ für gewählte Grafiken – z. B. ein Logo in die Hausfarbe oder Schwarz für den Druck. Alle Füll- und Linienfarben der Grafik werden zur gewählten Farbe, weiße Flächen darin bleiben weiß (ausgesparte Formen im Logo). Zusammen mit Verschieben und Skalieren, rückgängig wie jede Änderung.
- Technisch: Farbangaben im Objekt werden zu Geräte-RGB; Farbraum-Wechsel und Muster im Objekt werden durch die neue Farbe ersetzt; der übrige Seiteninhalt bleibt Byte für Byte gleich. tests/pdfgrafik.test.js; Durchlauf in der App.

### Vektorgrafiken bearbeiten: Logos, Formen und Linien verschieben, skalieren, löschen (app-v333)
- „Mehr → Bilder und Grafiken bearbeiten …“ (bisher „Bilder bearbeiten“): Neben Fotos sind jetzt auch Vektorgrafiken wählbar – Logos, Kästen, Kreise, Diagramme und Linien (lila umrandet). Verschieben, an der Ecke vergrößern/verkleinern, löschen, rückgängig; mit der Tastatur wie bei Bildern.
- Ein Logo aus mehreren Teilen ist eine Grafik (zusammenhängender Grafik-Block ohne Text); Tabellenlinien sind einzeln wählbar. Ein Klick wählt das kleinste Objekt an der Stelle; Hintergründe über die ganze Seite nur über die Liste. Bei sehr vielen Linien (Pläne, große Tabellen) werden nur die gewählten umrandet.
- Geändert wird nur das gewählte Objekt im Seiteninhalt; Text, Schriften und alle anderen Inhalte bleiben Byte für Byte gleich, die Seite wird nicht gerastert. Auch Grafiken in Formular-XObjects (z. B. PDFs aus Word und Druckertreibern) – geändert wird eine Kopie nur für diesen Aufruf. Beschneidungspfade und Markierungen der Barrierefreiheit bleiben unangetastet.
- Fälschungsschutz wie bei Bildern: keine Änderung in Urkunden, Bescheiden und Belegen, bei signierten PDFs vorher eine Warnung.
- tests/pdfgrafik.test.js; Durchlauf in der App (Kreis verschoben, Linie gelöscht, Text unverändert).

### Webseiten vollständig übersetzt: Firmen-, Scanner-, Erweiterungs- und Werkzeugseiten (app-v332)
- Systematische Prüfung aller Webseiten auf nicht übersetzte Texte: Auf „PDFMy in Firmen verteilen“ (Abschnitt eigener Server), der Scanner-Seite, der Erweiterungsseite und sieben Werkzeugseiten standen noch rund 50 Texte nur auf Deutsch – jetzt in allen 40 Sprachen.
- Versionsnummern, Paketnamen und Paketgröße im Abschnitt „eigener Server“ sind im Wörterbuch Platzhalter; eine neue Fassung macht die Übersetzungen nicht mehr ungültig. tests/i18n-wechselwerte.test.js.

### Stundennachweis für Übungsleiter, Datenschutzerklärung vollständig übersetzt (app-v331)
- „Mehr → Vereinsvorlagen …“: neuer „Stundennachweis für Übungsleiter“ – ausfüllbar mit 18 Zeilen (Datum, von, bis, Stunden, Inhalt, Teilnehmer), Summe, Satz und Betrag, Unterschrift von Übungsleiter/in und Abteilungsleitung. Für die Abrechnung der Aufwandsentschädigung und für Zuschussanträge; Muster, eine Seite, keine Skripte.
- Datenschutzerklärung: Abschnitt 6e (Browser-Erweiterung, Add-ins für Microsoft 365, Thunderbird, LibreOffice, Nextcloud, ONLYOFFICE) war in den anderen Sprachen noch deutsch – jetzt in allen 40 Sprachen übersetzt.
- tests/vereinsvorlagen.test.js.

### Zuwendungsbestätigungen: Spenden aus dem Kontoauszug (app-v330)
- „Mehr → Zuwendungsbestätigung …“ hat „Spenden aus dem Kontoauszug …“: findet die Spenden eines Jahres im Export des Online-Bankings (CSV oder CAMT) – Mitgliedsbeiträge, Rechnungen und Rückbuchungen zählen nicht –, fasst sie je Spender zusammen (an der IBAN, auch bei unterschiedlicher Schreibweise des Namens) und speichert die Spenderliste zum Prüfen. Mit der Mitgliederliste zusammen gewählt, stehen die Anschriften schon drin.
- Die Serie überspringt Spender ohne Anschrift und nennt sie, statt eine unvollständige Bestätigung zu erzeugen.
- tests/zuwendung.test.js; Ablauf in der App geprüft.

### Meldungen direkt senden – mit Danke und Stand in der App (app-v329)
- „Problem melden“ hat jetzt „Direkt senden“: Der Bericht (wie in der Vorschau, ohne Dokumente) geht ohne Mailprogramm an pdfmy.de. Sofort erscheint „Danke für Ihre Unterstützung!“ mit Meldungsnummer. Unter „Meine Meldungen“ steht der Stand (angekommen, in Arbeit, erledigt in Version …); beim Start sagt PDFMy Bescheid, wenn eine eigene Meldung erledigt ist. Mit freiwilliger E-Mail-Adresse kommen Eingangsbestätigung und Erledigt-Nachricht zusätzlich per Mail.
- Auf pdfmy.de: Empfänger melden.php – Ablage ohne IP-Adresse im gesperrten Ordner, Begrenzung gegen Missbrauch, Abholen und Stand nur mit Betreiberschlüssel (tools/meldungen.js); erledigte Meldungen werden nach 90 Tagen bis auf den Stand gelöscht. Datenschutzerklärung ergänzt.
- Klappt das Senden nicht (offline, eigener Server), bleibt der Weg über das Mailprogramm. tests/melden.test.js; Ablauf in der App mit lokalem Empfänger geprüft.

### Fehlerberichte und Vorschläge gehen nicht mehr verloren (app-v328)
- Nach „Problem melden“ fragt PDFMy nach, ob der Bericht wirklich rausgegangen ist, und hebt ihn bis zur Bestätigung auf dem Gerät auf (höchstens 14 Tage). Beim nächsten Start erinnert PDFMy einmal an unbestätigte Berichte.
- Öffnet sich kein Mailprogramm (z. B. bei Webmail), bietet der Dialog andere Wege an: in Gmail oder Outlook im Browser öffnen (mit Empfänger, Betreff und Text), Text kopieren, als Datei speichern.
- Weiter kein Meldeserver: gesendet wird nur aus dem eigenen Mailkonto des Nutzers. tests/fehlerbericht.test.js; Ablauf in der App geprüft.

### Beiträge per Überweisung: Beitragsrechnung mit GiroCode und Zahlungsabgleich (app-v327)
- Neu „Mehr → Beiträge per Überweisung …“: je Mitglied eine Beitragsrechnung mit GiroCode (Banking-App scannt Empfänger, Betrag und Verwendungszweck) und Zahlungsreferenz aus Kürzel und Mitgliedsnummer (z. B. B27-17); Anschriftfeld nach DIN 5008, wenn die Liste Straße, PLZ und Ort hat.
- „Kontoauszug abgleichen …“ (CSV oder CAMT): bezahlt, teilweise, offen – erkannt an der Referenz, sonst am Namen (auch MUELLER statt Müller), Teilzahlungen addiert, bei gleichen Namen wird nicht geraten. Übersicht für die Kasse (PDF), Excel-Liste der Offenen und auf Wunsch Zahlungserinnerungen mit dem offenen Betrag und neuem GiroCode.
- js/beitrag.js, tests/beitrag.test.js; GiroCode im Browser ausgelesen, Ablauf in der App geprüft, Seiten als Bild kontrolliert.

## 2026-11-21

### SEPA-Beitragseinzug mit Vorabankündigung je Mitglied (app-v326)
- „Mehr → SEPA-Lastschrift für Beiträge …“ erstellt jetzt neben der Bankdatei die vorgeschriebene Vorabankündigung: je Mitglied ein Schreiben mit Betrag, Fälligkeitstag, Verwendungszweck, Mandatsreferenz und Gläubiger-ID, mit Anschriftfeld (DIN 5008), wenn die Mitgliederliste Straße, PLZ und Ort enthält. Die IBAN steht nur gekürzt darin (z. B. DE02 **** 2051), Namen in der richtigen Schreibweise (in der Bankdatei weiter im SEPA-Zeichensatz).
- Fristprüfung: PDFMy sagt, ob das Fälligkeitsdatum für die Vorabankündigung per Brief (drei Werktage Laufzeit + 14 Tage) noch reicht oder nur noch per E-Mail; der Datumsvorschlag berücksichtigt die Briefpost. Optional „Rückfragen an“ für Kassenwart oder Geschäftsstelle.
- tests/sepalastschrift.test.js; Durchlauf in der App, Schreiben als Bild geprüft.

### Anzeige „Caller ID“ mit neuem Namen (app-v325)
- Die Anzeige für die Anruferkennung heißt jetzt „Caller ID“ statt „Haus iT Caller ID“ und verlinkt auf caller-id.app statt hausit-portal.de; Datenschutzhinweis entsprechend. Übersetzungen in allen Sprachen übernommen (nur Name und Adresse ersetzt).

### Android: Teilen an PDFMy aus anderen Apps (app-v324)
- Fehlerbericht vom 20.11.2026 (Android 10, Chrome): „Teilen → PDFMy“ meldete „Es wurde keine Datei übergeben“. Der Schutz gegen Formulare fremder Webseiten wies jede Herkunft außer pdfmy.de ab – auch die einer Android-App (android-app://…). Jetzt wird nur eine fremde http(s)-Webseite abgewiesen.
- Kommt keine Datei an, sagt PDFMy jetzt den Grund: Link oder Text statt Datei geteilt, leere Übergabe oder fremde Seite – mit Hinweis, was zu tun ist. Der Grund (nur welche Felder ankamen, keine Inhalte) steht im Protokoll und damit im nächsten Fehlerbericht.
- tests/teilen.test.js: echter Service Worker mit nachgebildeten Übergaben (ohne Herkunft, App-Herkunft, eigene Seite, fremde Seite, Link, leere Datei); Gegenprobe mit dem alten Stand zeigt den Fehler.

## 2026-11-20

### Signaturfeld passend zur Person, Warnung bei Übungsleiter- und Ehrenamtspauschalen (app-v323)
- Digital signieren mit mehreren freien Signaturfeldern (z. B. Auftraggeber und Auftragnehmer): PDFMy nimmt das Feld, an dem der Name aus Ihrem Zertifikat steht – im Feldnamen oder im Text direkt daneben. So landet die Unterschrift nicht im Feld der anderen Partei; in Acrobat muss man das Feld selbst wählen. Ist es nicht eindeutig, bleibt es beim ersten freien Feld; die Meldung nennt das Feld.
- Kassenbericht: Zahlungen an Übungsleiter und Ehrenamtliche werden je Person und Jahr summiert und gegen den Freibetrag des Jahres geprüft (2026: 3.300 € bzw. 960 €; frühere Jahre mit den damaligen Werten). Warnung bei Überschreiten, bei unklarer Art über 960 € und ab 90 % des Freibetrags. Namen nur in PDFMy für den Kassenwart, im Bericht nur die Zahl der Personen.
- tests/signaturfeld.test.js, tests/kassenbericht.test.js; beides in der App durchgespielt.

### Aufwandsentschädigung für Trainer und Ehrenamtliche, Signieren in vorhandene Signaturfelder (app-v322)
- „Mehr → Vereinsvorlagen …“: neue Vorlage „Übungsleiter- bzw. Ehrenamtspauschale“ – Vereinbarung über eine Aufwandsentschädigung mit Erklärung zum Übungsleiterfreibetrag (§ 3 Nr. 26 EStG, bis 3.300 € im Jahr) bzw. zur Ehrenamtspauschale (§ 3 Nr. 26a EStG, bis 960 € im Jahr, Stand 2026), Steuer-ID, IBAN, Tätigkeit, Betrag, anderweitig genutzter Freibetrag, Hinweis auf § 27 Abs. 3 BGB, Unterschrift der engagierten Person und des Vorstands. Muster, eine Seite, ausfüllbar.
- Digital signieren: Enthält die PDF ein leeres Signaturfeld (Vertrag, Behördenformular), signiert PDFMy wie Acrobat dort hinein und setzt den Stempel „Digital signiert von …“ in das Feld; die zweite Person kommt ins nächste freie Feld, frühere Signaturen bleiben gültig. Ausgefüllte Formularfelder bleiben dabei ausfüllbar (bisher wurde die Datei beim Signieren neu aufgebaut und das Feld ging verloren).
- tests/signaturfeld.test.js, tests/vereinsvorlagen.test.js; Signieren in der App mit Zertifikat durchgespielt, Vorlage als Bild geprüft.

### Mitgliederversammlung vorbereiten, Hinweis zur Office-Umwandlung (app-v321)
- „Mehr → Mitgliederversammlung …“: ein PDF mit Einladung und Tagesordnung, Anwesenheitsliste zum Unterschreiben und ausfüllbarem Protokoll (Beginn, Ende, Versammlungsleitung, Protokollführung, Feststellungen zu Einberufung und Beschlussfähigkeit, je Tagesordnungspunkt Verlauf/Beschluss und Ja/Nein/Enthaltung, Unterschriften). Ordentliche oder außerordentliche Versammlung, Online-Teilnahme (§ 32 Abs. 2 BGB) mit Zugangsweg, Tagesordnung frei oder die üblichen zehn Punkte.
- Fristen: Aus der Einladungsfrist der Satzung rechnet PDFMy aus, bis wann die Einladung zugehen muss und wann sie spätestens per E-Mail bzw. per Brief raus muss (vier Tage Postlaufzeit, kein Sonntag), dazu den Antragsschluss; zu späte Termine werden gemeldet.
- Mit Mitgliederliste (Excel/CSV, Name bzw. Vorname/Nachname, Anschrift bzw. Straße/PLZ/Ort): je Mitglied ein Brief mit Anschrift im Fensterbereich (DIN 5008 Form B), Anwesenheitsliste mit allen Namen. Vereinsangaben aus den anderen Vereinsdialogen übernommen.
- Office-Umwandlung (Fehlerbericht vom 20.11.2026: dieselbe PowerPoint-Datei zweimal vereinfacht umgewandelt): Läuft pdfmy Scan ohne LibreOffice oder in zu alter Fassung, sagt PDFMy das einmal je Sitzung mit dem Tipp, LibreOffice (kostenlos) zu installieren. Scheitert die LibreOffice-Umwandlung, steht der Grund im Protokoll; der Fehlerbericht zeigt, ob LibreOffice bereit ist.
- js/versammlung.js, tests/versammlung.test.js; Durchlauf in der App geprüft, Seiten als Bild kontrolliert.

### Fehlerbericht: Dateinamen zuverlässig unkenntlich (app-v320)
- Behoben (Datenschutz, Fehlerbericht vom 20.11.2026): Nach einem Update-Neuladen stand der Name einer zuvor geöffneten PowerPoint-Datei dreimal im Klartext im Bericht („Importiere <Name>.pptx …“). Ursachen: Die Liste der bekannten Dateinamen ging beim Neuladen verloren, während das Protokoll erhalten bleibt; Präsentationen (.pptx, .odp) und weitere Formate fehlten in der Liste der Dateiendungen; Namen mit Komma, „&“ oder Klammern direkt nach der Uhrzeit wurden nicht erkannt.
- Jetzt: Geöffnete Dateinamen werden wie das Protokoll im Tab gemerkt (sessionStorage, nur auf dem Gerät) und überstehen ein Neuladen; Endungen für Präsentationen, Office-Vorlagen, RTF, Apple-Formate, HTML, EPUB, XPS, OFD, JSON, SVG, Kalender- und Kontaktdateien ergänzt; Protokollzeilen „Importiere …“, „… wird in PDF umgewandelt“ und „…: 24 Folie(n)“ werden auch ohne bekannten Namen erfasst.
- tests/fehlerbericht.test.js (neu) prüft das mit den Zeilen aus dem Bericht.

### Briefkopf und Logo beim Kamera-Scan (app-v319)
- Behoben (Rückmeldung: „Rechnung gescannt – der Briefkopf mit dem Firmenlogo soll mitgescannt werden“): Die Blatterkennung hielt einen randlosen farbigen Kopfbalken oder eine durchgehende Linie unter dem Briefkopf für die obere Blattkante und schnitt den Briefkopf ab. Jetzt prüft sie, ob die Seitenkanten des Blatts über eine gefundene Kante hinaus gerade weiterlaufen, und nimmt den Streifen dann mit. Eine Tischkante oberhalb des Blatts wird weiterhin nicht mitgenommen.
- Kleine Firmenlogos (unter 0,3 % der Seite) machen die Seite jetzt zur Farbseite – vorher wurde die Seite als Graustufen-Dokument aufbereitet und ein helles Logo verschwand fast. Auf Farbseiten werden farbige Flächen (Logo, Stempel, Kopfbalken) beim Entfernen der durchscheinenden Rückseite nur noch leicht aufgehellt und bleiben farbig.
- Behoben: Auf dem iPhone konnte die Live-Blatterkennung „InvalidStateError“ melden, wenn der Grafikspeicher voll war – sie legte alle 150 ms eine neue Zeichenfläche an. Jetzt werden kleine Bilder ohne Kopie gelesen und Zwischenflächen sofort freigegeben; scheitert ein einzelnes Vorschaubild doch, wird es ausgelassen.
- Hilfe: Hinweis „Briefkopf und Logo“ beim Scannen mit der Kamera, in 40 Sprachen.
- js/docdetect.js, js/imaging.js, js/camera.js; Tests in tests/docdetect.test.js und tests/imaging.test.js; Durchlauf im Browser geprüft.

### SEPA-Datei gegen das amtliche Schema geprüft (app-v318)
- Die erzeugte pain.008.001.08-Datei ist jetzt im Test gegen das amtliche ISO-20022-Schema geprüft (iso20022.org, Datei in tests/sepa-xsd/ mit SHA-256): mit und ohne BIC, Erst- und Folgelastschriften, Einzelposten, 33 Posten, überlange Namen und Verwendungszwecke, Cent-Beträge. Zusätzlich einmalig gegen das EPC-Schema für SEPA-Basislastschriften (EPC130-08) geprüft – gültig.
- Behoben: „1 Lastschriften“, „1 Zeilen“, „1 Mandatsreferenzen“ – jetzt Einzahl, in 40 Sprachen.
- Behoben: In 30 Sprachen nannte die Erfolgsmeldung einen übersetzten Dateinamen (z. B. „SEPA-Direct-Debit-….xml“), gespeichert wird aber „SEPA-Lastschrift-….xml“ – jetzt überall der echte Dateiname.

### SEPA-Lastschrift für Beiträge, Hilfe mit Bildern (app-v317)
- „Mehr → SEPA-Lastschrift für Beiträge …“: Aus der Mitgliederliste (Excel/CSV: Name bzw. Kontoinhaber, IBAN, Betrag, Mandatsreferenz, Datum des Mandats; optional BIC, Verwendungszweck, Erstlastschrift) entsteht eine SEPA-Sammellastschrift im aktuellen Format pain.008.001.08 (DFÜ-Abkommen Anlage 3; pain.008.001.02 nehmen die Banken ab November 2026 nicht mehr an) zum Hochladen im Online-Banking. Basislastschrift (CORE), Erst- und Folgelastschriften getrennt, ohne BIC „NOTPROVIDED“.
- Prüfungen: IBAN und Gläubiger-ID mit Prüfziffer, BIC, Betrag, Mandatsdatum nicht in der Zukunft, doppelte Mandatsreferenzen; Fälligkeit frühestens zwei Bankarbeitstage nach heute (TARGET-Feiertage), Hinweis auf die Vorabankündigung. Namen und Texte im SEPA-Zeichensatz (ä → ae, ş → s). Fehlende Mandatsreferenzen auf Wunsch vergeben, Liste als CSV (Formeln entschärft). Vereinsangaben aus Vereinsvorlagen/Zuwendungsbestätigung übernommen.
- Hilfe: neuer Abschnitt „Schritt für Schritt – mit Bildern“ mit Kacheln und sieben bebilderten Anleitungen (Öffnen, Scannen, Bearbeiten, Unterschreiben, Zusammenfügen, alle Funktionen, Vereine). Echte Bildschirmfotos mit roten Nummern an den Knöpfen, passend zu den nummerierten Schritten; deutsche Oberfläche für Deutsch, englische für alle anderen Sprachen; Klick vergrößert.
- Behoben: Die Meldung „… Unterschriftsstellen und …× Ort/Datum gefunden“ im Unterschrift-Menü blieb in anderen Sprachen halb deutsch (verschachtelte Teilsätze) – jetzt ganze Sätze je Fall, in 40 Sprachen.
- js/sepalastschrift.js, tests/sepalastschrift.test.js, tools/site/hilfe-bilder/; Durchlauf in der App geprüft.

### Kassenbericht für die Mitgliederversammlung (app-v316)
- „Mehr → Kassenbericht (Jahreshauptversammlung) …“: Umsatz-Export des Vereinskontos (CSV/Excel aus dem Online-Banking von Sparkasse, Volksbank, ING, DKB u. a., auch mit Vorspann, oder CAMT-XML) bzw. ein eigenes Kassenbuch (Datum, Text, Betrag oder Einnahme/Ausgabe, optional Kategorie und Bereich) wählen – PDFMy erstellt den Kassenbericht als PDF.
- Inhalt: Anfangsbestand, Einnahmen und Ausgaben nach Kategorien, Überschuss bzw. Fehlbetrag, Endbestand, Abgleich mit dem Kontostand (Abweichung wird benannt), Aufteilung auf ideellen Bereich, Vermögensverwaltung, Zweckbetrieb und wirtschaftlichen Geschäftsbetrieb mit Hinweis auf die Freigrenze nach § 64 Abs. 3 AO (50.000 € ab 2026, Steueränderungsgesetz 2025; 45.000 € 2020–2025), Unterschrift Kassenwart, Prüfvermerk der Kassenprüfer mit Entlastungsempfehlung, Buchungsliste als Anlage.
- Anfangs- und Endbestand werden aus der Saldo-Spalte übernommen, wenn die Bank sie liefert (Reihenfolge neueste oben oder unten, mit Gegenprüfung). Kategorien ohne eigene Angabe sind als Vorschlag gekennzeichnet; die Buchungsliste mit Kategorien lässt sich als Excel-Datei speichern, korrigieren und erneut wählen (Formel-Eingaben entschärft).
- js/kassenbericht.js, tests/kassenbericht.test.js; Durchlauf in der App geprüft.

### Vereinsvorlagen: Mitgliedsantrag mit SEPA-Mandat, Einwilligung Fotos, Einverständnis Fahrten (app-v315)
- „Mehr → Vereinsvorlagen …“: ausfüllbare PDF-Formulare mit Namen und Anschrift des Vereins bzw. der Einrichtung. Mitgliedsantrag mit Beiträgen zum Ankreuzen, Datenschutz-Kenntnisnahme und SEPA-Lastschriftmandat (Standardwortlaut der Deutschen Kreditwirtschaft, Gläubiger-ID mit Prüfziffer geprüft). Einwilligung zu Fotos (Website, soziale Medien, Presse, Namensnennung; Widerruf nach Art. 7 Abs. 3 DSGVO) und Einverständnis für Fahrten (Schwimmen, Freizeit ohne Aufsicht, Fahrgemeinschaft, Gesundheit, Notfallkontakt) als gekennzeichnete Muster.
- Sprechende Feldnamen (Vorname, IBAN …) – PDFMy prüft die IBAN beim Ausfüllen, und „Ausgefüllte PDFs zusammenführen“ (v313) liefert eine lesbare Excel-Liste. Unicode-Schrift für alle Namen, keine Skripte im PDF. Vereinsangaben aus der Zuwendungsbestätigung werden übernommen.
- js/vereinsvorlagen.js, tests/vereinsvorlagen.test.js (Rundlauf Vorlage → ausgefüllt → Liste); Durchlauf in der App geprüft.

### Zuwendungsbestätigung (Spendenquittung) für gemeinnützige Vereine (app-v314)
- „Mehr → Zuwendungsbestätigung (Spendenquittung) …“: Bestätigung über Geldzuwendungen/Mitgliedsbeitrag (Anlage 3) bzw. Sammelbestätigung mit Anlage (Anlage 14) nach dem BMF-Schreiben vom 07.11.2013 (BStBl I S. 1333), weiterhin gültig laut EStH 2025, Anhang 37 I. Wortlaut am amtlichen Abdruck geprüft und im Test festgeschrieben; Reihenfolge unverändert, eine A4-Seite, keine Werbung.
- Betrag in Ziffern und Buchstaben („einhunderteins Euro“, „ein Euro fünfzig Cent“), fortlaufende Nummer je Jahr, Vereinsangaben gemerkt. Freistellungsbescheid oder Feststellung nach § 60a AO; Fristprüfung nach § 63 Abs. 5 AO (5 bzw. 3 Jahre) mit sofortiger Warnung.
- Serie aus Spenderliste (Excel/CSV, Spalten werden am Namen erkannt, auch Straße/PLZ/Ort getrennt): je Person eine Einzel- oder – bei mehreren Zuwendungen – Sammelbestätigung, alles als ZIP. Unicode-Schrift (DejaVu Sans) für Namen wie Ayşe, Yılmaz, Łukasz.
- Anlass: Weihnachtsaktion für das Ehrenamt; Spendenquittungen sind eine der häufigsten Vereinsaufgaben. js/zuwendung.js, tests/zuwendung.test.js; Durchlauf in der App geprüft.

### Ausgefüllte Formulare zu einer Excel-Liste zusammenführen (app-v313)
- Anlass: Vereine, Kitas und Verbände (Weihnachtsaktion „PDFMy für das Ehrenamt“) verschicken Mitgliedsanträge, Anmeldungen und Einverständniserklärungen als PDF-Formular und bekommen viele ausgefüllte Exemplare zurück. Bisher ließ sich nur ein Exemplar als CSV speichern.
- „Formulardaten …“ → „Ausgefüllte PDFs wählen …“: beliebig viele ausgefüllte PDFs auf einmal; heraus kommt eine CSV für Excel (Semikolon, BOM): Spalte „Datei“, eine Spalte je Feld (Reihenfolge des ersten Auftretens, auch bei leicht unterschiedlichen Formularen), Kontrollkästchen als Ja/Nein, Auswahl als Text. Signaturfelder und Felder von Unterschriftsanfragen bleiben außen vor. PDFs ohne Felder (ausgedruckt und gescannt) und nicht lesbare werden genannt. Alles lokal.
- Sicherheit: Eingaben Dritter, die Excel als Formel ausführen würde (=, +, -, @ …), werden mit einem Apostroph entschärft (CSV-Injection); Telefonnummern und Zahlen bleiben unverändert.
- js/formdaten.js: readValues, collectCsv; tests/formular-ruecklauf.test.js.

### Bilder in Formular-XObjects bearbeiten (app-v312)
- „Bilder bearbeiten“ findet jetzt auch Bilder in Formular-XObjects (bis 4 Ebenen tief) – typisch für PDFs aus Word, Druckertreibern, Scannern und Briefvorlagen, die den Seiteninhalt oder den Briefkopf in ein Formular packen. Die Lage auf der Seite wird mit Formularmatrix und Aufruf verrechnet.
- Verschieben, Skalieren, Ersetzen und Löschen ändern eine Kopie des Formulars nur für diesen Aufruf; andere Seiten und Aufrufe, die dasselbe Formular nutzen, bleiben unverändert. Ressourcen der Kopie sind eigene (neues Bild beim Ersetzen landet nur dort). Der Begrenzungsrahmen (BBox) wächst mit, auch über verschachtelte Ebenen, damit ein verschobenes Bild nicht abgeschnitten wird. Schutz gegen Formulare, die sich selbst aufrufen.
- Geprüft: tests/pdfbild-formular.test.js (gemeinsames Formular auf zwei Seiten, verkleinert, zwei Ebenen tief, Bild daneben); gerendert mit pdf.js: Bild an neuer Stelle außerhalb des alten Rahmens vollständig sichtbar, alte Stelle leer.

### Langzeitprüfbare Signaturen: PAdES B-LTA (app-v311, pdfmy Scan 1.23.0 / Mac und Linux 1.13.0)
- Beim Signieren mit Zeitstempel bettet PDFMy jetzt Langzeitprüfdaten ein: Zertifikate aus Signatur und Zeitstempel, je Zertifikat die OCSP-Sperrauskunft (ersatzweise die Sperrliste aus dem Verteilpunkt, fehlende Ausstellerzertifikate über „caIssuers“), alles als /DSS (ISO 32000-2 12.8.4.3) im inkrementellen Update; darüber ein Dokumentzeitstempel. Entspricht „LTV aktiviert“ in Acrobat. Klappt der Abruf nicht, bleibt die gültige Fassung mit Zeitstempel (Hinweis).
- pdfmy Scan: neuer Endpunkt `POST /revocation` (OCSP per POST, Sperrliste per GET). Kein offener Proxy: nur http/https auf Port 80/443, nur öffentliche IP-Adressen, Weiterleitungen höchstens 3 und jede neu geprüft, Größen begrenzt; Mac/Linux legt curl per --resolve auf die geprüfte Adresse fest. `/status` meldet `revocation`.
- Prüfung: Signaturdetails zeigen „Langzeitprüfdaten (LTV) eingebettet“.
- Geprüft: OCSP-Anfragen von PDFMy werden von DigiCert und Sectigo mit „erfolgreich“ beantwortet; echter Durchlauf mit DigiCert-Zeitstempel (3 OCSP-Antworten, 5 Zertifikate, Signatur gültig, Dokumentzeitstempel deckt die ganze Datei ab). tests/ltv.test.js. Nicht geprüft: Anzeige in Acrobat Reader.

## 2026-11-19

### Signaturprüfung gegen die EU-Vertrauensliste (app-v310)
- Bei einer gültigen Signatur prüft PDFMy, ob der Aussteller des Zertifikats ein qualifizierter Zertifizierungsdienst laut EU-Vertrauensliste ist (alle EU-Staaten sowie NO, IS, LI; Stand 19.11.2026: 1.869 Dienste aus 31 Ländern). Geprüft wird kryptografisch: Die Signatur des Unterzeichner-Zertifikats (oder einer Zwischenstelle aus der Signatur) muss mit dem gelisteten Schlüssel des Dienstes stimmen – ein nachgemachter Ausstellername genügt nicht. Auch der Status zum Signaturzeitpunkt zählt (erteilt bzw. entzogen seit).
- Anzeige: Signaturleiste „Aussteller laut EU-Vertrauensliste qualifiziert (Anbieter, Land)“; in den Details mit Stand der Liste, bei qualifiziertem Zertifikat mit Hinweis „Voraussetzung für eine qualifizierte elektronische Signatur“. Nicht gelistete Aussteller werden neutral erklärt (Firmen- und Behördenzertifikate).
- `tools/eutl.js` lädt beim Veröffentlichen die Liste der Listen der EU-Kommission und die nationalen Listen (nur HTTPS von den amtlichen Adressen) und schreibt `vendor/eutl/eutl.json` (~1,3 MB); deploy.ps1 frischt sie auf, wenn sie älter als 7 Tage ist. Die App lädt die Datei nur bei einer gültigen, nicht selbst ausgestellten Signatur – keine Verbindung zu Dritten.
- Grenzen: Die XML-Signaturen der nationalen Listen werden beim Abruf nicht einzeln geprüft (Abruf über HTTPS). Ob der Schlüssel auf einer sicheren Signaturerstellungseinheit (QSCD) liegt, wird nicht ausgewertet – deshalb „Voraussetzung für“ statt „ist“ eine QES. Langzeitprüfdaten (PAdES B-LT) folgen getrennt.
- Behoben: In app-v309 war versehentlich ein Zwischenstand von js/pdfverify.js enthalten (während des Bauens geändert) – PDFs mit ECDSA-Signatur wurden dort als „Kein Zertifikat in der Signatur“ gemeldet. Ab app-v310 wieder vollständig; Lehre: während eines laufenden Builds keine Dateien der App ändern.
- tests/eutl.test.js (echter und gefälschter Ausstellerschlüssel, Statuszeiten, Listenleser, Anzeige).

### Rechtschreibprüfung in der Sprache des Dokuments (app-v309)
- Beim Ändern und Schreiben von Text prüft der Browser jetzt in der Sprache des Dokuments statt in der Oberflächensprache: erkannte Sprache der Seite (Texterkennung), sonst am Text und Seitentext erkannt (lateinische Sprachen über häufige Wörter, Kyrillisch über typische Buchstaben, Griechisch), sonst die eingestellte Erkennungssprache. Das Bearbeitungsfeld bekommt dafür das Attribut lang; die Prüfung selbst macht der Browser auf dem Gerät.
- tests/rechtschreibung.test.js.

### Originalgetreue Office-Umwandlung mit LibreOffice (app-v308, pdfmy Scan 1.22.0 / Mac und Linux 1.12.0)
- Ist LibreOffice (oder Collabora Office) installiert und läuft pdfmy Scan, wandelt PDFMy Word-, Excel- und PowerPoint-Dateien (.docx, .doc, .odt, .rtf, .xlsx, .xls, .ods, .pptx, .ppt, .odp …) damit in PDF um – exakt wie LibreOffice druckt, mit Schriften, Diagrammen und Folienlayout. Neu dadurch auch alte PowerPoint-Dateien (.ppt).
- pdfmy Scan ruft LibreOffice ohne Fenster auf (`--headless --convert-to pdf`), mit eigenem Profil (stört ein offenes LibreOffice nicht), eine Umwandlung nach der anderen, höchstens 180 s; Arbeitsdateien werden sofort gelöscht, die Datei verlässt den Rechner nicht. Das Profil wird beim Start einmal im Hintergrund angelegt (erste Umwandlung sonst ~30 s, danach ~10 s). Neuer Endpunkt `POST /office/convert`, `/status` meldet `convert`.
- Ohne LibreOffice oder bei einem Fehler wandelt PDFMy wie bisher selbst im Browser um.
- Geprüft: Aufruf mit echtem LibreOffice (Windows) für .doc und .xls; tests/libreoffice.test.js.

### Samsung Galaxy, Amazon Fire und Opera (app-v308)
- Marktanteile Deutschland (StatCounter, Oktober 2026): Samsung 39,7 % der Smartphones und 44 % der Tablets, Samsung Internet 6,5 % der mobilen Browser; Amazon Fire 5,3 % der Tablets; Opera 6,4 % der Desktop-Browser.
- Samsung Internet: „App herunterladen“ erklärt den Weg über das Menü (≡ → Seite hinzufügen zu → Startbildschirm); nach der Installation Hinweis, wo One UI neue Apps ablegt. Samsung-Geräte werden auch an der Modellnummer (SM-…) erkannt.
- Samsung DeX und Galaxy Tab im Desktop-Modus (auch mit Maus) sowie Amazon Silk gelten als Android – kein „pdfmy Scan für Linux“, sondern Kamera und Scanner-Apps.
- Opera am PC und Silk auf Fire-Tablets: Der Knopf erklärt den passenden Weg, statt still zu fehlen. Echte Installation hat immer Vorrang.
- tests/samsung.test.js.

### Scannen auf Tablet und Handy – kein „pdfmy Scan für Linux“ mehr auf dem Redmi Pad (app-v307)
- Rückmeldung: Ein Redmi Pad bekam beim Scanner-Einrichten pdfmy Scan für Linux angeboten. Ursache: Chrome öffnet Webseiten auf vielen Android-Tablets im Desktop-Modus und meldet sich dann als „X11; Linux x86_64“. PDFMy erkennt solche Tablets jetzt an Touch ohne Maus bzw. am ARM-Prozessor; im normalen Modus fielen Android und iPad bisher auf die Windows-Anleitung zurück.
- „Scanner verbinden“ zeigt auf Tablet und Handy stattdessen die zwei einfachen Wege: **Mit der Kamera scannen** (ein Knopf) oder vom Netzwerkscanner mit der kostenlosen App „Mopria Scan“ bzw. der App des Herstellers und **Teilen → PDFMy** – mit Knopf „PDFMy als App installieren“, damit PDFMy beim Teilen erscheint. iPad/iPhone: „In Dateien sichern“ und öffnen. Der Einrichtungs-Assistent blendet den Schritt „pdfmy Scan“ auf Tablets aus und bietet die App-Installation an. Die Xiaomi-Hinweise (HyperOS) greifen nun auch im Desktop-Modus.
- Geprüft mit nachgestelltem Redmi Pad (Desktop- und normaler Modus) und Linux-PC im Browser.

### Schnellerer erster Start: Module gebündelt (app-v307)
- pdfmy.de wird von IONOS nur über HTTP/1.1 ausgeliefert (kein HTTP/2, per ALPN geprüft). Der Browser öffnet dabei nur etwa 6 Verbindungen gleichzeitig; die rund 40 Skripte standen Schlange (gemessen: eine 6-KB-Datei brauchte 3,4 s). Beim Bauen werden die 37 aufeinanderfolgenden eigenen Module jetzt zu einer Datei (`js/module-1.js`) zusammengefügt – Inhalt und Reihenfolge unverändert. app.js, pro.js (strikter Modus), config.js, i18n.js und die Bibliotheken bleiben einzeln; die Einzeldateien bleiben im Offline-Speicher, weil die Hintergrund-Worker sie nachladen. Gilt auch für den Selbstbetrieb.
- Test: Das Bündel wird wie im Build zusammengesetzt und vom JavaScript-Parser geprüft (tests/buendel.test.js).
- Gemessen live mit leerem Zwischenspeicher (gleicher Rechner und Anschluss): bereit nach **1,7 s statt 4,8 s**, bis dahin 17–25 statt 52 Anfragen.

### Xiaomi, Redmi und POCO mit HyperOS (app-v306)
- PDFMy erkennt Xiaomi-Handys (Gerätename über User-Agent Client Hints, Xiaomi-Browser an seiner Kennung). Im Xiaomi-Browser, der Web-Apps nicht installieren kann, erklärt „App herunterladen“ den Weg über Chrome; nach der Installation mit Chrome sagt PDFMy, wo das Symbol liegt (HyperOS legt neue Apps je nach Einstellung nur in die App-Übersicht) und welche Chrome-Berechtigung fehlen kann. Hilfe-Eintrag „Xiaomi, Redmi und POCO (HyperOS)“.
- Auf einem echten Xiaomi-Gerät nicht erprobt; die Bezeichnungen der Einstellungen können je nach HyperOS-Version abweichen.

### PDFMy für Thunderbird 1.0.1 – Korrekturen nach der Prüfung durch addons.thunderbird.net (app-v305)
- Nachrichten-Listener nicht mehr asynchron: Er antwortet nur auf Nachrichten der PDFMy-Seite mit gültiger Einmal-Kennung, andere bleiben unbeantwortet (andere Listener kommen zum Zug).
- Berechtigung „tabs“ entfernt (wurde nicht gebraucht).
- Rechtsklick auf einen Anhang → „In PDFMy öffnen“: Liefert Thunderbird die angezeigte Nachricht nicht über getDisplayedMessage, sucht das Add-on sie über getDisplayedMessages und die ausgewählten Nachrichten und nimmt die mit dem angeklickten Anhang.
- Ladeanzeige: Beim ersten Start (PDFMy wird einmalig von pdfmy.de geladen, gemessen rund 13 s bei leerem Zwischenspeicher) zeigt der Tab sofort „Anhang aus Thunderbird wird in PDFMy geöffnet …“ in der Sprache von Thunderbird.
- Store-Texte Deutsch und Englisch mit Anleitung zu allen Einstiegspunkten: store/thunderbird/eintrag-1.0.1.md. In Thunderbird 160.0 geprüft (app-v306): Der Rechtsklick lief ins Leere, weil Thunderbird 160 dem Menü einen inneren Tab ohne Typ übergibt – jetzt wird zusätzlich der aktive Mail-Tab gefragt; Rechtsklick und Knopf öffnen den Anhang. Store-Fotos aus dem echten Programm in store/thunderbird/bilder. Verfassen-Fenster nicht im Programm geprüft.

### Steuerberater-Export auch für Agenda (app-v305)
- Im Dialog „Belege für den Steuerberater“ wählen Sie jetzt die **Software der Kanzlei**: DATEV (wie bisher mit document.xml), **Agenda** oder „andere“ (nur Belege und Belegliste). Für Agenda enthält das Paket die Belege im DATEV-Format, das Agenda über „Transfer → DATEV-Import-Assistent“ einliest, und eine Anleitung `Import_in_Agenda.txt` für die Kanzlei; die E-Mail an den Steuerberater nennt den Import-Weg. Die bisherige Einstellung (Haken „DATEV-Importdatei“) wird übernommen.
- Bewusst nicht: Buchungsstapel mit geratenen Konten und die Online-Schnittstelle „Agenda Connect“ (Server-Verbindung mit Zugangsdaten, widerspricht den Leitplanken). Der Import in einer echten Agenda-Kanzlei ist noch nicht erprobt.

### Word-Dateien: Textfelder, Fußnoten, Spalten, Abschnitte (app-v304)
- **Textfelder** (Formen mit Text, auch in der doppelten Ablage neuerer Word-Fassungen `mc:AlternateContent`) gingen bisher verloren – jetzt erscheint ihr Inhalt nach dem Absatz, in dem sie verankert sind, genau einmal. Bilder in `mc:AlternateContent` werden ebenfalls übernommen.
- **Fußnoten und Endnoten:** Verweis als hochgestellte Zahl im Text, Wortlaut am Ende des Dokuments unter „Fußnoten“ bzw. „Endnoten“ (kleinere Schrift, Trennlinie).
- **Mehrspaltiger Satz** (Word „Spalten“, z. B. Vereinszeitung, Flyer): 2–4 Spalten mit dem Spaltenabstand aus Word; der Text läuft von Spalte zu Spalte und auf die nächste Seite. Auch Absätze, die mitten in einer Spalte umbrechen, wandern korrekt mit.
- **Abschnittswechsel:** „Nächste Seite“ (Voreinstellung in Word) beginnt eine neue Seite, „fortlaufend“ nicht.
- Teil (b) von Rang 2 der Wettbewerbsanalyse. Grenzen: Fußnoten nicht am Seitenende, Spalten nicht ausgeglichen (wie Word bei „nächste Seite“), Lage schwebender Objekte nicht übernommen.

### Updates ohne Bestätigung (app-v303, pdfmy Scan Windows 1.21.0, Mac/Linux 1.11.0)
- **Web-App:** Eine neue Version wird im ersten ruhigen Moment übernommen – nicht mehr nur, wenn nichts geöffnet ist. Bei gespeicherten, unveränderten PDFs reicht eine Minute im Hintergrund oder zehn Minuten ohne Bedienung; die geöffneten PDFs werden über IndexedDB (nur lokal) mitgenommen und nach dem Neuladen wieder geöffnet, mit Seite, Akte, Herkunft aus der Ablage und Verweis auf die Originaldatei. Ungespeicherte Änderungen, Markierungen, Drehungen, Formulareingaben, laufende Scans, offene Dialoge und andere Reiter mit ungespeicherter Arbeit verhindern den Wechsel weiterhin. Auch „Neue Version: jetzt neu laden“ nimmt die PDFs mit.
- **pdfmy Scan:** Läuft bei der Update-Prüfung gerade ein Scan oder Druck, versucht pdfmy Scan es nach 15 Minuten erneut (vorher erst nach 6 Stunden); nach einem fehlgeschlagenen Download nach einer Stunde. Bei eingeschalteten automatischen Updates erscheint keine Meldung „Update verfügbar“ mehr. Abschalten bleibt möglich (CRA Anhang I Teil I Nr. 2 c); von der IT verteilte Installationen aktualisieren sich weiterhin nicht selbst.

### Fragen an die Ablage (app-v302)
- **Eine Frage an viele Dokumente** (Menü → „Fragen an die Ablage …“, im Posteingangsbuch „KI fragen …“): Die Volltextsuche der Ablage wählt die passenden Briefe und Verträge (BM25 über Wortstämme, Absender/Betreff/Art/Akte doppelt gewichtet; neues Modul `js/fragen.js`), daraus Ausschnitte um die Fundstellen; die KI auf diesem Gerät (Browser-KI oder lokale KI auf demselben PC) antwortet nur daraus und nennt die Quellen [1], [2] … Zitierte Quellen sind hervorgehoben und lassen sich öffnen; Kopieren mit Quellenliste. Im Posteingangsbuch gelten die aktiven Filter (Akte, Jahr, Schlagwort, Suche). Nichts wird hochgeladen. Schließt den offenen Teil von Rang 9 der Wettbewerbsanalyse (Vertragsakte: „Fragen an mehrere Dokumente“; vergleichbar mit Acrobat AI Assistant über mehrere Dateien und PDFgear, dort mit Upload bzw. Cloud).

### Vorhandene Bilder bearbeiten; Lesereihenfolge: Blöcke teilen (app-v301)
- **Bilder bearbeiten (… Mehr → Bilder bearbeiten …):** eingebettete Fotos, Logos und Grafiken einer PDF verschieben, vergrößern/verkleinern (Seitenverhältnis bleibt), durch ein anderes Bild ersetzen (eingepasst; JPG, PNG, WebP, GIF, BMP) oder löschen – direkt im Seiteninhalt (neues Modul `js/pdfbild.js`: Zerlegen des Inhaltsstroms mit Zeichenketten, Hex, Wörterbüchern und Inline-Bildern, Verfolgen von q/cm/Q, Änderung als „q T cm /Bild Do Q“). Text, Linien und Schriften bleiben, die Seite wird nicht gerastert. Vorschau als Einzelseiten-PDF, bedienbar mit Maus und Tastatur (Pfeiltasten, + / −, Entf), Rückgängig im Dialog, „Ursprüngliche Bilder wiederherstellen“ danach. Formulare behalten ihre Felder. Schließt Rang 8 der Wettbewerbsanalyse (Acrobat, Foxit, Nitro, PDF-XChange).
- **Fälschungsschutz:** Bilder in Urkunden, Zeugnissen, Ausweisen, Bescheiden, Kontoauszügen und Belegen lassen sich nicht ändern; bei digital signierten PDFs warnt PDFMy vorher (Signatur wird ungültig).
- **Lesereihenfolge prüfen – Blöcke teilen (✂):** Hat die Erkennung zwei Spalten oder Absätze zu einem Block zusammengezogen, teilt ✂ ihn an Zeilenwechseln und Spaltenlücken; die Teile lassen sich einzeln ordnen, einstufen und mit ⤒ wieder verbinden (Trennstriche am Zeilenende werden dabei aufgehoben). Gespeichert als Wortbereich je Teil; unvollständige oder überlappende Teilungen fallen auf den ganzen Block zurück. Damit ist Rang 10 der Wettbewerbsanalyse vollständig.
- Grenzen: Bilder innerhalb von Formular-XObjects (manche Satzprogramme) und Inline-Bilder werden nicht angeboten; Prüfung in Acrobat/Foxit steht aus.

### Betriebswerkzeuge: Rückweg und Kanal „stabil“ abgesichert (app-v300)
- **Rückweg (deploy.ps1 -Rollback):** Ziel ist die nächste ältere, nicht zurückgezogene Fassung unterhalb des Live-Stands laut Release-Protokoll; zurückgezogen wird genau die Live-Fassung; bei -Test/-DryRun wird nichts protokolliert; der Fingerabdruck der zurückgeholten Fassung steht in der Protokollzeile, die Betriebsprüfung prüft danach weiter die Integrität.
- **Archiv des Selbstbetriebs:** die Fassung von „stabil“ und Fassungen unter 7 Tagen werden nie aufgeräumt (vorher konnte „stabil“ bei vielen Veröffentlichungen verfrüht vorrücken); eine schon veröffentlichte Nummer wird nicht neu gebaut; -Sicherheit wirkt auch mit -NoBuild; fehlende Archiveinträge werden gemeldet.
- Test-Gate unter Windows PowerShell 5.1 ohne Abbruch durch stderr; Service Worker robuster gegen fehlerhafte Nachrichten.

### Eigener Server: Kanal „stabil“ rückt pünktlich nach (app-v299)
- Die Aktualisierer (Linux, Windows) lesen im Kanal „stabil“ zusätzlich die signierte Versionsdatei von „aktuell“ und übernehmen deren Fassung, sobald sie 7 Tage veröffentlicht ist – Sicherheitsfassungen (neues Kennzeichen in der Versionsdatei) sofort. Vorher rückte „stabil“ erst beim nächsten Ausrollen nach. Gefälschte oder fehlende „aktuell“-Dateien werden ignoriert. Test für beide Aktualisierer.

### Robustheit gegen beschädigte Dateien, Korrekturen zweite Fehlersuche (app-v298)
- **Alte Office- und Outlook-Dateien (.doc, .xls, .msg):** beschädigte oder präparierte Dateien führen nicht mehr zu Endlosschleifen oder riesigen Speicheranforderungen – Ketten im Verbundformat mit Zyklenschutz und Längengrenze, Verzeichnisbaum jeden Eintrag nur einmal, Excel-Zellen nur innerhalb von 65.536 × 256, MULRK innerhalb des Datensatzes, Zeichenkettenliste ohne Stillstand. Zufallstest mit 300 beschädigten Dateien (alte Fassung: hing; neue: 2 s).
- **Word 97:** Zellen mit mehreren Absätzen bleiben eine Zelle (vorher zerriss die Tabelle).
- **HTML/MHTML:** zu kurze PNG-Daten brechen den Import nicht mehr ab, sehr große Tabellen und feindliches HTML ohne Absturz bzw. quadratische Laufzeit.
- **Signaturstempel:** Platz aus der tatsächlich signierten PDF (Seitenauswahl, Bögen, kleine Formate); Klickflächen sitzen auch nach Drehen der Seite; beim Mitunterzeichnen keine Objektnummern, die die Vorfassung als frei führt.

### Korrekturen aus der Fehlersuche (app-v297)
- **Verträge:** Steht nur eine Kündigungsfrist im Text (oder läuft der Vertrag nach der Mindestlaufzeit auf unbestimmte Zeit), ist er „jederzeit kündbar“ – Hinweis „eine Kündigung heute wirkt zum …“, aber keine Frist mehr, die jeden Tag „heute fällig“ meldete. Rechnungen, die „Kündigungsfrist“ nur erwähnen, bekommen keine Frist. Datum nie aus dem Nachbarsatz; „drei Monate vor Ablauf“ wird erkannt; § 188 Abs. 3 BGB (Beginn 31.01., ein Monat → 28.02.); heutiger Tag in Ortszeit.
- **Eigener Server (Linux):** Tippfehler im Zielpfad (übergeordneter Ordner fehlt) bricht ab, statt nach /pdfmy zu installieren. Hinweis präzisiert: eigene Dateien bleiben im Hauptordner erhalten.
- **CJK-Schrift** lädt nur noch bei Zeichen, die sie abdeckt (ein Emoji lud vorher 7 MB).
- Regressionstests in tests/vertrag.test.js, tests/cjk.test.js, tests/selfhost.test.js.

### Lesereihenfolge: Blöcke verbinden; Selbstbetrieb mit Sicherheits-Kopfzeilen (app-v296)
- **Eigener Server:** Paket mit .htaccess (Apache), web.config (IIS, jetzt mit Kopfzeilen) und nginx-Vorlage – CSP, nosniff, Referrer-/Permissions-Policy, X-Frame-Options SAMEORIGIN; HSTS bewusst nicht (gälte im Unterordner für den ganzen Server). Aktualisierer behalten eigene oder angepasste Webserver-Einstellungen (Prüfsumme gegen die bisherige Fassung) und legen die neue Fassung als ….pdfmy-vorlage daneben – beide Aktualisierer im Test geprüft.
- **Betriebsprüfung** prüft zusätzlich die Sicherheits-Kopfzeilen von pdfmy.de und dass die CSP keine fremden Adressen erlaubt.
- Im Dialog „Lesereihenfolge prüfen“ verbindet der Knopf ⤒ einen Block mit dem vorigen (z. B. eine in mehrere Absätze zerlegte Spalte): gleiche Nummer, Art des vorigen, beim Speichern als PDF/UA ein Tag. Umschalter mit aria-pressed, Tabellen ausgenommen; „Automatisch“ hebt es auf. Im Browser bis in den Strukturbaum geprüft. Hilfe in 40 Sprachen, Tests in tests/lesereihenfolge.test.js.

### Offline-Vorrat, Betriebsprüfung und Vertragsfristen (app-v295)
- **Verträge – bis wann kündigen?** Bei Verträgen und Versicherungsscheinen erkennt PDFMy Beginn, Laufzeit, Ende, Kündigungsfrist (Wochen/Monate, zum Monats-/Quartalsende) und automatische Verlängerung, berechnet nach § 188 BGB das nächste Vertragsende und „kündigen bis“ (Eingang beim Vertragspartner); Kalendereintrag „Kündigungsfrist“ mit 14 Tagen Vorwarnung. Tests in tests/vertrag.test.js.
- **Offline-Vorrat** (Klick auf „Offline bereit“): belegter Speicher und ob der Browser ihn dauerhaft behält; zusätzlich offline bereithalten – Office-Schriften, CJK-Schrift, Texterkennung weiterer Sprachen; „Jetzt laden“ wartet auf genau diese Anfrage; die Auswahl wird bei jedem Start und Update vollständig gehalten.
- **Kein stiller Ausfall:** fehlt ohne Internet die CJK-Schrift, sagt PDFMy, warum und wie es künftig klappt.
- **Betriebsprüfung** tools/betrieb.js: Live-Website gegen das Release-Protokoll (Integrität, Stand), Signaturen aller Update-Wege, Zertifikat, security.txt, Live-Probelauf; Protokoll in .deploy/logs.
- Hilfe in 40 Sprachen, Tests in tests/offline.test.js.

### Chinesisch, Japanisch, Koreanisch beim Umwandeln (app-v294)
- **Ersatzschrift „PDFMy CJK“** (aus Noto Sans CJK SC 2.004, SIL OFL 1.1, umbenannt, tools/cjk-schrift.py): Word, Excel, Text, Webseiten, E-Books und Übersetzungen mit chinesischen, japanischen oder koreanischen Zeichen werden nicht mehr zu „?“. Lädt nur bei Bedarf (einmalig ca. 7 MB, danach offline), eingebettet als Teilmenge.
- Warum umgewandelt: Die CID-CFF-Schrift verlor beim Bilden der Teilmenge (fontkit) einzelne Zeichen (z. B. „漢“ leer); TrueType-Umrisse mit 4-Byte-Auffüllung sind zuverlässig. Gefunden und geprüft im Browser (Darstellung pdf.js, Text kopierbar).
- Umbruch zwischen Zeichen für Chinesisch/Japanisch; Lizenz in vendor/licenses, Software-Stückliste ergänzt. Hilfe in 40 Sprachen, Tests in tests/cjk.test.js.

### Selbstbetrieb: Signaturen der Aktualisierer abrufbar (app-v293)
- Signaturen heißen jetzt pdfmy-selfhost-sh.sig bzw. pdfmy-selfhost-ps1.sig: Der Webserver von pdfmy.de wertete „.sh.sig“ als Skript und antwortete mit Fehler 500. Live geprüft: Installation von pdfmy.de in 20 s, Probelauf 9/9 gegen die installierte Fassung, eigene Links in der Fußzeile (javascript:-Links abgewiesen).

### PDFMy auf dem eigenen Server mit signierten Updates; Update-Strategie ab 01.12.2026 (app-v292)
- **Paket für den Selbstbetrieb** bei jedem Ausrollen: nur die App (ohne Website, Impressum, Zählseiten), eigene Links des Betreibers über eigene-links.json, web.config für IIS.
- **Aktualisierer** für Linux (pdfmy-selfhost.sh) und Windows/IIS (pdfmy-selfhost.ps1): ein Befehl installiert und richtet die tägliche Prüfung ein; nur signierte Fassungen (RSA-3072, eigenes Präfix) mit passender Prüfsumme und höherer Nummer; Wechsel ohne Ausfallzeit, eigene Dateien bleiben, „zurueck“ holt die vorige Fassung; eigener Spiegel möglich.
- **Kanäle** „aktuell“ (sofort) und „stabil“ (nach 7 Tagen ohne Rücknahme); Sicherheitsfassungen sofort in beiden (deploy.ps1 -Sicherheit); zurückgenommene Fassungen nie „stabil“.
- **Update-Strategie** (docs/Update-Strategie.md, gültig ab 01.12.2026): Fassungsarten, Freigabefenster und Ruhezeit (deploy.ps1 prüft sie ab 01.12.2026, Ausnahme nur mit -Ausnahme "Grund"), Kanäle, Qualitätstore, Schlüssel, Fristen für Sicherheitsupdates, Unterstützungszeitraum, Rücknahme, Kennzahlen, Rollen.
- Hinweis auf die Lizenzbedingungen auf GitHub (Firmen-Seite, Paket, Aktualisierer, Hilfe). Hilfe in 40 Sprachen, Tests in tests/selfhost.test.js (beide Aktualisierer gegen einen Testspiegel, Fälschungen, Freigabefenster).

### Alte Word- und Excel-Dateien (.doc, .xls) öffnen (app-v291)
- **Word 97–2003 (.doc):** Text über die Stückliste der Datei, Absätze, Zeilen- und Seitenumbrüche, Tabellen, Feldergebnisse; Kennwortschutz und Word 6/95 werden erkannt und erklärt.
- **Excel 97–2003 (.xls, BIFF8/BIFF5):** sichtbare Blätter, Zahlen im Excel-Format, Datum (auch 1904), Prozent, Wahrheitswerte, gespeicherte Formelergebnisse, lange Textlisten über Blockgrenzen.
- **Inhalt statt Endung:** „.xls“ als HTML-, Text- oder XML-Tabelle und „.doc“ als RTF oder eigentlich .docx/.xlsx werden richtig geöffnet. Ohne Server, ohne Office, ohne neue Bibliothek (OLE-Leser aus dem .msg-Import).
- Hilfe in 40 Sprachen, Tests in tests/alt-office.test.js mit LibreOffice-erzeugten Vorlagen.

### Signaturstempel anklickbar (app-v290)
- **Klick auf einen sichtbaren Signaturstempel** (auch aus Acrobat, Foxit & Co.) öffnet die Signaturdetails genau dieser Person, hervorgehoben; per Tab und Enter erreichbar. Oben rechts am Stempel ein Schild mit dem Prüfergebnis (Haken, Ausrufezeichen, Kreuz) – das Ergebnis der Prüfung, nicht das Bild im Stempel.
- Zuordnung Stempel → Signatur über den Bytebereich (js/pdfverify.js fields, auch bei gedrehten Seiten). Hilfe in 40 Sprachen, Test in tests/signatur-sichtbar.test.js.

### Signaturen: für jeden sichtbar, wer signiert hat (app-v289)
- **Sichtbarer Stempel „Digital signiert von …“** mit Name, Zeitpunkt und Grund (Haken „sichtbar auf der Seite“, Standard an): unter der gezeichneten Unterschrift, sonst an einer freien Stelle der letzten Seite; Mitunterzeichner daneben, frühere Signaturen bleiben gültig. Erscheinungsbild aus Pfaden (PDF/A-tauglich), in getaggten PDFs als Strukturelement „Form“ (PDF/UA). Neutrales Siegel statt Haken – die Gültigkeit zeigt allein die Prüfung.
- **Menüpunkt „Digital signieren …“** (… Mehr → Büro); ohne Zertifikat führt er gleich zur Auswahl.
- **Signaturleiste** nennt alle Unterzeichner mit Zeitpunkt; Symbol je Zustand (Schild mit Haken, Ausrufezeichen, Kreuz) statt immer Haken.
- Vergleich der Signatur-Abläufe mit dem Wettbewerb: docs/Wettbewerb-2026-11.md Abschnitt 7. Hilfe in 40 Sprachen, Tests in tests/signatur-sichtbar.test.js.

### Lesereihenfolge prüfen – barrierefreie PDF von Hand korrigieren (app-v288)
- **Neuer Dialog „Lesereihenfolge prüfen“** (… Mehr, und als Schritt in „PDF barrierefrei machen“ bzw. „Automatisch beheben“ der BITV-Prüfung): je Seite nummerierte Kästen auf dem Seitenbild und die Liste der Blöcke. Reihenfolge per Pfeilknopf, Alt + Pfeiltaste oder Ziehen; Art per Auswahl (Überschrift 1/2, Absatz, Listenpunkt, Tabelle, Nicht vorlesen). Wirkt beim Speichern als PDF/UA auf Strukturbaum, Artefakte und Lesezeichen; nach neuer Texterkennung gilt wieder die automatische Gliederung.
- Kopf-/Fußzeilen-Erkennung als eigene Funktion (runningCheck), Logik testbar in js/reflow.js (ordered, toRo, box).
- **Hilfe** in 40 Sprachen, Tests in tests/lesereihenfolge.test.js.

## 2026-11-18

### Druckerei-Prüfung und Webseiten (HTML, MHTML) öffnen (app-v287)
- **Vorabprüfung „Druckerei (PDF/X-4, Kurzprüfung)“:** Schriften eingebettet, Bildauflösung (aus der Platzierung berechnet, Fehler unter 150 dpi, Hinweis unter 300 dpi), Endformat (TrimBox) und 3 mm Beschnitt, RGB-Bilder, PDF/X-Ausgabebedingung, Verschlüsselung, aktive Inhalte, gemischte Formate. „Automatisch beheben“ nur bei fehlenden Schriften.
- **HTML und MHTML öffnen:** gespeicherte Webseiten (.html/.htm/.xhtml) und „Webseite als einzelne Datei“ (.mht/.mhtml) werden zu PDF: Titel, Überschriften, Absätze, Listen, Tabellen, Bilder aus der Datei. Nichts wird ausgeführt, Bilder aus dem Internet werden nicht geladen. Gemeinsamer HTML-Leser auch für EPUB (verschachtelte Layout-Tabellen und gemischter Text jetzt besser).
- **Hilfe** in 40 Sprachen, Tests in tests/preflight.test.js und tests/office.test.js.

### Firefox-Erweiterung bei Firefox-Add-ons freigegeben (app-v285)
- Mozilla hat „PDFMy – PDFs direkt öffnen“ geprüft und veröffentlicht (Version 1.2.0, öffentlich laut AMO-Schnittstelle).
- `tools/site.json` → `firefoxAmo`: Die Erweiterungsseite zeigt jetzt den Knopf „Zu Firefox hinzufügen“, `pdfmy.de/go/firefox` leitet zum Store.
- **Hilfe** in 40 Sprachen: Firefox nicht mehr „folgt nach der Prüfung“. Test in tests/addins.test.js.
- **Korrektur (app-v286):** Die Weiterleitung `pdfmy.de/go/<store>` kodierte das „%“ der Store-Adresse doppelt (`%25C3%25B6`) – Apache-Flag `NE` ergänzt, Test.

### Formulare: in Acrobat, Foxit und Firefox weiter bearbeitbar (app-v284)
- **Rundlauf-Prüfung** mit einem nachgebauten Acrobat-Formular (Schrift /Helv mit automatischer Größe, NeedAppearances, Kontrollkästchen mit „Ja“, Auswahlliste mit Exportwert).
- **Behoben:** Nach dem Ausfüllen verwies die Schriftangabe der Felder auf eine Schrift, die nicht im Schriftverzeichnis des Formulars stand. Acrobat und Foxit konnten das Feld deshalb nicht richtig weiter bearbeiten. Außerdem ging die automatische Schriftgröße verloren, und NeedAppearances blieb gesetzt (andere Programme bauten die Felder mit fremder Schrift neu auf).
- **Jetzt:** Ansicht mit eigener Schrift (alle Zeichen), Schriftangabe des Formulars bleibt erhalten; NeedAppearances aus, sobald jedes Feld eine Ansicht hat; bei Formularen mit NeedAppearances werden auch unberührte Felder neu gezeichnet.
- **Hilfe** in 40 Sprachen, Tests in tests/formular-rundlauf.test.js.

### Rückmeldungen aus Borns IT-Blog: Firefox-Schriften, Selbstprüfung (app-v283)
- **Firefox ohne Seitenschriften:** Wer in Firefox eigene Schriften der Seiten abschaltet, sah PDFs ohne Text. PDFMy erkennt das (Textbreite einer Webschrift gegenüber Festbreite) und lässt pdf.js die Buchstaben als Formen zeichnen (`disableFontFace`). Text bleibt durchsuchbar und kopierbar.
- **Sicherheitsseite:** neuer Punkt „Selbst nachprüfen statt glauben“ (Netzwerk-Ansicht F12, Flugmodus, CSP, offener Quellcode, Test-Gate, signierte Updates).
- **Lückenanalyse:** docs/Wettbewerb-2026-11.md Abschnitt 6 mit allen Rückmeldungen und offenen Punkten; ISO-Nachtrag.
- **Hilfe** in 40 Sprachen, Tests in tests/rueckmeldungen.test.js.

### Schwärzen: Geschwärztes fehlt überall, nicht nur in der PDF (app-v282)
- **Anlass:** Hinweis eines Nutzers, der Text unter einer Schwärzung lasse sich markieren und kopieren. Die gespeicherte PDF war sauber (Seite wird Bild, Textebene ohne verdeckte Wörter – geprüft mit pdf.js), aber die **Textansicht/„Text kopieren“** zeigte den Text bis zum Speichern weiter.
- **Weitere Lücken geschlossen:** Export als Word, Excel, Text, Markdown/HTML und PowerPoint enthielt den geschwärzten Text; Dateiname und Dokumenteigenschaften (Autor, Titel, Stichwörter, auch aus der Quell-PDF) konnten geschwärzte Briefdaten (z. B. Absender) enthalten; Suche und Ablage-Volltext fanden ihn.
- **Umsetzung:** zentral `coversOf`/`unredacted` in js/app.js (pageText, pageWords, hlWords, Exporte), `scrubMeta` für Dateiname und docProps.
- **Hilfe** in 40 Sprachen, Tests in tests/schwaerzen.test.js.

### Dokumenttyp: alle Typen zur Auswahl, mehr Typen, Überschrift zählt zuerst (app-v281)
- **Auswahl:** Das Feld „Dokumenttyp“ zeigte nur Vorschläge, die zum Eingetragenen passen. Stand dort „Rechnung“, war nur „Rechnung“ wählbar. Ein Klick ins Feld zeigt jetzt alle 28 Typen; verlässt man es ohne Auswahl, bleibt der bisherige Typ.
- **Neue Typen:** Quittung, Bestellung, Kostenvoranschlag, Abrechnung (Neben-, Heiz- und Hausgeldabrechnung), Lohnabrechnung, Versicherungsschein, Antrag, Bescheinigung, Vollmacht, Arztbrief, Zeugnis und Protokoll. Ladung, Urteil und Beschluss wurden schon erkannt, stehen jetzt auch in der Auswahl. Die Aufbewahrungsfristen sind ergänzt: Quittung 8 Jahre, Versicherungsschein und Vollmacht unbefristet prüfen, Kostenvoranschlag, Antrag und Protokoll 6 Jahre.
- **Erkennung:** Die Überschrift zählt zuerst. Ein Lieferschein mit „Rechnung folgt“ wurde bisher zur Rechnung; jetzt bleibt er Lieferschein. „Rechnungsnummer:“ gilt nicht als Überschrift. Mahnung, Bescheid, Kündigung, Gutschrift, Ladung, Urteil und Beschluss behalten Vorrang, weil ihr Betreff oft das Bezugsdokument nennt („Rechnung 4711 – 2. Mahnung“, „Antrag auf Wohngeld“). „Lohnabrechnung“ wird nicht mehr zur Rechnung.
- **Hilfe** in 40 Sprachen, Tests in tests/letter.test.js.

### Scanner-Suche: ältere Geräte und klarer Grund im Protokoll (pdfmy Scan Windows 1.20.1, Mac/Linux 1.10.1, app-v280)
- **Anlass:** Bei einem Nutzer fand pdfmy Scan den Brother ADS-2800W (Baujahr 2015, scannt nur per WSD) nicht. Im Protokoll stand nur „WSD: 1 Antwort(en), 0 Scanner“.
- **Grund im Protokoll:** Antwortet ein Gerät, zählt aber nicht als Scanner, steht jetzt dort, warum: keine Gerätebeschreibung (Zeitüberschreitung oder HTTP-Fehler), kein Scan-Dienst gemeldet (mit Hersteller, Modell und gemeldeten Diensten) oder keine nutzbare Adresse. Findet die Netzsuche nichts, listet sie alle antwortenden Geräte mit ihren offenen Ports auf.
- **Ältere Geräte (ab etwa 2015):** Die Netzsuche prüft jetzt auch die eSCL-Sonderports 9095 (Kyocera) und 8080 sowie den WSD-Port 5358. Dasselbe gilt beim Hinzufügen per IP-Adresse. Geräte, die WSD nur verschlüsselt anbieten (https), werden jetzt angesprochen; selbstsignierte Zertifikate sind wie bisher nur im eigenen Netz erlaubt.
- **Hilfe und Geräteliste:** Neuer Hinweis für Brother und andere reine WSD-Geräte: in der Weboberfläche unter „Netzwerk → Protokoll“ die „Webdienste“ einschalten, Gerät nicht im Gastnetz. In 40 Sprachen.
- **Getestet:** Nachgebildetes Brother-Gerät (nur Druckdienst, HTTP 500, nur https-Adresse): Jeder Fall erscheint mit Grund im Protokoll, ohne doppelte Zeilen. Test „Scanner-Suche: ältere Geräte …“ in tests/seo.test.js.

### Updates für alle Systeme automatisch bzw. mit einem Klick (pdfmy Scan Windows 1.20.0, Mac/Linux 1.10.0, app-v279)
- **Mac und Linux** aktualisieren sich jetzt selbst, wie Windows seit 1.16.0. Alle 6 Stunden (± 45 min) prüft pdfmy Scan auf eine neue Version. Es lädt sie nur über HTTPS und prüft SHA-256, die Signatur (RSA-3072, öffentlicher Schlüssel im Programm) und die Syntax. Dann tauscht es sich aus und startet neu, nie während eines Scans und mit gestaffelter Freigabe. Abschalten geht mit der Datei `updates-automatisch-aus` im Programmordner.
- **Linux-Pakete** (.deb, .rpm, Arch) liegen in /opt und lassen sich ohne Admin-Rechte nicht ändern. Neuere Fassungen kommen deshalb in den Benutzerordner, und der Dienst startet automatisch die neuere: kein Passwort, kein Terminal.
- **Ein Klick in PDFMy für alle Systeme:** Wo „pdfmy Scan … ist verfügbar“ steht, gibt es jetzt den Knopf „Jetzt aktualisieren“. pdfmy Scan lädt, prüft und installiert dann selbst, kein Download und kein Öffnen einer Datei mehr. Unter Windows gilt das auch, wenn das automatische Update abgeschaltet ist; von der IT verteilte Installationen bleiben ausgenommen.
- **Getestet:**
  - Linux-Dienst unter Perl 5.42 mit lokalem Update-Server: Klick → 1.10.1 geladen, Signatur gültig, ersetzt, nach 3 s als 1.10.1 neu gestartet.
  - Manipulierte Datei abgelehnt (Prüfsumme), ebenso manipulierte Datei mit angepasster Prüfsumme (Signatur).
  - Paket-Fassung startet eine neuere Kopie aus dem Benutzerordner, eine ältere nicht.
  - Windows-Schnittstelle im Browser geprüft (aktuelle Version → „installed: false“).
- **Einmalig:** Installationen mit Mac/Linux 1.9.0 oder älter brauchen 1.10.0 noch einmal von Hand, weil sie die Update-Funktion noch nicht haben. Windows aktualisiert sich ohnehin selbst.
- ISO-Nachweis ergänzt (`docs/ISO-Konformitaet.md`, A.8.32).

## 2026-11-17

### Linux: Rechtsklick „In PDFMy zusammenfügen“ / „Mit PDFMy verkleinern“ (pdfmy Scan für Mac und Linux 1.9.0, app-v278)
- Gleichstand mit Windows: Der Scan-Dienst legt beim Start je Benutzer Einträge für die gängigen Dateimanager an. In Nemo (Linux Mint, Cinnamon) und Dolphin (KDE 5 und 6) stehen sie direkt im Kontextmenü, in Nautilus (GNOME, Ubuntu) und Caja (MATE) unter „Skripte“. Die Menütexte sind deutsch oder englisch, je nach Systemsprache. Das gilt für die Paket-Installation (.deb, .rpm, Arch) und für die Einrichtung per Skript gleichermaßen; nach dem Update erscheinen die Einträge von selbst.
- `pdfmy-open --task=merge|compress` schickt alle markierten Dateien in einer Anfrage. pdfmy Scan sortiert sie nach Namen (2 vor 10) und öffnet sie in einem PDFMy-Fenster, im Fenster der installierten App, wenn vorhanden. Erlaubt sind nur diese beiden Aufgaben.
- Entfernen: `pdfmy-scan-linux-entfernen.sh` und das Entfernen des Pakets löschen die Einträge wieder.
- Mac: gleiches Programm (1.9.0), nimmt mehrere Dateien an; Einträge im Finder-Rechtsklick folgen später.
- Geprüft hier mit Perl 5.42: drei Dateien in einer Anfrage ergeben eine Adresse in der richtigen Reihenfolge, und eine unbekannte Aufgabe wird abgelehnt. Die Einträge für alle vier Dateimanager werden angelegt. Das Startskript schickt die Dateien richtig. In einem echten Linux-Dateimanager ist das noch nicht ausprobiert.

### Explorer „Mit PDFMy verkleinern“ bei mehreren PDFs (app-v277)
- Bisher wurden mehrere markierte PDFs zu einer Datei zusammengefügt und dann verkleinert. Jetzt öffnet sich die Stapelverarbeitung mit „Verkleinern“ vorgewählt, und jede Datei wird einzeln verkleinert (als ZIP oder in einen Ordner). Ist das Original schon kleiner, bleibt es. Eine einzelne PDF öffnet sich wie bisher mit dem Speichern-Dialog „klein“.

### Explorer-Rechtsklick: „In PDFMy zusammenfügen“ und „Mit PDFMy verkleinern“ (pdfmy Scan 1.19.0, app-v276)
- Vergleich: Acrobat („Dateien in Acrobat kombinieren“), Foxit und Nitro bieten im Explorer „Umwandeln“ und „Kombinieren“, PDF24 ein Untermenü. PDFMy hatte nur „In PDFMy öffnen“; mehrere markierte Dateien öffneten sich einzeln.
- Neu (Windows): mehrere Dateien markieren → Rechtsklick → „In PDFMy zusammenfügen“. Das geht für PDF, Word, Excel, PowerPoint, OpenDocument, Bilder und Text, auch gemischt. Bei PDFs gibt es zusätzlich „Mit PDFMy verkleinern“. Die Menütexte erscheinen in der Sprache von Windows (zehn Sprachen, sonst Englisch).
- pdfmy Scan sammelt die Dateien. Windows startet das Programm einmal je Datei, deshalb wartet pdfmy Scan kurz, bis alle da sind, und sortiert sie nach Namen wie der Explorer (2 vor 10). Danach öffnet es alle in **einem** PDFMy-Fenster, im Fenster der installierten App, wenn vorhanden. PDFMy übernimmt sie gemeinsam als ein Dokument (`#open=a,b,c&task=merge`); dort lässt sich die Reihenfolge per Ziehen ändern. Die Dateien bleiben auf dem Rechner, die Einmal-Kennwörter gelten 5 Minuten.
- Geprüft auf diesem Rechner: drei Aufrufe nacheinander ergeben eine Adresse, und PDFMy öffnet daraus ein Dokument mit drei Seiten im Modus „Zusammenfügen“. Außerdem öffnet der Start der installierten App mit einer Adresse diese Adresse auch im schon offenen Fenster.

### Schnellstart per Rechtsklick auf das Taskleisten-Symbol (app-v275)
- Vergleich (Recherche 17.11.2026): Acrobat zeigt beim Rechtsklick auf das Taskleisten-Symbol nur zuletzt geöffnete Dateien; bei PDF24, Foxit, PDF-XChange, Nitro und PDFgear ist dort nichts dokumentiert. PDFMy zeigte bisher nur „PDFMy“.
- Neu: Rechtsklick auf das Symbol der installierten App (Taskleiste, Startmenü; am Handy gedrückt halten) bietet „Mit Kamera scannen“, „PDFs zusammenfügen“, „PDF bearbeiten“, „PDF verkleinern“, „Unterschreiben“, „Text erkennen (OCR)“ und „E-Rechnung schreiben“ (`manifest.webmanifest` → `shortcuts`).
- Die Kamera startet sofort. Bei den anderen Werkzeugen ist die passende Kachel markiert; ein Klick darauf öffnet die Dateiauswahl, weil Browser sie nur nach einem Klick erlauben. Läuft die App schon, kommt der Schnellstart im offenen Fenster an (`launchQueue`). Ein geöffnetes Dokument bleibt unangetastet.
- Hilfe ergänzt (40 Sprachen).

### Strukturierte Daten für Hilfe und Startseite (app-v274)
- Hilfe: die häufigen Fragen zusätzlich als strukturierte Daten (FAQPage) – in allen 40 Sprachen, erzeugt aus den übersetzten Fragen. Vorher hatte die Hilfe keine strukturierten Daten (Prüfung aller Sitemap-Seiten: 18 von 95 ohne).
- Startseite: Verweis auf den Quellcode (GitHub), die Hilfe, die Funktionsliste und die Website des Herstellers in den strukturierten Daten, damit Suchmaschinen und KI-Dienste PDFMy eindeutig zuordnen.
- Bing Webmaster Tools eingerichtet (Import aus der Google Search Console, Sitemap übernommen).

### Startseite: Programmteile nach dem ersten Bild, Wörterbücher komprimiert (app-v273)
- Neu `js/laden.js` (nur pdfmy.de): Die rund 40 Programmteile der Startseite werden weiter sofort geladen, aber erst nach dem ersten Bild ausgeführt – in unveränderter Reihenfolge. Ist die Seite dann schon fertig geladen, bekommen Programmteile, die auf „load“ warten (z. B. „Fehler melden“, über „Teilen“ übergebene Dateien), das Ereignis nach dem letzten Teil. Geprüft: 320/320 Tests, Probelauf 9/9 (App, PDF öffnen und speichern, PDF/A, beA, offline, keine Skriptfehler, Handy), „?melden“ im Browser.
- Einzelne Teile erst bei Bedarf zu laden wurde verworfen: app.js und pro.js teilen globale Funktionen; das hätte Funktionen gebrochen.
- Wörterbücher wurden unkomprimiert ausgeliefert: Englisch 384 → 123 KB, Webseiten-Französisch 507 → 166 KB je Aufruf (gemessen). `.htaccess`: Komprimierung auch für JSON, XML, Text und SVG; JSON wird bei Änderungen neu geprüft.
- Vorab übersetzte Sprachseiten (pdfmy.de/<sprache>/…) blenden sich nicht mehr aus, bis das Wörterbuch geladen ist – der Text steht schon übersetzt im HTML.
- Ausrollen robuster: dritter Versuch, wenn Chrome beim Übersetzen einer Seite nicht antwortet (je Lauf blieb 1 von 1.872 Seiten zweimal hängen).
- Ladezeit (Handy, gedrosselt; Rechner geteilt, Werte schwanken stark – dieselbe Seite 1,8–6,1 s): Startseite im ruhigsten Lauf FCP 2,3 s, LCP 3,1 s, blockiert 1,4 s (vorher bestenfalls 2,7 / 4,6 / 4,8 s); französische Werkzeugseite LCP 1,9 s. Belastbar erst mit Felddaten (Search Console, Core Web Vitals, 28 Tage).

### Suchmaschinen sehen die Startseite deutsch, schnellere Anzeige am Handy (app-v272)
- Befund: Crawler wie Googlebot melden die Browsersprache Englisch. Auf der Startseite (eine Adresse, kanonisch deutsch) bekamen sie deshalb die englische Fassung, bis zu 2,5 s ausgeblendet, bis alle Skripte geladen waren. Jetzt erhalten Crawler dort immer Deutsch. Besucher bekommen weiter ihre Sprache.
- Ladezeit gemessen mit `tools/seo/ladezeit.js` (Handy 412 px, CPU 4-fach gedrosselt, Netz 150 ms / 1,6 Mbit/s wie Googles mobile Messung): Startseite deutsch – erster Inhalt 3,8–4,1 s, größtes Element (Untertitel) 7,1–7,3 s, 1,58 MB in 87 Anfragen; Werkzeugseite – größtes Element (Überschrift) 2,6–3,9 s, wartet auf die Überschriften-Schrift (129 KB).
- Maßnahme: Die beiden Schriften des sichtbaren Textes werden zuerst geladen (`preload`, hohe Priorität), die 40 Programm-Skripte der Startseite mit niedriger Priorität – Reihenfolge und Funktion bleiben gleich.
- Tests in `tests/seo.test.js`.

### Suchergebnis: Titel und Beschreibungen passend gekürzt, Sitemap mit Änderungsdatum (app-v271)
- Neu `tools/seo/snippet.js`: Nach der Übersetzung werden alle Webseiten für das Suchergebnis eingepasst (Google zeigt etwa 60 Zeichen Titel und 160 Zeichen Beschreibung). Titel über 60 Zeichen verlieren nur den Zusatz „– PDFMy“; die Stichwörter bleiben, denn sie zählen auch ungezeigt für die Rangfolge. Beschreibungen über 160 Zeichen enden nach dem letzten ganzen Satz, sonst am letzten Gedankenstrich – nicht mitten im Wort, wie es die Suchmaschine abschneidet. Wirkt in allen 40 Sprachen, ohne Übersetzungen zu ändern.
- Startseite: Beschreibung 182 → 153 Zeichen, in allen 39 Sprachen höchstens 160.
- Sitemap mit `lastmod`: Das Datum ändert sich nur, wenn sich der Inhalt einer Seite wirklich ändert (Fingerabdruck in `.deploy/lastmod.json`). Google nutzt `lastmod` nur bei verlässlichen Angaben und entscheidet damit, welche der gut 1.000 noch nicht abgerufenen Seiten es zuerst holt.
- Tests in `tests/seo.test.js`.

### Startseiten-Titel für die Suche gekürzt (app-v270)
- Entscheidung GF 17.11.2026: Der Tab-Titel der Startseite hatte 99 Zeichen und begann mit „PDFMy – powered by Mentor Group“. Google zeigt etwa 60 Zeichen, das Stichwort ging verloren. Neu: „PDF bearbeiten, scannen, zusammenfügen – ohne Upload | PDFMy“ (60 Zeichen), in allen 39 Sprachen höchstens 60 Zeichen.
- „powered by Mentor Group“ bleibt sichtbar: im Logo, im Banner und beim Teilen in sozialen Netzwerken (og:title).
- Test in `tests/seo.test.js`.

### Auffindbarkeit: SEO/GEO-Prüfung mit echten Zahlen (app-v269)
- Messung mit Google Search Console, IONOS WebAnalytics und einem Vergleich mit 6 Mitbewerbern (docs/SEO-GEO-2026-11.md, Skripte tools/seo/). Befund: 28 Klicks und Position 49 in 3 Monaten, nur 4 verweisende Domains, 1.041 Seiten „Gefunden – zurzeit nicht indexiert“, 34 Einblendungen in Googles KI-Antworten.
- Behoben: Hilfe, Scanner, Geräteliste, Firmen, Erweiterung, Presse und Rechtstexte hatten weder kanonische Adresse noch Beschreibung – in allen Sprachfassungen (ca. 440 Seiten). Beschreibungen in 39 Sprachen übersetzt.
- „Sicherheit und Compliance“ steht jetzt in der Sitemap. Neu: `llms.txt` für KI-Suchdienste (llmstxt.org).
- Test `tests/seo.test.js`.

## 2026-11-16

### Linux real auf Ubuntu 24.04 geprüft, pdfmy Scan Mac/Linux 1.8.1 (app-v268)
- Test in Ubuntu 24.04.5 LTS (WSL, Testbenutzer mit Download-Ordner wie am Desktop): Paket von pdfmy.de geladen und mit dem Befehl von der Website installiert (`sudo apt install "$(xdg-user-dir DOWNLOAD)/pdfmy-scan-linux.deb"`) – erfolgreich, Abhängigkeiten (sane-utils u. a.) automatisch; pdfmy Scan startet und antwortet auf 127.0.0.1 (`/status`, `pkg: deb`). `appstreamcli validate` (App-Center-Beschreibung): gültig.
- Behoben: `desktop-file-validate` meldete zwei Hauptkategorien (Office und Graphics) – PDFMy konnte im Anwendungsmenü doppelt erscheinen. Jetzt `Office;Viewer;` (deb, rpm, Arch, install.sh); Test prüft genau eine Hauptkategorie.
- Nicht prüfbar ohne Desktop: Ob der Doppelklick im Ubuntu App Center installiert; dafür bleibt der Befehl als Ausweg.
- CRA: koordinierendes CSIRT bestätigt – CERT-Bund im BSI (ENISA-Liste, Stand 10.09.2026).

### pdfmy Scan 1.18.1: automatische Updates abschaltbar (app-v267)
- CRA Anhang I Teil I Nr. 2 Buchst. c verlangt automatische Sicherheitsupdates als Voreinstellung **mit einfacher Abschaltmöglichkeit** und Benachrichtigung über verfügbare Updates. Bisher konnte nur die IT abschalten (Richtlinie `DisableUpdates`).
- Neu im Menü von pdfmy Scan: **„Updates automatisch installieren“** (an als Voreinstellung). Aus: nichts installiert sich selbst, neue Versionen werden weiter gemeldet und per Klick installiert (Aufschieben = Meldung nicht anklicken). Gespeichert als `%AppData%\pdfmy Scan\updates-automatisch-aus.txt`. Bei Verteilung durch die IT ist der Eintrag ausgeblendet.
- Hilfe (Sichere Updates) und Firmenseite (Richtlinien) in allen 39 Sprachen ergänzt.

## 2026-11-15

### Nextcloud-App 1.0.1 für den App-Store (AGPL-3.0-or-later), SBOM ergänzt (app-v266)
- Entscheidung GF 15.11.2026: Die Nextcloud-App (nur die Dateiaktion) steht unter **AGPL-3.0-or-later**; PDFMy bleibt PolyForm Noncommercial. Lizenztext `tools/pdfmy-nextcloud/LICENSE` (gnu.org), Lizenzköpfe, `info.xml` mit `<licence>`, englischer Grundbeschreibung (Deutsch als Übersetzung), Quellcode- und Fehler-Adresse – gegen das offizielle Schema `apps.nextcloud.com/schema/apps/info.xsd` geprüft (gültig; Gegenprobe ohne Lizenz ungültig). `CHANGELOG.md` im Paket.
- Neues Paket `download/pdfmy-nextcloud-1.0.1.tar.gz` mit genau einem Ordner `pdfmy/` (Vorgabe App-Store), reproduzierbar ohne Fremdbibliothek erzeugt, mit bsdtar und GNU tar geprüft; Test prüft Prüfsummen der tar-Köpfe und den Aufbau.
- Schlüssel und Zertifikatsanfrage (`openssl req … -subj "/CN=pdfmy"` nach Nextcloud-Dokumentation) erzeugt, außerhalb von Git. Anleitung `docs/Store-Einreichung.md` Nr. 7.
- Weitere Entscheidungen GF: Nutzungsbedingungen unverändert, Werbehinweis immer sichtbar, Supportzeitraum (CRA) später – festgehalten in `docs/Entscheidungen-Stores.md`.

### Linux: Ausweg, wenn der Doppelklick keine Installation öffnet (app-v265)
- Rückmeldung GF 15.11.2026: Unter Ubuntu installiert ein Doppelklick auf `pdfmy-scan-linux.deb` je nach Version nicht von selbst. Scan-Fenster, Update- und Download-Meldungen, Scanner-Seite und Hilfe sagen jetzt „meist ohne Terminal“ und nennen den Befehl für das eigene System (`sudo apt install`/`dnf install`/`zypper install`/`pacman --upgrade`); der Download-Ordner wird über `xdg-user-dir DOWNLOAD` gefunden – in jeder Systemsprache. Übersetzt in alle Sprachen.
- **Nicht auf einem echten Ubuntu geprüft**, welche Ubuntu-Versionen den Doppelklick unterstützen.

### „Welche Scanner funktionieren?“ ergänzt – nur belegte Angaben (app-v264)
- **Neu:** Abschnitt „Weitere Bürogeräte“ mit Fujifilm Apeos (eSCL/Mopria Scan und WSD), Toshiba e-STUDIO (WS Scan), Triumph-Adler/UTAX (358ci/458ci eSCL mit AirPrint- und Mopria-Scan; 4063i Scan to SMB, WIA/TWAIN), Develop ineo (Scan-to-DPWS), Pantum (Mopria Scan) – je mit Quelle beim Hersteller geprüft (Produktseite, Datenblatt); Konzernzugehörigkeit (TA/UTAX → Kyocera, Develop → Konica Minolta) laut Hersteller.
- **Neu:** Abschnitt „Ohne PC: Handy, Tablet, Chromebook“ (Kamera-Scan; Chromebook über die App „Scannen“ und Scan-Ordner); die Suche findet auch „Chromebook“, „iPhone“, „Handy“.
- **Praxistests beim Anwender** sichtbar: Brother MFC-L2730DW (Einzug und Glas; laut Brother AirPrint- und WSD-Scan, Einzug einseitig), Epson DS-730N (beidseitig über den Epson-Treiber; laut Epson-Handbuch WSD-Scan).
- **Korrekturen:** Canon DR-S350NW „Mopria wahrscheinlich“ → „Mopria Scan laut Canon“ (eSCL; die Mopria Alliance veröffentlicht die eSCL-Spezifikation); „mit AirPrint oder Mopria“ → „mit AirPrint-Scan oder Mopria Scan“ (AirPrint nur fürs Drucken reicht nicht); Hinweis auf die Liste zertifizierter Geräte der Mopria Alliance. Stand November 2026, Quellenangabe präzisiert.
- Übersetzt in alle Sprachen der Website.

### Unternehmen, Behörden, Kirchen, Wohlfahrtsverbände, Krankenhäuser: Unterlagen und Rechtsprüfung (app-v263)
- **Neue Seite „Sicherheit und Compliance“** (`sicherheit.html`, deutsch): Netzwerk- und Proxy-Freigaben (Ports aus dem Quellcode), Datenschutz mit Baustein für das Verzeichnis von Verarbeitungstätigkeiten, Informationssicherheit, Normen, eigener Abschnitt für Behörden, Kirchen (KDG, DSG-EKD), Wohlfahrtsverbände und Krankenhäuser (§ 203 StGB, § 391 SGB V, ePA-Profil), NIS2-Lieferkette (§ 30 Abs. 2 Nr. 4, 5 BSIG), Cyberresilienz-Verordnung (Art. 14), KI-Verordnung, Meldeweg für Sicherheitslücken. Verlinkt auf „PDFMy in Firmen verteilen“ und in der Hilfe (40 Sprachen).
- **`/.well-known/security.txt`** nach RFC 9116 (Expires < 1 Jahr, UTF-8-Text), **Software-Stückliste** `download/pdfmy-sbom.cdx.json` (CycloneDX 1.5; Bibliotheken byteweise gegen die npm-Pakete geprüft, gegen das offizielle Schema validiert), **ADMX/ADML-Vorlagen** `download/pdfmy-richtlinien-admx.zip` (de-DE, en-US) für DisableUpdates und DisablePrinter.
- **§ 25 TDDDG:** Nach der DSK-Orientierungshilfe Digitale Dienste (1.2, Rn. 74, 78, 80, 86) speichert PDFMy im Browser nichts mehr für Werbung oder Hinweise: Der Hinweis auf eigene Angebote wird zufällig gewählt (kein Zähler), der automatische „Weiterempfehlen“-Hinweis nach 60 Nutzungstagen entfällt (Weiterempfehlen bleibt im Menü und in der Fußzeile), der iPhone-Offline-Tipp merkt sich nichts mehr. Alte Einträge werden beim Start gelöscht. Datenschutzerklärung Nr. 6c und Hilfe angepasst (40 Sprachen).
- **KI-Kennzeichnung** (vorsorglich, Art. 50 Abs. 2 VO (EU) 2024/1689): übersetzte PDFs mit Hinweiszeile und Kennzeichnung in den Dokumenteigenschaften (Betreff, Stichwörter „KI-generiert“), kopierte Zusammenfassungen mit Hinweis.
- **Presse:** Block „Neu im November 2026“, Abschnitt „Engagement“ (Smile for Children e.V.), Korrektur: Die KI ist nicht „aus als Voreinstellung“, sondern arbeitet nur auf Klick und lässt sich ausschalten (40 Sprachen).
- Nachweise: `docs/Rechtliche-Vorgaben.md` (geprüfte Vorgaben mit Quellen, offene Punkte), `docs/Schwachstellenmanagement.md` (Meldeprozess nach Art. 14 CRA). **Offen:** Konto auf der ENISA-Meldeplattform (Geschäftsführung), anwaltliche Klärung der offenen Punkte.

### ONLYOFFICE-Plugin 1.0.1 für den Marktplatz vorbereitet (app-v262)
- Symbole für helles und dunkles Design in allen fünf Größenstufen, Karten-Symbole 120×60 für den Plugin-Manager, Bildschirmfoto, README und CHANGELOG im Plugin (Vorgaben des Projekts ONLYOFFICE/onlyoffice.github.io); Beschreibung mit Englisch als Grundsprache, Deutsch und weitere Sprachen als Übersetzung. Symbole erzeugt tools/oo-icons.js.
- tools/store-assets.js legt den fertigen Beitrag in store/onlyoffice/marktplatz/ ab (Ordner sdkjs-plugins/content/pdfmy mit deploy/pdfmy.plugin, Eintrag für store/config.json, Text für den Pull Request). Eingereicht wird nach Entscheidung Nr. 6 (docs/Entscheidungen-Stores.md).
- Test: alle in config.json genannten Bilder im Paket, hell/dunkel, README/CHANGELOG mit aktueller Version. **Nicht geprüft:** Darstellung in einem echten ONLYOFFICE (keins auf diesem Server).

### Nutzungsbedingungen veröffentlicht (app-v261)
- **pdfmy.de/nutzungsbedingungen.html** (Stand 15.11.2026, nur deutsch): Leistungen, zulässige und verbotene Nutzung (Fälschung, Täuschung), Schutz vor Fälschung, Datensicherung, Haftung, Rechte und Open-Source-Lizenzen, Kontakt. Grundlage ist der Entwurf vom 17.10.2026; die offenen Punkte sind entschieden (docs/Nutzungsbedingungen.md). **Anwaltliche Prüfung nicht erfolgt**, Entscheidung GF.
- Link in der Fußzeile der App und in der Hilfe (Datenschutz und Sicherheit), in 40 Sprachen übersetzt; offline verfügbar (Service Worker). Teams-Manifest verweist jetzt auf die Nutzungsbedingungen statt aufs Impressum – Voraussetzung für Microsoft AppSource und Teams.

### Browser-Erweiterung in 29 Sprachen (app-v259, Erweiterung 1.2.0)
- Popup, Willkommensseite, Kontextmenü, Fehlermeldungen sowie Name und Beschreibung im Store kommen jetzt aus den Sprachdateien des Browsers (_locales, Deutsch als Grundlage) – Englisch (USA/GB), Französisch, Italienisch, Spanisch, Portugiesisch, Niederländisch, Polnisch, Tschechisch, Slowakisch, Ungarisch, Rumänisch, Bulgarisch, Griechisch, Kroatisch, Slowenisch, Serbisch, Dänisch, Schwedisch, Norwegisch, Finnisch, Estnisch, Lettisch, Litauisch, Katalanisch, Türkisch, Russisch, Ukrainisch. Weitere Sprachen der Website (z. B. Isländisch, Irisch) kennt Chrome für Erweiterungen nicht; dort erscheint Deutsch bzw. die Sprache des Browsers.
- app-v260: Texte mit Fettschrift und Links baut die Erweiterung ohne innerHTML auf (nur <b> und Links auf pdfmy.de als Elemente, sonst reiner Text) – Mozillas Prüfung meldet damit 0 Fehler, 0 Warnungen. Version 1.2.0 bei Firefox-Add-ons nachgereicht (15.11.2026).
- Geprüft: jeder im Code verwendete Text in allen 29 Sprachen vorhanden; Chrome lädt die Erweiterung mit allen Sprachordnern. **Die Seiten selbst wurden nicht in jeder Sprache angesehen.**

### Store-Knöpfe und automatische Übernahme von Store-Freigaben (app-v258)
- **Eingereicht 15.11.2026:** Firefox-Erweiterung bei addons.mozilla.org und Thunderbird-Erweiterung bei addons.thunderbird.net (Konto support@haus-it.de, Herausgeber „Mentor GmbH“), beide „Wartet auf Überprüfung“, 0 Fehler. Chrome Web Store: Unterlagen bereit, Einreichung durch die GF (Chrome lässt auf dem Web Store keine Erweiterungen und damit keine Fernsteuerung zu). Edge/AppSource/Teams: der Benutzer braucht im vorhandenen Partner-Center-Konto der Mentor GmbH die Rolle „Kontoadministrator“.
- **pdfmy.de:** Knöpfe „Zu Chrome/Edge/Firefox hinzufügen“ auf erweiterung.html und der Thunderbird-Hinweis auf „PDFMy in Firmen verteilen“ erscheinen, sobald die Store-Adresse in tools/site.json („stores“) steht; die Seite verweist fest auf pdfmy.de/go/<store> (Umleitung in .htaccess), die Texte sind in 39 Sprachen vorübersetzt – eine Freigabe braucht keine neue Übersetzung.
- **tools/store-status.js** fragt die öffentlichen Schnittstellen von Firefox- und Thunderbird-Add-ons ab (kein Konto); **tools/store-update.ps1** trägt eine neue Freigabe ein, rollt mit Tests und Probelauf aus und pusht. Protokoll docs/Store-Status.log.

### Nextcloud-App auch für Nextcloud 33–35 (app-v257)
- Die aktuelle Nextcloud ist 35; die App erlaubte nur bis 32 und wäre dort abgelehnt worden. Jetzt `max-version="35"`, Hinweis auf „PDFMy in Firmen verteilen“ angepasst. Gefunden beim Versuch eines echten Tests mit Nextcloud 35.0.3 auf diesem Server – der Test selbst war unter Windows nicht möglich (Nextcloud läuft nur unter Linux: fehlende POSIX-Funktionen, Datenbank-Migrationen werden nicht gefunden). **Echter Test in Nextcloud bleibt offen.**

### Rechtsklick „In PDFMy öffnen“, Outlook auf dem Handy, Manifeste geprüft (app-v256, pdfmy Scan 1.18.0, Mac/Linux 1.8.0)
- **Windows (pdfmy Scan 1.18.0):** Rechtsklick „In PDFMy öffnen“ für PDF, Word, Excel, PowerPoint, OpenDocument, RTF, Text, CSV, Markdown, XPS, E-Mails (.eml, .msg) und Bilder – je Benutzer unter SystemFileAssociations, Standardprogramme bleiben unverändert; „Senden an → PDFMy“ für mehrere Dateien auf einmal (bis 10). Menütext in der Sprache von Windows. `--unregister` entfernt alles. Nicht-PDFs öffnen sich über den Browser (die installierte App nimmt nur .pdf an); PDFMy erkennt den Dateityp beim Abholen jetzt am Namen statt immer „PDF“ anzunehmen.
- **Mac (1.8.0):** „Öffnen mit → PDFMy“ auch für Word, Excel, PowerPoint, OpenDocument, RTF, Text, CSV, Markdown, E-Mails und Bilder. **Linux (1.8.0):** dasselbe im Dateimanager (MimeType im .desktop-Eintrag, Paket und Skript); App-Fenster nur für PDFs.
- **Outlook für iPhone und Android:** Knopf „PDFMy“ beim Lesen (MobileMessageReadCommandSurface, graue Symbole nach Microsoft-Vorgabe); der Aufgabenbereich öffnet PDFMy direkt in sich (eingebettet) statt im Office-Dialog, „Zurück zur E-Mail“. Beim Verfassen erlaubt Microsoft auf Mobilgeräten keine Knöpfe. Mindest-API im Manifest 1.5 statt 1.8 (Mobilgeräte unterstützen bis 1.5); Funktionen aus 1.8 prüft das Add-in zur Laufzeit.
- **Manifeste mit Microsofts Prüfer (office-addin-manifest validate) geprüft:** Fehler gefunden und behoben – Übersetzungen in Knopf-Texten brauchen `bt:Override` statt `Override`; sonst hätte das Microsoft 365 Admin Center beide Manifeste abgelehnt. Jetzt „The manifest is valid“ für Outlook und Word/Excel/PowerPoint.
- Geprüft: Registrierung mit dem neuen pdfmy Scan (Einträge für .docx, .msg, .jpg, .pdf und „Senden an“, danach sauber entfernt und die installierte Fassung wiederhergestellt); Handy-Modus mit nachgebildetem Outlook für iOS in Chrome (390 px breit: Anhang gelistet, PDFMy mit 2 Seiten im Add-in, zurück zur E-Mail). **Nicht geprüft:** echtes Outlook auf dem Handy, echter Mac und echtes Linux.

### PDFMy in LibreOffice, Nextcloud und ONLYOFFICE (app-v256)
- **LibreOffice / Collabora Office** (download/pdfmy-libreoffice-1.0.0.oxt, ab 7.0): *Datei → In PDFMy öffnen* (nach „Exportieren als“) und Symbol in der Symbolleiste. Writer, Calc, Impress und Draw speichern das Dokument als PDF in einen Arbeitsordner auf dem Rechner (%LOCALAPPDATA%PDFMyOffice bzw. Cache-Ordner, nicht in OneDrive, nach einem Tag gelöscht) und öffnen es über pdfmy Scan (`--open`, Mac: App PDFMy, Linux: pdfmy-open) in PDFMy. Ohne pdfmy Scan: Hinweis, Ordner und pdfmy.de öffnen. Texte in 40 Sprachen.
- **Nextcloud-App** (download/pdfmy-nextcloud-1.0.0.zip, Nextcloud 28–35): Dateiaktion *In PDFMy öffnen* für PDF, Bilder und Office-Dateien. PDFMy öffnet sich mit `?quelle=nextcloud`, fragt einmal mit der Server-Adresse nach und übernimmt die Datei; *In Nextcloud speichern* legt eine PDF als neue Version derselben Datei ab (alte Version bleibt), andere Formate als PDF daneben (freier Name). Ohne Bündelung (eigener Code, keine Nextcloud-Bibliothek).
- **ONLYOFFICE-Plugin** (download/pdfmy-onlyoffice-1.0.0.plugin, ONLYOFFICE Docs ab 7.4): *Plugins → PDFMy → In PDFMy öffnen* – ONLYOFFICE erzeugt das PDF auf dem eigenen Server (GetFileToDownload), PDFMy übernimmt es. In den Desktop-Programmen liefert ONLYOFFICE Plugins kein PDF (Hersteller) – dort Hinweis auf den Drucker „PDFMy“.
- **PDFMy:** neue Gastgeber-Schnittstelle „host-pdfmy“ (js/pro.js) für Nextcloud und ONLYOFFICE mit Rückfrage vor dem Öffnen, Ergebnis nur an die Herkunft der Datei. COOP für `?quelle=nextcloud|onlyoffice` wie bei mysupermail; der Service Worker holt solche Aufrufe jetzt vom Server – die gespeicherte index.html trug COOP same-origin und hätte das öffnende Fenster getrennt (betraf auch mysupermail.app bei wiederkehrenden Besuchern).
- Anleitung auf „PDFMy in Firmen verteilen“, Frage in der Hilfe, Datenschutzerklärung Nr. 6e. Tests: tests/addins.test.js (Pakete, Sprachen, Menüposition). Geprüft: LibreOffice 25 mit installierter Erweiterung (Testprofil) – Writer, Calc und Impress erzeugen PDFs, Menüeintrag registriert; Nextcloud-Ablauf in Chrome mit nachgebildetem WebDAV (öffnen, Rückfrage, 2 Seiten, Speichern als neue Version, Statusmeldung); ONLYOFFICE-Plugin mit nachgebildetem Plugin-API (Docs: PDF geöffnet, ohne Speichern-Knopf; Desktop: Hinweis). **Noch nicht in echter Nextcloud und echtem ONLYOFFICE Docs geprüft; Menüeintrag in LibreOffice nicht in der Oberfläche angesehen.** Nextcloud-App-Store verlangt eine AGPL-kompatible Lizenz – Entscheidung GF.

### Browser-Erweiterung für Firefox (app-v255, Erweiterung 1.1.0)
- **Firefox-Fassung** der Erweiterung „PDFMy – PDFs direkt öffnen“: derselbe Code wie für Chrome und Edge, eigenes Manifest (Hintergrundskript, Kennung pdfmy-erweiterung@mentor-group.de, ab Firefox 140, keine Datensammlung). Paket download/pdfmy-firefox-1.1.0.xpi zum Einreichen bei addons.mozilla.org (Anleitung und Store-Texte: tools/pdfmy-extension/FIREFOX.md).
- Gemeinsamer Code: Viewer-Adressen anderer Firefox-Erweiterungen (moz-extension://) werden erkannt; Kontextmenü ohne Chrome-eigene Adressmuster; in Firefox schaltet das Popup das automatische Öffnen über die Willkommensseite ein (Firefox schließt das Popup bei der Rückfrage).
- erweiterung.html zeigt „Zu Firefox hinzufügen“, sobald die Store-Adresse in tools/site.json (firefoxAmo) steht; bis dahin der Hinweis, dass die Fassung bei Mozilla geprüft wird. Datenschutzerklärung Nr. 6 und Hilfe ergänzt.
- Geprüft: web-ext lint 0 Fehler/0 Warnungen; echter Firefox (vorübergehend geladen) – PDF-Link → PDFMy mit allen Seiten, Kennung entfernt; Chrome-Ende-zu-Ende-Test 15/15. **Noch nicht signiert:** Firefox installiert die Erweiterung erst nach Freigabe durch Mozilla (Konto der Mentor GmbH auf addons.mozilla.org).

### PDFMy in Outlook, Word, Excel, PowerPoint, Teams und Thunderbird (app-v254)
- **Outlook-Add-in:** Knopf „PDFMy“ beim Lesen und Verfassen. Anhänge (PDF, Bilder, Word, Excel …) öffnen sich in PDFMy in einem großen Office-Fenster – bearbeiten, unterschreiben, schwärzen. Beim Verfassen: PDF-Anhang bearbeiten und ersetzen, oder „Neues PDF anhängen …“ (scannen, fotografieren, zusammenfügen); **„An E-Mail anhängen“** in PDFMy gibt das fertige PDF direkt an die E-Mail zurück.
- **Word, Excel, PowerPoint:** Knopf „In PDFMy öffnen“ auf der Registerkarte „Start“. Word und PowerPoint übergeben das Dokument als PDF (von Office selbst erzeugt), Excel als Arbeitsmappe, die PDFMy umwandelt.
- **Teams:** PDFMy als persönliche App (download/pdfmy-teams.zip). **Thunderbird** (115+): Knopf „PDFMy“ und Rechtsklick auf Anhänge, beim Verfassen bearbeiten/ersetzen bzw. neues PDF anhängen (download/pdfmy-thunderbird-1.0.0.xpi).
- **Verteilung für Firmen:** Manifeste download/pdfmy-outlook.xml und download/pdfmy-office.xml für das Microsoft 365 Admin Center (Integrierte Apps), Teams Admin Center, Thunderbird-Richtlinie ExtensionSettings – beschrieben auf „PDFMy in Firmen verteilen“, Frage in der Hilfe.
- **Datenweg:** Die Datei geht nur vom Programm an PDFMy auf demselben Gerät (Office: Dialog-Nachrichten in Stücken; Thunderbird: Content-Script auf pdfmy.de), zurück ebenso. Neue Gastgeber-Schnittstelle in js/app.js (`pdfmy:host`, `pdfmy:host-action`, `pdfmy:host-result`), nur aus demselben Fenster oder vom Elternfenster derselben Herkunft. PDFMy zum Einbetten unter /einbetten.html (nur von pdfmy.de selbst und Teams einbettbar); die App unter / bleibt nicht einbettbar.
- **Ausnahme Leitplanke 2 (Entscheidung GF 15.11.2026):** Nur die Add-in-Seiten unter /office/ laden office.js von Microsoft – Pflicht für Outlook und für den Microsoft-Store; eigene Sicherheitsrichtlinie für /office/. Datenschutzerklärung Nr. 6e ergänzt.
- Neu: tools/pdfmy-office, tools/pdfmy-teams, tools/pdfmy-thunderbird, tools/addins.js (Manifeste in allen Sprachen), tests/addins.test.js. Geprüft: Übergabe in Stücken (300 KB, fehlendes Stück erkannt), Manifeste wohlgeformt mit vorhandenen Seiten, Teams-Paket und XPI vollständig, im Browser hin und zurück mit nachgebildetem Office (Dialog, „An E-Mail anhängen“) und nachgebildetem Thunderbird. **Noch nicht in echtem Outlook, Word, Teams oder Thunderbird geladen** (kein Testkonto); Microsoft-Prüfung der Manifeste (office-addin-manifest validate) steht aus.

### PowerPoint und Impress öffnen: Präsentationen in PDF wie im Original (app-v253)
- **.pptx, .ppsx, .potx und .odp** einfach öffnen oder ins Fenster ziehen (auch aus ZIP-Archiven und E-Mail-Anhängen): Jede Folie wird eine Seite mit fester Lage wie im Original – Folienmaster und Layouts, Platzhalter mit geerbter Lage und Schrift, Designfarben (inkl. Helligkeit/Tönung wie Office), Hintergründe, Textrahmen mit Umbruch (auch nach Bindestrich), Ausrichtung, Aufzählungen und Nummerierung (Wingdings-Zeichen umgesetzt), Zeilenabstand und automatische Verkleinerung, Tabellen (mit Office-Tabellenformat), Bilder mit Zuschnitt, vordefinierte und freie Formen, Linien mit Pfeilspitzen, Gruppen, Drehung und Spiegelung, SmartArt mit gespeicherter Zeichnung.
- **Diagramme aus den gespeicherten Werten:** Säulen, Balken (gruppiert, gestapelt, 100 %), Linie, Fläche, Kreis und Ring mit Titel, Legende, Achsen und Gitterlinien – in PowerPoint- wie in Impress-Dateien. Andere Diagrammarten erscheinen als beschrifteter Platzhalter.
- **Schriften mit gleicher Laufweite** wie Calibri, Arial, Times, Cambria, Courier (vendor/fonts/metric), fehlende Zeichen aus DejaVu – Zeilen brechen wie im Original. Der Text bleibt echter Text: durchsuchbar, kopierbar, Briefdaten ohne Texterkennung.
- Ausgeblendete Folien lässt PDFMy weg wie PowerPoint beim PDF-Export; Hinweis bei Platzhaltern und nicht lesbaren Bildern (EMF/WMF). GIF, BMP, WebP und SVG wandelt der Browser in PNG.
- Neu: js/slides.js (ohne Bibliothek, ZIP/XML über js/office.js), tests/slides.test.js. Geprüft gegen LibreOffice an einer mit python-pptx erzeugten Präsentation (Titel, Aufzählung in zwei Ebenen, Tabelle, Bild, Formen, gedrehter Pfeil, Linie, Diagramm, Gruppe, ausgeblendete Folie) und derselben Datei als .odp; im Browser über den normalen Öffnen-Weg (PPTX und ODP). **Noch nicht an echten Kundenpräsentationen gemessen; SmartArt-Zeichnungen ohne Testdatei geprüft.**

### Texterkennung: gemessen statt vermutet, körnige Handyfotos lesbar (app-v252)
- **Messkorpus mit Test-Gate** (tests/ocr-korpus, tests/ocr.test.js): sechs Briefe (Rechnung, Steuerbescheid, Mahnung, Beitragsanpassung, englische Rechnung, Kündigung) mit Grundwahrheit, gerendert als Scan unter festen Bedingungen – sauber 300 dpi, 200 dpi mit Rauschen, 150 dpi unscharf, schräg mit Lichtverlauf und JPEG-Artefakten, körniges Handyfoto (tools/ocr-korpus.ps1). tools/ocr-mess.js erkennt sie mit demselben Tesseract-Kern, derselben Bildaufbereitung und denselben Einstellungen wie die App und misst Zeichen- und Wortfehlerrate. Der Test schlägt an, wenn die Erkennung schlechter wird (gesamt ≥ 0,8 % oder eine Seite ≥ 2 % Zeichenfehler).
- **Körnige und ungleichmäßig belichtete Fotos:** Tesseract arbeitet jetzt mit örtlichem Schwellwert (Sauvola) statt einem für die ganze Seite; körnige Bilder (Körnung auf dem Papier gemessen) werden für die Erkennung leicht geglättet – das angezeigte und gespeicherte Bild bleibt unverändert. Ergebnis im Korpus: Zeichenfehlerrate gesamt **18,5 % → 0,40 %**, Wortfehlerrate 53,7 % → 2,9 %; das körnige Handyfoto von Zeichensalat (130 %) auf 0,96 %, die Erkennung dort 29 s → 7 s (Browser), Erkennungssicherheit 28 → 94. Saubere Scans unverändert.
- **Kein Modus „Genau“:** Verglichen mit `tessdata_best` (Fließkomma-Modelle, deu 8,6 MB, eng 15,4 MB): 0,37 % statt 0,40 % Zeichenfehler bei doppelter Rechenzeit und viermal größeren Dateien. PDFMy nutzt bereits die „best“-Modelle in kompakter Form (4.0.0_best_int); der Wechsel lohnt nicht. Restfehler sind Sonderzeichen („·“, „§“, „ş“) und O/0 in IBANs – eine Wörterbuch-Korrektur brächte dafür nichts.

### PDFMy in Firmen verteilen: pdfmy Scan still für alle Benutzer (pdfmy Scan 1.17.0, app-v251)
- **Installation für alle Benutzer:** `pdfmy-Scan-1.17.0.exe --install-all-users --quiet` (als SYSTEM oder Administrator, z. B. Intune, SCCM/MECM, Gruppenrichtlinie) legt pdfmy Scan unter C:\Program Files\pdfmy Scan an, startet es bei jeder Anmeldung, trägt es ins Startmenü und unter „Installierte Apps“ ein (Rückgabewert 0). Entfernen: `--uninstall-all-users --quiet`, die Einstellungen der Benutzer bleiben. Erkennung über HKLM\…\Uninstall\pdfmy-scan-machine (DisplayVersion).
- **Updates kommen von der IT:** Eine Installation für alle aktualisiert sich nicht selbst und zeigt keine Update-Hinweise – auch PDFMy nicht (pdfmy Scan meldet „managed“). Eine eigene Kopie, die ein Benutzer früher installiert hatte, tritt zurück: Ihr Autostart wird abgeschaltet, gestartet wird die Fassung für alle, ohne dass sich der Browser öffnet.
- **Richtlinien** unter HKLM\SOFTWARE\Policies\Mentor GmbH\PDFMy (DWORD): `DisableUpdates`, `DisablePrinter`.
- **Neue Seite „PDFMy in Firmen verteilen“** (firmen.html): Befehle, Erkennungsregel, Richtlinien, PDFMy als App per Browser-Richtlinie, Linux-Pakete per apt/dnf/zypper/pacman, Mac per Skript; verlinkt von Hilfe und Scanner-Seite.
- Geprüft im Testmodus (PDFMY_TEST_MACHINE: derselbe Ablauf in einem Testordner und unter HKCU, ohne das System zu ändern): Installieren, Ersetzen einer laufenden Fassung, Start mit „managed“, Zurücktreten einer Benutzerkopie, Richtlinie DisablePrinter, vollständiges Entfernen. **Noch nicht über Intune bzw. als SYSTEM auf einem echten Firmenrechner verteilt.**

## 2026-11-14

### Linux ohne Terminal auf jedem System: Pakete für Fedora, openSUSE, RHEL, Arch, Manjaro (app-v250, pdfmy Scan für Mac/Linux 1.7.2)
- **pdfmy-scan-linux.rpm** (Fedora, openSUSE, RHEL, Rocky, Alma, Mageia) und **pdfmy-scan-linux.pkg.tar.gz** (Arch, Manjaro, EndeavourOS) neben der .deb: Doppelklick → Softwareverwaltung (GNOME Software, Discover, YaST, Pamac) → „Installieren“ → Passwort. Gleiche Dateien und gleiches Verhalten wie die .deb (für alle Benutzer, PDFMy mit Logo im Menü, Herausgeber Mentor GmbH). Abhängigkeiten als Dateipfade und Perl-Module, damit sie unter Fedora (aufgeteiltes Perl, curl-minimal) wie unter openSUSE aufgehen.
- **PDFMy wählt das passende Paket:** Läuft pdfmy Scan schon, meldet es das System (aus /etc/os-release) – Updates kommen als richtiges Paket. Sonst Hinweis aus dem Browser (Firefox nennt Ubuntu/Fedora), Vorgabe .deb; die anderen Systeme stehen im Scan-Fenster daneben, die Wahl wird gemerkt.
- **Einrichtungsskript installiert selbst das Paket:** Mit Arbeitsoberfläche holt es das passende Paket und installiert es über gdebi, Pamac oder das Passwort-Fenster des Systems (pkexec mit apt, dnf, zypper, pacman). Nur wenn das nicht geht, richtet es pdfmy Scan wie bisher ohne Administratorrechte für den eigenen Benutzer ein.
- Download-Regeln: Pakete mit richtigem Typ, das Arch-Paket nie als „gzip-komprimiert“ ausgeliefert (sonst entpackt der Browser es beim Herunterladen).
- Gebaut ohne fremde Werkzeuge (tools/linuxpkg.js: RPM v4 mit Signaturkopf, SHA-256 je Datei und Inhalt; alpm-Paket mit .PKGINFO/.INSTALL). Geprüft mit tests/linuxpkg.test.js (Zerlegung wie rpm: Lead, Regionen, Ausrichtung, Prüfsummen, cpio gegen Dateiliste) und libarchive (bsdtar liest beide Pakete), Scan-Fenster im Browser mit Fedora-, Ubuntu- und Chrome-Kennung. **Noch nicht auf echtem Fedora/openSUSE/Arch installiert.**

### Linux ohne Terminal: Installationspaket für Mint, Ubuntu, Debian (app-v249)
- **pdfmy-scan-linux.deb:** Doppelklick → „Paket installieren“ → Passwort, fertig – kein Terminal mehr (Wunsch GF). Das Paket legt pdfmy Scan für alle Benutzer an (/opt/pdfmy-scan), startet den Scan-Dienst mit jeder Anmeldung und für bereits Angemeldete sofort, trägt „PDFMy“ mit Logo ins Anwendungsmenü und unter „Öffnen mit“ ein (Symbole, AppStream-Beschreibung mit Herausgeber Mentor GmbH) und empfiehlt die Scanner-Unterstützung (SANE, AirScan, avahi), die die Paketinstallation gleich mitbringt. Eine frühere Einrichtung per Skript wird abgelöst, Einstellungen und Geräteliste bleiben. Aktualisieren: neue .deb doppelklicken; Entfernen über die Anwendungsverwaltung.
- PDFMy bietet unter Linux jetzt das Paket an (Einrichtung, Scan-Fenster, Update-Hinweis, Scanner-Seite); das Skript bleibt für Fedora, openSUSE, Arch.
- **Einrichtungsskript vereinfacht** (Fehlerbericht 14.11.2026: „Es fehlen Perl oder curl“ unter Mint): Das Skript braucht kein curl mehr (Anfragen an pdfmy Scan über Perl, Downloads über curl oder wget). Läuft es auf Mint, Ubuntu oder Debian mit grafischer Paketinstallation, lädt es das Paket und öffnet die Paketinstallation – nur noch „Paket installieren“ klicken. Geprüft: Perl-Helfer gegen einen Testdienst mit derselben Host-Prüfung wie pdfmy Scan (Status, Öffnen mit Umlaut im Pfad, Standard-Programm, Fehler, kein Dienst), sh-Syntax.
- Gebaut ohne fremde Werkzeuge (tools/deb.js: ar, tar, gzip; feste Zeitstempel). Geprüft: Aufbau (ar-Reihenfolge, Rechte, root:root, md5sums), Syntax aller Paketskripte (sh -n) und des eingepackten Programms (perl -c), keine Windows-Zeilenenden. **Noch nicht auf einem echten Linux installiert** – Probe auf dem Mint-Rechner der GF steht aus.


### Linux: schlafende Scanner werden gefunden, „App herunterladen“ in Firefox (pdfmy Scan für Mac/Linux 1.7.1, app-v248)
- Fehlerbericht 14.11.2026 (Linux Mint, Firefox): Die Suche fand den Netzwerk-Scanner nicht. Wahrscheinliche Ursache: Das Gerät war im Tiefschlaf und auf diesem Rechner noch nie gefunden – pdfmy Scan weckte bisher nur bekannte Geräte, und die Netzsuche wartet nur kurz. Jetzt werden Geräte, die im Netz auf ARP antworten, aber keinen Port öffnen, geweckt (Verbindungsversuche, Wake-on-LAN) und mit längerer Wartezeit ein zweites Mal gefragt; das Protokoll nennt „Geweckt: … danach erreichbar: …“. Ausgeliefert mit app-v247.
- Firefox am PC zeigte keinen Knopf „App herunterladen“ (Firefox kann keine Web-Apps installieren). Jetzt erklärt der Knopf den passenden Weg: Linux/Mac mit pdfmy Scan – „PDFMy“ steht schon im Anwendungsmenü; ohne pdfmy Scan – Anleitung; Windows – Edge oder Chrome.
- Geprüft: ARP-Auswertung mit Beispieldaten (Linux und Mac), Perl-Syntax; Knopf im Browser mit Firefox-Kennung (Linux mit/ohne pdfmy Scan, Windows, Handy, Chrome unverändert) – 7 Prüfpunkte. Auf einem echten Linux-Rechner mit dem Scanner noch nicht getestet.

## 2026-11-12

### Gleichzeitig unterschreiben – Stufen (app-v247)
- **Mehrere Personen gleichzeitig** (wie die Routing-Reihenfolge bei DocuSign, aber ohne Server): Im Dialog bei einer Person „Gleichzeitig mit der vorherigen Person“ anhaken – gleiche Nummer = gleiche Stufe. Alle Personen der Stufe bekommen eine gemeinsame E-Mail mit derselben PDF; die nächste Stufe ist erst dran, wenn alle unterschrieben haben.
- **Ohne Server zusammenführen:** Jede Person sendet ihre Fassung mit „Unterschrieben – zurücksenden“ an den Absender. PDFMy merkt sich jede geöffnete Fassung im Browser des Absenders, zeigt „eingegangen / es fehlt noch“ und hängt mit „Zusammenführen und weitersenden“ die Unterschriften (Bild, Werte, Anlagen) inkrementell an – die von allen erhaltene Fassung bleibt Byte für Byte enthalten, „Echtheit geprüft“ gilt für alle. Nicht übertragbare Fassungen (anderes PDF-Programm) liegen unverändert als Anlage bei.
- „Ich bin …“, wenn PDFMy die Person am Gerät nicht kennt; Prüfprotokoll mit Stufe je Person und SHA-256 der zurückgesandten Fassung; Vorlagen merken „gleichzeitig“. Ohne Haken läuft alles exakt wie bisher.
- Geprüft: 5 neue Regressionstests (tests/stufen.test.js), Browser-Ablauf mit 38 Prüfpunkten (Max und Eva gleichzeitig, danach die Bank; Absender selbst in der Stufe; Zusammenführen, Echtheit, Prüfprotokoll, Nacheinander unverändert, Dialog in Handybreite), Signatur-Paket, Anlagen und Siegel unverändert grün.

### Anlagen vom Unterzeichner, schnelleres Öffnen aus Outlook und vom Drucker (app-v246)
- **Anlagen beifügen** (wie „Attachment“-Felder bei DocuSign): Im Dialog unter „Mehr“ „Bitte beifügen“ eintragen (z. B. Ausweiskopie, Vollmacht). Die unterschreibende Person sieht den Hinweis in E-Mail und Leiste und legt mit „Anlage beifügen …“ Dateien als Anlage in die PDF (höchstens 10 je Person, 25 MB zusammen); bis zum Weitersenden unter „Übersicht“ wieder entfernbar. Fehlt die angeforderte Anlage, fragt PDFMy vor dem Weitersenden nach. Name, Größe und SHA-256 stehen in der Anfrage und im Prüfprotokoll. Die Anlage wird angehängt – „Echtheit geprüft“ gilt weiter.
- **Öffnen aus Outlook und vom Drucker „PDFMy“:** Kann der Browser die übergebene Datei nicht lesen, fragt PDFMy sofort pdfmy Scan, statt erst fünfmal zu warten (spart 2–3 s). Für Ausdrucke eine eigene Meldung statt des Outlook-Hinweises.
- Geprüft: 5 neue Regressionstests (tests/anlagen.test.js), Browser-Ablauf mit 21 Prüfpunkten (Beifügen, Entfernen, Größengrenze, Anlage in der PDF, Fassung erhalten, Rückfrage, Prüfprotokoll, Nachreichen in 2 ms, Meldungen), Signatur-Paket (31) und Siegel (19) unverändert grün, Dialog in Handybreite ohne Überlauf.

## 2026-11-10

### pdfmy Scan 1.16.1: Outlook-Anhänge und Drucker „PDFMy“ öffnen wieder (app-v245)
- Fehler behoben (Fehlerbericht 10.11.2026): Seit dem 10.11. (offenbar mit einem Chrome-Update, Chrome 157) darf der Browser beim Öffnen Dateien aus den Programmordnern (AppData, ProgramData) nicht mehr lesen – dort legt pdfmy Scan die Kopie eines Outlook-Anhangs bzw. die Druckdatei ab. Die Ersatzsuche, mit der pdfmy Scan die Datei an PDFMy nachreicht, fand beide nicht: Die Kopie behielt das Änderungsdatum des Anhangs (bei älteren E-Mails außerhalb der 30-Minuten-Grenze), und der Druckordner wurde gar nicht durchsucht. Meldung: „… konnte nicht gelesen werden“.
- Jetzt zählt der jüngere Zeitpunkt (Änderung oder Anlage), und der eigene Druckordner wird zuerst durchsucht. Die Datei verlässt das Gerät weiterhin nicht; gesucht wird wie bisher nur nach genau diesem Dateinamen.
- Geprüft: Ersatzsuche in der gebauten Datei (alte Anhang-Kopie gefunden, Druckdatei gefunden; fremder Name, Platzhalter und wirklich alte Dateien abgewiesen). pdfmy Scan aktualisiert sich von selbst.

## 2026-11-09

### Abschluss versiegeln wie das „Certificate of Completion“ (app-v244)
- **Siegel nach der letzten Unterschrift:** PDFMy versiegelt die fertige PDF samt Prüfprotokoll – mit dem eigenen Zertifikat (PAdES, mit Zeitstempel B-T, falls eingeschaltet) oder ohne Zertifikat mit einem **Dokumentzeitstempel** (PAdES-DTS, RFC 3161 über pdfmy Scan; übertragen wird nur der SHA-256-Prüfwert). Automatisch, wenn der Absender als Letzter unterschreibt oder alles vor Ort läuft; sonst Knopf „Abschluss versiegeln …“ beim Öffnen der fertigen PDF, danach Angebot, die versiegelte Fassung allen zu senden.
- Das Siegel wird **angehängt** (inkrementell): Die Fassungen der einzelnen Personen bleiben Byte für Byte enthalten, „Echtheit geprüft“ gilt weiter. Die Übersicht zeigt „🔒 Versiegelt … seitdem unverändert“ bzw. „Siegel verletzt“; das Posteingangsbuch vermerkt das Siegel.
- **Prüfprotokoll als PDF/A:** eigene Datei im Archivformat PDF/A-2b für die Akte.
- **Signaturprüfung:** erkennt jetzt Dokumentzeitstempel (ETSI.RFC3161); mit Dateien aus Acrobat noch nicht gegengeprüft. Fehler behoben: Ein langer Grund oder Name einer Signatur (Umlaute, über etwa 50 Zeichen) wurde in der Prüfung nicht angezeigt.
- Geprüft: 5 neue Regressionstests (tests/siegel.test.js), Dokumentzeitstempel live mit DigiCert, Sectigo, DFN und FreeTSA (je gültig), Browser-Ablauf mit 19 Prüfpunkten (vor Ort mit Zeitstempel, per E-Mail mit Zertifikat, Fassung erhalten, veränderte Datei erkannt, Prüfprotokoll als PDF/A), PDF/A-Prüfung des Prüfprotokolls mit der eingebauten Prüfung (alle Punkte erfüllt).

### Unterschriften wie bei DocuSign – ohne Server (app-v243)
- **Zugangscode:** Die PDF reist auf Wunsch mit AES-256 verschlüsselt; PDFMy erzeugt einen Code mit 12 Zeichen, den der Absender auf einem zweiten Weg mitteilt (Telefon, SMS; am Handy direkt „Per SMS senden“). Beim Weitersenden und Weitergeben wird mit demselben Code verschlüsselt. Eingabe in PDFMy ohne Rücksicht auf Groß-/Kleinschreibung und Leerzeichen.
- **Kalender:** Beim Senden .ics mit Terminen zum Nachfassen (nach 3 und 7 Tagen, Fristtag, Ablauf; Erinnerung 9 Uhr); an der E-Mail an die unterschreibende Person „Frist.ics“ mit Erinnerung am Vortag; im Posteingangsbuch „Kalender“.
- **Gültig bis:** Ablaufdatum der Anfrage; danach Hinweis beim Öffnen und Rückfrage vor dem Unterschreiben (ohne Server keine Sperre – so in der Hilfe beschrieben).
- **Zahlung anfordern:** Betrag, Empfänger, IBAN, Verwendungszweck; Text in den E-Mails und GiroCode (EPC-QR) auf der Seite „Prüfprotokoll“ nach der letzten Unterschrift. Kartenzahlung bewusst nicht (bräuchte einen Dienst).
- **Weitergeben an Vertretung** (Urlaub, andere Zuständigkeit): Person wird ersetzt, Felder bleiben, Absender in Kopie, „Vertretung für …“ im Prüfprotokoll.
- **Zurückziehen** im Posteingangsbuch: E-Mail „bitte nicht mehr unterschreiben“, Eintrag erledigt; zurückkommende Fassungen zeigen beim Absender „zurückgezogen“.
- **Vor Ort unterschreiben lassen:** Tablet oder Laptop weiterreichen, optional mit PIN zum Zurückholen; die Person zeichnet selbst, die gespeicherte Unterschrift des Absenders wird nie angeboten und nicht verändert. Mehrere Personen nacheinander vor Ort oder Rest per E-Mail; am Ende PDF mit Prüfprotokoll („vor Ort, Gerät des Absenders“) und Kopie an alle.
- Geprüft: 7 neue Regressionstests (tests/sigpaket.test.js), Ablauf im Browser mit 31 Prüfpunkten (Verschlüsselung, Öffnen mit Code, Weitergeben, Weitersenden, Zurückziehen, Vor Ort mit PIN, GiroCode mit jsQR gelesen, Ablauf), Dialog am PC und in Handybreite ohne Überlauf.

### Stabiler Start ohne Netz, Android-App vervollständigt (app-v242)
- Fehler behoben: Mit einer anderen Oberflächensprache als Deutsch blieb die App bei hängendem Netz (WLAN ohne Internet, Funkloch, Anmeldeportal) 2,8 s leer, erschien dann deutsch und wechselte erst nach 4,3 s in die eigene Sprache. Das Wörterbuch kommt jetzt sofort aus dem Gerät (gemessen: 0,6 s, gleich in der richtigen Sprache); veraltete Wörterbücher ersetzt jedes Update anhand der Prüfsummen.
- Android-App (Handy und Tablet): Hilfe und Rechtstexte jetzt in allen Sprachen auch offline (vorher nur deutsch); Versionsanzeige und Version im Fehlerbericht (fehlten).
- Geprüft: Start ohne Netz am PC (0,6 s) und in der Handyansicht (1,7 s), hängendes Netz, App-Umgebung ohne Internet auf Deutsch und Englisch – jeweils Öffnen, Texterkennung, Hilfe ohne Fehler.

### Schnellerer Start beim ersten Besuch (app-v241)
- Der Browser lud die rund 40 Programmdateien bisher streng nacheinander (gemessen auf pdfmy.de: 3–7 s bis „bereit“, davon der größte Teil Warten). Jetzt kündigt die Seite alle Dateien im Kopf an, der Browser lädt sie gleichzeitig; die Reihenfolge der Ausführung bleibt gleich. Lokal gemessen: alle Dateien nach 0,2 s angefordert statt verteilt über 9 s.
- Wiederkehrende Besuche starten wie bisher aus dem Offline-Speicher.

### Keine Datei geht beim Laden verloren (app-v240)
- Fehler behoben: Der Knopf „Öffnen“ ist sichtbar, bevor PDFMy fertig geladen ist (beim ersten Besuch oder im langsamen Netz mehrere Sekunden). Eine in dieser Zeit gewählte Datei ging still verloren; beim Hineinziehen öffnete der Browser sie womöglich selbst und verließ PDFMy.
- Jetzt merkt sich PDFMy früh gewählte oder hineingezogene Dateien (Mauszeiger „lädt“) und öffnet sie, sobald es bereit ist – auch Kamera-Fotos.

### Leerseiten-Erkennung genauer (app-v239)
- Fehler behoben: Seiten mit hellen oder farbigen Grafiken (Pastell-Logo, Farbfläche, Textmarker, Comic-Seite) galten als „leer“, weil nur dunkle Pixel zählten – beim Speichern war „leere Seite(n) weglassen“ dann vorab angehakt und die Seite wäre verloren gegangen.
- Jetzt zählt auch Farbe und jede Fläche, die deutlich vom Papier abweicht. Blass durchscheinende Schrift der Rückseite (dünne Striche) gilt weiterhin als leer.

### Photoshop-Dateien öffnen, Dateinamen behalten (app-v238)
- PDFMy öffnet Photoshop-Dateien (PSD, PSB): Übernommen wird das gespeicherte Gesamtbild in Originalfarben (RGB, Graustufen, CMYK, Indiziert, Bitmap; 8/16/32 Bit). Ohne „Kompatibilität maximieren“ gespeicherte Dateien und nicht unterstützte Farbmodi melden einen klaren Hinweis.
- Fehler behoben: Geöffnete Bilder behielten ihren Namen beim Speichern nicht („Rechnung Telekom.jpg“ wurde zu „Scan_Datum.pdf“) – die Namensregel für Bilder war seit dem Usability-Umbau wirkungslos. Jetzt gilt sie wie bei PDFs; ZIP- und CBZ-Archive geben ihren Namen weiter. Nichtssagende Namen von Kameras und Scannern, Scanner-Eingang und Überwachter Ordner bleiben beim Namen aus den Briefdaten.
- Fehler behoben: Kurz nach Mitternacht trugen „Scan_Datum.pdf“, Posteingangsbuch-Export, Stapel-ZIP und Antwortbriefe noch das Datum des Vortags (UTC statt Ortszeit).

## 2026-11-08

### ZIP und Comic-Archive (CBZ) öffnen (app-v237)
- PDFMy öffnet ZIP-Dateien und Comic-Archive (CBZ) direkt: Das Archiv wird im Browser ausgepackt, die enthaltenen PDFs, Bilder und Dokumente werden in natürlicher Reihenfolge der Dateinamen geöffnet („Seite 2“ vor „Seite 10“). Nichts verlässt das Gerät.
- Comic-Seiten bleiben unverändert (kein Zuschneiden, kein Geraderichten, Originalfarben); Begleitdateien wie ComicInfo.xml, Mac-Systemdateien und Archive im Archiv bleiben liegen.
- Schutz vor ZIP-Bomben: höchstens 2000 Dateien und 1500 MB ausgepackt, sonst ein klarer Hinweis; verschlüsselte Archive werden mit Hinweis abgelehnt.

### Fünf neue Werkzeugseiten für die Suche
- Neu auf pdfmy.de (in allen 41 Sprachfassungen): „PDF drehen“, „Excel in PDF“, „PDF zuschneiden: weiße Ränder entfernen“, „Bilder aus PDF extrahieren“ und „PDF in Text“. Die Funktionen gab es in PDFMy schon – es fehlte nur eine Seite, die Suchende finden. Jede Seite führt mit einem Klick ins passende Werkzeug.
- Alle Aussagen der Seiten am Programm geprüft (z. B. Ränder werden beim Speichern abgeschnitten, Bilder aus PDF speichert direkt, ein Bild einzeln, mehrere als ZIP; Excel: sichtbare Blätter mit Zahlen- und Datumsformaten, keine Diagramme).
- Die neuen Seiten werden nach der Auslieferung automatisch per IndexNow gemeldet.

### Absturzschutz auch für große Dokumente (app-v236)
- Bisher sicherte der Absturzschutz Dokumente über 300 Seiten still gar nicht – wer an einem großen Dokument arbeitete, verließ sich auf eine Sicherung, die es nicht gab. Gemessen: 1.200 Textseiten sichert PDFMy in 1,1 s; die Grenze richtet sich jetzt nach der Größe (400 MB) statt nach der Seitenzahl.
- Scanseiten: Jede Sicherung zerlegte bisher alle Seiten neu in Schrift- und Hintergrundebene (150 Scanseiten: 31 s – bei jeder Änderung). Jetzt kodiert die Sicherung jede Seite einmal als JPEG und verwendet das Ergebnis wieder, solange die Seite unverändert ist (gleiches Beispiel: einmal 27 s, danach 4 s).
- Große Dokumente (über 300 Seiten oder 40 MB) werden nach 15 s Ruhe und höchstens einmal pro Minute gesichert, damit das Bearbeiten nicht stockt; beim Verlassen wird wie bisher sofort gesichert.
- Über 400 MB sagt PDFMy einmal je Dokument, dass der Absturzschutz nicht greift und man zwischendurch speichern sollte – statt still nichts zu tun.

### Kamera-Scan: Hinweis auf Spiegelungen und zu wenig Licht (app-v235)
- Spiegelung auf dem Blatt (glänzendes Papier, Deckenlampe, Blitz): PDFMy erkennt ausgebrannte Stellen im erkannten Blatt und rät schon vor der Aufnahme, das Handy etwas schräg zu halten oder das Licht von der Seite kommen zu lassen. Ist die Seite trotzdem mit Spiegelung aufgenommen, bekommt ihr Vorschaubild den gelben Rahmen wie bei unscharfen Seiten – antippen, prüfen, ggf. löschen.
- „Zu dunkel“ erscheint jetzt auch, wenn das Blatt schon erkannt ist (vorher nur bei der Suche), mit Hinweis auf die Taschenlampe, wenn das Gerät eine hat.
- Gleichmäßig sehr helles Papier gilt nicht als Spiegelung; einzelne helle Punkte zählen nicht. Die Aufnahme wird nie verworfen, es bleibt ein Hinweis. Alles im Gerät berechnet.

### Schneller in Bing & Co. gefunden: IndexNow
- Anlass: Statistik 10.10.–08.11.2026 – nur 0,5 % der Besuche kommen über Suchmaschinen. Technisch war die Website schon gut auffindbar (Sitemap mit 1.678 Adressen, hreflang für 41 Sprachfassungen, eigene kanonische Adresse, übersetzte Titel und Beschreibungen, strukturierte Daten).
- Neu: Nach jeder Auslieferung meldet `tools/deploy.py` die geänderten öffentlichen Seiten per IndexNow an Bing, Yandex, Seznam u. a. (Bing beliefert auch DuckDuckGo, Yahoo, Ecosia sowie die Suche von ChatGPT und Copilot). Schlüsseldatei `338cffd73ed849d192fa0f2825371a35.txt` im Webspace.
- Nur beim Ausliefern auf dem eigenen Rechner, nie im Browser der Nutzer; gemeldet werden nur Adressen öffentlicher Seiten (keine Downloads, Zählseiten oder die interne Fassung). Ein Fehler bricht die Auslieferung nicht ab.

### Schlanke Fußleiste am Handy (app-v234)
- Am Handy war die Fußleiste drei Zeilen hoch (Links, „Bereit.“, „Fehler melden“). Jetzt eine Zeile (29 px): Impressum, Datenschutz, Barrierefreiheit, „offline bereit“ und „Fehler melden“ als Symbol. Hilfe, Weiterempfehlen, Werkzeuge usw. stehen im Menü „Mehr“. Zeigt die Statuszeile eine Meldung (z. B. beim Speichern), hat sie Vorrang vor den Links. Am PC unverändert.
- Trennpunkte zwischen den Links kommen jetzt aus dem Stil – ausgeblendete Links hinterlassen keine doppelten Punkte.

### Fehler behoben: Download von pdfmy Scan lieferte eine Webseite statt der .exe
- Meldung aus den Philippinen: „pdfmy Scan 1.16.0 ist keine .exe – nach dem Download landet man wieder auf der Webseite. 3 Downloads, keine Installation.“
- Ursache: Eine noch geöffnete ältere PDFMy-Fassung verlinkt die Datei der Vorversion (`pdfmy-Scan-1.15.0.exe`), die beim Ausrollen von 1.16.0 gelöscht wurde. Für fehlende Dateien lieferte der Server die Startseite aus – sie wurde als „Download“ gespeichert.
- Lösung: `download/.htaccess` leitet alte Versionsnummern von pdfmy Scan und der Browser-Erweiterung auf die aktuelle Datei um (302); fehlt im Download-Ordner trotzdem eine Datei, kommt eine klare Meldung statt der Startseite.

### Weiterempfehlen-Hinweis erst nach 60 Nutzungstagen (app-v233)
- Der einmalige Hinweis „Gefällt Ihnen PDFMy? Empfehlen Sie es weiter“ kommt jetzt erst nach 60 statt 10 Tagen, an denen PDFMy geöffnet wurde (Vorgabe GF 08.11.2026). Bereits gezählte Tage bleiben erhalten.

### PDFMy weiterempfehlen und klarere Erweiterungsseite (app-v232)
- **Weiterempfehlen:** *Mehr → PDFMy weiterempfehlen …* und ein Link „Weiterempfehlen“ in der Fußzeile von pdfmy.de. Auf Handy, Tablet und in Windows (Chrome, Edge) zuerst das Teilen-Menü des Geräts, sonst E-Mail, WhatsApp, LinkedIn, XING, Facebook, X und „Link kopieren“ mit vorbereitetem Text.
- Datenschutz: einfache Links statt Teilen-Knöpfen der Netzwerke (die senden schon beim Laden Daten) – erst der Klick öffnet den Dienst, PDFMy zählt nichts.
- Nach 60 Tagen Nutzung (gezählt werden Tage, an denen PDFMy geöffnet wurde – nur Anzahl und letzter Tag, im Gerät) einmal nach einem erfolgreichen Speichern ein dezenter Hinweis „Gefällt Ihnen PDFMy? Empfehlen Sie es weiter“ – danach nie wieder (Vorgabe GF 08.11.2026).
- Erweiterungsseite: Nutzen zuerst, großer Download-Knopf, „Brauche ich das?“ (PDFMy geht auch ohne) und eine Beruhigung zum „Entwicklermodus“. Anlass: 62 Seitenaufrufe, 1 Download (Statistik 10.10.–08.11.2026, viele Aufrufe von Crawlern).
- Teilen-Dialoge: Untertitel im Hauptknopf ohne Transparenz (Kontrast, axe).

## 2026-11-07

### Drucker „PDFMy“ ohne Aufwand (pdfmy Scan 1.16.0)
- Anlass: „Der Druck auf PDF funktioniert nicht“ – Druck aus Outlook auf „PDFMy“, es passierte nichts. Untersuchung: Ein Druck, der nicht ankommt, blieb bisher still liegen, ohne Meldung und ohne Hinweis auf die Ursache.
- **Erkennung am Anschluss:** pdfmy Scan findet seinen Drucker am Druckordner-Anschluss statt am Namen. Vorher blieb ein Druck still liegen, wenn der Drucker umbenannt wurde oder der Name nicht zum Benutzernamen passte (geprüft: umbenannter Drucker druckt jetzt wie gewohnt).
- **Selbsttest:** pdfmy Scan prüft Druckwarteschlange, Windows-Treiber, Druckordner und den Zustand des Druckers (angehalten, Fehler, hängender Auftrag). Bei einem Problem meldet es sich einmal am Tag mit der Ursache; im Symbol unten rechts steht dann fett **„Drucker „PDFMy“ reparieren …“**.
- **Reparieren mit einem Klick:** legt Drucker und Anschluss neu an, leert hängende Aufträge, startet die Druckwarteschlange und schaltet „Microsoft Print to PDF“ selbst ein, falls es abgeschaltet ist – eine Windows-Bestätigung, kein Fenster „Windows-Features“ mehr.
- **Rückmeldung:** Sobald Windows einen Druck auf „PDFMy“ annimmt, erscheint unten rechts „Druck kommt – PDFMy öffnet das Dokument gleich …“. Vorher sah man einige Sekunden lang nichts.
- **Updates ohne Klick:** pdfmy Scan installiert geprüfte Updates (SHA-256 und Signatur „Mentor GmbH“) selbst, wenn gerade nichts gescannt oder gedruckt wird, und meldet danach kurz „automatisch aktualisiert“. Klappt es nicht, wird das Update wie bisher angeboten. Das erste Update von 1.15 auf 1.16 braucht noch einmal den Klick.
- `/status` meldet zusätzlich `printerProblem` (Grundlage für eine spätere Anzeige in PDFMy).
- Hilfe: Absatz „Drucker „PDFMy“ ohne Aufwand“, dazu der Hinweis zu Remotedesktop: Ein Drucker mit „(redirected)“ gehört zum Gerät, von dem aus man sich anmeldet.

### Verkleinern: ehrliche Größenanzeige (app-v230)
- Bei „PDF verkleinern“ zeigte der Speichern-Dialog für schon schlanke Dateien z. B. „≈ 5 KB (Original: 2 KB)“ – als würde die Datei größer. Gespeichert wurde in diesem Fall längst das unveränderte Original, die Anzeige rechnete aber anders. Jetzt rechnet sie wie das Speichern und sagt: „≈ 2 KB – die Datei ist schon optimal komprimiert, das Original bleibt unverändert“.
- Anlass: Durchgang „Verkleinern“ als neuer Nutzer; iLovePDF und Smallpdf melden in diesem Fall ebenfalls „bereits optimiert“.

### App startet sofort, auch ohne Netz (app-v229)
- Die installierte App (Handy, Tablet, PC) startet jetzt immer sofort aus dem Gerätespeicher. Vorher fragte sie bei jedem Start jede App-Datei zuerst beim Server an – ohne Zeitlimit. Im Flugmodus ging das schnell, aber im WLAN ohne Internet, bei schwachem Mobilfunk oder hinter einem WLAN-Anmeldeportal wartete der Start, bis das Netz aufgab: Die App lud scheinbar immer neu oder startete gar nicht.
- Updates bleiben automatisch: Bei jedem Start prüft der Browser im Hintergrund, ob es eine neue Fassung gibt, lädt sie vollständig und mit Prüfsummen geprüft und wechselt, wenn nichts in Arbeit ist (sonst „jetzt neu laden“).
- Übrige Dateien (z. B. Wörterbücher, Hilfe) kommen weiter frisch vom Server; antwortet das Netz nicht binnen 4 Sekunden, gilt die gespeicherte Fassung.

### Aufgaben ohne Büro-Ballast (app-v228)
- Wer auf der Startseite eine einfache Aufgabe wählt (Zusammenfügen, Unterschreiben, Verkleinern, Seiten organisieren, Aufteilen, Stempeln, Passwort, Druckformate …), sieht jetzt nur, was die Aufgabe braucht: Die rechte Leiste mit Briefdaten, Ablage, Schlüsseldaten und erkanntem Text bleibt zu, und „Ablegen & nächster“ (legt einen Brief ab und trägt ihn ins Posteingangsbuch ein) wird nicht angeboten. „Speichern“ ist damit auch am Handy der Hauptknopf.
- Mit dem Pfeil am rechten Rand oder der Taste ] lässt sich die Leiste in der Aufgabe trotzdem öffnen. Beim normalen Öffnen, beim Scannen und bei Formularen (die Felder stehen rechts) ändert sich nichts; die gemerkte Einstellung der Leiste bleibt erhalten.
- Anlass: Durchgang „PDFs zusammenfügen“ und „PDF unterschreiben“ als neuer Nutzer. Klicks wie bei iLovePDF (Kachel, Dateien, „Fertig & speichern“, „Speichern“), aber vorher viel Büro-Oberfläche, die für diese Aufgaben nicht gebraucht wird.

### Einfacher Einstieg: kein Einrichtungsfenster beim ersten Besuch (app-v227)
- Beim ersten Besuch öffnete sich bisher sofort das Fenster „Willkommen bei PDFMy“ mit vier Büro-Einstellungen. Wer nur schnell PDFs zusammenfügen oder unterschreiben wollte, musste es erst wegklicken, und es verdeckte die Werkzeuge. PDF24, iLovePDF und Smallpdf zeigen sofort die Werkzeuge.
- Jetzt steht auf der Startseite nur ein schmaler Hinweis „Für die Post im Büro: … Einrichten …“. Ein Klick öffnet die bekannte Einrichtung, ✕ blendet den Hinweis dauerhaft aus. Bestehende Nutzer sehen ihn nicht.
- Die Fußzeile zeigt „pdfmy Scan: nicht gestartet“ nur noch, wenn pdfmy Scan auf diesem Gerät schon einmal lief. Vorher sah jeder Webbesucher diese Meldung, die wie ein Fehler wirkte.

## 2026-11-06

### Absturzschutz: jede Sicherung für sich (app-v226)
- Der Absturzschutz legt jedes gesicherte Dokument unter einem eigenen Schlüssel im Gerätespeicher ab. Bisher standen alle (bis zu 5) Sicherungen in einem Wert, und jede Sicherung schrieb sie alle komplett neu – bei mehreren großen Dokumenten Hunderte MB je Änderung. Jetzt wird nur das geänderte Dokument geschrieben.
- Sicherungen aus älteren Fassungen werden beim nächsten Start einmal umgezogen und lassen sich wie bisher wiederherstellen. Fehlt eine gesicherte Datei, meldet PDFMy das, statt ein leeres Dokument zu öffnen.

### Große PDFs schneller öffnen (app-v225)
- Beim Öffnen sucht PDFMy Signatur und Markierungen direkt in den Bytes der Datei, statt sie bis zu dreimal komplett in Text umzuwandeln. Das Ergebnis wird gemerkt; die Signaturprüfung liest die Datei nicht noch einmal ein, wenn keine Signatur darin steht.
- Große komprimierte PDFs (ab 8 MB) lädt PDFMy nur noch dann zusätzlich mit pdf-lib, wenn pdf.js darin tatsächlich Markierungen findet.
- Gemessen (Prüfschritte beim Öffnen, Median aus 5 Läufen): 60 MB 1,6 s → 0,07 s, 200 MB 4,9 s → 0,24 s; kleine Dateien unverändert. Signierte PDFs bleiben unangetastet (geprüft: Signatur gültig, Datei bytegleich).

## 2026-11-01

### Kommentare aus anderen Programmen in der Kommentarliste (app-v224)
- Neu: **Kommentare und Markierungen** zeigt auch Kommentare, die andere PDF-Programme angelegt haben – Acrobat-Notizzettel, Textkommentare, Formen, Stempel, Freihand, Dateianhänge – mit Autor, Datum, Antworten und Status (nur Anzeige). Filter „Aus anderen Programmen“, Suche und „Als Text kopieren“ schließen sie ein.
- Bisher waren solche Kommentare zwar auf der Seite sichtbar, fehlten aber in der Liste; Antworten und Status waren gar nicht zu sehen.

### QR-Code einfügen: GiroCode und Link (app-v223)
- Neu: **QR-Code einfügen** (Mehr-Menü) – GiroCode nach EPC-Standard (Version 002) auf eine vorhandene PDF setzen, z. B. auf die eigene Rechnung aus Word: Empfänger, IBAN (geprüft), BIC, Betrag und Verwendungszweck; Vorschau im Dialog, Vorschläge aus dem erkannten Dokument, eigene Bankdaten nur auf dem Gerät gemerkt. Alternativ QR-Code mit Link oder Text.
- Der Code wird als Bild mit Ruhezone und Alternativtext eingefügt (PDF/UA), lässt sich verschieben und skalieren; PDFMy liest den eigenen GiroCode aus der gespeicherten PDF wieder.

### Antworten und Status bei Kommentaren (app-v222)
- Neu: In **Kommentare und Markierungen** lassen sich Notizen und Markierungen **beantworten** und mit einem **Status** versehen (Offen, Angenommen, Abgelehnt, Abgebrochen, Erledigt) – wie die Kommentar-Verläufe in Acrobat. Filter nach Status, Suche auch in Antworten, „Als Text kopieren“ mit Verlauf.
- Beim Speichern werden Antworten und Status als PDF-Kommentare nach ISO 32000 geschrieben (Text-Anmerkungen mit /IRT bzw. /StateModel Review) – Acrobat, Foxit und Co. zeigen den Verlauf. Notizen mit Verlauf erscheinen dort zusätzlich in der Kommentarliste.
- Beim Öffnen übernimmt PDFMy Antworten und Status, die andere Programme zu Markierungen geschrieben haben.
- Auf dem Notizzettel stehen Antworten unter dem Text und der Status in der Kopfzeile (auch im Ausdruck und als Bild).
- Behoben: Zeilenumbrüche in Notizen gingen in der gespeicherten PDF verloren (Text lief in einer Zeile weiter).

### Zwei-Seiten-Ansicht (app-v221)
- Neu: **Zwei Seiten** nebeneinander (Knopf über der Seite, Taste D) – fortlaufend wie ein aufgeschlagenes Buch; Bearbeiten auf der gewählten Seite wie gewohnt, Scrollen und Seitenwahl laufen mit. Einstellung bleibt gespeichert; unter 600 px Breite automatisch eine Seite. Vorbild: Acrobat „Zweiseitenansicht“, Edge/Chrome-PDF-Ansicht.

### Formulardaten und Serienausfüllung (app-v220)
- Neu: **Formulardaten** im Formular-Bereich – Eingaben als XFDF (Acrobat-kompatibel, ISO 19444-1) oder CSV (Excel) speichern; XFDF, FDF, CSV und Excel wieder laden, auch in ein leeres Exemplar. Felder werden über den Namen zugeordnet (auch ohne Groß/klein, Leer- und Satzzeichen oder über die Kurzinfo des Felds).
- Neu: **Serienausfüllung** – ein Formular aus einer Tabelle (CSV/Excel) für viele Empfänger ausfüllen; je Zeile eine PDF, zusammen als ZIP, Dateiname mit wählbarer Spalte. Bisher vor allem in Acrobat Pro (Datenzusammenführung) und Sejda (kostenpflichtig) – bei PDFMy kostenlos und ohne Upload. Logik in `js/formdaten.js`, Tests in `tests/formdaten.test.js`.
- Meldung nach dem Schließen: „1 Seite“ / „90 Seiten“ statt „Seite(n)“.

### Meldung „geschlossen“ aufgeräumt (app-v219)
- Nach dem Schließen eines Dokuments steht die Meldung mit „Wieder öffnen“ auf einer Zeile: lange Dateinamen werden in der Mitte gekürzt (Anfang und Endung bleiben lesbar, voller Name als Tooltip), die Knöpfe brechen nicht mehr um.

### Für Kanzleien und Steuerberater: Frist berechnen, Belegnummer, Bewirtungsbeleg (app-v218)
- Neu: **Frist berechnen** (Mehr-Menü und „Berechnen“ neben dem Frist-Feld) – Berufung, Revision, Einspruch gegen Versäumnisurteil/Vollstreckungsbescheid/Strafbefehl/Bußgeldbescheid, sofortige Beschwerde, Kündigungsschutzklage, Einspruch gegen Steuerbescheid, Klage FG/VG, Widerspruch und eigene Fristen. Mit Vorfrist, Feiertagen des Bundeslands (nur landesweite), Monatsletztem, Bekanntgabe am vierten Tag (§ 122 Abs. 2, § 122a AO, § 41 VwVfG) und vollständigem Rechenweg; Kalenderdatei mit Fristablauf und Vorfrist. Rechenlogik in `js/fristen.js`, Tests in `tests/fristen.test.js`.
- Neu: **Belegnummer** im Stempel-Werkzeug – fortlaufend je Vorsatz, „Alle Belege nummerieren“ für alle geöffneten Dateien; bereits nummerierte Belege behalten ihre Nummer (keine Lücken).
- Neu: **Bewirtungsbeleg ausfüllen** – Angaben nach § 4 Abs. 5 Satz 1 Nr. 2 EStG als eigene Seite direkt hinter der Gaststättenrechnung, Vorschläge aus der erkannten Rechnung und „Meine Angaben“.
- Doppelt angelegtes Symbol in der Symboldatei entfernt (aus app-v217, ohne sichtbare Folgen).

### Seite zuschneiden, robusteres Speichern und Ausrollen (app-v217)
- Neu: **Seite zuschneiden** – Ausschnitt aufziehen (z. B. Paketlabel aus A4), auf alle Seiten übertragen, beim Speichern wird die Seite verlustfrei auf den Bereich gesetzt (MediaBox/CropBox, Text und Grafik bleiben Vektor). Bisher gab es nur „Weiße Ränder entfernen“ (automatisch). Vorbild: Acrobat, PDF24, iLovePDF, Sejda, Stirling-PDF.
- Speichern hängt nicht mehr ohne Meldung, wenn der Browser eine Seite mangels Speicher nicht umwandeln kann – stattdessen eine verständliche Meldung (alle Umwandlungen über eine gemeinsame Funktion mit Zeitlimit).
- PDF-Erzeugung läuft nacheinander: Der Absturzschutz konnte bisher parallel zu „Speichern in Graustufen“ laufen und die Ausgabe teilweise farbig machen bzw. den Barrierefreiheits-Bericht verfälschen. Der Absturzschutz wartet jetzt, bis ein Speichervorgang fertig ist.
- pdfmy Scan: alle Aufrufe mit Zeitlimit (Abfragen 15 s, Aufträge 3 min) – die Oberfläche bleibt nicht mehr auf „wird vorbereitet …“ stehen. „In Office-Programm öffnen“ meldet Fehler beim Erzeugen des Dokuments richtig statt „pdfmy Scan antwortet nicht“.
- Offline/Update: Der Service Worker prüft beim Installieren jede geladene Datei gegen die veröffentlichte Prüfsumme (eine mitten im Hochladen erwischte Datei wird erneut geladen statt dauerhaft gespeichert) und lädt Bibliotheken am HTTP-Cache vorbei. Das Ausrollen ersetzt Dateien atomar (Zwischendatei, dann umbenennen) und lädt `sw.js` als letzte Datei hoch.
- Sicherheit: pdf.js zeichnet Schriften ohne `eval` (zweite Sicherung neben der CSP); die lokale Fassung (`start.ps1`) liefert dieselbe Content-Security-Policy wie pdfmy.de.
- Sprachen: Das Wörterbuch der Oberflächensprache wird offline vorgehalten; fehlt es doch (offline erstmals gewählt), erscheint ein Hinweis statt still deutscher Oberfläche.
- KONZEPT.md auf den Stand gebracht (erledigte Punkte als erledigt markiert).
- Posteingang, Fristen-Zeile: „Fristen“, das Abzeichen „Dringend (N)“ und die Art des Schreibens (z. B. „Bescheid“) erscheinen jetzt in der gewählten Oberflächensprache (gemeldet mit Bildschirmfoto, bulgarische Oberfläche); Absender bleiben unverändert.

### Versionsnummer schon beim ersten Besuch, Ausrollen mit Protokoll (app-v216)
- Die Versionsnummer steht unten rechts jetzt sofort und auch beim allerersten Besuch (vorher erst nach dem zweiten Laden bzw. nach der Abfrage von pdfmy Scan). „Nach Updates suchen“ nennt die Nummer mit („Sie haben die neueste Version (v216, Stand …)“).
- Startseite „Neu in PDFMy“: neuer Punkt „Saubere Scans“ (Schatten, Lochungen, graue Ränder).
- Verschlüsselte PDFs: zusätzlicher Test für Hex-Zeichenketten (`tests/pdfcrypt-strings.test.js`); die gemeldete Rechnung besteht nach dem Speichern als PDF/A die veraPDF-Prüfung (PDF/A-2b und PDF/UA-1).
- Ausrollen: `tools/deploy.ps1` schreibt jeden Lauf nach `.deploy/logs` (nicht im Repository), `tools/prerender.js` protokolliert ebenfalls dorthin und versucht eine fehlgeschlagene Seite ein zweites Mal; ein Abbruch nennt Code bzw. Signal.

### Verschlüsselte PDFs: Schrift wieder lesbar (app-v215)
- Fehler aus dem Fehlerbericht vom 03.11.2026 behoben: Bei manchen PDFs mit Rechte-Schutz (RC4, ohne Öffnen-Passwort) erschien der Text als Kästchen, auch in „Erkannter Text“. Ursache: Die Bibliothek pdf-lib-crypt entschlüsselte Zeichenketten mit Escape-Folgen, ohne diese vorher aufzulösen. Dadurch wurden die Schriftangaben unbrauchbar.
- Korrektur in `vendor/pdf-lib-crypt.min.js`, vermerkt in `vendor/licenses/_cantoo_pdf-lib.txt`. Test: `tests/pdfcrypt-strings.test.js`. Mit der gemeldeten Rechnung geprüft.
- Versionsnummer sichtbar: Unten rechts steht jetzt z. B. „PDFMy v215 · 03.11.2026 15:30“, ebenso im Menü und im Fehlerbericht („Version 215, Stand …“). So lässt sich bei Rückfragen sofort sagen, welche Fassung läuft.
- Ausrollen: Das Vorab-Übersetzen der Webseiten bricht einen hängenden Browser-Befehl nach 60 Sekunden ab (`tools/prerender.js`), statt den Build endlos zu blockieren.

### Saubere Seiten bei Scans und Handyfotos (app-v214)
- Farbdokumente: Schatten und Lichtverlauf werden ausgeglichen, Logos behalten ihre Farbe. Farbiges Papier bleibt unverändert.
- Lochungen werden entfernt, wenn mindestens zwei gleich große runde Flecken auf einer Linie am selben Rand liegen und daneben kein Text steht.
- Schmale graue Ränder werden weiß. Farbige und breite Randstreifen bleiben. Der Modus „Original“ ändert nichts davon.
- Geprüft mit Testbildern und `tests/imaging.test.js`. Mit echten Handyfotos noch nicht gemessen.

### Scan-Dialog: Papierquelle verständlich (app-v213)
- „Vorlage“ heißt jetzt „Papier liegt“ mit „Automatisch erkennen“, „im Einzug“ und „auf dem Glas“ (Meldung GF). Der Hinweis darunter nennt, was der gewählte Scanner tatsächlich tut. Geräte ohne Einzug scannen fest vom Glas.
- Offen: Echte Erkennung über WSD ist nicht eingebaut. Dort versucht PDFMy zuerst den Einzug, dann das Glas.

### Lücken geschlossen (app-v212)
- Neuaufbau einer PDF: Seitenbezeichnungen, benannte Sprungziele, Ebenen und XMP-Metadaten bleiben erhalten. Struktur-Tags bleiben, wenn alle Seiten einer einzigen Datei ohne Umwandlung in Bilder gespeichert werden. Der Speichern-Dialog warnt nur noch, wenn wirklich etwas verloren geht.
- Formulare: Auswahlfelder mit Exportwerten zeigen den richtigen Eintrag und speichern den Exportwert.
- Suche: auf Seiten begrenzbar, zum Beispiel „2-5, 8“. „Alle markieren“ gilt weiter für das ganze Dokument.
- Öffnen: RTF (nur Text) und XPS (Text und Bilder, vereinfacht).
- Kamera: „Ecken anpassen“ und Hinweis bei zu wenig Licht.
- Beschädigte PDFs: Eine unlesbare Seite bricht das Öffnen nicht mehr ab, die übrigen Seiten kommen an und die fehlenden werden genannt.
- Gemessen, Werte in KONZEPT.md: Geschwindigkeit, Grenzen der Reparatur, Vergleich Word nach PDF mit LibreOffice.
- Offen bleibt: Struktur-Tags bei Teilmengen und zusammengefügten Dateien, Verarbeitung der Kamera im Hintergrund, DjVu, CBZ und PSD, Abläufe über mehrere Werkzeuge. Word nach PDF bleibt vereinfacht.

### Fehlende Aufgaben aus dem PDFCraft-Vergleich (app-v211)
- Neu: „Abwechselnd zusammenfügen“ für getrennt gescannte Vorder- und Rückseiten, mit „Zweite Datei umdrehen“.
- Neu: „Zusammenfügen und verkleinern“.
- Stapelverarbeitung: drei fertige Vorlagen (Zur Weitergabe vorbereiten, Graustufen und verkleinern, Seitenzahlen ergänzen).
- „Funktion suchen“ findet „Versteckte Daten entfernen“ jetzt auch unter „Anmerkungen entfernen“.
- Bewusst nicht gebaut: Linearisieren (große neue Bibliothek oder eigener PDF-Schreiber, kaum Nutzen bei lokalen Dateien) und ein visueller Workflow-Editor (Leitplanke 4).

### Zwischenstand beim Kamera-Scan (app-v210)
- Jede Aufnahme liegt sofort im Browser-Speicher des Geräts. Stürzt der Browser vor „Fertig“ ab, bietet die Startseite den Scan unter „Nicht gespeicherte Arbeit“ an. Gelöscht wird beim Verwerfen, sobald der Absturzschutz die Seiten übernommen hat oder gespeichert wurde, sonst nach 7 Tagen.
- Absturzschutz: Speicherfehler wurden verschluckt, die Warnung „Gerätespeicher voll?“ erschien deshalb nicht. Jetzt wird der Fehler gemeldet.
- „Nicht gespeicherte Arbeit“: neu „Alle verwerfen“.
- Fristen auf der Startseite: Längere Angaben wie „seit 103 Tagen überfällig“ überlappen den Text nicht mehr (Meldung GF).

### Kamera-Scan robuster (app-v209)
- Aufgenommene Seiten liegen bis „Fertig“ als JPEG im Speicher statt unkomprimiert. Lange Stapel sollen dadurch den Tab seltener zum Absturz bringen. Nach „Fertig“ braucht die Weiterverarbeitung weiter viel Speicher.
- Der Bildschirm bleibt während des Scannens an, wo der Browser das erlaubt.
- Nach einer Unterbrechung startet die Kamera neu, wenn das Bild steht.
- Unscharfe Seiten bekommen einen gelben Rahmen und einen Hinweis. Die Seite bleibt erhalten.

### Keine stillen Verluste (app-v208)
- Kamera-Scan (Meldung GF): Die Zurück-Geste und das Herunterziehen zum Neuladen konnten die Seite verlassen. Jetzt bleibt die Kamera mit ihren Aufnahmen offen. Ohne offenes Dokument gingen die Aufnahmen vorher ohne Nachfrage verloren; das Verlassen fragt nun nach.
- Speichern-Dialog: nennt vorab, wenn Ebenen, Struktur-Tags, Seitenbezeichnungen oder XFA-Teile verloren gehen oder PDF/A Formularfelder fest übernimmt und Anhänge verwirft. Beim Öffnen eines XFA-Formulars erscheint ein Hinweis.
- Suche: „ß“ und „ss“ gelten als gleich, neu „Nur ganze Wörter“, Wortgruppen werden auch in der Suchleiste gefunden und markiert. Gilt einheitlich für Markieren, Ersetzen und „Alle Treffer schwärzen“.
- Leseposition: PDFs ab 5 Seiten öffnen auf der zuletzt gelesenen Seite (nur Prüfsumme und Seitenzahl, nur im Browser).
- Datenschutzerklärung Nr. 6c nennt die Mentor Group.
- Offen bleibt: Ebenen, Tags und Seitenbezeichnungen beim Neuaufbau zu erhalten; Auswahlfelder mit Exportwerten; Grenzen der Reparatur.

### Mehr Aufgaben direkt auffindbar, neue Werkzeuge (app-v207)
- Anlass: Vergleich mit BentoPDF. Viele Funktionen standen nur im Speichern-Dialog. Neue Gruppe „Drucken und Format“ und neue Aufgaben, die auch „Funktion suchen“ findet, dazu neue Einstiegsseiten.
- Neu: Poster auf 4 oder 9 A4-Blättern, Farben umkehren, römischer Vorspann als Seitenbeschriftung, Seiten als Bilder (Text nicht kopierbar), „Für KI vorbereiten“ (Markdown mit Dokumentangaben, lokal).
- Grenze: „Seiten als Bilder“ ersetzt das Schwärzen nicht.
- Startseite: Der Hinweis auf eigene Angebote wechselt je Aufruf (Caller ID, Glasfaser, Cloud-Telefonanlage, KI-Telefonassistent, mySupermail, Mentor Consulting). Statisch, ohne Nachladen und ohne Zählung, mit ruhigerem Knopf.
- „Funktion suchen“ findet diese Aufgaben jetzt auch bei offenem Dokument.
- Leserkommentare bei Borncity ausgewertet (KONZEPT.md). In der Hilfe steht jetzt, dass PDFMy JavaScript aus PDFs nicht ausführt.

## 2026-10-31

### Tablet- und Handy-Ansicht (app-v206)
- Tablet: Die Fußzeile war breiter als der Bildschirm. Der Browser verkleinerte deshalb die ganze Seite, rechts und unten entstanden Ränder. Sie bricht jetzt um; „Strg K“ und der Link zur Browser-Erweiterung entfallen auf Touch-Geräten.
- Handy: Die Fußzeile ist nur noch etwa halb so hoch (Links in einer Zeile zum Wischen), der Einstieg bleibt sichtbar.
- Geprüft: 1183, 800 und 375 px ohne seitlichen Überlauf, axe hell und dunkel ohne Verstöße.

### Android-App, Vorbereitung (noch nicht veröffentlicht)
- tools/pdfmy-android: dieselbe Oberfläche als App, mit eigener Scannersuche (AirScan und WSD) im Gerät statt pdfmy Scan. Kein lokaler Server, kein offener Port.
- Geprüft gegen nachgebaute Scanner (test/run.sh) und mit nachgestellter App-Schnittstelle in der Oberfläche. Der Test auf einem echten Tablet mit echtem Scanner steht aus. Im Browser ändert sich dadurch nichts.


### Eigener Stil „Schreibtisch“ (app-v205)
- Anlass: Rückmeldung eines Lesers, die Webseite erinnere an PDF24. Auftrag GF: nicht vergleichbar, ein eigener, persönlicher Stil.
- Startseite: Briefschlitz als Einstieg statt Ablagefläche, Stempel „Bleibt hier – kein Upload“, Überschrift „Was soll mit Ihrer Post passieren?“, die Werkzeuge als Zeilen auf einem Blatt (Laufzettel-Optik) statt Kachelwand. Alle 27 Funktionen bleiben, Abläufe unverändert; das Abhaken mehrerer Schritte aus dem Entwurf ist noch nicht gebaut.
- Farben: Aktendeckel-Grün, Tinte, Stempelviolett, Rot nur für Warnungen; hell und dunkel, App und Webseiten.
- Schriften: Bricolage Grotesque, Instrument Sans, IBM Plex Mono (SIL Open Font License), lokal von pdfmy.de ausgeliefert und offline verfügbar; ersetzen Archivo und Source Sans 3. Griechisch und Kyrillisch nutzen wie bisher die Systemschrift.
- Pressebilder auf der Presseseite im neuen Stil neu erstellt (Startseite, Brief erkannt, Unterschrift, Text ändern).
- Getestet: axe hell, dunkel und Handy ohne Verstöße, kein seitlicher Überlauf, Schriften laden lokal, Dokumentansicht und Hilfe angesehen, frühere Prüfskripte.


### Prüfrunde 2: PDF-Korrektheit und Bedienung (app-v204)
Prüfung mit echten Läufen, pikepdf und veraPDF sowie im laufenden Programm (1366×800 und 360×800, hell/dunkel, en-GB, fr, ru).

**Schwärzen (hoch, Datenschutz)**
- Enthielt ein Dokument interne Links, blieb eine geschwärzte oder nicht mitgespeicherte Zielseite als verwaistes Objekt im Klartext in der Datei – unsichtbar in der Ansicht, aber auslesbar. Auch „Bereinigen“ und das Extrahieren einzelner Seiten waren betroffen.
- Behoben: Link-Ziele zeigen auf die Seiten der Ausgabe, alles vom Dokument aus nicht Erreichbare wird vor dem Speichern entfernt.

**Formulare**
- Wurde sonst nichts geändert, bleibt die PDF ausfüllbar – unverändert oder mit eingetragenen Werten (vorher ging das Formular beim Speichern verloren).
- Flache Fassung: Schaltflächen und versteckte Felder werden nicht mehr auf die Seite gemalt (versteckte Werte wurden sichtbar).
- Signaturfelder ohne Ansicht, Felder ohne Seite, Rich-Text-Felder: Die übrigen Eingaben bleiben erhalten, ein einzelnes Feld kostet nicht mehr das ganze Formular.
- Verschlüsselte PDF mit leerem Passwort: Feldnamen lesbar, Ausfüllen und Speichern funktionieren.
- Vollbild-Scan mit Formularfeldern oder Signatur wird nicht mehr als Bild übernommen.
- Schnelles Speichern verliert die letzte Eingabe nicht mehr; Auswahlfelder lassen sich wieder leeren.
- Rückfall beim Zeichnen: Mittelstufe zeichnet Kommentare ohne Felder (die bisherige Stufe entsprach dem Standard), mit Hinweis an den Nutzer.

**Weitere PDF-Korrekturen**: Eingefügte Inhalte richten sich nach dem sichtbaren Seitenbereich (CropBox); sehr große Seiten bleiben nicht mehr leer; PDF ohne Seiten bekommt eine klare Meldung.

**Bedienung und Barrierefreiheit**
- Hinweise (Fehler, „Wieder öffnen“, Update) liegen nicht mehr übereinander; am Handy volle Breite.
- „Mehr“ schließt mit Esc; nach Dialogen aus dem Menü bleibt der Fokus nicht im Nichts; Fokus springt auf „Wieder öffnen“, die Frist ruht unter der Maus.
- Zwölf Dialoge und das Passwortfeld haben einen Namen für Screenreader; scrollbare Bereiche sind per Tastatur erreichbar.
- Handy: Knopf „Formular ausfüllen“; untere Leiste und Kamera-Kopfzeile laufen nicht mehr über; lange Menütexte brechen um.
- Der Prüfbericht zur Barrierefreiheit öffnet sich nur noch nach „PDF barrierefrei machen“, beim Speichern als PDF/A genügt die Statuszeile.
- Weitere deutsche Reste übersetzt.

**Bug-Melder**: Bei leerer Beschreibung einmalige Rückfrage; die letzten 10 Meldungen stehen auch im E-Mail-Text.

**Getestet**: Klartextsuche in der Ausgabe (pikepdf), Link-Ziele im Seitenbaum, Formular-Beispieldateien, veraPDF PDF/A-2b und PDF/UA-1 je zwei Stichproben, axe in beiden Größen ohne Verstöße, frühere Prüfskripte ohne Rückschritt.

**Offen**: Ebenen (OCG), Struktur-Tags, XMP, Seitenbezeichnungen und benannte Ziele gehen beim Neuaufbau einer PDF verloren; PDF/A verwirft Formularfelder und Nicht-PDF/A-Anhänge ohne Hinweis; Reparatur beschädigter PDFs rettet teils nur Seiten mit eigener MediaBox; keine XFA-Warnung; Auswahlfelder mit Exportwerten zeigen beim Öffnen teils leer. Die Leistungsmessung ist abgebrochen und steht noch aus.

## 2026-10-26

### Formularseiten, die der PDF-Renderer nicht zeichnen konnte (app-v203)
- Anlass: zweiter Bericht zur selben Formular-PDF (51 Felder, 12 Seiten) nach app-v202 – die Datei öffnete jetzt vollständig (vorher 1 Seite), der Bericht nannte die Stelle genau: „Vorschau S. 4/5/6: Cannot read properties of null (reading '0')“.
- Ursache: Beim Zeichnen der Seiten mit Formularfeldern scheitert der PDF-Renderer an einzelnen Feldern dieser Datei. Betroffen waren Vorschau, Seitenansicht und alles, was Seiten rastert (Druck, Texterkennung).
- Behoben: Scheitert das Zeichnen, zeichnet PDFMy die Seite erneut – zuerst mit den gespeicherten Feldansichten, notfalls ohne Feldebene. Der Seiteninhalt erscheint immer; die Felder bleiben rechts ausfüllbar und werden beim Speichern eingetragen. Der Rückfall wird im Fehlerbericht mit Seitenzahl vermerkt.
- Getestet (Headless-Chrome): Formular-PDF mit künstlich scheiterndem Zeichnen – alle Seiten mit Vorschau, Rückfall im Bericht vermerkt. Nicht getestet: die Original-PDF (liegt nur beim Melder).


### Fehlerbericht 26.10.2026: Formular-PDF nur teilweise geöffnet, Dateinamen im Bericht lesbar (app-v202)
- Anlass: Bericht von Wolfgang-Udo Mertens (pdfmy Scan 1.15.0): Beim Öffnen einer PDF mit 51 Formularfeldern meldete PDFMy nach „Formular … erkannt“ den Fehler „Cannot read properties of null (reading '0')“ und „1 Seite(n) importiert. Nicht geöffnet: 1 Datei(en)“.
- Befund: Die Formularanzeige läuft zweimal (beim Erkennen und am Ende des Öffnens). Ein Fehler darin brach das ganze Öffnen ab bzw. ließ die Datei als „nicht geöffnet“ erscheinen; ebenso hätte ein Fehler beim Übernehmen vorhandener Markierungen oder beim Zeichnen der Vorschau einer Seite das Öffnen nach dieser Seite beendet. Die genaue Ursache im betroffenen Formular ließ sich ohne die Datei nicht nachstellen (Nachbau mit 51 Feldern – Text, Ankreuz, Auswahl, Liste, Optionsfelder – öffnet fehlerfrei).
- Behoben: Formularanzeige, Markierungen und Vorschau je Seite sind abgesichert – die Seiten werden immer übernommen, eine fehlende Vorschau wird später gezeichnet. Abgefangene Fehler beim Öffnen kommen jetzt mit Ort und Aufrufkette in den Fehlerbericht („Programmfehler seit dem Start“), damit ein erneuter Bericht die Stelle zeigt.
- Datenschutz: Dateinamen mit Leerzeichen wurden im Bericht nur ab dem letzten Leerzeichen unkenntlich gemacht („… Finanzamt Paderborn – Mertens W. und N. – Bescheid füt [Datei].pdf“). Jetzt werden geöffnete Dateinamen vollständig ersetzt, ebenso alles nach einem Pfadtrenner oder „: “ bis zur Endung.
- Getestet (Headless-Chrome): Formular mit 51 Feldern über 2 Seiten öffnet mit allen Feldern; mit künstlichem Fehler in der Formularanzeige werden beide Seiten übernommen, ohne „Nicht geöffnet“, Fehler mit Aufrufkette im Bericht; Unkenntlichmachen an den Originalzeilen des Berichts.

## 2026-10-25

### Restbefunde der Lückensuche (app-v201)
- Ablegen: Scheitert nur der Eintrag ins Posteingangsbuch, meldet PDFMy „✓ Abgelegt … Hinweis: Posteingangsbuch nicht aktualisiert“ statt „Ablegen fehlgeschlagen“ – vorher führte ein erneutes Ablegen zu einer Dublette.
- Neue Version einer abgelegten Datei: Ist die Datei gesperrt (z. B. auf dem Netzlaufwerk noch geöffnet), meldet PDFMy das, statt still eine zweite Datei anzulegen. Nur wenn das Original fehlt, wird wie bisher neu abgelegt.
- In Cloud-Ordner speichern: Fehler beim Erzeugen der PDF werden als solche gemeldet, nicht mehr als „pdfmy Scan antwortet nicht“.
- „Alle lokal gespeicherten Daten löschen“ warnt zuerst, wenn ein Dokument offen und nicht gespeichert ist (auch in einem anderen Reiter).
- Überwachter Ordner (Hotfolder-Fenster): kein automatisches Update-Neuladen mehr – das Fenster blieb sonst an „Seite verlassen?“ hängen und die Überwachung stand.
- Erinnerung an fällige Fristen (Systembenachrichtigung): Zusatz „und n weitere“ wird übersetzt.
- Getestet (Headless-Chrome): Löschen mit offenem Dokument → Warnung, Dokument bleibt; Hotfolder blockiert Update-Neuladen; frühere Prüfskripte (Reiter, Wieder öffnen, Update während Scan, Bug-Melder) ohne Rückschritt.


### Sicherheit: pdfmy Scan auf Terminalservern und Rechnern mit mehreren Benutzern (app-v200, pdfmy Scan 1.15.0, Mac/Linux 1.7.0)
Bei der Lückensuche bewusst offengelassen, jetzt behoben (Konzept und Leitplanken-Prüfung: KONZEPT.md Abschnitt 4, Risiko R16).
- Hoch: Auf Rechnern mit mehreren gleichzeitig angemeldeten Benutzern (Windows-Terminalserver/RDS, Mac/Linux mit mehreren Konten) konnte ein Prozess eines anderen Benutzers die lokale Schnittstelle ohne Origin-Kopf ansprechen – u. a. `/attachment`, `/log`, `/open-local`, `/quit`, `/sign`, `/maildraft`. Jetzt prüft pdfmy Scan bei jeder Verbindung, wem das andere Ende gehört, und lässt nur Prozesse des eigenen Benutzers zu (Windows: Verbindungstabelle → Prozess → Benutzer-SID, zusätzlich dieselbe Sitzung; Linux: `/proc/net/tcp`; Mac: `lsof`). Alle anderen erhalten 403, noch bevor der Inhalt gelesen wird; ist der Besitzer nicht ermittelbar, wird ebenfalls abgelehnt. Abgewiesene Anfragen stehen im Protokoll.
- Port je Benutzer: Ist 52880 belegt, nimmt pdfmy Scan den nächsten freien Port bis 52889 und merkt ihn in seinem Datenordner (`port.txt` bzw. `port`). Vorher belegte der zuerst angemeldete Benutzer den Port, und Scans, Doppelklicks und Signaturen des zweiten landeten bei ihm. Windows bindet den Port exklusiv (kein Mitbenutzen per SO_REUSEADDR).
- Web-App: fragt zuerst den zuletzt gefundenen Port, sonst 52880–52889 gleichzeitig; `/status` meldet `ownUser: true`. Ältere Helfer (ohne Prüfung) werden noch genutzt, PDFMy sucht dann einmal je Seitenaufruf nach einem eigenen neueren. Öffnen per Doppelklick sucht vor dem Abholen den eigenen Helfer.
- Doppelklick, Update, Deinstallation (Windows) sprechen nur den eigenen laufenden Helfer an (geprüft wird der Besitzer des lauschenden Ports); Mac-App „PDFMy“, Druck-Dienst „In PDFMy öffnen“, Linux-Starter und Einrichtung lesen den Port aus der Port-Datei.
- Support: `pdfmy-Scan.exe --peer-test` schreibt ins Protokoll, wie viele laufende Prozesse zugelassen bzw. abgelehnt würden.
- Getestet (Windows): Prozess eines anderen Benutzers (SYSTEM, Sitzung 0) → 403 auf allen Endpunkten, auch mit PDFMy-Origin; eigener Benutzer (curl, Browser) → 200; zweiter Helfer des anderen Benutzers auf 52881, beidseitig 403; Web-App wechselt selbst zum eigenen Helfer; Doppelklick startet den eigenen Helfer, statt die Datei dem fremden zu geben. Perl (Linux-Pfad, nachgebildete `/proc/net/tcp`): eigene UID 200, fremde und unbekannte 403, Ausweichport. **Offen:** Test auf einem echten Mac und Linux mit zwei Konten; Restrisiko eines vorsätzlich vorgeschobenen Fremd-Helfers auf 52880 (Abhilfe wäre eine Kopplung mit Einmal-Code – nur bei Bedarf).

### Lückensuche: Sicherheit, Datenverlust, Programmfehler (app-v199, pdfmy Scan 1.14.1, Mac/Linux 1.6.1)
Systematische Prüfung in drei Richtungen (Sicherheit; Datenverlust und stille Fehler; latente Programmfehler – mit Gültigkeitsbereichs-Analyse aller Skripte). Jeder Befund wurde im Code nachvollzogen, die Behebung getestet.

**Sicherheit (pdfmy Scan)**
- Hoch: `/attachment?name=*.pdf` lieferte dank Platzhalter die neueste PDF aus Outlook-Cache, Temp oder Downloads. Jetzt keine Platzhalter, nur exakter Dateiname.
- Hoch: DNS-Rebinding – der Host-Kopf wurde nicht geprüft; eine fremde Seite hätte nach Umleitung ihres Namens auf 127.0.0.1 lesend zugreifen können (Protokoll, Rechnername, Anhänge). Jetzt nur `127.0.0.1:52880`/`localhost:52880` (Windows und Mac/Linux).
- Update-Prüfung: Herausgeber genau verglichen (O=Mentor GmbH, L=Paderborn, C=DE statt Teilstring), Sperrprüfung der ganzen Zertifikatskette, Dateiversion der signierten Datei muss zur angebotenen passen (Schutz gegen Zurückstufen auf eine alte, signierte Fassung).
- Anfrageinhalt (bis 300 MB) wird erst nach der Herkunftsprüfung gelesen (Speicher-Angriff durch fremde Seiten). `/status?app=` ändert die Öffnen-Adresse nur noch mit PDFMy-Kopf. Entwicklungsadressen (localhost:8765/8766) nur noch im Test-Build bzw. mit `PDFMY_DEV=1`.
- Teilen-Ziel (`/teilen`): Anfragen, die erkennbar von einer fremden Website kommen, werden abgewiesen.
- Getestet: echte signierte Datei angenommen, als „9.9.9“ angeboten abgelehnt; Rebinding-Host, fremde Herkunft, Entwicklungsherkunft und Platzhalter → 403/404, PDFMy weiter 200 (Windows und Perl).

**Datenverlust**
- Reiterwechsel nahm Anhänge, Akte, Schlagwörter, eigene Felder und die Ablage-Herkunft nicht mit – sie gingen verloren oder rutschten in den anderen Reiter (Datenleck). Jetzt vollständig.
- Während Ablegen, Scan, Import oder PDF-Erzeugung kein Reiterwechsel/Schließen mehr („Bitte warten …“) – vorher wirkte das Ende des Vorgangs auf den falschen Reiter.
- Export als Text, Word, Bild … gilt nicht mehr als „gespeichert“ (nur PDF).
- Ablegen am Handy: 20 s „Wieder öffnen“, falls der Download still scheiterte; „Ersetzen“ im Öffnen-Fenster ebenso rückgängig zu machen, umgewandelte Bilder/Office-Dateien gelten danach nicht als gespeichert.
- Kein automatisches Update-Neuladen während eines Imports oder solange ein anderer Reiter ungespeichert ist; geteilte Dateien werden erst nach erfolgreichem Import aus dem Zwischenspeicher gelöscht.
- Kameraaufnahmen kommen beim Wechsel in den Hintergrund (Anruf, App-Wechsel) ins Dokument, statt mit der Seite verloren zu gehen.
- Absturzschutz meldet sichtbar, wenn er nicht sichern kann (z. B. Speicher voll). Fehler beim Öffnen mehrerer Dateien werden am Ende zusammengefasst.
- Service Worker: offline nur aus dem eigenen Speicher; ein fehlendes Skript wird nicht mehr als Startseite ausgeliefert.

**Programmfehler**
- Der Prüfdialog der E-Rechnung öffnete sich nicht (zwei beim Zusammenlegen der Prüfwege gelöschte Konstanten) – live seit app-v189.
- „Passt“ in der Kamera-Vorschau tat auf pdfmy.de nichts (Inline-Handler, von der Sicherheitsrichtlinie blockiert).
- „Foto mit dem Handy aufnehmen“ am Mac öffnete die Dateiauswahl statt der Kamera.
- 34 Fehlermeldungen blieben in allen Sprachen deutsch (zusammengesetzte Texte) – jetzt übersetzbar.

**Bewusst offen (Entscheidung bzw. eigener Umbau nötig)**: Zugriff anderer Benutzer desselben Rechners auf pdfmy Scan (Terminalserver; braucht Geheimnis je Sitzung), Selbst-Update für Mac/Linux, COOP-Ausnahme für die mysupermail-Anbindung, Empfangsbestätigung bei der Rückgabe an mysupermail.


### Geschlossenes Dokument wiederherstellen (app-v198)
- Anlass: Fehlerbericht vom Handy (Android) vom 25.10.2026, 11:53: „Bitte die Handyscann Funktion anschauen“. Protokoll: „5 Seite(n) mit der Kamera aufgenommen“, 5 s später „Bereit.“, Dokument mit 0 Seiten, keine Programmfehler.
- Befund: Die Seiten verschwinden nicht von selbst (nachgestellt: 5 Kameraseiten bleiben ohne Eingabe erhalten). „Bereit.“ entsteht nur durch Schließen des Dokuments – auf dem Handy über das große „ד oben neben dem Logo (oder einen Tipp aufs Logo) und „OK“ auf die Rückfrage. Die Rückfrage „… schließen? Es wurde noch nicht gespeichert.“ war leicht als „fertig/zurück“ misszuverstehen, und es gab keinen Rückweg.
- Behoben: Nach dem Schließen eines Dokuments erscheint 20 s lang „Wieder öffnen“ – alle Seiten, Angaben und Bearbeitungen kommen zurück (in einem neuen Reiter, falls inzwischen ein anderes Dokument offen ist). Die Rückfrage nennt die Zahl der Seiten und sagt, wie man sie behält („Abbrechen“, dann „Speichern“, „Ablegen“ oder „Teilen“). Schließen und Wiederherstellen werden protokolliert, damit ein Bericht künftig eindeutig ist.
- Hilfe (Mit dem Handy scannen) ergänzt.
- Getestet (Headless-Chrome, Handyansicht 360×800): Kamerascan mit 5 Seiten → „ד + OK → 0 Seiten, Hinweis „Wieder öffnen“ → 5 Seiten, weiterhin ungespeichert; axe ohne Verstöße. Nicht getestet: echtes Android-Gerät.


### Behoben: Scan ging verloren, wenn währenddessen ein Update kam (app-v197)
- Anlass: Fehlerbericht von Bodo Kopplin (Haus iT) vom 25.10.2026, 10:24: „wenn ich scannen will und kann nicht als PDF speichern“. Protokoll: Scanner (EPSON L5290, WSD) gefunden, kein Scan-Ergebnis, kein Fehler, Dokument mit 0 Seiten; um 10:23:46 „PDFMy wurde aktualisiert“ (Ausrollen von 09:39).
- Ursache: PDFMy aktiviert eine neue Fassung sofort durch Neuladen, wenn kein Dokument offen und kein Fenster geöffnet ist. Beim Scannen schließt sich das Scan-Fenster vor dem Scan, und bis die erste Seite ankommt, ist das Dokument leer – PDFMy hielt sich für untätig und lud mitten im Scan neu. Der Scan ging verloren, es gab nichts zu speichern.
- Behoben: Während eines Scans und während jedes Vorgangs mit Fortschrittsanzeige wird nicht neu geladen; das Update wird unten rechts angeboten („Neue Version verfügbar – jetzt neu laden“).
- Diagnose verbessert: Das Protokoll für „Fehler melden“ übersteht ein Neuladen im selben Tab (vorher war alles vor dem Update verloren, daher zeigte der Bericht nur „wurde aktualisiert“). Scan-Start (Gerät, Quelle, ein-/beidseitig, Farbe, Auflösung) und Scan-Fehler werden protokolliert.
- Unkenntlichmachen: Benutzernamen mit Leerzeichen (z. B. „Haus iT“) wurden nur bis zum Leerzeichen ersetzt – jetzt bis zum nächsten Pfadtrenner.
- Getestet (Headless-Chrome): Update während eines laufenden Scans → kein Neuladen, Knopf „jetzt neu laden“; ohne Vorgang → Neuladen, Protokoll erhalten; Unkenntlichmachen an „C:\Users\Haus iT\…“ und „/Users/Max Muster/…“. Nicht getestet: echter Scan mit dem EPSON L5290.


### Bug-Melder ausgebaut (app-v196, pdfmy Scan 1.14.0, Mac/Linux 1.6.0)
- Leitplanken-Prüfung in KONZEPT.md („Entschieden 25.10.2026: Bug-Melder ausbauen“). Versand unverändert per E-Mail aus dem eigenen Mailprogramm; nichts wird automatisch gesendet.
- Knopf „Fehler melden“ dauerhaft unten rechts in der Fußleiste (bisher nur „Mehr → Problem melden“).
- Nach einem unerwarteten Programmfehler bietet PDFMy einmal je Sitzung oben das Melden an; der Fehler ist im Bericht vorbelegt. Harmlose Meldungen (Browser-Erweiterungen, abgebrochene Vorgänge, ResizeObserver) lösen den Hinweis nicht aus.
- Formular: „Fehler“ oder „Verbesserungsvorschlag“, dazu „Was haben Sie gemacht?“, „Was ist passiert?“ (bei Vorschlägen „Was wünschen Sie sich?“), „Was hätten Sie erwartet?“ – alles freiwillig.
- Bericht: Programmfehler seit dem Start mit gekürzter Aufrufkette; interne Netzwerkadresse und Rechnername, wenn pdfmy Scan ab 1.14.0 (Mac/Linux 1.6.0) läuft (neu in dessen Protokoll-Abfrage `/log`). Benutzernamen in Pfaden mit Schrägstrich (Mac, Linux) werden jetzt ebenfalls unkenntlich gemacht.
- Öffentliche IP-Adresse: kennt der Browser nicht; sie ließe sich nur über einen Server oder Fremddienst ermitteln (Leitplanke 2) – nicht eingebaut.
- Hilfe-, Scanner- und Werkzeugseiten: Zeile „Fehler gefunden oder eine Idee? Fehler melden“ öffnet PDFMy mit dem Melde-Fenster (`?melden`, auch in den Sprachfassungen).
- Hilfe und Datenschutzerklärung (Nr. „Fehlerberichte“) ergänzt.
- Getestet (Headless-Chrome): Knopf sichtbar, Hinweis nach ausgelöstem Fehler, Fenster mit vorbelegtem Fehler und Aufrufkette, Umschalten auf Vorschlag, `?melden`, axe ohne Verstöße (Hinweis und Fenster); pdfmy Scan 1.14.0 portabel gestartet: `/log` liefert Netzwerkadresse und Rechnername.


### pdfmy Scan nur noch bei echter Änderung signieren
- Ursache: Das .NET-SDK schrieb die Git-Commit-Kennung in die Versionsangabe der exe („1.13.0+da0aa9c…“). Dadurch war die Datei nach jedem Commit anders, und deploy.ps1 signierte und lud pdfmy Scan bei jedem Ausrollen neu hoch, obwohl sich am Programm nichts geändert hatte (unnötige Signaturen, ~1 MB Upload, neue Prüfsumme in version.json).
- Behoben: `IncludeSourceRevisionInInformationalVersion=false` im Projekt. Geprüft: Build vor und nach einem Commit byte-gleich; Versionsangabe „1.13.0“ (die Versionsprüfung beim Selbst-Update vergleicht per StartsWith und bleibt gültig).
- Nachweis: `deploy.ps1 -DryRun` nach einem neuen Commit meldet „pdfmy Scan unverändert – signierte Fassung wiederverwendet“ und würde nur sw.js und die Prüfsummen hochladen.
- Nebenbei behoben: `deploy.ps1 -DryRun` brach ab, weil deploy.py die Zeichen „↑“/„✗“ in die Windows-Codepage schreiben wollte (jetzt „+“/„x“, nicht darstellbare Zeichen werden ersetzt).


### Datensparsamer Download-Zähler für pdfmy Scan (app-v195)
- Anlass: IONOS WebAnalytics zeigt Besucher, aber keine Downloads (nur die 20 meistbesuchten Adressen; Rohprotokolle legt IONOS für pdfmy.de nicht im Webspace ab). Leitplanken-Prüfung in KONZEPT.md („Entschieden 25.10.2026“).
- Beim Klick auf einen Download (App, Update-Hinweis, Einrichtung, Scanner- und Erweiterungsseite) ruft PDFMy zusätzlich eine leere, statische Zählseite ab: `download/zaehlung/windows.html`, `mac.html`, `linux.html`, `erweiterung.html`. Sie erscheint in WebAnalytics unter „Meist besuchte Seiten“. Kein Cookie, keine Kennung, kein Fremddienst, CSP unverändert.
- Nicht gezählt: automatische Updates von pdfmy Scan, Direktaufrufe per Terminal, Desktop-Ausgabe ohne Internet – die Zahlen sind eine Untergrenze und zählen Download-Klicks, nicht Installationen.
- Service Worker legt Downloads (.exe/.zip/.sh) nicht mehr im Offline-Speicher ab (sparte bisher unnötig Speicher auf dem Gerät).
- Datenschutzerklärung Nr. 3: IONOS WebAnalytics und die Zählseiten genannt (bisher fehlte der Hinweis auf die Zugriffsstatistik). Hilfe (Datenschutz und Sicherheit) ergänzt.
- Getestet (Headless-Chrome, lokaler Server): Windows-Knopf, Mac-Download per Skript, Linux-Link der Scanner-Seite – je genau ein Abruf der passenden Zählseite.

## 2026-10-24

### Handy: PDFMy beim Öffnen von PDFs anbieten (app-v194)
- Anlass: Android und iPhone boten PDFMy beim Öffnen einer PDF nicht an. Ursache: Die Dateizuordnung der App (file_handlers) gilt nur für Desktop-Chrome (Windows, Mac, Chrome OS); für Handys fehlte ein Teilen-Ziel.
- Android: Die installierte App ist jetzt Teilen-Ziel (share_target im Manifest) für PDF, JPEG, PNG, HEIC, TIFF und WebP. Der Service Worker nimmt die geteilten Dateien lokal entgegen (Zwischenspeicher `pdfmy-teilen`, nichts verlässt das Gerät), PDFMy öffnet sie mit Originalnamen und leert den Zwischenspeicher sofort. Bereits installierte Apps erhalten den Eintrag mit dem nächsten automatischen Update der App durch Chrome oder durch Neuinstallation.
- iPhone/iPad: Apple sieht für Web-Apps weder Teilen-Ziel noch PDF-Zuordnung vor; das ginge nur mit einer nativen App aus dem App Store. Hilfe beschreibt den Weg über „Öffnen“ und die App „Dateien“.
- Nebenbei behoben: Die Fußzeile zeigte seit der Update-Strategie „PDFMy Version pdfmy-dateien“ statt des Stands (Stand-Kennung jetzt als `__version__` im Speicher).
- Getestet (Headless-Chrome, Handyansicht): Teilen-Anfrage mit PDF → Datei im Zwischenspeicher → PDFMy öffnet sie (1 Seite, Originalname), Zwischenspeicher danach leer. Nicht getestet: echtes Android-Gerät.

### Chromebooks (Chrome OS) berücksichtigt (app-v193)
- Vorher: Chrome OS wurde nicht erkannt und landete im Windows-Zweig – Scan-Fenster, Einrichtung, Drucker, Office, Cloud-Ordner und PDF-Standard boten „pdfmy-Scan.exe“ an, die auf Chromebooks nicht läuft; die Fußzeile meldete „pdfmy Scan: nicht gestartet“.
- Jetzt (IS_CHROMEOS): Scan-Fenster mit eigenem Abschnitt – Scanner in Chrome OS einrichten, mit der App „Scannen“ in einen Ordner scannen und ihn als Scan-Ordner verbinden (kein Zusatzprogramm); Einrichtung beim ersten Start: „Scan-Ordner verbinden …“; Drucker: „Als PDF speichern“ bzw. „Öffnen mit → PDFMy“; Office: Datei speichern und mit einer Office-App öffnen (ONLYOFFICE aus dem Play Store, LibreOffice unter Linux); Cloud-Ordner: Google Drive in der App „Dateien“ als Ablageordner; PDF-Standard: über die installierte App (bietet die Installation an); keine pdfmy-Scan-Meldung in der Fußzeile. App-Installation („App herunterladen“) funktionierte schon (Chrome meldet die Installierbarkeit).
- Scanner-Anleitung (scanner.html#chromebook) und Hilfe um Chromebook ergänzt.

### Offline-Betrieb auf allen Gerätetypen (app-v192)
- Anlass: Offline-Betrieb am Handy funktionierte nicht. Prüfung (Headless-Chrome: Desktop, Android, iPhone-Kennung, Tablet; Einstiege Startseite, Werkzeugseite, Hilfe, englische Oberfläche): Werkzeug- und Hilfeseiten meldeten keinen Service Worker an (Besucher aus der Suchmaschine hatten offline nur die Fehlerseite); Einrichtung war Alles-oder-nichts (eine abgebrochene Datei → kein Offline-Betrieb, ohne Hinweis); keine Anzeige, ob PDFMy offline bereit ist; erst bei Bedarf geladene Dateien fehlten offline (iPhone-Fotos HEIC, Unterschrift- und Oberflächenschriften, Schriften für Word/„Text ändern“, OCR-Sprache der Oberfläche); Safari (iPhone/iPad) löscht den Speicher nicht installierter Websites nach ~7 Tagen.
- Behoben: Werkzeug- und Hilfeseiten melden den Service Worker an (tools/site/sprache.js) und sind offline abrufbar. Installation: App-Dateien Pflicht, Bibliotheken mit Wiederholung (Mobilfunk) – fehlt eine, installiert die Fassung trotzdem und lädt sie später nach (Aufbauend auf dem dauerhaften Speicher der Update-Strategie). Nach dem Start lädt die Seite im Hintergrund nach: Pflichtdateien, HEIC, Unterschrift-/Oberflächenschriften, Verschlüsselung, OCR-Sprache der Oberfläche; große Schriften (~10 MB) nur im WLAN bzw. ohne Datensparmodus. Anzeige „✓ Offline bereit“ unten rechts (mit Erklärung), Bitte um dauerhaften Speicher (navigator.storage.persist). iPhone/iPad: einmaliger Hinweis „Zum Home-Bildschirm“.
- Getestet: alle Gerätetypen und Einstiege offline – App startet (auch englisch), Texterkennung, Speichern, HEIC und Unterschriftschriften im Speicher; Werkzeug- und Hilfeseiten offline abrufbar. Nicht getestet: echtes Safari/WebKit und echte Geräte.

### Sichere Update-Strategie, Stufe 1 (app-v191, pdfmy Scan 1.13.0)
- Leitplanken-Prüfung und geplante Stufen 2/3 in KONZEPT.md („Entschieden 24.10.2026: sichere Update-Strategie – Stufe 1“).
- **Probelauf vor dem Ausrollen** (`tools/smoke.js`, `tools/cdp.js`): Die fertige Website wird lokal ausgeliefert und in Headless-Chrome geprüft – Startseite lädt die App, Kacheln, Service Worker registriert, PDF öffnen, als PDF und PDF/A erzeugen (PDF/A-Kurzprüfung ohne Fehler), Vorabprüfung beA, keine Skriptfehler, Handyansicht ohne seitlichen Überlauf. `deploy.ps1` lädt nur nach bestandenem Probelauf hoch. `-TestUrl <Adresse>` prüft eine schon hochgeladene Testadresse, `-Target test` lädt in ein Testverzeichnis (sobald `testDir`/`testUrl` in tools/site.json eingetragen sind; deploy.py `--subdir`).
- **Rückweg:** Jede Veröffentlichung wird als ZIP in `.deploy/releases` aufbewahrt (letzte 5); `deploy.ps1 -Rollback [-Release <Stand>]` lädt die vorige bzw. genannte Fassung nach einem Probelauf wieder hoch und protokolliert den Rückweg in docs/RELEASES.md.
- **Nur bei Änderung signieren:** Der Build von pdfmy Scan ist deterministisch; unveränderter Programmcode verwendet die schon signierte Datei weiter (`.deploy/sign-state.json`) – spart Signaturen und eine Fehlerquelle.
- **pdfmy Scan 1.13.0 prüft vor jedem Update die Signatur:** gültige Authenticode-Signatur (WinVerifyTrust), Herausgeber „Mentor GmbH“ (C=DE), neuere Version als installiert – sonst wird die Datei gelöscht und nicht gestartet (`UpdateTrust.cs`; Prüfung auch per `pdfmy-Scan.exe --verify-update <Datei> [Version]`). Getestet: echte signierte Datei angenommen; ältere Version, manipulierte Datei (0x80096010), unsignierte Datei (0x800B0100) und fremder Herausgeber (Microsoft) abgelehnt.
- **Zertifikatsprüfung für Internetverbindungen:** pdfmy Scan nahm bisher für alle HTTPS-Verbindungen jedes Zertifikat an (gedacht für Scanner mit selbstsignierten Zertifikaten). Jetzt nur noch für Geräte im eigenen Netz (private/lokale Adressen, Namen ohne Domain, .local); Verbindungen zu pdfmy.de werden normal geprüft.
- **Auslegung auf 100.000 Nutzer:** Der Service Worker behält den Offline-Speicher über Versionen hinweg (`pdfmy-dateien`) und lädt beim Update nur Dateien, deren SHA-256-Prüfsumme sich laut `pruefsummen.json` geändert hat; unveränderte Dateien werden aus den bisherigen Speichern übernommen, veraltete zur Laufzeit geladene Dateien (weitere OCR-Sprachen) entfernt. Gemessen: Update mit einer geänderten Datei lädt 0,41 MB statt 21,6 MB; offline läuft die App danach weiter. Geänderte Dateien kommen zuerst in einen Zwischenspeicher (`pdfmy-neu-<Stand>`) und werden erst beim Aktivieren übernommen – eine abgebrochene Installation (z. B. Funkloch) lässt den gespeicherten Stand unverändert (getestet: alter Service Worker bleibt aktiv, offline weiter nutzbar). `pruefsummen.json`/`.txt` und `sw.js` werden nie zwischengespeichert. pdfmy Scan fragt mit Zufallsversatz nach Updates (1–16 min nach dem Start, dann 6 h ± 45 min) und berücksichtigt die Freigabe in Stufen (`rollout` in version.json, `deploy.ps1 -ScanRollout <0–100>`; stabile Zufallszahl je Installation, manuelle Suche immer). Abschätzung Datenvolumen, IONOS-Grenzen und CDN-Auflagen in KONZEPT.md.
- **Handyansicht:** Der Probelauf fand auf der Live-Seite einen seitlichen Überlauf – die Fußzeile mit den Rechtslinks brach auf schmalen Bildschirmen nicht um (Seite 500 statt 390 px breit, dadurch auch der Einrichtungsdialog zu breit). Behoben (tools/build-web.js).
- Hilfe (Datenschutz und Sicherheit): Absatz „Sichere Updates“.

### Briefdaten nur bei Post, Aufgabenleiste (app-v190)
- Aus dem Usability-Gutachten (Schweregrad 2, Heuristiken „Ästhetik und minimalistisches Design“ und „Sichtbarkeit des Systemstatus“).
- Briefdaten (Datum, Typ, Absender, Betreff, Akte, Schlagwörter, eigene Felder, Zuständig, Frist, Wiedervorlage) erscheinen nur, wenn das Dokument wie Post aussieht: Scans, erkannte Frist/Betrag/IBAN/Wiedervorlage, Absender mit Datum oder Typ, eingetragene Akte/Schlagwörter, Autopilot. Sonst „Briefdaten eingeben (Absender, Frist, Akte …)“ zum Aufklappen; Dateiname immer sichtbar; Schlüsseldaten (Betrag, IBAN …) entsprechend auf- bzw. zugeklappt (Nutzerwahl bleibt).
- Aufgabenleiste über der Seite für die Kachel-Aufgaben Zusammenfügen, Seiten organisieren, Bilder in PDF, Schwärzen, Unterschreiben, Formular, Reparieren: nächster Schritt, passender Hilfsknopf (Weitere Dateien hinzufügen, Persönliche Daten finden, Mit meinen Angaben ausfüllen) und „Fertig & speichern“; schließbar, verschwindet beim nächsten Dokument.
- Getestet: Satzung (Briefdaten und Schlüsseldaten zu, Link öffnet und setzt den Fokus) und gescannter Brief (alles offen); Aufgabenleiste für drei Aufgaben auf 1280 und 390 px vollständig sichtbar, „Fertig & speichern“ öffnet den Speichern-Dialog; axe 0 (hell/dunkel, 1280/390 px); 210 Tests.

### Prüfwege zusammengelegt: alles in der Vorabprüfung (app-v189)
- Aus dem Usability-Gutachten (Heuristik „Ästhetik und minimalistisches Design“): „Für beA prüfen“, „Barrierefreiheit prüfen“ und „PDF/A prüfen“ gehen in der Vorabprüfung auf; die drei Menüeinträge und die Dialoge „Für beA prüfen“ und „PDF/A-Prüfung“ entfallen.
- Nichts geht verloren: beA-Profil mit eigenem Feld „Dateiname für das Gericht“ (Vorschlag nach ERVB, Prüfung beim Tippen), jede geöffnete Datei zusätzlich einzeln geprüft (bei mehreren Dateien), „beA-tauglich speichern“ immer verfügbar (auch ohne Fehler) und prüft die gespeicherte Datei erneut; neues Profil „PDF/A – alle Prüfpunkte“ mit jedem Punkt der PDF/A-Kurzprüfung einzeln (Kennung, Dateikopf, Verschlüsselung, Farbprofil, Schriften, Skripte, Aktionen/Medien, Kommentare, LZW, Transparenz, Anhänge, Titel); Hinweis bei Scans und Fotos (werden beim Beheben PDF/A und PDF/UA); Prüfbericht nach „Barrierefrei speichern“ bleibt als Fenster.
- Befehlssuche (Strg+K): „beA“, „Gericht“, „PDF/A prüfen“, „barrierefrei“, „BITV“, „ePA“, „GoBD“ finden die Vorabprüfung. Hilfe und Werkzeugseite PDF/A angepasst.
- Getestet: zwei geöffnete Dateien (beA: Gesamt + Einzeldateien), ungültiger Dateiname wird beim Tippen markiert, PDF/A-Profil mit 9 Einzelpunkten, Befehlssuche; axe 0 (hell/dunkel, 1280/390 px); 210 Tests.

## 2026-10-23

### Bedienung nach Usability-Gutachten verbessert (app-v188)
- Gutachten (Experten-Evaluation): kognitiver Walkthrough (8 Aufgaben, 2 Personas), heuristische Evaluation nach Nielsen (Schweregrade 0–4), ISO 9241-110:2020, Kennzahlen (Hick-Hyman, WCAG 2.5.8). Ergebnis und Grenzen in docs/ISO-Konformitaet.md.
- Schweregrad 3 behoben: Originaldateiname bleibt erhalten (nur Scans und nichtssagende Namen wie „Scan0001“, „IMG_1234“ werden aus den Briefdaten benannt) – damit prüft auch die beA-Prüfung den richtigen Namen. Werkzeugleiste am Desktop vollständig sichtbar (bricht um statt seitlich zu scrollen; Rückgängig/Wiederholen waren bei 1280 px verdeckt). Menü „Mehr“ im Editor vollständig sichtbar (Gruppen nebeneinander, ins Fenster geschoben; Hilfe und Einstellungen waren abgeschnitten).
- Schweregrad 2 behoben: Vorabprüfung „Automatisch beheben“ behebt im selben Fenster (Datei erzeugen, speichern, sofort erneut prüfen) statt einen zweiten Prüfdialog zu öffnen; Prüfung wartet auf die Texterkennung. Speichern-Dialog nennt die Aufgabe („Barrierefrei speichern“ mit Erklärung, warum die Datei größer wird); Prüfergebnis nach dem Barrierefrei-Speichern als Fenster statt nur in der Statuszeile. Klartext auf Kacheln („Akten nummerieren“ statt „Bates & Kopfzeile“, Passwortschutz, Vorabprüfung, E-Rechnung ohne Normkürzel).
- Startseite: 27 Kacheln in 7 benannten Gruppen (nichts versteckt); „Neu in PDFMy“ aktualisiert. Bilder-Dialog: „Weiter“ / „Ohne Beschreibung weiter“. Rückfrage beim Schließen: „Aktuelles Dokument verwerfen?“ statt „Brief“. Klickziele am Handy mindestens 24 px.
- Nachgemessen: keine verdeckten Werkzeuge bei 1280 px, Menü ohne seitlichen Überlauf, Dateiname „Angebot_word.pdf“ erhalten, Vorabprüfung behebt und prüft im selben Fenster; axe 0 (hell/dunkel, 1280/390 px); 209 Tests.
- Offen (mittlerer Aufwand, nächste Schritte): Prüfwege zusammenlegen (Für beA prüfen / Barrierefreiheit prüfen / PDF/A prüfen in der Vorabprüfung), Briefdaten-Feld nur bei erkannten Briefen, Aufgabenleiste statt Statuszeile, Test mit 5 Nutzerinnen und Nutzern (SUS).

### Vorabprüfung vor dem Versand: beA, ePA, BITV, GoBD (app-v187)
- Anlass: Recherche Berufsgruppen (Anwälte, Steuerberater, Ärzte, Behörden); Leitplanken-Prüfung in KONZEPT.md.
- Neu: „… Mehr → Vorabprüfung …“, Startseiten-Kachel „PDF vor dem Versand prüfen“, Werkzeugseite pdf-vor-dem-versand-pruefen.html. Profile (js/preflight.js): beA/Gericht (ERVB 2025, Bausteine aus js/bea.js), ePA (PDF/A-1/-2, höchstens 25 MB, keine aktiven Inhalte, keine Anhänge, Titel), Barrierefrei (PDF/UA-1/BITV, Bausteine aus js/a11ycheck.js; PDF/UA-Kennung Pflicht), Archiv GoBD (PDF/A-Kurzprüfung aus js/pdfacheck.js, unverschlüsselt, Text erkannt, Titel, Hinweise zu Signatur und E-Rechnung).
- Geprüft wird die Datei, wie sie gespeichert würde (unverändertes Original oder neu erzeugte PDF); Titel aus der Datei selbst.
- „Automatisch beheben“: beA-tauglich speichern, PDF/A „Klein“ (ePA), barrierefrei machen, PDF/A (GoBD). „Bericht als PDF speichern“: Ergebnis, Datum, Grundlage, SHA-256-Fingerabdruck.
- Tests: tests/preflight.test.js (beA mit gutem/schlechtem Namen und JavaScript, ePA/GoBD ohne PDF/A, BITV ohne Tags, Bericht); Browser: Word-Angebot (Fehler wie erwartet) und barrierefreie PDF/A-Fassung (alle Profile ohne Fehler außer Dateiname bei beA), Bericht gerendert; Abgleich mit veraPDF; axe 0 (hell/dunkel, 1280/390 px); 209 Tests.

### Barrierefrei: Bilder beschreiben, erweiterter Prüfbericht (app-v186)
- „PDF barrierefrei machen“ sucht vor dem Speichern auf jeder Seite Fotos, Logos und Grafiken (DocDetect.findFigures: farbige oder graue Flächen ohne erkannte Wörter, Papierhelligkeit berücksichtigt) und zeigt sie im neuen Dialog „Bilder beschreiben“ – Beschreibung eintragen (Logo oben: Absender vorgeschlagen) oder „Nur Schmuck – nicht vorlesen“.
- Beschriebene Bilder werden `Figure` mit Alternativtext und BBox, deckungsgleich über dem Seitenbild, in der Lesereihenfolge an ihrer Stelle (vor dem nächsten Textabschnitt darunter). Schmuck und nicht beschriebene Bilder bleiben Teil des Seitenbilds (Artefakt).
- Prüfbericht (js/a11ycheck.js): neu „Überschriften gekennzeichnet“ und „Tabellen haben Kopfzellen“ (BITV 2.0 / EN 301 549, Matterhorn 14 und 15); Meldung nach dem Speichern nennt beschriebene Bilder.
- Geprüft: Testseite mit Logo, Foto und Text → Struktur „Figure (Logo), H1, P, Figure (Foto), P“, veraPDF PDF/UA-1 und PDF/A-2b bestanden; Unit-Test findFigures (Foto und Logo gefunden, Schrift nicht); axe 0 (hell/dunkel, 1280/390 px).

### Barrierefrei: mit Screenreader NVDA geprüft (app-v185)
- Test mit NVDA 2026.2 (NV Access, per winget installiert) und dem PDF-Betrachter von Microsoft Edge: Die Satzung wird als „Überschrift Ebene 1 – Satzung des Vereins, Überschrift Ebene 2 – § 1 Abschnitt 1 …“ vorgelesen, die Kopfzeile nicht. Barrierefreiheitsbaum von Edge (UI Automation, das, was NVDA bekommt): Überschrift, Liste mit Listenpunkten, Tabelle mit Kopf- und Datenzellen wie angelegt.
- Verbesserung aus dem Test: Aufzählungszeichen bzw. Nummer als eigenes `Lbl`, der Text als `LBody` (vorher stand „•“ im Listentext). veraPDF PDF/UA-1 und PDF/A-2b weiter bestanden.
- Bekannte Grenze: Bei einseitigen Dokumenten wird eine Kopfzeile nicht als solche erkannt (kein Vergleich mit weiteren Seiten möglich) und wird vorgelesen.

### PDF barrierefrei machen – PDF/UA mit echter Gliederung (app-v184)
- Anlass: Barrierefreiheitsstärkungsgesetz (BFSG); Leitplanken-Prüfung in KONZEPT.md. Vorher: PDF/A-Export formal PDF/UA-1, aber jede Zeile ein eigener Absatz `P`.
- Neuer Befehl „PDF barrierefrei machen“ (Startseiten-Kachel, … Mehr, Prüfdialog, Werkzeugseite pdf-barrierefrei-machen.html): speichert als PDF/UA-1 + PDF/A-2b.
- Strukturbaum aus der Gliederung (js/reflow.js, Option words): `H1`/`H2` (erste Überschrift immer H1, keine Ebene übersprungen), `P`, `L`/`LI`/`LBody`, `Table`/`TR`/`TH` (Scope Column)/`TD`, leere Zellen als leeres Element; Lesereihenfolge = Gliederung. Tagger mit verschachtelten Gruppen (makeTagger.group).
- Kopf-/Fußzeilen (gleiche erste/letzte Zeile auf mindestens der Hälfte der Seiten) und Seitenzahlen im Rand werden Artefakt – weiter durchsuchbar.
- Lesezeichen aus den erkannten Überschriften (wenn das Dokument keine eigenen hat).
- Nach dem Speichern prüft PDFMy die fertige Datei (A11yCheck) und meldet „x von y Punkten erfüllt · erkannt: … Überschrift(en), … Tabelle(n), … Liste(n)“.
- Geprüft mit veraPDF (PDF/UA-1 und PDF/A-2b, alle bestanden): Rechnung mit Tabelle (Word-PDF), Angebot mit Aufzählung und Tabelle, gescannte Rechnung (Texterkennung), dreiseitige Satzung mit Kopfzeile und „Seite X von Y“. Strukturbaum kontrolliert. axe 0 (hell/dunkel, 1280/390 px); 205 Tests. Nicht mit einem echten Screenreader (NVDA/JAWS) getestet.

### Word → PDF: Tabellen wie in Word (app-v183)
- Spaltenbreiten aus dem Word-Tabellenraster (w:tblGrid) statt nach Inhalt, Ausrichtung je Zelle wie in Word (links/zentriert/rechts) statt automatisch rechtsbündiger Zahlen, Kopfzeile auch erkannt, wenn sie nur fett formatiert ist (ohne „Überschrift wiederholen“) – fett, grau hinterlegt und auf Folgeseiten wiederholt.
- Texterkennung: auch die hellgrauen Kantenpixel neben entfernten Tabellenlinien werden in der Arbeitskopie entfernt. Ein Lesefehler „CGrundgebuehr“ in der Testrechnung bleibt – er kommt von Tesseract selbst (Linien sind nachweislich weg).
- Test: tests/office.test.js (Raster 1:3:2, fette Kopfzeile, rechtsbündige Zelle); Browser: in Word erzeugtes Angebot – Tabelle jetzt wie im Word-Original; 205 Tests.

### Texterkennung bei Tabellen mit Rahmenlinien (app-v182)
- Messung: gescannte Rechnung mit Tabellenrahmen (200 dpi) – Tesseract las die Linien als „[“, „|“, „_“ und ließ Zellen aus (Positionsnummern, „0,32“, „2,10“, die ganze dritte Zeile fehlten); in Word zerfiel die Kopfzeile.
- Jetzt: vor der Texterkennung werden in einer Arbeitskopie lange, dünne waagrechte und senkrechte Linien entfernt (DocDetect.removeLines; dicke Balken, z. B. weiße Schrift auf Schwarz, und Schrift bleiben; die angezeigte und gespeicherte Seite bleibt unverändert). Ergebnis: alle Zellen erkannt.
- Gliederung (js/reflow.js): Linienreste („|“, „[“, „_]“) werden entfernt; Nachbarspalten, die nie in derselben Zeile gefüllt sind, werden zusammengeführt, wenn eine davon nur die Kopfzelle enthält oder beide sehr dicht liegen (linksbündige Kopfzelle über rechtsbündigen Zahlen) – Soll/Haben eines Kontoauszugs bleiben getrennt.
- Wirkt auf alles mit Texterkennung: durchsuchbare PDF, PDF in Word/Excel, Lesemodus, Briefdaten.
- Tests: Linien entfernen (Rahmen weg, Schrift und Balken bleiben), Spalten zusammenführen inkl. Soll/Haben; Browser: gescannte Rechnung → Tabelle 4×5 vollständig; 204 Tests. Nicht mit echten Scannern gemessen.

### Weitere Office-Programme und Cloud-Ordner – wie ONLYOFFICE (app-v181, pdfmy Scan 1.12.0 Windows / 1.5.0 Mac und Linux)
- Leitplanken-Prüfung: KONZEPT.md „Entschieden 23.10.2026: weitere kostenlose Office-Programme und Cloud-Ordner“ – direkte Anmeldung an Nextcloud/WebDAV und Online-Office verworfen (Upload, Zugangsdaten, CSP).
- **In Office-Programm öffnen:** zusätzlich SoftMaker FreeOffice/SoftMaker Office (TextMaker), Apache OpenOffice Writer und Inkscape (Windows: Programme-Ordner; Mac: Programme; Linux: textmaker24free/textmaker24/openoffice4/inkscape). Textprogramme (LibreOffice/Collabora Writer, TextMaker, OpenOffice) bekommen das gegliederte Word-Dokument aus PDFMy (Absätze, Überschriften, Tabellen) statt des PDF-Imports mit Textrahmen. Link auf FreeOffice im Dialog.
- **In Cloud-Ordner speichern (neu):** pdfmy Scan findet die Sync-Ordner von Nextcloud und ownCloud (Einstellungsdatei des Sync-Programms, auch mehrere Ordner), Seafile, Dropbox (info.json, privat und Firma), OneDrive (privat/Firma), Google Drive (Laufwerk „Meine Ablage“; Mac: CloudStorage) und iCloud Drive; die PDF landet im Unterordner „PDFMy“, „Im Ordner zeigen“ öffnet Explorer/Finder. PDFMy und pdfmy Scan bauen keine Verbindung ins Netz auf – das Sync-Programm des Nutzers lädt hoch. Neue Endpunkte /cloud (GET/POST), /cloud/show.
- Getestet: Windows mit echtem pdfmy Scan 1.12.0 (Erkennung OneDrive Firma auf diesem Rechner; Speichern in einen Test-Nextcloud-Ordner, Dateiname mit Umlaut/Sonderzeichen; TextMaker-Nachbildung bekommt .docx), Nextcloud-Einstellungszeile mit .NET-Regex; Mac/Linux-Funktionen mit nachgebildetem Benutzerordner (zwei Nextcloud-Ordner, Seafile, Dropbox, Google Drive, OneDrive Firma, iCloud). exe signiert (Mentor GmbH). Nicht getestet: echte Nextcloud-/ownCloud-/Seafile-Programme, echtes FreeOffice/OpenOffice/Inkscape, echter Mac.

### PDF in Word mit Gliederung (app-v180)
- Anlass: häufigste Kritik an kostenlosen Umwandlern ist Layoutverlust bei PDF → Word (KONZEPT.md, Prüfung 22.10.2026 (3)). Messung vorher: PDFMy schrieb jede Zeile als eigenen Absatz – keine Überschriften, keine Tabellen, Trennstriche blieben stehen.
- Jetzt (js/reflow.js, Tools.docx): ganze Absätze, Silbentrennung am Zeilenende aufgehoben, Word-Formatvorlagen „Überschrift 1/2“ (Navigationsbereich, Screenreader), Aufzählungen, Zeilenumbrüche in Anschrift und Briefkopf, Anrede als eigener Absatz, Tabellen als Word-Tabellen (Spalten aus den Zellbereichen aller Zeilen – auch rechtsbündige Beträge –, Spaltenbreiten wie im Original, Kopfzeile fett und auf jeder Seite wiederholt, Zahlen rechtsbündig), Dokumentsprache aus der Texterkennung.
- Lesemodus nutzt dieselbe Gliederung: Tabellen als Tabelle (auf dem Handy waagrecht scrollbar), Überschriften in zwei Ebenen, Zeilenumbrüche in Anschriften.
- Word → PDF geprüft (in Word erzeugtes Angebot mit Kopfzeile, Überschrift, Aufzählung, Tabelle, Fettdruck): wird übernommen; veralteter Hinweis „Kopf- und Fußzeilen übernimmt PDFMy nicht“ korrigiert, Hinweis auf den Drucker „PDFMy“ für ein exaktes Abbild.
- „Meine Angaben“: Beschriftung „Wohnort“ statt „Ort“ (en-US „City“); Polnisch „Name“ bei Unterschriftsanfragen „Imię i nazwisko“ statt „Nazwa“.
- Getestet: Rechnung (Briefkopf, Überschrift, Absatz mit Trennung, Tabelle 4×5) → .docx in Microsoft Word 16 (Formatvorlagen „Überschrift 1/2“ erkannt, Tabelle 4×5) und LibreOffice 26.8 geöffnet und als PDF ausgegeben; Unit-Tests Tabelle/Spaltenbreiten und gegliederter Word-Export; 203 Tests, axe 0. Bei Scans hängt die Tabellenerkennung von der Zeilenerkennung der Texterkennung ab (nicht mit echten Scans gemessen); Vergleich mit Acrobat/PDF24 nicht durchgeführt (nicht installiert).

## 2026-10-22

### Was bei Mitbewerbern fehlt oder stört – drei Verbesserungen (app-v179)
- Grundlage: Recherche 22.10.2026 (Herstellerangaben, Fachpresse, Foren, Bewertungsportale) – Ergebnis und Leitplanken-Prüfung in KONZEPT.md Abschnitt 4.
- **Meine Angaben:** Formulare mit einem Klick ausfüllen („Mit meinen Angaben ausfüllen“ im Formular-Bereich, „… Mehr → Meine Angaben …“). Zuordnung über Feldname und Kurzinfo, deutsch und englisch (js/formprofile.js): Vor-/Nachname, „Name, Vorname“, Straße/Hausnummer getrennt oder zusammen, PLZ/Ort, „Ort, Datum“ (heute), Geburtsdatum/-ort, Telefon, E-Mail, IBAN, BIC, Bank, Kontoinhaber, Steuer-ID, Steuernummer, Firma, Anrede (Auswahlfeld). Nur leere, beschreibbare Felder; Felder fremder Personen (Kind, Ehegatte, Geburtsname …) bleiben leer. „Aus diesem Formular übernehmen“ schlägt Angaben aus einem ausgefüllten Formular vor. Die Angaben liegen nur im Browser (localStorage), „Alle löschen“ entfernt sie. Bei Acrobat gibt es das nur in der Handy-App.
- **Lesemodus:** Text neu umbrechen – bequem lesen auf dem Handy (js/reflow.js): Absätze, Überschriften, Aufzählungen, Silbentrennung am Zeilenende aufgehoben, Schrift A−/A+ (gemerkt), „Springen zu“ Seiten und Überschriften. Aus der Textebene oder der Texterkennung, ohne Seitenbegrenzung.
- **Schwärzen-Vorschläge erweitert:** zusätzlich Namen nach einer Anrede („Frau Dr. Erika Mustermann“, nicht „Damen und Herren“ oder Amtsbezeichnungen), Straße mit Hausnummer und PLZ mit Ort.
- Tests: tests/formprofile.test.js (Zuordnung, Ausfüllen, Übernehmen, Lesemodus), tests/letter.test.js (Namen, Anschrift); Browser: Formular ausfüllen, Lesemodus Brief mit Überschrift/Absätzen/Aufzählung; axe 0 (hell/dunkel, 1280/390 px).

### Feinschliff (app-v178)
- Handy-Ansicht der neuen Dialoge geprüft (Scannen, Speichern, Office-Programm, Datenschutz, KI-Assistent, 375 px): „Bildformat“ ragte über den Rand – behoben; axe 0.
- Vorab-Übersetzung: in den Prüfwert einer Seite fließen nur noch die Wörterbuch-Einträge, die auf ihr vorkommen (Quelltext, aufgelöste Zeichen und reiner Text verglichen; Abgleich mit I18N.collect: 1.740 von 1.740 Einträgen gefunden) – eine geänderte Übersetzung übersetzt nur noch die betroffenen Seiten neu statt aller 1.170.
- 11 verwaiste Übersetzungseinträge (alte Fassungen) aus allen 39 Sprachen entfernt.

### Unterschriftsanfrage per Messenger mit Lesebestätigung (app-v177)
- Absender: „Per Messenger senden …“ neben „Per E-Mail senden …“ – PDF über das Teilen-Menü (WhatsApp, Signal, Teams …), sonst Download + Begleittext in der Zwischenablage; Vermerk „Gesendet“; Anfrage bekommt einen Schlüssel (rt), der in der PDF und im Posteingangsbuch steht.
- Empfänger: nach dem Durchsehen aller Seiten „Lesebestätigung senden“ – ein Tipp schickt „✓✓ Gelesen“ mit Link pdfmy.de/#gelesen=Kennung/Person/Zeit/Name/Prüfwert (SHA-256 mit dem Schlüssel; der #-Teil geht nie an den Server).
- Absender: Antippen des Links prüft den Prüfwert und vermerkt „✓✓ Gelesen: Name (Zeit)“ im Posteingangsbuch; gefälschte oder unvollständige Links werden abgelehnt.
- Tests: tests/sigreq.test.js (Link, Lesen, Prüfen, veränderter Name, falscher Schlüssel); Browser Ende-zu-Ende (Absender teilt PDF mit Schlüssel, Empfänger liest und bestätigt, Absender vermerkt, gefälschter Link abgelehnt), axe 0. Nicht mit echtem WhatsApp/Signal/Teams getestet.

### Bilder in verschiedenen Formaten speichern (app-v176)
- Speichern → Format „Bilder“ mit Auswahl „Bildformat“: JPG, PNG (verlustfrei), TIFF (verlustfrei, UTIF.js), WebP (nur wo der Browser es erzeugen kann). Wahl wird gemerkt.
- Fotos und „Hohe Qualität“ in voller Scan-Auflösung (vorher auf 200 dpi verkleinert).
- Getestet: alle vier Formate mit gültiger Dateikennung, Endung, MIME-Typ und voller Auflösung (2400 × 1600), axe 0.

### Scan „Automatisch“: Schwarzweiß-, Graustufen-, Farbdokument oder Foto (app-v175)
- Art und Farbe „Automatisch“ (Voreinstellung): Scan in Farbe, je Blatt erkannt – Schwarzweiß-Dokument (Imaging.isBilevel: deutlich weniger Grautöne als Schwarz, keine hellgrauen Flächen), Graustufen-Dokument, Farbdokument (isColorful), Foto (findPhoto, jetzt nur wenn außerhalb des Fotos keine Schrift steht – Dokument mit Bild bleibt Dokument). Erkannte Art in der Seitenbeschriftung.
- Tests: Browser mit fünf nachgebildeten Scans (reiner Text, graue Schattierung, Schwarzweiß-Bild, rotes Logo, Farbfoto) alle richtig; Unit-Test „Dokument mit Bild ist kein Foto“. Nicht mit echtem Scanner getestet.

### Fotos scannen und zuschneiden (app-v174)
- Scan-Fenster: neue Auswahl „Art“ – Automatisch (Voreinstellung), Dokument, Foto. Foto: vom Glas, 600 dpi, Farbe oder Schwarzweiß (Graustufen), Beidseitig ausgeblendet. Automatisch: PDFMy erkennt Fotos selbst (DocDetect.findPhoto: Untergrund am Bildrand, größte abgehobene Fläche, viele Mitteltöne/wenig Papierweiß).
- Fotos werden ausgeschnitten, auch in der Ecke des Glases; Farben unverändert (Modus „original“), kein Geraderichten nach Textzeilen, keine Texterkennung, Kennzeichen „Foto“ in der Seitenleiste.
- Zuschneiden: bei Fotos kein Einrasten auf DIN A (10 × 15 bleibt 10 × 15) und kein Geraderichten; Knopf-Beschriftung allgemeiner.
- Tests: tests/docdetect.test.js (Foto in der Ecke mit Seitenverhältnis 1,5; Brief mit Logo kein Foto; randloses Foto), Browser: Dialog, Aufbereitung in vier Fällen, manuelles Zuschneiden, axe hell/dunkel 0. Nicht mit echtem Foto auf echtem Scanner getestet.

### Geräteliste: ältere Brother-Geräte (2010–2020)
- Neue Zeilen in „Welche Scanner funktionieren?“ für die verbreiteten Vorgängergenerationen: Laser s/w DCP/MFC-L2500–L2740 und DCP/MFC-7000/MFC-8000, Farblaser DCP/MFC-9000 (u. a. MFC-9142CDN), MFC-L8600/L9550, DCP/MFC-L3500/L3700 und L8000/L9500, Büro DCP/MFC-L5500–L6900, Tinte MFC-J4000/J400–J800 sowie ab 2017/18 (J572–J895, J5330–J6935), ältere ADS-Netzwerk- und USB-Scanner, PDS-5000/6000.
- Recherche (Brother-Handbücher, sane-airscan-Testliste): AirPrint-Scan/eSCL erst ab der Generation 2017/18; ältere Netzwerkgeräte scannen über WSD – beides kann pdfmy Scan ohne Treiber. Unbelegte Angaben vorsichtig formuliert („je nach Modell“).

### In Office-Programm öffnen (app-v171, pdfmy Scan 1.11.0, Mac/Linux 1.4.0)
- Neuer Menüpunkt „… Mehr → In Office-Programm öffnen …“: Jeder Nutzer wählt selbst, mit welchem installierten Programm er was macht – ONLYOFFICE (PDF direkt bearbeiten), LibreOffice bzw. Collabora Office (Writer: als Textdokument; Draw: als Zeichnung), Microsoft Word (Word wandelt um). Nur Vorhandenes wird angeboten, die letzte Wahl wird je Browser gemerkt; nichts installiert → Hinweis auf kostenlose ONLYOFFICE/LibreOffice.
- pdfmy Scan: GET/POST /office – Erkennung (Windows: Programmordner, Registry LibreOffice/UNO und App Paths Winword.exe; Mac: Programme-Ordner; Linux: Befehle), Ablage lokal (%LOCALAPPDATA%\PDFMy\Office bzw. Datenordner – bewusst nicht „Dokumente“, der oft in OneDrive liegt), Start mit dokumentierten Parametern (LibreOffice --infilter=writer_pdf_import für Writer).
- Hilfe: Weg aus allen Office-Programmen zurück über den Drucker „PDFMy“.
- Recherche Office-Anbindungen (ONLYOFFICE, LibreOffice/Collabora, Microsoft, SoftMaker, WPS, Apple, Google, openDesk) in KONZEPT.md bewertet; Partner-Anschreiben an ONLYOFFICE, The Document Foundation und Collabora als Entwurf (nicht gesendet).
- Getestet mit nachgebildeten Programmen (Windows und Perl/Linux-Modus): Erkennung, Dateiname mit Umlauten, Aufrufparameter, Ablehnung ungültiger Daten und nicht installierter Programme; Browser: Dialog, gemerkte Wahl, axe hell/dunkel 0.
- Echt getestet am 22.10.2026 (Windows Server 2025, offizielle winget-Pakete ONLYOFFICE Desktop 10.0.0, LibreOffice 26.8.1, dazu Microsoft Word 16): Erkennung aller drei; Öffnen in ONLYOFFICE („….pdf - ONLYOFFICE“), LibreOffice Writer (Import als Textdokument) und Draw, Word (Umwandlungsdialog „Dateikonvertierung“ – Hinweis darauf jetzt in Meldung und Hilfe). Rückweg: aus LibreOffice (--pt) und Word (Druck über COM) auf den Drucker „PDFMy“ gedruckt – beide PDFs in PDFMy mit vollständigem echtem Text. Mac/Linux nicht auf echten Geräten getestet.

### Website in 40 Sprachen für Suchmaschinen (app-v170)
- Befund: Die Webseiten wurden immer deutsch ausgeliefert und erst im Browser übersetzt (auch ?lang=fr), kanonische Adresse immer deutsch, keine hreflang-Angaben, Sitemap nur deutsch – die 39 Übersetzungen waren für Suchmaschinen praktisch unsichtbar.
- tools/prerender.js übersetzt beim Ausrollen alle 30 Webseiten in 39 Sprachen vorab (headless Chrome, dasselbe Verfahren wie im Browser, andere Seitenskripte gesperrt) → pdfmy.de/<sprache>/<seite>.html mit lang-Attribut, übersetztem Titel und Beschreibung, eigener kanonischer Adresse, hreflang auf alle 40 Fassungen (x-default Deutsch), FAQ-Daten in der Zielsprache; Sitemap mit allen Fassungen; pdfmy.de/<sprache>/ führt zur App in dieser Sprache. Zwischenspeicher: nur geänderte Seiten werden neu übersetzt (erstes Mal ca. 6 Minuten für 1.170 Seiten).
- js/i18n.js: Sprachseiten behalten ihre Sprache, die Sprachwahl springt zur gleichen Seite in der anderen Sprache; Suchmaschinen-Crawler bekommen die deutschen Seiten unübersetzt; Beschreibungen (meta description, og) werden jetzt mitgesammelt und übersetzt.
- Veraltete Angaben korrigiert: Werkzeug-Seiten „Texterkennung“ und „PDF in Word“ nannten noch acht Sprachen (jetzt über 40).

### Einstiegsseiten, Aufräumen, pdfmy Scan 1.10.1 (app-v169)
- 11 neue Werkzeug-Einstiegsseiten für Suchmaschinen (PDF bearbeiten, Word in PDF, PDF aufteilen, Seiten drehen/löschen, PDF in JPG, PDF vergleichen, PDF/A erstellen, Formular ausfüllen, Seitenzahlen/Wasserzeichen, PDF entsperren, PDF-Drucker) – jetzt 21; Sprung „#werkzeug=open“ (Knopf „Öffnen“) und „#werkzeug=printer“ (Menü „Mehr“ → Drucker).
- pdfmy Scan 1.10.1: Ist „Microsoft Print to PDF“ ausgeschaltet, öffnet pdfmy Scan das Windows-Fenster zum Einschalten (OptionalFeatures.exe, sprachunabhängig) – die Web-App fragt vorher.
- Übersetzungen: 40 verwaiste Einträge (alte Textfassungen, nicht mehr im Quelltext) aus allen 39 Sprachen entfernt (1.560 Einträge).
- KONZEPT.md: Wettbewerbstabelle um Drucker, Trennblätter, Einstiegsseiten ergänzt; Nachfass-Entwürfe an die Presse um Drucker, Patchcode und Programmstand ergänzt (nicht gesendet).

### Drucker „PDFMy“ (app-v168, pdfmy Scan 1.10.0, pdfmy Scan für Mac/Linux 1.3.0)
- Windows: pdfmy Scan legt auf Wunsch je Benutzer einen Drucker „PDFMy (Name)“ an – Treiber „Microsoft Print To PDF“ (in Windows enthalten, kein eigener Treiber), Anschluss in `C:\ProgramData\PDFMy\Druck\<SID>` (Windows erlaubt Datei-Anschlüsse nicht im Benutzerprofil), Ordnerrechte nur Benutzer + System, Druckrecht nur für diesen Benutzer. Einrichten/Entfernen mit einer UAC-Bestätigung über eine erhöhte Kopie von pdfmy Scan (64-Bit-PowerShell, unsichtbar). Fertige Druckdatei wird umbenannt und in PDFMy geöffnet; Druckdateien nach 7 Tagen gelöscht. Terminalserver (RDSH, multi-session) werden erkannt – dort kein Drucker. Deinstallation entfernt den Drucker.
- Mac: Skript „In PDFMy öffnen“ in ~/Library/PDF Services (Druckdialog → PDF), Dateiname aus dem Dokumenttitel; /status meldet printer.
- Web-App: „… Mehr → Drucker „PDFMy“ einrichten …“ mit Zustand (eingerichtet, Terminalserver, Treiber aus, Version zu alt), Tray-Menü in pdfmy Scan.
- Getestet (Windows Server 2025): Einrichten über /printer, zwei Druckaufträge direkt nacheinander (beide in ~4 s geöffnet), Öffnen in PDFMy mit echtem Text, Entfernen räumt Drucker, Anschluss und Ordner ab, Terminalserver-Sperre, Web-App Einrichten/Entfernen, axe 0. Mac-Druckskript: Syntax und Übergabe gegen nachgebildeten Dienst geprüft – nicht auf echtem Mac getestet.

## 2026-10-21

### Patchcode-Trennblätter (app-v167)
- Neues Modul js/patchcode.js erkennt Kodak-Patchcodes (Typ 1, 2, 3, 4, 6, T) auf Scans: senkrecht oder quer, kopfüber, leicht schräg, ab etwa 40 dpi. Eingebunden in QR.scan – gilt damit im Scan-Worker, im Hauptprogramm und im überwachten Ordner; die Seite wird zum Trennblatt und beim Stapel trennen weggelassen.
- Menü „Patchcode-Trennblatt drucken …“ erzeugt ein Patch-T-Blatt (Balken 0,08″/0,2″, Abstand 0,2″).
- Tests: tests/patchcode.test.js (alle Typen, Drehung, Schräglage, Rauschen; Gegenproben Textseite, Tabelle, Balkendiagramm, Strichcode, kurze Balken); Ende-zu-Ende im Browser: gedrucktes Blatt als 200-dpi-Scan in einem Stapel aus fünf Seiten, aufrecht und kopfüber erkannt, Briefseiten nicht. axe hell/dunkel 0.

### Programmstand prüfen (app-v166)
- Jeder Build erzeugt pruefsummen.txt (SHA-256 aller 392 ausgelieferten Dateien, prüfbar mit „sha256sum -c“) und pruefsummen.json; deploy.ps1 trägt den Fingerabdruck der Liste in docs/RELEASES.md ein (neue Spalte), das mit dem Quellcode auf GitHub liegt.
- Der Dialog „Datenschutz selbst prüfen“ vergleicht die geladenen Programmdateien mit der Liste und zeigt Stand und Fingerabdruck mit Link zum Release-Protokoll. Kein Mitbewerber macht die Auslieferung so nachprüfbar. ISO-Maßnahme M10 erledigt.
- Getestet: 36/36 Dateien übereinstimmend, absichtlich veränderte Datei erkannt, axe hell/dunkel 0.

### Datenschutz selbst prüfen (app-v165)
- Neuer Dialog „… Mehr → Datenschutz selbst prüfen …“, auch per Klick auf „Dateien bleiben auf Ihrem Gerät“ auf der Startseite: zeigt live, welche Verbindungen das Fenster aufgebaut hat (je Adresse, Resource Timing), wie viele Daten ins Internet bzw. an Programme auf diesem PC gesendet wurden (Mitschnitt von fetch/XMLHttpRequest), den Online-/Offline-Zustand und eine Anleitung zum Selbsttest (WLAN aus, F12 → Netzwerk). Antwort auf die häufigste Forenfrage „Woher weiß ich, dass nichts hochgeladen wird?“.
- Getestet: Zähler (0 Byte ins Internet; Testversand an 127.0.0.1 korrekt als „diesem PC“), Offline-Umschaltung per CDP, axe hell/dunkel 0.
- mysupermail-Anbindung: Entwicklungsadresse http://localhost:5173 aus den erlaubten Herkünften entfernt (nur noch app.mysupermail.app und die Desktop-App tauri.localhost).
- Prüfungen ohne Fremdprogramm: Formularskripte aus der PDF in nachgebauter Acrobat-Umgebung ausgeführt (3 × 12,50 = 37,50; Brutto 44,63 €; E-Mail/IBAN/PLZ-Prüfung; PDF/A ohne Skripte), PPTX-Struktur (Inhaltstypen, Verweise, Kennungen) ohne Fehler; Kantenerkennung mit Testfotos bei hellem/weißem Untergrund (max. 0,5 % Eckabweichung).
- KONZEPT.md: Wettbewerbstabelle aktualisiert, Forenpunkte geprüft (Abschnitt 4). ISO: Entwurf Risikobeurteilung (docs/Risikobeurteilung-PDFMy.md), Empfehlung Datensicherung (M7), neue Maßnahmen M10/M11.

### KI-Assistent: lokale KI auf diesem PC (Ollama, LM Studio)
- Dritte Wahl im Dialog „… Mehr → KI-Assistent“: lokale KI auf demselben Rechner (OpenAI-kompatible Schnittstelle, gestreamt). Programm wählen (Ollama, LM Studio, anderes), „Verbindung prüfen“ listet die Modelle, Modell wählen. Zusammenfassen (lange Dokumente abschnittsweise), Fragen und Übersetzen laufen dann lokal; Gedankengang von Denkmodellen wird ausgeblendet.
- Nur localhost/127.0.0.1 – andere Adressen lehnt der Dialog ab, die CSP erlaubt zusätzlich nur den eigenen Rechner. Voreinstellung bleibt die KI des Browsers. Freigabe-Anleitung ohne Konsole im Dialog und in der Hilfe; Datenschutzerklärung Nr. 6d ergänzt; KONZEPT.md: Prüfung „passt“.
- Getestet mit nachgebildetem Ollama-Server (Modelle, Zusammenfassen, Fragen, Übersetzen, Netzadresse abgelehnt, Programm nicht erreichbar), axe hell/dunkel 0. Nicht getestet: echtes Ollama/LM Studio.

### KI-Assistent: Einstellung unter „… Mehr“
- Neuer Dialog „… Mehr → KI-Assistent …“: KI des Browsers ein (Voreinstellung, auf dem Gerät, ohne Upload; Zustand und „KI des Browsers einrichten“ = Modell einmalig vorab laden) oder Aus (Zusammenfassen und Übersetzen verschwinden aus Menü und Suche).
- Eine Anbindung von Claude mit eigenem API-Schlüssel wurde gebaut und getestet, aber vor dem Ausrollen zurückgenommen: Sie widerspricht den Grundsatzentscheidungen (kein Upload, keine Fremddienste) – siehe KONZEPT.md, Abschnitt 4.
- Formulare: Skripte nur für Felder, die rechnen oder prüfen (Zahl, Betrag, E-Mail, IBAN, PLZ, Formel); Datum und Text ohne Skript; Hinweis im Designer.
- KONZEPT.md: neue Leitplanken (Abschnitt 4) mit Prüfung der heutigen Funktionen und dem Vorschlag „KI nach eigener Wahl verbinden“ (lokale KI passt, Cloud-KI nicht).

### Ordner überwachen (Hot Folder) und rechnende Formulare
- **Ordner überwachen:** Kachel „Ordner überwachen“ (auch aus der Stapelverarbeitung): jede neue Datei im Eingangsordner automatisch durchsuchbar machen, als PDF/A archivieren, verkleinern, eigener Ablauf oder als Brief ins Posteingangsbuch ablegen; Name wie das Original oder aus dem Inhalt; Original nach „_erledigt“, nicht verarbeitbare nach zwei Versuchen nach „_fehler“; nur fertig geschriebene Dateien (Größe stabil). Läuft in einem eigenen Fenster (?automatik=1), damit das Hauptfenster ungestört bleibt (js/hotfolder.js). Edge/Chrome (File System Access).
- **Formulare rechnen und prüfen** (js/formcalc.js): neue Feldarten Zahl, Betrag (€), E-Mail, IBAN, Postleitzahl; Rechenfelder mit Formeln (Feldnamen, + − * /, Klammern, SUMME/MIN/MAX/MITTELWERT). Im PDF als Acrobat-Formularskripte (Berechnen /C mit Rechenreihenfolge /CO, Format /F, Tastatur /K, Prüfen /V; Rechenfelder schreibgeschützt) – nicht in PDF/A (Skripte verboten, Hinweis). Beim Ausfüllen in PDFMy: Live-Berechnung, Meldungen am Feld, Zusammenfassung „x Pflichtfelder fehlen“, Hinweis beim Speichern; fremde Formulare mit AFSimple_Calculate und AFNumber_Format werden erkannt.
- Tests: tests/formcalc.test.js (Zahlen, Formeln, Reihenfolge/Kreisbezug, Prüfungen, erzeugte Skripte ausgeführt); Browser: Formular anlegen → speichern → wieder öffnen → rechnen/prüfen; Hot Folder mit OPFS-Ordnern (durchsuchbar und „Briefe ablegen“); veraPDF PDF/A-2b + PDF/UA-1; axe hell/dunkel 0.

### Gescannte PDFs öffnen sich deutlich schneller
- Die Aufbereitung von Scanseiten beim Öffnen (Blatt zuschneiden, gerade richten, Trennblatt- und Zahl-QR lesen, Modus „Automatisch“, Aufbereitung) läuft jetzt parallel in Web Workern (js/scanw.js, bis zu 6 Worker), während pdf.js die nächsten Seiten zeichnet. Eingefügt wird in Seitenreihenfolge; höchstens Worker + 2 Seiten gleichzeitig in Arbeit (Speicher).
- Gemeinsamer Rechenkern Imaging.prepScan für Worker und Hauptprogramm: Ergebnisse identisch (Messreihe: Zuschnitt, Geraderichten, Trennblatt, Zahl-QR, Modus und Pixel-Prüfsumme je Seite ohne Abweichung). Ohne Worker-Unterstützung oder bei Worker-Fehlern wie bisher im Hauptprogramm; ein nicht ladbarer Worker schaltet den Pool ab, statt Seiten hängen zu lassen.
- Messung (150 Scanseiten 2480×3508, gemischt normal/schief/Foto auf Tisch/Trennblatt/farbig, 8 Kerne): 130,7 s → 44,2 s (871 → 294 ms je Seite, etwa dreimal so schnell; gleicher Rechner, Vergleich ohne Worker). Auch Bilddateien und mehrseitige TIFF nutzen die Worker.

### Presseseite: „Neu seit dem 17. Oktober“; Text ändern: Ligaturen
- presse.html: Abschnitt mit den Neuerungen seit 17.10., Fakten aktualisiert (Texterkennung in über 40 Sprachen), zwei neue honorarfreie Bilder (Zustellstand einer Unterschriftsanfrage; Text ändern vorher/nachher).
- Fehler behoben: Wörter mit Ligaturen (z. B. „ff“ in „Treffpunkt“) wurden beim Ändern auseinandergerissen („Tre ff punkt“), weil pdf.js die Ligatur als eigenes Textstück liefert. Stücke ohne Abstand in derselben Zeile werden jetzt ohne Leerzeichen zusammengefügt.

### Text ändern mit Originalschrift; große Dokumente schneller
- Text ändern: Ist die Schrift in der PDF eingebettet (TrueType/OpenType) und enthält sie alle Zeichen, schreibt PDFMy mit der Originalschrift weiter (Gegenprobe der Breiten Browser ↔ PDF; die schon verkleinerte Schrift wird unverändert eingebettet). Sonst Schriften mit gleicher Laufweite: Liberation Sans/Serif/Mono (Arial/Helvetica, Times, Courier), PDFMy Sans C (aus Carlito, Calibri), Caladea (Cambria, Breite angeglichen); bei Zeichen außerhalb (z. B. Arabisch, CJK) DejaVu. Fehlt der Originalschrift später ein getipptes Zeichen, wechselt die ganze Zeile mit angeglichener Breite – keine Mischschrift.
- Schriftnamen aus dem PDF werden jetzt gelesen (pdf.js fontExtraProperties) – damit greift auch die Erkennung fett/kursiv beim Ändern wieder.
- Große Dokumente: Fälschungsschutz-Prüfung je Seite gemerkt statt für jede Seite alle Seiten neu (1000 Seiten speichern: 22,6 s → 1,1 s); unveränderte Seiten je Quelldokument in einem Durchgang kopiert (gemeinsame Schriften nur einmal); gescannte Seiten beim Speichern parallel in bis zu 4 Web Workern verdichtet (15 Scanseiten: 16,8 s → 3,5 s).
- Neue Schriftdateien (SIL OFL 1.1) mit Lizenztexten in vendor/licenses; Carlito für fehlerfreies Einbetten aufbereitet und gemäß OFL umbenannt („PDFMy Sans C“).
- Getestet: Chrome-PDF mit Calibri, Arial, Times New Roman, Courier New, Verdana, Cambria (Breiten vorher/nachher gleich bzw. ±1 %), alle 20 Schriftdateien eingebettet und gerendert, veraPDF PDF/A-2b + PDF/UA-1 bestanden, Messreihen 1000 Text- und 60 Scanseiten.

### Schnittstelle mysupermail.app (Protokoll „mysupermail-pdfmy“ Version 1)
- mysupermail.app öffnet pdfmy.de/?quelle=mysupermail und reicht eine Datei von Fenster zu Fenster herein (postMessage, kein Upload); „Fertig – zurück an mysupermail.app“ gibt die bearbeitete PDF zurück. Angenommen werden nur Nachrichten des öffnenden Fensters von festgelegten Herkünften; nur für diesen Aufruf sendet der Server kein COOP same-origin.
- Getestet: Übergabe hin und zurück im Browser (Testseite als öffnendes Fenster).

### Unterschriftsanfragen: Gesendet, Empfangen, Gelesen – und was jetzt zu tun ist
- Verlauf je Person mit Uhrzeit wie bei einem Messenger: ✓ Gesendet (E-Mail vorbereitet), ✓✓ Empfangen (in PDFMy geöffnet), ✓✓ Gelesen (jede Seite angesehen), ✍ Unterschrieben. Ohne Server: die Zeitpunkte stehen in der PDF und reisen mit; die Kopie des Absenders zählt nicht als „empfangen“.
- Übersicht: auf wen die Anfrage wartet, seit wann, Frist (noch X Tage / überfällig), wer danach kommt, Laufzeit nach Abschluss.
- Handlungstipp für den Absender (z. B. „gelesen, aber nicht unterschrieben – kurz anrufen“, „seit 3 Tagen keine Reaktion – erinnern“); im Posteingangsbuch ist „Erinnern“ dann hervorgehoben, Erinnerungen werden gezählt.
- Anfrage- und Erinnerungs-E-Mails fordern eine Lesebestätigung an (Disposition-Notification-To). Prüfprotokoll-Seite enthält Gesendet/Empfangen/Gelesen.
- Tests: sigreq.test.js (Zustellstand, Wartezeit, Frist, Handlungstipp, Lesebestätigung); Browser-Ablauf Unterzeichnerin/Absender.

### pdfmy Scan für Mac 1.2.1: Outlook-Anhänge über die App „PDFMy“
- Rückmeldung Mac (Herr Fischer): Die App „PDFMy“ (Standardprogramm für PDF) gab Outlook-Anhänge nur als Pfad an pdfmy Scan weiter – der Hintergrunddienst darf Outlooks geschützten Ordner aber nicht lesen (macOS-Datenschutz). Jetzt **kopiert die App den Anhang selbst** (sie darf das, weil Outlook ihr die Datei übergibt) nach ~/Library/Caches/de.pdfmy.open und reicht die Kopie weiter; Kopien älter als 12 Stunden werden entfernt.
- Einmalig nötig: Einrichtung pdfmy Scan für Mac neu ausführen (legt die App neu an), dabei „Ja, PDFMy verwenden“ wählen – Schritt-für-Schritt-Anleitung jetzt in der Hilfe („Mac: PDF-Anhänge aus Outlook direkt in PDFMy öffnen“).
- Getestet: Kopierbefehl mit Leerzeichen, Umlaut und Klammern im Dateinamen; install.command Syntaxprüfung. Auf einem echten Mac nicht getestet (kein Mac verfügbar).

### Messwerkzeug: Vieleck mit Fläche und Umfang
- Neu **„Messen: Vieleck (Fläche und Umfang)“**: Eckpunkte anklicken, Doppelklick / Klick auf den ersten Punkt / Eingabetaste schließt, Esc oder Werkzeugwechsel bricht ab. Fläche nach der Gaußschen Trapezformel, Umfang als Summe der Kanten, beides mit Maßstab bzw. Kalibrierung; verschieben und skalieren wie andere Formen; als Vektor mit Messwert-Text in PDF und Bild-Export.
- Getestet: L-förmiger Raum bei 1:50 = 16,37 m², Umfang 17,92 m (nachgerechnet), Abbruch mit Esc, Messwert als Text in der PDF; veraPDF PDF/A-2b und PDF/UA-1 PASS.

### Word/LibreOffice in PDF: Kopf- und Fußzeilen, fett und kursiv im Satz
- **Kopf- und Fußzeilen** aus Word (Standard-Variante, mit eigenen Bildern wie dem Firmenlogo) erscheinen auf jeder Seite; Felder **PAGE** und **NUMPAGES** (auch als einfache Felder) werden zu „Seite 1 von 3“. Ränder oben/unten sowie Abstand von Kopf- und Fußzeile aus der Datei.
- **Fett und kursiv innerhalb eines Absatzes** (Word: w:b/w:i je Textstück; LibreOffice: Zeichenformate) – Satzmodul `js/textpdf.js` setzt gemischte Schnitte zeilenweise (DejaVu Sans normal/fett/kursiv/fett-kursiv, Kursivschnitte nur bei Bedarf eingebettet); Wörter gleichen Schnitts als ein Textstück (Kopieren mit Leerzeichen).
- Getestet: `tests/office.test.js` (neuer Fall: Kopfzeile mit Logo und Fußzeile mit Seitenzahl auf zwei Seiten, fett/kursiv, eingebettete Schnitte), Sichtprüfung einer Briefseite.

### Outlook-Anhänge: genaue Ursache statt allgemeiner Meldung; pdfmy Scan für Mac/Linux 1.2.0
- Rückmeldung (Mac, „Rahmenvertrag…pdf konnte nicht gelesen werden“): Kann PDFMy einen Anhang nicht lesen, unterscheidet die Meldung jetzt **pdfmy Scan läuft nicht**, **pdfmy Scan zu alt**, **macOS verweigert den Zugriff** (mit Lösung: PDFMy als PDF-Standardprogramm einstellen oder Festplattenvollzugriff für „perl“) und **Datei nicht gefunden** (Outlook hat die Kopie schon entfernt) – jeweils mit Sofort-Lösung „Speichern unter“.
- pdfmy Scan für Mac/Linux **1.2.0**: `/attachment` meldet bei „nicht gefunden“ zusätzlich, ob der macOS-Datenschutz Ordner gesperrt hat (`denied`).
- Getestet: alle fünf Fälle (nicht gestartet, zu alt, kein Zugriff, nicht gefunden, nachgereicht) im Browser mit nachgebildetem pdfmy Scan; Perl-Helfer lokal (`denied:false`, Version 1.2.0).

### PDF als PowerPoint speichern
- Speichern-Dialog → **„PowerPoint“** (.pptx, wie „PDF to PowerPoint“ bei iLovePDF, Smallpdf, PDF24): je Seite eine Folie in Seitengröße mit dem Seitenbild (inkl. Stempel, Markierungen, Unterschriften, Kopf-/Fußzeile); erkannter Text als unsichtbare Textfelder an der Originalstelle (durchsuchbar, kopierbar). Seiten anderer Größe werden mittig eingepasst. Neues Modul `js/pptx.js` ohne Bibliothek (Office Open XML).
- Getestet: `tests/pptx.test.js` (mit python-pptx gelesen: Foliengröße, Bild, Text, Einpassen), im Browser 2-seitige PDF → 2 Folien mit Text; axe ohne Befund. In Microsoft PowerPoint selbst nicht geprüft (auf dem Entwicklungsrechner nicht installiert).

### E-Books (EPUB) in PDF
- **.epub** öffnet jetzt direkt als PDF (wie bei PDF24 und Smallpdf): `Office.epub` liest container.xml → OPF → Lesereihenfolge (spine), XHTML-Kapitel mit Überschriften, Absätzen (Zeilenumbrüche), verschachtelten Listen, Tabellen, Bildern (Größe aus PNG/JPEG) und Trennlinien; Titel aus den Metadaten, jedes Kapitel auf neuer Seite, A5-Buchformat. Kopiergeschützte E-Books: verständliche Meldung.
- Getestet: `tests/office.test.js` (neuer Fall), im Browser umgewandelt.

### Messwerkzeug
- Werkzeug „Formen“ → **„Messen: Strecke“** und **„Messen: Fläche“** (wie das Messwerkzeug in Acrobat Pro und Xodo): Wert direkt an der Messung, Maßstab 1:1 bis 1:1000 oder „Aus bekannter Strecke“ (Kalibrieren an einer markierten Strecke; Messungen gleichen Maßstabs ziehen mit). Papiermaß aus der Seitengröße der PDF, bei Scans/Fotos A4. Bemaßungslinie mit Endstrichen, Fläche gestrichelt und leicht gefüllt; beim Speichern als Vektor (Artefakt) mit Messwert als echtem Text, auch im Bild-Export.
- Getestet im Browser: 105 mm bei 1:100 = 10,50 m; kalibriert auf 5 m → 1:47,6; Fläche 105 × 74,25 mm bei 1:50 = 19,49 m²; Messwerte als Text in der PDF; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe ohne Befund.

### PDF/A prüfen
- Menü → **„PDF/A prüfen …“** (wie bei PDF24 und Xodo): Kurzprüfung angelehnt an ISO 19005-2 – PDF/A-Kennung (XMP pdfaid), Dateikopf mit Binärkennung, Verschlüsselung, OutputIntent mit ICC-Profil, eingebettete Schriften, JavaScript (OpenAction, Names, AA, JS-Aktionen), verbotene Aktionen und Medien, druckbare/sichtbare Anmerkungen mit Erscheinungsbild, LZW, Transparenzgruppen, Anhänge (PDF/A-2 vs. -3), Titel in Info und XMP. Bericht wie bei der Barrierefreiheit, „Als PDF/A speichern“ repariert. Neues Modul `js/pdfacheck.js`.
- Getestet: `tests/pdfacheck.test.js` (3 Fälle), im Browser: gewöhnliche PDF → 3 Mängel (Kennung, Farbprofil, Schrift), von PDFMy erzeugtes PDF/A → keine Auffälligkeiten; axe ohne Befund.

### LibreOffice/OpenOffice in PDF
- **.odt und .ods** (OpenDocument, ISO/IEC 26300) öffnen jetzt direkt als PDF (wie bei PDF24 und Smallpdf): `Office.odt` mit Überschriften (Gliederungsebene), Absätzen mit Ausrichtung und Fettdruck, Aufzählungen/Nummerierungen, Tabellen (Kopfzeilen, wiederholte Spalten begrenzt), Bildern und Seitenformat; `Office.ods` mit allen Blättern, Zahlen-, Währungs-, Prozent- und Datumswerten; tausendfach wiederholte leere Zeilen/Spalten werden begrenzt.
- Getestet: `tests/office.test.js` (2 neue Fälle), im Browser .odt und .ods umgewandelt.

### Serienversand von Unterschriftsanfragen
- „Zur Unterschrift senden“ → **„Serienversand“** (wie Bulk Send bei DocuSign und DocuSeal): Empfängerliste als Zeilen („Name; E-Mail“), aus Outlook („Name <E-Mail>“) oder als CSV aus Excel/Outlook (Trennzeichen ; , Tab, Kopfzeile mit Name/Vorname/Nachname/E-Mail erkannt, UTF-8 oder Windows-1252), doppelte Adressen entfallen, ungültige Zeilen werden genannt; höchstens 200. Felder einmal setzen – jede Person bekommt eine eigene Anfrage (eigene Kennung, eigenes Prüfprotokoll), E-Mail-Entwurf und Eintrag im Posteingangsbuch (mit „Erinnern“). Bis 10 Empfänger direkt in Outlook (pdfmy Scan), sonst ZIP mit allen .eml-Entwürfen und Empfänger.csv. Neue Funktion `SigReq.recipients`.
- Getestet: `tests/sigreq.test.js` (neuer Fall: Zeilen, Outlook-Format, CSV mit Kopfzeile, Höchstzahl); im Browser 3 Empfänger → ZIP mit 3 Entwürfen an die richtigen Adressen, 3 Einträge im Posteingangsbuch; PDF aus Annas Entwurf geöffnet: „Anna Muster ist dran“; axe ohne Befund.

### Word und Excel in PDF
- **.docx und .xlsx** öffnen jetzt direkt als PDF (wie „Word/Excel to PDF“ bei iLovePDF, Smallpdf, PDF24 – aber ohne Upload): neues Modul `js/office.js` ohne Fremdbibliothek (ZIP über DecompressionStream, eigener XML-Parser). Word: Überschriften (Formatvorlagen „heading n“/Gliederungsebene), Absätze mit Ausrichtung und Fettdruck, Aufzählungen und Nummerierungen (numbering.xml, auch a)/i.), Tabellen (mit Kopfzeile, verbundene Zellen), PNG/JPEG-Bilder in Originalgröße, Seitenumbrüche, Seitenformat und Rand aus der Datei; versteckter und gelöschter Text entfällt. Excel: sichtbare Blätter als Tabellen, gemeinsame Zeichenfolgen, Zahlen-/Währungs-/Prozentformat, Datumswerte. Satz über `js/textpdf.js` (neu: Bausteine, Bilder, Ausrichtung, Seitenformat).
- Ältere Formate (.doc, .xls, .ppt, .odt): verständlicher Hinweis statt Fehler.
- Getestet: `tests/office.test.js` (3 Fälle: Word mit allen Bausteinen inkl. Deflate-ZIP, US-Letter, Text mit pypdf strict; Excel mit Formaten, verstecktem und leerem Blatt; Fehlerfälle), im Browser Word- und Excel-Export von PDFMy zurück in PDF umgewandelt.

## 2026-10-20

### Zusammenfassen und fragen ohne Upload
- Menü → **„Zusammenfassen und fragen …“** (wie „AI Summarizer“/„Chat mit PDF“ bei Acrobat, Smallpdf, iLovePDF, PDFgear – aber lokal): eingebaute KI des Browsers (Summarizer-API und Prompt-API, Chrome ab 138, Gemini Nano auf dem Gerät). Arten Kernpunkte, Kurzfassung, „Worum geht es?“, Überschrift; Länge kurz/mittel/ausführlich; Ausgabe in der Sprache der Oberfläche (sonst Englisch). Lange Dokumente abschnittsweise (an Absatz-, Zeilen- und Satzgrenzen, nichts geht verloren), dann Gesamtzusammenfassung. Fragen werden nur aus dem Dokument beantwortet (Systemanweisung: nichts erfinden). Ergebnis als „maschinell erstellt“ gekennzeichnet, kopierbar.
- Getestet im Browser mit nachgebildeter KI (Abschnitte, Gesamtzusammenfassung, Frage, Hinweis bei zu langem Dokument), axe ohne Befund; andere Browser: Hinweis statt Funktion.

### Texterkennung für Arabisch, Persisch, Hebräisch, Chinesisch, Japanisch, Koreanisch
- 7 weitere Sprachen der Texterkennung (Tesseract 4.0.0_best_int über @tesseract.js-data 1.0.0, je 0,4–2 MB, Laden bei Bedarf; gzip geprüft): ara, fas, heb, chi_sim, chi_tra, jpn, kor – wählbar unter „Dokumentsprache“; Arabisch und Chinesisch erkennt die Automatik selbst (die sicherste Schrift gewinnt).
- **Unsichtbare Textebene für jede Schrift:** neue Platzhalterschrift `js/glyphless.js` (564 Byte TrueType, CIDFontType2/Identity-H, ToUnicode) wie GlyphLessFont in Tesseract/OCRmyPDF – Zeichen, die die eingebettete DejaVu-Schrift nicht hat, bleiben durchsuchbar und kopierbar, ohne große CJK-Schrift. Chinesisch/Japanisch: Zeichen einer Zeile als ein Textstück, im erkannten Text und in Markdown/HTML ohne Leerzeichen dazwischen.
- **Fehler behoben:** Die automatische Drehungserkennung drehte Seiten in nichtlateinischer Schrift (lateinisches Modell → Zeichensalat) fälschlich um 90°; jetzt nur noch bei lesbarem Ergebnis (Sicherheit ≥ 60 %). Die Schriftprüfung lief nicht, wenn der Zeichensalat zufällig „deutsch“ aussah.
- Getestet: im Browser chinesische und arabische Seite automatisch erkannt (89 % / 86 %), PDF/A: veraPDF PDF/A-2b und PDF/UA-1 PASS, qpdf ohne Befund, Text mit pypdf (strict) korrekt (Arabisch in logischer Reihenfolge); `tests/glyphless.test.js` (2 Fälle).

### Übersetzen ohne Upload
- Menü → **„Übersetzen …“** (wie „PDF übersetzen“ bei iLovePDF, Smallpdf, PDFgear – aber ohne Upload): eingebauter Übersetzer des Browsers (Translator API, Chrome ab 138), läuft auf dem Gerät; Sprachpaket lädt der Browser einmalig. Gliederung über `Tools.docBlocks`, Satz mit `js/textpdf.js` – Ergebnis als neue PDF im eigenen Reiter (Dateiname mit Sprachkürzel). Tabellenzeilen werden im Zusammenhang übersetzt, Zahlen/Beträge bleiben. Andere Browser: Hinweis statt Funktion.
- Getestet: im sichtbaren Chrome 155 (DE → EN, Sprachpaket geladen, Überschrift/Absatz/Liste/Tabelle übersetzt, neuer Reiter), headless ohne Sprachpaket: saubere Fehlermeldung; axe ohne Befund.

### Digitale Signatur mit Zeitstempel (PAdES B-T)
- Speichern-Dialog: **„mit Zeitstempel“** neben „Digital signieren“ (wie Stirling-PDF, Acrobat): Zeitstempel nach RFC 3161 als unsigniertes Attribut signature-time-stamp – PAdES-Baseline B-T (ETSI EN 319 142-1). Gilt für eigene Zertifikate (.p12/.pfx) und Windows-Zertifikate/Signaturkarten. Anfrage über pdfmy Scan (`/tsa`, Zeitstempeldienste erlauben keine Browser-Anfragen), Dienste DigiCert → Sectigo → DFN → FreeTSA der Reihe nach; geprüft werden Status, Hashwert und Nonce der Antwort. Übertragen wird nur der SHA-256-Wert des Signaturwerts. Platz für die Signatur mit Zeitstempel 24 KB.
- **Fehler behoben:** Die Platzhaltergröße der Signatur lag in einer gemeinsamen Variablen – zwei gleichzeitige Signiervorgänge hätten sich stören können; jetzt je Vorgang.
- Getestet: `tests/pdfsign.test.js` (neuer Fall: Dienstfehler, gleichzeitige Vorgänge); live gegen DigiCert und Sectigo (`tests/_ts_live.js`); pyHanko: intakt, gültig, ganze Datei, Zeitstempel intakt mit Zeit; veraPDF PDF/A-2b und PDF/UA-1 PASS für signierte PDF/A mit Zeitstempel; Windows-CMS (SignedCms) bleibt beim Einbau Byte für Byte erhalten; im Browser über pdfmy Scan 1.9.0 signiert, PDFMy-Prüfung zeigt „Mit Zeitstempel“; axe ohne Befund.

### Abläufe speichern
- Speichern-Dialog: **„Als Ablauf speichern …“** merkt Format, Größe, Seitenzahlen, Kopf-/Fußzeile, Wasserzeichen, Bates, Briefbogen, Bereinigen, Ränder/A4, Graustufen und Bögen unter einem Namen; Auswahl oben unter „Ablauf“ übernimmt alles mit einem Klick (wie „Workflows“ bei iLovePDF und Sejda). Eigene Abläufe für PDF/PDF/A erscheinen auch in der **Stapelverarbeitung**. Passwort und Signatur werden nie gespeichert; Speicherort nur im Browser des Geräts.
- **Fehler behoben:** Graustufen-Speichern verlor in der Stapelverarbeitung die Textebene noch nicht angezeigter PDF-Seiten; „In Graustufen“ blieb beim nächsten Öffnen des Dialogs angehakt.
- Getestet im Browser: Ablauf speichern (ohne Passwort), Auswahl übernimmt Einstellungen, Stapel mit Ablauf (2 Dateien, grau, Fußzeile, Seitenzahl, Text durchsuchbar), axe ohne Befund in Speichern- und Stapel-Dialog.

### pdfmy Scan 1.9.0 (Windows) / 1.1.9 (Mac, Linux): Weiterleitung für Zeitstempel
- Neuer Endpunkt `/tsa`: leitet Zeitstempel-Anfragen (RFC 3161) an öffentliche Zeitstempeldienste weiter – Browser dürfen diese nicht direkt abfragen (kein CORS). Nur feste Liste bekannter Dienste (DigiCert, Sectigo, DFN, FreeTSA, GlobalSign, SSL.com, Entrust, IdenTrust, SwissSign), Anfrage höchstens 4 KB, Antwort höchstens 64 KB – kein offener Proxy. Grundlage für signierte PDFs mit Zeitstempel (folgt). Getestet: Perl-Fassung lokal gegen DigiCert (Antwort 5,9 KB), fremde Adresse abgelehnt.

### Seiten halbieren
- Menü → **„Seiten halbieren …“** (wie bei PDF24 und Sejda): Doppelseiten-Scans und A3-Bögen werden in zwei Seiten geteilt – senkrecht oder waagerecht, nur Querformat oder alle Seiten, optional rechte Hälfte zuerst. Verlustfrei über MediaBox (flache Seitenkopie: Inhalt, Schriften und Bilder werden geteilt, die Datei wird nicht doppelt so groß); Drehung wird berücksichtigt, Links und Markierungen bleiben auf ihrer Hälfte. Briefdaten bleiben erhalten. `Layout.halve` in `js/layout.js`.
- Getestet: `tests/layout.test.js` (2 neue Fälle: quer/hoch, 90°-Drehung, Anmerkungen, oben/unten, rechts zuerst), im Browser mit Doppelseite + Hochformatseite, axe ohne Befund.

### Text, Markdown und CSV in PDF
- **.txt, .md, .csv** öffnen jetzt direkt als PDF (wie „TXT/Markdown/CSV to PDF“ bei PDF24, Smallpdf): neues Modul `js/textpdf.js` – A4 mit eingebetteten DejaVu-Schriften; Markdown mit Überschriften, Absätzen, Listen (auch Aufgaben ☐/☑, verschachtelt), Zitaten, Code-Blöcken, Tabellen und Trennlinien; CSV mit erkanntem Trennzeichen (; , Tab |), Anführungszeichen, Kopfzeile auf jeder Seite, Querformat ab 7 Spalten, Zahlen rechtsbündig. Kodierung UTF-8, sonst Windows-1252 (ältere Excel-CSV). Seitenzahlen bei mehreren Seiten.
- Getestet: `tests/textpdf.test.js` (5 Fälle, Text mit pypdf strict geprüft), im Browser .md/.csv (Windows-1252, 3 Seiten)/.txt importiert; Zeilenumbrüche in TXT wurden zunächst zu „?“ – behoben.

### iPhone-Fotos (HEIC) und TIFF in jedem Browser
- **HEIC/HEIF** (iPhone-Fotos) und **TIFF** (auch mehrseitig, Fax G3/G4, LZW, Deflate, JPEG) öffnen jetzt auch in Chrome, Edge und Firefox – bisher konnte das nur Safari. Lokal dekodiert mit libheif 1.23.5 (WebAssembly, LGPL-3.0) bzw. UTIF.js 3.1.0 und pako 2.1.0 (MIT), erst beim ersten Bedarf geladen. Jede TIFF-Seite wird eine Seite; Vorschaubilder im TIFF werden übersprungen, ungleiche Fax-Auflösung (204 × 98 dpi) wird entzerrt.
- Getestet im Browser: HEIC-Beispiel von libheif (1280 × 854, Bild korrekt), zweiseitiges LZW-TIFF, Fax G3 mit 204 × 98 dpi (Höhe verdoppelt), Deflate-TIFF.

### In Graustufen speichern
- Speichern-Dialog → Farbe → **„In Graustufen“** (wie „Graustufen“ bei PDF24, Sejda, Stirling-PDF): Seiten werden gerastert und in Grauwerte (ITU-R BT.601) umgerechnet; Stempel, Text, Markierungen, Kopf-/Fußzeilen über DeviceGray, Unterschriften und Bilder ebenfalls grau. Textebene bleibt durchsuchbar; für PDF und PDF/A.
- Getestet: Browser (gerenderte Seite ohne einzige farbige Stelle, Text weiter auffindbar, nächstes Speichern wieder farbig), veraPDF PDF/A-2b und PDF/UA-1 PASS, axe ohne Befund, 160/160 Unit-Tests.

### PDF in Markdown und HTML
- Speichern-Dialog: neue Formate **Markdown** (.md) und **HTML** – wie „PDF to Markdown“ bei iLovePDF (07/2026) und PDF24. Gliederung aus der Textlage: Überschriften (Schriftgröße/fett), Absätze mit Silbentrennung, Aufzählungen (• – 1.), Tabellen (gleiche Spalten über mehrere Zeilen); Seitenwechsel als Kommentar bzw. Trennlinie. HTML mit Sprache, Titel und Tabellenköpfen (barrierefrei). Neue Funktionen `docBlocks`, `toMarkdown`, `toHtml` in `js/tools.js`.
- Getestet: `tests/markdown.test.js` (4 Fälle), im Browser mit Angebots-PDF (Überschrift, Absatz, Liste, Tabelle), erzeugtes HTML mit axe ohne Befund.

### Formular-Designer: Auswahlliste, Optionsfelder, Pflichtfeld
- Werkzeug „Formularfeld“ kann jetzt auch **Auswahllisten** (Dropdown mit eigenen Einträgen) und **Optionsfelder** (Radiobuttons; gleicher Name = eine Gruppe, Wert aus der Beschriftung rechts daneben) anlegen – wie der Formular-Designer in Acrobat, PDF24 und Sejda.
- Neuer Haken **„Pflichtfeld“** (PDF-Kennzeichen Required, Hinweis im Tooltip); wirkt auch auf das markierte Feld bzw. die ganze Optionsgruppe. Doppelklick ändert Einträge, Gruppe und Wert.
- Getestet: Feldtypen, Optionen und Pflichtkennzeichen im Browser und mit pypdf (strict); veraPDF PDF/A-2b und PDF/UA-1 PASS; axe ohne Befund (hell, dunkel, mobil).
- GitHub-README: YouTube-Link auf den Kanal @haus-it korrigiert.

### Weitere Lücken aus dem Wettbewerbsvergleich: Format, Bögen, Anhänge, Formen, visueller Vergleich
- **Weiße Ränder entfernen / Alle Seiten auf A4** (Speichern-Dialog, wie „Zuschneiden“ und „Seitengröße ändern“ in Acrobat, Sejda, PDF24): Inhaltsbereich jeder Seite wird aus der fertigen PDF ermittelt (Staub auf Scans zählt nicht) und als CropBox gesetzt; „auf A4“ legt jede Seite maßstabsgetreu und mittig auf A4 hoch/quer – ohne Neurastern, Links, Markierungen und Formularfelder wandern mit. Neues Modul `js/layout.js`.
- **2 oder 4 Seiten pro Blatt, Broschüre** (Drucken und Speichern): Seiten verkleinert auf A4; Broschüre in Heftreihenfolge (A4 quer, je Seite zwei A5-Seiten, auf Vielfache von 4 aufgefüllt), gedrehte Seiten richtig ausgerichtet.
- **Dateianhänge** (Menü → Dateianhänge): eingebettete Dateien anzeigen, speichern, entfernen, neue anhängen. **Fehler behoben:** Anhänge der Vorlage gingen beim Speichern bisher verloren – jetzt bleiben sie erhalten. PDF/A-2b: nur Anhänge, die selbst PDF/A sind (ISO 19005-2, 6.8); „Versteckte Daten entfernen“ entfernt alle.
- **Formen und Bilder** (Werkzeugleiste): Rechteck, Ellipse, Linie, Pfeil mit Farbe, Strichstärke und Füllung (Umschalt: gerade Linie); „Bild“ fügt Logo oder Foto ein (PNG mit Transparenz, Fotos als JPEG). Vektor in der PDF, als Artefakt bzw. Abbildung mit Alternativtext getaggt; auch im Bild-Export und in der Kommentarliste.
- **Visueller Vergleich** (Mit anderer Fassung vergleichen → „Bild (Überlagerung)“): Seiten werden übereinandergelegt, rot = nur erste, grün = nur zweite Fassung, Rahmen um jede geänderte Stelle, Überblick „Unterschiede auf Seite …“; Kantenglättung und einzelne Pixel zählen nicht.
- Getestet: Unit-Tests (`tests/layout.test.js`: Heftreihenfolge, CropBox, A4 inkl. Link-Rechteck, 2/4 pro Blatt, Broschüre; `pixelDiff`), im Browser Letter/A5/klein auf A4, Ränder entfernt, Broschüre und 4 pro Blatt sichtbar geprüft, Formen in PDF und Bild-Export deckungsgleich, Anhang erhalten/entfernt/neu, PDF/A ohne Nicht-PDF/A-Anhang, Vergleich findet zwei Stellen auf Seite 2.

### Mehr Leistungsumfang nach Wettbewerbsvergleich: Aufteilen, Briefbogen, Bereinigen
- Wettbewerbsanalyse (Acrobat, Smallpdf, iLovePDF, PDF24, Sejda, PDFgear, Stirling-PDF, Foxit, Xodo, PDF-XChange, Nitro, DocuSign, DocuSeal) – die drei wichtigsten Lücken umgesetzt:
- **PDF aufteilen** (Kachel und Menü): alle N Seiten, an den Lesezeichen (Kapitelname im Dateinamen), nach Dateigröße (z. B. höchstens 5 MB für E-Mail) oder nach Seitenbereichen; Vorschau „Ergibt n Datei(en)“, Ausgabe als ZIP oder in die Ablage.
- **Auf den eigenen Briefbogen legen** (Speichern-Dialog): Seite 1 des Briefbogens unter die erste, Seite 2 unter alle weiteren Seiten; als eigener Inhaltsstrom unter dem Seiteninhalt und als Artefakt markiert. Nur für normale PDF.
- **Versteckte Daten entfernen** (Speichern-Dialog, wie „Bereinigen“ in Acrobat Pro): Kommentare/Notizen/Markierungen der Vorlage, Skripte (Seiten- und Link-Aktionen), eingebettete Dateien und Medien, Autor, Betreff, Stichwörter, Seiten-Metadaten; Links bleiben.
- **Fehler behoben:** PDF-Seiten mit wenig Text (unter 20 Zeichen, z. B. nur eine Überschrift) galten als leer und wurden beim Speichern mit „Leerseiten weglassen“ entfernt. Seiten mit echtem Text sind jetzt nie leer.
- Getestet: alle vier Arten des Aufteilens (ZIP-Inhalt geprüft), Briefbogen (Pixelprüfung Seite 1/Folgeseiten, Text darüber; Datei geprüft mit qpdf/pikepdf und pypdf), Bereinigen (Kommentar, JavaScript, Seitenaktion, Autor/Betreff entfernt, Link erhalten), Unit-Tests.

### Zur Unterschrift senden: E-Mails, Erinnerung und Prüfprotokoll in der Sprache der Oberfläche
- Bisher waren diese Texte immer Deutsch, auch wenn PDFMy z. B. auf Türkisch lief. Jetzt nutzt PDFMy dafür die Wörterbücher (40 Sprachen); Namen, Titel, Daten und die eigene Nachricht werden nie übersetzt.
- Auch Meldungen im Dialog (fehlende Namen, ungültige Adressen) sind jetzt übersetzt; `js/sigreq.js`, `js/pdfinc.js` und `js/pdfcrypt.js` gehören zur Textsammlung.
- Getestet: Unit-Test (Übersetzungsfunktion bekommt nur Vorlagen mit Platzhaltern, Werte werden danach eingesetzt), Ende-zu-Ende auf Türkisch.

### Outlook-Anhänge: dauerhafte Lösung anbieten; Qualitätsrundgang über das Menü
- Ist ein übergebener Anhang nicht lesbar und ist „PDFMy (pdfmy Scan)“ nicht Standard für PDFs (sondern z. B. die Chrome-App), fragt PDFMy, ob es das jetzt einstellen soll – dann läuft das Öffnen immer über pdfmy Scan, das die Datei sofort sichert (Windows: Einstellungen öffnen sich; Mac/Linux: direkt).
- Automatischer Rundgang über alle 24 Funktionen im Menü „… Mehr“ (mit Testdokument): ohne Befund.

### pdfmy Scan 1.8.9 (Windows) und 1.1.8 (Mac/Linux): Anhänge auch aus dem Internet-Cache
- Rückmeldung: Ein Outlook-Anhang („… Logistik[76].pdf“) war nicht lesbar und wurde auch nicht nachgereicht. Der Name mit „[n]“ zeigt den Windows-Internet-Cache (INetCacheIE…), den pdfmy Scan bisher nicht durchsucht hat (nur Content.Outlook).
- Suche jetzt im gesamten INetCache (klassisches Outlook, Outlook im Web-Modus, Webmail), in „Temporary Internet Files“, beim neuen Outlook (Olk, App-Paket), in Temp und – nur Dateien der letzten 30 Minuten mit genau diesem Namen – im Download-Ordner; Mac/Linux zusätzlich Downloads.
- Protokoll: Wird eine Datei nicht gefunden, steht im Protokoll (und damit in „Problem melden“), wo gesucht wurde – am Mac auch, wenn macOS den Zugriff auf einen Ordner verweigert.
- Getestet: Datei mit dem gemeldeten Namen im INetCacheIE gefunden (0,2 s), Protokolleintrag bei „nicht gefunden“, Perl-Syntaxprüfung.

### Qualitätsrundgang: alle 20 Werkzeuge automatisch geprüft, zwei Fehler behoben
- Automatischer Rundgang über alle Kacheln der Startseite (Datei laden, Werkzeug ausführen, speichern, Fehler/Konsole prüfen): 18 ohne Befund.
- **Formular ausfüllen** blieb bei „Formularfelder werden gesucht …“ stehen: Die Suche nach Schreiblinien startete, bevor die Seiten geladen waren. Jetzt startet sie, wenn die Datei vollständig geöffnet ist (erkennt z. B. „Name“, „Datum“ und macht daraus ein ausfüllbares Formular). Dabei Suchmuster für Felder einer Unterschriftsanfrage korrigiert.
- **PDF verkleinern** konnte bereits schlanke PDFs größer machen. Wird nichts kleiner und wurde nichts geändert, speichert PDFMy jetzt das Original unverändert und sagt das in der Statuszeile; Dateien mit großen Bildern werden weiter verkleinert (Test: 448 KB → 45 KB).

### Quellcode nur zur nicht-kommerziellen Nutzung
- Lizenz des Quellcodes auf GitHub von AGPL-3.0 auf **PolyForm Noncommercial License 1.0.0** umgestellt: frei für private Nutzung, Lernen, Forschung, Bildung und Gemeinnützige; kommerzielle Nutzung nur mit schriftlicher Lizenz der Mentor GmbH. Die Nutzung von pdfmy.de bleibt für alle kostenlos.
- Zusätzliche Bedingungen bleiben (NOTICE): Copyright-Hinweise, „Basiert auf PDFMy – www.pdfmy.de“, Banner Haus iT / „powered by Mentor Group“. LICENSE mit „Required Notice“-Zeilen, SPDX-Kennung in allen Quelldateien (PolyForm-Noncommercial-1.0.0), README/CONTRIBUTING/Hilfe angepasst; Beiträge räumen der Mentor GmbH ein einfaches Nutzungsrecht ein.

### Startseite: „Neu in PDFMy“; Wörterbücher aufgeräumt
- Neuer Kasten „Neu in PDFMy“ über „helfen Sie mit“: die neuesten Funktionen (Unterschreiben lassen per E-Mail, Echtheit nachweisbar, Outlook-Anhänge, Scanner aufwecken) mit Link „Alle Neuerungen“ auf das Änderungsprotokoll auf GitHub. In allen Sprachen, axe ohne Befund (hell, dunkel, mobil).
- Wörterbücher: verwaiste Einträge (alte Fassungen geänderter Texte) entfernt – nur solche, deren Text nachweislich nirgends mehr im Quelltext steht.

### Zur Unterschrift senden: „Zur Kenntnis“ und geführtes Ausfüllen
- **Zur Kenntnis:** Adressen, die nicht unterschreiben, bekommen das Ergebnis (Abschluss oder Ablehnung) in Kopie – nicht die Zwischenschritte. Bereinigt (klein, ohne Doppelte, Komma/Semikolon/Leerzeichen), geprüft, im Prüfprotokoll, in Vorlagen und in der Anlage der PDF.
- **Geführt ausfüllen:** Leiste zeigt „x von y Angaben ausgefüllt“ (aktualisiert beim Tippen); „Nächstes Feld →“ springt in Lesereihenfolge von Feld zu Feld, zuerst zu offenen Pflichtangaben, fokussiert Eingabe bzw. „Hier unterschreiben“; Enter im Textfeld springt weiter.
- Getestet: Unit-Test (Bereinigung, Prüfung, Kopie nur beim Ergebnis, Protokoll, Vorlage, JSON); Ende-zu-Ende (Fortschritt, „Nächstes Feld“, Enter, Kopie-Empfänger nur in der Abschluss-E-Mail, Protokollzeile); axe ohne Befund (hell, dunkel, mobil).

### pdfmy Scan 1.8.8 (Windows): E-Mails öffnen sich direkt im Mail-Programm
- Vorbereitete E-Mails (Zur Unterschrift senden, Weitersenden, Ablehnen, Erinnern, Teilen → E-Mail, Fehlerbericht) öffnet PDFMy mit pdfmy Scan direkt als neue, sendebereite Nachricht mit Anhang (Outlook: .eml mit „X-Unsent: 1“) – kein Umweg mehr über den Download-Ordner. Neuer Endpunkt `POST /maildraft` (Herkunftsprüfung, Pflicht-Header; Entwürfe im eigenen Ordner, nach einem Tag entfernt).
- Ohne pdfmy Scan (und am Mac/unter Linux) wie bisher als .eml-Datei; Meldungen in der Statuszeile sagen, was passiert ist.
- Getestet: Endpunkt (200, Datei mit Umlaut-Namen angelegt, 403 für fremde Herkunft); PDFMy öffnet den Entwurf über pdfmy Scan ohne Download, Unterschriftsanfrage mit passender Meldung; Unit-Tests.

### Zur Unterschrift senden: Echtheit nachweisbar
- Unterschriften werden an die empfangene PDF **angehängt** statt sie neu zu schreiben (inkrementelles Speichern, ISO 32000-2 7.5.6; neues Modul `js/pdfinc.js`, Querverweis-Tabelle oder -Strom passend zur Datei). Jede Fassung bleibt Byte für Byte erhalten; neue Objekte bekommen freie Nummern oberhalb aller vorhandenen (auch Objekt-Container).
- **Echtheit prüfen:** „Übersicht“ rechnet für jede Person nach, ob die Fassung, die sie unterschrieben hat (SHA-256), unverändert in der Datei steckt – „✓ unverändert enthalten“ bzw. Hinweis „nicht nachweisbar“, wenn die Datei dazwischen neu gespeichert wurde. Prüfprotokoll mit Hinweis darauf.
- Rückfall: Wurde am Dokument sonst etwas geändert (Seiten, Drehung, weitere Anmerkungen), schreibt PDFMy wie bisher neu. Formularfelder der vorigen Person werden auch aus dem Formularverzeichnis entfernt; die Anfrage-Anlage steht nur einmal in der Datei.
- Getestet: Unit-Tests (Anhängen mit Querverweis-Strom und -Tabelle, Original bleibt vorn, frühere Fassungen nachweisbar, neu geschriebene nicht, neue Seite/Anlage, freie Objektnummern); Ende-zu-Ende mit zwei Personen bis zur fertigen PDF mit Prüfprotokoll (beide Fassungen nachweisbar, Gegenprobe neu gespeichert: 0 von 2); unabhängig geprüft mit qpdf/pikepdf (keine Fehler), pypdf (strikt), pdf.js, pdf-lib; bisherige Abläufe (Ablehnen, Text-/Ankreuzfelder, anderes PDF-Programm) unverändert.

### Startseite: „Verfügbar in 40 Sprachen“ sofort sichtbar
- „Verfügbar in 40 Sprachen“ steht als Punkt in der Häkchen-Zeile unter „Dateien wählen“ (nach Rückmeldung statt eigener Sprachauswahl unter der Überschrift). Übersetzt in alle Sprachen.
- Fehlende Übersetzung der Ladefehler-Meldung nachgetragen.

### pdfmy.de lädt schneller
- Messung vorher (20.10.2026, ohne Cache): Startseite 41 Anfragen, 1.421 KB bis zum Seitenaufbau, bedienbar nach 4–7 s.
- **Bibliotheken bei Bedarf:** fontkit (Schriften einbetten, 338 KB), pdf.js (PDFs anzeigen, 148 KB), jsQR (QR-Codes lesen, 57 KB) und qrcode (QR-Codes erzeugen, 12 KB) werden nicht mehr beim Start geladen, sondern beim ersten Gebrauch bzw. im Leerlauf nach dem Seitenaufbau. Wird eine Datei direkt beim Start geöffnet, lädt PDFMy sie nach und ergänzt GiroCode/Trennblatt-Erkennung anschließend. Offline-Betrieb unverändert (Service Worker hält alles vor).
- **Logo** „powered by Mentor Group“ in passender Größe (408 × 96 statt 900 × 212 Pixel): 115 KB → 6 KB.
- **Schrift:** kursive Archivo (100 KB) entfällt, Kursivschrift wird aus der normalen Schrift erzeugt.
- Ergebnis: rund 760 KB (gut die Hälfte) weniger beim ersten Laden.
- Getestet: 144 Unit-Tests; Funktionsprobe direkt nach dem Start (Bibliotheken noch nicht geladen): Brief-Foto mit Texterkennung, PDF/A speichern mit eingebetteter Schrift und wieder öffnen, GiroCode lesen und anzeigen, Trennblatt erzeugen, kompletter Unterschriftsablauf; axe ohne Befund (hell, dunkel, mobil).

### pdfmy Scan 1.8.7 (Windows) und 1.1.7 (Mac/Linux): Anhänge aus Outlook öffnen sich zuverlässig
- Rückmeldung vom Mac: Doppelklick auf einen Outlook-Anhang meldete „… ist nicht mehr lesbar“. Ursache: Ist die Chrome-App „PDFMy“ selbst Standard für PDFs, bekommt Chrome den Pfad im geschützten Outlook-Ordner (~/Library/Containers/com.microsoft.Outlook/…), den es nicht lesen darf. Geprüft für alle Systeme: neues Outlook unter Windows legt Anhänge kurzlebig unter Olk bzw. im App-Paket ab, Chromium als Snap darf Thunderbird-Anhänge in /tmp nicht lesen.
- **Sofort sichern:** pdfmy Scan kopiert Dateien aus Outlook-/Temp-Ordnern beim Öffnen in den eigenen Ordner (je Kopie ein Unterordner, Dateiname bleibt; nach einem Tag entfernt) – Windows: INetCacheContent.Outlook, Olk, Outlook-App-Paket, Temp; Mac/Linux: App-Container, Temp.
- **Nachreichen:** Kann PDFMy eine übergebene Datei nicht lesen, holt es sie über pdfmy Scan (`GET /attachment?name=…`): Suche nach der frisch abgelegten Datei gleichen Namens nur in den Anhang-Ordnern von Outlook, Apple Mail, Thunderbird und Temp, nur PDF/Bilder, höchstens 30 Minuten alt, höchstens 8 Sekunden; nur für PDFMy (Herkunftsprüfung, Pflicht-Header). Das hilft auch, wenn die Chrome-App als Standard eingestellt ist.
- Verständlichere Meldung, wenn es ohne pdfmy Scan nicht geht.
- Getestet: Windows-Build, /attachment mit Datei im Olk-Ordner (gefunden in 0,1 s, Umlaute), 404 ohne Treffer, 403 für fremde Herkunft; Kopie aus INetCacheContent.Outlook beim Öffnen; Perl-Dienst (Linux-Modus) findet Datei in Temp, Umlaute, 403 ohne Header/fremde Herkunft, unzulässige Dateitypen abgewiesen; PDFMy lädt eine nicht lesbare Datei über pdfmy Scan nach (Name, Größe, Typ).

### Offener Quellcode auf GitHub (haus-it/pdfmy)
- PDFMy steht zur freien Weiterentwicklung auf https://github.com/haus-it/pdfmy – © Mentor GmbH, Lizenz AGPL-3.0-or-later.
- Zusätzliche Bedingungen nach § 7 b AGPLv3 (NOTICE): Banner Haus iT / Mentor GmbH unten auf der Startseite und „powered by Mentor Group“ bleiben sichtbar; wer den Code nutzt, weist sichtbar auf „Basiert auf PDFMy – www.pdfmy.de“ hin. Name und Logo sind nicht lizenziert.
- Copyright-Kopf (mit SPDX-Kennung) in allen eigenen Quelldateien; README, CONTRIBUTING, NOTICE mit Kontakt und Kanälen (LinkedIn, YouTube, Facebook).
- Nicht veröffentlicht: Zugangsdaten (.deploy), Signier-Einrichtung, Build-Ausgaben, Presseverteiler; der Hosting-Benutzername ist aus Skripten und Doku entfernt.
- Website: Link „Quellcode (GitHub)“ in der Fußzeile, Hinweis in der Hilfe.
- Barrierefreiheitserklärung: festes Prüfdatum statt Build-Datum (vorher änderte sich „Erstellt am“ bei jedem Build).

## 2026-10-19

### Zur Unterschrift senden: andere PDF-Programme, Frist und Erinnerung, Vorlagen
- **Unterschreiben auch ohne PDFMy:** Die Felder der Person, die dran ist, stehen zusätzlich als echte PDF-Formularfelder in der Datei (Signaturfeld, Text, Datum, Name vorbelegt, Ankreuzfeld; Name `pdfmy_<Anfrage>_<Feld>`, Tooltip „Feldart – Person“). So geht es auch in Adobe Acrobat Reader, Vorschau (Mac) oder Edge. Kommt die PDF zurück, übernimmt PDFMy die Eingaben und erkennt die Unterschrift (ausgefüllte Felder, digitale Signatur im Feld, neue Freihand-/Text-/Stempel-Anmerkungen) → „Als unterschrieben übernehmen …“; sonst von Hand „In anderem Programm unterschrieben …“. Protokoll und Prüfprotokoll vermerken „anderes PDF-Programm“. Felder der vorigen Person werden beim Weitersenden entfernt; das eigene Formular-Panel zeigt diese Felder nicht.
- **Frist und Erinnerung:** Frist im Dialog; steht in der E-Mail („Bitte bis …“), im Posteingangsbuch als Frist (Startseite „Fristen“, tägliche Erinnerung) und erledigt sich mit der letzten Unterschrift. „Erinnern“ in der Zeile der Anfrage bereitet eine Erinnerungs-E-Mail an die Person vor, die gerade dran ist (vor der ersten Unterschrift mit der abgelegten PDF).
- **Vorlagen:** „Als Vorlage speichern …“ merkt Personen, Felder (Seite und Lage), Nachricht und Frist in Tagen (bis zu 30 Vorlagen, nur auf diesem Gerät); im Dialog oben auswählen bzw. löschen.
- Die E-Mail an die Unterzeichner erklärt zusätzlich den Weg ohne PDFMy.
- Getestet: Unit-Tests (Frist, Erinnerung, Feldnamen, Protokoll „anderes PDF-Programm“, Vorlagen); Ende-zu-Ende: Frist in E-Mail und Posteingangsbuch, „Erinnern“, Vorlage speichern und auf neues Dokument anwenden, echte Felder in der PDF (Sig/Tx/Btn, Name vorbelegt), Ausfüllen mit pdf-lib als „anderes Programm“ (Text, Ankreuzfeld, Freihand-Unterschrift), Erkennung und Übernahme, Weitersenden nur mit den Feldern der nächsten Person.

### Info „Ihr Drucker oder Scanner ist noch nicht dabei?“
- Neuer Abschnitt in der Scanner-Anleitung (`scanner.html#geraet-fehlt`): kurz melden, wir machen den Rest – mit Liste der benötigten Angaben (Modell, System, pdfmy-Scan-Version, Verbindung, IP-Adresse, Protokoll, Meldung, was schon geht, Glas/Einzug, Erreichbarkeit) und vorbefüllter E-Mail an den Support. Hinweis „keine Kennwörter, keine Dokumente“.
- Verweise darauf oben in der Scanner-Anleitung, in der Hilfe („Mein Scanner wird nicht gefunden“) und im Scan-Fenster, wenn kein Scanner gefunden wurde.

### pdfmy Scan 1.8.6 (Windows) und 1.1.6 (Mac/Linux): Scanner aufwecken, erweiterte Netzsuche
- Rückmeldung vom Mac (Dell Color MFP E525w „inaktiv“): Drucker/Multifunktionsgeräte im Energiesparmodus antworten oft nicht auf den WSD-Rundruf und werden deshalb nicht gefunden.
- **Automatisch wecken:** Vor jeder Suche spricht pdfmy Scan die zuletzt gefundenen und die von Hand hinzugefügten Geräte direkt an (kurze Verbindungen auf Web, IPP, RAW-Druck und WSD) und sendet – wenn die Hardware-Adresse bekannt ist – ein Wake-on-LAN-Paket. Die zuletzt gefundenen Adressen merkt sich pdfmy Scan auch über einen Neustart hinaus.
- **Schaltfläche „Scanner aufwecken“** im Scan-Fenster neben „Neu suchen“: weckt, wartet kurz und sucht neu (Endpunkt `POST /wake`).
- **Mac: „Drucken“ im Finder** (Rechtsklick bzw. Ablage → Drucken) öffnete PDFMy kurz und schloss es wieder – die App „PDFMy“ kannte nur „Öffnen“. Jetzt sendet sie die PDF direkt an den Standarddrucker (macOS-Druckdienst) und meldet das als Mitteilung. Gilt nach erneutem Ausführen der Einrichtung (pdfmy-Scan-Mac.command).
- **Erweiterte Netzsuche:** Die Suche fragt jede Adresse im eigenen Netz jetzt zusätzlich auf den Druckerports IPP (631), WSD (5357) und RAW (9100) – Geräte, die nur per WSD scannen und keine Weboberfläche anbieten, werden so direkt per WSD gefragt, auch wenn Multicast im Netz gesperrt ist.
- Getestet: Build und Signatur (Windows), Perl-Syntaxprüfung, `/wake` lokal unter Windows und Perl (Geräte angesprochen, Protokolleintrag „Wecken: …“), Unit-Tests.

### pdfmy Scan für Mac und Linux 1.1.5: Scannersuche bricht nicht mehr mit „Failed to fetch“ ab
- Rückmeldung vom Mac (Dell Color MFP E525w, WSD): Die Scannersuche endete mit „pdfmy Scan antwortet nicht: Failed to fetch“. Ein Fehler bei der Abfrage eines Geräts beendete den Bearbeitungsprozess, die Verbindung brach ohne Antwort ab.
- Jetzt: Jede Geräteabfrage (Bonjour, avahi, WSD-Rundruf, Netzsuche, von Hand hinzugefügte Geräte, SANE) ist einzeln abgesichert und wird protokolliert; die Suche läuft weiter. Unerwartete Fehler beantwortet der Dienst mit einer verständlichen Meldung (HTTP 500 mit Freigabe für den Browser). PDFMy zeigt diese Meldung im Scan-Fenster statt „Failed to fetch“.
- Getestet: Perl-Syntaxprüfung, Dienst lokal gestartet, Scannersuche liefert Antwort und Protokoll.
- **Outlook-Anhänge am Mac öffnen sich wieder in PDFMy:** Seit 1.1.4 übergibt pdfmy Scan PDFs direkt an die installierte PDFMy-App (Chrome). Outlook legt Anhänge aber im geschützten Ordner der App ab (`~/Library/Containers/…`), den Chrome unter macOS nicht lesen darf – PDFMy meldete „The requested file could not be read“ und zeigte die Datei nur unter „Zuletzt geöffnet“. Jetzt übergibt pdfmy Scan in diesem Fall eine Kopie aus dem eigenen Ordner (alte Kopien nach einem Tag entfernt).
- PDFMy liest übergebene Dateien sofort vollständig ein (mit kurzen Wiederholungen, falls die Datei noch geschrieben wird) statt erst nach der Auswahl „Wie öffnen?“; ist eine Datei dennoch nicht lesbar, erklärt die Meldung den Grund und den Ausweg (Anhang erneut öffnen bzw. sichern).

### Zur Unterschrift senden: Prüfprotokoll, Feldarten, Vorschläge, Ablehnen
- **Prüfprotokoll-Seite:** Nach der letzten Unterschrift hängt PDFMy eine Seite an – Dokument, Anfrage-ID, Personen mit Zeitpunkt und SHA-256 der erhaltenen Fassung, Angaben aus Text-/Ankreuzfeldern, Ablauf, Hinweis zur Rechtsnatur.
- **Feldarten:** Unterschrift, Kürzel, Datum und Name (setzt PDFMy beim Unterschreiben ein), Text (Person füllt vor dem Unterschreiben aus, Pflicht), Ankreuzfeld. Werte stehen in der Anfrage und im Protokoll.
- **Vorschläge:** Erkannte Stellen „Unterschrift …“ und „Ort, Datum“ werden als Felder vorgeschlagen (Unterschriften der Reihe nach den Personen, Datum zur Unterschrift in derselben Zeile); Klick auf den Namen im Feld ordnet es um.
- **Ablehnen …:** mit Begründung; die Anfrage endet, der Absender bekommt eine vorbereitete E-Mail (Kopie an bisherige Unterzeichner), Posteingangsbuch „offen“ mit „abgelehnt (Begründung)“.
- Getestet: Unit-Tests (Feldarten, Pflichtfelder, Ablehnen, Protokollzeilen, Vorschläge); Ende-zu-Ende: Vorschläge an Unterschriftszeilen, Text- und Ankreuzfeld, Pflichtfeld verhindert Unterschrift, Protokollseite in der fertigen PDF, Ablehnen mit Begründung bis ins Posteingangsbuch; axe ohne Befund (hell, dunkel, mobil).

### Zur Unterschrift senden – Unterschriftsablauf per E-Mail, ohne Server
- Neu unter „… Mehr → Büro“: **„Zur Unterschrift senden …“**. Unterzeichner in Reihenfolge eintragen, je Person Unterschriftsfelder auf die Seite klicken, „Senden …“ bereitet die E-Mail (.eml mit PDF) an die erste Person vor. Jede Person öffnet die PDF in PDFMy, sieht ihr markiertes Feld („Hier unterschreiben“), unterschreibt und sendet weiter – an die nächste Person mit dem Absender in Kopie, am Ende zurück an den Absender.
- Die Anfrage reist in der PDF als Anlage `pdfmy-unterschriften.json` mit (Unterzeichner, Felder, Status, Protokoll); je Unterschrift die SHA-256-Prüfsumme der empfangenen Fassung. Nicht bei PDF/A (dort ist die Anlage nicht erlaubt). Neues Modul `js/sigreq.js`.
- Übersicht: Posteingangsbuch-Eintrag „Unterschriftsanfrage“ mit neuer Spalte „Unterschriften“ („2/3: … ✓ Zeitpunkt; … offen“), Status „in Arbeit“ → „erledigt“, sobald die fertige PDF geöffnet wird; in der PDF „Übersicht“ mit Personen, Zeitpunkten und Prüfsummen. Abschluss optional mit digitaler Signatur.
- Idee nach DocuSeal (Open Source, AGPL-3.0) – eigene Umsetzung, kein fremder Code, kein Server.
- Getestet: Unit-Tests (Anlegen, Prüfung, Reihenfolge, JSON, Übersicht, E-Mails); Ende-zu-Ende mit drei Personen (Anfrage, zwei Unterschriften, Rücklauf, Posteingangsbuch „erledigt“, Prüfsummen stimmen mit den empfangenen Fassungen überein); axe ohne Befund (hell, dunkel, mobil).

### Website: alle Seiten in 40 Sprachen
- Rückmeldung aus der Türkei: Nur Hilfe und Scanner-Anleitung waren übersetzt. Jetzt haben **alle Seiten** von pdfmy.de Sprachauswahl und Übersetzung – Werkzeug-Seiten (z. B. PDF zusammenfügen, PDF verkleinern), Werkzeug-Übersicht, Browser-Erweiterung, Geräteliste, Presse, Barrierefreiheit, Impressum und Datenschutzerklärung (416 neue Textbausteine je Sprache).
- Rechtstexte: in anderen Sprachen mit Hinweis „Übersetzung zur Information – rechtlich maßgeblich ist die deutsche Fassung“. Geräteliste: Modellnamen bleiben unübersetzt.
- Geprüft: App-Menüs auf Türkisch vollständig übersetzt (Vergleich Deutsch/Türkisch: Kopfzeile, „… Mehr“ mit allen Gruppen, Einrichten, Hilfe).
- Gegenprobe Türkisch je Seite (Vergleich mit Deutsch): übrig nur Adressen, E-Mail, Modellnamen und gleichlautende Wörter. axe ohne Befund (hell/dunkel).
- Behoben nebenbei: Werkzeug-Übersicht schnitt Beschreibungen an „bzw.“ ab; Knopf „PDFMy öffnen →“ auf den Werkzeug-Seiten hatte im dunklen Modus zu wenig Kontrast.

### Dokumentenmanagement: eigene Felder (Mandant, Projekt …)
- Bis zu **fünf eigene Felder** (Dialog „Eigene Felder festlegen …“ unter den Schlagwörtern), z. B. Mandant, Projekt, Kostenstelle. Mit Ablageordner für das ganze Team in `pdfmy-Felder.json`, sonst im Browser.
- Werte je Brief in den Briefdaten; Vorschlag aus dem letzten Brief mit gleichem Aktenzeichen bzw. Absender, Auswahlliste der bisherigen Werte (häufigste zuerst). Gespeichert im Posteingangsbuch (neue Excel-Spalte „Eigene Felder“ als „Name: Wert; …“, Anzeige unter dem Betreff, durchsuchbar) und in den PDF-Stichwörtern (Info und XMP). Beim Öffnen aus der Ablage und bei neuen Versionen bleiben die Werte erhalten.
- Getestet: Unit-Tests (Namen säubern/begrenzen, Text hin und zurück, CSV, Vorschlag, Werteliste); Ende-zu-Ende mit Ablageordner (Dialog, Teamdatei, Vorschlag beim zweiten Brief, Buch, Stichwörter, Liste, Suche, Wiederöffnen); axe ohne Befund (hell, dunkel, mobil, auch Dialog); veraPDF PDF/A-2b und PDF/UA-1 bestanden.

### pdfmy Scan 1.8.5: Browser-App nicht mehr als PDF-Standard verwechselbar
- pdfmy Scan entfernt die Browser-App (Chrome/Edge-Zuordnung „PDFMy“) aus „Öffnen mit“ für PDF – zur Auswahl steht nur noch „PDFMy (pdfmy Scan)“. Die Zuordnung selbst bleibt, pdfmy Scan startet darüber weiter das App-Fenster (jetzt direkt über die Kennung gefunden). Wiederholt beim Start und alle 30 Minuten, falls der Browser den Eintrag bei Updates neu anlegt.
- Ist die Browser-App trotzdem als Standard eingestellt (Windows erlaubt Programmen nicht, das selbst zu ändern), meldet sich pdfmy Scan höchstens einmal am Tag; Klick öffnet die Standard-Apps-Einstellung. `/status` meldet `pdfBrowserApp`, PDFMy zeigt im Einrichten-Dialog einen Hinweis.
- Getestet auf dem Entwicklungs-PC: Chrome-Einträge aus `.pdf\OpenWithProgids` entfernt, Hinweis ausgelöst, Doppelklick öffnet weiter im App-Fenster.

### pdfmy Scan für Mac und Linux 1.1.4: PDFs im PDFMy-App-Fenster öffnen
- Gleichstand mit Windows 1.8.4: Ist PDFMy in Chrome oder Edge als App installiert, öffnet ein Doppelklick auf eine PDF sie direkt im App-Fenster. **Mac:** `open -a ~/Applications/<Browser> Apps.localized/PDFMy.app <Datei>`. **Linux:** das Öffnen-Skript nutzt die vom Browser angelegte `.desktop`-Datei (Name PDFMy, `--app-id`, `application/pdf`) und übergibt die Datei. Ohne App wie bisher über den Browser.
- Getestet: Linux-Skript in einer Testumgebung (nachgebaute Chrome-Startdatei; Pfad mit Leerzeichen kommt als ein Argument an, eigener PDFMy-Eintrag wird übersprungen); Mac: Perl-Syntaxprüfung, App-Erkennung mit und ohne installierte App. Auf echten Mac-/Linux-Geräten noch nicht geprüft.

### pdfmy Scan 1.8.4: PDFs im PDFMy-App-Fenster öffnen
- Ist PDFMy in Chrome oder Edge als App installiert, öffnet pdfmy Scan PDFs per Doppelklick jetzt direkt im **App-Fenster** statt in einem Browser-Tab. pdfmy Scan nutzt dafür den Befehl, den der Browser selbst für die App-Dateizuordnung einträgt (`--app-id`, Datei per `launchQueue`). Ohne installierte App wie bisher über pdfmy.de im Browser. Damit gibt es beides zugleich: PDFMy-Logo im Explorer (Eintrag „PDFMy (pdfmy Scan)“) und App-Fenster.
- Beim ersten Mal fragt Chrome einmalig „… in dieser Web-App öffnen und bearbeiten?“ – mit „Meine Auswahl merken“ danach ohne Rückfrage. Hilfe: neue Frage „Eine PDF öffnet sich im Browser-Tab statt im PDFMy-App-Fenster“.
- Getestet: Installation auf dem Entwicklungs-PC, `--open` startet die App (`chrome.exe --app-id=… <Datei>`), nach Bestätigung erscheint die PDF im App-Fenster.

### pdfmy Scan 1.8.3: eindeutiger Name in den Standard-Apps
- In „Öffnen mit“ und Einstellungen → Standard-Apps heißt der Eintrag jetzt **„PDFMy (pdfmy Scan)“**. Vorher hießen er und die installierte Browser-App beide „PDFMy“ mit gleichem Logo und waren nicht zu unterscheiden. Hinweis in PDFMy („Als Standard für PDF“) und Hilfe angepasst.
- Hintergrund: Mit der Browser-App als Standard zeigt der Explorer PDFs mit Chrome-Merkmalen (Chrome-Abzeichen, weißes Blatt) – das steuert Chrome; mit dem Eintrag von pdfmy Scan erscheint das PDFMy-Logo zuverlässig.

### Browser-App: PDFMy-Logo für PDF-Dateien
- Behoben: War die installierte Browser-App (Chrome/Edge) Standard-App für PDF, zeigten PDF-Dateien im Explorer ein weißes Blatt. Ursache: Das Manifest gab eigene Dateisymbole (`file_handlers[].icons`) an; Chrome setzt diese unter Windows nicht um und trägt einen leeren Symbolpfad (`DefaultIcon = ",0"`) ein. Ohne diese Angabe verwendet der Browser das App-Logo – dasselbe PDFMy-Logo wie pdfmy Scan 1.8.2.
- Hilfe: Frage zum weißen Symbol um die Browser-App ergänzt (öffnen/schließen, sonst neu installieren).

## 2026-10-18

### Dokumentenmanagement: Vorschau im Posteingangsbuch
- Klick auf eine Zeile zeigt rechts die **erste Seite** des abgelegten Dokuments mit Dateiname und Seitenzahl – ohne es zu öffnen. Tastatur: Fokus auf „Öffnen“ einer Zeile. Klick auf Bild oder „Öffnen“ lädt das Dokument (als neue Version an derselben Stelle speicherbar). Markierung bleibt beim Neuzeichnen erhalten, verschwindet beim Filtern bzw. in der Akten-Ansicht. Ab ca. 900 px Fensterbreite; passwortgeschützte und fehlende Dateien werden benannt. Bis zu 30 Vorschaubilder im Speicher.
- Übersetzungs-Werkzeug: Argumente technischer Aufrufe (PDF-Namen, Medienabfragen, Selektoren) werden nicht mehr als Oberflächentexte gesammelt; 9 überflüssige Einträge je Sprache entfernt.
- Getestet: Ende-zu-Ende mit Ablageordner (Klick, Tastatur, Markierung, Filter, Akten-Ansicht, Öffnen → 2 Seiten aus der Ablage); axe ohne Befund (hell, dunkel).

### pdfmy Scan 1.8.2: PDFMy-Logo für PDF-Dateien
- PDF-Dateien zeigen im Explorer jetzt das PDFMy-Logo (wie bei der als App installierten Browser-Version) statt des weißen „PDF-Dokument“-Blatts, das in der kleinen Ansicht wie ein leeres Blatt wirkte. Die Datei `pdf-dokument*.ico` wird entfernt, das eingebettete Symbol entfällt (Programm kleiner).
- Getestet: Installation auf dem Entwicklungs-PC, Registry zeigt auf `pdfmy-app-2.ico`, alte Symboldatei entfernt.

### pdfmy Scan 1.8.1: PDF-Symbol im Explorer
- Behoben: Bei PDFMy als Standard-App zeigten PDF-Dateien im Windows-Explorer ein leeres weißes Blatt. Ursache: Die Symboldateien enthielten alle Größen als PNG; Windows zeigt PNG zuverlässig nur in der 256-px-Stufe. Jetzt 16–64 px als 32-Bit-BMP mit Maske, 256 px als PNG (gilt für PDF-Dokument-, App- und Programmsymbol).
- Neue Dateinamen der Symbole (`pdf-dokument-2.ico`, `pdfmy-app-2.ico`), damit der Symbol-Cache von Windows das neue Symbol übernimmt; die alten Dateien werden entfernt. Pfade in der Registry jetzt in Anführungszeichen.
- Scanner-Seite: Downloadgröße wird aus der Datei berechnet (stand fest auf „ca. 100 KB“).
- Getestet: Symbole in 16/32 px mit Windows (System.Drawing) gerendert; `--register` schreibt die neuen Symbole und entfernt die alten, `--unregister` räumt vollständig auf.

### Passwortschutz mit AES-256 (ISO 32000-2)
- „Mit Passwort schützen“ verschlüsselt jetzt mit **AES-256** (Standard-Sicherheitsverfahren Revision 6, AESV3) statt AES-128. Die Passwort-Einträge werden nach dem iterierten Hash-Verfahren 2.B der ISO 32000-2 berechnet (SHA-256/384/512, WebCrypto) – neues Modul `js/pdfcrypt.js`. Kennzeichnung PDF 1.7 mit Adobe-Erweiterungsstufe 8 wie bei Acrobat.
- Getestet: Unit-Tests (Hash 2.B, U/UE/O/OE, Rückgewinnung des Dateischlüssels mit Benutzer- und Eigentümerpasswort, Unicode-Schreibweisen, 127-Byte-Grenze); Ende-zu-Ende: pdf.js öffnet mit richtigem Passwort, lehnt falsches/fehlendes ab, kein Klartext in der Datei; PDFMy öffnet eigene geschützte Dateien wieder. ISO-Maßnahme M6 erledigt.
- Hilfe: neue Frage „Wie sicher ist der Passwortschutz?“.

### pdfmy Scan für Windows digital signiert
- `pdfmy-Scan.exe` trägt jetzt eine Authenticode-Signatur der **Mentor GmbH** (Microsoft Artifact Signing, öffentlich vertrauenswürdiges Zertifikat, SHA-256, Zeitstempel von Microsoft). Windows zeigt „Mentor GmbH“ als verifizierten Herausgeber; die SmartScreen-Warnung „unbekannter Herausgeber“ entfällt.
- Neues Skript `tools\sign.ps1` signiert die Release-Datei und prüft die Signatur; Signier-Client liegt in `tools\signing` (wird nicht veröffentlicht). Anmeldung über die Azure-CLI.
- Scanner-Seite und Hilfe angepasst (Signatur prüfen über Eigenschaften → Digitale Signaturen). ISO-Maßnahme M2 für Windows erledigt; Mac-Notarisierung bleibt offen.

### Dokumentenmanagement: Schlagwörter
- Feld **„Schlagwörter“** in den Briefdaten (kommagetrennt), Vorschläge aus bereits verwendeten Schlagwörtern auch für das zweite, dritte … Wort. Beim Ablegen im Posteingangsbuch (neue Excel-Spalte „Schlagwörter“) und in den PDF-Stichwörtern (Windows-Suche, andere Programme).
- Posteingangsbuch: Filter nach Schlagwort (mit Anzahl), Schlagwörter als Etiketten unter dem Betreff – Klick filtert, „×“ entfernt, „+ Schlagwort“ ergänzt. Bei neuer Version und beim Öffnen aus der Ablage bleiben die Schlagwörter erhalten.
- Getestet: Unit-Tests (Trennen/Doppelte, Häufigkeit, CSV); Ende-zu-Ende – Vorschläge, Eintrag im Buch, Stichwörter in der gespeicherten PDF, Filter, Etikett-Klick, Hinzufügen und Entfernen in der Liste; axe ohne Befund (hell, dunkel, mobil).

### Dokumentenmanagement: Versionen und GoBD-Prüfprotokoll
- **Versionen:** Ein aus dem Posteingangsbuch geöffnetes Dokument wird beim Speichern an derselben Stelle ersetzt; die bisherige Fassung bleibt unverändert in `_Versionen\<Pfad>\<Name>_<Datum_Uhrzeit>.pdf`. Der Eintrag wird fortgeschrieben (Version v2, v3 …, neue Prüfsumme, Siegel) statt dupliziert; Kennzeichen „v2“ in der Liste. Vorher entstand „Name (2).pdf“ mit zweitem Eintrag.
- **Siegel je Eintrag:** SHA-256 über die unveränderlichen Angaben (Eingang, Datei, Datei-Prüfsumme, Briefdatum, Absender, Typ, Eingangs-Nr.) – nachträgliche Änderungen am Buch werden erkennbar; Status, Akte, Zuständigkeit und Wiedervorlage bleiben änderbar. Neue Excel-Spalten „Version“ und „Siegel“.
- **GoBD-Prüfprotokoll** (Posteingangsbuch): prüft Dateien (Prüfsumme), Siegel und Lücken in den Eingangsnummern, speichert ein PDF in `_Protokolle` mit Zusammenfassung, Auffälligkeiten und Verfahrensbeschreibung (Eingang, Erfassung, Ablage, Änderungen, Aufbewahrung, Grenzen). Hinweis im Protokoll: Unveränderbarkeit muss der Speicherort sicherstellen.
- Getestet: Unit-Tests (Siegel, Nummernlücken, CSV); Ende-zu-Ende mit Ablageordner – Ablage, Öffnen, Ändern, Speichern → eine Datei ersetzt, alte Fassung in `_Versionen`, ein Eintrag „v2“; Protokoll sauber; nach Manipulation von Datei und Eintrag beide erkannt.

### Dokumentenmanagement: Akten
- **Feld „Akte“** in den Briefdaten (Mandanten-/Vorgangsakte). Vorschlag beim Öffnen: gleiches Aktenzeichen wie ein abgelegter Brief → dieselbe Akte, sonst letzte Akte des Absenders; Auswahlliste aller Akten.
- **Posteingangsbuch & Akten:** Spalte „Akte“ (auch nachträglich änderbar), Filter nach Akte und Jahr, neue Ansicht **„Akten“** – je Akte Anzahl der Dokumente, offene Vorgänge, letzter Eingang, nächste Frist, Zuständige; sortiert nach naher Frist. „Dokumente anzeigen“ filtert die Liste, **„Akte öffnen“** öffnet alle Dokumente der Akte nach Datum als ein Dokument.
- Excel-Datei des Posteingangsbuchs mit neuer Spalte „Akte“ (ältere Dateien bleiben lesbar).
- Barrierefreiheit: Status „bezahlt/erledigt“ im Dunkelmodus mit ausreichendem Kontrast (feste Farbe durch Themenfarbe ersetzt).
- Getestet: Unit-Tests (Akten-Übersicht, Vorschlag, CSV); Ende-zu-Ende mit Ablageordner – Ladung mit Akte abgelegt, zweiter Brief mit gleichem Aktenzeichen bekommt die Akte vorgeschlagen, Akten-Ansicht „2 Dokumente · Frist 05.11.2026“, „Akte öffnen“ öffnet beide; axe ohne Befund (hell, dunkel, mobil).

### Für Steuerberater: E-Rechnung prüfen und Einspruchsfrist
- **E-Rechnung prüfen:** Beim Öffnen einer XRechnung oder ZUGFeRD-Rechnung Schnellprüfung nach EN 16931 – Pflichtangaben (BR-01 … BR-25, BR-CO-26) und Rechenregeln (BR-CO-10/13/15/16: Positionssumme, Netto, Brutto, Zahlbetrag), bei XRechnung zusätzlich BR-DE-1/3/4/5/6/7/15 (Zahlungsart, Anschrift, Ansprechpartner, Leitweg-ID). Ergebnis in den Briefdaten („✓ geprüft“ bzw. „n Fehler“), Einzelheiten im Dialog; über *Mehr → E-Rechnung prüfen …* auch andere Dateien (XML oder ZUGFeRD-PDF), ohne sie zu öffnen. Ausdrücklich als Schnellprüfung bezeichnet – die vollständige Prüfung bleibt beim KoSIT-Prüfwerkzeug.
- **Einspruchsfrist:** Erkennt PDFMy eine Rechtsbehelfsbelehrung („Die Frist für die Einlegung des Einspruchs beträgt einen Monat“, „innerhalb eines Monats nach Bekanntgabe … Widerspruch“), berechnet es die Frist: Bescheiddatum + 4 Tage (§ 122 Abs. 2 AO seit 1.1.2025), dann 1 Monat (§ 355 AO, § 188 BGB), Wochenende/bundesweiter Feiertag → nächster Werktag (§ 108 Abs. 3 AO). Hinweiszeile „Einspruch bis …“, Frist im Posteingangsbuch und als Kalendereintrag.
- Unit-Tests: E-Rechnung (gültige XRechnung aus dem eigenen Ersteller, falsche Summe, fehlende Leitweg-ID, fehlende Steuernummer, UBL-Positionssumme) und Frist (Wochenende, Ostern 2026, Monatsende, Schaltjahr 2028, Wortlaute). Ende-zu-Ende: fehlerhafte XRechnung → „2 Fehler“, Steuerbescheid vom 16.10.2026 → „Einspruch bis 20.11.2026“.

### Startseite: „Kein Abo, kein Tracking, keine versteckten Kosten“
- Ersetzt „Keine Limits, keine Werbung“ – die Aussage „keine Werbung“ war wegen des als Anzeige gekennzeichneten Haus-iT-Hinweises unzutreffend (irreführende Werbung vermeiden). „Kein Tracking“ trifft zu: auch der Haus-iT-Hinweis ist ein einfacher Link ohne Zählpixel oder Cookies (siehe Datenschutzerklärung).
- Ebenso angepasst: Presseseite („ohne Tracking“), Pressetext PM4 und drei E-Mail-Entwürfe für die Presse. Übersetzt in alle 39 Sprachen.

### Menü „Mehr“ übersichtlich in Gruppen
- Vier Gruppen mit Überschrift: **Dokument** (Kamera, Texterkennung, Drucken, Teilen, Trennen, Kommentare, Eigenschaften, Bilder, Vergleichen), **Prüfen & Formulare** (beA, Anlagen, Barrierefreiheit, Formularfelder), **Büro** (Posteingangsbuch, Steuerberater, Antwortbrief, E-Rechnung, Trennblatt, Ablageordner), **PDFMy** (Einrichtung, Standard-PDF-Programm, Sprache, Einstellungen, Problem melden, Updates, Hilfe).
- Auf dem Computer (ab 900 px Breite) zweispaltig: alle Einträge auf einen Blick, ohne Scrollen – auch auf 1280×720. Ohne geöffnetes Dokument erscheint „Prüfen & Formulare“ nicht. Auf dem Handy eine Liste mit denselben Überschriften.
- Gruppen sind für Screenreader als benannte Gruppen ausgezeichnet; axe ohne Befund (hell, mobil).

### Menü „Mehr“: alle Einträge erreichbar
- Mit geöffnetem Dokument war das Menü über 1 000 Pixel hoch – auf Laptops (z. B. 1366×768) und selbst bei Full HD fehlten die Einträge unter „Einstellungen“ (Problem melden, Updates suchen, Hilfe). Das Menü ist jetzt höchstens fensterhoch und scrollt (Mausrad, Touch, Tastatur); die Einträge behalten ihre Höhe.
- Getestet: 1280×720, 1366×768, 1920×1080 und Handy – letzter Eintrag „Hilfe & Tastenkürzel“ per Mausrad erreichbar und anklickbar.

### Für Kanzleien: beA-Prüfung und Anlagen
- **Für beA prüfen** (Mehr-Menü): Prüfung nach der Elektronischer-Rechtsverkehr-Bekanntmachung 2025 (ERVB 2025, BAnz AT 29.07.2025 B2) zu § 5 ERVV – PDF bis 2.0/PDF/A/PDF/UA, kein JavaScript (auch verschachtelt, z. B. Startaktion), keine Start-/Importbefehle, keine eingebetteten Dateien oder Medien, druckbar/unverschlüsselt, höchstens 200 MB, Dateiname (90 Zeichen, nur Buchstaben inkl. äöüß, Ziffern, _ und -, Punkt nur vor der Endung) mit Vorschlag. Hinweise: nicht eingebettete Schriften, Seiten ohne Text (Texterkennung empfohlen, seit 2022 keine Pflicht), digitale Signatur.
- **beA-tauglich speichern:** PDF/A, aus übernommenen Seiten werden Dateianhänge, Medien, JavaScript- und Startbefehle entfernt (Links und Formularfelder bleiben); die gespeicherte Datei wird erneut geprüft.
- **Anlagen nummerieren:** Jede geöffnete Datei wird eine Anlage (Kennbuchstabe K/B/AS/AG/BK/BB oder frei, Startnummer, Bezeichnung änderbar). Stempel „Anlage K 1“ oben rechts auf der ersten Seite, Anlagenverzeichnis (mit Aktenzeichen, falls erkannt), auf Wunsch jede Anlage als eigene beA-taugliche Datei mit logischer Nummerierung (`Anlage_K1_…`, Verzeichnis `Anlage_K0_Anlagenverzeichnis.pdf`) als ZIP oder in den Ablageordner; Sendung wird auf Anzahl (1 000), Größe (200 MB) und doppelte Namen geprüft.
- Neues Modul `js/bea.js` mit Unit-Tests (Dateinamen, JavaScript/Anhang/Startbefehl auch in Objekt-Streams, Sendung).
- Getestet: präparierte PDF mit JavaScript, Startbefehl, Anhängen und unzulässigem Namen → alle Fehler erkannt, nach „beA-tauglich speichern“ fehlerfrei; drei Dateien als Anlagen K 1–K 3 mit Stempel und Verzeichnis, einzeln gespeichert; veraPDF PDF/UA-1 und PDF/A-2b PASS; axe (WCAG) ohne Befund hell/dunkel/mobil; Unit-Tests 107/107.

### Markierungen aus anderen PDF-Programmen bearbeitbar
- Beim Öffnen übernimmt PDFMy Highlight-, Underline-, StrikeOut- und Squiggly-Anmerkungen anderer Programme als eigene Markierungen – mit Farbe, Art, Kommentar und Autor (Kommentar im Tooltip). Sie lassen sich umfärben und löschen; beim Speichern bleiben Kommentar und Autor erhalten.
- Die Originale werden dafür aus der Arbeitskopie entfernt (samt zugehörigem Kommentarfenster) – sonst stünden sie doppelt im Seitenbild und in der gespeicherten Datei. Formular-Ausfüllen setzt auf dieser Kopie auf.
- Nicht übernommen: digital signierte PDFs (Signatur bleibt gültig), ausgeblendete Markierungen.
- Getestet: Markierung über zwei Zeilen mit Kommentar „Bitte prüfen“ und Autor – übernommen, Seitenbild ohne doppelte Markierung, gespeichert genau eine Markierung mit Kommentar/Autor, nach dem Löschen keine Anmerkung mehr.

### „Alle markieren“ in der Suchleiste
- **Strg+F → Begriff → „Alle markieren“:** Jede Fundstelle im ganzen Dokument wird eine Markierung in Farbe und Art des Textmarkers (Gelb … Orange; Markieren/Unterstreichen/Durchstreichen) – auch Wortgruppen wie „15. November“ über mehrere Wörter. Bereits markierte oder abgedeckte Stellen werden übersprungen („Alle Treffer sind schon markiert.“), ein Strg+Z nimmt den ganzen Durchgang zurück. Bei digital signierten PDFs erscheint vorher der Signatur-Hinweis.
- Beim Speichern echte PDF-Markierungen (wie beim Textmarker).
- Hilfe ergänzt, Übersetzungen in alle 39 Sprachen (App und Hilfeseite).
- Getestet: 2 Seiten, Einzelwort (3 Treffer), Wortgruppe in anderer Farbe (2 Treffer), keine Doppelten beim zweiten Klick, Strg+Z, gespeicherte PDF mit 5 Markierungen; veraPDF PDF/UA-1 und PDF/A-2b PASS.

### Übersetzungen nachgezogen
- Hilfe-Abschnitt „Text markieren“ und die neuen Scanner-Hinweise (Netzsuche) in allen 39 Sprachen der Webseiten.
- Markenzeichen „PDFMy – powered by Mentor Group“ wird nicht mehr übersetzt (vorher z. B. Türkisch „destekleyen“) – in der App und auf den Webseiten.
- Isländisch: „Durchstreichen“ war wie „Markieren“ übersetzt („Yfirstrika“ = markieren) – jetzt „Strika yfir“. Prüfung aller Sprachen auf gleiche Übersetzung verschiedener Werkzeugbegriffe: keine weiteren Fälle.

### Text markieren wie in anderen PDF-Programmen
- **Wörter treffen:** Mit dem Werkzeug „Markieren“ über den Text ziehen – markiert werden genau die überfahrenen Wörter, Zeile für Zeile (bei Scans aus der Texterkennung, bei PDFs aus der Textebene; Wortbreiten werden mit der Schrift gemessen). Ein Klick markiert ein Wort; auf freier Fläche bleibt das Aufziehen eines Bereichs möglich.
- **Fünf Farben und drei Arten:** Gelb, Grün, Blau, Rosa, Orange; Markieren, Unterstreichen, Durchstreichen. Wahl wird gemerkt; eine gewählte Markierung lässt sich umfärben (Farbauswahl als Radiogruppe, mit Pfeiltasten bedienbar).
- **Echte PDF-Markierungen:** Gespeichert als Highlight/Underline/StrikeOut-Anmerkung mit QuadPoints, Erscheinungsbild und dem markierten Text als Kommentar – andere PDF-Programme zeigen und entfernen sie. Vorher wurde ein gelbes Rechteck fest in die Seite eingebrannt. PDF/UA: Annot-Struktur mit Beschreibung. Auch Bildausgabe (JPG/PNG) und Seitendrehung berücksichtigen Zeilen, Farbe und Art.
- Übersetzungen der neuen Texte in alle 39 Sprachen; Sammelwerkzeug filtert technische Werte (Schriftlisten, CSS, Versionsangaben).
- Getestet: echte Mausbewegungen über zwei Zeilen und Klick auf ein Wort, Farbwechsel, Unterstreichen; gespeicherte PDF enthält Highlight und Underline mit Erscheinungsbild; veraPDF PDF/UA-1 und PDF/A-2b PASS; axe (WCAG) ohne Befund hell/dunkel/mobil.

### pdfmy Scan für Linux/Mac 1.1.3 – Scanner auch ohne avahi und hinter der Firewall finden
- **Netzsuche wie unter Windows:** pdfmy Scan fragt jede Adresse der eigenen privaten Netze (je /24, über alle Netzwerkkarten) auf Port 80/443 direkt an – eSCL, sonst WSD per Unicast. Findet Geräte auch, wenn die Firewall die Antworten auf den WSD-Rundruf verwirft (firewalld/ufw) oder `avahi-utils` nicht installiert ist. Anlass: Linux-Protokoll mit „Suche: 0 Scanner“ trotz Epson L5290 im Netz.
- **Protokoll mit Diagnose:** Jede Suche nennt Netzwerkadressen, Ergebnis von Bonjour/avahi (bzw. „avahi-browse fehlt“), WSD-Rundruf und Netzsuche.
- **Umlaute im Protokoll** („fÃ¼r“ statt „für“): Das Protokoll wurde beim Ausliefern an PDFMy ein zweites Mal als UTF-8 kodiert – behoben.
- Getestet: nachgebildeter Epson L5290 auf Port 80, ohne avahi und ohne Rundruf-Antwort – von der Netzsuche gefunden (Test nur über Loopback-Adressen).

### Hilfe, Scanner-Anleitung und Tab-Titel mehrsprachig – Datum und Zahlen im Format der Sprache
- **Hilfe und „Scanner einrichten“ in 40 Sprachen:** Sprachwahl oben rechts mit derselben Liste wie in der App; die Wahl gilt seitenübergreifend (gleicher gemerkter Wert wie *Mehr → Sprache*). Hilfesuche, Trefferzahl und „Oft gesucht“ arbeiten in der gewählten Sprache. Eigene Wörterbücher `i18n/site/<code>.json` (346 Texte), Versionsnummern, Prüfsummen und Dateigrößen als Platzhalter – ein neuer Build entwertet die Übersetzung nicht.
- **Rechtstexte bleiben deutsch:** Impressum, Datenschutzerklärung und Erklärung zur Barrierefreiheit haben keine Sprachwahl (im Test-Gate geprüft); keine Seite erwähnt /mentor.
- **Tab-Titel, Meta-Beschreibung und Fußzeile der Web-Version übersetzbar:** Texte stehen jetzt in `i18n/_web.json` (eine Quelle für `tools/build-web.js` und das Wörterbuch); `js/i18n.js` übersetzt zusätzlich `meta description` und Open-Graph-Titel/-Beschreibung.
- **Datum, Uhrzeit, Beträge und Dateigrößen** in der Oberfläche nach `I18N.info.bcp` (neu: `I18N.fmtDate/fmtTime/fmtDateTime/fmtNum/fmtMoney`): Posteingangsbuch, Zuletzt geöffnet, Signaturprüfung, Zertifikate, Bankabgleich, Steuerberater-Export, E-Rechnungs-Formular, Versionsanzeige, Speichermeldung. **Unverändert deutsch** bleiben Datumswerte in Dokumenten (Stempel, Notizen, Unterschriftsdatum, Kopf-/Fußzeilen, Briefe, E-Rechnungen), Dateinamen, CSV/DATEV-Export, E-Mails an den Steuerberater und Fehlerberichte an den Support.
- **Werkzeuge:** `node tools/i18n-extract.js --site` und `node tools/i18n-check.js --site split|merge|<code>`; Anleitung `i18n/site/parts/ANLEITUNG.md`. `js/i18n.js`: `data-dict="site"` wählt das Wörterbuch, `I18N.ready()` ist erst nach dem Übersetzen erfüllt, `I18N.picker()` für die Sprachwahl.
- **Versionsanzeige** „Stand … Uhr“ wird jetzt übersetzt (wurde vor dem Laden des Wörterbuchs gesetzt).
- Getestet: alle 39 Wörterbücher vollständig und fehlerfrei; Browserprüfung aller Sprachen ohne deutsche Reste; axe-core 0 Verstöße in 72 Ansichten (6 Sprachen × Hilfe, Suche, Scanner, Startseite × hell/dunkel/Handy); Unit-Tests 103/103.

### PDFMy in allen europäischen Sprachen
- **40 Oberflächensprachen:** Deutsch, Englisch (britisch und amerikanisch getrennt), Französisch, Italienisch, Spanisch, Portugiesisch, Niederländisch, Polnisch, Tschechisch, Slowakisch, Ungarisch, Rumänisch, Bulgarisch, Griechisch, Kroatisch, Slowenisch, Serbisch, Bosnisch, Mazedonisch, Albanisch, Dänisch, Schwedisch, Norwegisch, Finnisch, Estnisch, Lettisch, Litauisch, Irisch, Maltesisch, Isländisch, Katalanisch, Baskisch, Galicisch, Luxemburgisch, Walisisch, Türkisch, Russisch, Ukrainisch, Belarussisch. PDFMy startet in der Browsersprache; Wahl unter *Mehr → Sprache* (Link mit `?lang=xx` möglich). Übersetzungen maschinell erstellt, maßgeblich ist die deutsche Fassung.
- **Technik:** `js/i18n.js` übersetzt die angezeigten Texte im DOM (Schlüssel = deutscher Originaltext, Platzhalter für Zahlen/Namen, auch Meldungen, Tooltips, Bestätigungsfenster). Dokumentinhalte und Eingaben bleiben unangetastet. Wörterbücher `i18n/*.json` (39 Sprachen × 1.839 Texte), Sammeln mit `tools/i18n-extract.js`, Prüfen/Zusammenführen mit `tools/i18n-check.js` (Platzhalter, HTML-Struktur, Vollständigkeit).
- **Texterkennung in 40 Sprachen** (alle obigen, Serbisch kyrillisch und lateinisch): automatische Erkennung der Dokumentsprache, auch **Kyrillisch** (Russisch, Ukrainisch, Bulgarisch, Serbisch, Mazedonisch, Belarussisch – Unterscheidung an typischen Buchstaben und Wörtern) und **Griechisch**. Feste Dokumentsprache unter *Einstellungen → Scannen*. Sprachdateien laden bei Bedarf (1–4 MB) und sind danach offline verfügbar.
- **PDF-Sprache und Vorlesen:** Gespeicherte PDFs tragen die erkannte Dokumentsprache (Katalog und XMP, wichtig für PDF/UA); *Vorlesen* wählt eine Offline-Stimme dieser Sprache.
- **Mehrzahl** wird nicht mehr aus deutschen Endungen zusammengesetzt („Seite“ + „n“), sondern als ganzes Wort – übersetzbar in jede Sprache.
- **Startseite:** PDFMy-Name und Titel stehen direkt im HTML – vorher blitzte bei langsamem Laden oder App-Update kurz der alte Platzhalter „mentor PDF“ auf.
- **Barrierefreiheit:** Funktionssuche ohne Treffer meldet „Nichts gefunden“ jetzt als Listeneintrag (axe: aria-required-children).
- Getestet: Unit-Tests (Spracherkennung 8 Sprachen + 6 kyrillische, Sprachwahl, Übersetzung mit Platzhaltern, alle Wörterbücher); Texterkennung Ende-zu-Ende mit Briefbildern auf Russisch, Ukrainisch, Griechisch, Tschechisch – alle richtig erkannt (Sicherheit 87–95 %); Oberfläche auf Spanisch und Russisch mit axe-core 0 Verstöße.

### pdfmy Scan für Mac/Linux 1.1.2 – Epson L5290 wie unter Windows
- **Suche über jede Netzwerkverbindung:** Die WSD-Suche schickt die Anfrage jetzt über jede aktive Netzwerkkarte (WLAN, LAN, VPN), wie pdfmy Scan für Windows. Vorher nur über die Standardverbindung – ein Epson im WLAN blieb unsichtbar, wenn zusätzlich LAN oder VPN aktiv war.
- **Hinzufügen per Gerätename „EPSON2CBBCB“:** Windows löst den Namen selbst auf, Mac und Linux nur mit „.local“. pdfmy Scan ergänzt „.local“ jetzt automatisch (macOS: Bonjour-Cache, Linux: avahi-resolve).
- Abgleich mit Windows: Port im Host-Kopf (auch 80/443), 503 beim Aufwärmen, relative Auftragsadresse und IPv6 waren bereits enthalten.
- Getestet mit nachgebildetem Epson L5290 (lehnt Host ohne Port ab, 503 beim Aufwärmen, relative Location, nur IPv6): 2 Seiten über den Einzug; Adresserkennung mit Ausgaben von macOS-ifconfig, Linux-ip und hostname -I.

### Flache Formulare ausfüllbar machen – Beschriftung unter der Linie
- **Richtige Feldnamen bei Formularen mit Beschriftung unter der Linie** (z. B. Eigentümererklärung: Firma, Name, Vorname, Straße/Hausnummer, Postleitzahl, Ort, E-Mail, Telefon, Kunden-/Vertragsnummer): Die Erkennung nimmt die nähere Beschriftung – darunter oder darüber – statt immer die darüber (die zur Zeile davor gehört). Zusätze wie „(falls vorhanden)“, „– falls bekannt“, „, falls erforderlich“ entfallen im Feldnamen.
- **Hinweis beim Öffnen:** Hat ein PDF keine ausfüllbaren Felder, aber mehrere typische Beschriftungen, erscheint die Leiste „Dieses Formular ist nicht ausfüllbar …“ mit **„Felder erkennen“** – ein Klick erstellt das ausfüllbare Formular (rechts ausfüllen, speichern).
- **„Ort einsetzen“** nur noch, wenn in derselben Zeile ein Datum verlangt wird – „Ort“ in einer Anschrift bleibt ein normales Feld.
- Getestet: Nachbau beider Formulare – 10 bzw. 17 Felder, alle richtig benannt und ausfüllbar; älteres Formular mit Beschriftung links unverändert; axe-core (Leiste hell/dunkel/mobil, App) 0 Verstöße; Unit-Tests 94/94.

### pdfmy Scan 1.8.0 – PAdES auch mit Windows-Zertifikat und Signaturkarte
- **Signatur über Windows-Zertifikat/Signaturkarte jetzt nach PAdES-Baseline B-B** (ETSI EN 319 142-1), wie der Weg mit eigener .p12-Datei: pdfmy Scan setzt im CMS das signierte Attribut *signing-certificate-v2* (RFC 5035, ESSCertIDv2: SHA-256 des Zertifikats, Aussteller und Seriennummer byte-genau aus dem Zertifikat; DER selbst erzeugt, da .NET Framework 4.8 keine ESS-Klassen hat) und kein *signing-time* mehr (Zeitpunkt in /M). `/status` meldet `pades: true`; PDFMy schreibt dann SubFilter `ETSI.CAdES.detached`, bei älteren Versionen von pdfmy Scan weiter `adbe.pkcs7.detached`.
- Getestet: CMS mit Windows-Testzertifikat (Zertifikatsspeicher, RSA 2048) erzeugt – OpenSSL `cms -verify` gültig, Attribut vorhanden, Hash = SHA-256 des Zertifikats, keine signing-time; Unit-Test für den SubFilter je nach Helfer-Version; `node --test` grün.

### Mehrere digitale Signaturen von mehreren Personen
- **Mitunterzeichnen:** Ist ein digital signiertes PDF unverändert geöffnet, zeigt die Signaturleiste „Weitere Personen können mitunterzeichnen“ und den Knopf **„Mitunterzeichnen“** (öffnet Speichern mit „Digital signieren“). Beliebig viele Personen können nacheinander signieren; alle Signaturen bleiben gültig.
- **Technik (eigene Umsetzung nach ISO 32000, 7.5.6):** Hat das PDF schon eine Signatur, hängt PDFMy die neue Signatur samt Signaturfeld als **inkrementelles Update** an (neue/geänderte Objekte, eigener Querverweis, /Prev) – die bisherigen Bytes bleiben unverändert. Beim Speichern eines unveränderten signierten Dokuments übernimmt PDFMy das Original statt es neu aufzubauen. Bei Änderungen (Anmerkungen, gedrehte/umsortierte Seiten, Stempel, Formulareingaben) bleibt der Hinweis, dass Speichern die Signatur entfernt.
- Getestet: Unit-Test mit 3 Personen nacheinander (alle gültig, Original-Bytes unverändert, pdf-lib liest die Datei); 2 Personen auf PDF/A: eigene Prüfung und OpenSSL je Signatur gültig (Signatur 1 deckt genau die erste Fassung), pdf.js zeigt beide Signaturfelder, veraPDF PDF/A-2b und PDF/UA-1 PASS; Ende-zu-Ende im Browser (Person B öffnet, „Mitunterzeichnen“, speichert): beide gültig; nach einer Anmerkung verschwindet der Knopf. Unit-Tests 93/93, axe-core 0 Verstöße.

## 2026-10-17

### Unterschriftsstellen: Ort, Datum, Unterschrift unter gezeichneten Linien
- Formulare mit gezeichneter Linie und Beschriftung **darunter** („Ort“, „Datum“, „Unterschrift des Grundstückseigentümers/der …“) werden vollständig erkannt: neues Schild **„📍 Ort einsetzen“** (setzt den gespeicherten Ort; fragt einmal und merkt ihn sich), „📅 Datum einsetzen“ (bei eigenem Ort-Feld nur das Datum), „✍ Hier unterschreiben“ – auch bei langen Beschriftungen, die mit „Unterschrift …“ beginnen. Jedes Feld reicht bis zur nächsten Beschriftung derselben Zeile (so lang wie die Linie); Ort und Datum sitzen direkt auf der Linie; die Unterschrift wird nur so hoch, wie über der Linie Platz bis zur nächsten Textzeile ist.
- Briefdaten: Sätze aus dem Fließtext werden nicht mehr als Absender übernommen.

### Digitale Signaturen
- **Signieren nach PAdES** (ETSI EN 319 142, europäischer Standard, eIDAS): SubFilter `ETSI.CAdES.detached`, eigene CMS-Erzeugung nach RFC 5652 mit signiertem Attribut *signing-certificate-v2* (SHA-256 des Zertifikats, Aussteller und Seriennummer byte-genau), ohne *signing-time* (Zeitpunkt in /M). Gegenprobe mit OpenSSL (`cms -verify`): gültig; signiertes PDF/A: veraPDF PDF/A-2b und PDF/UA-1 PASS. Signatur über Windows-Zertifikat/Signaturkarte (pdfmy Scan) bis zu dessen Update weiter im bisherigen ISO-32000-Format.
- **Nutzungsrechte-Signaturen** (technische Freischaltung von Formularfunktionen durch die Erstellungssoftware, `/TransformMethod /UR3`) erscheinen als neutraler Hinweis statt „Signiert von …“; keine Warnung vor dem Bearbeiten; in den Details als „keine Unterschrift einer Person“ gekennzeichnet.
- **Prüfung korrigiert:** Endete eine Signatur selbst auf 00-Bytes, wurde sie beim Abschneiden der Auffüllung verstümmelt und fälschlich als ungültig gemeldet (zeigte sich als gelegentlich fehlschlagender Test). Jetzt wird das ASN.1-Objekt nach seiner Längenangabe gelesen.
- **Herstellerneutral:** Oberfläche, Hilfe und Infoseiten nennen keine fremden Produkte mehr; für die Vertrauensprüfung des Ausstellers wird auf amtliche Prüfdienste verwiesen (eIDAS-Signaturprüfung der EU-Kommission, Bundesnetzagentur).
- Unit-Tests: 92/92 (neu: UR3-Erkennung, Fließtext-Absender); axe-core hell/dunkel/mobil 0 Verstöße.

### „Alle ersetzen“ mit einem Strg+Z rückgängig
- Aktionen über mehrere Seiten (zuerst „Alle ersetzen“) sind jetzt **ein** Rückgängig-Schritt: Strg+Z stellt alle betroffenen Seiten zurück, Strg+Y alle wieder her („Rückgängig: 2 Seiten“). Bisher war je Seite ein eigener Schritt nötig. Getestet: 3-seitiges Dokument, 2 Seiten ersetzt → 1 Schritt, Rückgängig und Wiederherstellen je für beide Seiten.

### Doppelklick auf Text = Text ändern
- Im Werkzeug „Auswählen“ öffnet ein Doppelklick auf vorhandenen Seitentext direkt „Text ändern“ für diese Zeile bzw. diesen Absatz – wie in Word und Acrobat, ohne das Werkzeug zu wechseln. Neben dem Text passiert nichts; schon ersetzte Stellen werden nicht erneut abgedeckt. Fälschungsschutz und Signaturwarnung gelten unverändert. Getestet mit echtem Doppelklick (CDP): leere Stelle ohne Wirkung, Textzeile sofort bearbeitbar (Serif erkannt, Cursor im Text).

### Suchen & Ersetzen
- **Neu in der Suchleiste (Strg+F):** „Ersetzen …“ blendet das Feld „Ersetzen durch“ ein – *Ersetzen* für den aktuellen Treffer (Enter), *Alle ersetzen* für das ganze Dokument (Strg+Enter). Jede betroffene Zeile wird mit derselben Technik wie „Text ändern“ originalgetreu ersetzt (Schrift mit/ohne Serifen, fett/kursiv, Farbe, Hintergrund, Laufweite); der alte Text wird beim Speichern aus Bild und Textebene entfernt. Ersetzte Stellen zählen nicht mehr als Treffer.
- **Fälschungsschutz gilt auch hier:** Urkunden, Zeugnisse, Ausweise und amtliche Bescheide werden übersprungen (mit Erklärung), Kontoauszüge und Nachweise sichtbar markiert; bei digital signierten PDFs erscheint vorher die Warnung zur Signatur.
- Intern: Der Kern von „Text ändern“ (Abdeckung + Ersatztext) ist eine gemeinsame Funktion (`buildEdit`).
- Getestet: 2-seitiger Vertrag, „Alt GmbH“ → „Neu AG“: Treffer 4 → 3 → 0, gespeichertes PDF enthält 4× neuen und 0× alten Text; Steuerbescheid bleibt unverändert; „Text ändern“, Absätze und Fälschungsschutz unverändert; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core (Suchleiste mit Ersetzen hell/dunkel/mobil, App hell/dunkel/mobil): 0 Verstöße.

### Briefdaten: Anschriftfeld richtig erkannt
- Bei Briefen ohne Betreffzeile wurde die Ortszeile der Anschrift (z. B. „12345 Musterstadt“) als Betreff übernommen, ohne erkennbaren Absender die Empfängerzeile („Herrn Max Muster“) als Absender. Anschriftzeilen (Herrn/Frau/z. Hd., Straße mit Hausnummer, Postfach, PLZ und Ort) werden jetzt weder Betreff noch Absender – lieber bleibt das Feld leer. Unit-Test ergänzt.

### Presseseite pdfmy.de/presse.html
- Neue Seite für Redaktionen: PDFMy in drei Sätzen, Fakten auf einen Blick, Pressekontakt, vier Pressemitteilungen (Allgemein/Wirtschaft, IT-Fachpresse, Mittelstand/Handwerk, Verbraucher) und Infoblatt für Gründer als Word-Datei, honorarfreie Bildschirmfotos der aktuellen Version (2880 × 1800, nur erfundene Beispieldaten, mit Alternativtexten). Verlinkt in der Fußzeile der App und in der Sitemap. axe-core (hell, dunkel, Handy): 0 Verstöße, kein seitliches Scrollen.

### Fälschungsschutz: Meister- und Gesellenbriefe
- Meisterbrief, Gesellenbrief, Facharbeiter-, Kaufmanns- und Lehrbrief werden als Urkunde erkannt („Text ändern“ und „Abdecken“ gesperrt). Unit-Test ergänzt.

### Text ändern – Serifen bei Scans
- **Serifenschrift auch bei Scans erkannt:** Ohne Schriftdaten (Texterkennung) prüft PDFMy im Seitenbild, ob die senkrechten Striche an der Grundlinie Füßchen haben – dann wird mit DejaVu Serif ersetzt, sonst ohne Serifen. Gezählt wird über alle Zeilen des Absatzes bzw. Blocks; einseitige Bodenstriche (E, L, 2) zählen nicht. Kalibriert an Times New Roman, Georgia, Cambria, DejaVu Serif gegen Arial, Calibri, Verdana, Segoe UI, DejaVu Sans (normal und fett, 18–44 px): ab etwa 25 px Schriftgröße (11 pt bei 160 dpi) serifenlos höchstens 0,36, Serifen meist 0,7–1,0, Schwelle 0,5; darunter bleibt es bei „ohne Serifen“.
- Getestet: simulierter Scan (200 dpi, 0,4° schräg, Rauschen) mit Serifenbrief – Absatz und Anschrift dreimal in Folge als Serif erkannt, Text zeichengleich; gemischter Scan (Serif, fett ohne Serifen, Link, graues Feld) richtig; PDF-Wege unverändert.

### Text ändern – ganze Absätze
- **Absätze statt einzelner Zeilen:** Ein Klick in einen Absatz macht den ganzen Absatz bearbeitbar; beim Ändern wird er an der Absatzbreite **neu umbrochen**, mit dem **Zeilenabstand des Originals**. Erkennung: gleiche Schrift und Höhe, gleicher Zeilenabstand, bündig links (Einzug der ersten Zeile erlaubt); Leerzeilen, Überschriften und andere Spalten trennen. Trennstriche am Zeilenende („Haus-“ + „tür“) werden zusammengezogen.
- **Anschriften und Listen bleiben Zeilen:** Endet eine Zeile vor dem Rand (das nächste Wort hätte noch gepasst) oder ist der Block schmal, bleiben alle Umbrüche erhalten.
- **Gleiche Höhe und Breite:** Die Schrift behält die Höhe des Originals; die Breite wird über die Laufweite angeglichen (z. B. Times → DejaVu Serif 82 %), im PDF als Zeichenbreite (Tz), in Ansicht und Bild identisch.
- **Sicherheit von Signaturen (F3):** In digital signierten PDFs warnt PDFMy vor der ersten Änderung, dass die Signatur ungültig wird (siehe unten).
- Getestet: Brief mit Anschrift und 4-zeiligem Times-Absatz – Absatz vollständig und zeichengleich erkannt, nach Änderung gleicher Umbruch in Ansicht und PDF, Anschrift bleibt 3 Zeilen; Einzelzeilen-Tests (PDF und Scan) und Fälschungsschutz unverändert; Unit-Test für die Absatzerkennung; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core hell/dunkel/mobil 0 Verstöße.

### Warnung bei digital signierten PDFs (Fälschungsschutz F3)
- **Vor der ersten inhaltlichen Änderung** in einer digital signierten PDF – „Text ändern“, „Abdecken“ oder das Text-Werkzeug – zeigt PDFMy einmal je Dokument einen deutlichen Hinweis: Die digitale Signatur wird ungültig, die neue Datei trägt keine gültige Signatur mehr; das Original bleibt gültig. Mit Name des Unterzeichners, sobald die Signatur geprüft ist. „Nicht ändern“ (vorausgewählt, auch Escape) bricht ab, „Verstanden, trotzdem ändern“ führt die Aktion aus.
- Barrierefrei: modaler Dialog (`role="alertdialog"`, Titel und Beschreibung verknüpft, Fokus auf „Nicht ändern“), kein Browser-Popup.
- Getestet: Browsertest mit selbst signiertem Test-PDF und echter Maus (Text ändern: Abbrechen → nichts geändert, Trotzdem → Zeile bearbeitbar, danach keine weitere Warnung; Abdecken + Escape; Text-Werkzeug; PDF ohne Signatur → keine Warnung); axe-core hell/dunkel/mobil: 0 Verstöße; Unit-Tests grün.

### Text ändern – sieht aus wie das Original
- **Schrift wie im Dokument:** „Text ändern“ übernimmt die Schriftart (mit oder ohne Serifen, Festbreite) sowie fett und kursiv aus dem PDF (pdf.js-Schriftdaten und Schriftname, z. B. „Times-Bold“). Dafür sind die DejaVu-Schnitte Serif, Serif fett/kursiv, Sans fett/kursiv und Sans Mono enthalten (frei, wie DejaVu Sans); im PDF wird nur eingebettet, was gebraucht wird (Teilmenge).
- **Farbe und Hintergrund:** Schriftfarbe (z. B. blaue Links) und Hintergrundfarbe der Zeile werden aus dem Seitenbild ermittelt – die Abdeckung hat die Farbe des Untergrunds (graue Tabellenzeilen, farbiges Papier bei Scans) statt immer Weiß.
- **Gleiche Breite:** Die Schriftgröße wird so angepasst, dass der Ersatztext so breit läuft wie das Original.
- Getestet: Times, Times fett, Helvetica fett, blau, grauer Hintergrund und Courier kursiv werden richtig erkannt, Breite 1,000; PDF/A-2b und PDF/UA-1 mit veraPDF PASS; axe-core hell/dunkel/mobil: 0 Verstöße.

### Schutz vor Fälschung
- **Urkunden, Zeugnisse, Ausweise, amtliche Bescheide (Steuer-, Renten-, Bewilligungsbescheid …), Urteile, Beschlüsse, Mahn-/Vollstreckungsbescheide, notarielle Urkunden, Erbschein, Grundbuch:** „Text ändern“ und „Abdecken“ sind gesperrt (mit Erklärung). Schwärzen, Markieren, Notizen und Unterschrift bleiben möglich.
- **Kontoauszüge und Nachweise** (Gehalts-/Entgeltabrechnung, Verdienstbescheinigung, SCHUFA/Bonität, Mietschuldenfreiheit, Rechnung, Quittung, Beleg): Änderungen bleiben möglich, werden aber rot gestrichelt markiert; die Seite erhält unten den roten Vermerk „Seite nachträglich geändert (PDFMy, Datum) – kein Originalbeleg der Bank / kein Originaldokument des Ausstellers“. Markierung und Vermerk werden beim Speichern erzwungen (PDF, Bild, Druck) und sind Teil des Seitenbilds.
- **Nachvollziehbarkeit:** Jede PDF mit ersetztem oder abgedecktem Text trägt das Stichwort „nachträglich geändert (PDFMy)“ (Info und XMP). Seiten mit Abdeckung werden beim Speichern immer per Texterkennung geprüft, damit der Schutz auch bei Scans greift.
- Erkennung nur an Titeln im Kopf der Seite (Aufzählungen ausgenommen) – ein Brief, der „eine Kopie des Steuerbescheids“ anfordert, bleibt bearbeitbar. Analyse, rechtlicher Rahmen und offene Punkte: docs/Faelschungsschutz.md.
- **Text ändern bei Scans:** fette Schrift wird an der Strichstärke erkannt.
- Getestet: 13 Erkennungsfälle als Unit-Test; Browsertest Kontoauszug (markiert, Vermerk, Stichwort) und Steuerbescheid (gesperrt, auch „Abdecken“ mit echter Maus); veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core hell/dunkel/mobil 0 Verstöße.

### Briefdaten
- **Absender:** Anrede und Grußformel („Sehr geehrte …“, „Hallo …“, „Liebe …“, „Mit freundlichen Grüßen“) werden nie mehr als Absender erkannt. Dabei ein Fehler in der Erkennung von Formular-Beschriftungen behoben (Wortgrenze nach „Stempel“ usw.). Unit-Test ergänzt.

## 2026-10-16

### Scanner aller großen Marken (Recherche + Geräte-Eigenheiten)
- **Geräteliste mit Suche:** neue Seite pdfmy.de/scanner-geraete.html – Brother, Epson (je 2021–2026), HP, Canon, Kyocera, Ricoh, Konica Minolta, Sharp, Xerox, Lexmark, OKI, Dell, Samsung sowie Dokumentenscanner (ScanSnap, fi, Canon DR, Kodak, Panasonic, Plustek, Avision, Brother ADS, Epson DS/ES): Weg (eSCL/WSD ohne Treiber, Windows-Treiber, Linux SANE, Scan-Ordner), beidseitig (Duplex/Wenden), nötige Geräteeinstellungen. Verlinkt aus Scanner-Anleitung, Hilfe und Scan-Fenster.
- **Geräte-Eigenheiten in pdfmy Scan 1.7.1 (Windows) und 1.1.1 (Mac/Linux)**, nach Herstellerunterlagen und dem Quelltext von sane-airscan: Brother – Pause (bis 1 s) zwischen den Seiten im Einzug, sonst bricht das Gerät nach Seite 1 ab; Epson – Port immer im Host-Kopf (auch 80/443); HP Enterprise (M630, M578, „HP_Compact_Server“) – „Host: localhost“ beim Auftrag; Ricoh – Gerätestatus vor der ersten Seite; Xerox B205/B215 – 404/410 als vorübergehend; Canon iR2625/2630 – höchstens 300 dpi; Kyocera – Verbindung nach jeder Anfrage schließen; DocumentFormatExt nur, wenn das Gerät es kennt; Auftragsadresse immer über den bekannten Gerätezugang (HP meldet „localhost“). WSD: Fehler, die mit HTTP 200 kommen (Lexmark, Xerox), werden erkannt; Kalibrieren/Aufwärmen → erneut versuchen; Ricoh MP 201 – ImagesToTransfer 100; „nimmt keine Aufträge an“ → klare Anleitung (Kyocera/Ricoh: am Gerät WSD-Scan → Vom Computer). „Per IP hinzufügen“ mit Port prüft nur diesen Port (vorher konnte ein anderes Gerät auf 8080 antworten). Getestet mit nachgebildetem Brother MFC-L2710DW (bricht bei < 800 ms ab), Epson L5290 (lehnt Host ohne Port auf Port 80 ab), Samsung C480FW (ohne Location), Dell E525w (WSD, beidseitig 3 Seiten) und Kyocera-Verhalten (Fault mit HTTP 200) – Windows und Mac/Linux.
- **Beidseitig durch Wenden (PDFMy):** Für Einzüge ohne Duplex (z. B. Epson L5290, Brother DCP, Dell E525w) im Scan-Fenster „Beidseitig durch Wenden“: erst Vorderseiten, Aufforderung zum Wenden des Stapels, dann Rückseiten; PDFMy verzahnt die Seiten (Rückseiten umgekehrt, wie beim gewendeten Stapel), markiert Vorder-/Rückseiten (leere Rückseiten werden entfernt) und bietet „Rückseiten andersherum“. Getestet: 3 Blatt → Reihenfolge V1 R1 V2 R2 V3 R3, Umkehren; axe-core: 0 Verstöße.

### pdfmy Scan für Linux
- **1.1.0 (neu):** Scannen direkt aus PDFMy jetzt auch unter Linux (Ubuntu, Debian, Mint, Fedora, openSUSE, Arch …) – gleiches Programm wie für Mac (tools/pdfmy-scan-mac/pdfmy-scan.pl, plattformübergreifend), Installer `pdfmy-scan-linux.sh` ohne sudo (systemd-Benutzerdienst, ohne systemd über Autostart). Netzwerkscanner ohne Treiber: eSCL/AirScan (Suche über Avahi, auch `_uscans` über HTTPS) und WSD. USB- und ältere Geräte über **SANE** (`scanimage`, Einzug/Glas/Duplex, JPEG mit PNG-Rückfall), Doppelte über sane-airscan und Webcams werden ausgeblendet. „PDFMy“ im Anwendungsmenü (.desktop) öffnet PDFs per Doppelklick; Standard für PDFs über `mimeapps.list` (Freedesktop). Hinweise auf benötigte Pakete je Distribution. Getestet mit simuliertem avahi-browse, scanimage und Epson L5290; Installer, Doppelklick-Starter (inkl. Neustart des Dienstes) und Entfernen im Probelauf.

### pdfmy Scan für Mac
- **1.1.0:** Gemeinsames Programm mit Linux. **IPv6:** Scanner, die nur IPv6 nennen, werden genutzt (WS-Discovery auch über ff02::c, link-lokale Adressen mit Schnittstelle), IPv4 bleibt bevorzugt. **Hinzufügen per Gerätename** (z. B. EPSON2CBBCB) oder IPv6-Adresse, auch mit Port (`[2001:db8::25]:443`, `name:8080`), zusätzlich https. eSCL über HTTPS mit selbstsigniertem Gerätezertifikat.

### pdfmy Scan
- **1.7.0:** Anlass: Protokoll eines Nutzers mit „Suche fertig: 0 Gerät(e)“. (1) **WSD-Scan jetzt auch unter Windows** – ohne Treiber, wie in pdfmy Scan für Mac/Linux: WS-Discovery, Gerätebeschreibung, Einzug/Glas/beidseitig, MTOM-Bildübertragung (z. B. Epson, Dell E525w, Brother, Kyocera). (2) **Suche über jede Netzwerkkarte**: Bonjour- und WSD-Anfragen gehen einzeln über jede aktive Karte (bisher nur über die Standardkarte – bei VPN, Hyper-V, WLAN+LAN kam keine Antwort). (3) **Netzsuche** prüft Port 80 und 443 (eSCL auch über https) und fragt Geräte mit Weboberfläche ohne eSCL direkt per WSD (hilft, wenn Multicast im Netz gesperrt ist). (4) **„Gerät per IP-Adresse hinzufügen“** versucht nach eSCL auch WSD, auch mit Gerätenamen. (5) **Aussagekräftiges Protokoll**: nach jeder Suche, was versucht wurde (Bonjour, WSD, Netzsuche mit Anzahl Adressen/Weboberflächen, Windows-Scanner), bei 0 Geräten zusätzlich die Netzwerkkarten mit IP. (6) Dasselbe Gerät unter Name und IP erscheint nur einmal (eSCL-Gerätekennung). Getestet mit simuliertem Dell E525w (nur WSD, beidseitig 3 Seiten, Bild bytegleich) und Epson L5290 (eSCL über IPv6).
- **1.6.3:** „Gerät per IP-Adresse hinzufügen“ akzeptiert jetzt auch IPv6-Adressen (`::1`, `[fe80::1%12]`, mit Port) und Gerätenamen mit Port. Getestet mit simuliertem Epson L5290 nur über IPv6: Hinzufügen und Scan über den Einzug (2 Seiten).
- **Epson EcoTank L5290 (EPSON2CBBCB) für alle Systeme:** Anleitung auf pdfmy.de/scanner.html#epson-l5290 und in der Hilfe; Test mit simuliertem L5290 (eSCL, relative Auftragsadresse, Aufwärmphase mit 503, Einzug einseitig + Glas) unter Windows, Mac/Linux-Programm.
- **1.6.2:** Eigene Symbole bei Windows: PDF-Dateien zeigen im Explorer das PDFMy-PDF-Symbol (statt eines leeren Blatts), „Öffnen mit“ und Standard-Apps zeigen PDFMy mit „APP“-Abzeichen – so ist PDFMy auch von der Chrome-/Edge-App zu unterscheiden. Hintergrund: Chrome gibt Datei-Symbole installierter Web-Apps unter Windows nicht an den Explorer weiter. Getestet: Registrierung und vollständiges Entfernen.
- **1.6.1:** Hersteller ist jetzt die Mentor GmbH (Installierte Apps, Dateieigenschaften, „Öffnen mit“, TWAIN-Kennung). Der Windows-Eintrag für PDF-Programme wird beim ersten Start automatisch von „Software\Mertens GmbH\PDFMy“ nach „Software\Mentor GmbH\PDFMy“ übernommen und der alte entfernt; die Einstellung „Standard für PDFs“ bleibt erhalten (sie hängt an „PDFMy.Document“). Getestet: Übernahme und vollständiges Entfernen.

### Anbieter
- **Anbieter von PDFMy ist die Mentor GmbH** (Am Hoppenhof 30a, 33104 Paderborn, HRB 9975 Amtsgericht Paderborn, USt-IdNr. DE275984213, Geschäftsführer Wolfgang-Udo Mertens). Umgestellt: Impressum, Datenschutzerklärung (Verantwortlicher), Erklärung zur Barrierefreiheit, AVV-Vorlage, ISO-Nachweis, Willkommensseite der Browser-Erweiterung (1.0.1). Die technischen Kennungen von pdfmy Scan für Windows folgen mit Version 1.6.1.

### pdfmy Scan für Mac
- **1.0.0 (neu):** Scannen direkt aus PDFMy jetzt auch am Mac – wie unter Windows mit dem Knopf „Scannen“. Einrichtung per Doppelklick auf „pdfmy-Scan-Mac.command“ (ZIP auf pdfmy.de/scanner.html#mac) oder im Terminal per `curl … | bash`. Findet Netzwerkscanner ohne Treiber über **AirScan/eSCL** (Bonjour) und **WSD** (z. B. Dell Color MFP E525w), auch per IP-Adresse. Einzug, Glas, beidseitig, Farbe; Rückfallwege wie unter Windows (Auftragsadresse aus dem Gerätestatus, z. B. Samsung C480FW). Legt die App „PDFMy“ an: PDFs per Doppelklick im Finder in PDFMy öffnen (auch für Safari), auf Wunsch als Standard-PDF-Programm. Läuft als Hintergrunddienst nur auf 127.0.0.1, mit Herkunftsprüfung und Pflicht-Header; Dateiübergabe mit Einmal-Kennwort. Nutzt nur Bordmittel von macOS (Perl, curl, dns-sd, osacompile). Getestet mit simulierten eSCL- und WSD-Geräten; auf einem echten Mac noch nicht geprüft.

### PDFMy (Web)
- **Absendererkennung: Ausfüll-Zeilen ausgeschlossen:** Zeilen mit Ausfüll-Linien („Ort, Datum: ______“, „Unterschrift ........“) und reine Formular-Beschriftungen (Ort, Datum, Unterschrift, Name, Vorname, Anschrift, Straße, PLZ, Telefon, E-Mail, Geburtsdatum, Stempel) werden nie als Absender übernommen – vorher stand z. B. „Brief von Ort, Datum: ______“ in der Kopfzeile. Neue Tests in tests/letter.test.js (Formular ohne Absender, Firma über einer Ausfüll-Zeile, Vertrag mit Beschriftungen unten).
- **Unterschriftsstellen automatisch finden (wie „Hier unterschreiben“ bei DocuSign):** Beim Werkzeug „Unterschrift“ durchsucht PDFMy alle Seiten (Textebene bzw. Texterkennung) nach kurzen Beschriftungen („Unterschrift“, „Unterzeichner“, „Signatur“, „gez.“, „Ort, Datum“) und Unterstrich-/Punktlinien im selben Textabschnitt, links daneben, darüber oder darunter; Beschriftung ohne Text-Linie → Platz darüber. Fließtext wie „… die Unterschrift des Kunden ist erforderlich …“ und Felder wie „Name: ____“ zählen nicht. Anzeige als gelbe Schilder „✍ Hier unterschreiben“ und blaue „📅 Datum einsetzen“ mit gestrichelter Linie; Klick setzt die gewählte Unterschrift passend auf die Linie (Breite nach Linie) bzw. Datum/Ort-Datum. „Nächste Stelle (n)“ (gelb, in der Werkzeugleiste) springt durch alle offenen Stellen; das Auswahlfenster nennt Anzahl und Seiten; erledigte Stellen verschwinden. Werkzeugleiste aufgeräumt („Ändern …“ und „Kürzel auf alle Seiten“ nur noch im Auswahlfenster) – vorher lag „Nächste Stelle“ außerhalb des sichtbaren Bereichs. Getestet mit echten Mauseingaben an einem 3-seitigen Vertrag inkl. Fallen; axe-core hell, dunkel, Handy: 0 Verstöße. Hilfe ergänzt.
- **Ort und Datum beim Unterschreiben:** In der Unterschrift-Auswahl „Dazusetzen: Nichts / Nur Datum / Ort und Datum“ (Ortsfeld nur bei „Ort und Datum“; Wahl und Ort werden gemerkt). Beim Setzen einer Unterschrift erscheint darunter „TT.MM.JJJJ“ bzw. „Ort, TT.MM.JJJJ“ als normaler Text (verschieb-, änder- und löschbar); passt es nicht mehr auf die Seite, darüber. Getestet mit echten Mauseingaben (alle drei Möglichkeiten); veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core hell, dunkel, Handy: 0 Verstöße. Hilfe ergänzt.
- **Unterschrift auswählen wie bei Adobe (Nutzermeldung „kann sie nicht auswählen“):** Ein Klick auf das Werkzeug „Unterschrift“ öffnet jetzt ein Auswahlfenster direkt unter dem Knopf (auf dem Handy unten) mit den gespeicherten Unterschriften als Bild – Unterschrift, Kürzel, Firmenstempel; nicht angelegte Arten mit „＋ … anlegen“. Auswahl → Unterschrift hängt am Mauszeiger → Klick setzt sie. Dazu „Neu anlegen oder ändern …“ und „Kürzel auf alle Seiten“. Bedienbar mit Tastatur (Pfeiltasten, Esc), Klick außerhalb schließt. Getestet mit echten Mauseingaben (Öffnen, Auswählen, Vorschau, Setzen, Esc); axe-core hell, dunkel, Handy: 0 Verstöße.
- **Unterschrift verschwand / ließ sich nicht platzieren – behoben (Nutzermeldung):** (1) „Auf diesem Gerät merken“ war ab Werk aus – nach dem Neuladen war die Unterschrift weg und beim nächsten Klick öffnete sich wieder das leere Fenster. Jetzt ab Werk an. (2) Wer ein Kürzel ohne Häkchen anlegte, löschte dabei auch die gemerkte Unterschrift – Unterschrift, Kürzel und Stempel werden jetzt je Art getrennt gespeichert und nie gegenseitig gelöscht; dauerhafter Speicher wird angefordert. (3) Platzieren wie bei Adobe: Nach dem Anlegen (auch über „Ändern …“, „Bild hochladen …“ oder die Einstellungen) ist das Werkzeug aktiv, die Unterschrift hängt halbdurchsichtig am Mauszeiger, ein Klick bzw. Tippen setzt sie, Hinweis-Einblendung; Esc bricht ab. (4) Im Unterschrift-Fenster wird das Gespeicherte angezeigt, mit „Löschen“. Getestet mit echten Mauseingaben: Anlegen, Vorschau folgt der Maus, Setzen, Verschieben, Neuladen (bleibt erhalten), Kürzel ohne Häkchen (Unterschrift bleibt); axe-core hell, dunkel, Handy: 0 Verstöße.
- **Unterschrift als Bild am Desktop – noch einfacher:** Beim Werkzeug „Unterschrift“ eigener Knopf **„Bild hochladen …“** in der Werkzeugleiste (öffnet direkt die Dateiauswahl); **Bild ins Unterschrift-Fenster ziehen** (mit Hervorhebung „Bild loslassen …“) oder **mit Strg+V einfügen** (z. B. Ausschnitt aus dem Snipping-Tool); sichtbare Ablagefläche „Bild hierher ziehen“. Die Werkzeugleiste scrollt beim Wählen eines Werkzeugs automatisch zu dessen Optionen (vorher lagen sie bei schmaleren Fenstern außerhalb des sichtbaren Bereichs). Behoben: nach dem Ziehen ins Fenster blieb der Ablagerahmen der Hauptansicht stehen. Getestet: Ziehen, Einfügen, Knopf, Speichern; axe-core: 0 Verstöße.
- **Unterschrift wie bei Adobe – und mehr (Vergleich mit Adobe Acrobat, Smallpdf, iLovePDF, DocuSign, PDF24, Sejda):** Neuer Dialog mit drei Wegen: **Zeichnen** (geglättete Kurven, „Letzten Strich zurück“), **Tippen** (fünf Handschrift-Stile, Schriften lokal in vendor/fonts/sign: Dancing Script, Great Vibes, Allura, Caveat – SIL OFL; Homemade Apple – Apache 2.0; Lizenzen in vendor/licenses) und **Bild hochladen** (am Handy auch „Foto aufnehmen“) mit automatischer Freistellung: Papierhelligkeit und Tinte aus dem Helligkeitsverlauf bestimmt, Papier wird durchsichtig (auch graues, ungleichmäßig beleuchtetes Papier), Zuschnitt, Einfärben oder „Originalfarben behalten“ für Stempel/Logos; PNG mit Transparenz wird übernommen. Farben Schwarz, Blau, Dunkelblau. Getrennt speicherbar: **Unterschrift, Kürzel (Paraphe), Firmenstempel/Logo** – Auswahl in der Werkzeugleiste, „Ändern …“. **„Kürzel auf alle Seiten“** (unten rechts, ohne Doppelte). Frühere gemerkte Unterschrift wird übernommen. Barrierefrei: Struktur-Alternativtext „Unterschrift“/„Kürzel“/„Firmenstempel“ in PDF/A; Kommentar-Übersicht zeigt die Art. Getestet: Zeichnen (Farbwechsel, zurück, merken), Tippen (5 Stile, Schrift geladen), Hochladen eines nachgestellten Fotos (graues Papier, Schatten, Rauschen: 93 % durchsichtig, 1200×500 → 872×167), Kürzel auf 3 Seiten, Platzieren; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core hell, dunkel, Handy: 0 Verstöße (nach Kontrastkorrektur). Datenschutzerklärung und Hilfe ergänzt.
- **Wischen auf dem Handy:** Im Auswahlmodus scrollt Wischen über der Seite jetzt durchs Dokument (vorher gesperrt – man kam auf dem Handy nicht an das Seitenende); Anmerkungen bleiben zum Verschieben greifbar, Zeichenwerkzeuge sperren weiterhin. Anfasser zum Vergrößern auf Touchscreens 28 px.
- **Handy und Tablet benutzerfreundlicher:** Prüfung bei 375 px (iPhone) und 820 px (iPad hochkant). Behoben: (1) Der Knopf „Mehr“ lag auf dem Handy außerhalb des Bildschirms und das Menü wurde auf dem Tablet von der seitlich scrollenden Kopfzeile abgeschnitten – bis 900 px erscheint es jetzt als Auswahlfeld von unten mit großen Einträgen (48 px). (2) Kopfzeile auf dem Handy in einer Zeile, nur Suchen, Öffnen, Schließen, Mehr; „Dateien hinzufügen“ und „Neuer Reiter“ stehen im Menü, Scanner-Ordner und App-Knopf (mit Dokument) ausgeblendet. (3) Werkzeugleiste: große Symbole (44 px) zum Wischen mit Andeutung am rechten Rand, „Präsentieren“ auf dem Handy ausgeblendet. (4) Seitenleiste schmaler, ohne die Mini-Knöpfe ✂/× (16×15 px) – Seiten ordnen in der Seitenübersicht; auf Touch-Tablets ✂/× mit 32 px. (5) Startseite: großer Knopf „Mit der Kamera scannen“ ganz oben, auf Touchscreens ohne „hierher ziehen“; Text „verlassen Ihr Gerät nie“ statt „den PC“. (6) Dialoge mit großen Knöpfen, Lesezeichen-Aktionen 44 px. (7) Dunkler Modus: Kontrast der Knöpfe „Wiederherstellen“ und „Mit der Kamera scannen“ korrigiert. Kein waagerechtes Scrollen; axe-core hell, dunkel und Handy: 0 Verstöße. Hilfe ergänzt.
- **Große PDFs deutlich schneller (Leistungsoptimierung):** Gemessen mit 300 und 1.000 Seiten. (1) Vorschaubilder werden beim Öffnen nur für die ersten 6 Seiten gezeichnet, die übrigen erst, wenn sie in der Seitenleiste, der Übersicht oder der fortlaufenden Ansicht sichtbar werden (IntersectionObserver); Seitenmaße kommen aus dem Seitenformat. (2) Fortlaufende Ansicht: Kacheln bleiben beim Blättern erhalten und werden nur umgehängt (vorher bei jedem Seitenwechsel alle neu erzeugt, gezeichnete Seiten verworfen). (3) Seitenleiste: hat sich nur die Auswahl geändert, wird nur die Markierung umgesetzt. (4) Speicher: höchstens 60 gezeichnete Vorschauen bleiben im Speicher, ältere werden freigegeben und bei Bedarf neu gezeichnet. Ergebnis 300 Seiten: Öffnen 5,9 s → 1,4 s, Seitenwechsel ≈ 75 ms → ≈ 7 ms Rechenzeit, Übersicht 3,9 s → ≈ 2 s, Speicher 184 MB → 38 MB. 1.000 Seiten: Öffnen 3,1 s, Übersicht 0,7 s, Suche 0,3 s, längste Blockade 2,0 s → 0,5 s, Speichern 0,9 s. Alle Oberflächentests (Suchleiste, Lesezeichen, Kommentare, Formularfelder, Links, Beidseitig durch Wenden, Absturzschutz) erneut bestanden; axe-core: 0 Verstöße.
- **Digitale Signaturen prüfen (wie die Signaturleiste in Acrobat):** Neuer Baustein js/pdfverify.js. Beim Öffnen einer signierten PDF prüft PDFMy lokal jede Signatur: (1) Prüfsumme der signierten Bytes = messageDigest (unverändert?), (2) kryptografische Signatur mit dem Zertifikat über WebCrypto – RSA PKCS#1 v1.5 und ECDSA (P-256/384/521), SHA-1/256/384/512, (3) Zertifikat zum Signaturzeitpunkt gültig, (4) nach der Signatur etwas angehängt (inkrementelle Updates; bei mehreren Signaturen für frühere normal). Zusätzlich: Unterzeichner, Organisation, E-Mail, Zeitpunkt (signingTime bzw. /M), Grund, Ort (auch Hex-Texte), Aussteller, selbst ausgestellt, qualifiziertes Zertifikat (QCStatements), Zeitstempel. Anzeige als Leiste über dem Dokument (grün/gelb/rot) und Details-Fenster; Hinweis, dass Speichern mit Änderungen die Signatur entfernt. Vertrauen in den Aussteller wird bewusst nicht behauptet. Geprüft wird an den Original-Bytes (auch bei entsperrten PDFs). Tests: tests/pdfverify.test.js (gültig, verändert, angehängt, ohne Signatur, fremde Signaturen von OpenSSL mit RSA und ECDSA P-256 – alle bestanden); Oberfläche mit vier Dateien geprüft; axe-core hell/dunkel: 0 Verstöße (nach Kontrastkorrektur). Hilfe ergänzt.
- **Links einfügen (wie Acrobat):** Neues Werkzeug „Link“: Bereich aufziehen, Ziel eingeben – Webadresse (ohne https:// ergänzt), E-Mail-Adresse (mailto:) oder Seitenzahl. Gespeichert als echte Link-Anmerkung (URI-Aktion bzw. Sprungziel), mit Beschreibung (Contents) und in PDF/A als Struktur-Element „Link“ mit Objektverweis und Tab-Reihenfolge (PDF/UA-1). Seiten-Links hängen an der Seite und wandern beim Umsortieren mit; fehlt die Zielseite in der Ausgabe, wird der Link weggelassen. Nur http(s) und mailto – javascript: und andere Schemata werden abgelehnt. Doppelklick ändert das Ziel; in „Kommentare und Markierungen“ aufgeführt. Getestet: Web-, Seiten- und E-Mail-Link (pdf.js liest URL/Ziel), Ablehnung von javascript: und Seite 99, Umsortieren; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core: 0 Verstöße. Hilfe ergänzt.
- **Kommentare und Markierungen (wie die Kommentarleiste in Acrobat):** Neuer Dialog unter „Mehr“ (auch über die Funktionssuche): alle Anmerkungen des Dokuments – Notizen (mit Datum und Kürzel), Markierungen (mit dem markierten Text aus Textebene bzw. Texterkennung), Texte, Stempel, Unterschriften, Freihand, Formularfelder, Schwärzungen, Abdeckungen – mit Seite, Zusammenfassung nach Art, Filter und Suche. Klick springt zur Seite und wählt den Eintrag aus, ✕ löscht (rückgängig mit Strg+Z), „Als Text kopieren“ für E-Mail/Protokoll. Getestet: 4 Arten auf 2 Seiten, markierter Text erkannt, Filter, Suche, Löschen, Springen; axe-core: 0 Verstöße. Hilfe ergänzt.
- **Stapelverarbeitung ausgebaut:** Nach der Dateiauswahl fragt ein Dialog, was mit jeder Datei passieren soll: **Verkleinern** (das Kleinere aus „klein“ und „ausgewogen“; ist das Original kleiner, bleibt es), **Archivieren (PDF/A** mit Texterkennung, barrierefrei), **Durchsuchbar machen** (Texterkennung) oder wie bisher **Briefe erkennen und ablegen**. Ergebnis als ZIP oder direkt in einen Ordner (Chrome/Edge), eindeutige Dateinamen (_klein, _PDFA, _durchsuchbar), Fortschrittsbalken, „Anhalten“ nach der aktuellen Datei, Ergebnisliste mit Größe vorher → nachher und Gesamtersparnis, Fehler je Datei. Läuft in einem eigenen Reiter – ein geöffnetes Dokument bleibt samt ungespeicherter Änderungen erhalten. Für die neuen Aktionen ist kein Ablageordner mehr nötig. Getestet: Text-PDF + gescannter Brief + defekte Datei (Verkleinern 448 KB → 29 KB, Original behalten, Fehler gemeldet; PDF/A des Scans veraPDF PDF/A-2b und PDF/UA-1 PASS), offenes Dokument unverändert; axe-core hell/dunkel: 0 Verstöße (nach Kontrastkorrektur). Hilfe ergänzt.
- **Formular erstellen (wie Acrobat Pro):** Neues Werkzeug „Formularfeld“ mit Textfeld, Mehrzeilig, Datum (max. 10 Zeichen) und Kontrollkästchen. Rechteck aufziehen oder klicken (Standardgröße, Kästchen quadratisch); Name automatisch aus der Beschriftung (links bzw. darüber, beim Kästchen rechts), sonst „Textfeld 1“ usw.; Doppelklick benennt um. Beim Speichern echte AcroForm-Felder mit eindeutigen Namen, Tooltip (TU), Druck-Kennzeichen, eingebetteter Schrift in den Erscheinungsbildern und nur N-Erscheinungsbild (PDF/A); in PDF/A zusätzlich Struktur-Tags „Form“ mit Objektverweis, StructParent und Tab-Reihenfolge nach Struktur (PDF/UA-1 7.18). Kein JavaScript. Getestet: Anlegen per Ziehen und Klick, Namen aus Beschriftung (Vorname, Nachname, „Ich stimme zu“), Felder in pdf-lib und pdf.js vorhanden, Ausfüllen in fremdem Programm; veraPDF PDF/A-2b und PDF/UA-1 PASS (erst nach Korrektur: Helvetica im ersten Feld, D-Erscheinungsbild beim Kästchen); axe-core: 0 Verstöße. Hilfe ergänzt.
- **Lesezeichen bearbeiten (wie Acrobat, Strg+B):** Der Dialog „Inhalt und Lesezeichen“ ist jetzt bei jedem Dokument erreichbar (Knopf „Inhalt“, Taste I). Strg+B bzw. „Lesezeichen für Seite N“ legt ein Lesezeichen für die aktuelle Seite an (Vorschlag: erste Textzeile), ✎ umbenennen (Enter übernimmt, Esc bricht ab), ⇥/⇤ Ebene, ✕ löschen. Beim ersten Bearbeiten wird die Gliederung übernommen, die beim Speichern entstünde (eigene Lesezeichen der PDF bzw. je Datei beim Zusammenfügen); Lesezeichen hängen an der Seite, Sortieren und Löschen von Seiten wirken automatisch. Auch ein einzelnes Lesezeichen wird gespeichert. Getestet: Übernahme, Anlegen, Umbenennen, Einrücken, Löschen, Seite gelöscht, Dokument ohne Lesezeichen – geprüft an der gespeicherten PDF (pdf.js); veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core: 0 Verstöße. Hilfe ergänzt.
- **Suchen im Dokument mit Strg+F (wie Word/Acrobat):** Suchleiste direkt über der Seite mit Trefferzähler „3 von 12“, ▲/▼, Enter/F3 (Umschalt = zurück), Esc schließt. Springt Treffer für Treffer über alle Seiten (ab der aktuellen Seite), der aktuelle Treffer ist orange hervorgehoben und wird in den sichtbaren Bereich gescrollt. Gleiche Suche wie rechts „Suche im Dokument“ (Schwärzen aller Fundstellen bleibt dort). Hinweis „Kein Text – erst Texterkennung“ bei Scans ohne OCR. Bisher fand die Browser-Suche (Strg+F) im PDF nichts. Getestet: Start ab Seite 2, Vor/Zurück im Kreis, keine Treffer, Schließen; axe-core: 0 Verstöße. Hilfe ergänzt.
- **Hilfe mit Sofortsuche:** Auf pdfmy.de/hilfe.html steht ein großes Suchfeld ganz oben, das beim Scrollen sichtbar bleibt (Taste „/“ oder Strg+K). Treffer erscheinen als Liste der passenden Antworten mit Thema, hervorgehobenen Suchwörtern und Link zur Stelle im Zusammenhang; beste Treffer zuerst. Versteht eigene Worte (Synonyme, z. B. „Unterschrift“ → Signieren, „komprimieren“ → Verkleinern, „iPhone“ → Handy) und Schreibweisen ohne Umlaute. „Oft gesucht“-Vorschläge; bei keinem Treffer E-Mail-Link mit dem Suchbegriff. Suchfeld auch im Hilfe-Fenster von PDFMy (öffnet die Hilfe mit dem Suchbegriff). Läuft vollständig im Browser. axe-core hell/dunkel: 0 Verstöße.
- **Dokumenteigenschaften (wie Acrobat, Strg+D):** Neuer Dialog unter „Mehr“: Titel, Autor, Thema und Stichwörter bearbeiten; dazu Dateiangaben (Seiten, Dateiname und -größe, PDF-Version inkl. PDF/A-Kennung, Erstellt/Geändert in Ortszeit, Erstellt mit, PDF-Erzeuger, Passwortschutz, Formular, Reparatur, Seitengröße in mm mit Formatname wie A4/Letter). **Die Angaben einer geöffneten PDF bleiben beim Speichern jetzt erhalten** (bisher überschrieben); Vorrang: eigene Eingabe → Briefanalyse → Original. Stichwörter werden mit „;“ getrennt gespeichert, damit Windows sie als einzelne Markierungen zeigt (Info und XMP identisch). Getestet: Übernahme der Original-Angaben, Änderung, Ortszeit-Umrechnung; veraPDF PDF/A-2b und PDF/UA-1 PASS; axe-core: 0 Verstöße. Hilfe ergänzt.
- **Absturzschutz (wie Word):** Ungespeicherte Änderungen werden 3 Sekunden nach der letzten Änderung lokal im Browser (IndexedDB) als PDF gesichert, je Reiter, zusätzlich beim Wechsel des Reiters und wenn PDFMy in den Hintergrund geht. Nach Absturz, Neuladen oder versehentlichem Schließen zeigt die Startseite „Nicht gespeicherte Arbeit“ mit „Wiederherstellen“ und „Verwerfen“; Briefdaten (Absender, Art usw.) kommen mit zurück. Gelöscht beim Speichern oder Schließen, per „Verwerfen“, mit „Alle lokal gespeicherten Daten löschen“ oder spätestens nach 7 Tagen; höchstens 5 Sicherungen, bis 300 Seiten. Ein noch geöffnetes zweites PDFMy-Fenster bietet seine Sicherungen anderen Fenstern nicht an (Web Locks). Nichts verlässt das Gerät. Datenschutzerklärung ergänzt. Getestet: Sichern, Neuladen ohne Speichern, Wiederherstellen (Seiten, Name, „ungespeichert“), Löschen nach dem Speichern, Ablauf nach 7 Tagen, Sperre fremder Fenster; axe-core: 0 Verstöße.
- **In die Originaldatei speichern (wie in Acrobat/Word):** Ist eine PDF über Doppelklick, Öffnen, Ziehen oder „Zuletzt geöffnet“ geöffnet, bietet der Speichern-Dialog in Chrome/Edge „In Originaldatei speichern“ an (vorausgewählt, sofern kein Ablageordner eingerichtet ist). PDFMy schreibt dann direkt in die geöffnete Datei zurück – nach einmaliger Erlaubnis des Browsers, ohne Upload. Nur für das Format PDF und nur, wenn alle Seiten aus genau dieser Datei stammen (nicht nach dem Zusammenfügen); „Speichern unter …“ legt weiterhin eine neue Datei an. Getestet: Zurückschreiben (Seite gelöscht → Datei hat 2 statt 3 Seiten), Ausblenden bei Word-Format und nach dem Hinzufügen einer zweiten PDF.
- **Mehrere Dokumente in Reitern (wie in Acrobat):** Neue Knöpfe „Hinzufügen“ (weitere Dateien an das geöffnete Dokument anhängen) und „Neuer Reiter“. Über der Werkzeugleiste erscheint eine Reiterleiste; jeder Reiter hat sein eigenes Dokument mit Seiten, Briefdaten und Änderungen, Wechsel per Klick, „+“ für einen neuen Reiter, ✕ zum Schließen (Rückfrage, wenn ungespeichert; ● markiert ungespeicherte Reiter). Wird eine Datei geöffnet, während schon ein Dokument offen ist – per Öffnen, Ziehen, Doppelklick oder „Zuletzt geöffnet“ –, fragt PDFMy: hinzufügen, in neuem Reiter öffnen oder ersetzen. Unverändert geöffnete PDFs gelten nicht als ungespeichert.
- **Google Search Console:** pdfmy.de ist bestätigt (Bestätigungsdatei bleibt dauerhaft im Build), die Sitemap ist eingereicht.
- **Werkzeug-Seiten für Suchmaschinen:** 10 eigene Seiten (z. B. pdfmy.de/pdf-zusammenfuegen.html, pdf-verkleinern, pdf-schwaerzen, pdf-unterschreiben, pdf-in-word, pdf-texterkennung-ocr, e-rechnung-erstellen, pdf-reparieren, pdf-passwort-schuetzen, bilder-in-pdf) und eine Übersicht „Alle PDF-Werkzeuge“ – mit Anleitung, häufigen Fragen (schema.org FAQPage) und Knopf, der direkt zum Werkzeug in PDFMy springt und es hervorhebt. Startseite mit strukturierten Daten (WebApplication, kostenlos) und kanonischer Adresse; Sitemap mit allen Seiten; „Werkzeuge“ in der Fußzeile. axe-core: 0 Verstöße.
- **Drucken in der Werkzeugleiste:** Neuer Knopf „Drucken“ (auch Strg+P und Mehr → Drucken) mit Auswahl: alle Seiten, diese Seite oder bestimmte Seiten wie „1-3, 5“. Anmerkungen, Unterschriften und Stempel werden mitgedruckt; ungültige Angaben werden verständlich gemeldet.
- **Zuletzt geöffnet:** Die Startseite zeigt die letzten 10 Dokumente mit Datum (heute/gestern/Datum); ein Klick öffnet sie wieder, ohne im Explorer zu suchen. Erfasst werden Dateien aus „Öffnen“, „Dateien wählen“, per Ziehen ins Fenster und per Doppelklick (installierte App). Gespeichert wird nur ein Verweis im Browser, kein Inhalt; einzelne Einträge entfernen oder „Liste leeren“. Verschobene oder gelöschte Dateien werden mit Hinweis aus der Liste genommen. Chrome und Edge (Dateisystem-Zugriff); in anderen Browsern bleibt alles wie bisher. Datenschutzerklärung und „Alle lokal gespeicherten Daten löschen“ ergänzt.
- **App-Symbol mit „APP“-Abzeichen:** Die installierte PDFMy-App (Desktop, Taskleiste, Startmenü, „Öffnen mit“) ist jetzt an einem kleinen „APP“-Abzeichen von der Webseite im Browser zu unterscheiden. Das Symbol im Browser-Tab bleibt unverändert.
- **PDF-Symbol im Explorer:** Ist die installierte PDFMy-App Standard für PDFs, zeigt Windows jetzt ein eigenes PDF-Symbol im PDFMy-Blau statt eines leeren Blatts (Datei-Symbole in der App-Beschreibung, getrennt für PDFs und Bilder). Ein Doppelklick öffnet die Datei im vorhandenen PDFMy-Fenster und ersetzt das offene Dokument – bei ungespeicherten Änderungen erst nach Rückfrage – statt sie anzuhängen.
- **Fortlaufend scrollen wie in Word:** Die Seiten stehen untereinander; mit dem Mausrad scrollt man durch das ganze Dokument. Die Seite in der Bildmitte wird automatisch die aktive (Werkzeuge, Briefdaten, „Seite X von Y“ und die Vorschau links laufen mit). Ein Klick auf eine Seite macht sie sofort aktiv. Seiten werden erst gezeichnet, wenn sie in die Nähe kommen – auch lange Dokumente bleiben flüssig.
- **„Seite X von Y“ in der Statuszeile** (unten links, wie in Word): zeigt immer, auf welcher Seite man ist – auch bei eingeklappter Seitenvorschau. Ein Klick darauf oder Strg+G öffnet ein Feld zum Springen; die Seitenvorschau scrollt mit. In der Seitenübersicht steht die Gesamtzahl der Seiten.
- **Seitenleisten ein- und ausklappen:** Kleine Pfeilknöpfe am Rand blenden die Seitenvorschau links und die Briefdaten rechts aus und wieder ein (auch mit den Tasten [ und ]). Das Dokument und die Werkzeugleiste bekommen dann die volle Breite. PDFMy merkt sich die Einstellung.
- **PDF reparieren:** Beschädigte PDFs – etwa nach einem abgebrochenen Download oder bei einem unvollständigen E-Mail-Anhang – repariert PDFMy beim Öffnen automatisch: alle noch lesbaren Seiten werden eingesammelt und mit neuem Seitenbaum neu geschrieben, die Seitenreihenfolge bleibt erhalten. Hinweis „… wurde repariert: N Seiten gerettet“. Neue Kachel „PDF reparieren“, Frage in der Hilfe. Getestet mit abgeschnittenen (80 % → alle Seiten, 50 % → vollständige Seiten), Dateien mit kaputter Querverweistabelle, fehlendem Trailer und Datenmüll; reparierte Dateien als PDF/A gespeichert: veraPDF PDF/A-2b und PDF/UA-1 PASS.
- **Scanner-Download für beide Systeme:** Scan-Fenster, Einrichtung und Scanner-Anleitung bieten pdfmy Scan für Windows und für Mac nebeneinander an (das erkannte System als Hauptknopf).
- **Hinweis zur Zertifizierung:** Solange pdfmy Scan noch nicht bei Microsoft und Apple zertifiziert ist, erklären Scan-Fenster, Scanner-Anleitung (Abschnitt „Wichtig …“ mit SHA-256-Prüfsummen beider Downloads) und Hilfe Schritt für Schritt, was bei den Warnungen zu klicken ist: Windows (Browser „Behalten → Trotzdem behalten“, SmartScreen „Weitere Informationen → Trotzdem ausführen“) und Mac (Datenschutz & Sicherheit „Dennoch öffnen“, lokales Netzwerk „Erlauben“, alternativ Terminal-Befehl).
- **Öffentlicher Hilfebereich** unter pdfmy.de/hilfe.html: Schnellstart, Scannen (Handy, Windows, Mac, Scan-Ordner), Briefe ablegen und Fristen, PDFs bearbeiten, Unterschreiben und Signieren, E-Rechnung, App und Standard-PDF-Programm, Datenschutz, häufige Fragen, Tastenkürzel und Kontakt. Mit Suche (auch per Link `hilfe.html#suche=…`), Treffer werden markiert und passende Fragen aufgeklappt. Offline verfügbar, verlinkt in der Fußzeile und im Hilfe-Fenster der App, in der Sitemap. axe-core: 0 Verstöße (hell, dunkel, Handy).
- **Mac:** Scan-Fenster, Einrichtung und „Als Standard für PDFs festlegen“ bieten am Mac „pdfmy Scan für Mac“ statt der Windows-Datei an; ohne Zusatzprogramm Anleitung für „Digitale Bilder“ mit Scan-Ordner und iPhone-Scan. Eigene Versionsnummer für die Mac-Version (kein Windows-Update am Mac). App-Knopf erklärt in Safari „Zum Dock hinzufügen“. Scanner-Anleitung mit Abschnitten „Am Mac“ und „Dell Color MFP E525w“ (Windows und Mac). Browser-Erweiterung: Hinweis, dass sie auch am Mac in Chrome/Edge läuft.
- **Bilder aus der PDF speichern:** Neue Kachel „Bilder aus PDF“ und „Mehr → Bilder aus der PDF speichern …“. Fotos, Logos und Grafiken werden in Originalauflösung herausgeholt – Fotos als JPG, Grafiken mit Transparenz als PNG, mehrere als ZIP. Mehrfach verwendete Bilder (z. B. ein Logo auf jeder Seite) erscheinen nur einmal, Linien und Mini-Symbole werden ausgelassen. Alles lokal im Browser.
- **Inhalt (Kapitel und Lesezeichen):** Hat eine PDF Lesezeichen (z. B. Verträge, Handbücher, Bescheide mit Anlagen), erscheint in der Werkzeugleiste der Knopf „Inhalt“ (Taste I). Er zeigt die Kapitel mit Seitenzahl, mit Suchfeld; ein Klick springt zur Seite. Sortierte oder gelöschte Seiten werden berücksichtigt.
- **Lesezeichen bleiben beim Speichern erhalten:** Bisher gingen die Lesezeichen einer PDF beim Speichern (z. B. nach dem Unterschreiben) verloren. Jetzt bleibt die Gliederung mit allen Ebenen erhalten; beim Zusammenfügen stehen die Kapitel jeder Datei unter ihrem Dateinamen. veraPDF: PDF/A-2b und PDF/UA-1 PASS.
- **Datenschutz-Prüfung (DSGVO):** PDFMy baut weiterhin keine Verbindung zu fremden Servern auf und setzt keine Cookies. Verbessert wurde:
  - **Vorlesen nur noch mit Stimmen, die auf dem Gerät laufen.** Online-Stimmen wie „Google Deutsch“ in Chrome hätten den Brieftext an einen fremden Server geschickt. Fehlt eine Offline-Stimme, sagt PDFMy das, statt online vorzulesen.
  - **Fehlerberichte unkenntlich gemacht (Voreinstellung):** Dateinamen, Absender, E-Mail-Adressen und Windows-Benutzernamen werden vor dem Versand ersetzt; abschaltbar per Häkchen, Inhalt vorher sichtbar.
  - Der Link der Haus-iT-Anzeige übermittelt keine Herkunftsadresse mehr.
  - **Datenschutzerklärung ergänzt:** alle lokal gespeicherten Daten (u. a. Volltext-Index, Briefbogen, E-Rechnungsdaten, Signatur-Zertifikat), Kamera, Mitteilungen, Vorlesen, Teilen, pdfmy Scan inkl. Update-Prüfung, Fehlerberichte per E-Mail, Anzeige, zuständige Aufsichtsbehörde (LDI NRW). „Keine Werbung“ ersetzt durch „keine Werbenetzwerke“.
  - „Alle lokal gespeicherten Daten löschen“ nennt jetzt alle gelöschten Daten.
- **Präsentationsmodus:** Mit „Präsentieren“ in der Werkzeugleiste oder F5 werden Seiten bildschirmfüllend und scharf gezeigt. Weiter mit Pfeiltasten, Leertaste, Bild ab/auf (Presenter-Fernbedienung), Klick oder Wischen. B schaltet schwarz, Seitenzahl + Enter springt, Esc beendet. Die nächste Seite wird vorbereitet, Anmerkungen werden mit angezeigt.
- Behoben: Bei Dokumenten ohne Briefdaten (z. B. Präsentationen) blieb „werden gerade aus dem Brief gelesen …“ stehen.
- **E-Rechnung schreiben:** neue Kachel auf der Startseite und unter „Mehr“. Ausgangsrechnungen nach EN 16931 als **ZUGFeRD-PDF** (lesbare Rechnung als PDF/A-3b mit eingebetteter `factur-x.xml`, Profil EN 16931, mit GiroCode) oder als **XRechnung 3.0** (CII-XML, für Behörden mit Leitweg-ID). Fortlaufende Rechnungsnummern, Summen je Steuersatz (19 %, 7 %, Kleinunternehmer § 19 UStG), Firmendaten werden gemerkt, fehlende Pflichtangaben verständlich gemeldet. Geprüft mit dem offiziellen KoSIT-Validator 1.6.3 (Konfiguration XRechnung 3.0.2): „acceptable“ ohne Warnungen, sowie veraPDF PDF/A-3b: PASS.
- **Wiedervorlage:** Feld „Wiedervorlage“ in den Briefdaten (Schnellwahl morgen, 1 Woche, 2 Wochen, 1 Monat). Am Tag erscheint der Brief oben auf der Startseite; im Posteingangsbuch „WV …“ mit ✕ zum Erledigen.
- **Ablage je Firma:** In den Einstellungen je Firma ein eigener Ablageordner. PDFMy erkennt am Empfänger im Anschriftfeld (nicht an der Rücksendezeile), wohin ein Brief gehört; jeder Ordner hat sein eigenes Posteingangsbuch.
- Behoben: Eingebettete Dateien (ZUGFeRD-/Factur-X-Rechnungen) wurden seit dem Update auf pdf.js 6 nicht mehr erkannt – pdf.js liefert Anhänge jetzt als Liste ohne Inhalt, der Inhalt wird einzeln nachgeladen.

## 2026-10-15

### pdfmy Scan
- **1.6.0:** Signieren mit Windows-Zertifikaten und Signaturkarten, auch qualifiziert (eIDAS-Kennzeichen wird angezeigt). Die PIN fragt Windows selbst ab, vor jeder Signatur erscheint eine Rückfrage von pdfmy Scan. Der Schlüssel verlässt Windows bzw. die Karte nie. Angeboten werden nur Zertifikate für Dokument- oder E-Mail-Signaturen, keine Anmelde-Zertifikate.
- **1.5.2:** Einzug mit dem Windows-Treiber „Samsung Universal Scan Driver“: Meldet der Treiber trotz Papier „Einzug leer“ (0x80210003), probiert pdfmy Scan weitere Einstellungen und scannt danach über den TWAIN-Treiber des Herstellers. Update-Installation robuster: Ist die alte Datei gesperrt oder schreibgeschützt, wird sie umbenannt und ersetzt (vorher „nicht autorisierter Vorgang“).
- **1.5.1:** Einzug an Netzwerkscannern wie dem Samsung C480FW: Liegt Papier im Einzug, wird er benutzt, auch wenn das Gerät ihn nicht ankündigt. pdfmy Scan nimmt sicher den neuen Auftrag statt eines alten und wartet, bis das erste Blatt eingezogen ist.
- **1.5.0:** Meldet PDFMy bei Windows als PDF-Programm an. PDFMy steht dann bei „Öffnen mit“ und unter „Standard-Apps“, und ein Doppelklick auf eine PDF öffnet sie in PDFMy. Die Datei bleibt dabei auf dem Rechner (Übergabe über 127.0.0.1 mit Einmal-Kennwort). Neuer Menüpunkt „PDFMy als Standard für PDFs festlegen …“. Support-Schalter `--register` und `--unregister`.
- **1.4.4:** Netzwerkscanner, die beim Scanauftrag keine Auftragsadresse melden (z. B. Samsung C480FW), funktionieren jetzt: Die Adresse wird aus der Antwort oder dem Gerätestatus gelesen. Schlägt ein Scan fehl, weist PDFMy auf weitere Einträge desselben Geräts in der Scannerliste hin.
- **1.4.3:** Öffnet man die schon installierte Version noch einmal, wird die laufende Datei nicht überschrieben (vorher Meldung „nicht autorisierter Vorgang“).
- **1.4.2:** Updates werden vor dem Start per SHA-256-Prüfsumme geprüft (ISO 27001 A.8.32).
- **1.4.1:** sucht selbst nach Updates (beim Start und alle 6 Stunden) und bietet sie in der Taskleiste mit einem Klick an.
- **1.4.0:** Beidseitig über TWAIN, wenn der WIA-Treiber Duplex ablehnt (Epson DS-730N). Läuft jetzt als 32-Bit-Programm. Support-Schalter `--twain-test`.
- **1.3.5:** Duplex zuerst ohne „Vorderseite zuerst“.
- **1.3.4:** Fehler mitten im Scan behalten die gescannten Seiten. Protokoll auch im Fehlerfall.
- **1.3.3:** Duplex mit Seitenanzahl „alle“ bzw. „2 pro Blatt“.
- **1.3.2:** Rückfallkette für Duplex. Einseitig wieder wie in 1.2.0. Gerät wird nach der Abfrage freigegeben. Kein Glas-Versuch bei reinen Einzugsscannern.
- **1.3.1:** Update über eine laufende Altversion zuverlässig. Eintrag unter „Installierte Apps“ mit Deinstallation. Version in Taskleiste und Tooltip.
- **1.3.0:** Duplex-Erkennung für WIA-Geräte. Leere Rückseiten und Trennblätter werden beim beidseitigen Scan richtig behandelt.

### Browser-Erweiterung „PDFMy – PDFs direkt öffnen“ (Chrome, Edge)
- **1.0.0:** PDFs, die man im Browser anklickt, öffnen sich direkt in PDFMy – statt im Adobe-Acrobat-Viewer oder im eingebauten Viewer. Ohne Upload: Die Datei wird im Browser an PDFMy übergeben. Rechtsklick auf einen Link → „In PDFMy öffnen“. Schalter „automatisch öffnen“ im Symbol, Ziel pdfmy.de oder PDFMy intern. Downloads bleiben Downloads, „Zurück“ zeigt die Original-PDF. Minimale Rechte; der Zugriff auf Webseiten wird erst beim Einschalten erteilt. Download und Anleitung: pdfmy.de/erweiterung.html. Headless-Test mit 15 Fällen.

### PDFMy (Web)
- **Handy-Scan, zweite Stufe:** Die Kamera fordert die höchste Auflösung an (iPhone oft 4K). Wenn kein echtes Foto möglich ist (iPhone im Browser), nimmt PDFMy vier Bilder kurz hintereinander auf, richtet jedes an den Blattkanten aus und rechnet sie zusammen. Gemessen bei Rauschen wie im Halbdunkel: Die Texterkennung liest 80 % statt 15–49 % der Wörter. Verwackelte Einzelbilder werden ausgelassen.
- **Handy-Scan-Qualität deutlich verbessert:** Die Kamera nimmt auf Android ein echtes Foto in voller Sensorauflösung auf (ImageCapture) statt eines Videobilds. Auf dem iPhone gibt es den Knopf „Foto-App“ für volle Auflösung. Die Aufbereitung gleicht Schatten und Lichtverlauf aus, schärft leicht nach und lässt die Schrift nicht mehr „zulaufen“. Die Kompakt-Speicherung rechnet kleine Fotos vor der Schwarz-Weiß-Wandlung weich hoch (glatte statt klumpiger Buchstaben); sehr kleine Fotos werden als Graustufenbild gespeichert. Ergebnis: Absender und Rechnungsnummer werden auch bei Handyfotos richtig gelesen. Scanner-Scans bleiben gestochen scharf. veraPDF: PASS.
- **Suchtreffer in den Seitenvorschauen:** Seiten mit Treffern sind markiert und zeigen die Anzahl. Enter im Suchfeld springt zur nächsten Seite mit Treffer.
- **Eingangsstempel mit Eingangsnummer** (Einstellungen): Beim Ablegen fortlaufende Nummer je Jahr (2026-0001 …), abgestimmt mit dem Team-Buch, als Stempel „EINGANG <Datum> · Nr. …“ auf Seite 1 und als Spalte im Posteingangsbuch.
- **Aufbewahrungsfristen:** Hinweis auf der Startseite, welche Belege die Frist überschritten haben (Buchungsbelege 8, Geschäftsbriefe 6, Bücher 10 Jahre ab Jahresende; Verträge nie automatisch). Filter im Posteingangsbuch; „Verschieben“ legt die Dateien in „_Aufbewahrung abgelaufen“ – es wird nichts gelöscht.
- **Kontoauszug abgleichen:** Im Posteingangsbuch Umsätze aus dem Online-Banking (CAMT-XML oder CSV) einlesen. Offene Rechnungen werden über Betrag und Rechnungsnummer bzw. Empfänger zugeordnet und auf Wunsch als „bezahlt“ markiert. Unsichere Treffer sind mit „prüfen“ gekennzeichnet.
- **Textbausteine für Antwortbriefe:** sieben Vorlagen (Zahlung bestätigen, Widerspruch, Kündigung, Ratenzahlung, Fristverlängerung, Eingang bestätigen, Adressänderung). Datum, Betrag, Rechnungsnummer und Frist werden eingesetzt.
- **Formularfelder erkennen:** „Mehr → Formularfelder erkennen …“ macht aus einem flachen Formular (PDF oder Scan) ein ausfüllbares. PDFMy findet Schreiblinien, Kästen und Ankreuzfelder und benennt sie nach der Beschriftung. Normale Briefe bekommen keine falschen Felder. Startet auch automatisch bei „Formular ausfüllen“, wenn ein PDF keine Felder hat.
- **Barrierefreiheit prüfen:** Prüfbericht zu Tags, Sprache, Titel, lesbarem Text, Alternativtexten, eingebetteten Schriften, Tab-Reihenfolge und Zugriffsrechten. „Barrierefrei speichern“ erzeugt PDF/A + PDF/UA-1.
- **Antwortbrief nach DIN 5008:** „Antworten“ in der Aktionszeile oder „Mehr → Antwortbrief schreiben …“. Die Anschrift des Absenders (aus der Rücksendezeile, auch bei OCR-Lesefehlern), der Betreff mit Bezug („Ihr Schreiben vom … – Rechnung …“), Anrede und Gruß sind vorausgefüllt. Ergebnis ist ein Brief nach Form B für Fensterumschläge, mit Falz- und Lochmarken, als PDF speichern oder in PDFMy öffnen (unterschreiben, signieren, teilen).
- **Briefbogen:** Eigenes Briefpapier (PDF) einmal wählen, danach stehen Antwortbriefe darauf. Ohne Briefbogen schreibt PDFMy einen schlichten Briefkopf aus der eigenen Anschrift.
- **Vorlesen:** Der erkannte Text der Seite wird mit der Sprachausgabe des Geräts vorgelesen, in der erkannten Sprache.
- **Signieren mit Windows-Zertifikat / Signaturkarte** (mit pdfmy Scan ab 1.6.0) im Speichern-Dialog. Geprüft mit pyHanko (intakt, gültig) und veraPDF (PDF/A-2b, PDF/UA-1).
- **Suchen & Schwärzen:** Ein Begriff im Suchfeld, dann „Alle Treffer schwärzen“. Jede Fundstelle wird auf allen Seiten entfernt, auch aus der Textebene.
- **Excel-Export:** Tabellen wie Rechnungspositionen und Kontoauszüge als .xlsx, je Seite ein Blatt, Beträge als echte Zahlen.
- Behoben: Der Passwort-Dialog der digitalen Signatur hatte dieselben internen Namen wie „Unterschrift zeichnen“. Dadurch konnte sich beim Signieren das falsche Fenster öffnen und „Abbrechen“ beim Unterschreiben gestört sein.
- **Digitale Signatur mit eigenem Zertifikat:** Im Speichern-Dialog „Digital signieren“ anhaken und einmal „Zertifikat wählen …“ (.p12/.pfx, z. B. von D-Trust, SwissSign oder ein Windows-Export). Beim Speichern das Passwort eingeben. PDFMy signiert im Browser (CMS/PKCS#7, SHA-256, wie Acrobat); das PDF bleibt PDF/A-2b und PDF/UA-1 (veraPDF: PASS). Die Signatur wurde mit pyHanko geprüft: intakt, gültig, deckt die ganze Datei ab. Das Passwort wird nie gespeichert, Zertifikat und Dokument bleiben auf dem Gerät.
- /mentor entfernt: Es gibt nur noch pdfmy.de.
- **GiroCode lesen:** Steht auf einer Rechnung ein GiroCode (EPC-QR) oder eine Schweizer QR-Rechnung, übernimmt PDFMy IBAN, Betrag und Empfänger exakt aus dem Code statt aus der Texterkennung. Der Hinweis lautet „Zahldaten exakt aus dem GiroCode“.
- **Trennblätter mit QR-Code:** Unter „Mehr → Trennblatt drucken …“ ausdrucken, zwischen die Briefe legen und den ganzen Stapel scannen. PDFMy erkennt die Trennblätter, trennt die Briefe und lässt die Blätter weg.
- **Fristen-Erinnerung:** Die Zahl fälliger Fristen steht im Fenstertitel und, bei installierter App, am App-Symbol. Mit „Erinnern“ auf der Startseite kommt einmal täglich eine Mitteilung, wenn Fristen heute fällig oder überfällig sind.
- **Text ändern:** Neues Werkzeug in der Werkzeugleiste. Ein Klick auf eine Textzeile in einem PDF oder Scan öffnet sie an derselben Stelle und in derselben Größe zum Bearbeiten. Beim Speichern wird der alte Text wirklich entfernt (auch aus der Textebene, wie beim Schwärzen) und durch den neuen ersetzt. Leeren entfernt die Zeile, unverändert verlassen nimmt nichts vor.
- **Texterkennung in 8 Sprachen:** Englische, französische, italienische, spanische, niederländische, polnische und türkische Briefe werden automatisch erkannt und in der passenden Sprache gelesen. Es gibt nichts einzustellen; die Sprachdatei (1–3 MB) lädt nur bei Bedarf und bleibt danach offline verfügbar.
- **E-Mails ablegen:** Gespeicherte E-Mails (.eml aus Outlook im Web/Thunderbird/Apple Mail, .msg aus Outlook) öffnen oder ins Fenster ziehen. PDFMy übernimmt PDF-, Bild- und E-Rechnungs-Anhänge, auch aus weitergeleiteten E-Mails, und lässt Signatur-Logos weg. E-Mails ohne Anhang werden als lesbare Seite übernommen. Alles lokal, ohne Server.
- **Autopilot-Ablage** (einschaltbar in der Einrichtung oder den Einstellungen): Briefe vom Scanner (pdfmy Scan oder überwachter Scan-Ordner) werden ohne Klick abgelegt, wenn Absender (schon einmal abgelegt), Datum und Typ sicher erkannt sind und es keine Dublette ist. 6 Sekunden Countdown mit „Stopp“, jede Änderung an den Briefdaten stoppt ebenfalls. Bei Unsicherheit wartet PDFMy und nennt den Grund.
- **Einrichtung beim ersten Start:** In vier Schritten werden Name/Kürzel, Ablageordner, pdfmy Scan und „PDFs mit PDFMy öffnen“ eingerichtet, mit Häkchen pro erledigtem Schritt. Erneut aufrufbar unter „Mehr → Einrichtung …“.
- **Aktionszeile „Was will dieser Brief?“** über der Seite, z. B. „Rechnung über 1.520,24 EUR von … – zahlbar bis 28.10.2026 – in 13 Tagen“. Farbe nach Dringlichkeit (bald fällig, überfällig, Mahnung), Knöpfe für Überweisen (GiroCode), Frist eintragen, Weiterleiten und Ablegen.
- **Speichern klappt immer:** Dauert das Erstellen länger, als der Browser das Speichern-Fenster erlaubt (große Dokumente), erscheint „Fertig zum Speichern“ statt eines Fehlers.
- **Fotos werden immer zugeschnitten**, auch über „Öffnen“, aus der Galerie oder per Ziehen ins Fenster, wenn das Blatt sichtbar auf einem Untergrund liegt. Echte Scans bleiben unverändert.
- Briefdaten zeigen „werden gerade aus dem Brief gelesen …“, solange die Texterkennung läuft.
- **Bedienung:** Am PC bleibt „Speichern“ bei geöffnetem Dokument immer sichtbar, Nebenfunktionen erscheinen dann nur als Symbol mit Tooltip. Am Handy gibt es unten eine Leiste mit großen Knöpfen für Teilen, Ablegen und Speichern im Daumenbereich.
- Kopfzeile: Knopf **„App herunterladen“** (auf dem Handy „App“). Er erscheint nur, solange PDFMy auf dem Gerät noch nicht als App installiert ist, und installiert mit einem Klick. Auf dem iPhone zeigt er kurz, wie es geht. Nach der Installation verschwindet er.
- „Mehr → Als Standard für PDFs festlegen …“ öffnet die passende Windows-Einstellung. PDFs aus dem Explorer öffnen in der zuletzt genutzten PDFMy-Version (pdfmy.de oder Mentor).
- **Sicherheit (ISO 27001 A.8.8, M4):** PDF-Anzeige auf pdf.js 6.4.299 aktualisiert (vorher 3.11). Damit ist die Lücke CVE-2024-4367 auch im Code geschlossen. Neu: JPEG-2000- und JBIG2-Bilder in PDFs, bessere Darstellung von PDFs ohne eingebettete Schriften. Behoben: Formularfelder erschienen manchmal nicht im Seitenbereich.
- **Handy-Scan: neue Blatterkennung.** Die Ecken werden an den echten Blattkanten ausgerichtet (Kantennachführung mit Geradenausgleich, in voller Auflösung). Das klappt jetzt auch auf hellem oder weißem Tisch, auf Holz, bei Schatten, ungleichmäßigem Licht, schräger Perspektive und wenn ein Daumen eine Ecke verdeckt. Randloser Zuschnitt, Briefe im exakten DIN-A-Format. Fotos aus der Galerie und Aufnahmen per Auslöser werden ebenfalls zugeschnitten.
- Startseite: Hinweis „PDFMy wird ständig weiterentwickelt“ mit Knopf „Herausforderung melden“ (Rückmeldung per E-Mail an den Support).
- Import-Schnittstelle für die Browser-Erweiterung (`postMessage`, nur aus dem eigenen Fenster). Seite „Browser-Erweiterung“ mit Download und Anleitung, Datenschutzerklärung ergänzt.
- Fehlerbericht über das Mailprogramm: Bei der Kürzung bleiben jetzt die neuesten Protokollzeilen erhalten statt der ältesten.
- Banner „Haus iT – Cloud-Kommunikation“ (Haus iT Caller ID für Webex Calling) auf der Startseite. Er ist als Anzeige gekennzeichnet und verlinkt auf www.haus-it.de (neuer Tab).
- **Barrierefreie Oberfläche (WCAG 2.1 AA):** vollständige Tastaturbedienung (Öffnen, Seitenvorschauen, Werkzeuge per Enter/N/Pfeile/Entf), Sprunglink, beschriftete Formulare und Gruppen, Befehlssuche als Combobox, Kontraste im Dunkelmodus, „Bewegung reduzieren“. axe-core: 0 Verstöße. Neue Seite „Erklärung zur Barrierefreiheit“.
- **Barrierefreie PDFs (PDF/UA-1, ISO 14289-1):** Jede PDF/A-Ausgabe ist zugleich PDF/UA-1. Sie hat einen Strukturbaum, Text in Lesereihenfolge, eine Unterschrift mit Alternativtext und als Artefakt gekennzeichnete Seitenelemente. Mit veraPDF geprüft (PASS).
- ISO-Paket: Löschfunktion für lokale Daten, Datenschutzhinweis im Fehlerbericht, Test-Gate und Release-Protokoll beim Veröffentlichen, Nachweisdokument `docs/ISO-Konformitaet.md`
- Problem melden: Fehlerbericht mit Protokoll per E-Mail an den Support. Update-Hinweis für veraltetes pdfmy Scan.
- Versionen immer sichtbar (Statuszeile), „Schließen“ und Logo-Klick führen zur Startseite, Protokoll im Scan-Fenster
- Teilen (WhatsApp, Telegram, Webex, E-Mail; Outlook-Entwurf mit Anhang), Handy-Anpassungen (Android, iPhone), App-Name „PDFMy“
- Handy-Scan mit Live-Kantenerkennung, Auto-Auslöser und Prüfansicht
- Updates automatisch erkennen und „Updates suchen“
- Steuerberater-Export (ZIP mit Belegliste und DATEV-Importdatei)
- Design-System v2 (Lucide-Symbole), Befehlssuche Strg+K, parallele Texterkennung, Stapeltrennung am Inhalt
- Posteingangsbuch mit Status, Zuständig, „Meine Post“ und Weiterleiten
- E-Rechnung (ZUGFeRD/XRechnung), GiroCode, Archivsuche, Dubletten-Warnung, lernende Ablage, Schwärzen-Vorschläge, SHA-256-Prüfsummen
- Pro-Funktionen: Posteingangsbuch und Fristen, Ablegen & nächster, Notizen, Kopf-/Fußzeile, Bates, Lesezeichen, Word-Export, Vergleich, Stapelverarbeitung
- pdfmy.de im Mentor-Design („PDFMy – powered by Mentor Group“)

## 2026-10-14
- Version 1.0/1.1: Scannen, OCR, PDF/A-2b, Briefanalyse, Ablage, pdfmy.de (IONOS), pdfmy Scan 1.0–1.2 (eSCL, WIA)
