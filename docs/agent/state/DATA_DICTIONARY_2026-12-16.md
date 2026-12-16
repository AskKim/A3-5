SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Data dictionary — every stored field, its module and its store

**Last-Edited Timestamp:** 2026-12-16

Idle-work job 29. Built from source on `origin/main` at `10664298f` (branch `job-29-data-dictionary`).
Look-and-record only: no app code, gate, ceiling, budget or count changed.

## PART 1 — FOR HUMANS

This page is the map of what the app saves. Every field in the local SQLite database, every key inside a JSON column, every field the types carry with no column, and the small browser stores beside SQLite each get one row. Each row names the code field, where it is stored, which module owns it, whether that module can be hidden, and whether it leaves the app in a backup or export and comes back on restore.

### The numbers

- **23 SQLite tables and 465 columns** in `src/storage/sqliteSchema.ts` (schema version `SQLITE_SCHEMA_VERSION = 18` in `src/storage/webSqliteSchema.ts`).
- **One database image:** OPFS `/db/pedigree_master.sqlite` on browsers with OPFS; the same image under `pedigree_master.sqlite` in IndexedDB (`pedigree_local_db`) when OPFS is not usable. `src/storage/databaseStore.ts` is the single owner of the image.
- **One JSON backup** (`src/domain/syncAndExports.ts`, `exportWorkspaceBackupJson`) writes every record array, plus settings and species profiles. `src/domain/workspaceBackupParsing.ts` reads it back on restore.
- **How the tables were checked:** every table and column was read from `sqliteSchema.ts`, every record type from `src/domain/models/*.ts`, and every mapper and writer from `sqliteRowMappers.ts` and `sqliteRowWriters.ts`. Every stored column is written by its `upsert*Row` and read by its `map*Row` except the type-only fields named below.

### How to read a row

- **Where stored** is `table.column`. A JSON column shows the key path, for example `shows.results_json[].legsEarned`. "No SQLite column" means the type carries the field but `sqliteSchema.ts`, `sqliteRowMappers.ts` and `sqliteRowWriters.ts` do not store or read it.
- **Owning module** follows `docs/agent/rules/MODULE_FIELD_HOMES.md`: a field belongs to the module that displays it. The module id and status (`active` or `hidden`) come from `MODULE_STATUS` in `src/app/moduleHiderIds.ts`. When no screen shows a field, the module that writes it is named and the row says `— no screen read found` (a grep of `src/components` and `src/hooks`, tests excluded). `shell` means a shared app screen (Settings, Home, the species header), which is not a hideable module. `storage (no hider module)` means the one-owner store (`id`, `createdAt`, `updatedAt`, `_rev`).
- **Hideable module owns it?** `Yes — hidden now` means the owner is `hidden` in `MODULE_STATUS`, so its screens are out of the keeper build while the data stays stored. Rows marked "Partly" have a display in an active screen and an input or extra control behind a hidden module.
- **Exported / backed up** names three things: `Backup` (the JSON backup file carries the record), `Restore` (the backup parser reads the value back) and `CSV` (a keeper CSV export writes the value). `CSV: no` does not mean the value is lost — it is still in the JSON backup.

### What is flagged

**1. No module owns these fields** (stored, with no screen and no feature reader found):

- `SpeciesProfile.crossbreed` and its four keys (`naming`, `muttBreed`, `autoPromote`, `pedigreeDepth`). The crossbreed controls were removed by HIDE-CROSSBREED-1 (`docs/agent/state/crossbreed-hide-1.md`); the values stay in `species_profiles.crossbreed_json` and round-trip, but no screen shows or edits them. Checked `src/components/SpeciesEditorModal.tsx`, `src/domain/crossbreedFractions.ts` (no caller in `src/components` or `src/hooks`) and the storage readers.
- `LitterWeightMilestone.notes` inside `breedings.litter_weight_milestones_json[]`. The outcome dialog saves id, age, label, live count and weights; no screen reads `notes`, and `normalizeLitterWeightMilestones` is its only reader. Checked `src/components/breeding/useBreedingBindings.tsx`, `src/components/growth/**` and `src/domain/growthAnalytics.ts`.
- `Animal.weanedDateIso` (`animals.weaned_date_iso`). The column is stored, mapped, written and restored, but no screen reads or sets it: a grep of `src/components` and `src/hooks` finds it only in `useBreeding` for `BreedingRecord.weanedDateIso`, not for Animal. It appears only in `src/domain/inputSanitization.ts`, `src/domain/animalConflicts.ts`, `src/domain/workspaceBackupParsing.ts` and the storage mapper/writer. The breeding weaning date the keeper sees on the breeding screen is `BreedingRecord.weanedDateIso`.
- `ShowAnimalResult.importShowName` and `ShowAnimalResult.importShowAward`. They sit on the type and in the restore normalizer, but `normalizeShowResults` never writes them into `shows.results_json` and no screen reads them. Checked `src/domain/showResults.ts` and `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`.
- The system fields (`id`, `createdAt`, `updatedAt`, `_rev`) are owned by the storage layer, not by any keeper module. They are not defects; they are listed so the count is honest.

**2. Fields owned by a module that can be hidden (currently hidden).** These fields are stored and backed up, but no reachable keeper screen shows them in the keeper build. The table below counts the rows that carry `Yes — hidden now`; the full list is every row with that phrase.

| Hidden module | What it owns in this dictionary |
| --- | --- |
| `shows` | ShowEvent fields and ShowAnimalResult fields in `shows.results_json`, `ShowAnimalResult.awardNotes`, the Animal edit input for `legsCount` (display stays in herd) |
| `e-legs` | `ShowELegAttachment` fields in `shows.results_json[].eLegAttachments[]` and the care-log leg checkbox (`CareLog.showLegEarned` input) |
| `genetics` | Animal `genotype`, `genotypeRaw`, `rufusLevel`, `suspectedCarrierOf`, `confirmedCarrierOf`, `clearedCarrierOf` |
| `economics` | Animal `purchaseCostCents`, all LedgerEntry, ProcessingLog and MileageLog fields |
| `feed` | All FeedBatch and FeedAllocation fields, and the five feed keys on `cages` (`feedLotName`, `feedStockRemaining`, `feedStockUnit`, `dailyRationNote`, `feedLowThreshold`) |
| `crm` | All ClientContact, WaitlistEntry and AnimalReservation fields |
| `growth` | `LitterWeightMilestone.dateIso` (derived on save; only `growthAnalytics.ts` reads it) |
| `wool` | All WoolHarvest fields and IagarbScorecard keys |
| `youth-4h-books` / `youth-ffa-books` | All YouthProjectBook fields and YouthProjectFeedLogEntry keys |
| `journal` | All JournalEntry fields |
| `judge` | All JudgeClubContact, JudgeAssignment and JudgeExpense fields |
| `cages` | All CageLocation fields except the five feed keys |
| `pedigree-cards` | The Animal editor controls for `forSale`, `askingPriceCents` and `saleNotes` (profile display stays in herd) |

**3. Missing from backup, export or restore.**

- **Not in SQLite, so not in a backup from the database:** `Animal.deletedAtIso`, `Animal.importShowName`, `Animal.importShowAward`. The backup parser reads all three (`parseWorkspaceBackupAnimals`), but `animals` has no column and `upsertAnimalRow` does not write them, so a reload from SQLite cannot hold them. `deletedAtIso` is set in memory by `buildAnimalStub` (`src/hooks/workspaceStore/useAnimalsCrud.ts`); the importer sets `importShowName` / `importShowAward` (`src/domain/importers/pedigreeImportEngine.ts`) and the SQLite writer drops them. `ShowAnimalResult.importShowName` / `importShowAward` sit on the type and in the input shape of `normalizeShowResults`, but `normalizeShowResults` never writes them into `shows.results_json` and no screen reads them (checked `src/domain/showResults.ts`, `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`).
- **In the backup file but dropped on restore (7 stored fields):**
  - `WorkspaceSettings.showShowBreederTerms`, `lastBackupMeta` (and its 3 keys), `lastRestoreMeta` (and its 3 keys), `backupReminderSnoozedUntilMs` — `parseWorkspaceBackupSettings` does not read them.
  - `SpeciesProfile.juniorAgeMonths` and `earNumberUniqueness` — `parseWorkspaceBackupSpeciesProfiles` does not read them although `species_profiles` has `junior_age_months` and `ear_number_uniqueness`.
  - `WorkspaceTask.startDateIso` (`workspace_tasks.start_date_iso`) — `parseWorkspaceBackupHerdRecords` reads `yp.startDateIso` for a youth book but never `t.startDateIso` for a task.
- **No CSV writer covers these tables** (JSON backup still carries them): AnimalPhoto, CageLocation, CareLog, ShowEvent, FeedAllocation (the feed CSV prints only an allocation count), YouthProjectBook, WoolHarvest, JournalEntry (has a CSV — see row values), JudgeClubContact, SpeciesProfile and WorkspaceSettings. The CSV writers that exist are the herd roster (`exportAnimalsCsv`), breeding history (`exportBreedingsCsv`), feed ledger (`formatFeedLedgerCsv`), economics ledger (`formatEconomicsLedgerCsv`), processing logs (`formatProcessingLogsCsv`), client / waitlist / reservation CSVs (`clientCrm.ts`), mileage (`exportMileageTaxCsv`), journal (`exportJournalCsv`) and judge assignments / expenses (`judgeNotebook.ts`). Each row says which of its fields the CSV writes.
- **`_rev` is not stored in SQLite anywhere:** no table has a `_rev` column and no mapper or writer reads or writes it. It exists in memory and in backup JSON only. This is a code fact, recorded here, not changed.

### One seam from job 11, easier to see against this dictionary

Job 11 says: "One active module, one record, followed end to end. Done when every seam where two modules disagree about a field is named." The seam chosen here is **show legs on one animal**. Three fields in three stores hold the same keeper idea, and the dictionary now puts them side by side:

| Dictionary row | Where stored | Owning module | What the keeper sees |
| --- | --- | --- | --- |
| `Animal.legsCount` | `animals.legs_count` | `herd (active)`; edit input gated by `shows` or `e-legs` | Profile "Show Legs / GC" (`src/components/herd/AnimalProfileView.tsx:845`); editor "Show Legs Won" (`src/components/AnimalEditorModal.tsx:1293-1320`) |
| `ShowAnimalResult.legsEarned` | `shows.results_json[].legsEarned` | `shows (hidden)` | "Legs Earned" in the show results editor (`src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`); profile show history `+N Legs` |
| `CareLog.showLegEarned` | `care_logs.show_leg_earned` | `shows` / `e-legs` (hidden) for the checkbox; readout in `herd` | Checkbox "Earned Official Show Leg (+1 leg) — saved with this entry" (`src/components/herd/HerdCareJournal.tsx:272-281`) and "+1 Leg" readout (`HerdCareJournal.tsx:501`) |

The disagreement: the three write paths do not update the same field.

- A show result delta is added to `animals.legs_count` by `computeShowLegDeltas` and `applyShowLegDeltasAction` (`src/domain/showResults.ts:234`, `src/hooks/workspaceStore/useShowAndFeedActions.ts:62`).
- A care-log leg is stored only in `care_logs.show_leg_earned`. `useCareLogActions.ts` says in a comment that `Animal.legsCount` is never incremented there; its weight save copies weight into the animal, its leg save does not touch `legsCount` (`src/hooks/workspaceStore/useCareLogActions.ts` around line 96). The hidden E-Legs screen writes exactly this care-log path (`src/components/ELegsScreen.tsx:207`).
- The profile displays `effectiveLegs` from `computeAnimalShowSummary`: `Math.max(Animal.legsCount, totalShowEventLegs, totalCareLogLegs)` (`src/domain/showResults.ts:398-407`). So the number the keeper reads on the profile can be higher than `Animal.legsCount` in SQLite, and two modules (`herd` display, `shows` / `e-legs` entry) disagree about which field is "the" leg count.
- `MODULE_FIELD_HOMES.md` already records Kim's ruling that legs stay a field on the animal and are not a module of their own, while the E-Legs button belongs to hidden `e-legs`. This dictionary shows how far the stored shape is from that ruling: one of the three fields is on the animal and two are in hidden-module stores.

What the dictionary makes easier: before, finding this seam meant reading three type interfaces, two SQLite tables plus one JSON column, three hooks and `showResults.ts`. Now the three rows below (search for `legsCount`, `legsEarned` and `showLegEarned`) name the field, the store, the owner and the hide state in one table. What remains is a job 11 decision (which field is the one count), not a data change made here.

### What was not proved

- No device or browser test was run for this page. It is a source reading of the schema, types, mappers, writers, parsers and CSV writers.
- The browser-store table at the end lists keys found by grep in `src/**` and their source files; value shapes were not read for every key.
- The shape of `SpeciesCrossbreedSettings` is known from its type, but no live screen exercises it.

## PART 2 — FOR AI / DEVELOPERS

### Sources read (commit `10664298f` on `origin/main`)

- `src/storage/sqliteSchema.ts` (23 tables, 465 columns), `src/storage/webSqliteSchema.ts` (`SQLITE_SCHEMA_VERSION = 18`), `src/storage/databaseStore.ts` (OPFS `/db/pedigree_master.sqlite` / IndexedDB fallback).
- `src/storage/sqliteRowMappers.ts` and `src/storage/sqliteRowWriters.ts`: every `map*Row` / `upsert*Row` pair was read; the only missing fields are the type-only ones named below and `_rev` on every record.
- `src/domain/models/herdRecords.ts`, `settingsAndSpecies.ts`, `ledgerAndModules.ts`, `clientRecords.ts`, `src/domain/calendarImportSettings.ts`, `src/domain/themePalette.ts`.
- Backup export: `src/domain/syncAndExports.ts` (`exportWorkspaceBackupJson`, `generateWorkspaceBackupJsonChunks`). Restore: `src/domain/workspaceBackupParsing.ts` and the normalizers it calls (`normalizeShowResults`, `normalizeLitterWeightMilestones`, `normalizeYouthProjectFeedLogs`, `normalizeIagarbScorecard`, `normalizeWoolHarvest`, `normalizeMileageLog`, `normalizeJournalEntry`, `normalizeJudge*`, `normalizeRecordStamps`).
- Exports: `src/domain/csvExport.ts`, `src/domain/feedInventory.ts`, `src/domain/economicsLedger.ts`, `src/domain/clientCrm.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`.
- Modules: `src/app/moduleHiderIds.ts` (`MODULE_STATUS`), `docs/agent/rules/MODULE_FIELD_HOMES.md`.
- Field-owner gate: `npm run verify:field-owners` → PASS, 37 editor-saved fields: 31 read by a screen, 6 declared (`_concurrentBase`, `_forceConcurrentOverwrite`, `suspectedCarrierOf`, `confirmedCarrierOf`, `clearedCarrierOf`, `purchaseCostCents`), 0 neither. That gate covers only the fields the animal editor saves; this page covers all stored fields.
- Record counts: `workspace_settings` has 13 columns, `species_profiles` 25, `animals` 48, `animal_photos` 16, `cages` 17, `breedings` 29, `workspace_tasks` 13, `care_logs` 22, `shows` 12, `feed_batches` 32, `feed_allocations` 12, `ledger_entries` 19, `processing_logs` 21, `youth_project_books` 21, `client_contacts` 14, `waitlist_entries` 19, `animal_reservations` 28, `wool_harvests` 14, `mileage_logs` 19, `journal_entries` 12, `judge_clubs` 13, `judge_assignments` 31, `judge_expenses` 15 = 465.

### WorkspaceSettings — table `workspace_settings`

Type: `src/domain/models/settingsAndSpecies.ts` (`WorkspaceSettings`); mapper `mapSettingsRow`; writer `upsertSettingsRow` (`src/storage/sqliteRowMappers.ts`, `sqliteRowWriters.ts`). Columns 13; everything else is inside `extra_settings_json` or `custom_colors_json`.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `workspace_settings.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `workspaceName` | `workspace_settings.workspace_name` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederName` | `workspace_settings.breeder_name` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `preferredUnit` | `workspace_settings.preferred_unit` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `currencyCode` | `workspace_settings.currency_code` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `defaultSpecies` | `workspace_settings.default_species` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `pinnedLandingSpecies` | `workspace_settings.pinned_landing_species` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `defaultGenerations` | `workspace_settings.default_generations` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `pedigreePreviewGenerations` | `workspace_settings.extra_settings_json.pedigreePreviewGenerations` | pedigree (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `themeMode` | `workspace_settings.theme_mode` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `customColors` | `workspace_settings.custom_colors_json` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `imageOptimizationPreset` | `workspace_settings.image_optimization_preset` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `showHomeSummaryGrid` | `workspace_settings.extra_settings_json.showHomeSummaryGrid` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `workspaceNameOnboarded` | `workspace_settings.extra_settings_json.workspaceNameOnboarded` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `setupCompletedAt` | `workspace_settings.extra_settings_json.setupCompletedAt` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `initialWorkspaceMode` | `workspace_settings.extra_settings_json.initialWorkspaceMode` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ignoredTaskIds` | `workspace_settings.extra_settings_json.ignoredTaskIds` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dismissedTaskGroupKeys` | `workspace_settings.extra_settings_json.dismissedTaskGroupKeys` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dismissedMemoAlertSignatures` | `workspace_settings.extra_settings_json.dismissedMemoAlertSignatures` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `speciesHubBlockOrder` | `workspace_settings.extra_settings_json.speciesHubBlockOrder` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `speciesHerdView` | `workspace_settings.extra_settings_json.speciesHerdView` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `includePhotoOnPedigree` | `workspace_settings.extra_settings_json.includePhotoOnPedigree` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederLogoDataUrl` | `workspace_settings.extra_settings_json.breederLogoDataUrl` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederEmail` | `workspace_settings.extra_settings_json.breederEmail` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederPhone` | `workspace_settings.extra_settings_json.breederPhone` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederAddress` | `workspace_settings.extra_settings_json.breederAddress` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederLocation` | `workspace_settings.extra_settings_json.breederLocation` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederZip` | `workspace_settings.extra_settings_json.breederZip` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederCountry` | `workspace_settings.extra_settings_json.breederCountry` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breederWebsite` | `workspace_settings.extra_settings_json.breederWebsite` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `showcaseTagline` | `workspace_settings.extra_settings_json.showcaseTagline` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `calendarSync` | `workspace_settings.extra_settings_json.calendarSync` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `calendarImport` | `workspace_settings.extra_settings_json.calendarImport` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `weatherForecast` | `workspace_settings.extra_settings_json.weatherForecast` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `autoOffloadRetiredToOpfs` | `workspace_settings.extra_settings_json.autoOffloadRetiredToOpfs` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `feedTagPurgeWindowDays` | `workspace_settings.extra_settings_json.feedTagPurgeWindowDays` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `enableJudgeNotebook` | `workspace_settings.extra_settings_json.enableJudgeNotebook` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `showShowBreederTerms` | `workspace_settings.extra_settings_json.showShowBreederTerms` | shell (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `lastBackupMeta` | `workspace_settings.extra_settings_json.lastBackupMeta` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `lastRestoreMeta` | `workspace_settings.extra_settings_json.lastRestoreMeta` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `backupReminderSnoozedUntilMs` | `workspace_settings.extra_settings_json.backupReminderSnoozedUntilMs` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `updatedAt` | `workspace_settings.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

| *(column)* `extra_settings_json` | `workspace_settings.extra_settings_json` | shell (active) | No — active module | Backup: yes · Restore: see keys above · CSV: no |

**CustomThemeColors — fields inside `workspace_settings.custom_colors_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `lightPrimary` | `workspace_settings.custom_colors_json.lightPrimary` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `lightAccent` | `workspace_settings.custom_colors_json.lightAccent` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `lightMale` | `workspace_settings.custom_colors_json.lightMale` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `lightCanvas` | `workspace_settings.custom_colors_json.lightCanvas` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `lightSurface` | `workspace_settings.custom_colors_json.lightSurface` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `darkPrimary` | `workspace_settings.custom_colors_json.darkPrimary` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `darkAccent` | `workspace_settings.custom_colors_json.darkAccent` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `darkMale` | `workspace_settings.custom_colors_json.darkMale` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `darkCanvas` | `workspace_settings.custom_colors_json.darkCanvas` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `darkSurface` | `workspace_settings.custom_colors_json.darkSurface` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**CalendarSyncSettings — fields inside `workspace_settings.extra_settings_json.calendarSync`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `autoAddNewTasks` | `workspace_settings.extra_settings_json.calendarSync.autoAddNewTasks` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `includeBreedingTasks` | `workspace_settings.extra_settings_json.calendarSync.includeBreedingTasks` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `includeManualTasks` | `workspace_settings.extra_settings_json.calendarSync.includeManualTasks` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `reminderTimeLocal` | `workspace_settings.extra_settings_json.calendarSync.reminderTimeLocal` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `alarmEnabled` | `workspace_settings.extra_settings_json.calendarSync.alarmEnabled` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `alarmMinutesBefore` | `workspace_settings.extra_settings_json.calendarSync.alarmMinutesBefore` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `alarmMinutesBeforeList` | `workspace_settings.extra_settings_json.calendarSync.alarmMinutesBeforeList` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `includeAnimalPrefix` | `workspace_settings.extra_settings_json.calendarSync.includeAnimalPrefix` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `includeAnimalName` | `workspace_settings.extra_settings_json.calendarSync.includeAnimalName` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `deliveryMode` | `workspace_settings.extra_settings_json.calendarSync.deliveryMode` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `googleCalendarId` | `workspace_settings.extra_settings_json.calendarSync.googleCalendarId` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `googleCalendarName` | `workspace_settings.extra_settings_json.calendarSync.googleCalendarName` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `googleCalendarOAuthClientId` | `workspace_settings.extra_settings_json.calendarSync.googleCalendarOAuthClientId` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**CalendarImportSettings — fields inside `workspace_settings.extra_settings_json.calendarImport`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `speciesCodes` | `workspace_settings.extra_settings_json.calendarImport.speciesCodes` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `identifierField` | `workspace_settings.extra_settings_json.calendarImport.identifierField` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `pairOrder` | `workspace_settings.extra_settings_json.calendarImport.pairOrder` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `titlesHaveNoSpeciesCode` | `workspace_settings.extra_settings_json.calendarImport.titlesHaveNoSpeciesCode` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `defaultSpeciesName` | `workspace_settings.extra_settings_json.calendarImport.defaultSpeciesName` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**WeatherForecastSettings — fields inside `workspace_settings.extra_settings_json.weatherForecast`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `enabled` | `workspace_settings.extra_settings_json.weatherForecast.enabled` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `locationLabel` | `workspace_settings.extra_settings_json.weatherForecast.locationLabel` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `latitude` | `workspace_settings.extra_settings_json.weatherForecast.latitude` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `longitude` | `workspace_settings.extra_settings_json.weatherForecast.longitude` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `temperatureUnit` | `workspace_settings.extra_settings_json.weatherForecast.temperatureUnit` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `promptAnswered` | `workspace_settings.extra_settings_json.weatherForecast.promptAnswered` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**lastBackupMeta — fields inside `workspace_settings.extra_settings_json.lastBackupMeta`**

Not read back by `parseWorkspaceBackupSettings` (checked `src/domain/workspaceBackupParsing.ts`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `exportedAtIso` | `workspace_settings.extra_settings_json.lastBackupMeta.exportedAtIso` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastBackupMeta` · CSV: no |
| `format` | `workspace_settings.extra_settings_json.lastBackupMeta.format` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastBackupMeta` · CSV: no |
| `fileName` | `workspace_settings.extra_settings_json.lastBackupMeta.fileName` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastBackupMeta` · CSV: no |

**lastRestoreMeta — fields inside `workspace_settings.extra_settings_json.lastRestoreMeta`**

Not read back by `parseWorkspaceBackupSettings`; read by `src/domain/backupStatus.ts` (`lastRestoreMeta`) for backup status.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `restoredAtIso` | `workspace_settings.extra_settings_json.lastRestoreMeta.restoredAtIso` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastRestoreMeta` · CSV: no |
| `fileName` | `workspace_settings.extra_settings_json.lastRestoreMeta.fileName` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastRestoreMeta` · CSV: no |
| `format` | `workspace_settings.extra_settings_json.lastRestoreMeta.format` | backup-vault (active) | No — active module | Backup: yes · Restore: NO — parser omits `lastRestoreMeta` · CSV: no |

### SpeciesProfile — table `species_profiles`

Type: `src/domain/models/settingsAndSpecies.ts` (`SpeciesProfile`); mapper `mapSpeciesProfileRow`; writer `upsertSpeciesRow`. Columns 25; JSON columns: `example_breeds_json`, `milestones_json`, `breed_overrides_json`, `target_weight_curve_json`, `crossbreed_json`.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `species_profiles.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `name` | `species_profiles.name` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `sortOrder` | `species_profiles.sort_order` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `defaultAnimalPrefix` | `species_profiles.default_animal_prefix` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `preferredUnit` | `species_profiles.preferred_unit` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `memoText` | `species_profiles.memo_text` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `memoUpdatedAt` | `species_profiles.memo_updated_at` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `gestationDays` | `species_profiles.gestation_days` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `rebreedDaysAfterBirth` | `species_profiles.rebreed_days_after_birth` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `weanDaysAfterBirth` | `species_profiles.wean_days_after_birth` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `maturityDays` | `species_profiles.maturity_days` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `juniorAgeMonths` | `species_profiles.junior_age_months` | shell (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `birthEventLabel` | `species_profiles.birth_event_label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `maleLabel` | `species_profiles.male_label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `femaleLabel` | `species_profiles.female_label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `offspringLabel` | `species_profiles.offspring_label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `exampleBreeds` | `species_profiles.example_breeds_json` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `milestones` | `species_profiles.milestones_json` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `breedOverrides` | `species_profiles.breed_overrides_json` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `targetWeightCurve` | `species_profiles.target_weight_curve_json` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `crossbreed` | `species_profiles.crossbreed_json` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |
| `earNumberUniqueness` | `species_profiles.ear_number_uniqueness` | shell (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `recordStillbornOffspring` | `species_profiles.record_stillborn_offspring` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `species_profiles.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `species_profiles.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

**SpeciesMilestoneTemplate — fields inside `species_profiles.milestones_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `label` | `species_profiles.milestones_json[].label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `relativeTo` | `species_profiles.milestones_json[].relativeTo` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `daysOffset` | `species_profiles.milestones_json[].daysOffset` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `category` | `species_profiles.milestones_json[].category` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `priority` | `species_profiles.milestones_json[].priority` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**BreedScheduleOverride — fields inside `species_profiles.breed_overrides_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `breed` | `species_profiles.breed_overrides_json[].breed` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `gestationDays` | `species_profiles.breed_overrides_json[].gestationDays` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `weanDaysAfterBirth` | `species_profiles.breed_overrides_json[].weanDaysAfterBirth` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `rebreedDaysAfterBirth` | `species_profiles.breed_overrides_json[].rebreedDaysAfterBirth` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `maturityDays` | `species_profiles.breed_overrides_json[].maturityDays` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `milestoneOverrides` | `species_profiles.breed_overrides_json[].milestoneOverrides` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `milestoneOverrides[].label` | `species_profiles.breed_overrides_json[].milestoneOverrides[].label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `milestoneOverrides[].daysOffset` | `species_profiles.breed_overrides_json[].milestoneOverrides[].daysOffset` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**TargetWeightPoint — fields inside `species_profiles.target_weight_curve_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `ageDays` | `species_profiles.target_weight_curve_json[].ageDays` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `weightGrams` | `species_profiles.target_weight_curve_json[].weightGrams` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `label` | `species_profiles.target_weight_curve_json[].label` | shell (active) | No — active module | Backup: yes · Restore: yes · CSV: no |

**SpeciesCrossbreedSettings — fields inside `species_profiles.crossbreed_json`**

Controls removed by HIDE-CROSSBREED-1 (`docs/agent/state/crossbreed-hide-1.md`); values stay stored and round-trip, but no screen shows or edits them.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `naming` | `species_profiles.crossbreed_json.naming` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |
| `muttBreed` | `species_profiles.crossbreed_json.muttBreed` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |
| `autoPromote` | `species_profiles.crossbreed_json.autoPromote` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |
| `pedigreeDepth` | `species_profiles.crossbreed_json.pedigreeDepth` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |

### Animal — table `animals`

Type: `src/domain/models/herdRecords.ts` (`Animal`, 52 fields incl. 3 type-only + `_rev`); mapper `mapSqliteAnimalRow`; writer `upsertAnimalRow`. 48 columns; no `deleted_at_iso` and no import-show columns.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `animals.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `tattoo` | `animals.tattoo` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `name` | `animals.name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `species` | `animals.species` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `breed` | `animals.breed` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `variety` | `animals.variety` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `sex` | `animals.sex` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `status` | `animals.status` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `archived` | `animals.archived` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `deletedAtIso` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | herd (active) | No — active module | Not in SQLite — backup parser only (`parseWorkspaceBackupAnimals`); no CSV |
| `needsAttention` | `animals.needs_attention` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `ignoredConflicts` | `animals.ignored_conflicts_json` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `needsFixLater` | `animals.needs_fix_later` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `birthDateIso` | `animals.birth_date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `weanedDateIso` | `animals.weaned_date_iso` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |
| `weightGrams` | `animals.weight_grams` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `genotype` | `animals.genotype_json` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `genotypeRaw` | `animals.genotype_raw` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `rufusLevel` | `animals.rufus_level` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `suspectedCarrierOf` | `animals.suspected_carrier_of_json` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `confirmedCarrierOf` | `animals.confirmed_carrier_of_json` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `clearedCarrierOf` | `animals.cleared_carrier_of_json` | genetics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `registrationNumber` | `animals.registration_number` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `grandChampionNumber` | `animals.grand_champion_number` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `legsCount` | `animals.legs_count` | herd (active) | No — display in herd; edit input gated by hidden shows / e-legs | Backup: yes · Restore: yes · CSV: yes |
| `cageLocation` | `animals.cage_location` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `breederName` | `animals.breeder_name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `ownerName` | `animals.owner_name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `ownershipType` | `animals.ownership_type` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `culled` | `animals.culled` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `cullKind` | `animals.cull_kind` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `cullDateIso` | `animals.cull_date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `cullReason` | `animals.cull_reason` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `deceasedDateIso` | `animals.deceased_date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `deathCause` | `animals.death_cause` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `soldDateIso` | `animals.sold_date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `salePriceCents` | `animals.sale_price_cents` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `purchaseCostCents` | `animals.purchase_cost_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `buyerName` | `animals.buyer_name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `forSale` | `animals.for_sale` | herd (active) | No — profile display in herd; edit control in hidden pedigree-cards | Backup: yes · Restore: yes · CSV: no |
| `askingPriceCents` | `animals.asking_price_cents` | herd (active) | No — profile display in herd; edit control in hidden pedigree-cards | Backup: yes · Restore: yes · CSV: no |
| `saleNotes` | `animals.sale_notes` | herd (active) | No — profile display in herd; edit control in hidden pedigree-cards | Backup: yes · Restore: yes · CSV: no |
| `sireId` | `animals.sire_id` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `damId` | `animals.dam_id` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `animals.notes` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `importShowName` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | csv-importer (active) | No — active module | Not in SQLite — importer and backup parser only; no CSV |
| `importShowAward` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | csv-importer (active) | No — active module | Not in SQLite — importer and backup parser only; no CSV |
| `offloadedColdKey` | `animals.offloaded_cold_key` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `offloadedAtIso` | `animals.offloaded_at_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `animals.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `animals.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: yes |

### AnimalPhoto — table `animal_photos`

Type: `src/domain/models/herdRecords.ts` (`AnimalPhoto`); mapper `mapAnimalPhotoRow`; writer `upsertAnimalPhotoRow`. 16 columns; photo bytes are compressed data URLs stored in the row and also carried in the JSON backup.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `animal_photos.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `animal_photos.species` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `animalId` | `animal_photos.animal_id` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `isPrimary` | `animal_photos.is_primary` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `sortOrder` | `animal_photos.sort_order` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `caption` | `animal_photos.caption` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `originalFileName` | `animal_photos.original_file_name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `mimeType` | `animal_photos.mime_type` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `width` | `animal_photos.width` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `height` | `animal_photos.height` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `originalBytes` | `animal_photos.original_bytes` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `storedBytes` | `animal_photos.stored_bytes` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `thumbnailDataUrl` | `animal_photos.thumbnail_data_url` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dataUrl` | `animal_photos.data_url` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `animal_photos.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `animal_photos.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### CageLocation — table `cages`

Type: `src/domain/models/herdRecords.ts` (`CageLocation`); mapper `mapCageRow`; writer `upsertCageRow`. 17 columns. The Cages module is hidden (`HIDE-CAGES-1`); the five feed fields are gated by the hidden `feed` module inside the Cages screens.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `cages.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `cages.species` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `label` | `cages.label` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `section` | `cages.section` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `capacity` | `cages.capacity` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `cages.notes` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `unitType` | `cages.unit_type` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedLotName` | `cages.feed_lot_name` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedStockRemaining` | `cages.feed_stock_remaining` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedStockUnit` | `cages.feed_stock_unit` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `dailyRationNote` | `cages.daily_ration_note` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedLowThreshold` | `cages.feed_low_threshold` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `maintenanceIntervalDays` | `cages.maintenance_interval_days` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `maintenanceTaskLabel` | `cages.maintenance_task_label` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `lastMaintenanceDateIso` | `cages.last_maintenance_date_iso` | cages (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `cages.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `cages.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### BreedingRecord — table `breedings`

Type: `src/domain/models/herdRecords.ts` (`BreedingRecord`); mapper `mapBreedingRow`; writer `upsertBreedingRow`. 29 columns. Breeding CSV writes 12 fields (`BREEDING_CSV_HEADERS` in `src/domain/csvExport.ts`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `breedings.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `breedings.species` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `sireId` | `breedings.sire_id` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `damId` | `breedings.dam_id` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `sireName` | `breedings.sire_name` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `damName` | `breedings.dam_name` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `bredDateIso` | `breedings.bred_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `expectedDueDateIso` | `breedings.expected_due_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `actualBirthDateIso` | `breedings.actual_birth_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `projectedCoiPercent` | `breedings.projected_coi_percent` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `liveCount` | `breedings.live_count` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `stillbornCount` | `breedings.stillborn_count` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `fosteredCount` | `breedings.fostered_count` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `weanedCount` | `breedings.weaned_count` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `weanedDateIso` | `breedings.weaned_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `offspringCreated` | `breedings.offspring_created` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `status` | `breedings.status` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `serviceFeeCents` | `breedings.service_fee_cents` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `serviceFeeDirection` | `breedings.service_fee_direction` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundDateIso` | `breedings.ultrasound_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundResult` | `breedings.ultrasound_result` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundFetalCount` | `breedings.ultrasound_fetal_count` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundProjectedDueIso` | `breedings.ultrasound_projected_due_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `palpationResult` | `breedings.palpation_result` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `palpationDateIso` | `breedings.palpation_date_iso` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `litterWeightMilestones` | `breedings.litter_weight_milestones_json` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `notes` | `breedings.notes` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `breedings.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `breedings.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

**LitterWeightMilestone — fields inside `breedings.litter_weight_milestones_json`**

The breeding outcome dialog reads and saves id, ageDays, label, liveCount, totalWeightGrams and avgWeightGrams (`useBreedingBindings.tsx`); it derives `dateIso` from the birth date and age. No screen reads `notes`.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `breedings.litter_weight_milestones_json[].id` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ageDays` | `breedings.litter_weight_milestones_json[].ageDays` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dateIso` | `breedings.litter_weight_milestones_json[].dateIso` | growth (hidden) — derived on save | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `label` | `breedings.litter_weight_milestones_json[].label` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `liveCount` | `breedings.litter_weight_milestones_json[].liveCount` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `totalWeightGrams` | `breedings.litter_weight_milestones_json[].totalWeightGrams` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `avgWeightGrams` | `breedings.litter_weight_milestones_json[].avgWeightGrams` | breeding (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `notes` | `breedings.litter_weight_milestones_json[].notes` | None found — see flags | n/a — no screen | Backup: yes · Restore: yes · CSV: no |

### WorkspaceTask — table `workspace_tasks`

Type: `src/domain/models/herdRecords.ts` (`WorkspaceTask`); mapper `mapTaskRow`; writer `upsertTaskRow`. 13 columns, including `start_date_iso`.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `workspace_tasks.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `workspace_tasks.species` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `title` | `workspace_tasks.title` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `category` | `workspace_tasks.category` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `priority` | `workspace_tasks.priority` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `startDateIso` | `workspace_tasks.start_date_iso` | tasks (active) | No — active module | Backup: yes · Restore: NO — parser omits it · CSV: no |
| `dueDateIso` | `workspace_tasks.due_date_iso` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `linkedAnimalId` | `workspace_tasks.linked_animal_id` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `linkedAnimalName` | `workspace_tasks.linked_animal_name` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `linkedBreedingId` | `workspace_tasks.linked_breeding_id` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `completed` | `workspace_tasks.completed` | tasks (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `workspace_tasks.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `workspace_tasks.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### CareLog — table `care_logs`

Type: `src/domain/models/herdRecords.ts` (`CareLog`); mapper `mapCareLogRow`; writer `upsertCareLogRow`. 22 columns. The show-leg checkbox and header text are gated by `isAppRouteEnabled('shows') || isAppRouteEnabled('e-legs')` (`HerdCareJournal.tsx:139,272`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `care_logs.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `care_logs.species` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `animalId` | `care_logs.animal_id` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dateIso` | `care_logs.date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `type` | `care_logs.type` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `title` | `care_logs.title` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `weightGrams` | `care_logs.weight_grams` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `showLegEarned` | `care_logs.show_leg_earned` | shows / e-legs (hidden) — input gated; "+1 Leg" readout in herd | Partly — input hidden; readout visible in herd | Backup: yes · Restore: yes · CSV: no |
| `medicationName` | `care_logs.medication_name` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `dosage` | `care_logs.dosage` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `administrationRoute` | `care_logs.administration_route` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `withdrawalDays` | `care_logs.withdrawal_days` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `withdrawalClearDateIso` | `care_logs.withdrawal_clear_date_iso` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `bodyConditionScore` | `care_logs.body_condition_score` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `bodyConditionScale` | `care_logs.body_condition_scale` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `famachaScore` | `care_logs.famacha_score` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `fecalEggCount` | `care_logs.fecal_egg_count` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundResult` | `care_logs.ultrasound_result` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `ultrasoundFetalCount` | `care_logs.ultrasound_fetal_count` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `notes` | `care_logs.notes` | herd (active) | No — active module | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `care_logs.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `care_logs.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### ShowEvent — table `shows`

Type: `src/domain/models/herdRecords.ts` (`ShowEvent`, `ShowAnimalResult`, `ShowELegAttachment`); mapper `mapShowRow`; writer `upsertShowRow` (normalizes results). 12 columns; `entered_animal_ids_json` and `results_json` are JSON arrays. The Shows module is hidden.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `shows.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `shows.species` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `name` | `shows.name` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `location` | `shows.location` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `sanctioningBody` | `shows.sanctioning_body` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `eventDateIso` | `shows.event_date_iso` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `entryDeadlineIso` | `shows.entry_deadline_iso` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `enteredAnimalIds` | `shows.entered_animal_ids_json` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `results` | `shows.results_json` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `shows.notes` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `shows.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `shows.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

**ShowAnimalResult — fields inside `shows.results_json`**

`normalizeShowResults` (`src/domain/showResults.ts`) keeps `awardNotes` but never writes `importShowName` / `importShowAward`.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `animalId` | `shows.results_json[].animalId` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `classPlacement` | `shows.results_json[].classPlacement` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `awards` | `shows.results_json[].awards` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `judgeName` | `shows.results_json[].judgeName` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `judgeNotes` | `shows.results_json[].judgeNotes` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `legsEarned` | `shows.results_json[].legsEarned` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `pointsEarned` | `shows.results_json[].pointsEarned` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `legCertificateNumber` | `shows.results_json[].legCertificateNumber` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `eLegAttachments` | `shows.results_json[].eLegAttachments` | shows (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `importShowName` | `Not stored — normalizeShowResults drops it` | shows (hidden) | Yes — hidden now | Not stored — no JSON key |
| `importShowAward` | `Not stored — normalizeShowResults drops it` | shows (hidden) | Yes — hidden now | Not stored — no JSON key |
| `awardNotes` | `shows.results_json[].awardNotes` | shows (hidden) — no screen read found | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |

**ShowELegAttachment — fields inside `shows.results_json[].eLegAttachments`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `shows.results_json[].eLegAttachments[].id` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `fileName` | `shows.results_json[].eLegAttachments[].fileName` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `mimeType` | `shows.results_json[].eLegAttachments[].mimeType` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `width` | `shows.results_json[].eLegAttachments[].width` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `height` | `shows.results_json[].eLegAttachments[].height` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `storedBytes` | `shows.results_json[].eLegAttachments[].storedBytes` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `thumbnailDataUrl` | `shows.results_json[].eLegAttachments[].thumbnailDataUrl` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `dataUrl` | `shows.results_json[].eLegAttachments[].dataUrl` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `caption` | `shows.results_json[].eLegAttachments[].caption` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `addedAtIso` | `shows.results_json[].eLegAttachments[].addedAtIso` | shows / e-legs (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |

### FeedBatch — table `feed_batches`

Type: `src/domain/models/herdRecords.ts` (`FeedBatch`); mapper `mapFeedBatchRow`; writer `upsertFeedBatchRow`. 32 columns. Feed ledger CSV (`formatFeedLedgerCsv`) writes 21 of them; the OCR and tag-photo detail fields are not in it.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `feed_batches.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `feed_batches.species` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `brand` | `feed_batches.brand` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `productName` | `feed_batches.product_name` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `lotNumber` | `feed_batches.lot_number` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `millCode` | `feed_batches.mill_code` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `manufactureDateIso` | `feed_batches.manufacture_date_iso` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `purchaseDateIso` | `feed_batches.purchase_date_iso` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `bagCount` | `feed_batches.bag_count` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `bagWeightValue` | `feed_batches.bag_weight_value` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `bagWeightUnit` | `feed_batches.bag_weight_unit` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `totalQuantity` | `feed_batches.total_quantity` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `remainingQuantity` | `feed_batches.remaining_quantity` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `lowStockThreshold` | `feed_batches.low_stock_threshold` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `totalCostCents` | `feed_batches.total_cost_cents` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `supplierName` | `feed_batches.supplier_name` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `proteinPercent` | `feed_batches.protein_percent` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `feed_batches.notes` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `tagPhotoDataUrl` | `feed_batches.tag_photo_data_url` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as tag photo status) |
| `tagPhotoThumbnailDataUrl` | `feed_batches.tag_photo_thumbnail_data_url` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `tagPhotoMimeType` | `feed_batches.tag_photo_mime_type` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `tagPhotoBytes` | `feed_batches.tag_photo_bytes` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `tagPhotoCapturedDateIso` | `feed_batches.tag_photo_captured_date_iso` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as tag photo status) |
| `tagPhotoPurgedAtIso` | `feed_batches.tag_photo_purged_at_iso` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as tag photo status) |
| `tagPhotoBytesReclaimed` | `feed_batches.tag_photo_bytes_reclaimed` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `ocrRawText` | `feed_batches.ocr_raw_text` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `ocrConfidence` | `feed_batches.ocr_confidence` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `ocrManualOverride` | `feed_batches.ocr_manual_override` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `recallFlagged` | `feed_batches.recall_flagged` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as recall status) |
| `recallNote` | `feed_batches.recall_note` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as recall status) |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `feed_batches.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `feed_batches.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### FeedAllocation — table `feed_allocations`

Type: `src/domain/models/herdRecords.ts` (`FeedAllocation`); mapper `mapFeedAllocationRow`; writer `upsertFeedAllocationRow`. 12 columns. The feed ledger CSV prints only an allocation count per batch (`allocCountByBatch`), not the allocation fields.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `feed_allocations.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no (count only) |
| `species` | `feed_allocations.species` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `feedBatchId` | `feed_allocations.feed_batch_id` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `targetType` | `feed_allocations.target_type` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `targetId` | `feed_allocations.target_id` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `targetLabel` | `feed_allocations.target_label` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `dateIso` | `feed_allocations.date_iso` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `quantity` | `feed_allocations.quantity` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `unit` | `feed_allocations.unit` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `notes` | `feed_allocations.notes` | feed (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no (count only) |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `feed_allocations.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no (count only) |
| `updatedAt` | `feed_allocations.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no (count only) |

### LedgerEntry — table `ledger_entries`

Type: `src/domain/models/ledgerAndModules.ts` (`LedgerEntry`); mapper `mapLedgerEntryRow`; writer `upsertLedgerEntryRow`. 19 columns. Economics ledger CSV writes 13 of them; `linkedFeedBatchId` and receipt mime/bytes are not in the CSV.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `ledger_entries.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `ledger_entries.species` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `dateIso` | `ledger_entries.date_iso` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `entryType` | `ledger_entries.entry_type` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `category` | `ledger_entries.category` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `amountCents` | `ledger_entries.amount_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `title` | `ledger_entries.title` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `vendorOrParty` | `ledger_entries.vendor_or_party` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedAnimalId` | `ledger_entries.linked_animal_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedBreedingId` | `ledger_entries.linked_breeding_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedFeedBatchId` | `ledger_entries.linked_feed_batch_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `linkedProjectId` | `ledger_entries.linked_project_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `receiptPhotoDataUrl` | `ledger_entries.receipt_photo_data_url` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as "Has Receipt Photo") |
| `receiptPhotoThumbnailDataUrl` | `ledger_entries.receipt_photo_thumbnail_data_url` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as "Has Receipt Photo") |
| `receiptPhotoMimeType` | `ledger_entries.receipt_photo_mime_type` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `receiptPhotoBytes` | `ledger_entries.receipt_photo_bytes` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `ledger_entries.notes` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `ledger_entries.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `ledger_entries.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### ProcessingLog — table `processing_logs`

Type: `src/domain/models/ledgerAndModules.ts` (`ProcessingLog`); mapper `mapProcessingLogRow`; writer `upsertProcessingLogRow`. 21 columns. Processing CSV writes 16 of them.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `processing_logs.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `processing_logs.species` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `title` | `processing_logs.title` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedAnimalId` | `processing_logs.linked_animal_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `linkedBreedingId` | `processing_logs.linked_breeding_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `scheduledDateIso` | `processing_logs.scheduled_date_iso` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `harvestDateIso` | `processing_logs.harvest_date_iso` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `status` | `processing_logs.status` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `animalCount` | `processing_logs.animal_count` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `liveWeightGrams` | `processing_logs.live_weight_grams` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `dressedWeightGrams` | `processing_logs.dressed_weight_grams` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `dressOutPercent` | `processing_logs.dress_out_percent` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `peltCount` | `processing_logs.pelt_count` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `peltGrade` | `processing_logs.pelt_grade` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `peltColorNotes` | `processing_logs.pelt_color_notes` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `processingCostCents` | `processing_logs.processing_cost_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `meatValueCents` | `processing_logs.meat_value_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `peltValueCents` | `processing_logs.pelt_value_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `processing_logs.notes` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `processing_logs.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `processing_logs.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### YouthProjectBook — table `youth_project_books`

Type: `src/domain/models/ledgerAndModules.ts` (`YouthProjectBook`); mapper `mapYouthProjectBookRow`; writer `upsertYouthProjectBookRow`. 21 columns; `feed_logs_json` holds `YouthProjectFeedLogEntry[]`. The row's `organization` picks which hidden book module shows it (`ProjectsTab.tsx:109-114`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `youth_project_books.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `youth_project_books.species` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `organization` | `youth_project_books.organization` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `projectTitle` | `youth_project_books.project_title` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `memberName` | `youth_project_books.member_name` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clubOrChapter` | `youth_project_books.club_or_chapter` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `leaderOrAdvisor` | `youth_project_books.leader_or_advisor` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `projectYear` | `youth_project_books.project_year` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `startDateIso` | `youth_project_books.start_date_iso` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `endDateIso` | `youth_project_books.end_date_iso` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `status` | `youth_project_books.status` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `linkedAnimalIds` | `youth_project_books.linked_animal_ids_json` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `linkedBreedingIds` | `youth_project_books.linked_breeding_ids_json` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `startingInventoryValueCents` | `youth_project_books.starting_inventory_value_cents` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `endingInventoryValueCents` | `youth_project_books.ending_inventory_value_cents` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedLogs` | `youth_project_books.feed_logs_json` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `goalsAndReflection` | `youth_project_books.goals_and_reflection` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `showAndCommunityNotes` | `youth_project_books.show_and_community_notes` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `youth_project_books.notes` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `youth_project_books.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `youth_project_books.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

**YouthProjectFeedLogEntry — fields inside `youth_project_books.feed_logs_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `youth_project_books.feed_logs_json[].id` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `dateIso` | `youth_project_books.feed_logs_json[].dateIso` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feedType` | `youth_project_books.feed_logs_json[].feedType` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `quantity` | `youth_project_books.feed_logs_json[].quantity` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `unit` | `youth_project_books.feed_logs_json[].unit` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `costCents` | `youth_project_books.feed_logs_json[].costCents` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `linkedFeedBatchId` | `youth_project_books.feed_logs_json[].linkedFeedBatchId` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `youth_project_books.feed_logs_json[].notes` | youth-4h-books / youth-ffa-books (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |

### ClientContact — table `client_contacts`

Type: `src/domain/models/clientRecords.ts` (`ClientContact`); mapper `mapClientContactRow`; writer `upsertClientContactRow`. 14 columns. Client CSV writes 10 of them (`formatClientsCsv`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `client_contacts.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `client_contacts.species` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `fullName` | `client_contacts.full_name` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `ranchOrHerdName` | `client_contacts.ranch_or_herd_name` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `email` | `client_contacts.email` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `phone` | `client_contacts.phone` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `preferredContact` | `client_contacts.preferred_contact` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `clientKind` | `client_contacts.client_kind` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `cityState` | `client_contacts.city_state` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `shippingAddress` | `client_contacts.shipping_address` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `tags` | `client_contacts.tags_json` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `client_contacts.notes` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `client_contacts.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `client_contacts.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### WaitlistEntry — table `waitlist_entries`

Type: `src/domain/models/clientRecords.ts` (`WaitlistEntry`); mapper `mapWaitlistEntryRow`; writer `upsertWaitlistEntryRow`. 19 columns. Waitlist CSV writes 12 fields.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `waitlist_entries.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `waitlist_entries.species` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clientId` | `waitlist_entries.client_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clientName` | `waitlist_entries.client_name` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `priorityRank` | `waitlist_entries.priority_rank` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `status` | `waitlist_entries.status` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `intent` | `waitlist_entries.intent` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `desiredBreed` | `waitlist_entries.desired_breed` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `desiredVariety` | `waitlist_entries.desired_variety` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `preferredSex` | `waitlist_entries.preferred_sex` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `preferredBreedingId` | `waitlist_entries.preferred_breeding_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `requestedByDateIso` | `waitlist_entries.requested_by_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `inquiryDateIso` | `waitlist_entries.inquiry_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `followUpDateIso` | `waitlist_entries.follow_up_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `lastContactedDateIso` | `waitlist_entries.last_contacted_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `maxBudgetCents` | `waitlist_entries.max_budget_cents` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `waitlist_entries.notes` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `waitlist_entries.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `waitlist_entries.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### AnimalReservation — table `animal_reservations`

Type: `src/domain/models/clientRecords.ts` (`AnimalReservation`); mapper `mapAnimalReservationRow`; writer `upsertAnimalReservationRow`. 28 columns. Reservation CSV writes 13 fields.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `animal_reservations.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `animal_reservations.species` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `agreementNumber` | `animal_reservations.agreement_number` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `clientId` | `animal_reservations.client_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clientName` | `animal_reservations.client_name` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `waitlistEntryId` | `animal_reservations.waitlist_entry_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `animalId` | `animal_reservations.animal_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `breedingId` | `animal_reservations.breeding_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `pickOrder` | `animal_reservations.pick_order` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `itemLabel` | `animal_reservations.item_label` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `status` | `animal_reservations.status` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `reservedDateIso` | `animal_reservations.reserved_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `holdExpiresDateIso` | `animal_reservations.hold_expires_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `totalPriceCents` | `animal_reservations.total_price_cents` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `depositRequiredCents` | `animal_reservations.deposit_required_cents` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `depositPaidCents` | `animal_reservations.deposit_paid_cents` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `depositDueDateIso` | `animal_reservations.deposit_due_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `depositPaidDateIso` | `animal_reservations.deposit_paid_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `pickupScheduledDateIso` | `animal_reservations.pickup_scheduled_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `completedDateIso` | `animal_reservations.completed_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `balanceReminderDateIso` | `animal_reservations.balance_reminder_date_iso` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `paymentMethod` | `animal_reservations.payment_method` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `ledgerEntryId` | `animal_reservations.ledger_entry_id` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `termsSummary` | `animal_reservations.terms_summary` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `healthGuaranteeNotes` | `animal_reservations.health_guarantee_notes` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `animal_reservations.notes` | crm (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `animal_reservations.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `animal_reservations.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### WoolHarvest — table `wool_harvests`

Type: `src/domain/models/ledgerAndModules.ts` (`WoolHarvest`); mapper `mapWoolHarvestRow`; writer `upsertWoolHarvestRow`. 14 columns; `iagarb_score_json` holds `IagarbScorecard`. No CSV writer found; the wool panel is hidden (`WOOL-HIDE-1`).

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `wool_harvests.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `wool_harvests.species` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `animalId` | `wool_harvests.animal_id` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `harvestDateIso` | `wool_harvests.harvest_date_iso` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `shearingIntervalDays` | `wool_harvests.shearing_interval_days` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `primeWeightGrams` | `wool_harvests.prime_weight_grams` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `gradeWeightGrams` | `wool_harvests.grade_weight_grams` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `harvestMethod` | `wool_harvests.harvest_method` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `stapleLengthMm` | `wool_harvests.staple_length_mm` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `iagarbScore` | `wool_harvests.iagarb_score_json` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `witnessedBy` | `wool_harvests.witnessed_by` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `wool_harvests.notes` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `wool_harvests.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `wool_harvests.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

**IagarbScorecard — fields inside `wool_harvests.iagarb_score_json`**

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `weightPts` | `wool_harvests.iagarb_score_json.weightPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `bodyTypePts` | `wool_harvests.iagarb_score_json.bodyTypePts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `densityLengthPts` | `wool_harvests.iagarb_score_json.densityLengthPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `uniformityPts` | `wool_harvests.iagarb_score_json.uniformityPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `texturePts` | `wool_harvests.iagarb_score_json.texturePts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `furnishingsPts` | `wool_harvests.iagarb_score_json.furnishingsPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `conditionPts` | `wool_harvests.iagarb_score_json.conditionPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `totalPts` | `wool_harvests.iagarb_score_json.totalPts` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `evaluatorName` | `wool_harvests.iagarb_score_json.evaluatorName` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `evaluationDateIso` | `wool_harvests.iagarb_score_json.evaluationDateIso` | wool (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |

### MileageLog — table `mileage_logs`

Type: `src/domain/models/ledgerAndModules.ts` (`MileageLog`); mapper `mapMileageLogRow`; writer `upsertMileageLogRow`. 19 columns; `odometer_start` and `odometer_end` are nullable. Mileage CSV (`exportMileageTaxCsv`) writes 16 fields; the two link ids print as names.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `mileage_logs.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `mileage_logs.species` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `dateIso` | `mileage_logs.date_iso` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `purpose` | `mileage_logs.purpose` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `origin` | `mileage_logs.origin` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `destination` | `mileage_logs.destination` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `roundTrip` | `mileage_logs.round_trip` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `miles` | `mileage_logs.miles` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `odometerStart` | `mileage_logs.odometer_start` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `odometerEnd` | `mileage_logs.odometer_end` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `rateCentsPerMile` | `mileage_logs.rate_cents_per_mile` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `parkingAndTollsCents` | `mileage_logs.parking_and_tolls_cents` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedShowId` | `mileage_logs.linked_show_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as linked show name) |
| `linkedClientId` | `mileage_logs.linked_client_id` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as linked client name) |
| `vehicleLabel` | `mileage_logs.vehicle_label` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `taxDeductible` | `mileage_logs.tax_deductible` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `mileage_logs.notes` | economics (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `mileage_logs.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `mileage_logs.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### JournalEntry — table `journal_entries`

Type: `src/domain/models/ledgerAndModules.ts` (`JournalEntry`); mapper `mapJournalEntryRow`; writer `upsertJournalEntryRow`. 12 columns; `tags_json` and `linked_animal_ids_json` are JSON arrays. Journal CSV writes 9 fields; linked ids print as animal names.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `journal_entries.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `journal_entries.species` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `entryDateIso` | `journal_entries.entry_date_iso` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `title` | `journal_entries.title` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `body` | `journal_entries.body` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `colorCategory` | `journal_entries.color_category` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `starRating` | `journal_entries.star_rating` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `tags` | `journal_entries.tags_json` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `pinned` | `journal_entries.pinned` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedAnimalIds` | `journal_entries.linked_animal_ids_json` | journal (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as linked animal names) |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `journal_entries.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `journal_entries.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### JudgeClubContact — table `judge_clubs`

Type: `src/domain/models/ledgerAndModules.ts` (`JudgeClubContact`); mapper `mapJudgeClubRow`; writer `upsertJudgeClubRow`. 13 columns. No CSV writer found for clubs.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `judge_clubs.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `judge_clubs.species` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clubName` | `judge_clubs.club_name` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `sanctioningBody` | `judge_clubs.sanctioning_body` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `contactPerson` | `judge_clubs.contact_person` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `roleTitle` | `judge_clubs.role_title` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `email` | `judge_clubs.email` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `phone` | `judge_clubs.phone` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `cityState` | `judge_clubs.city_state` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `venueName` | `judge_clubs.venue_name` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `judge_clubs.notes` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `judge_clubs.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `judge_clubs.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### JudgeAssignment — table `judge_assignments`

Type: `src/domain/models/ledgerAndModules.ts` (`JudgeAssignment`); mapper `mapJudgeAssignmentRow`; writer `upsertJudgeAssignmentRow`. 31 columns. Judge assignments CSV writes 21 fields.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `judge_assignments.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `judge_assignments.species` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `showName` | `judge_assignments.show_name` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `clubId` | `judge_assignments.club_id` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `clubName` | `judge_assignments.club_name` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `sanctioningBody` | `judge_assignments.sanctioning_body` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `showDateIso` | `judge_assignments.show_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `endDateIso` | `judge_assignments.end_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `location` | `judge_assignments.location` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `venueAddress` | `judge_assignments.venue_address` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `assignmentRole` | `judge_assignments.assignment_role` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `breedsAssigned` | `judge_assignments.breeds_assigned` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `bidStatus` | `judge_assignments.bid_status` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `bidSubmittedDateIso` | `judge_assignments.bid_submitted_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `bidResponseDueIso` | `judge_assignments.bid_response_due_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `contractStatus` | `judge_assignments.contract_status` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `contractNumber` | `judge_assignments.contract_number` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `contractSignedDateIso` | `judge_assignments.contract_signed_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `judgingFeeCents` | `judge_assignments.judging_fee_cents` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `perDiemCents` | `judge_assignments.per_diem_cents` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `hotelProvided` | `judge_assignments.hotel_provided` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `mileageReimbursementRateCents` | `judge_assignments.mileage_reimbursement_rate_cents` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `estimatedMiles` | `judge_assignments.estimated_miles` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `actualMiles` | `judge_assignments.actual_miles` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `linkedMileageLogId` | `judge_assignments.linked_mileage_log_id` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `feePaid` | `judge_assignments.fee_paid` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `feePaidDateIso` | `judge_assignments.fee_paid_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `contractTermsSummary` | `judge_assignments.contract_terms_summary` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: no |
| `notes` | `judge_assignments.notes` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `judge_assignments.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `judge_assignments.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### JudgeExpense — table `judge_expenses`

Type: `src/domain/models/ledgerAndModules.ts` (`JudgeExpense`); mapper `mapJudgeExpenseRow`; writer `upsertJudgeExpenseRow`. 15 columns. Judge expenses CSV writes 12 fields; `assignmentId` prints as the show name and date.

| Field | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `id` | `judge_expenses.id` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `species` | `judge_expenses.species` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `assignmentId` | `judge_expenses.assignment_id` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes (as show assignment name) |
| `dateIso` | `judge_expenses.date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `category` | `judge_expenses.category` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `description` | `judge_expenses.description` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `vendor` | `judge_expenses.vendor` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `amountCents` | `judge_expenses.amount_cents` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `reimbursable` | `judge_expenses.reimbursable` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `reimbursed` | `judge_expenses.reimbursed` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `reimbursedDateIso` | `judge_expenses.reimbursed_date_iso` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `taxDeductible` | `judge_expenses.tax_deductible` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `notes` | `judge_expenses.notes` | judge (hidden) | Yes — hidden now | Backup: yes · Restore: yes · CSV: yes |
| `_rev` | No SQLite column — checked sqliteSchema.ts, sqliteRowMappers.ts, sqliteRowWriters.ts | storage (no hider module) | No — storage layer | Not stored — SQLite has no _rev column |
| `createdAt` | `judge_expenses.created_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |
| `updatedAt` | `judge_expenses.updated_at` | storage (no hider module) | No — storage layer | Backup: yes · Restore: yes · CSV: no |

### Browser stores beside SQLite (not tables)

These keys are outside the SQLite image. They were found by grep in `src/**` (tests excluded). Value shapes were not read for every key; owner is the module whose screen or feature uses the key.

| Key or path | Where stored | Owning module | Hideable module owns it? | Exported / backed up |
| --- | --- | --- | --- | --- |
| `pedigree_master.sqlite` | OPFS `/db/pedigree_master.sqlite`, or IndexedDB `pedigree_local_db` when OPFS is absent (`databaseStore.ts`, `sqliteIdbPersistence.ts`) | `storage (no hider module)` | No — storage layer | Backup: yes (the JSON export reads the snapshot; the SQLite image also has its own SQLite/ZIP backup path) |
| `/backups/vault-index.json` | OPFS `/backups` (`opfsNamespaceAndCanary.ts`) | `backup-vault (active)` | No — active module | Rolling vault index; not in the JSON backup |
| `/backups/recovery-pre-reset-*.json` | OPFS `/backups` (`opfsStorage.ts`, `opfsNamespaceAndCanary.ts`) | `backup-vault (active)` | No — active module | Failure dump only |
| `/cold/cold-index.json` | OPFS `/cold` (`opfsStorage.ts`, `coldStoreMigration.ts`) | `backup-vault (active)` | No — active module | Offloaded-animal index; not in the JSON backup |
| `/tmp` | OPFS `/tmp` (`opfsStream.ts`, `backupArchive.ts`) | `backup-vault (active)` | No — active module | Work files only |
| `pedigree_local_db` | IndexedDB (SQLite image fallback) | `storage (no hider module)` | No — storage layer | Same image as OPFS |
| `pedigree_ideas_v1` / `captured-ideas` | IndexedDB / OPFS (`capturedIdeasStore.ts`) | `suggestions (active)` | No — active module | Ideas backlog; not in the workspace JSON backup |
| `pedigree.lastBackupMeta.v1`, `pedigree.backupReminderSnoozedUntil.v1` | localStorage (`backupReminder.ts`) | `backup-vault (active)` | No — active module | Local reminder state; not in the JSON backup |
| `pedigree.backupSyncMeta.v1`, `pedigree.syncExportedCounters.v1` | localStorage (`localSyncFolderHandles.ts`) | `p2p-sync (hidden)` | Yes — hidden now | Local sync bookkeeping; not in the JSON backup |
| `pedigree.bootLog.v1` | localStorage (`bootLog.ts`) | `shell (active)` | No — shell | Diagnostic log; not in the JSON backup |
| `pedigree.reminders.v1` | localStorage (`reminderScheduler.ts`) | `ics-calendar (active)` | No — active module | Local reminder ledger; not in the JSON backup |
| `pedigree.vetDocsMeta.v1`, `pedigree.restrictedWikiSources.v1`, `pedigree.preferredWikiSources.v1`, `pedigree.allowedWikiLanguages.v1` | localStorage (`vetDocsFolder.ts`) | `healthReference (hidden)` | Yes — hidden now | Local prefs; not in the JSON backup |
| `pedigree.capturedIdeas.v1` | localStorage (`capturedIdeasStore.ts`) | `suggestions (active)` | No — active module | Ideas fallback; not in the JSON backup |
| `pedigree.weatherForecast.cache.v1` | localStorage (`weatherForecast.ts`) | `shell (active)` | No — shell | Cache; not in the JSON backup |
| `pedigree.priorUseSentinel.v1`, `pedigree.opfsCanaryLastRunMs.v1`, `pedigree.opfsCanaryLastFailMs.v1`, `pedigree.opfsPruneWarning.v1` | localStorage (`opfsStorage.ts`, `opfsNamespaceAndCanary.ts`) | `backup-vault (active)` | No — active module | Local sentinels; not in the JSON backup |
| `pedigree.dbWriteEpoch.v1` | localStorage (`localSyncChannels.ts`) | `shell (active)` | No — shell | Cross-tab write stamp; not in the JSON backup |
| `pedigree.cloudSyncState.v1` | localStorage (`cloudAppFolderSync.ts`) | `cloud-sync (hidden)` | Yes — hidden now | Local sync state; not in the JSON backup |
| `pedigree.deviceCapability.homeDismissed.v1`, `pedigree.deviceCapability.settingsDismissed.v1` | localStorage (`deviceCapabilityDetector.ts`) | `shell (active)` | No — shell | Dismiss flags; not in the JSON backup |
| `pedigree.installOffer.dismissed.v1` | localStorage (`PwaInstallBanner.tsx`) | `shell (active)` | No — shell | Dismiss flag; not in the JSON backup |
| `pedigree.humanAttentionRegister.ticks.v1`, `pedigree.adminLostAndFound.seen.v1`, `pedigree.storageStress.lastRun.v1`, `pedigree.moduleBadges.v1`, `pedigree.previewHiddenPanels.v1`, `pedigree.heavyPanels.v1` | localStorage (`HumanAttentionRegisterPage.tsx`, `LostAndFoundPage.tsx`, `StorageStressPage.tsx`, `ModuleBadgeInspector.tsx`) | `admin (hidden)` | Yes — hidden now (dev/audit builds) | Local admin state; not in the JSON backup |
| `app.firstAnimalDoor.v1` | sessionStorage (`HerdScreen.tsx`, `SpeciesDashboardScreen.tsx`, `HomeSpeciesScreen.tsx`) | `shell (active)` | No — shell | Per-tab door hint; not in the JSON backup |
| `pedigree.cloudPkcePending.v1` | sessionStorage (`cloudAppFolderSync.ts`) | `cloud-sync (hidden)` | Yes — hidden now | Per-tab OAuth state; not in the JSON backup |
| `pedigree.cloudSyncState.v1` | localStorage (`cloudAppFolderSync.ts`); shown in Development and Hub sync panels | `cloud-sync (hidden)` writer; `development (active)` reader | Yes — hidden now (writer) | Local sync state; not in the JSON backup |
| `app.calendarPkcePending.v1` | sessionStorage (`src/utils/googleCalendarClient.ts`) | `ics-calendar (active)` | No — active module | Per-tab OAuth state; not in the JSON backup |

### Flag list with counts

- Fields with no module owner: **7** — SpeciesProfile.crossbreed, SpeciesCrossbreedSettings.naming, SpeciesCrossbreedSettings.muttBreed, SpeciesCrossbreedSettings.autoPromote, SpeciesCrossbreedSettings.pedigreeDepth, LitterWeightMilestone.notes, Animal.weanedDateIso.
- Rows owned by a hidden module: **300** (every row with `Yes — hidden now`; the hidden module table in PART 1 groups them by module).
- Stored fields dropped on restore: **13** rows — 7 stored fields (lastBackupMeta and lastRestoreMeta expand into 3 keys each): WorkspaceSettings.showShowBreederTerms, WorkspaceSettings.lastBackupMeta, WorkspaceSettings.lastRestoreMeta, WorkspaceSettings.backupReminderSnoozedUntilMs, lastBackupMeta.exportedAtIso, lastBackupMeta.format, lastBackupMeta.fileName, lastRestoreMeta.restoredAtIso, lastRestoreMeta.fileName, lastRestoreMeta.format, SpeciesProfile.juniorAgeMonths, SpeciesProfile.earNumberUniqueness, WorkspaceTask.startDateIso.
- Fields with no SQLite column or never written: **28** — WorkspaceSettings._rev, SpeciesProfile._rev, Animal.deletedAtIso, Animal.importShowName, Animal.importShowAward, Animal._rev, AnimalPhoto._rev, CageLocation._rev, BreedingRecord._rev, WorkspaceTask._rev, CareLog._rev, ShowEvent._rev, ShowAnimalResult.importShowName, ShowAnimalResult.importShowAward, FeedBatch._rev, FeedAllocation._rev, LedgerEntry._rev, ProcessingLog._rev, YouthProjectBook._rev, ClientContact._rev, WaitlistEntry._rev, AnimalReservation._rev, WoolHarvest._rev, MileageLog._rev, JournalEntry._rev, JudgeClubContact._rev, JudgeAssignment._rev, JudgeExpense._rev.
- Rows with no CSV export (JSON backup still carries them): **410** of the table rows.

### What was checked and what is open

- Checked every column in `sqliteSchema.ts` against its `map*Row` and `upsert*Row`: every column is mapped and written; the only gaps are the type-only fields listed above and `_rev` on every record.
- Checked the backup writer (`exportWorkspaceBackupJson`) and parser (`workspaceBackupParsing.ts`) field by field: the restore missing list is the 7 stored fields named in PART 1. `parseWorkspaceBackupSettings` omits `showShowBreederTerms`, `lastBackupMeta`, `lastRestoreMeta`, `backupReminderSnoozedUntilMs`; `parseWorkspaceBackupSpeciesProfiles` omits `juniorAgeMonths`, `earNumberUniqueness`; task parsing omits `startDateIso`.
- Checked the SQLite writer for type-only fields: `Animal.deletedAtIso`, `Animal.importShowName`, `Animal.importShowAward` have no column; the importer and delete stub set them in memory, and a backup that contains them restores into the in-memory snapshot but the SQLite writer cannot keep them in `animals`. `ShowAnimalResult.importShowName` / `importShowAward` are dropped by `normalizeShowResults` before any store sees them. This is recorded as a flagged gap; the fix is a decision for Bo / Kim, not changed here.
- Re-checked after `origin/main` moved to `10664298f` (schema v18): the six added columns (`species_profiles.record_stillborn_offspring`, `animals.weaned_date_iso`, `breedings.weaned_date_iso`, `breedings.palpation_result`, `breedings.palpation_date_iso`, `care_logs.body_condition_scale`) and the extra key `pedigreePreviewGenerations` are mapped, written, backed up and restored. `evans-importer` was removed from `MODULE_STATUS`; its two Animal import-show rows now name `csv-importer (active)`. `Animal.weanedDateIso` has no screen reader (flagged as no owner).
- Checked `MODULE_STATUS` (`src/app/moduleHiderIds.ts`) for the hide state of every owner id on 2026-12-16: hidden = `herdboss`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`, `ocr-parser`, `p2p-sync`, `cloud-sync`, `admin`, `documentation`, `growth`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `genetics`, `shows`, `e-legs`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`, `cages`.
- Open for Bo / Kim: (1) who owns `SpeciesProfile.crossbreed` and its four keys while HIDE-CROSSBREED-1 is in force; (2) whether `LitterWeightMilestone.notes`, `Animal.weanedDateIso` and `ShowAnimalResult.importShowName` / `importShowAward` should be removed, wired to a screen, or given a column; (3) whether the 7 restore gaps should be fixed in the parser; (4) whether `Animal.deletedAtIso` / `importShowName` / `importShowAward` need a column or should stay out of SQLite.

