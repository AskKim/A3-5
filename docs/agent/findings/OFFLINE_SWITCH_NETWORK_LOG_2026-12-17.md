SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Manual App Offline Mode on: what still reached the network — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 45 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *With the switch on, nothing reaches the network. Done when each thing that still does is a defect with its request named.*

**The short answer — the done condition is MET. Four real outbound requests left the app while Manual App Offline Mode was on, and each one is recorded below with a defect ID. Three are defects (all addressed: two fixed and one app-gated with the browser's own check named as the limit); `OFFLINE-NET-4` is a deliberate user-clicked outside link and was checked on 2026-12-17 and recorded as not a fault. Everything else the browser network log showed after the switch was on was answered by the service worker from its local cache and never reached the origin server.**

I built a fresh production keeper build from `origin/main` `771a47a1aecea263c99926a0b4e3202974df1f4e` at base `/` and walked the main keeper paths in the cloud browser at 1280 × 900, with a spot pass at 390 × 844. Before the switch I loaded the sample Rabbit workspace once online so the service worker (`sw.js`, 128 precached entries / 4407.78 KiB) controlled the page. I then turned Manual App Offline Mode on in Settings → Developer → Runtime & Sync and left the browser online (`navigator.onLine` stayed `true`), so any request that escaped the switch could reach the server. I read the browser network log after each step and compared it with the local static server's access log and the service worker cache contents.

### Build stamp beside the walk

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `771a47a1aecea263c99926a0b4e3202974df1f4e` |
| Build | production keeper build, `dev: false`, base `/` |
| Entry | `assets/index-Dmf87Eoh.js`, 378,402 B, sha256 `1275c850fa5dba61cb04bfd2e4685cf91d0b6da2277554b902f6daed0895c342` |
| `build.json` | `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-17T14:19:51.127Z`, `commit: 771a47a1` |
| Service worker | `sw.js` controlling; workbox precache 128 entries / 4407.78 KiB; `on-demand-chunks` 1 entry (`DevelopmentRouteView-CiRfAvSg.js`) |
| Browser | cloud Chrome 158 (Windows), primary 1280 × 900, spot pass 390 × 844 |
| Workspace | sample Rabbit, 293 animals / 327 records / 1 photo before the walk; `Job 45 Offline Log` (No ID) added during the walk (294 animals at export) |

### What the log found

With the switch on, these four requests reached the network:

| Defect ID | Exact request | Screen and action | Could a keeper hit it? | Service worker or cache explanation |
| --- | --- | --- | --- | --- |
| `OFFLINE-NET-1` — **Fixed in `e062ac391`** | `GET /settings/` — origin HTTP 200 at 2026-12-17 14:28:49 UTC | Full page open / reload to `/settings/` while the switch was on and the browser was online | **Yes.** Any page open or reload can ask the origin for the page first. In this walk `/settings/` hit the origin; the reload of `/` was answered from cache and did not appear in the origin log. | Service worker navigation was network-first: `respondToNavigation` in `src/sw.ts` called `fetch(request)` to the origin before using the cached shell. **Outcome (2026-12-17):** the page now sends `{ type: 'OFFLINE', on }` to the controlling worker at boot and on every toggle (`src/storage/storageProtection.ts`), and the worker (`src/sw.ts`) keeps the switch in memory plus its own small cache so a restarted worker still knows. While the switch is on, `respondToNavigation` serves the cached shell without `fetch(request)`; when the switch is off it stays network-first. Red-first tests in `src/__tests__/serviceWorker.test.ts` and `src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts` failed before the change and pass after it; a production keeper build in the cloud browser showed no origin `GET /settings/` while the switch was on and a normal origin `GET /settings/` when off. State page: [`docs/agent/state/fix-offline-net-1-2026-12-17.md`](../state/fix-offline-net-1-2026-12-17.md). Disclosed in the switch notice: *"Every page open asks the app's server for a newer page before it uses the copy on this phone."* |
| `OFFLINE-NET-2` — **Fixed in `db9aaacf7`** | `GET /build.json` — origin HTTP 200 at 2026-12-17 14:28:51 UTC (Settings route) and 14:33:41 UTC (first screen Home) | First route render after a page open, with no keeper action: the Settings route and the Home first screen each made it | **Yes.** Open or reload the app while the switch is on and `navigator.onLine` is true. | Direct page fetch, not a cache fetch: `detectStaleShell()` in `src/utils/staleShell.ts` fetched `build.json` with `cache: 'no-store'` and had no manual-offline check. The service worker's `/build.json` handler passes it to the origin with `cache: 'no-store'`. **Not named in the switch's five-path notice** — this was the hidden extra outbound call. **Fix (`491896798`, trimmed for boot budget in `db9aaacf7`):** `loadWithSingleRetry()` in `src/utils/lazyRoute.tsx` checks the `isOnline` callback wired to `getEffectiveOnlineStatus()` through `configureLazyRouteDefaults` in `src/app/pedigreeAppWiring.ts`; while Manual Offline Mode is on, route open skips `detectStaleShell()`, returns `unknown` without memoising, and makes no `/build.json` request. |
| `OFFLINE-NET-3` — **App call gated; browser check remains** | `GET /sw.js` — origin HTTP 304 at 2026-12-17 14:28:52 UTC, 14:30:50 UTC and 14:33:43 UTC | Browser service-worker update check on page open/reload and in the background while the app stayed open (14:30:50 had no page load) | **Yes.** The browser checks for an updated service worker when the app is loaded and periodically while it stays open. | Two callers made this request: the page's own `registerSW` boot registration (which makes the browser fetch `/sw.js`) and `checkForPwaUpdateNow()`'s `registration.update()`, plus the browser's own update check. **Outcome (2026-12-17):** both app calls are now gated through the existing `getEffectiveOnlineStatus()` in `src/storage/pwaUpdateManager.ts`; while the switch is on the page calls neither `register` nor `update`, and a boot with the switch on defers registration until the switch turns off. A browser check found 0 app calls and one residual `GET /sw.js` from the browser's own update-on-navigation check, which page code cannot stop without unregistering the worker. Tests: `src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts`. State page: [`docs/agent/state/fix-offline-net-3-2026-12-17.md`](../state/fix-offline-net-3-2026-12-17.md). Disclosed in the switch notice: *"The app's offline helper (the service worker) can update itself in the background."* |
| `OFFLINE-NET-4` — **Not a fault (checked 2026-12-17)** | `GET https://github.com/AskKim/Pedigree/releases` — external page navigation, opened in a new tab with `window.open(..., '_blank', 'noopener,noreferrer')` | Settings → About dialog → `Project releases and app updates` button | **Yes, by deliberate click.** The cloud browser's active page became GitHub Releases (`Releases · AskKim/Pedigree · GitHub`). | Not an app cache or service worker fetch: `handleOpenReleases` in `src/components/AboutModal.tsx` (lines 56-60) opens `RELEASES_URL` (line 33) through the platform bridge or `window.open`, and only from the button `onClick` (line 242). No app `fetch` targets the releases page or GitHub API; the About dialog made 0 requests on open (walk step 7). Disclosed in the switch notice: *"Outside links, sign-in pages, and shares sent to the app."* Not a request the app should hold while the switch is on; behaviour unchanged. |

The switch notice names five paths that can still use the network. This walk observed three of them (`OFFLINE-NET-1`, `OFFLINE-NET-3`, `OFFLINE-NET-4`), saw no request for the OCR engine path (the scanner is not reachable in this keeper build), and did not re-observe the worker's first-install download because the worker was already installed and precached before the switch was turned on. It also found one call the notice does not name: `OFFLINE-NET-2`, the stale-shell `GET /build.json` check.

No app action requested a network resource. On every keeper screen and action below, the requests in the browser network log were same-origin asset requests answered from the service worker cache (`response.fromServiceWorker()` was `true` and the URL was in the 128-entry workbox precache or the one-entry `on-demand-chunks` cache); the origin server log recorded none of them.

### Browser network log by path, with the switch on

Times are UTC. "0" means the browser log and origin log showed no request for that step.

| # | Screen and action | Browser network log | Origin hit? | Explanation |
| --- | --- | --- | --- | --- |
| 0 | Settings → Developer → Runtime & Sync → click `Enable Manual Offline Mode` | 0 | No | Local toggle only. Status showed `Manual App Offline Mode`; body text `Manual App Offline Mode active — network actions held locally.`; header pill `Manual Offline — work saved here` at 1280 (at 390: `Manual Offline — network held, work saved here.`). `localStorage['pedigree_manual_offline_v1']` became `'true'`. |
| 1 | First screen → in-app link `All Species` (Home) | 0 | No | Already-loaded screen. |
| 2 | Header nav `Herd` → herd list | 12 same-origin scripts: `/assets/herdSelectors-DqFmkQ0v.js`, `/assets/pairingLabel-CO41c7Rb.js`, `/assets/useSpeciesReset-DX1EX5N0.js`, `/assets/photoHydration-DtIRisGf.js`, `/assets/_hidden-screen_ColorGeneticsNotice-IJ91WX_n.js`, `/assets/_hidden-screen_ColoredGenotypeDisplay_AlleleProvenanceLegend-CGPIx11z.js`, `/assets/bodyConditionScale-BSm7oT26.js`, `/assets/useVirtualWindow-CEN47rAJ.js`, `/assets/shareablePedigreeCard-123EOypc.js`, `/assets/alternativeCertificates-Dh3Dfgml.js`, `/assets/PrintPreviewModal-_c1gGsLc.js`, `/assets/HerdScreen-D4wKoKQa.js` | No | All 12 `fromServiceWorker: true`, all in workbox precache, none in origin log. |
| 3 | Open animal `Copper Creek Firestorm` (detail) | 0 | No | Already-loaded screen. |
| 4 | Add an animal: `Add Rabbit` → sample-data dialog → `Keep both` → `Add Rabbit Record` form; then `Save Rabbit` as `Job 45 Offline Log` | Form open: 2 same-origin scripts `/assets/comboboxNav-f7jWK_Wj.js`, `/assets/AnimalEditorModal-3iHmxbNq.js`, plus one `data:image/svg+xml;base64,...` (data URL, not a network request). Save: 0. | No | Both scripts `fromServiceWorker: true`, in workbox precache. Toast after save: `Job 45 Offline Log (No ID) saved.` Active animals 11 → 12 (`Active (12)`), header count 294. |
| 5 | Open Import / Export Hub, then click `Timestamped Full Backup (.JSON)` | Hub open: 6 same-origin scripts `/assets/ConfirmDeletePrompt-D1Dn3bsv.js`, `/assets/conflictResolver-BuPu4zgy.js`, `/assets/registry-wt7avzni.js`, `/assets/backupSentences-CqLUy0Lf.js`, `/assets/ImportExportHubScreen-DpZaYx3A.js`, `/assets/ColdStoreModal-B8WW3OsZ.js`. Backup click: 0. | No | All six scripts `fromServiceWorker: true`, in workbox precache. Notice: `Saved pedigree-full-backup-2026-12-17-092626.json to your browser's Downloads folder (294 animals, 1 embedded photos).` Status: `Protected & Current` / `Last: Dec 17, 2026, 9:26 AM (.JSON)`. |
| 6 | Print: from herd row `Copper Creek Firestorm` open `.HTM / PDF`, then click `Save PDF` | Preview open: 0. `Save PDF`: `/assets/pedigreePdfActions-Db2o7NAW.js`. | No | Script `fromServiceWorker: true`, in workbox precache. Preview title: `Formal Pedigree (.HTM / PDF) — Copper Creek Firestorm`. No notice shown after `Save PDF`. |
| 7 | Header nav `Settings`; open `About` quick launcher; click `Project releases and app updates`; then reload the app back at `/settings/` | Settings open: 0. About dialog: 0. Releases click: document navigation to `https://github.com/AskKim/Pedigree/releases`. | **Yes — external origin** | `OFFLINE-NET-4` (see defect table). The active page became GitHub Releases (`Releases · AskKim/Pedigree · GitHub`). |
| 8 | Reopen/reload `/settings/` while the switch was on | Browser document request served by service worker; origin log shows `GET /settings/ 200` at 14:28:49, `GET /build.json 200` at 14:28:51, `GET /sw.js 304` at 14:28:52 | **Yes** | `OFFLINE-NET-1`, `OFFLINE-NET-2`, `OFFLINE-NET-3`. The reload succeeded with the switch still on; the header pill stayed `Manual Offline — work saved here`. |
| 9 | Settings → Developer → `Logs & Support` tab; expand `Diagnostic & Crash Logs · Support Bundle`; click `Download Bug Report + Data (.ZIP)` | Developer open: 4 same-origin scripts `/assets/DevelopmentRouteView-CiRfAvSg.js`, `/assets/supportBundle-DbiXU2Ei.js`, `/assets/backupArchive-B-nuYXhv.js`, `/assets/backgroundFreezeCoordinator-BRig1Y7C.js`. Logs tab: 0. Bundle expand: 0. Download click: `/assets/archiveAndImport.worker-Bum_LtNn.js`. | No | All four scripts `fromServiceWorker: true`; `DevelopmentRouteView-CiRfAvSg.js` was the single entry in `on-demand-chunks`, the other three were in workbox precache. Worker script `fromServiceWorker: true`, in precache. Notice: `Downloaded pedigree-support-bundle-with-data-2026-12-17-093049.zip (173.0 KB — 12 logs, 294 animals).` A separate `GET /sw.js 304` at 14:30:50 hit the origin during this period without a page load. |
| 10 | Home → `Do Tasks`; then `Open Chores`; then `Add a chore` | Dashboard: 9 same-origin scripts for `SpeciesDashboardScreen`, `useSpeciesReset-DX1EX5N0`, `PrintPreviewModal-_c1gGsLc`, `_hidden-screen_ColorGeneticsNotice-IJ91WX_n`, `clientCrm`, `feedInventory`, `NewTaskForm`, `pairingLabel-CO41c7Rb` and `SpeciesMigrationModal` (the listed screen chunks were recorded by module name, not full hash; all 9 were `sw:true`). Tasks (`/tasks/`, `Tasks — Rabbit`, `5 open · 2 done`): `/assets/TasksScreen-DeirxGOj.js`. `Add a chore`: 0. | No | Every request `fromServiceWorker: true`, in workbox precache. `Do Tasks` opens the Species Hub dashboard, not Tasks; `Open Chores` opens `/tasks/`. |
| 11 | Header nav `Breeding` (`/breeding/`, `Rabbit Pairing & Breeding Notes`) | 6 same-origin scripts: `/assets/BreedingScreen-G3SISnDG.js`, `/assets/alternativeCertificates-Dh3Dfgml.js`, `/assets/weatherForecast-VDHM6fiK.js`, `/assets/ConfirmDeletePrompt-D1Dn3bsv.js`, `/assets/comboboxNav-f7jWK_Wj.js`, `/assets/useVirtualWindow-CEN47rAJ.js`. | No | All six `fromServiceWorker: true`, in workbox precache. The weather module loaded, but no weather control/request was observed. |
| 12 | Header nav `Settings`, click `Open All (6 closed)` | 0 | No | Settings chunks were already loaded in this page session; expanding all sections made no request. (In the 390 × 844 pass after a fresh load, opening Settings logged 4 precached scripts, all `fromServiceWorker: true`.) |
| 13 | Page open `/` (first screen) while the switch was on | 46 same-origin requests (listed below), all `status: 200` and `fromServiceWorker: true` | **Yes** through `build.json` only | `OFFLINE-NET-2`: origin log shows `GET /build.json 200` at 14:33:41. `OFFLINE-NET-3`: origin log shows `GET /sw.js 304` at 14:33:43. No `GET /` or asset request appeared in the origin log for this reload; the service worker cache served them. |

### Requests in the first-screen reload log (step 13)

All 46 were same-origin and reported `fromServiceWorker: true`. Only `/build.json` reached the origin.

```
/
/fonts/plus-jakarta-sans-latin.woff2
/fonts/fraunces-latin.woff2
/fonts/jetbrains-mono-latin.woff2
/boot/first-paint.css
/assets/index-Dmf87Eoh.js
/assets/rolldown-runtime-CGguqr29.js
/assets/es2018Shims-D4OFYLgU.js
/assets/vendor-react--9Vuc-3P.js
/assets/offThreadWorkerClient-BKEET4qn.js
/assets/vendor-icons-1LFSyBmy.js
/assets/vendor-zip-aIVjFDRH.js
/assets/sanitization-DLUsKBJn.js
/assets/inputSanitization-CBZvhVto.js
/assets/ledgerAndModules-BGBYryUx.js
/assets/speciesMemo-BmncSFa8.js
/assets/domain-foundations-Cj9XRLPt.js
/assets/crypto-B0JuERO_.js
/assets/encryptedExport-BEV5rxXg.js
/assets/deviceCapabilityProfile-C1S-mVm6.js
/assets/deviceCapabilityDetector-DaUpG6Nm.js
/assets/storageProtection-4C2pnVhg.js
/assets/webFileActions-D5bHcJq0.js
/assets/storage-sync-BjlH1oGu.js
/assets/woolFiber-36f-ma7D.js
/assets/herdRecords-BAXW1lj8.js
/assets/showResults-sbJS_VOu.js
/assets/storage-sqlite-j7HKpoj1.js
/assets/pedigreeAppWiring-BQ4ZS0pR.js
/assets/calendarExport-Dmic-z-r.js
/assets/index-DOY1BsnF.css
/boot/guard.js
/manifest.webmanifest
/assets/workbox-window.prod.es5-zd_v-k4h.js
/assets/speciesMigration-DW8YoISu.js
/pedigree-192x192.png
/assets/vendor-sql-B6sWaSW1.js
/assets/sql-wasm-Bu87Kycj.wasm
/assets/sample-tools-B8gpTC0F.js
/assets/geneticsEngine-BgWyywvh.js
/build.json
/assets/HomeSpeciesScreen-PPLK7BRe.js
/assets/alerts-dJbSRZ4A.js
/assets/SampleDataNotice-hl3jE8cy.js
/assets/SampleDataNudges-fg9b-nV8.js
/assets/DeviceCapabilityCard-CT0IVW0F.js
```

### Origin server log after the switch was turned on

These are the only hits in the local static server's access log after `14:22:16` (switch-on time), plus the external GitHub navigation which did not touch the local server:

```
[17/Dec/2026 14:28:49] "GET /settings/ HTTP/1.1" 200
[17/Dec/2026 14:28:51] "GET /build.json HTTP/1.1" 200
[17/Dec/2026 14:28:52] "GET /sw.js HTTP/1.1" 304
[17/Dec/2026 14:30:50] "GET /sw.js HTTP/1.1" 304
[17/Dec/2026 14:33:41] "GET /build.json HTTP/1.1" 200
[17/Dec/2026 14:33:43] "GET /sw.js HTTP/1.1" 304
external: GET https://github.com/AskKim/Pedigree/releases
```

Before the switch was on, the origin log also showed `/status.json`, `/version.json`, `/build.json` and `/sw.js` update checks at 14:21:52–14:21:53 and the Development route chunk at 14:22:16. None of `/status.json` or `/version.json` hit the origin after the switch was on.

### 390 × 844 spot pass

After the 1280 × 900 walk I set the viewport to 390 × 844 and walked the Herd, Breeding, Tasks (through Dashboard → `Open Chores`), Settings, Developer and Logs & Support screens while the switch stayed on. Every observed request in that pass was a same-origin script answered by the service worker (`fromServiceWorker: true`, all in the workbox precache); Logs & Support made 0 requests; the origin log showed no new hits during this pass.

### Limits

- This was one cloud Chrome 158 (Windows) session, one fresh sample Rabbit workspace, one added animal, at 1280 × 900 with a 390 × 844 spot pass. It is not a phone or installed PWA, and no real network was cut (`navigator.onLine` stayed `true`) so calls that escape the switch would be visible.
- The OCR engine path was not exercised: the paper/feed-tag scanner is not reachable in this keeper build (`scan/OCR/paper` text was absent from the Import / Export Hub and the OCR panel is hidden with the external importers).
- The worker's first-install download path was not re-observed after the switch was on because the service worker was already installed and precached before the toggle. The switch-on run did show its update check (`OFFLINE-NET-3`).
- Sign-in pages, sharing, weather requests, the native mail UI behind `Send Bug Report + Data (.ZIP)` (a `mailto` flow), and the native print dialog were not exercised. No weather request or control appeared on Breeding.
- The cloud preview tunnel's own artifacts (a Cloudflare analytics beacon blocked by CSP and a cold-load `manifest.webmanifest` 403) were not counted as app requests.
- No code was changed; this is a record only, as job 45 asks.

### Cleanup

Stopped the local static server on port 3004 and removed the temporary serve copy and logs under `/tmp/job45-*`. The working tree contains only the docs records for this job.

## PART 2 — FOR AI / DEVELOPERS

**Job:** idle-work job 45, "The network drop": *With the switch on, nothing reaches the network. Done when each thing that still does is a defect with its request named.* Record only; no app code, copy, tests, prompts, scorecard, deploy files, budgets, ceilings or `verify:*` thresholds changed.

**State page:** [`docs/agent/state/offline-switch-network-log-2026-12-17.md`](../state/offline-switch-network-log-2026-12-17.md).

**Build:** fresh `origin/main` `771a47a1aecea263c99926a0b4e3202974df1f4e`; fresh production keeper build; entry `assets/index-Dmf87Eoh.js`; commit `771a47a1`; `builtAt 2026-12-17T14:19:51.127Z`; `dev: false`; base `/`; 128 precached entries / 4407.78 KiB; served from `dist/` on port 3004 behind the cloud preview tunnel.

**Method:** Playwright browser tools against the cloud Chrome 158 tab; request/response listeners inside each step capture the browser log and `response.fromServiceWorker()`; the python `http.server` access log on the same `dist/` is the origin truth; Workbox cache keys (`workbox-precache-v2-https://<preview-host>/`, `on-demand-chunks`, `pedigree-share-inbox`) were read through `caches.keys()`/`cache.keys()`. The switch was turned on in the UI, not by writing storage: `localStorage['pedigree_manual_offline_v1'] = 'true'`, `navigator.onLine === true`.

**Defects recorded (no fixes applied):**

| ID | Request | Screen / action | Keeper reachable | Root cause |
| --- | --- | --- | --- | --- |
| `OFFLINE-NET-1` — **Fixed in `e062ac391`** | `GET /settings/` (origin 200, 14:28:49 UTC) | Reload/open app page with switch on | Yes | `src/sw.ts` `respondToNavigation` did network-first `fetch(request)` before cached shell fallback. **Fix (`e062ac391`):** `setManualOfflineMode()` and module boot in `src/storage/storageProtection.ts` send `{ type: 'OFFLINE', on }` to the controlling worker; `src/sw.ts` remembers the flag in memory and in the `pedigree-manual-offline` cache, and `respondToNavigation` serves the cached shell without `fetch` while the flag is on, keeping network-first when off. Red-first tests: `src/__tests__/serviceWorker.test.ts` and `src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts`. |
| `OFFLINE-NET-2` — **Fixed in `db9aaacf7`** | `GET /build.json` (origin 200, 14:28:51 and 14:33:41 UTC) | First route render after page load (Settings, Home) with switch on; no user action | Yes | `src/utils/staleShell.ts` `detectStaleShell()` fetched `shellManifestUrl()` (`/build.json`) with `cache: 'no-store'` and had no `getEffectiveOnlineStatus()`/manual-offline gate; `src/sw.ts` `/build.json` handler forwards to origin with `cache: 'no-store'`. **Fix (`491896798`, trimmed for boot budget in `db9aaacf7`):** `loadWithSingleRetry()` in `src/utils/lazyRoute.tsx` checks the `isOnline` callback (`getEffectiveOnlineStatus`, wired in `src/app/pedigreeAppWiring.ts` through `configureLazyRouteDefaults`) before calling `detectStaleShell()`; while Manual Offline Mode is on it returns `unknown` without fetching or memoising. |
| `OFFLINE-NET-3` — **App call gated; browser check remains** | `GET /sw.js` (origin 304, 14:28:52, 14:30:50, 14:33:43 UTC) | Page open and background while app open | Yes | `initPwaUpdater()` in `src/storage/pwaUpdateManager.ts` called `registerSWImpl()` unconditionally at boot; `virtual:pwa-register` then calls `navigator.serviceWorker.register('./sw.js')`, and `checkForPwaUpdateNow()` calls `waitingRegistration.update()`. Both now pass through the existing `getEffectiveOnlineStatus()`; the boot registration is deferred while the switch is on and starts when `checkForPwaUpdateNow()` runs after the switch is off. The browser's own update-on-navigation check is outside the page and remains. |
| `OFFLINE-NET-4` — **Not a fault (checked 2026-12-17)** | `GET https://github.com/AskKim/Pedigree/releases` | Settings → About → `Project releases and app updates` | Yes, by deliberate click | `src/components/AboutModal.tsx` `handleOpenReleases` (lines 56-60) opens `RELEASES_URL` (line 33) via bridge `openExternalUrl` or `window.open(..., '_blank', 'noopener,noreferrer')` from the button `onClick` at line 242. No `fetch` targets the releases page or GitHub API; the About dialog made 0 requests on open in walk step 7; disclosed in the switch notice (outside links) at `src/components/development/RuntimeSyncWorkspace.tsx` line 188. Not a fault; no code change. |

**Five-path notice comparison:** the notice in `src/components/development/RuntimeSyncWorkspace.tsx` names (1) OCR engine first download, (2) page open asks server, (3) worker own files on first install, (4) worker background update, (5) outside links/sign-in/shares. Observed: (2) = `OFFLINE-NET-1`; (4) = `OFFLINE-NET-3`; (5) = `OFFLINE-NET-4`; (1) not reachable in this keeper build; (3) not triggered after switch-on because the worker was already installed. `OFFLINE-NET-2` is an extra outbound call not named in that notice.

**Cache proof:** every post-switch asset request in the browser log was `fromServiceWorker: true` and its path was present in the precache or `on-demand-chunks`; the only post-switch entries in `/tmp/job45-server.log` are the six lines above. The 46-request first-screen reload list is in PART 1.

**Not exercised / limits:** cloud Chrome 158 Windows; 1280 × 900 primary and 390 × 844 spot pass; no phone/PWA install or real offline toggle (the browser stayed online on purpose); OCR scanner hidden; worker first install already done; no sign-in, share, weather fetch, native mail or native print dialog; preview tunnel Cloudflare beacon and cold-load manifest 403 excluded.

**Fix after the walk — `OFFLINE-NET-2` (in `491896798`):** `detectStaleShell()` in `src/utils/staleShell.ts` now takes an `isOnline` check and returns `unknown` without fetching or memoising when it is false; `src/utils/lazyRoute.tsx` forwards the `isOnline` default from `loadWithSingleRetry`, and `src/app/pedigreeAppWiring.ts` wires the existing `getEffectiveOnlineStatus()` from `src/storage/storageProtection.ts`. The red-first tests are `does not fetch /build.json when the host says offline, and checks once online (OFFLINE-NET-2)` in `src/utils/__tests__/staleShell.test.ts` and `does not fetch /build.json while the switch is on, and checks once it is off`, `makes no /build.json fetch on route open while the switch is on`, and `still checks /build.json on route open when the switch is off` in `src/storage/__tests__/offlineNet2StaleShell.test.ts` (moved there from `src/utils/__tests__/lazyRouteStaleShell.test.tsx` in `e13ba6f5a` so `src/utils` stays free of storage imports for `verify:extraction`). The service worker was not changed; `OFFLINE-NET-1`, `OFFLINE-NET-3` and `OFFLINE-NET-4` remain recorded as found. State page: [`docs/agent/state/fix-offline-net-2-2026-12-17.md`](../state/fix-offline-net-2-2026-12-17.md).

**Fix after the walk — `OFFLINE-NET-3` (2026-12-17):** the page itself asked for the service-worker update check on every open. `initPwaUpdater()` now calls `startServiceWorker()` only when `getEffectiveOnlineStatus()` is true; with the switch on it keeps `registerSWImpl` as `deferredRegisterSW`, and `checkForPwaUpdateNow()` starts it once the switch is off and a check runs. The same module's compacted reload helper and local `fetchImpl` offset the 69 B the gate added, so the keeper boot closure is 1,242,104 B = 1213 KiB (8 B under the unchanged 1,242,112 B ceiling). The red-first tests are `does not register the worker on boot while the switch is on`, `registers the worker on boot when the switch is off`, and `registers and asks the worker to update when the switch turns off in the same session` in `src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts`; they failed before the gate (register called once with `immediate: true`) and pass 3/3 after it, with the five existing PWA update suites at 41/41. A production keeper build served from `dist/` in the cloud browser showed with the switch on: 0 `ServiceWorkerContainer.register` / `ServiceWorkerRegistration.update` calls in an init-script wrapper, while the origin log still showed one `GET /sw.js` 2.3 s after reload; with the switch off the wrapper logged `register` and `update` and the origin log showed two `GET /sw.js` checks, and a manual `registration.update()` fetched `/sw.js`. **Limit:** the browser's own update check of an installed worker (on navigation and in the background) still fetches `/sw.js` while the switch is on; page JavaScript cannot pause it without `registration.unregister()`, which would remove the offline cache and the update path the switch is meant to pause. State page: [`docs/agent/state/fix-offline-net-3-2026-12-17.md`](../state/fix-offline-net-3-2026-12-17.md).

**Outcome — `OFFLINE-NET-4` not a fault (2026-12-17):** checked the code; the request is a user-initiated outside link only. `src/components/AboutModal.tsx` defines `RELEASES_URL` at line 33, and `handleOpenReleases` (lines 56-60) calls `platformBridge.openExternalUrl?.(RELEASES_URL)` or `window.open(RELEASES_URL, '_blank', 'noopener,noreferrer')`. It runs only from the button `onClick={handleOpenReleases}` at line 242. The file makes no `fetch`, and no source file fetches the releases page or the GitHub API. The About dialog made 0 requests on open in walk step 7. The switch notice already names outside links: `src/components/development/RuntimeSyncWorkspace.tsx` line 188, *"Outside links, sign-in pages, and shares sent to the app."* The app should not hold a deliberate user-clicked link while the switch is on, so behaviour is unchanged and no code or test changed. The existing `aboutModal.render.test.tsx` still passes (11 tests). State page: [`docs/agent/state/offline-net-4-2026-12-17.md`](../state/offline-net-4-2026-12-17.md).

**Fix after the walk — `OFFLINE-NET-1` (2026-12-17, `e062ac391`):** the page now tells the controlling service worker the switch state at boot and on every toggle (`notifyServiceWorkerManualOffline()` in `src/storage/storageProtection.ts`, message `{ type: 'OFFLINE', on }`). `src/sw.ts` keeps the flag in memory and mirrors it in its own `pedigree-manual-offline` cache (outside the workbox/precache purge pattern), so a restarted worker still knows the switch. `respondToNavigation()` checks the flag: while it is on, the cached shell answers the navigation and `fetch(request)` is not called; when off, the existing network-first path is unchanged. The routing predicate, precache and update path are unchanged. Red-first tests: `serves the cached shell without the network while the switch is on`, `stays network-first when the switch is off` and `remembers the switch after the worker restarts` in `src/__tests__/serviceWorker.test.ts`, plus `posts the switch state to the worker when the keeper flips it` and `posts the stored switch state to the worker at page boot` in `src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts` — all failed before the change (network shell returned, fetch called, no postMessage) and pass after it. To pay for the added boot bytes without raising the budget, the duplicated storage-status readers in `src/storage/storageProtection.ts` now share `readStorageStatus()` with the same behaviour; the keeper boot closure is 1,241,556 B (556 B under the unchanged 1,242,112 B ceiling). On a production keeper build (`assets/index-bsKpDeU8.js`, base `/`, `dev: false`) in cloud Chrome 158 at the preview host: after one online load installed `sw.js` (128 precache entries) and controlled the page, turning Manual Offline Mode on in Settings → Developer → Runtime & Sync showed `Status: Manual App Offline Mode` and the `Manual Offline — work saved here` pill and reloaded `/settings/` with the document `fromServiceWorker: true` while the origin access log showed only `GET /sw.js 304` and no `GET /settings/`; with the switch off the same reload made a normal origin `GET /settings/ 304` (plus `version.json`, `status.json`, `build.json` and `sw.js`). Limits: the browser stayed online (`navigator.onLine` true), the test used one desktop-sized cloud browser and the `/settings/` reload, and a profile whose switch is on before any worker is installed has no worker/cache to serve the page, as recorded for `OFFLINE-NET-3`. State page: [`docs/agent/state/fix-offline-net-1-2026-12-17.md`](../state/fix-offline-net-1-2026-12-17.md).

**Outcome — all four findings from this walk are addressed (2026-12-17):** `OFFLINE-NET-1` is fixed in `e062ac391`; `OFFLINE-NET-2` is fixed in `db9aaacf7`; `OFFLINE-NET-3`'s app-initiated registration and update calls are gated with the browser's own check named as the limit; `OFFLINE-NET-4` is a considered user-clicked outside link and not a fault. No defect from this walk remains open. The original walk changed no code.
