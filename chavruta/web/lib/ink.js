// Writing on the daf.
//
// An Apple Pencil (or any pen) writes the moment it touches the page: there is
// nothing to turn on. Fingers go on scrolling. While it writes, a narrow strip
// of tools stands at the side. A pen that only taps is a finger: it chooses the
// word it touched -- unless the strip is open, and then a tap is a dot.
//
// Where a stroke lives: on the text, it hangs from the letter it began at and
// is measured in that text's own size, so bigger letters or a narrower window
// carry it along. (What was written across several lines follows its first
// letter.) On the scan, it is measured by the page's width. Each view keeps its
// own writing, since each lays the words out elsewhere.
//
// Kept in this browser (store.kv, "ink/<amud>"), not in the shared record:
// whoever has the link shares that record, and this is one person's handwriting.

const NS = "http://www.w3.org/2000/svg";
const BLOCKS = ".seg, .c, .line, .vseg, .vc";
const TAP = 5, STEP = 1.2;                       // px: less than this is a tap; less than this is not a new point

const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 10000) / 10000;

/** The outline of a pen stroke: points [[x, y, width], ...] to an SVG path. Every
 * piece turns the same way, so where they overlap the ink stays whole. */
export function outline(pts) {
  let d = "";
  const dot = ([x, y, w]) => { const r = r2(w / 2); return `M${r2(x - r)} ${r2(y)}a${r} ${r} 0 1 1 ${r2(2 * r)} 0a${r} ${r} 0 1 1 ${r2(-2 * r)} 0z`; };
  pts.forEach((p, i) => {
    d += dot(p);
    if (!i) return;
    const q = pts[i - 1], dx = p[0] - q[0], dy = p[1] - q[1], len = Math.hypot(dx, dy);
    if (!len) return;
    const nx = -dy / len / 2, ny = dx / len / 2;
    d += `M${r2(q[0] - nx * q[2])} ${r2(q[1] - ny * q[2])}L${r2(p[0] - nx * p[2])} ${r2(p[1] - ny * p[2])}` +
         `L${r2(p[0] + nx * p[2])} ${r2(p[1] + ny * p[2])}L${r2(q[0] + nx * q[2])} ${r2(q[1] + ny * q[2])}z`;
  });
  return d;
}

/** Does the eraser, moving from a to b, touch this stroke? (px; `near` is the reach) */
export function touches(pts, a, b, near) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (near / 2)));
  for (let k = 0; k <= n; k++) {
    const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[i - 1] || p, vx = p[0] - q[0], vy = p[1] - q[1], l2 = vx * vx + vy * vy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - q[0]) * vx + (y - q[1]) * vy) / l2)) : 0;
      if (Math.hypot(x - q[0] - vx * t, y - q[1] - vy * t) <= near + (p[2] || 0) / 2) return true;
    }
  }
  return false;
}

// -- the letter a stroke hangs from ---------------------------------------------------

const keyOf = (b) => b.dataset.ref || b.dataset.n;

function caretAt(x, y) {
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    return p && [p.offsetNode, p.offset];
  }
  const r = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
  return r && [r.startContainer, r.startOffset];
}
const texts = (b) => document.createTreeWalker(b, NodeFilter.SHOW_TEXT);

/** {b: which line or comment, o: which letter in it}, for a place on the screen. */
function anchorAt(host, x, y) {
  const at = caretAt(x, y);
  let node = at && at[0], block = node && (node.nodeType === 3 ? node.parentElement : node).closest(BLOCKS);
  if (block && host.contains(block) && node.nodeType === 3) {
    let o = at[1];
    for (let t = texts(block), n; (n = t.nextNode()) && n !== node;) o += n.length;
    return { b: keyOf(block), o };
  }
  let best = null, far = Infinity;                // a margin: the nearest line or comment
  for (const b of host.querySelectorAll(BLOCKS)) for (const r of b.getClientRects()) {
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < far) { far = d; best = b; }
  }
  return best && { b: keyOf(best), o: 0 };
}

/** Where that letter is now: [x, y, the text's size], on the screen. Null if it is not on the page. */
function anchorNow(blocks, a) {
  const block = blocks.get(a.b);
  if (!block) return null;
  let o = a.o, last = null;
  for (let t = texts(block), n; (n = t.nextNode());) {
    if (!n.length) continue;
    last = n;
    if (o < n.length) break;
    o -= n.length;
  }
  if (!last) return null;
  const r = document.createRange(), i = Math.min(o, last.length - 1);
  r.setStart(last, i); r.setEnd(last, i + 1);
  const box = r.getClientRects()[0] || last.parentElement.getBoundingClientRect();
  return [box.right, box.top, parseFloat(getComputedStyle(block).fontSize) || 16];
}

// -- the page that can be written on ----------------------------------------------------

const TOOLS = [["ink", "עט"], ["red", "עט אדום"], ["blue", "עט כחול"], ["mark", "מרקר"], ["rub", "מחק"]];
const ICONS = {
  pen: '<path d="M4 20l1.2-4.4L16.6 4.2a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.4 18.8 4 20z"/>',
  mark: '<path d="M9 14.5 16.8 5l3.4 2.8-7.8 9.4H9v-2.7zM9 17.2 7 19.5h5M4 21.5h16"/>',
  rub: '<path d="m8.5 19.5-4-4a1.6 1.6 0 0 1 0-2.3l8.7-8.7a1.6 1.6 0 0 1 2.3 0l4 4a1.6 1.6 0 0 1 0 2.3l-8.7 8.7H8.5zM9 8.7l6.3 6.3M8.5 19.5H20"/>',
  undo: '<path d="M8.5 5 4.5 9l4 4M4.5 9H14a5.5 5.5 0 0 1 0 11h-3"/>',
  done: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

/** hosts: {name: element}; which(name) is whether that one is showing; ref() the amud; on() whether pens write. */
export function inkOn({ main, hosts, showing, ref, on, kv }) {
  let page = null, kept = {}, ready = false, tool = "ink", hands = false;
  let stroke = null, penAt = 0, quiet = 0, undo = [], due = 0;
  const layers = new Map();

  const layerOf = (name) => {
    let l = layers.get(name);
    if (!l) { l = document.createElementNS(NS, "svg"); l.setAttribute("class", "ink"); l.setAttribute("aria-hidden", "true"); layers.set(name, l); }
    if (l.parentNode !== hosts[name]) hosts[name].append(l);
    return l;
  };
  // Each view of the text, or the scan: its own list of strokes.
  const listOf = (name) => (kept[name === "vilna" ? (scan() ? "scan" : "live") : name] ||= []);
  const scan = () => hosts.vilna.querySelector(".scan");

  // ---- drawing what is kept
  function place(name, s, blocks) {
    const l = layerOf(name).getBoundingClientRect();
    if (!s.a) {
      const pic = name === "vilna" && scan(), r = pic && pic.getBoundingClientRect();
      return r && r.width ? [r.left - l.left, r.top - l.top, r.width] : null;
    }
    const at = anchorNow(blocks, s.a);
    return at && [at[0] - l.left, at[1] - l.top, at[2]];
  }
  const pointsOf = (s, [x, y, u]) => { const out = []; for (let i = 0; i < s.p.length; i += 3) out.push([x + s.p[i] * u, y + s.p[i + 1] * u, s.p[i + 2] * u]); return out; };
  function shape(pts, t) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", "k-" + t); trace(path, pts, t);
    return path;
  }
  function trace(path, pts, t) {
    if (t !== "mark") return path.setAttribute("d", outline(pts));
    path.setAttribute("d", "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + (pts.length < 2 ? "h.1" : ""));
    path.setAttribute("stroke-width", r2(pts[0][2]));
  }
  function draw() {
    due = 0;
    if (ref() !== page) return open();
    if (!ready || stroke) return;
    for (const name of Object.keys(hosts)) {
      if (!showing(name)) continue;
      const l = layerOf(name), list = listOf(name);
      if (!list.length) { if (l.firstChild) l.replaceChildren(); continue; }
      const blocks = new Map([...hosts[name].querySelectorAll(BLOCKS)].map((b) => [keyOf(b), b]));
      l.style.transform = "";
      l.replaceChildren(...list.map((s) => {
        const at = place(name, s, blocks);
        if (!at) return null;
        const pts = pointsOf(s, at), node = shape(pts, s.t);
        node.ink = { s, pts };
        return node;
      }).filter(Boolean));
    }
  }
  const soon = () => { due ||= requestAnimationFrame(draw); };
  async function open() {
    const want = page = ref();
    kept = {}; ready = false; undo = [];
    for (const l of layers.values()) l.replaceChildren();
    if (!want) return;
    const got = await kv.get("ink", want).catch(() => null);
    if (page !== want) return;
    kept = got || {}; ready = true;
    soon();
  }
  const save = () => {
    const any = Object.values(kept).some((l) => l.length);
    (any ? kv.set("ink", page, kept) : kv.del("ink", page)).catch(() => {});
  };

  // The text was laid out again, or grew: the writing goes with it.
  const seen = new MutationObserver((rows) => { if (rows.some((r) => !(r.target.closest && r.target.closest(".ink")) && [...r.addedNodes, ...r.removedNodes].some((n) => !(n.classList && n.classList.contains("ink"))))) watch(), soon(); });
  const sized = new ResizeObserver(soon);
  function watch() {
    sized.disconnect();
    for (const h of Object.values(hosts)) { sized.observe(h); for (const c of h.children) if (!c.classList.contains("ink")) sized.observe(c); }
  }
  for (const h of Object.values(hosts)) seen.observe(h, { childList: true, subtree: true });
  watch();
  if (document.fonts) document.fonts.addEventListener("loadingdone", soon);

  // ---- the strip of tools
  const bar = document.createElement("div");
  bar.className = "ink-bar away"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "כתיבה על הדף");
  const button = (cls, label, pic, act) => {
    const b = document.createElement("button");
    b.className = "ink-b " + cls; b.title = label; b.setAttribute("aria-label", label); b.innerHTML = pic; b.onclick = act;
    bar.append(b); return b;
  };
  const picks = TOOLS.map(([t, label]) => {
    const b = button("k-" + t, label, icon(t === "mark" || t === "rub" ? t : "pen"), () => { tool = t; stay(); mark(); });
    b.dataset.tool = t; return b;
  });
  const mark = () => { for (const b of picks) b.setAttribute("aria-pressed", String(b.dataset.tool === tool)); };
  const back = button("undo", "לבטל את האחרון", icon("undo"), () => { const u = undo.pop(); if (u) { u(); save(); soon(); } stay(); });
  button("done", "סיום", icon("done"), () => show(false));
  main.append(bar); mark();
  // Dragged, the strip goes along, and settles at the side it was left nearer to.
  const where = () => { try { return JSON.parse(localStorage.getItem("ink.bar")) || {}; } catch (e) { return {}; } };
  const settle = ({ right = false, y = .46 } = {}) => { bar.classList.toggle("right", right); bar.style.top = Math.round(y * 100) + "%"; };
  settle(where());
  let drag = null;
  bar.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId, far: false }; });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.far && Math.hypot(dx, dy) < 10) return;
    if (!drag.far) { drag.far = true; bar.classList.add("held"); try { bar.setPointerCapture(e.pointerId); } catch (err) { /* lifted */ } }
    bar.style.translate = dx + "px " + dy + "px";
  });
  const drop = () => {
    const d = drag; drag = null;
    if (!d || !d.far) return;
    const r = bar.getBoundingClientRect(), half = r.height / 2, y = Math.max(half + 8, Math.min(innerHeight - half - 8, r.top + half));
    const at = { right: r.left + r.width / 2 > innerWidth / 2, y: y / innerHeight };
    bar.classList.remove("held"); bar.style.translate = ""; settle(at); stay();
    try { localStorage.setItem("ink.bar", JSON.stringify(at)); } catch (e) { /* not kept */ }
    bar.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true });
    setTimeout(() => bar.dispatchEvent(new MouseEvent("click")), 60);      // a drag that ended with no click: spend the guard
  };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  const isOpen = () => !bar.classList.contains("away");
  function show(yes) {
    bar.classList.toggle("away", !yes);
    if (!yes) hands = false;
    document.body.classList.toggle("writing", yes && hands);
    clearTimeout(quiet);
    if (yes) stay();
  }
  // Left alone for a while, the strip goes; the next touch of the pen brings it back.
  function stay() { clearTimeout(quiet); back.disabled = !undo.length; if (!hands) quiet = setTimeout(() => show(false), 25000); }

  // ---- writing
  const writes = (e) => (e.pointerType === "pen" ? on() : hands && e.isPrimary && e.button === 0);
  const hostAt = (t) => Object.keys(hosts).find((n) => showing(n) && hosts[n].contains(t)) ||
    (t.closest && t.closest("#vilna") && showing("vilna") ? "vilna" : null);

  function begin(e) {
    if (stroke || !writes(e) || !ready || ref() !== page) return;
    if (e.target.closest("button, a, input, select, textarea")) return;
    const name = hostAt(e.target);
    if (!name) return;
    const l = layerOf(name), o = l.getBoundingClientRect(), rub = tool === "rub" || (e.buttons & 32) > 0;
    const pic = name === "vilna" && scan();
    stroke = { id: e.pointerId, name, l, o: [o.left, o.top], rub, t: rub ? "rub" : tool, x0: e.clientX, y0: e.clientY, far: 0,
      a: pic || rub ? null : anchorAt(hosts[name], e.clientX, e.clientY), pic, pts: [], gone: [], target: e.target, pen: e.pointerType === "pen" };
    if (!rub && !pic && !stroke.a) { stroke = null; return; }
    e.preventDefault();
    try { l.ownerDocument.body.setPointerCapture(e.pointerId); } catch (err) { /* it has already lifted */ }
    add(e);
  }
  function add(e) {
    const s = stroke;
    for (const c of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) {
      s.far = Math.max(s.far, Math.hypot(c.clientX - s.x0, c.clientY - s.y0));
      let x = c.clientX - s.o[0], y = c.clientY - s.o[1];
      const last = s.pts[s.pts.length - 1];
      if (last) {
        if (Math.hypot(x - last[0], y - last[1]) < STEP) continue;
        x = last[0] + (x - last[0]) * .7; y = last[1] + (y - last[1]) * .7;      // a hand's small shake, smoothed
      }
      const p = s.pen && c.pressure ? c.pressure : .5;
      const w = s.t === "mark" ? 15 : 1.1 + p * 2.4;
      s.pts.push([x, y, last && s.t !== "mark" ? last[2] * .6 + w * .4 : w]);
      if (s.rub && last) erase(last, s.pts[s.pts.length - 1]);
    }
    if (s.rub || (s.far < TAP && !isOpen())) return;
    if (!isOpen()) show(true);
    bar.classList.add("aside");
    if (!s.node) { s.node = shape(s.pts, s.t); s.l.append(s.node); } else trace(s.node, s.pts, s.t);
  }
  function erase(a, b) {
    const list = listOf(stroke.name);
    for (const n of [...stroke.l.children]) if (n.ink && touches(n.ink.pts, a, b, 7)) {
      const i = list.indexOf(n.ink.s);
      if (i >= 0) { list.splice(i, 1); stroke.gone.push([i, n.ink.s]); }
      n.remove();
    }
  }
  function end(e, cancelled) {
    const s = stroke;
    if (!s || e.pointerId !== s.id) return;
    stroke = null; penAt = performance.now(); bar.classList.remove("aside");
    const list = listOf(s.name);
    if (s.rub) {
      if (s.far < TAP) { stroke = s; erase(s.pts[0], s.pts[0]); stroke = null; }
      if (s.gone.length) { undo.push(() => { for (const [i, x] of s.gone.reverse()) list.splice(i, 0, x); }); save(); }
      show(true); return soon();
    }
    if (cancelled || (s.far < TAP && !isOpen())) {
      if (s.node) s.node.remove();
      soon();
      if (!cancelled && s.pen) tap(s);
      return;
    }
    // From the screen to the letter (or the scan) it hangs from.
    const at = place(s.name, { a: s.a }, new Map([...hosts[s.name].querySelectorAll(BLOCKS)].map((b) => [keyOf(b), b])));
    if (!at) { if (s.node) s.node.remove(); return; }
    const row = { t: s.t, p: s.pts.flatMap(([x, y, w]) => [r4((x - at[0]) / at[2]), r4((y - at[1]) / at[2]), r4(w / at[2])]) };
    if (s.a) row.a = s.a;
    list.push(row); undo.push(() => { const i = list.indexOf(row); if (i >= 0) list.splice(i, 1); });
    save(); show(true); soon();
    // Ask once that the browser not clear this away by itself.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  let passing = false;                            // our own tap, on its way to the word
  function tap(s) {
    passing = true;
    try { s.target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: s.x0, clientY: s.y0 })); } finally { passing = false; }
  }

  main.addEventListener("pointerdown", begin);
  addEventListener("pointermove", (e) => { if (stroke && e.pointerId === stroke.id) add(e); });
  addEventListener("pointerup", (e) => end(e, false));
  addEventListener("pointercancel", (e) => end(e, true));
  // While the pen is on the paper the page holds still, and a resting palm is not a finger.
  const still = (e) => {
    const t = e.changedTouches[0], pen = t && t.touchType === "stylus" && on() && !e.target.closest("button, a, input, select, textarea") && hostAt(e.target);
    if (stroke || pen || (hands && e.touches.length === 1 && hostAt(e.target)) || performance.now() - penAt < 350 && isOpen() && hostAt(e.target)) {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }
  };
  main.addEventListener("touchstart", still, { capture: true, passive: false });
  main.addEventListener("touchmove", (e) => { if (stroke) still(e); }, { capture: true, passive: false });
  main.addEventListener("click", (e) => {         // a stroke's end is not a click on the word under it
    if (!passing && !bar.contains(e.target) && hostAt(e.target) && (performance.now() - penAt < 400 || hands)) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  open();
  return {
    refresh: soon,
    /** Write with a finger or the mouse too, until סיום. */
    byHand() { hands = true; show(true); },
    close() { show(false); },
    /** A pinch scales the page as a picture: the writing with it. */
    zoomed(t, transform) {
      const l = layers.get("vilna");
      if (!l || !l.firstChild) return;
      if (transform && !l.style.transform) { const a = t.getBoundingClientRect(), b = l.getBoundingClientRect(); l.style.transformOrigin = (a.left - b.left) + "px " + (a.top - b.top) + "px"; }
      l.style.transform = transform; l.style.transition = t.style.transition;
    },
  };
}
