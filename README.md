# Klavierzeit

Eine Klavier-Lernapp für iPad und Handy. Lieder suchen und Schritt für Schritt am eigenen Klavier lernen: Die App zeigt fallende Noten oder ein Notenheft, hört über das Mikrofon zu und wartet auf jeden Ton.

- Rundgang beim ersten Start zum Mitmachen, danach Sprechblasen an den Knöpfen
- Drei Wege: **Lernen** (Schritt für Schritt), **Spielen** (vorspielen, nachspielen, Sterne, eine Band wächst mit) oder **Notenblatt** (nur Noten und Fingersatz; die App liest mit und blättert um)
- **Anspielen**: einfach losspielen, die App erkennt das Lied und spielt mit
- Ein Lied als **Gruß** verschicken; das Klavierheft als Datei sichern
- 935 Lieder und Stücke zum Sofortspielen: Volkslieder, Weihnachten, Klassik von leicht bis sehr schwer, Ragtime, Welthits, eigene und freigegebene Popstücke
- Über 500 geschützte Songs aus Pop und Film sind auffindbar; ihre Noten bringt man als gekaufte MIDI-Datei mit, die App macht daraus einen einfachen Klaviersatz
- Eigene Noten als MusicXML oder MIDI (auch gezippt) importierbar
- Läuft im Browser, lässt sich auf den Startbildschirm legen und funktioniert dann auch ohne Internet
- Fortschritt und Einstellungen bleiben auf dem Gerät, das Mikrofon wird nur auf dem Gerät ausgewertet

## Aufbau

- `js/`, `css/`, `songs/`, `samples/`, `fonts/`: Quellen, ohne Framework
- `docs/`: fertige App (nicht von Hand ändern). GitHub Pages darf `docs/` oder den Hauptordner ausliefern, beides läuft offline: `sw.js` im Hauptordner holt den Vorrat aus `docs/`, die Vorlage dazu ist `tools/sw.js`.

```bash
npm test
```

```bash
npm run build
```

`npm run build` erzeugt `docs/` neu. Installierte Apps übernehmen die neue Fassung beim übernächsten Öffnen von selbst.

## Quellen und Lizenzen

- Lieder: gemeinfreie Werke und eigene Stücke (Reiter „Pop“). Herkunft und Lizenz jeder Ausgabe stehen in `songs/LIBRARY-CREDITS.md`, einige Ausgaben stehen unter CC BY oder CC BY-SA.
- Klavierklänge: Salamander Grand Piano, CC BY 3.0, siehe `samples/CREDITS.txt`.
- Schriften: Figtree und Bravura, SIL Open Font License, siehe `fonts/`.
