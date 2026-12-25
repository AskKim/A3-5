SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# BIG-FUNCTION-SPLITS — state page — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Branch:** `spaghetti/big-function-splits-2026-12-24` from fresh `origin/main` `7d92accb5`, `packages/engine` at `b0d65fc8`
**Job:** study only. Pick eight functions from the spaghetti audit, read each whole with helpers and callers, give a verdict, and write a move plan. No source file changed.

## PART 1 — FOR HUMANS

The job brief says the audit counts 37 functions at 300 lines or more. On fresh `origin/main`
`7d92accb5`, `npx tsx scripts/count-long-functions.ts --threshold=299` reports **117** function
bodies over 299 lines (22 in `.ts`, 95 in `.tsx`). The study picked the top eight by body length
and checked caller count as the second factor.

| # | Function | Lines | Verdict |
| --- | --- | --- | --- |
| 1 | `AnimalEditorModal` | 1,792 | Split helps — 3 sibling extracts, +2.4 KB source |
| 2 | `GrowthAndSurvivalLab` | 1,738 | Split helps — 5 sibling extracts, +2 to +4 KiB source |
| 3 | `HerdScreen` | 1,714 | Stays — already a composition shell |
| 4 | `App` | 1,512 | Stays — one honest sequence, boot-entry locked |
| 5 | `useWorkspaceStore` | 1,459 | Stays — closed 40-slice split, boundary tests |
| 6 | `BenchScreen` | 1,347 | Stays — one honest sequence, shared state |
| 7 | `HomeSpeciesScreen` | 1,320 | Split helps — 3 sibling extracts, +1.5 to +3 KiB source |
| 8 | `SpeciesEditorModal` | 1,296 | Split helps — 2 sibling extracts, +1.5 KB source |

The full plan, caller counts, section maps and step-by-step moves are in
`docs/agent/findings/BIG-FUNCTION-SPLITS-2026-12-24.md`. No source file was edited, no budget
number was changed, and no protected file was touched.

## PART 2 — FOR AI / DEVELOPERS

- **Finding:** `docs/agent/findings/BIG-FUNCTION-SPLITS-2026-12-24.md`.
- **Measure:** `npx tsx scripts/count-long-functions.ts --threshold=299` → 117 bodies over 299 lines (22 `.ts`, 95 `.tsx`) across 708 files; top eight by length used.
- **Count check:** brief says 37; the audit row and the counter both report 117 on this base.
- **Caller counts:** production only, outside tests and docs; tests named in the finding table.
- **Verdicts:** split helps — `AnimalEditorModal`, `GrowthAndSurvivalLab`, `HomeSpeciesScreen`, `SpeciesEditorModal`; stays — `HerdScreen`, `App`, `useWorkspaceStore`, `BenchScreen`.
- **No source change:** docs only (finding, state page, README index rows, `chats` wire entry).
- **Gates:** docs-only run, `npm run verify:gates` locally.
