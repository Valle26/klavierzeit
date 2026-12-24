// Kopiert nur das, was die App zum Laufen braucht, nach dist/ (ohne Tests, Werkzeuge, Quellen)
import { createHash } from 'node:crypto';
import { cpSync, rmSync, mkdirSync, readdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { spell } from '../js/music.js';
const D = process.argv[2] || 'dist'; rmSync(D, { recursive: true, force: true }); mkdirSync(D);
for (const f of ['index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'css', 'js', 'fonts', 'samples', 'LIZENZEN.md']) if (existsSync(f)) cpSync(f, `${D}/${f}`, { recursive: true });
// Lieder in Pakete zu etwa 120 KB bündeln
if (D === 'docs') writeFileSync('docs/.nojekyll', '');
mkdirSync(`${D}/songs`); const index = JSON.parse(readFileSync('songs/index.json', 'utf8')); let pack = {}, size = 0, no = 1;
const put = () => { if (size) writeFileSync(`${D}/songs/paket-${no++}.json`, JSON.stringify(pack)); pack = {}; size = 0; };
// Tonnamen, die unpack() selbst findet, müssen nicht mit auf die Reise
const slim = (s) => { for (const n of s.notes) { if (n[5] === spell(n[2], s.fifths)) n[5] = 0; while (n.length > 5 && !n[n.length - 1]) n.pop(); } return JSON.stringify(s); };
for (const m of index) { const s = slim(JSON.parse(readFileSync(`songs/${m.id}.json`, 'utf8'))); if (size + s.length > 120000) put(); pack[m.id] = JSON.parse(s); size += s.length; m.pack = `paket-${no}`; }
cpSync('songs/erkennung', `${D}/songs/erkennung`, { recursive: true }); cpSync('songs/pop.json', `${D}/songs/pop.json`); cpSync('songs/LIBRARY-CREDITS.md', `${D}/songs/QUELLEN.txt`); put(); writeFileSync(`${D}/songs/index.json`, JSON.stringify(index.map(({ sections, credit, ...m }) => m))); // Abschnitte und Quelle stehen beim Lied selbst
// Offline-Vorrat: alles, was die App laden kann, mit einer Fassung aus dem Inhalt
const list = readdirSync(D, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => `${x.parentPath}/${x.name}`.slice(D.length + 1)).filter((f) => !/^(sw\.js|\..*|.*OFL.*)$/.test(f)).sort();
const hash = createHash('sha256'); for (const f of list) hash.update(f).update(readFileSync(`${D}/${f}`)); const sw = readFileSync('tools/sw.js', 'utf8'); hash.update(sw);
const version = hash.digest('hex').slice(0, 12), worker = (v, from) => sw.replace("VERSION = 'entwicklung', FILES = [], FROM = ''", `VERSION = '${v}', FILES = ${JSON.stringify(['./', ...list])}, FROM = '${from}'`);
writeFileSync(`${D}/sw.js`, worker(version, ''));
// GitHub Pages kann den Hauptordner statt docs/ ausliefern: Dann holt sich die App ihren Vorrat ebenfalls aus docs/
if (D === 'docs') { writeFileSync('sw.js', worker(version + '-h', 'docs/')); writeFileSync('.nojekyll', ''); }
const all = readdirSync(D, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()); console.log(all.length, `Dateien in ${D}/`);
