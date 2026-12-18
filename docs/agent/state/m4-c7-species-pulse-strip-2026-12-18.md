SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M4 C7 SpeciesPulseStrip coverage suite (2026-12-18)

## PART 1 — FOR HUMANS

Row M4 C7 of `workorder-coverage-repo-sweep-3` is done with no source change. The row named a pen
with no counters and one whose counters are all zero, but this file draws no pen board and keeps
no counters — it is the four-number species pulse strip and its shortcut cards. What was really
dark was every route-gated shortcut the suite never turned on: the herd and breeding chips, the
bench, memo, journal, feed, economics, CRM, judge, binder and health-reference cards in both the
shown-strip and hidden-strip layouts, plus the singular/plural counters, the flagged feed lot, the
due CRM reminder and the judge show/club counts. The file moved from 40.90/67.56/38.09/40.90 to
100.00 across statements, branches, functions and lines. No statement stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `0778a516b1cfacc7f32be281`, branch
  `freebuff/0778a516b1cfacc7f32be281`, plan `workorder-coverage-repo-sweep-3` in `AskKim/A3-5`.
- **What is done:** extended `src/components/__tests__/speciesPulseStrip.render.test.tsx` (5 added,
  10 tests total) with all routes enabled through the existing `@app/ModuleHider` edge mock. The
  real `SpeciesPulseStrip` module is never mocked. New tests render the shown strip and the hidden
  strip with every shortcut tile, click each card and assert the route or callback; render singular
  and plural journal and judge counters, a flagged feed lot and a due CRM reminder through the real
  `evaluateFeedInventorySummary` and `evaluateCrmFollowUpReminders` fixtures; and hold the health
  reference tile off when its route is off or its callback is absent.
- **Measured pair:** `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/speciesDashboard/SpeciesPulseStrip.tsx`
  before (232 files, 2,687 tests): statements 40.90 (9/22), branches 67.56 (50/74), functions 38.09
  (8/21), lines 40.90 (9/22). After (232 files, 2,692 tests): statements 100.00 (22/22), branches
  100.00 (74/74), functions 100.00 (21/21), lines 100.00 (22/22).
- **Stays dark, with the reason:** none. No row is added to `docs/agent/rules/COVERAGE.md`.
- **Files touched:** `src/components/__tests__/speciesPulseStrip.render.test.tsx`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/state/m4-c7-species-pulse-strip-2026-12-18.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, `docs/README.md`,
  `docs/agent/README.md`, plus generated renders rebuilt by the merge hook.
- **No other changes:** no source, gate, floor, budget, prompt, deploy file, `AskKim/Pedigree` or
  live-deploy file changed.
