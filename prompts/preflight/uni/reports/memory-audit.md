# Memory Audit | 2026-12-03T05:12:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 114da462

## Verdict
PASS

## Inventory
[INFO] `src/storage/opfsStorage.ts:1220` — rescue-dump base64 encoding is per-field capped by `MAX_RAW_DUMP_BINARY_BYTES` (16 MiB) and only runs on VersionError/migration-failure rescue (cap is the guard; no change)
[INFO] `src/storage/webSqliteAdapter.ts:747,761,1240` — whole-file `db.export()` per save and per rescue read is inherent to sql.js (no partial-file mode); no second serialised copy or base64 duplicate was found layered on it (none needed)
[INFO] listeners/timers: 99 `addEventListener` vs 63 `removeEventListener`, 13 `setInterval` vs 4 `clearInterval`; every imbalanced file is a documented one-install-per-session case (`crashLogger.ts` 6/0 and its two interval ids cleared at `:1165`/`:1169`, `storageProtection.ts` 8/6, `pwaUpdateManager.ts` 6/2, `breederShowcase.ts` 5/0 generated popup, `src/sw.ts` 3/0, `browserProbes.ts` 4/0, `app/ports/incomingFile.tsx` 1/0) — no unpaired effect-owned listener or uncancelled timer found
[INFO] object URLs: 29 `createObjectURL` vs 36 `revokeObjectURL` — revokes exceed creates; no unfreed URL path found
[INFO] snapshot preview cap is enforced on every reader, not only in the helper: `capSnapshotThumbnails` (`src/storage/photoHydration.ts:144`), `stripPhotoDataUrlsFromSnapshot` (`:190`) applied at `src/storage/storageProtection.ts:343` and `src/storage/webSqliteAdapter.ts:823` with `policy.snapshotThumbnailBudgetChars`; `verify:memory` runs `src/storage/__tests__/snapshotPreviewCapAdapter.test.ts` (3/3 green, seeded 400-photo sql.js database)
BUDGET: photo-cache T1=6/2MiB T2=10/4MiB T3=16/8MiB T4=24/16MiB T5=24/16MiB | thumbnail cap 48 KiB, snapshot total T1=384KiB T2=768KiB T3=1536KiB T4=3072KiB T5=6144KiB | mirror dehydrate all tiers, rebuild T1=60s T2=60s T3=30s T4=15s T5=15s | boot 1285 KiB / largest chunk 368 KiB / precache 5478 KiB (from verify:memory, exit 0)
SCOPE: 2206 files scanned under `src/` (240 .tsx, 1691 .ts) | largest src/components/SettingsAndSyncScreen.tsx 2907 | shared helpers checked: capSnapshotThumbnails, stripPhotoDataUrlsFromSnapshot, dehydrateMirrorPhotos, persistToDiskLocked, dumpRawRecordsToOpfsRecoveryBackup | recovery paths checked: migration-failure rescue dump, pre-upgrade snapshot, SQLite boot load, importRawSqliteBytes

## Unresolved
None.

## Files Changed
`prompts/preflight/uni/reports/memory-audit.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0

No heap was measured: this is a code-path argument plus `verify:memory`'s static policy check and its seeded 400-photo adapter test, not a device profile.
