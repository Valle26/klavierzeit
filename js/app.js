import { unpack, norm, search, struck, preview } from './music.js';
import { melodyArt } from './stage.js';
import { cleanProgress, plan, today, percent, review } from './coach.js';
import { read, write, disk, drop, mergeProgress, connect, settings, saveSettings } from './store.js';
import { board, stageStep, finaleStep, BAND } from './spiel.js';
import { $, $$, icon, esc, dialog, closeDialog, seg, onSeg } from './ui.js';
import { openPractice, leavePractice } from './practice.js';
import { createSheet, blattStep } from './blatt.js';
import { openTry, leaveTry } from './anspielen.js';
import { openTour, leaveTour, tourAtStart } from './rundgang.js';
import { tips, closeTips, known as knownTips, freshTips } from './tipps.js';
import { openWish, wishRows, findWishes, alike } from './wunsch.js';
import { gruss, verschenken, sichern, leise } from './post.js';

const LEVEL = ['', 'Sehr leicht', 'Leicht', 'Mittel', 'Anspruchsvoll', 'Schwer', 'Sehr schwer'];
const app = { index: [], songs: new Map(), own: read('own', null) || {}, progress: { ...cleanProgress(read('progress', null)), last: read('progress', null)?.last }, filter: 'Beliebt', open: new Set(), pop: [], q: '', tapes: {} };
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ownMeta = () => Object.values(app.own).flatMap((s) => { try { const { notes, bars, ...m } = s; return [{ ...m, category: 'Eigene', bars: bars.length, preview: preview(unpack(s)) }]; } catch { return []; } });
const prog = (id) => app.progress.songs?.[id];
const save = (id, p) => {
  const now = mergeProgress(app.progress, disk('progress')); app.progress = { ...now, songs: { ...now.songs, [id]: p }, last: id };
  if (!write('progress', app.progress) && !app.warned) { app.warned = true; addEventListener('hashchange', () => setTimeout(() => dialog('<h2>Dein Fortschritt bleibt gerade nicht erhalten</h2><p>Dieses Gerät erlaubt im Moment kein Speichern, vielleicht ist der Speicher voll oder das Fenster ist privat. Üben kannst du trotzdem.</p><div class="acts"><button class="btn">Verstanden</button></div>').querySelector('.btn').onclick = closeDialog, 50), { once: true }); }
};
addEventListener('storage', (e) => { if (e.key !== 'klavierzeit:progress') return; app.progress = mergeProgress(app.progress, disk('progress')); if (!$('#start').hidden) start(); });

async function song(id) {
  if (app.songs.has(id)) return app.songs.get(id);
  let s = app.own[id];
  if (!s) { const pack = app.index.find((m) => m.id === id)?.pack, r = await fetch(pack ? `songs/${pack}.json` : `songs/${id}.json`); if (!r.ok) throw new Error('nicht gefunden'); s = await r.json(); if (pack) s = s[id]; if (!s) throw new Error('nicht gefunden'); }
  s = unpack(s); app.songs.set(id, s); return s;
}
const known = (svg, k) => { if (!k) return svg; const n = (svg.match(/<rect/g) || []).length, cut = Math.max(1, Math.round(n * k)); let i = 0; return svg.replace(/<rect/g, (m) => (i++ < cut ? '<rect class="known"' : m)); };
const pct = (s) => { const p = prog(s.id), full = app.songs.get(s.id); return p ? (full ? percent(full, p) : p.pct) || 0 : 0; }; // die Liste kennt die Noten nicht

// ---------- Start
function start() {
  const all = [...ownMeta(), ...app.index], cats = ['Beliebt', ...['Pop', 'Weihnachten', 'Volkslied', 'Kinderlied', 'Klassik', 'Welt'].filter((k) => all.some((s) => s.category === k)), 'Alle', ...(all.some((s) => s.category === 'Eigene') ? ['Eigene'] : [])];
  const NAME = { Volkslied: 'Volkslieder', Kinderlied: 'Kinderlieder', Welt: 'Aus aller Welt', Eigene: 'Deine Noten' };
  if (!cats.includes(app.filter)) app.filter = 'Beliebt';
  $('#filter').innerHTML = cats.map((k) => `<button data-k="${k}" aria-pressed="${k === app.filter}">${NAME[k] || k}</button>`).join('') + `<button class="add" id="plus">${icon('plus')}Noten importieren</button>`;
  $('#plus').onclick = () => pick();
  $$('#filter [data-k]').forEach((b) => (b.onclick = () => { app.filter = b.dataset.k; app.open.clear(); start(); }));
  app.tag = day(); const ideas = today(all, app.progress, app.tag).filter((x) => all.some((s) => s.id === x.songId)), day0 = ideas[0], gr = read('gruss', null), von = gr && !prog(gr.lied) && all.find((s) => s.id === gr.lied), hero = von || all.find((s) => s.id === (day0?.songId || app.progress.last || 'stille-nacht')) || all[0];
  const q = norm(app.q) || app.q.trim(); $('#leeren').hidden = !app.q; $('#weiter').hidden = !!q; $('#filter').hidden = !!q;
  $('#heute').hidden = !!q || ideas.length < 2;
  if (hero && !q) {
    const k = pct(hero), SAID = { weiter: 'Weiter geht’s', auffrischen: 'Kurz auffrischen', neu: 'Neu für dich' }, said = von ? (gr.von ? `Von ${gr.von} für dich` : 'Für dich ausgesucht') : SAID[day0?.reason] || (prog(hero.id) ? 'Weiter geht’s' : 'Für heute');
    $('#weiter').innerHTML = `<button class="next"><span class="words"><span class="mute">${esc(said)}</span><h2>${esc(hero.title)}</h2><span class="mute">${esc(hero.composer)}</span><span class="btn">${icon('play')}${prog(hero.id) ? 'Weiterspielen' : 'Anfangen'}</span></span><span class="art">${known(melodyArt(hero.preview, { w: 620, h: 210, pad: 14 }), k)}</span></button>`;
    $('#weiter button').onclick = () => go('lied-' + hero.id);
    $('#heute').innerHTML = ideas.slice(1, 3).map((x) => { const s = all.find((o) => o.id === x.songId); return `<button class="auch" data-id="${esc(s.id)}"><span class="art">${known(melodyArt(s.preview), pct(s))}</span><span><span class="mute">${SAID[x.reason]}</span><b>${esc(s.title)}</b></span></button>`; }).join('');
  }
  let list = all.filter((s) => (q ? true : app.filter === 'Alle' || (app.filter === 'Beliebt' ? s.hit || s.category === 'Eigene' : s.category === app.filter)));
  let exact = true; if (app.q.trim()) { const r = norm(app.q) ? search(all, app.q) : { list: [], exact: true }; list = r.list; exact = r.exact; }
  const el = $('#liste'), wishes = q ? findWishes(app.pop, app.q) : app.filter === 'Pop' ? app.pop : [];
  if (!list.length && !wishes.length) { el.className = ''; el.innerHTML = `<div class="none"><h2>Dazu habe ich noch keine Noten.</h2><p class="mute">Vielleicht steht es unter einem anderen Titel. Wenn du das Stück als MusicXML- oder MIDI-Datei hast, kannst du es importieren. Die App macht daraus einen Lernweg wie bei jedem anderen Lied.</p><button class="btn">${icon('plus')}Noten importieren</button></div>`; $('button', el).onclick = () => pick(); return; }
  const lib = (s) => s.id.startsWith('lib-') ? 1 : 0, pop = !q && app.filter === 'Pop', heads = !q && !pop && app.filter !== 'Eigene', FEW = 8; // Pop: oben die bekannten Songs, darunter die eigenen Stücke
  const card = (s) => `<button class="song" data-id="${esc(s.id)}"><span class="art">${known(melodyArt(s.preview), pct(s))}</span><b>${esc(s.title)}</b><span class="by">${esc(s.composer)}</span>${heads ? '' : `<span class="by">${LEVEL[s.level] || ''}</span>`}</button>`;
  // Nach Schwierigkeit gegliedert, Bekanntes zuerst. Lange Gruppen zeigen erst einen Anfang.
  const more = (k, n) => (app.open.has(k) ? '' : `<button class="mehr" data-mehr="${k}">Alle ${n} zeigen</button>`);
  const groups = heads ? LEVEL.map((name, l) => [name, l, list.filter((s) => s.level === l).sort((a, b) => (a.hit || 999) - (b.hit || 999) || lib(a) - lib(b))]).filter((g) => g[2].length) : [];
  const songsHtml = heads ? groups.map(([name, l, g]) => { const cut = app.filter !== 'Beliebt' && g.length > FEW + 4 && !app.open.has('' + l); return `<h2 class="stufe">${name}${cut ? more('' + l, g.length) : ''}</h2>` + (cut ? g.slice(0, FEW) : g).map(card).join(''); }).join('') : list.map(card).join('');
  const near = q ? [...new Set(wishes.map(alike))].map((id) => app.index.find((x) => x.id === id)).filter((x) => x && !(exact && list.includes(x))).slice(0, 4) : []; // eigene Stücke zu geschützten Songs
  el.className = 'grid'; el.innerHTML = (exact || !list.length || wishes.length ? '' : '<p class="stufe mute">Meintest du das hier?</p>') + (pop ? wishRows(wishes, { q, open: app.open.has('pop') }) + '<h2 class="stufe">Gleich spielbar</h2>' + songsHtml : (exact || !wishes.length ? songsHtml : '') + wishRows(wishes, { q, open: app.open.has('pop') }) + (near.length ? '<h2 class="stufe">Mit ähnlichem Gefühl, gleich spielbar</h2>' + near.map(card).join('') : ''));
}
$('#anspielen').onclick = () => go('anspielen');
$('#heute').addEventListener('click', (e) => { const b = e.target.closest('.auch'); if (b) go('lied-' + b.dataset.id); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#start').hidden && app.tag && app.tag !== day()) start(); }); // über Nacht offen geblieben
$('#liste').addEventListener('click', (e) => {
  const b = e.target.closest('.song'), m = e.target.closest('[data-mehr]'), w = e.target.closest('[data-wunsch]');
  if (b) go('lied-' + b.dataset.id); else if (m) { app.open.add(m.dataset.mehr); start(); }
  else if (w) openWish(app.pop[+w.dataset.wunsch], { songs: app.index, go, pick });
});
$('#suche').addEventListener('input', (e) => { const g = /gruss-1[\w-]+/.exec(e.target.value); if (g) { app.q = e.target.value = ''; e.target.blur(); return go(g[0]); } app.q = e.target.value; clearTimeout(app.tippt); app.tippt = setTimeout(start, 90); });
$('#suche').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#leeren').addEventListener('click', () => { app.q = $('#suche').value = ''; start(); $('#suche').focus(); });

$('#sichern').onclick = () => sichern({ progress: app.progress, own: app.own, day: day(), onLoad: (o) => {
  const p = mergeProgress(app.progress, { ...cleanProgress(o.progress), last: o.progress.last }); app.progress = { ...p, last: app.progress.last || o.progress.last };
  for (const [id, s] of Object.entries(o.own || {})) if (/^eigen-[\w-]+$/.test(id) && !app.own[id]) try { preview(unpack(s)); app.own[id] = { ...s, id }; } catch {}
  write('own', app.own); write('progress', app.progress); start();
} });
$('#rundgang-los').onclick = () => { drop('rundgang'); write('rundgang', null); freshTips(); go('rundgang'); };
$('#quellen').onclick = () => { dialog(`<h2>Quellen und Lizenzen</h2><p>Die Werke sind gemeinfrei oder von ihren Urhebern freigegeben. Die einfachen Fassungen sind eigens für diese App gesetzt, viele Stücke im Popstil eigens dafür geschrieben. Die übrigen Noten stammen vor allem aus der Sammlung PDMX, dem Mutopia Project, von Bernd Krueger (piano-midi.de) und vom Fryderyk-Chopin-Institut, sie wurden für die App angepasst. Die meisten sind gemeinfrei oder CC0, einige stehen unter CC BY oder CC BY-SA. Notensetzer, Lizenz und Quelle stehen bei jedem Lied ganz unten.</p><p>Klavierklang: Salamander Grand Piano V3 von Alexander Holm, CC BY 3.0, Auswahl gekürzt. Schriften: Figtree und Bravura, SIL Open Font License.</p><div class="acts"><button class="btn">Schließen</button></div>`).querySelector('.btn').onclick = closeDialog; };

// ---------- Lied und Lernweg
const ROWS = [['listen', 'Hören'], ['right', 'Rechte Hand'], ['left', 'Linke Hand'], ['both', 'Beide Hände'], ['flow', 'Im Fluss'], ['join', 'Verbinden']];
const takte = (s, from, to) => { const no = (t) => { let i = s.bars.findIndex((b) => b > t + 0.01); if (i < 0) i = s.bars.length; return s.pickup ? Math.max(1, i - 1) : i; }; const a = no(from + (s.pickup || 0) * 1.001), b = no(to - 0.02); return a >= b ? `Takt ${b}` : `Takt ${a}–${b}`; };
export const stepName = (s, x) => ({ listen: 'Zuhören', right: 'Rechte Hand', left: 'Linke Hand', both: 'Beide Hände', flow: 'Im Fluss', join: 'Verbinden', review: 'Knifflige Stelle', concert: 'Das ganze Lied', kette: x.hands === 'b' ? 'Beide Hände' : 'Etappe', finale: 'Konzert mit Band' })[x.kind] + (x.kind === 'concert' || x.kind === 'finale' ? '' : ', ' + takte(s, x.from, x.to));

const missing = () => { addEventListener('hashchange', () => dialog('<h2>Das Lied lässt sich gerade nicht laden</h2><p>Prüf die Verbindung und versuch es noch einmal.</p><div class="acts"><button class="btn">Verstanden</button></div>').querySelector('.btn').onclick = closeDialog, { once: true }); go('start'); };
async function lied(id) {
  const el = $('#lied'), at = location.hash; if (!app.songs.has(id)) el.textContent = ''; let s; try { s = await song(id); } catch {} if (location.hash !== at) return; if (!s) return missing();
  const steps = plan(s, prog(id)), now = steps.find((x) => x.state === 'now') || steps.find((x) => x.kind === 'concert') || steps[0], concert = steps.find((x) => x.kind === 'concert'), weak = prog(id) ? review(s, prog(id)) : null;
  const cols = s.sections.length, tones = struck(s).filter((n) => n.h === 'r'), colOf = (t) => { const i = s.sections.findIndex((x) => t < x.to - 0.01); return i < 0 ? cols - 1 : i; };
  // „Verbinden“ überspannt mehrere Abschnitte: überlappende Schritte kommen in eigene Zeilen
  const rows = []; for (const [k, name] of ROWS) { const own = steps.map((x, i) => ({ x, i, a: colOf(x.from + 0.01), b: colOf(x.to - 0.02) })).filter((o) => o.x.kind === k), lanes = []; own.forEach((o) => { const l = lanes.find((l) => l.every((p) => p.b < o.a || p.a > o.b)); l ? l.push(o) : lanes.push([o]); }); lanes.forEach((l, j) => rows.push([j ? '' : name, l])); }
  const lo = Math.min(...tones.map((n) => n.m)), hi = Math.max(...tones.map((n) => n.m));
  const art = (x) => { const p = tones.filter((n) => n.t >= x.from - 0.01 && n.t < x.to - 0.01).map((n) => [n.t, n.d, n.m]); if (!p.length) return melodyArt([]); const mid = (lo + hi) / 2, sp = Math.max(hi - lo, 7), th = 7; return `<svg viewBox="0 0 200 128" preserveAspectRatio="none" aria-hidden="true">${p.map(([t, d, m]) => { const a = 12 + (t - x.from) / (x.to - x.from) * 176, w = Math.max(5, d / (x.to - x.from) * 176 - 2.5); return `<rect x="${a.toFixed(1)}" y="${(64 - (m - mid) / sp * 78 - th / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${th}" rx="3"/>`; }).join('')}</svg>`; };
  // Spielmodus: Etappen, Sterne und Band
  const play = settings.modus === 'spiel', blatt = settings.modus === 'blatt', hand = app.hand?.[id] || (board(s, prog(id), 'r').finale.stars ? 'b' : 'r'), b = board(s, prog(id), hand), gnow = b.next ? stageStep(b.next, hand) : finaleStep(s, hand);
  const star = (n) => `<span class="punkte" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'voll' : ''}">${icon('star')}</i>`).join('')}</span>`;
  const gameHtml = blatt ? '<button class="vorschau" id="vorschau" aria-label="Notenblatt öffnen"><canvas></canvas></button>' : !play ? '' : `<div class="band" aria-label="Deine Band">${BAND.slice(0, b.total).map((k, i) => `<span class="${i < b.band ? 'da' : ''}">${k === 'Besen' ? 'Schlagzeug' : k}</span>`).join('')}</div>
  ${board(s, prog(id), 'r').finale.stars || hand === 'b' ? seg('Hand', hand, [['r', 'Rechte Hand'], ['b', 'Beide Hände']]) : ''}
  <div class="etappen">${b.stages.map((e, i) => `<button data-e="${i}" class="etappe ${b.next === e ? 'now' : ''}" aria-label="Etappe ${i + 1}, ${takte(s, e.from, e.to)}, ${e.stars} von 3 Sternen"><span class="art">${e.stars ? known(art(e), 1) : art(e)}</span><b>${takte(s, e.from, e.to)}</b>${star(e.stars)}</button>`).join('')}
  <button class="etappe finale ${b.finale.open ? 'now' : ''}" data-e="f" aria-label="Konzert mit Band, ${b.finale.stars} von 3 Sternen"><span class="art">${known(melodyArt(preview(s)), b.finale.stars ? 1 : 0)}</span><b>Konzert mit Band</b>${star(b.finale.stars)}</button></div>`;
  const doneSec = (i) => steps.filter((x) => x.section === i && x.kind !== 'join' && x.kind !== 'concert').every((x) => x.state === 'done');
  el.innerHTML = `<header class="bar"><button class="round" id="zur" aria-label="Zurück zur Suche">${icon('back')}</button><span style="flex:1"></span>${app.own[id] ? `<button class="tool" id="weg">${icon('trash')}<span>Entfernen</span></button>` : ''}</header>
  <div class="scroller"><div class="wrap"><div class="head"><div><h1>${esc(s.title)}</h1><p>${esc([s.composer, LEVEL[s.level], `${s.bars.length - (s.pickup ? 1 : 0)} Takte`].filter(Boolean).join(', '))}</p></div><div class="los">${blatt ? `<button class="btn" id="los">${icon('play')}Selbst spielen</button>` : play ? `<button class="btn" id="los">${icon('play')}${esc(gnow.kind === 'finale' ? 'Konzert mit Band' : stepName(s, gnow))}</button>` : `${weak ? '<button class="btn quiet" id="knifflig">Knifflige Stelle</button>' : ''}${concert && now !== concert ? '<button class="btn quiet" id="ganz">Ganzes Lied</button>' : ''}<button class="btn" id="los">${icon('play')}${esc(stepName(s, now))}</button>`}</div></div>
  <div class="wahl">${seg('Modus', play ? 'spiel' : blatt ? 'blatt' : 'lernen', [['lernen', 'Lernen'], ['spiel', 'Spielen'], ['blatt', 'Notenblatt']])}<p class="mute">${blatt ? 'Nur die Noten mit Fingersatz. Du spielst das Stück selbst, ich lese mit und blättere um.' : play ? 'Vorspielen, nachspielen, und die Reihe wächst. Mit jeder Etappe kommt ein Instrument dazu.' : 'Schritt für Schritt, erst jede Hand für sich, dann zusammen.'}</p></div>
  ${play || blatt ? gameHtml : `<div class="path"><div style="grid-template-columns:var(--name) repeat(${cols},minmax(${cols > 6 ? 132 : 110}px,1fr))"><span></span>${s.sections.map((x, i) => `<span class="art ${now.section === i && now.kind !== 'concert' ? 'now' : ''}">${doneSec(i) ? known(art(x), 1) : art(x)}</span>`).join('')}<span class="rowname" style="height:auto"></span>${s.sections.map((x) => `<span class="takt">${takte(s, x.from, x.to)}</span>`).join('')}
  ${rows.map(([name, lane], r) => `<span class="rowname" style="grid-row:${r + 3};grid-column:1">${name}</span>` + lane.map(({ x, i, a, b }) => `<span class="cell ${b > a ? 'wide' : ''}" style="grid-row:${r + 3};grid-column:${a + 2}/${b + 3}"><button data-i="${i}" class="${x === now ? 'now' : x.state}" aria-label="${esc(stepName(s, x))}${x.state === 'done' ? ', geschafft' : ''}"><i>${x === now ? icon('play') : x.state === 'done' ? icon('check') : ''}</i></button></span>`).join('')).join('')}</div></div>`}
  ${app.own[id] ? '' : '<button class="schenk" id="schenk">Dieses Lied verschicken</button>'}<p class="credit">${esc(s.credit || '')}</p></div></div>`;
  if ($('#schenk')) $('#schenk').onclick = () => verschenken(s, app.tapes[id]);
  $('#zur').onclick = () => go('start');
  const run = (x) => { app.step = x; go('ueben-' + id); };
  onSeg(el, 'Modus', (v) => { saveSettings({ modus: v }); lied(id); });
  if (blatt) {
    $('#los').onclick = $('#vorschau').onclick = () => run(blattStep(s)); app.sheet?.destroy(); app.sheet = createSheet($('#vorschau canvas'), { still: true }); app.sheet.set({ song: s, names: !!settings.blattNamen }); const v = $('#vorschau'), more = app.sheet.height > v.clientHeight; v.classList.toggle('mehr', more); if (!more) v.style.height = app.sheet.height + 8 + 'px';
  } else if (play) {
    $('#los').onclick = () => run(gnow); $$('.etappe', el).forEach((q) => (q.onclick = () => run(q.dataset.e === 'f' ? finaleStep(s, hand) : stageStep(b.stages[+q.dataset.e], hand))));
    if ($('[data-seg="Hand"]', el)) onSeg(el, 'Hand', (v) => { app.hand = { ...app.hand, [id]: v }; lied(id); });
  } else $('#los').onclick = () => run(now); if (!play && !blatt && concert && now !== concert) $('#ganz').onclick = () => run(concert); if (!play && !blatt && weak) $('#knifflig').onclick = () => run(weak);
  $$('.cell button', el).forEach((b) => (b.onclick = () => run(steps[+b.dataset.i])));
  if (app.own[id]) $('#weg').onclick = () => { const d = dialog(`<h2>„${esc(s.title)}“ entfernen?</h2><p>Das Lied und dein Fortschritt dazu werden von diesem Gerät gelöscht.</p><div class="acts"><button class="btn quiet" data-a="0">Behalten</button><button class="btn" data-a="1">Entfernen</button></div>`); d.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeDialog(); if (a === '1') { delete app.own[id]; const { [id]: _, ...rest } = app.progress.songs; app.progress = { ...app.progress, songs: rest }; write('entfernt', [...read('entfernt', []), id]); write('own', app.own); write('progress', app.progress); app.songs.delete(id); go('start'); } }); };
  tips(el, [
    ['wege', '.wahl .seg', 'Drei Wege', '„Lernen“ geht Schritt für Schritt. „Spielen“ macht daraus ein Spiel mit Sternen und einer Band. Im „Notenblatt“ stehen nur die Noten, und du spielst selbst.'],
    ...(play ? [['etappen', '.etappe', 'Etappen', 'Jede Karte ist ein Stück des Lieds. Hast du es nachgespielt, bekommst du bis zu drei Sterne.'],
      ['band', '.band', 'Deine Band', 'Mit den Etappen kommen Instrumente dazu. Sie spielen mit, wenn du ein Stück am Ende ganz durchspielst.'],
      ['finale', '.etappe.finale', 'Konzert mit Band', 'Zum Schluss spielt ihr das ganze Lied zusammen.']]
      : blatt ? [] : [['weg', '.path', 'Dein Weg', 'Jede Spalte ist ein Stück des Lieds. Du gehst Kreis für Kreis nach unten und kannst jeden davon antippen.']]),
    ['los', '#los', 'Hier geht es los', 'Ich merke mir, wo du stehst. Ein Tipp genügt, und es geht dort weiter.'],
  ]);
  requestAnimationFrame(() => { const p = $('.path', el), n = $('.cell .now', el); if (p && n) p.scrollLeft = n.getBoundingClientRect().left - p.getBoundingClientRect().left - p.clientWidth / 2; });
}

// ---------- Import
const pick = (wish = null) => { app.wish = wish; $('#datei').click(); }; // wish: Popsong aus der Wunschliste, dessen Titel das Lied bekommt
// Auf dem iPad graut die Dateiauswahl unbekannte Endungen aus, dort darf man alles antippen
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) $('#datei').removeAttribute('accept');
$('#datei').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const { importFile } = await import('./import.js'); const { pack } = await import('./music.js');
    const s = await importFile(f.name, await f.arrayBuffer()); if (app.wish) { s.title = app.wish.t; s.composer = app.wish.k; app.wish = null; } let id = 'eigen-' + (norm(s.title || f.name).replace(/ /g, '-').slice(0, 40) || 'lied'); while (app.own[id]) id += '-2';
    s.id = id; s.category = 'Eigene'; app.own[id] = pack(s); const kept = write('own', app.own); start();
    if (!kept) addEventListener('hashchange', () => setTimeout(() => dialog('<h2>Nur für jetzt gespeichert</h2><p>Dieses Gerät erlaubt gerade kein dauerhaftes Speichern. Das Lied bleibt da, bis du die App schließt.</p><div class="acts"><button class="btn">Verstanden</button></div>').querySelector('.btn').onclick = closeDialog, 50), { once: true });
    go('lied-' + id);
  } catch (err) { dialog(`<h2>Das hat nicht geklappt</h2><p>${esc(err.message || 'Die Datei konnte nicht gelesen werden.')}</p><div class="acts"><button class="btn">Verstanden</button></div>`).querySelector('.btn').onclick = closeDialog; }
});

// ---------- Wege
export const go = (h) => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
async function route() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { h = ''; } const [, where, id] = /^(lied|ueben|gruss)-(.+)$/.exec(h ||= 'start') || [null, { anspielen: 'spiel', rundgang: 'rundgang' }[h] || 'start'];
  closeDialog(); closeTips(); if (where !== 'ueben') leavePractice(); if (where !== 'spiel') leaveTry(); if (where !== 'gruss') leise(); if (where !== 'rundgang') leaveTour(); write('ort', { h, t: Date.now() });
  $$('.screen').forEach((x) => (x.hidden = x.id !== where));
  if (where === 'gruss') return gruss($('#gruss'), h, { index: app.index, go, day });
  if (where === 'lied') return lied(id);
  if (where === 'rundgang') {
    let s; try { s = await song('alle-meine-entchen'); } catch {} if (location.hash !== '#rundgang') return; if (!s) return location.replace('#start');
    return openTour($('#rundgang'), { song: s, leave: () => location.replace('#start'), play: (x) => location.replace('#lied-' + x), done: () => knownTips('suche', 'anspielen', 'heute', 'wege', 'ansicht', 'los') });
  }
  if (where === 'spiel') return openTry($('#spiel'), {
    prints: async () => ({ ...(await (await fetch('songs/erkennung/melodien.json')).json()), ...Object.fromEntries(await Promise.all(Object.keys(app.own).map(async (id) => [id, (await import('./erkennen.js')).print(await song(id))]))) }),
    meta: (id) => app.own[id] || app.index.find((m) => m.id === id), song,
    // Mehrere Fassungen desselben Lieds: zuerst die, die sie schon übt, dann die eigens gesetzten, dann die leichteste
    prefer: (x) => (prog(x.id) ? 0 : 10) + (x.id.startsWith('lib-') ? 5 : 0) + (app.index.find((m) => m.id === x.id)?.level || 0),
    leave: () => location.replace('#start'), play: (s, step, enter, enterText) => { app.given = { id: s.id, s, enter, enterText }; app.step = step; location.replace('#ueben-' + s.id); },
  });
  if (where === 'ueben') {
    const at = location.hash, given = app.given?.id === id ? app.given : null; app.given = null; let s = given?.s; if (!s) { try { s = await song(id); } catch {} if (location.hash !== at) return; } if (!s) return missing();
    const steps = plan(s, prog(id)), step = app.step || steps.find((x) => x.state === 'now') || steps[0]; app.step = null;
    return openPractice($('#ueben'), { song: s, step, enter: given?.enter, enterText: given?.enterText, getProgress: () => prog(id), saveProgress: (p) => save(id, p), day, keepTape: (t) => (app.tapes[id] = t), gruss: app.own[id] ? null : () => verschenken(s, app.tapes[id]), stepName: (x) => stepName(s, x), leave: () => location.replace('#lied-' + id), nextSteps: () => plan(s, prog(id)) });
  }
  start();
  tips($('#start'), [['suche', '.find', 'Lied suchen', 'Tippe einen Titel oder Komponisten ein, oder einfach „Weihnachten“.'], ['anspielen', '#anspielen', 'Anspielen', 'Spiel ein paar Töne am Klavier. Ich erkenne das Lied und spiele mit.'], ['heute', '.next', 'Für dich ausgesucht', 'Hier steht immer, was heute gut passt.']]);
}
addEventListener('hashchange', route);

// ---------- Eigene Adresse: offline nutzbar und auf dem Startbildschirm
const alone = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.top === window && !window.claude;
async function offline() {
  const sw = navigator.serviceWorker, reg = await sw.register('sw.js');
  // Eine neue Fassung kommt nur auf der ruhenden Startseite dran, nie mitten im Üben
  const fresh = () => { if (!reg.waiting || !sw.controller || $('#start').hidden || app.q || $('#dialog').firstChild || $('#start .scroller').scrollTop > 40) return; sw.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting.postMessage('neu'); };
  fresh(); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && performance.now() < 12000) fresh(); }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { fresh(); reg.update().catch(() => {}); } });
}
let install = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; if (alone) hint(); });
addEventListener('appinstalled', () => { $('#hinweis').hidden = true; });
function hint() {
  const el = $('#hinweis'), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || read('hinweis', 0) || !(ios || install)) { el.hidden = true; return; }
  el.innerHTML = `<span><b>Als App auf den Startbildschirm</b><span class="mute">${ios ? 'In Safari auf „Teilen“ tippen (oder erst auf die drei Punkte), dann „Zum Home-Bildschirm“.' : 'Dann öffnet sie sich wie jede andere App, auch ohne Internet.'}</span></span>${ios ? '' : '<button class="btn" data-a="ja">Installieren</button>'}<button class="round" data-a="weg" aria-label="Hinweis schließen">${icon('close')}</button>`;
  el.hidden = false; el.onclick = async (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'weg') write('hinweis', 1); else { const p = install; install = null; await p?.prompt(); } el.hidden = true; };
}
(async () => {
  const load = async (f) => { try { return await (await fetch(f)).json(); } catch { return []; } };
  [app.index, app.pop] = await Promise.all([load('songs/index.json'), load('songs/pop.json')]); app.pop = app.pop.map((w, i) => ({ ...w, i }));
  // Beim Erlauben des Mikrofons kann die Seite neu laden: dann dort weitermachen
  const ort = read('ort', null); if (!location.hash.slice(1) && ort && Date.now() - ort.t < 120000 && /^(lied-|ueben-|rundgang$)/.test(ort.h)) history.replaceState(null, '', '#' + ort.h);
  if (/^#?(start)?$/.test(location.hash) && !settings.rundgang && app.index.length) history.replaceState(null, '', '#rundgang'); // beim ersten Mal
  await route();
  connect(({ progress, own }) => { app.progress = { ...cleanProgress(progress), last: progress.last }; app.own = own; if (settings.rundgang && tourAtStart()) location.replace('#start'); if (!$('#start').hidden) start(); });
  if (!app.index.length && !ownMeta().length) $('#liste').innerHTML = '<p class="mute">Die Lieder konnten nicht geladen werden. Prüf die Verbindung und öffne die App noch einmal.</p>';
  if (alone) { offline().catch(() => {}); navigator.storage?.persist?.().catch(() => {}); hint(); }
})();
