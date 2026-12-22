// Klavierklang: Aufnahmen eines Flügels (samples/), bis dahin ein berechnetes Klavier. Dazu ein leiser Raum und ein hölzerner Taktklick.
const MAX_VOICES = 40, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hz = (m) => 440 * 2 ** ((m - 69) / 12);
const BASE = new URL('../samples/', import.meta.url);
let ctx = null, out = null, dry = null, wet = null, volume = 0.8, loading = null, complete = false, hooked = false;
const samples = new Map(), modelled = new Map(), voices = new Set(), clicks = {}; let clickSource = null;

function build() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return false;
  // Ohne diese Angabe schweigt das iPad, wenn der Stummschalter aktiv ist. Das Mikrofon stellt selbst auf "play-and-record" um.
  try { if (navigator.audioSession && navigator.audioSession.type === 'auto') navigator.audioSession.type = 'playback'; } catch {}
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { ctx = new AC(); }
  dry = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0.16; out = ctx.createGain(); out.gain.value = volume ** 1.6;
  const limit = ctx.createDynamicsCompressor(), trim = ctx.createGain(), room = ctx.createConvolver();
  limit.threshold.value = -7; limit.knee.value = 7; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.16; trim.gain.value = 1.5;
  room.normalize = true; room.buffer = roomBuffer();
  dry.connect(limit); dry.connect(room); room.connect(wet); wet.connect(limit); limit.connect(trim); trim.connect(out); out.connect(ctx.destination);
  clicks.weak = clickBuffer(false); clicks.strong = clickBuffer(true);
  if (!hooked && typeof document !== 'undefined') {
    hooked = true; const wake = () => { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); };
    for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    globalThis.addEventListener?.('pageshow', wake);
  }
  // Anruf, Siri, anderer Ton: iOS meldet "interrupted". Sobald es wieder darf, weiterspielen; sonst weckt die nächste Berührung.
  const mine = ctx; ctx.onstatechange = () => { if (mine === ctx && (ctx.state === 'interrupted' || ctx.state === 'suspended') && !document.hidden) setTimeout(() => { if (mine === ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }, 400); };
  return true;
}

// Kleiner Raum: frühe Rückwürfe, dann dichter Nachhall, der nach oben hin schneller verklingt
function roomBuffer() {
  const sr = ctx.sampleRate, n = Math.floor(sr * 1.3), b = ctx.createBuffer(2, n, sr); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0, hp = 0; const pre = Math.floor(sr * 0.014);
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr, a = 0.55 * Math.exp(-t * 3.2) + 0.06, v = rnd() * Math.exp(-t * 5.2) * Math.min(1, t * 60 + 0.15); lp += a * (v - lp); hp += 0.02 * (lp - hp); d[i] = lp - hp; }
    for (const [ms, g] of c ? [[17, 0.5], [29, -0.36], [43, 0.24]] : [[14, 0.5], [25, 0.38], [47, -0.24]]) d[Math.floor((sr * ms) / 1000)] += g;
    const fade = Math.floor(sr * 0.1); for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade;
  }
  return b;
}

// Holzklang: zwei rasch verklingende Eigentöne eines Holzstäbchens, ohne Piepsen
function clickBuffer(strong) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 0.12), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), f = strong ? 1050 : 790; let lp = 0, seed = 3;
  for (let i = 0; i < n; i++) {
    const t = i / sr, on = Math.min(1, t / 0.0012); seed = (seed * 16807) % 2147483647; lp += 0.18 * ((seed / 1073741823.5 - 1) * Math.exp(-t * 420) - lp);
    d[i] = on * (0.5 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 85) + 0.2 * Math.sin(2 * Math.PI * f * 2.42 * t) * Math.exp(-t * 170) + 0.22 * Math.sin(2 * Math.PI * f * 0.41 * t) * Math.exp(-t * 60) + 0.7 * lp);
  }
  return b;
}

// Berechnetes Klavier: steife Saiten (gestreckte Obertöne), leicht verstimmte Saitenchöre, schneller und langsamer Ausklang, Hammergeräusch
function model(root) {
  if (modelled.has(root)) return modelled.get(root);
  const sr = 24000, f0 = hz(root), len = clamp(6.5 - (root - 33) * 0.075, 1.6, 6), n = Math.floor(sr * len), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  const B = Math.exp(root > 48 ? -9 + 0.088 * (root - 48) : -9 - 0.03 * (root - 48)), slow = 0.35 * 2 ** ((root - 45) / 17); let seed = root * 7919;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let h = 1; h <= 22; h++) {
    const f = f0 * h * Math.sqrt(1 + B * h * h); if (f > 11000) break;
    const amp = (Math.abs(Math.sin(Math.PI * h * 0.121)) + 0.06) * Math.exp(-f / (900 + f0 * 2.4)) / (h === 1 && root < 45 ? 2.2 : 1);
    for (const [cents, g, k] of root > 36 ? [[-0.7, 0.55, 3.2], [0.6, 0.45, 1]] : [[0, 1, 1.4]]) {
      const w = (2 * Math.PI * f * 2 ** (cents / 1200)) / sr, r = Math.exp((-(slow * k) * (1 + f / 2600)) / sr), c = Math.cos(w) * r, s = Math.sin(w) * r, p = rnd() * 6.28; let x = Math.cos(p) * amp * g, y = Math.sin(p) * amp * g;
      for (let i = 0; i < n; i++) { d[i] += y; const z = x * c - y * s; y = x * s + y * c; x = z; }
    }
  }
  let lp = 0; const a = clamp(f0 / 2500, 0.05, 0.4); for (let i = 0; i < sr * 0.06; i++) { lp += a * ((rnd() * 2 - 1) - lp); d[i] += lp * 0.5 * Math.exp((-i / sr) * 90); }
  let top = 0; const rise = sr * 0.0022; for (let i = 0; i < n; i++) { if (i < rise) d[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise); top = Math.max(top, Math.abs(d[i])); }
  const fade = sr * 0.3; for (let i = 0; i < n; i++) d[i] *= (0.36 / top) * Math.min(1, (n - i) / fade);
  const v = { buffer: b, from: 0 }; modelled.set(root, v); return v;
}

function source(m) {
  let best = null; for (const r of samples.keys()) if (best === null || Math.abs(r - m) < Math.abs(best - m)) best = r;
  if (best !== null && (complete || Math.abs(best - m) <= 4)) return { ...samples.get(best), root: best };
  const root = clamp(Math.round(m / 3) * 3, 24, 105); return { ...model(root), root };
}
function release(v, at, tau) {
  if (v.end <= at) return; v.end = at; const g = v.gain.gain;
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(at); else g.cancelScheduledValues(at);
  g.setTargetAtTime(0, at, tau); try { v.src.stop(at + tau * 9); } catch {}
}
const damp = (m) => (m > 88 ? 0.7 : clamp(0.19 - (m - 36) * 0.0024, 0.075, 0.2)); // Bässe klingen länger nach, der höchste Diskant hat keine Dämpfer
function strike(m, vel, dur) {
  const now = ctx.currentTime, t = now + 0.003, s = source(m), src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), gain = ctx.createGain(); vel = clamp(vel, 0.05, 1);
  for (const v of voices) if (v.m === m) release(v, now, 0.045);
  if (voices.size >= MAX_VOICES) { let old = null; for (const v of voices) if (!old || v.end - v.t < old.end - old.t || (v.end === old.end && v.t < old.t)) old = v; if (old) { voices.delete(old); old.end = Infinity; release(old, now, 0.015); } }
  src.buffer = s.buffer; src.playbackRate.value = 2 ** ((m - s.root) / 12);
  tone.type = 'lowpass'; tone.Q.value = 0.2; tone.frequency.value = clamp((1100 + hz(m) * 2.2) * 2 ** (vel * 3.4), 800, ctx.sampleRate * 0.45);
  gain.gain.setValueAtTime(10 ** ((-25 * (1 - vel)) / 20) * 1.25, t);
  src.connect(tone); tone.connect(gain); gain.connect(dry); src.start(t, s.from);
  const v = { m, t, src, gain, end: Infinity }; voices.add(v);
  src.onended = () => { voices.delete(v); src.disconnect(); tone.disconnect(); gain.disconnect(); };
  if (dur > 0) release(v, t + Math.max(0.06, dur), damp(m));
}

// ---------- Die Band: sechs leise, berechnete Instrumente für den Spielmodus
const players = new Set();
let hiss = null;
function player(kind, m, sec, vel) {
  const t = ctx.currentTime + 0.004, f = hz(m), g = ctx.createGain(), nodes = [g]; g.connect(dry);
  const osc = (type, freq, amp, to = g) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = freq; a.gain.value = amp; o.connect(a); a.connect(to); nodes.push(o, a); return { o, a: a.gain }; };
  const low = (freq, q = 0.5) => { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = freq; b.Q.value = q; b.connect(g); nodes.push(b); return b; };
  const env = (attack, level, hold, tail) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.setTargetAtTime(level * 0.72, t + attack, 0.5); g.gain.setTargetAtTime(0, t + Math.max(attack, hold), tail); return t + Math.max(attack, hold) + tail * 7; };
  let end = t + 1; const oscs = [];
  if (kind === 'bass') { const b = low(520); oscs.push(osc('triangle', f, 0.9, b), osc('sine', f * 2, 0.18, b)); end = env(0.012, 0.075 * vel, Math.min(sec, 1.6), 0.12); }
  else if (kind === 'harfe') { const b = low(3200); b.frequency.setTargetAtTime(700, t, 0.12); oscs.push(osc('triangle', f, 0.7, b), osc('sine', f * 2, 0.25, b), osc('sine', f * 3, 0.1, b)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * vel, t + 0.006); g.gain.setTargetAtTime(0, t + 0.006, 0.38); end = t + 2.6; }
  else if (kind === 'streicher') { const b = low(1500); for (const c of [-6, 5, 0.5]) oscs.push(osc('sawtooth', f * 2 ** (c / 1200), 0.3, b)); end = env(0.28, 0.07 * vel, sec, 0.22); }
  else if (kind === 'glocke') { for (const [k, a, d] of [[1, 1, 0.9], [2.76, 0.35, 0.35], [5.4, 0.12, 0.14]]) { if (f * k > 12000) continue; const x = osc('sine', f * k, 0); x.a.setValueAtTime(a, t); x.a.setTargetAtTime(0, t, d); oscs.push(x); } g.gain.value = 0.026 * vel; end = t + 4; }
  else if (kind === 'floete') { const b = low(2600), v = ctx.createOscillator(), d = ctx.createGain(); v.frequency.value = 5; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * 0.006, t + 0.6); v.connect(d); nodes.push(v, d); const a = osc('sine', f, 1, b), c = osc('triangle', f * 2, 0.12, b); d.connect(a.o.frequency); oscs.push(a, c, { o: v }); end = env(0.07, 0.038 * vel, sec * 0.95, 0.09); }
  else { if (!hiss) { const n = Math.floor(ctx.sampleRate * 0.25); hiss = ctx.createBuffer(1, n, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 6200; b.Q.value = 0.7; s.buffer = hiss; s.connect(b); b.connect(g); nodes.push(s, b); oscs.push({ o: s }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * vel, t + 0.02); g.gain.setTargetAtTime(0, t + 0.02, 0.05); end = t + 0.24; }
  const p = { g, oscs }; players.add(p); for (const x of oscs) { x.o.start(t); try { x.o.stop(end); } catch {} } let left = oscs.length;
  for (const x of oscs) x.o.onended = () => { if (--left) return; players.delete(p); for (const n of nodes) n.disconnect(); };
}
function hush() { const t = ctx.currentTime; for (const p of players) { p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, 0.06); for (const x of p.oscs) try { x.o.stop(t + 0.5); } catch {} } }

export const sound = {
  band(kind, m, { ms = 500, vel = 1 } = {}) { if (ctx && ctx.state === 'running') { if (players.size > 36) return; player(kind, m, Math.max(0.12, ms / 1000), vel); } },
  get ctx() { return ctx; },
  get ready() { return complete; },
  // Aus einem Klick aufrufen: iOS gibt den Ton erst dann frei. Mehrfach aufrufen schadet nicht.
  async init() {
    if (ctx && ctx.state === 'closed') { ctx = null; voices.clear(); players.clear(); hiss = null; modelled.clear(); }
    if (!ctx && !build()) return false;
    if (ctx.state !== 'running') { const go = ctx.resume(); try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(); } catch {} await Promise.race([go.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); }
    this.load().catch(() => {}); return ctx.state === 'running';
  },
  load(onProgress) {
    if (complete) { onProgress?.(1); return Promise.resolve(true); }
    if (onProgress) sound._progress.add(onProgress);
    return (loading ||= (async () => {
      try {
        const get = async (f) => { const r = await fetch(new URL(f, BASE)); if (!r.ok) throw new Error('Klang fehlt: ' + f); return r; };
        const list = (await (await get('manifest.json')).json()).samples.sort((a, b) => Math.abs(a.m - 62) - Math.abs(b.m - 62)), total = list.length; let i = 0, done = 0;
        const OC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, dec = new OC(2, 1, 44100);
        const work = async () => {
          while (i < total) {
            const e = list[i++]; if (samples.has(e.m)) { done++; continue; }
            const raw = await (await get(e.file)).arrayBuffer(), buffer = await dec.decodeAudioData(raw), d = buffer.getChannelData(0); let top = 0, k = 0;
            for (let j = 0; j < Math.min(d.length, 40000); j++) top = Math.max(top, Math.abs(d[j]));
            while (k < d.length && Math.abs(d[k]) < top * 0.03) k++; // Stille vor dem Anschlag überspringen
            for (let c = 0; c < buffer.numberOfChannels; c++) { const x = buffer.getChannelData(c), f = Math.min(30000, x.length); for (let j = 0; j < f; j++) x[x.length - 1 - j] *= j / f; }
            samples.set(e.m, { buffer, from: Math.max(0, k / buffer.sampleRate - 0.002) }); done++; for (const p of sound._progress) p(done / total);
          }
        };
        await Promise.all([work(), work(), work(), work()]); complete = true; sound._progress.clear(); modelled.clear(); return true;
      } finally { loading = null; }
    })());
  },
  play(m, { vel = 0.7, dur } = {}) {
    if (!ctx) return;
    if (ctx.state === 'running') { strike(m, vel, dur); return; }
    const t = performance.now(); ctx.resume().then(() => { if (performance.now() - t < 250) strike(m, vel, dur); }).catch(() => {});
  },
  stop(m) { if (ctx) for (const v of voices) if (v.m === m) release(v, ctx.currentTime, damp(m)); },
  stopAll() { if (!ctx) return; for (const v of voices) release(v, ctx.currentTime, 0.06); hush(); try { clickSource?.stop(); } catch {} },
  click(strong = false) {
    if (!ctx || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = strong ? clicks.strong : clicks.weak; g.gain.value = strong ? 0.5 : 0.32; s.connect(g); g.connect(dry); s.start(); s.onended = () => { s.disconnect(); g.disconnect(); }; clickSource = s;
  },
  setVolume(x) { volume = clamp(+x || 0, 0, 1); if (ctx) out.gain.setTargetAtTime(volume ** 1.6, ctx.currentTime, 0.02); },
  _progress: new Set(),
};
