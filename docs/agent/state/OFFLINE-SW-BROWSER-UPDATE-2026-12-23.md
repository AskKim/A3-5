# OFFLINE-SW-BROWSER-UPDATE-1 — a newer offline helper download now tells the keeper (2026-12-23)

**State page for:** `OFFLINE-SW-BROWSER-UPDATE-1`.
**Kind:** fix. App files changed: `src/storage/pwaUpdateManager.ts` (watch the existing registration and read the worker marker), `src/sw.ts` (write the marker before the deferred install throws, clear it on a normal install), `src/App.tsx` (one status sentence in the shell), `src/components/development/RuntimeSyncWorkspace.tsx` (one note line now true). Tests: new `src/storage/__tests__/offlineSwBrowserUpdate.test.ts`, new `src/components/__tests__/offlineHelperSentence.render.test.tsx`, pinned note test updated. Boot lock re-pinned for `src/App.tsx` with `npm run relock:boot -- --write` (`src/domain/bootEntryLocks.ts`, `EXTRACTION_INVENTORY.md`). No gate, cap, ceiling, deploy file, new setting, block change, `prompts/master_system_prompt.md`, `AGENTS.md` or `AskKim/Pedigree` change.
**Base:** fresh `origin/main` `0f14d1981` (branch `freebuff/86eac7da1037a7543ccba6b4`; engine submodule `d2117287456...`).
**Keeper build A:** base `/`, entry `assets/index-BjY4M-uU.js`, precache 125 entries (4647.77 KiB). The walk ran on commit `4e8042493` before merge `9edaf8823`. Pre-fix build from the same base: entry `assets/index-CsU3X2k8.js`, precache 125 entries (4646.82 KiB).
**Marker build B:** scratch tree only (`Settings (second build)` in `src/hooks/workspaceStore/workspaceRoutes.ts`), entry `assets/index-zrlr6aiw.js`.
**Browser:** headless Chromium 159, fresh persistent profile per width. Local static server on `127.0.0.1:3011` with an active-build switch and a JSON request log.
**Screenshots:** `docs/agent/state/offline-sw-browser-update-2026-12-23/` (2 files, 1 per width).

## PART 1 — FOR HUMANS

### The sentence

> A newer offline helper was downloaded.

It is 6 words, under 15. It does not say an update has finished. It shows as a status banner at the top of the app shell under the Manual Offline bar (390 width) or under the header (1280 width), on every screen, in both widths.

### Before and after, with Manual Offline Mode on and build B on the server

The walk turned Manual Offline Mode on in Settings → Developer → Runtime & Sync → Connectivity Governor, published build B, reloaded once, and waited 6 seconds.

| Measure | Before the fix (390 × 844) | After the fix (390 × 844 and 1280 × 900) |
| --- | --- | --- |
| `GET /sw.js` from the browser | 1 | 1 |
| New-build files fetched (`index.html` + `/assets/*.js`) | 0 | 0 |
| Precache entries | 125 | 125 |
| Page entry | build A | build A |
| Keeper sentence shown | no | yes |

The server log held exactly one request in both runs: `GET /sw.js`. No other request left the page. The old requester could not see that fetch; the app now records it in `pwaUpdateManager` and shows the sentence.

### Screenshots

![390 × 844: the sentence under the Manual Offline bar after build B was published and the page reloaded](./offline-sw-browser-update-2026-12-23/after-390.png)

![1280 × 900: the sentence under the header after build B was published and the page reloaded](./offline-sw-browser-update-2026-12-23/after-1280.png)

### What changed in the note

The Development note line `The app shows no update notice after that download.` became `The app shows a notice after that download.` Its pinned test is updated.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `npm ci`, engine submodule `d2117287456...`, `npm run rules:load`, Playwright Chromium 159 and `scripts/setup-browser-libs.sh`.
2. Built pre-fix build A with `npm run build`; served `dist/` with build B built in a scratch marker edit, then restored the marker file.
3. Fresh profile per width (390 × 844, 1280 × 900). Finished Getting Started on an empty workspace, opened Settings → Developer → Runtime & Sync → Connectivity Governor, waited for an active worker and 125 precache entries, and pressed `Enable Manual Offline Mode` (`Status: Manual App Offline Mode`, `pedigree_manual_offline_v1 = "true"`).
4. Published build B on the server, cleared the request log, reloaded once and waited 6 s. Read the server request log, Cache Storage counts, registration state, page entry and the on-screen sentence.
5. Wrote the failing tests first (`offlineSwBrowserUpdate.test.ts`: 2 failures on old code; `offlineHelperSentence.render.test.tsx`: 1 failure on old code; total 3 failed on old code). Applied the fix, then the same 3 tests passed.
6. Rebuilt build A and marker build B from the fixed tree, then repeated the walk and took the screenshots.

### Code places

- `src/sw.ts`: the `install` listener checks `isManualOffline()`; while the switch is on it writes `pedigree-manual-offline` / `__offline-helper-downloaded` and then throws before any file fetch. A normal install clears the marker.
- `src/storage/pwaUpdateManager.ts`: `PwaUpdateState.offlineHelperDownloaded`; `watchOfflineHelperDownload()` runs from the offline branch of `initPwaUpdater()`, reads the marker (again after 2 s) and listens to `updatefound` on the existing registration.
- `src/App.tsx`: a `role="status"` banner reading `A newer offline helper was downloaded.` when `pwaUpdate.offlineHelperDownloaded` is true.
- `src/components/development/RuntimeSyncWorkspace.tsx`: the second note line now says `The app shows a notice after that download.`

### Limits

- One browser engine (headless Chromium 159), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; no subpath deployment.
- Marker build B changes only the Settings title; it is not a real release.
- It stays until a normal install clears the marker; it has no dismiss and no timer.

### Checks

All run on the final tree:

- `npm run verify:gates` — PASS.
- `npm run build` — PASS.
- `npm run verify:landing-tree` — PASS.
- `git diff --check` — PASS.

### Wire

Claim: none written (this chat cannot push `AskKim/staging`). Wire entry appended to `docs/agent/team/wire/chats.md` via `npm run wire:append -- --author chats --chat "freebuff/86eac7da1037a7543ccba6b4"`.
