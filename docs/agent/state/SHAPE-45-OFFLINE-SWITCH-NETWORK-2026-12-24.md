SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 45 — Offline switch on: every network request (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24

**Job:** idle shape 45 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *Offline switch on: nothing reaches the network. Done when each thing that still does is a defect with its request named.* Look job; no work order claimed; no plan file. No app code, copy, test, gate, cap, ceiling, sample data, boot lock, `AGENTS.md`, deploy file, `prompts/` or `AskKim/Pedigree` change. Every finding stays on this page; no fix was applied.

**Base walked:** `AskKim/A3-5` `main` at `a07d2627c243fab854919770ed7ebf30f1bc5f57` (the merge of `queue-1798103381174-ac7fe22`). Branch `freebuff/shape45-offline-switch-2026-12-24` cut at that commit. The walk ran on this tree before the docs-only landing merge.

**Keeper build walked:** `npm run build` on `a07d2627c`, base `/`. `dist/build.json`: entry **`assets/index-jNEDl6bL.js`, 378,078 B (369.22 KiB)**, sha256 `a8aa11b589f5b414f4691d0905a39a9c3111e4ff6b9bb14f0892dc569f7d2bee`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-24T10:04:34.185Z`, `commit` `a07d2627`, `dev` false. `dist/sw.js` 40,169 B, sha256 `7c801bda3bf35b6ec79d2573609db43e0f485c3ca7acfd194c8fba89ff139482`. PWA precache: **123 entries / 4,639.46 KiB**.

**Browser, server and request capture:** Playwright 1.65.2 headless Chromium 159 (`HeadlessChrome/159.0.8154.6`) at **390 × 844 CSS px**, DPR 1, fresh persistent profile `/tmp/shape45-profile`. A local HTTP forward proxy (`127.0.0.1:33413`) sat in front of the static `dist/` server (`http://127.0.0.1:44035`); Chromium launched with `--proxy-server=http://127.0.0.1:33413 --proxy-bypass-list=<-loopback>`. The proxy logged every request that left the browser, and the browser context request log was kept alongside it. This mattered: the one request that left is a browser service-worker update check and **does not appear in the page/context request log**; only the proxy saw it.

**Evidence folder:** `docs/agent/state/SHAPE-45-OFFLINE-SWITCH-NETWORK-2026-12-24/` — 16 PNG screenshots, `request-log.json` (structured timeline, proxy log and browser cache log), `request-log.txt` (human log).

**Verdict: NOT MET.** With the app's own Manual Offline Mode on for **156.3 s (2 min 36 s)**, **one request left the browser**: `GET http://127.0.0.1:44035/sw.js` at `2026-12-24T10:11:35.161Z` while the screen said `Manual Offline — network held, work saved here.` The request is defect **`OFFLINE-SW-BROWSER-UPDATE-1`** (reconfirmed, still open). Every other keeper step made **0** network requests. All **75** page requests after the switch were served from the service worker cache; 0 console errors, 0 page errors, 0 failed requests.

## PART 1 — FOR HUMANS

### Short answer

I loaded the keeper build online with the **sample herd** seeded, turned Manual Offline Mode on, reloaded, and used the app as a keeper for about two and a half minutes. The screen said the app was offline and the network was held. Almost everything was silent: opening Herd, opening one animal, saving a new weight record, opening the Breeding Calendar, saving a Backup Copy, opening Settings, and sitting on Settings for two minutes made **no request leave the browser**.

**One request still left:** during the reload, the browser fetched `/sw.js` once. The screen showed `Manual Offline — network held, work saved here.` at that moment. The app's offline note in Settings → Developer mentions a newer build downloading a new offline helper, but **no newer build was published here**: the server served the same `a07d2627` build, and the browser still checked `/sw.js`.

### What the keeper did while the switch was on

| # | Keeper step | Screenshot | What the app showed / did | Requests that left browser |
| --- | --- | --- | --- | --- |
| 0 | Loaded `/` online, chose **sample herd** in Getting Started, pressed `Finish setup`, waited for the service worker and 123 precache entries | `01-home-online-seeded.png` | `Home — seeded sample workspace`; service worker controlling; precache 123 entries | Setup only (before switch on) |
| 1 | Settings → Developer → Runtime & Sync → Connectivity Governor → `Enable Manual Offline Mode` | `03-connectivity-switch-off.png`, `03b-offline-note-switch-off.png`, `04-development-switch-on.png` | `Status: Manual App Offline Mode`; banner `Manual Offline — network held, work saved here.`; `localStorage pedigree_manual_offline_v1 = "true"` | **0** |
| 2 | Reloaded the page (`/settings/`) | `05-development-after-reload.png` | Landed on `Settings — The Free Pedigree Project`; entry stayed `assets/index-jNEDl6bL.js`; offline banner still on; no helper notice | **1**: `GET /sw.js` at `10:11:35.161Z` (+2.36 s after reload start; +6.15 s after switch on) |
| 3 | Opened **Herd** from the phone bottom bar | `06-herd.png` | `Herd`; `Sample only (11)`; rows for 11 sample rabbits; banner on | **0** |
| 4 | Opened one animal: **Copper Creek Ruby Rose** (`NZR-301`) | `07-animal-record.png` | `Herd`; headings `Copper Creek Ruby Rose`, `Parents and Offspring`, `Breeding`, `Weights & Care Journal (3 entries)` | **0** |
| 5 | Added a record: `Log weight or care` → Weight `9.5` → `Save Entry` | `08-animal-record-added.png` | `Weight Check saved on this device only. Not sent.`; journal went from 3 to 4 entries; new entry `Weight Check 9 lb 5 oz`, `Dec 24, 2026 · Weight Check` | **0** |
| 6 | Opened **Breeding Record** → `Breeding Calendar` | `09-breeding.png`, `10-breeding-calendar.png` | Dialog `Breeding Calendar — Rabbit`; `Rabbit Breeding & Moon Calendar`; December 2026 grid; `Weather Opt-In`; banner on | **0** |
| 7 | Saved a Backup Copy: Settings → `Import/Export` → `Save Local Backup Now` | `11-import-export.png`, `12-backup-saved.png` | Toast `Saved Backup Copy (293 animals, 1 photo · 15.6 KB).`; Local Backups listed `Manual Backup Copy · 12/24/2026, 10:11:58 AM · Local backup · v6 · 293 animals · 1 photo · 15.6 KB`; banner on | **0** |
| 8 | Opened **Settings** and stayed there for 2 minutes (60 s wait, screenshot, 60 s wait, screenshot) | `13-settings-final.png`, `14-settings-after-1-minute.png`, `15-settings-after-2-minutes.png` | `Settings — The Free Pedigree Project`; offline banner on before and after; entry unchanged; banner still present after 2 minutes | **0** (0 during both waits) |

Offline switch on `2026-12-24T10:11:29.009Z`; walk end `2026-12-24T10:14:05.328Z`; **156.3 s**. During that time the keeper saw the banner **`Manual Offline — network held, work saved here.`** on every screen (390 px shows the banner, not the header pill). Switch state stayed `pedigree_manual_offline_v1 = "true"`; caches at the end: `pedigree-manual-offline` 1 entry, workbox precache 123 entries, `pedigree-share-inbox` 0 entries.

### Every request that left the browser while the switch was on

The proxy log is the authority. It has **exactly one** entry after `switchOnAt`:

| # | Moment (UTC) | Keeper screen | Request | Type | Result | Why it should not happen / sender |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `2026-12-24T10:11:35.161Z` (+6.15 s after switch on; +2.36 s after reload start) | Settings, after the reload (the reload started from Settings → Developer at `/settings/`). Banner: `Manual Offline — network held, work saved here.` | `GET http://127.0.0.1:44035/sw.js` | serviceworker script (proxy: `sec-fetch-dest=serviceworker`, `service-worker=script`, referer `http://127.0.0.1:44035/sw.js`); not present in page request log | HTTP 200, 3 ms | **Defect `OFFLINE-SW-BROWSER-UPDATE-1`.** The browser's service-worker update algorithm checks the existing registration on navigation/reload. The app starts that registration at `src/main.tsx:29` (`initPwaUpdater(registerSW);`) and `src/storage/pwaUpdateManager.ts:789` (`triggerSwUpdate = registerSWImpl({` inside `startServiceWorker`, defined `:786`). While offline the app takes `src/storage/pwaUpdateManager.ts:716` (`deferredRegisterSW = registerSWImpl;`) and does not register a new worker, but **it does not unregister or pause the existing registration**, so the browser still requests `/sw.js`. `src/sw.ts:318-333` defers the *install* precache when `isManualOffline()` is true (`:322-324`), but that runs only after `/sw.js` has already been fetched. The screen at that moment says `Manual Offline — network held, work saved here.` (`src/App.tsx:976`). The note at `src/components/development/RuntimeSyncWorkspace.tsx:214-215` only says the browser still downloads the new offline helper **with a newer build** and that the app shows a notice; here there was no newer build, the page stayed on `assets/index-jNEDl6bL.js`, and no helper notice appeared. |

No other host, method, port or request appears after the switch in the proxy log: 0 external hosts, 0 `CONNECT`, 0 `fetch`/XHR/beacon leaving, 0 `/build.json`, `/version.json`, `/status.json`, `/index.html`, `/assets/*` or font requests leaving.

### What did not leave (served from the service worker cache)

The browser page/context request log after the switch holds **75** requests. **All 75 reported `response.fromServiceWorker() === true` and 0 left the browser.** By phase:

| Phase | Page requests (all cache) | Network requests |
| --- | --- | --- |
| `switch-on` | 0 | 0 |
| `reload-offline` | 51 (document, 3 fonts, 2 stylesheets, 1 `fetch` for `assets/sql-wasm-Bu87Kycj.wasm`, 44 scripts) | **1** (`GET /sw.js`, not a page request; seen only by proxy) |
| `herd` | 12 | 0 |
| `animal` | 0 | 0 |
| `add-record` | 0 | 0 |
| `breeding` | 5 | 0 |
| `breeding-calendar` | 0 | 0 |
| `backup-open` | 7 | 0 |
| `backup-save` | 0 | 0 |
| `settings-final` (includes both 60 s waits) | 0 | 0 |
| **Total after switch on** | **75** | **1** |

0 console errors and 0 page errors for the whole walk. The reload returned the same entry `assets/index-jNEDl6bL.js` and the same title `Settings — The Free Pedigree Project`; the `assets/sql-wasm-Bu87Kycj.wasm` fetch was also cache-only (HTTP 200 with `fromServiceWorker: true`).

### Defect row (recorded, not fixed)

| ID | Defect | Request | Exact on-screen words while it left | Source anchors |
| --- | --- | --- | --- | --- |
| **`OFFLINE-SW-BROWSER-UPDATE-1`** (reconfirmed, still open) | With Manual Offline Mode on, a page reload still makes the browser request `/sw.js` from the network. The screen says the app is offline and that the network is held. The existing 2026-12-23 fix defers the new worker's precache and adds a notice when a newer worker is downloaded, but the browser's update check itself still leaves. | `GET http://127.0.0.1:44035/sw.js`, type serviceworker script, HTTP 200; `2026-12-24T10:11:35.161Z`; reload phase; Settings screen. | `Manual Offline — network held, work saved here.` (`src/App.tsx:976`; header pill form at `src/App.tsx:834` is hidden at 390 px). Status: `Status: Manual App Offline Mode`. | Existing registration started by `src/main.tsx:29` → `initPwaUpdater` (`src/storage/pwaUpdateManager.ts:681`); registration call `src/storage/pwaUpdateManager.ts:789`; offline branch `:714-717`; install deferral (runs after the fetch) `src/sw.ts:318-333`; note lines `src/components/development/RuntimeSyncWorkspace.tsx:214-215`; banner `src/App.tsx:976`. |

Effect on the shape's done condition: **not met** — one thing still reaches the network, and it is recorded above as a defect with its request named. No fix was applied.

### What worked cleanly

- Turning the switch on made **0** requests; `Status: Manual App Offline Mode`, storage key `"true"`, and the banner appeared.
- Reload with the switch on served the document, scripts, stylesheets, fonts and WASM from the cache; page entry, title and banner stayed correct. No helper notice appeared (no newer build was published).
- Herd, one animal, adding a weight record, Breeding → Breeding Calendar, opening Import/Export, saving a local Backup Copy, opening Settings and two minutes of idle on Settings made **0** network requests. The save and backup toasts said they stayed on this device (`Weight Check saved on this device only. Not sent.`; `Saved Backup Copy (293 animals, 1 photo · 15.6 KB).`).
- 0 console errors, 0 page errors, 0 failed requests; 0 external hosts; 0 `CONNECT` tunnels.

### Limits

- One headless browser engine (Chromium 159 via Playwright 1.65.2), one geometry (390 × 844), fresh persistent profile, loopback HTTP origin. No real phone, installed PWA, Firefox, Safari or Android WebView.
- The server stayed reachable the whole time; the app's own switch was tested, not airplane mode. That is the point of the job: with the server reachable, every request that leaves is visible in the proxy log.
- No newer build was published during the walk. The "newer build" branch of the offline note and the `A newer offline helper was downloaded.` notice were not exercised here; only the same-build `/sw.js` check was.
- The `/sw.js` request did not appear in Playwright's page/context request log. The proxy log is the evidence for it; the page log is evidence that the other 75 requests were cache-served.
- The 2-minute idle wait is 120 s; total time from switch on to walk end was 156.3 s. A longer real-world idle or a browser-initiated schedule beyond this window was not observed.
- Keeper actions were limited to the shape list. Outside links, sign-in pages, shares, print/export and OCR were not exercised.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Cut branch `freebuff/shape45-offline-switch-2026-12-24` at `a07d2627c` (`AskKim/A3-5` main at the requested commit). `packages/engine` at gitlink `9dc381f4…`; worktree clean. `npm run build` → keeper build `assets/index-jNEDl6bL.js` (`builtAt` `2026-12-24T10:04:34.185Z`, commit `a07d2627`, dev false), precache 123 entries / 4,639.46 KiB.
2. Static server `serveDist(dist)` on `http://127.0.0.1:44035` (ephemeral), local HTTP forward proxy on `127.0.0.1:33413`; proxy logs every absolute-form HTTP request before forwarding, and logs/handles `CONNECT`. Chromium persistent context launched with `--proxy-server=http://127.0.0.1:33413 --proxy-bypass-list=<-loopback>` (plus the harness `LAUNCH_ARGS`), `viewport 390 × 844`, `serviceWorkers: 'allow'`.
3. Fresh profile `/tmp/shape45-profile`. Loaded `/`, finished Getting Started with **sample herd** (`input[name="getting-started-mode"][value="sample"]`, `Finish setup`), waited for `navigator.serviceWorker.ready`, `navigator.serviceWorker.controller` and 123 workbox precache entries. Cleared no log; the post-switch interval is filtered by `switchOnAt` (`2026-12-24T10:11:29.009Z`).
4. Opened Settings → Developer → Runtime & Sync → Connectivity Governor, recorded the switch-off note (`role="note"` name `What Manual Offline Mode does not hold back`) and status, then clicked `Enable Manual Offline Mode`. Confirmed `Status: Manual App Offline Mode`, `localStorage pedigree_manual_offline_v1 = "true"`, banner text.
5. Reloaded `/settings/` with the switch on; waited 6 s; checked entry, title, banner and helper notice; then walked Herd → `Copper Creek Ruby Rose` → `Log weight or care` (Weight `9.5`, `Save Entry`) → Breeding Record → `Breeding Calendar` → dialog → close → Settings → `Import/Export` → `Save Local Backup Now` → Settings; waited 60 s + 60 s on Settings.
6. Logging: proxy recorded `{kind, ts, epochMs, method, url, host, target, path, referer, sec-fetch-dest, sec-fetch-mode, sec-purpose, service-worker, status, durationMs}`; browser context recorded `request`/`response`/`requestfailed` with phase and screen. `request-log.json` includes `leavingRequests` (proxy, 1), `pageRequestsAfterSwitchOn` (75, all `fromServiceWorker: true`), `phaseSummary`, `phaseTimeline`, and the raw proxy entries after switch on. `request-log.txt` is the human summary.
7. Full result JSON (scratch, not committed): `/tmp/shape45-result.json`; proxy JSONL scratch: `/tmp/shape45-proxy.jsonl`; walk scratch script removed before landing.

### Phase timeline and counts

| Phase | Start UTC | Screen | Page requests (SW cache) | Leaving requests (proxy) |
| --- | --- | --- | --- | --- |
| `switch-on` | `10:11:28.929Z` (switch on at `10:11:29.009Z`) | Development — Connectivity Governor | 0 | 0 |
| `reload-offline` | `10:11:32.806Z` (reload); `/sw.js` at `10:11:35.161Z` | Settings after reload (`/settings/`) | 51 | **1** (`GET /sw.js`) |
| `herd` | `10:11:41.163Z` | Herd | 12 | 0 |
| `animal` | `10:11:43.570Z` | Herd — Copper Creek Ruby Rose | 0 | 0 |
| `add-record` | `10:11:45.278Z` | Herd — animal record, add record | 0 | 0 |
| `breeding` | `10:11:49.552Z` | Breeding Record | 5 | 0 |
| `breeding-calendar` | `10:11:51.786Z` | Breeding Calendar dialog | 0 | 0 |
| `backup-open` | `10:11:55.480Z` | Settings → Import/Export | 7 | 0 |
| `backup-save` | `10:11:58.173Z` | Import/Export — save Backup Copy | 0 | 0 |
| `settings-final` | `10:12:02.873Z` | Settings | 0 | 0 |
| `walk-end` | `10:14:05.282Z` (result written `10:14:05.328Z`) | Settings after two 60 s waits | 0 | 0 |

- Time from switch on to walk end: **156.319 s**.
- Browser page request types after switch: `{document: 1, font: 3, stylesheet: 2, script: 68, fetch: 1}` = 75, all `fromServiceWorker: true`.
- Proxy after switch: 1 HTTP request; 0 `CONNECT`; 0 external hosts; 0 non-200; 0 failed proxy forwards.
- `helperNoticeAfterReload: 0`; `reloadEntry: http://127.0.0.1:44035/assets/index-jNEDl6bL.js`; `bannerAfterReload: 1`; `bannerFinal: 1`; `bannerFinal2: 1`; `pillFinal2: 0` (390 px uses the banner).
- Final caches: `pedigree-manual-offline` 1, `workbox-precache-v2-http://127.0.0.1:44035/` 123, `pedigree-share-inbox` 0.
- `browserErrors: []`, `pageErrors: []`.

### Why the request happens (file:line anchors)

- `src/main.tsx:29` — `initPwaUpdater(registerSW);` starts the PWA updater in production.
- `src/storage/pwaUpdateManager.ts:681` — `initPwaUpdater`; when online it calls `startServiceWorker(registerSWImpl)` at `:714`; when the switch is already on it stores `deferredRegisterSW` at `:716` and calls `watchOfflineHelperDownload()` at `:717`.
- `src/storage/pwaUpdateManager.ts:786` — `startServiceWorker`; `:789` — `triggerSwUpdate = registerSWImpl({` is the line that registers the service worker (and leaves the browser an existing registration to update-check).
- On reload with the switch on, the app does not register a new worker; the browser's service-worker update algorithm requests `/sw.js` for the existing registration. This request is not a page fetch, so Playwright `context.on('request')` does not see it. The proxy records it with `sec-fetch-dest=serviceworker`, `service-worker=script`, `referer=http://127.0.0.1:44035/sw.js`, 3 ms, HTTP 200.
- `src/sw.ts:318-322` — `install` listener waits for `isManualOffline()`; `:322-324` — if manual offline is on, it writes the marker and throws `Manual Offline Mode: precache install deferred`. That guard prevents the 81-file precache (prior `OFFLINE-SW-PRECACHE-1` fix) but runs **after** the browser has already fetched `/sw.js`.
- `src/App.tsx:976` — banner `Manual Offline — network held, work saved here.`; `src/App.tsx:834` — desktop pill `Manual Offline — work saved here` (not shown at 390 px).
- `src/components/development/RuntimeSyncWorkspace.tsx:210-217` — offline note; `:214` says `With a newer build, the browser still downloads the new offline helper.`; `:215` says `The app shows a notice after that download.` This walk had no newer build, so neither the helper download nor the notice appeared; the same-build `/sw.js` check still left while the banner said the network was held.

### Checks and docs only

- `npm run build` — PASS (keeper build walked).
- `git diff --check` — PASS.
- `npm run verify:agent-index`, `npm run verify:live-docs`, `npm run verify:agent-doc-links`, `npm run audit:docs -- --check`, `npm run check:doc-claims`, `npm run verify:landing-tree` — PASS on the final docs-only tree (index rows added to `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`).
- Docs only: this page, its evidence folder (16 PNGs + `request-log.json` + `request-log.txt`), and the three additive index rows. No app code, test, gate, cap, ceiling, sample data, prompt, boot lock, `AGENTS.md`, deploy file or other repo changed. No fix applied; the one defect stays open and recorded above.

### Screenshots (16 PNG, 390 × 844)

All files are in `docs/agent/state/SHAPE-45-OFFLINE-SWITCH-NETWORK-2026-12-24/`.

| Shot | What it shows |
| --- | --- |
| `01-home-online-seeded.png` | Home online after sample-herd Getting Started, service worker active and precache loaded. |
| `02-settings-online.png` | Settings online before the switch. |
| `03-connectivity-switch-off.png` | Settings → Developer → Runtime & Sync → Connectivity Governor with the switch off. |
| `03b-offline-note-switch-off.png` | The two-line offline note at the switch. |
| `04-development-switch-on.png` | Switch on: `Manual Offline — network held, work saved here.` banner and `Disable Manual Offline Mode`. |
| `05-development-after-reload.png` | Reload with the switch on: Settings page, same entry, banner still on, no helper notice. |
| `06-herd.png` | Herd with the sample herd and the offline banner. |
| `07-animal-record.png` | One animal record: Copper Creek Ruby Rose. |
| `08-animal-record-added.png` | New Weight Check entry `9 lb 5 oz`; journal now 4 entries. |
| `09-breeding.png` | Breeding Record with the offline banner. |
| `10-breeding-calendar.png` | Breeding Calendar dialog for Rabbit, December 2026, Weather Opt-In. |
| `11-import-export.png` | Import/Export hub, Local Backups controls. |
| `12-backup-saved.png` | Manual Backup Copy listed: 293 animals, 1 photo, 15.6 KB. |
| `13-settings-final.png` | Settings with the offline banner after the backup. |
| `14-settings-after-1-minute.png` | Settings after 60 s idle; banner still on. |
| `15-settings-after-2-minutes.png` | Settings after 120 s idle; banner still on; 0 requests left in either wait. |

Example evidence:

![390 × 844: switch on, Manual Offline banner says the network is held](./SHAPE-45-OFFLINE-SWITCH-NETWORK-2026-12-24/04-development-switch-on.png)

![390 × 844: after reload, Settings shows the same offline banner and same build entry](./SHAPE-45-OFFLINE-SWITCH-NETWORK-2026-12-24/05-development-after-reload.png)

![390 × 844: Breeding Calendar dialog with the switch on](./SHAPE-45-OFFLINE-SWITCH-NETWORK-2026-12-24/10-breeding-calendar.png)
