SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network flaps in a row — shape 72 walk (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 72: "Network comes and goes in a row: drop mid-action, return, drop again; gone long enough for a queue to build; a hiccup shorter than one retry. Done when each ordering is written with what the keeper saw, and anything saved twice or lost is a defect." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, budget, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `origin/main` `0b4b64285` at walk time; keeper build `npm run build` on that tree, base `/`. `dist/build.json`: entry `assets/index-CzLzkV0V.js`, 378,608 B; sha256 `4cfd37ff2f3c535f63472e5df4673be06f5a702957384e7098867409a953ce6d`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T17:43:42.300Z`, `commit 0b4b6428`, `dev false`; `sw.js` 39,827 B sha256 `df51e804e476f7ac8c683152c43135ca7e0b47d7c50f72d4ea578f0175ed4f06`; PWA precache 124 entries / 4,649.71 KiB.

**Merge timing:** the walk ran before the landing merge. `origin/main` moved to `6df044e9c` (reflow zoom look page and small code changes) before this docs page landed; this page was merged forward and landed on top of `6df044e9c`. No app file was changed by this walk.

**Browser and server:** cloud preview Chromium (Chrome/158.0.0.0 user agent, Windows) through the chat preview host, page screenshots at 1280 × 900 and 390 × 844; static server `python3 -m http.server 3000 --bind 0.0.0.0 --directory dist`. Workspace `Flap Farm`, Rabbit, empty onboarding. Not a phone, installed PWA, Firefox, Safari or Android WebView.

## PART 1 — FOR HUMANS

**Short answer: shape 72 is MET — each ordering is written below with the exact words the keeper saw, and nothing was saved twice or lost. One defect is named: `NETWORK-HICCUP-STUCK-OFFLINE-1`. A 200 ms hiccup that aborts only the app's update/status polls can leave the app saying `No Internet` after the network is back, skip later update checks, and show a false unreachable status until a probe or reload.**

**Post-fix update:** `NETWORK-HICCUP-STUCK-OFFLINE-1` was fixed in `d7223b7b3` (landed in `f7074c957`) and re-run on the landed build; the 200 ms hiccup no longer sticks. See "Post-fix re-run on landed build" under Ordering 3.

### What the keeper saw, in order

The workspace started empty as `Flap Farm` (Rabbit). Seven animals were added across the three orderings: `Flap Mid Doe` (`FM-1`), `Flap Again Doe` (`FM-2`), `Queue Long Buck` (`QL-3`), `Queue Long Doe` (`QL-4`), `Queue After Return` (`QL-5`), `Hiccup Doe` (`HC-6`), `Hiccup Again Doe` (`HC-7`). At the end Herd showed `Active (7)` with each name once; IndexedDB `sync_outbox` held 7 ops with 7 unique `op_id`s; the service worker was active and controlling with 124 precache entries.

#### Ordering 1 — drop mid-save → return → drop again before drain

| Step | What was done | Exact words the keeper saw | Stored state |
| --- | --- | --- | --- |
| 1. Drop mid-save | Network dropped while `Add Rabbit` → `Save Rabbit` was pressed | Header `Offline Ready`; notice `Flap Mid Doe (FM-1) saved on this device only. Not sent.`; Herd `Active (1)` | `sync_outbox` 1 op |
| 2. Return | Network came back on `/herd/`, waited | Offline pill cleared; no notice; **0 sync requests** | `sync_outbox` still 1 op — no drain |
| 3. Drop again before drain | Network dropped again before any sync; added a second animal | `Offline Ready`; notice `Flap Again Doe (FM-2) saved on this device only. Not sent.`; Herd `Active (2)` | `sync_outbox` 2 ops / 2 unique ids |
| 4. Return | Network came back | Header online; Herd `Active (2)` with `Flap Again Doe` and `Flap Mid Doe` each once; **0 requests** | `sync_outbox` 2 ops / 2 unique ids; nothing lost, nothing duplicated |

Screenshots: `01-1280-drop-mid-save.png`, `01-390-drop-mid-save.png`, `02-1280-return.png`, `03-1280-drop-again-save.png`, `04-1280-after-second-return.png`.

#### Ordering 2 — gone long enough for a queue to build → return → drop again

| Step | What was done | Exact words the keeper saw | Stored state |
| --- | --- | --- | --- |
| 1. Queue builds | Offline for 8 s; added `Queue Long Buck` (`QL-3`) and `Queue Long Doe` (`QL-4`) | Header `Offline Ready`; both saved notices end `saved on this device only. Not sent.`; Herd `Active (4)`; 390 banner `No connection. Everything you save stays on this device.` | `sync_outbox` 4 ops / 4 unique ids; **0 requests** during the 8 s |
| 2. Return | Network came back | Offline pill cleared; **no drain**, no notice | `sync_outbox` 4 ops / 4 unique ids |
| 3. Drop again | Network dropped again; added `Queue After Return` (`QL-5`) | `Offline Ready`; `Queue After Return (QL-5) saved on this device only. Not sent.`; Herd `Active (5)` | `sync_outbox` 5 ops / 5 unique ids |
| 4. Final return | Network came back | Header online; Herd `Active (5)` with each name once; **0 requests** | `sync_outbox` 5 ops / 5 unique ids; nothing lost, nothing duplicated |

Screenshots: `05-1280-offline-queue.png`, `05-390-offline-queue.png`, `06-1280-queue-after-return.png`, `07-1280-drop-again-queue.png`, `08-1280-final-return.png`.

#### Ordering 3 — hiccup shorter than one retry

Retry windows are 250 ms: update auto-apply retry `AUTO_APPLY_RETRY_MS = 250` at `src/storage/pwaUpdateManager.ts:135` and route load retry `retryDelayMs = 250` at `src/utils/lazyRoute.tsx:319,323`.

| Step | What was done | Exact words the keeper saw | Stored state |
| --- | --- | --- | --- |
| 1. 100 ms hiccup | Aborted only `version.json` for 100 ms; `status.json` succeeded | App stayed online; no banner; `Hiccup Doe` (`HC-6`) saved normally (`Active (6)`) | `sync_outbox` 6 ops / 6 unique ids |
| 2. 200 ms hiccup | Aborted `version.json` and `status.json` for 200 ms while `navigator.onLine` stayed true | 1280 header `No Internet`; 390 banner `Unreachable or captive Wi-Fi — saving locally.` with `Try again`. After the network was back and 2.2 s passed it still showed `No Internet` while a direct `fetch('/version.json?after=…')` returned 200 with `appVersion: 0.1.0-alpha.4`. Next focus sent **0 update-check requests**. | Still shown offline |
| 3. Save while stuck | Added `Hiccup Again Doe` (`HC-7`) | Notice `Hiccup Again Doe (HC-7) saved on this device only. Not sent.`; Herd `Active (7)` | `sync_outbox` 7 ops / 7 unique ids |
| 4. Check screen | Settings → Developer → Runtime & Sync | `Status: Unreachable / Captive Portal`; detail `Request failed — local.`; pressing `Check Release Manifest Now` showed `Skipped update check because device is offline.` | Still shown offline |
| 5. Probe | `Test Live Reachability & Time` | `Status: Online & Reachable`; `Probed 18:09:28Z`; `Live app manifest reachable.`; the `No Internet` pill cleared | Online again; animals and outbox unchanged |
| 6. Post-fix re-run (landed build `f7074c95`) | Repeated step 2 on `/` at 1280 × 900 and 390 × 844; aborted first `version.json` and `status.json` for 200 ms from the first poll while `navigator.onLine` stayed true, then let them succeed | Header stayed online; no `No Internet` at 1280 and no mobile banner at 390; body had no `No Internet`, `Unreachable or captive Wi-Fi — saving locally.`, `No connection. Everything you save stays on this device.` or `Manual Offline` | Online; no stuck state |

Screenshots: `09-1280-hiccup-no-internet.png`, `09-390-hiccup-no-internet.png`, `10-1280-hiccup-save-toast.png`, `11-1280-hiccup-check-skipped.png`, `12-1280-hiccup-after-probe.png`, `13-1280-hiccup-recovered.png`, `13-390-hiccup-recovered.png`.

#### Post-fix re-run on landed build — 200 ms hiccup (ordering 3 step 2)

Fixed in `d7223b7b3`, merged to `origin/main` in `f7074c957` (Merge Train wait 66 s). Built with `npm run build` on `f7074c957` (keeper base `/`: entry `assets/index-xazuGR-j.js`, `builtAt` `2026-12-23T18:34:27.714Z`, `commit f7074c95`, `appVersion 0.1.0-alpha.4`, `dev false`, precache 124 entries / 4,649.86 KiB). Repeated ordering 3 step 2 at 1280 × 900 and 390 × 844 with Playwright headless Chromium 159 build 1255, fresh profile per width, 124 precache entries after `finishGettingStarted`: the first `version.json` and `status.json` poll was aborted at 0–1 ms (200 ms window from the first poll), and the retry at 255 ms (1280) / 262 ms (390) succeeded with 200. At both widths the page stayed online: title `All Species — The Free Pedigree Project`, no `No Internet` pill, no mobile banner, and no `Manual Offline` text; a direct `fetch('/version.json?after=…')` returned 200 with `appVersion: 0.1.0-alpha.4`; there were 2 console errors `Failed to load resource: net::ERR_FAILED` from the two aborted requests and 0 page errors. **No 200 ms hiccup case still sticks.** The slower timeout/captive case on `SLOW-CAPTIVE-NETWORK-2026-12-23.md` was not re-run here.

### Defect found

**`NETWORK-HICCUP-STUCK-OFFLINE-1` — a failed manifest poll sticks the app offline after the network is back.**

**Status:** fixed in `d7223b7b3`, landed on `origin/main` in `f7074c957`; the post-fix re-run above confirms the 200 ms hiccup no longer sticks.

| What the keeper sees | What is actually true | Why (file:line) |
| --- | --- | --- |
| 1280 header `No Internet`; 390 banner `Unreachable or captive Wi-Fi — saving locally.` + `Try again` | The network is back and `fetch('/version.json')` returns 200; `navigator.onLine` is true | `fetchJsonNoStore` catch calls `markNetworkUnreachable()` (`src/storage/pwaUpdateManager.ts:494`), setting probe status `unreachable` and detail `Request failed — local.` (`src/storage/storageProtection.ts:784-789`); header/banner read effective connectivity (`src/App.tsx:834`, `:976`) |
| Next update check is skipped with `Skipped update check because device is offline.` | A check would succeed if attempted; no automatic retry runs | `checkForPwaUpdateNow` returns `'offline'` before fetching when `!getEffectiveOnlineStatus()` (`src/storage/pwaUpdateManager.ts:561-562`); the check message is `src/components/development/RuntimeSyncWorkspace.tsx:373`, status labels `:127`, probe button `:169` |
| Stays stuck after a hiccup shorter than one retry; only a probe (or browser `online` event / accepted response / reload) clears it | No timer retries the poll on its own; 200 ms is shorter than the 250 ms retry windows | Retry windows `src/storage/pwaUpdateManager.ts:135`, `src/utils/lazyRoute.tsx:319,323`; reset only on browser `online` event (`src/storage/storageProtection.ts:926-930`) or an accepted response (`:714-719`); manual probe `:831-910` |
| Save notice `Hiccup Again Doe (HC-7) saved on this device only. Not sent.` while shown offline | The animal really was saved locally and really was not sent — the outbox kept it. The notice is true; the surrounding header/banner "No Internet" and skipped check are the false part. | Save notice `src/app/localSaveNotice.ts:42`, `src/hooks/workspaceStore/useAnimalsCrud.ts:336` |

**Not lost, not saved twice:** all seven animals appeared once on the Herd screen and once in stored data; `sync_outbox` had 7 ops / 7 unique `op_id`s; every return sent 0 sync requests. The queue does not drain on return in the keeper build because cloud sync is hidden and no transport/token exists (`src/hooks/workspaceStore/useSyncActions.ts:340-359`, `src/hooks/useWorkspaceStore.ts:408-437`), the known `QUEUE-STUCK` gap. This walk adds no duplicate or loss defect.

**Reconfirmed known `QUEUE-STALE-1`:** Developer → Sync Outbox, Cloud Gate & Native Events showed `0 ops · 0 conflicts · 0 events` while IndexedDB `sync_outbox` held 7 ops; anchor `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:49-51` (outbox reads only on importExport/dashboard routes). Known from shape 48 (`SHAPE-48-NETWORK-BACK-2026-12-23.md`); not a new defect.

**Related page (not edited):** `SLOW-CAPTIVE-NETWORK-2026-12-23.md` (shape 74, same day) records the timeout/captive case with `No Internet`, the mobile banner and "no automatic retry"; this walk records the recovery side after a short hiccup.

### Screenshots

All 17 PNGs are in `docs/agent/state/shape-72-network-flaps-2026-12-23/`.

![Drop mid-save at 1280](shape-72-network-flaps-2026-12-23/01-1280-drop-mid-save.png)
![Return after first drop](shape-72-network-flaps-2026-12-23/02-1280-return.png)
![Offline queue at 390](shape-72-network-flaps-2026-12-23/05-390-offline-queue.png)
![Hiccup leaves No Internet at 1280](shape-72-network-flaps-2026-12-23/09-1280-hiccup-no-internet.png)
![Hiccup leaves captive-Wi-Fi banner at 390](shape-72-network-flaps-2026-12-23/09-390-hiccup-no-internet.png)
![Update check skipped while stuck offline](shape-72-network-flaps-2026-12-23/11-1280-hiccup-check-skipped.png)
![Probe restores online status](shape-72-network-flaps-2026-12-23/12-1280-hiccup-after-probe.png)
![Post-fix hiccup recovered at 1280](shape-72-network-flaps-2026-12-23/13-1280-hiccup-recovered.png)
![Post-fix hiccup recovered at 390](shape-72-network-flaps-2026-12-23/13-390-hiccup-recovered.png)

| File | Shows |
| --- | --- |
| `01-1280-drop-mid-save.png`, `01-390-drop-mid-save.png` | Drop mid-save: `Offline Ready`, `Flap Mid Doe (FM-1) saved on this device only. Not sent.`, `Active (1)` |
| `02-1280-return.png` | First return: pill cleared, `Active (1)` |
| `03-1280-drop-again-save.png` | Drop again before drain: `Flap Again Doe (FM-2)` local-only notice, `Active (2)` |
| `04-1280-after-second-return.png` | Second return: both animals once, online |
| `05-1280-offline-queue.png`, `05-390-offline-queue.png` | 8 s offline with queue build: `Active (4)`; 390 banner `No connection. Everything you save stays on this device.` |
| `06-1280-queue-after-return.png` | Return with queue: pill cleared, no drain |
| `07-1280-drop-again-queue.png` | Drop again while queue waits: `Queue After Return (QL-5)` local-only notice, `Active (5)` |
| `08-1280-final-return.png` | Final return: all five once, online |
| `09-1280-hiccup-no-internet.png`, `09-390-hiccup-no-internet.png` | 200 ms hiccup after network is back: 1280 `No Internet`; 390 `Unreachable or captive Wi-Fi — saving locally.` + `Try again` |
| `10-1280-hiccup-save-toast.png` | Save while stuck: `Hiccup Again Doe (HC-7) saved on this device only. Not sent.`, `Active (7)` |
| `11-1280-hiccup-check-skipped.png` | Developer panel while stuck: `Skipped update check because device is offline.` under `No Internet` |
| `12-1280-hiccup-after-probe.png` | After `Test Live Reachability & Time`: `Status: Online & Reachable`, `Live app manifest reachable.`, pill cleared |
| `13-1280-hiccup-recovered.png`, `13-390-hiccup-recovered.png` | Post-fix landed build `f7074c95`, 200 ms hiccup: 1280 header online with no `No Internet`; 390 no offline banner |

### Done-when verdict

**Shape 72: MET.** Each of the three orderings (drop mid-action / return / drop again before drain; offline long enough to build a queue / return / drop again; hiccup shorter than one retry) is written above with what the keeper saw. Nothing was saved twice or lost. One defect is named with file:line anchors: `NETWORK-HICCUP-STUCK-OFFLINE-1`.

### Limits

- One cloud-preview desktop Chromium at 1280 × 900 and 390 × 844; not a phone, installed PWA, Firefox, Safari or Android WebView.
- Offline switching in orderings 1–2 used CDP network emulation plus an in-page `Navigator.prototype.onLine` override and `offline`/`online` events; the hiccup used `page.route('**/*.json*')` aborts of `version.json` and `status.json` for 100/200 ms with `navigator.onLine` true.
- No sync account, cloud folder or second device was present, so queue drain and duplicates were checked in local IndexedDB `sync_outbox`, SQLite and the screen notices, not against a remote peer.
- Mobile `Try again` was not pressed; recovery was observed with desktop `Test Live Reachability & Time`. Reload recovery was not needed for the recorded ordering.

## PART 2 — FOR AI / DEVELOPERS

- **Build and profile:** `dist/build.json` entry `assets/index-CzLzkV0V.js` (378,608 B, sha256 `4cfd37ff…`), commit `0b4b6428`, `builtAt` `2026-12-23T17:43:42.300Z`, dev false; `sw.js` 39,827 B sha256 `df51e804…`; service worker active/controlling, precache 124 entries / 4,649.71 KiB. Workspace `Flap Farm`, Rabbit, empty onboarding. Final data: 7 animals (one row each), `sync_outbox` 7 ops / 7 unique `op_id`s.
- **Ordering 1 procedure:** dropped network during `Add Rabbit` → `Save Rabbit` for `Flap Mid Doe` (`FM-1`); checked notice, `Active (1)`, outbox 1; restored network and counted requests (0); dropped again before any sync and added `Flap Again Doe` (`FM-2`); checked notice, `Active (2)`, outbox 2; restored and counted requests (0), `Active (2)` once each, outbox 2 / 2.
- **Ordering 2 procedure:** offline 8 s; added `Queue Long Buck` (`QL-3`) and `Queue Long Doe` (`QL-4`); checked `Active (4)`, 390 banner, outbox 4 / 4, 0 requests; restored network (pill cleared, outbox 4, no drain); dropped again and added `Queue After Return` (`QL-5`); checked `Active (5)`, outbox 5 / 5; restored and counted 0 requests, `Active (5)` once each, outbox 5 / 5.
- **Ordering 3 procedure:** 100 ms route abort of `version.json` only, `status.json` succeeded → app stayed online, `Hiccup Doe` (`HC-6`) normal save, `Active (6)`, outbox 6; then 200 ms route abort of both `version.json` and `status.json` with `navigator.onLine` true → `No Internet` at 1280 and banner + `Try again` at 390; network restored, waited 2.2 s, still `No Internet`; direct `fetch('/version.json?after=…')` 200 `appVersion 0.1.0-alpha.4`; focus produced 0 update-check requests; save `Hiccup Again Doe` (`HC-7`) → local-only notice, `Active (7)`, outbox 7 / 7; Settings → Developer → Runtime & Sync showed `Status: Unreachable / Captive Portal`, detail `Request failed — local.`, and `Check Release Manifest Now` → `Skipped update check because device is offline.`; `Test Live Reachability & Time` → `Status: Online & Reachable`, `Probed 18:09:28Z`, `Live app manifest reachable.`, pill cleared.
- **Hiccup re-confirmed with full precache:** after clearing site data and re-registering the service worker (active/controlling, 124 precache entries), the 200 ms abort of both polls again left `No Internet` while a direct fetch returned 200.
- **Source anchors (read, not changed at this walk):** `src/storage/pwaUpdateManager.ts:135` (`AUTO_APPLY_RETRY_MS = 250`), `:494` (`markNetworkUnreachable()` in `fetchJsonNoStore` catch at the walk commit), `:561-562` (`checkForPwaUpdateNow` returns `'offline'` when `!getEffectiveOnlineStatus()`); `src/storage/storageProtection.ts:714-719` (accepted response resets unreachable), `:784-789` (`markNetworkUnreachable` sets `unreachable` / `Request failed — local.`), `:831-910` (probe), `:926-930` (`handleBrowserOnline` resets only on browser `online` event); `src/App.tsx:834` (`No Internet`), `:976` (`Unreachable or captive Wi-Fi — saving locally.`); `src/app/localSaveNotice.ts:42`; `src/hooks/workspaceStore/useAnimalsCrud.ts:336`; `src/components/development/RuntimeSyncWorkspace.tsx:127,169,373`; `src/utils/lazyRoute.tsx:319,323`; queue/transport gap `src/hooks/workspaceStore/useSyncActions.ts:340-359`, `src/hooks/useWorkspaceStore.ts:408-437`; outbox route gate `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:49-51`.
- **Fix anchors (landed `f7074c957`):** before words on a failed poll were reached from `src/storage/pwaUpdateManager.ts:494` (walk commit `5c6e04f12` line) where `fetchJsonNoStore` called `markNetworkUnreachable()` at once; after words, `fetchJsonNoStore` retries once after `AUTO_APPLY_RETRY_MS` (`:137`, 250 ms) and calls `markNetworkUnreachable()` only after both attempts fail (`:515-526`); while unreachable, `scheduleNetworkRecoveryRecheck` (`:487-495`) re-checks after `5_000` ms via `fetchUpgradeGateDecision` (`:493`) and clears on the first accepted response through `recordAcceptedResponseDateSkew` (`src/storage/storageProtection.ts:711-720`); the timer guard keeps manual/real offline on existing words (`:491`); new check `src/storage/__tests__/pwaUpdateManager.test.ts:389-444`.
- **Post-fix re-run procedure:** fresh profile per width; `page.route` intercepted `version.json` and `status.json`; aborted requests in the first 200 ms from the first poll (`abort('failed')`), then continued; observed aborted at 0–1 ms and retries at 255 ms (1280) / 262 ms (390), both 200; body text checked for `No Internet`, `Unreachable or captive Wi-Fi — saving locally.`, `No connection. Everything you save stays on this device.`, `Manual Offline` (all absent); screenshots `13-1280-hiccup-recovered.png`, `13-390-hiccup-recovered.png`. No 200 ms case still sticks.
- **Defect id:** `NETWORK-HICCUP-STUCK-OFFLINE-1`. Related known findings: `QUEUE-STALE-1` (reconfirmed; not new), `QUEUE-STUCK` (queue does not drain in keeper build).
- **Screenshots:** 17 PNGs under `docs/agent/state/shape-72-network-flaps-2026-12-23/`; embedded and listed in Part 1.
- **Docs only:** this page, its screenshots folder, its three docs index rows, and the chats wire entry. No `src/` or `scripts/` file changed by this walk.
- **Checks run before landing (on this docs change):** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:landing-tree`, `npm run verify:gates -- --skip-build`, `git diff --check`.
