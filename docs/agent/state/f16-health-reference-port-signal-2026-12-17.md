SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F16 health reference panel waits on folder and PDF port promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F16 of `workorder-test-signals-and-fixtures` by chat `cd90720` on branch
  `freebuff/d90720590e71158de8cd8be9`, cut from fresh `origin/main` `9504fef8c`.
- **What F16 really is.** The row said "waits on text where a health reference is saved; wait on
  the saved record." The store-row premise is wrong for this file: `HealthReferencePanel` keeps no
  store and writes no row (`src/components/HealthReferencePanel.tsx`). Its save ports are
  synchronous app-layer calls (`saveVetDocsLocationNote`, `markVetDocsBackedUpNow`,
  `snoozeVetDocsBackupReminder`, `setVetDocsReminderIntervalDays`,
  `addCustomRestrictedWikiSource`, `removeCustomRestrictedWikiSource`,
  `addCustomPreferredWikiSource`, `removeCustomPreferredWikiSource`) that return the updated
  record, and the location-note, wiki-source and reminder tests already assert the write port call
  synchronously and read the state the action sets; no rendered-text wait follows those saves. The
  async folder and PDF actions are app ports whose settled promises drive the status, scan,
  preview and download state: `connectVetDocsFolder`, `reauthorizeVetDocsFolder`,
  `refreshVetDocsFolderScan`, `disconnectVetDocsFolder`, `readVetPdfFromHandle` and
  `downloadBlobDirect`. Five folder/PDF tests waited on rendered text after those calls (or only on
  the port call count) without waiting for the returned promise.
- **What changed.** In `src/components/__tests__/healthReferencePanel.deep.render.test.tsx`, a
  `waitForPortSettled(port, callIndex, outcome)` helper waits on the port's recorded call and its
  settled promise (resolved, or rejected for the picker failure and refused re-authorization)
  inside `act`, then the test reads the screen. The five folder/PDF tests use it before reading
  the connected status, scan count, error alert, preview header or download call. Every screen
  assertion stays as it was. No assertion was loosened and no timeout was raised.
- **Proof.** With the six async port calls temporarily removed from the panel (connect,
  re-authorize, refresh handler, disconnect, read PDF and download copy used fixed answers), all
  5 changed tests failed at the port wait with `AssertionError` — `expected 0 to be greater than
  0`, and `expected 1 to be greater than 1` for the second refresh — not a timeout; the 14
  unchanged tests passed. Restored, the focused file passed 19 of 19 in 1006 ms with the default
  1 s `waitFor` timeout and none raised.
- **Files touched.** `src/components/__tests__/healthReferencePanel.deep.render.test.tsx` (test
  commit `44c009b0f`), `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`,
  `src/app/adminPlanRunSummary.ts` (generated renders), `docs/plans/workorder-test-signals-and-fixtures.yaml`
  (row F16 marked `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/d90720590e71158de8cd8be9` from fresh `origin/main` `9504fef8c`, with
test commit `44c009b0f`.

**Signal used.** `waitForPortSettled(port, callIndex, outcome)` waits with `waitFor` until
`port.mock.calls.length > callIndex`, checks the call result is a returned promise, and settles
that promise inside `act` (catching the rejection for `outcome: 'rejected'`). The production calls
are `await connectVetDocsFolder()` and `await reauthorizeVetDocsFolder()` in
`handleConnectFolder`/`handleReauthorizeFolder`, `await refreshVetDocsFolderScan()` in
`handleRefreshScan`, `await disconnectVetDocsFolder()` in `handleDisconnectFolder`,
`await readVetPdfFromHandle(fileHandle, entry.name)` in `handlePreviewEntry`, and
`await downloadBlobDirect(preview.fileName, preview.blob)` in `handleDownloadPreviewedPdf`
(`src/components/HealthReferencePanel.tsx`). Their resolved or rejected promises write the
status, scan entries, truncation flag, panel error, preview state and download call the tests
then read.

**Remaining text waits in this file.** The mount waits for the folder status copy and
`Showing 2 PDFs`/reminder/disabled-picker states read the initial `getVetDocsFolderStatus` and
`refreshVetDocsFolderScan` load or synchronous local state, and the failed folder status check
(`reports a failed folder status check and keeps the checking copy`) waits on the rendered error
after the rejected `getVetDocsFolderStatus` read port. The missing-handle and picked-file tests
read local state with no write port. The location-note, wiki-source and reminder saves assert
their synchronous write port calls and returned state directly.

**Checks.** Focused file 19/19 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
