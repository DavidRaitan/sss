// One word of the daf: what it means here, and what the dictionaries say.
//
// The dictionaries alone mislead. Asked for קורין in the first mishnah, Sefaria
// offers one entry, Jastrow's קורא -- a heron. It finds headwords by their
// letters, and the gemara's words come bent, prefixed and abbreviated. So the
// meaning comes from the line the word stands in (with its translation beside
// it), and the same reading of the line says which entries, if any, are this
// word. An entry that is another word is not shown.

import { LLM } from "./llm.js";
import * as sefaria from "./sefaria.js";
import * as store from "./store.js";

const VERSION = 3;
const LEXICONS = ["Jastrow Dictionary", "Klein Dictionary", "BDB Dictionary", "BDB Aramaic Dictionary"];
const NAMES = { "Jastrow Dictionary": "Jastrow", "Klein Dictionary": "Klein",
  "BDB Dictionary": "BDB", "BDB Aramaic Dictionary": "BDB" };

// The letters only, with the marks that make an abbreviation (ר׳, וכו׳, ת״ר).
export function bare(word) {
  return String(word || "").normalize("NFC").replace(/[֑-ׇ]/g, "")
    .replace(/[׳’]/g, "'").replace(/[״”“]/g, '"').replace(/[^א-ת'"]/g, "").replace(/^['"]+|"+$/g, "");
}

const clean = (html) => String(html || "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").replace(/^[\s,.;—-]+/, "").trim();

function senses(list, out = []) {
  for (const s of list || []) {
    const d = clean(s.definition);
    if (d) out.push(d);
    if (s.senses) senses(s.senses, out);
  }
  return out;
}

// What Sefaria's dictionaries hold under these letters, as plain text.
export function entries(raw) {
  const out = [];
  for (const e of Array.isArray(raw) ? raw : []) {
    if (!LEXICONS.includes(e.parent_lexicon)) continue;
    const text = senses(e.content && e.content.senses);
    if (!text.length) continue;
    out.push({ head: clean(e.headword), book: NAMES[e.parent_lexicon], text: text.slice(0, 6).map((t) => t.slice(0, 420)) });
  }
  return out.slice(0, 8);
}

export async function dictionary(word, ref) {
  const w = bare(word);
  if (!w) return [];
  try {
    return entries(await sefaria.get("words/" + w, { soft: true, lookup_ref: ref, never_split: 1 }));
  } catch (e) {
    return [];         // a dictionary that does not answer is not a reason to say nothing
  }
}

const ASK = `You explain one word of the Babylonian Talmud to a learner, as it is used in the line given.
Return JSON only:
{"en": meaning in this line, in English, 1-6 words,
 "he": the same in simple modern Hebrew, 1-6 words,
 "full": the abbreviation written out in Hebrew, or "" if the word is not an abbreviation,
 "root": its root, in unpointed Hebrew letters, or "" if it has none worth saying,
 "base": the form a dictionary of the Talmud lists it under, unpointed, without prefixes and endings,
 "lang": "Aramaic" or "Hebrew" or "Greek" or "Latin" or "Persian" or "name",
 "entries": the numbers of the dictionary entries that are really this word here, best first; [] if none}
The entries were found by spelling alone and are often a different word: leave those out.
Words had their own sense in the Talmud's time: give that one, never what the word came to mean
later. Where a dictionary entry is this word, its sense outweighs your own habit and the translation's.
Give the meaning of this word only, not of the phrase. The line and its translation nearly always settle it. Only if they truly do not, set "en" and "he" to "".`;

// occurrence: which of the line's words it is, since a word can come twice and mean two things.
export async function meaning(word, seg, ref, found, llm = null) {
  const w = bare(word);
  const line = sefaria.plain(seg.he || "");
  const en = (seg.en || []).map((s) => s.text).join(" ").slice(0, 900);
  const list = found.map((e, i) => `${i + 1}. ${e.head} (${e.book}): ${e.text.join("; ").slice(0, 220)}`).join("\n");
  const got = await (llm || new LLM()).json(ASK, [{ role: "user",
    content: `Page: ${ref}\nLine: ${line}\nTranslation: ${en}\nWord: ${w}\nDictionary entries:\n${list || "(none)"}` }],
    { max_tokens: 400 });
  const str = (v) => (typeof v === "string" ? v.trim().slice(0, 120) : "");
  return { en: str(got.en), he: str(got.he), full: str(got.full), root: str(got.root), base: bare(str(got.base)), lang: str(got.lang),
    entries: (Array.isArray(got.entries) ? got.entries : []).map((n) => +n - 1).filter((n) => found[n]) };
}

const said = (m) => !!(m && (m.en || m.he));

// The whole answer. `meant` is null when there is none (no key, no network, or it
// could not tell; never kept, so the next tap asks again): then every entry is shown, and the page says they are by spelling.
export async function lookup(word, seg, ref, llm = null) {
  const w = bare(word), key = [VERSION, ref, seg.n, w].join("|");
  const kept = await store.kv.get("words", key).catch(() => null);
  if (kept) return kept;
  const found = await dictionary(w, ref);
  let meant = null;
  try {
    meant = await meaning(w, seg, ref, found, llm);
    // Now and then it says nothing about a plain word, put off by entries that are
    // some other word. Then it is asked once more, from the line alone.
    if (!said(meant)) meant = await meaning(w, seg, ref, [], llm);
    if (!said(meant)) meant = null;
  } catch (e) { /* the dictionary still stands */ }
  const out = { word: w, meant, entries: meant ? meant.entries.map((i) => found[i]) : found };
  if (meant) await store.kv.set("words", key, out).catch(() => {});
  return out;
}

// Bent words are not in the dictionaries under their own letters (בתרומתן is
// under תרומה). When nothing was found for the word as it stands, its base form
// is looked up, and what is found is judged by the line again. Asked for after
// the meaning is already on the screen, so the meaning never waits for it.
export async function more(word, seg, ref, llm = null) {
  const first = await lookup(word, seg, ref, llm), m = first.meant;
  if (!m || first.entries.length || !m.base || m.base === first.word) return first.entries;
  const key = [VERSION, ref, seg.n, first.word, "more"].join("|");
  const kept = await store.kv.get("words", key).catch(() => null);
  if (kept) return kept;
  const found = await dictionary(m.base, ref);
  if (!found.length) return [];
  let picked = [];
  try { picked = (await meaning(word, seg, ref, found, llm)).entries.map((i) => found[i]); } catch (e) { return []; }
  await store.kv.set("words", key, picked).catch(() => {});
  return picked;
}
