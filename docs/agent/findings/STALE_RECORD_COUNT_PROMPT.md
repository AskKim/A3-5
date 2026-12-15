SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The restore prompt counts records that are not there

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

With the browser's own site data cleared but the diagnostics log still on the device, the app opened
on **"Browser Storage Cleared — Restore Your Herd?"** with **"(20000 prior records)"**. The database
it can see was empty: IndexedDB `pedigree_local_db` → `sqlite_files` held 0 rows and OPFS held nothing.

So the offer to restore is honest — there is a reason the app thinks the keeper lost something — but
the count beside it is not. It comes from an old marker, not from a backup the restore could actually
read. A keeper who reads "20000 prior records" believes a herd is waiting on the device. None is.

**To see it:** Settings → Admin → Storage Stress → Detonate, then clear site data in the browser, then
reload.

**Fixed 2026-12-14, completed 2026-12-15.** The card takes its count only from a backup it can
restore: the latest OPFS vault backup, or a non-empty rolling snapshot. When the old marker is all
that survived, it now says plainly **"Could Not Find Your Herd"** and **"No herd records or backup
were found in this browser. Upload an exported backup file, or choose how to start below."** It no
longer says storage was cleared, claims prior use, names a workspace from the marker, or prints a
count. The check is `does not claim the herd was cleared or count records when only the old marker
survived` in `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`.

## PART 2 — FOR AI / DEVELOPERS

### Where the number comes from

`src/components/WipedStorageRecoveryModal.tsx:101`:

```
const priorAnimalCount =
  context.sentinel?.animalCount ??
  latest?.animalCount ??
  nonEmptyRollingBackups[0]?.animalCount ??
  0;
```

The first term is the prior-use marker: a localStorage record under
`pedigree.priorUseSentinel.v1`, written by `markPriorUseSentinelFromSnapshot` in
`src/storage/opfsStorage.ts` each time a real workspace is seen. It outlived what was cleared, so the
card described records from before the wipe beside storage that was empty.

### The guard that exists, and the one that does not

- **Exists:** `detectReturningUserWipedStorage` returns `detected: false` when there is no marker or
  when the marker counts only sample rows, so a fresh install gets no prompt and no count. Rule 5 on
  that path — the absence of data is not damage — is enforced.
- **Fixed 2026-12-14:** a check that the marker is backed by something a restore could read. With the
  marker present and every store empty, the card no longer prints the marker's count.
- **Fixed 2026-12-15:** the marker-only card no longer claims storage was cleared or prior use. When
  `reason === 'sentinel'` and no OPFS backup, OPFS cold bundle or non-empty rolling snapshot exists,
  it shows the plain "Could Not Find Your Herd" line and keeps only the upload and start doors.

### What the fix does

`priorAnimalCount` in `src/components/WipedStorageRecoveryModal.tsx` reads
`latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0`. The marker term is gone, and the
marker supplies no workspace name on the marker-only card either. `isMarkerOnly` selects a plain
heading and body when `context.reason === 'sentinel'` and no backup, cold bundle or non-empty rolling
snapshot exists. A real vault backup, rolling snapshot or cold bundle still gets the clear cleared-
storage prompt and its restore button, with the count taken from that backup.

### What a fix had to satisfy

The row's `doneWhen`: a cleared site with an old diagnostics log either offers no restore, or names
only the records a real backup holds. A fix that keeps the count has to read it from the backup the
restore would use (`latestOpfsBackup` / a non-empty rolling snapshot), not from the marker; a fix that
keeps the marker has to drop the number when both of those are empty.

Seen on 2026-12-13; the reading above is taken from `main` on 2026-12-14.
