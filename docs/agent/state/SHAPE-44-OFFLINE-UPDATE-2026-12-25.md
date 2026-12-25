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

**Next job (done in the 2026-12-25 follow-up section below):** Toggle Manual Offline Mode from on to off in the same open tab after build B has been deferred, and check that the page updates once when the switch turns off.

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

---

## Follow-up (2026-12-25) — Switch on → off in the same open tab after build B deferred

**Job:** the next-job line above, word for word: *Toggle Manual Offline Mode from on to off in the same open tab after build B is deferred, and check that the page updates once.* Look job; no work order claimed; no plan file. No app code, copy, test, gate, cap, ceiling, sample data, boot lock, `AGENTS.md`, deploy file, `prompts/` or `AskKim/Pedigree` change. No tests added.

**Base walked:** `AskKim/A3-5` `main` at `3c2d7bcc1a96685f159cac37d23b25003c1c037e`. Branch `freebuff/ddd1f9de86a4b646068f0abc` fast-forwarded there. The walk ran on this tree before the docs-only landing merge.

**Build A:** `npm run build` on the base tree, base `/`. `dist/build.json`: entry **`assets/index-CIAxpr7l.js`, 377,666 B (368.81 KiB)**, sha256 `8d3dac5432544720b4df971e393b3227862321972b2aac711250a230657698c3`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-25T09:06:47.929Z`, `commit` `3c2d7bcc`, `dev` false. `dist/sw.js` 40,392 B, sha256 `040ab98a8da8770f92744c967e117af130081ed0bbf9428cf6b6915f874f6e4a`. PWA precache: **123 entries** (observed in the browser).

**Build B:** a scratch copy of the same tree with the same three visible markers, built with the repo's own `npm run build`; scratch commit `a0056c62`. Edits in the scratch tree only: header wordmark gains ` (second build)`, Getting Started heading gains ` (second build)`, Home route title `All Species` gains ` (second build)`. `dist/build.json`: entry **`assets/index-CUr9fR_l.js`, 377,696 B (368.84 KiB)**, sha256 `c0e3a56dad356071faef6b0ebfd497a52487ea5002d3f1df7d9d2bd1fe011082`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-25T09:07:12.232Z`, `commit` `a0056c62`, `dev` false. `dist/sw.js` 40,392 B, sha256 `745be4fa492a9059607473ce16020b20ce1cc2c7e890ad2929a112417c7db4fd`. PWA precache: **123 entries** (observed in the browser).

**Browser, server and measurement:** Playwright 1.65.2 headless Chromium 159 (`HeadlessChrome/159.0.8154.6`) at **390 × 844 CSS px**, DPR 1, fresh persistent profile (`/tmp/shape44/profile-one`), **one tab**. One local Node static server on `http://127.0.0.1:44369` served build A or build B from the same origin and logged every request. `Cache-Control: no-store` was sent on `/sw.js`, `/build.json`, `/version.json`, `/status.json` and HTML (`index.html` and route fallbacks). Onboarding used the sample herd (three presses of `button[data-accept-default]`: `Keep default`, `Keep default`, `Finish with sample herd`); the workbox precache held **123** entries with an active controlling worker.

**Verdict: all five numbered steps MET.** Toggling Manual Offline Mode from on to off in the same open tab after build B deferred gave **one update**: it appeared **2.034 s** after the toggle, with **one** `?fresh=` URL (`/settings/?fresh=1798189910031.9001`), entry **A → B**, and **no second update** in the next **60.1 s**. It did not break: 0 console errors, 0 page errors, 0 failed requests.

### Short answer

| Step | What was asked | What was observed | Verdict |
| --- | --- | --- | --- |
| 1 | Load build A with Manual Offline Mode on | Fresh profile, one tab, build A at `/` (`assets/index-CIAxpr7l.js`, title `All Species — The Free Pedigree Project`, h1 `My Workspace — All Species`); switch enabled at `2026-12-25T09:10:13.861Z`, key `pedigree_manual_offline_v1 = "true"`, banner `Manual Offline — network held, work saved here.`; back at `/` at `09:10:15.675Z` still A with the banner and key true. | **MET** |
| 2 | Deploy build B and let it defer; confirm the page stays on A | Build B deployed at `2026-12-25T09:10:15.690Z`. Watched **90.0 s** (90,034 ms) with 18 focus/visibility pings: entry stayed `/assets/index-CIAxpr7l.js`, title stayed `All Species — The Free Pedigree Project`, no `(second build)` text, 0 main-frame navigations, 0 build B assets. Server log: **1** request, `GET /sw.js` at `09:10:16.903Z` (+1.213 s, `sec-fetch-dest: serviceworker`); helper notice `A newer offline helper was downloaded.` appeared at `09:10:17.118Z`. Workbox 123 (A); `pedigree-manual-offline` 2 entries (switch `1`, helper marker `1`); worker active/activated, none waiting or installing. | **MET** |
| 3 | In that same open tab, turn Manual Offline Mode off | Same tab, no reload: Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality; clicked `Disable Manual Offline Mode` at `2026-12-25T09:11:49.254Z`. 250 ms later: key `"false"`, offline banner gone, entry still A, helper notice still shown. First focus/visibility ping at +258 ms. | **MET** |
| 4 | Watch at least 60 s; record whether it updated, seconds, reloads, `?fresh=` count, entry before/after | Updated: first main-frame navigation event at **+1.829 s** (`/settings/?fresh=1798189910031.9001`), first build B sample at **+2.034 s** (`09:11:51.288Z`). Entry before `/assets/index-CIAxpr7l.js` (A); after `/assets/index-CUr9fR_l.js` (B); header wordmark `The Free Pedigree Project (second build)`. **One** update self-reload (0 manual reloads); **1** distinct `?fresh=` URL; total watch **62.149 s** (60.115 s after the update). | **MET** |
| 5 | Check for a second update after the first; report errors and failed requests | No second update in 60.115 s after the first: entry stayed B, no new `?fresh=` URL, helper notice gone, workbox 123 (B), `pedigree-manual-offline` 1 entry (`__manual-offline = "0"`), worker active/activated. 5 post-update focus/visibility pings at 10 s spacing; repeated `/version.json` + `/status.json` + `/sw.js` checks ran, none applied a second build. **0 console errors, 0 page errors, 0 failed requests.** | **MET** |

### What happened, step by step

1. **Load build A with the switch on.** The fresh profile loaded `/` on build A, completed onboarding with the sample herd (`Keep default` at `09:10:07.053Z`, `Keep default` at `09:10:07.977Z`, `Finish with sample herd` at `09:10:08.741Z`), and reached Home at `09:10:09.574Z`: entry `/assets/index-CIAxpr7l.js`, title `All Species — The Free Pedigree Project`, h1 `My Workspace — All Species`, workbox precache **123** entries, worker active/activated with a controller, `pedigree-manual-offline` **0** entries, key absent. Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → `Enable Manual Offline Mode` at `09:10:13.861Z`: button became `Disable Manual Offline Mode`, key `pedigree_manual_offline_v1 = "true"`, banner on, `pedigree-manual-offline` 1 entry. Back at `/` at `09:10:15.675Z` the page was still build A with the banner and key true.
2. **Deploy build B; it defers.** The server switched `A → B` at `09:10:15.690Z`. I watched **90.0 s (90,034 ms)** and sent the app's own focus/visibility event 18 times (at deploy and every 5 s). The page stayed on `/` with entry `/assets/index-CIAxpr7l.js` (build A), title `All Species — The Free Pedigree Project`, header `The Free Pedigree Project`; there were **0** main-frame navigations and **0** build B asset requests. The server log holds **1** request in that watch: `GET /sw.js` at `09:10:16.903Z` (+1.213 s after deploy; `sec-fetch-dest: serviceworker`, `service-worker: script`). The helper notice `A newer offline helper was downloaded.` appeared at `09:10:17.118Z`. At the end of the watch: workbox **123** (A), `pedigree-manual-offline` **2** (`__manual-offline = "1"`, `__offline-helper-downloaded = "1"`), worker active/activated, no waiting or installing worker.
3. **Turn the switch off in the same tab.** Without a reload, I clicked the Settings button (route `/settings/`), `Developer`, the `Runtime & Sync` tab and `Connectivity Governor & Clock Causality`. At `09:11:49.198Z`, before the toggle: URL `/settings/`, title `Development — The Free Pedigree Project`, h1 `Development`, entry `/assets/index-CIAxpr7l.js` (A), helper notice on, offline banner on, key `"true"`, `pedigree-manual-offline` 2 entries, workbox **123** (A), worker active/activated. I clicked `Disable Manual Offline Mode` at **`2026-12-25T09:11:49.254Z`**. At `09:11:49.505Z` (+250 ms): key `"false"`, offline banner gone, entry still A, helper notice still shown. The toggle click itself did not reload the page.
4. **Watch; the page updates once.** At **+258 ms** (`09:11:49.512Z`) the rig sent its first focus/visibility ping (the same rig as the earlier job). Server requests followed at +259 ms (`/version.json` + `/status.json`), +281 ms (`GET /sw.js`, `sec-fetch-dest: serviceworker`), +307 ms (`/index.html`) and +317 to +756 ms (build B assets, including `assets/index-CUr9fR_l.js` at +500 ms — that is the new worker installing its precache, not the page yet). The auto-apply reload then ran: the navigation request `GET /settings/?fresh=1798189910031.9001` reached the server at +1,817 ms (`09:11:51.071Z`); the first main-frame navigation event was at **+1,829 ms** (`09:11:51.083Z`), the same fresh URL was reported again at +2,096 ms, and the address cleaned to `/settings/` at +2,232 ms (`09:11:51.486Z`). The first build B sample was at **+2.034 s** (`09:11:51.288Z`): entry `/assets/index-CUr9fR_l.js`, URL `/settings/?fresh=1798189910031.9001`, title `Settings — The Free Pedigree Project`, helper notice gone, banner off, key `"false"`. At `09:11:51.511Z` (+2.257 s) the header wordmark was `The Free Pedigree Project (second build)` and the `(second build)` body text was present. So: **one** update, **one** self-reload (0 manual reloads), **one** distinct `?fresh=` URL; the click of `Disable Manual Offline Mode` alone did not reload, and the update followed the first focus/visibility ping at +258 ms.
5. **No second update.** I kept watching for **60.115 s** after the first build B sample (`60,115 ms`, ending at `09:12:51.9Z`), sending 5 focus/visibility pings at 10 s spacing and polling every 200 ms. Entry stayed `/assets/index-CUr9fR_l.js`, URL stayed `/settings/`, no new `?fresh=` URL appeared and no second update reload ran. Repeated update checks ran after the update (13 more `/version.json` + `/status.json` pairs and `/sw.js` fetches from the post-update pings) but none applied another build. Final state: entry `/assets/index-CUr9fR_l.js` (B), header wordmark `The Free Pedigree Project (second build)`, title `Settings — The Free Pedigree Project`, h1 `Settings`, helper notice off, banner off, key `"false"`, workbox **123** (B), `pedigree-manual-offline` **1** entry (`__manual-offline = "0"`, helper marker cleared), worker active/activated, none waiting or installing, 0 console errors, 0 page errors, 0 failed requests.

### Numbers

| Measure | What was seen |
| --- | --- |
| Build A | entry `assets/index-CIAxpr7l.js`, 377,666 B, sha256 `8d3dac54…`, commit `3c2d7bcc`, `builtAt` `2026-12-25T09:06:47.929Z`; `sw.js` sha256 `040ab98a…`; workbox precache 123 |
| Build B | entry `assets/index-CUr9fR_l.js`, 377,696 B, sha256 `c0e3a56d…`, commit `a0056c62`, `builtAt` `2026-12-25T09:07:12.232Z`; `sw.js` sha256 `745be4fa…`; workbox precache 123 |
| Switch enabled | `2026-12-25T09:10:13.861Z`; key `"true"`; banner on; back at `/` at `09:10:15.675Z`, still A |
| Deploy B (deferral case) | `2026-12-25T09:10:15.690Z` |
| Deferral watch | 90,034 ms, 18 focus/visibility pings; entry stayed A; 0 navigations; 0 B assets; 1 request `GET /sw.js` at `09:10:16.903Z` (+1.213 s); helper notice at `09:10:17.118Z` (+1.428 s) |
| Toggle off | `2026-12-25T09:11:49.254Z`; +250 ms: key `"false"`, banner off, entry still A; first focus/visibility ping at +258 ms |
| Time from toggle to update | **2,034 ms** (first build B sample `09:11:51.288Z`); first main-frame navigation event +1,829 ms (`09:11:51.083Z`); fresh navigation request on the server +1,817 ms |
| Reloads after toggle | **1** update self-reload; 0 manual reloads; 3 main-frame navigation events (fresh URL twice, then cleaned `/settings/`) |
| Distinct `?fresh=` URLs | **1** — `http://127.0.0.1:44369/settings/?fresh=1798189910031.9001` |
| Entry before / after | `/assets/index-CIAxpr7l.js` (A) → `/assets/index-CUr9fR_l.js` (B) |
| Header wordmark before / after | `The Free Pedigree Project` → `The Free Pedigree Project (second build)` |
| Title / h1 before / after | `Development — The Free Pedigree Project` / `Development` → `Settings — The Free Pedigree Project` / `Settings` |
| Watch after toggle | 62.149 s total; 60.115 s after the first build B sample; 5 post-update pings at 10 s spacing |
| Second update | **None**; entry stayed B; no new `?fresh=` URL |
| Final caches | workbox **123** (B); `pedigree-manual-offline` **1** (`__manual-offline = "0"`); helper marker cleared |
| Final worker | active/activated, no waiting or installing, controlled |
| Server requests after deploy, before toggle | **1** — `GET /sw.js` |
| Server requests after toggle | **126** in all: `/assets/*` 83, `/version.json` 15, `/status.json` 15, `/sw.js` 10, `/index.html` 1, `/settings/` 1 (the `?fresh=` reload), `/build.json` 1; all 200; last at +52.729 s (`09:12:41.983Z`) |
| Console errors / page errors / failed requests | **0 / 0 / 0** |
| Result | All five numbered steps **MET**; neither broke |

### How to repeat the follow-up

Use the repeat method above with one change: do not make a second profile and do not reload by hand. On one fresh profile and one tab: load build A, enable Manual Offline Mode in Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality, go back to `/`; switch the server to build B and watch 90 s with focus/visibility pings every 5 s until the helper notice shows and the entry is still A; then in that same tab open Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality and click `Disable Manual Offline Mode`. Record the click time, send the first focus/visibility ping at +258 ms and every 5 s, poll every 200 ms, and record main-frame `framenavigated` events and distinct `fresh=` URLs. Watch 60 s after the first build B sample with focus/visibility pings every 10 s. Because the switch is turned off from the Settings screen, the self-reload lands on `/settings/?fresh=…` and then cleans to `/settings/`.

### Code paths behind the follow-up (read only; nothing changed)

- `src/storage/storageProtection.ts:822` — `setManualOfflineMode(false)` writes key `pedigree_manual_offline_v1 = "false"`, clears the probe detail, posts `{ type: 'OFFLINE', on: false }` to the controller (`notifyServiceWorkerManualOffline`, `:815`) and notifies connectivity listeners. The toggle itself does not call an update check.
- `src/sw.ts:517` — the worker's `message` listener stores `manualOffline = false`. `src/sw.ts:320-328` — the next install no longer throws `Manual Offline Mode: precache install deferred`; it clears the helper marker (`clearOfflineHelperDownloaded`, `:294`) and precaches build B's 123 entries.
- `src/storage/pwaUpdateManager.ts:687-696` — the focus/visibility handler is the one that calls `checkForPwaUpdateNow()` (`:578`) once effective online is true. That fetch asks for uncached `version.json` + `status.json` and calls `waitingRegistration.update()` (`:622`), which starts the new worker install at +281 ms; the `statechange` → `installed` path sets `updateAvailable` (`:800`), auto-apply sends `SKIP_WAITING` (`:938`), `controllerchange` (`attachControllerChangeReloadGuard`) calls `hardReload` and reloads to the current URL with `?fresh=` (the URL was `/settings/`).
- `src/App.tsx:997` — the helper notice `A newer offline helper was downloaded.`; `src/App.tsx:809` — the header wordmark that changed in build B.

### Limits

- One browser engine (headless Chromium 159), one geometry (390 × 844), loopback HTTP origin. No real phone, installed Android/iOS PWA, Firefox, Safari or real deploy.
- One run of the follow-up. Build B is a scratch marker build, not a release.
- The update followed the rig's first focus/visibility ping at +258 ms after the toggle click; the click alone did not reload the page within 250 ms. This is the same focus/visibility rig as the earlier job.
- The tab was on `/settings/` at toggle time, so the self-reload landed on `/settings/?fresh=1798189910031.9001` and the address cleaned to `/settings/`. The Home route title marker (`All Species (second build)`) was therefore not exercised in this run; the title on `/settings/` was `Settings — The Free Pedigree Project` on both builds. The visible build B mark was the header wordmark `The Free Pedigree Project (second build)` and the `(second build)` body text.
- No screenshots or JSON logs are committed for this look job; scratch files lived under `/tmp/shape44/` and were removed after landing.

### Checks and landing

- Docs only: this follow-up section, one index row in `docs/README.md`, one index row in `docs/agent/README.md`, one updated line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No app code, test, gate, cap, ceiling, prompt, boot lock, `AGENTS.md`, deploy file or other repo changed. No test was added.
- `npm run verify:gates -- --skip-build` — run on the final docs-only tree before landing.
- Scratch files under `/tmp/shape44/` removed after landing; local server and browser were stopped.
