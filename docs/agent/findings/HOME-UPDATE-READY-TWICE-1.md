SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# HOME-UPDATE-READY-TWICE-1 — Home shows two App Update Ready notices after Manual Offline Mode turns off

## PART 1 — FOR HUMANS

Home showed two App Update Ready notices at once after Manual Offline Mode turned off, because Home ran its own update check beside the app-wide one. The fix removes Home's duplicate check and banner.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-26
**Status:** fixed 2026-12-26.
**Repo:** `AskKim/A3-5`, base `origin/main` `c76c8a803`
**Build walked:** production build A, entry `assets/index-C3OFgJxo.js`, `builtAt` `2026-12-26T23:11:29.194Z`, `commit` `c76c8a80`, `dev: false`.
**Marker builds:** same-origin scratch build B, entry `assets/index-DrXPwCjR.js`, `builtAt` `2026-12-26T23:11:41.200Z`, `commit` `b44b0002`, title `All Species (second build)`; scratch build C, entry `assets/index-Cb6MeZ4-.js`, `builtAt` `2026-12-26T23:19:22.857Z`, `commit` `b44b0003`, title `All Species (third build)`.
**Device and screen:** Cloud preview browser, Chrome/158 UA, viewport 390 × 844, fresh profile, one tab, same-origin static server on port 3006 with `Cache-Control: no-store`.
**What `/build.json` said:** at `23:14:53.892Z`, `{"entry":"assets/index-DrXPwCjR.js","appVersion":"0.1.0-alpha.4","builtAt":"2026-12-26T23:11:41.200Z","commit":"b44b0002","dev":false}`; at `23:19:56.394Z`, `{"entry":"assets/index-Cb6MeZ4-.js","appVersion":"0.1.0-alpha.4","builtAt":"2026-12-26T23:19:22.857Z","commit":"b44b0003","dev":false}`. Earlier at `23:11:29.194Z` build A's manifest was `entry assets/index-C3OFgJxo.js`, `commit c76c8a80`, `builtAt 2026-12-26T23:11:29.194Z`.

## What happens

With Manual Offline Mode ON, newer builds did not update the app on either Settings or Home: each screen waited longer than the 15-second check interval, the entry stayed build A (or B on the second pass), the server log recorded 0 browser requests, and no update notice appeared.

With Manual Offline Mode turned off on Settings, the app-wide notice worked once: one `App Update Ready` banner with one `Apply Update & Reload` button appeared, one tap loaded the newer entry, and no notice appeared during the next 21 seconds.

On Home, the same switch-off showed **two identical update notices at the same time**. After build C was deployed with the switch on and then the switch was turned off, Home showed two `App Update Ready` headings and two `Apply Update & Reload` buttons:

- `23:20:54.886Z` — `Disable Manual Offline Mode` clicked on Settings; status became `Online & Reachable`; entry stayed build B.
- `23:20:56.111Z` — returned to Home (`/`), title `All Species (second build) — The Free Pedigree Project`, entry `assets/index-DrXPwCjR.js`.
- `23:20:58.999Z` — server log: `GET /build.json?_=1798327263946` (the app-wide deployed-build timer).
- `23:21:04.925Z` — first observation of `App Update Ready` + `Apply Update & Reload` (one notice, one button).
- `23:21:11.944Z` — server log: `GET /build.json?_=1798327277549` (Home's own 15-second check).
- `23:21:20.008Z` — Home DOM: two `App Update Ready` headings and two `Apply Update & Reload` buttons (`readyCount: 2`, `applyBtns: 2`), still on build B.

One tap on one of the two buttons at `23:22:00.687Z` applied build C once at `23:22:02.985Z` (`All Species (third build)`); a 19-second wait afterwards kept build C and showed no notice. The defect is the duplicate notice on Home, not a second update.

## Cause

`src/components/HomeSpeciesScreen.tsx` runs its own 15-second `fetch('/build.json')` check and renders its own `App Update Ready` banner with an `Apply Update & Reload` button. The app-wide updater in `src/storage/pwaUpdateManager.ts` and the banner in `src/App.tsx` also detects the same deployed build and renders the same banner and button. On Home after Manual Offline Mode turns off, both checks fire and both banners show together.

## Follow-up — fixed (2026-12-26)

**Change.** Home no longer runs its own update check or renders its own update banner. `src/components/HomeSpeciesScreen.tsx` no longer has the 15-second `/build.json` effect, the `updateReady` / `applyingUpdate` state, `applyHomeUpdate`, or the duplicate notice JSX. The app-wide updater in `src/storage/pwaUpdateManager.ts` and the `src/App.tsx` banner remain the one owner of the notice and the one `Apply Update & Reload` action. Home still gets the notice from the app-wide 15-second deployed-build check while open.

**Walk (390 × 844, fresh profile, Manual Offline Mode ON then OFF).** Walk build A: entry `assets/index-Cr_qHSyk.js`, `commit f0386d0f`, `builtAt 2026-12-26T23:30:15.079Z`, `dev false`. Marker build B: entry `assets/index-CQqi_BC6.js`, `commit f0386d0fd`, `builtAt 2026-12-26T23:30:18.257Z`, title `All Species (second build)`. Marker build C: entry `assets/index-mKRAsUbK.js`, `commit f0386d0fe`, `builtAt 2026-12-26T23:30:21.212Z`, title `All Species (third build)`.

- `23:31:47.751Z` — build B deployed while Home was open with Manual Offline Mode ON; `/build.json` said build B.
- `23:31:56.433Z`–`23:32:14.938Z` — Home waited 18.5 s: entry stayed build A, pill stayed, no update notice, 0 browser requests (server log only the manual `curl`).
- `23:32:40.042Z` — `Disable Manual Offline Mode` clicked; status `Online & Reachable`; pill gone.
- `23:32:47.878Z` — server log `GET /build.json?_=...`; `23:32:48.126Z` — one `App Update Ready` notice with one `Apply Update & Reload` button (6.8 s after switch off; 8.1 s after returning Home). The count stayed 1 through `23:33:17.741Z` (past the 15-second Home check window).
- `23:33:17.741Z` — one tap on the one button; build B loaded at `23:33:20.244Z`; 19 s later title `All Species (second build)`, entry build B, 0 notices, one active B worker, precache 120 entries.
- `23:34:04.769Z` — build C deployed while Home was open and online; server fetched `/build.json?_=...` at `23:34:05.667Z`; one `App Update Ready` notice with one button was confirmed by `23:34:14.322Z` (under 15 s; entry still build B). Home still gets a fresh notice within about 15 s while open.

**Checks.** `npx tsc --noEmit` PASS; `homeSpeciesScreenFlows.render.test.tsx`, `homeBannerCalm.render.test.tsx` and `photoHomeMigration.render.test.tsx` 65/65 PASS; `npm run verify:gates` PASS; `npm run verify:live-docs` PASS; `npm run verify:landing-tree` PASS. No gate, ceiling, budget, dependency, deploy file, prompt or protected file changed.
