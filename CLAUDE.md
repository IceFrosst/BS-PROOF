# BS-PROOF — project instructions

Read this before touching anything. It holds the rules that are not obvious from
the code and that a well-meaning refactor will destroy. It is deliberately short.
The current docs, one per topic and none duplicating another:

| Doc | Topic |
|---|---|
| `docs/GRADING.md` | how a grade is made, in plain words: the run, size × certainty → letter, what the cards mean, what it lacks, next steps (explains; the rules live in `vocab/v3/`) |
| `docs/V3.md` | the method's design: the target method (`docs/Supplement grading method.md`) vs v2, the v3 plan, and each milestone's status (code cites `V3 §N`) |
| `docs/PIPELINE.md` | running an evidence run: setup, keys, flags, switches, replaying and checking a run |
| `docs/APP.md` | the app, section-numbered (code cites `APP §N`) |
| `docs/API.md` | the API contract the frontend is built against: routes, fields, states, display rules, real examples |
| `docs/DECISIONS.md` | open founder decisions and decided items (v3 and the app) |
| `docs/PAPERS_APIs.md` | where full text comes from, which keys/accounts would add papers, measured per supplement |
| `docs/history/` | archives (v14, v2's method and decisions) and the dated project log; never current |

A change that makes any doc untrue updates that doc in the same commit.

**Do not append dated change notes here.** Log them in
`docs/history/project-log.md` (newest first) and only update `Current state` /
`Next` below if the snapshot itself changed.

## What this is

Evidence grading for dietary supplements. Every competitor scores
*ingredients*; this grades the **ECU** —
`(ingredient, form, dose, outcome, population)` — and treats evidence that
doesn't match the specific product as weaker (GRADE indirectness). Two parts:

1. **Evidence pipeline, method v3** (Python, offline): find published systematic
   reviews → two Claude models copy each pooled result with a quote → deterministic
   code verifies, reconciles, picks one index review per (outcome, population node),
   adds newer trials, and grades size × certainty → a letter → immutable run files in
   `reports/v3/`. A run reaches the app only when the founder pins it
   (`vocab/v3/display.json`) and `python -m v3.export` writes `data/v3/grades/`.
2. **App** (Next.js 16 on Vercel) = **backend API + a frontend rebuilt from
   Claude Design** (founder 2026-11-30, `docs/APP.md`). The API (`POST /api/scan`) reads a
   supplement label (photo or typed) and answers with v3 draft grades
   (`graded_draft`: creatine, vitamin D, vitamin C, omega-3) or `not_graded`, plus the label
   facts. The frontend is rebuilt feature by feature from Claude Design handoffs
   (`docs/ui/`) only when the founder asks, keeping the display rules (APP §11).

History: the v14 scoring model was retired 2026-10-15 (`docs/history/v14-scoring-model.md`,
tag `v14-final`); evidence method v2, which re-pooled open-access trials, was retired
2026-12-20 (`docs/history/v2-method.md`, tag `pre-cleanup-2026-12-20`). v3 keeps two v2
pieces, reached only through `v3/primitives.py`: the pooling maths
(`pipeline/meta_effects.py`) and trial identity (`pipeline/dedup.py`).

---

## Hard invariants — do not violate these

### 1. Only these files may talk to a model

| File | Role |
|---|---|
| `bsproof/claude_adapter.py` | Claude extraction (subscription + `--safe-mode`), called by `v3_extract/` |
| `lib/analyze/llm.ts` | **The app's one model transport**, used only by the label vision read (`vision.ts`). DeepSeek by default (`DEEPSEEK_API_KEY`); `MODEL_API_URL` / `LABEL_MODEL` swap provider without code changes |

`python3 -m pipeline.invariants` enforces this (AST for Python, a text scan for
TS). Everything in `v3/`, `pipeline/`, `sources/` and the rest of `lib/analyze/` is
deterministic. If you find yourself importing the adapter into `v3/`, stop.

**A model answer never becomes a grade.** Models copy what papers print; code decides
every size, certainty level and letter. In the app, the label read only feeds the
ingredient lookup and the dose conversion.

### 2. Subagents are pure functions

One shot, no tools, no loop, temperature 0, JSON in → schema-valid JSON out. If
a subagent needs a second turn, the **prompt** is wrong — do not raise turn
limits.

### 3. Bump the prompt version when you edit a prompt

| prompts | constant |
|---|---|
| one agent's `prompts/v3_*.md` or `schemas/v3_*.json` | that agent's entry in `AGENT_PROMPT_VERSION` (`bsproof/claude_adapter.py`) |
| `prompts/_shared.md`, or anything every agent sees | `PROMPT_VERSION` (all agents) |
| `prompts/label.md` | `LABEL_PROMPT_VERSION` in `lib/analyze/vision.ts` |

Separate cache domains on purpose: the cache key is the agent's version + model
+ effort + payload, not the prompt text, so an edit without a bump silently
serves stale answers. An agent bump re-runs that agent (and, by payload content,
whatever reads its output); a `PROMPT_VERSION` bump re-runs every agent. A hook
warns when a prompt or schema changes without a bump.

### 4. Never invent or move a rule

Every v3 rule and threshold — size categories, certainty domains, the letter matrix,
the quality gate, MIDs, population nodes, form rules — lives in `vocab/v3/*.json` and
is a **founder call**, signed per item (`status: signed`, `signed_by`, `signed_on`,
`signed_value` equal to `value`). Code reads them through `v3.vocab.require_signed`,
which refuses an unsigned or moved value; `python3 -m v3.vocab` lists what is open, and
the ruleset hash stamps every grade. Propose a new or changed rule in
`docs/DECISIONS.md` first.

### 5. `null` is a valid answer everywhere

Never infer a field you cannot see. "Unknown" must never silently become a value
(e.g. IU is refused as a mass; unstated hydration refuses the dose conversion; a count
the two readers disagree on becomes unknown and the grade incomplete).

### 6. A review is never a study

Published reviews are v3's primary source, but a review's result is never pooled as if
it were a trial, never pooled with another review's, and a pooled estimate is never
distributed back onto trials. One index review per (outcome, node) grades; the others
are shown as concordance only. Newer trials are re-pooled only with the index review's
own per-trial table, when it prints one that re-pools to its estimate.

### 7. Only a real contrast against a real control

A combination product is refused (`v3/reviews.py`), and a trial whose control arm also
takes the ingredient is no real control (`v3/trial_read.py`). Unknown/absent keeps,
never infers. A null is not "evidence against" by label, and a result that cannot be
used is refused and **counted with its reason**, never silently dropped.

### 8. A letter never travels without its parts

Form, dose and population are **not** study weight (weight = inverse variance); a
mismatch is GRADE indirectness. So a letter is always shown with its estimate, CI, k
and certainty, and "no data" must never render like "tested and found nothing". An
incomplete grade shows "?" with its cautious letter (`docs/API.md`, display rules).

### 9. One extraction backend; never silent-merge

Claude is the only extraction backend. Every number is read by two readers on two
models (tier B and tier R, which must differ), stored separately, and kept only when
both copied the same value from a verified quote; disagreement is never averaged or
"pick the higher". When two readers print the same estimate and CI, a count they
disagree on (k, n, I², ...) becomes unknown and the grade incomplete
(`vocab/v3/rules.json reconcile.counts`); a value never comes from one reader alone.

---

## Grading in one screen (full detail `docs/GRADING.md`)

```
per review       two readers copy each pooled result + quote; code checks the quote,
                 reconciles the readers, scores AMSTAR 2 critical flaws  (v3/reviews.py)
per (outcome,    index review: quality gate → matches the node → newest search →
     node)       largest k; others = concordance                          (v3/selection.py)
                 + newer trials, re-pooled with the index review's table  (v3/trials.py)
size             estimate vs the outcome's MID, natural units first       (v3/magnitude.py)
certainty        GRADE: RoB, inconsistency, imprecision, indirectness     (v3/certainty.py)
letter           certainty × size → letter record                         (v3/grade.py)
product          re-graded for the scanned form; flags; the app export    (v3/product.py, readiness.py, export.py)
```

Status: a **draft** shown with flags (founder 2026-11-23); not validated until M5
(held-out ingredients, V3 §5). Expected grades: `tests/v3_goldens/`.

---

## Extraction

Per ingredient, `v3_extract/run.py`: screen (V3S + V3SR), facts (V3F + V3FR) and AMSTAR 2
(V3A) per review; the index reviews' per-trial tables (V3P + V3PR) and figures (V3PF +
V3PFR); newer trials: screen (V3TS + V3TSR), facts (V3TF + V3TFR), RoB 2 (V3RB + V3RBR,
recorded, not graded while `rob2.v3_reads_in_grades` is false). Agents, tiers and
versions: `bsproof/claude_adapter.py` (`AGENTS`, `TIER_MODEL`, `TIER_EFFORT`,
`AGENT_PROMPT_VERSION`; `SP_MODEL_A/B/C/R` override).

Extraction has no metered spend; the limit is subscription **throughput**.
Never run agent teams, workflows or other heavy sessions alongside an
extraction — it truncates the run (failed calls hide refusals and bias the
result). Retrying a rate-limit error does not help.

---

## Layout

```
v3/         evidence method v3 (docs/V3.md), deterministic; reaches v2 code ONLY via
            v3/primitives.py ALLOWED_V2_MODULES (pipeline.invariants enforces it)
  vocab.py rules.py              vocab/v3/ loader; signed-rule access, fails closed
  magnitude.py certainty.py      size category; GRADE certainty with reasons
  nodes.py selection.py          population nodes; index review, override, update re-pool
  grade.py                       certainty x magnitude -> letter record (V3 §10)
  reviews.py                     review facts -> verified, reconciled -> grades per node (V3 §11)
  rob2.py effects.py trials.py   RoB 2 decision trees; a trial's effect; the trial layer (V3 §12)
  trial_read.py figure_read.py   a newer trial's two readings; an index review's figures -> rows
  product.py readiness.py export.py   re-grade for a product form; warnings; the app export (V3 §13)
v3_extract/ the model side: retrieve.py (reviews), trials.py (newer trials), agents.py, run.py
bsproof/    claude_adapter.py (the model boundary: AGENTS, tiers, cache, prompt versions),
            worker_quota.py (usage-limit detection)
pipeline/   meta_effects.py (Hedges' g, REML, Hartung-Knapp), dedup.py (trial identity),
            invariants.py (the structural gate)
sources/    deterministic HTTP layer: europepmc, fulltext, figures, http, ratelimit

app/        api/ (scan, graded, history, waitlist: the backend) + the frontend shell (layout.tsx, page.tsx, globals.css)
components/ the frontend screens (opening, Scan, List, Grading, Grades, errors, How it works, waiting list, header, menu); lib/ui/strings/ their text (en, lt, ca; lib/ui/lang.ts the language), lib/ui/grades.ts the Grades view logic, lib/ui/scan-answer.ts answer -> screen, lib/ui/photo.ts photo checks, lib/ui/how.ts + intro.ts How it works and the first-visit flag, lib/ui/waitlist.ts the PC breakpoint and waiting list answers
docs/ui/    the Claude Design handoffs: UPDATES-NN.md briefs + design files (reference only, never run)
lib/analyze/        the scan: llm.ts (model transport), vision.ts (label read), scan.ts, vocab.ts
                    (dose conversion), catalog.ts, grade-v3.ts (v3 lookup), graded.ts (the List)
lib/scan-history/ lib/auth/ lib/waitlist/   optional Supabase stores and sign-in (server only; lib/auth/browser.ts in the browser)
lib/api/contract.ts the API contract types -> schemas/api/ (generated) + docs/api/examples/ (real answers)

prompts/  schemas/     the v3 agents' prompts and schemas, _shared.md, and the app's label.md / label.json
vocab/form.json        ingredients and forms the app accepts (catalog, dose conversion, export)
vocab/v3/*.json        the signed v3 rules, outcomes, forms, nodes, MIDs, pins
data/v3/grades/        the app's v3 draft grades (python -m v3.export; committed, never hand-edited)
reports/v3/            immutable run files: <run>_<ingredient>.json and _summary.md
docs/                  see the table above (+ the Supabase SQL)
scripts/               api_schemas.mjs, v3_replay.py (cache-only re-run), v3_gold_score.py, verify_helpers.py
tests/                 vitest (TS) + Python tests; tests/e2e/ Playwright; tests/v3_goldens/, tests/v3_gold/
```

## Commands

```bash
# Python gates — run after ANY change to v3/, pipeline/, sources/ or vocab/
python3 -m pipeline.invariants
python3 -m v3.vocab                   # v3 vocab: validate, list unsigned items
.venv/bin/python -m pytest -q tests/  # Python tests
.venv/bin/python -m v3.export          # app export data/v3/grades/ from the display.json pins (--check: stale?)

# Evidence run (needs the .venv interpreter — bare python3 lacks httpx; a hook blocks it)
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # once
.venv/bin/python -m v3_extract.run creatine --demo   # census + 3 reviews, no report
.venv/bin/python -m v3_extract.run creatine          # the run (founder: calls Claude)
SP_RETRY_ROUNDS=0 PYTHONPATH=. .venv/bin/python scripts/v3_replay.py out/replay -- <run args>   # cache-only re-run

# App
npm ci && cp .env.example .env.local   # set DEEPSEEK_API_KEY for photo reads
npm run dev                            # http://localhost:3000 (the API is /api/*)
npm run typecheck && npm run lint && npm test && npm run build && npm run knip
npm run api:check                      # API schemas (schemas/api/) fresh against lib/api/contract.ts
npm run test:e2e                       # Playwright (slow); build first with the fake NEXT_PUBLIC_* values
                                       # in .github/workflows/dashboard.yml, or checkpoint6.spec.ts fails
```

Without a model key the photo path returns 503 `analyzer_unavailable`; the typed
(manual) path still works. `LABEL_ANALYZER_ENABLED=0` disables both.

---

## Workflow rules

- **Every push to `main` deploys to production** (`IceFrosst/BS-PROOF` →
  Vercel `bs-proof-dashboard`). Work on a branch/worktree, get all gates green,
  then merge. Non-`main` branches do not build on Vercel (`vercel.json`
  `ignoreCommand`). CI: `.github/workflows/dashboard.yml` (app) and `python.yml`.
- **Ownership:** Claude Code owns every file; other agents (e.g. Codex) may write
  anything, and Claude verifies their commits afterwards (`python3 scripts/verify_helpers.py`).
  Shared agent rules: `AGENTS.md`.
- **Do not delete a comment recording a MEASUREMENT.** Move it if inconvenient
  (v2's moved to `docs/history/`).
- **Reports:** every run writes `reports/v3/<run>_<ingredient>.json` and `_summary.md`.
  Never overwrite an old run. A run the app is pinned to is committed with its pin.
- **Claude Code helper agents** (`.claude/agents/`: node-gates, spec-drift) are read-only
  and cost ~30k tokens each — use them only when they read far more than they report.
  Don't delegate deterministic gates; hooks in `.claude/settings.json` already run them.
  `spec-drift` is unsafe as an agent-team teammate.

---

## Current state (snapshot, 2026-12-20)

- **Method:** evidence method v3 is the only method, shown in the app as a draft with
  flags. Live pins (`vocab/v3/display.json`): creatine `20261123_035741`, vitamin D
  `20261123_053157`, vitamin C `20261212_203420`, omega-3 `20261214_234426`. Magnesium
  waits for a re-run under its 2026-12-12 groups; omega-3's triglyceride grades wait for
  a re-run under the 2026-12-15 MID. Open rules: `sleep_onset`, `common_cold_duration`
  MIDs. What v3 lacks, in order: `docs/GRADING.md` §9.
- **Branches:** `main` is the live line (since 2026-12-06; the old production `main` is
  tag `main-final-2026-10-06`, its features and their fate in
  `docs/history/main-features.md`). Working branches: `ideas-for-later` (app), `v3-upgrades`
  (the v3 upgrades, from 2026-12-21). Pushing to `main`
  deploys and needs the founder.
- **Binding limit:** readable open-access full text, then reviews that print risk of bias
  only in figures (most "?" grades are incomplete risk of bias).
- **App:** UI checkpoints 1-7 built (Scan, List, Grading, Grades, error screens, opening
  screen, How it works, waiting list, Google sign-in, account menu, History, the EN / LT / CA
  switch; Lithuanian and Catalan text drafted by Claude 2026-12-20, awaiting a native
  speaker's review). The label
  read is the only model call (DeepSeek, thinking disabled, prompt `label-v1.4`); the
  model-written background sections were removed 2026-12-20. Backend: working, needs
  redesign.
- **Live infra:** production has the old site's Supabase and Google values, so photo
  scans ask for Google sign-in; sign-in itself worked on 2026-12-20 (first real test).
  **Live photo scans fail until someone with Supabase access runs the 2026-12-06 block of
  `docs/scan-history.sql`** on the live project (saving fails on the missing
  `history_contract` column, and `SCAN_HISTORY_REQUIRED=1` turns that into a 500; steps
  in `docs/APP.md` §6). Typed scans, the List and the waiting list work.

## Next

0. **Evidence method v3** (`docs/V3.md`, `docs/GRADING.md` §10): fix the "At most X"
   wording; get risk of bias in (the biggest cause of "?"); trial doses; M5, held-out
   validation; M6 lanes (safety, EU claims, retractions, sign-off); published MIDs; more
   ingredients, each with its outcomes signed first.
1. **Frontend** (founder 2026-11-30): a native speaker's review of the Lithuanian and
   Catalan text (`lib/ui/strings/lt.ts`, `ca.ts`); next, the founder's other "ideas for later"
   (`docs/history/main-features.md`), the waiting list's removal line, `human_review`
   wording and the open points in UPDATES-04 §4, only when asked (APP §1).
2. **Backend redesign** (later): repo structure.
3. Verify on a real phone and against the live Supabase / Google projects once the
   History migration above is run.

## Conventions

- Deterministic code → unit tests. Model output → two readers, quotes, and the gold
  sets (`tests/v3_gold/`, `scripts/v3_gold_score.py`).
- Evidence spans on every model output.
- New rules and constants → `docs/DECISIONS.md` first, then signed in `vocab/v3/`.
