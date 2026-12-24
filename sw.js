// Legt die ganze App samt Liedern und Klängen auf dem Gerät ab. tools/build.mjs trägt Fassung und Dateiliste ein.
const VERSION = '5b841bf570b9-h', FILES = ["./","css/app.css","fonts/Bravura.woff2","fonts/Figtree-ext.woff2","fonts/Figtree.woff2","icon-180.png","icon-192.png","icon-512.png","icon-maskable.png","icon.svg","index.html","js/anspielen.js","js/app.js","js/coach.js","js/engine.js","js/engrave.js","js/erkennen.js","js/gruss.js","js/import.js","js/listen.js","js/midi.js","js/music.js","js/post.js","js/practice.js","js/rundgang.js","js/sound.js","js/spiel.js","js/stage.js","js/store.js","js/tipps.js","js/ui.js","js/wunsch.js","manifest.webmanifest","samples/A1.mp3","samples/A2.mp3","samples/A3.mp3","samples/A4.mp3","samples/A5.mp3","samples/A6.mp3","samples/C2.mp3","samples/C3.mp3","samples/C4.mp3","samples/C5.mp3","samples/C6.mp3","samples/C7.mp3","samples/CREDITS.txt","samples/Ds2.mp3","samples/Ds3.mp3","samples/Ds4.mp3","samples/Ds5.mp3","samples/Ds6.mp3","samples/Fs2.mp3","samples/Fs3.mp3","samples/Fs4.mp3","samples/Fs5.mp3","samples/Fs6.mp3","samples/manifest.json","songs/QUELLEN.txt","songs/erkennung/melodien.json","songs/index.json","songs/paket-1.json","songs/paket-10.json","songs/paket-11.json","songs/paket-12.json","songs/paket-13.json","songs/paket-14.json","songs/paket-15.json","songs/paket-16.json","songs/paket-17.json","songs/paket-18.json","songs/paket-19.json","songs/paket-2.json","songs/paket-20.json","songs/paket-21.json","songs/paket-22.json","songs/paket-23.json","songs/paket-24.json","songs/paket-25.json","songs/paket-26.json","songs/paket-27.json","songs/paket-28.json","songs/paket-29.json","songs/paket-3.json","songs/paket-30.json","songs/paket-31.json","songs/paket-32.json","songs/paket-33.json","songs/paket-34.json","songs/paket-35.json","songs/paket-36.json","songs/paket-37.json","songs/paket-38.json","songs/paket-4.json","songs/paket-5.json","songs/paket-6.json","songs/paket-7.json","songs/paket-8.json","songs/paket-9.json","songs/pop.json"], FROM = 'docs/';
const CACHE = 'klavierzeit-' + VERSION;
// Im WLAN geht auch mal eine Datei verloren: bis zu viermal holen, sonst bliebe die App ohne Vorrat
async function get(c, f, tries = 4) {
  try { const r = await fetch(FROM + f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); }
  catch (e) { if (tries < 2) throw e; await new Promise((ok) => setTimeout(ok, 1500)); return get(c, f, tries - 1); }
}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => get(c, f))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('klavierzeit-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
// Eine neue Fassung wartet, bis die App es erlaubt. So mischen sich nie alte und neue Teile, und kein Üben wird unterbrochen.
self.addEventListener('message', (e) => { if (e.data === 'neu') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const ask = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(ask, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
