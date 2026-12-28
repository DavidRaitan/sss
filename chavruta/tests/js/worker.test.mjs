import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fake, control } from "./harness.mjs";
import { startWorker } from "./worker_dev.mjs";

const persist = fs.mkdtempSync(path.join(os.tmpdir(), "chav-"));
const w = await startWorker({ sefaria: fake.sefaria, openaiRoot: fake.control, open: false, persist, vars: { GUEST_DAY: "8", GUESTS_DAY: "11" } });
const { execSync } = await import("node:child_process");
execSync("npx wrangler d1 execute chavruta --local --persist-to " + persist + " --file schema.sql",
  { cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../worker"), stdio: "ignore" });
test.after(() => w.stop());

// As the app's own page asks: the browser says the request is from the same site.
const A = "a".repeat(32), B = "b".repeat(32), OWNER = "c".repeat(32);
const as = (id) => (p, init = {}) => fetch(w.url + p, { ...init, headers: { ...(init.headers || {}), "Sec-Fetch-Site": "same-origin", ...(id ? { Cookie: "me=" + id } : {}) } });
const go = as(A);

test("the page itself is served to anyone", async () => {
  const r = await fetch(w.url + "/");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /חברותא/);
});

test("no passcode: the app's own page is answered at once", async () => {
  const r = await go("/x/who");
  assert.equal(r.status, 200);
  assert.equal((await r.json()).key, true);
  const viaOrigin = await fetch(w.url + "/x/who", { headers: { Origin: w.url } });
  assert.equal(viaOrigin.status, 200);
});

test("which deployment this is, so the page can say it was updated", async () => {
  const v = await (await go("/x/version")).json();
  assert.equal(typeof v.id, "string");
  assert.ok(v.id.length > 0);
});

test("but not another website, nor a request from nowhere", async () => {
  assert.equal((await fetch(w.url + "/x/openai/v1/models")).status, 403);
  assert.equal((await fetch(w.url + "/x/openai/v1/models", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.equal((await fetch(w.url + "/x/who", { headers: { Origin: "https://elsewhere.example" } })).status, 403);
});

test("the model, with the key added by the Worker", async () => {
  const r = await go("/x/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "x", messages: [{ role: "system", content: "You are a chavruta." },
      { role: "user", content: "can you hear me?" }] }) });
  assert.equal(r.status, 200);
  assert.ok((await r.json()).choices);
  // and streamed, as answers are
  const s = await go("/x/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "x", stream: true, messages: [{ role: "system", content: "You are a chavruta." },
      { role: "user", content: "can you hear me?" }] }) });
  assert.match(s.headers.get("content-type"), /event-stream/);
  assert.match(await s.text(), /data: \[DONE\]/);
  assert.equal((await go("/x/openai/v1/files", { method: "GET" })).status, 403);   // only what the app uses
});

test("Sefaria through the Worker", async () => {
  const r = await go("/x/sefaria/v3/texts/Berakhot%202a?version=source");
  assert.equal(r.status, 200);
  assert.ok((await r.json()).versions.length);
});

test("a sentence as speech", async () => {
  const r = await go("/x/voice?model=m&voice=cedar&input=" + encodeURIComponent("Go ahead."));
  assert.equal(r.status, 200);
  assert.ok((await r.arrayBuffer()).byteLength > 0);
});

test("the record, kept and read back", async () => {
  for (const row of [{ kind: "heard", at: "2026-10-01 21:00:00", ref: "Berakhot 2a", said: "x" },
                     { kind: "note", at: "2026-10-02 08:00:00", ref: "Berakhot 2b", line: 3, text: "check" }]) {
    const r = await go("/x/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row) });
    assert.equal(r.status, 200);
  }
  const all = (await (await go("/x/events")).json()).rows;
  assert.equal(all.length, 2);
  const notes = (await (await go("/x/events?kinds=note")).json()).rows;
  assert.deepEqual(notes, [{ kind: "note", at: "2026-10-02 08:00:00", ref: "Berakhot 2b", line: 3, text: "check" }]);
  const narrow = (await (await go("/x/events?kinds=heard&fields=ref,at")).json()).rows;
  assert.deepEqual(narrow, [{ ref: "Berakhot 2a", at: "2026-10-01 21:00:00" }]);
  const since = (await (await go("/x/events?since=2026-10-02")).json()).rows;
  assert.equal(since.length, 1);
});

test("another site's page, through the Worker", async () => {
  const site = fake.sefaria.slice(0, -4);
  const r = await go("/x/fetch?url=" + encodeURIComponent(site + "/zmanim?cfg=json&geonameid=281184&date=2026-10-02"));
  assert.equal(r.status, 200);
});

test("each browser is someone: a code in a cookie, the same one afterwards", async () => {
  const r = await as(null)("/x/me"), code = (await r.json()).code, cookie = r.headers.get("set-cookie");
  assert.match(code, /^[a-f0-9]{32}$/);
  assert.ok(cookie.includes("me=" + code) && /HttpOnly/.test(cookie) && /SameSite=Lax/.test(cookie));
  assert.equal((await (await as(code)("/x/me")).json()).code, code);
  assert.notEqual((await (await as(null)("/x/me")).json()).code, code);
  const post = (c) => as(code)("/x/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c }) });
  const joined = await post(A);                                            // another device of the same learner
  assert.ok(joined.headers.get("set-cookie").includes("me=" + A));
  assert.equal((await post("not a code")).status, 400);
  assert.equal((await fetch(w.url + "/x/me", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
});

test("nobody reads another learner's record", async () => {
  assert.equal((await (await as(A)("/x/events")).json()).rows.length, 2);
  assert.deepEqual((await (await as(B)("/x/events")).json()).rows, []);
  assert.deepEqual((await (await as(null)("/x/events")).json()).rows, []);
});

test("a guest's calls have a daily ceiling, all guests' too; the owner's have none", async () => {
  execSync("npx wrangler d1 execute chavruta --local --persist-to " + persist + " --command \"DELETE FROM used; INSERT INTO people (id, owner) VALUES ('" + OWNER + "', 1)\"",
    { cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../worker"), stdio: "ignore" });
  const ask = async (id) => { const r = await as(id)("/x/openai/v1/models"); const t = await r.text(); return [r.status, t]; };
  for (let i = 0; i < 8; i++) assert.notEqual((await ask(A))[0], 402);
  const [status, said] = await ask(A);
  assert.equal(status, 402); assert.match(said, /daily_limit/);
  for (let i = 0; i < 3; i++) assert.notEqual((await ask(B))[0], 402);
  assert.equal((await ask(B))[0], 402);                                    // B has calls left, but the guests together do not
  assert.equal((await as(B)("/x/voice?model=m&voice=cedar&input=never+said+before")).status, 402);
  for (let i = 0; i < 12; i++) assert.notEqual((await ask(OWNER))[0], 402);
});
