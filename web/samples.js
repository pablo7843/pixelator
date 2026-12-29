// Four "photos" worked out with maths, so the page ships no images. Each takes x, y from 0 to 1 and returns a colour.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sat = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a * noise(x, y); x = x * 2 + 7; y = y * 2 + 3; a /= 2; } return s; };

const SEA = .66;
function sunset(x, y) {
  if (y > SEA) {
    const d = y - SEA, wob = (noise(x * 14, d * 220) - .5) * (.02 + d * .22), c = sky(x + wob, SEA - d * 1.35), k = noise(x * 26 + 4, d * 260 / (1 + d * 5));
    return mix(mix(c, [96, 22, 78], .3 + d * .9), [255, 214, 150], k > .7 ? .35 * Math.exp(-Math.abs(x - .63) * 7) : 0);
  }
  return sky(x, y);
}
function sky(x, y) {
  let c = mix(mix([46, 28, 104], [214, 62, 112], step(0, .45, y)), [255, 178, 84], step(.34, SEA, y));
  const cloud = step(.46, .72, fbm(x * 2.6 + 3, y * 11)); c = mix(c, mix([255, 150, 130], [120, 48, 120], step(.1, .5, y) * .6), cloud * .75);
  const d = Math.hypot((x - .63) * 1.333, y - .47); c = mix(c, [255, 226, 150], Math.exp(-d * 7) * .8); if (d < .085) c = mix([255, 246, 200], [255, 208, 110], step(.4, .55, y));
  [[.58, .2, 2.2, [168, 70, 128]], [.62, .22, 3.7, [104, 42, 104]], [.665, .17, 6, [48, 22, 66]]].forEach(([base, amp, f, col], i) => { const top = base - amp * Math.max(0, fbm(x * f + i * 9.3, i + 1) - .22) * (1.2 - .5 * Math.abs(x - i * .5)); if (y > top) c = mix(col, [255, 150, 110], sat(.28 - (y - top) * 3) * (1 - i * .3)); });
  return c;
}
function planet(x, y) {
  const px = (x - .5) * 1.333, py = y - .5, R = .29;
  let c = mix([10, 8, 30], [70, 26, 92], step(.42, .8, fbm(x * 3, y * 3 + 5))), s = hash(Math.floor(x * 150), Math.floor(y * 112)); if (s > .994) c = mix(c, [255, 250, 230], .5 + hash(s, 1) * .5);
  const a = -.38, rx = px * Math.cos(a) - py * Math.sin(a), ry = px * Math.sin(a) + py * Math.cos(a), rr = Math.hypot(rx, ry * 3.6), ring = rr > .37 && rr < .6 ? (.55 + .45 * Math.sin(rr * 120)) * step(.37, .39, rr) * (1 - step(.57, .6, rr)) : 0;
  const d = Math.hypot(px, py), body = d < R;
  if (!body) c = mix(c, [90, 200, 230], Math.exp(-(d - R) * 34) * .5);
  if (body) {
    const z = Math.sqrt(R * R - d * d) / R, n = [px / R, py / R, z], li = sat(n[0] * -.62 + n[1] * -.42 + n[2] * .62), v = ry / R, band = fbm(rx * 3 / (z + .5) + 2, v * 7 + fbm(rx * 5, v * 5) * 1.6);
    c = mix(mix([232, 120, 66], [255, 216, 150], step(.3, .55, band)), [46, 128, 140], step(.52, .72, band)); c = mix([16, 8, 34], c, sat(.04 + li * 1.15)); c = mix(c, [140, 220, 240], (1 - z) ** 3 * li);
    if (rr > .37 && rr < .6 && ry < 0) c = mix(c, [10, 6, 20], .25);
  }
  return ring && !(body && ry < 0) ? mix(c, mix([196, 128, 104], [255, 232, 196], ring), .25 + ring * .7) : c;
}
const BALLS = [[-.95, .62, 3.5, .62, [226, 44, 58]], [.42, .8, 4.3, .8, [38, 132, 214]], [.35, .34, 2.35, .34, [255, 190, 44]], [1.45, .5, 3.2, .5, [66, 186, 104]], [-.28, .24, 2.05, .24, [186, 92, 214]]], SUN = [-.5, .78, -.38];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function hit(o, d) { let t = d[1] < 0 ? -o[1] / d[1] : 1e9, b = -1; BALLS.forEach((s, i) => { const q = [o[0] - s[0], o[1] - s[1], o[2] - s[2]], h = dot(q, d), g = h * h - dot(q, q) + s[3] * s[3]; if (g > 0) { const u = -h - Math.sqrt(g); if (u > 1e-3 && u < t) { t = u; b = i; } } }); return [t, b]; }
function trace(o, d, deep) {
  const [t, b] = hit(o, d), far = mix([250, 214, 188], [92, 128, 190], step(-.05, .6, d[1])); if (t > 1e8) return far;
  const p = o.map((v, i) => v + d[i] * t), s = BALLS[b], n = s ? p.map((v, i) => (v - s[i]) / s[3]) : [0, 1, 0];
  let c = s ? s[4] : (Math.floor(p[0] * 1.4) + Math.floor(p[2] * 1.4)) & 1 ? [236, 224, 206] : [120, 70, 72], sh = 0;
  for (let i = 0; i < 6; i++) { const l = SUN.map((v, k) => v + (hash(i, k) - .5) * .16); if (hit(p, l)[1] < 0) sh += 1 / 6; }
  c = c.map(v => v * (.28 + .8 * sat(dot(n, SUN)) * sh));
  if (deep) { const k = -2 * dot(n, d), r = d.map((v, i) => v + n[i] * k), fr = s ? .1 + .6 * (1 - sat(-dot(n, d))) ** 3 : .06; c = mix(c, trace(p, r, 0), fr); if (s) c = mix(c, [255, 255, 255], sat(dot(r, SUN)) ** 60 * sh); }
  return mix(c, far, step(5, 16, t));
}
function marbles(x, y) { const d = [(x - .5) * 1.333, (.5 - y) - .22, 1.15], l = Math.hypot(...d); return trace([.15, 1.35, -.4], d.map(v => v / l), 1); }
function flower(x, y) {
  let c = mix([18, 62, 48], [58, 118, 62], fbm(x * 2.4, y * 2.4 + 2));
  for (let i = 0; i < 16; i++) { const d = Math.hypot((x - hash(i, 2)) * 1.333, y - hash(i, 5)), r = .04 + hash(i, 9) * .09; c = mix(c, [178, 214, 120], (1 - step(r * .86, r, d)) * .28); }
  const px = (x - .5) * 1.333, py = y - .5, r = Math.hypot(px, py), a = Math.atan2(py, px);
  for (const [n, size, off, deep] of [[8, .46, .39, 0], [8, .37, 0, 1], [7, .25, .2, 2]]) {
    const f = ((a + off) * n / (Math.PI * 2) % 1 + 1) % 1 - .5, edge = size * (.42 + .58 * Math.sqrt(Math.max(0, Math.cos(f * Math.PI)))); if (r >= edge) { c = mix(c, [40, 8, 40], .45 * Math.exp(-(r - edge) * 40)); continue; }
    const k = r / edge, vein = .5 + .5 * Math.sin(f * 60); c = mix(mix([150, 18, 84], [255, 122, 158], k), [255, 226, 226], k ** 5 * .8); c = mix(c, [120, 10, 74], Math.abs(f) ** 2 * 1.6 + vein * .1 + (deep ? 0 : .12)); c = c.map(v => v * (1.02 - py * .5));
  }
  if (r < .1) { const s = hash(Math.floor(px * 95), Math.floor(py * 95)); c = mix(mix([255, 214, 70], [214, 116, 26], r / .1), [120, 56, 14], s > .62 ? .5 : 0); }
  return c;
}
export const SAMPLES = { sunset, planet, marbles, flower };
export function shoot(name, w, h) {
  const d = new Uint8ClampedArray(w * h * 4), f = SAMPLES[name];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f((x + .5) / w, (y + .5) / h), i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  return new ImageData(d, w, h);
}
