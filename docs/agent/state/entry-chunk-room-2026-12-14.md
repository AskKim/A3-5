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
| **After** | **380,777 B = 371.85 KiB** on this branch's own base | **−1,251 B** |
| **After, rebased on `main`** | **380,704 B = 371.78 KiB** (`index-CpTLRWG7.js`) | the same −1,251 B, re-measured |

372 KiB is 380,928 B, so the entry chunk on the rebased tree has **224 B of room** under the limit
it had before F10-7 (151 B on the branch's own base; the figures moved with the tree, not with the
change). The ceilings were then **lowered** to the tightest numbers that pass, measured, not guessed:
keeper `largestChunkKiB` 374 → **372**, and `devPreview.largestChunkKiB` 374 → **373** (the dev
preview entry chunk measures 381,446 B = 372.51 KiB with the identity and base `/A3-5/`, 506 B under
373; 372 KiB does not pass there, since 380,928 B is smaller than that build). Each block's `reason`
carries the lowering, the code that moved and the bytes it freed, and keeps the older history
sentences. Both numbers were first proved with a copy of the budget in `/tmp` before any file changed.

Nothing else moved: 110 chunks (unchanged), 130 precache entries (unchanged), 625 static edges
(unchanged), boot 26 chunks / 1,189 KiB (unchanged). No new chunk, no new precache entry, no new
dependency. The branch was then rebased onto `main` so it carries one commit and no other chat's
work; both directions were built and gated again on that tree, and the numbers above are the ones
that tree measures.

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

### The ceilings, and where they sit now

| Direction | Build | Entry chunk | Ceiling | Room |
| --- | --- | --- | --- | --- |
| keeper | base `/`, `npm ci`, `npm run build` | 380,704 B = 371.78 KiB | **372** | 224 B |
| dev preview | base `/A3-5/` with the identity | 381,446 B = 372.51 KiB | **373** | 506 B |

Both are lowerings with their bytes written into the block: the keeper block's
`largestChunkKiBReason` and `devPreview.reason` each add the move, the 849 B and the 402 B, and keep
the older raise history sentences above them. `docs/agent/state/BUDGET_DIRECTIONS.md` carries the
same two caps in its table.

One correction to the brief: the keeper measure page it named, `docs/agent/state/keeper-build-2026-12-14.md`,
does not exist in this repository or in `origin/main`, so no page with 373 KiB in its ceiling rows
was there to refresh. `BUDGET_DIRECTIONS.md` is the page that prints a ceiling row per direction, and
that is the one refreshed, with the date and the reason.

### Files touched

- `src/domain/syncAndExports.ts`
- `src/domain/animalConflicts.ts`
- `src/hooks/workspaceStore/useBackupFileTransfers.ts`
- `src/hooks/workspaceStore/backupImportController.ts`
- `src/domain/__tests__/platformImportGained.test.ts` (new)
- this page

### Landing

The branch went to `main` through the Merge Train (`npm run land`), one branch and one commit. The
`LANDED.md` bullet sits at the end of the `### 2026-12-14` list. No deploy file was touched and no
wire or ask file was written.

### Next exact step

Nothing on this job. The next keeper change starts from 151 B of room under 372 KiB and must find
its own, the way this one did.
