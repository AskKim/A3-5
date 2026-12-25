SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 59 — a record type that is not an animal (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 59 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Could one record type hold a subject that is not an animal? Done when the file says what is animal-shaped about the model, and whether that is the model or the screens." Read, try and write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`90d6e713f8bf71c2278b534df7d56ccb8bd9fe8d`** (`90d6e713f`) on branch `shape59-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`e6052188050eaf007c4733a2eb715e8dd7261173`** (`e6052188`, same as shapes 57 and 58; confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape59` (`219` files, no clone).

## PART 1 — FOR HUMANS

### Short answer

**Yes.** One engine record shape can hold a subject that is not an animal. I tried a **delivery van** record with its own fields and pushed it through every requested path — save, read back, backup, restore, CSV export, CSV import and sync diff — with **no engine change**.

**What is animal-shaped about the model: nothing.** The engine has no animal record type and no animal field list. Its record contracts are generic: opaque key/value entries in storage and backup, a sync operation whose record only needs `id` (optional `_rev`), and CSV mappers that take caller-defined fields and columns. The animal shape in the full Pedigree product is **not in the engine model**. It belongs to the consuming app's domain and screen layer, which is outside this engine repo. The engine repo itself has no screens; its few screen helpers (printable HTML, PDF writer, virtual window, dialog helper) take generic rows, titles and HTML.

### Subject tried: a delivery van

I defined a local `VehicleRecord`:

| Field | Example | Why this subject needs it |
| --- | --- | --- |
| `id` | `veh-001` | Stable record key; the engine sync helper requires `id`. |
| `name` | `Delivery van 1` | Human label. |
| `vin` | `0HG12345678901234` | Vehicle identity, starts with `0`; must stay text, not a number. |
| `plate` | `AB-1234` | Registration plate, text. |
| `make`, `model` | `Ford`, `Transit` | Vehicle description. |
| `year` | `2022` | Whole number. |
| `odometerKm` | `48210.5` | Decimal number. |
| `fuelType` | `diesel` | Enum: petrol, diesel, electric, hybrid. |
| `purchaseDate`, `nextServiceDate` | `2022-06-01`, `2026-12-30` | Calendar dates; no time or timezone. |
| `electric` | `false` | Boolean, exported as `no` and imported back as `false`. |
| `notes` | `Roof rack, rear camera; "fleet" unit` | Text with comma, semicolon and quotes to test CSV escaping. |
| `_rev` | `1` | Engine sync revision number. |

### Closest thing the engine has to a record type

The engine defines **no subject record interface** (no animal, vehicle, plant or book type). The closest shapes are all generic:

| Layer | Engine shape | What it defines |
| --- | --- | --- |
| Storage | `IStorageAdapter` in `src/engine/storage/storageAdapter.interface.ts` | Key to string or bytes. No field schema, no columns. |
| Backup | `PortableStorageEntry` and `PortableStorageBundle` in `src/engine/storage/resilientStorageAdapter.ts:48-72`; `PortableVaultEnvelope` in `src/features/backup-vault/portableVault.ts:60-67` | Entries are `{key, encoding: 'utf8' \| 'base64', value}`. Bundle format is `engine-storage-bundle`, schema version 1, with checksum. Vault adds `appFormatTag`, backup `schemaVersion`, `checksumSha256`. |
| Sync | `GenericSyncOperation<TEntityType>` and `diffGenericEntityFieldsToOperations` in `src/engine/primitives/genericSync.ts:23-38,143-209` | Operation envelope is `entity_type`, `entity_uuid`, `field_name`, `new_value`, device/time/counter/rev. Diff takes `T extends { id: string; _rev?: number }`. Field names come from the record's own keys. |
| CSV export | `CsvExportColumn<TRecord>` and `CsvExportSchema<TRecord>` in `src/features/csv-exporter/types.ts:11-22` | Caller supplies `schemaId`, columns, and a `format(record)` function per column. |
| CSV import | `CsvFieldDefinition<TFieldKey>` and `CsvSchemaConfig<TRecord, TFieldKey>` in `src/features/csv-importer/types.ts:11-41` | Caller supplies fields (key, label, aliases, type, validation) and `mapRecord`. |
| Other typed records | `GoogleCalendarEventRecord` (`src/features/google-calendar/googleCalendarTransport.ts:78-93`), `PoolSnapshotPayload` (`src/engine/storage/sqliteOpfsVfsAdapter.ts:68-74`) | A calendar event record and a storage snapshot record. Both are general; neither is a subject record. |

### Path results table

All runs used the real engine source in `/tmp/shape59` with a local `VehicleRecord` and a caller-supplied vehicle schema. No engine file was edited.

| Path | Engine API and file | Result with the delivery van | Fit? |
| --- | --- | --- | --- |
| Save | `MemoryStorageAdapter.setItem` (`src/engine/storage/browserStorageAdapters.ts:38-125`) | Stored under `vehicles:veh-001` as JSON text. Driver `memory`, key present, prefix `vehicles:` lists one key. | Fits, no change. |
| Read back | `getItem`, `hasItem`, `keys` | `roundTripEqual: true`. VIN `0HG12345678901234` kept leading `0`; `odometerKm` kept `48210.5`; notes kept comma and quotes. | Fits, no change. |
| Backup | `exportPortableVault(adapter, { appFormatTag: 'vehicle-register', schemaVersion: 1, compressZip: true })` (`src/features/backup-vault/portableVault.ts:90-121`) | Envelope format `engine-portable-vault-v1`, tag `vehicle-register`, backup schema version 1, ZIP compressed, 707 bytes. Checksum verified on read. | Fits with caller's `appFormatTag`. See resistance 2 for backup version. |
| Restore | `restorePortableVault(freshAdapter, bytes, { expectedAppFormatTag: 'vehicle-register' })` (`src/features/backup-vault/portableVault.ts:213-226`) | `restoredCount: 1`, restored record equal to original, including VIN and `nextServiceDate` `2026-12-30`. A wrong tag (`plant-register`) is refused. | Fits, no change. See resistance 2. |
| CSV export | `exportRecordsToCsv([vehicle], schema, { dateSlug: '2026-12-25' })` (`src/features/csv-exporter/csvExporter.ts:75-103`) | Filename `vehicles-export-2026-12-25.csv`, 1 row, 13 columns. | Fits, no change. |
| CSV import | `runCsvImport(csvText, schema, saveCallback)` (`src/features/csv-importer/csvImporter.ts:329-360`) | All 13 headers mapped to the 13 vehicle fields. `ok: true`, 1 valid record, `savedCount: 1`, 0 issues. Round-trip equal: VIN, plate, odometer, electric `false`, dates and notes all came back intact. | Fits, no change. See resistance 3 for scalar field types. |
| Sync diff | `diffGenericEntityFieldsToOperations<'vehicle', VehicleRecord>` plus `isValidGenericSyncOperation` with `GenericSyncSchema` (`src/engine/primitives/genericSync.ts:143-258`) | 3 update ops: `plate="AB-5678"`, `odometerKm=49015.25`, `nextServiceDate="2027-03-01"`; `record_rev: 2` (matches `bumpGenericRecordRevision`); `entity_type: "vehicle"`; `entity_uuid: "veh-001"`. All update ops valid. Create diff gave one `__create__` op, valid. Delete op (`__delete__`) valid. | Fits, no change. See resistance 1 for required `id`. |
| Reminder helper (side check) | `buildReminderSchedule` (`src/features/reminders/reminderSchedule.ts:200`) | One vehicle service milestone produced one reminder: key `veh-001-service@2026-12-30#0`, title `Service due: Delivery van 1`, date `2026-12-30`. | Fits, no change. See copy note in resistance 4. |
| Print helper (side check) | `buildPrintableHtmlDocument` (`src/features/document-export/htmlPrintPackage.ts:45-91`) | Accepted title `Vehicle service sheet`, subtitle `Delivery van 1`, and vehicle HTML; output starts with `<!doctype html>` and contains the VIN. | Fits, no change. |

### What resists, and where each shape comes from

| # | What resists | What happens in the test | Comes from | Is it animal-shaped? | What the second product does |
| --- | --- | --- | --- | --- | --- |
| 1 | Sync helper needs `id` on the record | The diff signature requires `T extends { id: string; _rev?: number }` and writes `entity_uuid: params.next.id`. A van record without `id` produced an op with no usable `entity_uuid`; `isValidGenericSyncOperation` returned false. | **Helper/model contract** in `genericSync.ts:145,171,197` | No. Any keyed record needs a key; "id" is a general record word. | Give the record an `id`; for vehicles, `id = vin` or an internal id. No engine change. |
| 2 | Backup envelope and bundle versions are engine format versions | Setting the vault envelope `schemaVersion: 2` was refused with "This backup comes from a newer version of the app (backup version 2; this app reads up to 1)". `restorePortableStorageBundle` also requires `schemaVersion === 1`. The app tag `vehicle-register` is free and works. | **Helper/storage layer** in `portableVault.ts:38,172-195` and `resilientStorageAdapter.ts:58-60,499-506` | No. It is a backup format version guard, not a record field. | Keep backup `schemaVersion: 1` and use its own `appFormatTag`. If a second product truly needs its own backup format version 2, that is an engine helper/storage change, not a record-type change. |
| 3 | CSV field types are scalar | CSV fields support `string`, `number`, `integer`, `boolean`, `date`, `enum`; dates are normalised to `YYYY-MM-DD`. The van has only these scalar fields, so all 13 round-tripped. A subject with arrays or nested objects needs caller formatting (for example, join with `; `) and `mapRecord` to rebuild them. | **Helper layer** in `csv-importer/types.ts:11-23` and `csvImporter.ts:109-170` | No. General tabular format limits. | Store scalar columns or add caller `normalize`/`mapRecord` code. No engine change. |
| 4 | Copy/comment mention of an animal word | `reminderSchedule.ts` comments at lines 13 and 37 say "species-adjusted" and "species variance", while the fields are generic `anchorDateIso`, `offsetDays` and `title`. The vehicle reminder worked unchanged. | **Copy/comment layer only** | The word is animal-shaped, the model is not. | Reword comments to "caller" or "app-specific" if a neutral copy is wanted. No behaviour change. |
| 5 | Project name and guard words | Shape 58 found `Pedigree`/`livestock` in README/NOTICE/showcase/public/skill/guard/test fixtures, and guard regexes in the script and architecture test. These are copy, guard and test layers. Runtime strings in shipped non-test `src` have 0 animal terms. | **Copy and guard layers** | Yes in copy/guards, not in types or runtime data vocabulary. | Replace or ignore app references for a second product; guard regex stays an internal rule. No record change. |
| 6 | Screens | The engine repo ships no app screens. Its screen helpers tested here are generic. Screens that show animal fields such as "Sire", "Dam" or "Species" would live in the consuming app, not in this engine. | **Consumer app screen layer** (outside this repo) | Possible in the app's screens; not found in engine model. | Build the second product's own screens; the engine record model does not constrain them. |

### Model versus screens: the split

| Layer | Owned by | Animal-shaped today? | Evidence |
| --- | --- | --- | --- |
| Record type / storage / backup / CSV / sync model | Engine | **No** | No animal type or field in exported names (shape 58: 0 animal public names out of 864). Vehicle record fits every path. |
| Generic helpers (PDF/HTML print, reminders, CSV coercion, sync diff) | Engine | **No, except one comment** | Van data passes print and reminder helpers; `reminderSchedule.ts` comments mention species, fields do not. |
| Runtime keeper-facing copy | Engine | **No** | Shape 58: 0 animal terms in shipped non-test runtime strings; default label is `records`; storage banners say "your records". |
| Project/README/showcase copy and guard lists | Engine repo docs/scripts | **Yes, known from shape 58** | `Pedigree` project name, `livestock`/`pedigree` showcase and policy text, guard regex lists. Not model or runtime vocabulary. |
| Screens and domain logic that show or name animal fields | Consuming Pedigree app (outside engine repo) | **Likely yes; not in this repo** | Engine repo has no app screens, no `sireId`/`damId`/`species`/`breed` fields; those belong to app domain/screens. |

### Verdict

**Yes — one generic record shape can hold a non-animal subject, and the engine's record type is not animal-shaped anywhere in its model, helpers or runtime copy.** The delivery van fit save, read back, backup, restore, CSV export, CSV import, sync diff, reminder helper and print helper with no engine change. The only limits found are general contracts: a record needs an `id` for sync, backup `schemaVersion` stays 1 while `appFormatTag` is caller-chosen, and CSV fields are scalar unless the caller maps them. Those are helper/storage limits, not animal shape. Any animal shape in the Pedigree product lives in the app's domain and screens, plus the copy/guard leftovers listed in shape 58 — not in the engine record layer. A second non-animal product needs **0 engine files and 0 renames** to hold its own records; it supplies its own subject type, fields, CSV schema, sync entity/allow-list, `appFormatTag` and screens.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `e6052188050eaf007c4733a2eb715e8dd7261173`, codeload tarball, `219` files in `/tmp/shape59`. Same tree as shape 58 (0 animal public names, 670 exported identifiers, 194 unique file basenames).
- **Record-type evidence:**
  - Storage: `IStorageAdapter` (`src/engine/storage/storageAdapter.interface.ts:107`), set/get/keys/remove/clear/batch/transaction; no field schema. `MemoryStorageAdapter` at `src/engine/storage/browserStorageAdapters.ts:38`.
  - Backup: `PortableStorageEntry` (`{key, encoding: 'utf8' | 'base64', value}`), `PortableStorageBundle` (`format: 'engine-storage-bundle'`, `schemaVersion: 1`, `entries`, `checksumHex`, `sha256Hex?`) at `resilientStorageAdapter.ts:48-72`; `exportPortableStorageBundle` at `:455`; restore checks `schemaVersion !== 1` at `:499-506`. `PortableVaultEnvelope` (`format: 'engine-portable-vault-v1'`, `appFormatTag`, `schemaVersion`, `checksumSha256`, `bundle`) at `portableVault.ts:60-67`; supported vault version 1 at `:38`; version and tag checks at `:172-195`; default tag `'engine-app-vault'` at `:100`.
  - Sync: `GenericSyncOperation<TEntityType>` (`op_id`, `entity_type`, `entity_uuid`, `device_id`, `timestamp`, `logical_counter`, `record_rev?`, `field_name`, `new_value`) at `genericSync.ts:23-38`; `GenericSyncSchema` (`validEntityTypes`, `allowedFieldsByEntity`) at `:35-38`; `bumpGenericRecordRevision` at `:129-137`; `diffGenericEntityFieldsToOperations` at `:143-209` with `T extends { id: string; _rev?: number }`, ignores `updatedAt`/`createdAt`/`_rev` at `:158`, writes `entityUuid: params.next.id` at `:171,197`; `isValidGenericSyncOperation` at `:215-258`, `__create__`/`__delete__` at `:244-254`.
  - CSV: `CsvFieldType = 'string' | 'number' | 'integer' | 'boolean' | 'date' | 'enum'` and `CsvFieldDefinition<TFieldKey>` at `csv-importer/types.ts:11-23`; `CsvSchemaConfig<TRecord, TFieldKey>` at `:31-41`; coercion at `csvImporter.ts:109-170`; `parseAndValidateCsv` at `:181`; `runCsvImport` at `:329`; `CsvExportSchema<TRecord>` / `CsvExportColumn<TRecord>` at `csv-exporter/types.ts:11-22`; `exportRecordsToCsv` at `csvExporter.ts:75-103`.
  - Other concrete records: `GoogleCalendarEventRecord` at `googleCalendarTransport.ts:78-93` (event fields, no animal terms); `PoolSnapshotPayload` at `sqliteOpfsVfsAdapter.ts:68-74` (storage snapshot, no animal terms). No subject-record interface exists.
  - Screen/helper shapes: `PrintableHtmlSpec` (`title`, `subtitle`, `bodyHtml`, ...) at `htmlPrintPackage.ts:23-30`; `ReminderMilestoneInput` (`id`, `anchorDateIso`, `offsetDays`, `title`, `detail?`, `priority?`, `leadDays?`) at `reminderSchedule.ts:39-48`; comments at `:13,37` are the only species wording and are comments only (shape 58 leak). Engine has no screen components in this package.
- **Scratch proof (deleted):** `/tmp/shape59/scratch-not-animal.ts` imported `MemoryStorageAdapter`, `exportPortableVault`, `restorePortableVault`, `parseAndVerifyPortableVault`, `exportRecordsToCsv`, `runCsvImport`, `diffGenericEntityFieldsToOperations`, `isValidGenericSyncOperation`, `bumpGenericRecordRevision`, `buildReminderSchedule`, `buildPrintableHtmlDocument` from the real engine source; `node_modules` was a symlink to the A3-5 workspace dependencies. Outputs:
  - `SAVE_READ {"driver":"memory","keyPresent":true,"keys":["vehicles:veh-001"],"roundTripEqual":true,"vin":"0HG12345678901234","odometerKm":48210.5,"notes":"Roof rack, rear camera; \"fleet\" unit"}`
  - `BACKUP_RESTORE {"format":"engine-portable-vault-v1","appFormatTag":"vehicle-register","backupSchemaVersion":1,"compressed":true,"zipBytes":707,"restoredCount":1,"restoredEqual":true,"restoredVin":"0HG12345678901234","restoredNextServiceDate":"2026-12-30","newerBackupRejected":true,"newerBackupMessage":"This backup comes from a newer version of the app (backup version 2; this app reads up to 1). Update the app, then restore this file. Nothing was changed in this app.","wrongTagRejected":true}`
  - `CSV {"filename":"vehicles-export-2026-12-25.csv","rowCount":1,"columnCount":13,"mappedColumns":["ID->id","Name->name","VIN->vin","Plate->plate","Make->make","Model->model","Year->year","Odometer (km)->odometerKm","Fuel->fuelType","Purchase Date->purchaseDate","Next Service->nextServiceDate","Electric->electric","Notes->notes"],"importOk":true,"importedCount":1,"savedCount":1,"issues":0,"importEqual":true,"vin":"0HG12345678901234","plate":"AB-1234","odometerKm":48210.5,"electric":false,"notes":"Roof rack, rear camera; \"fleet\" unit"}`
  - `SYNC_DIFF {"updateOpCount":3,"updateFieldNames":["plate","odometerKm","nextServiceDate"],"updateValues":["plate=\"AB-5678\"","odometerKm=49015.25","nextServiceDate=\"2027-03-01\""],"recordRev":2,"expectedRev":2,"allUpdateOpsValid":true,"createOpCount":1,"createFieldName":"__create__","createOpValid":true,"entityType":"vehicle","entityUuid":"veh-001"}`
  - `BOUNDARIES {"noIdCreateOpHasEntityUuid":false,"noIdCreateOpValid":false,"deleteOpValid":true,"reminderCount":1,"reminderTitle":"Service due: Delivery van 1","reminderKey":"veh-001-service@2026-12-30#0","reminderReminderDateIso":"2026-12-30","printTitle":"Vehicle service sheet","printContainsVin":true,"printGenericDoctype":true}`
  - The no-id result is the sync helper's required-key contract, not an animal rule. Delete op was valid when built from a record with `id`.
- **Counts to quote:** engine needs **0 file changes** for a non-animal record type; **0 animal fields/types/screens** found in the engine model or runtime copy; **1 comment-only animal wording** in `reminderSchedule.ts`; app-side domain/screens are outside the engine repo and were not read here.
- **Cleanup:** `/tmp/shape59` (tarball unpack, scratch script and `node_modules` symlink) removed after landing; no engine or app file changed; no new tests or checks added.
- **Running count at landing:** UTC start `2026-12-25T01:46:41Z`; UTC end `2026-12-25T01:50:20Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
