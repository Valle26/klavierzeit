// Notenstich: Song → Notenbild-Layout. Reine Funktion, kein DOM.
// Einheit sp = Notenlinienabstand, y nach unten, Violinsystem y=0..4, Basssystem y=bass..bass+4.
// Intern wird in Ticks gerechnet (48 je Viertel: Achtel 24, Sechzehntel 12, Achteltriole 16).
import { parsePitch, spell } from './music.js';

const Q = 48, STEM = 0.12, BEAM = 0.5, BEAM_STEP = 0.75, LINE = 0.16;
export const LYRIC_SIZE = 1.25, FINGER_SIZE = 1.05; // Schriftgrade in sp, von der Bühne zu verwenden

// ── SMuFL (Bravura): Codepoints und die wenigen nötigen Maße ────────────────────────────────────────────────────
const cp = (x) => String.fromCodePoint(x);
const CLEF = { g: { c: cp(0xe050), y: 3, w: 2.684, top: 38, up: -1.4, dn: 5.65 }, f: { c: cp(0xe062), y: 1, w: 2.736, top: 26, up: -0.05, dn: 3.55 } };
const ACC = { // Breite, Ausdehnung nach oben/unten (für die Kollisionsprüfung etwas knapper als die Bounding Box)
  '-2': { c: cp(0xe264), w: 1.65, u: 1.6, d: 0.62 }, '-1': { c: cp(0xe260), w: 0.904, u: 1.6, d: 0.62 }, 0: { c: cp(0xe261), w: 0.672, u: 1.24, d: 1.24 },
  1: { c: cp(0xe262), w: 0.996, u: 1.24, d: 1.24 }, 2: { c: cp(0xe263), w: 1, u: 0.5, d: 0.5 },
};
const REST = { 192: [cp(0xe4e3), 1.13, 1, 0, 0.55], 96: [cp(0xe4e4), 1.13, 2, 0.57, 0], 48: [cp(0xe4e5), 1.08, 2, 1.5, 1.5], 24: [cp(0xe4e6), 1, 2, 0.7, 1], 12: [cp(0xe4e7), 1.28, 2, 0.72, 2], 6: [cp(0xe4e8), 1.45, 2, 1.7, 2], 3: [cp(0xe4e9), 1.6, 2, 1.7, 3] };
const FLAG = { up: [, [cp(0xe240), -0.04], [cp(0xe242), -0.088], [cp(0xe244), 0.376], [cp(0xe246), 0.376]], dn: [, [cp(0xe241), 0.132], [cp(0xe243), 0.128], [cp(0xe245), -0.448], [cp(0xe247), -0.448]] };
const DOT = cp(0xe1e7), BRACE = cp(0xe000);
const TIME_W = [1.88, 1.336, 1.784, 1.684, 1.88, 1.612, 1.736, 1.764, 1.744, 1.736];
const SHARP_Y = [0, 1.5, -0.5, 1, 2.5, 0.5, 2], FLAT_Y = [2, 0.5, 2.5, 1, 3, 1.5, 3.5]; // Violinschlüssel; Bass +1
const SHARP_L = [3, 0, 4, 1, 5, 2, 6]; // f c g d a e h als Stammton-Nummer

// ── Notenwerte ─────────────────────────────────────────────────────────────────────────────────────────────────
const VAL = new Map();
for (const b of [192, 96, 48, 24, 12, 6, 3]) { VAL.set(b, [b, 0]); if (b > 3) VAL.set(b * 1.5, [b, 1]); if (b > 6 && b < 192) VAL.set(b * 1.75, [b, 2]); }
const GREEDY = [...VAL.keys()].filter((v) => VAL.get(v)[1] < 2).sort((a, b) => b - a);
const FLAGS = { 24: 1, 12: 2, 6: 3, 3: 4 };

function meter(num, den) {
  num = Math.max(1, Math.round(num) || 4); den = [1, 2, 4, 8, 16, 32].includes(den) ? den : 4;
  const unit = 192 / den, len = num * unit, compound = den >= 8 && num % 3 === 0;
  let sizes, beat;
  if (compound) { beat = unit * 3; sizes = [len]; if (num === 12) sizes.push(beat * 2); if (num > 3) sizes.push(beat); sizes.push(unit, unit / 2, unit / 4); }
  else { beat = Math.min(unit, Q); sizes = [len]; if (den === 2) sizes.push(96); if (den === 4 && num % 4 === 0) sizes.push(96); for (let s = beat; s >= 3; s /= 2) if (s < len) sizes.push(s); }
  return { num, den, unit, len, compound, beat, sizes, triple: num === 3 && den === 4, pairs: !compound && (num === 2 || num % 4 === 0) && den <= 4 };
}
const level = (p, M) => { for (let i = 0; i < M.sizes.length; i++) if (p % M.sizes[i] === 0) return i; return M.sizes.length; };
function innerBoundary(p, q, M) { // stärkste Zählzeit echt innerhalb von (p,q): [Stufe, Position]
  for (let i = 0; i < M.sizes.length; i++) {
    const z = M.sizes[i], first = (Math.floor(p / z) + 1) * z;
    if (first < q) { const last = (Math.ceil(q / z) - 1) * z; return [i, level(p, M) <= i ? last : first]; }
  }
  return null;
}
function fits(p, q, M, rest) {
  const L = q - p, v = VAL.get(L); if (!v) return false;
  const b = innerBoundary(p, q, M), diff = b ? level(p, M) - b[0] : 0;
  if (M.compound) {
    if (L > M.beat) return p % M.beat === 0 && L % M.beat === 0 && v[1] < 2;
    if (L === M.beat) return p % M.beat === 0;
    return rest ? diff <= 0 && !v[1] && (L !== M.unit * 2 || p % M.beat === 0) : diff <= 1;
  }
  if (rest) return !v[1] && diff <= 0 && !(M.triple && L > 48);
  return v[1] === 2 ? p % Q === 0 && diff <= 0 : v[1] ? diff <= 1 : diff <= 2;
}
function spellOut(p, q, M, rest, out = []) { // [Anfang, Ende, Grundwert, Punkte]
  if (q - p < 3) return out;
  if (fits(p, q, M, rest)) { const v = VAL.get(q - p); out.push([p, q, v[0], v[1]]); return out; }
  const b = innerBoundary(p, q, M);
  if (b) { spellOut(p, b[1], M, rest, out); spellOut(b[1], q, M, rest, out); return out; }
  for (const g of GREEDY) if (g <= q - p) { const v = VAL.get(g); out.push([p, p + g, v[0], v[1]]); return spellOut(p + g, q, M, rest, out); }
  return out;
}
function spellTuplet(p, q, w, out = []) {
  if (w[2] === 5) { const k = Math.max(1, Math.min(4, Math.round((q - p) / FIVE))); out.push([p, q, k === 4 ? 48 : k > 1 ? 24 : 12, k === 3 ? 1 : 0]); return out; }
  // im Triolenfenster: 3 statt 2
  if (q - p < 2) return out;
  const v = VAL.get((q - p) * 1.5);
  if (v && v[1] < 2) { out.push([p, q, v[0], v[1]]); return out; }
  const third = (w[1] - w[0]) / 3, cut = w[0] + (Math.floor((p - w[0]) / third + 1e-6) + 1) * third;
  if (cut < q && cut > p) { spellTuplet(p, cut, w, out); return spellTuplet(cut, q, w, out); }
  for (const g of GREEDY) if (g / 1.5 <= q - p) { const z = VAL.get(g); out.push([p, p + g / 1.5, z[0], z[1]]); return spellTuplet(p + g / 1.5, q, w, out); }
  return out;
}

// ── Takte ──────────────────────────────────────────────────────────────────────────────────────────────────────
const num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
function makeBars(song, notes) {
  const T = Array.isArray(song.time) ? song.time : [4, 4];
  const times = new Map((song.times || []).filter(Array.isArray).map((x) => [x[0], [x[1], x[2]]])), keys = new Map((song.keys || []).filter(Array.isArray).map((x) => [x[0], x[1]]));
  let M = meter(...(times.get(0) || T)), fifths = clampKey(keys.has(0) ? keys.get(0) : song.fifths);
  let starts = (Array.isArray(song.bars) ? song.bars : []).filter((x) => num(x, -1) >= 0).sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > 0.05);
  let end = 0; for (const n of notes) if (n.t + n.d > end) end = n.t + n.d;
  const length = num(song.length, 0);
  if (!(length > 0 && end < length + 0.3)) end = Math.max(length, Math.min(end, 1e5)); else end = length;
  if (!starts.length) { starts = [0]; const pk = num(song.pickup, 0); if (pk > 0 && pk < M.len / Q) starts.push(pk); }
  else if (starts[0] > 0.05) starts.unshift(0); else starts[0] = 0;
  const bars = [];
  for (let i = 0; i < 20000; i++) {
    const was = M, wasKey = fifths;
    if (i && times.has(i)) M = meter(...times.get(i));
    if (i && keys.has(i)) fifths = clampKey(keys.get(i));
    const t0 = i < starts.length ? starts[i] : bars[i - 1].t1; // hinter dem letzten bekannten Takt geht es in vollen Takten weiter
    if (i >= starts.length && t0 >= end - 0.05) break;
    const full = t0 + M.len / Q;
    let t1 = i + 1 < starts.length ? starts[i + 1] : full;
    if (i + 1 >= starts.length && end > t0 + 0.05 && end < full - 0.02) t1 = end; // verkürzter Schlusstakt
    const k0 = i ? bars[i - 1].k1 : 0, k1 = Math.max(k0 + 6, Math.round(t1 * Q)), len = k1 - k0;
    let off = 0;
    if (len < M.len - 1) { const p = bars[i - 1]; if (!i) off = M.len - len; else if (!p.off && p.k1 - p.k0 + len === M.len) off = p.k1 - p.k0; }
    bars.push({ i, t0, t1, k0, k1, M, fifths, off, newTime: i > 0 && (was.num !== M.num || was.den !== M.den), oldKey: i > 0 && wasKey !== fifths ? wasKey : null });
  }
  return bars;
}
const clampKey = (f) => Math.max(-7, Math.min(7, Math.round(num(f, 0))));
const keyAlter = (letter, f) => (f > 0 ? (SHARP_L.indexOf(letter) < f ? 1 : 0) : 6 - SHARP_L.indexOf(letter) < -f ? -1 : 0);

// ── Quantisieren: saubere Zeiten bleiben, wie sie sind; eingespielte MIDI-Zeiten rasten je Schlag ein ───────────
const FIVE = Q / 5; // Quintole: fünf gleiche Töne im Schlag
const off1 = (p, g) => Math.abs(p - Math.round(p / g) * g);
function chooseGrid(ps, sloppy, compound) {
  const err = (g) => Math.max(...ps.map((p) => off1(p, g)));
  if (!sloppy) { for (const g of compound ? [12, 6, 8, 16] : [12, 16, 6, 8]) if (err(g) <= 1) return g; if (err(3) <= 0.6) return 3; if (err(4) <= 0.6) return 4; if (!compound && ps.length > 3 && err(FIVE) <= 0.6) return FIVE; }
  let best = 12, bc = Infinity;
  for (const [g, pen] of compound ? [[12, 0], [6, 3], [8, 3.5]] : [[12, 0], [16, 1.1], [6, 3], [8, 3.5]]) {
    let c = pen, prev = -99; for (const p of ps) { c += (off1(p, g) ** 2) / 6 / ps.length; if (p - prev > 4.5 && Math.round(p / g) === Math.round(prev / g)) c += 3; prev = p; }
    if (c < bc) { bc = c; best = g; }
  }
  return best;
}
function quantise(notes, bars) {
  const clean = (x) => Math.min(off1(x, 6), off1(x, 8)) < 0.5 || off1(x, FIVE) < 0.05, last = bars[bars.length - 1];
  let cs = 0, ce = 0;
  let b = 0;
  const locate = (t) => { while (b < bars.length - 1 && t >= bars[b].t1 - 1e-4) b++; while (b > 0 && t < bars[b].t0 - 1e-4) b--; return bars[b]; };
  for (const n of notes) { const B = locate(n.t); n.B = B; n.p = Math.max(0, (n.t - B.t0) * Q); const E = locate(n.t + n.d); n.E = E; n.q = (n.t + n.d - E.t0) * Q; if (clean(n.p)) cs++; if (clean(n.q)) ce++; }
  const sloppyS = cs < notes.length * 0.9, sloppyE = ce < notes.length * 0.85;
  for (const h of [0, 1]) {
    const N = notes.filter((n) => n.h === h);
    for (let i = 0; i < N.length;) { // je Schlag ein Raster
      const { B, p } = N[i], w = B.M.compound ? B.M.unit : Q, o = B.off % w, k = Math.floor((p + o + 0.01) / w); let j = i;
      while (j < N.length && N[j].B === B && Math.floor((N[j].p + o + 0.01) / w) === k) j++;
      const rel = k * w - o, g = chooseGrid(N.slice(i, j).map((n) => n.p - rel), sloppyS, B.M.compound);
      for (; i < j; i++) if (g === FIVE) { N[i].s = B.k0 + rel + Math.round((N[i].p - rel) / g) * g; N[i].five = B.k0 + rel + Q; } else N[i].s = Math.min(B.k0 + rel + Math.round((N[i].p - rel) / g) * g, last.k1 - 6);
    }
    N.sort((a, b) => a.s - b.s || a.m - b.m);
    let nx = Infinity;
    for (let i = N.length - 1; i >= 0; i--) {
      const n = N[i]; if (i < N.length - 1 && N[i + 1].s > n.s) nx = N[i + 1].s;
      const e6 = Math.round(n.q / 6) * 6, e8 = Math.round(n.q / 8) * 8, raw = n.E.k0 + n.q;
      let e = n.E.k0 + (Math.abs(e6 - n.q) <= Math.abs(e8 - n.q) + 0.02 ? e6 : e8);
      if (sloppyE) {
        const ioi = nx - n.s, gap = nx - raw;
        if (gap >= 0 ? gap <= Math.max(13, ioi * 0.42) && ioi < 400 : -gap <= Math.max(9, ioi * 0.3)) e = nx;
        else { const free = nx > raw ? nx : Infinity; e = Math.max(n.s + 12, n.E.k0 + Math.round(n.q / 12) * 12); const bar = n.E.k0 + (n.q > (n.E.k1 - n.E.k0) / 2 ? n.E.k1 - n.E.k0 : 0); if (Math.abs(bar - e) <= 14 && bar > n.s) e = bar; e = Math.min(e, free); }
      } else if (nx - e > 0 && nx - e < 6) e = nx;
      if (n.five) e = Math.min(nx, n.five);
      if (e - n.s < 3) e = Math.min(nx, n.s + (sloppyE ? 12 : 6));
      n.e = Math.max(n.s + 3, Math.min(e, last.k1));
    }
  }
  return sloppyE;
}

// ── Akkorde und Stimmen je Hand ────────────────────────────────────────────────────────────────────────────────
// Höchstens zwei Stimmen: darüber hinaus wird der sichtbare Wert der inneren, früheren Töne gekürzt.
function voices(N, loose) {
  const lastOf = new Map(), chords = [];
  for (const n of N) { const o = lastOf.get(n.m); if (o) { if (o.s === n.s) n.e = o.e = Math.max(o.e, n.e); else if (o.e > n.s) o.e = n.s; } lastOf.set(n.m, n); }
  let active = [], comps = [];
  for (let i = 0; i < N.length;) {
    const s = N[i].s; let j = i; while (j < N.length && N[j].s === s) j++;
    const by = new Map(); for (; i < j; i++) { const n = N[i]; if (!by.has(n.e)) by.set(n.e, []); by.get(n.e).push(n); }
    let ends = [...by.keys()].sort((a, b) => a - b);
    const merge = (from, to) => { by.get(to).push(...by.get(from)); by.delete(from); ends = ends.filter((e) => e !== from); };
    if (loose) for (let k = ends.length - 1; k > 0; k--) if ((ends[k] - s) / (ends[k - 1] - s) < 1.6) merge(ends[k - 1], ends[k]);
    while (ends.length > 2) merge(ends[1], ends[0]);
    active = active.filter((c) => c.e > s);
    if (active.length + ends.length > 2) { // zu voll: die am längsten liegende Stimme darf bleiben
      active.sort((a, b) => b.e - a.e || a.s - b.s);
      while (active.length + ends.length > 2 && active.length) active.pop().e = s;
    }
    const fresh = ends.map((e) => ({ s, e, notes: by.get(e), v: 0, comp: -1, par: 0 }));
    for (const c of fresh) { c.notes.sort((a, b) => a.m - b.m || a.step - b.step); c.mid = (c.notes[0].m + c.notes[c.notes.length - 1].m) / 2; }
    const link = (a, b) => { if (a.comp < 0) { a.comp = comps.length; comps.push(0); } b.comp = a.comp; b.par = 1 - a.par; comps[a.comp] += Math.sign((a.mid - b.mid) * (a.par ? -1 : 1)); };
    if (fresh.length === 2) link(fresh[1], fresh[0]); else if (active.length) link(active[0], fresh[0]);
    chords.push(...fresh); active.push(...fresh);
  }
  for (const c of chords) if (c.comp >= 0) c.v = (comps[c.comp] >= 0) === (c.par === 0) ? 1 : 2;
  return chords;
}

// ── Triolenfenster je Hand und Takt ───────────────────────────────────────────────────────────────────────────
function tupletWindows(segs, B) { // segs: [s,e] in Taktposition
  const w = B.M.compound ? B.M.unit : Q, len = B.k1 - B.k0 + B.off, beats = new Map(), out = [];
  const bad = (p) => p % 6 !== 0 && p % 3 !== 0;
  for (const [s, e] of segs) for (const p of [s, e]) if (bad(p)) { const k = Math.floor(p / w); if (!beats.has(k)) beats.set(k, []); beats.get(k).push(p - k * w); }
  if (!beats.size) return out;
  const add = (a, b, n) => { for (const x of out) if (a < x[1] && b > x[0]) { x[0] = Math.min(x[0], a); x[1] = Math.max(x[1], b); return; } out.push([a, b, n]); };
  for (const [k, ps] of beats) {
    const a = k * w;
    if (ps.some((p) => Math.abs(p - Math.round(p)) > 0.05)) { add(a, a + w, 5); continue; }
    if (w === Q && ps.every((p) => p % 16 === 0)) {
      let size = Q; // Viertel- und Halbetriolen laufen über mehrere Schläge
      for (const [s, e] of segs) if (bad(s) && bad(e) && s < a + Q && e > a && Math.floor(s / Q) !== Math.floor(e / Q)) size = Math.max(size, e - s > 32 ? 192 : 96);
      let st = Math.floor(a / size) * size; if (st + size > len || size > B.M.len) { size = Math.min(96, size); st = Math.max(0, Math.min(a, len - size)); }
      if (size > len) { size = Q; st = a; }
      add(st, st + size, 3);
    } else if (w === Q) {
      const lo = ps.some((p) => p < 24), hi = ps.some((p) => p > 24), cross = segs.some(([s, e]) => s < a + 24 && e > a + 24 && (s > a || e < a + Q));
      if (cross && lo && hi) add(a, a + Q, 6); else { if (lo) add(a, a + 24, 3); if (hi) add(a + 24, a + Q, 3); }
    } else add(a, a + w, 3);
  }
  return out;
}
function pieces(s, e, B, wins, rest) { // Taktpositionen → [s,e,Grundwert,Punkte,Fenster?]
  // Liegt ein Ton gerade im Schlag, während die andere Stimme Triolen spielt, behält er seinen gewöhnlichen Wert
  wins = wins.filter((w) => { const p = [s, e].filter((x) => x > w[0] && x < w[1]); return !p.length || p.some((x) => x % 3 !== 0); });
  const cuts = [s];
  for (const w of wins) { const a = Math.max(s, w[0]), b = Math.min(e, w[1]); if (a < b && !(a === w[0] && b === w[1])) { if (a > s) cuts.push(a); if (b < e) cuts.push(b); } }
  cuts.push(e); cuts.sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1]; if (b <= a) continue;
    const w = wins.find((w) => a >= w[0] && b <= w[1] && !(a === w[0] && b === w[1]));
    for (const x of w ? spellTuplet(a, b, w) : spellOut(a, b, B.M, rest)) out.push([...x, w]);
  }
  return out;
}

// ── Textbreiten (geschätzt für eine serifenlose Schrift, in em) ─────────────────────────────────────────────────
const CW = {};
for (const [s, w] of [['iljI.,:;!|\'’', 0.27], ['ft-()r "„“', 0.37], ['sczJ?', 0.5], ['mM', 0.87], ['wW', 0.8], ['ABCDEFGHKLNOPQRSTUVXYZÄÖÜ', 0.68]]) for (const c of s) CW[c] = w;
const textWidth = (s, size) => { let w = 0; for (const c of s) w += CW[c] ?? 0.57; return w * size; };

// ── Schlüssel, Tonart, Taktart ─────────────────────────────────────────────────────────────────────────────────
function keyGlyphs(fifths, x, clefs, bass, t, natural = 0) { // natural>0: so viele Vorzeichen der Art `fifths` auflösen
  const out = [], n = Math.abs(fifths), a = natural ? ACC[0] : ACC[fifths > 0 ? 1 : -1], step = natural ? 0.85 : fifths > 0 ? 1 : 0.92, from = natural ? n - natural : 0;
  for (let i = from; i < n; i++) for (const st of [0, 1]) out.push({ c: a.c, x: x + (i - from) * step, y: (fifths > 0 ? SHARP_Y : FLAT_Y)[i] + (clefs[st] === 'f' ? 1 : 0) + (st ? bass : 0), s: 1, role: 'key', t });
  return [out, n > from ? (n - from - 1) * step + a.w : 0];
}
function timeGlyphs(M, x, bass, t) {
  const width = (n) => [...String(n)].reduce((w, d) => w + TIME_W[d], 0), W = Math.max(width(M.num), width(M.den)), out = [];
  for (const y0 of [0, bass]) for (const [n, y] of [[M.num, 1], [M.den, 3]]) { let gx = x + (W - width(n)) / 2; for (const d of String(n)) { out.push({ c: cp(0xe080 + +d), x: gx, y: y0 + y, s: 1, role: 'time', t }); gx += TIME_W[d]; } }
  return [out, W];
}

const memo = new WeakMap(); // song → { bass, clefs, bars } für header()
export function header(song, barIndex = 0, { time = true, bass } = {}) {
  let c = memo.get(song); if (!c) { engrave(song); c = memo.get(song); }
  const B = c.bars[Math.max(0, Math.min(c.bars.length - 1, barIndex | 0))], bs = bass ?? c.bass, glyphs = [], t = B.t0;
  let x = 0.7;
  c.clefs.forEach((k, i) => glyphs.push({ c: CLEF[k].c, x, y: CLEF[k].y + (i ? bs : 0), s: 1, role: 'clef', t }));
  x += 2.75;
  if (B.fifths) { const [g, w] = keyGlyphs(B.fifths, x + 0.6, c.clefs, bs, t); glyphs.push(...g); x += 0.6 + w; }
  if (time) { const [g, w] = timeGlyphs(B.M, x + 0.9, bs, t); glyphs.push(...g); x += 0.9 + w; }
  return {
    width: x + 0.5, glyphs, bass: bs, // links von x=0: Akkolade; bei x=0: Systemstrich
    brace: { c: BRACE, x: -1.55, y: bs + 4, s: (bs + 4) / 3.99, role: 'brace', t }, lines: [{ x1: 0, y1: 0, x2: 0, y2: bs + 4, w: LINE, role: 'bar', t }],
  };
}

// ── Balkengruppen und Halsrichtung ─────────────────────────────────────────────────────────────────────────────
function beatId(p, M) {
  if (p.win && p.win[1] - p.win[0] > Q) return 1e6 + p.win[0];
  if (M.compound) return Math.floor(p.p / M.beat);
  if (M.den >= 8) { const g = M.unit * 2, k = Math.floor(p.p / g); return M.num % 2 && M.num > 2 ? Math.min(k, (M.num - 3) / 2) : k; }
  return Math.floor(p.p / Q);
}
function beamGroups(S, B) {
  const M = B.M; S.beams = [];
  // Freie Achtel neben einer zweistimmigen Stelle desselben Schlags schließen sich deren Stimme an
  for (let k = 1; k < S.ch.length; k++) { const a = S.ch[k - 1], b = S.ch[k]; if (a.v && !b.v && a.flags && b.flags && a.q === b.p && beatId(a, M) === beatId(b, M)) b.v = a.v; }
  for (let k = S.ch.length - 1; k > 0; k--) { const a = S.ch[k - 1], b = S.ch[k]; if (!a.v && b.v && a.flags && b.flags && a.q === b.p && beatId(a, M) === beatId(b, M)) a.v = b.v; }
  for (const v of [0, 1, 2]) {
    const groups = []; let g = null;
    for (const p of S.ch) if (p.v === v) {
      if (!p.flags) { g = null; continue; }
      const id = beatId(p, M);
      if (g && g.id === id && g.ps[g.ps.length - 1].q === p.p) g.ps.push(p); else groups.push(g = { id, ps: [p] });
    }
    if (M.pairs) for (let i = 0; i + 1 < groups.length; i++) { // vier glatte Achtel einer Takthälfte unter einen Balken
      const a = groups[i], b = groups[i + 1], plain = (x) => x.ps.length === 2 && x.ps.every((p) => p.base === 24 && !p.dots && !p.win);
      if (a.id % 2 === 0 && b.id === a.id + 1 && plain(a) && plain(b)) { const ys = [...a.ps, ...b.ps].flatMap((p) => p.notes.map((k) => k.y)); if (Math.max(...ys) - Math.min(...ys) <= 6) { a.ps.push(...b.ps); groups.splice(i + 1, 1); } }
    }
    for (const x of groups) if (x.ps.length > 1) { x.dir = v ? (v === 1 ? 'up' : 'dn') : stemDir(x.ps); for (const p of x.ps) { p.beam = x; p.dir = x.dir; } S.beams.push(x); }
  }
  for (const p of S.ch) if (!p.dir) p.dir = p.v ? (p.v === 1 ? 'up' : 'dn') : stemDir([p]);
}
function stemDir(ps) { // die am weitesten von der Mittellinie entfernte Note entscheidet, bei Gleichstand die Mehrheit
  let hi = 0, lo = 0, sum = 0, n = 0; for (const p of ps) for (const k of p.notes) { hi = Math.max(hi, 2 - k.y); lo = Math.max(lo, k.y - 2); sum += k.y - 2; n++; }
  return lo > hi || (lo === hi && sum > 0.01 * n) ? 'up' : 'dn';
}

// ── Vorzeichen mit Taktgedächtnis ──────────────────────────────────────────────────────────────────────────────
function accidentals(S, B) {
  const state = new Map(), held = new Set();
  for (const p of S.ch) for (const k of p.notes) {
    const { n } = k, cur = state.has(n.step) ? state.get(n.step) : keyAlter(n.letter, B.fifths);
    if (p.cont || n.from) { if (cur !== n.alter) held.add(n.step); continue; } // herübergebunden: kein neues Zeichen, danach aber eines zur Klarheit
    if (cur !== n.alter || held.has(n.step)) { k.acc = ACC[n.alter]; state.set(n.step, n.alter); held.delete(n.step); }
  }
}

// ── Eine Spalte in einem System: Köpfe, Sekunden, Punkte, Vorzeichen ───────────────────────────────────────────
function layoutColumn(c, h, { rx, ry }) {
  const ps = c.st[h].filter((p) => p.notes), w2 = 2 * rx - STEM;
  let L = 0, R = 0;
  for (const r of c.st[h]) if (r.rest) { const w = REST[r.base][1]; L = Math.max(L, w / 2); R = Math.max(R, w / 2 + (r.dots ? 0.3 + 0.55 * r.dots : 0)); r.dotAt = []; for (let d = 0; d < r.dots; d++) r.dotAt.push([w / 2 + 0.25 + d * 0.6, 1.5]); }
  if (!ps.length) { c.L[h] = L; c.R[h] = R; return; }
  for (const p of ps) {
    const up = p.dir === 'up' || p.kind === 'whole', seq = up ? p.notes : [...p.notes].reverse(); let prev = null, sh = false;
    for (const k of seq) {
      if (prev && prev.n.m === k.n.m) { k.dx = prev.dx; k.dup = true; } else { sh = !!prev && Math.abs(prev.y - k.y) < 0.9 && !sh; k.dx = sh ? (up ? w2 : -w2) : 0; }
      prev = k;
    }
    p.sx = 0;
  }
  ps.sort((a, b) => (a.v || 1.5) - (b.v || 1.5));
  for (let i = 1; i < ps.length; i++) { // zweite Stimme nötigenfalls nach rechts
    const u = ps[0], d = ps[i], uLow = u.notes[0].y, dHigh = d.notes[d.notes.length - 1].y, gap = dHigh - uLow, black = (p) => p.kind === 'quarter';
    if (gap >= 0.9) continue;
    if (gap === 0 && (black(u) === black(d) && (u.kind === d.kind)) && u.dots === d.dots && u.notes[0].n.m === d.notes[d.notes.length - 1].n.m) continue;
    d.sx = gap > 0.4 ? w2 : 2 * rx + 0.22; for (const k of d.notes) k.dx += d.sx;
  }
  const heads = ps.flatMap((p) => p.notes);
  for (const k of heads) { const e = k.y <= -1 || k.y >= 5 ? 0.25 : 0; L = Math.max(L, rx - k.dx + e); R = Math.max(R, rx + k.dx + e); }
  for (const p of ps) p.stemX = p.sx + (p.dir === 'up' ? rx - STEM / 2 : STEM / 2 - rx);
  // Punkte: rechts neben allen Köpfen, stets im Zwischenraum
  const dotX = Math.max(...heads.map((k) => k.dx)) + rx + 0.28, used = new Set(); let dotR = 0;
  for (const p of ps) { p.dotAt = []; if (!p.dots) continue;
    for (const k of [...p.notes].reverse()) {
      if (k.dup) continue;
      const line = Number.isInteger(k.y), tries = line ? (p.v === 2 ? [0.5, -0.5] : [-0.5, 0.5]) : [0, -1, 1], o = tries.find((d) => !used.has(k.y + d)); if (o === undefined) continue;
      used.add(k.y + o); for (let d = 0; d < p.dots; d++) p.dotAt.push([dotX + d * 0.62, k.y + o, k.n.i]); dotR = dotX + p.dots * 0.62;
    } }
  R = Math.max(R, dotR);
  for (const p of ps) if (p.flags && !p.beam && p.dir === 'up') R = Math.max(R, p.stemX + 1.1);
  // Vorzeichen: abwechselnd von oben und unten in möglichst wenige Reihen gepackt
  const acc = heads.filter((k) => k.acc).sort((a, b) => a.y - b.y), order = []; while (acc.length) { order.push(acc.shift()); if (acc.length) order.push(acc.pop()); }
  const put = [];
  for (const k of order) {
    const a = k.acc; let x = -rx - 0.24;
    for (const o of heads) if (o.y - ry < k.y + a.d && o.y + ry > k.y - a.u) x = Math.min(x, o.dx - rx - 0.24 - (o.y <= -1 || o.y >= 5 ? 0.12 : 0));
    x -= a.w;
    for (let moved = true, i = 0; moved && i < 20; i++) { moved = false; for (const b of put) if (k.y - a.u < b.y2 && k.y + a.d > b.y1 && x < b.x2 + 0.1 && x + a.w > b.x1 - 0.1) { x = b.x1 - 0.12 - a.w; moved = true; } }
    k.ax = x; put.push({ x1: x, x2: x + a.w, y1: k.y - a.u, y2: k.y + a.d }); L = Math.max(L, -x);
  }
  c.L[h] = L; c.R[h] = R;
}

// ── Hilfslinien, Hälse, Balken ─────────────────────────────────────────────────────────────────────────────────
function ledgers(p, lines, { rx }, t) {
  const rows = new Map(), add = (y, x, n) => { const r = rows.get(y); if (r) { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); } else rows.set(y, [x, x, n]); };
  for (const k of p.notes) { for (let y = -1; y >= k.y; y--) add(y, k.x, k.n.i); for (let y = 5; y <= k.y; y++) add(y, k.x, k.n.i); }
  for (const [y, [a, b, n]] of rows) lines.push({ x1: a - rx - 0.3, y1: y, x2: b + rx + 0.3, y2: y, w: LINE, role: 'ledger', n, t });
}
function stemLine(p, tip, O, mark) {
  const up = p.dir === 'up', far = p.notes[up ? 0 : p.notes.length - 1], near = p.notes[up ? p.notes.length - 1 : 0], x = p.x + p.stemX;
  p.tip = tip; O.lines.push({ x1: x, y1: far.y, x2: x, y2: tip, w: STEM, role: 'stem', n: near.n.i, ...(p.notes.length > 1 ? { ns: p.notes.map((k) => k.n.i) } : {}), t: p.t });
  mark(x - 0.06, x + 0.06, Math.min(tip, far.y), Math.max(tip, far.y));
}
function drawStem(p, O, G, mark) {
  const up = p.dir === 'up', y = up ? p.notes[p.notes.length - 1].y : 4 - p.notes[0].y; // gespiegelt gerechnet: Hals immer „nach oben“
  let len = p.flags > 2 ? 4.4 : p.flags && p.dots && up ? 4 : 3.5; if (!p.flags && y < 1.5) len = 3;
  const tip = Math.min(y - len, 2), T = up ? tip : 4 - tip;
  stemLine(p, T, O, mark);
  if (p.flags) { const [c, dy] = FLAG[p.dir][p.flags], x = p.x + p.stemX - STEM / 2; O.glyphs.push({ c, x, y: T + dy, s: 1, role: 'flag', n: p.notes[0].n.i, t: p.t }); mark(x, x + 1.1, Math.min(T, T + (up ? 3.2 : -3.2)), Math.max(T, T + (up ? 3.2 : -3.2))); }
}
const SLOPE = [0, 0.25, 0.5, 0.75, 1, 1, 1.25, 1.25], MINSTEM = [0, 3.25, 3.6, 4.35, 5.1];
function drawBeam(g, O, G, mark) {
  const { ps, dir } = g, up = dir === 'up', f = (y) => (up ? y : 4 - y), xs = ps.map((p) => p.x + p.stemX), N = ps.length, x0 = xs[0], dx = xs[N - 1] - x0;
  const ys = ps.map((p) => (up ? p.notes[p.notes.length - 1].y : 4 - p.notes[0].y)), nb = Math.max(...ps.map((p) => p.flags)), a = ys[0], z = ys[N - 1];
  let dy = Math.sign(z - a) * SLOPE[Math.min(7, Math.round(Math.abs(z - a) * 2))];
  for (let i = 1; i < N - 1; i++) if (ys[i] < Math.min(a, z) - 0.01) dy = 0; // innere Note ragt heraus: waagrecht
  if (N > 3 && ys.slice(0, N / 2).join() === ys.slice(N / 2).join()) dy = 0; // wiederholte Figur: waagrecht
  dy = Math.sign(dy) * Math.min(Math.abs(dy), Math.floor(0.15 * dx * 4) / 4);
  const m = dx ? dy / dx : 0; let tip = Math.min(2, 2 - dy); ys.forEach((y, i) => { tip = Math.min(tip, y - MINSTEM[nb] - m * (xs[i] - x0)); });
  let mid = Math.floor((tip + BEAM / 2) * 4 + 1e-6) / 4; if (Math.abs(mid - Math.floor(mid) - 0.5) < 0.01) mid -= 0.25; // Balken sitzt, hängt oder liegt auf der Linie
  tip = mid - BEAM / 2;
  const at = (x) => tip + m * (x - x0), bar = (xa, xb, k, set) => { const o = k * BEAM_STEP, pts = [[xa, f(at(xa) + o)], [xb, f(at(xb) + o)], [xb, f(at(xb) + o + BEAM)], [xa, f(at(xa) + o + BEAM)]]; O.beams.push({ pts, ns: set.flatMap((p) => p.notes.map((q) => q.n.i)), t: ps[0].t }); };
  ps.forEach((p, i) => stemLine(p, f(at(xs[i])), O, mark));
  bar(x0 - STEM / 2, xs[N - 1] + STEM / 2, 0, ps);
  for (let k = 1; k < nb; k++) for (let i = 0; i < N; i++) if (ps[i].flags > k) {
    let j = i; while (j + 1 < N && ps[j + 1].flags > k) j++;
    if (j > i) bar(xs[i] - STEM / 2, xs[j] + STEM / 2, k, ps.slice(i, j + 1));
    else { const right = i === 0 || (i < N - 1 && (ps[i].p / (ps[i].q - ps[i].p)) % 2 === 0), near = right ? xs[i + 1] - xs[i] : xs[i] - xs[i - 1], len = Math.min(1.15, near * 0.5); bar(right ? xs[i] - STEM / 2 : xs[i] - len, right ? xs[i] + len : xs[i] + STEM / 2, k, [ps[i]]); }
    i = j;
  }
  for (let i = 0; i + 1 < N; i++) mark(xs[i], xs[i + 1], Math.min(f(at(xs[i])), f(at(xs[i + 1]))), Math.max(f(at(xs[i])), f(at(xs[i + 1]))));
}

// ── Triolen ────────────────────────────────────────────────────────────────────────────────────────────────────
function drawTuplets(S, O, h, rx, above, below, mark) {
  for (const w of S.wins) {
    const all = S.ch.filter((p) => p.win === w), vs = [...new Set(all.map((p) => p.v))], rests = S.rests.filter((r) => r.win === w);
    for (const v of vs) {
      const els = [...all.filter((p) => p.v === v), ...(vs.length === 1 ? rests : [])].sort((a, b) => a.s - b.s), notes = els.filter((p) => p.notes); if (!notes.length) continue;
      const first = els[0], last = els[els.length - 1], beam = first.beam, one = beam && els.every((p) => p.beam === beam), ups = notes.filter((p) => p.dir === 'up').length;
      const up = one ? beam.dir === 'up' : v ? v === 1 : ups * 2 >= notes.length, s = 0.82, gw = 1.184 * s, gh = 1.5 * s, t = notes[0].t, n = notes[0].notes[0].n.i;
      const a = one ? first.x + first.stemX : first.x - rx, b = one ? last.x + last.stemX : last.x + rx, x = (a + b) / 2;
      let y = up ? Math.min(-0.2, above(h, one ? x - 0.5 : a, one ? x + 0.5 : b) - 0.32) : Math.max(4.2, below(h, one ? x - 0.5 : a, one ? x + 0.5 : b) + 0.32) + gh; // Grundlinie der Ziffer
      if (!one) {
        const l = y - gh / 2, d = up ? 0.55 : -0.55; y = l + gh / 2;
        for (const q of [[a, l + d, a, l], [a, l, x - gw / 2 - 0.3, l], [x + gw / 2 + 0.3, l, b, l], [b, l, b, l + d]]) if (q[2] >= q[0]) O.lines.push({ x1: q[0], y1: q[1], x2: q[2], y2: q[3], w: 0.12, role: 'tuplet', n, t });
        mark(h, a, b, l - 0.1, l + 0.1);
      }
      O.glyphs.push({ c: cp(0xe880 + (w[2] || 3)), x: x - gw / 2, y, s, role: 'tuplet', n, t }); mark(h, x - gw / 2, x + gw / 2, y - gh, y);
    }
  }
}

// ── Oktavierung: nur jenseits der fünften Hilfslinie ───────────────────────────────────────────────────────────
function findOttavas(chords, h) {
  const out = [];
  for (const up of [true, false]) {
    const hot = (c) => c.notes.some((n) => (up ? n.y <= -5 : n.y >= 9)), warm = (c) => c.notes.every((n) => (up ? n.y <= -2 : n.y >= 6)), can = (c) => c.notes.every((n) => (up ? n.y <= 0.5 : n.y >= 3.5));
    for (let i = 0; i < chords.length; i++) if (hot(chords[i]) && can(chords[i])) {
      let a = i, b = i; while (a > 0 && !chords[a - 1].ott && warm(chords[a - 1])) a--; while (b + 1 < chords.length && (warm(chords[b + 1]) || (hot(chords[b + 1]) && can(chords[b + 1])))) b++;
      const set = chords.slice(a, b + 1); for (const c of set) { c.ott = true; for (const n of c.notes) n.y += up ? 3.5 : -3.5; }
      out.push({ h, up, set }); i = b;
    }
  }
  return out;
}
function drawOttava({ h, up, set }, O, above, below, mark) {
  const ps = set.flatMap((c) => c.parts || []); if (!ps.length) return;
  const a = Math.min(...ps.map((p) => p.x)) - 0.8, b = Math.max(...ps.map((p) => p.x)) + 1.1, s = 0.8, t = ps[0].t, n = set[0].notes[0].i;
  const y = up ? above(h, a, b) - 0.4 : below(h, a, b) + 0.4 + 1.5, ly = up ? y - 1.3 : y - 0.1, x0 = a + 3.3 * s;
  O.glyphs.push({ c: cp(up ? 0xe511 : 0xe51c), x: a, y, s, role: 'ottava', n, t });
  for (let x = x0; x < b; x += 1.1) O.lines.push({ x1: x, y1: ly, x2: Math.min(b, x + 0.65), y2: ly, w: 0.12, role: 'ottava', t });
  O.lines.push({ x1: b, y1: ly, x2: b, y2: ly + (up ? 0.8 : -0.8), w: 0.12, role: 'ottava', t }); mark(h, a, b, y - 1.5, y);
}
function* melisma(notes, n) { for (let i = n.at + 1; i < notes.length; i++) { const m = notes[i]; if (m.h !== n.h || m.s <= n.s) continue; if (m.w && !m.from) return; yield m; } }

// ── Hauptfunktion ──────────────────────────────────────────────────────────────────────────────────────────────
export function engrave(song, opts = {}) {
  try { return build(song || {}, opts || {}); } catch (error) {
    // Darf nie den Bildschirm leerreißen: notfalls ein leeres System
    const bars = makeBars({}, []); if (song && typeof song === 'object') memo.set(song, { bass: 11, clefs: ['g', 'f'], bars });
    return { width: 20, bass: 11, top: 0, bottom: 15, measures: [{ i: 0, x: 0, w: 20, t0: 0, t1: 4 }], anchors: [[0, 2], [4, 20]], heads: [], glyphs: [], lines: [], beams: [], curves: [], texts: [], headRx: 0.85, headRy: 0.62, clefs: ['g', 'f'], lyricSize: LYRIC_SIZE, fingerSize: FINGER_SIZE, lyricY: 6.9, error };
  }
}

function build(song, { names = true, fingers = true }) {
  // 1 — Noten einlesen
  const cache = new Map(), notes = [];
  const read = (s, m) => { const k = s + '|' + m; let p = cache.get(k); if (!p) { try { p = parsePitch(s); if (p.m !== m) throw 0; } catch { p = parsePitch(spell(m, song.fifths || 0)); } cache.set(k, p); } return p; };
  (Array.isArray(song.notes) ? song.notes : []).forEach((r, i) => {
    if (!r) return;
    const n = Array.isArray(r) ? { t: r[0], d: r[1], m: r[2], h: r[3], f: r[4], s: r[5], w: r[6], tie: r[7] } : r;
    const m = Math.round(num(n.m, NaN)); if (!(m >= 0 && m <= 127)) return;
    const p = read(n.s, m);
    notes.push({ i, t: Math.max(0, num(n.t, 0)), d: Math.max(0.0625, num(n.d, 0.25)), m, h: n.h === 'l' ? 1 : 0, f: n.f > 0 ? n.f : 0, w: n.w ? String(n.w) : '', tie: !!n.tie, step: p.step, alter: p.alter, letter: ((p.step % 7) + 7) % 7 });
  });
  notes.sort((a, b) => a.t - b.t || a.m - b.m); notes.forEach((n, i) => { n.at = i; });
  const bars = makeBars(song, notes), loose = quantise(notes, bars);

  // 2 — Schlüssel: Die Hand bekommt den anderen, wenn sie fast nur auf Hilfslinien läge
  const clefs = ['g', 'f'].map((own, h) => {
    const other = own === 'g' ? 'f' : 'g', cost = (k) => { let c = 0, n = 0; for (const x of notes) if (x.h === h) { const y = (CLEF[k].top - x.step) / 2; c += Math.max(0, -y, y - 4); n++; } return n ? c / n : 0; };
    const a = cost(own); return a > 1.3 && cost(other) < a * 0.45 ? other : own;
  });

  // 3 — Akkorde, Bindungen, Taktaufteilung
  const prevTied = new Map(), tiePairs = [];
  for (const n of notes) { const k = n.h * 128 + n.m, o = prevTied.get(k); if (o && Math.abs(o.t + o.d - n.t) < 0.06) { n.from = o; tiePairs.push([o, n]); } if (n.tie) prevTied.set(k, n); else prevTied.delete(k); }
  const perBar = bars.map((B) => ({ B, st: [{ ch: [], rests: [], wins: [], tup: [] }, { ch: [], rests: [], wins: [], tup: [] }] }));
  const ottavas = [];
  for (const h of [0, 1]) {
    const chords = voices(notes.filter((n) => n.h === h).sort((a, b) => a.s - b.s || a.m - b.m), loose), top = CLEF[clefs[h]].top;
    for (const c of chords) for (const n of c.notes) n.y = (top - n.step) / 2;
    ottavas.push(...findOttavas(chords, h));
    const segs = bars.map(() => []); let b = 0;
    for (const c of chords) {
      while (b < bars.length - 1 && c.s >= bars[b].k1) b++;
      for (let j = b; j < bars.length && bars[j].k0 < c.e; j++) { const B = bars[j], a = Math.max(c.s, B.k0), e = Math.min(c.e, B.k1); if (e > a) segs[j].push([a - B.k0 + B.off, e - B.k0 + B.off, c]); }
    }
    bars.forEach((B, j) => {
      const S = perBar[j].st[h], list = segs[j], pEnd = B.k1 - B.k0 + B.off;
      S.wins = tupletWindows(list, B);
      for (const [s, e, c] of list) for (const [a, z, base, dots, win] of pieces(s, e, B, S.wins, false)) {
        const k = B.k0 - B.off, p = { h, s: a + k, e: z + k, p: a, q: z, base, dots, win, v: c.v, kind: base >= 192 ? 'whole' : base === 96 ? 'half' : 'quarter', flags: FLAGS[base] || 0, chord: c, cont: a + k > c.s, notes: c.notes.map((n) => ({ n, y: n.y, dx: 0 })) };
        (c.parts ||= []).push(p); S.ch.push(p);
      }
      S.ch.sort((a, b) => a.s - b.s || a.v - b.v);
      let at = B.off; const fill = (a, z) => { if (z - a >= 3) for (const x of pieces(a, z, B, S.wins, true)) S.rests.push({ rest: 1, h, p: x[0], q: x[1], s: x[0] + B.k0 - B.off, e: x[1] + B.k0 - B.off, base: x[2], dots: x[3], win: x[4] }); };
      if (!list.length && !(j === 0 && B.off)) S.full = true;
      else { for (const [s, e] of list.sort((x, y) => x[0] - y[0])) { if (s > at) fill(at, s); at = Math.max(at, e); } fill(at, pEnd); }
      beamGroups(S, B);
      accidentals(S, B);
    });
  }

  // 4 — Köpfe: ohne Namen klassisch, mit Namen größer; bei Terzklängen flacher, damit gestapelte Köpfe sich nicht verdecken
  let thirds = false;
  for (const b of perBar) for (const S of b.st) for (const p of S.ch) for (let i = 1; i < p.notes.length; i++) { const d = p.notes[i - 1].y - p.notes[i].y; if (d > 0.4 && d < 1.1) thirds = true; }
  const rx = names ? 0.85 : 0.64, ry = names ? (thirds ? 0.54 : 0.62) : 0.5, G = { rx, ry };

  // 5 — Spalten und Abstände
  const base = names ? 4.2 : 3.8, measures = [], anchors = [], changes = [];
  let X = 0, lyricRight = -9, anyLyrics = notes.some((n) => n.w && !n.from);
  for (const bar of perBar) {
    const { B, st } = bar, cols = new Map(), col = (s) => { let c = cols.get(s); if (!c) cols.set(s, c = { s, L: [0, 0], R: [0, 0], st: [[], []], lyr: null }); return c; };
    for (const h of [0, 1]) { for (const p of st[h].ch) col(p.s).st[h].push(p); for (const r of st[h].rests) col(r.s).st[h].push(r); }
    if (!cols.size) col(B.k0);
    const C = bar.cols = [...cols.values()].sort((a, b) => a.s - b.s);
    for (const c of C) for (const h of [0, 1]) if (c.st[h].length) {
      layoutColumn(c, h, G);
      for (const p of c.st[h]) if (p.notes && !p.cont) for (const { n } of p.notes) if (n.w && !n.from) {
        const m = /^(.*?)([-–]?)$/s.exec(n.w), str = m[1] || n.w, tail = /[.,;:!?“”"’')]*$/.exec(str)[0], w = textWidth(str, LYRIC_SIZE), sh = textWidth(tail, LYRIC_SIZE) / 2;
        c.lyr = { n, str, hy: !!m[2], w, sh, L: w / 2 - sh, R: w / 2 + sh };
      }
    }
    const x0 = X; let lead = 0;
    if (B.oldKey !== null || B.newTime) {
      bar.change = { x: X + 0.75 }; let x = 0.75;
      if (B.oldKey !== null) { const same = Math.sign(B.oldKey) === Math.sign(B.fifths), nat = same ? Math.max(0, Math.abs(B.oldKey) - Math.abs(B.fifths)) : Math.abs(B.oldKey);
        if (nat) { const [, w] = keyGlyphs(B.oldKey, 0, clefs, 0, 0, nat); bar.change.nat = [x, nat]; x += w + 0.35; }
        if (B.fifths) { const [, w] = keyGlyphs(B.fifths, 0, clefs, 0, 0); bar.change.key = x; x += w; } x += 0.75; }
      if (B.newTime) { bar.change.time = x + 0.1; x += timeGlyphs(B.M, 0, 0, 0)[1] + 0.4; }
      lead = x - 0.2; changes.push(bar);
    }
    // Lücken je Bahn: Violinsystem, Basssystem, Liedtext
    const lanes = [(c) => (c.st[0].length ? [c.L[0], c.R[0], 0.42] : null), (c) => (c.st[1].length ? [c.L[1], c.R[1], 0.42] : null), (c) => (c.lyr ? [c.lyr.L, c.lyr.R, c.lyr.hy ? 0.95 : 0.62] : null)];
    const dur = (k) => (k + 1 < C.length ? C[k + 1].s : B.k1) - C[k].s, ideal = (k) => base * Math.max(0.3, Math.min(8, dur(k) / Q)) ** 0.6;
    const pos = [0]; for (let k = 1; k < C.length; k++) pos[k] = pos[k - 1] + ideal(k - 1);
    let stretch = 1; const needs = [];
    for (const lane of lanes) { let last = -1, le = null; for (let k = 0; k < C.length; k++) { const e = lane(C[k]); if (!e) continue; if (le) { const need = le[1] + le[2] + e[0]; needs.push([last, k, need]); stretch = Math.max(stretch, need / (pos[k] - pos[last])); } last = k; le = e; } }
    stretch = Math.min(1.32, 1 + (stretch - 1) * 0.75); // enge Stellen dehnen den ganzen Takt mit, das hält den Rhythmus ablesbar
    for (let k = 1; k < C.length; k++) pos[k] *= stretch;
    needs.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    for (const [a, b, need] of needs) { const have = pos[b] - pos[a]; if (have < need) { const f = need / have, d = need - have; for (let k = a + 1; k <= b; k++) pos[k] = pos[a] + (pos[k] - pos[a]) * f; for (let k = b + 1; k < C.length; k++) pos[k] += d; } }
    let first = x0 + lead + Math.max(rx + 1.05, Math.max(...C[0].L) + 0.75);
    const fl = C.findIndex((c) => c.lyr); if (fl >= 0) first = Math.max(first, lyricRight + C[fl].lyr.L - pos[fl]);
    C.forEach((c, k) => { c.x = first + pos[k]; });
    const lc = C[C.length - 1], tail = ideal(C.length - 1) * stretch * 0.92, allRest = !st[0].ch.length && !st[1].ch.length && !st[0].rests.length && !st[1].rests.length;
    X = Math.max(lc.x + Math.max(tail, Math.max(...lc.R) + 0.85), x0 + lead + 6); if (allRest) X = x0 + lead + 9;
    for (const c of C) if (c.lyr) lyricRight = c.x + c.lyr.R + (c.lyr.hy ? 0.95 : 0.62);
    if (bar === perBar[perBar.length - 1] && lyricRight > X) X = lyricRight;
    bar.x0 = x0; bar.x1 = X; bar.lead = lead;
    measures.push({ i: B.i, x: x0, w: X - x0, t0: B.t0, t1: B.t1 });
    for (const c of C) { const t = B.t0 + (c.s - B.k0) / Q; if (!anchors.length || t > anchors[anchors.length - 1][0] + 1e-6) anchors.push([round(t), round(c.x)]); }
  }
  const lastBar = bars[bars.length - 1]; X += 0.65; measures[measures.length - 1].w += 0.65;
  if (lastBar.t1 > anchors[anchors.length - 1][0]) anchors.push([lastBar.t1, round(X - 1.2)]);

  // 6 — Zeichnen, jedes System zunächst in eigenen Koordinaten
  const res = 2, bins = Math.ceil(X * res) + 8, sky = [0, 1].map(() => ({ up: new Float64Array(bins).fill(0), dn: new Float64Array(bins).fill(4) }));
  const out = [0, 1].map(() => ({ heads: [], glyphs: [], lines: [], beams: [], curves: [], texts: [] }));
  const range = (x1, x2) => [Math.max(0, Math.floor(Math.min(x1, x2) * res)), Math.min(bins - 1, Math.floor(Math.max(x1, x2) * res))];
  const mark = (h, x1, x2, y1, y2) => { const [a, b] = range(x1, x2), S = sky[h]; for (let i = a; i <= b; i++) { if (y1 < S.up[i]) S.up[i] = y1; if (y2 > S.dn[i]) S.dn[i] = y2; } };
  const above = (h, x1, x2) => { const [a, b] = range(x1, x2); let y = 0; for (let i = a; i <= b; i++) y = Math.min(y, sky[h].up[i]); return y; };
  const below = (h, x1, x2) => { const [a, b] = range(x1, x2); let y = 4; for (let i = a; i <= b; i++) y = Math.max(y, sky[h].dn[i]); return y; };
  const timeOf = (B, s) => round(B.t0 + (s - B.k0) / Q);

  for (const bar of perBar) for (const h of [0, 1]) {
    const S = bar.st[h], O = out[h], { B } = bar;
    if (S.full) { const x = (bar.x0 + bar.lead + bar.x1) / 2, r = REST[192]; O.glyphs.push({ c: r[0], x: x - r[1] / 2, y: r[2], s: 1, role: 'rest', t: B.t0 }); mark(h, x - 0.6, x + 0.6, 1, 1.6); }
    for (const c of bar.cols) for (const p of c.st[h]) {
      p.x = c.x; const t = p.t = timeOf(B, c.s);
      if (p.rest) { const r = REST[p.base]; O.glyphs.push({ c: r[0], x: c.x - r[1] / 2, y: r[2], s: 1, role: 'rest', t }); mark(h, c.x - r[1] / 2, c.x + r[1] / 2, r[2] - r[3], r[2] + r[4]); }
      else for (const k of p.notes) {
        const x = c.x + k.dx;
        k.x = x; O.heads.push({ n: k.n.i, x, y: k.y, kind: p.kind, staff: h, t, ...(p.cont || k.n.from ? { tied: 1 } : {}) });
        mark(h, x - rx, x + rx, k.y - ry, k.y + ry);
        if (k.acc) { O.glyphs.push({ c: k.acc.c, x: c.x + k.ax, y: k.y, s: 1, role: 'acc', n: k.n.i, t }); mark(h, c.x + k.ax, c.x + k.ax + k.acc.w, k.y - k.acc.u, k.y + k.acc.d); }
      }
      for (const [dx, dy, n] of p.dotAt || []) O.glyphs.push({ c: DOT, x: c.x + dx, y: dy, s: 1, role: 'dot', ...(n !== undefined ? { n } : {}), t });
      if (p.notes) ledgers(p, O.lines, G, t);
    }
    for (const g of S.beams) drawBeam(g, O, G, (x1, x2, y1, y2) => mark(h, x1, x2, y1, y2));
    for (const p of S.ch) if (!p.beam && p.kind !== 'whole') drawStem(p, O, G, (x1, x2, y1, y2) => mark(h, x1, x2, y1, y2));
  }

  // Bindebögen: zwischen den Teilen einer Note und zwischen gebundenen Noten
  const tie = (A, a, Z, z) => {
    const h = A.h, i = A.notes.indexOf(a), many = A.notes.length > 1, whole = A.kind === 'whole';
    const up = A.v ? A.v === 1 : many ? i >= A.notes.length / 2 : whole ? a.y <= 2 : A.dir === 'dn', sg = up ? -1 : 1;
    const outer = up ? i === A.notes.length - 1 : i === 0, stemSide = !whole && A.dir === (up ? 'up' : 'dn');
    let x1, x2, y1, y2;
    if (outer && !stemSide) { x1 = a.x + rx * 0.4; x2 = z.x - rx * 0.4; y1 = a.y + sg * (ry + 0.18); y2 = z.y + sg * (ry + 0.18); }
    else { x1 = a.x + rx + 0.16 + A.dots * 0.75; x2 = z.x - rx - 0.16; y1 = a.y + sg * (outer ? 0.35 : 0.2); y2 = z.y + sg * (outer ? 0.35 : 0.2); }
    if (x2 - x1 < 0.8) { const m = (x1 + x2) / 2; x1 = m - 0.4; x2 = m + 0.4; }
    const H = Math.min(1.15, 0.38 + 0.055 * (x2 - x1)), t = A.t;
    out[h].curves.push({ x1, y1, x2, y2, cy: y1 + sg * H, ns: a.n.i === z.n.i ? [a.n.i] : [a.n.i, z.n.i], t }); mark(h, x1, x2, Math.min(y1, y1 + sg * H), Math.max(y1, y1 + sg * H));
  };
  for (const n of notes) n.first = n.lastP = null;
  for (const bar of perBar) for (const S of bar.st) for (const p of S.ch) for (const k of p.notes) { if (k.n.lastP) tie(k.n.lastP[0], k.n.lastP[1], p, k); else k.n.first = [p, k]; k.n.lastP = [p, k]; }
  for (const [a, b] of tiePairs) if (a.lastP && b.first && Math.abs(a.lastP[0].e - b.first[0].s) < 4) tie(...a.lastP, ...b.first);

  // Triolenziffern und -klammern
  for (const bar of perBar) for (const h of [0, 1]) drawTuplets(bar.st[h], out[h], h, rx, above, below, mark);
  // Fingersätze: rechte Hand über, linke Hand unter dem System
  const fs = names ? FINGER_SIZE : 1.36, fw = names ? 0.45 : 0.78; // schmale Köpfe: Hals neben der Ziffer mitzählen
  if (fingers) for (const bar of perBar) for (const h of [0, 1]) for (const c of bar.cols) {
    const ks = c.st[h].filter((p) => p.notes && !p.cont).flatMap((p) => p.notes).filter((k) => k.n.f && !k.n.from).sort((a, b) => (h ? a.y - b.y : b.y - a.y));
    if (!ks.length) continue;
    const x = c.x, cap = fs * 0.72; let y = h ? Math.max(4.55, below(h, x - fw, x + fw) + 0.45) + cap : Math.min(-0.6, above(h, x - fw, x + fw) - 0.42);
    for (const k of ks) { out[h].texts.push({ x, y, str: String(k.n.f), role: 'finger', n: k.n.i, t: c.st[h][0].t }); mark(h, x - 0.4, x + 0.4, y - cap, y); y += (h ? 1 : -1) * (cap + (names ? 0.32 : 0.2)); }
  }
  for (const o of ottavas) drawOttava(o, out[o.h], above, below, mark);

  // 7 — Liedtext und Abstand der Systeme aus den tatsächlichen Umrissen
  const asc = LYRIC_SIZE * 0.74, desc = LYRIC_SIZE * 0.24, L = []; let lyricY = 6.9, bass = 11;
  for (const bar of perBar) for (const c of bar.cols) if (c.lyr) { const x = c.x + c.lyr.sh, w = c.lyr.w / 2; L.push({ ...c.lyr, x, x1: x - w, x2: x + w, col: c, t: timeOf(bar.B, c.s) }); lyricY = Math.max(lyricY, below(0, x - w, x + w) + 0.42 + asc); }
  { const gap = 0.9; for (let i = 0; i < bins; i++) bass = Math.max(bass, sky[0].dn[i] - sky[1].up[i] + gap); for (const l of L) bass = Math.max(bass, lyricY + desc + 0.45 - above(1, l.x1, l.x2)); bass = Math.ceil(bass * 4) / 4; }
  for (const h of [0, 1]) for (const k of ['heads', 'glyphs', 'lines', 'beams', 'curves', 'texts']) for (const o of out[h][k]) o.h = h ? 'l' : 'r'; // welches System: für die Ansicht mit nur einer Hand
  const res0 = out[0], R = { heads: res0.heads, glyphs: res0.glyphs, lines: res0.lines, beams: res0.beams, curves: res0.curves, texts: res0.texts };
  for (let i = 0; i < L.length; i++) {
    const l = L[i], nx = L[i + 1], n = l.n.i, ty = { role: 'lyric', n, t: l.t };
    R.texts.push({ x: l.x, y: lyricY, str: l.str, ...ty });
    if (l.hy && nx) { const a = l.x2, b = nx.x1, k = Math.max(1, Math.round((b - a) / 9)); for (let j = 0; j < k; j++) R.texts.push({ x: a + ((b - a) * (j + 0.5)) / k, y: lyricY, str: '-', ...ty, hyphen: 1 }); }
    else if (!l.hy && nx) { // Melisma: Haltestrich bis zur letzten gesungenen Note
      let end = null, count = 0, e = l.n.e;
      for (const m of melisma(notes, l.n)) { if (m.s > e + 1 || m.s >= nx.n.s) break; e = m.e; end = m; count++; }
      if (end && count <= 12 && end.first) { const x2 = end.first[1].x + rx * 0.8; if (x2 - l.x2 > 0.9) R.lines.push({ x1: l.x2 + 0.25, y1: lyricY - 0.05, x2: Math.min(x2, nx.x1 - 0.5), y2: lyricY - 0.05, w: 0.1, role: 'extender', n, t: l.t }); }
    }
  }
  // Basssystem an seinen Platz schieben
  { const b = out[1]; for (const o of b.heads) o.y += bass; for (const o of b.glyphs) o.y += bass; for (const o of b.texts) o.y += bass; for (const o of b.lines) { o.y1 += bass; o.y2 += bass; } for (const o of b.beams) for (const p of o.pts) p[1] += bass; for (const o of b.curves) { o.y1 += bass; o.y2 += bass; o.cy += bass; } }
  for (const k of ['heads', 'glyphs', 'lines', 'beams', 'curves', 'texts']) { for (const o of out[1][k]) R[k].push(o); }

  // Taktstriche; mit Liedtext bleiben sie zwischen den Systemen offen, damit keine Silbe durchgestrichen wird
  const span = anyLyrics ? [[0, 4], [bass, bass + 4]] : [[0, bass + 4]];
  const barline = (x, w, role, t) => { for (const [y1, y2] of span) R.lines.push({ x1: x, y1, x2: x, y2, w, role, t }); };
  perBar.forEach((bar, i) => {
    const t = bar.B.t1;
    if (i === perBar.length - 1) { barline(X - 0.25, 0.5, 'barthick', t); barline(X - 0.98, LINE, 'bar', t); }
    else { barline(bar.x1, LINE, 'bar', t); if (perBar[i + 1].B.oldKey !== null) barline(bar.x1 - 0.45, LINE, 'bar', t); }
  });
  for (const { B, change, x0 } of changes) {
    if (change.nat) R.glyphs.push(...keyGlyphs(B.oldKey, x0 + change.nat[0], clefs, bass, B.t0, change.nat[1])[0]);
    if (change.key !== undefined) R.glyphs.push(...keyGlyphs(B.fifths, x0 + change.key, clefs, bass, B.t0)[0]);
    if (change.time !== undefined) R.glyphs.push(...timeGlyphs(B.M, x0 + change.time, bass, B.t0)[0]);
  }
  let top = Math.min(CLEF[clefs[0]].up, 0), bottom = bass + Math.max(4, CLEF[clefs[1]].dn);
  for (let i = 0; i < bins; i++) { top = Math.min(top, sky[0].up[i]); bottom = Math.max(bottom, bass + sky[1].dn[i]); }
  for (const k of ['heads', 'glyphs', 'lines', 'beams', 'curves', 'texts']) R[k].sort((a, b) => a.t - b.t);
  memo.set(song, { bass, clefs, bars });
  return { width: X, bass, top: round(top - 0.1), bottom: round(bottom + 0.1), measures, anchors, ...R, headRx: rx, headRy: ry, clefs, lyricSize: LYRIC_SIZE, fingerSize: names ? FINGER_SIZE : 1.36, lyricY };
}
const round = (x) => Math.round(x * 1e4) / 1e4;
