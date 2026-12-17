SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1 — network gain and loss on a 390 x 844 phone — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Kim asked whether A3-5 was tested for every way the app can gain or lose network, and whether it panics when that happens. This page records the phone walk at **390 x 844** (mobile + touch, service workers allowed) on the production keeper build served from `dist/` on a loopback server, online and offline, before and after the fixes across two passes.

**Short answer — second pass landed; one case and one observation remain.** Pass one fixed `NETWORK-GAIN-LOSS-1-A` (Google Calendar connect offline), `-B` (Cloud Drive PKCE offline), `-C` (weather drawer offline sentence and Retry) and `-D` (false crash-loop guard on consecutive offline deep links). Pass two rebased on fresh `origin/main` `bdc8a1fa9`, found no new Bea commit on this work order, left `-E` untouched with Bea for a ruling, walked the left cases at 390 x 844, and fixed two new defects:

- `NETWORK-GAIN-LOSS-1-F` — a captive portal that answers weather fetch with HTTP 200 HTML produced the raw JSON parse error `Unexpected token '<', "<html><body"... is not valid JSON`. It now shows `Could not reach Open-Meteo — check your internet connection and try again.` with a Retry button.
- `NETWORK-GAIN-LOSS-1-G` — a slow or flaky weather fetch that timed out while online showed the timeout sentence but no Retry button. A Retry button now appears after an online timeout or failure as well as offline.

Still left: the background-update offline-banner walk (a modified `sw.js` installed and activated in the keeper build without presenting a waiting-update banner) and open defect `-E` (offline banner wording/Retry, boot-locked `src/App.tsx`, with Bea for a ruling). OCR and feed are hidden and absent from the keeper build, so weather fetch covered the fetch half of that case.

### Build stamp beside the walks

| Item | Value |
| --- | --- |
| Fresh `origin/main` at start of pass two | `bdc8a1fa9` (same tip as pass one merge; no Bea commit on this work order) |
| Pass-one fix commits | `dda6d6a4a` (A), `9a8daa87f` (B), `a0524ad6e` (C), `19ade18e3` (D) |
| Pass-two fix commits | `ada19a2f0` (F), `d5251bca3` (G) |
| Queue branch pass two | `queue-1797548263000-netgain2` |
| Build | `npm run build`, keeper build, base `/`; boot closure 25 chunks / 1,213 KiB |
| Browser | Playwright Chromium headless, `isMobile: true`, `hasTouch: true`, `serviceWorkers: 'allow'`, timezone `America/Chicago` |
| Server | `node /tmp/netgain/server.mjs` serving `dist/` on `127.0.0.1:43210` |
| Workspace | Sample Rabbit onboarding once online, service worker controlling, then online/offline toggles with `context.setOffline` |

### The 15 cases

| # | Case | 390 x 844 online and offline walk | Result |
| --- | --- | --- | --- |
| 1 | Cold start fully offline | Pass one: SW installed online through onboarding; offline reload of `/` opened the app; fresh offline contexts opened `/settings/`, `/breeding/`, `/herd/`, `/import-export/`, `/tasks/`. Repeated offline navigation in one tab passes after `-D`. | **Pass** |
| 2 | Signal lost mid save (animal, breeding, weight, task) | Pass one: animal save offline showed `Net Gain Offline (No ID) saved.`, 0 errors. Pass two, all offline: breeding showed `Logged Copper Creek Firestorm × Cinnamon Hollow Ember and cascaded 6 chores.`; weight showed `Weight Check logged.` and `Weights & Care Journal (1 entry)`; task showed `Chore saved.` and kept `Net Gain Offline Chore` in the list; 0 errors. | **Pass** |
| 3 | Signal lost mid CSV import | Pass two, offline on `/import-export/`: chose the exported Herd Records CSV through the hidden CSV input; preview offered `Merge 293 Animals Into This App`; commit showed `Spreadsheet & JSON Pedigree Importer import complete: 293 rows matched to animals already in your herd; no new animals added.` and `Import worked. Every row in this file already exists in your herd.`; 0 errors. | **Pass** |
| 4 | Signal lost mid backup restore | Pass two, offline on `/import-export/`: fed a downloaded full JSON backup to `Merge (.JSON / .ZIP)`; inspector offered `Confirm & Merge Into App Data`; restore showed `UUID/Timestamp sync complete: +0 added, 0 updated, 293 kept the copy already here, 1 photos merged.`; 0 errors. | **Pass** |
| 5 | Signal lost mid photo add or upload | Pass two, offline on Cinnamon Hollow Ember: `+ Add Photos` accepted a 1x1 PNG through the `image/*` input; photo optimized and saved with `Added 1 photo to Cinnamon Hollow Ember.` and `Animal Photos (1)`; 0 errors. | **Pass** |
| 6 | Signal lost mid OCR or feed/weather fetch | Pass one: weather offline failed before `-C` and passes after. Pass two: weather fetch timed out cleanly (G) and treated a captive-portal HTML page as no connection (F). `ocr-parser` is hidden and absent from the keeper build (`pedigree-ocr-scanner` in 0 dist chunks); `/feed/` returns `Page not found` in the keeper build. Weather fetch is the walked fetch path. | **Pass (weather); OCR and feed hidden in keeper build** |
| 7 | Signal lost during a background update | Source review: `src/storage/pwaUpdateManager.ts` has offline guards (`getEffectiveOnlineStatus`), `APPLY_UPDATE_OFFLINE_MESSAGE` and apply-timeout handling. Pass two tried a live update by appending a comment to `dist/sw.js` and calling `registration.update()`; the new worker installed and activated without the waiting-update banner appearing in the keeper build, so the offline banner state itself was not walked. | **Left** |
| 8 | Reconnect after a long offline stretch | Toggled back online after offline steps: the offline banner disappeared and the weather drawer's offline sentence cleared without a reload; page stayed on its route with 0 errors. A multi-hour stretch was not simulated. | **Pass (toggle reconnect)** |
| 9 | Wi-Fi to cellular switch | Pass two: simulated by changing `navigator.connection` to `cellular` and firing `online` while on `/breeding/`; title stayed `Breeding — The Free Pedigree Project`, no offline banner appeared, 0 errors. | **Pass (simulated)** |
| 10 | Airplane mode on and off | Offline: app stayed usable and the banner appeared; online again: banner cleared and page stayed usable. The banner has no plain "No connection" sentence and no Retry button — open defect `-E`, left untouched with Bea for a ruling. | **Pass with open defect `-E`** |
| 11 | Slow or flaky signal that times out | Pass two: blocked `open-meteo.com` for 8s so the 6s AbortController fired while online. Before `-G`: timeout sentence shown, no Retry button. After `-G`: `Weather forecast request timed out after 6 seconds.` plus one enabled `Retry`, no raw error, 0 errors. | **Fail → Pass (G)** |
| 12 | Captive portal (Wi-Fi, no internet) | Pass two: open-meteo returned HTTP 200 HTML `Sign in to Wi-Fi` while `navigator.onLine` stayed true. Before `-F`: raw `Unexpected token '<', "<html><bod"... is not valid JSON`. After `-F`: `Could not reach Open-Meteo — check your internet connection and try again.` plus Retry, no raw error, 0 errors. Earlier `/settings/` external-request block also stayed usable. | **Fail → Pass (F)** |
| 13 | Phone wake after sleep with a stale connection | Pass two: froze the page with CDP `Page.setWebLifecycleState` while offline, then thawed and restored the network; page returned on `/breeding/` with the offline banner gone and 0 errors. OS-level sleep was not available in headless Chromium. | **Pass (simulated frozen page)** |
| 14 | App in a background tab while signal drops | Pass one: simulated `visibilitychange` to hidden, dropped signal, then restored; page stayed usable, offline banner appeared and cleared online, 0 errors. | **Pass (simulated)** |
| 15 | Google Calendar connect and Drive sync offline | Pass one: before `-A`, Google Calendar Connect went to `chrome-error://chromewebdata/`; after `-A`, clicking Connect offline stayed on `/settings/` with `No connection. Reconnect, then press Connect to try again.` and 0 errors. Cloud Drive PKCE: before `-B`, `startCloudOAuthPkceRedirect` redirected away; after `-B`, the panel stays and shows the plain sentence. The Cloud Drive panel is hidden by the keeper module hider (`cloud-sync`), so Drive was verified by component test, not a keeper-UI walk. | **Fail → Pass (A, B); Drive by unit test only** |

### Defects and fixes (each its own row)

| Defect ID | What panicked before the fix | Red-first failing check | Fix (commit) | After the fix |
| --- | --- | --- | --- | --- |
| `NETWORK-GAIN-LOSS-1-A` | Pressing **Connect Google Calendar** offline navigated the app to the Chrome raw error page, or showed raw `Failed to fetch`. | `src/hooks/__tests__/taskCalendarActionsResiduals.test.ts`: both Google offline cases failed before the fix. | `src/hooks/workspaceStore/useTaskCalendarActions.ts` adds an offline guard and maps a network `TypeError` to one plain sentence — `dda6d6a4a`. | Tests pass; browser stayed on `/settings/` with the sentence and 0 errors. |
| `NETWORK-GAIN-LOSS-1-B` | Cloud Drive OAuth PKCE sign-in offline saved PKCE state and redirected away. | `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx`: PKCE offline case failed before the fix. | `src/components/CloudAppFolderSyncPanel.tsx` checks connectivity in `handleStartPkce`, shows the plain sentence and returns before `onStartPkce` — `9a8daa87f`. | Test passes; no redirect or PKCE state write offline. Hidden in keeper UI; verified by render test. |
| `NETWORK-GAIN-LOSS-1-C` | Weather drawer offline showed only the `Offline` badge; no plain sentence, no Retry, Refresh disabled. | `src/components/__tests__/weatherDrawer.render.test.tsx`: offline case failed before the fix. | `src/components/BreedingCalendarPanel.tsx` shows `No connection. Saved forecast stays on this device; reconnect and press Retry.` and an enabled Retry — `a0524ad6e`. | Test passes; browser showed sentence and enabled Retry, cleared after reconnect, 0 errors. |
| `NETWORK-GAIN-LOSS-1-D` | Three clean app loads within 60 seconds (for example repeated offline deep links) tripped the Startup Recovery Guard and purged the SW/cache. | `src/storage/__tests__/bootGuardNetworkGainLoss.test.ts`: red before fix (`pedigree_pending_boot_ts` stayed set). | `public/boot/guard.js` wraps assignments to `__PEDIGREE_MARK_BOOT_STABLE__` with a setter so its marker cleanup runs before the crashLogger replacement — `19ade18e3`. | Test passes; four consecutive offline deep links in one tab pass with 0 errors, no guard card, no SW purge. |
| `NETWORK-GAIN-LOSS-1-F` | Captive portal returned HTTP 200 HTML for the weather API while `navigator.onLine` stayed true; drawer and location lookup showed the raw JSON parse error. | `src/storage/__tests__/weatherForecast.test.ts`: captive-portal HTML case failed before the fix (`Unexpected token '<' ...` returned instead of the plain connection sentence). | `src/storage/weatherForecast.ts` maps `SyntaxError` and JSON/HTML parse messages in `describeWeatherRequestFailure` to `Could not reach Open-Meteo — check your internet connection and try again.` — `ada19a2f0`. | Test passes; browser with 200 HTML showed the plain connection sentence and Retry, no raw error, 0 errors. |
| `NETWORK-GAIN-LOSS-1-G` | Slow/flaky weather fetch timed out while online; timeout sentence showed, but no Retry button appeared while online. | `src/components/__tests__/weatherDrawer.render.test.tsx`: timeout case failed before the fix (`Unable to find ... role "button" and name "Retry"`). | `src/components/BreedingCalendarPanel.tsx` tracks a failed forecast (`weatherFailed`) and shows an enabled Retry after any non-live forecast result as well as offline — `d5251bca3`. | Test passes; browser timeout showed the sentence and one enabled Retry, no raw error, 0 errors. |
| `NETWORK-GAIN-LOSS-1-E` — **open** | Airplane-mode/offline banner says `Offline Workspace Mode — all records saved locally on device.` with no plain "No connection" sentence and no Retry button. | Observation only; `src/App.tsx` is boot-locked and `-E` is with Bea for a ruling. | Not fixed in this pass; left untouched as instructed. | Open; needs a ruling before touching boot-locked `src/App.tsx`. |

### Phone walk repeated after fixes (390 x 844)

- Pass one after A–D: Google Calendar connect offline stayed on `/settings/` with the plain sentence; weather offline showed sentence and Retry and cleared on reconnect; four consecutive offline deep links passed; 0 errors.
- Pass two after F–G:
  - Slow weather timeout (8s blocked route): body contains `Weather forecast request timed out after 6 seconds.`, `Retry` visible and enabled, no `Unexpected token`/`Failed to fetch`, 0 page or console errors.
  - Captive portal (200 HTML): body contains `Could not reach Open-Meteo — check your internet connection and try again.`, no raw JSON parse text, Retry visible, 0 errors.
  - Offline task save: `Chore saved.`, `Net Gain Offline Chore` listed, 0 errors.
  - Offline weight save: `Weight Check logged.`, journal `Weights & Care Journal (1 entry)`, 0 errors.
  - Offline breeding save: `Logged Copper Creek Firestorm × Cinnamon Hollow Ember and cascaded 6 chores.`, ledger `Rabbit Breeding & Kindling Ledger (4)`, 0 errors.
  - Offline photo add: `Added 1 photo to Cinnamon Hollow Ember.`, `Animal Photos (1)`, 0 errors.
  - Offline CSV import: `Merge 293 Animals Into This App` → import complete receipt and `Import worked...`, 0 errors.
  - Offline backup restore: `Confirm & Merge Into App Data` → `UUID/Timestamp sync complete: +0 added, 0 updated, 293 kept the copy already here, 1 photos merged.`, 0 errors.
  - Offline reconnect: banner gone after network returned.
  - Simulated Wi-Fi→cellular, frozen wake and hidden background tab: page stayed usable with 0 errors.

### Checks run

| Command | Result |
| --- | --- |
| `npx vitest run src/storage/__tests__/weatherForecast.test.ts src/components/__tests__/weatherDrawer.render.test.tsx` | Exit 0 after fixes; 2 files / 21 tests passed. Red run before fixes: 2 tests failed (`turns a captive-portal HTML page...`, `shows a Retry button...`). |
| `npx tsc --noEmit` | Exit 0. |
| `npm run build` | Exit 0. |
| `npm run verify:chunks` | Exit 0; boot closure 25 chunks / 1,213 KiB of 1,213 KiB budget; precache 129 entries / 4,570 KiB. |
| `npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | Run before landing; see landing record in the plan. |

### Housekeeping

- **Removed:** all pass-two scratch walk/probe scripts in the repo root (`.netgain-*.mjs`), temporary walk logs and probe outputs under `/tmp/netgain`, the temporary claim marker (claim branch mismatch; removed so `plan-claim reconcile` is clean and the plan stays open for handoff), and the local loopback static server process. Working tree left clean; no temporary worktree created.
- **Kept:** pass-one commits A–D, pass-two commits F and G with their red-first tests, the plan and findings page updates, this page's link in `docs/README.md`, and generated `KNOWLEDGE_BASE.md` / plan index renders required by the gates.
- **Why:** the scratch scripts were only walk harnesses; the tests and findings page are the proof a reader can rerun. `-E` was left alone because it is with Bea and boot-locked; no gate, ceiling, bundle budget, decision row or master prompt was changed, and the live repo was not touched. This queue branch was created fresh from `origin/main` `bdc8a1fa9`; nothing Bea landed was reverted because nothing new was on `main`.

## PART 2 — FOR AI / DEVELOPERS

- Defect ids and commits: `NETWORK-GAIN-LOSS-1-A` = `dda6d6a4a`, `-B` = `9a8daa87f`, `-C` = `a0524ad6e`, `-D` = `19ade18e3`, `-F` = `ada19a2f0`, `-G` = `d5251bca3`; `-E` remains open with Bea.
- Red-first order: each new test was written and run against the unfixed code before its fix commit; the failing assertion is named in the commit message and the defect table above.
- Boot budget was held at 1,213 KiB; the pass-two fixes are in lazy/weather modules and did not change the boot closure size. `scripts/chunk-budget.json` was not changed.
- `NETWORK-GAIN-LOSS-1-F` catches `SyntaxError` plus JSON/HTML parse messages in `describeWeatherRequestFailure`, covering both `fetchWeeklyWeatherForecast` and `searchWeatherLocations` on a captive portal.
- `NETWORK-GAIN-LOSS-1-G` adds `weatherFailed` state in `BreedingCalendarPanel`; Retry renders when `!isOnline || weatherFailed` and is disabled while `forecastFetchLock.isSubmitting`.
- Remaining `[TODO]` plan rows: background update mid-signal-loss walk and `NETWORK-GAIN-LOSS-1-E`.
