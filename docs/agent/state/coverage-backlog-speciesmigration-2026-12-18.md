SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backlog speciesMigration coverage (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

`src/domain/speciesMigration.ts` is the next unlisted backlog file of
`docs/plans/workorder-coverage-repo-sweep-3.yaml`. Measured on a fresh `origin/main` (`87688fa49`)
before any new test, it had 28 dark statements, 1 dark function and 66 dark branch arms on the
domain suite. The new proof file `src/domain/__tests__/speciesMigrationBacklog.test.ts` has 12 tests
and brings every function and line to 100%, with 320 of 323 statements and 299 of 307 branch arms
covered. Three defensive statements and eight branch arms stay dark and are recorded with their
reasons in `docs/agent/rules/COVERAGE.md`. No production code changed.

**Changed (tests and docs only, no source change):**

- The module under test is never mocked. The switches sit at its public inputs: real snapshots with
  sparse optional collections, a third species whose rows must stay untouched, shared and duplicate
  cages, split shows, blank parent ids, blank pen labels, a blank species and a two-animal pedigree
  cycle.
- The new suite covers unknown and duplicate family selections, a shared child and a selected
  parent, a pedigree cycle, a recognised alias that creates a preset profile, unaffected rows of
  every collection, solo cage moves, duplicate target cages in full-species and shared-cage moves,
  blank pen labels, breedings with a blank parent, tasks and logs linked only through a moved
  breeding, litter allocations, shows split by remaining results and by remaining animals, absent
  optional collections, and a moved animal with no species.
- The three dark statements and eight dark arms that stay are unreachable guards: the two queue
  lookups whose queues only hold known ids, the moved-animal lookup over the same snapshot, the
  co-parent check whose parents are already visited, the descendant check whose direct ids are
  already visited, and the `?? []` fallbacks for the required `animalPhotos`, `feedBatches` and
  `feedAllocations` snapshot fields.

**Measured pair:** `npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/speciesMigration.ts --coverage.reportOnFailure=true`

- Before (249 files, 2,379 tests): statements 91.33 (295/323), branches 78.50 (241/307), functions
  97.95 (48/49), lines 92.97 (278/299).
- After (250 files, 2,391 tests): statements 99.07 (320/323), branches 97.39 (299/307), functions
  100.00 (49/49), lines 100.00 (299/299).

**Stays dark:** statements 143, 161 and 359; branch arms at lines 129, 143, 161, 165, 359, 372, 588
and 599; all are recorded in `docs/agent/rules/COVERAGE.md` under the backlog speciesMigration
residual arms.

## PART 2 — FOR AI / DEVELOPERS

- **Backlog item:** unlisted backlog file `src/domain/speciesMigration.ts` of
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`. This run leaves the work-order rows and claims
  alone, as the request says; no work-order row was marked.
- **Test file:** `src/domain/__tests__/speciesMigrationBacklog.test.ts` (12 tests). No mock of
  `speciesMigration.ts`; the tests use real snapshots and public calls.
- **COVERAGE.md:** residual-arms section added before the backlog photoHydration section; no other
  row touched.
- **Landing:** through the Merge Train; see the wire entry for the queue branch and landing check.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
