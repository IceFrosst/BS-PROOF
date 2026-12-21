# How a grade is made (evidence method v3, draft)

A plain-language walk-through of where the letters on the Grades screen come from, what
they mean, what they cannot tell you yet, and what comes next. It explains; it does not
define. The rules themselves live in `vocab/v3/rules.json` (signed), the design and its
history in `docs/V3.md`, and the API fields in `docs/API.md`. When this file and those
disagree, they win and this file is out of date.

Snapshot: 2026-12-03, ruleset `3889efc062e42e69` (2026-12-12/15: the disputed-population rule, magnesium, vitamin C and omega-3 setups, the age edge rule and the triglyceride MID changed; 2026-12-21: the dose rules signed, not yet applied; no live letter moved), runs pinned in `vocab/v3/display.json`
(creatine `20261123_035741`, vitamin D `20261123_053157`; from 2026-12-15 vitamin C
`20261212_203420` and omega-3 `20261214_234426`).

## 1. In one paragraph

A letter answers one question: **for this group of people, taking this form, does this
ingredient change this outcome, by how much, and how sure are we?** It is never made in the
app and never written by a model. Offline, a Python pipeline finds published systematic
reviews, has two AI models copy each review's pooled result with a verbatim quote, keeps a
number only when both models copied the same one and the quote checks out, picks one
"index" review per outcome and population group, and then fixed code turns that result into
a letter: **how big** the effect is (against a minimum important difference) times **how
sure** we are (GRADE certainty). The letters are exported to a JSON file the app looks up
when a label is scanned. Today this is a **draft**: two ingredients, not yet validated, and
every grade carries its warnings.

## 2. From a scanned label to a card

```
photo / typed choice
  └─ label read (model, prompt label-v1.4) → ingredient + form ids, checked against vocab/
       └─ lookup: data/v3/grades/<ingredient>.json, the product's form   (lib/analyze/grade-v3.ts)
            └─ every outcome × every population group → one record each
                 └─ Grades screen: one card pile per ingredient on the label (lib/ui/grades.ts)
```

- The model only **reads the label**. It names the ingredient and form; code checks both
  against the vocabularies. Nothing it says enters a grade (CLAUDE.md invariant 1).
- The lookup does **no maths** in TypeScript. Python has already graded every form the app
  knows (§6). An ingredient with no export answers `not_graded`; an unknown form falls back
  to `<ingredient>_unspecified`, whose grades say the form was not assessed.
- **Graded today:** creatine (lean mass, strength, power, memory) and vitamin D (strength,
  power, fractures, hip fracture, falls, mortality, respiratory infection, depressive
  symptoms, systolic blood pressure); from 2026-12-15 vitamin C (catching a cold, cold
  duration; adults, children) and omega-3 (cardiovascular events, mortality, systolic blood
  pressure, depressive symptoms, triglycerides; triglycerides not gradable in the pinned run,
  graded before the triglyceride MID). Magnesium waits for a run under its 2026-12-12 groups.
  Everything else is `not_graded`.
- The dose on the label is **not used** yet (§9).

## 3. Where the grades come from: one offline run per ingredient

`.venv/bin/python -m v3_extract.run <ingredient>` (founder runs it; it calls Claude). Each
step's numbers below are from the pinned creatine run.

| Step | What happens | Who decides | Creatine run |
|---|---|---|---|
| 1. Find | Europe PMC: systematic reviews and meta-analyses with the ingredient in the title | code | 106 found |
| 2. Screen | two models (Sonnet, Opus) say "relevant?"; excluded only when **both** say no | models, tie = include | 36 kept |
| 3. Read | full text when open (methods, results, tables), else the abstract. Cochrane is never sent to a model, only cited. A retracted paper or retraction notice (Europe PMC types) is never read, only counted | code | 26 full, 10 abstract |
| 4. Copy results | two models each copy every pooled result: estimate, CI, k, N, I², population, forms, with a **verbatim quote**; a third question set scores review quality (AMSTAR 2) | models copy, code checks | 300 kept, 40 refused |
| 5. Check | each number must be in its quote (sign included); a result is kept only when **both** readers copied the same numbers; a count they disagree on becomes unknown | code | |
| 6. Pick the index review | per outcome and population group: passes the quality gate (≤ 1 AMSTAR critical flaw) → matches the group → most recent search → largest k. Other reviews are shown as concordance, **never pooled together**. A review of reviews (an umbrella review, by its title) is refused, never index nor concordance | code | |
| 7. Per-trial table | when the index review prints its trials (in text or as a forest plot image), both readers copy them; used only if they re-pool to the review's own estimate. Gives the risk-of-bias share and fills a missing k, N or I² | models copy, code checks | 5 read, 2 used |
| 8. Newer trials | RCTs published after the index review's search date are found, screened and read; re-pooled with the review's table when there is one, otherwise reported as "k newer trials not incorporated" | models copy, code pools | 30 found, 4 usable |
| 9. Grade | certainty × size → letter (§4, §5) | code only | |

The run writes `reports/v3/<run>_creatine.json` and a summary table. A run goes live only
when the founder pins it in `vocab/v3/display.json` and `python -m v3.export` regenerates
`data/v3/grades/`.

## 4. How big: the size category

Every outcome has a **minimum important difference (M)** in `vocab/v3/mids.json`, in the
outcome's natural unit when there is one (lean mass: 1 kg), otherwise in standard deviations
(SMD: 0.2 trivial, 0.5 large), and for yes/no outcomes on the log risk-ratio scale (by
default a 25 % relative change). The estimate is turned "benefit-positive" first, so bigger
is always better. Then the categories are tried **in this order** and the first that fits
wins:

| Category | Rule (estimate and its 95 % CI) | In words |
|---|---|---|
| large | estimate ≥ M and CI above 0 | a clear, meaningful benefit |
| small | ½M ≤ estimate < M and CI above 0 | a real but smaller benefit |
| null | CI reaches 0 and CI upper < ½M | rules out even half a meaningful benefit |
| trivial | estimate < ½M and CI upper < M | at most a small benefit, likely none worth having |
| uncertain | anything else | the CI is too wide to say |

A clear **harm** (estimate ≤ −M, CI below 0) is still "null" for the letter but carries a
harm flag, meant for the safety lane (not built, §9).

## 5. How sure: GRADE certainty

Starts at **High** for a pool of randomised trials (Low if any non-randomised study is in
it). When the index review passes the quality gate with **no** critical flaw, its own GRADE
rating is adopted instead, and only our indirectness checks are applied on top. Each
change is recorded with its reason, and the card can show them.

| Domain | Goes down when | By |
|---|---|---|
| Risk of bias | over 50 % of the pooled weight is in high-risk trials (from the review's own per-trial judgements; else its count of high-risk trials; else its own GRADE call) | −1 |
| Inconsistency | I² > 60 % (k ≥ 3), or two trials significant in opposite directions | −1 |
| Imprecision | total N < 400, or the CI crosses a category boundary; N < 100 → −2; one trial under 400 people → −2 | −1 / −2 |
| Indirectness: form | the evidence used a related form (salt, vitamer) rather than the product's | −1; a different molecule (rule b) → excluded |
| Indirectness: population | the evidence is from a neighbouring group, not this one | −1 |
| Indirectness: dose | product dose below the trials' minimum (−1) or below half (→ Very low) | not applied yet (§9) |
| Publication bias | Egger p < 0.1 with k ≥ 10 | −1 |

Indirectness together is capped at −2. Imprecision lowers certainty **only**; it does not
also change the size category (a v2 mistake that counted it twice).

## 6. The letter

| Certainty \ size | large | small | trivial | null | uncertain |
|---|---|---|---|---|---|
| **High** | A | B | D | F | ? |
| **Moderate** | A | C | D | F | ? |
| **Low** | C | D | D | D | ? |
| **Very low** | ? | ? | ? | ? | ? |

- **A** = a large benefit we are fairly sure of. **F** = we are fairly sure there is no
  meaningful benefit. **D** = small or trivial, or a weakly supported result.
- **F is a finding, not a gap.** "No usable review" is never an F (CLAUDE.md invariant 8).
- **Population groups.** Each ingredient has a few fixed groups in `vocab/v3/nodes.json`
  (creatine: men and women who resistance-train, adults who don't, adults 55+ who train,
  adults and older adults for memory; vitamin D: replete adults, deficient adults, replete
  older adults). Every group gets its own letter, so the same ingredient can be an A for
  one group and a D for another. With no user profile yet, the app shows every group.
- **Product form.** The run grades the reference form; the export re-grades each grade for
  every form the app knows, taking the worse of the product's and the evidence's form rule
  (`v3/product.py`). A vitamin D2 product graded on D3 evidence loses a level (rule c:
  F stays F for fractures, from High to Moderate). A different molecule or prodrug is
  excluded (rule b): creatine HCl, buffered and ethyl ester, and calcifediol, show "Not
  graded". A form missing from `forms.json` (creatine citrate, malate, nitrate, or an
  unstated form) leaves form indirectness unassessed, so the grade is incomplete.

## 7. Complete, incomplete and the cards you see

A grade is **complete** only when every domain in §5 could be assessed. When one could not
(no per-trial risk of bias, no N, no I²), the record keeps its letter but is marked
**incomplete**, and the app shows "?" instead (founder 2026-11-23: "draft with flags").

| Record | Card | Example today |
|---|---|---|
| complete, letter A–F | the letter, with its parts | creatine lean mass, women who train: **A** |
| incomplete, with a cautious letter | "?" + "At most X" + what could not be assessed | creatine lean mass, men who train: letter A, card "?" / "At most C" |
| incomplete, cautious letter "?" | "?" + "May be too uncertain" | creatine strength (N unknown) |
| complete, letter "?" | "?" + "No letter for this group" (the numbers are real, the evidence is too uncertain) | vitamin D power, deficient adults (very low certainty) |
| `not_gradable` | "No usable review" | creatine power |
| `no_evidence` | "Not graded", with the reason | every grade for a creatine HCl or a calcifediol product (form rule b) |
| `human_review` | "Waiting for review" (a large newer trial contradicts the review) | none today |

Every card carries the draft notice and its flags; a letter always travels with its
estimate, CI, k, N and certainty (invariant 8). Cards in a pile are sorted best first.

## 8. Two worked examples

**Vitamin D3, any fracture, replete older adults → F (complete).**
- Index review doi:10.1007/s11606-024-08933-1: RR 1.03 (0.93–1.14), 7 trials, 71,899 people.
  Quote: "There was no significant difference in total fracture incidence (RR 1.03; 95% CI 0.93-1.14 …)".
- Size: on the log-RR scale with M = a 25 % reduction, the CI's best case (about a 7 %
  reduction) is below half of M → **null**.
- Certainty: starts High; 29 % of the trials at high risk (by the review's own count, under
  50 %) → no change; N is large → stays **High**.
- High × null → **F**: we are fairly sure vitamin D does not prevent fractures in people who
  are not deficient. Flag: one other review's CI does not overlap this one.

**Creatine monohydrate, lean mass, men who resistance-train → card "?" / "At most C".**
- Index review doi:10.3389/fnut.2026.1800546, its resistance-training subgroup: +3.39 kg
  (1.77 to 5.02), 12 trials, 228 people. M = 1 kg → **large**.
- Certainty: High → −1 for imprecision (N 228 < 400) → **Moderate**. Risk of bias could not
  be assessed (the review prints no per-trial judgements we could read) → **incomplete**.
- Moderate × large → stored letter **A**; counting the unassessed domain against it gives
  Low × large → cautious letter **C**.
- Flags: a subgroup, not the review's main result; 7 other reviews' CIs do not overlap it;
  a hand-kept watch item says +3.39 kg is about three times what other reviews report for
  trained adults (about 1.1–1.4 kg).

## 9. What it lacks today

Roughly in order of how much they matter for trusting a letter:

1. **Not validated.** The rules were tuned on creatine and vitamin D; the held-out test
   (magnesium plus one unseen ingredient, graded once, blind; V3 §5, M5) has not run. Every
   grade is "AI-assessed" and no human has signed one.
2. **Risk of bias is borrowed.** Our own RoB 2 reader scored 38 % against the hand-checked
   gold set (threshold 80 %), so it is recorded but enters no grade. Risk of bias comes only
   from what the reviews print, and most print it only in figures. That is why so many
   grades are incomplete.
3. **"At most X" reads the wrong way round.** The cautious letter is what the grade becomes
   if every unassessed domain costs a level: the **low** end, not a ceiling. Men who train,
   lean mass: stored A, cautious C, so the real letter is likely between C and A, while the
   card says "At most C". (It is not a strict floor either: an unknown N can cost two
   levels.) The wording lives in `v3/readiness.py`, `docs/API.md` and `lib/ui/strings/en.ts`;
   changing the flag text is a backend change, so it needs the founder's call.
4. **The dose is ignored.** v3 does not yet extract the trials' doses, so a label's 1 g of
   creatine gets the same letter as 5 g (`dose_generic` flag). How doses will be read and compared is signed (`docs/DECISIONS.md`, 2026-12-21); not built yet.
5. **No safety lane, no EU-claim field.** A letter says nothing about whether a product is
   safe; the harm flag has nowhere to go yet (M6).
6. **Some minimum important differences are ours, not published.** Lean mass 1 kg is "set
   by the platform, no published anchor"; yes/no outcomes use a 25 % default.
7. **Unstated populations count as matching.** When a review does not state sex, age or
   nutrient status, it is assumed to include the group and flagged (founder 2026-11-10).
   This is why creatine lean mass for women rests on a review that does not state sex.
8. **One review decides.** The index review's result is the grade; disagreeing reviews only
   raise a `concordance_conflict` flag. Creatine strength rests on a network meta-analysis
   (direct and indirect comparisons mixed), which v3 does not yet assess.
9. **Four ingredients, a fixed outcome list,** one Claude model family screening and reading
   (the plan wants a second vendor), and discovery by review title only.
10. **No living updates.** No retraction check, no sign-off queue for a letter that moves,
    no "evidence pending" state from trial registries.
11. **No user profile,** so every group is shown and nothing is personalised.

## 10. Next steps (recommended order)

1. **Fix the "At most X" wording** (§9.3): a small backend text change plus the UI string;
   founder decision first.
2. **Get risk of bias in**, the biggest cause of "?": the supplement RoB reader for the
   BMJ reviews, a human assessor for the gold set's RoB 2, then re-score V3RB/V3RBR v3.1.
3. **Trial doses**, which retire `dose_generic` and let the label's dose matter.
4. **M5, held-out validation** on magnesium plus one unseen ingredient, before calling any
   grade more than a draft.
5. **M6 lanes:** safety (EFSA upper limits, interactions, AIS/WADA), the EU-claim field,
   retractions, the sign-off queue.
6. **Published MIDs** to replace the platform-set ones, each with a quote.
7. **More ingredients**, each with its outcome list signed first.

Each lands the same way: a new run, the founder pins it, `python -m v3.export`.

## 11. What keeps it honest (do not undo)

- **Models read, code decides.** No model writes a letter, a size or a certainty level.
- **Two readers and a quote** for every number; disagreement makes a value unknown, never
  averaged and never "the higher one" (invariant 9).
- **Unknown stays unknown** (invariant 5): it makes a grade incomplete instead of being
  guessed.
- **Reviews are never pooled with each other**, and a review is never treated as a trial
  (invariant 6).
- **Rules are signed before they are used.** `vocab/v3/` items carry the founder's
  signature; code refuses an unsigned or moved value (`v3.vocab.require_signed`).
- **Reproducible.** Each record stores its inputs and ruleset hash; `v3/product.py regrade`
  reproduces it exactly, and `python -m v3.export --check` fails on a stale export.
- **v2 is retired** (2026-12-20). v3 keeps only its pooling maths
  (`pipeline/meta_effects.py`) and trial identity (`pipeline/dedup.py`), reached through
  `v3/primitives.py`; the rest is archived (`docs/history/v2-method.md`).

## 12. Where things live

| What | File |
|---|---|
| Signed rules (size, certainty, matrix, gates) | `vocab/v3/rules.json` |
| Minimum important differences | `vocab/v3/mids.json` |
| Population groups | `vocab/v3/nodes.json` |
| Forms and their equivalence rules | `vocab/v3/forms.json` |
| Outcomes per ingredient | `vocab/v3/outcomes.json` |
| Pinned runs, watch items, display policy | `vocab/v3/display.json` |
| The grader | `v3/magnitude.py`, `v3/certainty.py`, `v3/grade.py`, `v3/reviews.py`, `v3/trials.py` |
| The model side (find, screen, read) | `v3_extract/` |
| Product form re-grade, flags, export | `v3/product.py`, `v3/readiness.py`, `v3/export.py` |
| What the app serves | `data/v3/grades/<ingredient>.json` |
| App lookup and cards | `lib/analyze/grade-v3.ts`, `lib/ui/grades.ts` |
| Run outputs | `reports/v3/<run>_<ingredient>.json` and `_summary.md` |
