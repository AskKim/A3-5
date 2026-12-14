SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The same workspace open in two tabs

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page answers one question: if a keeper opens the app in two tabs and edits the same herd in
both, what does each tab show, and does one of them quietly win?

Short answer: no. A save that meets a newer version of the same animal is refused, the keeper is
told in one sentence, and nothing on the device is replaced.

In plain words:

- **A save in one tab appears in the other.** Add an animal in the first tab, and the second tab
  shows it a moment later, with no reload and no button to press.

- **Two different animals, saved in both tabs, both survive.** Each save reads what the other tab has
  already written before it writes, so one tab cannot wipe the other's new animal.

- **The same animal edited in both tabs: the second save stops.** If the animal changed on the device
  after this tab loaded it, the save writes nothing. A message says: "This animal changed in another
  tab. Reload to see the newer version, then make your change again." The keeper's typing stays on
  screen, and a **Reload This Animal** button brings in the newer version without closing the form.

- **Nothing is locked and nobody is sent back to a list.** The animal is reloaded behind the open
  editor, and the keeper makes the change again on the newer copy.

- **What still merges, and why.** When the keeper is in the animal editor, the app compares the two
  copies field by field. Edits to different fields are combined, and the confirmation names the
  fields that came from the other tab. Only a field typed in both places stops the save and shows the
  message above.

- **A one-click save, not from the form, follows the same rule.** A button such as Save Inferred
  Alleles writes the whole animal. If another tab changed that animal first, the button writes
  nothing and shows the same sentence.

What to tell a keeper who asks: save the same animal in one tab. If you save it in both, the app now
stops the second save and says so.

What this page does not prove: nobody has done this in two real browser windows. The answer comes
from the app's own code, driven by checks in a Node test, not from a phone.

## PART 2 — FOR AI / DEVELOPERS

The tab story is four mechanisms, each with a check. They sit at three layers on purpose: the adapter
stores, the store refuses a stale record, and the editor says so plainly.

### 1. One saved image and one write epoch

Each save writes the whole database image and stamps a higher epoch in `pedigree_write_epoch`
(`src/storage/webSqliteAdapter.ts`, `persistToDiskLocked`). The adapter remembers the epoch it last
loaded. A tab holding a lower epoch is stale and knows it.

### 2. Every write syncs before it writes

`syncFromPersistedStorageIfStale` reads the saved image when the persisted epoch is higher than the
tab's own, replaces the in-memory database, then applies the tab's change. It runs under the Web Lock
`DB_WRITE_LOCK_NAME` (`pedigree_db_write_v1`), so one write waits for the other and neither applies a
change to a copy it no longer owns.

- **Effect:** two tabs saving different animals both keep their animal. A stale tab cannot overwrite
  rows it never read.

- **Check:** `prevents Tab B with stale WASM DB from overwriting Tab A committed writes and syncs
  reads via epoch` and `serializes simultaneous Promise.all writes from two tabs without dropping
  either animal`, both in `src/storage/__tests__/crossTabLockAndReload.test.ts`.

### 3. The store refuses a save built on a stale record

`saveAnimalAction` (`src/hooks/workspaceStore/useAnimalsCrud.ts`) reads the animal this tab loaded
**before** the pre-write sync replaces it. After the sync, the copy on the device is compared with
that loaded copy (`animalRecordMovedOn` in `src/domain/animalConflicts.ts`, which compares `_rev`
then `updatedAt`). If the record moved on and the save does not come from the editor's base or an
informed overwrite, the action writes nothing, calls `notify` with `STALE_ANIMAL_WRITE_MESSAGE`, and
returns `null`.

- **Effect:** the later save does not silently win. The newer record stays on the device.

- **Checks:** `refuses a stale same-animal save, keeps the earlier tab’s version, and tells the
  keeper`, `still raises the editor’s conflict and writes nothing when the same field was typed
  twice`, `saves two different animals in both tabs without refusing either`, and `does not warn on a
  normal second save in the same tab`, all in `src/hooks/__tests__/twoTabsSameAnimal.test.ts`.

- **No stored shape change.** The comparison uses the existing `_rev` and `updatedAt`. No field was
  added to the animal.

### 4. The editor merges what it safely can, and says the rest in one sentence

The editor sends the animal it opened with as `_concurrentBase`. After the sync, `saveAnimalAction`
runs `mergeConcurrentAnimalEdit`: edits to different fields are combined and the toast names the
fields that came from the other tab; a field typed in both places throws
`ConcurrentEditConflictError`, and nothing is written. The editor shows the plain sentence, keeps
the typed entries, and offers **Reload This Animal** (`applyLatestRemoteAnimalToForm`) and
**Overwrite With My Edits** (`_forceConcurrentOverwrite`). The form is never closed and the keeper is
never sent to a list.

- **Checks:** `merges disjoint edits and names the remote fields in the toast`, `refuses a same-field
  collision and names the field`, and `saves the local copy without merging when the overwrite is
  forced` in `src/hooks/__tests__/animalsCrudResiduals.test.ts`; `keeps typed entries when another tab
  changed the same field, then loads theirs on request` and `offers the newer saved record and loads
  it into the open form` in `src/components/__tests__/animalEditor.deep.render.test.tsx`.

### 5. The other tab reloads itself

A committed save publishes an epoch event (`publishCrossTabDbCommit`). The other tab subscribes
(`subscribeCrossTabDbCommits`) and runs `reloadFromAdapterSilently` — no prompt, no reload by the
keeper (`src/hooks/workspaceStore/useSnapshotReload.ts`).

- **Effect:** the second tab's screen shows the first tab's save within a moment, and an open editor
  shows the "Another tab saved newer changes" banner.

- **Check:** `reloads from the adapter when another tab commits and drops a stale selection` in
  `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`.

- **Delivery:** once per epoch, never for the tab's own commit, over `BroadcastChannel` where it
  exists and over a `localStorage` storage event where it does not (ES2018 Safari). Check:
  `delivers remote commits silently once per epoch, ignores self-tab commits, and falls back to
  storage events for ES2018 Safari`.

- **A tab that was asleep** catches up when it becomes visible again: the visibility handler calls
  `syncFromPersistedStorageIfStale` and reloads when the image moved. That path exists in
  `useSnapshotReload.ts` and has no check of its own.

### What each tab shows, case by case

| Case | Tab A shows | Tab B shows | Who wins |
| --- | --- | --- | --- |
| A adds an animal | the new animal | the new animal, after the commit event, with no reload | Nobody loses anything |
| Both add a different animal at the same moment | both animals | both animals | Both: one write waits on the lock, and the second syncs first |
| Both edit the same animal | the later save's version | the later save's version | Neither is silently replaced: the second save stops and says so. From the editor, different fields merge and only a field typed twice stops the save |
| The same field edited in both | the later save's version | the later save's version | The keeper in the second tab is told and presses Reload This Animal. The later save never replaces the whole animal unasked |

The last row was the open data-loss shape. It is closed at the store and in the editor, and pinned:

- **Check:** `refuses a stale same-animal save, keeps the earlier tab’s version, and tells the
  keeper` in `src/hooks/__tests__/twoTabsSameAnimal.test.ts` fails if the guard is removed, if the
  refusal writes the device anyway, or if the keeper is not told.
- **Check:** the same file's `saves two different animals in both tabs without refusing either` and
  the two adapter checks in `crossTabLockAndReload.test.ts` fail if the guard starts blocking a
  different animal.

### The adapter still stores what it is given

`shows a silent last-write win when the same animal is edited in two tabs` was the old name of a
storage check that drives two adapters directly. The adapter is a writer, not a conflict engine, so
that check now reads `stores the later write when two tabs edit the same animal directly at the
adapter`, with a comment saying the refusal lives in the store. That is the layer split, not a
remaining hole: no screen reaches the adapter with a stale same-animal save.

### What this does not prove

- The two tabs are two snapshots over one shared store in Node, and the storage checks use two
  adapters over one `fake-indexeddb` store and one fake Web Locks manager. Two real browser windows,
  a real `BroadcastChannel` and a real storage event are not exercised here.

- Only the IndexedDB lane is modelled. The OPFS lane is not covered by these checks at all.

- Peer and cloud sync conflicts are a different mechanism with their own review list. This page is
  two tabs on one device only.
