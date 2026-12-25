SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Divergent helper names — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Finding:** open [LOW] row in `prompts/preflight/uni/reports/spaghetti-audit.md`: helper names defined in two or more non-test source files with different bodies.
**Base:** fresh `origin/main` `9e0d66e05`, `packages/engine` submodule at `b0d65fc8`.

## PART 1 — FOR HUMANS

### What the scan reports on today's main

`npm run scan:duplicate-helpers -- --details` was run on fresh `origin/main` `9e0d66e05`. It
reports **COUNT 62**, not 34 or 29. The "34" in the audit row is the old 2026-12-13 figure.

The scanner lists a name when two or more source files define a helper with that name and the
bodies are not textually the same after comments and whitespace are removed. A group can still
be the same behaviour: `requireAdapter` was one (two layouts, same throw and return) and the
app/storage facades are others (a thin wrapper over the shared implementation).

### One row per name found on main

| Name | Files | Bodies on main |
| --- | --- | --- |
| `KeeperActionField` | `src/components/WipedStorageRecoveryModal.tsx`, `src/utils/keeperActionField.tsx` | different (2 bodies) |
| `add` | `src/components/AnimalEditorModal.tsx`, `src/components/hub/HubImportsPanel.tsx`, `src/domain/dataHealthCheck.ts`, `src/domain/models/helpers.ts` | different (4 bodies) |
| `addDaysIso` | `src/domain/calendarImportSample.ts`, `src/domain/models/helpers.ts` | different (2 bodies) |
| `animalLabel` | `src/components/CalendarImportModal.tsx`, `src/domain/dataHealthCheck.ts`, `src/domain/importers/evans/evansReader.ts` | different (3 bodies) |
| `at` | `src/domain/backupVaultMerge.ts`, `src/domain/importers/kindlingCsvImport.ts` | different (2 bodies) |
| `canonicalize` | `src/domain/backupStatus.ts`, `src/domain/snapshotChecksum.ts` | different (2 bodies) |
| `clearOutdatedTasks` | `src/components/CalendarImportModal.tsx`, `src/components/SpeciesHubBlocks.tsx` | different (2 bodies) |
| `count` | `src/domain/importedAnimalCompleteness.ts`, `src/domain/importers/kindlingCsvImport.ts`, `src/domain/sampleDataNudges.ts` | different (3 bodies) |
| `createDefaultSubunitOpenMap` | `src/components/settings-sync/settingsSyncTypes.tsx`, `src/domain/developmentGuardrails.ts` | different (2 bodies) |
| `detectCurrentDeviceTier` | `src/app/ports/imageOptimizer.ts`, `src/storage/webImageOptimizer.ts` | different (2 bodies) |
| `deterministicEntityId` | `src/domain/importers/herdBossNormalization.ts`, `src/domain/importers/pedigreeImportEngine.ts` | different (2 bodies) |
| `diffCalendarDaysIso` | `src/domain/alerts.ts`, `src/domain/models/helpers.ts` | different (2 bodies) |
| `drawLine` | `src/domain/pdf/blankPedigreePdf.ts`, `src/domain/pdf/pedigreePdf.ts` | different (2 bodies) |
| `drawRect` | `src/domain/pdf/blankPedigreePdf.ts`, `src/domain/pdf/pedigreePdf.ts` | different (2 bodies) |
| `drawText` | `src/domain/pdf/blankPedigreePdf.ts`, `src/domain/pdf/htmlDocumentPdf.ts`, `src/domain/pdf/pedigreePdf.ts` | different (3 bodies) |
| `ensureLane` | `src/domain/scheduler.ts`, `src/storage/databaseStore.ts` | different (2 bodies) |
| `ensureSpecies` | `src/domain/importers/herdBossRunState.ts`, `src/domain/importers/pedigreeImportEngine.ts` | different (2 bodies) |
| `finish` | `src/components/GettingStartedScreen.tsx`, `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`, `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/factoryWipe.ts`, `src/storage/pwaUpdateManager.ts`, `src/storage/sqliteIdbPersistence.ts` | different (7 bodies) |
| `finishPinch` | `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/printPreviewGestures.ts` | different (2 bodies) |
| `finishReject` | `src/storage/localSyncFolderHandles.ts`, `src/storage/storageProtection.ts` | different (2 bodies) |
| `finiteNonNeg` | `src/domain/woolFiber.ts`, `src/domain/workspaceBackupParsing.ts`, `src/storage/sqliteRowMappers.ts` | different (3 bodies) |
| `finiteNum` | `src/domain/workspaceBackupParsing.ts`, `src/storage/sqliteRowMappers.ts` | different (2 bodies) |
| `flushPinchFrame` | `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/printPreviewGestures.ts` | different (2 bodies) |
| `formatBytes` | `src/app/installerBuilds.ts`, `src/components/StorageStressPage.tsx` | different (2 bodies) |
| `handleApplyStagedPreset` | `src/components/AnimalEditorModal.tsx`, `src/components/CoatExplorerSandbox.tsx` | different (2 bodies) |
| `handleCommit` | `src/components/BenchScreen.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx` | different (2 bodies) |
| `handleConfirmOverCapacityAssign` | `src/components/FacilityPenBoard.tsx`, `src/components/SpeciesDashboardScreen.tsx` | different (2 bodies) |
| `handleExportCsv` | `src/components/ClientCrmScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/feed-ledger/useFeedLedgerBindings.tsx`, `src/domain/humanAttentionRegister.ts` | different (5 bodies) |
| `handleInjectDiagnosticTrigger` | `src/components/DevelopmentScreen.tsx`, `src/components/development/LogsSupportWorkspace.tsx` | different (2 bodies) |
| `handleKeyDown` | `src/components/ConfirmDeletePrompt.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesMemoScreen.tsx` | different (3 bodies) |
| `handlePointerDown` | `src/components/BreedPicker.tsx`, `src/components/HerdScreen.tsx`, `src/components/ModuleBadgeInspector.tsx` | different (3 bodies) |
| `handlePointerMove` | `src/components/ModuleBadgeInspector.tsx`, `src/components/SchedulerGantt.tsx` | different (2 bodies) |
| `handleReset` | `src/components/PedigreeOcrScannerPanel.tsx`, `src/components/WipedStorageRecoveryModal.tsx` | different (2 bodies) |
| `handleRestoreOpfs` | `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/WipedStorageRecoveryModal.tsx` | different (2 bodies) |
| `handleRestoreRolling` | `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/WipedStorageRecoveryModal.tsx` | different (2 bodies) |
| `handleSaveEditedCage` | `src/components/FacilityPenBoard.tsx`, `src/components/SpeciesDashboardScreen.tsx` | different (2 bodies) |
| `handleSubmit` | `src/components/AnimalEditorModal.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/bench/BenchQuickAddModal.tsx` | different (5 bodies) |
| `load` | `src/components/AdminInstallerBuildsPage.tsx`, `src/components/LostAndFoundPage.tsx` | different (2 bodies) |
| `logBreedingAction` | `src/hooks/workspaceStore/logBreedingActionLazy.ts`, `src/hooks/workspaceStore/useBreeding.ts` | different (2 bodies) |
| `markOfflineHelperDownloaded` | `src/storage/pwaUpdateManager.ts`, `src/sw.ts` | different (2 bodies) |
| `measure` | `src/components/BreedPicker.tsx`, `src/components/breeding/GrowthSurvivalPanels.tsx` | different (2 bodies) |
| `move` | `src/components/CalendarScreen.tsx`, `src/components/TasksScreen.tsx` | different (2 bodies) |
| `norm` | `src/domain/importers/kindlingCsvImport.ts`, `src/domain/importers/pedigreeImportEngine.ts` | different (2 bodies) |
| `notify` | `src/app/pdfPrintWarningStore.ts`, `src/hooks/workspaceStore/useBreeding.ts`, `src/storage/pwaUpdateManager.ts` | different (3 bodies) |
| `onPointerDown` | `src/components/SampleDataNotice.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx` | different (3 bodies) |
| `onTouchMove` | `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/printPreviewGestures.ts` | different (2 bodies) |
| `onTouchStart` | `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/printPreviewGestures.ts` | different (2 bodies) |
| `onWheel` | `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/printPreviewGestures.ts` | different (2 bodies) |
| `openSaveFailureWarning` | `src/components/GettingStartedScreen.tsx`, `src/components/SaveFailureNotice.tsx` | different (2 bodies) |
| `pad` | `src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx`, `src/domain/storageStress.ts`, `src/domain/syncAndExports.ts` | different (3 bodies) |
| `push` | `src/components/speciesDashboard/SpeciesShowsList.tsx`, `src/domain/importers/kindlingCsvImport.ts`, `src/domain/onboarding.ts` | different (3 bodies) |
| `readKeeperAction` | `src/components/WipedStorageRecoveryModal.tsx`, `src/utils/keeperActionField.tsx` | different (2 bodies) |
| `recordShowLeg` | `src/components/HerdScreen.tsx`, `src/components/herd/HerdCareJournal.tsx` | different (2 bodies) |
| `refuse` | `src/domain/backupVault.ts`, `src/domain/backupVaultMerge.ts` | different (2 bodies) |
| `renderAlleleOptions` | `src/components/CoatExplorerSandbox.tsx`, `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | different (2 bodies) |
| `renderCard` | `src/components/pedigree/PedigreeCanvas.tsx`, `src/domain/pdf/breedingCertificatePdf.ts` | different (2 bodies) |
| `requireAdapter` | `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/collectionBackupImportActions.ts`, `src/hooks/workspaceStore/collectionClientRegisterActions.ts`, `src/hooks/workspaceStore/collectionCrmReminderActions.ts`, `src/hooks/workspaceStore/collectionFinanceActions.ts`, `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts`, `src/hooks/workspaceStore/collectionLogActions.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts`, `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/workspaceStore/useShowAndFeedActions.ts`, `src/hooks/workspaceStore/useSnapshotReload.ts`, `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts` | different (2 bodies) |
| `resolveStorage` | `src/hooks/useLastRouteMemory.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts` | different (3 bodies) |
| `run` | `src/components/HerdScreen.tsx`, `src/components/SampleDataNotice.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/closeKindlingCheckChoresLazy.ts` | different (4 bodies) |
| `skip` | `src/domain/calendarImportApply.ts`, `src/domain/importers/pedigreeImportEngine.ts` | different (2 bodies) |
| `submitTask` | `src/components/SpeciesDashboardScreen.tsx`, `src/components/TasksScreen.tsx` | different (2 bodies) |
| `sync` | `src/components/LostAndFoundPage.tsx`, `src/storage/pwaUpdateManager.ts`, `src/storage/storageProtection.ts` | different (3 bodies) |

### What changed on this branch

- **Merged (same behaviour):** `requireAdapter` now lives once in `src/domain/models/helpers.ts`
  beside `ADAPTER_NOT_READY_MESSAGE`, which all 17 workspaceStore modules already import; the
  17 local copies are gone. `src/domain/__tests__/modelsHelpers.test.ts` pins the return and the
  throw. The three fixed two-digit `pad` copies now have the same body text.
- **Kept as one name over one implementation (same behaviour, facade):** `detectCurrentDeviceTier`
  (app port delegates to the storage optimizer; `src/app/__tests__/imageOptimizerTierParity.test.ts`
  pins the tier match), plus the engine/storage facades kept by the earlier pass on this branch
  (`getSafeLocalStorage`, `getSafeSessionStorage`, `probeBroadcastChannelSupport`, `purgeOpfsTmp`,
  `readTempOpfsFileAsBlob`, `registerIndexedDbOpfsDumper`, `supportsLanWebRtcP2p`,
  `triggerIndexedDbOpfsDump`, `withCrossTabLock`, `writeTempOpfsFile`,
  `writeTempOpfsFileStreamed`, and the lazy `logBreedingAction` facade).
- **Renamed so one name means one behaviour:** every other group. Each call site and test was
  updated and no public entry point changed. Examples: `canonicalize` → `canonicalizeFingerprintValue`,
  `addDaysIso` → `compactDayOffsetIso`, `diffCalendarDaysIso` → `calendarDaysBetweenOrNaN`,
  `formatBytes` → `formatStressBytes`, `createDefaultSubunitOpenMap` → `createDefaultSettingsSectionOpenMap`,
  `deterministicEntityId` → `herdBossEntityId` / `pedigreeImportEntityId`,
  `markOfflineHelperDownloaded` → `cacheOfflineHelperMarker` / `markOfflineHelperStateDownloaded`,
  `notify` → `notifyPwaUpdateSubscribers` / `notifyPdfPrintWarningSubscribers`,
  `resolveStorage` → `resolveRouteStorage` / `resolveOpfsVaultStorage` / `resolveRollingBackupStorage`,
  `ensureLane` → `ensureScheduleLane` / `resolveDatabaseLane`,
  `ensureSpecies` → `ensureHerdBossSpecies` / `ensurePedigreeImportSpecies`,
  `finiteNum`/`finiteNonNeg` → `backupFiniteNum`/`backupFiniteNonNeg`,
  `woolFiniteNonNeg`, `rowFiniteNum`/`rowFiniteNonNeg`, `norm` → `kindlingNorm`/`normalizeImportKey`,
  `at` → `byteAt`/`kindlingHeaderIndex`, `refuse` → `throwBackupRefusal`/`refusePhotoEntry`,
  `skip` → `recordSkippedRow`/`addImportSkipWarning`, `pad` → `padZeroWidth`,
  `run` → `hydrateShowcasePhotos`/`runBusyAction`/`runQueuedWrite`/`closeKindlingCheckChoresForPairing`,
  `finish` → per-store resolvers, `finishReject` → `rejectSyncFolderDb`/`rejectRollingBackupDb`,
  `onTouchStart`/`onTouchMove`/`onWheel`/`finishPinch`/`flushPinchFrame` → `pedigree*` / `preview*`
  variants, `clearOutdatedTasks` → `clearCalendarOutdatedTasks`/`clearHubOutdatedTasks`,
  `recordShowLeg` → `recordHerdShowLeg`/`recordCareJournalShowLeg`,
  `KeeperActionField`/`readKeeperAction` → `RecoveryKeeperActionField`/`readRecoveryKeeperAction`,
  `animalLabel` → `evansAnimalRecordLabel`/`formatCalendarAnimalLabel`,
  `handle*` callbacks → per-screen names (`submitAnimalEditor`, `downloadCrmCsv`,
  `commitImportPreview`, `confirmPenCageAssign`, `restoreVaultOpfs`, etc.).

### After the edits

`npm run scan:duplicate-helpers` on this branch reports **COUNT 1**: `detectCurrentDeviceTier`
(the facaded port wrapper above, pinned by its parity test).

### Still open

- `detectCurrentDeviceTier` stays a two-file facade pair by design; merging it would add a direct
  storage-chunk edge to the photo port. The parity test is the guard.
- Three engine-submodule pairs (`escapeCsvCell`, `gfMultiply`, `shouldMaskFlip`) were listed by
  the earlier broader scan (which also read `packages/engine/src/`); they need a change in
  `AskKim/offline-pwa-engine`, which cannot be pushed from here.

## PART 2 — FOR AI / DEVELOPERS

- Re-run: `npm run scan:duplicate-helpers -- --details` (add `-- --with-tests` for tests).
- Scanner: `scripts/scan-duplicate-helpers.ts`; compares named function declarations and named
  function/arrow variables in `src/**/*.ts` and `src/**/*.tsx` after comment and whitespace
  removal; prints `name [N files, M bodies]` then each `file:line (kind)`.
- The audit row in `prompts/preflight/uni/reports/spaghetti-audit.md` is report-only and is not
  edited by this job.
- Outcome and proof details: `docs/agent/state/DIVERGENT-HELPER-NAMES-2026-12-24.md`.
