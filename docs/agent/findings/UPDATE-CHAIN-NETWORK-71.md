SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 71 — update grabbed, network lost, then tab return or device wake starts the new build offline

## PART 1 — FOR HUMANS

Shape 71 grabs an app update, then loses the network before it applies. It records what happens when tab return or device wake starts the new build offline.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, base `origin/main` `c97f70b92`
**Build walked (A):** production keeper build, entry `assets/index-BvuK8Wdp.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T02:17:57.332Z`, `commit` `c97f70b9`, `dev: false`, base `/`, 121 precache entries; `/sw.js` SHA-256 `34bdf8140ecf0f50…`.
**Marker build (B):** same tree and commit `c97f70b9`, entry `assets/index-B-W2OC7W.js`, `builtAt` `2026-12-27T02:18:10.431Z`, `dev: false`, 121 precache entries; the `APPLY_UPDATE_FAILED_MESSAGE` text carries `[B]`; `/sw.js` SHA-256 `1b90d15dda47566f…` (different precache revisions and chunk names).
**Device and screen:** cloud preview browser, viewport 390 × 844, fresh browser storage, fresh sample Rabbit herd (293 animals, 11 active), service worker active and controlling, Manual Offline Mode OFF.

**How the walk was served and made offline.** The preview proxy sign-in was lost after clearing site data early in the session, so builds A and B were served at the preview HTTPS origin through the preview browser's request handler with `/sw.js` and `/build.json` `no-store`; navigation and page code stayed the production keeper build. Offline was set for every request (the interceptor aborted every origin request with `internetdisconnected`, and the page's `navigator.onLine` returned `false` with an `offline` event). The app's own `registration.update()` cannot reach the request interceptor, so the grab in each run was made by installing the same-scope build B worker (`/sw.js?build=b`, scope `/`) from a same-origin helper page while the keeper tab was held (hidden and frozen, or with the shortcuts dialog open). The observed worker was build B installed and waiting (`waitingState: installed`), active worker still build A (`/sw.js`); this is the same waiting-worker state the app uses for `SKIP_WAITING` and reload.

## Chain in order

### 1. Update grabbed

- Setup: Home `/` on build A, fresh sample Rabbit herd loaded through Getting Started (`Keep default`, `Keep default`, `Finish with sample herd`), service worker A active and controlling, 121 precache entries plus the Manual Offline cache.
- Build B was deployed and the helper installed the same-scope B worker. In every run the registration reported `waiting: true`, `waitingState: "installed"`, `waitingURL: …/sw.js?build=b`, `active: "activated"`, `activeURL: …/sw.js`. The keeper page still reported build A (`index-BvuK8Wdp.js`).
- In the reload run, the shortcuts dialog (`?`) was open to hold auto-apply; the page showed `App Update Ready` with `Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.` and the `Finish Editing First` button. In the tab-return and wake runs the keeper tab was held frozen while backgrounded.

### 2. Network lost before it applies

- Every origin request was aborted and the page was set offline (`navigator.onLine = false`, `offline` event). `fetch('/build.json')` rejected with `TypeError: Failed to fetch`.
- The registration still reported `waiting: true`, `waitingState: "installed"`, `active: "activated"`; the page stayed on build A. In the reload run the body showed `No connection. Everything you save stays on this device. Try again` above Home.

### 3. Tab return (order 1) starts build B offline

- The keeper tab had been left (helper tab front, keeper page hidden and CDP-frozen). After the network was lost, the keeper tab was brought back to the front and unfrozen.
- The app applied the waiting update while offline and reloaded: the page loaded build B (`index-B-W2OC7W.js`), controlled by the activated B worker (`activeURL: …/sw.js?build=b`), with no waiting worker left. Home `/` showed `My Workspace — All Species` and the sentence `No connection. Everything you save stays on this device. Try again`; the sample herd was present.
- Focus and `visibilitychange` dispatched after the return left the same build B page in place (no second reload, no waiting worker).

### 4. Device wake (order 2) starts build B offline

- The keeper tab was front then CDP-frozen (device asleep). After the helper installed waiting B and the network was lost, the helper was closed, the keeper tab was brought front and unfrozen (wake).
- The page loaded build B offline (`index-B-W2OC7W.js`), active worker B (`…/sw.js?build=b`), Home `/` with `No connection. Everything you save stays on this device. Try again` and the sample herd. Focus/`visibilitychange` left the same B page in place.
- In this harness run the page reported `visibilityState: hidden` after unfreeze (the helper had taken the browser tab), so the later route list below uses the visible tab-return run.

### 5. Plain reload while offline (extra try)

- The shortcuts dialog held auto-apply; waiting B was installed; the network was lost. `page.reload()` while offline returned build A (`index-BvuK8Wdp.js`) with the `No connection…` sentence, still controlled by active worker A, with worker B still `waiting: "installed"`. The new build did not start on a plain reload while offline.

## Pages shown after build B starts offline (tab-return run, 390 × 844)

Every keeper screen below rendered from the build B precache with entry `index-B-W2OC7W.js`, controller active, `navigator.onLine = false`, and the `No connection. Everything you save stays on this device. Try again` sentence; none was blank.

| Route | Status | Title / heading | What the keeper sees |
| --- | --- | --- | --- |
| `/` | 200 | All Species — `My Workspace — All Species` | Home, sample herd, week ahead, species list |
| `/dashboard/` | 200 | Species Hub — `Species Hub` | Rabbit herd 293 (11 active), kindlings, open tasks, Bench mode |
| `/herd/` | 200 | Herd — `Herd` | Herd status filters and active list |
| `/breeding/` | 200 | Breeding Record — `Breeding Record` | Breeding record and pick-a-buck controls |
| `/bench/` | 200 | Bench Mode — `Bench · Rabbit` | Quick updates and bench queue |
| `/pedigree/` | 200 | Pedigree — `Pedigree` | Rabbit picker and pedigree controls |
| `/memo/` | 200 | Memo Pad — `Memo Pad` | Local scratch pad |
| `/tasks/` | 200 | Tasks — `Tasks — Rabbit` | Open and done tasks |
| `/import-export/` | 200 | Import/Export — `Import/Export` | Import/export hub |
| `/settings/` | 200 | Settings — `Settings` | Settings sections |
| `/?route=herd` | 200 | Herd — `/herd/` | Alias rewrote to canonical path and rendered Herd |
| `/?route=settings` | 200 | Settings — `/settings/` | Alias rewrote to canonical path and rendered Settings |
| `/importExport/` | 200 | Import/Export — `/import-export/` | Legacy segment rewrote to canonical path and rendered Import/Export |

**Switch-off and unknown paths (plain sentence, not counted as defects).** `/calendar/`, `/growth/`, `/economics/`, `/reports/`, `/shows/`, `/journal/` and `/e-legs/` returned HTTP 404 with the 404 document: `This page is not here — Address /…/. <Name> is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.` plus the screen list. `/admin/` and `/not-a-page/` returned the 404 document with the screen list and `Open the Developer page — it stays on your device, and help tools live there. click here to open The Free Pedigree Project`. `/herd/animal-1` returned the 404 document with `The app has no record here. If a label named an animal or a cage, open Herd and search for it.` None is linked from a keeper screen; each shows a plain sentence saying what to do.

**Plain-reload run pages.** After the offline plain reload, the same visible keeper routes rendered from build A's cache with entry `index-BvuK8Wdp.js` and the `No connection…` sentence; `/calendar/` and `/admin/` and `/not-a-page/` showed their 404 plain sentences; `/privacy.html` failed as below.

## Defects — one numbered row per defect with its id

| # | Defect id | What the keeper sees offline after the new build starts | Where the keeper reaches it | Cause found | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | `UPDATE-CHAIN-PRIVACY-OFFLINE-1` | `/privacy.html` returns the browser offline error `net::ERR_INTERNET_DISCONNECTED`, with no cached page and no plain sentence. Observed in the tab-return, device-wake and plain-reload runs. | Keeper screen: Settings → `Read the Privacy Policy`; Settings → About → `Privacy and data map`; desktop footer `Privacy Policy`. | `privacy.html` is excluded from the service-worker precache by `globIgnores` in `vite.config.ts`; `src/sw.ts` `isAppNavigation` rejects any path whose last segment has an extension, so the file is left to the network and fails offline. `src/app/__tests__/rescuePrecache.test.ts` explicitly asserts `privacy.html` stays excluded, and the precache ceiling is budgeted, so adding it is not a small safe change. | **OPEN** |
| 2 | `UPDATE-CHAIN-NOTICES-OFFLINE-1` | `/THIRD_PARTY_NOTICES.txt` returns `net::ERR_INTERNET_DISCONNECTED`; no cached file and no plain sentence. Observed offline on build B. | Keeper screen: Settings → About → `Third-party notices`. | Same as row 1: the text file is not precached; `isAppNavigation` treats `.txt` as a file, not an app navigation, and no worker route answers it offline. | **OPEN** |
| 3 | `UPDATE-CHAIN-PRINT-PAGE-OFFLINE-1` | `/desktop-print.html` returns `net::ERR_INTERNET_DISCONNECTED`; no cached page and no plain sentence. Observed offline on build B. | Windows desktop shell print path (`PRINT_WINDOW_PAGE` is `desktop-print.html`); also reachable by direct address. Not a 390 px web keeper link. | `desktop-print.html` and `desktop-print.js` are excluded from the precache in `vite.config.ts` (`globIgnores`); `isAppNavigation` rejects the `.html` file path, and no runtime route handles it. | **OPEN** |
| 4 | `UPDATE-CHAIN-UNLINKED-STATIC-OFFLINE-1` | `/robots.txt`, `/llms.txt` and `/desktop-sandbox-chooser.html` return `net::ERR_INTERNET_DISCONNECTED` when requested offline on build B. Observed in the device-wake run. | Not linked from any keeper screen walked at 390 × 844; recorded because they are uncached same-origin pages that fail the same way. | Same as rows 1–3: not in the precache and not answered by `src/sw.ts` for file-extension paths. | **OPEN** |

**Fix decision for this turn.** All four rows share one cause in the precache exclusion list and the service-worker file-path rule. A fix would either change the precache set (budgeted and pinned by `src/app/__tests__/rescuePrecache.test.ts`) or add a new offline fallback/document route in `src/sw.ts` with new wording and tests; neither is small and safe for this walk. Listed open with the cause found; no source, budget, gate, workflow or deploy file changed.

## Checks run

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. Docs only.
