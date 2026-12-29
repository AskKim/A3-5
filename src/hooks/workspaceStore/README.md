# `src/hooks/workspaceStore/` — Barn Store Slices

`useWorkspaceStore.ts` is one flat store with a 205-key public surface that every screen consumes. It was
split by concern, not by feature: each file below owns one policy or one group of mutations, and the
store keeps ownership of state, persistence and wiring.

The store is the meeting point of the composition root and the screens: the adapter and bridge arrive
from `src/app/pedigreeAppWiring.ts`, the slices receive ports, and screens read the facades. That seam
is § 1 of [`docs/WIRING_GUIDE.md`](../../../docs/WIRING_GUIDE.md).

The return shape is a contract. `src/hooks/__tests__/storeContract.keys.json` freezes the key set,
`docs/contracts/store-contract.md` records why it changes, and `npm run verify:contract` fails
when the two disagree.

## The boundary (the split is closed)

The series ended on 2026-11-30 at 1,790 lines; the 2026-12-01 slices — the sync outbox, the shared port bundles and the OAuth-callback effect — left it at
1,726. What is left in `useWorkspaceStore.ts` is the layer, not work waiting to move: state and its
setters, the ports every slice is handed, the wiring calls, and the 205-key return literal. Three things stay inline on purpose:

- the `sliceCorePorts` memo, because every wiring call spreads it and its position among the hooks is
  part of the contract;
- the per-slice wiring calls, because they are the assembly point, not logic;
- the return literal, because it is the public shape.

`src/hooks/__tests__/storeSliceBoundary.test.ts` enforces the rule: every `useEffect`, `useMemo` and
`useCallback` body in the store is measured to its balanced close, and one over 80 lines fails with its
line range (the longest remaining is 57). New behavior goes in a slice file with its own tests; the
store may gain a wiring call and a key, never a body.

## Map

### Policy (pure, testable, no React)

| File | Owns |
| --- | --- |
| `photoCacheBudget.ts` | Per-device-tier photo cache budgets. |
| `backupReminder.ts` | Last-export and snooze state, read from local storage. |
| `pendingKeeperAction.ts` | The localStorage mark a save, import or ZIP backup writes before it starts, read once on boot to show the interrupted-action line. |
| `pendingKeeperActionLazy.ts` | Boot-side dynamic-import loader for the half-write notice core; the core and three sentences ride the existing `speciesMigration` lazy chunk (no new chunk, precache entry or edge), and callers use short lazy exports `b`, `c` and `r` so they stay out of the first paint. |
| `workspaceRoutes.ts` | The `WorkspaceRoute` union and which routes sit outside a species; a leaf module so slices never import the store back. |

### Orchestration

| File | Owns |
| --- | --- |
| `restoreOrchestrator.ts` | The only destructive-restore sequence: load and refuse, safety snapshot, photo-cache clear, replace without backup bookkeeping, sync-state clear, source hook, row-count verification, rollback on mismatch, reload. See ADR `docs/decisions/0001-destructive-restore.md`. |
| `backupImportController.ts` | The single install path for a snapshot decoded from a file, shared by the JSON backup import and the archive import: safety snapshot, photo-cache purge, conflict flags, bookkeeping strip, replace, sync reset, reload. Callers keep their own decoding and toast copy. |
| `entityCrudController.ts` | One queue → revision → persist → outbox-diff → reload path for every flat snapshot collection (cages, ledger entries, processing logs, judge contacts, …), so a new collection gets the same guarantees for free. |

### Selectors

| File | Owns |
| --- | --- |
| `speciesSelectors.ts` | Rev-keyed, memoised per-collection species lists. The cache key is FNV-1a over `id:rev` plus a dataset epoch; call `invalidateSpeciesSelectorCache()` after any wholesale dataset replacement (restore, import, archive restore). |

### Contracts and ports

| File | Owns |
| --- | --- |
| `storeFacades.ts` | Nine `Pick` facades over the store (shell, animal, photo, backup, sync, species, calendar, husbandry, data) plus a compile-time proof that together they cover every key. |
| `storePorts.ts` | `createStorePorts()` — the React-free bundle of write queue, monotonic revision allocation, logical counter and snapshot ref that the mutation slices and non-component callers share. |
| `slicePorts.ts` | The bundle every slice is wired with (queue, snapshot ref, device id, revision and counter allocation, clock, outbox, reload, notify, failure reporting), built once per render, plus the restore bundle (safety backup, cache clear, snapshot replace, sync-state clear, vault refresh) the rolling and OPFS restore paths share and `logBreedingExternalRuntime`, the helper bridge the lazy pairing-save chunk imports through the entry chunk; `slicePorts.test.ts` keeps interfaces, key lists and slice deps in step. |
| `animalsCrudDeps.ts` | The ports and shared dependency types the animal write slice receives from the store. |
| `backupExportDeps.ts` | The ports and result types the backup-export slice receives from the store. |
| `backupFileTransferTypes.ts` | Shared types for backup file transfers — the storage port and the deps the hook takes, so the SQLite and platform-import actions share one type without importing the hook. |
| `diagnosticsMaintenanceDeps.ts` | The ports and result types the storage housekeeping slice receives from the store. |
| `entityAdaptersDeps.ts` | The ports the entity-write slice receives from the store. |
| `opfsVaultDeps.ts` | The shared deps type for the backup vault slice, so the hook and its save and restore actions share one type without importing the hook. |
| `platformImportApplyTypes.ts` | The type names the platform import apply action uses, re-exported through one small module instead of four. |
| `snapshotReloadDeps.ts` | The shared types for the reload slice — what a reload reads and which selections it re-checks. |
| `speciesBackupMigrationTypes.ts` | The shared types for species backup and migration — what the hook and its two actions take. |
| `speciesDataTypes.ts` | The input list and return shape of the species-wide data actions hook. |
| `syncActionTypes.ts` | The input list the sync actions hook takes from the store. |
| `taskCalendarActionDeps.ts` | The shared deps type for the task and calendar slice, so the hook and its write actions share one type without importing the hook. |
| `workspaceShellEffectsDeps.ts` | The ports the workspace shell effects receive from the store. |
| `workspaceStoreTypes.ts` | The public types of the main store hook: the options it takes and the shaped species data it returns. |

### Context slices

| File | Owns |
| --- | --- |
| `syncConflictSlice.tsx` | Conflict-review context, so the Import/Export hub stops receiving the whole store. |
| `vaultSlice.tsx` | Vault collections and vault actions context. |
| `syncStateSlice.tsx` | Outbox, backup status and storage-protection status context. |

### Sub-hooks (state stays in the store, mutations move here)

| File | Actions |
| --- | --- |
| `useAnimalsCrud.ts` | Create, update, archive, delete (single and batch), species migration, conflict dismissal. |
| `usePhotoMutations.ts` | Add optimized photos, set primary, retitle, delete, and photo-storage maintenance. |
| `breedingTypes.ts` | The shared breeding-write types (`BreedingDeps`, `BreedingAdapter`, `LogBreedingParams`), kept apart so the lazy breeding helpers and the hook that calls them do not import each other. |
| `useBreeding.ts` | Log breeding with chore cascade, outcomes, recalculations, deletion. |
| `logBreedingActionLazy.ts` | Lazy pairing-save body (`logBreedingAction`, quick parents, cascaded chores and calendar hand-off), loaded on first pairing save so it stays outside the boot closure. |
| `closeKindlingCheckChoresLazy.ts` | Lazy kindling-chore closer: when a litter is logged, marks the pairing's uncompleted `Expected Kindling Check & Kit Count` chore completed (row kept, other chores untouched), loaded only on that save so it stays outside the boot closure. |
| `useSpeciesProfileActions.ts` | Save a species profile; a rename moves every species-addressed record in one snapshot replace. |
| `useReservationSale.ts` | Complete a reservation sale: ledger, animal, waitlist and reservation in one slot. |
| `storeNoticeActions.ts` | Clear/dismiss banner state and locate herd conflicts; the closures behind the return literal. |
| `deepLinkRouteNotice.ts` | The sentence for a `?route=` hint this build will not open — switched off, or not linkable on its own — and silence for a name the route vocabulary does not know. |
| `startupSchemaNotice.ts` | The one banner slot's precedence rule: a live error wins, the newer-database warning returns when it clears, and one Dismiss press clears only what is on screen. |
| `useAlertDismissals.ts` | Ignore task ids, clear one species' alert group, dismiss the species memo. |
| `useSpeciesDataActions.ts` | Whole-snapshot species actions that are not backup or migration: seeding, the three purges, clear-keeping-species and factory reset. |
| `useMemoAndTaskActions.ts` | The memo and task wiring cluster moved out of the store body: `openAllSpeciesMemo`, `setRouteWithMemoReset` and `useTaskCalendarActions` behind one positional call returning `[openAllSpeciesMemo, setRouteWithMemoReset, task]`; the store reads `task.*` in its return literal. |
| `useTaskCalendarActions.ts` | Chore writes, .ICS export and Google Calendar connect/sync/fallback. |
| `useCloudSyncActions.ts` | Cloud app-folder settings patch, token adoption, disconnect, PKCE start. |
| `importDownloadedBackupCopy.ts` | Lazy device-file opener for Local Backups: verifies a whole `.vault.zip` checksum before storing bytes under their own name; refuses cut, edited or wrong-kind files in one plain sentence; kept out of boot so the entry chunk stays under its ceiling. |
| `useOpfsVaultActions.ts` | Save, describe, download, delete, restore-by-key. |
| `useRollingBackupActions.ts` | Rolling IndexedDB snapshot restore and delete. |
| `useOpfsColdOffload.ts` | Move animals out of the live barn into a zipped cold-store bundle, and back. |
| `useSyncConflictResolution.ts` | Apply the chosen side, merge operations, mark resolved (single or whole queue). |
| `useSyncConflictDismissal.ts` | Quiet sibling of resolve: mark resolved without changing data. |
| `usePhotoCache.ts` | The bounded LRU photo cache, its four loaders and ref helpers. |
| `useBackupReminderActions.ts` | Record a successful export, snooze the reminder. |
| `useSpeciesProfileWrites.ts` | Target-weight curve, memo pad and species removal: rev bump, adapter write, outbox diff, reload, toast; removal adds the records/last-species guards, a safety snapshot, and clears the pin and the active species. |
| `useSettingsActions.ts` | `updateSettingsInternal` / `updateSettings` / `togglePinSpeciesLanding`: merge the patch, bump the rev, persist, record the outbox diff, and update both the snapshot ref and the rendered tree. |
| `useSpeciesOrdering.ts` | Reorder species cards (one batch profile write) and the species-hub blocks; both move directions come from one pure `moveItemInOrder` helper instead of two copies. |
| `useSpeciesBackupAndMigration.ts` | Download one species as a dated ZIP (the rendered snapshot, hydrated, built off-thread) and migrate selected animals or a whole species: safety snapshot, one snapshot replace, the whole outbox delta, selection cleanup. |
| `useEntityAdapters.ts` | The animal, photo and cage write paths in one place: the three adapter facades (`animalsCrudAdapter`, `photoMutationAdapter`, `entityCrudPorts`), the `useAnimalsCrud`/`usePhotoMutations` calls, the two conflict-alert acknowledgments, cage save/delete and `assignAnimalToCage`. The three actions with logic of their own are plain port-driven functions, so tests need no React renderer. |
| `useBreedingAndTasks.ts` | Log or update a breeding (with its chore cascade) and save a chore, including the calendar hand-off a new dated chore triggers: Google Calendar when online and configured, otherwise the `.ICS` download. The two functions with logic of their own are plain port-driven functions. |
| `useAnimalAndBreedingActions.ts` | The animal and breeding wiring cluster moved out of the store body: calls `useEntityAdapters` (animals, photos, cages) and then `useBreedingAndTasks` (breeding cascade and task save) in that order with positional arguments, and returns `[entity, breeding]`; the store reads `entity.*`/`breeding.*` in its return literal and `entity.entityCrudPorts` for later slices. |
| `useCareLogActions.ts` | Log a care entry and cascade its weight/show-leg onto the animal, save a Barn Bench batch, delete an entry. Takes a four-method adapter port, so a test supplies plain functions instead of the 86-member `StorageAdapter`. |
| `useShowAndFeedActions.ts` | Show placement with its leg deltas and feed batches/allocations: save, delete, the feed-tag biosecurity auto-purge, and its trigger (the once-per-session ref plus 2.5 s effect moved out of the store body unchanged in W1 P4). |
| `useDiagnosticsMaintenance.ts` | Photo footprint and orphan/full-res pruning, photo re-optimization, the database health scan and repair, connection reset and cache recovery — each write behind a safety rolling backup, through a narrow adapter port. |
| `useSpeciesSelection.ts` | The species-isolated view every screen consumes: the selector pass (empty on non-species routes), the herd conflict counts and the COI figure for the shown animal. The three builders are plain functions. |
| `useBackupExports.ts` | Backup reminder status plus the two shared export paths: `hydrateSnapshotForExport` (write-queue wait, blank-target fallback, photo hydration) and `saveSafetyRollingBackup` (rolling, OPFS and native copies). The native bridge is optional. |
| `usePedigreeLookup.ts` | The ancestor lookup for pedigree screens: adapter recursion, snapshot breadth-first fallback, the LRU of resolved parents and the OPFS cold store fill (one read per key per session), plus the branch-ancestor check. |
| `collectionActionDeps.ts` | The port bundle every collection-action family takes; `useCollectionActions` re-exports its type from here. |
| `collectionFinanceActions.ts` | Ledger entries, processing batches and youth project books. |
| `collectionClientRegisterActions.ts` | Client contacts, the waitlist and animal reservations, including the linked-waitlist cascade. |
| `collectionLogActions.ts` | Wool harvests, mileage trips and journal entries. |
| `collectionJudgeNotebookActions.ts` | Judge clubs, assignments and expenses. |
| `collectionCrmReminderActions.ts` | The master task a CRM follow-up reminder creates. |
| `collectionBackupImportActions.ts` | The JSON and archive backup installers behind a restore. |
| `useCollectionActions.ts` | The record collections that share one shape — ledgers, processing logs, project books, contacts, waitlists, reservations, wool, mileage, journal, judges — plus JSON/ZIP backup import and the reservation sale hand-off. |
| `useBackupFileTransfers.ts` | The four file entry points: platform import apply (merge plus conflict flags), SQLite export with the empty-database guard, pre-restore inspection and the import that writes a safety rolling backup before replacing the workspace. |
| `useStorageStatus.ts` | The storage panel: status check, OPFS temp purge, the vault and cold-store listings settled together, and the persistent-storage request with both of its answers reported. |
| `useStartupHydration.ts` | Boot: the load with its rolling-backup and sample-snapshot recovery, the pure first-screen landing decision (scanned link, route hint, pinned species), and the deferred probes that must not block first paint. |
| `useSnapshotReload.ts` | Reload: the full reload that is the slice-core `reloadFromAdapter` port (or a patched snapshot from the rows a save already persisted), the silent reload for cross-tab commits and freeze resume with applied-epoch de-duplication, the prior-use sentinel, and the photo/ancestor trim on hide. Selection re-validation is pure (`retainIfPresent`, `reconcileActiveSpecies`, `reconcileReloadSelections`). |
| `snapshotWritePatch.ts` | `SnapshotWritePatch` and `applySnapshotWritePatch`: inserts or replaces the rows a save just wrote in the open snapshot, in the same collection order as the SQLite readers, so a known save skips a full workspace re-read. |
| `useIdleMaintenance.ts` | Background housekeeping: the monthly OPFS vault backup and the export canary, scheduled on idle, visibility-guarded and pausable. `shouldRunIdleMaintenance` names the four conditions that must all hold. |
| `useWorkspaceShellEffects.ts` | Shell effects: the diagnostic-route log, the Google Calendar listener (only in `google_calendar` mode), route-gated sync-outbox hydration (`usesSyncOperationsRoute`), theme class and CSS variables, and the five-second status auto-clear. |
| `useCloudOAuthCallbackEffect.ts` | The OAuth return trip: consumes the PKCE callback once per mount, refreshes the cloud-sync panel, names the connected app folder (or shows the provider's refusal) through `cloudSyncProviderLabel`, and clears the background sync timer on unmount. |
| `useSyncOutbox.ts` | The outbox's own books: the retention bound applied on every full rewrite, the per-entity revision index (rebuild, merge, one-time hydration from IDB) and `nextEntityRev`. Called first, before any slice, so the index is ready when a write asks for the next revision. |
| `useStorePersistence.ts` | The persistence primitives moved out of the store body: `enqueueStoreMutation` (the serial write queue), `reportPersistenceFailure` (paused jobs, quota, memory and partial-save messages), `recordOutboxOps` (durable outbox write plus the in-memory mirror) and `clearLocalSyncAndBackupReminderState`. Refs and state setters are passed in; `useSyncOutbox`, `notify`, the `setStorageWriteHandlers` effect and the `useStorageStatus` wiring stay in the store at the same points. |
| `useSyncActions.ts` | Everything that moves a workspace between devices or brings one back: the delta import and P2P outbox reconcile, cloud app-folder sync and its manual/retry controls, pre-upgrade backup, backup-folder connect, the archived herd bundles and the wiped-storage recovery. |
| `useBackupRestoreSlice.ts` | The backup, restore and wipe seam: one call that wires `useSyncActions` and `useBackupFileTransfers` with their dependency objects and keeps the `scheduleBackgroundCloudSync` ref current. Same returned names, so the store contract does not move. |
| `animalCrudUnits.ts` | Archiving, restoring and deleting animals with one stub left behind for pedigrees; every changed row gets a `_rev` bump and outbox operation, and a delete takes a safety snapshot first. |
| `animalUndo.ts` | Lazy archive/restore undo action, loaded only when Undo is pressed on an archive batch. |
| `benchEntryRevert.ts` | Lazy Bench-entry revert action, loaded only when Undo is pressed on a Bench save; atomically reverts only if every created care log and animal revision still match. |
| `backupExportUnits.ts` | Makes a snapshot export-ready by hydrating its photos, and writes the rolling, OPFS and native safety copies. |
| `backupFileTransferUnits.ts` | The three SQLite file transfer actions: export the database with the empty-file guard, inspect before restore, and restore after a safety rolling backup. |
| `collectionArchiveBackupImport.ts` | The archive backup import door of the collection actions. |
| `collectionBackupImportPorts.ts` | The ports both backup import doors share, and the step that puts offloaded animals from a backup back into storage. |
| `collectionJsonBackupImport.ts` | The JSON backup import door of the collection actions. |
| `collectionReservationSale.ts` | Completes a reservation sale from the collection actions. |
| `diagnosticsMaintenanceUnits.ts` | Photo housekeeping: measure the photo footprint, remove orphan photos, re-encode oversized photos and compact full-resolution payloads, each destructive step behind a safety rolling backup. |
| `entityWriteActions.ts` | The two conflict-alert acknowledgments and moving an animal to a cage label, as revisioned animal writes that also recompute the row's conflict summary. |
| `opfsVaultUnits.ts` | The vault storage primitives, the lookup-by-key helper and the restore migration note. |
| `snapshotReloadActions.ts` | The two reload actions — a full reload from the database and a quiet reload after another tab saves — as plain async functions over ports that never write to the adapter. |
| `speciesBackupMigrationUnits.ts` | Download a dated ZIP backup of one species, hydrated off-thread from the rendered snapshot. |
| `speciesDataActionUnits.ts` | Actions that load sample herds and finish Getting Started, with pure builders behind dynamic imports. |
| `syncBackupFolderActions.ts` | The verified pre-upgrade backup and the Backup Sync folder controls. |
| `syncCloudActions.ts` | The cloud app-folder sync: its schedule, manual run, retry and warning dismissal. |
| `syncColdStoreActions.ts` | Restoring, downloading and deleting offloaded animal bundles, plus the wiped-storage recovery reset. |
| `syncDeltaActions.ts` | Applying sync operations that arrive from another device, over LAN or from the cloud folder, and building the local delta file to send. |
| `taskCalendarUnits.ts` | Ticking off, rescheduling, escalating and deleting chores — each a single task write with its outbox diff. |
| `useCageLocationActions.ts` | Saving and deleting a cage location through the shared CRUD controller. |
| `useSnapshotReloadWatchers.ts` | The listeners that keep the open barn in step with other tabs and the file system, and trim memory when the tab hides. |
| `workspaceShellEffectsUnits.ts` | The route-driven shell effects: the Google Calendar auth listener and the sync outbox hydration/release. |
| `showAndFeedActionUnits.ts` | Port-driven action functions for saving and deleting shows, show leg deltas, feed batches and feed allocations, plus the feed-tag auto-purge. |
| `speciesSampleActionUnits.ts` | Port-driven sample and purge action units: seeding sample data, removing sample data, deleting species records and restoring factory defaults. |
| `useWorkspaceStoreDataAccess.ts` | The store hook that packs the read-side data access and selector helpers screens receive. |
| `useWorkspaceStorePersistence.ts` | The store hook that wires the save queue and persistence-failure reporting. |
| `useWorkspaceStoreSpeciesView.ts` | The store hook that computes the species-isolated view, conflict counts and COI figure for the shown animal. |
| `useWorkspaceStoreStartup.ts` | The store hook that runs startup hydration, shell effects and first-screen landing selection. |
| `useWorkspaceStoreState.ts` | The store hook that creates the React state, refs and setters shared by the slices. |
| `workspaceStoreConcerns.ts` | Workspace route history: keep the screen address and the phone's Back button in step with the app's own history stack, including opening and closing an animal profile. |

## What stays in the store

Slicing stops at the contract. `useWorkspaceStore.ts` is finite on purpose: after the last
sub-hook was extracted it holds 1,711 lines and nothing else, in five groups.

1. **Store shell** — refs, routing history, notice and selection state, and the memory-pressure
   effect. The state lives here because the return literal exposes it.
2. **Persistence wiring** — the one call into `useStorePersistence.ts`, which now owns
   `enqueueStoreMutation`, `reportPersistenceFailure`, `recordOutboxOps` (with the retention bound
   through `useSyncOutbox`) and the local sync-state reset. The store keeps the refs and state those
   primitives close over, plus `useSyncOutbox`, `notify`, the `setStorageWriteHandlers` effect and
   the `useStorageStatus` wiring, so ordering is unchanged.
3. **`sliceCorePorts`** — one memo, built once per render, that every slice is handed. It stays in
   the store because passing it through a slice would make that slice the owner of the bundle's
   order.
4. **Wiring calls** — one `const { … } = useSomething({ …sliceCorePorts, … })` per slice, top to
   bottom in dependency order. Adding a slice adds a call here and a row to the map above.
5. **The return literal** — the 205-key contract. Frozen by
   `src/hooks/__tests__/storeContract.keys.json` and `npm run verify:contract`.

Judgement call for the next extraction: if the code you want to move owns state, sits in one of the
five groups, or exists only to build the return object, it stays. If it is a policy, a write
sequence, a listener or a memoised selector, it belongs in its own file.

## Rules

1. **Never add a restore path.** New restore sources call `runDestructiveRestore` and supply only
   their own decode and source-specific step. Restores go through `enqueueStoreMutation`.
2. **Never call an `*Unqueued` variant from UI.** They exist for the queue itself and for tests.
3. **Keep the key set stable.** Facades may be regrouped; keys may be added; renaming or removing one
   is a breaking change that needs a contract changelog entry.
4. **Invalidate selectors on replacement.** Anything that swaps the whole snapshot must call
   `invalidateSpeciesSelectorCache()` before the replacement is visible.
5. **No type escapes.** No `as any`, `@ts-ignore` or `@ts-expect-error`; the facades are meant to
   catch a stale key at compile time.
6. **No new React dependency in policy modules.** If it does not need hooks, it belongs in a plain
   `.ts` file like `photoCacheBudget.ts`.
7. **`backupVault` stays on its dynamic import.** Making it static reintroduces the chunk cycle that
   `verify:chunks` catches.
8. **No new body in the store.** A hook body or callback longer than 80 lines belongs in
   `src/hooks/workspaceStore/`; `storeSliceBoundary.test.ts` fails on it, beside this README's own map.

## Verification

```bash
npm run verify:contract   # key count + snapshot hash match the contract doc
npm test -- src/hooks/__tests__   # contract, CRUD, restore ordering, quota and property tests
npm run verify                     # full set, including layers and chunks
```

## Adding a sub-hook

1. Check it against *What stays in the store* above: a policy, write sequence, listener or selector
   qualifies; state, the port bundle, a wiring call or a return key does not.
2. Copy the shape of the smallest existing slice: a `@license` header that names the rule it protects,
   a `deps` parameter for shared ports, plain action functions, and no direct state ownership.
3. Wire it in `useWorkspaceStore.ts` and expose the same action names — the contract test will tell you if
   a key disappeared.
4. Add a facade key to the owning `Pick` if it is a genuinely new key.
5. Default the new behavior on: add a test beside `src/hooks/__tests__/` covering the happy path and
   one rejected write (the queue must survive it).

- `paintBeforeWrite.ts` — `nextPaint()`, the one-frame yield that lets a busy note paint before a synchronous write.
- `startupHydrationTypes.ts` — Shared types and dependency contracts for startup hydration slices.
- `startupLanding.ts` — Initial route and landing-state resolution after workspace startup hydration completes.
- `startupLoad.ts` — Startup database/snapshot loading sequence called during workspace hydration.
