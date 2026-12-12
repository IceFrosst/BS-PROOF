"""
Evidence method v3, one ingredient end to end from published reviews (docs/V3.md §11).

    .venv/bin/python -m v3_extract.run creatine --demo        # census + 3 reviews, no report
    .venv/bin/python -m v3_extract.run creatine               # the run; writes reports/v3/
    .venv/bin/python -m v3_extract.run vitamin_d --terms fracture mortality "respiratory infection"

Steps: discover reviews (Europe PMC) -> screen (V3S + V3SR) -> read text -> facts
(V3F + V3FR) and AMSTAR 2 (V3A) -> verify quotes, reconcile readers (v3.reviews)
-> grade every (outcome, starter node) (v3.grade) -> the index reviews' own per-trial
tables (V3P + V3PR) -> newer trials: find, screen (V3TS + V3TSR), read (V3TF + V3TFR,
RoB 2 V3RB + V3RBR), grade again with them (M4, docs/V3.md §12). Model calls go through
bsproof.claude_adapter only; everything that judges is in v3/.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import asdict
from datetime import date, datetime, timezone
from pathlib import Path

from v3 import primitives as P
from v3 import reviews as RV
from v3 import rules, vocab
from v3 import trial_read
from v3_extract import agents, retrieve
from v3_extract import trials as trials_src

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "reports" / "v3"


# Between retries after the model API could not be reached (agents.ConnectionLost);
# the waits count toward QUOTA_MAX_WAIT_S. Operational, not a grading constant.
NETWORK_WAIT_S = int(os.environ.get("SP_NETWORK_WAIT_S", "300"))


def _with_quota(step, sleep=None):
    """Run one step (a screen, a review); on a usage limit wait and probe, as v2 does
    (bsproof.worker_quota: QUOTA_WAIT_S between probes, QUOTA_MAX_WAIT_S in total).
    A lost connection to the model API waits NETWORK_WAIT_S and retries the same way.
    Calls that finished before the pause are cached, so a retried step repeats none."""
    import time
    from bsproof.worker_quota import QUOTA_MAX_WAIT_S, QUOTA_WAIT_S
    sleep = sleep or time.sleep
    global _WAITED
    while True:
        try:
            return step()
        except (agents.UsageLimit, agents.ConnectionLost) as e:
            what, wait = (("usage limit hit", QUOTA_WAIT_S) if isinstance(e, agents.UsageLimit)
                          else ("model API unreachable", NETWORK_WAIT_S))
            if _WAITED + wait > QUOTA_MAX_WAIT_S:
                raise SystemExit(f"{what} after {_WAITED // 60} min of waiting: {e}. "
                                 f"Re-run later; every finished call is cached.")
            print(f"  {what} ({e}); waiting {wait // 60} min, then retrying the same step")
            agents.FAILURES.pop()
            sleep(wait)
            _WAITED += wait


_WAITED = 0

# Failed reviews (a text fetch or a model call) are read again after a pause, at the
# end of the run. Measured 2026-11-19 (vitamin D): Europe PMC answered 503 / timed out
# on 5 full texts; fetch_xml's own 3 retries span about 6 seconds. Operational.
RETRY_WAIT_S = int(os.environ.get("SP_RETRY_WAIT_S", "300"))
RETRY_ROUNDS = int(os.environ.get("SP_RETRY_ROUNDS", "2"))


def _sleep(s):
    import time
    time.sleep(s)


def _failed(got) -> bool:
    if isinstance(got, str):
        return True
    _, log = got
    return bool(log["facts_failed"] or log["amstar_failed"])


def _read_all(records, done: dict, ingredient: str, call) -> None:
    for r in records:
        rid = retrieve.review_id(r)
        try:
            rv, log = _with_quota(lambda r=r: read_review(r, ingredient, call))
        except P.SourceError as e:
            done[rid] = str(e)
            print(f"  {rid}: TEXT FETCH FAILED: {e}")
            continue
        done[rid] = (rv, log)
        failed = log["facts_failed"] + (["V3A"] if log["amstar_failed"] else [])
        print(f"  {log['id']}: {log['text_tier']}, kept {log.get('results_kept', 0)}, "
              f"refused {len(log.get('refused_results', []))}, AMSTAR flaws "
              f"{rv.critical_flaws if rv else 'n/a'}" + (f"  FAILED CALLS: {', '.join(failed)}" if failed else ""))


def _flag_partial(grades: list, errors: list) -> None:
    """Each grade whose outcome a missing review names gets a flag and partial=True."""
    for g in grades:
        missing = [e["id"] for e in errors if g["outcome"] in e["outcomes"]]
        g["partial"] = bool(missing)
        if missing and g.get("record") is not None:
            g["record"].setdefault("flags", []).append(
                f"partial: {len(missing)} review(s) naming this outcome not read ({', '.join(missing)})")


TEXTS: dict = {}      # review id -> full text (with its tables), for the per-trial table readers
RECORDS: dict = {}    # review id -> its Europe PMC record (pmcid, for the figure readers)

# Figures sent to the figure readers: forest plots and risk-of-bias figures, by caption.
FIGURE_CAPTION = re.compile(r"forest|risk[- ]of[- ]bias|\brob\b|bias (assessment|summary|graph)|"
                            r"traffic[- ]light|pooled (effect|estimate)", re.I)
FIGURE_NOT = re.compile(r"funnel|egger|sensitivity|prisma|flow", re.I)
MAX_FIGURES = 12      # images per call (operational: a review with more is read from its first 12)


def _index_results(grades: list) -> dict:
    """review id -> the distinct pooled results it is the index for."""
    out: dict = {}
    for g in grades:
        r = g.get("result")
        if not g.get("index") or not r:
            continue
        lst = out.setdefault(g["index"], [])
        if not any(x is r or (x.get("outcome_id"), x.get("effect_type"), x.get("estimate"))
                   == (r.get("outcome_id"), r.get("effect_type"), r.get("estimate")) for x in lst):
            lst.append(r)
    return out


def read_tables(rv: RV.ReviewFacts, results: list, call) -> dict:
    """M4 stage 2: the index review's own per-trial rows for its index results, read by
    V3P and V3PR, verified against the text and reconciled; sets rv.trial_rows."""
    text = TEXTS[rv.id]
    got = agents.trial_rows(text, "full_text", results, call)
    log = {"id": rv.id, "failed": [n for n, x in (("V3P", got["first"]), ("V3PR", got["second"])) if x is None],
           "truncated": got["truncated"], "results": []}
    if log["failed"]:
        return log
    sides = {}
    for side in ("first", "second"):
        by_id = {}
        for e in got[side].get("results", []):
            i = e.get("result_id")
            if not isinstance(i, int) or not 0 <= i < len(results) or not e.get("table_found"):
                continue
            rows, notes = [], []
            for row in e.get("rows", []):
                ok, why = RV.verify_trial_row(row, text)
                notes += [f"{side} {row.get('trial')}: {w}" for w in why]
                if ok:
                    rows.append(ok)
            by_id[i] = (rows, notes)
        sides[side] = by_id
    rows_out, grade_rob, value_types = [], [], []
    entry = {side: {e.get("result_id"): e for e in got[side].get("results", [])} for side in ("first", "second")}
    for i, r in enumerate(results):
        a, b = sides["first"].get(i, ([], [])), sides["second"].get(i, ([], []))
        kept, notes = RV.reconcile_trial_rows(a[0], b[0])
        g, gnotes = RV.reconcile_grade_rob(r, entry["first"].get(i), entry["second"].get(i), text)
        if g:
            grade_rob.append(g)
        vt = RV.reconcile_value_type(r, entry["first"].get(i), entry["second"].get(i), text)
        if vt:
            value_types.append(vt)
        rows_out += _tag(kept, r)
        log["results"].append({"outcome": r.get("outcome_id"), "estimate": r.get("estimate"),
                               "rows_first": len(a[0]), "rows_second": len(b[0]), "rows_kept": len(kept),
                               "grade_rob": g and g["rating"], "value_type": vt and vt["value_type"],
                               "notes": a[1] + b[1] + notes + gnotes})
    rv.trial_rows, rv.grade_rob, rv.value_types = rows_out, grade_rob, value_types
    missing = [i for i, x in enumerate(log["results"]) if not x["rows_kept"]]
    if missing:
        log["figures"] = read_figures(rv, results, missing, call)
        log["failed"] += log["figures"].get("failed", [])
    return log


def _tag(rows: list, r: dict) -> list:
    for row in rows:
        row.update(outcome_id=r.get("outcome_id"), effect_type=r.get("effect_type"),
                   pooled_estimate=r.get("estimate"))
    return rows


def read_figures(rv: RV.ReviewFacts, results: list, wanted: list, call) -> dict:
    """The index review's forest plots and RoB figure (V3PF + V3PFR) for the results whose
    text gave no per-trial rows (v3.figure_read); adds the rows to rv.trial_rows."""
    from v3 import figure_read as FR
    record = RECORDS.get(rv.id) or {}
    pmcid = record.get("pmcid")
    log = {"figures_sent": 0, "failed": [], "results": []}
    if not pmcid:
        log["skipped"] = "no PMC id (no open figures)"
        return log
    try:
        listed = P.figures(pmcid)
    except P.SourceError as e:
        # Measured 2026-11-20 (vitamin D run): PMC11534935 (doi:10.1007/s11606-024-08933-1,
        # Europe PMC isOpenAccess = N) answered http 500 to the figure list and the run
        # crashed. As in retrieve.text: for a not-open record any failure means no open
        # XML; for any other record it is a failed read (retry rounds, then partial).
        if record.get("open_access") == "N":
            log["skipped"] = "Europe PMC flags it not open access: no open figures"
        else:
            log["failed"] = [f"figure list fetch ({str(e)[:120]})"]
        return log
    figs = [f for f in listed if FIGURE_CAPTION.search(f["caption"]) and not FIGURE_NOT.search(f["caption"])]
    log["figures_found"] = len(figs)
    sent, images = [], []
    sharper = 0
    for f in figs[:MAX_FIGURES]:
        img = P.publisher_image(record.get("doi"), f["href"])     # Frontiers: ~2.5x PMC's width
        sharper += img is not None
        img = img or P.image(pmcid, f["href"])
        if img is None:
            continue
        sent.append({"figure_index": len(sent), "caption": f["caption"]})
        images.append(img)
    log["figures_sent"], log["figures_from_publisher"] = len(sent), sharper
    if not sent:
        log["skipped"] = "no forest plot or risk-of-bias figure could be fetched"
        return log
    got = agents.review_figures(results, sent, images, call)
    log["failed"] = [n for n, x in (("V3PF", got["first"]), ("V3PFR", got["second"])) if x is None]
    if log["failed"]:
        return log
    rob, rnotes = FR.reconcile_rob(FR.rob_reading(got["first"]), FR.rob_reading(got["second"]))
    log["rob_trials"], log["rob_notes"] = len(rob), rnotes
    e1 = {e.get("result_id"): e for e in got["first"].get("results", [])}
    e2 = {e.get("result_id"): e for e in got["second"].get("results", [])}
    for i in wanted:
        rows, notes = FR.figure_rows(results[i], e1.get(i), e2.get(i), rob)
        rv.trial_rows += _tag(rows, results[i])
        log["results"].append({"outcome": results[i].get("outcome_id"), "estimate": results[i].get("estimate"),
                               "rows_kept": len(rows), "rob_known": sum(1 for x in rows if x["rob_overall"]),
                               "notes": notes})
    return log


def read_review(record: dict, ingredient: str, call) -> tuple[RV.ReviewFacts | None, dict]:
    """Text, both fact readers and AMSTAR for one included review. Raises SourceError
    when the text could not be fetched (a failed fetch is never 'no text')."""
    text, tier = retrieve.text(record)
    RECORDS[retrieve.review_id(record)] = record
    if tier == "full_text":
        TEXTS[retrieve.review_id(record)] = text      # for the per-trial table readers (M4 stage 2)
    f = agents.facts(text, tier, ingredient, call)
    a = agents.amstar(text, tier, call)
    log = {"id": retrieve.review_id(record), "title": record.get("title"), "text_tier": tier,
           "text_chars": len(text), "truncated": f["truncated"], "amstar": a["answers"],
           "facts_failed": [n for n, x in (("V3F", f["first"]), ("V3FR", f["second"])) if x is None],
           "amstar_failed": a["failed"]}
    if f["first"] is None or f["second"] is None:
        log["refused_review"] = "a fact reader failed; re-run"
        return None, log
    refused = []
    verified = {}
    for side in ("first", "second"):
        ok = []
        for r in f[side].get("results", []):
            r, count_notes = RV.check_counts(r)
            refused += [(side + " count", r, n) for n in count_notes]
            r, age_notes = RV.check_age(r, text)
            refused += [(side + " count", r, n) for n in age_notes]
            r, design_notes = RV.check_design(r, text)
            refused += [(side + " count", r, n) for n in design_notes]
            why = RV.verify(r, text)
            (refused.append((side, r, "; ".join(why))) if why else ok.append(r))
        verified[side] = ok
    kept, conflicts = RV.reconcile(verified["first"], verified["second"])
    refused += [("reconcile", r, why) for r, why in conflicts]
    log["results_kept"] = len(kept)
    log["count_notes"] = [{"outcome": r.get("outcome_id"), "note": w} for s, r, w in refused if s.endswith(" count")]
    refused = [x for x in refused if not x[0].endswith(" count")]
    log["refused_results"] = [{"stage": s, "outcome": r.get("outcome_id"), "estimate": r.get("estimate"),
                               "why": w, "quote": r.get("quote")} for s, r, w in refused]
    log["population_disputed"] = [{"outcome": r.get("outcome_id"), "estimate": r.get("estimate"),
                                   "axes": r["population"]["disputed"]}
                                  for r in kept if (r.get("population") or {}).get("disputed")]
    log["search_date_text"] = f["first"].get("search_date")
    rv = RV.ReviewFacts(id=log["id"], title=record.get("title") or "", text_tier=tier,
                        search_date=RV.search_date(f["first"].get("search_date")),
                        critical_flaws=None if a["failed"] else RV.amstar_flaws(a["answers"]),
                        results=kept, refused=log["refused_results"])
    return rv, log


MAX_BOUND_READS = 12   # trials read per index result for the weight bound (operational)


def read_rob_bound(ingredient: str, grades: list, facts: list, demo: bool, call) -> tuple[list, list]:
    """certainty.rob.weight_bound: for each index result whose per-trial table is usable but
    whose trials' RoB is not all known, read RoB 2 (V3RB + V3RBR) for its trials, heaviest
    first, until the unknown weight cannot change the answer. The review's own per-trial
    judgement is never replaced. Returns (log, failed reads)."""
    from v3 import trials as TL
    if not rules.rule("rob2.v3_reads_in_grades"):
        # Founder 2026-11-21: v3's RoB 2 readers failed the gold set; their judgements do
        # not enter grades, so the bound reads nothing (it still decides from the reviews'
        # own per-trial judgements, in v3.trials.rob_share).
        return [], []
    by_id = {f.id: f for f in facts}
    log, failed = [], []
    budget = 2 if demo else None
    for rid, results in _index_results(grades).items():
        rv = by_id.get(rid)
        for r in results:
            rows = TL.rows_for(r, rv.trial_rows) if rv else []
            check = TL.check_table(r, rows) if rows else None
            if check is None or not check.usable or TL.rob_bound(check)[0] is not None:
                continue
            pooled = [x for x in rows if not x.get("not_estimable")]
            order = sorted(((w, row) for w, row in zip(TL.table_weights(check), pooled)
                            if row.get("rob_overall") is None), key=lambda p: -p[0])
            entry = {"review": rid, "outcome": r.get("outcome_id"), "estimate": r.get("estimate"), "reads": []}
            for w, row in order[:MAX_BOUND_READS]:
                if budget is not None and budget <= 0:
                    break
                rec, why = trials_src.identify(row.get("trial"), row.get("year"), ingredient, r["outcome_id"])
                read = {"trial": row.get("trial"), "weight": round(w, 4), "paper": rec and rec["id"], "note": why}
                entry["reads"].append(read)
                if rec is None:
                    continue
                try:
                    text, tier = trials_src.text(rec)
                except P.SourceError as e:
                    read["note"] = f"text fetch failed: {e}"
                    failed.append({"id": rec["id"], "title": rec.get("title"), "kind": "RoB bound read failed",
                                   "error": str(e)[:300], "outcomes": [r["outcome_id"]]})
                    continue
                if tier != "full_text":
                    read["note"] = "abstract only: RoB 2 not assessed"
                    continue
                if budget is not None:
                    budget -= 1
                rb = _with_quota(lambda: agents.trial_rob(text, [r["outcome_id"]], call))
                if rb["first"] is None or rb["second"] is None:
                    failed.append({"id": rec["id"], "title": rec.get("title"), "kind": "RoB bound read failed",
                                   "error": ", ".join(n for n, x in (("V3RB", rb["first"]), ("V3RBR", rb["second"]))
                                                      if x is None), "outcomes": [r["outcome_id"]]})
                    continue
                got = trial_read.rob(rb["first"], rb["second"], r["outcome_id"], text)
                read.update(overall=got["overall"], domains=got["domains"], disputed=got["disputed"])
                row["rob_overall"], row["rob_source"] = got["overall"], "v3_rob2"
                share, hi, unknown = TL.rob_bound(TL.check_table(r, rows))
                read.update(high_weight=round(hi, 4), unknown_weight=round(unknown, 4))
                if share is not None:
                    entry["decided"] = round(share, 4)
                    break
            print(f"  RoB bound {rid} {r.get('outcome_id')} {r.get('estimate')}: read "
                  f"{sum('overall' in x for x in entry['reads'])} trial(s), "
                  + (f"decided: {entry['decided']:.0%} of the weight at high risk" if "decided" in entry
                     else "not decided"))
            log.append(entry)
    return log, failed


def trial_windows(grades: list, facts: list) -> tuple[dict, list]:
    """outcome id -> the earliest search date among its index reviews (one query per
    outcome; grade_node then applies each node's own index date), and the outcomes
    whose index review states no search date (no window: not searched, listed)."""
    date_of = {f.id: f.search_date for f in facts}
    windows, undated = {}, set()
    for g in grades:
        if not g.get("index"):
            continue
        d = date_of.get(g["index"])
        if d is None:
            undated.add(g["outcome"])
        elif g["outcome"] not in windows or d < windows[g["outcome"]]:
            windows[g["outcome"]] = d
    return windows, sorted(undated - set(windows))


def read_trial(record: dict, ingredient: str, call) -> tuple[list, dict]:
    """Text, both fact readers, then (full text, any agreed result) both RoB 2 readers.
    Raises SourceError when the text could not be fetched."""
    text, tier = trials_src.text(record)
    outcomes = agents.outcome_list(ingredient)
    ids = {o["id"] for o in outcomes}
    f = agents.trial_facts(text, tier, ingredient, outcomes, call)
    log = {"id": record["id"], "title": record.get("title"), "published": record.get("published"),
           "text_tier": tier, "truncated": f["truncated"],
           "failed": [n for n, x in (("V3TF", f["first"]), ("V3TFR", f["second"])) if x is None]}
    if log["failed"]:
        return [], log
    pre, _ = trial_read.agreed_results(f["first"].get("results"), f["second"].get("results"), text, ids)
    rb = {"first": None, "second": None}
    if pre and tier == "full_text":
        rb = agents.trial_rob(text, [r["outcome_id"] for r in pre], call)
        log["failed"] += [n for n, x in (("V3RB", rb["first"]), ("V3RBR", rb["second"])) if x is None]
        if log["failed"]:
            return [], log
    recs, tlog = trial_read.trial_records(record, f["first"], f["second"], text, tier,
                                          rb["first"], rb["second"], ids)
    log.update({k: v for k, v in tlog.items() if k != "id"})
    log["results"] = [{"outcome": r["outcome_id"], "measure": r["measure"], "value_type": r["value_type"],
                       "rob_overall": r["rob_overall"]} for r in recs]
    return recs, log


def run_trials(ingredient: str, grades: list, facts: list, review_ids: set, as_of: date,
               demo: bool, call) -> tuple[list, dict, list]:
    """M4 stage 4: (reconciled trial records, the phase log, failed trial reads)."""
    windows, undated = trial_windows(grades, facts)
    for round_ in range(1 + (0 if demo else RETRY_ROUNDS)):
        try:
            found = trials_src.discover(ingredient, windows, as_of.isoformat())
            break
        except P.SourceError as e:
            # Measured 2026-11-20: Europe PMC answered 503 to a trial search after 3 quick
            # attempts. Wait and search again; still failing, the run is partial and the
            # grades keep the 'trial layer not run' note.
            print(f"  newer-trial search failed: {e}")
            if round_ == (0 if demo else RETRY_ROUNDS):
                return None, {"windows": windows, "no_search_date": undated, "search_failed": str(e)}, [
                    {"id": "europepmc trial search", "title": None, "kind": "trial search failed",
                     "error": str(e)[:300], "outcomes": sorted(windows)}]
            _sleep(RETRY_WAIT_S)
    found = [r for r in found if r["id"] not in review_ids]
    retracted = [{"id": r["id"], "title": r.get("title"), "pub_types": r.get("pub_types")}
                 for r in found if retrieve.is_retracted(r)]
    found = [r for r in found if not retrieve.is_retracted(r)]
    outcomes = agents.outcome_list(ingredient)
    to_screen = found[:10] if demo else found
    screened = [(r, _with_quota(lambda r=r: agents.trial_screen(r, ingredient, outcomes, call)))
                for r in to_screen]
    included = [r for r, s in screened if s["include"] and s["outcome_ids"]]
    print(f"newer trials: found {len(found)} (windows {windows}{'; no search date: ' + ', '.join(undated) if undated else ''}); "
          f"screened {len(screened)}, included {len(included)}, screeners disagreed "
          f"{sum(s['disagree'] for _, s in screened)}")
    to_read = included[:3] if demo else included
    done: dict = {}

    def read_all(recs):
        for r in recs:
            try:
                done[r["id"]] = _with_quota(lambda r=r: read_trial(r, ingredient, call))
            except P.SourceError as e:
                done[r["id"]] = str(e)
                print(f"  trial {r['id']}: TEXT FETCH FAILED: {e}")
                continue
            recs_, log = done[r["id"]]
            print(f"  trial {r['id']}: {log['text_tier']}, results kept {len(recs_)}"
                  + (f"  FAILED CALLS: {', '.join(log['failed'])}" if log["failed"] else ""))

    def bad(rid):
        got = done[rid]
        return isinstance(got, str) or bool(got[1]["failed"])
    read_all(to_read)
    for round_ in range(0 if demo else RETRY_ROUNDS):
        again = [r for r in to_read if bad(r["id"])]
        if not again:
            break
        print(f"{len(again)} trial read(s) failed; waiting {RETRY_WAIT_S // 60} min, then reading them "
              f"again (round {round_ + 1} of {RETRY_ROUNDS})")
        _sleep(RETRY_WAIT_S)
        read_all(again)
    records, logs, failed = [], [], []
    outcomes_of = {r["id"]: s["outcome_ids"] for r, s in screened}
    for r in to_read:
        got = done[r["id"]]
        if bad(r["id"]):
            failed.append({"id": r["id"], "title": r.get("title"),
                           "kind": "trial text fetch failed" if isinstance(got, str) else "trial model call failed",
                           "error": got if isinstance(got, str) else ", ".join(got[1]["failed"]),
                           "outcomes": outcomes_of.get(r["id"], [])})
            continue
        records += got[0]
        logs.append(got[1])
    phase = {"windows": windows, "no_search_date": undated, "found": len(found),
             "retracted_not_read": retracted,
             "screening": [{"id": r["id"], "title": r.get("title"), "published": r.get("published"), **s}
                           for r, s in screened],
             "reads": logs,
             # the reconciled records grade_node received (population, numbers, RoB): a trial
             # placed on no node (e.g. a patient population for healthy nodes) is visible here
             "records": records}
    return records, phase, failed


def grading_ready(ingredient: str) -> list[str]:
    """Unsigned items the grader would need; empty means grading can run."""
    missing = []
    for o in agents.outcome_list(ingredient):
        try:
            rules.item("outcomes", o["id"])
        except vocab.UnsignedRule:
            missing.append(f"outcomes.json {o['id']}")
    return missing


def grade_all(ingredient: str, reviews: list[RV.ReviewFacts], as_of: date,
              new_trials: list | None = None) -> list[dict]:
    starter = rules.item("nodes", "starter_nodes").get(ingredient, [])
    out = []
    for o in agents.outcome_list(ingredient):
        for node in starter:
            if node.get("outcomes") and o["id"] not in node["outcomes"]:
                continue                  # founder 2026-11-10: each outcome has its own nodes
            g = RV.grade_node(ingredient, o["id"], node, reviews, as_of, new_trials)
            out.append(asdict(g))
    return out


def _newer_cell(t: dict) -> str:
    if not t or t.get("newer_trials") is None:
        return ""
    parts = []
    if t["newer_trials"] == "repooled":
        parts.append(f"+{t['incorporated']} re-pooled")
    elif t["newer_trials"] == "not_incorporated":
        parts.append(f"{t.get('not_incorporated', '?')} not incorporated ({t.get('direction') or '?'})")
    if t.get("not_usable"):
        parts.append(f"{len(t['not_usable'])} unusable")
    if t.get("override"):
        parts.append("OVERRIDE")
    return "; ".join(parts) or "none"


def summary_md(run: dict) -> str:
    lines = [f"# v3 run {run['run_id']}: {run['ingredient']}", "",
             f"Evidence method v3 (`docs/V3.md`), status **{run.get('status', 'draft')}**; "
             f"ruleset `{run['ruleset']}`.", ""]
    if run.get("errors"):
        lines += [f"**PARTIAL RUN. The following errors occurred: {len(run['errors'])} review(s) were not read.** "
                  "Grades marked † may change when they are read; re-run to complete (finished work is cached).", ""]
        lines += [f"- {e['id']} ({e['kind']}: {e['error']}); outcomes: {', '.join(e['outcomes']) or 'none listed'}"
                  for e in run["errors"]]
        lines.append("")
    lines += [
             f"- Reviews found: {run['census']['found']}"
        + (f" (+{run['census']['retracted']} retracted or retraction notices, not read)"
           if run['census'].get('retracted') else "")
        + f"; screened in: {run['census']['included']} "
             f"(screeners disagreed on {run['census']['screen_disagree']}); read: {run['census']['read']} "
             f"(full text {run['census']['full_text']}, abstract only {run['census']['abstract_only']})",
             f"- Results kept (both readers, quotes verified): {run['census']['results_kept']}; "
             f"refused: {run['census']['results_refused']}",
             f"- Index reviews' per-trial tables read: {run['census'].get('tables_read', 0)}; used "
             f"(re-pooled to the review's estimate): {run['census'].get('tables_used', 0)}; RoB 2 read for "
             f"the weight bound: {run['census'].get('rob_bound_reads', 0)} trial(s), "
             f"{run['census'].get('rob_bound_decided', 0)} result(s) decided",
             (f"- Newer trials (after the index reviews' search dates): found {run['census']['trials_found']}; "
              f"screened in {run['census']['trials_included']}; read {run['census']['trials_read']}; "
              f"with a result both readers copied {run['census']['trials_with_results']}"
              if "trials_found" in run["census"] else "- Newer trials: not searched (--no-trials)"), ""]
    if run.get("grading_blocked"):
        lines += ["**Grading blocked**: unsigned vocabulary items: " + ", ".join(run["grading_blocked"]), ""]
        return "\n".join(lines) + "\n"
    lines += ["| Outcome | Node | Letter | Status | Certainty | Category | Estimate [CI] | k | N | RoB from | Newer trials | Index review |",
              "|---|---|---|---|---|---|---|--:|--:|---|---|---|"]
    for g in run["grades"]:
        rec = g["record"] or {}
        cert = (rec.get("certainty") or {}).get("level") or ""
        ci = rec.get("ci_benefit_positive")
        est = rec.get("estimate_benefit_positive")
        est_s = "" if est is None else f"{est:+.3f} [{ci[0]:+.3f}, {ci[1]:+.3f}]" if ci else f"{est:+.3f}"
        letter = rec.get("letter") or ""
        label = rec.get("label") or ""
        mark = " †" if g.get("partial") else ""
        lines.append(f"| {g['outcome']} | {g['node']} | **{letter}**{mark} {label} | {rec.get('status', '')} | {cert} | "
                     f"{rec.get('category') or ''} | {est_s} | {rec.get('k', '')} | {rec.get('total_n') or ''} | "
                     f"{(g.get('trials') or {}).get('rob_source') or ''} | {_newer_cell(g.get('trials') or {})} | "
                     f"{g['index'] or ''} |")
    pop_flags = [(g["outcome"], g["node"], f) for g in run["grades"]
                 for f in ((g["record"] or {}).get("flags") or []) if f.startswith("population:")]
    if pop_flags:
        lines += ["", "Population assumed, not stated (counted as direct, founder 2026-11-10):"]
        lines += [f"- {o} / {n}: {f[len('population: '):]}" for o, n, f in pop_flags]
    lines += ["", "RoB from: `weights` = the review's per-trial RoB weighted by the re-pooled table; `count` = the "
              "review's count of high-risk trials (no per-trial weights printed; rules.json "
              "certainty.rob.count_share_fallback); `weight_bound` = the heaviest trials' RoB known (the review's or "
              "v3's RoB 2), the rest cannot change the answer (certainty.rob.weight_bound); `review_grade` = the "
              "review's own GRADE risk-of-bias call (certainty.rob.review_grade_fallback); blank = not available "
              "(the grade is incomplete).",
              "", "Newer trials: `+k re-pooled` = k trials added to the review's own per-trial table; `k not "
              "incorporated (dir)` = no usable table, the trials' direction (+ benefit, - harm, mixed); "
              "`k unusable` = found but no effect on the review's scale (reasons in the JSON); "
              "`OVERRIDE` = a large low-risk trial contradicts the review (status human_review).",
              "", "Estimates are on the benefit-positive scale of each record (natural units, SMD, or log ratio).",
              "Every grade is `incomplete` until its unassessed domains are read; incomplete grades are never published."]
    return "\n".join(lines) + "\n"


def main(argv=None, call=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ingredient")
    ap.add_argument("--terms", nargs="*", default=[], help="extra search terms (outcomes) to narrow discovery")
    ap.add_argument("--demo", action="store_true", help="census + 3 included reviews; no report")
    ap.add_argument("--max-records", type=int, default=3000)
    ap.add_argument("--as-of", default=date.today().isoformat())
    ap.add_argument("--no-trials", action="store_true",
                    help="skip the newer-trial phase (grades keep the 'trial layer not run' note)")
    args = ap.parse_args(argv)
    if call is None:
        from bsproof.claude_adapter import call  # the only model door (pipeline.invariants)
    as_of = date.fromisoformat(args.as_of)
    TEXTS.clear()
    RECORDS.clear()

    records = retrieve.discover(args.ingredient, extra_terms=tuple(args.terms), max_records=args.max_records)
    cochrane = [r for r in records if retrieve.is_cochrane(r)]
    records = [r for r in records if not retrieve.is_cochrane(r)]
    retracted = [r for r in records if retrieve.is_retracted(r)]
    records = [r for r in records if not retrieve.is_retracted(r)]
    for r in records:
        r["abstract_plain"] = retrieve.plain(r.get("abstract"))
    print(f"found {len(records)} candidate reviews for {args.ingredient} "
          f"(+{len(cochrane)} Cochrane reviews: cited, never sent to a model; "
          f"+{len(retracted)} retracted or retraction notices: not read)")
    to_screen = records[:20] if args.demo else records
    screened = [(r, _with_quota(lambda r=r: agents.screen(r, args.ingredient, call))) for r in to_screen]
    included = [r for r, s in screened if s["include"]]
    print(f"screened {len(screened)}: included {len(included)}, "
          f"screeners disagreed {sum(s['disagree'] for _, s in screened)}, "
          f"failed calls {sum(s['failed'] for _, s in screened)}")

    no_outcome = [r for r, s in screened if s["include"] and not s["outcome_ids"]]
    included = [r for r, s in screened if s["include"] and s["outcome_ids"]]
    print(f"  of which {len(no_outcome)} name none of the listed outcomes in the abstract (not read)")
    to_read = included[:3] if args.demo else included
    done = {}                             # review id -> (rv, log) or SourceError text
    _read_all(to_read, done, args.ingredient, call)
    for round_ in range(0 if args.demo else RETRY_ROUNDS):
        again = [r for r in to_read if _failed(done[retrieve.review_id(r)])]
        if not again:
            break
        print(f"{len(again)} review(s) failed (text fetch or model call); waiting {RETRY_WAIT_S // 60} min, "
              f"then reading them again (round {round_ + 1} of {RETRY_ROUNDS})")
        _sleep(RETRY_WAIT_S)
        _read_all(again, done, args.ingredient, call)
    facts, logs, fetch_failed = [], [], []
    for r in to_read:
        got = done[retrieve.review_id(r)]
        if isinstance(got, str):
            fetch_failed.append({"id": retrieve.review_id(r), "error": got})
            continue
        rv, log = got
        logs.append(log)
        if rv:
            facts.append(rv)
    call_failed = [l["id"] for l in logs if l["facts_failed"] or l["amstar_failed"]]

    blocked = grading_ready(args.ingredient)
    grades = [] if blocked else grade_all(args.ingredient, facts, as_of)
    table_logs, table_failed, bound_log, bound_failed = {}, [], [], []
    if grades:
        # M4 stage 2: the index reviews' own per-trial tables (RoB weight share, the table
        # the update re-pool needs). The index does not depend on them, so grade, read the
        # index reviews' tables, grade again.
        wanted = {k: v for k, v in _index_results(grades).items() if k in TEXTS}
        by_id = {f.id: f for f in facts}
        todo = list(wanted)
        for round_ in range(1 + (0 if args.demo else RETRY_ROUNDS)):
            if round_:
                print(f"{len(todo)} per-trial table read(s) failed; waiting {RETRY_WAIT_S // 60} min, "
                      f"then reading them again (round {round_} of {RETRY_ROUNDS})")
                _sleep(RETRY_WAIT_S)
            for rid in todo:
                log = _with_quota(lambda rid=rid: read_tables(by_id[rid], wanted[rid], call))
                table_logs[rid] = log
                kept = sum(x["rows_kept"] for x in log["results"])
                fig = log.get("figures") or {}
                fkept = sum(x["rows_kept"] for x in fig.get("results", []))
                print(f"  table {rid}: {len(wanted[rid])} index result(s), rows kept {kept} from text, "
                      f"{fkept} from {fig.get('figures_sent', 0)} figure(s)"
                      + (f"  FAILED CALLS: {', '.join(log['failed'])}" if log["failed"] else ""))
            todo = [rid for rid in todo if table_logs[rid]["failed"]]
            if not todo:
                break
        table_failed = todo
        grades = grade_all(args.ingredient, facts, as_of)
        # certainty.rob.weight_bound (founder 2026-11-21): RoB 2 for a usable table's heaviest trials
        bound_log, bound_failed = read_rob_bound(args.ingredient, grades, facts, args.demo, call)
        if bound_log:
            grades = grade_all(args.ingredient, facts, as_of)
    trial_phase, trial_failed = None, []
    if grades and not args.no_trials:
        # M4 stage 4: trials published after the index reviews' search dates.
        new_trials, trial_phase, trial_failed = run_trials(
            args.ingredient, grades, facts, {retrieve.review_id(r) for r in records}, as_of, args.demo, call)
        if new_trials is not None:
            grades = grade_all(args.ingredient, facts, as_of, new_trials)
    if agents.FAILURES:
        errors = {}
        for f in agents.FAILURES:
            errors.setdefault(f["error"], []).append(f["agent"])
        print(f"{len(agents.FAILURES)} model call(s) failed:")
        for err, ag in errors.items():
            print(f"   {len(ag)} x {sorted(set(ag))}: {err}")
    if args.demo:
        if bound_failed:
            print(f"VERDICT: {len(bound_failed)} RoB 2 read(s) for the weight bound failed; re-run before the full run")
            return 1
        if trial_failed:
            print(f"VERDICT: {len(trial_failed)} trial read(s) failed; re-run before the full run")
            return 1
        if table_failed:
            print(f"VERDICT: {len(table_failed)} per-trial table read(s) failed; re-run before the full run")
            return 1
        if call_failed:
            print(f"VERDICT: {len(call_failed)} review(s) had failed calls; re-run before the full run")
            return 1
        if fetch_failed:
            print(f"VERDICT: {len(fetch_failed)} text fetch(es) failed; re-run before the full run")
        elif blocked:
            print("VERDICT: extraction works; grading blocked until signed: " + ", ".join(blocked))
        else:
            for g in grades:
                rec = g["record"] or {}
                what = rec.get("label") or rec.get("status")
                est = rec.get("estimate_benefit_positive")
                t = g.get("trials") or {}
                print(f"  {g['outcome']:16s} {g['node']:16s} {rec.get('letter')} {what:12s} "
                      f"{'' if est is None else f'{est:+.2f}'} {g['index'] or ''} {_newer_cell(t)}")
            print("VERDICT: demo complete; no report written")
        return 1 if fetch_failed else 0

    # Founder 2026-11-19: a run with reviews that still failed after the retry rounds
    # writes its report anyway, marked partial: the errors are listed at the top and
    # every grade whose outcome a missing review names (by its screening) is flagged.
    outcomes_of = {retrieve.review_id(r): s["outcome_ids"] for r, s in screened}
    title_of = {retrieve.review_id(r): r.get("title") for r in to_read}
    errors = ([{"id": f["id"], "title": title_of.get(f["id"]), "kind": "text fetch failed",
                "error": f["error"], "outcomes": outcomes_of.get(f["id"], [])} for f in fetch_failed] +
              [{"id": l["id"], "title": l.get("title"), "kind": "model call failed",
                "error": ", ".join(l["facts_failed"] + (["V3A"] if l["amstar_failed"] else [])),
                "outcomes": outcomes_of.get(l["id"], [])} for l in logs if l["id"] in call_failed] +
              [{"id": rid, "title": title_of.get(rid), "kind": "per-trial table call failed",
                "error": ", ".join(table_logs[rid]["failed"]), "outcomes": outcomes_of.get(rid, [])}
               for rid in table_failed] + bound_failed + trial_failed)
    _flag_partial(grades, errors)
    for e in errors:
        print(f"   NOT READ {e['id']}: {e['kind']}: {e['error']}")
    run_id = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    run = {"run_id": run_id, "ingredient": args.ingredient, "as_of": args.as_of,
           "method": "evidence-v3", "status": "partial" if errors else "draft", "errors": errors,
           "ruleset": rules.ruleset_hash(),
           "census": {"found": len(records), "retracted": len(retracted), "included": len(included), "no_listed_outcome": len(no_outcome),
                      "screen_disagree": sum(s["disagree"] for _, s in screened),
                      "read": len(logs), "full_text": sum(l["text_tier"] == "full_text" for l in logs),
                      "abstract_only": sum(l["text_tier"] == "abstract_only" for l in logs),
                      "results_kept": sum(l.get("results_kept", 0) for l in logs),
                      "results_refused": sum(len(l.get("refused_results", [])) for l in logs),
                      "tables_read": len(table_logs),
                      "tables_used": len({g["index"] for g in grades
                                          if (g.get("trials") or {}).get("table") == "used"}),
                      "rob_bound_reads": sum("overall" in x for e in bound_log for x in e["reads"]),
                      "rob_bound_decided": sum("decided" in e for e in bound_log),
                      **({} if trial_phase is None or "found" not in trial_phase else {
                          "trials_found": trial_phase["found"],
                          "trials_included": sum(s["include"] and bool(s["outcome_ids"]) for s in trial_phase["screening"]),
                          "trials_read": len(trial_phase["reads"]),
                          "trials_with_results": sum(bool(l.get("results")) for l in trial_phase["reads"])})},
           "retracted_not_read": [{"id": retrieve.review_id(r), "title": r.get("title"),
                                   "pub_types": r.get("pub_types")} for r in retracted],
           "cochrane_cited_not_ingested": [{"id": retrieve.review_id(r), "title": r.get("title")} for r in cochrane],
           "screening": [{"id": retrieve.review_id(r), "title": r.get("title"), **s} for r, s in screened],
           "reviews": logs, "tables": list(table_logs.values()), "rob_bound": bound_log, "trials": trial_phase, "facts": [asdict(f) for f in facts], "grading_blocked": blocked, "grades": grades}
    OUT.mkdir(parents=True, exist_ok=True)
    base = OUT / f"{run_id}_{args.ingredient}"
    base.with_suffix(".json").write_text(json.dumps(run, indent=1, ensure_ascii=False, default=str))
    base.with_name(base.name + "_summary.md").write_text(summary_md(run))
    print(f"wrote {base}.json and {base.name}_summary.md")
    if errors:
        print(f"PARTIAL: {len(errors)} review(s) not read; the report lists them and flags the grades "
              f"they could change. Re-run to complete it (everything that succeeded is cached).")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
