SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F3 animal editor waits on the save port and its promise (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F3 of `workorder-test-signals-and-fixtures` by chat `c98bc5` on branch
  `wo/f3-animal-editor-save-port-signal`, cut from fresh `origin/main` `da53e72c2`.
- **What F3 really is.** The row said "waits on text where the editor saves; wait on the animal row
  the save writes." `AnimalEditorModal` holds no store and writes no animal row: the parent passes
  `onSave`, the editor calls `onSave(draft, stagedPhotos)` as its save port, and it uses the saved
  id that port returns. In this test `onSave` is a `vi.fn()` mock, so there is no animal row to
  wait on. Every one of the 14 tests that expect a save already waited on
  `expect(spies.onSave).toHaveBeenCalledTimes(1)`, not on text. Two save-path tests still read
  text: the sale/offload test read the offload prompt after the save resolved, and the cross-tab
  conflict test read the conflict alert after the save rejected.
- **What changed.** The test helper accepts a deferred `savePromise`. The sale/offload test asserts
  the offload prompt is absent while the save is in flight, resolves the promise with the saved id
  `a-kit`, awaits the promise, then reads the prompt and clicks the offload button. The cross-tab
  conflict test waits on the `onSave` port call once with the typed draft, rejects the save promise
  with the `ConcurrentEditConflictError`, awaits the rejection, then reads the conflict alert. No
  assertion was loosened and no timeout was raised.
- **Proof.** With the `await onSave(` call in `executeSave` temporarily replaced so the port is
  never called, 14 tests failed at the port wait (`expected "vi.fn()" to be called 1 times, but got
  0 times`), including both changed tests. Restored, the focused file passed 24 of 24 in 1.73 s
  (2.91 s total) with the default 1 s `waitFor`/`findBy` timeout.
- **Files touched.** `src/components/__tests__/animalEditor.deep.render.test.tsx` (test commit
  `be9cb4f85`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F3 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f3-animal-editor-save-port-signal` from fresh `origin/main` `da53e72c2`.

**Signal used.** `renderEditor` takes `savePromise?: Promise<string | null>` and its `onSave` mock
returns that promise instead of an immediately resolved value. The sale/offload test holds the
promise open, checks `queryByText('Offload full photos and care logs?')` is `null`, calls
`resolveSave('a-kit')`, awaits `saveAttempt`, then uses `findByRole` for the offload button. The
cross-tab conflict test rejects `saveAttempt` with `ConcurrentEditConflictError` after
`expect(spies.onSave).toHaveBeenCalledTimes(1)` and awaits
`expect(saveAttempt).rejects.toBe(conflict)` before reading the alert.

**Remaining text waits.** Pre-write validation and guard tests (Grand Champion, GC Eligible, sex
change, duplicate ear tag, over-capacity, delete confirmation) wait on alert or dialog text where
no save port call happens, and the offload button click, Reload This Animal click and delete flow
already wait on their `onSave`, `onOffloadRetiredAnimal` or `onDelete` port calls.

**Checks.** Focused file 24/24 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.
