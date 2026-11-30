# Memory Audit | 2026-11-30T16:36:42Z | Buffy (Codebuff)

Scope: `src/` (341 non-test files), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Static only — no dev server, browser or profiler. Rerun of the 16:01Z scan, taken over the tree after the SQLite rescue fix, so the report states what is left rather than what was already repaired.

[CRIT]
- None. `src/storage/webSqliteAdapter.ts:790-812` now hands the rescue `storeBatches: this.streamSalvageStoreBatches()`, which yields `animals` and `species_profiles` through `queryObjectBatchesFromDb` in 200-row batches; both `SELECT *` calls that materialised the tables are gone, and the snapshot preference is unchanged.

[WARN]
- `src/storage/webSqliteAdapter.ts:1146` — without a `photoIds` filter, photo hydration still runs `SELECT id, data_url, thumbnail_data_url FROM animal_photos` and keeps every full data URL in one `Map`; peak is the whole photo table, not a page (pass ids, or hydrate in chunks and cap the retained set).
- `src/domain/backupVault.ts:322-323,671-674,864-867` — serialize-then-hash: `JSON.stringify(snapshot)` then `sha256HexPure` over the string, sometimes with a byte-length pass too, holds two or three full copies of a photo-bearing snapshot (write through `openOpfsFileChunkWriter` and feed `createSha256Stream`, as the rescue dump now does).
- `src/domain/supportBundle.ts:390` — `zipSync` builds the whole support bundle in memory on the calling thread; `backupArchive`/`portableVault` go through the archive worker, this path does not (confirm the caller is the worker, or stream it).

[INFO]
- `src/storage/localSyncChannels.ts:448` — the outbox trim still reads the store to choose its victims, but it is bounded by `MAX_SYNC_OUTBOX_OPERATIONS` (5,000) and only deletes operations a delta file already carried; the read side is bounded by the same ceiling.
- `src/storage/localSyncChannels.ts:577,650,690` — outbox read, conflict trim and conflict review list are cursor walks now: the outbox builds only the array its caller needs, the trim holds keys and timestamps instead of payloads, and the review list keeps the newest 200 while it is built.
- `src/storage/opfsStorage.ts:1270` — the shim-only `getAll()` fallback added with IMP-312: never reached when `openCursor` exists, which every supported browser has.
- `src/storage/crashLogger.ts:806` — cursor walk with delete-as-you-go; the correct bounded shape, unchanged.
- `src/storage/capturedIdeasStore.ts:155` — bounded by `MAX_CAPTURED_IDEAS_COUNT` (500).
- `src/components/FeedLedgerScreen.tsx:270` — the 2.2 s "copied" toast keeps its timer in a ref and clears it on unmount and on re-copy; the `ImportExportHubScreen.tsx:2745` timer is a 60 ms `scrollIntoView`, holds only a DOM id lookup that no-ops after unmount.
- `src/storage/pedigreeOcrScanner.ts`, `feedTagOcr.ts` — tesseract.js dynamically imported inside a terminated worker.
- `src/hooks/useWorkspaceStore.ts:353-2031` — full-snapshot hydration is the documented design, bounded by lightweight photos, `useVirtualWindow` and the 5 s heap watchdog; the 1,678-line span is a structure finding, filed by the spaghetti audit.
- `android-wrapper/**/*.kt` — every `postDelayed` has a matching `removeCallbacks` (DeveloperPanelDialog 3/6, BackNavigationBridge 1/1, PrintBridge/FileAndExportBridge 0/1); `addJavascriptInterface` rejected by design.

PASS: no leaked object URLs (6 `createObjectURL` vs 11 `revokeObjectURL`), no observer leaks, `src/sw.ts` has no retained state, `public/` adds nothing new, no new unbounded read was introduced by this round of fixes, and sql.js loading the whole SQLite file at boot is inherent to that library — no extra whole-file copy was found on top of it.

SCOPE: 341 src files + 13 Kotlin scanned | largest src/domain/improvements/registry-part-05.ts 11466 (generated), largest hand-written src/components/SpeciesDashboardScreen.tsx 4836 | shared helpers checked: dumpIndexedDbDatabaseToOpfs, dumpRawRecordsToOpfsRecoveryBackup (both callers), queryObjectBatchesFromDb, saveOpfsVaultBackup, sha256HexPure, writeFileToOpfsDir, openOpfsFileChunkWriter, createSha256Stream | recovery paths checked: IndexedDB rescue, SQLite migration rescue, pre-upgrade snapshot, boot load, import parse, export zip, backup write
