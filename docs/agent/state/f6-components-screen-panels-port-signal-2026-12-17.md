SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F6 components screen panels wait on the dev console ports and state writes (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F6 of `workorder-test-signals-and-fixtures` by chat `cf255d5` on branch
  `freebuff/f255d54a06e3f3108140eb81`, cut from fresh `origin/main` `4f4330e34`.
- **What F6 really is.** The row said "waits on text where a panel action writes; wait on the store
  row it writes." That premise is wrong for most of this file. `DevelopmentScreen` keeps no store
  and writes no row; its actions call ports (`onPurgeOpfsTmp`, `onClearAllRecords`,
  `onClearLocalSyncAndReminderState` and `onRestoreFactoryDefaults` handler props;
  `verifyStorageQuotaForDiagnosticAction`, `runOpfsExportCanary` and `terminateIdleArchiveWorker`
  app ports) and write the answers into React screen state (`labFeedback`, `quotaProbeReport`,
  `opfsToolFeedback`, `workerActionFeedback`). `SampleDataNotice` writes no row: its removal calls
  `onRemoveAllSampleData` and resets the busy and confirming state after that promise settles. The
  `SpeciesDashboardScreen` hub tests already waited on their store mock calls
  (`store.saveTask`, `store.saveCage`, `store.assignAnimalToCage`, `store.toggleTaskCompleted`,
  `store.deleteTask`, `store.recalculateBreedingPostBirthTasks`), so they needed no change.
- **What changed.** The five text-wait tests now wait on the real signal. In
  `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx`, a `deferred<T>()` helper and
  three hoisted port mocks (`verifyQuota`, `runCanary`, `terminateWorker`) record each port call.
  The purge/wipe, sync/factory and `SampleDataNotice` removal tests pass deferred promises through
  the port props; the quota probe, export canary and archive-worker tests mock the app ports and
  wait on the recorded call and its settled promise before reading the rendered feedback. The quota
  and canary tests now open their real panel headers and click their probes (the old text checks
  matched static labels, so they passed without driving the write). No assertion was loosened and
  no timeout was raised.
- **Proof.** With the port calls temporarily removed, the four `DevelopmentScreen` tests failed at
  the port wait (`expected "vi.fn()" to be called 1 times, but got 0 times`), and the
  `SampleDataNotice` removal test failed because the busy state never held; restoring the port calls
  and temporarily removing the state writes (`setLabFeedback`, `setQuotaProbeReport`,
  `setOpfsToolFeedback`, `setWorkerActionFeedback`, `setConfirming`) made all five tests fail at
  the rendered feedback or closed confirmation. Each of the wipe, canary-success and factory-reset
  state writes was also removed alone and failed its own test at that rendered text. Restored, the
  focused file passed 66 of 66 in 4.30 s of tests (5.58 s total) with the default 1 s `waitFor`
  timeout.
- **Files touched.**
  `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx` (test commit `10c548a1d`),
  `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F6 marked `[DONE]` and rewritten to
  the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/f255d54a06e3f3108140eb81` from fresh `origin/main` `4f4330e34`.

**Signal used.** `deferred<T>()` returns `{ promise, resolve, reject }`. Port-prop tests pass a mock
returning `answer.promise`, wait with `waitFor` for the recorded call, resolve the deferred answer,
await it inside `act`, then read the state the component wrote. App-port tests assert the recorded
port call count, resolve the deferred port answer, await it inside `act`, then read the rendered
feedback (`quotaProbeReport.headline`, `opfsToolFeedback`, `workerActionFeedback`, `labFeedback`).
`DevelopmentScreen` awaits `onPurgeOpfsTmp()`, `onClearAllRecords()`,
`onClearLocalSyncAndReminderState()`, `onRestoreFactoryDefaults()`,
`verifyStorageQuotaForDiagnosticAction(...)`, `runOpfsExportCanary(snapshot)` and calls
`terminateIdleArchiveWorker()`; `SampleDataNotice.run` awaits the removal callback before
`setConfirming(null)`.

**Remaining text waits in this file.** View-state assertions (tab selection, hub Gantt/list toggles,
alert open/close after a store call, print preview and route navigation) wait on rendered state but
prove no store row write; the resolved `AnimalPhotoGallery` caption test already awaits the
`onUpdateCaption` promise before reading `Saved`, and the hub store tests already wait on their
store mock calls.

**Landing note.** `docs/agent/state/REMAINING_WORK.md` is left at the merge base's version in the
landing commit so the Merge Train's `post-git-merge.sh` regenerates it with the F6 count after the
merge; the branch's own tree with `npm run plans:index -- --write` passed `verify:remaining-work`.
The wire entry sits at the bottom of `chats.md` and the README rows at the end of their tables so
later landings that prepend rows do not conflict.

**Checks.** Focused file 66/66 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.
