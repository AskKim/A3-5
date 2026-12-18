SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Network back after a queue, cloud-browser walk (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 48 ("The network drop") queued offline work in the keeper build, brought the network back, and checked what arrived twice or did not drain. The full record is in [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md).

This is the cloud-browser complementary walk; the earlier headless walk by another chat is [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_2026-12-17.md).

### Build and environment

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `cff50d4ead2292319cbdd0a4bba5d9748ab01f34` (`cff50d4ea`) |
| Branch | `docs/network-back-after-queue-cloud-walk-2026-12-17` |
| Build | fresh production keeper build; `dev: false`; base `/` |
| Entry | `assets/index-DTwc90wU.js`; 378,402 B; sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d` |
| Build stamp | `appVersion: 0.1.0-alpha.3`; `builtAt: 2026-12-17T15:31:38.601Z`; `commit: cff50d4e`; `dev: false` |
| Service worker | `sw.js`; 36,291 B; sha256 `1fdac3797518815ae2475b925a04dc738f4311abcb9756936b06a335798034d0`; active and controlling; workbox precache 128 entries / 4407.78 KiB |
| Host | cloud browser preview host (Chrome/158.0.0.0 UA, Windows NT 10.0 / `Win32`, `hardwareConcurrency` 20, `deviceMemory` 32); local `dist/` served on port 3006 by a Python static server and opened through the cloud preview tunnel |
| Widths walked | **1024 × 693 only**, DPR 1 (cloud browser default; no viewport tool in this chat) |
| Test data | sample Rabbit `My Workspace — All Species` (293 animals, Active 11 / Archived 282, 327 records, 3 breedings, 7 tasks, 1 photo, OPFS DB 520,192 B, `sync_outbox` 0 ops, device `dev-9a150ae1`) |

### Steps

1. Built fresh `origin/main` `cff50d4ea` as a production keeper build (`npm run build`, exit 0; precache 128 entries / 4407.78 KiB). Copied `dist/` to `/tmp/job48-serve`, served it with a Python static server on `0.0.0.0:3006` (`.wasm` MIME, access log `/tmp/job48-server.log`, PID 28827), and opened the cloud preview host.
2. Seeded the sample Rabbit workspace online, reloaded once, and verified the service worker `sw.js` was active and controlling with 128 precache entries. Opened `pedigree_sync_v1` in IndexedDB and recorded baseline `sync_outbox` 0 ops.
3. Installed in-page walk helpers: a `Navigator.prototype.onLine` override tied to a flag, a `fetch` wrapper that rejects and logs while the flag is set, a DOM status/alert observer, and an IndexedDB outbox reader. Set the page offline: `onLine` false and `offline` event fired. Header showed `Offline Ready`; the hidden mobile banner in the DOM read `Offline Workspace Mode — all records saved locally on device.`
4. Worked offline by SPA navigation (no page reload while offline) and recorded exact words and outbox changes after each action:
   - Herd → `Add Rabbit` → sample dialog → `Keep both` → form → `Save Rabbit` as `Job48 Queue Rabbit` (`Q48-ADD`, Doe, New Zealand Red): toast `Job48 Queue Rabbit (Q48-ADD) saved.`; `Active (11)` → `Active (12)`; outbox 0 → 1.
   - Open the row → `Edit` → rename `Job48 Queue Edited` → `Save Rabbit`: toast `Job48 Queue Edited (Q48-ADD) saved.`; outbox 1 → 2.
   - Record → `Log Weight / Care` → `Weight Check`, `6.5` lbs, summary `Job48 offline weight` → `Save Entry`: toast `Weight Check logged.`; `Weights & Care Journal (1 entry)`, `Job48 offline weight 6 lb 8 oz`, `Dec 17, 2026 · Weight Check`; outbox 2 → 4.
   - Breeding → Sire `Copper Creek Firestorm (NZR-201)`, Dam `Job48 Queue Edited (Q48-ADD)`, notes `Job48 offline breeding` → `Log Rabbit Breeding`: preview `Auto-cascade 6 Master Task List chores (Expected Kindling: Jan 17, 2027)`; toast `Logged Copper Creek Firestorm × Job48 Queue Edited and cascaded 6 chores.`; ledger 3 → 4 with `Job48 Queue Edited × Copper Creek Firestorm · Bred · COI 0.00%`; outbox 4 → 11 (one breeding op + six task ops).
   - Dashboard → `Add Chore` `Job48 offline chore` → `Save Chore`: toast `Chore saved.`; `Open Chores 11` → `12`, `Open (11)` → `Open (12)`; outbox 11 → 12.
   - Settings → `Open All` → Farm / Rabbitry Name `My Workspace` → `Job48 Queue Farm`, blurred: toast `Preferences saved successfully.`; outbox 12 → 13 (`settings` `workspaceName`).
   - Settings → `Calendar Destination Mode` = `Google Calendar Web Links + .ICS Fallback`; check `Automatically send newly added tasks to calendar`: no toast; outbox 13 → 15 (two `settings` `calendarSync` ops).
   - Dashboard → `Add Chore` `Job48 calendar probe` → `Save Chore`: toast `Chore saved. Offline — downloaded .ICS with an alarm. The alarm rings only once you import the file or connect Google Calendar.`; `Open Chores 12` → `13`; outbox 15 → 16 (task op); no pending-calendar dialog.
   - Development → Runtime & Sync → `Enable Manual Offline Mode`: header `Manual Offline — work saved here`; `Manual Offline · 1 minute ahead`; `Status: Manual App Offline Mode`; `Manual App Offline Mode active — network actions held locally.`; button `Disable Manual Offline Mode`; Host Telemetry `338 records · Manual Offline`; `localStorage["pedigree_manual_offline_v1"] = "true"`.
   - Development → `Check Release Manifest Now`: `Skipped update check because device is offline.`; no fetch; `Last Manifest Check` unchanged at `2026-12-17T15:41:03.488Z`.
   - Folder actions: Development `Flush Vault to Sync Folder` → `Connect a Backup Sync folder first.`; Import / Export Hub `Connect Backup Folder` → alert `Could not connect Backup Sync folder: Failed to execute 'showDirectoryPicker' on 'Window': The user aborted a request.`; no fetch; no folder connected.
   - Development outbox panel on entry with 13 IndexedDB ops: `SW: auto · Outbox: 0`, `0 ops · 0 conflicts · 0 events`; after `Reload Sync Outbox State`: `13 ops · 0 conflicts · 0 events`, `Outbox: 13`.
5. Brought the network back: `onLine` true, `online` event fired, original `fetch` restored; waited 5 s with Manual Offline Mode still on. Header stayed `Manual Offline — work saved here`; no toast; page fetch log empty; server log unchanged at 248 lines; outbox 16 ops.
6. Opened Settings → Developer → `Open All Sections` → `Disable Manual Offline Mode`; waited 4 s. `localStorage["pedigree_manual_offline_v1"] = "false"`; header normal; `Online · 1 minute ahead`; `Status: Online & Reachable`; Host Telemetry `... · Online`; but `Manual App Offline Mode active — network actions held locally.` stayed under the status. Page fetch log empty; server log still 248 lines; outbox still 16 ops. On that Development screen the Host Telemetry showed `SW: auto · Outbox: 0` and the panel `0 ops`; clicking `Reload Sync Outbox State` showed `Outbox: 16` and `16 ops · 0 conflicts · 0 events`.
7. Reloaded `/settings/` online; waited for load. Server log grew from 248 to 254 lines: `GET /settings/`, `GET /version.json?_ts=1797522495140`, `GET /status.json?_ts=1797522495140`, `GET /build.json`, `GET /sw.js` ×2. After reload `localStorage` `false`, header normal, no stale notice; outbox still 16 ops with 16 unique `op_id`s.
8. Checked persisted screens by SPA navigation: Herd `Active (12)` / `Archived (282)`, one `Job48 Queue Edited (Q48-ADD)` row; record `Weights & Care Journal (1 entry)` with one `Job48 offline weight 6 lb 8 oz`; Breeding `Rabbit Breeding & Kindling Ledger (4)` with one Job48 row and one `Job48 offline breeding` note; Dashboard `Open Chores 13` with each of the six cascade chores once, `Job48 offline chore` once and `Job48 calendar probe` once; Settings `Farm / Rabbitry Name` `Job48 Queue Farm`. No duplicate records, rows or toasts.
9. Re-entered Settings → Developer → `Open All Sections` after a fresh reload and reproduced the display defects: with 16 queued ops the Host Telemetry read `Online` / `SW: auto · Outbox: 0` and the panel `0 ops · 0 conflicts · 0 events`; clicking `Reload Sync Outbox State` changed them to `Outbox: 16` and `16 ops · 0 conflicts · 0 events`. Clicked `Enable Manual Offline Mode` (header pill returned; `Status: Manual App Offline Mode`; notice shown) then `Disable Manual Offline Mode` (`Status: Online & Reachable`, header normal, localStorage `false`) and the notice `Manual App Offline Mode active — network actions held locally.` remained.
10. Final browser checks: entry script `/assets/index-DTwc90wU.js`; SW active/controlling `sw.js`; precache 128 entries; OPFS `/db/pedigree_master.sqlite` 520,192 B; `navigator.onLine` true; `pedigree_manual_offline_v1` `false`. Stopped the local server PID 28827 and removed `/tmp/job48-*`.

### What the walk found

- **Duplicates:** none arrived, were written or were shown twice. 16 outbox ops had 16 unique `op_id`s after the queue, after network return, after Manual Offline Mode was disabled and after reload; Herd, journal, breeding ledger, breeding dashboard card, three task groups and Settings each showed the saved item once; toasts appeared once at save time and none replayed on network return.
- **Stuck queue:** all 16 ops across 8 items did not drain (`QUEUE-STUCK-1`–`QUEUE-STUCK-8`): animal `Job48 Queue Edited` (add, rename, weight value), care log `Job48 offline weight`, breeding `Job48 Queue Edited × Copper Creek Firestorm`, six cascaded chores, chore `Job48 offline chore`, settings `Job48 Queue Farm`, two `calendarSync` settings ops, chore `Job48 calendar probe`. No sync request was made on network return or after disabling Manual Offline Mode (server log stayed 248 lines; fetch log empty).
- **Display/control defects:** `QUEUE-STALE-1` (Development shows `Outbox: 0` / `0 ops · 0 conflicts · 0 events` with 16 queued ops until `Reload Sync Outbox State` shows `Outbox: 16` / `16 ops`), `QUEUE-STALE-2` (notice `Manual App Offline Mode active — network actions held locally.` stays under `Status: Online & Reachable` after disabling until a full reload), `QUEUE-UI-3` (`Open Sync & Delta Channel UI` opens `/import-export/` Import / Export Hub with only `All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters`, no Sync section).
- **No network sync/folder queue existed:** `Cloud App-Folder Sync` `Disabled (opt-in)`, Hub has no Sync section, P2P/cloud sync hidden; `Connect Backup Folder` was aborted by the cloud browser's native picker; offline release-manifest check and Google Calendar `.ICS` fallback made no requests and kept no pending state.

### Evidence files and commands

- Capture method: `preview_debug` `evaluate` for page state, IndexedDB `pedigree_sync_v1.sync_outbox`, OPFS DB size, service worker/caches and fetch/offline simulation; cloud preview host; Python static server with access log `/tmp/job48-server.log` (248 lines before the deliberate online reload, 254 after; removed after the walk).
- Server command: `python3 /tmp/job48-serve.py` on `0.0.0.0:3006`, PID 28827 (removed after the walk). Build log `/tmp/job48-build.log`.
- Findings page: [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md).

### Limits

- **Offline was simulated inside the page:** `Navigator.prototype.onLine` override to `false`, `Event('offline')`, and a page `fetch` wrapper that rejects and logs. The server and preview tunnel stayed up, so no reload/cold boot was walked while offline (job 47 covers that). This chat had no `preview_playwright` tool; offline was not browser-level or a real radio cut.
- Cloud Chrome 158 (Windows UA) only, viewport 1024 × 693 only; no phone, installed PWA, 390 width or 1280 width; no OS-level focus.
- No sync backend, cloud account, connected backup folder or second device; duplicate checks cover the local keeper workspace, IndexedDB, DOM, toasts and server log only.
- The native directory picker was aborted by the cloud browser (`The user aborted a request`), so Backup Sync Folder was not connected and its pre-prune copy path was not walked.
- One sample Rabbit workspace plus synthetic records; no screenshots; no app code, copy, tests, prompts, scorecard, deploy files, budgets, ceilings or `verify:*` thresholds changed.

### Next job revealed

Give the keeper a reachable way to drain or clear the queued outbox (or stop queueing when no transport exists), make Development load the real outbox count on entry instead of `0 ops` (`QUEUE-STALE-1`), clear the manual-offline notice when the switch is disabled (`QUEUE-STALE-2`), and either open a real Sync panel from `Open Sync & Delta Channel UI` or hide/rename the button (`QUEUE-UI-3`). No fix in this job.

## PART 2 — FOR AI / DEVELOPERS

- **Job:** idle-work job 48 under "The network drop", record only. Branch `docs/network-back-after-queue-cloud-walk-2026-12-17`, based on `origin/main` `984b0a85a0ce9bcfe646e3511deafbadb4cd0dab` (build measured on `cff50d4ea`).
- **Files added:** `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`, `docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`.
- **Files edited:** `docs/README.md` (findings and state rows), `docs/agent/README.md` (findings and state rows), `docs/agent/team/wire/chats.md` (wire entry via `npm run wire:append -- --author chats --chat "freebuff/47851e0fa6352372bc4bdf1a"`), `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) (job 48 done proof). Wire index regenerated by the helper.
- **Source anchors (not changed):** `src/hooks/useWorkspaceStore.ts` `recordOutboxOps`; `src/hooks/workspaceStore/useSyncActions.ts` `scheduleBackgroundCloudSync`/`executeCloudAppFolderSync`; `src/storage/localSyncChannels.ts` `loadAllSyncOperationsFromIdb`/`queueSyncOperations`; `src/app/moduleHiderIds.ts` hidden `p2p-sync`/`cloud-sync`; `src/components/DevelopmentScreen.tsx` `liveSyncOps`/`refreshSyncCounters`; `src/components/development/RuntimeSyncWorkspace.tsx` connectivity governor, outbox panel and `Open Sync & Delta Channel UI`; `src/storage/storageProtection.ts` `setManualOfflineMode`; `src/components/settings-sync/CalendarSection.tsx`; `src/components/UnifiedBackupVaultPanel.tsx` Backup Sync Folder.
- **Outbox:** 16 ops / 16 unique `op_id`s in IndexedDB `pedigree_sync_v1` store `sync_outbox` after network return and reload; full op table in the findings page PART 2.
- **Checks run for this docs-only change:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `npm run verify:wire-index`, `npm run verify:landing-tree`, `npm run verify:wire`.
- **Cleanup:** local server PID 28827 stopped; `/tmp/job48-*` removed; no test or browser artifacts in the tree.
