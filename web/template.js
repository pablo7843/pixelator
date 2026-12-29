// The printable pattern: a cover with the shopping list, then one page per board.
import { HAMA } from './hama.js';

/** Cell size on paper, cells per page, finished size of one cell, and canvas pixels per millimetre. */
export const CRAFTS = { hama: { mm: 5, cols: 29, rows: 29, real: 5, px: 8 }, stitch: { mm: 3, cols: 60, rows: 80, real: 25.4 / 14, px: 6 } };
export const MAX_PAGES = 60;
export function plan(craft, { w, h, counts }) {
  const c = CRAFTS[craft], x = Math.ceil(w / c.cols), y = Math.ceil(h / c.rows);
  return { x, y, pages: x * y, cm: [w, h].map(n => Math.round(n * c.real / 10)), total: counts.reduce((a, b) => a + b, 0) };
}
/** Colours in use, most needed first. With the Hama film each one carries its catalogue code. */
export function shopping({ pal, counts }, hama, lang) {
  return [...counts].map((count, i) => ({ i, count, rgb: [...pal.slice(i * 3, i * 3 + 3)] })).filter(c => c.count).sort((a, b) => b.count - a.count)
    .map((c, k) => ({ ...c, tag: hama ? HAMA[c.i][0].replace(/^H0?/, '') : String(k + 1), name: hama ? `${HAMA[c.i][0]} ${HAMA[c.i][lang === 'es' ? 3 : 2]}` : '#' + c.rgb.map(v => v.toString(16).padStart(2, '0')).join('') }));
}
const letters = n => (n > 25 ? letters(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
const dark = ([r, g, b]) => r * .299 + g * .587 + b * .114 < 140;

function board(result, craft, bx, by, tags) {
  const c = CRAFTS[craft], s = c.mm * c.px, cols = Math.min(c.cols, result.w - bx * c.cols), rows = Math.min(c.rows, result.h - by * c.rows);
  const cv = document.createElement('canvas'); cv.width = c.cols * s; cv.height = (craft === 'hama' ? c.rows : rows) * s; cv.style.width = c.cols * c.mm + 'mm';
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = ((by * c.rows + y) * result.w + bx * c.cols + x) * 4; if (!result.data[i + 3]) continue;
    const rgb = [result.data[i], result.data[i + 1], result.data[i + 2]], tag = tags.get(rgb.join()), cx = (x + .5) * s, cy = (y + .5) * s;
    g.fillStyle = `rgb(${rgb})`;
    if (craft === 'hama') { g.beginPath(); g.arc(cx, cy, s * .47, 0, 7); g.fill(); g.strokeStyle = '#0005'; g.lineWidth = 1; g.stroke(); } else g.fillRect(x * s, y * s, s, s);
    g.fillStyle = dark(rgb) ? '#fff' : '#000'; g.font = `700 ${s * (tag.length > 2 ? .42 : .52)}px Arial, sans-serif`; g.fillText(tag, cx, cy + s * .03);
  }
  // Thin lines everywhere, thick ones every ten cells of the whole picture.
  for (const [n, start, vertical] of [[c.cols, bx * c.cols, 1], [cv.height / s, by * c.rows, 0]]) for (let k = 0; k <= n; k++) {
    const thick = craft === 'stitch' && (start + k) % 10 === 0, t = thick ? 3 : 1, p = Math.min(k * s, (vertical ? cv.width : cv.height) - t); g.fillStyle = thick ? '#000' : '#0003';
    if (vertical) g.fillRect(p, 0, t, cv.height); else g.fillRect(0, p, cv.width, t);
  }
  return cv;
}

export function buildSheet(root, { result, craft, hama, lang, name, picture, t }) {
  const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };
  const p = plan(craft, result), list = shopping(result, hama, lang), tags = new Map(list.map(c => [c.rgb.join(), c.tag])), c = CRAFTS[craft];
  const table = el('ul', 'legend', ...list.map(col => { const s = el('i', '', col.tag); s.style.cssText = `background:rgb(${col.rgb});color:${dark(col.rgb) ? '#fff' : '#000'}`; return el('li', '', s, el('span', '', col.name), el('b', '', col.count.toLocaleString(lang))); }));
  const map = el('div', 'map'); map.style.cssText = `aspect-ratio:${result.w}/${result.h};background-image:url(${picture})`;
  for (let y = 0; y < p.y; y++) for (let x = 0; x < p.x; x++) { const k = el('span', '', letters(x) + (y + 1)); k.style.cssText = `left:${x * c.cols / result.w * 100}%;top:${y * c.rows / result.h * 100}%;width:${Math.min(c.cols, result.w - x * c.cols) / result.w * 100}%;height:${Math.min(c.rows, result.h - y * c.rows) / result.h * 100}%`; map.append(k); }
  const pages = [el('section', 'cover', el('h2', '', name), el('p', '', t.plan[craft](p)), map, table, ...(craft === 'hama' ? [el('p', '', t.scale), el('div', 'ruler', '5 cm')] : []))];
  for (let y = 0; y < p.y; y++) for (let x = 0; x < p.x; x++) pages.push(el('section', '', el('h3', '', `${letters(x)}${y + 1} · ${name}`), board(result, craft, x, y, tags)));
  root.replaceChildren(...pages);
}
