import test from "node:test";
import assert from "node:assert/strict";
import { cleanScan, parted } from "../../web/lib/clean_scan.js";

test("grey, uneven paper comes out clean, the ink stays, and the margins go", () => {
  const w = 400, h = 600, g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = 150 + x * .2;          // darker on one side
  for (let y = 100; y < 500; y += 12) for (let x = 80; x < 320; x++) if (x % 9 < 5) for (let k = 0; k < 4; k++) g[(y + k) * w + x] = 40;
  const { tone, box } = cleanScan(g, w, h);
  assert.ok(tone[550 * w + 20] > 250 && tone[550 * w + 380] > 250);
  assert.ok(tone[101 * w + 92] < 20);
  assert.ok(box.x > 50 && box.x < 80 && box.y > 70 && box.y < 100 && box.w < 280 && box.h < 440);
});
test("a blank picture is shown whole", () => {
  assert.deepEqual(cleanScan(new Uint8Array(160 * 160).fill(200), 160, 160).box, { x: 0, y: 0, w: 160, h: 160 });
});
test("what is drawn larger is parted into ink and paper after", () => {
  const g = new Uint8Array(160 * 160).fill(200);
  for (let y = 60; y < 70; y++) for (let x = 60; x < 70; x++) g[y * 160 + x] = 40;
  const { sharp } = cleanScan(g, 160, 160);
  assert.ok(parted[sharp[65 * 160 + 65]] < .02 && parted[sharp[10 * 160 + 10]] === 1);
});
