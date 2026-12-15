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

**Fixed 2026-12-14.** The card now takes its count only from a backup it can restore: the latest OPFS
vault backup, or a non-empty rolling snapshot. When both are empty it names the workspace and says
nothing about prior records. The owner row was closed with the fix, and the check is the test
`shows no prior-record count when the old marker is all that survived` in
`src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`.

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
- **Did not exist (fixed 2026-12-14, see below):** a check that the marker is backed by something a
  restore could read. With the marker present and every store empty, the card printed the marker's
  count.
- **Where a guard would go:** `npm run verify:human-register` types the owner row only. The row
  `defect-restore-prompt-stale-count` in `src/domain/humanAttentionRegister.ts` is tier `soft`, so it
  gates nothing, and its `evidence` entry asserts only that the words "prior records" are still on the
  page. No gate fails today.
- **Since:** the marker-first line is unchanged since the oldest commit that carries it,
  `1345ef9c2` (2026-11-27). Nothing has touched it since.

### What the fix does

`priorAnimalCount` in `src/components/WipedStorageRecoveryModal.tsx` now reads
`latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0`. The marker term is gone: the
marker still decides whether the prompt appears and supplies the workspace name, but it never supplies
a number. A cleared site with an empty store therefore asks "Restore Your Herd?" with no count, and a
real vault backup or rolling snapshot still names its own count.

### What a fix had to satisfy

The row's `doneWhen`: a cleared site with an old diagnostics log either offers no restore, or names
only the records a real backup holds. A fix that keeps the count has to read it from the backup the
restore would use (`latestOpfsBackup` / a non-empty rolling snapshot), not from the marker; a fix that
keeps the marker has to drop the number when both of those are empty.

Seen on 2026-12-13; the reading above is taken from `main` on 2026-12-14.
