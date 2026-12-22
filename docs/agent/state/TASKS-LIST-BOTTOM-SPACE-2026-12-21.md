SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TASKS-LIST-BOTTOM-SPACE — task list clears the phone bottom bar — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**The defect.** On the Tasks screen at phone width, the last task row sat almost against the fixed
bottom bar. At 390x844 on a keeper build the last row's bottom edge was 778.5 px and the bar started
at 788 px, a 9.5 px gap. That is too tight to tap. (The measured row cleared the bar by 9.5 px; no
overlap was seen at 390x844 in this run.)

**What the keeper sees now.** The task list itself has phone bottom padding of `4rem` plus the
safe-area inset (64 px, the 56 px bar plus 8 px). The last row now ends 73.5 px above the bar at
390x844, with room to tap. From `md` (768 px) up the bar is hidden and the extra padding is zero.
The bottom bar is not moved or resized.

**Screen proof on a keeper build** (base `/`, entry `assets/index-Dx5WPjQy.js`, sample Rabbit
workspace at 390x844 and 1280x900):
- Long list (5 open chores, scrolls): 390 last row bottom 714.5 px, bar top 788 px, gap 73.5 px;
  1280 no bar, no sideways scroll.
- One-task list: 390 last row bottom 587.5 px, bar top 788 px, gap 200.5 px; 1280 no bar, no
  sideways scroll.
- Empty state (`No tasks yet — press Add Task above to add one.`): 390 message bottom 481 px, bar
  top 788 px, gap 307 px; 1280 no bar, no sideways scroll.
- No sideways scroll at any of the six checks (`scrollWidth === clientWidth`).

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, `release.yml`,
`deploy-pages.yml`, the live repo `AskKim/Pedigree`, and every ceiling or budget.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `56bebf1c4` (keeper entry `index-mihA_6Mx.js`).

**Source change.** `src/components/TasksScreen.tsx` — the `Task list` section now carries
`pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0`, so the space sits on the list itself and
only where the fixed bottom bar shows. No boot or bar change.

**Test.** `src/components/__tests__/tasksScreen.render.test.tsx` adds one class assertion on the
`Task list` section for the phone bottom space and its `md:pb-0` reset; the file runs 21/21 pass.

**Keeper boot bytes (base `/`, `readBootClosure`, cap 1,242,112 B unchanged).**
- Base `56bebf1c4` before this change: **1,241,909 B** (23 boot chunks, 203 B room).
- After this change: **1,241,909 B** (23 boot chunks, 203 B room) — no boot growth; the new class
  lives in the lazy Tasks chunk. The brief's 834 B room was from an earlier landing; fresh `main`
  carries 203 B room. No trim was needed.

**Checks.** `npx tsc --noEmit` PASS; `npx vitest run src/components/__tests__/tasksScreen.render.test.tsx`
21/21 PASS; `npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS for both directions;
`preflight:lint` and `gen-preflight` PASS. Coverage, full suite and `verify:reflow-browser` were not
run locally.
