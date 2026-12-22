// Gruß verschicken und öffnen, Fortschritt als Datei sichern und zurückholen. Alles bleibt auf dem Gerät oder im Link.
import { melodyArt } from './stage.js';
import { sound } from './sound.js';
import { settings, read, write } from './store.js';
import { schreiben, lesen } from './gruss.js';
import { $, $$, icon, esc, dialog, closeDialog } from './ui.js';

// In der Fassung innerhalb von Claude ist die eigene Adresse nicht von außen erreichbar
const HOME = /claude/.test(location.hostname) ? 'https://valle26.github.io/klavierzeit/' : location.href.split('#')[0];
let spielt = 0;
export function leise() { if (spielt) { clearTimeout(spielt); spielt = 0; sound.stopAll(); } }

// ---------- Gruß
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export async function gruss(el, h, { index, go, day }) {
  leise(); const at = location.hash; el.textContent = ''; const g = await lesen(h); if (location.hash !== at) return;
  const zu = `<header class="bar"><button class="round" id="g-zur" aria-label="Zur Startseite">${icon('back')}</button></header>`;
  const back = () => ($('#g-zur').onclick = () => go('start'));
  const m = g && index.find((s) => s.id === g.lied);
  if (!m) { el.innerHTML = zu + `<div class="gr"><h1>Dieser Gruß ist nicht ganz angekommen.</h1><p class="gt">Vielleicht wurde der Link beim Verschicken abgeschnitten. Lass ihn dir noch einmal schicken.</p></div>`; return back(); }
  if (g.ab && day() < g.ab) { const [, mo, d] = g.ab.split('-'); el.innerHTML = zu + `<div class="gr"><p class="mute">${g.an ? `Für ${esc(g.an)}` : 'Für dich'}</p><h1>Noch ein wenig Geduld.</h1><p class="gt">Dieser Gruß öffnet sich am ${+d}. ${MON[mo - 1]}.</p></div>`; return back(); }
  el.innerHTML = `<div class="gr zu"><p class="mute">${g.von ? `Von ${esc(g.von)}` : 'Ein Gruß'}</p><h1>${g.an ? `Für dich, ${esc(g.an)}.` : 'Für dich.'}</h1><button class="btn" id="g-auf">Öffnen</button></div>`;
  $('#g-auf').onclick = () => {
    sound.init(); sound.setVolume(settings.volume); write('gruss', { lied: g.lied, von: g.von, an: g.an, text: g.text, h });
    const p = m.preview, tape = g.tape.length ? g.tape : p.map(([t, d, n]) => [t * 60000 / m.bpm, n, 0.55, d * 60 / m.bpm]);
    el.innerHTML = zu + `<div class="gr auf"><span class="art">${melodyArt(p, { w: 900, h: 190, pad: 14 })}</span><h2>${esc(m.title)}</h2>${g.text ? `<p class="gt">${esc(g.text)}</p>` : ''}${g.von ? `<p class="mute">${esc(g.von)}</p>` : ''}<div class="acts"><button class="btn" id="g-los">${icon('play')}Dieses Lied spielen</button><button class="btn quiet" id="g-noch">${icon('again')}Noch einmal hören</button></div></div>`; back();
    const hear = () => { leise(); const r = $$('rect', el); r.forEach((x) => x.classList.remove('known')); let i = 0; const t0 = performance.now(), end = tape[tape.length - 1][0] || 1;
      const tick = () => { const t = performance.now() - t0; while (i < tape.length && tape[i][0] <= t) { sound.play(tape[i][1], { vel: tape[i][2], dur: tape[i][3] }); i++; } r.forEach((x, k) => x.classList.toggle('known', k < r.length * t / end)); if (i < tape.length && !el.hidden) spielt = setTimeout(tick, 12); }; tick(); };
    Promise.resolve(sound.load?.()).catch(() => {}).then(() => { if (!el.hidden) hear(); });
    $('#g-noch').onclick = hear; $('#g-los').onclick = () => go('lied-' + g.lied);
  };
}
export function verschenken(s, tape) {
  const was = read('absender', {});
  const d = dialog(`<h2>„${esc(s.title)}“ verschicken</h2><div class="gf"><label>Für<input id="g-an" maxlength="40" value="${esc(was.an)}" placeholder="Mama" autocomplete="off"></label><label>Von<input id="g-von" maxlength="40" value="${esc(was.von)}" autocomplete="off"></label></div><label class="gf1">Ein paar Zeilen dazu<textarea id="g-text" maxlength="600" rows="3"></textarea></label>
  ${tape ? `<div class="opt"><span>So wie ich es gespielt habe</span>${`<div class="seg" data-seg="Aufnahme"><button data-v="1" aria-pressed="true">Mitschicken</button><button data-v="0" aria-pressed="false">Nur das Lied</button></div>`}</div>` : ''}
  <p class="mute">Alles steckt im Link. Es wird nichts hochgeladen. Wer den Link hat, kann den Gruß öffnen.</p><div class="acts"><button class="btn" id="g-los">Link teilen</button><button class="btn quiet" id="g-nein">Abbrechen</button></div>`);
  let mit = true; $('[data-seg]', d)?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mit = b.dataset.v === '1'; $$('[data-seg] button', d).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
  $('#g-nein').onclick = closeDialog;
  // Link vorab bauen: Safari erlaubt das Teilen nur direkt nach dem Tippen
  let url = ''; const bau = async () => { const g = { lied: s.id, an: $('#g-an', d).value.trim(), von: $('#g-von', d).value.trim(), text: $('#g-text', d).value.trim(), tape: mit ? tape : null }; url = HOME + '#' + await schreiben(g); }; bau(); d.addEventListener('input', bau); d.addEventListener('click', () => setTimeout(bau));
  $('#g-los').onclick = async () => { write('absender', { an: $('#g-an', d).value.trim(), von: $('#g-von', d).value.trim() }); 
    try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); $('#g-los').textContent = 'Link kopiert'; return; } closeDialog(); } catch (e) { if (e.name !== 'AbortError') $('#g-los').textContent = 'Das hat nicht geklappt'; } };
}

// ---------- Import
$('#datei').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const { importFile } = await import('./import.js'); const { pack } = await import('./music.js');
    const s = await importFile(f.name, await f.arrayBuffer()); let id = 'eigen-' + (norm(s.title || f.name).replace(/ /g, '-').slice(0, 40) || 'lied'); while (app.own[id]) id += '-2';
    s.id = id; s.category = 'Eigene'; app.own[id] = pack(s); const kept = write('own', app.own); start(); go('lied-' + id);
    if (!kept) dialog('<h2>Nur für jetzt gespeichert</h2><p>Dieses Gerät erlaubt gerade kein dauerhaftes Speichern. Das Lied bleibt da, bis du die App schließt.</p>');
  } catch (err) { dialog(`<h2>Das hat nicht geklappt</h2><p>${esc(err.message || 'Die Datei konnte nicht gelesen werden.')}</p><div class="acts"><button class="btn">Verstanden</button></div>`).querySelector('.btn').onclick = closeDialog; }
});

// ---------- Klavierheft sichern
export function sichern({ progress, own, day, onLoad }) {
  const n = Object.keys(progress.songs || {}).length, d = dialog(`<h2>Dein Klavierheft sichern</h2><p>${n ? `Fortschritt zu ${n === 1 ? 'einem Lied' : n + ' Liedern'}, deine Sterne und deine eigenen Noten in einer Datei.` : 'Hier hast du noch nichts gespielt. Eine gesicherte Datei kannst du aber zurückholen.'} Damit ziehst du auch auf ein anderes Gerät um.</p><div class="acts">${n ? '<button class="btn" data-a="weg">Datei sichern</button>' : ''}<button class="btn quiet" data-a="her">Datei zurückholen</button><button class="btn quiet" data-a="zu">Schließen</button></div>`);
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return; if (a === 'zu') return closeDialog();
    if (a === 'her') { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { const f = i.files[0]; if (!f) return; let o = null; try { o = JSON.parse(await f.text()); } catch {} const ok = o?.klavierzeit === 1 && o.progress && typeof o.progress === 'object'; if (ok) onLoad(o); fertig(ok ? 'Dein Klavierheft ist wieder da.' : 'Das ist keine Klavierzeit-Datei.', ok ? 'Was auf diesem Gerät schon weiter war, ist geblieben.' : 'Such nach einer Datei, deren Name mit „Klavierzeit“ beginnt.'); }; i.click(); return; }
    const file = new File([JSON.stringify({ klavierzeit: 1, progress, own })], `Klavierzeit ${day}.json`, { type: 'application/json' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); closeDialog(); return; } } catch (err) { if (err.name === 'AbortError') return; }
    const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); b.textContent = 'Gesichert';
  });
  const fertig = (h, t) => (dialog(`<h2>${h}</h2><p>${t}</p><div class="acts"><button class="btn">Verstanden</button></div>`).querySelector('.btn').onclick = closeDialog);
}
