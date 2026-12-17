SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F9 development panels wait on the quota-probe port, not on rendered text (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F9 of `workorder-test-signals-and-fixtures` by chat `freebuff/ffb894d8867e91a294fed1`
  (`cffb884`), based on fresh `origin/main` `2258499e5`.
- **What F9 really is.** The row said "waits on text where a developer override is written; wait on
  the stored override." That premise is wrong for this file. `DevelopmentScreen` keeps no store
  (`src/components/DevelopmentScreen.tsx:70-116` takes snapshot, engine and handler props only), and
  no test here writes a developer override: the PWA update-policy override path
  (`handleUpdatePolicySelect` calls `pwaUpdate.setPolicy(check.policy)` at
  `src/components/DevelopmentScreen.tsx:370-383`) is mocked as `portState.setPolicy` at
  `src/components/__tests__/developmentPanels.render.test.tsx:27,86` but no test clicks it. There is
  no stored override row to wait on.
- **What changed.** The file had one rendered-text wait, in the storage workspace probe test. The
  panel action `handleRunQuotaProbe` (`src/components/DevelopmentScreen.tsx:288-300`) awaits the app
  port `verifyStorageQuotaForDiagnosticAction(...)`, writes the answer to `quotaProbeReport` state
  (`setQuotaProbeReport(res)`), then calls the `onRefreshStorageStatus` handler prop and
  `refreshOpfsInspector()`. The old test waited on `onRefreshStorageStatus` and then on the rendered
  headline. The test now records the quota port through a hoisted `portState.verifyQuota` mock,
  passes a deferred promise from it, waits on the recorded port call and its settled promise before
  reading the headline and OPFS inventory, and keeps every screen assertion. No assertion was
  loosened and no timeout was raised.
- **Proof.** Removing the `verifyStorageQuotaForDiagnosticAction(...)` port call from
  `handleRunQuotaProbe` failed the test at the port wait
  (`AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`), not at a timeout.
  Removing the `setQuotaProbeReport(res)` state write failed the test at the rendered headline
  (`TestingLibraryElementError: Unable to find an element with the text: Quota headroom OK for the
  archive probe`). Restored, the focused file passed 8 of 8 in 1.86 s of tests with the default 1 s
  `waitFor` timeout (test commit `45bbb9837`).
- **Files touched.** `src/components/__tests__/developmentPanels.render.test.tsx` (test commit
  `45bbb9837`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F9 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/ffb88494d8867e91a294fed1` from fresh `origin/main` `2258499e5`, with
test commit `45bbb9837`.

**Signal used.** `deferred<T>()` returns `{ promise, resolve, reject }`. The test sets
`portState.verifyQuota.mockReturnValueOnce(quotaAnswer.promise)`, clicks `Run Quota Pre-Flight
Probe`, waits with `waitFor` for `expect(portState.verifyQuota).toHaveBeenCalledTimes(1)`, resolves
`quotaAnswer` with `quotaHeadroomReport()` and awaits it inside `act`, waits for
`onRefreshStorageStatus` to be called (which runs after `setQuotaProbeReport(res)`), then reads
`Quota headroom OK for the archive probe`, `vault-2026-11.json` and `Collection Footprint`. The
production call is `await verifyStorageQuotaForDiagnosticAction({...})` at
`src/components/DevelopmentScreen.tsx:292`, followed by `setQuotaProbeReport(res)` at `:298`
(mocked in the test through `vi.mock('../../app/ports/storageProtection')`).

**Remaining text waits in this file.** The other seven tests read initial-render text (header,
telemetry strip, tier matrix, four workspace tabs, runtime workspace, the invalid manual diagnostic
trigger, and the armed reset gate that never calls `onClearAllRecords`) and drive no write port.

**Checks.** Focused file 8/8 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
