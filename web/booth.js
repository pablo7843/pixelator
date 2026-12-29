// The photo booth: four photos on one sheet of paper, in a strip or two by two.
import { F } from './kit.js';

// White border and room for the date, as a share of the width of one photo.
const GAP = .06, FOOT = .16;

/** All the photos on one canvas, edge to edge, so the engine develops them with the same colours. */
export function join(frames, cols) {
  const { width: w, height: h } = frames[0], cv = document.createElement('canvas'); cv.width = w * cols; cv.height = h * frames.length / cols;
  const c = cv.getContext('2d', { willReadFrequently: true }); frames.forEach((f, i) => c.drawImage(f, i % cols * w, Math.floor(i / cols) * h, w, h));
  return cv;
}
/** Width over height of the finished sheet. It does not depend on the detail, so the sheet stays still. */
export const shape = (fw, fh, cols, rows) => (cols + (cols + 1) * GAP) / (rows * fh / fw + (rows + 1) * GAP + FOOT);

/** Lays the developed photos on paper. Paper and ink are the lightest and darkest colours of the film. */
export function mount(r, cols, rows, date) {
  const pw = r.w / cols, ph = r.h / rows, m = Math.max(1, Math.round(pw * GAP)), foot = Math.max(1, Math.round(pw * FOOT)), w = r.w + (cols + 1) * m, h = r.h + (rows + 1) * m + foot;
  const lights = Array.from(r.counts, (_, i) => r.pal[i * 3] * .299 + r.pal[i * 3 + 1] * .587 + r.pal[i * 3 + 2] * .114);
  const paper = lights.indexOf(Math.max(...lights)), ink = lights.indexOf(Math.min(...lights)), rgba = c => [...r.pal.slice(c * 3, c * 3 + 3), 255];
  const data = new Uint8ClampedArray(w * h * 4), counts = r.counts.slice(), cells = [];
  for (let i = 0, p = rgba(paper); i < data.length; i += 4) data.set(p, i);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = m + i * (pw + m), y = m + j * (ph + m); cells.push([x, y]);
    for (let k = 0; k < ph; k++) { const from = ((j * ph + k) * r.w + i * pw) * 4; data.set(r.data.subarray(from, from + pw * 4), ((y + k) * w + x) * 4); }
  }
  let dots = 0;
  const s = Math.floor(Math.min((foot + m) / 9, (w - m * 2) / (date.length * 4 - 1))), long = (date.length * 4 - 1) * s, x0 = Math.round((w - long) / 2), y0 = h - Math.round((foot + m + 5 * s) / 2);
  // With very little detail the date does not fit, and an unreadable one is worse than none.
  if (s) [...date].forEach((ch, n) => { for (let y = 0; y < 5 * s; y++) for (let x = 0; x < 3 * s; x++) if (+F[ch][Math.floor(y / s)] & (4 >> Math.floor(x / s))) { data.set(rgba(ink), ((y0 + y) * w + x0 + n * 4 * s + x) * 4); dots++; } });
  counts[paper] += w * h - r.w * r.h - dots; counts[ink] += dots;
  return { ...r, data, w, h, counts, used: counts.filter(Boolean).length, cells, pw, ph };
}
