// Berichtigungen an den Vorlagen der Notenbibliothek. library.mjs wendet sie beim Bauen an;
// `node tools/korrektur.mjs` bringt vorhandene songs/lib-*.json auf denselben Stand. Mehrfach ausführen schadet nicht.
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { applyFingering, checkSong } from '../js/import.js';
import { pack, unpack, preview, parsePitch } from '../js/music.js';

export const WEG = ['the-butterfly', 'holly-and-ivy', 'komm-lieber-mai']; // Rechte unklar, unklar, eigener Satz vorhanden
export const STUFE = { 'swallowtail-jig': 4 };
export const SUCHE = { 'prelude-h-moll': 'prelude b minor', 'jesu-bleibet-meine-freude': 'jesu joy of man\'s desiring bwv 360 bwv 147 meiner seelen wonne hochzeit' };
// [Takt, Schlag ab 0 in Vierteln, Hand, alt, neu]
const TON = {
  'menuett-g-dur-petzold': [[15, 2, 'l', 'E3', 'D3']],
  schwanensee: [5, 9, 22, 26].flatMap((b) => [[b, 3, 'r', 'F#4', 'G4'], [b, 3, 'l', 'F#3', 'G3'], [b, 3.5, 'l', 'A#3', 'B3']]),
  'fuer-elise-original': [[32, 1.25, 'r', 'E5', 'D5']],
};
const near = (a, b) => Math.abs(a - b) < 0.02;
export function korrigiere(song) {
  const id = song.id.replace(/^lib-/, ''); let n = 0;
  for (const [bar, beat, h, alt, neu] of TON[id] || []) {
    const t = song.bars[bar - 1 + (song.pickup ? 1 : 0)] + beat, x = song.notes.find((o) => o.h === h && near(o.t, t) && o.s === alt); if (x) { x.s = neu; x.m = parsePitch(neu).m; n++; }
  }
  // Gymnopédies: Die Akkorde auf der Zwei gehören der linken Hand, die Melodie der rechten allein
  if (/^gymnopedie/.test(id)) for (const b of song.bars) {
    const g = song.notes.filter((o) => near(o.t, b + 1) && near(o.d, 2) && o.m < 72), r = g.filter((o) => o.h === 'r'), bass = song.notes.some((o) => o.h === 'l' && near(o.t, b));
    if (bass && r.length >= 3) for (const o of r) { o.h = 'l'; n++; }
  }
  // Vier Einzählschläge der Vorlage sind keine Noten: Das Lied beginnt mit seinem Auftakt
  if (id === 'herbei-o-ihr-glaeubigen' && !song.pickup && song.notes.filter((o) => o.t < 7).length === 4) { schiebe(song, -7); song.notes = song.notes.filter((o) => o.t >= 0); song.bars = [0, ...song.bars.filter((t) => t > 0.01)]; song.pickup = 1; n++; }
  // Brindisi: der erste Takt der Einleitung stand als Triole da
  if (id === 'brindisi' && song.pickup === 2) { schiebe(song, 1); for (const o of song.notes) if (o.t < 2.99) { o.t = Math.round((o.t - 1) * 1.5); o.d = 1; } song.bars = [0, ...song.bars.slice(1)]; song.sections[0].from = 0; song.pickup = 0; n++; }
  if (!n) { const was = song.notes.map((o) => o.f).join(''); applyFingering(song); if (song.notes.map((o) => o.f).join('') !== was) n = 1; return n; } // überkreuzte Finger in Griffen
  if (n) { song.notes.sort((a, b) => a.t - b.t || a.m - b.m); for (const o of song.notes) o.f = 0; applyFingering(song); }
  return n;
}
function schiebe(song, k) {
  for (const o of song.notes) o.t += k; song.bars = song.bars.map((t) => t + k); song.length += k;
  for (const s of song.sections) { s.from = Math.max(0, s.from + k); s.to += k; }
  if (k < 0) for (const s of song.sections) { s.bar0 = Math.max(0, s.bar0 - 1); s.bar1--; } // ein Takt weniger
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const D = new URL('../songs/', import.meta.url), at = (f) => new URL(f, D), ix = at('library-index.json'); let list = JSON.parse(readFileSync(ix));
  for (const w of WEG) if (existsSync(at(`lib-${w}.json`))) { const t = list.find((x) => x.id === 'lib-' + w)?.title; unlinkSync(at(`lib-${w}.json`)); const c = at('LIBRARY-CREDITS.md'); writeFileSync(c, readFileSync(c, 'utf8').split('\n').filter((l) => !(t && l.startsWith(`| ${t} |`))).join('\n')); console.log('entfernt: ' + w); }
  list = list.filter((x) => !WEG.includes(x.id.slice(4)));
  for (const m of list) {
    const f = at(m.id + '.json'), s = unpack(JSON.parse(readFileSync(f))), id = m.id.slice(4), n = korrigiere(s); let meta = false;
    if (STUFE[id] && s.level !== STUFE[id]) { s.level = m.level = STUFE[id]; meta = true; } if (SUCHE[id] && s.search !== SUCHE[id]) { s.search = m.search = SUCHE[id]; meta = true; }
    if (n || meta) { const e = checkSong(s); console.log(`${id}: ${n} Änderungen ${e.join('; ')}`); if (e.length) { process.exitCode = 1; continue; } writeFileSync(f, JSON.stringify(pack(s))); const { notes, bars, ...q } = s; Object.assign(m, q, { bars: bars.length, preview: preview(s) }); }
  }
  writeFileSync(ix, JSON.stringify(list));
}
