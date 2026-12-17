SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S1b WebSqliteAdapter internals harness (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Row S1b of `workorder-coverage-repo-sweep-3` needed a harness for the rest of
`src/storage/webSqliteAdapter.ts`: failing helpers, wiped-storage recovery, a falling device tier, the
salvage stream and the paginated pedigree read. The harness file
`src/storage/__tests__/webSqliteAdapterInternals.test.ts` had already landed with 16 tests in
`4c696a4d7` without the plan row being marked. This run kept all 16, added 7 more, and closed the row
as `[DONE]` with a fresh measured pair.

**Changed (tests and docs only, no source change):**

- Added switches at the module's edges (`../databaseStore` read and open failure, `../opfsStorage`
  rescue-dump call count) and kept every other edge switch from the landed file.
- Added tests that reach the remaining reachable dark statements in the row's four clusters: the
  database read rejection that falls back to the JSON mirror (286), `openDatabaseStore` rejection that
  still opens the saved SQLite bytes (526), a real VersionError thrown during schema migration that
  reaches the rescue dump and survives its refusal (662), the catch's ephemeral rebuild after a
  blocked read (670-672), an older-schema copy another tab saved that is migrated before the keeper
  reads its animal (292), `releaseDuplicateMirror` keeping the primary image (1275), and the
  paginated pedigree read that lands the 512-record cap inside a page because a missing root starts
  the first chunk (1042).
- Every test asserts the keeper-facing answer: the herd loads, the empty shell pauses with a
  corruption note, the save holds, or the read returns the expected animals.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/webSqliteAdapter.ts`

- Before (current tree without `webSqliteAdapterInternals.test.ts`, 117 files, 1,168 tests):
  statements 95.26 (643/675), branches 84.16 (388/461), functions 82.89 (63/76).
- After (118 files, 1,191 tests): statements 99.26 (670/675), branches 86.77 (400/461), functions
  94.74 (72/76).

**Stays dark, with the reason:** 351 (`findRecoveredBackupSnapshot`'s ephemeral/no-IDB guard; its
call sites already exclude both states); 892 (`queryObjects` guard; its one call is after
`replaceSnapshotLocked`'s early return); 901 (the salvage generator's no-db guard, already recorded as
unreachable at old line 889 in `docs/agent/rules/COVERAGE.md`); 1029 (empty-frontier break; the
frontier only holds unvisited ids); 910 (`safeParseJson`'s empty-input guard, left as backlog because
current mappers coerce with `||` before calling).

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/webSqliteAdapter.ts#internals`
  `M2 S1b`, now `[DONE]` with the pair and the five remaining dark lines. The seven other split rows
  stay `[TODO]` on purpose.
- **Test file:** `src/storage/__tests__/webSqliteAdapterInternals.test.ts`, 23 tests (16 landed in
  `4c696a4d7`, 7 added here). No mock of `webSqliteAdapter.ts` itself; fakes only at the edges named
  in the file header.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
