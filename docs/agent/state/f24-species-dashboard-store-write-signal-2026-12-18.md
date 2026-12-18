SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F24 species dashboard waits on its store write (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F24 of `workorder-test-signals-and-fixtures` by chat `c0a3235` on branch
  `freebuff/0a323531fb4b84ba2a42b938`, cut from fresh `origin/main` `b1043ff9f`.
- **What F24 really is.** The row said "waits on text where a dashboard action writes; wait on the
  counters the store holds." That store-counter premise is wrong for this file. No test here writes
  a task counter or any store row. The `Open (N)` / `Done (N)` button text comes from the
  `activeData` tasks prop after the highlighted-task read effect flips `taskFilter`
  (`src/components/SpeciesDashboardScreen.tsx:219-234`). The file's only store write is the card
  drop that calls `reorderSpeciesHubBlocks(activeSpeciesName, orderedIds)` through
  `onReorderHubBlocks` (`src/components/speciesDashboardStoreProps.ts:174-176`).
- **What changed.** In `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx`, the
  completed-chore deep-link test now waits on the rendered task row (`pedigree-task-task-done`)
  instead of the `Done (…)` button text, the missing-chore test reads synchronously with no text
  wait, and the drag-reorder test now waits on the store's `reorderSpeciesHubBlocks` port call and
  its settled promise before asserting the saved order. The store spy now returns a promise like
  the real store. Every screen assertion stays; no timeout was raised.
- **Proof.** Temporarily commenting out the `onReorderHubBlocks(nextIds)` call in
  `SpeciesDashboardScreen.tsx` failed the reorder test at the port wait
  (`expected "vi.fn()" to be called 1 times, but got 0 times`, 1175 ms, default 1 s waitFor
  timeout). Temporarily commenting out `setTaskFilter(neededFilter)` failed the completed-chore
  deep-link test at the row wait (`expected null to be truthy`, 1126 ms). Restored, the focused
  file passed 5 of 5 in 706 ms with the default timeout.
- **Files touched.** `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx` (test
  commit `359fc0832`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F24 marked `[DONE]`
  and rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/bo.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing for the row. Main `b1043ff9f` has failing CI checks (`build`,
  `Test, Typecheck & Build`), so the branch is pushed and not queued through the Merge Train.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, keep-off list, `AskKim/Pedigree`, `export/`, `import/`, `upload/`, `old/` and
  the other test files.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/0a323531fb4b84ba2a42b938` from fresh `origin/main` `b1043ff9f`, test
commit `359fc0832`.

**Signal used.** The completed-chore deep-link test waits with `waitFor` on
`document.getElementById('pedigree-task-task-done')`, which the screen renders only after
`setTaskFilter('completed')` flips the list, then reads the `Done (…)` button and its
`aria-pressed` state. The missing-chore test renders synchronously and asserts the `Open (…)`
button, open task text and no scroll. The drag-reorder test waits on
`expect(reorderSpeciesHubBlocks).toHaveBeenCalledTimes(1)`, awaits the recorded promise result,
then asserts the saved species name and block order.

**Remaining waits in this file.** The open-chore deep-link test waits on
`Element.prototype.scrollIntoView` with its scroll options; no store write is involved. The
self-drop test asserts the absent store write synchronously.

**Checks.** Focused file 5/5 passed; red-first proofs recorded above; `npx tsc --noEmit` exit 0.
Every gate in `scripts/gates.json` except `verify:audit-budget -- --build` and `verify:merge-integrity`
passed individually on the final tree, including `audit:docs -- --check`, `verify:wire`,
`verify:wire-index`, `verify:agent-doc-links`, `verify:landing-tree`, `verify:plans` and
`verify:remaining-work`; `verify:merge-integrity` did not finish inside the 280 s limit (history
scan), so the combined `npm run verify:gates` did not complete inside the 5-minute shell either.
