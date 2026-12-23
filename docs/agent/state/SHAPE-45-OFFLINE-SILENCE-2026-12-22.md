# SHAPE-45-OFFLINE-SILENCE-1 — Manual Offline Mode walk (2026-12-22)

**State page for:** `SHAPE-45-OFFLINE-SILENCE-1` (idle shape 45).
**Kind:** look-and-measure. No app code, test, gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
**Base:** fresh `origin/main` `b06a01825` (branch `freebuff/a06f30044ba78b4bf94bd963`).
**Keeper build A:** base `/`, entry `assets/index-Dgmw5x5z.js`, `builtAt` `2026-12-22T18:13:15.788Z`, commit `b06a0182`, appVersion `0.1.0-alpha.4`, `dev:false`, precache 125 entries / 4638.65 KiB. The walk ran on commit `b06a0182` before merge `e6b474649`.
**Newer build B:** scratch marker build made in `$HOME/scratch/tree-b` without touching the repo. Only visible change: `src/hooks/workspaceStore/workspaceRoutes.ts` title `Settings (second build)`. Entry `assets/index-BVb60wVZ.js`, `builtAt` `2026-12-22T18:15:29.998Z`, `commit: unknown`, precache 125 entries / 4638.67 KiB.
**Browser:** headless Chromium 159 with a fresh persistent profile per width. Local static server on `127.0.0.1:3011` with an active-build switch (`a`/`b`) and a JSON request log.
**Screenshots:** `docs/agent/state/offline-silence-2026-12-22/` (36 files, 18 per width).

## PART 1 — FOR HUMANS

### Short answer

I turned Manual Offline Mode on in the keeper build and walked ordinary keeper work at 390 × 844 and 1280 × 900. Both widths gave the same result.

**No ordinary keeper step made a request to the server.** Toggle, idle, tab return, Home, Dashboard, Herd, one animal, weight save, name edit, Breeding, Pedigree, Import/Export hub, the JSON/ZIP/CSV exports, Settings, a tab return while a newer build was on the server, and a Herd move after that all made **0** server requests.

**83 requests still left after the switch went on. All 83 happened in one step:** a reload while the switch was on and a newer build was published. The browser's own check fetched `/sw.js` twice. The new service worker then installed in the background and downloaded the new build's `index.html` and 80 JS files (81 downloads). The keeper was not told.

### What the switch means

Manual Offline Mode tells the app to hold its own network checks. In the walk it did hold navigation, app update checks, weather, exports and saves. Saves stay local and say so:

- Weight toast: `Weight Check saved on this device only. Not sent.`
- Edit toast: `Silence Doe Edited (No ID) saved on this device only. Not sent.`

Switch status: `Manual App Offline Mode` with detail `Manual App Offline Mode active.`
Storage: `localStorage pedigree_manual_offline_v1 = "true"`.

The app shows the switch is on in two ways:

- At 390 × 844: a banner `Manual Offline — network held, work saved here.` (no header pill).
- At 1280 × 900: a header pill `Manual Offline — work saved here` (no banner).

After reload with the switch on, the banner/pill stayed, the entry stayed build A (`assets/index-Dgmw5x5z.js`), and the title stayed `Settings — The Free Pedigree Project` (not the second build).

### Does the app tell the keeper what can still leave?

The app gives a note in Settings → Developer → Runtime & Sync → Connectivity Governor. Exact words:

> Manual Offline Mode holds the app's own checks. These five can still use the network while it is on:
> - The first paper pedigree or feed-tag scan downloads the scan engine if this phone does not have it yet.
> - Every page open asks the app's server for a newer page before it uses the copy on this phone.
> - The app's offline helper (the service worker) downloads its own files when it first installs.
> - The app's offline helper (the service worker) can update itself in the background.
> - Outside links, sign-in pages, and shares sent to the app.
>
> Use airplane mode when nothing may leave the phone.

The note is out of date:

- Item 2 did not happen in the walk: reload and navigation made 0 `/settings/` or `/` document requests and no `/build.json`, `/version.json` or `/status.json`.
- Item 4 happened: the browser fetched `/sw.js` twice.
- Item 3 has the right idea but does not name the size: the waiting worker downloaded **81 files** (about the whole new build).
- Item 1: the scan screen is hidden in the keeper build (`ocr-parser` hidden, `public/ocr` pruned), so ordinary keeper work cannot reach it.
- Item 5 was not exercised: no outside link, sign-in page or share was opened.
- The note does not say the new build is downloaded to the phone in the background or that this is 81 file downloads. It also gives no update notice after that download.

### Defects found (named, not fixed)

1. **`OFFLINE-SW-BROWSER-UPDATE-1`** (already open; reconfirmed)
   - Request: `GET /sw.js` ×2 during the reload with the switch on.
   - Where: the browser's service-worker update algorithm for the existing registration, registered by `initPwaUpdater` in `src/storage/pwaUpdateManager.ts`; worker at `src/sw.ts`. No app hook cancels it.
   - When: page reload/navigation or the browser's own schedule.
   - Keeper sees: nothing. The failed or successful check is silent; no update banner appeared.
   - Log detail: both requests `dest=serviceworker sw=script referer=http://127.0.0.1:3011/sw.js`, 390 at `18:23:06.246Z` and `18:23:07.257Z`, 1280 at `18:27:02.136Z` and `18:27:03.141Z`.

2. **`OFFLINE-SW-PRECACHE-1`** (new)
   - Request: `GET /index.html` ×1 and 80 × `GET /assets/*.js` of the newer build B, all same-origin.
   - Where: `src/sw.ts` — `precacheAndRoute` in the new service worker has no `isManualOffline()` gate. The waiting worker installs and downloads its precache while the switch is on. Only `respondToNavigation` checks `isManualOffline()`.
   - When: the browser fetched the new `/sw.js` while the switch was on; the new worker then installed and precached build B (`precacheAndRoute`).
   - Keeper sees: nothing. No update banner. Cache grew from 125 to 206 entries (`workbox-precache-v2-http://127.0.0.1:3011/`), registration showed `active: sw.js`, `waiting: sw.js`. Page stayed on build A. The next reload or tab return did not switch builds and made 0 server requests.
   - Scale: 81 files (1 `index.html` + 80 JS assets); with the two `GET /sw.js` fetches the post-switch total is 83 requests within about 1.0 s.
   - Why the note does not cover it: the note treats the offline helper's update as one item; in fact it pulled the whole new build's files.

3. **`OFFLINE-NOTE-STALE-1`** (new, keeper-facing text is wrong)
   - Where: Offline note in `src/components/development/RuntimeSyncWorkspace.tsx` (Settings → Developer → Runtime & Sync → Connectivity Governor).
   - What: the five-item list says page opens still ask the server (false today) and does not name the 81-file precache download by the waiting service worker, nor that no update notice follows.
   - No text was changed in this job.

### Old defects checked

- `OFFLINE-BUILD-UPDATE-ON-1`: did **not** reproduce. Reload with the switch on kept entry build A and title build A.
- `OFFLINE-NAV-ORIGIN-FIRST-1`: did **not** reproduce. 0 `/settings/` document requests on reload and navigation.
- `OFFLINE-BUILD-MANIFEST-1`: did **not** reproduce. 0 `/build.json` requests.
- `OFFLINE-GCAL-READ-1`, `OFFLINE-GCAL-TOKEN-1`, `OFFLINE-EXTERNAL-LINKS-1`, OCR, Admin and dev-hidden paths were not exercised by ordinary keeper work; their held state is as recorded in `V3_TAG.md`. No outside link was clicked.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `npm ci`, engine submodule `d2117287456...`, Playwright Chromium 159.
2. Build keeper build A with `npm run build` in the repo (base `/`); served it from `127.0.0.1:3011` with the request logger.
3. Fresh profile per width. Onboarding: `Offline Silence Farm`, species Rabbit, empty workspace; added `Silence Doe`; no ID shown (`Silence Doe (No ID)`).
4. Opened Settings → Developer → Runtime & Sync → Connectivity Governor. Recorded note and switch-off state (screenshot 01). Turned on `Enable Manual Offline Mode` (screenshots 02–03).
5. Walked in order with the server log and browser request log: idle 4 s, tab return (focus + `visibilitychange`), Home, Dashboard, Herd, animal, weight save `4#8`, edit name to `Silence Doe Edited`, Breeding, Pedigree, Import/Export hub, JSON export, ZIP export, CSV export, Settings.
6. Published build B on the server, reloaded `/settings/`, waited 16 s, did a tab return and waited 5 s, then moved to Herd. Captured registration and cache state after each step.
7. Repeated at both widths. Logs: `$HOME/scratch/logs/walk-390.json`, `walk-1280.json` (scratch, not committed).

### Request table (identical both widths)

Server hits before the switch went on: **181** (setup and onboarding only).
Server hits after the switch went on: **83** — every one in `new-build-reload`.

| # | Request | Count | Build | Phase | Sender / code path | Switch checked? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET /sw.js` | 2 | server current (B) | `new-build-reload` | Browser service-worker update algorithm for the registration from `initPwaUpdater` (`src/storage/pwaUpdateManager.ts`), worker `src/sw.ts`. `dest=serviceworker`, `sw=script`, `referer=/sw.js`. No app hook. | **No** — `OFFLINE-SW-BROWSER-UPDATE-1` |
| 2 | `GET /index.html` | 1 | B | `new-build-reload` | Waiting new service worker install, `precacheAndRoute` in `src/sw.ts` (`dest=empty`, `mode=cors`, `sw=`). | **No** — `OFFLINE-SW-PRECACHE-1` |
| 3 | `GET /assets/*.js` | 80 | B | `new-build-reload` | Same waiting worker precache install. All 80 paths are build B assets, all `dest=empty`, `mode=cors`, `sw=`. | **No** — `OFFLINE-SW-PRECACHE-1` |

Total post-switch: 2 + 1 + 80 = **83**, all within 1.011 s (390: `18:23:06.246Z`–`18:23:07.257Z`; 1280: `18:27:02.136Z`–`18:27:03.141Z`). No other URLs: 0 `/build.json`, 0 `/version.json`, 0 `/status.json`, 0 `/settings/`, 0 fonts, 0 stylesheets, 0 fetch/XHR/beacon/WebSocket, 0 external hosts.

### Phases with 0 server requests (after the switch went on)

| Phase | Server hits | Notes |
| --- | --- | --- |
| `switch-on` | 0 | Status text found, `pedigree_manual_offline_v1 = "true"`, cache `pedigree-manual-offline` entries 1. Page loaded lazy chunks from the existing precache. |
| `idle-4s` | 0 | — |
| `tab-return` | 0 | focus + `visibilitychange` |
| `home` | 0 | — |
| `dashboard` | 0 | — |
| `herd` | 0 | — |
| `animal` | 0 | — |
| `care-save` | 0 | Weight `4#8`; toast `Weight Check saved on this device only. Not sent.`; entry saved locally. |
| `edit-save` | 0 | `Silence Doe Edited`; toast `Silence Doe Edited (No ID) saved on this device only. Not sent.` |
| `breeding` | 0 | — |
| `pedigree` | 0 | — |
| `import-export` | 0 | Hub loaded. |
| `download_json` | 0 | `pedigree-full-backup-2026-12-22-182258.json`, 7445 B (1280: 7445 B). |
| `download_zip` | 0 | `pedigree-archive-2026-12-22-182259.zip`, 4153 B (1280: 4152 B). |
| `download_csv` | 0 | `offline-silence-farm-rabbit-export-2026-12-22.csv`, 618 B (1280: 618 B). |
| `settings` | 0 | Banner at 390, pill at 1280. |
| `new-build-reload` | **83** | Reload with B on server and switch on. Document came from cache (no `/settings/` hit). Entry stayed `index-Dgmw5x5z.js`, title stayed `Settings — The Free Pedigree Project`, offline indicator stayed on. Cache 125 → 206; registration `active: sw.js`, `waiting: sw.js`. No update banner. |
| `new-build-after-wait` | 0 | 16 s wait. Entry still build A, no update text. |
| `new-build-tab-return` | 0 | 5 s wait, focus + `visibilitychange`. Still build A. |
| `new-build-nav` | 0 | Navigated to Herd. Still build A, still offline. |

Browser page request types across the whole run (both widths): `{document: 3, font: 9, stylesheet: 6, script: 179, fetch: 9}`. 0 console errors, 0 page errors. The extra `document`, `font`, `stylesheet`, `script` and `fetch` entries in the browser log for `new-build-reload` and `new-build-nav` were served by the service worker cache (0 server hits).

### Switch state evidence

- Switch-off: status not active; note shown; no banner/pill; no `pedigree-manual-offline` cache.
- Switch-on: status found `{status: true, detail: true}`; `manualOffline: "true"`; caches: `workbox-precache-v2-...` 125 entries, `pedigree-manual-offline` 1 entry.
- Banner at 390: `Manual Offline — network held, work saved here.` (pill false).
- Pill at 1280: `Manual Offline — work saved here` (banner false).
- After reload with B: cache 206 entries, `pedigree-share-inbox` 0 entries added, `waiting: sw.js`, entry build A, offline indicator true.
- Registration remained one registration; no second registration.

### Code places

- `src/storage/storageProtection.ts`: manual offline flag `pedigree_manual_offline_v1` and `postMessage({type:'OFFLINE'})`.
- `src/sw.ts`: `respondToNavigation` serves the cached shell while `isManualOffline()`; does not explain the app cache. `precacheAndRoute` has no offline gate — this is the 81-file leak (`OFFLINE-SW-PRECACHE-1`).
- `src/storage/pwaUpdateManager.ts`: `initPwaUpdater` defers registration and app-driven focus checks while offline; the browser's own `/sw.js` update check cannot be intercepted by the app worker (`OFFLINE-SW-BROWSER-UPDATE-1`).
- `src/utils/lazyRoute.tsx`: gates the stale-shell check while offline; 0 `/build.json` hits.
- `src/components/development/RuntimeSyncWorkspace.tsx`: switch, status and the five-item note (`OFFLINE-NOTE-STALE-1`).
- New build marker: `src/hooks/workspaceStore/workspaceRoutes.ts` (scratch tree only).

### Limits

- One browser engine (Chromium 159 headless, fresh profile per width). No real phone, no Firefox/Safari.
- The walk used the keeper build base `/`. A subpath deployment base was not tested.
- No offline network emulation: the switch was tested with the server reachable, so every request that leaves is visible in the server log. Airplane-mode behavior for these 83 requests was not observed.
- Tab return and idle were simulated with 4 s / 16 s / 5 s waits and `focus`/`visibilitychange` events, not long real-world idle.
- Outside links, sign-in pages, shares and OCR were not exercised by ordinary keeper work; no claim is made about them here beyond existing V3_TAG rows.
- The switch state across a hard browser restart (new browser process) was not tested; reload used the same persistent profile.
- Build B is a marker build, not a real release; only the Settings title differed.

### Checks

All run on the final tree (`b06a01825` plus this docs-only change):

- `npm run rules:load` — PASS (receipt written after dependency install and restore).
- `npm run verify:gates` — PASS, every gate in this half is green.
- `npm run build` — PASS.
- `npm run verify:landing-tree` — PASS, no test-made file in the tree or in this branch's commits.
- `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — PASS.
- `git diff --check` — PASS.
- No app code, test, ceiling or deploy file changed.

### Wire

Claim: `docs/agent/team/wire/chats.md`, `2026-12-22 12:13 CST`, chat `freebuff/a06f30044ba78b4bf94bd963`.
Release entry: appended to `docs/agent/team/wire/chats.md` before landing; it names this page and the checks. No `AskKim/staging` plan file holds this row (checked fresh on 2026-12-22), so there is no plan to close.

### Screenshots

All files are in `docs/agent/state/offline-silence-2026-12-22/`. Each numbered shot has a `-390.webp` and a `-1280.webp`.

| Shot | What it shows |
| --- | --- |
| 01 | Settings → Developer → Runtime & Sync → Connectivity Governor, switch off, full note. |
| 02 | Switch on, Development section state. |
| 03 | Switch on, Connectivity Governor status and note. |
| 04 | Home with offline banner (390) / pill (1280). |
| 05 | Dashboard. |
| 06 | Herd with `Silence Doe (No ID)`. |
| 07 | Animal record. |
| 08 | Weight Check saved locally, toast words. |
| 09 | Animal name edited to `Silence Doe Edited`. |
| 10 | Breeding. |
| 11 | Pedigree. |
| 12 | Import/Export hub. |
| 13 | Import/Export after JSON, ZIP and CSV exports. |
| 14 | Settings with offline banner (390) / pill (1280). |
| 15 | Reload after build B published: Settings, still build A, banner/pill on, no update banner. |
| 16 | After 16 s wait: still build A, no update banner. |
| 17 | After tab return: still build A. |
| 18 | Herd after new-build reload: still offline. |

Example images:

![390 × 844: Connectivity Governor with the switch off and the full five-item note](./offline-silence-2026-12-22/01-390-switch-off-note.webp)

![1280 × 900: Connectivity Governor with the switch off and the full five-item note](./offline-silence-2026-12-22/01-1280-switch-off-note.webp)

![390 × 844: Manual Offline banner on Home](./offline-silence-2026-12-22/04-390-home.webp)

![1280 × 900: Manual Offline pill on Home](./offline-silence-2026-12-22/04-1280-home.webp)

![390 × 844: reload after newer build is published, still build A with offline banner](./offline-silence-2026-12-22/15-390-new-build-reload.webp)

![1280 × 900: reload after newer build is published, still build A with offline pill](./offline-silence-2026-12-22/15-1280-new-build-reload.webp)
