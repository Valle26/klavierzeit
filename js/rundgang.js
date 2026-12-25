// Der Rundgang beim ersten Start: zeigt alles an einem echten Lied, zum Hören und Mitmachen. Jederzeit zu überspringen, später auf der Startseite wieder zu finden.
import { createStage, melodyArt } from './stage.js';
import { createSession } from './engine.js';
import { struck, preview } from './music.js';
import { sound } from './sound.js';
import { ohr } from './practice.js';
import { arrange } from './spiel.js';
import { read, write, settings, saveSettings } from './store.js';
import { $, $$, icon, seg, onSeg } from './ui.js';

const NAMES = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
const TRACKS = [['klavier', 'Du'], ['bass', 'Bass'], ['harfe', 'Harfe'], ['streicher', 'Streicher'], ['glocke', 'Glockenspiel'], ['floete', 'Flöte'], ['besen', 'Schlagzeug']];
let on = null;

function still(x) { cancelAnimationFrame(x.raf); clearTimeout(x.wait); x.ses = null; x.stage?.destroy(); x.stage = null; sound.stopAll(); }
export function leaveTour() { if (!on) return; const x = on; on = null; still(x); ohr.close(); document.removeEventListener('visibilitychange', x.sleep); x.el.textContent = ''; }

export function openTour(el, ctx) {
  leaveTour();
  const { song } = ctx, kept = read('rundgang', null), now = () => performance.now();
  // Erlaubt sie das Mikrofon, kann die Seite neu laden: dann dort weitermachen, wo sie danach gefragt wurde
  const x = on = { el, raf: 0, i: kept && Date.now() - kept.t < 120000 ? Math.min(kept.i, 2) : 0, view: read('settings', null)?.view || 'roll', heard: false };
  el.innerHTML = `<header class="bar"><button class="round" id="t-back" aria-label="Zurück">${icon('back')}</button><span class="weg" role="img"></span><button class="tool lass" id="t-weg">Überspringen</button></header>
    <div class="worte"><div aria-live="polite"><h1></h1><p></p><div class="extra"></div></div><div class="acts"></div></div><div class="bild"></div>`;
  const h1 = $('h1', el), p = $('.worte p', el), extra = $('.extra', el), acts = $('.acts', el), bild = $('.bild', el), weg = $('.weg', el);
  const say = (a, b) => { if (h1.textContent !== a) h1.textContent = a; if (p.innerHTML !== b) p.innerHTML = b; };
  const buttons = (...list) => { acts.innerHTML = list.map(([a, t, quiet, ic]) => `<button class="btn ${quiet ? 'quiet' : ''}" data-a="${a}">${ic ? icon(ic) : ''}${t}</button>`).join(''); };
  const seen = () => saveSettings({ rundgang: 1 });
  const show = (i) => { still(x); x.i = i; write('rundgang', { i, t: Date.now() }); if (i !== 3) ohr.close(); extra.textContent = bild.textContent = ''; bild.className = 'bild'; weg.innerHTML = STEPS.map((_, k) => `<i class="${k < i ? 'da' : k === i ? 'jetzt' : ''}"></i>`).join(''); weg.setAttribute('aria-label', `Schritt ${i + 1} von ${STEPS.length}`); $('#t-back', el).style.visibility = i ? '' : 'hidden'; $('#t-weg', el).style.visibility = i === STEPS.length - 1 ? 'hidden' : ''; el.dataset.schritt = i; STEPS[i](); };
  const next = () => show(x.i + 1);
  const DO = { next, skip: () => { seen(); ctx.leave(); }, list: () => { seen(); ctx.done(); ctx.leave(); }, first: () => { seen(); ctx.done(); ctx.play(song.id); },
    piano: () => { saveSettings({ input: 'mic' }); next(); }, touch: () => { saveSettings({ input: 'touch' }); if (x.i === 3) { ohr.close(); play(); } else next(); } };
  acts.onclick = (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { sound.init(); sound.setVolume(settings.volume); sound.load().catch(() => {}); DO[a]?.(); } };
  $('#t-weg', el).onclick = DO.skip; $('#t-back', el).onclick = () => { sound.init(); show(x.i - 1); };
  x.sleep = () => { if (document.hidden) { x.ses?.pause(now()); sound.stopAll(); } else x.ses?.resume(now()); }; document.addEventListener('visibilitychange', x.sleep);

  // ---------- Bühne mit Klaviatur, wie in der Übung
  function stage(hands, to, onKey) {
    bild.innerHTML = '<canvas role="img" aria-label="Klaviatur und Noten"></canvas>'; const s = x.stage = createStage($('canvas', bild), { onKey }); s.setSparks(settings.funken);
    if (location.hostname === '127.0.0.1') globalThis.__tasten = (m) => { const g = s.geo(), k = g.key.get(m), r = $('canvas', bild).getBoundingClientRect(); return [r.left + k.x + k.w / 2, r.top + g.top + k.h * 0.85]; }; // nur für Tests
    s.setSong(song); s.setView(x.view, false); s.setSection(0, to); s.setHands(hands); s.setHelp(3); s.setFingers(true); s.setGlow(1); s.setPos(0); return s;
  }
  const loop = (fn) => { const frame = (t) => { if (on !== x) return; x.raf = requestAnimationFrame(frame); fn(t); x.stage?.draw(t); }; x.raf = requestAnimationFrame(frame); };
  const begin = (opt) => { x.ses = createSession({ song, from: 0, ...opt }); x.ses.start(now()); if (document.hidden) x.ses.pause(now()); };

  function hello() {
    say('Willkommen an deinem Klavier.', 'Ich zeige dir in ein paar Minuten alles, was du brauchst. Du kannst gleich mitspielen.');
    bild.classList.add('melodie'); bild.innerHTML = melodyArt(preview(song), { w: 900, h: 260, pad: 20 }); $$('rect', bild).forEach((r, i) => r.style.setProperty('--i', i));
    buttons(['next', 'Los geht’s']);
  }

  function reading() {
    const text = () => say('So liest du mit.', `<b class="r">Blau</b> ist deine rechte Hand, <b class="l">Orange</b> die linke. Die Zahl nennt den Finger, 1 ist der Daumen. ${x.view === 'roll' ? 'Die Töne fallen auf die Taste, die dran ist.' : 'Was dran ist, ist im Notenheft markiert.'}`);
    const to = song.sections[1]?.to || song.length, s = stage('b', to, () => {}), run = () => begin({ to, hands: 'b', mode: 'listen', tempo: 0.8, accompany: true });
    buttons(['next', 'Weiter']); const low = innerHeight <= 460 && innerWidth > 600, wo = low ? acts.appendChild(document.createElement('div')) : extra; // im Handy-Querformat braucht das Notenheft die Höhe
    text(); wo.innerHTML = seg('Ansicht', x.view, [['roll', 'Fallend'], ['score', 'Notenheft']]); onSeg(wo, 'Ansicht', (v) => { x.view = v; saveSettings({ view: v }); s.setView(v); text(); });
    run();
    loop((t) => {
      if (!x.ses) return; x.ses.tick(t);
      for (const e of x.ses.drain()) { if (e.type === 'play') { sound.play(e.m, { vel: e.vel ?? 0.6, dur: e.ms ? e.ms / 1000 : undefined }); s.key(e.m, { good: true, h: e.h }); if (e.n !== undefined) s.pulse(e.n); } else if (e.type === 'done') { x.wait = setTimeout(() => { if (on === x && x.stage === s) { s.setSection(0, to); run(); } }, 1500); } }
      s.setExpected(s.sounding(x.ses.pos)); s.setPos(x.ses.pos);
    });
  }

  function place() {
    saveSettings({ view: x.view });
    say('Stell mich aufs Notenpult.', 'Am besten quer. Ich höre über das Mikrofon, was du spielst. Dafür muss das Klavier laut aus den Lautsprechern klingen, ohne Kopfhörer. Gleich fragt das Gerät, ob ich zuhören darf. Nichts wird aufgenommen oder verschickt.');
    bild.classList.add('pult'); const keys = Array.from({ length: 28 }, (_, i) => i);
    bild.innerHTML = `<svg viewBox="0 0 640 300" aria-hidden="true"><rect class="geraet" x="190" y="14" width="260" height="176" rx="18"/><g class="toene">${[[222, 108, 34], [262, 92, 34], [302, 76, 34], [342, 60, 34], [382, 44, 44]].map(([a, b, w]) => `<rect x="${a}" y="${b}" width="${w}" height="12" rx="6"/>`).join('')}</g><path class="pultlinie" d="M150 198H490"/><rect class="korpus" x="20" y="198" width="600" height="92" rx="14"/><g class="tasten">${keys.map((i) => `<rect x="${40 + i * 20}" y="222" width="19" height="56" rx="3"/>`).join('')}</g><g class="schwarz">${keys.filter((i) => ![2, 6].includes(i % 7)).slice(0, -1).map((i) => `<rect x="${53.5 + i * 20}" y="222" width="12" height="34" rx="2.5"/>`).join('')}</g></svg>`;
    buttons(['piano', 'Am Klavier spielen'], ['touch', 'Auf dem Bildschirm', true]);
  }

  // Die ersten sechs Töne. Zugleich die Hörprobe: Kommt nichts an, sagt die App, woran es liegen kann
  function play() {
    still(x); const mic = settings.input === 'mic', to = song.sections[0].to, own = struck(song).filter((n) => n.h === 'r' && n.t < to - 0.01), first = own[0], count = own.length; let state = mic ? 'asking' : 'touch', at = now(), hits = 0, done = false, wants = '', off = 0, told = false; const quiet = new Map();
    const hush = (m) => { if (!mic) return; quiet.set(m, now() + 1200); ohr.mask([...quiet.keys()]); };
    const s = stage('r', to, (m, down) => { if (!down) { s.keyUp(m); x.ses?.noteOff(m, now()); return; } sound.init(); sound.play(m, { vel: 0.75 }); hush(m); input(m, 'touch'); });
    const name = NAMES[first.m % 12], ask = () => { at = now(); say(`Spiel das ${name}.`, `Es ist die leuchtende Taste${mic ? '' : ' auf dem Bildschirm'}. Lass dir Zeit, ich warte auf dich.`); buttons(['next', 'Weiter', true]); };
    const deaf = (why) => { state = 'deaf'; told = true; say('Ich kann gerade nicht zuhören.', why === 'denied' ? 'Das Mikrofon ist noch nicht erlaubt. Du kannst jetzt auf dem Bildschirm weiterspielen und es später freigeben.' : 'Hier gibt es keinen Zugriff auf das Mikrofon. Du kannst auf dem Bildschirm weiterspielen.'); buttons(['touch', 'Auf dem Bildschirm'], ['piano3', 'Nochmal', true]); };
    DO.piano3 = () => { ohr.close(); play(); };
    function input(m, source) {
      if (on !== x || x.stage !== s || done || !x.ses) return; const want = x.ses.expected.find((e) => e.m === m); s.key(m, { held: source === 'touch', good: !!want, h: want?.h }); x.ses.noteOn(m, now(), source);
      if (want) { hits++; off = 0; at = now(); if (hits === 1) { x.heard = source === 'mic'; say(source === 'mic' ? 'Ich höre dich.' : 'Genau so.', 'Spiel weiter, immer die leuchtende Taste.'); buttons(['next', 'Weiter', true]); } return; }
      const e = x.ses.expected[0]; if (!e || (source === 'mic' && ++off < (hits ? 2 : 1))) return; at = now();
      say(m % 12 === e.m % 12 ? `Das ist ein ${NAMES[m % 12]}, nur in einer anderen Lage.` : `Das war ein ${NAMES[m % 12]}.`, m % 12 === e.m % 12 ? `Das gesuchte ${NAMES[e.m % 12]} liegt weiter ${m > e.m ? 'links' : 'rechts'}. Es leuchtet auf der Klaviatur.` : 'Falsche Töne machen nichts. Weiter geht es, wenn die leuchtende Taste kommt.');
    }
    begin({ to, hands: 'r', mode: 'wait', tempo: 0.7, accompany: false });
    if (mic) {
      say('Darf ich zuhören?', 'Tippe auf „Erlauben“. Nichts wird aufgenommen oder verschickt.'); buttons(['touch', 'Lieber auf dem Bildschirm', true]);
      ohr.open({ onNote: (m) => input(m, 'mic'), onLevel: () => {}, onState: (z) => { if (on !== x || x.stage !== s) return; if (z === 'on') { if (state !== 'on') { state = 'on'; if (!hits) ask(); } } else if (['denied', 'unavailable', 'error'].includes(z)) x.wait = setTimeout(() => { if (on === x && x.stage === s && state !== 'on') deaf(z); }, z === 'denied' ? 900 : 0); } });
    } else ask();
    loop((t) => {
      if (!x.ses) return; x.ses.tick(t);
      for (const e of x.ses.drain()) if (e.type === 'hit') { s.mark(e.n, 'hit'); s.pulse(e.n); }
      if (!done && hits >= count) {
        done = true; s.setPos(x.ses.pos); s.setExpected([]); say('Dein erstes Stück.', 'Das war der Anfang von „Alle meine Entchen“. So geht jedes Lied: Ich warte auf jeden Ton. Hängst du einmal fest, tippst du oben auf „Überspringen“.'); buttons(['next', 'Weiter']); }
      if (done) return;
      const exp = x.ses.expected, key = exp.map((e) => e.n).join(); if (key !== wants) { wants = key; s.setExpected(exp); if (mic) ohr.near([...new Set([...exp, ...(x.ses.next || [])].map((e) => e.m))]); }
      s.setPos(x.ses.pos); if (quiet.size) { let ch = false; for (const [m, end] of quiet) if (end < t) { quiet.delete(m); ch = true; } if (ch) ohr.mask([...quiet.keys()]); }
      if (state === 'on' && !told && t - at > 11000) { if (hits) { at = t; return; } told = true; say('Ich höre dich noch nicht.', 'Dreh das Klavier etwas lauter oder rück mich näher heran. Stecken Kopfhörer am Klavier, zieh sie heraus. Dann spiel die leuchtende Taste.'); buttons(['next', 'Weiter', true], ['touch', 'Auf dem Bildschirm', true]); }
    });
  }

  function ways() {
    say('Lernen oder Spielen?', 'Beides bringt dir dasselbe Lied bei, und bei jedem Lied kannst du oben umschalten. Dort findest du auch das Notenblatt: nur Noten und Finger, und du spielst ganz für dich.');
    const row = (list) => `<span class="folge">${list.map((w, i) => `<span style="--i:${i}"><i></i>${w}</span>`).join('')}</span>`;
    bild.classList.add('wege'); bild.innerHTML = `<button class="weg2" data-m="lernen"><b>Lernen</b><span class="mute">Schritt für Schritt. Erst zuhören, dann jede Hand für sich, dann beide zusammen.</span>${row(['Hören', 'Rechts', 'Links', 'Beide'])}</button>
      <button class="weg2" data-m="spiel"><b>Spielen</b><span class="mute">Ich spiele ein paar Töne vor, du spielst sie nach, und die Reihe wächst. Dafür gibt es Sterne und eine Band.</span><span class="perlen2">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span><span class="punkte">${[0, 1, 2].map((i) => `<i class="voll" style="--i:${i}">${icon('star')}</i>`).join('')}</span></button>`;
    const mark = () => $$('.weg2', bild).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === settings.modus)); mark();
    $$('.weg2', bild).forEach((b) => (b.onclick = () => { saveSettings({ modus: b.dataset.m }); mark(); }));
    buttons(['next', 'Weiter']);
  }

  // Die Band als Partitur: je Instrument eine Zeile, zum Ein- und Ausschalten
  function bandstand() {
    say('Deine Band spielt mit.', 'Beim Spielen ist jedes Lied in Etappen geteilt. Mit den Etappen kommen Instrumente dazu, und am Ende spielt ihr zusammen ein Konzert. Hör zu, wie sie einsteigen, oder tippe eines an.');
    const notes = struck(song), q = 60000 / song.bpm / 0.9, len = song.length, parts = {}; TRACKS.forEach(([k]) => (parts[k] = []));
    for (const n of notes) { const same = notes.filter((o) => o.h === n.h && Math.abs(o.t - n.t) < 0.02).map((o) => o.m); if (n.h === 'r') parts.klavier.push({ t: n.t, d: n.d, m: n.m }); for (const a of arrange(n, { count: 6, ms: n.d * q, lowest: n.m === Math.min(...same), highest: n.m === Math.max(...same), beat: Math.abs(n.t - Math.round(n.t)) < 0.02 })) parts[a.kind].push({ t: n.t, d: a.kind === 'besen' || a.kind === 'glocke' ? 0.3 : n.d, m: a.m, ms: a.ms }); }
    const line = (list) => { const ms = list.map((n) => n.m), lo = Math.min(...ms), sp = Math.max(...ms) - lo; return `<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">${list.map((n) => `<rect x="${(n.t / len * 1000).toFixed(1)}" y="${(sp ? 30 - (n.m - lo) / sp * 26 : 17).toFixed(1)}" width="${Math.max(5, n.d / len * 1000 - 4).toFixed(1)}" height="6" rx="3"/>`).join('')}</svg>`; };
    bild.classList.add('partitur'); bild.innerHTML = TRACKS.map(([k, name]) => `<button class="spur" data-k="${k}" aria-pressed="${k === 'klavier'}" ${k === 'klavier' ? 'disabled' : ''}><b>${name}</b><span>${line(parts[k])}</span></button>`).join('') + '<span class="zeiger"><i></i></span>';
    const inn = new Set(), all = TRACKS.slice(1).map(([k]) => k), mark = () => $$('.spur', bild).forEach((b) => b.dataset.k !== 'klavier' && b.setAttribute('aria-pressed', inn.has(b.dataset.k))); let self = true, t0 = now() + 500, last = -0.01, joined = 0;
    bild.onclick = (e) => { const k = e.target.closest('.spur')?.dataset.k; if (!k || k === 'klavier') return; sound.init(); self = false; inn.has(k) ? inn.delete(k) : inn.add(k); mark(); };
    buttons(['next', 'Weiter']); const pin = $('.zeiger i', bild); x.ses = { pause() { x.held = now(); }, resume() { if (x.held) t0 += now() - x.held; x.held = 0; } }; x.held = document.hidden ? now() : 0;
    loop((t) => {
      if (x.held) return; const pos = (t - t0) / q; if (pos < 0) return;
      const want = Math.min(6, Math.floor((joined + pos) / 4)); if (self && inn.size < want) { inn.add(all[inn.size]); mark(); }
      for (const n of notes) if (n.t > last && n.t <= pos) sound.play(n.m, { vel: n.h === 'r' ? 0.62 : 0.4, dur: n.d * q / 1000 });
      for (const k of inn) for (const n of parts[k]) if (n.t > last && n.t <= pos) sound.band(k, n.m, { ms: n.ms });
      last = pos; pin.style.transform = `translateX(${Math.min(1, pos / len) * 100}%)`;
      if (pos > len + 1) { joined += len; t0 = t + 300; last = -0.01; }
    });
  }

  function finding() {
    say('Und so findest du dein Lied.', 'Den Rundgang kannst du jederzeit wiederholen. Er steht unten auf der Startseite.');
    const HOW = [['such', 'Suchen', 'Tippe ein, was dir einfällt: einen Titel, einen Komponisten oder einfach „Weihnachten“.'], ['taste', 'Anspielen', 'Du weißt nicht, wie es heißt? Spiel ein paar Töne am Klavier, ich erkenne das Lied und spiele mit.'], ['plus', 'Eigene Noten', 'Hast du Noten als MusicXML oder MIDI, kannst du sie importieren.']];
    const SVG = { such: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.6 15.6 5 5"/></svg>', taste: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9.2 5v14M14.8 5v14M7.6 5v7h3.2V5M13.2 5v7h3.2V5"/></svg>', plus: icon('plus') };
    bild.classList.add('finden'); bild.innerHTML = HOW.map(([i, b, t]) => `<div>${SVG[i]}<span><b>${b}</b><span class="mute">${t}</span></span></div>`).join('');
    buttons(['first', 'Erstes Lied spielen', false, 'play'], ['list', 'Alle Lieder', true]); seen();
  }

  const STEPS = [hello, reading, place, play, ways, bandstand, finding];
  show(x.i);
}
export const tourAtStart = () => !!on && on.i === 0;
