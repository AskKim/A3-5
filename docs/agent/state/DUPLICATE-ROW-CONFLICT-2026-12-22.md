SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Duplicate-row conflict — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `DUPLICATE-ROW-CONFLICT-1` (Kim's silent-merge call, 2026-12-22) — two rows for one animal fold without asking only when their real facts agree.
**Base:** fresh `AskKim/A3-5` `origin/main` `34fbd9606`.
**Branch:** `freebuff/e94068b7902311c0b27aa7cc`.
**Build walked:** keeper build (base `/`), final `npm run build` PASS, PWA precache 125 entries / 4640.75 KiB of the unchanged 4643 KiB ceiling; `npm run verify:bundle-budget` PASS in both directions (keeper base `/` 125 entries / 4643 KiB of the unchanged 4643 KiB ceiling; dev preview base `/A3-5/` 132 entries / 4961 KiB of the unchanged 4961 KiB ceiling). Chromium through Playwright, fresh browser context per width, console errors 0. The walk ran on commit `ff4c9cb7e` before merge `174aad37b`.
**Outcome:** a differing real fact now shows both values in the review and the keeper chooses, in one file and across two files of one drop. Identical rows and rows differing only in a flag fold quietly with today's warning. A new row against the herd with no real-fact contradiction still merges silently.

## PART 1 — FOR HUMANS

### The rule now

A second row for an animal that the import already holds folds without asking only when these real facts agree: **breed, variety or colour, sex when both are known, birth date when both are known, weight when both are set and more than 5 g apart, registration number, and name or tattoo when both are set and different**. Archived state, herd status, `needsAttention`, `culled` and other flags never block a fold.

- **Quiet fold (facts agree or one side blank):** blanks fill as before, and the keeper sees today's sentence `1 duplicate row was dropped for ear tag <tag>.` Two identical rows and two rows differing only in a flag take this path.
- **Blocked fold (a real fact differs):** the animal stays one record and the review shows the existing herd-conflict card with both values. The keeper picks `CURRENT IN APP` or `INCOMING IMPORT` (or `All Incoming` / `Use All Incoming`); pressing `Merge 1 Animal (1 Conflict Choices Applied) Into This App` saves the chosen value. No `duplicate row was dropped` sentence is shown for this row.

### Both fold paths

| Fold path | Where | What it did today | What it does now |
| --- | --- | --- | --- |
| Second row of the same import (one file, or two files of one drop read together) | `resolveOrInsertAnimal` in `src/domain/importers/pedigreeImportEngine.ts` (`isSameAnimalSighting` and the tag-hit fold) | Folded on name + notes + birth date only, filling blanks and keeping the first value for breed, variety, sex, weight and registration number; a different birth date was treated as two animals. | Name or notes differing still keeps two animals with today's tag-collision sentence. A difference in any blocking fact records one row-fold conflict (`rowFold: true`) with the first row as `existingAnimal` and the second as `incomingAnimal`, shows the existing conflict card, and leaves the first value until the keeper chooses. A flag, archived state, status or blank still folds quietly. |
| Same animal arriving in both previews merged by `mergePedigreeImportPreviews` | `mergeSameAnimal` in `src/domain/importers/pedigreeImportEngine.ts` | Kept the first value whenever both records set one; a differing breed disappeared. | Compares the two records' blocking facts before `mergeSameAnimal` runs. A differing fact adds one row-fold conflict to the merged preview; `mergeSameAnimal` still fills blanks and keeps the first value until the keeper chooses. |

At commit time `resolveAnimalsWithConflictChoices` in `src/domain/importers/conflictResolver.ts` applies an `incoming` choice for that row-fold conflict from the second record, before the normal herd merge. `useBackupFileTransfers.ts` now passes `preview.conflicts` to that call so both herd conflicts and row-fold conflicts use the same selection keys.

### Review words

No new review wording was added. Conflicting rows reuse the existing herd-conflict card and its words: heading `Preexisting Animal Contradictions Detected (1 animal · 1 field)`, field label `Breed`, buttons `CURRENT IN APP` / `INCOMING IMPORT` with the two values, helper buttons `Keep All Current`, `Use All Incoming`, `All Current`, `All Incoming`, and the commit button `Merge 1 Animal (1 Conflict Choices Applied) Into This App`. Quiet folds keep `1 duplicate row was dropped for ear tag <tag>.` The existing import receipt still says `Repeat row joined to an animal: 1.`

### What the walk proved at 390 × 844 and 1280 × 900

Inputs were small CSVs staged in the real Import/Export → 2B `Spreadsheet or backup file` panel on a fresh workspace with the sample herd; the sample Rabbit herd was replaced on the first merge as the app already does.

| Case | What was seen |
| --- | --- |
| One file, two rows, same name `Breed Choice` and tag `BC-1`, breed New Zealand then Californian | Review showed **1 animal** and `Preexisting Animal Contradictions Detected (1 animal · 1 field)`, `Rabbit · Matched by Tag / Tattoo · 1 conflict`, `Breed` with `CURRENT IN APP` `New Zealand` and `INCOMING IMPORT` `Californian`. Button read `Merge 1 Animal (1 Conflict Choices Applied) Into This App`. Clicked `Incoming Import`, merged; Herd search `BC-1` showed one row `Breed Choice · BC-1 · Doe · Californian · Active`. No `duplicate row was dropped` sentence. |
| Two files of one drop (`two-a.csv`, `two-b.csv`), same name `Two File` and tag `TF-1`, same breed pair | Same conflict card and button (`1 animal · 1 field`), one row after merge; Herd search `TF-1` showed `Two File · TF-1 · Doe · Californian · Active`. |
| Two identical rows (`Same Row`, `SR-1`, New Zealand twice) | Review showed **1 animal**, `1 duplicate row was dropped for ear tag SR-1.`, no conflict card, merge button `Merge 1 Animal Into This App`; Herd search `SR-1` showed `Same Row · SR-1 · Doe · New Zealand · Active`. |
| Two rows differing only in a flag (`Flag Row`, `FR-1`, `Archived` no then yes) | Review showed **1 animal**, `1 duplicate row was dropped for ear tag FR-1.`, no conflict card, merge button `Merge 1 Animal Into This App`; Herd search `FR-1` showed `Flag Row · FR-1 · Doe · New Zealand · Active`. |

At both widths `scrollWidth - innerWidth` was 0 and console errors were 0.

### Screenshots

All files are in `docs/agent/state/` with `-390` and `-1280` suffixes.

| Screenshot | What it proves |
| --- | --- |
| `duplicate-row-conflict-01-one-file-review-390.webp`, `-1280.webp` | One file with two rows on `BC-1`: conflict card shows Breed `New Zealand` vs `Californian`, the merge button names 1 conflict choice. |
| `duplicate-row-conflict-02-one-file-herd-390.webp`, `-1280.webp` | After choosing Incoming, Herd search `BC-1` shows `Doe · Californian · Active`. |
| `duplicate-row-conflict-03-two-file-review-390.webp`, `-1280.webp` | Two files of one drop, `TF-1`: same conflict card and values. |
| `duplicate-row-conflict-04-two-file-herd-390.webp`, `-1280.webp` | After choosing Incoming, Herd search `TF-1` shows `Doe · Californian · Active`. |
| `duplicate-row-conflict-05-identical-review-390.webp`, `-1280.webp` | Identical rows: 1 animal, `1 duplicate row was dropped for ear tag SR-1.`, no conflict card. |
| `duplicate-row-conflict-06-identical-herd-390.webp`, `-1280.webp` | Identical rows: one Herd row `Same Row · SR-1 · Doe · New Zealand · Active`. |
| `duplicate-row-conflict-07-flag-review-390.webp`, `-1280.webp` | Flag-only difference: 1 animal, `1 duplicate row was dropped for ear tag FR-1.`, no conflict card. |
| `duplicate-row-conflict-08-flag-herd-390.webp`, `-1280.webp` | Flag-only difference: one Herd row `Flag Row · FR-1 · Doe · New Zealand · Active`. |

### Scope notes

- No new panel, no backup door change, no gate, cap, ceiling or deploy file changed; no ceiling was raised.
- The herd door (`buildAnimalContradictions`) is unchanged: a row against a saved herd animal still reports `status` and `archived` differences because existing tests pin that behaviour, so per the work order's out-of-scope line that door was left as is.
- Rows on one tag with a different name or notes still stay two animals with today's sentence `Two animals have the ear tag <tag>, so both were kept — check which one you meant.` Existing tests pin that rule.

## PART 2 — FOR AI / DEVELOPERS

### What changed, with file and line

- `src/domain/importers/pedigreeImportEngine.ts`
  - Line 44 and 47: imports `buildAnimalContradictions` and `rowFoldConflict` from `conflictResolver`.
  - Line 468: `foldConflicts` map in the import state (exposed at line 835, read by the preview builder at line 912).
  - Lines 587–594: `isSameAnimalSighting` keeps name and notes as the two-animals test; birth date moved to the blocking-fact comparison.
  - Lines 623–652: the fold branch passes the row's meta facts to `buildAnimalContradictions(existing, meta, options, true)` (the `rowFold` flag treats a case-only name difference as the same name and skips every non-fact check, so flags, archived state, status, notes and parent links never block a fold); when a contradiction exists it records one `rowFold` conflict per animal from the row's meta values without the dropped warning, counts the folded row in `duplicateRowCount`, and keeps the quiet fold and its warning when no fact differs.
  - Line 1017: `buildPedigreeImportPreview` adds row-fold conflicts to `conflicts`, one card per animal id.
  - Lines 1091–1185: `mergePedigreeImportPreviews` takes an optional comparison context (1094–1108), compares the two files' blocking facts before `mergeSameAnimal` (1146–1156), and adds the row-fold conflict to the merged preview (1174–1178).
- `src/domain/importers/conflictResolver.ts`
  - Line 83: `AnimalImportConflict.rowFold?: boolean`.
  - Lines 236–245 and 283: `buildAnimalContradictions` takes an optional `rowFold` flag (default false, so the herd rule and wording are unchanged); when true the name check is case-insensitive (line 283) and the status, archived, grand champion, genotype, rufus, cage, breeder, owner, sire, dam and notes checks are skipped (lines 289–313 and 357–420).
  - Lines 429–449: `rowFoldConflict` (used by `mergePedigreeImportPreviews`) returns a row-fold `AnimalImportConflict` from `buildAnimalContradictions(..., true)` for an incoming record holding only the blocking facts, or null when every real fact agrees.
  - Lines 474–478 and 511–520: `resolveAnimalsWithConflictChoices` takes an optional `previewConflicts` list (default empty) and copies the second record's value for each `incoming` choice on a `rowFold` conflict before the herd merge.
- `src/hooks/workspaceStore/useBackupFileTransfers.ts`
  - Lines 228–236: passes `preview.conflicts` to `resolveAnimalsWithConflictChoices`.
- Tests:
  - `src/domain/__tests__/universalPedigreeImporterFlows.test.ts`: added one-file breed conflict (values, choice, saved value), flag-only quiet fold with today's warning, and the same rows across two files of one drop (11 to 12 tests in the file).
  - `src/domain/__tests__/pedigreeImportEngineRefusals.test.ts`: added the `mergePedigreeImportPreviews` conflict choice test (8 to 9 tests in the file).
  - Existing duplicate-row warning and fold tests (`messyImportFixtures`, `duplicateTagCsvRoundTrip`, `importMessyFiles`, `domainImporterResiduals`, `domainImporterBacklogResiduals`) were kept and pass unchanged.

### Checks

- Focused tests: `npx vitest run` over the 8 importer/conflict suites — 8 files, 136 tests PASS (PASS 136/136).
- `npx tsc --noEmit` PASS.
- `npm run verify:gates` PASS.
- `npm run build` PASS (keeper base `/` precache 125 entries / 4640.75 KiB of the unchanged 4643 KiB ceiling).
- `npm run verify:bundle-budget` PASS (both directions; keeper base `/` 125 entries / 4643 KiB ceiling, dev preview base `/A3-5/` 132 entries / 4961 KiB ceiling; no ceiling raised).
- `npm run verify:landing-tree` PASS.
- Walk: 390 × 844 and 1280 × 900, console errors 0, overflowX 0.

### Plan state

- `AskKim/staging` `plans/workorder-duplicate-row-conflict.yaml` is closed into `plans/completed/workorder-duplicate-row-conflict.yaml` in the run that lands this work, with the landed commit recorded there.
- The plan's out_of_scope rules were followed: no new panel, no backup door change, no gate, cap, ceiling or deploy file change, and the herd conflict door left as is where tests pin status/archived as conflicts.
