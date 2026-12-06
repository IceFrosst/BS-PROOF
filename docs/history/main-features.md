# What `main` had before it was replaced (founder decisions, 2026-12-06)

Founder 2026-12-06: `main` is reset to the `new-frontend` line rather than merged. "Deleting
the code doesn't mean deleting the ideas." This file lists every feature the old `main` had
that the new line does not, and what was decided for each.

**Where the old code is:** tag `main-final-2026-10-06` = commit `4dcc2f0` (the last production
`main`, 2026-10-06). Read any file with `git show main-final-2026-10-06:<path>`; the branches
diverged at `d9cedc4` (2026-09-22).

**Decisions:**
- **Idea** means kept as an idea, to come back only when the founder asks (for screens, through a
  Claude Design handoff).
- **Redesign input** means a requirement or test idea for the backend redesign.
- **Dropped** means not planned.

## User-facing

| # | Feature | Where on the old main | Decision |
|---|---|---|---|
| 1 | Landing page: one screen whose only action is joining the waitlist | `app/page.tsx`, `components/waitlist-form.tsx` | **Idea.** `POST /api/waitlist` and the waitlist table stay |
| 2 | Google sign-in required to scan (`SCAN_REQUIRE_AUTH`), sign-out; it also kept anonymous callers off the paid label read | `components/google-sign-in.tsx`, `lib/auth/*` | **Idea** (with the profile). Until then production scanning is open |
| 3 | Private History of a person's scans, re-openable | `components/history-tab.tsx`, `app/api/scan/history*`, `lib/scan-history/reader.ts` | **Idea** (needs sign-in and the profile) |
| 4 | A reload restores the scan and its running research | `lib/saved-scans/*`, `docs/research-jobs-migration-003-get-by-scan.sql` | **Dropped.** A refresh starts over on Scan (founder 2026-12-02) |
| 5 | Live research: for an ungraded product, a Sonnet agent on a teammate's PC searched the literature (about 100 s) and showed an ungraded card | `lib/scan-research/*`, `app/api/scan/research*`, `components/scan-research-panel.tsx`, `deploy/`, `docs/research/pc-research-worker.md`, `docs/research-jobs*.sql` | **Dropped entirely** (code and idea) |
| 6 | English / Lithuanian, with model translation of model text (cached per user) | `lib/i18n/*`, `app/api/scan/translate` | **Idea.** New languages come from `lib/ui/strings.ts`; machine translation of model text is decided then |
| 7 | `/methodology`: the v14 score ("four arcs") | `app/methodology/page.tsx` | **Dropped.** v14 is retired; How it works explains v3 |
| 8 | `/runs`: browse the v14 evidence runs, studies, outcomes (Evidence Ledger) | `app/runs/*`, `lib/dashboard/*`, `lib/evidence-ledger/*` | **Dropped.** **Idea:** a viewer for v3 runs |
| 9 | Installable app (PWA: manifest, home-screen icons) | `app/manifest.ts`, `public/icon-*.png` | **Idea** (icons from the current mark) |
| 10 | `/tester` (analyzer and run archive for board members), `/tests/supplements` | `app/tester`, `app/tests` | **Dropped** |
| 11 | Design lab pages | `app/design-lab/*` | **Dropped** (Claude Design replaced them) |
| 12 | Ignas's logo (outline bottle, green pixels, "BS-PROOF" wordmark), 2026-10-03 | `eb30db0`, `public/bsproof-lockup.svg` | **Dropped.** The brand is the Claude Design mark (`docs/ui/assets/bsproof-mark.svg`) and "BSProof" |
| 13 | The photo cropped to the on-screen guide before sending | `c9730cf`, `components/scan-camera.tsx` | **Idea:** measure on real labels in the backend redesign (the new line sends the whole frame, shrunk to 4 MB) |

## Backend fixes made on main after the split

| # | Fix | Commits | Decision |
|---|---|---|---|
| 14 | A printed elemental mineral dose (e.g. magnesium) is kept exactly, once, by every consumer | `010664f` | **Redesign input** |
| 15 | The label read fails closed on malformed or non-array actives, and never clips a dose, strength or active | `61edd2d`, `9d36e10`, `53dc036` | **Redesign input** |
| 16 | The translation cache is separated per verified user | `d89bf92` | **Redesign input** (if translation returns) |
| 17 | Google sign-in needs the page's Referrer-Policy to send the origin (`strict-origin` on the sign-in page; the global `no-referrer` header blocked it) | `6c07349` | **Redesign input** (if sign-in returns) |
| 18 | `/api/analyze-label` (legacy), the v14 product score, dose effectiveness | `lib/analyze/{product-score,scoring,dose-effectiveness}.ts` | **Dropped** |

## Repository and docs

| # | What | Decision |
|---|---|---|
| 19 | Root scripts (`netcheck*.mjs`, `e2e_*.mjs`, `abandon_draft*.mjs`), old adapters (`grok_adapter.py`, `pilot_adapter.py`, `label_adapter.py`, root `claude_adapter.py` and `workers.py`), `run_coverage.py`, `run_sr_inheritance.py`, two excalidraw diagrams | **Dropped** |
| 20 | Docs only on main. Retired earlier on the new line (2026-10-03 and 2026-10-15): `SPEC`, `ARCHITECTURE`, `SYSTEM_DESIGN`, `ANCHORS` (+csv), `DEMO_PLAN`, `HANDOFF-AYKHAN`, `ON_MACHINE_STEPS`, `REVIEW_PENDING`, `GROK_CLI_SETUP`. New on main: `TEAM-STATUS-2026-10-03`, the live-research comparison (`docs/design/research-original-contract-comparison/`, `research-benchmark-preview/`), `docs/design/multi-ingredient-options.jpg` | **Dropped** (all reachable through the tag) |
| 21 | Research-jobs SQL, its migrations and the `deploy/` worker files | **Dropped** (follows 5) |

## Outside git

- **Production database (Supabase): left untouched.** It holds the live research tables and functions, accounts, scan history and saved scans. The backend redesign decides what to keep, migrate or remove.
- **Running services:** the live research worker on a teammate's PC has nothing to do after the reset; its owner stops it.
- **Settings:** production's `SCAN_REQUIRE_AUTH` and the Google OAuth client are unused by the new line.
