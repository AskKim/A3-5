SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F15 feed ledger waits on its write ports and settled promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F15 of `workorder-test-signals-and-fixtures` by chat `c5e9992` on branch
  `freebuff/5e9992bdff622fe9f28e47f1`, cut from fresh `origin/main` `c27d0c257`.
- **What F15 really is.** The row said "waits on text where a feed row is saved; wait on the saved
  row." `FeedLedgerScreen` keeps no store and owns no row: `useFeedLedgerBindings` reads the
  `snapshot` and `activeData` props and writes through the parent's ports. The parent route writes
  the feed batch and allocation rows. In this test the ports are mocks, so there is no store row to
  wait on. The save port `onSaveFeedBatch` returns `Promise<boolean>`; `handleSubmitBatch` awaits it
  and closes the editor dialog only when it resolves `true` (`setBatchModalOpen(false)`). The
  allocation port `onLogFeedAllocation` returns `Promise<boolean>` and clears the quantity and notes
  only when it resolves `true`. The purge port `onRunBiosecurityPurge` returns a promise whose
  settled state drives `purgeSubmitLock.isSubmitting`, which shows `Purging...` and then the purge
  button label again.
- **What changed.** In `src/components/__tests__/feedLedgerWorkflows.render.test.tsx`, a
  `deferAnswer<T>()` helper was added. The tag-photo OCR save test now gives `onSaveFeedBatch` a
  deferred promise, waits on the recorded call, checks the returned promise is that deferred
  promise, keeps the dialog open until it settles, then resolves it and awaits the port answer
  before checking the dialog is gone. The purging test now gives `onRunBiosecurityPurge` a deferred
  promise, waits on the recorded call and its settled promise before reading `Purging...` and the
  restored purge button. Every screen assertion stays. No timeout was raised and no test was
  removed.
- **Rest of the file.** The other save tests already waited on their write port calls:
  `removes an attached tag photo before saving`, `keeps an explicit unit and honours the cage-sync
  toggle`, `defaults an empty recall note and clears the flag on confirmation` and `keeps stored
  batch quantities when bags or unit change, and saves the threshold` each wait on
  `onSaveFeedBatch` or `onLogFeedAllocation` being called and assert the call arguments, with no
  rendered text wait after the write. The OCR reader error test waits on text after the
  `captureFeedTagWithPreCompressionOcr` read rejects, not after a feed row save. The lightbox tests
  wait on the `onLoadFullTagPhoto` read port and the image source, and the CSV test waits on the
  `downloadTextFile` export port.
- **Proof.** With the `onSaveFeedBatch` call in `handleSubmitBatch` temporarily removed (a fixed
  `true` answer instead), the OCR save test failed at its port wait with
  `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`; the two unchanged
  save tests on the same handler also failed at their port waits. With the `onRunBiosecurityPurge`
  call in `FeedLedgerBiosecurityTab` temporarily removed, the purge test failed at its port wait
  with `AssertionError: expected "vi.fn()" to be called with arguments: [ { windowDays: 60 } ]`.
  Restored, the focused file passed 16 of 16 in 2412 ms with the default 1 s `waitFor` timeout and
  none raised.
- **Files touched.** `src/components/__tests__/feedLedgerWorkflows.render.test.tsx` (test commit
  `635e2c8a1`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F15 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/5e9992bdff622fe9f28e47f1` from fresh `origin/main` `c27d0c257`, with
test commit `635e2c8a1`.

**Signal used.** `deferAnswer<T>()` returns `{ promise, resolve, reject }`. The OCR save test sets
`spies.onSaveFeedBatch.mockReturnValueOnce(saveAnswer.promise)`, waits for the call with
`waitFor`, checks `mock.results[0]?.value === saveAnswer.promise`, confirms the dialog is still in
the document, resolves `true`, awaits `expect(savePortAnswer).resolves.toBe(true)`, then waits for
the dialog to leave. The purge test passes `purge: () => purgeAnswer.promise` to `renderFeed`,
waits for `onRunBiosecurityPurge` to be called with `{ windowDays: 60 }`, checks
`mock.results[0]?.value === purgeAnswer.promise`, reads `Purging...` while it is pending, resolves
the answer, awaits `expect(purgePortAnswer).resolves.toEqual({ purgedCount: 1, reclaimedBytes: 2048 })`,
then waits for the purge button label to return.

**Production calls.** `FeedLedgerScreen` delegates to `useFeedLedgerBindings`. `handleSubmitBatch`
calls `await onSaveFeedBatch({...})` at `src/components/feed-ledger/useFeedLedgerBindings.tsx:440`
and closes the modal with `if (ok) setBatchModalOpen(false)` just after. `handleSubmitAllocation`
calls `await onLogFeedAllocation(...)` and clears the form on `ok`.
`FeedLedgerBiosecurityTab.tsx:129` runs `purgeSubmitLock.runLocked(() =>
onRunBiosecurityPurge({ windowDays: purgeWindowDays }))`, and the button label reads
`purgeSubmitLock.isSubmitting ? 'Purging...' : ...`.

**Remaining text waits in this file.** The OCR scan warning and reader-error waits read text after
the `captureFeedTagWithPreCompressionOcr` read port (mock `mocks.capture`), not a feed row write.
The lightbox tests wait on `onLoadFullTagPhoto`; the CSV export test waits on `downloadTextFile`;
the allocation guard tests, manufacturer directory tests and species hub back button read
synchronous local state. The four save tests named in PART 1 already wait on their write port calls.

**Checks.** Focused file 16/16 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
