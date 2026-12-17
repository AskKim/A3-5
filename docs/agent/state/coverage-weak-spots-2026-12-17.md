SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage weak spots — 2026-12-17

## PART 1 — FOR HUMANS

Kim asked for the weakest measured coverage files in `src/app`, `src/components`, `src/utils` and the
near-floor hooks layer to become a work order, then for as many top rows as fit to be turned into
behaviour tests. This chat measured fresh main `c280b0bcc`, wrote and claimed
`docs/plans/workorder-coverage-weak-spots.yaml` (14 rows), released the claim at the end, and implemented rows 1-7:
`COVERAGE-WEAK-APP-1` through `APP-4` and `UTILS-1` through `UTILS-3`. No coverage floor was lowered,
coverage stays nonblocking, and no production behaviour changed. The remaining seven rows
(`COMPONENTS-1..5`, `HOOKS-1..2`) are open in the work order for the next chat.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `freebuff/613e74ac2db9de55a52f519f`, plan `workorder-coverage-weak-spots` (claim `c613e74`, released on completion so rows 8-14 are free to claim).
- **Done:** measured main `c280b0bcc` with `npm run verify:coverage`; wrote and claimed the 14-row work order; implemented rows 1-7 as behaviour tests, recorded before/after numbers, regenerated plan summary and generated docs; full `npm run verify:coverage` PASS after rows 1-7: statements 93.97, branches 83.52, functions 91.85, lines 95.35 (8,420 tests passed).
- **In flight:** landing this branch through the Merge Train (`npm run land`).
- **Waits on whom:** nothing from Kim for rows 1-7; rows 8-14 are open and free for the next chat (claim the plan again).
- **Files touched:** work order + claim + this page; new `src/app/__tests__/pedigreeAppWiringRefusals.test.ts` and `src/app/__tests__/animalCsvConfigArms.test.ts`; extended app/utils test files for PDF actions, incoming file, web file actions, stale shell and lazy route; generated `src/app/adminPlanRunSummary.ts`, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, wire entry.
- **Next exact step:** confirm `npm run verify:gates` and full `npm run verify:coverage` green, commit, then `npm run land`; next open row is `COVERAGE-WEAK-COMPONENTS-1` (`src/components/PrintPreviewModal.tsx`).
