SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# OFFLINE-FAVICON-1 fixed; OFFLINE-SW-BROWSER-UPDATE-1 known limit — requests on reload with Manual Offline Mode on

## PART 1 — FOR HUMANS

With Manual Offline Mode on, a reload made no app network requests except the browser's own check for a new service worker. The favicon request is fixed by precaching it; the browser's service-worker check remains a known limit.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, original walk base `origin/main` `2622ac3da`, fix re-walk base `origin/main` `7a4d5685b`
**Build walked:** production keeper build, entry `assets/index-D0yBAIcQ.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-26T23:58:10.132Z`, `commit` `6692b5ce`, `dev: false`, base `/`, 120 precache entries.
**Device and screen:** Cloud preview browser, Chrome/158 UA, viewport 390 × 844, fresh profile, one tab, same-origin static server on port 3006 with `Cache-Control: no-store`.
**Switch on:** at `2026-12-26T23:59:35.217Z` on Developer → Runtime & Sync → Connectivity Governor & Clock Causality; `localStorage["pedigree_manual_offline_v1"] = "true"`, `Status: Manual App Offline Mode`, header pill `Manual Offline — network held, work saved here`, service worker active and controlling, `navigator.onLine = true`.

## Fix and re-walk (current build)

**Change:** `favicon.ico` is no longer in the Workbox `globIgnores` list in `vite.config.ts`. The existing `/favicon.ico` that `index.html` links as the shortcut icon is now in the service-worker precache, so the worker answers the browser's tab-icon request from its cache. No new icon, no design change, no other icon added; the two PNG favicons and the Safari mask icon stay out.

**Build walked:** production keeper build, entry `assets/index-CIOVXElA.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T00:18:53.301Z`, `commit` `7a4d5685`, `dev: false`, base `/`, 121 precache entries, 4651.56 KiB. The precache lists `favicon.ico` with revision `1e22637d64ad5cd74d9f3e9260fec5ee`. Viewport 390 × 844, fresh profile, Manual Offline Mode ON (`pedigree_manual_offline_v1 = "true"`, offline marker `1`, header pill `Manual Offline — work saved here`), service worker active and controlling.

**Walk rows:** local static server on port 3006 with a JSON request log; `/sw.js` served with `Cache-Control: public, max-age=3600`, other files `no-store`.

- After switch-on the log held at line 210 across 17 s of quiet. Two earlier reloads during setup showed the same `/sw.js` line (211 at `00:22:36.778Z`, 212 at `00:23:29.354Z`), so the clean pair below starts at line 212.
- Reload 1 at Home at `00:24:17.250Z`: server log lines 212 → 213. The one new line is `00:24:19.509Z` — `GET /sw.js` `200`, `sec-fetch-dest: serviceworker`, referer `/sw.js`. No `/favicon.ico` line.
- Reload 2 at Home at `00:24:38.358Z`: server log lines 213 → 214. The one new line is `00:24:40.801Z` — `GET /sw.js` `200`, `sec-fetch-dest: serviceworker`, referer `/sw.js`. No `/favicon.ico` line.
- On both reloads the page made 36 requests, all answered from the service worker (`fromServiceWorker: true`), with 0 non-worker requests. CDP showed the browser's `/favicon.ico` request answered from the worker: `200`, `fromServiceWorker: true`, `fromDiskCache: true`. The shortcut icon link is still `/favicon.ico`, and the precache copy is `200` `image/x-icon`, 2786 B.

**The server log did not stay flat:** it grew by one line on each reload because the browser still asks the server for `/sw.js`. The `/favicon.ico` request no longer reaches the server, so the `OFFLINE-FAVICON-1` goal is met. The `/sw.js` line is the known limit below, left as instructed.

**Known limit — `OFFLINE-SW-BROWSER-UPDATE-1`:** The browser checks for a new service worker when the page reloads. It fetches `/sw.js` from the server itself. The app cannot stop that check while the worker is registered, so `/sw.js` can still reach the network on reload with Manual Offline Mode on. This is not fixed; it is the known limit of the offline switch.

## Original walk (before the fix)

## What happens

All visited keeper screens and controls kept the network quiet with the switch on. Visiting each screen made 0 origin requests. The server log stayed at line 281 from switch-on until the first reload. The browser network log showed same-origin chunk and font requests, and the response log showed `fromServiceWorker(): true` for them, so the service worker served them from its precache.

Screens and controls walked with the switch on:

- Home `/` (left idle 16.5 s past the 15-second update timer: 0 requests, no notice, entry stayed build A).
- Dashboard `/dashboard/`.
- Herd `/herd/`; Add Rabbit sample-data prompt and Add Animal modal; Edit modal for Cinnamon Hollow Ember; animal page for Cinnamon Hollow Ember (Animal Photos 0); animal page for Copper Creek Ruby Rose (Animal Photos 1, the sample photo rendered as a data URL).
- Breeding `/breeding/`; Tasks `/tasks/`; Bench `/bench/`; Memo Pad `/memo/`; Pedigree `/pedigree/`.
- Settings `/settings/`: all six sections — Farm & Breeder Identity, Species & Pedigree Standards, Appearance & Custom Color Studio, Calendar Integration & Task Alarms, Device Storage, Photos & Memory, Backup, Install & Shortcuts — and the About dialog.
- Import/Export `/import-export/`: All Sections, `01 · System Backup`, `02 · Imports`, `03 · Exporters`.
- Developer `/settings/` (title `Development — The Free Pedigree Project`): Storage & OPFS, Runtime & Sync, Logs & Support, Maintenance & Resets; `Check Release Manifest Now` showed `Skipped update check because device is offline.` and `Last Manifest Check: Never checked`; focus/visibility dispatch made 0 requests.
- `shows` and `journal` are hidden in this production keeper build (`MODULE_STATUS` hidden; no `/shows/` or `/journal/` route in `dist/`), so those screens are not present to walk. Photos and Storage are not top-level keeper routes; their screens sit in the Settings section above, the animal photo section and Developer's Storage & OPFS tab.

A manual reload at `/` at `00:08:58.611Z` made 39 browser requests, all answered from the service worker (`fromServiceWorker(): true`), and two of them reached the origin (server log lines 282–283):

- `00:08:59.214Z` — `GET /favicon.ico` `200`, `sec-fetch-dest: image`, `sec-fetch-mode: no-cors`, referer `/`. The browser fetched the shortcut icon declared in `index.html` (`<link rel="shortcut icon" href="/favicon.ico" />`). `favicon.ico` is not in the precache and the worker has no cache or offline gate for it.
- `00:09:00.912Z` — `GET /sw.js` `200`, `sec-fetch-dest: serviceworker`, `sec-fetch-mode: same-origin`, referer `/sw.js`. The browser's service-worker update check fetched the script for the existing registration. The app defers its own `startServiceWorker()` on an offline boot, but the browser still runs that update check.

A second reload at `/` at `00:11:18.977Z` repeated both requests: `GET /favicon.ico` at `00:11:19.499Z` and `GET /sw.js` at `00:11:21.128Z` (server log lines 284–285). No `/build.json`, `/version.json`, `/status.json`, navigation document or other origin request appeared in either reload.

## Defects (original walk)

- **`OFFLINE-FAVICON-1` — `GET /favicon.ico` reaches the origin on reload while Manual Offline Mode is on. Fixed.** Started by the browser fetching the shortcut icon linked in `index.html`; the file was not precached and the service worker did not answer it offline. It repeated on every reload because the server sends `Cache-Control: no-store`. Now precached and answered by the worker; the re-walk above saw no `/favicon.ico` request.
- **`OFFLINE-SW-BROWSER-UPDATE-1` — `GET /sw.js` reaches the origin on reload while Manual Offline Mode is on.** Started by the browser's service-worker update check for an existing registration on navigation/reload; this confirms the defect named in the 2026-12-20 source walk on the current production build. The app's own update checks are held; the browser-owned worker check is not.

**Status after fix:** `OFFLINE-FAVICON-1` is fixed by precaching the existing `/favicon.ico`. `OFFLINE-SW-BROWSER-UPDATE-1` remains a known limit: the browser owns the service-worker update check and the app cannot stop it while the worker is registered. The switch does not cover that browser check.

## Checks run

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. No app code, copy, gate, ceiling, budget, dependency, deploy file, prompt or protected file changed.
