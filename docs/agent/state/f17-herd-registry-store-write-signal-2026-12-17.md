SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F17 herd registry waits on its store writes (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F17 of `workorder-test-signals-and-fixtures` by chat `cc77667` on branch
  `freebuff/c77667a905c6825311be4cb5`, cut from fresh `origin/main` `9504fef8c` and merged with
  `origin/main` `c71eb2497` before landing.
- **What F17 really is.** The row said "waits on text where a herd action writes; wait on the herd
  rows the store holds." That store-row premise is wrong for this file. `HerdScreen` reads its rows
  from the `snapshot` prop (and `activeData`), and the test passes a stateless no-op store stub
  (`buildHerdStoreStub(snapshot, ...)` at `src/components/__tests__/herdRegistry.render.test.tsx:187`).
  There are no store-held herd rows to wait on. Each herd action writes through the store method on
  that stub: `store.addCareLog` in `submitCareLog` and `recordShowLeg`
  (`src/components/HerdScreen.tsx:1033`, `:1072`), `store.deleteSpeciesTestingData` in
  `finishSampleAsk` (`:371`), `store.archiveAnimals` in `HerdBulkActionBar`
  (`src/components/herd/HerdBulkActionBar.tsx:93`, `:108`) and `AnimalProfileView`
  (`src/components/herd/AnimalProfileView.tsx:279`), `store.deleteAnimalsBatch` through
  `onDeleteAnimalsBatch` (`HerdBulkActionBar.tsx:134`,
  `src/components/herdScreenStoreProps.ts:163`), and `store.saveAnimal` for the attention resolve in
  `AnimalProfileView.tsx:385`.
- **What changed.** Nine tests in `src/components/__tests__/herdRegistry.render.test.tsx` now wait
  on those store write calls and their settled promises (new `waitForWrite` helper) before reading
  rendered text: batch delete stays cleared, archive/restore stays cleared, show-leg recorded notice,
  storage-refused show-leg alert, closed weight form, refused health/vet form, archived restore and
  needs-attention resolve, sample delete then lazy editor dialog, and the held sample delete then
  dialog. The store spies for `saveAnimal`, `archiveAnimals` and `deleteAnimalsBatch` now return
  promises matching the real store. The sample delete tests dropped their 5 s dialog timeout for the
  default wait. Every screen assertion stays; no timeout was raised.
- **Proof.** Temporarily removing those store write calls from `HerdScreen.tsx`,
  `HerdBulkActionBar.tsx` and `AnimalProfileView.tsx` failed 13 tests with assertion errors at the
  write waits (`expected 0 to be greater than 0` or `expected "vi.fn()" to be called 1 times, but got
  0 times`), including all 9 changed tests, and not at a timeout; the other 35 passed. Restored, the
  focused file passed 48 of 48 in 3.4 s with the default 1 s `waitFor` timeout and none raised (test
  commit `a1fa52f0c`; re-run after merging `origin/main` `c71eb2497`, which added four breed-filter
  and weight-unit tests to the file).
- **Files touched.** `src/components/__tests__/herdRegistry.render.test.tsx` (test commit
  `a1fa52f0c`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F17 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/`, `old/` and the other test files.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/c77667a905c6825311be4cb5` from fresh `origin/main` `9504fef8c`, test
commit `a1fa52f0c`, merged with `origin/main` `c71eb2497` before landing.

**Signal used.** `waitForWrite<T>(spy, callIndex)` waits with `waitFor` for the spy to record its
call, checks the recorded result is a promise, awaits it inside `act`, and returns the settled value.
The calls are `store.addCareLog(...)` in `HerdScreen.tsx:1033` (`submitCareLog`) and `:1072`
(`recordShowLeg`), `store.deleteSpeciesTestingData(...)` at `HerdScreen.tsx:371` (`finishSampleAsk`),
`store.archiveAnimals(...)` at `HerdBulkActionBar.tsx:93,108` and
`AnimalProfileView.tsx:279`, `onDeleteAnimalsBatch` -> `store.deleteAnimalsBatch(...)` at
`HerdBulkActionBar.tsx:134` and `herdScreenStoreProps.ts:163`, and `onSaveAnimal` ->
`store.saveAnimal(...)` at `AnimalProfileView.tsx:385`.

**Remaining waits in this file.** The other care-log submit tests (`maps health scores`, `saves a new
record score`, `records a palpation`, `disables the show-leg button`) already wait on the
`onAddCareLog` port call; the show-leg refusal test runs no write; the delete-care-log test asserts
the `onDeleteCareLog` call; the lazy-dialog tests that run no herd write keep their existing 5 s
lazy-import timeouts. The cancel, filter, sort, page and read-only tests drive no write.

**Checks.** Focused file 48/48 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
