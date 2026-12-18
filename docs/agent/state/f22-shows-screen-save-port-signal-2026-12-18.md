SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F22 shows screen waits on the saved show-entry port signal (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F22 of `workorder-test-signals-and-fixtures` by chat `c30083b` on branch
  `freebuff/30083b3fbfdd3bbb08ade591`, based on fresh `origin/main` `c71eb2497`.
- **What F22 really is.** The row said "waits on text where a show entry is saved; wait on the saved
  entry." That store-row premise is wrong for this file. `ShowsScreen` keeps no store and owns no
  saved show entry: `shows` is a prop, and the show entry write is the `onSaveShow(entry)` port call
  (`src/components/ShowsScreen.tsx:438`), whose returned `Promise<boolean>` drives the cleared form
  and closed dialog. The test passes a mock port. All five save tests already waited on the
  `onSaveShow` call being recorded.
- **What changed.** The new-show test had one rendered wait after the save: it waited for the dialog
  to close. It now passes a deferred `onSaveShow`, checks the saved entry payload and that the
  returned promise is that deferred answer while the dialog is still open, resolves the answer and
  awaits it inside `act`, and only then reads the closed dialog. The withdrawal, edit, E-Leg attach
  and upcoming-show save tests now also await the port's resolved answer before reading the saved
  payload or ending. No assertion was loosened and no timeout was raised.
- **Proof.** Temporarily removing the `await onSaveShow({...})` call from `ShowsScreen.tsx` failed all
  five save tests at the port wait with `AssertionError: expected "vi.fn()" to be called 1 times,
  but got 0 times`, and the other nine tests still passed. Restored, the focused file passed 14 of
  14 in 0.79 s of tests (2.55 s total) with the default 1 s `waitFor` timeout and none raised (test
  commit `ac3c9941c`).
- **Files touched.** `src/components/__tests__/showsScreen.render.test.tsx` (test commit `ac3c9941c`),
  `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F22 marked `[DONE]` and rewritten to
  the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/bo.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it while main is green.
- **Never touched.** `prompts/master_system_prompt.md`, the scorecard, deploy files, budgets, the
  keep-off list, `docs/agent/known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/30083b3fbfdd3bbb08ade591` from fresh `origin/main` `c71eb2497`, with
test commit `ac3c9941c`.

**Signal used.** `deferAnswer<T>()` returns `{ promise, resolve, reject }`. The new-show test builds
`savePort = vi.fn<ShowsScreenProps['onSaveShow']>(() => saveAnswer.promise)` and passes it through
the new optional `onSaveShow` argument of `renderShows`. It waits with `waitFor` for
`onSaveShow` to be called once, checks `mock.results[0]?.value === saveAnswer.promise`, reads the
saved entry payload from `mock.calls[0][0]` (`name`, `species`, `enteredAnimalIds`, `results`),
checks the dialog is still open, resolves `saveAnswer` with `true` and awaits the port promise inside
`act`, then waits for the dialog to be gone. The withdrawal, edit, E-Leg attach and upcoming-show
tests keep their `waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1))` and add
`await expect(onSaveShow.mock.results[0]?.value).resolves.toBe(true)` before reading the saved
payload.

**Remaining waits in this file.** The name-only-spaces and future-date validation refusals wait on
their `role="alert"` text with no write. The E-Leg cert-cap and optimizer-failure tests wait on the
`optimizeImageFile` upload port and `vaultLabel()` after the upload, not after a save. The entry-form
preview test waits on headings after read-only preview changes, and the delete tests read local
confirmation state.

**Landing note.** Merge the newest `origin/main` right before queueing and keep both sides of
additive README and wire conflicts. The README rows sit just after F16's rows.

**Checks.** Focused file 14/14 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
