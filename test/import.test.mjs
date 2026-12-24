import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { importFile, parseMusicXML, parseMidi, playOrder, splitHands, guessKey, spellIn, fingering, applyFingering, checkSong, difficulty } from '../js/import.js';
import { parsePitch, unpack, struck } from '../js/music.js';

// ── Kleiner XML-Leser, damit die Tests ohne Pakete laufen ──
class DOMParser {
  parseFromString(src) {
    const node = (name, attrs = {}) => ({
      nodeType: 1, nodeName: name, attrs, childNodes: [], nextSibling: null, get firstChild() { return this.childNodes[0] || null; },
      getAttribute(k) { return this.attrs[k] ?? null; }, get textContent() { return this.childNodes.map((c) => (c.nodeType === 3 ? c.data : c.textContent)).join(''); },
      getElementsByTagName(n) { const out = [], walk = (e) => e.childNodes.forEach((c) => { if (c.nodeType === 1) { if (c.nodeName === n) out.push(c); walk(c); } }); walk(this); return out; },
    });
    const un = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    const doc = node('#document'), stack = [doc], add = (c) => { const p = stack.at(-1), q = p.childNodes.at(-1); if (q) q.nextSibling = c; p.childNodes.push(c); };
    for (const m of src.matchAll(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g)) {
      if (m[6] !== undefined || m[1] !== undefined) add({ nodeType: 3, nodeName: '#text', data: m[1] ?? un(m[6]), nextSibling: null });
      else if (m[3] && m[2]) { if (stack.at(-1).nodeName !== m[3]) throw new Error('XML'); stack.pop(); } else if (m[3]) { const e = node(m[3], Object.fromEntries([...m[4].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((a) => [a[1], un(a[2] ?? a[3])]))); add(e); if (!m[5]) stack.push(e); }
    }
    if (stack.length > 1) throw new Error('XML');
    doc.documentElement = doc.childNodes.find((c) => c.nodeType === 1); return doc;
  }
}
const O = { DOMParser };

// ── Bausteine ──
const note = (p, dur, x = {}) => { const [, st, al, oc] = /^([A-G])(#|b)?(\d)$/.exec(p) || []; return `<note>${x.grace ? '<grace/>' : ''}${x.chord ? '<chord/>' : ''}${p === 'r' ? '<rest/>' : `<pitch><step>${st}</step>${al ? `<alter>${al === '#' ? 1 : -1}</alter>` : ''}<octave>${oc}</octave></pitch>`}${x.grace ? '' : `<duration>${dur}</duration>`}${x.tie ? '<tie type="start"/>' : ''}<voice>${x.voice || 1}</voice>${x.staff ? `<staff>${x.staff}</staff>` : ''}${x.f ? `<notations><technical><fingering>${x.f}</fingering></technical></notations>` : ''}${x.w ? `<lyric number="1"><syllabic>${x.syl || 'single'}</syllabic><text>${x.w}</text></lyric>` : ''}</note>`; };
const attrs = ({ div = 2, fifths = 0, mode = 'major', beats = 4, type = 4, staves } = {}) => `<attributes><divisions>${div}</divisions><key><fifths>${fifths}</fifths><mode>${mode}</mode></key><time><beats>${beats}</beats><beat-type>${type}</beat-type></time>${staves ? `<staves>${staves}</staves>` : ''}</attributes>`;
const back = (d) => `<backup><duration>${d}</duration></backup>`, rep = (dir) => `<barline><repeat direction="${dir}"/></barline>`, end = (n, ty) => `<barline><ending number="${n}" type="${ty}"/></barline>`, say = (w) => `<direction><direction-type><words>${w}</words></direction-type></direction>`;
const score = (parts, head = '') => `<?xml version="1.0"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise>${head}<part-list>${parts.map((p, i) => `<score-part id="P${i + 1}"><part-name>${p.name || 'Piano'}</part-name></score-part>`).join('')}</part-list>${parts.map((p, i) => `<part id="P${i + 1}">${p.bars.map((b, j) => `<measure number="${j + 1}">${b}</measure>`).join('')}</part>`).join('')}</score-partwise>`;
const four = (p) => note(p, 8);
const names = (song, h = 'r') => song.notes.filter((n) => n.h === h).map((n) => n.s);
const F = (str, h = 'r', d = 1) => fingering(str.split(' ').flatMap((g, i) => g.split('+').map((p) => ({ t: i * d, d, m: parsePitch(p).m }))), h).join('');

// ── Fingersatz ──
test('Fingersatz: Fünftonlage', () => {
  assert.equal(F('C4 D4 E4 F4 G4 F4 E4 D4 C4'), '123454321');
  assert.equal(F('C3 D3 E3 F3 G3 F3 E3 D3 C3', 'l'), '543212345');
});
test('Fingersatz: Tonleitern', () => {
  assert.equal(F('C4 D4 E4 F4 G4 A4 B4 C5', 'r', 0.5), '12312345');
  assert.equal(F('C5 B4 A4 G4 F4 E4 D4 C4', 'r', 0.5), '54321321');
  assert.equal(F('C3 D3 E3 F3 G3 A3 B3 C4', 'l', 0.5), '54321321');
  assert.equal(F('C4 B3 A3 G3 F3 E3 D3 C3', 'l', 0.5), '12312345');
  assert.equal(F('F4 G4 A4 Bb4 C5 D5 E5 F5', 'r', 0.5), '12341234');
});
test('Fingersatz: Dreiklänge und Oktaven', () => {
  assert.equal(F('C4+E4+G4'), '135');
  assert.equal(F('C3+E3+G3', 'l'), '531');
  assert.equal(F('C4+C5'), '15');
  assert.equal(F('C3 G3 E3 G3 C3 G3 E3 G3', 'l', 0.5), '51315131');
});
test('Fingersatz: vorhandene Finger bleiben, nie doppelt im Akkord', () => {
  const kept = fingering([{ t: 0, d: 1, m: 60, f: 2 }, { t: 1, d: 1, m: 62, f: 0 }], 'r'); assert.equal(kept[0], 2);
  for (const ch of ['C4+D4+F4+A4', 'B3+D4+F4+G4', 'E4+G#4+B4', 'D4+E4']) { const f = F(ch); assert.equal(new Set(f).size, f.length, ch); assert.equal([...f].sort().join(''), f); }
});

// ── MusicXML ──
test('Zwei Systeme, Akkorde, backup, Vorschlag, Tempo', () => {
  const xml = score([{ bars: [attrs({ staves: 2, fifths: 1 }) + '<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>96</per-minute></metronome></direction-type></direction>' + note('A4', 0, { grace: 1, staff: 1 }) + note('G4', 2, { staff: 1, f: 1 }) + note('B4', 2, { staff: 1, chord: 1 }) + note('r', 2, { staff: 1 }) + note('F#4', 4, { staff: 1 }) + back(8) + note('G3', 8, { staff: 2, voice: 5 }), note('G4', 8, { staff: 1 }) + back(8) + note('G2', 8, { staff: 2 })] }], '<work><work-title>Probe</work-title></work><identification><creator type="composer">Anna Test</creator></identification>');
  const s = parseMusicXML(xml, O);
  assert.deepEqual([s.title, s.composer, s.fifths, s.minor, s.bpm, s.length, s.bars, s.category], ['Probe', 'Anna Test', 1, false, 96, 8, [0, 4], 'Eigene']);
  assert.deepEqual(s.notes.map((n) => [n.t, n.d, n.s, n.h]), [[0, 4, 'G3', 'l'], [0, 1, 'G4', 'r'], [0, 1, 'B4', 'r'], [2, 2, 'F#4', 'r'], [4, 4, 'G2', 'l'], [4, 4, 'G4', 'r']]);
  assert.equal(s.notes[1].f, 1); assert.ok(s.notes.every((n) => n.f >= 1 && n.f <= 5)); assert.deepEqual(checkSong(s), []);
});
test('Bindebogen: beide Töne bleiben, nur der erste klingt', () => {
  const s = parseMusicXML(score([{ bars: [attrs() + note('C4', 4) + note('G4', 4, { tie: 1 }), note('G4', 4) + note('E4', 4, { tie: 1 })] }]), O);
  assert.deepEqual(s.notes.map((n) => n.tie || 0), [0, 1, 0, 0]); assert.equal(struck(s).length, 3);
});
test('Auftakt, Liedtext, Phrasen beginnen mit dem Auftakt', () => {
  const bar = note('G4', 2) + note('E4', 2) + note('C4', 4), last = note('G4', 6), up = note('G4', 2, { w: 'Freu', syl: 'begin' });
  const s = parseMusicXML(score([{ bars: [attrs() + up, note('E4', 8, { w: 'de', syl: 'end' }), bar, bar, note('E4', 6) + note('G4', 2), bar, bar, bar, last] }]), O);
  assert.equal(s.pickup, 1); assert.deepEqual(s.bars.slice(0, 3), [0, 1, 5]); assert.deepEqual(s.notes.slice(0, 2).map((n) => n.w), ['Freu-', 'de']);
  assert.deepEqual(checkSong(s), []); assert.deepEqual(s.sections.map((x) => [x.from, x.to]), [[0, 16], [16, 32]]);
});
test('Wiederholungen und Klammern: ausgespielt oder einmal', () => {
  const bars = [attrs() + four('C4'), end('1', 'start') + four('D4') + end('1', 'stop') + rep('backward'), end('2', 'start') + four('E4') + end('2', 'stop'), four('F4')], xml = score([{ bars }]);
  assert.deepEqual(names(parseMusicXML(xml, O)), ['C4', 'D4', 'C4', 'E4', 'F4']);
  assert.deepEqual(names(parseMusicXML(xml, { ...O, repeats: 'once' })), ['C4', 'E4', 'F4']);
});
test('Da Capo al Fine, Dal Segno al Coda', () => {
  const xml = score([{ bars: [attrs() + four('C4'), four('D4') + say('Fine'), four('E4'), four('F4') + say('D.C. al Fine')] }]);
  assert.deepEqual(names(parseMusicXML(xml, O)), ['C4', 'D4', 'E4', 'F4', 'C4', 'D4']);
  assert.deepEqual(playOrder([{}, { segno: 1 }, { tocoda: 1 }, { ds: 1 }, { coda: 1 }]), [0, 1, 2, 3, 1, 2, 4]);
  assert.deepEqual(playOrder([{ fwd: 1 }, { back: 2 }, { fwd: 1 }, { back: 3 }]), [0, 1, 0, 1, 2, 3, 2, 3, 2, 3]);
});
test('Takt- und Tonartwechsel, geteilter Takt an der Wiederholung', () => {
  const s = parseMusicXML(score([{ bars: [attrs() + four('C4'), attrs({ beats: 3, fifths: -1, div: 1 }) + note('Bb4', 3), note('F4', 2) + rep('backward'), rep('forward') + note('C5', 1), note('F4', 3)] }]), { ...O, repeats: 'once' });
  assert.deepEqual(s.times, [[1, 3, 4]]); assert.deepEqual(s.keys, [[1, -1]]); assert.deepEqual(s.bars, [0, 4, 7, 10]); assert.deepEqual(checkSong(s), []);
});
test('Gesang und Klavier, zwei getrennte Stimmen', () => {
  const voice = { name: 'Gesang', bars: [attrs() + note('C5', 8, { w: 'Mond' })] }, piano = { name: 'Klavier', bars: [attrs({ staves: 2 }) + note('E4', 8, { staff: 1 }) + back(8) + note('C3', 8, { staff: 2 })] };
  const s = parseMusicXML(score([voice, piano]), O); assert.deepEqual(names(s, 'r'), ['C5']); assert.deepEqual(names(s, 'l'), ['C3']); assert.equal(s.notes.find((n) => n.h === 'r').w, 'Mond'); assert.ok(s.hint);
  assert.deepEqual(names(parseMusicXML(score([voice, piano]), { ...O, melody: 'piano' })), ['E4']);
  const t = parseMusicXML(score([{ name: 'LH', bars: [attrs() + four('C3')] }, { name: 'RH', bars: [attrs() + four('G4')] }]), O); assert.deepEqual([names(t, 'r'), names(t, 'l')], [['G4'], ['C3']]);
});

// ── MXL ──
function zip(files) {
  const te = new TextEncoder(), out = [], dir = []; let off = 0;
  for (const [name, str, method] of files) {
    const nm = te.encode(name), raw = te.encode(str), data = method ? new Uint8Array(deflateRawSync(raw)) : raw;
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(8, method, true); h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nm.length, true);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(10, method, true); c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    out.push(new Uint8Array(h.buffer), nm, data); dir.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + data.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Uint8Array(Buffer.concat([...out, ...dir, new Uint8Array(e.buffer)]));
}
test('MXL: gepackt und ungepackt, Dateiname als Titel', async () => {
  const xml = score([{ bars: [attrs() + four('C4'), four('D4')] }]), box = '<container><rootfiles><rootfile full-path="noten/a.xml"/></rootfiles></container>';
  for (const m of [0, 8]) { const s = await importFile('Mein_Lied.mxl', zip([['META-INF/container.xml', box, m], ['x.xml', '<nix/>', 0], ['noten/a.xml', xml, m]]).buffer, O); assert.deepEqual([s.title, names(s)], ['Mein Lied', ['C4', 'D4']]); }
});

// ── MIDI ──
const vlq = (n) => { const o = [n & 127]; while ((n >>= 7)) o.unshift((n & 127) | 128); return o; };
const track = (ev) => { let t = 0; const o = []; for (const [at, ...b] of ev.sort((a, b) => a[0] - b[0] || (a[1] >> 4) - (b[1] >> 4))) { o.push(...vlq(at - t), ...b); t = at; } o.push(0, 0xff, 0x2f, 0); return [0x4d, 0x54, 0x72, 0x6b, 0, 0, o.length >> 8, o.length & 255, ...o]; };
const midi = (format, tracks, ppq = 480) => new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, format, 0, tracks.length, ppq >> 8, ppq & 255, ...tracks.flatMap(track)]);
const on = (t, d, m, ch = 0) => [[Math.round(t * 480), 0x90 | ch, m, 80], [Math.round((t + d) * 480), 0x80 | ch, m, 0]];
const meta = (type, ...d) => [0, 0xff, type, d.length, ...d];
test('MIDI Format 1: Tempo, Takt, Tonart, zwei Spuren', () => {
  const s = parseMidi(midi(1, [[meta(0x51, 0x09, 0x27, 0xc0), meta(0x58, 3, 2, 24, 8), meta(0x59, 1, 0)], [67, 69, 71, 74, 72, 71].flatMap((m, i) => on(i, 0.9, m)), [...on(0, 2.8, 43), ...on(3, 2.8, 50)]]));
  assert.deepEqual([s.bpm, s.time, s.fifths, s.bars, s.length], [100, [3, 4], 1, [0, 3], 6]);
  assert.deepEqual(s.notes.filter((n) => n.h === 'l').map((n) => [n.t, n.d, n.s]), [[0, 3, 'G2'], [3, 3, 'D3']]); assert.deepEqual(names(s), ['G4', 'A4', 'B4', 'D5', 'C5', 'B4']); assert.deepEqual(checkSong(s), []);
});
test('MIDI Format 0: Hände trennen, Triolen, ungenau gespielt, Auftakt', () => {
  const ev = [...on(3.02, 0.9, 67), ...on(4.01, 0.95, 72)];
  for (let i = 0; i < 3; i++) ev.push(...on(5 + i / 3 + 0.01, 0.3, [74, 76, 77][i])); ev.push(...on(6, 1.9, 79), ...on(4, 1.9, 48), ...on(6.02, 1.9, 52), ...on(8, 3.9, 72), ...on(8, 3.9, 48));
  const s = parseMidi(midi(0, [ev]));
  assert.equal(s.pickup, 1); assert.deepEqual(names(s, 'l'), ['C3', 'E3', 'C3']); assert.deepEqual(names(s), ['G4', 'C5', 'D5', 'E5', 'F5', 'G5', 'C5']);
  assert.deepEqual(s.notes.filter((n) => n.h === 'r').map((n) => +n.t.toFixed(2)), [0, 1, 2, 2.33, 2.67, 3, 5]); assert.deepEqual(checkSong(s), []);
});
test('MIDI: Ton über den Taktstrich wird gebunden', () => {
  const s = parseMidi(midi(1, [[...on(0, 3, 60), ...on(3, 2, 64), ...on(5, 3, 67)]]));
  assert.deepEqual(s.notes.map((n) => [n.t, n.d, n.tie || 0]), [[0, 3, 0], [3, 1, 1], [4, 1, 0], [5, 3, 0]]);
});
test('Hände trennen, Tonart und Schreibweise', () => {
  const g = [[0, 48], [0, 64], [0, 67], [1, 55], [1, 72], [2, 52], [2, 76], [3, 55], [3, 72]].map(([t, m]) => ({ t, d: 1, m })); splitHands(g); assert.deepEqual(g.map((n) => n.h).join(''), 'lrrlrlrlr');
  const k = guessKey('D4 E4 F4 G4 A4 Bb4 A4 C#4 E4 A3 D4'.split(' ').map((p, t) => ({ t, d: 1, m: parsePitch(p).m }))); assert.deepEqual([k.fifths, k.minor], [-1, true]);
  assert.deepEqual([spellIn(61, -1), spellIn(68, 0), spellIn(70, -1), spellIn(66, 1), spellIn(63, -3), spellIn(71, 0)], ['C#4', 'G#4', 'Bb4', 'F#4', 'Eb4', 'B4']);
});

// ── Fehlermeldungen ──
test('Freundliche deutsche Fehlermeldungen', async () => {
  const bytes = (s) => new TextEncoder().encode(s), bad = async (name, b, re) => { await assert.rejects(importFile(name, b, O), (e) => { assert.ok(e.friendly, e.stack); assert.match(e.message, re); return true; }); };
  await bad('a.xml', new Uint8Array(0), /leer/);
  await bad('a.pdf', bytes('%PDF-1.7'), /PDF/);
  await bad('a.txt', bytes('hallo'), /Format/);
  await bad('a.xml', bytes('<?xml version="1.0"?><html></html>'), /keine Notendatei/);
  await bad('a.xml', bytes('<?xml version="1.0"?><score-partwise><part>'), /beschädigt/);
  await bad('a.musicxml', bytes(score([{ bars: [attrs() + note('r', 8)] }])), /keine Noten/);
  await bad('a.mscz', zip([['stueck.mscx', '<museScore/>', 0]]), /MuseScore/);
  await bad('a.mxl', zip([['bild.png', 'x', 0]]), /keine Noten/);
  await bad('a.mxl', bytes('PK\x03\x04 kaputt und abgeschnitten, viel zu kurz'), /unvollständig/);
  await bad('a.mid', midi(2, [on(0, 1, 60)]), /mehrere Stücke/);
  await bad('a.mid', midi(1, [on(0, 1, 60)], 0xe728), /Takteinteilung/);
  await bad('a.mid', midi(1, [[meta(0x58, 4, 2, 24, 8)]]), /keine Töne/);
  await bad('a.mid', bytes('MThd'), /gültige MIDI/);
});

// ── Bibliothek ──
const LIB = new URL('../songs/library-index.json', import.meta.url);
test('Bibliothek: jede Datei ist gültig und passt zum Verzeichnis', { skip: !existsSync(LIB) }, () => {
  const index = JSON.parse(readFileSync(LIB)), ids = new Set(), titles = new Set(); let size = 0;
  assert.ok(index.length >= 120);
  for (const m of index) {
    const txt = readFileSync(new URL(`../songs/${m.id}.json`, import.meta.url), 'utf8'), s = unpack(JSON.parse(txt)); size += txt.length;
    assert.ok(!ids.has(m.id), m.id); ids.add(m.id); const key = m.title + '|' + m.composer; assert.ok(!titles.has(key), key); titles.add(key);
    assert.deepEqual(checkSong(s), [], m.id); assert.equal(m.bars, s.bars.length); assert.ok(m.bars <= 800 && m.level >= 1 && m.level <= 6 && m.credit && m.search && m.preview.length > 5, m.id);
    assert.ok(['Volkslied', 'Weihnachten', 'Klassik', 'Kinderlied', 'Welt', 'Pop'].includes(m.category)); assert.ok(s.notes.every((n) => n.f >= 1 && n.f <= 5), 'Finger ' + m.id);
    for (const h of ['r', 'l']) assert.ok(s.notes.some((n) => n.h === h), m.id); assert.ok(s.sections.every((x) => x.bar1 - x.bar0 >= 1 && x.bar1 - x.bar0 <= 5), 'Abschnitte ' + m.id); assert.ok(difficulty(s) > 0);
  }
  assert.ok(size < 32e6);
});

test('ZIP aus dem Notenladen: MIDI darin wird gefunden', async () => {
  const te = midi(1, [on(0, 1, 60), on(0, 1, 48)]), raw = String.fromCharCode(...te), z = (() => { const enc = TextEncoder.prototype.encode; TextEncoder.prototype.encode = function (x) { return x === raw ? te : enc.call(this, x); }; try { return zip([['Lizenz.pdf', 'x', 0], ['__MACOSX/._Lied.mid', 'x', 0], ['Mein_Hit.mid', raw, 8]]); } finally { TextEncoder.prototype.encode = enc; } })();
  const s = await importFile('kauf.zip', z.buffer, O); assert.equal(s.title, 'Mein Hit'); assert.deepEqual(s.notes.map((n) => n.m).sort(), [48, 60]);
});

test('MIDI mit ganzer Band: Melodie rechts, gebrochene Akkorde links', () => {
  // Kanon-Folge in C: C G Am Em F C F G, je ein Takt
  const roots = [[36, 0], [43, 0], [45, 1], [40, 1], [41, 0], [36, 0], [41, 0], [43, 0]], tuneNotes = [76, 74, 72, 71, 69, 67, 69, 71];
  const track = (c, list) => list.flatMap(([t, d, m]) => on(t, d, m, c));
  const melody = track(3, tuneNotes.flatMap((m, i) => [[i * 4, 1.9, m], [i * 4 + 2, 1.9, m]]));
  const bass = track(1, roots.flatMap(([r], i) => [0, 1, 2, 3].map((k) => [i * 4 + k, 0.9, r])));
  const pad = track(2, roots.flatMap(([r, mi], i) => [0, mi ? 3 : 4, 7].map((x) => [i * 4, 3.9, r + 12 + x])));
  const bells = track(5, roots.flatMap(([r], i) => [[i * 4 + 3, 0.5, r + 48], [i * 4 + 3.5, 0.5, r + 55]]));
  const drums = track(9, Array.from({ length: 64 }, (_, i) => [i / 2, 0.2, 42]));
  const s = parseMidi(midi(1, [[meta(0x58, 4, 2, 24, 8)], drums, bass, pad, bells, melody]));
  const R = s.notes.filter((n) => n.h === 'r'), L = s.notes.filter((n) => n.h === 'l');
  assert.deepEqual(R.map((n) => n.m), tuneNotes.flatMap((m) => [m, m]));
  roots.forEach(([r, mi], i) => { const bar = L.filter((n) => n.t >= i * 4 - 0.01 && n.t < i * 4 + 3.99).sort((a, b) => a.t - b.t || a.m - b.m); assert.equal(bar[0].m % 12, r % 12, 'Bass Takt ' + (i + 1)); assert.ok(bar.every((n) => [0, mi ? 3 : 4, 7].includes((n.m - r + 120) % 12)), 'Akkord Takt ' + (i + 1)); });
  assert.ok(L.every((n) => n.m >= 36 && n.m <= 62)); assert.match(s.hint, /Klaviersatz/); assert.deepEqual(checkSong(s), []);
});
