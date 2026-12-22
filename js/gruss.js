// „Gruß“: Lied, ein paar Zeilen und auf Wunsch eine Aufnahme stecken vollständig im Link hinter dem #.
// Dieser Teil einer Adresse wird beim Öffnen nicht an den Server geschickt.
const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const through = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
// Aufnahme: je Ton Abstand (10 ms, 1–2 Byte), Taste, Anschlag und Länge (20 ms): vier bis fünf Byte
export function packTape(tape) {
  const out = []; let last = tape[0]?.[0] || 0;
  for (const [t, m, vel, dur] of tape.slice(0, 1500)) { const dt = Math.min(16383, Math.max(0, Math.round((t - last) / 10))); last += dt * 10; if (dt > 127) out.push(128 | dt >> 7, dt & 127); else out.push(dt); out.push(m, Math.round(vel * 100), Math.min(255, Math.round((dur || 0.6) * 50))); }
  return Uint8Array.from(out);
}
export function unpackTape(u) {
  const out = []; let i = 0, t = 0;
  while (i < u.length) { let dt = u[i++]; if (dt & 128) dt = (dt & 127) << 7 | u[i++]; const m = u[i++], v = u[i++], d = u[i++]; if (d === undefined || m > 108 || m < 21) break; t += dt * 10; out.push([t, m, Math.min(1, v / 100), d / 50]); }
  return out;
}
export async function schreiben({ lied, an = '', von = '', text = '', ab = '', tape }) {
  const j = { l: lied, a: an, v: von, t: text, ...(ab ? { d: ab } : {}), ...(tape?.length ? { s: b64(packTape(tape)) } : {}) };
  return 'gruss-1' + b64(await through(new TextEncoder().encode(JSON.stringify(j)), new CompressionStream('deflate-raw')));
}
export async function lesen(h) {
  const x = /gruss-1([\w-]+)/.exec(h); if (!x || x[1].length > 40000) return null;
  try {
    const j = JSON.parse(new TextDecoder().decode(await through(un64(x[1]), new DecompressionStream('deflate-raw')))), s = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    if (!/^[\w-]{1,80}$/.test(j.l || '')) return null;
    return { lied: j.l, an: s(j.a, 40), von: s(j.v, 40), text: s(j.t, 600), ab: /^\d{4}-\d\d-\d\d$/.test(j.d) ? j.d : '', tape: j.s ? unpackTape(un64(j.s)) : [] };
  } catch { return null; }
}
