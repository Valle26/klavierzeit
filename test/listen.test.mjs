// Kleine Prüfung der Tonerkennung mit berechneten Klaviertönen (die große Auswertung lief mit echten Klavieraufnahmen).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Detector, createListener } from '../js/listen.js';
import { createMidi } from '../js/midi.js';

const SR = 48000;
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function render(notes, dur, { cents = 0, noise = 0.0005 } = {}) {
  const r = rng(11), x = new Float32Array(Math.floor(dur * SR));
  for (const { t, m, v = 0.6, d = 0.45 } of notes) {
    const f0 = 440 * 2 ** ((m - 69 + cents / 100) / 12), B = Math.exp(m > 48 ? -9 + 0.088 * (m - 48) : -9 - 0.03 * (m - 48)), i0 = Math.floor(t * SR), n = Math.min(x.length - i0, Math.floor((d + 0.5) * SR)), slow = 0.5 * 2 ** ((m - 45) / 17);
    for (let h = 1; h <= 16; h++) {
      const f = f0 * h * Math.sqrt(1 + B * h * h); if (f > 9000) break; const g = 0.25 * v * (Math.abs(Math.sin(Math.PI * h * 0.121)) + 0.06) * Math.exp(-f / (900 + f0 * 2.4)), p = r() * 6.28, w = (2 * Math.PI * f) / SR;
      for (let i = 0; i < n; i++) { const s = i / SR; x[i0 + i] += g * Math.sin(w * i + p) * Math.min(1, s / 0.002) * Math.exp(-slow * s * (1 + f / 2600)) * (s > d ? Math.exp(-(s - d) / 0.09) : 1); }
    }
    for (let i = 0; i < 2400; i++) x[i0 + i] += 0.02 * v * (r() * 2 - 1) * Math.exp(-i / 400);
  }
  for (let i = 0; i < x.length; i++) x[i] += noise * (r() * 2 - 1); return x;
}
// steps: [[t, [Töne]]]; erwartet wird immer der nächste noch offene Schritt, wie im Wartemodus
function follow(x, steps, masked = []) {
  const det = new Detector({ sampleRate: SR }), hits = [], wrong = []; let i = 0, left = new Set(steps[0]?.[1]); det.setExpected([...left]); det.setMasked(masked);
  for (let o = 0; o + 512 <= x.length; o += 512) for (const e of det.process(x.subarray(o, o + 512), ((o + 512) / SR) * 1000)) {
    if (!e.expected) { wrong.push(e.m); continue; }
    hits.push({ m: e.m, step: i, late: ((o + 512) / SR - steps[i][0]) * 1000, stamp: e.t - steps[i][0] * 1000 }); left.delete(e.m); if (!left.size) { i++; left = new Set(steps[i]?.[1] || []); det.setExpected([...left]); }
  }
  return { hits, wrong, done: i, det };
}
const line = (ms, gap = 0.5) => ms.map((m, i) => [0.6 + i * gap, [].concat(m)]);
const play = (steps, d) => steps.flatMap(([t, ms]) => ms.map((m) => ({ t, m, d })));

test('Melodie: jeder Ton zur richtigen Zeit', () => {
  const st = line([60, 62, 64, 65, 67, 69, 71, 72]), { hits, done } = follow(render(play(st), 5.2), st);
  assert.equal(done, st.length); for (const h of hits) { assert.ok(h.late > 0 && h.late < 260, `Ton ${h.m} nach ${h.late.toFixed(0)} ms`); assert.ok(Math.abs(h.stamp) < 90, `Zeitstempel ${h.stamp.toFixed(0)} ms daneben`); }
});
test('gleicher Ton mehrfach: jeder Anschlag zählt genau einmal', () => {
  const st = line([64, 64, 64, 64]), a = follow(render(play(st), 3.4), st); assert.equal(a.done, 4); for (const h of a.hits) assert.ok(h.late > 0, 'zu früh');
  const one = follow(render([{ t: 0.6, m: 64, d: 2.4 }], 3.2), [[0.6, [64]], [9, [64]]]); assert.equal(one.hits.length, 1, 'ausklingender Ton darf nicht noch einmal zählen');
});
test('Akkorde und Bass', () => {
  const st = line([[60, 64, 67], [59, 65, 67], [48, 64], [43, 59]], 0.7), { done } = follow(render(play(st, 0.6), 3.9), st); assert.equal(done, st.length);
});
test('zwei Tasten zugleich: beide zählen, auch Oktaven', () => {
  const st = line([[60, 64], [60, 64], [48, 60], [55, 67], [60, 67], [52, 60], [57, 69]], 0.8), { done } = follow(render(play(st, 0.6), 6.6), st); assert.equal(done, st.length);
});
test('zwei Tasten, die nicht dran sind, werden beide gezeigt', () => {
  for (const two of [[60, 64], [60, 67], [57, 62]]) { const { wrong } = follow(render(play([[0.6, two]], 0.8), 1.8), [[0.6, [40]]]); assert.deepEqual([...new Set(wrong)].sort(), two, two.join('+')); }
});
test('zwei Nachbartasten, die nicht dran sind, werden beide gezeigt', () => {
  for (const [a, b] of [[60, 61], [52, 54], [64, 67]]) { const r = follow(render([{ t: 0.6, m: a }, { t: 0.61, m: b }], 1.6), []); assert.deepEqual(r.wrong.sort(), [a, b]); }
});
test('Dreiklang: zwei Töne im selben Moment, der Griff bleibt trotzdem gemerkt', () => {
  const det = new Detector({ sampleRate: SR }); det.setExpected([49, 61, 65]); det.time = 1000; det.emit(49 - 21, 1, true); det.emit(65 - 21, 1, true); const at = det.mateAt;
  det.setExpected([61, 65]); det.setExpected([61]); assert.equal(det.mateAt, at); assert.deepEqual([...det.chord], [61]); det.time += 500; det.setExpected([49, 61, 65]); assert.ok(det.mateAt < 0);
});
test('nur eine von zwei Tasten gespielt: die andere bleibt offen', () => {
  for (const [two, one] of [[[60, 64], 60], [[60, 64], 64], [[60, 67], 60], [[55, 67], 55]]) { const { hits } = follow(render([{ t: 0.6, m: one, d: 0.9 }], 2), [[0.6, two]]); assert.deepEqual(hits.map((h) => h.m), [one], two.join('+')); }
});
test('verstimmtes Klavier (+35 Cent)', () => {
  const st = line([60, 64, 67, 72, 67, 64, 60, 62]), { hits, det } = follow(render(play(st), 5.2, { cents: 35 }), st); assert.ok(hits.length >= 7, `${hits.length} von 8`); assert.ok(det.cents > 15, `Stimmung ${det.cents}`);
});
test('falsche Nachbartöne werden nicht angenommen', () => {
  for (const d of [-2, -1, 1, 2]) { const { hits } = follow(render([{ t: 0.6, m: 60 }, { t: 1.2, m: 64 + d, d: 0.8 }], 2.4), [[0.6, [60]], [1.2, [64]]]); assert.deepEqual(hits.map((h) => h.m), [60], `Abstand ${d}`); }
});
test('Rauschen und Stille lösen nichts aus', () => {
  const { hits, wrong } = follow(render([], 3, { noise: 0.05 }), [[0, [60, 64, 67]]]); assert.equal(hits.length + wrong.length, 0);
  assert.equal(follow(new Float32Array(SR), [[0, [60]]]).hits.length, 0);
});
test('von der App gespielte Töne zählen nicht', () => {
  const { hits, wrong } = follow(render([{ t: 0.6, m: 48, d: 1 }], 2), [[0.6, [48]]], [48]); assert.equal(hits.length, 0); assert.ok(!wrong.includes(48));
});
test('ohne Browser: Zustand "unavailable" statt Absturz', async () => {
  const s = [], l = createListener({ onState: (x) => s.push(x) }); assert.equal(l.state, 'off'); await l.start(); assert.equal(l.state, 'unavailable'); l.stop(); assert.equal(l.state, 'off');
  const m = createMidi({}); await m.start(); assert.equal(m.state, 'unavailable');
});
