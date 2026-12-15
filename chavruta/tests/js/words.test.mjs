// A word of the daf: the line decides which dictionary entries are this word.
import test from "node:test";
import assert from "node:assert/strict";
import { bare, entries, meaning, lookup } from "../../web/lib/words.js";

const RAW = [
  { parent_lexicon: "Jastrow Dictionary", headword: "קוֹרָא", content: { senses: [{ definition: "<i>heron</i>" }] } },
  { parent_lexicon: "Klein Dictionary", headword: "קָרָא", content: { senses: [{ senses: [{ definition: "to read, recite" }] }] } },
  { parent_lexicon: "Ben Yehuda Dictionary", headword: "קרא", content: { definition: ["x"] } },
];
const SEG = { n: 1, he: "מֵאֵימָתַי קוֹרִין אֶת שְׁמַע", en: [{ text: "From when does one recite Shema" }] };
const llm = (answer) => ({ asked: null, async json(system, messages) { this.asked = messages[0].content; return answer; } });

test("points and punctuation go; the marks of an abbreviation stay", () => {
  assert.equal(bare("קוֹרִין,"), "קורין");
  assert.equal(bare("ר׳"), "ר'");
  assert.equal(bare("ת״ר"), 'ת"ר');
  assert.equal(bare("hello"), "");
});
test("entries are plain text, nested senses included, other dictionaries left out", () => {
  const got = entries(RAW);
  assert.deepEqual(got.map((e) => e.text), [["heron"], ["to read, recite"]]);
  assert.deepEqual(entries({ error: "none" }), []);
});
test("the model sees the line and its translation, and picks the entry that is the word", async () => {
  const m = llm({ en: "recite", he: "קוראים", full: "", root: "קרא", lang: "Hebrew", entries: [2, 9, "x"] });
  const got = await meaning("קוֹרִין", SEG, "Berakhot 2a", entries(RAW), m);
  assert.equal(got.en, "recite");
  assert.deepEqual(got.entries, [1]);           // not the heron, and nothing that is not there
  assert.match(m.asked, /recite Shema/);
});

test("a blank answer is asked again from the line alone, and never shown as an answer", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("no network in tests"); };
  try {
    const answers = [{ en: "", he: "" }, { en: "recite", he: "קוראים" }], asked = [];
    const twice = { async json(system, messages) { asked.push(messages[0].content); return answers.shift() || {}; } };
    assert.equal((await lookup("קורין", SEG, "Test 2a", twice)).meant.en, "recite");
    assert.equal(asked.length, 2);
    const mute = { async json() { return {}; } };
    assert.equal((await lookup("שמע", SEG, "Test 2a", mute)).meant, null);
    assert.equal((await lookup("שמע", SEG, "Test 2a", llm({ en: "hear" }))).meant.en, "hear");   // the blank was not kept
  } finally { globalThis.fetch = real; }
});
