import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, chapterOf, nthChapter, opensAt } from "../../web/lib/chapters.js";

test("the chapter an amud opens in", () => {
  assert.deepEqual(chapterOf("Berakhot", 2, "a"), { name: "מאימתי", nth: 1 });
  assert.deepEqual(chapterOf("Berakhot", 13, "a"), { name: "מאימתי", nth: 1 });   // the next one opens further down it
  assert.deepEqual(chapterOf("Berakhot", 13, "b"), { name: "היה קורא", nth: 2 });
  assert.deepEqual(chapterOf("Arakhin", 28, "a"), { name: "המקדיש שדהו", nth: 8 });
  assert.equal(chapterOf("Shekalim", 2, "a"), null);
});
test("the lines a chapter opens on", () => {
  assert.deepEqual(opensAt("Berakhot", 2, "a"), [1]);
  assert.deepEqual(opensAt("Berakhot", 13, "a"), [16]);
  assert.deepEqual(opensAt("Berakhot", 3, "a"), []);
});
test("chapters are in order, and named", () => {
  assert.equal(nthChapter(8, String), "פרק שמיני");
  assert.equal(nthChapter(11, () => "י״א"), "פרק י״א");
  for (const [m, list] of Object.entries(CHAPTERS)) {
    const at = list.map(([f]) => { const q = /^(\d+)([ab]):(\d+)$/.exec(f); assert.ok(q, m + " " + f); return q[1] * 2000 + (q[2] === "b") * 1000 + +q[3]; });
    assert.deepEqual(at, [...at].sort((a, b) => a - b), m);
    assert.ok(list.every(([, n]) => n), m);
  }
});
