SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# HOME-UPDATE-READY-TWICE-1 — Home shows two App Update Ready notices after Manual Offline Mode turns off

**Date:** 2026-12-26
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

## Next job

Remove the separate Home update banner/check or hide it when the app-wide update notice is already shown, so Home shows one `App Update Ready` notice with one one-tap apply path. The existing keeper words and button label can stay unchanged.

## Checks run

`npm run verify:gates` and `npm run verify:live-docs` (plus the docs checks required by the gates). No app code, copy, test, gate, ceiling, budget, dependency, deploy file, prompt or protected file changed.
