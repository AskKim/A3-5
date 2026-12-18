SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — OFFLINE-NET-1 service worker serves the cached shell while Manual Offline Mode is on (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Job 45's network walk found `OFFLINE-NET-1`: with Manual App Offline Mode on, opening or reloading `/settings/` still sent `GET /settings/` to the origin. The reason was in the app's offline helper (the service worker): `respondToNavigation` in `src/sw.ts` asked the server for the page first and only used the saved copy when that request failed. The switch lives in the page's `localStorage`, which the worker cannot read.

**Changed (`e062ac391`):** the page now tells the controlling worker the switch state with `{ type: 'OFFLINE', on }` at boot and on every toggle (`notifyServiceWorkerManualOffline()` in `src/storage/storageProtection.ts`). The worker remembers the state in memory and mirrors it in its own small `pedigree-manual-offline` cache, so a worker that the browser restarted still knows the switch. While the switch is on, `respondToNavigation` answers a page open from the cached shell and makes no network request. When the switch is off, it stays network-first as before. The worker's routes, precache and waiting/skip-waiting update path are unchanged.

**Boot budget:** the new page code added 156 B to the boot closure. To pay for it without raising the budget, the two duplicated storage-status readers in `src/storage/storageProtection.ts` now share one `readStorageStatus()` helper with the same behaviour. The keeper boot closure is 1,241,556 B = 1213 KiB, 556 B under the unchanged 1,242,112 B ceiling.

### Red and green proof

- Red: before the change, `serves the cached shell without the network while the switch is on` returned `network shell` instead of `cached settings shell`; `remembers the switch after the worker restarts` stored nothing; and the two page tests failed because no message was posted. Four tests failed, 41 passed.
- Green: after the change, `src/__tests__/serviceWorker.test.ts` (42) and `src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts` (3) pass 45/45. The existing `storageProtection.test.ts` passes 43/43 after the shared reader.

### Browser check

Production keeper build (`npm run build`, base `/`, `dev: false`, entry `assets/index-bsKpDeU8.js`, 128 precache entries / 4407.32 KiB; `build.json` commit field `ec044dda` because it was built just before the commit; code matches `e062ac391`), served from `dist/` on a local static server behind the cloud preview, cloud Chrome 158 (Windows). After one online load installed `sw.js` and controlled the page (`controller: true`), I turned Manual Offline Mode on in Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality: `Status: Manual App Offline Mode`, notice `Manual App Offline Mode active — network actions held locally.`, pill `Manual Offline — work saved here`, `localStorage['pedigree_manual_offline_v1'] = 'true'`, `navigator.onLine = true`.

- **Switch on, open/reload `/settings/`:** the document response was HTTP 200 with `fromServiceWorker: true`; the browser request log still names the navigation URL (that is how the browser records a worker-answered navigation), but the origin access log showed only `GET /sw.js 304` at 18:23:19 UTC and **no `GET /settings/`**. The page title was `Settings — The Free Pedigree Project` and the offline pill stayed visible.
- **Switch off, reload `/settings/`:** clicked `Disable Manual Offline Mode` (`localStorage` became `'false'`, `Status: Online & Reachable`). The origin access log then showed the normal `GET /settings/ 304` at 18:23:53 UTC, plus `version.json`, `status.json`, `build.json` and `sw.js` checks.
- **Limit:** the browser stayed online on purpose so an escaping request would reach the origin; this was not a phone or installed PWA. A profile that turns the switch on before any worker is installed has no worker or cache to serve the page (same as the `OFFLINE-NET-3` first-install limit). The browser's own `GET /sw.js` update check remains as recorded for `OFFLINE-NET-3`.

### Checks run

- `npx vitest run src/__tests__/serviceWorker.test.ts src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts` — 45 passed in 2 files.
- `npx vitest run src/storage/__tests__/storageProtection.test.ts` — 43 passed.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:bundle-budget` — PASS for both dev preview (base `/A3-5/`) and keeper (base `/`); keeper boot 1,241,556 B, 556 B under the ceiling.
- `npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire-index` — PASS.

### What the tests cover and do not cover

The unit tests drive `src/sw.ts` with a stubbed worker `self`, caches and fetch, and drive the page sender with a stubbed `navigator.serviceWorker.controller`. They prove the worker serves the cached shell without `fetch` while the switch is on, stays network-first when off, remembers the switch across a restart through its cache marker, and that the page posts the state at boot and on each toggle. They do not drive a real browser or service worker; the browser check above does, on one desktop-sized cloud browser with the network kept online.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `OFFLINE-NET-1`, recorded in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.
- **Commit:** `e062ac391` on branch `fix/offline-net-1-2026-12-17` from fresh `origin/main` `ec044ddaeea0727f1234c2ec210fca75bb2fc3e7`.
- **Files changed:** `src/sw.ts` adds the `OFFLINE` message handler, in-memory flag, `pedigree-manual-offline` cache mirror and the offline branch in `respondToNavigation()`; `src/storage/storageProtection.ts` sends `{ type: 'OFFLINE', on }` at module boot and from `setManualOfflineMode()`, and shares `readStorageStatus()` between `requestPersistentStorage()` and `checkStorageStatus()` to offset the boot bytes; tests in `src/__tests__/serviceWorker.test.ts` and `src/storage/__tests__/offlineNet1ServiceWorkerMessage.test.ts`; `KNOWLEDGE_BASE.md` regenerated for the new test file.
- **Why a page-to-worker message:** the switch is in page `localStorage` and the worker cannot read it. The page posts the state on boot (with the existing controller, before any navigation asks for `/settings/`) and on toggle; the worker stores it in Cache API so a restarted worker keeps it. Cache name does not match `/workbox|precache/i`, so `purgePrecacheCaches()` and the fresh-precache handler leave it alone.
- **No change:** no new dependency, no new module or screen, no notice copy change (the five-path notice keeps its page-open line), no update-path or precache change, and no gate, budget, ceiling, scorecard, prompt or deploy file change. `OFFLINE-NET-2` stays fixed in `db9aaacf7`; `OFFLINE-NET-3` keeps its app-gated status and browser limit; `OFFLINE-NET-4` stays not a fault.
