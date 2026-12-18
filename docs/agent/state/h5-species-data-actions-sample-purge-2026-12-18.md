SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M3 H5 useSpeciesDataActions sample-data purge (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row H5 of `workorder-coverage-repo-sweep-3` named
`src/hooks/workspaceStore/useSpeciesDataActions.ts` at 97.9% statements, 77.4% branches and
97.5% functions, and asked for a sample-data purge that finds one species holding records and one
holding none. This run added two tests to the existing
`src/hooks/__tests__/speciesDataActions.test.ts` suite (now 31 tests) and closed the row as
`[DONE]` with a fresh measured pair. No source file changed.

**Changed (tests and docs only, no source change):**

- The purge test holds Rabbit sample rows and one Goat sample animal the keeper had edited
  (`updatedAt` is later than `createdAt`). `collectSampleSpeciesNames` lists both species, Rabbit
  is purged, the edited Goat animal is kept as the keeper's own record, and the Goat pass finds no
  removable rows and takes the loop's `continue` (line 616). The notice reports one species.
- The feed test switches the feed module on through the test-only
  `setSandboxModuleOverride('feed', 'active')` and finishes Getting Started in sample mode, which
  reaches both feed `flatMap` arms in `completeGettingStartedAction` (lines 720 and 723). The
  override is cleared after each test.
- Neither test mocks the module under test. The switches sit at the snapshot data and at the
  existing module-override helper.

**Measured pair:** `npx vitest run src/hooks/__tests__ --coverage --coverage.include=src/hooks/workspaceStore/useSpeciesDataActions.ts`

- Before (current tree without the two new tests; 110 files, 1,305 tests): statements 97.90
  (327/334), branches 79.26 (107/135), functions 97.59 (81/83).
- After (110 files, 1,307 tests): statements 98.80 (330/334), branches 81.48 (110/135), functions
  100.00 (83/83).

**Stays dark, with the reason:**

- 216-217 and 528-529, the two "no predefined sample dataset" notices: `buildSampleDataForSpecies`
  builds a bundle for any species name, custom ones included, so the bundle list never comes back
  empty. The row already sat in `docs/agent/rules/COVERAGE.md`; its line numbers were updated to
  the current tree.

The old `COVERAGE.md` row for the `continue` at old line 566 was deleted because the test above
made that line reachable.

No fake test was written for any dark line.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/hooks/workspaceStore/useSpeciesDataActions.ts`
  `M3 H5`, now `[DONE]` with the measured pair.
- **Test file:** `src/hooks/__tests__/speciesDataActions.test.ts` (31 tests, 2 added). No mock of
  `useSpeciesDataActions.ts` itself.
- **COVERAGE.md:** the unreachable row now reads lines 216-217 and 528-529 for the two "no
  predefined sample dataset" notices; the row for the `continue` in `removeAllSampleData` was
  removed because the edited-sample-animal path reaches it honestly.
- **Checks:** focused test file, `npx tsc --noEmit`, and `npm run verify:gates`.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, scorecard, deploy file,
  keep-off list, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
