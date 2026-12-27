SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 72 — network rows: drop, return, drop; a queue; a short hiccup

**Last-Edited Timestamp:** 2026-12-27

## PART 1 — FOR HUMANS

Idle-work shape 72 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *Network comes and goes in a row: drop mid-action, return, drop again; gone long enough for a queue to build; a hiccup shorter than one retry. Done when each ordering is written with what the keeper saw, and anything saved twice or lost is a defect.*

**One defect was found: `NET-ROW-72-1`.** After the network came back, Developer's Sync Outbox panel said `0 ops · 0 conflicts · 0 events` while 11 saved operations were waiting in the local outbox. Pressing `Reload Sync Outbox State` showed `11 ops · 0 conflicts · 0 events`. Nothing was saved twice and nothing was lost in any of the three orderings. No code was changed.

Queued operations did not drain after the network returned: this keeper build has no reachable send transport (`Cloud App-Folder Sync: Disabled (opt-in)`, `Backup Sync Folder: Not connected`), the same known behavior recorded in job 48 as `QUEUE-STUCK-1` to `QUEUE-STUCK-8`. This walk therefore saw no drain order to write down.

### Build stamp walked

| Item | Value |
| --- | --- |
| Repo and base | `AskKim/A3-5`, `main` at `1ad7b214b` |
| Build | dev preview (Vite dev, `/build.json`: `entry: "dev"`, `dev: true`) |
| `/build.json` | `appVersion: "0.1.0-alpha.4"`, `builtAt: "2026-12-27T02:45:46.659Z"`, `commit: "1ad7b214"`, `repoHead: "1ad7b214"`, `repoDirty: false` |
| Browser | Cloud preview browser, Chrome/158.0.0.0 UA on Windows, one tab, same-origin Vite preview host |
| Sizes walked | 390 × 844 (phone) and 1280 × 900 (desktop) |
| Service worker | Not controlling (dev preview) |
| Workspace | Fresh sample Rabbit workspace, then synthetic `Shape72 …` records |
| Network in the walk | In-page cut: `navigator.onLine` forced false, `offline` / `online` events fired, and `window.fetch` rejected while offline and failed in-flight requests at the drop. This is not a real radio cut. |

### What the keeper saw, one row per ordering

| # | Ordering | 390 × 844 — what the keeper saw, in order | 1280 × 900 — what the keeper saw, in order | Saved twice / lost / screen mismatch | Defect |
| --- | --- | --- | --- | --- | --- |
| 1 | Drop mid-save, return, drop again before the save settles | Add Rabbit `Shape72 Net Order1` / `S72-1`, tap `Save Rabbit`: cut at +33 ms while the dialog showed `Saving Rabbit...`; mobile banner `No connection. Everything you save stays on this device.` with `Try again` appeared; at +246 ms the dialog closed with toast `Shape72 Net Order1 (S72-1) saved on this device only. Not sent.`; Herd `Active (11)` → `Active (12)` and the row appeared. Edit S72-1 to `Shape72 Drop Again 1`, tap `Save Rabbit`: cut at +21 ms (banner `No connection. Everything you save stays on this device.` + `Try again`); back at +88 ms (banner gone); cut again at +141 ms before the save settled (banner back); save settled at +262 ms with toast `Shape72 Drop Again 1 (S72-1) saved on this device only. Not sent.`; row `S72-1 · Shape72 Drop Again 1`. | Edit S72-1 to `Shape72 Desk Drop 1`, tap `Save Rabbit`: cut at +23 ms → header pill `Offline Ready` appeared (no mobile banner; `lg:hidden`); back at +102 ms → pill gone; cut again at +131 ms before settle → pill back; at +246 ms toast `Shape72 Desk Drop 1 (S72-1) saved on this device only. Not sent.` with the `Offline Ready` pill visible; back at +908 ms → pill gone, toast still visible briefly. Row once after reload. | None. Saved once; one outbox op per save (`lc1` create, `lc2` / `lc3` / `lc6` / `lc7` name). No duplicate, no loss. | None |
| 2 | Offline long enough for a queue to build, then restore and watch the drain order | Offline: mobile banner `No connection. Everything you save stays on this device.` + `Try again`. Edit S72-1 to `Shape72 Phone Queue A` → toast `Shape72 Phone Queue A (S72-1) saved on this device only. Not sent.`; Dashboard → `Add Task` `Shape72 Phone Queue B` → toast `Task Shape72 Phone Queue B saved. Next due 2026-12-26. Saved on this device only. Not sent.`; `Open (7)` → `Open (8)` and the task row appeared. Restore: banner gone, no toast, screen unchanged; IndexedDB outbox `pedigree_sync_v1.sync_outbox` went 9 → 11 ops, 11 unique `op_id`s, queued order `lc10` rename then `lc11` task. No drain; 10 s wait kept 11 ops; an earlier phone pass with 5 ops and a fetch logger saw 20 s with 0 fetch requests and outbox stayed 5. Developer → Runtime & Sync → `Sync Outbox, Cloud Gate & Native Events` showed `0 ops · 0 conflicts · 0 events` and `Delta Sync Outbox / Conflicts 0 ops · 0 conflicts`; `Cloud App-Folder Sync Disabled (opt-in)`, `Backup Sync Folder Not connected`; pressing `Reload Sync Outbox State` changed it to `11 ops · 0 conflicts · 0 events` and `Delta Sync Outbox / Conflicts 11 ops · 0 conflicts`. Reload online: Herd `Active (12)` with one `S72-1` row `Shape72 Phone Queue A`; Dashboard tasks `Shape72 Queue B`, `Shape72 Desk Queue B` and `Shape72 Phone Queue B` each once, `Open (8)`; outbox still 11 unique ops (`lc1`–`lc11`). | Offline: header pill `Offline Ready` (no mobile banner). Edit S72-1 to `Shape72 Desk Queue A` → toast `Shape72 Desk Queue A (S72-1) saved on this device only. Not sent.`; Dashboard → `Add Task` `Shape72 Desk Queue B` → toast `Task Shape72 Desk Queue B saved. Next due 2026-12-26. Saved on this device only. Not sent.`; `Open (6)` → `Open (7)`. Restore: header pill gone, no toast, screen unchanged; outbox stayed 9 ops / 9 unique ids across a 5 s wait. No drain order. | Screen mismatch `NET-ROW-72-1`: Developer says `0 ops · 0 conflicts · 0 events` while 11 ops are queued (5 at the first check). Nothing saved twice or lost. | `NET-ROW-72-1` |
| 3 | A hiccup shorter than one retry (100 ms, retry delay 250 ms) | Idle hiccup: offline for 100 ms with nothing in flight → mobile banner `No connection. Everything you save stays on this device.` + `Try again` appeared at +18 ms; Host Telemetry showed `Tier 5 · 0% quota · 330 records · Offline` and `Offline · 1 minute ahead`; restore → banner gone at +117 ms; no fetch or retry started; no toast; screen back as before. In-flight check: Developer → `Check Release Manifest Now` started `version.json` and `status.json`; cut at +21 ms failed both in flight → banner + `Offline` / `Offline · 0 ms skew`; back at +120 ms (99 ms hiccup) → banner gone; both requests retried at +271 ms (250 ms after the failure) and returned 200; `Last Manifest Check` became `2026-12-27T03:00:40.001Z`, `Running / Remote App Version` read `v0.1.0-alpha.4 / v0.1.0-alpha.4`, and `Gate Decision: Ready to Update Safely`. | Idle hiccup: offline for 100 ms → header pill `Offline Ready` appeared at +22 ms and disappeared at +120 ms (about 98 ms offline); no mobile banner; no retry. In-flight check: `Check Release Manifest Now`; cut at +21 ms failed both in flight → header pill `Offline Ready` appeared (no mobile banner); back at +120 ms → pill gone; both requests retried at +277 ms from the tap (256 ms after the failure) and returned 200; `Last Manifest Check` became `2026-12-27T03:05:20.001Z`, Remote App Version `v0.1.0-alpha.4 / v0.1.0-alpha.4`, `Gate Decision: Ready to Update Safely`. | None. With no request in flight, the 100 ms hiccup started no retry. With a manifest check in flight, both requests failed once and each retried at about +250 ms even though the network returned at about +100 ms; the screen showed only the brief offline bar or pill, then the normal success, no error or unreachable notice. Nothing saved twice or lost. | None |

### Timing note on ordering 1

In one pass the second cut landed at the save-settle boundary (about +199 ms after the tap): the toast read plain `Shape72 Net Order1 Edit (S72-1) saved.` and the mobile banner `No connection. Everything you save stays on this device.` appeared with it. The record saved once and the toast did not claim a send. In the pass with the second cut at +141 ms, before settle, the toast carried the offline form `saved on this device only. Not sent.`

### Defect ids and keeper sentences

| Defect id | Keeper sentence | Status |
| --- | --- | --- |
| `NET-ROW-72-1` | "The sync screen says 0 ops even though eleven saves are waiting in the queue; it only shows 11 after I press Reload Sync Outbox State." | Open, not fixed. Same behavior as `QUEUE-STALE-1` recorded in job 48. Kept finding: [`../findings/NET-ROW-72-1.md`](../findings/NET-ROW-72-1.md). |

### Worst three

1. `NET-ROW-72-1` — Developer's Sync Outbox panel says `0 ops · 0 conflicts · 0 events` while 11 ops are queued; `Reload Sync Outbox State` then shows `11 ops · 0 conflicts · 0 events`.

No second or third defect: ordering 1 and ordering 3 had no saved-twice, lost or false-screen case. No code, test, check, prompt, budget, ceiling, deploy file or protected file was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** dev preview, commit `1ad7b214b` (main), `builtAt` `2026-12-27T02:45:46.659Z`, `appVersion` `0.1.0-alpha.4`, `dev: true`.
- **Phone size:** 390 × 844, Cloud preview browser Chrome/158 UA, one tab. **Desktop size:** 1280 × 900, same tab.
- **Offline simulation:** in-page `navigator.onLine` override, `offline` / `online` events, and a `window.fetch` wrapper that rejects while offline and rejects in-flight calls when the cut starts. No reload while offline; SPA navigation only. Not a radio cut and not the production service worker.
- **Ordering 1 evidence:** phone add `Shape72 Net Order1` / `S72-1` (`lc1`, create) — cut +33 ms, banner at +56 ms, toast at +246 ms `Shape72 Net Order1 (S72-1) saved on this device only. Not sent.`, `Active (11)` → `Active (12)`. Phone edit `Shape72 Drop Again 1` (`lc6`, name) — cuts at +21 ms and +141 ms, returns at +88 ms and +903 ms, toast at +262 ms with offline wording. Desktop edit `Shape72 Desk Drop 1` (`lc7`, name) — cuts at +23 ms and +131 ms, returns at +102 ms and +908 ms, toast at +246 ms with offline wording, header `Offline Ready` pill instead of the mobile banner.
- **Ordering 2 evidence:** phone pass queued `lc10` (`animal.name` → `Shape72 Phone Queue A`) and `lc11` (`task.__create__` → `Shape72 Phone Queue B`); restore kept outbox at 11 ops across 10 s; Developer panel read `0 ops · 0 conflicts · 0 events` until `Reload Sync Outbox State` read `11 ops · 0 conflicts · 0 events`; after reload, outbox 11 ops / 11 unique `op_id`s, logical counters `1`–`11`. An earlier phone pass queued `lc3` (`animal.name` → `Shape72 Queue A`), `lc4` (`task.__create__` → `Shape72 Queue B`), `lc5` (`settings.workspaceName` → `Shape72 Queue Farm C`); restore kept 5 ops / 5 unique ids with 0 fetch calls over 20 s. Desktop pass queued `lc8` (`animal.name` → `Shape72 Desk Queue A`) and `lc9` (`task.__create__` → `Shape72 Desk Queue B`); restore kept 9 ops / 9 unique ids over 5 s. No duplicate or lost record after reload.
- **Ordering 3 evidence:** phone idle 100 ms hiccup: no fetch/retry; browser banner appeared ~18 ms and cleared ~17 ms after restore. Phone in-flight check (`App Update Policy & Release Gate Inspector` → `Check Release Manifest Now`): `version.json` and `status.json` failed in flight at +21 ms, network back at +120 ms (99 ms hiccup), retries started +271 ms from tap (250 ms after failure) and both returned 200; `Last Manifest Check` `2026-12-27T03:00:40.001Z`. Desktop in-flight check: same 99 ms hiccup, retries at +277 ms from tap (256 ms after failure), `Last Manifest Check` `2026-12-27T03:05:20.001Z`; desktop idle 100 ms hiccup: header `Offline Ready` pill appeared at +22 ms and cleared at +120 ms.
- **Code anchors read, not changed:** `src/storage/storageProtection.ts` (`useConnectivityStatus`, `getEffectiveOnlineStatus`, `markNetworkUnreachable`), `src/app/localSaveNotice.ts`, `src/storage/pwaUpdateManager.ts` (`fetchJsonNoStore` retry `AUTO_APPLY_RETRY_MS = 250`, `NETWORK_RECOVERY_RECHECK_MS = 5000`), `src/components/DevelopmentScreen.tsx` / `src/hooks/workspaceStore/syncCloudActions.ts` (outbox display and background cloud sync gating).
- **Checks:** `npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. Docs only.
