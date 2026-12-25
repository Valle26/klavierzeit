// Übungsansicht: verbindet Bühne, Übungslogik, Klang und Mikrofon.
import { createStage } from './stage.js';
import { createSession } from './engine.js';
import { record, fade, fadeStart } from './coach.js';
import { sound } from './sound.js';
import { createListener } from './listen.js';
import { createMidi } from './midi.js';
import { settings, saveSettings } from './store.js';
import { createChain, stars, onsets, board, award, arrange, BAND, stageStep, finaleStep } from './spiel.js';
import { snag } from './coach.js';
import { tips } from './tipps.js';
import { openSheet, blattStep } from './blatt.js';
import { $, $$, icon, esc, dialog, closeDialog, seg, onSeg } from './ui.js';

let live = null;            // laufende Übung
let guest = null; // wer gerade statt der Übung zuhört („Anspielen“)
let ear = null, earState = 'off', midi = null, midiOn = false, wake = null;

// keep: Das Ohr bleibt beim Wechsel der Ansicht offen, sonst fragt das iPad womöglich noch einmal
export function leavePractice(keep = false) {
  if (!live) return; const x = live; live = null; cancelAnimationFrame(x.raf); clearTimeout(x.auto); clearTimeout(x.replay); sound.stopAll(); masked.clear(); ear?.setMasked([]); if (!keep) ear?.stop(); x.stage.destroy(); x.el.textContent = ''; wake?.release?.().catch(() => {}); wake = null;
}
const awake = async () => { try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); if (!live) { wake?.release(); wake = null; } } catch {} };
document.addEventListener('visibilitychange', () => { if (!live) return; if (document.hidden) live.pause(); else { awake(); if (!$('#dialog').firstChild && !live.tip) live.resume(); } });

function openEar() {
  ear ||= createListener({
    onNote: (m, conf, t) => { if (guest) guest.onNote(m, t); else if (live) { live.last = m; live.input(m, 'mic'); } },
    onLevel: (v) => { if (guest) return guest.onLevel(v); const i = live && $('#p-ear', live.el); if (i) i.style.transform = `scale(${1 + Math.min(1, v * 1.6)})`; },
    onState: (s) => {
      earState = s; if (guest) return guest.onState(s); const i = live && $('#p-ear', live.el); if (i) { i.hidden = s === 'off'; i.classList.toggle('on', s === 'on'); }
      if (live && s === 'muted') live.say('Das Mikrofon macht gerade Pause. Tippe auf die Noten, dann höre ich wieder zu.'); else if (live && s === 'on' && live.muted) live.say(''); if (live) live.muted = s === 'muted';
      if (s === 'on' && live) live.wants = null;
      if (['denied', 'unavailable', 'error'].includes(s) && live) { earState = 'off'; if (i) i.hidden = true;
        // kurz warten: wird das Mikrofon gerade erst erlaubt, lädt die Seite neu und hört dann zu
        const x = live, tell = () => { if (live !== x || earState !== 'off') return; if ($('#dialog').firstChild) return void setTimeout(tell, 700); x.slim(false); x.pause(); dialog(`<h2>Ich kann gerade nicht zuhören</h2><p>${s === 'denied' ? 'Das Mikrofon ist für diese Seite nicht erlaubt. ' + (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'Schließ die App einmal ganz und öffne sie wieder. Wenn sie dann fragt, tippe auf „Erlauben“.' : 'Du kannst es in Safari über das Symbol links in der Adresszeile freigeben.') : s === 'error' ? 'Das Mikrofon hat mehrmals ausgesetzt.' : 'Hier gibt es keinen Zugriff auf das Mikrofon. Öffne die App in Safari statt in einer anderen App.'} Bis dahin kannst du die Tasten auf dem Bildschirm antippen.</p><div class="acts"><button class="btn" data-a="neu">Nochmal versuchen</button><button class="btn quiet">Auf dem Bildschirm spielen</button></div>`, { onClose: () => x.resume() }).addEventListener('click', (e) => { const b = e.target.closest('.btn'); if (!b) return; closeDialog(); if (b.dataset.a) x.hearing(true); x.resume(); }); }; setTimeout(tell, 1600); }
    },
  });
}
// Dasselbe Ohr für „Anspielen“: Es bleibt beim Wechsel in die Übung offen, so geht kein Ton verloren und das iPad fragt nicht noch einmal
export const ohr = {
  open(g) { guest = g; openEar(); if (earState === 'on') g.onState('on'); else ear.start(); },
  near(list) { ear?.setExpected(list, []); },
  mask(list) { ear?.setMasked(list); },
  hand() { guest = null; },
  close() { if (!guest) return; guest = null; ear?.setMasked([]); ear?.stop(); earState = 'off'; },
};

// Eigene Töne aus dem Lautsprecher überhört das Ohr eine Weile
const masked = new Map(), mask = (m, ms = 1400) => { if (earState !== 'on') return; masked.set(m, performance.now() + ms); ear.setMasked([...masked.keys()]); };
const unmask = (t) => { if (!masked.size) return; let ch = false; for (const [m, until] of masked) if (until < t) { masked.delete(m); ch = true; } if (ch) ear?.setMasked([...masked.keys()]); };
const views = (v) => seg('Ansicht', v, [['roll', 'Fallend'], ['score', 'Noten'], ['blatt', innerWidth < 900 ? 'Blatt' : 'Notenblatt']]);

// Mikrofon an oder aus, für beide Ansichten
function hearing(x, on) {
  x.slim(on); const dot = $('#p-ear', x.el);
  if (!on) { ear?.stop(); earState = 'off'; dot.hidden = true; return; }
  if (earState === 'on') { dot.hidden = false; dot.classList.add('on'); } // hört schon seit dem Anspielen oder der anderen Ansicht zu
  openEar(); ear.start();
}
async function ready(x, first) {
  sound.setVolume(settings.volume); sound.load?.().catch?.(() => {}); awake();
  if (!midi) { try { midi = createMidi({ onNoteOn: (m, v) => live?.input(m, 'midi', v), onNoteOff: (m) => live?.release(m), onState: (s) => { midiOn = s === 'on' || s === 'connected'; } }); midi?.start?.(); } catch {} }
  if (settings.input === null) {
    const d = dialog(`<h2>Wo spielst du?</h2><button class="choice" data-v="mic">${icon('mic')}<span><b>Am Klavier</b><span>Ich höre über das Mikrofon zu und ${x.sheet ? 'lese mit' : 'warte auf dich'}. Beim Digitalpiano bitte ohne Kopfhörer. Nichts wird aufgenommen oder verschickt.</span></span></button><button class="choice" data-v="touch">${icon('tap')}<span><b>${x.sheet ? 'Ohne Mikrofon' : 'Auf dem Bildschirm'}</b><span>${x.sheet ? 'Du blätterst selbst, mit einem Wisch.' : 'Du tippst die Tasten direkt an.'} Du kannst das jederzeit ändern.</span></span></button>`, { onClose: () => { sound.init(); first(); } }); // danebengetippt: nur für jetzt, beim nächsten Mal wird wieder gefragt
    d.addEventListener('click', (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; saveSettings({ input: v }); closeDialog(); sound.init(); if (v === 'mic') hearing(x, true); first(); });
    return;
  }
  sound.init(); if (settings.input === 'mic') hearing(x, true); first();
}
// Antippen weckt ein pausiertes Mikrofon
const wakes = (el) => $('.stage', el).addEventListener('pointerdown', () => { if (earState === 'muted') { ear.stop(); ear.start(); } }, true);

function openBlatt(el, ctx) {
  const { song } = ctx;
  const change = (step, more) => { leavePractice(true); openPractice(el, { ...ctx, at: 0, back: null, enter: null, step, ...more }); };
  const x = live = openSheet(el, ctx, {
    live: (y) => live === y, state: () => earState, mask, unmask, views, hearing: (on) => hearing(x, on),
    expect: (all, now) => { if (earState === 'on') ear.setExpected(all, now, false); },
    // Zurück zum Üben: in denselben Schritt, aus dem sie kam, sonst mit dem ganzen Lied ab der gleichen Stelle
    view: (v, t) => { saveSettings({ view: v }); if (ctx.back) return change(ctx.back); const whole = ctx.nextSteps().find((s) => s.kind === 'concert'); change({ ...whole, mode: 'wait', hands: 'b' }, t > 0.01 ? { enter: () => t, enterText: 'Weiter ab hier.' } : {}); },
    practise: (spot, hands) => change({ id: 'stelle', kind: 'review', ...spot, hands, mode: 'wait', tempo: 0.5, help: 2 }, { spot, back: blattStep(song, { hands }) }),
  });
  wakes(el); x.run(); ready(x, x.first);
}

export function openPractice(el, ctx) {
  leavePractice(true); if (ctx.step.kind === 'blatt') return openBlatt(el, ctx);
  const { song } = ctx;
  el.innerHTML = `<header class="bar"><button class="round" id="p-back" aria-label="Zurück zum Lied">${icon('back')}</button>
    <div class="who"><h1>${esc(song.title)}</h1><p id="p-step"></p></div>
    ${views(settings.view)}
    <button class="tool" id="p-again" aria-label="Von vorn">${icon('again')}<span>Von vorn</span></button>
    <button class="tool" id="p-hear" aria-label="Vorspielen">${icon('play')}<span>Vorspielen</span></button>
    <button class="tool" id="p-skip" aria-label="Diesen Ton überspringen">${icon('skip')}<span id="p-weiter">Überspringen</span></button>
    <i class="ear" id="p-ear" title="Mikrofon" hidden></i>
    <button class="round" id="p-set" aria-label="Einstellungen">${icon('tune')}</button></header>
    <div class="line"><i id="p-line"></i></div>
    <div class="stage"><canvas aria-label="Klaviatur und Noten. Die Tasten lassen sich antippen." role="img"></canvas><p class="say off" id="p-say" aria-live="polite"></p></div>`;
  const stage = createStage($('canvas', el), { onKey: (m, down) => (down ? x.input(m, 'touch') : x.release(m, 'touch')) });
  stage.setSong(song); stage.setView(settings.view, false); stage.setSparks(settings.funken);

  const x = live = { el, stage, raf: 0, ses: null, step: ctx.step, custom: false, demo: null, tape: [], sayT: 0, stuck: 0, help: 3, glow: 1, glowAt: 0, last: null };
  const say = (t, ms = 0) => { const s = $('#p-say', el); clearTimeout(x.sayT); if (!t) { s.classList.add('off'); return; } s.textContent = t; s.classList.remove('off'); if (ms) x.sayT = setTimeout(() => s.classList.add('off'), ms); };
  const now = () => performance.now();

  const isGame = () => x.step.kind === 'kette' || x.step.kind === 'finale';
  // Derselbe Knopf überspringt beim Üben einen Ton und führt danach weiter. Wo es darauf ankommt, steht das Wort auch auf dem Handy da
  const skipSays = (t, show) => { $('#p-weiter', el).textContent = t; const b = $('#p-skip', el); b.classList.toggle('sagt', !!show); b.setAttribute('aria-label', t === 'Weiter' ? 'Weiter' : 'Diesen Ton überspringen'); };
  const reset = () => { skipSays('Überspringen'); clearTimeout(x.auto); clearTimeout(x.replay); closeDialog(); sound.stopAll(); x.stuck = 0; x.first = true; x.done = false; x.go = null; x.wants = ''; x.slips = 0; };
  function begin({ demo = false } = {}) {
    reset(); const st = x.step, listen = demo || st.kind === 'listen'; el.classList.toggle('spiel', isGame());
    if (st.kind === 'kette') { if (x.game?.id !== st.spiel) x.game = { id: st.spiel, on: onsets(song, st.from, st.to, st.hands) }, x.game.chain = createChain(x.game.on.length, { known: st.again ? x.game.on.length : 0 }); return round(); }
    x.game = null; x.phase = ''; if (st.kind === 'finale') beads(song.sections.map((s) => s.from)); else beads(null);
    x.ses = createSession({ song, from: st.from, to: st.to, hands: st.hands, mode: listen ? 'listen' : st.mode, tempo: st.tempo, accompany: st.kind === 'finale' || settings.accompany });
    x.demo = demo; x.tape = [];
    x.help = settings.help === 'auto' ? (listen ? 3 : st.help) : +settings.help; x.fade = settings.help === 'auto' && !listen ? fadeStart(x.help) : null; x.glow = x.help >= 3 ? 1 : 0; x.glowAt = now();
    stage.setSection(st.from, st.to); stage.setHands(st.hands); stage.setHelp(x.help); stage.setFingers(settings.help === 'auto' || settings.help === '3'); stage.setGlow(x.glow); stage.setExpected([]); stage.setPos(st.from);
    $('#p-step', el).textContent = (demo ? 'Zum Zuhören: ' : '') + ctx.stepName(st);
    hearButton(listen); $('#p-skip', el).style.visibility = listen || st.mode === 'steady' ? 'hidden' : '';
    x.ses.start(now()); if (ctx.enter && !demo) enter(); if (document.hidden) x.pause();
    if (!demo && innerWidth < 600 && innerHeight > innerWidth && (settings.quer || 0) < 3) { saveSettings({ quer: (settings.quer || 0) + 1 }); say('Dreh das Handy quer, dann siehst du mehr vom Klavier.', 4600); }
    else if (x.entered) { x.entered = false; say(ctx.enterText, 4200); }
    else say(listen ? (demo ? '' : 'Hör erst einmal zu.') : st.mode === 'steady' ? 'Ein Takt zum Einzählen, dann los.' : earState === 'on' ? 'Spiel einfach los. Ich höre zu und warte auf dich.' : 'Spiel einfach los. Ich warte auf dich.', listen ? 2600 : 3600);
  }
  // --- Spielmodus: eine Runde der Kette. Erst zeigt die App das neue Stück, dann ist sie dran
  const at = (i) => (i >= x.game.on.length ? x.step.to : x.game.on[i]);
  function round(show = true) {
    reset(); const st = x.step, g = x.game, r = (g.now = g.chain.next()), final = r.kind === 'final';
    if (!g.set) { g.set = true; stage.setSection(st.from, st.to); stage.setHands(st.hands); beads(g.on); }
    x.demo = false; x.fade = null; x.tape = []; x.phase = show && !final ? 'zeig' : 'du';
    const [a, b] = x.phase === 'zeig' ? r.demo : [r.from, r.to]; x.span = [at(a), at(b)]; stage.setSpan(at(Math.min(r.from, a)), at(r.to)); paint();
    x.ses = createSession({ song, from: x.span[0], to: x.span[1], hands: st.hands, mode: x.phase === 'zeig' ? 'listen' : 'wait', tempo: st.tempo, accompany: final && settings.accompany });
    x.help = settings.help === 'auto' ? (x.phase === 'zeig' || r.light ? 3 : final ? 1 : 2) : +settings.help; stage.setHelp(x.help); stage.setFingers(true); x.glow = 0; x.glowAt = now(); stage.setGlow(0); stage.setExpected([]); stage.setPos(x.span[0]);
    $('#p-step', el).textContent = ctx.stepName(st) + (final ? ', ohne Licht' : ''); hearButton(false); $('#p-skip', el).style.visibility = '';
    x.ses.start(now()); if (document.hidden) x.pause();
    say(x.phase === 'zeig' ? 'Hör zu' : final ? (st.again ? 'Das kennst du schon. Einmal ohne Licht.' : 'Und jetzt alles, ohne Licht.') : 'Du bist dran', x.phase === 'zeig' ? 1500 : final ? 3200 : 1400);
  }
  // Perlenreihe statt Fortschrittslinie: jede Perle ist ein Anschlag
  function beads(on) { const l = $('.line', el); x.beads = on; l.classList.toggle('perlen', !!on); l.innerHTML = on ? on.map(() => '<i></i>').join('') : '<i id="p-line"></i>'; l.style.setProperty('--n', on ? on.length : 1); }
  function paint(t) {
    if (!x.beads) return; const l = $('.line', el).children, g = x.game;
    if (t === undefined && g) { const r = g.now; for (let i = 0; i < l.length; i++) l[i].className = r.kind === 'final' ? '' : i < r.fresh ? 'fest' : i < r.to ? 'neu' : ''; return; }
    let i = x.beads.length - 1; while (i > 0 && x.beads[i] > t + 0.02) i--; l[i]?.classList.add('an');
  }
  // Die Band: spielt zu ihren Tönen und zur Begleitung, was schon dabei ist
  function band(n, ms, vel = 1) {
    const count = x.band || 0; if (!count) return; const same = song.notes.filter((o) => o.h === n.h && Math.abs(o.t - n.t) < 0.02).map((o) => o.m);
    for (const p of arrange(n, { count, ms, lowest: n.m === Math.min(...same), highest: n.m === Math.max(...same), beat: Math.abs(n.t - Math.round(n.t)) < 0.02 })) { sound.band(p.kind, p.m, { ms: p.ms, vel }); if (p.kind !== 'besen' && p.kind !== 'floete') mask(p.m); }
  }
  const withBand = () => x.step.kind === 'finale' || (x.game?.now?.kind === 'final' && x.phase === 'du');
  // Vom Anspielen her: an der Stelle weitermachen, an der sie gerade ist
  const enter = () => { const t = ctx.enter(); ctx.enter = null; x.custom = x.entered = true; stage.setPos(t); x.ses.seek(t, now()); };
  const hearButton = (on) => { const b = $('#p-hear', el); b.innerHTML = icon(on ? 'stop' : 'play') + `<span>${on ? 'Stopp' : 'Vorspielen'}</span>`; b.setAttribute('aria-label', on ? 'Stopp' : 'Vorspielen'); };

  // --- Eingaben von Tasten, Mikrofon oder Digitalpiano
  x.input = (m, source, vel = 0.75) => {
    if (live !== x || !x.ses || x.tip || (x.done && source === 'mic')) return; sound.init();
    if (source === 'touch') { sound.play(m, { vel }); mask(m); }
    const want = x.ses.expected.find((e) => e.m === m); x.tape.push([now(), m, vel, source === 'mic' ? 1.1 : 0]);
    stage.key(m, { held: source !== 'mic', good: !!want, h: want?.h });
    if (x.demo || x.step.kind === 'listen' || x.phase === 'zeig' || x.done) return;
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
      if (e.type === 'hit') { stage.mark(e.n, 'hit'); stage.pulse(e.n); const n = song.notes[e.n]; if (!x.first) x.stuck = 0; else { x.first = false; say(''); } if (x.lost) { x.lost = false; say(''); skipSays('Überspringen'); } if (x.beads) paint(n.t); if (withBand()) band(n, n.d / (song.bpm * x.step.tempo / 60000)); if (earState === 'on') stage.key(n.m, { good: true, h: n.h }); }
      else if (e.type === 'miss') stage.mark(e.n, 'miss');
      else if (e.type === 'play') { sound.play(e.m, { vel: e.vel ?? 0.6, dur: e.ms ? e.ms / 1000 : undefined }); stage.key(e.m, { good: true, h: e.h }); if (x.ses && (x.demo || x.step.kind === 'listen') && e.n !== undefined) stage.pulse(e.n); if (x.phase === 'zeig') { stage.pulse(e.n); paint(e.t); mask(e.m, Math.min(1400, (e.ms || 400) + 250)); } else mask(e.m); if (withBand() && e.n !== undefined) band(song.notes[e.n], e.ms || 500); }
      else if (e.type === 'beat') { sound.click(e.strong); }
      else if (e.type === 'step') { x.glowAt = now(); x.stuck = 0; if (x.help !== stageHelp()) stage.setHelp(x.help); }
      else if (e.type === 'wrong') { if (!x.first) x.slips += x.game && earState === 'on' ? 0.5 : 1; }
      else if (e.type === 'stuck') { x.stuck = e.level; if (e.level === 1 && !x.first) x.slips++; if (e.level === 2) { stage.setHelp(3); skipSays('Überspringen', true); x.lost = true; say(earState === 'on' && !x.last ? 'Ich höre dich noch nicht. Dreh das Klavier etwas lauter oder rück mich näher heran.' : 'Lass dir Zeit. Die leuchtende Taste ist dran.', earState === 'on' && !x.last ? 0 : 6000); } }
      else if (e.type === 'done') finish(e.stats);
    }
  }
  const stageHelp = () => stage.state.help;

  function frame(t) {
    if (live !== x) return; x.raf = requestAnimationFrame(frame);
    if (x.ses && !x.done) {
      x.ses.tick(t); events();
      if (x.ses && !x.done) {
        const demo = x.demo || x.step.kind === 'listen' || x.phase === 'zeig', exp = demo ? stage.sounding(x.ses.pos) : x.ses.expected, key = exp.map((e) => e.n).join(); if (key !== x.wants) { x.wants = key; stage.setExpected(exp); if (earState === 'on') ear.setExpected(demo ? [] : [...new Set([...exp, ...(x.ses.next || [])].map((e) => e.m))], demo ? [] : exp.map((e) => e.m), x.step.mode !== 'steady'); }
        const wait = t - x.glowAt, r = x.game?.now, aim = r && x.phase === 'du' && x.help < 3 ? (x.stuck || (exp.length && song.notes[exp[0].n].t >= at(r.fresh) - 0.02) ? 1 : 0) : x.stuck || x.help >= 3 ? 1 : x.help === 2 ? Math.min(1, Math.max(0, (wait - 1600) / 700)) : 0; x.glow += (aim - x.glow) * 0.18; if (Math.abs(aim - x.glow) < 0.01) x.glow = aim; stage.setGlow(x.glow);
        stage.setPos(x.ses.pos); if (!x.beads) $('#p-line', el).style.transform = `scaleX(${Math.min(1, Math.max(0, (x.ses.pos - x.step.from) / (x.step.to - x.step.from)))})`;
      }
    }
    unmask(t);
    const top = stage.view === 'score' ? stage.keyTop - 74 + 'px' : ''; if (top !== x.top) $('#p-say', el).style.top = x.top = top;
    stage.draw(t);
  }

  function finish(stats) {
    if (x.done) return; x.done = true; stage.setExpected([]); if (x.game) return roundDone(stats); hearButton(false); if (!x.beads) $('#p-line', el).style.transform = 'scaleX(1)';
    const st = x.step; if (x.demo) { x.auto = setTimeout(() => begin(), 700); return; }
    if (st.kind === 'finale') return won(stats, song.notes.length ? new Set(onsets(song, 0, song.length, st.hands)).size : 1);
    const silent = st.kind !== 'listen' && !stats.hits;
    if (x.heal && !silent) return healed(stats);
    if (x.tape.length > 3 && st.kind === 'concert') ctx.keepTape?.(x.tape.map((e) => [...e]));
    if (!x.custom && !silent) ctx.saveProgress(record(ctx.getProgress(), st, stats, ctx.day(), song));
    const steps = ctx.nextSteps(), base = (s) => String(s.id).replace(/\+\d+$/, ''), listen = st.kind === 'listen', open = (s) => s.state !== 'done' && !s.repeat && base(s) !== base(st), next = (listen && st.section != null && steps.find((s) => open(s) && s.section === st.section && s.kind !== 'listen')) || steps.find((s) => s.state === 'now' && base(s) !== base(st)) || steps.find(open) || null, good = listen || (stats.accuracy >= 0.8 && stats.missed <= Math.max(1, stats.hits * 0.12));
    if (listen && next) { x.auto = setTimeout(() => { x.step = next; x.custom = false; begin(); }, 600); return; }
    const concert = st.kind === 'concert', again = !good; x.weak = again && !silent ? (x.weak || 0) + 1 : 0;
    const spot = !silent && !listen && st.mode !== 'listen' && st.to - st.from > 4.5 ? snag(song, stats, st.from) : null, often = x.weak >= 3 && next;
    x.auto = setTimeout(() => {
      if (live !== x) return;
      const title = silent ? 'Ich habe nichts gehört.' : concert ? (good ? 'Das war dein Lied.' : 'Bis zum Schluss gespielt.') : again ? 'Schon nah dran.' : spot ? 'Fast alles sitzt.' : stats.accuracy > 0.97 && stats.flow < 0.75 ? 'Alle Töne richtig.' : stats.accuracy > 0.97 ? ['Das sitzt.', 'Wunderbar.', 'Ganz sicher gespielt.', 'So klingt es schön.'][ctx.nextSteps().filter((s) => s.state === 'done').length % 4] : 'Gut gemacht.';
      const plus = spot && !often ? ` ${bar(spot)} war noch knifflig.` : '', text = silent ? (earState === 'on' ? 'Dreh das Klavier etwas lauter oder rück mich näher heran. Mit Kopfhörern am Klavier höre ich dich nicht.' : 'Tippe die Tasten auf dem Bildschirm an, oder stell in den Einstellungen „am Klavier“ ein.') : (concert ? `„${esc(song.title)}“ von Anfang bis Ende. Du kannst dir jetzt anhören, wie es bei dir geklungen hat.${good ? ' Morgen kurz auffrischen, dann bleibt es.' : ''}` : often ? 'Lass die Stelle ruhig liegen und geh weiter. Morgen geht sie oft wie von selbst.' : again ? (spot ? '' : 'Noch einmal in Ruhe, etwas langsamer.') : (stats.accuracy > 0.97 && stats.flow < 0.75 ? 'Beim nächsten Mal etwas flüssiger. ' : '') + (next ? `Als Nächstes: ${esc(ctx.stepName(next))}.` : 'Du hast alle Schritte geschafft.')) + plus;
      const d = dialog(`<h2>${title}</h2><p>${text}</p><div class="acts">${silent ? '<button class="btn" data-a="again">Nochmal versuchen</button>' : again && spot && !often ? `<button class="btn" data-a="spot">${icon('play')}${bar(spot)} üben</button>` : (again && !often) || !next || concert ? `<button class="btn" data-a="again">${icon('again')}Nochmal</button>` : `<button class="btn ${again || spot ? '' : 'auto'}" data-a="next">${icon('play')}Weiter</button>`}${again && next && !often ? '<button class="btn quiet" data-a="next">Weiter</button>' : ''}${!again && spot ? `<button class="btn quiet" data-a="spot">${bar(spot)} üben</button>` : ''}${(!again && next && !concert) || often || (again && spot && !silent) ? '<button class="btn quiet" data-a="again">Nochmal</button>' : ''}${x.tape.length > 3 && (concert || !next) ? `<button class="btn quiet" data-a="tape">Anhören</button>${concert && ctx.gruss ? '<button class="btn quiet" data-a="gruss">Verschicken</button>' : ''}` : ''}<button class="btn quiet" data-a="leave">Übersicht</button></div>`, { onClose: () => { clearTimeout(x.auto); skipSays('Weiter', true); say('Wenn du bereit bist, tippe oben auf „Weiter“.'); } });
      const act = (a) => { clearTimeout(x.auto); if (a === 'spot') return heal(spot); if (a === 'again' && again && !silent) x.step = { ...st, tempo: Math.max(0.4, Math.round((st.tempo - 0.1) * 100) / 100), help: Math.min(3, (st.help ?? 2) + 1) }; if (a === 'next') x.weak = 0; if (a === 'tape') { playTape(); return; } if (a === 'gruss') return ctx.gruss(); closeDialog(); if (a === 'leave') ctx.leave(); else { if (a === 'next') { x.step = next; x.custom = false; } begin(); } };
      x.go = () => act(next ? 'next' : 'again'); $('#p-skip', el).style.visibility = '';
      d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act(a); });
      skipSays('Weiter'); if (!again && !spot && next && !concert) x.auto = setTimeout(() => act('next'), 6000);
    }, 900);
  }
  // Die Stelle, an der es gehakt hat: allein, langsam, zweimal sauber, dann zurück in den Zusammenhang
  const bar = (s) => ctx.stepName({ kind: 'review', from: s.from, to: s.to }).replace('Knifflige Stelle, ', '');
  function heal(spot, back = x.step) { x.heal = { back, custom: x.custom, left: 2, spot }; x.custom = true; x.step = { ...x.step, id: 'stelle', kind: 'review', from: spot.from, to: spot.to, mode: 'wait', tempo: 0.5, help: 2 }; begin(); }
  function healed(stats) {
    const h = x.heal, ok = stats.accuracy >= 0.9 && !stats.skipped && stats.stuck <= 1; if (ok) h.left--; h.runs = (h.runs || 0) + 1;
    x.auto = setTimeout(() => {
      if (live !== x) return; if (h.left > 0 && h.runs < 5) { begin(); say(ok ? 'Schön. Und gleich noch einmal.' : 'Noch einmal, ganz in Ruhe.', 2600); return; }
      const back = () => { if (h.back.kind === 'blatt') { leavePractice(true); return openPractice(el, { ...ctx, step: h.back, back: null, spot: null, at: h.spot.from }); } x.heal = null; x.step = h.back; x.custom = h.custom; x.weak = 0; begin(); };
      x.go = back; skipSays('Weiter'); const d = dialog(`<h2>${h.left > 0 ? 'Schon viel besser.' : `${bar(h.spot)} sitzt.`}</h2><p>Jetzt im Zusammenhang, dann merkst du den Unterschied.</p><div class="acts"><button class="btn" data-a="back">${icon('play')}Weiter</button><button class="btn quiet" data-a="more">Nochmal</button><button class="btn quiet" data-a="leave">Übersicht</button></div>`, { onClose: () => { skipSays('Weiter', true); } });
      d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeDialog(); if (a === 'leave') ctx.leave(); else if (a === 'back') back(); else { h.left = 1; h.runs = 0; begin(); } });
    }, 700);
  }
  function roundDone(stats) {
    if (x.phase === 'zeig') { x.auto = setTimeout(() => { if (live === x) round(false); }, 260); return; }
    const last = x.game.now.kind === 'final', r = x.game.chain.result({ slips: x.slips });
    if (last) return won(stats, x.game.on.length);
    if (r.again) say('Noch einmal, mit Licht.', 1300); else if (r.ok && x.game.chain.known >= 5) say(['Schön.', 'Genau so.', 'Sitzt.', 'Weiter.'][x.game.chain.known % 4], 900);
    x.auto = setTimeout(() => { if (live === x) round(); }, r.again ? 1100 : 750);
  }
  // Etappe oder Konzert geschafft
  function won(stats, n) {
    const st = x.step, got = stars({ slips: x.slips, flow: stats.flow }, n), h = st.hands, was = board(song, ctx.getProgress(), h), day = ctx.day();
    let p = award(ctx.getProgress(), st.spiel, got, day);
    // Was im Spiel gelernt ist, gilt auch im Lernweg
    if (st.kind === 'kette') p = record(p, { ...st, kind: h === 'b' ? 'both' : 'right', help: 1 }, stats, day, song);
    ctx.saveProgress(p); const b = board(song, p, h), joined = b.band > was.band ? BAND[b.band - 1] : null, next = b.next ? stageStep(b.next, h) : b.finale.stars ? null : finaleStep(song, h), more = !next && h === 'r';
    x.game = null; x.phase = ''; if (joined) { x.band = b.band; }
    x.auto = setTimeout(() => {
      if (live !== x) return; const final = st.kind === 'finale';
      const title = final ? 'Das war euer Konzert.' : joined ? `${joined === 'Streicher' ? 'Die Streicher sind' : joined === 'Besen' ? 'Das Schlagzeug ist' : ({ Bass: 'Der', Harfe: 'Die', Glockenspiel: 'Das', 'Flöte': 'Die' })[joined] + ' ' + joined + ' ist'} jetzt dabei.` : 'Etappe geschafft.';
      const text = got === 3 ? 'Ohne ein einziges Mal zu suchen.' : got === 2 ? 'Sicher gespielt.' : 'Bis zum Ende gekommen.', then = final ? (more ? ' Wenn du magst, kommt jetzt die linke Hand dazu.' : '') : next?.kind === 'finale' ? ' Alle sind da. Jetzt kommt das Konzert.' : '';
      const d = dialog(`<div class="sterne" aria-label="${got} von 3 Sternen">${[1, 2, 3].map((i) => `<i class="${i <= got ? 'voll' : ''}" style="--i:${i}">${icon('star')}</i>`).join('')}</div><h2>${title}</h2><p>${text}${then}</p>${b.total ? `<div class="band">${BAND.slice(0, b.total).map((k, i) => `<span class="${i < b.band ? 'da' : ''} ${k === joined ? 'neu' : ''}">${k === 'Besen' ? 'Schlagzeug' : k}</span>`).join('')}</div>` : ''}<div class="acts">${next || more ? `<button class="btn" data-a="next">${icon('play')}${next?.kind === 'finale' ? 'Zum Konzert' : more ? 'Mit beiden Händen' : 'Weiter'}</button>` : ''}<button class="btn quiet" data-a="hear">So klingt ihr zusammen</button><button class="btn quiet" data-a="again">Nochmal</button><button class="btn quiet" data-a="leave">Übersicht</button></div>`, { onClose: () => { skipSays('Weiter', true); say('Wenn du bereit bist, tippe oben auf „Weiter“.'); } }); skipSays('Weiter');
      const act = (a) => { clearTimeout(x.auto); if (a === 'leave') { closeDialog(); return ctx.leave(); } if (a === 'hear') return together(d); if (a === 'next') x.step = next || stageStep(board(song, ctx.getProgress(), 'b').next || board(song, ctx.getProgress(), 'b').stages[0], 'b'); x.band = board(song, ctx.getProgress(), x.step.hands).band; begin(); };
      x.go = () => act(next || more ? 'next' : 'again');
      d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act(a); });
      if (joined) together(d, true);
    }, 700);
  }
  // Hörprobe: der Abschnitt mit allen, die schon dabei sind
  function together() {
    clearTimeout(x.replay); sound.stopAll(); const st = x.step, ses = createSession({ song, from: st.from, to: Math.min(st.to, st.from + 24), hands: 'b', mode: 'listen', tempo: 0.95 }); ses.start(now());
    const tick = () => { if (live !== x || !$('#dialog').firstChild) return sound.stopAll(); ses.tick(now()); for (const e of ses.drain()) { if (e.type === 'play') { sound.play(e.m, { vel: e.vel, dur: e.ms / 1000 }); mask(e.m); band(song.notes[e.n], e.ms); } if (e.type === 'done') return; } x.replay = setTimeout(tick, 16); }; tick();
  }
  function playTape() { clearTimeout(x.replay); sound.stopAll(); const t0 = x.tape[0][0], tape = x.tape; let i = 0; const go = () => { if (live !== x) return; const at = tape[i][0]; while (i < tape.length && tape[i][0] - at < 12) { sound.play(tape[i][1], { vel: tape[i][2], dur: tape[i][3] || 0.6 }); stage.key(tape[i][1], {}); i++; } if (i < tape.length) x.replay = setTimeout(go, Math.min(2500, tape[i][0] - at)); }; go(); void t0; }

  // --- Knöpfe
  $('#p-back', el).onclick = ctx.leave;
  $('#p-again', el).onclick = () => { sound.init(); if (x.game) x.game = null; begin(); };
  $('#p-hear', el).onclick = () => { sound.init(); if (x.game && !x.done) return round(); if (x.demo || (x.step.kind === 'listen' && !x.done)) { if (x.demo) begin(); else finish(x.ses.stats); } else begin({ demo: true }); };
  $('#p-skip', el).onclick = () => { sound.init(); if (x.done && x.go) return x.go(); if (x.phase === 'zeig' && !x.done) return finish(x.ses.stats); if (x.ses && !x.done) { say(''); x.first = false; if (x.game) x.slips++; x.ses.skip(now()); } };
  onSeg(el, 'Ansicht', (v) => {
    if (v !== 'blatt') { saveSettings({ view: v }); stage.setView(v); return; }
    const at = song.bars.filter((b) => b <= (x.done ? 0 : x.ses?.pos ?? 0) + 0.01).pop() ?? 0; leavePractice(true);
    openPractice(el, { ...ctx, step: blattStep(song), back: x.custom || isGame() ? null : x.step, at, enter: null });
  });
  $('#p-set', el).onclick = options;

  function options() {
    if (x.done && !x.go) return; // gleich geht es von selbst weiter
    x.pause(); const st = x.step, tempo = Math.round(st.tempo * 100);
    const d = dialog(`<h2>So übst du</h2>
      ${isGame() ? '' : `<div class="opt"><span>Hände</span>${seg('Hände', st.hands, [['l', 'Links'], ['b', 'Beide'], ['r', 'Rechts']])}</div>
      <div class="opt"><span>Die App</span>${seg('Modus', st.mode === 'steady' ? 'steady' : 'wait', [['wait', 'wartet auf dich'], ['steady', 'hält den Takt']])}</div>`}
      <div class="opt"><span>Tempo</span><label class="slide"><input id="o-tempo" type="range" min="30" max="120" step="5" value="${tempo}" aria-label="Tempo in Prozent"><output>${tempo} %</output></label></div>
      <div class="opt"><span>Hilfe</span>${seg('Hilfe', settings.help, [['auto', 'Automatisch'], ['3', 'Viel'], ['1', 'Nur Namen'], ['0', 'Keine']])}</div>
      <div class="opt"><span>Effekt bei fallenden Noten</span>${seg('Effekt', settings.funken, [['true', 'An'], ['false', 'Aus']])}</div>
      <div class="opt"><span>Andere Hand spielt mit</span>${seg('Begleitung', settings.accompany, [['true', 'Ja'], ['false', 'Nein']])}</div>
      <div class="opt"><span>Ich spiele</span>${seg('Eingabe', settings.input === 'mic' && earState === 'off' ? 'touch' : settings.input || 'touch', [['mic', 'am Klavier'], ['touch', 'auf dem Bildschirm']])}</div>
      <div class="opt"><span>Lautstärke</span><label class="slide"><input id="o-vol" type="range" min="0" max="100" step="5" value="${Math.round(settings.volume * 100)}" aria-label="Lautstärke"><output>${Math.round(settings.volume * 100)} %</output></label></div>
      ${midiOn ? '<p>Dein Digitalpiano ist verbunden.</p>' : ''}<div class="acts"><button class="btn">Fertig</button></div>`, { onClose: apply });
    const next = { ...st }; let changed = false; const set = (k, v) => { if (next[k] !== v) { next[k] = v; changed = true; } };
    if (!isGame()) { onSeg(d, 'Hände', (v) => set('hands', v)); onSeg(d, 'Modus', (v) => set('mode', v)); }
    onSeg(d, 'Hilfe', (v) => { saveSettings({ help: v }); changed = changed || 'soft'; }); onSeg(d, 'Begleitung', (v) => { saveSettings({ accompany: v === 'true' }); changed = changed || 'soft'; });
    onSeg(d, 'Effekt', (v) => { saveSettings({ funken: v === 'true' }); stage.setSparks(settings.funken); });
    onSeg(d, 'Eingabe', (v) => { saveSettings({ input: v }); hearing(x, v === 'mic'); });
    $('#o-tempo', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; set('tempo', e.target.value / 100); };
    $('#o-vol', d).oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value + ' %'; saveSettings({ volume: e.target.value / 100 }); sound.setVolume(settings.volume); };
    $('.acts .btn', d).onclick = () => { closeDialog(); apply(); };
    function apply() {
      if (live !== x) return;
      if (changed) { if (changed === true) { x.heal = null; const own = next.hands !== st.hands || next.mode !== st.mode; x.custom ||= own; if (own && next.kind === 'listen') { next.kind = 'both'; if (next.mode === 'listen') next.mode = 'wait'; } x.step = isGame() ? next : { ...next, kind: next.hands !== st.hands ? { r: 'right', l: 'left', b: 'both' }[next.hands] : next.kind }; } begin(); }
      else x.resume();
    }
  }

  // Beim ersten Mal erklären Sprechblasen die Knöpfe, erst danach geht es los
  function first() {
    if (ctx.spot) return heal(ctx.spot, ctx.back);
    begin(); if (ctx.enter || x.entered || x.custom) return; const k = x.step.kind;
    x.tip = tips(el, [
      ...(k === 'kette' ? [['reihe', '.line.perlen', 'Deine Reihe', 'Jeder Punkt ist ein Ton. Ich spiele ein paar vor, du spielst sie nach, und die Reihe wächst.']] : []),
      ...(k === 'finale' ? [['konzert', '.line.perlen', 'Du gibst das Tempo vor', 'Die Band wartet auf dich. Ihre Instrumente erklingen erst, wenn du den nächsten Ton spielst.']] : []),
      ['vorspielen', '#p-hear', 'Vorspielen', k === 'listen' ? 'Hier hältst du das Vorspielen an.' : 'Ich spiele dir die Stelle noch einmal vor, so oft du magst.'],
      ['skip', '#p-skip', 'Überspringen', 'Kommst du an einem Ton nicht weiter, geht es hier trotzdem weiter.'],
      ['ansicht', '[data-seg="Ansicht"]', 'Drei Ansichten', 'Fallende Noten, Noten mit Tasten, oder nur das Notenblatt zum Selbstspielen. Wechsle, wann du willst.'],
      ['tempo', '#p-set', 'Einstellungen', 'Hier stellst du Tempo, Hilfe und Lautstärke ein.'],
    ], () => { x.tip = false; if (live === x) begin(); });
    if (x.tip) { x.pause(); say(''); }
  }
  x.say = say; wakes(el); x.slim = (v) => stage.setSlim(v);
  x.band = isGame() ? board(song, ctx.getProgress(), x.step.hands).band : 0;
  if (location.hostname === '127.0.0.1') globalThis.__ueben = x; // nur für Tests
  x.raf = requestAnimationFrame(frame); ready(x, first);
}
