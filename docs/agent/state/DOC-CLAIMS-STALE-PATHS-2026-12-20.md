SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — stale doc claims fixed (2026-12-20)

**Last-Edited Timestamp:** 2026-12-20
**Job:** DOC-CLAIMS-STALE-PATHS-1, this page's own work on 2026-12-20: clear the stale path claims `check:doc-claims` found on fresh `main`.
**Base:** fresh `origin/main` `d63e56399` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

`npm run check:doc-claims` reported **29 stale path claims** before this change:

| Page | Claims before | What happened |
| --- | ---: | --- |
| `docs/agent/rules/COVERAGE.md` | 3 | Named the PWA install button component and its dialog test, removed in commit `9a64d3a1a`. |
| `docs/agent/findings/CODE_REVIEW_R3_HOOKS_2026-12-20.md` | 3 | Named the three hooks test files removed in commit `3e8084da3`. |
| `docs/agent/findings/CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md` | 23 | Named the 23 screen test files removed in commit `524e1a19f`. |

After the change: **0 claims**, `check:doc-claims` passes.

**Rule used.** No review page was deleted and the check was not weakened. A dead path in proof of
landed work was replaced with plain words and the commit that removed the file. The COVERAGE row is
kept as the record of the 2026-12-03 measurement with the file named as deleted. The R3 list and the
R4 bullet list now name their deletion commits; the R4 Done table already kept each file's
protection target.

## PART 2 — FOR AI / DEVELOPERS

**Counts.** Claim count before: 29 (3 + 3 + 23). Claim count after: 0. Check command:
`npm run check:doc-claims` in `AskKim/A3-5` on `d63e56399` plus these doc edits.

**Files changed.** `docs/agent/rules/COVERAGE.md`,
`docs/agent/findings/CODE_REVIEW_R3_HOOKS_2026-12-20.md`,
`docs/agent/findings/CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md`, this state page, and the two
README index rows. No file under `src/`, `scripts/` or `.github/workflows/` changed; no gate,
ceiling, budget or master prompt changed.

**Checks.**

- `npm run check:doc-claims` on `4a1348227`: PASS — 0 claims, every claim backed.
- `npm run audit:docs -- --check`: PASS.
- `npm run verify:agent-doc-links`: PASS.
- `git diff --check`: clean.
