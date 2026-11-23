"""
Load and validate the v3 vocabularies (vocab/v3/, format in vocab/v3/README.md).

    python3 -m v3.vocab      # validate; list every item still to sign

Nothing here decides a grade. It answers two questions: are the files well
formed, and is every item the grader is about to read signed by the founder?
`require_signed` fails closed: an unsigned or tampered item raises.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOCAB_DIR = ROOT / "vocab" / "v3"
FILES = ("rules", "nodes", "forms", "mids", "outcomes", "display")
# What grades: the ruleset hash covers these only. display.json (which pinned run the app
# shows, the watch list) is signed the same way but never changes a grade (V3 §13).
GRADING_FILES = ("rules", "nodes", "forms", "mids", "outcomes")
STATUSES = ("proposal", "open", "signed")
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class UnsignedRule(RuntimeError):
    """The grader asked for an item that is not signed (or was moved after signing)."""


def load(name: str, vocab_dir: Path | None = None) -> dict:
    if name not in FILES:
        raise KeyError(f"unknown v3 vocabulary {name!r}; expected one of {FILES}")
    path = (vocab_dir or VOCAB_DIR) / f"{name}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def item_problems(key: str, item: object) -> list[str]:
    """Format problems of one item. Empty means well formed."""
    if not isinstance(item, dict):
        return [f"{key}: an item must be an object, got {type(item).__name__}"]
    out = []
    for field in ("value", "status", "source"):
        if field not in item:
            out.append(f"{key}: missing '{field}'")
    status = item.get("status")
    if status is not None and status not in STATUSES:
        out.append(f"{key}: status {status!r} is not one of {STATUSES}")
    if not str(item.get("source") or "").strip():
        out.append(f"{key}: empty source (every value says where it comes from)")
    if status == "open" and not str(item.get("note") or "").strip():
        out.append(f"{key}: open item without a note giving the options")
    if status == "signed":
        for field in ("signed_by", "signed_on", "signed_value"):
            if field not in item:
                out.append(f"{key}: signed without '{field}'")
        if "signed_on" in item and not _DATE.match(str(item["signed_on"])):
            out.append(f"{key}: signed_on {item['signed_on']!r} is not YYYY-MM-DD")
        if "signed_value" in item and item.get("signed_value") != item.get("value"):
            out.append(f"{key}: value moved after signing "
                       f"({item.get('signed_value')!r} signed, {item.get('value')!r} now); "
                       f"sign it again or revert")
    elif any(f in item for f in ("signed_by", "signed_on", "signed_value")):
        out.append(f"{key}: carries signature fields but status is {status!r}")
    return out


def problems(vocab_dir: Path | None = None) -> list[str]:
    out = []
    for name in FILES:
        try:
            data = load(name, vocab_dir)
        except (OSError, json.JSONDecodeError) as e:
            out.append(f"{name}.json: unreadable ({e})")
            continue
        if data.get("vocab") != f"v3_{name}":
            out.append(f"{name}.json: 'vocab' must be 'v3_{name}'")
        items = data.get("items")
        if not isinstance(items, dict) or not items:
            out.append(f"{name}.json: no 'items'")
            continue
        for key, item in items.items():
            out.extend(f"{name}.json {p}" for p in item_problems(key, item))
    return out


def unsigned(vocab_dir: Path | None = None) -> list[tuple[str, str, str]]:
    """(file, key, status) for every item not signed yet."""
    out = []
    for name in FILES:
        for key, item in load(name, vocab_dir)["items"].items():
            if item.get("status") != "signed":
                out.append((name, key, item.get("status", "?")))
    return out


def require_signed(name: str, key: str, vocab_dir: Path | None = None):
    """The value of a signed, untampered item, or UnsignedRule. Fails closed."""
    items = load(name, vocab_dir)["items"]
    if key not in items:
        raise UnsignedRule(f"{name}.json has no item {key!r}")
    item = items[key]
    bad = item_problems(key, item)
    if bad:
        raise UnsignedRule("; ".join(bad))
    if item["status"] != "signed":
        raise UnsignedRule(f"{name}.json {key} is {item['status']}, not signed "
                           f"(vocab/v3/README.md)")
    return item["value"]


def main() -> int:
    probs = problems()
    for p in probs:
        print("  PROBLEM:", p)
    if probs:
        print(f"\n{len(probs)} problem(s) in vocab/v3.")
        return 1
    todo = unsigned()
    total = sum(len(load(n)["items"]) for n in FILES)
    print(f"vocab/v3: well formed; {total - len(todo)} of {total} items signed.")
    for status in ("open", "proposal"):
        rows = [(n, k) for n, k, s in todo if s == status]
        if rows:
            print(f"\n{status.upper()} ({len(rows)}):")
            for n, k in rows:
                print(f"  {n}.json  {k}")
    return 0


if __name__ == "__main__":
    import sys
    sys.exit(main())
