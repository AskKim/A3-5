SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — two tabs: photo caption, primary and delete

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `fix/two-tab-photos`, cut from fresh `origin/main`
`cdc3c02874712ff89f01505a196b47f0b645d4a9`. `AskKim/Pedigree` was not touched. No budget,
ceiling, gate, deploy, readiness, wire or ask file was changed.

### The three cases in two real tabs

Both tabs were opened at 390 × 844 on the same built keeper app (`dist/assets/index-Dmn5P01x.js`)
and the same storage, on one animal `Shared Doe` with three photos (photo 1 cover). The steps and
what survived:

| Case | Steps | What each tab showed | What survived |
| --- | --- | --- | --- |
| 1. Caption | A set `Caption A` and pressed Enter. B set `Caption B` and pressed Enter. | A showed `Caption A`; B showed `Another tab changed the data.` and its caption input changed to `Caption A`. After B saved, both tabs showed `Caption B`; A showed `Another tab changed the data.`. | B's `Caption B` replaced A's `Caption A` after B had seen A's caption. In the stale-tab race (this tab still holds the old copy while the other tab saved), the store now keeps `Caption A` and says `Another tab changed the data.`. |
| 2. Primary | A set photo 2 as cover. B set photo 3 as cover. | A ended with photo 2 `Primary ★`; B showed `Another tab changed the data.` and photo 2 first with `Primary ★`. After B saved, both tabs showed photo 3 as cover (first in the list with `Primary ★`); A showed `Another tab changed the data.`. B showed `Primary cover photo updated (available for pedigrees).`. | B's photo 3 replaced A's photo 2 after B had seen photo 2 as cover. In the stale-tab race, the store now keeps the other tab's primary (photo 2) and says `Another tab changed the data.`. |
| 3. Delete | A deleted photo 2 (its active photo, caption `Caption B`). B then tried to edit photo 2's caption. | A showed `Animal Photos (2)`. B showed `Another tab changed the data.`, dropped to `Animal Photos (2)` and its gallery no longer contained photo 2, so there was no photo 2 caption to edit. In the stale-tab race (B still holds photo 2 and saves a caption after A deleted it), the store now writes nothing and says `Another tab changed the data.`. | The deletion survived. B's stale caption save is refused with the notice instead of returning in silence. |

The sequential real-tab walk shows the cross-tab reload already brings the other tab's new caption,
primary or deleted photo on screen, with `Another tab changed the data.`. The remaining loss was
the stale-tab race: a tab acting on its older copy could overwrite the other tab's caption or
primary flag, or drop a caption save on a deleted photo with no word. That is what the three
red-first tests pin before and after the fix.

### What changed

Only `src/hooks/workspaceStore/usePhotoMutations.ts`. The photo rows are still pre-synced by the
existing `enqueueStoreMutation` (`syncStaleAndReload`), so disjoint photo fields are preserved as
before. The actions now capture the photo copy this tab showed **before** that pre-write sync and,
after the sync, add a conflict check only where the pre-sync does not cover it:

- **Caption:** if the photo was deleted in another tab (`base` present, fresh row missing), no write
  and `Another tab changed the data.`. If another tab changed this photo's caption and this save
  would set a different caption, no write and `Another tab changed the data.`; the same value is a
  no-op.
- **Primary:** if another tab changed the animal's primary photo since this tab's copy and this
  choice points at a different photo, no write and `Another tab changed the data.`.
- **Delete:** the delete action itself is unchanged. Deleting a photo that is already gone stays
  idempotent and still says `Photo removed.`. A stale caption or primary action on that deleted
  row now gives the notice above.
- The one helper `notifyOtherTabChanged` reuses the existing sentence `Another tab changed the
  data.`. No new message, screen, setting or module was added.

### Tests and checks

- New red-first file: `src/hooks/__tests__/twoTabsPhotos.test.tsx`.
  - `keeps the other tab caption when a stale caption save would overwrite it`
  - `keeps the other tab primary photo when a stale set-primary would overwrite it`
  - `says another tab changed the data when a caption save targets a photo deleted in another tab`

  Before the fix all three failed: stored caption was `Caption B` instead of `Caption A`; stored
  primary was `photo-3` instead of `photo-2`; and the delete-then-caption case had a null status
  instead of `Another tab changed the data.`. After the fix all three pass.
- Focused run: `twoTabsPhotos.test.tsx`, `photoMutations.test.ts`, and
  `entityAdaptersAndPhotoResiduals.test.ts`: 3 files, 58 tests passed. `npx tsc --noEmit` passed.
- `npm run verify:chunks` passed. `npm run verify:bundle-budget` passed both directions: dev preview
  (base `/A3-5/`, 373 KiB ceiling) and keeper (base `/`, 372 KiB ceiling).

### Entry chunk: before and after

| Step | Entry file | Bytes | Room under 372 KiB (380,928 B) |
| --- | --- | --- | --- |
| Before (fresh `origin/main` `cdc3c0287`, keeper base `/`) | `index-2tQNbsUD.js` | 380,329 B | 599 B |
| This branch before merging main (keeper base `/`) | `index-Dmn5P01x.js` | 380,840 B | 88 B |
| After merging current `origin/main` `6d5207a49` (keeper base `/`) | `index-BnzQGVPY.js` | 380,915 B | 13 B |

The fix costs 511 B. Fresh `main` had already used 700 B of the earlier room, and the other
commits on `main` that arrived before the merge used another 75 B, so the merged tree has 13 B
under the keeper ceiling. The dev preview direction (base `/A3-5/`, 373 KiB ceiling) also passed,
with `index-CScf7p4l.js` at 373 KiB. No ceiling, budget, gate or deploy file was changed.

### Files touched

- `src/hooks/workspaceStore/usePhotoMutations.ts`
- `src/hooks/__tests__/twoTabsPhotos.test.tsx` (new)
- `docs/README.md`
- `docs/agent/state/two-tab-photos-2026-12-14.md` (this page)

## PART 2 — FOR AI / DEVELOPERS

### Root cause and the minimal change

`enqueueStoreMutation` runs `syncStaleAndReload` before every queued photo mutation, so the task
reads a fresh `snapshotRef.current`. That protects fields the tab did not change, but a photo's
caption and `isPrimary` are single values: a stale tab that saved after another tab's change built
the row from the fresh row and then overwrote that same field. `updateAnimalPhotoCaptionAction`
also returned silently when the pre-sync removed the photo, so a caption save on a photo deleted in
another tab wrote nothing and said nothing.

Each action now reads its tab's pre-sync copy before `runMutation` and compares it with the fresh
row inside the queued task:

```ts
const base = (deps.snapshotRef.current?.animalPhotos ?? []).find((p) => p.id === photoId);
return runMutation(deps, async () => {
  const found = (deps.snapshotRef.current?.animalPhotos ?? []).find((p) => p.id === photoId);
  if (!found) {
    if (base) notifyOtherTabChanged(deps);
    return;
  }
  if (base && found.caption !== base.caption) {
    if (caption.trim() !== found.caption) notifyOtherTabChanged(deps);
    return;
  }
  ...
});
```

`setPrimaryAnimalPhotoAction` captures `basePhotos` and `basePrimary` the same way and refuses
when `basePrimary !== remotePrimary && photoId !== remotePrimary`. Both checks use the existing
`notify` port and the existing sentence `Another tab changed the data.`; no merge UI, new message,
screen, setting or module was added. The delete action needed no change: it is already covered by
the queue pre-sync and stays idempotent when the photo is gone.

### Red-first proof

`src/hooks/__tests__/twoTabsPhotos.test.tsx` boots `useWorkspaceStore` with
`createMemoryStorageAdapter` and one animal plus photos. It writes the other tab's newer rows
straight to the adapter, replaces `syncFromPersistedStorageIfStale` with `async () => true`, then
calls one stale store action. Before the change the three assertions failed with the exact before
values above; after the change they pass.

### Browser walk

The built keeper preview was served on the chat preview host with `PREVIEW_ALLOWED_HOSTS="*"`,
opened in the ticketed browser tab, seeded through Getting Started (`Add your first animal`), and
a second tab was opened in the same browser context on `/herd/`. Both tabs were 390 × 844. The
three cases were driven with the real controls (`Photo caption`, `Next photo`, `Set as Cover`,
`Delete photo`, `Yes, delete`). The observed words and surviving data are in the table above.
No console errors from the app appeared during the walk.
