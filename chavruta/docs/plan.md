# Plan, after testing the ground

Spec v0.1 §7 says: hand-build a pack for one amud and talk to it before writing
code, because a flat conversation is a one-day finding instead of a six-week
one. That test has now been run. It passed. What follows is the plan it argues
for, plus the four other things probing turned up.

## What was tested

| Assumption | Result |
|---|---|
| Davidson punctuation is ground truth for where a clause stops | **Holds.** Berakhot 2a:1 splits into its four units correctly |
| Steinsaltz's bold marks the literal daf words | **Holds**, in Hebrew and English both |
| Rashi and Tosafot anchor to a dibur hamatchil | **Holds** — and Sefaria ships the regex per commentary |
| A hand-written masechta→commentator table is the moat | **Wrong shape.** Half of it is derivable |
| The sugya map has to be generated | **Partly wrong.** Much of it is already written down |
| Day-one test: is the conversation good? | **Passes** |
| Steinsaltz material is CC-BY-NC | **Confirmed. Non-commercial.** |
| Rabbeinu Chananel is available | **Masechta-dependent.** Shabbat yes, 314 daf. Berakhot no |

## The day-one test, and why it passed

The test case was the first Tosafot on shas (`Tosafot on Berakhot 2a:1:1`),
because it is exactly the conversation described in the design: *"actually,
this is a big machlokes between Rashi and Tosafot."*

That single retrieved unit contains, unaided: Rashi's position stated in full;
four separate objections to it; Rabbeinu Tam's alternative reading; where the
Ri finally lands; a practical conclusion; and six cross-references to other
dapim, with numbers.

So the whole exchange — *"this is a big argument" → "does he really hold that,
I remember the opposite elsewhere" → "that's exactly the question, and here is
the answer"* — is supported by retrieved material. Nothing has to be invented.
That is the product working, and it satisfies non-negotiable §3.1 by
construction rather than by restraint.

## The finding that saves the most time

The sugya map was the scariest line item in the budget, because it looked like
pure generation. It is largely not. Tosafot's prose is formulaic:

    פירש רש"י …          here is Rashi's position
    תימא לפירושו …       here is the difficulty with it
    ועוד קשה …           and another (four times in this one comment)
    לכן פירש ר"ת …       here is the alternative
    על כן אומר ר"י …     here is where it lands
    (דף ה.) (דף כו.)     here is what it depends on elsewhere

Those markers are stable across shas. Parsing them yields most of the
structural map — where the question is posed, which move is the hard one, who
disagrees, what the page leans on — as **retrieved** structure rather than
generated claims. Which means it can be checked, it degrades visibly rather
than silently, and it does not need a model to understand a sugya from scratch.

Generate only what parsing misses, and mark it as generated.

## The finding that hurts

The Davidson/Steinsaltz layer is CC-BY-NC. Confirmed, not assumed.

That single licence covers four things this design leans on: the punctuation
that makes pisuk correction cheap, the English translation, the Hebrew biur,
and the bold alignment between Aramaic and expansion. They are the four free
gifts in the data, and they are one licence.

- **Free product:** no issue. Use all of it.
- **Paid product:** all four go at once. Either licence from Koren, or build
  your own punctuation and translation layer — which becomes a real asset, and
  costs real months — or fall back to the public-domain Wikisource text with
  Rashi and Tosafot, which keeps the fluent-learner product and guts the
  beginner one.

This is not a licensing footnote, it is a product fork, and it should be
decided before the pisuk feature is built on top of it.

## On the connections panel

Confirmed: Sefaria tags every link with a category — Commentary, Halakhah,
Talmud, Midrash, Responsa, Reference — and that tagging is what its side panel
is built from. It is the skeleton of *"what did X say here"* and *"what is the
law here"*, already done for all of shas. The pack mirrors it rather than
inventing a taxonomy.

Two things added on top: a **weight** per commentator, which decides both what
surfaces first and what is heavy enough to precompute; and the threshold below
which a source is fetched live instead of shipped in the pack.

On precomputing "at five in the morning": packs are identical for every learner
on that daf, so this is build-once-serve-all, not a per-user morning job — much
cheaper than a nightly per-user run. The per-user job actually worth building
is pulling tomorrow's daf onto the phone for offline learning.

## Six weeks

Week 0 is not a week. It is two tests to run before committing the other five.

**Week 0 — the two open kill-tests.** (The third, the day-one test, is done.)
1. *Code-switched ASR.* Record twenty minutes of real learning, with the
   language switching mid-sentence as it actually does, and run it at the
   candidate providers. This is the largest unproven risk in the project and it
   is an afternoon to settle.
2. *The licensing fork.* Free or paid decides which text layer everything sits on.

**Week 1 — packs.** Pipeline end-to-end on one masechta. Discourse-marker
extraction for the sugya map. The grounding gate, which must exist from the
first day rather than be retrofitted.

**Week 2 — disagreement, in text.** The hardest behaviour in the product and
the one most likely to fail, so prove it in the cheapest possible medium before
paying for voice. Type at it, misread on purpose, and see whether it catches
you and shows you why from the page. If this is flat, no amount of audio saves
it.

**Weeks 3–4 — voice and the reading surface.** The linear daf, the panel, the
listening loop, the interruption budget.

**Week 5 — real sessions.** Learn on it daily. Fix what actually breaks, which
will not be what was planned for.

**Week 6 — buffer.** Tishrei will take it. Plan for that rather than discover it.

Disagreement moved from late to Week 2 deliberately. It is the reason the
product exists, it is the thing most likely not to work, and it is the cheapest
to test before voice is in the way.

## Next (David, 2026-12-08): word lookup and the Zichru review

- **Word lookup:** tap a word on the daf to see its meaning (Jastrow, through Sefaria),
  with an on/off switch in Settings.
- **Zichru review, inside the app:** after each daf, hear that daf's Zichru shiur, answer
  3 questions on it, then 12 on the 4 dafim before it (3 each), 15 in all. (David,
  2026-12-15, by voice; the 4 x 3 split is our reading of it. Replaces "last 3 dafim".)
  The ideas come from David's Kutzer app (`~/VS Code/zichru_ai`, GitHub `DavidRaitan/Kutzer`).
- **Zichru is Rabbi Avraham Goldhar's program (zichru.com).** David plans to email them and
  maybe work with them. Use only what they make public (their podcast feed, one episode per
  daf) and credit them. Never copy what the site hides behind its login. Their written
  material waits for their permission.

## Status (2026-12-15): design trial on a separate copy

**Must know**
- David asked for word lookup + an Apple-style redesign ("beautiful and simple") of **every screen**,
  on a local copy, with before/after pictures. **He picks which one he likes; nothing goes live before his yes.**
- The copy: `~/sss-design`, branch `claude/apple-design-lookup`, cut from 338e383. Don't push it or merge
  it into `claude/cloudflare-experiment` (that push deploys) until he chooses.
- Run: preview server `chavruta-design` in `~/VS Code/.claude/launch.json`, port 8771. `worker/.dev.vars`
  there (git-ignored) holds the real OpenAI key.
- Pictures: `~/sss-design-shots/shoot.py before|after` (installed Chrome; phone + computer, light + dark)
  writes to `~/sss-design-shots/{before,after}/`.
- `~/sss-cloudflare` has uncommitted edits to CLAUDE.md and README.md from another session: leave them.

**Order David agreed:** word lookup and design first, "then we see the rest": quiz and scores
(3 + 12 questions), Zichru shiur audio, a memory story of our own per daf. Own questions are saved, to
build a question bank; Zichru's questions only with their permission.
**Not now:** sign-ins, his Rabbi Sacks books (scholar-rag), uni-books (Claude-only, mostly copyrighted).

**Kutzer** (`~/VS Code/zichru_ai`) is being fixed and put online by its own session, separately.

**Progress (2026-12-15, trial branch)**
- Before pictures are done: `~/sss-design-shots/before/`. Don't retake them; the old code is on `claude/cloudflare-experiment`.
- The new look is one layer, `web/apple.css`, after `app.css` in `index.html`. Remove its `<link>` to get the old look.
  If David picks it, fold it into `app.css`.
- Word lookup: `web/lib/words.js` (`/api/word?ref&n&w`), card and `askWord` in `web/app.js`, switch "פירוש מילים" in Settings
  (`S.settings.words`, default on), tests in `tests/js/words.test.mjs`.
  - **The dictionary alone is wrong often:** Sefaria's only entry for קורין ("recite") is Jastrow's "heron". So the cheap model
    reads the line and its translation, gives the meaning there, and picks which entries really are the word. Kept in kv `words`.
  - The scanned Vilna page is a picture, so no words to tap; every text view works.
- **Checked with the real key:** 12 words from Berakhot 2a and Bava Metzia 2a, asked fresh 10 times each: no blank cards, meanings
  right, half answered within 1.4 s, slowest 3.6 s. (`~/sss-design-shots/repeat.py`.) Before that the model sometimes said nothing
  about a plain word, misled by a wrong entry, and the blank was saved; now it is asked again without the entries, and no blank is kept.
- Pictures for David: `~/sss-design-shots/marked/`, 22 pages made by `marked.py` (the plain ones in `compare/` were not enough).
  **How he wants comparisons (2026-12-15):** one page at a time, before next to after, numbered circles on what changed,
  and a plain note at the bottom for each number.
- The full browser suite passes on the trial (copy of `tests/e2e.py` with `channel="chrome"`). Its one catch, the phone's
  top bar must stay under 64px, is fixed. Not tried on a real phone yet.
- Tests on this Mac: `llm_web` "every request body" and "Parity" fail on the old code too. `worker.test.mjs` "not another website" fails
  only when `worker/.dev.vars` exists (it sets OPEN); set the file aside and it passes.
- **Left:** David chooses. If the new look: fold apple.css into app.css, a decisions.md entry, ask for his yes, then go live.

## David's review of the 22 pictures (2026-12-15): what to build, all on the trial copy

Verdict: **yes to the design, no to the colors.** Nothing goes live until he says so. Page numbers are those of `marked/`.

1. **Colors stay as they were** (cream palette of `app.css`): no white cards, no new yellow. One palette for the whole app,
   in every screen and both themes. He may revisit color later; don't push white.
2. **Solid microphone: yes**, everywhere; it never moves.
3. **Word lookup (2, 16):** on tap/click a *small floating note* by the word, on phone and computer alike. Two lines at most:
   `recite – קוראים`, then `עברית · שורש קרא`. No dictionary entry, no big bottom card. On by default, off in Settings.
4. **Rashi/Tosafot (1, 5, 12, 15, 22):** nothing yellow by default. A thin line marks where each comment starts. Tapping one (or
   its gemara line) turns its line yellow, and it fades when you leave. For a long Tosafot light only the first 2 lines. Same on Vilna live.
5. **Vilna page (4, 18):** the scan is old and ugly (a user called it disgusting). Find a better, more modern-looking one.
6. **Commentaries (6, 13, 19):** no title "מפרשים · שורה 1" and no quoted line: start at "על הדף". Cards are good, in cream. Don't repeat the
   opening words. Text bigger; who said it is enough; the source small and out of the way. The comment tapped/open is lit on the page too.
7. **Transcript (7):** like a chat: the writing box floats at the bottom, with "copy the whole conversation" there too; no "לשתף" heading.
   The box is not white, with a nicer border. Bigger title is good.
8. **View sheet (8): keep the old one.** He doesn't like the change.
9. **Settings (9, 10, 14, 20), opening a daf (11), desk (21):** design approved, without the white.
10. **Apple Pencil:** let him write on the page with a pen. How is ours to think through.
11. **API keys:** let a user put in their own key: OpenAI, OpenRouter and other common ones. Maybe later: pay and we supply it.

**Progress on that list (2026-12-15, later)** – committed on the trial branch, *not yet looked at in pictures*:
- Done in code: 1 (old cream colors; `--card` is cream on cream), 3 (`#word-card` is a two-line note beside the word; the
  dictionary text and `/api/word?more` are gone; `words.py` in the shots folder still calls `more`), 6 (no title or quote, text 19px,
  small source), 7 (`.log-foot`: box and copy button at the bottom).
- Next, 4: in `app.js` comments are `.c` (side columns, ~line 815) and `.vc` (Vilna live, ~line 402), both with `data-n` and `data-ref`;
  `selectLine` sets `.on`. Plan: a faint thin line at each comment's start; nothing lit until the learner taps or moves; a tapped
  comment lights only itself (by `ref`), first 2 lines only, gold line + soft yellow, fading out when left.
- Then 8 (old view sheet back), 5 (better Vilna page: research first), 10 (pen), 11 (own API keys), full tests, new `marked/` pictures.
- How to run the browser suite here: copy `tests/e2e.py` to the scratchpad with `channel="chrome"` in place of `executable_path`, HERE set to
  the tests folder, `PYTHONPATH=tests`, and `worker/.dev.vars` set aside meanwhile (put it back after). Phone top bar must be under 64px.
- `marked.py` ring positions are by hand, in 330- and 760-wide units: redo them when the layout moves.

### Progress, later the same day
- Done: 1-9 of the list, and 10 (pen: `web/lib/ink.js`, tried with a simulated pen only, not a real Apple Pencil).
- Done: 11, own API keys: `web/lib/own_key.js`, `web/lib/llm.js`, the box `keyBox()` in Settings, `tests/js/own_key.test.mjs`.
  OpenAI's key does everything; OpenRouter, Claude and Gemini only think, hearing, voice and site search stay on the app's key.
  Tried with stand-in answers only: no real key from any of the companies yet.
- **David on the second round (2026-12-15):** word note, pen on iPad and the API key page approved; tap-to-zoom on Vilna is fine.
  **Open: he wants the Vilna page itself replaced by a better-looking edition**, not the same scan sharpened (asked three
  times now). No yes to go live yet. Already ruled out: see "The Vilna page" in decisions.md.
  **Viewed: Daf Patuach is the look to aim for** (comparison sent to David, `~/sss-design-shots/marked2/vilna-choice.jpg`). But its
  LICENSE.txt is personal use only: no copying its data or code to another site without the author's permission. So: build our own page
  for the Vilna view with the same free fonts (Romm Vilna Regular/Heading/Title, OFL, 3 files 174 KB from github.com/aharonium/fonts; Mekorot for
  Rashi script, OFL) and Sefaria's text, on our daf-renderer; the scan stays one tap away. Line breaks will not match the print exactly.
  Waiting for David: OK to download those fonts and build it. Optional: he asks the author for permission (exact line-for-line pages).
  **BEST LEAD (2026-12-15): `github.com/arieldaniely/talmud-text-viewe`** ("דף פתוח", live: arieldaniely.github.io/talmud-text-viewe):
  all Shas typeset as live text at the Vilna positions (gzip JSON per tractate in `data/NN.json.gz`, 0.5-6 MB; `app.js` 16 KB draws it),
  free fonts (Romm Vilna + Mekorot OFL, Daf Vilna GPL-3). Leaves out Mesorat HaShas / Ein Mishpat / Hagahot HaGra. To check before
  using: LICENSE.txt, where its line positions come from, how the page looks. Viewed and rejected: yadidish HTML pages (broken
  layout, Berakhot only). Otzaria: code MIT but page data sits in a 2 GB library file, personal-use licence, and its OT Vilna font is Otzaria-only.
  Fallback plan: put the free Romm Vilna font into our own "Vilna live".
  **Best leads for the new Vilna page (found 2026-12-15, not yet viewed):**
  - `github.com/Otzaria/tzurat_hadaf` (code MIT, Flutter): the Vilna page as live vector text, line by line, all headings and margins.
    Reads one SQLite file `tzurat_hadaf.db` (page JSON, zstd; format in its `doc/DAF-FORMAT.md`). To check: where the db is
    published (other Otzaria repos/releases), its licence and source, which tractates it covers. Fonts it names: OT Vilna,
    Romm Vilna Title (licence unknown), Mekorot (free), Frank Ruhl Libre (free). Plan: port the painter to a small JS module.
  - `github.com/yadidish/shas-page-layout-html`: ready HTML pages, Berakhot 2a-64a only, no licence on the repo;
    fonts Mekorot Vilna (GPL v2) and Mekorot Rashi (OFL).
  - Then: show David real pages side by side, put the best one in the trial copy, keep the scan as fallback, send pictures, ask to go live.
- **All five changes below are built (2026-12-15)** on the trial branch; the changed pages were sent to David as pictures.
  Left: his yes to go live; a try on a real iPad with a real Apple Pencil. Then "the rest": 3+12 review questions and
  scores, Zichru public audio, memory stories.
- David saw the 26 marked pages (2026-12-15): yes to all except the list below. **Not yet a yes to go live**: send the changed pages, then ask.
  1. Word note (page 2): good, but make it look nicer and clearly floating, not disturbing the text.
  2. Pen: **iPad only, never on a phone**. The tools must not cover text: find them a better place.
  3. Vilna page (page 7): "you just zoomed in". Make a real effort to find a better free Vilna edition.
  4. Key box: the four companies on **one line** on the phone; the example key changes with the company chosen.
  5. The saved key showed "…fake": that was only the test key. Use a normal-looking one in pictures.
  Pictures: `~/sss-design-shots/` `shoot.py after` -> `extra.py` -> `marked.py` (rings from `after/boxes.json`); browser suite in the session scratchpad.
- After that: review questions (3 on today's daf + 12 on earlier ones, with scores), Zichru public audio, memory stories.
- Unit tests that also fail without this work: "every request body...", "Parity", and now and then "a halacha question..." (live Sefaria).
- Test scripts in `~/sss-design-shots/`: `scans.py` (five dafim), `pen.py` (a pen through Chrome),
  `extra.py` (dragging the pen strip, the key box), `marked.py` (the pages David gets).
