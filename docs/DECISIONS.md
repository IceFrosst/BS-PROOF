# Decisions

Founder decisions about the method and the app: what is open and what is decided. The
method is `docs/GRADING.md` (how a grade is made) and `docs/V3.md` (its design); the signed
rules themselves live in `vocab/v3/`. Evidence method v2's open items, work list and
decisions (up to 2026-11-04) are archived in `docs/history/v2-decisions.md`.

**How to use this file.** A change that moves a rule or a constant (CLAUDE.md invariant 4)
is proposed here first, with its evidence, and becomes code only after the founder decides
(and, for a `vocab/v3/` item, signs it). When an item is decided, move it to "Decided" with
its date; delete anything that no longer applies. Dated history goes to
`docs/history/project-log.md`, not here.

Last swept: 2026-12-21.

---

## Open

### Open rule items (unsigned in `vocab/v3/`, `python3 -m v3.vocab`)

- `mids.json sleep_onset` (magnesium sleep): no sourced value; the AASM 2017
  clinical-significance table could not be retrieved (2026-11-09 row below).
- `mids.json common_cold_duration` (vitamin C): no sourced value; recommended, a
  common-cold sufficiently-important-difference study, read and quoted first (2026-12-12).

### O9. The RoB 2 readers' bar (`rules.json validation.gold_rob_agreement`, signed 0.8)

Founder proposal (2026-12-21): lower it to 0.7. Evidence: the readers' best prompt (v3.2)
agrees with the quoted gold on 72 % (V3RB), 60 % (V3RBR) and 64 % reconciled (7/11) of 24
judgements (`docs/V3.md` §12); published work suggests expert assessors themselves agree
poorly on RoB 2 (to be checked and cited before signing). Claude's recommendation, set
**before** the held-out result is seen so the bar is not chosen to fit it:
- 0.7, measured on the **held-out** set (`tests/v3_gold_rob/PROMPT_3_heldout_*.md`, 14 trials
  outside the gold set), on the reconciled overall;
- and no **two-step** error (a reader low where the gold is high, or the reverse): a
  some-concerns slip moves a grade by at most one step, a low/high swap does not;
- passing allows setting `rob2.v3_reads_in_grades` true, itself a separate founder signature.

### O10. Doses: the trials' range and the product's dose (proposed 2026-12-21)

**Already signed** (`rules.json`, 2026-11-09), applied by `v3/certainty.py` once a dose is known:
product below the trials' minimum −1 (`dose_below_min`); below half the minimum → Very low
(`dose_below_half_min`); above the maximum, no extra credit and the safety limit governs
(`dose_above_max`); dose ignored only when a review states no dose-response, quoted
(`dose_flat_curve`). Today nothing supplies trial doses, so every grade is generic
(`dose_generic` flag). Below: the rules that would supply them. Claude's recommendation first
in each.

**O10.1 Where the trials' doses come from.** Two readers (a new agent pair, two models) copy
each included trial's daily dose with a quote from the index review's characteristics-of-
included-studies table; a newer trial's from its own text (the facts readers already read it).
Kept only when both copy the same value from a verified quote (invariant 9); otherwise that
trial's dose is unknown. *Alternative:* the review's own dose subgroups; recommended only as
concordance shown beside the grade, never as the range, since a subgroup band is not a trial's dose.

**O10.2 What "the trials' range" is.** Minimum and maximum daily dose over the trials in the
graded estimate (the index review's trials that entered it, plus re-pooled newer trials).
Known only when the dose is known for trials carrying at least 80 % of the estimate's
participants (by trial count when participants per trial are not printed); otherwise the range is
unknown and the grade stays generic with `dose_generic`, never guessed. *Alternative:* the range of
the trials carrying most of the weight (stricter against one small low-dose trial, but needs the
per-trial weights most reviews print only in figures). The minimum is read from the trials, so a
single small low-dose trial widens it; the shown range lets the reader see that.

**O10.3 One unit per ingredient** (arithmetic in code, `vocab/form.json`; a dose that cannot be
converted is unknown, invariant 5):

| Ingredient | Unit | Conversions | Unknown |
|---|---|---|---|
| creatine | g/day creatine | loading phase: the maintenance dose is the trial's dose | a dose per kg body mass, unless the trial prints its mean body mass (then dose × that mass) |
| vitamin D | µg/day D3 or D2 | IU ÷ 40; an intermittent dose (weekly, monthly, a bolus) as its daily average, and the trial marked intermittent | a dose "to reach" a blood level with no dose printed |
| vitamin C | mg/day ascorbic acid | salt forms by their stated ascorbic acid content | — |
| omega-3 | mg/day EPA + DHA | EPA + DHA as printed | total oil or fish oil grams with no EPA + DHA content |
| magnesium | mg/day elemental | the existing salt conversion (`vocab/form.json`, hydrate bounds) | a salt with unstated hydration where the bounds straddle a threshold |

Ask: whether an intermittent vitamin D dose may set the range at all. Recommended yes, as its
daily average, with the trial marked, because the signed rules compare amounts; bolus-versus-daily
effects are a form-like question for a later rule.

**O10.4 The product's daily dose.** Per serving × servings per day, both as printed on the label
and read by the label read (two values the person can see and correct on the List screen);
converted to the same unit by the same table. Servings per day not printed → the per-serving dose
is not assumed daily: dose unknown, grade generic with `dose_generic` (the signed note in
`certainty.not_assessed_policy`: no product dose is a structural gap, not an unknown; so not "?").

**O10.5 Above the trials' maximum.** The signed rule gives no extra credit; the safety lane
(upper limits) is not built (`safety_not_built`), so the grade shows a flag "Your dose is above
the highest dose the trials used; safety is not assessed here." No penalty.

**How it would be built, once O10 is signed:** a new reader pair (prompt and schema, version
entries); a dose gold check first (the gold trials' doses entered by hand, as for the numbers,
`scripts/v3_gold_score.py`), with the number bar (`validation.gold_number_agreement`, 90 %);
`v3/product.py` fills `Evidence.dose`; the app shows "Your dose · trials' range" beside each
letter (invariant 8). Founder re-runs per ingredient (the dose readers are new calls).

Open method work, in the recommended order, is `docs/GRADING.md` §10.

## Decided

All accepted by the founder **"for now, may revisit"** unless stated.

| Date | Decision |
|---|---|
| 2026-12-20 | **The runs the app is pinned to are committed** (founder; was O8). `reports/v3/20261214_234426_omega_3` and `20261212_203420_vitamin_c` (JSON + summary) were pinned in `vocab/v3/display.json` on 2026-12-15 but never committed, so `v3.export --check` and `tests/test_v3_export.py` failed in CI from then on. Now committed, and from now on a run is committed in the same commit that pins it; other local runs stay uncommitted. |
| 2026-12-20 | **Evidence method v2 retired** (founder: "clean the main branch ... get rid of redundant/useless code", option "retire it"). The app grades with v3 only; v2's pipeline (`run_pipeline.py`, `pipeline/` except `meta_effects.py`, `dedup.py` and `invariants.py`, which v3 or the gates use), its agents S3-S8, S4R, S5N, S5R, S5F, S5FR, prompts, schemas, vocabularies, scripts, tests, `reports/runs/` and `lib/analyze/grade-v2.ts` are deleted; everything is at tag `pre-cleanup-2026-12-20`. Its method and decisions are archived (`docs/history/v2-method.md`, `v2-decisions.md`, `v2-prompt-versions.md`). Cache keys of the v3 agents are unchanged. |
| 2026-12-20 | **The scan's model-written sections removed** (founder, option "remove them"): evidence prior, compatibility, company profile, literature warnings, and the Europe PMC census and queue. No screen showed them; each photo scan paid four extra model calls. The label read is the app's only model call. A contract change (`docs/API.md`); History scans saved before are returned without those keys. |
| 2026-12-15 | **Vitamin C and omega-3 shown in the app** (founder: "add the new ones we've been grading"; `vocab/v3/display.json live.vitamin_c`, `live.omega_3`, signed). Vitamin C pins `20261212_203420` (cache-only re-run under O4/O5; 4 grades, all from one abstract, incomplete); omega-3 pins the founder's run `20261214_234426` (graded before O7, so triglycerides are not gradable there; a cache-only re-run under O7 missed the cache at review 117 of 200). Magnesium is not shown: its only full run predates its 2026-12-12 groups. Group names: a group ending before 18 reads "Children", and a condition group names its condition (`strings.group.conditions`, by node id; any other says "with a health condition"). |
| 2026-12-15 | **Photo scans stay open where sign-in is not set up at all** (founder; amends 2026-12-06's "on unless `SCAN_REQUIRE_SIGN_IN=0`"). `main` is merged before the Supabase and Google accounts exist on Vercel (the partners hold those passwords). Unset, the gate is on unless none of the five sign-in values is set; then photos work without sign-in and the app shows none, as before. Any one value set, or `SCAN_REQUIRE_SIGN_IN=1`, keeps the gate and its fail-closed 503; `0` still turns it off. Setting the values on Vercel later turns sign-in on with no new release. `lib/auth/server-auth.ts photoSignInRequired`, `docs/APP.md` §7. |
| 2026-12-15 | **The triglyceride MID: 0.6 mmol/L, mg/dL converted** (founder, Claude's recommendation; was O7; `vocab/v3/mids.json triglycerides`, signed; `v3.reviews.to_mid_unit`). No published minimal important difference exists; anchored as blood pressure's 5 mmHg (about 10 % fewer major cardiovascular events): Marston et al., Circulation 2019, RR 0.84 per 1 mmol/L lower triglycerides (adjusted for LDL-C), so ln 0.90 / ln 0.84 = 0.60 mmol/L; shown as "set by the platform". Not adopted: 1.1 mmol/L (the estimate without REDUCE-IT, not significant). A mean difference in mg/dL is divided by 88.57 (quoted table); only a unit the signed MID lists is converted, any other is refused; `mmol l-1` / `mmol/l` read as `mmol/L` for every MID. Measured offline on omega-3 run `20261214_234426`: both triglyceride groups ? → D (trivial; high triglycerides −0.10 mmol/L from an abstract-only review, healthy −0.20, k = 11); the large falls in high-triglyceride reviews are refused by the AMSTAR 2 gate. Ruleset `f0627df85912a547` → `d9f4a9a51b17339f`; the export changes only in its stamp. |
| 2026-12-12 | **Omega-3 (fish oil) set up** (founder, Claude's recommendation; was O6; `outcomes.json cardiovascular_events`, `triglycerides`; `blood_pressure_systolic`, `mortality_all_cause`, `depressive_symptoms` re-signed with omega_3 added; `forms.json omega_3`; `nodes.json starter_nodes` re-signed). Outcomes: heart attack, stroke or cardiovascular death (yes/no, relative fallback), triglycerides (a blood marker, shown as such), and the shared blood pressure (5 mmHg), mortality (relative fallback) and depressive symptoms (SMD fallback). Forms: dose = EPA + DHA, never total oil; triglyceride and ethyl ester the same (0); krill, algal and prescription EPA-only (icosapent ethyl) rule (a), −1 (REDUCE-IT, EPA only, positive vs STRENGTH, EPA + DHA, null). Groups: cardiovascular events and mortality → adults in general, adults with cardiovascular disease (heart failure, atrial fibrillation excluded); triglycerides → high, healthy; blood pressure → hypertensive, normotensive; depressive symptoms → adults with depression (postpartum, perinatal, bipolar excluded). Search: omega-3 reviews also by "fish oil", "n-3 fatty acids", etc. in the title (`retrieve.TITLE_SYNONYMS`; 662 → 874 reviews, 366 with the five outcome terms). Still open: the triglyceride MID (`mids.json`, no sourced value; until then only an SMD grades triglycerides). |
| 2026-12-12 | **An age range that only touches a group's edge is not that group** (founder, Claude's recommendation; was O5; `vocab/v3/nodes.json age_edge`, signed; `v3.nodes.age_match`). A population range that meets a group's ages only at the boundary year ("3 months to 18 years" vs 18+; "18-55" vs 55+) is disjoint, not "contains" (direct); an overlap of a year or more still contains ("12-19" vs 18+). Group ages are whole years ([0, 17], [18, ...]). Trigger: vitamin C run `20261212_150640`, a children's review (itself retracted) that would have graded adults. Measured by cache-only replay: 0 of 14 creatine and 0 of 27 vitamin D grades change; the export changes only in its ruleset stamp. |
| 2026-12-12 | **Magnesium groups per outcome, and the vitamin C setup** (founder, Claude's recommendation; was O4; `nodes.json starter_nodes` re-signed, `outcomes.json common_cold_incidence` / `common_cold_duration`, `forms.json vitamin_c`). Magnesium: the four blood pressure groups limited to blood pressure; sleep → adults with insomnia, adults without; cramps → adults with idiopathic or nocturnal leg cramps (not pregnancy, cirrhosis, dialysis or menstrual), pregnancy leg cramps; migraine → adults with migraine. Conditions may be named by words (`condition_terms` / `condition_not`, `v3.nodes.same_condition`; every reader's wording must match). Vitamin C: catching a cold (yes/no, relative fallback RR 0.75 / 1.25) and cold duration; ascorbic acid the reference form, sodium and calcium ascorbate the same molecule (0), liposomal rule (a) (−1); groups healthy adults and children. Still open: the cold duration MID (`mids.json`, no sourced value; recommended: a common-cold sufficiently-important-difference study, read and quoted first). Not adopted: "people under heavy physical stress" (needs a new axis value), vitamin C started at a cold's onset. Trigger: magnesium run `20261212_035933`, whose sleep result every group refused. |
| 2026-12-12 | **A disputed defining trait gives that group no grade** (founder, Claude's recommendation; `vocab/v3/nodes.json match_rules.disputed_axis`, re-signed). When the two readers disagree on a population trait a group is defined by (sex, training, nutrient status, health, age), that result is refused for the group ("the readers disagree on a trait that defines this group"); another review may still grade it; groups that do not specify the trait are unaffected. Replaces 2026-11-10 (2), which kept the result and only made the grade incomplete: the magnesium run `20261212_020216` still showed **A** for "low in magnesium" from a result whose magnesium status the readers disputed (it was a magnesium chloride subgroup). The live creatine and vitamin D runs have no such grade (checked); their export changes only in the ruleset stamp. |
| 2026-12-06 | **Sign-in before a photo scan, and a personal History** (founder: only the photo scan needs sign-in, the List stays open; anyone may sign in; History is personal, the List the same for everyone; a scan can be deleted). Claude per founder rule, in the approved plan: History holds only scans that showed Grades (`graded_draft`, `not_graded`, `ingredient_not_supported`), never errors; **20 a page** (`HISTORY_PAGE_SIZE`); a photo link lasts **5 minutes** (`PHOTO_LINK_SECONDS`), minted for the owner only; delete removes the photo first and keeps the row if that fails; the photo gate is on unless `SCAN_REQUIRE_SIGN_IN=0` and fails closed when sign-in cannot be checked; a typed scan is never refused for sign-in; the old `POST /api/scan/claim` is removed. `docs/APP.md` §6-7, `docs/API.md` "History". |
| 2026-11-23 | **v3 shown in the app as a draft with flags** (founder 2026-11-23: "I don't need a perfect algorithm, i can make with something structuraly good but with flaged isues and warnings"; `vocab/v3/display.json display.policy`, signed). `/scan` shows evidence method v3 grades from ONE pinned run per ingredient (`live.<ingredient>`) before M5. Every response carries the method flags (draft, AI-read and unsigned, RoB from the reviews, safety not assessed, dose not compared). An incomplete grade shows "?" with the letter it would have if every missing part counted against it ("at most X") — founder's choice over "? only" and "hide"; this supersedes "incomplete grades are never published" for the app only. Scope before wiring: minimum (product-form re-grade, flags, export); the supplement RoB reader, the V3F form re-read, gold-set RoB, M5 and M6 continue after. `docs/V3.md` §13, `docs/APP.md` §4. |
| 2026-11-23 | **Product form re-grade** (Claude per founder rule 2026-10-28; `rules.json product.form_match`, signed). A run grades the reference product; for a scanned product the form indirectness is the worse of the product form's `forms.json` rule and the evidence's own rule, and evidence of only the product's own form carries no penalty. A form outside `forms.json` is unknown (the grade is incomplete); rule (b) excludes the grade. The dose is not assessed until trial doses are extracted. `v3/product.py`. |
| 2026-11-23 | **Total N by exact range** (Claude per founder rule 2026-10-28, on the model of `certainty.rob.weight_bound`; `rules.json certainty.imprecision.n_bound`, signed; no new number). When a used table has a trial with several lines and every line prints both arms' n, total N lies between the sum of each trial's largest line and the sum of all lines; the participant rules (< 400: -1, < 100: -2, single trial) are applied at both ends and decide when they agree, or when the CI rule already gives the level no end can exceed. Trigger: vitamin D muscle power, 354-365 (< 400 either way). |
| 2026-11-23 | **First figure reader on Sonnet, effort high** (Claude per founder rule 2026-10-28; `claude_adapter.AGENTS` V3PF tier B -> C). Measured on the creatine memory RoB 1 figure (run 20261122_231955, 16 trials, checked by hand): V3PF on Sonnet, effort low misread 6 of 16 trials (a cell in 4, the a/b letter dropped in 2 pairs), V3PFR on Opus none. Still a different model from V3PFR (invariant 9). With V3PF v3.3 (copy the letter; read one trial at a time). One figure: a small measurement; the next run checks it. |
| 2026-11-22 | **RoB 1 overall from domains** (Claude per founder rule 2026-10-28; `rules.json rob1.overall`, signed). Cochrane Handbook 5.1 Table 8.7.a with every printed domain key (the stricter reading): high if any domain high, low if all low, else some concerns. Used only for an index review's RoB 1 traffic light that prints no overall; both figure readers must copy every cell identically. Trigger: of the 4 index reviews with a kept figure table, 2 (creatine memory, vitamin D power) print RoB 1 domains only, the other 2 no RoB figure. Needs new figure reads (V3PF/V3PFR v3.2). |
| 2026-11-22 | **A used table fills k, I² and directions** (Claude per founder rule 2026-10-28; as N from a used table, founder 2026-11-21; no new constant). When the review prints no k or I², a per-trial table that re-pools to its estimate gives k (distinct trials) and the q-based I² (`certainty.inconsistency.i2_definition`); its trials also decide the signed opposite-directions test, computed for the first time. Printed values are never replaced. Each fill is flagged on the grade. |
| 2026-11-22 | **A forest line is not a trial** (Claude per founder rule 2026-10-28; a rule interpretation, no new constant). `check_table` accepts a table whose line count differs from the review's k when k equals the number of distinct trials (first author, year, letter); every line is pooled as the review pooled it and the re-pool check still decides; total N is then not summed from the table. Forest labels are compared with accents and case folded. Measured: creatine older lean mass (8 lines, 6 trials, k = 6; re-pools 0.370 vs 0.35; RoB known for every line, share 0.44) and creatine memory (one label 'SandKühler' vs 'SandkUhler' dropped a 36-line table). |
| 2026-11-21 | **RoB 2 readers failed the gold set: options (c) now, (b) next, (a) later** (founder: "I'll go with your recommendation"). Numbers pass (reconciled 96 %); RoB 2 does not (reconciled 3 of 8 assessed agree, 8 of 27 assessed). (c) `rules.json rob2.v3_reads_in_grades = false` (signed): v3's own RoB 2 is recorded (`rob_v3`) but enters no grade; the weight bound reads nothing and decides only from the reviews' own per-trial judgements; a large trial contradicting the review with unvalidated RoB is flagged, never an override. (b) V3RB/V3RBR v3.1: quote rules and guidance for 1.1-1.3, 2.6 and domain 4; re-scored after the next run. Caveat: the prompt was tuned on the gold set's disagreements, so its re-score is optimistic; held-out checks are the human assessor and M5. (a) A human assessor will adjudicate the 27 gold RoB judgements later (founder). |
| 2026-11-21 | **M4 next steps** (founder: "do 1 to 4 and the Frontiers images"). (1) **RoB by weight bound** (`certainty.rob.weight_bound`, signed): a usable table's share of high-risk weight is decided from the trials whose RoB is known when the unknown weight cannot change the comparison; unknown trials are read with RoB 2, heaviest first, until it does. (2) Total N summed from a used table. (3) The index review's value type decides which newer trials join (MD: final or change; SMD: the review's type). (4) The gold set from about 20 open-access newer trials checked by hand, then the readers scored. Frontiers figures from the publisher. Claude per founder rule 2026-10-28: a trial's paper is identified from its forest label only when exactly one paper matches (first author, year, ingredient, randomised, outcome); at most 12 RoB 2 reads per result (operational). |
| 2026-11-20 | **M4 stage 2 result and what follows** (founder). Stage 2 found no per-trial table in the 9 open index reviews (effects in forest plots, RoB in figures), so the gold set comes from **open-access newer trials checked by hand** (about 20), not from review tables. For index reviews whose risk of bias is still unknown, the founder agreed with **the review's own GRADE risk-of-bias rating** as the fallback (option 2) and asked whether the figures can be read: they can (forest plots print each trial's numbers as text); built next. Claude per founder rule 2026-10-28 (stage 4): a newer trial with an explicit crossover, cluster or non-randomised design, or a co-ingredient in the supplement arm only, is not re-pooled (counted with its reason; unstated design is kept, invariant 7); an SE is turned into an SD in code (SD = SE × √n, Handbook 6.5.2.2); RoB 2 from two readers is reconciled per domain (a domain counts only when both readers' answers give the same judgement); abstract-only trials get no RoB 2 (unknown). Figure route, Claude per founder rule: a figure's rows count only when its total equals the result's printed estimate and CI and both readers copy every line identically; RoB from a figure only when it prints an overall judgement per trial; a review's table also passes when its printed weights reproduce its estimate (fixed-effect / M-H reviews), and the RoB share then uses the printed weights; the review's GRADE 'very serious' takes one level, like 'serious' (`certainty.rob.review_grade_fallback`, signed). |
| 2026-11-19 | **M4 (trial layer) choices** (founder, M4 plan; `vocab/v3/rules.json`). (1) **Risk of bias comes from the index review's own per-trial table** (judgements and weights); when it prints only counts ('5 of 61 trials at high risk', both readers agreeing), the count share stands in for the weight share against the same 50 % threshold, flagged (`certainty.rob.count_share_fallback`). Reading every included trial was rejected: limited by open access (v2's problem) and several calls per trial. (2) **RoB 2 in code, worst domain** (`rob2.algorithm`, `rob2.overall`): the default decision trees of the RoB 2 guidance (22 Aug 2019, Tables 4, 6, 10, 12, 14), never overridden; overall = worst domain; RoB 2's 'some concerns in multiple domains ... may be High' needs a judgement with no threshold, so v3 does not apply it and shows the count. (3) **Gold set from open text only**: no manual downloads; per-trial tables printed in open-access review XML. If fewer than 3 usable reviews are found, stop and report. (4) **Unstated sex stays direct** (unknown_axis, 2026-11-10, kept): creatine women's lean mass stays A from a review that does not state sex; the golden `creatine_lbm_women` keeps '?' with a note. Claude per founder rule 2026-10-28: newer trials = first published after the index review's last search date (`trials.window`); a new trial adds the measure type the review pooled, default final values (`trials.outcome_measure_preference`); a large-trial override sets status `human_review` (`override.status`); a review's per-trial table is used only when it re-pools to the review's printed estimate, within 0.05 on the SMD or log scale, or for a mean difference 5 % of the larger of the estimate and the CI half-width (`validation.repool_tolerance_md`). The count fallback uses the review's own tool as printed (RoB 2, the older Cochrane tool, ROBUST-RCT; 'high' only). |
| 2026-11-19 | **A v3 run with unread reviews writes a partial report** (founder; reverses "any failed fetch or call blocks the report"). Failed reviews are first read again after a pause (2 rounds, 5 min). Still failing: status `partial`, the errors listed at the top of the summary, each grade whose outcome a missing review names flagged †. A review with a failed reader still never enters a grade. A partial report is for reading, not for publishing or golden checks; re-running completes it from the cache. Trigger: vitamin D v3.3 run, 5 full texts failed (Europe PMC 503 and timeouts). |
| 2026-11-17 | **Mean age places a review result when no range is printed** (founder, Claude's recommendation; `vocab/v3/nodes.json age_mean_older_cut` = 55; V3F/V3FR v3.3). The readers copy a printed mean age (`age_mean`, quote verified like a range) when no range is printed, and fill what a review states about all its included trials (inclusion criteria, e.g. postmenopausal women, mean age 62) on every result, subgroups included. A mean >= 55 places the result at [55, open): direct for the 55+ groups, borrowed for 18-54. A mean below 55 does not bound the range and stays not stated (counted as mixed, flagged). Trigger: creatine run `20261114_163639` graded women 18-54 who train (D, +0.32 kg) from a review of postmenopausal women (mean age about 62) whose age the readers left blank; 64 results in the latest creatine and vitamin D runs print an age without a range. Re-graded offline with the mean read, that group reads ? (as its golden). Costs one re-read of every review. |
| 2026-11-13 | **Study design per review result** (founder, Claude's recommendation; V3F/V3FR v3.2). The readers report for each pooled result whether it pools only randomised trials (`designs`: rct_only / includes_non_randomised / null) with a verbatim quote, checked against the text; two readers who disagree, or a missing quote, leave it unknown. Certainty starts High for randomised-only and Low (`certainty.start.observational`) when any non-randomised study is pooled; unknown starts High but is recorded as not assessed (grade incomplete); an adopted review GRADE is unaffected. In index selection, after the match level and traits stated: randomised-only, then not stated, then mixed designs. Found on the first vitamin D run: doi:10.3390/nu14102134 pooled 1 RCT and 3 cohorts (N 5.8 million) and started at RCT certainty. Costs one re-read of every review (prompt change). |
| 2026-11-13 | **Index selection: "matches the node" counts the traits the result states; an unreported trial count is unknown, never 0** (Claude's recommendation under the founder decision rule, from the first vitamin D run `20261113_144114`). (1) Between reviews with the same match level, the one whose result states more of the node's traits wins before the search date: vitamin D mortality, replete adults, had taken a 2023 review of mixed patients (12 trials, RR 1.07 [0.75, 1.52], "?") over Zhang 2019's and an umbrella review's general-population estimates; now F (43 trials, RR 0.99), as the golden expects. Creatine letters unchanged. (2) A review result without k read as k = 0 and so "no evidence" (vitamin D strength, SMD +0.32 [0.10, 0.54]); k is now None, and the rules that need it (inconsistency below 3 trials, Egger at k >= 10, single trial) are recorded as not assessed (grade incomplete). (3) Outcome search terms also match their plural (Europe PMC phrase search missed Jolliffe 2025, "acute respiratory infections", 40 RCTs). |
| 2026-11-10 | **Muscle power: SMD fallback, like strength** (founder asked for thresholds; Claude's recommendation under the founder decision rule; `vocab/v3/mids.json muscle_power`). No anchor-based MID exists for jump height (cm) or power (W): sport science's "smallest worthwhile change" is 0.2-0.25 between-athlete SD (an SMD of 0.2), and the older-adult anchors are percentages (9-10 % leg-extensor power, Kirn et al.; 30-49 % in hospitalised patients). Power reported only as a mean difference in cm or W stays not gradable until the trial layer computes SMDs. Open alternative: a platform-set MID in cm / W, labelled like lean mass's 1 kg. |
| 2026-11-10 | **A trait the review does not state stays "mixed" (direct), but is flagged** (founder, after the third creatine run; `nodes.json unknown_axis` unchanged). Counting it as unknown was judged too restrictive: from reviews alone, every sex- or age-specific grade would be unpublishable. Every grade that rests on such a trait carries a `population:` flag naming the unstated traits (`v3.nodes.unstated_axes`), and the run summary lists them. On run `20261110_193926` only lean mass / women is flagged (A, +1.82 kg, from a review that states neither sex nor age); counting unstated as unknown would have given D (+0.37 kg). Revisit with the trial layer (M4), which reads each trial's population. |
| 2026-11-10 | **v3 populations, from the first creatine report** (founder, Claude's recommendations; signed in `vocab/v3/nodes.json`): (1) **Age is numeric.** Readers copy the printed age range (`age_min`, `age_max`, `age_quote`, verified against the text); code matches ranges (inside the node = direct, overlap = mixed and direct, none = borrowed). Cuts unchanged (18, 55, 65); a '>=60' review now lies inside the 55+ creatine group. Band rounding by the model caused 42 of 73 reader disagreements. (2) **A disputed trait is unknown, not mixed** (`match_rules.disputed_axis`): the result is kept; a group that specifies the trait gets an incomplete grade (not publishable); other groups are unaffected. Before, 65 results were refused. (3) **Each outcome has its own groups** (`starter_nodes[].outcomes`): creatine muscle outcomes on training x sex x age; memory on age only (18-54, 55+). older_rt is 55+ (was 55-64). (4) The reader prompt defines training by the intervention, not prior status (V3F/V3FR v3.1). |
| 2026-11-10 | **Cochrane reviews are cited, never ingested by v3** (Claude per founder rule; compliance; the ideal method's data layer). v3 drops DOIs `10.1002/14651858.*` before screening, so no model sees their text or abstract, and lists them in the report. Revisit only with a Wiley text-mining licence. |
| 2026-11-09 | **v3 rules from the first demos** (founder; signed):
- **Counts (`reconcile.counts`).** A count must appear in its reader's own quote when the quote names it; a count still in conflict becomes unknown (incomplete), instead of refusing a result whose estimate and CI both readers printed identically. Found on BMJ 2025: n 92 045 vs 92 415, both printed in the paper; one reader's 74 344 against its own quote's "72 344". This refines CLAUDE.md invariant 9.
- **Deficient group (`match_rules.deficient_node_direct_only_from`).** Only deficient populations, or a deficient subgroup, are direct evidence for the deficient group; mixed or replete evidence is borrowed (−1).
- **Borrowed nulls (`magnitude.borrowed_negative`).** A null or trivial result from borrowed evidence reads "?".

Effect on the demo: vitamin D fractures and falls are F for non-deficient adults and "?" for deficient adults; creatine lean mass for men is "?" (women-only evidence).

Also, Claude per founder rule: free-text condition wording is not a reader conflict; spelled-out counts are read. |
| 2026-11-09 | **v3 grader choices** (founder, M2 review; signed in `vocab/v3/rules.json`):
- **Unknown facts.** An unreported fact (risk of bias, I², N) costs no level, but the grade is `incomplete`, can never be published, and its record shows the letter at −1 per unknown domain.
- **Indirectness cap.** Indirectness is capped at −2 in total, as one GRADE domain; "dose below half the minimum → Very low" stays outside the cap.
- **Inconsistency thresholds.** Opposite significant directions count from 2 trials; I² is used only from 3.

Measured: 14 of the 18 gradable goldens are incomplete, so M3 must read reviews' full texts. |
| 2026-11-09 | **v3 rule conflicts found by the M1 goldens** (founder; signed in `vocab/v3/`):
- **D1, subgroups.** Trials whose inclusion criteria match a node (at least 2) are direct evidence for it, including a review's estimate for that subset. The interaction-test rule applies only to splits measured within trials. Letters that differ without a tested interaction are flagged "difference not confirmed".
- **D2, single trials.** A single trial loses 2 levels only below 400 participants (D-Health stays F).
- **D3, adopted reviews.** After adopting a review's GRADE, only our form, dose and population downgrades apply.
- **D4, measures.** Each outcome has a measure order (the first measure with a usable MID wins; cramps: responders). An OR is converted to RR with the control-arm risk (Cochrane Handbook 15.4.4).

Also, Claude per founder rule: the nodes' "training" axis means resistance training during the trial, not prior training status. |
| 2026-11-09 | **v3 rules signed** (founder): 55 of 56 items in `vocab/v3/`; locked by `signed_value`. Items that rest on outside sources now carry verbatim quotes:
- GRADE Handbook 25 % default and the "CI crosses the threshold" rule;
- AMSTAR 2 Boxes 1–2;
- BPLTTC 2021;
- Röver 2015 q* = max{1, q};
- Ross 2011 (IOM) 50 nmol/L;
- Kreider 2022, with its industry ties noted;
- Tripkovic 2012: the D3 advantage was lost with daily dosing, so −1 stands, with the nuance shown;
- Argeros 2025: no dose-response, all P ≥ 0.20.

Not opened: Guyatt 2011 and GRADE Guidance 34 (paywalled or blocked; the Handbook states the same rules). Open: `mids.json sleep_onset`. The AASM 2017 clinical-significance table could not be retrieved; the readable text gives total sleep time and WASO at 20 min and sleep efficiency at 5 %, but no number for sleep latency. |
| 2026-11-09 | **v3 rule choices** (founder, item by item; values in `vocab/v3/`, each item's `source` and `note`).
- **Yes/no outcomes:** an absolute MID per outcome, with RR 0.75 / 1.25 as the labelled fallback.
- **Size categories:** a clean partition, first match wins: Large, Small, Null (CI holds 0, upper bound < 0.5 M), Trivial, Uncertain. Harm keeps F and adds a flag.
- **Imprecision:** −1 when the CI crosses 0.5 M or M. Never added to the participant penalty; at most −2.
- **"Opposite directions":** trials significant in both directions.
- **Population nodes:**
  - a mixed population counts as direct;
  - a subgroup estimate is used only with a significant, pre-specified interaction, otherwise the overall estimate applies with no downgrade;
  - direct evidence first (an index review or ≥ 2 trials), else a neighbouring node at −1;
  - disease populations never transfer.
- **Review gate:** AMSTAR 2 critical domains. 0 flaws: the review's GRADE is adopted. 1 flaw: index review, but we rate certainty ourselves. 2 or more: concordance only.
- **MIDs:** lean mass 1 kg (labelled "set by the platform"), systolic BP 5 mmHg (BPLTTC 2021), sleep latency from AASM 2017.
- **Pooled CI:** Hartung–Knapp with the ad hoc floor from k ≥ 3, Wald at k = 2. Review CIs are kept as published.
- **Override:** a low-RoB trial with ≥ half the review's participants and a CI excluding its estimate goes to human review.
- **Review age:** no cut-off; reviews older than 5 years are labelled.
- **Forms:** magnesium pooled by elemental dose, −1 when most weight is from other salts; vitamin D2 ↔ D3 at −1, no conversion.
- **Deficiency:** vitamin D < 50 nmol/L; magnesium by the trial's own definition.
- **Flat dose-response:** only when a review states it.
- **Funding rule:** small < 100, large ≥ 400.
- **I²:** (Q − df)/Q.

Nothing is signed yet: each item with an outside source is signed once its quote is opened (V3 §8). |
| 2026-11-09 | **Evidence method v3 is planned from scratch** (founder; `docs/V3.md`). v3 is **synthesis-first**: published systematic reviews and meta-analyses are the primary source per (outcome, population node), and primary trials update them or fill gaps. This **reverses the 2026-10-17 decision** ("no outside sources"), for v3 only. A review is still never pooled as a trial, and reviews are never pooled with each other (one index review per node). Cochrane is linked, never ingested. Grades are stored **per population node from day 1**. The **gold set is published data** (per-trial and RoB tables from open meta-analyses), with disagreements adjudicated against the paper. Safety, EU-claim and living-update lanes are planned; efficacy is built and validated first. v2 keeps running, frozen, until v3 passes held-out validation (V3 §6, M5). Every v3 constant (`vocab/v3/rules.json`, `mids.json`) is open until signed. |
