SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network back after a queue — shape 48 walk (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 48: "Network back after a queue. Done when anything that arrived twice is named." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `origin/main` `9e4082854`, keeper build `npm run build` on that tree, base `/`. `dist/build.json`: entry `assets/index-DHvVkFeK.js`, 378,664 B = 369.79 KiB; `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T11:34:41.952Z`, `commit 9e408285`, `dev false`; PWA precache 126 entries / 4,653.63 KiB.

**Merge timing:** the walk ran before the landing merge. `origin/main` was already `9e4082854`, an ancestor of the tree at walk time, so the walk ran on the merged tree before this docs page landed.

**Browser and server:** headless Chromium (Playwright chromium-headless-shell 159.0.8154.6, build 1255) at 1280 × 900, fresh persistent profile, loopback static server `127.0.0.1:3020` serving the built `dist/` with base `/`. Not a phone, installed PWA, Firefox, Safari or Android WebView.

## PART 1 — FOR HUMANS

**Short answer: nothing arrived twice. No duplicate animal, count, backup copy, outbox row or repeated notice appeared after the network came back, after a tab return, or after a relaunch. The app sent nothing at all when the network returned; on tab return it sent update and connectivity probes only; on relaunch it loaded the page normally. The three offline animals, the edited name, the imported CSV row and the one Backup Copy each appear once on the screens and once in the stored database and files.**

### What was done offline

The network was cut with the browser's offline switch (`context.setOffline(true)`) while the Herd screen was open. The header showed `Offline Ready`, and the page reported `navigator.onLine = false`. Every action below ran with the network still cut.

| # | Action (keeper name) | Typed / chosen | Exact words seen | Stored result |
| --- | --- | --- | --- | --- |
| 1 | **Animal** (`Add Rabbit` → `Save Rabbit`) | Animal Name `Net Back Doe`, Ear Number `NB-1` | `Net Back Doe (NB-1) saved on this device only. Not sent.`; Herd `Active (1)` | `sync_outbox` 1 op (`animal` `__create__`) |
| 2 | **Animal** (`Add Rabbit` → `Save Rabbit`) | Animal Name `Net Back Buck`, Ear Number `NB-2` | `Net Back Buck (NB-2) saved on this device only. Not sent.`; Herd `Active (2)` | `sync_outbox` 2 ops, 2 unique ids |
| 3 | **Edit** the first animal | Renamed `Net Back Doe` to `Net Back Doe Edited` | `Net Back Doe Edited (NB-1) saved on this device only. Not sent.` | `sync_outbox` 3 ops, 3 unique ids (`animal` `name`) |
| 4 | **Import a herd CSV** | Exported the 41-column `Herd (.CSV)` (`network-back-farm-export-2026-12-23.csv`, 753 B, 2 rows) offline, changed one row to Ear Number `NB-CSV-9`, Name `Imported Clover`; `Import Herd (.CSV)` → `Merge 1 Animal Into This App` | `Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.`; `Import worked: 1 animal added from Herd (.CSV).`; receipt `New animal added: 1.`; Herd `Active (3)` | SQLite `animals` 3 rows; `sync_outbox` 4 ops, 4 unique ids (the import itself wrote no `animals` outbox row) |
| 5 | **Save a backup** (`Import/Export` → `Save Local Backup Now`) | No note | `Saved Backup Copy (3 animals, 0 photos · 2.2 KB).`; Hub `Local Backups` `5 Backup Copies` / `2 saved locally · 3 rolling` | OPFS `/backups`: `vault-index.json` 1,168 B, `monthly-2026-12-202612231138163-43f6d5.vault.zip` 2,033 B, `manual-vault-202612231138327-dce5a9.vault.zip` 2,270 B; `sync_outbox` 6 ops, 6 unique ids |

The six outbox ops after the offline work were two `animal` `__create__` rows, one `animal` `name` row, one `task` `__create__` row (`Tidy app data`, auto-created for the workspace), and two `settings` rows (`backupReminderSnoozedUntilMs`, `lastBackupMeta`). No `op_id` repeated.

Before the network returned, the Herd screen read `Active (3)` with three rows: `Imported Clover` (`NB-CSV-9`), `Net Back Buck` (`NB-2`), and `Net Back Doe Edited` (`NB-1`), each shown once.

### What the app sent when the network came back, and when

| Step | When | Requests the app sent on its own | Stored state and screen |
| --- | --- | --- | --- |
| Network restored | `context.setOffline(false)` on `/herd/`, waited 6 s | **0 requests** | Header returned to online; no toast, banner or notice; Herd `Active (3)`, three rows once each; `sync_outbox` 6 ops / 6 unique ids; OPFS `/backups` unchanged (3 files) |
| Tab return | Opened a blank second tab, closed it, brought the original tab to front and fired `focus`; waited 5 s | **5 requests:** `GET /version.json?_ts=1798025926498`, `GET /status.json?_ts=1798025926498`, `GET /assets/workbox-window.prod.es5-zd_v-k4h.js`, `GET /version.json?_ts=1798025926508`, `GET /status.json?_ts=1798025926508` | No data upload, no outbox drain, no repeated notice; Herd `Active (3)` unchanged; outbox 6 / 6; OPFS unchanged |
| Relaunch | Closed the tab, opened a new tab at `/herd/`, waited 6 s | **62 requests**, all ordinary page load: the document, `/boot/first-paint.css`, `/boot/guard.js`, `/version.json?_ts=1798025932573`, `/status.json?_ts=1798025932573`, `/build.json`, and JS/font/WASM assets | No sync request; `sync_outbox` 6 / 6 unique ids; OPFS `/backups` unchanged (3 files); SQLite 323,584 B with 3 animals, 0 breedings, 0 care logs, 1 species, 0 photos; Herd `Active (3)` three rows once each; Hub `3 animals · 0 breedings`, `1 species · 1 task`, `Local Backups` `5 Backup Copies` / `2 saved locally · 3 rolling` (same as before); Home loaded normally |

### Duplicates found

**None.** No animal appeared twice, no count doubled, no second Backup Copy file or entry appeared, no outbox `op_id` repeated, and no notice repeated. The stored database held exactly three animals (`Imported Clover` `NB-CSV-9`, `Net Back Buck` `NB-2`, `Net Back Doe Edited` `NB-1`), the OPFS backup folder held the same three files before and after, and the Hub copy count stayed `5 Backup Copies` / `2 saved locally · 3 rolling` before and after.

### Why nothing arrived twice

The connectivity gain only re-schedules the hidden background cloud sync: `src/hooks/workspaceStore/useSyncActions.ts:366-372` calls `scheduleBackgroundCloudSync()` when effective connectivity returns, and that scheduler at `:340-359` returns early unless cloud sync is enabled, set to auto background, not circuit-broken and holding an in-memory token. In this keeper build cloud sync and P2P sync are hidden and no token exists, so the online event sent nothing. The `online` listeners at `src/storage/storageProtection.ts:967-968` only update the connectivity snapshot. On tab return, `src/storage/pwaUpdateManager.ts:655-656` runs `checkForPwaUpdateNow()` on `focus` and `visibilitychange`, which is where the version/status probes came from.

### Done-when verdict

**Shape 48: MET.** Everything that arrived was checked on the screens and in stored data; nothing arrived twice. The app sent 0 requests on network return, 5 probe/worker requests on tab return, and ordinary page-load requests on relaunch.

### Limits

- One desktop headless Chromium at 1280 × 900; not a phone, installed PWA, Firefox, Safari or Android WebView.
- The network cut was the browser's offline switch, not a real phone's airplane mode or OS network kill.
- No sync account, cloud folder or second device was present, so "arrived twice" was checked in the local keeper workspace, SQLite, OPFS backups, IndexedDB outbox and screen notices, not against a remote peer.
- Tab return was simulated with a blank second tab, `bringToFront()` and a `focus` event; relaunch was closing the tab and opening a new one at the same origin.
- Screenshots were scratch files in `/tmp` and were removed; no app file changed.

## PART 2 — FOR AI / DEVELOPERS

- **Reset and seed:** fresh persistent Chromium profile; Getting Started with `Network Back Farm`, Rabbit, `empty` mode; one online load at `/` with entry `assets/index-DHvVkFeK.js` matching the build on `/tmp`-free local `dist/`; then `/herd/`.
- **Offline actions:** `context.setOffline(true)` at `/herd/`; added `Net Back Doe` (`NB-1`) and `Net Back Buck` (`NB-2`) via `Add Rabbit` → `Save Rabbit`; edited the first row's `input[id$="-name"]` to `Net Back Doe Edited`; opened `/import-export/`, captured the `Herd (.CSV)` download (41 columns, 753 B), rewrote one row to `NB-CSV-9` / `Imported Clover`, staged it through `input[type="file"][accept=".csv,text/csv"]`, pressed `Merge 1 Animal Into This App`; pressed `Save Local Backup Now`.
- **State read:** IndexedDB `pedigree_sync_v1` → `sync_outbox` `getAll()` (6 rows, 6 unique `op_id`s); OPFS `/backups` and `/db/pedigree_master.sqlite` (323,584 B); SQLite read in Node `sql.js`: `animals` 3 rows, `breedings` 0, `care_logs` 0, `species_profiles` 1, `animal_photos` 0, `workspace_tasks` 1 (`Tidy app data`), `workspace_settings` workspace name `Network Back Farm`.
- **Network back measurements:** after `setOffline(false)` + 6 s: 0 requests; after tab return + 5 s: 5 requests (two `/version.json` + `/status.json` probe pairs and one `workbox-window` chunk); after relaunch + 6 s: 62 requests, none a sync endpoint; outbox and OPFS identical before and after all three.
- **Source anchors (read, not changed):** outbox append `src/hooks/workspaceStore/useWorkspaceStore.ts:408-412` and `src/storage/localSyncChannels.ts` `queueSyncOperations`; online retrigger `src/hooks/workspaceStore/useSyncActions.ts:366-372`, gated scheduler `:340-359`; online/offline listeners `src/storage/storageProtection.ts:967-968,978-979`; focus/visibility update check `src/storage/pwaUpdateManager.ts:655-656`; offline save notice `src/app/localSaveNotice.ts:31-42`; animal save notice `src/hooks/workspaceStore/useAnimalsCrud.ts:336-339`; Backup Copy success `src/hooks/workspaceStore/useOpfsVaultActions.ts:153`; CSV import complete sentence `src/domain/syncAndExports.ts:473`, Hub line `src/components/hub/HubImportsPanel.tsx:151`.
- **Docs only:** this page, its three docs index rows, and the chats wire entry. No `src/` or `scripts/` file changed by this walk.
