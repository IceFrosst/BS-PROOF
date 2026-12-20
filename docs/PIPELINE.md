# Evidence pipeline (v3) — how to run it

How to run one ingredient's evidence run on your machine and check it. What the run does,
step by step and in plain words, is `docs/GRADING.md` §3; the method's design is
`docs/V3.md`; the rules for changing anything are `CLAUDE.md`. The v2 pipeline
(`run_pipeline.py`) was retired 2026-12-20 (tag `pre-cleanup-2026-12-20`; its manual is in
git history at that tag).

---

## 1. What one run does

```text
.venv/bin/python -m v3_extract.run <ingredient> [--terms ...] [--demo] [--no-trials] [--as-of YYYY-MM-DD]
  │
  ├─ find        v3_extract/retrieve.py   Europe PMC: reviews with the ingredient in the title
  ├─ screen      V3S + V3SR               two models; excluded only when both exclude
  ├─ read        v3_extract/retrieve.py   full text when open, else the abstract (Cochrane cited, never sent)
  ├─ facts       V3F + V3FR, V3A          two readers copy every pooled result; AMSTAR 2 critical domains
  ├─ check       v3/reviews.py            numbers in their quotes, two readers agree, reconcile
  ├─ grade       v3/grade.py              every (outcome, population node), signed rules in vocab/v3/
  ├─ tables      V3P + V3PR, V3PF + V3PFR the index reviews' own per-trial rows (text or figures)
  ├─ trials      V3TS + V3TSR, V3TF + V3TFR, V3RB + V3RBR   newer trials: find, screen, read
  └─ report      reports/v3/<run>_<ingredient>.json and _summary.md
```

Model calls go through `bsproof/claude_adapter.py` only (the Claude subscription, no
metered key); everything that judges is deterministic code in `v3/`. A run goes into the
app only when the founder pins it in `vocab/v3/display.json` (`live.<ingredient>`) and
`python -m v3.export` regenerates `data/v3/grades/`.

## 2. Setup (once)

```bash
git clone https://github.com/IceFrosst/BS-PROOF.git && cd BS-PROOF
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Use `.venv/bin/python` for anything that touches the network: bare `python3` lacks
`httpx`, and a hook blocks it. Extraction needs a signed-in Claude Code CLI
(`claude auth status`). Green-OA lookups need `BSPROOF_CONTACT_EMAIL` (Unpaywall policy);
without it they raise rather than silently finding nothing.

### API keys (never in the repo)

Pipeline keys live in **`.env.pipeline`** at the repo root, which is gitignored
(`.env*`), or in environment variables of the same name (the environment wins).
Start from the committed template: `cp .env.pipeline.example .env.pipeline`.
`sources/http.secret()` reads them; a missing key turns its source off, it never
fails the run.

| Variable | Unlocks | Status |
|---|---|---|
| `ELSEVIER_API_KEY` | Elsevier full text (ScienceDirect, incl. AJCN and J Nutr): `sources/fulltext.fetch_elsevier_text`, the last text source tried, after PMC, listed copies and green OA | **Key valid, full text blocked.** 2026-11-03: the founder's personal key answers Scopus but the article API returns `AUTHENTICATION_ERROR` for every article, open access included |
| `CORE_API_KEY` | Repository full text across publishers (core.ac.uk): `sources/fulltext.fetch_core_text`, tried after Elsevier; exact-DOI matches only, broken-sign text refused; one search per 6 s (free-key rate limit) | **Working.** 2026-11-03, founder's personal key: full text for 8 of the 64 unreadable vitamin C studies, 3 refused for broken signs |
| `S2_API_KEY` | Semantic Scholar open-access links: `sources/fulltext.fetch_s2_text`, tried last; skips links already tried and PMC pages outside the open-access set; one request per 1.1 s | **Working.** 2026-11-03, founder's personal key: 27 creatine and 5 vitamin C RCTs readable through it |

Which sources
exist, which need an account and how many trials each could add:
`docs/PAPERS_APIs.md`.

**Handover (the company replaces the founder's personal keys):**

1. On <https://dev.elsevier.com>, sign in with the company's Elsevier account and
   create a key ("I want an API key"). Name the company as the user and the
   pipeline as the use.
2. Ask Elsevier to enable full-text (text and data mining) access for that key
   (developer portal support, or the company's Elsevier contact). Say it is for
   **commercial** use: Elsevier's default terms cover non-commercial research.
3. Put it in `.env.pipeline` on every machine that runs extractions
   (`ELSEVIER_API_KEY=...`), replacing the old value. Revoke the founder's
   personal key on the portal afterwards.
4. CORE: register at <https://core.ac.uk/services/api> with the company email,
   ask about their commercial licence (free keys are non-commercial), put the
   key in `.env.pipeline` as `CORE_API_KEY=...`.
5. Semantic Scholar: request a key at
   <https://www.semanticscholar.org/product/api#api-key-form> for the company,
   read its licence for commercial use, put it in `.env.pipeline` as `S2_API_KEY=...`.
6. Check it with the demo (`--demo`), which reads 3 reviews. A key that is still
   blocked prints
   `ELSEVIER: the key is valid but not enabled for full text` once.

Successful reads are cached as `out/http_cache/els_*.txt` and `core_*.txt` (keys are sent as
headers, so it never appears in a URL, a cache name or a log).

## 3. Run

```bash
# 1. deterministic gates (offline, seconds)
python3 -m pipeline.invariants
python3 -m v3.vocab                     # the signed rules; lists any open item

# 2. demo: census + 3 included reviews (newer trials: 10 screened, 3 read); no report.
#    Its calls are cached, so the full run reuses them.
.venv/bin/python -m v3_extract.run magnesium --demo

# 3. the run (founder: it calls Claude). --terms narrows discovery to named outcomes.
.venv/bin/python -m v3_extract.run magnesium
.venv/bin/python -m v3_extract.run omega_3 --terms triglyceride cardiovascular "blood pressure" depression mortality
```

**Demo before every big run** (founder, 2026-11-03). Start the full run only on a clean
verdict.

**Run extractions solo.** No agent teams, workflows or other heavy sessions on the same
subscription while one runs: a truncated extraction hides refusals and biases the result.

**Text.** Measured on vitamin C, 2026-11-03: Europe PMC serves no XML for PMC articles
outside the open-access subset (HTTP 500), and many listed publisher or repository copies
are login pages. The run
(`v3_extract.retrieve.text`) asks once and reads any XML failure (500, and since
2026-11-19 also 503 and timeouts, which the same records returned) as "no open XML"
only when Europe PMC flags the record `isOpenAccess = N`, then tries the free copies
and falls back to the abstract; a failure on any other record is retried and, if it
persists, listed in a `partial` report. PDFs set in a
typesetter symbol font that turns minus into "2" and plus into "þ" are refused
(`sources/fulltext._broken_signs`): a misread sign would pool as an effect of 20.

**Per-trial tables (M4 stage 2, docs/V3.md §12).** After the first grading pass, the
run sends each index review that has open full text with tables to V3P and V3PR. These
readers copy the review's own per-trial rows and risk-of-bias judgements. The run then
grades again. The calls are only for index reviews, so there are a few per ingredient. A
table counts only when both readers copied the same rows and the rows re-pool to the
review's printed estimate. The summary shows `RoB from` per grade (`weights`, `count` or
blank) and how many tables were read and used. A table call that still fails after the
retry rounds makes the report `partial`. Since 2026-11-20 V3P/V3PR (v3.1) read every
full-text index review and also copy its own GRADE risk-of-bias judgement (`RoB from:
review_grade`), and when the text gives no rows, V3PF/V3PFR read the review's forest plots
and risk-of-bias figure as images (2 calls per such review; 7 of the 9 current index
reviews; Frontiers figures come from the publisher at about 2.5× PMC's width). Since
2026-11-21 (switched off while `rules.json rob2.v3_reads_in_grades` is false, founder
2026-11-21: v3's RoB readers failed the gold set), for a usable table whose trials' RoB is not all known, the run reads RoB 2
(V3RB + V3RBR) for those trials, heaviest first, until the unknown weight cannot change
the risk-of-bias call (at most 12 per result; `RoB from: weight_bound`); the summary counts
these reads. V3P/V3PR v3.2 also read whether the review pooled final values or change scores.
`scripts/v3_gold_score.py` scores the trial readers against `tests/v3_gold/` from the model
cache only (it stops on an uncached call; run it after a run that read those trials).

**Newer trials (M4 stage 4, docs/V3.md §12).** Then the run searches Europe PMC for
randomised trials published after each outcome's index-review search date, screens them
(V3TS + V3TSR), reads the included ones (V3TF + V3TFR for per-arm numbers; on full text,
V3RB + V3RBR for the RoB 2 signalling questions) and grades again. Each node's grade shows
`Newer trials`: re-pooled with the review's own per-trial table, or "k not incorporated
(direction)" when the review prints no usable table; an `OVERRIDE` (a large low-risk trial
contradicting the review) sets status `human_review`. `--no-trials` skips the phase;
`--demo` screens 10 and reads 3. Expect about 2 screening calls per trial found and 4
reading calls per trial read (creatine found 30, vitamin D 360, dry run 2026-11-20).

The `fontTools is required to fully parse the encoding...` lines come from pypdf
reading PDF fonts; install `fonttools` (`requirements.txt`) to silence them. They
did not change the extracted text (measured on 6 PDFs).

The `fontTools is required to fully parse the encoding...` lines come from pypdf reading
PDF fonts; install `fonttools` (`requirements.txt`) to silence them. They did not change
the extracted text (measured on 6 PDFs).

### Environment switches

| Variable | Default | Effect |
|---|---|---|
| `SP_MODEL_A/B/C/R`, `SP_EFFORT_A/B/C/R` | `claude_adapter.TIER_MODEL` / `TIER_EFFORT` | Model and effort per tier (pinned full ids); R must differ from B |
| `SP_MAX_CONCURRENCY` | `40` | Parallel model calls |
| `SP_MAX_BUDGET_USD` | `0.50` | Per-call ceiling the CLI enforces; the review, table, figure and trial readers get at least $3 (`claude_adapter.AGENT_MAX_BUDGET_USD`) and a 600 s timeout instead of 180 s (`AGENT_TIMEOUT_S`) |
| `SP_QUOTA_WAIT_S` / `SP_QUOTA_MAX_WAIT_S` | 15 min / 24 h | Pause-and-probe on a usage limit |
| `SP_RETRY_WAIT_S` / `SP_RETRY_ROUNDS` | 5 min / 2 | Reviews whose text fetch or model call failed are read again after this pause; still failing, the report is written with status `partial` and the errors listed |
| `SP_NETWORK_WAIT_S` | 5 min | Pause and retry the same review when the model API cannot be reached (counts toward `SP_QUOTA_MAX_WAIT_S`) |
| `SP_LLM_CACHE` | `out/llm_cache.sqlite` | The model-answer cache |
| `SP_CLAUDE_BIN` | `claude` on PATH, then `~/.local/bin/claude` | The Claude CLI |

## 4. Interrupted runs

Every successful model call is cached as it returns (keyed by the agent's prompt version,
model, effort and payload) and every fetched paper is cached under `out/http_cache/`, so
**re-running the same command resumes for free**. A usage limit pauses and probes
(`SP_QUOTA_*`); past the wait budget the run stops and says so, with every finished call
cached. Long runs: start them from your own terminal (`... 2>&1 | tee out/run.log`).

Prompt versions are per agent (`claude_adapter.AGENT_PROMPT_VERSION`, over the
release-wide `PROMPT_VERSION`). Bumping one agent re-runs that agent's calls and whatever
its output feeds (downstream payloads carry it, so their keys change by content); bumping
`PROMPT_VERSION` (an edit to `prompts/_shared.md`) re-runs every agent.

## 5. Check a run, and replay it from the caches

```bash
# re-run from the caches only: no model call can happen; stops at the first "CACHE MISS".
# Use the original run's --as-of so the search windows match. Writes to out/replay/.
SP_RETRY_ROUNDS=0 PYTHONPATH=. .venv/bin/python scripts/v3_replay.py out/replay -- omega_3 --as-of 2026-12-14 --terms triglyceride

# score the trial readers against the hand-checked gold set, from the model cache only
.venv/bin/python scripts/v3_gold_score.py
```

A replay hits the cache only for the same prompt versions and payloads: a newly found free
full text, a prompt bump or a changed payload is a miss (measured 2026-12-13: a preprint
newly pinned at review 5 of the omega-3 run). Claude may run a replay (it makes no model
call); a miss means the founder runs it for real.

## 6. Reports

Each run writes `reports/v3/<run>_<ingredient>.json` and `_summary.md` (the summary table
per outcome and node). Runs are immutable: never edit one, write a new one. Reports stay
local until committed; a run pinned in `vocab/v3/display.json` must be committed with the
pin, or the export cannot be rebuilt (`python -m v3.export --check`, CI).

## 7. If something breaks

| Symptom | Fix |
|---|---|
| `ModuleNotFoundError: httpx` | You used bare `python3`; use `.venv/bin/python` |
| not signed in | `claude auth status`, then log in |
| `v3.vocab` red | An unsigned or moved rule; fix it before any extraction |
| "usage limit ... after N min of waiting" | Re-run the same command after it resets |
| report status `partial` | Some reviews still failed after the retry rounds; re-run the same command |
| Unpaywall error about a contact email | Set `BSPROOF_CONTACT_EMAIL` |
