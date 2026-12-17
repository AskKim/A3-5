SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Manual Offline Mode names the five paths that still use the network

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Casey's read (`AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md`, commit `1366a755c`) traced nine keeper actions that work with no network. All nine hold. But with the Manual Offline switch on, five things still reach the network. This job makes the app say so where the switch lives.

The switch is in Development → Runtime & Sync → Connectivity Governor & Clock Causality. Under the Enable/Disable Manual Offline Mode button there is now a plain notice that says what the switch holds and what it does not:

> Manual Offline Mode holds the app's own checks. These five can still use the network while it is on:
>
> - The first paper pedigree or feed-tag scan downloads the scan engine if this phone does not have it yet.
> - Every page open asks the app's server for a newer page before it uses the copy on this phone.
> - The app's offline helper (the service worker) downloads its own files when it first installs.
> - The app's offline helper (the service worker) can update itself in the background.
> - Outside links, sign-in pages, and shares sent to the app.
>
> Use airplane mode when nothing may leave the phone.

Nobody's work is at risk: nothing was blocked, so no save, scan or update path changed.

### The five paths, and who makes each call

| Path | Who makes the call | What happens if it is blocked |
| --- | --- | --- |
| OCR engine download (`public/ocr/worker.min.js`, the WASM core, `eng.traineddata.gz`) | The page (`tesseract.js` in `pedigreeOcrScanner.ts` / `feedTagOcr.ts`) calls the same-origin files; the worker's OCR route is cache-first and fetches on a miss. The scanners test `navigator.onLine`, not the switch. | First scan on a phone without the engine fails to the manual-entry fallback; every later scan works from cache. Blocking it is possible, but it needs new page/worker state and a new failure word for the manual-offline case. |
| Worker's page fetch | The service worker, on every app page navigation: `respondToNavigation` asks the origin first (`src/sw.ts:244`), then falls back to the precached shell. | A keeper gets the installed shell instead of the deployed one. That is safe offline, but it also bypasses the deploy-mismatch recovery path (`?fresh=` reload asks the origin only), so a stale-shell recovery could return the 404 page. The worker also cannot read `localStorage`, so the switch would need mirroring into Cache Storage. |
| Worker's own install | The browser, outside page control (`precacheAndRoute` in `src/sw.ts:176` downloads the precache list). | Blocking it would mean unregistering the worker, which removes offline support. Not possible without breaking the app. |
| Worker's own update | The browser, outside page control. | Same: no honest block; the update check in the page already honours the switch. |
| Links, sign-ins and shares the keeper starts | The browser: external links, the two OAuth redirects (`cloudAppFolderSync.ts`, `googleCalendarClient.ts`) and a share sent into the app. | Blocking would stop an action the keeper deliberately chose. |

### Why this shape, and not blocking

Two honest shapes were possible: block the five while the switch is on, with one short reason each; or leave them as they are and name them where the switch lives. I chose naming them beside the switch.

The blocking shape is not honest for three of the five: the browser owns the worker's install and update (only removing the worker stops them, and that removes offline support), and the keeper owns every link, sign-in or share. Blocking the worker's page fetch would also risk the deploy-mismatch recovery that protects a keeper whose installed copy is stale. Naming all five is the smaller change: one notice beside the switch and a test, no new module, no state plumbing, no change to save, scan or update paths. The cost is one truthful paragraph in Development.

What this does not do: change what the switch holds, or the words in the app header (that bar lives in boot-locked `src/App.tsx` and says `Manual Offline — network held, work saved here.`; it does not claim "nothing leaves").

## PART 2 — FOR AI / DEVELOPERS

### Change

- `src/components/development/RuntimeSyncWorkspace.tsx` — a `role="note"` block with `aria-label="What Manual Offline Mode does not hold back"` inside the open connectivity panel, under the two switch/probe buttons. It is visible whether the switch is on or off (the lead says "while it is on"), so a keeper can read it before and after toggling.
- `src/components/__tests__/developmentScreen.deep.render.test.tsx` — new test `says at the switch which five paths can still use the network under Manual Offline Mode`: renders `DevelopmentScreen`, opens Runtime & Sync, and asserts the lead, the five list items in order (each path named), and the airplane-mode line. Red first (no `role="note"` beside the switch), green after.
- `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` — the switch section and gate map now record the notice and why the paths are named rather than blocked.
- `docs/agent/state/manual-offline-five-network-paths.md` — this page; `docs/README.md` — its row and the updated readiness row.

### Code facts behind the five paths (read at `7b0d26337`)

1. **OCR engine:** `src/storage/ocrEngineAssets.ts` (`OCR_ENGINE_PATHS`) is spread into `createWorker` at `src/storage/pedigreeOcrScanner.ts:211-213` and `src/storage/feedTagOcr.ts:92-94`; `src/sw.ts:342-350` is cache-first over the three file names with `await fetch(request)` on a miss. Scanners only read `navigator.onLine` (`pedigreeOcrScanner.ts:639`, `feedTagOcr.ts:183`).
2. **Worker page fetch:** `src/sw.ts:244` `const live = await fetch(request);` in `respondToNavigation`, registered at `:274`; no manual-offline read.
3. **Worker install:** `precacheAndRoute(self.__WB_MANIFEST)` at `src/sw.ts:176`; `install` listener at `:355` calls `skipWaiting()`.
4. **Worker update:** browser-driven; the page's own check is gated by `getEffectiveOnlineStatus()` in `src/storage/pwaUpdateManager.ts:361,418,454,556`.
5. **Links/sign-ins/shares:** external links are plain anchors; OAuth URLs at `src/storage/cloudAppFolderSync.ts:661-662,747-748` and `src/utils/googleCalendarClient.ts:438`; the share target is a POST handled first in `src/sw.ts`.

### Proof

- New test: red first (no `role="note"` beside the switch), green after; `developmentScreen.deep.render.test.tsx` 16 tests pass.
- Neighbouring suites: `developmentPanels.render`, `offlineNoticeWords`, `es2018AndPwaUpdate`, `pwaUpdateManager`, `pwaUpdateFinalSeams`, `pwaUpdateRemainder` plus the deep screen suite: 7 files, 74 tests pass. Service-worker suites `serviceWorker`, `builtServiceWorker`, `shareTargetIntake`, `lazyRouteStaleShell`: 4 files, 63 tests pass.
- `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks` PASS — 109 chunks, 628 static edges, largest code chunk 372 KiB (`index-BOhyyiVT.js` 380,794 B of 380,928 B); boot 26 chunks / 1,196 KiB; precache 129 entries / 4,404 KiB. Byte cost: the DevelopmentRouteView chunk went 153,404 B to 154,546 B (+1,142 B); the entry chunk was unchanged.
- `npm run verify:gates` PASS (after `npm run knowledge:write` refreshed `KNOWLEDGE_BASE.md` for the source change); `npm run audit:docs -- --check` 0 findings; `npm run verify:wire` PASS.
- Browser look on the dev build (port 3002) at 390×844 and 1280×900: Development → Runtime & Sync → Connectivity Governor & Clock Causality; the notice is visible with the switch off, then Enable Manual Offline Mode changed the status to `Status: Manual App Offline Mode` and the button to `Disable Manual Offline Mode`, and the notice stayed visible. No sideways overflow (`scrollWidth − clientWidth` 0 at both widths); console logs empty. Screenshots viewed: `docs/agent/state/manual-offline-notice-390.png` and `docs/agent/state/manual-offline-notice-1280.png`.
- Not observed: a real phone or airplane mode, a real service-worker install/update, or the OCR first-scan failure; this job did not change those paths.
