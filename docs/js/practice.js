// Übungsansicht: verbindet Bühne, Übungslogik, Klang und Mikrofon.
import { createStage } from './stage.js';
import { createSession } from './engine.js';
import { record, fade, fadeStart } from './coach.js';
import { sound } from './sound.js';
import { createListener } from './listen.js';
import { createMidi } from './midi.js';
import { settings, saveSettings } from './store.js';
import { $, $$, icon, esc, dialog, closeDialog, seg, onSeg } from './ui.js';

let live = null;            // laufende Übung
let ear = null, earState = 'off', midi = null, midiOn = false, wake = null;

export function leavePractice() {
  if (!live) return; const x = live; live = null; cancelAnimationFrame(x.raf); clearTimeout(x.auto); clearTimeout(x.replay); sound.stopAll(); ear?.setMasked([]); ear?.stop(); x.stage.destroy(); x.el.textContent = ''; wake?.release?.().catch(() => {}); wake = null;
}
const awake = async () => { try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); if (!live) { wake?.release(); wake = null; } } catch {} };
document.addEventListener('visibilitychange', () => { if (!live) return; if (document.hidden) live.pause(); else { awake(); if (!$('#dialog').firstChild) live.resume(); } });

export function openPractice(el, ctx) {
  leavePractice();
  const { song } = ctx;
  el.innerHTML = `<header class="bar"><button class="round" id="p-back" aria-label="Zurück zum Lied">${icon('back')}</button>
    <div class="who"><h1>${esc(song.title)}</h1><p id="p-step"></p></div>
    ${seg('Ansicht', settings.view, [['roll', 'Fallend'], ['score', 'Noten']])}
    <button class="tool" id="p-again" aria-label="Von vorn">${icon('again')}<span>Von vorn</span></button>
    <button class="tool" id="p-hear" aria-label="Vorspielen">${icon('play')}<span>Vorspielen</span></button>
    <button class="tool" id="p-skip" aria-label="Weiter zum nächsten Ton">${icon('skip')}<span>Weiter</span></button>
    <i class="ear" id="p-ear" title="Mikrofon" hidden></i>
    <button class="round" id="p-set" aria-label="Einstellungen">${icon('tune')}</button></header>
    <div class="line"><i id="p-line"></i></div>
    <div class="stage"><canvas aria-label="Klaviatur und Noten. Die Tasten lassen sich antippen." role="img"></canvas><p class="say off" id="p-say" aria-live="polite"></p></div>`;
  const stage = createStage($('canvas', el), { onKey: (m, down) => (down ? x.input(m, 'touch') : x.release(m, 'touch')) });
  stage.setSong(song); stage.setView(settings.view, false);

  const x = live = { el, stage, raf: 0, ses: null, step: ctx.step, custom: false, demo: null, tape: [], sayT: 0, stuck: 0, help: 3, glow: 1, glowAt: 0, last: null };
  const say = (t, ms = 0) => { const s = $('#p-say', el); clearTimeout(x.sayT); if (!t) { s.classList.add('off'); return; } s.textContent = t; s.classList.remove('off'); if (ms) x.sayT = setTimeout(() => s.classList.add('off'), ms); };
  const now = () => performance.now();

  function begin({ demo = false } = {}) {
    clearTimeout(x.auto); clearTimeout(x.replay); closeDialog(); sound.stopAll(); const st = x.step, listen = demo || st.kind === 'listen';
    x.ses = createSession({ song, from: st.from, to: st.to, hands: st.hands, mode: listen ? 'listen' : st.mode, tempo: st.tempo, accompany: settings.accompany });
    x.demo = demo; x.tape = []; x.stuck = 0; x.first = true; x.done = false; x.go = null; x.wants = '';
    x.help = settings.help === 'auto' ? (listen ? 3 : st.help) : +settings.help; x.fade = settings.help === 'auto' && !listen ? fadeStart(x.help) : null; x.glow = x.help >= 3 ? 1 : 0; x.glowAt = now();
    stage.setSection(st.from, st.to); stage.setHands(st.hands); stage.setHelp(x.help); stage.setFingers(settings.help === 'auto' || settings.help === '3'); stage.setGlow(x.glow); stage.setExpected([]); stage.setPos(st.from);
    $('#p-step', el).textContent = (demo ? 'Zum Zuhören: ' : '') + ctx.stepName(st);
    hearButton(listen); $('#p-skip', el).style.visibility = listen || st.mode === 'steady' ? 'hidden' : '';
    x.ses.start(now()); if (document.hidden) x.pause();
    if (!demo && innerWidth < 600 && innerHeight > innerWidth && (settings.quer || 0) < 3) { saveSettings({ quer: (settings.quer || 0) + 1 }); say('Dreh das Handy quer, dann siehst du mehr vom Klavier.', 4600); }
    else say(listen ? (demo ? '' : 'Hör erst einmal zu.') : st.mode === 'steady' ? 'Ein Takt zum Einzählen, dann los.' : earState === 'on' ? 'Spiel einfach los. Ich höre zu und warte auf dich.' : 'Spiel einfach los. Ich warte auf dich.', listen ? 2600 : 3600);
  }
  const hearButton = (on) => { const b = $('#p-hear', el); b.innerHTML = icon(on ? 'stop' : 'play') + `<span>${on ? 'Stopp' : 'Vorspielen'}</span>`; b.setAttribute('aria-label', on ? 'Stopp' : 'Vorspielen'); };

  // --- Eingaben von Tasten, Mikrofon oder Digitalpiano
  x.input = (m, source, vel = 0.75) => {
    if (live !== x || !x.ses) return; sound.init();
    if (source === 'touch') { sound.play(m, { vel }); mask(m); }
    const want = x.ses.expected.find((e) => e.m === m); x.tape.push([now(), m, vel, source === 'mic' ? 1.1 : 0]);
    stage.key(m, { held: source !== 'mic', good: !!want, h: want?.h });
    if (x.demo || x.step.kind === 'listen' || x.done) return;
    x.ses.noteOn(m, now(), source);
  };
  // Kurz angetippte Töne klingen etwas nach, damit es nicht abgehackt wirkt
  x.release = (m, source) => { const n = x.tape.findLast?.((e) => e[1] === m && !e[3]); if (n) { n[3] = Math.max(0.35, (now() - n[0]) / 1000); if (source === 'touch') setTimeout(() => { if (live === x && !x.tape.some((e) => e[1] === m && !e[3])) sound.stop(m); }, Math.max(0, 350 - (now() - n[0]))); }
    stage.keyUp(m); x.ses?.noteOff(m, now()); };
  x.pause = () => { clearTimeout(x.replay); x.ses?.pause(now()); sound.stopAll(); }; x.resume = () => x.ses?.resume(now());

  function events() {
    for (const e of x.ses.drain()) {
      // Hilfe blendet mit sicherem Spiel leise aus und kommt nach Stolpern zurück
      if (x.fade && ['hit', 'wrong', 'miss', 'stuck'].includes(e.type)) { x.fade = fade(x.fade, e); const h = Math.max(x.fade.help, x.step.help - 1); if (h !== x.help) { x.help = h; stage.setHelp(x.help); } }
      if (e.type === 'hit') { stage.mark(e.n, 'hit'); stage.pulse(e.n); const n = song.notes[e.n]; if (!x.first) x.stuck = 0; else { x.first = false; say(''); } if (earState === 'on') stage.key(n.m, { good: true, h: n.h }); }
      else if (e.type === 'miss') stage.mark(e.n, 'miss');
      else if (e.type === 'play') { sound.play(e.m, { vel: e.vel ?? 0.6, dur: e.ms ? e.ms / 1000 : undefined }); stage.key(e.m, { good: true, h: e.h }); if (x.ses && (x.demo || x.step.kind === 'listen') && e.n !== undefined) stage.pulse(e.n); mask(e.m); }
      else if (e.type === 'beat') { sound.click(e.strong); }
      else if (e.type === 'step') { x.glowAt = now(); x.stuck = 0; if (x.help !== stageHelp()) stage.setHelp(x.help); }
      else if (e.type === 'stuck') { x.stuck = e.level; if (e.level === 2) { stage.setHelp(3); say(earState === 'on' && !x.last ? 'Hörst du mich? Dreh das Klavier etwas lauter, rück mich näher heran oder tippe auf „Weiter“.' : 'Lass dir Zeit. Die leuchtende Taste ist dran.', 4200); } }
      else if (e.type === 'done') finish(e.stats);
    }
  }
  const stageHelp = () => stage.state.help;
  const masked = new Map(); const mask = (m) => { if (earState !== 'on') return; masked.set(m, now() + 1400); ear.setMasked([...masked.keys()]); };

  function frame(t) {
    if (live !== x) return; x.raf = requestAnimationFrame(frame);
    if (x.ses && !x.done) {
      x.ses.tick(t); events();
      if (x.ses && !x.done) {
        const demo = x.demo || x.step.kind === 'listen', exp = demo ? stage.sounding(x.ses.pos) : x.ses.expected, key = exp.map((e) => e.n).join(); if (key !== x.wants) { x.wants = key; stage.setExpected(exp); if (earState === 'on') ear.setExpected(demo ? [] : [...new Set([...exp, ...(x.ses.next || [])].map((e) => e.m))], demo ? [] : exp.map((e) => e.m)); }
        const wait = t - x.glowAt, aim = x.stuck || x.help >= 3 ? 1 : x.help === 2 ? Math.min(1, Math.max(0, (wait - 1600) / 700)) : 0; x.glow += (aim - x.glow) * 0.18; if (Math.abs(aim - x.glow) < 0.01) x.glow = aim; stage.setGlow(x.glow);
        stage.setPos(x.ses.pos); $('#p-line', el).style.transform = `scaleX(${Math.min(1, Math.max(0, (x.ses.pos - x.step.from) / (x.step.to - x.step.from)))})`;
      }
    }
    if (masked.size) { let ch = false; for (const [m, until] of masked) if (until < t) { masked.delete(m); ch = true; } if (ch) ear?.setMasked([...masked.keys()]); }
    const top = stage.view === 'score' ? stage.keyTop - 74 + 'px' : ''; if (top !== x.top) $('#p-say', el).style.top = x.top = top;
    stage.draw(t);
  }

  function finish(stats) {
    if (x.done) return; x.done = true; stage.setExpected([]); hearButton(false); $('#p-line', el).style.transform = 'scaleX(1)';
    const st = x.step; if (x.demo) { x.auto = setTimeout(() => begin(), 700); return; }
    if (!x.custom) ctx.saveProgress(record(ctx.getProgress(), st, stats, ctx.day(), song));
    const steps = ctx.nextSteps(), next = steps.find((s) => s.state === 'now') || null, listen = st.kind === 'listen', good = listen || (stats.accuracy >= 0.8 && stats.missed <= Math.max(1, stats.hits * 0.12));
    if (listen && next) { x.auto = setTimeout(() => { x.step = next; x.custom = false; begin(); }, 600); return; }
    const concert = st.kind === 'concert', again = !good || (!x.custom && next && next.id === st.id);
    x.auto = setTimeout(() => {
      if (live !== x) return;
      const title = concert ? (good ? 'Das war dein Lied.' : 'Bis zum Schluss gespielt.') : again ? 'Schon nah dran.' : stats.accuracy > 0.97 ? ['Das sitzt.', 'Wunderbar.', 'Ganz sicher gespielt.', 'So klingt es schön.'][ctx.nextSteps().filter((s) => s.state === 'done').length % 4] : 'Gut gemacht.';
      const text = concert ? `„${esc(song.title)}“ von Anfang bis Ende. Du kannst dir jetzt anhören, wie es bei dir geklungen hat.` : again ? 'Noch einmal in Ruhe, dann wird es leichter.' + (next && next.id !== st.id ? ' Du kannst auch einfach weitergehen.' : '') : next ? `Als Nächstes: ${esc(ctx.stepName(next))}.` : 'Du hast alle Schritte geschafft.';
      const d = dialog(`<h2>${title}</h2><p>${text}</p><div class="acts">${again || !next || concert ? `<button class="btn" data-a="again">${icon('again')}Nochmal</button>` : `<button class="btn auto" data-a="next">${icon('play')}Weiter</button>`}${again && next && (x.custom || next.id !== st.id) ? '<button class="btn quiet" data-a="next">Weiter</button>' : ''}${!again && next && !concert ? '<button class="btn quiet" data-a="again">Nochmal</button>' : ''}${x.tape.length > 3 && (concert || !next) ? '<button class="btn quiet" data-a="tape">Anhören</button>' : ''}<button class="btn quiet" data-a="leave">Übersicht</button></div>`, { onClose: () => { clearTimeout(x.auto); say('Wenn du bereit bist, tippe oben auf „Weiter“.'); } });
      const act = (a) => { clearTimeout(x.auto); if (a === 'tape') { playTape(); return; } closeDialog(); if (a === 'leave') ctx.leave(); else { if (a === 'next') { x.step = next; x.custom = false; } begin(); } };
      x.go = () => act(next ? 'next' : 'again'); $('#p-skip', el).style.visibility = '';
      d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act(a); });
      if (!again && next && !concert) x.auto = setTimeout(() => act('next'), 6000);
    }, 900);
  }
  function playTape() { clearTimeout(x.replay); sound.stopAll(); const t0 = x.tape[0][0], tape = x.tape; let i = 0; const go = () => { if (live !== x) return; const at = tape[i][0]; while (i < tape.length && tape[i][0] - at < 12) { sound.play(tape[i][1], { vel: tape[i][2], dur: tape[i][3] || 0.6 }); stage.key(tape[i][1], {}); i++; } if (i < tape.length) x.replay = setTimeout(go, Math.min(2500, tape[i][0] - at)); }; go(); void t0; }

  // --- Knöpfe
  $('#p-back', el).onclick = ctx.leave;
  $('#p-again', el).onclick = () => { sound.init(); begin(); };
  $('#p-hear', el).onclick = () => { sound.init(); if (x.demo || (x.step.kind === 'listen' && !x.done)) { if (x.demo) begin(); else finish(x.ses.stats); } else begin({ demo: true }); };
  $('#p-skip', el).onclick = () => { sound.init(); if (x.done && x.go) return x.go(); if (x.ses && !x.done) { say(''); x.first = false; x.ses.skip(now()); } };
  onSeg(el, 'Ansicht', (v) => { saveSettings({ view: v }); stage.setView(v); });
  $('#p-set', el).onclick = options;

  function options() {
    if (x.done && !x.go) return; // gleich geht es von selbst weiter
    x.pause(); const st = x.step, tempo = Math.round(st.tempo * 100);
    const d = dialog(`<h2>So übst du</h2>
      <div class="opt"><span>Hände</span>${seg('Hände', st.hands, [['l', 'Links'], ['b', 'Beide'], ['r', 'Rechts']])}</div>
      <div class="opt"><span>Die App</span>${seg('Modus', st.mode === 'steady' ? 'steady' : 'wait', [['wait', 'wartet auf dich'], ['steady', 'hält den Takt']])}</div>
      <div class="opt"><span>Tempo</span><label class="slide"><input id="o-tempo" type="range" min="30" max="120" step="5" value="${tempo}" aria-label="Tempo in Prozent"><output>${tempo} %</output></label></div>
      <div class="opt"><span>Hilfe</span>${seg('Hilfe', settings.help, [['auto', 'Automatisch'], ['3', 'Viel'], ['1', 'Nur Namen'], ['0', 'Keine']])}</div>
      <div class="opt"><span>Andere Hand spielt mit</span>${seg('Begleitung', settings.accompany, [['true', 'Ja'], ['false', 'Nein']])}</div>
      <div class="opt"><span>Ich spiele</span>${seg('Eingabe', settings.input || 'touch', [['mic', 'am Klavier'], ['touch', 'auf dem Bildschirm']])}</div>
      <div class="opt"><span>Lautstärke</span><label class="slide"><input id="o-vol" type="range" min="0" max="100" step="5" value="${Math.round(settings.volume * 100)}" aria-label="Lautstärke"><output>${Math.round(settings.volume * 100)} %</output></label></div>
      ${midiOn ? '<p>Dein Digitalpiano ist verbunden.</p>' : ''}<div class="acts"><button class="btn">Fertig</button></div>`, { onClose: apply });
    const next = { ...st }; let changed = false; const set = (k, v) => { if (next[k] !== v) { next[k] = v; changed = true; } };
    onSeg(d, 'Hände', (v) => set('hands', v)); onSeg(d, 'Modus', (v) => set('mode', v));
    onSeg(d, 'Hilfe', (v) => { saveSettings({ help: v }); changed = changed || 'soft'; }); onSeg(d, 'Begleitung', (v) => { saveSettings({ accompany: v === 'true' }); changed = changed || 'soft'; });
    onSeg(d, 'Eingabe', (v) => { saveSettings({ input: v }); hearing(v === 'mic'); });
    $('#o-tempo', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; set('tempo', e.target.value / 100); };
    $('#o-vol', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; saveSettings({ volume: e.target.value / 100 }); sound.setVolume(settings.volume); };
    $('.acts .btn', d).onclick = () => { closeDialog(); apply(); };
    function apply() {
      if (live !== x) return;
      if (changed) { if (changed === true) { const own = next.hands !== st.hands || next.mode !== st.mode; x.custom ||= own; if (own && next.kind === 'listen') { next.kind = 'both'; if (next.mode === 'listen') next.mode = 'wait'; } x.step = { ...next, kind: next.hands !== st.hands ? { r: 'right', l: 'left', b: 'both' }[next.hands] : next.kind }; } begin(); }
      else x.resume();
    }
  }

  // --- Zuhören
  function hearing(on) {
    stage.setSlim(on);
    const dot = $('#p-ear', el);
    if (!on) { ear?.stop(); earState = 'off'; dot.hidden = true; return; }
    ear ||= createListener({
      onNote: (m) => { if (live) { live.last = m; live.input(m, 'mic'); } },
      onLevel: (v) => { const i = live && $('#p-ear', live.el); if (i) i.style.transform = `scale(${1 + Math.min(1, v * 1.6)})`; },
      onState: (s) => {
        earState = s; const i = live && $('#p-ear', live.el); if (i) { i.hidden = s === 'off'; i.classList.toggle('on', s === 'on'); }
        if (s === 'on' && live) live.wants = null;
        if (['denied', 'unavailable', 'error'].includes(s) && live) { earState = 'off'; if (i) i.hidden = true;
          // kurz warten: wird das Mikrofon gerade erst erlaubt, lädt die Seite neu und hört dann zu
          const x = live; setTimeout(() => { if (live !== x || earState === 'on') return; saveSettings({ input: 'touch' }); x.pause(); dialog(`<h2>Ich kann gerade nicht zuhören</h2><p>${s === 'denied' ? 'Das Mikrofon ist für diese Seite nicht erlaubt. Du kannst es in Safari über das Symbol links in der Adresszeile freigeben.' : s === 'error' ? 'Das Mikrofon hat mehrmals ausgesetzt. Unter den Einstellungen oben rechts kannst du „am Klavier“ wieder einschalten.' : 'Hier gibt es keinen Zugriff auf das Mikrofon. Öffne die App in Safari statt in einer anderen App.'} Bis dahin tippst du auf „Weiter“ oder spielst auf dem Bildschirm.</p><div class="acts"><button class="btn">Verstanden</button></div>`, { onClose: () => x.resume() }).querySelector('.btn').onclick = () => { closeDialog(); x.resume(); }; }, 1600); }
      },
    });
    ear.start();
  }
  async function ready() {
    sound.setVolume(settings.volume); sound.load?.().catch?.(() => {}); awake();
    if (!midi) { try { midi = createMidi({ onNoteOn: (m, v) => live?.input(m, 'midi', v), onNoteOff: (m) => live?.release(m), onState: (s) => { midiOn = s === 'on' || s === 'connected'; } }); midi?.start?.(); } catch {} }
    if (settings.input === null) {
      const d = dialog(`<h2>Wo spielst du?</h2><button class="choice" data-v="mic">${icon('mic')}<span><b>Am Klavier</b><span>Ich höre über das Mikrofon zu und warte auf dich. Beim Digitalpiano bitte ohne Kopfhörer. Nichts wird aufgenommen oder verschickt.</span></span></button><button class="choice" data-v="touch">${icon('tap')}<span><b>Auf dem Bildschirm</b><span>Du tippst die Tasten direkt an. Du kannst das jederzeit ändern.</span></span></button>`, { onClose: () => { saveSettings({ input: 'touch' }); sound.init(); begin(); } });
      d.addEventListener('click', (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; saveSettings({ input: v }); closeDialog(); sound.init(); if (v === 'mic') hearing(true); begin(); });
      return;
    }
    sound.init(); if (settings.input === 'mic') hearing(true); begin();
  }
  if (location.hostname === '127.0.0.1') globalThis.__ueben = x; // nur für Tests
  x.raf = requestAnimationFrame(frame); ready();
}
