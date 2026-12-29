import { loadMotor } from './motor.js';
import { P, C, bayer } from './kit.js';
import { paintRoom, paintScene, paintRoll } from './scene.js';
import { SAMPLES, shoot } from './samples.js';
import { T, PALS, bytes } from './texts.js';
import { join, shape, mount } from './booth.js';
import { CRAFTS, MAX_PAGES, plan, shopping, buildSheet } from './template.js';

const $ = id => document.getElementById(id), U = 3, still = matchMedia('(prefers-reduced-motion: reduce)'), mouse = () => matchMedia('(pointer: fine)').matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), num = id => +$(id).value;
const store = { get() { try { return localStorage.lang; } catch { return null; } }, set(v) { try { localStorage.lang = v; } catch { /* private mode */ } } };
let lang = store.get() ?? (navigator.language.startsWith('es') ? 'es' : 'en'), t = T[lang];
let motor, shot, source, result, mine = null, live = null, booth = null, asking = 0, pal = 'auto', mode = 2, line = 0, craft = 'hama', tab = 'pixels', busy = 0, box = null, token = 0;

// ── Framing ────────────────────────────────────────────────────────
const RATIOS = { free: 0, square: 1, phone: 9 / 16, screen: 16 / 9, wide: 4 / 3, tall: 3 / 4 }, frame = { ratio: 'free', x: .5, y: .5 };
function crop() {
  const { width: W, height: H } = source, s = shot.strip, n = s && s.frames.length / s.cols;
  if (s) return { x: 0, y: 0, w: W, h: H, a: shape(W / s.cols, H / n, s.cols, n) };
  const a = RATIOS[frame.ratio] || W / H, w0 = Math.min(W, H * a), z = Math.min(num('zoom') / 100, Math.max(1, Math.max(w0, w0 / a) / 24));
  const w = clamp(Math.round(w0 / z), 1, W), h = clamp(Math.round(w0 / a / z), 1, H), x = clamp(frame.x, w / 2 / W, 1 - w / 2 / W), y = clamp(frame.y, h / 2 / H, 1 - h / 2 / H);
  frame.x = x; frame.y = y;
  return { x: clamp(Math.round(x * W - w / 2), 0, W - w), y: clamp(Math.round(y * H - h / 2), 0, H - h), w, h, a };
}
const pan = (dx, dy) => { frame.x += dx; frame.y += dy; later(); };
const zoomBy = k => { $('zoom').value = clamp(num('zoom') * k, 100, 800); later(); };

// ── Drawing the photo ──────────────────────────────────────────────
const after = $('after'), before = $('before'), flat = make('canvas'), big = make('canvas');
const palette = () => (pal === 'auto' ? num('colours') : bytes(PALS[pal][1]));

function develop() {
  if (!source || !motor) return;
  const s = shot.strip, cols = s ? s.cols : 1, rows = s ? s.frames.length / cols : 1, c = crop(), t0 = performance.now();
  // A sheet holds four photos, so it gets half as many pixels again.
  const k = Math.min(1, num('detail') * (s ? 1.5 : 1) / Math.max(c.w, c.h));
  const how = {
    w: cols * Math.max(1, Math.round(c.w / cols * k)), h: rows * Math.max(1, Math.round(c.h / rows * k)), frame: c, light: num('light'), contrast: num('contrast'), colour: num('colour'),
    pal: pal === 'auto' && live?.pal || palette(), mode, strength: num('strength') / 100, clean: num('clean'), line, sens: num('sens') / 100,
  };
  // Photo booth paper is white, whatever colours the photos bring.
  if (s && pal === 'auto') how.pal = Uint8Array.of(...motor.develop({ ...how, pal: how.pal - 1 }).pal, 255, 243, 223);
  result = motor.develop(how); if (s) result = mount(result, cols, rows, s.date);
  const ms = performance.now() - t0;
  $('ms').value = ms.toFixed(1).replace('.', t.comma) + ' ms' + (live ? ` · ${Math.round(live.fps)} fps` : '');
  busy = performance.now() + 250;
  if (pal === 'auto' && !live?.pal) paintRoll($('roll-auto'), result.pal, PALS.auto[0]);
  place(c); show(1);
  const b = before.getContext('2d'), X = before.width / result.w, Y = before.height / result.h;
  if (s) { b.drawImage(after, 0, 0); result.cells.forEach(([x, y], i) => b.drawImage(s.frames[i], x * X, y * Y, result.pw * X, result.ph * Y)); }
  else b.drawImage(source, c.x, c.y, c.w, c.h, 0, 0, before.width, before.height);
  if (tab === 'photo' && !s) paintMap(c);
  if (live) { if (live.stale) { live.stale = false; outputs(); } return; }
  after.setAttribute('aria-label', t.alt(shot.name ?? t.samples[shot.id], result.w, result.h));
  outputs(); report();
}
function report() {
  if (live) say(booth ? t.smile(Math.min(4, booth.frames.length + 1)) : t.live);
  else if (shot.strip) say(t.strip);
  else if (tab === 'photo') say(t.move(mouse()));
  else if (tab === 'finish' && mode && (num('clean') || line)) say(t.flat);
  else say(shot.id === 'mine' ? t.done(result.w, result.h, result.used) : t.sample(mouse()));
}
/** The photo keeps the same place whatever the detail: only the framing and the window change its size. */
function place(c) {
  const area = $('tray').getBoundingClientRect(), r = devicePixelRatio || 1, W = area.width - (innerWidth > 1000 ? 352 : innerWidth > 560 ? 72 : 58), H = area.height - 58;
  const w = Math.max(1, Math.round(Math.min(W, H * c.a) * r)), h = Math.max(1, Math.round(w / c.a));
  if (after.width === w && after.height === h) return;
  after.width = before.width = w; after.height = before.height = h; before.getContext('2d').imageSmoothingQuality = 'high';
  $('print').style.width = w / r + 'px'; $('print').style.height = h / r + 'px';
  layout();
}
/** k from 0 to 1: how much of the photo has come up on the paper. */
function show(k) {
  const { w, h } = result, img = new ImageData(new Uint8ClampedArray(result.data), w, h), d = img.data;
  if (k < 1) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (bayer(x, y) > k * 1.4 - .4 * (1 - (d[i] + d[i + 1] + d[i + 2]) / 765)) d.set([246, 227, 198, 255], i);
  flat.width = w; flat.height = h; flat.getContext('2d').putImageData(img, 0, 0);
  // Up to the next whole number of screen pixels, then gently down to the frame: every pixel looks the same size.
  const s = Math.ceil(after.width / w); big.width = w * s; big.height = h * s;
  const b = big.getContext('2d'), a = after.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(flat, 0, 0, big.width, big.height);
  a.clearRect(0, 0, after.width, after.height); a.imageSmoothingEnabled = big.width !== after.width; a.drawImage(big, 0, 0, after.width, after.height);
}
function reveal() {
  if (still.matches) return;
  const own = ++token, t0 = performance.now(), run = now => { if (own !== token) return; const k = clamp((now - t0) / 1100, 0, 1); show(k); if (k < 1) requestAnimationFrame(run); };
  run(t0); requestAnimationFrame(run);
}
let queued = false;
const later = () => { token++; if (live) { live.pal = null; live.stale = true; return; } if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; develop(); }); } };

function load(canvas, info) {
  stopCamera(); asking++; source = canvas; shot = info; result = null; frame.x = frame.y = .5; $('zoom').value = 100;
  motor.load(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  document.body.classList.toggle('strip', !!info.strip); if (info.strip) $('paper').querySelector(`[value="${info.strip.cols}"]`).checked = true;
  press(info.id); develop(); reveal(); if (info.strip) replay('fresh');
}
/** Plays a one-off animation on the paper, from the start even if it was still running. */
function replay(name) { const p = $('print'); p.classList.remove(name); void p.offsetWidth; p.classList.add(name); p.onanimationend = e => { if (e.target === p) p.classList.remove(name); }; }
const press = id => document.querySelectorAll('.shot').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
/** Hangs a photo of yours on the line and develops it. */
function adopt(cv, name, strip) {
  const thumb = make('canvas', { width: 32, height: 24 }), s = Math.max(32 / cv.width, 24 / cv.height), b = $('open').lastElementChild;
  thumb.getContext('2d').drawImage(cv, (32 - cv.width * s) / 2, (24 - cv.height * s) / 2, cv.width * s, cv.height * s);
  $('open').firstElementChild.replaceWith(thumb); b.dataset.t = 'yours'; b.textContent = t.yours;
  mine = [cv, { id: 'mine', name, strip }]; load(...mine);
}
async function open(file) {
  if (!file) return;
  say(t.opening);
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 4096 / Math.max(bmp.width, bmp.height));
    const cv = make('canvas', { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
    cv.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
    adopt(cv, file.name.replace(/\.[^.]*$/, '') || t.yours);
  } catch (e) { console.warn(e); say(t.bad); }
}

// ── Camera ─────────────────────────────────────────────────────────
async function startCamera() {
  const own = ++asking; let stream; say(t.asking);
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }); } catch (e) { if (own === asking) say(e.name === 'NotAllowedError' ? t.noPermit : t.noCamera); return; }
  const drop = () => stream.getTracks().forEach(k => k.stop());
  // Someone who picked another photo while the browser asked no longer wants the camera.
  if (own !== asking) return drop();
  const video = make('video', { srcObject: stream, muted: true, playsInline: true });
  // Browsers may report a 2×2 video until the first picture arrives.
  try { await video.play(); for (let i = 0; video.videoWidth < 3; i++) { if (i > 99) throw 0; await pause(50); } } catch { drop(); if (own === asking) say(t.noCamera); return; }
  if (own !== asking) return drop();
  token++; source = make('canvas', { width: video.videoWidth, height: video.videoHeight }); shot = { id: 'camera' }; frame.x = frame.y = .5; $('zoom').value = 100;
  live = { drop, video, fps: 30, last: 0, seen: -1, pal: null, at: 0, stale: true }; stream.getVideoTracks()[0].onended = () => { if (live?.video === video) { leaveCamera(); say(t.noCamera); } };
  document.body.classList.add('live'); label('shutter'); press('camera'); report(); requestAnimationFrame(film);
}
function film(now) {
  if (!live) return;
  requestAnimationFrame(film);
  if (live.video.currentTime === live.seen) return;
  live.seen = live.video.currentTime; if (live.last) live.fps += (1000 / Math.max(1, now - live.last) - live.fps) * .1; live.last = now;
  // Turning a phone swaps the sides of the video.
  const { videoWidth: w, videoHeight: h } = live.video; if (source.width !== w || source.height !== h) { source.width = w; source.height = h; live.pal = null; live.stale = true; }
  const c = source.getContext('2d', { willReadFrequently: true });
  c.setTransform(-1, 0, 0, 1, w, 0); c.drawImage(live.video, 0, 0, w, h); c.setTransform(1, 0, 0, 1, 0, 0);
  // A palette picked on every frame flickers, so it lasts three seconds.
  if (now - live.at > 3000) { live.pal = null; live.at = now; }
  motor.load(c.getImageData(0, 0, w, h).data, w, h); develop(); if (result.pal.length) live.pal ??= result.pal;
}
function stopCamera() { endBooth(); if (!live) return; live.drop(); live = null; document.body.classList.remove('live'); label('upload'); }
const leaveCamera = () => { stopCamera(); mine ? load(...mine) : sample('sunset'); };
const label = key => { const s = $('upload').lastElementChild; s.dataset.t = key; s.textContent = t[key]; };
function snap() { const z = $('zoom').value, { x, y } = frame; replay('flash'); adopt(source, t.camera.toLowerCase()); $('zoom').value = z; frame.x = x; frame.y = y; develop(); }

// ── Photo booth ────────────────────────────────────────────────────
const pause = ms => new Promise(r => setTimeout(r, ms));
async function startBooth() {
  if (!live) await startCamera();
  if (!live || booth) return;
  // Changing the shape halfway would leave photos of different sizes on the same sheet.
  const own = booth = { frames: [] }; press('booth'); label('cancel'); $('ratios').inert = true; document.body.classList.add('booth');
  for (let n = 1; n <= 4; n++) {
    report(); paintBooth(n - 1);
    for (const left of '321') { $('count').textContent = left; await pause(800); if (booth !== own) return; }
    $('count').textContent = ''; replay('flash');
    const c = crop(), first = own.frames[0] ?? { width: c.w, height: c.h }, cv = make('canvas', { width: first.width, height: first.height });
    // If the phone was turned halfway, the rest are trimmed to the shape of the first.
    const a = cv.width / cv.height, w = Math.min(c.w, c.h * a), h = w / a;
    cv.getContext('2d').drawImage(source, c.x + (c.w - w) / 2, c.y + (c.h - h) / 2, w, h, 0, 0, cv.width, cv.height); own.frames.push(cv); paintBooth(n);
    await pause(700); if (booth !== own) return;
  }
  // A strip is too thin for a phone's screen, so there it starts two by two.
  const cols = innerWidth > 560 ? 1 : 2, d = new Date(), date = [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(v => String(v).padStart(2, '0')).join('.');
  adopt(join(own.frames, cols), t.booth, { frames: own.frames, cols, date });
}
function endBooth() { if (!booth) return; booth = null; $('count').textContent = ''; document.body.classList.remove('booth'); $('ratios').inert = false; paintBooth(0); label('shutter'); press('camera'); if (live) report(); }
/** The booth, with a strip beside it that fills up as you take the photos. */
function paintBooth(n) {
  const p = new P($('booth').firstElementChild); p.r(0, 0, 32, 24, '#3a121a'); p.box(1, 2, 20, 21, C.deep, C.red, C.dark); p.r(3, 4, 16, 7, C.k); p.t('FOTO', 4, 5, C.amber); p.r(3, 12, 16, 10, C.k);
  for (let x = 3; x < 13; x += 2) p.r(x, 12, 1, 8, C.hot); for (let x = 4; x < 13; x += 2) p.r(x, 12, 1, 8, C.red); p.r(14, 18, 4, 1, C.steel); p.r(15, 19, 2, 3, C.steel2);
  p.r(23, 1, 8, 22, C.paper); for (let i = 0; i < 4; i++) p.r(24, 2 + i * 5, 6, 4, i < n ? C.red : C.glass);
}

// ── Layout: the scene is drawn around the photo ────────────────────
function layout() {
  const cv = $('scene'), lab = $('lab').getBoundingClientRect(), q = $('print').getBoundingClientRect(), b = $('bench').getBoundingClientRect(), m = 9;
  const W = Math.ceil(lab.width / U), H = Math.ceil(lab.height / U); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  box = { tray: { x: Math.round((q.left - m - lab.left) / U), y: Math.round((q.top - m - lab.top) / U), w: Math.round((q.width + m * 2) / U), h: Math.round((q.height + m * 2) / U) }, bench: Math.round((b.top - lab.top) / U) };
  paintScene(cv, { ...box, busy: performance.now() < busy }, 0);
}
let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (still.matches || document.hidden || !box || now - last < 110) return;
  last = now; paintScene($('scene'), { ...box, busy: now < busy }, now / 1000); face(now / 1000);
}
function face(s) { const p = new P($('me')); p.c.clearRect(0, 0, 18, 18); p.spr('me', 1, 2); if (s % 4.3 < .2) { p.r(5, 9, 8, 2, C.k); p.r(5, 10, 3, 1, C.n); p.r(10, 10, 3, 1, C.n); } $('led').classList.toggle('on', performance.now() < busy); }
/** The whole photo in small, with the frame on top. */
let mapBox;
function paintMap(c) {
  const cv = $('map'), p = new P(cv), k = Math.min((cv.width - 4) / source.width, (cv.height - 4) / source.height), w = source.width * k, h = source.height * k, x = Math.round((cv.width - w) / 2), y = Math.round((cv.height - h) / 2);
  mapBox = { x, y, w, h }; p.r(0, 0, cv.width, cv.height, C.k); p.c.drawImage(source, x, y, w, h); p.c.fillStyle = '#080205b0';
  const a = Math.round(x + c.x * k), b = Math.round(y + c.y * k), cw = Math.max(3, Math.round(c.w * k)), ch = Math.max(3, Math.round(c.h * k));
  p.c.fillRect(x, y, w, b - y); p.c.fillRect(x, b + ch, w, y + h - b - ch); p.c.fillRect(x, b, a - x, ch); p.c.fillRect(a + cw, b, x + w - a - cw, ch);
  for (const [i, j, m, n] of [[a - 1, b - 1, cw + 2, 1], [a - 1, b + ch, cw + 2, 1], [a - 1, b, 1, ch], [a + cw, b, 1, ch]]) p.r(i, j, m, n, C.amber);
}

// ── Texts and controls ─────────────────────────────────────────────
const say = msg => { if ($('voice').textContent !== msg) $('voice').textContent = msg; };
function outputs() {
  const signed = v => (v > 0 ? '+' : '') + v, set = (id, v) => { $(id).nextElementSibling.value = v; };
  if (result) set('detail', `${result.w}×${result.h}`);
  $('colours').disabled = pal !== 'auto'; set('colours', pal === 'auto' ? num('colours') : bytes(PALS[pal][1]).length / 3);
  $('strength').disabled = mode === 0; set('strength', mode ? num('strength') + '%' : '–');
  $('sens').disabled = line === 0; set('sens', line ? num('sens') + '%' : '–'); set('clean', t.cleans[num('clean')]); set('zoom', '×' + (num('zoom') / 100).toFixed(1).replace('.', t.comma));
  for (const id of ['light', 'contrast', 'colour']) set(id, signed(num(id)));
  document.querySelectorAll('.dial input').forEach(i => i.style.setProperty('--at', (i.value - i.min) / (i.max - i.min)));
  if (!result) return;
  [...$('scale').options].forEach(o => { o.textContent = `×${o.value} · ${result.w * o.value}×${result.h * o.value}`; });
  if (tab === 'finish') pattern();
}
function pattern() {
  const p = plan(craft, result), hama = pal === 'hama', over = p.pages > MAX_PAGES, c = CRAFTS[craft];
  $('plan').textContent = over ? t.tooBig(p.pages) : t.plan[craft](p) + (craft === 'hama' && !hama ? ' ' + t.useHama : ''); $('printer').disabled = over;
  $('list').replaceChildren(...shopping(result, hama, lang).map(k => { const s = make('i'); s.style.background = `rgb(${k.rgb})`; return make('li', { title: k.name }, s, make('span', {}, k.name), k.count.toLocaleString(lang)); }));
  $('boards').style.backgroundSize = `${c.cols / result.w * 100}% ${c.rows / result.h * 100}%`;
}
function showTab(id) {
  tab = id; for (const k of ['photo', 'pixels', 'finish']) { const on = k === id; $('tab-' + k).setAttribute('aria-selected', on); $('tab-' + k).tabIndex = on ? 0 : -1; $('pane-' + k).hidden = !on; }
  document.body.classList.toggle('framing', id === 'photo');
  if (result) { outputs(); report(); if (id === 'photo' && !shot.strip) paintMap(crop()); }
}
function translate() {
  t = T[lang]; document.documentElement.lang = lang; $('lang').textContent = t.other; $('lang').lang = lang === 'es' ? 'en' : 'es';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-label]').forEach(e => e.setAttribute('aria-label', t[e.dataset.label]));
  document.querySelectorAll('[data-of]').forEach(e => { e.textContent = t[e.dataset.of][e.dataset.id]; });
}
const choice = (group, id, on, art, of) => { const i = make('input', { type: 'radio', name: group, value: id, checked: on }), b = make('b'); b.dataset.of = of; b.dataset.id = id; return make('label', { className: 'pick' }, i, art, b); };
const icon = (w, h, fn) => { const cv = make('canvas', { width: w, height: h }); if (fn) fn(new P(cv)); return cv; };
function sample(id) { const cv = make('canvas', { width: 640, height: 480 }); cv.getContext('2d', { willReadFrequently: true }).putImageData(shoot(id, 640, 480), 0, 0); load(cv, { id }); }

async function start() {
  for (const [id, [col, hex]] of Object.entries(PALS)) { const wide = id === 'hama', cv = make('canvas', { id: 'roll-' + id, width: wide ? 168 : 56, height: 17 }); paintRoll(cv, bytes(hex), col); const c = choice('roll', id, id === pal, cv, 'pals'); c.classList.toggle('long', wide); $('rolls').append(c); }
  for (const id of Object.keys(SAMPLES)) { const b = make('b'); b.dataset.of = 'samples'; b.dataset.id = id; const btn = make('button', { type: 'button', className: 'shot' }, make('canvas', { width: 32, height: 24 }), b); btn.dataset.id = id; $('line').append(make('div', { className: 'hang' }, btn)); }
  $('open').dataset.id = 'mine'; $('camera').dataset.id = 'camera'; $('booth').dataset.id = 'booth'; paintBooth(0);
  { const p = new P($('camera').firstElementChild); p.r(0, 0, 32, 24, '#3a121a'); p.box(5, 7, 22, 13, C.steel2, C.steel, C.steel3); p.box(12, 4, 9, 4, C.steel2, C.steel); p.disc(16, 13, 5, C.k); p.disc(16, 13, 4, C.steel); p.disc(16, 13, 2, C.k); p.r(15, 11, 1, 1, C.w); p.r(7, 9, 3, 2, C.red); p.r(23, 9, 2, 2, C.amber); }
  for (const n of [1, 2, 4, 8, 16]) $('scale').append(make('option', { value: n, selected: n === 8 }));
  new P($('arrow')).spr('down', 0, 0, '#1c0a06'); new P($('up')).spr('up', 0, 0, '#1c0a06'); { const p = new P($('logo')); p.box(0, 1, 18, 14, C.paper); [[C.deep, 4], [C.red, 3], [C.amber, 3]].reduce((y, [c, h]) => (p.r(2, y, 14, h, c), y + h), 3); p.r(10, 5, 3, 3, C.w); p.r(2, 10, 5, 3, C.k); p.r(4, 9, 2, 1, C.k); p.r(7, 11, 9, 2, C.k); }
  paintRoom($('room'), U); face(1);
  for (const [id, a] of Object.entries(RATIOS)) $('ratios').append(choice('ratio', id, id === frame.ratio, icon(30, 14, p => { const h = Math.min(12, 26 / (a || 1.5)), w = h * (a || 1.5), x = 15 - w / 2, y = 7 - h / 2; p.r(x, y, w, h, a ? C.paper : C.paper2); p.r(x + 1, y + 1, w - 2, h - 2, a ? C.deep : C.glass); p.r(x + 1, y + h - 4, w - 2, 3, C.amber); }), 'ratios'));
  for (let i = 0; i < 5; i++) $('modes').append(choice('mode', i, i === mode, icon(30, 14), 'modes'));
  for (let i = 0; i < 3; i++) $('lines').append(choice('line', i, i === line, icon(52, 24), 'lines'));
  for (const n of [1, 2]) $('paper').append(choice('paper', n, n === 1, icon(30, 14, p => { p.r(n === 1 ? 12 : 8, 0, n === 1 ? 6 : 14, 14, C.paper); for (let i = 0; i < 4; i++) n === 1 ? p.r(13, 1 + i * 3, 4, 2, C.deep) : p.r(9 + i % 2 * 6, 1 + (i >> 1) * 5, 5, 4, C.deep); }), 'papers'));
  $('crafts').append(choice('craft', 'hama', true, icon(30, 14, p => { [C.red, C.amber, C.paper, C.n, C.hot, C.amber, C.red, C.paper].forEach((c, i) => { const x = 2 + i % 4 * 7, y = i > 3 ? 8 : 1; p.soft(x, y, 5, 5, c); p.r(x + 2, y + 2, 1, 1, C.k); }); }), 'crafts'),
    choice('craft', 'stitch', false, icon(30, 14, p => { [C.red, C.amber, C.paper, C.hot, C.amber, C.red, C.amber, C.paper].forEach((c, i) => { const x = 2 + i % 4 * 7, y = i > 3 ? 8 : 1; for (let k = 0; k < 5; k++) { p.r(x + k, y + k, 1, 1, c); p.r(x + 4 - k, y + k, 1, 1, c); } }); }), 'crafts'));
  translate(); showTab(tab); outputs();
  try {
    const res = await fetch('./motor.wasm'); if (!res.ok) throw new Error(res.status);
    motor = await loadMotor(await res.arrayBuffer());
  } catch (e) { console.error(e); say(t.broken); return; }

  // Every option shows itself, painted by the engine.
  const paint = (cv, opts) => { const r = motor.develop({ w: cv.width, h: cv.height, ...opts }); cv.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); };
  const ramp = new Uint8ClampedArray(30 * 14 * 4); for (let i = 0; i < 420; i++) { const v = 20 + (i % 30) * 7.4; ramp.set([v, v, v, 255], i * 4); }
  motor.load(ramp, 30, 14); document.querySelectorAll('#modes canvas').forEach((cv, i) => paint(cv, { pal: bytes('2a0a12 ff9a6b'), mode: i }));
  document.querySelectorAll('.shot[data-id]:not(#open, #camera, #booth)').forEach(b => {
    const img = shoot(b.dataset.id, 128, 96); motor.load(img.data, 128, 96); paint(b.querySelector('canvas'), { contrast: 10, colour: 10, pal: 10 });
    if (b.dataset.id === 'marbles') document.querySelectorAll('#lines canvas').forEach((cv, i) => paint(cv, { frame: { x: 0, y: 26, w: 128, h: 59 }, pal: 12, clean: 1, line: i, sens: .6 }));
    b.onclick = () => sample(b.dataset.id);
  });
  sample('sunset');
  requestAnimationFrame(tick);
}

const browse = () => $('file').click();
$('upload').onclick = () => (booth ? endBooth() : live ? snap() : browse());
// Once there is a photo, its print brings it back; from there a second click picks another.
$('open').onclick = () => (mine && shot?.id !== 'mine' ? load(...mine) : browse());
$('booth').onclick = () => { if (motor) booth ? endBooth() : startBooth(); };
$('camera').onclick = () => { if (motor) live ? leaveCamera() : startCamera(); };
$('file').onchange = e => { open(e.target.files[0]); e.target.value = ''; };
addEventListener('paste', e => open([...e.clipboardData?.files ?? []].find(f => f.type.startsWith('image/'))));
let over = 0;
const drag = on => { document.body.classList.toggle('drop', on); if (on) say(t.drop); };
addEventListener('dragenter', e => { if (e.dataTransfer?.types.includes('Files') && over++ === 0) drag(true); });
addEventListener('dragleave', () => { if (over > 0 && --over === 0) { drag(false); if (result) report(); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); over = 0; drag(false); open(e.dataTransfer?.files[0]); });
$('compare').oninput = e => $('print').style.setProperty('--x', e.target.value + '%');

// Framing by hand: one finger moves, two zoom, and the wheel, the arrows and + − do the same.
const fingers = new Map(), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
$('frame').onpointerdown = e => { $('frame').setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
$('frame').onpointermove = e => {
  const was = fingers.get(e.pointerId); if (!was) return;
  const wide = fingers.size === 2 && gap(), c = crop(), q = $('print').getBoundingClientRect(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) zoomBy(gap() / Math.max(1, wide)); else pan(-(e.clientX - was.x) / q.width * c.w / source.width, -(e.clientY - was.y) / q.height * c.h / source.height);
};
$('frame').onpointerup = $('frame').onpointercancel = e => fingers.delete(e.pointerId);
$('frame').addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0015)); }, { passive: false });
$('frame').onkeydown = e => {
  const c = crop(), step = .05, go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (go) pan(go[0] * step * c.w / source.width, go[1] * step * c.h / source.height); else if (e.key === '+' || e.key === '-') zoomBy(e.key === '+' ? 1.15 : 1 / 1.15); else return;
  e.preventDefault();
};
$('map').onpointerdown = $('map').onpointermove = e => {
  if (!e.buttons || !mapBox) return; $('map').setPointerCapture(e.pointerId);
  const q = $('map').getBoundingClientRect(), k = $('map').width / q.width; frame.x = ((e.clientX - q.left) * k - mapBox.x) / mapBox.w; frame.y = ((e.clientY - q.top) * k - mapBox.y) / mapBox.h; later();
};
$('undo').onclick = () => { for (const id of ['light', 'contrast', 'colour']) $(id).value = 0; $('zoom').value = 100; frame.x = frame.y = .5; frame.ratio = 'free'; document.querySelector('[name=ratio][value=free]').checked = true; later(); };

$('tabs').onclick = e => { if (e.target.role === 'tab') showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; const all = [...$('tabs').children], to = all[(all.indexOf(e.target) + k + all.length) % all.length]; showTab(to.id.slice(4)); to.focus(); };
$('console').oninput = e => {
  const { name, value, id } = e.target; if (id === 'scale') return;
  if (name === 'roll') pal = value; if (name === 'mode') mode = +value; if (name === 'line') line = +value; if (name === 'ratio') frame.ratio = value;
  if (name === 'paper') { shot.strip.cols = +value; mine[0] = join(shot.strip.frames, +value); load(...mine); return; }
  if (name === 'craft') { craft = value; pattern(); return; }
  later();
};
const finished = () => { token++; show(1); return shot.name ?? t.samples[shot.id] ?? t.camera; };
$('printer').onclick = () => {
  if (!result) return;
  const name = finished(); buildSheet($('sheet'), { result, craft, hama: pal === 'hama', lang, name, picture: flat.toDataURL(), t });
  // One frame of peace, so the browser has the cover picture ready.
  setTimeout(() => print(), 100);
};
addEventListener('afterprint', () => $('sheet').replaceChildren());
$('console').onsubmit = e => {
  e.preventDefault(); if (!result) return;
  const k = num('scale'), base = finished(), cv = make('canvas', { width: result.w * k, height: result.h * k }), c = cv.getContext('2d');
  c.imageSmoothingEnabled = false; c.drawImage(flat, 0, 0, cv.width, cv.height);
  const name = `${base.toLowerCase()}-${cv.width}x${cv.height}.png`;
  cv.toBlob(b => { const a = make('a', { href: URL.createObjectURL(b), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say(t.saved(name)); }, 'image/png');
};
$('lang').onclick = () => { lang = lang === 'es' ? 'en' : 'es'; store.set(lang); translate(); outputs(); if (result) develop(); };
// On narrow screens the tray stays put while the page scrolls under it, so it carries its own piece of wall.
new ResizeObserver(() => { paintRoom($('room'), U); $('lab').style.backgroundImage = innerWidth > 1000 ? '' : `url(${$('room').toDataURL()})`; if (result) { develop(); layout(); } }).observe($('lab'));
start();
