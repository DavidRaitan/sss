// An old scan made to read like a fresh print: the grey, uneven paper is taken
// out, the letters are sharpened, and the empty margins are cut away. Every mark
// stays where the printer put it; nothing is redrawn.
//
// grey: one byte a pixel. Back: `tone`, 0 for ink to 255 for paper, and `box`,
// the part of the page that has print on it. `sharp` is the same before ink was
// parted from paper (v * 200): drawn larger and only then parted, by `parted`,
// the letters get smooth edges at twice the scan's size instead of steps.
export const parted = (() => {
  const out = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const t = Math.max(0, Math.min(1, (i / 200 - .47) / .29)); out[i] = t * t * (3 - 2 * t); }
  return out;
})();
export function cleanScan(grey, w, h) {
  const B = 16, bw = Math.ceil(w / B), bh = Math.ceil(h / B);
  // The paper near each place: the lightest of the blocks around it, smoothed.
  let paper = new Float32Array(bw * bh);
  const sum = new Float32Array(bw * bh), count = new Uint16Array(bw * bh);
  for (let y = 0; y < h; y++) for (let x = 0, r = ((y / B) | 0) * bw; x < w; x++) { const b = r + ((x / B) | 0); sum[b] += grey[y * w + x]; count[b]++; }
  for (let i = 0; i < sum.length; i++) sum[i] /= count[i];
  const around = (src, r, f) => {
    const out = new Float32Array(src.length);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const v = [];
      for (let yy = Math.max(0, y - r); yy <= Math.min(bh - 1, y + r); yy++)
        for (let xx = Math.max(0, x - r); xx <= Math.min(bw - 1, x + r); xx++) v.push(src[yy * bw + xx]);
      out[y * bw + x] = f(v);
    }
    return out;
  };
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  paper = around(around(around(sum, 3, (v) => Math.max(...v)), 4, mean), 3, mean);
  // Each pixel against its paper.
  const flat = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(bh - 1, Math.max(0, (y + .5) / B - .5)), y0 = fy | 0, y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1, Math.max(0, (x + .5) / B - .5)), x0 = fx | 0, x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
      const p = (paper[y0 * bw + x0] * (1 - tx) + paper[y0 * bw + x1] * tx) * (1 - ty) + (paper[y1 * bw + x0] * (1 - tx) + paper[y1 * bw + x1] * tx) * ty;
      flat[y * w + x] = Math.min(1, grey[y * w + x] / Math.max(1, p));
    }
  }
  // Sharpened against a small blur, then ink to ink and paper to paper, softly.
  const K = [.06, .24, .4, .24, .06], half = new Float32Array(w * h), tone = new Uint8ClampedArray(w * h), sharp = new Uint8ClampedArray(w * h);
  const cl = (v, m) => (v < 0 ? 0 : v > m ? m : v);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += K[k + 2] * flat[y * w + cl(x + k, w - 1)]; half[y * w + x] = s; }
  const rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0; for (let k = -2; k <= 2; k++) s += K[k + 2] * half[cl(y + k, h - 1) * w + x];
    const i = y * w + x, v = flat[i] + 1.1 * (flat[i] - s);
    let t = cl((v - .42) / .38, 1); t = t * t * (3 - 2 * t);
    tone[i] = t * 255; sharp[i] = v * 200;
    if (t < .4) { rows[y]++; cols[x]++; }
  }
  const edge = (a, need) => { let i = 0, j = a.length - 1; while (i < j && a[i] <= need) i++; while (j > i && a[j] <= need) j--; return [i, j]; };
  const [y0, y1] = edge(rows, w * .02), [x0, x1] = edge(cols, h * .02), m = Math.round(w * .022);
  let box = { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m) };
  box.w = Math.min(w, x1 + m) - box.x; box.h = Math.min(h, y1 + m) - box.y;
  if (box.w < w * .4 || box.h < h * .3) box = { x: 0, y: 0, w, h };      // not a page as expected: all of it
  return { tone, sharp, box };
}
