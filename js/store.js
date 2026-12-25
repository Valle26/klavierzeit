// Speichert Fortschritt, Einstellungen und eigene Lieder auf diesem Gerät. Funktioniert auch ohne Speicherrecht (dann nur bis zum Schließen).
// Läuft die App als claude.ai-Seite, liegt zusätzlich eine private Kopie im Speicher der angemeldeten Person.
const mem = new Map(), P = 'klavierzeit:', CLOUD = ['progress', 'settings'];
export function read(key, fallback) { if (mem.has(key)) return mem.get(key); try { const v = localStorage.getItem(P + key); if (v !== null) return JSON.parse(v); } catch {} return fallback; }
// Was gerade wirklich auf dem Gerät liegt: ein zweites Fenster kann inzwischen weitergeübt haben
export function disk(key) { try { return JSON.parse(localStorage.getItem(P + key)); } catch { return null; } }
export function write(key, value) { mem.set(key, value); let kept = true; try { localStorage.setItem(P + key, JSON.stringify(value)); } catch { kept = false; } push(key, value); return kept || !!cloud; }
export const drop = (key) => mem.delete(key);
export const settings = { view: 'score', input: null, accompany: true, volume: 0.8, help: 'auto', modus: 'lernen', funken: true, blattGross: false, blattNamen: false, ...read('settings', {}) };
export const saveSettings = (patch) => { Object.assign(settings, patch); write('settings', settings); };

// ---------- Private Kopie
let cloud = null; const waiting = new Map(), saved = new Map(); let busy = false;
const jobs = (key, value) => key === 'own' ? Object.entries(value).map(([id, s]) => ['lied-' + id, s]) : CLOUD.includes(key) ? [[key, value]] : [];
function push(key, value) {
  if (!cloud) return;
  for (const [id, v] of jobs(key, value)) { const t = JSON.stringify(v); if (saved.get(id) !== t) waiting.set(id, t); }
  if (key === 'own') for (const id of saved.keys()) if (id.startsWith('lied-') && !value[id.slice(5)]) waiting.set(id, null);
  flush();
}
async function flush() {
  if (busy || !cloud) return; busy = true;
  while (waiting.size) {
    const [id, t] = waiting.entries().next().value; waiting.delete(id);
    try { if (t === null) { await cloud.doc(id).delete(); saved.delete(id); } else { await cloud.doc(id).set({ json: t }); saved.set(id, t); } } catch { if (!waiting.has(id)) waiting.set(id, t); break; }
  }
  busy = false;
}
const steps = (p) => Object.keys(p?.steps || {}).length;
export function mergeProgress(a, b) {
  const songs = { ...(b?.songs || {}) };
  for (const [id, p] of Object.entries(a?.songs || {})) { const q = songs[id]; if (!q || String(p.last || '') > String(q.last || '') || (String(p.last || '') === String(q.last || '') && steps(p) >= steps(q))) songs[id] = p; }
  return { ...(b || {}), ...(a || {}), songs };
}
// Holt die private Kopie, führt sie mit dem Gerät zusammen und meldet sich, wenn sich etwas geändert hat.
export async function connect(onChange) {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const col = db.collection('data/users/' + id), snap = await col.get(), found = new Map();
    if (snap.metadata?.fromCache) return;
    snap.docs.forEach((d) => { try { const t = d.data().json; found.set(d.id, JSON.parse(t)); saved.set(d.id, t); } catch {} });
    const had = { progress: read('progress', null), settings: read('settings', null), own: read('own', {}) }, removed = read('entfernt', []);
    const progress = mergeProgress(had.progress, found.get('progress')), own = { ...had.own };
    for (const [k, v] of found) if (k.startsWith('lied-') && !own[k.slice(5)] && !removed.includes(k.slice(5))) own[k.slice(5)] = v;
    if (!had.settings && found.has('settings')) Object.assign(settings, found.get('settings'));
    cloud = col; write('progress', progress); write('own', own); write('settings', settings);
    onChange({ progress, own });
  } catch {}
}
