# OFFLINE-NOTE-STALE-1 — Manual Offline Mode note walked and rewritten (2026-12-23)

**State page for:** `OFFLINE-NOTE-STALE-1` (work order `AskKim/staging` `plans/workorder-offline-note-stale.yaml`).
**Kind:** copy fix on the Development screen note only. One app file changed: `src/components/development/RuntimeSyncWorkspace.tsx` (note list and its intro line). Its pinned test in `src/components/__tests__/developmentScreen.deep.render.test.tsx` is updated. No gate, cap, ceiling, deploy file, boot lock, `prompts/master_system_prompt.md`, `AGENTS.md` or `AskKim/Pedigree` change.
**Base:** fresh `origin/main` `d9dee24d9` (branch `freebuff/5776af28735ddaf42e4b3d7d`).
**Keeper build A:** base `/`, entry `assets/index-Usxblzu7.js`, precache 125 entries (4646.63 KiB). The walk ran on commit `d9dee24d9` before merge `c9d0639ea`.
**Marker build B:** scratch tree only (`Settings (second build)` in `src/hooks/workspaceStore/workspaceRoutes.ts`), entry `assets/index-wCToaIj6.js`.
**Browser:** headless Chromium 159, fresh persistent profile per width. Local static server on `127.0.0.1:3011` with an active-build switch and a JSON request log.
**Screenshots:** `docs/agent/state/offline-note-stale-2026-12-23/` (4 files, 2 per width).

## PART 1 — FOR HUMANS

### Order line that no longer matches code

The work order says a reload with a newer build on the server fetches 1 `index.html` plus 80 `/assets/*.js` while the waiting helper installs. That was true on 2026-12-22 (shape 45 page). Fresh `origin/main` now carries `OFFLINE-SW-PRECACHE-1` (`src/sw.ts`, commit `a10c3c0c6`, merged as `95c6f2435`), which makes the helper's install stop before any file fetch while Manual Offline Mode is on. I followed the code: with the switch on, the newer-build files fetched are **0**, not 82.

### What the walk found, per old bullet (switch on, 390 × 844 and 1280 × 900)

Same result at both widths. Request counts are server hits from the request log.

| Old bullet | True today? | Requests that prove it |
| --- | --- | --- |
| 1. First paper pedigree or feed-tag scan downloads the scan engine. | **False** | 0 server hits for `/ocr/*`. Three OCR file fetches were answered `503` by the worker (`cacheFirst('ocr-engine', true)`). |
| 2. Every page open asks the server for a newer page before using the phone copy. | **False** | 0 page/document server hits on reload of `/settings/`, with build A or build B active. The only request was 1 `GET /sw.js` (the browser's own helper check). |
| 3. Offline helper downloads its own files when it first installs. | **False** | 0 `index.html` and 0 `/assets/*.js` fetched; precache stayed at 125 entries; no waiting or installing worker. |
| 4. Offline helper can update itself in the background. | **True for the network check, but the update does not finish** | 1 `GET /sw.js` (browser fetches the new helper script). 0 new-build files installed; no update notice shown; page stayed on build A. |
| 5. Outside links, sign-in pages, shares sent to the app. | **False** | 0 requests from the outside link (alert `Turn off Manual Offline Mode to open links.`), 0 from pressing `Connect Google Calendar`, 0 server hits for the share-target POST (worker answered with a 303 redirect). |

### The new note words (both widths, switch on)

Label kept: `What Manual Offline Mode does not hold back`

> Manual Offline Mode holds the app's own checks. These can still use the network while it is on:
> - With a newer build, the browser still downloads the new offline helper.
> - The app shows no update notice after that download.
>
> Use airplane mode when nothing may leave the phone.

Each list line is under 15 words. The page has no sideways scroll at 390 (390 / 390) or 1280 (1280 / 1280). The only console errors were the three deliberate `503` OCR fetches; none else.

### Screenshots

![390 × 844: note on screen with Manual Offline Mode on](./offline-note-stale-2026-12-23/note-on-390.png)

![1280 × 900: note on screen with Manual Offline Mode on](./offline-note-stale-2026-12-23/note-on-1280.png)

![390 × 844: note after the newer-build checks](./offline-note-stale-2026-12-23/note-final-390.png)

![1280 × 900: note after the newer-build checks](./offline-note-stale-2026-12-23/note-final-1280.png)

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `npm ci`, engine submodule `d2117287456...`, `npm run rules:load`, Playwright Chromium 159 and `scripts/setup-browser-libs.sh`.
2. Built keeper build A with `npm run build`; copied `dist/` to `/tmp/5776-a`. Built marker build B by changing `src/hooks/workspaceStore/workspaceRoutes.ts` line 83, copied `dist/` to `/tmp/5776-b`, restored the marker file and rebuilt build A.
3. Served the active build from a small static server on `127.0.0.1:3011` with a JSON request log. A missing build-B lazy chunk falls back to build A so the old page can still open the Developer screen.
4. Fresh profile per width (390 × 844, 1280 × 900). Finished Getting Started on the empty workspace, opened Settings → Developer → Runtime & Sync → Connectivity Governor, waited for an active worker and 125 precache entries, then pressed `Enable Manual Offline Mode` (`Status: Manual App Offline Mode`, `pedigree_manual_offline_v1 = "true"`).
5. Walked bullets 1, 2, 3, 4 and 5 with the switch on and recorded server hits: OCR file fetches through the worker, reload of `/settings/` with build A and with build B published, registration and cache counts, update notice text, About → `Project releases and app updates`, `Connect Google Calendar`, and a multipart POST to `/` for the share target.
6. Rebuilt after the copy change and repeated the walk and screenshots on the final tree.

### Request tables (identical at 390 and 1280)

**Bullet 1 — OCR engine fetch with switch on:** `/ocr/worker.min.js`, `/ocr/tesseract-core-simd-lstm.wasm.js`, `/ocr/eng.traineddata.gz` each answered `503 Service Unavailable`; server hits 0.

**Bullet 2 — reload `/settings/` with switch on:** server hits 0 documents, 1 `GET /sw.js` (switch on and build A active). With build B published: server hits 1 `GET /sw.js`, 0 `/settings/`, 0 `/index.html`.

**Bullets 3 and 4 — build B published, one reload, 6 s wait:**

| Request | Count |
| --- | --- |
| `GET /sw.js` | 1 |
| `GET /index.html` | 0 |
| `GET /assets/*.js` | 0 |
| Page/document requests | 0 |

Registration: `active: sw.js`, `waiting: null`, `installing: null`. Precache 125 entries. Entry stayed `assets/index-Usxblzu7.js`, title stayed `Settings — The Free Pedigree Project`, `pedigree_manual_offline_v1 = "true"`. No `A new version is ready` or `Update ready` text appeared.

**Bullet 5 — outside link, sign-in, share:** About modal → `Project releases and app updates` showed `Turn off Manual Offline Mode to open links.`, 0 link requests (one background `GET /sw.js` appeared in the 1280 run). `Connect Google Calendar` made 0 requests. Multipart `POST /` returned `opaqueredirect` (303 from the worker) with 0 server POST hits.

### Code places

- `src/components/development/RuntimeSyncWorkspace.tsx`: note intro now says `These can still use the network while it is on:`; list has two lines (newer build downloads the new offline helper; no update notice after that download); airplane-mode line and `aria-label="What Manual Offline Mode does not hold back"` unchanged.
- `src/sw.ts` (already on main, not changed here): `install` checks `isManualOffline()` and throws before precache; `cacheFirst(..., true)` returns 503 for OCR assets while offline; share-target POST handler answers locally.
- `src/storage/storageProtection.ts`: link, calendar and OCR offline messages.
- `src/components/AboutModal.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`: outside-link and sign-in offline guards.

### Limits

- One browser engine (headless Chromium 159), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; no subpath deployment.
- OCR was exercised through the worker's `/ocr/*` route, because the scan screen (`ocr-parser`) is hidden in the keeper build. Outside link, sign-in and share were exercised in the keeper browser UI and worker POST handler.
- Marker build B changes only the Settings title; it is not a real release.

### Checks

All run on the final tree:

- `npm run verify:gates` — PASS.
- `npm run build` — PASS.
- `npm run verify:landing-tree` — PASS.
- `git diff --check` — PASS.

### Wire

Claim: none written (this chat cannot push `AskKim/staging`). Wire entry appended to `docs/agent/team/wire/chats.md` via `npm run wire:append -- --author chats --chat "freebuff/5776af28735ddaf42e4b3d7d"`, and staging closure of `plans/workorder-offline-note-stale.yaml` into `plans/completed/` is requested there.
