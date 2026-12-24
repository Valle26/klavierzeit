// Übungslogik ohne DOM und ohne Timer. Alle Zeiten von außen in ms (beliebiger Nullpunkt), Songzeit in Vierteln.
import { struck } from './music.js';

const EPS = 0.03;              // Einsätze, die enger liegen, gelten als gleichzeitig (Viertel)
const SUB = 8;                 // Rechenschritt in ms
const MAX_GAP = 3000;          // längere Aussetzer (App im Hintergrund) zählen als Pause
const RATE_MIN = 0.3, RATE_MAX = 1.3;
const LATENCY = { mic: 140, midi: 0, touch: 0 };
const EARLY_MS = 1500;         // so lange bleibt ein vorgezogener Ton gültig
const FLAM_MS = 350;           // vertauschte Reihenfolge bei präziser Eingabe
const WRONG_GAP = { mic: 700, midi: 250, touch: 250 };
const RELATED = new Set([0, 5, 7, 12, 17, 19, 24, 28, 31, 34, 36]); // Oktave, Quinte/Quarte, Obertöne
const PENDING = 0, HIT = 1, MISS = 2, SKIP = 3;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const related = (a, b) => RELATED.has(Math.abs(a - b));

export function createSession({ song, from = 0, to = song.length, hands = 'b', mode = 'wait', tempo = 0.6, accompany, latency } = {}) {
  const lat = { ...LATENCY, ...latency };
  const bpm = song.bpm > 0 ? song.bpm : 90;
  const inRange = struck(song).filter((n) => n.t >= from - 1e-6 && n.t < to - 1e-6).sort((a, b) => a.t - b.t || a.m - b.m);
  const mine = (n) => hands === 'b' || n.h === hands;
  const listen = mode === 'listen', steady = mode === 'steady', wait = !listen && !steady;
  const plays = listen ? inRange.filter((n) => accompany !== false || mine(n)) : accompany ? inRange.filter((n) => !mine(n)) : [];
  const others = inRange.filter((n) => !mine(n));

  const steps = [];
  for (const n of inRange) {
    if (!mine(n)) continue;
    let s = steps[steps.length - 1];
    if (!s || n.t - s.t > EPS) steps.push(s = { t: n.t, items: [] });
    s.items.push({ ...n, st: PENDING, wrong: 0, delay: 0, late: 0, assumed: false });
  }
  const judged = listen ? [] : steps;

  let base = clamp(tempo, 0.1, 2);
  let rate, state = 'paused', started = false, before = 'run';
  let offset = 0, lastNow = 0, clk = 0;           // clk = aktive Zeit in ms (ohne Pausen)
  let pos = from, vel = 0;
  let idx = 0, playIdx = 0, stepIdx = 0, beatAt = 0, beats = [];
  let anchorT = 0, anchorPos = from;              // ihre musikalische Uhr: zuletzt gespielte Stelle
  let estimate = false;                           // letzter Abstand taugt zur Temposchätzung
  let early = [], trail = [], budget = 2.5, lastSource = 'mic';
  let over = 0;                                   // Zeit nach dem Ende, in der letzte Töne noch eintreffen dürfen
  let progressAt = 0, stuckLevel = 0, stuckCount = 0, wrongCount = 0, lastWrong = -1e9;
  let strikes = new Map(), recent = [], ran = 0, flowScores = new Map();
  let events = [];

  const emit = (e) => { events.push(e); };
  const parts = song.tempi || [], pace = (t) => { let f = 1; for (const [a, x] of parts) { if (a > t + 1e-6) break; f = x; } return f; }; // langsame Einleitung, schnelle Coda
  const speed = (r = rate, t = Math.max(from, pos)) => bpm * pace(t) * r / 60000;    // Viertel pro ms
  const pendingOf = (s) => s ? s.items.filter((i) => i.st === PENDING) : [];
  const brief = (i) => ({ n: i.n, m: i.m, h: i.h, f: i.f });

  // ---------- Taktschläge ----------
  function barAt(t) {
    const bars = song.bars && song.bars.length ? song.bars : [0];
    let b = 0;
    while (b + 1 < bars.length && bars[b + 1] <= t + 1e-6) b++;
    let [num, den] = song.time || [4, 4];
    for (const [i, a, c] of song.times || []) if (i <= b) { num = a; den = c; }
    const len = num * 4 / den, end = b + 1 < bars.length ? bars[b + 1] : bars[b] + len;
    // Auftakt- und verkürzte Anfangstakte zählen vom gedachten Taktanfang
    const start = b === 0 && end - bars[0] < len - 1e-6 && bars.length > 1 ? end - len : bars[b];
    let beat = den === 8 && num % 3 === 0 && num > 3 ? 1.5 : den >= 8 ? 4 / den : 1;
    if (beat === 1.5 && 1.5 / speed(base, bars[b]) > 1100) beat = 0.5;
    return { start, end, len, beat };
  }
  let gate = null;
  function makeBeats() {
    const out = [], bar = barAt(from);
    let phase = from - bar.start, lead = phase > 1e-6 ? phase : bar.len;
    if (phase > 1e-6 && lead < Math.min(3 * bar.beat, bar.len) - 1e-6) lead += bar.len;
    const at0 = steady ? from - lead : from;
    // Einzähler
    if (steady) for (let t = at0, k = 0; t < from - 1e-6; k++, t = at0 + k * bar.beat) {
      const inBar = ((t - bar.start) % bar.len + bar.len) % bar.len, z = inBar > bar.len - 1e-6 ? 0 : inBar;
      out.push({ t, strong: z < 1e-6, n: Math.round(z / bar.beat) + 1, count: true });
    }
    for (let t = from, guard = 0; t < to - 1e-6 && guard < 5000; guard++) {
      const b = barAt(t);
      let k = Math.ceil((t - b.start) / b.beat - 1e-6), x = b.start + k * b.beat;
      if (!(b.end > t)) break;
      for (; x < Math.min(b.end, to) - 1e-6; k++, x = b.start + k * b.beat) out.push({ t: x, strong: k === 0, n: k + 1, count: false });
      t = Math.max(b.end, t + 1e-3);
    }
    return { out, at0 };
  }

  // ---------- Töne der App ----------
  function sound(n, extra) {
    const strong = beats.some((b) => b.strong && Math.abs(b.t - n.t) < EPS);
    const vel = (listen ? (n.h === 'r' ? 0.74 : 0.5) : 0.46) + (strong ? 0.05 : 0);
    emit({ type: 'play', m: n.m, d: n.d, h: n.h, vel, n: n.n, t: n.t, ms: Math.round(n.d / speed(rate, n.t)), ...extra });
    remember(n.m, true);
  }
  function flushPlays(t) { while (playIdx < plays.length && plays[playIdx].t <= t) sound(plays[playIdx++]); }
  function remember(m, app = false) {
    recent = recent.filter((r) => clk - r.at < 2000);
    recent.push({ m, at: clk, app });
  }

  // ---------- Ablauf ----------
  const target = () => idx < steps.length ? steps[idx].t : to;
  const beatMs = () => 1 / speed();
  const hitWindow = () => clamp(0.35 * beatMs(), 220, 600);

  function advance(until) {
    while (clk < until - 1e-9 && (state === 'run' || state === 'wait' || state === 'count')) {
      const dt = Math.min(SUB, until - clk);
      clk += dt;
      if (state !== 'count') ran += dt;
      if (wait) moveWait(dt); else moveSteady(dt);
    }
    if (clk < until) clk = until;
  }

  function moveWait(dt) {
    const goal = target(), s = steps[idx];
    let v = speed();
    if (!s && playIdx >= plays.length) v = Math.max(v, (goal - anchorPos) / 2500); // Schlusston nicht endlos aushalten
    const ideal = Math.min(goal, anchorPos + (clk - anchorT) * v);
    let want = v + clamp((ideal - pos) / 150, 0, 0.009);
    want = Math.min(want, Math.max(0.35 * v, (goal - pos) / 40));                  // weich ankommen
    vel += (want - vel) * (1 - Math.exp(-dt / 45));
    const was = pos;
    pos = Math.min(goal, pos + Math.max(0, vel) * dt);
    if (goal - pos < 1e-4) { pos = goal; vel = 0; }
    if (pos === goal && was < goal) progressAt = Math.max(progressAt, clk);
    // Begleitung: vor dem Halt beim Überfahren, genau am Halt erst zusammen mit ihr
    flushPlays(s ? Math.min(pos, goal - EPS - 1e-9) : pos);
    if (s && s.first != null && clk - s.first >= 120) flushPlays(goal + EPS);
    // vorgezogene Töne, die doch keine waren
    const tail = early.find((e) => e.src === 'mic' && e.step === steps.length - 1 && idx === e.step - 1 && clk - e.at >= 1000);
    if (tail) {                                    // vorletzter Ton überhört, Schlusston gehört: kommt nichts mehr, ist sie fertig
      const cur = steps[idx];
      if (assume(cur.first != null ? cur.strike : (anchorT + tail.strike) / 2)) return;
    }
    early = early.filter((e) => {
      const age = clk - e.at;
      if (e.flam && !(s && s.first != null)) {
        if (age < FLAM_MS) return true;
        wrong(e.m, e.src);
        return false;
      }
      return age < EARLY_MS;
    });
    if (!s) { if (pos >= to - 1e-9) finish(); return; }
    state = pos >= goal - 1e-9 ? 'wait' : 'run';
    if (state === 'wait') {
      const idle = clk - progressAt, scale = clamp(beatMs() / 1000, 0.75, 1.5);
      const level = idle >= 9000 * scale ? 2 : idle >= 4000 * scale ? 1 : 0;
      while (stuckLevel < level) {
        stuckLevel++;
        if (!s.stuck) { s.stuck = true; stuckCount++; }
        emit({ type: 'stuck', level: stuckLevel });
      }
    }
  }

  function moveSteady(dt) {
    vel += (speed() - vel) * (1 - Math.exp(-dt / 60));
    pos = Math.min(to, pos + vel * dt);
    while (beatAt < beats.length && beats[beatAt].t <= pos + 1e-9) { const b = beats[beatAt++]; emit({ type: 'beat', t: b.t, strong: b.strong, n: b.n, count: b.count }); }
    if (state === 'count' && pos >= (gate ?? from) - 1e-9) state = 'run';
    flushPlays(pos + 1e-9);
    while (stepIdx < steps.length && steps[stepIdx].t <= pos + 1e-9) emit({ type: 'step', t: steps[stepIdx++].t });
    if (steady) {
      // Bis der Ton auch über das Mikrofon noch hätte ankommen können, gilt nichts als verpasst.
      const slack = hitWindow() + (lastSource === 'mic' ? 260 : 20), behind = over * speed();
      while (idx < steps.length && (pos + behind - steps[idx].t) / speed() > slack) {
        for (const i of steps[idx].items) if (i.st === PENDING) { i.st = MISS; flowScores.set(i.n, 0); emit({ type: 'miss', n: i.n }); }
        idx++;
      }
    }
    if (pos >= to - 1e-9) {
      over += dt;
      if (!steady || idx >= steps.length || steps.slice(idx).every((s) => !pendingOf(s).length)) finish();
    }
  }

  function finish() {
    if (state === 'done') return;
    flushPlays(Infinity);
    pos = to; vel = 0; state = 'done'; early = [];
    emit({ type: 'done', stats: stats() });
  }

  // ---------- Treffer ----------
  function hit(i, strike, late, assumed = false) {
    i.st = HIT; i.late = late; i.assumed = assumed;
    if (!assumed) { budget = Math.min(4, budget + 0.35); remember(i.m); strikes.set(i.m, clk); }
    emit({ type: 'hit', n: i.n, m: i.m, late: Math.round(late), ...(assumed ? { assumed: true } : {}) });
  }

  function hitWait(items, strike) {
    const s = steps[idx], first = s.first == null;
    const arrive = anchorT + (s.t - anchorPos) / speed(), late = strike - arrive;
    if (first) {
      s.first = clk; s.strike = strike;
      const dt = strike - anchorT, dq = s.t - anchorPos;
      if (estimate && dt > 60 && dq > EPS) learnTempo(dq, dt, late);
      s.delay = idx === 0 || !estimate ? Math.max(0, Math.min(late, 1200)) : Math.max(0, late);
      s.lead = idx === 0 || !estimate;
    }
    for (const i of items) { hit(i, strike, late); i.delay = Math.max(i.delay, s.lead ? 0 : Math.max(0, late)); }
    progressAt = clk; stuckLevel = 0; trail = [];
    if (!pendingOf(s).length) complete(strike);
  }

  // Ihr Tempo aus den Abständen; Reaktionszeit nach der Ankunft wird halb verziehen, Suchen kaum gewertet
  function learnTempo(dq, dt, late) {
    const own = dq / (dt - 0.5 * clamp(late, 0, 300)) / speed(), l = Math.log(own);
    let r = Math.log(rate) + (l < -0.7 ? 0.1 : 0.35) * clamp(l, -0.7, 0.6);
    if (r < Math.log(base)) r += 0.15 * (Math.log(base) - r);
    rate = clamp(Math.exp(r), RATE_MIN, RATE_MAX);
  }

  function complete(strike, skipped = false) {
    const s = steps[idx];
    if (!skipped && !s.lead) flowScores.set(s.items[0].n, s.assumed && s.first == null ? null : clamp(1 - ((s.delay || 0) - 450) / 2500, 0, 1));
    flushPlays(s.t + EPS);
    emit({ type: 'step', t: s.t });
    anchorT = Math.max(anchorT, strike); anchorPos = s.t;
    estimate = !skipped;
    if (state === 'wait') state = 'run';
    idx++; progressAt = clk; stuckLevel = 0;
    const mineNow = early.filter((e) => e.step === idx);
    early = early.filter((e) => e.step > idx);
    const next = steps[idx];
    if (!next || !mineNow.length) return;
    for (const e of mineNow) {
      const items = pendingOf(next).filter((i) => i.m === e.want);
      if (items.length && steps[idx] === next) hitWait(items, Math.max(anchorT, e.strike));
    }
  }

  // Wieder einsteigen: Passen ihre letzten Anschläge der Reihe nach zu späteren Schritten, ist sie schon dort.
  // Je mehr Schritte dazwischen fehlen, desto mehr passende Anschläge sind nötig.
  function rejoin() {
    const cur = trail[trail.length - 1];
    for (let k = 1; k <= 3; k++) {
      const len = k === 1 ? 2 : 3, end = idx + k + len - 1;
      if (end >= steps.length) return false;
      const path = [cur];
      if (!steps[end].items.some((i) => i.m === cur.m)) continue;
      for (let j = end - 1, x = trail.length - 2; j >= idx + k; j--) {
        const gap = gapMs(steps[j], steps[j + 1]), after = path[0];
        while (x >= 0 && !(steps[j].items.some((i) => i.m === trail[x].m) && after.at - trail[x].at >= 0.4 * gap)) x--;
        if (x < 0 || after.at - trail[x].at > 2.5 * gap + 500) break;
        path.unshift(trail[x--]);
      }
      if (path.length < len) continue;
      let cost = 0;
      for (let j = idx; j < end; j++) cost += j < idx + k && steps[j].first == null ? 1 : pendingOf(steps[j]).length - (j < idx + k ? 0 : 1);
      if (cost > budget) return false;
      budget -= cost;
      const goal = idx + k, t0 = anchorT, p0 = anchorPos, first = path[0], notes = trail;
      early = []; trail = [];
      const fill = (strike) => { const s = steps[idx]; s.assumed = true; for (const i of pendingOf(s)) hit(i, strike, 0, true); complete(strike); };
      while (idx < goal) fill(steps[idx].first != null ? steps[idx].strike : t0 + Math.max(0, first.strike - t0) * clamp((steps[idx].t - p0) / Math.max(EPS, steps[goal].t - p0), 0, 1));
      for (let j = 0; j < path.length; j++) {
        const at = idx, until = j + 1 < path.length ? path[j + 1].at : Infinity;
        for (const n of notes) {                   // dazu alles, was zum selben Akkord gehörte
          if (n.at < path[j].at || n.at >= until || idx !== at) continue;
          const items = pendingOf(steps[at]).filter((i) => i.m === n.m);
          if (items.length) hitWait(items, Math.max(anchorT, n.strike));
        }
        if (idx === at && j + 1 < path.length) fill(Math.max(anchorT, path[j].strike));
      }
      return true;
    }
    return false;
  }

  // Das Mikrofon überhört Töne. Spielt sie erkennbar weiter, gilt der überhörte Ton als gespielt –
  // aber nur begrenzt oft, damit eine ganz ausgelassene Hand auffällt.
  function assume(strike) {
    const s = steps[idx], open = pendingOf(s);
    if (budget < open.length) return false;
    budget -= open.length;
    s.assumed = true;
    for (const i of open) hit(i, strike, 0, true);
    complete(strike);
    return true;
  }

  const gapMs = (a, b) => a && b ? (b.t - a.t) / speed() : 600;

  function find(items, m, src) {
    const exact = items.filter((i) => i.m === m);
    if (exact.length || src !== 'mic') return exact;
    // Mikrofon irrt sich gern um eine Oktave; nur glauben, wenn nichts Klingendes den Ton erklärt
    if (recent.some((r) => clk - r.at < 1500 && related(r.m, m))) return [];
    const oct = items.filter((i) => Math.abs(i.m - m) === 12);
    return oct.length ? oct.filter((i) => i.m === oct[0].m) : [];
  }

  function onWait(m, strike, src) {
    const s = steps[idx];
    if (!s) return;
    const now = find(pendingOf(s), m, src);
    if (now.length) return hitWait(now, strike);
    const mic = src === 'mic', next = steps[idx + 1];
    if (s.items.some((i) => i.m === m)) {          // Akkord noch einmal angeschlagen: Dann fehlt ihr nichts, das Mikrofon hat einen Ton überhört
      if (mic && s.first != null && clk - s.first >= 500) assume(s.strike);
      return;
    }
    if (mic) {
      trail = trail.filter((x) => clk - x.at < 8000);
      trail.push({ m, strike, at: clk });
      if (rejoin()) return;
    }
    const e1 = next && next.items.find((i) => i.m === m);
    if (e1) {
      early = early.filter((e) => !(e.step === idx + 1 && e.want === m));
      early.push({ step: idx + 1, want: m, m, strike, at: clk, src, flam: !mic && s.first == null });
      if (mic && s.first != null && clk - s.first >= 0.4 * gapMs(s, next)) assume(s.strike);
      return;
    }
    wrong(m, src);
  }

  function onSteady(m, strike, src) {
    const v = speed(), sp = pos + over * v - (clk - strike) * vel, w = hitWindow() + (src === 'mic' ? 110 : 0);
    let best = null, near = null;
    for (const s of steps) {
      if (s.t > sp + 3) break;
      if (s.t < sp - 3) continue;
      const open = pendingOf(s), dist = Math.abs(s.t - sp);
      if (open.length && (!near || dist < near.dist)) near = { s, dist };
      if (dist / v > w || !open.length) continue;
      const items = find(open, m, src);
      if (items.length && (!best || dist < best.dist)) best = { items, dist, s };
    }
    if (best) {
      const late = (sp - best.s.t) / v;
      for (const i of best.items) {
        hit(i, strike, late);
        i.delay = Math.abs(late);
        flowScores.set(i.n, clamp(1 - 0.5 * (Math.abs(late) - 0.15 * beatMs()) / Math.max(60, w - 0.15 * beatMs()), 0.5, 1));
      }
      return;
    }
    if (state === 'count') return;
    if (steps.some((s) => Math.abs(s.t - sp) < 1.25 && s.items.some((i) => i.m === m))) return; // richtig, nur zu früh/spät
    wrong(m, src, near ? near.s : null);
  }

  function wrong(m, src, s = steps[idx]) {
    if (clk - lastWrong < (WRONG_GAP[src] ?? 250)) return;
    const open = pendingOf(s);
    if (!open.length) return;
    if (others.some((o) => o.m === m && o.t < pos + 1.25 && o.t + o.d > pos - 1)) return;        // sie spielt die andere Hand mit
    if (src === 'mic') {
      const ahead = [idx, idx + 1, idx + 2].flatMap((k) => steps[k] ? steps[k].items : []);
      if (open.concat(ahead).some((i) => related(i.m, m))) return;
      if (recent.some((r) => clk - r.at < 2000 && related(r.m, m))) return;
    }
    lastWrong = clk; wrongCount++;
    open.reduce((a, b) => Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a).wrong++;
    emit({ type: 'wrong', m, want: open.map((i) => i.m) });
  }

  // ---------- Statistik ----------
  function stats() {
    let hits = 0, missed = 0, skipped = 0, assumed = 0;
    const perNote = {};
    for (const s of judged) for (const i of s.items) {
      if (i.st === HIT) { hits++; if (i.assumed) assumed++; } else if (i.st === MISS) missed++; else if (i.st === SKIP) skipped++;
      if (i.st !== PENDING || i.wrong) perNote[i.n] = { wrong: i.wrong, delay: Math.round(i.delay), ...(i.st === MISS || i.st === SKIP ? { missed: 1 } : {}), ...(i.assumed ? { assumed: 1 } : {}) };
    }
    const all = hits + missed + skipped + wrongCount * (lastSource === 'mic' ? 0.4 : 1);
    const f = [...flowScores.values()].filter((x) => x != null);
    return {
      hits, wrong: wrongCount, missed, skipped, stuck: stuckCount, assumed,
      accuracy: all ? hits / all : 1, flow: f.length ? f.reduce((a, b) => a + b, 0) / f.length : 1, took: Math.round(ran), perNote,
    };
  }

  // ---------- Uhr ----------
  // liefert die aktive Zeit zu nowMs; ältere Zeitstempel sind erlaubt und drehen nichts zurück
  function at(nowMs) {
    if (nowMs - lastNow > MAX_GAP) offset += nowMs - lastNow - MAX_GAP;
    if (nowMs > lastNow) lastNow = nowMs;
    return nowMs - offset;
  }
  const active = () => started && (state === 'run' || state === 'wait' || state === 'count');

  function place(t) {
    pos = t; vel = steady || listen ? speed() : 0; over = 0;
    idx = steps.findIndex((s) => s.t >= t - EPS); if (idx < 0) idx = steps.length;
    stepIdx = idx;
    playIdx = plays.findIndex((n) => n.t >= t - EPS); if (playIdx < 0) playIdx = plays.length;
    beatAt = beats.findIndex((b) => b.t >= t - EPS); if (beatAt < 0) beatAt = beats.length;
    for (const s of steps.slice(idx)) {
      s.first = null; s.assumed = false; s.stuck = false;
      for (const i of s.items) { i.st = PENDING; i.assumed = false; flowScores.delete(i.n); }
    }
    early = []; trail = []; strikes.clear(); recent = [];
    anchorT = clk; anchorPos = t; estimate = false; progressAt = clk; stuckLevel = 0;
    if (state !== 'paused') state = 'run';
  }

  const api = {
    start(nowMs) {
      gate = null;
      started = true; offset = nowMs; lastNow = nowMs; clk = 0; ran = 0;
      rate = wait ? clamp(base, RATE_MIN, RATE_MAX) : base;
      const b = makeBeats(); beats = b.out;
      wrongCount = 0; stuckCount = 0; lastWrong = -1e9; budget = 2.5; lastSource = 'mic';
      flowScores.clear(); events = [];
      for (const s of steps) for (const i of s.items) { i.wrong = 0; i.delay = 0; }
      state = 'run';
      place(from);
      if (!listen && !steps.length) return finish();
      if (listen && !plays.length) return finish();
      if (steady) { pos = b.at0; beatAt = 0; state = 'count'; }
      if (wait) { if (target() <= from + 1e-9) state = 'wait'; }
      else { // Schlag und Töne auf dem allerersten Punkt sofort
        moveSteady(0);
      }
    },
    tick(nowMs) { if (active()) advance(at(nowMs)); },
    noteOn(m, nowMs, source = 'touch') {
      if (!active() || listen) return;
      const t = at(nowMs);
      advance(t);
      if (!active()) return;
      lastSource = source;
      const prev = strikes.get(m), gap = steps[idx] && steps[idx - 1] ? gapMs(steps[idx - 1], steps[idx]) : 600;
      const dead = source === 'mic' ? clamp(0.35 * gap, 100, 220) : 35;     // derselbe Anschlag, doppelt gemeldet
      if (prev != null && clk - prev < dead) return;
      if (source === 'mic' && recent.some((r) => r.app && r.m === m && clk - r.at < 280)) return; // Echo der Begleitung
      strikes.set(m, clk);
      const strike = Math.max(0, t - (lat[source] ?? 0));
      if (wait) onWait(m, Math.max(strike, anchorT), source); else onSteady(m, strike, source);
    },
    noteOff() {},
    skip(nowMs) {
      if (!active() || !wait) return;
      advance(at(nowMs));
      const s = steps[idx];
      if (!active() || !s) return;
      flushPlays(s.t - EPS - 1e-9);
      for (const i of pendingOf(s)) { i.st = SKIP; if (accompany) sound(i, { skipped: true }); }
      flowScores.set(s.items[0].n, 0);
      complete(clk, true);
    },
    pause(nowMs) {
      if (!active()) return;
      advance(at(nowMs));
      if (state === 'done') return;
      before = state; state = 'paused';
    },
    resume(nowMs) {
      if (!started || state !== 'paused') return;
      offset = nowMs - clk; lastNow = nowMs; state = before;
      // Wer im festen Takt unterbrochen hat, bekommt den angefangenen Takt neu und davor einen zum Einzählen
      if (steady && state === 'run' && pos < to - 1e-6) {
        const b = barAt(Math.max(from, pos)), t0 = Math.max(from, b.start), extra = [];
        place(t0); for (let k = 0, t = t0 - b.len; t < t0 - 1e-6; k++, t = t0 - b.len + k * b.beat) extra.push({ t, strong: k === 0, n: k + 1, count: true });
        beats = [...extra, ...beats.slice(beatAt).filter((x) => !x.count)]; beatAt = 0; gate = t0; pos = anchorPos = t0 - b.len; vel = speed(); state = 'count';
      }
    },
    seek(t, nowMs) {
      if (!started) return;
      if (active()) advance(at(nowMs)); else if (state === 'done') { offset = nowMs - clk; lastNow = nowMs; }
      if (!steps.length && !listen) return;
      place(clamp(t, from, to));
      if (state === 'paused') before = 'run';
    },
    setTempo(x, nowMs) {
      if (nowMs != null && active()) advance(at(nowMs));
      base = clamp(x, 0.1, 2);
      if (!started) return;
      rate = wait ? clamp(base, RATE_MIN, RATE_MAX) : base;
      anchorT = clk; anchorPos = pos;
      estimate = false;
    },
    drain() { const e = events; events = []; return e; },
    get pos() { return pos; },
    get state() { return state; },
    get tempo() { return started ? rate : base; },
    get expected() { return started && state !== 'done' && !listen ? pendingOf(steps[currentStep()]).map(brief) : []; },
    get next() { return started && state !== 'done' && !listen ? pendingOf(steps[currentStep() + 1]).map(brief) : []; },
    get stats() { return stats(); },
    from, to, mode, hands,
  };
  function currentStep() {
    if (wait) return idx;
    let k = idx;
    const w = hitWindow() * speed();
    while (k < steps.length && (!pendingOf(steps[k]).length || steps[k].t < pos - w)) k++;
    return k;
  }
  return api;
}
