SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 44 — Offline switch on and off with a newer build deployed (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle shape 44 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *Offline switch on with a newer build deployed: it must not update; off, it must update once. Done when both are observed and written.* Look job; no work order claimed; no plan file. No app code, copy, test, gate, cap, ceiling, sample data, boot lock, `AGENTS.md`, deploy file, `prompts/` or `AskKim/Pedigree` change. No tests added.

**Base walked:** `AskKim/A3-5` `main` at `b1567379b4d49aaddf675eb8754d74bc5538ff42` (merge of `queue-1798182364580-452b804`). Branch `freebuff/ddd1f9de86a4b646068f0abc` cut there. The walk ran on this tree before the docs-only landing merge.

**Build A:** `npm run build` on the base tree, base `/`. `dist/build.json`: entry **`assets/index-CC4MOCjZ.js`, 377,122 B (368.28 KiB)**, sha256 `a46e4cb2bc7c66f4027364bfe738ef9d6b355ab1a815c4ecc5baa59d9fa0d3b4`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-25T07:20:28.104Z`, `commit` `b1567379`, `dev` false. `dist/sw.js` 40,392 B, sha256 `d37fdc26c28295cefb1af8b6fa6039174eabef88225dfc8003c701d858e80178`. PWA precache: **123 entries / 4,654.84 KiB**.

**Build B:** a scratch copy of the same tree with one visible marker, built with the repo's own `npm run build`; scratch commit `1575cbe5`. Edits in the scratch tree only: Getting Started heading gains ` (second build)`, Home route title `All Species` gains ` (second build)`, and the header wordmark gains ` (second build)`. `dist/build.json`: entry **`assets/index-BYiVkM0l.js`, 377,152 B (368.31 KiB)**, sha256 `50eab1bc2140e079893b09759fa816379d386f87d975d20426ff9b2538b50e7d`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-25T07:32:32.965Z`, `commit` `1575cbe5`, `dev` false. `dist/sw.js` 40,392 B, sha256 `2ab4d52d54e05e61ca563066f4c4b7e92735fb5625678947fa89c9be51bda687`. PWA precache: **123 entries / 4,654.89 KiB**. Visible change on the running app: header wordmark **`The Free Pedigree Project (second build)`**; Home document title **`All Species (second build) — The Free Pedigree Project`**; Getting Started heading **`Welcome to The Free Pedigree Project (second build)`**.

**Browser, server and measurement:** Playwright 1.65.2 headless Chromium 159 (`HeadlessChrome/159.0.8154.6`) at **390 × 844 CSS px**, DPR 1, fresh persistent profile per case (`/tmp/shape44/profile-on`, `/tmp/shape44/profile-off`). One local Node static server on `http://127.0.0.1:34875` served build A or build B from the same origin. The server logged every request with UTC time, method, path, build, `sec-fetch-dest` and `service-worker` headers. `Cache-Control: no-store` was sent on `/sw.js`, `/build.json`, `/version.json`, `/status.json` and `/index.html`. Both cases started on Getting Started, completed setup with the **sample herd** (three presses of `button[data-accept-default]`: `Keep default`, `Keep default`, `Finish with sample herd`), and waited for a controlling service worker with **123** workbox precache entries.

**Verdict: MET for both cases.** Switch on, newer build deployed: the app **did not update**. Switch off, newer build deployed: the app **updated once**. Neither case broke: 0 console errors, 0 page errors, 0 failed requests.

## PART 1 — FOR HUMANS

### Short answer

| Case | Offline switch | Deployed | How long watched | What the page did | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | **On** (`pedigree_manual_offline_v1 = "true"`) | Build B at `2026-12-25T07:32:47.538Z` | **90.3 s** without a reload, then **21.1 s** after one manual reload | Stayed on build A. Header wordmark stayed `The Free Pedigree Project`; entry stayed `assets/index-CC4MOCjZ.js`; title stayed `All Species — The Free Pedigree Project`. No update reload. | **Did not update — correct.** |
| 2 | **Off** (never turned on; key absent) | Build B at `2026-12-25T07:34:42.034Z` | **1.75 s** until update, then **60.2 s** after | Reloaded itself once to `/?fresh=1798184082540.5999`; entry changed to `assets/index-BYiVkM0l.js`; header wordmark changed to `The Free Pedigree Project (second build)`; title changed to `All Species (second build) — The Free Pedigree Project`. No second update reload. | **Updated once — correct.** |

### Case 1 — offline switch on, build B on the server

1. Build A loaded and installed in a fresh profile. Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → **Enable Manual Offline Mode** at `07:32:46.463Z`. The app showed `Status: Manual App Offline Mode` and the banner **`Manual Offline — network held, work saved here.`**; `localStorage` key `pedigree_manual_offline_v1` was `"true"`. Home was build A (`assets/index-CC4MOCjZ.js`, title `All Species — The Free Pedigree Project`).
2. The server switched to build B at `07:32:47.538Z`. I watched for **90.3 s (90,316 ms)**, sending the app's own focus/visibility event every 5 s (19 pings in all, including the first). During the whole watch the page stayed on `/` with entry **`assets/index-CC4MOCjZ.js`** (build A) and header `The Free Pedigree Project`. There were **0** main-frame navigations and **0** build B assets fetched.
3. During that watch the server log holds **1** request: `GET /sw.js` at `07:32:48.480Z` (+942 ms after deploy; `sec-fetch-dest: serviceworker`). The browser downloaded the new offline helper; the page showed **`A newer offline helper was downloaded.`** This is the offline note's documented browser download, not an app update. The app stayed on build A.
4. I then reloaded the page **once** by hand at `07:34:17.866Z` and watched another **21.1 s (21,134 ms)**. The reload was served build A from the old worker's cache: entry stayed `assets/index-CC4MOCjZ.js`, title stayed `All Species — The Free Pedigree Project`, offline banner stayed on, helper notice stayed on. The server log after the reload holds **1** request: `GET /sw.js`; **0** build B assets. No update happened. Total time with build B deployed and the switch on: **111.5 s**, including the manual reload.
5. Final state: service worker active/activated, no installing or waiting worker; cache `workbox-precache-v2-http://127.0.0.1:34875/` held **123** entries (build A); `pedigree-manual-offline` held **2** entries (switch key and helper marker). 0 console errors, 0 page errors.

### Case 2 — offline switch off, build B on the server

1. A second fresh profile loaded build A with the same sample-herd setup. The switch was never turned on: `pedigree_manual_offline_v1` was absent, no offline banner, and workbox precache held **123** entries.
2. The server switched to build B at `07:34:42.034Z`. The app's focus/visibility event was sent at once and every 5 s after; no reload was pressed by hand. At **1.751 s** after the switch (`07:34:43.785Z`) the page was already on build B:
   - The page reloaded itself to **`/?fresh=1798184082540.5999`**.
   - Entry changed from `assets/index-CC4MOCjZ.js` to **`assets/index-BYiVkM0l.js`**.
   - Header wordmark changed from `The Free Pedigree Project` to **`The Free Pedigree Project (second build)`**.
   - Document title changed from `All Species — The Free Pedigree Project` to **`All Species (second build) — The Free Pedigree Project`**.
   - The address then returned to `/` without another update.
   - The update appeared as a self-reload and the visible header change. The `App Update Ready Offline` card was not caught by the 200 ms poll in this run because the switch finished in 1.75 s.
3. There was **one** unique `?fresh=` URL and **one** update: the update reload URL was `/?fresh=1798184082540.5999`; the browser reported that URL twice as frame-navigation events and then `/`. I watched another **60.2 s (60,181 ms)** after the update, with focus/visibility events every 10 s. Entry stayed `assets/index-BYiVkM0l.js`, header stayed `The Free Pedigree Project (second build)`, and there was **no second update reload**. Repeated update checks ran during those 60 s, but none applied another build.
4. Server requests after build B was put on the server: **135** in all — `/assets/*` 82, `/version.json` 18, `/status.json` 18, `/sw.js` 14, `/index.html` 1, `/?fresh=1798184082540.5999` 1, `/build.json` 1. The repeated `/version.json`, `/status.json` and `/sw.js` requests came from the focus checks after the update; they did not produce a second update. Final state: service worker active/activated, workbox precache **123** entries (build B), 0 console errors, 0 page errors, 0 failed requests.

### Did either case break?

**No.** With the switch on the app did not update, even after one manual reload; the browser's one `/sw.js` fetch and the `A newer offline helper was downloaded.` notice appeared, as the app's offline note says. With the switch off the app updated exactly once, with one `?fresh=` reload and no second reload in 60 s.

**Next job:** Toggle Manual Offline Mode from on to off in the same open tab after build B has been deferred, and check that the page updates once when the switch turns off.

## PART 2 — FOR AI / DEVELOPERS

### How to repeat it

1. **Build A.** On `AskKim/A3-5` `main` `b1567379b4d49aaddf675eb8754d74bc5538ff42`: `npm run build`; copy `dist/` to `/tmp/shape44/distA/`. A's stamp is `commit: "b1567379"`, entry `assets/index-CC4MOCjZ.js`.
2. **Build B.** Make a scratch copy: `git archive HEAD | tar -x -C /tmp/shape44/treeB`; symlink the repo `node_modules` into the scratch tree; copy `packages/engine` into the scratch tree. In the scratch tree only, change:
   - `src/components/GettingStartedScreen.tsx`: `Welcome to The Free Pedigree Project` → `Welcome to The Free Pedigree Project (second build)`.
   - `src/hooks/workspaceStore/workspaceRoutes.ts`: `home: 'All Species',` → `home: 'All Species (second build)',`.
   - `src/App.tsx`: header wordmark `The Free Pedigree Project` → `The Free Pedigree Project (second build)`.
   Then initialise git in the scratch tree (remove `packages/engine/.git` first), commit as `1575cbe5`, and run `npm run build`; copy `treeB/dist/` to `/tmp/shape44/treeB/dist/`. No repo source file changed.
3. **Server and switch.** Run one Node `http` static server on `127.0.0.1` (ephemeral port; final run `34875`) with a variable `active` choosing `/tmp/shape44/distA` or `/tmp/shape44/treeB/dist`. Change `active` from `'A'` to `'B'` to deploy the newer build at the same origin. Serve route fallbacks from that build's `index.html`, send `Cache-Control: no-store` for `/sw.js`, `/build.json`, `/version.json`, `/status.json` and `/index.html`, and log every request with ISO time, method, path, build, `sec-fetch-dest` and `service-worker`. The two builds share one origin, so the service worker update path is the same as a real deploy.
4. **Browser.** Playwright 1.65.2 (`chromium.launchPersistentContext`) headless Chromium 159.0.8154.6, viewport 390 × 844, `serviceWorkers: 'allow'`, fresh profile per case (`/tmp/shape44/profile-on`, `/tmp/shape44/profile-off`; removed afterwards). Load `/`, click `button[data-accept-default]` three times for `Keep default`, `Keep default`, `Finish with sample herd`, wait for `#page-title` matching `/All Species/i`, then wait for `navigator.serviceWorker.ready`, a truthy controller, and a workbox precache with at least 100 entries (actual 123).
5. **Case 1 (switch on).** Click `button[aria-label="Settings"]`; click role `button` named `Developer`; click role `tab` named `Runtime & Sync`; click role `button` named `/Connectivity Governor & Clock Causality/i` to expand it; click `Enable Manual Offline Mode`; verify `Disable Manual Offline Mode`, `localStorage.getItem('pedigree_manual_offline_v1') === 'true'`, and the offline banner. Go to `/`. Switch the server `active` to `'B'` and record the deploy time. For 90 s, every 5 s dispatch `window.dispatchEvent(new Event('focus'))` and `document.dispatchEvent(new Event('visibilitychange'))` (document visibility is `visible`), and snapshot the page (entry from `script[type="module"][src*="/assets/index-"]`, title, h1, body text, localStorage, service-worker registration state, cache counts). Read the server log. Then reload once with `page.reload()` and watch 20 s with the same snapshots.
6. **Case 2 (switch off).** New fresh profile; do not touch Manual Offline Mode. Onboard and reach `/` with build A. Switch the server `active` to `'B'`, record the deploy time, dispatch the focus/visibility event, and poll every 200 ms for entry/title/body/URL changes; dispatch another focus event every 5 s. Stop when the entry changes to `assets/index-BYiVkM0l.js`; record main-frame `framenavigated` events, then watch 60 s with the same polling and focus events every 10 s.
7. **Snapshot and navigation counts.** Main-frame navigation events were recorded with Playwright `page.on('framenavigated')` (only when `frame === page.mainFrame()`). `freshReloadUrlCount` is the count of distinct post-deploy URLs containing `fresh=` — **1** in case 2. The duplicate event for the same URL and the later `/` event are the browser's navigation event and the app's address cleanup, not a second update.

### Numbers, both cases

| Measure | Case 1 — switch on | Case 2 — switch off |
| --- | --- | --- |
| Build before deploy | A `assets/index-CC4MOCjZ.js` | A `assets/index-CC4MOCjZ.js` |
| Deploy B at (UTC) | `2026-12-25T07:32:47.538Z` | `2026-12-25T07:34:42.034Z` |
| Watch before any manual reload | **90,316 ms**, 19 focus/visibility pings | **1,751 ms** until first build B sample (focus/visibility pings at deploy and every 5 s) |
| Main-frame navigations before manual reload | **0** | **1** update reload: `/?fresh=1798184082540.5999` |
| Entry after observation | A `assets/index-CC4MOCjZ.js` | B `assets/index-BYiVkM0l.js` |
| Header wordmark after observation | `The Free Pedigree Project` | `The Free Pedigree Project (second build)` |
| Build B assets fetched | **0** | B precache and page assets (82 `/assets/*` requests) |
| Server requests after B deployed | During 90.3 s watch: **1** (`GET /sw.js`); after one manual reload: **1** (`GET /sw.js`); total **2**, both `/sw.js` | **135** total: `/assets/*` 82, `/version.json` 18, `/status.json` 18, `/sw.js` 14, `/index.html` 1, `/?fresh=…` 1, `/build.json` 1 |
| Post-update watch | 21,134 ms after the manual reload; still A; 0 further reloads | **60,181 ms**; still B; **0** further updates; distinct `?fresh=` URLs **1** |
| Final caches | workbox **123** (A); `pedigree-manual-offline` **2** (switch key + helper marker) | workbox **123** (B); `pedigree-manual-offline` **1** |
| Console errors / page errors / failed requests | 0 / 0 / 0 | 0 / 0 / 0 |
| Result | Did not update — correct | Updated once — correct |

### Code paths behind the observations (read only; nothing changed)

- `src/storage/pwaUpdateManager.ts:671` — `initPwaUpdater`; on focus/visibility `:692` it returns when the app is effectively offline; the update call is at `:693` (`checkForPwaUpdateNow`, defined at `:578`). On boot with the switch on, `:703-708` stores `deferredRegisterSW` instead of registering a new worker and calls `watchOfflineHelperDownload` at `:707` (`:733-743`), which reads the offline helper marker and sets `offlineHelperDownloaded`.
- `src/sw.ts:320-328` — the `install` listener checks `isManualOffline()`; while the switch is on it writes the helper marker (`cacheOfflineHelperMarker`, `:282-325`) and throws `Manual Offline Mode: precache install deferred` (`:326`) before fetching precache files. A normal install clears the marker (`clearOfflineHelperDownloaded`, `:294-328`). The old worker keeps serving build A.
- `src/storage/storageProtection.ts:585` — `pedigree_manual_offline_v1`; `setManualOfflineMode` at `:822` writes the key and notifies the worker. The app banner uses `Manual Offline — network held, work saved here.`.
- `src/App.tsx:997` — the status sentence `A newer offline helper was downloaded.`; `src/App.tsx:809` — the header wordmark changed in build B only.
- `src/components/development/RuntimeSyncWorkspace.tsx:214` — the offline note says `With a newer build, the browser still downloads the new offline helper.`; this walk observed exactly that: one `GET /sw.js` during the 90.3 s switch-on watch and the helper notice, with no app update.

### Limits

- One browser engine (headless Chromium 159), one geometry (390 × 844), loopback HTTP origin. No real phone, installed Android/iOS PWA, Firefox, Safari or real deploy.
- Build B is a scratch marker build, not a release. Its visible changes are the header wordmark, Getting Started heading and Home document title; the Home `h1` (`My Workspace — All Species`) is unchanged.
- The switch-on case had two separate observations in one profile: 90.3 s with no reload, then one manual reload plus 21.1 s. The switch-off case used a separate fresh profile. Toggling the same tab from on to off after a deferred build was not run; that is the next job line above.
- The `App Update Ready Offline` card was not sampled in the final switch-off run because the update finished in 1.75 s; the self-reload, entry change and header/title change were observed. The card was seen in an earlier pass of the walk.
- The build and timing numbers on this page come from a local build and local browser walk; no committed evidence folder backs them.
- No screenshots or JSON logs are committed for this look job; scratch files lived under `/tmp/shape44/` and were removed after landing.

### Checks and landing

- Docs only: this state page, one index row in `docs/README.md`, one index row in `docs/agent/README.md`, one line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No app code, test, gate, cap, ceiling, prompt, boot lock, `AGENTS.md`, deploy file or other repo changed. No test was added.
- `npm run verify:gates -- --skip-build` — run on the final docs-only tree before landing.
- Scratch files under `/tmp/shape44/` removed after landing; local server and browser were stopped.
