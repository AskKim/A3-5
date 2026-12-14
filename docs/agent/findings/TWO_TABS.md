SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The same workspace open in two tabs

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page answers one question: if a keeper opens the app in two tabs and edits the same herd in
both, what does each tab show, and does one of them quietly win?

Short answer: the tabs stay in step, and the later save wins for the animal it touched. Nobody asks
the keeper which version they meant.

In plain words:

- **A save in one tab appears in the other.** Add an animal in the first tab, and the second tab
  shows it a moment later, with no reload and no button to press.

- **Two different animals, saved in both tabs, both survive.** Each save reads what the other tab has
  already written before it writes, so one tab cannot wipe the other's new animal.

- **The same animal edited in both tabs: the later save wins.** The other tab then shows that
  version. The whole animal is replaced, so a field typed in the first tab is gone if the second
  tab's copy did not have it.

- **Nothing warns you about that.** For one person with two tabs it is the expected result, not a
  defect. There is no "this changed in another tab" prompt, and this page does not promise one.

What to tell a keeper who asks: save in one tab, not both, and if you are unsure, look at the other
tab before you save the same animal again.

What this page does not prove: nobody has done this in two real browser windows. The answer comes
from the app's own storage code, driven by checks in a Node test, not from a phone.

## PART 2 — FOR AI / DEVELOPERS

The tab story is three mechanisms, and each already had a check. The one sentence that had no check
was the same-animal case, so this job added it.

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

### 3. The other tab reloads itself

A committed save publishes an epoch event (`publishCrossTabDbCommit`). The other tab subscribes
(`subscribeCrossTabDbCommits`) and runs `reloadFromAdapterSilently` — no prompt, no reload by the
keeper (`src/hooks/workspaceStore/useSnapshotReload.ts`).

- **Effect:** the second tab's screen shows the first tab's save within a moment.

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
| Both edit the same animal | the later save's version | the later save's version | The later save, silently, and it replaces the whole animal |
| The same field edited in both | the later save's value | the later save's value | The later save. There is no field-level merge between two tabs |

The last row is why the answer to "does one silently win" is yes. It is not a data-integrity
defect — both tabs end on one agreed record — but it is a silent whole-record win, and it is now
pinned:

- **Check:** `shows a silent last-write win when the same animal is edited in two tabs` in
  `src/storage/__tests__/crossTabLockAndReload.test.ts`. It saves one animal, renames it in both
  tabs, adds a second animal afterwards, and asserts one row for the animal in both tabs carrying
  the later name, with the later animal kept in both.

### What this does not prove

- The two tabs are two adapters over one `fake-indexeddb` store and one fake Web Locks manager in
  Node. Two real browser windows, a real `BroadcastChannel` and a real storage event are not
  exercised.

- Only the IndexedDB lane is modelled. The OPFS lane is not covered by these checks at all.

- An open editor form with unsaved text is not modelled. A silent reload replaces the list under it,
  and the stale form can still be saved afterwards; that is the sharpest untested edge here.

- Peer and cloud sync conflicts are a different mechanism with their own review list. This page is
  two tabs on one device only.
