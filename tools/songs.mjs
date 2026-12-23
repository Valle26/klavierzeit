// songs/src/*.txt → songs/*.json (mit Prüfung). `node tools/songs.mjs [id …]`; ohne ids alle, dann auch index.json.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { applyFingering } from '../js/import.js';
import { parsePitch, pack, preview, struck } from '../js/music.js';
const ROOT = new URL('../songs/', import.meta.url);
const KEYS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, Dm: -1, Gm: -2, Cm: -3, Fm: -4 };
const DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
export function compile(id, text) {
  const meta = {}, R = [], L = [], T = [], err = [], warn = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line || line.startsWith('#')) continue;
    const x = /^([A-Za-z]+):\s*(.*)$/.exec(line); if (!x) { err.push('Zeile unklar: ' + line); continue; }
    if (x[1] === 'R') R.push(x[2]); else if (x[1] === 'L') L.push(x[2]); else if (x[1] === 'T') T.push(x[2]); else meta[x[1]] = x[2].trim();
  }
  const [a, b] = meta.time.split('/').map(Number), barLen = a * 4 / b, pickup = +(meta.pickup || 0);
  const hand = (src, h) => {
    const text = src.map((s) => s.replace(/^\s*\|/, '').replace(/\|\s*$/, '')).join(' | ');
    const bars = text.split('|').map((s) => s.trim()).filter(Boolean), notes = []; let start = 0;
    bars.forEach((bar, bi) => {
      let t = start; const want = bi === 0 && pickup ? pickup : barLen;
      for (const tok of bar.split(/\s+/)) {
        const x = /^([^:]+):([whqes])(\.?)(t?)(?:@([\d+]+))?(~?)$/.exec(tok); if (!x) { err.push(`${h} Takt ${bi}: Token "${tok}"`); continue; }
        const d = DUR[x[2]] * (x[3] ? 1.5 : 1) * (x[4] ? 2 / 3 : 1);
        if (x[1] !== 'r') { const ps = x[1].split('+'), fs = (x[5] || '').split('+'); ps.forEach((p, i) => { try { notes.push({ t, d, m: parsePitch(p).m, h, f: +(fs[i] || 0), s: p, ...(x[6] ? { tie: 1 } : {}) }); } catch (e) { err.push(`${h} Takt ${bi}: ${e.message}`); } }); }
        t += d;
      }
      const last = bi === bars.length - 1 && pickup;
      if (Math.abs(t - start - want) > 0.01 && !(last && Math.abs(t - start - (barLen - pickup)) < 0.01)) err.push(`${h} Takt ${bi}: ${t - start} statt ${want} Viertel`);
      start += (last && Math.abs(t - start - (barLen - pickup)) < 0.01) ? barLen - pickup : want;
    });
    return { notes, end: start, n: bars.length };
  };
  const r = hand(R, 'r'), l = hand(L, 'l');
  if (l.n && (r.n !== l.n || Math.abs(r.end - l.end) > 0.01)) err.push(`Hände ungleich lang: R ${r.n} Takte/${r.end}, L ${l.n}/${l.end}`);
  const bars = [0]; { let t = pickup || barLen; while (t < r.end - 0.01) { bars.push(t); t += barLen; } }
  if (T.length) {
    const syl = []; for (const w of T.join(' ').split(/\s+/)) { if (w === '_') { syl.push(''); continue; } const p = w.split('-'); p.forEach((s, i) => { if (s.startsWith('_')) syl.push(''); else syl.push(s + (i < p.length - 1 ? '-' : '')); }); }
    const tones = []; const seen = new Set(); for (const s of struck({ notes: r.notes })) { const k = s.t.toFixed(3); if (!seen.has(k)) { seen.add(k); tones.push(s); } }
    if (syl.length > tones.length) err.push(`Text: ${syl.length} Silben, aber nur ${tones.length} Töne`); else if (syl.length < tones.length) warn.push(`Text: ${syl.length} Silben für ${tones.length} Töne`);
    syl.forEach((s, i) => { if (s && tones[i]) { const g = r.notes.filter((n) => Math.abs(n.t - tones[i].t) < 0.001); g[g.length - 1].w = s; } });
  }
  const notes = [...r.notes, ...l.notes].sort((x, y) => x.t - y.t || x.m - y.m);
  notes.forEach((n) => { if (n.tie && !notes.some((o) => o !== n && o.h === n.h && o.m === n.m && Math.abs(o.t - n.t - n.d) < 0.02)) err.push(`Bindebogen ohne Ziel bei t=${n.t} ${n.s}`); });
  const full = bars.length - (pickup ? 1 : 0), counts = (meta.sections || '').split(/\s+/).filter(Boolean).map(Number), sections = [];
  if (counts.reduce((x, y) => x + y, 0) !== full) err.push(`sections ergeben ${counts.reduce((x, y) => x + y, 0)} statt ${full} volle Takte`);
  let bi = 0; counts.forEach((c, i) => { const b1 = bi + c + (i === 0 && pickup ? 1 : 0); sections.push({ from: bars[bi], to: bars[b1] ?? r.end, bar0: bi, bar1: b1 }); bi = b1; });
  // Auftakte: Abschnitte dort beginnen lassen, wo die Phrase wirklich beginnt
  if (pickup) sections.forEach((s, i) => { if (i) { const x = s.from - pickup; if (r.notes.some((n) => Math.abs(n.t - x) < 0.01)) { s.from = x; sections[i - 1].to = x; } } });
  // Spielbarkeit
  for (const h of ['r', 'l']) { const by = {}; notes.filter((n) => n.h === h).forEach((n) => (by[n.t.toFixed(3)] ||= []).push(n)); for (const [t, g] of Object.entries(by)) { const ms = g.map((n) => n.m); if (Math.max(...ms) - Math.min(...ms) > 12) warn.push(`${h} t=${t}: Spanne über Oktave`); if (g.length > 4) warn.push(`${h} t=${t}: ${g.length} Töne`); if (new Set(g.map((n) => n.f)).size < g.length && g.every((n) => n.f)) err.push(`${h} t=${t}: Finger doppelt`); } const nf = notes.filter((n) => n.h === h && !n.f).length; if (nf) warn.push(`${h}: ${nf} Töne ohne Finger`); }
  if (!(meta.key in KEYS)) err.push('Tonart ' + meta.key);
  const song = { id, title: meta.title, composer: meta.composer, ...(meta.lyricist ? { lyricist: meta.lyricist } : {}), category: meta.category, level: +meta.level, fifths: KEYS[meta.key], minor: /m$/.test(meta.key), time: [a, b], pickup, bpm: +meta.bpm, length: r.end, credit: meta.credit || 'Satz: eigene Bearbeitung', ...(meta.search ? { search: meta.search } : {}), bars, sections, notes };
  // Ohne eigene Fingerangaben rechnet die App sie aus
  if (!song.notes.some((n) => n.f)) applyFingering(song);
  return { song, err, warn };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const only = process.argv.slice(2); let bad = 0; const index = [];
  for (const f of readdirSync(new URL('src/', ROOT)).filter((f) => f.endsWith('.txt')).sort()) {
    const id = f.slice(0, -4); if (only.length && !only.includes(id)) continue;
    let r; try { r = compile(id, readFileSync(new URL('src/' + f, ROOT), 'utf8')); } catch (e) { r = { err: [e.stack], warn: [] }; }
    r.warn.forEach((w) => console.log(`  ${id}: Hinweis: ${w}`)); r.err.forEach((e) => console.log(`! ${id}: FEHLER: ${e}`));
    if (r.err.length) { bad++; continue; }
    writeFileSync(new URL(id + '.json', ROOT), JSON.stringify(pack(r.song)));
    const { notes, bars, ...m } = r.song; index.push({ ...m, bars: bars.length, preview: preview(r.song) });
    console.log(`ok ${id}: ${bars.length} Takte, ${notes.length} Töne`);
  }
  if (!only.length) { const lib = new URL('library-index.json', ROOT); const extra = existsSync(lib) ? JSON.parse(readFileSync(lib)) : [], all = [...index, ...extra];
    // Die bekanntesten Lieder in Reihenfolge, je Zeile eine Kennung
    const hits = readFileSync(new URL('beliebt.txt', ROOT), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')); hits.forEach((h, i) => { const s = all.find((x) => x.id === h); if (s) s.hit = i + 1; else console.log('! beliebt.txt: unbekannt ' + h); });
    writeFileSync(new URL('index.json', ROOT), JSON.stringify(all)); console.log(`index.json: ${index.length} eigene + ${extra.length} Bibliothek`); }
  process.exitCode = bad ? 1 : 0;
}
