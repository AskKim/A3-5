SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — QUEUE-STUCK-1 to QUEUE-STUCK-8 outcome (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The job 48 cloud-browser walk recorded `QUEUE-STUCK-1` to `QUEUE-STUCK-8`: 8 offline items queued 16 operations in IndexedDB `pedigree_sync_v1.sync_outbox`, and none drained after the network returned, after Manual Offline Mode was turned off, or after a reload. The walk record is [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md). This page records the defect-job decision.

**Outcome: first recorded not fixed; then the hidden cloud-sync retrigger was fixed on 2026-12-17.** See [`queue-retrigger-on-online-2026-12-17.md`](./queue-retrigger-on-online-2026-12-17.md). No source, test, budget, ceiling or gate threshold changed in the first outcome. In the retrigger fix, `useSyncActions` calls `scheduleBackgroundCloudSync()` when `online` fires or Manual Offline Mode turns off, gated by `getEffectiveOnlineStatus()`, with red-first tests in `src/hooks/__tests__/syncOrchestration.test.tsx`; the keeper drain/clear decision stays Kim's.

### What the code shows

- In this keeper build the outbox is a local change log, not an automatic network send queue. `p2p-sync` and `cloud-sync` are `hidden` in `src/app/moduleHiderIds.ts` (lines 152-153), the shared Sync panel `HubSyncPanel` is build-stubbed out when both are hidden (line 378), and `ImportExportHubScreen.tsx` renders no Sync section when both are off (`syncEnabled`, lines 573-576, 597). `Cloud App-Folder Sync` is `Disabled (opt-in)` by default (`DEFAULT_CLOUD_SYNC_SETTINGS`, `src/domain/cloudAppFolderSync.ts` lines 89-97).
- The only automatic sync trigger is a save: `recordOutboxOps` (`src/hooks/useWorkspaceStore.ts` line 399) calls `scheduleBackgroundCloudSyncRef.current()` only after an outbox append commits (line 428). `scheduleBackgroundCloudSync` (`src/hooks/workspaceStore/useSyncActions.ts` lines 338-357) returns early unless cloud sync is enabled, automatic, not circuit-broken and holding an in-memory token; otherwise it sets a 1800 ms timer that calls `executeCloudAppFolderSync('auto_background')`.
- Nothing retriggers that scheduler on the browser `online` event or when Manual Offline Mode is turned off. `setManualOfflineMode` and the `online`/`offline` listeners in `src/storage/storageProtection.ts` (lines 740-756 and 884-889) only update connectivity state and notify UI subscribers; no sync hook subscribes to them.
- Even with cloud sync enabled, an offline save schedules a timer that is skipped: `runCloudAppFolderSync` (`src/storage/cloudAppFolderSync.ts` line 946) reads `getEffectiveOnlineStatus()` and `shouldRunAutomatedCloudSync` (`src/domain/cloudAppFolderSync.ts` line 505) refuses while offline or manual-offline is on (line 523). The manual path refuses offline with `Device appears offline — local workspace edits remain safely queued.` (line 1024). No later event schedules the skipped work again.
- Manual transports also exist only in the hidden Sync panel: file delta export (`buildLocalDeltaJsonPayload` in `useSyncActions.ts` line 286; `recordExportedSyncOperations` in `src/storage/localSyncFolderHandles.ts` line 487), folder sync and the `CloudAppFolderSyncPanel` `Sync Now` action (`src/components/hub/HubSyncPanel.tsx` lines 521-532). The keeper's `Open Sync & Delta Channel UI` button opens the Hub without that panel (`QUEUE-UI-3`).
- `QUEUE-STALE-2` (stale notice) does not hold the drain: `getEffectiveOnlineStatus()` reads manual offline and probe status, not `probeDetail`. `QUEUE-STALE-1` is a display count only. Both stay recorded.

### Browser repeat

On fresh `origin/main` `7deef21ca`, production keeper build `assets/index-QPsiEoOx.js` (`builtAt` `2026-12-17T18:04:29.770Z`, `commit` `7deef21c`, `dev: false`, base `/`), cloud browser Chrome 158 UA on Windows at 1024 × 659:

1. Seeded the sample Rabbit workspace, then set the page offline (`Navigator.prototype.onLine` false, `offline` event, `fetch` reject/log). Saved Settings → Farm / Rabbitry Name `Job49 Queue Farm` (`Preferences saved successfully.`); IndexedDB `sync_outbox` gained 1 op (`settings` `workspaceName`, `4a680ca8-e56c-4036-bf50-7c0efe7193f7`, device `dev-11a64748`).
2. Development → Runtime & Sync → `Enable Manual Offline Mode`: `Status: Manual App Offline Mode`; `pedigree_manual_offline_v1 = "true"`.
3. Restored `navigator.onLine` and fired `online` with the switch still on; waited 5 s: 0 fetch calls, outbox still 1 op.
4. Clicked `Disable Manual Offline Mode`; `Status: Online & Reachable`, `pedigree_manual_offline_v1 = "false"`; waited 6 s: 0 fetch calls, outbox still the same 1 op id. The stale notice `Manual App Offline Mode active — network actions held locally.` was still shown.

### Why no fix here, and what change is needed

- The small trigger fix in the hidden cloud-sync path (schedule a drain when the app becomes effectively online, e.g. on `online` or after `setManualOfflineMode(false)`) would not drain anything in this keeper build: cloud sync is opt-in and disabled, no token exists, and the module and Sync panel are hidden. It would need a red-first test with cloud sync enabled, automatic and a token, a save queued offline, then switch off plus network back, expecting `runCloudAppFolderSync` to be called once.
- The keeper fix is a product change, not a small trigger fix: either give the keeper a reachable drain/clear control (for example a real Sync screen or delta export/clear action in the Hub, which touches `QUEUE-UI-3`, hidden modules and the boot-size budget at its 1213 KiB ceiling), or stop writing the outbox when no transport exists. That needs an owner decision; the walk's "Next job revealed" already names it.

### Checks run

- Browser repeat above; no source or test change.
- `npx tsc --noEmit`, `npm run verify:gates`, `npm run verify:bundle-budget`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire-index` — PASS.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `QUEUE-STUCK-1`–`QUEUE-STUCK-8` in [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md). `QUEUE-STALE-1`, `QUEUE-STALE-2` and `QUEUE-UI-3` stay as recorded.
- **Decision:** recorded, not fixed. Cause: no drain transport in the keeper build (hidden `p2p-sync`/`cloud-sync`, `HubSyncPanel` stub, `Cloud App-Folder Sync` disabled by default) and no connectivity or switch-off trigger for the hidden cloud-sync auto path; the only auto scheduler is called from `recordOutboxOps` after a save and is itself gated by `shouldRunAutomatedCloudSync` / `getEffectiveOnlineStatus()`.
- **Code anchors:** `src/hooks/useWorkspaceStore.ts:399,428`; `src/hooks/workspaceStore/useSyncActions.ts:286,338-357`; `src/storage/cloudAppFolderSync.ts:946,965,1024`; `src/domain/cloudAppFolderSync.ts:89,505,511,523`; `src/storage/storageProtection.ts:735,740,884-889`; `src/app/moduleHiderIds.ts:152-153,378`; `src/components/ImportExportHubScreen.tsx:573-576,597`; `src/components/hub/HubSyncPanel.tsx:521-532`; `src/storage/localSyncFolderHandles.ts:487`.
- **Browser repeat:** base `7deef21ca`; build `assets/index-QPsiEoOx.js` (`builtAt` `2026-12-17T18:04:29.770Z`, `commit` `7deef21c`, `dev: false`, base `/`, 378,402 B); cloud Chrome 158 Windows UA, 1024 × 659, DPR 1; op `4a680ca8-e56c-4036-bf50-7c0efe7193f7` (`settings` `workspaceName`, device `dev-11a64748`); 0 fetch calls and 1 op after network return (5 s) and after `Disable Manual Offline Mode` (6 s); stale notice still present.
- **Code changed (first outcome):** none. Not a fix, so no red-first test and no source, test, budget, ceiling or gate change. Keeper boot closure unchanged at 1213 KiB.
- **Retrigger fix (2026-12-17):** `src/hooks/workspaceStore/useSyncActions.ts` subscribes through existing `useConnectivityStatus()` and calls `scheduleBackgroundCloudSync()` on the false→true effective-online transition, gated by `getEffectiveOnlineStatus()`; red-first tests in `src/hooks/__tests__/syncOrchestration.test.tsx` failed 0 calls then passed 41/41 with `syncActionsResiduals.test.ts`; keeper boot stays 1213 KiB; keeper drain transport/token and Kim's keeper drain/clear decision unchanged; `QUEUE-STALE-1`, `QUEUE-STALE-2` and `QUEUE-UI-3` stay recorded; [`queue-retrigger-on-online-2026-12-17.md`](./queue-retrigger-on-online-2026-12-17.md).
- **Needed change:** (1) owner decision on a keeper drain path or stop queueing without a transport; (2) separately, in the hidden cloud-sync path, subscribe to effective-online change (browser `online` event or `setManualOfflineMode(false)`) and call `scheduleBackgroundCloudSync`, with a red-first test for a save queued offline then switch off plus network back.
- **Files edited:** `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` (outcome on `QUEUE-STUCK` section and PART 2), this page, `docs/README.md` and `docs/agent/README.md` (state page rows), `docs/agent/team/wire/chats.md` and its rebuilt `INDEX.md` (wire helper).
