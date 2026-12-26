SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — keeper walk: Species Dashboard, 2026-12-26

**Last-Edited Timestamp:** 2026-12-26
**Job:** walk the Species Dashboard on `AskKim/A3-5` fresh `origin/main` at 390 × 844 touch and 1280 × 800 keeper build — empty workspace, small herd of 3 rabbits of two species, sample herd, a species with no weights yet and a long species name — open the dashboard from every door, fix cheap copy, reachability and silent-failure rows only.
**Base:** `AskKim/A3-5` `origin/main` `0bb474ab2`, `packages/engine` at `c169fd1`.
**Branch:** `walk/species-dashboard-2026-12-26`.
**Findings page:** `docs/agent/findings/KEEPER_WALK_SPECIES_DASHBOARD_2026-12-26.md`.
**Screenshots:** `docs/agent/state/keeper-walk-species-dashboard-2026-12-26/` (42 PNG files).

## PART 1 — FOR HUMANS

### Result

16 numbered rows on the findings page: 3 fixed, 8 open (design, data-model or existing owner calls), 5 pass rows. Screenshots saved under the dated folder; no dependency, prompt, `AGENTS.md`, scorecard, deploy file, budget or keep-off list changed.

| Row | Surface | Outcome |
| --- | --- | --- |
| 1 | Tasks Gantt toggle title names hidden LAN P2P Sync | Fixed `e37a1bed5` with red-first test in `cagesHiddenModule.render.test.tsx`. |
| 2 | Tasks heading clips a long species name at 390 and 1280 | Fixed `c4603e511`; heading wraps in full, browser-measured at both widths. |
| 3 | Sample Kindlings tile `2 active` vs Home `Gestations 1` | Open — existing `decision-dashboard-kindlings-active-count`. |
| 4 | Closed species select clips a long species name at 390 | Open — design call on the native select. |
| 5 | Pulse strip wraps a long species name into a tall narrow column at 390 | Open — layout call. |
| 6 | Gantt lane labels squeezed at 390 | Open — design call on the phone Gantt layout. |
| 7 | Migrate dialog heading clips at 390 | Open — dialog heading layout/wording call. |
| 8 | Hub / Dashboard / Species Dashboard naming on one screen | Open — existing owner calls N4 and N11. |
| 9 | Tasks filter resets to Open on return | Open — existing `decision-dashboard-task-filter-remember`. |
| 10 | Task delete gives no notice, old save notice stays | Open — existing `decision-tasks-delete-notice` and `decision-tasks-open-filter-empty-copy`. |
| 11 | A species with no weights yet | Pass — no invented weight, Bench shows 0 / 2 logged, editor shows "Use main setting". |
| 12 | Doors, reachability, 44 px controls, no off-edge | Pass — every door reaches `/dashboard/`, all controls at least 44 px at both widths, no page-level horizontal overflow. |
| 13 | Empty states name the next step | Pass — hub, Tasks open/Done/Gantt, breedings empty. |
| 14 | Numbers against entered herd data | Pass — counts match except row 3. |
| 15 | Silent failures | Pass — none; 0 console/page errors. |
| 16 | Migrate preview/confirm counts say "1 photos" and other plural-one nouns | Fixed `c32150b66` with test in `photoHomeMigration.render.test.tsx`. |

### What the keeper sees

- Empty workspace: "No rabbit records are logged yet" hub with `Add Rabbit`, `Add sample data`, `Open Rabbit Memo Pad` and `Tasks`.
- Small herd (Rabbit 2, Guinea Pig 1, all unweighed; 0 tasks, 0 breedings): both species hubs and the custom long-name species hub; Bench queue 2 animals, 0 / 2 logged.
- Sample Rabbit herd: 293 total / 11 active, Kindlings 2 active, Open Tasks 5, Done 2, SAMPLE · 327; add 2 own rabbits on top gives 295 (13 active), Delete All 329; remove sample gives 2 (2 active) with "Deleted Rabbit testing data (293 sample animals, 327 total testing records)."
- Long custom species name (76 characters): saves, headings and all buttons wrap; open rows 2, 4 and 5 were the clipped or tall spots.

## PART 2 — FOR AI / DEVELOPERS

### Build and checks

- Walked build: keeper `npm run build` on base `0bb474ab2`, entry `assets/index-CpKgF_ir.js`, precache 121 entries / 4660.45 KiB.
- After-fix build (rows 1 and 2): entry `assets/index-BwY6UBHj.js`; long-species profile at 390 and 1280 confirmed Gantt title "Interactive Scheduler Gantt" and Tasks heading wrapped with scrollWidth equal to clientWidth; Migrate dialog photographed at 390.
- Final build (all three fixes): entry `assets/index-CUGobaYJ.js`, precache 121 entries / 4660.74 KiB.
- `npx tsc --noEmit` — PASS.
- Focused tests (`cagesHiddenModule.render.test.tsx`, `speciesDashboardHub.render.test.tsx`, `photoHomeMigration.render.test.tsx`, `speciesDashboardCageAndShow.render.test.tsx`) — 4 files, 71 tests PASS. Row 1 test ran red first ("Interactive Scheduler Gantt" expected, "…& LAN P2P Sync" received).
- `npm run build` — PASS.
- `npm run verify:gates` — PASS every gate green.
- Landing: committed on `walk/species-dashboard-2026-12-26` and queued through the Merge Train on green `origin/main`; the docs commit carries this page, the findings page, the README rows, the LIVE_DOCS lines and the bo wire entry; merge hash in the final reply.

### Limits

- Not checked: a real phone or touch hardware; a dev preview with hidden modules on (keeper build only); deep save flows inside the species editor beyond opening it and reading the weight-unit value; row 16 was confirmed by its test and not re-photographed with a one-photo herd.
- Scratch harness and profiles lived under `/tmp/walk/` and were removed after the walk.
