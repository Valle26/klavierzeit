// MIDI aus Notensatz (piano-midi.de, Mutopia) → Liedform der App. Anders als parseMidi in js/import.js für freie
// Aufnahmen bleibt hier jeder Ton stehen; es wird nur auf Notenwerte gerundet, Wiederholtes gestrichen, gebunden.
import { spellIn, splitSections, guessKey } from '../js/import.js';
const near = (a, b, e = 0.02) => Math.abs(a - b) < e, r3 = (x) => Math.round(x * 1e4) / 1e4;

function read(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), ppq = v.getUint16(12), g = { tempos: [], sigs: [], keys: [], tracks: [] }; let p = 8 + v.getUint32(4);
  while (p + 8 <= b.length) {
    const id = String.fromCharCode(...b.subarray(p, p + 4)), end = Math.min(b.length, p + 8 + v.getUint32(p + 4)); p += 8;
    if (id === 'MTrk') {
      let t = 0, run = 0, name = ''; const on = new Map(), notes = [], vlq = () => { let x = 0, c; do { c = b[p++] ?? 0; x = (x << 7) | (c & 127); } while (c & 128); return x; };
      while (p < end) {
        t += vlq(); let st = b[p]; if (st & 128) { p++; if (st < 0xf0) run = st; } else st = run; const q = t / ppq;
        if (st === 0xff) {
          const ty = b[p++], len = vlq(), d = b.subarray(p, p + len); p += len;
          if (ty === 0x51) g.tempos.push({ t: q, bpm: 6e7 / ((d[0] << 16) | (d[1] << 8) | d[2]) }); else if (ty === 0x58) g.sigs.push({ t: q, n: d[0], d: 2 ** d[1] });
          else if (ty === 0x59) g.keys.push({ t: q, f: d[0] > 127 ? d[0] - 256 : d[0], minor: d[1] === 1 }); else if (ty === 3 && !name) name = new TextDecoder('latin1').decode(d).trim(); else if (ty === 0x2f) break;
        } else if (st === 0xf0 || st === 0xf7) { const l = vlq(); p += l; } else {
          const kind = st >> 4, ch = st & 15, a = b[p++], c = kind === 12 || kind === 13 ? 0 : b[p++], k = ch * 128 + a;
          if (kind === 9 && c > 0) { if (!on.has(k)) on.set(k, []); on.get(k).push(q); } else if (kind === 8 || kind === 9) { const s = (on.get(k) || []).shift(); if (s !== undefined && a >= 21 && a <= 108) notes.push({ t: s, e: q, m: a }); }
        }
      }
      if (notes.length) g.tracks.push({ name, notes });
    }
    p = end;
  }
  return g;
}

// Einsätze: je Viertel das gröbste Raster, auf dem alle Töne liegen
const GRIDS = [1, 2, 4, 3, 8, 6, 5, 12, 10, 16, 24];
function snapOnsets(notes) {
  const by = new Map(); for (const n of notes) { const k = Math.floor(n.t + 0.02); if (!by.has(k)) by.set(k, []); by.get(k).push(n); }
  for (const [k, x] of by) {
    const g = GRIDS.find((g) => x.every((n) => near((n.t - k) * g, Math.round((n.t - k) * g), Math.min(0.12, g * 0.012 + 0.004))));
    for (const n of x) { n.raw = n.t; if (g) { n.t = k + Math.round((n.t - k) * g) / g; continue; } let best = 9; for (const q of [8, 12, 5, 24, 48]) { const y = k + Math.round((n.raw - k) * q) / q; if (Math.abs(y - n.raw) < best - 0.004) { best = Math.abs(y - n.raw); n.t = y; } } }
  }
}
// Dauern: bis zum nächsten Einsatz derselben Hand, wenn es ungefähr passt (Artikulation), sonst der nächste glatte Wert
const NICE = [0.125, 1 / 6, 0.25, 1 / 3, 0.375, 0.5, 2 / 3, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
function tidy(notes) {
  const out = [];
  for (const h of ['r', 'l']) {
    const seen = new Map(), mine = []; for (const n of notes.filter((n) => n.h === h).sort((a, b) => a.t - b.t || a.m - b.m)) { const k = n.m + ':' + n.t.toFixed(3), o = seen.get(k); if (o) o.e = Math.max(o.e, n.e); else { seen.set(k, n); mine.push(n); } }
    const on = [...new Set(mine.map((n) => n.t))], pos = new Map(on.map((t, i) => [t, i])), same = new Map();
    for (let i = mine.length - 1; i >= 0; i--) {
      const n = mine[i], len = n.e - n.raw, ix = pos.get(n.t), next = on[ix + 1]; let d = 0;
      for (let j = ix + 1; j < on.length && on[j] - n.t <= len * 1.75 + 0.03; j++) { const gap = on[j] - n.t; if (Math.abs(gap - len) <= Math.max(0.05, gap * 0.42) && (!d || Math.abs(gap - len) < Math.abs(d - len))) d = gap; }
      if (!d) { d = NICE.reduce((a, x) => (Math.abs(x - len * 1.05) < Math.abs(a - len * 1.05) ? x : a)); if (next !== undefined && d > next - n.t && len < next - n.t) d = next - n.t; }
      // Kurz angeschlagene Töne: der Wert reicht bis zum nächsten Einsatz oder Halbschlag, sonst zerfällt das Notenbild in Pausen
      if (next !== undefined && next - n.t <= 0.51 && d < next - n.t && len >= (next - n.t) * 0.2) d = next - n.t;
      else if (d < 0.5) { const third = !near(n.t * 4, Math.round(n.t * 4), 0.05) && near(n.t * 3, Math.round(n.t * 3), 0.05), u = third ? 1 / 3 : 0.5, e = (Math.floor(n.t / u + 0.05) + 1) * u; if (e - n.t > d && len >= (e - n.t) * 0.2 && (next === undefined || e <= next + 0.01)) d = e - n.t; }
      const s = same.get(n.m); if (s !== undefined && n.t + d > s) d = s - n.t; same.set(n.m, n.t); n.d = d; out.push(n);
    }
  }
  // Ein Akkord, dessen Töne nur knapp verschieden enden, ist ein Akkord
  const g = new Map(); for (const n of out) { const k = n.h + n.t.toFixed(3); g.set(k, [...(g.get(k) || []), n]); }
  for (const x of g.values()) { const mx = Math.max(...x.map((n) => n.d)), mn = Math.min(...x.map((n) => n.d)); if (mx !== mn && mx - mn <= 0.26 && mx <= 1) x.forEach((n) => (n.d = mx)); }
  return out;
}
/** Große Akkorde, die im Notenbild in einem System stehen: auf beide Hände verteilen, höchstens fünf Töne je Hand */
export function twoHands(notes) {
  const chain = (n) => { // alle durch Bindebögen verbundenen Teile eines Tons
    const out = [n]; let a = n; while ((a = notes.find((o) => o.tie && o.h === n.h && o.m === n.m && near(o.t + o.d, a.t)))) out.push(a);
    a = n; while (a.tie && (a = notes.find((o) => o.h === n.h && o.m === n.m && near(o.t, a.t + a.d) && !out.includes(o)))) out.push(a); return out;
  };
  for (let round = 0; round < 3; round++) {
    const g = new Map(); for (const n of notes) { const k = n.t.toFixed(3); g.set(k, [...(g.get(k) || []), n]); } let moved = 0;
    for (const x of g.values()) {
      if (!['r', 'l'].some((h) => x.filter((n) => n.h === h).length > 5)) continue; moved++;
      x.sort((a, b) => a.m - b.m); const drop = (i) => { for (const o of chain(x[i])) if (notes.includes(o)) notes.splice(notes.indexOf(o), 1); x.splice(i, 1); };
      for (let i = x.length - 1; i > 0; i--) if (x[i].m === x[i - 1].m) drop(i);
      for (let i = x.length - 2; x.length > 10 && i > 0; i--) if (x.some((n) => n !== x[i] && (n.m - x[i].m) % 12 === 0)) drop(i);
      let cut = 0, best = 1e9; for (let i = Math.max(1, x.length - 5); i <= Math.min(5, x.length - 1); i++) { const w = Math.max(x[i - 1].m - x[0].m, x.at(-1).m - x[i].m); if (w < best) { best = w; cut = i; } }
      x.forEach((n, i) => { const h = i < cut ? 'l' : 'r'; if (n.h !== h) for (const o of chain(n)) o.h = h; });
    }
    if (!moved) break;
  }
}
/** Takte, die nicht zur Taktart passen: winzige Abweichungen glätten, überlange (Kadenzen) in gewöhnliche Takte teilen, sonst die Taktart dort nennen */
export function evenBars(s) {
  const T = [[0, ...s.time], ...(s.times || [])], bars = [], times = [], notes = [], KEYS = (s.keys || []).map((k) => [...k]), old = [...s.bars, s.length], map = []; let t = 0, sig = s.time.join();
  const mark = (n, d) => { if (`${n},${d}` !== sig) { sig = `${n},${d}`; times.push([bars.length, n, d]); } };
  for (let i = 0; i < s.bars.length; i++) {
    const [, n, d] = T.findLast((x) => x[0] <= i), full = n * 4 / d, L = old[i + 1] - old[i], end = i === s.bars.length - 1; map.push(bars.length);
    let parts, len = L;
    if (near(L, full) || (i === 0 && s.pickup) || (end && L < full)) { parts = [L]; mark(n, d); bars.push(t); } else {
      const u = [4, 8, 16, 32].find((u) => near(L * u / 4, Math.round(L * u / 4), 0.02)) || (Math.abs(L - full) < 0.1 ? 0 : 16); len = u ? Math.round(L * u / 4) * 4 / u : full; parts = []; let left = len;
      while (left > full * 1.5 + 0.01) { parts.push(full); left -= full; } if (left > 0.01) parts.push(left);
      let p = t; for (const x of parts) { if (near(x, full)) mark(n, d); else { const q = [4, 8, 16, 32].find((q) => near(x * q / 4, Math.round(x * q / 4), 0.01)); mark(Math.round(x * q / 4), q); } bars.push(p); p += x; }
    }
    const f = len / L; for (const o of s.notes) if (o.t >= old[i] - 1e-4 && o.t < old[i + 1] - 1e-4) {
      let a = t + (o.t - old[i]) * f, z = Math.min(t + len, a + o.d * f), e = t; const cut = []; for (const x of parts) { e += x; if (a < e - 0.01) { cut.push([a, Math.min(z, e)]); if (z <= e + 0.01) break; a = e; } }
      cut.forEach(([a, z], k) => notes.push({ ...o, t: r3(a), d: r3(z - a), ...(k < cut.length - 1 ? { tie: 1 } : {}) }));
    }
    t += len;
  }
  for (const k of KEYS) k[0] = map[k[0]] ?? k[0];
  Object.assign(s, { bars: bars.map(r3), length: r3(t), notes: notes.sort((a, b) => a.t - b.t || a.m - b.m || (a.h < b.h ? -1 : 1)), times, keys: KEYS }); s.sections = splitSections(s); return s;
}
/** Direkt wiederholte Teile ab 8 Takten nur einmal; erste Schlüsse entfallen. Verändert notes und bars, meldet die gestrichenen Takte. */
function foldRepeats(notes, bars, marks) {
  let cut = 0;
  for (let round = 0; round < 12; round++) {
    const N = bars.length, set = bars.map(() => new Set()); let b = 0; notes.sort((a, z) => a.t - z.t);
    for (const n of notes) { while (b < N - 1 && n.t >= bars[b + 1].t - 0.01) b++; set[b].add(n.h + n.m + '@' + Math.round((n.t - bars[b].t) * 12)); }
    const like = (x, y) => { if (!near(bars[x].len, bars[y].len) || !set[x].size !== !set[y].size) return false; if (!set[x].size) return true; let c = 0; for (const k of set[x]) if (set[y].has(k)) c++; return c >= 0.9 * Math.max(set[x].size, set[y].size); };
    let hit = null;
    for (let L = N >> 1; L >= 8 && !hit; L--) for (let i = 0; i + L < N; i++) { let j = i; while (j + L < N && like(j, j + L)) j++; if (j - i >= Math.max(7, L - 2)) { hit = [i + ((j - i) >> 1), L]; break; } i = j; }
    if (!hit) break;
    const [c, L] = hit, a = bars[c].t, z = bars[c + L].t, w = z - a; cut += L;
    for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i]; if (n.t >= a - 0.01 && n.t < z - 0.01) notes.splice(i, 1); else if (n.t < a && n.t + n.d > a + 0.02) n.d = a - n.t; else if (n.t >= z - 0.01) n.t -= w; }
    bars.splice(c, L); for (let i = c; i < bars.length; i++) bars[i].t -= w;
    for (const m of marks) if (m.t >= z - 0.01) m.t -= w; else if (m.t > a) m.t = a;
  }
  return cut;
}
/** Teile mit deutlich anderem Tempo (Grave, Largo, Coda): [Zeit, Tempo im Verhältnis zum Haupttempo]. Kleine Schwankungen zählen nicht. */
function tempoParts(tempos, bars, length, main) {
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const per = bars.map((b, i) => { const end = bars[i + 1]?.t ?? length; let ms = 0; for (let k = 0; k < tempos.length; k++) { const a = k ? Math.max(b.t, tempos[k].t) : b.t, z = Math.min(end, tempos[k + 1]?.t ?? end); if (z > a) ms += (z - a) / tempos[k].bpm; } return ms ? (end - b.t) / ms : main; });
  const flat = per.map((x, i) => med(per.slice(Math.max(0, i - 1), i + 2))), far = (a, b) => Math.abs(Math.log(a / b)) > 0.3, parts = [];
  for (let i = 0; i < per.length;) { let j = i + 1; const m = () => med(flat.slice(i, j)); while (j < per.length && !(far(flat[j], m()) && (j + 1 >= per.length || far(flat[j + 1], m())))) j++; parts.push({ i, n: j - i, x: per.slice(i, j) }); i = j; }
  const out = []; for (const q of parts) { const f = med(q.x) / main, o = out.at(-1); if (o && (q.n < 2 || !far(o.f, f))) continue; out.push({ t: bars[q.i].t, f }); }
  return out.length > 24 ? [] : out.map((o) => [r3(o.t), Math.abs(o.f - 1) < 0.13 ? 1 : Math.round(o.f * 100) / 100]);
}
/** fifths, minor: Tonart, falls die Vorlage keine oder eine falsche nennt */
export function fromMidi(buf, { fifths, minor, report = [] } = {}) {
  const M = read(new Uint8Array(buf)), avg = (x) => x.notes.reduce((a, n) => a + n.m, 0) / x.notes.length;
  const L = M.tracks.filter((x) => /left|\blh\b|bass|down|lower|unten|links|gauche/i.test(x.name)), R = M.tracks.filter((x) => !L.includes(x)); let pair;
  if (L.length && R.length) pair = [R, L]; else { const s = [...M.tracks].sort((a, b) => avg(b) - avg(a)); if (s.length < 2) throw new Error('nur eine Spur'); pair = s.length === 2 ? [[s[0]], [s[1]]] : [s.filter((x) => avg(x) >= 60), s.filter((x) => avg(x) < 60)]; if (s.length > 2) report.push(s.length + ' Spuren'); }
  let notes = []; pair.forEach((ts, i) => ts.forEach((x) => x.notes.forEach((n) => notes.push({ ...n, h: i ? 'l' : 'r' }))));
  snapOnsets(notes); notes = tidy(notes); twoHands(notes);
  const sigs = []; for (const s of M.sigs.sort((a, b) => a.t - b.t)) { if (sigs.length && near(sigs.at(-1).t, s.t)) sigs.pop(); const o = sigs.at(-1), w = o && (s.t - o.t) * o.d / o.n / 4; if (!o || o.n !== s.n || o.d !== s.d || !near(w, Math.round(w), 0.01)) sigs.push({ ...s }); } if (!sigs.length) sigs.push({ t: 0, n: 4, d: 4 }); sigs[0].t = 0;
  const last = Math.max(...notes.map((n) => n.t + Math.min(n.d, 0.25))); let bars = [];
  for (let t = 0, i = 0; t < last - 0.02;) {
    while (sigs[i + 1] && sigs[i + 1].t <= t + 0.02) i++; let { n, d } = sigs[i], len = n * 4 / d; const nx = sigs[i + 1]; if (nx && near(nx.t, t + len, 0.26)) nx.t = t + len; // Vorschläge ziehen die Angabe vor den Taktstrich
    if (nx && nx.t < t + len - 0.02) { len = nx.t - t; d = [4, 8, 16, 32].find((d) => near(len * d / 4, Math.round(len * d / 4), 0.01)); if (!d) throw new Error('krummer Takt bei ' + t); n = Math.round(len * d / 4); }
    bars.push({ t, len, n, d }); t += len;
  }
  const keys = []; for (const k of M.keys.sort((a, b) => a.t - b.t)) { if (keys.length && near(keys.at(-1).t, k.t)) keys.pop(); keys.push({ ...k }); }
  const tempos = M.tempos.sort((a, b) => a.t - b.t), marks = [...keys, ...tempos], cut = foldRepeats(notes, bars, marks); if (cut) report.push(cut + ' Takte Wiederholung gestrichen');
  const first = Math.min(...notes.map((n) => n.t)); while (bars.length > 1 && bars[1].t <= first + 0.01) bars.shift();
  let off = bars[0].t, pickup = 0; const gap = first - off; if (bars.length > 1 && (gap >= bars[0].len / 2 - 0.01 || bars[0].len < bars[1].len - 0.01)) { pickup = r3(bars[0].len - (gap >= bars[0].len / 2 - 0.01 ? gap : 0)); off = bars[0].t + bars[0].len - pickup; bars[0] = { ...bars[1], t: off, len: pickup }; }
  for (const x of [...notes, ...bars, ...keys, ...tempos]) x.t = Math.max(0, r3(x.t - off));
  const length = r3(bars.at(-1).t + bars.at(-1).len), at = (t) => Math.max(0, bars.findLastIndex((b) => b.t <= t + 0.02));
  const main = keys[0] || (() => { const g = guessKey(notes); return { f: g.fifths, minor: g.minor }; })(), K = [[0, fifths ?? main.f]]; if (fifths === undefined) for (const k of keys.slice(1)) { const i = at(k.t + 0.25); if (K.at(-1)[1] !== k.f) { if (K.at(-1)[0] === i) K.pop(); K.push([i, k.f]); } }
  // An Taktstrichen teilen und binden
  const out = []; for (const n of notes) { let t = n.t, i = at(t); const stop = Math.min(length, n.t + n.d); for (; ; i++) { const e = i + 1 < bars.length ? bars[i + 1].t : length, z = Math.min(stop, e), more = stop > e + 0.02; out.push({ t: r3(t), d: r3(z - t), m: n.m, h: n.h, f: 0, s: spellIn(n.m, K.findLast((k) => k[0] <= i)[1]), ...(more ? { tie: 1 } : {}) }); if (!more) break; t = e; } }
  const okay = out.filter((n) => n.d > 0.02).sort((a, b) => a.t - b.t || a.m - b.m || (a.h < b.h ? -1 : 1));
  const times = []; bars.forEach((x, i) => { const q = bars[i - 1]; if (q && (q.n !== x.n || q.d !== x.d)) times.push([i, x.n, x.d]); });
  const held = new Map(); let sum = 0, acc = 0, bpm = 100; tempos.forEach((x, i) => { const l = Math.max(0, Math.min(last, tempos[i + 1]?.t ?? last) - x.t), k = Math.round(x.bpm); held.set(k, (held.get(k) || 0) + l); sum += l; }); for (const [k, l] of [...held].sort((a, b) => a[0] - b[0])) { acc += l; if (acc >= sum / 2) { bpm = k; break; } }
  const tempi = tempoParts(tempos, bars, length, bpm);
  const song = { fifths: K[0][1], minor: minor ?? main.minor, time: [bars[0].n, bars[0].d], pickup, bpm, length, bars: bars.map((b) => b.t), ...(times.length ? { times } : {}), ...(K.length > 1 ? { keys: K.slice(1) } : {}), ...(tempi.length > 1 ? { tempi } : {}), sections: [], notes: okay };
  song.sections = splitSections(song); return song;
}
