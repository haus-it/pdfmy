# Betrachter-Modus (Protokoll „pdfmy-ansicht“ Version 1, ab app-v385)

Ein Portal zeigt damit Dokumente an, ohne dass sie heruntergeladen oder im Browser abgelegt werden. Typischer Fall: Prüfung von
Gewerbenachweisen und Ausweiskopien (erster Einsatz: caller-id.app der Mentor GmbH). Umsetzung: `js/ansicht.js`, Schalter
`VIEW_ONLY` in `js/app.js`, Tests in `tests/ansicht.test.js`.

## Einbindung

- PDFMy liegt auf **demselben Server und unter derselben Herkunft** wie das Portal, z. B. `https://portal.example/pdfmy/`
  (Selbstbetriebspaket, siehe `docs/Update-Strategie.md`). Das Paket enthält `einbetten.html` und eine `.htaccess` mit
  `X-Frame-Options: SAMEORIGIN`.
- Das Portal bettet `…/pdfmy/einbetten.html?ansicht=1` per iframe ein. pdfmy.de selbst lässt sich nicht von fremden Seiten einbetten
  (frame-ancestors), und das ist Absicht: Die Datei soll die Herkunft des Portals nicht verlassen.
- Das Portal holt die Datei angemeldet von seinem eigenen Server (am besten mit `Cache-Control: no-store`) und reicht sie per
  `postMessage` hinein. Die Bytes werden dabei als Transfer übergeben, sodass keine Kopie in der Portalseite bleibt.

## Nachrichten

Alle Nachrichten laufen nur zwischen dem Elternfenster und dem iframe derselben Herkunft (`targetOrigin = location.origin`).
Nachrichten anderer Fenster oder Herkünfte ignoriert PDFMy.

| Richtung | Nachricht | Bedeutung |
|---|---|---|
| PDFMy → Portal | `{ type: 'pdfmy:bereit', version: 1 }` | beim Start und als Antwort auf `{ type: 'pdfmy:ping' }` |
| Portal → PDFMy | `{ type: 'pdfmy:open-file', name, bytes: ArrayBuffer }` | Dokument anzeigen; ein weiteres ersetzt das vorige |
| PDFMy → Portal | `{ type: 'pdfmy:geoeffnet', version: 1, name, seiten }` | die erste Seite ist zu sehen |
| PDFMy → Portal | `{ type: 'pdfmy:gesehen', version: 1, name, seiten }` | jede Seite war mindestens zur Hälfte im Bild |
| PDFMy → Portal | `{ type: 'pdfmy:fehler', version: 1, grund }` | `leer`, `format`, `beschaeftigt` oder `unlesbar: …` |
| Portal → PDFMy | `{ type: 'pdfmy:close' }` | Dokument schließen und aus dem Speicher nehmen (ab app-v388) |
| PDFMy → Portal | `{ type: 'pdfmy:geschlossen', version: 1 }` | Antwort darauf; der Betrachter wartet wieder auf ein Dokument |

Zusätzlich antwortet die allgemeine Gastgeber-Schnittstelle auf `pdfmy:ping` mit `{ type: 'pdfmy:ready' }`.

Bedienung: Blättern, Zoom (auch Tasten + und −), „Ganze Seite“ (Knopf ⤢ oder Taste 0, ab app-v388) und Drehen der Anzeige.

Die Art der Datei erkennt PDFMy am Inhalt, nicht am Namen. Angenommen werden PDF sowie die Bildformate JPEG, PNG, GIF, WebP, BMP,
HEIC und TIFF. Archive, Webseiten und Office-Dateien weist der Betrachter mit `format` ab. Bilder werden genau so angezeigt, wie sie
eingereicht wurden, also ohne Zuschneiden, Geraderichten oder Aufbereiten.

## Was der Modus abschaltet

- **Ablage im Browser:** IndexedDB (Absturzschutz, Zuletzt geöffnet, Volltext), localStorage (Einstellungen, Leseposition) und
  sessionStorage (Protokoll, Dateinamen) werden nicht beschrieben. Im Browser-Test war danach keine Datenbank und kein Eintrag
  vorhanden. Der Offline-Speicher des Service Workers enthält nur die Programmdateien.
- **Bedienung:** Speichern, Drucken (auch Strg+P und das Druckmenü, die Seite druckt leer), Teilen, Menüs, Werkzeuge, Dialoge,
  Rückfragen, Kontextmenü, Ziehen, Kopieren und alle Tastenkürzel außer Blättern (Bild auf/ab, Pos1, Ende), Scrollen und Zoom.
- **Hintergrundarbeit:** Texterkennung, Abfragen an den lokalen Scanner-Dienst und das Update-Neuladen bei offenem Dokument.

Erlaubt bleiben Blättern, Zoom und Drehen. Gedreht wird nur die Anzeige.

## Grenzen

- Bildschirmfotos und das Abfotografieren des Bildschirms lassen sich in keinem Browser verhindern.
- Wer die Entwicklerwerkzeuge des Browsers öffnet, kommt an die Daten im Arbeitsspeicher. Der Modus verhindert die Ablage, nicht
  den Zugriff einer Person, die das Dokument ohnehin sehen darf.
