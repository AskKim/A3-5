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
- Probe: `scripts/edge-case-probe.ts` (`--discover`, `--walk`, `--vault` modes) drives the built app with the service worker on and the network cut.

## Second pass, same day: every remaining confirm, every double tap, both offline gaps

**One confirm row, one rule.** Every remaining delete now renders `src/components/ConfirmDeletePrompt.tsx`: a
sentence, then `Yes, delete` / `Keep`. The sentence names the record, says what else goes with it, and says
whether it can be undone. The delete lock stays where it was, in the screen that owns the write.

| Screen | Sentence now shown |
| --- | --- |
| Journal | Delete the journal entry “<title>”? Only this entry is removed. This cannot be undone. |
| Mileage | Delete the trip to <destination> on <date>? Only this trip is removed. This cannot be undone. |
| Economics → ledger | Delete “<title>”? This cannot be undone. |
| Economics → processing | Delete this <kind> log from <date>? This cannot be undone. |
| Economics → 4-H / FFA projects | Delete the project book “<name>”? This cannot be undone. |
| Feed ledger → batch | Delete the feed batch “<brand · product>” (Lot <lot>)? This cannot be undone. |
| Feed ledger → allocation | Remove <qty> <unit> of feed from <target>? The stock goes back to the batch. This cannot be undone. |
| Judge notebook → show | Delete the show assignment “<show>”? Its contract and payment record go with it. This cannot be undone. |
| Judge notebook → club | Delete the club contact “<club>”? Its show assignments stay in the notebook. This cannot be undone. |
| Judge notebook → expense | Delete the expense “<description>”? It stays out of the judging totals. This cannot be undone. |
| Archived Herds → bundle | Delete the archive of N animals from <date>? Its N photos and N care logs go with it. This cannot be undone. |
| Vault → OPFS backup | Delete the backup “<file>”? Your live workspace stays. This cannot be undone. |
| Vault → rolling backup | Delete the rolling backup from <date>? Your live workspace stays. This cannot be undone. |

Journal, Mileage, Economics, Feed and Judge are `hidden` in `MODULE_STATUS`
(`src/app/moduleHiderIds.ts`), so the shipped build has no route to them; their rows above are
proved by the rendered-DOM tests named below, not by a click in the browser. The Vault and Archived
Herds panels are reachable, and their rows are covered by the same tests plus the walk probe.

**The same action twice, five forms.** All five saves now use the ref lock (`useAsyncSubmitLock`), so a
second fire in the same frame is dropped before React re-renders. Each has a same-frame test:

| Form | Lock | Test |
| --- | --- | --- |
| Bench quick add | `submitLock` | `benchQuickAddModal.render.test.tsx` |
| Litter outcome kit counts | `outcomeSubmitLock` | `componentsBindingBacklogResiduals.test.tsx` |
| Feed batch | `batchSubmitLock` | `feedLedger.render.test.tsx` (save fired twice) |
| Photo upload | new `uploadLock` in `AnimalPhotoGallery` (was unguarded: two picker events added both batches) | `animalPhotoGalleryEdges.render.test.tsx` |
| Weigh-in save | `careLogSubmitLock` | `herdScreenResiduals.render.test.tsx` |

**Offline weigh-in and certificate.** With the service worker in control, the network was cut, the app
reloaded offline and showed "Offline Ready". The animal page opened from the herd card, `Log Weight / Care`
saved "Offline weigh-in probe", the form closed and the entry appeared in the care journal on the page.
`Birth Cert` then opened the certificate preview offline, the preview named the animal and showed its
heading, and `Print / Save PDF` ran `window.print()`. The `.PDF` is made by the browser print dialog over
that local preview, not by a file download, so the keeper sees the print sheet rather than a saved file.
No silent failure and no page errors.

Probe transcript (built `dist/`, Chromium, base `/`):

```
service worker controls the page: true
offline reload says "Offline Ready": true
weigh-in form opened offline: true
offline weigh-in visible on the page: true
form still open after save: false
certificate preview opened offline: true
preview names the animal: true
print/save-as-PDF clicked: Print / Save PDF | print() ran: true
page errors: []
```

What is left: the hidden modules have no in-app walk until their flags flip, and the certificate gives a
print sheet, not a downloaded PDF file. Neither loses work; both are written down here so the next pass
starts from evidence.
