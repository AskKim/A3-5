SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Data dictionary — field, owner, store (partial, 2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

> **Legend:** *Keeper sees* is the screen label (plain words); *Internal field* is the code name; *Store* is the SQLite `table.column` (or JSON path); *Type / units* comes from the DDL and the TypeScript model; *Required* = `Yes` (`NOT NULL`, no default), `Default` (`NOT NULL` with a default), or `No` (type-only, no SQLite column); *Owner* is the module and writer `file:line`; *Other readers* names the mapper, snapshot reader, screens and exporters with `file:line`; *Exported* says whether the JSON workspace backup carries it and which CSV column, if any, prints it.

## PART 1 — FOR HUMANS

- **Chat and base:** shape 29 look job on fresh `origin/main` `cd876c1aa` (fetched 2026-12-19).
  Shape 29 in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` says: "The data dictionary: every field,
  its owner, where it lives. Done when the file exists and a known seam is easier to see against
  it." Team rules read in `AskKim/buffy` `agent/WORKING_TOGETHER.md`; module ownership follows
  [MODULE_FIELD_HOMES.md](../rules/MODULE_FIELD_HOMES.md), and only the rules are linked, not
  restated here.
- **What was read (real sources, not the older dictionary):**
  `src/storage/sqliteSchema.ts` (23 tables, 465 columns, schema v18 in
  `src/storage/webSqliteSchema.ts:17`), `src/domain/models/*.ts`,
  `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`,
  `src/storage/sqliteSnapshotReaders.ts`, `src/domain/csvExport.ts`,
  `src/domain/exporters/registry.ts`, `src/domain/syncAndExports.ts` and
  `src/domain/workspaceBackupParsing.ts`. `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` was used
  only as a label lookup after the schema and model reads.
- **Scope this turn — honest partial:** this page gives **one row per SQLite column** for six
  tables: `workspace_settings` (13), `animals` (48), `breedings` (29), `care_logs` (22),
  `workspace_tasks` (13) = **125 rows**, plus 4 type-only `Animal` fields that the schema does not
  store (**129 rows in all**), plus the 7 fields inside the `litter_weight_milestones_json` array
  (**136 field rows**). That covers settings, animals, pedigrees and parents, breeding and litters,
  weights, care journal and tasks. **The other 17 tables and all other modules are named as gaps
  below, with no invented rows**; a later turn can add them from the same schema lines.
- **Organisation:** one section per module group, one table per stored record type. The
  section heading gives the DDL range and the function ranges that own and read the whole table.
  A row repeats the writer range as its owner and adds only the mapper/query/screen/export lines
  that read that field.
- **Seam at the end:** "The weight seam, seen through the dictionary" traces one field family
  (`weightGrams` + unit preference) that every screen and export reads. That is the done-when.

### Coverage map — what is here and what is still missing

| Module group | Tables / stores | Status on this page |
| --- | --- | --- |
| Settings and workspace identity | `workspace_settings` (13 columns, `sqliteSchema.ts:14-28`) | **Covered:** 13 physical columns. `extra_settings_json` keys are **not split** into rows yet (gap). |
| Animals, pedigrees and parents | `animals` (48 columns, `sqliteSchema.ts:58-107`); pedigree has no table of its own — it reads these parent links (`src/components/pedigree/usePedigreeScreenBindings.tsx:253-262,391-392,647`; `src/domain/pedigreeAnalytics.ts:135-136,180-232`) | **Covered:** 48 columns + 4 type-only fields + milestone-free pedigree note. |
| Breeding and litters | `breedings` (29 columns, `sqliteSchema.ts:150-180`); litter weigh-ins inside `litter_weight_milestones_json` | **Covered:** 29 columns + 7 JSON fields. |
| Weights, care journal and health logs | `care_logs` (22 columns, `sqliteSchema.ts:198-221`) | **Covered:** 22 columns. |
| Tasks and Master Task List | `workspace_tasks` (13 columns, `sqliteSchema.ts:182-196`) | **Covered:** 13 columns. |
| Species profiles | `species_profiles` (25 columns, `sqliteSchema.ts:30-56`) | **MISSING this turn** (species labels, cycle days, milestones JSON, breed overrides JSON, target weight curve JSON, crossbreed JSON). |
| Photos and documents | `animal_photos` (16 columns, `sqliteSchema.ts:109-126`); vet docs folder metadata in browser storage | **MISSING this turn** (including photo bytes and `data_url`). |
| Housing and cages | `cages` (17 columns, `sqliteSchema.ts:130-148`) | **MISSING this turn.** |
| Shows and E-Legs | `shows` (12 columns, `sqliteSchema.ts:223-236`); nested `results_json`, e-leg attachments | **MISSING this turn** (only the parent `results` JSON column is named, not its fields). |
| Feed ledger | `feed_batches` (32 columns, `sqliteSchema.ts:238-271`), `feed_allocations` (12 columns, `:276-289`) | **MISSING this turn.** |
| Economics and mileage | `ledger_entries` (19, `:293-313`), `processing_logs` (21, `:318-340`), `youth_project_books` (21, `:344-366`), `mileage_logs` (19, `:466-486`) | **MISSING this turn.** |
| Clients and CRM | `client_contacts` (14, `:370-385`), `waitlist_entries` (19, `:389-409`), `animal_reservations` (28, `:413-442`) | **MISSING this turn.** |
| Journal, calendar and judge | `journal_entries` (12, `:491-504`), `judge_clubs` (13, `:509-523`), `judge_assignments` (31, `:527-559`), `judge_expenses` (15, `:564-580`) | **MISSING this turn.** Calendar has **no table of its own** in the 23-table schema; it is derived from shows, tasks and breedings. |
| Wool | `wool_harvests` (14, `:446-461`) | **MISSING this turn.** |
| Sync and backup metadata | Browser storage keys (`pedigree.lastBackupMeta.v1`, `pedigree.backupReminderSnoozedUntil.v1`, `pedigree.backupSyncMeta.v1`, `pedigree.cloudSyncState.v1`, `pedigree.syncExportedCounters.v1`, `pedigree.reminders.v1`, `pedigree.vetDocsMeta.v1`, plus others) and the backup header/JSON envelope | **MISSING this turn** except the `lastBackupMeta` / `lastRestoreMeta` / `backupReminderSnoozedUntilMs` keys named as settings gaps. |

### How the backup and exports treat these rows

- **JSON workspace backup carries every stored field.** `exportWorkspaceBackupJson`
  (`src/domain/syncAndExports.ts:724-767`) writes `settings` (through the header builder), then
  `speciesProfiles`, `animals`, `animalPhotos`, `cages`, `breedings`, `tasks`, `careLogs`,
  `shows`, feed, economics, CRM, wool, mileage, journal and judge arrays. The streaming writer at
  `:772-830` carries the same keys. Restore readers are `parseWorkspaceBackupSettings` (`:181`),
  `parseWorkspaceBackupSpeciesProfiles` (`:381`), `parseWorkspaceBackupAnimals` (`:484`),
  `parseWorkspaceBackupHerdRecords` (`:640`, which covers breedings, tasks and care logs) and
  `parseWorkspaceBackupOperations` (`:895`) in `src/domain/workspaceBackupParsing.ts`. JSON is the
  complete format; a `no CSV` cell below still travels in the JSON backup.
- **CSV formats in this pass:**
  - **Herd roster .CSV** — `exportAnimalsCsv`, `src/domain/csvExport.ts:167-279`; column list
    `HERD_ROSTER_CSV_HEADERS` at `:100-141`.
  - **Litter Records .CSV** — `exportBreedingsCsv`, `src/domain/csvExport.ts:325-351`; columns
    `BREEDING_CSV_HEADERS` at `:320-321`.
  - **Tasks .CSV** — `exportTasksCsv`, `src/domain/csvExport.ts:289-318`; columns
    `TASK_CSV_HEADERS` at `:286-287`.
  - **Care logs** have **no CSV writer** found in `src/domain/csvExport.ts` or the registry; they
    travel in the JSON backup only. Formal pedigree `.HTM` and PDF report exports read the animal
    fields named in their own sections; the dictionary lists only the CSV columns verified here.

---

### 1. Settings — table `workspace_settings`

DDL `src/storage/sqliteSchema.ts:14-28` (13 columns); type `WorkspaceSettings`
(`src/domain/models/settingsAndSpecies.ts:288-353`); owner writer `upsertSettingsRow`
(`src/storage/sqliteRowWriters.ts:108-168`); reader `mapSettingsRow`
(`src/storage/sqliteRowMappers.ts:199-380`) and snapshot query `sqliteSnapshotReaders.ts:160`.
UI: `src/components/settings-sync/IdentitySection.tsx:135` (`Farm / Rabbitry Name`),
`:151` (breeder name), `SettingsAndSyncScreen.tsx:62-63`, `HomeSpeciesScreen.tsx:383`.

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `id` | `workspace_settings.id` (`sqliteSchema.ts:15`) | TEXT, single row id | Yes | storage; `sqliteRowWriters.ts:108-168` | `mapSettingsRow` `sqliteRowMappers.ts:199-380`; snapshot `sqliteSnapshotReaders.ts:160` | JSON backup; no CSV |
| Farm / Rabbitry Name | `workspaceName` | `workspace_settings.workspace_name` (`:16`) | TEXT | Yes | shell; `sqliteRowWriters.ts:108-168` | `sqliteRowMappers.ts:254`; `IdentitySection.tsx:135`; `HomeSpeciesScreen.tsx:383`; Getting Started | JSON backup; no CSV |
| Breeder name | `breederName` | `workspace_settings.breeder_name` (`:17`) | TEXT | Yes | shell; `sqliteRowWriters.ts:108-168` | `sqliteRowMappers.ts:255`; `IdentitySection.tsx:151`; printed pedigrees | JSON backup; no CSV |
| Weight units | `preferredUnit` | `workspace_settings.preferred_unit` (`:18`) | TEXT enum: `lbs_oz`, `lbs`, `kg`, `grams` (`primitives.ts:140-146`) | Yes | shell; `sqliteRowWriters.ts:108-168` | `sqliteRowMappers.ts:256`; `AnimalEditorModal.tsx:1504-1507`; weight readers below | JSON backup; sets units of Herd roster `Weight` column |
| Currency | `currencyCode` | `workspace_settings.currency_code` (`:19`) | TEXT ISO code, default `USD` | Default | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow` `sqliteRowMappers.ts:199-380`; used by `formatCurrencyCents` in CSV/money screens | JSON backup; formats `Sale_Price` CSV |
| Default species | `defaultSpecies` | `workspace_settings.default_species` (`:20`) | TEXT species name | Yes | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow`; Home/Getting Started | JSON backup; no CSV |
| Pinned landing species | `pinnedLandingSpecies` | `workspace_settings.pinned_landing_species` (`:21`) | TEXT species name | Yes | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow`; Home landing | JSON backup; no CSV |
| Default pedigree generations | `defaultGenerations` | `workspace_settings.default_generations` (`:22`) | INTEGER, 3/4/5/6 | Yes | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow` `sqliteRowMappers.ts:240-249`; Pedigree | JSON backup; no CSV |
| Theme | `themeMode` | `workspace_settings.theme_mode` (`:23`) | TEXT, `light` or `dark` | Yes | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow`; `AppearanceSection.tsx` | JSON backup; no CSV |
| Custom theme colors | `customColors` | `workspace_settings.custom_colors_json` (`:24`) | TEXT JSON object of color tokens | Default | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow` `sqliteRowMappers.ts:199-380`; `AppearanceSection.tsx` | JSON backup; no CSV |
| Photo quality preset | `imageOptimizationPreset` | `workspace_settings.image_optimization_preset` (`:25`) | TEXT preset id, default `balanced` | Default | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow`; photo optimizer/import | JSON backup; no CSV |
| Other workspace settings (container) | `extraSettingsJson` / `extra_settings_json` keys | `workspace_settings.extra_settings_json` (`:26`) | TEXT JSON object, default `{}` | Default | shell; `sqliteRowWriters.ts:108-168` | `mapSettingsRow` `sqliteRowMappers.ts:231-380` | JSON backup carries the object. **Gap:** ~40 keys inside (breeder contact/logo, `showHomeSummaryGrid`, `workspaceNameOnboarded`, `setupCompletedAt`, `initialWorkspaceMode`, `ignoredTaskIds`, `dismissedTaskGroupKeys`, `dismissedMemoAlertSignatures`, `allSpeciesMemoText`, `speciesHubBlockOrder`, `speciesHerdView`, `pedigreePreviewGenerations`, `includePhotoOnPedigree`, `calendarSync`, `calendarImport`, `weatherForecast`, `autoOffloadRetiredToOpfs`, `feedTagPurgeWindowDays`, `enableJudgeNotebook`, `showShowBreederTerms`, `lastBackupMeta`, `lastRestoreMeta`, `backupReminderSnoozedUntilMs`) are **not split into rows this turn**; no CSV. |
| No keeper label (system) | `updatedAt` | `workspace_settings.updated_at` (`:27`) | TEXT ISO-8601 UTC timestamp | Yes | storage; `sqliteRowWriters.ts:108-168` | `mapSettingsRow`; merge/conflict checks | JSON backup; no CSV |

### 2. Animals, pedigrees and parents — table `animals`

DDL `src/storage/sqliteSchema.ts:58-107` (48 columns); type `Animal`
(`src/domain/models/herdRecords.ts:29-106`); owner writer `upsertAnimalRow`
(`src/storage/sqliteRowWriters.ts:206-273`); reader `mapAnimalRow`
(`src/storage/sqliteRowMappers.ts:458-565`) and snapshot query `sqliteSnapshotReaders.ts:170-172`.
No pedigree table exists: the Pedigree screen and COI/heritability maths read `sireId` and `damId`
plus the identity fields below (`usePedigreeScreenBindings.tsx:253-262,391-392,647`;
`pedigreeAnalytics.ts:135-136,180-232`). Animal record readers are
`src/components/herd/AnimalProfileView.tsx` (weight at `:808`), Herd list/editor
(`HerdScreen.tsx`, `AnimalEditorModal.tsx`), and Bench (`BenchScreen.tsx:980-999,1403`).

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `id` | `animals.id` (`sqliteSchema.ts:59`) | TEXT UUID | Yes | storage; `sqliteRowWriters.ts:206-273` | `mapAnimalRow` `sqliteRowMappers.ts:458-565`; `sqliteSnapshotReaders.ts:170-172`; parent links | JSON; no CSV |
| Ear Tattoo / Tag ID | `tattoo` | `animals.tattoo` (`:60`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd row/edit; pedigree `formatParentReferenceForCsv` `csvExport.ts:201-212` | JSON; `Tattoo_ID` CSV; also `Sire_Tattoo_ID`/`Dam_Tattoo_ID` on children |
| Name | `name` | `animals.name` (`:61`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd/record/editor; pedigree | JSON; `Name` CSV |
| Species | `species` | `animals.species` (`:62`) | TEXT species name | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; species scoping everywhere | JSON; `Species` CSV |
| Breed | `breed` | `animals.breed` (`:63`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd/record/editor; pedigree; growth | JSON; `Breed` CSV |
| Variety / Color | `variety` | `animals.variety` (`:64`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd/record/editor; pedigree | JSON; `Variety` CSV |
| Sex | `sex` | `animals.sex` (`:65`) | TEXT enum (Male/Female/Unknown) | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd filters/row; breeding pickers; pedigree | JSON; `Sex` CSV |
| Herd Status | `status` | `animals.status` (`:66`) | TEXT enum (Kit/Active/Junior/Retired/Archived/Sold/Deceased) | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd row/filter; editor | JSON; `Status` CSV |
| Archived / Non-Active (Retain for Pedigrees Only) | `archived` | `animals.archived` (`:67`) | INTEGER 0/1, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd Archived tab | JSON; `Archived` CSV (Yes/No) |
| Needs Attention (Review / Complete Record) | `needsAttention` | `animals.needs_attention` (`:68`) | INTEGER 0/1, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd badge; Home review | JSON; `Needs_Attention` CSV |
| Ignored conflicts / warnings | `ignoredConflicts` | `animals.ignored_conflicts_json` (`:69`) | TEXT JSON array of conflict kinds | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record warning line | JSON; no CSV |
| Ear # to fix | `needsFixLater` | `animals.needs_fix_later` (`:70`) | INTEGER 0/1, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd badge | JSON; no CSV |
| Birth Date | `birthDateIso` | `animals.birth_date_iso` (`:71`) | TEXT `YYYY-MM-DD` or `""` | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Herd/record/editor; pedigree; Growth age maths (`GrowthAndSurvivalLab.tsx:156-185`) | JSON; `Birth_Date` CSV |
| Weaned date (litter) | `weanedDateIso` | `animals.weaned_date_iso` (`:72`) | TEXT `YYYY-MM-DD` or `""`, default `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; written from litter outcome; no keeper screen found in this pass | JSON; no CSV |
| Weight | `weightGrams` | `animals.weight_grams` (`:73`) | INTEGER grams | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `AnimalProfileView.tsx:808`; `BenchScreen.tsx:980-999,1403`; `GrowthAndSurvivalLab.tsx:156-185,788` | JSON; `Weight` (formatted) + `Weight_Grams` (integer) CSV |
| Genotype | `genotype` | `animals.genotype_json` (`:74`) | TEXT JSON array of allele pairs | Yes | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:244-246`; genetics screen when enabled | JSON; `Genotype` CSV (raw or formatted) |
| Genotype (raw) | `genotypeRaw` | `animals.genotype_raw` (`:75`) | TEXT | Yes | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:244` | JSON; `Genotype` CSV prefers this text |
| Rufus level | `rufusLevel` | `animals.rufus_level` (`:76`) | TEXT enum, default `''` | Default | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:247` | JSON; `Rufus_Intensity` CSV |
| Suspected Carrier Of | `suspectedCarrierOf` | `animals.suspected_carrier_of_json` (`:77`) | TEXT JSON array of trait strings | Default | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; carrier disclosures `csvExport.ts:218-227` | JSON; `Suspected_Carrier_Of` CSV |
| Confirmed Carrier Of | `confirmedCarrierOf` | `animals.confirmed_carrier_of_json` (`:78`) | TEXT JSON array of trait strings | Default | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:218-227` | JSON; `Confirmed_Carrier_Of` CSV |
| Cleared Carrier Of | `clearedCarrierOf` | `animals.cleared_carrier_of_json` (`:79`) | TEXT JSON array of cleared-proof objects | Default | genetics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:206-227` | JSON; `Cleared_Carrier_Of` CSV (proof badge text) |
| Registration # | `registrationNumber` | `animals.registration_number` (`:80`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record `Registration / GC`; editor | JSON; `Registration_No` CSV |
| Grand Champion # | `grandChampionNumber` | `animals.grand_champion_number` (`:81`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record; `csvExport.ts` `formatGrandChampionNumber` line | JSON; `Grand_Champion_No` CSV |
| Show Legs Won | `legsCount` | `animals.legs_count` (`:82`) | INTEGER count | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record `Show Legs / GC`; Shows/E-Legs when enabled | JSON; `Show_Legs` CSV |
| Cage / Pen Location | `cageLocation` | `animals.cage_location` (`:83`) | TEXT | Yes | cages (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Bench when cages enabled; Cages screen when enabled | JSON; `Cage_Location` CSV |
| Breeder | `breederName` | `animals.breeder_name` (`:84`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record; editor | JSON; `Breeder` CSV |
| Owner | `ownerName` | `animals.owner_name` (`:85`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record; editor | JSON; `Owner` CSV |
| Ownership | `ownershipType` | `animals.ownership_type` (`:86`) | TEXT enum, default `Owned` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; `csvExport.ts:253` | JSON; `Ownership` CSV |
| Cull — remove from breeding | `culled` | `animals.culled` (`:87`) | INTEGER 0/1, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record cull line; Herd Cull list | JSON; `Culled` CSV |
| Cull kind (soft / hard) | `cullKind` | `animals.cull_kind` (`:88`) | TEXT enum, default `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; cull line | JSON; no CSV |
| Cull date | `cullDateIso` | `animals.cull_date_iso` (`:89`) | TEXT `YYYY-MM-DD` or `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor cull section | JSON; `Cull_Date` CSV |
| Cull reason | `cullReason` | `animals.cull_reason` (`:90`) | TEXT | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor cull section | JSON; `Cull_Reason` CSV |
| Deceased date | `deceasedDateIso` | `animals.deceased_date_iso` (`:91`) | TEXT `YYYY-MM-DD` or `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor loss details | JSON; `Deceased_Date` CSV |
| Cause of death | `deathCause` | `animals.death_cause` (`:92`) | TEXT | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor loss details | JSON; `Death_Cause` CSV |
| Sold date | `soldDateIso` | `animals.sold_date_iso` (`:93`) | TEXT `YYYY-MM-DD` or `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor sold details | JSON; `Sold_Date` CSV |
| Sale price | `salePriceCents` | `animals.sale_price_cents` (`:94`) | INTEGER cents, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor sold details; `csvExport.ts:253-262` | JSON; `Sale_Price` CSV (formatted with currency) |
| Purchase cost | `purchaseCostCents` | `animals.purchase_cost_cents` (`:95`) | INTEGER cents, default 0 | Default | economics (hidden); `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; economics screens when enabled | JSON; no CSV |
| Buyer | `buyerName` | `animals.buyer_name` (`:96`) | TEXT | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; editor sold details | JSON; `Buyer` CSV |
| Listed For Sale | `forSale` | `animals.for_sale` (`:97`) | INTEGER 0/1, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record / Herd showcase | JSON; no CSV |
| Asking price | `askingPriceCents` | `animals.asking_price_cents` (`:98`) | INTEGER cents, default 0 | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record Featured For Sale | JSON; no CSV |
| Sale notes | `saleNotes` | `animals.sale_notes` (`:99`) | TEXT | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record Featured For Sale | JSON; no CSV |
| Sire (Buck) | `sireId` | `animals.sire_id` (`:100`) | TEXT animal id or `''` | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; pedigree `usePedigreeScreenBindings.tsx:253,259,391,647`; `pedigreeAnalytics.ts:135,180,225`; Breeding ledger; `csvExport.ts:201-212` (resolved name) | JSON; `Sire` + `Sire_Tattoo_ID` CSV |
| Dam (Doe) | `damId` | `animals.dam_id` (`:101`) | TEXT animal id or `''` | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; pedigree `usePedigreeScreenBindings.tsx:254,260,392,647`; `pedigreeAnalytics.ts:136,181,231`; Breeding; `csvExport.ts:201-212` | JSON; `Dam` + `Dam_Tattoo_ID` CSV |
| Animal Notes | `notes` | `animals.notes` (`:102`) | TEXT | Yes | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; Animal record/editor | JSON; `Notes` CSV |
| Cold-store key | `offloadedColdKey` | `animals.offloaded_cold_key` (`:103`) | TEXT OPFS key, default `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; cold-store restore/offload | JSON; no CSV |
| Offloaded date | `offloadedAtIso` | `animals.offloaded_at_iso` (`:104`) | TEXT ISO UTC or `''` | Default | herd; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; cold-store stub | JSON; no CSV |
| No keeper label (system) | `createdAt` | `animals.created_at` (`:105`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; sorting/merge | JSON; no CSV |
| No keeper label (system) | `updatedAt` | `animals.updated_at` (`:106`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:206-273` | `mapAnimalRow`; merge/conflict checks | JSON; `Updated_At_UTC` CSV |

**Type-only `Animal` fields the schema does not show** (`herdRecords.ts:38,45,52-55`):

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `_rev` | No SQLite column; in-memory and backup JSON only | number, optional | No | storage; domain model `herdRecords.ts:100` | merge/conflict code | JSON only |
| No keeper label (system) | `deletedAtIso` | No SQLite column; backup JSON only | TEXT ISO or absent, optional | No | delete tombstone path; `herdRecords.ts:38` | delete-marker logic | JSON only |
| No keeper label (import only) | `importShowName` | No SQLite column; backup JSON only | TEXT, optional | No | importer; `herdRecords.ts:83-84` | pedigree importer only | JSON only |
| No keeper label (import only) | `importShowAward` | No SQLite column; backup JSON only | TEXT, optional | No | importer; `herdRecords.ts:84` | pedigree importer only | JSON only |

### 3. Breeding and litters — table `breedings`

DDL `src/storage/sqliteSchema.ts:150-180` (29 columns); type `BreedingRecord`
(`src/domain/models/herdRecords.ts:223-259`) and `LitterWeightMilestone` (`:155-165`); owner writer
`upsertBreedingRow` (`src/storage/sqliteRowWriters.ts:351-390`); reader `mapBreedingRow`
(`src/storage/sqliteRowMappers.ts:625-668`) and snapshot query `sqliteSnapshotReaders.ts:194-197`.
UI readers: Breeding ledger `BreedingLedgerSection.tsx:186-190,227`, Growth survival/parent panels
(`GrowthAndSurvivalLab.tsx:1493-1497,1684-1690`), Animal record breeding panel
(`AnimalProfileView.tsx:264-271`), Calendar derivation.

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `id` | `breedings.id` (`sqliteSchema.ts:151`) | TEXT UUID | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow` `sqliteRowMappers.ts:625-668`; `sqliteSnapshotReaders.ts:194-197` | JSON; no CSV |
| Species | `species` | `breedings.species` (`:152`) | TEXT species name | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; species scoping | JSON; `Species` CSV |
| Sire (Buck) | `sireId` | `breedings.sire_id` (`:153`) | TEXT animal id | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; Growth parent rankings; Animal record | JSON; resolved as `Sire` name in CSV (not the id) |
| Dam (Doe) | `damId` | `breedings.dam_id` (`:154`) | TEXT animal id | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; `pedigreeAnalytics.ts:822`; `AnimalProfileView.tsx:264`; Growth | JSON; resolved as `Dam` name in CSV (not the id) |
| Sire name | `sireName` | `breedings.sire_name` (`:155`) | TEXT snapshot name | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger rows | JSON; `Sire` CSV |
| Dam name | `damName` | `breedings.dam_name` (`:156`) | TEXT snapshot name | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger rows | JSON; `Dam` CSV |
| Breeding Date | `bredDateIso` | `breedings.bred_date_iso` (`:157`) | TEXT `YYYY-MM-DD` | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger; Calendar | JSON; `Bred_Date` CSV |
| Due date | `expectedDueDateIso` | `breedings.expected_due_date_iso` (`:158`) | TEXT `YYYY-MM-DD` | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger; Calendar | JSON; `Due_Date` CSV |
| Kindling date | `actualBirthDateIso` | `breedings.actual_birth_date_iso` (`:159`) | TEXT `YYYY-MM-DD` or `''` | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger; Calendar | JSON; `Kindled_Date` CSV |
| Projected COI % | `projectedCoiPercent` | `breedings.projected_coi_percent` (`:160`) | REAL percent (0–100) | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger COI label; pedigree maths | JSON; no CSV |
| Live | `liveCount` | `breedings.live_count` (`:161`) | INTEGER count | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; `BreedingLedgerSection.tsx:186-190`; Growth survival; litters | JSON; `Live_Born` CSV |
| Stillborn | `stillbornCount` | `breedings.stillborn_count` (`:162`) | INTEGER count | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; `BreedingLedgerSection.tsx:186-190`; Growth | JSON; `Stillborn` CSV |
| Fostered | `fosteredCount` | `breedings.fostered_count` (`:163`) | INTEGER count | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger | JSON; `Fostered` CSV |
| Weaned | `weanedCount` | `breedings.weaned_count` (`:164`) | INTEGER count | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; `BreedingLedgerSection.tsx:153,186-190,227`; Growth survival | JSON; `Weaned` CSV |
| Weaned date | `weanedDateIso` | `breedings.weaned_date_iso` (`:165`) | TEXT `YYYY-MM-DD` or `''`, default `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; weaning outcome | JSON; no CSV |
| Offspring created | `offspringCreated` | `breedings.offspring_created` (`:166`) | INTEGER 0/1 | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; kindling outcome guard | JSON; no CSV |
| Status | `status` | `breedings.status` (`:167`) | TEXT enum (BreedingStatus) | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger; Growth settled-litter checks | JSON; `Status` CSV |
| Service fee | `serviceFeeCents` | `breedings.service_fee_cents` (`:168`) | INTEGER cents, default 0 | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; kindling fee field | JSON; no CSV |
| Service fee direction | `serviceFeeDirection` | `breedings.service_fee_direction` (`:169`) | TEXT enum, default `none` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; fee field | JSON; no CSV |
| Ultrasound date | `ultrasoundDateIso` | `breedings.ultrasound_date_iso` (`:170`) | TEXT `YYYY-MM-DD` or `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Ultrasound result | `ultrasoundResult` | `breedings.ultrasound_result` (`:171`) | TEXT enum or `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Ultrasound fetal count | `ultrasoundFetalCount` | `breedings.ultrasound_fetal_count` (`:172`) | INTEGER count, default 0 | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Ultrasound projected due | `ultrasoundProjectedDueIso` | `breedings.ultrasound_projected_due_iso` (`:173`) | TEXT `YYYY-MM-DD` or `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Palpation date | `palpationDateIso` | `breedings.palpation_date_iso` (`:174`) | TEXT `YYYY-MM-DD` or `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Palpation result | `palpationResult` | `breedings.palpation_result` (`:175`) | TEXT enum or `''` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; breeding panel | JSON; no CSV |
| Litter weight milestones (container) | `litterWeightMilestones` | `breedings.litter_weight_milestones_json` (`:176`) | TEXT JSON array, default `[]` | Default | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow` `sqliteRowMappers.ts:625-668`; Growth growth chart | JSON; no CSV |
| Notes | `notes` | `breedings.notes` (`:177`) | TEXT | Yes | breeding; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; ledger | JSON; `Notes` CSV |
| No keeper label (system) | `createdAt` | `breedings.created_at` (`:178`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; sorting/merge | JSON; no CSV |
| No keeper label (system) | `updatedAt` | `breedings.updated_at` (`:179`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:351-390` | `mapBreedingRow`; merge | JSON; no CSV |

**Fields inside `litter_weight_milestones_json`** (`herdRecords.ts:155-165`; normalizer
`herdRecords.ts:168-220`; no separate SQLite column for each):

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Milestone label | `label` | `breedings.litter_weight_milestones_json[].label` | TEXT, default `"<ageDays>-Day Check"` | Default | breeding; `herdRecords.ts:168-220` | litter weigh-in reads (`GrowthAndSurvivalLab.tsx`) | JSON; no CSV |
| Age (days) | `ageDays` | `...json[].ageDays` | INTEGER days (0–1000) | Yes | breeding; `herdRecords.ts:168-220` | Growth age maths | JSON; no CSV |
| Date | `dateIso` | `...json[].dateIso` | TEXT `YYYY-MM-DD`, optional | No | breeding; `herdRecords.ts:168-220` | litter weigh-in | JSON; no CSV |
| Live count | `liveCount` | `...json[].liveCount` | INTEGER, optional | No | breeding; `herdRecords.ts:168-220` | averaging total/avg weight | JSON; no CSV |
| Total weight | `totalWeightGrams` | `...json[].totalWeightGrams` | INTEGER grams | Yes | breeding; `herdRecords.ts:168-220` | growth charts | JSON; no CSV |
| Average weight | `avgWeightGrams` | `...json[].avgWeightGrams` | INTEGER grams, optional | No | breeding; `herdRecords.ts:168-220` | growth charts | JSON; no CSV |
| Notes | `notes` | `...json[].notes` | TEXT, optional | No | breeding; `herdRecords.ts:168-220` | no screen read verified | JSON; no CSV |

### 4. Weights, care journal and health logs — table `care_logs`

DDL `src/storage/sqliteSchema.ts:198-221` (22 columns); type `CareLog`
(`src/domain/models/herdRecords.ts:281-320`); owner writer `upsertCareLogRow`
(`src/storage/sqliteRowWriters.ts:415-447`); reader `mapCareLogRow`
(`src/storage/sqliteRowMappers.ts:690-716`) and snapshot query `sqliteSnapshotReaders.ts:202-204`.
UI readers: Care Journal `HerdCareJournal.tsx:542-567,584-586`; Growth weight/survival series
(`GrowthAndSurvivalLab.tsx:156-185`); Bench weight checks (`BenchScreen.tsx:450,980-999`).

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `id` | `care_logs.id` (`sqliteSchema.ts:199`) | TEXT UUID | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow` `sqliteRowMappers.ts:690-716`; `sqliteSnapshotReaders.ts:202-204` | JSON; no CSV |
| Species | `species` | `care_logs.species` (`:200`) | TEXT species name | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; scoping | JSON; no CSV |
| Animal | `animalId` | `care_logs.animal_id` (`:201`) | TEXT animal id | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal per-animal filter; Growth | JSON; no CSV |
| Entry date | `dateIso` | `care_logs.date_iso` (`:202`) | TEXT `YYYY-MM-DD` | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal; Growth charts | JSON; no CSV |
| Care or weight log entry type | `type` | `care_logs.type` (`:203`) | TEXT enum (Weight Check, Palpation, Ultrasound, Health / Vet, Health Score / BCS, Grooming & Hoof, Journal Note) | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal; Growth | JSON; no CSV |
| Short summary | `title` | `care_logs.title` (`:204`) | TEXT | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal | JSON; no CSV |
| Weight | `weightGrams` | `care_logs.weight_grams` (`:205`) | INTEGER grams | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:584-586`; `GrowthAndSurvivalLab.tsx:156-185` | JSON; no CSV |
| Show leg earned | `showLegEarned` | `care_logs.show_leg_earned` (`:206`) | INTEGER 0/1 | Yes | e-legs (hidden) / herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Animal record `+1 Leg` readout; E-Legs checkbox when enabled | JSON; no CSV |
| Medication name | `medicationName` | `care_logs.medication_name` (`:207`) | TEXT, default `''` | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:559-560`; withdrawal warning `AnimalProfileView.tsx:353` | JSON; no CSV |
| Dosage | `dosage` | `care_logs.dosage` (`:208`) | TEXT, default `''` | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:559-560` | JSON; no CSV |
| Route | `administrationRoute` | `care_logs.administration_route` (`:209`) | TEXT, default `''` | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:559-560` | JSON; no CSV |
| Withdrawal days | `withdrawalDays` | `care_logs.withdrawal_days` (`:210`) | INTEGER days, default 0 | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:562-563`; warning `AnimalProfileView.tsx:353` | JSON; no CSV |
| Withdrawal clear date | `withdrawalClearDateIso` | `care_logs.withdrawal_clear_date_iso` (`:211`) | TEXT `YYYY-MM-DD` or `''` | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:562-563` | JSON; no CSV |
| Body condition score (BCS) | `bodyConditionScore` | `care_logs.body_condition_score` (`:212`) | REAL score, default 0 | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:549,565` | JSON; no CSV |
| Body condition scale | `bodyConditionScale` | `care_logs.body_condition_scale` (`:213`) | INTEGER 5 or 9, default 0 (old entries read 1–5) | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:565` | JSON; no CSV |
| FAMACHA eye score | `famachaScore` | `care_logs.famacha_score` (`:214`) | INTEGER score, default 0 | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:566` | JSON; no CSV |
| Fecal egg count (EPG) | `fecalEggCount` | `care_logs.fecal_egg_count` (`:215`) | INTEGER eggs per gram, default 0 | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; `HerdCareJournal.tsx:567` | JSON; no CSV |
| Ultrasound result | `ultrasoundResult` | `care_logs.ultrasound_result` (`:216`) | TEXT enum or `''` | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal | JSON; no CSV |
| Ultrasound fetal count | `ultrasoundFetalCount` | `care_logs.ultrasound_fetal_count` (`:217`) | INTEGER count, default 0 | Default | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal | JSON; no CSV |
| Optional notes | `notes` | `care_logs.notes` (`:218`) | TEXT | Yes | herd; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; Care Journal | JSON; no CSV |
| No keeper label (system) | `createdAt` | `care_logs.created_at` (`:219`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; merge | JSON; no CSV |
| No keeper label (system) | `updatedAt` | `care_logs.updated_at` (`:220`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:415-447` | `mapCareLogRow`; merge | JSON; no CSV |

### 5. Tasks and Master Task List — table `workspace_tasks`

DDL `src/storage/sqliteSchema.ts:182-196` (13 columns); type `WorkspaceTask`
(`src/domain/models/herdRecords.ts:261-278`); owner writer `upsertTaskRow`
(`src/storage/sqliteRowWriters.ts:392-413`); reader `mapTaskRow`
(`src/storage/sqliteRowMappers.ts:670-688`) and snapshot query `sqliteSnapshotReaders.ts:199-200`.
UI readers: Tasks `TasksScreen.tsx:58-76`; Home Week Ahead (`HomeSpeciesScreen.tsx:645-652,729-734`);
Calendar task rows (`CalendarScreen.tsx`).

| Keeper sees | Internal field | Store | Type / units | Required | Owner (writer cite) | Other readers (cites) | Exported / formats |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No keeper label (system) | `id` | `workspace_tasks.id` (`sqliteSchema.ts:183`) | TEXT UUID | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow` `sqliteRowMappers.ts:670-688`; `sqliteSnapshotReaders.ts:199-200` | JSON; no CSV (`Linked_Animal_ID` prints linkedAnimalId, not this id) |
| Species | `species` | `workspace_tasks.species` (`:184`) | TEXT species name | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks/Home/Calendar | JSON; `Species` CSV |
| Title | `title` | `workspace_tasks.title` (`:185`) | TEXT | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; `TasksScreen.tsx:58-76` | JSON; `Title` CSV |
| Category | `category` | `workspace_tasks.category` (`:186`) | TEXT enum (TaskCategory) | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks chips | JSON; `Category` CSV |
| Priority | `priority` | `workspace_tasks.priority` (`:187`) | TEXT enum (TaskPriority) | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks chips | JSON; `Priority` CSV |
| Start date | `startDateIso` | `workspace_tasks.start_date_iso` (`:188`) | TEXT `YYYY-MM-DD` or `''`, default `''` | Default | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Calendar range | JSON; no CSV |
| Due date | `dueDateIso` | `workspace_tasks.due_date_iso` (`:189`) | TEXT `YYYY-MM-DD` or `''` | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; `TasksScreen.tsx:58-76`; Home Week Ahead; Calendar | JSON; `Due_Date` CSV |
| Linked animal | `linkedAnimalId` | `workspace_tasks.linked_animal_id` (`:190`) | TEXT animal id or `''` | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks/Animal record links | JSON; `Linked_Animal_ID` CSV |
| Linked animal name | `linkedAnimalName` | `workspace_tasks.linked_animal_name` (`:191`) | TEXT | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks list | JSON; `Linked_Animal` CSV |
| Linked breeding | `linkedBreedingId` | `workspace_tasks.linked_breeding_id` (`:192`) | TEXT breeding id or `''` | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; breeding/task links | JSON; `Linked_Breeding_ID` CSV |
| Done | `completed` | `workspace_tasks.completed` (`:193`) | INTEGER 0/1 (CSV prints Open/Completed) | Yes | tasks; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; Tasks tabs/Home | JSON; `Status` CSV |
| No keeper label (system) | `createdAt` | `workspace_tasks.created_at` (`:194`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; merge | JSON; `Created_At` CSV |
| No keeper label (system) | `updatedAt` | `workspace_tasks.updated_at` (`:195`) | TEXT ISO-8601 UTC | Yes | storage; `sqliteRowWriters.ts:392-413` | `mapTaskRow`; merge | JSON; `Updated_At` CSV |

**Type-only field:** `_rev?: number` (`herdRecords.ts:274`) has no SQLite column; JSON backup only.

### What this page did not cover (do not assume rows exist)

The **17 missing tables** in the coverage map have **no field rows here**: `species_profiles`,
`animal_photos`, `cages`, `shows`, `feed_batches`, `feed_allocations`, `ledger_entries`,
`processing_logs`, `youth_project_books`, `client_contacts`, `waitlist_entries`,
`animal_reservations`, `wool_harvests`, `mileage_logs`, `journal_entries`, `judge_clubs`,
`judge_assignments`, `judge_expenses`. The **nested JSON fields** of `shows.results_json`,
`species_profiles.milestones_json`, `breed_overrides_json`, `target_weight_curve_json`,
`crossbreed_json`, `youth_project_books.feed_logs_json`, `ledger_entries` receipt columns and the
browser-storage sync keys are also missing. Nothing in this page was inferred for those tables.

### The weight seam, seen through the dictionary

Source pages: the 2026-12-19 screen-reader findings page names the weight-unit control and its five
spoken options (`SCREEN_READER_ONE_FLOW_FRESH_EYES_2026-12-19.md:76`, citing
`src/domain/models/primitives.ts:140-146` and `src/components/AnimalEditorModal.tsx:1504-1507`),
and the 2026-12-16 one-thing-two-names page lists the weight field as misleading pair B1
(`ONE_THING_TWO_NAMES_2026-12-16.md:24-27,86`): the editor says `Weight (decimal lbs)` beside a
unit select offering `lbs / oz`, while Bench says `Weight Check (lbs)` and shows
`Current: 10 lb 9 oz`.

Against this dictionary, the seam is three facts, not a naming slip:

1. **One stored value per record, always grams.** `animals.weight_grams` is `INTEGER` grams
   (`sqliteSchema.ts:73`), written by `upsertAnimalRow` (`sqliteRowWriters.ts:206-273`) and read by
   the mapper (`sqliteRowMappers.ts:458-565`). Weight checks are a second store, also grams:
   `care_logs.weight_grams` (`sqliteSchema.ts:205`, model `herdRecords.ts:290`). There is **no**
   unit column on either row; the unit is display-only.
2. **The unit comes from two settings and a screen choice, not the record.** The workspace
   preference is `workspace_settings.preferred_unit` (`sqliteSchema.ts:18`, mapper
   `sqliteRowMappers.ts:256`, default `lbs_oz`); the species preference is
   `species_profiles.preferred_unit` (`sqliteSchema.ts:35`, **a missing table on this page**). Both
   resolve through `resolveSpeciesWeightUnit` in `csvExport.ts:38` and the form's unit select
   (`AnimalEditorModal.tsx:1504-1507`, `primitives.ts:140-146`). The same gram value is shown as
   `10 lb 9 oz` (record, `AnimalProfileView.tsx:808`), as a `Weight Check (lbs)` input (Bench,
   `BenchScreen.tsx:980-999`), as `Weight` + raw `Weight_Grams` in the Herd CSV
   (`csvExport.ts:247-248`), and as chart points (Growth, `GrowthAndSurvivalLab.tsx:156-185,788`).
3. **A screen label can therefore disagree with the value under it without changing the data.**
   "Weight (decimal lbs)" tells the keeper to type decimal pounds, but the stored value stays
   grams and the display unit still comes from settings/species. The dictionary makes the fix
   boundary obvious: change the label and the input parser/unit select (UI, `weightInput.ts:73`),
   never the store; and check `preferred_unit` in both `workspace_settings` and the missing
   `species_profiles` rows before promising one unit story to every screen.

A second seam the dictionary shows without extra tracing: **JSON backup is broader than CSV**.
`exportWorkspaceBackupJson` (`syncAndExports.ts:724-767`) carries every column above, while the
Herd CSV prints 41 of the 48 animal columns (for example `purchase_cost_cents`, `asking_price_cents`,
`sale_notes`, `cull_kind`, `needs_fix_later` and the offload fields have no CSV column), and the
care log table has no CSV writer at all. A field a backup carries but an export drops is normal
here; the per-row **Exported / formats** column is where to check before promising a file.

## PART 2 — FOR AI / DEVELOPERS

- **Base and branch:** `origin/main` `cd876c1aa` (fetched 2026-12-19); branch
  `freebuff/eb1817f7da4c6597e81cca3a`. Docs only; app code untouched.
- **Schema source of truth:** `src/storage/sqliteSchema.ts` — 23 tables, 465 columns
  (`CREATE TABLE` counts by table were computed from the DDL; the six covered tables are
  `workspace_settings` 13, `animals` 48, `breedings` 29, `care_logs` 22, `workspace_tasks` 13, and
  the missing ones carry the counts in the coverage map). Schema version is `18`
  (`src/storage/webSqliteSchema.ts:17`); `applySchemaMigrations` is forward-only
  `ALTER TABLE ... ADD COLUMN` (`webSqliteSchema.ts:135-235`).
- **Model source of truth:** `src/domain/models/herdRecords.ts:29-106` (`Animal`), `:155-165`
  (`LitterWeightMilestone`), `:223-259` (`BreedingRecord`), `:261-278` (`WorkspaceTask`),
  `:281-320` (`CareLog`); `src/domain/models/settingsAndSpecies.ts:288-353` (`WorkspaceSettings`).
  Type-only fields not in SQLite: `_rev` on each record, `Animal.deletedAtIso`,
  `Animal.importShowName`, `Animal.importShowAward` (`herdRecords.ts:38,45,52-55,100`).
- **Persistence path:** writes go through `upsertSettingsRow` (`sqliteRowWriters.ts:108-168`),
  `upsertAnimalRow` (`:206-273`), `upsertBreedingRow` (`:351-390`), `upsertTaskRow` (`:392-413`)
  and `upsertCareLogRow` (`:415-447`); reads go through `mapSettingsRow` (`sqliteRowMappers.ts:199-380`),
  `mapAnimalRow` (`:458-565`), `mapBreedingRow` (`:625-668`), `mapTaskRow` (`:670-688`) and
  `mapCareLogRow` (`:690-716`), called from `sqliteSnapshotReaders.ts:160,170-172,194-204`.
- **Backup and restore path:** `exportWorkspaceBackupJson` (`syncAndExports.ts:724-767`),
  `generateWorkspaceBackupJsonChunks` (`:772-830`); restore readers in
  `workspaceBackupParsing.ts:181,381,484,640,895`.
- **CSV writers in this pass:** `exportAnimalsCsv` (`csvExport.ts:167-279`, headers `:100-141`),
  `exportTasksCsv` (`:289-318`, headers `:286-287`), `exportBreedingsCsv` (`:325-351`, headers
  `:320-321`). Care logs: no CSV writer found.
- **Row rule:** every row's *Owner* repeats the writer function range for its table; every row's
  *Other readers* names the mapper (and snapshot query) plus any screen/export line verified for
  that field. Labels are the exact visible strings where a screen label was verified; otherwise
  the row says `No keeper label`. `Required` is the DDL rule only (`NOT NULL` without default =
  `Yes`; `NOT NULL` with default = `Default`; no column = `No`), not a claim about which form
  field the UI marks with `*`.
- **Counts:** 136 field rows on this page (125 physical columns of six tables + 4 type-only
  `Animal` fields + 7 `LitterWeightMilestone` JSON fields). Missing on this page: 17 tables and
  their JSON/browser stores, as listed in the coverage map; the page states that plainly.
- **Seam sources:** `docs/agent/findings/SCREEN_READER_ONE_FLOW_FRESH_EYES_2026-12-19.md:76`;
  `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md:24-27,86`;
  `src/domain/models/primitives.ts:140-146`; `src/domain/models/weightInput.ts:73`;
  `src/components/AnimalEditorModal.tsx:1504-1507`; `src/components/herd/AnimalProfileView.tsx:808`;
  `src/components/BenchScreen.tsx:980-999,1403`; `src/components/GrowthAndSurvivalLab.tsx:156-185,788`;
  `src/domain/csvExport.ts:247-248`.
- **Gaps to close in a later turn:** species profiles (25 cols); photos (16); cages (17); shows
  (12 + results JSON); feed (44 across two tables); economics and mileage (80 across four tables);
  CRM (61 across three tables); journal and judge (71 across four tables); wool (14); browser
  storage sync/backup keys; `workspace_settings.extra_settings_json` subkeys; nested JSON fields of
  every JSON column.
- **No app code, tests, fixtures, gates, ceilings, budgets, prompts, `release.yml`, live deploy
  files or `AskKim/Pedigree` were changed.** The changes are this page, one row in each README,
  the `chats` wire entry and the rebuilt wire index.
