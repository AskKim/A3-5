SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The same workspace open in two tabs

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This page answers one question: if a keeper opens the app in two tabs and edits the same herd in
both, what does each tab show, and does one of them quietly win?

Short answer: the tabs stay in step, two different animals both survive, and the same animal saved in
both tabs is no longer replaced in silence — the second save stops and says so, with the keeper's
typing still on screen.

In plain words:

- **A save in one tab appears in the other.** Add an animal in the first tab, and the second tab
  shows it a moment later, with no reload and no button to press.

- **Two different animals, saved in both tabs, both survive.** Each save reads what the other tab has
  already written before it writes, so one tab cannot wipe the other's new animal.

- **The same animal edited in both tabs: the second save stops.** If the animal changed on the device
  after the editor loaded it, an edit to a field the other tab also changed writes nothing. A message
  says: "This animal changed in another tab. Reload to see the newer version, then make your change
  again. Your typed entries are kept." A **Reload This Animal** button brings in the newer version
  without closing the form.

- **Nothing is locked and nobody is sent back to a list.** The newer animal is loaded into the same
  open editor, and the keeper makes the change again on it, or presses **Overwrite With My Edits** if
  they mean to keep their own copy.

- **Different fields in the two tabs both survive.** An edit to a field the other tab did not touch
  is combined with the other tab's change, and the confirmation names the fields that came from the
  other tab.

- **A one-click save is compared too.** A whole-record button on the profile — "Mark Attention
  Resolved", or "Save Inferred Alleles" — is compared with the copy the other tab saved: a field the
  other tab changed is kept and the toast names it, and a field both changed stops the save with a
  short message instead of replacing the newer record. Nothing is replaced in silence.
- **The older leftover writes are compared too.** Since `ac21514e9` the shared write queue syncs any
  newer saved copy and reloads the snapshot before every queued mutation runs. The care-log, Bench,
  archive and cage paths therefore build their row from the newer copy and keep the other tab's
  saved field (four checks in `twoTabsLeftovers.test.tsx`). A parent link already read the fresh
  snapshot after its own sync. Photo caption, primary-cover and delete have their own guard
  (`62380b558`) and checks in `twoTabsPhotos.test.tsx`.

What to tell a keeper who asks: save the same animal in one tab. If you save it in the editor in both,
the app stops the second save and says so.

What this page does not prove: it is not a phone, Safari or Firefox, and it does not force a
simultaneous race. Two real browser tabs on the keeper build `6375911d` were walked at 390×844 and
1280×900 for weight, care-log note and photo add; the stale-tab race itself is pinned by the Node
checks, not by timing the browser. See the [state page](../state/two-tabs-at-tip-2026-12-15.md).

## PART 2 — FOR AI / DEVELOPERS

The tab story is three mechanisms, each with a check, plus the older leftover writes and their checks.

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

### 3. The editor compares the version it loaded with the version on the device

The editor sends the record it opened as `_concurrentBase`. `saveAnimalAction`
(`src/hooks/workspaceStore/useAnimalsCrud.ts`) syncs first, so `previous` is the device's copy, then
runs `mergeConcurrentAnimalEdit` (`src/domain/animalConflicts.ts`):

- the record did not move on → the keeper's copy is saved as before;
- a field changed in only one tab → the two copies are combined and the toast names the fields that
  came from the other tab;
- the same field changed in both → `ConcurrentEditConflictError` is thrown **before any write**, and
  the editor shows the plain sentence, keeps the typed entries, and offers **Reload This Animal**
  (`applyLatestRemoteAnimalToForm`) and **Overwrite With My Edits**
  (`_forceConcurrentOverwrite`). The form is never closed and the keeper is never sent to a list.

- **Effect:** the later save no longer replaces the whole animal in silence, and the earlier keeper's
  typing is never thrown away by the warning.
- **No stored shape change.** The comparison uses the existing `_rev` and `updatedAt`. No field was
  added to the animal.
- **A save with no base still gets one.** `saveAnimalAction` remembers the copy this tab had on
  screen before its pre-write sync. A one-click save (the profile's whole-record buttons) does not
  name a base, so that copy is used: the field the other tab changed is kept, and a field changed in
  both writes nothing and puts `Not saved. Another tab changed it.` in the toast.

- **Checks:** `stops the second save when the same field was typed in both tabs, and writes nothing`,
  `keeps both edits when the two tabs changed different fields`, `saves two different animals in both
  tabs without refusing either`, and `writes the keeper’s own copy when they choose to overwrite`, all
  in `src/hooks/__tests__/twoTabsSameAnimal.test.ts`. The one-click shape adds `keeps the first tab’s
  edit when the second tab saves a whole record in one click` and `refuses a one-click save that would
  overwrite the same field, and says so`. Those six fail if the base comparison or the conflict is
  removed, if a refusal writes the device anyway, or if the guard blocks a different animal. The
  editor wording and the reload button are pinned by `keeps typed entries when another tab changed the
  same field, then loads theirs on request` and `offers the newer saved record and loads it into the
  open form` in `src/components/__tests__/animalEditor.deep.render.test.tsx`.

### 4. The other tab reloads itself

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
| Both edit the same animal, different fields | both changes | both changes | Both, combined, and the toast names the fields from the other tab |
| The same field edited in both | the later save's version | the later save's version, after Reload This Animal | The keeper in the second tab is told and chooses. Nothing is replaced unasked |

### One-click saves: closed, at the store's save path

A whole-record animal write that does not pass `_concurrentBase` — the profile's inferred-alleles
save, its attention-flag save, and any other caller of `store.saveAnimal` — used to build the row
from the tab's copy and write it after the sync. If another tab had changed that animal, the write
replaced the newer record and nobody was asked. That is now closed in `saveAnimalAction`: the copy
the tab had on screen before the sync is the base, the same three-way merge runs, a disjoint field
is kept, and a field changed in both refuses the write and words it in the toast.

- Cost: the keeper entry chunk goes 380,777 B → 380,923 B (+146 B) under the 372 KiB ceiling, with
  5 B of slack. No ceiling was raised and no lazy split was needed.
- Checks: the two one-click cases named above. Remove the base and the first one fails on the lost
rename, not on a style difference.

**The leftover writes are covered by the queue pre-sync (`ac21514e9`).** The care-log weight/legs
write (`addCareLogAction`), the bench commit (`commitBenchEntryAction`), and the entity adapters'
archive and cage writes (`useEntityAdapters`) still hand a row to `adapter.saveAnimal`, but the
shared workspace write queue now syncs any newer saved copy and reloads the snapshot **before**
those mutations read it. Each therefore builds its row from the newer copy. The four checks in
`src/hooks/__tests__/twoTabsLeftovers.test.tsx` fail if the stale tab reverts the other tab's name.
The child row a parent link writes was already reading the fresh snapshot after its sync (see
[`../state/two-tab-2026-12-14.md`](../state/two-tab-2026-12-14.md)). Photo caption, primary-cover
and delete are separately guarded by `62380b558` and the three checks in
`twoTabsPhotos.test.tsx`; [the current state page](../state/two-tabs-at-tip-2026-12-15.md) records
the two-real-tab walk on keeper build `6375911d`.

### The adapter still stores what it is given

`stores the later write when two tabs edit the same animal directly at the adapter` in
`crossTabLockAndReload.test.ts` drives two adapters directly and says so in its comment. The adapter
is a writer, not a conflict engine: the version check lives in the store's save.
