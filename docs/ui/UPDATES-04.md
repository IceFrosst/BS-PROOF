# BSProof UI: checkpoint 4 (2026-12-03)

Scope: the **app-opening screen** and the **How it works screen**, plus the menu entry that opens
it. Builds on `UPDATES-01.md` to `UPDATES-03.md`; where they disagree, this file wins. The API doc
stays the contract. **No backend change** is part of this checkpoint.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-04.md` | this file |
| `docs/ui/design/*.dc.html` (25 files) | design source. **Delete the 21 files from checkpoint 3 and use these**: all gain the new menu behavior; 4 are new (`splash-*`, `how-*`) |
| `docs/ui/UPDATES-01.md` to `-03.md`, `docs/ui/assets/` | unchanged |
| The grading explanation you wrote (the "How a grade is made" document, in the repo) | the **source of truth for every sentence** on the How it works screen |

Design files are a visual reference, not production code (they need the editor's runtime, which is
not included). All data and copy in them is final unless this file says otherwise.

## 2. App-opening screen (`splash-light`, `splash-dark`)

- **When:** only the **first time a person ever opens the app**, not every visit. Remember it in
  local storage (a flag such as `bsproof.seen_intro`) and skip it afterwards: go straight to Scan.
  Tell me in your plan if you read the rule differently or if storage is unavailable (then show it
  once per session).
- **Duration:** at least **2.4 s**, then move to the Scan screen. If the app needs longer to be
  ready, keep showing it. Do **not** ask for camera permission during it; that happens when Scan
  appears.
- **Layout:** no header, no menu. Full-screen `surface` color. Centered: the BSProof mark
  (`docs/ui/assets/bsproof-mark.svg`) at 112 px with 28 px radius and a 1 px `line` border, 28 px
  below it the word **BSProof** (44 px, letter spacing -1.5 px, "BS" weight 800, "Proof" weight
  500). At the bottom, 40 px from the edge: "Powered by" (12 px, `muted`) and the Lithuania BIO logo
  at 110 px wide (on a `#F4F0E7` patch in dark mode), exactly as in the menu.
- **Animation (plays once):** the mark scales from 0.8 and fades in (0.6 s); a lime (`#D9EF73`)
  4 px line sweeps once from top to bottom over the mark (0.9 s, starts at 0.6 s); the 7 letters
  rise 14 px and fade in one by one (0.5 s each, first at 0.9 s, 0.07 s apart); the "Powered by"
  block fades in at 1.8 s (0.6 s). With `prefers-reduced-motion`, nothing moves: everything shows
  at once.
- **Accessibility:** `role="status"` and `aria-label="Loading BSProof"` on the screen; the animated
  letters are `aria-hidden` and the heading carries `aria-label="BSProof"`.
- **Partner logo:** the Lithuania BIO logo will be replaced by our partners, not by us. Load it from
  one asset file (`docs/ui/assets/lithuaniabio.png` today) so swapping the file is enough, and
  never hard-code its size or colors beyond the width above.

## 3. How it works screen (`how-light`, `how-dark`)

- **Entry:** the menu's single entry **How it works** now opens this screen and closes the menu.
  While on this screen the entry is highlighted (`aria-current="page"`, `line` background). The
  entry works from every screen that has the header.
- **Header:** menu button and profile button (placeholder) only; no Scan/List switch.
- **Leaving:** the lime **Scan a supplement** button at the bottom goes to Scan. (The menu stays
  available.)
- **Layout:** one scrolling column under the header (starts 96 px from the top, 20 px side
  padding, 14 px gaps), in this order:
  1. title "How a grade is made" (30 px, 800) and the one-question intro;
  2. a yellow draft note (the same style as the Grades banner): "Draft grades, not validated. They
     are AI-assessed and no human has signed them yet.";
  3. "From label to letter": four numbered steps (lime 36 px number circles);
  4. "The details": six collapsible panels, in this order and with these initial states:
     How the letter is made (**open**), What the letters mean, What you will see on a card,
     A worked example, What grades can't tell you yet (**open**), What keeps it honest.
     Same panel style as the Grades screen (20 px radius, `field` fill, 56 px header, rotating
     chevron). Open/closed is not remembered between visits;
  5. the **Scan a supplement** button.
- **Copy:** use the design files' wording **verbatim** (all of it is in their scripts: steps,
  letters, card states, limits, "what keeps it honest", and the worked example in the markup). Keep
  it in the one strings file with the other UI text. It is derived from the grading explanation
  document; **if that document or the signed rules disagree with a sentence, tell me**, do not
  silently change either.
- **The certainty × effect grid** (first panel): rows High, Moderate, Low, Very low; columns Large,
  Small, Trivial, None, Unclear; 44 px tiles, 12 px radius, "?" tiles dashed; first column 58 px,
  6 px gaps. Its letters must match the signed matrix in `vocab/v3/rules.json`. Add a **test that
  fails if the grid and the matrix differ** (or tell me why that is not feasible).
- **Static facts that will go stale:** the worked example (vitamin D3, fractures), the line "Only
  creatine and vitamin D are graded today. More are being processed.", and the creatine HCl example
  under "Not graded". Keep them in the strings file with a comment saying which pinned run they
  come from. In your plan, propose whether the "graded today" line should come from
  `GET /api/graded` instead, and wait for my answer.
- Do **not** show anything from the grading document that the design does not show.

## 4. Known open points (do not decide them)

- **"At most X" wording.** The grading document says this phrase reads the wrong way round: the
  cautious letter is the low end of a range, not a ceiling. The How it works screen already says
  "a pessimistic reading, not an upper limit". The **cards still use "At most X"**. Do not change
  the card wording; that is a backend text change and my decision. In your plan, list every place
  the phrase appears so I can decide.
- **Card with letter "?" and status complete** ("No letter for this group"; the numbers are real
  but the evidence is too uncertain). The grading document describes it. It was never drawn in the
  design. Report whether the app already shows it correctly; do not invent a design.
- `human_review` records: I will send the wording separately.

## 5. Not in this checkpoint

Profile, other languages (keep strings in one place so Lithuanian and Catalan can be added), dose
and population selectors, a "How it works" search, per-ingredient method pages, browser back /
deep links.
