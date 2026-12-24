// Lernweg und Fortschritt. Reine Funktionen: gleiche Eingabe, gleiches Ergebnis. Alles JSON-fähig.
import { struck } from './music.js';

export const VERSION = 1;
export const INTERVALS = [1, 3, 7, 16, 35];       // Tage bis zur nächsten Auffrischung
const GOOD = 0.75, GREAT = 0.9, WEAK = 0.55;
const MAX_TRIES = 3;                               // so oft wird ein schwacher Schritt höchstens nachgelegt
const WEIGHT = { listen: 0.3, right: 1, left: 1, both: 2, flow: 1.5, join: 1.5, concert: 3 };
const BASE_HELP = { listen: 3, right: 3, left: 3, both: 3, flow: 2, join: 2, concert: 1 };

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x, def, lo = -Infinity, hi = Infinity) => typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : def;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r3 = (x) => Math.round(x * 1000) / 1000;

// ---------- Datum ----------
const dayOf = (iso) => {
  const x = /^(\d{4})-(\d\d)-(\d\d)/.exec(typeof iso === 'string' ? iso : '');
  return x ? Math.floor(Date.UTC(+x[1], +x[2] - 1, +x[3]) / 864e5) : null;
};
const isoOf = (day) => new Date(day * 864e5).toISOString().slice(0, 10);

// ---------- Fortschritt ----------
export function emptyProgress() { return { v: VERSION, songs: {} }; }
export function emptySong() { return { v: VERSION, steps: {}, notes: {}, recent: [], last: null, stage: 0, due: null }; }

// Macht aus beliebigen (alten, kaputten) Daten einen gültigen Song-Fortschritt; Unbekanntes bleibt erhalten.
export function cleanSong(sp) {
  const src = isObj(sp) ? sp : {}, steps = {}, notes = {};
  if (isObj(src.steps)) for (const [id, r] of Object.entries(src.steps)) {
    if (!isObj(r) || !(num(r.n, 0) >= 1)) continue;
    const best = num(r.best, 0, 0, 1);
    steps[id] = { ...r, n: Math.floor(num(r.n, 1, 1, 1e6)), best, last: num(r.last, best, 0, 1), help: Math.round(num(r.help, 3, 0, 3)), tempo: num(r.tempo, 0.6, 0.1, 2) };
  }
  if (isObj(src.notes)) for (const [i, w] of Object.entries(src.notes)) if (/^\d+$/.test(i) && num(w, 0) > 0) notes[i] = Math.min(5, w);
  return {
    ...src, v: VERSION, steps, notes,
    recent: Array.isArray(src.recent) ? src.recent.filter((x) => Number.isFinite(x)).slice(-6).map((x) => clamp(x, 0, 1)) : [],
    last: dayOf(src.last) != null ? src.last.slice(0, 10) : null,
    stage: Math.round(num(src.stage, 0, 0, INTERVALS.length - 1)),
    due: dayOf(src.due) != null ? src.due.slice(0, 10) : null,
  };
}
export function cleanProgress(p) {
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch { p = null; } }
  const src = isObj(p) ? p : {}, songs = {};
  if (isObj(src.songs)) for (const [id, sp] of Object.entries(src.songs)) if (isObj(sp) && id !== '__proto__') songs[id] = cleanSong(sp);
  return { ...src, v: VERSION, songs };
}

export function quality(stats) {
  if (!isObj(stats)) return 0;
  return r3(0.65 * num(stats.accuracy, 0, 0, 1) + 0.35 * num(stats.flow, 0, 0, 1));
}

// ---------- Song ansehen ----------
const cache = new WeakMap();
function look(song) {
  const known = cache.get(song);
  if (known) return known;
  const items = struck(song), within = (a, b) => items.filter((n) => n.t >= a - 1e-6 && n.t < b - 1e-6);
  let sections = (Array.isArray(song.sections) ? song.sections : []).filter((s) => s && s.to > s.from);
  if (!sections.length) {
    const bars = song.bars && song.bars.length ? song.bars : [0], end = song.length || items.reduce((e, n) => Math.max(e, n.t + n.d), 0);
    for (let b = 0; b < bars.length; b += 4) { const to = b + 4 < bars.length ? bars[b + 4] : end; if (to > bars[b]) sections.push({ from: bars[b], to, bar0: b, bar1: Math.min(b + 4, bars.length) }); }
  }
  const seen = { r: new Set(), l: new Set(), b: new Set() };
  const infos = sections.map((s) => {
    const notes = within(s.from, s.to), r = notes.filter((n) => n.h === 'r'), l = notes.filter((n) => n.h === 'l');
    const sign = (list) => list.map((n) => `${Math.round((n.t - s.from) * 100)}/${Math.round(n.d * 100)}/${n.m}${n.h}`).join(' ');
    const repeat = {};
    for (const [k, list] of [['r', r], ['l', l], ['b', notes]]) {
      const x = sign(list);
      repeat[k] = list.length > 0 && seen[k].has(x);
      seen[k].add(x);
    }
    const bars = Math.max(1, (s.bar1 ?? 0) - (s.bar0 ?? 0) || Math.round((s.to - s.from) / 4));
    // „Leicht“ heißt: kaum Bewegung, z. B. eine liegende Ganze pro Takt
    const onsets = new Set(l.map((n) => Math.round(n.t * 50))).size;
    return { ...s, r: r.length, l: l.length, repeat, easyLeft: l.length > 0 && onsets <= bars * 1.25, tinyLeft: l.length > 0 && onsets <= Math.max(1, bars / 2) };
  });
  const info = { items, sections: infos, end: song.length || (infos.length ? infos[infos.length - 1].to : 0) };
  cache.set(song, info);
  return info;
}
const handsOf = (info, from, to) => {
  let r = false, l = false;
  for (const n of info.items) if (n.t >= from - 1e-6 && n.t < to - 1e-6) { if (n.h === 'r') r = true; else l = true; }
  return r && l ? 'b' : r ? 'r' : l ? 'l' : '';
};

// ---------- Lernweg ----------
// Grundgerüst ohne Fortschritt; hängt nur vom Lied ab.
function skeleton(song) {
  const info = look(song), S = info.sections, out = [];
  const add = (id, kind, section, from, to, hands, mode, tempo) => out.push({ id, kind, section, from, to, hands, mode, tempo, help: BASE_HELP[kind] });
  const join = (a, b) => {
    const hands = handsOf(info, S[a].from, S[b].to);
    if (hands) add(`join:${a}-${b}`, 'join', b, S[a].from, S[b].to, hands, 'steady', b - a > 1 ? 0.75 : 0.7);
  };
  const last = S.length - 1;
  S.forEach((s, i) => {
    const hands = s.r && s.l ? 'b' : s.r ? 'r' : s.l ? 'l' : '';
    if (hands) {
      const p = `${i}:`, one = (kind, ...a) => add(p + kind, kind, i, s.from, s.to, ...a);
      if (s.repeat.b) one(hands === 'b' ? 'both' : hands === 'r' ? 'right' : 'left', hands, 'wait', 0.65); // kennt sie schon
      else {
        one('listen', 'b', 'listen', 0.85);
        if (s.r && !(hands === 'b' && s.repeat.r)) one('right', 'r', 'wait', 0.6);
        if (s.l && !(hands === 'b' && (s.repeat.l || s.tinyLeft))) one('left', 'l', 'wait', s.easyLeft ? 0.8 : 0.6);
        if (hands === 'b') one('both', 'b', 'wait', 0.55);
        one('flow', hands, 'steady', 0.65);
      }
    }
    if (i > 0 && (i % 2 === 1 || i === last)) join(i - 1, i);
    if (i % 4 === 3 && S.length > 4) join(i - 3, i);
  });
  const all = handsOf(info, 0, info.end);
  if (all) add('concert', 'concert', Math.max(0, last), 0, info.end, all, 'steady', 0.8);
  return out;
}

// Was gilt als erledigt? Wer das Schwerere gut kann, muss das Leichtere nicht nachholen.
function doneMap(steps, sp) {
  const rec = sp.steps, done = new Map();
  const best = (id) => rec[id] ? rec[id].best : 0;
  for (const s of steps) {
    const r = rec[s.id];
    if (!r) continue;
    const big = s.kind === 'join' || s.kind === 'concert';
    if (s.kind === 'listen' || !big || r.best >= WEAK || r.n >= MAX_TRIES) done.set(s.id, s.kind === 'listen' || r.best >= WEAK ? 1 : 0.5);
  }
  const imply = (test) => { for (const s of steps) if (test(s)) done.set(s.id, 1); };
  for (const s of steps) {
    if (best(s.id) < GOOD) continue;
    if (s.kind === 'concert') imply(() => true);
    else if (s.kind === 'join') imply((x) => x.kind !== 'concert' && x.from >= s.from - 1e-6 && x.to <= s.to + 1e-6);
    else if (s.kind === 'flow') imply((x) => x.section === s.section && x.kind !== 'join' && x.kind !== 'concert');
    else if (s.kind === 'both') imply((x) => x.section === s.section && ['listen', 'right', 'left'].includes(x.kind));
    else if (s.kind !== 'listen') imply((x) => x.section === s.section && x.kind === 'listen');
  }
  return done;
}

const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

export function plan(song, songProgress, dateISO) {
  const sp = cleanSong(songProgress), day = dayOf(dateISO), rest = day != null && dayOf(sp.last) != null ? day - dayOf(sp.last) : 0, steps = skeleton(song), done = doneMap(steps, sp), out = [];
  const sure = sp.recent.length >= 5 && mean(sp.recent) >= GREAT;      // läuft gerade richtig gut
  for (const s of steps) {
    const r = sp.steps[s.id], step = { ...s, state: done.has(s.id) ? 'done' : 'open' };
    // Hilfe und Tempo aus dem, was sie in diesem Abschnitt zuletzt gezeigt hat
    const near = steps.filter((x) => x.kind !== 'listen' && x.id !== s.id && x.from >= s.from - 1e-6 && x.to <= s.to + 1e-6 && sp.steps[x.id]).map((x) => sp.steps[x.id].last);
    const q = r ? r.last : mean(near), big = s.kind === 'join' || s.kind === 'concert';
    if (s.kind !== 'listen') {
      if (r) {
        step.help = clamp(r.last >= 0.85 ? r.help - 1 : r.last < WEAK ? Math.max(2, r.help + 1) : r.help, 0, 3);
        if (s.mode === 'steady') step.tempo = clamp(r.last >= 0.85 ? r.tempo + 0.05 : r.last < WEAK ? r.tempo - 0.1 : r.tempo, 0.5, s.kind === 'concert' ? 1 : s.kind === 'join' ? 0.9 : 0.8);
      } else if (q != null) {
        step.help = clamp(step.help - (q >= GREAT ? 1 : 0) + (q < WEAK ? 1 : 0), 0, 3);
        if (s.mode === 'steady') step.tempo += clamp((q - 0.7) * 0.5, -0.05, 0.12);
      } else if (sure) step.help = Math.max(1, step.help - 1);
      if (s.kind === 'flow') step.tempo = clamp(step.tempo, 0.6, 0.8);
      if (big && r && r.last < WEAK && !done.has(s.id)) { step.help = 3; if (s.kind === 'join') step.mode = 'wait'; }
      // Nach langer Pause sanft wieder hinein: etwas langsamer und mit mehr Hilfe
      if (r && rest >= 14) { step.help = Math.min(3, step.help + (rest >= 60 ? 2 : 1)); step.tempo = Math.max(0.5, step.tempo - (rest >= 60 ? 0.2 : 0.1)); }
      step.tempo = Math.round(step.tempo * 100) / 100;
    }
    out.push(step);
    // Schwach gelaufen: gleich noch einmal, langsamer und mit voller Hilfe. Nur ein Angebot.
    if (r && !big && s.kind !== 'listen' && r.best < WEAK && r.n < MAX_TRIES && done.get(s.id) !== 1)
      out.push({ ...step, id: `${s.id}+${r.n}`, mode: 'wait', help: 3, tempo: Math.max(0.4, Math.round((s.tempo - 0.1 * r.n) * 100) / 100), state: 'open', repeat: true });
  }
  const now = out.find((s) => s.state === 'open');
  if (now) now.state = 'now';
  return out;
}

const baseId = (id) => String(id).replace(/\+\d+$/, '');

export function record(songProgress, step, stats, dateISO, song) {
  const old = cleanSong(songProgress), out = { ...old, steps: { ...old.steps }, notes: { ...old.notes } };
  if (!isObj(step) || !step.id) return out;
  const listen = step.kind === 'listen', played = isObj(stats) && num(stats.hits, 0) + num(stats.missed, 0) + num(stats.skipped, 0) > 0;
  if (!listen && !played) return out;                                  // nichts gespielt, nichts gewertet
  const q = listen ? 1 : quality(stats), day = dayOf(dateISO), id = baseId(step.id), was = old.steps[id];
  if (day != null) out.last = isoOf(day);
  if (step.kind !== 'review') out.steps[id] = {
    ...was, n: (was ? was.n : 0) + 1, best: Math.max(was ? was.best : 0, q), last: q,
    help: Math.round(num(step.help, 3, 0, 3)), tempo: num(step.tempo, 0.6, 0.1, 2), ...(day != null ? { date: isoOf(day) } : {}),
  };
  if (!listen) {
    out.recent = [...old.recent, q].slice(-6);
    if (isObj(stats.perNote)) for (const [i, p] of Object.entries(stats.perNote)) {
      if (!/^\d+$/.test(i) || !isObj(p) || p.assumed) continue;         // nur angenommen: sagt nichts darüber, ob der Ton sitzt
      const bad = Math.min(2, num(p.wrong, 0, 0)) + (p.missed ? 1 : 0) + (num(p.delay, 0) > 1500 ? 0.6 : num(p.delay, 0) > 900 ? 0.3 : 0);
      const w = bad ? Math.min(5, (old.notes[i] || 0) * 0.8 + bad) : (old.notes[i] || 0) * 0.5;
      if (w >= 0.2) out.notes[i] = r3(w); else delete out.notes[i];
    }
  }
  // Geschafft ist ein Lied mit dem ersten ordentlichen Konzert; danach wachsende Abstände.
  if (day != null && !listen) {
    const concert = step.kind === 'concert' && (q >= WEAK || out.steps[id].n >= MAX_TRIES);
    if (!old.due) {
      if (concert) { out.stage = 0; out.due = isoOf(day + INTERVALS[0]); }
    } else if (day >= dayOf(old.due) && step.kind === 'concert') {   // aufgefrischt ist ein Lied erst, wenn es wieder ganz erklang
      out.stage = q >= 0.7 ? Math.min(INTERVALS.length - 1, old.stage + 1) : q < WEAK ? Math.max(0, old.stage - 1) : old.stage;
      out.due = isoOf(day + INTERVALS[out.stage]);
    }
  }
  if (song) out.pct = percent(song, out);
  return out;
}

// ---------- Schwache Stellen ----------
// Wo hat es in diesem Durchgang gehakt? Der Takt mit dem längsten Suchen; null, wenn alles lief.
export function snag(song, stats, from = 0) {
  const bars = song.bars && song.bars.length ? song.bars : [0], score = new Map(); let first = null;
  for (const [i, p] of Object.entries(isObj(stats) && isObj(stats.perNote) ? stats.perNote : {})) { const n = song.notes[i]; if (!n || !isObj(p)) continue; if (first === null || n.t < first) first = n.t; }
  for (const [i, p] of Object.entries(isObj(stats) && isObj(stats.perNote) ? stats.perNote : {})) {
    const n = song.notes[i]; if (!n || !isObj(p) || p.assumed || n.t <= first + 1e-6) continue; // vor dem ersten Ton sucht jeder erst seinen Platz
    const w = p.missed ? 1.5 : num(p.delay, 0) > 3000 ? 2 : num(p.delay, 0) > 1400 ? 1 : 0; if (!w) continue;
    let b = 0; while (b + 1 < bars.length && bars[b + 1] <= n.t + 1e-6) b++;
    score.set(b, Math.max(score.get(b) || 0, w) + 0.1);
  }
  const best = [...score].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]; if (!best) return null;
  const b = best[0]; return { from: Math.max(from, bars[b]), to: b + 1 < bars.length ? bars[b + 1] : song.length };
}

export function weakSpots(song, songProgress) {
  const sp = cleanSong(songProgress), info = look(song), bars = song.bars && song.bars.length ? song.bars : [0];
  const score = bars.map(() => 0);
  for (const [i, w] of Object.entries(sp.notes)) {
    const n = song.notes[i];
    if (!n) continue;
    let b = 0;
    while (b + 1 < bars.length && bars[b + 1] <= n.t + 1e-6) b++;
    score[b] += w;
  }
  const spots = [];
  for (let b = 0; b < bars.length; b++) {
    if (score[b] < 0.8) continue;
    const prev = spots[spots.length - 1];
    if (prev && prev.b1 === b && prev.b1 - prev.b0 < 2) { prev.b1 = b + 1; prev.w += score[b]; }
    else spots.push({ b0: b, b1: b + 1, w: score[b] });
  }
  return spots.sort((a, b) => b.w - a.w || a.b0 - b.b0).slice(0, 4).map((s) => ({ from: bars[s.b0], to: s.b1 < bars.length ? bars[s.b1] : info.end }));
}

// Kurze Schleife über die schwächste Stelle, zum Einstreuen zwischen zwei Schritten. null, wenn alles sitzt.
export function review(song, songProgress) {
  const spot = weakSpots(song, songProgress)[0];
  if (!spot) return null;
  const info = look(song), hands = handsOf(info, spot.from, spot.to);
  if (!hands) return null;
  const section = Math.max(0, info.sections.findIndex((s) => spot.from < s.to - 1e-6));
  return { id: `review:${spot.from}-${spot.to}`, kind: 'review', section, from: spot.from, to: spot.to, hands, mode: 'wait', tempo: 0.5, help: 3, state: 'open' };
}

export function percent(song, songProgress) {
  const sp = cleanSong(songProgress), steps = skeleton(song), done = doneMap(steps, sp);
  let sum = 0, got = 0;
  for (const s of steps) { const w = WEIGHT[s.kind] * (s.kind === 'join' || s.kind === 'concert' ? 1 : Math.max(0.5, (s.to - s.from) / 16)); sum += w; got += w * (done.get(s.id) || 0); }
  return sum ? clamp(got / sum, 0, 1) : 0;
}

// ---------- Hilfe während des Spielens ----------
// h = fadeStart(step.help); h = fade(h, engineEvent); h.help ist die aktuelle Stufe.
export const fadeStart = (help) => ({ help: Math.round(num(help, 3, 0, 3)), run: 0, slips: 0 });
export function fade(h, e) {
  if (e.type === 'hit' && !e.assumed) {
    const run = h.run + 1;
    return run >= 12 && h.help > 0 ? { help: h.help - 1, run: 0, slips: 0 } : { ...h, run, slips: run >= 4 ? 0 : h.slips };
  }
  const slip = e.type === 'stuck' ? 2 : e.type === 'wrong' || e.type === 'miss' || (e.type === 'play' && e.skipped) ? 1 : 0;
  if (!slip) return h;
  const slips = h.slips + slip;
  return slips >= 2 ? { help: Math.min(3, h.help + 1), run: 0, slips: 0 } : { ...h, run: 0, slips };
}

// ---------- Heute ----------
export function today(index, progress, dateISO) {
  const list = (Array.isArray(index) ? index : []).filter((s) => isObj(s) && s.id), p = cleanProgress(progress), day = dayOf(dateISO) ?? 0;
  const began = (s) => p.songs[s.id] && Object.keys(p.songs[s.id].steps).length > 0;
  const sp = (s) => p.songs[s.id], level = (s) => num(s.level, 3, 1, 5);
  const last = (s) => dayOf(sp(s).last) ?? 0;
  const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  const md = new Date(day * 864e5).toISOString().slice(5, 10), xmas = md >= '11-20' || md <= '01-06', fits = (s) => xmas || s.category !== 'Weihnachten';
  const recent = (s) => (s.id === p.last ? 1 : 0);
  const going = list.filter((s) => began(s) && fits(s) && !sp(s).due).sort((a, b) => last(b) - last(a) || recent(b) - recent(a) || byId(a, b));
  const due = list.filter((s) => began(s) && fits(s) && sp(s).due && dayOf(sp(s).due) <= day)
    .sort((a, b) => (day - dayOf(sp(b).due)) / INTERVALS[sp(b).stage] - (day - dayOf(sp(a).due)) / INTERVALS[sp(a).stage] || byId(a, b));
  // Neues: knapp über dem, was sie schon kann; Weihnachtslieder nur in der Zeit
  const able = Math.max(1, ...list.filter((s) => began(s) && sp(s).due).map(level));
  const played = new Map(), hits = list.some((s) => s.hit);
  for (const s of list) if (began(s)) played.set(s.category, (played.get(s.category) || 0) + 1);
  const rank = (s) => (level(s) <= able ? able - level(s) : (level(s) - able) * 1.5 - 0.6)
    + (s.category === 'Weihnachten' ? (xmas ? -0.7 : 6) : 0) + Math.min(0.5, 0.1 * (played.get(s.category) || 0)) + (s.category === 'Eigene' ? -0.3 : 0)
    + (!hits || s.category === 'Eigene' ? 0 : s.hit ? s.hit / 1000 : 0.9); // Bekanntes zuerst
  const fresh = list.filter((s) => !began(s)).map((s, i) => ({ s, k: rank(s), i })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.s);
  const out = [], add = (from, reason, max) => { while (max-- > 0 && from.length && out.length < 3) out.push({ songId: from.shift().id, reason }); };
  add(going, 'weiter', 1); add(due, 'auffrischen', 1); add(fresh, 'neu', 1);
  add(due, 'auffrischen', 1); add(going, 'weiter', 1); add(fresh, 'neu', 3); add(due, 'auffrischen', 3); add(going, 'weiter', 3);
  return out;
}
