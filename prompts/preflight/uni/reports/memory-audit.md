# Memory Audit | 2026-12-02T19:09:00Z | Buffy (Codebuff)

Confirmation run on the landed `origin/main` tip after the behavioural pass over the snapshot previews: `verify:memory` no longer trusts a substring in the adapter, it seeds a real sql.js database with a 400-photo herd and reads it through the boot, inspection and mirror paths at every tier. Every number below is a code-path argument or a gate reading — no heap was measured.

## Verdict
FLAG (flagged=1 unresolved=2)

## Inventory
[CRIT]
- None.

[WARN]
- `src/storage/webSqliteAdapter.ts:721-800` — OPEN (deferred) — `persistToDiskLocked` still calls `this.db.export()` for every save, allocating a whole-database image per write; one export per save, no stacked copies. Mitigation: inherent to sql.js; removal deferred to `handoff-v4-engine-extraction.yaml` M3 (OPFS VFS, incremental page writes). Re-open if a save path exports more than once.

[INFO]
- `src/storage/photoHydration.ts:34-215` — FIXED (was: one preview per photo with no total). `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS` (48 KiB) bounds a single preview and refuses to promote a full-resolution `dataUrl`; `capSnapshotThumbnails` bounds the **total** across animal photos, feed tags and ledger receipts to the tier's `snapshotThumbnailBudgetChars` (384 KiB → 6 MiB of base64), water-filling the budget so one large herd cannot starve receipts. `stripPhotoDataUrlsFromSnapshot` and `hydrateSnapshotWithPhotoDataUrls` both apply it.
- `src/engine/primitives/deviceCapabilityProfile.ts:93-192` — CLEARED — the budget is decided in exactly one place: the five tier policies plus `getSnapshotThumbnailBudgetCharsForTier`; nothing else hard-codes a total, and `DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS` is the tier-1 policy, so a caller that cannot name a tier under-retains instead of leaking.
- `src/storage/webSqliteAdapter.ts:815-830,895-915,1244-1268` — FIXED: the boot load (`loadSnapshotUnlocked`), the pre-import inspection (`inspectRawSqliteBytes`) and the rolling-mirror capture all cap at the detected tier; the per-instance budget cache and its duplicate fallback were removed, leaving one resolver.
- `src/storage/__tests__/snapshotPreviewCapAdapter.test.ts` — FIXED (new): seeds 400 animal photos (~8 KiB previews) plus a feed tag and a ledger receipt through the real writers, then asserts per tier that the boot snapshot is inside budget **and** non-zero, that tier 5 keeps all 402 previews, that `inspectRawSqliteBytes` is capped while a full read still sees every row, and that the mirror writer stores a capped copy without mutating the caller's snapshot. Verified to bite: bypassing the adapter budget or the mirror strip fails it.
- `src/storage/sqliteSnapshotReaders.ts:173-238` — FIXED: the lightweight read promoted full-resolution `data_url` into `thumbnail_data_url` unchecked; each of the three CASEs now guards on `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS` and returns an empty preview otherwise.
- `scripts/verify-memory-budget.ts` — FIXED — the gate keeps the policy, 400-photo, zero-budget and SQL-guard assertions and now **runs** that adapter suite instead of matching adapter substrings; the bootstrap preflight claim that a grep proves a cap is retired.
- `src/storage/localSyncChannels.ts:431-460` — OPEN (out of scope, not the cap) — outbox trim victims come from `store.getAll()`, peak = full outbox, bounded by `MAX_SYNC_OUTBOX_OPERATIONS` (5,000); the `openCursor` walk `loadAllSyncOperationsFromIdb` already uses would cap the peak.
- `src/app/ports/incomingFile.tsx:254-270` — KNOWN-INTENTIONAL — one `serviceWorker` message listener behind `shareIntakeObserverInstalled`, once per session. Known-intentional.
- `src/engine/storage/browserProbes.ts:263-269` — KNOWN-INTENTIONAL — three transaction listeners registered `{ once: true }`; they self-remove.
- `src/storage/opfsStorage.ts:1271-1310,1468` — KNOWN-INTENTIONAL — `getAll()`/whole-dump fallbacks reachable only through a shim with no `openCursor`.
- `src/domain/snapshotChecksum.ts:23-65` — CLEARED — restore verification canonicalises once, with every photo payload stripped by `VOLATILE_KEYS`.
- `src/hooks/workspaceStore/speciesSelectors.ts:12-111` — CLEARED — module memo bounded at 64 entries with oldest-first eviction and a clear on restore.
- `public/` — CLEARED — 7,884 KiB; 6,852 KiB is the lazily served OCR engine, kept out of the precache and served from its own `CacheFirst` route.

STATUS: 14 findings — fixed=5, cleared=4, known-intentional=3, open=2 (deferred: the per-save `db.export()` peak; out of scope: the sync-outbox `getAll()` peak). Every bullet above names its status.

PASS: 13 `createObjectURL` against 21 `revokeObjectURL`; 4 `setInterval` against 4 `clearInterval`; the only constructed observer is `useVirtualWindow`'s and it disconnects; the only unremoved listeners are once-per-install ones plus `{ once: true }`; `src/sw.ts` retains no state.

Honest limits: no heap, device or WebView measurement was taken (the budgets are code-path arguments plus a gate), and a dropped preview is not rehydrated into a list row — the herd list shows initials until that photo is opened.

## Unresolved
| Finding | Why it stays open | Where it is owned |
| `webSqliteAdapter.ts:721-800` per-save `db.export()` | inherent to sql.js; one export per save, no stacked copies | `handoff-v4-engine-extraction.yaml` M3 (OPFS VFS, incremental page writes) |
| `localSyncChannels.ts:431-460` outbox `getAll()` peak | bounded at 5,000 operations; outside the preview-cap scope | none scheduled |

## Files Changed
- `prompts/preflight/uni/reports/memory-audit.md`
- `prompts/preflight/uni/reports/_triage.md`

BUDGET: photo-cache T1=6/2MiB T2=10/4MiB T3=16/8MiB T4=24/16MiB T5=24/16MiB | thumbnail cap 48 KiB, snapshot total T1=384KiB T2=768KiB T3=1536KiB T4=3072KiB T5=6144KiB | mirror dehydrate T1-T5 rebuild T1=60s T2=60s T3=30s T4=15s T5=15s | boot 1277 KiB / largest chunk 370 KiB / precache 5448 KiB (from `verify:memory`, landed tip).
SCOPE: 1,371 non-test `src/` files + 13 Kotlin files + `public/` + `src/sw.ts` + `vite.config.ts` + `index.html` + `scripts/chunk-budget.json` scanned | largest hand-written `src/components/SpeciesDashboardScreen.tsx` 3,071, `src/domain/models.ts` 3,551 next | shared helpers checked: `stripPhotoDataUrlsFromSnapshot`, `capSnapshotThumbnails`, `measureSnapshotThumbnailChars`, `getSnapshotThumbnailBudgetCharsForTier`, `compactSnapshotThumbnail`, `hydrateSnapshotWithPhotoDataUrls`, `persistToDiskLocked`, `saveRollingSnapshotBackup`, `inspectRawSqliteBytes`, `dumpIndexedDbDatabaseToOpfs`, `queryObjectBatchesFromDb`, `zipSync` call sites | recovery paths checked: boot load, pre-import inspection, rolling mirror, IndexedDB rescue, migration rescue, pre-upgrade snapshot, export zip, vault write, support bundle.
SEVERITY: crit=0 high=0 med=1 low=0 info=13
