SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage Stress Detonate: what the synthetic set really is and what it proves

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

### The short answer

Detonate writes 23,501 real SQLite rows, and it writes a real 107 MiB database file. But the
"photos" are not real photos: every one is a 4-character base64 pattern (`RgxARgxA…`) repeated for
almost the whole 65,536 characters, with just the last 16 characters naming the row. On a storage
engine that compresses (Chromium IndexedDB over LevelDB/Snappy) 32 MiB of that pattern takes 84 KiB.
On the OPFS lane it stays 107 MiB, because OPFS stores the text uncompressed. The "189 MiB" figure
was a padded estimate, not a measurement, and Clear's "1.4 MB" (or "0 B" on desktop) is a before/after
reading of the browser's whole-site estimate, not space the rows returned: deleting rows does not
shrink the SQLite file.

So Detonate is sound as a row-count and write-path test. It is not a test of 189 MB or 70 MB of real
image data, and Clear does not hand that disk space back to the browser. This page records the code
reading, a measured desktop Chromium run, the four hypotheses, the verdict, and the small fixes that
make the data real and the words honest.

### How the measurement was taken

- **Browser:** headless Chromium 159.0.8154.6 (`playwright` 1.65.2), Linux x86_64, desktop context
  at 1280x900, fresh profile per run, no service worker.
- **Build:** dev preview build (`GITHUB_REPOSITORY=AskKim/A3-5`, `DEV_PAGES_REPO=AskKim/A3-5`),
  base `/A3-5/`, Admin switched on, served from `dist/` by `scripts/browser-harness.ts`'s
  `serveDist`. Tip before the fix: `c3eaee64c` plus this chat's changes.
- **Path:** Settings → Admin → Storage Stress → Detonate → Yes, write Detonate, then Clear the
  marked rows → Yes, remove 23,501 rows.
- **Readings:** `navigator.storage.estimate()`, the OPFS `/db/pedigree_master.sqlite` file size and
  other OPFS directories, IndexedDB database contents, localStorage, the page text, and the row
  count. Three Detonate runs on the unfixed generator finished in 11.2 s, 18.2 s and 5.0 s wall
  (the 5.0 s run was after the photo fix; same 23,501 rows and same file size).

### The four numbers, side by side

| Reading | Before Detonate | After Detonate | After Clear |
| --- | --- | --- | --- |
| `navigator.storage.estimate().usage` (whole origin) | 0.59 MiB (619,142 B) | 108.76 MiB (114,040,306 B) | 108.84 MiB (114,130,418 B) on the unfixed run; 108.12 MiB on the fixed run (648 KiB down) |
| Actual stored file: OPFS `/db/pedigree_master.sqlite` | 0.31 MiB (323,584 B) | 107.21 MiB (112,414,720 B) | 107.21 MiB (112,414,720 B), unchanged |
| Rows written / removed | 0 | 23,501 written | 23,501 removed; `Rows Clear will remove now: 0` |
| Bytes written by this run (includes rewrites) | 0 | 121 MiB | n/a |
| Clear freed-space figure shown by the page | n/a | n/a | `Removed 23,501 rows and 0 B in 6.0 s` (first run; estimate rose 90 KiB because a rolling backup ran during Clear). Fixed build: `648 KiB down in the browser estimate` |

The other IndexedDB data present after Detonate was two small copies the app keeps itself: the
rolling backup snapshot and the JSON fallback mirror (`pedigree_local_db`, `sqlite_files` 2 rows,
about 34 MiB of logical UTF-16 text each by our walk; Chromium's estimate reports their compressed
size, not that logical figure). The rolling snapshot count moved from 1 to 2 during the first
Clear, which is why the whole-site estimate went up 90 KiB instead of down.

### Answers to the four hypotheses

1. **Compressible or deduplicated synthetic data — true for the content, not the cause of the
   phone's 1.4 MB on the OPFS lane.** The photo body in `src/domain/storageStress.ts` was built by
   `cursor = (cursor * 31 + 17) % 64` over a 64-character alphabet. That is a repeating cycle of
   length 4: every photo's `dataUrl` starts `STRESS000000000000RgxARgxARgxA…`. The first 65,520 of
   65,536 characters were identical for all 1,500 photos; only the last 16 characters carried the
   row number. The 2,048-character thumbnail came from the same generator (its head carries the row
   number, then the same repeating pattern). There is no canvas and no solid-colour image: it is a
   deterministic text pattern. A 32 MiB IndexedDB probe of that pattern added 86,016 B to the
   browser estimate (Snappy collapsed it to 0.26%); 32 MiB of true `crypto.getRandomValues` bytes
   added 33,677,312 B (32.12 MiB). On the desktop OPFS lane the file is not compressed and was
   112,414,720 B, so on Kim's Galaxy A16 Chrome (OPFS lane) the 1.4 MB freed was not collapse by
   compression. The synthetic bytes are still not real image data, and on an IndexedDB lane they
   would shrink to almost nothing.
2. **`navigator.storage.estimate()` lags compaction — false as the cause.** The estimate was
   108.76 MiB right after the run, against a 107.21 MiB file, and stayed the same 15 s later. The
   freed figure was ~0 because the file did not shrink: OPFS `/db/pedigree_master.sqlite` was
   112,414,720 B before Clear and 112,414,720 B after Clear, in both the first and second runs.
   SQLite deletes rows into free pages inside the same file; it does not truncate the image without
   a repack. Clear's number is `usageAfter - usageBefore` from the whole-origin estimate, so it can
   be flat, small, or rise when another origin write (such as the background rolling snapshot) lands
   during Clear. Kim's 1.4 MB is that noise, not the set's 107 MiB returned.
3. **The first `1` row or the local backup overlaps the run — the first `1` is a different record;
   the labelled backup does not overlap, but a background rolling backup can.** `writeStressRun`
   calls `saveSpeciesProfile`, then reports `step(1)`, then writes 20,000 animals (20,001), 2,000
   breedings (22,001) and 1,500 photos (23,501). The `1` is the species profile row, not an animal.
   The progress timer starts before the pre-run `saveRollingSnapshotBackup`; `Local backup finished
   at 9:13:10 PM` is that backup, it finishes before `resetRunBytesWritten` and `writeStressRun`, and
   it is excluded from the bytes-written counter. That is why the 0 → 1 jump takes seconds. Separately,
   `persistToDiskLocked` fires a background rolling snapshot and JSON fallback mirror when its
   interval has passed and the snapshot has animals: on desktop, a rolling snapshot and the mirror
   appeared during Detonate after the animals batch, and another appeared during Clear. Those writes
   overlap the run and are not counted in the 121 MiB (the counter counts only SQLite image bytes).
4. **189 MB is too small to hit the quota — the 189 MB was never real.** `estimateStorageStressCountsBytes`
   summed the base64 photo text plus row estimates and multiplied the total by 1.7: 198,519,200 B
   (189 MiB). The saved file measured 112,414,720 B (107.21 MiB), the estimate 108.76 MiB, and the
   run's database writes 121 MiB. Removing the 1.7 factor gives 116,776,000 B (111 MiB), within 4%
   of the file. Neither the desktop Tier 5 browser (quota about 10.9 GiB) nor Kim's A16 refused
   the set: 23,501 rows finished in 40.3 s on her phone and 5.0–18.2 s on desktop. The set did not
   hit the quota because it is about 107 MiB, not 189 MB, and its photos were a repeated pattern.

### Verdict

Detonate is sound as a row-count and write-path test, but it was measuring less than its promise
said. It really writes and deletes 23,501 SQLite rows (1 species profile, 20,000 animals, 2,000
litters, 1,500 photo rows) and really stores a 107.21 MiB SQLite image on desktop Chromium. It does
not prove the app handles 189 MB or 70 MB of real photos: each photo was a 48 KiB payload that was
almost entirely a 4-character repeating pattern with a 16-digit tail, which compresses to 0.26% on a
compressing store, and "70 MiB" was decoded size while about 97 MiB of base64 text plus thumbnails
was actually stored. Clear's "1.4 MB" (phone) and "0 B" (desktop) are not space the rows returned:
the OPFS SQLite file stayed 107.21 MiB after Clear because SQLite does not shrink its image on
delete. The smallest honest fix is three small changes, not a bigger set: draw each photo's bytes
from a deterministic incompressible random stream at the stated 48 KiB, estimate the stored file
instead of padding it by 1.7, and make Clear's line say it is the browser's whole-site estimate
change and that the database file keeps its size until later writes reuse the pages. All three are
in this change. No size was raised to make "Expect the app to fail" true; the Detonate note now
says it may stall or fail on a tight phone, because both desktop Chromium and Kim's A16 held it.

### What a keeper should take from this

- Detonate is a real write of 23,501 rows and a ~107 MiB database image. It is not 189 MB and it
  does not contain real photos.
- Clear removes every marked row; it does not make the browser's used-space figure fall by the
  size of the set. The space is reused by later writes in SQLite, not returned to the phone.
- The rows in seconds figure is still the right number to compare phones; on desktop Chromium with
  the fixed generator it read 5.0 s (4,720 rows per second).

## PART 2 — FOR AI / DEVELOPERS

### Code path and proof

- **Generator:** `src/domain/storageStress.ts`. `PHOTO_BLOB_BYTES = 48 * 1024`; Detonate counts are
  20,000 animals, 2,000 breedings, 6,000 weigh-ins (three per breeding, not rows), 1,500 photos.
  `PHOTO_TEXT_LENGTH = Math.ceil(49152 / 3) * 4 = 65,536`. Before this change `buildPhotoBody`
  emitted `STRESS` + 12-digit row tag + the cycle of `cursor = (cursor * 31 + 17) % 64`; the cycle
  over the 64-character alphabet is 4 (`RgxARgxA…`). `buildPhotos` built one `body` for row 0 and
  gave rows 1..1,500 the same `body.slice(0, 65520)` plus `pad(rowNumber, 16)`. A 2,048-character
  thumbnail came from the same function. `upsertAnimalPhotoRow` in `src/storage/sqliteRowWriters.ts`
  writes `thumbnail_data_url` and `data_url` as separate TEXT columns; there is no app-side
  deduplication.
- **Write path:** `src/app/storageStressRun.ts` — `writeStressRun` issues four writes:
  `saveSpeciesProfile` (step 1), `saveAnimalsBatch` (step +20,000), `saveBreedingsBatch` (step
  +2,000), `saveAnimalPhotosBatch` (step +1,500). Each write reaches `persistToDiskLocked` in
  `src/storage/webSqliteAdapter.ts`, which exports the whole SQLite image (`db.export()`), records
  its byte length through `recordDatabaseBytesWritten` in `src/storage/writeAccounting.ts`, and
  stores it. Desktop evidence: 121 MiB total writes = small species write + animal/litter images +
  the photo-bearing image; the final OPFS file is 112,414,720 B.
- **Storage lane:** `src/storage/databaseStore.ts` writes `db/pedigree_master.sqlite` on OPFS,
  keeping `.previous` during a save; IndexedDB is the fallback lane. Chrome IndexedDB over
  LevelDB uses Snappy, which is why the 32 MiB pattern probe added 86,016 B and the 32 MiB true
  random probe added 33,677,312 B. OPFS stores the file raw, so the desktop file is the full
  112,414,720 B even with the old repeating pattern.
- **Clear:** `handleClear` in `src/components/StorageStressPage.tsx` calls `removeStressRun`
  (`deleteAnimalPhotosBatch`, `deleteAnimalsBatch`, `deleteBreedingsBatch`, `deleteSpeciesProfile`),
  then `releaseStressCopies` (deletes the JSON fallback mirror and purges OPFS `/tmp`), reads
  `navigator.storage.estimate().usage` before and after, and previously clamped
  `Math.max(0, before - after)` into `freedBytes`. The SQLite `DELETE`s do not shrink the file:
  measured file size was identical before and after Clear in both runs. A `VACUUM`/repack would
  shrink it but is a storage-layer change and was not made here.
- **Backup and background mirror:** `handleRun` starts the timer, calls
  `saveRollingSnapshotBackup(snapshot, { maxRollingBackups: 1 })` (the labelled local backup),
  then `resetRunBytesWritten` and `writeStressRun`. `persistToDiskLocked` also schedules
  `saveRollingSnapshotBackup` and the `IDB_FALLBACK_SNAPSHOT_KEY` write when
  `nowMs - lastRollingSaveMs > policy.rollingMirrorIntervalMs` and the snapshot has animals;
  `getGenericTierStoragePolicy(tier).dehydrateMirrorPhotos` is true on every tier. On desktop this
  added a rolling snapshot (and the mirror) during Detonate and another during the first Clear.
- **Measurement script:** scratch in `/tmp/measure-storage-stress.ts` and
  `/tmp/measure-storage-stress2.ts`; it drives the built page through Settings → Admin → Storage
  Stress and reads `navigator.storage.estimate()`, OPFS directory entries and file sizes, all
  IndexedDB stores, localStorage and the page text. Screenshots of the fixed page were taken at
  1280x900 and 390x844 and looked at; console had no errors.

### The four numbers from the desktop run (raw)

| Reading | Before Detonate | After Detonate | After Clear |
| --- | --- | --- | --- |
| `navigator.storage.estimate().usage` | 619,142 B (0.59 MiB) | 114,040,306 B (108.76 MiB) | 114,130,418 B (108.84 MiB), first run; 113,376,756 B (108.12 MiB) on fixed run |
| OPFS `/db/pedigree_master.sqlite` | 323,584 B (0.31 MiB) | 112,414,720 B (107.21 MiB) | 112,414,720 B (107.21 MiB) |
| Rows written / removed / marked after Clear | 0 | 23,501 / 0 / 23,501 | 23,501 removed / `Rows Clear will remove now: 0` |
| Bytes written by this run | 0 | 121 MiB (page report) | n/a |
| Clear line | n/a | n/a | `Removed 23,501 rows and 0 B in 6.0 s` (run 1, estimate +90 KiB); fixed: `Removed 23,501 rows in 3.7 s. Whole-site browser storage estimate: 648 KiB down…` |

Kim's phone readings for comparison: 23,501 rows in 40.3 s (584 rows/s), Clear
`Removed 23,501 rows and 1.4 MB in 35.1 s`, progress `0 → 1 → 20,001 → 22,001 → 23,501`, last row
delete about 6 s, `Local backup finished at 9:13:10 PM`. The desktop timeline matches the same five
row stops; the phone's 1.4 MB is a whole-site estimate delta (plus mirror release), not the set's
file.

### What changed in this run

1. **Real incompressible photo payload** — `src/domain/storageStress.ts`: replaced the repeating
   LCG body with a deterministic xorshift32 stream (`mixPhotoSeed` + `buildPhotoBody(charLength,
   seed, rowIndex, salt)`) that emits five base64 characters per 32-bit word. Each photo is 65,536
   base64 characters (49,152 decoded bytes = 48 KiB) and each thumbnail is 2,048 characters, seeded
   per row and per purpose. Deterministic by seed; 1,500 photos build in about 0.5–0.6 s on Node.
   Test: `storage stress photo payload` in `src/domain/__tests__/storageStress.test.ts` decodes
   48 KiB, requires the common prefix under 64 characters, requires gzip of the base64 text above
   70% (random base64 measured 0.753; the old pattern was under 1%), and requires distinct
   thumbnails.
2. **Honest size promise** — `estimateStorageStressCountsBytes` no longer multiplies by 1.7;
   Detonate now estimates 116,776,000 B (111 MiB) against a measured 112,414,720 B file. The button
   reads `photos (70 MiB decoded · 97 MiB stored as text)`, the confirmation reads
   `needs about 111 MiB`, the report reads `That covers the 70 MiB of decoded photo bytes this set
   writes (about 97 MiB as base64 text in the database)`, and the Detonate note reads `It may stall
   or fail on a tight phone; that is the measurement.` Tests updated in
   `storageStressPage.finish.test.tsx` and `storageStress.test.ts`.
3. **Clear says what its figure is** — `clearedReport.estimateChangeBytes` is the signed
   `usageAfter - usageBefore` (no clamp); `describeEstimateChange` words it as `up`/`down`/`no
   change`/`not reported` for the whole-site browser estimate; the panel adds that deleting rows
   leaves the SQLite file its size until later writes reuse the freed pages. Tests updated in
   `storageStressPage.safety.test.tsx`. Also fixed a stale expectation in
   `storageStressPage.edge.test.tsx` (`Bytes written by this run (includes rewrites):` was already
   the page's label).
4. **Checked after the change:** all 11 Storage Stress suites (67 tests) pass; `npx tsc --noEmit`
   exit 0; dev preview rebuild and fresh desktop run showed 23,501 rows in 5.0 s, file
   112,414,720 B, estimate 108.76 MiB after Detonate and 108.12 MiB after Clear (648 KiB down),
   marked rows 0, and the new copy at 1280 and 390 with no console errors.

### Not proved here

- The measurement is headless desktop Chromium 159 on Linux, Tier 5, OPFS lane; it is not Android
  Chrome and not Kim's Galaxy A16. Her A16 has not been re-run on this branch.
- The IDB compression probe wrote 32 MiB as 64 records of 512 KiB on the same origin; it proves
  the direction and rough ratio of Snappy compression, not a per-photo byte count on every engine.
- The SQLite file kept its size after Clear because SQLite does not repack on `DELETE`; this page
  does not add a `VACUUM`. Whether Clear should repack the database (and how long that takes on a
  phone) is a separate decision.
- Kim's exact `navigator.storage.estimate()` reading after Detonate on the A16 was not in the
  report video; the 1.4 MB freed matches the desktop 0 B result plus small estimate noise and mirror
  release, but the phone file size itself was not read.
