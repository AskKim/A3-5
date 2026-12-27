SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# OFFLINE-FAVICON-1 / OFFLINE-SW-BROWSER-UPDATE-1 — two requests reach the origin on reload with Manual Offline Mode on

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, base `origin/main` `2622ac3da`
**Build walked:** production keeper build, entry `assets/index-D0yBAIcQ.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-26T23:58:10.132Z`, `commit` `6692b5ce`, `dev: false`, base `/`, 120 precache entries.
**Device and screen:** Cloud preview browser, Chrome/158 UA, viewport 390 × 844, fresh profile, one tab, same-origin static server on port 3006 with `Cache-Control: no-store`.
**Switch on:** at `2026-12-26T23:59:35.217Z` on Developer → Runtime & Sync → Connectivity Governor & Clock Causality; `localStorage["pedigree_manual_offline_v1"] = "true"`, `Status: Manual App Offline Mode`, header pill `Manual Offline — network held, work saved here`, service worker active and controlling, `navigator.onLine = true`.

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

## Defects

- **`OFFLINE-FAVICON-1` — `GET /favicon.ico` reaches the origin on reload while Manual Offline Mode is on.** Started by the browser fetching the shortcut icon linked in `index.html`; the file is not precached and the service worker does not answer it offline. It repeats on every reload because the server sends `Cache-Control: no-store`.
- **`OFFLINE-SW-BROWSER-UPDATE-1` — `GET /sw.js` reaches the origin on reload while Manual Offline Mode is on.** Started by the browser's service-worker update check for an existing registration on navigation/reload; this confirms the defect named in the 2026-12-20 source walk on the current production build. The app's own update checks are held; the browser-owned worker check is not.

**Next job:** precache or worker-answer `/favicon.ico` under the switch, and either decide how to hold the browser-owned `/sw.js` update check or state that the switch does not cover browser service-worker checks.

## Checks run

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. No app code, copy, gate, ceiling, budget, dependency, deploy file, prompt or protected file changed.
