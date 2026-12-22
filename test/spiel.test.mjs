import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createChain, stars, board, award, onsets, stageStep, arrange, BAND } from '../js/spiel.js'; import { cleanProgress, record, plan } from '../js/coach.js'; import { unpack } from '../js/music.js';
const dir = new URL('../songs/', import.meta.url), load = (id) => unpack(JSON.parse(readFileSync(new URL(id + '.json', dir)))), ids = JSON.parse(readFileSync(new URL('index.json', dir))).map((m) => m.id);
const run = (n, slips) => { const c = createChain(n), log = []; for (let i = 0; !c.done && i < 400; i++) { const r = c.next(); log.push(r); c.result({ slips: slips(r, i) }); } return { c, log }; };

test('Kette endet immer, auch wenn alles schiefgeht, und deckt jeden Ton ab', () => {
  for (let n = 1; n <= 60; n++) for (const f of [() => 0, () => 9, (r, i) => (i % 3 ? 0 : 5)]) {
    const { c, log } = run(n, f); assert.ok(c.done, `n=${n}`); assert.equal(log.at(-1).kind, 'final'); let got = 0;
    for (const r of log) { assert.ok(r.from < r.to && r.to <= n && r.from <= r.fresh); if (r.kind === 'link') { assert.ok(r.fresh === got || r.light || r.fresh > 0); assert.ok(r.fresh <= got + 1e-9); got = r.to; assert.ok(r.to - r.from <= 9); } } assert.equal(got, n);
  }
});
test('sicher gespielt wächst die Kette schneller; nach Stolpern kommt dieselbe Stelle einmal mit Licht', () => {
  const good = run(16, () => 0).log, bad = run(16, () => 5).log; assert.ok(good.length < bad.length); assert.deepEqual([bad[0].to, bad[1].to, bad[1].light, bad[2].fresh], [2, 2, true, 2]);
  assert.ok(good.reduce((a, r) => a + r.to - r.from, 0) <= 16 * 4, 'zu viel Wiederholung');
});
test('Sterne: durchgespielt gibt immer einen', () => { assert.equal(stars({ slips: 50, flow: 0 }, 10), 1); assert.equal(stars({ slips: 1, flow: 1 }, 10), 2); assert.equal(stars({ slips: 0, flow: 0.9 }, 10), 3); });
test('alle Lieder: Etappen lückenlos spielbar, Band am Ende vollständig', () => {
  for (const id of ids) { const s = load(id); for (const h of ['r', 'b']) { let p = null, b = board(s, p, h); assert.ok(b.stages.length, id); assert.equal(b.band, 0); let seen = 0;
    for (const st of b.stages) { assert.equal(onsets(s, st.from, st.to, h).length, st.n); p = award(p, st.id, 2, '2026-12-22'); const nb = board(s, p, h); if (st.joins !== null) assert.equal(st.joins, seen++, id); assert.equal(nb.band, seen, id); b = nb; }
    assert.equal(b.band, Math.min(BAND.length, b.stages.length)); assert.ok(b.finale.open && !b.next); } }
});
test('Fortschritt übersteht Aufräumen und verträgt Unsinn; besser bleibt besser', () => {
  let p = award(null, 'r0', 3, '2026-12-22'); p = award(p, 'r0', 1, '2026-12-23'); assert.equal(cleanProgress({ songs: { x: p } }).songs.x.spiel.r0.stars, 3);
  const s = load('stille-nacht'); for (const bad of [null, 5, { spiel: 3 }, { spiel: { r0: 'x', r1: { stars: 99 } } }]) board(s, bad);
  const q = record(p, { ...stageStep(board(s, p).stages[0], 'r'), kind: 'right' }, { hits: 10, missed: 0, skipped: 0, accuracy: 1, flow: 0.9 }, '2026-12-22', s); assert.equal(q.spiel.r0.stars, 3); assert.equal(plan(s, q).find((x) => x.id === '0:right').state, 'done');
});
test('Band spielt nur, was schon dabei ist', () => {
  const l = { h: 'l', m: 48 }, r = { h: 'r', m: 67 }, o = { lowest: true, highest: true, beat: true, ms: 500 };
  assert.equal(arrange(l, { ...o, count: 0 }).length, 0); assert.deepEqual(arrange(l, { ...o, count: 1 }).map((x) => x.kind), ['bass']); assert.deepEqual(arrange(r, { ...o, count: 6 }).map((x) => x.kind), ['glocke', 'floete', 'besen']);
  for (let m = 21; m < 109; m++) for (const h of 'lr') for (const x of arrange({ h, m }, { ...o, count: 6, lowest: m % 2 })) assert.ok(x.kind === 'besen' || (x.m >= 21 && x.m <= 120));
});
