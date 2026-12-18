SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage weak spots — 2026-12-17

## PART 1 — FOR HUMANS

Kim asked for the weakest measured coverage files in `src/app`, `src/components`, `src/utils` and the
near-floor hooks layer to become a work order, then for all top rows to be turned into behaviour
tests. This chat measured fresh main `c280b0bcc`, wrote and claimed
`docs/plans/workorder-coverage-weak-spots.yaml` (14 rows; added in `75bc2086e`, removed in
`30f43a7bc` when the work order completed), released the claim at the end, implemented
rows 1-7 (`COVERAGE-WEAK-APP-1` through `APP-4` and `UTILS-1` through `UTILS-3`), then resumed from
main `dffb6a12c` for rows 8-14 (`COVERAGE-WEAK-COMPONENTS-1..5`, `HOOKS-1..2`). No coverage floor was
lowered, coverage stays nonblocking, and no production behaviour changed. All 14 rows are now done.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `freebuff/613e74ac2db9de55a52f519f`, plan `workorder-coverage-weak-spots` (`docs/plans/workorder-coverage-weak-spots.yaml`, added in `75bc2086e` and removed in `30f43a7bc` when the work order completed; claim `c613e74`, released on completion).
- **Done:** measured main `c280b0bcc` with `npm run verify:coverage`; wrote and claimed the 14-row work order; implemented rows 1-7 and later rows 8-14 as behaviour tests, recorded before/after numbers, regenerated plan summary and generated docs. Full `npm run verify:coverage` PASS after rows 1-7: statements 93.97, branches 83.52, functions 91.85, lines 95.35 (8,420 tests passed). After rows 8-14: statements 94.16, branches 83.71, functions 91.99, lines 95.54 (8,475 tests passed).
- **Rows 8-14 after numbers (statements/branches/functions/lines):** PrintPreviewModal 93.09/78.05/96.15/94.76; AnimalEditorModal 89.34/85.05/84.15/90.69; CalendarImportModal 90.04/78.8/85.5/93.83; BreedPicker 86.28/84.28/91.17/88.27; StorageStressPage 82.66/65.77/78.2/89.03; snapshotWritePatch 100.0/86.11/100.0/100.0; useSpeciesDataActions 97.9/80.74/97.59/98.03.
- **In flight:** none. Rows 8-14 have landed on `main` (`30f43a7bc` in merge `4ffb13d97`); no landing is in flight.
- **Waits on whom:** nothing from Kim; the work order is complete and the claim is released.
- **Files touched:** work order + claim + this page; rows 1-7 test files added in `75bc2086e`: new `src/app/__tests__/animalCsvConfigArms.test.ts`, `pedigreeAppWiringRefusals.test.ts`, `pedigreePdfActions.test.ts`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `src/utils/__tests__/lazyRoute.test.ts`, `lazyRouteBoundary.render.test.tsx`, `lazyRouteStaleShell.test.tsx`, `staleShell.test.ts`, `webFileActionsBranches.test.ts`; also changed `docs/README.md`, `docs/agent/team/wire/INDEX.md`; new `src/components/__tests__/printPreviewModalRefusals.render.test.tsx`, `animalEditorModalRefusals.render.test.tsx`, `calendarImportModalArms.render.test.tsx`, `breedPickerArms.render.test.tsx`, `storageStressPage.refusals.test.tsx`, `src/hooks/__tests__/snapshotWritePatchArms.test.ts`; extended `src/hooks/__tests__/speciesDataActionsResiduals.test.ts`; generated `src/app/adminPlanRunSummary.ts`, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, wire entry.
- **Next exact step:** none; the commit and landing already happened, and there is no next step to confirm, commit or land.
