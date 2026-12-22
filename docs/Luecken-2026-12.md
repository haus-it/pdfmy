# PDFMy – 100 Lücken (Auftrag GF 10.12.2026)

Gefunden am 10.12.2026 von vier Prüfdurchgängen über den Code (je Bereich 25), jede Lücke mit Beleg im Code geprüft und gegen
`docs/Wettbewerb-2026-11.md`, `docs/Wettbewerb-Signatur.md`, CHANGELOG und KONZEPT.md Abschnitt 4 (Leitplanken) abgeglichen.
Ausgenommen: schon Umgesetztes, Verworfenes und GF-Entscheidungen (Stores, QES-Fernsignatur, Docker, Konten).
Status: ✅ geschlossen (Version) · ⏳ offen · ◐ teilweise. Reihenfolge der Arbeit: zuerst Fehler mit Datenverlust, Geld oder Sicherheit.

## B – Büro, Ablage, Rechnung, Verein

| Nr. | Lücke | Status |
|---|---|---|
| B1 | Fristarten Sozial- und Arbeitsrecht (§§ 84, 87 SGG mit § 37 Abs. 2 SGB X, § 66 ArbGG, § 692 ZPO) | ✅ v388 |
| B2 | Schweiz: Kanton wählbar, Karfreitag/Ostermontag/Pfingstmontag/Stephanstag | ✅ v388 |
| B3 | Rechtsbehelfsfrist im Brief: AT „binnen vier Wochen“, CH „innert 30 Tagen“, DE 2-Wochen-Fristen | ✅ v388 |
| B4 | Zahlungsziel ohne Datum („innerhalb von 14 Tagen“) als Frist | ✅ v388 |
| B5 | Briefe aus AT/CH: 4-stellige PLZ, Behörden (Bezirkshauptmannschaft, Betreibungsamt …) | ◐ PLZ und Behörden AT/CH (v388); Rechtsbehelfsfristen AT/CH siehe B3 |
| B6 | CHF und Schweizer Zahlenformat 1'234.50 | ◐ Kontoauszug (v388); Brief und Belegliste offen |
| B7 | Aufbewahrungsfristen nach Land (AT 7 J., CH 10 J.) | ✅ v388 |
| B8 | CSV-Formelinjektion im Posteingangsbuch | ✅ v388 |
| B9 | Kontoabgleich prüft Zahlungsrichtung nicht (Eingang markierte Rechnung als bezahlt) | ✅ v388 |
| B10 | DKB-Export: „Umsatztyp“ als Betrag gelesen; Gegenpartei aus falscher Spalte | ✅ v388 |
| B11 | Skonto beim Abgleich (bis 5 %, nur mit Rechnungs-Nr., nie „sicher“) | ✅ v388 |
| B12 | Kontoauszug-CSV in Windows-1252 bei Spenden und Beiträgen | ✅ v388 |
| B13 | Beiträge: Zweck/Präfix aus dem Vorjahr, Abgleich ohne Zeitraum | ✅ v388 |
| B14 | SEPA: Mandatsänderung bei neuer Bankverbindung (AmdmntInd/SMNDA) | ✅ v388 |
| B15 | SEPA: Mandat verfällt nach 36 Monaten ohne Einzug | ✅ v388 |
| B16 | SEPA: Rücklastschriften im Kontoauszug erkennen | ✅ v388 |
| B17 | E-Rechnung: Reverse Charge, ig. Lieferung, Ausfuhr, AT/CH-Sätze, Verkäuferland | ✅ v388 |
| B18 | E-Rechnung: Gutschrift/Rechnungskorrektur mit Bezug in der Oberfläche | ✅ v388 |
| B19 | E-Rechnung: Nachlass, Zuschlag, Skonto, Leistungszeitraum | ✅ v388 |
| B20 | E-Rechnung: Einzelpreise mit mehr als 2 Nachkommastellen | ✅ v388 |
| B21 | E-Rechnung: Fälligkeit einen Tag zu früh über die Zeitumstellung | ✅ v388 |
| B22 | E-Rechnung: Kundenliste und Liste der Ausgangsrechnungen | ✅ v388 |
| B23 | E-Rechnung prüfen: USt je Kategorie, Menge × Preis, IBAN-Prüfziffer, Fälligkeit | ✅ v388 |
| B24 | Schweiz: Beitragsrechnungen mit QR-Rechnung in Serie | ⏳ |
| B25 | Kassenbericht: mehrere Konten und Barkasse | ⏳ |

## S – Signatur, Sicherheit, Prüfung

| Nr. | Lücke | Status |
|---|---|---|
| S1 | Eigene unsichtbare Signatur galt in der PDF/A-Prüfung als Fehler | ✅ v388 |
| S2 | Mitunterzeichnen: /Tabs /S fehlte (PDF/UA) | ✅ v388 |
| S3 | Sichtbarer Stempel fällt ohne Hinweis weg (gedrehte Seite, Strukturbaum) | ✅ v388 |
| S4 | Zeitstempel in Signaturen wird nicht kryptografisch geprüft | ✅ v388 |
| S5 | Sperrprüfung (OCSP/CRL) statt geratenem „LTV“ | ⏳ |
| S6 | RSA-PSS-Signaturen prüfen | ✅ v388 |
| S7 | Zertifizierungssignatur (DocMDP), Felder sperren (FieldMDP) | ⏳ |
| S8 | Nachträgliche Änderungen aufschlüsseln (Shadow/ISA-Angriffe) | ✅ v388 |
| S9 | „Signierte Fassung anzeigen“ | ✅ v388 |
| S10 | Prüfbericht der Signaturprüfung als PDF | ✅ v388 |
| S11 | .p12 mit EC-Schlüssel (ECDSA) signieren | ⏳ |
| S12 | Schlüssel sperren / Zertifikat einzeln entfernen | ⏳ |
| S13 | Verschlüsselte PDF signieren | ⏳ |
| S14 | Bytes nach %%EOF: Mitunterzeichnen scheiterte, Meldung riet zum Falschen | ✅ v388 |
| S15 | Langzeitprüfdaten für empfangene Signaturen | ⏳ |
| S16 | Unterzeichner einer Anfrage mit eigenem Zertifikat | ⏳ |
| S17 | Schwärzen nur im Bereich statt ganze Seite als Bild | ⏳ |
| S18 | Schwärzen: Lesezeichen, XMP und Anhänge prüfen | ✅ v388 |
| S19 | Schwärzungsgrund/Überlagerungstext | ✅ v388 |
| S20 | Schwärzen-Vorschläge: Kreditkarte, KVNR, Ausweis, BIC, Kennzeichen, AHV | ✅ v388 |
| S21 | Fremde Schwärzungsmarkierungen (Redact) anwenden | ✅ v388 |
| S22 | Passwortschutz: Berechtigungskennwort, „nur Bearbeiten sperren“, Kennwortstärke | ✅ v388 |
| S23 | Wasserzeichen mit Platzhaltern und Optionen | ✅ v388 |
| S24 | PDF/A-Prüfung kennt PDF 2.0 und PDF/A-4 | ✅ v388 |
| S25 | Barrierefreiheitsprüfung: Links, Feldbeschreibungen, Überschriftenfolge | ✅ v388 |

## K – Scannen, Kamera, OCR, Import

| Nr. | Lücke | Status |
|---|---|---|
| K1 | Kamera-Art (Ausweis/Whiteboard/Buch) geht nach Drehen/Ecken verloren | ✅ v388 |
| K2 | „Text neu erkennen“ ersetzt alte Textebene beim Speichern nicht | ⏳ |
| K3 | Zuschneiden/Entzerren löscht Anmerkungen ohne Rückfrage/Rückgängig | ✅ v388 |
| K4 | Scan-Ordner ignoriert TIFF und HEIC | ✅ v388 |
| K5 | Scan-Ordner meldet Fehler nicht | ✅ v388 |
| K6 | Scan abbrechen | ✅ v388 |
| K7 | Vorlagengröße wählbar (Letter, Legal, A5) | ⏳ |
| K8 | Scan-Auflösung wählbar | ✅ v388 |
| K9 | Scans an bestimmter Stelle einfügen | ✅ v388 |
| K10 | Hot Folder: alle Formate wie beim Öffnen | ✅ v388 |
| K11 | Hot Folder mit Unterordnern | ✅ v388 |
| K12 | E-Mail-Import: TIFF (Fax), HEIC, Office, ZIP | ✅ v388 |
| K13 | Fehlerhafte E-Mail-Anhänge melden | ✅ v388 |
| K14 | Bild aus der Zwischenablage einfügen | ✅ v388 |
| K15 | .docm, .dotx, .xlsm, .xltx, .ott, .ots öffnen | ✅ v388 |
| K16 | Kamera verweigert → Galerie öffnet wirklich die Galerie | ✅ v388 |
| K17 | Kamera auswählen (Dokumentenkamera) | ✅ v388 |
| K18 | Zoom und Fokus per Antippen | ✅ v388 |
| K19 | Prüfansicht: Seite löschen mit Rückgängig | ✅ v388 |
| K20 | Buch-Modus von rechts nach links | ✅ v388 |
| K21 | Gewölbte Buchseiten begradigen | ⏳ |
| K22 | Mehrere Belege trennen: schräge Belege gerade richten | ⏳ |
| K23 | Ausweiskopie für Reisepass (ID-3) | ✅ v388 |
| K24 | OCR-Text prüfen und korrigieren, unsichere Wörter markieren | ✅ v411 |
| K25 | RTF mit Formatierung, XPS mit Linien und Flächen | ✅ v388 |

## E – Bearbeiten, Formulare, Export

| Nr. | Lücke | Status |
|---|---|---|
| E1 | Seitenaktionen rückgängig (Löschen, Drehen, Verschieben …) | ✅ v388/v402 (Drehen in v402) |
| E2 | (= K3) Entzerren löscht Anmerkungen und OCR | ✅ v388 |
| E3 | „Auf alle Seiten“ zuschneiden: ein Rückgängig-Schritt | ✅ v388 |
| E4 | Gedrehte Seite mit Anmerkung wird beim Speichern zum Bild | ⏳ |
| E5 | Graustufen ohne Umwandlung in Bilder | ⏳ |
| E6 | Seiten an bestimmter Stelle einfügen, Seite ersetzen | ✅ v388 |
| E7 | Reihenfolge umkehren, nach Dateiname sortieren | ✅ v388 |
| E8 | Seiten per Tastatur verschieben (Alt+Pfeil), Entf löscht | ✅ v388 |
| E9 | Zoom: Seitenbreite, ganze Seite, 100 %, Strg+Plus/Minus/0 | ✅ v388 |
| E10 | Objekte: Pfeiltasten, Strg+C/V/D | ✅ v388 |
| E11 | Textwerkzeug: Schriftart, Fett/Kursiv, mehr Farben | ✅ v388 |
| E12 | Stempel mit eigenem Text, Name und Uhrzeit | ✅ v388 |
| E13 | Wasserzeichen als Bild, Lage und Deckkraft (mit S23) | ◐ Lage, Deckkraft, Farbe, Platzhalter (v388); Bild als Wasserzeichen offen |
| E14 | Seitenzahlen: Startwert, ab Seite 2, „Seite x von y“, Position | ✅ v388 |
| E15 | Formulare direkt auf der Seite ausfüllen | ✅ v408 |
| E16 | Feldbeschriftung aus der Kurzinfo (TU) statt technischem Namen | ✅ v388 |
| E17 | Formular zurücksetzen | ✅ v388 |
| E18 | Vorhandene Formularfelder bearbeiten | ⏳ |
| E19 | Formular-Designer: Feldeigenschaften | ⏳ |
| E20 | Fremde Kommentare beantworten, Status, löschen | ⏳ |
| E21 | Kommentare exportieren/importieren, Zusammenfassung | ✅ v388 |
| E22 | Drucken: ausgewählte, gerade/ungerade Seiten, ohne Anmerkungen | ✅ v388 |
| E23 | Excel-Export: Tabellen über Seiten zusammenführen, CSV | ✅ v388 |
| E24 | PowerPoint-Export bearbeitbar | ✅ v388 |
| E25 | PDF→Word mit Bildern | ✅ v388 |

E2 und K3 sind derselbe Fehler (beide ✅); als Ersatz zählt U1.

## U – Bedienung, Handy, Offline, Website

| Nr. | Lücke | Status |
|---|---|---|
| U1 | pdf.js-Dokumente nie freigegeben (Speicherleck) | ✅ v388 |
| U2 | Fortlaufende Ansicht behält jede gezeichnete Seite | ✅ v388 |
| U3 | Geteilte Datei bleibt nach gescheiterter Übernahme liegen | ✅ v388 |
| U4 | Doppelklick-Zuordnung nur für PDF/JPG/PNG | ✅ v388 |
| U5 | „Teilen“ nimmt keine Office-, eml-, xml-Dateien an | ✅ v388 |
| U6 | Schnellstart aus der Taskleiste bei offenem Dokument ohne Rückmeldung | ✅ v388 |
| U7 | Hilfe offline nur nach früherem Besuch | ✅ v388 |
| U8 | Schalter Hell/Dunkel/System | ✅ v388 |
| U9 | Fokusrahmen im Windows-Kontrastmodus | ✅ v388 |
| U10 | Ein-Tasten-Kürzel abschaltbar (WCAG 2.1.4) | ✅ v388 |
| U11 | Menü „Mehr“: Pfeiltasten, schließt beim Wegtabben | ✅ v388 |
| U12 | Fokus nach Dialog zurück zum Auslöser | ✅ v388 |
| U13 | Funktionssuche sagt Trefferzahl an | ✅ v388 |
| U14 | Funktionssuche: Umlaute und Tippfehler | ✅ v388 |
| U15 | Plural nach Sprache (Intl.PluralRules) | ⏳ |
| U16 | i18n-check meldet fehlende Schlüssel als Fehler | ✅ v388 |
| U17 | „Was ist neu“ nach einem Update | ✅ v388 |
| U18 | Zwei-Finger-Zoom | ✅ v388 |
| U19 | (= K14) Strg+V fügt Bild/PDF ein | ✅ v388 |
| U20 | Hinweis am Knopf „Öffnen“ nannte nur PDF/JPG/PNG | ✅ v388 |
| U21 | Erklärungen nur im title, am Touchgerät unsichtbar | ✅ v388 |
| U22 | Hilfe: Suchleiste verdeckt angesprungene Überschriften | ✅ v388 |
| U23 | Aktionsknöpfe im Inhaltsverzeichnis zu blass | ✅ v388 |
| U24 | Betrachter: „Dokument schließen“ und „Einpassen“ | ✅ v388 |
| U25 | Manifest ohne id und screenshots | ◐ id (v388) |

---

# Zweite Runde – die nächsten 100 Lücken (Auftrag GF 17.12.2026)

Gefunden am 17.12.2026 von vier Prüfdurchgängen (je Bereich 25, je Lücke mit Beleg Datei:Zeile), abgeglichen mit der ersten Runde,
CHANGELOG und KONZEPT.md Abschnitt 4. Dazu die offenen Punkte der ersten Runde. Status wie oben; Tests in `tests/luecken-v402.test.js`.

## Erste Runde, noch offen

| Nr. | Lücke | Status |
|---|---|---|
| E1 | Drehen rückgängig machen | ✅ v402 |
| B6 | CHF und Schweizer Zahlenformat im Brief und in der Belegliste | ✅ v402 |

## B – Büro, Rechnung, Verein, Bewerbung (zweite Runde)

| Nr. | Lücke | Status |
|---|---|---|
| B26 | Beträge ohne Tausenderpunkt („1234,56 €“ wurde 234,56) | ✅ v402 |
| B27 | Abgekürzte Monatsnamen („12. Dez. 2026“) | ✅ v402 |
| B28 | Fristen ohne Jahr („bis zum 30.11.“) | ✅ v402 |
| B29 | Klagefrist im Widerspruchsbescheid | ✅ v402 |
| B30 | Beitragsabgleich: „B2026-1“ nimmt Zahlung von „B2026-12“ | ✅ v402 |
| B31 | Kontoauszug als Tabulator-CSV liefert 0 Umsätze | ✅ v402 |
| B32 | Englische Bank-Exporte (N26, Revolut, Wise, PayPal) | ✅ v402 |
| B33 | CAMT-Sammelbuchungen in Einzelbuchungen aufteilen | ⏳ |
| B34 | Sammelbestätigung: Anlage bricht nach ~40 Zuwendungen ab | ✅ v410 |
| B35 | E-Rechnung: BR-CO-26 falsch bewertet | ✅ v409 |
| B36 | E-Rechnung erstellen: Steuersätze AT/CH in der Auswahl | ✅ v409 |
| B37 | ZUGFeRD-PDF: Einzelpreis auf 2 Stellen gerundet | ✅ v409 |
| B38 | Doppelte Rechnungsnummern, Nummernfolge bei eigenem Format | ✅ v409 |
| B39 | ZUGFeRD 1.0 erkennen | ⏳ |
| B40 | E-Rechnungs-XML: &#x…; und ISO-8859-1 | ✅ v409 |
| B41 | Vereinslisten auch als .ods/.xls | ✅ v410 |
| B42 | Vereinsbriefe je Mitglied als PDF und E-Mail-Entwurf | ⏳ |
| B43 | Zuwendungsbestätigung für Sachzuwendungen | ⏳ |
| B44 | Bewerbungsliste: Windows-1252 und Komma-CSV | ✅ v402 |
| B45 | Bewerbungsliste: Schutz vor Formeln in der CSV | ✅ v402 |
| B46 | Nachweis Eigenbemühungen: Ansprechpartner und Fundstelle | ⏳ |
| B47 | XLSX mit Datumssystem 1904 (Mac) | ✅ v402 |
| B48 | Kalenderdateien nach Bytes falten (RFC 5545) | ✅ v402 |
| B49 | Vereinsbriefe: 4-stellige PLZ in der Ortszeile | ✅ v402 |
| B50 | SEPA: einmalige Lastschrift (OOFF) | ✅ v409 |

## S – Signatur, Sicherheit, Datenschutz (zweite Runde)

| Nr. | Lücke | Status |
|---|---|---|
| S26 | Signieren mit noch nicht gültigem Zertifikat | ✅ v402 |
| S27 | .p12 mit mehreren Schlüsseln: falsches Paar | ⏳ |
| S28 | Signieren: Schlüsselverwendung nicht geprüft | ⏳ |
| S29 | Prüfung: Schlüsselverwendung des Unterzeichners | ⏳ |
| S30 | Prüfung: SignerInfo mit SubjectKeyIdentifier | ⏳ |
| S31 | Prüfung: signing-certificate-v2 abgleichen | ⏳ |
| S32 | Selbst erstelltes Zertifikat zeigt grün statt „Identität nicht bestätigt“ | ✅ v409 |
| S33 | Ungültiger Zeitstempel lässt die Leiste grün | ✅ v402 |
| S34 | Zeit ohne Zeitstempel als unbestätigt kennzeichnen | ✅ v409 |
| S35 | Mitunterzeichnen trotz Zertifizierung (DocMDP P=1) | ✅ v402 |
| S36 | LTV: OCSP-Antwort „gesperrt“ wird eingebettet | ⏳ |
| S37 | Mit Kennwort geöffnete PDF wird unverschlüsselt gespeichert | ✅ v409 |
| S38 | Versteckte Daten entfernen + PDF/A: Autor bleibt in XMP | ✅ v402 |
| S39 | Versteckte Daten entfernen löscht Fälschungsschutz-Vermerk | ✅ v402 |
| S40 | Urkunden: Bilder/Stempel/Formen ohne Fälschungsvermerk | ⏳ |
| S41 | Schwärzen: Nachprüfung scheitert still | ✅ v402 |
| S42 | Schwärzen: kurze Wörter bleiben in Metadaten | ✅ v402 |
| S43 | Schwärzen: Begriff bleibt im Dateinamen | ✅ v402 |
| S44 | Schwärzen: Seitenbezeichnungen, Sprungziele, Link-Adressen | ✅ v410 |
| S45 | PDF/A-Prüfung: Links ohne Druck-Kennzeichen | ✅ v402 |
| S46 | Service Worker speichert melden.php-Antworten (mit Token) | ✅ v402 |
| S47 | Service Worker: ignoreSearch liefert fremde Antworten | ✅ v402 |
| S48 | melden.php: Eingangsmail an beliebige Adressen | ✅ v402 |
| S49 | melden.php: App-Meldungen ohne Herkunftsprüfung (CSRF) | ✅ v402 |
| S50 | melden.php: 90-Tage-Löschung nur beim Abruf | ✅ v402 |

## K – Scannen, Import, Export (zweite Runde)

| Nr. | Lücke | Status |
|---|---|---|
| K26 | PDF-Seiten mit /Rotate 90: keine Wortpositionen für Word/Excel | ⏳ |
| K27 | PDF→Word: harter Umbruch je Seite, Absätze geteilt | ⏳ |
| K28 | PDF→Word: Seitenformat nur von Seite 1 | ✅ v412 |
| K29 | PDF→Word: Zeilen- und Absatzabstand fest | ⏳ |
| K30 | PDF→Word: nur fünf Schriftfamilien | ⏳ |
| K31 | PDF→Word: Farbe, Unterstreichung, Hoch-/Tiefstellung | ⏳ |
| K32 | Silbentrennung bei é/ñ/ø und weichem Trennzeichen | ✅ v402 |
| K33 | PDF→Word: Links | ⏳ |
| K34 | PDF→Word: Bilder aus Scanseiten, Grenze 20 Bilder | ⏳ |
| K35 | Excel-Export: Zahlen in mehr Schreibweisen | ✅ v402 |
| K36 | Excel-Export: Prozent und ganze Zahlen | ✅ v402 |
| K37 | Visitenkarte: mehrere Nummern und E-Mails | ✅ v402 |
| K38 | Visitenkarte: Land in der Anschrift | ✅ v402 |
| K39 | Visitenkarte: Namen in Großbuchstaben | ✅ v402 |
| K40 | Visitenkarte: Telefonnummern international (+49, ohne (0)) | ✅ v402 |
| K41 | Visitenkarten: mehrere als Sammel-vCard und Outlook/Google-CSV | ⏳ |
| K42 | Visitenkarte: vCard/MeCard aus QR-Code | ✅ v410 |
| K43 | E-Mail-Import: Kopfzeilen in rohem UTF-8 | ✅ v409 |
| K44 | E-Mail-Import: Datum (.msg), An/Cc | ✅ v409 |
| K45 | E-Mail als Seite: Abbruch nach 600 Zeilen | ✅ v409 |
| K46 | E-Mail-Anhänge (pptx, rtf, txt, eml, zip) still verworfen | ✅ v409 |
| K47 | Automatisch drehen auch bei gescannten PDFs | ⏳ |
| K48 | Excel-Import: Uhrzeiten, 1904, Zeitzone | ✅ v402 |
| K49 | PDF→TIFF: mehrseitig und komprimiert | ⏳ |
| K50 | Verkleinern ohne Text zu rastern | ⏳ |

## U – Bedienung, Integration, Website (zweite Runde)

| Nr. | Lücke | Status |
|---|---|---|
| U26 | Outlook-Add-in: Skriptfehler, wenn Outlook keinen Anhang weitergibt | ✅ v412 |
| U27 | Outlook-Add-in und Übergabe: .doc/.xls/.ppt/.msg u. a. fehlen, .ppt als „PDF“ behandelt | ✅ v412 |
| U28 | Office-Dialog wartet ohne Zeitgrenze auf PDFMy | ✅ v412 |
| U29 | Offline: einbetten.html fehlt im Offline-Vorrat | ✅ v412 |
| U30 | „In PDFMy öffnen“ in Word/Excel/PowerPoint zeigt Fehler nicht an | ✅ v412 |
| U31 | Outlook-Aufgabenbereich: Knöpfe ohne Dateinamen für Screenreader | ✅ v412 |
| U32 | pdfmy Scan: Outlook-Anhang über Pfad statt Kennwort-Weg (Meldung 2026-0027) | ⏳ |
| U33 | pdfmy Scan: Notweg /attachment nur für PDF und Bilder | ⏳ |
| U34 | Nicht lesbare übergebene Datei: Ursache nur in der Statuszeile | ✅ v409 |
| U35 | Chrome „Local Network Access“: falsche Meldung „pdfmy Scan läuft nicht“ | ⏳ |
| U36 | pdfmy Scan: Bilder/Office öffnen im Browser-Tab statt im App-Fenster | ⏳ |
| U37 | Manifest: file_handlers/share_target ohne .ppt, .epub, .txt u. a. | ✅ v409 |
| U38 | Rechtsklick „In PDFMy öffnen“ ohne .doc/.xls/.ppt/.epub | ⏳ |
| U39 | pdfmy Scan nur Deutsch bzw. 10 Sprachen | ⏳ |
| U40 | Browser-Erweiterung nur in 29 Sprachen | ⏳ |
| U41 | Browser-Erweiterung: lokale PDFs (file://) | ⏳ |
| U42 | Rechts-nach-links: Ausrichtung vieler Teile | ⏳ |
| U43 | Seitenleiste wird bei jeder OCR-Änderung neu gebaut, Fokus springt | ✅ v410 |
| U44 | Mini-Knöpfe ✂ und × ohne zugänglichen Namen | ✅ v402 |
| U45 | Hinweise verschwinden auch bei Maus/Fokus darauf (WCAG 2.2.1) | ✅ v409 |
| U46 | Auswahl „Unterschrift“: aria-expanded, schließt nicht beim Wegtabben | ✅ v409 |
| U47 | Hilfe-Suche: Fokus geht nach Treffer verloren | ✅ v409 |
| U48 | Hilfe: Ein-Tasten-Kürzel „/“ nicht abschaltbar (WCAG 2.1.4) | ✅ v409 |
| U49 | „Was ist neu“ zeigt noch v388 | ✅ v402 |
| U50 | Knopf „Fehler melden“ verspricht noch E-Mail | ✅ v402 |
