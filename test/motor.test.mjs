// Runs the shipped .wasm through the same bridge the page uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMotor } from '../web/motor.js';
import { plan, shopping } from '../web/template.js';
import { HAMA } from '../web/hama.js';
import { mount, shape } from '../web/booth.js';

const bytes = readFileSync(new URL('../web/motor.wasm', import.meta.url));
const photo = (w, h) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set([i % w * 255 / w, (i / w | 0) * 255 / h, i * 7 & 255, 255], i * 4); return d; };
const opts = { w: 40, h: 30, mode: 2, strength: .8 }, GB = new Uint8Array([15, 56, 15, 48, 98, 48, 139, 172, 15, 155, 188, 15]), sum = a => a.reduce((x, y) => x + y, 0);

test('only palette colours come out, with every mode, cleaning and outline', async () => {
  const m = await loadMotor(bytes), ok = new Set(['15,56,15', '48,98,48', '139,172,15', '155,188,15']);
  m.load(photo(320, 240), 320, 240);
  for (let mode = 0; mode < 5; mode++) for (let clean = 0; clean < 4; clean++) for (let line = 0; line < 3; line++) {
    const r = m.develop({ ...opts, pal: GB, mode, clean, line });
    for (let i = 0; i < r.data.length; i += 4) assert.ok(ok.has(r.data.slice(i, i + 3).join()));
    assert.equal(sum(r.counts), 40 * 30);
    assert.equal(r.counts.filter(c => c).length, r.used);
  }
});
test('picks as many colours as asked, and survives changing photo and size', async () => {
  const m = await loadMotor(bytes);
  for (const [w, h] of [[64, 48], [2000, 1500], [100, 700], [1, 1]]) {
    m.load(photo(w, h), w, h);
    for (const s of [1, 24, 320]) { const r = m.develop({ ...opts, w: Math.min(w, s), h: Math.min(h, s), pal: 12, clean: 2, line: 2 }); assert.ok(r.used >= 1 && r.used <= 12); }
  }
});
test('an empty picture gives an empty palette, and using it does not break the engine', async () => {
  const m = await loadMotor(bytes);
  m.load(new Uint8Array(64 * 48 * 4), 64, 48); const { pal } = m.develop({ ...opts, pal: 16 }); assert.equal(pal.length, 0);
  m.load(photo(64, 48), 64, 48); assert.equal(m.develop({ ...opts, pal }).used, 0);
});

test('moving the frame changes the picture, down to the last corner', async () => {
  const m = await loadMotor(bytes), w = 20, h = 10, d = new Uint8Array(w * h * 4).fill(255);
  d.set([0, 0, 0, 255], (w * h - 1) * 4); m.load(d, w, h);
  const at = (x, y) => m.develop({ w: 1, h: 1, frame: { x, y, w: 1, h: 1 }, pal: new Uint8Array([0, 0, 0, 255, 255, 255]) }).data[0];
  assert.equal(at(18, 9), 255); assert.equal(at(19, 9), 0);
});
test('the pattern counts boards, size and beads', () => {
  const r = { w: 58, h: 30, pal: Uint8Array.from(HAMA.flatMap(c => c[1].match(/../g).map(v => parseInt(v, 16)))), counts: HAMA.map((_, i) => (i === 4 ? 1000 : i === 17 ? 740 : 0)) };
  assert.deepEqual(plan('hama', r), { x: 2, y: 2, pages: 4, cm: [29, 15], total: 1740 });
  assert.deepEqual(shopping(r, true, 'es').map(c => [c.tag, c.name, c.count]), [['5', 'H05 Rojo', 1000], [HAMA[17][0].replace(/^H0?/, ''), `${HAMA[17][0]} ${HAMA[17][3]}`, 740]]);
});
test('the booth sheet keeps the photos intact, the colours of the film and the count', async () => {
  const m = await loadMotor(bytes), ok = new Set(['15,56,15', '48,98,48', '139,172,15', '155,188,15']); m.load(photo(320, 960), 320, 960);
  for (const [cols, rows] of [[1, 4], [2, 2]]) for (const pw of [8, 64, 160]) {
    const ph = pw * 3 / 4, r = m.develop({ ...opts, w: pw * cols, h: ph * rows, pal: GB }), s = mount(r, cols, rows, '29.12.2026'), at = (p, x, y) => p.data.slice((y * p.w + x) * 4, (y * p.w + x) * 4 + 3).join();
    for (let i = 0; i < s.data.length; i += 4) assert.ok(ok.has(s.data.slice(i, i + 3).join()));
    assert.equal(sum(s.counts), s.w * s.h);
    s.cells.forEach(([x, y], n) => { for (const [i, j] of [[0, 0], [pw - 1, ph - 1]]) assert.equal(at(s, x + i, y + j), at(r, n % cols * pw + i, Math.floor(n / cols) * ph + j)); });
    assert.equal(at(s, 0, 0), '155,188,15');
    const below = s.data.slice((s.cells.at(-1)[1] + ph) * s.w * 4), inked = Array.from({ length: below.length / 4 }, (_, i) => below[i * 4] === 15).some(Boolean);
    assert.equal(inked, pw > 8, 'the date shows whenever it fits');
    if (pw > 8) assert.ok(Math.abs(s.w / s.h / shape(4, 3, cols, rows) - 1) < .03);
  }
});
