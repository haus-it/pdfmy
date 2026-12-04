# Wettbewerb: Elektronisch unterschreiben und Unterschriftsabläufe (Stand 02.12.2026)

**Auftrag:** Mit signrequest.com und weiteren Anbietern vergleichen. Daraus ableiten, wie PDFMy im Produkt und im Vorgehen **besser** wird als die Mitbewerber, nicht nur gleichauf.
**Grundlage:**
- Herstellerseiten, abgerufen am 02.12.2026. Die Quellen stehen in Abschnitt 7.
- Repo-Stand app-v378: `js/sigreq.js`, `js/pdfsign.js`, `js/pdfverify.js`, `tools/eutl.js`, Hilfe-Abschnitt „Unterschreiben und Signieren“.
- `docs/Wettbewerb-2026-11.md`, Abschnitte 3 und 7, und `KONZEPT.md` Abschnitt 4.

**Quellenlage:** Die Preisseiten von SignNow, Zoho Sign, Smallpdf/Sign.com und Dropbox Sign laden ihre Zahlen per Skript nach und waren nicht vollständig lesbar. Adobe-Hilfeseiten lieferten teils einen Fehler. Solche Angaben sind mit **(n. n.)** markiert, das heißt nicht nachgeprüft. Preise können sich ändern, vor einer Veröffentlichung neu prüfen.

**Namensänderung:** Yousign heißt seit Juli 2026 **Youtrust**. Abos und Preise bleiben laut Anbieter gleich. SignRequest wird weiter eigenständig verkauft. Daneben gibt es Box Sign, das aus SignRequest entstanden und in den Box-Tarifen enthalten ist.

---

## 1. Kurzfassung

- **Wo PDFMy schon vorn liegt:**
  - PDFMy ist das einzige Angebot im Vergleich, das Unterschriftsanfragen **ohne Konto, ohne Upload und ohne Mengengrenze** kostenlos ermöglicht.
  - Dazu kommen digitale Signatur (PAdES bis B-LTA) mit eigenem Zertifikat und eine Signaturprüfung gegen die EU-Vertrauensliste, beides im Browser.
  - Gratis-Tarife der anderen: Youtrust 2 Anfragen/Monat, Sign.com etwa 2, Zoho 5, SignRequest 10. DocuSign, Adobe, Skribble (Abo), Dropbox Sign und SignNow haben keinen Gratis-Versand.
  - Massenversand kostet bei allen Aufpreis oder einen Profi-Tarif.
- **Wo die anderen vorn liegen, aus Sicht der Nutzer:**
  1. **Bequemlichkeit für Unterzeichnende:** Link anklicken und fertig, Erinnerungen und Live-Status laufen automatisch.
  2. **Qualifizierte Signatur (QES) und Identprüfung auf Knopfdruck**, gegen Gebühr: DocuSign ab 10 € je Empfänger, Skribble 4–5 € plus 22,50 € einmalige Identifizierung, Youtrust 10–15 €.
  3. **Vertrauensnachweise und Verbreitung:** ISO 27001, SOC 2, BSI C5, Integrationen in Microsoft 365, Salesforce und Teams, Partnerprogramme mit Provision.
- **Was die Lücken unterscheidet:**
  - Punkt 1 lässt sich **ohne Server** deutlich verkleinern. Punkt 2 nur über die eigene Signaturkarte und ab 2027 eventuell über die EUDI-Wallet. Bei Punkt 3 hilft das Vorgehen, nicht der Code.
  - Wo PDFMy **besser** werden kann, ohne die Leitplanken zu verletzen:
    - Rechtssicherheit im Ablauf: Hinweis, wann elektronisch **nicht** reicht.
    - Unterzeichnende in **ihrer eigenen Sprache**, 48 statt 14–44 Sprachen.
    - Prüfbarkeit für jeden: QR-Prüfcode, Signatur prüfen ohne Upload.
    - Zielgruppen, um die sich niemand kümmert: Arbeitsuchende, Vereine, kleine Behörden.

---

## 2. Vergleich der Funktionen

Legende: ✅ vorhanden · 💶 nur in einem bezahlten Tarif oder gegen Aufpreis · ➖ nicht vorhanden · ? nicht gefunden (n. n.)

| Funktion | SignRequest | DocuSign | Acrobat Sign | Youtrust (Yousign) | Skribble | Dropbox Sign | SignNow | Zoho Sign | Smallpdf / Sign.com | iLovePDF | **PDFMy** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Andere unterschreiben lassen | ✅ (10/Monat gratis) | 💶 | 💶 (mehrere Unterzeichner ab Pro) | ✅ (2/Monat gratis) | 💶 bzw. pro Signatur | 💶 | 💶 | ✅ (5/Monat gratis) | ✅ (etwa 2 gratis, n. n.) | ✅ („begrenzt“ gratis) | **✅ unbegrenzt, per E-Mail oder Messenger** |
| Reihenfolge | 💶 | ✅ | ✅ | ✅ | ? | ? | ✅ | ✅ | ✅ | ✅ | **✅ nacheinander und gleichzeitig in Stufen** |
| Erinnerungen | 💶 automatisch | ✅ automatisch | ✅ | ✅ automatisch | 💶 ab Team | ✅ automatisch | ✅ | ✅ | ✅ automatisch | 💶 | ✅ per Klick, Kalender-Erinnerungen (.ics) für Absender und Unterzeichner, Vorschlag für den nächsten Schritt; **nicht vollautomatisch** (es gibt keinen Server) |
| Prüfprotokoll | ✅ mit Hash | ✅ Abschlusszertifikat | ✅ | ✅ Beweisarchiv | ✅ | ✅ | ✅ (IP, Zeit) | ✅ | ✅ | 💶 mit QR-Prüfcode | **✅ SHA-256 je Fassung, versiegelt mit PAdES oder Zeitstempel, als PDF/A** |
| Vorlagen | 💶 5 / unbegrenzt | ✅ | 💶 ab Pro | 💶 1 / unbegrenzt | ? | ✅ | ✅ | 💶 unbegrenzt ab Professional | ✅ teilbar | 💶 | ✅ (teilen im Team: Abschnitt 5, P8) |
| Feldarten | ? | viele | viele | ? | ? | 7 inkl. Auswahlliste und Optionsfeld | viele | viele | ? | 7 inkl. Firmenstempel | 6 (Unterschrift, Kürzel, Datum, Name, Text, Ankreuzfeld); **es fehlen Auswahlliste, Optionsfeld, bedingte und geprüfte Felder** |
| Massenversand | 💶 Business + Aufpreis | 💶 ab Business Pro | 💶 | 💶 1 bzw. 10 pro Monat | 💶 ab Team | ✅ | 💶 | 💶 Enterprise | ? | 💶 | **✅ unbegrenzt (CSV, Outlook-Liste)** |
| Unterzeichner bringt Anlagen bei | ? | ✅ | ✅ | ? | ? | ? | ? | ? | ? | ? | ✅ |
| Zahlung anfordern | ➖ | 💶 Karte | ? | ➖ | ➖ | ➖ | 💶 | ✅ | ? | ➖ | ✅ GiroCode (bewusst keine Karte) |
| Vor Ort am Gerät unterschreiben | ? | ✅ | ✅ | ? | ? | ? | ✅ | ✅ | ? | ? | ✅ mit PIN |
| Zugangscode / SMS | 💶 SMS gegen Aufpreis | 💶 SMS ab 0,36 € | 💶 | 💶 SMS ab Plus | 💶 | 💶 SMS | 💶 Enterprise | 💶 Credits | ✅ Code per E-Mail | 💶 SMS (wird dadurch FES) | ✅ AES-256-Code, über einen zweiten Weg mitgeteilt |
| Identprüfung (Ausweis, Video, Bank) | ? | 💶 ab 2,40 € | 💶 nur Unternehmenslizenz | 💶 Zusatzpaket | 💶 22,50 € einmalig, 5 Jahre | 💶 nur Premium-API | ➖ | 💶 Credits | ? | ➖ | ➖ **bewusst nicht** (bräuchte Server und Dienst, L2/L3) |
| EES / FES / QES | ? | EES, FES, QES (QES ab 10 €/Empfänger) | EES, FES, QES (über 200 Anbieter) | EES; FES mit SMS; QES 10–15 € | EES 1 €, FES 3 €, QES 4–5 € | EES; FES/QES nur Premium-API | „konform“ (keine Stufe genannt) | EES, FES, QES | „konform“ | EES, FES mit SMS | EES (gezeichnet); FES mit eigenem Zertifikat; **QES mit eigener Signaturkarte** (Windows, pdfmy Scan); kein Fernsignatur-Dienst |
| Signaturen prüfen (EU-Vertrauensliste) | ➖ | ? | ✅ Acrobat (EUTL/AATL) | „Verify“ (Cloud) | ✅ Validator (Upload) | ➖ | ➖ | ? | ➖ | ➖ | **✅ im Browser, mit Art nach eIDAS und Schriftform-Hinweis** |
| Live-Status beim Absender | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ➖ Stand reist in der PDF mit, Lesebestätigung nur auf Wunsch der Empfänger (**kein Tracking**) |

## 3. Vergleich von Preisen, Datenschutz und Zugang

| | SignRequest | DocuSign | Acrobat Sign | Youtrust | Skribble | Dropbox Sign | SignNow | Zoho Sign | Smallpdf / Sign.com | iLovePDF | **PDFMy** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Einstiegspreis | 9 €/Nutzer/Monat | 10 €/Monat (5 Umschläge) | Acrobat Standard 17,99 €/Monat | 9 €/Monat | 0 € + pro Signatur; Team 23 € | 15 $/Monat | 8 $/Monat (jährlich), Einladungen gedeckelt | ? (Gratis-Tarif vorhanden) | ? | 5 €/Monat (jährlich) | **0 €** |
| Testphase | 14 Tage | 30 Tage | ja (Dauer ?) | 14 Tage | 14 Tage | 30 Tage | 7 Tage | 14 Tage | 7 Tage (n. n.) | – | **keine nötig, dauerhaft kostenlos** |
| Dokument auf dem Server des Anbieters | ja (AWS, Region ?) | ja (EU-Region wählbar) | ja (Frankfurt, Dublin, Amsterdam) | ja (Frankreich) | ja (DE/CH) | ja (USA; EU nur Premium, n. n.) | ja (USA) | ja (EU über zoho.eu) | ja (Standort ?, Löschung nach 1 Std.) | ja (EWR; signierte Dateien 5 Jahre) | **nein, nie** |
| Nachweise | ISO 27001 | ISO 27001, SOC 1/2, C5, QTSP | ISO 27001, SOC 2, C5 | QTSP (Frankreich) | ISO 9001/27001 | ISO 27001, SOC 2 | SOC 2, HIPAA | ISO 27001/27017/27018/27701, SOC 2 | ISO 27001 | ISO 27001 | offener Quellcode, CSP, offline lauffähig, Prüfsummen gegen GitHub, `docs/ISO-Konformitaet.md` (**keine Zertifizierung**) |
| Absender ohne Konto | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ nur Selbst-Unterschrift | ? | **✅** |
| Unterzeichner ohne Konto | ✅ | ✅ | ✅ (n. n.) | ? | ✅ | ✅ | ? | ✅ | ? | ? | **✅, auch in Acrobat Reader oder Vorschau** |
| Handy | ? | Apps | Apps | ? | ? | Apps | ? | Apps | Apps | Apps | Browser und installierbare App (PWA), Teilen-Ziel unter Android; Store-Apps vorbereitet (GF offen) |
| Sprachen | 15–17 | 44 (Unterschreiben) / 14 (Versenden) | ? | 5 (Website) | 4 | 22 | ? | 16–22, **je Empfänger wählbar** | ~23 | ~25 | **48**, inkl. Arabisch, Persisch, Paschtu, Kurdisch, Tigrinya; heute in der Sprache des Absenders, nicht je Empfänger |
| Gemeinnützige | ? | Rabatt über Goodstack (~30 %), seit 05/2025 nicht mehr bei TechSoup | Acrobat Pro für e.V. 17,99 €/Jahr, seit 11/2024 nicht mehr bei TechSoup | ? | 10 % auf Anfrage | ? | 40 % über TechSoup | bis 50 % Credits | Bildung gratis (n. n.) | Bildung 1 Jahr gratis | **0 €, dazu Vereinsfunktionen** (Kassenbericht, Versammlung, SEPA) |
| Behörden | ? | FedRAMP (USA) | Sign for Government (USA) | ? | Praxisbericht Stadt Zug | ? | ? | ? | ? | ? | Unterlagen für Behörden (app-v263), Selbstbetrieb mit signierten Updates |
| Partner/Affiliate | ? | PartnerStack (Provision ?) | ? | Affiliate bis 100 €/Abo, über 300 ISV-Partner | Partnerformular | ? | 30–50 $ bzw. 15 % wiederkehrend | 15 % im 1. Jahr | ? | ? | „PDFMy weiterempfehlen“, keine Provision |
| Integrationen | Box | sehr viele | Microsoft 365, Salesforce u. a. | Zapier, HubSpot, Salesforce, API | Teams, Word, SharePoint, Power Automate | Dropbox, Word, Salesforce, Slack | API | Zoho-Welt, API | – | API | Outlook-Entwurf über pdfmy Scan, Teilen-Menü, Office-Programme, Ordnerüberwachung; **keine API** (bewusst, kein Server) |

### Kostenlose und quelloffene Alternativen

| | Gratis-Grenze | Upload/Server | Konto | Signaturstufe |
|---|---|---|---|---|
| Documenso | Cloud 5 Dokumente/Monat (n. n.), Selbstbetrieb AGPL | ja | ja | EES/FES |
| DocuSeal | Cloud 10/Monat (n. n.), Selbstbetrieb AGPL | ja | ja | EES/FES |
| OpenSign | Cloud gratis (Grenze widersprüchlich), Selbstbetrieb AGPL | ja | ja | EES/FES |
| LibreSign (Nextcloud) | Selbstbetrieb | eigener Server | ja | Zertifikat |
| PDF24 online | keine Grenze, Werbung | ja | nein | EES |
| Acrobat online „Ausfüllen & unterschreiben“ | ohne Konto 1 Vorgang | ja | für mehr ja | EES |
| Apple Vorschau, Okular | keine | nein (lokal) | nein | EES bzw. Okular nur PKCS#7, kein PAdES |

**Ergebnis:** Kein anderes Werkzeug verbindet die fünf Punkte „kein Konto, kein Upload, PAdES, Anfrage an andere ohne Server und Prüfung gegen die EU-Vertrauensliste“.

---

## 4. Ehrlicher Abgleich: Was PDFMy nicht kann und warum

| Lücke | Warum | Ist sie zu schließen? |
|---|---|---|
| Live-Status und vollautomatische Erinnerungen | ohne Server weiß PDFMy nichts, solange keine Fassung zurückkommt | nein. Bleibt als **Vorteil** („kein Tracking-Pixel“) in der Hilfe stehen. Die Kalender-Erinnerungen gibt es schon |
| Versand durch den Anbieter | der Nutzer sendet aus dem eigenen Postfach | Vorteil: keine Phishing-verdächtigen Absender wie „DocuSign <dse@…>“, weniger Spam-Probleme. Wird bisher nicht beworben |
| QES per Fernsignatur auf Knopfdruck | braucht einen Vertrauensdiensteanbieter mit Konto und Kosten (L2/L3) | nur als **Wegweiser**. EUDI-Wallet ab 2027 beobachten (P6) |
| Identprüfung (Video, Ausweis, Bank) | Dienst und Server nötig (L2/L3) | nein. Ersatz: Zugangscode über einen zweiten Weg, eigenes Zertifikat, Vor-Ort-Modus |
| Zertifizierungen (ISO 27001, SOC 2, C5) | PDFMy betreibt keine Datenverarbeitung beim Anbieter | Gegenargument „nichts zu zertifizieren, weil nichts übertragen wird“. Zusätzlich ein unabhängiger Prüfbericht (V6) |
| API und Integrationen (Salesforce, Teams) | kein Server | nur lokale bzw. statische Wege (P9) |
| Store-Apps für iOS und Android | Konten und Freigaben bei den Stores | GF-Entscheidung offen (`docs/Store-Einreichung.md`) |

---

## 5. Produkt: priorisierte Verbesserungen

Aufwand: S = bis 1 Tag, M = einige Tage, L = mehr als eine Woche. L1–L7 sind die Leitplanken aus `KONZEPT.md` Abschnitt 4.

| Rang | Vorschlag | Warum besser als die Mitbewerber | Aufwand | Leitplanken |
|---|---|---|---|---|
| **P1** | **Schriftform-Wächter:** Erkennt PDFMy beim Senden oder Unterschreiben einen Dokumenttyp, für den eine elektronische Unterschrift nicht reicht, kommt ein klarer Hinweis mit einem Vorschlag. Beispiele: Kündigung oder Aufhebung eines Arbeitsverhältnisses (§ 623 BGB, elektronisch ausgeschlossen), Zeugnis (§ 630 BGB), Bürgschaft (§ 766 BGB), Verbraucherdarlehen. Für Fälle, die eine QES brauchen (Befristung nach § 14 Abs. 4 TzBfG, Schriftformersatz nach § 3a VwVfG), heißt es „nur mit QES“. Vorschläge: „ausdrucken und von Hand unterschreiben“ oder „mit QES-Karte signieren“. Grundlage sind Regeln auf der vorhandenen Brieferkennung (`docdetect.js`). | Die Anbieter werben mit „rechtsgültig“ und überlassen die Formfrage dem Nutzer. Gerade Arbeitsuchende und Vereine unterschreiben dann unwirksam. Keiner der Mitbewerber warnt im Ablauf (n. n. für alle Tarife). | M | L1–L3 gewahrt (Regeln lokal). L4: ein Hinweis, kein Zwang. **Auflage:** „Hinweis, keine Rechtsberatung“; Regeln mit Quelle in Tests; vor Freigabe juristisch gegenlesen lassen (GF) |
| **P2** | **Sprache je Unterzeichner:** Im Dialog wählt man die Sprache je Person (Vorschlag aus der Browsersprache bei Rückläufern). Anfrage-E-Mail, Leiste, „Hier unterschreiben“ und Erinnerung erscheinen in deren Sprache. Das Prüfprotokoll bleibt zusätzlich in der Sprache des Absenders. | 48 Sprachen statt 4–44. Zoho kann das je Empfänger, aber in weniger Sprachen. Jobcenter und Bildungsträger erreichen ihre Kundschaft auf Arabisch, Dari oder Tigrinya. | S–M | gewahrt (vorhandene Wörterbücher) |
| **P3** | **Erster Kontakt für Unterzeichnende glätten:** Die Anfrage-E-Mail nennt schon drei Schritte (`sigreq.js:260`), Schritt 1 ist aber „PDF ins Fenster ziehen“. Am Handy geht Ziehen nicht. Ergänzen: Ein Link `pdfmy.de/#unterschreiben`, der gleich „PDF aus der E-Mail öffnen“ zeigt. Ein eigener Schritt fürs Handy („Anhang antippen → Teilen → PDFMy“ bzw. „Öffnen mit“). Eine kurze Seite „Sie sollen etwas unterschreiben?“ in allen Sprachen. **Vorher messen:** fünf Personen ohne PDFMy-Kenntnis (Handy und PC) eine Anfrage unterschreiben lassen, Zeit und Abbrüche festhalten. | Bei den Mitbewerbern genügt ein Klick auf den Link. Das ist ihr größter Vorteil. Ohne Server bleibt ein Anhang, der aber so einfach wie möglich werden muss. | S | gewahrt. Der #-Teil wird nie übertragen |
| **P4** | **QR-Prüfcode auf dem Prüfprotokoll:** Der QR-Code enthält `pdfmy.de/#pruefen=<SHA-256>`. Beim Scannen öffnet sich PDFMy, man wählt die Datei, und PDFMy vergleicht lokal. Auf Papier steht zusätzlich die Prüfsumme. | iLovePDF hat einen QR-Prüfcode, dort prüft aber der Server des Anbieters. Bei PDFMy kann jeder ohne Upload prüfen, auch eine ausgedruckte Fassung. | S | gewahrt. Nichts wird übertragen, kein Skript in der PDF (L6) |
| **P5** | **Felder vervollständigen:** Auswahlliste und Optionsfeld als Feldarten. Formatprüfung (E-Mail, IBAN, PLZ, Datum) aus `formcalc.js`. Bedingte Felder („nur wenn angehakt“), die in PDFMy ausgewertet werden. | Gleichstand mit Dropbox Sign und DocuSign bei den Feldern. Dazu ein Vorteil: Eingaben werden geprüft, bevor die Datei zurückgeht. | M | gewahrt. L6: keine Skripte in der PDF, Auswertung nur in PDFMy |
| **P6** | **QES-Wegweiser jetzt, EUDI-Wallet später:** (a) In der Hilfe und auf einer Werkzeugseite ehrlich erklären, wie man in PDFMy eine QES mit der eigenen Signaturkarte erstellt, wann man sie braucht und welche Fernsignatur-Anbieter es gibt. Dazu: dort wird hochgeladen und bezahlt (sign-me etwa 1,40–1,75 € je Signatur, n. n.; Skribble 4–5 €). (b) Die deutsche Wallet „d-you“ startet am 02.01.2027 ohne QES, diese soll im Laufe von 2027 kommen. Nach eIDAS 2.0 muss die QES für nicht-berufliche Zwecke kostenlos sein. **Beobachten, und prototypisch anbinden, sobald eine lokale QES oder OpenID4VP ohne eigenen Server als Relying Party möglich ist.** (c) Fernsignatur über die CSC-API direkt aus dem Browser: Derzeit dokumentiert kein Anbieter das für Privatpersonen (CORS, öffentliche Clients). Nicht verfolgen. | Mit einer kostenlosen Wallet-QES ohne Konto bei PDFMy würde PDFMy die QES-Preise von DocuSign, Youtrust und Skribble (4–15 €) auf 0 € drücken. | (a) S, (b) M–L ab 2027 | (a) gewahrt. (b) nur, wenn die Wallet auf dem Gerät signiert oder ausschließlich den Hash erhält und kein eigener Server nötig ist. Sonst nach L2 nicht bauen; **GF-Entscheidung** wie bei der Fernsignatur (KONZEPT 22.10.2026 (3)) |
| **P7** | **Werkzeugseiten für Suchmaschinen:** „PDF zur Unterschrift senden“, „Unterschrift anfordern ohne Konto“, „PDF-Signatur prüfen (EU-Vertrauensliste)“, „Mehrere Personen unterschreiben lassen“. Heute gibt es nur `pdf-unterschreiben`, `tools/site/werkzeuge.json`. | Die Mitbewerber haben Hunderte solcher Seiten (SignNow `/features/…`). PDFMy wird bei diesen Suchanfragen bisher nicht gefunden. | S | gewahrt (statische Seiten, 40+ Sprachen wie bisher) |
| **P8** | **Vorlagen teilen:** Unterschriftsvorlage (Personenrollen, Felder, Text) als Datei exportieren und importieren, etwa für einen Vereinsvorstand oder ein Team-Laufwerk. Vorher prüfen, ob das schon geht. | Sign.com und Dropbox Sign können Vorlagen teilen, aber nur im Konto. Bei PDFMy reicht eine Datei. | S | gewahrt |
| **P9** | **Integrationen ohne Server prüfen:** (a) Outlook-Add-in als statische Seite von pdfmy.de: Anhang „Mit PDFMy unterschreiben“. Das Dokument bleibt lokal, der Add-in-Code kommt nur von pdfmy.de. (b) Teams über das vorhandene Teilen-Menü. (c) Nextcloud über den synchronisierten Ordner (geht schon). | Skribble und DocuSign stecken in Teams und Outlook. Wer dort arbeitet, kommt sonst nicht auf PDFMy. | (a) M–L | (a) nur gewahrt, wenn Office.js den Anhang lokal übergibt (prüfen). AppSource braucht ein Microsoft-Konto: **GF-Entscheidung**. (b, c) gewahrt |
| **P10** | **Interoperabilität belegen:** Signierte und versiegelte PDFs aus dem Unterschriftsablauf in Acrobat Reader, Foxit und mit dem EU-DSS-Validator (lokal, als Testwerkzeug) prüfen. Ergebnis mit Bildschirmfotos in der Hilfe. | Für Behörden zählt, dass „gültig“ auch in Acrobat erscheint. Offen seit `Wettbewerb-2026-11.md`, „Begleitend“. | S | gewahrt (nur Test) |
| **P11** ✅ app-v381 | **Handy als Zeichenfläche** ohne Cloud (Apple Vorschau kann das über iCloud). Weg ohne Server: Auf dem Handy pdfmy.de öffnen, zeichnen, die Unterschrift als QR-Code anzeigen (Vektor, komprimiert). Die Webcam des PCs liest den Code. | Bequemer für PC-Nutzer ohne Touchscreen. Niedriger Nutzen, weil man die Unterschrift auch am Handy direkt in PDFMy setzen kann. | M | gewahrt (kein Signalserver). **Niedrige Priorität** |

**Bewusst nicht bauen (verletzt Leitplanken):** Versand durch einen PDFMy-Server, Live-Tracking oder Lese-Pixel, SMS-Versand durch PDFMy, Video- und Ausweis-Ident, Kartenzahlung, Webformulare mit Server, Konto mit Dokumentablage, öffentliche API, Cloud-KI zur Vertragsprüfung.

---

## 6. Vorgehen und Marketing: priorisierte Verbesserungen

| Rang | Vorschlag | Warum | Aufwand | Leitplanken / Entscheidung |
|---|---|---|---|---|
| **V1** | **Sachlicher Vergleich auf pdfmy.de:** Was kostet es, andere unterschreiben zu lassen? Mit Stand-Datum und Quellen, ohne Logos. Kernaussagen: 0 € statt 10–42 € im Monat, kein Konto, kein Upload, kein Limit. Massenversand gratis statt nur im Business-Tarif. | Die Gratis-Grenzen der Mitbewerber (2–10 Anfragen/Monat) sind der stärkste Hebel. Vergleichende Werbung ist erlaubt, wenn sie sachlich und nachprüfbar ist (§ 6 UWG). | S | gewahrt. **Vor Veröffentlichung GF-Freigabe**, Preise quartalsweise neu prüfen |
| **V2** | **„Aus Ihrem eigenen Postfach“ als Vertrauensargument:** In der Hilfe und auf der Werkzeugseite: Die Anfrage kommt von einer bekannten Adresse, nicht von einem Signaturdienst. Das sieht nicht nach Phishing aus und landet seltener im Spam. Dazu ein Hilfekasten: „So erkennen Sie eine echte Anfrage“. | Gefälschte DocuSign-Mails sind ein bekanntes Phishing-Muster. Adobe und DocuSign haben Hilfeseiten zu verlorenen Benachrichtigungen. | S | gewahrt |
| **V3** | **Vereine:** In der laufenden Vereinsansprache (`werbung/vereine/`) den Unterschriftsablauf hervorheben: Vorstandsbeschlüsse im Umlauf, Aufwandsvereinbarungen, Mitgliedsanträge, jeweils mit „gleichzeitig unterschreiben“. Vergleich: Adobe bietet e.V. Acrobat Pro für 17,99 €/Jahr, DocuSign ~30 % Rabatt, Skribble 10 %. PDFMy kostet nichts und kann zusätzlich Kassenbericht, Versammlung und SEPA. Über Landessportbünde, DSEE und Ehrenamtsportale der Länder verbreiten. | Adobe ist für Vereine sehr günstig und daher der eigentliche Gegner. Deshalb die Vereinsfunktionen betonen, die Adobe nicht hat. | S | gewahrt. Versand nur mit Freigabe |
| **V4** | **Behörden:** Ein Merkblatt „Unterschriftsabläufe ohne Cloud“ für Kommunen: Was geht mit EES/FES, wann braucht es eine QES oder ein Siegel (§ 3a VwVfG, § 9a OZG), Selbstbetrieb mit signierten Updates, BITV-Stand. **Einen Praxisbericht gewinnen** (Vorbild: Skribble und Stadt Zug), zum Beispiel aus der Städte-Aktion vom 29.11.2026. | Behörden kaufen nach Referenzen und Nachweisen, nicht nach Funktionslisten. | S–M | gewahrt. Veröffentlichung eines Praxisberichts nur mit Zustimmung der Behörde und GF-Freigabe |
| **V5** | **Jobcenter und Arbeitsuchende:** Das Merkblatt (47 Sprachen, app-v378) um „Unterlagen unterschreiben und zurücksenden“ ergänzen, zusammen mit P1 (welche Erklärungen elektronisch reichen) und P2 (Sprache je Person). | Kein Mitbewerber spricht diese Zielgruppe an. Die Kombination aus Sprache, kostenlos und ohne Konto hat nur PDFMy. | S | gewahrt |
| **V6** | **Vertrauensnachweis statt Zertifikat:** Einen unabhängigen Sicherheits- und Code-Prüfbericht beauftragen und veröffentlichen (seit `Wettbewerb-2026-11.md` offen). Auf der Datenschutzseite gegenüberstellen: „ISO 27001 sichert die Server der Anbieter, die Ihre Dokumente haben. PDFMy hat Ihre Dokumente nie.“ | Behörden und Firmen fragen nach Nachweisen. Mitbewerber führen ISO 27001, SOC 2 und C5 an. | M (extern) | gewahrt. **Kosten: GF-Entscheidung** |
| **V7** | **Multiplikatoren statt Provision:** Ein Partner-Paket (Flyer, Schulungsfolien, Musteranleitung in mehreren Sprachen) für Bildungsträger, Steuerberater, Vereinsverbände und Schuldnerberatungen. Wer mitmacht, steht auf Wunsch auf einer statischen Seite „Wer PDFMy empfiehlt“. | Mitbewerber zahlen 15 % bzw. bis 100 € Provision. PDFMy hat nichts zu verteilen, kann aber Arbeit abnehmen. | S–M | gewahrt (keine Verfolgung von Empfehlungen, § 25 TDDDG wie app-v232) |
| **V8** | **Keine Testphase, sondern „für immer kostenlos“ belegen:** Auf der Website Lizenz, Finanzierung (Mentor GmbH, eigene Angebote) und Open-Source-Code nennen. So entsteht nicht der Eindruck „gratis, also gibt es einen Haken“. | Die Testphasen der anderen (7–30 Tage) enden im Abo. Nutzer beklagen Preiserhöhungen und Verlängerungen (DocuSign-Community, Trustpilot). | S | gewahrt |
| **V9** | **Mitbewerber vierteljährlich beobachten:** Preise, Gratis-Grenzen, Wallet-Stand. Nächster Termin März 2027, dann QES in der EUDI-Wallet nachsehen. | Die Preise ändern sich schnell. Yousign hat 2026 den Namen gewechselt. | S | gewahrt |

---

## 7. Quellen (abgerufen 02.12.2026)

**SignRequest / Box:** https://signrequest.com/en/plans · https://signrequest.com/nl/veilighed · https://www.box.com/sign
**DocuSign:**
- https://ecom.docusign.com/plans-and-pricing/esignature
- https://www.docusign.com/blog/docusign-esignature-free-trial-faqs
- https://www.docusign.com/de-de/vertrauen/compliance
- https://www.docusign.com/content/data-residency
- https://www.docusign.com/learn/global
- https://www.docusign.com/sites/default/files/resource_event_files/docusign_esignature_datasheet.pdf
- https://www.docusign.com/solutions/industries/nonprofit
- https://support.techsoup.org/hc/en-us/articles/47887647134619
- https://www.docusign.com/trust/safety-alerts
- https://community.docusign.com/esignature-111/signers-are-not-receiving-the-docusign-email-21751

**Adobe:**
- https://www.adobe.com/de/acrobat/pricing/business.html
- https://helpx.adobe.com/sign/web/system-level-resources/transaction-limits.html (nur Suchauszug)
- https://www.adobe.com/acrobat/business/compliance/eidas.html
- https://helpx.adobe.com/sign/using/adobesign-authentication-government-id.html
- https://helpx.adobe.com/sign/using/adobesign-data-centers.html
- https://www.adobe.com/de/nonprofits/acrobat.html
- https://helpx.adobe.com/document-cloud/faq/free-online-pdf.html
- https://helpx.adobe.com/au/sign/web/kb/users-dont-receive-notification-emails.html

**Youtrust (Yousign):** https://youtrust.com/yousign-becomes-youtrust · https://youtrust.com/de-de/preise · https://youtrust.com/de-de/sicherheit · https://youtrust.com/fr-fr/programme-affiliation · https://youtrust.com/partners · https://youtrust.com/integrations/zapier
**Skribble:** https://www.skribble.com/de-de/preise/ · https://www.skribble.com/en-eu/faqs/ · https://www.skribble.com/en-eu/certified/ · https://www.skribble.com/de-de/sicherheit/ · https://ms-teams.skribble.com/ · https://www.skribble.com/de-de/blog/e-signatur-behoerden-stadt-zug/
**Dropbox Sign:** https://sign.dropbox.com/products/dropbox-sign/pricing · https://sign.dropbox.com/features · https://help.dropbox.com/plans/dropbox-sign-and-eid · https://help.dropbox.com/share/do-signers-need-a-dropbox-sign-account · https://trust.dropbox.com/
**SignNow:** https://www.signnow.com/blog/signnow-pricing/ · https://www.signnow.com/security · https://airslate.com/affiliate-program · https://blog.techsoup.org/posts/speed-up-the-digital-signature-process-with-signnow-for-nonprofits
**Zoho Sign:** https://www.zoho.com/sign/pricing.html · https://www.zoho.com/sign/security.html · https://help.zoho.com/portal/en/kb/zoho-sign/faqs/general-faqs/articles/zoho-sign-faqs · https://www.zoho.eu/sign/features-and-benefits/vernacular-signing.html · https://www.zoho.com/nonprofits · https://zoho.com/affiliate
**Smallpdf / Sign.com:** https://smallpdf.com/sign-pdf · https://sign.com/ · https://sign.com/pricing
**iLovePDF:** https://www.ilovepdf.com/pricing · https://www.ilovepdf.com/sign-pdf · https://www.ilovepdf.com/help/security
**Kostenlose Alternativen:**
- https://documenso.com/self-hosted
- https://www.docuseal.com/on-premises
- https://apps.nextcloud.com/apps/libresign
- https://tools.pdf24.org/sign-pdf
- https://support.apple.com/de-de/guide/preview/prvw35725/mac
- https://bugs.kde.org/show_bug.cgi?id=496604
- Sekundärquellen zu Gratis-Grenzen: https://dev.to/beton/documenso-pricing-teardown-2026-3ic6 · https://verdocs.com/blog/opensign-pricing

**QES, EUDI-Wallet und CSC-API:**
- https://eudi-wallet.gov.de/en/app
- https://bmi.usercontent.opencode.de/eudi-wallet/eidas-2.0-architekturkonzept/content/upcoming-features/qes/
- https://eu-digital-identity-wallet.github.io/eudi-doc-architecture-and-reference-framework/1.4.0/annexes/annex-4/annex-4.12-local-qes-creating-a-signature.pdf
- https://cloudsignatureconsortium.org/wp-content/uploads/2025/11/csc-api.pdf
- https://www.d-trust.net/en/support/sign-me
- sign-me-Preise aus einer Sekundärquelle: https://meetergo.com/blog/qualifizierte-elektronische-signatur-anbieter
- Behörden: https://www.ekom21.de/infocenter/mediathek/broschueren/siegel-und-signaturdienste.pdf

**Rechtsnormen zu P1** (vor Umsetzung gegenlesen lassen): §§ 126, 126a, 623, 630, 766 BGB · § 14 Abs. 4 TzBfG · § 3a VwVfG · § 9a OZG · Art. 3, 25 eIDAS-VO · Art. 5a Abs. 4 lit. e VO (EU) 2024/1183.
