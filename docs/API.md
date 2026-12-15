# The API — what the frontend can ask, and what it gets back

The backend's contract with any frontend (founder 2026-11-30: the UI is rebuilt from
Claude Design against this). Written for three readers: the founder and Claude Design
(what data exists, in which states), and whoever implements a screen (the exact JSON).

**Where the truth lives, and how it is kept true:**

| What | Where | Kept true by |
|---|---|---|
| Request and response types | `lib/api/contract.ts` (+ the types it reaches, e.g. `ScanAnalysis` in `lib/analyze/scan.ts`, `EvidenceV3Section` in `lib/analyze/grade-v3.ts`) | the routes declare them (`NextResponse.json<Type>`); typecheck |
| JSON Schemas | `schemas/api/<Type>.json`, **generated** from the types (`npm run api:schemas`) | `npm run api:check` fails when a schema is stale |
| Real example answers | `docs/api/examples/<case>.json`, produced by the real route handlers | `tests/api-contract.test.ts`: every case validates against its schema (unknown fields are errors) and must equal its example |

The examples are real backend output with only the edges faked: the model, the label
photo and the network. **The grades in them are the real committed v3 export.** The
model-written text ("What the literature says", the company profile, the disclosures) is
canned test text, marked "illustrative". Volatile values are fixed placeholders: run ids
(`00000000-…`), timestamps (`2026-01-01T00:00:00Z`), timings (0) and the package version.

**Changing the contract.** Change the types, then run `npm run api:schemas` and
`UPDATE_API_EXAMPLES=1 npx vitest run tests/api-contract.test.ts`, review the diff, and
update this file, all in one commit. Removing or renaming a field also bumps
`schema_version` (`ScanAnalysisV1`, `SCAN_SCHEMA_VERSION` in `lib/analyze/scan.ts`).

The backend behind this API works but is marked "needs redesign" (`docs/APP.md`); this
contract is what must survive that redesign.

---

## Routes

| Route | Purpose | Request | Answers |
|---|---|---|---|
| `GET /api/scan` | what the deployment can do, and the catalog for a typed entry | — | `ScanCapabilities` |
| `GET /api/graded` | the supplements and forms that have draft grades (the List screen) | — | `GradedCatalog` |
| `POST /api/scan` (multipart) | scan a label photo: one `image` field, PNG/JPEG/WebP/GIF, ≤ 12 MB (on Vercel the whole request must stay under 4.5 MB, below) | form data | `ScanResponse` or `ScanError` |
| `POST /api/scan` (JSON) | grade a typed product | `ManualScanRequest` | `ScanResponse` or `ScanError` |
| `GET /api/history?before=` | the signed-in person's own scans, newest first, 20 a page | bearer token | `HistoryList` or `HistoryError` |
| `GET /api/history/<id>` | one saved scan, as it was answered, with a 5-minute photo link | bearer token | `HistoryDetail` or `HistoryError` |
| `DELETE /api/history/<id>` | delete one saved scan and its photo for good | bearer token | `HistoryDeleted` or `HistoryError` |
| `POST /api/waitlist` | join the waiting list (the waiting list form, checkpoint 5) | `WaitlistRequest` | `WaitlistResponse` |
| `GET /api/waitlist` | is the waiting list configured? (asked once on load) | — | `WaitlistCapabilities` |

Next.js answers every route without its trailing slash with a 308 redirect (`/api/scan` →
`/api/scan/`, `/api/graded` → `/api/graded/`); a client follows it or calls the slashed path
directly (the frontend does). Every answer carries `Cache-Control: no-store`.

### `GET /api/scan`

Example: `get-scan.json`. `analyzer_available` (photo scanning switched on, a model key
set) and `manual_available` (typing switched on) say which inputs to offer.
`grading_status: "v3_draft"` means every grade is a draft (below). `catalog` is the list a
typed entry picks from: per ingredient, an `id`, a `label`, its `aliases` (search matches
them), its `dose_basis_kind`, and its `forms` (`id`, `label`, `aliases`, `unspecified`,
`dose_conversion`). `manual_input` shows the body to send. `photo_sign_in_required` says
whether a photo scan needs a Google sign-in here (typed scans never do; below).

### `GET /api/graded`

Example: `get-graded.json`. What the List screen may offer (founder 2026-12-01,
`docs/ui/UPDATES-01.md` §2): only ingredients and forms with draft grades.

```json
{ "grading_status": "v3_draft",
  "ingredients": [ { "id": "creatine", "label": "Creatine",
                     "forms": [ { "id": "creatine_monohydrate", "label": "Creatine monohydrate" } ] } ] }
```

- A form is listed when typing it would give at least one record that is a letter
  (`status: "complete"`, `label: null`) or a "?" (`status: "incomplete"`). Records that are
  only `not_gradable`, `no_evidence` or `human_review` do not count, so a form graded
  nowhere (creatine HCl, today) is left out.
- A catalog form flagged `unspecified` is never listed; an ingredient left with no form is
  left out. Ids, labels and order are the `GET /api/scan` catalog's.
- **Derived from the committed export** (`data/v3/grades/`, `lib/analyze/graded.ts`) on
  every request, never hard-coded: new supplements appear when their grades are committed.
- An empty `ingredients` is a valid 200.
- Today (2026-12-01): creatine monohydrate, anhydrous, citrate, malate and nitrate; vitamin
  D3 and D2. Citrate, malate and nitrate are listed because their grades exist, though every
  one is "?" (the form is not in the form vocabulary, so it is not assessed).
- It lists names only, never a grade; a screen that shows grades follows the display rules
  below.

### `POST /api/scan` — typed (`ManualScanRequest`)

```json
{ "source": "manual", "ingredient": "creatine", "form": "creatine_monohydrate",
  "dose": { "value": 5, "unit": "g" }, "servings_per_day": 1 }
```

`form` is required: a preselected salt would be a guess. `dose` is per serving, in `mg`,
`g` or `mcg`; **IU is refused**, because its mass depends on the substance. `dose` and
`servings_per_day` may be omitted. A typed answer never needs a model key: without one,
the model-written blocks come back `unavailable` (example `manual-no-model-provider.json`).

### `POST /api/scan` — HTTP codes

| HTTP | `status` | When | Example |
|---|---|---|---|
| 200 | `graded_draft` | the ingredient has v3 draft grades (creatine, vitamin D, vitamin C, omega-3 today) | `manual-creatine-monohydrate.json`, `manual-vitamin-d3.json`, `manual-creatine-hcl.json`, `photo-creatine-label.json`, `photo-two-ingredients.json` |
| 200 | `not_graded` | a supported ingredient with no grades yet | `manual-magnesium-not-graded.json` |
| 200 | `ingredient_not_supported` | the photo's ingredient is outside the vocabulary (still gets the model-written blocks) | `photo-ingredient-not-supported.json` |
| 200 | `not_a_supplement_label` | the photo is not a Supplement Facts panel (only `label` comes back) | `photo-not-a-supplement-label.json` |
| 200 | `label_unreadable` | the label read failed | — |
| 400 | `manual_input_invalid` | the typed entry is invalid (e.g. a form of another ingredient) | `error-manual-input-invalid.json` |
| 400 | `bad_request` | not a usable body | `error-bad-request.json` |
| 413 | `payload_too_large` / `bad_request` | a typed body over 16 KiB / an image over 12 MB | `error-manual-too-large.json` |
| 415 | `bad_request` | an image type other than PNG, JPEG, WebP or GIF | `error-photo-unsupported-type.json` |
| 503 | `analyzer_unavailable` | a photo without a model key, or the kill switch | `error-photo-analyzer-unavailable.json` |
| 401 | `sign_in_required` | a photo with no sign-in, or a session Supabase rejects (sign in again) | `error-photo-sign-in-required.json` |
| 503 | `sign_in_unavailable` | a photo when sign-in cannot be checked (partly configured, or Supabase not answering; with no sign-in value set at all, photos need no sign-in) | `error-photo-sign-in-unavailable.json` |
| 503 / 500 | `scan_history_required_unavailable` / `_failed` | only when the deployment requires durable history | — |
| 500 | `analyzer_failed` | the analysis threw (a `ScanResponse` with `error`) | — |

Every `ScanError` has `status` and `error` (a sentence a person can read).

**Sign-in (founder 2026-12-06).** A photo scan sends `Authorization: Bearer <Supabase access
token>` (the browser's Google sign-in session). It is checked before the photo is read or any
model is called, so a refused photo costs nothing; the frontend asks the person to sign in
and can resend the same photo. A typed scan never needs sign-in and is never refused for it:
send the token when there is one, so the scan goes into History. The answer always says
whether it did (`history`, below).

**Vercel's own limit.** On Vercel a request body over 4.5 MB never reaches the route: the
platform answers **413 `FUNCTION_PAYLOAD_TOO_LARGE` with a plain-text body**, not a
`ScanError`. So in production the route's 12 MB is reachable only off Vercel. The frontend
shrinks every photo to at most 4 MB before sending (`lib/ui/photo.ts`) and treats any 413
on a photo as "photo can't be used", whatever its body. Likewise a 502, 504 (the 60 s
function limit) or 429 from the platform comes without a JSON body.

---

## What a scan answer contains (`ScanResponse`)

Every block says where it came from (`basis`); `basis_legend` gives each basis a label and a
meaning, ranked from most to least trustworthy: `evidence_run`, `registry`,
`curated_table`, `label`, `user_input`, `model_prior`.

| Block | What it is | Present | Basis |
|---|---|---|---|
| `status`, `source`, `schema_version`, `analyzed_at`, `error?` | the outcome and whether it was a `photo` or a typed (`manual`) entry | always | — |
| `label` | what the photo's label prints: ingredient, form, dose as printed, servings per day, serving size and servings per container (`serving_size_as_printed`, `servings_per_container`, label-v1.4), actives (each with its own vocabulary ids, label-v1.4), seals, claims, brand, the read confidence and the quoted spans it read | photo only | `label` |
| `input` | what was typed, echoed back | typed only | `user_input` |
| `product` | the resolved product: ingredient id, form id, compound dose, active-ingredient (elemental) dose range, servings, the daily dose compared | a supported ingredient | — |
| `evidence_v3` | **the draft grades** of the main active (next section) | `graded_draft` only | `evidence_run` |
| `ingredients` | **one answer per ingredient on the label** (below): each active's status and its own `evidence_v3` | every supplement label, every typed scan | `label` / `user_input`; grades `evidence_run` |
| `evidence_prior` | "What the literature says": per outcome, a direction, a strength and the dose range the model recalls, plus the product's dose in words | every supplement label, also an unsupported ingredient | `model_prior` |
| `compatibility` | form notes and interactions between actives: cited table entries, then the model's fill-in; `evidence_form_fit` says whether the form is graded | every supplement label, also an unsupported ingredient | `curated_table`, `model_prior` |
| `company` | who makes it: printed seals, FDA recalls on record (openFDA), the model's company profile with a conservative MLM read | every supplement label, also an unsupported ingredient | `label`, `registry`, `model_prior` |
| `literature_warnings` | funding-independence and publication-bias disclosures | every supplement label, also an unsupported ingredient | `model_prior` |
| `caveats` | plain-language warnings about this answer (`typed_not_verified`, `multi_ingredient_product`, `dose_not_convertible`, `servings_not_stated`, `model_sections_skipped`) | when any applies | — |
| `census` | how many trials and reviews Europe PMC indexes (never a score) | a supported ingredient | — |
| `queue` | whether the request was queued for a future evidence run | every supplement label | — |
| `supported_ingredients`, `ingredient_label_text` | for `ingredient_not_supported` | then | — |
| `run_id`, `app_version`, `persistence` | the run's id, the release that answered, whether the run was recorded (`stored` / `unavailable` / `failed`); its `image.status` is `stored`, `unavailable`, `failed`, `not_applicable` (typed) or `not_kept` (a signed-in person's error scan: the photo is deliberately not stored) | accepted runs | — |
| `history` | whether this answer is in the person's History: `{saved: true}`, or `{saved: false, reason}` with `signed_out` (nobody signed in), `session_ended` (a token Supabase rejected: sign in again), `not_a_result` (no Grades to keep), `unavailable` (History not set up or sign-in not answering), `failed` (the save failed) | accepted runs | — |
| `meta` | timings, models and prompt versions | always | — |

**Model-written blocks degrade on their own.** `evidence_prior`, `literature_warnings` and
`company.profile` are `ok`, `skipped` or `unavailable`, and `compatibility.model` can also
be `skipped_no_uncovered_pairs`. One failing never fails the scan. `company` is
`no_brand_on_label` when nothing names a brand.

### One answer per ingredient (`ingredients[]`)

Added 2026-12-02 for the Grades screen (`docs/ui/UPDATES-02.md` §3). One entry per dosed
active on the label, in panel order; a typed scan has exactly one. The fields above
(`product`, `evidence_v3`, `status`) still describe the label's **main** active, which is
the entry with `primary: true`. Example: `photo-two-ingredients.json` (creatine graded,
magnesium not graded).

| Field | Meaning |
|---|---|
| `ingredient`, `ingredient_label` | the vocabulary id (null when the active is outside the vocabulary) and the catalog's label (else the name as printed) |
| `form`, `form_label` | the vocabulary form id (null when the label states none, it is unreadable, or the ingredient is unsupported) and its catalog label (else the form as printed, else null) |
| `status` | `graded_draft`, `not_graded` or `ingredient_not_supported`, for this ingredient alone |
| `evidence_v3` | this ingredient's draft grades, same shape as the top-level block; only when `graded_draft` |
| `dose` | per serving: `compound_mg` and `unit_as_printed` as printed (or typed), `elemental_mg` (the active-ingredient range) for a vocabulary ingredient |
| `basis` | `label` (photo) or `user_input` (typed) |
| `primary` | the main active |

- **`graded_draft` follows the `GET /api/graded` rule:** the grades looked up for this form
  hold at least one letter or "?" with a partial rating. So creatine HCl is `not_graded`
  here even though the top-level `status` of the same answer is `graded_draft` (example
  `manual-creatine-hcl.json`): the top-level field keeps its old meaning.
- **A form the label does not state** is graded with the ingredient's "form not stated"
  grades (`evidence_v3.form` is `<ingredient>_unspecified`, every grade "?").
- **Ids come from the label read** (label-v1.4 gives each active its own ids) and are
  checked against the vocabulary: an unknown ingredient id becomes `null`
  (`ingredient_not_supported`), a form id of another ingredient becomes `null`.
- No entries for `not_a_supplement_label`, `label_unreadable` or an invalid typed entry.

### The draft grades (`evidence_v3`)

| Field | Meaning |
|---|---|
| `form`, `product_rule` | the form graded (an unknown form falls back to `<ingredient>_unspecified`) and its form rule |
| `method` | the run behind the grades (`run_id`, `as_of`, `ruleset`) and **`flags`**: the method-wide warnings (draft, not validated; AI-read, unsigned; risk of bias from the reviews; safety not assessed; dose not compared) |
| `nodes` | the population groups, by id: `sex`, `age` [min, max], `training`, `nutrient_status`, `health` |
| `reviews` | the source reviews, by id (`doi:…`): `title`, `search_date` |
| `outcomes[]` | one per outcome (`lean_body_mass`, `memory`, `fracture_any`, …), with `outcome_label` (its plain name from `vocab/v3/outcomes.json`, e.g. "Lean / fat-free mass") and `records[]`: one per population group |

**One record** (`outcomes[].records[]`), i.e. one grade for one outcome and one group:

| Field | Meaning |
|---|---|
| `node` | the group (key into `nodes`) |
| `letter`, `status`, `label` | the grade, read with the table below |
| `cautious_letter` | when incomplete: the letter it would have if every missing part counted against it ("at most X"); `"?"` means it may be too uncertain for a letter |
| `estimate`, `ci`, `scale` | the effect, benefit-positive, with its 95 % CI and its scale (`kind`: `smd`, `ratio` or natural units, with `unit`). For `ratio` the numbers are a **log** ratio with the sign flipped so that positive means benefit (vitamin D any fracture: −0.03, where the review printed RR 1.03); for an outcome where lower is better the sign is also the reverse of the paper's |
| `k`, `n` | trials and participants (`null` = the review does not report it) |
| `certainty` | `level` (high, moderate, low, very_low), every `changes` entry with its reason, what was `not_assessed` and why, `notes` |
| `effect_as_printed` | the review's own number (`type`: SMD, MD, RR, OR…, `estimate`, `ci`, `unit`) and the quote it came from. **This is what a screen shows as the effect** (founder 2026-12-02): it reads like the paper. `estimate`/`ci` are shown only when it is missing |
| `index_review`, `concordance` | the review the grade comes from (key into `reviews`) and the other reviews compared |
| `form` | how the product's form matches the evidence (`effective_rule`) |
| `flags` | this grade's warnings: `{code, level: info / warning / caution, text}` |
| `record_flags` | the grader's own notes (technical) |

**Reading a record** — the states a grade row can be in:

| `status` | `label` | Means | Example |
|---|---|---|---|
| `complete` | `null` | a real draft grade: `letter` A, B, C, D or F | creatine memory D |
| `complete` | `null`, with `letter` `"?"` | no letter for this group: the certainty is very low, or the result comes from another group and is not shown in this one (`record_flags` says which). The numbers are real | vitamin D3 any fracture, adults 18–54 low vitamin D |
| `incomplete` | `null` | part of the rating could not be assessed: show "?", `cautious_letter` and the `incomplete` flag | most vitamin D rows |
| `complete` | `not_gradable` | **no usable review** for this group: not graded, which is **not** "does not work" | creatine muscle power |
| `complete` | `no_evidence` (and `certainty: null`) | not graded for this product, with the reason in `flags` (e.g. creatine HCl: another molecule, graded only on its own trials) | `manual-creatine-hcl.json` |
| `human_review` | `null` | a large, low-risk newer trial contradicts the review; waiting for a person | — |

In the last three states `letter` is `"?"`, and it must never be shown as a grade.

---

## The display rules every screen must keep

These are the rules the deleted UI enforced (`docs/APP.md` §11). Each rebuilt feature keeps
them, with a test:

1. **A letter never travels without its parts:** the estimate, CI, number of trials (or
   "not reported") and certainty (CLAUDE.md invariant 8).
2. **No data is not a bad grade.** "No review" (`not_gradable`) and "not graded"
   (`no_evidence`, with its reason) never look like a letter, least of all an F.
3. **Incomplete:** "?" with "at most X" (or "may be too uncertain") and what could not be
   assessed.
4. **Draft:** v3 grades always sit under the method flags, and each grade's own flags are
   shown with it.
5. **Basis:** every block shows where it came from. `model_prior` text always carries
   "Model knowledge — unverified" and never looks like a measurement.
6. **Typed is not read:** a `source: "manual"` answer never shows a read confidence, quoted
   spans or a vision model, and keeps the `typed_not_verified` caveat.
7. **Disclosures** use their helpers' wording (`lib/analyze/business-model.ts`,
   `lib/analyze/literature-disclosures.ts`): never "fraud", never a claim that a result is
   wrong.

## Language

The interface is English, Lithuanian or Catalan (checkpoint 7, `docs/APP.md` §1); the choice
stays in the browser and is never sent. **Every text the API writes is English**, and the
frontend shows it as sent, marked `lang="en"`:

| Text | Field | Stable code today? |
|---|---|---|
| Waiting list invalid-address messages (8, `lib/waitlist/email.ts`) | `error` of `invalid_email` | no |
| Method flags (the draft banner) | `evidence_v3.method.flags[].text` | `code` |
| A grade's own flags, and a "Not graded" reason | `records[].flags[].text` | `code`; some texts hold numbers ("4 other review(s)…"), `watch.*` codes carry one-off text |
| Answer caveats | `caveats[].text` | `code` |
| Outcome names, effect labels | `outcome_label`, `effect_as_printed` | from `vocab/v3/outcomes.json` |

Ingredient and form names are data and are never translated. Making these follow the language
is a backend change, not decided (recommended: send a stable code and its parameters for every
text, e.g. `problem` on `invalid_email` and `params` on flags, and word it from the frontend's
strings files; a saved History scan would then show in the reader's current language).

---

## History (`/api/history`)

A signed-in person's own scans (founder 2026-12-06; the screens are checkpoint 6,
`docs/APP.md` §1). Every request carries the bearer token; every answer holds only that
person's scans. Only scans that showed Grades are kept (`graded_draft`, `not_graded`,
`ingredient_not_supported`); scans made signed out never appear, and a signed-in error answer
is recorded without its owner and without its photo, so nothing is kept under a person that
their History does not show.

- **List** `GET /api/history?before=<created_at>` → `HistoryList {scans, next}`: newest first,
  at most 20; pass `next` as `before` for the next page (`next: null` on the last). Each item:
  `id`, `created_at`, `source` (`photo` / `manual`), `has_photo`, and `ingredients[]`
  (`ingredient_label`, `form_label`, `status`). Example `history-list.json`.
- **One scan** `GET /api/history/<id>` → `HistoryDetail {id, created_at, scan, photo_url}`:
  `scan` is the `ScanResponse` exactly as it was answered then (never re-run, so its grades are
  the grades of that day; `run_id` restated, no `persistence`, `app_version` or `history`).
  `photo_url` is a private link valid for 5 minutes (fetch it when showing the photo, not
  before), null for a typed scan or a photo that was not stored. Example `history-scan.json`.
- **Delete** `DELETE /api/history/<id>` → 200 `deleted` (`history-deleted.json`): the scan and
  its photo are gone for good.
- **Refusals** (`HistoryError {status, error}`): 401 `sign_in_required`
  (`history-sign-in-required.json`); 404 `not_found`, also for another person's scan
  (`history-not-found.json`); 400 `bad_request` (a `before` that is not a timestamp); 503
  `history_unavailable` (not configured, or sign-in not answering); 502 `failed`.

## `/api/waitlist`

The waiting list is called by the frontend since checkpoint 5 (2026-12-06, `docs/APP.md` §1):
which answer shows which state is `lib/ui/waitlist.ts`, and only `invalid_email`'s `error` is
ever shown.

- **Waitlist** (`WaitlistRequest {email, source?}`): 200 `joined` / `already_joined`; 400
  `bad_request` / `invalid_email` (example `waitlist-invalid-email.json`, whose `error` is
  written for the person); 413 `bad_request`; 503 `waitlist_unavailable` (example
  `waitlist-unavailable.json`); 502 `failed`. `GET` answers `{waitlist_available}`
  (`get-waitlist.json`).
