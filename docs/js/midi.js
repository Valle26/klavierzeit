// Digitalpiano per Web MIDI, falls der Browser es kann (Safari auf dem iPad kann es nicht: Zustand "unavailable").
// Zustände: "off" (kein Gerät), "asking", "on" (mindestens ein Gerät), "denied", "unavailable".
export function createMidi({ onNoteOn = () => {}, onNoteOff = () => {}, onState = () => {} } = {}) {
  let access = null, state = 'off', starting = null, wanted = false;
  const down = new Set(), set = (s) => { if (s !== state) { state = s; onState(s); } };
  function message(e) {
    if (!wanted || !e.data || e.data.length < 3) return;
    const [status, m, v] = e.data, kind = status & 0xf0, t = e.timeStamp || performance.now();
    if (kind === 0x90 && v > 0) { down.add(m); onNoteOn(m, v / 127, t); } else if (kind === 0x80 || kind === 0x90) { if (down.delete(m)) onNoteOff(m, t); }
  }
  function wire() {
    let n = 0; for (const input of access.inputs.values()) { const live = wanted && input.state !== 'disconnected'; input.onmidimessage = live ? message : null; if (live) n++; }
    if (!n) { const t = performance.now(); for (const m of down) onNoteOff(m, t); down.clear(); }
    if (wanted) set(n ? 'on' : 'off');
  }
  return {
    get state() { return state; },
    async start() {
      wanted = true;
      if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') { set('unavailable'); return state; }
      if (access) { wire(); return state; }
      starting ||= (async () => {
        set('asking');
        try { access = await navigator.requestMIDIAccess({ sysex: false }); access.onstatechange = wire; wire(); }
        catch (e) { set(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'unavailable'); }
        starting = null;
      })();
      await starting; return state;
    },
    stop() { wanted = false; if (access) wire(); set('off'); },
  };
}
