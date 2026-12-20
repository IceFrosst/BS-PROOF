# Vocabularies

| Path | What | Read by |
|---|---|---|
| `form.json` | the ingredients and forms the app accepts: labels, aliases, salt families, molar masses, the `*_unspecified` form per ingredient | the app's catalog, typed entry and dose conversion (`lib/analyze/catalog.ts`, `vocab.ts`), `GET /api/graded`, and `v3/export.py` (every app form id gets its grades) |
| `v3/*.json` | the signed evidence-method rules: `rules.json` (size, certainty, the letter matrix, gates), `mids.json`, `outcomes.json`, `forms.json` (form equivalence for grading), `nodes.json` (population groups), `display.json` (live pins, display policy) | `v3/` through `v3.vocab.require_signed`; `python3 -m v3.vocab` validates them and lists open items |

The v2 vocabularies (`outcome.json`, `population.json`, `benchmarks.json`,
`cointervention.json`, `grades_live.json`, the predatory-venue list) were retired with v2 on
2026-12-20 (tag `pre-cleanup-2026-12-20`).

## Rules

**These are data, not code.** Adding an ingredient to the app means adding a block to
`form.json`; grading it means signing its outcomes, forms and groups in `v3/` first.

**Never guess a specific form.** Every ingredient has exactly one `*_unspecified` form. A
label that does not state the form gets that one, whose grades say the form is not assessed.

**The model never does the dose arithmetic.** The label read reports the compound dose and
the form id; `lib/analyze/vocab.ts` converts with the molar masses recorded here. When
`conversion_safe` is false it returns no number rather than one it cannot justify.

**`v3/` items are signed.** Each carries `status`, `signed_by`, `signed_on` and
`signed_value` (equal to `value`); code refuses an unsigned or moved one, and the ruleset
hash stamps every grade. Changes are founder decisions (`docs/DECISIONS.md`).
