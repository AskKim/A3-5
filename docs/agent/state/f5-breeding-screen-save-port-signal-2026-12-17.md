SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F5 breeding screen waits on its save ports and their promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F5 of `workorder-test-signals-and-fixtures` by chat `cb93c1e` on branch
  `wo/f5-breeding-save-port-signal`, cut from fresh `origin/main` `d43af35ef`.
- **What F5 really is.** The row said "waits on text where a pairing or litter is saved; wait on
  the record the save writes." That premise is wrong for this screen. `BreedingScreen` holds no
  store and writes no pairing or litter record: its save path is `useBreedingBindings`, which
  awaits the `onLogBreeding(params)` port call for a pairing and the `onUpdateOutcome(record, patch)`
  port call for a litter outcome or weaned-kit add. The parent route's store writes the record. In
  this test both ports are `vi.fn()` mocks, so there is no saved row to wait on. Both ports return
  `Promise<boolean>`; `true` drives the cleared form, the confirmation notice, the dialog close and
  the kit notice, while `false` keeps the notes and the dialog open.
- **What changed.** The test now has a `deferAnswer<T>()` helper. Eight pairing and litter save
  tests now wait on the port's recorded call, check the returned promise is that deferred promise,
  resolve it to the boolean the port answers with, await it, and only then read the cleared form,
  status notice, dialog close or kit confirmation. The other save tests already waited on the port
  call before reading the recorded patch. No assertion was loosened and no timeout was raised.
- **Proof.** With `const ok = await onLogBreeding(params);`, `const ok = await onUpdateOutcome(rec, {`
  and `const ok = await onUpdateOutcome(editingRecord, {` in `useBreedingBindings.tsx` temporarily
  replaced so the port calls never run, 14 tests failed at the port wait (`expected "vi.fn()" to be
  called 1 times, but got 0 times`) with the default 1 s `waitFor` timeout. Restored, the focused
  file passed 43 of 43 in 4.14 s of tests (5.64 s total) with no timeout above the default 1 s.
- **Files touched.** `src/components/__tests__/breedingScreen.deep.render.test.tsx` (test commit
  `b444db925`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F5 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f5-breeding-save-port-signal` from fresh `origin/main` `d43af35ef`.

**Signal used.** `deferAnswer<boolean>()` returns `{ promise, resolve, reject }`. Each changed test
passes a mock port returning `answer.promise`, waits with `waitFor` for the port call, checks
`mock.results[0]?.value === answer.promise`, resolves the deferred promise to `true` or `false`,
awaits the port answer with `resolves`, then reads the cleared form, notice, dialog or confirmation.
`useBreedingBindings` calls `await onLogBreeding(params)` in `handleLogSubmit`,
`await onUpdateOutcome(rec, ...)` in `addWeanedKitsToHerd`, and
`await onUpdateOutcome(editingRecord, ...)` in `submitOutcome`.

**Remaining text waits.** Pre-save validation and guard tests (duplicate-id override prompt, future
kindling date, empty kindling date) wait on text or on the port staying uncalled where no save port
call happens. Delete prompts wait on their alert and the stale-chore shift test already waits on the
`onRecalculatePostBirthTasks` port call.

**Checks.** Focused file 43/43 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.
