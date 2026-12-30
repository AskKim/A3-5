SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# ZOOM-REFLOW-1 — Reflow at 200% and 400% zoom on screens changed this week

**Status:** FIXED — commit `2deffeb4c`, merged as `b74f50785` (2026-12-30).

## PART 1 — FOR HUMANS

Shape 2 walk on `AskKim/A3-5`, fresh `origin/main` tip `534e93eb3`, keeper build from `npm run build`. No app code, test, or gate changed.

**Zoom method:** this build's app text-size setting offers only `100%`, `112%`, `125%`, and `140%`, so it cannot reach 200% or 400%. Browser zoom was used and emulated by narrowing the CSS viewport from 390 px wide: **195 CSS px at 200%** and **98 CSS px at 400%** (height kept at 844 px). The build was seeded with `scripts/fixtures/reflow-seed.json` (two Rabbit records) for the walk.

**Changed screens shipped in this keeper build (walked):** Getting Started, All Species, Species Hub, Herd and animal profile, Bench Mode, Breeding Record, Pedigree, Tasks, Memo Pad, Import/Export, Settings, Development.

**Changed components whose screens this keeper build switches off (not walkable here):** Growth & Survival, Feed Ledger, Economics Ledger, Client CRM, Reports, Journal, Judge Notebook, Genetics, Shows, E-Legs, Calendar, and the hidden Admin cluster and panels (Admin, Admin Installer Builds, Admin Workflows, Prompts Directory, Suggestions Backlog, Module Reference, Storage Stress, hide helper, Human Attention Register, Lost & Found, Teamwork Viewer, Health Reference, Wool Harvest, Facility Pen Board, Withdrawal Poster). A keeper build returns `This page is not here` or omits their doors.

**Known case:** the Settings header `Back to All Species` button and `Settings` heading fit at 390 px and 200% (195 CSS px). There is no `Settings` button in the Settings page header; the top-menu `Settings` item also fits at 200%, but the whole top menu shifts 5 px off the left edge at 400%.

## PART 2 — FOR AI / DEVELOPERS

**Build:** keeper `npm run build` at commit `534e93eb` (`534e93eb3`), `builtAt` `2026-12-30T07:02:05.933Z`, `appVersion` `0.1.0-alpha.4`, entry `assets/index-BDo9g0fR.js`, `dev: false`.
**Build source:** `dist/build.json`.
**Method:** Chrome via preview Playwright; 390 × 844 viewport at 100%, 195 × 844 CSS px at 200% browser zoom, 98 × 844 CSS px at 400% browser zoom. Interactivity checked for off-screen rects, clipping by overflow ancestors, label overflow, and overlapping controls. Pedigree's `.pedigree-pinch-viewport` is a deliberate horizontal scroll area; its off-screen controls are named as scrolled sideways.

### Numbered walk results

| # | Screen | 200% (195 CSS px) | 400% (98 CSS px) |
| --- | --- | --- | --- |
| 1 | Getting Started | **PASS** — every wizard step, no clipped control. | **PASS** — every wizard step, no clipped control. |
| 2 | All Species | **PASS** — no clipped, overlapped, or off-screen control. | **PASS** — no clipped, overlapped, or off-screen control. |
| 3 | Species Hub | **PASS** — no clipped, overlapped, or off-screen control. | **FAIL** — pairing button `Reflow Doe × Reflow Buck Bred · COI 0.00% Bred Nov 5, 2026 · Expected Kindling: Dec 6, 2026` cut off on the left by 3 px; icon-only task button `Complete Check water bottles` cut off on the left by 3 px. |
| 4 | Herd and animal profile | **PASS** — herd list and Reflow Buck profile, no clipped control. | **PASS** — herd list and Reflow Buck profile, no clipped control. |
| 5 | Bench Mode | **PASS** — no clipped control. | **FAIL** — `Queue` button cut off on the left by 8 px in its sticky toolbar. |
| 6 | Breeding Record | **FAIL** — `Available nestboxes` number input placeholder `Unset` cut off on the right by 44 px. | **FAIL** — `Search Sire (Buck)` and `Search Dam (Doe)` inputs (placeholders `Search Bucks...` and `Search Does...`) clipped on the right by 3 px. |
| 7 | Pedigree | **OPEN — not fixed; belongs to the owner as a design call.** **FAIL** — all 11 controls in the pedigree canvas are off-screen, scrolled sideways inside `.pedigree-pinch-viewport`: two `Link` buttons, eight `+2` buttons, and the `Reflow Buck` node. | **OPEN — not fixed; belongs to the owner as a design call.** **FAIL** — same 11 controls off-screen and scrolled sideways: two `Link`, eight `+2`, one `Reflow Buck`. |
| 8 | Tasks | **PASS** — no clipped, overlapped, or off-screen control. | **PASS** — no clipped, overlapped, or off-screen control. |
| 9 | Memo Pad | **PASS** — no clipped, overlapped, or off-screen control. | **PASS** — no clipped, overlapped, or off-screen control. |
| 10 | Import/Export | **PASS** — no clipped, overlapped, or off-screen control. | **PASS** — no clipped, overlapped, or off-screen control. |
| 11 | Settings | **PASS** — `Back to All Species` and heading `Settings` fit; known case cleared. | **PASS** — `Back to All Species` and heading `Settings` wrap and fit; no page control clipped. |
| 12 | Development | **PASS** — no clipped, overlapped, or off-screen control. | **PASS** — no clipped, overlapped, or off-screen control. |
| 13 | Settings header — known case (`Settings`, `Back to All Species`) | **PASS** — `Back to All Species` button 119 CSS px wide sits at x 33–152; heading `Settings` sits at x 33–152; neither clipped. | **PASS** — `Back to All Species` sits at x 5–83 and wraps; heading `Settings` sits at x 5–83 and wraps to two lines; neither clipped. |
| 14 | All walked screens — global header Menu (opened on Settings) | **PASS** — panel shifts 2 px left, but all items sit at x 7–168 and fit. | **FAIL** — every Menu item shifts to x -5–77, left edge and icon clipped by 5 px: `Settings`, `Developer`, `Import / Export`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`. |

### Findings — worst first

1. **Breeding Record at 200% — `Available nestboxes` input (`Unset`)** cut off on the right by 44 px; the input's flex row keeps its 80 px width and ends at x 229 against a 185 px viewport.
2. **Species Hub at 400% — `Reflow Doe × Reflow Buck Bred · COI 0.00% Bred Nov 5, 2026 · Expected Kindling: Dec 6, 2026`** cut off on the left by 3 px; negative inline margin takes the pairing button past the left clip edge.
3. **Species Hub at 400% — `Complete Check water bottles`** (icon-only checkoff) cut off on the left by 3 px.
4. **Bench Mode at 400% — `Queue`** cut off on the left by 8 px; the sticky toolbar's negative inline margin pushes it past the left clip edge.
5. **Breeding Record at 400% — `Search Sire (Buck)` and `Search Dam (Doe)`** inputs clipped on the right by 3 px against the 88 px content box.
6. **All screens at 400% — top header Menu items** (`Settings`, `Developer`, `Import / Export`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`) clipped on the left by 5 px when the Menu is open.
7. **Pedigree at 200% and 400% — two `Link`, eight `+2`, and `Reflow Buck`** are off-screen inside the horizontally scrollable pedigree canvas (also 10 of 11 at 390 px baseline); they are reachable by scrolling sideways, not clipped by the page. **OPEN — not fixed; belongs to the owner as a design call.**
