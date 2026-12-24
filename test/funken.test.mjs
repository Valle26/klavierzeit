import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSparks } from '../js/funken.js';
const key = { cx: 100, w: 40 };
test('ein Treffer funkelt und ist nach drei Sekunden restlos weg', () => {
  const s = createSparks(); s.strike(key, 'r', 400); assert.ok(s.count > 20);
  for (let i = 0; i < 180; i++) s.step(1 / 60, [], 400); assert.equal(s.count, 0);
});
test('kurze Töne ziehen weniger Schweife', () => {
  const a = createSparks(), b = createSparks(); a.strike(key, 'r', 400, 1); b.strike(key, 'r', 400, 0.4); assert.ok(b.count < a.count);
});
test('auch ein Dauerfeuer bleibt begrenzt', () => {
  const s = createSparks(); for (let i = 0; i < 1200; i++) { if (i % 6 === 0) for (let k = 0; k < 6; k++) s.strike(key, 'l', 400); s.step(1 / 60, [[key, 'l']], 400); } assert.ok(s.count < 1600, String(s.count));
});
