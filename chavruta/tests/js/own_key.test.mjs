import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../../web/lib/net.js";
import { LLM } from "../../web/lib/llm.js";
import { COMPANIES, companyOf, tryKey, keep, forget } from "../../web/lib/own_key.js";

const answer = (content) => new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }), { status: 200 });
let sent;
function listen(reply = () => answer('{"a": 1}')) {
  sent = [];
  config.fetch = async (url, init) => {
    const row = { url, auth: init.headers.Authorization, headers: init.headers, body: typeof init.body === "string" ? JSON.parse(init.body) : init.body };
    sent.push(row); return reply(row);
  };
}
test.afterEach(() => { forget(); });

test("without a key of their own, everything goes through the Worker and carries no key", async () => {
  forget(); listen();
  await new LLM().json("s", [{ role: "user", content: "q" }]);
  assert.equal(sent[0].url, "/x/openai/v1/chat/completions");
  assert.equal(sent[0].auth, undefined);
});
test("an OpenAI key does everything, straight to OpenAI", async () => {
  keep("openai", " sk-test "); listen((r) => (/speech/.test(r.url) ? new Response(new Uint8Array(8)) : answer("ok")));
  const llm = new LLM();
  await llm.say("s", [{ role: "user", content: "q" }]); await llm.speak("shalom");
  assert.deepEqual(sent.map((r) => r.url), ["https://api.openai.com/v1/chat/completions", "https://api.openai.com/v1/audio/speech"]);
  assert.ok(sent.every((r) => r.auth === "Bearer sk-test"));
});
for (const company of ["openrouter", "anthropic", "google"]) {
  test(company + ": thinks with the learner's key; the voice stays the app's, and never sees that key", async () => {
    keep(company, "k-theirs"); listen((r) => (/speech/.test(r.url) ? new Response(new Uint8Array(8)) : answer('{"a": 1}')));
    const llm = new LLM(), c = COMPANIES[company];
    assert.deepEqual(await llm.json("s", [{ role: "user", content: "q" }]), { a: 1 });
    await llm.say("s", [{ role: "user", content: "q" }], { cache_key: "c" });
    await llm.speak("shalom");
    assert.deepEqual(sent.map((r) => r.url), [c.root + "/chat/completions", c.root + "/chat/completions", "/x/openai/v1/audio/speech"]);
    assert.deepEqual(sent.map((r) => r.auth), ["Bearer k-theirs", "Bearer k-theirs", undefined]);
    assert.deepEqual([sent[0].body.model, sent[1].body.model], [c.cheap, c.heavy]);
    for (const k of c.drops || []) assert.ok(!(k in sent[1].body));
    if (c.plain) assert.ok(!("response_format" in sent[0].body));
  });
}
test("a model of their choosing answers; the web search stays with OpenAI's", async () => {
  keep("openrouter", "k", "mistralai/some-model"); listen((r) => (/responses/.test(r.url) ? new Response('{"output": []}') : answer("ok")));
  const llm = new LLM();
  assert.equal(llm.heavy, "mistralai/some-model");
  await llm.find_pages("q", ["example.com"]);
  assert.equal(sent[0].url, "/x/openai/v1/responses"); assert.equal(sent[0].auth, undefined); assert.equal(sent[0].body.model, config.models.cheap);
});
test("whose key it is, and what is wrong with it", async () => {
  assert.deepEqual(["sk-or-v1-a", "sk-ant-a", "sk-proj-a", "AIzaA", "zzz"].map(companyOf), ["openrouter", "anthropic", "openai", "google", null]);
  const says = (status, text) => listen(() => new Response(text, { status }));
  says(401, "{}"); assert.equal(await tryKey("openai", "x"), "key");
  says(400, "Please pass a valid API key"); assert.equal(await tryKey("google", "x"), "key");
  says(429, "You exceeded your current quota"); assert.equal(await tryKey("openai", "x"), "credit");
  says(404, "no such model"); assert.equal(await tryKey("openrouter", "x", "nope"), "model");
  listen(() => answer("ok")); assert.equal(await tryKey("openrouter", "x", "a/b"), ""); assert.equal(sent.length, 2);
});
