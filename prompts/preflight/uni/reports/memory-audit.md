# Memory Audit | 2026-11-30T16:01:33Z | Buffy (Codebuff)

Scope: `src/` (335 non-test files), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser or profiler. Tier 1: pattern counts plus caller enumeration for every shared dump/backup/hash helper; windows read only where a pair looked unpaired.

[CRIT]
- `src/storage/webSqliteAdapter.ts:754-769` — the SQLite migration-failure rescue runs `queryObjects('SELECT * FROM animals')` and `SELECT * FROM species_profiles`, so every row of both tables is materialised, then sanitised, then stringified — the same peak-allocation class as the IndexedDB rescue CRIT, on the primary engine, and missed the first run because nobody asked who else calls the dump helper (stream the two queries in 200-row batches into `storeBatches`, which now exists).

[WARN]
- `src/storage/webSqliteAdapter.ts:1134` — without a `photoIds` filter, photo hydration runs `SELECT id, data_url, thumbnail_data_url FROM animal_photos` and keeps every full data URL in one `Map`; peak is the whole photo table, not a page (pass ids, or hydrate in chunks and cap the retained set).
- `src/storage/localSyncChannels.ts:575` — outbox read with `getAll()`: peak scales with how long the device was offline (cursor + per-pass batch cap).
- `src/storage/localSyncChannels.ts:643` — conflicts read with `getAll()` and trimmed to `maxEntries` only afterwards, so the cap never applies to the peak (the `openCursor('prev')` + delete-past-cap pattern from `crashLogger.ts:806` is the fix).
- `src/storage/localSyncChannels.ts:679` — the conflict review list is an unbounded `getAll()` into a caller-held array (page it, or cap at the review window).
- `src/domain/backupVault.ts:323,673,866` — serialize-then-hash: `JSON.stringify(snapshot)` then `sha256HexPure` over the string, sometimes with a byte-length pass too, holds two or three full copies of a photo-bearing snapshot (write through `openOpfsFileChunkWriter` and feed `createSha256Stream`, as the rescue dump now does).
- `src/domain/supportBundle.ts:390` — `zipSync` builds the whole support bundle in memory on the calling thread; `backupArchive`/`portableVault` go through the archive worker, this path does not (confirm the caller is the worker, or stream it).
- `src/components/FeedLedgerScreen.tsx:717`, `src/components/ImportExportHubScreen.tsx:2745` — 2.2 s "copied" toast `setTimeout` with no `clearTimeout` on unmount, so a fast navigation leaves a timer holding the entry id and its closure (keep the id in a ref, clear it in effect cleanup).

[INFO]
- `src/storage/opfsStorage.ts:1270` — the shim-only `getAll()` fallback added with IMP-312: never reached when `openCursor` exists, which every supported browser has.
- `src/storage/opfsStorage.ts:1372` — the streamed rescue dump accumulates byte size and SHA-256 per chunk; no full-payload string is ever built.
- `src/storage/crashLogger.ts:806` — cursor walk with delete-as-you-go; the correct bounded shape, unchanged.
- `src/storage/capturedIdeasStore.ts:155` — bounded by `MAX_CAPTURED_IDEAS_COUNT` (500).
- `src/storage/pedigreeOcrScanner.ts`, `feedTagOcr.ts` — tesseract.js dynamically imported inside a terminated worker.
- `src/hooks/useWorkspaceStore.ts:353-2031` — full-snapshot hydration is the documented design, bounded by lightweight photos, `useVirtualWindow` and the 5 s heap watchdog; the 1,678-line span is a structure finding, filed by the spaghetti audit.
- `android-wrapper/**/*.kt` — every `postDelayed` has a matching `removeCallbacks` (DeveloperPanelDialog 3/6, BackNavigationBridge 1/1, PrintBridge/FileAndExportBridge 0/1); `addJavascriptInterface` rejected by design.

PASS: no leaked object URLs (6 `createObjectURL` vs 11 `revokeObjectURL`), no observer leaks, `src/sw.ts` has no retained state, `public/` adds nothing new, and sql.js loading the whole SQLite file at boot is inherent to that library — no extra whole-file copy was found on top of it.

SCOPE: 335 src files + 13 Kotlin scanned | largest src/domain/improvements/registry-part-05.ts 11468 (generated), largest hand-written src/components/SpeciesDashboardScreen.tsx 4836 | shared helpers checked: dumpIndexedDbDatabaseToOpfs, dumpRawRecordsToOpfsRecoveryBackup (both callers), saveOpfsVaultBackup, sha256HexPure, writeFileToOpfsDir, openOpfsFileChunkWriter, createSha256Stream | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import parse, export zip, backup write
