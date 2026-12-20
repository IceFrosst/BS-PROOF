# BS-PROOF — project instructions

Read this before touching anything. It holds the rules that are not obvious from
the code and that a well-meaning refactor will destroy. It is deliberately short.
The current docs, one per topic and none duplicating another:

| Doc | Topic |
|---|---|
| `docs/METHOD.md` | the evidence method, section-numbered (code cites `METHOD §N`) |
| `docs/PIPELINE.md` | running the pipeline, flags, switches, checking a run |
| `docs/APP.md` | the app, section-numbered (code cites `APP §N`) |
| `docs/API.md` | the API contract the frontend is built against: routes, fields, states, display rules, real examples |
| `docs/DECISIONS.md` | open founder decisions, the v2 work list, decided items |
| `docs/PAPERS_APIs.md` | where full text comes from, which keys/accounts would add papers, measured per supplement |
| `docs/GRADING.md` | how a grade is made today, in plain words: the v3 run, size × certainty → letter, what the cards mean, what it lacks, next steps (explains; the rules live in `vocab/v3/`) |
| `docs/V3.md` | v2 vs the target method (`docs/Supplement grading method.md`), what is wrong with v2, the v3 plan (planned, not built) |
| `docs/history/` | archives and the dated project log; never current |

A change that makes any doc untrue updates that doc in the same commit.

**Do not append dated change notes here.** Log them in
`docs/history/project-log.md` (newest first) and only update `Current state` /
`Next` below if the snapshot itself changed.

## What this is

Evidence grading for dietary supplements. Every competitor scores
*ingredients*; this grades the **ECU** —
`(ingredient, form, dose, outcome, population)` — and treats evidence that
doesn't match the specific product as weaker (GRADE indirectness). Two parts:

1. **Evidence pipeline** (Python, offline): retrieve papers → extract facts with
   model "subagents" → deterministic **evidence method v2** (random-effects
   meta-analysis + GRADE + a letter per outcome) → immutable run artifacts in
   `reports/runs/`.
2. **App** (Next.js 16 on Vercel) = **backend API + a frontend rebuilt from
   Claude Design** (founder 2026-11-30, `docs/APP.md`). The API (`POST /api/scan`) reads a
   supplement label (photo or typed) and answers with v3 draft grades
   (`graded_draft`: creatine, vitamin D, vitamin C, omega-3) or `not_graded`, plus label facts
   and model-written background (basis `model_prior`). The old UI was deleted;
   the frontend is rebuilt feature by feature from Claude Design handoffs
   (`docs/ui/`) only when the founder asks, keeping the display rules (APP §11).
   Checkpoints 1-5: Scan (camera or gallery) and List, then Grading and Grades (one
   card pile per ingredient on the label), the error screens, a first-visit opening
   screen and How it works, and the waiting list (a phone pop-up; on PC, 1024 px and
   wider, a page that is the first screen, the other screens in a 390 px column).

v2 replaced the v14 scoring model on 2026-10-15 (founder decision). v14 —
its scorer, runs, `/runs` dashboard, TS ports and the Evidence Ledger — is
recorded in `docs/history/v14-scoring-model.md`; its code is at tag `v14-final`.
`lib/analyze/grade-v2.ts` (the v2 letter re-matched to a product) is built and
parity-pinned but **deliberately not called** until v2 is validated
(`docs/APP.md` §4).

---

## Hard invariants — do not violate these

### 1. Only these files may talk to a model

| File | Role |
|---|---|
| `bsproof/claude_adapter.py` | Claude production extraction (subscription + `--safe-mode`) |
| `lib/analyze/llm.ts` | **The app's one model transport.** Label vision read (`vision.ts`), compatibility, company profile, literature warnings, evidence prior. DeepSeek by default (`DEEPSEEK_API_KEY`); `MODEL_API_URL` / `LABEL_MODEL` / `TEXT_MODEL` swap provider without code changes |

`python3 -m pipeline.invariants` enforces this (AST for Python, a text scan for
TS). Everything in `pipeline/`, `sources/` and the rest of `lib/analyze/` is
deterministic. If you find yourself importing the adapter into `pipeline/`, stop.

**Model text in the app never enters a grade.** Model-written sections render
under a "model knowledge — unverified" badge; only an evidence run produces a
grade (none is shown until grading is switched on).

### 2. Subagents are pure functions

One shot, no tools, no loop, temperature 0, JSON in → schema-valid JSON out. If
a subagent needs a second turn, the **prompt** is wrong — do not raise turn
limits.

### 3. Bump the prompt version when you edit a prompt

| prompts | constant |
|---|---|
| one agent's `prompts/s*.md` or `schemas/s*.json` (S3–S8, S5N, S5R, S6B) | that agent's entry in `AGENT_PROMPT_VERSION` (`bsproof/claude_adapter.py`) |
| `prompts/_shared.md`, or anything every agent sees | `PROMPT_VERSION` (all agents) |
| `prompts/label.md` | `LABEL_PROMPT_VERSION` in `lib/analyze/vision.ts` |
| compatibility / company / literature_warnings / evidence_prior | their own `*_PROMPT_VERSION` in `lib/analyze/` |

Separate cache domains on purpose: the cache key is the agent's version + model
+ effort + payload, not the prompt text, so an edit without a bump silently
serves stale answers. An agent bump re-runs that agent (and, by payload content,
whatever reads its output); a `PROMPT_VERSION` bump invalidates all ~1,100
cached creatine calls. A hook warns when a prompt or schema changes without a
bump. The S6B and S7 payloads carry vocabulary entries, so a new key in
`vocab/outcome.json` or `vocab/form.json` re-runs them on every study
(`tests/test_vocab_payload_guard.py`).

### 4. Never invent or move a constant

The GRADE rules and letter table (`grade.RULES`, `TABLE`, `LEVELS`,
`OFF_DOSE`, `VARIANTS`), the second-reviewer tolerances (`review.RULES`), study
selection (`pool.ROUTE_RANK`, `CONFIDENCE`, `TIMEPOINT_RANK`), the benchmark pass rule
(`benchmark.RULES`), the ANCOVA correlation (`effect_size.RULES`), the figure readers'
agreement tolerance (`figure.RULES`) and every per-outcome MCID in `vocab/outcome.json` —
founder calls. Propose in `docs/DECISIONS.md`. A hook warns when a watched
one moves (`scripts/verify_helpers.WATCHED_CONSTANTS`).

### 5. `null` is a valid answer everywhere

Never infer a field you cannot see. "Unknown" must never silently become a value
(e.g. IU is refused as a mass; unstated hydration refuses the dose conversion).

### 6. A review is never a study

A systematic review / meta-analysis is never pooled as if it were a trial, and a
pooled estimate is never distributed back onto trials. Published meta-analyses
enter only as the **benchmark** (`vocab/benchmarks.json`, `pipeline/benchmark.py`):
our CI must overlap theirs. (v14's SR-table route was removed with v14.)

### 7. Only a real contrast against a real control

`pipeline.eligibility._ineligible` refuses a study, symmetrically (benefits
too): all arms get the ingredient; ingredient not isolated (combination arm —
except a matched add-on pair, `matched_addon_claim`); and, per claim, arms whose
known co-interventions differ (`unmatched_claim_arms`). v2 drops v14's
"self-declared underpowered" refusal: pooling already gives a tiny trial a tiny
weight. Unknown/absent always defaults to KEEP. Never infer these fields from
the numbers. A null is not "evidence against" by label: it enters the pool as
its measured effect with its variance, and an effect that cannot be computed is
refused and **counted with its reason**, never silently dropped.

### 8. A letter never travels without its parts

Form, dose and population are **not** study weight (weight = inverse variance);
a mismatch is GRADE indirectness. So a letter is always shown with its pooled
estimate, CI, k and certainty, and "no data" (`I`, k = 0) must never render like
"tested and found nothing".

### 9. One extraction backend; never silent-merge

Claude is the only extraction backend (Grok was removed 2026-10-15). Any second
reader — the S5R reviewer, or a future backend — is stored separately and on
disagreement the claim is refused for human review, never averaged or "pick the
higher" (`pipeline/review.py`). v3 refinement (founder 2026-11-09,
`vocab/v3/rules.json reconcile.counts`): when two readers print the same
estimate and CI, a count they disagree on (k, n, I², ...) becomes unknown and the
grade incomplete (never published) instead of refusing the result; a value never
comes from one reader alone.

---

## Grading in one screen (evidence method v2; full detail `docs/METHOD.md`)

```
per trial, per outcome   ONE effect, chosen by a fixed order (measure hierarchy,
                         primary outcome, route), from numbers verified against
                         their quoted span → Hedges' g + variance   (effect_size, span_check)
per outcome              REML random effects, Hartung–Knapp CI (k ≥ 3),
                         prediction interval, leave-one-out          (pool, meta_effects)
certainty                GRADE: High for RCTs, downgraded for RoB, inconsistency,
                         imprecision, indirectness (form/dose/population) (grade)
letter                   benefit size vs the outcome's MCID × certainty (grade.TABLE)
```

Things that look simplifiable and are not:

- **The threshold is the MCID, not zero.** Benefit size is judged against the
  outcome's meaningful-change threshold (default 0.2 SD, flagged), at M, M/2
  and 2M so a reader sees how sensitive the letter is.
- **One effect per trial per outcome**, by a fixed order. Pooling two endpoints
  of one trial counts it twice; run-to-run differences came from *which* measure
  was picked (measured 2026-10-03).
- **Population variant B is stored**: off-target populations (`pop_match ==
  "different"`) are refused, "adjacent" is noted.
- **Python is canonical.** `lib/analyze/grade-v2.ts` is a port pinned by
  `tests/grade-v2-parity.test.ts` to `scripts/golden_grade_v2.py` goldens.
  Change Python first, then re-sync. The dose conversion and dose tiers the
  scan still runs are pinned by `tests/vocab-parity.test.ts` /
  `tests/test_vocab_goldens.py` to `tests/golden_vocab_parity.json`.
- **Status is `shadow`** (`evidence_v2.STATUS`) until validation passes
  (`docs/METHOD.md` §16).

---

## Extraction

| Path | Auth | Public claims? |
|---|---|---|
| `claude_adapter` (production) | Claude subscription + `--safe-mode` | Only after validation passes (METHOD §16) |

Per study: S3 (design, arms) first, then S4 (RoB), S5 (lists outcomes), S7 (form +
dose), S8 (funding) in parallel, then S6B (outcome mapping, one call per study)
and S5N (the numbers v2 pools), then S5R (second reviewer, Opus; on by
default, `SP_SECOND_REVIEWER=0` turns it off). About 7–8 calls per study.
Then, only for a claim whose text gives no effect, S5F and S5FR read its
figure (PMC articles; `SP_FIGURE_READER=0` off; `pipeline/figure.py`), and
only when S4 reports a flaw in a study with an effect, S4R reads risk of bias
again (a flaw counts only when both report it; `pool.confirmed_s4`).

Extraction has no metered spend; the limit is subscription **throughput**.
Never run agent teams, workflows or other heavy sessions alongside an
extraction — it truncates the run (failed calls hide refusals and bias the
result). Retrying a rate-limit error does not help.

Claude tiers: `claude_adapter.TIER_MODEL` / `TIER_EFFORT` (A haiku-4.5,
B/C sonnet-5, R opus-5; `SP_MODEL_A/B/C/R` override).

---

## Layout

```
bsproof/                the extraction layer (may call a model; pipeline/ may not import it)
  claude_adapter.py     the model boundary: AGENTS, tiers, cache, prompt versions
  workers.py            per-study fan-out (extract_study / extract_corpus); call= injectable
  worker_payload.py     what each agent is sent, fitted to the input budget
  worker_quota.py       subscription-limit detection
  run/                  run_pipeline stages: options, corpus, extract, evidence, report
run_pipeline.py         one ingredient end to end (--wiring for no model; --help)

pipeline/   deterministic, NO MODEL, unit-tested
  retrieve.py classify.py dedup.py relevance.py predatory.py storage.py showcase.py   retrieval
  span_check.py effect_size.py   verify extracted numbers; numbers -> signed effect + variance
  figure.py                      the figure route: pick a figure, accept two agreeing readings
  meta_effects.py                Hedges' g, REML random effects, Hartung-Knapp CIs
  pool.py                        per-outcome study selection and pooling
  grade.py                       GRADE certainty + the letter table
  review.py registry_bias.py     second-reviewer rule; registered-but-unpublished trials
  eligibility.py dose.py         invariant-7 scope refusals; the tested arm's dose
  evidence_v2.py                 pool + GRADE per outcome -> run artifact `evidence_v2`
  benchmark.py                   our pooled estimates vs published meta-analyses
  vocab.py                       vocabularies, dose conversion, form/population matching
  invariants.py selftest/        the two gates (selftest is a package; run with -m)
v3/         evidence method v3 (docs/V3.md), deterministic; reaches v2 ONLY via
            v3/primitives.py ALLOWED_V2_MODULES (pipeline.invariants enforces it)
  vocab.py rules.py              vocab/v3/ loader; signed-rule access, fails closed
  magnitude.py certainty.py      size category; GRADE certainty with reasons
  nodes.py selection.py          population nodes; index review, override, update re-pool
  grade.py                       certainty x magnitude -> letter record (V3 §10)
  reviews.py                     review facts -> verified, reconciled -> grades per node (V3 §11)
  rob2.py effects.py trials.py   RoB 2 decision trees; a trial's effect; the trial layer (V3 §12)
  trial_read.py figure_read.py   a newer trial's two readings; an index review's figures -> rows
  product.py readiness.py export.py   re-grade for a product form; warnings; the app export (V3 §13)
v3_extract/ v3 model side: retrieve.py (reviews), trials.py (newer trials), agents.py (V3S/V3SR,
            V3F/V3FR, V3A, V3P/V3PR, V3PF/V3PFR, V3TS/V3TSR, V3TF/V3TFR, V3RB/V3RBR), run.py
sources/    deterministic HTTP layer: europepmc, clinicaltrials, oa, fulltext, figures, crossref

app/        api/ (scan, graded, history, waitlist: the backend) + the frontend shell (layout.tsx, page.tsx, globals.css)
components/ the frontend screens (opening, Scan, List, Grading, Grades, errors, How it works, waiting list, header, menu); lib/ui/strings/ their text (en, lt, ca; lib/ui/lang.ts the language), lib/ui/grades.ts the Grades view logic, lib/ui/scan-answer.ts answer -> screen, lib/ui/photo.ts photo checks, lib/ui/how.ts + intro.ts How it works and the first-visit flag, lib/ui/waitlist.ts the PC breakpoint and waiting list answers
docs/ui/    the Claude Design handoffs: UPDATES-NN.md briefs + design files (reference only, never run)
lib/analyze/        the scan: llm.ts (model transport), vision.ts, scan.ts, vocab.ts,
                    grade-v3.ts (v3 lookup), grade-v2.ts (built, not connected), model-written sections
lib/scan-history/ lib/auth/server-auth.ts lib/waitlist/   optional Supabase stores and sign-in check (server only)
lib/api/contract.ts the API contract types -> schemas/api/ (generated) + docs/api/examples/ (real answers)

prompts/*.md  schemas/*.json  vocab/*.json   vocab/v3/*.json (v3 drafts, signed per item)
data/v3/grades/        the app's v3 draft grades (python -m v3.export; committed, never hand-edited)
reports/runs/          immutable run archive: <id>_summary.md, _full.md, _context.json
docs/                  METHOD, PIPELINE, APP, DECISIONS, history/ (+ the Supabase SQL)
scripts/               report writer, benchmark, replay_from_cache, goldens, helper checks, experiments/
tests/                 vitest (TS) + Python tests; tests/e2e/ Playwright
```

## Commands

```bash
# Python gates — run after ANY change to pipeline/, sources/ or vocab/
python3 -m pipeline.invariants
python3 -m pipeline.selftest          # ~180 checks, offline, ~0.5 s
python3 -m v3.vocab                   # v3 vocab: validate, list unsigned items
.venv/bin/python -m v3_extract.run creatine --demo   # v3 from reviews: census + 3 reviews, no report
.venv/bin/python -m v3.export          # app export data/v3/grades/ from vocab/v3/display.json live pins (--check: stale?)
npm run api:check                     # API schemas (schemas/api/) fresh against lib/api/contract.ts
.venv/bin/python -m pytest -q tests/  # Python tests

# Pipeline (needs the .venv interpreter — bare python3 lacks httpx; a hook blocks it)
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # once
.venv/bin/python run_pipeline.py creatine --form creatine_monohydrate --wiring   # no model
.venv/bin/python run_pipeline.py creatine --form creatine_monohydrate \
    --full-text-only --intervention-scope --all-outcomes                         # Claude production
.venv/bin/python scripts/benchmark_v2.py compare reports/runs/<id>_context.json
.venv/bin/python scripts/replay_from_cache.py <outdir> -- <run args>         # cache-only regression replay

# App
npm ci && cp .env.example .env.local   # set DEEPSEEK_API_KEY for photo reads
npm run dev                            # http://localhost:3000 (Scan and List; the API is /api/*)
npm run typecheck && npm run lint && npm test && npm run build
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
  `ignoreCommand`).
- **Ownership:** Claude Code owns every file; other agents (e.g. Codex) may write
  anything, and Claude verifies their commits afterwards (`python3 scripts/verify_helpers.py`).
  Shared agent rules: `AGENTS.md`.
- **Do not delete a comment recording a MEASUREMENT.** Move it if inconvenient.
- **Reports:** every human-facing run goes under `reports/runs/` with a row in `INDEX.md`,
  stamped with `scoring_model:` (now `evidence-v2`) and the provider. Never
  overwrite an old run. A run writes its files locally; `SP_AUTO_PUSH=1` also
  commits and pushes `reports/` on the current branch (never with `main`
  checked out — a push to `main` deploys).
- **Claude Code helper agents** (`.claude/agents/`: run-triage, node-gates,
  paper-verifier, spec-drift) are read-only and cost ~30k tokens
  each — use them only when they read far more than they report. Don't delegate
  deterministic gates; hooks in `.claude/settings.json` already run them.
  `spec-drift` is unsafe as an agent-team teammate.

---

## Current state (snapshot, 2026-10-25)

- **Method:** evidence method v2 is the pipeline's only method; v14 retired.
  `evidence_v2.STATUS = "shadow"` until validation passes. Since 2026-12-06 `main`
  and the live site run the new line (v3 draft grades in the app).
- **Latest v2 run** `20261031_201501` (v1.41 + figure route + S4R; 98/138 studies
  read, 40 without full text): strength **k = 14, D, Moderate** (+0.14 [-0.03, +0.30]),
  coverage 56 %, benchmark **passes**; lean mass k = 11 **D, Moderate**, passes
  (79 %); power k = 12 **D+, Low**. Spot audit seed 3 **passes** (0 of 20).
  Stability **passes** (same letters, largest change 0.034 SD).
- **Known v2 problems:** the work list in `docs/DECISIONS.md` (2026-10-28).
  Vitamin C run `20261103_101034` (52/116 studies readable): every outcome I, k <= 1;
  too thin to test the negative controls. Vitamin D3 → strength run
  `20261103_205726` (the negative control, DECISIONS O3): k = 2, +0.06, read C−
  like creatine, so "Possible" now needs estimate ≥ M/2 (2026-11-04): vitamin D D,
  creatine still C−. Creatine re-pooled offline with B4 and the new
  "Possible" row (2026-11-02), strength, lean mass and power are all **C−,
  Moderate**; the stored run still shows the letters above.
- **Working branch: `new-frontend`** (founder 2026-11-30), from `v3`, which
  descends from `Jans_attempt`. **2026-12-06 (founder): `main` was replaced by
  this line** (merge `2e19c83`, `-s ours`, a fast-forward; deployed). The old
  production `main` is tag `main-final-2026-10-06`; what it had and the decision
  for each feature: `docs/history/main-features.md`. Pushing to `main` still
  deploys and still needs the founder.
- **Binding limit:** readable open-access full text (295/386 creatine RCTs are
  abstract-only), then off-target populations and figure-only results.
- **App:** branch `new-frontend`: UI checkpoints 1-3 (2026-12-01/02): Scan (camera or
  gallery) and List (`GET /api/graded` feeds the List) start a scan, then Grading and
  Grades, with one answer per ingredient on the label (`ingredients[]`), or one of six
  error screens (photos are shrunk to 4 MB on the device: Vercel's request limit is
  4.5 MB); checkpoint 4 (2026-12-03): a first-visit opening screen and How it works;
  checkpoint 5 (2026-12-06, branch `ideas-for-later`): the waiting list (`/api/waitlist`);
  checkpoint 6 (2026-12-06, same branch): Google sign-in before a photo scan, the account
  menu, History, past scans and deleting one (`/api/history`, `docs/APP.md` §1, §6-7);
  checkpoint 7 (2026-12-06, same branch): the EN / LT / CA language switch (Lithuanian and
  Catalan text not yet provided: they show English);
  `POST /api/scan` answers `graded_draft` for creatine, vitamin D, vitamin C and omega-3
  (2026-12-15) (v3 draft
  grades from the export, with method and grade flags, `docs/APP.md` §4) and
  `not_graded` for every other supported product. Label reads: DeepSeek,
  thinking disabled, prompt `label-v1.4`. Backend: working, needs redesign.
- **Optional infra, unverified:** Supabase scan history, Google sign-in and History
  (built and tested against fakes; never run against a real Supabase or Google project).
  Merged to `main` 2026-12-15 before the accounts exist: with no sign-in value set on Vercel,
  photos need no sign-in and none is shown; setting the values turns it on (`docs/APP.md` §7).
  **Live photo scans are broken until someone with Supabase access runs the 2026-12-06 block
  of `docs/scan-history.sql`** on the live project (found 2026-12-20: Google sign-in works
  there, but saving fails on the missing `history_contract` column and
  `SCAN_HISTORY_REQUIRED=1` turns that into a 500; steps in `docs/APP.md` §6).

## Next

0. **Evidence method v3** (`docs/V3.md`, founder 2026-11-09): a clean-room,
   synthesis-first rebuild with population nodes, on the `v3` branch. M0 and M1
   are done (V3 §8-9): rules signed in `vocab/v3/` (`python3 -m v3.vocab`),
   expected grades in `tests/v3_goldens/`; M2 (the grader, `v3/grade.py`)
   is built; M3 (review extraction, `v3_extract/`) has run on creatine and
   vitamin D. M4 (the trial layer, V3 §12) is in progress: RoB 2 in code, the
   index reviews' table and figure readers, the review-GRADE RoB fallback and the newer-trial layer are built.
   M7-lite (2026-11-23, founder): v3 grades are returned by the API as a draft with
   readiness flags (`docs/V3.md` §13); the supplement RoB reader, the form
   re-read, trial doses, gold-set RoB, M5 and M6 continue after. In v3, reviews become the primary source but invariant 6 still
   holds in spirit: a review is never pooled as a trial or with another review.
1. **Frontend rebuild** (founder 2026-11-30, branch `new-frontend`): the API
   contract is done (`docs/API.md`, enforced by `tests/api-contract.test.ts`);
   checkpoints 1 (Scan, List), 2 (Grading, Grades), 3 (gallery, error screens,
   camera denied, List states), 4 (opening screen, How it works), 5 (the waiting
   list), 6 (sign-in, account menu, History) and 7 (the language switch; all three built on branch
   `ideas-for-later`, merged to `main` 2026-12-15) are built; the Lithuanian and Catalan text is due from the founder; next, the founder's other "ideas for later"
   (`docs/history/main-features.md`), the waiting list's removal line, `human_review`
   wording and the open points in UPDATES-04 §4, only when asked (APP §1).
2. **Backend redesign** (later): repo structure, retiring v2/v14 leftovers,
   the v3 continuation above.
3. Verify on a real phone and against real Supabase / Google projects once
   the matching features are rebuilt.

## Conventions

- Deterministic code → unit tests. Model output → the benchmark and stability
  checks (`docs/METHOD.md` §16).
- Evidence spans on every model output.
- New constants → `docs/DECISIONS.md` first.
