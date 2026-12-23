// Sprechblasen: erklären beim ersten Öffnen einer Seite die Knöpfe, direkt daneben. Jede kommt nur einmal, höchstens drei auf einmal.
import { settings, saveSettings } from './store.js';
import { $, esc } from './ui.js';

let shut = null;
export const closeTips = () => shut?.();
const seen = (ids) => saveSettings({ tipps: settings.tipps === 'aus' ? 'aus' : [...new Set([...(settings.tipps || []), ...ids])] });
export const known = (...ids) => seen(ids);
export const freshTips = () => saveSettings({ tipps: [] });

// list: [Kennung, Element oder Auswahl, Überschrift, Text]. Gibt true zurück, wenn etwas gezeigt wird
export function tips(root, list, onClose = () => {}) {
  closeTips(); if (settings.tipps === 'aus' || $('#dialog').firstChild) return false;
  const open = list.filter(([id, q]) => !(settings.tipps || []).includes(id) && $(q, root)?.getClientRects().length && getComputedStyle($(q, root)).visibility !== 'hidden').slice(0, 3); if (!open.length) return false;
  const box = document.createElement('div'), before = document.activeElement; let i = 0; box.className = 'tipps'; document.body.append(box);
  // Reihen sind oft breiter als ihr Inhalt: dann zählt der Inhalt
  const frame = (el) => { const all = el.matches('.band,.perlen') ? [...el.children].map((c) => c.getBoundingClientRect()) : [el.getBoundingClientRect()]; return { left: Math.min(...all.map((r) => r.left)), right: Math.max(...all.map((r) => r.right)), top: Math.min(...all.map((r) => r.top)), bottom: Math.max(...all.map((r) => r.bottom)) }; };
  const place = () => {
    const el = $(open[i][1], root); if (!el?.isConnected) return end(); const b = frame(el), pad = 8, W = innerWidth, H = innerHeight, hole = $('.loch', box), card = $('.tipp', box);
    const x0 = Math.max(4, b.left - pad), y0 = Math.max(4, b.top - pad), x1 = Math.min(W - 4, b.right + pad), y1 = Math.min(H - 4, b.bottom + pad), r = Math.min(30, (y1 - y0) / 2);
    Object.assign(hole.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px', borderRadius: r + 'px' });
    const w = card.offsetWidth, h = card.offsetHeight, mid = (x0 + x1) / 2, left = Math.min(W - w - 12, Math.max(12, mid - w / 2)), under = y1 + h + 22 <= H, over = y0 - h - 22 >= 0;
    if (!under && !over && Math.max(W - x1, x0) >= w + 26) { // im flachen Fenster daneben
      const right = W - x1 >= w + 26, y = (y0 + y1) / 2, top = Math.min(H - h - 12, Math.max(12, y - h / 2)); card.style.left = (right ? x1 + 14 : x0 - w - 14) + 'px'; card.style.top = top + 'px'; card.dataset.wo = right ? 'rechts' : 'links'; card.style.setProperty('--y', Math.min(h - 24, Math.max(24, y - top)) + 'px'); return;
    }
    // Ist das Gezeigte zu groß, liegt die Blase unten darauf
    card.style.left = left + 'px'; card.style.top = (under ? y1 + 14 : over ? y0 - h - 14 : H - h - 12) + 'px'; card.dataset.wo = under ? 'unten' : over ? 'oben' : 'auf'; card.style.setProperty('--x', Math.min(w - 26, Math.max(26, mid - left)) + 'px');
  };
  const show = () => {
    const [id, q, h, t] = open[i], last = i === open.length - 1, el = $(q, root); seen([id]);
    if (el.closest('.scroller')) el.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.45 ? 'start' : 'center', inline: 'nearest' });
    box.innerHTML = `<div class="loch"></div><section class="tipp" role="dialog" aria-modal="true" aria-labelledby="tipp-h" tabindex="-1"><h2 id="tipp-h">${esc(h)}</h2><p>${esc(t)}</p><div><button class="aus" data-a="aus">Keine Tipps</button><span class="mute">${open.length > 1 ? `${i + 1} von ${open.length}` : ''}</span><button class="btn" data-a="weiter">${last ? 'Verstanden' : 'Weiter'}</button></div></section>`;
    place(); $('.tipp', box).focus({ preventScroll: true });
  };
  const next = () => { if (++i < open.length) show(); else end(); };
  const end = (quiet) => { if (!shut) return; shut = null; removeEventListener('resize', place); document.removeEventListener('keydown', key, true); box.remove(); if (before?.isConnected) before.focus({ preventScroll: true }); if (quiet !== 'still') onClose(); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } else if (e.key === 'Tab') { const f = [...box.querySelectorAll('button')], k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? f.length - 1 : 1) + f.length) % f.length].focus(); } };
  box.onclick = (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'aus') { saveSettings({ tipps: 'aus' }); end(); } else if (a === 'weiter' || !e.target.closest('.tipp')) next(); };
  shut = () => end('still'); addEventListener('resize', place); document.addEventListener('keydown', key, true); show(); return true;
}
