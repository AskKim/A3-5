SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 62 — what the engine does with no usable storage (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 62 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "What the engine does when the browser has no storage at all. Done when the engine is run with storage removed and every refusal is written down." Run-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`fba6f6520238f26e97d298e9d7ef8caace421875`** (`fba6f6520`) on branch `shape62-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`c169fd134e9545969fc58eef957d659212bfaf93`** (`c169fd13`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape62` (225 files, no clone). The engine has no build script and exports TypeScript source directly, so the scratch script ran with the workspace `tsx` against that source (same pattern as shapes 57–61).

## PART 1 — FOR HUMANS

### Short answer

I ran the engine with no usable browser storage in two forms: **IndexedDB missing** and **IndexedDB present but its `open()` throws**. In both forms, `localStorage` was blocked, `navigator.storage` was absent (no OPFS), `navigator.locks` was absent, and no native bridge was present.

The default engine storage picker falls back to a **memory-only store** (`memory-storage`, driver `memory`, `isPersistent: false`) in both forms. It gives the keeper **no warning and no sentence**. Work appears to save, read, backup, restore and queue for sync, then is gone on the next load. **I found 6 quiet failures across the 7 keeper paths.** CSV export is the exception: it is a pure helper and works with no storage at all.

If the caller asks for no memory fallback (`allowMemoryFallback: false`), the picker refuses with:

> `No persistent storage adapter is available in the current environment`

With the shop's app-style options (`preferSqliteWasm: true`, `allowMemoryFallback: false`) and an IndexedDB whose `open()` throws, the engine also sets this keeper warning before the same refusal:

> `The database driver did not load, so this store holds none of your records. Export a backup now.`

When IndexedDB is missing entirely, even that warning stays empty. The exact error and warning per path are in the table below.

### How the run was set up

- **Browser shape:** `globalThis.window = globalThis`, `document` present, `navigator.userAgent` set to a desktop browser string, `navigator.storage` and `navigator.locks` undefined, and a `localStorage` getter that throws `localStorage blocked (scratch no-storage)`.
- **Case A — `idb-missing`:** `globalThis.indexedDB = undefined`.
- **Case B — `idb-open-throws`:** `globalThis.indexedDB = { open() { throw new Error('IndexedDB open blocked (scratch no-storage)'); } }`.
- **Simulated reload:** a second `createResilientStorageAdapter({ namespace: 'shape62' })` call in the same process. Each call gets a fresh memory adapter, so it stands in for closing and reopening the page.
- **Data used:** one record `records:van-1` (`{ id: "van-1", name: "Shape 62 van" }`) saved in the default adapter; a separate 2-record source vault (`records:van-1`, `records:van-2`) for backup and restore.

### Path table

`QUIET` means the engine gave the keeper no sentence and no storage warning while the operation failed to stick or lost data. Exact engine strings are in backticks. `nothing` means no sentence, no warning and no diagnostic.

| Keeper path | What the engine did with storage removed | Exact words it gave (or `nothing`) | Quiet failure? |
| --- | --- | --- | --- |
| **1. First run** | Probes: localStorage null / `{ available: false, writable: false }`; storage manager and Web Locks null. Platform capabilities reported `hasPersistentStorage: false` when IndexedDB was missing, but **`true`** when IndexedDB existed with a throwing `open()` (the probe only checks that `open` is a function). Default picker returned `memory-storage` (`driver: "memory"`, `isPersistent: false`) in both cases. Strict picker (`allowMemoryFallback: false`) threw in both cases. App-like strict (`preferSqliteWasm: true`, `allowMemoryFallback: false`) also threw; in Case B it set the `driver-unavailable` warning, in Case A it did not. | Default: `nothing` (Case B only has a developer diagnostic: `Falling back from indexeddb:shape62_db: IndexedDB open blocked (scratch no-storage)`). Strict error: `No persistent storage adapter is available in the current environment`. Case B app-like warning: `The database driver did not load, so this store holds none of your records. Export a backup now.` Case A app-like: `nothing`. | **QUIET on the default fallback.** Strict throws a sentence; warning is absent in Case A and on ordinary strict mode in Case B. |
| **2. Save** | Default memory adapter: `setItem('records:van-1', ...)` resolved, same-session `getItem` returned the record, then a fresh adapter after reload returned `null`. Strict picker threw before save. Direct `IndexedDbStorageAdapter`: `isSupported()` was `false` in Case A and `true` in Case B; `initialize()` and `setItem()` rejected in both. No storage warning was set in any case. | Default: `nothing`. Strict: `No persistent storage adapter is available in the current environment`. Direct IndexedDB Case A: `IndexedDB is unavailable in this environment`; Case B: `IndexedDB open blocked (scratch no-storage)`. | **QUIET on the default fallback:** save looks successful and is lost on reload. Direct and strict paths throw a message. |
| **3. Read** | Default memory adapter: same-session read returned the saved JSON; after reload `getItem('records:van-1')` returned `null` and `keys()` returned `[]`. Direct IndexedDB `getItem()` rejected. Strict picker threw before read. | Default: `nothing`. Strict: `No persistent storage adapter is available in the current environment`. Direct IndexedDB Case A: `IndexedDB is unavailable in this environment`; Case B: `IndexedDB open blocked (scratch no-storage)`. | **QUIET on the default fallback:** lost storage looks like an empty, first-run store. |
| **4. Backup** | Default memory adapter: same-session `exportPortableVault` returned a valid vault with **1 entry** (742 bytes). After reload, `exportPortableVault` returned a **valid vault with 0 entries**; `format: "engine-portable-vault-v1"`, `checksumVersion: 2`, `parseAndVerifyPortableVault` passed. Strict picker threw before backup. No storage warning. | Default: `nothing`. Strict: `No persistent storage adapter is available in the current environment`. | **QUIET on the default fallback after reload:** the backup is empty yet passes every check. Same-session backup works from memory. |
| **5. Restore** | Default fresh memory adapter: restored a valid 2-record vault, `restoredCount: 2`, same-session read returned `records:van-2`; after reload the record was gone. Strict picker threw before restore. Direct `IndexedDbStorageAdapter` target rejected before writing. No storage warning. | Default: `nothing` (returns `{ restoredCount: 2, envelope }`). Strict: `No persistent storage adapter is available in the current environment`. Direct IndexedDB target Case A: `IndexedDB is unavailable in this environment`; Case B: `IndexedDB open blocked (scratch no-storage)`. | **QUIET on the default fallback:** restore reports success but is lost on reload. |
| **6. CSV export** | Pure `exportRecordsToCsv` with 2 records returned a file with 2 rows; it made no storage call and set no warning. Same result in both cases. | `nothing`; result filename `records-export-2026-12-25.csv`, `rowCount: 2`, `warnings: []`, CSV text `ID,Name\r\nvan-1,Shape 62 van\r\nvan-2,Second van`. | **No failure.** Works with no storage; no sentence needed. |
| **7. Sync** | Pure helpers worked: `diffGenericEntityFieldsToOperations` made 1 valid operation; `createGenericP2pDeltaMessage` made a 1-operation delta; `parseGenericP2pWirePayload` parsed it as `messageKind: "delta"` with 1 operation. Persisting the outbox in the default memory adapter resolved and was present in the same session, then returned `null` after reload. Strict picker threw before saving the outbox. No storage warning. | Pure helpers: `nothing`. Default outbox save: `nothing`. Strict: `No persistent storage adapter is available in the current environment`. Direct IndexedDB errors as in Save. | **QUIET on the default fallback:** the queued sync change vanishes on reload. Pure sync maths works without storage. |

### Quiet failures and the sentence each should have

These six are the quiet failures. Each suggested sentence is in plain English and gives the keeper the next step.

| # | Quiet failure | What the keeper sees now | Suggested keeper sentence |
| --- | --- | --- | --- |
| 1 | **First run** with default memory fallback | Nothing. The app opens and behaves as normal even though nothing will be kept. | "This browser cannot keep your records. Anything you add will be lost when you close this page. Export a backup now." |
| 2 | **Save** into memory fallback | Nothing. The save looks successful, then vanishes on reload. | "This browser is not keeping your records. Your last save will be lost when you close this page. Export a backup now." |
| 3 | **Read** after reload from memory fallback | Nothing. Missing records look like an empty new store (`null` / `[]`). | "This browser is not keeping records, so your saved records could not be loaded. Check your browser storage settings, then try again." |
| 4 | **Backup** after reload from memory fallback | Nothing. The file is a valid vault with 0 entries and passes verification. | "This backup is empty because this browser is not keeping records. Make a backup from a copy that still has your records." |
| 5 | **Restore** into memory fallback | Nothing. Restore reports `restoredCount: 2`, then the records are gone on reload. | "This browser is not keeping records, so this restore will be lost when you close this page. Export a backup now." |
| 6 | **Sync outbox** in memory fallback | Nothing. The queued change is present in the open page, then reads as `null` after reload. | "This browser is not keeping records, so changes waiting to sync will be lost when you close this page. Export a backup now." |

### Refusals that are not quiet (exact words)

- **Strict adapter picker** (`allowMemoryFallback: false`), both cases: throws `No persistent storage adapter is available in the current environment`.
- **App-like strict picker** (`preferSqliteWasm: true`, `allowMemoryFallback: false`), Case B only: same throw, plus warning kind `driver-unavailable`, text `The database driver did not load, so this store holds none of your records. Export a backup now.` The warning is set before the throw because the sqlite-wasm candidate wraps IndexedDB and fails during init.
- **Direct IndexedDB adapter**, Case A: `IndexedDB is unavailable in this environment` on initialize, save, read, remove and restore.
- **Direct IndexedDB adapter**, Case B: the injected error `IndexedDB open blocked (scratch no-storage)` passes through unchanged on initialize, save, read and restore. It is not a keeper sentence.
- **Throwing IndexedDB platform probe:** `hasPersistentStorage: true` even though open throws. The probe checks only that `indexedDB.open` is a function.
- **Diagnostics (developer ring, not keeper text):** Case B logs `STORAGE_ADAPTER_FALLBACK`: `Falling back from indexeddb:shape62_db: IndexedDB open blocked (scratch no-storage)`. With app-like strict options it also logs `Falling back from sqlite-wasm(indexeddb:shape62_db): IndexedDB open blocked (scratch no-storage)`. Case A logs no diagnostics.

### Storage full: can the app tell it apart from no storage?

I also ran a storage-full comparison.

- `isStorageFullError` returned **`true`** for `new DOMException("quota full", "QuotaExceededError")` and for `new Error("Device storage is full")`, and **`false`** for `new Error("IndexedDB open blocked (scratch no-storage)")`.
- An OPFS adapter whose write threw `QuotaExceededError` retried once after purging `tmp`, then threw `QuotaExceededError: quota full` and set warning kind `write-refused` with text `The device is full, so the last save did not reach storage. Export a backup now.`
- `MemoryStorageAdapter.getQuotaInfo()` returned `{ bytesUsed: 0 }`; the memory fallback has no quota or full signal.

**Verdict: the engine has distinct signals, but `getStorageWarning()` alone does not tell the two apart.**

- **No storage** shows up as adapter capability `isPersistent: false` / driver `memory`, a strict resolution error `No persistent storage adapter is available in the current environment`, a `STORAGE_ADAPTER_FALLBACK` diagnostic when a candidate was tried, and usually **no storage warning**. The only no-storage warning seen was `driver-unavailable` (app-like strict options plus a throwing IndexedDB candidate); when IndexedDB is missing, even that warning is absent.
- **Storage full** shows up as an error that `isStorageFullError(err)` recognises (`QuotaExceededError`, code 22, or a quota / "storage is full" / "no space" message) and, on paths that report it, the `write-refused` warning `The device is full, so the last save did not reach storage. Export a backup now.` The OPFS and sqlite-wasm save paths report that warning; the raw IndexedDB batch path rethrows the quota error and does not report a warning unless the caller supplied `onQuotaExceeded`.
- Therefore an app that checks **adapter capabilities or the strict resolution error** versus **`isStorageFullError` or a `write-refused` warning** can tell "no storage" from "storage full". An app that reads only `getStorageWarning()` cannot: the default no-storage fallback is silent (`null`), which looks the same as healthy storage. The throwing-IndexedDB capability probe also says `hasPersistentStorage: true`, so the capability flag alone is not reliable before storage opens.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `c169fd134e9545969fc58eef957d659212bfaf93`; codeload tar unpacked to `/tmp/shape62`, 225 files, no clone. No build script; exports TypeScript source directly. Scratch script `/tmp/shape62/scratch-no-storage.ts` ran with `./node_modules/.bin/tsx` (workspace `node_modules` symlinked into `/tmp/shape62`) against engine source; exit 0.
- **Scratch environment:** `window = globalThis`, `document = {}`, custom `navigator` (`userAgent: Mozilla/5.0 ... Shape62NoStorage/1.0`, `storage: undefined`, `locks: undefined`), `localStorage` getter throws `localStorage blocked (scratch no-storage)`. Case `idb-missing`: `indexedDB = undefined`. Case `idb-open-throws`: `indexedDB = { open() { throw new Error('IndexedDB open blocked (scratch no-storage)'); } }`. Reload = fresh `createResilientStorageAdapter({ namespace: 'shape62' })` call.
- **Raw results common to both cases:**
  - Probes: `getSafeLocalStorage()` null; `probeLocalStorageSupport()` = `{ available: false, writable: false }`; `getSafeStorageManager()` null; `getSafeWebLocks()` null; shell `web-browser`; `supportsWebSqlite: true`; `supportsOpfs: false`; `hasNativeBridge: false`.
  - Default adapter: `memory-storage`, `driver: "memory"`, `isPersistent: false`, `storageWarning: null`, no exception.
  - Save: `saveError: null`; same-session read `{ id: "van-1", name: "Shape 62 van" }`; warning null. After reload `readValue: null`, `keys: []`.
  - Backup: same-session `exportPortableVault` `backupSameEntryCount: 1`, 742 bytes; after reload `backupEntryCount: 0`, `format: "engine-portable-vault-v1"`, `checksumVersion: 2`, verified true, warning null.
  - Restore: `restoreError: null`, `restoredCount: 2`, same-session read `{ id: "van-2", name: "Second van" }`, warning null; after reload read `null`.
  - Direct IndexedDB: Case A `supported: false`, init/save/read error `IndexedDB is unavailable in this environment`, warning null. Case B `supported: true`, init/save/read error `IndexedDB open blocked (scratch no-storage)`, warning null.
  - CSV: filename `records-export-2026-12-25.csv`, rowCount 2, warnings `[]`, text `ID,Name\r\nvan-1,Shape 62 van\r\nvan-2,Second van`, error null, warning null.
  - Sync: pureOpsCount 1, pureValid `[true]`, deltaOpsCount 1, parsedMessageKind `delta`, parsedOpsCount 1, outboxSaveError null, outboxSameSessionPresent true, outboxAfterReload null, warning null.
  - Storage full: `isStorageFullError` flags `{ quotaExceededName: true, messageStorageFull: true, noStorageOpenError: false }`; OPFS fake quota error `{ name: "QuotaExceededError", message: "quota full" }`; warning `{ kind: "write-refused", message: "The device is full, so the last save did not reach storage. Export a backup now." }`; memory quota `{ bytesUsed: 0 }`.
- **Case-specific raw results:**
  - `idb-missing`: probes `indexedDbFactoryNull: true`, `syncCaps.hasPersistentStorage: false`, `asyncCapsHasPersistentStorage: false`; default firstRun diagnostics `[]`; strict error `No persistent storage adapter is available in the current environment`, warning null, diagnostics `[]`; app-like strict same error, warning null, diagnostics `[]`.
  - `idb-open-throws`: probes `indexedDbFactoryNull: false`, `syncCaps.hasPersistentStorage: true`, `asyncCapsHasPersistentStorage: true`; default firstRun warning null, diagnostics `[{ level: "warn", code: "STORAGE_ADAPTER_FALLBACK", message: "Falling back from indexeddb:shape62_db: IndexedDB open blocked (scratch no-storage)" }]`; strict error `No persistent storage adapter is available in the current environment`, warning null, same one fallback diagnostic; app-like strict same error, warning `{ kind: "driver-unavailable", message: "The database driver did not load, so this store holds none of your records. Export a backup now." }`, diagnostics two `STORAGE_ADAPTER_FALLBACK` warnings (sqlite-wasm over indexeddb, then indexeddb).
  - Raw restore into `new IndexedDbStorageAdapter({ dbName: "shape62_restore_raw" })`: Case A `IndexedDB is unavailable in this environment`; Case B `IndexedDB open blocked (scratch no-storage)`; both warning null.
- **Anchor lines:**
  - Probes: `src/engine/storage/browserProbes.ts:32-45` `getSafeLocalStorage`; `:47-64` `probeLocalStorageSupport`; `:81-93` `getSafeIndexedDb`; `:95-104` `isQuotaExceededError`; `:128-142` `getSafeStorageManager`; `:144-158` `getSafeWebLocks`.
  - Platform caps and diagnostics: `src/engine/bridge/platformBridge.ts:173-180` `safeCheckIndexedDb` (only checks `typeof open === 'function'`); `:182-190` `safeCheckOpfs`; `:253-291` `getSyncPlatformCapabilities` (`hasPersistentStorage` line 272); `:293-316` `detectPlatformCapabilities`; `:798-820` `logDiagnostic`/`getDiagnostics`; `:833-838` `onDiagnostic`.
  - Adapter picker: `src/engine/storage/resilientStorageAdapter.ts:39-48` `StorageResolutionOptions`; `:409-439` candidates (OPFS only with `caps.supportsOpfs`; IndexedDB only with `caps.supportsIndexedDb`; sqlite-wasm candidate only inside those branches); `:441-466` candidate loop; `:455-459` `driver-unavailable` warning only when `adapter instanceof SqliteWasmStorageAdapter`; `:468-474` strict error then memory fallback; `:477-509` `exportPortableStorageBundle`; `:511-628` `restorePortableStorageBundle`.
  - Memory adapter: `src/engine/storage/browserStorageAdapters.ts:42-129` `MemoryStorageAdapter`, capabilities `:43-53` (`driver: 'memory'` line 45, `isPersistent: false` line 46); quota `:91-97`.
  - IndexedDB adapter: `src/engine/storage/browserStorageAdapters.ts:199-201` `isSupported`; `:203-220` `initialize`; `:238-281` `openDatabase` (missing factory `:241` `IndexedDB is unavailable in this environment`; `idb.open` called `:247`; open error rethrown `:277-279`); `:283-291` `ensureDb`; `:293-313` `getItem`; `:315-317` `setItem`; `:365-399` `batch` (quota cleanup only with `onQuotaExceeded`, raw rethrow otherwise `:388-398`).
  - OPFS adapter quota: `src/engine/storage/browserStorageAdapters.ts:486-507` support/init; `:553-603` `setItem` (quota retry and `reportStorageWarning('write-refused', ...)` at `:594`).
  - SQLite-wasm adapter: `src/engine/storage/sqliteWasmStorageAdapter.ts:107-119` `isSupported`; `:121-156` `initialize` (calls backing initialize at `:123` before loading sql.js); `:180-192` `persistDatabase` (`isStorageFullError` then `reportStorageWarning('write-refused', ...)` at `:187-189`).
  - Storage watch: `src/engine/storage/storageWatch.ts:33-36` `reportStorageWarning`; `:43-45` `getStorageWarning`; `:56-62` `isStorageFullError`; `:65-70` `STORAGE_WARNING_TEXT`.
  - Backup/restore: `src/features/backup-vault/portableVault.ts:191-235` `exportPortableVault`; `:312-416` `parseAndVerifyPortableVault`; `:432-489` `restorePortableVault`.
  - CSV: `src/features/csv-exporter/csvExporter.ts:93-184` `exportRecordsToCsv` (imports `:14-29` have no storage import; warnings only for truncation `:145-163`).
  - Sync: `src/engine/primitives/genericSync.ts:14-21` imports (no storage); `:232-299` `diffGenericEntityFieldsToOperations`; `:304-347` `isValidGenericSyncOperation`; `:378-400` `createGenericP2pDeltaMessage`; `:402-478` `parseGenericP2pWirePayload`.
  - Consuming app's storage options (read-only context, not tested): `src/app/pedigreeAppWiring.ts:284-299` uses `preferSqliteWasm: true` and `allowMemoryFallback: false`; its comment says a memory-only fallback looks like success and loses records on reload.
- **Quiet-failure count:** **6** (first run fallback, save, read after reload, empty backup after reload, restore into fallback, sync outbox after reload). CSV export has no storage dependency and no quiet failure.
- **Cleanup:** `/tmp/shape62`, backup copies and `/tmp/shape62-*.log` removed after landing; no engine or app file changed; no new tests or checks added.
- **Timing:** UTC start `2026-12-25T02:45:59Z`; scratch run end `2026-12-25T02:50:08Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
