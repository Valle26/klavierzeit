// Noten importieren: MusicXML / MXL / MIDI → Song (siehe SPEC.md). Läuft im Browser und in Node (dort DOMParser übergeben).
import { parsePitch, struck } from './music.js';

const EPS = 0.004;
const rnd = (x) => Math.round(x * 1e4) / 1e4;
const fail = (msg) => { const e = new Error(msg); e.friendly = true; throw e; };

// ───────────────────────── Datei erkennen ─────────────────────────
/** @returns {Promise<Song>} Wirft Error mit freundlicher deutscher message. opts: {DOMParser, repeats, melody, report} */
export async function importFile(name, arrayBuffer, opts = {}) {
  const fileTitle = String(name || '').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{2,8}$/i, '').replace(/_+/g, ' ').trim();
  opts = { ...opts, fileTitle };
  try {
    const b = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    if (!b.length) fail('Die Datei ist leer. Lade sie am besten noch einmal herunter.');
    const head = String.fromCharCode(...b.subarray(0, 4));
    if (head === 'MThd' || head === 'RIFF') return parseMidi(b, opts);
    if (head.startsWith('PK')) {
      const own = (e) => !/^(META-INF|__MACOSX)\//i.test(e.name) && !/(^|\/)\./.test(e.name), mid = zipEntries(b).filter(own).find((e) => /\.(midi?|kar)$/i.test(e.name)); // Läden packen MIDI-Dateien oft als ZIP
      if (mid && !zipEntries(b).some((e) => own(e) && /\.(musicxml|xml|mxl)$/i.test(e.name))) return parseMidi(await zipRead(b, mid), { ...opts, fileTitle: mid.name.replace(/^.*[\\/]/, '').replace(/\.\w+$/, '').replace(/_+/g, ' ').trim() || fileTitle });
      return parseMusicXML(await readMxl(b), opts);
    }
    if (head === '%PDF') fail('Das ist eine PDF-Datei, also ein Bild der Noten. Ich brauche MusicXML (.musicxml, .mxl) oder MIDI (.mid). In MuseScore findest du das unter „Datei – Exportieren“.');
    const xml = decodeText(b);
    if (/^\s*(<\?xml|<!DOCTYPE|<!--|<score-)/i.test(xml)) return parseMusicXML(xml, opts);
    fail('Dieses Format kenne ich leider nicht. Es klappt mit MusicXML (.musicxml, .xml, .mxl) und MIDI (.mid).');
  } catch (e) {
    if (e && e.friendly) throw e;
    const err = new Error('Diese Datei konnte ich nicht lesen. Vielleicht ist sie beschädigt – versuch es mit einem neuen Export oder einem anderen Format.');
    err.friendly = true; err.cause = e; throw err;
  }
}

function decodeText(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  if (b[0] === 0x3c && b[1] === 0) return new TextDecoder('utf-16le').decode(b);
  const head = String.fromCharCode(...b.subarray(0, 120)), enc = /encoding\s*=\s*["']([\w-]+)["']/i.exec(head);
  try { return new TextDecoder(enc && !/^utf-?16/i.test(enc[1]) ? enc[1] : 'utf-8').decode(b).replace(/^\uFEFF/, ''); } catch { return new TextDecoder().decode(b); }
}

// ───────────────────────── ZIP (.mxl) ─────────────────────────
const MAX_UNZIPPED = 60e6;
export function zipEntries(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22; const stop = Math.max(0, e - 65535);
  while (e >= stop && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < stop || e < 0) fail('Die .mxl-Datei ist unvollständig. Lade sie am besten noch einmal herunter.');
  const n = v.getUint16(e + 10, true), out = []; let p = v.getUint32(e + 16, true);
  for (let i = 0; i < n && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50; i++) {
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    out.push({ name: new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)), method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), full: v.getUint32(p + 24, true), off: v.getUint32(p + 42, true) });
    p += 46 + nl + xl + cl;
  }
  return out;
}
export async function zipRead(b, entry) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), p = entry.off;
  if (p + 30 > b.length || v.getUint32(p, true) !== 0x04034b50) fail('Die .mxl-Datei ist beschädigt. Lade sie am besten noch einmal herunter.');
  const start = p + 30 + v.getUint16(p + 26, true) + v.getUint16(p + 28, true), data = b.subarray(start, start + entry.size);
  if (entry.method === 0) return data;
  if (entry.method !== 8) fail('Diese .mxl-Datei ist auf ungewohnte Art gepackt. Exportiere sie bitte als unkomprimiertes MusicXML (.musicxml).');
  if (typeof DecompressionStream === 'undefined') fail('Dein Browser kann .mxl nicht entpacken. Exportiere das Stück bitte als .musicxml.');
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > MAX_UNZIPPED) { reader.cancel(); fail('Diese Datei ist ungewöhnlich groß. Bitte nimm ein einzelnes Stück.'); } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; } return out;
}
export async function readMxl(b) {
  const list = zipEntries(b);
  if (list.some((e) => /\.msc[xz]$/i.test(e.name))) fail('Das ist eine MuseScore-Datei. Öffne sie in MuseScore und wähle „Datei – Exportieren – MusicXML“, dann klappt es.');
  const box = list.find((e) => /^META-INF\/container\.xml$/i.test(e.name)); let root = null;
  if (box) { const all = [...decodeText(await zipRead(b, box)).matchAll(/full-path\s*=\s*["']([^"']+)["']/g)].map((x) => x[1]); root = list.find((e) => e.name === (all.find((p) => /xml$/i.test(p)) || all[0])); }
  root ||= list.find((e) => /\.(musicxml|xml)$/i.test(e.name) && !/^META-INF/i.test(e.name));
  if (!root) fail('In dieser Datei stecken keine Noten, die ich lesen kann.');
  return decodeText(await zipRead(b, root));
}

// ───────────────────────── MusicXML ─────────────────────────
const kids = (el, name) => { const out = []; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!name || c.nodeName === name)) out.push(c); return out; };
const kid = (el, name) => { if (el) for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName === name) return c; return null; };
const text = (el, name) => { const k = name ? kid(el, name) : el; return k ? (k.textContent || '').trim() : ''; };
const num = (el, name, dflt = 0) => { const x = parseFloat(text(el, name)); return Number.isFinite(x) ? x : dflt; };
const deep = (el, name) => (el ? Array.from(el.getElementsByTagName(name)) : []);

/**
 * opts: DOMParser (nur Node), fileTitle, repeats: "expand" (Standard) | "once" (Wiederholungen nur einmal, letzte Klammer; D.C./D.S. wird trotzdem gespielt),
 *       melody: "auto" | "voice" | "piano" (nur bei Gesang + Klavier), report: [] (sammelt technische Hinweise)
 */
export function parseMusicXML(xml, opts = {}) {
  const Parser = opts.DOMParser || globalThis.DOMParser, report = opts.report || [];
  if (!Parser) fail('Hier fehlt ein XML-Leser.');
  xml = xml.replace(/^\uFEFF/, '').replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\]\s*)?>/i, '');
  let doc; try { doc = new Parser().parseFromString(xml, 'text/xml'); } catch { doc = null; }
  const root = doc && doc.documentElement;
  if (!root || deep(doc, 'parsererror').length) fail('Die Notendatei ist beschädigt oder unvollständig. Exportiere sie am besten noch einmal.');
  if (!/^score-(partwise|timewise)$/.test(root.nodeName)) fail('Das ist eine XML-Datei, aber keine Notendatei (MusicXML).');

  // Stimmen einsammeln
  const info = new Map();
  for (const sp of kids(kid(root, 'part-list') || root, 'score-part')) info.set(sp.getAttribute('id'), { name: (text(sp, 'part-name') + ' ' + text(sp, 'part-abbreviation') + ' ' + deep(sp, 'instrument-name').map((x) => text(x)).join(' ')).trim(), program: +(text(deep(sp, 'midi-program')[0]) || 0), channel: +(text(deep(sp, 'midi-channel')[0]) || 0) });
  const raw = new Map();
  if (root.nodeName === 'score-partwise') for (const p of kids(root, 'part')) raw.set(p.getAttribute('id'), kids(p, 'measure'));
  else for (const me of kids(root, 'measure')) for (const p of kids(me, 'part')) { const id = p.getAttribute('id'); if (!raw.has(id)) raw.set(id, []); raw.get(id).push(p); }
  const parts = [...raw].map(([id, ms]) => ({ id, ...(info.get(id) || { name: '', program: 0, channel: 0 }), ...readPart(ms) })).filter((p) => p.channel !== 10 && p.count);
  if (!parts.length) fail('In dieser Datei stehen keine Noten.');

  // Hände bestimmen
  const { pick, hint } = chooseParts(parts, opts.melody || 'auto');
  if (hint) report.push(hint);
  report.parts = parts.length; report.staves = Math.max(...parts.map((p) => p.staves));
  const N = Math.max(...pick.map((p) => p.part.measures.length));
  const lead = pick.find((p) => p.part.measures.length === N).part;
  const signs = lead.measures.map((_, i) => { const s = {}; for (const p of parts) if (p.measures[i]) for (const [k, v] of Object.entries(p.measures[i].signs)) if (v && !s[k]) s[k] = v; return s; });
  const measures = lead.measures.map((me, i) => {
    const notes = []; let len = 0;
    for (const { part, hand } of pick) { const x = part.measures[i]; if (!x) continue; len = Math.max(len, x.len); for (const n of x.notes) { const h = hand(n); if (h) notes.push({ ...n, h }); } }
    for (const p of parts) if (p.measures[i]) len = Math.max(len, p.measures[i].len);
    return { notes, len, beats: me.beats, type: me.type, fifths: me.fifths, implicit: me.implicit };
  });

  // Ablauf: Wiederholungen, Klammern, D.C./D.S.
  const order = playOrder(signs, opts.repeats || 'expand', report);
  let bars = order.map((i) => ({ ...measures[i], i }));
  while (bars.length > 1 && !bars[bars.length - 1].notes.length) bars.pop();
  while (bars.length > 1 && !bars[0].notes.length) bars.shift();
  if (!bars.length || !bars.some((b) => b.notes.length)) fail('In dieser Datei stehen keine Klaviernoten.');
  bars = joinShortBars(bars, report);

  // Zusammensetzen
  const notes = [], starts = [], times = [], keys = []; let t = 0;
  bars.forEach((b, i) => {
    starts.push(rnd(t));
    const p = bars[i - 1];
    if (!p || p.beats !== b.beats || p.type !== b.type) times.push([i, b.beats, b.type]);
    if (!p || p.fifths !== b.fifths) keys.push([i, b.fifths]);
    for (const n of b.notes) notes.push({ t: t + n.pos, d: n.d, m: n.m, h: n.h, f: n.f, s: n.s, ...(n.tie ? { tie: 1 } : {}), ...(n.w && n.h === 'r' ? { w: n.w } : {}) });
    t += b.len;
  });
  const nominal = bars[0].beats * 4 / bars[0].type, pickup = bars.length > 1 && bars[0].len < nominal - EPS ? rnd(bars[0].len) : 0;
  const cred = kids(root, 'credit').map((c) => ({ type: text(c, 'credit-type').toLowerCase(), str: kids(c, 'credit-words').map((w) => w.textContent).join('').trim() })).filter((c) => c.str);
  const ident = kid(root, 'identification'), creators = ident ? kids(ident, 'creator') : [];
  const clean = (s) => s.replace(/\s+/g, ' ').trim();
  const bad = (s) => !s || /^(title|titel|untitled|score|partitura|unbenannt.*)$/i.test(s);
  const title = [text(kid(root, 'work'), 'work-title'), text(root, 'movement-title'), (cred.find((c) => c.type === 'title') || {}).str, opts.fileTitle, 'Ohne Titel'].map((s) => clean(s || '')).find((s) => !bad(s));
  const who = (type) => clean(creators.filter((c) => (c.getAttribute('type') || '').toLowerCase() === type).map((c) => c.textContent).join(', '));
  let composer = who('composer') || clean((cred.find((c) => c.type === 'composer') || {}).str || ''); if (/^(composer|komponist.*)$/i.test(composer)) composer = '';
  const mode = lead.mode;
  report.meta = { rights: ident ? kids(ident, 'rights').map((x) => text(x)) : [], creators: creators.map((c) => [c.getAttribute('type'), text(c)]), credits: cred.map((c) => c.str), sourceTitle: title };
  return finish({ title, composer, lyricist: who('lyricist') || who('poet'), fifths: bars[0].fifths, mode, time: [bars[0].beats, bars[0].type], pickup, bpm: lead.tempo || parts.map((p) => p.tempo).find(Boolean) || 0, length: rnd(t), bars: starts, times, keys, notes, credit: 'Eigener Import' + (who('arranger') ? ', Satz: ' + who('arranger') : ''), hint, seed: xml }, opts);
}

function readPart(ms) {
  let div = 1, beats = 4, type = 4, fifths = 0, mode = null, trans = 0, staves = 1, tempo = 0, count = 0, words = ''; const clefs = {};
  const measures = ms.map((me) => {
    let pos = 0, max = 0, last = 0; const notes = [], signs = {};
    const sound = (s) => { const x = parseFloat(s.getAttribute('tempo')); if (x > 0 && !tempo) tempo = x; if (s.getAttribute('dacapo') === 'yes') signs.dc = 1; if (s.getAttribute('dalsegno')) signs.ds = 1; if (s.getAttribute('fine')) signs.fine = 1; if (s.getAttribute('tocoda')) signs.tocoda = 1; if (s.getAttribute('segno')) signs.segno = 1; if (s.getAttribute('coda')) signs.coda = 1; };
    for (const el of kids(me)) {
      const k = el.nodeName;
      if (k === 'note') {
        if (kid(el, 'grace') || kid(el, 'cue')) continue;
        const d = num(el, 'duration') / div, chord = !!kid(el, 'chord'), at = chord ? last : pos;
        if (!chord) { last = pos; pos += d; if (pos > max) max = pos; }
        const p = kid(el, 'pitch'); if (!p || d <= 0) continue;
        if (el.getAttribute('print-object') === 'no') { signs.hidden = 1; continue; }
        const alter = Math.round(num(p, 'alter')), octave = num(p, 'octave', 4), step = text(p, 'step').toUpperCase();
        let s = step + ({ '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' }[alter] ?? '') + octave, m;
        try { m = parsePitch(s).m; } catch { continue; }
        if (Math.abs(alter) > 2) m += alter; if (trans) { m += trans; s = null; } if (m < 21 || m > 108) continue;
        const n = { pos: at, d, m, s, staff: num(el, 'staff', 1), voice: text(el, 'voice') || '1', f: 0 };
        if (kids(el, 'tie').some((x) => x.getAttribute('type') === 'start') || deep(el, 'tied').some((x) => x.getAttribute('type') === 'start')) n.tie = 1;
        const f = /[1-5]/.exec(deep(el, 'fingering').map((x) => text(x)).join(' ')); if (f) n.f = +f[0];
        const ly = kids(el, 'lyric').sort((a, b) => (parseInt(a.getAttribute('number')) || 1) - (parseInt(b.getAttribute('number')) || 1))[0];
        if (ly && (parseInt(ly.getAttribute('number')) || 1) === 1) { const w = kids(ly, 'text').map((x) => x.textContent.trim()).join(' ').replace(/^\d+\.\s*/, ''); if (w) n.w = w + (/^(begin|middle)$/.test(text(ly, 'syllabic')) && !w.endsWith('-') ? '-' : ''); }
        notes.push(n); count++;
      } else if (k === 'backup') pos = Math.max(0, pos - num(el, 'duration') / div);
      else if (k === 'forward') { pos += num(el, 'duration') / div; if (pos > max) max = pos; }
      else if (k === 'attributes') {
        div = num(el, 'divisions', div) || 1; staves = Math.max(staves, num(el, 'staves', 1));
        const key = kid(el, 'key'); if (key && kid(key, 'fifths')) { fifths = Math.max(-7, Math.min(7, num(key, 'fifths'))); mode ??= text(key, 'mode') || null; }
        const time = kid(el, 'time'); if (time && kid(time, 'beats')) { const b = text(time, 'beats').split('+').reduce((a, x) => a + (+x || 0), 0), y = num(time, 'beat-type', 4); if (b > 0 && y > 0) { beats = b; type = y; } }
        for (const c of kids(el, 'clef')) { const n = +(c.getAttribute('number') || 1); clefs[n] ??= text(c, 'sign'); }
        const tr = kid(el, 'transpose'); if (tr) trans = num(tr, 'chromatic') + 12 * num(tr, 'octave-change');
      } else if (k === 'direction') {
        for (const s of kids(el, 'sound')) sound(s);
        for (const dt of kids(el, 'direction-type')) for (const x of kids(dt)) {
          if (x.nodeName === 'segno') signs.segno = 1; else if (x.nodeName === 'coda') { signs.coda = 1; }
          else if (x.nodeName === 'words') { const w = x.textContent.trim(); if (/^(d\.?\s*c\.?|da\s*capo)\b/i.test(w)) signs.dc = 1; else if (/^(d\.?\s*s\.?|dal\s*segno)(\b|$)/i.test(w)) signs.ds = 1; else if (/^fine\.?$/i.test(w)) signs.fine = 1; else if (/^to\s*coda/i.test(w)) signs.tocoda = 1; else if (!words && !tempo) words = w; }
          else if (x.nodeName === 'metronome' && !tempo) { const u = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25 }[text(x, 'beat-unit')] || 1, pm = parseFloat(text(x, 'per-minute').replace(/^\D+/, '')); if (pm > 0) tempo = pm * u * (kid(x, 'beat-unit-dot') ? 1.5 : 1); }
        }
      } else if (k === 'sound') sound(el);
      else if (k === 'barline') {
        const r = kid(el, 'repeat'), e = kid(el, 'ending');
        if (r) { if (r.getAttribute('direction') === 'forward') signs.fwd = 1; else signs.back = Math.max(2, +(r.getAttribute('times') || 2)); }
        if (e) { const ns = (e.getAttribute('number') || '1').split(/[\s,.]+/).map(Number).filter(Boolean), ty = e.getAttribute('type'); if (ty === 'start') signs.volta = ns.length ? ns : [1]; else signs.voltaEnd = 1; }
        if (kid(el, 'segno')) signs.segno = 1; if (kid(el, 'coda')) signs.coda = 1;
      }
    }
    return { notes, len: max || beats * 4 / type, beats, type, fifths, implicit: me.getAttribute('implicit') === 'yes', signs };
  });
  if (!tempo && words) tempo = { largo: 50, lento: 56, adagio: 60, andante: 76, andantino: 84, moderato: 96, allegretto: 108, allegro: 126, vivace: 144, presto: 168 }[(/largo|lento|adagio|andantino|andante|moderato|allegretto|allegro|vivace|presto/i.exec(words) || [''])[0].toLowerCase()] || 0;
  return { measures, staves, count, clefs, tempo, mode };
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const partNotes = (p) => p.measures.flatMap((me, i) => me.notes.map((n) => ({ ...n, i })));
const VOICE = /voice|vocal|sing|gesang|stimme|melod|sopran|alto?\b|tenor|bar[iy]ton|solo|chant|voix|canto|voz|lead/i, KEYS = /piano|klavier|keyboard|pianoforte|clavi|harpsi|cembalo|organ|orgel|grand|pno|kl\./i;

function chooseParts(parts, melody) {
  const twoStaff = (n) => (n.staff >= 2 ? 'l' : 'r'), keysy = (p) => KEYS.test(p.name) || (p.program >= 1 && p.program <= 8);
  const grand = parts.filter((p) => p.staves >= 2);
  const two = grand.find((p) => KEYS.test(p.name)) || grand.find(keysy) || grand[0];
  if (two) {
    const high = Math.max(2, two.staves), hand = high > 2 ? (n) => (n.staff >= high ? 'l' : 'r') : twoStaff;
    const singer = parts.find((p) => p !== two && p.staves === 1 && VOICE.test(p.name)) || (parts.length === 2 ? parts.find((p) => p !== two && p.staves === 1) : null);
    if (!singer || melody === 'piano') return { pick: [{ part: two, hand }], hint: parts.length > 1 ? 'Nur die Klavierstimme wurde übernommen.' : '' };
    // Spielt die rechte Hand die Melodie schon mit?
    const have = new Set(partNotes(two).filter((n) => hand(n) === 'r').map((n) => n.i + ':' + n.pos.toFixed(2) + ':' + n.m % 12)), sung = partNotes(singer);
    const share = sung.filter((n) => have.has(n.i + ':' + n.pos.toFixed(2) + ':' + n.m % 12)).length / (sung.length || 1);
    if (melody !== 'voice' && share > 0.7) {
      const w = new Map(sung.filter((n) => n.w).map((n) => [n.i + ':' + n.pos.toFixed(2), n.w]));
      two.measures.forEach((me, i) => { for (const n of me.notes) if (hand(n) === 'r' && !n.w) { const k = i + ':' + n.pos.toFixed(2); if (w.has(k)) { n.w = w.get(k); w.delete(k); } } });
      return { pick: [{ part: two, hand }], hint: 'Klavierstimme mit Melodie, Text aus der Gesangsstimme.' };
    }
    return { pick: [{ part: singer, hand: () => 'r' }, { part: two, hand: (n) => (hand(n) === 'l' ? 'l' : null) }], hint: 'Rechts spielst du die Gesangsmelodie, links die Bassstimme des Klaviers.' };
  }
  if (parts.length === 1) { const p = parts[0], low = p.clefs[1] === 'F' && mean(partNotes(p).map((n) => n.m)) < 55; return { pick: [{ part: p, hand: () => (low ? 'l' : 'r') }], hint: '' }; }
  const pool = parts.filter(keysy).length >= 2 ? parts.filter(keysy) : parts, by = pool.map((p) => ({ p, a: mean(partNotes(p).map((n) => n.m)) }));
  const top = by.find((x) => VOICE.test(x.p.name) && !/bass/i.test(x.p.name)) || by.reduce((a, b) => (b.a > a.a ? b : a)), rest = by.filter((x) => x !== top), low = rest.reduce((a, b) => (b.a < a.a ? b : a));
  return { pick: [{ part: top.p, hand: () => 'r' }, { part: low.p, hand: () => 'l' }], hint: pool.length > 2 ? 'Mehrere Instrumente: Ich habe die Melodie nach rechts und die tiefste Stimme nach links gelegt.' : '' };
}

export function playOrder(signs, how = 'expand', report = []) {
  const n = signs.length, plain = signs.map((_, i) => i);
  // Klammern auf Takte verteilen
  const volta = new Array(n).fill(null); let open = null;
  signs.forEach((s, i) => { if (s.volta) open = s.volta; volta[i] = open; if (s.voltaEnd) open = null; });
  const group = (i) => { let hi = 0; for (let j = i; j < n && volta[j]; j++) hi = Math.max(hi, ...volta[j]); for (let j = i; j >= 0 && volta[j]; j--) hi = Math.max(hi, ...volta[j]); return hi; };
  const out = [], limit = Math.max(40, n * 6); let i = 0, from = 0, pass = 1, jumped = false, leftVolta = false;
  while (i < n) {
    if (out.length > limit) { report.push('Wiederholungen unklar, Stück einmal durchgespielt.'); return plain; }
    const s = signs[i];
    if (s.fwd && from !== i) { from = i; pass = 1; leftVolta = false; }
    if (leftVolta && !volta[i]) { pass = 1; from = i; leftVolta = false; }
    if (volta[i]) {
      const last = group(i), want = how === 'once' || jumped ? last : pass;
      if (!volta[i].includes(want)) { i++; continue; }
      if (want >= last) leftVolta = true;
    }
    out.push(i);
    if (jumped && s.fine) break;
    if (jumped && s.tocoda) { const c = signs.findIndex((x, j) => j > i && x.coda && !x.tocoda); if (c > 0) { i = c; continue; } }
    if (s.back && how === 'expand' && !jumped) {
      const total = volta[i] ? Math.max(s.back, group(i)) : s.back;
      if (pass < total) { pass++; i = from; leftVolta = false; continue; }
      if (!volta[i]) { pass = 1; from = i + 1; }
    }
    if (!jumped && (s.dc || s.ds)) {
      const target = s.ds ? signs.findIndex((x) => x.segno) : 0;
      if (target >= 0 && target <= i) { jumped = true; i = target; from = target; pass = 1; leftVolta = false; continue; }
    }
    i++;
  }
  if (!out.length) return plain;
  return out;
}

// Geteilte Takte (Auftakt nach Wiederholung) wieder zusammensetzen, unvollständige Takte auffüllen
function joinShortBars(bars, report) {
  const out = [];
  for (const b of bars) {
    const p = out[out.length - 1], full = b.beats * 4 / b.type;
    if (p && out.length > 1 && p.len < full - EPS && b.len < full - EPS && p.beats === b.beats && p.type === b.type && Math.abs(p.len + b.len - full) < EPS) { p.notes = [...p.notes, ...b.notes.map((n) => ({ ...n, pos: n.pos + p.len }))]; p.len = full; p.joined = 1; continue; }
    out.push({ ...b, notes: [...b.notes] });
  }
  // Auftakt, der mit dem ersten (kurzen) Takt zusammen einen ganzen ergibt, bleibt Auftakt
  const first = out[0].beats * 4 / out[0].type, pick = out[0].len < first - EPS ? out[0].len : 0;
  out.forEach((b, i) => {
    const full = b.beats * 4 / b.type;
    if (b.len > full + EPS) { report.push(`Takt ${i + 1} ist zu lang (${rnd(b.len)} statt ${full}).`); report.irregular = (report.irregular || 0) + 1; }
    else if (b.len < full - EPS && i && !(i === out.length - 1 && pick && Math.abs(b.len + pick - full) < EPS)) { if (i < out.length - 1) { report.push(`Takt ${i + 1} war zu kurz (${rnd(b.len)} statt ${full}).`); report.irregular = (report.irregular || 0) + 1; } b.len = full; }
  });
  return out;
}

// ───────────────────────── MIDI ─────────────────────────
export function parseMidi(buf, opts = {}) {
  let b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); const report = opts.report || [];
  if (String.fromCharCode(...b.subarray(0, 4)) === 'RIFF') { let i = 0; while (i < b.length - 4 && String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]) !== 'MThd') i++; b = b.subarray(i); }
  if (b.length < 14 || String.fromCharCode(...b.subarray(0, 4)) !== 'MThd') fail('Das ist keine gültige MIDI-Datei.');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), format = v.getUint16(8), ppq = v.getUint16(12);
  if (format > 1) fail('Diese MIDI-Datei enthält mehrere Stücke auf einmal. Bitte nimm eine einzelne Datei.');
  if (ppq & 0x8000 || !ppq) fail('Diese MIDI-Datei hat keine Takteinteilung, daraus kann ich leider keine Noten machen.');
  const tempos = [], sigs = [], keySigs = [], tracks = [], lyrics = []; let p = 8 + v.getUint32(4), title = '';
  while (p + 8 <= b.length) {
    const id = String.fromCharCode(...b.subarray(p, p + 4)), end = Math.min(b.length, p + 8 + v.getUint32(p + 4)); p += 8;
    if (id === 'MTrk') { const tr = readTrack(b, p, end, ppq, { tempos, sigs, keySigs, lyrics }); if (!title && tr.name && !tr.notes.length && !tracks.length) title = tr.name; tracks.push(tr); }
    p = end;
  }
  const playing = tracks.flatMap((tr) => { const by = new Map(); for (const n of tr.notes) { if (n.ch === 9) continue; const k = format === 0 ? n.ch : 0; if (!by.has(k)) by.set(k, { name: tr.name, program: tr.programs[n.ch] ?? 0, notes: [] }); by.get(k).notes.push(n); } return [...by.values()]; });
  if (!playing.length) fail('In dieser MIDI-Datei stehen keine Töne.');
  let { notes, hint, split } = midiHands(playing, sigs); if (hint) report.push(hint);

  // Raster: je Viertel Sechzehntel oder Triolen
  const beatsMap = new Map(); for (const n of notes) { const k = Math.floor(n.t + 0.06); if (!beatsMap.has(k)) beatsMap.set(k, []); beatsMap.get(k).push(n.t - k); }
  const grids = new Map(); let miss = 0, cnt = 0;
  for (const [k, xs] of beatsMap) { const err = (g) => xs.reduce((a, x) => a + Math.abs(x * g - Math.round(x * g)) / g, 0) / xs.length; const e4 = err(4), e3 = err(3), e6 = err(6); let g = 4; if (e4 > 0.03) { if (e3 < e4 * 0.6) g = 3; else if (e6 < e4 * 0.45) g = 6; } grids.set(k, g); miss += err(g) * xs.length; cnt += xs.length; }
  if (miss / cnt > 0.055) { hint = [hint, 'Die Aufnahme ist frei eingespielt, der Rhythmus ist nur angenähert.'].filter(Boolean).join(' '); report.push('frei eingespielt'); }
  const snap = (x) => { const k = Math.floor(x + 0.06), g = grids.get(k) || 4; return k + Math.round((x - k) * g) / g; };
  for (const n of notes) { n.end = n.t + n.d; n.t = Math.max(0, snap(n.t)); n.g = grids.get(Math.floor(n.t + 0.06)) || 4; }
  if (split) notes.forEach((n) => delete n.h), splitHands(notes);
  notes = tidyDurations(notes, snap);

  // Taktarten, Auftakt, führende leere Takte
  sigs.sort((a, c) => a.t - c.t); if (!sigs.length || sigs[0].t > 0.01) sigs.unshift({ t: 0, n: 4, d: 4 });
  const last = Math.max(...notes.map((n) => n.t + n.d)), first = Math.min(...notes.map((n) => n.t)); let bars = [];
  for (let i = 0, t = 0, si = 0; t < last - EPS && i < 5000; i++) { while (sigs[si + 1] && sigs[si + 1].t <= t + 0.05) si++; const s = sigs[si], len = s.n * 4 / s.d; bars.push({ t, len, n: s.n, d: s.d }); t += len; }
  while (bars.length > 1 && bars[1].t <= first + EPS) bars.shift();
  let off = bars[0].t, pickup = 0; const gap = first - off; if (bars.length > 1 && gap >= bars[0].len / 2 - EPS) { pickup = bars[0].len - gap; off = first; bars[0].len = pickup; bars[0].t = first; }
  notes.forEach((n) => { n.t -= off; }); bars.forEach((x) => { x.t -= off; });
  const end = bars[bars.length - 1].t + bars[bars.length - 1].len;

  // Tonart
  const guess = guessKey(notes), given = keySigs.sort((a, c) => a.t - c.t)[0], key = given && (given.fifths !== 0 || guess.score(0) > guess.best - 0.08) ? { fifths: given.fifths, minor: given.minor } : guess;
  for (const n of notes) n.s = spellIn(n.m, key.fifths);
  // Über Taktstriche und krumme Dauern binden
  const out = []; for (const n of notes) { let t = n.t; const stop = n.t + n.d; while (t < stop - EPS) { const bar = bars.findLast((x) => x.t <= t + EPS), room = Math.min(stop, bar.t + bar.len) - t, d = noteLength(room); if (!(room > EPS) || !(d > 0)) break; const more = t + d < stop - EPS; out.push({ t, d, m: n.m, h: n.h, f: 0, s: n.s, ...(more ? { tie: 1 } : {}) }); t += d; } }
  for (const l of lyrics) { const n = out.filter((x) => x.h === 'r' && Math.abs(x.t - (l.t - off)) < 0.15).pop(); if (n && !n.w) n.w = l.s; }
  // Tempo: das am längsten gültige
  tempos.sort((a, c) => a.t - c.t); let bpm = 0, best = -1; const held = new Map(); tempos.forEach((x, i) => { const len = Math.max(0, Math.min(last, tempos[i + 1] ? tempos[i + 1].t : last) - x.t), k = Math.round(x.bpm); held.set(k, (held.get(k) || 0) + len); }); for (const [k, l] of held) if (l > best) { best = l; bpm = k; }
  const times = []; bars.forEach((x, i) => { const q = bars[i - 1]; if (!q || q.n !== x.n || q.d !== x.d) times.push([i, x.n, x.d]); });
  return finish({ title: opts.fileTitle || title || tracks.map((t) => t.name).find(Boolean) || 'Ohne Titel', composer: '', fifths: key.fifths, mode: key.minor ? 'minor' : 'major', time: [bars[0].n, bars[0].d], pickup: rnd(pickup), bpm: bpm || 120, length: rnd(end), bars: bars.map((x) => rnd(x.t)), times, keys: [[0, key.fifths]], notes: out, credit: 'Eigener Import', hint, seed: String(b.length) + notes.slice(0, 200).map((n) => n.m + ',' + n.t).join() }, opts);
}

function readTrack(b, p, end, ppq, g) {
  let t = 0, run = 0, name = ''; const notes = [], on = new Map(), programs = {};
  const vlq = () => { let x = 0, c, i = 0; do { c = b[p++] ?? 0; x = (x << 7) | (c & 127); } while (c & 128 && ++i < 5); return x >>> 0; };
  while (p < end) {
    t += vlq(); let st = b[p]; if (st & 128) { p++; if (st < 0xf0) run = st; } else st = run;
    const q = t / ppq;
    if (st === 0xff) {
      const ty = b[p++], len = vlq(), d = b.subarray(p, p + len); p += len; const str = () => { try { return new TextDecoder('utf-8', { fatal: true }).decode(d).trim(); } catch { return new TextDecoder('latin1').decode(d).trim(); } };
      if (ty === 0x51 && len >= 3) { const us = (d[0] << 16) | (d[1] << 8) | d[2]; if (us) g.tempos.push({ t: q, bpm: 6e7 / us }); }
      else if (ty === 0x58 && d[0]) g.sigs.push({ t: q, n: d[0], d: 2 ** Math.min(5, d[1]) });
      else if (ty === 0x59) { const f = d[0] > 127 ? d[0] - 256 : d[0]; if (Math.abs(f) <= 7) g.keySigs.push({ t: q, fifths: f, minor: d[1] === 1 }); }
      else if (ty === 3 && !name) name = str(); else if (ty === 5) { const s = str().replace(/[\\/\r\n]/g, ''); if (s) g.lyrics.push({ t: q, s }); } else if (ty === 0x2f) break;
    } else if (st === 0xf0 || st === 0xf7) p += vlq();
    else if (st >= 0x80) {
      const kind = st >> 4, ch = st & 15, a = b[p++], c = kind === 12 || kind === 13 ? 0 : b[p++], k = ch * 128 + a;
      if (kind === 12) programs[ch] ??= a;
      else if (kind === 9 && c > 0) { if (!on.has(k)) on.set(k, []); on.get(k).push(q); }
      else if (kind === 8 || kind === 9) { const s = (on.get(k) || []).shift(); if (s !== undefined && q > s && a >= 21 && a <= 108) notes.push({ t: s, d: q - s, m: a, ch }); }
    } else break; // kaputt: Rest der Spur ignorieren
  }
  return { name, notes, programs };
}

function midiHands(tr, sigs = []) {
  const avg = (x) => mean(x.notes.map((n) => n.m)), take = (x, h) => x.notes.map((n) => ({ ...n, h }));
  const L = tr.find((x) => /\b(left|links?|lh|l\.h\.|bass clef|linke hand)\b/i.test(x.name)), R = tr.find((x) => x !== L && /\b(right|rechts?|rh|r\.h\.|treble|rechte hand)\b/i.test(x.name));
  if (L && R) return { notes: [...take(R, 'r'), ...take(L, 'l')], hint: tr.length > 2 ? 'Nur die Klavierspuren wurden übernommen.' : '' };
  // Ganze Band: aus Melodie, Bass und Akkorden wird ein einfacher Klaviersatz
  if (tr.length > 2) { const m = melodyTrack(tr), rest = tr.filter((x) => x !== m); if (m) { const l = accompany(m, rest, sigs); if (l.length) return { notes: [...tune(m), ...l], hint: 'Aus der ganzen Band habe ich einen einfachen Klaviersatz gemacht: rechts die Melodie, links die Akkorde.' }; } }
  let use = tr; const keys = tr.filter((x) => x.program <= 7);
  if (tr.length > 2 && keys.length && keys.length < tr.length) use = keys;
  const hint = use.length < tr.length ? 'Nur die Klavierspuren wurden übernommen.' : '';
  if (use.length === 2) { const [x, y] = avg(use[0]) >= avg(use[1]) ? use : [use[1], use[0]]; if (avg(x) - avg(y) > 4) return { notes: [...take(x, 'r'), ...take(y, 'l')], hint }; }
  if (use.length <= 2) return { notes: use.flatMap((x) => take(x)), hint, split: true };
  const named = use.find((x) => /melod|vocal|voice|gesang|lead|sing/i.test(x.name)), top = named || use.reduce((a, x) => (avg(x) > avg(a) ? x : a)), low = use.filter((x) => x !== top).reduce((a, x) => (avg(x) < avg(a) ? x : a));
  return { notes: [...take(top, 'r'), ...take(low, 'l')], hint: 'Viele Instrumente: Ich habe die Melodie nach rechts und die tiefste Stimme nach links gelegt.' };
}

const SUNG = /melod|vocal|voice|voc\b|vox|gesang|stimme|lead|sing/i, BACK = /back|chor|choir|harmon|2nd|zweite/i;
/** Die Spur mit der Gesangsmelodie: am Namen erkannt, sonst an Lage, Einstimmigkeit und dem üblichen Kanal 4 */
function melodyTrack(tr) {
  const end = Math.max(...tr.flatMap((x) => x.notes.map((n) => n.t + n.d)));
  const rate = (x) => {
    if (x.notes.length < 8) return -9; const a = mean(x.notes.map((n) => n.m)), on = new Set(x.notes.map((n) => n.t.toFixed(2))).size, solo = on / x.notes.length, there = new Set(x.notes.map((n) => Math.floor(n.t / 4))).size / Math.max(1, end / 4);
    return (SUNG.test(x.name) && !BACK.test(x.name) ? 4 : 0) - (/bass|drum|pad|string|guit|chord|akkord/i.test(x.name) ? 2 : 0) + (x.notes[0].ch === 3 ? 1.2 : 0) + solo * 2 + Math.min(1, there * 1.4) - Math.abs(a - 69) / 9 - (x.program >= 32 && x.program < 40 ? 4 : 0) - (x.program >= 88 && x.program < 104 ? 1 : 0);
  };
  const best = tr.map((x) => [rate(x), x]).sort((a, b) => b[0] - a[0])[0]; return best[0] > 1.2 ? best[1] : null;
}
/** Nur die oberste Stimme, in eine Lage gebracht, in der die rechte Hand bequem liegt */
function tune(m) {
  const top = new Map(); for (const n of [...m.notes].sort((a, b) => a.t - b.t || b.m - a.m)) { const k = Math.round(n.t * 8); if (!top.has(k)) top.set(k, n); }
  const line = [...top.values()].sort((a, b) => a.t - b.t), sh = 12 * Math.round((71 - mean(line.map((n) => n.m))) / 12);
  return line.map((n, i) => ({ ...n, m: n.m + sh, d: Math.min(n.d, (line[i + 1]?.t ?? 1e9) - n.t), h: 'r' }));
}
const TRIADS = [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 5, 7]];
/** Je halbem Takt der Akkord der Band, gebrochen in Vierteln: Grundton, Quinte, Terz, Quinte */
function accompany(m, rest, sigs) {
  const all = rest.flatMap((x) => x.notes), low = rest.reduce((a, x) => (mean(x.notes.map((n) => n.m)) < mean(a.notes.map((n) => n.m)) ? x : a)), end = Math.max(...m.notes.map((n) => n.t + n.d)), ss = [...sigs].sort((a, b) => a.t - b.t);
  const chord = (a, b) => {
    const w = new Array(12).fill(0), add = (n, f) => { const d = Math.min(b, n.t + n.d) - Math.max(a, n.t); if (d > 0.02) w[n.m % 12] += Math.min(d, 1.5) * f; }; for (const n of all) add(n, 1); for (const n of m.notes) add(n, 0.3);
    const sum = w.reduce((x, y) => x + y, 0); if (sum < 0.4) return null; const deep = low.notes.filter((n) => n.t < b - 0.05 && n.t + n.d > a + 0.05).sort((x, y) => Math.abs(x.t - a) - Math.abs(y.t - a) || x.m - y.m)[0]?.m % 12; let best = null;
    for (let root = 0; root < 12; root++) TRIADS.forEach((t, k) => { const v = t.reduce((x, i) => x + w[(root + i) % 12], 0) / sum + (deep === root ? 0.28 : 0) - (k > 1 ? 0.12 : 0) - (t.some((i) => !w[(root + i) % 12]) ? 0.15 : 0); if (!best || v > best.v) best = { v, root, t }; });
    return best;
  };
  const out = []; let old = 45, prev = null;
  for (let t = 0, i = 0, no = 0; t < end - EPS && no < 5000; no++) {
    while (ss[i + 1] && ss[i + 1].t <= t + 0.05) i++; const s = ss[i] && ss[i].t <= t + 0.05 ? ss[i] : { n: 4, d: 4 }, len = s.n * 4 / s.d, beat = s.d === 8 && s.n % 3 === 0 ? 1.5 : s.d === 2 ? 2 : 1, beats = Math.max(1, Math.round(len / beat)), part = beats === 4 ? 2 : beats;
    for (let k = 0; k < beats; k += part) {
      const a = t + k * beat, c = chord(a, a + part * beat) || (a + part * beat <= end ? prev : null); if (!c) continue;
      let root = 36 + c.root; for (const r of [36 + c.root, 48 + c.root]) if (r >= 38 && r <= 53 && (Math.abs(r - old) < Math.abs(root - old) || root < 38)) root = r;
      const same = prev && prev.root === c.root && prev.t === c.t && k > 0, tones = same ? [c.t[1], c.t[2]] : [0, c.t[2], c.t[1]]; old = root; prev = c;
      if (a + part * beat > end - EPS && k + part >= beats) { for (const x of same ? [0, 7] : [0, c.t[2]]) out.push({ t: a, d: part * beat, m: root + x, h: 'l' }); continue; }
      for (let q = 0; q < part; q++) out.push({ t: a + q * beat, d: beat, m: root + tones[q % tones.length], h: 'l' });
    }
    t += len;
  }
  return out;
}

// Wandernder Trennpunkt: jede Gruppe wird dort geteilt, wo beide Hände bequem und nah an ihrer letzten Lage bleiben
export function splitHands(notes) {
  const by = new Map(); for (const n of notes) { const k = n.t.toFixed(3); if (!by.has(k)) by.set(k, []); by.get(k).push(n); }
  const groups = [...by.values()].map((g) => g.sort((a, b) => a.m - b.m)).sort((a, b) => a[0].t - b[0].t);
  const all = notes.map((n) => n.m).sort((a, b) => a - b), lowHalf = all[Math.floor(all.length * 0.2)], topHalf = all[Math.floor(all.length * 0.8)];
  let beams = [{ c: 0, l: Math.min(52, lowHalf), r: Math.max(64, topHalf), prev: null, k: 0 }];
  groups.forEach((g, gi) => {
    const next = [];
    for (const s of beams) for (let k = 0; k <= g.length; k++) {
      const L = g.slice(0, k), R = g.slice(k); let c = s.c, l = s.l, r = s.r;
      if (L.length) { const x = mean(L.map((n) => n.m)); c += Math.abs(x - l) + Math.max(0, L[k - 1].m - L[0].m - 12) * 6 + Math.max(0, x - 60) * 0.8 + (L.length > 4 ? 6 : 0); l = l * 0.6 + x * 0.4; }
      if (R.length) { const x = mean(R.map((n) => n.m)); c += Math.abs(x - r) + Math.max(0, R[R.length - 1].m - R[0].m - 12) * 6 + Math.max(0, 57 - x) * 0.8 + (R.length > 4 ? 6 : 0); r = r * 0.6 + x * 0.4; }
      if (r < l + 3) c += 6; next.push({ c, l, r, prev: s, k, gi });
    }
    beams = next.sort((a, b) => a.c - b.c).slice(0, 24);
  });
  for (let s = beams[0]; s.prev; s = s.prev) groups[s.gi].forEach((n, i) => { n.h = i < s.k ? 'l' : 'r'; });
  return notes;
}

function tidyDurations(notes, snap) {
  const seen = new Map(); notes.sort((a, b) => a.t - b.t || a.m - b.m);
  for (const n of notes) { const k = n.h + n.m + ':' + n.t.toFixed(3), o = seen.get(k); if (o) o.end = Math.max(o.end, n.end); else seen.set(k, n); }
  const out = [...seen.values()];
  for (const h of ['r', 'l']) {
    const mine = out.filter((n) => n.h === h), on = [...new Set(mine.map((n) => n.t))];
    for (const n of mine) {
      const least = 1 / n.g; let end = Math.max(n.t + least, snap(n.end)); const next = on.find((x) => x > n.t + EPS) ?? Math.ceil(end - EPS);
      if (end < next && (next - end <= 0.26 || (n.end - n.t) / (next - n.t) > 0.6) && next - n.t <= 4) end = next;   // kleine Lücken sind Artikulation, keine Pausen
      else if (end > next && n.end - next < 0.2) end = next;                                                          // kleine Überlappung = Legato
      const same = mine.find((x) => x.m === n.m && x.t > n.t + EPS); if (same && end > same.t) end = same.t;
      n.d = end - n.t;
    }
    for (const t of on) { const g = mine.filter((n) => n.t === t); if (g.length > 1) { const d = Math.max(...g.map((n) => n.d)), lo = Math.min(...g.map((n) => n.d)); if (d - lo <= 0.51) g.forEach((n) => { const same = mine.find((x) => x.m === n.m && x.t > n.t + EPS); if (!same || same.t >= t + d - EPS) n.d = d; }); } }
  }
  return out;
}
const LENGTHS = [4, 3, 2, 1.5, 1, 0.75, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6];
const noteLength = (x) => { for (const l of LENGTHS) if (Math.abs(l - x) < 0.01) return x; const rest3 = Math.abs(x * 4 - Math.round(x * 4)) > 0.02; for (const l of LENGTHS) if (l < x && (rest3 || Math.abs(l * 4 - Math.round(l * 4)) < 0.02)) return l; return x; };

// ───────────────────────── Tonart und Schreibweise ─────────────────────────
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export function guessKey(notes) {
  const w = new Array(12).fill(0); for (const n of notes) w[n.m % 12] += Math.min(n.d, 2) + 0.2;
  const corr = (a, sh) => { const x = a.map((_, i) => a[(i - sh + 12) % 12]), mx = mean(x), mw = mean(w); let s = 0, p = 0, q = 0; x.forEach((y, i) => { s += (y - mx) * (w[i] - mw); p += (y - mx) ** 2; q += (w[i] - mw) ** 2; }); return s / Math.sqrt(p * q || 1); };
  const end = notes.reduce((a, n) => (n.t + n.d > a.t + a.d + EPS || (Math.abs(n.t + n.d - a.t - a.d) < EPS && n.m < a.m) ? n : a), notes[0]).m % 12, list = [];
  for (let f = -5; f <= 6; f++) { const maj = ((f * 7) % 12 + 12) % 12, mi = (maj + 9) % 12; list.push({ fifths: f, minor: false, c: corr(MAJ, maj) + (end === maj ? 0.08 : 0) }, { fifths: f, minor: true, c: corr(MIN, mi) + (end === mi ? 0.08 : 0) }); }
  list.sort((a, b) => b.c - a.c); return { ...list[0], best: list[0].c, score: (f) => Math.max(...list.filter((x) => x.fifths === f).map((x) => x.c)) };
}
/** Schreibweise passend zur Tonart (auch Cis in d-Moll, Gis in a-Moll) */
export function spellIn(m, fifths = 0) {
  const pc = m % 12; for (let q = fifths - 3; q <= fifths + 8; q++) if (((q * 7) % 12 + 12) % 12 === pc) { const letter = 'FCGDAEB'[((q + 1) % 7 + 7) % 7], alter = Math.floor((q + 1) / 7), natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter]; return letter + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)) + ((m - alter - natural) / 12 - 1); }
}

// ───────────────────────── Gemeinsamer Abschluss ─────────────────────────
function finish(x, opts) {
  // doppelte Töne (zwei Stimmen auf derselben Taste) zusammenlegen
  const seen = new Map(); for (const n of x.notes) { n.t = rnd(n.t); n.d = rnd(n.d); n.s ||= spellIn(n.m, x.fifths); const k = n.h + n.m + '@' + n.t, o = seen.get(k); if (!o) seen.set(k, n); else { if (n.d > o.d) { o.d = n.d; if (n.tie) o.tie = 1; else delete o.tie; } if (n.f && !o.f) o.f = n.f; if (n.w && !o.w) o.w = n.w; } }
  const notes = [...seen.values()].sort((a, b) => a.t - b.t || a.m - b.m || (a.h < b.h ? -1 : 1));
  if (!notes.some((n) => n.h === 'r')) for (const n of notes) if (notes.every((q) => q.m > 47)) n.h = 'r';
  // Silben gehören an den obersten Ton
  const at = new Map(); for (const n of notes) if (n.h === 'r') { if (!at.has(n.t)) at.set(n.t, []); at.get(n.t).push(n); }
  for (const g of at.values()) { const w = g.map((n) => n.w).find(Boolean); if (w) { g.forEach((n) => delete n.w); g[g.length - 1].w = w; } }
  // Bindebögen nur mit Ziel
  const starts = new Set(notes.map((n) => n.h + n.m + '@' + Math.round(n.t * 100)));
  for (const n of notes) if (n.tie) { const e = Math.round((n.t + n.d) * 100); if (![e - 1, e, e + 1].some((q) => starts.has(n.h + n.m + '@' + q))) delete n.tie; }
  if (notes.length > 20000) fail('Dieses Stück ist zu lang für die App. Bitte nimm einen einzelnen Satz.');
  const minor = isMinor(notes, x.fifths, x.mode);
  const id = opts.id || 'eigen-' + ((x.title || 'stueck').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'stueck') + '-' + hash(x.seed);
  const song = { id, title: x.title, composer: x.composer || '', ...(x.lyricist ? { lyricist: x.lyricist } : {}), category: 'Eigene', level: 1, fifths: x.fifths, minor, time: x.time, pickup: x.pickup, bpm: Math.round(Math.max(30, Math.min(240, x.bpm || 90))), length: x.length, credit: x.credit, ...(x.hint ? { hint: x.hint } : {}), bars: x.bars, ...(x.times.length > 1 ? { times: x.times.slice(1) } : {}), ...(x.keys.length > 1 ? { keys: x.keys.slice(1) } : {}), sections: [], notes };
  song.sections = splitSections(song);
  if (opts.fingers !== false) applyFingering(song);
  song.level = estimateLevel(song);
  return song;
}
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

function isMinor(notes, fifths, mode) {
  if (mode === 'minor') return true;
  const tonic = (((fifths * 7 + 9) % 12) + 12) % 12, end = Math.max(...notes.map((n) => n.t + n.d)), lastBass = notes.filter((n) => n.t + n.d > end - 0.05).reduce((a, n) => (n.m < a.m ? n : a)).m % 12;
  if (lastBass !== tonic) return false;
  const lead = notes.filter((n) => n.m % 12 === (tonic + 11) % 12).length, low7 = notes.filter((n) => n.m % 12 === (tonic + 10) % 12).length;
  return mode !== 'major' || lead > low7;
}

// ───────────────────────── Lernabschnitte ─────────────────────────
export function splitSections(song) {
  const { bars, length, pickup } = song, N = bars.length, R = struck(song).filter((n) => n.h === 'r'), line = R.length > 3 ? R : struck(song), off = pickup ? 1 : 0;
  if (N - off <= 2) return [{ from: 0, to: length, bar0: 0, bar1: N }];
  const on = [...new Set(line.map((n) => n.t))].sort((a, b) => a - b), ioi = on.slice(1).map((t, i) => t - on[i]).sort((a, b) => a - b), med = ioi[Math.floor(ioi.length / 2)] || 1;
  // Wie sehr klingt es kurz vor Zeit t nach Phrasenende? 0..1
  const rest = (t) => { const i = on.findLastIndex((x) => x < t - EPS); if (i < 0) return 0; const next = on[i + 1] ?? length; if (next < t - EPS) return 0; const gap = next - on[i], sounding = line.some((n) => n.t < t - EPS && n.t + n.d > t + EPS); return Math.max(0, Math.min(1, (gap / med - 1) / 2)) - (sounding ? 0.6 : 0); };
  const cut = bars.map((t, i) => (i <= off ? 0 : Math.max(rest(t), pickup && on.some((x) => Math.abs(x - t + pickup) < 0.01) ? rest(t - pickup) : 0)));
  const dens = struck(song).length / Math.max(1, N - off), len = song.time[0] * 4 / song.time[1], small = dens > 15 || len >= 6, costs = small ? { 2: 0.1, 3: 0.75, 4: 0.35 } : { 2: 0.55, 3: 0.9, 4: 0 };
  const best = new Array(N + 1).fill(null); best[off] = { c: 0, prev: -1 };
  for (let j = off + 1; j <= N; j++) for (const k of [4, 2, 3]) { const i = j - k; if (i < off || !best[i]) continue; const grid = (j - off) % 4 === 0 ? 0.35 : (j - off) % 2 === 0 ? 0.12 : 0, c = best[i].c + costs[k] - (j < N ? cut[j] * 0.8 + grid : 0); if (!best[j] || c < best[j].c - 1e-9) best[j] = { c, prev: i }; }
  const ends = []; for (let j = N; j > off; j = best[j].prev) ends.unshift(j);
  const out = []; let b0 = 0; for (const b1 of ends) { out.push({ from: bars[b0], to: b1 < N ? bars[b1] : length, bar0: b0, bar1: b1 }); b0 = b1; }
  // Phrasen beginnen mit ihrem Auftakt
  const all = song.notes; for (let i = 1; i < out.length; i++) { if (!pickup) break; const x = rnd(out[i].from - pickup); if (x > out[i - 1].from && all.some((n) => n.h === 'r' && Math.abs(n.t - x) < 0.01) && !all.some((n) => n.h === 'r' && n.t < x - EPS && n.t + n.d > x + EPS)) { out[i].from = x; out[i - 1].to = x; } }
  return out;
}

// ───────────────────────── Schwierigkeit 1..5 ─────────────────────────
export function difficulty(song) {
  const S = struck(song), sec = 60 / song.bpm, R = S.filter((n) => n.h === 'r'), L = S.filter((n) => n.h === 'l'), total = Math.max(1, song.length);
  const slices = (a) => { const m = new Map(); for (const n of a) { const k = n.t.toFixed(3); if (!m.has(k)) m.set(k, []); m.get(k).push(n.m); } return [...m.entries()].map(([t, ms]) => ({ t: +t, lo: Math.min(...ms), hi: Math.max(...ms), k: ms.length })).sort((a, b) => a.t - b.t); };
  const r = slices(R), l = slices(L), hand = (x) => { if (!x.length) return { rate: 0, leap: 0, span: 0, poly: 0, pos: 0 }; let fast = 0, leap = 0, moves = 0; for (let i = 1; i < x.length; i++) { const dt = Math.max(0.05, (x[i].t - x[i - 1].t) * sec), dist = Math.min(Math.abs(x[i].lo - x[i - 1].lo), Math.abs(x[i].hi - x[i - 1].hi)); if (dt < 0.26) fast++; if (dist > 7) leap += dt < 0.7 ? 1 : 0.4; if (dist > 4) moves++; } return { rate: x.length / (total * sec), fast: fast / x.length, leap: leap / x.length, span: x.filter((s) => s.hi - s.lo > 9).length / x.length, poly: mean(x.map((s) => s.k)) - 1, moves: moves / x.length }; };
  const a = hand(r), b = hand(l), rt = new Set(r.map((s) => s.t)), alone = l.filter((s) => !rt.has(s.t)).length / Math.max(1, l.length), black = S.filter((n) => [1, 3, 6, 8, 10].includes(n.m % 12)).length / S.length, range = R.length ? Math.max(...R.map((n) => n.m)) - Math.min(...R.map((n) => n.m)) : 0;
  const lone = l.length ? 1 : 0, off = S.filter((n) => Math.abs(n.t * 2 - Math.round(n.t * 2)) > 0.02).length / S.length;
  return 0.45 + 0.42 * a.rate + (l.length ? 0.35 + 0.55 * b.rate : 0) + 0.8 * (a.fast + b.fast || 0) + 1.6 * (a.leap + b.leap) + 1.3 * (a.span + b.span) + 0.42 * Math.min(2, a.poly) + 0.3 * Math.min(2, b.poly) + lone * alone * Math.min(1, b.rate) * 0.6 + 1.3 * Math.min(0.5, black) + 0.5 * off + 0.022 * Math.min(30, Math.max(0, range - 7)) + 0.0025 * Math.min(120, song.bars.length);
}
export const estimateLevel = (song) => { const x = difficulty(song); return x < 2.4 ? 1 : x < 3.35 ? 2 : x < 4.45 ? 3 : x < 6 ? 4 : 5; };

// ───────────────────────── Fingersatz ─────────────────────────
// Spannen zwischen Fingerpaaren in Halbtönen nach Parncutt u. a. (1997): [prakt. min, bequem min, entspannt min, entspannt max, bequem max, prakt. max]
const SPAN = { 12: [-5, -3, 1, 5, 8, 10], 13: [-4, -2, 3, 7, 10, 12], 14: [-3, -1, 5, 9, 12, 14], 15: [-1, 1, 7, 10, 13, 15], 23: [1, 1, 1, 2, 3, 5], 24: [1, 1, 3, 4, 5, 7], 25: [2, 2, 5, 6, 8, 10], 34: [1, 1, 1, 2, 2, 4], 35: [1, 1, 3, 4, 5, 7], 45: [1, 1, 1, 2, 3, 5] };
const COMBOS = [[], ...[1, 2, 3, 4, 5].map((k) => { const out = []; const go = (from, a) => { if (a.length === k) { out.push(a); return; } for (let f = from; f <= 5; f++) go(f + 1, [...a, f]); }; go(1, []); return out; })];
const black = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

// Kosten, mit Finger a auf x und danach (oder zugleich) Finger b auf y zu spielen; rechte Hand, x/y in Halbtönen
function pairCost(a, x, b, y) {
  if (a === b) return x === y ? 0 : 8 + Math.min(6, Math.abs(x - y));   // derselbe Finger auf zwei Tasten klingt nie gebunden
  if (x === y) return 2.4;                                    // Fingerwechsel auf einer Taste
  let d = y - x, p = a, q = b; if (a > b) { d = -d; p = b; q = a; }
  const [mp, mc, mr, xr, xc, xp] = SPAN[p * 10 + q], th = p === 1 ? 1 : 2; let c = 0;
  if (d < mp) c += 12 + (mp - d) * 2; else if (d > xp) c += 12 + (d - xp) * 2;
  if (d < mc) c += 2 * (mc - d); else if (d > xc) c += 2 * (d - xc);
  if (d < mr) c += th * Math.min(4, mr - d) * 0.8; else if (d > xr) c += th * Math.min(6, d - xr) * 0.8;
  if (d < 0) c += p === 1 ? 1.5 + (q === 2 ? 1.6 : q === 5 ? 6 : q === 4 ? 0.5 : 0) + (black(a === 1 ? x : y) ? 3 : 0) : 10; // Daumenuntersatz; andere Finger kreuzen nicht
  return c;
}

/**
 * Fingersatz für eine Hand. notes: [{t,d,m,f?,s?,tie?}] einer Hand; Rückgabe: Array der Finger (1..5) in derselben Reihenfolge.
 * Vorhandene Finger (f > 0) bleiben erhalten. Viterbi über Griffe, gehaltene Töne behalten ihren Finger.
 */
export function fingering(notes, hand = 'r', { keep = true } = {}) {
  const res = new Array(notes.length).fill(0); if (!notes.length) return res;
  const flip = hand === 'l' ? -1 : 1, idx = notes.map((_, i) => i).sort((a, b) => notes[a].t - notes[b].t || notes[a].m - notes[b].m);
  // gebundene Folgenoten übernehmen den Finger
  const from = new Map(), ends = new Map(); const items = [];
  for (const i of idx) { const n = notes[i], o = ends.get(n.m); if (o && o.tie && Math.abs(o.end - n.t) < 0.02) { from.set(i, o.item); o.item.end = n.t + n.d; o.end = n.t + n.d; o.tie = n.tie; continue; } const item = { i, t: n.t, end: n.t + n.d, x: n.m * flip, m: n.m, f: keep && n.f >= 1 && n.f <= 5 ? n.f : 0, step: stepOf(n) * flip }; items.push(item); ends.set(n.m, { item, end: n.t + n.d, tie: n.tie }); }
  const slices = []; for (const it of items) { const s = slices[slices.length - 1]; if (s && Math.abs(s.t - it.t) < 0.02) s.fresh.push(it); else slices.push({ t: it.t, fresh: [it] }); }
  let sounding = [];
  for (const s of slices) {
    s.fresh.sort((a, b) => a.x - b.x); if (s.fresh.length > 5) s.fresh = [...s.fresh.slice(0, 1), ...s.fresh.slice(-4)];
    let held = sounding.filter((o) => o.end > s.t + 0.05 && !s.fresh.some((n) => n.m === o.m));
    const fits = (h) => { const xs = [...h, ...s.fresh].map((n) => n.x); return xs.length <= 5 && Math.max(...xs) - Math.min(...xs) <= 14; };
    while (held.length && !fits(held)) held = held.slice(1);
    s.all = [...held.map((n) => ({ n, held: true })), ...s.fresh.map((n) => ({ n, held: false }))].sort((a, b) => a.n.x - b.n.x); sounding = [...held, ...s.fresh];
  }
  const inner = (s, fs) => {
    let c = 0; const a = s.all, k = a.length;
    for (let i = 0; i < k; i++) { const { n, held } = a[i], f = fs[i]; if (held) continue; if (n.f && n.f !== f) c += 60; if (black(n.m)) c += f === 1 ? 1.8 : f === 5 ? 0.9 : 0; if (k === 1) c += f === 4 ? 0.35 : f === 5 ? 0.3 : 0; }
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (j === i + 1 || (i === 0 && j === k - 1)) c += pairCost(fs[i], a[i].n.x, fs[j], a[j].n.x) * 0.9 + Math.abs(Math.min(4, a[j].n.step - a[i].n.step) - (fs[j] - fs[i])) * 0.6; // Griffe: Finger passend zum Tonabstand
    return c;
  };
  const pos = (n, f) => n.step - (f - 1);
  const move = (p, pf, s, fs) => {
    let c = 0; const gap = s.t - Math.max(...p.fresh.map((n) => n.end)), ease = gap >= 0.9 ? 0.25 : gap >= 0.45 ? 0.6 : 1, A = p.all, B = s.all;
    for (let j = 0; j < B.length; j++) if (B[j].held) { const i = A.findIndex((o) => o.n === B[j].n); if (i >= 0 && pf[i] !== fs[j]) c += 25; }
    const na = A.length, nb = B.length, fa = A.map((_, i) => i).filter((i) => !A[i].held), fb = B.map((_, j) => j).filter((j) => !B[j].held);
    if (fa.length === 1 && fb.length === 1) { const i = fa[0], j = fb[0], still = A[i].n.end > s.t + 0.05; const v = pairCost(pf[i], A[i].n.x, fs[j], B[j].n.x); c += (still ? v * 1.2 + (pf[i] === fs[j] ? 20 : 0) : v * ease); }
    else { const ends = [[0, 0], [na - 1, nb - 1]]; for (const [i, j] of ends) c += (pf[i] === fs[j] ? Math.min(1.5, Math.abs(A[i].n.x - B[j].n.x)) : Math.min(8, pairCost(pf[i], A[i].n.x, fs[j], B[j].n.x))) * 0.3 * ease; }
    for (const i of fa) for (const j of fb) if (A[i].n.x === B[j].n.x && pf[i] !== fs[j]) c += 0.7 * ease;  // gleiche Taste, gleicher Finger
    const qa = mean(A.map((o, i) => pos(o.n, pf[i]))), qb = mean(B.map((o, j) => pos(o.n, fs[j]))), dq = Math.abs(qa - qb); c += (dq > 0.05 ? 0.35 + Math.min(4, dq) * 0.3 : 0) * ease; // Handlage halten
    return c;
  };
  // 2. Ordnung: vermeidet unnötiges Hin und Her der Handlage
  const back = (a, fa, b, fb, c, fc) => { if (a.all.length > 1 || b.all.length > 1 || c.all.length > 1) return 0; const [x, y, z] = [a, b, c].map((s) => s.all[0].n.x), [p, q, r] = [fa[0], fb[0], fc[0]]; let k = 0; if (x === z && p !== r) k += 1.1; if (p === r && x !== z) k += 1.2; if (p !== r && p !== q && q !== r) { const d = pairCost(p, x, r, z); k += Math.min(4, d) * 0.3; } return k; };
  const F = slices.map((s) => COMBOS[s.all.length]); let prev = null; const trace = [];
  slices.forEach((s, si) => {
    const cand = F[si], base = cand.map((fs) => inner(s, fs));
    if (!si) { prev = cand.map((fs, j) => [base[j] + (s.all.length === 1 ? startCost(slices, fs[0]) : 0)]); trace.push(null); return; }
    const p = slices[si - 1], pc = F[si - 1], mv = pc.map((pf) => cand.map((fs) => move(p, pf, s, fs))), next = cand.map(() => new Array(pc.length).fill(Infinity)), tr = cand.map(() => new Array(pc.length).fill(0));
    const o = slices[si - 2], oc = si > 1 ? F[si - 2] : [null];
    for (let j = 0; j < cand.length; j++) for (let i = 0; i < pc.length; i++) for (let h = 0; h < oc.length; h++) { const c = prev[i][h] + mv[i][j] + base[j] + (o ? back(o, oc[h], p, pc[i], s, cand[j]) : 0); if (c < next[j][i]) { next[j][i] = c; tr[j][i] = h; } }
    prev = next; trace.push(tr);
  });
  let bj = 0, bi = 0, bc = Infinity; prev.forEach((row, j) => row.forEach((c, i) => { if (c < bc) { bc = c; bj = j; bi = i; } }));
  for (let si = slices.length - 1; si >= 0; si--) { slices[si].all.forEach((o, k) => { if (!o.held) o.n.out = F[si][bj][k]; }); if (si) { const h = trace[si][bj][bi]; bj = bi; bi = h; } }
  for (const it of items) res[it.i] = it.f || it.out || 0; for (const [i, it] of from) res[i] = res[it.i];
  return res;
}
const stepOf = (n) => { try { if (n.s) return parsePitch(n.s).step; } catch { /* unten */ } return Math.floor(n.m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][n.m % 12] - 7; };
// Anfangsfinger: so, dass die ersten Töne ohne Lagenwechsel unter die Hand passen
function startCost(slices, f) { const x0 = slices[0].all[0].n.step; let lo = 0, hi = 0; for (const s of slices.slice(1, 9)) { const a = Math.min(lo, ...s.fresh.map((n) => n.step - x0)), b = Math.max(hi, ...s.fresh.map((n) => n.step - x0)); if (b - a > 4) break; lo = a; hi = b; } return (f - 1 < -lo ? (-lo - f + 1) * 0.5 : 0) + (5 - f < hi ? (hi - 5 + f) * 0.5 : 0); }

// Wie viele Griffe haben doppelte oder überkreuzte Finger? Passiert, wenn eine Vorlage nur einzelne Finger angibt
function crossed(notes, f, h) {
  const by = new Map(); notes.forEach((n, i) => { const k = n.t.toFixed(2); by.set(k, [...(by.get(k) || []), [n.m, f[i]]]); }); let k = 0;
  for (const g of by.values()) { g.sort((a, b) => a[0] - b[0]); if (g.some((x, i) => i && g[i - 1][0] !== x[0] && (h === 'r' ? x[1] <= g[i - 1][1] : x[1] >= g[i - 1][1]))) k++; }
  return k;
}

/** Füllt fehlende Finger beider Hände (verändert song.notes). */
export function applyFingering(song, opts) {
  for (const h of ['r', 'l']) { const mine = song.notes.filter((n) => n.h === h); let f = fingering(mine, h, opts); const bad = crossed(mine, f, h); if (bad) { const g = fingering(mine, h, { ...opts, keep: false }); if (crossed(mine, g, h) < bad) f = g; } mine.forEach((n, i) => { n.f = f[i]; }); }
  return song;
}

// ───────────────────────── Prüfung ─────────────────────────
/** Liste der Probleme eines Songs (leer = in Ordnung). */
export function checkSong(song) {
  const e = [], { bars, notes, sections, length } = song;
  if (!notes.length) e.push('keine Töne'); if (bars[0] !== 0) e.push('bars beginnt nicht bei 0'); bars.forEach((b, i) => { if (i && b <= bars[i - 1]) e.push('Takte nicht aufsteigend bei ' + i); });
  if (length <= bars[bars.length - 1]) e.push('Länge vor letztem Takt');
  const T = [[0, ...song.time], ...(song.times || [])]; bars.forEach((b, i) => { const s = T.findLast((x) => x[0] <= i), full = s[1] * 4 / s[2], len = (bars[i + 1] ?? length) - b; if (Math.abs(len - full) > 0.02 && !(i === 0 && song.pickup) && !(i === bars.length - 1 && len < full)) e.push(`Takt ${i}: ${rnd(len)} statt ${full}`); });
  notes.forEach((n, i) => { if (n.m < 21 || n.m > 108) e.push('außerhalb der Tastatur: ' + n.m); if (!(n.d > 0) || n.t < 0 || n.t + n.d > length + 0.02) e.push('Zeit unplausibel bei Ton ' + i); if (i && n.t < notes[i - 1].t) e.push('nicht sortiert bei ' + i); try { if (parsePitch(n.s).m !== n.m) e.push(`Schreibweise ${n.s} ≠ ${n.m}`); } catch { e.push('Schreibweise ' + n.s); } });
  if (!sections.length || sections[0].from !== 0 || Math.abs(sections[sections.length - 1].to - length) > 0.001) e.push('Abschnitte decken nicht alles ab');
  sections.forEach((s, i) => { if (i && Math.abs(s.from - sections[i - 1].to) > 0.001) e.push('Abschnittslücke bei ' + i); if (i && s.bar0 !== sections[i - 1].bar1) e.push('Abschnittstakte bei ' + i); if (s.to <= s.from) e.push('leerer Abschnitt ' + i); });
  return e;
}
