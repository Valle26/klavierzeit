// Bekannte Songs aus Pop und Film, deren Noten geschützt sind: Sie stehen in der Suche, die Noten bringt man selbst mit.
import { norm } from './music.js';
import { $, icon, esc, dialog, closeDialog } from './ui.js';

const FEW = 12;
// Eigene Stücke mit ähnlichem Gefühl: erst für einzelne Songs, dann für die Künstler, sonst nach Stimmung
const SONG = { 'Clocks': ['leuchtende-fenster'], 'Fix You': ['lichter-im-regen'], 'The Scientist': ['lichter-im-regen'], 'Yellow': ['papierlaternen'], 'Dancing Queen': ['tanz-auf-dem-boulevard'], 'The Winner Takes It All': ['abschied-am-gleis'], 'Thank You for the Music': ['applaus-fuer-alle'], 'Time': ['zeitlupe'], 'He’s a Pirate': ['unter-schwarzen-segeln'], 'Now We Are Free': ['arena-im-abendlicht'], 'Honor Him': ['arena-im-abendlicht'], 'River Flows in You': ['regen-auf-dem-dach'], 'Perfect': ['unser-kuechentanz'] };
const ARTIST = { 'Coldplay': ['sterne-ueber-dem-hafen', 'leuchtende-fenster', 'papierlaternen'], 'ABBA': ['sommer-in-blau', 'tanz-auf-dem-boulevard'], 'Hans Zimmer': ['jenseits-der-umlaufbahn', 'zeitlupe', 'das-land-hinter-dem-meer'], 'John Williams': ['das-land-hinter-dem-meer'], 'Howard Shore': ['das-land-hinter-dem-meer'], 'Ludovico Einaudi': ['leere-seiten'], 'Yiruma': ['regen-auf-dem-dach'], 'Yann Tiersen': ['karussell-am-montmartre'], 'Joe Hisaishi': ['karussell-am-montmartre'], 'Adele': ['sag-es-leise'], 'Ed Sheeran': ['unser-kuechentanz', 'papierlaternen'], 'Billie Eilish': ['fluestern-im-treppenhaus'], 'The Weeknd': ['nachtbus'], 'Dua Lipa': ['nachtbus'] };
const LIKE = { ballade: ['papierboote', 'lichter-im-regen', 'sag-es-leise', 'stilles-versprechen', 'unser-kuechentanz', 'brief-ohne-adresse'], treibend: ['richtung-norden', 'nachtbus', 'sterne-ueber-dem-hafen', 'erster-zug-am-morgen'], melancholisch: ['leere-seiten', 'schnee-vor-tag', 'fluestern-im-treppenhaus', 'weit-hinter-den-huegeln', 'regen-um-halb-drei'], froehlich: ['sommer-in-blau', 'barfuss-ans-wasser', 'kaffee-auf-dem-balkon', 'applaus-fuer-alle', 'boogie-fuer-kalte-fuesse'], walzer: ['karussell-am-montmartre', 'walzer-im-leeren-saal'] };
export const alike = (w) => { const list = SONG[w.t] || ARTIST[w.k] || LIKE[w.s] || LIKE.ballade; return 'pop-' + list[w.i % list.length]; };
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
  const id = alike(w), near = songs.find((s) => s.id === id), web = 'https://www.google.com/search?q=' + encodeURIComponent(`${w.t} ${w.k} Midifile kaufen`);
  const el = dialog(`<h2>${esc(w.t)}</h2><p>${esc(w.k)}</p>
  ${near ? `<button class="choice" data-a="near"><span><b>Gleich spielen: ${esc(near.title)}</b><span class="mute">Eigenes Stück mit ähnlichem Gefühl</span></span></button>` : ''}
  <ol class="holen"><li><b>MIDI-Datei kaufen</b><span>Such „${esc(w.t)}“ in einem Laden für MIDI-Dateien, zum Beispiel bei Geerdes. Ein PDF reicht nicht, das ist nur ein Bild. <a href="${esc(web)}" target="_blank" rel="noopener noreferrer">Läden im Netz suchen</a></span></li><li><b>Hier öffnen</b><span>Lade die Datei auf dieses Gerät, tippe unten auf „Datei öffnen“ und wähle sie aus.</span></li><li><b>Spielen</b><span>Aus der Fassung für die ganze Band mache ich einen einfachen Klaviersatz mit Lernweg.</span></li></ol>
  <div class="acts"><button class="btn quiet" data-a="zu">Schließen</button><button class="btn" data-a="datei">${icon('plus')}Datei öffnen</button></div>`);
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeDialog(); if (a === 'near') go('lied-' + near.id); if (a === 'datei') pick(w); });
}
