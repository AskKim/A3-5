SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Owner calls that hold the most rows (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `AskKim/A3-5` `origin/main` `4886979f0`.
**Purpose:** three open owner calls. This page gives Kim the choice, what a keeper sees either way, and what waits. It makes no decision for her.

## PART 1 — FOR HUMANS

### 1. Repeat imports: duplicate-skip matching (`ICS-RT-11`, `ICS-RT-12`)

**Choice:** Repeat imports skip a row when it matches an existing record by same species, same sire and dam (name or ID) and same bred date, and own-CSV animals may match by exact name even when that name repeats and tattoo and birth date are blank.

**What a real keeper sees either way:** Today the code skips a duplicate only inside one import. It builds a key from species, sire and dam ID or name, and bred date, then writes each confirmed row without checking breedings already saved. An own-CSV row matches an existing animal only by exact ID, registration number, tag or tattoo, exact name plus birth date, or a single unique name; when a name repeats or the needed fields are blank, the row is added as a new animal. If Kim picks this rule, a second import leaves out breedings already logged and animals already in the herd, including repeated names, but two different animals with the same name and no tattoo or birth date can be treated as one and the second is not added. If she keeps today's rule or makes it stricter, the herd avoids wrong name-only matches, but repeat imports keep adding duplicate animals and breedings for the keeper to delete.

**What breaks or waits until she picks:** `ICS-RT-11` and `ICS-RT-12` wait, with the duplicate-skip part of `ICS-IMPORT-FIXES-1`. No cross-import skip, no repeated-name match and no guessed parent is built until she picks. Today a repeat import still adds duplicates.

### 2. CSV conflict default (`CSV-IMPORT-CLICKS-1`)

**Choice:** When a CSV row matches an animal already in the herd, choose whether each conflicting field starts on the current herd value or the incoming file value; weight and notes keep their own current defaults unless Kim says otherwise.

**What a real keeper sees either way:** Today the starting choices are mixed. Notes combine. Weight starts on the incoming value. Archived starts on incoming when the file says archived and on current otherwise. Sex, status, birth date, name, tattoo, breed, variety, registration, parents and other text start on the current value. The review screen shows Current, Incoming and Combine for each field, and All Current or All Incoming for each animal, but it does not say that most fields start on current. The hub text says Import Herd opens in the review panel before writing, but it does not say that a backup restore replaces records or how a CSV row matches or adds. If Kim picks current as the default, a spreadsheet overwrites less of a correct herd and the keeper clicks Incoming where the file is newer. If she picks incoming as the default, the file wins and the keeper clicks Current to protect a correct herd value.

**What breaks or waits until she picks:** `CSV-IMPORT-CLICKS-1` waits. The hub sentence cannot say which import replaces and which matches or adds, the conflict buttons cannot say which value they start on, and the row cannot close until Kim names the default. Until then the keeper still makes each conflict choice by hand.

### 3. Pedigree card text at 390 px (`PEDIGREE-CARD-TEXT-1`)

**Choice:** At 390 px, show every Pedigree card line either by wrapping long names and details in the current two-column cards, or by switching the phone chart to one full-width card per row.

**What a real keeper sees either way:** Today the phone Pedigree chart uses two columns for ancestor cards and cuts long names and details with an ellipsis. A one-column wrapping rule exists only below 24rem; 390 px is wider than that, so the rule does not apply. An earlier measurement found 21 cut lines on 14 of the 15 cards at 390 px: 14 names and 7 detail lines. If Kim picks wrapping, every word shows, but the cut cards grow taller (about 340 px more over the cards, from 82 px to about 106 px each) and the chart scrolls more. If she picks one card per row, every line fits on one row at 390 px, but ancestor rows double from 7 to 14 and the chart grows about 630 px taller.

**What breaks or waits until she picks:** `PEDIGREE-CARD-TEXT-1` waits and no card layout changes. Text stays clipped at 390 px. The 1280 px desktop fit also waits for her layout call, where an earlier measurement found 20 cut lines on 15 cards.

## PART 2 — FOR AI / DEVELOPERS

**Source checked on fresh `origin/main` `4886979f0`:**

- Repeat imports: `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`, `seenPairings`, `CALENDAR_IMPORT_DUPLICATE_REASON`) dedupes only rows in one import, by species + sire ID/name + dam ID/name + bred date. `src/components/calendarImportWrite.ts` writes each confirmed row through `logBreedingWithCascade` with `dedupeCascadedTasks: true` only; it does not read existing `breedings`. Own-CSV rows go through `resolveOrInsertAnimal` in `src/domain/importers/pedigreeImportEngine.ts`, which falls back to `findPreexistingAnimalMatch` in `src/domain/importers/conflictResolver.ts` (exact ID, registration number, tag/tattoo, exact name + birth date, then unique name only if at least one side lacks a tag and dates do not conflict). A repeated name returns no match in that last step and the row becomes a new animal. Earlier round-trip measurement in `ICS-IMPORT-FIXES-2026-12-21.md`: 15 of 106 own-CSV rows matched; 35 names over 106 rows; `B478` appeared 24 times.
- CSV conflicts: defaults in `src/domain/importers/conflictResolver.ts` and `resolveAnimalsWithConflictChoices` are notes `combine`, weight `incoming`, archived `incoming` when the file says archived else `existing`, and all other listed fields `existing`. UI in `src/components/external-importer/ImportReviewSection.tsx` uses `item.defaultChoice` and shows per-field Current/Incoming/Combine and per-animal All Current/All Incoming. 2A hub text is `src/components/hub/HubImportsPanel.tsx` (Import Herd note and the Merge/Restore paragraph).
- Pedigree 390: `src/components/pedigree/PedigreeCanvas.tsx` uses the stacked phone grid `ped-anc grid-cols-2` and `truncate` on `.ped-name` / `.ped-id`. The `@media (max-width:24rem)` override in `src/index.css` is below 390 px (24.375rem) and does not apply. Measured counts and height costs are in `PEDIGREE-CARD-TEXT-2026-12-21.md`.
