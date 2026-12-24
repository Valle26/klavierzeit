// Gemeinsame Musik-Hilfen. Keine Abhängigkeiten.
const SHARP = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ALTER = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 };

export function parsePitch(s) {
  const x = /^([A-G])(##|#|bb|b)?(-?\d)$/.exec(s);
  if (!x) throw new Error('Unbekannter Ton: ' + s);
  const alter = ALTER[x[2] || ''], octave = +x[3];
  return { letter: x[1], alter, octave, m: 12 * (octave + 1) + BASE[x[1]] + alter, step: octave * 7 + 'CDEFGAB'.indexOf(x[1]) };
}

export function germanName(s) {
  if (typeof s === 'number') return SHARP[((s % 12) + 12) % 12];
  const { letter, alter } = parsePitch(s), l = letter === 'B' ? 'H' : letter;
  if (alter === 0) return l;
  if (alter > 0) return l + 'is'.repeat(alter);
  if (alter === -1) return letter === 'B' ? 'B' : letter === 'E' || letter === 'A' ? letter + 's' : l + 'es';
  return letter === 'B' ? 'Heses' : letter === 'E' ? 'Eses' : letter === 'A' ? 'Ases' : l + 'eses';
}

const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export function spell(m, fifths = 0) {
  const pc = ((m % 12) + 12) % 12, o = Math.floor(m / 12) - 1;
  if (fifths >= 6 && pc === 5) return 'E#' + o;
  if (fifths <= -6 && pc === 11) return 'Cb' + (o + 1);
  if (fifths === 0) return ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'][pc] + o;
  return (fifths < 0 ? FL : SH)[pc] + o;
}

export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export const FINGERS = ['', 'Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'kleiner Finger'];

export function unpack(song) {
  if (song.notes.length && Array.isArray(song.notes[0])) {
    song = { ...song, notes: song.notes.map(([t, d, m, h, f, s, w, tie]) => ({ t, d, m, h, f: f || 0, s: s || spell(m, song.fifths), ...(w ? { w } : {}), ...(tie ? { tie: 1 } : {}) })) };
  }
  return song;
}
export function pack(song) {
  const r = (x) => Math.round(x * 1e4) / 1e4;
  return { ...song, notes: song.notes.map((n) => { const a = [r(n.t), r(n.d), n.m, n.h, n.f || 0, n.s, n.w || 0, n.tie ? 1 : 0]; while (a.length > 6 && !a[a.length - 1]) a.pop(); return a; }) };
}

// Indizes der Noten, die wirklich angeschlagen werden (gebundene Folgenoten nicht), plus klingende Dauer
export function struck(song) {
  const out = [], open = new Map();
  song.notes.forEach((n, i) => {
    const k = n.h + n.m, o = open.get(k);
    if (o && Math.abs(o.end - n.t) < 0.02) { o.item.d += n.d; o.end = n.t + n.d; if (!n.tie) open.delete(k); return; }
    const item = { n: i, t: n.t, d: n.d, m: n.m, h: n.h, f: n.f };
    out.push(item);
    if (n.tie) open.set(k, { item, end: n.t + n.d }); else open.delete(k);
  });
  return out;
}

export function range(song) {
  let lo = 127, hi = 0;
  for (const n of song.notes) { if (n.m < lo) lo = n.m; if (n.m > hi) hi = n.m; }
  return [lo, hi];
}
export const norm = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function preview(song, count = 24) {
  return struck(song).filter((n) => n.h === 'r').slice(0, count).map((n) => [Math.round(n.t * 1e3) / 1e3, Math.round(n.d * 1e3) / 1e3, n.m]);
}

// ---------- Suche: erst genau, dann mit Nachsicht bei Tippfehlern
const near = (a, b) => { // Abstand von a zum besten Wortanfang von b
  let p = [...Array(b.length + 1).keys()], pp;
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } pp = p; p = c; }
  return Math.min(...p);
};
const GRAD = ['', 'sehr leicht einfach', 'leicht einfach', 'mittel', 'anspruchsvoll', 'schwer', 'sehr schwer schwierig virtuos'];
export function search(list, text) {
  const q = norm(text), words = q.split(' ').filter(Boolean); if (!words.length) return { list, exact: true };
  const rows = list.map((s) => ({ s, t: norm(s.title), h: norm([s.title, s.composer, s.search, s.lyricist, s.category, GRAD[s.level]].filter(Boolean).join(' ')) }));
  const sort = (a) => a.sort((x, y) => y.z - x.z || x.s.level - y.s.level).map((x) => x.s);
  const hit = rows.filter((r) => words.every((w) => r.h.includes(w))).map((r) => ({ ...r, z: r.t.startsWith(q) ? 3 : r.t.includes(q) ? 2 : 1 }));
  if (hit.length) return { list: sort(hit), exact: true };
  const tight = q.replace(/ /g, ''), fuzzy = [];
  for (const r of rows) {
    if (tight.length > 5 && r.h.replace(/ /g, '').includes(tight)) { fuzzy.push({ ...r, z: 0 }); continue; }
    let c = 0; for (const w of words) { const max = w.length < 4 ? 0 : w.length < 8 ? 1 : 2; let d = 9; for (const t of r.h.split(' ')) { if (t.includes(w)) { d = 0; break; } if (max) d = Math.min(d, near(w, t) + (t[0] === w[0] ? 0 : 0.5)); } if (d > max + (max > 1 ? 0.5 : 0)) { c = 99; break; } c += d; }
    if (c < 99) fuzzy.push({ ...r, z: -c });
  }
  return { list: sort(fuzzy), exact: false };
}
