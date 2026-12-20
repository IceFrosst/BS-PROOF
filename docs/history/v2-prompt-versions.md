# v2 extraction prompt versions (moved 2026-12-20)

The comments that recorded each v2 extraction prompt version and the measurement behind it,
moved verbatim from `bsproof/claude_adapter.py` when the v2 pipeline was retired (founder
2026-12-20; the code is at tag `pre-cleanup-2026-12-20`). The CLAUDE.md rule "do not delete a
comment recording a MEASUREMENT" is why they are kept here rather than dropped.

## Release-wide `PROMPT_VERSION` (last value `v1.39`)

```python
# Bump when you edit ANY prompt (including _shared.md). This is in the cache key.
# Forget to bump it and you will silently serve stale extractions forever.
# v1.23 also ships S7 TABLES (same day, before any v1.23 extraction existed, so
# the version is not split): the S7 payload now carries the paper's serialised
# tables, capped at 2500 chars and counted against S7's live text budget.
# Measured driver: the creatine muscle_strength dose band rested on ONE dosed
# benefit trial while 25 per-kg trials lacked only the body mass that Table 1
# prints. prompts/s7_form.md gained the matching TABLES section (protocol
# doses + baseline mean body mass, same evidence rules as prose).
# v1.23 (2026-08-24): measured-coverage prompt tightenings, driven by the first
# corpus where S5T actually ran (its schema had been 400-rejected since birth;
# see schemas/s5_table_selector.json). Measured blockers on the 156-study
# creatine corpus: S1 design_kind=null killed ~15/28 selector-eligible cases
# (s1_design.md now defines parallel/crossover/cluster recognition from STATED
# allocation sentences instead of banning all "allocation language");
# 45 timepoint + 13 estimand + 15 estimate_kind + 34 effect_favours losses
# (s5_conclusion.md: stated-duration timepoints, change-vs-endpoint wording,
# derived_from_arms labelling, favours-on-any-number); S5T refused correct
# selections over unit suffixes (s5_table_selector.md: paren-stripped equality,
# same contract as the deterministic validator).
# v1.22 (2026-08-23): S5T isolates table-row choice from S5's broad extraction.
# Measured rationale: deterministic harvesting now supplies exact two-arm mean +/-
# SD candidates, but it intentionally cannot assign arm roles or endpoint/timepoint
# semantics. A Tier-A selector can reject semantic mismatches and copy one complete
# candidate without letting a broad S5 call combine rows or infer missing design facts.
# v1.21 (2026-08-12): S5 receives the paper's TABLES in its payload. The v1.20
# SD test on 10 raw-unit studies recovered 21 measured votes but left 45 claims
# without an SD -- and the diagnosis was that outcome mean +/- SD grids live in
# tables (one paper: 109 "+/-" values inside <table-wrap>, prose mostly
# demographics) while S5's payload was prose-only. workers._tables_text
# serialises up to ~4k chars of tables, deterministically. Discovered en route
# and documented in bsproof/worker_payload.py: _fit_text has been a NO-OP for S5/S3 since the
# prompt growth (S5 fixed cost 22.2k vs 12k budget; the 16k wall was a GROK
# measurement), so production Claude calls already ship the full paper.
# v1.20 (2026-08-12): S5 reports the endpoint's printed SD (`effect_sd` +
# `effect_sd_basis`). Measured: 15% of mapped claims carried a raw-unit
# difference (kg/W/points) that could not be standardised without an SD we never
# extracted -- the largest fixable share of the label-fallback path. Only a
# PRINTED SD, same unit as effect_size, never derived from SE/CI/n; downstream
# (assemble._effect_s -> scoring.standardise_effect) does the division
# deterministically and records the route as smd_from_sd so a derived
# standardisation is distinguishable from a printed one. Also: when a paper
# prints both a raw difference and its own standardised effect, S5 now prefers
# the standardised one.
# v1.19 (2026-08-12): S7 dose coverage. AMENDED same day, same version: the two
# new schema fields gained exclusiveMinimum 0 after an adversarial pass showed
# -300 mg/kg x -70 kg multiplying to a confident +21000 mg dose. Amending
# without a bump is safe HERE ONLY because v1.19 never served a call -- the
# session limit blocked every attempt since the bump, verified by cache mtime
# predating the commit. Do not treat that as precedent.
# v1.19 (2026-08-12): S7 dose coverage. Measured on the v1.18 run: 76 of 148
# studies extracted NO dose, and 51% of those were fixable -- 25 dose per kg of
# body weight (no schema field existed, so S7 nulled them) and 12 where the dose
# sentence was truncated out of the text S7 received. New S7 fields
# dose_per_kg_mg + mean_body_mass_kg (the paper's own stated mean mass only,
# never an assumed weight); assemble.study_dose multiplies them
# deterministically, only when both are the paper's numbers. workers._payload
# now ships regex-harvested `dose_snippets` from the FULL text so truncation
# cannot drop the dosing paragraph. Also in this batch of fixes, scoring-side:
# dose_match became study-vs-product (SCORING_MODEL v9) and dose.product_match
# now reports the real product-vs-band tier instead of a dose_basis string.
# v1.18 (2026-08-12): `effect_favours` is about DIRECTION ONLY -- significance is
# irrelevant to it. MEASURED on the first clean v1.17 run: 44 claims reported a
# LARGE magnitude and answered `neither`, which is 17% of all mapped claims and the
# single biggest blocker after "no number at all". Every one was discarded, because
# a large effect that favours neither arm is a contradiction rather than a reading.
# The cause was the v1.17 wording -- "neither: no meaningful difference either way"
# reads like "no SIGNIFICANT difference", so the model answered it for any
# non-significant result no matter how big the effect. `direction` already carries
# significance. A result that missed p<0.05 still points somewhere, and that is the
# whole premise of moving off vote counting. `neither` is now reserved for a
# magnitude genuinely near zero, and `null` for "cannot tell".
# v1.17 (2026-08-11): S5 must report the BETWEEN-ARM CONTRAST, and a bare
# magnitude on a null is directionless. Written hours after v1.16 because a design
# analysis measured two things that made v1.16 insufficient:
#   1. The stored effect_size is an ABSOLUTE MAGNITUDE, not a signed contrast --
#      24 of 24 standardised null_effect values were positive, where a real
#      treatment-minus-control convention puts ~half below zero (P ~ 1e-7). Papers
#      print |d| beside "no significant difference" and S5 copied it. Reading that
#      at face value turns every sized null into a benefit of that magnitude.
#   2. 28 of 67 percent-family claims stored ONE ARM'S own change while the span
#      showed both ("CR +13.8%, PLA -3.5%" stored as 13.8, true contrast 17.3pp),
#      and 4 unit strings embedded the comparator's own value.
# So the prompt now demands the between-arm difference, forbids storing an arm
# mean, and says outright that `effect_favours: null` is the correct answer when a
# null's direction is not recoverable. `pipeline.assemble._effect_s` refuses the
# number unless the ARM IS NAMED, which makes SCORING_MODEL v8 score every
# pre-contract corpus identically to v7 instead of biasing it upward.
# v1.16 (2026-08-11): S5 states `effect_favours` (ingredient | control | neither |
# null) -- WHICH ARM the reported effect_size favours. New schema field.
# Required because the founder chose effect-size-weighted s_value ("do i"), so the
# SIGN of a reported effect now decides the sign of a study's contribution. A
# design analysis found effect_size does NOT follow one sign convention in this
# literature: some papers report a raw measurement difference (a faster sprint
# TIME is a negative number and a good result), others report it pre-oriented
# toward the treatment. Inferring which is a coin flip, and a wrong sign does not
# weaken a score -- it inverts it, undetectably. So the model states the arm.
# Untestable on creatine: all 85 sized+mapped claims there are on higher_better
# outcomes, where raw and oriented signs coincide. It will first matter on
# magnesium (sleep_onset, anxiety) -- see pipeline.assemble._effect_s.
# v1.15 (2026-08-11): S5 must extract effect_size / CI / p_value on EVERY claim,
# including nulls. Measured: of 139 null_effect claims on the four main
# performance outcomes, only 27 carried any number. The numeric fields were
# described only as inputs to `magnitude`, and magnitude is benefit-only, so a
# null read as "no numbers needed" and the point estimate was discarded. That
# interval is the most valuable thing on a null claim -- it is the ONLY way to
# tell an underpowered null ("CI -3.1 to +3.5", answers nothing) from a well-run
# one ("CI -0.3 to +0.5", rules a real effect out), and invariant 7 already
# treats those as opposites. Unblocks the founder decision on vote counting
# (v14 spec §13, docs/history/v14-spec.md): both candidate fixes need effect-size coverage on nulls, which was
# 19%. Extraction fidelity only -- no scoring change rides on this bump.
# v1.14 (2026-08-11): three fixes from the 22-agent extraction audit
# (docs/history/2026-08-11-extraction-accuracy-audit.md). Targets were chosen by
# SCORE INFLUENCE -- the top 16 contributors by scoring.contributions -- and every
# claimed error survived an adversarial refutation pass. 4 of 16 confirmed:
#   S5: direction must be a BETWEEN-ARM contrast. A four-arm trial reported a
#   significant TIME effect with no group effect and concluded "no additional
#   benefits from creatine"; its creatine-only arm tracked placebo, and it was
#   extracted as a benefit worth +5.06 points. A within-group pre/post sentence no
#   longer establishes direction, and >2-arm trials must name the arm read.
#   S7: `unspecified` means "the paper never says" and nothing else. An
#   abbreviation defined once ("creatine monohydrate (CrM)") IS a stated form --
#   missing that cost the largest single contributor (-15.7) its form credit. And a
#   named form absent from the vocabulary (PEG-creatine) is a DIFFERENT form, not
#   an unstated one; those are opposite messages. `unspecified` now needs its own
#   evidence span.
#   S6B: nearest-neighbour mapping is never the answer -- refuse instead. "Leg
#   extension repetitions-to-failure at 80% 1RM" was filed under exercise_endurance
#   ("sustained submaximal or AEROBIC performance"), so a local muscular-endurance
#   null voted against aerobic endurance. vocab/outcome.json gains
#   `muscular_endurance` (v1 -> v2) and exercise_endurance excludes those phrases,
#   so the deterministic layer refuses the mis-map rather than the model's judgement.
# v1.13 (2026-08-11): two fixes from the muscle_power audit (12 verifiers;
# ~5 of 12 voting nulls wrong). S5 gains per-claim `contrast` -- a 4-arm trial
# with a genuine placebo can still emit a claim comparing creatine+bicarb TO
# creatine, which is evidence about bicarb, and the study-level comparator
# cannot see it. vs_ingredient_arm claims are excluded symmetrically; unclear
# keeps. S6B gains post-fatigue examples -- "RSA after a fatiguing protocol"
# went to muscle_power despite the v1.12 recovery rule.
# v1.12 (2026-08-10): three fixes from the null audit (v14-era REVIEW_PENDING #4, at tag v14-final;
# 5 of the 7 muscle_strength nulls that survived every gate were wrong).
#   S3 gains `ingredient_isolated` -- a trial whose every ingredient arm
#   co-administers another active tests a COMBINATION, and 21/143 studies were
#   this shape with a genuine placebo, so the all_arms refusal could not catch
#   them. Third invariant-7 refusal, symmetric, "no"-only, unknown keeps.
#   S6B/S6 gain a construct rule -- "recovery of X after induced damage/fatigue"
#   maps to exercise_recovery, NOT to X. Two audited nulls were damage-recovery
#   kinetics filed as evidence creatine does not build strength, while one of
#   those trials' actual endurance BENEFIT (+11% TTF, p=.017) was credited
#   nowhere.
#   best_text now appends the Limitations section -- the underpowered statement
#   invariant 7 depends on lives there ("only 33 ... decreased our statistical
#   power", PMC12280466, the literal CLAUDE.md example) and METHODS++RESULTS
#   never contained it. Appended to the SHARED blob, not routed per-agent, so
#   the 2026-08-09 cache-sharing measurement stands.
# v1.11 (2026-08-10): S5 may not answer magnitude=`unstated` when it also filled in
# `effect_size`. MEASURED on the 150-study creatine corpus: 359 of 487 benefit
# claims came back `unstated`, and 114 of those carried a number in the same
# object. `scoring.Study.s_value` maps `unstated` and `trivial` to the SAME +0.3
# while any null keeps its full -0.7, so declining to size a benefit scores it as a
# benefit known to be tiny, and it takes 2.33 sized benefits to cancel one null.
# Replaying the dumped extractions with those benefits sized from the numbers
# already present moved muscle_strength from -4 to +7 (d -0.125 -> +0.249) -- the
# largest single lever measured, larger than either scope refusal in
# that same audit. The prompt now carries explicit thresholds (d>=0.5 or
# >=5% relative = meaningful; d<0.2 or <2% = trivial) so the judgement is not
# re-invented per call, and `unstated` is reserved for genuinely no numeric basis.
# v1.10 (2026-08-10): S3 reports `comparator` and `self_declared_underpowered`.
# Measured on the 80-study creatine corpus: of the 23 null verdicts driving
# muscle_strength and muscle_power negative, 3 came from trials where EVERY arm
# received creatine (timing, schedule, or creatine+X vs creatine) and 6 from
# trials the authors themselves called pilots or reported as under-recruited
# against their own power calculation. Neither is evidence that creatine does
# not work, and both were entering the score at the full -0.7.
# v1.9 (2026-08-10): S5 gains a granularity rule -- ONE claim per distinct
# endpoint construct. It had none, so the same finding measured across a
# sex x timepoint x body-region grid came back as 20 claims, and (before the
# build_ecus fix) each one voted separately in the evidence mass.
# v1.8 (2026-08-09): S6B added -- batched outcome mapping, one call per study
# instead of one per claim. Same rules, same vocabulary, same bar for null.
# v1.7 (2026-08-08): S3 reports population_axes.health_status. The first four
# axes could not express "this trial was in patients", so a Huntington's trial
# matched a general-adult product exactly.
# v1.6 (2026-08-08): S2 reports results_table + per-study design. SR-table trials
# now enter evidence mass, so S2's output moves scores and not just confidence.
# v1.5 (2026-08-07): S3 prompt shortened, SR label resolve, review_methods.
# v1.25 (2026-08-25): post-review clarification of nullable cointerventions,
# qualified null semantics, and complete arm-keyed S7 output. The extraction
# payload contract remains explicitly tagged v1.24; this shared cache version
# invalidates every prompt/schema consumer after those wording changes.
# v1.28 (2026-08-25): narrow v1.27's whole-sample mean wording: it is a
#   permitted target-arm PROXY only, never a stated fact about every arm; plus
#   restore the S7 tables that v1.24's larger contract silently budgeted out.
# v1.27 (2026-08-25): S7 per-arm mean_body_mass_kg may carry the paper's
#   stated WHOLE-SAMPLE baseline mean when per-arm masses are not printed.
#   Measured: 13 papers whose stated mass v1.23 captured returned null under
#   v1.24 arm keying (per-kg studies with usable mass fell 17 -> 5), emptying
#   the muscle_strength and lean_body_mass dose bands. Same contract shape;
#   extraction_version stays v1.24.
# v1.26 (2026-08-25): Claude's appended transport rule names the CLI
# StructuredOutput return channel and forbids stringifying/wrapping its argument.
# Stream diagnostics on
# the 32-study gate proved every remaining S3/S7 max_turns failure had emitted
# {"StructuredOutput": "{...json...}"}; schema rejection then required a second
# turn that purity correctly forbids.
# 2026-10-03 -- NO bump, deliberately: schemas/s1, s3, s5, s6, s6b, s7 only RAISED
# free-text maxLength limits (e.g. S1 rationale 300 -> 600, evidence spans 200 ->
# 300). Captured failures showed the model returning a correct object with one
# free-text field a few characters over its cap; the CLI then demands a second
# turn and `--max-turns 1` fails the call (intermittently, so retries sometimes
# passed). A looser maxLength cannot make any cached answer invalid or stale --
# every answer valid under v1.28 is valid now -- so bumping would only discard
# ~1000 cached extractions. The prompts still state the shorter targets.
# tests/test_schema_headroom.py pins the headroom. Same reasoning, also no bump
# (2026-10-03, later): S7 arm items accept OPTIONAL `confidence` / `salt_family`
# (the model copies them from the top level; 2/6 RSMOKE6 studies failed on it)
# and S5 `effect_unit` maxLength 40 -> 60.
# v1.29 (2026-10-03): evidence method v2 Phase 1b result. S5's unit becomes
#   one claim per SEPARATELY REPORTED MEASURE (tests split, timepoint /
#   subgroup / body-site grids still collapse; whole-body lean mass first), and
#   _shared.md forbids properties the schema does not define. Measured on the
#   A/B stability pair: same-endpoint numbers were identical, but merged jump
#   tests lost their SDs and invented fields failed S3/S7. Downstream keeps one
#   claim per trial per outcome (v14 _one_study_one_vote; v2 pool hierarchy),
#   so the split cannot double-count. Also covers the new S5R agent.
# v1.30 (2026-10-03): S5R (second reviewer) told what `found` means (the
#   outcome is reported, even when numbers are not) and which estimand to read.
#   Measured on a 2-study smoke run: 3/3 claims returned found:false on a paper
#   whose numbers were in figures, and 4/4 read endpoint values for claims
#   framed as change-from-baseline. No full v1.29 run existed, so the bump cost
#   only the smoke run's cache.
# v1.31 (2026-10-03): S5 arm means/SDs are COPIED, never computed; with
#   pre/post values printed and no printed change, report the post values
#   (endpoint). Measured on a 6-study smoke run: 0 of 13 mapped claims made an
#   effect, mostly computed change scores the span check (rightly) refused.
# v1.32 (2026-10-03): new S5N agent, the per-claim NUMBERS extractor (reviewer
#   1 for evidence method v2; S5 keeps direction and eligibility). RSMOKE3
#   under v1.31 still made 0/13 effects: S5 kept framing claims as change
#   scores with no printed SD and left arm fields empty, while the focused S5R
#   prompt read the same paper's printed post means ± SD correctly. S5N picks
#   the estimand the paper prints IN FULL (change ± SD, else post ± SD).
# v1.33 (2026-10-03): S5N quotes EVERY arm's row/sentence and gives a single
#   row label; S5N and S5R copy per-arm SE and per-arm CI (+ level) into their
#   own fields (pipeline/effect_size derives the SD, Cochrane §6.5.2.2).
#   Measured on RSMOKE4 (v1.32, 6 studies): S5N's numbers were right but 0/12
#   made an effect -- 4 lost the control row (span quoted only the creatine
#   row, row labels joined), 4 printed SE or a per-arm 95% CI instead of an SD.
# v1.34 (2026-10-03): S5N and S5R also copy each arm's printed baseline and
#   post means (pre_* / post_*) for the deterministic consistency guard and the
#   baseline-imbalance flag (pipeline/effect_size.py). Measured on RSMOKE5: a
#   swapped ∆ column (DJ / CMJ) passed both readers; a 5 kg baseline gap
#   flipped an endpoint g's sign.
# v1.35 (2026-10-03): S5N / S5R `effect_unit` is the unit only ("kg"), never
#   the outcome's name. Measured on RSMOKE6: S5N wrote "DXA total body BF-FFM",
#   so the natural-unit pool and the kg benchmarks (vocab/benchmarks.json)
#   could not be compared.
# v1.36 (2026-10-13): S5 reports a MATCHED ADD-ON pair (ingredient + X vs X)
#   as its own claim, besides any plain-placebo comparison, so
#   eligibility.matched_addon_claim can keep it. Measured: isrctn68542582
#   (PLA / GAA / GAA + CrM) carried only GAA + CrM vs PLA, a combination
#   contrast, and was refused whole. Same run of changes: S4 gets the full text
#   (payload change, re-runs S4 without a prompt edit).
# v1.37 (2026-10-16): the extraction prompts trimmed to what evidence method v2
#   reads (docs/DECISIONS.md item 10). S5 (s5_conclusion -> s5_outcomes) lists
#   outcomes only -- identity, no numbers -- since S5N reads every number (S5's
#   numbers fed no pooled effect in the replayed v1.36 run). S5N / S5R: endpoint
#   means are the post values, with the SD printed beside them (measured on the
#   v1.36 creatine run: 35 claims had post_* filled and mean_* / sd_* empty, 12
#   refused for it). S3 drops self_declared_underpowered (a v14 refusal),
#   intervention_text / is_control (superseded) and the top-level
#   deficiency_status (duplicated population_axes); S7 returns arm rows only;
#   S4 drops unverifiable_items, S6B confidence, S8 v14 wording. No more
#   extraction_version contract tag (every v1.24+ output was arm-keyed).
# v1.38 (2026-10-17): S5 names its seven claim fields and forbids any other.
#   Measured on the v1.37 2-study smoke run: one S5 attempt on a three-arm
#   trial (PLA / GAA / GAA + CrM) added `control_arm_note` and failed the
#   schema. Only the smoke run's cache is invalidated.
# v1.39 (2026-10-20): S4 item 1 counts any named sequence-generation procedure
#   or tool (random.org, Excel, block randomisation, ...). Measured on run
#   20261017_222637: 7 of 86 item-1 zeros quoted such a method in their own
#   evidence spans. Same version, S5: collapse only onto a value the paper
#   prints (no invented left+right or multi-test composites), no baseline-only
#   measures, name the test not its place in the session; S6B: a fresh test
#   before a time trial is the capacity, not recovery. Measured on run
#   20261019_235728: strength lost 5 trials and gained 3 through S5 splitting.
PROMPT_VERSION = "v1.39"
```

## Per-agent versions (the v2 entries: S4, S4R, S5, S5N, S5R at v1.41-v1.42; S5F, S5FR at v1.0)

```python
# PER-AGENT VERSIONS (founder 2026-10-25). An edit to ONE agent's prompt or
# schema bumps only that agent here, so only its calls re-run; an edit to
# _shared.md or to what every agent sees bumps PROMPT_VERSION (all agents).
# Downstream agents need no bump of their own: their payload carries the
# upstream output (s3_arm_facts, S5's claims), and the payload is in the key.
# Measured: the v1.39 prompt change re-ran all ~1,100 calls over four days of
# subscription quota (2026-10-20..23) for edits to three agents.
#   S4 v1.40 (2026-10-25): item 5 is attrition REPORTING only (per-arm numbers
#   and reasons); the new item 7 is a real attrition PROBLEM (overall dropout
#   >= 20 %, or reported as differing between arms or caused by the
#   intervention). Measured on run 20261023_190836: item 5 = 0 lumped "4 of 36
#   withdrew, reasons given, not per arm" with high dropout, and flagged 59 % of
#   the strength weight.
#   S5N, S5R v1.40 (2026-10-25): both name the test behind an exact p
#   (`p_test`), so effect_size's smd_from_p route can convert a p-only result
#   from a two-group test and refuse every other test. Measured on run
#   20261023_190836: 8 trial-outcomes refused as "only a p-value".
#   S4, S5, S5N, S5R v1.41 (2026-10-26, from the first spot audit): S4 item 2 is
#   null for a placebo with blinding unmentioned, item 7 takes dropout only from
#   stated counts; S5 names each claim's `timepoint_role`; S5N / S5R read the
#   baseline SDs (`sd_pre_*`, for the ANCOVA adjustment) and an smd's basis
#   (`smd_basis`), and are told only the target ingredient decides `contrast`
#   (21 add-on controls were labelled vs_ingredient_arm at v1.40).
#   S5N, S5R v1.42 (2026-11-03, founder): both read `events_*`, participants with
#   an event per arm, for the yes/no route (pipeline/effect_size._event_effect).
```
