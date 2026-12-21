SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Code review: hooks tests (R3 hooks), 2026-12-20

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Read-only review of every test file under `src/hooks` on fresh `origin/main` `550bdd881` (2026-12-20). `src/hooks` holds **188 files** (2,018,328 bytes, about 2.02 MB). The test folders hold **116 files**: **113 test files** (`*.test.ts` / `*.test.tsx`) plus 3 support files (`storeContract.keys.json`, `support/memoryStorageAdapter.ts`, `support/newerSchemaDatabase.ts`). The 113 test files declare **1,369** tests (Vitest reports 1,369 cases passing on this tree). This round proves which tests earn nothing; no test or source file was changed.

### Counts at the top

| Decision | Files | Tests in those files |
| --- | ---: | ---: |
| 1 Earns its place | 110 | 1,360 |
| 2 Earns nothing | 3 | 9 |
| 3 Broken or blind | 0 | 0 |
| **All test files** | **113** | **1,369** |

**Whole-file leftovers:** 3 files hold only type 2 tests and can go whole, saving **9 tests**. Type 3 tests: **0** — a global scan found no `.skip`, `.only` or `.todo` tests, no inline or file snapshots, no `expect(true)`, and no test file without an assertion. No file is mixed type 2 + 3 without a type-1 test, so every leftover file is type 2.

**Classification rule:** a file is **1 Earns its place** when at least one test would fail if the behavior it covers broke; **2 Earns nothing** when every test only repeats another test, asserts visible output/style/constant data, or checks a mock callback; **3 Broken or blind** when no test earns its place and at least one test passes no matter what the code says, is skipped, or reads a snapshot nobody reads. A file is deletable whole only when every test in it is type 2 or type 3. A file kept as type 1 can still hold a weak row; those rows are noted in parentheses and are not deletion candidates this round.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Fresh branch from `origin/main` `550bdd881`; every `src/hooks/**/*.test.ts(x)` collected; the 3 support files in the test folders are not test files.
- Counts from `grep -E '^\s*(it|test)(\.(skip|only|todo|concurrent|each))?\s*\('` = 1,369 declarations; `npx vitest run src/hooks` reports 1,369 passed, 0 failed.
- Global scans for `.skip`/`.only`/`.todo`, snapshots (`toMatchSnapshot`, `toMatchInlineSnapshot`, `__snapshots__`), `expect(true)` and files with no `expect` found no type 3 candidate.
- Six chunk reviews covered 19, 19, 19, 19, 19 and 18 files; type 2 proofs were checked directly against the test and source lines. Many `*Residuals` and `*Arms` suites cover distinct branches, so they stay type 1; weak rows inside staying files are named in the Group 1 table.
- Three whole-file type 2 candidates were read and confirmed against their source (`slicePorts.ts`, `syncStateSlice.tsx`, `storeFacades.ts`). No test or source file was changed.

### Group 1 — Earns its place (110 files, 1,360 tests)

| File | Tests | What it protects |
| --- | ---: | --- |
| `src/hooks/__tests__/alertDismissals.test.ts` | 11 | Protects alert-dismissal key normalisation, ignored-id dedupe, silent settings updates, and empty/no-snapshot guards. |
| `src/hooks/__tests__/animalsCrud.test.ts` | 28 | Protects save, archive, batch-delete and single-delete actions: parent-date guards, revision/timestamp bumps, photo attachment, outbox/safety writes, failure and quota reporting. |
| `src/hooks/__tests__/animalsCrudResiduals.test.ts` | 21 | Protects concurrent-edit conflict merge, forced overwrite, parent-link sex/species guards, fallback snapshot, primary-photo and genotype handling, archive transitions and empty-snapshot delete guards. |
| `src/hooks/__tests__/backupExports.test.ts` | 5 | Protects export refusal before load, live-snapshot fallback, native-bridge absence, and safety backup writing rolling plus OPFS copies and refreshing vault. |
| `src/hooks/__tests__/backupExportsResiduals.test.ts` | 13 | Protects backup photo hydration, pending-write rejection tolerance, native bridge refusals and size dehydration, backup notes, and backup status precedence (1 of 13 tests asserts hook key shape). |
| `src/hooks/__tests__/backupFileTransfers.test.ts` | 7 | Protects SQLite export/import: blocks an empty export, waits for the write queue, writes a safety backup first, strips reminder bookkeeping, keeps restore failures visible. |
| `src/hooks/__tests__/backupImportController.test.ts` | 10 | Protects installImportedSnapshot: safety-backup order, merge/replace bookkeeping, cold-store restore, duplicate-tattoo alert, and no-snapshot guard. |
| `src/hooks/__tests__/backupReminder.test.ts` | 11 | Protects backup reminder snooze parsing/writes, last-backup metadata round-trip, corrupt/blocked storage fallbacks and snooze deadline math (1 of 11 pins key constants). |
| `src/hooks/__tests__/backupReminderActions.test.ts` | 7 | Protects backup export metadata/fingerprint persistence and snooze timing, including local-only behaviour before a snapshot loads. |
| `src/hooks/__tests__/backupSyncFolderActions.test.tsx` | 10 | Protects Backup Sync folder connect, re-authorize, disconnect and sync-now actions: success/error messages, flush branch choices, no false sync claim. |
| `src/hooks/__tests__/backupTransfersResiduals.test.ts` | 13 | Protects backup transfer leftovers: SQLite export/import refusals, platform import sample purge and conflict alert, vault mirror ceilings, rolling-backup wrappers and storage fallbacks (2 thin environment/wrapper checks). |
| `src/hooks/__tests__/breeding.test.ts` | 48 | Protects breeding log/outcome actions, chore cascades and shifts, kit creation/updates, palpation outcomes, validation refusals, deletes and kindling date checks. |
| `src/hooks/__tests__/breedingAndTasks.test.ts` | 7 | Protects task save trimming/payload, Google Calendar vs offline ICS delivery, and offline export guards/counts/prefix. |
| `src/hooks/__tests__/breedingResiduals.test.ts` | 18 | Protects breeding no-parent refusal, quick-parent creation, optional-field preservation, post-birth chore shifts, miss handling and snapshot-gone refusals (1 of 18 only checks callback surface). |
| `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx` | 25 | Protects calendar export delivery modes, Google connection/refresh/sign-out, sync confirmation, partial/total/offline fallbacks and error messages. |
| `src/hooks/__tests__/calendarImportTaskDedupe.test.ts` | 3 | Protects calendar import chore dedupe: repeated pairing skips existing cascaded tasks, adds only missing ones, writes all when the flag is off. |
| `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts` | 32 | Protects Bench write guards/BCS tagging, chore ICS/share/download failures, breeding cascade adapters, feed allocation/purge guards, reservation/alert/collection-log refusals (3 callback-surface tests repeat earlier cases). |
| `src/hooks/__tests__/careLogActions.test.ts` | 12 | Protects care log add/delete and Bench commit: weight and leg cascade, pre-birth/future date refusals, outbox/reload counts and failure reporting. |
| `src/hooks/__tests__/cloudOAuthCallbackEffect.test.tsx` | 5 | Protects cloud OAuth callback effect: Android bridge result, provider success/refusal, non-callback no-op, background timer cleanup. |
| `src/hooks/__tests__/cloudSyncActions.test.ts` | 10 | Protects cloud sync settings persistence, token accept/reject enabling, disconnect clearing, PKCE redirect order and failure propagation (1 of 10 pins provider label strings). |
| `src/hooks/__tests__/coldStoreBundles.test.tsx` | 9 | Protects restore, download and delete of offloaded herd bundles: merge results, stub-link clearing, active restore, archive retention and read/delete failure messages. |
| `src/hooks/__tests__/coldStoreMigrationNotice.test.ts` | 2 | Protects rejected cold-store migrator import: emits failed notice through startup hydration and leaves old OPFS files untouched with no cold index. |
| `src/hooks/__tests__/collectionActions.test.tsx` | 34 | Protects collection builders, defaults and cleanup, outbox tombstones, waitlist cascade, JSON/ZIP import messages and failure paths through the real entity controller. |
| `src/hooks/__tests__/deepLinkRouteNotice.test.ts` | 13 | Protects deep-link startup notices: hidden/link-only/unknown route explanations plus hydration routing for accepted, refused and pasted paths (6 of 13 helper-only tests map messages/paths). |
| `src/hooks/__tests__/deferredMaintenanceEffects.test.tsx` | 4 | Protects deferred parent-link repair persistence, old resolved-conflict pruning, storage verdict, and cross-tab silent reload/species fallback (1 of 4 only checks boolean status). |
| `src/hooks/__tests__/deleteAnimalInUse.test.tsx` | 20 | Protects delete-in-use stub markers, safety backup ordering/failure, usage counts, archive availability, certificate/pedigree marker reads, backup/merge/vault round trips. |
| `src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx` | 7 | Protects delta operation merge idempotency/refusal and wiped-recovery rebuild/OPFS restore status, snapshot and error paths. |
| `src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx` | 18 | Protects diagnostics and cleanup actions: health scan/repair, connection reset, cache purge/recovery backup, sample seeding, testing-data delete, clear-all and factory reset. |
| `src/hooks/__tests__/diagnosticsMaintenance.test.ts` | 18 | Protects database/photo diagnostics: health scan, footprint hydration, thumbnail compaction, orphan cleanup, reset/rebuild fallbacks and cache-purge recovery (3 of 18 assert only not-null). |
| `src/hooks/__tests__/diagnosticsMaintenanceResiduals.test.ts` | 11 | Protects empty-workspace maintenance results, hydrated zero-result pruning, photo re-encode/no-shrink/write+reload, health repair writes/failure, and pre-purge backup/fallback (1 of 11 only checks function types). |
| `src/hooks/__tests__/entityAdapters.test.ts` | 14 | Protects entity adapter actions: conflict ignore/restore attention rules, outbox writes, cage assignment trimming/unchanged skip/offloaded refusal and failure reporting. |
| `src/hooks/__tests__/entityAdaptersAndPhotoResiduals.test.ts` | 42 | Protects photo cache loaders, photo/cage/conflict mutations, adapter façades, OPFS vault wrappers and cold-store offload wrappers (many vault/photo cases overlap `opfsVaultActions` and `photoCache`; two wrappers assert only spies/truthiness). |
| `src/hooks/__tests__/entityCrudController.test.ts` | 10 | Protects shared entity CRUD controller: identity/revision/timestamp creation, queue serialization, outbox diffs/tombstones, update diffing and write-failure labels. |
| `src/hooks/__tests__/firstRunWizard.test.ts` | 3 | Protects the first-run wizard routing rule: fixed Home route, wizard shown on every route while setup is unfinished, hidden after setup. |
| `src/hooks/__tests__/idleMaintenance.test.ts` | 4 | Protects idle backup predicate requiring loaded workspace, OPFS support and no wiped-recovery flag. |
| `src/hooks/__tests__/idleMaintenanceEffect.test.tsx` | 10 | Protects idle backup and canary effect: scheduling, pause/failure quiet paths, canary warning, hidden-tab and in-flight guards, timer fallback, unmount cancel. |
| `src/hooks/__tests__/loadedStoreSaveWrites.test.ts` | 2 | Protects loaded-store bundled writes: weigh-in plus animal weight and breeding plus quick parents/cascaded chores save in one adapter call and patch the snapshot. |
| `src/hooks/__tests__/newerSchemaNotice.test.ts` | 7 | Protects newer-schema boot notice wording/result/hydration channel, current-schema silence, separate corruption channel, and stale-notice clearing. |
| `src/hooks/__tests__/newerSchemaNoticeStore.test.ts` | 2 | Protects store-level newer-schema boot notice: warning text in errorMessage, clear on Dismiss, empty for the current schema. |
| `src/hooks/__tests__/opfsColdOffload.test.ts` | 9 | Protects cold-store offload: bundle save/replace/selection cleanup/counts, singular wording, empty/unavailable/ineligible refusals, read/zip/quota failures and enqueue wrapper (1 of 9 only checks queue wrapper order). |
| `src/hooks/__tests__/opfsVaultActions.test.ts` | 24 | Protects OPFS vault backup describe/save/restore/download/delete: mutation-queue safety order, schema migration note, rolling-vault fallback and error reporting (some cases overlap `entityAdaptersAndPhotoResiduals` and `rollingBackupActions`). |
| `src/hooks/__tests__/outboxFailureHonesty.test.tsx` | 1 | Protects outbox queue failure keeping the mirror empty, raising the failure toast, and still letting the primary snapshot save land. |
| `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx` | 6 | Protects paused-write reporting, low-memory save message, full-device message, and 80% heap photo-cache clearing. |
| `src/hooks/__tests__/pedigreeAndCollectionResiduals.test.ts` | 18 | Protects residual hook arms for judge notebook, client register, finance, backup import and pedigree lookup: refusals, updates, waitlist cascade, cache eviction and missing-snapshot guards. |
| `src/hooks/__tests__/pedigreeLookup.test.ts` | 9 | Protects pedigree branch checks and neighborhood loading: SQL delegation, fallback parents, depth clamp, ancestor cache, offloaded bundle read/error and blank guards. |
| `src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx` | 7 | Protects pedigree neighborhood loading: depth bounds/dedup, adapter query path, OPFS offloaded ancestor hydration and unreadable-bundle fallback. |
| `src/hooks/__tests__/persistenceFailureReporting.test.tsx` | 3 | Protects the real persistence failure reporter: quota/generic save messages, diagnostics payload, cloud scheduler failure isolation. |
| `src/hooks/__tests__/photoCache.test.ts` | 14 | Protects photo-cache lookup order and namespaced fallback for animal, feed-tag and ledger-receipt photos, batch dedupe/cap/failure, and cache ref helpers (some overlap with `entityAdaptersAndPhotoResiduals`). |
| `src/hooks/__tests__/photoCacheBudget.test.ts` | 5 | Protects photo cache budget policy: tier boundaries, scaling, upper cap, non-finite fallback and monotonic budgets. |
| `src/hooks/__tests__/photoMaintenanceActions.test.tsx` | 7 | Protects photo footprint analysis, orphan removal/no-write guard, preset-fit no-op, thumbnail payload compaction and status counts. |
| `src/hooks/__tests__/photoMutations.test.ts` | 15 | Protects photo mutations: batch add/metadata-only ops/primary uniqueness, primary swap revision bumps, caption trim, delete promotion and write-failure handling. |
| `src/hooks/__tests__/platformImportApply.test.tsx` | 10 | Protects platform import write: merges with the live barn, flags conflicts, reorders and opens imported species, reports exact counts, rolls back on failure, round-trips 293 animals. |
| `src/hooks/__tests__/reservationSale.test.ts` | 4 | Protects reservation sale completion: four-row write order, single outbox record, ledger/animal opt-outs, unknown id and failed-write reporting. |
| `src/hooks/__tests__/restoreOrchestrator.test.ts` | 15 | Protects destructive restore safety order, settings bookkeeping, wiped/empty skips, row/checksum verification, rollback, busy note, selector-cache flush and failure rethrow. |
| `src/hooks/__tests__/rollingBackupActions.test.ts` | 7 | Protects rolling restore safety order, backup bookkeeping strip, safety-snapshot skips, missing-backup stop, failure reporting and delete refresh. |
| `src/hooks/__tests__/sampleParentChildCrud.test.ts` | 5 | Protects `saveAnimalAction` sample-managed tagging from a sample sire/dam, preserved marker on built-in sample edits, and linked-child tagging. |
| `src/hooks/__tests__/saveFailureNoticeWiring.test.tsx` | 2 | Protects real store save-failure notice/scope/error text, success clearing and banner dismissal clearing. |
| `src/hooks/__tests__/settingsActions.test.ts` | 9 | Protects settings actions: patch persistence/diff/outbox/revision, silent updates, pedigree depth mirror, failure rollback and species landing pin toggling (1 of 9 only checks write-queue wrapper). |
| `src/hooks/__tests__/showAndFeedActions.test.ts` | 20 | Protects show save/leg cascades/delete, feed lot normalisation/delete cascade, allocation stock deduction/restore/guards, and tag-photo purge window/index/failure paths. |
| `src/hooks/__tests__/snapshotReload.test.ts` | 8 | Protects retained selections, active-species reconciliation and reload selection pruning. |
| `src/hooks/__tests__/snapshotReloadResiduals.test.ts` | 14 | Protects reload light snapshot/cache clearing, silent reload reconciliation/fallback ops, cross-tab subscription, prior-use sentinel, freeze trim/visible reload and unmount cleanup (1 of 14 only checks callback identity). |
| `src/hooks/__tests__/snapshotWritePatchArms.test.ts` | 5 | Protects `applySnapshotWritePatch` ordering and upsert behavior for animals, care logs, breedings and tasks, plus unchanged references for an empty patch. |
| `src/hooks/__tests__/speciesAdminWrites.test.tsx` | 7 | Protects species removal guards/refusal counts, last-species refusal, empty-species removal with active species/route fallback, animal migration results/errors. |
| `src/hooks/__tests__/speciesBackupAndMigration.test.ts` | 7 | Protects species ZIP backup binders gate/payload, plus migration safety backup, species rewrite, outbox delta, selection clearing and failure result. |
| `src/hooks/__tests__/speciesBackupBinderGate.test.ts` | 2 | Protects species backup binder-module gate: `includeBinders` wiring and real ZIP contents/names with binder export on and off. |
| `src/hooks/__tests__/speciesDataActions.test.ts` | 31 | Protects species data actions: selective/testing/full purges, migration, sample seed/removal rules, selection clearing, preserved keeper records and Getting Started completion. |
| `src/hooks/__tests__/speciesDataActionsResiduals.test.ts` | 18 | Protects species data residual arms: backup export options, purge photo-cache retention/selection clear, migration/snapshot guards, sample seeding/removal, Getting Started empty/import finishes and factory reset (some guards repeat other suites; several wrappers assert call counts). |
| `src/hooks/__tests__/speciesOrdering.test.ts` | 8 | Protects species ordering helpers/actions: move boundaries/immutability, persisted sort order, failure reporting and normalised hub block order. |
| `src/hooks/__tests__/speciesProfileActions.test.ts` | 5 | Protects species profile save, rename cascade across species-addressed records/settings, new profile id/order, and failure reporting. |
| `src/hooks/__tests__/speciesProfileWrites.test.ts` | 13 | Protects species profile writes: normalized target curves, sanitized memo save and unchanged skip, guarded species deletion with safety backup/pin clear/active-species move. |
| `src/hooks/__tests__/speciesSelection.test.ts` | 10 | Protects species base-data isolation and archived task retention, conflict summary duplicate detection, COI animal selection and route classification (one constant route check adds little). |
| `src/hooks/__tests__/speciesSelectors.test.ts` | 19 | Protects species selector caching/filtering: revision signature invalidation, dataset generation, species scoping, sort order and photo index buckets. |
| `src/hooks/__tests__/speciesSelectorsAndOrderingResiduals.test.ts` | 29 | Protects species selector cache eviction/invalidation, per-collection sort comparators/tie-breaks, ordering/profile/migration write guards and hook wrappers (3 placeholder tests only assert `typeof`; migration guards overlap earlier suites). |
| `src/hooks/__tests__/speciesSwitch.render.test.tsx` | 2 | Protects real workspace store species switching: swaps active sliced data, clears prior animal selection, restores original rows when switching back. |
| `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx` | 19 | Protects SQLite export cross-check/refusal, restore inspection/import seams, deep-link/popstate/pinned routing, cross-tab/wipe/corruption recovery signals. |
| `src/hooks/__tests__/startupAndShellResiduals.test.ts` | 21 | Protects route memory, keyboard inset, route title/meta head tags, settings failure reporting, reload revalidation, no-snapshot bulk guards, sample-data task preservation and oversized-photo skip (1 of 21 only checks boolean type). |
| `src/hooks/__tests__/startupHydration.test.ts` | 10 | Protects startup landing from deep links, route hints, setup state and pinned species; recovery from a rolling backup and wiped-recovery sentinel preservation. |
| `src/hooks/__tests__/startupHydrationArms.test.ts` | 21 | Protects startup landing fallbacks, newer-schema/empty/error recovery paths, kit promotion, slow-boot/corruption notice order, reload route restore and deferred probe/unmount guards. |
| `src/hooks/__tests__/startupHydrationRecovery.test.ts` | 4 | Protects startup recovery diagnostics, in-memory repair when disk re-save fails, health-scan failure handling, and deep-link cleanup refusal. |
| `src/hooks/__tests__/startupHydrationRemainder.test.ts` | 10 | Protects deep-link missing-target messages, crash recovery from a rolling backup, deferred conflict pruning/storage probe/repair, and post-unmount safety. |
| `src/hooks/__tests__/startupHydrationSingleBoot.test.tsx` | 1 | Protects one boot pass and one wiped-recovery decision when hook dependencies change identity mid-load. |
| `src/hooks/__tests__/startupSchemaNotice.test.ts` | 7 | Protects banner priority/dismissal matrix: live error beats newer-database notice, dismissed notice stays hidden, Dismiss clears only what is shown (1 test repeats the no-error case). |
| `src/hooks/__tests__/storageStatus.test.ts` | 5 | Protects storage/vault refresh failure isolation, temp purge refresh, status return/store, persistent-storage grant and fallback messages. |
| `src/hooks/__tests__/storeContract.test.ts` | 3 | Protects the `useWorkspaceStore` public key contract: parser sanity, no duplicate keys, and no silent added/removed export against the snapshot. |
| `src/hooks/__tests__/storeNoticeActions.test.ts` | 5 | Protects store notice/conflict-locate actions: clears only the visible banner slot and locates conflicts with optional species switch plus selection clear; assertions are branch-choice spy checks. |
| `src/hooks/__tests__/storePorts.test.ts` | 4 | Protects serial mutation queue/continuation after rejection and monotonic per-entity revisions (2 of 4 only check defaults/pass-through). |
| `src/hooks/__tests__/storeSliceBoundary.test.ts` | 2 | Protects the workspace-store slice boundary gate: 80-line hook block ceiling with required inline blocks, and 20+ `sliceCorePorts` spreads plus the port bundle declaration. |
| `src/hooks/__tests__/syncActionsResiduals.test.ts` | 21 | Protects sync/cloud/cold-store/wiped action arms, conflict bulk resolve/dismiss wrappers, outbox retention/index, storage refresh unmount guards and slice provider refusals. |
| `src/hooks/__tests__/syncConflictBulkResolve.test.ts` | 5 | Protects bulk sync-conflict resolution: open/selected filtering, chosen-side payloads, single merge/save pass, no-op message and failure reporting. |
| `src/hooks/__tests__/syncConflictDismissal.test.ts` | 7 | Protects sync conflict dismissal: resolved copy timestamp, replace-only-matching list, save-before-state order, unknown-id no-op and write-failure propagation. |
| `src/hooks/__tests__/syncConflictResolution.test.ts` | 6 | Protects conflict resolution applying winning/losing operations with correct bookkeeping, unhydrated/unknown/no-snapshot guards, and failures left unresolved. |
| `src/hooks/__tests__/syncConflictSlice.test.ts` | 4 | Protects `selectOpenConflicts` filtering resolved entries, preserving order, returning a fresh array, and handling empty/all-resolved logs. |
| `src/hooks/__tests__/syncOrchestration.test.tsx` | 20 | Protects sync orchestration: P2P delta reconciliation/refusal, local delta payload, cloud sync/manual/background scheduling, pre-upgrade backup, prune warning, backup ZIP download/delete and wiped recovery. |
| `src/hooks/__tests__/syncRetention.test.ts` | 6 | Protects sync operation retention planning: age drops, cap oldest drops, timestamp/counter ordering, empty log and unparseable timestamp. |
| `src/hooks/__tests__/taskAndCareLogWrites.test.tsx` | 13 | Protects task completion/reschedule/escalation writes and failure messages, paired care-log weight/leg writes, and care-log delete behaviour. |
| `src/hooks/__tests__/taskCalendarActionsResiduals.test.ts` | 41 | Protects task/calendar hook arms: delivery routing/offline/module fallbacks, Google connect/refresh/disconnect answers, queued sync fallbacks, copy-link paths, task writes and escalation/delete refusals (1 of 41 checks hook key list). |
| `src/hooks/__tests__/twoTabsLeftovers.test.tsx` | 4 | Protects stale care-log, Bench, archive and cage writes keeping the newer field written by another tab. |
| `src/hooks/__tests__/twoTabsPhotos.test.tsx` | 3 | Protects stale-tab photo caption/set-primary conflict refusal and deleted-photo status notice. |
| `src/hooks/__tests__/twoTabsSameAnimal.test.ts` | 6 | Protects two-tab same-animal saves: conflict refusal, disjoint-field merge, distinct animals, one-click no-base merge and refusal, forced overwrite (3 overlap `animalsCrudResiduals`; one-click cases are distinct). |
| `src/hooks/__tests__/useBreedingResiduals.test.ts` | 24 | Protects breeding residual flows: hook surface, Google/offline calendar delivery, draft juniors, stillborn/weaned kit counts, lower-count refusal, birth/missed outcomes and delete without snapshot (1 checks key names; 1 conditional on `calls.length`). |
| `src/hooks/__tests__/useLastRouteMemory.test.ts` | 6 | Protects route-memory storage/resume policy: round-trips, Home memory, invalid/blocked-storage guards and reload/back-forward/standalone decisions. |
| `src/hooks/__tests__/useSpeciesReset.test.ts` | 3 | Protects the species reset effect on mount, on species change only, and using the current-render callback. |
| `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts` | 21 | Protects refused saves/deletes through wired ports, pre-hydration no-ops, real rolling/OPFS restore and cold-store selection clearing, plus route/memory edge arms (several edge tests assert only no error/status text). |
| `src/hooks/__tests__/utilsFeaturesAppResiduals.test.tsx` | 115 | Protects ES2018 shims/blob readers, Google Calendar auth/event client, CSV parser, print-stage CSS/markup sanitizer, web file share/download, route memory/chrome, keyboard inset and module hider IDs. |
| `src/hooks/__tests__/wipedStorageFreshStart.test.tsx` | 2 | Protects wiped-storage fresh-install silent boot/first-run wizard/boot log and startup crash notice on banner/log with `recovery_shown`. |
| `src/hooks/__tests__/workspaceShellEffects.test.tsx` | 12 | Protects route and outbox hydration gates, Google OAuth bridge/redirect handling, theme application, and status-banner timing/restart. |
| `src/hooks/__tests__/workspaceStoreActions.test.tsx` | 5 | Protects end-to-end workspace store mutations through the real hook: husbandry, CRM/ledger save/delete, route stack/back, species switch and settings/landing/hub-order updates. |
| `src/hooks/__tests__/workspaceStoreFacadeResiduals.test.tsx` | 11 | Protects store facade residual behavior: quota/memory/paused error wording, deep-link and popstate guards, pedigree preview depth persistence, notice clear and conflict-location controls. |
| `src/hooks/__tests__/workspaceStoreFacadeResiduals2.test.tsx` | 12 | Protects route stack trim/back/popstate, feed tag auto-purge scheduling/visibility, growth compare, canary dismiss, live error clear, species switch selection clear, and preview-depth no-rewrite. |
| `src/hooks/__tests__/workspaceStoreIntegration.test.tsx` | 7 | Protects the real store render loop: save/reload selectors, JSON replace restore, OPFS offload, conflict resolution, route address bar and goBack Home. |

### Group 2 — Earns nothing (3 files, 9 tests)

Every test in each file below is type 2; the proof names a representative test, its line, and the assertion lines. These files can be deleted whole (short list at the end).

| File | Tests | Test and line that proves it (type 2) |
| --- | ---: | --- |
| `src/hooks/__tests__/slicePorts.test.ts` | 4 | `lists exactly the keys the bundle carries` @ L56 compares `Object.keys(buildPorts())` with the constant `SLICE_CORE_PORT_KEYS` (L57-58) — a constant list check; `returns the bundle unchanged so the store can memoize one instance` @ L61 and `gives every restore path the same seven capabilities` @ L66 assert identity return (L63, L69-70) of one-line helpers; `serialises a slice write through the shared queue` @ L73 drives only the test's own injected `enqueueStoreMutation` fake (L77-89). The compile-time `CoreCovers`/`RestoreCovers` types at L13-21 are never used, so slice-deps drift is not checked. No guard, error path, state or production queue is exercised. |
| `src/hooks/__tests__/syncStateSlice.test.ts` | 3 | `counts every unwritten outbox row` @ L18 asserts `selectPendingOperationCount([...])` is 3 (L19) for a one-line `syncOperations.length` helper (`syncStateSlice.tsx:27-28`); `is zero for an empty outbox` @ L22 asserts `[]` gives 0 (L23); `does not mutate or copy the outbox` @ L26 asserts the result equals `outbox.length` and `outbox` still has length 1 (L28-29). No guard, error path, state or hook render is covered; `pendingOperationCount` is not asserted by another test. |
| `src/hooks/workspaceStore/__tests__/storeFacades.test.ts` | 2 | `hands every facade the live store, without copying it` @ L46 asserts `select(store) === store` for nine identity selectors (L49-61); `keeps each facade pointed at its own part of the store` @ L64 asserts nine method references match the same store object (L67-87). The facade field lists are compile-checked by `Pick<WorkspaceStore, ...>` and `WorkspaceStoreFacadeCoverage`; the selectors add no behaviour, so both tests only pin identity pass-through. |

### Group 3 — Broken or blind (0 files, 0 tests)

| File | Tests | Proof test @ line (type 3) |
| --- | ---: | --- |
| _None._ | 0 | No skipped/todo/only tests, no snapshots, no always-true assertions, and no test file without an assertion. |

### Files that could be deleted whole

3 files, **9 tests saved**. All three files were deleted on 2026-12-20 in commit `3e8084da3` (the review itself changed nothing):

- the `slicePorts` tests — 4 tests saved.
- the `syncStateSlice` tests — 3 tests saved.
- the `storeFacades` tests — 2 tests saved.

**Total saved: 9 tests in 3 files.** No fixes in the read-only review round; the deletion landed separately in `3e8084da3`.
