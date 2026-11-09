"""The v3 review agents. `call` is bsproof.claude_adapter.call (or a test stub):
call(agent, payload) -> (result | None, meta). One shot each; no judgement here."""
from __future__ import annotations

from v3 import vocab

MAX_TEXT_CHARS = 150_000   # a review's sections + tables; longer text is cut and flagged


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
    a, _ = call("V3S", payload)
    b, _ = call("V3SR", payload)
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
    a, _ = call("V3F", payload)
    b, _ = call("V3FR", payload)
    return {"first": a, "second": b, "truncated": cut}


def amstar(text: str, tier: str, call) -> dict:
    body, cut = _text_payload(text, tier)
    a, _ = call("V3A", {"text_tier": tier, "text": body})
    return {"answers": (a or {}).get("items"), "failed": a is None, "truncated": cut}
