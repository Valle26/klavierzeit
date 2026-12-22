import test from 'node:test'; import assert from 'node:assert/strict'; import { schreiben, lesen } from '../js/gruss.js';
test('Gruß übersteht den Weg durch den Link, samt Aufnahme', async () => {
  const tape = [[0, 60, 0.6, 0.5], [480, 64, 0.7, 0.44], [2600, 67, 0.5, 1.2]], h = await schreiben({ lied: 'stille-nacht', an: 'Ä & <b>', von: 'Ü', text: 'Zeile\nzwei “…”', tape }), g = await lesen(h);
  assert.match(h, /^gruss-1[\w-]+$/); assert.equal(g.lied, 'stille-nacht'); assert.equal(g.an, 'Ä & <b>'); assert.equal(g.text, 'Zeile\nzwei “…”'); assert.deepEqual(g.tape.map((x) => x.slice(0, 2)), tape.map((x) => x.slice(0, 2)));
});
test('Kaputte Links machen nichts kaputt', async () => { const h = await schreiben({ lied: 'x' }); for (const x of ['', 'gruss-1', 'gruss-1abc', h.slice(0, -6), await schreiben({ lied: '../x' })]) assert.equal(await lesen(x), null); });
