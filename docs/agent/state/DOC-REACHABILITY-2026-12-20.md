SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — doc reachability (2026-12-20)

**Last-Edited Timestamp:** 2026-12-21
**Job:** DOC-REACHABILITY-1, from Bea on 2026-12-20: make the last orphan docs page reachable and name the V4 engine prep plan sets in `REMAINING_WORK.md`.
**Base:** fresh `origin/main` `21ef5a174` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

Before the edits, on fresh `origin/main` `21ef5a174`, `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` scanned **169** tracked `docs/**/*.md` pages and found **1** orphan:

- `docs/archive/agent/PR_REVIEW_27_AND_31.md` — no inbound link from any tracked Markdown page and no mention in `docs/README.md`, `docs/agent/README.md` or `docs/agent/MEMORY_JOGGER.md` (the jogger page has since moved to `AskKim/buffy`).

The script's rule matches `AskKim/buffy` `agent/archive/findings/DOC_REACHABILITY_2026-12-16.md`: a page is reachable when another tracked Markdown page links to it or one of the three standing index pages names it. The logic looked correct, so the row did not stop.

I made the two requested edits:

1. `docs/agent/state/REMAINING_WORK.md` PART 2: one sentence says the V4 engine prep is five plan sets in `AskKim/staging` `plans/` (`v4-engine-prep-set-1-of-5-boundary-hooks.md` through `-5-of-5-route-descriptors.md`), and none of it has started.
2. `docs/README.md`: one row in the existing table for `./archive/agent/PR_REVIEW_27_AND_31.md`, saying what the archived review of pull requests #27 and #31 answers.

After the edits, the same script on the committed tree scanned **170** tracked `docs/**/*.md` pages (the extra page is this state page) and found **0** orphans and **0** retired wake cards. No page was moved or renamed, no index page was added, and no rule page or gate was changed.

## PART 2 — FOR AI / DEVELOPERS

**Before:** fresh `main` `21ef5a174e9d94d6aefb5b43fa3ceb1da8d02528`, 169 docs pages, 1 orphan (`docs/archive/agent/PR_REVIEW_27_AND_31.md`), 0 retired wake cards, 327 live chat labels.

**Edits for the orphan fix:**

- `docs/agent/state/REMAINING_WORK.md`: added one bullet in PART 2 naming the five `v4-engine-prep-set-*-of-5-*.md` plan sets in `AskKim/staging` `plans/` and saying none has started. The old caveat was gone after the page was rewritten; this puts the pointer back.
- `docs/README.md`: added the archive page row in the existing `Read this first` table beside the other archive row (`PR_REVIEW_27_AND_31.md`, with what the review of PRs #27 and #31 answers). Also added this state page's own index row as the repo's doc-index and live-docs gates require.

**State-page bookkeeping:** rows for this page in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, plus the regenerated `KNOWLEDGE_BASE.md`. No rule, gate, workflow, budget, ceiling, prompt or boot lock was touched.

**Checks:**

- `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` before: 169 pages scanned, 1 orphan (`docs/archive/agent/PR_REVIEW_27_AND_31.md`), 0 retired wake cards.
- `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` after: 170 pages scanned, 0 orphans, 0 retired wake cards, 327 live chat labels.
- `npm run audit:docs -- --check`: PASS — `[audit:docs] 2694 files scanned, 68 README(s), 0 finding(s).`
- `npm run verify:agent-doc-links`: PASS — 701 Markdown links across 157 files and 138 fragments resolve.
- `npm run check:doc-claims`: FAIL — 1 existing claim in `docs/agent/state/MEMORY_MAP.md:244` names a seed backup file that is not in the tree; that page was not touched by this row and its claim is not about this change. No claim comes from the changed pages.
- `npm run verify:gates`: PASS — `[verify:gates] PASS — every gate in this half is green.` (after `npm run rules:load` wrote its receipt).
- `git diff --check`: clean.
- `verify:android`: skipped (docs-only diff).

**Files changed.** `docs/agent/state/REMAINING_WORK.md`, `docs/README.md`, `docs/agent/state/DOC-REACHABILITY-2026-12-20.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and regenerated `KNOWLEDGE_BASE.md`.
