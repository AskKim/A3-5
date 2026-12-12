# Edge-case sweep — deletes, double taps, offline

## PART 1 — FOR HUMANS

A first pass at three kinds of breakage nobody had walked yet. Each was tested in the built app in a
fresh browser profile, not only read in code.

**Deleting.** The worst finds were confirms that did not say what would go:

| Screen | Before | Now |
| --- | --- | --- |
| Add/Edit animal → Delete Animal | "Confirm delete?" | "Delete <name>? Any offspring lose this parent link. A safety backup is saved first, so the herd can be recovered from Hub → Backups." with Yes, Delete / Cancel |
| Breeding Lab → delete a pairing | "Confirm" with a tooltip only | A visible line: "Delete the pairing of <dam> and <sire> bred <date>? Its linked post-birth chores are removed too. This cannot be undone." |
| Tasks → delete a chore | Deleted on one tap, no confirm | "Delete “<title>”? This cannot be undone." with Yes, delete / Keep |
| Animal page → care journal → delete an entry | Deleted on one tap, no confirm | "Delete this weight entry from <date>? This cannot be undone." with Yes, delete / Keep |
| Animal photos → delete | "Remove" | "Delete this photo? This cannot be undone." |
| Remove sample data | Counts named, undo not stated | Adds "You can load the sample herd again later if you want it back." |
| Species hub → clear or delete records | Counts named, undo not stated | Each variant now ends "This cannot be undone." |

Restore was already the best of the group and was left alone: it names the current and incoming animal
counts, how many local animals are not in the backup, and states that a safety backup is written first.
The Hub button is locked while the write runs.

**The same action twice.** The add-animal form saved one animal when Save was fired twice in the same
frame. The chore form could add the same chore twice, because only a React state flag guarded it; it now
uses the same ref lock as the animal form. The breeding logger already used that lock.

**Offline.** With the service worker active, the app reloaded offline, showed its "Offline Ready" badge,
read the herd, saved a new animal that survived a second offline reload, opened a certificate preview, and
downloaded a 58 ms `.ZIP` backup. A weigh-in and a `.PDF` certificate download were not reached in the
headless walk and are in the work order.

## PART 2 — FOR AI / DEVELOPERS

- Files changed: `src/components/AnimalEditorModal.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`,
  `src/components/TasksScreen.tsx` (ref lock + two-step delete), `src/components/herd/HerdCareJournal.tsx`
  (two-step delete, local state), `src/components/AnimalPhotoGallery.tsx`, `src/components/SampleDataNotice.tsx`,
  `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx`.
- Tests: `src/components/__tests__/tasksScreen.render.test.tsx` asserts the confirm does not delete until
  "Yes, delete", and that two submits in one frame call `onSaveTask` once.
- Deletes that make a safety backup: `deleteAnimalsBatchAction` (`src/hooks/workspaceStore/useAnimalsCrud.ts`)
  calls `saveSafetyRollingBackup` and unlinks offspring. `deleteBreedingAction`
  (`src/hooks/workspaceStore/useBreeding.ts`) deletes linked chores and keeps no backup — the confirm says so.
- Copy that names a consequence must match the action. Do not add "cannot be undone" to a path that writes
  a safety backup first.
- Offline evidence: service worker controlled the page before the first offline reload; no page errors;
  the added animal persisted through an offline reload. Backups do not touch the network.
- Residual work: `docs/plans/workorder-edge-case-sweep-2.yaml`.
