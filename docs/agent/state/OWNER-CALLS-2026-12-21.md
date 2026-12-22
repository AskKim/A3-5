SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Owner calls that hold the most rows (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `AskKim/A3-5` `origin/main` `00c570de6`.
**Purpose:** three owner calls. Kim answered these on 2026-12-21 at 19:16 Central. Each section records her answer and the work that landed it; `plans/decisions-owner-calls-2026-12-21.md` in `AskKim/staging` holds her words.

## PART 1 — FOR HUMANS

### 1. Repeat imports: duplicate-skip matching (`ICS-RT-11`, `ICS-RT-12`)

**Decision (Kim, 2026-12-21 19:16 Central):** repeat imports keep the keeper in the decision. No silent skip of a row on a repeat name. In the review step each likely match gets a choice for that row: skip it, or import it as a new animal. That choice starts on Skip, and the line says why the app thinks it is a match (same name, plus tattoo and birth date where they agree). A keeper who picks import gets a second animal with its own id. No row is merged on a repeated name alone. The out-of-window and unknown-animal calendar review lists stay as they are.

**What landed:** `OWNER-CALLS-ANSWERED-1` K3 replaced the silent name merge and repeat-import blind spot. Own-CSV and spreadsheet rows that match by name (name only, name plus birth date, or the name-derived deterministic id for a row with no tag or registration) no longer merge. `resolveOrInsertAnimal` in `src/domain/importers/pedigreeImportEngine.ts` records a likely match and gives the row a new id that does not collide with the herd or this import; `ImportReviewSection.tsx` shows each likely match with a reason line and a per-row Skip (start choice) / Import as a new animal radio; skipped rows leave the preview counts and commit until the keeper chooses Import. Calendar rows whose species, sire and dam (id or normalised name) and bred date match a saved breeding start on Skip and show a line; the keeper can pick Use an animal in the herd or Create the animals the title names to import it again. `findExistingBreeding` lives in `src/domain/calendarImportApply.ts`. Tag/tattoo, registration number and exact ID matches still merge as before; same-import duplicate pairing and duplicate tag rules are unchanged. The `decision-repeat-import-duplicate-skip` row left the owner queue. New keeper words are in the review lines and calendar line; Bea's wording read is open. See `REPEAT-IMPORT-CHOICE-2026-12-21.md`.

**Wait:** none for K3; the row is closed. Bea's read of the new keeper-visible words is open.

### 2. CSV conflict default (`CSV-IMPORT-CLICKS-1`)

**Decision (Kim, 2026-12-21 19:16 Central):** "The one that is in our database is the start." The current herd value starts every conflicting field, before the keeper changes any choice. Weight is included. Notes keep combining as they do today. The archived flag keeps its current default. The review screen still shows Current, Incoming and Combine for each field and All Current / All Incoming for each animal.

**What landed:** `OWNER-CALLS-ANSWERED-1` K1 changed the weight contradiction default and the missing-choice fallback in `src/domain/importers/conflictResolver.ts` from `incoming` to `existing`. A conflicting CSV weight now starts on the current herd value; the keeper can still pick Incoming. Notes, the archived flag and every other field keep their defaults. The `decision-csv-conflict-default` row left the owner queue. No keeper-visible words changed. See `CSV-CONFLICT-DEFAULT-2026-12-21.md`.

**Wait:** none for K1; the row is closed.

### 3. Pedigree card text at 390 px (`PEDIGREE-CARD-TEXT-1`)

**Decision (Kim, 2026-12-21 19:16 Central):** no horizontal scroll on the Pedigree page at 390 px. Wrap long names and details in the current two-column cards, keep the two-column `ped-anc` grid, do not widen it, do not go one card per row, and leave the compact path and the 1280 px canvas alone.

**What landed:** `OWNER-CALLS-ANSWERED-1` K2 removed `truncate` from the non-compact `button.ped-name` and `div.ped-id` on the stacked phone card in `src/components/pedigree/PedigreeCanvas.tsx`; the 1280 px canvas and compact path keep their truncation. Fresh main `3454f19bf` already wrapped phone lines through the CSS rule landed at `60f45037f7`, so the measured 390 × 844 result is 0 cut lines on all 15 cards, 161 px ancestor cards, `scrollWidth === clientWidth` (380 px), and a two-column grid. Height against `PEDIGREE-CARD-TEXT-2026-12-21.md`: card total 1565.5 px versus 1230 px before wrapping, **+335.5 px** (14 ancestors +24 px each). The `decision-pedigree-card-text` row left the owner queue. No keeper-visible wording changed. See `PEDIGREE-WRAP-390-2026-12-21.md`.

**Wait:** none for K2; the row is closed. The 1280 px canvas was left unchanged, as Kim asked for this row.

## PART 2 — FOR AI / DEVELOPERS

**Source checked on fresh `origin/main` `00c570de6`:**

- Repeat imports: `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`, `seenPairings`, `CALENDAR_IMPORT_DUPLICATE_REASON`) dedupes only rows in one import, by species + sire ID/name + dam ID/name + bred date. `src/components/calendarImportWrite.ts` writes each confirmed row through `logBreedingWithCascade` with `dedupeCascadedTasks: true` only; it does not read existing `breedings`. Own-CSV rows go through `resolveOrInsertAnimal` in `src/domain/importers/pedigreeImportEngine.ts`, which falls back to `findPreexistingAnimalMatch` in `src/domain/importers/conflictResolver.ts` (exact ID, registration number, tag/tattoo, exact name + birth date, then unique name only if at least one side lacks a tag and dates do not conflict). A repeated name returns no match in that last step and the row becomes a new animal. Earlier round-trip measurement in `ICS-IMPORT-FIXES-2026-12-21.md`: 15 of 106 own-CSV rows matched; 35 names over 106 rows; `B478` appeared 24 times.
- CSV conflicts after K1: defaults in `src/domain/importers/conflictResolver.ts` and `resolveAnimalsWithConflictChoices` are notes `combine`, weight `existing` now (was `incoming`), archived `incoming` when the file says archived else `existing`, and all other listed fields `existing`. UI in `src/components/external-importer/ImportReviewSection.tsx` uses `item.defaultChoice` and shows per-field Current/Incoming/Combine and per-animal All Current/All Incoming. 2A hub text is `src/components/hub/HubImportsPanel.tsx` (Import Herd note and the Merge/Restore paragraph).
- Pedigree 390 after K2: `src/components/pedigree/PedigreeCanvas.tsx` uses the stacked phone grid `ped-anc grid-cols-2`; the non-compact stacked card adds `truncate` on `.ped-name` / `.ped-id` only when `!stacked`, so the 1280 canvas and compact path keep it. The phone wrap also has the `@media (max-width:40rem)` `.ped-t .ped-name/.ped-id` rule in `src/index.css` landed at `60f45037f7`. Measured counts and height costs are in `PEDIGREE-CARD-TEXT-2026-12-21.md` and `PEDIGREE-WRAP-390-2026-12-21.md`.
