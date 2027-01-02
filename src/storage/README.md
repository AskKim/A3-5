# `src/storage/` — Browser Storage, Sync and Diagnostics

The browser-side implementation layer. It talks to `@engine/storage/*` contracts and to the pedigree
domain; UI and hooks talk only to this layer, never to IndexedDB, OPFS or `sql.js` directly.

## Wiring

The adapter is chosen at the composition root, not here: `pedigreeAppWiring.ts` builds it and passes
the native store as `backingStore`. That seam, and the iOS eviction reason behind it, is § 2 of
[`docs/WIRING_GUIDE.md`](../../docs/WIRING_GUIDE.md) plus
[`docs/agent/rules/IOS_STORAGE_ROUTING.md`](../../docs/agent/rules/IOS_STORAGE_ROUTING.md).

## SQLite (the primary store)

| File | Owns |
| --- | --- |
| `webSqliteAdapter.ts` | The adapter: executes `sql.js` WASM against `PEDIGREE_SQLITE_SCHEMA`, persists the raw `.sqlite` bytes, exposes export/import of the file. |
| `sampleSeedSnapshot.ts` | The one lazy door to the sample-herd builder, used only by an explicit sample reset. |
| `sqliteSchema.ts` | The canonical DDL, shared 1:1 with native `expo-sqlite`, Apple `WKWebView` and Android SQLite containers. Change the schema here or not at all. |
| `databaseStore.ts` | The one owner of the saved database image: every read and every save goes through it. Picks the lane (`opfs` under `/db`, or `indexeddb` for an older browser), verifies every save by reading it back, migrates the old IndexedDB copy once (verified byte for byte, old copy left unread), clears `/db` only, and sends the one `storage` change event every reader follows. |
| `databaseChange.ts` | The one `storage` change event: the listener set the database owner publishes to after a committed save or clear, and the shape every reader follows. Kept apart from `databaseStore.ts` so a listener does not pull the file-system code into its chunk. |
| `sqliteIdbPersistence.ts` | IndexedDB persistence primitives (the fallback lane's file key, the write epoch), quota recovery and browser cache cleanup. |
| `sqliteRowMappers.ts` | Row → domain mappers and numeric/enum sanitizers. |
| `sqliteRowMappers/animalRows.ts` | Maps animal, photo, cage, breeding, care-log and show rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowMappers/crmRows.ts` | Maps client contact, waitlist entry and animal reservation rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowMappers/feedAndLedgerRows.ts` | Maps feed batch, feed allocation, ledger entry and processing log rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowMappers/judgeRows.ts` | Maps judge club, judge assignment and judge expense rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowMappers/recordRows.ts` | Maps youth project book, wool harvest, mileage log, journal entry and task rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowMappers/settingsRows.ts` | Maps the workspace settings row and species profile rows back into app records; moved out of `sqliteRowMappers.ts`. |
| `sqliteRowWriters.ts` | Domain → row upsert writers. |
| `sqliteRowWriters/breedingAndCareRows.ts` | Upsert writers for breeding, task, care-log, show and journal rows. |
| `sqliteRowWriters/clientsRows.ts` | Upsert writers for client, waitlist, reservation, wool and mileage rows. |
| `sqliteRowWriters/feedRows.ts` | Upsert writers for feed, ledger, processing and youth-project rows. |
| `sqliteRowWriters/herdRows.ts` | Upsert writers for settings, species, animal, photo and cage rows. |
| `sqliteMutationHelpers.ts` | Transaction envelope plus the generic batch-write and multi-row-delete shapes every write path shares. |
| `sqliteSnapshotReaders.ts` | Reads every barn table back out of the in-memory database and rebuilds the domain snapshot. |
| `webSqliteEntityWrites.ts` | The abstract base class holding every `save*`/`delete*` entity write, the shared batch/delete helpers and the fallback snapshot mergers (IMP-555). |
| `webSqliteSchema.ts` | The schema version, the forward-only `ALTER TABLE ... ADD COLUMN` ladder, `applySchemaMigrations`, `readSqliteUserVersion`, the newer-build guard (IMP-552) and `assertDatabaseIsAppBackup`, the table/column identity guard that refuses foreign SQLite files before migrations (`OLD-FILE-5`); today's backup, older schema shapes v0–v17 and another keeper's app backup all pass it and restore (2026-12-19 look job). |
| `webSqliteRuntime.ts` | The lazy, memoized `sql.js` + WASM loader the adapter opens on its first storage call (IMP-552). |
| `webSqlitePhotoReads.ts` | The six photo data-URL readers (animal gallery, feed-bag tag, ledger receipt), taking the database and fallback snapshot as parameters (IMP-552). |
| `webSqliteAdapter/diskPersistence.ts` | Saves the local database file to browser storage with a fallback snapshot and a rolling backup in case a save is cut short; raises the write epoch in the SQLite header and reads the bytes back under the write lock. |
| `webSqliteAdapter/rawBytes.ts` | Exports, inspects and imports the whole local database file as bytes with a seal check, validates previews, rolls back on write failure, and can reset the connection or rebuild the database empty. |
| `webSqliteAdapter/recoverySync.ts` | Keeps open tabs in step with the newest saved copy and finds a backup copy to restore when the database is missing or damaged, including restore into a fresh SQLite database. |
| `webSqliteAdapter/snapshotReplacement.ts` | Replaces all saved records with one whole snapshot and keeps the old database in memory if the save is refused; refuses writes from an older build. |
| `storageAdapter.ts` | The `StorageAdapter` contract the UI consumes. |
| `factoryWipe.ts` | The raw factory wipe, scoped to this deployment: leaves a wipe tombstone, holds the database write lock, releases the app's own IndexedDB connections, and deletes only this deployment's databases, service worker, caches, Web Storage keys and OPFS entries — a sibling deployment on the same origin is untouched. It touches no adapter, so a database that will not open cannot refuse the clean-up; a store that survives is named in the report. |
| `activeWorkspaceAdapter.ts` | The one open adapter handle: a setter the store calls where it builds the adapter and a getter `@app/ports/storageStress` reads for the Admin Storage Stress page. Two importers only, guarded by `npm run verify:active-adapter`. |

`applySchemaMigrations` and `readSqliteUserVersion` live in `webSqliteSchema.ts` and are re-exported
from `webSqliteAdapter.ts` for diagnostics and upgrade gating. Persistence may be delegated to an injected `IStorageAdapter`
(`backingStore`) so native shells route SQLite bytes through the iOS/desktop bridge instead of
evictable IndexedDB.

## OPFS, workers and the cold store

| File | Owns |
| --- | --- |
| `opfsStorage.ts` | OPFS detection, `/tmp`, `/backups` and `/cold` namespaces, vault snapshots. Re-exports the `/backups` namespace core, canary, rescue dump and inspection from `opfsNamespaceAndCanary.ts`. |
| `opfsNamespaceAndCanary.ts` | `/backups` namespace lock, vault index, retention pruning and save; idle export canary, IndexedDB rescue dump, read-only namespace inspection. |
| `opfsNamespaceAndCanary/namespaceLock.ts` | Runs storage work one step at a time per folder, picks the storage limits for this device and logs a file that the index lists but cannot be read; moved out of `opfsNamespaceAndCanary.ts`. |
| `opfsNamespaceAndCanary/pruneWarning.ts` | Remembers a Backup Sync warning when an old local backup could not be copied off the device or was rolled off without a sync copy; moved out of `opfsNamespaceAndCanary.ts`. |
| `opfsNamespaceAndCanary/rawDump.ts` | Rescues what it can from the local database into a recovery file in the backup folder when an upgrade or database error stops the app opening normally; moved out of `opfsNamespaceAndCanary.ts`. |
| `opfsTempStream.ts` | Worker-safe `/tmp` scratchpad and incremental chunk streaming (engine-delegated). |
| `coldStoreMigration.ts` | The one-time startup move of an older build's offloaded bundles into `/cold`: copies and indexes them first, deletes the old files only after the cold index is written, and reports one plain line when it cannot finish. |
| `archiveAndImport.worker.ts` | Off-thread ZIP compression/extraction, large external pedigree parsing, support-bundle packaging. |
| `offThreadWorkerClient.ts` | Client bridge to that worker, with a main-thread fallback. |
| `ocrEngineAssets.ts` | Same-origin paths for the OCR worker, WASM core and English data, so tesseract.js never falls back to its jsDelivr defaults. |
| `backgroundFreezeCoordinator.ts` | Mobile background-freeze pause/resume facade over `@engine/storage/lifecycleCoordinator`. |

## Sync

| File | Owns |
| --- | --- |
| `localSyncChannels.ts` | `sync_conflicts` review log, outbox read/replace, cross-tab commit bus and the public sync API. Re-exports the storage core, delta files and folder handles from `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles.ts` | Sync IndexedDB core (`pedigree_sync_v1` open/lock, checkpoint and outbox rows), `device_id`/`logical_counter`, delta payload build/parse, persisted `sync_handles` and the File System Access folder sync. |
| `localSyncFolderHandles/deltaFiles.ts` | Builds and reads the delta files that peers exchange during local sync; moved out of `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles/deviceId.ts` | Creates and remembers this device's local sync id; moved out of `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles/folderHandles.ts` | Picks, saves, loads and checks the remembered local sync folder handle; moved out of `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles/folderSync.ts` | Pushes backups and syncs delta files into the remembered local folder; moved out of `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles/indexedDb.ts` | Opens the sync IndexedDB and saves checkpoints and outbox operations in it; moved out of `localSyncFolderHandles.ts`. |
| `localSyncFolderHandles/syncPassphraseAndCounters.ts` | The encrypted-sync passphrase error and the counters for operations already written to delta files; moved out of `localSyncFolderHandles.ts`. |
| `p2pLanChannel.ts` | LAN WebRTC data channel facade (`@engine/storage/lanWebRtcTransport`) with the `CP-LAN1:` signalling prefix. |
| `cloudAppFolderSync.ts` | Optional cloud app-folder transport with a memory-only OAuth token store. |
| `cloudAppFolderSync/httpHelpers.ts` | Shared HTTP helpers for optional cloud app-folder sync: timeout, response and token checks, paged file listing and uploaded operation ids. |
| `cloudAppFolderSync/transports.ts` | Google Drive AppFolder and OneDrive AppRoot transport builders for optional cloud app-folder sync. |
| `cloudAppFolderSync/runner.ts` | Cloud app-folder sync runner: rolling backups, incremental delta chunks, uploads, quota circuit breaker and the OAuth PKCE callback. |
| `cloudAppFolderSync/shared.ts` | Shared re-exports for cloud app-folder sync: delta bundles, backup names, HTTP classification and persistence helpers. |
| `cloudAppFolderSyncClientState.ts` | Optional cloud sync settings and memory-only OAuth tokens, plus the PKCE sign-in start, split out so the boot hook and store do not pull in the whole transport. |

## Protection, updates and device state

| File | Owns |
| --- | --- |
| `storageProtection.ts` | Persistent-storage requests, quota guardrails, rolling local backups, PWA install state; re-exports the concern modules under `storageProtection/`. |
| `storageProtection/shared.ts` | Guarded localStorage read/write helpers; moved out of `storageProtection.ts`. |
| `storageProtection/fullState.ts` | Full-storage banner markers and write-failure handlers, form-draft quota bridge, iOS missing-bridge warning marker; moved out of `storageProtection.ts`. |
| `storageProtection/platformBridge.ts` | Native platform bridge slot, container info query and captured-ideas backing store seam; moved out of `storageProtection.ts`. |
| `storageProtection/connectivity.ts` | Pause App Updates toggle, connectivity probe, clock skew and connectivity React hooks; moved out of `storageProtection.ts`. |
| `storageProtection/storageStatus.ts` | Persistent-storage request and quota status reads; moved out of `storageProtection.ts`. |
| `storageProtection/rollingBackups.ts` | Rolling IndexedDB backup snapshots: save, list, load, delete and size estimate; moved out of `storageProtection.ts`. |
| `storageProtection/pwaInstall.ts` | iOS and Android browser detection, standalone check and PWA install prompt hook; moved out of `storageProtection.ts`. |
| `storageProbes.ts` | Restricted-browser probes and the lifecycle resource registry (engine-delegated). |
| `storageNamespace.ts` | BASE_URL storage key and OPFS namespace wrapper over `@engine/storage/storageNamespace` (keeps `/` and `/Pedigree/` unprefixed). |
| `pwaUpdateManager.ts` | Manual service-worker update governor (`auto` / `notify` / `pinned`), uncached upgrade gate, single-reload handshake. |
| `pwaUpdateManagerRemote.ts` | Remote update checks for the PWA update manager. |
| `pwaUpdateManagerState.ts` | State helpers for the PWA update manager. |
| `themeColorSync.ts` | Pins the `theme-color` meta to the app’s own light/dark choice by collapsing the pre-script `prefers-color-scheme` copies into one. |
| `displayPrefsStorage.ts` | Saves and applies text-size and Barn Sunlight high-contrast choices on this device and keeps other open tabs in step; storage keys are scoped for factory wipe and all access is guarded. |
| `deviceCapabilityDetector.ts` | Hardware/feature signal collection and per-device dismissal state. |
| `bootLog.ts` | The boot and crash record: one entry per opening (rows found, seconds, outcome) and one per notice or crash, in a 20-entry localStorage ring written before the database opens. |
| `crashLogger.ts` | Uncaught-error capture, global handlers, and diagnostic event logging. |
| `crashLogStore.ts` | Diagnostic ring buffer, IndexedDB log store, retention pruning, memory sampling, and async error toasts. |
| `crashLogStore/asyncToasts.ts` | Async error toast queue, timers, deduplication and subscribers; moved out of `crashLogStore.ts`. |
| `crashLogStore/config.ts` | Stored diagnostic config read and support-email normalization; moved out of `crashLogStore.ts`. |
| `crashLogStore/eventBus.ts` | In-memory debug ring and diagnostic-log subscribers; moved out of `crashLogStore.ts`. |
| `crashLogStore/idbLogHistory.ts` | IndexedDB open, persist, retention prune, read, clear and quota-loss fallback; moved out of `crashLogStore.ts`. |
| `crashLogStore/lifecycle.ts` | Diagnostics summary, route tracking, config updates and session heartbeat; moved out of `crashLogStore.ts`. |
| `crashLogStore/memory.ts` | Memory and storage sampling, memory-like error detection and pressure log policy; moved out of `crashLogStore.ts`. |
| `crashLogStore/ringBuffer.ts` | Console-noise filter, stored-entry normalization, synchronous localStorage ring and emergency session trace; moved out of `crashLogStore.ts`. |
| `crashLogStore/sanitize.ts` | Log-string sanitization shared by toasts, the ring buffer and the emergency trace; moved out of `crashLogStore.ts`. |
| `crashLogStore/selfReport.ts` | Last-resort writer for the crash log store's own storage failures; moved out of `crashLogStore.ts`. |
| `crashLogStore/shared.ts` | Shared diagnostic types, constants, session identity and current route; moved out of `crashLogStore.ts`. |
| `reminderScheduler.ts` | Persisted reminder opt-in (`pedigree.reminders.v1`), OS notification permission mapping, snoozes, the delivered-key watermark and delivery of the due batch. |
| `vetDocsFolder.ts` | Read-only File System Access folder pointer plus external-backup reminder state. |
| `weatherForecast.ts` | Opt-in, offline-safe, keyless forecast client with a bounded timeout. |
| `writeAccounting.ts` | The running total of bytes the database wrote since a reset, fed by the adapter's one persistence seam and read by the Storage Stress page for its per-run figure. |
| `browserCachePurge.ts` | Clears this deployment's stale PWA caches, unregisters its service worker and drops the fallback snapshot copy without touching the herd database; shared by the maintenance port and the SQLite adapter. |

## Media and capture

| File | Owns |
| --- | --- |
| `webImageOptimizer.ts` | Photo compression and thumbnail generation. |
| `imageMetadataStrip.ts` | Pure byte-level strippers for JPEG and WebP images: drop EXIF/GPS/XMP metadata and appended bytes without re-encoding, and return `null` when the container cannot be parsed so the caller falls back to a re-encoded image. |
| `photoHydration.ts` | Bounded LRU full-resolution photo cache; snapshot state keeps thumbnails only. |
| `pedigreeOcrScanner.ts` | Offline paper-pedigree OCR and scanned-PDF pipeline. |
| `feedTagOcr.ts` | Pre-compression feed-tag/receipt OCR capture. |
| `readAloud.ts` | Thin wrapper around the device's own speech engine: reads visible text aloud, makes no network call, writes nothing and does nothing when the host has no speech engine. |

## Ideas and passphrases

| File | Owns |
| --- | --- |
| `capturedIdeasStore.ts` | Offline-first suggestions-backlog persistence: dedicated IndexedDB database, OPFS `/ideas` mirror, `localStorage` fallback, quota recovery and a 500-entry cap. |
| `passphraseCrypto.ts` | PBKDF2-SHA256 + AES-256-GCM passphrase envelopes for encrypted exports, delegating the primitives to `@engine/primitives/crypto` with clock-skew-aware UTC timestamps. |

## Rules

- **One schema.** Native wrappers execute the same `sqliteSchema.ts`; a browser-only column breaks
  them silently.
- **Short transactions.** IndexedDB transactions stay atomic and `readonly` where possible; migrations
  are version-gated with `try/catch` and a pre-reset dump.
- **Close handles, revoke URLs.** OPFS handles go in `try/finally`; every temporary object URL is
  revoked after use.
- **Quota failures are recoverable.** Catch `QuotaExceededError`, purge `/tmp` and non-essential
  caches, then retry once.
- **Never trust browser storage on iOS.** `WKWebView` evicts IndexedDB and `localStorage` after 7 days
  under ITP; persistence routes through `@engine/storage/nativeBridgeStorageAdapter`.

## Verification

```bash
npm test -- src/storage/__tests__   # adapters, retention, quota recovery, restore paths
npm run verify:layers               # no import from components/hooks into storage
npm run verify:chunks               # after a build; catches circular chunk imports
```

`src/storage/__tests__/` covers the adapter round-trips, OPFS retention, encrypted export framing and
destructive-restore behavior; a change to the SQLite split should add or update a test there.

## Merged modules


| File | Owns |
| --- | --- |
| `src/storage/webSqliteEntityWritesBody.ts` | Entity-write entry module; re-exports `WebSqliteEntityWritesBody` from the records sibling. |
| `src/storage/webSqliteAdapter/webSqliteEntityWritesBodyBase.ts` | Shared entity-write helpers and the first half of the save/delete methods for the web SQLite adapter, split from `webSqliteEntityWritesBody.ts`. |
| `src/storage/webSqliteAdapter/webSqliteEntityWritesBodyRecords.ts` | The remaining save/delete entity methods (processing, contact, reservation, wool, mileage, journal and judge records), split from `webSqliteEntityWritesBody.ts`; inherits the shared helpers from the base sibling. |
