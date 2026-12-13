# Edge-case sweep — deletes, double taps, offline

## PART 1 — FOR HUMANS

A first pass at three kinds of breakage nobody had walked yet. Each was tested in the built app in a
fresh browser profile, not only read in code.

**Deleting.** The worst finds were confirms that did not say what would go:

| Screen | Before | Now |
| --- | --- | --- |
| Add/Edit animal → Delete Animal | "Confirm delete?" | Exact use counts (breeding records, active pedigrees, archived pedigrees, plus any litters, shows, legs, care records and photos), then Keep it / Archive it (recommended) / Delete anyway small and last |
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
- Deleting an animal that is in use (DEF-DEL-INUSE, `src/hooks/workspaceStore/useAnimalsCrud.ts`):
  `saveSafetyRollingBackup` runs first and a failed copy stops the delete with "The safety copy
  failed; nothing was deleted."; the internal copy is never announced and never offered.
  Breeding rows keep their typed `sireName`/`damName` and their `sireId`/`damId`, which still point at
  the marker left in the `animals` row: name, sex, colour (`variety`), tattoo, birth date,
  registration number, GC number, breed, the parent links and `deletedAtIso`. No legs, no show title,
  no invented value. The marker is never flagged as incomplete: no missing-field warning, no ARBA
  blocker and no red slot on the pedigree, and the breeding certificate prints it with its name, its
  record id and a plain "Deleted" line, and never asks for a breeder name it no longer has. The marker
  survives a backup and a restore: `parseWorkspaceBackupAnimals` reads `deletedAtIso` back. Keep it is the default tap, Archive it is recommended, Delete
  anyway is small and last.
  **Archived pedigrees** counts the archived animals whose family tree still shows this animal, because
  an archived pedigree is a view, not a record of its own. **Expense records** counts only the money
  entries that name this animal, so a herd with none shows no row instead of a zero. `deleteBreedingAction`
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
| Cold store → bundle | Delete the cold-store bundle of N animals from <date>? Its N photos and N care logs go with it. This cannot be undone. |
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

## Third pass, same day: first day, restore honesty, the new `.PDF`, empty paths, count sentences

Five angles the first two passes did not take, on the build main carried after `dd952160`.

**1. The first day on a phone (390 × 844).** A fresh profile opened the app, took step 3 of onboarding
("Explore with a sample herd", 293 demo animals · 327 demo records across 1 species), finished setup,
read the hub, opened Herd → `Cinnamon Hollow Ember` (NZR-104), opened Pedigree, pressed
`Export .HTM / Print PDF`, then `Print / Save PDF`. `window.print()` ran once, the preview carried the
same 3-generation chart the screen showed, and the page logged no errors. Nothing said the wrong thing.
The only cut text is the preview title, which is truncated on purpose at phone width.

**2. Restore honesty, and the quieter cousin.** A vault snapshot of `21-one-photo.json` (1 animal,
1 photo) was saved, a different workspace (`11-long-accented-names.json`, 4 animals) was restored over
it, and then the vault snapshot was restored back. **The restore failed with "Restore checksum
verification failed" and rolled the 4-animal workspace back.** The cause was in
`snapshotStatedValuesSurvived`: it compared the file's `animalPhotos[].dataUrl` with the committed
read's `thumbnailDataUrl` (or with no payload at all), so **every vault restore that carried a photo
was rejected**. That is the quieter cousin of the old silent rollback: not silent, but wrong, and it
said no to a good backup. `snapshotChecksum.ts` now skips the same volatile payload keys that
`computeSnapshotChecksum` already skipped; the row counts and every other field still have to match.
After the fix the same walk restored 1 animal and its photo, showed `Active (1)` / `Does (1)`, put the
photo thumbnail back on the herd card, and left Breeding with no pairings — matching the file.
The failure banner also quoted only "Restore checksum verification failed", so a keeper could not tell
whether the herd was safe; the thrown message now ends "your previous workspace was put back" when a
safety snapshot exists.

**3. Birth Cert `Download .PDF` beside the print output.** Fixture `11-long-accented-names.json`,
subject `Bramblewood’s Étoile de la Nuit du Grand Chêne aux Trois Collines` (68 characters, curly
apostrophes, accented parents). The saved file was captured before the browser got it, and the same
preview HTML was printed to PDF with the browser's own engine. Every field matched: eyebrow, title,
"Official Companion Rabbit Birth Record", the name, the sentence, the six facts (Birth Date,
Breed & Coat Variety, Sex, Identification / Ear ID, Species, Recorded Weight), `Father (Buck)
Sébastien O’Cuivré du Clos (Red)`, `Mother (Doe) Élodie d’Orléans (Red)`, the keepsake note and the
issue line. Accents printed as themselves. Two differences remain and are left as they were: the file
sets its text in Helvetica where the preview uses Georgia, and it wraps the long name onto two lines
where the preview fits it on one. Neither loses a field; both follow from the base-14 font the PDF
writer uses and the measured wrap width.

**4. A brand new workspace, every top-level screen, one action each.** All Species, Dashboard, Herd,
Breeding, Pedigree, Settings and Import / Export Hub were opened and each showed a sentence that says
what to do next ("No rabbit in your herd yet. Add the first one to start.", "Add a rabbit in the Herd
tab to explore multi-generation pedigree charts.", "To preview the chores, pick a Buck and a Doe.").
The first action on each screen worked: `Register First Rabbit` opened the editor, `Print / Export Blank
Pedigree Template` rendered the blank chart, the empty breeding logger explained what to pick, and
`Timestamped Full Backup (.JSON)` wrote `pedigree-full-backup-2026-12-12-115401.json` for a 0-animal
workspace with no page errors. No broken empty state was found.

**5. Sentences that name a count.** Two were wrong, both from the newest import work:

| Sentence | What was counted | Now |
| --- | --- | --- |
| ", N breed spelling(s) folded" in the merge toast | animals that carried a folded spelling, so ten rabbits spelled one wrong way said 10 | distinct spellings folded (species + spelling, case-insensitive), so the same case says 1 |
| ", N kept your newer copy" in the restore toasts | rows whose stamp matched or was older than the barn's, so an equal-age copy was called newer | ", N kept the copy already here" |
| Vault rows and the vault save/restore toasts | `animalCount` and `photoCount` without a singular, so a one-photo backup read "1 animals · 1 photos" | "1 animal · 1 photo" |

The same plural pattern still appears in the export toasts (`1 animals` in a download message); that is
wording, not a wrong number, and it is left out of this sweep's smallest fix.

Probe: `scripts/edge-case-probe-3.ts` (`--first-day`, `--empty`, `--empty-actions`, `--cert`, `--vault`).
It drives the built `dist/` at 390 × 844 with a fresh profile per mode and writes to a private
`mkdtemp` folder, so two runs never share a scratch file.
