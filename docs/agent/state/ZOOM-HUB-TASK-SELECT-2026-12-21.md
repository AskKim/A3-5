SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-HUB-TASK-SELECT — species hub task row and Species select at 200% and 400% — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** fix the species hub task-row copy-link and delete buttons at 390 px and 400% zoom, then keep the `Species` select readable on the species hub, Tasks and the Pedigree toolbar at 200% and 400%. Finding: `docs/agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md`.
**Base:** fresh `AskKim/A3-5` `origin/main` `b3b512e81` (current `origin/main` tip read before editing; the finding walked `7178641c5`).
**Chat / branch:** Freebuff chat `freebuff/9eb7c2dc580ee45e2b153baf`.

## PART 1 — FOR HUMANS

### What changed

- **Species hub task row.** The row now wraps its own parts at high zoom instead of pushing the action buttons off the page. `TaskRowChrome` and `SpeciesHubBlocks` give the row `hub-task-row`, the action group `hub-task-actions` and the Tasks card `hub-tasks-card`; `src/index.css` wraps the row, gives the title column and the action group full width, gives every action button a 44 × 44 px minimum, and trims the Tasks card padding from 20 px to 8 px at high zoom. The copy-link and delete buttons stay on the page and can be pressed at 390 px and 400%, with no hidden menu. At 200% and 400% the buttons stack in one or two rows under the title.
- **`Species` select.** Current `origin/main` already stacked the select on its own full-width row at 200% and 400% (`680774287`, after the finding walk). The chosen name was still drawn at 7 px because the high-zoom `select { font-size: 7px !important }` rule beat the intended 10 px rule. The shared `.ass select` high-zoom rule in `src/index.css` now sets `font-size: 10px !important`, and the duplicate 400%-only rule was removed. The same component covers the species hub, Tasks and the Pedigree toolbar.

### Browser walk

Method: keeper build (`npm run build`, base `/`), served from `dist/` on a local preview, Chromium Playwright with 390 × 844 screen emulation and CDP `Emulation.setDeviceMetricsOverride` for 100% (390 × 844 CSS), 200% (195 × 422 CSS, dsf 2) and 400% (98 × 211 CSS, dsf 4). Sample Rabbit herd seeded once. The sample herd had 5 open tasks; one task was deleted by the press check at 200% and one at 400%. Screenshots are full 390 × 844 viewports at the matched device scale.

**Build hash the screens came from:** keeper entry `assets/index-D8gkQOUE.js`, sha256 prefix `89e2d6237ebd`, `builtAt 2026-12-21T19:08:50.083Z`, base `/`, keeper direction. The page's entry script read `/assets/index-D8gkQOUE.js`. Console errors: 0.

**Measurements beside the screens (CSS px; viewport width in brackets):**

| Surface | Setting | Measured result | Screenshot |
| --- | --- | --- | --- |
| Species hub `Species` select | 100% [390] | `Rabbit` box 90–361, 271 px wide, 44 px tall, 16 px text, text 51 px, fits | `zoom-hub-task-select-2026-12-21-hub-100-top.webp` |
| Species hub `Species` select | 200% [195] | `Rabbit` box 17–178, 161 px wide, 44 px tall, 10 px text, text 33 px, fits | `zoom-hub-task-select-2026-12-21-hub-200-top.webp` |
| Species hub `Species` select | 400% [98] | `Rabbit` box 17–81, 64 px wide, 44 px tall, 10 px text, text 33 px (+ 24 px padding/arrow = 57 ≤ 64), fits | `zoom-hub-task-select-2026-12-21-hub-400-top.webp` |
| Species hub task rows | 100% [390] | 5 rows, 28 buttons; all inside page, all ≥ 44 × 44; copy link 261–305, delete 313–357 | `zoom-hub-task-select-2026-12-21-hub-100-tasks.webp` |
| Species hub task rows | 200% [195] | 5 rows, 28 buttons; all inside page, all ≥ 44 × 44; copy link and delete pressed (rows 5 → 4) | `zoom-hub-task-select-2026-12-21-hub-200-tasks.webp`, `...-hub-200-after-press.webp` |
| Species hub task rows | 400% [98] | 4 rows, 23 buttons; all inside page, all ≥ 44 × 44; action buttons 44 × 44 at 21–65; copy link and delete pressed (rows 4 → 3). Before this fix on `b3b512e81`: copy link at 93–137 (cut) and delete at 145–189 (off the 98 px page) | `zoom-hub-task-select-2026-12-21-hub-400-tasks.webp`, `...-hub-400-after-press.webp` |
| Tasks `Species` select | 100% [390] | `Rabbit` box 90–361, 271 px, 44 px tall, 16 px text, fits | `zoom-hub-task-select-2026-12-21-tasks-100-top.webp` |
| Tasks `Species` select | 200% [195] | `Rabbit` box 17–178, 161 px, 44 px tall, 10 px text, fits | `zoom-hub-task-select-2026-12-21-tasks-200-top.webp` |
| Tasks `Species` select | 400% [98] | `Rabbit` box 17–81, 64 px, 44 px tall, 10 px text, fits | `zoom-hub-task-select-2026-12-21-tasks-400-top.webp` |
| Pedigree toolbar `Species` select | 100% [390] | `Rabbit` box 90–361, 271 px, 44 px tall, 16 px text, fits | `zoom-hub-task-select-2026-12-21-pedigree-100-top.webp` |
| Pedigree toolbar `Species` select | 200% [195] | `Rabbit` box 17–178, 161 px, 44 px tall, 10 px text, fits | `zoom-hub-task-select-2026-12-21-pedigree-200-top.webp` |
| Pedigree toolbar `Species` select | 400% [98] | `Rabbit` box 17–81, 64 px, 44 px tall, 10 px text, fits | `zoom-hub-task-select-2026-12-21-pedigree-400-top.webp` |

### Controls that still clip after this fix, and why they were left

These are the other clipped controls named by the 2026-12-21 finding. They are outside the two areas this job assigned and were not changed; each needs its own layout change and rewalk.

- **Home hub, 390 px / 400%:** `Open All species Memo Pad`, `Open Hub`, `View Breeding Record`, `Open Memo Pad`, `Close Rabbit memo reminder`.
- **Tasks, 390 px / 400%:** `Back to Rabbit Hub` and the `Last` filter select.
- **Pedigree toolbar:** `Choose a rabbit` select at 390 px / 200% and 400%, and at 1280 px / 400%.
- **Add Rabbit dialog:** `Animal Name`, `ID`, `Variety / Color` and `Weight` hints; `Sire (Buck)` and `Dam (Doe)` selected values; `Herd Status` selected value at 390 px / 400%.
- **Birth certificate preview dialog, 390 px / 400%:** companion and keepsake inputs and their hints; `Close preview`, `Include Primary Photo (This Export)`, `Zoom out preview`, `25%`, `Zoom in preview`, `Share HTML File`, `Save HTML File`, `Save PDF` and `Print`.
- **Print preview dialog:** `Style` summary button, `Close preview`, primary-photo checkbox, preview zoom buttons, `Share HTML File`, `Save HTML File`, `Save PDF`, `Print`, and at 1280 px / 200% `Show Weights`, `ARBA lbs.oz (10.04)`, `Upload Farm Logo`, `Breeder Signature Footer` and the breeder website/footer input.

The species hub controls named in the finding (the `Species` select, five copy-link buttons, five delete buttons and `Record Weaning`) no longer clip in the walk above.

### Checks run

- `npx tsc --noEmit` PASS; focused tests `npx vitest run src/components/__tests__/speciesDashboardHub.render.test.tsx src/components/__tests__/activeSpeciesSwitcher.render.test.tsx` 35/35 pass.
- Red-first: the two new tests fail on `origin/main` `b3b512e81` in a clean worktree (2 failed / 33 passed); they pass on this branch (35/35).
- `npm run build` PASS, `npx tsx scripts/verify-chunk-graph.ts` PASS (107 chunks, 23 boot chunks, 1213 KiB), `npm run verify:bundle-budget` PASS both directions.
- `npm run verify:gates`, `npm run preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `npm run verify:landing-tree`, `git diff --check` — see final report.
- Not run: `verify:coverage` (CI-owned), `verify:reflow-browser`, a real phone or real browser zoom menu (this walk emulates the zoom geometry in Chromium).

## PART 2 — FOR AI / DEVELOPERS

**Code changed.**

| File | Change |
| --- | --- |
| `src/components/speciesDashboard/TaskRowChrome.tsx` | `TaskRowActions` root gains `hub-task-actions`. No handler, label, order or state change. |
| `src/components/SpeciesHubBlocks.tsx` | Task row wrapper gains `hub-task-row`; Tasks card `<section>` gains `hub-tasks-card`. No behaviour change. |
| `src/index.css` | High-zoom block: `.ass select` gets `font-size: 10px !important` and `padding-inline: 0.25rem`, duplicate 400%-only `.ass select` font rule removed; `.hub-task-row`, its header, title column and `.hub-task-actions` wrap and take full width; `.hub-task-actions button` minimum 44 × 44 px; `.hub-tasks-card` padding `0.5rem`. |
| `src/components/__tests__/speciesDashboardHub.render.test.tsx` | One red-first test: row carries `hub-task-row`, action group `hub-task-actions`, and the CSS wraps them and keeps 44 px action targets. |
| `src/components/__tests__/activeSpeciesSwitcher.render.test.tsx` | One red-first test: `.ass select` high-zoom rule wins with `font-size: 10px !important`. |

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B = 1213 KiB, unchanged).**

- Before this change on `origin/main` `b3b512e81`: **1,241,907 B** (23 boot chunks, 205 B headroom), entry `index-CHMiAnsd.js`.
- After this change: **1,241,907 B** (23 boot chunks, 205 B headroom), entry `index-D8gkQOUE.js` — **0 B added**, so no trim was needed. No ceiling, budget, chunk list or locked boot file moved.

**Landed.** Commit and Merge Train merge hash are recorded in this branch's wire entry (author `bo`) and the final report.
