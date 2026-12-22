SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper-scale lists at 390 wide, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** keeper-scale list walk on fresh `main` in `AskKim/A3-5`.
**Base:** `origin/main` `41205d421` (`41205d42`). I started at `524031877`; another chat fixed the three red unit test files (`e26c6bcea`) and main moved while the walk ran. The final walk and screenshots below are on `41205d42`. The three red files now pass: `webSqliteAdapterEphemeral.test.ts`, `backupArchiveGuards.test.ts`, `calendarImportMatching.test.ts` — 3 files, 61 tests passed.
**Build stamp walked:** keeper build `npm run build` (base `/`): `v0.1.0-alpha.3 · entry assets/index-9jI2oPQ2.js · commit 41205d42 · built 2026-12-21T08:59:17.636Z` (`dist/build.json`).
**Data set:** one real keeper workspace, not the sample herd: **80 animals across 2 species** — Rabbit 50 (43 active, 7 archived, 3 offloaded stubs) and Sheep 30 (25 active, 5 archived, 2 offloaded stubs); 55 tasks (45 Rabbit, 10 Sheep), 39 care logs (35 on `Willow Bend Rabbit 01`), 3 Rabbit breedings, 16 cages. Seeded through the app's backup JSON record in IndexedDB, no sample flag on any row.
**Browser:** Playwright Chromium headless, 390 × 844, touch and mobile emulation, device scale factor 2, served at `http://127.0.0.1:3001/`. Screenshots are in [`keeper-scale-lists-2026-12-21/`](./keeper-scale-lists-2026-12-21/).

## PART 1 — FOR HUMANS

All four checks passed on every list I walked. No last row was hidden: each last row was reachable and above the bottom bar (top at 788 px), the counts matched the rows a keeper can reach, and every deep-row tap opened the right record. I found nothing plainly broken, so no source or test changed. I left the Herd nested-scroll awkwardness as a finding.

### Checks, screen by screen

| Screen (state) | Count on screen vs rows reached | Last row when the list stops | Deep row tap | First row |
| --- | --- | --- | --- | --- |
| Herd — Rabbit Active | `Active (43)` and `Select All Shown (43)`; scrolled to row 43 of 43 (virtual list renders 14 rows at a time) | `Willow Bend Rabbit 43` at 584–684, list box ends 696, footer `43 records · Back to Top` below it; reachable | Tapped row 43 → profile for 43, `Offloaded animal` notice | 318 ms |
| Herd — Rabbit Archived | `Archived (7)`; 7 rows | `Willow Bend Rabbit 50` at 629–730; footer `7 records`; reachable | Tapped row 50 → archived profile | — |
| Herd — Sheep | `Active (25)`, `Archived (5)`; 25 / 5 rows reached; last Sheep 25 at 584–684 | reachable | Tapped Sheep 25 → profile for 25 | — |
| Bench — Rabbit | `Bench Queue: 40 animals`; 40 rows (3 offloaded stubs are not in the walkthrough) | Row 40 at 705–762; reachable | Tapped row 40 → `Working on Willow Bend Rabbit 40` | 178 ms |
| Tasks — Rabbit | `40 open · 5 done`; Open 40, Done 5, All 45 rows | Last Open row `task 45` at 605–779, 9 px above the bar; reachable | Linked animal on task 45 → `Willow Bend Rabbit 05` profile | 279 ms |
| Care history — `Willow Bend Rabbit 01` | `Weights & Care Journal (35 entries)`; `Showing 30 of 35 care logs` | `Show Next 30` / `Show All` at 719–763 above the bar; after `Show All`, entry 35 at 721–753; reachable | Edit on last entry (Nov 17) opens that entry | 45 ms after tap |
| Species dashboard — Rabbit | `Rabbit Herd 50 (43 active)`, `Open Tasks 40`, `Open (40)` / `Done (5)`; 40 / 5 rows | 40 task rows, last row before `Rabbit Hub Settings`; scrolled to page bottom 7391 px; reachable | Deep link `Willow Bend Rabbit 05` on task 45 → profile 05 | 196 ms |
| Species dashboard — Sheep | `30 (25 active)`, `Open Tasks 8`, `Open (8)` / `Done (2)` | counts match rows | — | — |

First-row time with 80 animals loaded: **0.18–0.32 s** from `domcontentloaded` to the first row (Herd 318 ms, Tasks 279 ms, Dashboard 196 ms, Bench 178 ms). Not hanging.

### Findings (not fixed)

1. **Low — awkward, not broken — Herd list is a nested scroll box that sits mostly below the fold at 390.** The list region is `max-h-[72vh]` (608 px) and starts at y=694 while the page is at top; the bottom bar starts at 788, so only about 94 px of the list is clear of the bar until the keeper scrolls the page 578 px down. A wheel/touch drag over the visible row strip scrolls the inner list (`scrollTop` moved to 960) while the page stays at `scrollY 0`, so rows move under the bottom bar and the fold before the page moves. After the page is scrolled down, the last row and the card footer are fully reachable. A single scrolling list or a top-of-page cue would remove the double scroll; I did not redesign it. See `01-herd-top.webp` and `02-herd-bottom.webp`.
2. **Note, not a defect — virtual window count.** Herd shows `Active (43)` but only 14 row buttons exist in the DOM at the top and 18 near the bottom. All 43 are reachable by scrolling; the count is the total, not the rendered DOM. Footer wording is already plain (`43 records · scroll for more`).
3. **Note — tight but pass.** The Tasks last row ends at 779 px against the bar at 788 px (9 px clear); it is reachable and tappable. The care journal `Show All` button reads muted gray but is enabled and works.

## PART 2 — FOR AI / DEVELOPERS

- **No code change.** No `src/`, test, gate, ceiling, prompt or deploy file touched. The three red tests on the earlier main (`524031877`) were fixed by another chat's landing (`e26c6bcea`) before this record: `webSqliteAdapterEphemeral.test.ts`, `backupArchiveGuards.test.ts`, `calendarImportMatching.test.ts` now 3 files / 61 tests pass.
- **Measurements behind the table** (all on build `9jI2oPQ2`, commit `41205d42`, 390 × 844):
  - Herd: `disable` none. Region `scrollHeight 4765`, `clientHeight 608`, max scroll 4157 reached; last row `Open Willow Bend Rabbit 43` top 584 bottom 684; region bottom 696; nav top 788; footer `43 records | Back to Top`.
  - Archived: 7 rows; region `scrollTop = 0` after reset, last row 629–730; footer `7 records`. Switching species or status from a scrolled list resets the list scroll to top.
  - Bench: 40 rows; page max scroll 3857 reached; row 40 at 705–762; tap sets `Working on Willow Bend Rabbit 40`.
  - Tasks: section 40 rows Open / 5 Done / 45 All; page max scroll 5683; last row 605–779; nav top 788; linked button on last row opens `Willow Bend Rabbit 05` (`/herd/`).
  - Care history: 35 entries; default shows 30 (`Showing 30 of 35 care logs`, buttons at 719–763); `Show All` reveals 35 and removes the buttons; last entry at 721–753.
  - Dashboard: tile `50 (43 active)`, `Open Tasks 40`, `Open (40)` / `Done (5)`, 40 task rows; page height 7391; Sheep `30 (25 active)`, `Open Tasks 8`, `Open (8)` / `Done (2)`.
- **How the data was made:** a throwaway `/tmp` tsx script built a backup JSON with `makeEmptySnapshot`, `makeAnimal`, `exportWorkspaceBackupJson`; `writeSeedIntoStorage` wrote it to IndexedDB before boot. Nothing in `/tmp` is committed. No sample-herd rows were used.
- **Checks:** focused red tests after sync 3 files / 61 pass; `npm run build` PASS (keeper base `/`, 127 precache entries, 4604.41 KiB). Full `verify:gates` was run before landing; docs-only page, no bundle budget change.

### Screenshots (390 × 844)

| File | What it shows |
| --- | --- |
| [01-herd-top.webp](./keeper-scale-lists-2026-12-21/01-herd-top.webp) | Herd at page top: toolbar, `Active (43)`, first row at the bottom bar. |
| [02-herd-bottom.webp](./keeper-scale-lists-2026-12-21/02-herd-bottom.webp) | Herd at list end: row 43, `43 records` footer, `Back to Top`, clear of the bar. |
| [03-archived-bottom.webp](./keeper-scale-lists-2026-12-21/03-archived-bottom.webp) | Archived `7 records`, row 50 visible above the bar. |
| [04-bench-bottom.webp](./keeper-scale-lists-2026-12-21/04-bench-bottom.webp) | Bench queue row 40 visible above the bar. |
| [05-tasks-top.webp](./keeper-scale-lists-2026-12-21/05-tasks-top.webp) | Tasks header `40 open · 5 done` and first rows. |
| [06-tasks-bottom.webp](./keeper-scale-lists-2026-12-21/06-tasks-bottom.webp) | Tasks last row (task 45) above the bar. |
| [07-care-journal-start.webp](./keeper-scale-lists-2026-12-21/07-care-journal-start.webp) | Care journal start on `Willow Bend Rabbit 01`. |
| [08-care-showing-30.webp](./keeper-scale-lists-2026-12-21/08-care-showing-30.webp) | `Showing 30 of 35 care logs` with `Show Next 30` / `Show All` above the bar. |
| [09-care-all-35.webp](./keeper-scale-lists-2026-12-21/09-care-all-35.webp) | After `Show All`: entry 35 visible above the bar. |
| [10-dashboard-top.webp](./keeper-scale-lists-2026-12-21/10-dashboard-top.webp) | Species dashboard tiles and task block with counts. |
| [11-dashboard-bottom.webp](./keeper-scale-lists-2026-12-21/11-dashboard-bottom.webp) | Dashboard bottom: task list end and settings block reachable. |
