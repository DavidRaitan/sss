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

## Status: the new design is live (David's yes, 2026-12-15)

**Must know**
- Live since 2026-12-15 on `claude/cloudflare-experiment`: the new look, word notes, the iPad pen, the learner's own
  API key, the newly set Vilna page. The code before it is 338e383 (to go back: revert to it and push).
- **New screens still go to David first** as before/after pictures from a separate copy; a push to the live branch needs his yes.
- The copy: `~/sss-design`, branch `claude/apple-design-lookup` (local only). Preview server `chavruta-design`
  in `~/VS Code/.claude/launch.json`, port 8771. `worker/.dev.vars` there (git-ignored) holds the real OpenAI key.
- Pictures: `~/sss-design-shots/`.
- **Not tried yet:** a real phone or iPad, a real Apple Pencil, a real own key from any company.
- **Next:** 3 + 12 review questions with scores, then Zichru public audio, then memory stories.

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
- Possible tidy-up: fold apple.css into app.css.

## David's review of the 22 pictures (2026-12-15): all built and live

Verdict: **yes to the design, no to the colors.** Page numbers are those of `marked/`.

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
  **Vilna replaced (2026-12-15):** he chose the Daf Yomi Portal's look; built in the trial on our own text (decisions.md, "The Vilna page").
  Checked on 12 varied amudim (no text over text), phone, iPad size, computer, dark. Pictures: `~/sss-design-shots/marked3/`.
  **He said yes to going live the same day.** Possible later: side notes (Mesorat HaShas, Ein Mishpat) from Sefaria's links.
- **All five changes below are built (2026-12-15)** on the trial branch; the changed pages were sent to David as pictures.
  Left: a try on a real iPad with a real Apple Pencil. Then "the rest": 3+12 review questions and
  scores, Zichru public audio, memory stories.
- David saw the 26 marked pages (2026-12-15): yes to all except the list below.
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

## iPad, iPhone and sharing (David, 2026-12-28, by voice: "Everything you think will improve it to read an iPad, to read an iPhone, to share it around to users, just push everything live. You're completely in charge."): in work

He need not be asked again before this work goes live; run every test first. Not covered: spending his money, messaging people, making Kutzer or Zichru material public.
- **Found:** a new visitor sees David's own "last time you learned" line, since the record (D1 `events`, 12 rows on 2026-12-28) has no person in it; and every visitor
  spends David's OpenAI key with no ceiling. iPhone lying down shows only four lines of the daf. Many buttons are under 44 px to the touch.
- **People, without accounts:** the Worker's `/x/me` gives each browser a random id in an HttpOnly cookie (`me`); `events.who` holds it; each person reads only their
  own rows. A cookie, not a header, because `/x/voice` is fetched by an `<audio>`. The id is also the personal code: `/#me=CODE`, or pasted in settings, joins another
  device (an iPhone home-screen app keeps its own cookies, so it needs the paste).
- **Ceiling:** guests get a number of AI calls a day each, and all guests together a total (table `used`); the owner (table `people`, owner=1) has none; a learner's own key has none.
- **D1 order:** export a backup, add the column and tables (additive), then deploy the Worker. The 12 old rows go to the owner's id. Never commit or print that id.
- **Also:** a share button (settings), link preview tags, bigger touch areas, less furniture on an iPhone lying down.

**Status 2026-12-28 evening: built and committed in the trial copy, NOT live yet.** Code: `web/lib/me.js`, `/x/me` + `ceiling()` + `events()` in the Worker
(limits `GUEST_DAY` 120, `GUESTS_DAY` 600), `shareBoxes()` in app.js, end of `apple.css`, `share.png`, `worker/schema.sql`, `run.sh`. Unit tests pass (only the two old failures).
Still to do, in this order:
1. Browser suite `~/sss-design-shots/e2e-sss-design.py`; pictures with scratchpad `shots.py <url> <tag>` (iPhone lying down, settings boxes, close button, tabs) and look at them.
2. Remote D1 (in `worker/`): `npx wrangler d1 export chavruta --remote --output <file outside the repo>`; ALTER TABLE events ADD COLUMN who TEXT; `--file schema.sql`;
   make a random owner id, insert it in `people` (owner=1), set `who` on the 12 old rows (who IS NULL). Keep the id only in a private file for David
   (`~/VS Code/chavruta-personal-link.txt`, the link `https://chavruta.workpages.workers.dev/#me=ID`), never in git, docs or chat.
3. Push to `claude/cloudflare-experiment`, wait for the build, check live: a new browser sees no "last time" line, `/x/me` sets a cookie, share.png opens.
4. Tell David: open the personal link once on each of his devices (home-screen app: paste it in settings), else his history looks empty and he counts as a guest;
   the limits are my choice and can change; an OpenAI spending limit in his account is still the real ceiling. Not checked on a real iPhone or iPad.

## Lightweight (David asked 2026-12-28, by voice: "make sure this works and it's lightweight ... as lightweight as there is ... and it scales"): **live 2026-12-28 (fc840f6)**

Taken to mean Chavruta. Work goes in the trial copy (`~/sss-design`), then before/after numbers to David, then ask before live.
- Measured on the live site (e15afd6), phone size, slow network (200 KB/s, 150 ms) and 4x slower CPU: 57 requests, 1,379 KB in
  the first 12 s. The app's own files are about 300 KB; first paint 1.1 s, but the largest paint (the daf) only at 11.5 s.
- What is heavy: Sefaria's `links/<amud>?with_text=1` (532 KB compressed for Berakhot 2a). `sefaria.build()` waits for it before
  the daf shows, and uses only commentary text; and `api.morning()` fetches four more amudim (today and tomorrow) at the same time.
- The Worker cannot trim that JSON: free plan, about 10 ms CPU a request (decisions.md 68). So: show the daf first and let the
  commentaries follow; start the quiet fetching only after the open page is ready, and less of it on a saving or slow connection.
- The Worker answers only the app's own page (403 otherwise): measure through the page in a browser, or Sefaria directly.
- **Built in the trial copy 2026-12-28, not live:** `/api/daf?first=1` answers with the text alone (`partial: true`, never kept) if the
  commentaries are not here 350 ms after it; `fillIn()` in app.js then draws the whole page without moving the reader. Text and
  links are asked for together. `api.morning()` waits for the first page (`settled()`); on data saving or 2G only the next amud is
  fetched ahead. index.html preloads all the modules (`tests/js/light.test.mjs` keeps the list equal to the import graph).
  While they load the side columns say "נטען…"; the line being read stays in place in all views (checked scrolled down, 5a).
- **Checked 2026-12-28 on the final code:** simulated slow phone, 3 runs each: daf readable after 8.9 / 9.3 / 9.4 s before, 5.8 / 3.2 / 3.2 s now;
  355 KB instead of about 1,300 KB before it can be read. The commentaries still download afterwards. Browser suite 177 of 177; unit tests: only
  the two old failures. **The suite that fits the present design is `~/sss-design-shots/e2e-sss-design.py`**; `tests/e2e.py` in the repo still expects
  the scan first and stops there. Not checked: a real phone or iPad. Live since 2026-12-28; checked at seven phone and iPad sizes, no errors.
- Scaling limits to tell David: the record (`/x/events`, D1) has no user in it, so everybody with the link shares one history; and
  everybody uses his OpenAI key. Fine for him alone, not for many people.
- Still waiting for David's word: the modern daf page ("daf") or the review questions ("quiz") first.

## A modern daf (David asked 2026-12-17: "can you find a modern daf"): found, waiting for his choice

Nothing built or downloaded. Pictures: `~/sss-design-shots/modern/` (`compare.jpg`).
- **Best look: `github.com/danilevy9-coder/Daf`** (live: daf-indol.vercel.app). Typeset page with the **exact printed line breaks**, one JSON
  per amud (each line's position, width, text); tight margins, sharp letters. All masechtos but Tamid and Shekalim; Nedarim lacks the Ran; about
  30 amudim have a line running into its neighbour. No side notes. **The repo has no licence: needs the author's permission.** Its text comes from
  HebrewBooks (personal, non-commercial use) through talmud.dev. Fonts: Mekorot Vilna (GPL v2), Mekorot Rashi (LPPL).
- **Allowed now: shas.org's PDFs** (Moznaim printing, clean black on white, with Mesorat HaShas and the other side notes; Shekalim too).
  `https://www.shas.org/daf-pdf/api/?masechta=arachin&daf=28&amud=a` (`&format=json` gives `pdf_url`), about 110 KB a page, no CORS header, so it would
  pass through the Worker. Terms: free and non-commercial only; credit HebrewBooks, Moznaim (הוצאת ח. וגשל) and Shas.org; include the
  HebrewBooks licence paragraph 1. **If the app ever charges money this source must go.** It is a picture: no tapping on words.
- Also seen: `eladraz/vilna-daf` (code MIT, Sefaria text, our kind of layout), talmud.dev (code MIT, texts not), Iyun (GPL-3). No gain over ours.
- Proposal: use shas.org's page in place of the old scan now; ask danilevy9-coder for permission for the exact-line page.
