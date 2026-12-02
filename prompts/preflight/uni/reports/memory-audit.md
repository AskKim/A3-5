# Memory Audit | 2026-12-02T05:33:00Z | Buffy (Codebuff)

Scope: `src/` 385 hand-written files (the 803 generated registry files under `src/domain/improvements/` excluded), `public/` (39 files), `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser, profiler or heap measurement; every line below is a code-path argument. Rerun on the 2026-12-02 tree, so the 2026-11-30 findings are re-judged rather than copied forward.

[CRIT]
- None.

[WARN]
- None. Every pattern the 2026-11-30 report excused or fixed still holds on this tree: the three bounded photo-hydration readers in `src/storage/webSqliteAdapter.ts` still require ids in `WHERE id IN (…)` batches, `createVaultBackupJsonStream` + `sha256HexTextStream` still stream and hash the vault without a pretty-printed envelope string, and `buildSupportBundleZipOffThread` still owns the support-bundle zip off the main thread.

[INFO]
- `src/storage/localSyncChannels.ts:448-490` — the outbox append reads the whole outbox with `store.getAll()` to pick trim victims, so the peak is the full outbox payload (capped at `MAX_SYNC_OUTBOX_OPERATIONS`, 5,000). Bounded, but the `openCursor` victim walk `loadAllSyncOperationsFromIdb` already uses (IMP-325) would cap the peak too.
- `public/` is 7,534 KiB, and 6,852 KiB of that is the OCR engine: `ocr/tesseract-core-simd-lstm.wasm.js` 3,899 KiB + `ocr/eng.traineddata.gz` 2,953 KiB. Deliberate and guarded twice: `vite.config.ts:588` `globIgnores` holds `ocr/**` out of the precache and `src/sw.ts:246` serves them from a same-origin `CacheFirst('ocr-engine')` route, so no install pays for a feature most visitors never open.
- `src/app/ports/incomingFile.tsx:238` — one `serviceWorker` `message` listener, installed once behind `shareIntakeObserverInstalled` and never removed. Once per session and deliberately outside React, the same shape as `crashLogger.ts`; add it to the known-intentional list rather than "fixing" it.
- `src/engine/storage/browserProbes.ts:249-253` — three transaction listeners registered with `{ once: true }`, so they self-remove; no teardown is owed.
- `src/storage/opfsStorage.ts:1271-1310` — `readWholeStore` is the one-shot `getAll()` fallback reached only when the IndexedDB shim has no `openCursor`, so it cannot run beside the batched rescue path.
- `src/storage/opfsStorage.ts:1468` — recovery-dump fallback still stringifies the whole dump, reachable only through that same cursor-less shim.
- `src/domain/snapshotChecksum.ts:38-65` — restore verification canonicalises and stringifies the row set once, with `VOLATILE_KEYS` stripping every photo payload.
- `src/domain/backupVault.ts:550,953` — vault and archive zips are `zipSync` output held until written; the vault write runs from idle maintenance and the archive build hydrates only the selected animals' photos.
- `src/features/backup-vault/portableVault.ts:59-85` and `src/engine/storage/resilientStorageAdapter.ts:53-67,167-196` — portable-bundle canonical string plus bytes hold two copies of a bundle that can carry base64 entries; only reachable via `exportPortableStorageBundle`, which no screen calls today.
- `src/domain/exporters/registry.ts:709` — CSV zip (four text entries) built in memory on export; no photos, no store rows.
- `src/hooks/workspaceStore/speciesSelectors.ts:47-111` — module memo bounded at `MAX_CACHE_ENTRIES` (64) with oldest-first eviction and a clear on every restore.
- `android-wrapper/**/*.kt` — 4 `postDelayed` against 10 `removeCallbacks`; every scheduled post has teardown and `addJavascriptInterface` is still rejected.

PASS: 7 `createObjectURL` against 15 `revokeObjectURL`; the only constructed observer is `useVirtualWindow`'s `ResizeObserver`, and it disconnects; every `setInterval` site outside generated prose also clears; the only listeners without a `removeEventListener` are the once-per-install ones (`crashLogger`, `storageProtection`, `pwaUpdateManager`, `breederShowcase`, `sw.ts`, `incomingFile`) plus the `{ once: true }` transaction pair; the only `public/` assets over 300 KiB are the two deliberately lazy OCR files; `src/sw.ts` retains no state.

SCOPE: 385 hand-written src + 13 Kotlin files scanned | largest hand-written `src/components/SpeciesDashboardScreen.tsx` 4073 (`src/domain/models.ts` 3509 next) | shared helpers checked: dumpIndexedDbDatabaseToOpfs, dumpRawRecordsToOpfsRecoveryBackup (both callers), queryObjectBatchesFromDb, saveOpfsVaultBackup, createVaultBackupJsonStream, iterateJsonTextChunks, sha256HexTextStream, writeChunksToOpfsDir, openOpfsFileChunkWriter, createSha256Stream, buildSupportBundleZipOffThread, exportPortableStorageBundle, zipSync call sites (18) | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import/verify, export zip, vault write, archive offload, support bundle
