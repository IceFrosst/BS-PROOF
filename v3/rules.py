"""
Signed-rule access for the v3 grader (docs/V3.md §4). Every threshold the
grader uses is read here through `v3.vocab.require_signed`, so an unsigned or
moved rule stops grading (fails closed) instead of grading with a draft value.
"""
from __future__ import annotations

import hashlib
import json
from functools import lru_cache
from pathlib import Path

from v3 import vocab

LEVELS = ("high", "moderate", "low", "very_low")


@lru_cache(maxsize=None)
def _signed(name: str, key: str, vocab_dir: str | None):
    return vocab.require_signed(name, key, Path(vocab_dir) if vocab_dir else None)


def rule(key: str, vocab_dir: str | None = None):
    return _signed("rules", key, vocab_dir)


def item(name: str, key: str, vocab_dir: str | None = None):
    return _signed(name, key, vocab_dir)


def clear_cache() -> None:
    _signed.cache_clear()


def ruleset_hash(vocab_dir: Path | None = None) -> str:
    """sha256 of every SIGNED value (file, key, value), stored on each grade record
    so a grade can be traced to the exact rules that produced it."""
    rows = []
    for name in vocab.GRADING_FILES:
        for key, it in sorted(vocab.load(name, vocab_dir)["items"].items()):
            if it.get("status") == "signed":
                rows.append([name, key, it["value"]])
    blob = json.dumps(rows, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(blob).hexdigest()[:16]
