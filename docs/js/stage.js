// Die Bühne: Klaviatur, fallende Noten und Notenheft auf einer Zeichenfläche.
// Beide Ansichten zeigen dieselben Notenobjekte; `morph` 0 = fallend, 1 = Notenheft.
import { struck, range, isBlack, germanName } from './music.js';
import { engrave, header } from './engrave.js';
import { createSparks } from './funken.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(' ')})`; };

export function createStage(canvas, { onKey = () => {} } = {}) {
  const c = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const S = {
    song: null, fingers: true, tones: [], byHead: new Map(), layout: null, pos: 0, hands: 'b', from: 0, to: 0, help: 3, glow: 1,
    expected: [], view: 'roll', morph: 0, morphFrom: 0, morphT0: 0, cam: null, camV: 0, camBar: 0, marks: new Map(), pulses: [], keys: new Map(), W: 0, H: 0, idle: false,
  };
  let col = {}, geo = {}, head = null, last = 0;
  // Effekt beim Treffer, nur bei fallenden Noten und nie, wenn das Gerät ruhige Bilder verlangt
  const sparks = createSparks(), hits = new Map(); S.sparks = true;
  const sparky = () => S.sparks && !calm.matches && S.morph < 1;
  const forget = () => { S.marks.clear(); S.pulses = []; hits.clear(); };
  // Klingt der getroffene Ton noch? Beim Warten auf den nächsten Ton höchstens so lang wie der Balken steht
  const rings = (n) => hits.has(n.n) && S.pos < n.t + n.d - 0.05;
  const active = (h) => S.hands === 'b' || S.hands === h;
  const lit = (t) => inside(t) && t >= (S.span?.[0] ?? -1) - 0.01 && t < (S.span?.[1] ?? Infinity) - 0.01;
  // Übt nur eine Hand, steht nur ihr System da, dafür deutlich größer. Liedtext bleibt immer.
  const solo = () => S.hands !== 'b', shown = (o) => !solo() || !o.h || o.h === S.hands;
  const staves = () => (S.hands === 'r' ? [0] : S.hands === 'l' ? [S.layout.bass] : [0, S.layout.bass]);
  const mine = (y) => !solo() || (y > (4 + S.layout.bass) / 2) === (S.hands === 'l'); // Schlüssel, Vorzeichen, Taktart
  const inside = (t) => t >= S.from - 0.01 && t < S.to - 0.01;

  function theme() {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    col = { bg: v('--bg'), soft: v('--soft'), line: v('--line'), ink: v('--ink'), mute: v('--mute'), faint: v('--faint'), r: v('--r'), l: v('--l'), rs: v('--r-soft'), ls: v('--l-soft'), white: v('--key'), black: v('--key-black'), edge: v('--key-edge'), on: v('--on'), name: v('--key-ink') };
    col.dark = hex(col.bg)[0] < 128;
  }

  function resize() {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!b.width || !b.height) return;
    S.W = b.width; S.H = b.height;
    canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
  }

  function measure() {
    if (!S.song || !S.W) return;
    const part = S.song.notes.filter((n) => inside(n.t)); let [lo, hi] = range(part.length ? { notes: part } : S.song);
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    const whites = (a, b) => { let n = 0; for (let m = a; m <= b; m++) if (!isBlack(m)) n++; return n; };
    const least = S.W < 700 ? 17 : S.H < 420 ? 22 : S.W < 1000 ? 24 : 28; let side = 0; // etwa vier Oktaven, damit man sich auf dem Klavier zurechtfindet
    while (whites(lo, hi) < least) { if (side++ % 2) { hi++; while (isBlack(hi)) hi++; } else { lo--; while (isBlack(lo)) lo--; } }
    const n = whites(lo, hi), w = S.W / n, low = S.H < 420, kh = low ? (S.slim ? 58 : 84) : clamp(Math.min(S.H * 0.25, w * 4.8), 112, 230), strip = low ? 15 : S.W < 700 ? 24 : 32, top = S.H - kh - strip;
    const key = new Map(); let i = 0;
    for (let m = lo; m <= hi; m++) {
      if (isBlack(m)) key.set(m, { m, black: true, x: i * w - w * 0.29, w: w * 0.58, h: kh * 0.6, cx: i * w });
      else { key.set(m, { m, black: false, x: i * w, w, h: kh, cx: (i + 0.5) * w }); i++; }
    }
    const bar = S.song.time[0] * 4 / S.song.time[1], beats = clamp(bar * 1.7, 4.2, 7.5), L = S.layout;
    // Auch kurze Töne sollen ihren Namen tragen können
    const ds = S.tones.map((t) => t.d).sort((a, b) => a - b), short = ds[Math.floor(ds.length * 0.06)] || 1;
    geo = { first: lo, final: hi, n, w, kh, strip, top, key, ppb: clamp((low ? 32 : 44) / short, top / beats, top / Math.min(beats, low ? 2.4 : 3.3)) };
    if (L) {
      [geo.lo, geo.hi] = extent(L); const tall = geo.hi - geo.lo;
      geo.paged = S.H > S.W * 1.05; S.rows = null; geo.per = 2; S.band = undefined;
      if (geo.paged) pages(L, top, tall);
      else { geo.sp = Math.min(clamp((top - (low ? 14 : 26)) / tall, low ? 7 : 9, solo() ? 32 : 27), Math.max(9, S.W / (solo() ? 38 : 43))); geo.base = geo.sy = (top - tall * geo.sp) / 2 - geo.lo * geo.sp + 2; }
    }
    head = null; S.cam = null; S.scroll = null; sparks.clear();
  }

  // Wie viel Höhe das geübte Stück im Notensystem braucht (Töne weit außerhalb des Abschnitts zählen nicht)
  function extent(L) {
    let a = S.hands === 'l' ? L.bass - 1.4 : -2.2, b = S.hands === 'r' ? 6.2 : L.bass + 6.2; const y = (t, u, v) => { if (!inside(t)) return; a = Math.min(a, u); b = Math.max(b, v); };
    L.heads.forEach((h) => shown(h) && y(S.song.notes[h.n].t, h.y - 0.8, h.y + 0.8)); L.lines.forEach((l) => l.role !== 'bar' && l.role !== 'barthick' && shown(l) && y(l.t, Math.min(l.y1, l.y2) - 0.3, Math.max(l.y1, l.y2) + 0.3));
    L.beams.forEach((q) => shown(q) && q.pts.forEach((p) => y(q.t, p[1] - 0.2, p[1] + 0.2))); L.texts.forEach((x) => shown(x) && y(x.t, x.y - 1.1, x.y + 0.4));
    return [Math.max(a - 0.4, L.top), Math.min(b + 0.4, L.bottom)];
  }

  // Hochformat: Notenheft mit zwei großen Zeilen, gebrochen an Taktstrichen (sehr lange Takte notfalls zwischen zwei Tönen)
  function pages(L, top, tall) {
    const gap = 1.6; geo.sp = clamp((top - 16) / (2 * (tall + gap)), 9, 23); geo.rowH = Math.min((tall + gap) * geo.sp, top / 2); if ((tall + gap) * geo.sp > top / 2) geo.rowH = (tall + gap) * geo.sp;
    if (solo()) { geo.sp = clamp(Math.min((top - 16) / (2 * (tall + gap)), S.W / 26), 9, 30); geo.per = Math.max(2, Math.floor(top / ((tall + gap) * geo.sp))); geo.rowH = top / geo.per; } // schmale Zeilen: es passen mehr davon aufs Blatt
    geo.base = Math.max(0, (top - geo.per * geo.rowH) / 2) - geo.lo * geo.sp + (geo.rowH - tall * geo.sp) / 2;
    const m0 = L.measures.find((m) => S.from < m.t1 - 0.01) || L.measures[0], stops = L.anchors.filter(([t]) => t > S.from + 0.01).map(([t, x]) => [x - 1.7, t]);
    let x = S.from > m0.t0 + 0.01 ? xOf(S.from) - 1.9 : m0.x, t = S.from; const rows = S.rows = [];
    while (x < L.width - 0.5 && rows.length < 400) {
      let i = L.measures.findIndex((m) => x < m.x + m.w - 0.6); if (i < 0) i = L.measures.length - 1;
      const hd = header(S.song, i, { time: !rows.length }), room = S.W / geo.sp - hd.width - 1.4;
      let end = null; for (let j = i; j < L.measures.length; j++) { const e = L.measures[j].x + L.measures[j].w; if (e - x <= room) end = [e, L.measures[j].t1]; else break; }
      if (!end) { const fit = stops.filter(([a]) => a > x + 2 && a - x <= room - 1); end = fit.filter(([, u]) => Math.abs(u - Math.round(u)) < 0.01).pop() || fit.pop() || [L.measures[i].x + L.measures[i].w, L.measures[i].t1]; }
      rows.push({ x0: x, x1: end[0], t0: t, t1: end[1], head: hd, whole: end[1] >= L.measures[i].t1 - 0.01 }); [x, t] = end;
    }
    S.rowOf = new Map(); let k = 0; for (const h of [...L.heads].sort((p, q) => p.x - q.x)) { while (k < rows.length - 1 && h.x >= rows[k].x1) k++; if (rows[k] && h.x >= rows[k].x0 - 0.1) S.rowOf.set(h, k); }
    S.last = rows.filter((q) => q.t0 < S.to - 0.02).length;
  }
  // Alles Weitere zeichnet in die gerade gewählte Zeile
  function line(k) { const q = S.rows[k]; head = q.head; S.cam = q.x0; geo.sy = geo.base + (k - S.scroll) * geo.rowH; return q; }

  function setSong(song) {
    S.song = song; S.tones = struck(song); S.layout = engrave(song); S.byHead = new Map();
    S.layout.heads.forEach((h) => { if (!S.byHead.has(h.n)) S.byHead.set(h.n, []); S.byHead.get(h.n).push(h); });
    const own = new Set(S.tones.map((t) => t.n));
    S.extra = S.layout.heads.filter((h) => !own.has(h.n) || S.byHead.get(h.n)[0] !== h);
    S.from = 0; S.to = song.length; S.pos = 0; S.band = undefined; forget(); S.cam = null;
    S.named = new Map(song.notes.map((n, i) => [i, germanName(n.s)]));
    measure();
  }

  const xOf = (t) => {
    const a = S.layout.anchors; let i = 0, j = a.length - 1;
    if (!a.length) return 0; if (t <= a[0][0]) return a[0][1]; if (t >= a[j][0]) return a[j][1];
    while (j - i > 1) { const k = (i + j) >> 1; if (a[k][0] <= t) i = k; else j = k; }
    return lerp(a[i][1], a[j][1], (t - a[i][0]) / (a[j][0] - a[i][0] || 1));
  };

  function camera(dt) {
    const L = S.layout, at = clamp(S.pos, S.from, S.to - 0.06) + 0.02; let i = L.measures.findIndex((m) => at < m.t1); if (i < 0) i = L.measures.length - 1;
    if (S.rows) { // Heft: die gespielte Zeile steht oben, die nächste darunter
      let k = S.rows.findIndex((q) => at < q.t1); if (k < 0) k = S.rows.length - 1; S.row = k; const goal = clamp(k, 0, Math.max(0, S.last - geo.per));
      if (S.scroll === null || calm.matches) { S.scroll = goal; S.camV = 0; return; }
      const k2 = 46, h = Math.min(dt, 0.05); S.camV += (-k2 * (S.scroll - goal) - 2 * Math.sqrt(k2) * S.camV) * h; S.scroll += S.camV * h; if (Math.abs(S.scroll - goal) < 0.002 && Math.abs(S.camV) < 0.01) { S.scroll = goal; S.camV = 0; }
      return;
    }
    // Am Taktende bleibt der Blick ruhig, bis der neue Takt wirklich beginnt.
    if (!head || head.i !== i) head = { i, ...header(S.song, i) };
    const room = S.W / geo.sp - head.width - 2, end = L.width - room;
    const goal = Math.min(L.measures[i].x, Math.max(end, L.measures[0].x));
    if (S.cam === null || calm.matches) { S.cam = goal; S.camV = 0; return; }
    const k = 38, d = 2 * Math.sqrt(k), h = Math.min(dt, 0.05);
    S.camV += (-k * (S.cam - goal) - d * S.camV) * h; S.cam += S.camV * h;
    if (Math.abs(S.cam - goal) < 0.002 && Math.abs(S.camV) < 0.01) { S.cam = goal; S.camV = 0; }
  }

  
  function draw(now) {
    const dt = last ? (now - last) / 1000 : 0; last = now;
    if (!S.song || !S.W) return;
    const { W } = S, { top, sp } = geo;
    if (S.morphT0) { const k = clamp((now - S.morphT0) / (calm.matches ? 1 : 900), 0, 1); S.morph = lerp(S.morphFrom, S.view === 'score' ? 1 : 0, k); if (k >= 1) S.morphT0 = 0; }
    const M = S.morph, soft = ease(M);
    if (S.layout) camera(dt);
    c.clearRect(0, 0, W, S.H);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.beginPath(); c.rect(0, 0, W, top); c.clip();
    if (soft < 1) lanes(1 - soft, now);
    const seen = S.rows ? S.rows.map((q, k) => k).filter((k) => k > S.scroll - 1.02 && k < S.scroll + top / geo.rowH + 0.02) : null;
    const each = (fn) => { for (const k of seen) { const q = line(k), y = geo.sy + geo.lo * sp - 0.8 * sp; c.save(); c.beginPath(); c.rect(0, y, k === S.rows.length - 1 ? W : Math.min(W, sx(q.x1) + sp * 0.12), geo.rowH); c.clip(); fn(soft, q, k); c.restore(); } };
    if (soft > 0) seen ? each(paper) : paper(soft);
    if (M < 1) burst(dt, now, 1 - soft); // hinter den Balken, damit Namen und Finger lesbar bleiben
    notes(M, now);
    if (soft > 0) seen ? each(front) : front(soft);
    c.restore();
    keyboard(now);
  }

  const glowing = (fn) => { c.save(); if (col.dark) c.globalCompositeOperation = 'lighter'; fn(); c.restore(); }; // auf Dunkel addiert sich das Licht
  function burst(dt, now, a) {
    if (!sparky()) { if (sparks.count) sparks.clear(); return; }
    const ring = S.tones.filter((n) => rings(n) && geo.key.has(n.m)), moving = Math.abs(S.pos - (S.was ?? S.pos)) > 1e-4; S.was = S.pos;
    // Steht das Stück, weil es wartet, ziehen keine neuen Schweife nach
    sparks.step(dt, moving ? ring.filter((n) => n.t + n.d - S.pos > 0.35 && now - hits.get(n.n) > 150).map((n) => [geo.key.get(n.m), n.h]) : [], geo.top);
    if (!ring.length && !sparks.count) return;
    glowing(() => {
      for (const n of ring) sparks.glow(c, geo.key.get(n.m), n.h, geo.top, (now - hits.get(n.n)) / 1000, n.t + n.d - S.pos, col, a);
      sparks.draw(c, geo.top, col, a);
    });
  }

  // --- Fallende Ansicht: Bahnen
  function lanes(a, now) {
    const { W } = S, { top, ppb, key } = geo;
    c.globalAlpha = a;
    for (const k of key.values()) if (k.black) { c.fillStyle = col.soft; c.fillRect(k.x, 0, k.w, top); }
    c.fillStyle = col.line;
    for (const k of key.values()) if (!k.black && (k.m % 12 === 0 || k.m % 12 === 5) && k.x > 0) c.fillRect(k.x - 0.5, 0, 1, top);
    const bars = S.song.bars; c.font = '500 15px Figtree, sans-serif'; c.textAlign = 'left';
    bars.forEach((t, i) => { const y = top - (t - S.pos) * ppb; if (y < -20 || y > top) return; c.fillStyle = col.line; c.fillRect(0, y - 0.5, W, 1); const no = S.song.pickup ? i : i + 1; if (no) { c.fillStyle = col.mute; c.fillText(no, 10, y - 13); } });
    c.textAlign = 'center';
    // Lichtsäule über der gesuchten Taste
    S.expected.forEach((e) => { const k = key.get(e.m); if (!k || !S.glow) return; const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, e.h === 'r' ? col.rs + '00' : col.ls + '00'); g.addColorStop(1, e.h === 'r' ? col.rs : col.ls); c.globalAlpha = a * S.glow; c.fillStyle = g; c.fillRect(k.x, 0, k.w, top); });
    if (!sparky()) S.pulses.forEach((p) => { const k = key.get(p.m), q = (now - p.t0) / 620; if (!k || q > 1) return; const g = c.createLinearGradient(0, top * (0.35 * q), 0, top); const base = p.h === 'r' ? col.r : col.l; g.addColorStop(0, base + '00'); g.addColorStop(1, base); c.globalAlpha = a * 0.4 * (1 - q) * (1 - q); c.fillStyle = g; c.fillRect(k.x, 0, k.w, top); });
    c.globalAlpha = 1;
  }

  // --- Notenheft: alles außer den Notenköpfen
  const sx = (x) => (x - S.cam + head.width + 1.2) * geo.sp;
  const sy = (y) => geo.sy + y * geo.sp;
  const fade = (t, n) => { const x = n !== undefined ? S.song.notes[n] : null; return (lit(t) ? 1 : 0.28) * (x && !active(x.h) ? 0.32 : 1); };

  function paper(a, row, k) {
    const L = S.layout, { sp, top } = geo, { W } = S;
    const x0 = 0, x1 = Math.min(W, sx(row ? row.x1 : L.width)), reach = lerp(0, x1, clamp(a * 1.25, 0, 1));
    // Textmarker auf der aktuellen Spalte
    const ex = S.expected.length ? S.song.notes[S.expected[0].n].t : clamp(S.pos, S.from, S.lastT ?? S.to), ax = xOf(Math.max(ex, S.from)), here = !row || (ax >= row.x0 && ax < row.x1);
    if (here) {
    S.band = S.band === undefined || S.bandRow !== k || Math.abs(S.band - ax) > 30 ? ax : lerp(S.band, ax, calm.matches ? 1 : 0.28); S.bandRow = k; const t = sx(S.band);
    c.globalAlpha = a; c.fillStyle = S.hands === 'l' ? col.ls : col.rs; c.beginPath(); c.roundRect(t - sp * 1.35, sy(geo.lo) - 2, sp * 2.7, (geo.hi - geo.lo) * sp + 4, sp * 0.7); c.fill();
    }
    c.globalAlpha = a;
    c.fillStyle = col.faint;
    const lw = Math.max(1, sp * 0.075);
    for (const s of staves()) for (let i = 0; i < 5; i++) c.fillRect(x0, sy(s + i) - lw / 2, reach - x0, lw);
    const vis = (x, m = 3) => { const p = sx(x); return p > -m * sp && p < W + m * sp; };
    const off = (t) => row && t !== undefined && (t < row.t0 - 0.01 || t >= row.t1 - 0.01); // gehört in eine andere Zeile
    c.lineCap = 'butt';
    L.lines.forEach((l) => { if (!shown(l)) return; if (sx(l.x2) < -40 || sx(l.x1) > W + 40) return; const bar = l.role === 'bar' || l.role === 'barthick'; if ((l.role === 'stem' || l.role === 'ledger') && off(l.t)) return; if (bar && solo() && l.y1 > 0) return; c.globalAlpha = a * (bar ? 1 : fade(l.t, l.n)); c.strokeStyle = bar ? col.faint : col.ink; c.lineWidth = Math.max(1, l.w * sp); c.beginPath(); const [u, v] = bar && solo() ? [staves()[0], staves()[0] + 4] : [l.y1, l.y2]; c.moveTo(sx(l.x1), sy(u)); c.lineTo(sx(l.x2), sy(v)); c.stroke(); });
    c.fillStyle = col.ink;
    L.beams.forEach((b) => { if (!shown(b) || !vis(b.pts[0][0], 14)) return; c.globalAlpha = a * fade(b.t, b.ns && b.ns[0]); c.beginPath(); b.pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](sx(x), sy(y))); c.closePath(); c.fill(); });
    L.curves.forEach((q) => { if (!shown(q) || !vis(q.x1, 24)) return; c.globalAlpha = a * fade(q.t, q.ns && q.ns[0]); const dir = q.cy > q.y1 ? 1 : -1, mx = (sx(q.x1) + sx(q.x2)) / 2, top2 = 2 * sy(q.cy) - (sy(q.y1) + sy(q.y2)) / 2; c.beginPath(); c.moveTo(sx(q.x1), sy(q.y1)); c.quadraticCurveTo(mx, top2, sx(q.x2), sy(q.y2)); c.quadraticCurveTo(mx, top2 - dir * sp * 0.3, sx(q.x1), sy(q.y1)); c.fill(); });
    glyphs(L.glyphs, a, sx, vis, off);
    L.texts.forEach((x) => { if (!shown(x) || !vis(x.x) || (!x.hyphen && off(x.t))) return; const now = S.expected.some((e) => Math.abs(S.song.notes[e.n].t - x.t) < 0.01); const finger = x.role === 'finger', hand = finger && S.song.notes[x.n]?.h; if (finger && !S.fingers) return; c.globalAlpha = a * (finger || !solo() ? fade(x.t, x.n) : inside(x.t) ? (S.hands === 'r' ? 1 : 0.62) : 0.28); c.fillStyle = finger ? (hand === 'l' ? col.l : col.r) : col.ink; c.textBaseline = 'alphabetic'; c.font = `${now || finger ? 700 : 500} ${sp * (x.role === 'finger' ? (L.fingerSize || 1) * 1.08 : (L.lyricSize || 1.2) * 0.98)}px Figtree, sans-serif`; c.fillText(x.str, sx(x.x), sy(x.y)); });
    c.globalAlpha = 1; c.textBaseline = 'middle';
  }
  function glyphs(list, a, fx, vis, off) {
    c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = col.ink; let size = 0;
    list.forEach((g) => { if (g.h ? !shown(g) : !mine(g.y)) return; if (vis && (!vis(g.x) || off(g.t))) return; const z = geo.sp * 4 * (g.s || 1); if (z !== size) { c.font = `${z}px Bravura`; size = z; } c.globalAlpha = vis ? a * fade(g.t ?? S.pos, g.n) : a; c.fillText(g.c, fx(g.x), sy(g.y)); });
    c.textBaseline = 'middle'; c.textAlign = 'center';
  }
  // Schlüssel bleiben links stehen, die Noten verschwinden sanft dahinter
  function front(a) {
    const L = S.layout, w = (head.width + 0.2) * geo.sp, g = c.createLinearGradient(w, 0, w + geo.sp * 1.1, 0);
    g.addColorStop(0, col.bg); g.addColorStop(1, col.bg + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, w + geo.sp * 1.1, geo.top);
    c.fillStyle = col.faint; const lw = Math.max(1, geo.sp * 0.075); for (const s of staves()) for (let i = 0; i < 5; i++) c.fillRect(0, sy(s + i) - lw / 2, w + geo.sp * 1.1, lw);
    glyphs(head.glyphs, a, (x) => x * geo.sp); c.globalAlpha = 1;
  }

  // --- Die Noten selbst, in beiden Welten
  function notes(M, now) {
    const { top, ppb, key, sp } = geo, L = S.layout, { W } = S;
    const want = new Set(S.expected.map((e) => e.n));
    for (const n of S.tones) {
      const k = key.get(n.m); if (!k) continue;
      const m = ease(clamp(M * 1.55 - clamp((n.t - S.pos) / 9, 0, 1) * 0.55, 0, 1));
      const rh = Math.max(n.d * ppb - 6, 12), rb = top - (n.t - S.pos) * ppb - 3, rw = k.black ? k.w * 0.94 : Math.min(k.w * 0.84, 92);
      let h = S.byHead.get(n.n)?.[0]; if (S.rows && h) { const z = S.rowOf.get(h); if (z === undefined) h = null; else line(z); }
      const hx = h ? sx(h.x) : 0, hy = h ? sy(h.y) : 0;
      if (m === 0 && (rb < -4 || rb - rh > top)) continue;
      if (m === 1 && (hx < -60 || hx > W + 60 || hy < -60 || hy > top + 60)) continue;
      if (!h && m > 0.5) continue;
      const names = S.help > 0;
      const hot = m === 0 && sparky() && rings(n) && S.marks.get(n.n) !== 'miss', age = hot ? (now - hits.get(n.n)) / 1000 : 0;
      const w = lerp(rw, L.headRx * 2 * sp, m) * (hot ? 1 + 0.34 * Math.exp(-age * 7) * Math.cos(age * 26) : 1), H = lerp(rh, L.headRy * 2 * sp, m), x = lerp(k.cx, hx, m), y = lerp(rb - rh / 2, hy, m);
      if (solo() && !active(n.h) && m === 1) continue;
      const on = active(n.h), isNow = want.has(n.n), done = (n.t < S.pos - 0.04 || S.marks.get(n.n) === 'hit') && !isNow, base = n.h === 'r' ? col.r : col.l;
      const mark = S.marks.get(n.n);
      let a = (on ? 1 : 0.2 * (1 - m)) * (lit(n.t) ? 1 : 0.28); if (done && on && !hot) a *= lerp(0.45, mark === 'miss' ? 0.35 : 0.55, m);
      const fill = m === 0 ? base : isNow || (done && mark !== 'miss' && on) ? base : mix(base, col.ink, m);
      c.save(); c.translate(x, y); c.rotate(-0.24 * m); c.globalAlpha = a;
      const rad = Math.min(14, w * 0.3, H / 2), rx = lerp(rad, w / 2, m), ry = lerp(rad, H / 2, m);
      const near = hot ? Math.min(ppb * 0.62, H, 150) : 0; c.fillStyle = hot && rb > top - near * 0.5 ? sparks.melt(c, top, near, base, y) : hot ? base : fill; c.beginPath(); c.roundRect(-w / 2, -H / 2, w, H, { x: rx, y: ry }); c.fill();
      const hollow = h && h.kind !== 'quarter';
      if (hollow && m > 0) { const p = Math.max(1.8, sp * 0.13); c.globalAlpha = a * m; c.fillStyle = isNow ? (n.h === 'r' ? col.rs : col.ls) : col.bg; c.beginPath(); c.ellipse(0, 0, Math.max(0, w / 2 - p), Math.max(0, H / 2 - p * 0.8), 0, 0, 7); c.fill(); }
      c.restore();
      if (S.pulses.length && !calm.matches) for (const p of S.pulses) if (p.n === n.n && m > 0) { const q = Math.max(0, (now - p.t0) / 620); if (q < 1) { c.globalAlpha = (1 - q) * 0.7 * m; c.strokeStyle = base; c.lineWidth = 3 * (1 - q) + 0.5; c.beginPath(); c.ellipse(x, y, w / 2 + q * 24, H / 2 + q * 24, 0, 0, 7); c.stroke(); } }
      if (hot) a *= clamp(1 - age * 5, 0, 1); // die Schrift hat ihren Dienst getan
      if (names && a > 0 && w > (m < 0.35 ? 8 : 13) && (on || m > 0.5)) {
        const name = S.named.get(n.n), z = lerp(Math.min(clamp(w * 0.58, 13, 34), Math.max(12, (H - 2) * 0.88)), L.headRy * 2 * sp * 0.8, m) * (name.length > 1 ? 0.8 : 1); // groß genug für den Blick vom Notenpult
        if (m > 0.5 || H > z) {
          c.globalAlpha = a; c.fillStyle = hollow && m > 0.5 ? (isNow ? base : col.ink) : col.on; c.font = `700 ${z}px Figtree, sans-serif`;
          const off = lerp(rh / 2 - Math.min(z * 0.82, rh / 2), 0, m), f = m < 0.35 && S.fingers && S.song.notes[n.n].f, tight = m < 0.35 && name.length > 1 && w < 18, ring = w >= 26, q = ring ? clamp(w * 0.34, 9, 20) : 7;
          const over = f && H > z * 1.45 + q * 2 + 4, beside = f && !over && w >= 30, fa = a * (1 - m / 0.35); if (!tight) c.fillText(name, x - (beside ? w * 0.2 : 0), y + off + z * 0.04); // „Dis“ passt nicht in schmale Balken: dann zählt der Finger
          // Der Finger steht gleich im Balken, bei sehr kurzen Tönen daneben
          if (f) {
            const fx = over ? x : beside ? x + w * 0.24 : x + w / 2 + 8, fy = tight && over ? y + off : over ? y + off - z * 0.62 - q - 1 : y + off, plate = ring && over; c.globalAlpha = fa;
            if (plate) { c.beginPath(); c.arc(fx, fy, q, 0, 7); c.fillStyle = col.on; c.fill(); }
            c.fillStyle = plate || !(over || beside) ? base : col.on; c.font = `700 ${plate ? q * 1.3 : beside ? Math.min(z * 0.86, H * 0.8) : 13}px Figtree, sans-serif`; c.fillText(f, fx, fy + 1); c.fillStyle = col.on;
          }
          const lift = over ? q * 2 + 4 : 0;
          const word = S.song.notes[n.n].w; if (word && m < 0.35 && H > z * 1.8 + lift + 7) { c.globalAlpha = a * (1 - m / 0.35); c.font = `500 ${clamp(w * 0.24, 13, 19)}px Figtree, sans-serif`; if (c.measureText(word).width < (w - 6) * 1.25) c.fillText(word, x, y + off - z * 0.98 - lift, w - 6); }
        }
      }
    }
    if (M > 0) S.extra.forEach((h) => { if (!shown(h)) return; if (S.rows) { const z = S.rowOf.get(h); if (z === undefined) return; line(z); } const x = sx(h.x); if (x < -40 || x > W + 40 || sy(h.y) < -40 || sy(h.y) > top + 40) return; const s = S.song.notes[h.n]; c.save(); c.translate(x, sy(h.y)); c.rotate(-0.24); c.globalAlpha = ease(M) * fade(s.t, h.n); c.beginPath(); c.ellipse(0, 0, L.headRx * sp, L.headRy * sp, 0, 0, 7); if (h.kind === 'quarter') { c.fillStyle = col.ink; c.fill(); } else { c.fillStyle = col.bg; c.fill(); c.lineWidth = Math.max(1.8, sp * 0.13); c.strokeStyle = col.ink; c.stroke(); } c.restore(); });
    c.globalAlpha = 1;
    S.pulses = S.pulses.filter((p) => now - p.t0 < 620);
  }

  // --- Klaviatur
  function keyboard(now) {
    const { key, top, kh, w } = geo, { W } = S;
    c.fillStyle = col.edge; c.fillRect(0, top, W, kh);
    const want = new Map(S.expected.map((e) => [e.m, e]));
    const paint = (k) => {
      const e = want.get(k.m), p = S.keys.get(k.m), age = p ? (now - p.t0) / 1000 : 9, down = p && (p.held || age < 0.22);
      const lit = e && S.glow > 0, base = e && (e.h === 'r' ? col.r : col.l);
      const y = top, h = k.h - (k.black ? 0 : 3) + (down ? 2 + (p.good && sparky() ? 5 * Math.exp(-age * 9) : 0) : 0), x = k.x + (k.black ? 0 : 0.75), kw = k.w - (k.black ? 0 : 1.5), r = k.black ? Math.min(7, w * 0.12) : Math.min(10, w * 0.15);
      c.fillStyle = k.black ? col.black : col.white; c.beginPath(); c.roundRect(x, y, kw, h, [0, 0, r, r]); c.fill();
      if (lit) { c.globalAlpha = S.glow; c.fillStyle = base; c.fill(); c.globalAlpha = 1; }
      if (down && !lit) { c.globalAlpha = p.held ? 0.9 : 0.9 * (1 - age / 0.22); c.fillStyle = p.good ? (p.h === 'l' ? col.l : col.r) : col.faint; c.fill(); c.globalAlpha = 1; }
      const nm = lit ? S.named.get(e.n) : germanName(k.m);
      if (lit) {
        const room = k.black ? h : h - kh * 0.6, q = Math.min(k.w * 0.34, 21, h * 0.2), both = S.help > 0 && S.fingers && e.f; let z = Math.min(k.w * (nm.length > 1 ? 0.42 : 0.6), 40, h * 0.37); c.globalAlpha = S.glow; c.fillStyle = col.on;
        // Der freie Teil einer weißen Taste liegt unter den schwarzen: Reicht er nicht für beides übereinander, stehen Name und Finger nebeneinander
        const side = both && !k.black && z * 1.55 + 2 * q > room; if (side) z = Math.min(z, room * 0.8, k.w * (nm.length > 1 ? 0.34 : 0.54));
        const foot = side ? y + h - room / 2 : y + h - z * 0.8;
        if (S.help > 0) { c.font = `700 ${z}px Figtree, sans-serif`; c.fillText(nm, k.cx - (side ? k.w * 0.2 : 0), foot + (side ? 1 : 0)); }
        if (side) { c.font = `700 ${z * 0.86}px Figtree, sans-serif`; c.fillText(e.f, k.cx + k.w * 0.24, foot + 1); }
        else if (S.fingers && e.f) { c.beginPath(); c.arc(k.cx, foot - z * 0.75 - q, q, 0, 7); c.fillStyle = col.on; c.fill(); c.fillStyle = base; c.font = `700 ${q * 1.25}px Figtree, sans-serif`; c.fillText(e.f, k.cx, foot - z * 0.75 - q + 1); }
        c.globalAlpha = 1;
      } else if (!k.black && (S.help >= 2 || k.m % 12 === 0 || (down && !p?.good)) && w > 15) { c.fillStyle = col.name; c.font = `${k.m % 12 === 0 ? 700 : 550} ${clamp(w * 0.38, w > 20 ? 12 : 10.5, 22)}px Figtree, sans-serif`; c.fillText(nm, k.cx, y + h - 19); }
    };
    for (const k of key.values()) if (!k.black) paint(k);
    for (const k of key.values()) if (k.black) paint(k);
    c.fillStyle = col.ink; c.globalAlpha = 0.1; c.fillRect(0, top, W, 3); c.globalAlpha = 1;
    whole(want);
  }

  // Das ganze Klavier mit 88 Tasten: Der helle Teil ist oben groß zu sehen, die nächsten Töne leuchten
  function whole(want) {
    const { first: lo, final: hi, kh, top, strip } = geo, { W } = S, y = top + kh, gap = strip > 20 ? 7 : 4, h = strip - gap - 1, w = (W - 12) / 52;
    c.fillStyle = col.bg; c.fillRect(0, y, W, strip); let i = 0; const black = [];
    const tint = (m) => { const e = want.get(m); return e && S.glow > 0 ? (e.h === 'r' ? col.r : col.l) : null; };
    for (let m = 21; m <= 108; m++) {
      if (isBlack(m)) { black.push([m, 6 + i * w]); continue; }
      const on = m >= lo && m <= hi, t = tint(m); c.fillStyle = on ? col.edge : col.mute; c.globalAlpha = on ? 1 : 0.2; c.fillRect(6 + i * w, y + gap, w - 0.8, h); if (on) { c.fillStyle = col.white; c.fillRect(6 + i * w + 0.5, y + gap + 0.5, w - 1.8, h - 1); }
      if (t) { c.globalAlpha = S.glow; c.fillStyle = t; c.fillRect(6 + i * w, y + gap, w - 0.8, h); } i++;
    }
    for (const [m, x] of black) { const t = tint(m); c.globalAlpha = m >= lo && m <= hi ? 1 : 0.4; c.fillStyle = m >= lo && m <= hi ? col.black : col.mute; c.fillRect(x - w * 0.3 - 0.4, y + gap, w * 0.6, h * 0.6); if (t) { c.globalAlpha = S.glow; c.fillStyle = t; c.fillRect(x - w * 0.3 - 0.4, y + gap, w * 0.6, h * 0.6); } }
    c.globalAlpha = 1;
  }

  // --- Berührung der Tasten
  const touches = new Map();
  function hit(e) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (y < geo.top) return null;
    let w = null; for (const k of geo.key.values()) if (x >= k.x && x < k.x + k.w && y < geo.top + k.h) { if (k.black) return k.m; w = k.m; } return w;
  }
  const downKey = (e) => { if (!S.song) return; const m = hit(e); if (m === null) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} touches.set(e.pointerId, m); onKey(m, true); };
  const upKey = (e) => { const m = touches.get(e.pointerId); if (m === undefined) return; touches.delete(e.pointerId); onKey(m, false); };
  canvas.addEventListener('pointerdown', downKey); canvas.addEventListener('pointerup', upKey); canvas.addEventListener('pointercancel', upKey);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const mq = matchMedia('(prefers-color-scheme: dark)'), mo = new MutationObserver(theme); mq.addEventListener('change', theme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  theme(); resize();

  return {
    setSong, draw, resize,
    // Beim Vorspielen gilt als „jetzt“, was gerade klingt
    sounding(pos) { return S.tones.filter((n) => active(n.h) && inside(n.t) && n.t <= pos + 0.03 && pos < n.t + Math.max(0.2, n.d - 0.06)); },
    setView(v, animate = true) { if (v === S.view && !S.morphT0) { S.morph = v === 'score' ? 1 : 0; return; } S.view = v; if (animate) { S.morphFrom = S.morph; S.morphT0 = performance.now(); } else { S.morph = v === 'score' ? 1 : 0; S.morphT0 = 0; } },
    // Kette im Spielmodus: nur dieser Ausschnitt ist gerade gemeint
    setSpan(a, b) { S.span = a === undefined ? null : [a, b]; forget(); },
    setSection(from, to) { S.span = null; S.from = from; S.to = to; S.lastT = Math.max(from, ...S.tones.filter((n) => inside(n.t)).map((n) => n.t)); forget(); const cam = S.cam; measure(); if (!S.rows) S.cam = cam; },
    setHands(h) { if (S.hands === h) return; S.hands = h; const cam = S.cam; measure(); if (!S.rows) S.cam = cam; }, setHelp(h) { S.help = h; }, setGlow(g) { S.glow = g; }, setFingers(v) { S.fingers = v; },
    // Am Klavier dient die Klaviatur nur zur Orientierung: im Handy-Querformat wird sie schmal und die Noten werden größer
    setSlim(v) { if (S.slim === v) return; S.slim = v; if (S.H < 420) { const cam = S.cam; measure(); if (!S.rows) S.cam = cam; } },
    setPos(t) { S.pos = t; }, setExpected(e) { S.expected = e; }, mark(n, how) { S.marks.set(n, how); },
    pulse(n) { const x = S.song.notes[n]; const t0 = performance.now(); S.pulses.push({ n, m: x.m, h: x.h, t0 }); hits.set(n, t0); const k = geo.key?.get(x.m); if (k && S.morph === 0 && sparky()) sparks.strike(k, x.h, geo.top, clamp(x.d / 1.25, 0.4, 1)); },
    setSparks(v) { S.sparks = v; }, sparks,
    key(m, { held = false, good = true, h = 'r' } = {}) { S.keys.set(m, { t0: performance.now(), held, good, h }); },
    keyUp(m) { const k = S.keys.get(m); if (k) { k.held = false; k.t0 = performance.now(); } },
    get view() { return S.view; }, get keyTop() { return geo.top; }, state: S, geo: () => geo,
    destroy() { ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', theme); },
  };
}

// Titelbild eines Liedes: seine eigene Melodie als ruhige Linie aus Tönen (SVG-Text)
export function melodyArt(preview, { w = 280, h = 150, pad = 22, t0, t1 } = {}) {
  if (!preview?.length) return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"></svg>`;
  const a = t0 ?? preview[0][0], b = t1 ?? Math.max(...preview.map((n) => n[0] + n[1])), ms = preview.map((n) => n[2]);
  const lo = Math.min(...ms), hi = Math.max(...ms), span = Math.max(hi - lo, 7), mid = (hi + lo) / 2, th = Math.min(11, (h - 2 * pad) / span * 1.5);
  const X = (t) => pad + (t - a) / (b - a) * (w - 2 * pad), Y = (m) => h / 2 - (m - mid) / span * (h - 2 * pad - th);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${preview.map(([t, d, m]) => `<rect x="${X(t).toFixed(1)}" y="${(Y(m) - th / 2).toFixed(1)}" width="${Math.max(th, X(t + d) - X(t) - 3).toFixed(1)}" height="${th.toFixed(1)}" rx="${(th / 2).toFixed(1)}"/>`).join('')}</svg>`;
}
