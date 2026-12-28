// Light: the text of a page never waits for its commentaries.
import { ROOT_DIR } from "./harness.mjs";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "../../web/lib/net.js";
import * as store from "../../web/lib/store.js";
import * as api from "../../web/lib/api.js";

const WEB = join(ROOT_DIR, "web");
const daf = async (q) => (await api.handle("/api/daf?" + q)).json();

describe("Light", () => {
  test("the text comes first, the commentaries follow, and only the whole page is kept", async () => {
    store.useMemory();
    const real = config.fetch;
    let go; const held = new Promise((ok) => { go = ok; });
    config.fetch = async (url, init) => { if (String(url).includes("/links/")) await held; return real(url, init); };
    try {
      const early = await daf("first=1&ref=Berakhot%202a");
      assert.equal(early.partial, true);
      assert.equal(early.segments.length, 14);
      assert.ok(early.segments.every((s) => !Object.keys(s.commentaries).length));
      assert.equal(await store.kv.get("packs", "Berakhot 2a"), null);
      go();
      const whole = await daf("ref=Berakhot%202a");
      assert.ok(!("partial" in whole));
      assert.ok(whole.commentators.includes("Rashi"));
      assert.deepEqual(whole.segments.map((s) => s.he), early.segments.map((s) => s.he));
      assert.deepEqual(whole.sections, early.sections);
      const again = await daf("first=1&ref=Berakhot%202a");      // kept now: whole at once
      assert.ok(!again.partial);
    } finally { go(); config.fetch = real; }
  });

  test("index.html preloads exactly the modules the app starts with", () => {
    const seen = new Set();
    const walk = (f) => {
      if (seen.has(f)) return;
      seen.add(f);
      for (const m of readFileSync(join(WEB, "lib", f), "utf8").matchAll(/^import .*?from "\.\/(.+?)"/gm)) walk(m[1]);
    };
    walk("api.js");
    const listed = [...readFileSync(join(WEB, "index.html"), "utf8").matchAll(/modulepreload" href="lib\/(.+?)"/g)].map((m) => m[1]);
    assert.deepEqual(listed.sort(), [...seen].sort());
  });
});
