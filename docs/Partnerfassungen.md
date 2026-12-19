# Partnerfassungen: Updates übergeben, ohne die Gestaltung zu beschädigen

Stand 14.12.2026 · Pilot: pdfmy.ge · Entscheidung GF 14.12.2026

> **Beendet 19.12.2026 (GF):** Die Zusammenarbeit mit pdfmy.ge ist komplett beendet. Lizenzeintrag, Hinweis im README, Meldeweg (melden.php) und die Freigabe in pdfmy Scan (ab Windows 1.26.0, Mac/Linux 1.16.0) sind entfernt; es werden keine Updates oder Pakete mehr geliefert. Das Modell unten bleibt als Vorlage für künftige Partner.

## 1. Ziel

PDFMy wird auch von Partnern mit eigener Gestaltung und eigenen Inhalten betrieben, zum Beispiel pdfmy.ge für Georgien. Für alle Partner gilt:

- **Funktion fließt weiter.** Fehlerkorrekturen und neue Funktionen von PDFMy erreichen die Partnerfassung mit jedem Update.
- **Gestaltung bleibt unangetastet.** Gestaltung und Inhalte macht das Team des Partners. Ein Update von uns darf sie nie verändern.
- **Getrennte Inhalte.** pdfmy.de und die Partnerseite laufen getrennt, jede mit eigenen Texten, eigener Hilfe, eigenen Rechtstexten und eigener Sprache.
- **Ein Meldeweg.** Fehlermeldungen gehen direkt in unseren Meldeordner. Die Herkunft wird mitgeschickt.
- **Der Rückweg zählt.** Verbesserungen des Partners prüfen wir nach ISO/IEC 25010 (`docs/ISO-Konformitaet.md`, Abschnitt 3a). Was allen hilft, geht in PDFMy.

## 2. Zwei Schichten

| Schicht | Gehört | Inhalt (Beispiel pdfmy.ge) | Wer ändert? |
|---|---|---|---|
| **Kern** | Mentor GmbH | `js/` (außer `config.js`), `i18n/*.json`, `vendor/`, `tests/`, Werkzeuge | nur wir; der Partner schlägt Änderungen vor |
| **Partnerschicht** | Partner | `local/` (CSS, Schriften, Bilder, eigene Skripte, Seiten), `js/config.js`, Offline-Liste `sw.js`, Startseite und eigene Unterseiten | nur der Partner; wir nur auf ausdrückliche Anweisung der Geschäftsführung |

Wir können die Gestaltung des Partners nicht selbst „besitzen“. Sie entwickelt sich laufend weiter: Am 14.12.2026 waren live auf pdfmy.ge schon neue Dateien (`local/nav.js`, `local/nav.css`) und 9 geänderte Dateien gegenüber der gelieferten Fassung. Deshalb liefern wir nur den Kern.

## 3. Ablauf eines Updates

1. **pdfmy.de veröffentlichen.** Der Deploy läuft wie immer über `tools/deploy.ps1`: Test-Gate, Probelauf, Freigabeprotokoll.
2. **In den Partnerzweig zusammenführen** (`pdfmy-ge`). Bei Konflikten gilt:
   - In der Partnerschicht gewinnt immer der Partner.
   - Im Kern übernehmen wir unsere Korrektur, wenn sie allgemein ist.
   - Hat der Partner etwas gleichwertig gelöst, bleibt seine Lösung. Es wird nichts doppelt eingebaut.
3. **Partner-Testlauf** (`npm test` im Zweig, `tools/test-ge.js`). Er besteht aus drei Teilen:
   - Alle PDFMy-Tests laufen mit. Ausgenommen sind nur die Tests in `tests/ge-ausnahmen.json`, jeder mit Begründung, und die Liste darf nicht still wachsen.
   - `tests/ge-grundlage.test.js` prüft die gleichwertigen Lösungen des Partners. Es prüft auch, dass jede Programmdatei in seiner Offline-Liste steht, damit keine neue Datei offline fehlt.
   - `tests/ge-gestaltung.test.js` ist der **Wächter**: Prüfsummen aller Dateien der Partnerschicht. Hat ein Update dort etwas verändert, schlägt er fehl, und es wird nicht übergeben.
4. **Berührungsbericht.** Wir listen die Kernänderungen auf, die die Partnerschicht spüren könnte: geänderte IDs, Klassen, Fenster und Texte, an die sich das CSS oder die Skripte des Partners hängen. Den Bericht bekommt der Partner **vor** der Übergabe. Bei einem Konflikt stimmen wir uns vorher ab.
5. **Übergabe.** Der Partner bekommt:
   - das Kern-Update (nur Kerndateien, nie Dateien der Partnerschicht),
   - das Änderungsprotokoll,
   - den Prüfbericht,
   - die Liste neuer Programmdateien für seine Offline-Liste.
6. **Der Partner prüft und veröffentlicht.** Er spielt das Update in seiner Testumgebung ein, prüft die Gestaltung am PC und am Handy, veröffentlicht und meldet kurz zurück.
7. **Meldungen danach** kommen über den Meldeweg in unseren Ordner. Wir beheben eindeutige Fehler im Kern und liefern sie mit dem nächsten Update.

## 4. Rückweg: Verbesserungen des Partners

Der Partner schickt Änderungen als Textvergleich mit Beschreibung, so wie pdfmy.ge am 14.12.2026.

**Meldeweg seit app-v398 (GF 16.12.2026):** `https://pdfmy.de/korrektur-entwicklung.html` (ab app-v399; vorher `korrektur.html`) – Fehler, Verbesserungen, Textkorrekturen und Code-Beiträge mit genauen Angaben (Schritte, Ist/Soll, Gerät, Version, Git-Basis, Dateien und Zeilen, Konsole, Patch, Testfall, Auswirkungen). **Rein textbasiert, kein Upload** – jeder Datei-Upload gilt als Sicherheitsrisiko; Patches werden als Text eingefügt (bis 60 000 Zeichen je Meldung). Für KI-Assistenten gibt es eine Vorlage zum Ausfüllen und Einfügen sowie die Schnittstelle `POST /melden.php` mit JSON-Beispiel auf der Seite. Die Seite ist **nicht verlinkt** und für Suchmaschinen gesperrt (noindex, X-Robots-Tag, robots.txt, nicht in der Sitemap); den Link gibt nur die Geschäftsführung an Partner und Entwickler weiter. Abholen mit `node tools/meldungen.js liste`; eingereichte Patches wie jeden fremden Beitrag prüfen, nie ungeprüft anwenden.

1. Wir prüfen jeden Punkt nach ISO/IEC 25010: Ist es auch bei uns ein Fehler oder eine Lücke?
2. Allgemeines übernehmen wir in den Kern, mit Test und mit einem Hinweis auf den Partner. Beispiele aus app-v391 bis app-v395:
   - die Funktionssuche mit ✕,
   - ✕ und Tipp daneben in allen Fenstern,
   - „Menü ☰“ im Fußbereich am Handy,
   - Scan-Ordner trennen,
   - Kamera-Absicherungen.
3. Partnerspezifisches bleibt in seiner Schicht.
4. Fehler, die wir in der Partnerfassung finden, melden wir dem Partner mit einem Korrekturvorschlag. Beispiel vom 14.12.2026: Die georgische Briefanalyse nutzte Lookbehind-Ausdrücke, die auf iPhones vor iOS 16.4 nicht laufen. Wir haben gleichwertige Ausdrücke ohne Lookbehind gebaut und alt gegen neu an Beispielen verglichen.

## 5. Ziel auf Dauer: gleicher Kern für alle

Heute hat pdfmy.ge Änderungen **im** Kern, nicht nur in seiner Schicht. Betroffen sind:

- die Startseite in `index.html`,
- georgische Texte in `js/app.js`,
- die eigene Kamera in `js/camera.js`,
- die georgische Briefanalyse in `js/letter.js`,
- die Volltextsuche mit georgischer Texterkennung in `js/pro.js`,
- die fest eingestellte Sprache in `js/i18n.js`.

Dadurch braucht jedes Update eine Zusammenführung von Hand. Schritt für Schritt holen wir solche Abweichungen in den Kern zurück, als **Einstellungen der Partnerfassung** in `config.js`. Beispiele:

- `land: 'GE'`
- `spracheFest: 'ka'`
- `fristen: 'kalendarisch'`
- Texterkennung für Bild-PDFs in der Volltextsuche

Sobald der Kern bei allen Partnern gleich ist, wird ein Update einfach: **Kernordner austauschen, Partnerschicht bleibt.** Für eigene Server gibt es das schon (`tools/selfhost.js`: signierte Kanäle, `eigene-links.json` bleibt erhalten).

## 6. Regeln

- Die Gestaltung des Partners wird nie verändert. Ausnahmen gibt es nur auf ausdrückliche Anweisung der Geschäftsführung, zum Beispiel beim Meldefenster: nur direkt senden, keine Mailadresse.
- Dateien des Partners (Schriften, Bilder, Logos, Sprachdaten, Texte) veröffentlichen wir nicht ohne seine Zustimmung. Sein Zweig wird nicht ohne Freigabe auf GitHub gestellt.
- Inhalte werden nicht zwischen pdfmy.de und Partnerseite kopiert. Die Nutzung ist getrennt (GF 14.12.2026): pdfmy.de leitet nie zu einer Partnerfassung weiter. Wer auf pdfmy.de Georgisch wählt, bleibt auf pdfmy.de.
- Lizenz und Bedingungen der Partnerschaft stehen in `LIZENZEN.md`, ohne Preise.

## 7. Prüfung gegen die Leitplanken (KONZEPT.md Abschnitt 4)

| Leitplanke | Prüfung |
|---|---|
| 1–3 | gewahrt: Es ändert sich nichts an der Verarbeitung auf dem Gerät. Der Partner liefert statische Dateien, Meldungen gehen nur auf ausdrücklichen Klick. |
| 4 Einfach | passt: Für Nutzer ändert sich nichts. Für den Partner ist es ein festes Paket mit Prüfbericht. |
| 5 Prüfbar | Partner-Testlauf, Gestaltungswächter, Freigabeprotokoll, ISO/IEC 25010 als Raster |
| 6 | nicht betroffen |
| 7 Besser | Verbesserungen der Partner fließen geprüft in PDFMy zurück. |

## 8. Absprachen mit pdfmy.ge (Stand 14.12.2026)

1. **Lieferweg:** GF-Entscheidung 14.12.2026 für ein privates GitHub-Repository je Partner (Repository `pdfmy-ge` unter `haus-it` noch anzulegen). Bis dahin – und auf Wunsch von Davit Kidzinidze – kommt das Paket über den Webex-Chat mit Davit.
2. **Takt:** am Tag des jeweiligen pdfmy.de-Updates (bestätigt von Davit).
3. **Ansprechpartner:** Davit Kidzinidze; technischer Empfänger für Paket und Prüfbericht ist sein KI-Assistent „Job Assistant“ im Webex-Chat.
4. **Freigabe beim Partner:** pdfmy.ge prüft jedes Paket zuerst lokal auf der georgischen Fassung; bei Abweichungen wird vor der Veröffentlichung abgestimmt.
5. **Paketinhalt:** nur Kern-Dateien, Änderungsprotokoll, Prüfbericht (Testlauf der Partnerfassung) und Berührungsbericht. Hinweise für Dateien der Partnerschicht (z. B. die Offline-Liste in `sw.js`) stehen im Berührungsbericht und werden vom Partner selbst eingetragen.
6. **Vertrag zwischen Kern und Partner-Startseite:** Jedes Element, das der Kern ohne Prüfung anspricht, muss in der Startseite des Partners vorhanden sein; der Partner-Testlauf prüft das (`tests/ge-vertrag.test.js`). Neue Elemente spricht der Kern so an, dass ein Fehlen den Start nicht abbricht (Anlass: `#scanInboxOff`, 14.12.2026).
7. **Vom Partner gelieferte Dateien** (Schriften, Bilder, `kat.traineddata.gz`, Startseite) dienen nur internen Tests und werden nicht veröffentlicht.
