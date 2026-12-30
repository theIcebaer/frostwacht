# Frostwacht

**[Frostwacht spielen](https://theicebaer.github.io/frostwacht/)**

Baue Türme direkt auf dem Weg, leite Gegner über vier Fahnen und verteidige die Burg in 15 Wellen. Im Endlosmodus geht es danach weiter. Über einen Seed kannst du dieselbe Karte erneut spielen. Spielstände bleiben in deinem Browser.

## Wellen und Turmwahl

Die Vorschau nennt Formation, Anzahl und Gegnertyp. Der Eisriese wird in Bosswellen separat angekündigt. Schwärme rücken dicht vor, Paare und Vierertrupps lassen zwischen den Gruppen Lücken. Elitegegner haben mehr Leben und erscheinen einzeln. Windläufer wechseln zwischen Sprint und Gleitflug. Panzerorks beschleunigen unter 35 % Leben.

| Turm | Trefferwirkung |
| --- | --- |
| Bogen | Durchschlägt das erste Ziel und trifft einen weiteren Gegner dahinter für 65 % Schaden. |
| Eis | Bremst das Hauptziel für 1,65 Sekunden. Im Umkreis von 1,2 Feldern erleiden weitere Gegner 30 % Schaden und werden 0,85 Sekunden gebremst. |
| Feuer | Verursacht bis 0,8 Felder vollen Schaden, bis 1,85 Felder halben Schaden. |
| Blitz | Springt bis zu dreimal auf den jeweils nächsten ungetroffenen Gegner in 2,15 Feldern Entfernung. Die Treffer verursachen 100 %, 85 %, 65 % und 45 % Schaden. |

## Ausbaupfade

Klicke zwischen zwei Wellen auf einen Turm und dann auf **Pfad wählen**. Beide Richtungen kosten gleich viel. Die Wahl gilt für diesen Turm bis zum Verkauf. Stufe 3 verstärkt den gewählten Pfad. Türme auf Stufe 2 oder 3 aus älteren Spielständen dürfen einmal kostenlos eine Richtung wählen.

| Turm | Schwerpunkt Einzelziele | Schwerpunkt Gruppen |
| --- | --- | --- |
| Bogen | Scharfschütze bevorzugt Gegner mit vielen Lebenspunkten und erhält Bonusschaden gegen Bosse. | Pfeilhagel trifft drei bis vier unabhängige Ziele. |
| Eis | Tiefkälte bremst ein Ziel besonders stark und bevorzugt sprintende Gegner. | Schneesturm bremst größere Gruppen. |
| Feuer | Magmakern verursacht doppelten Schaden gegen verwundete Gegner. | Feuersturm vergrößert den Radius und erhöht den Schadensanteil am Rand. |
| Blitz | Schildbrecher ignoriert Schilde und Blitzresistenz und trifft bis zu zwei Ziele. | Gewitter springt bis zu drei Felder weit und trifft bis zu sieben Gegner. |

## Entwicklung

Nach dem Build öffnest du `Frostwacht.html` für die Einzeldatei ohne Server. Zum Entwickeln dient `index.html`. Mit `node bundle.mjs` entstehen die Einzeldatei und die installierbare Webversion in `dist/`. Es werden keine npm-Pakete benötigt.

## Webversion

GitHub Actions baut bei jedem Push auf `main` die Webversion und veröffentlicht ausschließlich `dist/` auf GitHub Pages.

Zum lokalen Testen im Projektordner `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` ausführen und [Frostwacht](http://127.0.0.1:8080/) öffnen. Für statisches Hosting den Inhalt von `dist/` unter einer festen HTTPS-Adresse veröffentlichen. Die Webversion funktioniert auch unter einem Unterpfad. Nach dem ersten vollständigen Laden legt der Service Worker die Dateien offline ab. Über das Browsermenü lässt sich das Spiel auf unterstützten Geräten installieren. Die Einzeldatei benötigt keinen Service Worker.

## Profile und Sicherungen

Spielstände, Rekord und Profile liegen in IndexedDB. Browser und Website-Adresse bestimmen den Speicherort. Alle Personen mit Zugriff auf dasselbe Browserprofil können alle Spielprofile öffnen. Es gibt keine Anmeldung oder Synchronisierung. Statistiken werden aus den Partien berechnet. Die Spielstände werden bei Aktionen und während einer Welle etwa jede Sekunde gespeichert.

Beim ersten Öffnen übernimmt die neue Version alte lokale Spielstände und den Rekord in „Spieler 1“, sofern der Browser sie am gleichen Speicherort bereitstellt. Die alten Einträge bleiben als Sicherung erhalten.

Für den Wechsel von der alten Datei zur gehosteten Version zuerst die aktualisierte Datei am bisherigen Ort mit dem bisherigen Browser öffnen. Unter „Profile & Backups“ das gewünschte Profil auswählen, erneut „Profile & Backups“ öffnen und „Profil exportieren“ wählen. Die JSON-Datei in der Webversion unter „Profile & Backups“ importieren. Ein Import legt eine neue Kopie an. Bei mehreren Profilen den Vorgang für jedes Profil wiederholen.

Browserdaten können gelöscht werden oder in privaten Sitzungen nach dem Schließen verloren gehen. Backups außerhalb des Browsers aufbewahren. Die Dateien enthalten den Profilnamen, Einstellungen, Rekord und alle Spielstände des ausgewählten Profils.
