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
| K24 | OCR-Text prüfen und korrigieren, unsichere Wörter markieren | ⏳ |
| K25 | RTF mit Formatierung, XPS mit Linien und Flächen | ✅ v388 |

## E – Bearbeiten, Formulare, Export

| Nr. | Lücke | Status |
|---|---|---|
| E1 | Seitenaktionen rückgängig (Löschen, Drehen, Verschieben …) | ◐ Löschen, Verschieben, Duplizieren, Einfügen, Umsortieren (v388); Drehen noch nicht |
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
| E15 | Formulare direkt auf der Seite ausfüllen | ⏳ |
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
