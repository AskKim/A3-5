SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Data dictionary — every field, its owner, its store and its screens

**Last-Edited Timestamp:** 2026-12-16

**Job:** idle-work job 29. Source-checked on fresh `origin/main` `a43235e35` (branch `docs/data-dictionary-2026-12-16`). Look-and-record only: no app code, test, copy, gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or `AskKim/Pedigree` file changed. Kim accepted the dictionary on 2026-12-16 and gave the ownership, restore, internal-field and count decisions recorded below; the 9 decision rows live in `docs/decisions/decisions.json`.

## PART 1 — FOR HUMANS

This is the reference map of everything the app stores. Every SQLite column, every field inside a JSON column, every type-only field the models carry, and every browser-storage key beside SQLite gets one row. Each row gives the stored field name, the keeper-facing name, the owning module, the SQLite table and column (or why there is none), whether the value survives backup, CSV export, restore and schema migration, and the screens that show it.

### The numbers

- **628 field rows** in the main table: 464 named SQLite column fields, 136 fields inside JSON columns, 26 fields with no SQLite column, and 2 show-result fields dropped before storage. The 465th SQLite column is the `workspace_settings.extra_settings_json` container; its keys are the rows listed under WorkspaceSettings. Add the **24 browser-store keys** in the appendix for **652 stored rows** in total.
- **23 SQLite tables and 465 columns** in `src/storage/sqliteSchema.ts`; schema version **18** (`SQLITE_SCHEMA_VERSION` in `src/storage/webSqliteSchema.ts`).
- **190 fields export to CSV; 410 are marked `CSV: no`; 438 of 628 have no CSV output** when the 28 fields with no store / never written are counted too. The JSON backup is the complete workspace export.
- **0 orphan fields have no owning module (`NONE`)** now; Kim's 2026-12-16 decision assigned the 7 former orphan rows to the module that owns their table. **300 field rows are owned by a hidden module** (plus 6 browser-store keys = 306 hidden rows); **0 rows are dropped on restore** now (earlier 13 rows over 7 stored fields, defect `DD-RESTORE-1`, fixed in `347d42592`; three bookkeeping fields are still cleared or replaced by `stripRestoredBackupBookkeeping` on a real restore); **28 rows have no SQLite column or are never written** and are recorded as internal, not keeper data. All earlier numbers are compared below.

### Earlier flags, re-checked against current code

| Earlier flag | Stands now | What the code and table say |
| --- | --- | --- |
| 7 fields with no owning module | **0 now — earlier 7** | Kim's 2026-12-16 decision assigned the 7 former orphan rows to the module that owns their table: `SpeciesProfile.crossbreed` and its 4 keys (`naming`, `muttBreed`, `autoPromote`, `pedigreeDepth`) to `shell (active)`; `Animal.weanedDateIso` to `herd (active)`; `LitterWeightMilestone.notes` to `breeding (active)`. All 7 are kept and listed as removal candidates because no screen or export reads them. |
| About 300 rows owned by a hidden module | **300 field rows — unchanged** (306 with the 6 browser-store keys) | Every field row with `Yes — hidden now`; the landed state page also says 300. One further field, `CareLog.showLegEarned`, is `Partly` hidden: the E-Legs checkbox is hidden while the `+1 Leg` readout stays in Herd. |
| 7 stored fields and 13 rows missing from restore | **Fixed — earlier 7 stored fields / 13 rows; defect `DD-RESTORE-1`, fixed in `347d42592`** | Before: `parseWorkspaceBackupSettings` omitted `showShowBreederTerms`, `lastBackupMeta` (container + 3 keys), `lastRestoreMeta` (container + 3 keys) and `backupReminderSnoozedUntilMs`; `parseWorkspaceBackupSpeciesProfiles` omitted `juniorAgeMonths` and `earNumberUniqueness`; task parsing omitted `startDateIso`. After: all 7 parse back; the three backup bookkeeping fields are still deliberately cleared or replaced by `stripRestoredBackupBookkeeping` on a real restore, and the other 4 land in the workspace. `Animal.registrationNumber` and `Animal.grandChampionNumber` still survive restore and are never dropped. Test `src/domain/__tests__/ddRestore1.test.ts`; proof `docs/agent/state/dd-restore-1-2026-12-16.md`. |
| 412 rows with no CSV | **410 rows marked `CSV: no`**; 438 of 628 including fields with no store | **The earlier brief was wrong: it said 412.** The accepted count is 410 (also the landed state page): 190 fields export to CSV, 410 rows explicitly say `CSV: no`, and 28 more are never stored or never written. |
| Six fields not in SQLite | **28 rows (26 with no SQLite column + 2 never written); 5 non-system fields** | **The earlier brief was wrong: it said six.** Current code has 23 `_rev` rows (one per table) + 3 Animal type-only fields (`deletedAtIso`, `importShowName`, `importShowAward`) with no column; 2 `ShowAnimalResult` import fields are dropped by `normalizeShowResults`. The accepted count is 28 (also the landed state page). All are recorded as internal, not keeper data. |

### How to read a row

- **Stored field** is the code property name (camelCase), grouped under its record type. **SQLite table.column** is the exact `table.column` or JSON path.
- **Keeper label** uses the exact visible wording where a screen or the browser walk gave one (for example `Registration / GC`, `Show Legs / GC`, `Ear Tattoo / Tag ID`, `Weight (decimal lbs)`); fields with no keeper screen say `No keeper label`, and fields only in hidden modules use a plain name from the field code. The label is not a new product name.
- **Owning module** follows `docs/agent/rules/MODULE_FIELD_HOMES.md`: a field belongs to the module that displays it. Status comes from `MODULE_STATUS` in `src/app/moduleHiderIds.ts` (`active` or `hidden`). `shell` is a shared app screen and `storage (no hider module)` is the one-owner persistence layer. After Kim's 2026-12-16 decision the 7 former orphan rows belong to the module that owns their table, so there are **no `NONE` rows** now.
- **Backup** means the JSON workspace backup carries it. **Export** means a keeper CSV export writes it; the JSON backup always carries stored records even when CSV is `no`. **Restore** means `workspaceBackupParsing.ts` reads it back; a `NO` entry names the omission. **Migration** means the field survives `applySchemaMigrations` in `src/storage/webSqliteSchema.ts`: schema v18 only adds missing columns with `ALTER TABLE ... ADD COLUMN` inside a transaction and moves the old settings primary key; it never rebuilds or drops table rows. JSON keys ride inside their preserved column. A type-only field with no column cannot survive a database migration.
- **Screens** names the keeper screen and route, or says `No keeper screen (module hidden)` and names the screen that shows it when that module is active. Hidden-module screen names come from source components and routes; the live keeper browser check could not open them because the module is off. `CSV` and `Reports` are not screens here; they appear in the Export column.

### Browser spot-check at 390 × 844 on the live preview

I ran the fresh tree (`a43235e35`, branch `docs/data-dictionary-2026-12-16`) on a local Vite dev server showing the keeper module status, opened the signed live preview in the cloud browser at **390 × 844**, finished first-run setup with **Use Rabbit → Use sample herd** (`293 sample animals`, `327 records`, `1 species`), and read these screens:

- **Herd (`/herd/`)**: tabs `Active (11)` / `Archived (282)`; row `Copper Creek Firestorm` `NZR-201`, `Buck · New Zealand Red · Active`, `10 lb 4 oz`, `COI 0.0% · 14/14`; `Active hides 282 retired.`
- **Animal record (`/herd/`, Copper Creek Firestorm)**: `Breeder: Copper Creek Rabbitry · Owner: My Workspace`; `Weight` `10 lb 4 oz`; `Registration / GC` `REG-NZR-9201 · GC-NZR-201`; `Show Legs / GC` `3` with sub-label `GC #NZR-201`; `Direct Lineage` `Sire (Buck)` / `Dam (Doe)` with `[Archived]`; `Show Honors` pill `Grand Champion #GC-NZR-201 (3 legs)`, `Shows: 2 · Awards: BOB · BOV`, `100% toward 3-leg GC`, result `1st` `BOB` `BOV` `+1 Leg`, `Judge: Sample ARBA Judge`; `Weights & Care Journal` entry `Pre-Show Weight Check` `10 lb 4 oz`; `Notes: Primary herd buck with rich coat and balanced shoulders.`
- **Edit Rabbit modal**: labels `Animal Name *`, `Ear Tattoo / Tag ID`, `Herd Status`, `Archived / Non-Active (Retain for Pedigrees Only)`, `Needs Attention (Review / Complete Record)`, `Cull — remove from breeding`, `Breed`, `Variety / Color`, `Birth Date`, `Weight (decimal lbs)`, `Sire (Buck)`, `Dam (Doe)`, `Registration #`, `Breeder`, `Owner`, `Animal Notes`. `Show Legs Won` and `Grand Champion #` were absent while `shows` is hidden; the record still showed the stored identity and leg count.
- **Log Weight / Care form**: field labels `Care or weight log entry type`, `Entry date`, `Weight (lbs)`, `Short summary`, `Optional notes`; entry types `Weight Check`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming & Hoof`, `Journal Note`.
- **Breeding (`/breeding/`)**: `Sire (Buck)`, `Dam (Doe)`, `Breeding Date`, `Initial Status`, ledger rows with pair `Copper Creek Crimson Clover × Copper Creek Firestorm · Bred · COI 12.50%`, `Bred Nov 17, 2026 · Due Dec 18, 2026`, `Log Kindling / Counts`, `Breeding Cert`; kindled row showed `5 live / 1 stillborn / 0 weaned`; weaned row showed `6 live / 0 stillborn / 5 weaned`.
- **Tasks (`/tasks/`)**: `5 open · 2 done`, `Overdue: Dec 14, 2026`, `Due Dec 18, 2026`, category/priority chips, linked animal name `Copper Creek Crimson Clover`, `Open` / `Done` / `All` filters.
- **Settings (`/settings/`)**: `Farm / Rabbitry Name` (`My Workspace`), `Active Species` (`Rabbit`), `Species & Pedigree Standards` (`Rabbit · lbs & oz · USD · 5 Gen`), `Device Storage, Photos & Memory` (`0% quota · 1 photo · 1280px · Crisp & Lean`), `Appearance & Custom Color Studio`, `Calendar Integration & Task Alarms`, `Backup, Install & Shortcuts`.
- **Hidden in the keeper build**: Shows, E-Legs, Reports, Economics, CRM, Feed, Growth, Genetics, Journal, Judge, Youth, Wool and Cages are absent from the live nav/routes. Their screen names in the table are source names for when the module is switched on; they were not clicked in this walk. Earlier job 11 seam evidence (`MODULE_SEAMS_2026-12-16.md`, branch `walk/module-seams-2026-12-16`) was read for the seam section only.

### The done-when: two job 11 seams against this dictionary

Taken from `docs/agent/findings/MODULE_SEAMS_2026-12-16.md` on branch `walk/module-seams-2026-12-16` (commit `66e185cda`; not on `a43235e35`). Values are the rows in the table below.

#### `SEAM-11-1` — legs on one rabbit: three stored fields, one owner

| Seam field | Where stored | Owning module | What the table shows | Screens that show it |
| --- | --- | --- | --- | --- |
| `Animal.legsCount` | `animals.legs_count` | **`herd (active)`** | stored, backed up, restored, migrated; CSV `Show_Legs` | Animal record `Show Legs / GC`; Edit Rabbit `Show Legs Won` (input hidden while shows and e-legs hidden); CSV; Shows/E-Legs when active |
| `ShowAnimalResult.legsEarned` | `shows.results_json[].legsEarned` | `shows (hidden)` | stored in JSON column, backed up, restored, migrated; no CSV | Shows results editor when active; Animal record `Show Honors` `+1 Leg`; E-Legs when active |
| `CareLog.showLegEarned` | `care_logs.show_leg_earned` | `shows / e-legs (hidden)` — input gated; readout in herd | stored, backed up, restored, migrated; no CSV | Animal record care journal `+1 Leg` readout; E-Legs checkbox when active |

Job 11 found one rabbit showing `+1`, `2` and `3` legs across Shows, show badge, record, E-Legs, Edit, Pedigree and CSV. The table shows why: the idea is stored in three owners (`herd`, `shows`, `shows / e-legs`), and `computeAnimalShowSummary` takes the max of three sources while the store also adds deltas to `Animal.legsCount`. **Kim accepted `herd` as the one owner on 2026-12-16** (decision `2026-12-16-seam-11-1-legs-owner-herd`): `Animal.legsCount` (`animals.legs_count`) is the canonical displayed count and the only one CSV `Show_Legs` prints, consistent with Kim's ruling in `MODULE_FIELD_HOMES.md` that legs stay a field on the animal and are not a module of their own. `shows` owns the source show result record and `e-legs` owns the leg-entry control, but neither may publish a second total or second display owner; one documented rule must write/read that single count everywhere, and the Shows badge/Pedigree must show the same number. No code or copy changed here.

#### `SEAM-11-2` — Grand Champion number: one stored field, one owner and one display form

| Seam field | Where stored | Owning module | What the table shows | Screens that show it |
| --- | --- | --- | --- | --- |
| `Animal.grandChampionNumber` | `animals.grand_champion_number` | **`herd (active)`** | stored, backed up, restored, migrated; CSV `Grand_Champion_No` | Animal record `Registration / GC` (`GC-NZR-201`), `Show Legs / GC` (`GC #NZR-201`), `Show Honors` pill (`Grand Champion #GC-NZR-201 (3 legs)`); Edit Rabbit `Grand Champion #` (input hidden while shows hidden); Shows / E-Legs / Pedigree / Reports (hidden) when active; CSV |

Job 11 found the same stored value printed as `GC-NZR-201`, `GC #NZR-201`, `Grand Champion #GC-NZR-201`, `GC: NZR-201` and `GC #` across one record card, E-Legs, Edit, Pedigree, Reports and CSV. The dictionary has only one field behind all of them: `Animal.grandChampionNumber` (`animals.grand_champion_number`), owned by **`herd (active)`**. Kim accepted `herd` as the one owner and one shared display format on 2026-12-16 (decision `2026-12-16-seam-11-2-grand-champion-owner-herd`). It is an identity field: it is stored, backed up, restored, migrated and exported, and it is never hidden with `shows`/`e-legs` on the record. The existing `src/domain/grandChampionLabel.ts` is the natural single formatter for every screen and CSV. No second store, no copy, no code changed here.

### Internal fields — not keeper data (Kim's decision, 2026-12-16)

These fields are recorded as internal, not keeper data. They are not promises to show, export or keep as keeper-facing values:

- **`_rev`** on every stored record type (23 rows, one per SQLite table) — internal revision marker; no SQLite column; JSON only.
- **`Animal.deletedAtIso`** — internal delete tombstone; no SQLite column; kept in memory and backup JSON only.
- **`Animal.importShowName` and `Animal.importShowAward`** — importer-only chart text; no SQLite column; kept in memory and backup JSON only; no screen or export reads them.
- **`ShowAnimalResult.importShowName` and `ShowAnimalResult.importShowAward`** — internal importer fields dropped by `normalizeShowResults` before storage; never written to SQLite or backup.

These 28 rows (26 with no SQLite column + 2 never written) are the accepted "28 non-SQLite or never-written rows" count. The earlier brief's "six" was wrong.

### `lastBackupMeta` — what accepting it would do (parser unchanged)

`lastBackupMeta` is backup bookkeeping: `{ exportedAtIso, format, fileName?, contentFingerprint? }` (the optional `contentFingerprint` is the backup-reminder content hash from `backupStatus.ts`). The backup JSON already carries the exact object through `settings` in `exportWorkspaceBackupJson` (`src/domain/syncAndExports.ts`), so accepting it in `parseWorkspaceBackupSettings` would **not lose and would not invent** values if the shape is validated: `exportedAtIso` stays a timestamp string, `format` stays `zip` / `sqlite` / `json`, and optional `fileName` stays as written. Every restore path currently calls `stripRestoredBackupBookkeeping` (`src/domain/backupStatus.ts`), which deliberately sets `lastBackupMeta: undefined` and writes a fresh `lastRestoreMeta` from the actual restore file. So accepting the field is safe only while that clear remains: without it, an old backup date could appear as this device's last backup and invent a claim that the restored workspace was just backed up. The parser now validates and accepts `lastBackupMeta` (and `lastRestoreMeta` and `backupReminderSnoozedUntilMs`) in commit `347d42592`, and every restore path still calls `stripRestoredBackupBookkeeping`, so the clear and the fresh restore stamp remain in place.

### Removal candidates for a later job — kept, not removed

These fields are written or preserved, read by no screen and no export, and stay in place per Kim's 2026-12-16 decision. No field is removed in this branch.

| Field | Store | Owner now | Why a removal candidate |
| --- | --- | --- | --- |
| `SpeciesProfile.crossbreed` | `species_profiles.crossbreed_json` | `shell (active)` | Crossbreed controls are hidden by HIDE-CROSSBREED-1; no screen or export reads the stored object. |
| `SpeciesProfile.crossbreed.naming` | `species_profiles.crossbreed_json.naming` | `shell (active)` | Stored and normalized only; controls hidden; no screen or export reads it. |
| `SpeciesProfile.crossbreed.muttBreed` | `species_profiles.crossbreed_json.muttBreed` | `shell (active)` | Stored in the same hidden crossbreed object; no screen or export reads it. |
| `SpeciesProfile.crossbreed.autoPromote` | `species_profiles.crossbreed_json.autoPromote` | `shell (active)` | Stored in the same hidden crossbreed object; no screen or export reads it. |
| `SpeciesProfile.crossbreed.pedigreeDepth` | `species_profiles.crossbreed_json.pedigreeDepth` | `shell (active)` | Stored in the same hidden crossbreed object; no screen or export reads it. |
| `Animal.weanedDateIso` | `animals.weaned_date_iso` | `herd (active)` | Written by the weaning outcome; no screen or export reads the animal's own date. |
| `LitterWeightMilestone.notes` | `breedings.litter_weight_milestones_json[].notes` | `breeding (active)` | Written/preserved by litter-weigh-in normalization; no screen or export reads it. |
| `ShowAnimalResult.awardNotes` | `shows.results_json[].awardNotes` | `shows (hidden)` | Written by the pedigree importer and preserved by `normalizeShowResults`; no screen read found in code and no CSV export. |

### Defect `DD-RESTORE-1` — restore dropped 7 stored fields (13 rows) — FIXED in `347d42592`

**Rule from Kim, 2026-12-16:** a field that holds keeper data must survive restore. The ARBA registration number and the Grand Champion number must never be dropped. Both survive restore (`Animal.registrationNumber` and `Animal.grandChampionNumber` in `parseWorkspaceBackupAnimal`, `src/domain/workspaceBackupParsing.ts`), and the field table marks them `yes`.

**Status: fixed in commit `347d42592`** (red-first tests commit `c12d249bb`). Before the fix, all 7 stored fields (13 rows) were omitted by the restore readers; after it, all 7 parse back. The four keeper fields (`showShowBreederTerms`, `juniorAgeMonths`, `earNumberUniqueness`, `startDateIso`) land in the restored workspace. The three backup bookkeeping fields (`lastBackupMeta`, `lastRestoreMeta`, `backupReminderSnoozedUntilMs`) parse back in `parseWorkspaceBackupSettings` and are then deliberately cleared or replaced by `stripRestoredBackupBookkeeping` on a real restore, so an old backup date never becomes this device's last-backup claim. Proof: [`docs/agent/state/dd-restore-1-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/dd-restore-1-2026-12-16.md); tests: `src/domain/__tests__/ddRestore1.test.ts`. Second look, 2026-12-16 (commit `1cf75ff61`): the `lastBackupMeta` reader also preserves the optional `contentFingerprint` reminder hash when it is a non-empty string, so parsing keeps that stored key too; `stripRestoredBackupBookkeeping` still clears it with `lastBackupMeta` on a real restore. Every restore path was re-checked against the same parser: JSON and ZIP/archive restores (`parseWorkspaceBackupJsonWithStamp`), OPFS vault and rolling restores (`migrateAndValidateBackupEnvelope` -> `parseWorkspaceBackupJson`), cold-store restore (`unpackColdStoreBundle` -> `parseWorkspaceBackupJson` for animals/care logs), and SQLite restore (direct SQLite columns and extra settings JSON, where `showShowBreederTerms` is a key inside `extra_settings_json`).

| Record | Exact stored field | Store and count | Parser that omitted it | Before | After |
| --- | --- | --- | --- | --- | --- |
| `WorkspaceSettings` | `showShowBreederTerms` | `workspace_settings.extra_settings_json.showShowBreederTerms` (1 row) | `parseWorkspaceBackupSettings` | dropped (`undefined`) | kept in restored settings |
| `WorkspaceSettings` | `lastBackupMeta` object and its `exportedAtIso`, `format`, `fileName` keys | `workspace_settings.extra_settings_json.lastBackupMeta` (4 rows: container + 3 keys) | `parseWorkspaceBackupSettings` | dropped (`undefined`) | parsed back; cleared by `stripRestoredBackupBookkeeping` on a real restore |
| `WorkspaceSettings` | `lastRestoreMeta` object and its `restoredAtIso`, `fileName`, `format` keys | `workspace_settings.extra_settings_json.lastRestoreMeta` (4 rows: container + 3 keys) | `parseWorkspaceBackupSettings` | dropped (`undefined`) | parsed back; replaced with the fresh restore stamp on a real restore |
| `WorkspaceSettings` | `backupReminderSnoozedUntilMs` | `workspace_settings.extra_settings_json.backupReminderSnoozedUntilMs` (1 row) | `parseWorkspaceBackupSettings` | dropped (`undefined`) | parsed back; cleared by `stripRestoredBackupBookkeeping` on a real restore |
| `SpeciesProfile` | `juniorAgeMonths` | `species_profiles.junior_age_months` (1 row) | `parseWorkspaceBackupSpeciesProfiles` | dropped (`undefined`) | kept in restored species profile |
| `SpeciesProfile` | `earNumberUniqueness` | `species_profiles.ear_number_uniqueness` (1 row) | `parseWorkspaceBackupSpeciesProfiles` | dropped (`undefined`) | kept in restored species profile |
| `WorkspaceTask` | `startDateIso` | `workspace_tasks.start_date_iso` (1 row) | `workspaceBackupParsing.ts` task mapping | dropped (`undefined`) | kept on restored task |
| **Total** | **7 stored fields** | **13 rows** | | **0 parsed** | **7 parsed; 4 land and 3 bookkeeping cleared or replaced on real restore** |

### Kim's decisions recorded 2026-12-16

The 9 decision rows are in `docs/decisions/decisions.json`:

1. `2026-12-16-seam-11-1-legs-owner-herd` — `SEAM-11-1`: `herd` owns `Animal.legsCount` (`animals.legs_count`); legs stay a field on the animal, not a module.
2. `2026-12-16-seam-11-2-grand-champion-owner-herd` — `SEAM-11-2`: `herd` owns `Animal.grandChampionNumber` (`animals.grand_champion_number`); one shared display format.
3. `2026-12-16-orphan-crossbreed-owned-by-shell` — `SpeciesProfile.crossbreed` assigned to `shell`.
4. `2026-12-16-orphan-crossbreed-naming-owned-by-shell` — `naming` key assigned to `shell`.
5. `2026-12-16-orphan-crossbreed-mutt-breed-owned-by-shell` — `muttBreed` key assigned to `shell`.
6. `2026-12-16-orphan-crossbreed-auto-promote-owned-by-shell` — `autoPromote` key assigned to `shell`.
7. `2026-12-16-orphan-crossbreed-pedigree-depth-owned-by-shell` — `pedigreeDepth` key assigned to `shell`.
8. `2026-12-16-orphan-animal-weaned-date-owned-by-herd` — `Animal.weanedDateIso` assigned to `herd`.
9. `2026-12-16-orphan-litter-milestone-notes-owned-by-breeding` — `LitterWeightMilestone.notes` assigned to `breeding`.

Counts accepted: 410 rows with `CSV: no` and 28 non-SQLite or never-written rows; the earlier brief was wrong on 412 and six, and both are corrected above.

Older owner-register rows still open in `src/domain/humanAttentionRegister.ts`: `decision-shows-legs-count-rule` (leg count and judge rule details), `decision-shows-identity-field-placement` (editor placement and labels) and `decision-import-show-fields` (later removal vs display choice for importer-only fields). This branch records Kim's decisions without editing app code or the owner register.

## PART 2 — FOR AI / DEVELOPERS

### Sources read (commit `a43235e35` on `origin/main`)

- `src/storage/sqliteSchema.ts` — 23 tables, 465 columns; `src/storage/webSqliteSchema.ts` — `SQLITE_SCHEMA_VERSION = 18`, `applySchemaMigrations` only adds missing columns with `ALTER TABLE ADD COLUMN` and updates the old settings id inside one transaction; `src/storage/databaseStore.ts` — one database image.
- `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts` — every column is mapped and written; the only missing fields are the type-only ones named in the table.
- `src/domain/models/herdRecords.ts`, `settingsAndSpecies.ts`, `ledgerAndModules.ts`, `clientRecords.ts`, `src/domain/calendarImportSettings.ts`, `src/domain/themePalette.ts` — record shapes and optional fields.
- `src/domain/syncAndExports.ts` — `exportWorkspaceBackupJson` / `generateWorkspaceBackupJsonChunks` carry `settings`, every species profile and every record array. `src/domain/workspaceBackupParsing.ts` — restore readers and normalizers; `normalizeShowResults`, `normalizeLitterWeightMilestones`, `normalizeYouthProjectFeedLogs`, `normalizeIagarbScorecard`, `normalizeWoolHarvest`, `normalizeMileageLog`, `normalizeJournalEntry`, `normalizeJudge*`, `normalizeRecordStamps`.
- CSV writers: `src/domain/csvExport.ts`, `feedInventory.ts`, `economicsLedger.ts`, `clientCrm.ts`, `mileageTaxLog.ts`, `journal.ts`, `judgeNotebook.ts` (rows marked `Export: yes — CSV`).
- Modules and homes: `src/app/moduleHiderIds.ts` (`MODULE_STATUS`, read on 2026-12-16), `docs/agent/rules/MODULE_FIELD_HOMES.md`, `src/domain/humanAttentionRegister.ts` (owner rows at lines 440 and 500 and `decision-import-show-fields`).
- Field-owner gate: `npm run verify:field-owners` was checked in the prior landed job 29 page; its scope is only fields the animal editor saves, not this full dictionary. This page does not rerun app checks (docs-only job).

### Counts and flags

- Field rows: **628** = 464 single-column rows + 136 JSON-path rows + 26 no-SQLite-column rows + 2 never-written rows; the `extra_settings_json` container column is described by its keys; plus 24 browser keys = **652 rows**.
- Orphans (`NONE`): **0 now**; the 7 former orphan rows were assigned to their table owners by Kim's 2026-12-16 decision (earlier count 7).
- Hidden-module-owned (`Yes — hidden now`): **300 field rows** (plus 6 browser keys = 306 rows); one `Partly` row (`CareLog.showLegEarned`).
- Restore omissions: **0 rows now** (earlier 13 rows over 7 stored fields, defect `DD-RESTORE-1`, fixed in `347d42592`); exact list and old/new state in PART 1 and `docs/agent/state/dd-restore-1-2026-12-16.md`.
- CSV: **190 yes / 410 no / 28 never stored or no column** (total 628). The earlier brief's 412 was wrong.
- No SQLite column or never written: **28 rows** = 23 `_rev` + 3 Animal type-only + 2 ShowAnimalResult import fields; recorded as internal, not keeper data. The earlier brief's six was wrong.
- Tables/columns: **23 / 465**, schema v18. Hidden module statuses from `MODULE_STATUS`: `growth`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `genetics`, `shows`, `e-legs`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`, `cages`, `documentation`, `cloud-sync`, `p2p-sync`, `admin` (dev/audit only), and other build-only ids per `MODULE_STATUS`; active include `home`, `settings`, `dashboard`, `herd`, `bench`, `breeding`, `pedigree`, `memo`, `tasks`, `importExport`, etc.

### Full field table

### WorkspaceSettings — table `workspace_settings`

Type `WorkspaceSettings`; mapper `mapSettingsRow`; writer `upsertSettingsRow`. 13 columns; `extra_settings_json` is a container column whose keys are listed below (the container itself is not a separate field row).

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `workspace_settings.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `workspaceName` | Farm / Rabbitry Name | shell (active) | `workspace_settings.workspace_name` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Farm & Breeder Identity; first-run Getting Started (`/`) |
| `breederName` | Breeder name | shell (active) | `workspace_settings.breeder_name` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Farm & Breeder Identity; printed pedigrees |
| `preferredUnit` | Weight units | shell (active) | `workspace_settings.preferred_unit` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; weight inputs on Animal record / Edit Rabbit |
| `currencyCode` | Currency | shell (active) | `workspace_settings.currency_code` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards |
| `defaultSpecies` | Default species | shell (active) | `workspace_settings.default_species` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; first-run Getting Started (`/`) |
| `pinnedLandingSpecies` | Pinned landing species | shell (active) | `workspace_settings.pinned_landing_species` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; HomeSpeciesScreen landing pin |
| `defaultGenerations` | Default pedigree generations | shell (active) | `workspace_settings.default_generations` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Pedigree (`/pedigree/`) |
| `pedigreePreviewGenerations` | Pedigree preview generations | pedigree (active) | `workspace_settings.extra_settings_json.pedigreePreviewGenerations` | yes | no | yes | yes — JSON inside SQLite column | Settings → Species & Pedigree Standards; Pedigree (`/pedigree/`) |
| `themeMode` | Theme | shell (active) | `workspace_settings.theme_mode` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Appearance & Custom Color Studio; whole app theme |
| `customColors` | Custom theme colors | shell (active) | `workspace_settings.custom_colors_json` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Appearance & Custom Color Studio |
| `imageOptimizationPreset` | Photo quality preset | shell (active) | `workspace_settings.image_optimization_preset` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Device Storage, Photos & Memory; Animal record + Add Photos |
| `showHomeSummaryGrid` | Show home summary strip | shell (active) | `workspace_settings.extra_settings_json.showHomeSummaryGrid` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance; Home / Species dashboard (`/`) |
| `workspaceNameOnboarded` | Farm name onboarded | shell (active) | `workspace_settings.extra_settings_json.workspaceNameOnboarded` | yes | no | yes | yes — JSON inside SQLite column | First-run Getting Started (`/`); Settings → Farm & Breeder Identity |
| `setupCompletedAt` | Setup completed at | shell (active) | `workspace_settings.extra_settings_json.setupCompletedAt` | yes | no | yes | yes — JSON inside SQLite column | First-run Getting Started (`/`); Settings → Farm & Breeder Identity |
| `initialWorkspaceMode` | Initial workspace mode | shell (active) | `workspace_settings.extra_settings_json.initialWorkspaceMode` | yes | no | yes | yes — JSON inside SQLite column | First-run Getting Started (`/`) |
| `ignoredTaskIds` | Ignored task IDs | shell (active) | `workspace_settings.extra_settings_json.ignoredTaskIds` | yes | no | yes | yes — JSON inside SQLite column | Home / species hub task card; Tasks (`/tasks/`) |
| `dismissedTaskGroupKeys` | Dismissed task groups | shell (active) | `workspace_settings.extra_settings_json.dismissedTaskGroupKeys` | yes | no | yes | yes — JSON inside SQLite column | Home / species hub task card; Tasks (`/tasks/`) |
| `dismissedMemoAlertSignatures` | Dismissed memo alerts | shell (active) | `workspace_settings.extra_settings_json.dismissedMemoAlertSignatures` | yes | no | yes | yes — JSON inside SQLite column | Memo (`/memo/`) alert cards |
| `speciesHubBlockOrder` | Species hub block order | shell (active) | `workspace_settings.extra_settings_json.speciesHubBlockOrder` | yes | no | yes | yes — JSON inside SQLite column | Settings → Species & Pedigree Standards; Species dashboard (`/`) |
| `speciesHerdView` | Herd view preference | shell (active) | `workspace_settings.extra_settings_json.speciesHerdView` | yes | no | yes | yes — JSON inside SQLite column | Herd (`/herd/`) view preference |
| `includePhotoOnPedigree` | Include photo on pedigree | shell (active) | `workspace_settings.extra_settings_json.includePhotoOnPedigree` | yes | no | yes | yes — JSON inside SQLite column | Settings → Species & Pedigree Standards; Pedigree (`/pedigree/`) |
| `breederLogoDataUrl` | Breeder logo | shell (active) | `workspace_settings.extra_settings_json.breederLogoDataUrl` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees / share card |
| `breederEmail` | Breeder email | shell (active) | `workspace_settings.extra_settings_json.breederEmail` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederPhone` | Breeder phone | shell (active) | `workspace_settings.extra_settings_json.breederPhone` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederAddress` | Breeder address | shell (active) | `workspace_settings.extra_settings_json.breederAddress` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederLocation` | Breeder location | shell (active) | `workspace_settings.extra_settings_json.breederLocation` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederZip` | Breeder ZIP | shell (active) | `workspace_settings.extra_settings_json.breederZip` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederCountry` | Breeder country | shell (active) | `workspace_settings.extra_settings_json.breederCountry` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `breederWebsite` | Breeder website | shell (active) | `workspace_settings.extra_settings_json.breederWebsite` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; printed pedigrees |
| `showcaseTagline` | Showcase tagline | shell (active) | `workspace_settings.extra_settings_json.showcaseTagline` | yes | no | yes | yes — JSON inside SQLite column | Settings → Farm & Breeder Identity; show cards / share card |
| `calendarSync` | Calendar sync settings | shell (active) | `workspace_settings.extra_settings_json.calendarSync` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `calendarImport` | Calendar import settings | shell (active) | `workspace_settings.extra_settings_json.calendarImport` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `weatherForecast` | Weather forecast settings | shell (active) | `workspace_settings.extra_settings_json.weatherForecast` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `autoOffloadRetiredToOpfs` | Auto-offload retired animals | shell (active) | `workspace_settings.extra_settings_json.autoOffloadRetiredToOpfs` | yes | no | yes | yes — JSON inside SQLite column | Settings → Device Storage, Photos & Memory; Animal record cold-store flow |
| `feedTagPurgeWindowDays` | Feed tag purge window (days) | shell (active) | `workspace_settings.extra_settings_json.feedTagPurgeWindowDays` | yes | no | yes | yes — JSON inside SQLite column | Feed Ledger (`/feed/`, hidden) purge settings when active; Settings → Species & Pedigree Standards |
| `enableJudgeNotebook` | Enable Judge's Notebook | shell (active) | `workspace_settings.extra_settings_json.enableJudgeNotebook` | yes | no | yes | yes — JSON inside SQLite column | Judge's Notebook (`/judge/`, hidden) enable step when active; Settings |
| `showShowBreederTerms` | Show breeder terms | shell (active) | `workspace_settings.extra_settings_json.showShowBreederTerms` | yes | no | yes | yes — JSON inside SQLite column | Settings → Species & Pedigree Standards; Animal record (Wright COI label) |
| `lastBackupMeta` | Last backup | backup-vault (active) | `workspace_settings.extra_settings_json.lastBackupMeta` | yes | no | yes — parsed; cleared by `stripRestoredBackupBookkeeping` on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup status; Settings backup card |
| `lastRestoreMeta` | Last restore | backup-vault (active) | `workspace_settings.extra_settings_json.lastRestoreMeta` | yes | no | yes — parsed; replaced with the fresh restore stamp on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) restore status |
| `backupReminderSnoozedUntilMs` | Backup reminder snoozed until | backup-vault (active) | `workspace_settings.extra_settings_json.backupReminderSnoozedUntilMs` | yes | no | yes — parsed; cleared by `stripRestoredBackupBookkeeping` on a real restore | yes — JSON inside SQLite column | Home backup reminder banner; Import / Export Hub (`/import-export/`) |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `workspace_settings.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### CustomThemeColors — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lightPrimary` | Light primary color | shell (active) | `workspace_settings.custom_colors_json.lightPrimary` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `lightAccent` | Light accent color | shell (active) | `workspace_settings.custom_colors_json.lightAccent` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `lightMale` | Light male color | shell (active) | `workspace_settings.custom_colors_json.lightMale` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `lightCanvas` | Light canvas color | shell (active) | `workspace_settings.custom_colors_json.lightCanvas` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `lightSurface` | Light surface color | shell (active) | `workspace_settings.custom_colors_json.lightSurface` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `darkPrimary` | Dark primary color | shell (active) | `workspace_settings.custom_colors_json.darkPrimary` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `darkAccent` | Dark accent color | shell (active) | `workspace_settings.custom_colors_json.darkAccent` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `darkMale` | Dark male color | shell (active) | `workspace_settings.custom_colors_json.darkMale` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `darkCanvas` | Dark canvas color | shell (active) | `workspace_settings.custom_colors_json.darkCanvas` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |
| `darkSurface` | Dark surface color | shell (active) | `workspace_settings.custom_colors_json.darkSurface` | yes | no | yes | yes — JSON inside SQLite column | Settings → Appearance & Custom Color Studio |

### CalendarSyncSettings — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autoAddNewTasks` | Auto Add New Tasks | shell (active) | `workspace_settings.extra_settings_json.calendarSync.autoAddNewTasks` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `includeBreedingTasks` | Include Breeding Tasks | shell (active) | `workspace_settings.extra_settings_json.calendarSync.includeBreedingTasks` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `includeManualTasks` | Include Manual Tasks | shell (active) | `workspace_settings.extra_settings_json.calendarSync.includeManualTasks` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `reminderTimeLocal` | Reminder Time Local | shell (active) | `workspace_settings.extra_settings_json.calendarSync.reminderTimeLocal` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `alarmEnabled` | Alarm Enabled | shell (active) | `workspace_settings.extra_settings_json.calendarSync.alarmEnabled` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `alarmMinutesBefore` | Alarm Minutes Before | shell (active) | `workspace_settings.extra_settings_json.calendarSync.alarmMinutesBefore` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `alarmMinutesBeforeList` | Alarm Minutes Before List | shell (active) | `workspace_settings.extra_settings_json.calendarSync.alarmMinutesBeforeList` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `includeAnimalPrefix` | Include Animal Prefix | shell (active) | `workspace_settings.extra_settings_json.calendarSync.includeAnimalPrefix` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `includeAnimalName` | Include Animal Name | shell (active) | `workspace_settings.extra_settings_json.calendarSync.includeAnimalName` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `deliveryMode` | Delivery Mode | shell (active) | `workspace_settings.extra_settings_json.calendarSync.deliveryMode` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `googleCalendarId` | Google Calendar ID | shell (active) | `workspace_settings.extra_settings_json.calendarSync.googleCalendarId` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `googleCalendarName` | Google Calendar Name | shell (active) | `workspace_settings.extra_settings_json.calendarSync.googleCalendarName` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `googleCalendarOAuthClientId` | Google Calendar OAuth Client ID | shell (active) | `workspace_settings.extra_settings_json.calendarSync.googleCalendarOAuthClientId` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |

### CalendarImportSettings — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `speciesCodes` | Species Codes | shell (active) | `workspace_settings.extra_settings_json.calendarImport.speciesCodes` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `identifierField` | Identifier Field | shell (active) | `workspace_settings.extra_settings_json.calendarImport.identifierField` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `pairOrder` | Pair Order | shell (active) | `workspace_settings.extra_settings_json.calendarImport.pairOrder` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `titlesHaveNoSpeciesCode` | Titles Have No Species Code | shell (active) | `workspace_settings.extra_settings_json.calendarImport.titlesHaveNoSpeciesCode` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |
| `defaultSpeciesName` | Default Species Name | shell (active) | `workspace_settings.extra_settings_json.calendarImport.defaultSpeciesName` | yes | no | yes | yes — JSON inside SQLite column | Settings → Calendar Integration & Task Alarms; Calendar (`/calendar/`, hidden) when active |

### WeatherForecastSettings — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `enabled` | Enabled | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.enabled` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `locationLabel` | Location Label | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.locationLabel` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `latitude` | Latitude | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.latitude` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `longitude` | Longitude | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.longitude` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `temperatureUnit` | Temperature Unit | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.temperatureUnit` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |
| `promptAnswered` | Prompt Answered | shell (active) | `workspace_settings.extra_settings_json.weatherForecast.promptAnswered` | yes | no | yes | yes — JSON inside SQLite column | Home weather card (`/`); Settings → Calendar Integration & Task Alarms |

### lastBackupMeta — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `exportedAtIso` | Exported at | backup-vault (active) | `workspace_settings.extra_settings_json.lastBackupMeta.exportedAtIso` | yes | no | yes — parsed; cleared on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |
| `format` | Format | backup-vault (active) | `workspace_settings.extra_settings_json.lastBackupMeta.format` | yes | no | yes — parsed; cleared on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |
| `fileName` | File name | backup-vault (active) | `workspace_settings.extra_settings_json.lastBackupMeta.fileName` | yes | no | yes — parsed; cleared on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |

### lastRestoreMeta — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `restoredAtIso` | Restored at | backup-vault (active) | `workspace_settings.extra_settings_json.lastRestoreMeta.restoredAtIso` | yes | no | yes — parsed; replaced on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |
| `fileName` | File name | backup-vault (active) | `workspace_settings.extra_settings_json.lastRestoreMeta.fileName` | yes | no | yes — parsed; replaced on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |
| `format` | Format | backup-vault (active) | `workspace_settings.extra_settings_json.lastRestoreMeta.format` | yes | no | yes — parsed; replaced on a real restore | yes — JSON inside SQLite column | Import / Export Hub (`/import-export/`) backup and restore status |

### SpeciesProfile — table `species_profiles`

Type `SpeciesProfile`; mapper `mapSpeciesProfileRow`; writer `upsertSpeciesRow`. 25 columns; JSON columns `example_breeds_json`, `milestones_json`, `breed_overrides_json`, `target_weight_curve_json`, `crossbreed_json`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `species_profiles.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `name` | Species name | shell (active) | `species_profiles.name` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `sortOrder` | Sort order | shell (active) | `species_profiles.sort_order` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `defaultAnimalPrefix` | Default animal prefix | shell (active) | `species_profiles.default_animal_prefix` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `preferredUnit` | Weight units | shell (active) | `species_profiles.preferred_unit` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `memoText` | Species memo | shell (active) | `species_profiles.memo_text` | yes | no | yes | yes — SQLite column (schema v18) | Memo (`/memo/`) species memo; Species editor modal |
| `memoUpdatedAt` | Memo updated at | shell (active) | `species_profiles.memo_updated_at` | yes | no | yes | yes — SQLite column (schema v18) | Memo (`/memo/`) species memo; Species editor modal |
| `gestationDays` | Gestation days | shell (active) | `species_profiles.gestation_days` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) schedule; Tasks (`/tasks/`) generated dates |
| `rebreedDaysAfterBirth` | Rebreed after birth (days) | shell (active) | `species_profiles.rebreed_days_after_birth` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) schedule; Tasks (`/tasks/`) generated dates |
| `weanDaysAfterBirth` | Wean after birth (days) | shell (active) | `species_profiles.wean_days_after_birth` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) schedule; Tasks (`/tasks/`) generated dates |
| `maturityDays` | Maturity age (days) | shell (active) | `species_profiles.maturity_days` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) schedule; Tasks (`/tasks/`) generated dates |
| `juniorAgeMonths` | Junior age (months) | shell (active) | `species_profiles.junior_age_months` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) schedule; Tasks (`/tasks/`) generated dates |
| `birthEventLabel` | Birth event label | shell (active) | `species_profiles.birth_event_label` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `maleLabel` | Male label | shell (active) | `species_profiles.male_label` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `femaleLabel` | Female label | shell (active) | `species_profiles.female_label` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `offspringLabel` | Offspring label | shell (active) | `species_profiles.offspring_label` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `exampleBreeds` | Example breeds | shell (active) | `species_profiles.example_breeds_json` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `milestones` | Milestones | shell (active) | `species_profiles.milestones_json` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `breedOverrides` | Breed schedule overrides | shell (active) | `species_profiles.breed_overrides_json` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `targetWeightCurve` | Target weight curve | shell (active) | `species_profiles.target_weight_curve_json` | yes | no | yes | yes — SQLite column (schema v18) | Species editor modal; Growth Lab (`/growth/`, hidden) when active |
| `crossbreed` | No keeper label (controls removed) | shell (active) | `species_profiles.crossbreed_json` | yes | no | yes | yes — SQLite column (schema v18) | No screen shows it — crossbreed controls removed by HIDE-CROSSBREED-1; removal candidate |
| `earNumberUniqueness` | Ear number uniqueness | shell (active) | `species_profiles.ear_number_uniqueness` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `recordStillbornOffspring` | Record stillborn offspring | shell (active) | `species_profiles.record_stillborn_offspring` | yes | no | yes | yes — SQLite column (schema v18) | Settings → Species & Pedigree Standards; Species editor modal; species header |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `species_profiles.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `species_profiles.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### SpeciesMilestoneTemplate — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `label` | Cage / Pen label | shell (active) | `species_profiles.milestones_json[].label` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `relativeTo` | Relative to | shell (active) | `species_profiles.milestones_json[].relativeTo` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `daysOffset` | Days offset | shell (active) | `species_profiles.milestones_json[].daysOffset` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `category` | Category | shell (active) | `species_profiles.milestones_json[].category` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |
| `priority` | Priority | shell (active) | `species_profiles.milestones_json[].priority` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) and Tasks (`/tasks/`) schedules |

### BreedScheduleOverride — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `breed` | Breed | shell (active) | `species_profiles.breed_overrides_json[].breed` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `gestationDays` | Gestation days | shell (active) | `species_profiles.breed_overrides_json[].gestationDays` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `weanDaysAfterBirth` | Wean after birth (days) | shell (active) | `species_profiles.breed_overrides_json[].weanDaysAfterBirth` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `rebreedDaysAfterBirth` | Rebreed after birth (days) | shell (active) | `species_profiles.breed_overrides_json[].rebreedDaysAfterBirth` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `maturityDays` | Maturity age (days) | shell (active) | `species_profiles.breed_overrides_json[].maturityDays` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `milestoneOverrides` | Milestone overrides | shell (active) | `species_profiles.breed_overrides_json[].milestoneOverrides` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `milestoneOverrides[].label` | Milestone Overrides[].label | shell (active) | `species_profiles.breed_overrides_json[].milestoneOverrides[].label` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |
| `milestoneOverrides[].daysOffset` | Milestone Overrides[].days Offset | shell (active) | `species_profiles.breed_overrides_json[].milestoneOverrides[].daysOffset` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Breeding (`/breeding/`) schedule |

### TargetWeightPoint — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ageDays` | Age (days) | shell (active) | `species_profiles.target_weight_curve_json[].ageDays` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Growth Lab (`/growth/`, hidden) when active |
| `weightGrams` | Weight | shell (active) | `species_profiles.target_weight_curve_json[].weightGrams` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Growth Lab (`/growth/`, hidden) when active |
| `label` | Cage / Pen label | shell (active) | `species_profiles.target_weight_curve_json[].label` | yes | no | yes | yes — JSON inside SQLite column | Species editor modal; Growth Lab (`/growth/`, hidden) when active |

### SpeciesCrossbreedSettings — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `naming` | No keeper label (controls removed) | shell (active) | `species_profiles.crossbreed_json.naming` | yes | no | yes | yes — JSON inside SQLite column | No screen shows it — crossbreed controls removed by HIDE-CROSSBREED-1; removal candidate |
| `muttBreed` | No keeper label (controls removed) | shell (active) | `species_profiles.crossbreed_json.muttBreed` | yes | no | yes | yes — JSON inside SQLite column | No screen shows it — crossbreed controls removed by HIDE-CROSSBREED-1; removal candidate |
| `autoPromote` | No keeper label (controls removed) | shell (active) | `species_profiles.crossbreed_json.autoPromote` | yes | no | yes | yes — JSON inside SQLite column | No screen shows it — crossbreed controls removed by HIDE-CROSSBREED-1; removal candidate |
| `pedigreeDepth` | No keeper label (controls removed) | shell (active) | `species_profiles.crossbreed_json.pedigreeDepth` | yes | no | yes | yes — JSON inside SQLite column | No screen shows it — crossbreed controls removed by HIDE-CROSSBREED-1; removal candidate |

### Animal — table `animals`

Type `Animal` (`src/domain/models/herdRecords.ts`); mapper `mapSqliteAnimalRow`; writer `upsertAnimalRow`. 48 columns; `deletedAtIso`, `importShowName` and `importShowAward` are type-only with no SQLite column, and `_rev` is never stored.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `animals.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `tattoo` | Ear Tattoo / Tag ID | herd (active) | `animals.tattoo` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) list/record; Edit Rabbit; Reports ID Cross-Reference / ID Tags (hidden) when active; CSV |
| `name` | Animal Name | herd (active) | `animals.name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) list; Animal record; Edit Rabbit; Pedigree; Breeding; Tasks; CSV |
| `species` | Species | herd (active) | `animals.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`); Animal record; Edit Rabbit (locked); Breeding; Tasks; Settings |
| `breed` | Breed | herd (active) | `animals.breed` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) row; Animal record (merged header); Edit Rabbit; Pedigree; Reports roster (hidden) when active; CSV |
| `variety` | Variety / Color | herd (active) | `animals.variety` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) row; Animal record (merged header); Edit Rabbit; Pedigree; Reports roster (hidden) when active; CSV |
| `sex` | Sex | herd (active) | `animals.sex` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) filters/row; Animal record; Edit Rabbit; breeding pickers; CSV |
| `status` | Herd Status | herd (active) | `animals.status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) filters; Animal record; Edit Rabbit; Reports (hidden) when active; CSV |
| `archived` | Archived / Non-Active (Retain for Pedigrees Only) | herd (active) | `animals.archived` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) Archived tab/filter; Animal record; Edit Rabbit toggle; CSV |
| `deletedAtIso` | No keeper label (internal — not keeper data; delete tombstone) | herd (active) | No SQLite column (type only) | yes | no | yes (parser keeps in memory; not persisted to SQLite) | no — no SQLite column | No keeper screen (internal delete tombstone; not keeper data) |
| `needsAttention` | Needs Attention (Review / Complete Record) | herd (active) | `animals.needs_attention` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) badge; Animal record banner; Edit Rabbit toggle; Home review reminder; CSV |
| `ignoredConflicts` | Ignored conflicts / warnings | herd (active) | `animals.ignored_conflicts_json` | yes | no | yes | yes — SQLite column (schema v18) | Animal record soft-warning line / Re-enable Alert; Edit conflict action |
| `needsFixLater` | Ear # to fix | herd (active) | `animals.needs_fix_later` | yes | no | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) "Ear # to fix" badge; Edit Rabbit Add anyway |
| `birthDateIso` | Birth Date | herd (active) | `animals.birth_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) row; Animal record; Edit Rabbit; Pedigree; Reports (hidden) when active; CSV |
| `weanedDateIso` | No keeper label (no screen reads it) | herd (active) | `animals.weaned_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No screen reads it — written by the weaning outcome; removal candidate |
| `weightGrams` | Weight | herd (active) | `animals.weight_grams` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Herd (`/herd/`) row; Animal record Weight; Edit Rabbit; Reports Weight Gain (hidden) when active; Pedigree; CSV |
| `genotype` | Genotype | genetics (hidden) | `animals.genotype_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Animal record genetics panel and Edit Rabbit genetics when active; CSV |
| `genotypeRaw` | Genotype (raw) | genetics (hidden) | `animals.genotype_raw` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Edit Rabbit genetics section when active; CSV |
| `rufusLevel` | Rufus level | genetics (hidden) | `animals.rufus_level` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Animal record genetics panel and Edit Rabbit when active; CSV |
| `suspectedCarrierOf` | Suspected Carrier Of | genetics (hidden) | `animals.suspected_carrier_of_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Animal record genetics panel and Edit Rabbit when active; CSV |
| `confirmedCarrierOf` | Confirmed Carrier Of | genetics (hidden) | `animals.confirmed_carrier_of_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Animal record genetics panel and Edit Rabbit when active; CSV |
| `clearedCarrierOf` | Cleared Carrier Of | genetics (hidden) | `animals.cleared_carrier_of_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (genetics hidden); Animal record genetics panel and Edit Rabbit when active; CSV |
| `registrationNumber` | Registration # (record: Registration / GC) | herd (active) | `animals.registration_number` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Registration / GC; Edit Rabbit More details Registration #; Reports ID Cross-Reference / ID Tags (hidden) when active; CSV |
| `grandChampionNumber` | Grand Champion # (record: Registration / GC) | herd (active) | `animals.grand_champion_number` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Registration / GC, Show Legs / GC and Show Honors pill; Edit Rabbit More details Grand Champion # (input hidden while shows hidden); Shows / E-Legs / Pedigree / Reports (hidden) when active; CSV |
| `legsCount` | Show Legs Won (record: Show Legs / GC) | herd (active) | `animals.legs_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Show Legs / GC; Edit Rabbit Show Legs Won (hidden while shows and e-legs hidden); Shows / E-Legs (hidden) when active; CSV Show_Legs; Pedigree omits count |
| `cageLocation` | Cage / Pen Location | cages (hidden) | `animals.cage_location` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Edit Rabbit Cage / Pen Location and Cages panels when active; CSV Cage_Location |
| `breederName` | Breeder | herd (active) | `animals.breeder_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Breeder; Edit Rabbit Breeder; CSV |
| `ownerName` | Owner | herd (active) | `animals.owner_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Owner; Edit Rabbit Owner; Reports (hidden) when active; CSV |
| `ownershipType` | Ownership | herd (active) | `animals.ownership_type` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record / Herd row when not Owned; Edit Rabbit ownership buttons; Reports (hidden) when active; CSV |
| `culled` | Cull — remove from breeding | herd (active) | `animals.culled` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record cull line; Herd (`/herd/`) Cull list; Edit Rabbit Cull section; CSV |
| `cullKind` | Cull kind (soft / hard) | herd (active) | `animals.cull_kind` | yes | no | yes | yes — SQLite column (schema v18) | Animal record cull line (via getCullKind); Edit Rabbit Cull radio buttons |
| `cullDateIso` | Cull date | herd (active) | `animals.cull_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record cull line; Edit Rabbit Cull section; CSV |
| `cullReason` | Cull reason | herd (active) | `animals.cull_reason` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record cull line; Edit Rabbit Cull section; CSV |
| `deceasedDateIso` | Deceased date | herd (active) | `animals.deceased_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Deceased line; Edit Rabbit Loss Details when Deceased; CSV |
| `deathCause` | Cause of death | herd (active) | `animals.death_cause` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Deceased line; Edit Rabbit Loss Details when Deceased; CSV |
| `soldDateIso` | Sold date | herd (active) | `animals.sold_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Sold line; Edit Rabbit Sold Stock Details when Sold; CSV |
| `salePriceCents` | Sale price | herd (active) | `animals.sale_price_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Sold line; Edit Rabbit Sold Stock Details when Sold; CSV |
| `purchaseCostCents` | Purchase cost | economics (hidden) | `animals.purchase_cost_cents` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Edit Rabbit More details purchase cost hidden by ModuleOwned economics |
| `buyerName` | Buyer | herd (active) | `animals.buyer_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Sold line; Edit Rabbit Sold Stock Details when Sold; CSV |
| `forSale` | Listed For Sale | herd (active) | `animals.for_sale` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Listed For Sale; Herd (`/herd/`) row; Edit Rabbit Showcase edit hidden with pedigree-cards |
| `askingPriceCents` | Asking price | herd (active) | `animals.asking_price_cents` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Listed For Sale line; Edit Rabbit Showcase edit hidden with pedigree-cards |
| `saleNotes` | Sale notes | herd (active) | `animals.sale_notes` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Listed For Sale line; Edit Rabbit Showcase edit hidden with pedigree-cards |
| `sireId` | Sire (Buck) | herd (active) | `animals.sire_id` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Direct Lineage; Edit Rabbit Parents; Pedigree; Breeding; CSV (as parent name) |
| `damId` | Dam (Doe) | herd (active) | `animals.dam_id` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Direct Lineage; Edit Rabbit Parents; Pedigree; Breeding; CSV (as parent name) |
| `notes` | Animal Notes | herd (active) | `animals.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Animal record Notes; Edit Rabbit Animal Notes; CSV |
| `importShowName` | No keeper label (internal — not keeper data; importer only) | csv-importer (active) | No SQLite column (type only) | yes | no | yes (parser keeps in memory; not persisted to SQLite) | no — no SQLite column | No keeper screen (internal importer field; not in SQLite) |
| `importShowAward` | No keeper label (internal — not keeper data; importer only) | csv-importer (active) | No SQLite column (type only) | yes | no | yes (parser keeps in memory; not persisted to SQLite) | no — no SQLite column | No keeper screen (internal importer field; not in SQLite) |
| `offloadedColdKey` | Cold-store key | herd (active) | `animals.offloaded_cold_key` | yes | no | yes | yes — SQLite column (schema v18) | Animal record cold-store stub; archived offload flow |
| `offloadedAtIso` | Offloaded date | herd (active) | `animals.offloaded_at_iso` | yes | no | yes | yes — SQLite column (schema v18) | Animal record cold-store stub date; archived offload flow |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `animals.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `animals.updated_at` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### AnimalPhoto — table `animal_photos`

Type `AnimalPhoto`; mapper `mapAnimalPhotoRow`; writer `upsertAnimalPhotoRow`. 16 columns; photo bytes are compressed data URLs.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `animal_photos.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | herd (active) | `animal_photos.species` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `animalId` | Animal | herd (active) | `animal_photos.animal_id` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `isPrimary` | Primary photo | herd (active) | `animal_photos.is_primary` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `sortOrder` | Sort order | herd (active) | `animal_photos.sort_order` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `caption` | Photo caption | herd (active) | `animal_photos.caption` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `originalFileName` | Original file name | herd (active) | `animal_photos.original_file_name` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `mimeType` | MIME type | herd (active) | `animal_photos.mime_type` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `width` | Width | herd (active) | `animal_photos.width` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `height` | Height | herd (active) | `animal_photos.height` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `originalBytes` | Original size (bytes) | herd (active) | `animal_photos.original_bytes` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `storedBytes` | Stored size (bytes) | herd (active) | `animal_photos.stored_bytes` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `thumbnailDataUrl` | Photo thumbnail | herd (active) | `animal_photos.thumbnail_data_url` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `dataUrl` | Photo image | herd (active) | `animal_photos.data_url` | yes | no | yes | yes — SQLite column (schema v18) | Animal record (`/herd/`) Animal Photos gallery / + Add Photos |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `animal_photos.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `animal_photos.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### CageLocation — table `cages`

Type `CageLocation`; mapper `mapCageRow`; writer `upsertCageRow`. 17 columns; Cages is hidden (`cages`), and the five feed fields belong to hidden `feed`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `cages.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | cages (hidden) | `cages.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `label` | Cage / Pen label | cages (hidden) | `cages.label` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `section` | Section | cages (hidden) | `cages.section` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `capacity` | Capacity | cages (hidden) | `cages.capacity` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `notes` | Animal Notes | cages (hidden) | `cages.notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `unitType` | Unit type | cages (hidden) | `cages.unit_type` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `feedLotName` | Feed lot name | feed (hidden) | `cages.feed_lot_name` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages and feed hidden); Cages feed panels when active |
| `feedStockRemaining` | Feed stock remaining | feed (hidden) | `cages.feed_stock_remaining` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages and feed hidden); Cages feed panels when active |
| `feedStockUnit` | Feed stock unit | feed (hidden) | `cages.feed_stock_unit` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages and feed hidden); Cages feed panels when active |
| `dailyRationNote` | Daily ration note | feed (hidden) | `cages.daily_ration_note` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages and feed hidden); Cages feed panels when active |
| `feedLowThreshold` | Feed low threshold | feed (hidden) | `cages.feed_low_threshold` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages and feed hidden); Cages feed panels when active |
| `maintenanceIntervalDays` | Maintenance interval (days) | cages (hidden) | `cages.maintenance_interval_days` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `maintenanceTaskLabel` | Maintenance task label | cages (hidden) | `cages.maintenance_task_label` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `lastMaintenanceDateIso` | Last maintenance date | cages (hidden) | `cages.last_maintenance_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (cages hidden); Cages hub panels and Edit Rabbit Cage / Pen Location when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `cages.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `cages.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### BreedingRecord — table `breedings`

Type `BreedingRecord`; mapper `mapBreedingRow`; writer `upsertBreedingRow`. 29 columns; `litter_weight_milestones_json` holds `LitterWeightMilestone[]`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `breedings.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | breeding (active) | `breedings.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `sireId` | Sire (Buck) | breeding (active) | `breedings.sire_id` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `damId` | Dam (Doe) | breeding (active) | `breedings.dam_id` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `sireName` | Sire name | breeding (active) | `breedings.sire_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `damName` | Dam name | breeding (active) | `breedings.dam_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `bredDateIso` | Breeding Date | breeding (active) | `breedings.bred_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `expectedDueDateIso` | Due date | breeding (active) | `breedings.expected_due_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `actualBirthDateIso` | Kindling date | breeding (active) | `breedings.actual_birth_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `projectedCoiPercent` | Projected COI % | breeding (active) | `breedings.projected_coi_percent` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `liveCount` | Live | breeding (active) | `breedings.live_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `stillbornCount` | Stillborn | breeding (active) | `breedings.stillborn_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `fosteredCount` | Fostered | breeding (active) | `breedings.fostered_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `weanedCount` | Weaned | breeding (active) | `breedings.weaned_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `weanedDateIso` | Weaned date | breeding (active) | `breedings.weaned_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `offspringCreated` | Offspring added to herd | breeding (active) | `breedings.offspring_created` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `status` | Herd Status | breeding (active) | `breedings.status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `serviceFeeCents` | Service fee | breeding (active) | `breedings.service_fee_cents` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `serviceFeeDirection` | Service fee direction | breeding (active) | `breedings.service_fee_direction` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `ultrasoundDateIso` | Ultrasound date | breeding (active) | `breedings.ultrasound_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `ultrasoundResult` | Ultrasound result | breeding (active) | `breedings.ultrasound_result` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `ultrasoundFetalCount` | Ultrasound fetal count | breeding (active) | `breedings.ultrasound_fetal_count` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `ultrasoundProjectedDueIso` | Ultrasound projected due date | breeding (active) | `breedings.ultrasound_projected_due_iso` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `palpationResult` | Palpation result | breeding (active) | `breedings.palpation_result` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `palpationDateIso` | Palpation date | breeding (active) | `breedings.palpation_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `litterWeightMilestones` | Litter weight milestones | breeding (active) | `breedings.litter_weight_milestones_json` | yes | no | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `notes` | Notes | breeding (active) | `breedings.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | Breeding (`/breeding/`) ledger, Pairing Logger, outcome dialog and Breeding Certificate; Tasks (`/tasks/`) for due and kindling dates |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `breedings.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `breedings.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### LitterWeightMilestone — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | breeding (active) | `breedings.litter_weight_milestones_json[].id` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (system field) |
| `ageDays` | Age (days) | breeding (active) | `breedings.litter_weight_milestones_json[].ageDays` | yes | no | yes | yes — JSON inside SQLite column | Breeding (`/breeding/`) outcome dialog (Log Kindling / Counts) |
| `dateIso` | Date | growth (hidden) | `breedings.litter_weight_milestones_json[].dateIso` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (growth hidden); Growth Lab (`/growth/`) reads it when active |
| `label` | Cage / Pen label | breeding (active) | `breedings.litter_weight_milestones_json[].label` | yes | no | yes | yes — JSON inside SQLite column | Breeding (`/breeding/`) outcome dialog (Log Kindling / Counts) |
| `liveCount` | Live | breeding (active) | `breedings.litter_weight_milestones_json[].liveCount` | yes | no | yes | yes — JSON inside SQLite column | Breeding (`/breeding/`) outcome dialog (Log Kindling / Counts) |
| `totalWeightGrams` | Total weight | breeding (active) | `breedings.litter_weight_milestones_json[].totalWeightGrams` | yes | no | yes | yes — JSON inside SQLite column | Breeding (`/breeding/`) outcome dialog (Log Kindling / Counts) |
| `avgWeightGrams` | Average weight | breeding (active) | `breedings.litter_weight_milestones_json[].avgWeightGrams` | yes | no | yes | yes — JSON inside SQLite column | Breeding (`/breeding/`) outcome dialog (Log Kindling / Counts) |
| `notes` | No keeper label (no screen reads it) | breeding (active) | `breedings.litter_weight_milestones_json[].notes` | yes | no | yes | yes — JSON inside SQLite column | No screen reads it — written/preserved in litter weigh-ins; removal candidate |

### WorkspaceTask — table `workspace_tasks`

Type `WorkspaceTask`; mapper `mapTaskRow`; writer `upsertTaskRow`. 13 columns; `startDateIso` is present in SQLite and restored (DD-RESTORE-1 fixed in `347d42592`).

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `workspace_tasks.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | tasks (active) | `workspace_tasks.species` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor |
| `title` | Title | tasks (active) | `workspace_tasks.title` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor; Home / species hub chore cards |
| `category` | Category | tasks (active) | `workspace_tasks.category` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor |
| `priority` | Priority | tasks (active) | `workspace_tasks.priority` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor |
| `startDateIso` | Start date | tasks (active) | `workspace_tasks.start_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) editor; Calendar (`/calendar/`, hidden) when active |
| `dueDateIso` | Due date | tasks (active) | `workspace_tasks.due_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor; Home overdue cards; Calendar (`/calendar/`, hidden) when active |
| `linkedAnimalId` | Linked animal | tasks (active) | `workspace_tasks.linked_animal_id` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor |
| `linkedAnimalName` | Animal | tasks (active) | `workspace_tasks.linked_animal_name` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) row linked-animal line |
| `linkedBreedingId` | Linked breeding | tasks (active) | `workspace_tasks.linked_breeding_id` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) list/editor |
| `completed` | Done | tasks (active) | `workspace_tasks.completed` | yes | no | yes | yes — SQLite column (schema v18) | Tasks (`/tasks/`) Done filter and tick-off control |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `workspace_tasks.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `workspace_tasks.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### CareLog — table `care_logs`

Type `CareLog`; mapper `mapCareLogRow`; writer `upsertCareLogRow`. 22 columns; `show_leg_earned` is the care-log leg flag.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `care_logs.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | herd (active) | `care_logs.species` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form |
| `animalId` | Animal | herd (active) | `care_logs.animal_id` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form |
| `dateIso` | Date | herd (active) | `care_logs.date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal entry; Log Weight / Care form Entry date |
| `type` | Entry type | herd (active) | `care_logs.type` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal entry; Log Weight / Care form Entry type |
| `title` | Title | herd (active) | `care_logs.title` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal entry; Log Weight / Care form Short summary |
| `weightGrams` | Weight | herd (active) | `care_logs.weight_grams` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form; Bench (`/bench/`) weigh-in |
| `showLegEarned` | Earned Official Show Leg (+1 leg) | shows / e-legs (hidden) | `care_logs.show_leg_earned` | yes | no | yes | yes — SQLite column (schema v18) | Animal record care journal "+1 Leg" readout; E-Legs (`/e-legs/`, hidden) checkbox when active |
| `medicationName` | Medication / vaccine name | herd (active) | `care_logs.medication_name` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet) |
| `dosage` | Dosage | herd (active) | `care_logs.dosage` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet) |
| `administrationRoute` | Administration route | herd (active) | `care_logs.administration_route` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet) |
| `withdrawalDays` | Withdrawal days | herd (active) | `care_logs.withdrawal_days` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet) |
| `withdrawalClearDateIso` | Withdrawal clear date | herd (active) | `care_logs.withdrawal_clear_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet); Herd withdrawal filter/sort |
| `bodyConditionScore` | Body condition score (BCS) | herd (active) | `care_logs.body_condition_score` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (BCS); Bench (`/bench/`) |
| `bodyConditionScale` | Body condition scale | herd (active) | `care_logs.body_condition_scale` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (BCS); Bench (`/bench/`) |
| `famachaScore` | FAMACHA eye score | herd (active) | `care_logs.famacha_score` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health Score / BCS) |
| `fecalEggCount` | Fecal egg count (EPG) | herd (active) | `care_logs.fecal_egg_count` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Health / Vet) |
| `ultrasoundResult` | Ultrasound result | herd (active) | `care_logs.ultrasound_result` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Ultrasound) |
| `ultrasoundFetalCount` | Ultrasound fetal count | herd (active) | `care_logs.ultrasound_fetal_count` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal; Log Weight / Care form (Ultrasound) |
| `notes` | Optional notes | herd (active) | `care_logs.notes` | yes | no | yes | yes — SQLite column (schema v18) | Animal record Weights & Care Journal entry; Log Weight / Care form Optional notes |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `care_logs.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `care_logs.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### ShowEvent — table `shows`

Type `ShowEvent`; mapper `mapShowRow`; writer `upsertShowRow`. 12 columns; `results_json` holds `ShowAnimalResult` fields plus `ShowELegAttachment` arrays.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `shows.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | shows (hidden) | `shows.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `name` | Show name | shows (hidden) | `shows.name` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `location` | Location | shows (hidden) | `shows.location` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `sanctioningBody` | Sanctioning body | shows (hidden) | `shows.sanctioning_body` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `eventDateIso` | Show date | shows (hidden) | `shows.event_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `entryDeadlineIso` | Entry deadline | shows (hidden) | `shows.entry_deadline_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `enteredAnimalIds` | Entered animals | shows (hidden) | `shows.entered_animal_ids_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `results` | Results | shows (hidden) | `shows.results_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `notes` | Animal Notes | shows (hidden) | `shows.notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (shows hidden); Shows (`/shows/`) when active; Animal record Show Honors and Pedigree Show Honors summary |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `shows.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `shows.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### ShowAnimalResult — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `animalId` | Animal | shows (hidden) | `shows.results_json[].animalId` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `classPlacement` | Class placement | shows (hidden) | `shows.results_json[].classPlacement` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `awards` | Awards | shows (hidden) | `shows.results_json[].awards` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `judgeName` | Judge | shows (hidden) | `shows.results_json[].judgeName` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `judgeNotes` | Judge notes | shows (hidden) | `shows.results_json[].judgeNotes` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `legsEarned` | Legs Earned | shows (hidden) | `shows.results_json[].legsEarned` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `pointsEarned` | Points earned | shows (hidden) | `shows.results_json[].pointsEarned` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `legCertificateNumber` | Leg certificate # | shows (hidden) | `shows.results_json[].legCertificateNumber` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `eLegAttachments` | E-Leg attachments | shows (hidden) | `shows.results_json[].eLegAttachments` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); Shows (`/shows/`) results editor when active; Animal record Show Honors; E-Legs (`/e-legs/`) when active; Pedigree Show Honors |
| `importShowName` | No keeper label (internal — not keeper data; dropped before storage) | shows (hidden) | Not stored — `normalizeShowResults` drops it | no | no | no — dropped by normalizeShowResults | no — never written | No keeper screen (internal importer field; dropped before storage) |
| `importShowAward` | No keeper label (internal — not keeper data; dropped before storage) | shows (hidden) | Not stored — `normalizeShowResults` drops it | no | no | no — dropped by normalizeShowResults | no — never written | No keeper screen (internal importer field; dropped before storage) |
| `awardNotes` | No keeper label (no screen reads it) | shows (hidden) | `shows.results_json[].awardNotes` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows hidden); no screen read found in code; written by importer; removal candidate |

### ShowELegAttachment — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].id` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (system field) |
| `fileName` | File name | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].fileName` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `mimeType` | MIME type | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].mimeType` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `width` | Width | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].width` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `height` | Height | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].height` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `storedBytes` | Stored size (bytes) | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].storedBytes` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `thumbnailDataUrl` | Photo thumbnail | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].thumbnailDataUrl` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `dataUrl` | Photo image | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].dataUrl` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `caption` | Photo caption | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].caption` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |
| `addedAtIso` | Added At | shows / e-legs (hidden) | `shows.results_json[].eLegAttachments[].addedAtIso` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (shows and e-legs hidden); Animal record Show Honors E-Leg certificates and E-Legs (`/e-legs/`) when active |

### FeedBatch — table `feed_batches`

Type `FeedBatch`; mapper `mapFeedBatchRow`; writer `upsertFeedBatchRow`. 32 columns; hidden `feed` module.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `feed_batches.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | feed (hidden) | `feed_batches.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `brand` | Brand | feed (hidden) | `feed_batches.brand` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `productName` | Product name | feed (hidden) | `feed_batches.product_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `lotNumber` | Lot number | feed (hidden) | `feed_batches.lot_number` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `millCode` | Mill code | feed (hidden) | `feed_batches.mill_code` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `manufactureDateIso` | Manufacture date | feed (hidden) | `feed_batches.manufacture_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `purchaseDateIso` | Purchase date | feed (hidden) | `feed_batches.purchase_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `bagCount` | Bag count | feed (hidden) | `feed_batches.bag_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `bagWeightValue` | Bag weight | feed (hidden) | `feed_batches.bag_weight_value` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `bagWeightUnit` | Bag weight unit | feed (hidden) | `feed_batches.bag_weight_unit` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `totalQuantity` | Total quantity | feed (hidden) | `feed_batches.total_quantity` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `remainingQuantity` | Remaining quantity | feed (hidden) | `feed_batches.remaining_quantity` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `lowStockThreshold` | Low stock threshold | feed (hidden) | `feed_batches.low_stock_threshold` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `totalCostCents` | Total cost | feed (hidden) | `feed_batches.total_cost_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `supplierName` | Supplier | feed (hidden) | `feed_batches.supplier_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `proteinPercent` | Protein % | feed (hidden) | `feed_batches.protein_percent` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `notes` | Notes | feed (hidden) | `feed_batches.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoDataUrl` | Tag photo | feed (hidden) | `feed_batches.tag_photo_data_url` | yes | yes — CSV (as tag photo status) | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoThumbnailDataUrl` | Tag photo thumbnail | feed (hidden) | `feed_batches.tag_photo_thumbnail_data_url` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoMimeType` | Tag photo MIME type | feed (hidden) | `feed_batches.tag_photo_mime_type` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoBytes` | Tag photo size (bytes) | feed (hidden) | `feed_batches.tag_photo_bytes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoCapturedDateIso` | Tag photo captured date | feed (hidden) | `feed_batches.tag_photo_captured_date_iso` | yes | yes — CSV (as tag photo status) | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoPurgedAtIso` | Tag photo purged date | feed (hidden) | `feed_batches.tag_photo_purged_at_iso` | yes | yes — CSV (as tag photo status) | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `tagPhotoBytesReclaimed` | Tag photo bytes reclaimed | feed (hidden) | `feed_batches.tag_photo_bytes_reclaimed` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `ocrRawText` | OCR raw text | feed (hidden) | `feed_batches.ocr_raw_text` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `ocrConfidence` | OCR confidence | feed (hidden) | `feed_batches.ocr_confidence` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `ocrManualOverride` | OCR manual override | feed (hidden) | `feed_batches.ocr_manual_override` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `recallFlagged` | Recall flagged | feed (hidden) | `feed_batches.recall_flagged` | yes | yes — CSV (as recall status) | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `recallNote` | Recall note | feed (hidden) | `feed_batches.recall_note` | yes | yes — CSV (as recall status) | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger (`/feed/`) when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `feed_batches.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `feed_batches.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### FeedAllocation — table `feed_allocations`

Type `FeedAllocation`; mapper `mapFeedAllocationRow`; writer `upsertFeedAllocationRow`. 12 columns; hidden `feed` module.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `feed_allocations.id` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | feed (hidden) | `feed_allocations.species` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `feedBatchId` | Feed batch | feed (hidden) | `feed_allocations.feed_batch_id` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `targetType` | Target type | feed (hidden) | `feed_allocations.target_type` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `targetId` | Target ID | feed (hidden) | `feed_allocations.target_id` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `targetLabel` | Target label | feed (hidden) | `feed_allocations.target_label` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `dateIso` | Date | feed (hidden) | `feed_allocations.date_iso` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `quantity` | Quantity | feed (hidden) | `feed_allocations.quantity` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `unit` | Unit | feed (hidden) | `feed_allocations.unit` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `notes` | Animal Notes | feed (hidden) | `feed_allocations.notes` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (feed hidden); Feed Ledger Allocations tab when active; Cages and animal feed panels when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `feed_allocations.created_at` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `feed_allocations.updated_at` | yes | no — feed CSV prints allocation count only | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### LedgerEntry — table `ledger_entries`

Type `LedgerEntry`; mapper `mapLedgerEntryRow`; writer `upsertLedgerEntryRow`. 19 columns; hidden `economics` module.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `ledger_entries.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | economics (hidden) | `ledger_entries.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `dateIso` | Date | economics (hidden) | `ledger_entries.date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `entryType` | Type | economics (hidden) | `ledger_entries.entry_type` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `category` | Category | economics (hidden) | `ledger_entries.category` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `amountCents` | Amount | economics (hidden) | `ledger_entries.amount_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `title` | Title | economics (hidden) | `ledger_entries.title` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `vendorOrParty` | Vendor / party | economics (hidden) | `ledger_entries.vendor_or_party` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `linkedAnimalId` | Linked animal | economics (hidden) | `ledger_entries.linked_animal_id` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `linkedBreedingId` | Linked breeding | economics (hidden) | `ledger_entries.linked_breeding_id` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `linkedFeedBatchId` | Linked Feed Batch ID | economics (hidden) | `ledger_entries.linked_feed_batch_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `linkedProjectId` | Linked Project ID | economics (hidden) | `ledger_entries.linked_project_id` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `receiptPhotoDataUrl` | Receipt photo | economics (hidden) | `ledger_entries.receipt_photo_data_url` | yes | yes — CSV (as "Has Receipt Photo") | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `receiptPhotoThumbnailDataUrl` | Receipt photo thumbnail | economics (hidden) | `ledger_entries.receipt_photo_thumbnail_data_url` | yes | yes — CSV (as "Has Receipt Photo") | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `receiptPhotoMimeType` | Receipt photo MIME type | economics (hidden) | `ledger_entries.receipt_photo_mime_type` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `receiptPhotoBytes` | Receipt photo size (bytes) | economics (hidden) | `ledger_entries.receipt_photo_bytes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `notes` | Animal Notes | economics (hidden) | `ledger_entries.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics (`/economics/`) ledger when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `ledger_entries.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `ledger_entries.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### ProcessingLog — table `processing_logs`

Type `ProcessingLog`; mapper `mapProcessingLogRow`; writer `upsertProcessingLogRow`. 21 columns; hidden `economics` module.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `processing_logs.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | economics (hidden) | `processing_logs.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `title` | Title | economics (hidden) | `processing_logs.title` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `linkedAnimalId` | Linked animal | economics (hidden) | `processing_logs.linked_animal_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `linkedBreedingId` | Linked breeding | economics (hidden) | `processing_logs.linked_breeding_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `scheduledDateIso` | Scheduled date | economics (hidden) | `processing_logs.scheduled_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `harvestDateIso` | Harvest date | economics (hidden) | `processing_logs.harvest_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `status` | Herd Status | economics (hidden) | `processing_logs.status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `animalCount` | Animal count | economics (hidden) | `processing_logs.animal_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `liveWeightGrams` | Live weight | economics (hidden) | `processing_logs.live_weight_grams` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `dressedWeightGrams` | Dressed weight | economics (hidden) | `processing_logs.dressed_weight_grams` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `dressOutPercent` | Dress-out % | economics (hidden) | `processing_logs.dress_out_percent` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `peltCount` | Pelt count | economics (hidden) | `processing_logs.pelt_count` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `peltGrade` | Pelt grade | economics (hidden) | `processing_logs.pelt_grade` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `peltColorNotes` | Pelt color notes | economics (hidden) | `processing_logs.pelt_color_notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `processingCostCents` | Processing cost | economics (hidden) | `processing_logs.processing_cost_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `meatValueCents` | Meat value | economics (hidden) | `processing_logs.meat_value_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `peltValueCents` | Pelt value | economics (hidden) | `processing_logs.pelt_value_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `notes` | Animal Notes | economics (hidden) | `processing_logs.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Processing Log tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `processing_logs.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `processing_logs.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### YouthProjectBook — table `youth_project_books`

Type `YouthProjectBook`; mapper `mapYouthProjectBookRow`; writer `upsertYouthProjectBookRow`. 21 columns; hidden `youth-4h-books` / `youth-ffa-books`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `youth_project_books.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `organization` | Organization | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.organization` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `projectTitle` | Project title | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.project_title` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `memberName` | Member name | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.member_name` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `clubOrChapter` | Club or chapter | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.club_or_chapter` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `leaderOrAdvisor` | Leader or advisor | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.leader_or_advisor` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `projectYear` | Project year | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.project_year` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `startDateIso` | Start date | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.start_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `endDateIso` | End date | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.end_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `status` | Herd Status | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.status` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `linkedAnimalIds` | Linked animals | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.linked_animal_ids_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `linkedBreedingIds` | Linked breedings | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.linked_breeding_ids_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `startingInventoryValueCents` | Starting inventory value | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.starting_inventory_value_cents` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `endingInventoryValueCents` | Ending inventory value | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.ending_inventory_value_cents` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `feedLogs` | Feed logs | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `goalsAndReflection` | Goals and reflection | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.goals_and_reflection` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `showAndCommunityNotes` | Show and community notes | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.show_and_community_notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `notes` | Animal Notes | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `youth_project_books.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `youth_project_books.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### YouthProjectFeedLogEntry — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].id` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (system field) |
| `dateIso` | Date | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].dateIso` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `feedType` | Feed Type | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].feedType` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `quantity` | Quantity | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].quantity` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `unit` | Unit | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].unit` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `costCents` | Cost (cents) | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].costCents` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `linkedFeedBatchId` | Linked Feed Batch ID | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].linkedFeedBatchId` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |
| `notes` | Animal Notes | youth-4h-books / youth-ffa-books (hidden) | `youth_project_books.feed_logs_json[].notes` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (youth-4h-books / youth-ffa-books hidden); Economics Projects tab when active |

### ClientContact — table `client_contacts`

Type `ClientContact`; mapper `mapClientContactRow`; writer `upsertClientContactRow`. 14 columns; hidden `crm`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `client_contacts.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | crm (hidden) | `client_contacts.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `fullName` | Full Name | crm (hidden) | `client_contacts.full_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `ranchOrHerdName` | Ranch Or Herd Name | crm (hidden) | `client_contacts.ranch_or_herd_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `email` | Email | crm (hidden) | `client_contacts.email` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `phone` | Phone | crm (hidden) | `client_contacts.phone` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `preferredContact` | Preferred Contact | crm (hidden) | `client_contacts.preferred_contact` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `clientKind` | Client Kind | crm (hidden) | `client_contacts.client_kind` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `cityState` | City / state | crm (hidden) | `client_contacts.city_state` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `shippingAddress` | Shipping Address | crm (hidden) | `client_contacts.shipping_address` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `tags` | Tags | crm (hidden) | `client_contacts.tags_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `notes` | Animal Notes | crm (hidden) | `client_contacts.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Clients tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `client_contacts.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `client_contacts.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### WaitlistEntry — table `waitlist_entries`

Type `WaitlistEntry`; mapper `mapWaitlistEntryRow`; writer `upsertWaitlistEntryRow`. 19 columns; hidden `crm`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `waitlist_entries.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | crm (hidden) | `waitlist_entries.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `clientId` | Client ID | crm (hidden) | `waitlist_entries.client_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `clientName` | Client Name | crm (hidden) | `waitlist_entries.client_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `priorityRank` | Priority Rank | crm (hidden) | `waitlist_entries.priority_rank` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `status` | Herd Status | crm (hidden) | `waitlist_entries.status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `intent` | Intent | crm (hidden) | `waitlist_entries.intent` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `desiredBreed` | Desired Breed | crm (hidden) | `waitlist_entries.desired_breed` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `desiredVariety` | Desired Variety | crm (hidden) | `waitlist_entries.desired_variety` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `preferredSex` | Preferred Sex | crm (hidden) | `waitlist_entries.preferred_sex` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `preferredBreedingId` | Preferred Breeding ID | crm (hidden) | `waitlist_entries.preferred_breeding_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `requestedByDateIso` | Requested By Date | crm (hidden) | `waitlist_entries.requested_by_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `inquiryDateIso` | Inquiry Date | crm (hidden) | `waitlist_entries.inquiry_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `followUpDateIso` | Follow Up Date | crm (hidden) | `waitlist_entries.follow_up_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `lastContactedDateIso` | Last Contacted Date | crm (hidden) | `waitlist_entries.last_contacted_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `maxBudgetCents` | Max Budget (cents) | crm (hidden) | `waitlist_entries.max_budget_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `notes` | Animal Notes | crm (hidden) | `waitlist_entries.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Waitlist tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `waitlist_entries.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `waitlist_entries.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### AnimalReservation — table `animal_reservations`

Type `AnimalReservation`; mapper `mapAnimalReservationRow`; writer `upsertAnimalReservationRow`. 28 columns; hidden `crm`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `animal_reservations.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | crm (hidden) | `animal_reservations.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `agreementNumber` | Agreement Number | crm (hidden) | `animal_reservations.agreement_number` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `clientId` | Client ID | crm (hidden) | `animal_reservations.client_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `clientName` | Client Name | crm (hidden) | `animal_reservations.client_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `waitlistEntryId` | Waitlist Entry ID | crm (hidden) | `animal_reservations.waitlist_entry_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `animalId` | Animal | crm (hidden) | `animal_reservations.animal_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `breedingId` | Breeding ID | crm (hidden) | `animal_reservations.breeding_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `pickOrder` | Pick Order | crm (hidden) | `animal_reservations.pick_order` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `itemLabel` | Item Label | crm (hidden) | `animal_reservations.item_label` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `status` | Herd Status | crm (hidden) | `animal_reservations.status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `reservedDateIso` | Reserved Date | crm (hidden) | `animal_reservations.reserved_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `holdExpiresDateIso` | Hold Expires Date | crm (hidden) | `animal_reservations.hold_expires_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `totalPriceCents` | Total Price (cents) | crm (hidden) | `animal_reservations.total_price_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `depositRequiredCents` | Deposit Required (cents) | crm (hidden) | `animal_reservations.deposit_required_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `depositPaidCents` | Deposit Paid (cents) | crm (hidden) | `animal_reservations.deposit_paid_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `depositDueDateIso` | Deposit Due Date | crm (hidden) | `animal_reservations.deposit_due_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `depositPaidDateIso` | Deposit Paid Date | crm (hidden) | `animal_reservations.deposit_paid_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `pickupScheduledDateIso` | Pickup Scheduled Date | crm (hidden) | `animal_reservations.pickup_scheduled_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `completedDateIso` | Completed Date | crm (hidden) | `animal_reservations.completed_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `balanceReminderDateIso` | Balance Reminder Date | crm (hidden) | `animal_reservations.balance_reminder_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `paymentMethod` | Payment Method | crm (hidden) | `animal_reservations.payment_method` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `ledgerEntryId` | Ledger Entry ID | crm (hidden) | `animal_reservations.ledger_entry_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `termsSummary` | Terms Summary | crm (hidden) | `animal_reservations.terms_summary` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `healthGuaranteeNotes` | Health Guarantee Notes | crm (hidden) | `animal_reservations.health_guarantee_notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `notes` | Notes | crm (hidden) | `animal_reservations.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (crm hidden); Client CRM (`/crm/`) Reservations tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `animal_reservations.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `animal_reservations.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### WoolHarvest — table `wool_harvests`

Type `WoolHarvest`; mapper `mapWoolHarvestRow`; writer `upsertWoolHarvestRow`. 14 columns; hidden `wool`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `wool_harvests.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | wool (hidden) | `wool_harvests.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `animalId` | Animal | wool (hidden) | `wool_harvests.animal_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `harvestDateIso` | Harvest date | wool (hidden) | `wool_harvests.harvest_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `shearingIntervalDays` | Shearing interval (days) | wool (hidden) | `wool_harvests.shearing_interval_days` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `primeWeightGrams` | Prime weight | wool (hidden) | `wool_harvests.prime_weight_grams` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `gradeWeightGrams` | Grade weight | wool (hidden) | `wool_harvests.grade_weight_grams` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `harvestMethod` | Harvest method | wool (hidden) | `wool_harvests.harvest_method` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `stapleLengthMm` | Staple length (mm) | wool (hidden) | `wool_harvests.staple_length_mm` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `iagarbScore` | IAGARB scorecard | wool (hidden) | `wool_harvests.iagarb_score_json` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `witnessedBy` | Witnessed by | wool (hidden) | `wool_harvests.witnessed_by` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `notes` | Animal Notes | wool (hidden) | `wool_harvests.notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `wool_harvests.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `wool_harvests.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### IagarbScorecard — f

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `weightPts` | Weight points | wool (hidden) | `wool_harvests.iagarb_score_json.weightPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `bodyTypePts` | Body type points | wool (hidden) | `wool_harvests.iagarb_score_json.bodyTypePts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `densityLengthPts` | Density / length points | wool (hidden) | `wool_harvests.iagarb_score_json.densityLengthPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `uniformityPts` | Uniformity points | wool (hidden) | `wool_harvests.iagarb_score_json.uniformityPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `texturePts` | Texture points | wool (hidden) | `wool_harvests.iagarb_score_json.texturePts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `furnishingsPts` | Furnishings points | wool (hidden) | `wool_harvests.iagarb_score_json.furnishingsPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `conditionPts` | Condition points | wool (hidden) | `wool_harvests.iagarb_score_json.conditionPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `totalPts` | Total points | wool (hidden) | `wool_harvests.iagarb_score_json.totalPts` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `evaluatorName` | Evaluator | wool (hidden) | `wool_harvests.iagarb_score_json.evaluatorName` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |
| `evaluationDateIso` | Evaluation date | wool (hidden) | `wool_harvests.iagarb_score_json.evaluationDateIso` | yes | no | yes | yes — JSON inside SQLite column | No keeper screen (wool hidden); Animal record Wool & Fiber panel when active |

### MileageLog — table `mileage_logs`

Type `MileageLog`; mapper `mapMileageLogRow`; writer `upsertMileageLogRow`. 19 columns; hidden `economics`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `mileage_logs.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | economics (hidden) | `mileage_logs.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `dateIso` | Date | economics (hidden) | `mileage_logs.date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `purpose` | Purpose | economics (hidden) | `mileage_logs.purpose` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `origin` | Origin | economics (hidden) | `mileage_logs.origin` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `destination` | Destination | economics (hidden) | `mileage_logs.destination` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `roundTrip` | Round trip | economics (hidden) | `mileage_logs.round_trip` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `miles` | Miles | economics (hidden) | `mileage_logs.miles` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `odometerStart` | Odometer start | economics (hidden) | `mileage_logs.odometer_start` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `odometerEnd` | Odometer end | economics (hidden) | `mileage_logs.odometer_end` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `rateCentsPerMile` | Rate per mile (cents) | economics (hidden) | `mileage_logs.rate_cents_per_mile` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `parkingAndTollsCents` | Parking and tolls | economics (hidden) | `mileage_logs.parking_and_tolls_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `linkedShowId` | Linked show | economics (hidden) | `mileage_logs.linked_show_id` | yes | yes — CSV (as linked show name) | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `linkedClientId` | Linked client | economics (hidden) | `mileage_logs.linked_client_id` | yes | yes — CSV (as linked client name) | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `vehicleLabel` | Vehicle | economics (hidden) | `mileage_logs.vehicle_label` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `taxDeductible` | Tax deductible | economics (hidden) | `mileage_logs.tax_deductible` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `notes` | Animal Notes | economics (hidden) | `mileage_logs.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (economics hidden); Economics Mileage & Tax Log tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `mileage_logs.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `mileage_logs.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### JournalEntry — table `journal_entries`

Type `JournalEntry`; mapper `mapJournalEntryRow`; writer `upsertJournalEntryRow`. 12 columns; hidden `journal`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `journal_entries.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | journal (hidden) | `journal_entries.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `entryDateIso` | Entry date | journal (hidden) | `journal_entries.entry_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `title` | Title | journal (hidden) | `journal_entries.title` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `body` | Body | journal (hidden) | `journal_entries.body` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `colorCategory` | Color category | journal (hidden) | `journal_entries.color_category` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `starRating` | Star rating | journal (hidden) | `journal_entries.star_rating` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `tags` | Tags | journal (hidden) | `journal_entries.tags_json` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `pinned` | Pinned | journal (hidden) | `journal_entries.pinned` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `linkedAnimalIds` | Linked animals | journal (hidden) | `journal_entries.linked_animal_ids_json` | yes | yes — CSV (as linked animal names) | yes | yes — SQLite column (schema v18) | No keeper screen (journal hidden); Journal (`/journal/`) when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `journal_entries.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `journal_entries.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### JudgeClubContact — table `judge_clubs`

Type `JudgeClubContact`; mapper `mapJudgeClubRow`; writer `upsertJudgeClubRow`. 13 columns; hidden `judge`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `judge_clubs.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | judge (hidden) | `judge_clubs.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `clubName` | Club name | judge (hidden) | `judge_clubs.club_name` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `sanctioningBody` | Sanctioning body | judge (hidden) | `judge_clubs.sanctioning_body` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `contactPerson` | Contact person | judge (hidden) | `judge_clubs.contact_person` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `roleTitle` | Role / title | judge (hidden) | `judge_clubs.role_title` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `email` | Email | judge (hidden) | `judge_clubs.email` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `phone` | Phone | judge (hidden) | `judge_clubs.phone` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `cityState` | City / state | judge (hidden) | `judge_clubs.city_state` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `venueName` | Venue name | judge (hidden) | `judge_clubs.venue_name` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `notes` | Notes | judge (hidden) | `judge_clubs.notes` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Clubs tab when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `judge_clubs.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `judge_clubs.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### JudgeAssignment — table `judge_assignments`

Type `JudgeAssignment`; mapper `mapJudgeAssignmentRow`; writer `upsertJudgeAssignmentRow`. 31 columns; hidden `judge`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `judge_assignments.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | judge (hidden) | `judge_assignments.species` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `showName` | Show name | judge (hidden) | `judge_assignments.show_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `clubId` | Club ID | judge (hidden) | `judge_assignments.club_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `clubName` | Club name | judge (hidden) | `judge_assignments.club_name` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `sanctioningBody` | Sanctioning body | judge (hidden) | `judge_assignments.sanctioning_body` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `showDateIso` | Show date | judge (hidden) | `judge_assignments.show_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `endDateIso` | End date | judge (hidden) | `judge_assignments.end_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `location` | Location | judge (hidden) | `judge_assignments.location` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `venueAddress` | Venue address | judge (hidden) | `judge_assignments.venue_address` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `assignmentRole` | Assignment role | judge (hidden) | `judge_assignments.assignment_role` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `breedsAssigned` | Breeds assigned | judge (hidden) | `judge_assignments.breeds_assigned` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `bidStatus` | Bid status | judge (hidden) | `judge_assignments.bid_status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `bidSubmittedDateIso` | Bid submitted date | judge (hidden) | `judge_assignments.bid_submitted_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `bidResponseDueIso` | Bid response due date | judge (hidden) | `judge_assignments.bid_response_due_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `contractStatus` | Contract status | judge (hidden) | `judge_assignments.contract_status` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `contractNumber` | Contract # | judge (hidden) | `judge_assignments.contract_number` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `contractSignedDateIso` | Contract signed date | judge (hidden) | `judge_assignments.contract_signed_date_iso` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `judgingFeeCents` | Judging fee | judge (hidden) | `judge_assignments.judging_fee_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `perDiemCents` | Per diem | judge (hidden) | `judge_assignments.per_diem_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `hotelProvided` | Hotel provided | judge (hidden) | `judge_assignments.hotel_provided` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `mileageReimbursementRateCents` | Mileage reimbursement rate (cents) | judge (hidden) | `judge_assignments.mileage_reimbursement_rate_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `estimatedMiles` | Estimated miles | judge (hidden) | `judge_assignments.estimated_miles` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `actualMiles` | Actual miles | judge (hidden) | `judge_assignments.actual_miles` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `linkedMileageLogId` | Linked mileage log | judge (hidden) | `judge_assignments.linked_mileage_log_id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `feePaid` | Fee paid | judge (hidden) | `judge_assignments.fee_paid` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `feePaidDateIso` | Fee paid date | judge (hidden) | `judge_assignments.fee_paid_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `contractTermsSummary` | Contract terms summary | judge (hidden) | `judge_assignments.contract_terms_summary` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `notes` | Notes | judge (hidden) | `judge_assignments.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Assignments tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `judge_assignments.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `judge_assignments.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### JudgeExpense — table `judge_expenses`

Type `JudgeExpense`; mapper `mapJudgeExpenseRow`; writer `upsertJudgeExpenseRow`. 15 columns; hidden `judge`.

| Stored field | Keeper label | Owning module | SQLite table.column | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `id` | No keeper label (system) | storage (no hider module) | `judge_expenses.id` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `species` | Species | judge (hidden) | `judge_expenses.species` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `assignmentId` | Assignment | judge (hidden) | `judge_expenses.assignment_id` | yes | yes — CSV (as show assignment name) | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `dateIso` | Date | judge (hidden) | `judge_expenses.date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `category` | Category | judge (hidden) | `judge_expenses.category` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `description` | Description | judge (hidden) | `judge_expenses.description` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `vendor` | Vendor | judge (hidden) | `judge_expenses.vendor` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `amountCents` | Amount | judge (hidden) | `judge_expenses.amount_cents` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `reimbursable` | Reimbursable | judge (hidden) | `judge_expenses.reimbursable` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `reimbursed` | Reimbursed | judge (hidden) | `judge_expenses.reimbursed` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `reimbursedDateIso` | Reimbursed date | judge (hidden) | `judge_expenses.reimbursed_date_iso` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `taxDeductible` | Tax deductible | judge (hidden) | `judge_expenses.tax_deductible` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `notes` | Notes | judge (hidden) | `judge_expenses.notes` | yes | yes — CSV | yes | yes — SQLite column (schema v18) | No keeper screen (judge hidden); Judge's Notebook (`/judge/`) Expenses tab when active; CSV when active |
| `_rev` | No keeper label (internal — not keeper data; revision marker) | storage (no hider module) | No SQLite column (type only) | yes (JSON only) | no | yes (in memory only) | no — no SQLite column | No keeper screen (internal revision marker; not keeper data) |
| `createdAt` | No keeper label (system) | storage (no hider module) | `judge_expenses.created_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |
| `updatedAt` | No keeper label (system) | storage (no hider module) | `judge_expenses.updated_at` | yes | no | yes | yes — SQLite column (schema v18) | No keeper screen (system field) |

### Browser storage beside SQLite (24 keys)

These are not SQLite fields or workspace records; they stay in browser storage, are not in the JSON workspace backup, and have no schema migration. One database image row is included because it is the single image every SQLite row lives in.

| Stored key | Where stored | Keeper name | Owning module | Backup | Export | Restore | Migration | Screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `pedigree_master.sqlite` | OPFS `/db/pedigree_master.sqlite`, or IndexedDB `pedigree_local_db` when OPFS is absent (`databaseStore.ts`, `sqliteIdbPersistence.ts`) | Local SQLite database image | storage (no hider module) | yes — JSON export reads snapshot; SQLite/ZIP backup path carries the image | no | yes — snapshot / backup path | yes — schema v18 columns in this image | No keeper screen (storage engine) |
| `/backups/vault-index.json` | OPFS `/backups` (`opfsNamespaceAndCanary.ts`) | Backup vault index | backup-vault (active) | no | no | no | n/a — browser storage | Import / Export Hub (`/import-export/`) backup list |
| `/backups/recovery-pre-reset-*.json` | OPFS `/backups` (`opfsStorage.ts`, `opfsNamespaceAndCanary.ts`) | Pre-reset recovery dump | backup-vault (active) | no | no | no | n/a — browser storage | Import / Export Hub recovery when auto-reset runs |
| `/cold/cold-index.json` | OPFS `/cold` (`opfsStorage.ts`, `coldStoreMigration.ts`) | Cold-store offload index | backup-vault (active) | no | no | no | n/a — browser storage | Animal record cold-store stub / Settings offload controls |
| `/tmp` | OPFS `/tmp` (`opfsStream.ts`, `backupArchive.ts`) | Backup/archive work files | backup-vault (active) | no | no | no | n/a — browser storage | No keeper screen (temporary work files) |
| `pedigree_local_db` | IndexedDB (SQLite image fallback) | IndexedDB fallback database image | storage (no hider module) | same as OPFS image | no | same as OPFS image | same as OPFS image | No keeper screen (storage fallback) |
| `pedigree_ideas_v1`, `captured-ideas` | IndexedDB / OPFS (`capturedIdeasStore.ts`) | Captured ideas backlog | suggestions (active) | no | no | no | n/a — browser storage | Admin → Suggestions (hidden in keeper build) |
| `pedigree.lastBackupMeta.v1`, `pedigree.backupReminderSnoozedUntil.v1` | localStorage (`backupReminder.ts`) | Local backup reminder state | backup-vault (active) | no | no | no | n/a — browser storage | Home backup reminder banner; Import / Export Hub |
| `pedigree.backupSyncMeta.v1`, `pedigree.syncExportedCounters.v1` | localStorage (`localSyncFolderHandles.ts`) | Local sync bookkeeping | p2p-sync (hidden) | no | no | no | n/a — browser storage | Import / Export Hub Sync panel (`p2p-sync`, hidden) |
| `pedigree.bootLog.v1` | localStorage (`bootLog.ts`) | Boot diagnostic log | shell (active) | no | no | no | n/a — browser storage | Development console (admin hidden in keeper build) |
| `pedigree.reminders.v1` | localStorage (`reminderScheduler.ts`) | Local reminder ledger | ics-calendar (active) | no | no | no | n/a — browser storage | Settings → Calendar Integration & Task Alarms; Tasks reminders |
| `pedigree.vetDocsMeta.v1`, `pedigree.restrictedWikiSources.v1`, `pedigree.preferredWikiSources.v1`, `pedigree.allowedWikiLanguages.v1` | localStorage (`vetDocsFolder.ts`) | Vet docs / wiki preferences | healthReference (hidden) | no | no | no | n/a — browser storage | No keeper screen (healthReference hidden) |
| `pedigree.capturedIdeas.v1` | localStorage (`capturedIdeasStore.ts`) | Captured ideas fallback | suggestions (active) | no | no | no | n/a — browser storage | Admin → Suggestions (hidden in keeper build) |
| `pedigree.weatherForecast.cache.v1` | localStorage (`weatherForecast.ts`) | Weather forecast cache | shell (active) | no | no | no | n/a — browser storage | Home weather card (`/`) |
| `pedigree.priorUseSentinel.v1`, `pedigree.opfsCanaryLastRunMs.v1`, `pedigree.opfsCanaryLastFailMs.v1`, `pedigree.opfsPruneWarning.v1` | localStorage (`opfsStorage.ts`, `opfsNamespaceAndCanary.ts`) | OPFS canary / prune sentinels | backup-vault (active) | no | no | no | n/a — browser storage | No keeper screen (storage diagnostics) |
| `pedigree.dbWriteEpoch.v1` | localStorage (`localSyncChannels.ts`) | Cross-tab write stamp | shell (active) | no | no | no | n/a — browser storage | No keeper screen (internal cross-tab sync) |
| `pedigree.cloudSyncState.v1` | localStorage (`cloudAppFolderSync.ts`) | Cloud sync local state | cloud-sync (hidden) | no | no | no | n/a — browser storage | Import / Export Hub cloud sync (hidden); Development reader |
| `pedigree.deviceCapability.homeDismissed.v1`, `pedigree.deviceCapability.settingsDismissed.v1` | localStorage (`deviceCapabilityDetector.ts`) | Device setup card dismiss flags | shell (active) | no | no | no | n/a — browser storage | Home / Settings device capability card |
| `pedigree.installOffer.dismissed.v1` | localStorage (`PwaInstallBanner.tsx`) | Install offer dismissed | shell (active) | no | no | no | n/a — browser storage | Home PWA install banner |
| `pedigree.humanAttentionRegister.ticks.v1`, `pedigree.adminLostAndFound.seen.v1`, `pedigree.storageStress.lastRun.v1`, `pedigree.moduleBadges.v1`, `pedigree.previewHiddenPanels.v1`, `pedigree.heavyPanels.v1` | localStorage (`HumanAttentionRegisterPage.tsx`, `LostAndFoundPage.tsx`, `StorageStressPage.tsx`, `ModuleBadgeInspector.tsx`) | Admin local state keys | admin (hidden) | no | no | no | n/a — browser storage | Admin pages (hidden in keeper build; audit only) |
| `app.firstAnimalDoor.v1` | sessionStorage (`HerdScreen.tsx`, `SpeciesDashboardScreen.tsx`, `HomeSpeciesScreen.tsx`) | First-animal door hint | shell (active) | no | no | no | n/a — browser storage | Herd / Species dashboard / Home first-animal door hint |
| `pedigree.cloudPkcePending.v1` | sessionStorage (`cloudAppFolderSync.ts`) | Cloud OAuth pending state | cloud-sync (hidden) | no | no | no | n/a — browser storage | Import / Export Hub cloud sync (hidden) |
| `pedigree.cloudSyncState.v1` | localStorage (`cloudAppFolderSync.ts`); shown in Development and Hub sync panels | Cloud sync local state | cloud-sync (hidden)` writer; `development (active)` reader | no | no | no | n/a — browser storage | Import / Export Hub cloud sync (hidden); Development reader |
| `app.calendarPkcePending.v1` | sessionStorage (`src/utils/googleCalendarClient.ts`) | Google Calendar OAuth pending state | ics-calendar (active) | no | no | no | n/a — browser storage | Settings → Calendar Integration & Task Alarms (Google connect) |

