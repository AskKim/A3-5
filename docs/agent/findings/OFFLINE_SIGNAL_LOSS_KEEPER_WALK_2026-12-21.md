SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — keeper loses the signal: offline saves, reload and restore (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** look and record only. One keeper walk at 390 wide with the network cut and restored. No source, copy, test, rule, gate, prompt, workflow or budget changed. No test fixed.
**Base:** `AskKim/A3-5` `294cea41c11fb2c1c3d24aa3fa8a3bfbdcf64e5f` (fresh local `main` at start of the run; `main` has three red unit files, so this page is docs-only and stays unlanded).
**Build walked:** local production build of `294cea41c`. `dist/build.json` says `appVersion: 0.1.0-alpha.3`, `commit: 294cea41`, `builtAt: 2026-12-21T08:48:52.202Z`, `dev: false`, `entry: assets/index-BH1AnU1s.js`. The keeper Settings header shows `v0.1.0-alpha.3` and `100% Offline-First`. A keeper build hides the Admin build stamp. A dev-mode header seen earlier on the same base read `repo 294cea41c · page 294cea41`.

## PART 1 — FOR HUMANS

I opened the production build at phone width (390 × 844) as a brand-new keeper: named the farm `Offline Walk Farm`, kept Rabbit, and chose `Add your first animal`. Then I ran the four steps: add an animal online, cut the network and save a weight and a care entry, reload with the network still cut, then restore the network and save again.

The network cut was real: a same-origin `GET /build.json` failed while cut and returned `200` again after restore. The cloud browser kept `navigator.onLine` true even while requests failed, so I recorded both states: requests cut with `navigator.onLine` left true (what the cloud browser did), and requests cut with `navigator.onLine` false plus an `offline` event (what a phone reports when the signal drops). On a real phone the signal drop is the second state. The first state matters too: a stale "online" flag can happen on a captive or flaky network.

### The walk at a glance

| Step | Keeper action | What the keeper sees | Is the save kept? | Can the keeper tell "saved here" from "sent"? |
| --- | --- | --- | --- | --- |
| 1. Online | Add `Bramble` (Rabbit, Doe) and press `Save Rabbit`, then `Save Anyway` on the no-breed prompt | Prompt `No breed or variety/color — save without a breed?`; toast `Bramble (No ID) saved.`; Herd shows `Active (1)` and the `Bramble` row (`Doe · Active`, `Unweighed`). | Yes, kept and listed. | No sent state appears. Nothing is sent in the default keeper build. |
| 2. Network cut | Save weight `4#8` (`Offline weigh-in`), then Journal Note `Offline care note` with notes | Banner at the top: `No connection. Everything you save stays on this device.` with `Try again`. Toasts `Weight Check logged.` and `Journal Note logged.`. Weight card shows `4 lb 8 oz`; list shows `Weights & Care Journal (2 entries)` with both rows. | Yes, both kept on the device. | The banner says saves stay on this device. The save toasts say only `logged.`; they do not say "saved here" or "not sent". |
| 3. Reload, network still cut | Reload at `/herd/` and open `Bramble` | Page loads from the service-worker cache (title `Herd`; `Active (1)`; `Bramble` shows `4 lb 8 oz`). With the browser reporting offline the banner shows `No connection. Everything you save stays on this device.` + `Try again`. Opening `Bramble` shows `Weights & Care Journal (2 entries)` with both offline entries. | Yes, both offline entries survive the reload. | Same as step 2: banner says stays on this device; nothing says "sent". |
| 4. Network restored | Save weight `5#2` (`Back online weigh-in`), then Journal Note `Back online care note` | Banner disappears, with no message that connectivity returned or that anything was sent. Toasts `Weight Check logged.` and `Journal Note logged.`. Card shows `Weight 5 lb 2 oz`; list shows `Weights & Care Journal (4 entries)` with `Start: 4 lb 8 oz (2026-12-21)` and `Latest: 5 lb 2 oz (2026-12-21)`. All four rows (offline and online) are present. | Yes, all four entries kept. | Still no "sent" or "pending" notice. The keeper cannot tell a "saved here" state from a "sent" state because the keeper screens show no such state. |

### What this walk found, worst first

#### 1. **OPEN — medium (visibility, not data loss) — When requests fail but `navigator.onLine` stays true, the app shows no offline notice at 390, before or after reload**

**What I saw.** With same-origin requests cut (the `GET /build.json` probe failed) but `navigator.onLine` still `true` — what this cloud browser did during the whole walk — the 390-wide screen showed **no** `No connection` banner in step 2 or after the step 3 reload. The keeper saw a normal app screen with no sign that the device was offline. The weights and care entries still saved and survived the reload.

**Why.** The app marks itself offline only when `navigator.onLine` is false, Manual Offline Mode is on, or a connectivity probe has failed. No probe runs on boot or after a reload, so a stale `navigator.onLine: true` stays "online" until the keeper presses `Try again` or opens Development. At 390 the header offline pill (`Offline Ready` / `No Internet` / `Manual Offline — work saved here`) is hidden too; it is desktop-only (`lg:inline-flex`).

**What I expected in a keeper's words.** A short offline line when saves cannot reach the network, or an automatic probe on load so a stale "online" flag does not hide the offline state.

**Did it stop me?** No, and no work was lost. It is a visibility gap: a keeper could believe the app is online and that their saves are going somewhere.

Screens: offline banner present (phone-like offline) at `/herd/` in step 3; no banner when `navigator.onLine` stayed true.

#### 2. **OPEN — low-medium — Save toasts do not say "saved here" or "not sent", and the keeper build has no sent/pending view**

**What I saw.** The weight and care toasts read `Weight Check logged.` and `Journal Note logged.` both with the network cut and after restore. The only wording that says the save is local is the offline banner (`Everything you save stays on this device.`), which describes the device in general, not the save that just happened. After restore, the banner vanished and no message said the offline work was safe, queued or sent.

The default keeper build hides the Sync / Multi-Device panel (`Pending sync changes: N` in `HubSyncPanel`) and Development (Sync Outbox inspector) because those modules ship hidden. So the keeper has no screen that shows pending work or a sent state.

**What I expected in a keeper's words.** Either the offline banner plus a toast that says `Saved on this device.` while offline, or a short line on restore saying whether the queued work was sent. If nothing is ever sent by default, say that plainly.

**Did it stop me?** No, because no sync destination was configured and nothing is sent by default. But the keeper cannot tell "saved here" from "sent" from the save message.

#### 3. **Note — restore is quiet**

After the network came back, the banner disappeared and the next two saves worked (`Weight Check logged.`, `Journal Note logged.`). No message said the offline entries were still present or that anything had changed. The four entries were all there.

### Anything that claims success while offline, and anything silently dropped

- **Success claimed offline:** Yes, both offline save toasts claim success (`Weight Check logged.`, `Journal Note logged.`). The claim is true for local storage: both rows were in the list immediately, survived an offline reload, and were still there after restore. The toast does not say the entry stayed on this device and was not sent.
- **Work silently dropped:** None. Four saves were made (two offline, two online) and all four were present at the end. The animal save was online. No dropped entry, no overwrite, no loss across reload.

### What already works well

- **Offline saves are safe.** The weight and the Journal Note saved with the network cut, showed immediately, and survived the offline reload and the restore. The weight also updated the animal's top card (`4 lb 8 oz`).
- **Offline reload works.** With requests cut, `/herd/` loaded from the service-worker precache with `Bramble` and `4 lb 8 oz` intact. No app error appeared; the only console error was the existing CSP block on an external Cloudflare beacon script.
- **The offline banner wording is clear when it shows.** At 390 it reads `No connection. Everything you save stays on this device.` with a `Try again` button. It names the safe behaviour in plain words.
- **The banner tracks the browser state.** It appeared when the browser reported offline and disappeared on the `online` event and on restore; it was not left stuck on screen.
- **No silent loss, and the weight history is honest.** After restore the page showed `Start: 4 lb 8 oz (2026-12-21)` and `Latest: 5 lb 2 oz (2026-12-21)` with all four entries in order (`Offline weigh-in`, `Offline care note`, `Back online weigh-in`, `Back online care note`).
- **The offline entry reloaded with the right labels.** The Journal Note kept its date (`Dec 21, 2026`), type and notes (`Keeper note while offline`) after the offline reload.

### What this walk could not check

- **A real phone signal drop.** The cloud browser left `navigator.onLine` true under request blocking. The phone-like offline state was made by defining `navigator.onLine` false and dispatching `offline`; the app's banner and saves were then read at 390. A real Android/iOS airplane mode or dead zone was not used.
- **A real installed PWA.** The walk used the local production build in Chromium 158 in the Cloud browser, not an installed app on a phone.
- **A configured sync destination.** No Cloud App-Folder Sync or LAN peer sync was set up, so no upload/send path was exercised and no "sent" state existed to observe. The default keeper build hides those modules.
- **Save failure or full storage.** Only successful local saves were walked; storage-full and write-failure paths were not triggered.
- **Other screens and desktop width.** The walk covered onboarding, Herd, Bramble's page and the weight/care form at 390; the 1024-wide header pill was seen only in passing when the viewport reset.

## PART 2 — FOR AI / DEVELOPERS

### Method and measurements

- **Base and build:** local worktree on `294cea41c11fb2c1c3d24aa3fa8a3bfbdcf64e5f`. `npm ci` from the lockfile; `npm run build` exited 0 (`dist/assets/index-BH1AnU1s.js`, precache 127 entries, 4603.63 KiB). `dist/build.json` is the build stamp above. The built `dist/` was served with a static server on the chat preview host. The dev server was not used for the walk because it registers no service worker.
- **Browser:** Cloud browser Chromium 158, `page.setViewportSize({ width: 390, height: 844 })` before each read because the harness resets the viewport per call; a 1024-wide reset was observed once and avoided afterwards.
- **Clean start:** cleared `localStorage`, `sessionStorage`, IndexedDB databases, Cache Storage, service-worker registrations and OPFS, reloaded twice, then completed onboarding: farm `Offline Walk Farm`, Rabbit only, `Add your first animal`, `Finish setup`. Waited for `navigator.serviceWorker.ready` (`active`, `activated`) and `navigator.serviceWorker.controller === true` before step 1.
- **Network cut:** `context.setOffline(true)` plus CDP `Network.emulateNetworkConditions({ offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })`. Real cut verified by `fetch('/build.json?_=<ts>', { cache: 'no-store' })`: `200` online, failed while cut, `200` after restore. `navigator.onLine` stayed `true` in the cloud browser under both cut methods.
- **Phone-like offline signal:** `Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })` and `window.dispatchEvent(new Event('offline'))`; an init script re-applied the false getter before boot on reload. Restore redefined it to `true`, set `sessionStorage.__sim_offline = '0'` and dispatched `online`.
- **Step 1:** `Register your first animal` → `Add Rabbit` form → `Animal Name` = `Bramble` → `Save Rabbit`. No-breed prompt `No breed or variety/color — save without a breed?` → `Save Anyway`. Toast `Bramble (No ID) saved.`. Herd `Active (1)`, row `Bramble`, `4 lb 8 oz` only after the later weight save.
- **Step 2:** Opened `Bramble` → `Log weight or care` online, then cut the network. Banner at 390: `No connection. Everything you save stays on this device.` with button `Try again`. Weight `4#8`, short note `Offline weigh-in`, `Save Entry` → toast `Weight Check logged.`; card `Weight 4 lb 8 oz`. Reopened form, entry type `Journal Note`, short note `Offline care note`, notes `Keeper note while offline`, `Save Entry` → toast `Journal Note logged.`. List `Weights & Care Journal (2 entries)`.
- **Step 3:** `page.reload()` with the network still cut and the phone-like offline getter active. Loaded `Herd — The Free Pedigree Project` at `/herd/` from the service-worker cache; banner present; `Bramble` row `4 lb 8 oz`; opening `Bramble` showed `Weights & Care Journal (2 entries)` with both offline rows. A second offline reload with the getter not active (`navigator.onLine` true) also loaded from cache and kept both rows, but showed no banner.
- **Step 4:** Restore network and dispatches. Banner cleared. Saved weight `5#2` (`Back online weigh-in`) and Journal Note `Back online care note`; both toasts `… logged.`; card `Weight 5 lb 2 oz`; list `Weights & Care Journal (4 entries)`, `Start: 4 lb 8 oz (2026-12-21)`, `Latest: 5 lb 2 oz (2026-12-21)`. No status, alert or banner message about sync, sending or pending work appeared.

### Code paths behind the observations (read only, nothing changed)

- **Offline banner and header pill.** `src/App.tsx:952-978` renders the mobile banner when `!isOnline`, with `manualOffline` / `unreachable` / default sentences and `Try again` calling `connectivity.probeNow()`. `src/App.tsx:800-824` renders the desktop-only header pill (`hidden lg:inline-flex`) with `Manual Offline — work saved here` / `No Internet` / `Offline Ready`.
- **Connectivity decision.** `src/storage/storageProtection.ts:589-598` (`computeConnectivityReason`): manual offline → `manual_offline`; `!navigatorOnline` → `navigator_offline`; failed probe → `captive_or_unreachable`; else `online`. `useConnectivityStatus` (`:853-909`) listens to `online`/`offline` events; nothing runs `probeNetworkConnectivity` on boot or reload, so a stale `navigator.onLine: true` stays online.
- **Offline save path.** `src/hooks/workspaceStore/useCareLogActions.ts:122-158` writes the care log (and animal weight) through the adapter, records outbox ops via `recordOutboxOps`, reloads the snapshot and calls `deps.notify(\`${draft.type} logged.\`)`. The toast has no offline branch; it is identical online and offline. The outbox is local; no default keeper screen shows a pending or sent state (`Sync / Multi-Device` and Development are hidden modules in the keeper build).
- **Offline reload.** `vite-plugin-pwa` `injectManifest` with `src/sw.ts`; the navigation request falls back to the cached shell. Reload of `/herd/` returned the cached page with no app errors.

### Checks and landing

- Docs-only change: this findings page, one row in `docs/agent/README.md`, one row in `docs/README.md`, one line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No source, test, copy, rule, gate, prompt, workflow or budget file changed.
- `main` has three red unit files right now, so this page is committed on its chat branch only. No queue branch was pushed and no code was queued.
