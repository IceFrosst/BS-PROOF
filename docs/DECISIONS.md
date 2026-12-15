# Decisions

Founder decisions about the method: what is open, what is decided, and the
agreed work list for evidence method v2. The method itself is `docs/METHOD.md`.

**How to use this file.** A change that moves a constant (CLAUDE.md invariant 4)
or a rule is proposed here first, with its evidence, and becomes code only after
the founder decides. When an item is decided, move it to "Decided" with its
date; delete anything that no longer applies. Dated history goes to
`docs/history/project-log.md`, not here.

Last swept: 2026-11-02.

---

## Open

### O3. Vitamin D3 and muscle strength as the negative control (approved 2026-11-03)

Replaces O2 as the next negative control (O2 is on hold: k ≈ 1). Founder
approved the proposal on 2026-11-03.

**Census of candidates (2026-11-03, no model).** Retrieval at intervention scope,
`--full-text-only`, then studies whose title or abstract names the outcome, then
the text ladder:

| Candidate | On topic | Readable | Readable, placebo, no combination in title |
|---|--:|--:|--:|
| **Vitamin D → muscle strength** | 62 | **31** | **19** |
| Vitamin D → depressive symptoms | 42 | 17 | 11 |
| Ginkgo → memory / cognition | 66 | 4 | 2 |
| Magnesium → cramps | 3 | 0 | 0 |
| Omega-3 → depressive symptoms | 4 | 0 | 0 (relevance-gate defect, below) |

Reading the 31 titles: about 10–12 test vitamin D alone against placebo in
athletes, students, children or older adults; the COPD, stroke and Parkinson's
trials are refused as off-target populations. Expected k ≈ 8–12.

**Why this pair.** Published as small at best, and the same outcome, MCID
(0.2 SD, approved 2026-10-03) and measure order as creatine strength, which
passes its benchmark. So the run tests whether the method tells an ingredient
that works from one that does not, with no new MCID.

**Benchmark rows added** (`vocab/benchmarks.json`, all SMD, higher = benefit,
quotes verified by `scripts/benchmark_v2.py verify`):

| id | Estimate | Source |
|---|---|---|
| `vd-str-u65` | 0.03 [−0.08, 0.14] | Beaudart 2014 JCEM (PMID 25033068), abstract, subgroup under 65 |
| `vd-str-65plus` | 0.25 [0.01, 0.48] | same, subgroup 65 or older |
| `vd-str-athletes` | 0.05 [−0.39, 0.48] | Zhang 2019 PLoS ONE (PMC6490896), abstract, 8 RCTs |

Not used: Beaudart's overall SMD 0.17 (P = .02; CI not in the abstract, full
text not open), and Bislev 2021 JBMR (54 RCTs, "does not support a beneficial
effect"; strength only as mean differences in Newton, not comparable with our
SMD or kg pools; in `"excluded"`).

**Run.** `vitamin_d --form vitamin_d3_cholecalciferol --full-text-only
--intervention-scope --outcome muscle_strength`, after `--demo`. The new
`--outcome` flag extracts only the studies naming strength: 71 of 624 relevant
RCTs (about 35 readable, about 280 calls) instead of about 290 readable studies
on every topic (about 2,000+ calls). Expected letter: D or below, estimate
0–0.2 SD. A clear benefit would be a warning about the method.

**Result, run `20261103_205726` (2026-11-03):** 71 screened, 34 read, 37 no
text, 1 failed (S5 max_turns). muscle_strength k = 2, +0.06 [−0.11, +0.22],
C− Moderate; 18 refused (8 off-target population: children, COPD, stroke,
Parkinson's, spinal cord injury, cirrhosis; 5 combination arms; 2 no
vitamin-D-free arm; 3 no usable numbers). The largest trial (DO-HEALTH 2025, n =
2,157) reported grip strength as a mean difference in kPa only, so it could not
enter the SMD pool. Benchmark: 3/3 rows overlap, NOT TESTABLE (coverage 40 %).
The letter led to the 2026-11-04 decision below (now D, Moderate). Audit item: one pooled trial (PLoS ONE 2019,
doi:10.1371/journal.pone.0225600) shows a dose of 500 mg and the measure "hip
flexion strength". The dose is now refused by the S7 dose check (2026-11-04,
below). The measure: the trial reports hip flexion, biceps and pectoral strength
(hand-held dynamometer, N) and hand grip (kg); the grip tier's pattern
`grip|handgrip|dynamomet` matches every "dynamometer" measure, so all four tie and
claim order picks hip flexion. Fix with the next planned prompt bump (the
hierarchy sits in `vocab/outcome.json`, whose edit re-runs S6B and S7; D2b).

**Coverage lever (2026-11-04, no model):** the intervention search kept the top
600 vitamin D trials and, with 624 in the store, never searched again; the
dedicated strength query matches 182, of which the default per-outcome quota (60)
kept a third. `--outcome` now always runs its own uncapped search: **144 on topic,
54 readable** (was 71 and 34). Next: re-run the same command (the 34 read studies
are cached; about 20 new studies, about 150 calls).

**Result, run `20261104_195129` (2026-11-04):** 144 screened, 54 read, 133 calls
(241 cache hits). muscle_strength k = 3, **+0.08 [−0.26, +0.42]** (Hartung–Knapp,
2 df), Low, **I**; benchmark **PASS** (coverage 50 %, width 1.4×, 3/3 overlap):
the first negative control to pass. The letter is I, not a false benefit; the
CI is wide because k = 3 gives the t-interval 2 degrees of freedom. The
PLoS ONE trial's dose is now refused by the S7 check.

**Defect found on the way (not fixed):** `pipeline.relevance.relevance_check`
turns the id `omega_3` into the literal "omega 3", but papers write "omega-3",
"n-3" or "fish oil", so it kept 43 of 2,212 omega-3 RCTs. `beta_carotene`
("beta-carotene", "β-carotene") has the same weakness. Fix before any omega-3 or
beta-carotene run: hyphen-tolerant matching plus the form vocabulary's aliases.
It changes the gate for every ingredient, so it gets its own commit and a
re-count for creatine and vitamin C.

### O2. Glucosamine as the negative control: MCID, measure order, benchmark rows (proposed 2026-11-03; ON HOLD, see O3)

Why glucosamine: vitamin C (run `20261103_101034`) gave k <= 1 everywhere, so its
"does not work" rows could not be tested. Glucosamine for osteoarthritis pain is
the best-documented "statistically detectable, clinically unimportant" supplement,
with a funding effect (manufacturer-funded Rotta trials positive, independent
trials near zero): a pipeline that believes every trial would grade it well.
Every number below was opened and quoted from the source (PubMed abstract or
Europe PMC full text, 2026-11-03).

**1. MCID for `joint_pain`: 0.37 SD** (recommended).

| | |
|---|---|
| Source | Wandel S et al. BMJ 2010;341:c4675 (doi:10.1136/bmj.c4675, PMC2941572), methods |
| Quote | "We prespecified a minimal clinically important difference of 0.37 SD units, corresponding to 0.9 cm on a 10 cm visual analogue scale. This was based on the median minimal clinically important difference found in recent studies in patients with osteoarthritis." |
| Tier | 1: anchor-based values in the same population (OA patients), as summarised by the review |
| Caveat | Those anchor-based studies measured change within a patient; applying them between groups is strict (a smaller between-group difference can still matter). The alternative is the flagged 0.2 SD default |
| Also found | 0.40 SD, Sumsuzzman DM et al. J Clin Med 2024 (doi:10.3390/jcm13237444): "We incorporated an SMD value of 0.40 as a minimum clinically important difference (MCID) to interpret the pain outcome." Shown beside, not used |

**2. Measure order for `joint_pain`** (one effect per trial): WOMAC pain
subscale, then pain VAS / NRS, then WOMAC total, then Lequesne index. Pain
first because pain is the outcome the benchmarks pool.

**3. Benchmark rows** (all SMD, printed with lower = benefit, so
`benefit_direction: "lower"`):

| id | Estimate | Source | Quote |
|---|---|---|---|
| `gl-wandel` | −0.17 [−0.28, −0.05] (95% credible interval), 10 trials, 3,803 patients | Wandel 2010 BMJ, results (full text) | "Corresponding effect sizes were −0.17 (−0.28 to −0.05) for glucosamine" |
| `gl-towheed-nonrotta` | −0.15 [−0.35, 0.05] | Towheed TE et al. Cochrane 2005, CD002946.pub2 (PMID 15846645), abstract | "Pooled results for pain (SMD -0.15, 95% CI -0.35, 0.05) and function using the WOMAC index (SMD 0.03, 95% CI -0.18, 0.25) in those RCTs in which a non-Rotta preparation of glucosamine was compared to placebo did not reach statistical significance." |
| `gl-knapik-indep` | −0.19 [−0.39, −0.02] | Knapik JJ et al. J Spec Oper Med 2018 (doi:10.55460/AUC0-QM7H, PMID 30566740), abstract | "Studies without involvement of the commercial glucosamine industry had a lower (but still significant) pain reduction efficacy (summary SMD = -0.19, 95% CI = -0.39 to -0.02)" |

All three sit below the 0.37 MCID: the expected letter is "no meaningful
benefit", never C or better.

**Excluded, with reason** (go to `benchmarks.json` `"excluded"`): the pools that
include manufacturer-funded trials, Towheed 2005 all trials (SMD −0.61
[−0.95, −0.28]) and Rotta only (SMD −1.31 [−1.99, −0.64]), and Knapik 2018 all
trials (SMD −0.35 [−0.54, −0.16]). The reviews themselves show these are
inflated by funding (Wandel: "Industry independent trials showed smaller effects
than commercially funded trials (P=0.02 for interaction)"). This is a choice:
if our pool lands near −0.6, the benchmark fails, which is the point of a
negative control. Also excluded: Sumsuzzman 2024 (network meta-analysis of
combinations; no plain-glucosamine pain SMD in the abstract) and Liu 2018 BJSM
(no glucosamine numbers in the abstract).

**4. Run**: `glucosamine --form glucosamine_sulfate` (the form most trials
used), after `--demo`. Funding is extracted (S8) but not a grade input, so a
pass here depends on the pool, not on a funding penalty.

**Census before the run (2026-11-03, no model):** 106 relevant glucosamine RCTs,
20 readable (PMC 11, CORE 5, open copies 4). Only about 2 of the 20 test
glucosamine alone against placebo on the knee (Runhaar's prevention trial and its
follow-up, likely one trial). The rest are combinations (refused by invariant 7),
comparisons with no placebo, or other outcomes. The trials behind the benchmarks
are paywalled (Elsevier 20, Springer 14, Wiley 7 of the 86 unreadable). Expected
`joint_pain` k ≈ 1, so the run would not test the negative control either.

**Recommendation**: keep 1–3 on file (correct, sourced, reusable once more text
is readable, e.g. Elsevier enabled), but **do not run glucosamine now**. Instead,
census two or three other "does not work" candidates (no model) and run the one
with the most readable single-ingredient placebo trials.

## Work list (2026-10-28; replaces the 2026-10-15 list, whose items are done or decided below)

Status after run 20261028_082425 and the founder rule of 2026-10-28 (Claude's
recommendation is the decision when it is the most rigorous option, ties to
the cheaper one). "Next run" = settled by the next extraction run.

| # | Item | Status |
|---|---|---|
| A1 | Claim-level arm check refused matched trials over a vehicle or the form's counter-ion | **Done** (Decided 2026-10-28) |
| A2 | S5N mislabels add-on controls `vs_ingredient_arm` (prompt fix failed) | **Done**: contrast from S3 (Decided); 5 reviewer conflicts over the label and the never-reviewed claims settle at the next run |
| A3 | Strength coverage below 50 % | **Done**: 56 %, the benchmark passes |
| A4 | Strength estimate at the low end of the published ones (+0.13 vs +0.20-0.46) | Watch: overlaps all 6, but the two largest meta-analyses only through our upper bound; the figure route added one trial and did not move it |
| A5 | Interaction d's refused (8), arm data figure-only | D1 recovered few; `doi:103390nu12061880` stays out (readers split on the bars) |
| A6 | A sport-skill count ("successful kicks") mapped to muscle power | **Done**: `exclude_measures` |
| A7 | The RA trial's S5N call fails every run (SE = 0 rejected; answer as a string) | Off-target, harmless; fix if disease populations are graded |
| A8 | Reported mean differences that are interaction MDs | Checked: none pooled |
| B1 | Spot audit | **Passed**: seed 3 on run 20261031_201501, 0 consequential errors in 20 (seeds 1 and 2 failed before S4R and the pooled-SE rule) |
| B2 | Stability test | **Passed** (2026-11-02, METHOD §16): same letter on all 5 outcomes with k >= 3, largest estimate change 0.034 SD. Below 90 %, none moving a grade here: S4 items 2, 5, 7 (S4R absorbs them: 96 % after it), `ingredient_isolated` 88 %, outcome mapping 89 % (8 outcomes mapped only in production, 1 only in the fresh run, not explained; 4 of them discarded by the fresh run). Fix these prompts at the next planned bump, not on their own |
| B4 | `baseline_imbalance` flagged trivial baseline gaps | **Done** (Decided 2026-11-02): power D+ Low → D Moderate; takes effect in the archive at the next run |
| B3 | Negative-control benchmark rows | With the next ingredient |
| C1 | **41 of 138 studies extracted from abstracts** under `--full-text-only` | **Done**: no text, skipped (Decided); takes effect at the next run, fewer calls |
| C2 | ARISTOTLE (atrial fibrillation) passed the relevance gate on "creatine clearance" | **Done**: a marker mention |
| C3 | Repository landing pages counted as full text (`doi:101113ep087886`) | Open: no rigorous detector yet; produced no pooled effect |
| C4 | Papers whose figure, table and text disagree | Recorded; counted as paper errors in audits |
| C5 | p-values from tests that do not convert (7) | Refused with reason; no route planned |
| C6 | S4's "double-blind asserted, no placebo described -> 0" | **Checked** in seed 3: the audited false zeros were all cleared by S4R; the true ones (open-label, single-blind) were kept |
| D1 | Figure route | **Built and run** (2026-10-31): 27 claims read, 4 accepted, 3 pooled |
| D2 | High-resolution figures, individual-point plots | Low priority: refusals were mostly unstated bars, not resolution |
| D2b | S6B / S7 payloads carry vocabulary keys only code reads | Strip at the next planned prompt bump (it re-runs both); guarded by a test |
| D3 | "Independently funded only" sensitivity analysis (METHOD §15) | Planned |
| D4 | Grades for other populations | Later |
| D5 | Next ingredient: vitamin C | MCIDs and benchmark rows approved 2026-11-03; founder runs the extraction (117 studies, about 950 calls) |
| E1 | App: connect `grade-v2.ts`, grade card, remove the notice | When v2 validates (METHOD §16) |
| E2 | Phone / Supabase / Google verification; the big merge | Founder-scheduled |

## Decided

All accepted by the founder **"for now, may revisit"** unless stated.

| Date | Decision |
|---|---|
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
| 2026-11-04 | **Grades shown only from a validated list** (founder; `vocab/grades_live.json`, APP §4): the app grades only pinned (ingredient, run, outcomes) entries, never "the newest run", and fails closed. An entry needs its benchmark passing in that run (enforced by `tests/test_grades_live.py`), the run's spot audit passing, and a negative control passing method-wide. Empty today. |
| 2026-11-04 | **S7 doses checked against their own quote** (`pipeline/dose._span_refusal`; founder rule: rigorous and free, no prompt bump): a dose printed in micrograms but stored as mg, or a less-than-daily schedule, is refused (`dose_unit_mismatch`, `dose_not_daily`); a per-kg value copied into a mass field uses the stated body mass. Measured over 725 cached S7 arm readings: 6 refused, all real errors (vitamin D 500 µg/week read as 500 mg/day; 50,000 IU every 2 weeks stored per dose; creatine 3x/week stored as daily), 0 false refusals after trial lengths ("for 6 weeks") were excluded; one copied per-kg value (0.3 g/kg/day read as 300 mg) now gives 21 g. No pooled effect changes (dose is indirectness, not weight). |
| 2026-11-04 | **"Possible" needs estimate ≥ M/2** (founder, was O4; `grade.benefit`). The vitamin D strength negative control (run `20261103_205726`, k = 2, +0.055 [−0.11, +0.22]) read C−, the letter of creatine, only because its CI's top end cleared M: with the same estimate and more trials it would have read D, so less evidence earned a better letter. No new constant (M/2 is the half-threshold already reported). Re-pooled offline: vitamin D strength C− → **D Moderate**; creatine strength +0.139, lean mass +0.123, power +0.103 keep C− (power 0.003 above the floor). Rejected: dropping the row (the 2026-11-02 reason still holds for creatine). |
| 2026-11-03 | **Vitamin C MCIDs** (founder, METHOD §14): `cold_duration` 26.1 h (Barrett 2005, a vitamin C scenario), converted to SD by the median control-arm SD of its duration trials, from spreads only and after extraction, because no SD is published; 25 % severity (Barrett 2007) shown beside. `blood_pressure` 0.2 SD, 2 mmHg shown beside, because its only source (a preprint on nuts) states a convention without its origin. `cold_incidence`, `inflammation_crp`, `glycaemic_control`, `depressive_symptoms`: flagged default, nothing usable found (CRP 0.5 mg/L only in a trial protocol; no HbA1c source opened). |
| 2026-11-03 | **Vitamin C benchmark rows** (founder): 8 rows in `vocab/benchmarks.json` from 7 reviews; negative controls are cold incidence (Cochrane RR 0.97, Keya RR 0.94) and mood (g 0.09, sign read from its subgroup). Abstract numbers only: PMC full text was unavailable for Cochrane and Juraschek. Left out: Ran 2018 and doi:10.1007/s00228-018-2601-7 (retracted); doi:10.1155/2020/8573742 (added to antivirals); Mason 2021 and Guan 2020 (diabetic, hypertensive only); doi:10.1080/10408398.2019.1703642 (vitamin C and/or E); Ashor 2017 (no overall number in its abstract, so `glycaemic_control` has no row); Cochrane's 8 % and Hemilä 2023's 15 % (relative scales we do not pool). |
| 2026-11-03 | **Yes/no outcomes are pooled** (founder): S5N and S5R v1.42 read participants with an event per arm; route `event_counts`, ln(OR) × √3/π on the SMD scale (Chinn 2000; Cochrane Handbook v5.1 §9.4.6); 0.5 continuity correction (`effect_size.RULES`); `pool.ROUTE_RANK` 5.5, after reported estimates of a mean; the risk ratio is pooled for the benchmark only. All METHOD §16 negative-control candidates are event outcomes, and none could run. Episode counts stay unpooled. |
| 2026-11-03 | **Vitamin C preparation** (Claude per founder rule): `blood_pressure` and `glycaemic_control` are `lower_better`, because null refused every arm-statistics effect; `measure_hierarchy` for those two, `inflammation_crp` and `cold_duration`; benchmark rows may carry `benefit_direction`, and units ignore spacing. Re-pooled creatine: strength, lean mass and power estimates unchanged; blood pressure k 0 → 2 and blood sugar k 0 → 2, both I. |
| 2026-11-02 | **New benefit row "Possible"** (founder; `grade.TABLE`, `grade.benefit`): estimate > 0, CI excludes meaningful harm and holds both 0 and M; C− at High (unreachable) and Moderate, D+ at Low, I at Very low. "None" denied a benefit still inside the CI (strength +0.14 [-0.03, +0.30] read D); making those inconclusive would have put every creatine outcome at I, calling 14 trials unstudied. No new letter or constant. Must be tested by the negative controls: if a known failure earns C−, the row changes. |
| 2026-11-02 | **One dominant trial is shown, not downgraded** (Claude per founder rule). GRADE has no dominance domain and leave-one-out is already computed and stored. Measured: `doi:101249mss0000000000003202` carries 46 % of strength and 52 % of lean mass; leave-one-out range +0.105 to +0.222 and +0.102 to +0.141. The grade card (E1) must show the largest trial's weight beside the letter; no new constant. |
| 2026-11-02 | **A baseline gap counts as a flaw only beyond chance** (Claude per founder rule; `effect_size.RULES["baseline_gap_z"] = 1.96`, |gap| / SE on baseline SDs when verified, else endpoint SDs). RoB 2 question 1.3 asks whether a gap suggests a problem with randomisation; comparing it to the endpoint difference flagged null trials for trivial gaps, and ANCOVA already corrects the size. Downgrade-never-refuse (2026-10-03) stands. Replayed on 20261031_201501: flagged pooled effects 13 → 0; power D+ Low → D Moderate; no estimate moved; strength and lean mass unchanged. The rule fires on nothing in this run, so only unit tests exercise it. |
| 2026-10-31 | **Risk of bias is read twice: a flaw counts only when both readers report it** (Claude per founder rule; S4R on Opus, called only when S4 reports a flaw in a study with an effect; `pool.confirmed_s4`). Two independent RoB assessors is the Cochrane standard. Measured: in both spot audits every S4 error was a false flaw, prompt edits did not stop them, and on 8 known cases S4R cleared all 5 false flaws and kept both true ones. |
| 2026-10-31 | **An SD derived from an SE or CI of a result pooled over visits is refused** (Claude per founder rule). Measured: 3 pooled effects, none in strength or lean mass, incl. a g of 1.13. |
| 2026-10-31 | **Rejected: taking the error-bar kind from a paper's statistics statement** (about 4 non-strength effects; a paper can state SD for tables and plot SE, and an SE read as SD shrinks the effect by sqrt(n)). The 2 % figure tolerance is not moved. |
| 2026-10-28 | **The figure route** (`figure_means`, Claude per founder rule; pilot 2026-10-26): for a claim whose text gives no effect, its caption-identified PMC figure read by S5F and S5FR; kept only on agreement within 2 % of the y-axis (`figure.RULES`, new constant), the same plotted quantity and error-bar kind; plotted means only; ranked last (`pool.ROUTE_RANK` 7); every outcome also shown without it. Measured reach on run 20261028_082425: 23 (study, outcome) pairs in 16 studies, 3 of them strength (`doi:103390nu12061880`, `doi:103390nu9111169`, `doi:103390nu8030143`). Rationale: Cochrane accepts data read from graphs with dual extraction; the pilot put the median error at 0.03 SD. |
| 2026-10-28 | **Under `--full-text-only` an abstract is never extracted** (`run.corpus._best_text` returns no text for an abstract-only tier; the worker skips it as "no text"). Measured on run 20261028_082425 (cache-only tiers): 41 of 138 studies had been extracted from abstracts (36 with claims; 1 pooled effect, exercise recovery); without them strength coverage 42 -> 52 % and the strength benchmark PASSES (6/6, width x0.9), lean mass 79 %. Implements the 2026-10-17 decision. |
| 2026-10-28 | **Vehicles and counter-ions are not co-interventions** (Claude per founder rule): a bare carrier (`vocab/cointervention.json`) on every ingredient arm is the vehicle; the form's counter-ion (`vocab/form.json` `counter_ion`, via S7) is the form. A carrier only some ingredient arms get stays a co-intervention. Measured: 3 matched trials recovered (dextrose, maltodextrin, creatine nitrate); strength k 10 -> 13. |
| 2026-10-28 | **The contrast label comes from S3's arm facts** when both claim arms resolve (Claude per founder rule; `eligibility.with_s3_contrast`, also in `review.reconcile` and the S5R selection). Measured: the v1.41 wording left 20 mislabels. |
| 2026-10-28 | **Excluded measures per outcome** (`exclude_measures`; muscle power: sport-skill counts) and **"creatine clearance" is a marker mention** in the relevance gate (Claude per founder rule). |
| 2026-10-26 | **Timepoint: the end of the randomised supplementation period** (S5 `timepoint_role`, v1.41; `pool.TIMEPOINT_RANK` after the measure hierarchy: end, unstated, interim, after stopping). Measured case: `doi:103390nu17061081` was pooled at its 7-day wash-in. |
| 2026-10-26 | **A reported SMD is pooled only as a between-arm contrast** (S5N / S5R `smd_basis`, both readers must confirm). Measured on run 20261026_034529: the two pooled reported SMDs were both interaction d's from `doi:103390nu12061880` (leg press strength d = 0.33, endurance d = 0.95); refusing them takes strength C → **D Moderate** (k = 11 → 10, +0.19 → +0.14), the trial's arm data being figure-only. |
| 2026-10-26 | **v1.41 extraction bundle** (one re-run): S4 item 2 null for a placebo with blinding unmentioned, item 7 from stated counts only; S5 `timepoint_role`; S5N / S5R contrast wording, `sd_pre_*`, `smd_basis`. |
| 2026-10-26 | **Polarity per measure:** `vocab/outcome.json` `measure_direction` rules (11 outcomes) override an outcome's polarity for a measure (fatigue scores, PSQI / Hooper, sprint and time-trial times, reaction times, errors, fatigue indices, losses); a mixed measure is refused as "direction unclear". A sign that disagrees with S5N's favoured arm is flagged, not refused. Measured on run 20261026_034529: the Hooper fatigue effect -0.17 → +0.17; no other pooled effect changes (sprint times lose to power / jump in the hierarchy); 2 claims refused as unclear. |
| 2026-10-26 | **Endpoint effects are ANCOVA-adjusted for the baseline difference**, for every parallel trial whose arms' baselines are verified, never only the imbalanced ones (`effect_size.RULES["ancova_r"] = 0.5`; each outcome also reports r = 0.3 and 0.7). Pre SDs are not extracted, so the post SDs stand in (S5N / S5R to read them in v1.41). Measured on run 20261026_034529: 11 of 34 pooled endpoint effects had pointed the other way from their change; strength B+ → **C Moderate** (+0.21 → +0.19 [+0.01, +0.38]; B+ at r = 0.3), lean mass D+ Low → **D Moderate** (+0.14), power I. Converting only the `baseline_imbalance` trials is biased by construction (lean mass +0.25) and was ruled out. |
| 2026-10-26 | **Eligibility per claim: arms whose known co-interventions differ are refused** (`eligibility.unmatched_claim_arms`; unknown keeps). Measured on run 20261026_034529: 5 claims refused, all one trial (`doi:103390nu13072303`, creatine + training + beef protein vs a no-training control, pooled at g 1.09-1.27); re-pooled, strength B+ (k = 12 → 11, +0.24 → +0.21), lean mass D Moderate → **D+ Low** (k = 11 → 10; its no-flaw weight falls below half), power I. |
| 2026-10-26 | **S5N / S5R contrast wording fix (v1.41), to run with the post-audit re-extraction.** S5N labels add-on controls (creatine + X vs X, X = caffeine, whey, bicarbonate, training) `vs_ingredient_arm`: 8 claims at v1.39, 21 at v1.40, which refuses the matched pair invariant 7 keeps. Tell the model the target ingredient alone decides the label, with that example. Upper bound offline (label corrected from S3 arm presence): estimates return to the v1.39 run's. |
| 2026-10-25 | **Effects from an exact p-value: built** (`effect_size` route `smd_from_p`, ranked last). Only an exact two-sided p from a two-group test of the two arms (S5N / S5R `p_test`, which both readers must agree on), on endpoint values or changes, in a parallel trial with both arm sizes and a stated favoured arm; every other test refused with its reason; each outcome that uses it also reports estimate and letter without it. Measured: 8 creatine trial-outcomes refused as "only a p-value" on run 20261023_190836. |
| 2026-10-25 | **Spot-audit pass rule:** consequential errors only; 0-1 of 20 pass, 2-3 extend to 40 (pass at ≤ 3), ≥ 4 fail; one reversed direction fails (METHOD §16). |
| 2026-10-25 | **Stability pass rule:** same letters for outcomes with k ≥ 3 (one step only where threshold-sensitive), estimates within 0.1 SD, ≥ 90 % agreement per grade-feeding fact (METHOD §16). |
| 2026-10-25 | **Grade card shows the letter at the threshold only**, with a "borderline" marker when the M/2 or 2M letter differs (APP §4). |
| 2026-10-25 | **S4 items 3, 4 and 6 stay reported only**, not graded. Measured: items 3 / 4 unknown for 21-22 of the 22 trials pooled for strength, lean mass or power, so grading them would change no creatine letter; revisit for an ingredient with registered trials. |
| 2026-10-25 | **Lean mass keeps the 0.2 SD threshold.** Searched 2026-10-20: no anchor-based MCID exists for lean or fat-free mass (a surrogate people do not feel); 0.2 SD is the standard distribution-based smallest worthwhile change, and the creatine benchmark rows sit around it (+0.11 to +0.24 SD). |
| 2026-10-25 | **Attrition: reporting gaps are not a flaw; a real attrition problem is.** S4 item 5 = 0 (per-arm numbers or reasons missing) is "unclear"; the new S4 item 7 (dropout ≥ 20 %, differing between arms, or caused by the intervention) is "concerns" (S4 v1.40). Re-pooled run 20261023_190836 before item 7 exists: strength C+ (Low) → **B+ (Moderate)**, lean mass D+ (Low) → **D (Moderate)**. |
| 2026-10-25 | **Per-agent prompt versions** (`claude_adapter.AGENT_PROMPT_VERSION`): a one-agent prompt change re-runs that agent only (CLAUDE.md invariant 3). |
| 2026-10-20 | **Risk of bias downgrades only for a reported flaw** (no blinding/placebo, incomplete attrition reporting, baseline imbalance), never for an undescribed method or an unknown item (`grade.RULES["rob_no_flaw_weight_ok"]`, `pool.rob_status` "concerns"). Replayed run 20261019_235728: strength D+ (Low) → C (Moderate), k = 12, +0.18 [+0.04, +0.31]; lean mass and power unchanged (I). |
| 2026-10-20 | **Spot audit is a validation check** (METHOD §16); pass rule open (decision 4). |
| 2026-10-20 | **S4 item 1 counts any named randomisation tool or procedure** (`PROMPT_VERSION` v1.39). Measured: 7 of 86 item-1 zeros quoted one. |
| 2026-10-20 | **S5 collapses only onto a value the paper prints** (no invented left + right or multi-test composites), drops baseline-only measures, names the test rather than its place in the session; S6B: a fresh test before a time trial is the capacity (v1.39). |
| 2026-10-16 | **Imprecision scales with information size:** −1 below 400 participants, −2 below 200, −3 below 100 (`grade.RULES` `ois_*`). Measured: the single 14-participant trials that graded A now grade I; no other creatine letter changed. |
| 2026-10-16 | **Populations:** only healthy-adult trials are graded for a healthy-adult product; other populations stay excluded (measured: including them adds 5 trials and lowers strength C− → D+). Separate population grades are for later. |
| 2026-10-17 | **Data comes only from the trial papers' own full text:** no abstract-only extraction, no outside sources (other databases, reviews' forest plots); the coverage rule is unchanged. Revisit only for a reliable way to read data from the studies themselves. |
| 2026-10-16 | **MCIDs are sourced per ingredient, as it is added** (METHOD §14): before an ingredient's run, its graded outcomes without an approved MCID get a sourced, quoted table for the founder to approve; until then the flagged 0.2 SD default stands. Natural-unit MCIDs also keep their own unit so a result can be read in it. First: vitamin C. |
| 2026-10-16 | **Second reviewer (S5R) on by default** (~25–35 Opus calls per creatine run). |
| 2026-10-15 | **v2 is the method; v14 retired** (`docs/history/v14-scoring-model.md`). The app shows no grade until v2 validates. Grok backend, SR-table route, table route and the Evidence Ledger removed. |
| 2026-10-13 | Off-target populations excluded for now (confirmed 2026-10-16, above). |
| 2026-10-12 | Risk of bias read with S4's own meanings: HIGH only when blinding/placebo is missing; an undescribed randomisation method or incomplete attrition reporting is "some concerns" (METHOD §12). |
| 2026-10-05 | Two poolability fixes: an arm's missing n taken from S3's arm with the same label (flagged, variance only); matched add-on pairs kept (METHOD §8). |
| 2026-10-04 | Benchmark pass rule (`benchmark.RULES`, METHOD §16): coverage ≥ 50 %, CI width ≤ 2× the published median, overlap > half; failing coverage or precision is "not testable". Claims the two reviewers disagree on are refused, not adjudicated. |
| 2026-10-03 | Method v2 adopted. Letter grades with the table in METHOD §13. MCID policy (METHOD §14) and the first five approved values. GRADE thresholds in `grade.RULES` (METHOD §12). A CI too wide for any benefit row grades I. `adjacent` populations reported, not downgraded. Second reviewer: a different Claude model (Opus, 1 % tolerance); a different vendor later. Registry rule: −1 publication bias when unpublished registered trials ≥ trials pooled. Dose indirectness only below half or above double the trial dose. Baseline imbalance downgrades, never refuses. Per-arm SD from SE / CI (Cochrane §6.5.2.2) and the printed-table consistency guard. Next ingredient after creatine: vitamin C. |
| 2026-08-07 | Predatory venues are flagged and counted, never weighted (METHOD §15). |
