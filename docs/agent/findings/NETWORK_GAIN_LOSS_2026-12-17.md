SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1 — network gain and loss on a 390 x 844 phone — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Kim asked whether A3-5 was tested for every way the app can gain or lose network, and whether it panics when that happens. This page records the phone walk at **390 x 844** (mobile + touch, service workers allowed) on the production keeper build served from `dist/` on a loopback server, online and offline, before and after the fixes in this pass.

**Short answer — partial landing.** Four real defects were reproduced, given red-first tests and fixed: `NETWORK-GAIN-LOSS-1-A` (Google Calendar connect offline left the app to the browser's raw error page), `-B` (Cloud Drive PKCE sign-in left the page while offline), `-C` (weather drawer offline had only an Offline badge, no plain sentence and no Retry), and `-D` (three clean offline deep-link loads in 60 seconds falsely tripped the Startup Recovery Guard and purged the offline service worker/cache). One observation stays open as `-E`: the app-wide offline banner says "Offline Workspace Mode — all records saved locally on device." but has no plain "No connection" sentence and no Retry; its text lives in boot-locked `src/App.tsx`, so it was not edited. Several cases were not walked in this pass and remain `[TODO]` in the plan; they are listed as **Left** below, not claimed as pass.

### Build stamp beside the walk

| Item | Value |
| --- | --- |
| Fresh `origin/main` at start | `e18cb4ad2` |
| Plan commit | `8073bd7c6` — `docs/plans/workorder-network-gain-loss-1.yaml`, indexed in `docs/agent/state/REMAINING_WORK.md` |
| Fix commits | `dda6d6a4a` (A), `9a8daa87f` (B), `a0524ad6e` (C), `19ade18e3` (D) |
| Build | `npm run build`, keeper build, base `/`; boot closure 25 chunks / 1,213 KiB (exact 1,242,091 B of 1,242,112 B) |
| Browser | Playwright Chromium headless, `isMobile: true`, `hasTouch: true`, `serviceWorkers: 'allow'`, timezone `America/Chicago` |
| Server | `node /tmp/netgain/server.mjs` serving `dist/` on `127.0.0.1:43210` |
| Workspace | Sample Rabbit onboarding once online, service worker controlling, then online/offline toggles with `context.setOffline` |

### The 15 cases

| # | Case | 390 x 844 online and offline walk | Result |
| --- | --- | --- | --- |
| 1 | Cold start fully offline | Installed SW online through onboarding (`Continue`, `Continue`, `Finish setup`) and reloaded; offline reload of `/` opened the app. Fresh offline contexts opened `/settings/`, `/breeding/`, `/herd/`, `/import-export/`, `/tasks/` with expected titles and an offline banner. Repeated offline navigation in one tab now passes after `-D` (see below). | **Pass** |
| 2 | Signal lost mid save (animal, breeding, weight, task) | Animal save offline finished with toast `Net Gain Offline (No ID) saved.` and 0 page errors; data stayed local. Breeding, weight and task saves were not phone-walked offline in this pass. | **Pass (animal); left: breeding, weight, task** |
| 3 | Signal lost mid CSV import | Not walked offline in this pass. | **Left** |
| 4 | Signal lost mid backup restore | Not walked offline in this pass. | **Left** |
| 5 | Signal lost mid photo add or upload | Not walked offline in this pass. | **Left** |
| 6 | Signal lost mid OCR or feed/weather fetch | Weather offline failed before `-C` and passes after it (see `-C`). OCR is hidden in this keeper build; feed fetch was not walked. | **Fail → Pass (weather); left: OCR, feed** |
| 7 | Signal lost during a background update | Source review: `src/storage/pwaUpdateManager.ts` already gates update checks offline and has `APPLY_UPDATE_OFFLINE_MESSAGE`; no defect reproduced. Not browser-walked offline in this pass. | **Left (source review only)** |
| 8 | Reconnect after a long offline stretch | Toggled back online after the offline steps: the offline banner disappeared and the weather drawer's offline sentence cleared without a reload; page stayed on its route with 0 errors. A multi-hour offline stretch was not simulated. | **Pass (toggle reconnect)** |
| 9 | Wi-Fi to cellular switch | Not simulated separately (browser `onLine` toggle stands in for a radio change). No defect seen in the walk. | **Left** |
| 10 | Airplane mode on and off | Offline: app stayed usable and banner appeared; online again: banner cleared and the page stayed usable. However the banner has no plain "No connection" sentence and no Retry button — recorded as open defect `-E`. | **Pass with open defect `-E`** |
| 11 | Slow or flaky signal that times out | Not walked in this pass. | **Left** |
| 12 | Captive portal (Wi-Fi, no internet) | External requests were blocked while `navigator.onLine` stayed true on `/settings/`: page stayed usable, 0 errors. Connection-requiring actions were not all walked in that mode. | **Left (partial)** |
| 13 | Phone wake after sleep with a stale connection | OS sleep was not tested; background-tab drop was simulated (case 14). | **Left** |
| 14 | App in a background tab while signal drops | Simulated `visibilitychange` to hidden, dropped signal, then restored: page stayed usable, offline banner appeared, then cleared online, 0 errors. | **Pass (simulated)** |
| 15 | Google Calendar connect and Drive sync offline | Google Calendar: before fix, pressing Connect went to `chrome-error://chromewebdata/` (raw browser error). After `-A`, clicking Connect offline stayed on `/settings/` and showed the plain sentence `No connection. Reconnect, then press Connect to try again.` with 0 errors. Cloud Drive PKCE: before `-B`, `startCloudOAuthPkceRedirect` wrote session state and redirected away; after `-B`, the panel stays and shows the plain sentence. The Cloud Drive panel is hidden by the keeper module hider (`cloud-sync`), so Drive was verified by component test, not a keeper-ui walk. | **Fail → Pass (A, B); Drive by unit test only** |

### Defects and fixes (each its own row)

| Defect ID | What panicked before the fix | Red-first failing check | Fix (commit) | After the fix |
| --- | --- | --- | --- | --- |
| `NETWORK-GAIN-LOSS-1-A` | Pressing **Connect Google Calendar** offline (or while listing calendars failed to fetch) navigated the app to the Chrome raw error page, or showed raw `Failed to fetch`. | `src/hooks/__tests__/taskCalendarActionsResiduals.test.ts`: `keeps the page and says there is no connection when Connect is pressed offline (NETWORK-GAIN-LOSS-1-A)` and `turns a raw failed-to-fetch error while listing calendars into the plain connection sentence (NETWORK-GAIN-LOSS-1-A)` — both failed before the fix. | `src/hooks/workspaceStore/useTaskCalendarActions.ts` adds an offline guard before listing or redirecting and maps a network `TypeError` to one plain sentence: `No connection. Reconnect, then press Connect to try again.` — `dda6d6a4a`. | Both tests pass; browser walk stayed on `/settings/` with the sentence and 0 errors. |
| `NETWORK-GAIN-LOSS-1-B` | Starting Cloud Drive OAuth PKCE sign-in while offline saved PKCE state and redirected away to a browser error. | `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx`: `keeps the page and says there is no connection when PKCE sign-in starts offline (NETWORK-GAIN-LOSS-1-B)` — failed before the fix (`onStartPkce` was called). | `src/components/CloudAppFolderSyncPanel.tsx` checks existing connectivity in `handleStartPkce`, shows `No connection. Reconnect, then press Connect to try again.` and returns before calling `onStartPkce` — `9a8daa87f`. | Test passes; no redirect or PKCE state write while offline. Not reachable in keeper UI because `cloud-sync` is hidden; verified by render test. |
| `NETWORK-GAIN-LOSS-1-C` | Weather drawer offline showed only the `Offline` badge; no plain connection sentence, no Retry, and Refresh was disabled. | `src/components/__tests__/weatherDrawer.render.test.tsx`: `shows one plain no-connection sentence and a Retry while offline, keeping the cached days (NETWORK-GAIN-LOSS-1-C)` — failed before the fix. | `src/components/BreedingCalendarPanel.tsx` shows `No connection. Saved forecast stays on this device; reconnect and press Retry.` and an enabled `Retry` button that calls the existing forecast refresh — `a0524ad6e`. | Test passes; browser walk showed the sentence, one enabled Retry button, and the sentence cleared after reconnect with 0 errors. |
| `NETWORK-GAIN-LOSS-1-D` | Three clean app loads/navigations within 60 seconds (for example repeated offline deep links while switching routes) tripped **Startup Recovery Guard — Crash-Loop Protection Activated** and purged the service worker/cache. Root cause: `crashLogger.ts` replaced the guard's `__PEDIGREE_MARK_BOOT_STABLE__` callback, so the guard's pending/crash markers were never cleared. | `src/storage/__tests__/bootGuardNetworkGainLoss.test.ts`: `clears pending, crash and pre-reload markers when the replaced callback runs (NETWORK-GAIN-LOSS-1-D)` — failed before the fix (`pedigree_pending_boot_ts` stayed set). | `public/boot/guard.js` wraps assignments to `__PEDIGREE_MARK_BOOT_STABLE__` with a property setter, so its marker cleanup runs before any replacement callback — `19ade18e3`. | Test passes; browser walk opened `/settings/` → `/breeding/` → `/herd/` → `/import-export/` offline in one tab with expected titles, 0 errors, no guard card, and no service-worker purge. |
| `NETWORK-GAIN-LOSS-1-E` — **open** | Airplane-mode/offline banner says `Offline Workspace Mode — all records saved locally on device.` with no plain "No connection" sentence and no Retry button. | Observation only; no red-first test added because the banner JSX is in boot-locked `src/App.tsx`. | Not fixed in this pass: `src/App.tsx` is in `BOOT_ENTRY_LOCK_CHECKSUMS` and the work order forbids touching boot-locked files. | Open; needs an owner-approved boot relock (or a non-boot banner slot) to add the plain sentence and Retry. |

### Phone walk repeated after fixes (390 x 844)

- Google Calendar offline connect: stayed on `/settings/`, body contains `No connection. Reconnect, then press Connect to try again.`, title `Settings — The Free Pedigree Project`, 0 page/console errors.
- Weather drawer offline after coordinates saved: body contains `No connection. Saved forecast stays on this device; reconnect and press Retry.`; 1 enabled `Retry` button; sentence gone and offline banner gone after reconnect; 0 errors.
- Offline deep links in one tab: `/settings/`, `/breeding/`, `/herd/`, `/import-export/` all opened with expected titles and 0 page/console errors; no crash-loop guard card.
- Offline animal save from the earlier walk: toast `Net Gain Offline (No ID) saved.`, 0 errors (unchanged by these fixes).
- Airplane mode on/off and background-tab signal drop: page stays usable, banner toggles with connection, 0 errors; banner wording/Retry remains `-E`.
- Reconnect clears the offline state without a manual reload.

### Checks run

| Command | Result |
| --- | --- |
| `npx vitest run` on 6 files (`taskCalendarActionsResiduals`, `cloudAppFolderSync`, `CloudAppFolderSyncPanel`, `weatherDrawer.render`, `bootGuardNetworkGainLoss`, `launchIntroGuard`) | Exit 0; 6 files / 89 tests passed after fixes (red runs recorded above: 4 failing tests before fixes). |
| `npx tsc --noEmit` | Exit 0. |
| `npm run build` | Exit 0. |
| `npm run verify:chunks` | Exit 0; boot closure 25 chunks / 1,213 KiB of 1,213 KiB budget; precache 129 entries / 4,570 KiB. |
| `npm run verify:gates` | Run before landing; `verify:knowledge-base` regenerated by `npm run knowledge:write`, `audit:docs -- --check` and `verify:agent-doc-links` pass after linking this page from `docs/README.md`. |

### Housekeeping

- **Removed:** all untracked scratch walk/probe scripts in the repo root (`.netgain-*.mjs`), temporary logs and probe output under `/tmp/netgain`, and the local loopback static server process. Chat branch working tree left clean; no temporary worktree created.
- **Kept:** the new plan and its index update, the 4 fix commits with their red-first tests, this findings page, the plan defect rows, and the generated `KNOWLEDGE_BASE.md` / plan index renders required by the gates.
- **Why:** the scratch scripts were only walk harnesses; the tests and findings page are the proof a reader can rerun. No gate, ceiling, bundle budget, decision row or master prompt was changed, and the live repo was not touched.

## PART 2 — FOR AI / DEVELOPERS

- Defect ids and commits: `NETWORK-GAIN-LOSS-1-A` = `dda6d6a4a`, `-B` = `9a8daa87f`, `-C` = `a0524ad6e`, `-D` = `19ade18e3`; `-E` remains open.
- Red-first order: each test was written and run against the unfixed code before its fix commit; the failing assertion is named in the commit message and the defect table above.
- Boot budget was held at 1,213 KiB by keeping the Google offline guard compact (one shared constant and a `TypeError` check in the boot chunk) and moving the Cloud Drive PKCE guard into the lazy panel instead of the boot chunk. `scripts/chunk-budget.json` was not changed.
- Why `-D` lives in `public/boot/guard.js`: the guard defines `__PEDIGREE_MARK_BOOT_STABLE__`, then `src/storage/crashLogger.ts` overwrites it at startup. A property setter keeps the guard's marker cleanup under the replacement callback without touching boot-locked files or adding boot-chunk bytes.
- Remaining `[TODO]` plan rows: CSV import mid-loss, backup restore mid-loss, photo add mid-loss, OCR/feed mid-loss, background update walk, Wi-Fi→cellular switch, slow/flaky timeout, captive portal actions, sleep wake, breeding/weight/task offline saves, and `-E`.
