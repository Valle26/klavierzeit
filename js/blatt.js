// Notenblatt: nur die Noten mit Fingersatz, wie auf dem Notenständer. Keine Tasten, kein Warten. Sie spielt, das Blatt liest mit und blättert.
import { createSession } from './engine.js';
import { createFollower, gaps } from './folgen.js';
import { engrave, header } from './engrave.js';
import { record } from './coach.js';
import { sound } from './sound.js';
import { settings, saveSettings } from './store.js';
import { tips } from './tipps.js';
import { struck, germanName } from './music.js';
import { $, icon, esc, dialog, closeDialog, seg, onSeg } from './ui.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const PAD = 1.1, GAP = 1.7;    // Luft um eine Spalte, Abstand der Systeme (in Linienabständen)
export const blattStep = (song, more) => ({ id: 'blatt', kind: 'blatt', from: 0, to: song.length, hands: 'b', tempo: 0.7, ...more });

// Zeichnet ein Stück als mehrzeiliges Notenblatt. Fertige Zeilen liegen als Bild bereit, deshalb kostet Blättern fast nichts.
export function createSheet(canvas, { onBar = () => {}, still = false } = {}) {
  const c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let song = null, L = null, rows = [], hands = 'b', big = false, names = false, W = 0, H = 0, dpr = 1, sp = 10, total = 0, col = {}, pics = new Map(), marks = new Set(), scroll = 0, vel = 0, goal = 0, pos = 0, marker = null, dirty = true, last = 0, drag = null, own = 0, showPos = !still;

  function theme() { const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim(); col = { bg: v('--bg'), soft: v('--soft'), line: v('--line'), ink: v('--ink'), mute: v('--mute'), faint: v('--faint'), r: v('--r'), l: v('--l') }; stale(); dirty = true; }
  function resize() {
    const b = canvas.getBoundingClientRect(); if (!b.width || !b.height || (b.width === W && b.height === H)) return;
    W = b.width; H = b.height; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); layout();
  }
  const mine = (o) => hands === 'b' || !o.h || o.h === hands, solo = () => hands !== 'b';
  const staves = () => (hands === 'r' ? [0] : hands === 'l' ? [L.bass] : [0, L.bass]), onStaff = (y) => !solo() || (y > (4 + L.bass) / 2) === (hands === 'l');
  const extra = (o) => (o.role === 'lyric' || o.role === 'extender') && hands === 'l'; // Liedtext gehört zur Melodie

  function layout() {
    if (!song || !W) return; const keep = pos; for (const k of [...pics.keys()]) drop(k); marker = null;
    // Größe: gut lesbar aus der Entfernung vom Notenpult, aber möglichst zwei Zeilen im Blick, damit das Umblättern nie überrascht
    const low = H < 420, wish = low ? (big ? 11 : 8.6) : (big ? 14 : W < 600 ? 8.6 : 11); sp = wish; let tries = 0;
    do { build(); if (still) break; const two = rows.length > 1 ? Math.max(...rows.map((q) => q.h)) * 2 : 0; if (two <= H - 8 || sp <= (low ? 8 : 9) || big) break; sp = Math.max(low ? 8 : 9, sp * clamp((H - 8) / two, 0.86, 0.97)); } while (tries++ < 6);
    while (sp > 6.6 && Math.max(...rows.map((q) => q.h)) > H) { sp *= 0.95; build(); } // eine Zeile muss ganz zu sehen sein
    // Kurze Stücke, die ganz aufs Blatt passen, werden so groß wie möglich
    if (!still && total < H - 8) for (const top = low ? 11 : 15; sp < top; ) { const was = sp; sp = Math.min(top, sp * 1.05); build(); if (total > H - 8) { sp = was; build(); break; } }
    pos = keep; goal = scroll = aim(); vel = 0; dirty = true;
  }

  function build() {
    rows = []; const A = L.anchors, side = 1.4; let i = 0;
    const lead = L.measures.map((m) => { const a = A.find(([t]) => t >= m.t0 - 0.01); return a ? a[1] : m.x + 2; });
    const change = L.measures.map((m) => L.glyphs.some((g) => g.role === 'time' && Math.abs(g.t - m.t0) < 0.01 && g.x > m.x - 0.1 && g.x < m.x + m.w));
    while (i < L.measures.length) {
      const m = L.measures[i], hd = header(song, i, { time: !rows.length, bass: L.bass }), room = W / sp - hd.width - 2 * side;
      // Zeilenanfang: Vorzeichenwechsel steht schon im Schlüsselkopf, also direkt bei der ersten Note beginnen
      let left = change[i] && rows.length ? m.x : lead[i] - 2.1; for (const g of L.glyphs) { if (g.t > m.t0 + 0.01) break; if (g.role === 'acc' && g.t >= m.t0 - 0.01) left = Math.min(left, g.x - 0.5); }
      left = Math.max(left, m.x); let j = i; while (j + 1 < L.measures.length && L.measures[j + 1].x + L.measures[j + 1].w - left <= room) j++;
      // Ein sehr langer Takt, der allein nicht passt, wird zwischen zwei Schlägen geteilt
      const z = L.measures[j], wide = z.x + z.w - left; let x0 = left, t0 = m.t0;
      if (j === i && wide > room) {
        const stops = A.filter(([t]) => t > m.t0 + 0.01 && t < m.t1 - 0.01); let head = hd;
        while (z.x + z.w - x0 > room) { const fit = stops.filter(([t, x]) => x - 2 > x0 + 2 && x - 2 - x0 <= room); const cut = fit.filter(([t]) => Math.abs(t - Math.round(t)) < 0.01).pop() || fit.pop(); if (!cut) break; rows.push({ i, x0, x1: cut[1] - 2, t0, t1: cut[0], head, room, part: true }); x0 = cut[1] - 2; t0 = cut[0]; head = header(song, i, { time: false, bass: L.bass }); }
        rows.push({ i, x0, x1: z.x + z.w, t0, t1: z.t1, head, room, no: i });
      } else rows.push({ i, x0, x1: z.x + z.w, t0, t1: z.t1, head: hd, room });
      i = j + 1;
    }
    let y = GAP * sp * 0.6;
    rows.forEach((q, k) => {
      const inT = (t) => t >= q.t0 - 0.01 && t < q.t1 - 0.01;
      q.heads = L.heads.filter((h) => inT(h.t) && mine(h)); q.glyphs = L.glyphs.filter((g) => inT(g.t) && !(g.role === 'key' && k && g.x < lead[q.i]) && (g.h ? mine(g) : onStaff(g.y)) && g.x >= q.x0 - 0.2);
      q.lines = L.lines.filter((l) => (l.role === 'bar' || l.role === 'barthick' ? l.x1 > q.x0 + 0.5 && l.x1 <= q.x1 + 0.3 : inT(l.t) && mine(l) && !extra(l)));
      q.beams = L.beams.filter((b) => inT(b.t) && mine(b)); q.curves = L.curves.filter((u) => mine(u) && u.x2 > q.x0 && u.x1 < q.x1 && (inT(u.t) || u.x1 < q.x0)); q.texts = L.texts.filter((x) => inT(x.t) && mine(x) && !extra(x) && x.x < q.x1);
      // Höhe nur so groß, wie diese Zeile sie braucht
      let lo = staves()[0] - 0.9, hi = staves().at(-1) + 4.9; const y2 = (a, b) => { lo = Math.min(lo, a); hi = Math.max(hi, b); };
      q.heads.forEach((h) => y2(h.y - 0.7, h.y + 0.7)); q.glyphs.forEach((g) => g.role !== 'clef' && y2(g.y - 1.2, g.y + 1)); q.lines.forEach((l) => l.role !== 'bar' && l.role !== 'barthick' && y2(Math.min(l.y1, l.y2) - 0.2, Math.max(l.y1, l.y2) + 0.2)); q.beams.forEach((b) => b.pts.forEach((p) => y2(p[1] - 0.2, p[1] + 0.2))); q.texts.forEach((x) => y2(x.y - 1, x.y + 0.35)); q.curves.forEach((u) => y2(Math.min(u.cy, u.y1), Math.max(u.cy, u.y1)));
      if (staves()[0] === 0) y2(-1.5, 0); if (k && !q.part) y2(staves()[0] - 3, 0); if (staves().at(-1) || hands === 'r') y2(0, staves().at(-1) + 5.4);
      q.lo = lo; q.hi = hi; q.h = (hi - lo + GAP) * sp; q.y = y; y += q.h; warp(q, k);
    });
    total = y;
  }
  // Blocksatz: Der Platz bis zum rechten Rand verteilt sich auf die Lücken zwischen den Spalten, die Zeichen selbst bleiben unverzerrt
  function warp(q, k) {
    const w = q.x1 - q.x0, A = L.anchors.filter(([t, x]) => t >= q.t0 - 0.01 && t < q.t1 - 0.01), free = q.room - w, last = k === rows.length - 1;
    q.at = A; q.map = null; const amount = free <= 0.05 || (last && free > w * 0.25) ? 0 : free; if (!amount) return;
    const gaps = A.map(([, x], i) => { const a = x + PAD, b = i + 1 < A.length ? A[i + 1][1] - PAD : q.x1; return [a, Math.max(0, b - a)]; }), sum = gaps.reduce((s, g) => s + g[1], 0); if (sum < 1) return;
    let add = 0; q.map = gaps.filter((g) => g[1] > 0).map(([a, len]) => { const plus = amount * len / sum, e = [a, a + len, add, plus / len]; add += plus; return e; }); q.shift = new Map(A.map(([t, x]) => [t, fx(q, x) - x]));
  }
  const fx = (q, x) => { if (!q.map) return x; let off = 0; for (const [a, b, add, k] of q.map) { if (x <= a) break; off = add + (Math.min(x, b) - a) * k; } return x + off; };
  const near = (q, t) => { let best = 0, d = 1e9; if (!q.shift) return 0; for (const [u, s] of q.shift) if (Math.abs(u - t) < d) { d = Math.abs(u - t); best = s; } return best; };
  const X = (q, x) => (fx(q, x) - q.x0 + q.head.width + 1.4) * sp, Xt = (q, x, t) => (x + (q.map ? near(q, t) : 0) - q.x0 + q.head.width + 1.4) * sp;
  const xOf = (q, t) => { const A = q.at; if (!A.length) return q.x0 + 2; let i = 0; while (i + 1 < A.length && A[i + 1][0] <= t + 0.01) i++; return A[i][1]; };

  // Eine Zeile als Bild. Die Zeichenflächen werden wiederverwendet, das iPad hat dafür nur begrenzt Speicher
  const pool = [], stale = () => { for (const p of pics.values()) p.stale = true; }, drop = (k) => { pool.push(pics.get(k)); pics.delete(k); };
  function picture(k) {
    let p = pics.get(k); if (p && !p.stale) return p; const q = rows[k]; p ||= pool.pop() || document.createElement('canvas'); p.stale = false; const g = p.getContext('2d'), pw = Math.round(W * dpr), ph = Math.ceil(q.h * dpr);
    if (p.width !== pw || p.height !== ph) { p.width = pw; p.height = ph; } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, q.h + 1);
    const Y = (y) => (y - q.lo + GAP / 2) * sp, right = k === rows.length - 1 || !q.map ? X(q, q.x1) : X(q, q.x1), ink = (n, h) => (n !== undefined && marks.has(n) ? (h === 'l' ? col.l : col.r) : col.ink), left = 1.4 * sp * 0.55;
    g.fillStyle = col.faint; const lw = Math.max(1, sp * 0.085); for (const s of staves()) for (let i = 0; i < 5; i++) g.fillRect(left, Y(s + i) - lw / 2, Math.min(W, right) - left, lw);
    if (!solo()) { g.fillRect(left, Y(0), Math.max(1, sp * 0.14), (L.bass + 4) * sp); }
    // Zahl des ersten Takts, klein über dem Schlüssel
    const no = song.pickup ? q.i : q.i + 1; if (no > 1 && !q.part) { g.fillStyle = col.mute; g.font = `600 ${Math.max(12, sp * 1.25)}px Figtree, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(no, left + sp * 0.3, Y(staves()[0] - 1.75)); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const glyph = (o, x) => { g.font = `${sp * 4 * (o.s || 1)}px Bravura`; g.fillText(o.c, x, Y(o.y)); };
    g.fillStyle = col.ink; for (const o of q.head.glyphs) if (onStaff(o.y)) glyph(o, left + o.x * sp);
    g.save(); g.beginPath(); g.rect((q.head.width + 0.4) * sp, 0, W, q.h); g.clip();
    for (const l of q.lines) { const bar = l.role === 'bar' || l.role === 'barthick'; if (bar && solo() && l.y1 > 0) continue; g.strokeStyle = bar ? col.faint : l.role === 'stem' ? ink(l.n, l.h) : l.role === 'ledger' ? col.faint : col.ink; g.lineWidth = Math.max(l.role === 'ledger' ? 1.2 : 1, l.w * sp); const a = bar && solo() ? staves()[0] : l.y1, b = bar && solo() ? a + 4 : l.y2, rigid = l.role === 'stem' || l.role === 'ledger'; g.beginPath(); g.moveTo(rigid ? Xt(q, l.x1, l.t) : X(q, l.x1), Y(a)); g.lineTo(rigid ? Xt(q, l.x2, l.t) : X(q, l.x2), Y(b)); g.stroke(); }
    for (const b of q.beams) { const all = b.ns?.length && b.ns.every((n) => marks.has(n)); g.fillStyle = all ? ink(b.ns[0], b.h) : col.ink; g.beginPath(); b.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(q, x), Y(y))); g.closePath(); g.fill(); }
    g.fillStyle = col.ink; for (const u of q.curves) { const x1 = X(q, u.x1), x2 = X(q, u.x2), up = u.cy > u.y1 ? 1 : -1, mx = (x1 + x2) / 2, my = 2 * Y(u.cy) - (Y(u.y1) + Y(u.y2)) / 2; g.beginPath(); g.moveTo(x1, Y(u.y1)); g.quadraticCurveTo(mx, my, x2, Y(u.y2)); g.quadraticCurveTo(mx, my - up * sp * 0.3, x1, Y(u.y1)); g.fill(); }
    for (const o of q.glyphs) { g.fillStyle = o.role === 'acc' || o.role === 'dot' || o.role === 'flag' ? ink(o.n, o.h) : col.ink; const a = xOf(q, o.t), rigid = Math.abs(o.x - a) < 2.7 && o.role !== 'ottava' && o.role !== 'tuplet'; glyph(o, rigid ? Xt(q, o.x, o.t) : X(q, o.x)); }
    for (const h of q.heads) {
      const n = song.notes[h.n], x = Xt(q, h.x, h.t), y = Y(h.y), f = ink(h.n, n.h), hollow = h.kind !== 'quarter', rx = L.headRx * sp, ry = L.headRy * sp;
      g.save(); g.translate(x, y); g.rotate(h.kind === 'whole' ? 0 : -0.3); g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, rx * 1.02, ry * (h.kind === 'whole' ? 1.02 : 1), 0, 0, 7); g.fill();
      if (hollow) { g.fillStyle = col.bg; g.beginPath(); if (names) g.ellipse(0, 0, rx - Math.max(1.4, sp * 0.13), ry - Math.max(1.2, sp * 0.11), 0, 0, 7); else if (h.kind === 'whole') g.ellipse(0, 0, rx * 0.5, ry * 0.86, 0.5, 0, 7); else g.ellipse(0, 0, rx * 0.84, ry * 0.5, -0.12, 0, 7); g.fill(); }
      g.restore();
      if (names) { const w = germanName(n.s); g.fillStyle = hollow ? f : col.bg; g.font = `700 ${L.headRy * 1.62 * sp * (w.length > 1 ? 0.8 : 1)}px Figtree, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, x, y + sp * 0.04); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    }
    g.textAlign = 'center'; for (const t of q.texts) { const finger = t.role === 'finger'; g.fillStyle = finger ? (t.h === 'l' ? col.l : col.r) : col.ink; g.font = `${finger ? 700 : 500} ${(finger ? L.fingerSize : L.lyricSize) * sp}px Figtree, sans-serif`; g.fillText(t.str, t.hyphen ? X(q, t.x) : Xt(q, t.x, t.t), Y(t.y)); }
    g.restore(); pics.set(k, p); return p;
  }

  const rowAt = (t) => { for (let k = 0; k < rows.length; k++) if (t < rows[k].t1 - 0.01) return k; return rows.length - 1; };
  const most = () => { if (total <= H) return 0; const q = rows.find((r) => r.y + H >= total) || rows.at(-1); return Math.max(0, q.y - 2); }; // die letzte Seite beginnt mit einer ganzen Zeile
  // Geblättert wird erst, wenn die folgende Zeile nicht mehr ganz zu sehen ist. Dann rückt die gespielte Zeile nach oben
  function aim() {
    if (!rows.length) return 0; const k = rowAt(pos), q = rows[k], n = rows[Math.min(k + 1, rows.length - 1)];
    if (q.y >= goal - 2 && n.y + n.h <= goal + H + 2) return clamp(goal, 0, most()); return clamp(q.y - 2, 0, most());
  }
  function draw(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; if (!song || !W) return;
    if (!drag) {
      if (own) { scroll += vel * dt; vel *= Math.exp(-dt * 3.2); if (scroll < 0 || scroll > most()) { scroll = clamp(scroll, 0, most()); vel = 0; } if (Math.abs(vel) < 4) { vel = 0; own = 0; goal = scroll; } dirty = true; }
      else if (scroll !== goal) { if (calm.matches) { scroll = goal; vel = 0; } else { const k = 60; vel += (-k * (scroll - goal) - 2 * Math.sqrt(k) * vel) * dt; scroll += vel * dt; if (Math.abs(scroll - goal) < 0.3 && Math.abs(vel) < 4) { scroll = goal; vel = 0; } } dirty = true; }
    }
    const k = rowAt(pos), q = rows[k], want = X(q, xOf(q, pos)); if (!marker || marker.k !== k || calm.matches) marker = { k, x: want }; else if (Math.abs(marker.x - want) > 0.4) { marker.x = lerp(marker.x, want, 1 - Math.exp(-dt * 16)); dirty = true; } else marker.x = want;
    if (!dirty) return; dirty = false; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    for (const x of pics.keys()) if (rows[x].y > scroll + 2.5 * H || rows[x].y + rows[x].h < scroll - 1.5 * H) drop(x);
    rows.forEach((r, i) => {
      const y = r.y - scroll; if (y > H || y + r.h < 0) return;
      if (showPos && i === k) { const top = y + (GAP / 2 - 0.25) * sp, h = (r.hi - r.lo + 0.5) * sp; c.fillStyle = col.line; c.beginPath(); c.roundRect(marker.x - sp * 1.25, top, sp * 2.5, h, sp * 0.7); c.fill(); }
      c.drawImage(picture(i), 0, y, W, Math.ceil(r.h * dpr) / dpr);
    });
  }
  // --- Wischen blättert, Antippen setzt die Stelle
  const down = (e) => { if (drag) return; canvas.setPointerCapture?.(e.pointerId); drag = { id: e.pointerId, y: e.clientY, x: e.clientX, s: scroll, t: performance.now(), at: performance.now(), v: 0, last: e.clientY, moved: false }; own = 0; vel = 0; };
  const move = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag.y - e.clientY, t = performance.now(); if (Math.abs(d) > 9) drag.moved = true; if (!drag.moved) return; scroll = clamp(drag.s + d, 0, most()); drag.v = lerp(drag.v, (drag.last - e.clientY) / Math.max(0.008, (t - drag.at) / 1000), 0.4); drag.last = e.clientY; drag.at = t; dirty = true; };
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; goal = scroll; if (d.moved) { if (performance.now() - d.at < 90) { vel = clamp(d.v, -3500, 3500); own = 1; } return; } if (e.type === 'pointerup' && performance.now() - d.t < 600) { const b = canvas.getBoundingClientRect(), t = timeAt(e.clientX - b.left, e.clientY - b.top); if (t !== null) onBar(t); } };
  function timeAt(x, y) { const q = rows.find((r) => y + scroll >= r.y && y + scroll < r.y + r.h); if (!q) return null; let t = null; for (const m of L.measures) if (m.t0 >= q.t0 - 0.01 && m.t0 < q.t1 - 0.01 && (t === null || X(q, m.x) <= x)) t = m.t0; return t ?? q.t0; }
  const wheel = (e) => { own = 0; vel = 0; scroll = goal = clamp(scroll + e.deltaY, 0, most()); dirty = true; };
  if (!still) { canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: true }); }
  const ro = new ResizeObserver(() => { resize(); if (still) draw(performance.now()); }); ro.observe(canvas);
  const mq = matchMedia('(prefers-color-scheme: dark)'), mo = new MutationObserver(theme), again = () => { theme(); if (still) draw(performance.now()); }; mq.addEventListener('change', again); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts?.load?.('40px Bravura').then(() => { stale(); dirty = true; if (still) draw(performance.now()); }).catch(() => {}); // Notenzeichen kommen aus einer Schrift
  const prepare = () => { if (!song) return; L = engrave(song, { names }); layout(); };
  theme(); resize();
  const redo = (n) => { const t = song.notes[n].t; rows.forEach((q, k) => { if (q.heads.some((h) => h.n === n) || (t >= q.t0 - 0.01 && t < q.t1)) { const p = pics.get(k); if (p) p.stale = true; } }); dirty = true; };
  return {
    set(o) { if (o.song) { song = o.song; marks.clear(); } if ('hands' in o) hands = o.hands; if ('big' in o) big = o.big; if ('names' in o) names = o.names; if ('still' in o) showPos = !o.still; resize(); prepare(); if (still) draw(performance.now()); },
    setPos(t, turn = true) { if (t === pos) return; pos = t; dirty = true; if (turn && !drag) { own = 0; const g = aim(); if (g !== goal || scroll !== goal) goal = g; } },
    go(t) { pos = t; goal = aim(); own = 0; dirty = true; },
    mark(n) { if (marks.has(n)) return; marks.add(n); redo(n); }, clear(t = -1) { for (const n of [...marks]) if (song.notes[n].t >= t - 0.01) marks.delete(n); stale(); dirty = true; },
    draw, get rows() { return rows; }, get sp() { return sp; }, get scroll() { return scroll; }, get goal() { return goal; }, get height() { return total; },
    destroy() { ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', again); for (const p of [...pics.values(), ...pool]) p.width = p.height = 0; pics.clear(); pool.length = 0; },
  };
}

// Die Ansicht „Notenblatt“. host: Mikrofon und Anzeige aus practice.js
export function openSheet(el, ctx, host) {
  const { song } = ctx; let step = ctx.step;
  el.innerHTML = `<header class="bar"><button class="round" id="p-back" aria-label="Zurück zum Lied">${icon('back')}</button>
    <div class="who"><h1>${esc(song.title)}</h1><p id="p-step"></p></div>
    ${host.views('blatt')}
    <button class="tool" id="p-again" aria-label="Von vorn">${icon('again')}<span>Von vorn</span></button>
    <button class="tool" id="p-hear" aria-label="Vorspielen">${icon('play')}<span>Vorspielen</span></button>
    <i class="ear" id="p-ear" title="Mikrofon" hidden></i>
    <button class="round" id="p-set" aria-label="Einstellungen">${icon('tune')}</button></header>
    <div class="line"><i id="p-line"></i></div>
    <div class="stage blatt"><canvas aria-label="Notenblatt mit Fingersatz. Wischen blättert, Antippen setzt die Stelle." role="img"></canvas><p class="say off" id="p-say" aria-live="polite"></p></div>`;
  const x = { el, raf: 0, ses: null, tape: [], last: null, demo: null, wants: '', muted: false }, now = () => performance.now();
  const say = (t, ms = 0) => { const s = $('#p-say', el); clearTimeout(x.sayT); if (!t) { s.classList.add('off'); return; } s.textContent = t; s.classList.remove('off'); if (ms) x.sayT = setTimeout(() => s.classList.add('off'), ms); };
  const sheet = createSheet($('canvas', el), { onBar: (t) => { sound.init(); if (x.demo) { listen(t); return; } x.done = false; x.ses.seek(t, now()); x.wants = ''; sheet.clear(t); sheet.go(t); drain(); } });
  x.sheet = sheet; x.stage = { draw: sheet.draw, destroy: () => { sheet.destroy(); }, setSlim() {} };
  sheet.set({ song, hands: step.hands, big: !!settings.blattGross, names: !!settings.blattNamen });

  const bar = (t) => { let i = song.bars.findIndex((b) => b > t + 0.01); if (i < 0) i = song.bars.length; return song.pickup ? Math.max(1, i - 1) : i; };
  const count = song.bars.length - (song.pickup ? 1 : 0), hear = (on) => { const b = $('#p-hear', el); b.innerHTML = icon(on ? 'stop' : 'play') + `<span>${on ? 'Stopp' : 'Vorspielen'}</span>`; b.setAttribute('aria-label', on ? 'Stopp' : 'Vorspielen'); };
  function begin(at = 0) {
    closeDialog(); clearTimeout(x.auto); sound.stopAll(); x.demo = null; x.done = false; x.tape = []; x.from = at; x.wants = ''; hear(false);
    x.ses = createFollower({ song, hands: step.hands }); x.ses.start(now()); sheet.clear(); if (at) x.ses.seek(at, now()); x.ses.drain(); sheet.go(x.ses.pos); if (document.hidden) x.ses.pause();
  }
  const hello = () => say(host.state() === 'on' || settings.input === 'mic' ? 'Spiel einfach los. Ich lese mit und blättere um.' : 'Spiel einfach los. Ein Wisch blättert weiter.', 4200);
  // Vorspielen ab der Stelle, an der sie gerade ist
  function listen(at) { sound.stopAll(); const t = at ?? (x.ses.state === 'done' ? 0 : barStart(x.ses.pos)); x.back = t; x.demo = createSession({ song, from: t, to: song.length, hands: step.hands, mode: 'listen', tempo: step.tempo, accompany: false }); x.demo.start(now()); sheet.clear(); sheet.go(t); hear(true); say(''); host.expect([], []); x.wants = '-'; }
  const barStart = (t) => song.bars.filter((b) => b <= t + 0.01).pop() ?? 0;
  function stopDemo() { const t = barStart(Math.min(x.demo.pos, song.length - 0.1)), end = x.demo.pos >= song.length - 0.05; x.demo = null; sound.stopAll(); hear(false); sheet.clear(); x.ses.seek(end ? x.back : t, now()); x.ses.drain(); x.wants = ''; sheet.go(x.ses.pos); }

  function drain() {
    for (const e of x.ses.drain()) {
      if (e.type === 'hit') { sheet.mark(e.n); if (x.quiet !== true) { x.quiet = true; say(''); } }
      else if (e.type === 'clear') sheet.clear(e.t);
      else if (e.type === 'done') finish(e.stats);
    }
  }
  function frame(t) {
    if (!host.live(x)) return; x.raf = requestAnimationFrame(frame);
    if (x.demo) { x.demo.tick(t); for (const e of x.demo.drain()) { if (e.type === 'play') { sound.play(e.m, { vel: e.vel ?? 0.6, dur: e.ms ? e.ms / 1000 : undefined }); if (e.n !== undefined) sheet.mark(e.n); host.mask(e.m); } else if (e.type === 'done') { stopDemo(); break; } } if (x.demo) sheet.setPos(x.demo.pos); }
    else if (x.ses && !x.done) {
      x.ses.tick(t); drain();
      const exp = x.ses.expected, key = exp.map((e) => e.n).join(); if (key !== x.wants && host.state() === 'on') { x.wants = key; host.expect([...new Set([...exp, ...x.ses.next].map((e) => e.m))], exp.map((e) => e.m)); }
      sheet.setPos(x.ses.pos);
    }
    const p = x.demo ? x.demo.pos : x.ses.pos, no = Math.min(count, bar(Math.min(p, song.length - 0.05))); if (no !== x.no) { x.no = no; $('#p-step', el).textContent = `Takt ${no} von ${count}`; }
    $('#p-line', el).style.transform = `scaleX(${clamp(p / song.length, 0, 1)})`; host.unmask(t); sheet.draw(t);
  }

  // Am Ende keine Noten, nur ein kurzer Blick zurück
  function finish(stats) {
    if (x.done) return; x.done = true; const share = stats.accuracy, weak = share > 0.5 ? gaps(song, x.ses.open, step.hands) : [], whole = x.from === 0 && share >= 0.8;
    const concert = whole && step.hands === 'b' && ctx.nextSteps().find((s) => s.kind === 'concert'); if (concert) { ctx.saveProgress(record(ctx.getProgress(), concert, { hits: stats.hits, missed: stats.missed, skipped: 0, wrong: 0, stuck: 0, accuracy: Math.min(1, share + 0.08), flow: 1, perNote: {} }, ctx.day(), song)); ctx.keepTape?.(x.tape.map((e) => [...e])); }
    const w = weak[0], name = (g) => 'Takt ' + (g.i + (song.pickup ? 0 : 1));
    x.auto = setTimeout(() => {
      if (!host.live(x)) return;
      const text = !weak.length && share > 0.97 ? 'Ich habe jeden Ton wiedererkannt.' : weak.length ? `In ${weak.map(name).join(' und ')} habe ich einiges nicht gehört. Vielleicht magst du dort noch einmal hinschauen.` : share > 0.5 ? 'Farbig ist alles, was ich gehört habe.' : 'Ich konnte nicht alles hören. Dreh das Klavier etwas lauter oder rück mich näher heran.';
      const d = dialog(`<h2>${whole ? 'Ganz allein gespielt.' : 'Bis zum Schluss gespielt.'}</h2><p>${text}</p><div class="acts"><button class="btn" data-a="again">${icon('again')}Nochmal</button>${w ? `<button class="btn quiet" data-a="spot">${name(w)} üben</button>` : ''}${x.tape.length > 3 ? '<button class="btn quiet" data-a="tape">Anhören</button>' : ''}<button class="btn quiet" data-a="leave">Übersicht</button></div>`);
      d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'tape') return tape(); closeDialog(); sound.stopAll(); clearTimeout(x.replay); if (a === 'leave') ctx.leave(); else if (a === 'again') begin(); else host.practise({ from: w.from, to: w.to }, step.hands); });
    }, 900);
  }
  function tape() { clearTimeout(x.replay); sound.stopAll(); const list = x.tape; let i = 0; const go = () => { if (!host.live(x)) return; const at = list[i][0]; while (i < list.length && list[i][0] - at < 12) { sound.play(list[i][1], { vel: list[i][2], dur: list[i][3] || 0.7 }); host.mask(list[i][1]); i++; } if (i < list.length) x.replay = setTimeout(go, Math.min(2500, list[i][0] - at)); }; go(); }

  x.input = (m, source, vel = 0.75) => { if (!host.live(x) || x.demo || x.done || x.tip) return; x.tape.push([now(), m, vel, 1.1]); if (x.tape.length > 6000) x.tape.shift(); x.ses.noteOn(m, now(), source); drain(); };
  x.release = (m) => { const n = x.tape.findLast?.((e) => e[1] === m); if (n) n[3] = Math.max(0.35, (now() - n[0]) / 1000); };
  x.pause = () => { if (x.demo) stopDemo(); x.ses?.pause(now()); sound.stopAll(); clearTimeout(x.replay); }; x.resume = () => x.ses?.resume(now()); x.say = say; x.slim = () => {};
  x.at = () => (x.demo ? x.demo.pos : x.ses?.state === 'done' ? 0 : barStart(x.ses?.pos ?? 0));

  $('#p-back', el).onclick = ctx.leave; $('#p-again', el).onclick = () => { sound.init(); begin(); };
  $('#p-hear', el).onclick = () => { sound.init(); if (x.demo) stopDemo(); else { closeDialog(); x.done = false; listen(); } };
  onSeg(el, 'Ansicht', (v) => { if (v !== 'blatt') host.view(v, x.at()); }); $('#p-set', el).onclick = options;

  function options() {
    x.pause(); const at = x.at(), mic = settings.input === 'mic';
    const d = dialog(`<h2>Dein Notenblatt</h2>
      <div class="opt"><span>Hände</span>${seg('Hände', step.hands, [['l', 'Links'], ['b', 'Beide'], ['r', 'Rechts']])}</div>
      <div class="opt"><span>Notengröße</span>${seg('Größe', !!settings.blattGross, [['false', 'Normal'], ['true', 'Groß']])}</div>
      <div class="opt"><span>Notennamen</span>${seg('Namen', !!settings.blattNamen, [['false', 'Aus'], ['true', 'An']])}</div>
      <div class="opt"><span>Zuhören und umblättern</span>${seg('Zuhören', mic, [['true', 'An'], ['false', 'Aus']])}</div>
      <div class="opt"><span>Tempo beim Vorspielen</span><label class="slide"><input id="o-tempo" type="range" min="30" max="120" step="5" value="${Math.round(step.tempo * 100)}" aria-label="Tempo in Prozent"><output>${Math.round(step.tempo * 100)} %</output></label></div>
      <div class="opt"><span>Lautstärke</span><label class="slide"><input id="o-vol" type="range" min="0" max="100" step="5" value="${Math.round(settings.volume * 100)}" aria-label="Lautstärke"><output>${Math.round(settings.volume * 100)} %</output></label></div>
      <div class="acts"><button class="btn">Fertig</button></div>`, { onClose: apply });
    const next = { ...step }; let look = false;
    onSeg(d, 'Hände', (v) => { next.hands = v; }); onSeg(d, 'Größe', (v) => { saveSettings({ blattGross: v === 'true' }); look = true; }); onSeg(d, 'Namen', (v) => { saveSettings({ blattNamen: v === 'true' }); look = true; });
    onSeg(d, 'Zuhören', (v) => { saveSettings({ input: v === 'true' ? 'mic' : 'touch' }); host.hearing(v === 'true'); });
    $('#o-tempo', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; next.tempo = e.target.value / 100; };
    $('#o-vol', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; saveSettings({ volume: e.target.value / 100 }); sound.setVolume(settings.volume); };
    $('.acts .btn', d).onclick = () => { closeDialog(); apply(); };
    function apply() { if (!host.live(x) || x.closed === d) return; x.closed = d; const other = next.hands !== step.hands; step = next; if (look || other) sheet.set({ hands: step.hands, big: !!settings.blattGross, names: !!settings.blattNamen }); if (other) begin(at); else x.resume(); }
  }
  // Beim ersten Mal kurz erklären, dann los
  x.first = () => {
    begin(ctx.at || 0); x.tip = tips(el, [
      ['blatt', '.stage.blatt', 'Dein Notenblatt', 'Nur die Noten, die kleinen Zahlen sind die Finger. Du spielst in deinem Tempo, nichts hält dich auf.'],
      ['blatt2', '[data-seg="Ansicht"]', 'Immer wieder zurück', 'Hier wechselst du zu den fallenden Noten oder zum Üben mit Tasten.'],
    ], () => { x.tip = false; if (host.live(x)) { x.resume(); hello(); } });
    if (x.tip) x.ses.pause(); else hello();
  };
  x.run = () => { x.raf = requestAnimationFrame(frame); };
  if (location.hostname === '127.0.0.1') { globalThis.__ueben = x; } // nur für Tests
  return x;
}
