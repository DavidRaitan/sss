// The learner's own API key.
//
// Without one, the app thinks and speaks on the Worker's OpenAI key. With one,
// the page asks the learner's company directly: the key is kept in this browser
// and sent only to the company it belongs to, never to our Worker.
//
// OpenAI does everything (thinking, hearing, speaking, searching the sites).
// The others only think; hearing and voice stay on the app's key.

import { config } from "./net.js";

export const COMPANIES = {
  openai: { name: "OpenAI", root: "https://api.openai.com/v1", page: "https://platform.openai.com/api-keys", starts: "sk-", all: true },
  openrouter: { name: "OpenRouter", root: "https://openrouter.ai/api/v1", page: "https://openrouter.ai/keys", starts: "sk-or-",
    heavy: "openai/gpt-5.6-terra", cheap: "openai/gpt-5.6-luna" },
  anthropic: { name: "Claude", root: "https://api.anthropic.com/v1", page: "https://platform.claude.com/settings/keys", starts: "sk-ant-",
    heavy: "claude-opus-5-5", cheap: "claude-haiku-5-5", headers: { "anthropic-dangerous-direct-browser-access": "true" },
    plain: true, drops: ["prompt_cache_key", "reasoning_effort"] },
  google: { name: "Gemini", root: "https://generativelanguage.googleapis.com/v1beta/openai", page: "https://aistudio.google.com/apikey", starts: "", looks: "AIza",
    heavy: "gemini-3.8-flash", cheap: "gemini-3.5-flash-lite", drops: ["prompt_cache_key"], least: "low" },
};
const KEPT = "chavruta.own_key";
const box = () => (typeof localStorage === "undefined" ? null : localStorage);

/** {company, key, model} or null. */
export function own() {
  if (config.own !== undefined) return config.own;
  let got = null;
  try { got = JSON.parse(box()?.getItem(KEPT) || "null"); } catch (e) { /* unreadable: none */ }
  return (config.own = got && got.key && COMPANIES[got.company] ? got : null);
}
export function keep(company, key, model = "") {
  config.own = { company, key: key.trim(), model: model.trim() };
  try { box()?.setItem(KEPT, JSON.stringify(config.own)); } catch (e) { /* this sitting only */ }
}
export function forget() {
  config.own = null;
  try { box()?.removeItem(KEPT); } catch (e) { /* nothing kept */ }
}

/** Whose key this looks like, or null. */
export function companyOf(key) {
  key = key.trim();
  for (const c of ["openrouter", "anthropic", "openai"]) if (key.startsWith(COMPANIES[c].starts)) return c;
  return /^AIza|^AQ\./.test(key) ? "google" : null;
}

/** A very small question, to see that the key and the model work. "" if so; else why not: key, credit, model, net. */
export async function tryKey(company, key, model = "") {
  const c = COMPANIES[company], cheap = c.cheap || config.models.cheap;
  for (const m of new Set([cheap, model.trim()].filter(Boolean))) {
    let r;
    try {
      r = await config.fetch(c.root + "/chat/completions", { method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key.trim(), ...(c.headers || {}) },
        body: JSON.stringify({ model: m, messages: [{ role: "user", content: "Say ok." }] }) });
    } catch (e) { return "net"; }
    if (r.ok) continue;
    const said = (await r.text().catch(() => "")).toLowerCase();
    if (r.status === 401 || r.status === 403 || /api key/.test(said)) return "key";
    if (r.status === 402 || /quota|credit|billing/.test(said)) return "credit";
    if (r.status === 404 || /model/.test(said)) return "model";
    return "net";
  }
  return "";
}
