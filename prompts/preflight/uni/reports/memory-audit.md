# Memory Audit | 2026-12-25T07:30:00Z | freebuff | scorecard-job4-sweep-2026-12-25 @ 8565af041

## Verdict
OK (flagged=0 unresolved=0)

## Inventory
[INFO]
- `src/storage/webSqliteAdapter.ts:1199-1330` — closed old WARN: `replaceSnapshotLocked` no longer runs `SELECT id, data_url FROM animal_photos` or builds `existingPhotoDataUrls`; it clones the db, deletes stale photo ids in-transaction, and relies on per-id `upsertAnimalPhotoRow` reads to keep a matched dehydrated photo's stored full-res `data_url` (fix `866dbae79`; peak is one photo, not the whole table).
- `src/storage/opfsNamespaceAndCanary.ts:819-855,1011-1018` — the cursor-less `readWholeStore` `getAll()` fallback and the non-streamed `JSON.stringify`+`measureUtf8ByteLength`+`sha256HexPure` `stores` fallback remain, but no production caller passes `stores`; both callers pass streamed `storeBatches` or a lightweight `salvagedSnapshot`, and `stores` is only used by tests — keep new callers on the stream path.
- `src/storage/webSqliteAdapter.ts:816,831` and `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts:181,371` — whole-file `db.export()` per save/read is inherent to sql.js (no partial-file mode); the app save path layers no second serialized copy or base64 duplicate on it, and the fallback mirror is dehydrated and preview-capped at `writeFallbackMirror`.
- `src/storage/photoHydration.ts:144-189,190-250` + `src/storage/storageProtection.ts:335-337` + `src/storage/webSqliteAdapter.ts` photo readers — total tier-capped snapshot previews are enforced on boot, inspection and mirror paths (`capSnapshotThumbnails` / `stripPhotoDataUrlsFromSnapshot`); `sqliteSnapshotReaders.ts:193-203` blanks `data_url`/`tag_photo_data_url` and guards all 3 preview columns; `verify:memory` runs the seeded 400-photo sql.js adapter suite (exit 0 this run).
- listeners/timers (non-test `src/` + engine): prior counts 110 `addEventListener` vs 85 `removeEventListener`, 8 `setInterval` vs 8 `clearInterval`, 134 `setTimeout` vs 107 `clearTimeout`; unpaired listeners are documented once-per-install/popup/probe paths (`crashLogger.ts` behind `handlersInstalled`; `pwaUpdateManager.ts`; `storageProtection.ts`; `breederShowcase.ts` popup HTML; `src/sw.ts` worker lifecycle; `engine/storage/browserProbes.ts` `{once:true}` transaction cleanup; `incomingFile.tsx`; `simulatedFaults.ts` injected stop button); effect-owned pairs balance, observers disconnect, no unpaired effect-owned timer found.
- object URLs: prior 6 `createObjectURL` vs 13 `revokeObjectURL`; every creation path revokes on success/error/unmount, including `AnimalPhotoGallery` (`MAX_DECODED_GALLERY_PHOTOS = 3`, release on eviction/unmount) and the engine `platformBridge`/native bridge download paths.
- `public/`: OCR assets excluded from precache by `vite.config.ts` (`globIgnores: ocr/**`, 5 MiB per-file cap) and served by the `cacheFirst('ocr-engine', true)` route at `src/sw.ts`; `sqlite-wasm/**`, screenshots and splash are also excluded.
- Kotlin static: 4 `postDelayed` sites in 2 files vs 9 `removeCallbacks`; both owners tear down (`DeveloperPanelDialog` clears its handler on dismiss, `BackNavigationBridge.destroy()`/`clearPendingTimeout`), and `addJavascriptInterface` is rejected by design.
BUDGET: photo-cache T1=6/2MiB T2=10/4MiB T3=16/8MiB T4=24/16MiB T5=24/16MiB | thumbnail cap 48 KiB, snapshot total T1=384KiB T2=768KiB T3=1536KiB T4=3072KiB T5=6144KiB | mirror dehydrate all tiers, rebuild T1=60s T2=60s T3=30s T4=15s T5=15s | boot 1213 KiB / largest chunk 372 KiB / precache 4661 KiB (from verify:memory, exit 0 this run)
SCOPE: 731 non-test `src/` TS/TSX files + 186 `packages/engine/src` files + public + android-wrapper + scripts/config scanned this run (static census at 8565af041, with 46 Phase-A scope files changed since 10e732051) | largest `src/domain/humanAttentionRegister.ts` 2605 | shared helpers checked: capSnapshotThumbnails, stripPhotoDataUrlsFromSnapshot, dehydrateMirrorPhotos, persistToDiskLocked, replaceSnapshotLocked, replaceSnapshotRows, StreamingZipWriter.ad, pushJsonGeneratorToZipDeflate, dumpRawRecordsToOpfsRecoveryBackup, readObjectStoreInBatches, writeFallbackMirror, saveRollingSnapshotBackup, writeDatabaseBytes | recovery paths checked: migration-failure rescue dump, IndexedDB rescue dump, pre-upgrade snapshot, SQLite boot load, importRawSqliteBytes, replaceSnapshot restore/merge/health-repair, rolling mirror, fallback mirror
ENGINE: engine source lives in `packages/engine` (git submodule `c169fd1`, `v0.1.0-alpha.5`; app consumes `@askkim/offline-pwa-engine@0.1.0-alpha.5`, Vite aliases `@engine`/`@features` into `node_modules/@askkim/offline-pwa-engine/src`); scanned alongside `src/`, while a keeper's phone still carries only the app bundle/precache counted in BUDGET.
COMMANDS: `npm run verify:memory` exit 0 (policy assertions + seeded 400-photo snapshot adapter tests); `npm run verify:layers` exit 0 (831 non-test files, 0 cycles); PII/path scan on `src public scripts docs` exit 0 with only synthetic placeholders found.

## Unresolved
None.

## Files Changed
`prompts/preflight/uni/reports/memory-audit.md` — report-only; no source or prompt-rule changed. `_triage.md` line added by the sweep.

NO HEAP WAS MEASURED: this is a code-path audit plus `verify:memory` static policy assertions and its seeded 400-photo adapter test, not a device profile; `verify:memory` and the landing checks are not device measurements.

SEVERITY: crit=0 high=0 med=0 low=0 info=8
