SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F11 diagnostics panel waits on copy and write ports (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F11 of `workorder-test-signals-and-fixtures` by chat `cd4cfd9` on branch
  `freebuff/d4cfd9ff46fb7fd923ba7a88`, based on fresh `origin/main` `fe8446fb4`.
- **What F11 really is.** The row said "waits on text where a diagnostics entry is copied or
  written; wait on that entry." `DiagnosticsAndSupportPanel` keeps no store
  (`src/components/diagnostics/useDiagnosticsBindings.ts` holds React state and reads/writes through
  the diagnostics port and handler props). There is no store row to wait on. The copied report goes
  through the clipboard port `copyTextWithFallback`; the log entry, config, clear, export, quota,
  photo-prune, health, cache and rebuild writes go through the diagnostics port, the
  `verifyStorageQuotaForDiagnosticAction` port and the panel's handler props. Those port calls and
  their settled promises drive the screen state (`copiedSummary`, `manualCopyBox`, `config`,
  `entries`, `feedback`, `quotaWarningGate`, `photoFootprint`, `recoveryFeedback` and the rest), so
  the promises are the real entry signal.
- **What changed.** The test now has `deferred<T>()` and `settleRefresh(...)` helpers. Thirteen
  text-wait tests wait on the recorded port call and its settled promise (resolved or rejected)
  before reading the rendered status, copy label, selectable box, quota warning, report, feedback or
  closed confirmation; `updateDiagnosticConfig` is synchronous, so the retention test waits on the
  recorded config write call and the refresh it starts. Every screen assertion stays. No timeout was
  raised and no test was removed.
- **Proof.** With the write port calls temporarily removed from the panel and its cards
  (`updateDiagnosticConfig` retention write, `downloadTextFile` JSON write, `downloadBinaryFile`,
  `shareBinaryFileOrDownload`, `copyTextWithFallback`, `verifyStorageQuotaForDiagnosticAction`,
  `clearAllDiagnosticLogs`, photo prune/re-optimize writes, health scan, database reset, cache purge
  and rebuild), all 13 changed tests failed at a port wait with `AssertionError` (for example
  `expected "vi.fn()" to be called 1 times, but got 0 times`), not at a timeout; the copies test was
  also run alone and failed at `copyTextWithFallback` called once. The unchanged heavy-bundle test
  also failed at its shared `downloadBinaryFile` wait. Restored, the focused file passed 19 of 19 in
  2015 ms with the default 1 s `waitFor` timeout and none raised (test commit `cf42d3a6b`).
- **Files touched.** `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx` (test
  commit `cf42d3a6b`), `KNOWLEDGE_BASE.md` (regenerated test-line count),
  `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F11 marked `[DONE]` and rewritten to
  the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/d4cfd9ff46fb7fd923ba7a88` from fresh `origin/main` `fe8446fb4`, with
test commit `cf42d3a6b`.

**Signal used.** `deferred<T>()` returns `{ promise, resolve, reject }`. Each changed test queues
`mockReturnValueOnce(answer.promise)` (or `mockImplementationOnce` for `clearAllDiagnosticLogs`,
which also clears `state.entries`), waits for the port's recorded call, checks
`mock.results[index]?.value === answer.promise`, resolves or rejects inside `act`, and then reads the
screen. `settleRefresh(listCallsBefore, summaryCallsBefore)` waits for the `listDiagnosticLogs` and
`getDiagnosticSummary` calls started by `refreshDiagnostics` and settles them. The production calls
are `updateDiagnosticConfig` in `handleRetentionChange`, `await downloadTextFile` in
`handleDownloadLogsTxt`/`handleDownloadLogsJson`, `await downloadBinaryFile` and
`await shareBinaryFileOrDownload` in `handleBuildBundle`,
`await verifyStorageQuotaForDiagnosticAction` in `handleBuildBundle`, `handleReoptimizeOversized`,
`handlePurgeCorruptedCaches` and `handleRebuild`, `await copyTextWithFallback` in
`handleCopySupportText`, `clearAllDiagnosticLogs().then(...)` in `DiagnosticsLogViewer`,
`onAnalyzePhotoFootprint`, `onPruneOrphanPhotos`, `onReoptimizeOversizedPhotos`,
`onPruneFullResPhotoPayloads`, `onScanDatabaseHealth`, `onRepairDatabaseHealth`,
`onResetDatabaseConnection` and `onPurgeCorruptedCaches`.

**Remaining text waits in this file.** The live-metrics filter test, emergency-trace banner,
initial log count, native-container metadata, invalid-recipient alert, heavy-bundle caution and
`visibleSections` checks read initial-render or synchronous local-gate text and drive no write port.

**Checks.** Focused file 19/19 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
