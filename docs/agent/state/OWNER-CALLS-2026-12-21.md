SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Owner calls that hold the most rows (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `AskKim/A3-5` `origin/main` `00c570de6`.
**Purpose:** three owner calls. Kim answered these on 2026-12-21 at 19:16 Central. Each section records her answer and the work that landed it; `plans/decisions-owner-calls-2026-12-21.md` in `AskKim/staging` holds her words.

## PART 1 — FOR HUMANS

### 1. Repeat imports: duplicate-skip matching (`ICS-RT-11`, `ICS-RT-12`)

**Choice:** Repeat imports skip a row when it matches an existing record by same species, same sire and dam (name or ID) and same bred date, and own-CSV animals may match by exact name even when that name repeats and tattoo and birth date are blank.

**What a real keeper sees either way:** Today the code skips a duplicate only inside one import. It builds a key from species, sire and dam ID or name, and bred date, then writes each confirmed row without checking breedings already saved. An own-CSV row matches an existing animal only by exact ID, registration number, tag or tattoo, exact name plus birth date, or a single unique name; when a name repeats or the needed fields are blank, the row is added as a new animal. If Kim picks this rule, a second import leaves out breedings already logged and animals already in the herd, including repeated names, but two different animals with the same name and no tattoo or birth date can be treated as one and the second is not added. If she keeps today's rule or makes it stricter, the herd avoids wrong name-only matches, but repeat imports keep adding duplicate animals and breedings for the keeper to delete.

**What breaks or waits until she picks:** `ICS-RT-11` and `ICS-RT-12` wait, with the duplicate-skip part of `ICS-IMPORT-FIXES-1`. No cross-import skip, no repeated-name match and no guessed parent is built until she picks. Today a repeat import still adds duplicates.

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
