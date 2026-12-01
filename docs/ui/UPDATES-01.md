# BSProof UI: checkpoint 1 (2026-12-01)

Scope: the **Scan** and **List** screens, their shared header and menu, light and dark themes,
and **one new backend route**. `docs/API.md` (or wherever the API doc lives in the repo) remains
the contract; this file lists what changes or gets added.

## 1. Documents and files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-01.md` | this file: scope and decisions |
| `docs/ui/design/scan-light.dc.html`, `scan-dark.dc.html` | design source, Scan |
| `docs/ui/design/list-light.dc.html`, `list-dark.dc.html` | design source, List |
| `docs/ui/assets/bsproof-mark.svg` | BSProof logo |
| `docs/ui/assets/lithuaniabio.png` | partner logo (350×65, transparent) |
| API doc (already in the repo) | contract, display rules |
| `docs/APP.md`, `CLAUDE.md` (already in the repo) | project rules and invariants |

**About the design files:** they are a visual reference, not production code. They need the design
editor's runtime (`support.js`, not included), so do not run or copy them as they are. Take layout,
sizes, colors, icons, copy and states from their markup and script. All four share one template and
differ only in their default screen and theme.

## 2. Backend: new route for graded supplements

`GET /api/graded` lists only what the List screen may offer.

Proposed response (`GradedCatalog`; adjust names to the contract's conventions):

```json
{
  "grading_status": "v3_draft",
  "ingredients": [
    { "id": "creatine", "label": "Creatine",
      "forms": [ { "id": "creatine_monohydrate", "label": "Creatine monohydrate" } ] }
  ]
}
```

(Illustrative values. Use the real ids and labels of the `GET /api/scan` catalog.)

Rules:
- Only graded ingredients **and** graded forms appear. An ingredient with no graded form is left out.
- "Graded form" = typing it gives at least one record that is either `status: "complete"` with
  `label: null` (a letter), or `status: "incomplete"` (a "?" with partial rating). Records that are
  only `not_gradable`, `no_evidence` or `human_review` do not count. So creatine HCl is listed only
  if it has a grade of its own.
- Forms flagged `unspecified` in the catalog are not listed.
- **Derived from the committed grades, never hard-coded**: new supplements appear when their grades
  are committed. More are being processed now.
- An empty list is a valid 200 answer. `Cache-Control: no-store`, like the other routes.
- `GET /api/scan` and `POST /api/scan` do not change.
- Follow "Changing the contract" in the API doc: types, schema, real example (`get-graded.json`),
  contract test, doc update, one commit.

## 3. Frontend: shared

- **Phone first.** Designed at 390×844; it must hold on other phone sizes. Anchor the header to the
  top and the hint and round button to the bottom, respect safe areas, and let the scan frame shrink
  so nothing overlaps. Desktop comes later.
- **Font:** Manrope (500–800).
- **Header:** menu button (left), Scan/List switch (center, sliding thumb, 0.25 s), profile button
  (right). The profile button is a **placeholder with no action**.
- **Menu** (left drawer, 300 px; closes with X or a tap outside): logo and "BSProof"; one entry,
  "How it works" (**no destination yet**); Light/Dark switch; "Powered by" and the Lithuania BIO
  logo, 110 px wide, on a beige patch in dark mode.
- **Theme:** light by default.
- **Language:** English only. Lithuanian and Catalan are planned, so keep UI strings in one place.

| Token | Light | Dark |
|---|---|---|
| surface | `#F4F0E7` | `#10201A` |
| ink | `#10201A` | `#F4F0E7` |
| muted | `#4C5A53` | `#B4C0B8` |
| line | `rgba(16,32,26,0.14)` | `rgba(244,240,231,0.18)` |
| field | `#FFFFFF` | `#1A2E26` |
| thumb / on thumb | `#10201A` / `#D9EF73` | `#D9EF73` / `#10201A` |
| accent (frame, round button) | `#D9EF73` | `#D9EF73` |

The logo keeps its own colors.

## 4. Frontend: Scan screen

- Background: the **live rear camera**, full screen. The gray gradient in the design only stands in
  for it.
- Centered frame with lime corners and a dimmed surround.
- Hint: "Fit the back label in the frame".
- Round shutter: a tap captures the frame, flashes, and shows "Photo taken" for 1.6 s.
- **Do not send the photo to `POST /api/scan` yet.** The Grading and Grades screens are not designed.
- Camera access needs HTTPS (or localhost), which matters when testing on a phone.

## 5. Frontend: List screen

- Data from `GET /api/graded`.
- Two custom dropdowns: "Supplement" ("Select supplement") and "Form" ("Select form"). Options are
  at least 48 px high; the panel scrolls beyond 280 px.
- Form is disabled until a supplement is chosen. Changing supplement clears the form. **Never
  preselect a form**, even if there is only one.
- Round search button with a magnifying glass, disabled (40 % opacity) until both are chosen.
- Hint: "Choose a supplement" → "Now choose its form" → "Ready to search" → "Searching…".
- Pressing search only shows "Searching…"; any new selection resets it. **No scan request yet.**

## 6. States not designed yet (minimal proposals, reuse the hint pill)

| Case | Text |
|---|---|
| camera denied or unavailable (disable shutter) | "Camera access is needed to scan" |
| list loading | "Loading supplements…" |
| list failed (tap to retry) | "Couldn't load the list. Tap to retry" |
| list empty | "No graded supplements yet" |

## 7. Not in this checkpoint (context only, do not build)

- Loading, How it works, Grading and Grades screens, and navigation to them.
- Planned behavior: a graded supplement shows a simulated 2–3 s grading screen before results. An
  ungraded one (`not_graded`) is not waited for, since grading takes about an hour today (target:
  about a minute).
- Profile, other languages, dose and population selectors.

When grades are displayed, the API doc's display rules apply.
