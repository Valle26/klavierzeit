// Der Effekt beim getroffenen Ton: ein kurzes Aufploppen (Ringe, Tropfen), dann weiche Schweife, solange der Ton klingt.
// Rechnet in Sekunden und Bildpunkten; y zählt von der Oberkante der Klaviatur nach oben.
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), out = (q) => 1 - (1 - q) ** 3, MOST = 140;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };

export function createSparks() {
  let rings = [], drops = [], trails = [], dust = [], owe = 0, T = 0;
  const live = (a) => a.filter((p) => T - p.t < p.life);
  function trail(k, h, top, s = 1) {
    const side = Math.random() < 0.5 ? -1 : 1;
    trails.push({ x: k.cx + side * rnd(0.1, 0.42) * k.w, t: T, life: rnd(1.3, 2.1), amp: rnd(0.3, 0.62) * Math.min(k.w, 64), f: rnd(3.5, 6.5), ph: rnd(0, TAU), dir: side * rnd(0.3, 1.25) * Math.min(k.w, 70), up: rnd(0.34, 0.7) * Math.min(top, 620) * s, w: rnd(3, 8) * Math.min(1, k.w / 36), h });
  }
  function ribbon(c, p, top, col) {
    const q = (T - p.t) / p.life, hd = out(Math.min(1, q * 1.5)), tl = 0.93 * Math.max(0, (q - 0.3) / 0.7) ** 1.5, N = 22, P = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, u = tl + (hd - tl) * s;
      P.push([p.x + p.dir * u ** 1.4 + (Math.sin(p.ph + u * p.f - q * 2.2) - Math.sin(p.ph - q * 2.2) * (1 - u)) * p.amp * u ** 0.7, top - u * p.up, p.w * (Math.sin(Math.PI * (s ** 0.7 * 0.96 + 0.02)) * 0.85 + 0.08) * (1 - q * 0.4)]);
    }
    const a = (1 - q) ** 1.4;
    for (const [f, b] of [[3.2, 0.07], [2, 0.1], [1.1, 0.17], [0.45, 0.38]]) {
      c.fillStyle = rgba(col[p.h], a * b); c.beginPath(); P.forEach(([x, y, w], i) => (i ? c.lineTo(x - w * f, y) : c.moveTo(x - w * f, y)));
      for (let i = N; i >= 0; i--) c.lineTo(P[i][0] + P[i][2] * f, P[i][1]); c.fill();
    }
  }
  return {
    clear() { rings = []; drops = []; trails = []; dust = []; },
    get count() { return rings.length + drops.length + trails.length + dust.length; },
    // `power` 0 bis 1: kurze Töne ziehen weniger und kürzere Schweife, damit schnelle Folgen lesbar bleiben
    strike(k, h, top, power = 1) {
      const w = Math.max(26, Math.min(k.w, 80));
      rings.push({ x: k.cx, w, h, t: T, life: 0.6 }, { x: k.cx, w, h, t: T + 0.09, life: 0.6 });
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + 0.76 * (i + Math.random() * 0.6) / 9), v = rnd(170, 380); drops.push({ x: k.cx + Math.cos(a) * k.w * 0.35, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.05, r: rnd(2.5, 6.5), t: T, life: rnd(0.5, 0.85), h }); }
      for (let i = 0; i < Math.round(7 * power); i++) { trail(k, h, top, 0.4 + 0.6 * power); dust.push({ x: k.cx + rnd(-0.5, 0.5) * k.w, vx: rnd(-14, 14), vy: rnd(40, 130), r: rnd(1, 2.6), t: T + rnd(0, 0.25), life: rnd(0.9, 1.7), ph: rnd(0, TAU), h }); }
    },
    // `sounding`: Tasten, deren Ton gerade weiterklingt; sie ziehen Schweife nach
    step(dt, sounding, top) {
      T += Math.min(dt, 0.05); owe = sounding.length ? owe + Math.min(dt, 0.05) : 0;
      while (owe > 0.075) { owe -= 0.075; for (const [k, h] of sounding) if (Math.random() < 0.55) trail(k, h, top, 0.8); }
      rings = live(rings); drops = live(drops); dust = live(dust); trails = live(trails).slice(-MOST);
    },
    glow(c, k, h, top, age, left, col, a = 1) {
      const r = Math.min(k.w, 80) * 1.25, g = c.createRadialGradient(k.cx, top, 0, k.cx, top, r), e = (0.3 + 0.35 * Math.exp(-age * 3)) * Math.min(1, left * 3) * a;
      g.addColorStop(0, rgba(col[h], e)); g.addColorStop(1, rgba(col[h], 0)); c.fillStyle = g; c.fillRect(k.cx - r, top - r, r * 2, r);
    },
    draw(c, top, col, a = 1) {
      c.globalAlpha = a; trails.forEach((p) => ribbon(c, p, top, col));
      for (const p of dust) { const s = T - p.t, q = s / p.life; if (q < 0) continue; c.fillStyle = rgba(col[p.h], (1 - q) * 0.75); c.beginPath(); c.arc(p.x + p.vx * s + Math.sin(p.ph + s * 3) * 6, top - p.vy * s * (1 - q * 0.35), p.r * (1 - q * 0.5), 0, TAU); c.fill(); }
      for (const p of rings) { const q = (T - p.t) / p.life; if (q < 0) continue; c.strokeStyle = rgba(col[p.h], (1 - q) ** 1.5 * 0.9); c.lineWidth = 5 * (1 - q) + 0.5; c.beginPath(); c.arc(p.x, top, p.w * (0.45 + out(q) * 1.15), Math.PI, TAU); c.stroke(); }
      for (const p of drops) { const s = T - p.t, q = s / p.life; c.fillStyle = rgba(col[p.h], Math.min(1, (1 - q) * 1.8)); c.beginPath(); c.arc(p.x + p.vx * s, top + p.vy * s + 260 * s * s, p.r * (1 - q) ** 0.6, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    },
    // Der Balken löst sich unten in Farbe auf
    melt(c, top, z, color, y) { const g = c.createLinearGradient(0, top - z - y, 0, top - y); g.addColorStop(0, rgba(color, 1)); g.addColorStop(0.55, rgba(color, 0.55)); g.addColorStop(1, rgba(color, 0.04)); return g; },
  };
}
