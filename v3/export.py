"""
The v3 grades the app reads (docs/V3.md §13, docs/APP.md §4). Deterministic, no model.

    python -m v3.export            # rewrite data/v3/grades/<ingredient>.json for every live pin
    python -m v3.export --check    # exit 1 if a committed export differs from a fresh build

For each ingredient pinned in vocab/v3/display.json (`live.<ingredient>`: ONE run, never
"the newest"), every app form id of the ingredient (vocab/form.json) gets every stored
grade re-graded for that form (v3.product), with its readiness flags (v3.readiness). The
TypeScript side only looks records up: no grade maths runs in the app.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from v3 import product, readiness, rules, vocab

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "data" / "v3" / "grades"
SCHEMA = "v3_grades_export/1"


def live_pins() -> dict:
    """ingredient -> its live pin (display.json live.*)."""
    out = {}
    for key in sorted(vocab.load("display")["items"]):
        if key.startswith("live."):
            out[key[len("live."):]] = rules.item("display", key)
    return out


def app_forms(ingredient: str) -> list[str]:
    data = json.loads((ROOT / "vocab" / "form.json").read_text(encoding="utf-8"))
    ing = data["ingredients"].get(ingredient) or {}
    return [f["id"] for f in ing.get("forms") or []]


def _record(ingredient: str, g: dict, form_id: str) -> dict:
    out = product.for_product(ingredient, g, form_id)
    rec, form = out["record"], out["form"]
    res = g.get("result") or {}
    cert = rec.get("certainty") or {}
    incomplete = rec.get("status") == "incomplete"
    return {
        "node": g["node"],
        "letter": rec.get("letter"),
        "label": rec.get("label"),
        "status": rec.get("status"),
        "cautious_letter": rec.get("letter_if_unknowns_downgraded") if incomplete else None,
        "category": rec.get("category"),
        "certainty": {"level": cert.get("level"), "changes": cert.get("changes") or [],
                      "not_assessed": cert.get("not_assessed") or [], "notes": cert.get("notes") or []}
        if cert else None,
        "estimate": rec.get("estimate_benefit_positive"),
        "ci": rec.get("ci_benefit_positive"),
        "scale": rec.get("scale"),
        "k": rec.get("k"),
        "n": rec.get("total_n"),
        "effect_as_printed": None if not res else {
            "type": res.get("effect_type"), "estimate": res.get("estimate"),
            "ci": [res.get("ci_low"), res.get("ci_high")], "unit": res.get("unit"),
            "outcome_text": res.get("outcome_text"), "quote": res.get("quote")},
        "index_review": g.get("index"),
        "concordance": g.get("concordance") or [],
        "form": form,
        "record_flags": rec.get("flags") or [],
        "flags": readiness.grade_flags(g, rec, form),
        "ruleset": rec.get("ruleset"),
    }


def build(ingredient: str, pin: dict) -> dict:
    run = json.loads((ROOT / pin["run"]).read_text(encoding="utf-8"))
    used = {g.get("index") for g in run["grades"]} | {c["review"] for g in run["grades"]
                                                     for c in g.get("concordance") or []}
    reviews = {f["id"]: {"title": f.get("title"), "search_date": f.get("search_date"),
                         "text_tier": f.get("text_tier")}
               for f in run["facts"] if f["id"] in used}
    nodes = {n["id"]: n for n in rules.item("nodes", "starter_nodes").get(ingredient, [])}
    forms = {}
    for fid in app_forms(ingredient):
        outcomes: dict = {}
        for g in sorted(run["grades"], key=lambda x: (x["outcome"], x["node"])):
            outcomes.setdefault(g["outcome"], []).append(_record(ingredient, g, fid))
        forms[fid] = {"product_rule": product.product_rule(ingredient, fid), "outcomes": outcomes}
    return {
        "schema": SCHEMA,
        "ingredient": ingredient,
        "method": {"name": "evidence method v3", "status": run.get("status"),
                   "display": rules.item("display", "display.policy"),
                   "run_id": run["run_id"], "run_file": pin["run"], "as_of": run.get("as_of"),
                   "ruleset": run.get("ruleset"), "flags": readiness.METHOD_FLAGS},
        "nodes": nodes,
        "reviews": reviews,
        "forms": forms,
    }


def render(doc: dict) -> str:
    return json.dumps(doc, indent=1, sort_keys=True, ensure_ascii=False) + "\n"


def main(argv=None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    check = "--check" in argv
    bad = 0
    pins = live_pins()
    for ing, pin in pins.items():
        path = OUT_DIR / f"{ing}.json"
        text = render(build(ing, pin))
        if check:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                print(f"STALE: {path.relative_to(ROOT)} differs from a fresh build (python -m v3.export)")
                bad += 1
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
    for path in sorted(OUT_DIR.glob("*.json")) if OUT_DIR.exists() else []:
        if path.stem not in pins:
            print(f"UNPINNED: {path.relative_to(ROOT)} has no live pin in vocab/v3/display.json")
            bad += 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
