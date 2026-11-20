"""The v3 review agents. `call` is bsproof.claude_adapter.call (or a test stub):
call(agent, payload) -> (result | None, meta). One shot each; no judgement here."""
from __future__ import annotations

from v3 import vocab

MAX_TEXT_CHARS = 150_000   # a review's sections + tables; longer text is cut and flagged


class UsageLimit(RuntimeError):
    """The subscription limit was hit: time-based, so the run must pause, not march on
    recording every remaining review as failed (v2 measured this 2026-08-10: 364 of 906 calls)."""


class ConnectionLost(RuntimeError):
    """The model API could not be reached. Measured 2026-11-19 (vitamin D run): the
    network failed for about 3 minutes ("Unable to connect to API: Self-signed
    certificate detected"); the adapter's 3 quick retries were spent within seconds,
    14 reader calls on 7 reviews failed and the run wrote no report. Like a usage
    limit, the run must pause and retry the same step, not mark reviews as failed."""


_CONNECTION_STRINGS = ("unable to connect to api", "connection error", "econnreset",
                       "econnrefused", "etimedout", "enotfound", "network is unreachable")


def connection_signal(err) -> bool:
    e = str(err or "").lower()
    return any(s in e for s in _CONNECTION_STRINGS)


FAILURES: list[dict] = []   # every failed call of this process: agent, error


def _call(call, agent: str, payload: dict, images=None):
    res, meta = call(agent, payload, images=images) if images else call(agent, payload)
    if res is None:
        err = (meta or {}).get("error") or "no result"
        FAILURES.append({"agent": agent, "error": str(err)[:300]})
        from bsproof.worker_quota import _quota_signal
        if _quota_signal(err):
            raise UsageLimit(str(err)[:300])
        if connection_signal(err):
            raise ConnectionLost(str(err)[:300])
    return res


def outcome_list(ingredient: str) -> list[dict]:
    """The outcome ids the agents may map to (vocab/v3/outcomes.json, any status:
    extraction may run on proposals; grading requires them signed)."""
    items = vocab.load("outcomes")["items"]
    return [{"id": k, "label": v["value"]["label"], "definition": v["value"]["definition"],
             "kind": v["value"]["kind"]}
            for k, v in items.items() if ingredient in v["value"].get("ingredients", [])]


def screen(record: dict, ingredient: str, call) -> dict:
    """Two models; excluded only when BOTH say false (ideal method: on a tie, include)."""
    payload = {"ingredient": ingredient, "title": record.get("title"),
               "abstract": record.get("abstract_plain"), "outcomes": outcome_list(ingredient)}
    a = _call(call, "V3S", payload)
    b = _call(call, "V3SR", payload)
    votes = [x.get("include") if x else None for x in (a, b)]
    include = not (votes[0] is False and votes[1] is False)
    return {"include": include, "votes": votes, "disagree": votes[0] != votes[1],
            "reasons": [x.get("reason") if x else "call failed" for x in (a, b)],
            "outcome_ids": sorted(set((a or {}).get("outcome_ids", [])) | set((b or {}).get("outcome_ids", []))),
            "failed": a is None or b is None}


def _text_payload(text: str, tier: str) -> tuple[str, bool]:
    if len(text) > MAX_TEXT_CHARS:
        return text[:MAX_TEXT_CHARS], True
    return text, False


def facts(text: str, tier: str, ingredient: str, call) -> dict:
    body, cut = _text_payload(text, tier)
    payload = {"ingredient": ingredient, "outcomes": outcome_list(ingredient), "text_tier": tier, "text": body}
    a = _call(call, "V3F", payload)
    b = _call(call, "V3FR", payload)
    return {"first": a, "second": b, "truncated": cut}


def amstar(text: str, tier: str, call) -> dict:
    body, cut = _text_payload(text, tier)
    a = _call(call, "V3A", {"text_tier": tier, "text": body})
    return {"answers": (a or {}).get("items"), "failed": a is None, "truncated": cut}


def trial_rows(text: str, tier: str, results: list[dict], call) -> dict:
    """M4 stage 2: the review's own per-trial rows for each given pooled result (V3P + V3PR).
    `results`: the review's pooled results, each given a result_id (its list position)."""
    body, cut = _text_payload(text, tier)
    keys = ("outcome_id", "outcome_text", "measure", "effect_type", "unit", "estimate", "ci_low",
            "ci_high", "k", "quote")
    payload = {"text_tier": tier, "text": body,
               "results": [{"result_id": i, **{k: r.get(k) for k in keys}} for i, r in enumerate(results)]}
    a = _call(call, "V3P", payload)
    b = _call(call, "V3PR", payload)
    return {"first": a, "second": b, "truncated": cut}


# ------------------------------------------------------- newer trials (M4 stage 4)

def trial_screen(record: dict, ingredient: str, outcomes: list[dict], call) -> dict:
    """Two models; excluded only when BOTH say false (as screen())."""
    payload = {"ingredient": ingredient, "title": record.get("title"),
               "abstract": record.get("abstract_plain"), "outcomes": outcomes}
    a = _call(call, "V3TS", payload)
    b = _call(call, "V3TSR", payload)
    votes = [x.get("include") if x else None for x in (a, b)]
    return {"include": not (votes[0] is False and votes[1] is False), "votes": votes,
            "disagree": votes[0] != votes[1],
            "reasons": [x.get("reason") if x else "call failed" for x in (a, b)],
            "outcome_ids": sorted(set((a or {}).get("outcome_ids", [])) | set((b or {}).get("outcome_ids", []))),
            "failed": a is None or b is None}


def trial_facts(text: str, tier: str, ingredient: str, outcomes: list[dict], call) -> dict:
    body, cut = _text_payload(text, tier)
    payload = {"ingredient": ingredient, "outcomes": outcomes, "text_tier": tier, "text": body}
    return {"first": _call(call, "V3TF", payload), "second": _call(call, "V3TFR", payload), "truncated": cut}


def trial_rob(text: str, outcome_ids: list[str], call) -> dict:
    """RoB 2 signalling answers, two readers (full text only; the caller decides)."""
    body, cut = _text_payload(text, "full_text")
    payload = {"text": body, "outcome_ids": sorted(outcome_ids)}
    return {"first": _call(call, "V3RB", payload), "second": _call(call, "V3RBR", payload), "truncated": cut}


def review_figures(results: list[dict], figures: list[dict], images: list, call) -> dict:
    """The index review's forest plots and RoB figure (V3PF + V3PFR), images in the order
    of `figures` ([{figure_index, caption}])."""
    keys = ("outcome_id", "outcome_text", "measure", "effect_type", "unit", "estimate", "ci_low",
            "ci_high", "k")
    payload = {"figures": figures,
               "results": [{"result_id": i, **{k: r.get(k) for k in keys}} for i, r in enumerate(results)]}
    return {"first": _call(call, "V3PF", payload, images), "second": _call(call, "V3PFR", payload, images)}
