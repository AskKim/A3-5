SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backlog syncAndExports coverage (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

`src/domain/syncAndExports.ts` is the next unlisted backlog file of
`docs/plans/workorder-coverage-repo-sweep-3.yaml`. Measured on a fresh `origin/main` (`1efd5d6db`)
before any new test, it had 29 dark statements, 10 dark functions and 163 dark branch arms on the
domain suite. The new proof file `src/domain/__tests__/syncAndExportsBacklog.test.ts` has 8 tests and
brings every statement, function and line to 100%, with 423 of 426 branch arms covered. Three
defensive branch arms stay dark and are recorded with their reasons in
`docs/agent/rules/COVERAGE.md`. No production code changed.

**Changed (tests and docs only, no source change):**

- The module under test is never mocked. The switches sit at its public snapshot inputs: sparse
  snapshots whose optional collections are missing, snapshots with sample rows, and real calls to
  the merge, export, chunk, strip and filename functions.
- The new suite covers incoming photo addition, blob preservation when the newer copy has no blob,
  incoming blob adoption, empty/older photo timestamps, empty-timestamp animal keeps and settings
  fallback, sparse optional-collection merges, the non-empty local species curve, every
  matched-import receipt extra, filename defaults and all species reasons, sorting animals with
  missing species/names, missing-collection counts and payloads, both empty-section and
  closing-section chunk yields, sample stripping across every collection (including edited sample
  animals with cleared parents), and sparse plus animal-linked single-species exports.
- The three dark arms that stay are unreachable guards: a non-string species memo timestamp on a
  value already normalized to a string, a `'null'` fallback for a `JSON.stringify` of a snapshot
  record, and a zero-length buffer check just after appending `}`.

**Measured pair:** `npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/syncAndExports.ts --coverage.reportOnFailure=true`

- Before (248 files, 2,371 tests): statements 91.21 (301/330), branches 61.73 (263/426), functions
  85.29 (58/68), lines 93.47 (272/291).
- After (249 files, 2,379 tests): statements 100.00 (330/330), branches 99.29 (423/426), functions
  100.00 (68/68), lines 100.00 (291/291).

**Stays dark:** branch arms at lines 191, 829 and 846; all are recorded in
`docs/agent/rules/COVERAGE.md` under the backlog syncAndExports residual arms.

## PART 2 — FOR AI / DEVELOPERS

- **Backlog item:** unlisted backlog file `src/domain/syncAndExports.ts` of
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`. This run leaves the work-order rows and claims
  alone, as the request says; no work-order row was marked.
- **Test file:** `src/domain/__tests__/syncAndExportsBacklog.test.ts` (8 tests). No mock of
  `syncAndExports.ts`; the tests use real snapshots and public calls.
- **COVERAGE.md:** residual-arms section added before the backlog photoHydration section; no other
  row touched.
- **Landing:** through the Merge Train; see the wire entry for the queue branch and landing check.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
