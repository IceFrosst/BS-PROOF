"""
Re-run a v3 extraction from the caches only: no model call can happen.

    SP_RETRY_ROUNDS=0 PYTHONPATH=. .venv/bin/python scripts/v3_replay.py <outdir> -- <v3_extract.run args>

e.g. after a change to v3/ that should (or should not) move a grade:

    SP_RETRY_ROUNDS=0 PYTHONPATH=. .venv/bin/python scripts/v3_replay.py out/replay \
        -- omega_3 --as-of 2026-12-14 --terms triglyceride cardiovascular

Every model answer comes from out/llm_cache.sqlite and every paper from out/http_cache/.
The first call that is not cached stops the run with "CACHE MISS" (a newly found full text,
a prompt bump or a changed payload all cause one), so a replay either reproduces the run
with the current code or says why it cannot. Pass the original run's --as-of so the search
windows match. The report goes to <outdir>, never to reports/v3/.

Cache-only replays make no model call, so Claude may run them (project memory); anything
that misses the cache is the founder's to run.
"""
from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

from bsproof import claude_adapter
from v3_extract import run as R


class _NoModel:
    """Stands in for `subprocess` inside the adapter: the CLI is never started."""
    TimeoutExpired = claude_adapter.subprocess.TimeoutExpired

    @staticmethod
    def run(cmd, *args, **kwargs):
        model = cmd[cmd.index("--model") + 1] if "--model" in cmd else "?"
        raise SystemExit(f"CACHE MISS: a call to {model} was not cached; stopping before any model is asked")


def main(argv: list[str]) -> int:
    if len(argv) < 3 or argv[1] != "--":
        print(__doc__)
        return 2
    out = Path(argv[0])
    out.mkdir(parents=True, exist_ok=True)
    claude_adapter.subprocess = SimpleNamespace(run=_NoModel.run, TimeoutExpired=_NoModel.TimeoutExpired)
    R._sleep = lambda _s: None
    R.OUT = out
    return R.main(argv[2:])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
