# BSProof UI: checkpoint 2 (2026-12-01)

Scope: the **Grading** (loading) screen and the **Grades** screen, the flow that reaches them,
and the backend change they need. Builds on `docs/ui/UPDATES-01.md` (Scan, List, header, menu,
themes, `GET /api/graded`). Where the two disagree, this file wins (section 6 lists them).
The API doc stays the contract; this file lists what changes or gets added.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-02.md` | this file |
| `docs/ui/design/*.dc.html` (8 files) | design source: scan, list, loading, grades, each light and dark. **Replace the 4 files from checkpoint 1**: Scan and List changed slightly |
| `docs/ui/UPDATES-01.md`, `docs/ui/assets/` | from checkpoint 1, unchanged |
| API doc, `docs/APP.md`, `CLAUDE.md` | already in the repo |

Design files are a visual reference, not production code (they need the editor's runtime, which is
not included). All 8 share one template and differ only in default screen and theme. All data in
them is **sample data**. Never copy it into the app.

## 2. Flow

```
Scan: shutter tap -> flash (180 ms) ---\
                                        >-> Grading -> Grades -> "Scan another supplement" -> Scan
List: search button ------------------/
```

- Photo scan: send the captured image to `POST /api/scan` (multipart).
- List scan: send `ManualScanRequest` with the chosen `ingredient` and `form` (no dose, since the
  List has no dose field; `dose` is optional).
- **Grading screen:** shown for **at least 2 seconds**, always, even if the answer is faster (it
  simulates the algorithm; real grading of new supplements takes about an hour, so those are
  never waited for, see `not_graded` below). If the answer is slower, keep showing it until the
  answer arrives. This screen is temporary: it will be redesigned when the algorithm is faster.
- Header on Grading: hidden. Header on Grades: menu and profile buttons only, **no Scan/List
  switch**. Leaving Grades is only through "Scan another supplement" (clears the selection and
  returns to Scan). Browser back, deep links and error screens: see section 7.
- Scan and List no longer show "Photo taken" or "Searching…": the button now navigates. The List
  hint stays "Choose a supplement" / "Now choose its form" / "Ready to search".

## 3. Backend change: one answer per ingredient

The Grades screen shows **every ingredient on the label** with its own card pile, or a notice if
it is not graded. Today's `ScanResponse` describes one product, and the API doc says a
multi-ingredient label only gets the `multi_ingredient_product` caveat.

Needed, per active ingredient found on the label (a typed scan has exactly one):

- ingredient id and label, form id and label (as printed, or resolved)
- its own status: graded (`graded_draft`), `not_graded`, `ingredient_not_supported`
- its own `evidence_v3` when graded; its own dose if known

Preferred: **additive** change (a new array next to the existing fields, existing fields kept),
so nothing is removed or renamed and `schema_version` needs no bump. If you find that impossible,
propose the alternative with its cost. Follow "Changing the contract" in the API doc. **Propose
the shape in your plan and wait for my approval before implementing.**

Also needed from the backend side, if not already derivable: which of an ingredient's forms is
graded (the same rule as `GET /api/graded`).

## 4. Grades screen

Top to bottom, in a scrolling column (20 px side padding, 14 px gaps):

1. **About your photo** (collapsible, starts **closed**; chevron rotates). Photo: the captured
   image, kept **client-side** (the API does not return it). Under it: a "Read from your label"
   badge and rows from the `label` block: brand, active ingredients, amount per serving, serving
   size, servings per container, seals, claims, read confidence; then "Check these against your
   bottle." Typed scans: the title is **About your selection**, no photo, a "Your input" badge,
   rows Supplement / Form, note "Chosen from the list, not read from a label, so your product was
   not verified." (the `typed_not_verified` caveat). Never show read confidence, quoted spans or
   a vision model for typed answers (API display rule 6).
2. **Your Product Grade** (collapsible, starts **open**): static text, exactly: "This feature is
   still in development. In here you would find the grade assigned to your product based on
   current literature and an analysis of your label."
3. Heading **Ingredients**, then the **draft banner** (yellow, warning icon): built from
   `evidence_v3.method.flags` (not hard-coded; the sample text in the design only shows layout),
   plus the typed caveat when typed.
4. **One section per ingredient:** title "Ingredient form" (e.g. "Creatine monohydrate"), then
   either a card pile (graded) or a yellow **Not graded yet** notice (not graded, or the form is
   not graded): "This ingredient or form hasn't been graded yet. We are analysing more
   supplements, so it may appear here in the future. Not being graded does not mean it doesn't
   work." Ingredients outside the vocabulary use the same notice.
5. Full-width lime button **Scan another supplement**.

### Card pile

One card per `outcomes[].records[]` entry (one outcome for one population group), API order.
Show the top card with up to 2 more peeking behind it (each 14 px lower and 5 % smaller). Swipe
left or right (drag more than 60 px) and the top card slides off (220 ms, rotates slightly) and
goes to the **bottom** of the pile; a smaller drag springs back. The pile wraps around. Also
provide previous/next arrow buttons (48 px) and a counter "n of N" (`aria-live`). Only the top card
is exposed to assistive tech (`aria-hidden` on the others). Vertical page scroll must keep working
(`touch-action: pan-y`). With `prefers-reduced-motion`, no slide animation. Card 424 px high.

### Card contents and mapping

| On the card | From the record |
|---|---|
| Title | the outcome, in plain words (humanize the id: `lean_body_mass` -> "Lean body mass") |
| Group chip | `node` -> `nodes`: sex, age range, training, nutrient status, health, in plain words |
| Grade tile and headline | see states below |
| Effect, 95% CI | `estimate`, `ci`; label by `scale.kind`: "Effect (SMD)", "Effect (ratio)", or the natural unit |
| Trials · people | `k` · `n`; `null` shows "not reported" |
| Certainty | `certainty.level` (High, Moderate, Low, Very low) |
| Warning strip | the grade's own `flags[].text` (yellow, icon) |
| Footer | "Basis: evidence run" |

Remove the design's "Sample data" chip. A letter never appears without estimate, CI, trials and
certainty (API display rule 1).

**States** (API doc "Reading a record"):

| Record | Tile | Headline | Also shown |
|---|---|---|---|
| `complete`, letter A-F | solid tile with the letter | "Grade X" | estimate, CI, k·n, certainty |
| `incomplete` | dashed tile with "?" | "At most X" (`cautious_letter`), or "May be too uncertain" if it is "?" | what `certainty.not_assessed` lists, plus the numbers |
| `not_gradable` | **no tile** | "No usable review" | "Not graded for this group. This does not mean it does not work." |
| `no_evidence` | **no tile** | "Not graded" | the reason from `flags` |
| `human_review` | **no tile** | not designed | see section 7 |

For the last three, `letter` is "?" and must never be shown as a grade. They must never look like
an F. Every card also shows its warning strip.

## 5. Visual tokens added

Everything from checkpoint 1 still applies. New:

| Token | Value (both themes) |
|---|---|
| warning background / border / text and icon | `#FFE58A` / `#B58900` / `#2B2200` (contrast about 12:1) |
| card | `field` color, 24 px radius, 1 px `line` border, 18 px padding, soft shadow |
| grade tile | 88 px, 22 px radius; solid uses `thumb` with `on thumb` text, "?" is dashed |
| collapsible panels | 20 px radius, `field` background, header min 56 px, 17 px / 800 |

**Grading screen:** centered 160 px scan-frame icon (four corner brackets) with a line moving up
and down, the text "Grading your supplement…" (`role="status"`), and a 220 × 8 px progress bar
filling over 2 s. With `prefers-reduced-motion`, no movement.

## 6. Changes to checkpoint 1

- Scan: the shutter now starts the flow (no "Photo taken").
- List: search now starts the flow (no "Searching…"). `GET /api/graded` unchanged. The design's
  sample list no longer shows creatine HCl (not graded on its own).
- Header: the Scan/List switch is hidden on Grading and Grades.

## 7. Not designed yet: ask me, do not invent

- Error states: request failed, `analyzer_unavailable` (503), `label_unreadable`,
  `not_a_supplement_label`, 4xx. (They need screens or messages.)
- `human_review` records.
- Browser back button, refresh and deep links on Grades.
- Showing the `queue` block (ungraded requests queued for a future run).
- "How it works" content, Loading (app-open) screen, profile, other languages (keep strings in
  one place), dose and population selectors.
