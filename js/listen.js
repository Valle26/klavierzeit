// Mikrofon-Erkennung: hört, ob erwartete Klaviertöne NEU angeschlagen wurden.
//
//   Mikrofon → Resampler (16 kHz) → drei Spektren mit kurzem Nachlauf → Tonraster (Dritteltöne, folgt der Stimmung
//   des Klaviers) → kleines neuronales Netz (für jede Taste: „eben angeschlagen?“) → Entscheidung mit Notenwissen.
//
// `Detector` ist reine Mathematik ohne Web Audio (in Node testbar), `createListener` hängt ihn ans Mikrofon.
// Diese Datei dient zugleich als AudioWorklet-Modul (siehe ganz unten).

const SR = 16000, HOP = 256, HOP_MS = (HOP / SR) * 1000;
const SIZES = [4096, 2048, 1024];                 // Fensterlängen: Bässe brauchen lange, Einsätze kurze
const LO = 24, PER = 3, BINS = 283;               // Tonraster: ab MIDI 24, 3 Stufen je Halbton
const NOTE0 = 28, NOTES = 73;                     // beurteilte Tasten: E1..E7
const LAGS = [0, 1, 2, 4, 7, 11];                 // Rückblick in Hops à 16 ms
const PLANES = SIZES.length, KEEP = 16;

// ---------- reelle FFT über komplexe FFT halber Länge ----------
class RFFT {
  constructor(n) {
    this.n = n; const h = (this.h = n >> 1);
    this.re = new Float32Array(h); this.im = new Float32Array(h);
    this.cos = new Float32Array(h); this.sin = new Float32Array(h);
    for (let i = 0; i < h; i++) { this.cos[i] = Math.cos((2 * Math.PI * i) / n); this.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    this.rev = new Uint16Array(h); const bits = Math.log2(h);
    for (let i = 0; i < h; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
  }
  // x: bereits gefensterte Werte; out: Leistung je Linie (n/2)
  power(x, out) {
    const { h, re, im, cos, sin, rev } = this;
    for (let i = 0; i < h; i++) { const j = rev[i]; re[j] = x[2 * i]; im[j] = x[2 * i + 1]; }
    for (let len = 2; len <= h; len <<= 1) {
      const half = len >> 1, step = (h / len) * 2;
      for (let i = 0; i < h; i += len) for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half, c = cos[k], s = sin[k];
        const xr = re[b] * c + im[b] * s, xi = im[b] * c - re[b] * s;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    out[0] = 0;
    for (let k = 1; k < h; k++) {
      const j = h - k, er = 0.5 * (re[k] + re[j]), ei = 0.5 * (im[k] - im[j]), or = 0.5 * (im[k] + im[j]), oi = 0.5 * (re[j] - re[k]);
      const xr = er + cos[k] * or + sin[k] * oi, xi = ei + cos[k] * oi - sin[k] * or;
      out[k] = xr * xr + xi * xi;
    }
  }
}

// ---------- beliebige Abtastrate → 16 kHz (gefensterter Sinc) ----------
class Resampler {
  constructor(from) {
    this.step = from / SR; this.pos = 0; this.pass = Math.abs(this.step - 1) < 1e-6;
    const cut = Math.min(1, 1 / this.step) * 0.94, half = (this.half = Math.ceil(12 * Math.max(1, this.step)));
    this.res = 64; const n = 2 * half * this.res + 2; this.tab = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i / this.res - half, u = x / half, w = Math.abs(u) >= 1 ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u);
      this.tab[i] = w * cut * (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x * cut) / (Math.PI * x * cut));
    }
    this.buf = new Float32Array(2 * half + 8192); this.len = 2 * half; this.pos = half;
  }
  run(x, emit) {
    if (this.pass) { for (let i = 0; i < x.length; i++) emit(x[i]); return; }
    const { half, tab, res, step } = this;
    for (let o = 0; o < x.length; o += 4096) {
      const part = x.subarray(o, o + 4096); this.buf.set(part, this.len); this.len += part.length;
      const b = this.buf;
      while (this.pos + half < this.len) {
        const c = Math.floor(this.pos), fr = this.pos - c, i0 = c - half + 1; let s = 0, p = (1 - fr) * res;
        for (let i = i0; i < i0 + 2 * half; i++, p += res) { const q = p | 0, f = p - q; s += b[i] * (tab[q] + f * (tab[q + 1] - tab[q])); }
        emit(s); this.pos += step;
      }
      const cutAt = Math.floor(this.pos) - half; b.copyWithin(0, cutAt, this.len); this.len -= cutAt; this.pos -= cutAt;
    }
  }
}

// ---------- Vorstufe: Klang → Tonraster-Pegel je Hop, Stimmung, Lautheit ----------
export class Front {
  constructor(sampleRate = 48000) {
    this.res = new Resampler(sampleRate);
    this.ring = new Float32Array(8192); this.w = 0; this.fill = 0; this.count = 0;
    this.fft = SIZES.map((n) => new RFFT(n));
    // Fenster fällt zum neuesten Rand schnell ab: neue Töne zählen früh, die Trennschärfe bleibt
    this.win = SIZES.map((n) => { const w = new Float32Array(n), r = n >> 2, a = n - r; let s = 0; for (let i = 0; i < n; i++) { w[i] = i < a ? 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / a) : 0.5 + 0.5 * Math.cos((Math.PI * (i - a + 0.5)) / r); s += w[i]; } for (let i = 0; i < n; i++) w[i] *= 2 / s; return w; });
    this.tmp = SIZES.map((n) => new Float32Array(n)); this.pow = SIZES.map((n) => new Float32Array(n >> 1));
    this.hist = Array.from({ length: KEEP }, () => new Float32Array(PLANES * BINS).fill(-110)); this.h = 0;
    this.peak = -110; this.ref = -60; this.floor = -75; this.level = -110; this.lowRun = 0;
    this.cents = 0; this.gridCents = 0; this.tx = 6; this.ty = 0; this.side = 0; this.want = null; this.onHop = null;
    this.grid(0); this._emit = (v) => { this.ring[this.w] = v; this.w = (this.w + 1) & 8191; if (++this.fill === HOP) { this.fill = 0; this.hop(); } };
  }
  push(x) { this.res.run(x, this._emit); }
  grid(cents) {
    this.gridCents = cents;
    this.map = SIZES.map((n) => {
      const df = SR / n, start = new Uint16Array(BINS + 1), idx = [], wt = [];
      for (let b = 0; b < BINS; b++) {
        start[b] = idx.length;
        const fc = 440 * 2 ** ((LO + b / PER - 69 + cents / 100) / 12) / df, hw = Math.max(1, fc * 0.0194);
        let s = 0; const from = idx.length;
        for (let k = Math.max(1, Math.ceil(fc - hw)); k <= Math.min(n / 2 - 1, Math.floor(fc + hw)); k++) { const w = 1 - Math.abs(k - fc) / hw; if (w > 1e-3) { idx.push(k); wt.push(w); s += w; } }
        for (let i = from; i < wt.length; i++) wt[i] /= s;
      }
      start[BINS] = idx.length;
      return { start, idx: Uint16Array.from(idx), wt: Float32Array.from(wt) };
    });
  }
  hop() {
    this.count++;
    const cur = this.hist[(this.h = (this.h + 1) % KEEP)]; let top = -110;
    for (let p = 0; p < PLANES; p++) {
      const n = SIZES[p], t = this.tmp[p], w = this.win[p], r = this.ring; let i0 = (this.w - n + 8192) & 8191;
      for (let i = 0; i < n; i++, i0 = (i0 + 1) & 8191) t[i] = r[i0] * w[i];
      const P = this.pow[p]; this.fft[p].power(t, P);
      const { start, idx, wt } = this.map[p], o = p * BINS;
      for (let b = 0; b < BINS; b++) { let s = 1e-11; for (let i = start[b]; i < start[b + 1]; i++) s += P[idx[i]] * wt[i]; const d = 4.342944819 * Math.log(s); cur[o + b] = d; if (p === 1 && d > top) top = d; }
    }
    this.level = top;
    // Bezugspegel: folgt sofort nach oben, langsam (10 dB/s) nach unten; Grundrauschen aus den leisesten Momenten
    this.peak = Math.max(top, this.peak - 0.16);
    if (top < this.floor) this.floor += (top - this.floor) * 0.2; else this.floor += Math.min(0.02, (top - this.floor) * 0.002);
    this.ref = Math.max(this.peak, Math.min(this.floor, -45) + 24, -72);
    this.tune(this.pow[0]);
    if (this.onHop) this.onHop(this);
  }
  // Stimmung: gewichteter Kreismittelwert der Abweichung klarer Teiltöne vom Halbtonraster
  tune(P) {
    if (this.level < this.ref - 25) return;
    const df = SR / SIZES[0]; let max = 0; const k0 = Math.ceil(190 / df), k1 = Math.floor(1300 / df);
    for (let k = k0; k < k1; k++) if (P[k] > max) max = P[k];
    if (max < 1e-8) return;
    let x = 0, y = 0, side = 0;
    for (let k = k0; k < k1; k++) {
      const v = P[k]; if (v < max * 0.01 || v < P[k - 1] || v < P[k + 1] || v < 4 * P[k - 3] || v < 4 * P[k + 3]) continue;
      const a = Math.log(P[k - 1] + 1e-15), b = Math.log(v), c = Math.log(P[k + 1] + 1e-15), f = (k + (0.5 * (a - c)) / (a - 2 * b + c)) * df;
      const dev = 1200 * Math.log2(f / 440), ph = (2 * Math.PI * dev) / 100, w = Math.sqrt(v / max); x += w * Math.cos(ph); y += w * Math.sin(ph);
      // Bei fast einem halben Halbton ist unklar, ob zu hoch oder zu tief: die erwarteten Töne entscheiden
      if (this.want) for (const m of this.want) for (let h = 1; h <= 3; h++) { const e = dev - 100 * (m - 69) - 1200 * Math.log2(h); if (Math.abs(e) < 65) side += w * Math.sign(e); }
    }
    this.side = this.side * 0.99 + side;
    const n = Math.hypot(x, y); if (n < 0.3) return;
    const keep = 0.995, g = 0.3 / Math.max(1, n); // Zeitkonstante rund 3 s klingender Töne, mit Vorliebe für 0
    this.tx = this.tx * keep + x * g + 0.03 * 0.2; this.ty = this.ty * keep + y * g;
    let c = (Math.atan2(this.ty, this.tx) * 100) / (2 * Math.PI); const d = c - this.cents; if (d > 50) c -= 100; else if (d < -50) c += 100;
    if (Math.abs(c) > 34 && Math.abs(this.side) > 6 && Math.sign(c) !== Math.sign(this.side)) c -= 100 * Math.sign(c);
    this.cents = Math.max(-50, Math.min(50, c));
    if (Math.abs(this.cents - this.gridCents) > 4) this.grid(this.cents);
  }
}

// ---------- Netz: 10.000 Gewichte, je Hop rund eine Million Rechenschritte ----------
const HARM = [1 / 3, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10], NEAR = [-24, -19, -12, -7, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 7, 12, 19, 24];
const CONV = 12, H1 = 32, H2 = 8, H3 = 24, TAPS = 7, INS = LAGS.length * PLANES;
const stiff = (m) => Math.exp(m > 48 ? -9 + 0.088 * (m - 48) : -9 - 0.03 * (m - 48));
export const harmonicBin = (m, h) => { const s = h > 1 ? h * Math.sqrt((1 + stiff(m) * h * h) / (1 + stiff(m))) : h, b = Math.round((m - LO + 12 * Math.log2(s)) * PER); return b >= 0 && b < BINS ? b : BINS; };
const SHAPES = { cw: CONV * INS * TAPS, cb: CONV, w1: (HARM.length * CONV + 8) * H1, b1: H1, w2: H1 * H2, b2: H2, w3: NEAR.length * H2 * H3, b3: H3, w4: H3, b4: 1 };

export class Net {
  constructor(model = MODEL) {
    const raw = atob(model), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const dv = new DataView(bytes.buffer); let o = 0; const w = {};
    for (const k in SHAPES) { const s = dv.getFloat32(o, true); o += 4; const a = (w[k] = new Float32Array(SHAPES[k])); for (let i = 0; i < a.length; i++, o += 2) a[i] = dv.getInt16(o, true) * s; }
    this.w = w; const inW = HARM.length * CONV + 8;
    this.idx = new Int32Array(NOTES * HARM.length); for (let n = 0; n < NOTES; n++) HARM.forEach((h, j) => { this.idx[n * HARM.length + j] = harmonicBin(NOTE0 + n, h); });
    this.reg = new Float32Array(NOTES * 8); for (let n = 0; n < NOTES; n++) for (let j = 0; j < 8; j++) this.reg[n * 8 + j] = Math.exp(-0.5 * (((n / (NOTES - 1)) * 7 - j) / 0.8) ** 2);
    this.x = Array.from({ length: INS }, () => new Float32Array(BINS + TAPS - 1)); this.c = new Float32Array((BINS + 1) * CONV); this.line = new Float32Array(BINS);
    this.a = new Float32Array((NOTES + 48) * H2); this.in1 = new Float32Array(inW); this.h1 = new Float32Array(H1); this.h3 = new Float32Array(H3); this.p = new Float32Array(NOTES);
  }
  run(front) {
    const { w, x, c, line, a, in1, h1, p, idx, reg } = this, { hist, h, ref } = front, pad = (TAPS - 1) / 2;
    for (let l = 0; l < LAGS.length; l++) { const f = hist[(h - LAGS[l] + KEEP) % KEEP]; for (let q = 0; q < PLANES; q++) { const t = x[l * PLANES + q], o = q * BINS; for (let b = 0; b < BINS; b++) { const v = (f[o + b] - ref) / 70 + 1; t[b + pad] = v < 0 ? 0 : v > 1.15 ? 1.15 : v; } } }
    for (let k = 0; k < CONV; k++) {
      line.fill(w.cb[k]);
      for (let i = 0; i < INS; i++) { const t = x[i], o = (k * INS + i) * TAPS, W = w.cw, a0 = W[o], a1 = W[o + 1], a2 = W[o + 2], a3 = W[o + 3], a4 = W[o + 4], a5 = W[o + 5], a6 = W[o + 6]; for (let b = 0; b < BINS; b++) line[b] += a0 * t[b] + a1 * t[b + 1] + a2 * t[b + 2] + a3 * t[b + 3] + a4 * t[b + 4] + a5 * t[b + 5] + a6 * t[b + 6]; }
      for (let b = 0; b < BINS; b++) c[b * CONV + k] = line[b] > 0 ? line[b] : 0;
    }
    // Die meisten Zwischenwerte sind 0 (ReLU): spaltenweise rechnen und Nullen überspringen
    const nh = HARM.length, inW = in1.length, w1 = w.w1, w3 = w.w3, h3 = this.h3;
    for (let n = 0; n < NOTES; n++) {
      for (let j = 0, o = 0; j < nh; j++) { const s = idx[n * nh + j] * CONV; for (let k = 0; k < CONV; k++) in1[o++] = c[s + k]; }
      for (let j = 0; j < 8; j++) in1[nh * CONV + j] = reg[n * 8 + j];
      h1.set(w.b1);
      for (let i = 0; i < inW; i++) { const v = in1[i]; if (v === 0) continue; const o = i * H1; for (let j = 0; j < H1; j += 4) { h1[j] += v * w1[o + j]; h1[j + 1] += v * w1[o + j + 1]; h1[j + 2] += v * w1[o + j + 2]; h1[j + 3] += v * w1[o + j + 3]; } }
      const q = (n + 24) * H2; for (let j = 0; j < H2; j++) a[q + j] = w.b2[j];
      for (let i = 0; i < H1; i++) { const v = h1[i]; if (v > 0) for (let j = 0; j < H2; j++) a[q + j] += v * w.w2[i * H2 + j]; }
      for (let j = 0; j < H2; j++) if (a[q + j] < 0) a[q + j] = 0;
    }
    for (let n = 0; n < NOTES; n++) {
      h3.set(w.b3);
      for (let j = 0; j < NEAR.length; j++) { const s = (n + 24 + NEAR[j]) * H2; for (let k = 0; k < H2; k++) { const v = a[s + k]; if (v === 0) continue; const o = (j * H2 + k) * H3; for (let i = 0; i < H3; i += 4) { h3[i] += v * w3[o + i]; h3[i + 1] += v * w3[o + i + 1]; h3[i + 2] += v * w3[o + i + 2]; h3[i + 3] += v * w3[o + i + 3]; } } }
      let z = w.b4[0]; for (let j = 0; j < H3; j++) if (h3[j] > 0) z += h3[j] * w.w4[j];
      p[n] = 1 / (1 + Math.exp(-z));
    }
    return p;
  }
}

// ---------- Entscheidung ----------
export const TUNING = { expect: 0.5, sure: 0.85, wrong: 0.985, still: 0.85, rearm: 0.3, lock: 90, back: 320, tail: 260, quiet: 7, mate: 0.2, mate8: 0.05, mateWait: 48, mateTime: 420, mateStill: 0.5, mateSure: 0.8, octave: 0.9, ease: 0.2, easeFrom: 1800, easeTime: 2500 };
const RELATED = new Set([12, 19, 24, 28, 31, 36, -12, -24, 7, -7, 5, -5, 1, -1]);

// process(samples, tMs): tMs = Uhrzeit des letzten Samples. Liefert [{m, conf, t, expected}], t = geschätzter Anschlag.
export class Detector {
  constructor({ sampleRate = 48000, model, tuning = {} } = {}) {
    this.front = new Front(sampleRate); this.net = new Net(model); this.rate = sampleRate; this.o = { ...TUNING, ...tuning };
    this.expected = new Set(); this.masked = new Map(); this.time = 0; this.events = []; this.base = null; this.from = 0;
    this.p = this.net.p; const z = () => new Float64Array(NOTES);
    this.fired = z().fill(-1e9); this.armed = new Uint8Array(NOTES).fill(1); this.best = new Float32Array(NOTES); this.bestAt = z().fill(-1e9); this.right = z().fill(-1e9); this.chord = new Set(); this.asked = 0; this.mateAt = -1e9; this.mates = []; this.freeAt = -1e9; this.peak = new Float32Array(NOTES); this.peakAt = z().fill(-1e9); this.last = Array.from({ length: 4 }, () => new Float32Array(NOTES)); this.run = new Uint8Array(NOTES); this.wait = [];
    this.front.onHop = () => this.hop();
  }
  get cents() { return this.front.cents; }
  get level() { const { level, floor } = this.front; return Math.max(0, Math.min(1, (level - Math.max(floor + 6, -78)) / 50)); }
  // chord: die Töne, die JETZT zusammen dran sind (list enthält auch schon die nächsten). Wird der Akkord nur kleiner, ist es noch derselbe Griff
  setExpected(list, chord = list) {
    this.expected = new Set(list); if (!chord.every((m) => this.chord.has(m))) { this.mateAt = -1e9; this.mates = []; this.asked = this.time; } this.chord = new Set(chord); this.hint();
  }
  hint() { const w = new Set(this.expected); for (let n = 0; n < NOTES; n++) if (this.right[n] > this.time - 1200) w.add(NOTE0 + n); this.front.want = w; }
  setMasked(list) { for (const [m, end] of this.masked) if (end === Infinity) this.masked.set(m, this.time + this.o.tail); for (const m of list) this.masked.set(m, Infinity); }
  process(samples, tMs) {
    this.base = tMs === undefined ? null : tMs - (samples.length / this.rate) * 1000; this.from = this.time; this.events = [];
    this.front.push(samples); return this.events;
  }
  // Anschlagszeit: stärkster Anstieg der Teiltöne dieser Taste im kurzen Fenster
  onset(n) {
    const f = this.front, o = (PLANES - 1) * BINS, idx = this.net.idx, nh = HARM.length; let best = -1, at = 5;
    for (let k = 1; k < 13; k++) {
      const a = f.hist[(f.h - k + KEEP) % KEEP], b = f.hist[(f.h - k - 2 + 2 * KEEP) % KEEP]; let s = 0;
      for (const j of [2, 4, 5, 6, 7]) { const i = idx[n * nh + j]; if (i < BINS) s += Math.max(0, Math.max(a[o + i], f.ref - 45) - Math.max(b[o + i], f.ref - 45)); }
      if (s > best) { best = s; at = k; }
    }
    return this.time - at * HOP_MS - 22;
  }
  // Klavierteiltöne stehen still, Stimmen gleiten: Anteil der letzten Hops, in denen die Teiltöne genau auf der Taste liegen
  still(n) {
    const f = this.front, idx = this.net.idx; let ok = 0, all = 0;
    for (let k = 0; k < 4; k++) { const a = f.hist[(f.h - k + KEEP) % KEEP]; for (let j = 2; j < 7; j++) { if (j === 3) continue; const c = idx[n * HARM.length + j]; if (c < 3 || c > BINS - 4) continue; let at = 0, v = -200; for (let i = -3; i <= 3; i++) if (a[BINS + c + i] > v) { v = a[BINS + c + i]; at = i; } if (v < f.ref - 40) continue; all++; if (at >= -1 && at <= 1) ok++; } }
    return all ? ok / all : 0;
  }
  emit(n, conf, expected) {
    const t = Math.max(this.onset(n), this.fired[n] + 60); this.fired[n] = this.time; this.armed[n] = 0; this.best[n] = 0; if (!expected && this.time - this.freeAt > 300) this.freeAt = this.time; if (expected) this.right[n] = this.time;
    if (this.chord.delete(NOTE0 + n)) { if (!this.mates.length) this.mateAt = this.time; this.mates.push(NOTE0 + n); }
    this.events.push({ m: NOTE0 + n, conf, expected, t: this.base === null ? t : this.base + (t - this.from), at: this.time });
  }
  hop() {
    this.time += HOP_MS; const { o, p, time, front } = this;
    for (const [m, end] of this.masked) if (time > end) this.masked.delete(m);
    if (front.count < 6 || front.level < front.floor + o.quiet || front.level < -80) p.fill(0); else this.net.run(front);
    // Wartet die App schon länger auf einen Ton, hört sie dort allmählich genauer hin: Dann genügt eine schwächere Spur
    const soft = o.expect - o.ease * Math.max(0, Math.min(1, (time - this.asked - o.easeFrom) / o.easeTime));
    for (let n = 0; n < NOTES; n++) {
      const v = p[n], m = NOTE0 + n, aim = this.chord.has(m) ? soft : o.expect;
      if (!this.armed[n] && time - this.fired[n] > o.lock && v < o.rearm) this.armed[n] = 1;
      if (this.masked.has(m)) { this.last[front.count & 3][n] = v; this.best[n] = 0; this.run[n] = 0; if (v > o.expect) { this.fired[n] = time; this.armed[n] = 0; } continue; }
      if (time - this.bestAt[n] > o.back) this.best[n] = 0;
      // sicher: sofort; sonst muss die Vermutung vier Hops lang tragen (Sprache und Nebengeräusche flackern nur kurz auf)
      const old = this.last[front.count & 3], q = v >= o.sure ? v : (v + this.last[0][n] + this.last[1][n] + this.last[2][n] + this.last[3][n] - old[n]) / 4 >= aim ? v : 0; old[n] = v;
      if (this.armed[n] && q > this.best[n]) { this.best[n] = q; this.bestAt[n] = time; }
      if (v > this.peak[n] || time - this.peakAt[n] > o.back) { this.peak[n] = v; this.peakAt[n] = time; }
      this.run[n] = v > o.wrong ? Math.min(9, this.run[n] + 1) : 0;
      if (!this.armed[n]) continue;
      if (this.expected.has(m)) {
        let need = aim; for (const k of this.masked.keys()) if (RELATED.has(m - k) && p[k - NOTE0] > 0.2) need = 0.8;
        // Klingt gerade deutlich eine nicht verlangte Oktave daneben, muss der verlangte Ton selbst deutlich sein
        if (need < o.octave) for (const k of [n - 12, n + 12]) if (k >= 0 && k < NOTES && !this.expected.has(NOTE0 + k) && time - this.right[k] > 700 && this.peak[k] > 0.8 && time - this.peakAt[k] < 160) need = o.octave;
        if (this.best[n] >= need) this.emit(n, this.best[n], true);
        // Ein Ton des Akkords ist da: Der andere wird leicht von ihm verdeckt (besonders die Oktave), deshalb reicht jetzt eine schwächere Spur
        else if (need === aim && this.chord.has(m) && time - this.mateAt >= o.mateWait && time - this.mateAt < o.mateTime && this.peakAt[n] > this.mateAt - 120
          && this.peak[n] >= (this.mates.some((k) => (m - k) % 12 === 0 || Math.abs(m - k) === 19) ? o.mate8 : o.mate)) this.emit(n, this.peak[n], true);
      } else if (this.run[n] === 3 || (time - this.freeAt < 240 && this.peak[n] >= o.mateSure && this.peakAt[n] > this.freeAt - 150 && this.peakAt[n] > this.fired[n] + o.lock && !this.wait.some((w) => w.n === n))) this.wait.push({ n, at: time, v: this.peak[n] });
    }
    // Andere Tasten erst melden, wenn sie nicht als Oberton oder Stimme erklärbar sind. Mehrere zugleich stützen sich gegenseitig:
    // Ihre Teiltöne schweben gegeneinander und stehen deshalb nicht so still wie die eines einzelnen Tons
    if (this.wait.length) this.wait = this.wait.sort((a, b) => a.at - b.at).filter((w) => {
      if (time - w.at < 48) return true;
      const m = NOTE0 + w.n; if (!this.armed[w.n] || this.masked.has(m) || this.expected.has(m)) return false;
      w.still ??= this.still(w.n); let mate = false;
      for (let k = 0; k < NOTES; k++) if (k !== w.n && time - this.fired[k] < 300) { if (this.masked.has(NOTE0 + k) && RELATED.has(w.n - k)) return false; mate = true; }
      if (w.still >= (mate ? o.mateStill : o.still)) { this.emit(w.n, w.v, false); return false; }
      return time - w.at < 160;
    });
  }
}

// ---------- Mikrofon ----------
const TAP = 'klavier-ohr';
if (typeof registerProcessor === 'function' && typeof AudioWorkletProcessor === 'function') { // diese Datei selbst als Worklet-Modul geladen
  registerProcessor(TAP, class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(512); this.n = 0; } process(i) { const x = i[0][0]; if (x) for (let k = 0; k < x.length; k++) { this.b[this.n++] = x[k]; if (this.n === 512) { this.port.postMessage(this.b); this.n = 0; } } return true; } });
}
const worklet = `registerProcessor('${TAP}', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(512); this.n = 0; } process(i) { const x = i[0][0]; if (x) { for (let k = 0; k < x.length; k++) { this.b[this.n++] = x[k]; if (this.n === 512) { this.port.postMessage(this.b); this.n = 0; } } } return true; } });`;

// Zustände: "off", "asking", "on", "denied" (Erlaubnis fehlt), "unavailable" (kein Mikrofon / keine sichere Seite), "error".
// start() muss aus einem Klick kommen. onNote(m, conf, tMs, expected): tMs = geschätzter Anschlag auf der performance.now()-Uhr.
export function createListener({ onNote = () => {}, onLevel = () => {}, onState = () => {} } = {}) {
  let state = 'off', want = false, run = 0, busy = null, stream = null, ctx = null, det = null, nodes = [], expected = [], chord = [], masked = [], lastData = 0, levelAt = 0, watch = 0, tries = 0;
  const set = (s) => { if (s !== state) { state = s; onState(s); } };
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} };

  function data(x) {
    if (!det) return; const now = performance.now(); lastData = now; tries = 0;
    for (const e of det.process(x, now)) onNote(e.m, e.conf, e.t, e.expected);
    if (now - levelAt > 50) { levelAt = now; onLevel(det.level); }
  }
  async function tap(source, c) {
    const quiet = c.createGain(); quiet.gain.value = 0; quiet.connect(c.destination);
    const soon = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 2500))]);
    if (c.audioWorklet && globalThis.AudioWorkletNode) {
      const load = async (blob) => { const url = blob ? URL.createObjectURL(new Blob([worklet], { type: 'text/javascript' })) : import.meta.url; try { await soon(c.audioWorklet.addModule(url)); } finally { if (blob) URL.revokeObjectURL(url); } return new AudioWorkletNode(c, TAP, { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' }); };
      for (const blob of [true, false]) try { const n = await load(blob); n.port.onmessage = (e) => data(e.data); source.connect(n); n.connect(quiet); return [n, quiet]; } catch {}
    }
    const n = c.createScriptProcessor(1024, 1, 1); n.onaudioprocess = (e) => data(e.inputBuffer.getChannelData(0)); source.connect(n); n.connect(quiet); return [n, quiet];
  }
  function free() {
    clearInterval(watch); watch = 0;
    for (const n of nodes) { try { n.disconnect(); } catch {} if (n.port) n.port.onmessage = null; n.onaudioprocess = null; } nodes = [];
    if (stream) for (const t of stream.getTracks()) { t.onended = t.onmute = t.onunmute = null; t.stop(); } stream = null;
    if (ctx) { ctx.onstatechange = null; ctx.close().catch(() => {}); ctx = null; } det = null;
  }
  async function open(again) {
    const mine = ++run; free(); if (!again) set('asking');
    try {
      if (globalThis.isSecureContext === false || !navigator.mediaDevices?.getUserMedia) { set('unavailable'); return; }
      session('play-and-record');
      // Kontext sofort im Klick anlegen, sonst bleibt er auf dem iPad stumm
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext, c = new AC({ latencyHint: 'interactive' }); ctx = c; c.resume().catch(() => {});
      const ask = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, video: false });
      // Beim ersten Mal wartet hier die Frage nach der Erlaubnis, beim Wiederöffnen darf es nicht ewig hängen
      const s = again ? await Promise.race([ask, new Promise((_, no) => setTimeout(() => { ask.then((q) => { if (stream !== q) q.getTracks().forEach((t) => t.stop()); }, () => {}); no(new Error('timeout')); }, 6000))]) : await ask;
      if (mine !== run) { for (const t of s.getTracks()) t.stop(); return; }
      stream = s; const track = s.getAudioTracks()[0]; det = new Detector({ sampleRate: c.sampleRate }); det.setExpected(expected, chord); det.setMasked(masked);
      if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 800))]);
      const src = c.createMediaStreamSource(s), t = await tap(src, c); if (mine !== run) return; nodes = [src, ...t];
      track.onended = () => { if (mine === run) recover(); }; c.onstatechange = () => { if (mine === run && c.state !== 'running' && c.state !== 'closed' && !hidden()) c.resume().catch(() => {}); };
      // Siri oder ein Anruf nehmen das Mikrofon weg, ohne es zu beenden: dann ehrlich „pausiert“ zeigen und neu öffnen
      const quiet = () => { setTimeout(() => { if (mine !== run || !track.muted || track.readyState !== 'live') return; set('muted'); setTimeout(() => { if (mine === run && track.muted && !hidden()) recover(); }, 2000); }, 500); };
      track.onmute = quiet; track.onunmute = () => { if (mine === run && state === 'muted') { lastData = performance.now(); set('on'); } }; if (track.muted) quiet();
      lastData = performance.now(); watch = setInterval(() => { if (mine === run && !hidden() && performance.now() - lastData > 3000) { set('muted'); recover(); } }, 1000); set('on');
    } catch (e) {
      if (mine !== run) return; free(); session('playback'); const n = e?.name;
      set(n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError' ? 'denied' : n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError' ? 'unavailable' : 'error');
    }
  }
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  // Anruf, Siri oder App-Wechsel haben das Mikrofon beendet: ein paar Mal neu öffnen, danach ehrlich "error"
  function recover() { if (!want || busy) return; if (++tries > 4) { want = false; run++; free(); session('playback'); set('error'); return; } go(true); }
  function go(again) { return (busy = open(again).finally(() => { busy = null; if (state !== 'on' && state !== 'muted') want = false; })); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (want && !document.hidden) setTimeout(() => { if (!want || busy || hidden()) return; if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); if (!stream || stream.getAudioTracks()[0]?.readyState !== 'live') recover(); else lastData = performance.now(); }, 300); });

  return {
    get state() { return state; },
    get cents() { return det ? det.cents : 0; },   // geschätzte Verstimmung des Klaviers
    async start() { want = true; if (busy) await busy; if (state === 'on') { want = true; return state; } want = true; tries = 0; await go(false); return state; },
    stop() { want = false; run++; free(); session('playback'); onLevel(0); set('off'); },
    setExpected(list, now = list) { expected = [...list]; chord = [...now]; det?.setExpected(expected, chord); },
    setMasked(list) { masked = [...list]; det?.setMasked(masked); },
  };
}

const MODEL = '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';
