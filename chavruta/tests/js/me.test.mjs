// The personal code: read from a link or from what was pasted.
import test from "node:test";
import assert from "node:assert/strict";
import { codeIn, linkOf } from "../../web/lib/me.js";

test("a personal link gives its code; anything else gives none", () => {
  const c = "0123456789abcdef0123456789abcdef";
  for (const t of [linkOf(c, "https://x.dev"), "#me=" + c, "  " + c + " ", c.toUpperCase()]) assert.equal(codeIn(t), c);
  for (const t of ["", null, "https://x.dev/", c.slice(1), c + "0", "https://x.dev/#me="]) assert.equal(codeIn(t), null);
});
