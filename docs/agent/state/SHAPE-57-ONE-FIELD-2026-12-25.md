SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 57 — one animal field in the engine copy (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 57 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Add one field to a model in the copy, and count the files that must change. Done when the number is written." Count-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`a0a1899d0129bfab32f1b0bdd2513afea9af3a51`** (`a0a1899d0`) on branch `shape57-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`e6052188050eaf007c4733a2eb715e8dd7261173`** (`e6052188`, confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape57` (`219` files, no clone).

## PART 1 — FOR HUMANS

### Field picked: microchip number

I picked **microchip number** as an optional field on the animal record (`microchipNumber?: string`). A keeper wants it because a microchip is the animal's permanent identity: it is used by vets, registries and transfer papers, and it brings a lost animal home. It is not in the engine today: a search of the engine finds no microchip field, no animal model and no animal-shaped data type at all. It must be text, because chip numbers can have leading zeros and different formats.

### The answer: 0 engine files must change

The engine is content-agnostic. It has no animal model, no animal field list and no stored animal table. It provides generic storage, backup, CSV, migration and sync tools that take their fields from the caller. So adding `microchipNumber` to the consuming app's animal model needs **0 of the 219 engine files** to change: **0 one-line changes and 0 real-work changes** in the engine.

### Engine walk, file by file

The table lists every engine area where a field like this could appear. Each checked file needs no change. "Total must change" is the sum of the last column.

| Touchpoint | Engine file(s) checked | Must change? | Reason and work |
| --- | --- | ---: | --- |
| Model type | No animal model exists. Engine contracts checked: `src/engine/storage/storageAdapter.interface.ts`, `src/engine/primitives/appConfig.ts`, `src/features/featureModule.interface.ts`, `src/features/csv-importer/types.ts`, `src/features/csv-exporter/types.ts`, `src/features/ocr-parser/ocrTextPipeline.ts`, `src/engine/primitives/genericSync.ts` | 0 | Exported interfaces are engine plumbing (storage, app config, feature modules, caller-supplied CSV/OCR/sync schemas). None names an animal or a field list. No line to add. |
| Default or factory | `src/engine/primitives/genericSync.ts`, `src/features/featurePluginHost.ts`, storage adapters | 0 | No animal factory or default record exists. Sync ops are built from caller values; storage adapters store caller keys and bytes. No line to add. |
| Validation | `src/features/csv-importer/types.ts:13-23` (`CsvFieldDefinition.validate`, `required`, `defaultValue`), `src/features/csv-importer/csvImporter.ts:256-294` | 0 | Validation is a caller callback or caller rule. The engine does not know any field name or rule. App supplies `validate`; no engine line. |
| Storage serialisation | `src/engine/storage/storageAdapter.interface.ts` (`IStorageAdapter`), `src/engine/storage/sqliteWasmStorageAdapter.ts:160-164` (`kv_store(key, kind, text_value, blob_value, updated_at)`) | 0 | Storage is key-value: a key maps to a string or bytes. There are no per-field columns to alter. If the app stores the record JSON under its key, the new field travels with no engine change. |
| Backup and portable bundle | `src/features/backup-vault/portableVault.ts` (envelope, bundle, SHA-256 at `:197`, supported backup schema `:38`), `src/engine/storage/resilientStorageAdapter.ts` (`exportPortableStorageBundle`, `restorePortableStorageBundle`) | 0 | The bundle is a list of opaque `{key, encoding, value}` entries. The vault checksum covers the whole bundle JSON, so a new field inside a stored record is covered automatically. The engine backup `schemaVersion` is the backup format version (stays 1); it is not the app's animal record version. |
| CSV import mapper | `src/features/csv-importer/types.ts:13-40`, `src/features/csv-importer/csvImporter.ts:63-68,256-294` | 0 | The app passes `CsvSchemaConfig.fields` (key, label, aliases, type, required, validate, defaultValue). Column matching, defaults and validation already read any caller field. |
| CSV export mapper | `src/features/csv-exporter/types.ts:11-22`, `src/features/csv-exporter/csvExporter.ts:75-102` | 0 | The app passes `CsvExportSchema.columns` with a header and a `format(record)` function. The exporter writes whatever columns it is given. |
| Search or index | No search/index module exists in the engine. A scan of `src` finds only PDF text search, URL query parsing and UI loop indexes | 0 | The engine ships no record search index. Search belongs to the app; no engine file. |
| Migration | `src/engine/storage/schemaMigrator.interface.ts:18-46,99` (`ISchemaMigrator`, `SchemaMigrationStep`, `runSafeSchemaMigration`) | 0 | The runner is generic: the app supplies `steps`, `currentVersion`, `migrate`, snapshot and rollback. If old stored records need a default microchip value, the app writes that step. No engine line. |
| Sync | `src/engine/primitives/genericSync.ts:35-38,143,217-256` (`GenericSyncSchema.allowedFieldsByEntity`, `diffGenericEntityFieldsToOperations`) | 0 | `allowedFieldsByEntity` is caller-supplied config. Diffing walks the record's own keys and emits a `field_name` op. The app adds `microchipNumber` to its allowed set; no engine line. |
| Test fixtures | Engine tests use generic test data (`demo:key`, generic CSV field lists, sample PDF text). No shared animal fixture exists | 0 | There is no engine fixture that lists animal fields to update. App adds its own tests and fixtures. |
| Docs and examples | `README.md`, `src/engine/README.md`, `src/features/README.md`, `src/engine/storage/README.md`, `src/utils/README.md`, `examples/*.ts`, `skills/*/SKILL.md` | 0 | None lists animal fields. Examples use `demo:key`, generic OCR text and bridge calls. A new example could be added for teaching, but it is not required to make the field work. |
| OCR, document export, reminders, calendar | `src/features/ocr-parser/ocrTextPipeline.ts:46` (`OcrFieldExtractionRule<TFieldKey>`), `src/features/document-export/htmlPrintPackage.ts`, `src/features/reminders/reminderSchedule.ts`, `src/features/google-calendar/googleCalendarTransport.ts` | 0 | OCR takes caller extraction rules; print export takes caller HTML; reminders take caller offsets and titles; calendar events use a generic payload. None defines animal fields. |
| **Total engine files that must change** | **219 files walked** | **0** | **0 one-line changes, 0 real-work changes** |

The engine even has a gate that protects this boundary: `scripts/verify-shareable-identifiers.ts:22-24` rejects livestock and animal words in shipped `src` files. Adding an animal model to the engine would break that gate; adding the field to the app does not.

### Proof in a scratch copy

In `/tmp` only, I made an `AnimalRecord` with `id`, `name` and `microchipNumber`, then passed it through the engine with no engine edits:

- **Portable vault:** stored the record in `MemoryStorageAdapter`, exported with `exportPortableVault`, restored with `restorePortableVault`. Result: `restoredCount=1`, backup `schemaVersion=1`, `microchipNumber=985141000123456` came back intact.
- **CSV export and import:** exported columns `Name` and `Microchip Number` with `exportRecordsToCsv`; `columnCount=2`, header and chip value present. Parsed with `parseCsvTable` and matched with `resolveColumnMappings`; `Microchip Number` mapped to `microchipNumber`.
- **Sync diff:** compared an old record without the field to a new record with it through `diffGenericEntityFieldsToOperations`; the emitted op was `microchipNumber=985141000123456`.

The scratch script and its `node_modules` symlink were deleted. No engine file was edited.

### Engine versus app split

| Work item | Engine's job | App's job |
| --- | --- | --- |
| Field on the animal type | None | Add `microchipNumber?: string` to its animal model. |
| Default value and factory | None | Decide the default (`undefined` or `''`) and set it where records are created. |
| Validation | Provides generic caller callback (`validate`) | Check length/format/digits, uniqueness, optional/required rule. |
| Storage | Stores opaque key to string/bytes | Serialise and read the record; old records without the field stay valid. |
| Backup / restore | Carries and checksums opaque entries; refuses newer backup format versions | Include the field in its records. Leave the engine backup `schemaVersion` at 1 unless the backup format itself changes. |
| CSV import and export | Parses, escapes and writes caller columns | Add the field definition (label, aliases, coercion, validation) and the export column formatter. |
| Search / index | None | Add the field to its own search, filters and indexes if it has them. |
| Migration | Provides generic safe-migration runner | Add the step (for example, backfill a default) if stored records need one. |
| Sync | Diffs caller records; checks caller allowed-field set | Add the field to its allowed-field config for the entity. |
| Tests, UI, docs | None | Add app tests/fixtures, form inputs, detail views and keeper docs. |

**Bottom line:** the engine's share of this field is **0 files and 0 lines**. The app owns the whole field. The engine only supplies the generic rails it already has, and the app's file count is app-owned, not counted here.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `e6052188050eaf007c4733a2eb715e8dd7261173`, codeload tarball, `219` files in `/tmp/shape57`. This engine `main` includes the shape 55 backup fix (`PORTABLE_VAULT_SUPPORTED_SCHEMA_VERSION = 1` at `portableVault.ts:38`; missing/older/newer checks at `:172-187`).
- **No animal model evidence:** no file under `src/` exports an animal/livestock record type; `grep -rn "microchip|birthDate|dateOfBirth|registration|sex|species|breed" .` matches only domain-term gate patterns, docs/test prose, `showcase.json` text, and a `speciesProfiles` test key in `jsonStream.test.ts`. `scripts/verify-shareable-identifiers.ts:22-24` has the livestock/animal term regex and fails any shipped `src` file that uses one outside a config default.
- **Touchpoints checked with line anchors:** `src/engine/storage/storageAdapter.interface.ts` (`IStorageAdapter` key/value), `src/engine/storage/sqliteWasmStorageAdapter.ts:160-164` (`kv_store` columns key/kind/text_value/blob_value/updated_at, no domain columns), `src/engine/storage/resilientStorageAdapter.ts` generic portable bundle export/restore, `src/features/backup-vault/portableVault.ts:38,101,172-187,197`, `src/features/csv-importer/types.ts:13-40`, `src/features/csv-importer/csvImporter.ts:63-68,256-294`, `src/features/csv-exporter/types.ts:11-22`, `src/features/csv-exporter/csvExporter.ts:75-102`, `src/engine/storage/schemaMigrator.interface.ts:18-46,99`, `src/engine/primitives/genericSync.ts:35-38,143,217-256`, `src/features/ocr-parser/ocrTextPipeline.ts:46`, `src/engine/primitives/appConfig.ts:24-59`, `src/features/featureModule.interface.ts:20-44`. No search/index module exists; `grep -rIn -i "search|index" src --include='*.ts'` outside `index.ts` and array indexes returns PDF text search, `URLSearchParams`, `printStagePresenters` regex `lastIndex`, and `useVirtualWindow`/`comboboxNav` indexes only.
- **Scratch proof (deleted):** `/tmp/shape57/scratch-field.ts` imported `MemoryStorageAdapter`, `exportPortableVault`, `restorePortableVault`, `exportRecordsToCsv`, `parseCsvTable`, `resolveColumnMappings`, `diffGenericEntityFieldsToOperations`; defined a local `AnimalRecord { id, name, microchipNumber?, _rev? }`; output:
  - `PORTABLE_VAULT restoredCount= 1 schemaVersion= 1 field= 985141000123456`
  - `CSV_EXPORT columnCount= 2 hasHeader= true hasChip= true`
  - `CSV_IMPORT mapped= Name->none, Microchip Number->microchipNumber`
  - `SYNC_DIFF ops= microchipNumber=985141000123456`
- **Engine vs app:** engine change count = 0 files, 0 lines. App owns the field's type, default/factory, validation, serialization, CSV definitions, search/index, migration step, sync allowed-field entry, fixtures, UI and docs. Engine backup schema version stays 1 because the app field sits inside the opaque bundle; bumping the backup format version would require an engine change (supported version constant and read path) and was not counted for this optional app field.
- **Cleanup:** `/tmp/shape57/scratch-field.ts`, `/tmp/shape57/node_modules` symlink and `/tmp/shape57` removed after landing. No engine or app file changed; no new tests or checks added.
- **Running count at landing:** UTC start `2026-12-25T01:26:41Z`; UTC end `2026-12-25T01:30:14Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
