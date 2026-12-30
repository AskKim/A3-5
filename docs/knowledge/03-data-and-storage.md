## 03 — Data, storage and recovery

Persistence is the heart of this app: it is a real SQLite database, kept on the device, with no server
to fall back on. Every design choice here is about surviving a browser that clears storage, a phone
that runs out of memory, a user who restores an old backup, or two devices that edit the same animal.

### PART 1 — FOR HUMANS

**Your database is a real file.** The app runs SQLite (the same format used by many desktop programs)
inside the page and keeps the resulting `.sqlite` file in the browser's storage. You can export that
file and open it with other tools; you can import one back. That is the "no lock-in" promise.

**Three layers of safety ("two is one, one is none").** First, the browser is asked for persistent storage, and the app warns when
a browser may evict data. Second, a vault keeps rolling copies of the database in the browser's own
file system (or the Android app's private folder), so a bad restore can be undone. Third, you can make
a backup file at any time — Complete Archive (ZIP), readable JSON, encrypted archive, or raw SQLite — and
the app gently nudges you when online to keep an off-device copy (email or Drive). All three core
export formats stay available so a fallback always exists.

**What happens if the browser wipes everything.** On the next launch the app sees an empty database
where it expected one, says so in plain English (no storage jargon), and offers recovery: restore from a
vault copy, import a backup file, or start clean with sample data, with a direct link to Settings
self-rescue tools if automatic recovery fails.

**Lossless imports.** Bringing records in from spreadsheets or other apps preserves extra unmapped
columns on each animal record and holds unattached rows safely rather than discarding them; collisions
always ask the user (never silently overwrite), and a dual safety net (manual backup prompt + automatic
internal snapshot) runs before import.

**Two devices.** Files remain the primary, always-available path. On top of that, the app can sync over
your local network (two devices on the same Wi-Fi, no server) or through a cloud folder you already own.
Conflicts are shown to you rather than silently overwritten, and a clock that is wrong on one device
does not let an old edit win.

**The backup reminder compares content, not the clock.** Each export stamps a fingerprint of the
records it carried (`backupStatus.ts`, `computeBackupContentFingerprint`). The banner appears only
when the current records hash differently, so a save that changed nothing, or a clock tick in the
same minute, stays quiet; any changed field, new photo or deleted record always changes the hash. A
backup stored before the field existed still falls back to the updatedAt plus 60-second grace rule.

**Photos.** Full-size photos are not held in the app's memory all the time: the database keeps a
thumbnail, and the full image is loaded only when opened. Photos that belong to sold or deceased
animals can be packed into an archive file and offloaded, keeping the records but freeing the device.

### PART 2 — FOR AI / DEVELOPERS

**Schema.** `src/storage/sqliteSchema.ts` is the single DDL, shared 1:1 with the Android, Apple and
desktop containers. Change the schema there or not at all: a browser-only column silently breaks the
native shells. The current schema version is 6 (`public/version.json`), with
`minDirectUpgradeSchema: 4`; a schema delta of 2 or more routes through the upgrade gate's
pre-upgrade backup path.

<!-- KB:GENERATED:SCHEMA -->

0 tables are created by `PEDIGREE_SQLITE_SCHEMA` in `src/storage/sqliteSchema.ts`. The same DDL runs in the browser (sql.js), Android SQLite and the Apple/desktop native containers, so a column added here is a cross-platform migration.

| Table | What it holds |
| --- | --- |

<!-- /KB:GENERATED:SCHEMA -->

**The adapter.** `webSqliteAdapter.ts` is the primary store. It loads `sql.js`, runs
`PEDIGREE_SQLITE_SCHEMA`, keeps the database in WASM memory, and persists the exported bytes. The
adapter is split by concern so each part is testable: `sqliteIdbPersistence.ts` (image persistence,
quota recovery, cache cleanup), `sqliteRowMappers.ts` (row → domain, numeric/enum sanitising),
`sqliteRowWriters.ts` (domain → row upserts), `sqliteMutationHelpers.ts` (transaction envelope, batch
write and multi-row delete shapes), `sqliteSnapshotReaders.ts` (read every table back into a snapshot)
and `storageAdapter.ts` (the `StorageAdapter` contract the UI consumes). `applySchemaMigrations` and
`readSqliteUserVersion` are exported for diagnostics and the upgrade gate.

**Persistence routing.** The adapter takes an optional `backingStore: IStorageAdapter`. In a browser
that is IndexedDB; inside a native shell the composition root passes the bridge-delegated adapter, so
the database image lands in native SQLite instead of WebKit storage. This is the fix for iOS: WebKit
purges IndexedDB and `localStorage` after seven unvisited days under ITP, so a registry living only in
WebKit storage is not durable. The requirement and the full eviction list are in
`docs/agent/rules/IOS_STORAGE_ROUTING.md`; the routing decision is made once, in `pedigreeAppWiring.ts`, and
is described in `docs/WIRING_GUIDE.md` § 2.

**OPFS and workers.** `opfsStorage.ts` owns OPFS detection and the `/tmp`, `/backups` and `/cold`
namespaces plus vault snapshots; `opfsTempStream.ts` is the worker-safe scratchpad and chunk streamer;
`archiveAndImport.worker.ts` does ZIP compression/extraction, large external parsing and support-bundle
packaging off the main thread, with `offThreadWorkerClient.ts` as the client and a main-thread fallback.
`capturedIdeasStore.ts` keeps the suggestions backlog in a dedicated IndexedDB database with an OPFS
`/ideas` mirror, a `localStorage` fallback, quota recovery and a 500-entry cap. Two lazy doors keep the
boot bundle small: `sampleSeedSnapshot.ts` is the only path to the sample-herd builder, used by an
explicit sample reset, and `imageOptimizationSpec.ts` in the domain holds the quality presets the
optimizer reads.

**Quota and eviction.** A `QuotaExceededError` is recoverable: purge `/tmp` and non-essential caches,
retry once, then surface an actionable message. `storageProtection.ts` requests persistent storage,
tracks install state, probes connectivity and keeps rolling local backups; `storageProbes.ts` checks
what the browser really allows before the app relies on it. `verify:memory` ratchets the photo-cache
budgets, mirror frequency and startup payload so a weaker tier never holds more than a stronger one.

**Snapshot and restore.** Every table is read back into a `WorkspaceSnapshot`; the store hydrates from
that snapshot and writes through mutation controllers. Backups are built as:

| Backup path | Module | What it produces |
| --- | --- | --- |
| Readable JSON | `syncAndExports.ts` | A versioned `.json` backup (schema v6; imports v3/v4/v5) with deterministic ids and ISO-8601 `updatedAt`. |
| Photo ZIP | `archiveAndImport.worker.ts` + `syncAndExports` | Records plus full-resolution photos, compressed off-thread. |
| Raw database | `webSqliteAdapter` | The literal `.sqlite` file for other tools or another device. |
| Portable vault | `@features/backup-vault` `portableVault.ts` | A framed archive with a SHA-256 payload digest, verified before restore. |
| Encrypted | `encryptedExport.ts` + `passphraseCrypto.ts` | PBKDF2-SHA256 + AES-256-GCM container, with clock-skew-aware UTC timestamps. |
| Pre-upgrade | `backupVault.ts` / `upgradeGate.ts` | A `_schemaVersion`-stamped safety copy taken before a migration. |

`archiveInspector.ts` is a dry-run before restore: it reports species and record conflicts without
writing. Every destructive restore goes through one orchestrator, `restoreOrchestrator.ts`, in one
order (decision record `docs/decisions/0001-destructive-restore.md`), because a half-applied restore
that fails midway is the worst outcome in the product. The Android shell additionally rotates five
verified snapshots in `filesDir/pedigree-vault/`.

**Sync.** `localSyncChannels.ts` defines `device_id`, a monotonic `logical_counter`, `sync_outbox`,
`sync_conflicts` and the delta transport. Records carry a monotonic `_rev` plus a clock-skew-adjusted
timestamp; `compareSameEntitySyncOperations` decides last-writer-wins per field rather than per record,
and a genuine collision is written to the conflict log for review (`syncConflictSlice.tsx`) instead of
being dropped. `syncOutbox.ts`, `syncConflictExpiry.ts` and `syncRetention.ts` bound the outbox and the
log. Transports: file-based deltas, LAN WebRTC (`p2pLanChannel.ts` over
`@engine/storage/lanWebRtcTransport`, signalling prefix `CP-LAN1:`), and an optional cloud app folder
(`cloudAppFolderSync.ts`) with a memory-only OAuth token store and a 403/507 quota circuit breaker.
None of them is required; the app is fully usable with all three off.

**Photos.** `webImageOptimizer.ts` compresses and generates thumbnails; `photoHydration.ts` is a
bounded LRU of full-resolution images; `photoMaintenance.ts` audits orphans and footprint. The snapshot
carries thumbnails only — `verify:memory` fails a full-resolution payload promoted into the thumbnail
slot. `ImageCompressionNotice` tells the user what a quality choice costs in storage before they commit.

**Background and lifecycle.** `backgroundFreezeCoordinator.ts` pauses work when a phone backgrounds the
app and resumes safely (over `@engine/storage/lifecycleCoordinator`); `crossTabSync.ts` keeps multiple
tabs from writing over each other; `pwaUpdateManager.ts` governs updates (`auto` / `notify` / `pinned`)
with an uncached gate check and a single reload; `crashLogger.ts` keeps the diagnostic ring and support
bundle; `reminderScheduler.ts` persists opt-in, permission mapping, snoozes and a delivered-key
watermark.

**Data invariants.**

- One schema for every platform; migrations are version-gated, atomic, and preceded by a dump.
- Pure calendar dates are `YYYY-MM-DD`; offsets use `Date.UTC(y, m, d + offset)` — never local-time
  arithmetic, never `new Date('YYYY-MM-DD')` comparisons across zones.
- Ids are UUID v4; `updatedAt` is ISO-8601 UTC; a record's `_rev` only increases.
- Short, atomic transactions; OPFS handles in `try/finally`; every temporary object URL revoked.
- A restore never runs in place: inspect, back up, then restore through the one orchestrator.
- Preserve Complete Archive (ZIP), JSON, and SQLite export/restore paths (`BACKUP_RECOVERY_SPEC.md`); never drop a fallback format for UI simplification.
- Lossless imports (`LOSSLESS_IMPORTS_SPEC.md`): persist unmapped per-animal columns on the animal record and hold unattached rows; never bundle optional raw import files inside workspace backup snapshots; never silently overwrite on collision (surface conflicts + support two-animal merge); trigger an automatic internal safety snapshot before applying an import batch.
- Cull & archive lifecycle (`BARN_UX_SPEC.md`): preserve soft-cull (`sell` → sold) vs. terminal-cull (`butcher` → processed) semantics, and ensure OPFS cold-stored ancestors remain resolvable for descendant pedigree trees.
- Never assume browser storage is durable. On iOS, route through the native bridge.
