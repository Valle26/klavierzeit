// Lied am Spiel erkennen: Welche Stelle welches Liedes passt am besten zu dem, was sie gerade spielt?
// Reine Mathematik ohne DOM. Jeder gespielte Ton verlängert in allen Liedern gleichzeitig die besten Wege durch die Noten
// (örtliche Ausrichtung wie bei Textvergleichen). Verträgt falsche, fehlende und doppelte Töne, freies Tempo, Einstieg an jeder Stelle, andere Tonart.
import { struck } from './music.js';

const KEYS = [0, 12, -12, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, 7];   // Lied + k = gespielt. Oktaven zuerst, sie kosten nichts
const FADE = 0.94, WRONG = 1, SKIP = 0.8, OTHER = 0.55, CHORD_MS = 110, WINDOW = 3;

// ---------- Fingerabdruck: Einsätze mit rechter und linker Hand als kurzer Text ----------
export function print(song) {
  const at = new Map();
  for (const n of struck(song)) { const k = Math.round(n.t * 24); if (!at.has(k)) at.set(k, { r: [], l: [] }); at.get(k)[n.h].push(n.m); }
  let last = 0; const chars = (a) => String.fromCharCode(...[...new Set(a)].sort((x, y) => y - x).map((m) => m + 14)); // höchster Ton zuerst; Leerzeichen und ! bleiben frei
  return [...at].sort((a, b) => a[0] - b[0]).map(([k, { r, l }]) => { const s = `${(k - last).toString(36)}!${chars(r)}!${chars(l)}`; last = k; return s; }).join(' ');
}
function parse(text) {
  let t = 0; const nums = (s) => [...s].map((c) => c.charCodeAt(0) - 14);
  return text ? text.split(' ').map((x) => { const [d, r, l] = [x.slice(0, x.indexOf('!')), ...x.slice(x.indexOf('!') + 1).split('!')]; t += parseInt(d, 36) / 24; return { t, r: nums(r), l: nums(l) }; }) : [];
}

// prints: { id: Text }. note(m, ms) → Rangliste. best() → { id, t, shift, hands, quarter, score, lead, sure } oder null
export function createMatcher(prints) {
  const ids = Object.keys(prints), lanes = []; let size = 0;
  const time = [], top = [], sets = [], tracks = [];
  ids.forEach((id, song) => {
    const all = parse(prints[id]), r = all.filter((x) => x.r.length);
    for (const both of r.length === all.length ? [true] : r.length ? [false, true] : [true]) {
      const list = both ? all : r; if (!list.length) continue; const at = time.length;
      for (const x of list) { time.push(x.t); top.push(x.r[0] ?? x.l[0]); sets.push(both ? [...x.r, ...x.l] : x.r); }
      const track = { song, both, at, n: list.length, chords: all.some((x) => x.l.length) }; tracks.push(track);
      for (const k of KEYS) if (Math.abs(k) % 12 === 0 || !both || r.length === all.length) { lanes.push({ track, k, o: size }); size += list.length; }
    }
  });
  const t = Float32Array.from(time), hi = Uint8Array.from(top), S = new Float32Array(size), T = new Float64Array(size), Q = new Float32Array(size);
  const start = new Int32Array(sets.length + 1), flat = []; sets.forEach((s, i) => { start[i] = flat.length; flat.push(...s); }); start[sets.length] = flat.length; const all = Uint8Array.from(flat);
  const peak = new Float32Array(ids.length), where = new Int32Array(ids.length), lane = new Int32Array(ids.length); let count = 0, low = 0, played = [];
  // Je Taste einmal vorberechnet: 2 = Melodieton, 1 = Ton im selben Griff
  const maps = new Map(), fits = (x) => { let w = maps.get(x); if (!w) { maps.set(x, w = new Uint8Array(sets.length)); for (let a = 0; a < sets.length; a++) { for (let i = start[a]; i < start[a + 1]; i++) if (all[i] === x) w[a] = 1; if (hi[a] === x) w[a] = 2; } } return w; };

  function note(m, ms) {
    count++; played.push({ m, ms }); if (played.length > 60) played.shift(); peak.fill(0);
    for (let q = 0; q < lanes.length; q++) {
      const { track, k, o } = lanes[q], { at, n, song, both } = track, x = m - k, W = fits(x), off = k % 12 ? 0.5 : 0; let best = 0, bj = 0;
      for (let j = n - 1; j >= 0; j--) {
        const c = o + j, a = at + j, f = W[a], old = S[c];
          if (!f && old === 0 && (j === 0 || S[c - 1] === 0)) continue; // die allermeisten Stellen: nichts passt, nichts lief
          const w = f === 2 ? 1 : f ? OTHER : 0; let s = 0, tt = ms, qq = 0;
        if (old > 0) { // falscher oder zusätzlicher Ton; Begleittöne unter der Melodie wiegen leicht
          s = old * FADE - (!both && x < hi[a] - 4 ? 0.3 : WRONG); tt = T[c]; qq = Q[c];
          if (w && ms - T[c] < CHORD_MS) { const v = old + w; if (v > s) s = v; }
        }
        for (let d = 1; d <= WINDOW && d <= j; d++) {
          const p = S[c - d]; if (p <= 0 || (!w && d > 1)) continue;
          let v = p * FADE + (w || -WRONG) - (d - 1) * SKIP; if (v <= s) continue;
          const own = Q[c - d], now = (ms - T[c - d]) / Math.max(0.05, t[a] - t[a - d]); // ms je Viertel
          if (now < 90) v -= 1; else if (own) v -= Math.min(0.6, 0.45 * Math.abs(Math.log2(now / own))); else if (now > 4000) v -= 0.4;
          if (v > s) { s = v; tt = ms; qq = w ? (own ? own * 0.6 + Math.min(now, own * 2) * 0.4 : now) : own; }
        }
        if (w) { const v = w - off + (j === 0 ? 0.6 : 0); if (v > s) { s = v; tt = ms; qq = 0; } }
        if (s < 0) s = 0; S[c] = s; T[c] = tt; Q[c] = qq;
        if (s > best) { best = s; bj = j; } else if (s > 0 && s >= best - 0.25) bj = j; // gleiche Stelle später im Lied: die frühere zählt
      }
      if (best > peak[song] + (peak[song] ? 0.01 : 0)) { peak[song] = best; where[song] = bj; lane[song] = q; }
    }
    return rank();
  }
  function rank(max = 6) {
    const out = []; for (let i = 0; i < ids.length; i++) if (peak[i] > 1.5) out.push(i);
    return out.sort((a, b) => peak[b] - peak[a]).slice(0, max).map((i) => {
      const L = lanes[lane[i]], j = where[i], a = L.track.at + j;
      return { id: ids[i], score: peak[i], t: t[a], next: j + 1 < L.track.n ? t[a + 1] : null, shift: L.k, both: L.track.both && L.track.chords, quarter: Q[L.o + j] || 0 };
    });
  }
  // Was als Nächstes käme, wenn die Vermutung stimmt: Damit hört das Mikrofon an diesen Stellen genauer hin
  function hopes(max = 3) {
    const r = rank(max), out = new Set(); if (!r.length || r[0].score < 2.5) return [];
    for (const x of r) { if (x.score < r[0].score - 1.2) break; const i = ids.indexOf(x.id), L = lanes[lane[i]], a = L.track.at + where[i]; for (let d = 1; d <= 2 && where[i] + d < L.track.n; d++) for (let z = start[a + d]; z < start[a + d + 1]; z++) out.add(all[z] + L.k); }
    return [...out];
  }
  // Die nächsten Melodietöne dieser Vermutung, wie sie sie greifen würde: [{ m, dt }], dt in Vierteln ab dem letzten Ton
  function ahead(x, n = 12) {
    const L = lanes[lane[ids.indexOf(x.id)]], out = []; for (let j = L.track.at + where[L.track.song] + 1; j < L.track.at + L.track.n && out.length < n; j++) out.push({ m: hi[j] + L.k, dt: t[j] - x.t }); return out;
  }
  return { note, rank, hopes, ahead, get count() { return count; }, get played() { return played; }, reset() { S.fill(0); count = 0; played = []; peak.fill(0); }, size };
}

// Entscheidung: genug Töne und klarer Vorsprung. Verschiedene Fassungen desselben Lieds trennen sich nie:
// Geht die Melodie bei allen gleich weiter, entscheidet `prefer` (kleiner = lieber).
export function decide(match, prefer = () => 0, { need = 5, lead = 1.4, skip = null} = {}) {
  need += Math.min(3, Math.max(0, match.count - 12) * 0.12); // je länger nichts passt, desto eher wäre ein Treffer Zufall
  const list = match.rank(8).filter((x) => !skip?.has(x.id)); if (!list.length || list[0].score < need) return null;
  const close = list.filter((x) => x.score > list[0].score - lead); if (close.length === 1) return list[0];
  const way = match.ahead(close[0], 7).map((a) => a.m);
  const same = close.every((x) => { const o = match.ahead(x, 7); return way.length > 3 && way.filter((m, i) => o[i]?.m === m).length >= way.length - 1; });
  return same || (list[0].score >= 9 && close.length <= 3) ? close.sort((a, b) => prefer(a) - prefer(b))[0] : null;
}

// Lied in eine andere Tonart setzen. Auf dem Quintenzirkel gerechnet, damit die Vorzeichen stimmen; Oktaven ändern nur die Höhe.
const LINE = 'FCGDAEB', SIGN = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 }, MARK = ['bb', 'b', '', '#', '##'];
export function transpose(song, k) {
  if (!k) return song; let d = (((k * 7) % 12) + 12) % 12; if (song.fifths + d > 5) d -= 12; if (song.fifths + d < -6) d += 12;
  const name = (s, m) => { const [, a, sign] = /^([A-G])(##|#|bb|b)?/.exec(s); let i = LINE.indexOf(a) + 7 * SIGN[sign || ''] + d; if (i < -14) i += 12; if (i > 20) i -= 12; const alter = Math.floor(i / 7), letter = LINE[((i % 7) + 7) % 7]; return letter + MARK[alter + 2] + (Math.floor((m - alter) / 12) - 1); };
  return { ...song, fifths: song.fifths + d, ...(song.keys ? { keys: song.keys.map(([b, f]) => [b, Math.max(-7, Math.min(7, f + d))]) } : {}), notes: song.notes.map((n) => ({ ...n, m: n.m + k, s: name(n.s, n.m + k) })) };
}
