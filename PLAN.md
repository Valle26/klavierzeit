# Arbeitsplan (nur auf dem Arbeitszweig, vor main entfernen)
Quelle der Punkte: zehn Agent-Berichte. [ ] offen, [x] erledigt und geprüft.

## A. Spielmodus (Wunsch des Nutzers: Lernen ODER Spielen wählbar, Spielmechanik soll das Lernen leichter machen)
- [ ] js/spiel.js: Kette (vorspielen, nachspielen, wächst), nie blockierend, 1–3 Sterne, Prüftests
- [ ] Band: 6 berechnete Instrumente in sound.js, steigen mit geschafften Etappen ein, Finale mit ganzer Band
- [ ] Liedseite: Umschalter Lernen | Spielen, Etappen mit Sternen, Band-Reihe
- [ ] Übungsansicht: Perlenreihe, "Hör zu" / "Du bist dran" / "Ohne Licht", Mikrofon mitgedacht
- [ ] Spielerfolg zählt auch im Lernweg

## B. Fehler (mehrfach gefunden zuerst)
- [ ] Ein Mikrofonfehler/Danebentippen schaltet das Zuhören dauerhaft ab (practice.js); Hilfetext ohne Adresszeile in der App
- [ ] Mikrofonspur stumm (Siri/Anruf), Punkt bleibt grün (listen.js)
- [ ] "Nochmal" passt Tempo/Hilfe nicht an
- [ ] stage.js ellipse mit negativem Radius
- [ ] Zu viel Lob; nichts gespielt = trotzdem Lob und gespeichert
- [ ] Suche verzeiht keine Tippfehler (Prototyp runde2/spielerin/fuzzy.mjs); Suche "leicht"
- [ ] Startseite: nur ein Vorschlag, falsches "Weiter geht's", Weihnachtslieder im Sommer, Datum über Nacht
- [ ] Auffrischen zählt zu leicht; angenommene Töne halbieren Stolpergewicht
- [ ] Handy: "Weiter" ohne Beschriftung; "Hörst du mich?" bleibt nicht stehen
- [ ] iPhone quer: Kamera-Insel verdeckt Bassschlüssel; Drehhinweis auch auf dem iPad
- [ ] Zwei Fenster überschreiben Fortschritt; leere Startseite bei #lied-100% und own=null
- [ ] Import: accept auf iOS; erste Sitzung danach offline: Index neu laden
- [ ] Nach Einstellungen im Takt: kein Einzählen

## C. Ideen (Auswahl)
- [ ] Takt nennen, in dem es hakte, und Stolperstelle heilen
- [ ] "Nur die Melodie" als schneller Erfolg; Schluss mit Ausblick
- [ ] Hörprobe beim ersten Mal ("Spiel ein C")
- [ ] Der Gruß (Prototyp runde2/alltag/app)
- [ ] Sichern/Übertragen als Datei
- [ ] Berichte noch offen: pruefer, gehoer, design, labor

## D. Lieder (Bericht noten, Skripte runde2/noten/{vote,mel,check}.mjs)
- [ ] Entfernen (Rechte): The Holly and the Ivy, The Butterfly
- [ ] Falsche Töne: Menuett G T.15 S.3 links D3; Schwanensee T.5/9/22/26 S.4 G4 (links anpassen); Für Elise Original T.32 letztes Sechzehntelpaar D5; Ungarischer Tanz 5 T.15 links Cis
- [ ] Gymnopédie 1-3: Akkorde auf Schlag 2 in die linke Hand
- [ ] Herbei, o ihr Gläubigen: Einzähltakt streichen; Brindisi Takt 1 Triole
- [ ] Fingersätze im Akkord doppelt/verkehrt (import.js it.f || it.out)
- [ ] Handy quer: hohe Notensysteme abgeschnitten (stage.js Mindestgröße 9 -> 7)
- [ ] Komm lieber Mai neu setzen; Suchwort regentropfen; Jesus bleibet BWV 360 richtig benennen; Stufen Für Elise leicht, Swallowtail
- [ ] Neue eigene leichte Sätze (Muss i denn, Im schönsten Wiesengrunde, Es ist ein Ros, Tochter Zion, Geh aus mein Herz ...)
