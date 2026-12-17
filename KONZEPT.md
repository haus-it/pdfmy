# mentor PDF – Konzept & Wettbewerbsvergleich

**Ziel:** Eingehende Briefe einscannen, als durchsuchbares PDF ablegen und bei Bedarf bearbeiten.
Das Tool soll schnell, kostenlos und DSGVO-konform sein: Keine Datei verlässt den Rechner.

## 1. Was der Markt kann (Stand 2026, qualitativ)

| Funktion | Adobe Acrobat Pro | Foxit PDF Editor | ABBYY FineReader PDF | PDF-XChange Editor | NAPS2 (Open Source) | Smallpdf / iLovePDF (Cloud) | **mentor PDF** |
|---|---|---|---|---|---|---|---|
| Scannen direkt vom Gerät (TWAIN/WIA) | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ über `scan.ps1` (WIA) + Scan-Ordner |
| Scan-Optimierung (Kontrast, S/W) | ✅ | ✅ | ✅✅ | ✅ | ✅ | teilweise | ✅ |
| OCR → durchsuchbares PDF | ✅ | ✅ | ✅✅ (Referenz) | ✅ | ✅ | ✅ (Upload!) | ✅ (Tesseract, lokal) |
| Text im PDF frei editieren | ✅✅ | ✅✅ | ✅ | ✅ | ❌ | eingeschränkt | ➖ (Textfelder / Abdecken) |
| Kommentieren, Markieren | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ |
| Echtes Schwärzen (Redaction) | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ (Seite wird gerastert) |
| Unterschrift | ✅ (+ Sign-Workflow) | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ (gezeichnet) |
| Seiten sortieren, drehen, löschen, mergen | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| KI-Assistent / Zusammenfassung | ✅ (Aufpreis) | ✅ | ❌ | ❌ | ❌ | ✅ | ➖ (Stufe 3) |
| **Brief erkennen: Absender, Datum, Betreff, Typ** | ❌ | ❌ | teilweise | ❌ | ❌ | ❌ | ✅ |
| **Automatischer Dateiname** (`Datum_Typ_Absender_Betreff`) | ❌ | ❌ | ❌ | ❌ | Platzhalter | ❌ | ✅ |
| Datenverarbeitung | lokal + Adobe Cloud | lokal + Cloud | lokal | lokal | lokal | **Cloud** | **nur lokal** |
| Kosten | Abo pro Nutzer | Abo / Kauf | Abo / Kauf | Lizenz pro Nutzer | kostenlos | Abo | kostenlos (eigen) |

### Erkenntnisse
- **Acrobat** kann alles, ist aber für „Brief scannen und ablegen" überdimensioniert und kostet pro Arbeitsplatz ein Abo.
- **ABBYY** hat die beste OCR. **NAPS2** zeigt, dass Scannen plus OCR auch kostenlos gut funktioniert.
- **Cloud-Tools** scheiden für Geschäftspost aus, weil Briefe personenbezogene Daten enthalten und hochgeladen würden.
- **Lücke im Markt:** Keines der Tools versteht, *was* ein Brief ist. Datum, Absender, Betreff und Dokumenttyp tippt man überall von Hand ab, um die Datei sinnvoll zu benennen. Genau das automatisieren wir.

## 1b. Öffentliche Web-Version pdfmy.de – Wettbewerb online (Stand 22.10.2026)

| | Smallpdf | iLovePDF | PDF24 Tools (online) | Adobe Acrobat online | Sejda | **pdfmy.de** |
|---|---|---|---|---|---|---|
| Dateien werden hochgeladen | ja | ja | ja | ja | ja | **nein, alles im Browser** |
| Kostenlos-Limits | wenige Aufgaben/Tag | Größen-/Stapel-Limits | kaum | Anmeldung nötig | 3 Aufgaben/Std., Größen-Limit | **keine** |
| Anmeldung / Werbung | Upsell | Werbung, Upsell | Werbung | Konto | Upsell | **keine** |
| Bedienkonzept | ein Werkzeug pro Seite: hochladen → warten → herunterladen | dito | dito | dito | dito | **ein Arbeitsplatz**: alles an derselben Datei, ohne Neu-Hochladen |
| OCR | Pro | Premium | ja | Pro | begrenzt | **ja, unbegrenzt, über 40 Sprachen** (auch Arabisch, Hebräisch, Chinesisch, Japanisch, Koreanisch) |
| Scan-Aufbereitung, Entzerren von Fotos | App | App | ja | App | nein | **ja** |
| Brief verstehen (Datum, Absender, Betrag, IBAN, Frist → Dateiname, Termin) | nein | nein | nein | KI (Pro) | nein | **ja, kostenlos** |
| Echtes Schwärzen | Pro | ja | ja | Pro | ja | **ja** |
| Formulare ausfüllen, unterschreiben | ja | ja | ja | ja | ja | **ja** |
| Komprimieren, Seiten organisieren, Bilder ↔ PDF, Seitenzahlen, Wasserzeichen, Passwort | ja | ja | ja | ja | ja | **ja** |
| PDF/A | Pro | ja | ja | Pro | ja | **ja (veraPDF-geprüft)** |
| Offline nutzbar / installierbar | Desktop-App kostenpflichtig | Desktop-App | Desktop-App | Desktop | Desktop-App | **ja, als App installierbar** |
| Office ↔ PDF | ja (Upload) | ja (Upload) | ja (Upload) | ja (Upload) | ja (Upload) | **ja, im Browser:** Word, Excel, LibreOffice, EPUB, Text, Markdown, CSV → PDF; PDF → PowerPoint, Word, Excel, Markdown, HTML |
| Text in der PDF ändern | Pro | nein | begrenzt | Pro | ja | **ja, mit Originalschrift** bzw. breitengleicher Ersatzschrift |
| Zur Unterschrift senden | Pro, Server | Premium, Server | nein | Konto, Server | nein | **ja, ohne Server** (per E-Mail; Gesendet/Empfangen/Gelesen, Erinnerung, Serienversand) |
| Formulare mit Rechenfeldern und Prüfungen | nein | nein | nein | Acrobat Pro | nein | **ja** (Summen, MwSt., E-Mail/IBAN/PLZ; nie in PDF/A) |
| KI (Zusammenfassen, Fragen, Übersetzen) | Cloud | Cloud | nein | Cloud, Abo | nein | **ohne Upload:** KI des Browsers oder lokale KI auf demselben PC; aus abschaltbar |
| Ordner überwachen (Hot Folder) | nein | nein | Desktop-App | Desktop (Pro) | nein | **ja, im Browser** (Edge/Chrome) |
| Prüfbar, dass nichts hochgeladen wird | nein | nein | nein | nein | nein | **ja:** Dialog „Datenschutz selbst prüfen“, CSP, offline nutzbar; ausgelieferter Programmstand per Prüfsummenliste gegen GitHub prüfbar |
| PDF-Drucker (aus jedem Programm) | nein | nein | Desktop-App | Acrobat Pro (Abo) | nein | **ja:** Drucker „PDFMy“ (Windows, je Benutzer, ohne eigenen Treiber; Mac über PDF-Menü), öffnet direkt in PDFMy |
| Trennblätter für Scan-Stapel | nein | nein | nein | nein | nein | **ja:** QR- und Kodak-Patchcode-Trennblätter, Erkennung am Inhalt |
| Werkzeug-Einstiegsseiten (Suchmaschinen) | sehr viele | sehr viele | viele | viele | viele | 21 (Stand 22.10.2026), in 40 Sprachen |

**Wie pdfmy die Wettbewerber übertrifft:**
1. **Datenschutz als Produkt:** Kein Upload. Das kann man prüfen, die App funktioniert sogar offline.
2. **Ein Arbeitsplatz statt 25 Einzelwerkzeuge:** Öffnen, dann organisieren, schwärzen, unterschreiben, komprimieren und schützen, alles in einem Durchgang.
3. **Kein Limit, kein Konto, keine Werbung.**
4. **Intelligenz für Briefe** (Alleinstellung): Die Datei heißt automatisch richtig, Fristen landen im Kalender.
5. **Sofort:** Es gibt keine Upload- und Wartezeit, große Dateien bleiben schnell.

## 2. Unser Zuschnitt („optimiert für uns")
1. **Ein Ablauf statt Werkzeugkasten:** Scannen → verbessern → OCR → Briefdaten prüfen → speichern. Der Ablauf braucht etwa 3 Klicks.
2. **Briefintelligenz:** Datum, Absender, Betreff und Typ (Rechnung, Mahnung, Bescheid, Vertrag …) werden aus dem OCR-Text erkannt. Daraus entstehen ein Dateiname und die PDF-Metadaten (Titel, Autor, Stichwörter).
3. **Datenschutz by Design:** Alles läuft im Browser. Nur die OCR-Sprachdaten und Bibliotheken werden einmalig aus dem CDN geladen, Dokumente nie.
4. **Echtes Schwärzen:** Seiten mit Schwärzung werden gerastert und der verdeckte OCR-Text entfernt. So kann man Kopien weitergeben, ohne dass Daten durchsickern.
5. **Kein Abo, keine Installation:** Eine HTML-Datei und ein Startskript genügen.

## 3. Umsetzungsstand (Version 1.0, 14.10.2026)
| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | Import (Scan-Ordner, Datei, Handykamera), Scan-Aufbereitung, deutsche OCR, durchsuchbares PDF, Seiten-Werkzeuge, Text, Markieren, Schwärzen, Unterschrift, Briefdaten-Erkennung, automatischer Dateiname | ✅ |
| 2 | Perspektivkorrektur für Handyfotos (eigene Kantenerkennung und Entzerrung, ohne OpenCV), automatisches Geraderichten, Kopfüber- und Quer-Erkennung, Stapel-Trennung per Leerseite oder ✂-Markierung | ✅ |
| 3 | Ablage nach Regeln (Jahr/Typ → Ordner). SharePoint/DMS über einen synchronisierten Ordner. Fristen → Outlook-Termin (.ics) mit Erinnerung. Schlüsseldaten statt KI-Zusammenfassung: Betrag, IBAN (mit Prüfsumme), Rechnungs-, Kunden- und Aktenzeichen | ✅ |
| 4 | PDF/A-2b-Export (mit veraPDF geprüft: PASS). Textänderungen in bestehenden PDFs über „Abdecken + Text“ | ✅ |
| Betrieb | Komplett offline (alle Bibliotheken und OCR-Daten lokal), als App installierbar (PWA, „Öffnen mit“), Desktop-Verknüpfungen, Rückgängig, Unit-Tests | ✅ |

### Bewusst nicht umgesetzt (Stand 14.10.2026, inzwischen teils überholt – siehe Abschnitt 4)
- ~~**KI-Zusammenfassung**~~ → seit 20.10.2026 mit der KI, die der Browser selbst mitbringt (lokal, kein Upload, ausschaltbar). Cloud-Modelle bleiben ausgeschlossen (Entscheidung 21.10.2026, Abschnitt 4).
- ~~**Freies Umschreiben von Originaltext**~~ → seit 17.10.2026 „Text ändern“ mit Absatzumbruch, seit 21.10.2026 mit der eingebetteten Originalschrift bzw. gleich breiter Ersatzschrift; Fälschungsschutz für Urkunden, Bescheide, Kontoauszüge.
- **Direkter SharePoint-Upload per API:** Er bräuchte eine Azure-App-Registrierung samt Anmeldung. Der synchronisierte Ordner erreicht dasselbe ohne Konfiguration.

## 4. Grundsatzentscheidungen (Leitplanken für jede neue Funktion)

**Oberstes Ziel: Alles bleibt auf dem Rechner des Kunden.** Jede neue Funktion wird **vor dem Bau** gegen die folgenden Punkte geprüft. Verletzt sie einen davon, wird sie nicht gebaut oder nur so, dass der Punkt gewahrt bleibt.

1. **Alles bleibt auf dem Rechner des Kunden:** Dokumente, erkannter Text, Eingaben und die Verarbeitung (auch KI) verlassen den Rechner nicht – kein Upload, auch nicht an Server im eigenen Netz. Ausnahmen gibt es nur, wenn der Kunde selbst etwas versendet oder speichert (E-Mail, Teilen, Ablage in einem Ordner seiner Wahl) – nie automatisch, nie im Hintergrund.
2. **Kein Server, keine Fremddienste:** pdfmy.de liefert nur statische Dateien. Alle Bibliotheken, Schriften und Sprachdaten kommen von pdfmy.de. Die Sicherheitsrichtlinie (CSP) erlaubt Verbindungen nur zu pdfmy.de und zum eigenen Rechner (pdfmy Scan, lokale KI – localhost/127.0.0.1).
3. **Kostenlos, ohne Konto, ohne Limit, ohne Tracking und ohne fremde Werbung.** Erlaubt ist nur der dezente, gekennzeichnete und statische Hinweis auf eigene Angebote auf der Startseite (Entscheidung GF, 01.11.2026).
4. **So einfach wie möglich:** keine Konsole, keine Skripte beim Nutzer; neue Funktionen dürfen Bestehendes nicht verstecken.
5. **Normgerecht und prüfbar:** PDF/A und PDF/UA (veraPDF), E-Rechnung (KoSIT), WCAG 2.1 AA (axe), ISO 27001/9001-Nachweis in docs/ISO-Konformitaet.md.
6. **So wenig aktive Inhalte wie möglich:** Skripte in erzeugten PDFs nur, wenn eine Funktion es zwingend braucht und der Nutzer sie gewählt hat (z. B. Rechenfeld im Formular), nie in PDF/A.
7. **Besser als der Wettbewerb – ohne Punkt 1–6 aufzugeben.**
8. **Unauffällig in Firmen- und Behördennetzen (GF 14.12.2026):** Der erste Besuch lädt nur, was die Seite zum Anzeigen braucht – HTML, CSS, Skripte, Schriften, Bilder, WebAssembly, jeweils mit eindeutigem Dateityp. Nichts, was ein Sicherheitsfilter als ungefragten Datei-Download werten kann (keine `application/octet-stream`, keine Archive, keine PDFs, kein automatisches Herunterladen). Große Daten (Texterkennung, Schriften für weitere Schriftsysteme) lädt PDFMy erst, wenn jemand die Funktion nutzt. Jede neue Datei im Offline-Vorrat wird dagegen geprüft.

### Erkenntnis 14.12.2026: Sperre in der Verwaltung des Kantons Thurgau
**Anlass:** Das Amt für Informatik des Kantons Thurgau sperrt pdfmy.de: „der Aufruf der Website löst einen automatischen PDF-Download aus“. Ein PDF lädt die Seite nicht. Beim ersten Besuch hat der Service Worker aber die deutschen Texterkennungsdaten (`deu.traineddata.gz`, 1,3 MB, `application/octet-stream`) vorab gespeichert – für Filter sieht das wie ein ungefragter Binär-Download aus. Die Datei war die einzige dieser Art im Startumfang.
**Schlüsse für die Entwicklung:**
1. **Unsichtbare Absagen:** Wer gesperrt ist, meldet sich in der Regel nicht – er sieht PDFMy nie. Thurgau hat es gesagt; bei den rund 300 angeschriebenen Behörden, Jobcentern und Städten (Aktionen 28./29.11.2026) ist dieselbe Sperre wahrscheinlich, ohne dass wir davon wissen. Firmen- und Behördennetze sind damit eine eigene Prüfumgebung wie Safari oder Android.
2. **Offline-Vorrat nach Bedarf:** Leitplanke 8. Texterkennungsdaten und CJK-Schrift kommen erst bei Nutzung (der Vorrat für offline bleibt, er füllt sich nur später). Ein Test verhindert, dass wieder Binärdaten in den Startumfang geraten.
3. **Eindeutige Dateitypen:** Der Server liefert jede Dateiart mit passendem Typ (`.traineddata.gz` als `application/gzip`, Schriften als `font/…`) und `X-Content-Type-Options: nosniff`; der Test prüft die Typen-Tabelle in `.htaccess`.
4. **Für IT-Abteilungen nachvollziehbar:** `sicherheit.html` nennt, was beim ersten Besuch geladen wird, was erst bei Nutzung, welche Dateitypen vorkommen und dass nichts hochgeladen wird – als Grundlage für eine Freigabe. Das ist die Seite, die wir Informatikämtern schicken.
5. **Einstufung bei den Filterherstellern:** pdfmy.de bei den großen Webfilter-Kategorien (u. a. Fortinet, Zscaler, Palo Alto, Cisco Talos, Google Safe Browsing) prüfen und als „Business/Software“ bzw. „Information Technology“ einstufen lassen. Eine neue Domain ohne Einstufung wird in Verwaltungen oft schon deshalb gesperrt.
6. **Selbstbetrieb als Antwort:** Wo eine Freigabe nicht möglich ist, läuft PDFMy im eigenen Netz der Behörde (Selbstbetrieb-Paket) – dann gibt es keinen externen Abruf mehr. Das gehört in jede Antwort auf eine Sperre.
7. **Sperren sind Fehlermeldungen:** Hinweise auf Sperren laufen wie Meldungen über den Meldeweg, mit Rückfrage nach der blockierten Adresse und dem Filterprodukt, damit wir gezielt nachbessern.
**ISO 25010:** Kompatibilität (Betrieb hinter Sicherheitsfiltern), Sicherheit (keine ungefragten Downloads, eindeutige Dateitypen), Leistungseffizienz (erster Besuch ca. 1,3 MB kleiner). **Leitplanken:** 1–7 unverändert gewahrt; 8 neu.

### Geprüft und umgesetzt 28.11.2026: Sprachen der Arbeitsuchenden (app-v362)
**Inhalt:** Arabisch, Persisch (Dari), Paschtu, Kurdisch (Sorani, Kurmanci), Somali, Tigrinya; Oberfläche rechts→links. **Grund (GF 28.11.2026):** „bitte die Sprachen noch ergänzen“ nach Auswertung der BA-Statistik (Staatsangehörigkeiten der Arbeitslosen).

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Wörterbücher als statische Dateien, nichts verlässt das Gerät |
| 4 Einfach | passt: Sprache wie bisher unter Mehr → Sprache oder automatisch aus dem Browser |
| 5 Prüfbar | tests/i18n.test.js (Vollständigkeit, Richtung, Browsersprache), tests/seo.test.js (Längen); Durchlauf auf Arabisch |
| 6 | nicht betroffen |

### Geprüft und umgesetzt 28.11.2026: Lebenslauf-Assistent und leicht verständliche Hilfe (app-v361)
**Inhalt:** Tabellarischer Lebenslauf aus einem Formular (mit Foto, als PDF oder in die Bewerbungsmappe); Hilfe überarbeitet: „Kurz gesagt“, nummerierte Schritte, Bilder, Tipp- und Wichtig-Kästen, alter Text unverändert unter „Genauer erklärt“. **Grund (GF 28.11.2026):** „Hilfe leicht verständlich und mit Bildern, nicht nur Fließtext“; Lebenslauf fehlte für Arbeitsuchende ohne Office.

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Lebenslauf und Foto bleiben im Browser, PDF entsteht lokal |
| 4 Einfach | passt: ein Menüpunkt in der Gruppe „Bewerbung“; Hilfe kürzer im ersten Blick, Details zum Aufklappen |
| 5 Prüfbar | tests/bewerbung.test.js (Lebenslauf-PDF), tests/hilfe-center.test.js (30 Anleitungen, Bilder de/en); Durchlauf in der App |
| 6 | nicht betroffen |

### Geprüft und umgesetzt 27.11.2026: Bewerbungen – Mappe, Prüfprofil, Nachweis (app-v359)
**Inhalt:** Bewerbungsmappe (Teile erkennen, ordnen, Lesezeichen, kleiner Dateiname), Prüfprofil „Bewerbung“, Liste der Bewerbungen mit Nachweis der Eigenbemühungen als PDF. **Grund (GF 27.11.2026):** PDFMy Arbeitsuchenden, Jobcentern und Arbeitsagenturen kostenlos anbieten – zuerst die nötigen Funktionen, dann die Ansprache.

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Lebenslauf, Zeugnisse und Bewerbungsliste bleiben im Browser |
| 4 Einfach | passt: eine Kachel, ein Menüpunkt, ein Prüfprofil; nichts Bestehendes verdeckt |
| 5 Prüfbar | tests/bewerbung.test.js; Durchlauf in der App |
| 6 | nicht betroffen |

### Geprüft und umgesetzt 23.11.2026: Signaturen der EU-Vertrauensliste beim Erstellen prüfen (app-v337)
**Inhalt:** tools/eutl.js prüft die XML-Signaturen der LOTL (verankerte Zertifikate) und aller Länderlisten (Zertifikat aus der LOTL), sonst keine Übernahme. **Grund:** Die Anzeige „QES“ (v336) darf nicht auf einer manipulierten Liste beruhen; schließt den letzten offenen Punkt aus Rang 4. Leitplanken: nicht berührt (Bauwerkzeug, keine Änderung in der App, kein neuer Dienst).

### Geprüft und umgesetzt 23.11.2026: Art der Signatur nach eIDAS (app-v336)
**Inhalt:** Signaturprüfung nennt QES, qualifiziertes Siegel, fortgeschritten mit qualifiziertem Zertifikat oder fortgeschritten – aus den eIDAS-Kennzeichen des Zertifikats und der EU-Vertrauensliste. **Grund (Leitsatz: besser als die Mitbewerber):** Offener Punkt aus Rang 4. Acrobat zeigt „qualifiziert“ über EUTL/AATL; kostenlose Online-Werkzeuge prüfen Signaturen meist gar nicht oder nur „gültig/ungültig“ (nicht für alle nachgeprüft). PDFMy nennt zusätzlich, ob die gesetzliche Schriftform ersetzt wird – lokal, ohne Upload.

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Prüfung im Browser, Liste als statische Datei |
| 4 Einfach | passt: eine Zeile in den Details, ein Satz in der Leiste |
| 5 Prüfbar | tests/qscd.test.js; Durchlauf in der App |
| 6 | nicht betroffen |

### Geprüft und umgesetzt 23.11.2026: Text als Objekt (app-v335)
**Inhalt:** Textabschnitte (BT … ET) im Dialog „Bilder und Grafiken bearbeiten“ verschieben, skalieren, umfärben, löschen; Text bleibt Text. OCR-Ebenen ausgenommen. **Grund (Leitsatz: besser als die Mitbewerber):** Letzter offener Punkt aus Rang 8 („Objekte bearbeiten“): Acrobat Pro, Foxit und PDF-XChange können das im Abo bzw. kostenpflichtig; PDFMy kostenlos, lokal, mit Fälschungsschutz und Schutz der Texterkennungs-Ebene.

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: alles im Browser |
| 4 Einfach | passt: derselbe Dialog, Farbe je Art (blau Bild, lila Grafik, grün Text) |
| 5 Prüfbar | tests/pdftext-objekt.test.js (Textlauf nach Norm, Schriftbreiten, Verschieben/Umfärben/Löschen, Grenzen); Durchlauf in der App |
| 6 | nicht betroffen; Fälschungsschutz und Signaturwarnung greifen |

### Geprüft und umgesetzt 22.11.2026: Vektorgrafiken bearbeiten (app-v333)
**Inhalt:** Im Dialog „Bilder und Grafiken bearbeiten“ auch Logos, Formen, Diagramme und Linien verschieben, skalieren und löschen – im Seiteninhalt, ohne Rastern. Objekt = reiner Grafik-Block (q … Q ohne Text/Bild) oder einzelner gezeichneter Pfad; Beschneidung und Markierungen werden nie getrennt. **Grund (Leitsatz: besser als die Mitbewerber):** Letzte offene Lücke aus Rang 8 der Wettbewerbsanalyse. Acrobat Pro, Foxit und PDF-XChange können Objekte bearbeiten (im Abo bzw. kostenpflichtig, Upload nicht nötig); kostenlose Online-Werkzeuge (Smallpdf, iLovePDF, PDF24 online) können vorhandene Vektorgrafiken nicht verschieben (nicht für alle Anbieter nachgeprüft). PDFMy kostenlos, lokal, mit Fälschungsschutz.

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: alles im Browser |
| 4 Einfach | passt: derselbe Dialog wie für Bilder, Klick wählt das kleinste Objekt, Hintergründe nicht versehentlich |
| 5 Prüfbar | tests/pdfgrafik.test.js (Erkennung, Verschieben exakt, Löschen, Formular-XObject, Grenzen; seit v334 Umfärben mit Weiß-Ausnahme); Durchlauf in der App |
| 6 Wenig aktive Inhalte | nicht betroffen; Fälschungsschutz und Signaturwarnung greifen |

### Geprüft und umgesetzt 22.11.2026: Spenden aus dem Kontoauszug für Zuwendungsbestätigungen (app-v330)
**Inhalt:** Kontoauszug (CSV/CAMT) und wahlweise Mitgliederliste → Spenderliste eines Jahres (Gutschriften mit „Spende/Zuwendung/Kollekte“, ohne Mitgliedsbeiträge und Rückbuchungen; je Spender an der IBAN zusammengefasst; Anschriften aus der Mitgliederliste, auch „Nachname, Vorname“) zum Prüfen; danach die vorhandene Serie. Die Serie überspringt Spender ohne Anschrift und meldet sie (amtliches Muster verlangt Name und Anschrift). **Grund (Leitsatz: besser als die Mitbewerber):** Der aufwendigste Schritt bei Spendenquittungen ist das Zusammensuchen der Spenden; PDF-Programme bieten das nicht, Vereinssoftware nur mit Kontoanbindung über eigene Server (nicht nachgeprüft).

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Kontoauszug und Mitgliederliste nur im Browser |
| 4 Einfach | passt: ein Knopf, beide Dateien auf einmal wählbar |
| 5 Prüfbar | tests/zuwendung.test.js (Erkennung, Zusammenfassung, Ausschlüsse, Anschriften, Rundlauf in die Serie); Durchlauf in der App |
| 6 | nicht betroffen |

### Entschieden 22.11.2026 (GF): Meldungen direkt an pdfmy.de, Abarbeitung ohne Umweg (app-v329)
**Anlass (GF 22.11.2026):** „Eine Lösung, dass es direkt für dich zum Abarbeiten bereitgestellt wird und nicht extra per E-Mail an mich – ohne Verzögerung erledigt, mit einer Rückmeldung und einem Danke für die Unterstützung.“ **Hebt die Festlegung vom 25.10.2026 („kein Meldeserver“) auf.**
**Umsetzung:** (1) „Direkt senden“ im Meldedialog: Bericht wie in der Vorschau (unkenntlich gemacht, keine Dokumente) per HTTPS an pdfmy.de/melden.php; Meldungsnummer und Token nur im Browser; Mail-Weg bleibt als Rückfall. (2) Ablage je Meldung als Datei im gesperrten Ordner, ohne IP-Adresse; Missbrauchsschutz über ein täglich wechselndes, nicht umkehrbares Kürzel (24 h); höchstens 10 Meldungen je Stunde, 64 KB. (3) Abholen und Stand setzen nur mit dem Betreiberschlüssel (im Code nur dessen SHA-256-Hash; Schlüssel in .deploy, nicht im Repository) über tools/meldungen.js; Abruf alle 15 Minuten. Eindeutige kleine Fehler behebt Claude selbst und veröffentlicht, wenn alle Tests grün sind (Freigabe GF); Größeres wird vorgelegt. (4) Rückmeldung: Danke-Dialog sofort, „Meine Meldungen“ mit Stand, Hinweis beim Start, wenn erledigt; Danke-Mails nur bei freiwillig angegebener Adresse. (5) Erledigte Meldungen: Text und Adresse nach 90 Tagen gelöscht. Datenschutzerklärung Abschnitt 1 und 6b ergänzt.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | gewahrt für Dokumente: es geht nur der sichtbare Bericht ohne Dokumente, nur auf Klick |
| 2 Kein Server | bewusste Ausnahme (Entscheidung GF): kleiner Empfänger für Meldungen; keine Dokumente, keine Konten, kein Tracking |
| 3 Ohne Tracking | gewahrt: keine IP-Adresse in Meldungen, Kürzel nur 24 h für die Begrenzung |
| 4 Einfach | verbessert: ein Klick statt Mailprogramm, Danke und Stand in der App |
| 5 Prüfbar | tests/melden.test.js (Empfänger mit PHP: Annahme, Token, Betreiberschlüssel, Grenzen, gesperrter Ordner), Durchlauf in der App mit lokalem Empfänger |
| 6 Wenig aktive Inhalte | nicht betroffen |

### Ergänzt 22.11.2026: Rückmeldungen gehen nicht verloren (app-v328, Auftrag GF)
**Anlass (GF 22.11.2026):** „Wie können wir die Übertragung der Verbesserungsvorschläge und Fehlermeldungen direkter machen, dass nichts verloren geht?“ Verlustquellen: (1) kein Mailprogramm eingerichtet (Webmail) – Klick ohne Wirkung, Bericht nur still in der Zwischenablage; (2) Mail geöffnet, aber nie gesendet; (3) Eingang im allgemeinen Posteingang übersehen.
**Umsetzung ohne Meldeserver (Entscheidung 25.10.2026 bleibt):** (a) PDFMy hebt den Bericht lokal auf, bis der Nutzer „Ja, gesendet“ bestätigt (höchstens 14 Tage); beim nächsten Start einmal Erinnerung. (b) Ausweichwege im Nachfrage-Dialog: Gmail bzw. Outlook im Browser (nur auf Klick, mit dem eigenen Konto des Nutzers, ohne Herkunftsadresse), Text kopieren, als Datei speichern. (c) Beim Empfänger: Outlook-Ordner „PDFMy-Rückmeldungen“ mit Regel (Betreff „PDFMy Fehlerbericht“ / „PDFMy Verbesserungsvorschlag“). (d) Täglicher Abruf der neuen Rückmeldungen mit Liste in docs/Rueckmeldungen.md (nur lesend).
**Verworfen bleibt:** eigenes Meldeformular auf pdfmy.de (Meldeserver) – nur nach neuer Entscheidung der GF.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Bericht nur lokal gespeichert, wie er gesendet werden sollte (unkenntlich gemacht, wenn gewählt); keine Dokumente |
| 2 Kein Server | passt: kein Meldeserver; Webmail nur auf Klick des Nutzers mit seinem eigenen Konto |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: eine Rückfrage nach dem Senden, Ausweichwege mit je einem Klick |
| 5 Prüfbar | tests/fehlerbericht.test.js; Durchlauf in der App (Senden, Rückfrage, Webmail-Links, Erinnerung nach Neustart) |
| 6 Wenig aktive Inhalte | nicht betroffen |

### Geprüft und umgesetzt 22.11.2026: Beiträge per Überweisung mit GiroCode und Zahlungsabgleich (app-v327)
**Inhalt:** Für Mitglieder ohne Lastschrift: Beitragsrechnung je Mitglied mit GiroCode (EPC-QR) und Zahlungsreferenz; Abgleich mit dem Kontoauszug (CSV/CAMT über js/bank.js): bezahlt, teilweise, offen (Referenz sicher, Name als Rückfall, Teilzahlungen addiert, gleiche Namen werden nicht geraten); Übersicht für die Kasse, Excel-Liste der Offenen, Zahlungserinnerungen mit offenem Betrag. **Grund (Leitsatz: besser als die Mitbewerber):** Nach dem SEPA-Einzug (v317/v326) fehlte der zweite Zahlweg; Kassenwarte haken Überweisungen bisher von Hand ab. PDF-Programme bieten das nicht; Vereinssoftware im Abo braucht dafür Kontozugriff über ihre Server (nicht nachgeprüft für alle Anbieter).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Mitgliederliste und Kontoauszug nur im Browser; Liste nur im Arbeitsspeicher der Sitzung |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: ein Dialog, zwei Knöpfe; Vorgaben (Zweck, Referenzkürzel, Datum) vorbelegt |
| 5 Prüfbar | tests/beitrag.test.js (Referenzen, Abgleich inkl. Teilzahlung und Namensgleichheit, GiroCode-Inhalt, Erinnerung nur mit offenem Betrag); GiroCode im Browser mit jsQR gelesen; Durchlauf in der App; Seiten als Bild geprüft |
| 6 Wenig aktive Inhalte | passt: keine Skripte |

**Datenschutz:** Die Übersicht enthält Namen und ist als „nur für den Kassenwart“ gekennzeichnet; im Kassenbericht für die Mitgliederversammlung stehen weiter keine Namen.

### Geprüft und umgesetzt 21.11.2026: SEPA-Vorabankündigung je Mitglied (app-v326)
**Inhalt:** Beim Beitragseinzug erstellt PDFMy neben der Bankdatei je Mitglied ein Ankündigungsschreiben (Pre-Notification): Betrag, Fälligkeitstag, Verwendungszweck, gekürzte IBAN, Mandatsreferenz, Gläubiger-ID, Anschriftfeld nach DIN 5008 Form B, wenn die Liste Straße/PLZ/Ort hat. Fristprüfung: reicht die Zeit (14 Tage vor Fälligkeit) für Brief (drei Werktage Laufzeit) oder nur noch für E-Mail; der Datumsvorschlag berücksichtigt die Briefpost. **Grund (Leitsatz: besser als die Mitbewerber):** Die Vorabankündigung ist Pflicht und war bisher nur ein Hinweis; Vereine schrieben sie von Hand. PDF-Programme bieten das nicht; Vereinssoftware im Abo versendet sie über eigene Server.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Mitgliederliste wird nur im Browser gelesen; im Schreiben nur die letzten vier Stellen der IBAN |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: ein Haken im vorhandenen Dialog, voreingestellt; Fristhinweis sofort |
| 5 Prüfbar | tests/sepalastschrift.test.js (Klartextnamen, Anschrift, gekürzte IBAN nicht als Ganzes im PDF, Frist Brief/E-Mail mit Samstag als Werktag); Durchlauf in der App; Seite als Bild geprüft |
| 6 Wenig aktive Inhalte | passt: keine Skripte |

### Geprüft und umgesetzt 20.11.2026: Signaturfeld passend zur Person, Pauschalen-Warnung im Kassenbericht (app-v323)
**Inhalt:** (1) Mehrere freie Signaturfelder: PDFMy wählt das Feld, an dem der Name aus dem Zertifikat steht (Feldname oder Text darüber, darunter, daneben; Umlaute, Titel und „Nachname, Vorname“ berücksichtigt); unklar → erstes freies Feld. (2) Kassenbericht: Zahlungen der Kategorie Übungsleiter/Aufwandsentschädigung je Person und Jahr gegen § 3 Nr. 26/26a EStG (Werte für 2013–2020, 2021–2025 und ab 2026), Warnung bei Überschreiten, unklarer Art über 960 € und ab 90 % des Freibetrags. **Grund (Leitsatz der GF: besser als die Mitbewerber):** In Acrobat muss man das richtige Feld selbst anklicken – wer es verwechselt, unterschreibt für die andere Partei. Vereinssoftware zeigt Summen, warnt aber nicht vor dem Überschreiten der Freibeträge (nicht nachgeprüft für alle Anbieter).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: kein Bedienschritt; Meldung nennt das gewählte Feld bzw. die Personen |
| 5 Prüfbar | tests/signaturfeld.test.js (Namensabgleich, Umlaute, Titel, Gleichstand, o.field), tests/kassenbericht.test.js (über, prüfen, nah, ok; keine Namen im PDF); Durchlauf in der App |
| 6 Wenig aktive Inhalte | passt |

**Datenschutz:** Im Kassenbericht (geht an alle Mitglieder) stehen nur Anzahlen; Namen und Beträge zeigt PDFMy nur dem Kassenwart in der App (DSGVO Art. 5 Abs. 1 lit. c, Datenminimierung).

### Geprüft und umgesetzt 20.11.2026: Aufwandsentschädigung für Trainer und Ehrenamtliche; Signieren in vorhandene Signaturfelder (app-v322)
**Inhalt:** (1) Vereinsvorlage „Vereinbarung über eine Aufwandsentschädigung“ mit Erklärung zum Übungsleiterfreibetrag (§ 3 Nr. 26 EStG, 3.300 €) bzw. zur Ehrenamtspauschale (§ 3 Nr. 26a EStG, 960 €; beide seit 01.01.2026 laut Steueränderungsgesetz 2025), Steuer-ID, IBAN, anderweitig genutzter Freibetrag, zwei Unterschriften. (2) Digital signieren in ein vorhandenes leeres Signaturfeld der PDF (Vertrag, Behördenformular) statt ein eigenes Feld anzulegen; zweite Person ins nächste freie Feld. **Grund:** (1) Jeder Verein mit Trainern oder bezahltem Vorstand braucht diese Erklärung für die Lohn- bzw. Buchhaltungsunterlagen; der Kassenbericht kennt die Kategorie schon. (2) Bisher blieb das vorgesehene Feld leer und die Datei wurde beim Signieren neu aufgebaut (Formularfelder flach); Acrobat signiert in das Feld.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: (1) eine weitere Auswahl im vorhandenen Dialog, (2) kein Bedienschritt – PDFMy erkennt das Feld selbst und meldet „In das vorgesehene Signaturfeld … signiert“ |
| 5 Prüfbar | tests/vereinsvorlagen.test.js (Freibeträge, Felder, eine Seite, keine Skripte), tests/signaturfeld.test.js (zwei Felder nacheinander, angehängt, beide gültig; drittes Feld neu; zu kleines Feld ohne Stempel); Durchlauf in der App mit Zertifikat geprüft |
| 6 Wenig aktive Inhalte | passt: keine Skripte |

**Grenzen:** (1) Muster, keine Steuerberatung; Beträge stehen als Konstante im Code und müssen bei Gesetzesänderung angepasst werden. (2) Nur wenn die Seiten unverändert sind; mit gezeichneter Unterschrift oder Stempel entsteht wie bisher eine neue Fassung mit eigenem Feld. Auf gedrehten Seiten oder in Feldern unter 60 × 18 pt wird ohne Stempel ins Feld signiert.

### Geprüft und umgesetzt 20.11.2026: Mitgliederversammlung vorbereiten (app-v321)
**Inhalt:** Einladung mit Tagesordnung und Fristrechnung, Anwesenheitsliste, ausfüllbares Protokoll in einem PDF; mit Mitgliederliste je Mitglied ein Brief. **Grund:** Die Jahreshauptversammlung ist die wichtigste Pflichtaufgabe des Vorstands; Kassenbericht (v316) und Beitragseinzug (v317) gibt es schon, Einladung und Protokoll fehlten. Acrobat, PDF24 und Smallpdf bieten das nicht.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Mitgliederliste wird nur im Browser gelesen |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: ein Dialog, Fristen erscheinen sofort beim Eintragen des Datums, Tagesordnung vorbelegt |
| 5 Prüfbar | tests/versammlung.test.js (Tagesordnung, Fristen inkl. Sonntag und Verspätung, Mitgliederliste, PDF mit Formularfeldern, keine Skripte); Seiten als Bild geprüft |
| 6 Wenig aktive Inhalte | passt: nur Formularfelder, keine Skripte |

**Rechtlicher Rahmen:** Muster, maßgeblich ist die Satzung (Hinweis im Dialog und im PDF). Frist vorsichtig gerechnet (Zugang einen Tag vor Fristbeginn, Post vier Tage).

### Geprüft und umgesetzt 20.11.2026: SEPA-Lastschrift für Beiträge (app-v317)
**Inhalt:** Mitgliederliste → SEPA-Sammellastschrift (pain.008.001.08) zum Hochladen im Online-Banking. **Grund:** Beitragseinzug ist die häufigste Kassenarbeit im Verein; bisher nur mit Vereinssoftware im Abo oder Bank-Software. Ergänzt Mitgliedsantrag mit SEPA-Mandat (v315) und Kassenbericht (v316).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Kontodaten nur im Browser; die Datei lädt der Nutzer selbst bei seiner Bank hoch |
| 2 Kein Server | passt: kein Bankzugang (kein FinTS/EBICS), keine Verbindung |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: ein Dialog, eine Datei wählen; Fehler je Zeile mit Namen, Fälligkeit mit Vorschlag |
| 5 Prüfbar | tests/sepalastschrift.test.js (Prüfziffern, Zeichensatz, Bankarbeitstage, Aufbau und Reihenfolge nach Schema; seit app-v318 gültig nach amtlichem ISO-20022-XSD, einmalig auch nach EPC130-08); **offen:** Test-Einreichung bei einer Bank |
| 6 Wenig aktive Inhalte | passt |

### Geprüft und umgesetzt 20.11.2026: Kassenbericht für die Mitgliederversammlung (app-v316)
**Inhalt:** Aus dem Umsatz-Export des Vereinskontos (CSV, Excel oder CAMT-XML) oder einem Kassenbuch entsteht ein Kassenbericht als PDF. Er enthält Anfangs- und Endbestand, Einnahmen und Ausgaben nach Kategorien, den Abgleich mit dem Kontostand und die Aufteilung auf die vier steuerlichen Bereiche mit Hinweis auf die Freigrenze nach § 64 Abs. 3 AO (50.000 € ab 2026). Dazu kommen die Unterschrift des Kassenwarts, der Prüfvermerk der Kassenprüfer mit Entlastungsempfehlung und die Buchungsliste als Anlage. Kategorien sind gekennzeichnete Vorschläge; eine Korrektur-Liste für Excel lässt sich erneut einlesen. **Grund:** Lücke für die angeschriebenen Vereine – die Jahreshauptversammlung braucht jedes Jahr einen Kassenbericht, Wettbewerber (Acrobat, PDF24, Smallpdf) bieten nichts dergleichen, Vereinssoftware kostet und verlangt ein Konto.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Kontodaten werden nur im Browser gelesen, nichts wird übertragen |
| 2 Kein Server | passt: keine Verbindung, kein Bank-Zugang (kein FinTS/PSD2) – der Nutzer lädt den Export selbst aus dem Online-Banking |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: ein Menüeintrag, eine Datei wählen; Anfangs- und Endbestand werden aus dem Saldo des Exports übernommen |
| 5 Prüfbar | tests/kassenbericht.test.js (Sparkasse, ING mit Vorspann und Saldo, Kassenbuch, Freigrenze, Rundlauf der Korrektur-Liste, PDF); Durchlauf in der App |
| 6 Wenig aktive Inhalte | passt: keine Skripte im PDF |

### Geprüft und umgesetzt 20.11.2026: Langzeitprüfbare Signaturen, PAdES B-LTA (app-v311)
**Inhalt:** Beim Signieren mit Zeitstempel holt pdfmy Scan die Sperrauskunft (OCSP/CRL) der Stelle, die das eigene Zertifikat ausgestellt hat; PDFMy bettet sie mit der Kette als /DSS ein und setzt einen Dokumentzeitstempel darüber.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: das Dokument nie; hinaus geht nur die OCSP-Anfrage (Prüfwerte, Seriennummer des eigenen Zertifikats) – dieselbe Abwägung wie beim entschiedenen Zeitstempel |
| 2 Kein Server | passt mit Auflage: kein eigener Dienst; Abruf nur über pdfmy Scan, nur auf Wunsch (an „mit Zeitstempel“ gekoppelt), nur an die im Zertifikat genannte Stelle; pdfmy Scan ist kein offener Proxy (nur öffentliche Adressen, Port 80/443) |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: keine neue Einstellung, läuft mit dem Zeitstempel mit; bei Ausfall bleibt die Signatur mit Zeitstempel |
| 5 Prüfbar | tests/ltv.test.js, echte OCSP-Dienste (DigiCert, Sectigo), Durchlauf mit echtem Zeitstempel |
| 6 Wenig aktive Inhalte | passt |

### Geprüft und umgesetzt 19.11.2026: Signaturprüfung gegen die EU-Vertrauensliste (app-v310)
**Inhalt:** Schnappschuss der EU-Vertrauensliste als statische Datei von pdfmy.de; der Browser prüft den Aussteller einer gültigen Signatur kryptografisch gegen die gelisteten Schlüssel qualifizierter Zertifizierungsdienste. **Nicht enthalten:** Online-Abfragen (OCSP/CRL, PAdES B-LT) – eigene Prüfung wie beim Zeitstempel nötig.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Dokument und Zertifikat bleiben im Browser, abgeglichen wird lokal |
| 2 Kein Server | passt: nur eine statische Datei von pdfmy.de, geladen beim Bauen von den amtlichen Listen; keine neue Verbindung im Browser, CSP unverändert |
| 3 Ohne Tracking | passt: Datei wird nur bei signierten PDFs geladen, wie jede andere Datei von pdfmy.de |
| 4 Einfach | passt: läuft von selbst, eine Zeile in Leiste und Details |
| 5 Prüfbar | passt: tests/eutl.test.js; Grenzen (XML-Signatur der Listen, QSCD) in Hilfe und CHANGELOG genannt |
| 6 Wenig aktive Inhalte | passt |

### Entschieden 01.11.2026: Kamera-Scan robuster
**Inhalt:** Aufnahmen als JPEG statt unkomprimiert im Speicher, Bildschirm bleibt an, Kamera startet nach Unterbrechung neu, Hinweis auf unscharfe Seiten. **Noch offen:** Verarbeitung im Hintergrund. (Licht-Hinweise – Spiegelung und zu dunkel – umgesetzt in app-v235, 08.11.2026; Leitplanken 1–3 gewahrt, alles im Gerät; 4: nur Hinweise, keine neue Bedienung; 5: axe ohne Befund.) (Zwischenstand nach Absturz umgesetzt in app-v210, Ecken von Hand korrigieren in app-v212 – Stand 03.11.2026.)

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Bilder nur im Arbeitsspeicher des Geräts |
| 2 Kein Server | passt: nur Browser-Schnittstellen, keine neue Verbindung |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: läuft von selbst, der Schärfe-Hinweis hält nichts auf und löscht nichts |
| 5 Prüfbar | mit Auflage: JPEG 92 % darf die Texterkennung nicht merklich verschlechtern; Schwellwert der Schärfe an echten Fotos nachprüfen |
| 6 Wenig aktive Inhalte | passt |

### Entschieden 01.11.2026: Paket „Keine stillen Verluste“
**Inhalt:** Hinweise im Speichern-Dialog (Ebenen, Struktur-Tags, Seitenbezeichnungen, XFA, PDF/A-Felder und -Anhänge), Suche mit „ß“ = „ss“, ganzen Wörtern und Wortgruppen, Leseposition. **Nicht enthalten:** die Inhalte selbst zu erhalten, das bleibt ein eigener Umbau.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Leseposition nur im Browser, als Prüfsumme und Seite, ohne Dateiname |
| 2 Kein Server | passt: keine neue Verbindung |
| 3 Ohne Tracking | passt: nichts wird übertragen; löschbar über „Alle lokal gespeicherten Daten löschen“ |
| 4 Einfach | passt: Hinweise nur, wenn sie zutreffen; ein zusätzliches Häkchen bei der Suche |
| 5 Prüfbar | passt: Browser-Tests, axe; bei Schwärzen findet die Suche nun mehr, also eher zu viel als zu wenig |
| 6 Wenig aktive Inhalte | passt: kein Einfluss auf erzeugte PDFs |

### Entschieden 01.11.2026: Hinweise auf eigene Angebote im Wechsel
**Auftrag GF:** Anzeige auf der Startseite im Wechsel, immer dezent und immer statisch (Haus iT, Haus iT Caller ID, mySupermail, Mentor Consulting, z. B. Glasfaser).
**Umsetzung:** Mentor GmbH und Mertens GmbH gehören zur Mentor Group, es sind also eigene Angebote. Sechs feste Texte in der Seite, je Aufruf der nächste, kein Wechsel während der Arbeit, keine Bewegung. Nur auf der Startseite, nie im geöffneten Dokument. Aussagen von den jeweiligen Webseiten übernommen (Stand 01.11.2026).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: keine Dokumentdaten; Zähler nur im Browser |
| 2 Kein Server, keine Fremddienste | passt: nichts wird nachgeladen, CSP unverändert, Link ohne Referrer und ohne Kampagnen-Parameter |
| 3 Ohne Tracking | passt: keine Klickzählung, kein Pixel. Leitplanke um „fremde Werbung“ präzisiert |
| 4 So einfach wie möglich | passt: ruhiger Knopf statt Hauptfarbe, steht unter den Werkzeugen |
| 5 Prüfbar | passt: Texte stehen im Quelltext; Datenschutzerklärung Nr. 6c angepasst |
| 6 Wenig aktive Inhalte | passt: kein Einfluss auf erzeugte PDFs |

### Prüfung 01.11.2026: Leserkommentare bei Borncity und SumatraPDF
**Quelle:** Kommentare zu „Digital Independence Day: Adobe PDF Reader-Alternativen“ (borncity.com, 01.11.2026), Stichprobe von 13 Kommentaren, also Hinweise und keine Statistik.

| Rückmeldung | Bedeutung für PDFMy | Entscheidung |
|---|---|---|
| Viewer ohne JavaScript aus Sicherheitsgründen | PDFMy führt Skripte aus PDFs nicht aus (im Code geprüft: kein eval, keine PDF.js-Skriptausführung) | In der Hilfe genannt |
| Foxit & Co. speichern Formulare teils fehlerhaft | Formulartreue ist ein Vorteil | Weiter testen (app-v202 bis v204), ohne Vergleichsbehauptung |
| Sumatra druckt sehr langsam | Druckzeit messen | Offen |
| Tägliche Updates, Download beim Start, UAC bei jedem Start (Pdfcraft) | PDFMy startet ohne UAC; Update-Takt prüfen | Stufe 2 der Update-Strategie |
| Team nutzt BentoPDF, on-premises per Docker, etwa 85 € | Firmen wollen selbst betreiben | Entscheidung GF, wegen Lizenz |
| Liste nach Einsatzzweck fehlt (Dokumente, Formulare, Grafik/Druck) | Aufgabengruppen auf der Startseite und den Einstiegsseiten | Umgesetzt mit „Drucken und Format“ |
| Hohe Ansprüche an Schrift und Farbe | Ansicht und Druck für Grafiker sind kein Schwerpunkt | Nicht versprechen |

### Entschieden 01.11.2026: Vergleich mit BentoPDF – siehe CHANGELOG

### Prüfung 21.10.2026
| Funktion | Ergebnis |
|---|---|
| Ordner überwachen (Hot Folder) | passt: lokal (Ordnerzugriff nur nach Freigabe), kein Konto, ohne Konsole; braucht Edge/Chrome wie der Scan-Ordner |
| Formulare rechnen und prüfen | passt mit Auflage aus Punkt 6: Skripte nur für Felder, die rechnen oder prüfen, mit Hinweis im Designer; Datum/Text ohne Skript; PDF/A ohne Skript |
| KI-Assistent: Dialog „… Mehr → KI-Assistent“ (KI des Browsers / Aus) | passt: lokal, ausschaltbar |
| Lokale KI auf diesem PC (Ollama, LM Studio, localhost) | passt: der Text bleibt auf dem Rechner; nur localhost/127.0.0.1 erlaubt (Prüfung im Dialog + CSP); aus als Voreinstellung; Freigabe ohne Konsole (LM Studio: Häkchen, Ollama: Windows-Umgebungsvariable per Dialog) – umgesetzt 21.10.2026 |
| Claude mit eigenem API-Schlüssel | **verworfen**: verletzt Punkt 1 und 2 (Text an Anthropic, CSP-Öffnung) und Punkt 3 (Konto/Schlüssel). Gebaut, getestet, vor dem Ausrollen zurückgenommen. |

### Prüfung 21.10.2026 (2): Was Foren und Testberichte noch vermissen
| Kritik / Wunsch (Quelle) | Stand PDFMy | Ergebnis |
|---|---|---|
| „Woher weiß ich, dass nichts hochgeladen wird?“ (Foren zu Online-PDF-Diensten) | vorher nur Versprechen | **umgesetzt:** „… Mehr → Datenschutz selbst prüfen“ zeigt Verbindungen und gesendete Bytes live, Online/Offline-Zustand, Anleitung zum Selbsttest. Passt: Punkt 1, 2, 4 |
| Kantenerkennung bei hellem Untergrund (Kritik an Adobe Scan) | eigene Kantenerkennung | **geprüft, kein Handlungsbedarf:** Testbilder dunkler Tisch, helles Holz, heller und weißer Tisch, Schatten, starkes Rauschen → max. 0,5 % Eckabweichung. Erst unter ca. 5 Helligkeitsstufen Unterschied versagt sie (wie jede Erkennung); dann Ecken von Hand ziehen |
| Trennblätter für Stapel (Kodak/Fujitsu-Patchcode) | QR-Trennblatt + Erkennung am Inhalt | **passt, umgesetzt 21.10.2026:** Patchcode-Blätter (Typ 1, 2, 3, 4, 6, T) werden lokal erkannt – vorhandene Blätter aus dem Büro funktionieren weiter; eigenes Patchcode-T-Blatt zum Drucken. Kein Server, kein Upload, keine Bedienung nötig (Punkt 1, 2, 4). Acrobat erkennt Patchcodes nicht, sonst nur kostenpflichtige Erfassungssoftware |
| Virtueller Drucker „Als PDF drucken in PDFMy“ (Kritik an PDFgear) | Windows hat „Microsoft Print to PDF“; Ordner überwachen nimmt die Datei auf | passt grundsätzlich (lokal über pdfmy Scan), aber Druckertreiber + Signatur = großer Aufwand; zurückgestellt, Entscheidung GF |
| Handschrift erkennen | Tesseract liest Druckschrift | passt nur lokal; heute gibt es kein freies, lokal im Browser lauffähiges Modell mit brauchbarer Qualität für Deutsch → beobachten |
| Formulare/PowerPoint in Acrobat, Foxit, PowerPoint | Skripte simuliert ausgeführt (Summe, MwSt., Format 1.234,56 €, E-Mail/IBAN/PLZ-Prüfung), PPTX-Struktur geprüft (Inhaltstypen, Verweise, Kennungen) | ohne Fehler; Test auf echten Geräten steht noch aus |
| Nachprüfbar, dass das ausgelieferte Programm dem veröffentlichten Stand entspricht (kein Mitbewerber bietet das; ISO-Maßnahme M10) | bisher nur Quellcode auf GitHub | **passt, umgesetzt:** Prüfsummenliste je Release (pruefsummen.txt, sha256sum-Format), Fingerabdruck im Release-Protokoll auf GitHub, Abgleich der laufenden Programmdateien im Dialog „Datenschutz selbst prüfen“. Statische Datei, kein Server, kein Upload (Punkt 1, 2, 4, 5) |

### Entschieden 25.10.2026: pdfmy Scan auf Rechnern mit mehreren Benutzern (Terminalserver, Mac/Linux mit mehreren Konten)
**Anlass (Lückensuche 25.10.2026):** pdfmy Scan lauscht auf 127.0.0.1:52880. Auf einem Rechner mit mehreren gleichzeitig angemeldeten Benutzern (Windows-Terminalserver/RDS, Mac mit schnellem Benutzerwechsel, Linux mit mehreren Konten) ist diese Adresse für **alle** Benutzer erreichbar. Ein Prozess eines anderen Benutzers konnte ohne Origin-Kopf u. a. `/attachment` (zuletzt geöffnete Datei), `/log`, `/open-local`, `/quit`, `/sign` (Signatur mit dem Zertifikat des Opfers) und `/maildraft` aufrufen. Zweitens belegte der zuerst angemeldete Benutzer den Port: Scans und PDF-Doppelklicks des zweiten Benutzers landeten bei ihm, sein PDFMy im Browser sprach mit dem Helfer des anderen.
**Geprüfte Wege:** (a) Geheimnis je Sitzung, das jede Anfrage mitschickt – verworfen als alleinige Lösung: die Web-App im Browser kann keine Datei des Benutzers lesen, das Geheimnis käme also nur über eine Kopplung (Einmal-Code) in den Browser – zusätzlicher Bedienschritt (Punkt 4). (b) **Gewählt: Besitzer der Gegenverbindung prüfen.** Bei jeder Verbindung ermittelt pdfmy Scan, welchem Prozess das andere Ende gehört, und lässt nur Prozesse **desselben Benutzers in derselben Sitzung** zu – alle anderen erhalten 403, noch bevor der Inhalt gelesen wird. Windows: Verbindungstabelle (GetExtendedTcpTable) → Prozess → Benutzer-SID und Sitzungsnummer. Linux: /proc/net/tcp nennt den Besitzer (UID) jeder Verbindung. Mac: lsof, eingeschränkt auf die Prozesse des eigenen Benutzers. Kann der Besitzer nicht ermittelt werden, wird abgelehnt. (c) **Port je Benutzer:** Ist 52880 belegt, nimmt pdfmy Scan den nächsten freien Port bis 52889 und schreibt ihn in seinen Datenordner (nur für den eigenen Benutzer lesbar). Die Web-App fragt zuerst den zuletzt gefundenen Port und sucht sonst 52880–52889 ab; die Helfer der anderen Benutzer antworten 403, der eigene antwortet. Doppelklick, Druck-Dienst, Update und Deinstallation sprechen über die Port-Datei bzw. dieselbe Suche den eigenen Helfer an.
**Restrisiko (vorgemerkt):** Ein anderer Benutzer könnte vorsätzlich ein falsches Programm auf 52880 starten, das jedem antwortet. Abhilfe bräuchte eine Kopplung mit Einmal-Code (Weg a) – eigener Umbau, nur bei Bedarf (Terminalserver mit nicht vertrauenswürdigen Benutzern). Auf Einzelplatzrechnern ändert sich nichts.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt, verbessert: Dateien, Signaturen und Protokoll sind jetzt auch gegen andere Benutzer desselben Rechners geschützt |
| 2 Kein Server, keine Fremddienste | passt: nur 127.0.0.1, CSP erlaubt `http://127.0.0.1:*` bereits; keine neue Verbindung nach außen |
| 3 Ohne Tracking | passt: die Prüfung nutzt nur Angaben des Betriebssystems über die eigene Verbindung, nichts wird gespeichert oder gesendet |
| 4 Einfach | passt: keine Einstellung, keine Kopplung; der Benutzer merkt nichts, auf Terminalservern funktioniert PDFMy jetzt für jeden Benutzer |
| 5 Prüfbar | passt: Test mit Prozess eines anderen Benutzers (403) und eigenem Browser (200), zweiter Helfer auf eigenem Port; Nachweis in docs/ISO-Konformitaet.md |
| 6 Wenig aktive Inhalte | passt (betrifft keine PDF) |
**Entscheidung:** umsetzen (Lückensuche 25.10.2026), pdfmy Scan 1.15.0 (Windows) und 1.7.0 (Mac/Linux).

### Entschieden 31.10.2026: PDFMy-App für Android (Tablet und Handy) mit Scannersuche im Netzwerk
**Anlass (GF 31.10.2026):** „Wir müssen eine Lösung für Tablets finden. So einfach wie möglich installierbar, die App soll auch auf dem Tablet den Scanner im Netzwerk finden.“ Im Browser ist das nicht lösbar: Eine Webseite darf das Netz nicht durchsuchen (mDNS, WSD-Rundruf) und Scanner wegen CORS und gemischter Inhalte nicht ansprechen; pdfmy Scan läuft nicht auf Tablets.
**Vorschlag:** Android-App aus dem Play Store. Für den Nutzer: installieren, öffnen, „Scannen“, Scanner antippen.
**Aufbau:** Die App enthält dieselbe PDFMy-Oberfläche wie die Website als eingebaute Dateien (Capacitor, WebView), also offline und ohne zweite Codebasis für die Oberfläche. Ein kleines natives Modul übernimmt, was pdfmy Scan am PC tut: Suche (Bonjour/NsdManager für eSCL, WSD-Rundruf) und Scan (eSCL, WSD). Die Web-App spricht es über dieselbe Schnittstelle an wie pdfmy Scan, sodass Scan-Fenster und Abläufe gleich bleiben. Dazu „Öffnen mit“ und „Teilen“ für PDFs.
**Beleg für den Protokollumfang:** Die Protokolle der echten Geräte (Brother MFC-9142CDN, EPSON L5290) zeigen Fund über WSD und „0 eSCL“. Nur eSCL (AirScan) reicht daher nicht; die WSD-Logik aus tools/pdfmy-scan/Wsd.cs wird übertragen.
**Reihenfolge:** (1) Android-Gerüst mit Oberfläche und Dateiöffnen. (2) Scannersuche und Scan, Test mit echtem Tablet im Netz der GF. (3) Veröffentlichung im Play Store. (4) iPad getrennt prüfen: braucht Mac und Apple-Konto, WSD-Rundruf nach bisheriger Kenntnis zusätzlich eine Apple-Genehmigung (vor dem Bau klären).
**Grenzen:** Ein Scanner im anderen Netz oder hinter Gäste-WLAN wird nicht gefunden. Nur wenn der Scanner weder eSCL noch WSD im Netz anbietet, bleibt die Kamera. Updates laufen über den Play Store, sind also langsamer als auf der Website.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Scans gehen nur vom Scanner im eigenen Netz aufs Gerät, kein Upload. Play-Store-Datenschutzangabe: keine Datenerhebung; kein Analyse- oder Absturz-SDK |
| 2 Kein Server, keine Fremddienste | passt mit Auflage: Oberfläche ist eingebaut, pdfmy.de bleibt statisch; der Store ist nur Vertriebsweg (Google-Konto des Nutzers wie bei jeder App) |
| 3 Kostenlos, ohne Konto, ohne Werbung | passt für den Nutzer. Einmalige Gebühr und Entwicklerkonto trägt die Mentor GmbH |
| 4 So einfach wie möglich | passt: das ist der Zweck – keine Konsole, kein Zusatzprogramm, kein PC |
| 5 Normgerecht und prüfbar | passt mit Auflage: gleiche PDF-Erzeugung; Quelltext im Repo; Barrierefreiheit (TalkBack) und Test auf echtem Gerät; Lizenzprüfung für PolyForm NC im Store durch GF offen |
| 6 Wenig aktive Inhalte | passt (betrifft keine PDF) |
| 7 Besser als der Wettbewerb | passt: Scannen ohne Herstellersoftware, ohne Konto |
**Entscheidung:** Android zuerst umsetzen (Auftrag GF 31.10.2026). **Offen, nur durch GF:** Google-Play-Entwicklerkonto der Mentor GmbH; Freigabe für die Installation der Android-Bauumgebung; ein Android-Tablet zum Testen im Netz mit den Scannern.

### Entschieden 25.10.2026: Bug-Melder ausbauen
**Anlass (GF 25.10.2026):** „Bug-Melder einbauen“. Vorhanden war „Mehr → Problem melden“ (E-Mail mit Versionen und Protokoll, Unkenntlichmachen, Vorschau). Lücken: schwer zu finden (nur im Menü „Mehr“); Programmfehler werden nur still protokolliert, PDFMy bietet nie von sich aus das Melden an; nur ein Freitextfeld (keine Art, keine Schritte zum Nachstellen, kein erwartetes Ergebnis); bei Programmfehlern keine Aufrufkette; von Hilfe-, Scanner- und Werkzeugseiten aus kein Weg zum Melden.
**Umfang:** (1) Knopf „Fehler melden“ dauerhaft in der Fußleiste. (2) Nach einem unerwarteten Programmfehler einmal je Sitzung ein Hinweis unten „Da ist etwas schiefgelaufen – Fehler melden / Schließen“; der Fehler ist im Bericht vorbelegt; harmlose Meldungen (Browser-Erweiterungen fremder Herkunft, abgebrochene Downloads, ResizeObserver) lösen ihn nicht aus. (3) Formular: Art (Fehler / Verbesserungsvorschlag), „Was haben Sie gemacht?“, „Was ist passiert?“, „Was hätten Sie erwartet?“ – alles freiwillig. (4) Technik im Bericht: Fehler mit gekürzter Aufrufkette (Pfade unkenntlich), Anzahl der Fehler seit dem Start. (5) Hilfe- und Webseiten: Link „Fehler melden“ öffnet PDFMy mit dem Melde-Fenster (`?melden`).
**Versand unverändert (aufgehoben 22.11.2026, siehe „Meldungen direkt an pdfmy.de“):** E-Mail aus dem eigenen Mailprogramm des Nutzers (Outlook-Entwurf oder mailto); gesendet wird nur, wenn er selbst auf „Senden“ klickt. Kein Meldeserver, kein Fehlerdienst (Sentry o. Ä.), kein automatisches Senden, keine Bildschirmfotos (könnten Dokumentinhalte zeigen).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: nichts wird automatisch gesendet; Bericht ohne Dokumente, Unkenntlichmachen voreingestellt, Vorschau vor dem Senden |
| 2 Kein Server, keine Fremddienste | passt: E-Mail über das Mailprogramm des Nutzers |
| 3 Ohne Tracking | passt: keine automatische Fehlerübermittlung |
| 4 Einfach | passt: ein sichtbarer Knopf, vorbelegter Fehler, Felder freiwillig |
| 5 Prüfbar | passt: axe für Fußleiste, Hinweis und Fenster; Browser-Test mit ausgelöstem Fehler |
| 6 Wenig aktive Inhalte | passt (betrifft keine PDF) |
**Entscheidung:** umsetzen (Auftrag GF 25.10.2026).

### Entschieden 25.10.2026: datensparsamer Download-Zähler für pdfmy Scan
**Anlass (GF 25.10.2026):** IONOS WebAnalytics zeigt Besucher (900 seit 14.10.2026), aber keine Downloads: Es listet nur die 20 meistbesuchten Adressen, die .exe/.zip/.sh tauchen dort nicht auf. Rohprotokolle legt IONOS für pdfmy.de nicht im Webspace ab (geprüft in allen drei Hosting-Verträgen), eine Protokollauswertung entfällt.
**Geprüfte Wege:** (a) Zählskript auf dem Server (PHP, Datenbank) – verworfen, Leitplanke 2 (nur statische Dateien). (b) Fremddienst (Matomo-Cloud, Google Analytics) – verworfen, Leitplanken 2 und 3. (c) Eindeutige Kennung je Installation – verworfen, nicht datensparsam und für die Frage „wie oft heruntergeladen“ unnötig. (d) **Gewählt:** Beim Download ruft der Service Worker zusätzlich eine leere, statische Zählseite je Plattform ab (`download/zaehlung/windows.html`, `mac.html`, `linux.html`, `erweiterung.html`). IONOS WebAnalytics wertet sie wie jeden Seitenabruf aus – ohne Cookie, ohne Kennung, ohne zusätzliche Daten (nur die ohnehin entstehenden, von IONOS gekürzten Protokolldaten). Die Seiten sind kurz und eindeutig benannt und erscheinen in „Meist besuchte Seiten“ bzw. per Export.
**Grenzen:** Gezählt wird ein Klick auf „Herunterladen“, keine Installation. Nicht gezählt werden: automatische Updates von pdfmy Scan (laufen am Browser vorbei, gewollt), der allererste Besuch, bevor der Service Worker aktiv ist, Direktaufrufe per Terminal (curl) und die Desktop-Ausgabe. Zahlen sind daher eine Untergrenze.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: keine Dokumente, keine Eingaben, nur ein leerer Seitenabruf beim ohnehin stattfindenden Download |
| 2 Kein Server, keine Fremddienste | passt: statische Dateien auf pdfmy.de, keine neue Verbindung (CSP unverändert) |
| 3 Ohne Tracking | passt mit Auflage: keine Kennung, kein Cookie, keine Zusammenführung; Erwähnung in Datenschutzerklärung Nr. 3 und Hilfe |
| 4 Einfach | passt: für Nutzer unsichtbar, Download unverändert |
| 5 Prüfbar | passt: Zählseiten im Quelltext und in den Prüfsummen, Browser-Test |
| 6 Wenig aktive Inhalte | passt: Zählseiten ohne Skript |
**Entscheidung:** umsetzen (Auftrag GF 25.10.2026).

### Umgesetzt 24.10.2026: PDFMy am Handy beim Öffnen von PDFs anbieten (Android-Teilen-Ziel)
**Anlass (GF 24.10.2026):** Android und iPhone bieten PDFMy beim Öffnen einer PDF nicht an. Ursache: file_handlers gelten nur für Desktop-Chrome. Android: Web Share Target der installierten App; iOS: für Web-Apps nicht vorgesehen (nur native App aus dem App Store – Entscheidung GF, Kosten Apple Developer Program, Prüfverfahren, Pflege einer zweiten Codebasis).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Service Worker nimmt die Datei im Browser entgegen, eigener Zwischenspeicher, nach Übernahme gelöscht; fehlt der Service Worker, leitet der Server ohne Verarbeitung zurück |
| 2 Kein Server | passt |
| 3 Kostenlos, ohne Konto | passt |
| 4 Einfach | passt: „Teilen → PDFMy“, wie bei nativen Apps |
| 5 Normgerecht und prüfbar | passt: W3C-Web-Share-Target, Browser-Test |
| 6 Wenig aktive Inhalte | passt |
**Umgesetzt (app-v194).** Offen: Test auf echtem Android-Gerät; Entscheidung GF zu einer iOS-App.

### Entschieden 24.10.2026: sichere Update-Strategie – Stufe 1
**Ausgangslage:** `tools\deploy.ps1` testet (npm test), baut und lädt direkt nach pdfmy.de – ohne Probelauf im Browser und ohne Rückweg; ein Fehler erreicht sofort alle Nutzer (Service Worker lädt zuerst übers Netz). pdfmy-Scan.exe wird bei jedem Ausrollen neu signiert, auch unverändert (Signaturkontingent, Fehlerquelle). pdfmy Scan prüft vor einem Update nur den SHA-256-Wert aus `download/version.json` – vom selben Server wie die Datei; wer den Server übernimmt, kann beides tauschen.
**Stufe 1 (umgesetzt 24.10.2026):**
1. **Probelauf** (`tools/smoke.js`): Nach dem Build und vor dem Hochladen wird die fertige Website lokal ausgeliefert und in Headless-Chrome geprüft – Startseite ohne Skriptfehler, PDF öffnen, als PDF und als PDF/A erzeugen, Vorabprüfung, Handyansicht ohne seitlichen Überlauf, Service Worker registriert. Rot → kein Upload. `-TestUrl` prüft eine schon hochgeladene Testadresse; `-Target test` lädt in ein Testverzeichnis (sobald die Testadresse eingerichtet ist, `testDir` in `tools/site.json`).
2. **Rückweg** (`deploy.ps1 -Rollback [Stand]`): Jede Veröffentlichung wird als ZIP in `.deploy/releases` aufbewahrt (letzte 5); der Rückweg lädt eine frühere Fassung wieder hoch und protokolliert das in `docs/RELEASES.md`.
3. **Nur bei Änderung signieren:** Der Hash der unsignierten exe wird mit dem letzten Stand verglichen; unverändert wird die schon signierte Datei wiederverwendet.
4. **pdfmy Scan prüft vor jedem Update die Signatur** (ab 1.13.0): gültige Authenticode-Signatur, Herausgeber „Mentor GmbH“, keine ältere Version – sonst wird nicht installiert. Grenze: pdfmy Scan für Mac/Linux (Perl-Skript, nicht signiert) prüft weiter nur den SHA-256-Wert.
5. **Auslegung auf 100.000 Nutzer** (Vorgabe GF 24.10.2026):
   - **Service Worker lädt nur geänderte Dateien.** Vorher bekam jede Veröffentlichung einen neuen Versionsnamen, und der Offline-Speicher wurde komplett verworfen: jedes Gerät lud gemessen **21,6 MB** neu (1,9 MB App-Dateien, 15,9 MB Bibliotheken, Rest Seiten/Bilder), dazu erneut jede schon genutzte OCR-Sprache (1–2 MB je Sprache). Jetzt bleibt der Speicher bestehen; beim Update wird jede Datei mit ihrer SHA-256-Prüfsumme aus `pruefsummen.json` (40 KB) verglichen. Gemessen (Test mit einer geänderten Datei): **0,41 MB** statt 21,6 MB. Der erste Wechsel auf das neue Verfahren übernimmt unveränderte Dateien aus den alten Speichern.
   - **pdfmy Scan:** Prüfzeitpunkte mit Zufallsversatz (erste Prüfung 1–16 min nach dem Start, dann alle 6 h ± 45 min statt bei allen 30 s nach dem Hochfahren); Freigabe in Stufen über `rollout` in `download/version.json` (`deploy.ps1 -ScanRollout 10` → automatisch nur 10 % der Installationen, anhand einer stabilen Zufallszahl je Installation; „Nach Updates suchen“ von Hand bekommt das Update immer). Versionen vor 1.13.0 kennen das Feld noch nicht.
   - **Datenvolumen je Veröffentlichung bei 100.000 aktiven Geräten (Abschätzung):**

     | | vorher | nachher |
     |---|---|---|
     | Web-App je Gerät | ≈ 21,6 MB (+ genutzte OCR-Sprachen) | ≈ 0,05 MB (sw.js 6 KB + Prüfsummen 40 KB) + geänderte Dateien, typisch 0,1–2 MB |
     | Web-App gesamt | ≈ 2,2 TB | ≈ 15–200 GB |
     | pdfmy Scan (0,46 MB) | alle gleichzeitig, bis 46 GB in wenigen Minuten | gleiche Menge, aber über Stunden bzw. Tage verteilt |

     Mit dem geplanten Release-Takt (wöchentlich statt mehrmals täglich) sinkt das Monatsvolumen auf grob **0,1–1 TB**. Der laufende Betrieb kommt hinzu: je Besuch prüft der Browser die App-Dateien nur auf Änderung (Antwort „304“, wenige KB) und fragt je offenem Fenster alle 10 min `sw.js` ab (6 KB).
   - **IONOS-Grenzen (zu klären, nicht geprüft):** Der Webspace-Tarif nennt Datenverkehr meist „inklusive“, begrenzt aber gleichzeitige Verbindungen bzw. Prozesse und kann bei Lastspitzen drosseln. Vor dem Wachstum auf 100.000 Nutzer die Vertragsbedingungen (Fair Use, gleichzeitige Verbindungen, Bandbreite) bei IONOS schriftlich bestätigen lassen.
   - **CDN später (Entscheidung GF):** sinnvoll ab hoher gleichzeitiger Last. Passt zu den Leitplanken nur mit Auflagen: **unter der eigenen Domain** (pdfmy.de bleibt Ursprung, CSP unverändert, keine Fremdadresse im Browser), **nur statische Dateien**, **EU-Standort und EU-Anbieter**, **kein Tracking, keine Cookies, Protokolle minimal/kurz**, Auftragsverarbeitungsvertrag, Hinweis in der Datenschutzerklärung (IP-Adressen gehen dann auch an den CDN-Anbieter – Punkt 1 betrifft Dokumente, nicht Abrufe der Programmdateien; trotzdem transparent machen). Prüfsummen und „Datenschutz selbst prüfen“ bleiben wirksam, weil die Dateien unverändert ausgeliefert werden.

**Geplant (Stufe 2/3, Entscheidung GF):** fester Release-Takt (z. B. dienstags, Sicherheitskorrekturen sofort), Updates von pdfmy Scan in Ringen (erst Mentor/Haus iT, nach 48 h alle), Freigabe neuer pdfmy-Scan-Versionen durch die GF, Übersetzungen mit günstigerem Modell und festem Glossar einmal je Release, SFTP nur mit Schlüssel (Maßnahme M11), Zwei-Faktor-Anmeldung beim Signierkonto.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Probelauf lokal; Nutzerdaten sind nicht betroffen |
| 2 Kein Server | passt: weiterhin nur statische Dateien; Testadresse ist ebenfalls statisch |
| 3 Kostenlos, ohne Konto | passt; senkt Betriebskosten (weniger Signaturen) |
| 4 Einfach | passt: für Nutzer unsichtbar; Update-Ablehnung mit klarer Meldung |
| 5 Normgerecht und prüfbar | passt: Änderungs- und Freigabemanagement (ISO 27001 A.8.32), Integrität der Software (A.8.24, A.8.19), Protokoll in RELEASES.md |
| 6 Wenig aktive Inhalte | nicht betroffen |
**Entscheidung:** Stufe 1 umsetzen (Auftrag GF 24.10.2026).

### Entschieden 23.10.2026: Vorabprüfung („Preflight“) mit Profilen beA/ERV, ePA, BITV/PDF/UA, GoBD-Archiv
**Anlass (Recherche Berufsgruppen 23.10.2026):** Anwälte müssen eine umgewandelte PDF vor dem Versand prüfen (BGH II ZB 5/24, 12/2024); Gerichte lehnen Dateien nach ERVB 2025 ab (Schriften, JavaScript, Anhänge, Dateiname, 200 MB). Arztpraxen: ePA nimmt nur PDF/A bis 25 MB. Behörden: BITV 2.0/EN 301 549, Prüfung durch BFIT-Bund. Steuerberater: GoBD-Archiv, Verfahrensdokumentation. Mitbewerber bieten Preflight nur in Acrobat Pro (Abo) oder Spezialsoftware.
**Vorschlag:** „… Mehr → Vorabprüfung …“ und Werkzeug-Kachel: Profil wählen → Ampelbericht (✓ erfüllt, ✗ Fehler, i Hinweis) für die Datei, die gespeichert würde → „Automatisch beheben“ (je Profil: beA-tauglich speichern, PDF/A klein, barrierefrei machen, PDF/A) → „Bericht als PDF speichern“ (Nachweis für Akte/Verfahrensdokumentation, mit SHA-256-Fingerabdruck und Zeitpunkt). Bausteine vorhanden: BeaCheck (ERVB 2025), PdfACheck (PDF/A-2b-Kurzprüfung), A11yCheck (PDF/UA, Matterhorn-Auswahl).
**Grenzen:** Kurzprüfung, keine vollständige Validierung (dafür veraPDF); ERVV-Änderung vom 22.06.2026 noch nicht ausgewertet; ePA-Metadaten (Dokumenttyp) setzt das Praxisverwaltungssystem.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Prüfung und Bericht lokal |
| 2 Kein Server | passt |
| 3 Kostenlos, ohne Konto | passt |
| 4 Einfach | passt: ein Dialog, Profil vorbelegt nach Edition/letzter Wahl, „Automatisch beheben“ |
| 5 Normgerecht und prüfbar | passt mit Auflage: Bericht nennt Grundlage und Grenzen; Ergebnisse gegen veraPDF an Testdateien abgleichen |
| 6 Wenig aktive Inhalte | passt: Bericht ohne Skripte |
**Entscheidung:** umsetzen (Auftrag GF 23.10.2026). **Umgesetzt 23.10.2026 (app-v187):** js/preflight.js mit vier Profilen, Dialog mit Ampel, „Automatisch beheben“, Bericht als PDF mit SHA-256. Abgleich mit veraPDF am Word-Original: Titel/DisplayDocTitle (7.1-9) übereinstimmend; fehlende PDF/UA-Kennung (5-1) im Profil „Barrierefrei“ jetzt Fehler statt Hinweis. BGH-Beschluss nur intern zitiert (nicht im Original geprüft).

### Entschieden 23.10.2026: „PDF barrierefrei machen“ (Anlass: Barrierefreiheitsstärkungsgesetz, BFSG, seit 28.06.2025)
**Stand vorher:** „Als PDF/A speichern“ erzeugt bereits ein formal gültiges PDF/UA-1 (veraPDF), aber inhaltlich dünn: jede Textzeile ist ein eigener Absatz `P` – keine Überschriften, Listen, Tabellen, kein Inhaltsverzeichnis. Screenreader lesen Zeile für Zeile; Tabellen sind nicht als Tabelle navigierbar. Bei Acrobat Pro kostet das „Automatisch taggen“, kostenlose Tools können es kaum.
**Vorschlag:** ein Befehl „PDF barrierefrei machen“ (Menü, Werkzeug-Kachel, Befehlssuche, im Dialog „Barrierefreiheit prüfen“):
1. Texterkennung, wo nötig; Gliederung aus js/reflow.js (dieselbe wie Lesemodus und PDF → Word).
2. Strukturbaum mit echten Tags: `H1`/`H2`, `P`, `L`/`LI`/`LBody`, `Table`/`TR`/`TH`/`TD` (Kopfzeile mit `Scope`), Reihenfolge = Lesereihenfolge.
3. Lesezeichen (Inhaltsverzeichnis im PDF) aus den Überschriften; Titel und Dokumentsprache gesetzt, Titel wird angezeigt.
4. Ergebnis als PDF/A-2b + PDF/UA-1; danach automatisch die eigene Prüfung auf der gespeicherten Datei mit Ergebnis („x von y Punkten erfüllt“).
**Grenzen (ehrlich in der Hilfe):** Bilder und Grafiken in Scans bleiben Teil des Seitenbilds (Artefakt) – Alternativtexte gibt es für eingefügte Bilder, Unterschriften und Stempel; komplexe Layouts werden vereinfacht; automatisch getaggte Dokumente sollten bei Veröffentlichung stichprobenartig mit Screenreader geprüft werden (wie bei jedem Werkzeug).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Gliederung, Texterkennung, Strukturbaum lokal |
| 2 Kein Server | passt |
| 3 Kostenlos, ohne Konto | passt |
| 4 Einfach | passt: ein Befehl, keine Einstellungen; vorhandenes „Als PDF/A speichern“ bleibt |
| 5 Normgerecht und prüfbar | passt mit Auflage: jede Änderung mit veraPDF (PDF/UA-1 und PDF/A-2b) gegen Testdokumente (Brief, Rechnung mit Tabelle, Aufzählung, mehrseitig mit Überschriften) |
| 6 Wenig aktive Inhalte | passt: keine Skripte |
**Entscheidung:** umsetzen (Auftrag GF 23.10.2026). **Umgesetzt 23.10.2026 (app-v184):** Gliederung H1/H2, P, L/LI/LBody, Table/TR/TH(Scope)/TD; Kopf-/Fußzeilen und Seitenzahlen als Artefakt; Lesezeichen aus Überschriften; Prüfbericht nach dem Speichern. veraPDF PDF/UA-1 und PDF/A-2b bestanden für Rechnung mit Tabelle, Angebot mit Aufzählung und Tabelle, gescannte Rechnung, dreiseitige Satzung mit Kopf-/Fußzeile. **Screenreader-Test 23.10.2026 (app-v185):** NVDA 2026.2 in Edge liest Überschriften mit Ebene, Listen und Tabellen; Listenzeichen jetzt als `Lbl`.

### Entschieden 23.10.2026: weitere kostenlose Office-Programme und Cloud-Ordner (Nextcloud & Co.) – wie ONLYOFFICE
Wunsch: Verbindung zu kostenlosen Office-Anbietern, zu Nextcloud und weiteren – so wie bei ONLYOFFICE (über pdfmy Scan, auf dem Rechner).

| Variante | Daten bleiben … | Ergebnis |
|---|---|---|
| Weitere Office-Programme auf dem Rechner: SoftMaker FreeOffice (TextMaker), Apache OpenOffice, Inkscape; Textprogramme bekommen das gegliederte Word-Dokument aus PDFMy | auf dem Rechner | **passt, umgesetzt:** wie ONLYOFFICE – pdfmy Scan erkennt, legt lokal ab, startet (Punkt 1, 2, 4) |
| WPS Office | auf dem Rechner, Programm drängt zur Anmeldung in der Kingsoft-Cloud | nicht angeboten (Datenschutz-Bedenken; Nutzer kann die Datei selbst öffnen) |
| **Cloud-Ordner über das Sync-Programm des Nutzers** (Nextcloud, ownCloud, Seafile, Dropbox, OneDrive, Google Drive, iCloud): pdfmy Scan findet die Sync-Ordner, „In Cloud-Ordner speichern“ legt die PDF dort ab | auf dem Rechner; das Sync-Programm des Nutzers überträgt sie an **seinen** Speicher | **passt mit Auflage:** Ausnahme aus Punkt 1 („Kunde speichert in einem Ordner seiner Wahl“) – nur auf Klick, nie automatisch, im Dialog klar gesagt, dass das Sync-Programm die Datei hochlädt; PDFMy selbst baut keine Verbindung auf, CSP unverändert (Punkt 2), kein Konto in PDFMy (Punkt 3) |
| Direkte Anmeldung an Nextcloud/WebDAV/Google/Dropbox aus dem Browser | beim Anbieter | **verworfen:** CSP müsste beliebige Server zulassen, Zugangsdaten im Browser, Upload durch PDFMy (Punkt 1–3) |
| Online-Office (Google Docs, Microsoft 365 im Browser, ONLYOFFICE Docs/Collabora Online auf einem Server) | beim Anbieter bzw. Server | verworfen (Punkt 1, 2) – die Desktop-Programme derselben Anbieter sind angebunden |

### Prüfung 22.10.2026 (3): Was Nutzer bei Mitbewerbern vermissen oder kritisieren
Grundlage: Recherche 22.10.2026 (Herstellerseiten Adobe/Foxit/iLovePDF/Stirling-PDF, Fachpresse borncity/WinFuture/PC-WELT/IT Brief, Adobe-Community, r/sysadmin, Trustpilot). Ein Vergleichstest von Stiftung Warentest oder c't aus 2025/2026 war nicht zu finden.

**Kritik an Mitbewerbern – wo PDFMy schon besser ist:** Abo-Preise und Lizenzentzug (Adobe: Preiserhöhung 2026, alte Kauflizenzen entzogen, automatische Verlängerung von Probeabos), Limits für kostenlose Nutzer (iLovePDF 100 MB/Tageslimit, Smallpdf), Upload-Zwang (Online-Dienste von PDF24, iLovePDF, Smallpdf), Werbung (PDF24 online), KI mit Cloud-Upload (Acrobat-KI ab Werk an, PDFgear Copilot online). **Achtung:** Foxit bietet seit 2026.2 lokale KI, auch im kostenlosen Reader – „KI ohne Upload“ ist kein Alleinstellungsmerkmal mehr; Vorsprung halten wir über „gar nichts verlässt den Rechner, selbst prüfbar“.

| Wunsch / Kritik | Stand PDFMy vorher | Ergebnis |
|---|---|---|
| Formulare aus gespeicherten eigenen Daten ausfüllen (Acrobat nur in der Handy-App) | fehlte | **passt, umgesetzt:** „Meine Angaben“ – nur im Browser gespeichert, nie übertragen, nur leere Felder, „Alle löschen“ (Punkt 1–4). Auflage: Hinweis für gemeinsam genutzte Geräte im Dialog |
| Lesemodus mit Textumbruch auf dem Handy (Acrobat Liquid Mode: Cloud, max. 200 Seiten) | fehlte | **passt, umgesetzt:** lokal aus Textebene/OCR, ohne Seitenbegrenzung (Punkt 1, 2, 4) |
| Automatisches Schwärzen (Foxit Smart Redact kostenpflichtig) | IBAN, E-Mail, Telefon, Steuer-ID, Geburtsdatum, SV-Nr. | **passt, erweitert:** Namen nach Anrede, Straße/Hausnummer, PLZ/Ort; bleibt Vorschlag mit Prüfung durch den Nutzer |
| Dateinamen automatisch aus dem Inhalt | vorhanden (Datum_Typ_Absender_Betreff) | kein Handlungsbedarf; eigene Namensvorlage → beobachten |
| Belege nach DATEV | DATEV-XML (Belegbilder) + Belegliste CSV vorhanden | Buchungsstapel EXTF zurückgestellt: nur mit geprüfter DATEV-Spezifikation (Formatfehler → falsche Buchungen) |
| Formularfelder automatisch erkennen (Stirling-PDF 3.0) | vorhanden (Schreiblinien, Kästen, Ankreuzfelder) | kein Handlungsbedarf |
| Aufteilen nach Inhalt (iLovePDF) | vorhanden (Anrede, Datum, Absender, Seite 1 von n) | kein Handlungsbedarf |
| Bearbeiten per Anweisung in natürlicher Sprache (Acrobat, Cloud) | Befehlssuche Strg+K mit Synonymen, KI-Assistent lokal | passt nur lokal (Browser-KI/lokale KI) → später prüfen |
| Arbeitsraum mit Fragen über viele Dokumente (Acrobat PDF Spaces, Foxit) | Fragen an ein Dokument (lokale KI) | passt nur lokal, Speichergrenzen im Browser → beobachten |
| Handschrift erkennen | Druckschrift | weiterhin kein brauchbares lokales Modell für Deutsch → beobachten |
| Qualifizierte elektronische Signatur (QES) | fortgeschrittene Signatur, PAdES, Prüfung | braucht Vertrauensdiensteanbieter (Konto, oft kostenpflichtig) → verletzt Punkt 2/3; höchstens später Übergabe nur des Hashwerts auf ausdrücklichen Wunsch – Entscheidung GF |
| Layoutverlust bei PDF → Word (alle kostenlosen Tools) | gemessen 23.10.2026: jede Zeile ein Absatz, keine Überschriften/Tabellen | **passt, umgesetzt 23.10.2026:** Absätze, Word-Überschriften, Aufzählungen, Tabellen mit Originalbreiten – lokal (Punkt 1, 2), geprüft in Word und LibreOffice. Vergleich mit Acrobat/PDF24 offen (nicht installiert) |

### Umgesetzt (22.10.2026): Lesebestätigung für Unterschriftsanfragen per WhatsApp, Signal, Teams
**Wunsch:** Der Absender soll sehen, ob der Empfänger eine per Messenger verschickte Anfrage gelesen hat.
**Grenze:** Die Lesehaken von WhatsApp, Signal und Teams sind nur in deren App sichtbar; eine Abfrage durch PDFMy ginge nur mit Firmenkonto und Server (Business-API, Graph) – verletzt Punkt 1–3. Außerdem zeigen die Haken nur, dass die Nachricht angezeigt wurde, nicht, dass das Dokument gelesen ist.
**Vorschlag ohne Server:** (1) „Per Messenger senden“ in der Unterschriftsanfrage: PDF über das Teilen-Menü des Systems an WhatsApp/Signal/Teams, Vermerk „Gesendet“. (2) Hat der Empfänger alle Seiten in PDFMy durchgesehen, bietet PDFMy ihm an: „Dem Absender bestätigen, dass Sie es gelesen haben“ – ein Tipp öffnet seinen Messenger mit einer fertigen Nachricht samt Link pdfmy.de/#gelesen=… (Kennung der Anfrage, Zeit, Prüfwert; nichts vom Dokument). (3) Der Absender tippt in seinem Messenger auf den Link: PDFMy öffnet sich und setzt im Posteingangsbuch „Gelesen“ mit Uhrzeit. Der #-Teil eines Links wird nie an pdfmy.de übertragen.
| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: nur auf Wunsch des Empfängers, kein Dokumentinhalt im Link |
| 2 Kein Server | passt: Link mit #-Teil, Auswertung lokal |
| 3 Kostenlos, ohne Konto | passt |
| 4 Einfach | passt mit Auflage: je ein Tipp beim Empfänger und beim Absender; kein Zwang |
**Ehrlich zu sagen:** Ohne Mitwirkung des Empfängers ist eine Lesebestätigung über Messenger nicht möglich – sonst bräuchte es einen Server, der heimlich mitzählt (das wäre ein Tracking-Pixel, das wir bewusst nicht bauen).

### Umgesetzt (22.10.2026): Fotos scannen und zuschneiden
Wunsch: Fotos scannen (Farbe/Schwarzweiß), Scan zuschneiden, automatisch erkennen. **Passt:** alles lokal im Browser bzw. über pdfmy Scan, kein Upload (Punkt 1, 2); eine Auswahl „Art“ mit „Automatisch“ als Voreinstellung – der Nutzer muss nichts tun (Punkt 4); Fotos bleiben unverändert (keine Dokument-Aufbereitung).

### Umgesetzt (22.10.2026): Office-Programme anbinden (ONLYOFFICE, LibreOffice, Collabora, Word)
| Weg | Ergebnis |
|---|---|
| ONLYOFFICE → PDFMy: im Druckdialog den Drucker „PDFMy“ wählen | **passt, geht heute** – in der Hilfe beschrieben |
| PDFMy → Office-Programm nach Wahl: „… Mehr → In Office-Programm öffnen …“ (Wunsch 22.10.2026: der Nutzer entscheidet, mit welchem Programm er was macht) | **passt, wird gebaut:** pdfmy Scan erkennt die installierten Programme – ONLYOFFICE (PDF direkt bearbeiten), LibreOffice bzw. Collabora Office (Draw: PDF bearbeiten; Writer: als Textdokument), Microsoft Word (als Word-Dokument, Word wandelt um). Der Dialog zeigt nur Vorhandenes, merkt sich die Wahl; nichts installiert → Hinweis auf kostenlose ONLYOFFICE/LibreOffice. PDFMy erzeugt die aktuelle PDF, pdfmy Scan legt sie lokal unter %LOCALAPPDATA%\PDFMy\Office ab (nicht unter Dokumente – der Ordner liegt oft in OneDrive und würde die Datei ungefragt hochladen) und startet das Programm; Ergebnis im Programm mit „Speichern unter“ sichern. Zurück zu PDFMy über den Drucker „PDFMy“ (kein automatisches Zurückholen – vorhersehbar, einfach). Windows, Mac, Linux; die Datei verlässt den Rechner nicht |
| Plugin „In PDFMy öffnen“ in ONLYOFFICE Docs | zurückgestellt: GetFileToDownload funktioniert laut Hersteller in Desktop nicht; Lizenzfrage (AGPL) vorher klären |
| ONLYOFFICE Docs als Umwandlungs-Server | **verworfen:** Server im Netz verletzt Punkt 1 (wie KI-Server); lokal nur mit Docker – zu kompliziert (Punkt 4) |
| ONLYOFFICE DocSpace (Cloud) | **verworfen:** wäre ein Upload (Punkt 1) |
| Microsoft Office: Office-Add-in „An PDFMy senden“ (getFileAsync PDF) | zurückgestellt: braucht HTTPS-gehostete Add-in-Seite, Office im Web liefert kein PDF, Senden an 127.0.0.1 ungeklärt (Chrome „Local Network Access“); bis dahin Drucker „PDFMy“ |
| SoftMaker Office/FreeOffice, WPS Office, Apple Pages | kein PDF-Bearbeiten bzw. keine offene Schnittstelle – Weg zu PDFMy über den Drucker „PDFMy“; Apple Vorschau bleibt Systemprogramm |
| Google Docs, Microsoft 365 online, Collabora Online, openDesk/Nextcloud | **verworfen:** Server/Cloud (Punkt 1, 2) |
| Erweiterung „An PDFMy senden“ für LibreOffice (.oxt) und ONLYOFFICE-Plugin | passt grundsätzlich (lokal, offen); nach Rückmeldung der angeschriebenen Teams prüfen |

### Umgesetzt (22.10.2026): Website in 40 Sprachen für Suchmaschinen sichtbar
**Befund:** Die Webseiten (Hilfe, Werkzeug-Seiten, Presse …) werden immer auf Deutsch ausgeliefert und erst im Browser per JavaScript übersetzt. Auch pdfmy.de/…?lang=fr liefert deutsches HTML; kanonische Adresse immer deutsch, keine hreflang-Angaben, Sitemap nur 28 deutsche Adressen. Suchmaschinen finden die 39 Übersetzungen deshalb praktisch nicht; Crawler, die JavaScript ausführen (Google mit englischer Browsersprache), sehen unter der deutschen Adresse womöglich englischen Text.

**Lösung:** Beim Ausrollen werden die Webseiten je Sprache **vorab übersetzt** und als statische Seiten unter /<sprache>/ abgelegt (z. B. pdfmy.de/fr/pdf-verkleinern.html) – mit demselben Übersetzungsverfahren wie im Browser (headless Chrome auf dem Build-Rechner, nur geänderte Seiten neu). Jede Seite bekommt lang-Attribut, übersetzten Titel und Beschreibung, eigene kanonische Adresse und hreflang-Verweise auf alle 40 Fassungen (x-default = Deutsch); die Sitemap führt alle Fassungen. Die Sprachwahl auf diesen Seiten springt zur gleichen Seite in der anderen Sprache. Die deutschen Seiten bleiben, wie sie sind; für Menschen übersetzt die deutsche Seite weiter automatisch nach Browsersprache, für Suchmaschinen-Crawler nicht (sie folgen den hreflang-Verweisen). Die App selbst (Startseite) bleibt unverändert.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: betrifft nur öffentliche Webseiten, keine Nutzerdaten |
| 2 Kein Server | passt: statische Dateien, Übersetzung beim Build |
| 3 Kostenlos, ohne Tracking | passt |
| 4 So einfach wie möglich | passt: für Nutzer keine Änderung; teilbare Adressen je Sprache |
| 5 Normgerecht | passt: korrektes lang-Attribut (WCAG 3.1.1), axe-geprüft |
| 7 Besser als Wettbewerb | Wettbewerber haben Sprachfassungen je Adresse – das holen wir nach |

### Entschieden und umgesetzt (22.10.2026): virtueller Drucker „Drucken in PDFMy“
Ziel: In jedem Programm (Word, Browser, Warenwirtschaft) „Drucken“ → Drucker „PDFMy“ → das Dokument öffnet sich sofort in PDFMy.

| Plattform | Weg | Aufwand |
|---|---|---|
| Windows | pdfmy Scan legt mit **einer** Windows-Bestätigung (UAC) einen Drucker „PDFMy“ an – mit dem in Windows eingebauten Treiber „Microsoft Print to PDF“ und einem Anschluss, der in einen Ordner des Nutzers schreibt. pdfmy Scan bemerkt die fertige Datei, gibt ihr einen eindeutigen Namen und öffnet sie in PDFMy (vorhandener Weg wie beim Doppelklick). Kein eigener Treiber → keine Treibersignatur, keine Kernel-Komponente. Entfernen per Knopf. | ca. 1–1,5 Tage inkl. Tests (hier testbar) |
| Mac | Eintrag „In PDFMy öffnen“ im PDF-Menü des macOS-Druckdialogs (Ordner ~/Library/PDF Services, ohne Admin-Rechte), zeigt auf die vorhandene App „PDFMy“ | ca. 0,5 Tage, Test nur auf echtem Mac |
| Linux | zurückgestellt: Druckdialoge haben „In Datei drucken“; eigene CUPS-Warteschlange bräuchte Root | – |

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Druckdatei entsteht lokal, Übergabe nur an 127.0.0.1 |
| 2 Kein Server | passt: nur pdfmy Scan auf dem eigenen PC |
| 3 Kostenlos, ohne Konto | passt |
| 4 So einfach wie möglich | passt mit Auflage: ein Knopf „Drucker PDFMy einrichten“ in pdfmy Scan, eine Windows-Bestätigung, keine Konsole |
| 5 Normgerecht | passt: Ergebnis ist echtes PDF mit Text; als PDF/A speicherbar |
| 6 Wenig aktive Inhalte | passt: keine |
| 7 Besser als Wettbewerb | gleichauf mit Acrobat (Drucker nur im Abo) und PDF24; besser als PDFgear (kein Drucker); dazu sofort bearbeiten, OCR-frei durchsuchbar |

**Umsetzung:** Windows über pdfmy Scan 1.10.0 (Drucker je Benutzer, Ordner unter `C:\ProgramData\PDFMy\Druck\<SID>`, weil Windows Datei-Anschlüsse im Profil verbietet; auf Terminalservern nicht angeboten), Mac über pdfmy Scan 1.3.0 (PDF-Menü). **Risiken (im Prototyp geklärt):** (a) Mehrbenutzer-PCs und Terminalserver: der Drucker gilt für alle Benutzer – Druckdateien dürfen nicht in einem gemeinsamen Ordner landen (Lösung: Drucker je Benutzer „PDFMy (Name)“ mit eigenem Ordner, Zugriffsrechte nur für diesen Benutzer; auf Terminalservern zunächst nicht anbieten). (b) Zwei Druckaufträge kurz hintereinander: Datei sofort nach Abschluss wegbewegen. (c) Gruppenrichtlinien in Firmen können das Anlegen von Druckern verbieten → verständliche Meldung. (d) „Microsoft Print to PDF“ kann abgeschaltet sein → pdfmy Scan prüft und erklärt das Einschalten.

### Entschieden 21.10.2026: KI nach eigener Wahl verbinden (ChatGPT, Claude, lokale KI)
Wunsch: Wer möchte, verbindet selbst eine KI – nur auf eigenen Wunsch, jederzeit ein- und ausschaltbar.

| Variante | Daten bleiben … | Passt zu den Leitplanken? |
|---|---|---|
| **KI des Browsers** (heute) | auf dem Gerät | ja |
| **Lokale KI auf dem eigenen PC** (z. B. Ollama, LM Studio – Adresse localhost) | auf dem eigenen Rechner | ja – Verbindung nur zum eigenen Rechner wie pdfmy Scan; keine Fremddienste, kein Konto |
| **KI-Server im eigenen Firmennetz** (selbst betrieben) | im Netz, aber nicht auf dem Rechner | nein – der Text verlässt den Rechner (oberstes Ziel, Punkt 1) |
| **Cloud-KI mit eigenem Schlüssel** (ChatGPT/OpenAI, Claude/Anthropic, Gemini) | **beim Anbieter, meist USA** | nein – verletzt Punkt 1, 2 und 3; schwächt das prüfbare Versprechen „kein Upload“ für alle Nutzer (CSP muss die Anbieter dauerhaft zulassen), Schlüssel im Browser, Drittlandübermittlung |

Empfehlung (nach dem obersten Ziel): Nur KI, die auf dem Rechner des Kunden läuft – die KI des Browsers (vorhanden) und auf Wunsch eine lokale KI auf demselben PC (z. B. Ollama, LM Studio unter localhost) als zusätzliche Wahl im Dialog „KI-Assistent“: aus als Voreinstellung, jederzeit abschaltbar, deutlich gekennzeichnet. KI-Server im Netz und Cloud-KI (ChatGPT, Claude, Gemini) passen nicht und werden nicht angebunden. **Entschieden und umgesetzt am 21.10.2026** (KI des Browsers und lokale KI; Cloud-KI und KI-Server im Netz nicht).


### Geändert 15.11.2026: Werbe- und Empfehlungshinweis ohne Speicherung (§ 25 TDDDG)
**Anlass:** Rechtsprüfung (docs/Rechtliche-Vorgaben.md). Nach DSK-Orientierungshilfe Digitale Dienste 1.2 (Rn. 74, 78, 80, 86) ist ein Speichern im Browser für Werbung nicht „unbedingt erforderlich“ und bräuchte eine Einwilligung. **Änderung der Entscheidung vom 01.11.2026 („je Aufruf der nächste“):** Der Hinweis auf eigene Angebote wird jetzt zufällig gewählt, ohne Zähler; der automatische Empfehlungshinweis nach 60 Nutzungstagen (app-v233) entfällt. Leitplanke 3 („ohne Tracking“) wird damit strenger erfüllt; kein Einwilligungsbanner nötig (Leitplanke 4).

### Umgesetzt 15.11.2026: Unterlagen für Unternehmen, Behörden, Kirchen, Wohlfahrtsverbände und Krankenhäuser (app-v263)
**Auftrag GF:** Lücken suchen, die PDFMy für große Unternehmen und Behörden interessant machen, und schließen – geprüft statt vermutet.
**Umsetzung:** Seite `sicherheit.html` (Netzwerk-Freigaben mit Ports aus dem Quellcode, Datenschutz, Baustein für das Verzeichnis von Verarbeitungstätigkeiten, Informationssicherheit, Normen, Abschnitt für Behörden, Kirchen, Wohlfahrtsverbände und Krankenhäuser, Meldeweg für Sicherheitslücken), `/.well-known/security.txt` nach RFC 9116, Software-Stückliste `download/pdfmy-sbom.cdx.json` (CycloneDX 1.5, gegen das offizielle Schema geprüft, Bibliotheken byteweise gegen die npm-Pakete geprüft, lokale Änderung an `@cantoo/pdf-lib` als „pedigree“ gekennzeichnet), ADMX/ADML-Vorlagen für die bestehenden Richtlinien (Aufbau mit Microsofts eigenen ADMX-Dateien abgeglichen). **Bewusst nicht:** eigener Betrieb im Netz des Kunden (Lizenz/GF), zentrale Abschaltung des Werbehinweises (Entscheidung GF).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: reine Unterlagen und statische Dateien, keine neue Verarbeitung |
| 2 Kein Server, keine Fremddienste | passt: statische Dateien auf pdfmy.de, CSP unverändert |
| 3 Ohne Tracking | passt |
| 4 So einfach wie möglich | passt: für Benutzer unsichtbar; IT findet alles auf einer Seite |
| 5 Prüfbar | passt: Tests `tests/enterprise.test.js` (SBOM-Stände = ISO-Abschnitt 5, RFC-9116-Regeln, ADMX-Texte de/en, Schlüssel wie in pdfmy Scan) |
| 6 Wenig aktive Inhalte | passt: kein Einfluss auf erzeugte PDFs |

### Umgesetzt 08.11.2026: IndexNow (Auffindbarkeit)
**Anlass:** 0,5 % Suchmaschinen-Anteil. Technische Grundlagen (Sitemap, hreflang, kanonisch, Titel, strukturierte Daten) waren vorhanden; die Lücke war die Anbindung an Bing.
**Lösung:** Geänderte öffentliche Seiten nach jeder Auslieferung per IndexNow melden (tools/deploy.py).
**Ergänzt 08.11.2026:** fünf Werkzeugseiten für häufige Suchbegriffe, deren Funktion es schon gab (PDF drehen, Excel in PDF, Ränder entfernen, Bilder aus PDF, PDF in Text) – Leitplanken unverändert (statische Seiten, kein Tracking).
**Offen (GF):** Bing Webmaster Tools anmelden (Microsoft-Konto; Inhaberschaft über die vorhandene Google Search Console übernehmbar) – zeigt Suchanfragen und Fehler; Verlinkungen von Partnerseiten (Mentor Group, Haus iT, Verbände) sind der größte Hebel für Google.
**Leitplanken:** 1–3 gewahrt (kein Kontakt aus dem Browser der Nutzer, keine Nutzerdaten, nichts gezählt). 4–6 nicht betroffen.

### Umgesetzt 08.11.2026: PDFMy weiterempfehlen (app-v232)
**Anlass (GF 08.11.2026):** „Button ‚PDFMy weiterempfehlen‘ – Teilen auf Facebook, LinkedIn usw.“ Statistik: 96 % Direktaufrufe, 0,5 % Suchmaschinen – Empfehlungen sind der wichtigste Weg zu neuen Nutzern.
**Lösung:** Menü „Mehr“, Fußzeile, einmaliger Hinweis nach 60 Nutzungstagen (Vorgabe GF, zuerst 10, am selben Tag auf 60 geändert; wer nur ausprobiert, wird nie gefragt – Zählung nur im Gerät). Teilen-Menü des Geräts, sonst Links zu E-Mail, WhatsApp, LinkedIn, XING (für den deutschen Mittelstand), Facebook, X; „Link kopieren“.
**Geprüft und verworfen:** Teilen-Knöpfe/SDKs der Netzwerke (laden Fremdskripte, setzen Cookies – verletzt Punkt 1–3); Zähler für Empfehlungen oder Empfehlungs-Codes (Tracking); wiederholte Hinweise (nervt).
**Leitplanken:** 1 gewahrt (Dokumente nicht betroffen). 2 gewahrt (keine Verbindung ohne Klick). 3 gewahrt (nichts gezählt, keine Fremdwerbung). 4: ein Menüpunkt, ein Hinweis höchstens einmal. 5: axe ohne Befund. 6 nicht betroffen.
**Erweiterungsseite (gleicher Release):** Nutzen zuerst, Download-Knopf, „Brauche ich das?“, Hinweis zum Entwicklermodus. Die eigentliche Hürde bleibt die Installation ohne Store – Veröffentlichung im Chrome Web Store / bei Edge-Add-ons weiter offen (Entscheidung und Entwicklerkonto GF).

### Umgesetzt 07.11.2026: Drucker „PDFMy“ ohne Aufwand (pdfmy Scan 1.16.0)
**Anlass (GF 07.11.2026):** Druck aus Outlook auf „PDFMy“ – nichts passiert; Auftrag „so einfach und sauber wie möglich, ohne Aufwand“.
**Befund:** Ein nicht ankommender Druck scheiterte still. Auf dem Remotedesktop-Server stand nur der durchgereichte Drucker des Client-Geräts („(redirected)“) zur Wahl – der Druck landete auf dem anderen Gerät. Der Drucker wurde am Namen erkannt; umbenannt oder bei abweichendem Benutzernamen wurde der Druckordner nicht überwacht.
**Lösung:** Erkennung am Anschluss, Selbsttest mit Ursache, Reparatur mit einem Klick (eine UAC-Bestätigung, schaltet Druckdienst und „Microsoft Print to PDF“ selbst ein), Meldung „Druck kommt“, Updates ohne Klick bei Leerlauf (geprüft wie bisher).
**Geprüft und verworfen:** Wächter, der pdfmy Scan über die Windows-Aufgabenplanung jede Minute neu startet – auf dem Testserver (eingebauter Administrator) sah die Aufgabe eine andere Registry/Dateiansicht und war nicht verlässlich nachweisbar; ungeprüft wird nichts ausgeliefert. Wiedervorlage, falls Berichte über nicht laufendes pdfmy Scan kommen (Test auf normalem Windows-11-Konto).
**Wettbewerb:** PDF24 und Adobe nutzen eigene Druckertreiber mit Dienst; PDFMy bleibt ohne eigenen Treiber und ohne Dienst mit Administratorrechten – mit Selbsttest und Reparatur jetzt ebenso zuverlässig bedienbar.
**Leitplanken:** 1–3 gewahrt (alles lokal; Updates nur von pdfmy.de wie bisher, nichts gezählt). 4 verbessert (Rückmeldung, Reparatur statt Fehlersuche). 5: Integrität der Updates unverändert (SHA-256, Signatur). 6 nicht betroffen.

### Umgesetzt 07.11.2026: Verkleinern – ehrliche Größenanzeige (app-v230)
**Anlass:** Durchgang „Verkleinern“ als neuer Nutzer: Vorschau „≈ 5 KB (Original: 2 KB)“ bei einer schon schlanken Datei – wirkt, als mache PDFMy die Datei größer; Speichern behielt aber schon das Original.
**Lösung:** Vorschau rechnet wie doExport (untouchedOriginal bei „Klein“) und sagt „schon optimal komprimiert, das Original bleibt unverändert“. Wie iLovePDF/Smallpdf („bereits optimiert“), aber schon vor dem Speichern.
**Leitplanken:** 1–3 gewahrt (rein lokal). 4 verbessert. 5 nicht betroffen (gleiche Ausgabe). 6 nicht betroffen.

### Umgesetzt 07.11.2026: App startet sofort, auch ohne Netz (app-v229)
**Anlass (GF 07.11.2026):** „Handy- und Tablet-Version muss sich nicht immer neu laden; wenn kein Netz da ist, startet die App nicht – das möchte ich gelöst haben.“
**Ursache:** sw.js lieferte App-Dateien „zuerst Netz“ ohne Zeitlimit. Bei echter Trennung schnell der Rückfall auf den Speicher, bei hängendem Netz (WLAN ohne Internet, Funkloch, Anmeldeportal) wartete jeder der rund 45 Abrufe.
**Lösung:** App-Dateien (CORE) „zuerst Gerät“ – wie eine installierte App. Aktualität über sw.js: jede Veröffentlichung ändert sw.js, der Browser prüft es bei jedem Start, die neue Fassung wird im Hintergrund vollständig und geprüft geladen, dann Wechsel ohne laufende Arbeit. Übrige Dateien zuerst Netz mit 4-s-Zeitlimit.
**Nebeneffekt:** Die App läuft immer als geschlossene, geprüfte Fassung (keine Mischung alter und neuer Dateien beim Start) – Teil des offenen Punkts „Update während der Sitzung“.
**Android-App (Capacitor):** bringt ihre Dateien ohnehin im Paket mit und war nicht betroffen.
**Leitplanken:** 1–3 gewahrt (keine neue Verbindung, weniger Abrufe beim Start, nichts gezählt). 4 verbessert. 5: Integrität über Prüfsummen unverändert. 6 nicht betroffen.

### Umgesetzt 07.11.2026: Aufgaben ohne Büro-Ballast (app-v228)
**Anlass:** Durchgang „PDFs zusammenfügen“ und „PDF unterschreiben“ als neuer Nutzer (GF-Vorgabe „besser als die Mitbewerber, immer einfach“). Klickzahl wie iLovePDF, aber Briefdaten-Leiste und „Ablegen & nächster“ lenkten ab; „Ablegen“ hätte eine zusammengefügte Datei ins Posteingangsbuch eingetragen.
**Lösung:** Aufgabenmodus für einfache Werkzeuge (Liste LEAN in js/pro.js): rechte Leiste zu, „Ablegen & nächster“ aus, Leiste per Pfeil/] erreichbar. Nicht für Scannen, Formular, Text, Word, KI, Prüfen.
**Geprüft und verworfen:** Speichern-Dialog verkürzen – mit normalen Textdateien schlägt er „PDF“ vor, das Ergebnis ist so groß wie die Originale (6 KB → 7 KB); ein Klick auf „Speichern“ genügt.
**Leitplanken:** 1–3 gewahrt (keine neue Verbindung, nichts gezählt). 4 verbessert. 5: axe ohne Befund. 6 nicht betroffen.

### Umgesetzt 07.11.2026: Einfacher Einstieg (app-v227)
**Anlass:** GF 07.11.2026: „pdfmy.de soll besser werden als die Mitbewerber und immer einfach zu bedienen.“ Durchgang als neuer Besucher: Das Einrichtungsfenster ging beim ersten Besuch von selbst auf und verdeckte die Werkzeuge; die Fußzeile meldete jedem Webbesucher „pdfmy Scan: nicht gestartet“. PDF24, iLovePDF und Smallpdf zeigen sofort die Werkzeuge.
**Lösung:** Hinweis auf der Startseite statt Fenster (Einrichten … / ✕); Fußzeilen-Meldung nur, wenn pdfmy Scan auf dem Gerät schon lief.
**Leitplanken:** 1 und 2 gewahrt (nur localStorage des Geräts). 3 gewahrt. 4 verbessert (kein Hindernis vor der ersten Datei). 5: axe ohne Befund. 6 nicht betroffen.

### Umgesetzt 01.11.2026: Zwischenstand beim Kamera-Scan (app-v210)
**Anlass:** Der Absturzschutz greift erst im Dokument. Stürzt der Browser beim Scannen ab, waren die Aufnahmen verloren.
**Leitplanken:** 1 gewahrt (nur IndexedDB des Geräts, kein Upload). 2 gewahrt (keine neue Verbindung). 3 gewahrt (kein Konto, kein Tracking). 4 gewahrt (Anzeige im bekannten Feld „Nicht gespeicherte Arbeit“, keine neue Bedienung). 5 nicht betroffen, axe läuft nach der Änderung. 6 nicht betroffen.
**Abwägung:** Sensible Aufnahmen bleiben nach einem Absturz bis zu 7 Tage auf dem Gerät. Das gilt schon für den Absturzschutz. Deshalb neu „Alle verwerfen“; „Alle lokal gespeicherten Daten löschen“ erfasst auch den Zwischenstand.

### Umgesetzt 02.11.2026: Vergleich mit PDFCraft (app-v211)
**Befund:** PDFCraft ist AGPL, es wird kein Code übernommen. Netzwerk-Nachweis, Entfernen von Anmerkungen und eigene Abläufe im Stapel gab es bei PDFMy bereits. Neu sind nur abwechselndes Zusammenfügen, Zusammenfügen und verkleinern sowie Stapel-Vorlagen.
**Leitplanken:** 1 und 2 gewahrt (alles lokal, keine neue Verbindung, keine neue Bibliothek). 3 gewahrt. 4: Kacheln und Vorlagen statt Workflow-Editor. 5: Ausgabe läuft über den bestehenden PDF-Aufbau. 6 nicht betroffen.
**Nicht gebaut:** Linearisieren und visueller Workflow-Editor. Weiteres Eingabeformat DjVu bleibt offen (PSD umgesetzt in app-v238, 09.11.2026) (RTF und XPS umgesetzt in app-v212; ZIP und CBZ umgesetzt in app-v237, 08.11.2026).

### Umgesetzt 04.11.2026: Formulardaten und Serienausfüllung (app-v220)
**Anlass:** Wettbewerbsvergleich (Punkt „Formulardaten exportieren/importieren“ aus der Systemprüfung vom 03.11.2026). Acrobat Pro: Export/Import FDF/XFDF/TXT, Datenzusammenführung nur in Pro; Sejda: Serienausfüllung kostenpflichtig, mit Upload; PDF24, iLovePDF, Smallpdf: nichts Vergleichbares.
**Lösung:** Dialog „Formulardaten …“ im Formular-Bereich: speichern (XFDF, CSV), laden (XFDF, FDF, CSV, Excel), Serienausfüllung aus CSV/Excel als ZIP. Bibliothek js/formdaten.js (rein, getestet); das Füllen nutzt dieselbe Funktion wie das normale Speichern (fillFormBytes in js/app.js).
**Leitplanken:** 1 und 2 gewahrt (Empfängerlisten bleiben im Gerät, keine Verbindung, keine neue Bibliothek – Excel über das vorhandene js/office.js). 3 gewahrt. 4: ein Link im vorhandenen Formular-Bereich, alles in einem Dialog. 5: Prüfung der Werte, Hinweise statt stiller Fehler; Tests. 6 nicht betroffen.
**Grenzen (bewusst):** Je Zeile eine Datei (kein Zusammenfügen zu einer großen PDF); bei Excel zählt das erste Blatt mit Werten; ungültige Auswahlwerte bleiben leer bzw. beim gemeinsamen Wert.

### Umgesetzt 04.11.2026: Frist berechnen, Belegnummer, Bewirtungsbeleg (app-v218)
**Anlass:** Prüfung „Was können Rechtsanwälte und Steuerberater gut gebrauchen?“. Vorhanden waren bereits beA-Vorabprüfung, Anlagen nummerieren, Schwärzen, qeS, Einspruchsfrist bei Bescheiden, Belege für den Steuerberater mit DATEV-Datei.
**Lösung:** Fristenrechner als eigene, getestete Bibliothek (js/fristen.js) mit den häufigsten Gerichts- und Behördenfristen, Vorfrist, landesweiten Feiertagen je Bundesland und Rechenweg; Belegnummer als Variante des vorhandenen Stempels; Bewirtungsbeleg als erzeugte Seite hinter der Rechnung.
**Leitplanken:** 1 und 2 gewahrt (rein lokal, keine Verbindung, Feiertage werden berechnet statt abgerufen). 3 gewahrt. 4: Fristenrechner im Mehr-Menü und direkt am Frist-Feld, Belegnummer im vorhandenen Stempel-Werkzeug. 5: Rechenweg nachvollziehbar, Tests; erzeugte Seiten gehen durch den normalen PDF-Aufbau (PDF/A, PDF/UA). 6 nicht betroffen.
**Grenzen (bewusst):** Nur landesweite Feiertage (regionale wie Mariä Himmelfahrt in Teilen Bayerns oder Fronleichnam in Teilen Sachsens/Thüringens werden nicht angenommen – so wird eine Frist nie zu spät berechnet). Kein Ersatz für den Fristenkalender der Kanzlei.
**Nächste Ideen für Kanzleien:** beA-/XJustiz-Export (ZIP) öffnen und Aktenzeichen, Gericht und Zustelldatum ins Posteingangsbuch übernehmen; Fundstellen „Bl. … d. A.“ in elektronischen Akten zitieren; Pakete über 200 MB bzw. 1.000 Dateien automatisch auf mehrere beA-Nachrichten verteilen; Seite „PDFMy für Kanzleien“ mit dem Argument Mandantengeheimnis (§ 203 StGB, § 43e BRAO): nichts verlässt den Rechner.

### Umgesetzt 03.11.2026: Seite zuschneiden (app-v217)
**Anlass:** Wettbewerbsvergleich (Acrobat, PDF24, iLovePDF, Sejda, Stirling-PDF haben es; PDFMy hatte nur automatisches „Weiße Ränder entfernen“).
**Lösung:** Werkzeug „Zuschneiden“ wie die übrigen Rechteck-Werkzeuge (Rückgängig, Verschieben, Größe, Entf). Beim Speichern MediaBox und CropBox auf den Ausschnitt – verlustfrei, Text bleibt durchsuchbar.
**Leitplanken:** 1 und 2 gewahrt (rein lokal, keine neue Bibliothek, keine Verbindung). 3 gewahrt. 4: ein Knopf in der vorhandenen Werkzeugleiste, Optionen nur bei gewähltem Werkzeug. 5: PDF/A-Ausgabe mit veraPDF geprüft. 6 nicht betroffen. Hinweis in Hilfe und Statuszeile: Inhalt außerhalb bleibt in der Datei (zum Entfernen „Schwärzen“).

### Nächste Schritte aus der Systemprüfung vom 03.11.2026
- **Große PDFs:** Markierungen über pdf.js erkennen statt die ganze Datei als Text zu wandeln und mit pdf-lib komplett zu laden (js/app.js importMarkup); Kopien der Bytes vermeiden. – **Umgesetzt in app-v225:** Byte-Suche statt Textkopie, einmal je Dokument; pdf.js-Vorprüfung ab 8 MB; Signaturprüfung ohne zweite Kopie. Offen: die Kopie für pdf.js (`bytes.slice()`), weil pdf.js den Puffer an seinen Worker abgibt.
- **Absturzschutz:** je Sicherung eigener Speicherschlüssel, Quelle einmal speichern und danach nur den Seitenzustand nachführen; bei pagehide nur den schnellen Stand sichern. – **Umgesetzt in app-v226:** eigener Speicherschlüssel je Sicherung (alte Sicherungen werden übernommen). **app-v236:** Grenze nach Größe (400 MB) statt 300 Seiten, Scanseiten je Seite nur einmal kodiert (Zwischenspeicher), große Dokumente höchstens einmal pro Minute, Hinweis statt stillem Ausfall. Offen: Quelle nur einmal speichern und danach nur den Seitenzustand sichern (die Sicherung baut weiterhin die PDF neu); schneller Stand bei pagehide. Leitplanken 1–3 gewahrt (nur IndexedDB des Geräts), 4 verbessert, 5/6 nicht betroffen.
- **Update während der Sitzung:** neue Fassung erst aktivieren, wenn nichts in Arbeit ist, oder Bibliotheken mit Prüfsumme im Namen ausliefern.
- **Tests:** Verschlüsseln → wieder öffnen, Zusammenfügen mit Formularfeldern, OCR-Textebene, PDF/A mit veraPDF im Smoke-Test.
- **Aus dem Wettbewerbsvergleich (nach Nutzen/Aufwand):** Rechtsklick im Explorer „In PDFMy öffnen/zusammenfügen“ über pdfmy Scan; PowerPoint und alte .doc/.xls über vorhandenes Office; Browser-Erweiterung im Chrome Web Store; Formulardaten exportieren/importieren (CSV/XFDF) – umgesetzt in app-v220; Zwei-Seiten-Ansicht – umgesetzt in app-v221; Antworten und Status bei Kommentaren – umgesetzt in app-v222 (Kommentare anderer Programme in der Liste: app-v224); GiroCode/QR stempeln – umgesetzt in app-v223; Übersetzen mit erhaltenem Layout (nur Browser-KI – Alleinstellung, da alle Mitbewerber Cloud nutzen).

### Umgesetzt 02.11.2026: Saubere Seiten (app-v214)

Anlass: Vergleich Handyfoto und Scanner desselben Belegs (wolkiger Hintergrund, dunkle Lochung, grauer Scannerrand).

**Leitplanken:** 1 gewahrt (alles im Gerät). 2 gewahrt (keine neue Verbindung). 3 gewahrt. 4 gewahrt (keine neue Bedienung, Modus „Original“ bleibt der Ausweg). 5 nicht betroffen, keine neue Oberfläche. 6 nicht betroffen.

**Gemessen** (Testbild 2480 × 3508 mit Schatten, zwei Lochungen, grauem Rand, im Chrome auf dem Entwicklungsrechner): Farbdokument 453 ms, Dokument 309 ms, Graustufen ohne diese Schritte 218 ms. Schatten, Lochung und Rand danach weiß, Logo weiter rot, Schriftmenge praktisch unverändert. Nicht gemessen: echte Handyfotos, Laufzeit auf Handys.

**Bewusste Grenze:** Einzelne Lochungen bleiben stehen, weil nur Paare sicher von Punkten und Logos zu trennen sind. Ein zu knapper Zuschnitt oben lässt sich weiter nur über „Ecken anpassen“ beheben.

### Umgesetzt 02.11.2026: Lücken geschlossen (app-v212)
**Leitplanken:** 1 und 2 gewahrt (alles lokal, keine neue Verbindung, keine neue Bibliothek). 3 gewahrt. 4: Eingaben nur bei Bedarf sichtbar. 5: PDF/A-2b und PDF/UA-1 mit veraPDF geprüft, axe ohne Befund. 6 nicht betroffen.
**Grenze Struktur-Tags:** Nur bei allen Seiten einer einzigen Datei, sonst zeigten Verweise ins Leere. Darüber warnt der Speichern-Dialog.
**Messwerte (Server mit 8 Kernen, Headless-Chrome, künstliche Dateien; auf Handys deutlich langsamer, dort nicht gemessen):**
| Datei | Öffnen | Speichern mit Seitenzahlen |
|---|---|---|
| 100 Textseiten | 1,1 s | 0,2 s |
| 500 Textseiten | 2,9 s | 1,1 s |
| 1.000 Textseiten | 4,2 s | 1,7 s |
| 20 Scanseiten | 5,0 s | 4,9 s |
| 100 Scanseiten | 20,9 s | 28,4 s |

**Reparatur (20 Seiten, Seiten gerettet):**
| Schaden | klassische PDF | PDF mit Objekt-Streams |
|---|---|---|
| Ende 10 % fehlt | 18 | 0 |
| Ende 50 % fehlt | 10 | 0 |
| Anfang 10 % fehlt | 0 | 0 |
| Querverweis zerstört | nicht gemessen | 20 |

| Mitte 5 % genullt | 9 | alle Seiten kommen an, beschädigte werden genannt |
| 0,1 % Bytefehler verteilt | 17 | 0 |

Grund für die Spalte rechts: Dort stehen die Seitenangaben komprimiert am Dateiende. Sind sie weg, ist ohne Seitenbaum nichts mehr zuzuordnen.
**Word nach PDF, eine künstliche Datei gegen LibreOffice:** Wörter zu 99,2 % gleich, Tabelle und Umlaute vorhanden. PDFMy 1,5 s und 5 Seiten, LibreOffice 9,6 s (mit Programmstart) und 3 Seiten. PDFMy setzt in eigener, breiterer Schrift; das Layout ist kein Abbild des Originals. Kein Vergleich mit Word selbst.

### Umgesetzt 08.11.2026: ZIP und Comic-Archive (CBZ) öffnen (app-v237)
**Befund:** Wer Scans, Fotos oder Rechnungen gesammelt als ZIP bekommt, musste bisher erst auspacken. Comic-Archive (CBZ) konnte PDFMy gar nicht öffnen.
**Umsetzung:** Auspacken im Browser über den vorhandenen ZIP-Leser (js/office.js, DecompressionStream), Dateien in natürlicher Reihenfolge durch den normalen Import. CBZ-Seiten im Modus „Original“ ohne Zuschneiden. Grenzen gegen ZIP-Bomben (2000 Dateien, 1500 MB), verschlüsselte Archive mit Hinweis.
**Leitplanken:** 1 und 2 gewahrt (alles im Gerät, keine neue Verbindung, keine neue Bibliothek). 3 gewahrt. 4: keine neue Bedienung – das Archiv einfach öffnen oder hineinziehen. 5: Tests für Reihenfolge, Filter und Grenzen; Ausgabe über den bestehenden PDF-Aufbau. 6 nicht betroffen.

### Umgesetzt 09.11.2026: Photoshop-Dateien öffnen, Dateinamen von Bildern behalten (app-v238)
**Befund:** PSD-Dateien (Plakate, Flyer, Entwürfe von Agenturen) ließen sich nicht öffnen. Beim Prüfen der Archiv-Namen fiel auf: die Regel „aussagekräftigen Originalnamen behalten“ wirkte nur für PDFs, bei Bildern nie (Feld `srcName` wurde nirgends gesetzt). Außerdem Datum im Vorschlagsnamen nach UTC statt Ortszeit.
**Umsetzung:** Eigener kleiner PSD-Leser (js/office.js `psd`, keine Bibliothek): Gesamtbild roh oder PackBits, alle üblichen Farbmodi, Grenzen gegen Übergröße (120 Megapixel). Ebenen werden bewusst nicht ausgewertet. Namen: Scanner-Eingang und Überwachter Ordner ausgenommen.
**Leitplanken:** 1 und 2 gewahrt (alles im Gerät, keine neue Verbindung, keine neue Bibliothek). 3 gewahrt. 4: keine neue Bedienung, klare Hinweise statt stiller Fehler. 5: Tests für alle Farbmodi, PSB und Fehlerfälle; Ausgabe über den bestehenden PDF-Aufbau. 6 nicht betroffen.
**Grenze:** Ohne echtes Photoshop hier geprüft mit nach der Adobe-Formatbeschreibung erzeugten Dateien; Test mit Dateien aus Photoshop/GIMP steht aus.

### Umgesetzt 09.11.2026: Leerseiten-Erkennung ohne Datenverlust bei hellen Grafiken (app-v239)
**Befund:** Beim Test der ZIP-Funktion galt eine Grafik als „leer“. Ursache: Die Erkennung zählte nur Pixel dunkler als Grau 110. Helle Logos, Farbflächen, Textmarker und Comic-Seiten wurden als leer markiert, und „leere Seite(n) weglassen“ ist beim Speichern vorab angehakt – stiller Datenverlust möglich.
**Umsetzung:** Leer nur, wenn kaum dunkle Pixel, kaum Farbe und kaum Flächen, die deutlich vom Papier abweichen. Dünne, blasse Striche (durchscheinende Rückseite) bleiben leer. Geprüft in allen Scan-Modi im Browser.
**Leitplanken:** 1–3 gewahrt (rein lokal). 4 verbessert (kein Seitenverlust ohne Zutun). 5: Tests in tests/imaging.test.js. 6 nicht betroffen.

### Umgesetzt 09.11.2026: Dateien während des Ladens nicht verlieren (app-v240)
**Befund:** Im frischen Browser dauerte es lokal über 10 Sekunden, bis PDFMy bereit war; die Oberfläche mit „Öffnen“ und Ablagefeld ist aber schon vorher sichtbar. Gewählte Dateien gingen verloren, hineingezogene öffnete der Browser selbst.
**Umsetzung:** Ein kleiner Wächter in js/config.js (erstes Skript im Kopf) nimmt Dateien bis zum Ende des Ladens an und übergibt sie dann dem normalen Öffnen. Keine neue Datei, keine neue Bedienung.
**Leitplanken:** 1–3 gewahrt (nichts verlässt das Gerät). 4 verbessert. 5: Browser-Prüfung Wählen und Hineinziehen während des Ladens, Gegenprobe normales Öffnen. 6 nicht betroffen.
**Nächster Schritt:** Ladezeit beim ersten Besuch – Schritt 1 umgesetzt in app-v241 (Skripte parallel statt nacheinander, siehe unten); Schritt 2 offen: selten genutzte Module erst bei Bedarf laden.

### Umgesetzt 09.11.2026: Schnellerer Start beim ersten Besuch (app-v241)
**Befund (gemessen):** pdfmy.de im frischen Chrome 3,2–7,5 s bis „bereit“ (850 KB übertragen, HTTP/2). Die Skripte am Seitenende wurden streng nacheinander geholt – der Browser fand sie nicht vorab. Bei 40 Dateien summieren sich die Wartezeiten.
**Umsetzung:** tools/build-web.js setzt für jedes Skript einen Vorab-Hinweis (`<link rel="preload">`) in den Kopf, hinter die beiden Skripte, die die Seite zum Anzeigen braucht. Liste wird beim Bau aus den Skript-Tags erzeugt (veraltet nie). Ausführungsreihenfolge unverändert.
**Leitplanken:** 1–3 gewahrt (keine neue Verbindung, gleiche Dateien). 4 verbessert. 5: Funktionsprobe (Öffnen während und nach dem Laden), Testsuite. 6 nicht betroffen.
**Schritt 2 (offen):** Module, die nur einzelne Werkzeuge brauchen (Signatur, E-Rechnung, beA …), erst bei Bedarf laden; vorher messen, wie viel Ausführungszeit das spart.

### Umgesetzt 09.11.2026: Stabiler Offline-Start auf Desktop, Handy und Tablet (app-v242)
**Anlass (GF 09.11.2026):** „Lücken bei Desktop-App, Handy-App und Tablet-App prüfen, dass sie stabiler läuft und im Offline-Modus sauberer startet.“
**Geprüft (Messskripte, frisches Chrome-Profil):** installierte Web-App ohne Netz – PC 0,6 s, Handyansicht 1,7 s bis bereit, Öffnen und Texterkennung offline, 0 Fehler; hängendes Netz – Start 0,5 s; Android-App-Umgebung (App-Paket, Capacitor nachgebildet, Internet gesperrt) auf Deutsch und Englisch – Öffnen, Texterkennung, Hilfe ohne Fehler.
**Gefunden und behoben:** (1) Wörterbuch der Oberflächensprache kam zuerst aus dem Netz – bei hängendem Netz 2,8 s leere Seite, dann deutsch, 4,3 s bis übersetzt; jetzt zuerst aus dem Gerät, Aktualität über die Prüfsummen beim Update (lokale Ausgabe ohne Prüfsummen: Wörterbücher bei jedem Update verworfen). (2) Android-App: Hilfe nur deutsch (Wörterbücher der Webseiten fehlten im Paket) – jetzt alle Sprachen; Versionsanzeige fehlte (sw.js nicht im Paket) – jetzt vorhanden.
**Grenzen:** Ohne Android-Gerät und Emulator keine Messung der Startzeit auf echter Hardware; neue Test-APK für das Tablet der GF. Veröffentlichung im Play Store weiter offen (Entwicklerkonto GF). Desktop-App = installierte Web-App, gleiche Prüfung wie oben.
**Leitplanken:** 1–3 gewahrt (keine neue Verbindung). 4 verbessert. 5: Messskripte, Testsuite. 6 nicht betroffen.

### Prüfung 09.11.2026: Wettbewerbsvergleich „klar die Besten werden“ (Auftrag GF)
**Anlass (GF 09.11.2026):** „Das Ziel ist, dass wir die beste Software in diesem Bereich werden und die Mitbewerber klar im Schatten stehen lassen – auch Adobe und die DocuSign-Funktionen.“
**Ergebnis:** docs/Wettbewerb-2026-11.md (Acrobat, DocuSign, PDF24, iLovePDF, Smallpdf, Foxit, Nitro, PDFgear, Stirling-PDF, Sejda, PDF-XChange, Xodo, ABBYY, Yousign/Skribble; mit Quellen). Bei den Funktionen liegt PDFMy schon vorn; die Lücken liegen bei messbarer Qualität (OCR, Office-Treue), Verbreitung (Stores, Firmen-Rollout) und Feinheiten im Signatur-Workflow.
**Reihenfolge (Top 10):** 1 OCR-Messkorpus + Modus „Genau“; 2 Office-Treue und PowerPoint-Eingabe; 3 Stores und Firmen-Setup (GF); 4 Signatur-Paket (Kalender-Erinnerungen, Zugangscode, GiroCode-Zahlung, Zurückziehen, Ablauf, Vertretung, Vor-Ort); 5 Abschlusszertifikat versiegeln; 6 EU-Vertrauensliste und PAdES B-LT; 7 Stufen-Reihenfolge und Anlagen vom Unterzeichner; 8 Objekte bearbeiten; 9 Vertragsakte; 10 Lesereihenfolge/Tags von Hand.
**Nicht empfohlen (Leitplanken):** Cloud-KI, Videoident/SMS/eID über Dienste, Kartenzahlung, Server-Formulare, Server-API. QES über VDA: Entscheidung GF.
### Umgesetzt 09.11.2026: Signatur-Paket nach DocuSign-Art, ohne Server (app-v243)
**Anlass (GF 09.11.2026):** „Signatur-Paket (DocuSign)“ – Rang 4 aus docs/Wettbewerb-2026-11.md.
**Inhalt:** Zugangscode (AES-256, Code auf zweitem Weg), Kalender-Erinnerungen (.ics für Absender und Unterzeichner), „Gültig bis“, Zahlung anfordern (GiroCode auf dem Prüfprotokoll), Weitergeben an Vertretung, Zurückziehen, Vor Ort unterschreiben (mit PIN).
**Leitplanken vor dem Bau geprüft:**

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Verschlüsselung, Kalenderdateien und GiroCode entstehen im Browser; der Code wird nur angezeigt, nie übertragen |
| 2 Kein Server | passt: keine neue Verbindung; Versand weiter über das eigene Mail-Programm bzw. Teilen-Menü; SMS nur als Link ins eigene SMS-Programm |
| 3 Ohne Tracking | passt: kein Lese- oder Ablauf-Tracking; „Gültig bis“ ist ein Hinweis in der PDF, keine Abfrage |
| 4 Einfach | passt: alles unter „Mehr“ im bekannten Dialog, Voreinstellung unverändert (Kalender angehakt); Vor Ort als eigener Knopf |
| 5 Prüfbar | 7 Regressionstests, Browser-Ablauf mit 31 Prüfpunkten; Verschlüsselung = vorhandene AES-256-Funktion (Rev. 6) |
| 6 Wenig aktive Inhalte | passt: keine Skripte in der PDF |

**Ehrliche Grenzen (so in der Hilfe):** Ablauf und Zurückziehen wirken ohne Server nur als Hinweis bzw. über die E-Mail. Mit Zugangscode entfällt der Nachweis „unverändert enthalten“ (Datei wird je Person neu verschlüsselt), die Prüfsummen je Person bleiben. Der Code steht beim Absender im Posteingangsbuch (auch in dessen Datei im Ablageordner). Zugangscode nicht beim Serienversand. Kartenzahlung verworfen (L2, L3).
**Offen aus Rang 4–7:** ~~Abschlusszertifikat versiegeln (Rang 5)~~ (umgesetzt app-v244, siehe unten), parallele Stufen und Anhänge vom Unterzeichner (Rang 7).

### Umgesetzt 15.11.2026: PowerPoint und Impress in PDF (app-v253)
**Anlass (GF 15.11.2026: „weiter bitte Lücken schließen“):** Wettbewerbsvergleich 11/2026, Rang 2 (a) – PowerPoint als Eingabe fehlte ganz; iLovePDF, Smallpdf und PDF24 bieten es (mit Upload bzw. Desktop-Programm).
**Umsetzung:** Eigener Leser für PresentationML und ODF-Präsentationen mit fester Folienlage (nicht Fließtext wie bei Word): Master/Layout-Vererbung, Designfarben, Text mit Laufweiten-Schriften, Tabellen, Bilder, Formen, Gruppen, Diagramme aus gespeicherten Werten. Ausgeblendete Folien entfallen wie beim PDF-Export von PowerPoint.
**Leitplanken:** 1–3 gewahrt (alles lokal, keine neue Verbindung, externe Bildverweise werden nicht geladen, keine Cloud-KI). 4: kein neuer Bedienschritt – Datei öffnen genügt; Hinweis nur bei Vereinfachungen. 5: tests/slides.test.js, Sichtvergleich mit LibreOffice. 6 nicht betroffen.

### Umgesetzt 15.11.2026: Rechtsklick „In PDFMy öffnen“ und Outlook auf dem Handy (app-v256)
**Anlass (GF 15.11.2026):** Vorschläge 1–3 freigegeben (Manifest-Prüfung, Rechtsklick, Outlook mobil). Microsoft erlaubt in Outlook mobil nur Knöpfe beim Lesen; Verfassen bleibt über „Teilen“.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Rechtsklick nutzt den bestehenden Weg über pdfmy Scan (127.0.0.1, Einmal-Kennwort); Outlook mobil reicht den Anhang im Add-in an das eingebettete PDFMy |
| 2 Kein Server | passt: keine neue Verbindung; Manifest-Prüfung nur beim Bauen (Microsoft-Dienst, nur das öffentliche Manifest) |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: Menüpunkt dort, wo man ihn sucht; Standardprogramme bleiben unangetastet |
| 5 Prüfbar | Microsoft-Prüfer „valid“, Registrierungstest, Browser-Test Handy-Modus; offen: echte Geräte |
| 6 Wenig aktive Inhalte | passt |

### Umgesetzt 15.11.2026: LibreOffice, Nextcloud und ONLYOFFICE (app-v256)
**Anlass (GF 15.11.2026):** „Baue alles, was Du selber machen kannst“ und „ONLYOFFICE bitte auch schauen“. Aus der Recherche ohne fremde Konten machbar: LibreOffice (vorgemerkt seit 22.10.2026), Nextcloud/openDesk, ONLYOFFICE. **Weiter offen (braucht GF/Konten):** OneDrive/SharePoint-Dateihandler (Registrierung in Entra ID durch den Kunden-Admin), DATEV DMS (Marktplatz-Partnerschaft), Safari (Apple-Entwicklerkonto), Veröffentlichung in Nextcloud-App-Store (AGPL-kompatible Lizenz nötig) und ONLYOFFICE-Marktplatz. ONLYOFFICE-Desktop: Plugin-Schnittstelle liefert kein PDF (Hersteller) – Zurückstellung vom 22.10.2026 bestätigt, Weg bleibt der Drucker „PDFMy“.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: LibreOffice exportiert lokal, pdfmy Scan nur 127.0.0.1; Nextcloud/ONLYOFFICE: Datei kommt vom eigenen Server des Kunden in den Browser, Ergebnis nur zurück an diesen Server |
| 2 Kein Server, keine Fremddienste | passt: keine Fremdbibliothek (ONLYOFFICE-plugins.js vom eigenen ONLYOFFICE des Kunden), keine neue Verbindung von PDFMy |
| 3 Ohne Konto und Tracking | passt |
| 4 Einfach | passt: ein Menüpunkt bzw. eine Dateiaktion im gewohnten Programm; Rückfrage nur beim ersten Öffnen aus fremder Adresse |
| 5 Prüfbar | tests/addins.test.js, LibreOffice-Test mit echter Installation, Browser-Tests mit nachgebildetem Nextcloud/ONLYOFFICE; offen: echte Nextcloud- und ONLYOFFICE-Docs-Installation |
| 6 Wenig aktive Inhalte | passt |

### Umgesetzt 15.11.2026: Browser-Erweiterung für Firefox (app-v255)
**Anlass:** Recherche „für welche Programme noch Add-ins“ (15.11.2026), Rang 1: Firefox hat in Deutschland rund 15 % (Statista, Juni 2025), die Erweiterung lief nur in Chrome und Edge. Entscheidung GF 15.11.2026: öffentlich bei addons.mozilla.org (Konto der Mentor GmbH). Weitere Kandidaten der Recherche: Nextcloud/openDesk (Dateiaktion „In PDFMy öffnen“), OneDrive/SharePoint-Dateihandler (braucht Microsoft-Anmeldung), LibreOffice, DATEV DMS (Marktplatz-Partnerschaft – Entscheidung GF), Safari (Apple-Konto). Nicht: Gmail/Google Docs (Google-Server, L1/L2), Apple Mail, eM Client, HCL Notes, Kanzleisoftware ohne Add-in-Schnittstelle.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: gleicher Datenweg wie in Chrome, kein Upload |
| 2 Kein Server, keine Fremddienste | passt: keine neue Verbindung; Store-Updates kommen von Mozilla wie bei jedem Firefox-Add-on |
| 3 Ohne Konto und Tracking | passt: data_collection_permissions „none“; Entwicklerkonto nur für die Mentor GmbH |
| 4 Einfach | passt: nach Freigabe ein Klick „Zu Firefox hinzufügen“, kein Entwicklermodus |
| 5 Prüfbar | web-ext lint, Test in echtem Firefox, Chrome-Test 15/15 |
| 6 Wenig aktive Inhalte | passt |

### Umgesetzt 15.11.2026: PDFMy in Outlook, Word, Excel, PowerPoint, Teams und Thunderbird (app-v254)
**Anlass (GF 15.11.2026):** „Baue Add-Ons für M365 und schaue, für welche wir dies noch benötigen.“ Frühere Zurückstellung (22.10.2026, „Office-Add-in braucht HTTPS-Seite, Office im Web liefert kein PDF, Senden an 127.0.0.1 ungeklärt“) gelöst: Die Datei geht nicht über pdfmy Scan, sondern per Office-Dialog direkt an PDFMy im Office-Fenster; Excel liefert die Arbeitsmappe, PDFMy wandelt um.
**Bedarf geprüft:** Outlook (größter Nutzen: Anhänge bearbeiten, unterschreiben, zurück an die E-Mail), Word/Excel/PowerPoint (ersetzt den Umweg über den Drucker), Teams (persönliche App), Thunderbird (vollständig lokal). **Nicht gebaut:** Gmail- und Google-Docs-Add-ons (laufen auf Google-Servern – verletzt L1/L2; im Browser deckt die vorhandene Erweiterung Webmail ab), Apple Mail (keine Schnittstelle), OneNote (geringer Nutzen). LibreOffice (.oxt) bleibt vorgemerkt.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Dokument/Anhang geht nur vom Programm an PDFMy auf demselben Gerät (Dialog-Nachrichten bzw. Content-Script), zurück ebenso; kein Upload |
| 2 Kein Server, keine Fremddienste | **Ausnahme (Entscheidung GF 15.11.2026):** Die Add-in-Seiten unter /office/ laden office.js von Microsoft – Pflicht für Outlook-Add-ins und für AppSource. Nur dort, mit eigener Sicherheitsrichtlinie; die App selbst und ihre CSP bleiben unverändert. Teams und Thunderbird ohne Fremdbibliothek |
| 3 Ohne Konto und Tracking | passt: kein Konto, keine Telemetrie; Store-Konten wären Entwicklerkonten der Mentor GmbH |
| 4 So einfach wie möglich | passt: ein Knopf im gewohnten Programm; „An E-Mail anhängen“ nur, wenn es passt; IT verteilt zentral |
| 5 Prüfbar | tests/addins.test.js, Browser-Test mit nachgebildetem Office/Thunderbird; **offen:** Probe in echtem Microsoft 365 und Thunderbird, Microsoft-Manifestprüfung |
| 6 Wenig aktive Inhalte | passt: keine Änderung an erzeugten PDFs |

### Umgesetzt 15.11.2026: Texterkennung gemessen, körnige Fotos lesbar (app-v252)
**Anlass (GF 15.11.2026: „OCR Genau“):** Wettbewerbsvergleich 11/2026, Rang 1 – keine OCR-Messung vorhanden, Modus „Genau“ mit `tessdata_best` vorgeschlagen.
**Umsetzung:** Messkorpus (6 Briefe, Grundwahrheit, Scanbedingungen von sauber bis körniges Handyfoto) mit Test-Gate; Messung im Tesseract-Kern der App mit derselben Aufbereitung. Befund: `tessdata_best` bringt 0,37 % statt 0,40 % Zeichenfehler bei doppelter Zeit → **kein Modus „Genau“** (L4: keine Auswahl ohne Nutzen). Stattdessen Sauvola-Schwellwert und Glättung körniger Bilder nur in der OCR-Kopie: Zeichenfehler gesamt 18,5 % → 0,40 %.
**Leitplanken:** 1–3 gewahrt (alles lokal, keine neuen Dateien zum Laden, keine Cloud-KI). 4: keine neue Einstellung, wirkt von selbst. 5: Test-Gate tests/ocr.test.js, im Browser am echten Ablauf geprüft. 6 nicht betroffen.

### Umgesetzt 15.11.2026: PDFMy in Firmen verteilen (pdfmy Scan 1.17.0, app-v251)
**Anlass (GF 15.11.2026: „weitere Lücken schließen“):** Wettbewerbsvergleich 11/2026, Rang 5 (c) – Acrobat und PDF24 bieten Firmenpakete, pdfmy Scan ließ sich nur je Benutzer einrichten.
**Umsetzung:** Schalter `--install-all-users`/`--uninstall-all-users` (still mit `--quiet`), Programme-Ordner und Start für jede Anmeldung, keine Selbstaktualisierung (Updates verteilt die IT), Richtlinien `DisableUpdates` und `DisablePrinter`, Seite firmen.html. Ein MSI-Paket folgt nur bei Nachfrage (Intune, SCCM und Startskripte arbeiten mit der .exe).
**Leitplanken:** 1–3 gewahrt (gleiches Programm, nur 127.0.0.1, kein Konto, keine Telemetrie; die Richtlinien liest pdfmy Scan nur lokal). 4: Für Benutzer ändert sich nichts, für die IT entfällt die Einrichtung je Benutzer. 5: Ablauftest im Testmodus, echte Verteilung offen. 6 nicht betroffen.

### Umgesetzt 14.11.2026: Linux-Pakete für alle verbreiteten Distributionen (app-v250)
**Anlass (GF 14.11.2026):** „bitte bei allen Linux-Systemen“ – ohne Terminal, im Erscheinungsbild von PDFMy.
**Umsetzung:** .rpm (Fedora/openSUSE/RHEL) und Arch-Paket mit denselben Dateien wie die .deb; PDFMy wählt das passende (Meldung von pdfmy Scan, sonst Browser-Hinweis, sonst Wahl im Scan-Fenster); das Skript installiert selbst das Paket per Passwort-Fenster.
**Leitplanken:** 1–3 gewahrt (gleiches Programm, nur 127.0.0.1, die Paketwahl bleibt im Browser des Nutzers, nichts wird gezählt oder gesendet). 4 verbessert. 5: Formatprüfung und Lesetest, echte Installation offen. 6 nicht betroffen.
**Grenzen:** Pakete nicht signiert – Fedora/openSUSE fragen einmal nach „nicht vertrauenswürdiger Quelle“. Keine eigene Paketquelle, also keine automatischen Updates über die Systemaktualisierung (PDFMy meldet neue Versionen). Andere Familien (Gentoo, NixOS, Alpine) weiter über das Skript.

### Umgesetzt 14.11.2026: Linux-Installationspaket (.deb) statt Terminal (app-v249)
**Anlass (GF 14.11.2026):** „Der Terminal-Befehl soll automatisch ausgeführt werden – immer“ und im Erscheinungsbild von PDFMy. Browser dürfen heruntergeladene Dateien nicht selbst ausführen; der Weg ohne Terminal ist das Installationspaket der Distribution.
**Leitplanken:** 1–3 gewahrt (gleiches Programm, nur 127.0.0.1, nichts gezählt; Paket von pdfmy.de wie die Windows-Datei). 4 deutlich verbessert (Doppelklick statt Terminal). 5: Aufbau- und Syntaxprüfung, echte Installation offen. 6 nicht betroffen.
**Grenzen:** Fragt einmal das Administrator-Passwort (Installation für alle Benutzer). Keine automatischen Updates (eigene Paketquelle wäre der nächste Schritt). Nur Debian-Familie; andere Distributionen weiter per Skript. Paket nicht signiert (bei lokal heruntergeladenen .deb üblich).

### Umgesetzt 12.11.2026: Anlagen vom Unterzeichner (app-v246)
**Anlass (GF 12.11.2026):** „Lücken finden und schließen“ – Rang 7 aus docs/Wettbewerb-2026-11.md, Teil „Anhänge vom Unterzeichner“.
**Leitplanken vor dem Bau geprüft:** 1 und 2 gewahrt (Datei bleibt im Gerät und reist in der PDF über das eigene Mail-Programm, keine neue Verbindung). 3 gewahrt (nichts gezählt). 4: ein Feld im bekannten „Mehr“, ein Knopf in der Leiste, Entfernen in der Übersicht. 5: 5 Regressionstests, Browser-Ablauf mit 21 Prüfpunkten. 6: Anlagen werden nicht ausgeführt, nur angehängt; Hinweis zu PDF/A-3/beA: die Unterschriftsanfrage-PDF ist ohnehin kein PDF/A.
**Grenzen:** 25 MB zusammen (E-Mail). Pflicht-Anlagen lassen sich ohne Server nicht erzwingen – nur Rückfrage. Nicht gebaut: parallele Stufen (bräuchten das Zusammenführen getrennt unterschriebener Fassungen beim Absender – eigene Aufgabe, siehe nächster Abschnitt).

### Umgesetzt 12.11.2026: Gleichzeitig unterschreiben – Stufen (app-v247)
**Anlass (GF 12.11.2026):** Rang 7 aus docs/Wettbewerb-2026-11.md, zweiter Teil: „parallele bzw. stufenweise Reihenfolge“ (z. B. zwei Geschäftsführer gleichzeitig, danach die Bank). DocuSign, Yousign und Acrobat Sign können das – mit Server, der die Fassungen zusammenhält.
**Kernproblem ohne Server:** Unterschreiben zwei Personen gleichzeitig, entstehen zwei getrennte Fassungen. Jemand muss sie zusammenführen, ohne dass der Nachweis „empfangene Fassung unverändert enthalten“ verloren geht.
**Lösung – der Absender ist die Drehscheibe:**
1. Daten: Jede Person bekommt eine Stufe (Feld `g` in `pdfmy-unterschriften.json`, nicht fallend). Ohne `g` gilt die Position als Stufe – alte Anfragen und Anfragen ohne „gleichzeitig“ laufen Byte für Byte wie bisher.
2. Versand: Eine E-Mail an alle Personen der Stufe (der Absender in Kopie). Alle bekommen **dieselbe Fassung** (gleiche SHA-256).
3. Unterschreiben: PDFMy erkennt die Person an der eigenen E-Mail-Adresse auf dem Gerät, sonst fragt die Leiste „Ich bin …“. Nach der Unterschrift geht die Fassung **zurück an den Absender** („Unterschrieben – zurücksenden“), nicht an die nächste Person. Zusätzlich stehen das Unterschriftsbild und die eingetragenen Werte der Person in der JSON (nur bei gleichzeitigen Stufen).
4. Absender: Er öffnet jede zurückgekommene Fassung in PDFMy. PDFMy merkt sie sich je Anfrage-ID im Browser (IndexedDB, nur auf diesem Gerät) und zeigt „eingegangen: Max ✓ – es fehlt noch: Eva“. Sind alle da: **„Zusammenführen und weitersenden“** – die gerade geöffnete Fassung ist die Grundlage, die Unterschriften der anderen werden **inkrementell angehängt** (Bild bzw. Werte aus deren JSON, Anlagen aus deren PDF mit SHA-256 geprüft), die Protokolle vereinigt, die Prüfsumme jeder zurückgesandten Fassung festgehalten. Weil alle Personen der Stufe dieselbe Fassung erhalten haben und diese am Anfang der zusammengeführten Datei unverändert steht, gilt „Echtheit geprüft“ für alle.
5. Lässt sich eine Unterschrift nicht übertragen (in einem anderen PDF-Programm unterschrieben, oder die Person hat eine andere Fassung erhalten, z. B. nach „Weitergeben“), legt PDFMy deren zurückgesandte Fassung **unverändert als Anlage** bei – der Nachweis bleibt vollständig.
6. Danach wie bisher: E-Mail an die nächste Stufe bzw. Abschluss mit Prüfprotokoll und Siegel. Unterschreibt der Absender selbst in der Stufe, bleibt seine Fassung auf seinem Gerät.
**Verworfen:** Kette innerhalb der Stufe (wäre wieder nacheinander); „der Letzte führt zusammen“ (ohne Server weiß niemand, wer der Letzte ist); Zwischenablage auf einem Server (L1, L2).
**Leitplanken vor dem Bau geprüft:**

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Zwischenstände nur im Browser des Absenders (IndexedDB), gelöscht nach dem Zusammenführen; Versand nur über das eigene Mail-Programm |
| 2 Kein Server | passt: keine neue Verbindung; der Absender führt zusammen |
| 3 Ohne Tracking | passt: nichts wird gezählt; „eingegangen“ heißt nur: diese Fassung wurde hier geöffnet |
| 4 Einfach | passt: ein Haken „gleichzeitig mit der vorherigen Person“ je Zeile; ohne Haken alles wie gewohnt; ein Knopf zum Zusammenführen |
| 5 Prüfbar | Regressionstests (tests/stufen.test.js), Browser-Ablauf mit zwei gleichzeitigen Personen und einer dritten Stufe, Signatur-Paket unverändert grün |
| 6 Wenig aktive Inhalte | passt: keine Skripte in der PDF |

**Ehrliche Grenzen (so in der Hilfe):** Eine Runde mehr je Stufe (über den Absender) – dafür sieht er jeden Zwischenstand. Zusammengeführt wird in dem Browser, in dem alle Fassungen geöffnet wurden. Vor Ort unterschreibt eine Stufe am weitergereichten Gerät nacheinander. Serienversand ohne Stufen. Mit Zugangscode bekommen alle Personen einer Stufe denselben Code.

### Umgesetzt 09.11.2026: Abschluss versiegeln (app-v244)
**Anlass (GF 09.11.2026):** „Abschluss versiegeln“ – Rang 5 aus docs/Wettbewerb-2026-11.md (DocuSign „Certificate of Completion“).
**Inhalt:** Siegel über die fertige PDF samt Prüfprotokoll: eigenes Zertifikat (PAdES, optional B-T) oder Dokumentzeitstempel (PAdES-DTS, RFC 3161 über pdfmy Scan). Angehängt statt neu geschrieben. Prüfprotokoll zusätzlich als PDF/A-2b.
**Leitplanken vor dem Bau geprüft:**

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Signatur im Browser bzw. in Windows/auf der Karte; beim Zeitstempel verlässt nur der SHA-256-Prüfwert den Rechner (wie beim bereits entschiedenen Zeitstempel) |
| 2 Kein Server | passt: kein eigener Dienst; Zeitstempel nur über pdfmy Scan an die vier bekannten Dienste, nur auf Wunsch (ohne Zertifikat und ohne pdfmy Scan kein Siegel) |
| 3 Ohne Tracking | passt: nichts wird gezählt oder gemeldet |
| 4 Einfach | passt: automatisch, wo möglich; sonst ein Knopf; keine neue Einstellung |
| 5 Prüfbar | 5 Regressionstests, 4 echte Zeitstempeldienste, Browser-Ablauf mit 19 Prüfpunkten |
| 6 Wenig aktive Inhalte | passt: keine Skripte in der PDF |

**Ehrliche Grenzen (so in der Hilfe):** Mit Zugangscode wird nur die Ablage-Kopie versiegelt (Verschlüsseln schreibt die Datei neu). Ohne Zertifikat und ohne pdfmy Scan kein Siegel (Zeitstempeldienste erlauben keine Browser-Anfragen). Ein selbst ausgestelltes Zertifikat belegt Unverändertheit, nicht die Identität. Prüfung gegen die EU-Vertrauensliste und B-LT/LTA bleiben Rang 6.

### Hilfe-Center mit Bildern (24.11.2026, app-v346)

**Anlass:** „Ausführliches Hilfe-Center mit Bildern und Texten“. Vorhanden: 7 bebilderte Anleitungen und eine durchsuchbare Textsammlung.
**Umfang:** 18 Anleitungen in 6 Themengruppen auf der Hilfe-Seite; Bilder per Skript aus der App (Deutsch, Englisch; andere Sprachen sehen die englischen Bilder mit übersetztem Text).

**Leitplanken vor dem Bau geprüft:**

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: statische Seite, Bilder mit fiktiven Beispieldaten |
| 2 Kein Server | passt: statische Dateien auf pdfmy.de |
| 3 Ohne Tracking | passt: keine Zählung, welche Anleitung gelesen wird |
| 4 Einfach | passt: Kacheln nach Aufgaben, rote Nummern im Bild, kurze Schritte |
| 5 Prüfbar | tests/hilfe-center.test.js |
| 6 Wenig aktive Inhalte | passt: keine neuen Skripte |

### Störpunkte bei Fax und Staub (26.11.2026, app-v348)

**Anlass:** Lücke aus der Fax-Messung 24.11.2026 („Offen: Entfernen von Störpunkten“). ABBYY und Acrobat haben eine Fleckentfernung („Despeckle“) beim Scannen.
**Umfang:** nur die Arbeitskopie der Texterkennung, keine sichtbare Änderung am Seitenbild (keine Gefahr, echte Inhalte im gespeicherten Dokument zu verlieren); keine neue Einstellung.

**Leitplanken vor dem Bau geprüft:**

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: Bildverarbeitung im Browser |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: automatisch, kein Schalter |
| 5 Prüfbar | Messung vorher/nachher, Test-Gate mit 6 gestörten Fax-Seiten und Erhalt-Test für Punkte |
| 6 Wenig aktive Inhalte | passt |

**Ehrliche Grenze:** Störpunkte direkt an Buchstaben bleiben (sonst gingen echte Satzzeichen verloren); längere Striche werden nicht entfernt.

### Word 97–2003 mit Formatierung (26.11.2026, app-v349)

**Anlass:** Lücke aus dem Wettbewerbsvergleich (Rang 9): .doc nur als Text. Behörden und Vereine haben viele alte .doc-Vorlagen.

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: eigener Leser im Browser |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | passt: Datei öffnen, keine Einstellung |
| 5 Prüfbar | Korpus .doc gegen .docx, Robustheitstest |
| 6 Wenig aktive Inhalte | passt: Makros und eingebettete Objekte werden nicht ausgeführt |

**Ehrliche Grenze:** Textfelder werden als Absätze hinter ihrem Anker übernommen, nicht frei platziert (wie bei .docx; Fuß- und Endnoten seit app-v351, Textfelder und Spalten seit app-v352); Formatvorlagen-Schriftgrößen werden über die Überschriften-Ebene abgebildet.

### Diagramme in Word-Dateien (27.11.2026, app-v353)

**Anlass:** Wettbewerbsvergleich Abschnitt 4 („Word → PDF: keine … Diagramme“). Diagramme in .docx fehlten im PDF ohne Hinweis – Datenverlust bei Jahresberichten und Statistiken.

**Umsetzung:** Werte aus dem im Diagramm gespeicherten Zwischenstand (wie bei PowerPoint, js/slides.js chartOf), Farben aus theme1.xml mit Helligkeitsstufen, Größe aus wp:extent. Der Folien-Zeichner wurde eigenständig (Slides.drawChart) und zeichnet nun auch in js/textpdf.js. Leitplanken gewahrt: lokal, ohne Upload, keine neue Bibliothek.

**Ehrliche Grenze:** Blasen-, Kurs- und Oberflächendiagramme erscheinen als Hinweis „[Diagramm: Titel]“ (Punkt, Netz und Kombinationen mit zweiter Achse seit app-v355 gezeichnet). Seit app-v354 auch .odt-Diagramme gezeichnet; .doc-Diagramme (OLE, Werte in eingebetteter BIFF-Arbeitsmappe) nur als Hinweis „[Diagramm]“.

### PowerPoint 97–2003 direkt im Browser (17.12.2026, app-v401)

**Anlass:** GF 17.12.2026 „Lücken prüfen und schließen“. Wettbewerbsvergleich Rang 9 (alte Office-Formate): .doc und .xls liest PDFMy seit app-v291/v349 selbst, .ppt ging nur mit LibreOffice über pdfmy Scan – sonst kam ein Hinweis. Acrobat, PDF24, iLovePDF und Smallpdf wandeln .ppt um (mit Upload bzw. Installation).

**Umsetzung:** `Slides.ppt` in js/slides.js liest die OLE-Verbunddatei (js/email.js readCfb) nach MS-PPT: Persist-Verzeichnisse (neuester Stand gewinnt), Folienliste mit Gliederungstexten, OfficeArt-Formen mit Lage, Gruppen, Text, Absatz-/Zeichenformat, Füllung, Linie, Bildern aus „Pictures“, Farbschema, Hintergrund und Formen des Masters. Gezeichnet wird mit dem vorhandenen Folien-Zeichner (wie .pptx/.odp).

| Leitplanke | Prüfung |
|---|---|
| 1 Alles bleibt auf dem Rechner | passt: eigener Leser im Browser, kein Upload |
| 2 Kein Server | passt |
| 3 Ohne Tracking | passt |
| 4 Einfach | verbessert: Datei öffnen statt Hinweis „LibreOffice installieren“ |
| 5 Prüfbar | tests/ppt.test.js mit echter PowerPoint-97-Datei (LibreOffice), Sichtvergleich mit dem PDF von LibreOffice |
| 6 Wenig aktive Inhalte | passt: Makros, OLE-Objekte und Skripte werden nie ausgeführt |
| 8 Behördennetze | passt: kein Vorladen, der Leser steckt im vorhandenen Folien-Modul |

**ISO 25010:** Funktionale Eignung (Vollständigkeit der Formate) und Benutzbarkeit (kein Umweg über eine Installation) verbessert; Zuverlässigkeit: beschädigte und kennwortgeschützte Dateien ergeben eine verständliche Meldung statt eines Absturzes; Wartbarkeit: ein Zeichner für alle Folienformate.

**Ehrliche Grenze:** Eingebettete Diagramme ohne Bildvorschau und EMF/WMF-Grafiken erscheinen als Platzhalter; Schriftgrößen, die nur im Master stehen, werden mit den PowerPoint-Vorgaben angenähert. Eine Datei, die PowerPoint selbst gespeichert hat (Texte in der Gliederung), lag zum Test nicht vor – der Weg ist nach MS-PPT gebaut, aber nur mit LibreOffice-Dateien geprüft.

