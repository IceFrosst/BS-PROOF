"""
Score the v3 trial readers against the hand-checked gold set (docs/V3.md §5 item 1, §12;
tests/v3_gold/). Cache only: every reader answer is the one the last run cached; a call
that is not cached stops the script (it never calls a model).

    .venv/bin/python scripts/v3_gold_score.py                 # summary
    .venv/bin/python scripts/v3_gold_score.py --detail        # every disagreement
    .venv/bin/python scripts/v3_gold_score.py --read-rob      # founder: CALLS Claude for any
        RoB 2 reading (V3RB, V3RBR) not cached at the current prompt version, gold trials
        only (about 2 calls per trial), then scores; everything else stays cache only

Numbers: each result a reader (V3TF, V3TFR) or the reconciled pipeline output kept is
matched to the gold measure of the same outcome and value type that it agrees with
most; every arm number either side prints (mean, sd, n, events) is compared exactly. A
result where gold has no eligible numbers (a figure-only result, an ineligible trial)
counts every number as a disagreement. Agreement = equal / compared, against
rules.json validation.gold_number_agreement.

RoB: the reconciled RoB 2 overall per (trial, outcome) against the gold overall, and
each reader's own default-tree overall; agreement among those assessed, against
validation.gold_rob_agreement, with coverage (how many were assessed at all).
Disagreements are listed for adjudication against the paper, never scored
automatically as the readers' fault (V3 §5 caveat): the gold can be wrong too.
Each of the five domains is scored the same way where the gold prints domains. A gold
judgement marked `contested` (credible assessors disagree) is reported apart, not scored.
A two-step error (low where the gold is high, or the reverse) is counted apart (O9). A gold
file with "rob_only": true (the held-out set, tests/v3_gold_heldout/) scores RoB only.

    .venv/bin/python scripts/v3_gold_score.py --gold tests/v3_gold_heldout [--read-rob]
"""
from __future__ import annotations

import argparse
import glob
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from bsproof import claude_adapter as A  # noqa: E402
from v3 import primitives as P, rob2, rules  # noqa: E402
from v3 import trial_read as TR  # noqa: E402
from v3_extract import agents  # noqa: E402
from v3_extract import trials as TS  # noqa: E402

FIELDS = ("mean", "sd", "n", "events")


class NotCached(RuntimeError):
    pass


def read_rob(agent, payload):
    """--read-rob: the cached RoB 2 reading, or a new call (founder-run; V3RB/V3RBR only)."""
    try:
        return cache_only(agent, payload)
    except NotCached:
        res, meta = A.call(agent, payload)
        if res is None:
            raise NotCached(f"{agent} (call failed: {str((meta or {}).get('error'))[:120]})")
        return res, meta


def cache_only(agent, payload, images=None):
    tier = A.AGENTS[agent][0]
    body = json.dumps(payload, ensure_ascii=False, sort_keys=True)
    row = A._CONN.execute("SELECT v FROM c WHERE k=?",
                          (A._key(agent, A.TIER_MODEL[tier], body, A.TIER_EFFORT.get(tier)),)).fetchone()
    if not row:
        raise NotCached(agent)
    return json.loads(row[0]), {"cached": True}


def _nums(res: dict, reconciled: bool = False) -> dict:
    """Arm numbers as printed; 'se' only where printed. For the reconciled output, whose SD
    may come from a printed SE (trial_read._usable_arm), a gold SE is compared as SE x sqrt(n)."""
    out = {}
    for side in ("supplement", "control"):
        a = res.get(side) or {}
        for f in FIELDS:
            out[(side, f)] = a.get(f)
        if not reconciled:
            out[(side, "se")] = a.get("se")
    return out


def _gold_nums(g: dict, reconciled: bool) -> dict:
    out = _nums(g, reconciled)
    if reconciled:
        for side in ("supplement", "control"):
            a = g[side]
            if a.get("sd") is None and a.get("se") is not None and a.get("n"):
                out[(side, "sd")] = a["se"] * a["n"] ** 0.5
    return out


def score_result(res: dict, gold_results: list, reconciled: bool = False) -> tuple[int, int, dict | None, list]:
    """(equal, compared, matched gold, differences) for one reader result."""
    got = _nums(res, reconciled)
    cands = [g for g in gold_results if g["outcome_id"] == res.get("outcome_id")
             and (res.get("value_type") in (None, g["value_type"]))]
    best = None
    for g in cands:
        want = _gold_nums(g, reconciled)
        keys = [k for k in got if got[k] is not None or want[k] is not None]
        eq = sum(1 for k in keys if got[k] is not None and want[k] is not None and abs(got[k] - want[k]) < 1e-6)
        if best is None or eq > best[0]:
            best = (eq, len(keys), g, [(k, got[k], want[k]) for k in keys
                    if not (got[k] is not None and want[k] is not None and abs(got[k] - want[k]) < 1e-6)
                    and got[k] != want[k]])
    if best is None:
        keys = [k for k in got if got[k] is not None]
        return 0, len(keys), None, [(k, got[k], None) for k in keys]
    return best


def reader_rob(reading, outcome_id, text):
    """One reader's default-tree RoB 2 for one outcome: {"overall", "domains"}, or None."""
    a, _ = TR._answers(reading, outcome_id, text)
    return rob2.assess(a) if a else None


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--detail", action="store_true")
    ap.add_argument("--read-rob", action="store_true",
                    help="call Claude for RoB 2 readings not cached (founder; gold trials only)")
    ap.add_argument("--gold", default=str(ROOT / "tests" / "v3_gold"))
    args = ap.parse_args(argv)
    num = {"V3TF": [0, 0], "V3TFR": [0, 0], "reconciled": [0, 0]}
    rob = {"V3RB": [0, 0], "V3RBR": [0, 0], "reconciled": [0, 0]}
    dom = {k: {d: [0, 0] for d in "12345"} for k in rob}
    two_step = {k: [] for k in rob}
    rob_total, rows, issues, contested = 0, [], [], []
    for f in sorted(glob.glob(f"{args.gold}/*.json")):
        g = json.loads(Path(f).read_text())
        doi = g["id"].removeprefix("doi:")
        raw = P.search(f'DOI:"{doi}"', max_records=1)[0]
        rec = {**P.normalise(raw), "id": g["id"], "published": raw.get("firstPublicationDate")}
        text, tier = TS.text(rec)
        outcomes = agents.outcome_list(g["ingredient"])
        ids = {o["id"] for o in outcomes}
        try:
            f1 = cache_only("V3TF", {"ingredient": g["ingredient"], "outcomes": outcomes, "text_tier": tier,
                                     "text": agents._text_payload(text, tier)[0]})[0]
            f2 = cache_only("V3TFR", {"ingredient": g["ingredient"], "outcomes": outcomes, "text_tier": tier,
                                      "text": agents._text_payload(text, tier)[0]})[0]
        except NotCached as e:
            issues.append(f"{g['id']}: {e} not cached (not read by the last run); skipped")
            continue
        pre, _ = TR.agreed_results(f1.get("results"), f2.get("results"), text, ids)
        r1 = r2 = None
        if pre and tier == "full_text":
            try:
                payload = {"text": agents._text_payload(text, "full_text")[0],
                           "outcome_ids": sorted(r["outcome_id"] for r in pre)}
                get = read_rob if args.read_rob else cache_only
                r1, r2 = get("V3RB", payload)[0], get("V3RBR", payload)[0]
            except NotCached as e:
                issues.append(f"{g['id']}: {e} not cached")
        recs, _ = TR.trial_records(rec, f1, f2, text, tier, r1, r2, ids)
        gold_results = g["results"] if g["eligible"] else []
        line = {"trial": g["id"], "eligible": g["eligible"], "numbers": {}, "rob": {}}
        for name, results in (() if g.get("rob_only") else
                              (("V3TF", f1.get("results") or []), ("V3TFR", f2.get("results") or []),
                               ("reconciled", recs))):
            eq = cmp = 0
            for res in results:
                if res.get("outcome_id") not in ids:
                    continue
                e, c, matched, diff = score_result(res, gold_results, name == "reconciled")
                eq, cmp = eq + e, cmp + c
                if diff:
                    issues.append(f"{g['id']} {name} {res.get('outcome_id')} {res.get('measure')!r} -> "
                                  f"{(matched or {}).get('measure', 'NO GOLD MEASURE')!r}: "
                                  + "; ".join(f"{s} {k} {a} vs gold {b}" for (s, k), a, b in diff))
            num[name][0] += eq
            num[name][1] += cmp
            line["numbers"][name] = (eq, cmp)
        for gr in g["rob"]:
            rec_v3 = next((x for x in recs if x["outcome_id"] == gr["outcome_id"]), None)
            full = {"reconciled": ({"overall": rec_v3["rob_v3"], "domains": rec_v3.get("rob_domains") or {}}
                                   if rec_v3 else None),
                    "V3RB": reader_rob(r1, gr["outcome_id"], text) if r1 else None,
                    "V3RBR": reader_rob(r2, gr["outcome_id"], text) if r2 else None}
            got = {k: (v or {}).get("overall") for k, v in full.items()}
            line["rob"][gr["outcome_id"]] = {"gold": gr["overall"], **got}
            if gr.get("contested"):
                contested.append(f"{g['id']} {gr['outcome_id']}: gold {gr['overall']}, readers {got}; "
                                 f"{gr['contested']}")
                continue
            rob_total += 1
            for k, v in got.items():
                if v is not None:
                    rob[k][1] += 1
                    rob[k][0] += v == gr["overall"]
                    if {v, gr["overall"]} == {"low", "high"}:
                        two_step[k].append(f"{g['id']} {gr['outcome_id']}: {v} vs gold {gr['overall']}")
            for k, v in full.items():
                for d, want in (gr.get("domains") or {}).items():
                    have = ((v or {}).get("domains") or {}).get(int(d), ((v or {}).get("domains") or {}).get(d))
                    if want is not None and have is not None:
                        dom[k][d][1] += 1
                        dom[k][d][0] += have == want
            if got["reconciled"] is not None and got["reconciled"] != gr["overall"]:
                issues.append(f"{g['id']} RoB {gr['outcome_id']}: v3 {got['reconciled']} vs gold "
                              f"{gr['overall']} ({gr.get('why') or gr.get('source', '')[:60]})")
        rows.append(line)
    thr_n = rules.rule("validation.gold_number_agreement")
    thr_r = rules.rule("validation.gold_rob_agreement")
    print(f"gold trials scored: {len(rows)}")
    print(f"numbers (threshold {thr_n:.0%}):")
    for k, (e, c) in num.items():
        print(f"  {k:10s} {e}/{c} = {e / c:.0%}" if c else f"  {k:10s} none compared")
    print(f"RoB 2 overall (threshold {thr_r:.0%}), among the {rob_total} gold judgements:")
    for k, (e, c) in rob.items():
        print(f"  {k:10s} agree {e}/{c} assessed" + (f" = {e / c:.0%}" if c else "") + f"; coverage {c}/{rob_total}")
    for k, xs in two_step.items():
        print(f"  {k:10s} two-step errors (low vs high): {len(xs)}" + "".join(f"\n      {x}" for x in xs))
    print("RoB 2 per domain (agree/compared, where the gold prints domains):")
    for k, ds in dom.items():
        print(f"  {k:10s} " + "  ".join(f"D{d} {e}/{c}" for d, (e, c) in ds.items()))
    for c in contested:
        print("  contested, not scored:", c)
    if args.detail or issues:
        print("\nfor adjudication (reader vs gold; the gold may be wrong):")
        for i in issues:
            print("  -", i)
    out = ROOT / "reports" / "v3" / ("gold_score.json" if Path(args.gold).name == "v3_gold"
                                      else f"gold_score_{Path(args.gold).name}.json")
    out.write_text(json.dumps({"numbers": num, "rob": rob, "rob_domains": dom, "rob_total": rob_total, "two_step": two_step,
                               "contested": contested, "trials": rows,
                               "issues": issues}, indent=1, default=str))
    print(f"\nwrote {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
