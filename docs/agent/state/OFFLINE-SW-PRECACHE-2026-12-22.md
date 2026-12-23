# OFFLINE-SW-PRECACHE-1 — stop the waiting worker's precache while Manual Offline Mode is on (2026-12-22)

**State page for:** `OFFLINE-SW-PRECACHE-1` (work order `AskKim/staging` `plans/workorder-offline-sw-precache.yaml`).
**Kind:** fix. One app file changed: `src/sw.ts`. No sentence, screen, gate, cap, ceiling, boot lock or deploy file changed.
**Base:** `2fca94190`; keeper build walked on commit `a10c3c0c6` before merge `95c6f2435`, 2026-12-22, base `/`, entry `assets/index-CZ3FW8qX.js`, precache 125 entries (4646.03 KiB).
**Build A:** entry `assets/index-CZ3FW8qX.js`, precache 125 entries (4646.03 KiB).
**Build B:** scratch marker build (`Settings (second build)` in `src/hooks/workspaceStore/workspaceRoutes.ts`), entry `assets/index-Ep_qHT8S.js`, precache 125 entries (4646.05 KiB).
**Browser:** headless Chromium 159, fresh persistent profile per width. Local static server on `127.0.0.1:3011` with an active-build switch and a JSON request log.
**Screenshots:** `docs/agent/state/offline-sw-precache-2026-12-22/` (4 files, 2 per width).

## PART 1 — FOR HUMANS

### Short answer

Manual Offline Mode now stops the waiting offline helper before it downloads the next build.

With the switch on, one reload after build B was published made **1 request: `GET /sw.js`**. It made **0 requests for the new build's files** (0 `index.html`, 0 `/assets/*.js`). Precache stayed at **125 entries**. The page stayed on build A. No waiting worker was left behind.

With the switch off, the next app check picked up build B: the page moved to `assets/index-Ep_qHT8S.js`, the title became `Settings (second build) — The Free Pedigree Project`, and the new worker downloaded the **82 new-build files** (1 `index.html` plus 81 `/assets/*.js`).

All ten visible app screens opened offline with the switch on at 390 × 844 and 1280 × 900.

### The numbers: shape 45 page, today unfixed, today fixed

| Case | New-build files fetched with switch on | Precache entries | Requests after switch on |
| --- | --- | --- | --- |
| Shape 45 page (`SHAPE-45-OFFLINE-SILENCE-2026-12-22.md`) | 81 (1 `index.html` + 80 `/assets/*.js`) | 125 → 206 | 83 (2 `GET /sw.js` + 81 files) |
| Today, before the fix (same tree, 390 and 1280) | **82** (1 `index.html` + 81 `/assets/*.js`) | 125 → 207 | 83 (1 `GET /sw.js` + 82 files) |
| Today, after the fix (390 and 1280) | **0** | 125 → 125 | 1 (1 `GET /sw.js`) |

The count drifted by one `/assets/*.js` name since the shape 45 page was written. The work order carries the measured numbers (`count_amended_2026_12_22_1710`).

### How the gate works, and why this way

The change is in `src/sw.ts` only:

- `precacheAndRoute(self.__WB_MANIFEST)` is replaced by a `PrecacheController` that lists the manifest and a `PrecacheRoute` that answers cached files. The controller's own install listener is not used.
- One custom `install` listener reads `isManualOffline()` asynchronously, then either installs the precache or throws before any file is fetched.
- While the switch is on, the install fails at once. The old worker keeps serving build A, and the old precache stays whole. No waiting worker with an empty precache is created.
- The switch is read from the same cache entry as before: `pedigree-manual-offline` / `__manual-offline`.
- When the switch goes off, the next update check fetches the same new `/sw.js`, which still differs from the active old worker. Its install now reads the switch as off, fetches the 82 files, waits, and the page's normal apply flow reloads onto build B.

Why this way: the install moment is the only place the fetch can be stopped, and the flag can only be read asynchronously. Skipping the fetch but letting the worker install would create a waiting worker with an empty precache; activating it would break the offline open. Failing the install before any fetch keeps the old build serving and lets the next check retry naturally.

### Screen opens offline

With the switch on and the network cut, these screens opened on build A at both 390 × 844 and 1280 × 900 (heading on screen, no "Page not found"):

`/`, `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/tasks/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/`.

## PART 2 — FOR AI / DEVELOPERS

### Measurement harness

Walked on commit `a10c3c0c6` before merge `95c6f2435` (2026-12-22): keeper build A entry `assets/index-CZ3FW8qX.js`, precache 125 entries (4646.03 KiB).

1. Fresh `npm ci`, engine submodule `d2117287456...`, Playwright Chromium 159 + `scripts/setup-browser-libs.sh`.
2. Built keeper build A with `npm run build`; built marker build B in the same tree by changing `src/hooks/workspaceStore/workspaceRoutes.ts` line 83, copying `dist/`, then reverting the marker file and restoring build A's `dist/`.
3. Served build A behind a static server on `127.0.0.1:3011` with an active-build switch (`/__active?b=1`) and a JSON request log. The test server serves a missing build-B path from build A so the old page can reach the Settings → Developer toggle; that fallback is only the old non-precached `backupArchive-BC1cUbuv.js` (removed from precache on purpose by `KEEPER-PRECACHE-TRIM-1`), never a new-build file.
4. Fresh persistent profile per width. Onboarding: `Offline Silence Farm`, species Rabbit, empty workspace. Settings → Developer → Runtime & Sync → Connectivity Governor → `Enable Manual Offline Mode`.
5. Waited for 125 precache entries and an active controller. Published build B, reloaded once, waited 6 s, and read the server log, Cache Storage counts and the registration.
6. With the switch on, cut the browser network and opened each visible shell route.
7. Restored the network, returned to Settings → Developer → Runtime & Sync → Connectivity Governor, pressed `Disable Manual Offline Mode`, then dispatched `focus` and `visibilitychange` (the app's next check). Waited for the build-B title and entry.

### Request tables (identical at 390 and 1280)

**Before the fix, switch on, one reload with build B published:**

| Request | Count |
| --- | --- |
| `GET /sw.js` | 1 |
| `GET /index.html` | 1 |
| `GET /assets/*.js` | 81 |
| Total | 83 |

Precache `workbox-precache-v2-http://127.0.0.1:3011/` grew 125 → 207. Registration showed `active: sw.js` and `waiting: sw.js`. Page entry stayed `assets/index-CZ3FW8qX.js`, title `Settings — The Free Pedigree Project`, `offlineFlag: "true"`.

**After the fix, switch on, one reload with build B published:**

| Request | Count |
| --- | --- |
| `GET /sw.js` | 1 |
| `GET /index.html` | 0 |
| `GET /assets/*.js` | 0 |
| Total | 1 |

Precache stayed 125 entries. `pedigree-manual-offline` held `__manual-offline = "1"`. Registration: `active: sw.js`, `waiting: null`, `installing: null`. Page entry stayed `assets/index-CZ3FW8qX.js`, title `Settings — The Free Pedigree Project`, `offlineFlag: "true"`. No console or page errors in either width.

Additional full-page navigations during the offline screen walk each let the browser fetch `/sw.js` again (the existing `OFFLINE-SW-BROWSER-UPDATE-1` update check). Each of those requests returned the new script, whose install threw before fetching any file. Still 0 new-build files.

**After the fix, switch off, next app check (`focus` + `visibilitychange`):**

| Request | Count |
| --- | --- |
| `GET /version.json` / `GET /status.json` | 5 + 5 |
| `GET /sw.js` | 2 |
| `GET /index.html` | 1 |
| `GET /assets/*.js` | 81 |
| `GET /settings/` | 1 |
| `GET /build.json` | 1 |
| Total | 96 |

The 82 new-build files are the 1 `index.html` plus 81 `/assets/*.js` in the same shape as before the fix. After the update: title `Settings (second build) — The Free Pedigree Project`, entry `assets/index-Ep_qHT8S.js`, registration `waiting: null`, precache 125 entries, `offlineFlag: "false"`.

### Offline screen walk (switch on, browser network off)

| Route | Title seen at 390 and 1280 |
| --- | --- |
| `/` | All Species — The Free Pedigree Project |
| `/dashboard/` | Species Hub — The Free Pedigree Project |
| `/herd/` | Herd — The Free Pedigree Project |
| `/bench/` | Bench Mode — The Free Pedigree Project |
| `/breeding/` | Breeding Record — The Free Pedigree Project |
| `/tasks/` | Tasks — The Free Pedigree Project |
| `/pedigree/` | Pedigree — The Free Pedigree Project |
| `/memo/` | Memo Pad — The Free Pedigree Project |
| `/import-export/` | Import/Export — The Free Pedigree Project |
| `/settings/` | Settings — The Free Pedigree Project |

### Code places

- `src/sw.ts` — imports `PrecacheController` and `PrecacheRoute`; lists `self.__WB_MANIFEST` without installing it at top level; custom `install` listener reads `isManualOffline()` before calling `precacheController.install(...)`; registers `precacheController.activate`.
- `src/sw.ts` `isManualOffline()` unchanged; still reads `pedigree-manual-offline` / `__manual-offline`.
- `src/storage/pwaUpdateManager.ts` unchanged; the switch-off `focus` check follows the existing registration/update/apply path.

### Limits

- One browser engine (headless Chromium 159), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; no subpath deployment.
- Marker build B changes only the Settings title; it is not a real release.
- The install failure while the switch is on rejects the `install` event; Chromium discards that worker silently for the keeper. The old build keeps serving.
- The test server's old-build fallback for `backupArchive-BC1cUbuv.js` is test-harness only; it lets the old page open Developer while build B is active. That chunk is not in the precache by design.

### Checks

All run on the final tree (`a10c3c0c6` before merge `95c6f2435`, on base `2fca94190`):

- `npm run verify:gates` — PASS.
- `npm run build` — PASS.
- `npm run verify:landing-tree` — PASS.
- `git diff --check` — PASS.

### Screenshots

![390 × 844: Herd open offline with the switch on](./offline-sw-precache-2026-12-22/offline-herd-390.png)

![1280 × 900: Herd open offline with the switch on](./offline-sw-precache-2026-12-22/offline-herd-1280.png)

![390 × 844: Species Hub open offline with the switch on](./offline-sw-precache-2026-12-22/offline-dashboard-390.png)

![1280 × 900: Species Hub open offline with the switch on](./offline-sw-precache-2026-12-22/offline-dashboard-1280.png)
