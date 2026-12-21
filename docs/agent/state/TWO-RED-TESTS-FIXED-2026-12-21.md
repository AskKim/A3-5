SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TWO-RED-TESTS-FIXED — two red unit tests on main fixed — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** Fix the two red unit tests on `AskKim/A3-5` `main` that also fail the CI step "Verify no unit test fails that is not on the known-red list".
**Base:** fresh `origin/main` `1602b1016` from `AskKim/A3-5`.

## PART 1 — FOR HUMANS

Two unit tests failed on `main` `1602b1016`. Both are fixed, and no budget, gate or ceiling moved.

1. **Add Rabbit weight error message.** `AnimalEditorModal` now links the Weight field to two descriptions: the helper hint (`Enter weight like 10.5 or 10#5 (10 lb 5 oz).`) and, when the weight is refused, the error message. That is correct: the keeper should hear both. The test checked that `aria-describedby` was exactly the error id alone, so it was stale. The code is right and the test was wrong. The test now reads the `aria-describedby` ids as a list and checks that it contains both the alert id and the hint id, in any order.
2. **Open-chore filter in the Tidy helper.** `src/domain/workspaceTidy.ts` wrote its own open-chore test (`if (!task.completed) return false`) instead of calling the one owner function. The code was the defect: the rule is that only `isTaskOpen` in `src/domain/models/helpers.ts` decides whether a chore is open. `workspaceTidy.ts` now calls `isTaskOpen` for both the Tidy remove filter and the "open tidy chore exists" check. Tidy behaviour is unchanged: only completed chores older than the 12-month cutoff are removed, and the ignored-id list is cleaned the same way. The drift test in `tasksScreen.render.test.tsx` that compares the Tasks screen inline helper with `workspaceTidy.ts` is kept and passes.

Note: there is no `src/domain/openTaskRule.ts` file. The owner function is in `src/domain/models/helpers.ts` (re-exported by `scheduler.ts`), and the drift test file is named `src/domain/__tests__/openTaskRule.test.ts`.

## PART 2 — FOR AI / DEVELOPERS

**Files changed.**
- `src/components/__tests__/animalEditorModal.render.test.tsx` — the caret/refusal test now checks that `aria-describedby` contains both the alert id and the hint id (split on whitespace, order not asserted).
- `src/domain/workspaceTidy.ts` — imports `isTaskOpen` from `./models`; `planWorkspaceTidy` uses `if (isTaskOpen(task)) return false` and `nextTidyTaskDraftIfMissing` uses `isTaskOpen(task) && isTidyTask(task) && ...`.

**Tests.** `npx vitest run src/components/__tests__/animalEditorModal.render.test.tsx src/domain/__tests__/openTaskRule.test.ts src/domain/__tests__/workspaceTidy.test.ts` — 3 files, 46 tests PASS (31 + 7 + 8). `npx vitest run src/components/__tests__/tasksScreen.render.test.tsx` — 21 tests PASS (includes the `TasksScreen` drift test).

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B unchanged).**
- Before this change on this tree: **1,242,089 B**, 23 boot chunks, entry `index-DNCDWfVn.js`, 23 B headroom.
- After this change: **1,242,089 B**, 23 boot chunks, entry `index-CHIImA9A.js`, 23 B headroom — no boot growth, so no trim was needed.

**Checks.** `npx tsc --noEmit` PASS; `npm run build` PASS; `npm run verify:bundle-budget` PASS in both directions (dev preview and keeper); `npm run verify:gates` PASS. `verify:coverage` (full suite) is CI-owned and not run locally.

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, deploy files, budget ceilings, the keep-off list, and `AskKim/Pedigree`. No branch deleted.

**Landing.** Through the Merge Train; see the wire entry for the queue branch, commit and merge hashes.
