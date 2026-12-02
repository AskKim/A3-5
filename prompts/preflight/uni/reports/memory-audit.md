# Memory Audit | 2026-12-02T05:15:00Z | Buffy (Codebuff)

Scope: `src/` (1,175 non-test files; 282 test files read only as call-site evidence), `public/` (30 files), `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser, profiler or heap measurement; every line below is a code-path argument. Re-measured rather than carried forward: the 2026-11-30 report measured 369 files, and since then the screen/domain splits (IMP-435..439), `photoHydration.ts`, `ocrEngineAssets.ts`, `sqliteIdbPersistence.ts` and the OPFS export canary have landed. Pattern pairs counted this run: createObjectURL/revokeObjectURL 22/35, addEventListener/removeEventListener 89/56, setInterval/clearInterval 11/4, ResizeObserver+disconnect 1/1, postDelayed/removeCallbacks 5/8.

[CRIT]
- None.

[WARN]
- None. Every previous WARN stays resolved, and the new modules were judged on their own:
  - Photo hydration: `src/storage/photoHydration.ts:81-105,142,186,230` — the new module batches each table at 12 ids (4 on a constrained canvas tier) and keeps only the `cachedById` maps for ids it was asked for, so the peak is the requested set, not the table.
  - Serialize-then-hash: `src/domain/backupVault.ts:320-400` unchanged — streamed hash plus chunked re-emit, written by `src/storage/opfsStorage.ts:1366-1393` through `openOpfsFileChunkWriter` + `createSha256Stream`.
  - Support bundle: `zipSync` (`src/domain/supportBundle.ts:399`) still reached off-thread through `buildSupportBundleZipOffThread`.
  - Export canary (new): `src/storage/opfsStorage.ts:1112-1160` — the probe is `buildExportCanaryProbe` (`src/domain/backupVault.ts`), 12 animals plus counts, never the snapshot; the `JSON.stringify(probe)` is a few KiB and the write is text.

[INFO]
- `public/ocr/tesseract-core-simd-lstm.wasm.js` 3,812 KiB + `public/ocr/eng.traineddata.gz` 2,884 KiB (public/ is 7,540 KiB total, up from 544) — the OCR engine, deliberately outside the precache (`vite.config.ts:581-590`) and served by the `ocr-engine` CacheFirst route (`src/sw.ts:214-223`), so install size is unchanged and the 6.7 MB lands in CacheStorage (disk) on first scan, not on the heap.
- `src/storage/opfsStorage.ts:1462-1468` — recovery-dump fallback still stringifies the whole dump, then holds that string plus its UTF-8 copy for `sha256HexPure`; reached only when the IndexedDB shim has no `openCursor`. Unchanged from the last audit: a fallback, not the main path.
- `src/storage/weatherForecast.ts:139-141,186-190,318-323` — 6 s `AbortController` timer is cleared in a `finally` on both the geocode and forecast paths; the localStorage cache holds one 7-day bundle keyed by rounded coordinates.
- `src/storage/offThreadWorkerClient.ts:69,158,218,232` — `pendingJobs` deletes each job on settle/error and is `clear()`ed when the worker is torn down.
- `src/utils/useVirtualWindow.ts:150-257` — the only ResizeObserver in production code, with `disconnect()` in the effect cleanup; `MutationObserver` is now named only in registry prose (IMP-052 replaced it with `subscribeOpenDialogCount`).
- `src/domain/syncAndExports/thermalCageCard.ts:203` — `speciesCache` is function-local and bounded by the species list, released with the call; no module-level cache exists in `src/components`, `src/domain` or `src/app` outside the registry.
- `src/storage/localSyncChannels.ts:448` and `src/storage/capturedIdeasStore.ts:155` — the two `getAll()` reads left in storage are the outbox trim (capped at `MAX_SYNC_OUTBOX_OPERATIONS` 5,000, delete-only) and the ideas store (capped at 500).
- `src/storage/webSqliteAdapter.ts:1091,1395` — `SELECT *` is either batched through `queryObjectBatchesFromDb` or bounded by an `id IN (…)` list; `src/storage/sqliteSnapshotReaders.ts:156-292` is the documented boot design.
- `src/features/backup-vault/portableVault.ts:59-85` and `src/engine/storage/resilientStorageAdapter.ts:53-67,167-196` — the portable-bundle triple-copy shapes are unchanged and still unreachable from any screen.
- `src/hooks/useWorkspaceStore.ts:396-398` — the 5 s heap watchdog above 80% of `jsHeapSizeLimit` is still in place, as is the lightweight-photo boot snapshot the known-intentional list records.
- `android-wrapper/**/*.kt` — 5 `postDelayed` against 8 `removeCallbacks`/`removeCallbacksAndMessages`; every post has teardown and `addJavascriptInterface` is still rejected.

PASS: 22 `createObjectURL` against 35 `revokeObjectURL` (every production site pairs, including the new `PedigreeOcrScannerPanel` and `HealthReferencePanel`); 11 `setInterval` against 4 `clearInterval`, and each surviving interval is the once-per-session crash-logger pair (cleared at `crashLogger.ts:1175,1179`) or an effect-owned timer with its cleanup (`DiagnosticsAndSupportPanel:290`, `useWorkspaceStore:403`); no `structuredClone` of a snapshot anywhere in production code; captures are clamped by `MAX_IMAGE_PIXEL_DIMENSION`/`MAX_IMAGE_TOTAL_PIXELS` with `releaseCanvas`; `webImageOptimizer` writes no data-URL into state; `src/sw.ts` retains no state (`FormData.getAll` only); tesseract.js stays dynamically imported inside terminated workers.

SCOPE: 1,175 src files + 13 Kotlin + 30 public files scanned | largest hand-written `src/components/SpeciesDashboardScreen.tsx` 4,073 (largest generated `src/domain/improvements/registry-part-*.ts`, excluded by rule) | shared helpers checked: buildExportCanaryProbe, runOpfsExportCanary, writeChunksToOpfsDir, openOpfsFileChunkWriter, createSha256Stream, sha256HexPure, createVaultBackupJsonStream, iterateJsonTextChunks, buildSupportBundleZipOffThread, queryObjectBatchesFromDb, photoHydration batch readers, zipSync call sites (10 non-test), unzipSync call sites (3 non-test) | recovery paths checked: IndexedDB rescue dump, SQLite migration rescue, pre-upgrade snapshot, boot load (`idbGet<Uint8Array>` → `new SQL.Database`), import/verify, export zip, vault write, archive offload, support bundle, offline export canary
