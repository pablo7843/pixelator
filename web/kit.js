// Pixel brush, palette and sprites, shared with my portfolio: whole rectangles on a low-resolution canvas.
export const C = {
  k: '#080205', w: '#fff3df', paper: '#f6e3c6', paper2: '#d9b48f', H: '#2f6b4d', h: '#1b4432', n: '#2bff6a', a: '#d8a657',
  wall: '#1a080e', tile: '#240c14', glow1: '#2d0f18', glow2: '#3d131c', glow3: '#54181f', red: '#ff4b3e', hot: '#ff8a6b', deep: '#8e1c24', dark: '#4a1018',
  wood: '#8a4630', wood2: '#5f2c22', wood3: '#431d19', steel: '#a8857c', steel2: '#6b4a48', steel3: '#3d2528', amber: '#ffb84d', glass: '#7a3428', S: '#ffb84d',
};
// 3×5 font: each digit is a row in octal.
export const F = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '75557', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55575', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '.': '00002' };
export const S = {
  me: ['.....kkkkkk.....', '...kkHHHHHHkk...', '..kHHHHHHHHHHk..', '.kHHHhhhhhhHHHk.', '.kHHhkkkkkkhHHk.', 'kHHhkkkkkkkkhHHk', 'kHHkkkkkkkkkkHHk', 'kHHkknkkkknkkHHk', 'kHHknknkknknkHHk', 'kHHkkkkkkkkkkHHk', 'kHHkknkkkknkkHHk', '.kHHkknnnnkkHHk.', '.kHHhkkkkkkhHHk.', '..kHHhhhhhhHHk..', '.kHHHHaHHaHHHHk.', 'kHHHHHaHHaHHHHHk'],
  cat: ['.........k..k', '..kkkkkk.kkkk', '.kkkkkkkkkSkS', 'kkkkkkkkkkkkk', 'kkkkkkkkkkkk.'],
  down: ['.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....', '..x..xx..x..', '...x.xx.x...', '....xxxx....', '.....xx.....', 'xx........xx', 'xx........xx', 'xxxxxxxxxxxx'],
};
S.up = [...S.down.slice(0, 8).reverse(), ...S.down.slice(8)];
export class P {
  constructor(cv) { this.c = cv.getContext('2d'); }
  r(x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  box(x, y, w, h, col, hi, lo) { this.r(x, y, w, h, C.k); this.r(x + 1, y + 1, w - 2, h - 2, col); if (hi) this.r(x + 1, y + 1, w - 2, 1, hi); if (lo) this.r(x + 1, y + h - 2, w - 2, 1, lo); }
  /** Box with its corners knocked off. */
  soft(x, y, w, h, col) { this.r(x + 1, y, w - 2, h, col); this.r(x, y + 1, w, h - 2, col); }
  spr(name, x, y, col, skip = '') { S[name].forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.' && !skip.includes(row[i])) this.r(x + i, y + j, 1, 1, row[i] === 'x' ? col : C[row[i]]); }); }
  t(txt, x, y, col) { for (const ch of txt) { const g = F[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (+g[j] & (4 >> i)) this.r(x + i, y + j, 1, 1, col); x += 4; } }
  disc(cx, cy, r, col) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); this.r(cx - w, cy + y, w * 2 + 1, 1, col); } }
  line(x0, y0, x1, y1, col) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, col); }
}
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered threshold, 0 to 1: how the light fades on the walls and how a photo appears in the tray. */
export const bayer = (x, y) => (B4[(x & 3) + (y & 3) * 4] + .5) / 16;
