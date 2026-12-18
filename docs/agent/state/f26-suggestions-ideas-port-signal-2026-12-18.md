SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F26 suggestions ideas port waits on the written idea (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F26 of `workorder-test-signals-and-fixtures` by chat `cf3b969` on branch
  `freebuff/f3b969fbe2989909e8c9be57`, cut from fresh `origin/main` `6a1b61fef`.
- **What F26 really is.** The row said "waits on text where an idea is written through its port;
  wait on the written idea." `SuggestionsBacklogScreen` keeps no store. Its write ports are the
  injected `IdeasBacklogPort` methods `save(rawText)`, `remove(id)` and `clear()`; the screen writes
  each answer into its `capturedIdeas` state. The file's header promised load, save and clear tests,
  but it held no save test at all, and its remove test waited only for the `remove` call before it
  read the removed notice.
- **What changed.** A new save test clicks New Idea, types an idea and clicks Submit Idea, then
  waits on the `save` port's recorded call with the typed text and on the promise that call returned
  resolving to the saved idea before it reads the saved idea in the pending list and the saved
  status. The remove and clear tests now use the same helper and wait on each port call's settled
  promise before reading the removed or cleared notice. No assertion was loosened and no timeout
  was raised.
- **Proof.** With the `await ideasBacklog.save(draftText)` write temporarily replaced by a fixed
  answer, the save test failed at the port wait with `AssertionError: expected "vi.fn()" to be called
  at least once` after 1113 ms, and the other three tests passed. Restored, the focused file passed
  4 of 4 in 264 ms with the default 1 s `waitFor` timeout and none raised.
- **Files touched.** `src/components/__tests__/suggestionsIdeasPort.render.test.tsx` (test commit
  `27757fe71`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F26 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/bo.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The branch lands through the Merge Train when main is green.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/f3b969fbe2989909e8c9be57` from fresh `origin/main` `6a1b61fef`, with
test commit `27757fe71`.

**Signal used.** `waitForPortSettled(fn, ...args)` waits with `waitFor` until the port mock's call
is recorded (and matches the expected arguments when given), then reads the last call's mock result
and awaits the returned promise, so the test settles the same promise the screen awaits. The
production calls are `await ideasBacklog.save(draftText)` in `IdeaCaptureComposer.handleSubmit`
(`src/components/SuggestionsBacklogScreen.tsx`), whose result drives `onIdeaSaved(result)` and
`setCapturedIdeas(result.ideas)`, `await ideasBacklog.remove(id)` in `handleDeleteIdea`, and
`await ideasBacklog.clear()` in `handleClearIdeas`.

**Remaining text waits in this file.** The load test waits on the rendered pending idea after the
`load` read port; it is a read, not a write.

**Checks.** Focused file 4/4 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
