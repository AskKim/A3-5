SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: the four open CSV import defects

**Last-Edited:** 2026-12-14

## PART 1 — FOR HUMANS

This page holds the state of one job: fixing the four CSV import defects that
`docs/agent/findings/CSV_IMPORT_EDGE_CASES.md` wrote down as "found, not fixed". Kim has ruled on
all four, so nothing here waits on a decision.

A stranger can pick this up. The six things a state page holds are below.

## PART 2 — FOR AI / DEVELOPERS

### The chat and the plan

- Chat `6b83931fa38d34be2e0a4dc3`, branch `freebuff/6b83931fa38d34be2e0a4dc3`, dev copy
  `AskKim/A3-5`. The live repo `AskKim/Pedigree` is not touched.
- No plan file in `docs/plans/` owns this job, so no claim is taken. The findings page is the
  work order.

### What is done

- The rulings are read from the brief and restated as checks: IMP-622 (one empty file must not
  refuse the drop), IMP-623 (a row that names nobody is counted), IMP-624 (a long row is refused,
  not shifted), IMP-625 (a tag-only row gets a name).
- The failing checks are written first, in
  `src/domain/__tests__/csvImportMessyFiles.test.ts` (IMP-622, 623, 624, with the walk R8 fixture)
  and `src/app/__tests__/csvRealKeeperFiles.test.ts` (IMP-625).

### What is in flight

- The four fixes in `src/engine/codecs/archiveAndCsvUtils.ts`,
  `src/domain/importers/csvPedigreeImporter.ts` and `src/app/animalCsvConfig.ts`, then the roll-up
  in `docs/agent/findings/CSV_IMPORT_EDGE_CASES.md`.

### What waits on whom

- Nothing. Kim has ruled on all four. Landing goes through the merge train by `npm run land`.

### Files touched

- `src/engine/codecs/archiveAndCsvUtils.ts`
- `src/domain/importers/csvPedigreeImporter.ts`
- `src/app/animalCsvConfig.ts`
- `src/domain/__tests__/csvImportMessyFiles.test.ts`
- `src/app/__tests__/csvRealKeeperFiles.test.ts`
- `docs/agent/findings/CSV_IMPORT_EDGE_CASES.md`
- `docs/agent/state/fix-csv-import-four-defects.md` (this page)

### The next exact step

Run `npx vitest run src/domain/__tests__/csvImportMessyFiles.test.ts
src/app/__tests__/csvRealKeeperFiles.test.ts`, then `npx tsc --noEmit`, then `npm run verify:gates`,
then `npm run land`.
