# BS-PROOF

Evidence grading for dietary supplements, at the resolution the science actually
supports.

Every existing tool scores **ingredients**. "Ashwagandha: 3/5 stars." But
*"ashwagandha works for stress"* is four questions:

- which **preparation**? KSM-66 root extract behaves nothing like leaf powder
- at what **dose**? 600 mg/day has trials behind it; 125 mg does not
- for which **outcome**? cortisol ≠ subjective anxiety ≠ sleep latency
- in **whom**? deficient ≠ replete, and the answer can flip

BS-PROOF grades the product, per outcome:

```
ECU = (ingredient, form, dose, outcome, population)
```

## How a grade is made

The way an evidence review panel works, automated (`docs/GRADING.md`):

1. Find the published systematic reviews and meta-analyses for the ingredient.
2. Two AI models, independently, **only copy** each review's pooled results, each with a
   verbatim quote. Code keeps a number only when the quote contains it and both models
   copied the same one; anything else is refused or left unknown.
3. Deterministic code picks one "index" review per outcome and population group (quality
   gate, best match, newest search, most trials), adds trials published since, and grades
   the result: how big the effect is against the outcome's minimal important difference,
   how sure we are (GRADE: risk of bias, consistency, precision, how well the evidence
   matches *your* form and group), and a letter from a fixed table of size × certainty.

A letter always travels with its estimate, confidence interval, number of trials and
certainty. Missing evidence never looks like a low grade: *not studied* must never look like
*studied and failed*, and an incomplete grade shows "?".

**Status:** the app shows these grades as a **draft** with warnings, for creatine,
vitamin D, vitamin C and omega-3. The rules are signed by the founder; validation on
held-out ingredients has not run yet (`docs/V3.md`).

## Quick start

### The app

```bash
npm ci
cp .env.example .env.local   # set DEEPSEEK_API_KEY for photo reads
npm run dev                  # http://localhost:3000
```

Photograph a Supplement Facts label, or type ingredient + form + dose. The result shows
what the label says and, for creatine, vitamin D, vitamin C and omega-3, the draft grades.
Without a model key the photo path returns 503; the typed path still works.
Details: `docs/APP.md`. On a phone with the live camera: Android
`adb reverse tcp:3000 tcp:3000`, then open `localhost:3000`.

Gates: `npm run typecheck && npm run lint && npm test && npm run build`;
`npm run test:e2e` for the Playwright + axe suite.

### The evidence pipeline

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
python3 -m pipeline.invariants      # structural rules, no model, no network
python3 -m v3.vocab                 # the signed rules, no model, no network
.venv/bin/python -m pytest -q tests/

.venv/bin/python -m v3_extract.run creatine --demo   # 3 reviews, no report (Claude subscription)
.venv/bin/python -m v3_extract.run creatine          # the full run
```

Runs land in `reports/v3/` (JSON and a summary table). Full guide: `docs/PIPELINE.md`.

## Docs

| File | What it is |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Rules, invariants, workflow and current state. **Read before changing code.** Other agents: [`AGENTS.md`](AGENTS.md) |
| [`docs/GRADING.md`](docs/GRADING.md) | How a grade is made, in plain words, what it lacks and what comes next |
| [`docs/V3.md`](docs/V3.md) | The method's design and its milestones |
| [`docs/PIPELINE.md`](docs/PIPELINE.md) | How to run an evidence run, its switches, how to replay and check one |
| [`docs/APP.md`](docs/APP.md) | The app: screens, the scan, grades, history, sign-in, waiting list |
| [`docs/API.md`](docs/API.md) | The API contract, with real example answers |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Open founder decisions and what has been decided |
| [`docs/PAPERS_APIs.md`](docs/PAPERS_APIs.md) | Where full text comes from and which keys add papers |
| [`docs/history/`](docs/history/) | Archives (the retired v14 and v2 methods) and the dated project log — not a task list |
