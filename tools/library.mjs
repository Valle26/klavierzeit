// Notenbibliothek bauen: ausgewählte freie Stücke → songs/lib-*.json, songs/library-index.json, songs/LIBRARY-CREDITS.md
//
//   node --no-warnings tools/library.mjs <quelle> <xmldom> <midi> [--check]
//
// <quelle>: Ordner mit index.sqlite und mxl-000.zip aus https://github.com/mkanada/partituras-livres (Release dados-v4)
// <xmldom>: Ordner des npm-Pakets @xmldom/xmldom (nur zum Bauen nötig, die App nutzt den DOMParser des Browsers)
// <midi>:   Ordner mit mid-000.zip (aus derselben Sammlung), mutneu.json und mid/m<Nr>.mid: Stücke des Mutopia Project,
//           die in der Sammlung fehlen, mit LilyPond aus den dortigen .ly-Dateien in MIDI umgewandelt
// tools/noten/: weitere freie MIDI-Dateien (n:Name), Herkunft in quellen.json
// --check:  nur prüfen und berichten, nichts schreiben
// --neu:    nur Stücke bauen, die es in songs/ noch nicht gibt; die übrigen von dort übernehmen (nach Änderungen am Umwandler ohne --neu)
// Danach `node tools/songs.mjs` laufen lassen: das hängt library-index.json an index.json an.
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseMusicXML, readMxl, applyFingering, checkSong, difficulty, spellIn } from '../js/import.js';
import { pack, unpack, preview } from '../js/music.js';
import { fromMidi, twoHands, evenBars } from './midi.mjs';
import { korrigiere, WEG, STUFE, SUCHE } from './korrektur.mjs';

const SONGS = new URL('../songs/', import.meta.url);
const CAT = { K: 'Klassik', V: 'Volkslied', W: 'Weihnachten', G: 'Welt', Z: 'Kinderlied', P: 'Pop' };
const WHO = {
  bach: 'Johann Sebastian Bach', amb: 'Notenbüchlein für Anna Magdalena Bach', petz: 'Christian Petzold', cpe: 'Carl Philipp Emanuel Bach', krie: 'Johann Krieger', viv: 'Antonio Vivaldi',
  haen: 'Georg Friedrich Händel', tele: 'Georg Philipp Telemann', rame: 'Jean-Philippe Rameau', scar: 'Domenico Scarlatti', lull: 'Jean-Baptiste Lully', lmoz: 'Leopold Mozart', nlm: 'Notenbuch für Wolfgang',
  moz: 'Wolfgang Amadeus Mozart', flie: 'Bernhard Flies', hayd: 'Joseph Haydn', beet: 'Ludwig van Beethoven', schub: 'Franz Schubert', schum: 'Robert Schumann', burg: 'Friedrich Burgmüller',
  tsch: 'Pjotr Iljitsch Tschaikowsky', chop: 'Frédéric Chopin', sati: 'Erik Satie', grie: 'Edvard Grieg', brah: 'Johannes Brahms', dvor: 'Antonín Dvořák', clem: 'Muzio Clementi', diab: 'Anton Diabelli',
  gurl: 'Cornelius Gurlitt', czer: 'Carl Czerny', duve: 'Jean-Baptiste Duvernoy', lemo: 'Henry Lemoine', stre: 'Louis Streabbog', spin: 'Fritz Spindler', behr: 'Franz Behr', smal: 'William Smallwood',
  lato: 'Théodore Latour', rein: 'Alexander Reinagle', hook: 'James Hook', attw: 'Thomas Attwood', kuhl: 'Friedrich Kuhlau', pley: 'Ignaz Josef Pleyel', wanh: 'Johann Baptist Vanhal', muel: 'August Eberhard Müller',
  reck: 'Carl Reinecke', wilt: 'Charles Henry Wilton', coli: 'Johann Andreas Kauchlitz Colizzi', duss: 'Jan Ladislav Dussek', stra: 'Johann Strauss (Sohn)', bize: 'Georges Bizet', verd: 'Giuseppe Verdi', gluc: 'Christoph Willibald Gluck',
  offe: 'Jacques Offenbach', ocar: 'Turlough O’Carolan', fost: 'Stephen Foster', trad: 'Volksweise',
};
// PDMX-Nummer | Kürzel | Titel | Komponist | Kategorie | Stufe | Viertel pro Minute | Suchwörter
// Weitere Stücke im selben Format stehen in tools/bibliothek.txt
const PIECES = (`
2374|menuett-g-dur-petzold|Menuett in G-Dur|petz|K|3|112|minuet g major bwv anh 114 bach notenbüchlein anna magdalena
5646|menuett-g-moll-petzold|Menuett in g-Moll|petz|K|3|108|minuet g minor bwv anh 115 bach notenbüchlein anna magdalena
1597|menuett-g-dur-anh116|Menuett in G-Dur (BWV Anh. 116)|amb|K|3|112|minuet g major bach notenbüchlein
4207|menuett-f-dur-anh113|Menuett in F-Dur (BWV Anh. 113)|amb|K|3|104|minuet f major bach notenbüchlein
6095|menuett-c-moll-anh121|Menuett in c-Moll (BWV Anh. 121)|amb|K|3|100|minuet c minor bach notenbüchlein
871|menuett-d-moll-anh132|Menuett in d-Moll (BWV Anh. 132)|amb|K|3|104|minuet d minor bach notenbüchlein
5997|menuett-b-dur-anh118|Menuett in B-Dur (BWV Anh. 118)|amb|K|3|104|minuet b flat major bach notenbüchlein
1254|marsch-d-dur-anh122|Marsch in D-Dur|cpe|K|3|112|march d major bwv anh 122 bach notenbüchlein anna magdalena
4559|marsch-g-dur-anh124|Marsch in G-Dur|cpe|K|3|112|march g major bwv anh 124 bach notenbüchlein anna magdalena
5999|polonaise-g-moll-anh119|Polonaise in g-Moll (BWV Anh. 119)|amb|K|3|80|bach notenbüchlein polonaise g minor
3039|polonaise-g-moll-anh125|Polonaise in g-Moll|cpe|K|4|80|polonaise g minor bwv anh 125 bach notenbüchlein
3990|musette-d-dur|Musette in D-Dur (BWV Anh. 126)|amb|K|4|84|bach notenbüchlein anna magdalena dudelsack
5648|aria-d-moll|Aria in d-Moll (BWV 515)|amb|K|2|76|so oft ich meine tobackspfeife bach notenbüchlein
2760|aria-f-dur|Aria in F-Dur (BWV Anh. 131)|amb|K|2|108|bach notenbüchlein air
6099|warum-betruebst-du-dich|Warum betrübst du dich (BWV 516)|bach|K|3|60|aria notenbüchlein choral
5625|praeludium-c-dur-bwv846|Präludium in C-Dur (BWV 846)|bach|K|4|66|prelude c major wohltemperiertes klavier well tempered ave maria gounod
3188|praeludium-c-moll-bwv999|Präludium in c-Moll (BWV 999)|bach|K|4|76|prelude c minor laute lute
4175|praeludium-c-dur-bwv939|Präludium in C-Dur (BWV 939)|bach|K|3|72|kleines präludium little prelude
5640|praeludium-d-moll-bwv926|Präludium in d-Moll (BWV 926)|bach|K|4|108|kleines präludium little prelude d minor
5586|praeludium-c-moll-bwv934|Präludium in c-Moll (BWV 934)|bach|K|4|100|kleines präludium little prelude c minor
5631|invention-1|Invention Nr. 1 in C-Dur|bach|K|5|66|bwv 772 zweistimmige invention
1511|invention-4|Invention Nr. 4 in d-Moll|bach|K|5|80|bwv 775 zweistimmige invention
4086|invention-8|Invention Nr. 8 in F-Dur|bach|K|5|84|bwv 779 zweistimmige invention
5635|invention-13|Invention Nr. 13 in a-Moll|bach|K|5|66|bwv 784 zweistimmige invention
1304|air|Air|bach|K|4|40|air on the g string bwv 1068 orchestersuite 3 hochzeit
4909|jesu-bleibet-meine-freude|Jesus bleibet meine Freude (Choral)|bach|K|4|84|jesu joy of man's desiring bwv 147 meiner seelen wonne hochzeit
2958|wachet-auf|Wachet auf, ruft uns die Stimme|bach|K|5|66|sleepers awake bwv 645 140 advent
2210|menuett-g-moll-bwv842|Menuett in g-Moll (BWV 842)|bach|K|3|96|minuet g minor
1967|franzoesische-suite-1-menuett|Menuett aus der Französischen Suite Nr. 1|bach|K|4|96|french suite bwv 812 minuet d minor
3980|menuett-a-moll-krieger|Menuett in a-Moll|krie|K|2|108|minuet a minor barock
2767|vier-jahreszeiten-fruehling|Der Frühling (Thema, leicht)|viv|K|2|92|vier jahreszeiten four seasons spring primavera
1657|sarabande-d-moll-haendel|Sarabande in d-Moll|haen|K|3|69|sarabande d minor hwv 437 barry lyndon
2215|menuett-g-moll-haendel|Menuett in g-Moll|haen|K|3|76|minuet g minor hwv 434
5690|menuett-a-moll-haendel|Menuett in a-Moll|haen|K|3|100|minuet trio a minor
5677|impertinence|Impertinence|haen|K|3|108|hwv 494 bourrée g-moll
5674|gavotte-haendel|Gavotte in G-Dur|haen|K|3|108|g major
1694|menuett-rameau|Menuett|rame|K|2|108|minuet minuetto
5810|tambourin-rameau|Tambourin|rame|K|4|132|tambourin e-moll
5762|les-sauvages|Les Sauvages|rame|K|4|132|die wilden rondeau
1594|aria-scarlatti|Aria in d-Moll (K. 32)|scar|K|3|46|sonate sonata
3582|gavotte-lully|Gavotte in g-Moll|lull|K|3|108|barock
2035|burleske|Burleske in G-Dur|lmoz|K|3|108|burlesque
1954|menuett-f-dur-lmozart|Menuett in F-Dur|lmoz|K|2|112|minuet f major
670|menuett-c-dur-wolfgang|Menuett in C-Dur|nlm|K|3|112|leopold mozart minuet
5030|menuett-kv1|Menuett in G-Dur (KV 1)|moz|K|3|112|minuet trio k 1
301|menuett-kv2|Menuett in F-Dur (KV 2)|moz|K|2|112|minuet f major k 2
1085|allegro-kv3|Allegro in B-Dur (KV 3)|moz|K|3|104|allegro b flat major k 3
898|menuett-kv4|Menuett in F-Dur (KV 4)|moz|K|3|100|minuet f major k 4
1055|andante-kv1a|Andante in C-Dur (KV 1a)|moz|K|3|66|k 1a erstes stück
103|menuett-kv15c|Menuett in G-Dur (KV 15c)|moz|K|3|104|londoner skizzenbuch minuet
1273|vogelfaenger|Der Vogelfänger bin ich ja|moz|K|4|108|zauberflöte papageno magic flute oper arie
533|komm-lieber-mai|Komm, lieber Mai|moz|V|2|72|sehnsucht nach dem frühling frühlingslied
594|schlafe-mein-prinzchen|Schlafe, mein Prinzchen, schlaf ein|flie|V|3|56|wiegenlied mozart kv 350 lullaby schlaflied
5845|sonate-a-dur-thema|Thema aus der Sonate in A-Dur|moz|K|3|60|kv 331 andante grazioso alla turca
5662|rondo-alla-turca|Rondo alla turca|moz|K|5|112|türkischer marsch turkish march kv 331
5991|sonata-facile-1|Sonata facile, 1. Satz|moz|K|5|108|sonate c-dur kv 545 allegro
6002|sonata-facile-3|Sonata facile, 3. Satz|moz|K|5|84|sonate c-dur kv 545 rondo
2275|menuett-militaersinfonie|Menuett aus der Militärsinfonie|hayd|K|3|100|minuet g major sinfonie 100
2959|sonatine-g-dur-1|Sonatine in G-Dur, 1. Satz|beet|K|3|108|sonatina g major anh 5 moderato
4337|sonatine-f-dur-1|Sonatine in F-Dur, 1. Satz|beet|K|4|92|sonatina f major anh 5 allegro
3388|russisches-volkslied-beethoven|Russisches Volkslied (op. 107)|beet|K|3|96|russian folk song air little russia schöne minka
5506|hirtengesang-pastorale|Hirtengesang aus der „Pastorale“|beet|K|1|120|sinfonie 6 pastoral symphony thema sehr leicht
2000|siebte-sinfonie-allegretto|Allegretto aus der 7. Sinfonie|beet|K|3|66|symphony 7 thema trauermarsch
5900|sonate-op49-menuett|Menuett aus der Sonate op. 49 Nr. 2|beet|K|4|108|leichte sonate g-dur tempo di menuetto
1609|fuer-elise-original|Für Elise (Original)|beet|K|5|66|fur elise bagatelle a-moll woo 59
2967|mondscheinsonate|Mondscheinsonate, 1. Satz|beet|K|5|54|moonlight sonata cis-moll op 27 adagio sostenuto
255|deutscher-tanz-schubert|Deutscher Tanz in F-Dur (D 841)|schub|K|3|100|german dance ländler walzer
333|walzer-as-dur-schubert|Walzer in As-Dur (op. 9 Nr. 1)|schub|K|4|120|german dance d 365 a flat
3187|tod-und-maedchen|Der Tod und das Mädchen|schub|K|4|54|death and the maiden lied d 531
6000|moment-musical-3|Moment musical Nr. 3 in f-Moll|schub|K|5|92|moments musicaux op 94
3730|melodie-schumann|Melodie|schum|K|3|88|album für die jugend op 68 nr 1 melody
2092|soldatenmarsch|Soldatenmarsch|schum|K|3|104|album für die jugend op 68 nr 2 soldiers march
656|traellerliedchen|Trällerliedchen|schum|K|3|88|album für die jugend op 68 nr 3 humming song
4180|choral-schumann|Ein Choral|schum|K|2|72|album für die jugend op 68 nr 4 freu dich sehr o meine seele hymn
5861|stueckchen|Stückchen|schum|K|3|96|album für die jugend op 68 nr 5 little piece
3919|armes-waisenkind|Armes Waisenkind|schum|K|4|60|album für die jugend op 68 nr 6 poor orphan
4237|jaegerliedchen|Jägerliedchen|schum|K|4|126|album für die jugend op 68 nr 7 hunting song
3258|wilder-reiter|Wilder Reiter|schum|K|4|132|album für die jugend op 68 nr 8 wild rider
5872|volksliedchen|Volksliedchen|schum|K|4|72|album für die jugend op 68 nr 9 folk song
5432|froehlicher-landmann|Fröhlicher Landmann|schum|K|4|108|album für die jugend op 68 nr 10 happy farmer merry peasant
3106|sizilianisch|Sizilianisch|schum|K|4|96|album für die jugend op 68 nr 11 sicilienne
4290|kleine-studie|Kleine Studie|schum|K|4|120|album für die jugend op 68 nr 14 little study
3764|erster-verlust|Erster Verlust|schum|K|4|88|album für die jugend op 68 nr 16 first loss
2058|schnitterliedchen|Schnitterliedchen|schum|K|4|100|album für die jugend op 68 nr 18 reaper
2274|mignon|Mignon|schum|K|5|69|album für die jugend op 68 nr 35
5752|von-fremden-laendern|Von fremden Ländern und Menschen|schum|K|4|72|kinderszenen op 15 nr 1 foreign lands and people
5816|traeumerei|Träumerei|schum|K|5|66|kinderszenen op 15 nr 7 dreaming
5705|aufrichtigkeit|Aufrichtigkeit|burg|K|3|104|la candeur op 100 nr 1 etüde candor
5706|arabeske|Arabeske|burg|K|4|108|arabesque op 100 nr 2 etüde
2912|pastorale-burgmueller|Pastorale|burg|K|3|84|la pastorale op 100 nr 3 etüde
5722|kleine-gesellschaft|Kleine Gesellschaft|burg|K|4|96|la petite réunion op 100 nr 4 etüde
5717|unschuld|Unschuld|burg|K|4|84|innocence op 100 nr 5 etüde
5718|fortschritt|Fortschritt|burg|K|4|96|progrès op 100 nr 6 etüde
5719|klarer-bach|Der klare Bach|burg|K|4|108|le courant limpide op 100 nr 7 etüde
5720|die-anmutige|Die Anmutige|burg|K|5|84|la gracieuse op 100 nr 8 etüde
5723|die-jagd|Die Jagd|burg|K|5|120|la chasse op 100 nr 9 etüde
5724|zarte-blume|Zarte Blume|burg|K|3|96|tendre fleur op 100 nr 10 etüde
5725|bachstelze|Die Bachstelze|burg|K|4|96|la bergeronnette op 100 nr 11 etüde
5726|lebewohl|Lebewohl|burg|K|5|108|l'adieu op 100 nr 12 etüde abschied
5727|trost|Trost|burg|K|4|96|consolation op 100 nr 13 etüde
5728|steirischer-tanz|Steirischer Tanz|burg|K|4|126|la styrienne op 100 nr 14 etüde
5729|ballade-burgmueller|Ballade|burg|K|4|108|op 100 nr 15 etüde
5730|sanfte-klage|Sanfte Klage|burg|K|4|88|douce plainte op 100 nr 16 etüde
6141|morgengebet|Morgengebet|tsch|K|3|56|morning prayer kinderalbum op 39 nr 1
6116|marsch-der-holzsoldaten|Marsch der Holzsoldaten|tsch|K|4|108|march of the wooden soldiers kinderalbum op 39
6201|altfranzoesisches-lied|Altfranzösisches Lied|tsch|K|3|84|old french song kinderalbum op 39 nr 16
1114|walzer-kinderalbum|Walzer|tsch|K|4|138|waltz kinderalbum op 39 nr 8
1214|schwanensee|Schwanensee (Thema)|tsch|K|3|88|swan lake ballett lac des cygnes
4680|tanz-der-zuckerfee|Tanz der Zuckerfee|tsch|K|5|60|dance of the sugar plum fairy nussknacker nutcracker weihnachten
4582|prelude-e-moll|Prélude in e-Moll (op. 28 Nr. 4)|chop|K|4|54|prelude e minor suffocation
5793|prelude-h-moll|Prélude in h-Moll (op. 28 Nr. 6)|chop|K|4|60|prelude b minor regentropfen
2745|prelude-a-dur|Prélude in A-Dur (op. 28 Nr. 7)|chop|K|4|72|prelude a major
375|prelude-c-moll|Prélude in c-Moll (op. 28 Nr. 20)|chop|K|4|44|prelude c minor trauermarsch
3584|walzer-a-moll|Walzer in a-Moll|chop|K|4|112|waltz a minor posthum b 150
5817|walzer-h-moll|Walzer in h-Moll (op. 69 Nr. 2)|chop|K|5|126|waltz b minor
5293|nocturne-es-dur-leicht|Nocturne in Es-Dur (leicht)|chop|K|3|84|nocturne op 9 nr 2 e flat major
5628|gymnopedie-1-original|Gymnopédie Nr. 1 (Original)|sati|K|3|69|gymnopedie langsam
5629|gymnopedie-2|Gymnopédie Nr. 2|sati|K|3|66|gymnopedie langsam
5630|gymnopedie-3|Gymnopédie Nr. 3|sati|K|3|63|gymnopedie langsam
6213|kleines-vorspiel-satie|Kleines Vorspiel zum Tag|sati|K|2|88|enfantillages pittoresques petit prélude à la journée
6214|wiegenlied-satie|Wiegenlied|sati|K|2|66|enfantillages pittoresques berceuse
3467|arietta|Arietta|grie|K|4|52|lyrische stücke op 12 nr 1 lyric pieces
6242|albumblatt-e-moll|Albumblatt in e-Moll|grie|K|4|96|lyrische stücke op 12 nr 7 album leaf
5909|walzer-as-dur-brahms|Walzer in As-Dur (op. 39 Nr. 15)|brah|K|5|108|waltz a flat major
1560|ungarischer-tanz-5|Ungarischer Tanz Nr. 5 (Thema, leicht)|brah|K|3|132|hungarian dance 5
4292|humoreske|Humoreske|dvor|K|5|66|humoresque op 101 nr 7
5910|sonatine-op36-1-1|Sonatine op. 36 Nr. 1, 1. Satz|clem|K|4|132|sonatina c major allegro
5911|sonatine-op36-1-2|Sonatine op. 36 Nr. 1, 2. Satz|clem|K|4|66|sonatina c major andante
5912|sonatine-op36-1-3|Sonatine op. 36 Nr. 1, 3. Satz|clem|K|4|84|sonatina c major vivace
3905|sonatine-op168-1|Sonatine op. 168 Nr. 1, 1. Satz|diab|K|4|108|sonatina f major moderato cantabile
3741|traeumerei-gurlitt|Träumerei|gurl|K|3|96|dreaming walzer
1853|erholung-2|Kleine Erholung Nr. 2|czer|K|1|100|100 erholungen anfang sehr leicht
253|santa-lucia-czerny|Santa Lucia|czer|K|3|112|air napolitain neapel italien
1995|duvernoy-1|Etüde in C-Dur (op. 176 Nr. 1)|duve|K|2|104|école primaire etude
3837|duvernoy-2|Etüde in C-Dur (op. 176 Nr. 2)|duve|K|2|104|école primaire etude
4429|duvernoy-3|Etüde in C-Dur (op. 176 Nr. 3)|duve|K|2|104|école primaire etude
497|duvernoy-5|Etüde in G-Dur (op. 176 Nr. 5)|duve|K|2|104|école primaire etude
2804|duvernoy-9|Etüde in D-Dur (op. 176 Nr. 9)|duve|K|3|96|école primaire etude
2214|karussell-walzer|Karussell-Walzer|stre|K|2|120|waltz jahrmarkt
6207|goldene-sterne-walzer|Goldene Sterne, Walzer|stre|K|3|138|les étoiles d'or valse waltz
2666|lied-ohne-worte-spindler|Lied ohne Worte|spin|K|2|72|song without words
6225|im-mai|Im Mai|behr|K|1|116|in may frühling
3991|sonatine-c-dur-latour|Sonatine in C-Dur|lato|K|1|108|sonatina c major sehr leicht
3054|allegro-reinagle|Allegro in C-Dur|rein|K|2|104|allegro
2690|gavotte-hook|Gavotte|hook|K|2|108|c-dur
5000|menuett-hook|Menuett|hook|K|1|108|minuet c-dur
1174|sonatine-g-dur-attwood|Sonatine in G-Dur, 1. Satz|attw|K|4|120|sonatina g major allegro
5733|sonatine-op20-1-1|Sonatine op. 20 Nr. 1, 1. Satz|kuhl|K|5|126|sonatina c major allegro
5701|rondo-pleyel|Rondo in C-Dur|pley|K|3|126|c major
5711|siciliano-mueller|Siciliano in a-Moll|muel|K|3|72|a minor
2225|sonatine-a-moll-reinecke|Sonatine in a-Moll|reck|K|4|116|sonatina a minor op 136 nr 4
1674|sonatine-c-dur-wilton|Sonatine in C-Dur|wilt|K|3|84|sonatina c major
6090|menuett-dussek|Menuett in G-Dur|duss|K|3|116|minuet leichte sonate g major
5818|donauwalzer|An der schönen blauen Donau (Thema)|stra|K|3|152|donauwalzer blue danube waltz wien neujahr
4778|habanera|Habanera aus „Carmen“|bize|K|4|66|l'amour est un oiseau rebelle oper
3396|brindisi|Brindisi aus „La Traviata“|verd|K|3|160|libiamo trinklied oper
1145|che-faro|Che farò senza Euridice|gluc|K|4|80|ach ich habe sie verloren orfeo orpheus oper arie
791|can-can|Can-Can|offe|K|1|132|cancan orpheus in der unterwelt höllengalopp
4458|scarborough-fair|Scarborough Fair|trad|G|2|108|england parsley sage rosemary and thyme
1586|il-court-le-furet|Il court, il court, le furet|trad|G|2|108|frankreich kinderlied comptine
1196|a-la-claire-fontaine|À la claire fontaine|trad|G|1|80|frankreich chanson
5012|turkey-in-the-straw|Turkey in the Straw|trad|G|3|104|amerika fiddle
5350|yankee-doodle|Yankee Doodle|trad|G|1|120|amerika usa
2954|clementine|Oh My Darling, Clementine|Percy Montrose|G|2|112|amerika oh my darling
794|oh-susanna|Oh! Susanna|fost|G|2|108|amerika banjo
2887|oh-when-the-saints|Oh, When the Saints Go Marching In|trad|G|2|132|spiritual gospel jazz new orleans
765|row-your-boat|Row, Row, Row Your Boat|trad|Z|2|96|kanon english kinderlied
3063|old-macdonald|Old MacDonald Had a Farm|trad|Z|1|112|bauernhof onkel jörg
3615|daisy-bell|Daisy Bell|Harry Dacre|G|4|165|bicycle built for two fahrrad england walzer
2578|carolan-melodie-18|Melodie Nr. 18|ocar|G|2|96|irland harfe tune irish carolan
1355|king-of-the-fairies|King of the Fairies|trad|G|3|108|irland irish hornpipe elfen
2271|the-butterfly|The Butterfly|trad|G|3|132|irland irish slip jig schmetterling
4485|swallowtail-jig|Swallowtail Jig|trad|G|3|132|irland irish schwalbe
5604|londonderry-air|Danny Boy (Londonderry Air)|trad|G|5|66|irland irish ballade
4644|home-on-the-range|Home on the Range|Daniel E. Kelley|G|3|100|amerika cowboy western
574|waltzing-matilda|Waltzing Matilda|Christina Macpherson|G|3|108|australien banjo paterson
5018|kalinka|Kalinka|Iwan Larionow|G|4|92|russland russisch
4479|funiculi-funicula|Funiculì, Funiculà|Luigi Denza|G|3|126|italien neapel
886|yellow-rose-of-texas|The Yellow Rose of Texas|trad|G|3|92|amerika western
2747|wilhelmus|Wilhelmus|trad|G|2|92|niederlande hymne nationalhymne holland valerius
588|star-spangled-banner|The Star-Spangled Banner|John Stafford Smith|G|3|88|usa amerika hymne nationalhymne
175|o-canada|O Canada|Calixa Lavallée|G|3|92|kanada hymne nationalhymne
1070|hatikva|Hatikva|trad|G|3|76|israel hymne nationalhymne
5921|schwedischer-tanz-1|Schwedischer Tanz in F-Dur|trad|G|3|104|polska folk-dansar schweden volkstanz
5969|schwedischer-tanz-2|Schwedischer Tanz in C-Dur|trad|G|3|100|polska folk-dansar schweden volkstanz
4529|haensel-und-gretel|Hänsel und Gretel|trad|Z|1|112|verliefen sich im wald märchen
3890|summ-summ-summ|Summ, summ, summ|trad|Z|1|112|bienchen summ herum biene
3016|heile-heile-segen|Heile, heile Segen|trad|Z|1|100|heile gänschen trost
4307|wlazl-kotek|Die Katze auf dem Zaun|trad|Z|1|104|wlazł kotek na płotek polen
1059|zie-ginds-komt|Zie ginds komt de stoomboot|trad|W|2|84|sinterklaas nikolaus niederlande im märzen der bauer
2758|morgen-kommt-der-weihnachtsmann|Morgen kommt der Weihnachtsmann|trad|W|1|96|twinkle twinkle little star ah vous dirai-je maman funkel kleiner stern
2961|kommet-ihr-hirten|Kommet, ihr Hirten|trad|W|1|100|nesem vam noviny böhmen
827|schneefloeckchen|Schneeflöckchen, Weißröckchen|trad|W|1|100|winter schnee
4904|lasst-uns-froh|Lasst uns froh und munter sein|trad|W|2|116|nikolaus nikolausabend
1330|suesser-die-glocken|Süßer die Glocken nie klingen|trad|W|3|60|weihnachtszeit
5486|we-wish-you|We Wish You a Merry Christmas|trad|W|2|138|england frohe weihnachten
4788|god-rest-ye|God Rest Ye Merry, Gentlemen|trad|W|2|120|england carol
988|deck-the-halls|Deck the Halls|trad|W|3|126|wales england fa la la
2617|o-holy-night|O Holy Night|Adolphe Adam|W|4|60|cantique de noël minuit chrétiens o heilige nacht
3721|coventry-carol|Coventry Carol|trad|W|2|92|england lully lullay
3696|holly-and-ivy|The Holly and the Ivy|trad|W|3|116|england stechpalme efeu
3975|carol-of-the-bells|Carol of the Bells (Schtschedryk)|Mykola Leontowytsch|W|2|138|ukraine glocken shchedryk
4939|il-est-ne|Il est né, le divin enfant|trad|W|3|108|frankreich noël
2720|lulajze-jezuniu|Lulajże, Jezuniu|trad|W|2|88|polen wiegenlied kolęda
4044|herbei-o-ihr-glaeubigen|Herbei, o ihr Gläubigen|John Francis Wade|W|2|100|adeste fideles o come all ye faithful
`.trim() + '\n' + readFileSync(new URL('bibliothek.txt', import.meta.url), 'utf8').trim()).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [id, slug, title, who, cat, level, bpm, search] = l.split('|'); return { id: /^(m|n:)/.test(id) ? id : +id, slug, title, composer: WHO[who] || who, category: CAT[cat], level: +level, bpm: +bpm, search }; });

// Vorlagen ohne (oder mit falschem) Vorzeichen am Zeilenanfang: [Quinten, Moll]
const KEY = { 765: [1, false], 3016: [1, false], 4458: [2, true], 4680: [1, true] };

// Angaben für Vorlagen im MIDI-Format, siehe fromMidi in tools/midi.mjs
const MIDI = {};

const LICENCE = {
  'cc-zero': ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], publicdomain: ['gemeinfrei', 'https://creativecommons.org/publicdomain/mark/1.0/'],
  'cc-by-2.5': ['CC BY 2.5', 'https://creativecommons.org/licenses/by/2.5/'], 'cc-by-3.0': ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], 'cc-by-4.0': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  'cc-by-sa-3.0-de': ['CC BY-SA 3.0 DE', 'https://creativecommons.org/licenses/by-sa/3.0/de/'],
  'cc-by-sa-2.5': ['CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/'], 'cc-by-sa-3.0': ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'], 'cc-by-sa-4.0': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
};
const SETTER = { 5886: 'Grigor Iliev', 5833: 'Carl Bolstad' }; // in der Sammlung nicht genannt
function creditFor(w) {
  const lic = LICENCE[w.license]; if (!lic) throw new Error('Lizenz unbekannt: ' + w.license);
  if (w.von) return { credit: w.fassung ? `Musik: ${w.von}, ${lic[0]}, ${w.fassung}` : `Notensatz: ${w.von}, ${lic[0]}, angepasst`, by: w.von, url: w.url, lic };
  if (w.source === 'PDMX') return { credit: `Notensatz: PDMX/MuseScore, ${lic[0]}`, by: 'PDMX/MuseScore', url: w.source_url || '', lic };
  if (/piano-midi/i.test(w.source)) return { credit: `Notensatz: Bernd Krueger, piano-midi.de, ${lic[0]}, angepasst`, by: 'Bernd Krueger, piano-midi.de', url: 'http://www.piano-midi.de/', lic };
  if (w.source !== 'Mutopia Project') throw new Error('Quelle nicht vorgesehen: ' + w.source);
  const by = SETTER[w.id] || /by (.+?), published in the Mutopia Project/.exec(w.attribution || '')?.[1], nr = /piece (\d+)/.exec(w.attribution || '')?.[1];
  if (!by || !nr) throw new Error('Notensetzer fehlt: ' + w.attribution);
  return { credit: `Notensatz: ${by}, Mutopia Project Nr. ${nr}, ${lic[0]}, angepasst`, by, url: `https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=${nr}`, lic };
}

/** Manche Vorlagen schreiben beide Hände in ein System. Was eine Hand nicht greifen kann, übernimmt die andere, wenn sie frei ist. */
function share(notes) {
  let moved = 0;
  for (const h of ['r', 'l']) {
    const groups = new Map(); for (const n of notes) if (n.h === h) { const k = n.t.toFixed(3); groups.set(k, [...(groups.get(k) || []), n]); }
    for (const g of groups.values()) {
      g.sort((a, b) => a.m - b.m); if (g.length < 2 || (g.length <= 5 && g.at(-1).m - g[0].m <= 16)) continue;
      const t0 = g[0].t, t1 = Math.max(...g.map((n) => n.t + n.d)), o = h === 'r' ? 'l' : 'r';
      const busy = notes.filter((n) => n.h === o && n.t < t1 - 0.01 && n.t + n.d > t0 + 0.01);
      if (g.some((n) => n.tie) || busy.some((n) => n.t !== t0) || notes.some((n) => n.tie && Math.abs(n.t + n.d - t0) < 0.01)) continue;
      const worst = (i) => Math.max(g[i - 1].m - g[0].m, g.at(-1).m - g[i].m) - (h === 'l' ? i / 100 : 0);
      let cut = 1; for (let i = 2; i < g.length; i++) if (worst(i) < worst(cut)) cut = i;
      const all = [...(h === 'r' ? g.slice(0, cut) : g.slice(cut)), ...busy].map((n) => n.m); if (busy.length && (all.length > 5 || Math.max(...all) - Math.min(...all) > 12)) continue;
      for (const n of h === 'r' ? g.slice(0, cut) : g.slice(cut)) { n.h = o; moved++; }
    }
  }
  return moved;
}
/** Falsch geschriebene Töne (Fes in a-Moll) passend zur Tonart benennen. */
function respell(notes, bars, keys, fifths) {
  let k = 0;
  for (const n of notes) {
    const at = bars.findLastIndex((b) => b <= n.t + 0.001), f = (keys || []).findLast((x) => x[0] <= at)?.[1] ?? fifths, x = /^([A-G])(#*)(b*)/.exec(n.s), q = 'FCGDAEB'.indexOf(x[1]) - 1 + 7 * (x[2].length - x[3].length);
    if (q < f - 5 || q > f + 10) { n.s = spellIn(n.m, f); k++; }
  }
  return k;
}

const [src, dom, mids, flag] = process.argv.slice(2);
if (!src || !dom || !mids) { console.error('Aufruf: node --no-warnings tools/library.mjs <quelle> <xmldom> <midi> [--check]'); process.exit(2); }
const { DOMParser: Base } = createRequire(import.meta.url)(resolve(dom));
class DOMParser extends Base { constructor() { super({ onError() {} }); } }
const db = new DatabaseSync(join(src, 'index.sqlite'), { readOnly: true }), zip = readFileSync(join(src, 'mxl-000.zip'));
const read = db.prepare('select * from works where id=?'), midi = readFileSync(join(mids, 'mid-000.zip')), more = new Map(JSON.parse(readFileSync(join(mids, 'mutneu.json'))).map((o) => [o.k, o]));
const NOTEN = new URL('noten/', import.meta.url), own = JSON.parse(readFileSync(new URL('quellen.json', NOTEN)));
const get = (id) => { const n = typeof id === 'string' && id.startsWith('n:') && own[id.slice(2)]; if (n) return { id, source: 'eigene Datei', license: n.lizenz, ...n }; const o = more.get(id); return o ? { id, source: 'Mutopia Project', license: o.lizenz.toLowerCase().replace(/^cc0.*/, 'cc-zero').replace(/^public domain$/, 'publicdomain'), attribution: `by ${o.von}, published in the Mutopia Project, piece ${o.nr}` } : read.get(id); };
const isMidi = (w) => !w.datei && typeof w.id === 'string' || /piano-midi/i.test(w.source);

const done = [], bad = [], hints = [], seen = new Set();
for (const p of PIECES) {
  if (WEG.includes(p.slug)) continue; if (STUFE[p.slug]) p.level = STUFE[p.slug]; if (SUCHE[p.slug]) p.search = SUCHE[p.slug];
  try {
    if (seen.has(p.slug) || seen.has(p.id)) throw new Error('doppelt in der Liste'); seen.add(p.slug); seen.add(p.id);
    const w = get(p.id); if (!w) throw new Error('nicht in der Datenbank');
    const c = creditFor(w), report = [], old = new URL(`lib-${p.slug}.json`, SONGS);
    if (flag === '--neu' && existsSync(old)) { const song = { ...unpack(JSON.parse(readFileSync(old))), title: p.title, composer: p.composer, category: p.category, level: p.level, bpm: p.bpm, search: p.search }; done.push({ p, w, c, song, x: 0 }); continue; }
    const raw = isMidi(w) ? fromMidi(typeof w.id === 'string' ? readFileSync(w.von ? new URL(w.id.slice(2) + '.mid', NOTEN) : join(mids, 'mid', w.id + '.mid')) : midi.subarray(w.mid_off, w.mid_off + w.mid_len), { report, ...MIDI[p.id] })
      : parseMusicXML(await readMxl(new Uint8Array(w.datei ? readFileSync(new URL(w.datei, NOTEN)) : zip.subarray(w.mxl_off, w.mxl_off + w.mxl_len))), { DOMParser, report, repeats: 'once', id: 'lib-' + p.slug, fingers: false });
    const odd0 = report.filter((x) => /^Takt \d+ ist zu lang/.test(x)), long = raw.times?.some(([, n, d]) => n * 4 / d > 6.5); const tiny = report.filter((x) => { const q = /^Takt \d+ war zu kurz \(([\d.]+) statt ([\d.]+)\)/.exec(x); return q && q[2] - q[1] < 0.02; }); for (const x of tiny) report.splice(report.indexOf(x), 1);
    if (odd0.length || long) { evenBars(raw); hints.push(`${p.id} ${p.title}: Takte geglättet ${odd0.slice(0, 3).join(' ')}`); for (const x of odd0) report.splice(report.indexOf(x), 1); }
    const { bars, sections, notes, times, keys, tempi } = raw; share(notes); twoHands(notes);
    const mode = /-(Dur|Moll)\b/.exec(p.title)?.[1], minor = KEY[p.id]?.[1] ?? (mode ? mode === 'Moll' : raw.minor);
    for (const n of notes) delete n.w; // Liedtexte der Vorlagen sind ungeprüft
    const song = { id: 'lib-' + p.slug, title: p.title, composer: p.composer, category: p.category, level: p.level, fifths: KEY[p.id]?.[0] ?? raw.fifths, minor, time: raw.time, pickup: raw.pickup, bpm: p.bpm, length: raw.length, credit: c.credit, search: p.search, bars, ...(times?.length ? { times } : {}), ...(keys?.length ? { keys } : {}), ...(tempi ? { tempi } : {}), sections, notes };
    const re = respell(notes, bars, keys, song.fifths); if (re) hints.push(`${p.id} ${p.title}: ${re} Töne neu benannt`);
    applyFingering(song); korrigiere(song);
    const err = checkSong(song);
    if (bars.length > 800) err.push(`${bars.length} Takte`);
    const odd = report.filter((x) => /^Takt \d+ (ist zu lang|war zu kurz)/.test(x)); if (odd.some((x) => /zu lang/.test(x)) || odd.length > 2) err.push(odd.slice(0, 3).join(' ')); else if (odd.length) hints.push(`${p.id} ${p.title}: ${odd.join(' ')}`);
    if (report.parts > 1) err.push(`${report.parts} Stimmen`);
    if (notes.some((n) => !n.f)) { const n = notes.find((n) => !n.f); err.push(`Finger fehlen, Takt ${bars.findLastIndex((b) => b <= n.t + 0.001) + 1}: ${notes.filter((o) => o.h === n.h && Math.abs(o.t - n.t) < 0.01).map((o) => o.s).join(' ')}`); };
    if (!notes.some((n) => n.h === 'r') || !notes.some((n) => n.h === 'l')) err.push('eine Hand leer');
    const wide = notes.filter((n) => notes.some((o) => o !== n && o.h === n.h && o.t === n.t && o.m - n.m > 16)).length; if (wide) hints.push(`${p.id} ${p.title}: ${wide}× weiter als eine Dezime`);
    if (err.length) throw new Error(err.slice(0, 4).join('; '));
    done.push({ p, w, c, song, x: difficulty(song) });
  } catch (e) { bad.push(`${p.id} ${p.title} (${p.composer}): ${e.message}`); }
}
const files = done.map(({ song }) => [song.id + '.json', JSON.stringify(pack(song))]);
const size = files.reduce((a, [, s]) => a + Buffer.byteLength(s), 0);
if (flag === '--check') for (const { p, song, x } of done) console.log(`${String(p.id).padStart(5)} L${p.level} ~${x.toFixed(1)} ${String(song.bars.length).padStart(3)}T ${song.fifths}${song.minor ? 'm' : ''} ${song.time.join('/')} ${p.title} | ${p.composer} | ${song.sections.map((s) => s.bar1 - s.bar0).join(' ')}`);
const count = (f) => Object.entries(done.reduce((a, d) => ((a[f(d.song)] = (a[f(d.song)] || 0) + 1), a), {})).map(([k, v]) => `${k}: ${v}`).join(', ');
console.log(`${done.length} Stücke, ${(size / 1e6).toFixed(2)} MB\n${count((s) => s.category)}\nStufen ${count((s) => s.level)}`);
if (hints.length && flag) console.log('Hinweise:\n  ' + hints.join('\n  '));
if (bad.length) console.log('Nicht übernommen:\n  ' + bad.join('\n  '));
if (flag !== '--check') {
  const keep = new Set(files.map(([f]) => f));
  for (const f of readdirSync(SONGS)) if (/^lib-.*\.json$/.test(f) && !keep.has(f)) unlinkSync(new URL(f, SONGS));
  for (const [f, s] of files) writeFileSync(new URL(f, SONGS), s);
  writeFileSync(new URL('library-index.json', SONGS), JSON.stringify(done.map(({ song }) => { const { notes, bars, ...m } = song; return { ...m, bars: bars.length, preview: preview(song) }; })));
  const line = ({ song, w, c }) => `| ${song.title} | ${song.composer} | ${c.by} | [${c.lic[0]}](${c.lic[1]}) | ${/^https?:\/\/[^\s|)]+$/.test(c.url) ? `[Vorlage](${c.url})` : `Nr. ${w.id}`} |`;
  writeFileSync(new URL('LIBRARY-CREDITS.md', SONGS), `# Quellen der Notenbibliothek

Alle Stücke in \`songs/lib-*.json\` stammen aus der Sammlung [partituras-livres](https://github.com/mkanada/partituras-livres) (Release \`dados-v4\`). Darin enthalten:

- **PDMX v9**: Long et al., „PDMX: A Large-Scale Public Domain MusicXML Dataset“, arXiv:2409.10831, Zenodo, DOI 10.5281/zenodo.15571083, CC BY 4.0. Die einzelnen Notensätze sind von den Hochladenden als CC0 oder gemeinfrei gekennzeichnet.
- **Mutopia Project**: https://www.mutopiaproject.org, Notensetzer und Lizenz je Stück unten. Einige Stücke stammen direkt aus dem dortigen Bestand und wurden mit LilyPond in MIDI umgewandelt.
- **piano-midi.de**: Bernd Krueger, http://www.piano-midi.de, CC BY-SA 3.0 DE.

## Was geändert wurde

Die Vorlagen wurden mit \`tools/library.mjs\` umgewandelt: Titel und Tempo neu gesetzt, Fingersätze ergänzt, Notenwerte geglättet, Lernabschnitte eingeteilt, Vorschlagsnoten und Liedtexte weggelassen. Wiederholungen stehen nur einmal in den Noten; ein „D.C. al Fine“ ist ausgeschrieben. „Nr.“ in der letzten Spalte ist die Nummer in \`index.sqlite\` der Sammlung.

Stücke unter CC BY und CC BY-SA sind also Bearbeitungen. Die umgewandelten Dateien der CC-BY-SA-Stücke stehen unter derselben Lizenz wie ihre Vorlage.

## Stücke

| Titel | Komponist | Notensatz | Lizenz | Quelle |
| --- | --- | --- | --- | --- |
${done.map(line).join('\n')}
`);
  console.log('Geschrieben. Jetzt `node tools/songs.mjs` ausführen, damit index.json die Bibliothek enthält.');
}
process.exitCode = bad.length ? 1 : 0;
