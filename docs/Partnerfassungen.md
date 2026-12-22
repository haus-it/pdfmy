# Partnerfassungen: Updates übergeben, ohne die Gestaltung zu beschädigen

Stand 22.12.2026 · Entscheidung GF 14.12.2026 · aktive Partnerfassung: pdfmy.ge (wieder eingerichtet 22.12.2026, GF)

> **22.12.2026 (GF):** Die Partnerschaft mit pdfmy.ge ist wieder eingerichtet: Lizenzeintrag PDFMy-L-2026-002 und README-Hinweis, Meldeweg (melden.php, Korrekturseite), Updates über den Partnerweg und die Freigabe in pdfmy Scan (Windows 1.27.0, Mac/Linux 1.17.0). Namen und Firmenangaben des Betreibers bleiben wegen des Löschwunschs vom 19.12.2026 draußen, bis er einer Nennung zustimmt.

## 1. Ziel

PDFMy kann auch von Partnern mit eigener Gestaltung und eigenen Inhalten betrieben werden. Für alle Partner gilt:

- **Funktion fließt weiter.** Fehlerkorrekturen und neue Funktionen von PDFMy erreichen die Partnerfassung mit jedem Update.
- **Gestaltung bleibt unangetastet.** Gestaltung und Inhalte macht das Team des Partners. Ein Update von uns darf sie nie verändern.
- **Getrennte Inhalte.** pdfmy.de und die Partnerseite laufen getrennt, jede mit eigenen Texten, eigener Hilfe, eigenen Rechtstexten und eigener Sprache.
- **Ein Meldeweg.** Fehlermeldungen gehen direkt in unseren Meldeordner. Die Herkunft wird mitgeschickt.
- **Der Rückweg zählt.** Verbesserungen des Partners prüfen wir nach ISO/IEC 25010 (`docs/ISO-Konformitaet.md`, Abschnitt 3a). Was allen hilft, geht in PDFMy.

## 2. Zwei Schichten

| Schicht | Gehört | Inhalt | Wer ändert? |
|---|---|---|---|
| **Kern** | Mentor GmbH | `js/` (außer `config.js`), `i18n/*.json`, `vendor/`, `tests/`, Werkzeuge | nur wir; der Partner schlägt Änderungen vor |
| **Partnerschicht** | Partner | `local/` (CSS, Schriften, Bilder, eigene Skripte, Seiten), `js/config.js`, Offline-Liste `sw.js`, Startseite und eigene Unterseiten | nur der Partner; wir nur auf ausdrückliche Anweisung der Geschäftsführung |

Wir können die Gestaltung des Partners nicht selbst „besitzen“. Sie entwickelt sich laufend weiter. Deshalb liefern wir nur den Kern.

## 3. Ablauf eines Updates

1. **pdfmy.de veröffentlichen.** Der Deploy läuft wie immer über `tools/deploy.ps1`: Test-Gate, Probelauf, Freigabeprotokoll.
2. **In den Partnerzweig zusammenführen** (je Partner ein Zweig). Bei Konflikten gilt:
   - In der Partnerschicht gewinnt immer der Partner.
   - Im Kern übernehmen wir unsere Korrektur, wenn sie allgemein ist.
   - Hat der Partner etwas gleichwertig gelöst, bleibt seine Lösung. Es wird nichts doppelt eingebaut.
3. **Partner-Testlauf** im Zweig. Er besteht aus drei Teilen:
   - Alle PDFMy-Tests laufen mit. Ausgenommen sind nur Tests auf einer Ausnahmeliste, jeder mit Begründung, und die Liste darf nicht still wachsen.
   - Ein Grundlagentest prüft die gleichwertigen Lösungen des Partners und dass jede Programmdatei in seiner Offline-Liste steht.
   - Ein **Wächter** prüft Prüfsummen aller Dateien der Partnerschicht. Hat ein Update dort etwas verändert, schlägt er fehl, und es wird nicht übergeben.
4. **Berührungsbericht.** Wir listen die Kernänderungen auf, die die Partnerschicht spüren könnte: geänderte IDs, Klassen, Fenster und Texte, an die sich das CSS oder die Skripte des Partners hängen. Den Bericht bekommt der Partner **vor** der Übergabe. Bei einem Konflikt stimmen wir uns vorher ab.
5. **Übergabe.** Der Partner bekommt das Kern-Update (nur Kerndateien), das Änderungsprotokoll, den Prüfbericht und die Liste neuer Programmdateien für seine Offline-Liste.
6. **Der Partner prüft und veröffentlicht.** Er spielt das Update in seiner Testumgebung ein, prüft die Gestaltung am PC und am Handy, veröffentlicht und meldet kurz zurück.
7. **Meldungen danach** kommen über den Meldeweg in unseren Ordner. Wir beheben eindeutige Fehler im Kern und liefern sie mit dem nächsten Update.

## 4. Rückweg: Verbesserungen des Partners

Der Partner schickt Änderungen als Textvergleich mit Beschreibung.

**Meldeweg (GF 16.12.2026):** `https://pdfmy.de/korrektur-entwicklung.html` – Fehler, Verbesserungen, Textkorrekturen und Code-Beiträge mit genauen Angaben (Schritte, Ist/Soll, Gerät, Version, Git-Basis, Dateien und Zeilen, Konsole, Patch, Testfall, Auswirkungen). **Rein textbasiert, kein Upload** – jeder Datei-Upload gilt als Sicherheitsrisiko; Patches werden als Text eingefügt (bis 60 000 Zeichen je Meldung). Ein Mensch bestätigt jede Meldung vor dem Senden. Die Seite ist **nicht verlinkt** und für Suchmaschinen gesperrt; den Link gibt nur die Geschäftsführung weiter. Abholen mit `node tools/meldungen.js liste`; eingereichte Patches wie jeden fremden Beitrag prüfen, nie ungeprüft anwenden. Direkte Meldungen von einer Partner-Website müssen in `melden.php` (`PARTNER`) freigeschaltet werden; derzeit ist keine freigeschaltet.

1. Wir prüfen jeden Punkt nach ISO/IEC 25010: Ist es auch bei uns ein Fehler oder eine Lücke?
2. Allgemeines übernehmen wir in den Kern, mit Test.
3. Partnerspezifisches bleibt in seiner Schicht.
4. Fehler, die wir in der Partnerfassung finden, melden wir dem Partner mit einem Korrekturvorschlag.

## 5. Ziel auf Dauer: gleicher Kern für alle

Ändert ein Partner Dateien **im** Kern, braucht jedes Update eine Zusammenführung von Hand. Schritt für Schritt holen wir solche Abweichungen in den Kern zurück, als **Einstellungen der Partnerfassung** in `config.js` (z. B. Land, feste Sprache, Fristenberechnung).

Sobald der Kern bei allen Partnern gleich ist, wird ein Update einfach: **Kernordner austauschen, Partnerschicht bleibt.** Für eigene Server gibt es das schon (`tools/selfhost.js`: signierte Kanäle, `eigene-links.json` bleibt erhalten).

## 6. Regeln

- Die Gestaltung des Partners wird nie verändert. Ausnahmen gibt es nur auf ausdrückliche Anweisung der Geschäftsführung.
- Dateien des Partners (Schriften, Bilder, Logos, Sprachdaten, Texte) veröffentlichen wir nicht ohne seine Zustimmung. Sein Zweig wird nicht ohne Freigabe auf GitHub gestellt.
- Inhalte werden nicht zwischen pdfmy.de und Partnerseite kopiert. Die Nutzung ist getrennt (GF 14.12.2026): pdfmy.de leitet nie zu einer Partnerfassung weiter.
- Lizenz und Bedingungen der Partnerschaft stehen in `LIZENZEN.md`, ohne Preise.
- Endet eine Partnerschaft, werden Lizenzeintrag, Freigaben (Meldeweg, pdfmy Scan), Hinweise und gelieferte Daten entfernt; Löschwünsche werden schriftlich bestätigt.

## 7. Prüfung gegen die Leitplanken (KONZEPT.md Abschnitt 4)

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Es ändert sich nichts an der Verarbeitung auf dem Gerät. Der Partner liefert statische Dateien, Meldungen gehen nur auf ausdrücklichen Klick. |
| 4 Einfach | passt: Für Nutzer ändert sich nichts. Für den Partner ist es ein festes Paket mit Prüfbericht. |
| 5 Prüfbar | Partner-Testlauf, Gestaltungswächter, Freigabeprotokoll, ISO/IEC 25010 als Raster |
| 6 | nicht betroffen |
| 7 Besser | Verbesserungen der Partner fließen geprüft in PDFMy zurück. |
