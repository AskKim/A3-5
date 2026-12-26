SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster E (import fan-out hooks, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-e.yaml`, id `PREFLIGHT-WARTS-R11-E-IMPORT-FANOUT`, child of the warts plan row R11. Base: `AskKim/A3-5` `origin/main` `fb89d3d14` after `git submodule update --init` and `npm ci`.

## PART 1 — FOR HUMANS

### Measure

The spaghetti-audit report (`prompts/preflight/uni/reports/spaghetti-audit.md`, run `2026-12-25T07:30:00Z`, kept in history at `2a6447777`) measured tier 1 with an inline `python3` scan: file sizes, hook counts, import fan-out (distinct modules imported per non-test TS/TSX file), duplicated 8-line windows and the symbol census. There is no saved script; this run re-ran the same distinct-module `import`/`from` scan over all non-test `src/**/*.ts(x)` files. It found 108 files with at least 10 distinct modules and 45 with at least 15 (report: 105 and 45). The 28 hooks above the audit's 10-module threshold are listed below with their import counts.

`src/hooks/useWorkspaceStore.ts` is the store composer: it imports the ~45 slice hooks it wires together, so its count stays high (64 -> 61). Three concerns were moved out (`useWorkspaceRouteHistory.ts`, `useWorkspaceStoreNotices.ts`, `workspaceStoreTypes.ts`); the remaining imports are the slice hooks the frozen 200-key store composes. Every other hook is now under 10.

### Splits (import count before -> after)

| Hook | Before | After | New units in the same folder |
| --- | ---: | ---: | --- |
| `src/hooks/useWorkspaceStore.ts` | 64 | 61 | `useWorkspaceRouteHistory.ts`, `useWorkspaceStoreNotices.ts`, `workspaceStoreTypes.ts` |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 23 | 7 | `startupLanding.ts`, `startupWorkspaceLoad.ts`, `startupDeferredProbes.ts`, `startupHydrationDeps.ts` |
| `src/components/hub/useHubBackupActions.ts` | 23 | 7 | `hubBackupActionsTypes.ts`, `hubBackupActionHelpers.ts`, `hubBackupSnapshotPrep.ts`, `useHubBackupJsonExportActions.ts`, `useHubBackupZipExportActions.ts` (+`hubBackupZipExportTypes.ts`), `useHubBackupRestoreUploadActions.ts` (+`hubBackupRestoreDecrypt.ts`), `useHubBackupRestoreCommitAction.ts` |
| `src/components/external-importer/useExternalImporterBindings.tsx` | 21 | 9 | `externalImporterMessages.ts`, `useExternalImporterPlatform.ts`, `useExternalImporterSpeciesMenu.ts`, `useExternalImporterParsing.ts` (+`useExternalImporterStaging.ts`), `useExternalImporterConflictChoices.ts`, `useExternalImporterOptions.ts`, `useExternalImporterCommit.ts` |
| `src/components/breeding/useBreedingBindings.tsx` | 21 | 5 | `breedingBindingsHelpers.ts`, `useBreedingPairingForm.ts`, `useBreedingGeneticsPreview.ts`, `useBreedingOutcomeController.ts`, `useBreedingLedger.ts` |
| `src/hooks/workspaceStore/useSyncActions.ts` | 18 | 5 | `syncDeltaActions.ts`, `syncCloudActions.ts`, `syncBackupFolderActions.ts`, `syncColdStoreActions.ts`, `syncActionTypes.ts` |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 16 | 8 | `speciesSampleActions.ts`, `speciesPurgeActions.ts`, `speciesPurgeHelpers.ts`, `speciesDataTypes.ts` (`removeAllSampleDataAction` stays in the original file so its success sentence keeps its guard-test context) |
| `src/hooks/workspaceStore/useBackupFileTransfers.ts` | 16 | 8 | `backupFileTransferTypes.ts`, `backupSqliteFileActions.ts`, `platformImportApplyAction.ts` (+`platformImportApplyTypes.ts`, `platformImportApplyPlan.ts`, `platformImportApplyCompletion.ts`) |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | 16 | 8 | `useSettingsCalendarIntegration.ts`, `useSettingsSaveFeedback.ts`, `useSettingsAppearanceBindings.ts` |
| `src/components/hub/useHubImportActions.ts` | 16 | 8 | `useHubDeltaUpload.ts`, `useHubDirectorySync.ts` (+`hubDirectorySyncTypes.ts`), `useHubExporterRunner.ts` |
| `src/components/diagnostics/useDiagnosticsBindings.ts` | 16 | 9 | `useDiagnosticsSupportLogActions.ts` (+`useDiagnosticsLogTransfer.ts`), `useDiagnosticsSupportBundle.ts` (+`diagnosticsSupportBundleTypes.ts`) |
| `src/components/animalEditor/useAnimalEditorModalState.ts` | 15 | 8 | `useAnimalEditorPhotoPicker.ts`, `useAnimalEditorFieldInputs.ts`, `useAnimalEditorCloseGuard.ts`, `useAnimalEditorConflictState.ts` |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 14 | 6 | `pedigreeScreenHelpers.ts`, `usePedigreeHistory.ts`, `usePedigreeBranchData.ts`, `usePedigreeDialogs.ts`, `usePedigreeLayout.ts`, `usePedigreeZoom.ts` |
| `src/hooks/workspaceStore/useSnapshotReload.ts` | 13 | 6 | `snapshotReloadDeps.ts`, `snapshotReloadSelections.ts`, `snapshotReloadActions.ts`, `useSnapshotReloadWatchers.ts` |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 12 | 6 | `taskCalendarActionDeps.ts`, `taskCalendarTaskActions.ts`, `taskCalendarGoogleActions.ts` |
| `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` | 11 | 6 | `speciesBackupMigrationTypes.ts`, `speciesZipBackupAction.ts`, `speciesMigrationAction.ts` |
| `src/hooks/workspaceStore/useOpfsVaultActions.ts` | 11 | 7 | `opfsVaultStoragePort.ts`, `opfsVaultDeps.ts`, `opfsVaultSaveAction.ts`, `opfsVaultRestoreActions.ts` |
| `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` | 11 | 5 | `diagnosticsMaintenanceDeps.ts`, `diagnosticsPhotoMaintenance.ts`, `diagnosticsDatabaseRecovery.ts` |
| `src/hooks/workspaceStore/useBackupExports.ts` | 11 | 7 | `backupExportDeps.ts`, `backupExportHydration.ts`, `backupSafetyCopies.ts` |
| `src/hooks/workspaceStore/collectionBackupImportActions.ts` | 11 | 3 | `collectionJsonBackupImport.ts`, `collectionArchiveBackupImport.ts`, `collectionBackupImportPorts.ts`, `collectionBackupImportSentences.ts` |
| `src/components/feed-ledger/useFeedLedgerBindings.tsx` | 11 | 9 | `feedLedgerDerived.ts` |
| `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | 10 | 8 | `workspaceShellEffectsDeps.ts`, `workspaceShellCalendarEffect.ts`, `workspaceShellOutboxEffect.ts` |
| `src/hooks/workspaceStore/useEntityAdapters.ts` | 10 | 9 | `entityAdaptersDeps.ts`, `entityWriteActions.ts`, `useCageLocationActions.ts` |
| `src/hooks/workspaceStore/useCollectionActions.ts` | 10 | 8 | `collectionReservationSale.ts` |
| `src/hooks/workspaceStore/useAnimalsCrud.ts` | 10 | 7 | `animalsCrudDeps.ts`, `animalSaveActions.ts` (+`animalSaveSideWrites.ts`), `animalArchiveDeleteActions.ts` |
| `src/components/speciesDashboard/useSpeciesDashboardState.ts` | 10 | 8 | `useSpeciesDashboardDerived.ts` |
| `src/components/settings-sync/useSettingsViewDerived.tsx` | 10 | 7 | `useSettingsInstallEnvironment.ts`, `useSettingsStorageSummary.ts` (jump items stay in the original file: two source-reading tests and the owner register anchor their labels there) |
| `src/components/animalEditor/useAnimalEditorRules.ts` | 10 | 9 | `useAnimalEditorGeneticsRules.ts` |

After the split, 91 non-test files still import at least 10 distinct modules (34 at least 15); the only hook-named file above 10 is `useWorkspaceStore.ts` (61). Every other hook is below 10, including all new units.

### Constraints kept

Each public hook name and return shape is unchanged; the original files stay the import door and re-export moved exports, so no caller or test changed. No new dependency, no file moved out of its folder, no barrel outside each hook's folder, no new script, no screen, keeper wording, gate, cap, ceiling, boot file, engine pin, deploy file, workflow, `AGENTS.md` or test change. No `as any` or `@ts-ignore`. `MODULES.md` was regenerated with `npx tsx scripts/list-modules.ts --write` for the new source files.

### Checks

- `npx tsc --noEmit` — PASS.
- Touched-area unit tests (`src/hooks`, `src/components/{hub,diagnostics,animalEditor,breeding,pedigree,external-importer,settings-sync,feed-ledger,speciesDashboard}`) — PASS (104 files, 954 tests).
- `npm run verify:test-baseline` — PASS.
- `npm run verify:gates` — PASS.
- `npm run verify:chunks` — PASS.

## PART 2 — FOR AI / DEVELOPERS

Every new unit is a small hook or helper module beside its original in the same folder, with the SPDX header and PART 1 / PART 2 comment. Code was moved verbatim; only import lines and `export` lines changed. The distinct-module count is the set of quoted `import`/`from` specifiers per file, the same measure the 2026-12-25 spaghetti-audit used.
