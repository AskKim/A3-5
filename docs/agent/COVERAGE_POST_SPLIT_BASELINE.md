SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage after the engine split: the measured baseline

## PART 1 — FOR HUMANS

The engine is leaving, and it takes its tests with it. This page records what coverage
actually looks like on both sides of that split, so nobody has to guess and nobody spends a
run re-measuring the same tree. There is one surprise in it: removing the engine does **not**
drop the number far, because the engine is covered about as well as the rest of the app. The
thin parts are the screens, the store hooks, the importers and the lazy route table, and those
all stay.

## PART 2 — FOR AI / DEVELOPERS

**Measured twice on 2026-12-10**, once at `1b8e1fee` and again at `5e853b24` after the handoff
landed. Both runs produced the same figures to two decimals: 502 test files, 4,758 passing,
3 skipped, 2 failing. Statement, branch, function and line percentages in that order.

### Whole repo and both sides of the split

| Set | Statement | Branch | Function | Lines | Statements |
| --- | --- | --- | --- | --- | --- |
| Whole repo (`src/**/*.{ts,tsx}`) | 88.49% | 77.01% | 83.55% | 90.40% | 51,199 |
| Post-split remainder | 88.6% | 77.0% | 82.8% | — | 44,221 |
| Extractable now (`src/engine`, `src/features`, `src/utils`) | 87.6% | — | — | — | 6,978 |

The remainder is `src/**` minus `src/engine/**`, `src/features/**` and `src/utils/**`; it still
contains `src/App.tsx` (50.2% statements) and `src/main.tsx` (0%, boot-locked and not testable
in place). `src/utils/` is measured whole here because the split removes only some of it; the
app-local survivors (`lazyRoute.tsx`, `es2018Shims.ts`, `webFileActions.ts`,
`webPdfActions.ts`) are 78.9%, 79.9%, 88.0% and 91.4% statements.

**Conclusion:** the split moves the global statement figure by about 0.1 point and the function
figure by about 0.75 point. It is not a cliff. The real exposure is thin per-layer margin, not a
collapsing average.

### Per layer (whole repo, before the split)

| Layer | Statements | Branch | Function | Statements counted |
| --- | --- | --- | --- | --- |
| `src/domain/` | 92.8% | 79.1% | 92.5% | 17,581 |
| `src/storage/` | 91.0% | 77.1% | 90.9% | 6,567 |
| `src/native/` | 93.0% | 84.2% | 97.4% | 500 |
| `src/app/` | 88.2% | 75.4% | 87.9% | 821 |
| `src/hooks/` | 87.6% | 72.7% | 80.2% | 4,571 |
| `src/components/` | 83.5% | 75.4% | 77.1% | 13,737 |
| `src/sw.ts` | 98.8% | 97.4% | 100% | 83 |
| `src/engine/` | 88.7% | 79.0% | 92.4% | 4,714 |
| `src/features/` | 83.8% | 70.5% | 94.9% | 881 |
| `src/utils/` | 86.2% | 75.9% | 89.9% | 1,383 |

### Where the dark statements actually sit (remainder folders)

| Folder | Files | Statement | Branch | Function | Dark statements |
| --- | --- | --- | --- | --- | --- |
| `src/components` root | 84 | 85.1% | 75.3% | 82.3% | 1,234 |
| `src/domain` root | 86 | 93.2% | 79.8% | 92.7% | 800 |
| `src/storage` root | 40 | 91.0% | 77.1% | 90.9% | 590 |
| `src/hooks/workspaceStore/` | 61 | 87.9% | 72.7% | 80.9% | 497 |
| `src/domain/importers/` | 18 | 87.0% | 70.5% | 89.7% | 317 |
| roots (`App.tsx`, `main.tsx`, `sw.ts`) | 3 | 55.2% | 45.3% | 39.7% | 199 |
| `src/components/routes/` | 27 | 27.4% | 25.0% | 2.1% | 151 |
| `src/components/economics/` | 6 | 55.6% | 66.0% | 50.5% | 110 |
| `src/components/herd/` | 13 | 80.2% | 77.1% | 71.2% | 93 |
| `src/components/animalEditor/` | 5 | 52.5% | 58.6% | 45.5% | 84 |
| `src/components/hub/` | 6 | 82.3% | 73.7% | 84.0% | 83 |
| `src/components/speciesDashboard/` | 20 | 66.1% | 61.2% | 58.9% | 82 |
| `src/components/settings-sync/` | 10 | 81.0% | 80.0% | 68.0% | 73 |
| `src/hooks` root | 4 | 84.3% | 71.9% | 71.1% | 71 |
| `src/app` root | 19 | 89.1% | 76.3% | 90.5% | 69 |
| `src/domain/reportGenerators/` | 13 | 91.7% | 70.1% | 91.2% | 65 |
| `src/components/external-importer/` | 9 | 87.6% | 80.1% | 84.7% | 64 |
| `src/domain/models/` | 7 | 94.1% | 88.8% | 92.7% | 59 |
| `src/components/pedigree/` | 10 | 93.2% | 82.4% | 90.7% | 54 |
| `src/components/judge/` | 11 | 71.3% | 78.0% | 71.3% | 52 |
| `src/components/feed-ledger/` | 8 | 87.3% | 76.4% | 83.9% | 50 |
| `src/components/breeding/` | 8 | 91.5% | 70.8% | 89.3% | 38 |
| `src/native/` | 1 | 93.0% | 84.2% | 97.4% | 35 |
| `src/components/client-crm/` | 12 | 88.0% | 73.6% | 89.4% | 33 |
| `src/app/ports/` | 23 | 85.2% | 70.0% | 79.3% | 28 |
| `src/components/diagnostics/` | 10 | 93.9% | 82.7% | 89.3% | 20 |
| `src/components/development/` | 11 | 87.5% | 80.9% | 88.2% | 16 |
| `src/components/facility/` | 3 | 73.8% | 73.8% | 73.7% | 16 |
| `src/domain/exporters/` | 2 | 92.0% | 64.1% | 77.3% | 14 |
| `src/domain/genetics/` | 4 | 98.7% | 89.2% | 100% | 13 |
| `src/components/importExport/` | 1 | 82.1% | 82.1% | 66.7% | 5 |
| `src/components/print-preview/` | 7 | 97.0% | 90.1% | 95.1% | 3 |
| `src/domain/pdf/` | 2 | 95.9% | 88.6% | 100% | 3 |
| `src/domain/syncOutbox/` | 3 | 99.0% | 74.6% | 100% | 3 |
| `src/domain/syncAndExports/` | 1 | 100% | 79.4% | 100% | 0 |

The per-file target lists, ordered by dark statements, live in
`docs/plans/handoff-coverage-post-split.yaml` under `targets:` — one block per child area, each
with the full path and the statement/branch/function numbers.

### What the fresh-eyes audit corrected

1. **Scripts shard was stale.** The first draft quoted 11.97/11.68/11.52/12.35 from 2026-12-05.
   Re-measured 2026-12-10: **18.75/17.62/18.09/18.94 on 7,950 statements across 75 measured
   files**, against a 10/10/10/11 floor. `scripts/lib/extraction-packages.ts` is 0.0% of 15
   statements; `scripts/lib/merge-integrity.ts` is 74.1/53.4/61.4 with 50 dark; the rest of the
   0% scripts are CLI entry points that run on import.
2. **`src/app/ports/` was misdescribed.** It is not 20 type-only files. It is 23 files, of which
   21 are 0–9 statement re-export shims; `incomingFile.tsx` carries 147 statements at
   83.0/71.6/75.0 (25 dark) and `reminders.tsx` 15 statements at 80.0/50.0/66.7 (3 dark).
3. **Seven low-coverage components were missing** from the first draft's lists:
   `ShellModals.tsx` (35 dark, 16.7/30.8/7.4), `ColoredGenotypeDisplay.tsx` (17 dark,
   10.5/0.0/0.0), `SampleDataNotice.tsx` (17 dark), `UnifiedBackupVaultPanel.tsx` (22 dark,
   46.9% branches), `SpeciesMigrationModal.tsx` (25 dark),
   `animalEditor/AnimalEditorGeneticsSection.tsx` (47 dark, 2.1%) and
   `breeding/GeneticsBreakdownSection.tsx` (17 dark, 0%).
4. **Five domain files were missing**: `reportGenerators/reports/economicsReports.ts`
   (79.1/45.5/68.4), `reportGenerators/reportHelpers.ts`, `promptsCatalog.ts` (24 dark),
   `workspaceBackupParsing.ts` (20 dark) and `archiveInspector.ts` (19 dark, 50.0% branches).
5. **The route group was flattened.** `src/components/routes/` is 27 files (index, types, 25
   route modules) with 208 statements and 151 dark. Two statements per descriptor are covered
   (`id`, `label`); the dark remainder is the `lazyNamedRoute` wrapper and the `render`
   callbacks. A table-driven metadata suite plus a render of three representative descriptors is
   the honest gain; a loader whose body is only `import()` is unreachable by design.
6. **`geneticsEngine.ts` is a facade.** It is a 60-line re-export module with 0 statements, so
   its logic is measured under `src/domain/genetics/` (98.7% statements) and is not a target.

Unaffected by the audit: the whole-repo, per-layer, per-folder and hotspot figures all
reproduced exactly on the second run.

### The biggest genuinely uncovered pots that stay

By uncovered statements, `src/App.tsx` first (162 dark, boot-locked — out of scope). Then:

| File | Statement | Branch | Function | Dark statements |
| --- | --- | --- | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 55.0% | 59.7% | 60.5% | 144 |
| `src/components/ModuleBadgeInspector.tsx` | 64.4% | 59.3% | 68.8% | 78 |
| `src/domain/importers/pedigreeImportEngine.ts` | 77.5% | 62.4% | 83.8% | 75 |
| `src/components/economics/EconomicsModals.tsx` | 38.1% | 51.7% | 38.3% | 73 |
| `src/hooks/useWorkspaceStore.ts` | 82.6% | 68.8% | 61.9% | 59 |
| `src/domain/speciesMigration.ts` | 82.7% | 68.7% | 81.6% | 56 |
| `src/storage/webSqliteAdapter.ts` | 91.5% | 81.6% | 83.8% | 56 |
| `src/storage/localSyncFolderHandles.ts` | 89.1% | 80.6% | 86.6% | 54 |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 83.1% | 64.9% | 79.2% | 52 |
| `src/domain/importers/conflictResolver.ts` | 69.8% | 59.6% | 76.5% | 52 |
| `src/domain/backupArchive.ts` | 89.1% | 77.5% | 70.4% | 51 |
| `src/storage/opfsNamespaceAndCanary.ts` | 89.8% | 83.6% | 89.1% | 51 |
| `src/components/ReportsScreen.tsx` | 64.5% | 58.0% | 59.6% | 50 |
| `src/components/EconomicsLedgerScreen.tsx` | 76.8% | 63.8% | 69.4% | 47 |
| `src/storage/crashLogStore.ts` | 90.0% | 81.7% | 91.7% | 47 |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | 2.1% | 0.0% | 0.0% | 47 |
| `src/storage/offThreadWorkerClient.ts` | 75.9% | 54.3% | 78.6% | 46 |
| `src/components/WipedStorageRecoveryModal.tsx` | 48.9% | 55.3% | 57.9% | 46 |
| `src/domain/models/helpers.ts` | 89.9% | 78.5% | 89.3% | 44 |
| `src/domain/pedigreeAnalytics.ts` | 88.5% | 78.2% | 94.3% | 44 |
| `src/components/SearchableParentPicker.tsx` | 61.7% | 56.5% | 63.0% | 44 |
| `src/components/SchedulerGantt.tsx` | 85.7% | 80.5% | 77.4% | 42 |
| `src/components/GrowthAndSurvivalLab.tsx` | 87.3% | 82.3% | 81.7% | 41 |
| `src/components/SpeciesDashboardScreen.tsx` | 85.8% | 67.8% | 83.1% | 40 |
| `src/components/WoolHarvestPanel.tsx` | 54.0% | 40.6% | 40.0% | 40 |
| `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` | 76.3% | 59.1% | 88.9% | 40 |
| `src/hooks/workspaceStore/useBreeding.ts` | 85.9% | 72.7% | 82.5% | 39 |
| `src/components/hub/useHubImportActions.ts` | 67.0% | 46.8% | 58.3% | 38 |
| `src/storage/deviceCapabilityDetector.ts` | 75.5% | 67.2% | 72.7% | 38 |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 94.2% | 81.3% | 96.6% | 37 |
| `src/components/HerdScreen.tsx` | 90.9% | 81.0% | 90.6% | 36 |
| `src/components/ShellModals.tsx` | 16.7% | 30.8% | 7.4% | 35 |
| `src/native/pedigreeBridge.ts` | 93.0% | 84.2% | 97.4% | 35 |

### Known non-targets, and why measuring them would waste a run

- **0-statement files.** `src/app/ports/*.ts` (21 of 23), `src/components/*/Types`-style shims,
  `src/domain/syncOutbox/conflictTypes.ts`, `src/domain/geneticsEngine.ts` and
  `src/storage/backgroundFreezeCoordinator.ts` measure 0 statements because they are type-only
  re-exports. They cannot gain coverage. Record the reason; do not write a test.
- **Boot-locked files.** `src/main.tsx`, `src/App.tsx` and `index.html` are SHA-256 locked in
  `src/domain/bootEntryLocks.ts`. They stay dark by design.
- **Read-only staging.** `/import/`, `/export/`, `/upload/` and `/old/` are never executed,
  tested, served or bundled.
- **`android-wrapper/`.** Kotlin, checked by `verify:android`, not by Vitest coverage.
- **CLI scripts.** A `scripts/*.ts` entry point runs its work on import, so testing it would mean
  a refactor. Only `scripts/lib/**` pure modules are fair game.

### Suite health at this measurement

`src/storage/__tests__/webSqliteAdapterResiduals.test.ts` failed 2 of its tests on this tip
(the `engineName` label and a `ghost` key in the ancestor map). Both failures came from the
same drift: the "JSON-only" boot now gets an ephemeral `sql.js` session, so the adapter takes
its SQL branch. `handoff-coverage-post-split` C1 fixed those assertions before any coverage
row started, because a red suite blocks `verify:coverage` and CI.

C1 landed that fix. A third assertion in the same suite had the same drift
(`exportRawSqliteBytes()` now returns SQLite bytes for the ephemeral session instead of
`null`). The C1 run also found one unrelated red test that had reached `main` since this
measurement: `src/features/backup-vault/__tests__/portableVaultCaps.test.ts` expected the
per-file limit message for an archive declaring 2 GiB, but fflate refuses a declared size over
1032 times the compressed data as corrupt before the filter runs. Its hostile archive now
carries 2 MiB of stored bytes, so the per-file guard fires again and the assertion keeps its
meaning.

Suite health after C1, measured on `ae54202f`: 502 test files, 501 passed and 1 skipped,
4,762 passing / 3 skipped / 0 failing; statements 88.50%, branches 77.02%, functions 83.55%,
lines 90.41% (report `.cov-c1/coverage-final.json`). The per-layer figures above are from the
pre-C1 tip and did not move outside rounding.

## The components child, closed 2026-12-10

`handoff-coverage-components` closed all eight of its ordered rows and was then deleted, as the plan
lifecycle requires. Its numbers are kept here. Each pair was printed by the row's own suite, run as
`npx vitest run <suite> --coverage --coverage.include=<file>`, so a figure is comparable only with
its own row, not with the whole-repo table above.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 54.68 / 58.52 / 60.52 / 56.18 | 69.37 / 74.70 / 64.47 / 71.90 |
| `src/components/ModuleBadgeInspector.tsx` | 43.37 / 37.03 / 37.50 / 47.17 | 79.45 / 75.55 / 75.00 / 84.61 |
| `src/components/ReportsScreen.tsx` | 64.53 / 58.02 / 59.61 / 67.96 | 83.68 / 69.75 / 84.61 / 89.06 |
| `src/components/EconomicsLedgerScreen.tsx` | 76.35 / 60.73 / 69.44 / 76.28 | 87.68 / 63.80 / 77.77 / 88.14 |
| `src/components/WipedStorageRecoveryModal.tsx` | 48.88 / 55.33 / 57.89 / 50.00 | 76.66 / 76.69 / 84.21 / 79.06 |
| `src/components/SearchableParentPicker.tsx` | 46.08 / 43.51 / 37.03 / 46.66 | 69.56 / 74.80 / 55.55 / 69.52 |
| `src/components/SchedulerGantt.tsx` | 64.62 / 70.45 / 61.90 / 66.18 | 66.66 / 70.45 / 69.04 / 67.63 |
| `src/components/GrowthAndSurvivalLab.tsx` | 87.30 / 82.33 / 81.66 / 87.58 | 88.54 / 82.96 / 83.33 / 88.96 |

Every addition extends a suite that already existed under `src/components/__tests__/`; no existing
assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.

Three paths stay dark, each with its reason. The wiped-storage dialog's oversize refusal needs a File
past 250 MiB, which a unit test cannot hold, and `validateUploadFileSize` has its own suite. The
Gantt's WebRTC pairing branches need a real `RTCPeerConnection`, which jsdom cannot open. The rest of
`src/components`, including the routes table and the panels block, is the backlog of the successor
child `handoff-coverage-components-2`.

## The store-hooks child, closed 2026-12-10

`handoff-coverage-store-hooks` (parent row C3) closed all eight of its ordered rows and was then
deleted, as the plan lifecycle requires. Each pair was printed by the row's own suite under
`src/hooks/__tests__/`, with `--coverage.include=<file>`, so a figure compares only with its row.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 52.80 / 29.16 / 36.50 / 53.86 | 62.83 / 43.05 / 41.26 / 64.08 |
| `workspaceStore/useSpeciesDataActions.ts` | 77.20 / 62.89 / 77.92 / 80.63 | 86.31 / 77.31 / 90.90 / 87.67 |
| `workspaceStore/useDiagnosticsMaintenance.ts` | 42.01 / 42.05 / 48.15 / 42.76 | 67.45 / 64.77 / 74.07 / 69.81 |
| `workspaceStore/useBreeding.ts` | 73.29 / 56.19 / 72.50 / 73.80 | 79.42 / 62.88 / 77.50 / 79.76 |
| `workspaceStore/speciesSelectors.ts` | 41.35 / 23.20 / 20.22 / 38.01 | 88.72 / 44.00 / 91.01 / 89.25 |
| `workspaceStore/useAnimalsCrud.ts` | 74.03 / 58.82 / 59.09 / 77.69 | 84.41 / 70.58 / 63.63 / 88.48 |
| `workspaceStore/useSpeciesProfileActions.ts` | 62.69 / 48.41 / 18.52 / 62.12 | 95.52 / 80.95 / 92.59 / 95.45 |
| `workspaceStore/usePedigreeLookup.ts` | 57.52 / 51.19 / 63.64 / 60.00 | 81.41 / 77.38 / 63.63 / 85.26 |

Every addition extends a suite that already existed; no existing assertion was weakened, skipped or
deleted, and no threshold, exclude or include list moved. `workspaceStore/collectionActionDeps.ts`
is type-only with zero statements and stays a recorded non-target.

Dark paths that stay, with the reason: the persistence-failure notices and the outbox in
`useWorkspaceStore` need a failing adapter the suite does not build; the species ZIP export in
`useSpeciesDataActions` needs an OPFS temp file from a worker; the repair-applied branch in
`useDiagnosticsMaintenance` needs a snapshot with a structural defect and its re-optimize loop needs
a canvas decoder; the calendar export in `useBreeding` needs a delivery mode and an offline server;
the concurrent-edit merge in `useAnimalsCrud` needs two revisions of one row; and the hook wrappers
of the profile, selector and pedigree slices are not entered by a direct action call.

## The second store-hooks child, closed 2026-12-10

`workorder-coverage-store-hooks-2` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. Each row added one new suite under `src/hooks/__tests__/` and edited no hook
source. Unlike the per-row pairs above, both figures here are whole-suite runs, so a pair compares
with itself and also with the area total. The before run is `57be6374` (527 files, 5,159 tests); the
after run is the same command on the row-complete tree (535 files, 5,298 tests, all green).

| File | Before (st/branch/fn) | After (st/branch/fn) | New suite |
| --- | --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 84.07 / 70.83 / 61.90 | 87.32 / 75.69 / 69.84 | `workspaceStoreFacadeResiduals.test.tsx` |
| `workspaceStore/useDiagnosticsMaintenance.ts` | 78.70 / 68.18 / 96.30 | 99.41 / 89.77 / 100.00 | `diagnosticsMaintenanceResiduals.test.ts` |
| `workspaceStore/useSpeciesDataActions.ts` | 91.21 / 78.35 / 90.91 | 98.05 / 90.72 / 98.70 | `speciesDataActionsResiduals.test.ts` |
| `workspaceStore/useBreeding.ts` | 91.70 / 77.32 / 87.50 | 100.00 / 86.08 / 100.00 | `breedingResiduals.test.ts` |
| `workspaceStore/useBackupExports.ts` | 64.15 / 53.33 / 57.14 | 92.45 / 84.44 / 100.00 | `backupExportsResiduals.test.ts` |
| `workspaceStore/useTaskCalendarActions.ts` | 89.50 / 75.95 / 91.43 | 96.13 / 88.61 / 97.14 | `taskCalendarActionsResiduals.test.ts` |
| `workspaceStore/useSnapshotReload.ts` | 76.62 / 65.38 / 76.00 | 98.70 / 96.15 / 96.00 | `snapshotReloadResiduals.test.ts` |
| `workspaceStore/useAnimalsCrud.ts` | 88.31 / 71.18 / 72.73 | 96.10 / 85.29 / 81.82 | `animalsCrudResiduals.test.ts` |

`src/hooks` as a whole moved from 90.05 / 77.15 / 85.00 to 93.26 / 81.08 / 87.95, and its dark
statements fell from 455 to 308. The repo moved from 90.42 / 78.97 / 86.80 / 92.27 to
90.70 / 79.20 / 87.09 / 92.52. The hooks floor (89/76/84/89) already holds the gain with 4.26 points
of statement headroom, so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list
moved. The eight new suites ran 139 tests in total. Dark arms that stay are recorded in
`docs/agent/COVERAGE_DARK_LINES.md` under the second store-hooks child. The rest of `src/hooks` was
framed as the successor `workorder-coverage-store-hooks-3`, not scope here. Re-measured on
2026-12-11 at `3fb45bc9` before that child was written: 51 files still hold a dark statement, 308
dark in total (not the eleven files guessed here), so the child groups them into eight rows.

## The third store-hooks child, closed 2026-12-11

`workorder-coverage-store-hooks-3` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. Both figures in every pair come from one whole-suite run with the JSON
reporter: the before run at `3e555ce6` (535 files, 5,300 tests, all green) and the after run on the
row-complete tree (543 files, 5,483 tests, all green). A pair therefore compares with itself and with
the area total; it is not comparable with the per-suite pairs in the older sections.

The eight rows added one new suite each under `src/hooks/__tests__/` and edited no hook source: 
`workspaceStoreFacadeResiduals2.test.tsx` (12 tests), `careAndBreedingWritesResiduals.test.ts` (31),
`entityAdaptersAndPhotoResiduals.test.ts` (42), `speciesSelectorsAndOrderingResiduals.test.ts` (29),
`pedigreeAndCollectionResiduals.test.ts` (18), `syncActionsResiduals.test.ts` (19),
`backupTransfersResiduals.test.ts` (13) and `startupAndShellResiduals.test.ts` (19) — 183 tests in total.
The startup/shell suite took a second pass the same day, which is why it carries four tests more than the
first closing run and why three of the row S8 figures below are better than that run measured.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 87.32 / 75.69 / 69.84 | 93.81 / 85.42 / 76.19 | 43 → 21 |
| `useCareLogActions.ts` | 79.27 / 67.57 / 92.86 | 100.00 / 89.19 / 100.00 | 17 → 0 |
| `useBreedingAndTasks.ts` | 82.26 / 85.11 / 54.55 | 98.39 / 89.36 / 95.45 | 11 → 1 |
| `useShowAndFeedActions.ts` | 96.62 / 74.22 / 98.11 | 99.32 / 79.69 / 100.00 | 5 → 1 |
| `useReservationSale.ts` | 96.00 / 74.42 / 85.71 | 100.00 / 79.07 / 100.00 | 2 → 0 |
| `useAlertDismissals.ts` | 85.42 / 78.57 / 80.00 | 95.83 / 92.86 / 100.00 | 7 → 2 |
| `collectionLogActions.ts` | 84.21 / 60.00 / 78.57 | 100.00 / 80.00 / 100.00 | 6 → 0 |
| `useEntityAdapters.ts` | 87.39 / 88.10 / 70.00 | 97.48 / 100.00 / 92.50 | 15 → 3 |
| `usePhotoCache.ts` | 88.66 / 87.04 / 77.78 | 96.91 / 94.44 / 100.00 | 11 → 3 |
| `usePhotoMutations.ts` | 92.86 / 70.00 / 84.00 | 100.00 / 85.00 / 100.00 | 7 → 0 |
| `useOpfsVaultActions.ts` | 90.16 / 88.24 / 70.00 | 100.00 / 88.24 / 100.00 | 6 → 0 |
| `useOpfsColdOffload.ts` | 95.24 / 95.83 / 87.50 | 97.62 / 95.83 / 100.00 | 2 → 1 |
| `speciesSelectors.ts` | 89.47 / 46.40 / 91.01 | 100.00 / 76.00 / 100.00 | 14 → 0 |
| `useSpeciesOrdering.ts` | 85.37 / 75.00 / 72.22 | 100.00 / 100.00 / 100.00 | 12 → 0 |
| `useSpeciesProfileWrites.ts` | 91.86 / 76.32 / 85.71 | 100.00 / 89.47 / 100.00 | 7 → 0 |
| `useSpeciesBackupAndMigration.ts` | 92.59 / 84.00 / 90.00 | 100.00 / 100.00 / 100.00 | 4 → 0 |
| `useSpeciesProfileActions.ts` | 98.51 / 80.95 / 96.30 | 100.00 / 87.30 / 100.00 | 1 → 0 |
| `usePedigreeLookup.ts` | 88.50 / 83.33 / 90.91 | 97.35 / 90.48 / 100.00 | 13 → 3 |
| `collectionJudgeNotebookActions.ts` | 84.21 / 60.00 / 78.57 | 100.00 / 80.00 / 100.00 | 6 → 0 |
| `collectionClientRegisterActions.ts` | 94.52 / 84.83 / 91.18 | 100.00 / 88.28 / 100.00 | 4 → 0 |
| `collectionFinanceActions.ts` | 90.70 / 85.90 / 86.21 | 100.00 / 88.46 / 100.00 | 4 → 0 |
| `collectionBackupImportActions.ts` | 96.43 / 65.00 / 100.00 | 100.00 / 70.00 / 100.00 | 2 → 0 |
| `useSyncActions.ts` | 95.04 / 75.83 / 89.19 | 98.76 / 85.83 / 97.30 | 12 → 3 |
| `useSyncConflictResolution.ts` | 91.43 / 87.88 / 85.71 | 97.14 / 90.91 / 100.00 | 6 → 2 |
| `useSyncOutbox.ts` | 92.31 / 84.38 / 90.91 | 100.00 / 90.63 / 100.00 | 4 → 0 |
| `useCloudSyncActions.ts` | 87.50 / 87.50 / 63.64 | 100.00 / 87.50 / 100.00 | 4 → 0 |
| `useSyncConflictDismissal.ts` | 93.75 / 100.00 / 88.89 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `syncConflictSlice.tsx` | 91.67 / 50.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `syncStateSlice.tsx` | 90.91 / 85.71 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `vaultSlice.tsx` | 87.50 / 50.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `useStorageStatus.ts` | 93.33 / 70.00 / 77.78 | 100.00 / 70.00 / 100.00 | 2 → 0 |
| `useBackupFileTransfers.ts` | 90.74 / 75.93 / 85.00 | 100.00 / 90.74 / 100.00 | 10 → 0 |
| `backupImportController.ts` | 88.37 / 71.43 / 71.43 | 100.00 / 100.00 / 100.00 | 5 → 0 |
| `useBackupExports.ts` | 92.45 / 84.44 / 100.00 | 100.00 / 88.89 / 100.00 | 4 → 0 |
| `useBackupReminderActions.ts` | 90.48 / 83.33 / 71.43 | 100.00 / 100.00 / 100.00 | 2 → 0 |
| `useRollingBackupActions.ts` | 89.47 / 75.00 / 80.00 | 100.00 / 75.00 / 100.00 | 2 → 0 |
| `backupReminder.ts` | 95.83 / 100.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `storePorts.ts` | 95.45 / 86.36 / 90.00 | 100.00 / 95.45 / 100.00 | 1 → 0 |
| `useStartupHydration.ts` | 95.51 / 84.38 / 90.48 | 95.51 / 84.38 / 90.48 | 8 → 8 |
| `useLastRouteMemory.ts` | 80.56 / 81.82 / 100.00 | 91.67 / 90.91 / 100.00 | 7 → 3 |
| `useIdleMaintenance.ts` | 91.43 / 81.16 / 100.00 | 91.43 / 81.16 / 100.00 | 6 → 6 |
| `useKeyboardInset.ts` | 91.67 / 77.78 / 100.00 | 95.83 / 88.89 / 100.00 | 4 → 2 |
| `useRouteChrome.ts` | 96.43 / 80.00 / 100.00 | 96.43 / 80.00 / 100.00 | 1 → 1 |
| `useWorkspaceShellEffects.ts` | 95.16 / 83.87 / 94.12 | 95.16 / 87.10 / 94.12 | 3 → 3 |
| `useTaskCalendarActions.ts` | 96.13 / 88.61 / 97.14 | 96.13 / 88.61 / 97.14 | 7 → 7 |
| `useAnimalsCrud.ts` | 96.10 / 85.29 / 81.82 | 96.75 / 85.88 / 81.82 | 6 → 5 |
| `useSpeciesDataActions.ts` | 98.05 / 90.72 / 98.70 | 98.37 / 90.72 / 100.00 | 6 → 5 |
| `useDiagnosticsMaintenance.ts` | 99.41 / 89.77 / 100.00 | 100.00 / 90.91 / 100.00 | 1 → 0 |
| `useSnapshotReload.ts` | 98.70 / 96.15 / 96.00 | 98.70 / 100.00 / 96.00 | 1 → 1 |
| `useSettingsActions.ts` | 97.67 / 87.50 / 100.00 | 100.00 / 93.75 / 100.00 | 1 → 0 |
| `useCollectionActions.ts` | 90.00 / — / 50.00 | 90.00 / — / 50.00 | 1 → 1 |

`src/hooks` as a whole moved from 93.26 / 81.08 / 87.95 to 98.21 / 87.50 / 97.23, and its dark
statements fell from 308 to 82. The repo moved from 90.70 / 79.20 / 87.09 / 92.53 to 91.14 / 79.57 /
88.03 / 92.90. The hooks floor (89/76/84/89) already holds the gain with nine points of statement
headroom, so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.
The 82 statements still dark are ordinary backlog, concentrated in the row S8 files (startup hydration,
idle maintenance, task/calendar and shell effects), whose suite took the cheap and honest arms first;
the arms that no honest caller can take are recorded in `docs/agent/COVERAGE_DARK_LINES.md` under the
third store-hooks child.

## The second repo-wide sweep child, closed 2026-12-11

`workorder-coverage-repo-sweep-2` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. It took the next-largest dark cluster in every area. Each row added one new
suite and edited no source file. Both figures in every pair come from one whole-suite run with the JSON
reporter: the before run at `b9832f69` (551 files, 5,971 tests, all green) and the after run on the
row-complete tree (559 files, 6,259 tests, all green). The eight suites run 382 tests in total; rows D2 and D3 took five later extensions, so their figures below
are from the finished suites.

| Row | New suite | Tests | Dark statements |
| --- | --- | --- | --- |
| D1 | `componentsModalBacklogResiduals.test.tsx` | 31 | 176 -> 113 |
| D2 | `componentsScreenPanelsResiduals.test.tsx` | 66 | 162 -> 88 |
| D3 | `componentsBindingBacklogResiduals.test.tsx` | 77 | 159 -> 63 |
| D4 | `domainImporterBacklogResiduals.test.ts` | 31 | 191 -> 144 |
| D5 | `domainEngineBacklogResiduals.test.ts` | 42 | 168 -> 93 |
| D6 | `storageBacklogResiduals2.test.ts` | 29 | 171 -> 152 |
| D7 | `engineBacklogResiduals2.test.ts` | 75 | 165 -> 112 |
| D8 | `utilsFeaturesAppResiduals.test.tsx` | 31 | 191 -> 132 |

Per-file pairs (statements / branches / functions, then dark statements):

### Row D1

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalEditorModal.tsx` | 88.13 / 85.59 / 81.58 | 88.13 / 85.59 / 81.58 | 38 -> 38 |
| `components/SpeciesMigrationModal.tsx` | 75.00 / 70.92 / 60.61 | 94.00 / 83.69 / 93.94 | 25 -> 6 |
| `components/judge/JudgeAssignmentModal.tsx` | 59.68 / 41.67 / 61.67 | 69.35 / 75.00 / 68.33 | 25 -> 19 |
| `components/SearchableParentPicker.tsx` | 80.00 / 80.15 / 74.07 | 87.83 / 83.97 / 81.48 | 23 -> 14 |
| `components/PrintPreviewModal.tsx` | 92.79 / 74.48 / 97.30 | 92.79 / 74.48 / 97.30 | 22 -> 22 |
| `components/UnifiedBackupVaultPanel.tsx` | 72.15 / 46.91 / 68.00 | 96.20 / 82.72 / 88.00 | 22 -> 3 |
| `components/WipedStorageRecoveryModal.tsx` | 76.67 / 76.70 / 84.21 | 87.78 / 83.50 / 89.47 | 21 -> 11 |

### Row D2

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalPhotoGallery.tsx` | 92.02 / 82.35 / 92.86 | 92.02 / 82.35 / 92.86 | 19 -> 19 |
| `components/PairingComparisonMatrix.tsx` | 94.97 / 80.77 / 96.77 | 94.97 / 80.77 / 96.77 | 8 -> 8 |
| `components/DevelopmentScreen.tsx` | 92.34 / 65.18 / 93.75 | 93.62 / 67.86 / 93.75 | 18 -> 15 |
| `components/SpeciesDashboardScreen.tsx` | 93.62 / 84.97 / 84.75 | 93.97 / 84.97 / 86.44 | 18 -> 17 |
| `components/SpeciesHubBlocks.tsx` | 81.63 / 85.86 / 73.58 | 87.76 / 87.88 / 81.13 | 18 -> 12 |
| `components/external-importer/PlatformSpeciesSelector.tsx` | 82.35 / 85.45 / 70.00 | 82.35 / 85.45 / 70.00 | 12 -> 12 |
| `components/speciesDashboard/SpeciesShowResultsEditor.tsx` | 80.56 / 76.27 / 75.00 | 80.56 / 76.27 / 75.00 | 7 -> 7 |
| `components/ModuleBadgeInspector.tsx` | 92.24 / 82.22 / 89.58 | 92.24 / 82.22 / 89.58 | 17 -> 17 |
| `components/SampleDataNotice.tsx` | 92.86 / 89.47 / 90.91 | 92.86 / 89.47 / 90.91 | 3 -> 3 |

### Row D3

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.53 / 86.27 / 97.78 | 95.53 / 86.27 / 97.78 | 31 -> 31 |
| `components/external-importer/useExternalImporterBindings.tsx` | 91.69 / 77.96 / 91.53 | 92.92 / 79.57 / 93.22 | 27 -> 23 |
| `components/breeding/useBreedingBindings.tsx` | 94.39 / 83.98 / 98.08 | 97.19 / 87.50 / 100.00 | 16 -> 8 |
| `components/hub/useHubImportActions.ts` | 87.83 / 67.89 / 66.67 | 88.70 / 68.81 / 66.67 | 14 -> 13 |
| `components/hub/useHubBackupActions.ts` | 95.24 / 80.52 / 100.00 | 95.63 / 81.17 / 100.00 | 12 -> 11 |
| `components/breeding/GeneticsBreakdownSection.tsx` | 11.76 / 5.68 / 7.69 | 11.76 / 5.68 / 7.69 | 15 -> 15 |
| `components/speciesDashboard/SpeciesPulseStrip.tsx` | 28.57 / 64.86 / 28.57 | 28.57 / 64.86 / 28.57 | 15 -> 15 |
| `components/settings-sync/CalendarSection.tsx` | 71.43 / 75.68 / 67.74 | 76.19 / 78.38 / 74.19 | 12 -> 10 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 98.28 / 92.20 / 95.35 | 98.28 / 92.20 / 95.35 | 4 -> 4 |

### Row D4

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/importers/pedigreeImportEngine.ts` | 90.71 / 80.24 / 86.05 | 91.26 / 83.10 / 86.05 | 34 -> 32 |
| `domain/importers/pedigreeOcrLayoutAndPreview.ts` | 91.89 / 71.53 / 100.00 | 92.12 / 71.88 / 100.00 | 34 -> 33 |
| `domain/importers/herdBossRunState.ts` | 84.97 / 73.15 / 73.08 | 88.08 / 81.48 / 76.92 | 29 -> 23 |
| `domain/importers/herdBossSecondaryAndPhotos.ts` | 89.41 / 63.06 / 77.78 | 91.95 / 70.27 / 77.78 | 25 -> 19 |
| `domain/importers/evansPedigreeImporter.ts` | 90.13 / 76.00 / 81.82 | 90.13 / 76.00 / 81.82 | 23 -> 23 |
| `domain/importers/herdBossTables.ts` | 86.71 / 67.09 / 100.00 | 98.27 / 79.75 / 100.00 | 23 -> 3 |
| `domain/importers/pedigreeOcrParser.ts` | 88.14 / 77.08 / 100.00 | 94.33 / 81.77 / 100.00 | 23 -> 11 |

### Row D5

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/models/helpers.ts` | 94.01 / 82.67 / 94.17 | 98.00 / 87.85 / 94.17 | 27 -> 9 |
| `domain/healthReference.ts` | 90.48 / 83.99 / 100.00 | 94.87 / 89.68 / 100.00 | 26 -> 14 |
| `domain/dataHealthCheck.ts` | 94.52 / 75.80 / 87.93 | 98.03 / 78.77 / 98.28 | 25 -> 9 |
| `domain/cloudAppFolderSync.ts` | 87.50 / 77.93 / 100.00 | 93.23 / 84.68 / 100.00 | 24 -> 13 |
| `domain/promptsCatalog.ts` | 84.21 / 81.82 / 92.00 | 93.42 / 90.91 / 100.00 | 24 -> 10 |
| `domain/backupVaultMerge.ts` | 92.86 / 67.90 / 97.22 | 94.16 / 69.74 / 97.22 | 22 -> 18 |
| `domain/backupArchive.ts` | 95.73 / 78.96 / 100.00 | 95.73 / 78.96 / 100.00 | 20 -> 20 |

### Row D6

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `storage/localSyncFolderHandles.ts` | 89.68 / 81.77 / 86.59 | 93.52 / 84.90 / 90.24 | 51 -> 32 |
| `storage/opfsNamespaceAndCanary.ts` | 90.62 / 84.78 / 89.06 | 90.62 / 84.78 / 89.06 | 47 -> 47 |
| `storage/webSqliteAdapter.ts` | 94.36 / 83.15 / 85.14 | 94.36 / 83.15 / 85.14 | 37 -> 37 |
| `storage/deviceCapabilityDetector.ts` | 76.77 / 75.91 / 72.73 | 76.77 / 76.64 / 72.73 | 36 -> 36 |

### Row D7

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `engine/bridge/platformBridge.ts` | 91.20 / 84.68 / 97.83 | 94.72 / 87.10 / 97.83 | 30 -> 18 |
| `engine/primitives/pdfDocumentExtractor.ts` | 92.74 / 79.04 / 100.00 | 92.98 / 79.73 / 100.00 | 30 -> 29 |
| `engine/storage/browserStorageAdapters.ts` | 91.49 / 77.38 / 91.46 | 91.79 / 78.57 / 91.46 | 28 -> 27 |
| `engine/storage/lanWebRtcTransport.ts` | 84.05 / 72.73 / 84.62 | 96.32 / 85.86 / 96.15 | 26 -> 6 |
| `engine/storage/resilientStorageAdapter.ts` | 77.59 / 66.67 / 100.00 | 93.97 / 82.29 / 100.00 | 26 -> 7 |
| `engine/codecs/archiveAndCsvUtils.ts` | 93.84 / 92.86 / 100.00 | 93.84 / 92.86 / 100.00 | 25 -> 25 |

### Row D8

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `utils/webFileActions.ts` | 88.41 / 77.39 / 97.14 | 88.41 / 77.39 / 97.14 | 32 -> 32 |
| `utils/useAccessibleDialog.ts` | 76.36 / 63.29 / 100.00 | 89.09 / 79.75 / 100.00 | 26 -> 12 |
| `utils/useVirtualWindow.ts` | 92.57 / 86.36 / 93.10 | 92.57 / 86.36 / 93.10 | 15 -> 15 |
| `utils/es2018Shims.ts` | 93.61 / 80.56 / 87.50 | 96.80 / 82.64 / 87.50 | 14 -> 7 |
| `utils/lazyRoute.tsx` | 88.89 / 82.50 / 83.33 | 91.11 / 92.50 / 83.33 | 10 -> 8 |
| `features/csv-importer/csvImporter.ts` | 83.80 / 76.98 / 86.67 | 91.55 / 85.71 / 100.00 | 23 -> 12 |
| `features/ocr-parser/ocrTextPipeline.ts` | 79.27 / 45.10 / 95.45 | 90.24 / 68.63 / 100.00 | 17 -> 8 |
| `features/ics-calendar/icsBuilder.ts` | 81.71 / 71.19 / 81.82 | 100.00 / 83.05 / 100.00 | 15 -> 0 |
| `features/reminders/reminderSchedule.ts` | 91.96 / 83.49 / 100.00 | 92.86 / 85.32 / 100.00 | 9 -> 8 |
| `app/pedigreeAppWiring.ts` | 78.10 / 68.92 / 76.36 | 78.10 / 68.92 / 76.36 | 30 -> 30 |

The D2 and D3 rows were measured again in five later extensions, each with its own whole-suite pair:
first 3,385 -> 3,357 dark at `857951cf` (6,333 -> 6,351 tests), then 3,358 -> 3,334 dark at `a48b2d40`
(6,351 -> 6,380 tests), then 3,334 -> 3,317 dark at `f68fc76e` (6,384 -> 6,403 tests), then 3,320 ->
3,289 dark at `49760c71` (6,403 -> 6,415 tests), then 3,289 -> 3,261 dark at `8d3c8d83` (6,415 -> 6,432
tests). Across the child and the five extensions the repo went from 3,720 dark statements to 3,261.

### D2 and D3 final pairs

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalPhotoGallery.tsx` | 92.02 / 62.50 / 92.86 | 92.02 / 62.50 / 92.86 | 19 -> 19 |
| `components/PairingComparisonMatrix.tsx` | 94.97 / 60.00 / 96.77 | 94.97 / 60.00 / 96.77 | 8 -> 8 |
| `components/DevelopmentScreen.tsx` | 93.19 / 34.55 / 93.75 | 93.62 / 36.36 / 93.75 | 16 -> 15 |
| `components/SpeciesDashboardScreen.tsx` | 97.87 / 76.83 / 98.31 | 97.87 / 76.83 / 98.31 | 6 -> 6 |
| `components/SpeciesHubBlocks.tsx` | 98.98 / 80.85 / 96.23 | 98.98 / 80.85 / 96.23 | 1 -> 1 |
| `components/external-importer/PlatformSpeciesSelector.tsx` | 82.35 / 69.23 / 70.00 | 82.35 / 69.23 / 70.00 | 12 -> 12 |
| `components/speciesDashboard/SpeciesShowResultsEditor.tsx` | 80.56 / 51.72 / 75.00 | 80.56 / 51.72 / 75.00 | 7 -> 7 |
| `components/ModuleBadgeInspector.tsx` | 92.24 / 64.71 / 89.58 | 92.24 / 64.71 / 89.58 | 17 -> 17 |
| `components/SampleDataNotice.tsx` | 92.86 / 77.78 / 90.91 | 93.48 / 78.95 / 91.30 | 3 -> 3 |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.53 / 71.72 / 97.78 | 96.83 / 76.77 / 97.78 | 31 -> 22 |
| `components/external-importer/useExternalImporterBindings.tsx` | 96.92 / 65.91 / 98.31 | 99.69 / 79.55 / 100.00 | 10 -> 1 |
| `components/breeding/useBreedingBindings.tsx` | 99.65 / 78.51 / 100.00 | 99.65 / 78.51 / 100.00 | 1 -> 1 |
| `components/hub/useHubImportActions.ts` | 94.78 / 49.06 / 66.67 | 94.78 / 49.06 / 66.67 | 6 -> 6 |
| `components/hub/useHubBackupActions.ts` | 98.02 / 69.23 / 100.00 | 98.02 / 69.23 / 100.00 | 5 -> 5 |
| `components/breeding/GeneticsBreakdownSection.tsx` | 76.47 / 27.03 / 69.23 | 100.00 / 62.16 / 100.00 | 4 -> 0 |
| `components/speciesDashboard/SpeciesPulseStrip.tsx` | 33.33 / 23.53 / 33.33 | 33.33 / 23.53 / 33.33 | 14 -> 14 |
| `components/settings-sync/CalendarSection.tsx` | 76.19 / 55.56 / 74.19 | 76.19 / 55.56 / 74.19 | 10 -> 10 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 98.28 / 85.33 / 95.35 | 98.28 / 85.33 / 95.35 | 4 -> 4 |

The arms still dark in these two rows are all recorded in `docs/agent/COVERAGE_DARK_LINES.md`: the jsdom
`TouchList` handlers, the unreferenced lazy founder-panel thunk, the centered-zoom branch whose callers
all need a live viewport, the pinch-frame cancel that needs a touch event, the unreachable photo-slot
lookup, and the UI-disabled guards in the development and species screens. The importer parse effect that
used to hang under jsdom does settle now: the harness had rebuilt the snapshot on every render, so the
effect re-ran forever.

## The first repo-wide sweep child, closed 2026-12-11

`workorder-coverage-repo-sweep-1` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. It is the first child to work every area at once instead of one area: each row
added one new suite and edited no source file. Both figures in every pair come from one whole-suite run
with the JSON reporter, so a pair compares with itself and with the area totals: the before run at
`98023369` (543 files, 5,483 tests, all green) and the after run on the row-complete tree (551 files,
5,969 tests, all green). The eight suites run 486 tests in total. Row C8's suite sits under `src/hooks/__tests__/` rather than
`src/utils/__tests__/`: the hooks arms it covers import hooks and domain fixtures, and `src/utils` travels
with the extracted engine, so `verify:extraction` refuses a cross-layer import in that tree.

| Row | New suite | Tests | Dark statements |
| --- | --- | --- | --- |
| C1 | `componentsEditorAndModalResiduals.test.tsx` | 23 | 190 -> 106 |
| C2 | `componentsScreenResiduals.test.tsx` | 47 | 190 -> 73 |
| C3 | `componentsBindingResiduals.test.tsx` | 70 | 190 -> 109 |
| C4 | `domainImporterResiduals.test.ts` | 47 | 195 -> 127 |
| C5 | `domainEngineResiduals.test.ts` | 41 | 190 -> 59 |
| C6 | `storageBacklogResiduals.test.ts` | 82 | 190 -> 144 |
| C7 | `engineBacklogResiduals.test.ts` | 66 | 190 -> 39 |
| C8 | `utilsFeaturesAppResiduals.test.tsx` | 110 | 277 -> 136 |

Per-file pairs (statements / branches / functions, then dark statements):

### Row C1

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalEditorModal.tsx` | 85.00 / 84.41 / 77.63 | 88.13 / 85.59 / 81.58 | 48 -> 38 |
| `components/economics/EconomicsModals.tsx` | 66.95 / 55.06 / 66.09 | 91.53 / 84.27 / 91.30 | 39 -> 10 |
| `components/AnimalPhotoGallery.tsx` | 86.97 / 80.88 / 80.36 | 92.02 / 82.35 / 92.86 | 31 -> 19 |
| `components/ModuleBadgeInspector.tsx` | 86.30 / 79.26 / 87.50 | 92.24 / 82.22 / 89.58 | 30 -> 17 |
| `components/HealthReferencePanel.tsx` | 91.91 / 76.44 / 87.69 | 95.47 / 79.06 / 95.38 | 25 -> 14 |
| `components/FounderAndHeritabilityPanel.tsx` | 80.23 / 62.75 / 76.47 | 90.70 / 83.33 / 91.18 | 17 -> 8 |

### Row C2

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/SpeciesDashboardScreen.tsx` | 89.72 / 78.03 / 84.75 | 93.62 / 84.97 / 84.75 | 29 -> 18 |
| `components/BenchScreen.tsx` | 90.00 / 79.65 / 86.11 | 96.96 / 89.82 / 98.61 | 23 -> 7 |
| `components/ReportsScreen.tsx` | 83.69 / 69.75 / 84.62 | 97.16 / 86.42 / 98.08 | 23 -> 4 |
| `components/EconomicsLedgerScreen.tsx` | 89.16 / 69.94 / 77.78 | 99.01 / 79.75 / 94.44 | 22 -> 2 |
| `components/SuggestionsBacklogScreen.tsx` | 88.30 / 78.15 / 98.18 | 91.49 / 82.35 / 98.18 | 22 -> 16 |
| `components/ELegsScreen.tsx` | 84.89 / 75.38 / 75.56 | 90.65 / 79.23 / 86.67 | 21 -> 13 |
| `components/JournalScreen.tsx` | 89.55 / 86.16 / 87.63 | 95.02 / 89.94 / 95.88 | 21 -> 10 |
| `components/GettingStartedScreen.tsx` | 79.80 / 72.04 / 75.00 | 96.97 / 84.95 / 100.00 | 20 -> 3 |
| `components/CalendarScreen.tsx` | 84.21 / 88.89 / 80.00 | 100.00 / 88.89 / 100.00 | 6 -> 0 |
| `components/ModuleReferenceScreen.tsx` | 95.65 / 93.33 / 92.86 | 100.00 / 93.33 / 100.00 | 2 -> 0 |
| `components/AdminScreen.tsx` | 94.44 / 100.00 / 90.00 | 100.00 / 100.00 / 100.00 | 1 -> 0 |

### Row C3

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.38 / 85.78 / 97.78 | 95.53 / 86.27 / 97.78 | 32 -> 31 |
| `components/hub/useHubBackupActions.ts` | 88.10 / 72.73 / 94.74 | 95.24 / 80.52 / 100.00 | 30 -> 12 |
| `components/external-importer/useExternalImporterBindings.tsx` | 91.08 / 75.81 / 91.53 | 91.69 / 77.96 / 91.53 | 29 -> 27 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 87.93 / 78.72 / 76.74 | 95.69 / 90.78 / 88.37 | 28 -> 10 |
| `components/feed-ledger/useFeedLedgerBindings.tsx` | 90.38 / 73.45 / 84.78 | 96.54 / 82.74 / 93.48 | 25 -> 9 |
| `components/routes/home.tsx` | 16.67 / 0.00 / 5.26 | 95.83 / 100.00 / 94.74 | 20 -> 1 |
| `components/PairingComparisonMatrix.tsx` | 88.05 / 76.54 / 90.32 | 88.05 / 76.54 / 90.32 | 19 -> 19 |
| `components/developmentScreenStoreProps.ts` | 0.00 / NaN / 0.00 | 100.00 / NaN / 100.00 | 7 -> 0 |

### Row C4

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/importers/conflictResolver.ts` | 71.51 / 63.36 / 76.47 | 98.26 / 92.81 / 100.00 | 49 -> 3 |
| `domain/importers/pedigreeImportEngine.ts` | 88.52 / 78.41 / 86.05 | 90.71 / 80.24 / 86.05 | 42 -> 34 |
| `domain/importers/pedigreeOcrLayoutAndPreview.ts` | 91.89 / 71.53 / 100.00 | 91.89 / 71.53 / 100.00 | 34 -> 34 |
| `domain/importers/pedigreeOcrParser.ts` | 84.02 / 72.40 / 100.00 | 88.14 / 77.08 / 100.00 | 31 -> 23 |
| `domain/importers/herdBossRunState.ts` | 84.97 / 73.15 / 73.08 | 84.97 / 73.15 / 73.08 | 29 -> 29 |
| `domain/importers/herdBossNormalization.ts` | 94.86 / 88.89 / 100.00 | 98.29 / 93.33 / 100.00 | 9 -> 3 |
| `domain/importers/registry.ts` | 83.33 / 50.00 / 100.00 | 83.33 / 50.00 / 100.00 | 1 -> 1 |

### Row C5

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/economicsLedger.ts` | 90.67 / 70.75 / 93.02 | 97.96 / 81.72 / 95.35 | 32 -> 7 |
| `domain/speciesMigration.ts` | 90.71 / 79.48 / 95.92 | 95.36 / 85.02 / 100.00 | 30 -> 15 |
| `domain/backupArchive.ts` | 94.23 / 78.22 / 100.00 | 95.73 / 78.96 / 100.00 | 27 -> 20 |
| `domain/carrierGenetics.ts` | 89.02 / 79.81 / 85.45 | 95.93 / 88.94 / 98.18 | 27 -> 10 |
| `domain/pdfExporter.ts` | 94.21 / 86.44 / 100.00 | 99.57 / 92.22 / 100.00 | 27 -> 2 |
| `domain/syncAndExports.ts` | 88.21 / 68.77 / 60.47 | 98.25 / 72.49 / 100.00 | 27 -> 4 |
| `domain/workspaceBackupParsing.ts` | 89.01 / 78.55 / 82.26 | 99.45 / 83.35 / 100.00 | 20 -> 1 |

### Row C6

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `storage/localSyncFolderHandles.ts` | 89.07 / 80.63 / 86.59 | 89.68 / 81.77 / 86.59 | 54 -> 51 |
| `storage/opfsNamespaceAndCanary.ts` | 90.42 / 84.48 / 89.06 | 90.62 / 84.78 / 89.06 | 48 -> 47 |
| `storage/crashLogStore.ts` | 90.85 / 81.66 / 91.67 | 92.98 / 85.81 / 91.67 | 43 -> 33 |
| `storage/offThreadWorkerClient.ts` | 79.06 / 60.49 / 80.95 | 95.81 / 82.72 / 90.48 | 40 -> 8 |
| `storage/pedigreeOcrScanner.ts` | 97.34 / 80.69 / 86.67 | 97.34 / 80.69 / 86.67 | 5 -> 5 |

### Row C7

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `engine/storage/opfsStream.ts` | 87.05 / 77.31 / 87.88 | 98.66 / 88.89 / 96.97 | 58 -> 6 |
| `engine/codecs/archiveAndCsvUtils.ts` | 86.70 / 83.42 / 100.00 | 93.84 / 92.86 / 100.00 | 54 -> 25 |
| `engine/primitives/deviceCapabilityTiers.ts` | 71.61 / 68.22 / 100.00 | 100.00 / 96.12 / 100.00 | 44 -> 0 |
| `engine/storage/crossTabSync.ts` | 83.84 / 73.68 / 90.32 | 95.96 / 89.47 / 96.77 | 32 -> 8 |
| `engine/primitives/deviceCapabilityProfile.ts` | 96.72 / 90.59 / 100.00 | 100.00 / 98.82 / 100.00 | 2 -> 0 |

### Row C8

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `utils/es2018Shims.ts` | 80.82 / 71.53 / 81.25 | 93.61 / 80.56 / 87.50 | 42 -> 14 |
| `utils/googleCalendarClient.ts` | 80.30 / 66.41 / 88.46 | 96.46 / 87.50 / 100.00 | 39 -> 7 |
| `features/csv-importer/csvParser.ts` | 79.12 / 65.19 / 100.00 | 96.15 / 92.41 / 100.00 | 38 -> 7 |
| `utils/webFileActions.ts` | 88.04 / 76.52 / 97.14 | 88.41 / 77.39 / 97.14 | 33 -> 32 |
| `features/document-export/printStagePresenters.ts` | 72.07 / 57.14 / 91.67 | 100.00 / 92.21 / 100.00 | 31 -> 0 |
| `app/moduleHiderIds.ts` | 86.05 / 70.18 / 96.00 | 96.51 / 89.47 / 100.00 | 12 -> 3 |
| `hooks/useWorkspaceStore.ts` | 93.81 / 85.42 / 76.19 | 93.81 / 85.42 / 76.19 | 21 -> 21 |
| `hooks/workspaceStore/useStartupHydration.ts` | 95.51 / 84.38 / 90.48 | 95.51 / 84.38 / 90.48 | 8 -> 8 |
| `hooks/workspaceStore/useTaskCalendarActions.ts` | 96.13 / 88.61 / 97.14 | 96.69 / 88.61 / 97.14 | 7 -> 6 |
| `hooks/workspaceStore/useIdleMaintenance.ts` | 91.43 / 81.16 / 100.00 | 91.43 / 81.16 / 100.00 | 6 -> 6 |
| `hooks/workspaceStore/useAnimalsCrud.ts` | 96.75 / 85.88 / 81.82 | 96.75 / 85.88 / 81.82 | 5 -> 5 |
| `hooks/workspaceStore/useSpeciesDataActions.ts` | 98.37 / 90.72 / 100.00 | 98.37 / 90.72 / 100.00 | 5 -> 5 |
| `hooks/useLastRouteMemory.ts` | 91.67 / 90.91 / 100.00 | 97.22 / 95.45 / 100.00 | 3 -> 1 |
| `hooks/workspaceStore/useEntityAdapters.ts` | 97.48 / 100.00 / 92.50 | 97.48 / 100.00 / 92.50 | 3 -> 3 |
| `hooks/workspaceStore/usePedigreeLookup.ts` | 97.35 / 90.48 / 100.00 | 97.35 / 90.48 / 100.00 | 3 -> 3 |
| `hooks/workspaceStore/usePhotoCache.ts` | 96.91 / 94.44 / 100.00 | 100.00 / 96.30 / 100.00 | 3 -> 0 |
| `hooks/workspaceStore/useSyncActions.ts` | 98.76 / 85.83 / 97.30 | 98.76 / 85.83 / 97.30 | 3 -> 3 |
| `hooks/workspaceStore/useWorkspaceShellEffects.ts` | 95.16 / 83.87 / 94.12 | 95.16 / 87.10 / 94.12 | 3 -> 3 |
| `hooks/useKeyboardInset.ts` | 95.83 / 88.89 / 100.00 | 100.00 / 100.00 / 100.00 | 2 -> 0 |
| `hooks/workspaceStore/useAlertDismissals.ts` | 95.83 / 92.86 / 100.00 | 95.83 / 92.86 / 100.00 | 2 -> 2 |
| `hooks/workspaceStore/useSyncConflictResolution.ts` | 97.14 / 90.91 / 100.00 | 97.14 / 90.91 / 100.00 | 2 -> 2 |
| `hooks/useRouteChrome.ts` | 96.43 / 80.00 / 100.00 | 96.43 / 80.00 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useBreedingAndTasks.ts` | 98.39 / 89.36 / 95.45 | 98.39 / 89.36 / 95.45 | 1 -> 1 |
| `hooks/workspaceStore/useCollectionActions.ts` | 90.00 / NaN / 50.00 | 90.00 / NaN / 50.00 | 1 -> 1 |
| `hooks/workspaceStore/useOpfsColdOffload.ts` | 97.62 / 95.83 / 100.00 | 97.62 / 95.83 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useShowAndFeedActions.ts` | 99.32 / 79.69 / 100.00 | 99.32 / 79.69 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useSnapshotReload.ts` | 98.70 / 100.00 / 96.00 | 100.00 / 100.00 / 100.00 | 1 -> 0 |

The rows closed 803 of the 854 dark statements the repo lost. The other 51 came from files the new
suites touch on their way to the row targets, so no row had to widen its list.

| Area | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `src/components` | 88.28 / 79.47 / 82.31 | 90.34 / 81.26 / 85.11 | 1,654 -> 1,363 |
| `src/domain` | 93.57 / 80.10 / 94.27 | 94.79 / 81.57 / 95.98 | 1,134 -> 919 |
| `src/storage` | 91.91 / 77.88 / 91.42 | 92.60 / 78.52 / 91.75 | 532 -> 486 |
| `src/engine` | 88.83 / 79.17 / 92.52 | 92.23 / 83.85 / 93.82 | 529 -> 368 |
| `src/utils` | 87.06 / 77.74 / 92.20 | 91.47 / 82.22 / 94.50 | 179 -> 118 |
| `src/features` | 83.77 / 70.75 / 94.87 | 90.81 / 80.84 / 95.73 | 143 -> 81 |
| `src/app` | 89.33 / 77.19 / 87.95 | 90.42 / 79.07 / 88.35 | 88 -> 79 |
| `src/hooks` | 98.21 / 87.46 / 97.23 | 98.40 / 87.67 / 97.32 | 82 -> 73 |

The repo moved from 91.15 / 79.57 / 88.04 / 92.90 to 92.80 / 81.35 / 89.83 / 94.37, and its dark
statements fell from 4,574 to 3,720. Every area floor still holds with more headroom than it had
(components 84/75/77/84, domain 92/78/93/94, storage 90/76/90/91, engine 85/75/90/88, hooks
89/76/84/89), so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.
The 3,521 dark statements still left outside the boot-locked `src/App.tsx`, `src/main.tsx` and
`src/sw.ts` are ordinary backlog; the arms no honest caller can take are recorded in `docs/agent/COVERAGE_DARK_LINES.md` under the
repo-wide sweep child.

## The storage child, closed 2026-12-10

`handoff-coverage-storage` (parent row C4) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. The two figures in a pair always come from the same suite selection, so a
pair compares with itself; one file's figure is not comparable with another's.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/storage/webSqliteAdapter.ts` | 90.24 / 79.82 / 81.08 / 92.90 | 93.14 / 81.37 / 82.43 / 94.08 |
| `src/storage/localSyncFolderHandles.ts` | 85.22 / 74.92 / 86.58 / 88.79 | 86.03 / 75.49 / 86.58 / 89.67 |
| `src/storage/opfsNamespaceAndCanary.ts` | 89.42 / 83.28 / 87.50 / 92.85 | 89.82 / 83.88 / 87.50 / 93.29 |
| `src/storage/crashLogStore.ts` | 88.72 / 79.93 / 90.27 / 89.70 | 89.57 / 79.93 / 90.27 / 90.61 |
| `src/storage/offThreadWorkerClient.ts` | 62.30 / 35.80 / 64.28 / 64.97 | 65.44 / 43.20 / 66.66 / 68.36 |
| `src/storage/deviceCapabilityDetector.ts` | 21.93 / 20.43 / 22.72 / 23.12 | 49.67 / 54.74 / 27.27 / 51.70 |
| `src/storage/storageProtection.ts` | 92.56 / 80.06 / 87.69 / 93.51 | 94.09 / 82.05 / 90.76 / 95.13 |
| `src/storage/capturedIdeasStore.ts` | 86.03 / 76.76 / 85.29 / 90.15 | 92.79 / 80.80 / 91.17 / 97.92 |

Every addition extends a suite that already owns the file, except the device-capability row, which
adds a focused jsdom suite because no suite imported that reader directly. No existing assertion was
weakened, skipped or deleted, and no threshold, exclude or include list moved.

Dark paths that stay, with the reason: the webSqliteAdapter's salvage stream and its IndexedDB
VersionError dump need a corrupt real database and a failing IDB open; the canary's rescue dump and
its blocked-open notification need an IndexedDB whose handler never fires; crashLogStore's open
blocked/timeout arms and the handles' re-grant refusal need event shapes the fakes do not build; the
worker client's 60-second idle terminate needs a fake clock around a live worker; and the rest of
`src/storage` (ten files, 29 to 27 dark) is the backlog of the successor child
`handoff-coverage-storage-2`.

## The domain child, closed 2026-12-10

`handoff-coverage-domain` (parent row C5) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. Rows 1 and 2 were measured over the whole `src/domain/__tests__` tree,
where the file's suite already lived. The other rows pin a smaller, named selection because no suite
imported the file directly before the row: conflictResolver over `reportsPhase1`, backupArchive over
its three suites, models/helpers over `modelsDateParsing` plus `modelsNormalizers`, pedigreeAnalytics,
economicsLedger and herdBossRunState over their own suites. The two figures in a pair always come
from the same selection, so a pair compares with itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/domain/importers/pedigreeImportEngine.ts` | 75.44 / 51.47 / 81.08 / 82.97 | 86.22 / 68.70 / 81.08 / 93.97 |
| `src/domain/speciesMigration.ts` | 70.27 / 50.16 / 61.22 / 71.23 | 83.28 / 67.75 / 85.71 / 85.28 |
| `src/domain/importers/conflictResolver.ts` | 28.48 / 36.30 / 29.41 / 30.13 | 64.53 / 58.21 / 70.58 / 68.49 |
| `src/domain/backupArchive.ts` | 89.10 / 76.98 / 70.37 / 89.49 | 94.23 / 76.98 / 100.00 / 94.97 |
| `src/domain/models/helpers.ts` | 16.82 / 11.18 / 9.70 / 15.40 | 50.23 / 46.79 / 34.95 / 50.81 |
| `src/domain/pedigreeAnalytics.ts` | 86.35 / 73.10 / 94.28 / 88.70 | 92.38 / 78.99 / 100.00 / 94.63 |
| `src/domain/economicsLedger.ts` | 82.21 / 53.97 / 86.04 / 89.52 | 88.92 / 63.22 / 90.69 / 94.93 |
| `src/domain/importers/herdBossRunState.ts` | 45.59 / 20.37 / 38.46 / 49.70 | 60.10 / 38.88 / 53.84 / 64.67 |

Rows 1, 2, 4, 6 and 7 extend a suite that already owned the file. Rows 3 and 5 add a focused suite
because nothing imported the module directly before, and row 8 drives the run-state closures through
`prepareHerdBossImport` directly. No existing assertion was weakened, skipped or deleted, and no
threshold, exclude or include list moved.

Dark paths that stay, with the reason: the depth-cap branch of the lineage walk in
`pedigreeAnalytics` is unreachable with an honest caller, because the contribution analyser ignores a
`maxDepth` below its own start depth; the image-resolution fallbacks in `herdBossRunState` need a ZIP
whose photo paths collide across animals, which the CSV import path never builds; and the remaining
dark lines in `economicsLedger` are the youth-project branch tails and per-record profit-margin
fallbacks. The rest of `src/domain` (eighteen files, up to 79 dark) is the backlog of the successor
child `handoff-coverage-domain-2`.

## The app-shell child, closed 2026-12-10

`handoff-coverage-app-shell` (parent row C6) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. Rows 1, 2, 3, 4, 5 and 8 extend the suite that already owns the file;
row 6 adds a jsdom render suite beside the existing loader suite, and row 7 extends the existing
render suite. The two figures in a pair always come from the same selection, so a pair compares with
itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/app/pedigreeAppWiring.ts` | 18.25 / 17.57 / 7.27 / - | 23.35 / 24.32 / 18.18 / 23.88 |
| `src/app/ports/incomingFile.tsx` | 78.23 / 68.91 / 65.00 / 81.53 | 82.31 / 75.67 / 65.00 / 84.61 |
| `src/native/pedigreeBridge.ts` | 81.00 / 68.85 / 87.17 / 82.06 | 83.00 / 70.80 / 89.74 / 84.12 |
| `src/utils/es2018Shims.ts` | 78.99 / 68.75 / 81.25 / 81.15 | 80.36 / 70.83 / 81.25 / 82.12 |
| `src/utils/webFileActions.ts` | 84.05 / 68.69 / 97.14 / 84.90 | 84.42 / 69.13 / 97.14 / 85.28 |
| `src/utils/lazyRoute.tsx` | 66.66 / 61.25 / 37.50 / 69.76 | 85.55 / 82.50 / 70.83 / 87.20 |
| `src/components/AsyncErrorToastHost.tsx` | 50.00 / 34.21 / 41.18 / 53.57 | 81.25 / 89.47 / 76.47 / 85.71 |
| `src/components/CloudAppFolderSyncPanel.tsx` | 70.42 / 57.75 / 47.61 / 73.52 | 84.50 / 65.51 / 71.42 / 86.76 |

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list
moved. The framing run measured these eight files over the eight suites that own them today, so a
row's before figure is that selection, not the whole-tree figure.

Dark paths that stay, with the reason: the image-resolution fallbacks in `incomingFile.tsx` need a
share-sheet ZIP whose photo paths collide across animals; the Android listener detach and the iOS
message-handler arms in `pedigreeBridge.ts` need a host object that appears after the bridge is
constructed; the chunk reload's `beforeunload` arms in `lazyRoute.tsx` need a page teardown; and the
rest of `src/app`, `src/native` and `src/utils` (moduleHiderIds, moduleSharedCode, the reminders port,
webPdfActions, useLastRouteMemory and useRouteChrome) is the backlog of the successor child
`handoff-coverage-app-shell-2`. `src/App.tsx` and `src/main.tsx` are boot-locked and recorded in
`docs/agent/COVERAGE_DARK_LINES.md` as unreachable by design.

## The scripts child, closed 2026-12-10

`handoff-coverage-scripts` (parent row C7) closed all three of its ordered rows and was then deleted,
as the plan lifecycle requires. Every pair was printed by the row's own run with
`COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ --coverage --coverage.include=<file>`, so
the selection is the scripts shard run and a pair compares with itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `scripts/lib/extraction-packages.ts` | 0.00 / 0.00 / 0.00 / 0.00 | 100.00 / 100.00 / 100.00 / 100.00 |
| `scripts/lib/merge-integrity.ts` | 74.09 / 53.41 / 61.36 / 80.00 | 89.63 / 65.21 / 84.09 / 93.12 |
| `scripts/lib/module-cycles.ts` | 86.30 / 79.06 / 87.50 / 93.10 | 98.63 / 95.34 / 100.00 / 100.00 |

No existing assertion was weakened, skipped or deleted. The scripts floor and the global `src`
include list did not move: the rows measure only what the shard command already reports, and
`scripts/` is still outside the global coverage include.

Dark paths that stay, with the reason: two statements and a few branches in `merge-integrity.ts`
need a shallow clone and a diverged cutoff that a throwaway repository cannot build cheaply; the
remaining dark lines in `module-cycles.ts` are the Windows path-separator replacement, which a Linux
runner cannot take. The CLI entry points under `scripts/*.ts` are not measured on purpose: each is a
gate runner, a verifier or a generator that writes a tracked file, so importing one from a suite
would run its side effects during the test. Each one is written down in
`docs/agent/COVERAGE_DARK_LINES.md`.

## The third components child, closed 2026-12-10

`workorder-coverage-components-3`, the successor named at the end of the second components section,
closed all eight of its ordered rows and was then deleted, as the plan lifecycle requires. Both
figures come from a whole-suite run with the JSON reporter (`--coverage.reportOnFailure`): the before
on the framing run at `7adc2622` and the after on the tip that carries the eight suites, so a pair
compares with itself.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark statements |
| --- | --- | --- | --- |
| `src/components/herd/HerdOverlays.tsx` | 51.43 / 80.77 / 42.86 | 85.71 / 94.62 / 80.95 | 34 → 10 |
| `src/components/herd/AnimalProfileView.tsx` | 59.38 / 66.79 / 53.06 | 78.13 / 78.73 / 75.51 | 26 → 14 |
| `src/components/AnimalEditorModal.tsx` | 69.69 / 75.88 / 64.47 | 85.00 / 84.41 / 77.63 | 97 → 48 |
| `src/components/SchedulerGantt.tsx` | 87.76 / 80.45 / 84.52 | 98.30 / 90.91 / 100.00 | 36 → 5 |
| `src/components/SpeciesDashboardScreen.tsx` | 85.82 / 67.84 / 83.05 | 89.72 / 78.95 / 84.75 | 40 → 29 |
| `src/components/HerdScreen.tsx` | 90.93 / 80.97 / 90.63 | 96.98 / 87.89 / 94.79 | 36 → 12 |
| `src/components/GrowthAndSurvivalLab.tsx` | 88.54 / 82.97 / 83.33 | 97.52 / 88.64 / 95.83 | 37 → 8 |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 92.78 / 80.15 / 96.67 | 95.38 / 85.78 / 97.78 | 50 → 32 |

| Set | Before (st / br / fn) | After (st / br / fn) |
| --- | --- | --- |
| `src/components/` | 86.77 / 78.04 / 80.70 over 13,923 statements | 88.35 / 79.50 / 82.43 over 13,923 |

Eight new suites ran 106 tests, all green: `herdOverlays`, `animalProfileView`, `animalEditorModal`,
`schedulerGanttResiduals`, `speciesDashboardResiduals`, `herdScreenResidualBranches`,
`growthAndSurvivalLabResiduals` and `usePedigreeScreenBindings`. No existing suite was edited, no
assertion was weakened or deleted, and no threshold, exclude or include list moved. The components
floors (84/75/77/84) already hold the gain, so no ratchet is part of this child.

Dark paths that stay, with their reasons in `docs/agent/COVERAGE_DARK_LINES.md`, are the arms no
honest caller can take. The remaining dark arms in these eight files are ordinary backlog for the
next components child, not recorded as unreachable.

The framing run also repaired two tests `main` had left red, which the full coverage gate could not
pass: the Admin Workflows catalog was regenerated from the workflow files, and the `[OWNER]` plan-row
fixture moved to the `workorder-` prefix and copied the prefix allowlist into its throwaway
workspace.

## The native app shard, added 2026-12-10

`src/native/` had no shard of its own: the bridge tests ran only inside the whole-suite run, and the
release-freshness contract that gates the Android build sat in `src/domain/__tests__`, the pool
`coverage:scripts` runs for the scorecard's own tooling. The two have different owners, so
`preflightReleaseSweepFreshness` moved to `src/native/releaseSweepFreshness.test.ts` and `native`
became a coverage area like the others:

```bash
npm run coverage:native     # COVERAGE_AREA=native; include src/native/**/*.{ts,tsx}, no floor
```

The test keeps its 60 s child cap and its "spawn failed" report, and it now also pins the wrapper
version the release half runs the freshness check for (`pedigree.wrapper.versionName`, the positive
`versionCode` and the Gradle `versionName`, all against `package.json`). The sweep itself is still
implemented by `prompts/preflight/uni/scripts/preflight-state.mjs`; the app ships no sweep code, so
this shard owns the native app's side of the check rather than a copy of the launcher's logic.

## The ratchet, closed 2026-12-10

`handoff-coverage-ratchet` (parent row C8) re-measured the whole tree on the tip that carried C1 to
C7 (`5ac88772`) and turned the gains into floors. The command is the one under "How to re-measure",
with `--coverage.reportsDirectory=/tmp/cov-c8`, over 508 files: 4,919 tests passing, 3 skipped, 0
failing.

| Set | Before (st / br / fn / lines) | After (st / br / fn / lines) |
| --- | --- | --- |
| Whole repo | 88.49 / 77.01 / 83.55 / 90.40 | 89.62 / 78.18 / 85.15 / 91.53 |
| Post-split remainder | 88.60 / 77.00 / 82.80 / — | 89.91 / 78.24 / 84.46 / — |
| `src/domain/` | 92.8 / 79.1 / 92.5 | 93.57 / 79.96 / 94.25 |
| `src/storage/` | 91.0 / 77.1 / 90.9 | 91.84 / 77.82 / 91.41 |
| `src/hooks/` | 87.6 / 72.7 / 80.2 | 90.05 / 77.15 / 85.00 |
| `src/components/` | 83.5 / 75.4 / 77.1 | 85.31 / 76.84 / 78.48 |
| `src/app/` | 88.2 / 75.4 / 87.9 | 89.28 / 77.12 / 87.90 |
| `src/native/` | 93.0 / 84.2 / 97.4 | 93.20 / 84.43 / 97.44 |
| `src/sw.ts` | 98.8 / 97.4 / 100.0 | 98.80 / 97.37 / 100.00 |
| `src/engine/` (untouched) | 88.7 / 79.0 / 92.4 | 88.76 / 79.08 / 92.45 |
| `src/features/` (untouched) | 83.8 / 70.5 / 94.9 | 83.77 / 70.46 / 94.87 |
| `src/utils/` | 86.2 / 75.9 / 89.9 | 86.98 / 77.64 / 92.20 |
| scripts shard | 18.75 / 17.62 / 18.09 / 18.94 | 19.90 / 18.67 / 20.20 / 19.95 |

Every floor raise is `floor(measured - 1)` and only where the fresh measurement left at least two
points of headroom. Four areas gain; four numbers hold.

| Floor | Before | After | Why |
| --- | --- | --- | --- |
| `src/domain/**` | 92/77/91/94 | 92/78/93/94 | branches 79.96 and functions 94.25 measured; statements (1.57) and lines (1.57) have under two points |
| `src/components/**` | 83/75/76/84 | 84/75/77/84 | statements 85.31 and functions 78.48 measured; branches (1.84) and lines (0.31) hold |
| `src/storage/**` | 89/75/89/91 | 90/76/90/91 | statements 91.84, branches 77.82 and functions 91.41 measured; lines (0.84) hold |
| `src/hooks/**` | 85/70/78/87 | 89/76/84/89 | all four clear two points: 90.05 / 77.15 / 85.00 / 90.05 |
| scripts shard | 10/10/10/11 | 17/16/18/17 | 19.90/18.67/20.20/19.95 measured; the plan caps a scripts raise at measured minus 2 |
| Whole repo | 87/75/82/89 | unchanged | C8 may not move a global threshold |
| `src/engine/**` | 85/75/90/88 | unchanged | `handoff-v4-package-shell-and-gate-split` P4 owns the post-split floor set |

### How to re-measure

```bash
npx vitest run --coverage --coverage.reportOnFailure \
  --coverage.reporter=json --coverage.reporter=text-summary \
  --coverage.reportsDirectory=.cov-baseline
```

`--coverage.reportOnFailure` is required: without it, a single red test writes no report at all.
Then recompute the post-split remainder (change the `EXTRACT` pattern to match whatever is
actually leaving):

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const EXTRACT=/^engine\/|^features\/|^utils\//;
let st=0,hit=0,br=0,brh=0,fn=0,fnh=0;
for(const k of Object.keys(m)){
  const rel=k.split("/src/")[1]; if(!rel||EXTRACT.test(rel))continue;
  const s=Object.values(m[k].s), b=Object.values(m[k].b).flat(), f=Object.values(m[k].f);
  st+=s.length; hit+=s.filter(n=>n>0).length;
  br+=b.length; brh+=b.filter(n=>n>0).length;
  fn+=f.length; fnh+=f.filter(n=>n>0).length;
}
console.log("post-split:", st, (100*hit/st).toFixed(2)+"% st", (100*brh/br).toFixed(2)+"% br", (100*fnh/fn).toFixed(2)+"% fn");
'
```

Uncovered line numbers for one file, for a row that needs them:

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const f="src/components/AnimalEditorModal.tsx";
const x=m[Object.keys(m).find(k=>k.endsWith(f))];
console.log(Object.entries(x.s).filter(([,n])=>n===0).map(([i])=>x.statementMap[i].start.line).sort((a,b)=>a-b).join(","));
'
```

The scripts shard is separate and never moves the `src/` gate:

```bash
COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ --coverage \
  --coverage.reportOnFailure --coverage.reporter=json \
  --coverage.reportsDirectory=.cov-scripts
```

## The second components child, closed 2026-12-10

`handoff-coverage-components-2`, the successor named at the end of the first components section, closed
all eight of its rows and was then deleted, as the plan lifecycle requires. The framing run measured
the tree at `1386ae73`; the closing run measured it after 18 commits had landed on `main`, so the
whole-repo statement count rose from 51,205 to 51,434. Every pair below comes from the same full run
before and after the rows (`--coverage.reportOnFailure`, JSON reporter), so a pair compares with
itself even though `main` moved.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark statements |
| --- | --- | --- | --- |
| `src/components/routes/` | 27.40 / 25.00 / 2.14 | 30.19 / 50.00 / 6.99 | 151 → 148 |
| `src/components/economics/EconomicsModals.tsx` | 38.98 / 52.81 / 39.13 | 66.95 / 55.06 / 66.09 | 72 → 39 |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | 2.08 / 0.00 / 0.00 | 70.83 / 87.10 / 70.59 | 47 → 14 |
| `src/components/ShellModals.tsx` | 16.67 / 30.77 / 7.41 | 80.95 / 92.31 / 74.07 | 35 → 8 |
| `src/components/WoolHarvestPanel.tsx` | 54.02 / 40.59 / 40.00 | 87.36 / 76.24 / 86.67 | 40 → 11 |
| `src/components/CrashErrorBoundary.tsx` | 59.26 / 41.07 / 45.00 | 98.77 / 76.79 / 95.00 | 33 → 1 |
| `src/components/ColoredGenotypeDisplay.tsx` | 10.53 / 0.00 / 0.00 | 100.00 / 92.59 / 100.00 | 17 → 0 |
| `src/components/hub/useHubImportActions.ts` | 66.96 / 46.79 / 58.33 | 87.83 / 67.89 / 66.67 | 38 → 14 |

| Set | Before (st / br / fn) | After (st / br / fn) |
| --- | --- | --- |
| `src/components/` | 85.31 / 76.84 / 78.48 over 13,738 statements | 86.05 / 77.58 / 80.05 over 13,923 |
| Whole repo | 89.62 / 78.18 / 85.16 | 89.81 / 78.40 / 85.83 |

Nine suites ran 106 tests, all green: the new `routeTable`, `animalEditorGeneticsSection`,
`shellModals`, `woolHarvestPanel` and `coloredGenotypeDisplay` suites, the extended
`economicsModals`, `crashErrorBoundaryBundleFailure`, `crashErrorBoundarySupportSnapshot` and
`hubPanelsAndActions` suites. No existing assertion was weakened, skipped or deleted, and no
threshold, exclude or include list moved. The components floor (84/75/77/84) already holds the gain,
so no ratchet was part of this child.

Dark paths that stay, each with its reason in `docs/agent/COVERAGE_DARK_LINES.md`: the 22 route
descriptors the table suite does not mount, because mounting one loads its screen chunk, and every
loader whose body is only `import()`; the four `Suspense` fallbacks in `ShellModals`, because a
stubbed import resolves before the fallback paints; and the negative-weight arm in
`WoolHarvestPanel`, because the input carries `min="0"`. The rest of `src/components` remains the
backlog of the successor child `handoff-coverage-components-3`; the store-hooks, storage, domain and
app-shell successors closed later the same day, and each has its own section above.

## The coverage handoff sequence (audit, 2026-12-10)

`docs/plans/` keeps only open work, so the sequence is read from `git log --diff-filter=A` on
`docs/plans/*coverage*.yaml`. In first-added order the coverage handoffs are:

| # | Work order | Added | Closed |
| --- | --- | --- | --- |
| 1 | `handoff-coverage-ratchet` | 2026-11-28 `6917b6a1` | 2026-12-02 `96380afe`; the name was reused for the C8 child on 2026-12-10 |
| 2 | `handoff-coverage-gaps` | 2026-12-02 `6e0c7422` | 2026-12-02 `8fbebb85`, plan and claim deleted |
| 3 | `handoff-coverage-gaps-2` | 2026-12-02 `d46aaaa5` | 2026-12-02 `ffa939a3`, plan and claim deleted |
| 4 | `handoff-coverage-gaps-3` to `-10`, the genetics, PWA, startup, storage and close slices | 2026-12-02 to 2026-12-03 | each closed or retired in the run that finished it |
| 5 | `handoff-coverage-post-split` and its children C2-C8 | 2026-12-10 `2bec8394` | parent deleted `e9745a18`; each child deleted when its rows closed |

So the second coverage handoff is `handoff-coverage-gaps`, and it is complete: `8fbebb85` deleted both
`docs/plans/handoff-coverage-gaps.yaml` and `docs/plans/claims/handoff-coverage-gaps.json`, and no claim
file for it exists on `main`. Everything after it is successor work, not a second handoff:
`handoff-coverage-gaps-2` continues the same campaign, and `handoff-coverage-components-2` and
`handoff-coverage-components-3` were successors framed inside the post-split campaign.
