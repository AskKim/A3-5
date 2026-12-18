SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — OFFLINE-NET-3 service-worker update check gated by Manual Offline Mode (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Job 45's network walk found `OFFLINE-NET-3`: with Manual App Offline Mode on, the browser still requested `GET /sw.js`. The walk recorded it as a browser-driven update check. Reading the code found that the app also asked for a check on every page open: `initPwaUpdater()` called `registerSWImpl()` at boot, and the registration library calls `navigator.serviceWorker.register('./sw.js')`, which makes the browser fetch the worker script for an update. The focus/visibility and manual checks already went through `getEffectiveOnlineStatus()`; the boot registration did not.

**Changed:** `src/storage/pwaUpdateManager.ts` now gates the boot registration through the existing `getEffectiveOnlineStatus()` from `src/storage/storageProtection.ts`. While the switch is on, `initPwaUpdater()` calls neither `register` nor `update`, and keeps the registration function deferred. When the switch turns off in the same session, `checkForPwaUpdateNow()` starts the worker and still calls `registration.update()`, so the update path is not lost. With the switch off at boot, behaviour is unchanged. The service worker was not changed.

**Boot budget:** the gate added 69 B to the boot closure. The same module now shares one `hardReload()` helper and one local `fetchImpl` in `applyPwaUpdateNow()`, which offsets the bytes without changing behaviour. The keeper boot closure measures 1,242,104 B = 1213 KiB, 8 B under the unchanged 1,242,112 B ceiling. No budget or ceiling was raised.

**The limit:** the browser itself checks an installed service worker for updates (on navigation and in the background). That request is outside page JavaScript, so with the switch on one `GET /sw.js` can still reach the origin. Stopping it from the page would need `registration.unregister()`, which removes the controlling offline cache and the update path the switch is meant to pause. The switch notice already names this: *"The app's offline helper (the service worker) can update itself in the background."* `OFFLINE-NET-1` (`GET /settings/`) stays open and unchanged.

### Red and green proof

- Red: `does not register the worker on boot while the switch is on` failed before the change: `initPwaUpdater(register)` was called once with `{ immediate: true, ... }` while Manual Offline Mode was on (`expected spy not to be called`).
- Green: after the change, `src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts` passes 3/3 (switch on skips boot registration, switch off registers once, switch on→off registers and calls `registration.update()`), and the four existing PWA update suites plus `pwaUpdateRemainder.test.ts` pass 41/41.

### Browser check

Production keeper build (`npm run build`, base `/`, `dev: false`) served from `dist/` on a local static server behind the cloud preview, cloud Chrome 158 (Windows), 1024 × 659, after one online load installed `sw.js` (128 precache entries, controller true). An init script wrapped `ServiceWorkerContainer.prototype.register` and `ServiceWorkerRegistration.prototype.update` and logged calls; the static server access log was the origin truth.

- Switch on, page open: `__swCalls` was empty (0 `register`, 0 `update`); the header pill read `Manual Offline — work saved here`; the origin log showed one residual `GET /sw.js` 2.3 s after the reload (browser's own update check). No `version.json`, `status.json` or `build.json` was requested.
- Switch off, page open: the wrapper logged `register` and `update`; the origin log showed two `GET /sw.js` checks; a manual `registration.update()` fetched `/sw.js` once more. The registration was present and the app booted (`__PEDIGREE_BOOT_OK__` true).
- Limit named: one browser-driven `GET /sw.js` remains while the switch is on; the app itself made 0 calls. The switch notice already discloses this path.

### Checks run

- `npx vitest run src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts src/storage/__tests__/pwaUpdateRemainder.test.ts src/storage/__tests__/pwaUpdateManager.test.ts src/storage/__tests__/pwaUpdateFinalSeams.test.ts src/storage/__tests__/pwaUpdateAutoApply.test.ts src/storage/__tests__/pwaUpdateStaleShell.test.ts` — 44 passed in 6 files.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:extraction` — PASS.
- `npm run verify:bundle-budget` — PASS for both dev preview (base `/A3-5/`, boot 1216 KiB of 1217 KiB) and keeper (base `/`, boot 1213 KiB of 1213 KiB).
- `npm run verify:gates` — PASS (after state page, README rows, wire index and knowledge base render).
- `npm run verify:landing-tree` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:agent-doc-links` — PASS.
- `npm run verify:wire-index` — PASS.

### What the tests cover and do not cover

The unit tests cover the boot gate and deferred registration through the existing online check; they do not drive a real browser or service worker. The browser check above drives the real built worker and an init-script call log; it does not cut the network (`navigator.onLine` stayed true) and does not wait for Chrome's 24-hour navigation check throttle. The browser's own `/sw.js` check remains as named.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `OFFLINE-NET-3`, recorded in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.
- **Files changed:** `src/storage/pwaUpdateManager.ts` gates `initPwaUpdater()`'s boot registration behind `getEffectiveOnlineStatus()`, stores `deferredRegisterSW`, starts it from `checkForPwaUpdateNow()` after the online check, and shares `hardReload()` plus a local `fetchImpl` in `applyPwaUpdateNow()` to offset boot bytes. New test `src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts`; `KNOWLEDGE_BASE.md` regenerated for the new test file.
- **Why not the service worker / unregister:** the worker cannot read the page's `localStorage` switch, and `registration.unregister()` would drop the controlling offline cache and break the update path. The app's own calls are gated on the page; the browser's own update check is named as the limit.
- **Boot budget:** keeper boot closure 1,242,104 B = 1213 KiB, 8 B under 1,242,112 B ceiling; dev preview boot 1216 KiB of 1217 KiB. No ceiling changed.
- **Red/green:** tests added first and seen red (`expected spy not to be called`), then green (3/3 and 41/41).
- **No change:** no new dependency, no new module or screen, no service worker change, no notice copy change, and no gate, budget, ceiling, scorecard, prompt or deploy file change. `OFFLINE-NET-1` stays recorded; `OFFLINE-NET-2` stays fixed; `OFFLINE-NET-4` stays not a fault.
