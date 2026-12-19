SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Data dictionary — fresh eyes (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

**Commit read:** fresh `origin/main` `7287f24aa40031a22f82eab5c86edfd43f622433`
(fetched 2026-12-19T14:07:14+00:00).
**Page read:** `docs/agent/state/data-dictionary-2026-12-19.md` at `7287f24aa` — 1,189 lines,
658 field rows (465 physical SQLite columns, 24 type-only fields, 138 JSON keys, 31 browser
stores). The dictionary page was not edited; its author owns it this hour.

**Verdict: breaks found — 13 groups.** The field inventory itself holds: all 23 tables and 465
columns are covered exactly once, every column's type and `Required` rule matches the DDL, and no
row names a field the schema does not hold. The breaks are in citations, CSV claims, line ranges,
two reverse-direction gaps, keeper-facing labels and one count. A new agent cannot yet trust the
page cold.

**Fix round (2026-12-19):** all 13 break groups are fixed in commit `4245d52ab`
(`4245d52ab575d3bf6e7c20179cfc3e35c5fd58b9`) against fresh `origin/main` `be5d8e6431d2da6454baa8655b0ddd187215f47b`; see the fix status table at the start
of PART 2. The field inventory (23 tables / 465 columns) is unchanged.

## PART 1 — FOR HUMANS

### What was checked and how

- Every row in the page against `src/storage/sqliteSchema.ts`, `src/web/webSqliteSchema.ts`,
  `src/domain/models/*.ts`, `src/storage/sqliteRowWriters.ts`,
  `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteSnapshotReaders.ts`,
  `src/domain/workspaceBackupParsing.ts`, `src/domain/syncAndExports.ts`, the CSV writers and the
  UI labels named in the page.
- Automated checks: 23 tables / 465 columns covered once each; 0 type or `Required` mismatches
  (`Yes` = NOT NULL without default, `Default` = NOT NULL with default or nullable); row
  breakdown 465 + 24 + 138 + 31 = 658 confirmed; 240 unique line cites bounds-checked (two ran past
  EOF: `herdRecords.ts:455-474` in a 471-line file, and `sqliteRowMappers.ts:1228-1250` in a
  1,249-line file).
- Writer and mapper function starts were verified for all 23 tables; most function ends are right,
  with the exceptions below. Semantic reading of every one of the 240 cites was sampled in the
  areas the page names as readers, not read line by line for every cite.

### What holds

- **Schema coverage is complete and correct.** 465 physical columns, 23 tables; no missing column,
  no invented column. Extra JSON keys and browser stores are correctly marked "not a SQLite
  column".
- **Required / Default rules match the DDL** for every physical row.
- **Writer / mapper names and line ranges are mostly right.** All 23 `upsert*Row` and 23
  `map*Row` functions exist at the cited starts. Only `mapAnimalRow` is the wrong name (break 1)
  and the judge-expense ends are off by one (break 5).
- **CSV header names and row-level "Exported / formats" cells are mostly right** for tasks, feed,
  economics, processing, clients, waitlist, reservations, journal, mileage and judges. The Herd
  CSV cell content is described correctly except for the wrong cites in break 3.
- Pedigree has no table of its own; `sireId` / `damId` plus identity fields are the right story.

### The breaks, ranked by impact

1. **Animal reader name and cite are wrong on all 48 animal rows.** The page (heading line 124 and
   rows lines 134–181) names `mapAnimalRow` and cites `sqliteRowMappers.ts:458-565`. The function
   at 458 is `mapSqliteAnimalRow`; `mapAnimalRow` is the snapshot wrapper at
   `src/storage/sqliteSnapshotReaders.ts:124-130` (called at `:171`). Fix the name to
   `mapSqliteAnimalRow`, or keep `mapAnimalRow` and cite `sqliteSnapshotReaders.ts:124-130`.
2. **Animal type-only field cites point at the wrong lines.** Heading line 183 cites
   `herdRecords.ts:38,45,52-55`; PART 2 line 1155 cites `:38,45,52-55,100`; rows lines 187–190
   cite `herdRecords.ts:100` (`_rev`), `:38` (`deletedAtIso`), `:83-84` (`importShowName`),
   `:84` (`importShowAward`). In `herdRecords.ts`, `deletedAtIso` is line 44,
   `importShowName` is line 90, `importShowAward` is line 91 and `_rev` is line 94. Lines 83–84
   are `sireId` / `damId`; line 100 is `HousingUnitType` on another type. Correction:
   `herdRecords.ts:44,90-91,94` for the heading and PART 2; `:94`, `:44`, `:90`, `:91` on the four
   rows.
3. **Ten animal row CSV cites point at the wrong lines in `csvExport.ts`.** Rows lines 135,
   149–154, 161, 169 and 175–176:
   - `formatParentReferenceForCsv` cited `:201-212` (lines 135, 175, 176) — function is
     `:59-73`; it is called at `:243` (Sire) and `:245` (Dam), with tattoos at `:244`, `:246`.
   - `genotype` cited `:244-246` (line 149) and `genotypeRaw` cited `:244` (line 150) — both cells
     are at `:249`.
   - `rufusLevel` cited `:247` (line 151) — cell is at `:250`.
   - `suspectedCarrierOf` and `confirmedCarrierOf` cited `:218-227` (lines 152–153) — helper call
     is `:223`, values at `:251-252`.
   - `clearedCarrierOf` cited `:206-227` (line 154) — helper call `:223`, value at `:253`.
   - `ownershipType` cited `:253` (line 161) — cell is at `:266`.
   - `salePriceCents` cited `:253-262` (line 169) — cell is at `:271-273`.
4. **Breeding CSV rows `sireId` / `damId` claim a format the CSV does not use.** Rows lines 206–207
   say "resolved as `Sire`/`Dam` name in CSV (not the id)". `exportBreedingsCsv`
   (`csvExport.ts:325-354`) prints `b.sireName` / `b.damName` at `:339-340` and never reads
   `sireId` / `damId`. Correction: those rows are JSON only; `Sire` / `Dam` CSV cells come from the
   `sireName` / `damName` rows (already marked correctly).
5. **Judge-expense ends are off by one.** Section heading line 797 and rows lines 859–873 cite
   `upsertJudgeExpenseRow` `sqliteRowWriters.ts:987-1010` (actual end 1011) and
   `mapJudgeExpenseRow` `sqliteRowMappers.ts:1228-1250` (actual end 1249; the file has 1,249
   lines). Correction: `:987-1011` and `:1228-1249`.
6. **Backup restore block ranges are off by one throughout** (`workspaceBackupParsing.ts`).
   - Section 12 heading line 686 says `parseWorkspaceBackupClientRegisters:1197-1310`; the function
     is `1188-1314`. Rows lines 692–705 cite `1197-1222` (actual `1196-1221`), lines 714–732 cite
     `1224-1262` (actual `1223-1261`), and lines 741–768 cite `1264-1310` (actual `1263-1311`).
   - Animal-photo rows lines 392–407 cite `parseWorkspaceBackupHerdRecords:859-893`; the block is
     `858-892`. (Cages `653-697` and shows `824-857` are acceptable block bounds.)
   - Every operations-table restore range is +1: `912-974`→`912-973`, `976-1003`→`975-1002`,
     `1005-1047`→`1004-1046`, `1049-1098`→`1048-1097`, `1100-1135`→`1099-1134`,
     `1137-1141`→`1136-1140`, `1143-1147`→`1142-1147`, `1149-1153`→`1148-1152`,
     `1155-1159`→`1154-1158`, `1161-1165`→`1160-1164`, `1167-1171`→`1166-1170`.
   - Section 14 heading line 797 cites the restore range as `1155-1171`; the judge-expense block is
     `1166-1170` and the whole operations reader is `895-1187`. (Starts in lines 74–77 and 1162 —
     `181,381,484,640,895,1188` — are right.)
   - Prose line 76 says `parseWorkspaceBackupHerdRecords` "covers breedings, tasks and care logs";
     it also covers cages, shows and animal photos.
7. **Backup export ranges are wrong.** `exportWorkspaceBackupJson` is cited `syncAndExports.ts:724-767`
   at lines 71, 1118 and 1161; actual end is 764. `generateWorkspaceBackupJsonChunks` is cited
   `:772-830` at lines 74 and 1162; actual range is `770-849`.
8. **Model interface ranges are wrong in most section headings and all of PART 2 lines
   1140–1153.** The exact corrections are in the PART 2 table. Example: `Animal` is `29-97` (not
   `29-106`), `FeedAllocation` is `455-469` (not `455-474`, past the file), and
   `BreedScheduleOverride` is `374-381` (not `374-450`). Also `normalizeLitterWeightMilestones` is
   cited `herdRecords.ts:168-220` at lines 235 and 239–245; the function is `167-218`. In the seam,
   `care_logs.weight_grams` model cite `herdRecords.ts:290` (line 1099) points at line 288.
9. **Other wrong cites.**
   - `defaultGenerations` row line 113 cites `mapSettingsRow` `sqliteRowMappers.ts:240-249`; the
     parse is `:238-240`, assignment at `:260` (`241-249` is preview generations).
   - Section 3 heading line 198 cites `GrowthAndSurvivalLab.tsx:1493-1497,1684-1690` for Growth
     survival counts. Those lines are the "Live Birth % / Weaning Survival %" chart legend and the
     season-readout close button; the file has no `liveCount` / `weanedCount` reference. Cite the
     `BreedingLedgerSection` sites (already correct) or the growth analytics that consume the
     counts, or drop this cite.
   - Breeder-name cites `IdentitySection.tsx:151` (line 102 heading, row 108) hit a `className`;
     the label is at `:153` and the input at `:155-158`. Similarly the Herd CSV header cite
     `csvExport.ts:100-141` (line 80) should end at 142; `BREEDING_CSV_HEADERS` cited `:320-321`
     is `:321-322`; `TASK_CSV_HEADERS` cited `:286-287` is `:285-286`.
10. **CSV writer function ranges in "How the backup and exports treat these rows" (lines 79–89) and
    PART 2 (lines 1164–1170) are wrong for 11 of 13 exports.** Exact corrections are in the PART 2
    table. Examples: `exportAnimalsCsv` ends at 282, not 279; `exportJudgeExpensesCsv` ends at
    745, not 760 (760 is inside the next function); `formatProcessingLogsCsv` ends at 869, not
    860. `exportTasksCsv` and `exportJudgeAssignmentsCsv` are right.

### Reverse direction: keeper fields the page leaves out

- **`LitterWeightMilestone.id`** (`herdRecords.ts:156`; generated in the normalizer at
  `herdRecords.ts:194-195`) is stored in `breedings.litter_weight_milestones_json` but has no row.
  The milestone key table (rows lines 239–245) lists 7 keys; the model has 8. The scope count
  "7 litter milestones" should read 8.
- **`_rev` rows are missing for three types** the page already documents: `BreedingRecord`
  (`herdRecords.ts:253`), `CareLog` (`herdRecords.ts:303`) and `WorkspaceSettings`
  (`settingsAndSpecies.ts:351`). `WorkspaceTask._rev` (`herdRecords.ts:274`) appears only in prose
  at line 306, not as a table row. The page has 19 `_rev` rows while the models declare `_rev` on
  23 types.
- **Animal record:** all 48 physical fields and all 4 type-only fields are present; no missing
  field found.
- **Pedigree:** no table exists; the parent links, identity fields, `includePhotoOnPedigree` and
  `pedigreePreviewGenerations` are all present. No missing pedigree field found.

### Legend check: keeper-facing names and internal names

The page is not safe to use cold for labels yet. The "Keeper sees" column copies animal-specific
labels onto several non-animal tables:

- **"Animal Notes" on 11 non-animal `notes` rows:** lines 423 (`cages.notes`), 454
  (`shows.notes`), 548 (`feed_allocations.notes`), 579 (`ledger_entries.notes`), 608
  (`processing_logs.notes`), 637 (`youth_project_books.notes`), 653
  (`youth_project_books.feed_logs_json[].notes`), 677 (`mileage_logs.notes`), 703
  (`client_contacts.notes`), 730 (`waitlist_entries.notes`), 895 (`wool_harvests.notes`). The
  forms say "Notes" (`EconomicsModals.tsx:422,784`, `ClientFormDialog.tsx:191`,
  `WaitlistFormDialog.tsx:286`, `ReservationFormDialog.tsx:342`). Only `animals.notes` (line 177)
  is correctly "Animal Notes".
- **"Herd Status" on 4 non-animal `status` rows:** lines 597 (`processing_logs.status`), 629
  (`youth_project_books.status`), 719 (`waitlist_entries.status`), 751
  (`animal_reservations.status`). The forms say "Status" (`EconomicsModals.tsx:557,875`,
  `WaitlistFormDialog.tsx:123`, `ReservationFormDialog.tsx:81`).
- **"Cage / Pen label" on two species JSON keys:** line 348
  (`species_profiles.milestones_json[].label`) and line 373
  (`species_profiles.target_weight_curve_json[].label`). The milestone form says "New milestone
  label" (`SpeciesEditorModal.tsx:956-957`); a target-weight point label is a point label, not a
  cage/pen label. Only `cages.label` (line 420) is correctly "Cage / Pen label".

No case was found where an internal field name was put in the "Keeper sees" column instead of a
label. The mix-up is copied labels, not swapped columns.

### Count and prose errors

- Line 51 says "30 top-level extra keys" in the settings JSON; section 16 and `WorkspaceSettings`
  hold **32** top-level keys (73 settings JSON keys total with custom colors, calendar sync,
  calendar import, weather, last backup and last restore metadata).
- Line 1119 says "Herd CSV prints 41 of the 48 animal columns". The Herd CSV header has **41
  columns total**: 38 data columns covering 36 of the 48 physical `Animal` columns (weight prints
  twice; genotype + genotypeRaw merge into one column) plus 3 computed columns (`Photo_Count`,
  `Primary_Photo_File`, `Lineage_Potential_Carriers`). Twelve physical animal columns have no CSV
  column: `id`, `ignored_conflicts_json`, `needs_fix_later`, `weaned_date_iso`, `cull_kind`,
  `purchase_cost_cents`, `for_sale`, `asking_price_cents`, `sale_notes`, `offloaded_cold_key`,
  `offloaded_at_iso`, `created_at` (plus the 4 type-only fields).

## PART 2 — FOR AI / DEVELOPERS

### Fix status (2026-12-19) — all 13 groups fixed in `4245d52ab`

Fixed in commit `4245d52ab` (`4245d52ab575d3bf6e7c20179cfc3e35c5fd58b9`) on fresh `origin/main` `be5d8e6431d2da6454baa8655b0ddd187215f47b`.
Every cite touched was re-checked against that tree; the dictionary page notes the fix round.
The field inventory stays as it was (23 tables / 465 columns); the five reverse-direction rows
document fields that already exist in the models.

| Group | Status | Fixed in | Checked against the tree |
| --- | --- | --- | --- |
| A. Reader name / cite (A1) | Fixed | `4245d52ab` | `mapSqliteAnimalRow` `sqliteRowMappers.ts:458-565`; snapshot wrapper `mapAnimalRow` `sqliteSnapshotReaders.ts:124-131`, called `:171` |
| B. Animal type-only cites (B1–B5) | Fixed | `4245d52ab` | `herdRecords.ts:44,90-91,94` |
| C. Animal CSV cites (C1–C8) | Fixed | `4245d52ab` | `formatParentReferenceForCsv` `csvExport.ts:59-73`; cells `:243-246,249-253,266,271-273` |
| D. Breeding CSV mismatch (D1–D2) | Fixed | `4245d52ab` | `exportBreedingsCsv` `csvExport.ts:325-354`; `sireName` `:339`, `damName` `:340`; never reads `sireId` / `damId` |
| E. Judge expenses off-by-one (E1–E2) | Fixed | `4245d52ab` | `upsertJudgeExpenseRow` `sqliteRowWriters.ts:987-1011`; `mapJudgeExpenseRow` `sqliteRowMappers.ts:1228-1249` (file has 1,250 lines) |
| F. Backup restore ranges (F1–F8) | Fixed | `4245d52ab` | `workspaceBackupParsing.ts`: client registers `1188-1314`, blocks `1196-1221`, `1223-1261`, `1263-1311`; animal photos `858-892`; operations reader `895-1185` and blocks `912-973`, `975-1002`, `1004-1046`, `1048-1097`, `1099-1134`, `1136-1140`, `1142-1146`, `1148-1152`, `1154-1158`, `1160-1164`, `1166-1170`; settings `181-378`, species profiles `381-478`. Note: the mileage block ends at `:1146` (line 1147 is blank), one line tighter than this page's earlier `1142-1147`. |
| G. Backup export ranges (G1–G2) | Fixed | `4245d52ab` | `syncAndExports.ts`: `exportWorkspaceBackupJson` `725-765`; `generateWorkspaceBackupJsonChunks` `771-850` |
| H. Model interface ranges | Fixed | `4245d52ab` | All 30 model ranges in PART 2 checked against `herdRecords.ts`, `settingsAndSpecies.ts`, `clientRecords.ts`, `ledgerAndModules.ts`; `normalizeLitterWeightMilestones` `167-218`; `CareLog.weightGrams` `herdRecords.ts:288` |
| I. Other cite corrections (I1–I6) | Fixed | `4245d52ab` | `mapSettingsRow` `238-240,260`; Growth cite `GrowthAndSurvivalLab.tsx:412-432,546-549` (and `:788`→`:793`); breeder name `IdentitySection.tsx:153,155-158`; headers `csvExport.ts:100-142,321-322,285-286` |
| J. CSV writer ranges + grouped cites | Fixed | `4245d52ab` | All 13 writer ranges in lines 79–89 and PART 2 plus row cites; `clientCrm.ts:579-712`, `judgeNotebook.ts:637-745`; `exportTasksCsv` `289-318` and `exportJudgeAssignmentsCsv` `637-701` unchanged |
| K. Reverse-direction fields | Fixed | `4245d52ab` | Added 5 rows: `LitterWeightMilestone.id` (`herdRecords.ts:156`, generated `:194-195`), `_rev` on `BreedingRecord` (`:253`), `CareLog` (`:303`), `WorkspaceSettings` (`settingsAndSpecies.ts:351`), `WorkspaceTask` (`herdRecords.ts:273`); counts now 663 rows = 465 + 28 type-only + 139 JSON + 31 browser |
| L. Keeper label corrections | Fixed | `4245d52ab` | 11 `Animal Notes` → `Notes`; 4 `Herd Status` → `Status`; milestone `label` → `Milestone label`; target curve `label` → `Target weight point label` |
| M. Count and prose | Fixed | `4245d52ab` | 32 top-level settings keys; Herd CSV statement corrected to 41 columns total, 38 data columns covering 36 animal columns + 3 computed columns and the 12 columns without CSV |


### A. Reader name / cite — fixed in `4245d52ab`

| ID | Dictionary lines | Current text / cite | Correction |
| --- | --- | --- | --- |
| A1 | 124 (heading), 134–181 (48 rows) | `mapAnimalRow` `sqliteRowMappers.ts:458-565` | `mapSqliteAnimalRow` `sqliteRowMappers.ts:458-565`, or keep `mapAnimalRow` and cite `sqliteSnapshotReaders.ts:124-130` |

### B. Animal type-only cites — fixed in `4245d52ab`

| ID | Dictionary lines | Current cite | Correction |
| --- | --- | --- | --- |
| B1 | 183, 1155 | `herdRecords.ts:38,45,52-55` / `:38,45,52-55,100` | `herdRecords.ts:44,90-91,94` |
| B2 | 187 | `_rev` `herdRecords.ts:100` | `herdRecords.ts:94` |
| B3 | 188 | `deletedAtIso` `herdRecords.ts:38` | `herdRecords.ts:44` |
| B4 | 189 | `importShowName` `herdRecords.ts:83-84` | `herdRecords.ts:90` |
| B5 | 190 | `importShowAward` `herdRecords.ts:84` | `herdRecords.ts:91` |

### C. Animal CSV cites — fixed in `4245d52ab`

| ID | Dictionary lines | Row | Current cite | Correction |
| --- | --- | --- | --- | --- |
| C1 | 135, 175, 176 | tattoo / sireId / damId | `csvExport.ts:201-212` | `formatParentReferenceForCsv` `:59-73`; Sire cells `:243-244`, Dam cells `:245-246` |
| C2 | 149 | genotype | `csvExport.ts:244-246` | `:249` |
| C3 | 150 | genotypeRaw | `csvExport.ts:244` | `:249` |
| C4 | 151 | rufusLevel | `csvExport.ts:247` | `:250` |
| C5 | 152, 153 | suspectedCarrierOf / confirmedCarrierOf | `csvExport.ts:218-227` | helper `:223`; cells `:251-252` |
| C6 | 154 | clearedCarrierOf | `csvExport.ts:206-227` | helper `:223`; cell `:253` |
| C7 | 161 | ownershipType | `csvExport.ts:253` | `:266` |
| C8 | 169 | salePriceCents | `csvExport.ts:253-262` | `:271-273` |

### D. Breeding CSV mismatch — fixed in `4245d52ab`

| ID | Dictionary lines | Current text | Correction |
| --- | --- | --- | --- |
| D1 | 206 | `breedings.sireId` "resolved as `Sire` name in CSV (not the id)" | JSON only; `Sire` cell prints `sireName` (`csvExport.ts:339`) |
| D2 | 207 | `breedings.damId` "resolved as `Dam` name in CSV (not the id)" | JSON only; `Dam` cell prints `damName` (`csvExport.ts:340`) |

`exportBreedingsCsv` is `csvExport.ts:325-354`; it never reads `sireId` / `damId`.

### E. Judge expenses off-by-one — fixed in `4245d52ab`

| ID | Dictionary lines | Current cite | Correction |
| --- | --- | --- | --- |
| E1 | 797, 859–873 | `upsertJudgeExpenseRow` `sqliteRowWriters.ts:987-1010` | `:987-1011` |
| E2 | 797, 859–873 | `mapJudgeExpenseRow` `sqliteRowMappers.ts:1228-1250` | `:1228-1249` (file is 1,249 lines) |

### F. Backup restore ranges (`workspaceBackupParsing.ts`) — fixed in `4245d52ab`

| ID | Dictionary lines | Current cite | Correction |
| --- | --- | --- | --- |
| F1 | 686 | heading `parseWorkspaceBackupClientRegisters:1197-1310` | function `1188-1314` |
| F2 | 692–705 | client contacts `1197-1222` | `1196-1221` |
| F3 | 714–732 | waitlist `1224-1262` | `1223-1261` |
| F4 | 741–768 | reservations `1264-1310` | `1263-1311` |
| F5 | 392–407 | animal photos `parseWorkspaceBackupHerdRecords:859-893` | `858-892` |
| F6 | rows citing operations blocks (feed, ledger, processing, youth, wool, mileage, journal, judge) | `912-974`, `976-1003`, `1005-1047`, `1049-1098`, `1100-1135`, `1137-1141`, `1143-1147`, `1149-1153`, `1155-1159`, `1161-1165`, `1167-1171` | `912-973`, `975-1002`, `1004-1046`, `1048-1097`, `1099-1134`, `1136-1140`, `1142-1147`, `1148-1152`, `1154-1158`, `1160-1164`, `1166-1170` |
| F7 | 797 | restore range `1155-1171` | judge-expense block `1166-1170`; whole operations reader `895-1187` |
| F8 | 76 | "covers breedings, tasks and care logs" | also covers cages, shows and animal photos |

### G. Backup export ranges — fixed in `4245d52ab`

| ID | Dictionary lines | Current cite | Correction |
| --- | --- | --- | --- |
| G1 | 71, 1118, 1161 | `exportWorkspaceBackupJson` `syncAndExports.ts:724-767` | `724-764` |
| G2 | 74, 1162 | `generateWorkspaceBackupJsonChunks` `:772-830` | `770-849` |

### H. Model interface ranges — fixed in `4245d52ab`

| Dictionary lines | Model | Current range | Actual range |
| --- | --- | --- | --- |
| 123, 1140 | `Animal` | 29-106 | 29-97 |
| 414, 1140 | `CageLocation` | 133-153 | 133-152 |
| 195, 234, 1141 | `LitterWeightMilestone` | 155-165 | 155-164 |
| 195, 1141 | `BreedingRecord` | 223-259 | 223-256 |
| 284, 1141 | `WorkspaceTask` | 261-278 | 261-276 |
| 250, 1142 | `CareLog` | 281-320 | 281-306 |
| 1142 | `ShowELegAttachment` | 327-339 | 327-338 |
| 1142 | `ShowAnimalResult` | 341-366 | 341-362 |
| 441, 1142 | `ShowEvent` | 368-387 | 368-382 |
| 388, 1143 | `AnimalPhoto` | 389-414 | 389-407 |
| 495, 1143 | `FeedBatch` | 416-453 | 416-450 |
| 495, 1143 | `FeedAllocation` | 455-474 | 455-469 |
| 1144 | `CalendarSyncSettings` | 30-56 | 30-45 |
| 1144 | `WeatherForecastSettings` | 160-178 | 160-173 |
| 1145 | `SpeciesMilestoneTemplate` | 359-366 | 359-365 |
| 1145 | `BreedScheduleOverride` | 374-450 | 374-381 |
| 1146 | `TargetWeightPoint` | 454-460 | 454-458 |
| 1146 | `SpeciesCrossbreedSettings` | 491-560 | 491-500 |
| 313, 1146 | `SpeciesProfile` | 588-639 | 588-618 |
| 686, 1149 | `ClientContact` | 90-111 | 90-106 |
| 686, 710, 1149 | `WaitlistEntry` | 180-205 | 180-201 |
| 686, 737, 1149 | `AnimalReservation` | 252-281 | 252-282 |
| 557, 1150 | `LedgerEntry` | 102-128 | 102-123 |
| 586, 1150 | `ProcessingLog` | 172-197 | 172-195 |
| 1151 | `YouthProjectFeedLogEntry` | 221-232 | 221-230 |
| 615, 1151 | `YouthProjectBook` | 285-310 | 285-308 |
| 1151 | `IagarbScorecard` | 373-389 | 373-384 |
| 657, 1152 | `MileageLog` | 465-488 | 465-486 |
| 775, 1152 | `JournalEntry` | 551-570 | 551-565 |
| 797, 1152 | `JudgeClubContact` | 702-721 | 702-717 |
| 797, 1153 | `JudgeAssignment` | 723-759 | 723-756 |
| 797, 1153 | `JudgeExpense` | 761-779 | 761-778 |

`WorkspaceSettings` 288-353, `WoolHarvest` 391-407, `CustomThemeColors` 24-35 and
`CalendarImportSettings` 34-46 are correct. Also correct as simple type-only notes:
`normalizeLitterWeightMilestones` is wrong at lines 235 and 239–245 (`herdRecords.ts:168-220`
should be `167-218`); `weightGrams` model cite at line 1099 should be `herdRecords.ts:288`.

### I. Other cite corrections — fixed in `4245d52ab`

| ID | Dictionary lines | Current cite | Correction |
| --- | --- | --- | --- |
| I1 | 113 | `defaultGenerations` mapper `sqliteRowMappers.ts:240-249` | `:238-240,260` (or function `:199-380`) |
| I2 | 198 | `GrowthAndSurvivalLab.tsx:1493-1497,1684-1690` | no count read at these lines (legend + close button); cite the analytics consumer or drop |
| I3 | 102, 108 | `IdentitySection.tsx:151` (breeder name) | `:153` (label), input `:155-158` |
| I4 | 80 | Herd headers `csvExport.ts:100-141` | `100-142` |
| I5 | 81 | Breeding headers `:320-321` | `321-322` |
| I6 | 81 | Task headers `:286-287` | `285-286` |

### J. CSV writer ranges (lines 79–89 and 1164–1170) — fixed in `4245d52ab`

| Function | Current range | Actual range |
| --- | --- | --- |
| `exportAnimalsCsv` | 167-279 | 167-282 |
| `exportTasksCsv` | 289-318 | 289-318 (ok) |
| `exportBreedingsCsv` | 325-351 | 325-354 |
| `formatFeedLedgerCsv` | 641-698 | 641-705 |
| `formatEconomicsLedgerCsv` | 767-810 | 767-807 |
| `formatProcessingLogsCsv` | 812-860 | 812-869 |
| `formatClientsCsv` | 579-615 | 579-612 |
| `formatWaitlistCsv` | 617-665 | 617-662 |
| `formatReservationsCsv` | 667-710 | 667-712 |
| `exportJournalCsv` | 380-424 | 380-423 |
| `exportMileageTaxCsv` | 304-368 | 304-366 |
| `exportJudgeAssignmentsCsv` | 637-701 | 637-701 (ok) |
| `exportJudgeExpensesCsv` | 703-760 | 703-745 |

Grouped cites also need fixing: `clientCrm.ts:579-710` (line 1168) → `579-712`;
`judgeNotebook.ts:637-760` (line 1170) → `637-745`.
`formatFeedLedgerCsv` header `:641-698` is cited only as export range; recommended full range is
`641-705`.

### K. Reverse-direction fields — fixed in `4245d52ab`

| Missing field | Source | Store / correction |
| --- | --- | --- |
| `LitterWeightMilestone.id` | `herdRecords.ts:156` (generated `:194-195`) | JSON key inside `breedings.litter_weight_milestones_json`: add an 8th key row; change "7 litter milestones" scope count to 8 |
| `BreedingRecord._rev` | `herdRecords.ts:253` | add type-only `_rev` row in section 3 |
| `CareLog._rev` | `herdRecords.ts:303` | add type-only `_rev` row in section 4 |
| `WorkspaceSettings._rev` | `settingsAndSpecies.ts:351` | add type-only `_rev` row in section 1 |
| `WorkspaceTask._rev` | `herdRecords.ts:274` | promote prose at line 306 to a row (optional consistency fix) |

### L. Keeper label corrections — fixed in `4245d52ab`

| Dictionary lines | Current label | Field | Correction |
| --- | --- | --- | --- |
| 423, 454, 548, 579, 608, 637, 653, 677, 703, 730, 895 | Animal Notes | 11 non-animal `notes` fields | Notes |
| 597, 629, 719, 751 | Herd Status | 4 non-animal `status` fields | Status |
| 348 | Cage / Pen label | `milestones_json[].label` | Milestone label |
| 373 | Cage / Pen label | `target_weight_curve_json[].label` | Target weight point label |

### M. Count and prose — fixed in `4245d52ab`

| Dictionary line | Current | Correction |
| --- | --- | --- |
| 51 | "30 top-level extra keys" | 32 top-level keys (73 settings JSON keys total) |
| 1119 | "Herd CSV prints 41 of the 48 animal columns" | header has 41 columns total: 38 data columns covering 36 animal columns + 3 computed columns; 12 physical animal columns have no CSV column (list in PART 1) |

### Files read for this check

`src/storage/sqliteSchema.ts`, `src/web/webSqliteSchema.ts`, `src/domain/models/herdRecords.ts`,
`src/domain/models/settingsAndSpecies.ts`, `src/domain/models/clientRecords.ts`,
`src/domain/models/ledgerAndModules.ts`, `src/domain/models/themePalette.ts`,
`src/domain/models/calendarImportSettings.ts`, `src/storage/sqliteRowWriters.ts`,
`src/storage/sqliteRowMappers.ts`, `src/storage/sqliteSnapshotReaders.ts`,
`src/domain/csvExport.ts`, `src/domain/feedInventory.ts`, `src/domain/economicsLedger.ts`,
`src/domain/clientCrm.ts`, `src/domain/journal.ts`, `src/domain/mileageTaxLog.ts`,
`src/domain/judgeNotebook.ts`, `src/domain/workspaceBackupParsing.ts`,
`src/domain/syncAndExports.ts`, `src/components/growth/GrowthSurvivalPanels.tsx` (path checked for
the growth cite), `src/components/GrowthAndSurvivalLab.tsx`,
`src/components/economics/EconomicsModals.tsx`, `src/components/client-crm/*FormDialog.tsx`,
`src/components/SpeciesEditorModal.tsx`, `src/components/settings-sync/IdentitySection.tsx`.

**Not checked:** the 31 browser-store keys were not exercised in a browser; semantic matching of
every one of the 240 cites beyond the areas above was sampled, not exhaustive. Docs-only read: no
app code, tests, gates, ceilings or bundle budget were changed.
