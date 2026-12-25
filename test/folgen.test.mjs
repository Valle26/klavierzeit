import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { unpack, struck } from '../js/music.js'; import { createFollower, gaps } from '../js/folgen.js';
const dir = new URL('../songs/', import.meta.url), load = (id) => unpack(JSON.parse(fs.readFileSync(new URL(id + '.json', dir))));
const IDS = JSON.parse(fs.readFileSync(new URL('index.json', dir))).map((s) => s.id);
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// spielt die Töne der Reihe nach im Rhythmus; liefert, wie weit die Anzeige daneben lag
function play(song, f, list, { ms = 300, now = 1000 } = {}) {
  let t = now, prev = null; const off = []; for (const [m, at] of list) { t += prev === null || at === null ? ms / 4 : Math.max(8, (at - prev) * ms * 2.2); if (at !== null) prev = at; f.tick(t); f.noteOn(m, t); if (at !== null) off.push(f.pos - at); } f.tick(t + 10); f.end = t; return off;
}
const all = (s) => struck(s).sort((a, b) => a.t - b.t || a.m - b.m).map((n) => [n.m, n.t]);

test('sauber gespielt: jeder Ton gefunden, am Ende fertig', () => {
  for (let i = 0; i < IDS.length; i += 23) { const s = load(IDS[i]), f = createFollower({ song: s }); f.start(0); play(s, f, all(s)); f.tick(f.end + 2000); f.tick(f.end + 2010); assert.ok(f.stats.accuracy > 0.97, IDS[i] + ' ' + f.stats.accuracy); assert.equal(f.state, 'done', IDS[i]); }
});
test('überhörte, falsche und doppelte Töne: die Stelle bleibt richtig', () => {
  let bad = 0, n = 0; for (let i = 5; i < IDS.length; i += 23) {
    const s = load(IDS[i]), r = rng(i), f = createFollower({ song: s }), L = []; for (const [m, t] of all(s)) { if (r() < 0.08) continue; if (r() < 0.05) L.push([m + (r() < 0.5 ? 1 : -2), null]); L.push([m, t]); if (r() < 0.03) L.push([m, null]); }
    f.start(0); const bar = (s.time[0] * 4) / s.time[1]; for (const d of play(s, f, L)) { n++; if (Math.abs(d) > bar) bad++; }
  }
  assert.ok(bad / n < 0.01, `${bad} von ${n}`);
});
test('zurückgehen und eine Stelle wiederholen', () => {
  const s = load('ode-an-die-freude'), A = all(s), k = s.bars[4], f = createFollower({ song: s }); f.start(0);
  play(s, f, A.filter(([, t]) => t < s.bars[7])); const off = play(s, f, A.filter(([, t]) => t >= k), { now: 60000 }); assert.ok(Math.abs(off.at(-1)) < 4.01); f.tick(f.end + 2000); f.tick(f.end + 2001); assert.equal(f.state, 'done');
});
test('Tippen auf einen Takt: ab dort geht es weiter', () => {
  const s = load('ode-an-die-freude'), f = createFollower({ song: s }); f.start(0); f.seek(s.bars[6], 10); assert.equal(f.pos, all(s).find(([, t]) => t >= s.bars[6])[1]); const off = play(s, f, all(s).filter(([, t]) => t >= s.bars[6])); assert.ok(off.every((d) => Math.abs(d) < 4.01));
});
test('Geplauder am Klavier bringt die Seite nicht durcheinander', () => {
  const s = load('ode-an-die-freude'), f = createFollower({ song: s }), r = rng(3); f.start(0); play(s, f, all(s).slice(0, 10)); const p = f.pos; let t = 9000; for (let i = 0; i < 12; i++) f.noteOn(85 + Math.floor(r() * 10), t += 200); assert.equal(f.pos, p);
});
test('Takte mit Lücken werden genannt', () => {
  const s = load('ode-an-die-freude'), f = createFollower({ song: s }); f.start(0); play(s, f, all(s).filter(([, t]) => t < s.bars[3] || t >= s.bars[4])); assert.deepEqual(gaps(s, f.open).map((g) => g.i), [3]);
});
