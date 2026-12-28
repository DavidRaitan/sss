// Who this browser is, without an account: a random id the Worker keeps in a
// cookie (/x/me). It keeps this learner's record apart from everyone else's,
// and it is a personal code: opened on another device (/#me=CODE, or pasted in
// the settings -- an app on an iPhone's home screen keeps its own cookies), it
// makes both the same person. On the Mac's own server there is one learner.

const ask = (init) => fetch("/x/me", init).then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.code) || null).catch(() => null);
const LINK = /(?:^|[#&?\s]|me=)([a-f0-9]{32})\s*$/i;

let known = null;
/** This browser's code, or null (no Worker, no network). Asked once; asked again only if it failed. */
export function me() {
  return (known = known || ask().then((code) => { if (!code) known = null; return code; }));
}
/** The code in a personal link, or in what was pasted; else null. */
export function codeIn(text) {
  const m = LINK.exec(String(text || "").trim());
  return m ? m[1].toLowerCase() : null;
}
export const linkOf = (code, origin = location.origin) => origin + "/#me=" + code;
/** From now on this device is the one with this code. */
export async function join(code) {
  const got = await ask({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
  if (got) known = Promise.resolve(got);
  return got === code;
}
