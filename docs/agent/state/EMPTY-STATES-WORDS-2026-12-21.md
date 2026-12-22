SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — five empty states get a next step and two reset controls (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `EMPTY-STATES-WORDS-1`, fix row for the five failing empty states in `docs/agent/findings/EMPTY-STATES-WALK-2026-12-21.md`, from Bea on 2026-12-21 05:45 CST.
**Base:** fresh `origin/main` `d8aba8c91` in `AskKim/A3-5`.
**Build stamp:** keeper build served from `dist/` at base `/`: `assets/index-CSrpgMat.js`, `commit: fe3a966d`, `builtAt: 2026-12-21T11:51:22.170Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`. Walked at 390×844 and 1280×900.

## PART 1 — FOR HUMANS

All five states were re-read on fresh `origin/main` `d8aba8c91` before the edit. Each still showed the old words recorded in the walk. The fix changes only the words of these five states and adds the two reset buttons the walk named. No words of any passing empty state changed.

### The five fixed states

| ID | Screen | Words now | Visible control and result |
| --- | --- | --- | --- |
| `EMPTY-DASHBOARD-1` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Gantt | `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-DASHBOARD-2` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Done (0) | `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-DASHBOARD-3` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Open (0) | `All rabbit tasks are caught up. Press Add Task above to add one.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-HERD-1` | Herd → Sex `Bucks (0)` | `No rabbit records match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` | `Reset Herd Filters`: pressed, Test Doe returned, and Herd status, sex and age read `Active`, `all`, `all`. PASS |
| `EMPTY-IMPORTEXPORT-1` | Import/Export → Offloaded animals dialog → search `zzz` | `No offloaded animals match your current filter. Clear the search or set the species filter to All Species to see them again.` | `Reset Offloaded Filter`: pressed, search read empty, species read `all`, and Test Doe appeared in the list. PASS |

The words and visible buttons were identical at 390×844 and 1280×900, with 0 page errors at both widths. The Herd search-no-match state still shows `No rabbit records match this filter.` with `Clear Search “…”`; its query branch was not changed.

### Red first, then green

Five new checks failed on the old code across the four existing test files. After the source change, all four files pass 111 of 111 tests, and `npx tsc --noEmit` passes.

- `src/components/__tests__/schedulerGantt.render.test.tsx`: the empty-state check now pins `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.`
- `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`: new test pins the Herd sentence and presses `Reset Herd Filters` to clear status, sex, age and breed filters. It failed before the fix on the old sentence.
- `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`: new ColdStoreModal test pins the Offloaded sentence and presses `Reset Offloaded Filter` to clear the search and species filter. It failed before the fix on the old sentence.
- `src/components/__tests__/speciesDashboardHub.render.test.tsx`: two new tests pin the Open and Done sentences. Both failed before the fix on the old sentences.

## PART 2 — FOR AI / DEVELOPERS

- **Root cause:** these five empty states either had no next step or, for Gantt, blamed a filter that does not exist. The two filtered empty states had no reset control.
- **Files changed:**
  - `src/components/SchedulerGantt.tsx` — Gantt empty-state sentence.
  - `src/components/herd/HerdListCard.tsx` — filter-empty sentence for the no-query branch; added `onResetHerdFilters` prop and `Reset Herd Filters` button. The query branch keeps the old sentence and `Clear Search`.
  - `src/components/HerdScreen.tsx` — `resetHerdFilters` sets status `Active`, sex `all`, age `all` and breed `''`; passed to `HerdListCard`.
  - `src/components/ColdStoreModal.tsx` — filtered empty sentence and `Reset Offloaded Filter` button that sets query `''` and species `all`; the empty-workspace sentence is unchanged.
  - `src/components/SpeciesHubBlocks.tsx` — Open and Done empty sentences in the Master Task List block.
  - The four existing test files above.
  - `docs/agent/state/EMPTY-STATES-WORDS-2026-12-21.md`, its index rows in `docs/README.md` and `docs/agent/README.md`, its line in `docs/agent/LIVE_DOCS.txt`, the "After the fix" section in `docs/agent/findings/EMPTY-STATES-WALK-2026-12-21.md` with its updated README rows and `LIVE_DOCS.txt` line, and the `bea.md` wire entry.
- **Red first:** five new checks failed before the fix; after the fix four files 111/111 pass; `npx tsc --noEmit` PASS.
- **Browser proof:** keeper build `assets/index-CSrpgMat.js` (`fe3a966d`, built `2026-12-21T11:51:22.170Z`) at 390×844 and 1280×900; each of the five states driven again, exact words and visible reset controls recorded in the findings page under "After the fix"; 0 page errors at both widths.
- **Not changed:** no gate list, ceiling, budget, master prompt, `release.yml`, live deploy, `AskKim/Pedigree` or `AskKim/A3-6` change. No other empty state changed.
- **Not proven in the browser:** the browser walk set the Herd sex filter and the Offloaded search only. The breed-filter reset and species-filter reset are proven by the render tests, not the browser walk.
