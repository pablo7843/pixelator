// The darkroom: wall, enlarger, tray, shelf and bench. Everything is drawn from the layout, so it follows any screen.
import { C, P, S, bayer } from './kit.js';

/** The wall, painted once per resize. */
export function paintRoom(cv, U) {
  const W = cv.width = Math.ceil(innerWidth / U), H = cv.height = Math.ceil(innerHeight / U), p = new P(cv);
  p.r(0, 0, W, H, C.wall);
  for (let y = 0; y < H; y += 8) { p.r(0, y, W, 1, C.tile); for (let x = (y / 8 & 1) * 8; x < W; x += 16) p.r(x, y, 1, 8, C.tile); }
  const cx = W * .34, cy = H * .42;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = 1 - Math.hypot((x - cx) / (W * .5), (y - cy) / (H * .62)), b = bayer(x, y);
    if (d > b * 1.15) p.r(x, y, 1, 1, d > .62 + b * .5 ? C.glow2 : C.glow1);
  }
}

function enlarger(p, x, base, h, on) {
  const top = base - h;
  p.box(x, base - 5, 46, 5, C.wood, C.steel, C.wood2);
  p.box(x + 4, top, 6, h - 4, C.steel2, C.steel, null); p.r(x + 6, top + 1, 1, h - 6, C.steel);
  for (let y = top + 6; y < base - 8; y += 5) p.r(x + 8, y, 1, 1, C.k);
  const hy = top + 10;
  p.box(x + 9, hy + 10, 12, 5, C.steel3, C.steel2);
  p.soft(x + 18, hy - 4, 22, 20, C.k); p.soft(x + 19, hy - 3, 20, 18, C.deep); p.r(x + 20, hy - 2, 18, 2, C.red); p.r(x + 20, hy + 11, 18, 2, C.dark);
  for (let i = 0; i < 4; i++) p.r(x + 23, hy + 3 + i * 2, 12, 1, C.dark);
  for (let i = 0; i < 4; i++) p.box(x + 21 + i, hy + 15 + i * 3, 16 - i * 2, 4, i & 1 ? C.steel3 : C.steel2);
  const ly = hy + 28; p.box(x + 25, ly, 8, 5, C.steel, C.w); p.r(x + 27, ly + 4, 4, 1, on ? C.amber : C.red);
  p.disc(x + 7, hy + 22, 3, C.k); p.disc(x + 7, hy + 22, 2, C.amber);
  for (let y = ly + 5; y < base - 6; y++) { const w = 2 + (y - ly - 5) / (base - 11 - ly) * 13; for (let i = -Math.round(w); i <= w; i++) if (bayer(x + 29 + i, y) < (on ? .5 : .3)) p.r(x + 29 + i, y, 1, 1, on ? C.amber : C.deep); }
  p.r(x + 15, base - 6, 28, 1, C.paper);
}

const BOTTLES = [['R', '#a33a2c', 13], ['P', '#c9893c', 10], ['F', '#6f2b45', 14]];
function shelf(p, x, y, t) {
  p.box(x - 1, y, 48, 4, C.wood, C.steel, C.wood2); p.r(x + 3, y + 4, 2, 5, C.wood3); p.r(x + 41, y + 4, 2, 5, C.wood3);
  BOTTLES.forEach(([letter, col, h], i) => {
    const bx = x + 1 + i * 15, by = y - h - 5;
    p.box(bx + 3, by - 1, 5, 4, C.k, C.steel2); p.r(bx + 4, by + 2, 3, 3, C.glass);
    p.soft(bx, by + 4, 11, h + 1, C.k); p.soft(bx + 1, by + 5, 9, h - 1, col); p.r(bx + 2, by + 6, 1, h - 4, C.hot);
    p.r(bx + 3, by + 7, 6, 7, C.paper); p.t(letter, bx + 4, by + 8, C.dark);
  });
  // The timer: one turn a minute.
  const cx = x + 22, cy = y - 40, a = t / 60 * Math.PI * 2 - Math.PI / 2;
  p.disc(cx, cy, 14, C.k); p.disc(cx, cy, 13, C.steel2); p.disc(cx, cy, 11, C.paper);
  for (let i = 0; i < 12; i++) { const b = i * Math.PI / 6; p.r(cx + Math.cos(b) * 9, cy + Math.sin(b) * 9, 1, 1, C.dark); }
  p.line(cx, cy, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, C.red); p.line(cx, cy, cx + 3, cy - 4, C.k); p.r(cx - 1, cy - 1, 2, 2, C.k);
  p.box(cx - 2, cy - 18, 5, 4, C.red, C.hot);
}
function safelight(p, x, y, t) {
  const lit = !(t % 14 > 13.8);
  for (let j = 0; j < 46; j++) for (let i = -14 - j * .5; i < 14 + j * .5; i++) if (bayer(x + i | 0, y + 14 + j) < (1 - j / 46) * (lit ? .42 : .2)) p.r(x + i, y + 14 + j, 1, 1, C.glow3);
  p.r(x - 1, y - 40, 2, 34, C.k); p.box(x - 6, y - 6, 12, 5, C.steel3, C.steel2);
  p.soft(x - 14, y - 2, 28, 16, C.k); p.soft(x - 13, y - 1, 26, 14, C.steel2); p.r(x - 11, y + 1, 22, 10, lit ? C.red : C.deep); if (lit) { p.r(x - 10, y + 2, 9, 2, C.hot); p.r(x - 10, y + 4, 2, 3, C.hot); }
}
function boxes(p, x, base, t) {
  p.box(x, base - 9, 40, 9, C.paper2, C.paper, C.steel2); p.r(x + 4, base - 8, 19, 7, C.deep); p.t('FOTO', x + 6, base - 7, C.w);
  p.box(x + 3, base - 16, 34, 8, C.deep, C.red, C.dark); p.r(x + 26, base - 14, 7, 4, C.paper);
  for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]]) S.cat.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') p.r(x + 10 + i + dx, base - 21 + j + dy, 1, 1, C.steel2); }); p.spr('cat', x + 10, base - 21); if (t % 5 > 2.5) { p.t('Z', x + 27, base - 29 - (t % 5 | 0), C.steel); }
}

/** tray and bench in canvas pixels: the tray hugs the photo, the bench starts at `bench`. */
export function paintScene(cv, { tray: q, bench, busy }, t) {
  const p = new P(cv), W = cv.width, H = cv.height;
  p.c.clearRect(0, 0, W, H);
  const left = q.x - 7, right = W - q.x - q.w - 7, tall = bench > 116;
  if (right > 48 && tall) { const x = q.x + q.w + 8 + (right - 46) / 2 | 0; safelight(p, x + 23, 20, t); if (bench > 150) shelf(p, x, bench - 36, t); }
  p.r(0, bench, W, 1, C.k); p.r(0, bench + 1, W, 2, C.wood); p.r(0, bench + 3, W, 1, C.wood2); p.r(0, bench + 4, W, 2, C.k); p.r(0, bench + 6, W, H, C.wood3);
  for (let x = 20; x < W; x += 74) { p.r(x, bench + 6, 1, H, C.k); p.r(x + 1, bench + 6, 1, H, C.wood2); }
  if (left > 48 && bench > 80) enlarger(p, (left - 46) / 2 | 0, bench, Math.min(bench - 8, 118), busy);
  if (right > 48 && bench > 80) boxes(p, q.x + q.w + 7 + (right - 40) / 2 | 0, bench, t);

  // The tray: enamel rim, developer, and drips from the photo.
  const x = q.x - 6, y = q.y - 6, w = q.w + 12, h = q.h + 12;
  p.soft(x - 1, y - 1, w + 2, h + 2, C.k); p.soft(x, y, w, h, C.paper); p.soft(x + 1, y + 1, w - 1, h - 1, C.paper2); p.soft(x + 2, y + 2, w - 4, h - 4, C.steel2); p.r(x + 3, y + 3, w - 6, h - 6, C.dark);
  for (let i = x + 3; i < x + w - 3; i++) for (const [row, s] of [[y + 4, 1], [y + h - 5, -1]]) if (Math.sin(i * .35 + t * 2.2 * s) > .75) p.r(i, row, 1, 1, C.red);
  for (let j = y + 4; j < y + h - 4; j++) for (const [col, s] of [[x + 4, 1], [x + w - 5, -1]]) if (Math.sin(j * .35 + t * 2.2 * s) > .6) p.r(col, j, 1, 1, C.deep);
  for (const [cx, cy] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]]) p.r(cx, cy, 2, 2, C.w);
  const foot = y + h + 1;
  if (bench - foot > 1) for (const fx of [x + 14, x + w - 20]) { p.r(fx, foot - 1, 6, bench - foot + 1, C.k); p.r(fx + 1, foot, 4, bench - foot, C.steel2); }
  [.31, .58, .8].forEach((f, i) => { const k = (t * .55 + i * .37) % 1, dx = x + w * f | 0; p.r(dx, foot - 2, 1, 2, C.red); if (bench - foot > 3) p.r(dx, foot + k * k * (bench - foot - 1), 1, 2, C.red); p.r(dx - 2, bench, 5, 1, k > .85 ? C.hot : C.deep); });
}

/** A film canister with its strip pulled out, showing the palette. */
export function paintRoll(cv, pal, col) {
  const p = new P(cv), W = cv.width, n = pal.length / 3, x0 = 13, w = W - x0 - 1, rows = Math.max(1, Math.min(5, Math.ceil(n * 4 / w))), per = Math.ceil(n / rows);
  p.c.clearRect(0, 0, W, cv.height);
  p.r(x0 - 1, 2, w + 2, 14, C.k);
  for (let i = x0 + 1; i < W - 2; i += 3) { p.r(i, 3, 1, 1, C.steel2); p.r(i, 14, 1, 1, C.steel2); }
  for (let i = 0; i < n; i++) {
    const c = i % per, r = i / per | 0, a = x0 + Math.round(c * (w - 1) / per), b = x0 + Math.round((c + 1) * (w - 1) / per), y = 5 + Math.round(r * 8 / rows), y2 = 5 + Math.round((r + 1) * 8 / rows);
    p.r(a, y, b - a, y2 - y, `rgb(${pal.slice(i * 3, i * 3 + 3).join()})`);
  }
  p.box(3, 0, 6, 3, C.steel3, C.steel); p.soft(0, 2, 13, 14, C.k); p.r(1, 3, 11, 12, col); p.r(2, 3, 2, 12, C.w); p.r(10, 3, 2, 12, C.dark); p.r(1, 4, 11, 1, C.k); p.r(1, 13, 11, 1, C.k); p.box(3, 15, 6, 2, C.steel3);
}
