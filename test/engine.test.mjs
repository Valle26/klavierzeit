import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createSession } from '../js/engine.js';
import { struck, unpack } from '../js/music.js';

const dir = new URL('../songs/', import.meta.url);
const songs = readdirSync(dir).filter((f) => f.endsWith('.json') && !/^(lib-|library-index|index|pop\.json)/.test(f)).map((f) => unpack(JSON.parse(readFileSync(new URL(f, dir)))));

const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Kleiner Testsong: rechte Hand [t,m] bzw. [t,d,m], linke ebenso
function make(r, l = [], extra = {}) {
  const N = (h) => (x) => x.length === 2 ? { t: x[0], d: 1, m: x[1], h, f: 1 } : { t: x[0], d: x[1], m: x[2], h, f: 1, ...(x[3] ? { tie: 1 } : {}) };
  const notes = [...r.map(N('r')), ...l.map(N('l'))].sort((a, b) => a.t - b.t || a.m - b.m);
  const length = Math.ceil(Math.max(...notes.map((n) => n.t + n.d)) / 4) * 4;
  return { id: 'x', time: [4, 4], pickup: 0, bpm: 60, length, bars: Array.from({ length: length / 4 }, (_, i) => i * 4), notes, ...extra };
}
const types = (ev, t) => ev.filter((e) => e.type === t);

// Führt eine Sitzung mit simulierter Spielerin bis zum Ende
function run(song, opts, player, { dt = 16, seed = 1, maxMs = 1.8e6 } = {}) {
  const rand = rng(seed), s = createSession({ song, ...opts });
  const events = [];
  let now = 1000, last;
  s.start(now); last = s.pos;
  const p = player({ s, song, rand, opts, t0: now });
  let maxStep = 0;
  while (s.state !== 'done') {
    now += typeof dt === 'function' ? dt(rand) : dt;
    p(now);
    s.tick(now);
    const ev = s.drain(); events.push(...ev);
    assert.ok(s.pos >= last - 1e-9, `pos lief zurück: ${last} -> ${s.pos}`);
    maxStep = Math.max(maxStep, s.pos - last); last = s.pos;
    assert.ok(now < maxMs, `Sitzung endet nicht: ${song.id} ${JSON.stringify(opts)} pos ${s.pos}`);
  }
  events.push(...s.drain());
  assert.equal(types(events, 'done').length, 1);
  assert.equal(s.expected.length, 0);
  return { s, events, stats: types(events, 'done')[0].stats, ms: now - 1000, maxStep };
}
const groups = (song, { from = 0, to = song.length, hands = 'b' }) => {
  const out = [];
  for (const n of struck(song)) if (n.t >= from - 1e-6 && n.t < to - 1e-6 && (hands === 'b' || n.h === hands)) {
    const g = out[out.length - 1];
    if (g && n.t - g.t < 0.03) g.ms.push(n.m); else out.push({ t: n.t, ms: [n.m] });
  }
  return out;
};

// Spielt im eigenen Tempo durch, ohne auf die Anzeige zu achten; steady: `lead` ms nach Beginn
const free = ({ tempo = 0.6, jitter = 0, source = 'midi', roll = 0, lead = 0 } = {}) => ({ s, song, rand, opts, t0 }) => {
  const per = 60000 / (song.bpm * tempo), from = opts.from ?? 0, q = [];
  const all = groups(song, opts);
  for (const [k, g] of all.entries()) {
    const width = Math.min(roll, k + 1 < all.length ? (all[k + 1].t - g.t) * per * 0.6 : roll); // Akkord ist vor dem nächsten Ton fertig
    const t = t0 + lead + (g.t - from) * per + (rand() - 0.5) * 2 * jitter;
    const ms = [...g.ms].sort(() => rand() - 0.5);
    ms.forEach((m, i) => q.push([Math.max(t0, t + (ms.length > 1 ? i * width / (ms.length - 1) : 0)), m]));
  }
  q.sort((a, b) => a[0] - b[0]);
  return (now) => { while (q.length && q[0][0] <= now) { const [t, m] = q.shift(); s.noteOn(m, t, source); } };
};
// Wartet auf die Anzeige und sucht dann die Taste
const hesitant = ({ min = 200, max = 2500, wrongs = 0.1, source = 'touch' } = {}) => ({ s, rand }) => {
  let at = null;
  return (now) => {
    if (s.state !== 'wait') { at = null; return; }
    if (at == null) at = now + min + rand() * (max - min);
    if (now < at) return;
    at = null;
    const e = s.expected[0];
    if (rand() < wrongs) s.noteOn(e.m + (rand() < 0.5 ? 1 : -2), now, source); else s.noteOn(e.m, now, source);
  };
};
// Mikrofon: 80–250 ms spät, 8 % überhört, 5 % Geistertöne; hängt es, drückt sie „Weiter“
const mic = ({ tempo = 0.55, miss = 0.08, ghost = 0.05 } = {}) => ({ s, song, rand }) => {
  let next = null, key = '', since = 0;
  const q = [];
  const strike = (now, m) => {
    if (rand() >= miss) q.push([now + 80 + rand() * 170, m]);
    if (rand() < ghost) q.push([now + 60 + rand() * 500, rand() < 0.5 ? m + [12, 19, -12, 7][Math.floor(rand() * 4)] : 40 + Math.floor(rand() * 45)]);
  };
  return (now) => {
    const e = s.expected, k = e.map((x) => x.n).join();
    if (k !== key) { key = k; since = now; next = null; }
    if (e.length && next == null && s.pos >= 0) next = now + (s.state === 'wait' ? 200 : Math.max(100, 60000 / (song.bpm * tempo) * 0.6));
    if (e.length && next != null && now >= next) { for (const x of e) strike(now, x.m); next = now + 2000; }
    if (now - since > 6000) { s.skip(now); since = now; }
    q.sort((a, b) => a[0] - b[0]);
    while (q.length && q[0][0] <= now) s.noteOn(q.shift()[1], now, 'mic');
  };
};

const scale = make([[0, 60], [1, 62], [2, 64], [3, 65], [4, 67], [5, 67], [6, 65], [7, 64]], [[0, 4, 48], [4, 2, 43], [6, 2, 48]]);

test('wait: gleitet, hält am Einsatz und geht nach dem Treffer weiter', () => {
  const s = createSession({ song: scale, hands: 'r', mode: 'wait', tempo: 0.6 });
  s.start(0); assert.equal(s.state, 'wait');
  assert.deepEqual(s.expected.map((e) => e.m), [60]);
  s.tick(500); assert.equal(s.pos, 0);
  s.noteOn(60, 500, 'midi'); assert.deepEqual(s.expected.map((e) => e.m), [62]);
  s.tick(1000); assert.ok(s.pos > 0.15 && s.pos < 0.5, 'gleitet: ' + s.pos); assert.equal(s.state, 'run');
  s.tick(3000); assert.equal(s.pos, 1); assert.equal(s.state, 'wait');
  const e = s.drain(); assert.deepEqual(e.map((x) => x.type), ['hit', 'step']);
});

test('wait: perfekt, vorauseilend, zögernd, gerollt – alle kommen an', () => {
  const chords = make([[0, 60], [0, 64], [0, 67], [2, 60], [2, 65], [2, 69], [4, 59], [4, 65], [4, 67], [6, 60], [6, 64], [6, 67]], [[0, 2, 48], [4, 4, 43]]);
  const a = run(scale, { hands: 'b', tempo: 0.6 }, free());
  assert.equal(a.stats.hits, 11); assert.equal(a.stats.wrong, 0); assert.equal(a.stats.accuracy, 1); assert.ok(a.stats.flow > 0.95);
  assert.ok(Math.abs(a.s.tempo - 0.6) < 0.1);
  const b = run(scale, { hands: 'r', tempo: 0.4 }, free({ tempo: 1.2, jitter: 40 }));
  assert.equal(b.stats.hits, 8); assert.ok(b.s.tempo > 0.7, 'folgt ihrem Tempo: ' + b.s.tempo);
  assert.ok(b.maxStep < 0.2, 'kein Sprung: ' + b.maxStep);
  const c = run(scale, { hands: 'r', tempo: 0.6 }, hesitant({ min: 1500, max: 5000 }));
  assert.equal(c.stats.hits, 8); assert.ok(c.stats.flow < 0.7); assert.ok(c.s.tempo >= 0.3);
  const d = run(chords, { hands: 'b', tempo: 0.5 }, free({ tempo: 0.4, roll: 1400 }));
  assert.equal(d.stats.hits, 14); assert.equal(d.stats.wrong, 0);
});

test('wait: eine pünktliche Mitspielerin bremst das Tempo nicht in den Keller', () => {
  const long = make(Array.from({ length: 48 }, (_, i) => [i, 60 + (i % 5)]));
  const r = run(long, { hands: 'r', tempo: 0.6 }, hesitant({ min: 180, max: 320, wrongs: 0 }));
  assert.ok(r.s.tempo > 0.4, 'Tempo ' + r.s.tempo);
});

test('wait: gleiche Töne brauchen je einen frischen Anschlag', () => {
  const rep = make([[0, 60], [1, 60], [2, 60], [3, 60]]);
  const s = createSession({ song: rep, hands: 'r' });
  s.start(0); s.noteOn(60, 100, 'mic'); s.noteOn(60, 140, 'mic'); s.noteOn(60, 190, 'mic');
  assert.equal(s.stats.hits, 1);
  s.noteOn(60, 700, 'mic'); assert.equal(s.stats.hits, 2);
  s.noteOn(60, 1000, 'midi'); s.noteOn(60, 1100, 'midi'); assert.equal(s.stats.hits, 4);
});

test('wait: vorgezogener Ton des nächsten Schritts zählt, sobald der Akkord komplett ist', () => {
  const s = createSession({ song: make([[0, 60], [0, 64], [1, 67], [2, 69]]), hands: 'r' });
  s.start(0); s.noteOn(60, 100, 'midi'); s.noteOn(67, 300, 'midi'); s.noteOn(64, 400, 'midi');
  assert.equal(s.stats.hits, 3); assert.equal(s.stats.wrong, 0);
  assert.deepEqual(s.expected.map((e) => e.m), [69]);
});

test('wait: ausgelassener Ton bei MIDI ist nach kurzer Zeit ein Fehlgriff und hält nichts auf', () => {
  const s = createSession({ song: scale, hands: 'r' });
  s.start(0); s.noteOn(62, 100, 'midi'); s.tick(200); assert.equal(s.stats.wrong, 0);
  s.tick(600); assert.equal(s.stats.wrong, 1); assert.deepEqual(s.expected.map((e) => e.m), [60]);
  s.noteOn(60, 700, 'midi'); assert.deepEqual(s.expected.map((e) => e.m), [62]);
});

test('Mikrofon: überhörte Töne werden beim Weiterspielen angenommen, eine fehlende Hand nicht', () => {
  const s = createSession({ song: scale, hands: 'r' });
  s.start(0); s.noteOn(60, 200, 'mic');            // 62 überhört
  s.noteOn(64, 2600, 'mic'); s.noteOn(65, 3700, 'mic');
  assert.equal(s.stats.hits, 4); assert.equal(s.stats.assumed, 1); assert.deepEqual(s.expected.map((e) => e.m), [67]);
  const both = make([0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t, 60 + t]), [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t, 41 + (t % 2)]));
  const b = createSession({ song: both, hands: 'b' });
  b.start(0);
  for (let t = 0; t < 8; t++) b.noteOn(60 + t, 200 + t * 1500, 'mic');
  assert.ok(b.stats.assumed <= 4 && b.pos < 6 && b.state !== 'done');
});

test('Mikrofon: steigt nach mehreren überhörten Schritten wieder ein, auch bei Tonwiederholung und am Schluss', () => {
  const go = (list, keep) => { const s = createSession({ song: make(list.map((m, t) => [t, m])), hands: 'r' }); s.start(0); let t = 200; list.forEach((m, i) => { if (keep(i)) s.noteOn(m, t, 'mic'); t += 1500; for (let x = t - 1480; x < t; x += 20) s.tick(x); }); return s; };
  const a = go([60, 62, 64, 65, 67, 69], (i) => i !== 1 && i !== 2); assert.equal(a.stats.assumed, 2); assert.equal(a.expected.length, 0);
  const b = go([60, 64, 64, 64, 65, 67, 60], (i) => i !== 0); assert.equal(b.expected.length, 0); assert.equal(b.stats.wrong, 0);
  const c = go([60, 62, 64], (i) => i !== 1); assert.equal(c.expected.length, 0);
});

test('Mikrofon: Oktave wird verziehen, Verwandtes nie als falsch gemeldet, höchstens alle 700 ms', () => {
  const s = createSession({ song: scale, hands: 'r' });
  s.start(0); s.noteOn(72, 200, 'mic'); assert.equal(s.stats.hits, 1, 'Oktavfehler');
  s.noteOn(60, 260, 'mic'); assert.equal(s.stats.hits, 1);
  s.tick(2500); s.drain();
  for (const m of [74, 50, 69, 55, 81, 86]) s.noteOn(m, 5000 + m * 20, 'mic');
  assert.equal(types(s.drain(), 'wrong').length, 0);
  const w = createSession({ song: make([[0, 60], [1, 60]]), hands: 'r' });
  w.start(0); w.noteOn(61, 1000, 'mic'); w.noteOn(63, 1300, 'mic'); w.noteOn(66, 1600, 'mic'); w.noteOn(61, 1900, 'mic');
  const e = types(w.drain(), 'wrong'); assert.equal(e.length, 2); assert.deepEqual(e[0], { type: 'wrong', m: 61, want: [60] });
});

test('gebundene Folgenoten werden nie verlangt, auch nicht am Abschnittsanfang', () => {
  const tied = make([[0, 60], [2, 2, 64, 1], [4, 2, 64], [6, 65]]);
  const a = run(tied, { hands: 'r' }, free()); assert.equal(a.stats.hits, 3);
  const b = run(tied, { hands: 'r', from: 4, to: 8 }, free()); assert.equal(b.stats.hits, 1);
});

test('Begleitung: kommt mit ihr, wartet mit ihr, verliert nichts – bei jedem Tickabstand', () => {
  const song = make([[0, 60], [2, 62], [4, 64], [6, 65]], [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t, 48 + (t % 3)]));
  const s = createSession({ song, hands: 'r', accompany: true, tempo: 1 });
  s.start(0); s.tick(1500); assert.equal(types(s.drain(), 'play').length, 0, 'wartet auf den ersten Ton');
  s.noteOn(60, 1600, 'midi'); assert.deepEqual(types(s.drain(), 'play').map((e) => e.t), [0]);
  for (let t = 1616; t < 8000; t += 16) s.tick(t);
  assert.deepEqual(types(s.drain(), 'play').map((e) => e.t), [1], 'hält bei 2');
  s.noteOn(62, 8000, 'midi'); assert.deepEqual(types(s.drain(), 'play').map((e) => e.t), [2]);
  for (const dt of [16, 100, 500, 1300]) {
    for (const p of [free({ tempo: 1.1 }), hesitant()]) {
      const r = run(song, { hands: 'r', accompany: true }, p, { dt });
      assert.deepEqual(types(r.events, 'play').map((e) => e.t), [0, 1, 2, 3, 4, 5, 6, 7]);
    }
    const st = run(song, { hands: 'r', mode: 'steady', accompany: true }, () => () => {}, { dt });
    assert.equal(types(st.events, 'play').length, 8); assert.equal(types(st.events, 'miss').length, 4); assert.equal(types(st.events, 'beat').length, 12);
    const li = run(song, { mode: 'listen' }, () => () => {}, { dt });
    assert.equal(types(li.events, 'play').length, 12); assert.equal(types(li.events, 'miss').length, 0);
  }
});

test('stuck: Stufe 1 nach ~4 s, Stufe 2 nach ~9 s, je einmal; Weiter geht immer', () => {
  const s = createSession({ song: scale, hands: 'r', tempo: 1 });
  s.start(0); s.tick(3000); assert.equal(types(s.drain(), 'stuck').length, 0);
  s.tick(4200); assert.deepEqual(types(s.drain(), 'stuck'), [{ type: 'stuck', level: 1 }]);
  s.tick(7000); s.tick(9200); s.tick(12000); s.tick(15000); assert.deepEqual(types(s.drain(), 'stuck'), [{ type: 'stuck', level: 2 }]);
  s.skip(15100); assert.deepEqual(s.expected.map((e) => e.m), [62]); assert.equal(s.stats.skipped, 1); assert.equal(s.stats.stuck, 1);
  for (let t = 15100; s.state !== 'done'; t += 300) { s.tick(t); s.skip(t); }
  assert.equal(s.stats.skipped, 8);
});

test('Pause, Tempowechsel, Aussetzer: kein Sprung', () => {
  for (const mode of ['wait', 'steady', 'listen']) {
    const s = createSession({ song: scale, hands: 'r', mode, tempo: 0.6, accompany: true });
    s.start(0); let last = s.pos, now = 0;
    const go = (n) => { for (let i = 0; i < n; i++) { now += 16; if (s.state === 'wait') s.noteOn(s.expected[0].m, now, 'midi'); s.tick(now); assert.ok(s.pos >= last && s.pos - last < 0.1, `${mode} ${last} ${s.pos}`); last = s.pos; } };
    go(150); s.pause(now); assert.equal(s.state, 'paused'); s.tick(now + 5000); s.noteOn(62, now + 6000, 'midi'); assert.equal(s.pos, last);
    now += 60000; s.resume(now); go(50); s.setTempo(1.2, now); go(50); s.setTempo(0.4, now); go(50);
    now += 100000; s.tick(now); assert.ok(s.pos - last < 5); last = s.pos;
  }
});

test('seek: vor und zurück, auch nach dem Ende', () => {
  const s = createSession({ song: scale, hands: 'r' });
  s.start(0); s.seek(4, 100); assert.equal(s.pos, 4); assert.deepEqual(s.expected.map((e) => e.m), [67]);
  s.noteOn(67, 200, 'midi'); s.seek(0, 300); assert.equal(s.pos, 0); assert.deepEqual(s.expected.map((e) => e.m), [60]);
  s.seek(7, 400); s.noteOn(64, 500, 'midi'); for (let t = 500; t < 6000; t += 50) s.tick(t);
  assert.equal(s.state, 'done'); s.seek(6, 7000); assert.equal(s.state, 'run'); assert.deepEqual(s.expected.map((e) => e.m), [65]);
});

test('steady: Einzähler, Treffer mit Zeitgefühl, Mikrofonverzug ausgeglichen', () => {
  const s = createSession({ song: scale, hands: 'r', mode: 'steady', tempo: 1 });
  s.start(0); assert.equal(s.state, 'count'); assert.equal(s.pos, -4);
  s.tick(2000); s.tick(3900); const b = types(s.drain(), 'beat'); assert.deepEqual(b.map((x) => [x.t, x.strong]), [[-4, true], [-3, false], [-2, false], [-1, false]]);
  s.tick(4010); assert.equal(s.state, 'run');
  const a = run(scale, { hands: 'r', mode: 'steady', tempo: 0.7 }, free({ tempo: 0.7, lead: 4 * 60000 / (60 * 0.7), jitter: 60 }));
  assert.equal(a.stats.hits, 8); assert.equal(a.stats.missed, 0); assert.ok(a.stats.flow > 0.9);
  const m = run(scale, { hands: 'r', mode: 'steady', tempo: 0.7 }, free({ tempo: 0.7, lead: 165 + 4 * 60000 / (60 * 0.7), jitter: 85, source: 'mic' }));
  assert.equal(m.stats.hits, 8); assert.ok(m.stats.flow > 0.9);
  assert.ok(types(m.events, 'hit').every((e) => Math.abs(e.late) < 160));
  const none = run(scale, { hands: 'r', mode: 'steady', tempo: 1 }, () => () => {});
  assert.equal(none.stats.missed, 8); assert.equal(none.stats.accuracy, 0);
});

test('Auftakt und Sechsachtel im Einzähler', () => {
  const pick = make([[0, 60], [1, 62], [2, 64], [3, 65], [4, 67]], [], { pickup: 1, bars: [0, 1, 5], length: 5 });
  const s = createSession({ song: pick, mode: 'steady', tempo: 1 }); s.start(0); assert.equal(s.pos, -3);
  assert.deepEqual(types(s.drain(), 'beat')[0], { type: 'beat', t: -3, strong: true, n: 1, count: true });
  const r = run(pick, { mode: 'steady', tempo: 1 }, () => () => {});
  assert.deepEqual(types(r.events, 'beat').filter((e) => e.strong).map((e) => e.t), [-3, 1]);
  const six = make([[0, 60], [1.5, 62], [3, 64]], [], { time: [6, 8], bars: [0, 3], length: 6, bpm: 90 });
  assert.equal(types(run(six, { mode: 'steady', tempo: 1 }, () => () => {}).events, 'beat').length, 6);
  assert.equal(types(run(six, { mode: 'steady', tempo: 0.6 }, () => () => {}).events, 'beat').length, 18);
});

test('leere Hand ist sofort fertig', () => {
  for (const mode of ['wait', 'steady']) {
    const s = createSession({ song: make([[0, 60]]), hands: 'l', mode, accompany: true });
    s.start(0); assert.equal(s.state, 'done'); assert.equal(types(s.drain(), 'done').length, 1);
  }
});

test('Mikrofon-Spielerin: im Mittel gute Wertung trotz Aussetzern', () => {
  const long = make(Array.from({ length: 32 }, (_, i) => [i, 60 + [0, 2, 4, 5, 7, 5, 4, 2][i % 8]]), Array.from({ length: 8 }, (_, i) => [i * 4, 4, 48 - (i % 2) * 5]));
  let acc = 0;
  for (let seed = 1; seed <= 30; seed++) acc += run(long, { hands: 'b', accompany: true }, mic(), { seed }).stats.accuracy / 30;
  assert.ok(acc > 0.9, 'Genauigkeit ' + acc);
});

test(`alle Lieder (${songs.length}): alle Abschnitte, Hände, Modi, Spielerinnen`, () => {
  const jumpy = (rand) => rand() < 0.02 ? 500 : 16;
  for (const song of songs) {
    const parts = [...song.sections, { from: 0, to: song.length }];
    parts.forEach((sec, k) => {
      const whole = k === parts.length - 1;
      for (const hands of ['r', 'l', 'b']) {
        const o = { from: sec.from, to: sec.to, hands }, count = groups(song, o).reduce((a, g) => a + g.ms.length, 0), others = struck(song).filter((n) => n.t >= sec.from - 1e-6 && n.t < sec.to - 1e-6 && hands !== 'b' && n.h !== hands).length;
        const sims = [free({ tempo: 0.6 }), free({ tempo: 0.9, roll: 200 }), hesitant(), mic()];
        for (const [i, p] of sims.entries()) {
          if (whole && i % 2) continue;
          const r = run(song, { ...o, mode: 'wait', accompany: true }, p, { seed: k * 7 + i, dt: jumpy }), st = r.stats;
          assert.equal(st.hits + st.skipped, count, `${song.id} ${JSON.stringify(o)} ${i}`);
          if (i < 3) assert.equal(st.skipped, 0);
          if (count) assert.equal(types(r.events, 'play').filter((e) => !e.skipped).length, others);
        }
        const per = 60000 / (song.bpm * 0.7), lead = createSession({ song, ...o, mode: 'steady', tempo: 0.7 });
        lead.start(0);
        const sr = run(song, { ...o, mode: 'steady', tempo: 0.7 }, free({ tempo: 0.7, lead: (sec.from - lead.pos) * per, jitter: 30 }), { dt: 16, seed: k });
        assert.equal(sr.stats.hits + sr.stats.missed, count);
        if (count) assert.ok(sr.stats.accuracy > 0.97, `${song.id} ${JSON.stringify(o)} ${sr.stats.accuracy}`);
        if (whole) continue;
        run(song, { ...o, mode: 'steady', tempo: 0.7 }, mic({ tempo: 0.7 }), { seed: k });
        const li = run(song, { ...o, mode: 'listen', tempo: 0.85 }, () => () => {}, { dt: 50 });
        for (const e of types(li.events, 'play')) assert.equal(song.notes[e.n].m, e.m);
        assert.equal(types(li.events, 'play').length, struck(song).filter((n) => n.t >= sec.from - 1e-6 && n.t < sec.to - 1e-6).length);
      }
    });
  }
});

test('Mikrofon überhört einen Akkordton: noch einmal angeschlagen geht es weiter', () => {
  const s = createSession({ song: make([[0, 60], [0, 64], [1, 62]]), hands: 'r' }); let now = 1000; s.start(now);
  const wait = (ms) => { for (let i = 0; i < ms; i += 16) s.tick((now += 16)); };
  wait(300); s.noteOn(60, now, 'mic'); wait(100); s.noteOn(60, now, 'mic'); assert.deepEqual(s.expected.map((e) => e.m), [64], 'Nachhall zählt nicht');
  wait(900); assert.deepEqual(s.expected.map((e) => e.m), [64]); s.noteOn(60, now, 'mic'); assert.deepEqual(s.expected.map((e) => e.m), [62]); assert.equal(s.stats.assumed, 1);
  const t = createSession({ song: make([[0, 60], [0, 64], [1, 62]]), hands: 'r' }); now = 1000; t.start(now); for (let i = 0; i < 5; i++) { for (let j = 0; j < 50; j++) t.tick((now += 16)); t.noteOn(60, now, 'touch'); }
  assert.deepEqual(t.expected.map((e) => e.m), [64], 'auf dem Bildschirm wird genau gezählt');
});

test('Tempowechsel im Stück: langsame Einleitung, dann schnell', () => {
  const song = make(Array.from({ length: 8 }, (_, i) => [i, 60 + i]), [], { bpm: 120, tempi: [[0, 0.5], [4, 1]] });
  const s = createSession({ song, mode: 'listen', tempo: 1 }), at = []; let now = 0; s.start(now);
  while (s.state !== 'done' && now < 20000) { now += 10; s.tick(now); for (const e of s.drain()) if (e.type === 'play') at.push([now, e.ms]); }
  assert.equal(at.length, 8); const gap = (i) => at[i + 1][0] - at[i][0];
  for (const i of [0, 1, 2]) assert.ok(Math.abs(gap(i) - 1000) < 60, `langsam ${gap(i)}`); for (const i of [4, 5, 6]) assert.ok(Math.abs(gap(i) - 500) < 40, `schnell ${gap(i)}`);
  assert.equal(at[0][1], 1000); assert.equal(at[7][1], 500);
});
