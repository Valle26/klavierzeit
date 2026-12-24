# Quellen der Notenbibliothek

Alle Stücke in `songs/lib-*.json` stammen aus der Sammlung [partituras-livres](https://github.com/mkanada/partituras-livres) (Release `dados-v4`). Darin enthalten:

- **PDMX v9**: Long et al., „PDMX: A Large-Scale Public Domain MusicXML Dataset“, arXiv:2409.10831, Zenodo, DOI 10.5281/zenodo.15571083, CC BY 4.0. Die einzelnen Notensätze sind von den Hochladenden als CC0 oder gemeinfrei gekennzeichnet.
- **Mutopia Project**: https://www.mutopiaproject.org, Notensetzer und Lizenz je Stück unten. Einige Stücke stammen direkt aus dem dortigen Bestand und wurden mit LilyPond in MIDI umgewandelt.
- **piano-midi.de**: Bernd Krueger, http://www.piano-midi.de, CC BY-SA 3.0 DE.

## Was geändert wurde

Die Vorlagen wurden mit `tools/library.mjs` umgewandelt: Titel und Tempo neu gesetzt, Fingersätze ergänzt, Notenwerte geglättet, Lernabschnitte eingeteilt, Vorschlagsnoten und Liedtexte weggelassen. Wiederholungen stehen nur einmal in den Noten; ein „D.C. al Fine“ ist ausgeschrieben. „Nr.“ in der letzten Spalte ist die Nummer in `index.sqlite` der Sammlung.

Stücke unter CC BY und CC BY-SA sind also Bearbeitungen. Die umgewandelten Dateien der CC-BY-SA-Stücke stehen unter derselben Lizenz wie ihre Vorlage.

## Stücke

| Titel | Komponist | Notensatz | Lizenz | Quelle |
| --- | --- | --- | --- | --- |
| Menuett in G-Dur | Christian Petzold | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2374 |
| Menuett in g-Moll | Christian Petzold | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=76) |
| Menuett in G-Dur (BWV Anh. 116) | Notenbüchlein für Anna Magdalena Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1597 |
| Menuett in F-Dur (BWV Anh. 113) | Notenbüchlein für Anna Magdalena Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4207 |
| Menuett in c-Moll (BWV Anh. 121) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1613) |
| Menuett in d-Moll (BWV Anh. 132) | Notenbüchlein für Anna Magdalena Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 871 |
| Menuett in B-Dur (BWV Anh. 118) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1014) |
| Marsch in D-Dur | Carl Philipp Emanuel Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1254 |
| Marsch in G-Dur | Carl Philipp Emanuel Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4559 |
| Polonaise in g-Moll (BWV Anh. 119) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1016) |
| Polonaise in g-Moll | Carl Philipp Emanuel Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3039 |
| Musette in D-Dur (BWV Anh. 126) | Notenbüchlein für Anna Magdalena Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3990 |
| Aria in d-Moll (BWV 515) | Notenbüchlein für Anna Magdalena Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=78) |
| Aria in F-Dur (BWV Anh. 131) | Notenbüchlein für Anna Magdalena Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2760 |
| Warum betrübst du dich (BWV 516) | Johann Sebastian Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1622) |
| Präludium in C-Dur (BWV 846) | Johann Sebastian Bach | Tobias Erbsland | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5) |
| Präludium in c-Moll (BWV 999) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3188 |
| Präludium in C-Dur (BWV 939) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4175 |
| Präludium in d-Moll (BWV 926) | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=69) |
| Präludium in c-Moll (BWV 934) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5586 |
| Invention Nr. 1 in C-Dur | Johann Sebastian Bach | jeff covey | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=40) |
| Invention Nr. 4 in d-Moll | Johann Sebastian Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1511 |
| Invention Nr. 8 in F-Dur | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4086 |
| Invention Nr. 13 in a-Moll | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=59) |
| Air | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1304 |
| Jesus bleibet meine Freude (Choral) | Johann Sebastian Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4909 |
| Wachet auf, ruft uns die Stimme | Johann Sebastian Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2958 |
| Menuett in g-Moll (BWV 842) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2210 |
| Menuett aus der Französischen Suite Nr. 1 | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1967 |
| Menuett in a-Moll | Johann Krieger | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 3980 |
| Der Frühling (Thema, leicht) | Antonio Vivaldi | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2767 |
| Sarabande in d-Moll | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1657 |
| Menuett in g-Moll | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2215 |
| Menuett in a-Moll | Georg Friedrich Händel | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=168) |
| Impertinence | Georg Friedrich Händel | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=154) |
| Gavotte in G-Dur | Georg Friedrich Händel | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=151) |
| Menuett | Jean-Philippe Rameau | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1694 |
| Tambourin | Jean-Philippe Rameau | Ludovic Sardain | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=487) |
| Les Sauvages | Jean-Philippe Rameau | Ludovic Sardain | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=407) |
| Aria in d-Moll (K. 32) | Domenico Scarlatti | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1594 |
| Gavotte in g-Moll | Jean-Baptiste Lully | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3582 |
| Burleske in G-Dur | Leopold Mozart | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2035 |
| Menuett in F-Dur | Leopold Mozart | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1954 |
| Menuett in C-Dur | Notenbuch für Wolfgang | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 670 |
| Menuett in G-Dur (KV 1) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5030 |
| Menuett in F-Dur (KV 2) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 301 |
| Allegro in B-Dur (KV 3) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1085 |
| Menuett in F-Dur (KV 4) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 898 |
| Andante in C-Dur (KV 1a) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1055 |
| Menuett in G-Dur (KV 15c) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 103 |
| Der Vogelfänger bin ich ja | Wolfgang Amadeus Mozart | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1273 |
| Schlafe, mein Prinzchen, schlaf ein | Bernhard Flies | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 594 |
| Thema aus der Sonate in A-Dur | Wolfgang Amadeus Mozart | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=614) |
| Rondo alla turca | Wolfgang Amadeus Mozart | Rune Zedeler and Chris Sawer | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108) |
| Sonata facile, 1. Satz | Wolfgang Amadeus Mozart | Alejandro Sierra | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=998) |
| Sonata facile, 3. Satz | Wolfgang Amadeus Mozart | Alejandro Sierra | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1027) |
| Menuett aus der Militärsinfonie | Joseph Haydn | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2275 |
| Sonatine in G-Dur, 1. Satz | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2959 |
| Sonatine in F-Dur, 1. Satz | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4337 |
| Russisches Volkslied (op. 107) | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3388 |
| Hirtengesang aus der „Pastorale“ | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5506 |
| Allegretto aus der 7. Sinfonie | Ludwig van Beethoven | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2000 |
| Menuett aus der Sonate op. 49 Nr. 2 | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=777) |
| Für Elise (Original) | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1609 |
| Mondscheinsonate, 1. Satz | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2967 |
| Deutscher Tanz in F-Dur (D 841) | Franz Schubert | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 255 |
| Walzer in As-Dur (op. 9 Nr. 1) | Franz Schubert | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 333 |
| Der Tod und das Mädchen | Franz Schubert | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3187 |
| Moment musical Nr. 3 in f-Moll | Franz Schubert | Claude Chaudron | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1023) |
| Melodie | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3730 |
| Soldatenmarsch | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2092 |
| Trällerliedchen | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 656 |
| Ein Choral | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4180 |
| Stückchen | Robert Schumann | Philippe Hézaine | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=653) |
| Armes Waisenkind | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3919 |
| Jägerliedchen | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4237 |
| Wilder Reiter | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3258 |
| Volksliedchen | Robert Schumann | Philippe Hézaine | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=675) |
| Fröhlicher Landmann | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5432 |
| Sizilianisch | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3106 |
| Kleine Studie | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4290 |
| Erster Verlust | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3764 |
| Schnitterliedchen | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2058 |
| Mignon | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2274 |
| Von fremden Ländern und Menschen | Robert Schumann | Ying-Chun Liu | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=354) |
| Träumerei | Robert Schumann | Ying-Chun Liu | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504) |
| Aufrichtigkeit | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=202) |
| Arabeske | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=203) |
| Pastorale | Friedrich Burgmüller | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2912 |
| Kleine Gesellschaft | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=219) |
| Unschuld | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=214) |
| Fortschritt | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=215) |
| Der klare Bach | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=216) |
| Die Anmutige | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=217) |
| Die Jagd | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=220) |
| Zarte Blume | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=221) |
| Die Bachstelze | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=222) |
| Lebewohl | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=223) |
| Trost | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=224) |
| Steirischer Tanz | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=225) |
| Ballade | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=227) |
| Sanfte Klage | Friedrich Burgmüller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=228) |
| Morgengebet | Pjotr Iljitsch Tschaikowsky | Rem Zolotykh | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2032) |
| Marsch der Holzsoldaten | Pjotr Iljitsch Tschaikowsky | Anonymous | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1806) |
| Altfranzösisches Lied | Pjotr Iljitsch Tschaikowsky | David McNamara | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080) |
| Walzer | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1114 |
| Schwanensee (Thema) | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1214 |
| Tanz der Zuckerfee | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4680 |
| Prélude in e-Moll (op. 28 Nr. 4) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4582 |
| Prélude in h-Moll (op. 28 Nr. 6) | Frédéric Chopin | Magnus Lewis-Smith | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=469) |
| Prélude in A-Dur (op. 28 Nr. 7) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2745 |
| Prélude in c-Moll (op. 28 Nr. 20) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 375 |
| Walzer in a-Moll | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3584 |
| Walzer in h-Moll (op. 69 Nr. 2) | Frédéric Chopin | Roland Goretzki | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=511) |
| Nocturne in Es-Dur (leicht) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5293 |
| Gymnopédie Nr. 1 (Original) | Erik Satie | Evin Robertson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37) |
| Gymnopédie Nr. 2 | Erik Satie | Evin Robertson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=38) |
| Gymnopédie Nr. 3 | Erik Satie | Evin Robertson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=39) |
| Kleines Vorspiel zum Tag | Erik Satie | Frédéric Duperray | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2132) |
| Wiegenlied | Erik Satie | Frédéric Duperray | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2132) |
| Arietta | Edvard Grieg | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3467 |
| Albumblatt in e-Moll | Edvard Grieg | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2194) |
| Walzer in As-Dur (op. 39 Nr. 15) | Johannes Brahms | Brian D. Rude | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=794) |
| Ungarischer Tanz Nr. 5 (Thema, leicht) | Johannes Brahms | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1560 |
| Humoreske | Antonín Dvořák | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4292 |
| Sonatine op. 36 Nr. 1, 1. Satz | Muzio Clementi | Brian D. Rude | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=804) |
| Sonatine op. 36 Nr. 1, 2. Satz | Muzio Clementi | Brian D. Rude | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=804) |
| Sonatine op. 36 Nr. 1, 3. Satz | Muzio Clementi | Brian D. Rude | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=804) |
| Sonatine op. 168 Nr. 1, 1. Satz | Anton Diabelli | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3905 |
| Träumerei | Cornelius Gurlitt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3741 |
| Kleine Erholung Nr. 2 | Carl Czerny | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1853 |
| Santa Lucia | Carl Czerny | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 253 |
| Etüde in C-Dur (op. 176 Nr. 1) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1995 |
| Etüde in C-Dur (op. 176 Nr. 2) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3837 |
| Etüde in C-Dur (op. 176 Nr. 3) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4429 |
| Etüde in G-Dur (op. 176 Nr. 5) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 497 |
| Etüde in D-Dur (op. 176 Nr. 9) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2804 |
| Karussell-Walzer | Louis Streabbog | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2214 |
| Goldene Sterne, Walzer | Louis Streabbog | Masamichi Hosoda | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2092) |
| Lied ohne Worte | Fritz Spindler | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2666 |
| Im Mai | Franz Behr | John Mamoun | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2155) |
| Sonatine in C-Dur | Théodore Latour | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3991 |
| Allegro in C-Dur | Alexander Reinagle | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3054 |
| Gavotte | James Hook | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2690 |
| Menuett | James Hook | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5000 |
| Sonatine in G-Dur, 1. Satz | Thomas Attwood | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1174 |
| Sonatine op. 20 Nr. 1, 1. Satz | Friedrich Kuhlau | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=232) |
| Rondo in C-Dur | Ignaz Josef Pleyel | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=191) |
| Siciliano in a-Moll | August Eberhard Müller | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=208) |
| Sonatine in a-Moll | Carl Reinecke | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2225 |
| Sonatine in C-Dur | Charles Henry Wilton | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1674 |
| Menuett in G-Dur | Jan Ladislav Dussek | Kris Van Bruwaene | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1611) |
| An der schönen blauen Donau (Thema) | Johann Strauss (Sohn) | Nikos Kouremenos | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=519) |
| Habanera aus „Carmen“ | Georges Bizet | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4778 |
| Brindisi aus „La Traviata“ | Giuseppe Verdi | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3396 |
| Che farò senza Euridice | Christoph Willibald Gluck | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1145 |
| Can-Can | Jacques Offenbach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 791 |
| Scarborough Fair | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4458 |
| Il court, il court, le furet | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1586 |
| À la claire fontaine | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1196 |
| Turkey in the Straw | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5012 |
| Yankee Doodle | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5350 |
| Oh My Darling, Clementine | Percy Montrose | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2954 |
| Oh! Susanna | Stephen Foster | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 794 |
| Oh, When the Saints Go Marching In | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2887 |
| Row, Row, Row Your Boat | Volksweise | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 765 |
| Old MacDonald Had a Farm | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3063 |
| Daisy Bell | Harry Dacre | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 3615 |
| Melodie Nr. 18 | Turlough O’Carolan | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2578 |
| King of the Fairies | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1355 |
| Swallowtail Jig | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4485 |
| Danny Boy (Londonderry Air) | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5604 |
| Home on the Range | Daniel E. Kelley | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4644 |
| Waltzing Matilda | Christina Macpherson | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 574 |
| Kalinka | Iwan Larionow | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5018 |
| Funiculì, Funiculà | Luigi Denza | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4479 |
| The Yellow Rose of Texas | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 886 |
| Wilhelmus | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2747 |
| The Star-Spangled Banner | John Stafford Smith | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 588 |
| O Canada | Calixa Lavallée | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 175 |
| Hatikva | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1070 |
| Schwedischer Tanz in F-Dur | Volksweise | Erik Sjölund | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=820) |
| Schwedischer Tanz in C-Dur | Volksweise | Erik Sjölund | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=878) |
| Hänsel und Gretel | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4529 |
| Summ, summ, summ | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3890 |
| Heile, heile Segen | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3016 |
| Die Katze auf dem Zaun | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4307 |
| Zie ginds komt de stoomboot | Volksweise | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1059 |
| Morgen kommt der Weihnachtsmann | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2758 |
| Kommet, ihr Hirten | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2961 |
| Schneeflöckchen, Weißröckchen | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 827 |
| Lasst uns froh und munter sein | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4904 |
| Süßer die Glocken nie klingen | Volksweise | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1330 |
| We Wish You a Merry Christmas | Volksweise | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 5486 |
| God Rest Ye Merry, Gentlemen | Volksweise | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4788 |
| Deck the Halls | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 988 |
| O Holy Night | Adolphe Adam | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2617 |
| Coventry Carol | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3721 |
| Carol of the Bells (Schtschedryk) | Mykola Leontowytsch | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3975 |
| Il est né, le divin enfant | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4939 |
| Lulajże, Jezuniu | Volksweise | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2720 |
| Herbei, o ihr Gläubigen | John Francis Wade | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4044 |
| The Entertainer (leicht) | Scott Joplin | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2734 |
| The Entertainer | Scott Joplin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2642 |
| Joy to the World | Lowell Mason | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 654 |
| Go, Tell It on the Mountain | Spiritual | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4809 |
| Jingle Bells (Urfassung von 1857) | James Lord Pierpont | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4146 |
| Up on the Housetop | Benjamin Hanby | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 641 |
| The Stars and Stripes Forever | John Philip Sousa | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=626) |
| Mary Had a Little Lamb | Volksweise aus Amerika | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1320 |
| Bingo | Volksweise aus England | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 973 |
| Ich steh an deiner Krippen hier | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4192 |
| Freu dich, du Himmelskönigin | Konstanzer Gesangbuch (1600) | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1531 |
| Brüder, reicht die Hand zum Bunde | Wolfgang Amadeus Mozart zugeschrieben | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2201 |
| Gendarmen-Galopp | Jacques Offenbach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5361 |
| Rule, Britannia! | Thomas Arne | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 27 |
| Be Thou My Vision | Volksweise aus Irland | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4089 |
| Come, Thou Fount of Every Blessing | Volksweise aus Amerika | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4831 |
| 12th Street Rag | Euday L. Bowman | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4417 |
| Solace (Ausschnitt) | Scott Joplin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4926 |
| (Back Home Again in) Indiana | James F. Hanley | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4519 |
| Jeanie with the Light Brown Hair | Stephen Foster | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5097 |
| Lavender’s Blue | Volksweise aus England | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4814 |
| O dass ich tausend Zungen hätte | Johann Balthasar König | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 3000 |
| The Rakes of Mallow (The Galway Piper) | Volksweise aus Irland | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4632 |
| The Kesh Jig | Volksweise aus Irland | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2991 |
| The Rights of Man | Volksweise aus Irland | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2434 |
| Manchester Hornpipe | Volksweise aus England | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2302 |
| Bonaparte Crossing the Alps | Volksweise aus Irland | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 920 |
| Songbie (Lied zum Abschied) | John Pond Ordway | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1395 |
| Los pollitos dicen | Ismael Parraguez | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5401 |
| O, ce veste minunată | Weihnachtslied aus Rumänien | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1873 |
| Piva piva | Weihnachtslied aus Italien | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 152 |
| Przybieżeli do Betlejem | Weihnachtslied aus Polen | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3554 |
| Pójdźmy wszyscy do stajenki | Weihnachtslied aus Polen | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5212 |
| Mizerna cicha | Jan Karol Gall | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3213 |
| King Cotton | John Philip Sousa | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=634) |
| Hands Across the Sea | John Philip Sousa | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=609) |
| Britta-Polka | Hans Christian Lumbye | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2160 |
| Possum and Taters | Charles Hunter | Maxime Sinclair | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2012) |
| Fado Hilário | Augusto Hilário | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5257 |
| Hosanna, Loud Hosanna | Württembergisches Gesangbuch (1784) | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3427 |
| Jesus Christ Is Risen Today | Lyra Davidica (1708) | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2169 |
| Thema aus der A-Dur-Sonate KV 331 (leicht) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3145 |
| Alter deutscher Tanz | Michael Praetorius | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4012 |
| Gefangenenchor aus „Fidelio“ (leicht) | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4408 |
| Gnossienne Nr. 1 (leicht) | Erik Satie | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1571 |
| Giga | Samuel Arnold | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3739 |
| Karussell | Hermann Berens | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 3548 |
| Gavotte in C-Dur | Georg Philipp Telemann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4883 |
| Schwäbisch | Johann Christoph Friedrich Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2658 |
| Sein Zwicker (Son binocle) | Erik Satie | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 71 |
| Ermuntre dich, mein schwacher Geist | Johann Sebastian Bach | David McNamara | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2106) |
| Gib dich zufrieden und sei stille | Johann Sebastian Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1006) |
| Slawischer Marsch (Thema, leicht) | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1824 |
| Russischer Tanz (Trepak) aus „Der Nussknacker“ (leicht) | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4548 |
| Jupiter-Hymne aus „Die Planeten“ | Gustav Holst | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3878 |
| Schicksalssinfonie: Thema aus der 5. Sinfonie (leicht) | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1026 |
| Liebestraum Nr. 3 (leicht) | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4656 |
| Trauermarsch (leicht) | Frédéric Chopin | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 912 |
| Walzer in a-Moll (leicht, gekürzt) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4041 |
| Sarabande in g-Moll (HWV 432) | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1303 |
| Gnossienne Nr. 3 | Erik Satie | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4321 |
| Gnossienne Nr. 2 | Erik Satie | Frédéric Duperray | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2130) |
| Menuett in a-Moll (BWV Anh. 120) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1612) |
| Marsch in Es-Dur (BWV Anh. 127) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1614) |
| Polonaise in d-Moll (BWV Anh. 128) | Notenbüchlein für Anna Magdalena Bach | Steven McDougall | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1615) |
| Menuett in G-Dur | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=77) |
| Kinder-Etüde Nr. 1 (op. 37) | Henry Lemoine | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3405 |
| Spielstück in F-Dur (aus op. 82) | Cornelius Gurlitt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5269 |
| Fantasie in A-Dur (Vite) | Georg Philipp Telemann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2943 |
| Sousedská | Johann Baptist Vanhal | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2677 |
| Rondo in C-Dur | Johann Baptist Vanhal | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=192) |
| Der Frühling (1. Satz) | Antonio Vivaldi | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1499 |
| An eine wilde Rose | Edward MacDowell | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1072 |
| Eine verlassene Farm | Edward MacDowell | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 4518 |
| Marsch aus „Scipio“ | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 512 |
| La Violette | Louis Streabbog | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 718 |
| Larghetto in d-Moll (K. 34) | Domenico Scarlatti | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1659 |
| Menuet in g-Moll | Élisabeth Jacquet de La Guerre | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4839 |
| Zauberwalzer | Emil Horneman | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1801 |
| Scheherazade | Robert Schumann | Philippe Hézaine | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=692) |
| Frühlingsgesang | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 894 |
| Menuett in D-Dur (KV 94) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 504 |
| Etüde in C-Dur (op. 176 Nr. 4) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4048 |
| Etüde in F-Dur (op. 176 Nr. 7) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2340 |
| Etüde in F-Dur (op. 176 Nr. 8) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 188 |
| Etüde in D-Dur (op. 176 Nr. 10) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3048 |
| Etüde in G-Dur (op. 176 Nr. 11) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1113 |
| Etüde in A-Dur (op. 176 Nr. 15) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4929 |
| Etüde in G-Dur (op. 176 Nr. 16) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2284 |
| Etüde in B-Dur (op. 176 Nr. 19) | Jean-Baptiste Duvernoy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4473 |
| Andante cantabile aus der Sonate KV 330 | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 109 |
| Minore in a-Moll (KV 15k) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3272 |
| Deutscher Tanz in F-Dur (KV 15oo) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3418 |
| Menuett in A-Dur (KV 15i) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3825 |
| Menuett in As-Dur (KV 15ff) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4763 |
| Thema und 1. Variation aus der Sonate op. 109 | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 219 |
| Sarabande in a-Moll | Élisabeth Jacquet de La Guerre | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1419 |
| Gigue | Élisabeth Jacquet de La Guerre | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2811 |
| Venezianisches Gondellied (op. 19 Nr. 6) | Felix Mendelssohn Bartholdy | Ryan Prince | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1679) |
| Reich mir die Hand, mein Leben | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2294 |
| Menuett in g-Moll aus der „Wassermusik“ | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2471 |
| Deutscher Tanz in A-Dur (D 420 Nr. 2) | Franz Schubert | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2559 |
| Etüde op. 29 Nr. 4 | Henri Bertini | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2544 |
| Sehnsucht | Halfdan Kjerulf | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2708 |
| Zwei Sarabanden | Jean-Philippe Rameau | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2818 |
| Aus meines Herzens Grunde | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2934 |
| Volksweise (op. 12 Nr. 5) | Edvard Grieg | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3057 |
| Consolation Nr. 4 | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4142 |
| Consolation Nr. 1 | Franz Liszt | Ryan Prince | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1654) |
| Der kleine Hirte | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4261 |
| Nimrod aus den „Enigma-Variationen“ (vereinfacht) | Edward Elgar | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4384 |
| Prélude op. 40 Nr. 3 | Anatoli Ljadow | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4471 |
| Sonatine in C-Dur op. 20 Nr. 1, 2. Satz | Friedrich Kuhlau | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 5098 |
| Sarabande in e-Moll | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5573 |
| Sonatina in B-Dur | Georg Friedrich Händel | David Maddock | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=98) |
| Menuett in D-Dur | Georg Friedrich Händel | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=161) |
| Invention Nr. 10 in G-Dur | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=62) |
| Invention Nr. 2 in c-Moll | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1368 |
| Invention Nr. 3 in D-Dur | Johann Sebastian Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 3238 |
| Applicatio in C-Dur | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=66) |
| Bourrée I in a-Moll (Englische Suite Nr. 2) | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=82) |
| Bourrée II in A-Dur (Englische Suite Nr. 2) | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=83) |
| Gavotte in G-Dur (Französische Suite Nr. 5) | Johann Sebastian Bach | Joel Mayes | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=99) |
| Bourrée in G-Dur (Französische Suite Nr. 5) | Johann Sebastian Bach | Joel Mayes | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=99) |
| Gavotte in E-Dur (Französische Suite Nr. 6) | Johann Sebastian Bach | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1935) |
| Menuett in E-Dur (Französische Suite Nr. 6) | Johann Sebastian Bach | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1935) |
| Tempo di Minuetta (Partita Nr. 5) | Johann Sebastian Bach | Carl Bolstad | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=421) |
| Praeludium aus der Partita Nr. 1 | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1476 |
| Sonatine | Johann André | Bas Wassink | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=207) |
| Marsch in d-Moll | Carl Czerny | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2334 |
| Mazurka in a-Moll op. 7 Nr. 2 | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 319 |
| Mazurka in gis-Moll op. 33 Nr. 1 | Frédéric Chopin | Ryan Prince | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1682) |
| Rumänischer Volkstanz Nr. 2 (Brâul) | Béla Bartók | John Mamoun | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2162) |
| Gondellied | Dora Pejačević | Stjepan Brbot | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1057) |
| Oktober: Herbstlied | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 858 |
| März: Lied der Lerche | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5186 |
| Nocturne in Es-Dur op. 9 Nr. 2 (Original) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3115 |
| Regentropfen-Prélude op. 28 Nr. 15 | Frédéric Chopin | Magnus Lewis-Smith | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=471) |
| Minutenwalzer op. 64 Nr. 1 | Frédéric Chopin | Magnus Lewis-Smith | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=483) |
| Arabesque Nr. 1 | Claude Debussy | Keith OHara | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1777) |
| Arabesque Nr. 2 | Claude Debussy | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1994) |
| Walzer in G-Dur op. 39 Nr. 10 | Johannes Brahms | John Mamoun | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2164) |
| Adagio aus dem 5. Klavierkonzert | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3183 |
| Sonate in A-Dur (K. 208) | Domenico Scarlatti | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4977 |
| Adagio aus dem Konzert in d-Moll (BWV 974) | Alessandro Marcello | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1947 |
| Nocturne Nr. 10 | John Field | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1105 |
| Prélude in D-Dur op. 23 Nr. 4 | Sergei Rachmaninow | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2063 |
| Mondscheinsonate, 2. Satz (op. 27 Nr. 2) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Mondscheinsonate, 3. Satz (op. 27 Nr. 2) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate „Pathétique“, 1. Satz (op. 13) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate „Pathétique“, 2. Satz: Adagio cantabile (op. 13) | Ludwig van Beethoven | Chris Sawer | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=295) |
| Sonate „Pathétique“, 3. Satz: Rondo (op. 13) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Appassionata, 1. Satz (op. 57) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Appassionata, 2. Satz (op. 57) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Appassionata, 3. Satz (op. 57) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Waldsteinsonate, 1. Satz (op. 53) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Waldsteinsonate, 2. Satz: Introduzione (op. 53) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Waldsteinsonate, 3. Satz: Rondo (op. 53) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sturmsonate, 1. Satz (op. 31 Nr. 2) | Ludwig van Beethoven | Stelios Samelis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1509) |
| Sturmsonate, 2. Satz (op. 31 Nr. 2) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1510) |
| Sonate „Les Adieux“, 1. Satz: Das Lebewohl (op. 81a) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate „Les Adieux“, 2. Satz: Abwesenheit (op. 81a) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate „Les Adieux“, 3. Satz: Das Wiedersehen (op. 81a) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Die Wut über den verlorenen Groschen (op. 129) | Ludwig van Beethoven | Magnus Lewis-Smith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=498) |
| Sonate in f-Moll, 1. Satz (op. 2 Nr. 1) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1211) |
| Sonate in f-Moll, 4. Satz: Prestissimo (op. 2 Nr. 1) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1277) |
| Sonate in c-Moll, 1. Satz (op. 10 Nr. 1) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in g-Moll, 1. Satz (op. 49 Nr. 1) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=912) |
| Sonate in g-Moll, 2. Satz: Rondo (op. 49 Nr. 1) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=913) |
| Sonate in G-Dur, 1. Satz (op. 49 Nr. 2) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=776) |
| Sonate in G-Dur, 1. Satz: Presto alla tedesca (op. 79) | Ludwig van Beethoven | Stelios Samelis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=955) |
| Sonate in G-Dur, 3. Satz: Vivace (op. 79) | Ludwig van Beethoven | Stelios Samelis | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=957) |
| Sonate in e-Moll, 1. Satz (op. 90) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in e-Moll, 2. Satz (op. 90) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Hammerklaviersonate, 1. Satz (op. 106) | Ludwig van Beethoven | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in c-Moll, 1. Satz (op. 111) | Ludwig van Beethoven | Stelios Samelis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1022) |
| Sonate in a-Moll, 1. Satz (KV 310) | Wolfgang Amadeus Mozart | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1768 |
| Sonate in D-Dur, 1. Satz (KV 311) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in D-Dur, 2. Satz (KV 311) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in D-Dur, 3. Satz: Rondo (KV 311) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in C-Dur, 1. Satz (KV 330) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in C-Dur, 3. Satz (KV 330) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in A-Dur, 1. Satz: Thema mit Variationen (KV 331) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in A-Dur, 2. Satz: Menuett (KV 331) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in F-Dur, 1. Satz (KV 332) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in F-Dur, 2. Satz: Adagio (KV 332) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in F-Dur, 3. Satz (KV 332) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 1. Satz (KV 333) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 2. Satz (KV 333) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 3. Satz (KV 333) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in c-Moll, 1. Satz (KV 457) | Wolfgang Amadeus Mozart | Will Oram | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=356) |
| Sonate in c-Moll, 2. Satz: Adagio (KV 457) | Wolfgang Amadeus Mozart | Will Oram | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=357) |
| Sonate in c-Moll, 3. Satz (KV 457) | Wolfgang Amadeus Mozart | Will Oram | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=358) |
| Sonata facile, 2. Satz (KV 545) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 1. Satz (KV 570) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 2. Satz: Adagio (KV 570) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 3. Satz (KV 570) | Wolfgang Amadeus Mozart | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Fantasie in d-Moll (KV 397) | Wolfgang Amadeus Mozart | Andrés Necochea | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2034) |
| Impromptu in c-Moll (op. 90 Nr. 1) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in Es-Dur (op. 90 Nr. 2) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in Ges-Dur (op. 90 Nr. 3) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in As-Dur (op. 90 Nr. 4) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in f-Moll (op. 142 Nr. 1) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in As-Dur (op. 142 Nr. 2) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in B-Dur (op. 142 Nr. 3) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Impromptu in f-Moll (op. 142 Nr. 4) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Wandererfantasie, 1. Satz (op. 15) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Wandererfantasie, 2. Satz: Adagio (op. 15) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Wandererfantasie, 3. Satz: Presto (op. 15) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Wandererfantasie, 4. Satz: Allegro (op. 15) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 1. Satz (D 960) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 2. Satz: Andante sostenuto (D 960) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 3. Satz: Scherzo (D 960) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in B-Dur, 4. Satz (D 960) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Moment musical Nr. 2 in As-Dur (op. 94) | Franz Schubert | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ungarische Melodie in h-Moll (D 817) | Franz Schubert | Felix Braun | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=758) |
| Sonate in C-Dur, 1. Satz (Hob. XVI:35) | Joseph Haydn | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in C-Dur, 3. Satz (Hob. XVI:35) | Joseph Haydn | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in G-Dur, 1. Satz (Hob. XVI:40) | Joseph Haydn | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sonate in G-Dur, 2. Satz: Presto (Hob. XVI:40) | Joseph Haydn | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ballade Nr. 1 in g-Moll (op. 23) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ballade Nr. 2 in F-Dur (op. 38) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Ballade Nr. 3 in As-Dur (op. 47) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Ballade Nr. 4 in f-Moll (op. 52) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Scherzo Nr. 1 in h-Moll (op. 20) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Scherzo Nr. 2 in b-Moll (op. 31) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Scherzo Nr. 3 in cis-Moll (op. 39) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Etüde in C-Dur (op. 10 Nr. 1) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Etüde in a-Moll (op. 10 Nr. 2) | Frédéric Chopin | Roland Goretzki | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=508) |
| Tristesse, Etüde in E-Dur (op. 10 Nr. 3) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1771 |
| Etüde in cis-Moll (op. 10 Nr. 4) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3065 |
| Schwarze-Tasten-Etüde (op. 10 Nr. 5) | Frédéric Chopin | Roland Goretzki | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=926) |
| Etüde in f-Moll (op. 10 Nr. 9) | Frédéric Chopin | Roland Goretzki | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=484) |
| Äolsharfe, Etüde in As-Dur (op. 25 Nr. 1) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Etüde in f-Moll (op. 25 Nr. 2) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Cello-Etüde in cis-Moll (op. 25 Nr. 7) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1098 |
| Schmetterlingsetüde (op. 25 Nr. 9) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Wintersturm, Etüde in a-Moll (op. 25 Nr. 11) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ozean-Etüde in c-Moll (op. 25 Nr. 12) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Grande Valse brillante in Es-Dur (op. 18) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Walzer in As-Dur (op. 34 Nr. 1) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Walzer in a-Moll (op. 34 Nr. 2) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Großer Walzer in As-Dur (op. 42) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Walzer in cis-Moll (op. 64 Nr. 2) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2203 |
| Abschiedswalzer in As-Dur (op. 69 Nr. 1) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Walzer in e-Moll (op. posth.) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Nocturne in b-Moll (op. 9 Nr. 1) | Frédéric Chopin | Benjamin D. Esham | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=582) |
| Nocturne in Fis-Dur (op. 15 Nr. 2) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4375 |
| Nocturne in cis-Moll (op. 27 Nr. 1) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Nocturne in Des-Dur (op. 27 Nr. 2) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Nocturne in c-Moll (op. 48 Nr. 1) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2221 |
| Nocturne in f-Moll (op. 55 Nr. 1) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Nocturne in e-Moll (op. 72 Nr. 1) | Frédéric Chopin | Benjamin D. Esham | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=509) |
| Nocturne in cis-Moll (op. posth.) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4539 |
| Heroische Polonaise in As-Dur (op. 53) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Militärpolonaise in A-Dur (op. 40 Nr. 1) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Polonaise in cis-Moll (op. 26 Nr. 1) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Trauermarsch-Sonate, 1. Satz (op. 35) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Trauermarsch-Sonate, 2. Satz: Scherzo (op. 35) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Trauermarsch-Sonate, 3. Satz: Trauermarsch (op. 35) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Trauermarsch-Sonate, 4. Satz: Finale (op. 35) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in G-Dur (op. 28 Nr. 3) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in fis-Moll (op. 28 Nr. 8) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in b-Moll (op. 28 Nr. 16) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in As-Dur (op. 28 Nr. 17) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in d-Moll (op. 28 Nr. 24) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Mazurka in B-Dur (op. 7 Nr. 1) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Mazurka in a-Moll (op. 17 Nr. 4) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Mazurka in D-Dur (op. 33 Nr. 2) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Mazurka in a-Moll (op. 67 Nr. 4) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Mazurka in a-Moll (op. 68 Nr. 2) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Berceuse in Des-Dur (op. 57) | Frédéric Chopin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2516 |
| Barcarolle in Fis-Dur (op. 60) | Frédéric Chopin | The Fryderyk Chopin Institute, chopinscores.org | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-chopin-first-editions) |
| Liebestraum Nr. 3 in As-Dur (Original) | Franz Liszt | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| La Campanella (Paganini-Etüde Nr. 3) | Franz Liszt | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ungarische Rhapsodie Nr. 2 in cis-Moll | Franz Liszt | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ungarische Rhapsodie Nr. 6 in Des-Dur | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Ungarische Rhapsodie Nr. 15 (Rákóczi-Marsch) | Franz Liszt | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Consolation Nr. 3 in Des-Dur | Franz Liszt | Ryan Prince | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1647) |
| Gnomenreigen (Konzertetüde) | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Valse oubliée Nr. 1 | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Irrlichter (Études d’exécution transcendante Nr. 5) | Franz Liszt | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Études d’exécution transcendante Nr. 10 in f-Moll | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1267 |
| Erlkönig (Schubert, Klavierfassung von Liszt) | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4819 |
| Kuriose Geschichte (Kinderszenen op. 15 Nr. 2) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Hasche-Mann (Kinderszenen op. 15 Nr. 3) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Bittendes Kind (Kinderszenen op. 15 Nr. 4) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Glückes genug (Kinderszenen op. 15 Nr. 5) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Wichtige Begebenheit (Kinderszenen op. 15 Nr. 6) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Am Kamin (Kinderszenen op. 15 Nr. 8) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ritter vom Steckenpferd (Kinderszenen op. 15 Nr. 9) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Fast zu ernst (Kinderszenen op. 15 Nr. 10) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Fürchtenmachen (Kinderszenen op. 15 Nr. 11) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Kind im Einschlummern (Kinderszenen op. 15 Nr. 12) | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1439 |
| Der Dichter spricht (Kinderszenen op. 15 Nr. 13) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Abegg-Variationen (op. 1) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Kreisleriana Nr. 1: Äußerst bewegt (op. 16) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Des Abends (Fantasiestücke op. 12 Nr. 1) | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Toccata in C-Dur (op. 7) | Robert Schumann | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Knecht Ruprecht (op. 68 Nr. 12) | Robert Schumann | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Lied ohne Worte in E-Dur (op. 19 Nr. 1) | Felix Mendelssohn Bartholdy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1693 |
| Jägerlied, Lied ohne Worte (op. 19 Nr. 3) | Felix Mendelssohn Bartholdy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Venezianisches Gondellied (op. 30 Nr. 6) | Felix Mendelssohn Bartholdy | Ryan Prince | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1741) |
| Volkslied, Lied ohne Worte (op. 53 Nr. 5) | Felix Mendelssohn Bartholdy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Trauermarsch, Lied ohne Worte (op. 62 Nr. 3) | Felix Mendelssohn Bartholdy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Venezianisches Gondellied (op. 62 Nr. 5) | Felix Mendelssohn Bartholdy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Scherzo in e-Moll (op. 16 Nr. 2) | Felix Mendelssohn Bartholdy | Andrew C. Norman | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1653) |
| Intermezzo in Es-Dur (op. 117 Nr. 1) | Johannes Brahms | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Intermezzo in b-Moll (op. 117 Nr. 2) | Johannes Brahms | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Intermezzo in A-Dur (op. 118 Nr. 2) | Johannes Brahms | Aron Fay | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=535) |
| Rhapsodie in Es-Dur (op. 119 Nr. 4) | Johannes Brahms | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Rhapsodie in h-Moll (op. 79 Nr. 1) | Johannes Brahms | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Edward-Ballade in d-Moll (op. 10 Nr. 1) | Johannes Brahms | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Die Perlen (op. 109 Nr. 2) | Friedrich Burgmüller | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Die Quelle (op. 109 Nr. 5) | Friedrich Burgmüller | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Das Gewitter (op. 109 Nr. 13) | Friedrich Burgmüller | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Spinnerlied (op. 109 Nr. 18) | Friedrich Burgmüller | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Nocturne Nr. 1 in Es-Dur | John Field | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2631 |
| Perpetuum mobile (aus der Sonate op. 24) | Carl Maria von Weber | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Die Lawine (op. 45 Nr. 2) | Stephen Heller | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/NobiDevs/keyframe-library) |
| Schule der Geläufigkeit Nr. 1 (op. 299) | Carl Czerny | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2581 |
| Präludium in c-Moll (BWV 847) | Johann Sebastian Bach | Davide Castellone | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=550) |
| Fuge in c-Moll (BWV 847) | Johann Sebastian Bach | Urs Metzger | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1941) |
| Fuge in C-Dur (BWV 846) | Johann Sebastian Bach | Andreas Scherer | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=4) |
| Präludium in D-Dur (BWV 850) | Johann Sebastian Bach | Itay Perl | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1496) |
| Präludium in d-Moll (BWV 851) | Johann Sebastian Bach | Davide Castellone | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=538) |
| Präludium in e-Moll (BWV 855) | Johann Sebastian Bach | Davide Castellone | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=545) |
| Invention Nr. 6 in E-Dur | Johann Sebastian Bach | jeff covey | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=159) |
| Invention Nr. 7 in e-Moll | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=73) |
| Invention Nr. 11 in g-Moll | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=71) |
| Invention Nr. 14 in B-Dur | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=72) |
| Invention Nr. 15 in h-Moll | Johann Sebastian Bach | Allen Garvin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=68) |
| Sinfonia Nr. 1 in C-Dur | Johann Sebastian Bach | Olivier Vermersch | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=142) |
| Sinfonia Nr. 15 in h-Moll | Johann Sebastian Bach | Olivier Vermersch | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=145) |
| Italienisches Konzert, 1. Satz (BWV 971) | Johann Sebastian Bach | Boris Dušek and Jay Anderson | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1826) |
| Italienisches Konzert, 2. Satz (BWV 971) | Johann Sebastian Bach | Boris Dušek and Jay Anderson | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1826) |
| Sinfonia in c-Moll (Partita Nr. 2) | Johann Sebastian Bach | Carl Bolstad | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=602) |
| Gigue in G-Dur (Französische Suite Nr. 5) | Johann Sebastian Bach | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1465 |
| Prélude in a-Moll (Englische Suite Nr. 2) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1890 |
| Aria aus den „Goldberg-Variationen“ (BWV 988) | Johann Sebastian Bach | JD Erickson | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=979) |
| Goldberg-Variationen, Variation 1 (BWV 988) | Johann Sebastian Bach | JD Erickson | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=980) |
| Chromatische Fantasie in d-Moll (BWV 903) | Johann Sebastian Bach | Greg Louis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1603) |
| Chromatische Fuge in d-Moll (BWV 903) | Johann Sebastian Bach | Greg Louis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1604) |
| „Ich ruf zu dir, Herr Jesu Christ“ (BWV 639, Bearbeitung: Busoni) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3072 |
| „Nun komm, der Heiden Heiland“ (BWV 659, Bearbeitung: Busoni) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 859 |
| Passacaglia in g-Moll (HWV 432) | Georg Friedrich Händel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5479 |
| Toccata in d-Moll (K. 141) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in E-Dur (K. 380) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in d-Moll (K. 1) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in d-Moll „Pastorale“ (K. 9) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in h-Moll (K. 27) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Katzenfuge in g-Moll (K. 30) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in h-Moll (K. 87) | Domenico Scarlatti | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4414 |
| Sonate in D-Dur „La Caccia“ (K. 96) | Domenico Scarlatti | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://github.com/ksnortum) |
| Sonate in d-Moll (K. 213) | Domenico Scarlatti | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5162 |
| Der Kuckuck (Le coucou) | Louis-Claude Daquin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 840 |
| Les tendres plaintes (Zärtliche Klagen) | Jean-Philippe Rameau | Ludovic Sardain | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=414) |
| Prélude (Suite bergamasque) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Menuet (Suite bergamasque) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Passepied (Suite bergamasque) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Doctor Gradus ad Parnassum (Children’s Corner) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Jimbos Wiegenlied (Children’s Corner) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Serenade für die Puppe (Children’s Corner) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Der Schnee tanzt (Children’s Corner) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Golliwogg’s Cakewalk (Children’s Corner) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Das Mädchen mit dem flachsblonden Haar (La fille aux cheveux de lin) | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5456 |
| Die versunkene Kathedrale (La cathédrale engloutie) | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3300 |
| Der Wind in der Ebene (Le vent dans la plaine) | Claude Debussy | Glen Larsen, Mutopia Project Nr. 1995 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1995) |
| La plus que lente (Walzer) | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 157 |
| Sarabande (Pour le piano) | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2190 |
| Hommage à Rameau (Images, Heft 1) | Claude Debussy | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4746 |
| Pavane für eine verstorbene Prinzessin (Pavane pour une infante défunte) | Maurice Ravel | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5389 |
| Wasserspiele (Jeux d’eau) | Maurice Ravel | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Ondine (Gaspard de la nuit) | Maurice Ravel | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Scarbo (Gaspard de la nuit) | Maurice Ravel | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Gnossienne Nr. 1 (Original) | Erik Satie | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2035) |
| Nocturne Nr. 6 in Des-Dur (op. 63) | Gabriel Fauré | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3031 |
| Hochzeitstag auf Troldhaugen (op. 65 Nr. 6) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Åses Tod (op. 46 Nr. 2) | Edvard Grieg | Deborah Lowrey | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=246) |
| An den Frühling (op. 43 Nr. 6) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Schmetterling (op. 43 Nr. 1) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Vöglein (op. 43 Nr. 4) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Zug der Zwerge (op. 54 Nr. 3) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Bächlein (op. 62 Nr. 4) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Kobold (op. 71 Nr. 3) | Edvard Grieg | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Januar: Am Kamin | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Februar: Karneval | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Juni: Barkarole | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| August: Die Ernte | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| September: Die Jagd | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| November: Troikafahrt | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Dezember: Weihnachten | Pjotr Iljitsch Tschaikowsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Dumka in c-Moll (op. 59) | Pjotr Iljitsch Tschaikowsky | Vassily Checkin | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=341) |
| Prélude in cis-Moll op. 3 Nr. 2 | Sergei Rachmaninow | Petro Kostandy | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2033) |
| Prélude in B-Dur op. 23 Nr. 2 | Sergei Rachmaninow | Abel Cheung | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1960) |
| Prélude in Es-Dur op. 23 Nr. 6 | Sergei Rachmaninow | Abel Cheung | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1996) |
| Prélude in c-Moll op. 23 Nr. 7 | Sergei Rachmaninow | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Prélude in h-Moll op. 32 Nr. 10 | Sergei Rachmaninow | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1815 |
| Elegie in es-Moll (op. 3 Nr. 1) | Sergei Rachmaninow | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2707 |
| Moment musical in e-Moll (op. 16 Nr. 4) | Sergei Rachmaninow | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4434 |
| Étude-tableau in Es-Dur (op. 33 Nr. 6) | Sergei Rachmaninow | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Etüde in cis-Moll (op. 2 Nr. 1) | Alexander Skrjabin | Guy D. Lederfein | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1029) |
| Etüde in dis-Moll (op. 8 Nr. 12) | Alexander Skrjabin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5194 |
| Etüde in cis-Moll (op. 42 Nr. 5) | Alexander Skrjabin | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5341 |
| Bilder einer Ausstellung: Promenade | Modest Mussorgsky | stelios | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Gnomus | Modest Mussorgsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Bilder einer Ausstellung: Das alte Schloss | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Tuilerien | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Bydło | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Ballett der Küchlein in ihren Eierschalen | Modest Mussorgsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Bilder einer Ausstellung: Samuel Goldenberg und Schmuÿle | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Der Marktplatz von Limoges | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Katakomben | Modest Mussorgsky | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Bilder einer Ausstellung: Die Hütte der Baba-Jaga | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Bilder einer Ausstellung: Das große Tor von Kiew | Modest Mussorgsky | Knute Snortum | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=475) |
| Asturias (Leyenda, op. 47 Nr. 5) | Isaac Albéniz | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Sevilla (op. 47 Nr. 3) | Isaac Albéniz | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Granada (op. 47 Nr. 1) | Isaac Albéniz | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Tango in D-Dur (op. 165 Nr. 2) | Isaac Albéniz | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Oriental (Spanischer Tanz Nr. 2) | Enrique Granados | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Im Kloster (Petite Suite Nr. 1) | Alexander Borodin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Islamey (Orientalische Fantasie) | Mili Balakirew | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Die Lerche (Bearbeitung: Balakirew) | Michail Glinka | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5145 |
| Frühlingsrauschen (op. 32 Nr. 3) | Christian Sinding | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Maple Leaf Rag | Scott Joplin | Chris Sawer | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=23) |
| The Easy Winners | Scott Joplin | Tom Harke | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=352) |
| Elite Syncopations | Scott Joplin | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1540) |
| Pine Apple Rag | Scott Joplin | Coyau | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1899) |
| Bethena, Konzertwalzer | Scott Joplin | Magnus Lewis-Smith | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=463) |
| Magnetic Rag | Scott Joplin | Kurt Holtrop | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=441) |
| Peacherine Rag | Scott Joplin | Antonio Palamà | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=335) |
| The Cascades | Scott Joplin | James Brigham | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://imslp.org/wiki/The_Cascades_%28Joplin,_Scott%29) |
| Solace (vollständig) | Scott Joplin | Magnus Lewis-Smith | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=482) |
| Gladiolus Rag | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Heliotrope Bouquet | Scott Joplin, Louis Chauvin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Fig Leaf Rag | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Euphonic Sounds | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Paragon Rag | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Scott Joplin’s New Rag | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| The Ragtime Dance | Scott Joplin | James Brigham, PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Search-Light Rag | Scott Joplin | Chris Sawer | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=275) |
| Original Rags | Scott Joplin | Tom Harke | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=345) |
| Sun Flower Slow Drag | Scott Joplin, Scott Hayden | Daniel Škarda | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=465) |
| Weeping Willow | Scott Joplin | pfolta, scottjoplin-ragtimes | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://github.com/pfolta/scottjoplin-ragtimes) |
| The Mississippi Rag | William Krell | James Brigham | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://imslp.org/wiki/The_Mississippi_Rag_%28Krell,_William%29) |
| The Harlem Rag | Tom Turpin | Stan Sanderson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=443) |
| The St. Louis Rag | Tom Turpin | Stan Sanderson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=369) |
| Frog Legs Rag | James Scott | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 1066 |
| Dill Pickles | Charles L. Johnson | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 550 |
| Castle House Rag | James Reese Europe | PDMX/MuseScore | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | Nr. 2716 |
| New Orleans Blues | Jelly Roll Morton | James Brigham | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://imslp.org/wiki/New_Orleans_Blues_%28Morton,_Jelly_Roll%29) |
| Prelude Nr. 1 in B-Dur (Three Preludes) | George Gershwin | Opuslin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Prelude Nr. 2 in cis-Moll (Three Preludes) | George Gershwin | Opuslin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| Prelude Nr. 3 in es-Moll (Three Preludes) | George Gershwin | Opuslin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/fjswhl/opuslin) |
| The Liberty Bell | John Philip Sousa | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=625) |
| The Washington Post | John Philip Sousa | Renato Biolcati Rinaldi | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1321) |
| The Gladiator | John Philip Sousa | Benjamin Bloomfield | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=623) |
| El Capitan | John Philip Sousa | Benjamin Bloomfield | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=600) |
| Unter Donner und Blitz (op. 324) | Johann Strauss (Sohn) | Stan Sanderson | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=610) |
| Gebet einer Jungfrau (op. 4) | Tekla Bądarzewska | Andrzej Kubiczek, Fryderyk Chopin Institute | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-polish-scores) |
| Das Erwachen des Löwen (op. 115) | Anton de Kontski | Filip Voros, Andrzej Kubiczek, Fryderyk Chopin Institute | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/pl-wnifc/humdrum-polish-scores) |
| Gottschalk-Walzer (op. 1) | Teresa Carreño | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3061 |
| Grande Polka de Concert (op. 1) | Homer N. Bartlett | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2536 |
| Salut d’amour (op. 12) | Edward Elgar | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5294 |
| Chopsticks (The Celebrated Chop Waltz) | Euphemia Allen | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5374 |
| Carmen: Vorspiel | Georges Bizet | Alex O'S | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=635) |
| Carmen: Zwischenspiel zum 2. Akt | Georges Bizet | Alex O'S | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=649) |
| La Traviata: Vorspiel | Giuseppe Verdi | Alberto Corella | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1213) |
| La Traviata: Brindisi (vollständig) | Giuseppe Verdi | Alberto Corella | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1215) |
| La Traviata: Ah fors’è lui und Sempre libera | Giuseppe Verdi | Alberto Corella | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1218) |
| La Traviata: Addio del passato | Giuseppe Verdi | Alberto Corella | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1516) |
| La Traviata: Stierkämpferchor | Giuseppe Verdi | Alberto Corella | [gemeinfrei](https://creativecommons.org/publicdomain/mark/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1513) |
| Elsas Brautgang aus „Lohengrin“ (Bearbeitung: Liszt) | Richard Wagner | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2593 |
| Trauermarsch aus „Götterdämmerung“ (Bearbeitung: Busoni) | Richard Wagner | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3801 |
| Isoldes Liebestod aus „Tristan und Isolde“ (Bearbeitung: Winkler) | Richard Wagner | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 966 |
| God Save the Queen (Konzertparaphrase, S. 235) | Franz Liszt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4231 |
| Sinfonie Nr. 6 „Pastorale“, 4. Satz: Gewitter, Sturm (Bearbeitung: Liszt) | Ludwig van Beethoven | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1468 |
| Sinfonie Nr. 6 „Pathétique“, 4. Satz: Finale (Bearbeitung: Pachulski) | Pjotr Iljitsch Tschaikowsky | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5050 |
| „Nun freut euch, lieben Christen g’mein“ (BWV 734, Bearbeitung: Busoni) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1840 |
| Fuge in g-Moll (BWV 542, Bearbeitung: Liszt) | Johann Sebastian Bach | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3124 |
| The Name of Snow | Katherine Eaton | Katherine Eaton | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/ktmeaton/The-Name-Of-Snow) |
| Prelude in E-Dur (2006) | Patrick McCarty | Patrick McCarty | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://github.com/phmccarty/compositions) |
| Honky-Tonk Villain (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Leaving Millie (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Nevermore (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Hidden Tears (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Home (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Destiny (Klavierfassung) | Tanner Helland | Tanner Helland | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Vorlage](https://github.com/tannerhelland/free-music) |
| Enchanted Island | Stephen C. Doonan | Stephen C. Doonan | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=536) |
| A Child’s Wish | Grigor Iliev | Grigor Iliev | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=727) |
| Miniature Nr. 2 | Andrew Sidwell | Andrew Sidwell | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=910) |
| Toccatina | Chris Brown | Silas Brown | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1450) |
| Lost | Dennis Stark | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2096 |
| Prélude in e-Moll | Patrice Reich | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 619 |
| Prélude Nr. 2 | Patrice Reich | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3075 |
| Pop Etude Nr. 2 (op. 3 Nr. 2) | Phalla Phoap | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 5392 |
| Left Behind | Ragdoll X | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2069 |
| Jazz Piece One in C | Mark Thalacker | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2344 |
| The Bells Seem to Say to Me | Matthew Farnsworth | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3470 |
| First Snow | Dang Tung Long | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3777 |
| Autumn Sonata | Oka Adimchi Sylvester | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1121 |
| Poignant Emptiness | Anshari H | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 409 |
| Walzer in a-Moll (Huerta) | Isaac Marquez Huerta | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4549 |
| Lied ohne Worte in d-Moll | Dávid Keller | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4487 |
| Italská | Martin Výtisk | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3362 |
| Rain Dance | Patrichi Ștefan | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1427 |
| Memories | Rachael Perkins | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1588 |
| Solar | David Caetano | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 250 |
| Rondo in As-Dur | Thomas Ploskonka | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4729 |
| Sunset in D Major | A. J. Johnson | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1778 |
| Fragile | Alexander Schmitt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2101 |
| Summer Night in California Hills | A. Kratimenos | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1294 |
| A New Life Begins | Danyel Hauser | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3463 |
| The End | Dang Tung Long | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2810 |
| Balade du printemps | Emma Casares | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3914 |
| Nocturne in Es-Dur „Le Voyage dans la Lune“ (op. 20) | Peter Zhang | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 3051 |
| An Ode to the Frozen Kiwi | Oliver Smith | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1673 |
| Tretakt | Aksel Evensen | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 4310 |
| Over het gebergte | Finn Bernaerdt | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 1155 |
| Winter Melancholy | T. K. Ambrose | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 2826 |
| Geluksalig | Tirzah Baluch | PDMX/MuseScore | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Nr. 914 |
| Clair de lune (Suite bergamasque) | Claude Debussy | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| In der Halle des Bergkönigs (Original) | Edvard Grieg | Coyau | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | [Vorlage](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1888) |
| Prélude in g-Moll op. 23 Nr. 5 | Sergei Rachmaninow | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Fantaisie-Impromptu in cis-Moll (op. 66) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
| Revolutionsetüde in c-Moll (op. 10 Nr. 12) | Frédéric Chopin | Bernd Krueger, piano-midi.de | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) | [Vorlage](http://www.piano-midi.de/) |
