SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network back after a queue — cloud-browser walk — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 48 of `docs/agent/state/IDLE_WORK.md`: *Network back after a queue. Done when anything that arrived twice is named.*

**The short answer — the done condition is MET: nothing arrived twice, was written twice, or was shown twice. No record, toast, task, breeding, care log, setting or outbox operation appeared twice after the network came back. But nothing drained either: all 16 outbox operations queued by 8 offline items stayed in IndexedDB after the network returned, after Manual App Offline Mode was turned off, and after an online reload. The 8 stuck items are defects `QUEUE-STUCK-1` to `QUEUE-STUCK-8`. Two display defects were found around the queue, `QUEUE-STALE-1` and `QUEUE-STALE-2`, and the only queue-drain control is a dead end, `QUEUE-UI-3`. No code was changed.**

This walk does not repeat job 43 (warm offline keeper day), job 45 (requests that escape the offline switch), job 46 (network cut in the middle of a save) or job 47 (offline cold boot). It cuts no save short and does not cold-boot offline: it queues work while offline, brings the network back, watches for a drain, and names every duplicate and every stuck item.

A separate headless walk by another chat has already landed as [`NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`](./NETWORK_BACK_AFTER_QUEUE_2026-12-17.md) with the same main result: the keeper outbox does not drain. This cloud-browser walk is complementary; it adds the Manual Offline Mode switch while offline, the Google Calendar offline fallback, the Backup Sync Folder attempt, the post-reload screen counts, and the queue display and control defects `QUEUE-STALE-1`, `QUEUE-STALE-2` and `QUEUE-UI-3`.

### Build stamp beside the walk

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `cff50d4ead2292319cbdd0a4bba5d9748ab01f34` (short `cff50d4ea`) |
| Build | production keeper build, `dist/`, `dev: false`, base `/` |
| Entry | `assets/index-DTwc90wU.js`, 378,402 B, sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d` |
| `build.json` | `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-17T15:31:38.601Z`, `commit: cff50d4e`, `dev: false` |
| Service worker | `sw.js`, 36,291 B, sha256 `1fdac3797518815ae2475b925a04dc738f4311abcb9756936b06a335798034d0`; active and controlling; workbox precache 128 entries / 4407.78 KiB |
| Browser | cloud browser preview host, Chrome/158.0.0.0 UA on Windows (`Win32`), `hardwareConcurrency` 20, `deviceMemory` 32, viewport **1024 × 693**, DPR 1 |
| Widths walked | **1024 × 693 only** (the cloud browser default; this chat had no Playwright viewport control) |
| Workspace | sample Rabbit `My Workspace — All Species`: 293 animals (Active 11, Archived 282), 327 records, 3 breedings, 7 tasks, 1 photo, OPFS DB 520,192 B, `sync_outbox` 0 ops, device `dev-9a150ae1` |

### How the queue works in this keeper build

- Every local mutation appends `SyncOperation` rows to IndexedDB `pedigree_sync_v1`, object store `sync_outbox`: connect from the page used key `op_id`, with `entity_type`, `entity_uuid`, `field_name`, `new_value`, `device_id`.
- In the keeper build the sync modules are hidden: Development shows `Cloud App-Folder Sync: Disabled (opt-in)` and `Backup Sync Folder: Not connected`; the Import / Export Hub has only `All Sections`, `01 · System Backup`, `02 · Imports` and `03 · Exporters`, with no Sync section. Development's `Open Sync & Delta Channel UI` button opens `/import-export/` and lands on the Hub with no Sync section (`QUEUE-UI-3`).
- No reachable action drains `sync_outbox` when the network returns. The outbox is the visible queue; the hit counter is the Development screen's Sync Outbox panel and Host Telemetry `Outbox:` counter.

### What happened while offline

The browser was set offline in the page (`Navigator.prototype.onLine` overridden to `false` and `offline` event fired; page `fetch` wrapped to reject and log attempted requests). SPA navigation kept the offline state; the page was not reloaded while offline.

| # | Screen, action and typed values | Exact words shown | Outbox change |
| --- | --- | --- | --- |
| 1 | Herd header after offline event | Header button `Offline Ready`; hidden mobile banner in DOM `Offline Workspace Mode — all records saved locally on device.` | 0 ops |
| 2 | Herd → `Add Rabbit` → sample dialog `Sample rabbit data is still here` (`Keep both`) → Add Rabbit Record: Name `Job48 Queue Rabbit`, Ear Tattoo / Tag ID `Q48-ADD`, Sex `Doe`, Breed `New Zealand Red` → `Save Rabbit` | Toast `Job48 Queue Rabbit (Q48-ADD) saved.`; Herd `Active (11)` → `Active (12)`, `Does (6)` → `Does (7)`, `Adults (7)` → `Adults (8)` | 0 → 1: `animal` `__create__` (`feb162d0-6969-47a6-9a00-efce69cc250c`, entity `ee91f9e5-48eb-4e42-8f6b-8fa3a15a7fa8`) |
| 3 | Opened the new row → `Edit` → renamed to `Job48 Queue Edited` → `Save Rabbit` | Toast `Job48 Queue Edited (Q48-ADD) saved.` | 1 → 2: `animal` `name` (`194671e5-ee5a-411f-9fed-c707b97b020d`) |
| 4 | Animal record → `Log Weight / Care` → `Weight Check`, Weight (lbs) `6.5`, Short summary `Job48 offline weight` → `Save Entry` | Toast `Weight Check logged.`; `Weights & Care Journal (1 entry)`; row `Job48 offline weight 6 lb 8 oz` / `Dec 17, 2026 · Weight Check` | 2 → 4: `careLog` `__create__` (`4581f5bc-4043-407a-a136-0fde09f7f838`, `e66ab8fe-6a47-4e62-b019-614977e60e75`, 2948 g) and `animal` `weightGrams` 2948 (`e3708e79-e41d-4986-8f6f-6a210b51a93b`) |
| 5 | Breeding → Sire `Copper Creek Firestorm (NZR-201)`, Dam `Job48 Queue Edited (Q48-ADD)`, Breeding notes `Job48 offline breeding` → `Log Rabbit Breeding` | Preview `Auto-cascade 6 Master Task List chores (Expected Kindling: Jan 17, 2027)`; toast `Logged Copper Creek Firestorm × Job48 Queue Edited and cascaded 6 chores.`; `Rabbit Breeding & Kindling Ledger (3)` → `(4)`, row `Job48 Queue Edited × Copper Creek Firestorm · Bred · COI 0.00%` / `Bred Dec 17, 2026 · Due Jan 17, 2027` / `Job48 offline breeding` | 4 → 11: `breeding` `__create__` (`76a35869-2ead-4d7e-ac2b-317d7552a53e`, `781f743a-e803-4971-92e0-fb3b03f64d9e`) plus six `task` `__create__` ops |
| 6 | Dashboard → `Add Chore`: Chore title `Job48 offline chore`, category `Care`, priority `Normal`, due `2026-12-17` → `Save Chore` | Toast `Chore saved.`; `Open Chores 11` → `12`; `Open (11)` → `Open (12)`; row `Job48 offline chore` / `Care · Due Dec 17, 2026` | 11 → 12: `task` `__create__` (`e7450102-3131-479b-90d5-15badc70963b`, `0f85e8ef-5beb-45a9-aacd-ac677fc20bda`) |
| 7 | Settings → `Open All` → Farm / Rabbitry Name `My Workspace` → `Job48 Queue Farm`, blurred | Toast `Preferences saved successfully.`; field reads `Job48 Queue Farm` | 12 → 13: `settings` `workspaceName` (`63e517dc-e494-4151-9c01-5661688a1a15`, entity `workspace_settings`) |
| 8 | Settings → Calendar Destination Mode `Google Calendar Web Links + .ICS Fallback`; checked `Automatically send newly added tasks to calendar` | Radios/checkbox changed state; no toast | 13 → 15: two `settings` `calendarSync` ops (`b194eaa6-bdac-4c28-a5c2-7f8d3a20850b` with `autoAddNewTasks: false`, then `f7c97d86-d283-43b8-93a5-e00c912132ba` with `autoAddNewTasks: true`, both `deliveryMode: "google_calendar"`) |
| 9 | Dashboard → `Add Chore`: `Job48 calendar probe` → `Save Chore` | Toast `Chore saved. Offline — downloaded .ICS with an alarm. The alarm rings only once you import the file or connect Google Calendar.`; `Open Chores 12` → `13`; row present; no pending-calendar dialog or persisted pending state | 15 → 16: `task` `__create__` (`59d5752a-54bb-49c3-a571-3a0738ada176`, `22e752d3-b951-40f0-bb75-b53e7df26314`) |
| 10 | Development → Runtime & Sync → `Enable Manual Offline Mode` while the browser was still offline | Header `Manual Offline — work saved here`; `Manual Offline · 1 minute ahead`; `Status: Manual App Offline Mode`; `Manual App Offline Mode active — network actions held locally.`; button `Disable Manual Offline Mode`; Host Telemetry `Tier 5 · 0.1% quota · 338 records · Manual Offline`; `localStorage["pedigree_manual_offline_v1"] = "true"` | No outbox op (16 ops) |
| 11 | Development → `App Update Policy & Release Gate Inspector` → `Check Release Manifest Now` (offline) | `Skipped update check because device is offline.`; `Last Manifest Check` unchanged at `2026-12-17T15:41:03.488Z`; 0 fetch attempts | No outbox op, no queued check |
| 12 | Folder actions offline: Development → `Flush Vault to Sync Folder`; Import / Export Hub → `Connect Backup Folder` | Toast `Connect a Backup Sync folder first.`; alert `Could not connect Backup Sync folder: Failed to execute 'showDirectoryPicker' on 'Window': The user aborted a request.` (picker aborted by the cloud browser); 0 fetch attempts | No outbox op, no queued folder sync |
| 13 | Development → Runtime & Sync → `Sync Outbox, Cloud Gate & Native Events`, first entry with 13 ops in IndexedDB | Panel `0 ops · 0 conflicts · 0 events`; `Delta Sync Outbox / Conflicts 0 ops · 0 conflicts`; Host Telemetry `Network, Update & Sync` / `Offline` / `SW: auto · Outbox: 0`. After clicking `Reload Sync Outbox State`: `13 ops · 0 conflicts · 0 events`, `Outbox: 13` | Display only (`QUEUE-STALE-1`) |

The six cascaded breeding chores created in step 5 are: `Palpation Check: Job48 Queue Edited (× Copper Creek Firestorm)` (due Dec 31, 2026), `Place Nestbox: Job48 Queue Edited (× Copper Creek Firestorm)` (Jan 14, 2027), `Expected Kindling Check & Kit Count: Job48 Queue Edited (× Copper Creek Firestorm)` (Jan 17, 2027), `Remove & Clean Nestbox: Job48 Queue Edited (× Copper Creek Firestorm)` (Feb 7, 2027), `Rebreed Readiness Check: Job48 Queue Edited` (Feb 14, 2027) and `Wean Kits: Job48 Queue Edited (× Copper Creek Firestorm)` (Feb 28, 2027). Each has its own `task` `__create__` op (`22c39b9c-0479-4662-b5c4-38f7b6c04bfd`, `31fe9ea5-548c-41d1-b011-74f3f7459eef`, `441fd885-844a-40b5-8bbe-491143641659`, `53416505-37a1-4e71-9a3a-f64203e0c15d`, `599101d2-6ad2-47d7-b236-d3dede7a8cdf`, `e849791f-088d-4c3b-8975-1409e8f3e273`).

### What happened when the network came back

| Step | Action | Exact words and state seen | Requests / outbox | Duplicate or stuck result |
| --- | --- | --- | --- | --- |
| A | Restored the browser network (`navigator.onLine` true and `online` event) while Manual Offline Mode was still on; waited 5 s | Header stayed `Manual Offline — work saved here`; no toast or banner; page fetch log empty | Server access log stayed at 248 lines (no new request); IndexedDB outbox 16 ops, 16 unique `op_id`s | Nothing arrived; 16 ops still queued |
| B | Settings → Developer → `Open All Sections` → `Disable Manual Offline Mode`; waited 4 s | `localStorage["pedigree_manual_offline_v1"] = "false"`; header normal; `Online · 1 minute ahead`; `Status: Online & Reachable`; Host Telemetry `... · Online`; **but** line `Manual App Offline Mode active — network actions held locally.` stayed under the status until a full page reload (`QUEUE-STALE-2`) | Page fetch log empty; server log still 248 lines; outbox still 16 ops | Nothing drained; stale notice shown (`QUEUE-STALE-2`) |
| C | On the Development screen before clicking Reload: Host Telemetry and Sync Outbox panel | `SW: auto · Outbox: 0`; `0 ops · 0 conflicts · 0 events`; after `Reload Sync Outbox State`: `Outbox: 16`, `16 ops · 0 conflicts · 0 events` | IndexedDB outbox 16 ops throughout | Wrong-zero display until manual reload of counters (`QUEUE-STALE-1`) |
| D | Deliberate page reload online at `/settings/`; waited for load | No toast or banner; `manualLS` `false`; header normal | Server log +6 lines: `GET /settings/`, `GET /version.json?_ts=...`, `GET /status.json?_ts=...`, `GET /build.json`, `GET /sw.js` ×2 — normal page-load and update-check requests, no sync request | Nothing arrived twice; outbox after reload 16 ops, 16 unique ops |
| E | Post-reload screen checks (SPA navigation) | Herd `Active (12)` / `Archived (282)`, exactly 1 `Job48 Queue Edited` row with `Q48-ADD`; record `Weights & Care Journal (1 entry)`, `Job48 offline weight` ×1, `6 lb 8 oz`; `Rabbit Breeding & Kindling Ledger (4)`, Job48 breeding ×1, `Job48 offline breeding` ×1; Dashboard `Open Chores 13`, each of the 6 cascade chores ×1, `Job48 offline chore` ×1, `Job48 calendar probe` ×1, no Google Calendar prompt; Settings `Farm / Rabbitry Name` `Job48 Queue Farm` | Outbox 16; Host Telemetry `339 records · Online` (baseline 328, +11 records from the offline actions); SW active/controlling; precache 128; OPFS DB 520,192 B | Each item saved once and shown once; no duplicate toast, row, task, care log, breeding, setting or op |

No outbox operation had a duplicate `op_id` (16 rows, 16 unique ids) before the network returned, after `Disable Manual Offline Mode`, and after the online reload. The Google Calendar offline probe produced one `.ICS` fallback download/toast and no pending-calendar state; nothing arrived for it when the network returned.

### Defects (named and not fixed)

#### Queued items that did not drain — `QUEUE-STUCK-1` to `QUEUE-STUCK-8`

All eight share one cause: the outbox rows stay in `pedigree_sync_v1.sync_outbox` because the keeper build has no reachable drain transport (P2P and cloud sync modules hidden, `Cloud App-Folder Sync: Disabled (opt-in)`, Hub has no Sync section), and no online listener or retry drains the queue after the network returns or after Manual Offline Mode is disabled.

**Outcome (defect job, 2026-12-17): recorded, not fixed.** Checked in the code and repeated in the cloud browser on fresh `origin/main` `7deef21ca`, production keeper build `assets/index-QPsiEoOx.js` (`builtAt` `2026-12-17T18:04:29.770Z`, `commit` `7deef21c`, `dev: false`). The outbox is a local delta log, not an automatic network send queue in this keeper build: `p2p-sync` and `cloud-sync` are hidden and the Sync panel is stubbed out, so there is no reachable drain transport. The only background cloud sync scheduler (`recordOutboxOps` -> `scheduleBackgroundCloudSync`) runs only after a save, returns early unless cloud sync is enabled, automatic and holding an in-memory token, and is never retriggered by the browser `online` event or by disabling Manual Offline Mode. In the hidden cloud-sync path, `runCloudAppFolderSync` checks `getEffectiveOnlineStatus()` so an offline/manual-offline tick is skipped, and no connectivity listener reschedules it; a switch-off plus network-back drain therefore also waits for a new save or the hidden manual Sync button. In the keeper build even that path is off (`Cloud App-Folder Sync: Disabled (opt-in)`, no token). The browser repeat queued one settings op offline (`Job49 Queue Farm`), showed `Status: Manual App Offline Mode` with `pedigree_manual_offline_v1 = "true"`, restored `navigator.onLine` and fired `online` (5 s: 0 fetch calls, 1 op), then clicked `Disable Manual Offline Mode` (`Status: Online & Reachable`, `pedigree_manual_offline_v1 = "false"`; 6 s: 0 fetch calls, same 1 op id), with the stale notice `Manual App Offline Mode active — network actions held locally.` still shown. No code change is made here: the small trigger fix in the hidden cloud-sync path would not drain anything in the keeper build, and the keeper fix is a product change (give the keeper a reachable drain/clear control, or stop queueing when no transport exists) that crosses hidden modules, UI and the boot-size budget. Details and the change needed are in [`queue-stuck-1-8-outcome-2026-12-17.md`](../state/queue-stuck-1-8-outcome-2026-12-17.md). `QUEUE-STALE-1`, `QUEUE-STALE-2` and `QUEUE-UI-3` stay recorded; the stale notice does not gate the drain (`getEffectiveOnlineStatus()` reads manual offline and probe status, not `probeDetail`), so it is not the same cause.

| Defect ID | Queued item and record | Screen and exact words | Keeper could hit it? | Outbox proof after network back and reload |
| --- | --- | --- | --- | --- |
| `QUEUE-STUCK-1` | Animal `Job48 Queue Edited (Q48-ADD)` — create, rename and weight update (3 ops: `feb162d0-6969-47a6-9a00-efce69cc250c`, `194671e5-ee5a-411f-9fed-c707b97b020d`, `e3708e79-e41d-4986-8f6f-6a210b51a93b`) | Herd: `Job48 Queue Rabbit (Q48-ADD) saved.`, then `Job48 Queue Edited (Q48-ADD) saved.`, record `Job48 Queue Edited` / `Weight 6 lb 8 oz` | **Yes** — any offline add/edit/weight save | 3 ops retained in IndexedDB, none sent |
| `QUEUE-STUCK-2` | Care log `Job48 offline weight` (1 op: `4581f5bc-4043-407a-a136-0fde09f7f838`, `careLog` `__create__`, 2948 g) | Animal record: `Weight Check logged.`; `Weights & Care Journal (1 entry)`; `Job48 offline weight` / `6 lb 8 oz` / `Dec 17, 2026 · Weight Check` | **Yes** — any offline weight or care entry | 1 op retained, none sent |
| `QUEUE-STUCK-3` | Breeding `Job48 Queue Edited × Copper Creek Firestorm` (1 op: `76a35869-2ead-4d7e-ac2b-317d7552a53e`, `breeding` `__create__`) | Breeding: `Logged Copper Creek Firestorm × Job48 Queue Edited and cascaded 6 chores.`; ledger `Job48 Queue Edited × Copper Creek Firestorm · Bred · COI 0.00%` / `Bred Dec 17, 2026 · Due Jan 17, 2027` / `Job48 offline breeding` | **Yes** — any offline breeding | 1 op retained, none sent |
| `QUEUE-STUCK-4` | Six cascaded breeding chores (6 ops: `22c39b9c-0479-4662-b5c4-38f7b6c04bfd`, `31fe9ea5-548c-41d1-b011-74f3f7459eef`, `441fd885-844a-40b5-8bbe-491143641659`, `53416505-37a1-4e71-9a3a-f64203e0c15d`, `599101d2-6ad2-47d7-b236-d3dede7a8cdf`, `e849791f-088d-4c3b-8975-1409e8f3e273`) | Breeding preview: `Auto-cascade 6 Master Task List chores (Expected Kindling: Jan 17, 2027)`; toast `Logged Copper Creek Firestorm × Job48 Queue Edited and cascaded 6 chores.`; Dashboard shows each chore once | **Yes** — any offline breeding | 6 ops retained, none sent |
| `QUEUE-STUCK-5` | Chore `Job48 offline chore` (1 op: `e7450102-3131-479b-90d5-15badc70963b`, `task` `__create__`) | Dashboard: `Chore saved.`; `Open Chores 12`; `Job48 offline chore` / `Care · Due Dec 17, 2026` | **Yes** — any offline chore save | 1 op retained, none sent |
| `QUEUE-STUCK-6` | Workspace name `Job48 Queue Farm` (1 op: `63e517dc-e494-4151-9c01-5661688a1a15`, `settings` `workspaceName`) | Settings → Farm & Breeder Identity: `Farm / Rabbitry Name` `My Workspace` → `Job48 Queue Farm`; `Preferences saved successfully.` | **Yes** — any offline settings change | 1 op retained, none sent |
| `QUEUE-STUCK-7` | Calendar destination settings: Google Calendar mode with auto-send enabled (2 ops: `b194eaa6-bdac-4c28-a5c2-7f8d3a20850b`, `f7c97d86-d283-43b8-93a5-e00c912132ba`, `settings` `calendarSync`) | Settings: `Calendar Destination Mode` / `Google Calendar Web Links + .ICS Fallback`; checkbox `Automatically send newly added tasks to calendar` (no toast on change) | **Yes** — any keeper who changes these two calendar controls | 2 ops retained, none sent |
| `QUEUE-STUCK-8` | Chore `Job48 calendar probe` (1 op: `59d5752a-54bb-49c3-a571-3a0738ada176`, `task` `__create__`) | Dashboard: `Chore saved. Offline — downloaded .ICS with an alarm. The alarm rings only once you import the file or connect Google Calendar.`; `Open Chores 13`; `Job48 calendar probe` / `Care · Due Dec 17, 2026` | **Yes** — any offline chore saved in Google Calendar mode | 1 op retained, none sent |

#### Queue display and control defects

| Defect ID | Screen, exact words and observed state | Keeper could hit it? | Likely cause (not fixed) |
| --- | --- | --- | --- |
| `QUEUE-STALE-1` | Development → Host Telemetry and `Sync Outbox, Cloud Gate & Native Events`: `Network, Update & Sync` / `Online` / `SW: auto · Outbox: 0`, panel `0 ops · 0 conflicts · 0 events` and `Delta Sync Outbox / Conflicts 0 ops · 0 conflicts` while IndexedDB `sync_outbox` holds 16 ops. Clicking `Reload Sync Outbox State` then shows `Outbox: 16` and `16 ops · 0 conflicts · 0 events`. Reproduced offline with 13 ops and again after a fresh online reload with 16 ops. | **Yes** — open Developer → Runtime & Sync with queued ops | `DevelopmentScreen.tsx` initializes `liveSyncOps` from `syncOperationsProp` (an empty array when the cloud-sync module is hidden) and its auto-load effect runs only while `liveSyncOps === null || liveSyncConflicts === null`; the counters appear as 0 until the manual `Reload Sync Outbox State` button reloads them from IndexedDB. |
| `QUEUE-STALE-2` | Development → `Connectivity Governor & Clock Causality` after `Disable Manual Offline Mode`: `Online · 1 minute ahead`, `Status: Online & Reachable`, button `Enable Manual Offline Mode`, header normal and `localStorage["pedigree_manual_offline_v1"] = "false"`, but the line `Manual App Offline Mode active — network actions held locally.` stays visible under the status. It disappears only after a full page reload. | **Yes** — enable then disable Manual Offline Mode without running a failed connectivity probe in between | `setManualOfflineMode(false)` in `src/storage/storageProtection.ts` clears `probeDetailState` only when `probeStatusState === 'unreachable'`; when probe state is still `'idle'`, the message written on enable stays. |
| `QUEUE-UI-3` | Development → Runtime & Sync → button `Open Sync & Delta Channel UI` opens `/import-export/` (`Import / Export Hub`); the Hub offers only `All Sections`, `01 · System Backup`, `02 · Imports` and `03 · Exporters`, with no Sync section or queue controls. Combined with `Cloud App-Folder Sync: Disabled (opt-in)`, a keeper has no reachable way to drain the queued outbox. | **Yes** — any click on `Open Sync & Delta Channel UI` in this keeper build | Sync modules (`p2p-sync`, `cloud-sync`) are hidden in the keeper build; the Development button opens the Hub, whose sync section is not rendered. |

### Why this is "not drained" and not "arrived twice"

- **Nothing arrived twice:** counts, lists, toasts and IndexedDB `op_id`s all showed one copy of each saved item after the network returned and after reload; no toast repeated and no pending calendar prompt appeared. The only repeat-like display was the stale manual-offline notice after disabling the switch (`QUEUE-STALE-2`), which is shown when it should be gone rather than duplicated.
- **Nothing drained:** no sync request appeared in the page fetch log or the server access log after `navigator.onLine = true` + `online` event (log stayed at 248 lines), after `Disable Manual Offline Mode` (still 248 lines), or while waiting 4 s. Only a deliberate page reload made requests (6 normal page-load/update-check lines). The 16 ops stayed in IndexedDB after that reload.
- **Queue actions that did not queue:** the offline release-manifest check showed `Skipped update check because device is offline.` and made 0 requests; the Google Calendar save downloaded one `.ICS` fallback and kept no pending state; `Flush Vault to Sync Folder` said `Connect a Backup Sync folder first.`; `Connect Backup Folder` was aborted at the native directory picker (`showDirectoryPicker ... user aborted a request`), a cloud-browser limit rather than an app refusal.
- **No sync or cloud-folder action could be queued:** Cloud App-Folder Sync is disabled opt-in, the Hub has no Sync section and P2P/cloud sync are hidden in this keeper build; only the local `sync_outbox` queue existed.

### Limits

- **Offline was simulated in the cloud browser:** this chat had no Playwright `preview_playwright` tool, so the walk overrode `Navigator.prototype.onLine` to return `false`, dispatched `Event('offline')`, and wrapped page `fetch` to reject and log attempts. The local static server and preview tunnel stayed up, so reloads while "offline" were not walked (job 47 covers offline cold boot). Network return was the inverse (`onLine` true, `Event('online')`, original `fetch` restored). This is in-page offline emulation, not browser-level offline mode or a real radio cut.
- **One browser and one width:** cloud Chrome 158 (Windows UA), viewport 1024 × 693 only, DPR 1. No phone, installed PWA, 390 width or 1280 width; no OS-level focus or visibility event.
- **No sync backend or second device:** there is no cloud account, cloud folder or second device in the walk, so "arrived twice" was checked in the local keeper workspace, IndexedDB outbox, toasts and screen rows, not on a remote peer.
- **Folder picker:** the cloud browser aborted `showDirectoryPicker` (`The user aborted a request`), so Backup Sync Folder could not be connected and its pre-prune copy path was not exercised. No folder sync was queued.
- **Sample data only:** one fresh sample Rabbit workspace plus synthetic test records; no photos were added during this walk; no screenshots were taken (exact screen words were recorded instead).
- **No code changed:** this is a record only; no app code, copy, tests, prompts, scorecard, deploy files, budgets, ceilings or `verify:*` thresholds were changed.

### Cleanup

Stopped the local static server on port 3006 (PID 28827) and removed the temporary `/tmp/job48-*` serve copy, script and logs. Only the findings page, state page, two README rows in each index, `IDLE_WORK.md` job 48 and the wire entry remain in the docs change.

## PART 2 — FOR AI / DEVELOPERS

**Job:** idle-work job 48, "The network drop": *Network back after a queue. Done when anything that arrived twice is named.* Record only; no app code, copy, tests, prompts, scorecard, deploy files, budgets, ceilings or `verify:*` thresholds changed.

**State page:** [`docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md`](../state/network-back-after-queue-cloud-walk-2026-12-17.md).

**Defect-job outcome page:** [`docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`](../state/queue-stuck-1-8-outcome-2026-12-17.md).

**Build:** fresh `origin/main` `cff50d4ead2292319cbdd0a4bba5d9748ab01f34`; production keeper build, base `/`, `dev: false`; `dist/build.json` = `{ "entry": "assets/index-DTwc90wU.js", "appVersion": "0.1.0-alpha.3", "builtAt": "2026-12-17T15:31:38.601Z", "commit": "cff50d4e", "dev": false }`; entry 378,402 B sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d`; `sw.js` 36,291 B sha256 `1fdac3797518815ae2475b925a04dc738f4311abcb9756936b06a335798034d0`; precache 128 entries / 4407.78 KiB.

**Method:** cloud browser tab via the preview host; served a copy of `dist/` with a Python static server on port 3006 (`.wasm` MIME, access log `/tmp/job48-server.log`). Seeded a fresh sample Rabbit workspace online, waited for `sw.js` active and controlling with 128 precache entries, verified `sync_outbox` baseline 0 ops through IndexedDB `pedigree_sync_v1`. Offline emulation and the `fetch` logger/outbox reader were injected with `preview_debug` `evaluate`; state checks read IndexedDB, OPFS `/db/pedigree_master.sqlite`, `localStorage`, the server access log and exact DOM text. SPA navigation was used while offline so the injected `navigator.onLine`/`fetch` state survived; one deliberate full reload was done after restoring the network online.

**Outbox contents after the queue (16 ops, 16 unique `op_id`s, entity `dev-9a150ae1`):**

| Entity | Field | Op id | Item |
| --- | --- | --- | --- |
| `animal` | `__create__` | `feb162d0-6969-47a6-9a00-efce69cc250c` | `Job48 Queue Rabbit` (`Q48-ADD`, later renamed) |
| `animal` | `name` | `194671e5-ee5a-411f-9fed-c707b97b020d` | `Job48 Queue Edited` |
| `careLog` | `__create__` | `4581f5bc-4043-407a-a136-0fde09f7f838` | `Job48 offline weight` 2948 g |
| `animal` | `weightGrams` | `e3708e79-e41d-4986-8f6f-6a210b51a93b` | 2948 |
| `breeding` | `__create__` | `76a35869-2ead-4d7e-ac2b-317d7552a53e` | `Job48 Queue Edited × Copper Creek Firestorm` |
| `task` | `__create__` | `22c39b9c-0479-4662-b5c4-38f7b6c04bfd` | `Expected Kindling Check & Kit Count: Job48 Queue Edited (× Copper Creek Firestorm)` |
| `task` | `__create__` | `31fe9ea5-548c-41d1-b011-74f3f7459eef` | `Place Nestbox: Job48 Queue Edited (× Copper Creek Firestorm)` |
| `task` | `__create__` | `441fd885-844a-40b5-8bbe-491143641659` | `Rebreed Readiness Check: Job48 Queue Edited` |
| `task` | `__create__` | `53416505-37a1-4e71-9a3a-f64203e0c15d` | `Wean Kits: Job48 Queue Edited (× Copper Creek Firestorm)` |
| `task` | `__create__` | `599101d2-6ad2-47d7-b236-d3dede7a8cdf` | `Palpation Check: Job48 Queue Edited (× Copper Creek Firestorm)` |
| `task` | `__create__` | `e849791f-088d-4c3b-8975-1409e8f3e273` | `Remove & Clean Nestbox: Job48 Queue Edited (× Copper Creek Firestorm)` |
| `task` | `__create__` | `e7450102-3131-479b-90d5-15badc70963b` | `Job48 offline chore` |
| `settings` | `workspaceName` | `63e517dc-e494-4151-9c01-5661688a1a15` | `Job48 Queue Farm` |
| `settings` | `calendarSync` | `b194eaa6-bdac-4c28-a5c2-7f8d3a20850b` | `deliveryMode: google_calendar`, `autoAddNewTasks: false` |
| `settings` | `calendarSync` | `f7c97d86-d283-43b8-93a5-e00c912132ba` | `deliveryMode: google_calendar`, `autoAddNewTasks: true` |
| `task` | `__create__` | `59d5752a-54bb-49c3-a571-3a0738ada176` | `Job48 calendar probe` |

**Network-back evidence:** after `__job48SetOffline(false)` (5 s wait) page fetch log was empty and `/tmp/job48-server.log` stayed at 248 lines. After `Disable Manual Offline Mode` (4 s wait) fetch log was empty and server log still 248 lines. Outbox remained 16 ops / 16 unique `op_id`s. Only the deliberate reload added 6 server lines (`GET /settings/`, `GET /version.json?_ts=1797522495140`, `GET /status.json?_ts=1797522495140`, `GET /build.json`, `GET /sw.js` ×2). After reload: Herd `Active (12)`, `Archived (282)`, one Job48 row; record `Weights & Care Journal (1 entry)`, `6 lb 8 oz`; Breeding `Rabbit Breeding & Kindling Ledger (4)`, one Job48 row and one note; Dashboard `Open Chores 13`, each cascade chore ×1, `Job48 offline chore` ×1, `Job48 calendar probe` ×1; Settings `Job48 Queue Farm`; Host Telemetry `339 records · Online`; OPFS DB 520,192 B; SW active/controlling; precache 128.

**Code anchors (read, not changed):**

- `src/hooks/useWorkspaceStore.ts` `recordOutboxOps` appends `SyncOperation`s; `src/hooks/workspaceStore/useSyncActions.ts` schedules background cloud sync only when cloud sync is enabled and a token is present, and gates `executeCloudAppFolderSync`/manual sync; `src/storage/localSyncChannels.ts` `loadAllSyncOperationsFromIdb` and `queueSyncOperations` use IndexedDB `pedigree_sync_v1` store `sync_outbox`.
- No automatic online drain was observed in the keeper build; `p2p-sync` and `cloud-sync` are hidden in `src/app/moduleHiderIds.ts`, Import / Export Hub renders only the backup/imports/exporters sections, and Development shows `Cloud App-Folder Sync: Disabled (opt-in)`.
- `src/components/DevelopmentScreen.tsx`: `liveSyncOps` state initialized from `syncOperationsProp`; auto-load effect runs only while `liveSyncOps === null || liveSyncConflicts === null`; `Reload Sync Outbox State` calls `refreshSyncCounters()` (`loadAllSyncOperationsFromIdb` + `loadAllSyncConflictsFromIdb`) -> `QUEUE-STALE-1`.
- `src/storage/storageProtection.ts`: `setManualOfflineMode(true)` sets `probeDetailState = 'Manual App Offline Mode active — network actions held locally.'`; `setManualOfflineMode(false)` only clears `probeDetailState` when `probeStatusState === 'unreachable'`, so it remains when probe state is `'idle'` -> `QUEUE-STALE-2`.
- `src/components/development/RuntimeSyncWorkspace.tsx`: `Open Sync & Delta Channel UI` calls `onOpenImportExportHub`; the keeper Hub has no Sync section -> `QUEUE-UI-3`.
- Calendar offline fallback and update check (`Skipped update check because device is offline.`) made 0 network requests and persisted no pending state; calendar offline save downloaded one `.ICS` with an alarm toast. `Flush Vault to Sync Folder` requires a connected Backup Sync folder (`Connect a Backup Sync folder first.`).

**Defects recorded (no fixes applied):** `QUEUE-STUCK-1`–`QUEUE-STUCK-8` (8 queued items / 16 ops not drained), `QUEUE-STALE-1` (Development outbox shows 0 until `Reload Sync Outbox State`), `QUEUE-STALE-2` (stale manual-offline notice after disabling), `QUEUE-UI-3` (`Open Sync & Delta Channel UI` lands on a Hub without Sync controls). Duplicate records/ops/toasts: none found. **Outcome (defect job, 2026-12-17):** no source change. The keeper outbox has no reachable drain transport by design (hidden `p2p-sync`/`cloud-sync`, Sync panel stubbed, `Cloud App-Folder Sync: Disabled (opt-in)`), and the hidden cloud-sync auto path is not retriggered by `online` or by disabling Manual Offline Mode; repeated in the cloud browser on `7deef21ca`: 1 queued op stayed queued with 0 fetch calls. Cause, needed change and evidence: [`queue-stuck-1-8-outcome-2026-12-17.md`](../state/queue-stuck-1-8-outcome-2026-12-17.md).

**Checks run for this docs-only change:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `npm run verify:wire-index`, `npm run verify:landing-tree`, `npm run verify:wire`.

**Cleanup:** stopped local server PID 28827 on port 3006; removed `/tmp/job48-*` serve copy, server script, build log and access log; only docs, wire, `IDLE_WORK.md` job 48 and README rows remain in this change.
