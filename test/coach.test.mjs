import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { unpack, struck } from '../js/music.js';
import { emptyProgress, plan, record, weakSpots, today, percent, review, cleanProgress, cleanSong, quality, fade, fadeStart, INTERVALS } from '../js/coach.js';

const dir = new URL('../songs/', import.meta.url);
const songs = readdirSync(dir).filter((f) => f.endsWith('.json') && !/^(lib-|library-index|index|pop\.json)/.test(f)).map((f) => unpack(JSON.parse(readFileSync(new URL(f, dir)))));
const S = (accuracy, flow = accuracy, perNote = {}) => ({ hits: 10, wrong: 0, missed: 0, skipped: 0, stuck: 0, accuracy, flow, took: 1000, perNote });
const freeze = (x) => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };

// n Abschnitte à 4 Takte; Melodie je Abschnitt anders
function make(n, { left = 'busy', same = [] } = {}) {
  const notes = [], sections = [], bars = [];
  for (let s = 0; s < n; s++) {
    const from = s * 16, k = same.includes(s) ? 0 : s;
    sections.push({ from, to: from + 16, bar0: s * 4, bar1: s * 4 + 4 });
    for (let b = 0; b < 4; b++) bars.push(from + b * 4);
    for (let t = 0; t < 16; t++) {
      if (left === 'busy') notes.push({ t: from + t, d: 1, m: 43 + (t + k) % 5, h: 'l', f: 0 });
      if (left === 'whole' && t % 4 === 0) notes.push({ t: from + t, d: 4, m: 43 + (t + k) % 5, h: 'l', f: 0 });
      notes.push({ t: from + t, d: 1, m: 60 + (t * (k + 1)) % 7, h: 'r', f: 0 });
    }
  }
  return { id: 'x', bpm: 80, time: [4, 4], length: n * 16, bars, sections, notes };
}
const kinds = (p) => p.map((s) => s.id);
const now = (p) => p.find((s) => s.state === 'now');

test('Lernweg: Reihenfolge, Verbinden, Konzert', () => {
  const p = plan(make(2), undefined);
  assert.deepEqual(kinds(p), ['0:listen', '0:right', '0:left', '0:both', '0:flow', '1:listen', '1:right', '1:left', '1:both', '1:flow', 'join:0-1', 'concert']);
  assert.equal(p[0].state, 'now'); assert.equal(p.filter((s) => s.state === 'now').length, 1);
  assert.equal(p.find((s) => s.kind === 'both').mode, 'wait');
  const f = p.find((s) => s.kind === 'flow'); assert.equal(f.mode, 'steady'); assert.ok(f.tempo >= 0.6 && f.tempo <= 0.8);
  assert.deepEqual(kinds(plan(make(5))).filter((x) => x.startsWith('join')), ['join:0-1', 'join:2-3', 'join:0-3', 'join:3-4']);
  const c = p.at(-1); assert.deepEqual([c.from, c.to, c.mode, c.hands], [0, 32, 'steady', 'b']);
});

test('Unsinniges entfällt: keine linke Hand, leichte linke Hand, Wiederholungen', () => {
  assert.deepEqual(kinds(plan(make(1, { left: 'none' }))), ['0:listen', '0:right', '0:flow', 'concert']);
  assert.ok(plan(make(1, { left: 'none' })).every((s) => s.kind === 'listen' || s.hands === 'r'));
  assert.equal(plan(make(1, { left: 'whole' })).find((s) => s.kind === 'left').tempo, 0.8);
  assert.deepEqual(kinds(plan(make(2, { same: [1] }))).filter((x) => x.startsWith('1:')), ['1:both']);
});

test('Durcharbeiten: endet immer, Prozent steigt, Hilfe blendet aus', () => {
  for (const q of [0.95, 0.7, 0.3]) for (const song of [make(1), make(3), make(6), ...songs]) {
    let sp, last = 0, n = 0;
    for (let s; (s = now(plan(song, sp))); n++) {
      sp = JSON.parse(JSON.stringify(record(freeze(sp), s, s.kind === 'listen' ? null : S(q), '2026-01-01')));
      const pc = percent(song, sp); assert.ok(pc >= last && pc <= 1, `${last} -> ${pc}`); last = pc;
      assert.ok(n < 500, 'endet nicht');
    }
    if (q > 0.5) { assert.equal(last, 1); assert.equal(sp.due, '2026-01-02'); } else assert.ok(last > 0.4 && last < 1);
    if (q > 0.9) { sp = record(sp, plan(song, sp).at(-1), S(q), '2026-01-01'); assert.equal(plan(song, sp).at(-1).help, 0); }
  }
});

test('Schwach: Wiederholung mit mehr Hilfe, nichts gesperrt, danach geht es weiter', () => {
  const song = make(2), right = plan(song).find((s) => s.id === '0:right');
  let sp = record(undefined, right, S(0.4), '2026-01-01'), p = plan(song, sp);
  const again = p.find((s) => s.repeat);
  assert.equal(again.id, '0:right+1'); assert.equal(again.help, 3); assert.ok(again.tempo < right.tempo);
  assert.equal(p.find((s) => s.id === '0:right').state, 'done');
  sp = record(sp, again, S(0.8), '2026-01-01'); p = plan(song, sp);
  assert.ok(!p.some((s) => s.repeat)); assert.equal(sp.steps['0:right'].n, 2);
});

test('Hilfe: sinkt nach guten Läufen, steigt nach Stolpern', () => {
  const song = make(1), get = (sp) => plan(song, sp).find((s) => s.id === '0:both');
  let sp; const seen = [get().help];
  for (const q of [0.95, 0.95, 0.95, 0.4]) { sp = record(sp, get(sp), S(q), '2026-01-01'); seen.push(get(sp).help); }
  assert.deepEqual(seen, [3, 2, 1, 0, 2]);
  let h = fadeStart(3);
  for (let i = 0; i < 24; i++) h = fade(h, { type: 'hit' });
  assert.equal(h.help, 1); h = fade(h, { type: 'stuck', level: 1 }); assert.equal(h.help, 2);
  h = fade(h, { type: 'wrong' }); assert.equal(h.help, 2, 'ein einzelner Fehlgriff ändert nichts');
});

test('Schweres gekonnt erledigt Leichteres', () => {
  const song = make(4), p = plan(song), id = (x) => p.find((s) => s.id === x);
  const sp = record(undefined, id('join:0-1'), S(0.95), '2026-01-01');
  assert.equal(now(plan(song, sp)).id, '2:listen');
  assert.equal(percent(song, record(sp, id('concert'), S(0.95), '2026-01-01')), 1);
  const weak = plan(song, record(undefined, id('concert'), S(0.3), '2026-01-01'));
  assert.equal(now(weak).id, '0:listen'); assert.equal(weak.at(-1).state, 'open'); assert.ok(weak.at(-1).tempo < 0.8);
});

test('Schwache Stellen und Einstreu-Schleife, verblassen mit sauberem Spiel', () => {
  const song = make(2), step = plan(song).find((s) => s.id === '0:both'), idx = song.notes.findIndex((n) => n.t === 9 && n.h === 'r');
  let sp = record(undefined, step, S(0.8, 0.8, { [idx]: { wrong: 2, delay: 2000 } }), '2026-01-01');
  assert.deepEqual(weakSpots(song, sp), [{ from: 8, to: 12 }]);
  const r = review(song, sp); assert.deepEqual([r.from, r.to, r.hands, r.mode], [8, 12, 'b', 'wait']);
  const before = percent(song, sp);
  for (let i = 0; i < 4; i++) sp = record(sp, r, S(1, 1, { [idx]: { wrong: 0, delay: 100 } }), '2026-01-01');
  assert.equal(percent(song, sp), before); assert.equal(review(song, sp), null);
});

test('Auffrischen in wachsenden Abständen', () => {
  const song = make(1), c = plan(song).at(-1), index = [{ id: 'x', level: 1 }];
  let sp = record(undefined, c, S(0.9), '2026-01-01'), day = Date.UTC(2026, 0, 1); const gaps = [];
  for (let i = 0; i < 6; i++) {
    const due = Date.parse(sp.due); gaps.push((due - day) / 864e5);
    const pr = { v: 1, songs: { x: sp } };
    assert.deepEqual(today(index, pr, new Date(due - 864e5).toISOString()), []);
    assert.deepEqual(today(index, pr, sp.due), [{ songId: 'x', reason: 'auffrischen' }]);
    day = due; sp = record(sp, c, S(0.9), sp.due);
  }
  assert.deepEqual(gaps, [...INTERVALS, 35]);
  assert.equal(record(sp, c, S(0.3), sp.due).stage, 3);
});

test('Heute: weiter, auffrischen, neu; höchstens drei; Weihnachten nur zur Zeit', () => {
  const index = [{ id: 'w', level: 1, category: 'Weihnachten' }, ...['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ id, level: 1 + (i >> 1), category: 'Volkslied' }))];
  assert.equal(today(index, emptyProgress(), '2026-12-22')[0].songId, 'w');
  assert.deepEqual(today(index, emptyProgress(), '2026-06-22').map((x) => x.songId), ['a', 'b', 'c']);
  const song = make(1), p = plan(song), pr = emptyProgress();
  pr.songs.a = record(undefined, p.at(-1), S(0.9), '2026-06-01'); pr.songs.b = record(undefined, p[1], S(0.9), '2026-06-20');
  assert.deepEqual(today(index, pr, '2026-06-22'), [{ songId: 'b', reason: 'weiter' }, { songId: 'a', reason: 'auffrischen' }, { songId: 'c', reason: 'neu' }]);
  assert.deepEqual(today(index, pr, '2026-06-22'), today(index, JSON.parse(JSON.stringify(pr)), '2026-06-22'));
});

test('kaputte und fremde Daten schaden nicht', () => {
  const song = make(2);
  for (const bad of [null, 5, 'x', [], {}, { steps: 7 }, { steps: { '0:right': null, '0:left': { n: 'a' }, zzz: { n: 1, best: 9 } }, notes: { 9999: 5, a: 1, 2: NaN }, recent: ['q'], due: 'morgen', stage: 99, last: 3 }, emptyProgress()]) {
    assert.ok(now(plan(song, bad))); assert.ok(percent(song, bad) >= 0); assert.deepEqual(weakSpots(song, bad), []);
    const sp = record(bad, plan(song, bad)[1], S(0.9), 'kein Datum'); assert.deepEqual(JSON.parse(JSON.stringify(sp)), sp);
    assert.deepEqual(record(bad, null, null, null), cleanSong(bad));
    assert.ok(Array.isArray(today([{ id: 'x' }, null], bad, undefined))); assert.equal(cleanProgress(bad).v, 1);
  }
  assert.deepEqual(cleanProgress('{kaputt'), emptyProgress());
  assert.equal(cleanProgress({ v: 9, extra: 1, songs: { a: { neu: 2 } } }).songs.a.neu, 2);
  assert.equal(quality(null), 0); assert.equal(quality({ accuracy: NaN, flow: 1 }), 0.35);
});

test(`echte Lieder (${songs.length}): Schritte sinnvoll und nie leer`, () => {
  for (const song of songs) {
    const p = plan(song), notes = struck(song);
    assert.equal(new Set(kinds(p)).size, p.length); assert.equal(p.at(-1).kind, 'concert');
    for (const s of p) {
      assert.ok(s.to > s.from && s.help >= 0 && s.help <= 3 && s.tempo > 0.3 && s.tempo <= 1);
      assert.ok(notes.some((n) => n.t >= s.from - 1e-6 && n.t < s.to - 1e-6 && (s.hands === 'b' || n.h === s.hands)), song.id + s.id);
    }
  }
});
