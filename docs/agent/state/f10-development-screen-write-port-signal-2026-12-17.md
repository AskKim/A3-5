SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F10 development screen waits on its write ports and settled promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F10 of `workorder-test-signals-and-fixtures` by chat `c8f304e` on branch
  `freebuff/8f304e48099e7fbd027afa81`, cut from fresh `origin/main` `613d8a11d`.
- **What F10 really is.** The row said "waits on text where a developer action writes; wait on the
  store row it writes." That premise is wrong for this file. `DevelopmentScreen` keeps no store and
  writes no row. Its actions call handler props (`onCreateVerifiedPreUpgradeBackup`,
  `onSaveManualOpfsVaultBackup`, `onHydrateSnapshotForExport`, `onSeedAllSpecies`,
  `onClearLocalSyncAndReminderState`, `onClearAllRecords`, `onRestoreFactoryDefaults`) and app ports
  (`verifyStorageQuotaForDiagnosticAction`, `runOpfsExportCanary`, `sweepOrphanedOpfsTmpOnBoot`,
  `flushOpfsBackupsToSyncFolder`, `pwaUpdate.checkNow`), and write their answers into React screen
  state (`quotaProbeReport`, `opfsToolFeedback`, `preUpgradeFeedback`, `updateCheckFeedback`,
  `triggerFeedback`, `labFeedback`, `labError`). Twelve tests read rendered text after one of those
  writes without first waiting on the port.
- **What changed.** In `src/components/__tests__/developmentScreen.deep.render.test.tsx`, the
  inline quota stub became a hoisted `portState.verifyQuota` mock with a `quotaProbeResult()` helper.
  The twelve tests now wait on each port's recorded call and its settled promise (resolved, or
  rejected for the reset failure) before reading the feedback, status, alert or closed in-flight
  note. The two in-flight seed and reset tests also await the returned promise after releasing it.
  Every rendered text assertion stays as it was. No assertion was loosened and no timeout was raised.
- **Proof.** With the port calls temporarily removed from the screen and workspace components (the
  handlers used fixed answers instead of calling their ports), all 12 changed tests failed at the
  port wait with `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times` — not a
  timeout — and the 4 unchanged tests passed. Restored, the focused file passed 16 of 16 in 2.68 s
  with the default 1 s `waitFor` timeout and none raised.
- **Files touched.** `src/components/__tests__/developmentScreen.deep.render.test.tsx` (test commit
  `2af965fa8`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F10 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/8f304e48099e7fbd027afa81` from fresh `origin/main` `613d8a11d`, with
test commit `2af965fa8`.

**Signal used.** Each changed test waits with `waitFor` for the port's recorded call, awaits the
promise recorded in `mock.results`, and only then reads the rendered text. The calls are
`await verifyStorageQuotaForDiagnosticAction(...)` (`src/components/DevelopmentScreen.tsx`),
`await runOpfsExportCanary(snapshot)`, `await sweepOrphanedOpfsTmpOnBoot()`,
`await onRefreshStorageStatus()` / `await refreshOpfsInspector()` plus
`await flushOpfsBackupsToSyncFolder()`, `await onCreateVerifiedPreUpgradeBackup()`,
`await onSaveManualOpfsVaultBackup(...)` (`src/components/development/StorageWorkspace.tsx`),
`await pwaUpdate.checkNow(true)` (`src/components/development/RuntimeSyncWorkspace.tsx`),
`await onSeedAllSpecies()` (`src/components/development/LogsSupportWorkspace.tsx`), and
`await onHydrateSnapshotForExport(snapshot)`, `await onClearLocalSyncAndReminderState()`,
`await onClearAllRecords()`, `await onRestoreFactoryDefaults()` in `DevelopmentScreen.tsx`. The
rejected `onClearAllRecords` promise is awaited with `.rejects.toThrow` before the alert is read.

**Remaining text waits in this file.** The Manual Offline Mode notice test, the manual offline /
reachability / idle-worker reclaim test and the short-diagnostic-message test assert synchronous
writes after a sync port call; the paused freeze queue reload test already waits on the
`loadAllSyncOperationsFromIdb` port call count; the OPFS namespace expansion tests read local
view state.

**Landing note.** `docs/agent/state/REMAINING_WORK.md` is left at the merge base's version in the
landing commit so the Merge Train's `post-git-merge.sh` regenerates it with the F10 count after the
merge; the branch's own tree with `npm run plans:index -- --write` passed `verify:remaining-work`.
The wire entry sits at the bottom of `chats.md` and the README rows at the end of their tables so
later landings that prepend rows do not conflict.

**Checks.** Focused file 16/16 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
