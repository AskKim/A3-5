<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Click-Through Audit | 2026-12-12T22:05:00Z | freebuff | 0.1.0-alpha.3@d526f8d8

SCORE: 67 (2 of 3 journeys passed)
BROWSER: ok | build dist/ served from a fresh copy on a loopback port by `npm run verify:click-through`
JOURNEYS: first-run=FAIL add-record=PASS edit-record=PASS
SEVERITY: crit=0,high=1,med=0,low=0,info=0
[HIGH] first-run — `JOURNEY first-run FAIL — Error: after setup the app showed "All Species — The Free
Pedigree Project" instead of the Dashboard`. A fresh profile finished Getting Started on its documented
defaults (blank name, Rabbit, empty workspace) and the app landed on **All Species**, not on the species
Dashboard the journey expects. The app's own startup rule agrees with the screen it showed:
`resolveStartupLanding` in `src/hooks/workspaceStore/useStartupHydration.ts` starts from `route: 'home'`
and only chooses `dashboard` when a deep link or a pinned landing species asks for it. So this is not a
render bug and not a flaky gate: the journey and the product disagree about where a brand-new user lands.
Closing it needs one decision, not a code edit — either the landing after setup becomes the Dashboard
(then `resolveStartupLanding` changes and its unit tests move with it), or the journey's expectation is
the stale half and the gate should expect All Species. Both are product calls, so neither is taken here.
PASS: add-record — `?route=herd` → Add Rabbit → name → Save Rabbit → the row is visible → reload → the
row is still visible.
PASS: edit-record — a seed rabbit is added, its row opened, `Edit Details` pressed, the name changed,
saved, and the new name is still there after a reload.
SCOPE: 3 of 3 journeys driven, browser yes — headless Chromium against `dist/`, each journey in its own
context.
