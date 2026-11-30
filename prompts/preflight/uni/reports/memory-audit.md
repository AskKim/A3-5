# Memory Audit | 2026-11-30T19:57:27Z | Buffy (Codebuff)

Scope: `src/` (369 non-test files), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser, profiler or heap measurement; every line below is a code-path argument. Rerun after IMP-343 (bounded photo hydration + streamed vault write), so the three WARNs of the 16:36Z report are judged again rather than copied forward.

[CRIT]
- None.

[WARN]
- None. The three previous WARNs are resolved, not merely excused:
  - Photo hydration: `src/storage/webSqliteAdapter.ts:1130-1168`, `:1196-1240`, `:1283-1325` — the three batch readers require ids and read 200 ids per `WHERE id IN (…)` statement; the id-less `SELECT … FROM <table>` branches are gone, so a call can no longer hold a whole photo table in one map.
  - Serialize-then-hash: `src/domain/backupVault.ts:320-400` — `createVaultBackupJsonStream` hashes the snapshot with `sha256HexTextStream` and re-emits it through `iterateJsonTextChunks`, and `src/storage/opfsStorage.ts:620-660` writes those chunks through `writeChunksToOpfsDir` (quota purge-and-retry), so no pretty-printed envelope string exists. The archived-cohort bundle splices its checksum into the serialized payload (`backupVault.ts:866-878`) instead of stringifying the cohort twice.
  - Support bundle: `zipSync` at `src/domain/supportBundle.ts:390` is now reached through `buildSupportBundleZipOffThread` (`src/storage/offThreadWorkerClient.ts:451-466`) from `CrashErrorBoundary`; `archiveAndImport.worker.ts:256` owns the build, and the main-thread fallback runs only when no worker starts and yields a frame first.

[INFO]
- `src/features/backup-vault/portableVault.ts:59-85` — `bundleCanonical` + pretty `jsonText` + `bytes` hold three copies of a bundle that can carry base64 entries; only reachable via `exportPedigreePortableVault`, which no screen calls today (would be a WARN if wired).
- `src/engine/storage/resilientStorageAdapter.ts:53-67,167-196` — the portable bundle builds the canonical entries string twice (FNV-1a then SHA-256) beside the entries array; same unreachable-today caveat.
- `src/domain/snapshotChecksum.ts:38-65` — restore verification canonicalises (deep copy) and stringifies the row set; `VOLATILE_KEYS` strips every photo payload, so the peak is records, once per restore.
- `src/domain/backupVault.ts:662,761,1113,1233` — verify paths hash a JSON string they already hold with `sha256HexPure` (one transient UTF-8 copy); they do not stringify the payload a second time.
- `src/storage/opfsStorage.ts:1468` — recovery-dump fallback stringifies the whole dump, reached only when the IndexedDB shim has no `openCursor`.
- `src/storage/localSyncChannels.ts:448` — outbox trim still reads the store to pick victims, capped by `MAX_SYNC_OUTBOX_OPERATIONS` (5,000) and delete-only.
- `src/storage/sqliteSnapshotReaders.ts:156-273` — one `SELECT *` per table for the full snapshot is the documented boot design, bounded by lightweight photos plus `useVirtualWindow` and the 5 s heap watchdog.
- `src/domain/exporters/registry.ts:709` — CSV zip (four text entries) built in memory on export; no photos, no store rows.
- `src/domain/backupVault.ts:550,953` — vault and archive zips are `zipSync` output held until written; the vault write runs from idle maintenance and the archive build hydrates only the selected animals' photos.
- `src/hooks/workspaceStore/speciesSelectors.ts:47-111` — module memo bounded at `MAX_CACHE_ENTRIES` (64) with oldest-first eviction and a clear on every restore; `src/storage/crashLogger.ts:147-148` bounds its signature map at 32.
- `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/pwaUpdateManager.ts`, `src/domain/breederShowcase.ts` — once-per-install listeners unchanged and still deliberate.
- `android-wrapper/**/*.kt` — 4 `postDelayed` against 9 `removeCallbacks`; every scheduled post has teardown, `addJavascriptInterface` still rejected.

PASS: 7 `createObjectURL` against 15 `revokeObjectURL`; one observer with one `disconnect()`; every inspected timer keeps its id in a ref or an effect cleanup (`FeedLedgerScreen`, `DiagnosticsAndSupportPanel`, `ExternalImporterPanel`, `AnimalPhotoGallery`, `useWorkspaceShellEffects` 5 s banner, `useWorkspaceStore` feed-purge 2.5 s, `useIdleMaintenance`, `useStartupHydration`); `public/` is 544 KiB with no asset over 300 KiB; `src/sw.ts` retains no state (`FormData.getAll` only); tesseract.js stays dynamically imported inside terminated workers.

SCOPE: 369 src files + 13 Kotlin scanned | largest src/domain/improvements/registry-part-05.ts 11466 (generated), largest hand-written src/components/SpeciesDashboardScreen.tsx 4835 | shared helpers checked: dumpIndexedDbDatabaseToOpfs, dumpRawRecordsToOpfsRecoveryBackup (both callers), queryObjectBatchesFromDb, saveOpfsVaultBackup, createVaultBackupJsonStream, iterateJsonTextChunks, sha256HexTextStream, writeChunksToOpfsDir, openOpfsFileChunkWriter, createSha256Stream, buildSupportBundleZipOffThread, exportPortableStorageBundle, zipSync call sites (10) | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import/verify, export zip, vault write, archive offload, support bundle
