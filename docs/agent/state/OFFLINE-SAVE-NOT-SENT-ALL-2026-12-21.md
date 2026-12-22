SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# OFFLINE-SAVE-NOT-SENT-ALL — every save notice tells the truth when requests fail — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**The defect.** The first fix (`56df9b3e0`) made one care-log save say it stayed on this device. Every
other save notice still said `saved` or `logged` when requests failed and `navigator.onLine` stayed
`true`. The keeper could believe the work was sent when it was only on this device. The herd Bench
save was left alone on purpose last time.

**What the keeper sees now.** All save notices use the same rule as the care-log save. When requests
fail while the browser says online, the mobile banner shows `Unreachable or captive Wi-Fi — saving
locally.` with `Try again`, and each save notice says the work stayed on this device and was not
sent. Examples:
- Bench: `Saved Bramble on this device only. Not sent. Queue finished.`
- Herd edit: `Bram (ANIMAL-1) saved on this device only. Not sent.`
- Show leg: `Show leg saved on this device only. Not sent. Willow now has 2 legs.`
- Memo pad: `Rabbit memo pad saved on this device only. Not sent.`
- Task: `Done: Feed rabbits on this device only. Not sent.` (store saves say `Task saved on this
  device only. Not sent.`)
- Show: `Show "Spring Show" saved on this device only. Not sent.`
- Settings: `Workspace preferences saved locally on this device only. Not sent.`

**Plain words used.** `saved on this device only. Not sent.` Online notices keep the old wording, so
existing tests and copy do not change while the app is online.

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, `release.yml`, `deploy-pages.yml`,
the live repo `AskKim/Pedigree`, the keep-off list, and every ceiling or budget. `src/App.tsx`,
`src/main.tsx` and `index.html` stay locked and unchanged. No branch was deleted.

**Browser proof at 390x844 on the keeper build.** Build entry `assets/index-BC7wk3i5.js` (sha256
prefix `35b2146d0860`, `builtAt 2026-12-21T18:45:52.525Z`, `commit` `0c76ecdf`, base `/`, keeper
direction). Served a fresh copy of `dist/` on the chat preview host. Onboarded `Offline Truth Farm`,
Rabbit only, added `Bramble`. Then blocked requests with Playwright `route.abort()` while
`navigator.onLine` stayed `true`, and dispatched `focus` so the app's update check requests failed;
the banner showed `Unreachable or captive Wi-Fi — saving locally.` with `Try again`.
- Bench: opened `Bench`, entered Weight `7.9`, pressed `Save Entry`. The screen showed `Saved Bramble
  on this device only. Not sent. Queue finished.` with `Dismiss` beside the Save Entry button and the
  banner above. Screenshot is full page at 390 wide from the 390x844 viewport (height 2486) because
  the Bench notice sits below the weight form; the banner is at the top of the same screenshot.
- Settings: opened `Settings`, changed Appearance to `Original Woodland Dark`. The screen showed
  `Workspace preferences saved locally on this device only. Not sent.` with `Dismiss` and the banner
  above in one 390x844 viewport. `navigator.onLine` was `true` in both proofs.

Screens:
- `docs/agent/state/offline-save-not-sent-all-2026-12-21-bench-390.webp` — Bench notice plus banner.
- `docs/agent/state/offline-save-not-sent-all-2026-12-21-settings-390.webp` — Settings notice plus banner.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Branch started at `abb5d9384` (includes `56df9b3e0`); fetched current `origin/main`
`8ad0be9c1` first and merged it before landing.

**Shared rule.** `src/app/localSaveNotice.ts:17` adds `localSaveNotice(message, offlineMessage?)`. It
reuses the existing `getEffectiveOnlineStatus()` from `src/storage/storageProtection.ts` and does not
duplicate the rule. Online returns `message` unchanged. Offline returns `offlineMessage` when given,
else removes trailing punctuation, turns trailing ` logged` into ` saved` and leading `Logged` into
`Saved`, and appends ` on this device only. Not sent.`.

**Sweep and fixes.** Every wrapped site calls `localSaveNotice`:
- Bench: `src/components/BenchScreen.tsx:478`; `src/hooks/workspaceStore/useCareLogActions.ts:279`.
- Care logs: `src/hooks/workspaceStore/useCareLogActions.ts:156`.
- Herd edits and related records: `src/hooks/workspaceStore/useAnimalsCrud.ts:327,430,589`;
  `src/hooks/workspaceStore/entityCrudController.ts:169,210` (all `saveEntityRecord` entities: tasks,
  shows, cages, feed, ledger, journal, judge, clients, reservations); `useEntityAdapters.ts:135,184,222`;
  `usePhotoMutations.ts:129,191,301`; `useReservationSale.ts:197`;
  `collectionClientRegisterActions.ts:326`; `collectionCrmReminderActions.ts:90`.
- Notes: `src/hooks/workspaceStore/useSpeciesProfileWrites.ts:100,148,210`;
  `useSpeciesProfileActions.ts:200,237`; original `useSpeciesDataActions.ts:193` and
  `useSpeciesBackupAndMigration.ts:165` migration notices; journal notes go through
  `entityCrudController.ts:169,210`.
- Tasks: `src/components/TasksScreen.tsx:289`; `src/components/SpeciesHubBlocks.tsx:796,850,975,1027`;
  task saves/removals in `useBreeding.ts:559,709` and `useBreedingAndTasks.ts:95` go through
  `entityCrudController.ts`.
- Legs: `src/components/herd/HerdCareJournal.tsx:182`.
- Shows: `src/hooks/workspaceStore/useShowAndFeedActions.ts:440` and
  `entityCrudController.ts:169,210`.
- Settings: `src/hooks/workspaceStore/useSettingsActions.ts:88,126`;
  `src/components/settings-sync/useSettingsSyncBindings.tsx:557`.
- Breeding and pairing: `src/components/breeding/PairingLoggerSection.tsx:170,177`;
  `src/hooks/workspaceStore/useBreeding.ts:434,483,559,611,669,709,762,812`;
  `src/hooks/workspaceStore/logBreedingActionLazy.ts:53,259`.

**Deliberately left alone.**
- Import notices (`collectionBackupImportActions.ts:101,105,163,187,198`;
  `useBackupFileTransfers.ts:180,300,339`; `KindlingCsvImportCard.tsx:25,90`;
  `HubImportsPanel.tsx:138-155`; `ImportExportHubScreen.tsx:562`): local file actions. They report
  what the file changed (`Restored ...`, `Merge complete ...`, `Import worked ...`, `Loaded SQLite
  database ...`) and do not claim the work was sent. Exact wording is asserted by existing tests. No
  outbox or send happens.
- Local backup, export, vault, rolling snapshot, offload, sample data, factory reset, alert dismissal
  and sync-conflict pick (`useOpfsVaultActions.ts:228,238`; `useRollingBackupActions.ts:99`;
  `useSpeciesDataActions.ts:130,270,470,498,634`; `useSpeciesBackupAndMigration.ts:96`;
  `useSyncActions.ts:486,496,502,568,594`; `useTaskCalendarActions.ts:273`;
  `useAlertDismissals.ts:114`; `useSyncConflictResolution.ts:113,189`): local browser or file actions
  with no outbox send, or text that does not claim a remote save.
- Refusals and failure copy (`useAnimalsCrud.ts:546`, `reportPersistenceFailure`, restore checks): they
  already say nothing was saved; left unchanged.
- Help text `src/components/HelpDocumentationModal.tsx:226,503` still shows the old `Weight Check
  logged.` example. It is documentation, not a save notice; left for the owner to refresh.

**Red-first tests.** One small test per fixed area failed on current `origin/main` `8ad0be9c1` and
passes on this branch:
- New `src/hooks/__tests__/offlineSaveTruthSweep.test.tsx` (6 tests): Bench, herd edit, species memo
  pad, task, show, settings. Each boots the real store, stubs `fetch` to reject with `navigator.onLine`
  true, runs `checkForPwaUpdateNow()`, saves, and checks the offline notice.
- `src/components/__tests__/herdRegistry.render.test.tsx` (1 test): offline show-leg notice
  `Show leg saved on this device only. Not sent. Willow now has 2 legs.`.
- On `origin/main` `8ad0be9c1`: 7 failed (`Bramble: Weight saved.`, `Bram (ANIMAL-1) saved.`, `Rabbit
  memo pad saved.`, `Task saved.`, `Show "Spring Show" saved.`, `Workspace preferences saved
  locally.`, and the old show-leg notice).
- On this branch: focused 8 files / 145 tests pass; `npx tsc --noEmit` PASS.

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B = 1213 KiB,
ceiling unchanged).**
- Before this change: **1,242,069 B** (23 boot chunks, 43 B headroom), entry `index-C2XWw7x4.js`.
- After this change before landing: **1,241,879 B** (23 boot chunks, 233 B headroom), entry
  `index-BC7wk3i5.js` — **190 B less** than before. Trims in the same change: shortened probe and
  rolling-backup detail strings in `src/storage/storageProtection.ts`, three messages in
  `src/storage/pwaUpdateManager.ts`, and six diagnostic log strings in
  `src/hooks/workspaceStore/useStartupHydration.ts` (all substrings asserted by tests kept). No
  ceiling, budget, chunk list or locked boot file moved.

**Landed.** Merge Train queue branch and merge hash are recorded in this branch's wire entry and
final report.
