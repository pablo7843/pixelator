// The bridge to the Blood engine: copies bytes in, calls it, copies bytes out.
export async function loadMotor(bytes) {
  const { instance: { exports: e } } = await WebAssembly.instantiate(bytes, {});
  e.__wasm_call_ctors?.();
  const at = (p, n) => new Uint8Array(e.memory.buffer, p, n);   // a fresh view: growing the memory detaches old ones
  const room = {};
  // One reusable block per purpose, only reallocated when it has to grow.
  const block = (name, n) => {
    const old = room[name];
    if (old && old.n >= n) return old.p;
    if (old) { e.blood_free(old.p, old.n); delete room[name]; }
    const p = e.blood_alloc(n, 16) >>> 0;
    if (!p) throw new RangeError('memory');
    room[name] = { p, n };
    return p;
  };
  const put = (name, data) => { const p = block(name, data.length); at(p, data.length).set(data); return p; };
  let photo, small;
  return {
    load(rgba, w, h) { photo = { p: put('photo', rgba), w, h }; small = null; },
    /**
     * Returns the finished picture: { data, w, h, pal, used, counts }.
     * `frame` is the part of the photo to use, `pal` flat RGB bytes or a number to pick that many,
     * `clean` 0 to 3, `line` 0 none, 1 soft, 2 ink.
     */
    develop({ w, h, frame, light = 0, contrast = 0, colour = 0, pal, mode = 0, strength = 1, clean = 0, line = 0, sens = .5 }) {
      const n = w * h * 4, f = frame ?? { x: 0, y: 0, w: photo.w, h: photo.h }, key = [w, h, f.x, f.y, f.w, f.h].join();
      if (small?.key !== key) {
        const p = block('small', n);
        e.px_shrink(photo.p, photo.w * photo.h * 4, photo.w, f.x, f.y, f.w, f.h, p, n, w, h);
        small = { p, key };
      }
      const out = block('out', n);
      e.px_adjust(small.p, n, out, n, light, contrast, colour);
      let len, q;
      if (typeof pal === 'number') { q = block('pal', pal * 3); len = e.px_palette(out, n, q, pal * 3) * 3; }
      else { q = put('pal', pal); len = pal.length; }
      // Edges come from the photo, before dithering fills it with dots.
      const mask = line ? block('mask', w * h) : 0;
      if (line) e.px_edges(out, n, w, mask, w * h, sens);
      e.px_paint(out, n, w, q, len, mode, strength);
      if (clean) e.px_clean(out, n, w, clean);
      if (line) e.px_ink(out, n, mask, w * h, q, len, line);
      const c = block('counts', Math.max(4, len / 3 * 4)), used = e.px_tally(out, n, q, len, c, len / 3);
      return { data: new Uint8ClampedArray(at(out, n)), w, h, pal: at(q, len).slice(), used, counts: new Uint32Array(e.memory.buffer, c, len / 3).slice() };
    },
  };
}
