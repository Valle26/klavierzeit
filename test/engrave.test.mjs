import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { engrave, header } from '../js/engrave.js';
import { unpack, spell } from '../js/music.js';
import { fixtures } from '../tools/preview-engrave.mjs';

const DIR = new URL('../songs/', import.meta.url);
const songs = readdirSync(DIR).filter((f) => f.endsWith('.json') && !/index/.test(f)).slice(0, 80).map((f) => { try { return unpack(JSON.parse(readFileSync(new URL(f, DIR)))); } catch { return null; } }).filter((s) => s?.notes);
const fx = Object.fromEntries(fixtures().map((f) => [f.id, f]));
const mk = (notes, o = {}) => ({ id: 'x', fifths: 0, time: [4, 4], pickup: 0, bpm: 90, length: Math.max(4, ...notes.map((n) => n[0] + n[1])), bars: undefined, sections: [], notes: notes.map(([t, d, m, h = 'r', x = {}]) => ({ t, d, m, h, f: 0, s: spell(m, o.fifths || 0), ...x })), ...o });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const by = (L, k, role) => L[k].filter((g) => g.role === role);

function sane(L, song, label) {
  assert.equal(L.error, undefined, `${label}: ${L.error?.stack}`);
  const count = new Set(L.heads.map((h) => h.n)); song.notes.forEach((n, i) => assert.ok(count.has(i), `${label}: Note ${i} fehlt`));
  const walk = (v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), label + ': NaN'); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(L);
  L.anchors.forEach((a, i, all) => { if (i) assert.ok(a[0] > all[i - 1][0] && a[1] > all[i - 1][1], `${label}: Anker ${i} nicht steigend`); });
  L.measures.forEach((m, i, all) => { if (i) assert.ok(Math.abs(all[i - 1].x + all[i - 1].w - m.x) < 1e-6); });
  for (const h of L.heads) { assert.ok(h.y - L.headRy >= L.top - 0.01 && h.y + L.headRy <= L.bottom + 0.01, `${label}: Kopf außerhalb`); assert.ok(h.x > 0 && h.x < L.width); }
  // Liedsilben berühren einander nie
  const ly = by(L, 'texts', 'lyric').filter((t) => !t.hyphen); for (let i = 1; i < ly.length; i++) assert.ok(ly[i].x > ly[i - 1].x, `${label}: Silben`);
}

test('alle vorhandenen Lieder und Prüfstücke', () => {
  for (const s of [...songs, ...Object.values(fx)]) for (const names of [true, false]) sane(engrave(s, { names }), s, s.id);
});
test('Köpfe verschiedener Zeiten überlappen im selben System nicht', () => {
  for (const s of [...songs, ...Object.values(fx)]) {
    const L = engrave(s); for (const st of [0, 1]) { const H = L.heads.filter((h) => h.staff === st).sort((a, b) => a.t - b.t); let last = null; for (const h of H) { if (last && h.t > last.t + 0.01) assert.ok(h.x - last.x > L.headRx * 2 || Math.abs(h.y - last.y) > 1, `${s.id} t=${h.t}`); if (!last || h.t > last.t || h.x > last.x) last = h; } }
  }
});
test('Notenwerte, Punkte, Überbindung', () => {
  const L = engrave(mk([[0, 1.5, 60], [1.5, 0.5, 62], [2, 2.5, 64], [4.5, 3.5, 65]]));
  assert.deepEqual(L.heads.filter((h) => h.n === 0).map((h) => h.kind), ['quarter']);
  assert.equal(L.heads.filter((h) => h.n === 2).length, 2); assert.ok(L.curves.some((c) => c.ns.length === 1 && c.ns[0] === 2));
  assert.equal(by(L, 'glyphs', 'dot').filter((d) => d.n === 0).length, 1);
  assert.equal(L.heads.filter((h) => h.n === 3).length, 2, '3½ Schläge: Achtel + Halbe mit Punkt');
});
test('Triolen: Ziffer und Balken', () => { const L = engrave(fx.triolen); assert.equal(by(L, 'glyphs', 'tuplet').length, 6); assert.ok(L.beams.length >= 4); });
test('6/8: Balken zu dreien', () => { const L = engrave(fx.sechsachtel); assert.equal(L.beams[0].ns.length, 3); });
test('zwei Stimmen: entgegengesetzte Hälse', () => {
  const s = mk([[0, 1, 76], [1, 1, 77], [0, 2, 72], [2, 2, 74]]), L = engrave(s), st = (n) => L.lines.find((l) => l.role === 'stem' && l.n === n);
  assert.ok(st(0).y2 < st(0).y1); assert.ok(st(2).y2 > st(2).y1);
});
test('Vorzeichen: Tonart, Taktgedächtnis, neue Takte', () => {
  const s = mk([[0, 1, 66], [1, 1, 66], [2, 1, 65], [3, 1, 65], [4, 4, 66]]), acc = (L) => by(L, 'glyphs', 'acc').map((g) => g.n);
  assert.deepEqual(acc(engrave(s)), [0, 2, 4]); assert.deepEqual(acc(engrave({ ...s, fifths: 1 })), [2]);
});
test('Pausen: ganzer Takt mittig, Lücken gefüllt', () => {
  const L = engrave(mk([[0, 1, 60], [2, 2, 60], [4, 4, 60]])), r = by(L, 'glyphs', 'rest');
  assert.equal(r.filter((g) => g.c === '\uE4E3').length, 2); assert.equal(r.filter((g) => g.c === '\uE4E5').length, 1);
  const b = L.measures[0], w = r.find((g) => g.c === '\uE4E3'); assert.ok(Math.abs(w.x + 0.565 - (b.x + b.w / 2)) < 0.01);
});
test('Auftakt und Schlussstrich', () => { const L = engrave(fx.auftakt); assert.ok(L.measures[0].t1 === 1); assert.ok(by(L, 'lines', 'barthick').length); assert.ok(L.measures[0].w < L.measures[1].w); });
test('eingespieltes MIDI wird lesbar', () => {
  const N = []; for (let i = 0; i < 32; i++) N.push([Math.max(0, i * 0.5 + (rnd() - 0.5) * 0.08), 0.5 * (0.75 + rnd() * 0.3), 60 + (i * 5) % 13]);
  const s = mk(N.sort((a, b) => a[0] - b[0]), { length: 16 }), L = engrave(s); sane(L, s, 'midi');
  assert.equal(L.heads.length, 32); assert.equal(by(L, 'glyphs', 'rest').filter((g) => g.y < 5).length, 0); assert.ok(L.heads.every((h) => h.kind === 'quarter'));
});
test('Schlüsselwechsel, wenn eine Hand fremd liegt', () => { assert.equal(engrave(mk([[0, 4, 43], [4, 4, 45]])).clefs[0], 'f'); assert.equal(engrave(mk([[0, 4, 76, 'l'], [4, 4, 79, 'l']])).clefs[1], 'g'); assert.deepEqual(engrave(fx['vier-b']).clefs, ['g', 'f']); });
test('Kopfzeile passt zum Layout', () => {
  const s = fx['drei-kreuze-wechsel'], L = engrave(s), a = header(s, 0), b = header(s, 2);
  assert.equal(a.glyphs.filter((g) => g.role === 'key').length, 6); assert.equal(b.glyphs.filter((g) => g.role === 'key').length, 2); assert.equal(a.bass, L.bass);
  assert.ok(header(mk([[0, 1, 60]]), 0).glyphs.length >= 6, 'ohne vorheriges engrave'); assert.ok(a.glyphs.every((g) => g.x < a.width));
});
test('merkwürdige Eingaben werfen nie', () => {
  for (const s of [undefined, null, {}, { notes: [] }, mk([]), { notes: [[0, 1, 60, 'r', 0, 'Quatsch']], bars: [0] }, { notes: [{ t: NaN, d: -1, m: 60.4 }, { t: 1 }, null], time: ['a', 0], bars: ['x', 3, 1, 1] }, mk([[3.9, 9, 60], [0, 0, 60], [0, 0, 60], [0.001, 4, 60]], { bars: [0, 4, 4.01], length: 2 }), mk([[0, 4, 0], [0, 4, 127, 'l']])]) { const L = engrave(s); assert.equal(L.error, undefined, L.error?.stack); assert.ok(L.width > 0); if (s) header(s, 99); }
  for (let k = 0; k < 400; k++) {
    const g = [0.25, 1 / 3, 0.5, 0.01][k % 4], N = [], M = [[4, 4], [3, 4], [6, 8], [2, 2], [5, 4], [7, 8], [3, 8], [12, 8], [9, 8], [2, 4]][k % 10];
    for (let i = 0; i < 40; i++) N.push([Math.floor(rnd() * 16 / g) * g, Math.max(g, Math.floor(rnd() * 3 / g) * g), 30 + Math.floor(rnd() * 65), rnd() < 0.5 ? 'l' : 'r', rnd() < 0.1 ? { tie: 1 } : rnd() < 0.2 ? { w: 'Lied-' } : {}]);
    N.sort((a, b) => a[0] - b[0] || a[2] - b[2]); const s = mk(N, { time: M, fifths: (k % 15) - 7, pickup: k % 3 ? 0 : 0.5 }); sane(engrave(s), s, 'zufall ' + k);
  }
});
test('schnell: 1500 Töne unter 50 ms', () => {
  const N = []; for (let i = 0; i < 1500; i++) N.push([Math.floor(i / 3) * 0.25, 0.25, 40 + ((i * 7) % 45), i % 3 ? 'r' : 'l', i % 9 === 1 ? { w: 'la' } : {}]);
  const s = mk(N); for (let i = 0; i < 5; i++) engrave(s); let best = 1e9; for (let i = 0; i < 5; i++) { const t = performance.now(); engrave(s); best = Math.min(best, performance.now() - t); }
  assert.ok(best < 50, best + ' ms'); console.log('1500 Töne:', best.toFixed(1), 'ms');
});

test('gerade Töne über Triolen behalten ihren Wert, Quintolen werden als 5 gesetzt', () => {
  const base = { id: 'x', title: 'x', time: [4, 4], fifths: 0, length: 4, pickup: 0 };
  const three = [0, 1, 2, 3].flatMap((b) => [0, 1, 2].map((i) => ({ t: b + i / 3, d: 1 / 3, m: 55 + i * 4, h: 'r' })));
  const A = engrave({ ...base, notes: [...three, { t: 3, d: 0.75, m: 79, h: 'r' }, { t: 3.75, d: 0.25, m: 79, h: 'r' }] });
  assert.equal(A.heads.length, 14); assert.equal(A.glyphs.filter((g) => g.role === 'tuplet').length, 4);
  const B = engrave({ ...base, notes: [...[0, 1, 2, 3, 4].map((i) => ({ t: i / 5, d: 1 / 5, m: 64 + i, h: 'r' })), { t: 1, d: 3, m: 72, h: 'r' }] });
  assert.equal(B.heads.length, 6); assert.deepEqual(B.glyphs.filter((g) => g.role === 'tuplet').map((g) => g.c), [String.fromCodePoint(0xe885)]);
});
