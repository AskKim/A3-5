SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The restore prompt counts records that are not there

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

With the browser's own site data cleared but the diagnostics log still on the device, the app opened
on **"Browser Storage Cleared — Restore Your Herd?"** with **"(20000 prior records)"**. The database
it can see was empty: IndexedDB `pedigree_local_db` → `sqlite_files` held 0 rows and OPFS held nothing.

So the offer to restore is honest — there is a reason the app thinks the keeper lost something — but
the count beside it is not. It comes from an old marker, not from a backup the restore could actually
read. A keeper who reads "20000 prior records" believes a herd is waiting on the device. None is.

**To see it:** Settings → Admin → Storage Stress → Detonate, then clear site data in the browser, then
reload.

**No guard exists yet.** The card still takes its number from the old marker first, and the owner row
that would settle the wording is still open.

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
- **Does not exist:** a check that the marker is backed by something a restore could read. With the
  marker present and every store empty, the card still prints the marker's count.
- **Where a guard would go:** `npm run verify:human-register` types the owner row only. The row
  `defect-restore-prompt-stale-count` in `src/domain/humanAttentionRegister.ts` is tier `soft`, so it
  gates nothing, and its `evidence` entry asserts only that the words "prior records" are still on the
  page. No gate fails today.
- **Since:** the marker-first line is unchanged since the oldest commit that carries it,
  `1345ef9c2` (2026-11-27). Nothing has touched it since.

### What a fix has to satisfy

The row's `doneWhen`: a cleared site with an old diagnostics log either offers no restore, or names
only the records a real backup holds. A fix that keeps the count has to read it from the backup the
restore would use (`latestOpfsBackup` / a non-empty rolling snapshot), not from the marker; a fix that
keeps the marker has to drop the number when both of those are empty.

Seen on 2026-12-13; the reading above is taken from `main` on 2026-12-14.
