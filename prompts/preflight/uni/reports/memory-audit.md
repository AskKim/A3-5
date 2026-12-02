# Memory Audit | 2026-12-02T17:04:15Z | freebuff (sweep)

## Verdict

PASS

## Inventory

Scope: 423 hand-written `src/` files (the generated registry ledgers excluded), `public/` (7,884 KiB,
39 files), `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser,
profiler or heap measurement; every line below is a code-path argument. Re-run on `b935c9c0`, so the
earlier findings are re-judged rather than copied forward.

[CRIT]
- None.

[WARN]
- None.

[INFO]
- `src/storage/localSyncChannels.ts:448-490` — the outbox append reads the whole outbox with `store.getAll()` to pick trim victims, so the peak is the full outbox payload (capped at `MAX_SYNC_OUTBOX_OPERATIONS`, 5,000). Bounded, but the `openCursor` victim walk `loadAllSyncOperationsFromIdb` already uses (IMP-325) would cap the peak too.
- `public/` is 7,884 KiB; 6,812 KiB is the OCR engine (`tesseract-core-simd-lstm.wasm.js` 3,812 KiB + `eng.traineddata.gz` 2,884 KiB + `worker.min.js` 112 KiB), held out of the precache by `vite.config.ts` `globIgnores` and served from a `CacheFirst('ocr-engine')` route (`src/sw.ts:246`). The other 350 KiB added since the 05:33 run is the two install-prompt screenshots (`screenshots/app-narrow.png` 216 KiB, `app-wide.png` 136 KiB) — required by the manifest, worth a WebP conversion, not a leak.
- `src/app/ports/incomingFile.tsx:238` — one `serviceWorker` `message` listener, installed once behind `shareIntakeObserverInstalled` and never removed. Once per session and deliberately outside React, the same shape as `crashLogger.ts`; add it to the known-intentional list rather than "fixing" it.
- `src/engine/storage/browserProbes.ts:249-253` — three transaction listeners registered with `{ once: true }`, so they self-remove; no teardown is owed.
- `src/storage/opfsStorage.ts:1271-1310,1468` — `readWholeStore` and the recovery-dump stringify are the one-shot `getAll()` fallbacks reached only when the IndexedDB shim has no `openCursor`, so neither can run beside the batched rescue path.
- `src/domain/snapshotChecksum.ts:38-65` — restore verification canonicalises and stringifies the row set once, with `VOLATILE_KEYS` stripping every photo payload. `src/domain/backupVault.ts:550,953` — vault and archive zips are `zipSync` output held until written; the vault write runs from idle maintenance and the archive hydrates only the selected animals' photos.
- `src/features/backup-vault/portableVault.ts:59-85` and `src/engine/storage/resilientStorageAdapter.ts:53-67,167-196` — a portable bundle is canonicalised into a string beside its bytes; only reachable via `exportPortableStorageBundle`, which no screen calls today. `src/domain/exporters/registry.ts:709` — the CSV zip is four text entries built in memory.
- `src/hooks/workspaceStore/speciesSelectors.ts:47-111` — module memo bounded at `MAX_CACHE_ENTRIES` (64) with oldest-first eviction and a clear on every restore. `android-wrapper/**/*.kt` — 4 `postDelayed` against 10 `removeCallbacks`; every scheduled post has teardown and `addJavascriptInterface` is still rejected.

PASS: 29 `createObjectURL` occurrences against 36 `revokeObjectURL` in `src/` (this run's grep, tests included); the only constructed observer is `useVirtualWindow`'s `ResizeObserver`, and it disconnects; all 4 `setInterval` sites clear; 71 `addEventListener` against 49 `removeEventListener` leaves the once-per-install listeners (`crashLogger`, `storageProtection`, `pwaUpdateManager`, `breederShowcase`, `sw.ts`, `incomingFile`) plus the `{ once: true }` transaction pair unpaired by design; no `public/` asset over 300 KiB exists outside the two lazy OCR files; `src/sw.ts` retains no state.

SCOPE: 423 hand-written src + 39 public + 13 Kotlin files scanned | largest hand-written `src/components/HerdScreen.tsx` 3,135 | shared helpers checked: dumpIndexedDbDatabaseToOpfs, dumpRawRecordsToOpfsRecoveryBackup (both callers), queryObjectBatchesFromDb, saveOpfsVaultBackup, createVaultBackupJsonStream, iterateJsonTextChunks, sha256HexTextStream, writeChunksToOpfsDir, openOpfsFileChunkWriter, createSha256Stream, buildSupportBundleZipOffThread, exportPortableStorageBundle, zipSync call sites (18) | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import/verify, export zip, vault write, archive offload, support bundle

## Unresolved

None. The INFO rows are bounded, deliberate shapes with the guard named; none needs a fix before a tag.

## Files Changed

None — report-only sweep (this report only).

SEVERITY: crit=0 high=0 med=0 low=0 info=8
