SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Delete and restore: the count a keeper sees beside the count that is true

**Last-Edited Timestamp:** 2026-12-14

Idle job A10, Tier A. Tier A changes no code and adds no gate: this page is the whole work.

Build stamp: `main` at `bc253bca1`, branch `freebuff/0b498950ca2290b2438afa9d`, 2026-12-14.
Seed: `makeCompactSampleSnapshot()` — 10 animal rows over 3 species, 6 of them Rabbit (4 active,
2 retired), 2 breeding rows, 0 photos. Every number below came from driving the real store hook
(`useWorkspaceStore`) over the in-memory adapter and calling the real action functions.

## PART 1 — FOR HUMANS

### The job, and the answer in one paragraph

The job was: delete and restore at each step, and show the count the keeper is shown beside the
count that is true. The soft path is honest. Archive and restore from Archived agree with the store,
to the row. The hard path is not. A delete says the animal is "gone for good", but the store keeps a
full row for it, the Herd screen counts that row, and the Archived tab lists it. A restore then says
"Restored 10 animals" when the keeper's own herd reads 6. And a deleted animal can be brought back to
Active from the Archived screen as an empty record, with the app saying "Restored 1 animal back to
Active herd".

### The numbers, step by step

The keeper's number is Rabbit only, because the screens are per species. The store's number is every
animal row, with the Rabbit part beside it. "Marker" means the row a delete leaves behind
(`isDeletedAnimalStub`, `deletedAtIso` set).

| Step | What the keeper is shown | What the store holds | Agree? |
| --- | --- | --- | --- |
| A. Boot | Pulse strip `6 (4 active)`; Herd tabs Active 4, Archived 2 | 6 Rabbit rows (10 across 3 species), 2 archived, 0 markers | Yes |
| B. Archive one animal | `Moved 1 animal to Archived (retained for pedigrees).` then `6 (3 active)`; Archived 3 | 6 rows, 3 archived, 0 markers | Yes |
| C. Restore it from Archived | `Restored 1 animal back to Active herd.` then `6 (4 active)`; Archived 2 | 6 rows, 2 archived, 0 markers | Yes |
| D. Delete one animal | `Copper Creek Firestorm is gone for good. With it: 1 pairing. Kits keep a marker. Backups: Hub → Backups.` Still `6 (3 active)`; Archived 3, and the Archived list shows the deleted animal | 6 rows, 3 archived, **1 marker**, 2 breeding rows still there | **No** |
| E. "Restore to Active" on that deleted row | `Restored 1 animal back to Active herd.` then `6 (4 active)`; the row leaves Archived | 6 rows, 1 marker kept, now `status: Active`, `archived: false`, `weightGrams: 0`, `notes: ''` | **No** |
| F. Replace-restore a backup taken before the delete | Preview `Current workspace (10 animals) → Incoming (10 animals, net 0). 0 existing local animal(s) are not in this backup.`; toast `Restored 10 animals & 0 photos from JSON backup.`; pulse `6 (4 active)` | 10 rows, 6 Rabbit, 2 archived, 0 markers | The rows match; the sentence does not match the herd |
| G. Replace-restore a backup taken **after** the delete | Toast `Restored 10 animals & 0 photos from JSON backup.`; pulse `6 (3 active)`; the Archived list still shows the deleted animal | 10 rows, **1 marker** — the animal does not come back | **No** |
| H. Merge a 2-animal file | Preview `Will add 2 new animal(s) & 0 new photo(s), while matching 0 existing animal(s)`; toast `+2 added, 0 updated … 4 record(s) needing review`; pulse stays `6 (4 active)` | 12 rows, Rabbit still 6 (the 2 added are another species) | Yes for the file; the herd number does not move |
| I. Offload one animal to the cold store | Toast `Offloaded 1 animal to the cold store (0 retained as Pedigree Reference stubs).`; pulse `5 (3 active)`; the Cold store row says `1 animal` | 5 Rabbit rows (11 across species) | Yes |
| J. Restore that cold-store bundle | `Restored 1 animal(s), 0 photo(s), and 0 care log(s) from the cold store.` then `6 (4 active)` | 6 Rabbit rows (12 across species) | Yes |
| K. Restore the rolling safety copy | `Restored rolling snapshot (10 animals).` then `6 (3 active)`; the Archived list shows the deleted animal | 10 rows, 1 marker | **No** |

### What this means for a keeper

1. After a delete, the herd total does not fall. The keeper is told the animal is gone, and the
   number above the herd stays the same, because the marker is still an animal row.
2. The Archived tab lists the deleted animal. The screen offers it the same "Restore to Active" tap
   as a retired animal, and that tap puts an empty record into the working herd.
3. The restore sentence counts every row in the file: all species, archived included. The herd
   number the keeper reads is one species and splits active from archived. `10` and `6` are both
   correct and neither is the other.
4. A backup taken after a delete cannot bring the animal back. The file carries the marker, so the
   animal is still gone and the sentence still says ten animals came back.

### What the paper cannot tell you

This page measured the actions and the selectors, not the screens. Nobody has looked at the toast or
the Archived tab on a phone. The store used here is the in-memory test adapter, not the SQLite/OPFS
adapter. Both are named in Part 2.

## PART 2 — FOR AI / DEVELOPERS

### How each number was produced

The keeper's number is the string the component prints, read from the same derivation the component
reads:

- The pulse strip: `src/components/speciesDashboard/SpeciesPulseStrip.tsx:94` prints
  `{animals.length} ({activeHerdCount} active)`; `activeHerdCount` is
  `activeData.activeAnimals.length` in `src/components/speciesDashboard/SpeciesDashboardScreen.tsx:389`.
- The Herd tab counts: `countHerdFilterTabCounts` in `src/components/herd/herdSelectors.ts`
  (`activeCount`, `archivedCount`).
- The Archived list: `filterAndSortHerdAnimals({ …, statusFilter: 'Archived' })` in the same file,
  which is what `HerdScreen` renders.
- The toasted lines are the strings passed to `notify`:
  - archive / restore to Active: `src/hooks/workspaceStore/useAnimalsCrud.ts` (`archiveAnimalsAction`)
  - delete: `describeDeletedAnimals` in the same file
  - JSON replace and merge: `src/hooks/workspaceStore/collectionBackupImportActions.ts:99` and `:184`
  - cold-store restore: `src/hooks/workspaceStore/useSyncActions.ts` (`restoreColdStoreBundle`)
  - rolling snapshot: `src/hooks/workspaceStore/useRollingBackupActions.ts` (`successMessage`)
- The restore preview lines are the numbers `inspectSnapshotBeforeRestorePure`
  (`src/domain/archiveInspector.ts`) returns, rendered by `src/components/hub/HubImportsPanel.tsx`
  (Replace Impact Summary, Merge Impact Summary).

The store's number is read from the adapter after the action, never from the React snapshot:

```ts
const stored = adapter.read();                       // MemoryStorageAdapter, store truth
stored.animals.filter((a) => a.species === 'Rabbit').length
stored.animals.filter((a) => Boolean(a.deletedAtIso)).length   // markers
stored.breedings.length
```

The adapter in the run was `src/hooks/__tests__/support/memoryStorageAdapter.ts`: it upserts by id,
deletes by id, and cascades an animal delete to photos and care logs, the same shape the SQLite
adapter implements (`saveAnimal`, `deleteAnimalsBatch`, `replaceSnapshot`).

Recipe (temporary file, deleted after the run; Tier A adds no code):

```tsx
// @vitest-environment jsdom
// src/hooks/__tests__/zz-delrestore.test.tsx — then `npx vitest run src/hooks/__tests__/zz-delrestore.test.tsx`
import { act, renderHook, waitFor } from '@testing-library/react';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';
// boot: renderHook(() => useWorkspaceStore({ storageAdapter })),
//       await waitFor(() => !view.result.current.isLoading), act(() => setRoute('herd'))
// then, one act() each: archiveAnimals([id], true) / archiveAnimals([id], false) /
//       deleteAnimalsBatch([id]) / importJsonBackup(text, 'replace' | 'merge') /
//       offloadAnimalsToColdStore([id]) then refreshVaultAndColdStore() /
//       restoreColdStoreBundle(coldKey) / restoreRollingBackupByKey(rollingBackups[0].key)
// after each: read view.result.current.activeSpeciesData, countHerdFilterTabCounts,
//       filterAndSortHerdAnimals(statusFilter: 'Archived'), view.result.current.statusMessage,
//       and adapter.read() for the true rows.
```

### The defects this job proved

**DEL-COUNT-1 — a delete leaves a row that the herd counts and lists.**
`buildAnimalStub` (`src/hooks/workspaceStore/useAnimalsCrud.ts`) writes the row back with
`archived: true`, `status: 'Archived'` and `deletedAtIso` set. `isAnimalArchived` reads true for it,
so `countHerdFilterTabCounts` counts it in `archivedCount`, the pulse total counts it, and
`filterAndSortHerdAnimals(statusFilter: 'Archived')` returns it — measured: `archivedListHasMarker:
true` on every step after a delete (D, G, K). No UI code reads `isDeletedAnimalStub`; the grep finds
it only in certificates, the pedigree analysis, the PDF and `helpers.ts`. The keeper is told "gone
for good" and the same animal is one tap away in Archived.

**DEL-COUNT-2 — a deleted marker can be restored to the working herd as an empty animal.**
The Archived bulk action calls `archiveAnimals([id], false)`. `canRestoreToHerd` refuses only a hard
cull, so the marker passes. Measured after E:

```json
{"id":"seed-rabbit-sire","name":"Copper Creek Firestorm","status":"Active","archived":false,
 "deletedAtIso":"2026-12-14T18:31:30.429Z","weightGrams":0,"notes":"","registrationNumber":""}
```

The toast says `Restored 1 animal back to Active herd.` The record is the marker with the delete
stamp still on it: not the animal, not a marker the pedigree path treats as gone (it is Active now).

**DEL-COUNT-3 — the restore sentences count rows, the herd counts one species.**
`collectionBackupImportActions.ts:99` prints `installed.snapshot.animals.length`,
`useRollingBackupActions.ts` prints `snapshot.animals.length`. Both count every species and every
archived row. Measured: toast `Restored 10 animals`, pulse `6 (4 active)`, store 10 rows of which 6
are the keeper's species and 2 are archived. The preview has the same shape: `Current workspace (10
animals) → Incoming (10 animals)`, while the herd the keeper is looking at reads 6.

**DEL-COUNT-4 — a backup taken after a delete restores the marker, not the animal.**
Measured at G: after a delete, export and replace-restore the file. Toast `Restored 10 animals`,
store 1 marker, pulse `6 (3 active)`, and the Archived list still holds the deleted name. The words
"Restored 10 animals" are true of rows and false of the animal the keeper lost.

**What is honest, and stays honest:**
- Archive and restore from Archived: keeper and store agree on every count (B, C).
- Offload and restore of a cold-store bundle: the toast, the bundle row and the store agree (I, J);
  `stubCount 0` matched `removedCount 1` in the offload result.
- Merge: the preview's "will add 2" matched the store's +2 rows (H); the herd number did not move
  because the 2 rows belong to another species, which is correct.

### What was not proved

- The SQLite/OPFS lane. Every number here is the in-memory adapter, and the app's real store is
  `webSqliteAdapter` on OPFS. The row shapes are the same; the write path is not.
- No screen was rendered or looked at. The keeper strings are the strings the components and the
  store build, not screenshots at 390 or 1280.
- A cold-store offload where a pedigree stub is kept (`stubCount > 0`). The seed's offloaded animal
  was not a parent, so the stub-and-still-counted case is open.
- Real size in the app. The tree holds a real-shaped export, `out/rt-export.json` (schema 6, 2026-12-12,
  workspace "Copper Creek"): 3,440 animal rows, 126 active, 3,314 archived, 0 markers. So on that
  workspace the pulse total is 96% records the keeper cannot use, and no marker exists yet to test
  a delete against. Reproduce the split with
  `node -e "const d=require('./out/rt-export.json');const a=d.animals;console.log(a.length,a.filter(x=>x.archived).length,a.filter(x=>x.deletedAtIso).length)"`.

### What would close each gap (not built: Tier A)

1. DEL-COUNT-1: exclude a `deletedAtIso` row from `archivedCount`, from the pulse total, and from the
   Archived list — ask Kim first, because the stub exists on purpose for pedigrees and the Archived
   list may be where a keeper expects to find it. A check that fails today: after
   `deleteAnimalsBatch([id])` the archived list must not contain the id.
2. DEL-COUNT-2: `canRestoreToHerd` must refuse a marker, and the Archived list must not offer the tap.
   A check: `archiveAnimals([deletedId], false)` leaves `archived: true` and the delete stamp in place.
3. DEL-COUNT-3: say what the number counts — "Restored 10 records (6 in this herd)" — or count the
   active rows of the current species. A wording decision for Kim; the numbers are already in the
   inspection (`activeAnimalCount`, `archivedAnimalCount`).
4. DEL-COUNT-4: the same sentence as 3, plus one line when the file carries markers: "1 record in
   this file is a deleted animal and stays deleted."

The next job this revealed: a keeper-facing sentence that says "animals" should say which rows it
counts, so a check can compare it with the number on the screen beside it.

### Where the numbers live

This page. The recipe above regenerates every line. Nothing was stored in `scripts/` or added to a
gate.
