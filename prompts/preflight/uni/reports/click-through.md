<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Click-Through Audit | 2026-12-24T20:34:00Z | freebuff | preflight-alpha4-sweep-2026-12-24@6344e6f86

SCORE: 67 (2 of 3 journeys passed)
BROWSER: ok | build dist/ 8,136,746 bytes (185 files), root build served from a loopback port by `npm run verify:click-through`
JOURNEYS: first-run=FAIL add-record=PASS edit-record=PASS
SEVERITY: crit=0,high=1,med=0,low=0,info=0
[HIGH] first-run FAIL — `JOURNEY first-run FAIL — Error: after setup the app showed "All Species — The Free Pedigree Project" instead of the Dashboard (Species Hub)`. Commit `38eace21d` ("fix(onboarding): land on Home after Getting Started finishes") changed `completeGettingStartedAction` (`src/hooks/workspaceStore/useSpeciesDataActions.ts:666`) to set route `home` instead of `dashboard` when no pending route exists. The app now lands on Home (`ROUTE_TITLES.home = 'All Species'`, `src/hooks/workspaceStore/workspaceRoutes.ts:63`), while `scripts/click-through-browser.ts:142-144` still waits for and requires `Species Hub` (`ROUTE_TITLES.dashboard`). Either the onboarding landing choice or the gate expectation must change; this report fixes nothing. `Explain it like I'm 5:` after setup the app now stays on the first page, but the test still checks that it moved to the dashboard.
PASS: add-record — `?route=herd` → `Add Rabbit` → name → `Save Rabbit` → row visible → reload → row still visible.
PASS: edit-record — a fresh profile adds a seed rabbit, opens its row, presses `Edit Details`, renames it, saves, reloads, and the edited name is still on the page.
SCOPE: 3 of 3 journeys driven, browser yes — headless Chromium against `dist/`, each journey in its own browser context. `npm run verify:click-through` exited 1: 1 of 3 journey(s) failed. `npm run build` exited 0 at `6344e6f86` (precache 122 entries / 4,645.04 KiB, entry `assets/index-gEZ8u-9-.js`). No source, test, gate, config or workflow changed.

## Files Changed
`prompts/preflight/uni/reports/click-through.md`, `prompts/preflight/uni/reports/_triage.md`
