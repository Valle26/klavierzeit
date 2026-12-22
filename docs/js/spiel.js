// Spielmodus: Regeln ohne Oberfläche. Eine Etappe ist ein Abschnitt des Lieds, den man als Kette lernt: Die App spielt ein paar Töne vor,
// man spielt sie nach, dann kommt ein Stück dazu. Bekanntes leuchtet nicht mehr. Man kann nichts verlieren, nur weiterkommen.
import { struck } from './music.js';

export const BAND = ['Bass', 'Harfe', 'Streicher', 'Glockenspiel', 'Flöte', 'Besen'];
const WINDOW = 9;                                    // länger wird das Stück, das man am Ball behält, nicht
const key = (t) => Math.round(t * 48);

// Zeitpunkte aller Anschläge der gewählten Hand in einem Bereich
export function onsets(song, from, to, hands = 'r') {
  const seen = new Set(), out = [];
  for (const n of struck(song)) if ((hands === 'b' || n.h === hands) && n.t >= from - 1e-6 && n.t < to - 1e-6 && !seen.has(key(n.t))) { seen.add(key(n.t)); out.push(n.t); }
  return out.sort((a, b) => a - b);
}

// Die Kette. next() sagt, was dran ist; result({ slips }) nimmt entgegen, wie es lief.
export function createChain(n, { known = 0, start = 2 } = {}) {
  let got = Math.min(known, n), size = start, tries = 0, over = false, now = null;
  const make = () => {
    if (got >= n) return { kind: 'final', from: 0, to: n, fresh: n, light: false };
    let to = Math.min(n, got + size); if (n - to === 1) to = n;   // kein einzelner Rest am Ende
    return { kind: 'link', from: Math.max(0, Math.min(got, to - WINDOW)), to, fresh: got, light: tries > 0, demo: [Math.max(0, got - 1), to] };
  };
  return {
    n, get known() { return got; }, get done() { return over; },
    next() { return (now ||= make()); },
    result({ slips = 0 } = {}) {
      const r = now || make(); now = null;
      if (r.kind === 'final') { over = true; return { ok: true }; }
      const ok = slips < 2;
      if (!ok && tries < 1) { tries++; return { ok: false, again: true }; }
      got = r.to; size = ok && !tries ? Math.min(4, size + 1) : 2; tries = 0;
      return { ok };
    },
  };
}
// Ein Stern fürs Durchspielen, einer für sicheres, einer für flüssiges Spiel ohne Licht
export const stars = ({ slips = 0, flow = 1 } = {}, n = 8) => 1 + (slips <= Math.max(1, n * 0.1) ? 1 : 0) + (slips === 0 && flow >= 0.65 ? 1 : 0);

// ---------- Etappen eines Lieds
const cache = new WeakMap();
function layout(song) {
  if (cache.has(song)) return cache.get(song);
  const out = {};
  for (const h of ['r', 'b']) {
    const seen = new Set();
    out[h] = song.sections.map((s, i) => {
      const own = struck(song).filter((n) => (h === 'b' || n.h === h) && n.t >= s.from - 1e-6 && n.t < s.to - 1e-6), sign = own.map((n) => `${key(n.t - s.from)}/${n.m}${n.h}`).join(' '), again = seen.has(sign); seen.add(sign);
      return { id: h + i, section: i, from: s.from, to: s.to, n: onsets(song, s.from, s.to, h).length, again };
    }).filter((s) => s.n > 1);
  }
  cache.set(song, out); return out;
}
const safe = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function board(song, songProgress, hands = 'r') {
  const got = safe(songProgress?.spiel), star = (id) => Math.max(0, Math.min(3, Math.round(+safe(got[id]).stars || 0))), L = layout(song)[hands], total = Math.min(BAND.length, L.length);
  // Die Instrumente verteilen sich gleichmäßig über die Etappen
  const joins = (k) => Math.floor((k * total) / L.length), stages = L.map((s, k) => ({ ...s, stars: star(s.id), joins: joins(k + 1) > joins(k) ? joins(k + 1) - 1 : null }));
  const done = stages.filter((s) => s.stars).length, band = joins(done), next = stages.find((s) => !s.stars) || null;
  return { hands, stages, done, band, total, next, finale: { id: hands + 'finale', stars: star(hands + 'finale'), open: !next } };
}
export function award(songProgress, id, n, day) {
  const p = safe(songProgress), spiel = safe(p.spiel), was = safe(spiel[id]);
  return { ...p, spiel: { ...spiel, [id]: { stars: Math.max(+was.stars || 0, n), n: (+was.n || 0) + 1, date: day } } };
}
export const stageStep = (s, hands) => ({ id: `${s.section}:${hands === 'b' ? 'both' : 'right'}`, spiel: s.id, kind: 'kette', section: s.section, from: s.from, to: s.to, hands, mode: 'wait', tempo: 0.7, help: 2, again: s.again });
export const finaleStep = (song, hands) => ({ id: 'finale', spiel: hands + 'finale', kind: 'finale', section: 0, from: 0, to: song.length, hands, mode: 'wait', tempo: 0.75, help: 1 });

// Was die Band zu einem Ton spielt. count = wie viele Instrumente schon dabei sind
export function arrange(note, { count, lowest, highest, beat, ms }) {
  const out = [];
  if (note.h === 'l') {
    if (count > 0 && lowest) { let m = note.m; while (m > 47) m -= 12; while (m < 31) m += 12; out.push({ kind: 'bass', m, ms }); }
    if (count > 1) out.push({ kind: 'harfe', m: note.m + (note.m < 55 ? 12 : 0), ms });
    if (count > 2) out.push({ kind: 'streicher', m: note.m < 48 ? note.m + 12 : note.m, ms: ms * 1.05 });
  } else {
    if (count > 3 && highest && beat) out.push({ kind: 'glocke', m: note.m + 24 <= 100 ? note.m + 24 : note.m + 12, ms });
    if (count > 4 && highest) out.push({ kind: 'floete', m: note.m, ms });
    if (count > 5 && beat) out.push({ kind: 'besen', m: 0, ms });
  }
  return out;
}
