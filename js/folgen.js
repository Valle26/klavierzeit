// Mitlesen: Wo im Stück ist sie gerade? Sie spielt frei, nichts hält sie auf.
// Reine Logik ohne DOM. Jeder Ton verlängert die besten Wege durch die Noten (wie bei Textvergleichen), dadurch schaden
// falsche, überhörte und doppelte Töne nicht, und sie darf zurückgehen, etwas wiederholen oder weiter hinten einsteigen.
// Gleiche Schnittstelle wie createSession in engine.js.
import { struck } from './music.js';

const EPS = 0.03, KEEP = 0.94, WRONG = 0.7, SKIP = [0, 0, 0.6, 1, 1.4], NEAR = 2;
const LEFT = 0.35;             // Griff verlassen, obwohl noch Töne fehlen: je Ton, höchstens zwei zählen
const JUMP = 2.4, SURE = 5;    // so viel besser und so viele Griffe lang muss eine ferne Stelle passen, bevor es dorthin springt
const END_MS = 1500;

export function createFollower({ song, from = 0, to = song.length, hands = 'b' } = {}) {
  const steps = [];
  for (const n of struck(song).filter((n) => n.t >= from - 1e-6 && n.t < to - 1e-6 && (hands === 'b' || n.h === hands)).sort((a, b) => a.t - b.t || a.m - b.m)) {
    let s = steps[steps.length - 1]; if (!s || n.t - s.t > EPS) steps.push(s = { t: n.t, items: [] });
    s.items.push({ n: n.n, m: n.m, h: n.h, f: n.f, hit: false });
  }
  const N = steps.length, S = new Float64Array(N), L = new Uint16Array(N), U = new Int32Array(N), T = new Float64Array(N), has = steps.map((s) => new Set(s.items.map((i) => i.m)));
  let c = -1, start = 0, state = 'paused', before = 'run', events = [], lastAt = 0, prev = 0, took = 0, wrong = 0, notes = 0, recent = [];
  const emit = (e) => events.push(e);
  // Griff erledigt: alle Töne da, übersprungen oder schon einen Moment her (dann hat das Mikrofon etwas überhört)
  const through = () => U[c] === -1 || steps[c].items.every((i) => i.hit) || prev - lastAt > 400;
  const pos = () => (state === 'done' ? to : c + 1 < N ? (c < 0 || through() ? steps[c + 1].t : steps[c].t) : c >= 0 ? steps[c].t : from);
  const clear = (j) => { let any = false; for (let k = Math.max(0, j); k < N; k++) for (const i of steps[k].items) if (i.hit) { i.hit = false; any = true; } if (any) emit({ type: 'clear', t: steps[Math.max(0, j)].t }); };
  function place(j) { S.fill(0); L.fill(0); U.fill(0); T.fill(-1e9); c = j; if (j >= 0) { S[j] = 3; L[j] = SURE; U[j] = -1; } recent = []; }

  function hit(j, m, assumed) { let ok = false; for (const i of steps[j].items) if (i.m === m && !i.hit) { i.hit = ok = true; emit({ type: 'hit', n: i.n, m, ...(assumed ? { assumed: true } : {}) }); } return ok; }

  const left = steps.map((s) => s.items.length), bits = (x) => { let k = 0; while (x) { x &= x - 1; k++; } return k; };
  let pace = 60000 / ((song.bpm > 0 ? song.bpm : 90) * 0.7);      // ms je Viertel, lernt mit
  function note(m, now) {
    const best = { s: 0, j: -1 };
    for (let j = N - 1; j >= 0; j--) {
      let w = 0; if (has[j].has(m)) { const it = steps[j].items; for (let i = 0; i < it.length; i++) if (it[i].m === m) w |= 1 << i; }
      let s = 0, l = 0, u = 0, t0 = now;
      if (S[j] > 0) { // gleicher Griff: weiterer Ton davon, derselbe noch einmal, oder ein falscher
        const fresh = w && !(U[j] & w); s = S[j] * KEEP + (fresh ? 1 : w ? -0.3 : -WRONG); l = L[j]; u = U[j] | w; t0 = T[j];
      }
      if (w) {
        for (let d = 1; d < SKIP.length && d <= j; d++) { const k = j - d; if (S[k] <= 0) continue;
          let v = S[k] * KEEP + 1 - SKIP[d]; if (U[k] !== -1) v -= LEFT * Math.min(2, left[k] - bits(U[k]));
          const want = (steps[j].t - steps[k].t) * pace, dt = now - T[k]; if (dt < want * 0.45) v -= Math.min(0.9, 1.1 * (1 - dt / (want * 0.45))); // so schnell kann es dort nicht weitergehen
          if (v > s) { s = v; l = L[k] + 1; u = w; t0 = now; } }
        if (c < 0 && j <= 4) { const v = 1.4 - 0.25 * j; if (v > s) { s = v; l = 1; u = w; t0 = now; } }
        if (s < 1) { s = 1; l = 1; u = w; t0 = now; }
      }
      S[j] = Math.max(0, s); L[j] = s > 0 ? Math.min(999, l) : 0; U[j] = u; T[j] = t0;
      // Bei Gleichstand zählt die nähere Stelle
      if (S[j] > best.s + 1e-6 || (best.j >= 0 && S[j] > best.s - 1e-6 && Math.abs(j - c - 1) < Math.abs(best.j - c - 1))) { best.s = S[j]; best.j = j; }
    }
    return best;
  }

  const api = {
    start(now) { state = 'run'; start = prev = lastAt = now; took = wrong = notes = 0; events = []; for (const s of steps) for (const i of s.items) i.hit = false; place(-1); if (!N) { state = 'done'; emit({ type: 'done', stats: api.stats }); } },
    noteOn(m, now) {
      if (state !== 'run' || !N) return; notes++; lastAt = now; recent.push(m); if (recent.length > 6) recent.shift();
      const last = c >= 0 ? T[c] : now, { s, j } = note(m, now), here = c >= 0 ? S[c] : 0, near = j >= c && j <= c + NEAR;
      if (j < 0) { wrong++; return; }
      const back = j < c && c - j <= 2, far = !near && !back;
      if (j === c) { if (!hit(c, m) && !has[c].has(m)) wrong++; return void end(now); }
      if (!has[j].has(m)) { wrong++; return; } // nur Nachhall eines alten Wegs, kein neuer Ton
      if (far ? L[j] < SURE || s < here + JUMP : back ? s < here + 0.2 : false) { wrong++; return; }
      if (far || back) {
        // Dort ist sie also. Die letzten Töne davor gehören schon dazu
        const old = c; c = j; if (far) { const w = recent.slice(0, -1); let k = j - 1; const own = []; while (w.length && k >= 0 && k > j - 6) { const x = w.pop(); if (has[k].has(x)) own.push([k--, x]); else if (k > 0 && has[k - 1].has(x)) { own.push([k - 1, x]); k -= 2; } } clear(own.length ? own[own.length - 1][0] : j); for (const [q, x] of own.reverse()) hit(q, x); emit({ type: 'jump', from: old, to: steps[j].t }); } else clear(j);
      } else { if (c >= 0 && now > last) pace += 0.15 * (Math.min(pace * 2.5, Math.max(pace * 0.4, (now - last) / (steps[j].t - steps[c].t))) - pace); c = j; }
      hit(j, m); emit({ type: 'step', t: steps[j].t }); end(now);
    },
    noteOff() {},
    tick(now) { if (state !== 'run') return; took += Math.min(1000, Math.max(0, now - prev)); prev = now; if ((c === N - 1 && now - lastAt > END_MS) || (c >= N - 4 && c >= 0 && now - lastAt > 3 * END_MS)) finish(); }, // auch wenn der Schlusston nicht ankam
    drain() { const e = events; events = []; return e; },
    // Was wahrscheinlich als Nächstes kommt: Dort hört das Mikrofon genauer hin
    get expected() { const out = []; if (state !== 'run') return out; if (c >= 0 && U[c] !== -1) out.push(...steps[c].items.filter((i) => !i.hit)); if (c + 1 < N) out.push(...steps[c + 1].items); return out; },
    get next() { return state === 'run' && c + 2 < N ? steps[c + 2].items : []; },
    get pos() { return pos(); }, get state() { return state; },
    seek(t, now) { lastAt = now ?? lastAt; let j = steps.findIndex((s) => s.t >= t - EPS); if (j < 0) j = N; clear(j); place(j - 1); if (state === 'done') state = 'run'; },
    pause() { if (state === 'run') { before = state; state = 'paused'; } }, resume(now) { if (state === 'paused') { state = before; prev = now; lastAt = now; } },
    get stats() { let hits = 0, all = 0; for (const s of steps) for (const i of s.items) { all++; if (i.hit) hits++; } return { hits, all, missed: all - hits, wrong, notes, took: Math.round(took), accuracy: all ? hits / all : 1 }; },
    // Nicht gehörte Noten, für die Frage „Welche Takte haben gehakt?“
    get open() { return steps.flatMap((s) => s.items.filter((i) => !i.hit).map((i) => ({ t: s.t, n: i.n }))); },
  };
  function end(now) { lastAt = now; if (c === N - 1 && steps[c].items.every((i) => i.hit)) finish(); }
  function finish() { if (state === 'done') return; state = 'done'; emit({ type: 'done', stats: api.stats }); }
  return api;
}

// Die Takte, in denen am meisten fehlte: [{ i, from, to }], höchstens `max`, in der Reihenfolge des Stücks
export function gaps(song, open, hands = 'b', { max = 2, least = 0.4 } = {}) {
  const all = struck(song).filter((n) => hands === 'b' || n.h === hands), out = [];
  song.bars.forEach((a, i) => { const b = song.bars[i + 1] ?? song.length, n = all.filter((x) => x.t >= a - 0.01 && x.t < b - 0.01).length, k = open.filter((x) => x.t >= a - 0.01 && x.t < b - 0.01).length; if (n && k >= 2 && k / n >= least) out.push({ i, from: a, to: b, share: k / n }); });
  return out.sort((a, b) => b.share - a.share).slice(0, max).sort((a, b) => a.i - b.i);
}
