SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# OFFLINE-SURFACE-1 — Offline surface: what works and what fails

**Status:** FIXED — commit `f2daf5330`, merged as `3872903b0` (2026-12-30).

## PART 1 — FOR HUMANS

Shape 14 walk on the keeper build. The app loaded once online, installed its service worker, then the browser was set offline and reloaded. Home opened fully from the service worker.

Most of the keeper surface works with no network: Herd, Tasks, Breeding, Import/Export backup export and restore, Settings, Developer, Add Rabbit and save, photo add from Add Rabbit, and task-list print preview. Reports is not in the keeper build; `/reports/` shows the normal “not switched on in this build” page.

Two keeper screens fail offline: **Species Hub** (`/dashboard/`) and **the animal profile** opened from Herd. Both show the app’s error screen instead of the screen because one lazy file, `HealthWatchUi-BvO2sykY.js`, is not stored for offline use. The error message explains itself and offers a retry, but the screens themselves do not open without a network. The saved records stay safe.

## PART 2 — FOR AI / DEVELOPERS

**Build:** keeper `npm run build` from `origin/main` `b4e402b21b07abec302bd5e25ba0ae988fceb258`. `dist/build.json`: entry `assets/index-ClSKwj3-.js` (sha256 prefix `7d34995efc01`), `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T06:33:22.380Z`, `commit` `b4e402b2`, `dev` false. Service worker active and controlling with 99 precache entries.

**Mode:** fresh persistent Chromium profile; keeper build served from `dist/`; Rabbit species; Clover (WB-1 Doe, one photo), Bramble (WB-3 Buck), one breeding (Clover × Bramble), 7 tasks (6 from the breeding plus `Feed Clover`). Online install finished, then `context.setOffline(true)` and reload. Offline additions: Daisy (WB-4 Doe), a Complete Backup `.ZIP`, a restore of that `.ZIP`, and Photo Test (WB-5 Doe, one photo).

### What works with no network

| Screen or action | Exact words seen | Verdict |
| --- | --- | --- |
| Online install and offline reload | Header pill `Offline Ready`; message `No connection. Everything you save stays on this device.`; button `Try again`. Reloaded `/` at 1280 x 900 as `My Workspace — All Species` using `assets/index-ClSKwj3-.js`. | PASS |
| Home (`/`) | `My Workspace — All Species`; species card `Rabbit`; `1 DUE / OVERDUE TASK`; task `Feed Clover`. | PASS |
| Herd (`/herd/`) | `Herd`; `Active (2)`; rows `Bramble` (`WB-3`) and `Clover` (`WB-1`); `2 animals`. | PASS |
| Add Rabbit and save (offline) | Dialog `Add Rabbit` and button `Save Rabbit`; result `Daisy (WB-4) saved on this device only. Not sent.` | PASS |
| Tasks (`/tasks/`) | `Tasks — Rabbit`; `7 open · 0 done.`; `Feed Clover`; six breeding tasks. | PASS |
| Breeding (`/breeding/`) | `Breeding Record`; `Rabbit Breeding & Kindling Ledger (1)`; `Clover × Bramble · Bred`; `Bred Dec 30, 2026 · Due Jan 30, 2027`. | PASS |
| Import/Export — export (`/import-export/`) | `Complete Backup (.ZIP)`; result `Saved pedigree-archive-2026-12-30-063711-gtnu.zip to your browser's Downloads folder (3 animals · 1 photo file · 9.2 KB).` Downloaded ZIP was 9,388 bytes. | PASS |
| Import/Export — restore (`/import-export/`) | Backup check: `My Workspace · Replace all data in this app`, `Animals 3 (3 active / 0 archived)`, `Breedings / Tasks 1 / 7`, `Confirm & Replace App Data`; after confirm: `Restored archive "p14-offline-backup.zip" — 3 animals (3 active, 0 archived) and 1 photo.` Header stayed `1 breeding`, `7 tasks`, `1 photo`. | PASS |
| Reports door (`/reports/`) | `This page is not here`; `Address /reports/. Reports is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.` Reports is a hidden module in the keeper build, not an offline failure. | PASS (hidden module) |
| Settings (`/settings/`) | `Settings`; `Settings overview.`; sections `Farm & Breeder Identity`, `Species & Pedigree Standards`, `Device Storage, Photos & Memory`, `Appearance & Custom Color Studio`, `Calendar Integration & Task Alarms`, `Backup, Install & Shortcuts`. | PASS |
| Developer (`/development/`) | `Development`; `Developer & Troubleshooting Console`; `Diagnostics, OPFS quota telemetry, connectivity/clock governors, browser capability, sync outbox and phrase-gated resets.`; `Storage Protection & Quota Pre-Flight`, `Runtime & Sync`, `Logs & Support`, `Maintenance & Resets`. | PASS |
| Photo add from Add Rabbit dialog (offline) | `Add photos (resized to 1280px for the app)`; `Staged 1 photo · 2.2 KB total (saved 54%)`; after save `Photo Test saved with 1 optimized photo(s) on this device only. Not sent.` | PASS |
| Print from Tasks (offline) | `Print task list` opened preview `Rabbit Tasks` with `Share HTML File`, `Save HTML File`, `Print`; pressing `Print` invoked `window.print()`. Native print dialog was not observed in headless Chromium. | PASS (preview and print call only) |

### What fails with no network

| # | Screen | Exact words | Message | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Species Hub (`/dashboard/`) | `Could not open Species Dashboard` / `This screen could not load because a file did not download, often after an update or while offline. Your saved records on this device stay safe.` / `Failed to fetch dynamically imported module: http://127.0.0.1:4173/assets/HealthWatchUi-BvO2sykY.js` / `Retry Screen` / `Back to Home` / `Reload App` | GOOD — says what happened, says records are safe, and names the next steps. | FAIL |
| 2 | Herd → one animal profile (Clover or Bramble) | `Could not open Herd Registry` / `This screen could not load because a file did not download, often after an update or while offline. Your saved records on this device stay safe.` / `Failed to fetch dynamically imported module: http://127.0.0.1:4173/assets/HealthWatchUi-BvO2sykY.js` / `Retry Screen` / `Back to Home` / `Reload App` | GOOD — says what happened, says records are safe, and names the next steps. | FAIL |

**Defect `OFFLINE-SURFACE-1`:** both screens fail offline because `HealthWatchUi-BvO2sykY.js` (10,285 B) is present in `dist/assets/` but is absent from the 99-entry `dist/sw.js` precache. `vite.config.ts:881-884` lists `assets/HealthWatchUi-*.js` in `globIgnores`. The chunk is a `React.lazy` dynamic import from `src/components/herd/animalProfile/AnimalProfileCare.tsx:18-21` (`WatchCloselyControl`) and `src/components/speciesDashboard/SpeciesDashboardHubView.tsx:54-57` (`HealthWatchCard`). With no network, that import rejects and the route error screen replaces the whole screen. The failing message is GOOD, but the offline surface itself is broken for viewing or editing an existing animal, adding a photo from that profile, and opening Species Hub.

**Not defects:** `net::ERR_INTERNET_DISCONNECTED` console entries during offline navigation are the expected network cut. The Reports page is the keeper build’s hidden-module page, not an offline failure. The animal-profile and dashboard failures were reproduced twice on the same offline profile.

**Fix landed:** `HealthWatchUi-*.js` stays in `globIgnores`; the Watch Closely control and Health Watch card now render behind a `Show Health Watch` press on the animal profile and Species Hub, so opening either screen offline never imports the chunk. Keeper precache stays 99 entries (4,669.87 KiB build; 4,672 KiB of 4,686 KiB in `verify:chunks`); dev preview stays 132 entries / 5,022 KiB of 5,022 KiB. Offline reload of `/dashboard/` showed `Species Hub` and an animal profile showed `Herd` / `Copper Creek Crimson Clover`, both with no route error screen. No test, budget, gate, prompt, workflow, deploy file or engine pin changed.
