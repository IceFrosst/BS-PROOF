"""
The verify-after queue. NO MODEL MAY ENTER THIS FILE.

Founder decision 2026-08-10: Claude Code owns every file; Grok and Codex are
helpers who may write freely, and Claude verifies their changes afterwards. This
script is how that duty gets discharged in seconds instead of by reading every
diff.

    python3 scripts/verify_helpers.py            # what still needs verifying
    python3 scripts/verify_helpers.py --accept    # record HEAD as verified

WHAT THIS CANNOT DO, stated up front because it changes how you read the output:
it cannot tell Grok from Codex from the founder. Measured 2026-08-10 -- all 210
commits in this repository are authored by `IceFrosst`, because every agent
commits with the same git identity on the same machine. The one reliable signal is
the `Co-Authored-By: Claude ...` trailer, present on 94 commits.

So commits are classified two ways only:

    claude          carries a Co-Authored-By: Claude trailer
    unattributed    no trailer -- founder, Grok or Codex, indistinguishable

`unattributed` is the queue. It is deliberately not called "helper": calling it
that would assert an attribution this tool has not earned. AGENTS.md now asks
helpers to add their own trailer, which is what would make this precise.

The grading constants no longer need a diff here: since v2 was retired
(2026-12-20) every v3 rule lives in vocab/v3/ and is signed per item, and
`python3 -m v3.vocab` (one of the gates below) refuses an unsigned or altered one.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAST_VERIFIED = ROOT / "docs" / "last_verified"

# Paths where an unreviewed change is expensive, and why. Ordered most to least.
CRITICAL = {
    "vocab/v3/": "the signed v3 rules: thresholds, MIDs, nodes, the letter table",
    "v3/": "the deterministic v3 grader: certainty, magnitude, selection, export",
    "pipeline/meta_effects.py": "Hedges' g, REML, Hartung-Knapp (v3 pools with it)",
    "bsproof/claude_adapter.py": "model boundary, tiers, AGENT_PROMPT_VERSION",
    "prompts/": "extraction contract -- needs the agent's version bump",
    "schemas/": "extraction contract -- needs the agent's version bump",
    "data/v3/grades/": "what the app shows; written by python -m v3.export only",
}


def _git(*args: str) -> str:
    return subprocess.run(("git", *args), cwd=ROOT, capture_output=True,
                          text=True, check=False).stdout.strip()


def baseline() -> str | None:
    """The last commit Claude recorded as verified, or None if never recorded."""
    if not LAST_VERIFIED.exists():
        return None
    for line in LAST_VERIFIED.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            return line.split()[0]
    return None


def commits_since(sha: str | None, limit: int = 200) -> list[dict]:
    """Commits after `sha` (or the last `limit` if there is no baseline)."""
    rng = f"{sha}..HEAD" if sha else f"-{limit}"
    raw = _git("log", "--format=%H%x00%an%x00%s%x00%b%x1e", rng)
    out = []
    for chunk in raw.split("\x1e"):
        chunk = chunk.strip("\n")
        if not chunk:
            continue
        parts = chunk.split("\x00")
        if len(parts) < 4:
            continue
        h, author, subject, body = parts[0], parts[1], parts[2], parts[3]
        by_claude = "co-authored-by: claude" in body.lower()
        files = [f for f in _git("show", "--name-only", "--format=", h).splitlines() if f]
        out.append({"sha": h[:9], "author": author, "subject": subject,
                    "who": "claude" if by_claude else "unattributed",
                    "files": files})
    return out


def critical_touches(files: list[str]) -> list[tuple[str, str]]:
    hits = []
    for f in files:
        for path, why in CRITICAL.items():
            if f == path or (path.endswith("/") and f.startswith(path)):
                hits.append((f, why))
                break
    return hits


def gates() -> list[tuple[str, bool, str]]:
    """The deterministic gates. Zero tokens, no network, no model."""
    results = []
    for label, cmd in (("structural invariants", ("python3", "-m", "pipeline.invariants")),
                       ("v3 vocab (signed rules)", ("python3", "-m", "v3.vocab"))):
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, check=False)
        tail = [ln for ln in p.stdout.splitlines() if "FAIL" in ln or "PROBLEM" in ln]
        results.append((label, p.returncode == 0, "; ".join(tail[:4])))
    return results


def main(argv: list[str]) -> int:
    sha = baseline()

    if "--accept" in argv:
        head = _git("rev-parse", "HEAD")
        ok = all(passed for _, passed, _ in gates())
        if not ok:
            print("REFUSING to accept: the deterministic gates are not green.")
            print("Verification means the gates passed, so recording HEAD now "
                  "would make this file a lie.")
            return 1
        LAST_VERIFIED.parent.mkdir(parents=True, exist_ok=True)
        LAST_VERIFIED.write_text(
            f"# Last commit verified by Claude Code (scripts/verify_helpers.py --accept).\n"
            f"# Written only when pipeline.invariants and v3.vocab both pass.\n"
            f"{head}\n")
        print(f"recorded {head[:9]} as verified")
        return 0

    commits = commits_since(sha)
    if sha:
        print(f"baseline: {sha[:9]} (last verified)")
    else:
        print(f"baseline: NONE -- {LAST_VERIFIED.relative_to(ROOT)} does not exist "
              f"yet, so showing recent history only")

    queue = [c for c in commits if c["who"] == "unattributed"]
    print(f"\n{len(commits)} commit(s) since baseline; "
          f"{len(queue)} unattributed (founder, Grok or Codex -- this tool "
          f"cannot tell them apart, see the module docstring)")

    for c in queue:
        crit = critical_touches(c["files"])
        marker = "  <-- CRITICAL" if crit else ""
        print(f"\n  {c['sha']}  {c['subject'][:66]}{marker}")
        print(f"           {len(c['files'])} file(s)")
        for f, why in crit[:6]:
            print(f"           ! {f} -- {why}")

    print("\ndeterministic gates:")
    failed = False
    for label, passed, detail in gates():
        print(f"  {'PASS' if passed else 'FAIL'}  {label}  {detail}")
        failed |= not passed

    print("\n" + ("gates are RED -- fix before accepting" if failed else
                  "gates are green. Review the commits above, then: "
                  "python3 scripts/verify_helpers.py --accept"))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
