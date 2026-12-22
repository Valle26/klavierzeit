// Nur Entwicklung: rendert das Notenbild als PNG. node tools/preview-engrave.mjs <song.json|id> [out.png] [--no-names] [--sp=14] [--width=1194] [--rows=6] [--from=0]
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { engrave, header } from '../js/engrave.js';
import { unpack, germanName } from '../js/music.js';
import { compile } from './songs.mjs';
const FONT = new URL('../fonts/Bravura.woff2', import.meta.url);

export function toSVG(song, { names = true, sp = 14, width = 1194, rows = 6, from = 0 } = {}) {
  const L = engrave(song, { names }), out = [], esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const avail = width / sp - 5; let i = Math.max(0, L.measures.findIndex((m) => m.i >= from));
  for (let r = 0; r < rows && i < L.measures.length; r++) {
    const H = header(song, i, { time: r === 0 && !i }), x0 = L.measures[i].x; let j = i + 1;
    while (j < L.measures.length && L.measures[j].x + L.measures[j].w - x0 + H.width <= avail) j++;
    const x1 = L.measures[j - 1].x + L.measures[j - 1].w, o = [], h = L.bottom - L.top + 2.5, X = (x) => x - x0 + H.width;
    const inx = (a) => a >= x0 - 0.01 && a <= x1 + 0.2, last = X(x1);
    const g = (k, f = (x) => x) => `<text x="${f(k.x)}" y="${k.y}" font-family="Bravura" font-size="${4 * k.s}">${k.c}</text>`;
    for (const b of [0, L.bass]) for (let y = 0; y < 5; y++) o.push(`<line x1="0" x2="${last}" y1="${y + b}" y2="${y + b}" stroke="#777" stroke-width=".09"/>`);
    for (const l of H.lines) o.push(`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#111" stroke-width="${l.w}"/>`);
    o.push(g(H.brace), ...H.glyphs.map((k) => g(k)));
    for (const l of L.lines) if (inx((l.x1 + l.x2) / 2) && !(l.role === 'bar' && l.x1 <= x0 + 0.01)) o.push(`<line x1="${X(l.x1)}" y1="${l.y1}" x2="${X(l.x2)}" y2="${l.y2}" stroke="#111" stroke-width="${l.w}"/>`);
    for (const c of L.curves) if (inx(c.x1)) { const mx = X((c.x1 + c.x2) / 2), k = 2 * c.cy - (c.y1 + c.y2) / 2, d = Math.sign(c.cy - c.y1) * 0.22; o.push(`<path d="M${X(c.x1)} ${c.y1}Q${mx} ${k + d} ${X(c.x2)} ${c.y2}Q${mx} ${k - d} ${X(c.x1)} ${c.y1}Z" fill="#111" stroke="#111" stroke-width=".06"/>`); }
    for (const b of L.beams) if (inx(b.pts[0][0])) o.push(`<polygon points="${b.pts.map(([x, y]) => X(x) + ',' + y).join(' ')}" fill="#111"/>`);
    for (const k of L.heads) if (inx(k.x)) {
      const open = k.kind !== 'quarter', n = song.notes[k.n];
      o.push(`<ellipse cx="${X(k.x)}" cy="${k.y}" rx="${L.headRx - (open ? 0.08 : 0)}" ry="${L.headRy - (open ? 0.08 : 0)}" fill="${open ? '#fff' : '#111'}" stroke="#111" stroke-width="${open ? 0.16 : 0}"/>`);
      if (names) o.push(`<text x="${X(k.x)}" y="${k.y + 0.32}" text-anchor="middle" font-size=".9" font-weight="600" fill="${open ? '#111' : '#fff'}">${germanName(n.s || n.m)}</text>`);
    }
    for (const k of L.glyphs) if (inx(k.x) && !(k.t === L.measures[i].t0 && i && (k.role === 'key' || k.role === 'time') && k.x < x0 - 1)) o.push(g(k, X));
    for (const t of L.texts) if (inx(t.x)) o.push(`<text x="${X(t.x)}" y="${t.y}" text-anchor="middle" font-size="${t.role === 'lyric' ? L.lyricSize : L.fingerSize}" fill="${t.role === 'lyric' ? '#111' : '#555'}">${esc(t.str)}</text>`);
    out.push(`<svg width="${width}" height="${h * sp}" viewBox="-2.5 ${L.top - 1.2} ${width / sp} ${h}" font-family="Helvetica, Arial, sans-serif">${o.join('')}</svg>`);
    i = j;
  }
  return out.join('\n');
}
export async function shoot(jobs, { width = 1194, scale = 1 } = {}) { // jobs: [[svg, file], …]
  const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
  const br = await pw.chromium.launch(), page = await br.newPage({ viewport: { width, height: 600 }, deviceScaleFactor: scale }), font = readFileSync(FONT).toString('base64');
  for (const [svg, file] of jobs) {
    await page.setContent(`<style>@font-face{font-family:Bravura;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#fff}svg{display:block}</style>${svg}`);
    await page.evaluate(() => document.fonts.load('40px Bravura', '\uE050').then(() => document.fonts.ready));
    await page.screenshot({ path: file, fullPage: true });
  }
  await br.close();
}
// Prüfstücke; R2/L2 = zweite Stimme derselben Hand
const F = (id, key, time, R, L, o = {}) => {
  const head = `title: ${id}\ncomposer: -\ncategory: Klassik\nlevel: 1\nkey: ${key}\ntime: ${time}\nbpm: 90\npickup: ${o.pickup || 0}\nsections: 1\n`;
  const a = compile(id, head + `R: ${R}\nL: ${L}` + (o.T ? `\nT: ${o.T}` : '')).song, b = o.R2 || o.L2 ? compile(id, head + `R: ${o.R2 || o.L2.replace(/[^|\s]+:/g, 'r:')}\nL: ${o.L2 || o.R2.replace(/[^|\s]+:/g, 'r:')}`).song.notes : [];
  return { ...a, ...o.set, notes: [...a.notes, ...b].sort((x, y) => x.t - y.t || x.m - y.m) };
};
export const fixtures = () => [
  F('sechsachtel', 'F', '6/8', 'C5:e@4 A4:e F4:e Bb4:q@3 D5:e | C5:q. A4:q r:e | F4:s G4:s A4:s Bb4:s C5:s D5:s E5:e D5:e C5:e | F4:h.', 'F3:e C4:e A3:e F3:e D4:e Bb3:e | F3:e C4:e A3:e r:q. | F2:q. C3:q C3:e | F2:h.', { T: 'Wie _ lieb- lich ist die See _ _ _ _ _ _ _ _ ruh.' }),
  F('triolen', 'G', '4/4', 'G4:et A4:et B4:et C5:q D5:qt G4:et E5:e D5:e | D5:qt C5:qt B4:qt A4:h | r:et B4:et C5:et D5:q~ D5:et C5:et A4:et G4:q', 'G3:h G3:q G2:q | D3:h F#3:et D3:et F#3:et D3:q | G3:q r:q r:h'),
  F('zwei-stimmen', 'C', '4/4', 'E5:q F5:q G5:q E5:q | D5:q. E5:e D5:e C5:e B4:q | C5:w', 'C3:h G2:h | G3:e F3:e G3:e B3:e G3:h | C3:w', { R2: 'C5:h B4:h | A4:h G4:h | E4:w', L2: 'r:q E3+G3:q r:q D3+F3:q | r:w | r:q G3:q E3:h' }),
  F('sekunden', 'C', '4/4', 'C4+D4+G4:q F4+G4:q B4+C5+E5:q C5+D5+E5+F5:q | E4+F4+A4+B4:h. D5+E5:e. F4+G4:s | F#4+G#4+A4:q Bb4+C5+Db5:q F#4+A#4+C#5+F#5:h | C4+E4+G4+C5:w', 'C3+D3:h G2+A2+B2:h | C3+E3+G3:w | D3+E3+F#3+G3:q. A3+B3:e C3+E3+G3+Bb3:h | C2+G2+C3:w'),
  F('vorzeichen', 'D', '4/4', 'F#4:q F4:q F#4:e G#4:e A4:q~ | A4:q C5:q C5:e B4:e Bb4:e A4:e | G#4:q. G4:s Gb4:s F#4:h~ | F#4:q G4:q E#4:q F##4:q', 'D3:w | A2:q A#2:q B2:h | E3:h D3:h~ | D3:h r:h'),
  F('punktiert', 'C', '4/4', 'C5:e. D5:s E5:e. F5:s G5:q. F5:e | E5:s F5:e. D5:q. C5:s B4:s C5:q | r:e C5:q D5:e r:s E5:e. C5:q | C5:q r:q r:h', 'C3:q. G3:e C3:h | C4:s B3:s A3:s G3:s F3:e E3:s D3:s C3:q. G3:e | r:w | C3:h. r:q'),
  F('auftakt', 'Eb', '3/4', 'Bb4:e. Bb4:s | Eb5:q. D5:e C5:e Bb4:e | Ab4:h~ Ab4:e G4:e | F4:e G4:e Ab4:e Bb4:e C5:e D5:e | Eb5:h', 'r:q | Eb3:q G3+Bb3:q G3+Bb3:q | F3:q Ab3+C4:q r:q | Bb2:h Bb2:q | Eb3:h', { pickup: 1, T: 'Am Brun- nen vor dem To- _ re da steht _ _ _ _ _ Baum' }),
  F('vier-b', 'Ab', '4/4', 'Ab4+C5+Eb5:q Bb4:e C5:e Db5:q Eb5:q | F5:e Eb5:e Db5:e C5:e Bb4:q A4:q | Ab4:s Bb4:s C5:s Db5:s Eb5:s F5:s G5:s Ab5:s C6:q Ab5:q | Ab4:w', 'Ab2:q Eb3+Ab3+C4:q Db3:q Ab2:q | Bb2:h Eb3:h | Ab2:e Eb3:e C3:e Eb3:e Ab2:e Eb3:e C3:e Eb3:e | Ab2+Eb3:w'),
  F('drei-kreuze-wechsel', 'A', '4/4', 'C#5:e D5:e E5:e C#5:e A4:q G#4:q | A4:h r:q E4:q | F4:q G4:q A4:q | Bb4:h. | A4:e B4:e C#5:e D5:e E5:e F#5:e', 'A2:h E3:h | A2:w | F3:h. | G3:h. | A3:q. E3:q.', { set: { bars: [0, 4, 8, 11, 14], times: [[2, 3, 4], [4, 6, 8]], keys: [[2, -1], [4, 3]], length: 17 } }),
  F('hilfslinien-oktava', 'C', '4/4', 'A5:e C6:e E6:e G6:e C7:q E7:q | D7:q C7:q G6:q C6:q | G3:q A3:e B3:e C4:h', 'C2:q G1:q C1:q A0:q | C2:h E4:h | C4:q E4:q G4:h'),
  F('dreiachtel', 'Am', '3/8', 'E5:s D#5:s | E5:s D#5:s E5:s B4:s D5:s C5:s | A4:e r:s C4:s E4:s A4:s | B4:e r:s E4:s G#4:s B4:s | C5:e r:s E4:s E5:s D#5:s', 'r:e | r:q. | A2:s E3:s A3:s r:e. | E2:s E3:s G#3:s r:e. | A2:s E3:s A3:s r:e.', { pickup: 0.5 }),
];
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const pos = process.argv.slice(2).filter((a) => !a.startsWith('--')), opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v === undefined ? true : +v]; }));
  if (pos[0] === 'fixtures') { const file = pos[1] || 'vorschau/fixtures.png'; await shoot([[fixtures().map((f) => toSVG(f, { ...opt, names: !opt['no-names'] })).join(''), file]], { width: opt.width || 1194 }); console.log(file); process.exit(); }
  const src = existsSync(pos[0]) ? pos[0] : new URL(`../songs/${pos[0]}.json`, import.meta.url), song = unpack(JSON.parse(readFileSync(src)));
  const dir = process.env.OUT || 'vorschau', file = pos[1] || `${dir}/${song.id || 'song'}.png`;
  await shoot([[toSVG(song, { ...opt, names: !opt['no-names'] }), file]], { width: opt.width || 1194 }); console.log(file);
}
