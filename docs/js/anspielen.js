// „Anspielen“: Sie spielt am Klavier los, die App findet das Lied und die Stelle und spielt mit. Weiterspielen heißt ja, kein Tippen nötig.
import { createMatcher, decide, transpose } from './erkennen.js';
import { ohr } from './practice.js';
import { sound } from './sound.js';
import { settings, saveSettings } from './store.js';
import { $, icon, esc } from './ui.js';

let on = null;
export function leaveTry() { if (!on) return; const x = on; on = null; cancelAnimationFrame(x.raf); x.see.disconnect(); if (!x.given) ohr.close(); x.el.textContent = ''; }

export async function openTry(el, ctx) {
  leaveTry();
  el.innerHTML = `<header class="bar"><button class="round" id="a-back" aria-label="Zurück zur Suche">${icon('back')}</button><span style="flex:1"></span><i class="ear" id="a-ear" hidden></i></header>
    <div class="worte"><div aria-live="polite"><h1>Spiel einfach los.</h1><p></p></div><div class="acts" hidden><button class="btn quiet" data-a="nein">Etwas anderes</button><button class="btn" data-a="ja">${icon('play')}Mitspielen</button></div></div>
    <div class="bild"><canvas role="img" aria-label="Deine gespielten Töne"></canvas></div>`;
  const cv = $('canvas', el), c = cv.getContext('2d'), h1 = $('h1', el), p = $('.worte p', el), acts = $('.acts', el), dot = $('#a-ear', el);
  const x = on = { el, raf: 0, notes: [], found: null, song: null, given: false, not: new Set(), cam: 0, mid: 66, seen: 0 };
  const say = (a, b) => { h1.textContent = a; p.textContent = b; };
  $('#a-back', el).onclick = ctx.leave;
  acts.onclick = (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'wieder') { ohr.close(); openTry(el, ctx); } else if (a === 'suche') ctx.leave(); else if (a === 'ja') { sound.init(); go(); } else if (a === 'nein') { x.not.add(x.found.id); reset(); } };
  const reset = () => { x.found = x.song = null; x.notes = []; x.cam = 0; x.match?.reset(); acts.hidden = true; h1.classList.remove('ist'); start(); };
  const start = () => say('Spiel einfach los.', 'Ein paar Töne aus einem Lied genügen. Ich finde es und spiele mit.');
  say('Einen Moment …', '');

  const deaf = (a, b) => { x.deaf = true; say(a, b); acts.innerHTML = '<button class="btn" data-a="wieder">Nochmal</button><button class="btn quiet" data-a="suche">Zur Suche</button>'; acts.hidden = false; };

  // Lieder laden und Mikrofon öffnen (noch im selben Tipp, sonst schweigt das iPad später)
  sound.init(); sound.load().catch(() => {});
  ohr.open({
    onNote: (m, t) => note(m, t),
    onLevel: (v) => { dot.style.transform = `scale(${1 + Math.min(1, v * 1.6)})`; },
    onState: (s) => { if (on !== x) return; dot.hidden = s !== 'on' && s !== 'asking'; dot.classList.toggle('on', s === 'on'); if (s === 'on') { saveSettings({ input: 'mic' }); if (x.match) start(); } else if (['denied', 'unavailable', 'error'].includes(s)) deaf('Ich kann gerade nicht zuhören.', s === 'denied' ? 'Das Mikrofon ist für diese Seite nicht erlaubt. In Safari kannst du es links in der Adresszeile freigeben.' : 'Hier gibt es keinen Zugriff auf das Mikrofon. Das Lied findest du auch über die Suche.'); else if (s === 'asking') say('Darf ich zuhören?', 'Nichts wird aufgenommen oder verschickt.'); },
  });
  let prints; try { prints = await ctx.prints(); } catch { say('Die Lieder fehlen noch.', 'Prüf die Verbindung und versuch es noch einmal.'); return; }
  if (on !== x) return; x.match = createMatcher(prints); if (dot.classList.contains('on')) start();

  function note(m, t) {
    const now = t || performance.now(); if (x.given) { x.match.note(m, now); return; } // während die Übung aufgeht, zählt jeder Ton weiter
    if (on !== x || !x.match) return;
    if (x.notes.length && now - x.notes.at(-1).t > 9000 && !x.found) { x.notes = []; x.match.reset(); } // neuer Anlauf
    x.notes.push({ m, t: now, born: performance.now() }); if (x.notes.length > 80) x.notes.shift();
    const list = x.match.note(m, now).filter((r) => !x.not.has(r.id)), top = list[0]; x.top = top && top.score >= 2.8 && (list.length < 2 || top.score > list[1].score + 0.5) ? top : null;
    ohr.near(x.match.hopes());
    if (x.found) { // Weiterspielen heißt ja
      const same = list.find((r) => r.id === x.found.id);
      if (same && same.score > x.found.score - 1.5) { const was = x.found; x.found = same; x.found.at = was.at; x.found.score = Math.max(was.score, same.score); if (same.t > was.t && performance.now() - was.at > 700) go(); return; }
      if (top && top.score > 4) reset(); return;
    }
    const hit = decide(x.match, ctx.prefer, { skip: x.not }); if (hit) found(hit);
    else if (x.match.count >= 26) p.textContent = 'Das kenne ich noch nicht. Versuch es mit dem Anfang der Melodie.';
  }
  async function found(hit) {
    x.found = { ...hit, at: performance.now() }; const s = ctx.meta(hit.id), id = hit.id;
    say(s.title, 'Spiel einfach weiter, ich spiele mit.'); h1.classList.add('ist'); acts.hidden = false;
    try { const song = await ctx.song(id); if (on === x && x.found?.id === id) x.song = song; } catch { if (on === x && x.found?.id === id) reset(); }
  }
  function go() {
    if (on !== x || !x.found || !x.song || x.given) return; x.given = true;
    const f = x.found, s = x.song, key = f.shift % 12 !== 0, song = transpose(s, f.shift);
    const tempo = f.quarter ? Math.min(1.1, Math.max(0.35, 60000 / f.quarter / s.bpm)) : 0.6, hands = f.both ? 'b' : 'r', joins = hands === 'r' && settings.accompany && s.notes.some((n) => n.h === 'l');
    const step = { id: 'anspielen', kind: 'concert', section: 0, from: 0, to: s.length, hands, mode: 'wait', tempo, help: 2 };
    ctx.play(song, step, () => { const q = x.match.rank(12).find((r) => r.id === f.id) || f; ohr.hand(); return q.next ?? q.t; }, [key ? 'Ich habe die Noten in deine Tonart gesetzt.' : '', joins ? 'Ich spiele die linke Hand mit.' : 'Ich folge dir.'].filter(Boolean).join(' '));
  }

  // --- Bild: ihre Töne als ruhige Linie, dahinter blass, wie es weitergehen könnte
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = b.width * d; cv.height = b.height * d; c.setTransform(d, 0, 0, d, 0, 0); x.W = b.width; x.H = b.height; };
  x.see = new ResizeObserver(size); x.see.observe(cv); size();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw() {
    if (on !== x) return; x.raf = requestAnimationFrame(draw); const css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim(), { W, H, notes } = x; c.clearRect(0, 0, W, H); if (!W) return;
    const now = performance.now(), th = Math.max(10, Math.min(20, H / 22)), unit = Math.max(30, W / 24);
    if (x.deaf) return;
    if (!notes.length) { // Atem: eine einzelne Note wartet
      const a = calm ? 0.5 : 0.35 + 0.25 * Math.sin(now / 700); c.globalAlpha = a; c.fillStyle = v('--faint'); c.beginPath(); c.roundRect(Math.max(44, W * 0.04), H / 2 - th / 2, th * 1.0, th, th / 2); c.fill(); c.globalAlpha = 1; return;
    }
    // waagrecht: Abstand nach Zeit, aber Pausen gestaucht
    const gaps = notes.slice(1).map((n, i) => n.t - notes[i].t).filter((g) => g > 90).sort((a, b) => a - b), beat = x.found?.quarter || x.top?.quarter || (gaps.length ? gaps[gaps.length >> 1] : 600);
    let px = 0; const at = notes.map((n, i) => (px += i ? Math.min(2.2, Math.max(n.t - notes[i - 1].t < 90 ? 0 : 0.42, (n.t - notes[i - 1].t) / beat)) * unit : 0)), last = px;
    const ghost = x.top || x.found ? x.match.ahead(x.found || x.top, 14) : [];
    const near = notes.slice(-24).map((n) => n.m), mids = [...near].sort((a, b) => a - b)[near.length >> 1], pitch = [...near.filter((m) => Math.abs(m - mids) < 17), ...ghost.map((g) => g.m)], lo = Math.min(...pitch), hi = Math.max(...pitch), span = Math.max(14, hi - lo), k = calm ? 1 : 0.09;
    x.mid += ((lo + hi) / 2 - x.mid) * (x.seen ? k : 1); x.span = x.seen ? x.span + (span - x.span) * k : span; x.seen = 1;
    const left = Math.max(44, W * 0.04), goal = Math.max(0, last - (W - left) * 0.52); x.cam += (goal - x.cam) * k;
    const X = (q) => left + q - x.cam, Y = (m) => H * 0.45 - (m - x.mid) / x.span * Math.min(H * 0.62, 330);
    const bar = (q, m, w) => { c.beginPath(); c.roundRect(X(q), Y(m) - th / 2, Math.max(th, w), th, th / 2); c.fill(); };
    if (ghost.length) { x.ghostAt ||= now; c.fillStyle = x.found ? v('--r-soft') : v('--faint'); ghost.forEach((g, i) => { const q = last + g.dt * unit; c.globalAlpha = Math.min(1, (now - x.ghostAt) / 500) * (1 - i / 22) * (x.found ? 1 : 0.32); if (X(q) < W) bar(q, g.m, ((ghost[i + 1]?.dt ?? g.dt + 1) - g.dt) * unit - 6); }); } else x.ghostAt = 0;
    c.fillStyle = x.found ? v('--r') : v('--ink');
    notes.forEach((n, i) => { if (X(at[i]) < -unit * 3) return; const next = at.slice(i + 1).find((q) => q > at[i]), w = (next ?? at[i] + Math.min(1, (now - n.born) / beat) * unit) - at[i] - 6, z = Math.min(1, (now - n.born) / 160); c.globalAlpha = z; bar(at[i], n.m, w); });
    c.globalAlpha = 1;
  }
  x.raf = requestAnimationFrame(draw);
}
