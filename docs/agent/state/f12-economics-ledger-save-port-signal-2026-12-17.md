SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F12 economics ledger waits on its write ports, not on rendered text (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F12 of `workorder-test-signals-and-fixtures` by chat
  `freebuff/2bd22e7b322886b7836ac6ed` (`c2bd22e`) on branch `wo/f12-economics-ledger-save-port-signal`,
  based on fresh `origin/main` `1cebfaf78`.
- **What F12 really is.** The row said "waits on text where a ledger row is saved; wait on the saved
  row." That saved-row premise is wrong for this file. `EconomicsLedgerScreen` keeps no store and
  writes no ledger row: `activeData` is a prop from the parent, and every save is a handler port
  (`onSaveLedgerEntry`, `onSaveProcessingLog`, `onSaveYouthProjectBook`). The three ledger-save
  tests already wait on the `onSaveLedgerEntry` port call (`src/components/__tests__/economicsLedger.render.test.tsx:308`,
  `:333`, `:393`), and the processing, project and feed-log saves wait on `onSaveProcessingLog` and
  `onSaveYouthProjectBook`; the screen closes the dialog only after the port promise resolves. There
  is no rendered ledger row and no store row to wait on.
- **What changed.** Two real rendered-text waits after a write were fixed. The receipt test waited
  on the alert text after `getImageOptimizerPort().optimizeImageFile(file, 'compact')`
  (`src/components/EconomicsLedgerScreen.tsx:362`) rejects. The CSV export test read the
  `Exported 2 processing logs to CSV.` notice after clicking export, waiting only on the
  `downloadTextFile(...)` calls (`src/components/EconomicsLedgerScreen.tsx:335`, `:347`) without
  their settled promises. Both tests now pass a deferred port promise, check the recorded port call
  returned that promise, settle the promise inside `act`, and only then read the rendered alert or
  CSV notice and filename assertions. The other tests were left unchanged. No assertion was
  loosened and no timeout was raised.
- **Proof.** Removing the two `downloadTextFile(...)` port calls and the `optimizeImageFile(...)`
  port call from `EconomicsLedgerScreen.tsx` failed both changed tests at the port wait with
  `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times` — not at a timeout — and
  the other 11 tests still passed. Restored, the focused file passed 13 of 13 in 1.6 s of tests
  (4.3 s total) with the default 1 s `waitFor` timeout (test commit `5325d6145`).
- **Files touched.** `src/components/__tests__/economicsLedger.render.test.tsx` (test commit
  `5325d6145`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F12 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f12-economics-ledger-save-port-signal` from fresh `origin/main`
`1cebfaf78`, with test commit `5325d6145`.

**Signal used.** `deferAnswer<T>()` returns `{ promise, resolve, reject }`. The receipt test sets
`optimizerState.optimizeImageFile.mockReturnValueOnce(receiptAnswer.promise)`, waits with `waitFor`
for `optimizerState.optimizeImageFile` to be called once, checks
`mock.results[0]?.value === receiptAnswer.promise`, rejects it with `Could not decode image` inside
`act`, awaits the rejected port promise, then reads `screen.getByRole('alert').textContent`. The
export test sets `vi.mocked(downloadTextFile).mockReturnValueOnce(ledgerExport.promise)` and
`.mockReturnValueOnce(yieldsExport.promise)`, waits for one and then two recorded calls, checks each
`mock.results[i]?.value` is the deferred promise, resolves and awaits it inside `act`, then reads the
download filename calls and `Exported 2 processing logs to CSV.`. `downloadTextFile` is the module
mock at `src/components/__tests__/economicsLedger.render.test.tsx:31-34`; `optimizerState` is the
hoisted mock at `:36-44`.

**Remaining waits in this file.** The ledger save, edit/delete, processing save/delete, project
create/delete and feed-log save/remove tests wait on their port calls (`onSaveLedgerEntry`
`:308,333,393`, `onDeleteLedgerEntry` `:344`, `onDeleteProcessingLog` `:440`,
`onSaveProcessingLog` `:476`, `onSaveYouthProjectBook` `:520,548,563`,
`onDeleteYouthProjectBook` `:592`), and the dialog-close waits follow those port promises. The
blank-title, zero-amount, blank-project-title and blank-feed-description tests check validation
refusals with no write, and the initial-render/filter tests read fixture rows before any write.

**Landing note.** Merge the newest `origin/main` right before queueing and keep both sides of
additive README and wire conflicts. The README rows sit after F9's rows so later landings do not
conflict.

**Checks.** Focused file 13/13 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
