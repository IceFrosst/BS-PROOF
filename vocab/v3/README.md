# v3 vocabularies (drafts)

The files evidence method v3 grades with (and `display.json`, what the app shows) (`docs/V3.md` §4). Nothing in v2
reads them, and v3 grades nothing until every item it uses is signed.

| File | Holds |
|---|---|
| `rules.json` | every threshold: certainty rules, magnitude categories, the letter matrix, review selection, overrides, validation tolerances |
| `nodes.json` | population axes, node match rules, the starter nodes per ingredient |
| `forms.json` | per ingredient: active basis, reference form, extrapolation rule per form, molar masses |
| `mids.json` | per outcome: a natural-unit MID with its source, or the SMD fallback |
| `display.json` | what the app may show (V3 §13): the draft display policy, the ONE run pinned per ingredient (`live.*`), the watch list of hand-kept warnings. Signed the same way, but outside the ruleset hash: it never changes a grade |

## Item format

Every file has `vocab`, `version`, `doc` and `items`. Each item is:

```json
"certainty.imprecision.ois_participants": {
  "value": 400,
  "status": "proposal",
  "source": "where the value comes from, quoted where possible",
  "note": "optional: options, the recommendation, what is still open"
}
```

`status` is one of:
- `proposal`: taken from the ideal method or a source, ready to sign;
- `open`: the source is ambiguous or missing; `note` gives the options and a recommendation;
- `signed`: approved by the founder.

A signed item also carries `signed_by`, `signed_on` (YYYY-MM-DD) and
`signed_value`, an exact copy of `value`. `v3.vocab.problems()` fails when
`value` and `signed_value` differ. This means a signed rule cannot move without
being signed again, and the change shows up in the diff as two edits.

## Sign-off

```bash
python3 -m v3.vocab            # validates the four files and lists every unsigned item
```

To sign an item: set `status` to `signed`, add `signed_by`, `signed_on` and
`signed_value`, and log the decision in `docs/DECISIONS.md`. The grader
(milestone M2) calls `v3.vocab.require_signed(...)` for the items it reads and
fails closed on any unsigned one.
