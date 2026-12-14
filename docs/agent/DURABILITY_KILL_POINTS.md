SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Durability kill points

## PART 1 — FOR HUMANS

A keeper must trust the app with real animals. The worst failure is a half write: a save that leaves
some new rows and some old ones, or a record with only some of its fields. This page records the kill
test that looks for that failure, what the reopened app showed at each kill point, and the six
defects it found and fixed on 2026-12-14.

One rule holds for this whole family: **when a save or an import reports failure to the keeper, the
store must hold exactly what it held before. A failure report and a changed store must never both be
true.**

The test writes a small herd. It kills the writer at a chosen moment in a normal save, an import and
a backup export. Then it reopens the app and reads what is there. The answer must be the complete
state before the write or the complete state after it.

## PART 2 — FOR AI / DEVELOPERS

Harness: `src/storage/__tests__/durabilityKillPoints.test.ts` (19 checks; the last one was added by
the full-disk job, 31). Run it with
`npx vitest run src/storage/__tests__/durabilityKillPoints.test.ts`.

The IndexedDB lane is real: `fake-indexeddb` (already a dev dependency; no dependency was added)
backs the real `WebSqliteAdapter` and the real `src/storage/databaseStore.ts`. A kill before commit
makes the one primary-image `put` throw, so the transaction holds no request and stores nothing; the
app's own save-error path runs. A kill after commit is a normal save. Reopen means a new adapter over
the same store: the code a reload runs.

The OPFS lane has no filesystem in Node, so `setOpfsRootResolverForTest` installs a fake `/db` whose
file handle offers only `createSyncAccessHandle`. That is the lane a browser without `createWritable`
gets, and that write truncates the target before it writes.

| Kill point | Moment of the kill | What the reopened app showed | Check that proves it now |
| --- | --- | --- | --- |
| Normal save (an animal edit) | Before the image commits | The complete old herd: 3 rows, the edited row still holds `first local row` | `kill point 1 — … shows the complete old herd when killed before commit` |
| Normal save | After the image commits | The complete new herd: 3 rows, the edited row holds the new name and note | same check, second half |
| Import | Before the imported image commits | The complete old herd: the 3 local rows, 0 incoming rows | `kill point 2 — … shows the complete old herd when killed before the import commits` |
| Import | After the imported image commits | Exactly the 2 imported rows | same check, second half |
| Backup export | Any time during the export | The saved database is byte-identical before and after; the complete old herd reopens | `kill point 3 — … leaves the saved database byte-identical` |
| Import's write fails | After the imported database replaced the keeper's own in memory, before the image commits | The keeper's complete old herd, still, after a later unrelated save | `keeps the keeper’s own herd when a later save follows a refused import` |
| Import's snapshot read throws after its image write landed | At the import's own read of its herd rows | The keeper's complete old herd: the 3 local rows, 0 incoming rows | `kill point 5 — … keeps the keeper’s complete herd when the read after the import’s write throws` |
| A save's read-back cannot be read (IndexedDB lane) | The image is written, then the read that verifies it answers nothing | The complete previous image, in the store and after a reopen | `kill point 6 — … keeps the previous image when the IndexedDB read-back cannot be read` |
| The put-back itself fails, on either lane | The read-back dies, then the old image cannot be written back | The new image stays, and the keeper is told so in plain words with what to do next | `… names the restore stage and the keeper’s next step when the put-back is refused` (OPFS) and the same check on the IndexedDB lane |
| Save on the in-place OPFS lane | 4096 bytes into an 12288-byte image | The complete previous image (8192 bytes), not the torn 4096-byte file | `kill during a save on the in-place OPFS lane — reopens on the previous complete image` |
| Reset after that lane | Explicit reset | No database, so the previous copy cannot come back | `does not bring the old image back after an explicit reset` |

Extra cases, same harness:

| Case | What was asked | What happens | Check |
| --- | --- | --- | --- |
| Save pressed twice quickly | One row | Two writes, one row (`local-2`), final value kept | `keeps one row when Save is pressed twice quickly` |
| A breeding written twice | One row | Two writes of the same id, one litter row | `keeps one breeding row when the same submission is written twice` |
| A backup with one byte cut from the end | Refused, never half imported | Refused before any row is read or written | `a backup file missing one byte — refuses a byte cut from the end` |
| A backup with one byte cut from the middle | Refused, never half imported | Refused at the header check | same check |
| A real herd file cut short, then a later save | Refused, and the old herd kept | Refused at the header check before any state changed; the later save holds the complete old herd | `refuses a real herd file cut short, and a later save still holds the complete old herd` |
| A successful import, then a failing one | The first import's animals survive | The first import's 3 animals, no row of the second | `keeps the first import’s animals when a second import fails part way` |
| An import that fails at that same snapshot read, then an animal added and saved | The keeper's original animals all stay | The 4 rows the keeper owns, no incoming row | `keeps every original animal when the keeper adds one and saves after that failed import` |
| A save's image lands short, with no error from the write | Refused, and the old image kept | The read-back comparison still catches it and the previous image is put back | `still refuses a save whose image lands short, so the comparison is not a blanket` |
| A save's read-back cannot be read (OPFS lane) | The same kill on the other lane | Already safe: the read helper answers "nothing" instead of throwing, and the restore runs | `keeps the previous complete image when the OPFS read-back cannot be read` |
| An animal added when the device is full (job 31) | Every primary-image write refused with the browser's own full-disk error | The save is refused at the write, the three animals reopen and no fourth; with room again, the same animal saves and all four reopen | `the full disk — refuses the save, keeps the complete old herd, and saves the same animal once there is room` |

The breeding screen also locks its submit button (`breedingSubmitLock`, `useAsyncSubmitLock` with a
300 ms cooldown), so a second tap during the write does not reach the store. The check above covers
the store's own retry of the same record.

### DUR-1 — the in-place OPFS write loses the last good image

- **Steps:** open the database on a browser whose OPFS file handle offers only
  `createSyncAccessHandle` (no `createWritable`). Save a herd, then save again and kill the writer
  4096 bytes into the second image. Reopen.
- **What the reopened app showed, before the fix:** `readDatabaseBytes` returned the 4096-byte torn
  file, not the 8192-byte image from the save before. The adapter would then treat a header-valid,
  body-torn file as the database and fall into recovery, whose rolling mirror is written at most
  every 15 s: a state older than the last committed save.
- **Failing check:** `kill during a save on the in-place OPFS lane — reopens on the previous
  complete image`. It fails with the fix removed and passes with the fix in place.
- **Fix, smallest that makes the check pass:**
  `src/engine/storage/opfsStream.ts` — `writeFileToOpfsDir` takes `keepPrevious`; on the sync-handle
  lane it copies the existing target to `<name>.previous` before truncating it. A torn copy is
  harmless, because a reader trusts it only when complete.
  `src/storage/databaseStore.ts` — the save passes `keepPrevious`; the read uses the `.previous`
  image only when the primary fails a header check (magic, page size, page count); the explicit
  reset removes it too.

### DUR-2 — a backup file with its last byte cut off was accepted

- **Steps:** export a 3-animal backup. Remove its last byte. Import the file.
- **What the reopened app showed, before the fix:** the import succeeded. `sql.js` opened the file,
  `PRAGMA integrity_check` answered `ok` and all rows were read, because the missing byte is in the
  unused tail of the last page. The file is damaged, and the app had no way to say so. A byte
  removed from the middle already threw `database disk image is malformed`.
- **Failing check:** `a backup file missing one byte — refuses a byte cut from the end, and a byte
  cut from the middle`. It fails on the end-cut file with the fix removed and passes with the fix in
  place.
- **Fix:** `src/engine/primitives/sanitization.ts` — `validateSqliteFileHeader` also reads the page
  size and page count from the header and refuses a file shorter than `pageSize × pageCount`. A
  count of 0 (an empty database) is not checked; extra trailing bytes are still accepted.

### DUR-3 — a failed import left the imported database in memory, and the next save wrote it
- **Steps:** give a keeper a 3-animal herd. Import a real herd file of 2 different animals whose
  write dies part way (the primary image `put` throws before it commits, as in kill point 2). The
  keeper sees the import fail. Then save an unrelated edit to one of the keeper's own animals, which
  reports success. Reopen.
- **What the reopened app showed, before the fix:** `importRawSqliteBytes` replaced `this.db` with
  the imported database **before** `persistToDiskLocked`, and did not put the old one back when the
  write threw. Reopened rows: `incoming-1`, `incoming-2`, `local-1` — the imported herd plus the
  keeper's edited row, and the keeper's other two animals gone. A successful import followed by a
  failing one showed 5 rows: the first import's 3 and the second import's 2.
- **Why the file alone did not show it:** a real herd file cut short (or with a header page count
  larger than its length) is refused by `validateSqliteFileHeader` **before** `this.db` is touched,
  so that path never leaked. Reading `importRawSqliteBytes` made every failure look alike; only the
  failure of its own write held the imported database.
- **Failing checks:** `keeps the keeper’s own herd when a later save follows a refused import` and
  `keeps the first import’s animals when a second import fails part way`. Both fail with the fix
  removed; the cut-short check passes with or without it, which is what proves the reader was the
  suspect and the write was the defect.
- **Fix, smallest that makes the check pass:** `src/storage/webSqliteAdapter.ts` —
  `importRawSqliteBytes` keeps the previous `db` and `fallbackSnapshot`, and on a failed
  `persistToDiskLocked` puts both back and closes the imported database. The previous database is
  closed only after its replacement's write holds. No later save can commit a store the keeper was
  told did not load, because that store is no longer the instance's database.

### DUR-4 — an import whose write landed and whose snapshot read then threw kept the imported herd

- **Steps:** give a keeper a 3-animal herd. Import a real herd file of 2 different animals over it.
  The import's image write lands, and then its own read of the imported rows throws — modelled in the
  harness by making the first herd `prepare` of that read throw
  (`prototype.prepare` is patched, and the herd statement is the one statement only
  `readSnapshotFromDatabase` prepares; the patch is armed for that import and disarmed after it).
- **What the reopened app showed, before the fix:** `['incoming-1','incoming-2']` — the imported
  herd alone. The keeper's 3 rows were gone, and the keeper had been told the import failed. The
  neighbour case showed `['incoming-1','incoming-2','local-4']`: the imported rows plus the animal
  the keeper added after the failure, with all 3 original animals gone.
- **Why the read was after the write:** `importRawSqliteBytes` replaced `this.db` with the imported
  database, called `persistToDiskLocked` (the image write), closed the previous database, and only
  then read the snapshot it returns. A read that threw therefore left the imported image, which is a
  complete image of the *wrong* herd, as the saved store. DUR-3's fix covered only a throwing write;
  the `catch` around `persistToDiskLocked` did not cover the read.
- **Failing checks:** `keeps the keeper’s complete herd when the read after the import’s write
  throws` and `keeps every original animal when the keeper adds one and saves after that failed
  import`. Both fail with the fix removed and pass with the fix in place; the 11 older checks pass
  throughout.
- **Fix, smallest that makes the check pass:** `src/storage/webSqliteAdapter.ts` —
  `importRawSqliteBytes` reads the imported snapshot **before** it writes the image, and returns that
  snapshot. Only an image this app can read back may become the saved store. The read is inside the
  same `try` as the write, so a read that throws restores the previous database and fallback and
  keeps the imported database closed, exactly as a failed write already did. The previous database is
  closed only after the write holds. The returned snapshot is unchanged, because export does not
  alter the database, so no screen sees a different herd.
- **What the keeper sees:** only on a file whose rows cannot be read. The import is reported as
  failed, and the keeper's herd stays as it was. Before the fix the same file also reported a
  failure, then replaced the herd at the next open — that is the defect, not a behaviour choice.

### DUR-5 — a save reported failure, and the store held the new image

- **Steps:** save a herd, then save again. The image write lands, and the read that verifies it (the
  read-back) answers nothing — modelled in the harness by making the IndexedDB `get` throw once,
  armed on the `put` of the image so a read before the write is not killed.
- **What the reopened app showed, before the fix:** the new image. The save reported failure, the
  keeper was told "Your last saved records are kept", and the store answered the image the save had
  just written — in the session and after a reopen. A failure report and a changed store were both
  true, which is the one thing this family forbids.
- **Why it was open on one lane only:** the read-back cannot throw at this layer. `readOpfsFileBytes`
  and `readIndexedDbCopy` both catch a failed read and answer "nothing", so `areDatabaseBytesEqual`
  compares against `null`, which is never equal. That is what makes the OPFS lane already safe: the
  verify branch put the previous image back before it threw. The IndexedDB branch threw `verify`
  without putting anything back, because it never kept the old copy.
- **Failing check:** `keeps the previous image when the IndexedDB read-back cannot be read`. It fails
  with the fix removed and passes with the fix in place; the 15 other checks pass throughout.
- **Fix, smallest that makes the store and the report agree:** `src/storage/databaseStore.ts` — the
  IndexedDB lane reads the old copy before it writes (as the OPFS lane already does), and a failed
  read-back puts that copy back, or deletes the key when there was none, before it throws
  `DatabaseSaveError`. `stage` becomes `restore` when that put-back itself fails, as on the OPFS lane.
- **Cost:** one extra read of the stored image per save on the IndexedDB lane, which is the fallback
  lane for a browser without OPFS. The OPFS lane already paid the same read.
- **Not a blanket:** the read-back comparison is untouched. A save whose image lands short, with no
  error from the write, is still refused at `verify` and the previous image is put back —
  `still refuses a save whose image lands short, so the comparison is not a blanket`.

### DUR-6 — the put-back itself failed, and the report said the old records were kept

- **Steps:** save a herd, then save again. The read-back dies (the DUR-5 kill), and then the write
  that puts the old image back cannot start: on the OPFS lane `getFileHandle(create)` is refused,
  on the IndexedDB lane the `put` of the old copy is refused.
- **What was there before the fix:** both lanes throw `DatabaseSaveError` with `stage: 'restore'`,
  which is honest about where it stopped, but the keeper-facing sentence was the `verify` one:
  "The save did not hold: 12288 bytes written. **Your last saved records are kept.**" The store held
  the new image, so that sentence was false at the one moment it mattered most.
- **Failing checks:** `names the restore stage and the keeper’s next step when the put-back is
  refused (OPFS)` and the same check on the IndexedDB lane. Both fail with the message change
  removed (the assertion `not.toMatch(/last saved records are kept/)` is what fails) and pass with
  it; the 16 other checks pass throughout. The store assertions pass either way, because no code
  can put the old image back once the store refuses it.
- **What changed:** `src/storage/databaseStore.ts` — a save that stops at `restore` now carries its
  own sentence on both lanes, and nothing else changed: no retry, no second copy, no quarantine
  file, no recovery tool.
- **What the keeper reads, in their words:** "The save did not hold, and the app could not put the
  previous copy back. What is saved now may be the new records, or only part of them. Reopen the app
  and check your herd. If any animal is missing or changed, restore a backup you hold, or import your
  herd file again."
- **What is left open on purpose:** the app says so and stops. It cannot prove which image the store
  holds, so it does not guess, and it does not retry — a retry loop would write to a store that has
  just refused a write.

### Job 31 — the full disk, 2026-12-14

- **Steps:** save three animals. Make every primary-image write fail with the browser's own
  full-disk error, `QuotaExceededError` — the storage engine's quota recovery purges caches and
  retries once, and that retry fails too, which is what a real full disk does. Add a fourth animal.
  Reopen. Then let the writes through and save the same animal again.
- **What the app does:** the save is refused at the write, the reopened app shows the three animals
  and no fourth, and the same animal saves once there is room. The keeper's line comes from
  `src/hooks/useWorkspaceStore.ts`: "Device storage is full while trying to save <the animal>. Open
  Recovery & Backups to download a backup, switch photos to Compact (960px), or free device space."
  That names what happened and three ways out, and it never prints the browser's own `quota` text.
- **What this run found:** no defect. The store already kept the old image and stopped, and the
  keeper's sentence already existed. What was missing was the proof: this run added the first check
  that fills the disk in the save path, and the first check of the quota sentence. The keeper's quota
  branch had no check before — the two branches beside it, a paused write and a full heap, did.
- **Checks:** the harness one above, and
  `says the device is full when an animal cannot be saved, and gives a way out` in
  `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`, which also asserts the unsaved animal
  is not in the herd.
- **What it does not prove:** the OPFS lane is not modelled with a full disk (there is no filesystem
  in Node), so a phone whose operating system refuses the file write is not exercised. A full disk
  during an import or a backup export is not this job.

Proof that each check is the one that guards its fix: with the DUR-1/DUR-2 source edits reverted,
exactly these two checks fail and the six other checks of that run pass; with the edits restored, all
8 pass. DUR-3 was proved
the same way: the two new import checks failed before its fix, passed after it, and the 9 older
checks passed throughout.

### Numbers and the build stamp

- Harness: 18 checks, all pass. With the DUR-6 message change removed (all 18 run): 16 pass, 2 fail
  (the false sentence "Your last saved records are kept" while the store held the new image). With
  the DUR-5 fix removed (the 16 checks of that run): 15 pass, 1 fail (the store held the new image
  after the failed save). With the DUR-1/DUR-2 fixes removed (the 11 checks of that run):
  6 pass, 2 fail. With the DUR-3 fix removed (the 11 checks of that run): 9 pass, 2 fail (reproduced
  before the fix: `['incoming-1','incoming-2','local-1']` and
  `['local-1','local-2','local-3','second-1','second-2']`). With the DUR-4 fix removed (all 13 run):
  11 pass, 2 fail (reproduced before the fix: `['incoming-1','incoming-2']` and
  `['incoming-1','incoming-2','local-4']`).
- Job 31 (2026-12-14): harness 19 checks, all pass; `pauseReportingAndHeapCeiling.test.tsx` 6
  checks, all pass. No app code changed, because the full disk already behaved correctly; the run
  added the proof only.
- Adjacent suites (same run, all 14 files): `databaseStore`, `opfsStream`, `databaseSingleOwner`,
  `webSqliteAdapterResiduals`, `webSqliteAdapterResiduals2`, `webSqliteAdapterRefusals`,
  `webSqliteAdapterEphemeral`, `webSqliteAdapterCollections`, `webSqliteAdapterDarkPaths`,
  `storageOperationParity`, `sqliteWasmStorageAdapterBranches`, `backupFileTransfers`,
  `writeAccounting`, `staleShellRowsSurviveReload` — 162 tests pass.
- `npx tsc --noEmit`: 0 errors. `npm run build`: exit 0.
- Harness images: 8,192 and 12,288 bytes (2 and 3 pages of 4096); the kill lands at 4,096 bytes.
- The read-back cases use the same 8,192 and 12,288-byte images; the short write lands half of
  12,288 bytes.
- Build stamp at the time of this page (local `npm run build`, branch
  `freebuff/3212dabeb8ba0bddd7c4e99e` on base `345f00e8`, entry `BpARB8En`):
  `{"entry":"assets/index-BpARB8En.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-14T06:07:08.203Z","commit":"345f00e8","dev":false}`.
- The DUR-5 build stamp from the previous run (base `4f9794f7`): entry `BLdDFFpN`, built at
  `2026-12-14T05:58:23.431Z`.
- The DUR-4 build stamp from the previous run (base `48a1f2ea`): entry `CpYfleWI`, built at
  `2026-12-14T05:43:25.260Z`.
- The DUR-1 to DUR-3 build stamp on the earlier page (base `2ee1d321`): entry `Bx4GD-9W`, built at
  `2026-12-14T05:19:45.668Z`.
- Earlier build stamp on the DUR-1/DUR-2 page (base `73e3177d`): entry `DqtsGuk9`, built at
  `2026-12-14T05:07:00.209Z`.
- No new dependency, module, field, screen or setting. No passing test was changed.

### What this does not prove

- The kill is modelled in-process. A real power cut, a browser crash and a device write cache are
  not exercised here.
- On the IndexedDB lane the old-or-new result rests on the specification's atomic commit; the harness
  can only kill before commit there.
- No UI changed, so nothing was viewed in a browser. The keeper-facing part is the two error paths:
  a short backup file is refused with "is cut short", and a torn primary falls back to the previous
  complete image with a warning in the diagnostics log.
- DUR-6 is a message, not a repair. In that state the store may hold the new image, part of it, or
  the old one; the app does not claim to know which, and this harness cannot tell either. No
  mechanism exists by design, so nothing here proves the keeper's next step (a reload, a backup, a
  re-import) recovers their herd.
- DUR-5's fix is proved on the two lanes this harness can model. A device whose IndexedDB refuses
  the put-back after a failed verify is not exercised; `stage` names that case as `restore`.
- DUR-4 is proved for an import whose snapshot read throws. The read is now a gate before the
  write, not a step after it, so a store the reader cannot open is never written. A read that throws
  is reached in the harness by making one statement throw; how often a real herd file passes
  `new SQL.Database`, `assertDatabaseNotFromFuture` and `applySchemaMigrations` and still throws in
  the reader (a row value the mapper rejects, or a damaged page in a table the migrations do not
  read) is not measured here.
