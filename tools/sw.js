// Legt die ganze App samt Liedern und Klängen auf dem Gerät ab. tools/build.mjs trägt Fassung und Dateiliste ein.
const VERSION = 'entwicklung', FILES = [], FROM = '';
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
