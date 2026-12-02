# Memory Audit | 2026-12-02T17:12:00Z | Buffy (Codebuff)

Rerun on the repaired tree, with the upgraded prompt (rules 8–10, `vite.config.ts` and the chunk budget in scope, WARN flags). Every line below is a code-path argument or a gate reading — no heap was measured.

[CRIT]
- None.

[WARN]
- `src/storage/webSqliteAdapter.ts:962-1060` — `persistToDiskLocked` still calls `this.db.export()` for every entity save (`saveEntity`/`saveEntitiesBatch`/deletes), allocating a whole-database image per write. The mirror cadence is now tier-scaled and the intermediate copies are gone, but the export itself is inherent to sql.js. Mitigation: no stacked copies on the path and one export per save; full removal is deferred to `handoff-v4-engine-extraction.yaml` M3 (OPFS VFS, incremental page writes). Re-open if a save path exports more than once.

[INFO]
- `src/storage/photoHydration.ts:42-70` — FIXED: `compactSnapshotThumbnail` keeps a preview only at or under 48 KiB and refuses to promote a full-resolution `dataUrl` into `thumbnailDataUrl`; the on-demand loaders fill the rest.
- `src/engine/primitives/deviceCapabilityProfile.ts:96-160` — FIXED: every tier now dehydrates its rolling mirror, and `rollingMirrorIntervalMs` is 60s/60s/30s/15s/15s, so a low-RAM device no longer re-materialises the whole database every 15s after a save.
- `scripts/verify-memory-budget.ts` — NEW: the policies above, the lightweight SQLite readers and the boot/largest-chunk/precache ceilings are asserted by `npm run verify:memory` (in `verify:gates` and CI), so this audit's claims can fail a build instead of reading as prose.
- `src/storage/localSyncChannels.ts:448-490` — outbox trim victims are chosen with `store.getAll()`, peak = full outbox, bounded by `MAX_SYNC_OUTBOX_OPERATIONS` (5,000). The `openCursor` walk `loadAllSyncOperationsFromIdb` already uses would cap the peak too.
- `public/` is 7,884 KiB; 6,852 KiB of that is the lazily served OCR engine (`ocr/tesseract-core-simd-lstm.wasm.js` 3,899 KiB + `ocr/eng.traineddata.gz` 2,953 KiB), kept out of the precache by `vite.config.ts` `globIgnores` and served from the `ocr-engine` `CacheFirst` route.
- `src/app/ports/incomingFile.tsx:238` — one `serviceWorker` `message` listener behind `shareIntakeObserverInstalled`, once per session, outside React. Known-intentional; no teardown owed.
- `src/engine/storage/browserProbes.ts:249-253` — three transaction listeners registered `{ once: true }`; they self-remove.
- `src/storage/opfsStorage.ts:1271-1310,1468` — the `getAll()` / whole-dump fallbacks are reachable only through a shim with no `openCursor`, so they cannot run beside the batched rescue path.
- `src/domain/snapshotChecksum.ts:38-65` — restore verification canonicalises the row set once with every photo payload stripped by `VOLATILE_KEYS`.
- `src/domain/backupVault.ts:550,953` and `src/domain/exporters/registry.ts:709` — vault/archive zips are `zipSync` output held until written (idle maintenance, selected animals only); the CSV zip holds four text entries. No store rows or photos are duplicated.
- `src/features/backup-vault/portableVault.ts:59-85`, `src/engine/storage/resilientStorageAdapter.ts:53-67` — canonical string plus bytes for a bundle that can carry base64; only reachable via `exportPortableStorageBundle`, which no screen calls.
- `src/hooks/workspaceStore/speciesSelectors.ts:47-111` — module memo bounded at 64 entries with oldest-first eviction and a clear on restore.
- `android-wrapper/**/*.kt` — 4 `postDelayed` against 10 `removeCallbacks`; every scheduled post has teardown and `addJavascriptInterface` is still rejected.

PASS: 13 `createObjectURL` against 21 `revokeObjectURL`; 4 `setInterval` against 4 `clearInterval`; the only constructed observer is `useVirtualWindow`'s `ResizeObserver` and it disconnects; the only listeners without a `removeEventListener` are the once-per-install ones (`crashLogger`, `storageProtection`, `pwaUpdateManager`, `breederShowcase`, `sw.ts`, `incomingFile`) plus the `{ once: true }` transaction pair; the only `public/` assets over 300 KiB are the two deliberately lazy OCR files; `src/sw.ts` retains no state.

BUDGET: photo-cache T1=6/2MiB T2=10/4MiB T3=16/8MiB T4=24/16MiB T5=24/16MiB | thumbnail cap 48 KiB | mirror dehydrate T1-T5 rebuild T1=60s T2=60s T3=30s T4=15s T5=15s | boot 1274 KiB / largest chunk 366 KiB / precache 5442 KiB (from `verify:memory`).

SCOPE: 1,371 non-test `src/` files (generated improvement registry included) + 13 Kotlin files + `public/` + `src/sw.ts` + `vite.config.ts` + `index.html` + `scripts/chunk-budget.json` scanned | largest hand-written `src/components/SpeciesDashboardScreen.tsx` 3,071 (down from 4,073 after the hub extraction), `src/domain/models.ts` 3,551 next | shared helpers checked: `stripPhotoDataUrlsFromSnapshot`, `compactSnapshotThumbnail`, `hydrateSnapshotWithPhotoDataUrls`, `persistToDiskLocked`, `saveRollingSnapshotBackup`, `dumpIndexedDbDatabaseToOpfs`, `dumpRawRecordsToOpfsRecoveryBackup`, `queryObjectBatchesFromDb`, `createVaultBackupJsonStream`, `sha256HexTextStream`, `buildSupportBundleZipOffThread`, `exportPortableStorageBundle`, `zipSync` call sites | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import/verify, export zip, vault write, archive offload, rolling mirror, support bundle.
