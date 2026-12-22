// Schreibt songs/erkennung/melodien.json: kurze Fingerabdrücke aller Lieder, damit die App ein Lied am Spiel erkennt
import { readFileSync, writeFileSync } from 'node:fs'; import { unpack } from '../js/music.js'; import { print } from '../js/erkennen.js';
const out = {}; for (const { id } of JSON.parse(readFileSync('songs/index.json', 'utf8'))) out[id] = print(unpack(JSON.parse(readFileSync(`songs/${id}.json`, 'utf8'))));
const s = JSON.stringify(out); writeFileSync('songs/erkennung/melodien.json', s); console.log(Object.keys(out).length, 'Lieder,', Math.round(s.length / 1024), 'KB');
