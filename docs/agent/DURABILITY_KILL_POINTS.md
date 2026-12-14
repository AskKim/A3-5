SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Durability kill points

## PART 1 — FOR HUMANS

A keeper must trust the app with real animals. The worst failure is a half write: a save that leaves
some new rows and some old ones, or a record with only some of its fields. This page records the kill
test that looks for that failure, what the reopened app showed at each kill point, and the two
defects it found and fixed on 2026-12-14.

The test writes a small herd. It kills the writer at a chosen moment in a normal save, an import and
a backup export. Then it reopens the app and reads what is there. The answer must be the complete
state before the write or the complete state after it.

## PART 2 — FOR AI / DEVELOPERS

Harness: `src/storage/__tests__/durabilityKillPoints.test.ts` (8 checks). Run it with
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
| Save on the in-place OPFS lane | 4096 bytes into an 12288-byte image | The complete previous image (8192 bytes), not the torn 4096-byte file | `kill during a save on the in-place OPFS lane — reopens on the previous complete image` |
| Reset after that lane | Explicit reset | No database, so the previous copy cannot come back | `does not bring the old image back after an explicit reset` |

Extra cases, same harness:

| Case | What was asked | What happens | Check |
| --- | --- | --- | --- |
| Save pressed twice quickly | One row | Two writes, one row (`local-2`), final value kept | `keeps one row when Save is pressed twice quickly` |
| A breeding written twice | One row | Two writes of the same id, one litter row | `keeps one breeding row when the same submission is written twice` |
| A backup with one byte cut from the end | Refused, never half imported | Refused before any row is read or written | `a backup file missing one byte — refuses a byte cut from the end` |
| A backup with one byte cut from the middle | Refused, never half imported | Refused at the header check | same check |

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

Proof that each check is the one that guards its fix: with the three source edits reverted, exactly
these two checks fail and the other six pass; with the edits restored, all 8 pass.

### Numbers and the build stamp

- Harness: 8 checks, all pass. With the fix removed: 6 pass, 2 fail (the two above).
- Adjacent suites (same run): `databaseStore`, `opfsStream`, `databaseSingleOwner`,
  `webSqliteAdapterResiduals`, `webSqliteAdapterRefusals` — 67 tests pass.
- `npx tsc --noEmit`: 0 errors.
- Harness images: 8,192 and 12,288 bytes (2 and 3 pages of 4096); the kill lands at 4,096 bytes.
- Build stamp at the time of this page (local `npm run build`, branch
  `freebuff/a9df622194733cd69602b55a` on base `73e3177d`):
  `{"entry":"assets/index-DqtsGuk9.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-14T05:07:00.209Z","commit":"73e3177d","dev":false}`.
- No new dependency, module, field, screen or setting. No passing test was changed.

### What this does not prove

- The kill is modelled in-process. A real power cut, a browser crash and a device write cache are
  not exercised here.
- On the IndexedDB lane the old-or-new result rests on the specification's atomic commit; the harness
  can only kill before commit there.
- No UI changed, so nothing was viewed in a browser. The keeper-facing part is the two error paths:
  a short backup file is refused with "is cut short", and a torn primary falls back to the previous
  complete image with a warning in the diagnostics log.
