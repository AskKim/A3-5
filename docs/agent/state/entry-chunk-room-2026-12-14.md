SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — entry chunk room, 372 KiB back without moving the ceiling

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `perf/entry-chunk-room`, cut from `freebuff/3bbe30a208dcdf5e20ab367b`
(`5734d09ad`), a development copy of `AskKim/A3-5`. Not landed: the owner sequences landings.
`AskKim/Pedigree` was not touched.

### The job

The keeper entry chunk (`dist/assets/index-*.js`, base `/`) was 382,028 B = 373.07 KiB on this
tree. It was 381,716 B on `e09c6fa82` when the F10-7 import counts were added, and that change
raised the entry ceiling from 372 to 373 KiB (then to 374 KiB for the breeding tick sheet). The
owner wants the 372 KiB limit standing again, with the bytes paid for rather than the ceiling moved.

### What happened

The counting code F10-7 added could not leave the entry chunk, the earlier record said, because the
store composes the toast. That was half true. The *counting* does not have to run in the entry chunk:
the platform import already awaits `../../domain/syncAndExports` (the `domain-backups` chunk) just
above for `mergeWorkspaceSnapshots`, so the receipt never waits on a new load. The counting and the
sentence moved there, and the entry chunk keeps four call sites.

Measured on the same tree, each step built and gated:

| Step | Entry chunk | Change |
| --- | --- | --- |
| Before | 382,028 B = 373.07 KiB (`index-Cli4yA9j.js`) | — |
| Counting and receipt wording moved into the `domain-backups` chunk | 381,179 B | −849 B |
| One conflict card for both import doors, written once | 380,777 B = 371.85 KiB (`index-CH_CEfZB.js`) | −402 B |
| **After** | **380,777 B** | **−1,251 B** |

372 KiB is 380,928 B, so the entry chunk now has **151 B of room** under the limit it had before
F10-7. The ceiling numbers in `scripts/chunk-budget.json` were **not** touched: 374 still stands in
the file, and a copy of the budget with `largestChunkKiB: 372` was written to `/tmp` and used to
prove 372 passes.

Nothing else moved: 110 chunks (unchanged), 130 precache entries (unchanged), 629 static edges
(unchanged), boot 26 chunks / 1,189 KiB (unchanged). No new chunk, no new precache entry, no new
dependency.

## PART 2 — FOR AI / DEVELOPERS

### What moved, and where it went

- `src/domain/syncAndExports.ts` (chunk `domain-backups`, 63,159 → 64,392 B, +1,233 B) gains
  `PlatformImportGained`, `countPlatformImportGained(before, after)`,
  `countPlatformImportAddedRecords(before, after)` and `describePlatformImportComplete(name,
  gained)` — the code that was `countWeightsLanded`, `countParentLinks`, `countParentLinksLanded`,
  `countNewRecordIds`, `countNewRecords`, `countOf` and `describePlatformImportComplete` in
  `useBackupFileTransfers.ts`. `countPlatformImportGained` walks the two snapshots once: a weight
  counts when the animal now holds one and it differs from what it held before, and parent links are
  "held now" less "held before", floored at zero. `countPlatformImportAddedRecords` keeps the five
  collections the hub's record count names.
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` keeps only the call sites: the
  `await import('../../domain/syncAndExports')` above the receipt now pulls the three functions, and
  the toast is still worded before `notify`. Nothing on the import path awaits a chunk load it did
  not already await.
- `src/domain/animalConflicts.ts` (chunk `domain-foundations`) gains `describeImportConflictCard`,
  the species-names / message / count card. Both import doors used their own copy of that walk —
  `useBackupFileTransfers.ts` and `backupImportController.ts both live in the entry chunk, so the
  second copy is a second cost; now there is one. The platform door keeps its
  `"<platform> import conflict alert: <message>"` log text and the installer door keeps its joined
  message, so neither diagnostic line changed.

### Why not a new chunk or a lazy move of the toast

A new module for the counting would have been a new chunk and a new precache entry, and both
ceilings are close. Moving the code into a chunk the import path loads *after* the write would have
made the receipt wait. `domain-backups` is loaded by the same function, above the write, and it is
already precached, so this is the one move that costs neither.

### Proof

- New: `src/domain/__tests__/platformImportGained.test.ts`, 7 tests — the receipt counts, the
  second-import zeros, the weight rule, the missing-parent rule, the record count and the wording in
  singular and plural.
- Kept green: `src/hooks/__tests__/platformImportApply.test.tsx` (9 tests, including the two F10-7
  tests `counts the weights that landed on the animals, not the care entries the file did not bring`
  and `reports what the second import of one file actually added: nothing`),
  `src/components/__tests__/importOutcomeMessages.test.tsx` (12 tests) and
  `src/hooks/__tests__/backupTransfersResiduals.test.ts` (13 tests). 41 tests, 4 files, all passing.
- `npx tsc --noEmit` PASS. `npm run build` PASS (base `/`), `npm run verify:chunks` PASS against the
  repo budget and PASS against the same budget with `largestChunkKiB: 372`.

### What the ceiling file still says, and why that is the owner's call

`scripts/chunk-budget.json` still records `largestChunkKiB: 374`, because this job was told not to
write to any budget file. The bytes now fit 372, so the number can be set back to 372 in one line
when the owner wants the gate to hold it — that is the only step left to make 374 unreachable again.

### Files touched

- `src/domain/syncAndExports.ts`
- `src/domain/animalConflicts.ts`
- `src/hooks/workspaceStore/useBackupFileTransfers.ts`
- `src/hooks/workspaceStore/backupImportController.ts`
- `src/domain/__tests__/platformImportGained.test.ts` (new)
- this page

### Next exact step

Owner reviews the branch and lands it; then set `largestChunkKiB` back to 372 (and re-record the
`devPreview` block on its own build if it has room) so the gate enforces these bytes.
