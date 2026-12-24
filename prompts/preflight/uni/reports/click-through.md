<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Click-Through Audit | 2026-12-24T16:25:00Z | freebuff | main@194e1f9e4

SCORE: 100 (3 of 3 journeys passed)
BROWSER: ok | build dist/ 8,136,193 bytes, served from a fresh copy on a loopback port by `npm run verify:click-through`
JOURNEYS: first-run=PASS add-record=PASS edit-record=PASS
SEVERITY: crit=0,high=0,med=0,low=0,info=0
[HIGH] FIXED first-run — a fresh profile finished Getting Started (blank name, Rabbit, empty workspace) and landed on **All Species** instead of the Dashboard (`JOURNEY first-run FAIL — Error: after setup the app showed "All Species — The Free Pedigree Project" instead of the Dashboard`). The first-run hold kept the shell on Home while setup was open and dropped the requested screen. Fix: `src/hooks/workspaceStore/useStartupHydration.ts:625-645` stores `pendingSetupRoute` in history state when a deep link or route request differs from the held landing; `src/hooks/workspaceStore/useSpeciesDataActions.ts:661-667` opens that pending route on setup completion, or `dashboard` from the root, then clears it (`setRoute` widened to `WorkspaceRoute`). Tests: `src/hooks/__tests__/speciesDataActionsResiduals.test.ts:395-402`, `src/hooks/__tests__/startupHydrationArms.test.ts:477`. Landed: fix `b476bdefe`, merge `194e1f9e4`.
[HIGH] FIXED first-run gate title — the journey waited for tab title `Dashboard`, but the dashboard route's current title is `Species Hub` (`ROUTE_TITLES.dashboard` at `src/hooks/workspaceStore/workspaceRoutes.ts:64`). Fix: `scripts/click-through-browser.ts:140-144` now settles on and expects `Species Hub`, with the error naming both the screen and its tab title. Landed: fix `b476bdefe`, merge `194e1f9e4`.
PASS: first-run — fresh profile finishes Getting Started on its documented defaults and lands on the Dashboard (`Species Hub`) with rendered text.
PASS: add-record — `?route=herd` → `Add Rabbit` → name → `Save Rabbit` → row visible → reload → row still visible. `?route=herd` now opens Herd after setup as requested.
PASS: edit-record — seed rabbit added, row opened, `Edit Details` pressed, renamed, saved, reloaded, and the edited name is still on the page. One earlier post-landing run hit a transient headless `page.reload: net::ERR_ABORTED`; an immediate rerun passed 3 of 3.
SCOPE: 3 of 3 journeys driven, browser yes — headless Chromium against `dist/`, each journey in its own browser context. Post-fix checks: `npm run build` PASS, `npm run verify:click-through` PASS 3/3 on main@194e1f9e4, focused startup/actions/first-run tests 93/93 PASS, `npm run verify:gates` PASS, `verify:bundle-budget` both directions PASS (dev largest chunk 371 KiB of 371 KiB ceiling).
