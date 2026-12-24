// Bekannte Songs aus Pop und Film, deren Noten geschützt sind: Sie stehen in der Suche, die Noten bringt man selbst mit.
import { norm } from './music.js';
import { $, icon, esc, dialog, closeDialog } from './ui.js';

const FEW = 12;
// Eigene Stücke mit ähnlicher Stimmung
const LIKE = { ballade: ['papierboote', 'stilles-versprechen', 'brief-ohne-adresse'], treibend: ['richtung-norden', 'erster-zug-am-morgen'], melancholisch: ['schnee-vor-tag', 'weit-hinter-den-huegeln', 'regen-um-halb-drei'], froehlich: ['barfuss-ans-wasser', 'kaffee-auf-dem-balkon', 'boogie-fuer-kalte-fuesse'], walzer: ['walzer-im-leeren-saal'] };
export function findWishes(pop, text) {
  const words = norm(text).split(' ').filter(Boolean), tight = words.join(''); if (tight.length < 2) return [];
  return pop.map((w) => ({ w, t: norm(w.t), h: norm([w.t, w.k, w.w, 'pop'].join(' ')) })).filter((x) => words.every((q) => (q.length < 4 ? (' ' + x.h).includes(' ' + q) : x.h.includes(q))) || (tight.length > 4 && x.h.replace(/ /g, '').includes(tight)))
    .map((x) => ({ ...x, z: x.t.startsWith(words.join(' ')) ? 0 : 1 })).sort((a, b) => a.z - b.z).map((x) => x.w).slice(0, 24);
}
export function wishRows(list, { q, open }) {
  if (!list.length) return ''; const cut = !q && !open && list.length > FEW + 4;
  return `<h2 class="stufe">Pop und Filmmusik${cut ? `<button class="mehr" data-mehr="pop">Alle ${list.length} zeigen</button>` : ''}</h2><p class="stufe mute klein">Diese Lieder sind geschützt, darum fehlen hier die Noten. Mit einer gekauften Notendatei übst du sie genau wie alle anderen.</p>
  <div class="wuensche">${(cut ? list.filter((w, i) => list.findIndex((x) => x.k === w.k) === i).slice(0, FEW) : list).map((w) => `<button data-wunsch="${w.i}"><span><b>${esc(w.t)}</b><span class="mute">${esc(w.k)}</span></span>${icon('plus')}</button>`).join('')}</div>`;
}
export function openWish(w, { songs, go, pick }) {
  const list = LIKE[w.s] || LIKE.ballade, near = songs.find((s) => s.id === 'pop-' + list[w.i % list.length]);
  const el = dialog(`<h2>${esc(w.t)}</h2><p>${esc(w.k)}</p>
  <ol class="holen"><li><b>MIDI-Datei kaufen</b><span>Such „${esc(w.t)}“ in einem Laden für MIDI-Dateien, zum Beispiel bei Geerdes. Nicht jedes Lied gibt es dort. Ein PDF reicht nicht, das ist nur ein Bild.</span></li><li><b>Hier öffnen</b><span>Lade die Datei auf dieses Gerät, tippe unten auf „Datei öffnen“ und wähle sie aus.</span></li><li><b>Spielen</b><span>Aus der Fassung für die ganze Band mache ich einen einfachen Klaviersatz mit Lernweg.</span></li></ol>
  ${near ? `<button class="choice" data-a="near"><span><b>Bis dahin: ${esc(near.title)}</b><span class="mute">Eigenes Stück im Popstil, gleich spielbar</span></span></button>` : ''}
  <div class="acts"><button class="btn quiet" data-a="zu">Schließen</button><button class="btn" data-a="datei">${icon('plus')}Datei öffnen</button></div>`);
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeDialog(); if (a === 'near') go('lied-' + near.id); if (a === 'datei') pick(w); });
}
