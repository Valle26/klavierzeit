// Kleine Bausteine für die Oberfläche
const I = { back: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>', again: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4"/>', skip: '<path d="M6 6l7.5 6L6 18zM18 6v12"/>', tune: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', tap: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9.2 5v14M14.8 5v14M7.6 5v7h3.2V5M13.2 5v7h3.2V5"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z"/>', gift: '<path d="M4 10.5h16v10H4zM3 6.5h18v4H3zM12 6.5v14M12 6.5C9 6.5 7 5.500 7.500 3.800S11 3 12 6.500c1-3.500 4-4.400 4.500-2.700S15 6.500 12 6.500z"/>', trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>' };
export const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]);
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
// Doppeltippen: Hat der erste Tipp etwas Neues unter den Finger geholt, zählt der zweite nicht
let tap = null;
addEventListener('click', (e) => { if (!e.detail) return; const was = tap, t = performance.now(), hit = e.target.closest?.('button,a,input') || e.target; tap = { t, x: e.clientX, y: e.clientY, el: hit }; if (was && t - was.t < 400 && was.el !== hit && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 40) { e.preventDefault(); e.stopPropagation(); } }, true);
// Ist die Seite großgezogen, muss man sie auch auf der Bühne wieder kleinziehen können
window.visualViewport?.addEventListener('resize', () => document.documentElement.classList.toggle('zoom', visualViewport.scale > 1.05));
let shut = null;
export function dialog(html, { onClose } = {}) {
  closeDialog(); const box = $('#dialog'), before = document.activeElement;
  box.innerHTML = `<div class="veil"><section class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</section></div>`;
  const veil = box.firstChild, sheet = veil.firstChild, h = $('h2', sheet); if (h) { h.id = 'dlg'; sheet.setAttribute('aria-labelledby', 'dlg'); }
  const key = (e) => { if (e.key === 'Escape') { closeDialog(); onClose?.(); } if (e.key === 'Tab') { const f = $$('button,input', sheet); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  veil.addEventListener('click', (e) => { if (e.target === veil) { closeDialog(); onClose?.(); } }); document.addEventListener('keydown', key); sheet.focus({ preventScroll: true });
  shut = () => { document.removeEventListener('keydown', key); box.textContent = ''; shut = null; if (before?.isConnected) before.focus({ preventScroll: true }); };
  return sheet;
}
export const closeDialog = () => shut?.();
export const seg = (name, value, list) => `<div class="seg" role="group" aria-label="${esc(name)}" data-seg="${esc(name)}">${list.map(([v, t]) => `<button data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(t)}</button>`).join('')}</div>`;
export function onSeg(root, name, fn) { const g = $(`[data-seg="${name}"]`, root); g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', g).forEach((x) => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v); }); }
