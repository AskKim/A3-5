SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F25 suggestions backlog waits on its save and clear ports (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F25 of `workorder-test-signals-and-fixtures` by chat `ccf1e8f` on branch
  `freebuff/cf1e8f13bf03a4db7a74e98a`, cut from fresh `origin/main` `6a1b61fef`.
- **What F25 really is.** The row said "waits on text where a backlog entry is saved; wait on the
  saved entry." The store-row premise is wrong for this file: `SuggestionsBacklogScreen` keeps no
  store and owns no backlog row. The save is the `await ideasBacklog.save(draftText)` port call in
  `IdeaCaptureComposer` (`src/components/SuggestionsBacklogScreen.tsx:137`); its resolved
  `{ entry, ideas, truncated }` drives the pending list, the feedback notice and the closed
  composer, and its rejection drives the alert and kept composer. The clear is the
  `await ideasBacklog.clear()` port call (`:442`), whose resolved list drives the cleared notice
  and empty list.
- **What changed.** Four tests in
  `src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx` now wait on those port
  calls and their settled promises (new `waitForWrite` helper, resolved or rejected) before reading
  rendered text: the composer save lists the saved idea, the trimmed save reports the trimmed
  notice, the failed save keeps the composer and shows the alert, and Clear All empties the list.
  The saved-entry and trimmed tests check the returned record they asked for; every screen
  assertion stays; no timeout was raised.
- **Proof.** With the `ideasBacklog.save` and `ideasBacklog.clear` calls temporarily removed from
  `SuggestionsBacklogScreen.tsx`, the focused file failed 4 of 12 at the port waits with
  `AssertionError: expected 0 to be greater than 0`, not a timeout, and the other 8 passed.
  Restored, the focused file passed 12 of 12 in 871 ms with the default 1 s `waitFor` timeout and
  none raised (test commit `d304dadc8`).
- **Files touched.** `src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx`
  (test commit `d304dadc8`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F25 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/bo.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. Main is CI-red at this writing, so the branch is pushed and not
  queued through the Merge Train until main is green.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, the keep-off list, `AskKim/Pedigree`, `export/`, `import/`, `upload/` and
  `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/cf1e8f13bf03a4db7a74e98a` from fresh `origin/main` `6a1b61fef`,
test commit `d304dadc8`.

**Signal used.** `waitForWrite(spy, callIndex, outcome)` waits with `waitFor` until the port spy
records its call, checks the recorded result is a promise, and settles that promise inside `act`
(catching the rejection for `outcome: 'rejected'`). The production calls are
`await ideasBacklog.save(draftText)` at `src/components/SuggestionsBacklogScreen.tsx:137`, whose
result goes to `onIdeaSaved(result)` (`setCapturedIdeas`, `showTransientFeedback`) and `onClose`,
and whose error sets `formError`; and `await ideasBacklog.clear()` at `:442`, whose result sets
`capturedIdeas` and the cleared notice.

**Remaining waits in this file.** The clipboard, markdown export and JSON export tests wait on the
`copyTextWithFallback` and `downloadTextFile` file ports, not on a backlog entry save. The
bundled-backlog, validation, cancel, load-error and back tests run no write.

**Checks.** Focused file 12/12 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
