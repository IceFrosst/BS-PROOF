# Project log

Dated change notes, newest first. This replaces the running `Current state`
diary that used to live in root `CLAUDE.md` (archived verbatim, with every entry
up to 2026-10-02, in `2026-10-02-claude-md-archive.md`; the older team change
log is `2026-08-handoff-changelog.md`).

Each entry: date, what changed, what was verified, and any handoff. Record
measurements here; keep `CLAUDE.md` to rules and a short current-state snapshot.

---

## 2026-12-22 — Omega-3 re-pinned to the founder's run 20261221_224503

The founder's full run under the umbrella refusal and the O7 MID: 828 reviews found (+5 retracted), 220
screened in and read (105 full text), 516 results kept, 50 newer trials read, no failed calls. Exactly
the offline re-grade's prediction: systolic blood pressure D → C incomplete (index
doi:10.1016/j.clnesp.2025.01.022, abstract only, replacing the umbrella review), triglycerides ? → D;
the other five grades unchanged. Pinned (`display.json live.omega_3`), exported, run committed with its
pin. The API examples, stale since the 2026-12-21 ruleset changes (vitest had not been run), were
regenerated: only their ruleset stamps changed. Python 317, vitest 354, typecheck, lint, knip, api:check
pass.

## 2026-12-21 — Umbrella reviews refused; three dose cases signed

Founder: "yes, accept them and make the umbrella fix". `v3.reviews.is_umbrella` refuses a review of
reviews by its title (invariant 6). Omega-3's cache-only replay misses at screening (828 reviews
found today vs 337); re-grading the run's stored reviews moves only systolic blood pressure, D → C
incomplete from an abstract-only omega-3-plus-exercise review. Live pin unchanged until a founder
re-run. `dose.loading_only`, `dose.arms`, `dose.basis_unstated` signed; ruleset → `3889efc062e42e69`,
export re-stamped only.

## 2026-12-21 — Dose gold set; an umbrella review in a live grade

`tests/v3_gold_dose/`: 230 trial doses from 9 of the 17 live index reviews, verbatim cells (268
found in our text), converted by `dose.units`. 8 reviews give no usable per-trial doses in our text
(abstract only, summary tables, no table, network or umbrella). Open under the signed rules:
loading-only trials (23), two dose arms (3), a dose column of unstated basis (39); per kg (16) is
unknown as signed. Found: omega-3's two live systolic blood pressure grades come from an umbrella
meta-analysis (doi:10.3389/fnut.2022.985451), against invariant 6; not yet fixed.

## 2026-12-21 — O10 doses signed

Founder signed O10 as written: six `dose.*` items in `vocab/v3/rules.json`; ruleset
`d9f4a9a51b17339f` → `5eb3872fb57fe7fe`, export re-stamped (grades unchanged). Next: dose gold set.

## 2026-12-21 — O10 doses drafted

`docs/DECISIONS.md` O10: where trial doses come from (two readers, the index review's
included-studies table), the trials' range (min/max, known when 80 % of participants' trials
have a dose), one unit per ingredient, the product's daily dose (serving × servings per day),
and the above-range flag. The below/above-range penalties were already signed (2026-11-09).

## 2026-12-21 — RoB 2 readers on the held-out set: 62 %, not passing

Founder ran deep research on 15 results from 14 trials outside the gold set (prompts
`tests/v3_gold_rob/PROMPT_3_heldout_*.md`) and the v3.2 readers on them. Reconciled 5/8 = 62 %
(coverage 8/15), V3RB 58 %, V3RBR 53 %; no low-vs-high error. Below the proposed 70 % (O9).
Domains 1, 2, 4, 5 at 83-100 % reconciled; domain 3 (missing data) 64 %. RoB stays out of grades.

## 2026-12-21 — RoB 2 v3.3 reverted to v3.2

Founder re-read with v3.3 (two sittings; the first stopped at the usage limit, 7 calls
missing). On the same 24 gold judgements v3.3 scored V3RB 59 %, V3RBR 40 %, reconciled 5/8;
v3.2 72 %, 60 %, 7/11. Prompt and version back to v3.2 (cache serves). Tuning on this set
stopped: differences this size on ~20 items are near noise; next is a held-out check.

## 2026-12-21 — RoB 2 readers v3.2 scored; v3.3

Founder re-read the 19 gold trials (`v3_gold_score.py --read-rob`). v3.2: V3RB 13/20 = 65 %,
V3RBR 12/22 = 55 %, reconciled 7/13 = 54 % (coverage 8 -> 13 of 26); was 36 / 36 / 38 %.
Remaining errors all too strict (high vs some concerns/low): v3.3 narrows 3.4 and 2.6;
BMJ SEM 2024's gold 3.3 rests on inference, marked contested. Tuned twice on the same set:
a pass must be confirmed on held-out trials.

## 2026-12-21 — RoB 2 gold set rebuilt from quoted research; V3RB/V3RBR v3.2

Branch `v3-upgrades` (from `main`, for the v3 upgrades). Founder ran Claude deep research
with prompts in `tests/v3_gold_rob/`: published expert judgements (one usable: D-Health falls,
RoB 2 Low, Octary 2023, checked) and an independent quoted RoB 2 assessment of all 27 results
(25 with full text). New gold = `v3.rob2` default trees on the quoted answers; 13 of 26
overall judgements changed (the first entries were too lenient on allocation, missing data and
analysis plans). Readers v3.1 against it: overall 36 % / 36 %, reconciled 3/8; domain 4 near
perfect, domains 2, 3 and 5 weak. Per question the errors are at 3.2-3.4, 5.1-5.3 and 1.2:
prompt `v3_rob2.md` v3.2 adds that guidance (both agents bumped). `scripts/v3_gold_score.py`
scores per domain, keeps `contested` apart, and `--read-rob` (founder) re-reads the gold trials
only. Also seen: V3TF numbers 316/379 = 83 % in today's cache (90 % on 2026-11-21), not yet
looked into. Checked: invariants, v3.vocab, pytest 314; no model call made by Claude.

## 2026-12-20 — the interface in Lithuanian and Catalan

Founder: "Make the translations to lithuanian and catalan" (the plan of 2026-12-06 had the
text come from the founder). Every key of `lib/ui/strings/en.ts` is now translated in `lt.ts`
(polite "jūs") and `ca.ts` (informal "tu"), How it works included; none is left
`UNTRANSLATED`. Drafted by Claude: a native speaker should review both before they are relied
on. Kept: data names in English (Lithuanian phrases avoid a case ending on them, e.g.
"vitamin D: trūkumas"; Catalan elides "de", "d'omega-3"); local number style inside the How it
works example only (the cards' numbers come from code). API text (flags, outcome names) stays
English, as before.

Tests: `tests/ui-lang.test.ts` now requires both files complete and checks the two data-name
phrasings; the browser tests find elements by their name in any of the three languages
(`anyLang` in `tests/e2e/fakes.ts`) and check that the menu and the tab title change text.

## 2026-12-20 — cleanup: evidence method v2 retired, docs one per topic

Founder: "clean the main branch ... get rid of redundant/useless code and sort out the
documentation"; options chosen: retire v2, remove the scan's model-written sections, one doc
per topic. Branch `cleanup`; everything before is tag `pre-cleanup-2026-12-20`.

- **Scan** (commit `f00f1de`): the evidence prior, compatibility, company profile, literature
  warnings and the Europe PMC census / queue are gone from `POST /api/scan` (no screen showed
  them; four model calls per photo scan). The label read is the app's only model call.
- **v2 retired:** `run_pipeline.py`, `bsproof/run/`, `workers.py`, `worker_payload.py`,
  `pipeline/` except `meta_effects.py`, `dedup.py`, `invariants.py` (selftest included),
  `sources/{clinicaltrials,oa,crossref}.py`, the S3-S8 prompts and schemas, the v2
  vocabularies, `reports/runs/`, `lib/analyze/grade-v2.ts`, the v2 scripts and 26 Python
  tests. Unused functions found by vulture removed from `sources/europepmc.py`,
  `sources/fulltext.py`, `bsproof/worker_quota.py` and the adapter. The v2 agents left
  `AGENTS` / `AGENT_PROMPT_VERSION`; the v3 agents' versions, so their cache keys, are
  unchanged. v3's dependency closure outside `v3/` was checked by an import walk first.
- **Moved, not deleted:** `docs/METHOD.md` → `docs/history/v2-method.md`; v2's open items,
  work list and decisions up to 2026-11-04 → `docs/history/v2-decisions.md`; the v2
  prompt-version history and its measurements (adapter comments) →
  `docs/history/v2-prompt-versions.md`.
- **New:** `scripts/v3_replay.py`, a cache-only v3 re-run that stops at the first call not in
  the cache (tested: creatine `--demo` replays until its first miss).
- **Docs:** CLAUDE.md rewritten for v3 (docs table, invariants 4, 6, 7, 9 restated as v3
  enforces them, grading screen, extraction, layout, commands, snapshot); `docs/PIPELINE.md`
  rewritten for v3; README, AGENTS, `vocab/README.md`, `reports/README.md`, the history index,
  `docs/V3.md` status, `docs/GRADING.md`, `docs/APP.md` and `docs/DECISIONS.md` (now v3 and
  the app only) updated. Signed `vocab/v3/` texts that cite "METHOD §N" are left as
  signed.
- **Tooling:** CI `selftest.yml` → `python.yml` (invariants, `v3.vocab`, `v3.export --check`,
  pytest, vulture as information); the constants hook and its watch list removed (every rule
  is now signed in `vocab/v3/`); the gates and prompt-version hooks watch `v3/`,
  `v3_extract/` and the v3 prompts; the venv hook guards `v3_extract.run` and `v3_replay.py`;
  helper agents `run-triage` and `paper-verifier` (v2 runs and eligibility) deleted.
- **Found:** the Python CI has failed since 2026-12-15: the omega-3 and vitamin C runs pinned
  in `vocab/v3/display.json` were never committed, so `v3.export --check` cannot rebuild the
  export in CI. Fixed the same day (founder): the two pinned runs are committed.

## 2026-12-20 — Live photo scans fail: the Supabase History migration was never run

- Founder's photo scan on the live site: Google sign-in **worked** (first real test), the
  label read and analysis completed, then `POST /api/scan` answered 500
  `scan_history_required_failed`: "Could not find the 'history_contract' column of
  'scan_runs' in the schema cache" (PGRST204). The live Supabase project is the old site's
  and never got the 2026-12-06 block of `docs/scan-history.sql`; production's
  `SCAN_HISTORY_REQUIRED=1` (from the old site) turns the failed save into an error answer.
- The photo was stored before the row failed: an orphan object
  `scan-images/c3d9100a-c586-4a3b-8c32-a806a3dd474d/` (may be deleted).
- **Handoff (partners, who hold the Supabase access):** run that block in the SQL editor,
  then `notify pgrst, 'reload schema';`. Steps and stopgap: `docs/APP.md` §6. No code change.

## 2026-12-15 — Vitamin C and omega-3 in the app

- Founder asked for the newly graded ingredients on the List. Pinned vitamin C
  `20261212_203420` and omega-3 `20261214_234426` (`display.json`); exports
  `data/v3/grades/vitamin_c.json`, `omega_3.json`; How it works says four ingredients.
- Omega-3 cache-only re-run under O7 stopped at review 117 of 200 (cache miss, a review's
  text changed), so the founder's pre-O7 run is pinned: triglycerides not gradable until
  the next run. Magnesium not shown (its full run predates the O4 groups; re-run needs new
  calls: `.venv/bin/python -m v3_extract.run magnesium`).
- Group names: vitamin C's children read "Children 0–17" (was "Adults 0–17"), and condition
  groups name the condition ("Adults 18+ · with high triglycerides"), so omega-3's five
  condition groups are no longer all "with a health condition".
- Live check after the 0c94f6e merge: production already had every sign-in value from the
  old site, so photo scans ask for a Google sign-in there; typed scans, the List and the
  waitlist answer; scans are stored. Google sign-in itself not yet tested by a person.

## 2026-12-15 — Photo scans stay open where sign-in is not set up; merge to main

- Founder: merge `ideas-for-later` to `main` before the Supabase and Google accounts exist
  (the partners hold the Vercel and Supabase passwords). Merged as-is, every photo scan on
  production would have answered 503 `sign_in_unavailable`. Now the gate (unset
  `SCAN_REQUIRE_SIGN_IN`) is on only when any of the five sign-in values is set; with none,
  photos need no sign-in and the app shows none (DECISIONS 2026-12-15). Tests: nothing set
  → photo 200, `photo_sign_in_required` false; one value set → 503; `=1` → 503. The
  `sign_in_unavailable` API example now sets `=1`.
- Unverified until the accounts exist: sign-in, History, the waitlist table and scan
  history against a real Supabase and Google project, and a real phone.

## 2026-12-15 — v3: omega-3 run; the triglyceride MID drafted (DECISIONS O7)

- Founder's omega-3 run `20261214_234426` (after the search-date fix): 337 reviews (2
  retracted dropped), 200 read (95 full text), 505 results kept; 50 newer trials read.
  Mortality F (general, cardiovascular disease; RR about 0.97, same index review for both,
  health not stated); cardiovascular events D (trivial, RR about 0.95; 0.92 in
  cardiovascular disease); systolic BP D (hypertensive −2.7 mmHg, low; normotensive −0.8
  mmHg); depression F (SMD −0.01; 3 newer trials not incorporated, direction benefit);
  triglycerides ? in both groups. All incomplete (no table used, no RoB 2 read).
- O7 drafted: `mids.json triglycerides` 0.6 mmol/L (Marston 2019 anchor, as blood
  pressure's 5 mmHg) with mg/dL ÷ 88.57; `v3.reviews.to_mid_unit` converts only a unit the
  signed MID lists (dormant until signed). Offline re-grade with O7 signed: both
  triglyceride groups ? → D (trivial); the large falls in high-triglyceride reviews are
  refused by the AMSTAR 2 gate. Gates: pytest 581, invariants, selftest, export check.
- O7 signed by the founder the same day: ruleset `f0627df85912a547` → `d9f4a9a51b17339f`;
  export and API examples changed only in the stamp.

## 2026-12-13 — v3: a search date with a day the month lacks no longer stops a run

- The founder's omega-3 run stopped at 04:22 reading doi:10.3389/fnut.2025.1524830 (fish oil
  and MASLD), whose search ran "up to September 31, 2024": `v3.reviews.search_date` built
  `date(2024, 9, 31)` and raised. A day the month does not have now counts as the month alone
  (its last day, 2024-09-30), as "until September 2024" already did. Reproduced and checked by
  cache-only replay (0 model calls); tests added. The screening and the reviews read before
  the stop are cached; a re-run calls the model again only for reviews whose text changed.
  Measured on the second replay: doi:10.1016/j.numecd.2026.104765, read as abstract only by
  the founder's run, this time found a free full text (a preprint copy, now pinned),
  the 2026-11-23 effect, so it and its re-reads are new calls.

## 2026-12-12 — v3: O6 signed (omega-3)

- Founder signed O6. Signed: `cardiovascular_events`, `triglycerides`, `forms.json omega_3`;
  `blood_pressure_systolic`, `mortality_all_cause`, `depressive_symptoms` re-signed with
  omega_3 added; `starter_nodes` re-signed with the 7 omega-3 groups; both proposal items
  removed. Open: `mids.json triglycerides` (with `sleep_onset`, `common_cold_duration`).
- Ruleset `772991a8880b1781` → `f0627df85912a547`; export and API examples changed only in the stamp.
- Vitamin C re-run from cache with O4/O5 signed: `20261212_203420` (0 model calls; 3
  retracted dropped; incidence F, duration C for adults and children, all from one abstract,
  incomplete). Magnesium re-run from cache stopped at the per-trial table reads (new calls):
  the founder's run.

## 2026-12-12 — v3: omega-3 drafted (DECISIONS O6)

- Drafted, unsigned: `outcomes.json cardiovascular_events`, `triglycerides`,
  `omega_3_shared_outcomes_proposed` (BP, mortality, depression gain omega_3 on signing);
  `mids.json triglycerides` (open, no sourced value); `forms.json omega_3`; `nodes.json
  starter_nodes_proposed.omega_3` (7 groups).
- Built: `v3_extract/retrieve.TITLE_SYNONYMS` (omega-3 title names). Measured (Europe PMC,
  reviews): 662 → 874; with terms triglyceride, cardiovascular, blood pressure, depression,
  mortality: 366. Test in `test_v3_reviews.py`.

## 2026-12-12 — v3: O4 and O5 signed (magnesium groups, vitamin C setup, the age edge rule)

- Founder signed O4 and O5 (Claude's recommendation). `starter_nodes` re-signed with the
  magnesium per-outcome groups and the vitamin C groups (the proposal item removed);
  `common_cold_incidence`, `common_cold_duration`, `forms.json vitamin_c` and
  `nodes.json age_edge` signed. Built: `v3.nodes.age_match` reads `age_edge` (fails closed).
  The scaffold test now allows `condition_terms` / `condition_not` on disease groups.
- Ruleset `3d35a26175563b26` → `772991a8880b1781`; the export and the API examples changed
  only in that stamp. Still open: `mids.json sleep_onset`, `common_cold_duration`.
- Gates: pytest 580, vitest 410, typecheck, invariants, selftest, export check.

## 2026-12-12 — v3: retracted papers are never read; ages verified bound by bound, months read (DECISIONS O5 drafted)

- Retractions (`v3_extract/retrieve.is_retracted`): Europe PMC types "Retracted Publication",
  "Retraction of Publication", "Retraction Notice", or a title starting "Retracted:" /
  "Retraction:", drop a review (and a newer trial) before screening; listed in the run as
  `retracted_not_read`, counted in `census.retracted`, shown in the summary. Trigger: vitamin
  C run `20261212_150640` read two retracted meta-analyses (doi:10.1155/2018/1837634 and
  doi:10.1007/s00228-018-2601-7, the children's review its only letters came from).
- Ages (`v3/reviews.check_age`): each printed bound is verified on its own (a misread bound
  is wiped alone, the others kept); a quote printing months verifies the years they equal
  ('3 months' = 0.25), and a number printed as months never verifies the same number of years.
- Cache-only replays (a guard blocked any uncached call; 0 calls; output in the scratchpad,
  not `reports/`): creatine 20261123_035741 — 14 of 14 grades unchanged, 4 off-topic
  retracted records now dropped; vitamin D 20261123_053157 (reviews, graded with the pinned
  trial records) — 27 of 27 unchanged, but the live run had read a retracted review
  (doi:10.3390/ph16010130, Argano, COVID outcomes; no grade used it). Vitamin C with O4 in a
  scratch vocabulary: 3 retracted dropped; incidence F (RR 0.94 [0.87, 1.01]) and duration C
  (SMD −0.36), both from one abstract (doi:10.2174/2772432817666211230100723) with age and
  health unstated, so one estimate grades adults and children alike.
- Drafted O5 (`nodes.json age_edge`, proposal): a range meeting a group only at its boundary
  year is disjoint. Measured: changes 0 creatine and 0 vitamin D grades.

## 2026-12-12 — v3: a MID written as text no longer crashes the grader

- Magnesium run `20261212_134553` and vitamin C run `20261212_150640` ran before O4 was
  signed: magnesium graded blood pressure only (hypertensive C, normotensive and older F,
  hypomagnesaemic ?); vitamin C stopped at "Grading blocked" (unsigned outcomes), as designed.
- Re-graded offline with O4 applied to a scratch copy of `vocab/v3/`: the cramp groups crashed
  the grader. `mids.json muscle_cramps` is a sentence, and a "cramps per week" mean difference
  (unit None, like the MID's) reached the natural scale and was divided. `reviews._grade_input`
  and `magnitude.scale_for` now need a numeric MID; a text MID refuses the measure ("mean
  difference without a signed natural-unit MID"). Test in `test_v3_reviews.py`.
- With O4 and the fix, those runs give no new magnesium letter (sleep: MID open; adult cramps:
  only a D1-refused subgroup; pregnancy cramps: OR 0.47 [0.14, 1.52], uncertain; migraine:
  no result with a CI). Vitamin C: duration D, incidence ?, but both from a children's review
  that also graded adults (age wiped), and a retracted review was read. Fixes follow.

## 2026-12-12 — v3: magnesium groups per outcome and the vitamin C setup, drafted (DECISIONS O4)

- Magnesium run `20261212_035933` (after the minus fix): 50 results kept, 19 refused (was
  48 / 24). Blood pressure as before except "low in magnesium", now no grade (a borrowed
  null is never shown). Sleep read correctly (−17.36 min) but refused by every group: the
  population is older adults with insomnia, and magnesium had only blood pressure groups.
- Drafted, unsigned (`proposal` / `open`; grading unaffected): `nodes.json
  starter_nodes_proposed` (magnesium per outcome; vitamin C adults, children),
  `outcomes.json common_cold_incidence` / `common_cold_duration`, `forms.json vitamin_c`,
  `mids.json common_cold_duration` (open: no sourced value).
- Built: `v3/nodes.py same_condition` (a group may name its condition by words; both
  readers' wordings must match; exact conditions unchanged) and `merge_population` keeps
  both wordings in `conditions`. Tests in `test_v3_grader.py` and `test_v3_reviews.py`;
  sodium added to the molar-mass test's atomic table.

## 2026-12-12 — v3: the spaced minus sign, and no grade from a disputed population (magnesium run)

- First magnesium run `20261212_020216` (founder): 476 reviews found, 25 read (11 full
  text), 48 results kept, 24 refused. Blood pressure graded (hypertensive C, low magnesium
  A, normotensive and older F); sleep, cramps and migraine no grade. Not pinned for the app.
- **Bug fixed** (`v3/reviews.py _number_in`): a true minus sign (U+2212) set apart from its
  number by a space ("− 17.36 min (95% CI: − 27.27 to − 7.44)", BMC typesetting) was read
  as positive, so correct quotes were refused. A spaced en dash or hyphen after a word stays
  punctuation. Measured on the stored runs, refused results that now pass the number check:
  magnesium 5 (the sleep onset result, −17.36 min, the golden's numbers; 2 blood pressure),
  vitamin D `20261123_053157` 21 (3 reviews, mostly doi:10.1038/s41598-020-71271-9),
  creatine `20261123_035741` none. They enter a grade only on a re-run (the live vitamin D
  grades may change then).
- **Rule changed** (founder, DECISIONS 2026-12-12): `nodes.json match_rules.disputed_axis`
  re-signed: a result whose defining trait the readers dispute gives that group no grade
  (was: an incomplete grade with a letter). Trigger: magnesium "low in magnesium" A came
  from a magnesium chloride subgroup. The live creatine and vitamin D runs had no such
  grade; `data/v3/grades/` and `docs/api/examples/` regenerated, only the ruleset stamp
  changed (`cfb7246d4d527205` → `3d35a26175563b26`); `tests/test_v3_export.py` now compares
  a pinned record without its stamp.
- Tests: `tests/test_v3_reviews.py` (spaced minus, ranges, dash after a word; no grade from
  a disputed trait, another review still grades the group).

## 2026-12-06 — UI checkpoint 7: the language switch EN / LT / CA (branch `ideas-for-later`)

- From `docs/ui/UPDATES-07.md` and the founder-approved plan. The switch in the menu (above
  Light/Dark) and the PC header (left of the theme toggle); "EN/LT/CA" as the brief writes it
  (the design files print "En"). Detail: `docs/APP.md` §1 "Checkpoint 7".
- Strings: `lib/ui/strings.ts` → `lib/ui/strings/en.ts`; `lt.ts` and `ca.ts` generated with
  every key `UNTRANSLATED` (English beside each as a comment); no text written by us. 25 files
  read text through `useStrings()`; the Grades and History helpers take it as a parameter.
  BSProof and the partner logo moved to `lib/ui/brand.ts`; storage helper shared with the
  opening screen (`lib/ui/storage.ts`).
- First visit: stored choice > `?lang=` (stored) > first of en/lt/ca in the browser's list >
  en; localStorage `bsproof.lang`, never sent. Dates per language (en as designed; lt/ca from
  Intl). Google's button gets `locale`. API text marked `lang="en"`; the list of English-only
  API fields and the recommended backend change are in `docs/API.md` "Language" (not decided).
- Long text: the check (test-side text 40% longer + Android's 200% font table at 320 px) found
  real problems, fixed by letting components grow: the menu's theme buttons (fixed 44 px), the
  PC header and its buttons (fixed heights), the PC card (fixed 440 px beside the copy), the
  sign-in sheet squeezing its buttons, and long words (`overflow-wrap: break-word`). At the
  design's sizes nothing moved (screenshots compared). All font sizes are px, so a desktop
  browser's text-size setting has no effect (Android's applies): a possible rem move is the
  founder's call.
- Verified: typecheck, lint, knip, `api:check` (12 fresh), vitest 410 (30 files), build with
  the fake public values, Playwright 347 passed / 13 skipped on 3100. Screenshots: the menu in
  light and dark and the PC header in all three languages; 320 px and 1024 px stressed.
- Not verified: real Lithuanian/Catalan text (not provided yet), a real Android phone's font
  scaling, Google's real button in lt/ca.

## 2026-12-06 — UI checkpoint 6: Google sign-in, the account menu, History (branch `ideas-for-later`)

- From `docs/ui/UPDATES-06.md` and the founder's answers (2026-12-06): Google's own 40 px
  button; "cancelled" = focus back with no answer; sign-in that can't be checked → the paused
  screen; History loads more by itself; a past scan that won't open: 401 session ended, 404
  leaves the list, else failed; entries name ingredients; a List search whose session ended
  shows Grades with the note, then signs out. Detail: `docs/APP.md` §1 "Checkpoint 6".
- Backend change (founder point 1): a signed-in **error** scan is recorded without its owner
  and without its photo (image status `not_kept`), so all that is kept under a person is in
  their History. `docs/scan-history.sql`'s 2026-12-06 block widens the `image_status` check
  (**the founder runs it**). Schemas regenerated (`not_kept` in `persistence`).
- New: `lib/auth/browser.ts` + `google.ts` (`@supabase/supabase-js` 2.120.0, browser only;
  `npm audit --omit=dev`: 0), `SignIn`, `SignInSheet`, `AccountDrawer`, `HistoryPanel`,
  `PastScan` (with the delete dialog), `useOverlay`, `useAuth`, `lib/ui/account.ts`,
  `history.ts`; the header's profile button is live; `--danger` tokens.
- Found while checking screenshots: focusing History's back arrow while the panel slid in
  scrolled the drawer sideways (`scrollLeft` 182 mid-slide); overlays now focus with
  `preventScroll`.
- Verified: typecheck, lint, knip, `api:check` (12 fresh), vitest 356 (29 files), invariants,
  build with fake public values (also added to CI), Playwright 275 passed / 9 skipped on
  3100 (33 new tests per project, axe in both themes). Screenshots of every new screen at
  360/390/412 px and in the 390 px column at 1280 px, light and dark, reduced motion on and off.
- Not verified: a real Google sign-in or Supabase project, a real phone. Known limits: Escape
  inside Google's iframe is not seen; "cancelled" is a heuristic; an entry being opened has no
  busy look (undesigned); the waiting list dialog keeps its own focus code.

## 2026-12-06 — Backend: sign-in before a photo scan, and a personal History (branch `ideas-for-later`)

- Founder decisions: only the photo scan needs a Google sign-in; the List stays open; anyone
  can sign in; History is personal; a scan can be deleted. Built from the approved plan,
  porting the old main's reviewed `server-auth.ts`, `reader.ts` and `analysis-keys.ts` (tag
  `main-final-2026-10-06`), trimmed. The screens wait for Claude Design.
- `POST /api/scan`:
  - photo: verified sign-in before the body is read or any model is called; 401
    `sign_in_required`, 503 `sign_in_unavailable` (fail closed); `SCAN_REQUIRE_SIGN_IN=0`
    turns it off; `GET /api/scan` reports `photo_sign_in_required`;
  - typed: never refused for sign-in;
  - every answer carries `history {saved, reason?}`;
  - a signed-in run is written with `user_id`, `user_email`, and `history_contract` when it
    showed Grades; `scan_users` is upserted.
- New `GET /api/history`, `GET`/`DELETE /api/history/<id>` (owner filter in every query, the
  old app's rows never listed, a uniform 404, a 5-minute photo link, photo deleted first).
- Removed `POST /api/scan/claim`, `lib/auth/claim.ts`, its types, example and test.
- `vercel.json` `Referrer-Policy` `no-referrer` -> `strict-origin` (Google's button needs the
  origin). `.env.example`, `docs/scan-history.sql` (a dated block: `history_contract` and an
  index; **the founder runs it**), `docs/APP.md` §6-7, `docs/API.md`, `DECISIONS.md`.
- Tests: a fake Supabase (`tests/fixtures/supabase-fake.ts`) that applies the app's filters;
  `tests/history.test.ts` (18) and `tests/scan-sign-in.test.ts` (17); the contract test has
  7 new examples. Removing the owner filter or the History filter makes tests fail (checked).
- **Before merging to `main`:** the photo gate would stop every photo scan in production
  until the sign-in screens exist and the Google/Supabase/Vercel setup is done. Not verified
  against a real Supabase project or a real Google sign-in.

## 2026-12-06 — UI checkpoint 5: the waiting list (branch `ideas-for-later`)

- From `docs/ui/UPDATES-05.md` and 45 design files (they replace checkpoint 4's 25). The
  founder approved the plan with these decisions:
  - PC starts at **1024 px** (at 900, large phones held sideways would get the PC page);
  - no opening screen on PC (the first-visit flag is left unset);
  - the pop-up focuses its title, not the field;
  - on PC, leaving Grades for the page drops the result;
  - the hero copy stays as designed for now.
- Flagged, not changed:
  - "Early access" and "hear when it opens to more people" while anyone can scan;
  - "Every grade comes from published systematic reviews", although newer trials can be
    re-pooled (GRADING step 8);
  - the design's sample error messages differ from the API's (the API's are shown);
  - the 8 messages are English-only in the backend, so Lithuanian will need the API to send
    a code (a backend change, not decided).
- Not in the design, decided in the approved plan:
  - a join unanswered after 20 s counts as "failed" (`JOIN_TIMEOUT_MS`; the same limit for
    the availability check);
  - `bad_request` and any unexpected answer show "failed";
  - while availability is unknown, the PC card is an empty frame;
  - below the breakpoint, on screens wider than 560 px, the pop-up is at most 480 px wide.
- `desktop-chromium` e2e now runs at 1000 px (just under PC), so the earlier specs keep
  testing the phone screens.
- Verified:
  - typecheck, lint, vitest 301, `api:check`, knip, invariants, build;
  - Playwright 210 passed, 8 skipped (the PC tests on the phone project), on 3100;
  - screenshots: 360/390/412 px phones and 1024/1280/1440/1920 px PC, both themes, reduced
    motion on and off.

## 2026-12-06 — `main` replaced by the new line, deployed

- Founder: "let's push". Pushed tag `main-final-2026-10-06` (`4dcc2f0`), then
  `new-frontend:main` as a fast-forward `4dcc2f0..2e19c83` (no force-push). Vercel: success.
- Production checks (GET only, no model call): `/`, `/api/scan/`, `/api/graded/` all 200;
  `/api/graded/` lists creatine and vitamin D (`v3_draft`); `/api/scan/` reports
  `analyzer_available: true`, so the label-read key is set; `/scan/` 404 (old route gone);
  noindex header present.
- Not checked: a real photo or typed scan in production (it calls the model; the founder runs
  those), Vercel's environment variables, and whether the research worker on a teammate's
  PC was stopped.

## 2026-12-06 — Security update before replacing `main`: next 16.5.0

- `npm audit` lists critical advisories for **next 16.0.0–16.4.4**, two of them
  unauthenticated remote code execution (image optimisation with SVG; `use cache` with typed
  arrays). That range includes ours (16.3.0) and **production's (16.3.8)**. Updated:
  - `next` and `eslint-config-next` to 16.5.0, the version npm names as the fix;
  - `ajv` to 8.20.0 (a ReDoS);
  - in the lockfile, `fast-uri` to 3.1.9 and `source-map-js` to 1.3.0.
- `npm audit --omit=dev`: 0 vulnerabilities. Dev-only tools (vitest/vite, glob, js-yaml,
  cross-spawn, undici, zod via knip, …) still have advisories. They are never deployed, and
  `npm audit fix` crashes on this lockfile (npm "edgesOut" error), so they are left for a
  separate lockfile refresh.
- Verified on 16.5.0: `npm ci`, typecheck, lint, vitest 290, `api:check`, knip, invariants,
  build, Playwright 160/160 (offline server on 3100).

## 2026-12-06 — Replacing `main` with the new line: feature decisions (`main-features.md`)

- Founder: `main` is reset to `new-frontend`, not merged; the backend does not matter (it is
  redesigned next); deleting code is not deleting ideas. Method (plan approved): tag the old
  main `main-final-2026-10-06` (`4dcc2f0`), record it with `git merge -s ours`, so `main`
  fast-forwards with no force-push; bring `next` to at least main's 16.3.8; push only on the
  founder's word (a push deploys).
- The 21 main-only features were decided one by one (`docs/history/main-features.md`).
  - **Kept as ideas:** the landing/waitlist page, Google sign-in, History, EN/LT, a v3 run
    viewer, the PWA, cropping to the guide.
  - **Dropped entirely:** live research.
  - **Redesign input:** four backend fixes.
  - **Dropped:** the rest, including Ignas's logo (the Claude Design mark is the brand).
  - **The production database is left untouched.**

## 2026-12-03 — UI checkpoint 4: app-opening screen, How it works (`docs/ui/UPDATES-04.md`)

- First visit only: the opening screen (at least 2.4 s and until the fonts are ready, no
  camera request, reduced motion = still), remembered as `bsproof.seen_intro` in
  localStorage, else sessionStorage, else memory. How it works from the menu (highlighted
  there; from Grades or an error it leaves the flow as "Back to scan"), the design's
  wording verbatim in `strings.how`.
- Founder 2026-12-03 (plan approved as written): the "graded today" line, the worked
  example and the creatine HCl example stay static, guarded by `tests/ui-how.test.ts`
  against the export and `gradedCatalog()`; the grid is guarded against the signed matrix
  (a mutation check confirmed the test fails). The partner logo is one file,
  `public/partner-logo.png` (renamed from `lithuaniabio.png`), with its alt text in
  `strings.partner`; its pixel size is no longer hard-coded.
- **Reported, not changed (founder's call):** the design's "? with no letter … too
  uncertain" does not fit today's data: all three complete "?" records are null or trivial
  results borrowed from another population (`rules.json magnitude.borrowed_negative`), a
  reason the card does not show (it is in `record_flags`). Also flagged: "mostly low risk of
  bias" (29 % of trials high risk, the rest not known to be low), "figures we cannot read
  reliably", "population than yours". The list of every "At most X" is in the plan of
  this checkpoint (UPDATES-04 §4).
- Verified: typecheck, lint, vitest 290, `api:check`, build, Playwright 160/160 (desktop
  and Pixel 7, offline server on 3100), screenshots in both themes at 360/390/430 with
  reduced motion on and off. Not verified on a real phone.

## 2026-12-03 — `docs/GRADING.md`: how a grade is made (founder request)

- A plain-language explainer of evidence method v3 as the app serves it: the offline run,
  the size categories, GRADE certainty, the letter table, complete vs incomplete and each
  card, two worked examples from the live exports, what it lacks, next steps. It points at
  `vocab/v3/` and `docs/V3.md` for the rules and adds none.
- **Found while writing:** the cautious letter is the grade with every unassessed domain
  counted against it, i.e. the low end, but the flag text (`v3/readiness.py`) and the card
  say "at most X" (creatine lean mass, men who train: stored A, card "At most C"). Flagged
  for the founder; not changed (backend text).

## 2026-12-02 — UI checkpoint 3: gallery, error screens, camera denied, List states (`docs/ui/UPDATES-03.md`)

- Scan: a gallery button (same flow as a camera photo, enabled when the camera is
  refused); camera refused or missing replaces the preview with a message ("Allow camera",
  "Choose from the list"). Founder 2026-12-02: a refusal without a prompt adds how to
  unblock the camera in the site settings; the camera restarts by itself when allowed;
  no camera at all hides "Allow camera".
- Six error screens replace checkpoint 2's hint-pill messages; which answer shows which
  is `lib/ui/scan-answer.ts`. Founder additions: typed 503 → generic (the kill switch
  blocks typed scans too); any 413 on a photo → photo rejected; Back on an error screen =
  "Back to scan". "Try again" resends the same photo or selection through Grading.
- **Vercel's 4.5 MB request limit** (found while planning; Vercel docs, "Functions
  limitations"): the route's 12 MB is unreachable in production. Every photo is now shrunk
  on the device to at most 4 MB (longest side 3072 px, JPEG 0.85, then smaller steps);
  documented in `docs/API.md`. Read quality at 3072 px not measured.
- **Backend redesign item:** `label_unreadable` is also the answer when the label model
  call fails, so the "We couldn't read the label" screen can blame a good photo; a
  distinct status needs a backend change.
- List: loading skeletons, failed ("Try again"), empty ("Scan a label").
- `playwright.config.ts`: `PLAYWRIGHT_PORT` (port 3000 was held by a server with the
  real key; tests must not run against it).
- Verified: vitest, typecheck, lint, knip, api:check, build, Playwright (offline server,
  desktop and Pixel 7); screenshots of every state in both themes at 360, 390 and 430 px.
  Not verified: a real phone (gallery picker, permission flows, HEIC handling).

## 2026-12-02 — Grades: cards best first (founder)

- Each card pile is sorted best first (`lib/ui/grades.ts` `cardRank`): letters A to F,
  then "At most X" (best bound first), "May be too uncertain", "No letter for this group",
  "No usable review", "Not graded", "Waiting for review"; ties keep the API's order.
  `docs/APP.md` §1 updated.
- Verified: vitest 233, typecheck, lint, knip, build, Playwright 64/64 (offline server).

## 2026-12-02 — UI checkpoint 2, frontend: Grading and Grades (`docs/ui/UPDATES-02.md`)

- The flow Scan or List → Grading (at least 2 s) → Grades → "Scan another supplement"
  (`docs/APP.md` §1). Photo: a JPEG at the camera's resolution, multipart; List: a typed
  scan without a dose. Scan no longer says "Photo taken", the List no longer "Searching…".
- Grades: about the photo or selection, the product-grade placeholder, the draft banner
  from the API's method flags, one section per `ingredients[]` entry with a card pile or
  the "Not graded yet" notice. Founder answers to §7: Back = "Scan another supplement";
  refresh starts on Scan; no deep link; `queue` not shown; errors are a hint-pill message
  until checkpoint 3's screens. Decided here, under the brief: the pile takes the height of
  its tallest card (min 424 px); a tap during a slide finishes it and starts the next (the
  design's script drops it); a `complete` record whose letter is "?" (very low certainty,
  or a result from another group) shows a dashed "?" headed "No letter for this group",
  with its numbers (`docs/API.md` "Reading a record" now lists that state).
- Verified: typecheck, lint, vitest, `api:check`, knip, build, Playwright (checkpoints 1
  and 2, desktop and Pixel 7 Chromium), and screenshots in both themes at 360, 390 and 430
  px, compared with the design markup by eye. The test server ran with a dummy key and the
  model URL on a closed local port, so no test reached a model. **Not verified:** a real
  phone, and a real photo read (`label-v1.4`); both are the founder's.

## 2026-12-02 — UI checkpoint 2, backend: one answer per ingredient (`docs/ui/UPDATES-02.md` §3)

- Founder handoff committed (`docs/ui/UPDATES-02.md`, eight design files replacing the
  four of checkpoint 1). Founder answers to the plan: an additive `ingredients[]`; per-active
  vocabulary ids from the label read (`label-v1.4`) rather than alias matching in code; the
  serving size and servings per container read too; cards show the review's printed effect
  (`effect_as_printed`), not the benefit-positive log ratio; outcome names from
  `vocab/v3/outcomes.json`; no flag to skip the model-written sections for now (revisit
  after phone tests).
- `ScanAnalysis.ingredients[]` (`IngredientResult`, `ingredientResults` in
  `lib/analyze/scan.ts`): one entry per active, each with its own status (`graded_draft`
  only under the `GET /api/graded` rule) and `evidence_v3`; the main active is
  `primary: true` and agrees with the top-level fields. `evidence_v3.outcomes[].outcome_label`
  added. No field removed or renamed, so `schema_version` stays `ScanAnalysisV1`. The
  `form_graded` flag proposed in the plan was dropped: it always equalled
  `status === "graded_draft"`.
- `prompts/label.md` → `label-v1.4` (`LABEL_PROMPT_VERSION`): each active gets
  `ingredient_vocab_id` / `form_vocab_id`; `serving_size_as_printed` and
  `servings_per_container` added (`schemas/label.json`). The `prompt_version.sh` hook now
  accepts a `LABEL_PROMPT_VERSION` bump for `label.md` (it only knew the Python constants).
- Verified: unit tests (`tests/scan-ingredients.test.ts`: a label with graded, ungraded and
  unsupported actives, a second graded ingredient, an unstated form, creatine HCl, invented
  ids, a missing main active, duplicates, an unsupported main active, typed scans), new
  example `photo-two-ingredients.json`, `api:check`. **Not verified:** `label-v1.4` on a real
  photo (needs the model key; the founder's phone test is the first real read).

## 2026-12-01 — UI checkpoint 1: Scan and List (`docs/ui/UPDATES-01.md`)

- Founder handoff committed as `docs/ui/` (brief, four design files, two logos). Founder
  answers: §2's rule as written (list every graded form, citrate/malate/nitrate included);
  real catalog labels; light by default with no saved preference; both screens on `/`,
  switched in place; profile and How it works stay placeholders.
- Backend: `GET /api/graded` (`GradedCatalog`, `lib/analyze/graded.ts`), derived from the
  committed export; lists creatine monohydrate, anhydrous, citrate, malate, nitrate and
  vitamin D3, D2 (not HCl, buffered, ethyl ester, calcifediol, unspecified). Schema, example
  `get-graded.json`, unit tests (`tests/graded.test.ts`), API.md.
- Frontend: `components/` (shell, header, menu, Scan with the live camera, List with two
  custom pickers), tokens in `app/globals.css`, text in `lib/ui/strings.ts`, Manrope via
  `next/font`. The shutter captures but sends and keeps nothing; search only says
  "Searching…".
- Verified: typecheck, lint, vitest 197, `api:check` (10 schemas), knip, build, Playwright
  28/28 (both screens, every hint state, menu, theme, axe in both themes, no `/api/scan` call,
  no overlap at four phone sizes), and screenshots compared with the design files by eye.
  Not verified: a real phone camera (HTTPS or `adb reverse` needed; the founder tests).

## 2026-11-30 — the API contract (`docs/API.md`)

- `lib/api/contract.ts`: every request and response of `/api/scan`, `/api/scan/claim` and
  `/api/waitlist` as named types; the routes declare them (`NextResponse.json<Type>`). Scan
  statuses narrowed from `string` to `ScanStatus`. No behaviour change, except that a
  `manual_input_invalid` refusal always carries an `error` sentence.
- `schemas/api/*.json` generated from the types (devDependency `ts-json-schema-generator`
  2.9.0, installed by the founder; `npm run api:schemas` / `api:check`), with unknown fields
  rejected.
- `tests/api-contract.test.ts`: 18 cases through the real route handlers (only the model,
  label read and network faked; shared fakes moved to `tests/fixtures/scan-fakes.ts`), each
  validated against its schema and pinned to `docs/api/examples/<case>.json`. Mutation checks:
  a renamed type field makes `api:check` stale; an extra route field and a wrong type fail the
  test.
- `docs/API.md`: routes, HTTP codes, every block of a scan answer, the draft-grade record and its
  states, and the display rules (moved from APP §11, which now points there).

## 2026-11-30 — frontend scrapped to a bare page (branch `new-frontend`)

- Founder: redesign the whole frontend in Claude Design, scrap everything that exists, start
  from a bare page and bring features back one at a time when asked; define frontend vs
  backend; backend stays working ("needs redesign"). Branch `new-frontend` from `v3` @ e24b31a
  ("New Frontend" requested; git names cannot hold spaces). `integration` dropped as a base.
- Deleted (recover with `git show e24b31a:<path>`): `app/scan/`, `app/methodology/`,
  `app/not-found.tsx`, `app/manifest.ts`, `app/globals.css`, `app/styles/*`, all of
  `components/`, `lib/camera/`, `lib/auth/supabase-browser.ts` and `use-supabase-session.ts`,
  `public/` except the favicon, `scripts/design_shots.mjs` and `write_scan_mark.mjs`, the UI
  tests (scan-result-state, scan-search, scan-mlm-warning, scan-signin,
  literature-warnings-render, camera-capture, pwa, scan-client-boundary, the grade-card block of
  grade-v3, the scan-mark test) and both e2e specs; `@supabase/supabase-js` (only the browser
  client used it); the unused `ManualScanInput` type.
- Kept (backend): `app/api/*`, `lib/analyze/*`, `lib/scan-history/`, `lib/auth/claim.ts`,
  `lib/waitlist/`, all Python. New: bare `app/layout.tsx` + `app/page.tsx`,
  `tests/e2e/bare.spec.ts` (renders, axe clean). `docs/APP.md` rewritten as API + bare
  frontend; its §11 is now the display rules every rebuilt screen must keep.
- Route tests made offline: three `POST /api/scan` tests reached the real Europe PMC and timed
  out at 5 s in most full runs (measured today); they now stub `fetch` like the other scan tests.

## 2026-11-23 — v3 wired into /scan as a draft (M7-lite); product-form re-grade; readiness flags; export

- Founder: wire v3 into the frontend now, structurally sound with flagged issues; incomplete
  grades show "?" with a cautious letter; minimum before wiring.
- Built (V3 §13, APP §4): grade inputs stored per run grade (`NodeGrade.inputs`, exact
  round-trip on every graded record of both runs); `v3/product.py` (`rules.json
  product.form_match`, Claude per founder rule); `v3/readiness.py` (method and grade flags);
  `vocab/v3/display.json` (policy, live pins, watch list; outside the ruleset hash);
  `v3/export.py` -> `data/v3/grades/` (schema `schemas/v3_grades_export.json`, `--check` gate);
  app: `lib/analyze/grade-v3.ts` (lookup only), scan status `graded_draft`, `<DraftMethodNotice>`
  and `<EvidenceV3Card>`, methodology page rewritten.
- Found while re-running: the same review (doi:10.1007/s11606-024-08933-1, not open access) read
  as full text in run 20261123_033746 and as abstract only in 20261123_044017, because Europe
  PMC's search response listed its free PDF link only once; four vitamin D grades changed source
  review. Fix: `v3_extract.retrieve.text` pins a text once read in full (never an abstract); the
  JGIM pin seeded from its cached PDF (identical, 31,955 chars). Re-run 20261123_053157: grades
  identical to 033746; 166 texts pinned.
- Pinned: creatine 20261123_035741, vitamin D 20261123_053157 (`reports/v3/INDEX.md`).
- Vitest's three route tests now expect `graded_draft` for a typed creatine entry. One full
  vitest run failed 2 route tests while a vitamin D re-run loaded the machine; two clean full runs
  after (226/226).

## 2026-11-23 — runs 20261123_013155 / 20261123_022231 (V3PF v3.3, tier C); total N by exact range; re-run 20261123_033746 (cache only)

- Creatine memory: figure readers now agree on 35 of 36 lines (was 7); the 2 cells left differing
  (Levental 2015, McMorris 2007a) are each read right by one reader (checked by hand), so unknown
  by rule. Weight bound decides RoB -1: memory **D, low, complete** for both cognition nodes, as
  predicted. Every other figure result identical to the v3.2 run.
- Built `rules.json certainty.imprecision.n_bound` (Claude per founder rule): a used table with a
  trial on several lines and every arm's n gives total N exactly between the trials' largest lines
  and all lines summed; the participant rules decide when both ends agree. Tests with mutation checks.
- Re-run 20261123_033746 (cache only, failed calls 0): vitamin D muscle power N 354-365, all three
  nodes now **complete**, letters unchanged (D, ?, ?). Nothing else changed.
- Complete records now: creatine 7 of 14 (4 of them not_gradable, no review), vitamin D 11 of 27.

## 2026-11-23 — runs 20261122_231955 (creatine) and 20261123_000951 (vitamin D) with V3PF v3.2; first figure reader moved to effort high

- Vitamin D power: the table is now used (11 lines, 10 trials: "Close 2013-1/-2" are one trial; k 10),
  RoB from the RoB 1 domains via `rob1.overall` for 10 of 11 lines; weight bound decides no downgrade
  (19 % high, Wyon 2018 16.8 % unknown). Left incomplete on total N only (several lines per trial).
- Creatine memory: RoB known for 7 of 36 lines only, not enough for the bound. Checked the figure by
  hand: V3PFR (Opus) read all 16 trials right; V3PF (Sonnet, effort low) misread one cell in 4 trials
  and wrote "McMorris 2007"/"Alves 2013" twice without the a/b letter. With correct reads ~64 % of the
  weight is high risk (Alves 2013a/b, Pires, Sandkühler, Moriarty): RoB -1, low certainty, letter D
  (the run's own `letter_if_unknowns_downgraded`); Alves alone decides the bound.
- Fix (new model calls; founder runs): V3PF/V3PFR v3.3 copy the letter after the year and read one
  trial at a time; V3PF moved from tier B to C (Sonnet, effort high), still a different model from V3PFR.
- Creatine grades otherwise unchanged from 20261122_164733.

## 2026-11-22 — creatine re-run 20261122_164733 (cache only); missed plots checked by hand; RoB 1 overall

- Re-run after `71e95c8`, as predicted: older lean mass left with total N only (I² 3 % from the table);
  memory left with RoB only (k 12 from 36 lines; Egger p 0.494 now counts, no downgrade).
- "No forest plot with per-trial lines" checked by hand for every case: all correct. nu18060909 is a
  network meta-analysis; fnut.2026.1800546 prints the RT/non-RT subgroups (FFM RT 3.39 [1.77, 5.02],
  k 12) as summaries only, per-trial plots only for all trials (FFM 2.32, 15 lines); BMJ 2025 hip
  fracture and falls are in supplementary figure S7; BMJ 2019 mortality results are table subgroups
  (baseline 25(OH)D, age). No prompt change.
- RoB figures of the index reviews with a kept table: memory (fnut.2024.1424972) and vitamin D power
  (fnut.2023.1163313) are RoB 1 traffic lights without an overall; BMJ 2025 and Lancet D&E print none.
  Built: `rules.json rob1.overall` (Handbook 5.1 Table 8.7.a, every domain key; Claude per founder
  rule), V3PF/V3PFR v3.2 copy each RoB 1 domain cell; code derives the overall from identical cells.

## 2026-11-22 — creatine re-run 20261122_163220 (cache only); a used table fills k, I², directions

- Re-run after `2cf739d`: tables used 0 -> 2 (older lean mass, RoB from weights, share 0.44; memory,
  36 lines); no other grade changed. Both stay incomplete: older lean mass on inconsistency and N,
  memory on RoB and publication bias (Egger printed, k not).
- Fix: a used table gives k (distinct trials) and q-based I² when the review prints none, and decides
  the signed opposite-directions test. Predicted from the stored rows: older lean mass I² 3 %, no
  opposite directions (left: total N); memory k 12 (36 lines), Egger p 0.494 counts (left: RoB).
  Tests + mutation check; gates green.

## 2026-11-22 — runs after option (c); RoB 2 v3.1 re-scored; two table fixes

- Runs: creatine `20261121_194332`, vitamin D `20261122_153400` (both after `584c03b`), no errors.
  Complete grades: creatine 1 (lean mass women A), vitamin D 3. Tables read/used: creatine 5/0,
  vitamin D 6/2 (fracture_any, respiratory infection deficient; neither review prints per-trial RoB).
  Frontiers images fetched (19 figures) but made no further table usable. Newer trials: 19 and 138
  read, 7 and 47 records; v3 RoB 2 disputed in most (kept out of grades, option c).
- Gold re-score with V3RB/V3RBR v3.1 (cache only; scorer now scores `rob_v3`, since `rob_overall`
  is null by rule): RoB 2 V3RB 5/14 (36 %), V3RBR 11/23 (48 %), reconciled 2/8 (25 %), coverage 8/27
  (was 20 %, 52 %, 3/8, 8/27). No improvement even though tuned on this set; every reconciled miss is
  v3 "high" vs gold "some concerns". Numbers: V3TF 83 %, V3TFR 92 %, reconciled 126/126 (100 %);
  most single-reader misses are measures the gold does not list (gold gaps, not read errors).
- Fixes (deterministic, no new calls): `check_table` k may count distinct trials (creatine older
  lean mass, 8 lines / 6 trials, would be used with RoB from weights, share 0.44); forest labels
  compared accent- and case-folded (creatine memory table dropped on 'SandKühler' vs 'SandkUhler').
  Tests + two mutation checks; 534 passed. Expected effect needs a cache-only re-run.

## 2026-11-21: weight-bound RoB, N from tables, review value type, Frontiers figures (built)

- Founder: "do 1 to 4 and the Frontiers images". Built and tested (not run): `certainty.rob.weight_bound`
  (signed) with `run.read_rob_bound`; total N from a used table; V3P/V3PR v3.2 value type; MD pools take
  change-score trials (rule note, Handbook 10.5.2); `sources.figures.publisher_image` (Frontiers: 1902-3504 px
  vs PMC 767 px, live on 3 of 4 Frontiers index reviews); WebP figures (1919884 now fetches from PMC).
- `identify` live: LeBoff 2022 -> NEJM 2022 (PMC9716639), Waterhouse 2023, Smith 2007, Lyons 2007 each one
  paper; Ganmaa 2020 -> NEJM 2020; the Lancet respiratory labels have no year (unknown).
- Tests: 16 new; mutation check: 6 mutants, all fail a test (the 50 % boundary needed a test of its own).
- Gold set (stage 3, revised): 20 trials by hand in `tests/v3_gold/`; scored (stage 5) from cache with
  `scripts/v3_gold_score.py`. First pass: numbers 64-84 %; adjudication found the gold wrong in 5 places
  (missed measures, T2 vs T1, text values taken as figure-only); after it, numbers V3TF 90 %, V3TFR 94 %,
  reconciled 96 % (pass). One real pipeline error: a single- vs daily-dose trial pooled -> V3TF/V3TFR v3.2
  `control_gets_ingredient`. RoB 2 fails (reconciled 3/8 agree, coverage 8/27): founder decision opened.
- Founder: option (c) now, (b) next, (a) when a human assessor joins. `rob2.v3_reads_in_grades = false`
  (signed): v3 RoB recorded as `rob_v3`, no weight-bound reads, a large contradicting trial with unvalidated
  RoB flagged only. V3RB/V3RBR v3.1 prompt (quotes; 1.1-1.3, 2.6, domain 4) and "..."-joined quotes accepted.
  Re-score after the next run (optimistic: tuned on the gold set).

## 2026-11-21: vitamin D run with the full M4 layer (`20261121_083210`)

- No errors. Letters and statuses identical to `20261119_235308`.
- Figures: 2 forest plots pass every check and re-pool to the review's estimate: BMJ 2025 any fracture
  (36 trials, N 92 415) and Lancet D&E 2025 respiratory infection (40 trials, N 61 589). Neither review's
  figures give per-trial overall RoB (no RoB figure, or RoB 1 without an overall), so RoB stays unknown.
  Weight is concentrated: 4 trials hold over 50 % of the fracture weight (LeBoff 2022, Waterhouse 2023,
  Smith 2007, Lyons 2007), 5 of the respiratory weight.
- Other figures: BMJ 2019 mortality (the figure's totals are not the results the text gave), power (readers
  copied 10 and 11 lines), BMJ 2025 hip fracture and falls (no per-trial figure).
- Newer trials: 357 found, 138 screened in and read, 42 with agreed results; on nodes: strength 7 not
  incorporated, power 6; unusable 17 (7 change scores where the pool takes final values, 6 population
  disputed, 3 arm numbers missing, 1 non-randomised).
- Still not assessed (27 graded nodes): risk of bias 16, form 12, participants 11, inconsistency 7,
  AMSTAR 3, design 3.

## 2026-11-20: v3 M4 stage 2 measured (no per-trial data in open review text); stage 4, figures, GRADE fallback built

- Runs: creatine `20261119_205000` and vitamin D `20261119_235308`, with no errors. They are cache-only except V3P/V3PR.
- Per-trial tables: 9 index reviews read (5 creatine, 4 vitamin D), 0 used. V3P and V3PR both answered
  `table_found: false` for all 20 results.
- Checked by hand against the re-fetched texts (22 tables in all), and the readers were right:
  - the per-trial effects are only in forest plots, which are images;
  - per-trial RoB 2 is only in figures;
  - the tables hold study characteristics, subgroup results and GRADE summaries.
- Grade changes match the offline count-fallback regrade exactly:
  - creatine strength in older adults goes C → D;
  - vitamin D fracture_any (deficient; older replete) is now complete.
- Stage 3 stop condition hit (founder 2026-11-19: fewer than 3 usable open reviews, so stop and report).
  The gold set cannot come from these reviews' open text.
- Founder: build stage 4 now; gold set from open-access newer trials checked by hand; option 2 (the review's
  own GRADE RoB rating) as the fallback; read the figures. A look at the fetched figures: forest plots print
  each trial's numbers as text (e.g. BMJ 2019 mortality, 50 trials with events, weights, RRs); RoB 2
  traffic-light charts are legible.
- Stage 4 built (not run): `v3_extract/trials.py`, `v3/trial_read.py`, V3TS/V3TSR, V3TF/V3TFR, V3RB/V3RBR,
  `--no-trials`. Dry-run search: creatine 30 newer trials, vitamin D 360. Europe PMC answered 503 once in the
  dry run, so a failed trial search retries and then makes the report partial. Tests: 19 new; a mutation
  check (first reader alone for results or RoB, unchecked RoB quotes, no design check, no window) fails one
  test each.
- Figure route and GRADE fallback built (not run): V3PF/V3PFR read forest plots and RoB figures as images;
  checks are the figure total = the text's estimate and CI, identical lines from both readers, and the re-pool.
  V3P/V3PR v3.1 also copy the review's own GRADE RoB call; `certainty.rob.review_grade_fallback` signed
  (founder). Dry run: 7 of 9 index reviews have figures to read. Tests: 19 new; mutation check: 6 mutants,
  each fails a test (one survived the first pass, a misread-weights test was added).
- Founder's creatine `--demo`: 1 failed call, V3TFR `max_turns` on 3 of 3 attempts (ISRCTN83081058). Opus
  broke its tool call at the nested top-level `population` object (`<parameter name="sex">mixed, ...` inside
  the JSON; `out/claude_failures/V3TFR_d44efa*`). Not repaired (subagent contract). Fix: population fields at
  the top level (V3TF/V3TFR v3.1), and the figure readers' `rob` object likewise (V3PF/V3PFR v3.1, never run);
  a test now refuses a top-level object in any Opus-tier v3 schema.
- Vitamin D run crashed in the figure step: PMC11534935 (doi:10.1007/s11606-024-08933-1, Europe PMC
  isOpenAccess = N) answered http 500 to the figure list. Fix: the text fetch's rule (not open -> no figures;
  otherwise a failed read: retry rounds, then partial). Two tests.
- Creatine `20261120_122038` (no errors): figure tables used 0. Memory (36 forest lines, 767 px image): the
  readers disagreed on one arm mean beside an agreed effect (now a side value: unknown, as reconcile.counts),
  on a "Not estimable" line's n (not pooled: only the flag must agree) and on one CI bound (a real
  disagreement: table dropped). 1800546 RoB chart: one reader read 33 overall judgements, the other none.
  The publisher (Frontiers) serves the same figures at 1906 px, PMC at 767 px. Newer trials: 30 found, 19
  read, 4 with agreed results; 3 are patient populations (excluded from healthy nodes, correct), 1 a
  crossover on power (no index review). The run JSON now keeps the trial records.

## 2026-11-19: v3 M4 started: RoB 2 in code, the trial layer's deterministic half

- Re-runs after the partial-report fix: vitamin D `20261119_142557` read all 153 reviews, with no errors.
  Creatine `20261119_151942`, cache only: the women 18-54 lean-mass row now comes from a review that does
  not state sex (A, +1.39 kg, k 44). Founder: keep unknown_axis as direct; the golden keeps '?' with a note.
- M4 plan approved, with 4 founder answers (DECISIONS 2026-11-19).
- Stage 0 and 1 built:
  - `v3/rob2.py`, `v3/effects.py`, `v3/trials.py`;
  - `grade_node` takes the review's per-trial rows and newer trials;
  - new signed rules: `rob2.algorithm`, `rob2.overall`, `certainty.rob.count_share_fallback`,
    `trials.window`, `trials.outcome_measure_preference`, `override.status`, `validation.repool_tolerance_md`.
- The RoB 2 guidance PDF (22 Aug 2019) was read from riskofbias.info. Its decision tables are typed into
  `tests/test_v3_rob2.py` row by row. It is not committed: it is copyrighted.
- Stage 2 built (not run): V3P/V3PR copy each index review's own per-trial rows and RoB, verified
  against the text and reconciled; used only when the rows re-pool to the review's estimate. Next: the
  founder's `--demo`, then full runs (only V3P/V3PR calls are new).
- Count fallback, re-graded offline: 2 vitamin D grades complete; creatine strength in older adults C → D
  (6 of 11 trials high risk, quoted). Gates: pytest 456 passed; invariants, selftest and v3.vocab OK
  (86 of 87 signed; `sleep_onset` still open).

## 2026-11-19: vitamin D v3.3 run wrote no report (network outage); a lost connection now pauses; creatine age check

- The run (started 2026-11-19 ~00:00) waited out two usage limits correctly (resets 07:50 and 13:00).
  At 09:57-10:00 the model API was unreachable for about 3 minutes ("Unable to connect to API:
  Self-signed certificate detected", a network-side TLS problem, not the code). Each call's 3 quick
  retries were spent within seconds: 14 reader calls (V3F + V3FR) on 7 reviews failed. The run then
  finished at 13:45 and, as designed, wrote no report because reviews had failed calls.
- Fix: `v3_extract.agents.ConnectionLost`; `run._with_quota` pauses `SP_NETWORK_WAIT_S` (5 min) and
  retries the same review, within the 24 h total wait. The adapter keeps an API error's text when it
  arrives with exit 0. 12 schema failures in the same run (an answer as a string under
  "StructuredOutput", an invented `nutrient_status_quote` field, a `$PARAMETER_NAME` key) all
  succeeded on retry; not changed.
- Every other call is cached: the re-run makes only the 14 failed calls.
- Re-run 14:07: a second network failure at 14:45 (same error) was waited out by the new code; the
  run then ended with 5 text fetches failed (Europe PMC http 503 x3, read timeouts x2: PMC5820727,
  PMC6885933, PMC6584896, PMC6745813, PMC9340982) and no report. Founder: write the report anyway,
  flagged. Now: failed reviews are read again after 5 min (2 rounds), then a `partial` report
  (DECISIONS 2026-11-19).
- All 5 failed records are flagged `isOpenAccess = N` (the same records that returned http 500 on
  2026-11-13). fullTextXML serves only the open-access subset, so for such a record any XML failure
  (503, timeout) is now "no open XML" after one attempt, and the free-copy ladder runs, as for the 500.
- Creatine v3.3 run `20261117_133512` (300 kept, 40 refused): the postmenopausal review now reads
  mean age 62 on every result (out of the 18-54 groups), but women 18-54 who train took an older-adults
  review (doi:10.3389/fnut.2026.1919884, ? uncertain) because its ">=60 years" was wiped: the reader
  also gave the mean (67.4) and joined two passages with "...", so the age quote failed. Readers gave
  range + mean on 9 reviews in the v3.3 cache. Fixed in code (`RV.check_age`): a printed range wins
  over a mean, and each passage of an elided age quote is checked. No prompt change: a re-run reuses
  every cached answer.
- Gates: invariants, selftest, pytest 415 passed.

---

## 2026-11-17: creatine v3 re-run (`reports/v3/20261114_163639`); mean age (V3F/V3FR v3.3)

- Creatine with V3F/V3FR v3.2 (designs): 36 reviews read (26 full text), 198 results kept, 94 refused,
  no failed calls. 13 of 14 letters as `20261110_193926`; power now `not_gradable` (was no_evidence).
- Lean mass, women 18-54 who train: A -> D. Kreider 2025 (+1.82 kg, sex not stated) pools
  "randomized or non-randomized" controlled trials, so ranks below randomised-only reviews; the new
  index (doi:10.1080/15502783.2026.2668435, +0.32 kg [0.08, 0.56], 4 RCTs) is about postmenopausal
  women, mean age about 62, and its age was left blank. Fixed: `age_mean` (DECISIONS 2026-11-17).
  Offline re-grade with mean 62 on that review: the group reads ? (as its golden); no other letter moves.
- Not changed, noted: doi:10.1080/15502783.2026.2718316's table text runs cells together ("430.62" =
  k 43 and 0.62), so 10 strength subgroup results fail the quote check (refused, safe); nu17172748
  gave 22 results (75 before, none refused); memory k now unknown (readers disagree), still C.
- Gates: invariants, selftest, v3.vocab (open: sleep_onset), pytest 412 passed.
- Next: re-run creatine, then vitamin D (`--demo` first), then M4 gold tables.

---

## 2026-11-14: vitamin D v3 re-run with study designs (`reports/v3/20261114_073619`)

- V3F/V3FR v3.2 (designs), plural search terms: 430 found, 153 read (97 full text, 56 abstract),
  658 results kept, 139 refused, no failed calls. Jolliffe 2025 read (40 RCTs, OR 0.94 [0.88, 1.00]).
- Goldens: fracture, hip fracture, falls F (replete, older); mortality F in every node (replete:
  Zhang 2019 >= 50 nmol/L subset, 18 trials; deficient: < 50 subset, 26 trials); respiratory
  infection F (replete, older; Martineau 2019 >= 25 nmol/L). All match.
- The 1 RCT + 3 cohort COVID review (N 5.8 M) now starts Low: respiratory infection, deficient
  reads ? (very low). It is still the index there because its nutrient status is disputed
  ("unknown" ranks above borrowed); Jolliffe's < 25 / 25-50 nmol/L subsets are within-trial
  without an interaction p (D1 refuses), its overall is borrowed for deficient. Letter ? either way.
- Strength: older_replete C from a small direct review (vitamin D + resistance training vs
  training alone, >= 65, replete; 3 RCTs, N 266, SMD +0.98, I^2 70 %, low certainty); it wins on
  traits stated over larger reviews that leave the population unstated. Adults ? (borrowed, very low).
- Creatine re-run (V3F/V3FR v3.2) not done yet.

---

## 2026-11-13 (evening): first v3 vitamin D report (`reports/v3/20261113_144114`)

- 388 reviews found, 141 screened in and read (91 full text, 50 abstract), 596 results kept,
  178 refused. As written: fracture, hip fracture, falls F (BMJ 2025) for replete adults and
  older adults, ? for deficient adults (borrowed, -1); mortality ? for replete (a small 2023
  review won on search date); strength "no evidence" (k unreported read as 0); respiratory
  infection D from a review pooling 1 RCT with 3 cohorts (N 5.8 million).
- Fixed offline (DECISIONS 2026-11-13): traits stated count in index selection; k None is
  unknown; search terms match plurals. Offline re-grade from the run's facts: mortality F
  (replete, umbrella review, 43 trials, RR 0.99) and F (deficient, Zhang 2019 <50 nmol/L
  subgroup, 26 trials, RR 0.95 [0.90, 1.01]); respiratory infection F replete (Martineau 2019
  IPD, >= 25 nmol/L, OR 0.89 [0.77, 1.04]) and D deficient (< 25 nmol/L, OR 0.58); strength
  C replete (SMD +0.32, 2014 review, k not reported). Creatine letters unchanged.
- Goldens: fracture alone F, mortality F, ARI F match after the fixes; deficient mortality
  reads F from Zhang's <50 nmol/L subgroup where the golden says ? (it cited only D-Health).
- Golden added (founder 2026-11-13: an expected grade changes when new literature is found):
  `vitd_mortality_deficient` F from Zhang 2019's < 50 nmol/L subset (26 trials, RR 0.95
  [0.90, 1.01]); `vitd_deficient_any` (?) now covers outcomes without a deficient subset.
- Then (founder go): study designs per result (`designs`, `designs_quote`; V3F/V3FR v3.2):
  randomised-only starts High, any non-randomised study Low, not stated or disputed is not
  assessed (incomplete); randomised-only preferred in index selection. Every review is re-read
  on the next run; Jolliffe 2025 and ~65 other reviews come in with it (plural terms).

---

## 2026-11-13 (later): vitamin D re-run stopped on 12 text fetches (http 500)

- All 12 are records Europe PMC lists in PMC but flags `isOpenAccess = N`; its fullTextXML
  answers those with a permanent http 500 (not 404), so re-running cannot help. v3 treated
  every 5xx as a failed fetch (correct by default: never read "could not fetch" as "no text").
- Fix: `europepmc.normalise` keeps the flag (`open_access`); `v3_extract.retrieve.text`
  reads a 500 as "no open XML" only for `open_access == "N"`, then runs the free-copy
  ladder without asking Europe PMC again. Live check on the 12: 5 full text (free copies),
  7 abstract only (one, doi:10.1111/jhn.12605, has no abstract in Europe PMC).

## 2026-11-13: vitamin D v3 run stopped on 6 malformed review-reader answers

- The founder's vitamin D run (`--terms fracture mortality "respiratory infection" "muscle
  strength"`) wrote no report: V3F sent its whole answer nested under its own `results` field
  (`{"results": {"is_meta_analysis": ..., "results": [...]}}`), 5 times without and once with
  identical copies of the other fields at the top level. Failure files `out/claude_failures/V3F_*`
  of 2026-11-13.
- Fix (`claude_adapter._recover_max_turns_wrapper`): the existing K={K:[...]} repair now also
  accepts a K holding the whole answer; any field repeated at the top level must be identical
  (never choose between two values); the full schema still decides. All 6 failure files recover
  (0-3 results each). Tests in `tests/test_universal_negative_repair.py`.

---

## 2026-11-10 (evening): third v3 creatine run (`reports/v3/20261110_193926`)

- After the population change (82d5838): 36 reviews read, no failed calls. Results kept 267
  (was 125), refused 51 (was 135; 26 have no CI, 10 quotes not found). Reader disagreements
  on population traits 20 (was 73): training 12, health 7, age 1.
- Letters (all incomplete): lean mass men A (+3.39 kg), women A (+1.82 kg, a sex-unstated
  "trained" subgroup; the female-only review's RT subgroup gives no k and its overall has a
  disputed health trait), no exercise D, older ? (SMD +0.35 [-0.09, 0.78]); strength D/D/D
  (+0.46 SMD, training disputed) and older C (+0.31); memory C for both ages (+0.31 SMD,
  all ages 20.8-76.4; Prokopidis fails AMSTAR with 2 critical flaws, so the golden
  "memory young D" condition does not hold).
- Power had 40 kept results, all MD in cm or W (no MID) or D1-refused subgroups, but read
  "no_evidence". Fixed: a node whose reviews report the outcome but none is gradable is now
  labelled `not_gradable` (invariant 8). Offline re-grade from the run's facts reproduces
  every other letter.
- What-if: a trait the review does not state counted as unknown for a node that specifies
  it. Only change: lean mass women A -> D (+0.37 kg, postmenopausal-women review). Founder:
  keep it direct (unknown is too restrictive) but flag it; done (`nodes.unstated_axes`,
  a `population:` flag on the grade, a list in the run summary). Only women is flagged here.
- Power thresholds searched: no anchor-based MID in cm or W exists. `mids.json muscle_power`
  signed `smd_fallback` (like strength). Creatine power stays not gradable on this run
  (MD-only overall results; SMD results are D1-refused subgroups).

---

## 2026-11-10 — v3 populations: numeric age, disputed traits unknown, groups per outcome

Founder accepted Claude's recommendations (DECISIONS 2026-11-10). In the first report the readers
disagreed on 73 population traits: age band 42 (printed ">=60" / "49-69" vs bands 55-64 / 65+),
training 25 ("trained and untrained, all undergoing resistance training"), health 6.
- Readers copy `age_min` / `age_max` / `age_quote` (schema + prompt, V3F/V3FR v3.1); `reviews.check_age`
  drops an age not printed in its quote; `nodes.age_match` matches ranges.
- `reconcile`: a disputed trait goes to `population.disputed` (result kept); `nodes.match` returns
  `unknown` for a node that specifies it; certainty lists it as not assessed (incomplete).
- `starter_nodes`: `outcomes` per node; creatine memory on `adult_cognition` 18-54 / `older_cognition` 55+;
  `older_rt` 55+. Refused results now also store their quote in the report.
Verified: gates; 402 tests. Not replayable from cache (the readers' output changed); next is the
founder's re-run.

## 2026-11-10 — v3 first creatine report checked; four fixes

Run `reports/v3/20261110_115202_creatine` (36 reviews read, no failed call): 125 results kept,
135 refused; strength had a letter for one node only and power none. Causes and fixes:
- **D4 not implemented.** `_offer` took one result per review without checking it could be
  graded, so squat 1RM in kg (no signed MID) became the index and the node read "no evidence"
  while 27 strength SMDs existed. Now only a measure with a usable MID is offered
  (`rules.json measures.selection`), in the outcome's `measure_order` when one is signed.
- **Any subgroup beat the overall.** Now: match level, then how many of the node's specific
  traits the population states, then measure order, then the overall before a subgroup that
  is no more direct ("CMJ, < 8 weeks" was the power result).
- **Table rows.** 26 of 50 "quote not found" were rows quoted cell by cell against text whose
  cells run together; `reviews.quote_in` also compares with whitespace and `|` removed (same
  characters, same order; numbers still checked in the quote). About 10 quotes carry numbers
  the text does not print: still refused.
- **Reworded quotes** ("MD, 1.10 kg" for "mean difference [md], 1.10 kg"; lost the RT lean-mass
  result): prompt rule "copy character for character", V3F/V3FR v3.0 -> v3.1.

Cache-only replay with the fixes (v3.0 answers): kept 161, refused 99; strength D (Low, SMD
+0.46 [0.29, 0.63], nu18060909) for three nodes, ? for older; power still none (only D1-refused
subgroups or W/cm with no MID). Open for the founder: population disagreements (65 refused)
and per-outcome node sets (memory graded on sports nodes).

## 2026-11-10 — v3 creatine third run: 2 V3FR timeouts; review readers get 600 s

The founder's re-run recovered the abstract-only review; V3FR still failed on the two longest
full-text reviews (doi:10.1080/15502783.2026.2718316, doi:10.3390/nu17172748). Called live
once to see why: `timeout after 180s` on every attempt, reported as "hung twice; run
`claude auth status`" (misleading). `claude_adapter.AGENT_TIMEOUT_S`: V3F/V3FR/V3A 600 s,
everything else keeps 180 s; the message now names both causes. No text is cut shorter and
V3FR keeps Opus. (Empty `out/claude_failures/V3*` files at 12:38–12:41 came from a
cache-only replay's stub, not from a run.)

## 2026-11-10 — v3 creatine re-run: 33 of 36 reviews read; 3 lost to a budget cap and a transport wrapper

Founder re-run (after `09acfc8`): 106 candidates + 8 Cochrane (cited, not sent);
64 included (screeners disagreed on 20), 28 name no listed outcome, 36 read.
33 reviews completed; 3 had failed calls, so no report was written (as designed).

Causes, from `out/claude_failures/`:
- **Per-call budget.** V3FR (Opus, a whole review) stopped at the $0.50 cap at
  $0.50 / $0.69 / $0.89 notional cost, two after the answer was written. A budget stop
  is fatal and never retried. `claude_adapter.AGENT_MAX_BUDGET_USD`: V3F/V3FR/V3A get $3.
- **Transport wrapper.** The model sent the whole answer as one JSON string under a junk
  key (`dd`, `$PARAMETER_VALUE`, `$PARAMETER_NAME`+`$PARAMETER_NAME2`).
  `_stringified_answer` now accepts any key holding the one JSON object (other keys only
  `$PARAMETER*` identifiers); the full schema still decides. All 3 saved answers pass it.

Verified: the gates; 393 tests; a cache-only replay reproduces 33/36 with the same 3 failing.
Next: the founder re-runs (about 5–7 uncached calls), then the letters are compared with the goldens.

## 2026-11-10 — v3 first full creatine run: usage limit mid-run; Cochrane excluded

Founder run:
- 114 candidates; 71 included (screeners disagreed on 22); 32 name none of the listed outcomes; 39 read.
- From review 5 on, every fact-reader call failed; AMSTAR (Sonnet, short) mostly succeeded.
- No report was written (one Cochrane fetch returned http 500).

The cache holds review facts for only 1 new review. One diagnostic V3F call on
a failed abstract-only review succeeded (about $0.03 API-equivalent), so the
failures were the subscription limit, which v3's loop did not detect.

Fixed:
- a usage limit now waits and retries (`bsproof.worker_quota`);
- any other failed call blocks the report, and errors are printed;
- Cochrane DOIs are excluded before any model call (DECISIONS 2026-11-10).

Elsevier full text is still not enabled (the key is valid).

---

## 2026-11-09 — v3 second demos (founder): counts, deficiency, borrowed nulls

BMJ 2025's vitamin-D-alone fracture results were refused over participant
counts while both readers printed identical estimates and CIs: one reader
mistyped (74 344 vs its quote's 72 344), and the paper prints two totals
(92 045 and 92 415). Falls read F for deficient adults from a mostly
non-deficient pool.

Three rules signed (DECISIONS): counts checked against own quotes, else
unknown; deficient groups need deficient evidence; borrowed null or trivial
reads "?". Also fixed: the 400-record discovery cap (vitamin D has 410),
condition wording, and spelled-out counts ("four trials").

Re-graded from cache: vitamin D fractures and falls F (replete) / ? (deficient).

---

## 2026-11-09 — v3 first demos (founder) and fixes from them

`vocab/v3/outcomes.json` signed (14 items; 75 of 76 v3 items signed, sleep
latency open). The founder ran both demos; extraction worked and grading was
blocked only by the unsigned outcomes. Re-run from cache only, with model calls
blocked, which showed:
- Every result had been refused at reconciliation over one blank field (one
  reader wrote nutrient_status "not_applicable", the other left it blank). Fixed:
  a field only one reader fills becomes unknown (never single-read, the grade is
  incomplete); only two different filled values refuse. Result: 5 of 5 kept.
- An ISO search date ("2025-08-28") would have been read as end-2025. Fixed.
- 7 of 19 screened-in creatine reviews name none of the listed outcomes; they
  are now counted and not read.

First real grades (one 2026 review, postmenopausal women): lean mass D,
incomplete (+0.32 to +0.37 kg, Trivial against 1 kg; AMSTAR 1 flaw, so its
GRADE is not adopted). Strength refused: MD in kg with no signed natural MID.

---

## 2026-11-09 — v3 M3 built: reading published reviews (not run yet)

New agents in `bsproof/claude_adapter.py`, each at v3.0:
- V3S / V3SR: screening, Sonnet + Opus;
- V3F / V3FR: review facts, two readers;
- V3A: AMSTAR 2, with item questions quoted from Shea 2017.

New code: `v3/reviews.py` (deterministic), `v3_extract/` (retrieval, agents,
run script) and `vocab/v3/outcomes.json` (to sign). Retrieval measured with no
model: creatine 114 candidate reviews; vitamin D with outcome terms 410.

Found and fixed:
- wanted vs unwanted events;
- sign check;
- form substring matching;
- the OR-ed outcome terms;
- the search-date start-vs-end bug, which a test had been written to match.

Gates green, pytest 379 passed.

---

## 2026-11-09 — v3 grader choices settled

Signed:
- `certainty.not_assessed_policy`: incomplete, never published, with a sensitivity letter;
- `certainty.indirectness.cap`: −2;
- `certainty.inconsistency.min_k`: opposite directions from 2 trials, I² from 3.

14 of 18 gradable goldens are incomplete; they come from abstracts. The
creatine memory (older adults) golden now records that its letter depends on
the subgroup's k (Figure 3B, unread): C at k ≥ 3, A at k = 2.

Gates green, 362 passed.

---

## 2026-11-09 — v3 M2: the deterministic grader

`v3/` modules: rules, magnitude, certainty, nodes, selection, grade (V3 §10).
- All 18 gradable worked examples match their hand-worked letters.
- `tests/test_v3_grader.py` covers every rule boundary and fail-closed behaviour.
- A mutation check (3 deliberate rule breaks) showed the tests catch each one.

Moved to M4: the RoB 2 algorithm. Flagged for review: indirectness summed with
no cap; unknown facts mean "not assessed", with no downgrade.

Gates green.

---

## 2026-11-09 — v3 M1: expected grades written before the grader

19 expected grades for the ideal doc's examples are in
`tests/v3_goldens/examples.json`, each re-read in its primary source through
Europe PMC and NCBI E-utilities. Of 18 graded examples, 6 differ from the ideal
doc under v3's rules, each with its reason. Several of the ideal doc's numbers
were misattributed (Delpino 2022 creatine rows; Xu 2024 mixes patients in;
ethyl ester rests on a biomarker).

Four rule conflicts were decided by the founder (D1–D4). The test file caught
one bug of mine (quote and PMC id swapped in 3 entries); fixed, and a guard was
added.

Not done: gold per-trial tables. Supplements are behind PMC's reCAPTCHA, and
none of 167 open-access meta-analyses prints clean per-trial outcome tables.
Moved to M4; needs a manual download.

Gates green.

---

## 2026-11-09 — v3 sources quoted, 55 of 56 rules signed

Sources were read through NCBI E-utilities. PubMed, PMC web pages, MDPI and
Springer blocked automated readers, and the Europe PMC full-text endpoint
returned 500. Verbatim quotes are stored in each item's `quotes`.

Findings:
- Tripkovic 2012: D3 beats D2 overall and as a bolus, "but the effect was lost
  with daily supplementation".
- Argeros 2025 states no dose-response, so it qualifies as a flat-dose source.
- A web agent's guessed DOI for Röver 2015 was wrong; Europe PMC gave
  10.1186/s12874-015-0091-1.

Open: the sleep-latency value from AASM 2017. Gates: pytest 323 passed.

---

## 2026-11-09 — v3 open items decided (founder, one by one)

Of the 17 open items, 16 were decided. `sleep_onset` waits for AASM 2017; the
list is in DECISIONS 2026-11-09.

Found along the way:
- The ideal doc's size categories overlap: a precise +0.7 MID benefit would
  read F. They were replaced by a partition.
- The ideal doc's respiratory-infection example (OR 0.94, 0.88-1.00) sits on a
  rounding boundary and reads F, not D.
- My first draft of the CI imprecision rule was redundant under the partition.
- v2's Hartung-Knapp already applies the ad hoc floor (`truncate=True`). I had
  noted otherwise; corrected, and a test now exercises the floor.

Next: open the outside sources, quote them and sign; then M1.

---

## 2026-11-09 — v3 milestone M0: drafts, clean-room gate, independent checks

On branch `v3`, with no model calls. Details are in V3 §8.
- v2 frozen as local tag `v2-final` (`ff793b5`).
- `vocab/v3/` holds the rules, nodes, forms and MIDs drafts: 56 items, 17 open, none signed.
- `v3/` package added. Its only door into v2 is `v3/primitives.py`
  (meta_effects, dedup), enforced by `pipeline.invariants.v3_import_problems`.
- New tests: `tests/test_v3_primitives.py` and `tests/test_v3_scaffold.py`
  (22 tests).

Measured:
- v2's REML, Q, estimate, SE and CI reproduce metafor's published BCG output to 4 decimals.
- v2's I² is the Q-based one (92.12 % vs metafor's 92.22 %). This is now an
  open v3 rule (`certainty.inconsistency.i2_definition`).
- The node test caught a draft inconsistency: a starter node used
  `health: mixed`, which the axis did not declare. Fixed.

Gates: invariants, selftest, pytest 322 passed.

---

## 2026-11-09 — v3 planned: comparison with the target method, diagnosis, plan

The founder had a deep-research report written on how an ideal grading method
should work (`docs/Supplement grading method.md`, now committed) and asked for
a comparison with v2, an honest diagnosis and a plan for a fresh v3. Written as
`docs/V3.md`. Core findings:
- v2 rebuilds meta-analyses from open-access trial text only, which is about a
  quarter of the evidence and is chosen by publisher;
- its benchmark rewards wide CIs;
- its rules were tuned on creatine with no held-out ingredient;
- population is a filter, not an axis;
- imprecision is penalised twice.

Founder decisions (DECISIONS 2026-11-09): synthesis-first (reverses
2026-10-17), population nodes from day 1, published data as the gold set, all
lanes planned with efficacy first. Docs-only change on branch `v3`; no code, no
model calls.

---

## 2026-11-04 — vitamin D strength run 20261104_195129: first negative control passes

54 of 144 read, 133 calls. muscle_strength k = 3, +0.08 [−0.26, +0.42], Low, I.
Benchmark PASS: coverage 50 %, width 1.4×, overlaps all 3 null rows (DECISIONS O3).

## 2026-11-04 — `--outcome` runs its own uncapped search

Vitamin D strength: the store already held 624 relevant vitamin D trials, so the
run never searched again, and the per-outcome query (182 hits) has a default
quota of 60. `--outcome` now always runs that outcome's search with
`corpus.OUTCOME_QUOTA` = 1000 (network, cached): 144 studies name strength, 54
readable (was 71 / 34).

## 2026-11-04 — S7 dose check; validated-grades list for the app

`pipeline/dose._span_refusal`: a dose printed in micrograms but stored as mg, or a
less-than-daily schedule, is refused; a copied per-kg value uses the stated
mass. Over 725 cached S7 arm readings: 6 refused, all real errors, 0 false after
excluding trial lengths. `vocab/grades_live.json` (empty) + `grade-v2.ts`: the app
grades only pinned (ingredient, run, outcomes), never the newest run, and fails
closed; `tests/test_grades_live.py` requires a passing benchmark for each listed
outcome. Found, deferred to the next prompt bump: the strength grip tier matches
any "dynamometer" (vitamin D run pooled hip flexion). 300 Python tests, 14 parity
tests, typecheck and lint clean.

## 2026-11-04 — "Possible" needs estimate >= M/2 (founder, DECISIONS)

`grade.benefit`: "possible" now also needs the estimate to reach M/2. Vitamin D
strength (+0.055) C− → D Moderate; creatine re-pooled from
`out/run_v141c_extractions.json`: strength, lean mass, power still "possible", C−
(+0.139, +0.123, +0.103). grade-v2.ts takes the benefit category from the Python
record, so only its comment changed; goldens current, parity 12/12, 294 Python tests.

## 2026-11-04 — vitamin D strength run 20261103_205726; "Possible" row fails its test

71 studies screened by `--outcome muscle_strength`, 34 read, 224 calls. muscle_strength
k = 2, +0.06 [−0.11, +0.22], **C− Moderate** (DECISIONS O3), the letter the
2026-11-02 decision said would make the "Possible" row change. Proposal O4:
"possible" also needs estimate >= M/2. Re-pooled offline: vitamin D → D, creatine
strength / lean mass / power keep C− (+0.139, +0.123, +0.103). Benchmark 3/3
overlap, not testable (coverage 40 %). Fixed: `benchmark_v2.py compare` defaulted
to the creatine rows for any run (now uses the artifact's ingredient); the report's
telemetry check ignored cache hits and called all 8 agents "impossible" after a
`--demo`. 293 Python tests.

## 2026-11-03 — vitamin D strength chosen as the negative control; `--outcome` flag

No-model census of five "does not work" candidates (DECISIONS O3): vitamin D →
strength has 31 readable on-topic trials (about 10–12 single-ingredient placebo),
the others 0–17. Founder approved it. Added `--outcome <id>`
(`pipeline/relevance.outcome_screen`: grade one outcome, extract only studies
naming it in title or abstract; count printed and in the report): vitamin D keeps
71 of 624 relevant RCTs, and misses none of the 62 the census regex found.
Benchmark rows `vd-str-u65`, `vd-str-65plus`, `vd-str-athletes`. Fixed
`scripts/benchmark_v2.py` tag stripping: `<[^>]+>` ate Beaudart's abstract from
"level <30 nmol/L" to the next tag, so its quote failed; now 30/30 rows verify.
Found, not fixed: the relevance gate misses "omega-3"/"fish oil" (43 of 2,212
omega-3 RCTs kept). Glucosamine (O2) on hold.

## 2026-11-03 — intervention search no longer requires "oral"/"supplementation"; glucosamine census

`sources/europepmc._query(scope="intervention")` dropped `SUPPLEMENT_CONTEXT`: the
ingredient is already required in the title or a supplement phrase, the
drug-context exclusions stay, and the relevance gate checks every record before
any model call. Measured hit counts: glucosamine 53 -> 119, creatine 398 -> 491,
vitamin C 315 -> 456 (the next creatine and vitamin C runs retrieve the extra
records). Glucosamine census: 106 relevant RCTs, 20 readable, about 2
single-ingredient placebo trials on the knee, so a run would give `joint_pain`
k ≈ 1 (DECISIONS O2). Not run. 288 Python tests.

## 2026-11-03 — Semantic Scholar source, wider full-text filter, PAPERS_APIs, glucosamine proposal

`sources/fulltext.fetch_s2_text` (rung 6, `S2_API_KEY`): Semantic Scholar's
open-access link when it is new; PMC pages outside the open-access set skipped
(PMC terms). Source census over every relevant RCT (no model): creatine 400
relevant, **134 readable** (PMC 77, listed copies 20, CORE 10, Semantic Scholar 27);
vitamin C 298 relevant, **62 readable** (39, 13, 5, 5). Found: `--full-text-only`
dropped records with no listed copy before any source was tried, which lost 29
readable creatine RCTs; with a keyed source configured a DOI is now enough
(`corpus._prioritize_primaries`). New `docs/PAPERS_APIs.md`: every source and
account, with what it reads or could add per supplement. Glucosamine proposed
as the negative control (DECISIONS O2: MCID 0.37 SD from Wandel 2010, measure
order, 3 benchmark rows, industry-inflated pools excluded). 287 Python tests.

## 2026-11-03 — CORE full-text source wired (working)

`sources/fulltext.fetch_core_text`: rung 5 of `best_text`, after Elsevier.
Exact-DOI matches only; broken-sign text refused like a PDF's; one search per
6 s (1.2 s drew HTTP 429 on 12 of 64). Founder's personal key in the gitignored
`.env.pipeline`, handover in PIPELINE §2. `tests/conftest.py` hides real keys from
every test. Census on vitamin C (no model): readable **52 -> 56 of 116** (CORE held
8 of the 64; 3 refused for broken signs). The other publisher keys need an
institutional or ORCID identity the founder does not have. 282 Python tests.

## 2026-11-03 — Elsevier full-text source wired; key not yet enabled

`sources/fulltext.fetch_elsevier_text`: rung 4 of `best_text` (after PMC, listed
copies, green OA, so no study that already reads changes text). Keys come from
`sources/http.secret()`: environment, else the gitignored `.env.pipeline`
(template `.env.pipeline.example`, handover steps in PIPELINE §2 "API keys").
Measured with the founder's personal key: Scopus search and abstracts answer
(200); the article API refuses every article, open access included (403
`AUTHENTICATION_ERROR`), so Elsevier must enable full-text access for the key.
Until then the rung prints one notice and adds nothing. Its section parser is
unit-tested on a hand-built response only; the first real response must be
checked. 277 Python tests.

## 2026-11-03 — vitamin C run `20261103_101034`: too thin to test anything

116 studies targeted, 52 read, 64 without readable text (20 PMC articles outside the
open-access subset; 30 of the 64 are Elsevier, incl. AJCN and J Nutr). 0 partial
failures. Every outcome **I, k <= 1**. Refusals across outcomes: 29 combination arms
(`no_isolated_ingredient_arm`, mostly C+E), 11 off-target populations.

Yes/no route worked on real text: Johnston 2014 (doi:103390nu6072572), 7/15 vs 11/13
with colds, our RR 0.55 [0.31, 0.99] vs the paper's 0.55 [0.33, 0.94]; g = +1.01, I.
Benchmark: CRP passes (k = 1, so it validates nothing); cold incidence and duration
NOT_TESTABLE (our CI 11x and 3x the published width); mood and blood pressure no
pool. **The negative controls are not tested**: with k = 1 every letter is I, so
"stays low" is guaranteed, not earned. The binding limit is readable text.

## 2026-11-03 — first vitamin C attempt stopped; broken-sign PDFs refused, `--demo`

Founder stopped the run after 29 studies extracted. The terminal spam was pypdf's
"fontTools is required..." warnings; re-extracting 6 PDFs with `fonttools`
installed gave byte-identical text, so they were harmless (`fonttools` added to
`requirements.txt` to silence them). Usage limit hit after about 10 minutes and
stayed through 9 probes (about 2 h 15 min) until the founder stopped it; the
`QUOTA HIT` line now quotes the limit's own message.

Found while checking: **59 of the first 88 studies were skipped as "no text"**
(no model calls). 18 are PMC articles outside the open-access subset (Europe PMC
answers HTTP 500, NCBI says the publisher forbids XML); 39 list a green-OA copy
that is a login page or broken link. And 5 of the 6 newly fetched PDFs (all
Cambridge, Br J Nutr) use a symbol font that turns minus into "2" and plus into
"þ": "(-0·12 mmol/l, 95 % CI -0·32, 0·09)" read as "(20·12 mmol/l, 95 % CI
20·32, 0·09)", the same in pypdf, pdfminer and PyMuPDF. Such PDFs are now
refused (`fulltext._broken_signs`, text signature plus measured font names), so
those studies count as no full text; none had been extracted. Side effect: one
cached creatine PDF (Benton 2011, cognition, `doi:101017s0007114510004733`) is now
refused too; it touches no strength, lean-mass or power estimate.

New `--demo` flag (founder asked for a demo before every big run): text census
of the whole corpus, 3 studies for real (cached), per-agent summary, no report.
Census on vitamin C (no model): **52 of 116 studies have readable full text**;
29 are already extracted and cached, so about 23 studies (~180 calls) remain.
Gates green (271 Python tests).

## 2026-11-03 — vitamin C MCIDs and benchmark rows approved

Founder approved the proposal; values and rows in DECISIONS. Installed `natural`
MCID conversion in `grade._threshold`. Ready to run.

## 2026-11-03 — yes/no route and vitamin C preparation

`event_counts` route, S5N and S5R v1.42, a pooled risk ratio for the benchmark, an
`rr` benchmark scale, row orientation (`benefit_direction`), unit spacing, polarity
for blood pressure and blood sugar, four measure hierarchies (DECISIONS). No model
calls. Re-pooled `out/run_v141c_extractions.json`: main creatine estimates identical;
blood pressure and blood sugar now k = 2, I, previously refused for no polarity. That
dump predates v1.42, so it holds no event counts: the route has unit tests only until
vitamin C runs. Cost for later: the version bump re-runs S5N and S5R, and the polarity
and hierarchy values (sent in its payload) re-run S6B, on creatine's next full run.
Dry run: 117 vitamin C studies pass the full-text and relevance filters.

## 2026-11-02 — "Possible" benefit row (founder)

`grade.benefit` calls a positive estimate whose CI excludes meaningful harm and
holds both 0 and M "possible": C− at Moderate, D+ at Low, I at Very low. Considered
and rejected: inconclusive (every creatine outcome I, founder: wrong for a result
that leans positive across 14 trials). Re-pooled offline from
`out/run_v141c_extractions.json`, no model calls, with B4:

| Outcome | k | Estimate | Stored | Now | At M/2, 2M |
|---|---|---|---|---|---|
| strength | 14 | +0.14 [-0.03, +0.30] | D Moderate | C− Moderate | C−, D |
| lean mass | 11 | +0.12 [-0.06, +0.30] | D Moderate | C− Moderate | C−, D |
| power | 12 | +0.10 [-0.15, +0.35] | D+ Low | C− Moderate | I, D |

All other outcomes stay I (Very low). All three are threshold-sensitive. Stability
still holds under the new letters: `full_pool` gives the same letter in both
readings on all 5 outcomes with k >= 3. The negative controls are the row's test.

## 2026-11-02 — B4: a baseline gap counts as a flaw only beyond chance

`baseline_imbalance` now tests |gap| / SE > 1.96 instead of gap > endpoint
difference (DECISIONS). Re-pooled offline from `out/run_v141c_extractions.json`,
no model calls: 13 flagged pooled effects → 0, power D+ Low → D Moderate, no
estimate moved. The stored run 20261031_201501 is not rewritten.

## 2026-11-02 — stability passes (METHOD §16)

Fresh run B1 of 25 studies against production run 20261031_201501, with its own
empty cache, over two sessions (subscription limit at study 12). Two calls failed
with `max_turns` (S5 on `doi:1010801550278320232193556`, S5FR on
`doi:103390nu15245134`); not retried, because a failure is part of what a re-run
does. Production had one failure in 98 studies (S5N).

The 25 studies graded alone give k <= 3 and letter I everywhere, so a letter
there cannot move. `compare` now also re-grades the whole run with the fresh
readings swapped in (`full_pool`):

| Outcome | Production | Fresh | Change |
|---|---|---|---|
| strength | D k14 +0.139 | D k13 +0.166 | 0.027 |
| lean mass | D k11 +0.123 | D k10 +0.116 | 0.007 |
| power | D+ k12 +0.103 | D+ k11 +0.100 | 0.003 |
| muscular endurance | I k4 +0.150 | I k4 +0.184 | 0.034 |
| exercise endurance | I k3 -0.074 | I k3 -0.074 | 0.000 |

The k and estimate changes in strength, lean mass and power all come from the
study lost to the failed S5; without it those three are identical. It re-read 11
of the 37 pooled effects in those outcomes, so this bounds the other 26 only by
assumption. Facts: comparator 100 %, n randomised 100 %, means 93 %, SDs 96 %,
rating after S4R 96 % (one flip, low to concerns, in a study pooled in no main
outcome). Below 90 %: S4 item 2 80 %, item 5 76 %, item 7 88 %,
`ingredient_isolated` 88 %, mapping 89 %. `effect_favours` agrees 74 %: it only
sets a sign for a reported effect or a flag on arm statistics; no pooled sign
moved. Effects: 34 of 37 present in both runs, 32 within 0.05; the largest gap
(0.25, `doi:101007s1135702501889y`) and one refusal
(`doi:101186s129700190291x`) are in trials pooled in neither run.

## 2026-10-31 — run 20261031_201501: spot audit seed 3 passes; stability run made like-for-like

Run with S4R and the pooled-SE rule: 30 live calls (forecast 25), 791 cache hits,
6 failed attempts; the only failure left is the usual S5N on the off-target
rheumatoid-arthritis trial. Letters and estimates unchanged: strength D Moderate
(k 14, +0.14 [-0.03, +0.30]), lean mass D Moderate (k 11, +0.12 [-0.06, +0.30]),
power D+ Low (k 12, +0.10); benchmark passes both (6/6 and 2/2 overlap, coverage
56 % and 79 %). The pooled-SE rule removed the two audited effects and one more
(attention, memory, sleep duration; all k <= 2, all I).

S4R read 27 studies: item 2 flaws 9 cleared, 5 kept; item 7 flaws 5 cleared, 9
kept. Not all were read against the papers: of the two kept item 2 flaws in the
audit sample, both are true (open-label, single-blind). One clearance is arguable:
`nu12010193` says no substance was added to the placebo but athletes were unaware
(S4R item 2 = 1; about 3 % of lean mass weight, no letter depends on it).

Seed 3, read against each paper's text (and the figure image for the one figure
effect): **0 consequential errors in 20, PASS.** All numbers, arms, measures,
directions and ratings right. Harmless, not counted: `nu10111640` lists dextrose
on the creatine arm only (both arms had it; a vehicle, exempt); `101007s1260301811488`
prints a change of 3.5 in its table against 3.9 from pre and post (paper's own, C4).

Found while reading: `baseline_imbalance` fires on trivial gaps in null trials
and alone sets power's certainty (work list B4).

Stability script: until now it rebuilt records from Europe PMC, sent no registry
facts and offered S6B 5 outcomes, so against a production dump it would have
measured those differences as instability. It now takes `--dump`, sends
production's records, registry facts and full vocabulary, and `forecast` proves
it without a model call: 25 studies, **243 calls, 243 hits on production's cache,
0 misses**. `compare` also reports `rob.confirmed`, the rating after S4R, which is
what the grade reads. Refusal text fixed: 68 claims with no figure read said "a
reader returned nothing"; they now give the recorded reason (no grade moves).

## 2026-10-31 — second spot audit fails; second risk-of-bias reader built

Seed 2 on run 20261031_142105, 20 effects read against the papers: every number
right, no reversed direction, 6 consequential errors (limit 3). S4 (4): item 7 = 1
from screening exclusions (`doi:103390nu16060766`) and from 1 vs 2 withdrawals
at 16 % overall (`registry:nct01164020`, borderline); item 2 = 0 with blinding
unmentioned (`doi:103390ijerph19137992`, a repeat of audit 1) and on an explicit
"double-blind, placebo-controlled" (`doi:103390nu17243831`, right at v1.40).
Quantity (2): mixed-model SE across nights (`doi:103390nu16162772`, g 1.13);
percent change pooled over 3 visits with an SE over 86 observations
(`doi:103390nu18081192`). Scan of all pooled effects: 3 such, none in strength or
lean mass. C6's rule was not tested by the sample. Accepted figure
`doi:103390nu9111169` checked by eye: readings right.

Built: S4R (tier R, same prompt, blind; `workers._second_rob`,
`pool.confirmed_s4`) and the pooled-over-visits refusal. Probe, 8 S4R calls on
known cases: 5 of 5 false flaws cleared, 2 of 2 true flaws kept
(`doi:103390nu12061880`, `doi:1010801550278320262633251`). It also rated
`doi:1015191533428720030170026csaieo20co2` item 7 = 1 where S4 said 0: a flaw only S4R sees does
not count under the rule, so a false negative of S4 is left to audits.

Forecast by cache-only replay (`scripts/replay_from_cache.py`, now reviewers on
by default): 791 hits, 25 misses (20 S4R, 2 S5FR, 1 S5F, 1 S5R, the usual S5N).

## 2026-10-31 — creatine run 20261031_142105 (figure route, no abstracts)

138 targets: 96 ok, 40 skipped (no full text: the abstract rule), 2 partial
(the usual S5N on `doi:101002acr22747`; S5FR on `doi:103390nu15163567`, a
schema failure). **Strength D, Moderate**, k = 14, +0.14 [-0.03, +0.30], I2 0,
coverage 56 %, benchmark **PASS** (6/6, width x0.9; D at 2M, I at M/2); **lean
mass D, Moderate**, k = 11, +0.12 [-0.06, +0.30], 79 %, **PASS**; **power D+,
Low**, k = 12, +0.10 [-0.15, +0.35] (without the figure route I, k = 10).

**Cost error (Claude):** forecast 60-80 live calls, actual 664 attempts, about
5 h of quota pauses. `counter_ion` in `form.json` reaches the S7 payload and
`exclude_measures` in `outcome.json` the S6B payload, so both agents missed the
cache on every study. Guard: tests/test_vocab_payload_guard.py pins the keys.
Not stripped now: that would invalidate them again, and the stability run must
see this run's input.

Figure route: 28 S5F / 46 S5FR attempts for 27 claims (80 others: no caption
names the measure). **4 accepted, 3 pooled** (strength `doi:103390nu9111169`;
power `doi:103390nu9111169`, `doi:101186s1297001701622`); the fourth was a
multi-ingredient arm the arm check refuses (the worker now checks first). Refused:
6 unstated bars, 3 + 2 disagreement on the bar kind / top, 4 means beyond 2 %,
3 plotted quantity, 3 panel not found, 1 mean not read, 1 reader failed. Yield is low because the
safeguards hold; the tolerance is not moved. `doi:103390nu12061880` stays out
(one reader: bars sd, the other: unstated). Rejected: taking the bar kind from a
paper's statistics statement (about 4 non-strength effects; a paper can state
SD for tables and plot SE, and an SE read as SD shrinks the effect by sqrt(n)).

Free stability measurement, same S5 claims re-read: S6B mapping 1149/1207 =
95.2 % (its input changed slightly, so this is a lower bound on a clean test;
one flip is the plain "Lean mass (LM)" -> discarded), S7 fields 97.3-99.6 %.

## 2026-10-28 — figure route built (runs at the next extraction)

`sources/figures.py` (PMC figure list from the JATS, images from the article
instance, cached); `pipeline/figure.py` (caption-based `pick_figure`, `accept`:
both readers agree within 2 % of the y-axis on every mean and error bar, the
same plotted quantity and error-bar kind; `RULES` watched); S5F / S5FR v1.0
(production prompt: what is plotted, arm names mapped to the legend, baseline
and the analysis timepoint); `workers._figure_numbers` (per study and outcome,
the claim the pool would pick, only when its text gives no effect;
`SP_FIGURE_READER`); pool route `figure_means` (rank 7, effect computed by the
arm-statistics code incl. ANCOVA); `evidence_v2` sensitivity
`without_figure_means`. Reach on run 20261028_082425: 23 (study, outcome)
pairs in 16 PMC studies (3 strength, 7 power, 4 recovery). tests/test_figure_route.py.

## 2026-10-28 — re-pool fixes (founder rule: Claude decides, rigour first, then cost)

Built, all deterministic, no model call: vehicles / counter-ions ignored in arm
comparisons (`vocab/cointervention.json`, `form.json counter_ion`); contrast from
S3's arm facts (pool, `review.reconcile`, S5R selection); `exclude_measures`
(sport-skill counts out of muscle power); "creatine clearance" is a marker
mention (ARISTOTLE out); under `--full-text-only` an abstract-only study gets
no text (`run.corpus._best_text` had discarded the tier: 41 of 138 studies were
extracted from abstracts; tiers measured cache-only, out/text_tiers_v141.json).
Re-pool of run 20261028_082425 with all of it and the abstract-tier studies
removed: **strength D, Moderate**, k = 13, +0.13 [-0.04, +0.30], coverage 52 %,
benchmark **PASS** (6/6, width x0.9); **lean mass D, Moderate**, k = 11, +0.12
[-0.06, +0.30], 79 %, PASS; power I, k = 10. Our strength estimate is at the
low end: the two largest meta-analyses (+0.43, +0.46) overlap only through our
upper bound. Settled at the next run: 5 reviewer conflicts over the contrast
label, never-reviewed mislabelled claims (now sent to S5R).

## 2026-10-28 — v1.41 creatine run 20261028_082425

S4, S5, S5N, S5R v1.41 plus every agent for the 9 re-texted studies, several
sittings (previous attempt: 28 quota requeues, 3 failed); final 137 ok / 1
skipped (the GAA pilot) / 1 partial (the usual S5N on `doi:101002acr22747`).
**Strength D, Moderate**, k = 10, +0.11 [-0.09, +0.30], NOT TESTABLE (34 %);
**lean mass D, Moderate**, k = 10, +0.14 [-0.05, +0.33], PASS (59 %); power I,
k = 10. New fields arrived: `timepoint_role` on 1 367 of 1 471 claims (95
interim, 10 after stopping), `smd_basis` on 33 of 34 reported SMDs (8
interaction / ANOVA, refused), verified baseline SDs on 198 claims.

Found: (1) the S5N / S5R contrast wording did NOT fix the add-on mislabel (21
-> 20, including "CREATINE vs PLACEBO" as vs_ingredient_arm). (2) The
claim-level arm check refuses trials over a carrier or the form's counter-ion
S3 lists as a co-intervention: `doi:103390nu10111640` (dextrose; it left
strength, lean mass and power once its methods were read), maltodextrin,
nitrate for creatine nitrate. Offline: ignoring carriers and counter-ions (12
list entries) gives strength k = 13, D, +0.13 [-0.04, +0.30], coverage 42 %;
lean mass k = 11, D; taking the contrast from S3 arm presence changes no
pooled effect. Both proposed in DECISIONS.

## 2026-10-26 — figure pilot

Adapter: `call(..., images=)` sends images as one stream-json message (one
shot, no tools; image SHA-256 in the cache key; tests/test_adapter_images.py).
Pilot agents S5F (sonnet) and S5FR (opus), `prompts/s5_figure.md`, not wired
into extraction. 19 panels from 10 papers (`figure_pilot_cases.json`), each
with a number the same paper prints; PMC5234097 dropped because its figure and
table disagree (week-8 bench change 14 vs 6 kg), and PMC11944689's text and
figure differ in the later phases (SD 2.70 vs ~1.45; flagged). Images as PMC
serves them (~750 px). 37/38 readings (one S5FR schema failure).
- Plotted means: S5F median error 0.67 % of the y-axis (90th 3.6), 0.03 SD;
  S5FR 0.77 % (90th 2.6), 0.04 SD. Error in a between-arm SMD: median 0.01 /
  0.04, 90th 0.15 / 0.17. Readers within 1 % of the axis 37/50, 2 % 42/50, 5 %
  46/50.
- Individual points (PMC10044149): 4-6 of 6-7 points found, means off 3-8 % of
  the axis, SDs off by up to a third: not usable.
- First call: the reader wrapped its answer in the `values` field; renamed
  `readings` (pilot-v0.2, v0.3 moves the top-level instruction).
DECISIONS open 1.

## 2026-10-26 — v1.41 prompts; timepoint and SMD-basis rules (founder: approve 2-4)

S4, S5, S5N, S5R v1.41 (`AGENT_PROMPT_VERSION`): S4 item 2 null for a placebo
with blinding unmentioned and item 7 from stated counts only (the two audit
misreads, quoted in the prompt); S5 `timepoint_role`; S5N / S5R contrast
wording (only the target ingredient decides it, with the caffeine example),
`sd_pre_*` and `smd_basis` (schemas, span check, review fields; `smd_basis`
must be confirmed). Code: `pool.TIMEPOINT_RANK` in the selection order; a
reported SMD needs a between-arm basis; the ANCOVA slope uses r x SD_post /
SD_pre when baseline SDs are verified. Text budgets checked: every agent's
input is unchanged (S5N / S5R were already over budget, S4 / S5 full text).
Re-pool of run 20261026_034529 (pre-v1.41 extractions, so no `timepoint_role`
or `smd_basis` yet): the two pooled reported SMDs, both interaction d's from
`doi:103390nu12061880`, are refused; strength **D Moderate**, k = 10, +0.14;
muscular endurance k = 4 → 3. tests/test_v141_rules.py.

## 2026-10-26 — polarity per measure built (founder: approve 2-4)

`vocab/outcome.json` gains `measure_direction` for 11 outcomes, matched by
`pool.measure_polarity` on outcome_raw + measure (designed against every claim
name in the run; "OMBT distance ... PAP time" needed a distance exclusion).
`effect_size` flags `sign_disagrees_with_reader`. Run 20261026_034529
re-pooled: energy_levels' Hooper fatigue -0.17 → +0.17, 2 mixed claims refused
as unclear, every graded letter unchanged; one sign disagreement left (a CMJ,
g -0.05). tests/test_measure_direction.py.

## 2026-10-26 — ANCOVA adjustment built (founder: "ANCOVA and r = 0.5")

`effect_size`: every endpoint arm-statistics effect of a parallel trial with
verified baselines is adjusted (endpoint difference - 0.5 x baseline
difference, variance x 0.75), flagged `ancova_adjusted`, carrying its g and
variance at r = 0.3 / 0.7; `evidence_v2` reports `sensitivity.ancova_r_0.3 /
_0.7`. `effect_size.RULES` is a watched constant. Crossovers are not adjusted;
the baseline-imbalance flag and its risk-of-bias cap are unchanged. Re-pool of
run 20261026_034529, identical to the offline measurement: strength **C,
Moderate**, k = 11, +0.19 [+0.01, +0.38] (B+ at r = 0.3, C at 0.7); lean mass
**D, Moderate**, k = 10, +0.14 [-0.05, +0.33]; power I. TS-parity goldens
byte-identical. The measurement behind the decision:

1. **Endpoint values when the arms' baselines differ.** 11 of the 34 pooled
endpoint effects with verified pre and post values point the other way from
their change from baseline, all flagged `baseline_imbalance` (which today only
caps risk of bias); 9 of the 11 turn a creatine gain into a loss. Lean mass:
5 of its 10 pooled trials. **Measured offline 2026-10-26** (run
20261026_034529 re-pooled; pre SDs are not extracted, so the arms' post SD
stands in for them):

| Rule, applied to every endpoint effect with verified pre / post (strength 10 of 11, lean mass 8 of 10, power 7 of 9) | Strength | Lean mass | Power |
|---|---|---|---|
| Endpoint (today) | B+ Moderate, +0.21 [+0.02, +0.41] | D+ Low, +0.14 [-0.09, +0.38] | I, +0.05 |
| Change from baseline, r = 0.5 (Morris 2008 d_ppc2; r sets the variance only) | D Moderate, +0.18 [-0.01, +0.37] | D Moderate, +0.14 [-0.08, +0.35] | I, +0.14 |
| ANCOVA approximation, r = 0.5 (endpoint - r x baseline difference; variance x (1 - r^2)) | C Moderate, +0.19 [+0.01, +0.38] | D Moderate, +0.14 [-0.05, +0.33] | I, +0.09 |

r = 0.3 / 0.7 move estimates by at most 0.02 SD; ANCOVA strength is B+ at
0.3, C at 0.5 and 0.7. Lean mass passes the benchmark under every rule;
strength stays not testable (coverage). Applying a rule only to the
`baseline_imbalance` trials is **biased by construction** (the flag selects
trials whose endpoint difference is small) and gave lean mass B+ (+0.25): not
an option. Recommendation: ANCOVA for every trial with verified pre / post
(the Cochrane-preferred estimate under imbalance), r = 0.5 as a founder
constant with 0.3 / 0.7 reported, and S5N / S5R reading the baseline SDs in
v1.41 so the post SD no longer stands in.

## 2026-10-26 — text bugs fixed; decision 1 measured

`sources/fulltext`: "Experimental Section" (and "Experimental design /
procedures") is methods; a PDF served from a non-.pdf URL is parsed as PDF, and
a cached tag-stripped PDF is fetched again (tests/test_fulltext_text.py). All 9
affected studies now read with their methods (`jnsv72284`'s PDF yields only
2.7k chars); their payloads changed, so the next extraction re-runs every agent
for them. Not fixed, recorded: `registry:nct00412984` (ARISTOTLE, atrial
fibrillation) is in the creatine corpus, and `doi:101113ep087886` was read from
a repository landing page; neither produced a pooled effect.

Decision 1 (endpoint values under baseline imbalance) measured offline on the
same run (table in the ANCOVA entry above). Under ANCOVA (r = 0.5) for every trial
with pre / post: strength B+ -> C (+0.21 -> +0.19, on the threshold), lean mass
D+ Low -> D Moderate, power I. Converting only the flagged trials is biased by
construction and was ruled out.

## 2026-10-26 — first spot audit (run 20261026_034529)

`spot_audit.py --extractions out/run_v140b_extractions.json` (seed 1, the pool
under the claim-level arm check), 20 effects from 15 papers, each checked
against the stored full text (JATS, one green-OA PDF). Every number checked
matched its paper; arms and measures were right.

Consequential extraction errors, all S4:
- `doi:1010801550278320232193556` (items 8 and 13): item 7 = 1 from "Thirteen
  participants (72% of the dance program) completed", a share of the program,
  not a completion rate; no dropout is reported. Flips unclear -> concerns.
- `doi:103390ijerph19137992` (item 20): item 2 = 0 with a placebo described and
  blinding never mentioned; S4's own rule makes that null. Flips unclear -> high.
And one reversed direction, from the vocabulary, not the reader: item 3, the
Hooper fatigue score pooled under `energy_levels` (`higher_better`).
By the pass rule (METHOD §16) the audit FAILS: a reversed direction fails alone,
and 3 of 20 sampled effects carry an S4 error (2 distinct misreadings). Without
the vocabulary reversal it would be 2-3, extend to 40.

Not errors, method gaps (DECISIONS open 1-4): endpoint values under baseline
imbalance (items 1, 2, 4, 19; 11 of 34 pooled endpoint effects reverse against
their change), polarity per outcome (item 3), no timepoint rule (item 18), an
interaction effect size taken as an SMD (item 17). Also seen: one paper's
Table 1 contradicts its own text on which arm is which (`doi:103390nu13030826`;
the extraction follows the text). Item 15 confirms `doi:103390nu12061880`'s
item 7 = 1 (all 4 withdrawals from placebo, 31 %), the flag strength's
risk-of-bias margin rests on.

Found while checking item 10 (all-null S4): 11 studies were read from broken
text in every run. `sources.fulltext.SECTION_PATTERNS` has no pattern for
"Experimental Section", so 3 MDPI papers (`doi:103390nu10111640`,
`doi:103390nu9111169`, `doi:103390nu8030143`) were sent results and discussion
only, no methods; 7 green-OA PDFs were sent as raw `%PDF` bytes, and
`registry:nct00412984` got an unrelated NSAID abstract. 7 of the 11 produced
no claims and passed as "ok".

## 2026-10-26 — S5N / S5R v1.40 run 20261026_034529; claim-level arm check

Re-ran S5N and S5R only (v1.40, `p_test`; smoke test 20261025_223659 clean),
everything else from cache; 180 quota requeues, ~5.1 h. 137 ok / 1 skipped
(`doi:101159000518499`, GAA + creatine pilot, abstract only, the same each run)
/ 1 partial (the usual S5N on `doi:101002acr22747`, off-target anyway). All 52
pooled effects double-read and agreed; reviewer disagreements 1 -> 3. Strength
**B+, Moderate**, k = 12, +0.24 [+0.04, +0.44], NOT TESTABLE (44 %); lean mass
**D, Moderate**, k = 11, +0.18 [-0.05, +0.41], PASS; power I, k = 10.

`smd_from_p` recovered none of the 8 "only a p-value" trial-outcomes: with the
test named, 7 are tests that do not convert (repeated-measures, ANCOVA, ...), 2
name no test, 1 has no favoured arm. No outcome used the route.

Found: S5N labelled the matched pair CS-RT + CrM vs CS-RT of
`doi:103390nu13072303` `vs_ingredient_arm`, so it was refused and the pool took
CS-RT + CrM vs the no-training control instead (strength g 0.57 -> 1.21, power
0.38 -> 1.27, lean mass 0.92 -> 1.09; the numbers were identical in both runs).
The study-level isolation rule kept that contrast because S3's
`ingredient_isolated` is "yes" for the trial. The mislabel is general: 21
add-on-control claims at v1.40, 8 at v1.39. Founder: (a) claim-level check
`eligibility.unmatched_claim_arms`, built (DECISIONS); re-pooled: strength B+
(k = 11, +0.21 [+0.02, +0.41]), lean mass **D+, Low** (k = 10, +0.14 [-0.09,
+0.38]; risk of bias now -1), power I. (b) S5N / S5R wording fix v1.41, bundled
with the post-audit re-extraction.

Tooling: the run context now exports S4 item 7 and each arm's role and
co-interventions (both missing since item 7 was added), and every pooled study
records its `claim_index`. `spot_audit.py` shows item 7, the contrast label and
co-interventions, picks the exact claim, can re-pool a dump with the current
code (`--extractions`), and states the decided pass rule.

## 2026-10-25 — S4 v1.40 creatine run 20261025_101638

Re-ran S4 only (item 7, attrition problem); everything else replayed from the
v1.39 cache, 710 s. Started after a09f109 and before e8974bb, so S5N / S5R are
still v1.39 and the `smd_from_p` route had nothing to read. 137 ok / 1 skipped
(no text) / 1 partial. **Strength B+, Moderate**, k = 12, +0.22 [+0.04, +0.41],
NOT TESTABLE (coverage 44 %, 6/6 overlaps); **lean mass D, Moderate**, k = 11,
+0.18 [-0.05, +0.40], PASS (69 %, width x0.9, 2/2); power I, k = 10. This is
the offline re-pool's result from the item-5 decision.

Item 7 across 138 studies: 1 (problem) 21, 0 54, null 63. Both Moderate letters
clear the risk-of-bias rule (≥ 50 % of the weight with no reported flaw) by a
small margin: strength 52.7 %, lean mass 50.6 %. Of strength's 4 "concerns"
trials, `doi:103390nu12061880` carries 28 % of the weight on item 7 = 1 alone,
so one more small trial flagged would drop strength to C+ (Low). It goes in the
spot audit.

The failed call is the usual S5N on `doi:101002acr22747` (rheumatoid arthritis
patients). Attempts 0 and 1 broke the schema with `se = 0` (schema: > 0);
attempt 2 returned `numbers` as a JSON string. It does not touch any grade: S3
reads `health_status: disease`, which is `different` from the healthy-adult
target, so the trial is refused as off-target anyway. It would matter for a
future disease-population grade. Also found: `tests/test_universal_negative_repair.py`
writes fake S8 failure files into the real `out/claude_failures/`.

## 2026-10-25 — p-value route, pass rules, display (founder)

Founder: decision 1 "make the change now", audit and stability pass rules
accepted, grade card shows the main letter. Built `effect_size._smd_from_p`
(route `smd_from_p`, `pool.ROUTE_RANK` 6, last): exact p + arm sizes + favoured
arm from a test S5N names `two_group_endpoint` / `two_group_change` (new
`p_test` field in S5N and S5R schemas; S5N, S5R v1.40 in AGENT_PROMPT_VERSION);
p -> t (n1 + n2 - 2 df) -> d -> Hedges' g, `sampling_variance_g`. Refused:
another or unstated test, crossover, unknown sign. `review.ROUTE_FIELDS` adds the
route, `p_test` joins MUST_CONFIRM. `evidence_v2` outcomes carry `sensitivity`
(estimate and letter without the route) when it is used.
tests/test_smd_from_p.py pins a hand-computed value (n = 20 + 20, p = 0.05:
g = 0.627). Next extraction re-runs S4, S5N and S5R only (about 400 calls).

## 2026-10-25 — decisions: attrition split (S4 v1.40), per-agent prompt versions

Founder: item 5 option "b plus c", and per-agent versions. `pool.rob_status`:
item 5 = 0 is "unclear"; item 7 (new, `item7_attrition_problem`) = 1 is
"concerns". S4 prompt and schema gain item 7 and item 5 becomes reporting-only;
`AGENT_PROMPT_VERSION = {"S4": "v1.40"}`, `prompt_version(agent)` in the cache key
and provenance; the invariant-3 hook accepts either bump. Unbumped agents keep
their keys, so the v1.39 cache still serves S3, S5-S8 (tests/test_agent_prompt_version.py).
Offline re-pool of 20261023_190836 under the rule (no item 7 in that run):
strength B+ Moderate, lean mass D Moderate, power I. Also found: the TS-parity
golden generator still built the pre-v1.37 top-level S7 shape, so regenerating
it silently dropped form and dose; fixed to arm rows, goldens byte-identical.

## 2026-10-25 — v1.39 creatine run 20261023_190836

Full re-extraction under v1.39 (S4 item 1, S5 splitting and naming, S6B example),
three sittings over 2026-10-20..23 (quota pauses; founder stop at 97/139 and
resume). 138/139 (1 no text; the usual S5N failure on `doi:101002acr22747`).
**Strength C+, Low**, k = 12, +0.22 [+0.04, +0.41], coverage 44 % (not testable,
6/6 overlaps); **lean mass D+, Low**, k = 11, +0.18 [-0.05, +0.40], PASS (69 %,
width x0.9); power I, k = 10. The S5 fixes recovered the left/right and fresh-MVC
trials (`doi:1010801550278320262633251`, `doi:1010801550278320232193556`,
`doi:101111sms14629`); two others left strength.

Risk of bias is now the swing domain. Under the 2026-10-20 rule, S4 item 5 = 0
is a reported flaw ("concerns"), and 59 % of the strength weight, 95 % of lean
mass, carries one. Item 5 is 0 when ANY of dropout < 20 %, per-arm numbers or
stated reasons is missing, so "4 of 36 withdrew for personal reasons" scores the
same as 30 % dropout. Offline re-pool of `out/run_v139_extractions.json`
(reproduces the run exactly) with item 5 = 0 read as "unclear": strength **B+,
Moderate**; lean mass **D, Moderate**; power unchanged. Founder call, raised
2026-10-25. S4 run-to-run (v1.38 vs v1.39 on the same 139 papers; only item 1's
prompt changed): item 2 changed on 15 studies, item 5 on 19.

Strength across the four recent runs: +0.29, +0.17, +0.18 (replay), +0.22; the
letter flips between "small" and "meaningful" because the estimate sits on the
0.2 SD threshold (`threshold_sensitive`).

## 2026-10-20 — v1.38 re-run 20261019_235728 (S5 full text); RoB rule; S4 item 1

The re-run (S5 on the full paper, cb54488) finished 138/139 (1 no text; one S5N
call failed again on `doi:101002acr22747`). Strength went **down**: C+ (k = 12,
+0.29) → **D+** (k = 11, +0.17 [-0.04, +0.38]), coverage 57 % → 38 %, not
testable; lean mass k = 9 → 11, +0.22 [-0.06, +0.50], I, still PASS (61 %);
power I. Against 20261017_222637, strength lost 5 trials and gained 3, almost
all through how S5 split or named outcomes, not through numbers:
left / right sides the paper reports separately were merged into one claim no
number could be read for (`doi:1010801550278320262633251`,
`doi:1010801550278320232193556`); a combined "leg press and chest press" claim
replaced the two 1RMs (`doi:103390nu12061880`); MVC named "before the time
trial" was mapped to recovery (`doi:101111sms14629`); and a 1RM measured only at
baseline (to set loads), which the slice run had wrongly pooled, was correctly
dropped (`doi:103390nu16091324`). Two same-measure effects also moved through
S5N re-reads (`doi:103390nu13072303` SQ-1RM g 1.21 → 0.57). The two runs' S5
inputs differed, so this is not a clean stability measurement, but it shows the
letter is fragile to claim splitting.

Founder decisions (DECISIONS "Decided"): risk of bias downgrades only for a
reported flaw (`pool.rob_status` adds "concerns" for incomplete attrition and
baseline imbalance; `grade.RULES["rob_no_flaw_weight_ok"]` replaces
`rob_low_weight_ok`). Cache-only replay of 20261019_235728 with the rule
(`out/replay/rob_v1020`, 4 cache misses): strength **C, Moderate**, k = 12,
+0.18 [+0.04, +0.31]; lean mass and power unchanged. S4 item 1 now counts any
named randomisation tool (`PROMPT_VERSION` v1.39; 7 of 86 zeros quoted one).
Decision 2 (S4 items 3 / 4) postponed. The spot audit joins METHOD §16
(`scripts/experiments/spot_audit.py`); its first sample already shows an S4
item 2 misread (`doi:103390nu14061140`: "double-blind" with a glucose placebo
scored 0, so rated high risk). Lean-mass MCID searched: none anchor-based
exists; recommendation to keep 0.2 SD (DECISIONS open 3).

Same day, also in v1.39 (founder: "make the changes to S5"): S5 collapses a
grid only onto a value the paper prints (left / right and separate tests stay
separate claims; a composite only when printed, and then with its parts), drops
baseline-only measures, and names the test, not its place in the session; S6B
gains the "fresh MVC before a time trial is muscle_strength" example. S5's
prompt + schema is 11,392 chars; it is in `FULL_TEXT_AGENTS`, so it still gets
the whole paper.

## 2026-10-18 — v1.38 creatine run 20261017_222637; S5 text-trim bug found

The run finished 138/139 studies (1 skipped for no text, 1 study with one failed
S5N call, `doi:101002acr22747`), ~3.6 h with 130 quota requeues. Benchmark:
**strength k = 12, C+** (+0.29 [+0.07, +0.50]) and **lean mass k = 9, D+**
(+0.17 [-0.14, +0.47]) both **PASS** (coverage 57 % / 69 %, 6/6 and 2/2
overlaps). Against the v1.36 replay: strength 10 → 12 (gained 4, including 2
of the 3 trials refused for the S5N SD gap; lost 2), lean mass 11 → 9 (lost 2),
power 10 → 12.

Every lost trial traces to one bug that v1.37 introduced: shortening the S5
prompt brought its prompt + schema to 9,775 chars, under the 12,000-char
`PROMPT_BUDGET_CHARS`, so `_fit_text` started trimming. S5 got 2,225 chars of
paper plus the tables, where v1.36 had sent the whole paper only because its
prompt exceeded the budget. It then missed outcomes it had listed before (hack
squat and bench 1RM in `doi:101249mss0000000000003202`, LBM in
`doi:10124901mss000024700232589ef`, muscle mass in `doi:103390nu12010193`, every
claim in `doi:1015191533428720030170026csaieo20co2`). Fix: S5 joins S4 in
`worker_payload.FULL_TEXT_AGENTS`; the selftest pins it. These grades are
therefore not the v1.38 baseline. A re-run re-extracts S5 (the payload is in the
cache key) and whatever follows from its claims; S3, S4, S7 and S8 are served
from cache.

S4 items 3 / 4 / 6 (open decision 2) across the 22 trials pooled for strength,
lean mass or power: item 4 is null in 22/22, item 3 null in 21/22 (1 yes), item 6
null 16, no 5, yes 1.

## 2026-10-17 — v1.38 run stopped: weekly limit not recognised as a quota hit

The first full v1.38 creatine run was stopped by the founder after ~900
failed calls (every agent, ~150 of 154 studies). Cause: the subscription's
weekly limit ("You've hit your weekly limit · resets 6am", api_error
`usage_limit_reached`) matched none of the quota strings, so each call was
retried 3x and the corpus loop never paused or requeued; 21 failed S6B calls
also left no trace and silently discarded their studies' claims. Fixes:
`worker_quota._quota_signal` is the one limit detector (adds "weekly limit",
`usage_limit`, any "<period> limit") and `claude_adapter._is_fatal` uses it;
a failed S6B is a recorded failure and a quota hit; `run_pipeline.py` logs
line-buffered. Failed calls are never cached, so nothing from the stopped run
needs cleaning; the re-run resumes from the smoke run's cache.

## 2026-10-17 — v1.37 smoke test: S5 schema failures fixed (PROMPT_VERSION v1.38)

A 2-study live smoke run of v1.37 lost S5 on one study (`isrctn68542582`,
PLA / GAA / GAA + CrM) to `max_turns` on all 3 attempts: twice the claims
array arrived as `{"claims": {"claims": [...]}}` (S5N did the same once and
passed on retry), once a claim carried an invented `control_arm_note`. Fixes:
`claude_adapter._recover_max_turns_wrapper` now flattens that exact redundant
container for any one array field (it did so only for S7 `arms`), then
schema-checks in full; S5 names its seven fields and forbids any other
(v1.38). The smoke run's report files were not kept.

## 2026-10-17 — coverage: what it counts; no abstracts, no outside sources

Branch `v2/coverage-decision`, merged into `Jans_attempt`. Docs only.

- Correction: benchmark coverage (`benchmark.coverage`) is pooled / (pooled +
  data-reason refusals) among trials the run READ. Abstract-only trials were
  never in it; DECISIONS item 4 and METHOD §16 had implied they lowered it.
- Count (replayed v1.36 run): strength 10 / 24 = 42 % — refused 7 figure-only,
  4 arm values without an SD, 2 incomplete statistics, 1 not a placebo
  contrast (12 more out of scope). 3 of the 4 no-SD trials are the S5N gap
  v1.37 targets; if they pool, 13 / 24 = 54 % (testable). Power 10 / 30 = 33 %
  (13 figure-only). Lean mass 11 / 17 = 65 %.
- Founder decision: no abstract-only extraction and no outside sources; the
  coverage rule stays.

## 2026-10-16 — v2 work item 10: extraction prompts trimmed (PROMPT_VERSION v1.37)

Branch `v2/prompt-cleanup`, merged into `Jans_attempt`. Takes effect at the
next extraction run (the bump re-extracts everything).

- **S5** (`s5_conclusion` → `s5_outcomes`) lists outcomes only: outcome,
  measure, timepoint, arm pair, primary flag, span. 440 → 108 lines. Its
  numbers fed no pooled effect in the replayed v1.36 run (S5N read 381 of 386
  mapped claims; the other 5 made no effect), so S5N is now the only number
  reader: `SP_NUMBERS_EXTRACTOR` and the S5 fallback are gone, and a claim S5N
  did not read is refused as "numbers not read (S5N call failed; re-run)".
- **S5N / S5R**: endpoint means are the post values, with the SD printed
  beside them. Measured on the v1.36 run: 35 claims had post_* filled and
  mean_* / sd_* empty (12 refused for it).
- **S3** drops `self_declared_underpowered` (and `eligibility._ineligible`
  its v14 refusal), `intervention_text`, `is_control` and the top-level
  `deficiency_status`; **S7** is arm rows only (the legacy top-level path in
  `dose._s7_for_claim` / `pool.study_form` removed); **S4** drops
  `unverifiable_items`, **S6B** `confidence`, **S8** two false v14 claims; the
  `extraction_version` contract tag is gone.
- Extraction prompts 1 091 → 739 lines. Also fixed: the stability experiment
  pointed at the deleted v14 run and compared S5 fields that no longer exist;
  `paper-verifier` asked the dropped underpowered question.
- **Verified:** re-pooling the dumped v1.36 extractions (`out/replay/step2`)
  with the new code gives a byte-identical `evidence_v2` block. Invariants,
  selftest, 167 Python tests, the prompt vitest pass.
- New open decision: S4 items 3, 4, 6 are extracted but unused (DECISIONS).

## 2026-10-16 — v2: MCIDs per ingredient; p-value effects deferred

Branch `v2/decisions-mcid-pvalue`, merged into `Jans_attempt`. Docs only.

- **MCIDs** (decided): sourced per ingredient as it is added, founder-approved;
  the flagged 0.2 SD default stands until then; natural-unit values keep their
  unit. First: vitamin C (METHOD §14, DECISIONS).
- **Effects from an exact p-value**: deferred by the founder; the dilemma
  (5 creatine pairs, pros/cons, recommendation "not now") is written out as
  open decision 1 in `docs/DECISIONS.md`.
- METHOD §8's population note updated to the 2026-10-16 decision.

## 2026-10-16 — v2 step 2: founder decisions on imprecision, populations, second reviewer

Branch `v2/step2-decisions`, merged into `Jans_attempt`.

- **Imprecision** (decision, work item 1): `grade.RULES` gains
  `ois_very_serious` = 200 (−2) and `ois_extremely_serious` = 100 (−3, GRADE
  2021 "extremely serious"). Replayed creatine run: muscle soreness and sleep
  quality (one 14-participant trial each) A → I; cognitive function, sleep
  duration, sleep onset Low → Very low (already I); no estimate or k changed.
  TS goldens regenerated (`scripts/golden_grade_v2.py`), parity tests pass.
- **Populations** (work item 5): keep excluding off-target populations for a
  healthy-adult product; separate population grades later.
- **Second reviewer** (work item 7): S5R on by default (`SP_SECOND_REVIEWER=0`
  turns it off); the run context records `second_reviewer`. The cache replay
  defaults it off, because runs before today did not have it.
- Open decisions are now: MCIDs for the remaining outcomes, effects from an
  exact p-value.

## 2026-10-16 — v2 step 1 (offline): items 2, 3, 6

Branch `v2/step1-offline`, merged into `Jans_attempt`. No model calls.

- **Item 2 (fetch failures):** `fulltext.fetch_xml` retries transport errors,
  429 and 5xx; a cited table that still cannot be fetched marks its claims
  `table_fetch_failed`, the pool refusal says so, and the run writes no report
  until a re-run fetches it (exit 3, like the usage-limit guard). While
  measuring item 3, 7 of 39 papers failed to fetch on the first try even with
  retries — the failure is common, not rare.
- **Item 3 (largest refusal), measured on the replayed v1.36 creatine run:**
  of 64 "no verified effect estimate and incomplete arm statistics": 40 have
  no outcome values in the text the reader got (20 checked to be figure- or
  text-only, 11 from non-PMC PDF/HTML copies, 7 unfetchable now, 1 in a
  table the reader missed), 12 post values without an SD, 5 only a p-value,
  5 numbers not verified. The span check now reads tables whose outcome label
  is a section-header row with one row per group underneath (4 trials
  recovered: strength k 9 → 10, power 9 → 10, lean mass 10 → 11, endurance
  1 → 2; letters unchanged; benchmark coverage strength 38 → 42 %, lean mass
  59 → 65 %, still PASS). The refusal now names the specific gap
  (`pool.unpoolable_detail`).
- **Item 6 (v14 claim-arm check):** not ported. It would refuse 9 of 49
  pooled effects, all valid between-arm contrasts computed from both arms'
  statistics; its objections concern the reported test. 6 of the 9 point
  against creatine, so porting it would bias grades upward.
- New open decision 5 (effects from an exact p-value). Item 10 now includes
  S5N leaving the SD empty for endpoint / post values.
- Gates: invariants, selftest, 166 Python tests; cache-only replay used as
  the regression check (baselines under `out/replay/`).

## 2026-10-15 — simplification: systematic reviews no longer retrieved; merged into Jans_attempt

Branch `simplify/no-sr-retrieval` (on `simplify/css`), then the whole
`simplify/*` chain fast-forwarded into `Jans_attempt`.

- Retrieval stopped searching for systematic reviews (up to 200 per
  ingredient, classified, deduplicated, publisher-looked-up and stored, but
  read by nothing since S2 was removed). A review record the trial search
  returns is now dropped after classification. Removed with it:
  `europepmc.hit_count` (unused), the review mode of `europepmc._query`,
  `SP_RETRIEVE_MAX_SYNTHESES`. If forest-plot reading is built later, it gets a
  targeted fetch of its own.
- Verified: a fresh retrieval of creatine (intervention scope) into separate
  databases before and after stores the same 390 trials with every field
  identical (only the 74 review rows are gone); the cache-only replay of the
  v1.36 run gives byte-identical `evidence_v2` and extractions. Invariants,
  selftest, 156 Python tests.
- The simplification (A–H, CSS, reviews) is complete.

## 2026-10-15 — simplification: dead CSS removed; baseline is Jans_attempt

Branch `simplify/css` (on `simplify/docs`).

- Removed every CSS rule that could no longer match (~165 class selectors left
  by the Ledger, the dashboard, the v14 dose bars and outcome tabs), 17 unused
  custom properties and the comments describing deleted rules; stylesheets
  1190 -> 722 lines. `scan-ledger-result.css` renamed `scan-result.css`.
- Verified: the computed style and box of every element in 44 page states
  (`/`, `/methodology`, 404 and every `/scan` state incl. opened details, at 390
  and 1280 px) recorded before and after — byte-identical. Typecheck, lint, 212
  vitest, knip, build, 14 Playwright / axe tests.
- Founder: work as if `origin/main` did not exist; `Jans_attempt` is the
  baseline until the big merge. Prompt clean-up (left item 4 below) moved to
  the v2 work list (`docs/DECISIONS.md` #10).

## 2026-10-15 — simplification H: docs consolidated; what is left before merging

Branch `simplify/docs` (on `simplify/app-v2-off`), not merged.

- Current docs, one per topic: `docs/METHOD.md` (new; `EVIDENCE_METHOD.md` +
  the still-valid parts of `SPEC.md`, section-numbered), `docs/PIPELINE.md`
  (rewritten), `docs/APP.md` (`SYSTEM_DESIGN.md` cut to the current app; §7 and
  §11 keep their numbers), `docs/DECISIONS.md` (`REVIEW_PENDING.md` cut to open
  v2 decisions, the v2 work list and decided items), `README.md`, `AGENTS.md`
  (its contradictory push rules reconciled: branch first, `main` deploys).
- Archived: `SPEC.md` → `history/v14-spec.md`, `ANCHORS.md` + `anchors.csv` →
  `history/v14-anchors.*` (a shopping list for v2 benchmark rows, including
  negative controls). Deleted from history: the four raw competitor briefs, the
  Ledger notes (rubric, large-effect audit, effect ladder), the launch review,
  the v14 universal-negative incident ledger + its JSON and test, the old team
  changelog (its one cited DeepSeek quirk moved into the code comments).
- Every code citation of a removed doc now points at `METHOD §N` / `APP §N` /
  `DECISIONS`; misleading v14 wording fixed in docstrings and two user-visible
  strings (site title/description, the literature-orientation disclaimer).
  `schemas/ecu.json` and `fulltext.looks_like_included_studies` (v14/SR only)
  removed; the compatibility section no longer claims an "Evidence run" basis.
  `scripts/design_shots.mjs` works again (Ledger shots removed).
- New `scripts/replay_from_cache.py` (cache-only replay + compare): confirms
  E/F/G/H left `evidence_v2` byte-identical (900 cache hits, 5 known misses).
- Corrections found while writing METHOD: the registry rule DOES downgrade
  (`registry_bias.py` docstring said it did not); the 400-participant OIS rule
  exists, but costs only one level, which is why a 14-participant trial grades A.
- Gates: invariants, selftest (178), 156 Python tests, typecheck, lint, 212
  vitest, build.

**Left before merging** (founder decisions marked):

1. **`origin/main` has moved on (founder / team).** Since the branch point
   (`d9cedc4`, 2026-09-22) `main` gained 68 commits (~52k lines: the live
   research worker, live result card, research-jobs SQL, scan-history UI,
   localisation) that `Jans_attempt` and these branches do not contain, and
   that partly build on what was removed here (the Ledger-style card,
   `research_audit` prompts, `SYSTEM_DESIGN.md`). Merging needs a decision on
   how the two lines combine before any conflict is resolved.
2. Dead CSS: ~175 class selectors no component references (`ab.css`, `scan.css`,
   `scan-ledger-result.css`, `base.css`); prune with a before/after screenshot
   comparison (`scripts/design_shots.mjs`).
3. Retrieval still fetches up to 200 systematic reviews per ingredient,
   classifies them and looks up their publishers, but nothing reads them since
   S2 was removed. Remove (replay-gated) or keep for future forest-plot work
   (founder).
4. Prompts still carry v14 wording and fields only v14 read (e.g. S5's
   direction/magnitude labels, "form arc" in `s7_form.md`). Editing them needs a
   `PROMPT_VERSION` bump = full re-extraction, so bundle it with the next
   re-extraction in the v2 work list.

## 2026-10-15 — simplification E/F/G: dashboard dropped, grading switched off in the app

Branch `simplify/app-v2-off` (on `simplify/v2-only`), not merged.

- E: `/runs` and `/runs/<id>` pages, `lib/dashboard`, the run components,
  `scripts/dashboard_artifact.py`, `schemas/dashboard_run_v1.schema.json`,
  `reports/run_statuses.json`, every `*_dashboard.json`, `archive_reports.py`
  and the v14 run `20260904_185830` deleted. Runs now write summary, full and
  context only; `benchmark_v2.py compare` and `grade-v2.ts` read `_context.json`.
  Report push is opt-in (`SP_AUTO_PUSH=1`).
- F: v14 TS ports (`scoring.ts`, `product-score.ts`, `dose-effectiveness.ts`),
  the Evidence Ledger (`lib/evidence-ledger`, its card, audits, research
  prompts/schemas), `/design-lab`, `/tests/supplements` and the grade card
  removed. `/scan` answers `not_graded` for every supported product and shows
  "Evidence grades are not active yet" on the landing screen and every result.
  The model orientation (evidence prior) now runs for every product; its dose
  reading is words only (the v14 closeness ramp is gone). `grade-v2.ts` kept,
  not connected. `/methodology` rewritten as a short "how we will grade" page.
- G: e2e routes reduced to `/`, `/scan`, `/methodology`, 404; the app CI
  workflow no longer re-runs the Python selftest and triggers on app paths
  only; `score-tracer` agent deleted, `run-triage` rewritten for v2; unused
  deps (marked, sanitize-html, zod, @testing-library/dom) removed; vocab dose
  conversion re-pinned to Python goldens (`golden_vocab_parity.json`).
- Gates: invariants, selftest, 157 Python tests, typecheck, lint, 212 vitest,
  knip clean, production build (8 routes, was 226), 14 Playwright/axe tests.

## 2026-10-15 — simplification: evidence method v2 only

Founder decision: commit to v2; retire v14. Branches `simplify/a-dead-weight`
(section A) and `simplify/v2-only` (B–D), not merged to `main`.

- A: 7 closed history docs (audits, demo plan, handoff, design notes) and the
  dead `oa.referenced_dois` alias deleted.
- v14 recorded in `docs/history/v14-scoring-model.md`; local tag `v14-final`
  (`967f997`) holds the last tree with v14 intact.
- Removed: v14 scoring (`scoring`, `arcs`, `donut`, `calibration`, `preview`,
  `effect_s`, `assemble`, `product_score`, `claim_arms`; v14 dose bands), the
  SR route (`synthesis`, `synthesis_bridge`, S2, `--with-sr`), the table route
  (S1, S5T, `worker_shadow`, `effect_harvest`), per-claim S6 (S6B was the only
  path used), Grok (`grok_adapter`, `--grok`), the CLI label scorer
  (`label_adapter`, `scripts/analyze_label.py`), `--demo`, the v14 score stage,
  ECU storage tables, `rescore_run.py`, `golden_parity.py`, six v14
  experiments. `_s7_for_claim` / `study_dose` moved to `pipeline/dose.py`
  unchanged; the arm-label helpers into `eligibility.py`.
- Report: the summary now prints the v2 grade table and refusal reasons
  (it never showed v2 before); `scoring_model:` stamps `evidence-v2`.
  Invariant-4 watcher and hook now watch the v2 rules.
- Verified: a cache-only replay of the v1.36 creatine run (model calls
  blocked; 955 cache hits) gives byte-identical `evidence_v2` and extractions
  before and after the removal. Gates: invariants, selftest (179 checks), 171
  Python tests, affected vitest suites, v2 goldens unchanged.
- Found while verifying (for the v2 algorithm pass): the replay grades
  strength k = 9 C- where the stored `20261014_185045` says k = 7 I — two
  trials' table numbers failed to verify in the original run (live table fetch
  at span-check time). A single trial can earn an A (muscle soreness, sleep
  quality: k = 1). v14's claim-level arm firewall never ran in v2.

## 2026-10-13 — repo cleanup (founder-approved list)

- Deleted: 3 superseded runs (20261005_080012, 20261005_224647,
  20261012_102130; ~14 MB, in git history) + their INDEX rows;
  `pipeline_v2_demo.excalidraw`, `scripts/write_demo_diagram.py`,
  `scripts/write_demo_report.py`; `scripts/experiments/poolability.py`,
  `pool_shadow.py`, `v2_preview.py`, `sr_table_coverage.py`; the v13 shadow
  (`pipeline/v13_shadow.py`, `SP_V13_SHADOW`, its score/dashboard writers);
  `run_coverage.py`, `run_sr_inheritance.py`; `next-env.d.ts` untracked
  (gitignored). Dashboard schemas still accept an optional `v13_shadow` key
  (old artifacts carry it); `EVIDENCE_V2_RUNS_DIR` stays as a test override.
- Table route (S1 + S5T) switched OFF by default (`SP_NUMERIC_TABLES=1` turns it
  on): 277/277 v2 claims took S5N's numbers. Code kept until the v1.36 re-run
  confirms v2 is unchanged (it still writes into v14's S5 claims).
- CLAUDE.md "Current state" / "Next" rewritten (stale Phase-1 snapshot, done
  retrieval item, overtaken S7 replay item, changelog paragraph moved out).
- Gates: 193 Python tests, selftest, invariants; typecheck, lint, 506 vitest,
  knip clean.

## 2026-10-13 — fixes #1 #3 #6 #8 (v1.36); off-target populations deferred

- #1 S4 gets the FULL text (`worker_payload.FULL_TEXT_AGENTS`): it was sent a
  6,248-char head + tail and missed the methods (randomisation, blinding).
- #3 Registry: patient trials (healthyVolunteers = False) are reported as
  `off_target_population`, not unpublished (fields now requested from
  ClinicalTrials.gov). Projected on 20261013_072633: strength unpublished 6 -> 1,
  lean 10 -> 7 (vs 7 pooled: still -1). Title matching was audited and not
  automated (too noisy; NCT05109039 likely = Brooks 2023).
- #6 Audit of 88 no-effect claims: 49 no numbers read (22 PDF/HTML text, 24 no
  numeric table, ~1 real reader miss), 21 span-check rejections -- fixed the
  glued-decimal tokenizer ("PRE33.90"), clearing 8 fully + 1 partly.
- #8 S5 v1.36 reports matched add-on pairs (ingredient + X vs X) as their own
  claims. The bump invalidates every agent's cache: next run is a full
  re-extraction.
- #7 off-target populations stay excluded; recorded as open item 0b in
  REVIEW_PENDING. 193 Python tests.

## 2026-10-12 — RoB semantics and registry publication check fixed (founder)

- `pool.rob_status` reads S4's own meanings: HIGH only when blinding/placebo is
  missing; an undescribed randomisation method or incomplete attrition
  reporting is "unclear". `REVIEW_PENDING.md` #0 amended.
- Registry: a flagged "unpublished" trial that a primary (non-review,
  non-protocol) Europe PMC paper cites by NCT id counts as `published_unlinked`
  (`europepmc.publications_for_registration`; failed lookups stay counted).
  Audit of creatine strength: 5 of 11 "unpublished" had such papers.
- 190 Python tests. Re-run 20261013_072633: **strength I -> C+** (k=9,
  +0.31 [+0.06, +0.55]; 6 unpublished vs 9 pooled); power and muscular
  endurance RoB -2 -> -1; lean D+ unchanged (10 unpublished vs 7 pooled).

## 2026-10-12 — all-outcomes run (20261012_102130); review-table route measured

- Review tables (`scripts/experiments/sr_table_coverage.py`): ~8 unreadable
  trials gain real per-arm rows (6 strength, all one review); one checked row
  used the wrong comparator. Not built; at most a sensitivity estimate later.
- All-outcomes run: strength k=9, +0.31 [+0.06, +0.55] (meaningful, Very low
  -> I); lean k=7 D+; power k=8 I; 15 more outcomes, mostly k <= 3. Benchmark:
  strength precision passes, coverage 38 %. No kidney outcome in the vocab.
- Found: `pool.rob_status` misreads S4's "method not described" (0) as
  "inadequate" (high RoB). Measured impact in the measurements note.

## 2026-10-06 — intervention-scope creatine run (20261005_224647)

- 139 studies (40 new); resumed once after a memory-pressure stop. Strength
  k=7 +0.27 [-0.13, 0.67] (I), lean k=8 +0.17 (D+), power k=8 +0.05 (I).
  Benchmark: lean SMD pass; strength not testable (coverage 33 %, 2.1x).
- 40 new studies -> 15 effect claims -> ~1 pooled trial per outcome: most new
  claims are other endpoints or off-target populations. The limit is now the
  readable open-access literature (295/386 RCTs abstract-only).

## 2026-10-05 — poolability: where the trials went; two fixes

- Offline analysis of 20261005_080012 (extractions replayed from the LLM cache
  with model calls blocked): 134 mapped claims -> 57 effects -> 33 trial-outcome
  pairs -> 17 pooled. Losses: 22 claims with no printed numbers, 13 missing an
  arm n, 13 pairs correctly refused as combinations, 3 off-target populations.
  The corpus (99 studies) is the binding limit, not extraction.
- Founder-approved fixes: arm n from S3 (`span_check.fill_arm_n`) and claim-level
  matched add-on contrasts (`eligibility.matched_addon_claim`); v2 only.
  Strength k 6, lean k 7 (letter D), power k 7. 187 Python tests.

## 2026-10-05 — first full v2 creatine run (20261005_080012)

- 98/99 studies extracted, 0 partial failures, ~18 h (usage-limit pauses);
  crash in `_agent_stats` on S5N's list `_meta` fixed (4d81a7d), re-run from
  cache. Auto-report pushed to `origin/Jans_attempt` only.
- v2: strength k=5 g=+0.17 [-0.43, 0.77], lean k=5 +0.04, power k=5 -0.04,
  endurance k=2 -0.14; every letter I. 17/17 pooled trials reviewer-agreed.
  Benchmark: lean SMD pass; strength not testable (coverage 38 %, width 3.1x).
  Details: measurements note, "First full v2 creatine run".

## 2026-10-04 — benchmark pass rule; creatine v2 re-extraction started

- Founder decisions recorded in `docs/REVIEW_PENDING.md` #0: branch only,
  benchmark pass rule (coverage ≥ 50 %, CI width ≤ 2× median published, overlap
  > half; else not testable), same scope as 20260904_185830, reviewer
  disagreements excluded.
- `pipeline/benchmark.verdicts` + `RULES`, verdict block in
  `scripts/benchmark_v2.py compare`; 5 new tests (175 Python tests).
- First full-run attempt stopped by Claude Code under memory pressure (PDF
  stage, no model calls, nothing written). Added: incomplete-run guard (a run
  still carrying usage-limit failures after the 8 h pause budget stops before
  scoring, exit 3, no report) and `out/checkpoints/<ingredient>_<form>.json`
  (per-study progress, rewritten after each study). Resume = same command
  (cache). `docs/PIPELINE.md` Step 3; `tests/test_run_checkpoint.py`
  (179 Python tests).

## 2026-10-03 — S7 max_turns fixed; v2 benchmark (step 3); effect_unit (v1.35)

- S7 `max_turns`: optional arm `confidence` / `salt_family`; S5 `effect_unit`
  cap 60 (loosen-only, no bump). Verified by RSMOKE6 `--resume`.
- Benchmark: `vocab/benchmarks.json` (19 rows, 10 meta-analyses, verbatim
  quotes), `pipeline/benchmark.py` (offline, like-for-like CI overlap),
  `scripts/benchmark_v2.py verify|compare`, `tests/test_benchmark.py`.
  `verify`: 19/19. The 2026-08-11 PUBLISHED table had 3 misattributed rows
  (10.3390/nu17020238, no meta-analysis); excluded and annotated.
- v1.35: S5N / S5R `effect_unit` = unit only (RSMOKE6 wrote measure names).
  RSMOKE7: 0 failed agents, units clean; an endpoint arm's mean is now read
  from its verified post value when only `post_*` is filled (FFM claim).
- Gates: invariants, selftest, 170 Python tests.

## 2026-10-03 — S5N per-claim numbers extractor (v1.32-v1.34)

- New agent S5N (`prompts/s5_numbers.md`, `schemas/s5_numbers.json`, tier B
  Sonnet): reviewer 1 for v2 numbers on every mapped claim, chunked 8 per call
  (`SP_S5N_CHUNK`), blind to S5's numbers and estimand; picks the estimand the
  paper prints in full. `pipeline/review.numbers_claim` replaces S5's numbers
  (never mixes); pool / reviewer read `numbers_v2.claim`. Fallback to S5's
  numbers (`reader: "S5"`) on omission or failure. On by default,
  `SP_NUMBERS_EXTRACTOR=0` off. S5R refuses S5N's model too.
- Verified: invariants, selftest, 138 Python tests (12 new in
  `tests/test_numbers_extractor.py`).
- Smoke RSMOKE4: 0/12 effects, but S5N's readings are correct; the losses are
  arm-per-row span coverage and per-arm SE / CI instead of SD. Measurements
  note, "S5N numbers extractor smoke test".
- v1.33: both arm rows quoted, single row label; per-arm SE / CI fields in
  S5N and S5R; deterministic SD derivation (Cochrane §6.5.2.2,
  `arm_stats_derived`, flagged, ranked after printed SDs). 147 Python tests.
- Smoke RSMOKE5: **7/11 effects, reviewer agreed on all 7**; the other 4 are
  correct refusals. Two open validity issues (swapped table cells; endpoint
  values under baseline imbalance) -- measurements note, "RSMOKE5".
- v1.34 (founder): printed-table consistency guard (change must equal post −
  pre; refuses) and baseline imbalance (endpoint gap > effect -> flag + RoB
  capped at "unclear"; downgrades, never refuses). Readers copy `pre_*` /
  `post_*`. 157 Python tests. RSMOKE6: the swapped DJ/CMJ cells are refused,
  FFM flagged; 5/13 effects, all agreed; 2 S7 `max_turns`.
- S7 `max_turns` root cause: arms carried the top-level `confidence` /
  `salt_family` (the prompt asks for them; the arm schema refused them) -- 6 of
  the 7 S7 failures across A, B and the smokes. Arm items now accept both,
  optional; S5 `effect_unit` cap 40 -> 60 (its one failure). Loosen-only, so no
  `PROMPT_VERSION` bump (headroom precedent). Verified: RSMOKE6 `--resume`
  re-ran the 2 failed S7 calls, 0 failures, every arm carries both fields.

## 2026-10-03 — dose rule relaxed; reviewer fixed; re-extraction held back

- Founder: dose indirectness only for `below_50` / `above_200`
  (`grade.OFF_DOSE`, TS `OFF_DOSE`, goldens regenerated).
- Second reviewer made route-aware (`review.ROUTE_FIELDS`, `MUST_CONFIRM`),
  sent only effect-making claims, told the estimand and what `found` means
  (v1.30). S5 told to copy arm values, never compute them (v1.31).
- Three smoke runs (14 studies, ~150 calls): 0 of 13 mapped claims made an
  effect after the fixes, so the full creatine re-extraction was NOT started.
  Details and the proposed per-claim numbers extractor:
  `2026-10-03-phase1-measurements.md` "Pre-re-extraction smoke tests".

## 2026-10-03 — v2 end to end: S5 claim rule (v1.29), run stage, app port, grade card

- **S5 unit** is one claim per separately reported measure (grids still
  collapse; whole-body lean mass first); `_shared.md` forbids undefined
  properties. `PROMPT_VERSION` v1.28 -> v1.29 (cache invalidated; the creatine
  re-extraction needed it anyway). Pool picks one claim per trial by a fixed
  `measure_hierarchy` (vocab/outcome.json) before primary/route/order: on the
  A/B pair, same-endpoint effects now agree 7/7 with max difference 0.0.
- **Run stage** `bsproof/run/evidence.py` -> `pipeline/evidence_v2.py`: pool +
  GRADE + registry check, stored as `evidence_v2` in the context and dashboard
  artifact (JSON schema + zod both declare it). `grade.py` split into
  `base_domains` (stored) + `indirectness` (per product); Python's own letter is
  composed from the same halves (`grade_record` / `letter_from_record`).
- **App** `lib/analyze/grade-v2.ts`: re-matches stored trials to the scanned
  form and ELEMENTAL daily dose; one run grades every form of the ingredient.
  Pinned to Python by `tests/golden_grade_v2.json` (`scripts/golden_grade_v2.py`,
  7 products, letters A/B/D-/F/I). Scan responses carry `evidence_v2`.
- **UI** `components/scan/grade-card.tsx`: letter per outcome, every downgrade
  with its reason; replaces the Ledger card only when a run carries the block.
  Dev preview: `scripts/experiments/v2_preview.py` + `EVIDENCE_V2_RUNS_DIR`
  (ignored in production).
- Found by the scan test: 5 g monohydrate = ~4.4 g creatine, which is
  `low_50_99` against 5 g trials and so counts as off-dose (one level). Raised
  in `docs/REVIEW_PENDING.md` #0.
- Gates: invariants, selftest, 123 Python tests, 506 vitest, typecheck, lint,
  production build. Playwright not run.

## 2026-10-03 — founder decisions on REVIEW_PENDING #0; run B resumed

- Founder accepted the GRADE thresholds, both policy choices and the MCID table
  "for now, may revisit" (`vocab/outcome.json` `"approved": true`); reviewer =
  Opus, 1 % tolerance; registry rule implemented: −1 publication bias when
  registered-unpublished ≥ pooled trials (`grade.RULES["registry_unpublished_ratio"]`,
  never stacked on Egger).
- `extraction_stability.py run --resume` now redoes studies with failed agents
  (successful agents replay from the run's own cache) and stops at the first
  quota hit instead of recording quota failures. Run B's first pass is kept as
  `out/stability/B_firstpass.json` / `cache_B_firstpass.sqlite`.
- **Run B completed** (18 studies, 342 s, no quota hit). Methods facts
  reproduce well (kappa 0.5–1.0); same-endpoint numbers are identical across
  runs; the instability is which endpoints become poolable (claim splitting,
  endpoint choice, S3 failure cascade). Full numbers:
  `2026-10-03-phase1-measurements.md` "Phase 1b result".

## 2026-10-03 — v2: second reviewer, MCID proposal, crossover, dose, registry (shadow)

- **Second reviewer** (`pipeline/review.py`, agent `S5R`, tier `R` =
  `claude-opus-5`, `SP_MODEL_R`): one call per study re-reads every mapped claim
  with span-verified numbers, blind to S5's numbers. Deterministic rule: any
  conflict refuses the claim for human adjudication (`review_v2.adjudication`);
  unconfirmed numbers are dropped; never averaged. `call()` refuses a reviewer
  model equal to S5's. Off by default (`SP_SECOND_REVIEWER=1`); no model calls
  were made. New prompt/schema `s5_review`; `PROMPT_VERSION` NOT bumped (a new
  agent has its own cache keys; bumping would invalidate ~1000 extractions).
- **MCIDs proposed**, unapproved, in `vocab/outcome.json`: performance outcomes
  0.2 SD (Hopkins 2004, quoted), lean mass 0.2 SD convention (Europe PMC search
  found no healthy-adult MCID); grip 5.0–6.5 kg (Bohannon 2019) recorded for
  sensitivity. `grade()` uses a value only when `"approved": true`.
- **Crossover** (`effect_size.py`): arm stats as if parallel (Cochrane §23.2.6),
  paired MD+CI kept, crossover SMD refused; pool counts crossover n once.
- **Dose indirectness** (`grade.py`, `pool.dose_match_tier`): SPEC §8 tiers
  against each trial's dose, −1 when > 50 % of the weight is off-dose.
- **Registry** (`sources/clinicaltrials.search_completed`,
  `pipeline/registry_bias.py`, `pool_shadow.py --registry`): measured on
  creatine — 207 completed hits, 112 name creatine as an intervention; possibly
  unpublished (upper bound): strength 16/21, power 6/7, lean mass 19/25,
  endurance 7/10. Reported, not downgraded (founder call).
- Gates: invariants ok, selftest ALL PASSED, 117 Python tests.

## 2026-10-03 — evidence method v2: GRADE certainty + letter grades (shadow)

`pipeline/grade.py`: GRADE certainty per outcome (start High for RCTs, Low
otherwise; downgrades for risk of bias, inconsistency, imprecision incl. the 400-
participant information size, indirectness by product form, publication bias via
Egger at ≥ 10 trials; each with its reason; domains it cannot assess are listed),
§4 benefit categories plus "inconclusive" → I, the founder-approved letter table,
re-grading at M/2 and 2M with a threshold-sensitivity flag, MCID read from
`vocab/outcome.json` (`mcid`) else 0.2 SD flagged. `pipeline/pool.py` now carries
n, risk of bias (`rob_status` from S4), the tested arm's form (`study_form` —
S7's top-level form is usually null since v1.24, found on run A) and population
tier per study. Run A: every outcome grades I (sparse, high-risk, imprecise) —
the honest result for that sample. Thresholds listed for founder review in
`docs/REVIEW_PENDING.md` #0. Tests: `tests/test_grade.py` (16), `tests/test_pool.py` (7).

## 2026-10-03 — `max_turns` failures diagnosed and fixed; v2 shadow pooling

- **Diagnosis:** unrecovered `max_turns` failures were free-text fields slightly
  over their schema `maxLength` (captured on S1 `rationale`, S7 arm
  `evidence_span`), not a transport wrapper. Fix: free-text limits raised ~1.5–2x
  in six S-schemas, identifier fields unchanged, prompts unchanged, no
  `PROMPT_VERSION` bump (looser limits cannot stale a cache; reasoning beside the
  constant). Adapter records `failure_shape` + raw stream for every unrecovered
  failure. Test: `tests/test_schema_headroom.py`.
- **Shadow pooling** `pipeline/pool.py`: per outcome, v2 eligibility (scope
  refusals minus the underpowered one), stored population policy, one effect per
  study (primary first, then route rank), REML + Hartung–Knapp (k ≥ 3), single
  study not pooled, natural-unit pool only for one shared unit, estimand mix and
  leave-one-out reported, every refusal counted. Tests `tests/test_pool.py`;
  report `scripts/experiments/pool_shadow.py`. On run A (25 studies): muscle power
  k=2, g = +0.28 [−0.37, +0.94]; strength k=0 (4 off-target populations,
  2 combinations, 3 unverified). Not a production score.
- Stability run B hit the session limit; comparison invalid, rerun pending.

## 2026-10-03 — evidence method v2, Phase 2 step 1: span check + effect sizes

Found first: the S5 schema already requires per-arm n / mean / SD / SE, CI
level, estimand and table provenance (the v1.24 contract), and the switched-off
v13 shadow path already had a conservative table route (deterministic
candidates + S5T selector + cell-for-cell validation). No prompt changed, so no
`PROMPT_VERSION` bump.

- `pipeline/span_check.py`: every numeric claim field must be printed in the
  claim's quote, in its cited table row (arm-per-row tables checked per arm), or
  — for n only — in the matching S3 arm; otherwise refused. Handles Unicode
  minus, en-dash ranges, decimal commas after 0, printed precision; a sign that
  only came from words is flagged.
- `pipeline/effect_size.py`: verified numbers → benefit-positive effect + variance
  via ranked routes (arm_stats → Hedges' g + mean difference; reported SMD + CI /
  exact p / n; reported MD + CI). Refuses non-parallel designs, ratios and
  relative percents, "favours neither", unoriented outcomes, % arm values.
- `bsproof/workers.py`: table route ON by default (`SP_NUMERIC_TABLES=0` turns it
  off); `numbers_v2` verification attached to every mapped outcome. v14 reads none
  of it — all v14 baselines unchanged.
- `bsproof/run/extract.py`: the per-study run record now keeps the arm-level
  fields and S3 arm sizes (it dropped them, which made Phase 1a part 1
  undercount).
- Live check on doi:10.1080/15502783.2022.2108683 caught two real defects, both
  fixed and pinned by tests: arm-per-row tables (control row never matched) and
  the decimal comma "0,001". After the fix all four jump outcomes produce
  Hedges' g from table-verified change scores (e.g. squat jump g = 0.30, hand
  re-computed).
Tests: `tests/test_effect_size.py` (16).

## 2026-10-03 — evidence method v2 adopted; Phase 1a measured

Founder decisions recorded in `docs/EVIDENCE_METHOD.md` §9 (adopted; §4 grade
table; MCID policy delegated → §5 source hierarchy + sensitivity, values still
need approval; Evidence Ledger keep-then-retire; second reviewer = a second
Claude model for now, different-vendor reviewer as future work; vitamin C next).
`REVIEW_PENDING.md` #0 resolved.

Phase 1a (`scripts/experiments/poolability.py`, no model calls): 79 of 85 PMC
full texts (93%) report arm-level mean ± SD/SEM or CIs, but current extractions
make only 10/37 strength, 4/32 power, 6/25 lean-mass and 1/19 endurance trials
poolable. Phase 1b harness `scripts/experiments/extraction_stability.py` built and
unit-tested; a 1-study live smoke already showed run-to-run differences (S7
`max_turns` failure, one direction flip). Full 25-study run pending (solo).
Details: `docs/history/2026-10-03-phase1-measurements.md`.

## 2026-10-03 — evidence method v2 proposed

`docs/EVIDENCE_METHOD.md`: a proposal to replace the v14 aggregation with a
Cochrane-style pipeline — arm-level numeric extraction with dual independent
extraction and span checks, Hedges' g / mean differences, REML random-effects
pooling with Hartung–Knapp CIs and prediction intervals (the existing
`pipeline/meta_effects.py`), GRADE certainty (form/dose/population mismatch as
indirectness), per-outcome MCIDs, and letter grades from a fixed
(benefit × certainty) table with "I" for insufficient evidence. Validation by
run-to-run agreement and benchmarking against published meta-analyses. Pointers
added to `CLAUDE.md`, `docs/SPEC.md`, `README.md`; the six founder decisions are
`docs/REVIEW_PENDING.md` #0. No code or score changed.

## 2026-10-03 — blank env vars no longer break the model call

A local `/scan` failed with "label read: could not reach the model API:
TypeError: Failed to parse URL from". `.env.local` had been copied from
`.env.example`, which lists `MODEL_API_URL=`, `LABEL_MODEL=`, `TEXT_MODEL=` with
empty values; `lib/analyze/llm.ts` read them with `??`, so "" won over the
DeepSeek default and fetch got an empty URL. Blank or whitespace values now
count as unset (`envValue()`), as the API keys already did. Pinned by
`tests/llm-env.test.ts`. No prompt, model choice or scoring changed.

## 2026-10-03 — /tester retired, run_pipeline split, dashboard legacy paths

**Retired `/tester` and `POST /api/analyze-label`** (the pre-/scan analyzer):
deleted the page, the route, `components/label-analyzer.tsx` and the
analyzer stylesheet. The run archive `/tester` carried moved to a new `/runs`
index (same content, run-page header); the run pages' "Runs" breadcrumb now
points there instead of the waitlist. The `.la-*` rules /scan still renders
moved into `app/styles/scan.css` in cascade order; dead census, hero and
tester rules were removed. E2E and unit tests retargeted to `/runs`; /tester
and /api/analyze-label are pinned as 404. Also added the missing
`prompts/literature_warnings.md` + schema to `/api/scan`'s file tracing (they
are read at request time). Verified: /scan screenshots 46/48 byte-identical,
the other two differ only in animation frames; page heights identical.

**`run_pipeline.py` 1,051 → 113 lines.** Stages moved to `bsproof/run/`
(options, corpus, extract, score, report); helpers and stage bodies moved
verbatim. Hand-rolled flag parsing → argparse (`--help` now exists; an unknown
flag is an error instead of becoming the ingredient). `tests/test_run_options.py`
keeps the old parser as an oracle over 16 argv cases. Verified: CLI edge cases
identical, wiring run identical bar network lines, all deterministic baselines,
and an offline smoke of the Claude production path with a fake adapter
(backend selection, S2–S8 calls, SR gate, report mode `claude-sr-top5-broad`).

**Dashboard legacy paths.** Measured with coverage over the real retained data.
Removed: rendering context-only runs (none remain; now quarantined with a
reason) and `scoringModelFromReport` (back-filled a scoring model from .md
reports and `reports/archive/` for pre-stamp contexts). Kept on purpose: the
context cross-check (every run still writes a context), `usageFromSpeedReport`
(the only usage source for a future Grok run) and the provider fallback.

**Found, not changed:** a TYPED creatine monohydrate 4000 mg × 1/day never gets
the retained Evidence Ledger audit — the manual path builds no `actives` list
and the exact matcher requires exactly one. Product decision.

## 2026-10-03 — effect-research version mismatch resolved

`prompts/effect_research.md` said `effect-research-v0.3` while
`EFFECT_RESEARCH_PROMPT_VERSION` and `schemas/effect_research.json` said `v0.2`
(the prompt was reworded and bumped in 46936c9 without the constant). The
output contract has not changed since v0.2, and the three retained files are
stamped v0.2 because that is what produced them. Fix, same pattern as
`research_audit`: prompt + constant → `effect-research-v0.4` (file references
repointed, no instruction changed); validator and schema accept exactly
`ACCEPTED_EFFECT_RESEARCH_VERSIONS` = v0.2 and the current version. New tests
pin that the retained file keeps v0.2, that the current version validates, that
v0.3 (never produced) is refused, and that the constant equals the version
printed in the prompt. No model call was made; no cache exists for this prompt.

## 2026-10-03 — repository cleanup, step 4: tooling, CI, dead code, structure

**Small items.** `reports/latest*.md` dropped (writers no longer create them;
`INDEX.md` header aligned with what the writers prepend). Unused e2e helpers
removed (lint is clean). Six experiment scripts moved to
`scripts/experiments/` with a README of what each measured; references updated.

**CI.** `dashboard.yml` skips docs-only pushes (`docs/**`, top-level `*.md`,
experiments, the diagram, `.claude/**` — never `prompts/` or `reports/`, which
the app reads), runs nightly and on demand, and prints a non-blocking `knip`
report. `selftest.yml` runs only on Python-relevant paths, now also runs the 48
`tests/*.py` (never run in CI before) and a non-blocking `vulture` report. With
one retained run the browser suite is 52 tests / ~25 s, so no smoke split.

**Dead code.** `knip` (pinned devDependency, `knip.json`, `npm run knip`) is
clean: removed 4 dead exports, 2 stale re-export groups, 2 duplicate catalog
aliases, an unused type and `@testing-library/user-event`; the `@emnapi` pins
are kept on purpose (clean `npm ci`). `vulture`: removed 5 dead helpers
(`_header_n`, `_value_n`, `_normal_cdf`, `_optional_float`,
`filter_ecu_rows_by_extracted_n`) and 3 dead assignments. Kept on purpose:
founder constants, dataclass fields, documented-but-unwired helpers
(`synthesis_contribution_cap`, `inherited_facts`, `harvest_serialized`,
`Store.ecus_for`). Left for a scoring-code pass: the unused parameters
`to_studies(dose_bands=)` and `score_ecu(n_unique=)` (still passed by callers).

**Large files split (moved verbatim).** `pipeline/selftest.py` → package
`pipeline/selftest/` (5 groups; 3 explicit hand-offs; the `-m pipeline.selftest`
command is unchanged). `pipeline/assemble.py` → + `claim_arms.py`,
`effect_s.py`, `eligibility.py` (re-exported). `workers.py` → `workers.py` +
`worker_payload.py`, `worker_shadow.py`, `worker_quota.py` (re-exported; the
shadow self-check now patches the two modules the table helpers are read
from). `claude_adapter.py` deliberately NOT split: one file per model boundary.

**Package.** Adapters and workers moved into `bsproof/`; entry points stay at
the root. `pipeline.invariants` now recognises `bsproof.<adapter>` imports in
every spelling (5 new evasion probes in the selftest); its allowlist, the
hooks, `verify_helpers.py` and the CI path filter follow the new paths. The
Grok preflight is now run as the module `bsproof.grok_adapter` (venv
interpreter). The LLM cache key holds no paths, so no cached extraction was
invalidated.

**Verified against a pre-change baseline:** selftest output identical except
the evasion count (8 → 13); `rescore_run --recompose` and `--verify` identical;
five offline experiment replays identical; invariants; 48 Python tests; the
shadow wiring self-check; a `--wiring` run (same output bar network/store
lines); typecheck, lint, knip, 491 unit tests, build, 52/52 Playwright.

## 2026-10-03 — repository cleanup, step 3: docs and front-end

**Docs.** Living docs are now `README.md`, `CLAUDE.md`, `docs/SPEC.md`
(method), new `docs/PIPELINE.md` (merged ARCHITECTURE + ON_MACHINE_STEPS +
GROK_CLI_SETUP), `docs/SYSTEM_DESIGN.md` (app; gained §11 design system, §12
Evidence Ledger rubric, §13 v14 backup, §14 PWA), `ANCHORS.md`,
`REVIEW_PENDING.md`. SPEC and SYSTEM_DESIGN kept their names and section
numbers because code cites them ("SPEC §13"). Dated design notes, research,
the demo plan, the Aykhan handoff, the design log and SPEC's changelog moved to
`docs/history/` (same file names). README rewritten after the intro.
`prompts/research_audit.md` → `audit-v0.5` (file references only).

**Front-end.**
- Production no longer depends on the dev-only lab: retained audits, effect
  research data and ledger logic moved to `lib/evidence-ledger/`; the lab card
  and `ab.css` to `components/evidence-ledger/`. `app/design-lab/` keeps only the
  `/ab` page and the deliberately unwired `effect.ts`; the stale 09-09 layout
  prototypes (`/design-lab`, `/design-lab/mobile`) were deleted.
- `components/scan-flow.tsx` (1,238 lines) split into `components/scan/`:
  `scan-flow.tsx` (406), `flow-state.ts` (reducer replacing 8 useStates),
  `capture-views.tsx`, `ledger-tabs.tsx`, `report-sections.tsx`,
  `primitives.tsx`, `format.ts`; the duplicated warnings JSX is one
  `WarningNotices`. Scan-only components moved alongside.
- `app/globals.css` split by surface into `app/styles/*.css`, imported in the
  original order (rule-for-rule identical, verified). CSS Modules were NOT used:
  tests pin class names (`.la-alert.la-alert-warn`, `.sc-*`, `.ab-*`) as
  contracts.
- Verified: typecheck, lint, 491 unit tests, build, both Python gates, 52/52
  Playwright (desktop + mobile), and a screenshot diff of every `/scan` state
  old vs new: 47/48 byte-identical, the 48th differs only in the fake camera's
  timestamp; page heights identical.

**Found, not fixed:** `prompts/effect_research.md` says `effect-research-v0.3`
while `EFFECT_RESEARCH_PROMPT_VERSION` and `schemas/effect_research.json` say
`v0.2`, and the prompt still cites `app/design-lab/ab/effect-contract.ts`
(now `lib/evidence-ledger/`). Left for a deliberate version decision.

## 2026-10-02 — repository cleanup, step 2

- `reports/`: 68 MB → ~2.5 MB. Kept only the current run
  `20260904_185830_creatine_creatine-monohydrate_claude-sr-ft-top5-suppl` (the
  one `/scan` and `/runs` serve). Deleted every superseded or invalid run in
  `reports/runs/` (2026-08-09 → 2026-08-25, incl. the synthetic demo run) and all
  of `reports/archive/` (scoring models v1–v13). All recoverable from git history;
  why each run was invalid is recorded in `2026-10-02-claude-md-archive.md`.
- The invalid 2026-08-07 Grok run is the dashboard test fixture: moved to
  `tests/fixtures/dashboard/` (its `run_statuses.json` entry stays, the writer
  test reads it). `run_statuses.json` otherwise keeps only the `20260825_072759`
  incident entries a test pins.
- `scripts/`: deleted 12 unreferenced files (`compare_runs`, `determinism_experiment`,
  `effect_axis_ab`, `import_predatory_xlsx`, `mixture_compare`,
  `null_numbers_experiment`, `policy_experiment`, `write_demo_artifact`,
  `watch_run.sh`, `MEETING_DEMO_RUNS.md`, `check_design_lab.mjs`,
  `check_mobile_design_lab.mjs`). Experiments cited by SPEC or pipeline comments
  were kept. `test_dashboard_artifact.py` moved to `tests/`.
- Removed `pilot_adapter.py` (superseded by `claude_adapter --safe-mode`) and
  every `--pilot` path: `run_pipeline.py --pilot` now exits with the equivalent
  production flags; `run_sr_inheritance.py` defaults to `--claude`;
  `pipeline.invariants`, the gates hook, `verify_helpers.py` and two tests updated.
  Also dropped the unused `DEFAULT_PILOT_LIMIT` / `DEFAULT_GROK_LIMIT` constants
  and the unused barrel `lib/dashboard/index.ts`. Diagram regenerated.
- Verified: invariants, selftest, 48 Python tests (`.venv`), typecheck, lint,
  491 unit tests, build, 26/26 desktop Playwright tests.

## 2026-10-02 — repository cleanup, step 1

- Deleted 13 one-off Playwright scratch scripts from the repo root
  (`netcheck*.mjs`, `e2e_*.mjs`, `abandon_draft*.mjs`; unreferenced), the stale
  `.pi/` planning notes, and the superseded `pipeline_v1.excalidraw`.
- Moved root `HANDOFF.md` (team change log, last entry 2026-08-24) to
  `docs/history/2026-08-handoff-changelog.md`; references updated.
- Deleted every image under `docs/` (135 PNG screenshots, ~39 MB) and the unused
  `public/previews/` screenshots. Doc references now point to
  `node scripts/design_shots.mjs`, which regenerates them into `/tmp`; its
  camera-fallback upload now uses `public/icon-512.png`.
- Rewrote root `CLAUDE.md` from ~1,750 lines to ~300 (rules + snapshot); the
  previous version is archived verbatim. `AGENTS.md` now points dated notes here.
- Verified: both Python gates, typecheck, lint, unit tests, build.
