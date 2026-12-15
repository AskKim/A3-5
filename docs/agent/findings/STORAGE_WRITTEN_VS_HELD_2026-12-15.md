SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage Stress: bytes written vs space held

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**The short answer:** both numbers are true. `Bytes written by this run` counts traffic: every save
rewrites the whole database image, so a run adds up each rewrite. `navigator.storage.estimate()`
reports what the app holds now, about one image. The gap is write amplification, not a leak.

### The phone run

Kim ran `Find the edge` on a Galaxy A16 in Chrome, on the dev preview tip `6a825bf7`, on
2026-12-15.

- The page said `This phone held every batch`: 27,231 rows, all 10 batches, in 123.2 seconds.
- `Bytes written by this run` read 1.3 GiB.
- The same run's `navigator.storage.estimate()` read 170 MB.

### What the counter counts

`src/storage/writeAccounting.ts` keeps one running total in memory. Before a run writes its rows,
the page resets it to zero. At save time, the adapter exports the whole SQLite image and adds the
image's byte length to that total. Every save does this, even when one batch changes only four
tables. The `Find the edge` plan writes four tables per batch across 10 batches, so the run can
record up to 40 full-image exports. The 1.3 GiB is the sum of those images written during the run.

### Where the rows live

The rows are SQLite rows in the one database image owned by `src/storage/databaseStore.ts`: OPFS
`db/pedigree_master.sqlite` when OPFS is available, or the IndexedDB primary key otherwise. A save
replaces that one image (and keeps a previous copy for recovery on the OPFS lane). It does not keep
one copy per save. The stress rows sit in that database under the `Storage Stress` species with
`stress-` ids; the app also keeps a regenerable JSON fallback mirror and rolling backups.

### Why the estimate reads much lower

`navigator.storage.estimate().usage` reports bytes held by this origin at that moment. After the
run it is roughly one database image, plus other origin storage such as backups, the fallback
mirror and browser caches. It is a snapshot of footprint, not a sum of writes. The write counter is
the opposite: it reports cumulative traffic over the whole run, including each time the growing
image was written again. 1.3 GiB written can leave about 170 MB held; the earlier bytes were
replaced, not accumulated.

### What a keeper should take from this

- The two numbers answer different questions: one is work done (traffic), the other is space held
  now (footprint). Do not read 1.3 GiB as space the app now uses or as a leak.
- The real comparison between phones and runs is rows written, rows per second, and whether the
  device refused a batch. The write traffic figure can change from run to run on the same phone.
- A large write figure still means real work on the phone's storage. A run can be slow and warm the
  phone without leaving that much data behind.
- After the run, trust the estimate for used space, and use Clear to remove the stress rows and
  their photos. Repeated saves alone do not grow the stored footprint.

## PART 2 — FOR AI / DEVELOPERS

### Code path and proof

- **Counter:** `src/storage/writeAccounting.ts` — one module-level `bytesWritten` value, memory
  only. `recordDatabaseBytesWritten` adds only positive finite byte counts;
  `resetDatabaseBytesWritten` starts a run at zero; `readDatabaseBytesWritten` returns the total.
  `src/storage/__tests__/writeAccounting.test.ts` pins add, reset and bad-input rejection.
- **Feeding seam:** `src/storage/webSqliteAdapter.ts` — `persistToDiskLocked` exports the whole
  database with `this.db.export()` and calls `recordDatabaseBytesWritten(bytes.byteLength)` on
  both the backing-store and browser branches (about lines 770 and 785). Entity writes reach it
  through `withLockedWrite`; `replaceSnapshotLocked` calls it too. The fallback-snapshot branch
  writes JSON without calling `recordDatabaseBytesWritten`, so the counter counts SQLite image
  bytes, not the mirror or rolling backups.
- **Run reset and read:** `src/app/ports/storageStress.ts` forwards reset/read to those functions
  and reads `navigator.storage.estimate().usage`. `src/components/StorageStressPage.tsx` resets
  before the fixed-size write (`handleRun`, about line 722) and before the growth loop
  (`handleFindEdge`, about line 854), then reads the counter after the writes (about lines 731 and
  882). The labels now read `Bytes written by this run (includes rewrites)`.
- **Writes per run:** `src/app/storageStressRun.ts` — `writeStressRun` issues one write each for
  the species profile, animals, breedings and photos. Each write is one `persistToDiskLocked`
  full-image export. `src/domain/storageStress.ts` — `STORAGE_STRESS_GROWTH` is 10 batches, so a
  held-every-batch edge run records up to 40 image writes. `src/storage/__tests__/storageStressWriteCost.test.ts`
  measures the adapter writes at 100 and 10,000 rows.
- **Held footprint:** `src/storage/databaseStore.ts` — `writeDatabaseBytes` writes the one SQLite
  image to OPFS `db/pedigree_master.sqlite` (keeping a `.previous` copy) or the IndexedDB primary
  key, reads it back to verify, and replaces the old content. `readStorageEstimate` returns the
  browser's whole-origin estimate, not a per-set figure.

### Phone numbers

| Reading | Value | Source |
| --- | --- | --- |
| Rows | 27,231 | Page, `Find the edge`, Galaxy A16 Chrome, dev preview `6a825bf7`, 2026-12-15 |
| Batches | 10 of 10 (`This phone held every batch`) | Same run |
| Time | 123.2 seconds | Same run |
| Bytes written by this run | 1.3 GiB | Same run, cumulative full-image exports |
| Space held, `navigator.storage.estimate()` | 170 MB | Same run, footprint after the run |

### Not proved here

The 1.3 GiB and 170 MB are Kim's phone readings, not reproduced on a desktop browser. The code
reading holds: the counter sums full-image writes at `persistToDiskLocked`, while the estimate
reads current origin usage. No code defect or leak is shown by the difference.
