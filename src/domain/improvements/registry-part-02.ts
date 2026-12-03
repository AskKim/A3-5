/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Another part of the list of fixes, kept in its own file so no single file grows too big to review.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Improvement registry entries IMP-018 … IMP-034 (17 entries).
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_02: ImprovementEntry[] = [
  {
    id: 'IMP-018',
    title: 'Hybrid OPFS Storage Vault, Archived Herds, Wiped-Storage Recovery & IDB Migration Guard',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/backupVault.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/UnifiedBackupVaultPanel.tsx',
      'src/components/ArchivedHerdsModal.tsx',
      'src/components/WipedStorageRecoveryModal.tsx',
      'src/App.tsx',
      'src/domain/__tests__/backupVault.test.ts',
      'src/storage/__tests__/opfsStorage.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/backupVault.ts',
        requiredSubstrings: [
          'CURRENT_BACKUP_SCHEMA_VERSION',
          'migrateAndValidateBackupEnvelope',
          'buildExportCanaryProbe',
          'buildArchivedAnimalsBundle',
        ],
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: [
          'sweepOrphanedOpfsTmpOnBoot',
          'saveOpfsVaultBackup',
          'saveOpfsHerdArchive',
          'detectReturningUserWipedStorage',
          'dumpIndexedDbDatabaseToOpfs',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'allowSeedFresh',
          'detectReturningUserWipedStorage',
          'markPriorUseSentinelFromSnapshot',
          'pre_upgrade',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'wipedRecoveryContext',
          'opfsVaultBackups',
          'archivedHerdBundles',
          'offloadAnimalsToOpfsArchive',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useIdleMaintenance.ts',
        requiredSubstrings: ['runOpfsExportCanary', 'shouldRunExportCanary', 'saveOpfsVaultBackup'],
      },
      {
        filePath: 'src/components/UnifiedBackupVaultPanel.tsx',
        requiredSubstrings: [
          'UnifiedBackupVaultPanel',
          'onRestoreOpfsBackup',
          'onRestoreRollingBackup',
        ],
      },
      {
        filePath: 'src/components/ArchivedHerdsModal.tsx',
        requiredSubstrings: [
          'ArchivedHerdsModal',
          'autoOffloadRetiredToOpfs',
          'onRestoreArchive',
        ],
      },
      {
        filePath: 'src/components/WipedStorageRecoveryModal.tsx',
        requiredSubstrings: [
          'WipedStorageRecoveryModal',
          'onRestoreLatestOpfs',
          'onReloadSampleData',
          'onStartOverEmpty',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          '<AppShellModals deps={shellModalDeps} />',
          'store.exportCanaryWarning',
          'Save to Vault',
        ],
      },
    ],
  },
  {
    id: 'IMP-019',
    title: 'ES2018 Compatibility Build, Crash-Loop Circuit Breaker, Manual SW Update & Graceful Fallbacks',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'tsconfig.json',
      'vite.config.ts',
      'index.html',
      'public/boot/guard.js',
      'src/main.tsx',
      'src/utils/es2018Shims.ts',
      'src/storage/pwaUpdateManager.ts',
      'src/domain/deviceCapability.ts',
      'src/storage/deviceCapabilityDetector.ts',
      'src/utils/webFileActions.ts',
      'src/components/UnifiedBackupVaultPanel.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['es2018', 'safari12', 'cssTarget', "registerType: 'prompt'"],
      },
      {
        filePath: 'public/boot/guard.js',
        requiredSubstrings: [
          '__PEDIGREE_PREFLIGHT__',
          'pedigree-preflight-guard',
          '__PEDIGREE_BOOT_OK__',
          'emergency_reset=true',
          '__PEDIGREE_RECORD_BOOT_CRASH__',
        ],
      },
      {
        filePath: 'src/utils/es2018Shims.ts',
        requiredSubstrings: ['ensureEs2018Globals', 'allSettled', 'fromEntries'],
      },
      {
        filePath: 'src/storage/pwaUpdateManager.ts',
        requiredSubstrings: ['usePwaUpdateStatus', 'controllerchange', 'applyPwaUpdateNow'],
      },
      {
        filePath: 'src/domain/deviceCapability.ts',
        requiredSubstrings: ['assessBrowserCompatibility', 'getHeavyZipExportGate'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: ['copyTextWithFallback'],
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['pendingHeavyZipExport', 'heavyZipGate', 'handleDownloadDatabaseOnlyBackup'],
      },
    ],
  },
  {
    id: 'IMP-020',
    title: 'Mobile Background Freeze Pause/Resume, Double-Submit Guards & Async Error Toast',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/storage/backgroundFreezeCoordinator.ts',
      'src/storage/crashLogger.ts',
      'src/storage/localSyncChannels.ts',
      'src/utils/useAsyncSubmitLock.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/AsyncErrorToastHost.tsx',
      'src/components/AnimalEditorModal.tsx',
      'src/components/breeding/PairingLoggerSection.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/breeding/LitterOutcomeModal.tsx',
      'src/components/breeding/useBreedingBindings.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/SpeciesEditorModal.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/App.tsx',
      'src/utils/__tests__/asyncSubmitLock.test.ts',
      'src/storage/__tests__/backgroundFreezeAndToast.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/storage/backgroundFreezeCoordinator.ts',
        requiredSubstrings: [
          'BackgroundPausedError',
          'notifyBackgroundTransition',
          'registerPausedBackgroundJob',
          'registerFreezeLifecycleListener',
        ],
      },
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: [
          'EMERGENCY_SESSION_TRACE_KEY',
          'emitAsyncErrorToast',
          'handleUnhandledRejectionReason',
          'notifyBackgroundTransition',
        ],
      },
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: [
          'withSyncIdb',
          'sync_checkpoints',
          'BackgroundPausedError',
          'resumePersistedDirectorySyncIfGranted',
        ],
      },
      {
        filePath: 'src/utils/useAsyncSubmitLock.ts',
        requiredSubstrings: [
          'createAsyncLockController',
          'createAsyncKeyedLockController',
          'useAsyncSubmitLock',
          'useAsyncKeyedLock',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['enqueueStoreMutation', 'emitAsyncErrorToast'],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSnapshotReload.ts',
        requiredSubstrings: ['registerFreezeLifecycleListener', 'subscribeCrossTabDbCommits'],
      },
      {
        filePath: 'src/components/AsyncErrorToastHost.tsx',
        requiredSubstrings: ['subscribeAsyncErrorToasts', 'subscribePausedBackgroundJobs', 'Tap to Resume'],
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: ['useAsyncSubmitLock'],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: ['breedingSubmitLock', 'outcomeSubmitLock'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['careLogSubmitLock', 'inlineAnimalLock'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['taskSubmitLock', 'taskToggleLock'],
      },
    ],
  },
  {
    id: 'IMP-021',
    title: 'ARIA Combobox Navigation, Reports/Settings Shortcuts, Focus Polish & rAF Observer Optimization',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/utils/comboboxNav.ts',
      'src/utils/__tests__/comboboxNav.test.ts',
      'src/components/CarrierTraitCombobox.tsx',
      'src/components/SearchableParentPicker.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/App.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/AnimalPhotoGallery.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesMemoScreen.tsx',
      'src/domain/syncAndExports.ts',
    ],
    invariants: [
      {
        filePath: 'src/utils/comboboxNav.ts',
        requiredSubstrings: ['clampComboboxIndex', 'stepEnabledComboboxIndex'],
      },
      {
        filePath: 'src/components/CarrierTraitCombobox.tsx',
        requiredSubstrings: ['aria-activedescendant', 'stepEnabledComboboxIndex'],
      },
      {
        filePath: 'src/components/SearchableParentPicker.tsx',
        requiredSubstrings: ['aria-activedescendant', 'stepEnabledComboboxIndex'],
      },
      {
        filePath: 'src/components/external-importer/PlatformSpeciesSelector.tsx',
        requiredSubstrings: ['aria-activedescendant', 'stepEnabledComboboxIndex', 'speciesOptionRefs'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'subscribeOpenDialogCount',
          'o: { route: ROUTES.reports, label: \'Reports\' }',
          'i: { route: ROUTES.importExport, label: \'Import / Export Hub\' }',
          's: { route: ROUTES.settings, label: \'Settings\' }',
          'e.isComposing',
        ],
      },
      {
        filePath: 'src/domain/syncAndExports/thermalCageCard.ts',
        requiredSubstrings: ['includeCleared: true', 'includeLineage: true'],
      },
    ],
  },
  {
    id: 'IMP-022',
    title: 'Virtualized Pedigree Branch Loading, PWA Update Governor, Offline Probe & Upgrade Gate',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/domain/pedigreeCalculator.ts',
      'src/domain/upgradeGate.ts',
      'src/domain/backupVault.ts',
      'src/components/PedigreeScreen.tsx',
      'src/storage/pwaUpdateManager.ts',
      'src/storage/storageProtection.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/App.tsx',
      'public/version.json',
      'public/status.json',
      'vite.config.ts',
      'src/domain/__tests__/upgradeGate.test.ts',
      'src/domain/__tests__/pedigreeCalculator.test.ts',
      'src/storage/__tests__/es2018AndPwaUpdate.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/pedigreeCalculator.ts',
        requiredSubstrings: ['buildPedigreeBranchViewport', 'getGen3BranchesWithKnownAncestors'],
      },
      {
        filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
        requiredSubstrings: ['expandedGen3Branches', 'buildPedigreeBranchViewport'],
      },
      {
        filePath: 'src/domain/upgradeGate.ts',
        requiredSubstrings: ['evaluateUpgradeGate', 'parseVersionManifestJson', 'parseStatusManifestJson'],
      },
      {
        filePath: 'src/domain/backupVault.ts',
        requiredSubstrings: ['buildVerifiedPreUpgradeJsonBackup', 'verifyPreUpgradeJsonBackup'],
      },
      {
        filePath: 'src/storage/pwaUpdateManager.ts',
        requiredSubstrings: ['pedigree_pwa_update_policy_v1', 'fetchUpgradeGateDecision'],
      },
      {
        filePath: 'src/storage/storageProtection.ts',
        requiredSubstrings: ['pedigree_manual_offline_v1', 'probeNetworkConnectivity'],
      },
      {
        filePath: 'public/version.json',
        requiredSubstrings: ['minDirectUpgradeSchema'],
      },
      {
        filePath: 'public/status.json',
        requiredSubstrings: ['revokedVersions'],
      },
      {
        filePath: 'src/sw.ts',
        // The denylist moved with the hand-written worker (IMP-199): `injectManifest` means the
        // navigation fallback is ours, not generated, so the guard lives where it is read. IMP-417
        // renamed it `NAVIGATION_DENYLIST` when the catch-all fallback became a per-path handler;
        // the three exclusions are unchanged.
        requiredSubstrings: ['NAVIGATION_DENYLIST = [/^\\/api\\//, /\\/version\\.json$/, /\\/status\\.json$/]'],
      },
    ],
  },
  {
    id: 'IMP-023',
    title: 'Storage Pruning, Pre-Restore Archive Inspector, Clock-Skew Compensation, Monotonic _rev & Encrypted Backups',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/photoMaintenance.ts',
      'src/domain/archiveInspector.ts',
      'src/domain/encryptedExport.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/calendarExport.ts',
      'src/domain/models.ts',
      'src/domain/inputSanitization.ts',
      'src/storage/passphraseCrypto.ts',
      'src/storage/storageProtection.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/storage/archiveAndImport.worker.ts',
      'src/storage/webImageOptimizer.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/utils/googleCalendarClient.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/stageBResilience.test.ts',
      'src/storage/__tests__/passphraseAndClockSkew.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/photoMaintenance.ts',
        requiredSubstrings: [
          'analyzePhotoStorageFootprintPure',
          'removeOrphanPhotosFromSnapshotPure',
          'pruneFullResPayloadsFromSnapshotPure',
        ],
      },
      {
        filePath: 'src/domain/archiveInspector.ts',
        requiredSubstrings: [
          'inspectSnapshotBeforeRestorePure',
          'inspectParsedArchiveBeforeRestorePure',
        ],
      },
      {
        filePath: 'src/domain/encryptedExport.ts',
        requiredSubstrings: [
          'ENCRYPTED_ENVELOPE_FORMAT',
          'wrapEncryptedZipContainer',
          'tryExtractEncryptedEnvelopeFromZip',
        ],
      },
      {
        filePath: 'src/storage/passphraseCrypto.ts',
        requiredSubstrings: ['encryptBytesWithPassphrase', 'decryptBytesWithPassphrase'],
      },
      {
        filePath: 'src/storage/storageProtection.ts',
        requiredSubstrings: [
          'recordServerDateHeaderSkew',
          'getAdjustedNowIsoUtc',
          'clockDriftWarning',
        ],
      },
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ['compareSameEntitySyncOperations', 'bumpRecordRevision'],
      },
      {
        filePath: 'src/domain/calendarExport.ts',
        requiredSubstrings: ['buildDeterministicGoogleCalendarEventId'],
      },
      {
        filePath: 'src/utils/googleCalendarClient.ts',
        requiredSubstrings: ['res.status === 409'],
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['pendingRestoreInspection', 'encryptBackupExport'],
      },
      {
        filePath: 'src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx',
        requiredSubstrings: ['onAnalyzePhotoFootprint', 'onPruneOrphanPhotos'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['connectivity.clockDriftWarning'],
      },
    ],
  },
  {
    id: 'IMP-024',
    title: 'Active Medication Withdrawal Countdown & Livestock Safety Alerts',
    category: 'alerts-home',
    source: 'session',
    files: [
      'src/domain/alerts.ts',
      'src/domain/__tests__/alerts.test.ts',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/AnimalEditorModal.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/alerts.ts',
        requiredSubstrings: [
          'buildWithdrawalByAnimalMap',
          'evaluateSpeciesActiveWithdrawalsAlert',
          'evaluateWithdrawalDispositionWarning',
          'evaluateShowWithdrawalConflicts',
        ],
      },
      {
        filePath: 'src/components/HomeSpeciesScreen.tsx',
        requiredSubstrings: [
          'evaluateSpeciesActiveWithdrawalsAlert',
          'onDismissWithdrawalAlert',
        ],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['buildWithdrawalByAnimalMap', 'Withdrawal ('],
      },
      {
        filePath: 'src/components/herd/herdSelectors.ts',
        requiredSubstrings: ['withdrawal_soonest', 'withdrawalByAnimalId'],
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: ['evaluateWithdrawalDispositionWarning', 'pendingWithdrawalWarning'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['evaluateShowWithdrawalConflicts', 'pendingShowWithdrawalWarning'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['dismissedWithdrawalSpecies', 'requestedHerdWithdrawalNonce'],
      },
    ],
  },
  {
    id: 'IMP-025',
    title: 'Sync Outbox Alignment, Metadata-Only Photo Sync & Reset State Cleanup',
    category: 'diagnostics-sync',
    source: 'session',
    files: [
      'src/domain/syncOutbox.ts',
      'src/domain/speciesMigration.ts',
      'src/domain/backupArchive.ts',
      'src/domain/syncAndExports.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/AnimalPhotoGallery.tsx',
      'src/components/HerdScreen.tsx',
      'src/domain/__tests__/stageBResilience.test.ts',
      'src/storage/__tests__/crossTabLockAndReload.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ['stripPhotoBlobsForSync', 'diffSnapshotsToSyncOperations'],
      },
      {
        filePath: 'src/domain/speciesMigration.ts',
        requiredSubstrings: ['bumpRecordRevision'],
      },
      {
        filePath: 'src/domain/backupArchive.ts',
        requiredSubstrings: ['existingHasBlob', 'incHasBlob'],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['mergeAnimalPhotosWithBlobPreservation'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'clearLocalSyncAndBackupReminderState',
          'clearAllSyncStateInIdb',
          'stripPhotoBlobsForSync',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
        requiredSubstrings: ['diffSnapshotsToSyncOperations'],
      },
      {
        filePath: 'src/components/AnimalPhotoGallery.tsx',
        requiredSubstrings: ['p.thumbnailDataUrl || p.dataUrl'],
      },
    ],
  },
  {
    id: 'IMP-026',
    title: 'Clock-Skew Consistency & Archive Export Double-Tap Locks',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/upgradeGate.ts',
      'src/storage/pwaUpdateManager.ts',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/storage/__tests__/passphraseAndClockSkew.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/upgradeGate.ts',
        requiredSubstrings: ['nowEpochMs', 'computeHttpDateClockSkewMs'],
      },
      {
        filePath: 'src/storage/pwaUpdateManager.ts',
        requiredSubstrings: ['recordServerDateHeaderSkew', 'getAdjustedNowIsoUtc'],
      },
      {
        filePath: 'src/components/hub/useHubBackupActions.ts',
        requiredSubstrings: ['archiveExportLock', 'archiveExportLock.runLocked'],
      },
      {
        filePath: 'src/components/hub/useHubImportActions.ts',
        requiredSubstrings: ['getAdjustedNowMs'],
      },
    ],
  },
  {
    id: 'IMP-027',
    title: 'True Lazy 2–3 Gen SQLite/OPFS Pedigree Fetching & ES2018 Windowed List Virtualization',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/utils/useVirtualWindow.ts',
      'src/utils/__tests__/virtualWindow.test.ts',
      'src/storage/storageAdapter.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/storage/__tests__/pedigreeLazyFetch.test.ts',
      'src/domain/pedigreeCalculator.ts',
      'src/domain/__tests__/pedigreeCalculator.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/breeding/PairingLoggerSection.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/breeding/LitterOutcomeModal.tsx',
      'src/components/breeding/useBreedingBindings.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/ReportsScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/utils/useVirtualWindow.ts',
        requiredSubstrings: ['computeVirtualWindow', 'useVirtualWindow', 'ResizeObserver'],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['queryPedigreeNeighborhood', 'queryPedigreeBranchAncestorsExist', 'mapAnimalRow'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['loadPedigreeNeighborhood', 'checkPedigreeBranchesHaveAncestors', 'pedigreeAncestorCacheRef'],
      },
      {
        filePath: 'src/domain/pedigreeCalculator.ts',
        requiredSubstrings: ['hasKnownAncestors', 'externalKnownBranches'],
      },
      {
        filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
        requiredSubstrings: ['gen0To3BaseMap', 'fetchAndMergeBranchAncestors', 'handleOpenPrintModal'],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: ['useVirtualWindow', 'breedingVirtual', 'ledgerStatusFilter'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['useVirtualWindow', 'herdVirtual', 'HERD_PAGE_SIZE'],
      },
      {
        filePath: 'src/components/ReportsScreen.tsx',
        requiredSubstrings: ['useVirtualWindow', 'reportVirtual', 'windowedRows'],
      },
    ],
  },
  {
    id: 'IMP-028',
    title: 'Cage / Pen Capacity Warnings & Quick Occupant Assignment',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/alerts.ts',
      'src/domain/binder.ts',
      'src/domain/binderSections.ts',
      'src/domain/__tests__/alerts.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/AnimalEditorModal.tsx',
      'src/components/HomeSpeciesScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/alerts.ts',
        requiredSubstrings: [
          'isCageOccupyingAnimal',
          'evaluateCageOccupancy',
          'evaluateSpeciesCagesOccupancy',
          'evaluateCageAssignmentCapacityWarning',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['assignAnimalToCage'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: [
          'cagesOccupancySummary',
          'handleQuickAssignSelect',
          'pendingCageAssignConfirm',
          'onAssignAnimalToCage',
        ],
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: [
          'liveCageCapacityWarning',
          'pendingCapacityWarning',
          'checkCapacityThenSave',
        ],
      },
      {
        filePath: 'src/components/HomeSpeciesScreen.tsx',
        requiredSubstrings: ['evaluateSpeciesCagesOccupancy', 'shouldShowOverCapacityAlert'],
      },
      {
        filePath: 'src/domain/binderSections.ts',
        requiredSubstrings: ['(over capacity)'],
      },
    ],
  },
  {
    id: 'IMP-029',
    title:
      'Breeding Lab & Master Task List Refinements (Post-Birth Recalculation, Quick Checkoffs & Breed Overrides)',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/taskMaster.ts',
      'src/domain/__tests__/taskMaster.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/SpeciesEditorModal.tsx',
      'src/components/breeding/PairingLoggerSection.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/breeding/LitterOutcomeModal.tsx',
      'src/components/breeding/useBreedingBindings.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'BreedScheduleOverride',
          'normalizeBreedScheduleOverrides',
          'breedOverrides',
        ],
      },
      {
        filePath: 'src/domain/taskMaster.ts',
        requiredSubstrings: [
          'resolveEffectiveSpeciesProfileForBreeding',
          'recalculatePostBirthTasksForBreeding',
          'getPendingBreedingCleanupTasks',
          'isPalpationTask',
          'isBirthCheckTask',
        ],
      },
      {
        filePath: 'src/storage/webSqliteSchema.ts',
        requiredSubstrings: ['breed_overrides_json'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'recalculateBreedingPostBirthTasks',
          'completeBreedingTaskWithOutcome',
        ],
      },
      {
        filePath: 'src/components/SpeciesEditorModal.tsx',
        requiredSubstrings: [
          'Per-Breed Schedule Overrides',
          'handleSaveBreedOverride',
        ],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: [
          'onRecalculatePostBirthTasks',
          'outcomeStalePostBirth',
          'outcomeMissedCleanupCount',
        ],
      },
      {
        filePath: 'src/components/SpeciesHubBlocks.tsx',
        requiredSubstrings: [
          'completeBreedingTaskWithOutcome',
          'isPalpationTask',
          'isBirthCheckTask',
        ],
      },
    ],
  },
  {
    id: 'IMP-030',
    title: 'Consolidated Import/Export Hub & Extensible Non-Native Exporter Registry',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/exporters/exporterTypes.ts',
      'src/domain/exporters/registry.ts',
      'src/domain/__tests__/exportersRegistry.test.ts',
      'src/components/ImportExportHubScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/exporters/exporterTypes.ts',
        requiredSubstrings: ['ExternalExporterDescriptor', 'ExportedArtifactPayload'],
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: [
          'BUILTIN_NON_NATIVE_EXPORTERS',
          'PLANNED_EXTERNAL_SCHEMA_TARGETS',
          'buildExporterCatalog',
          'runExternalExporter',
        ],
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['ImportExportHubScreen', 'BUILTIN_NON_NATIVE_EXPORTERS'],
      },
      {
        filePath: 'src/components/hub/HubImportsPanel.tsx',
        requiredSubstrings: ['ExternalImporterPanel'],
      },
      {
        filePath: 'src/components/hub/HubBackupPanel.tsx',
        requiredSubstrings: ['UnifiedBackupVaultPanel'],
      },
      {
        filePath: 'src/hooks/workspaceStore/workspaceRoutes.ts',
        requiredSubstrings: ["| 'importExport'"],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['ImportExportHubScreen', 'openImportExportHub'],
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['onOpenImportExportHub'],
      },
    ],
  },
  {
    id: 'IMP-031',
    title: 'Interactive CSV Column Mapper, Starter Template & Unlinked Parent Preview',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/importers/importerTypes.ts',
      'src/domain/importers/csvStarterTemplate.ts',
      'src/domain/importers/csvColumnMapper.ts',
      'src/domain/importers/universalPedigreeImporter.ts',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/importers/csvStarterTemplate.ts',
        requiredSubstrings: ['buildStarterCsvTemplate', 'STARTER_CSV_TEMPLATE_HEADERS'],
      },
      {
        filePath: 'src/domain/importers/csvColumnMapper.ts',
        requiredSubstrings: ['CSV_TARGET_FIELD_OPTIONS', 'resolveCsvColumnAssignments', 'makeCsvColumnOverrideKey'],
      },
      {
        filePath: 'src/domain/importers/universalPedigreeImporter.ts',
        requiredSubstrings: ['resolveCsvColumnAssignments', 'unresolvedParentLinks', 'csvTables'],
      },
      {
        filePath: 'src/components/external-importer/ArchiveStagingSection.tsx',
        requiredSubstrings: ['Download Starter CSV Template'],
      },
      {
        filePath: 'src/components/external-importer/ImportMappingSection.tsx',
        requiredSubstrings: ['handleCsvColumnSelectionChange', 'unresolvedParentLinks'],
      },
    ],
  },
  {
    id: 'IMP-032',
    title: 'Low-RAM Export Streaming & Full OPFS /tmp Staging',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/storage/opfsTempStream.ts',
      'src/storage/opfsStorage.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/backupArchive.ts',
      'src/utils/webFileActions.ts',
      'src/storage/archiveAndImport.worker.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/storage/__tests__/opfsStorage.test.ts',
      'src/storage/__tests__/photoHydrationAndWorker.test.ts',
      'src/domain/__tests__/syncAndExports.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/storage/opfsTempStream.ts',
        requiredSubstrings: [
          'writeTempOpfsFileStreamed',
          'writeTempOpfsFile',
          'purgeOpfsTmp',
          'readTempOpfsFileAsBlob',
        ],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['generateWorkspaceBackupJsonChunks'],
      },
      {
        filePath: 'src/domain/backupArchive.ts',
        requiredSubstrings: ['streamCompleteBackupZipArchive', 'streamPhotosOnlyZipArchive'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: [
          'downloadTextChunks',
          'downloadTempOpfsExport',
          'stagePayloadInOpfsTmp',
        ],
      },
      {
        filePath: 'src/storage/offThreadWorkerClient.ts',
        requiredSubstrings: [
          'buildCompleteBackupZipToOpfsTmpOffThread',
          'buildPhotosOnlyZipToOpfsTmpOffThread',
        ],
      },
    ],
  },
  {
    id: 'IMP-033',
    title: '"The Development" Developer & Troubleshooting Screen, Permanent Tier Hierarchy & Production Guardrails',
    category: 'diagnostics-sync',
    source: 'session',
    files: [
      'src/domain/developmentGuardrails.ts',
      'src/domain/__tests__/developmentGuardrails.test.ts',
      'src/storage/storageProtection.ts',
      'src/components/DevelopmentErrorBoundary.tsx',
      'src/components/DevelopmentScreen.tsx',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/developmentGuardrails.ts',
        requiredSubstrings: [
          'evaluateStorageQuotaForOperation',
          'validateDiagnosticTriggerInput',
          'validateSupportRecipientEmail',
          'DESTRUCTIVE_CONFIRM_PHRASES',
          'isDestructiveActionConfirmationValid',
        ],
      },
      {
        filePath: 'src/storage/storageProtection.ts',
        requiredSubstrings: ['verifyStorageQuotaForDiagnosticAction'],
      },
      {
        filePath: 'src/components/DevelopmentErrorBoundary.tsx',
        requiredSubstrings: ['DevelopmentErrorBoundary', 'recordReactCrash'],
      },
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['DevelopmentScreen', 'destructiveArmed'],
      },
      {
        filePath: 'src/components/development/CapabilityMatrix.tsx',
        requiredSubstrings: ['data-permanent-tier-hierarchy="true"', 'DEVICE_CAPABILITY_TIER_LIST'],
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['onOpenDevelopment', 'DeviceCapabilityCard'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['route === ROUTES.development'],
      },
      {
        filePath: 'src/components/routes/development.tsx',
        requiredSubstrings: ['DevelopmentScreen', 'DevelopmentErrorBoundary'],
      },
    ],
  },
  {
    id: 'IMP-034',
    title: '"Barn Bench" Fast Sequential Batch Entry Mode',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/bench.ts',
      'src/domain/__tests__/bench.test.ts',
      'src/storage/storageAdapter.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/BenchScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/bench.ts',
        requiredSubstrings: [
          'extractSpeciesCageSections',
          'buildBenchQueue',
          'buildBenchCommitPlan',
          'findNextBenchIndex',
          'BENCH_BCS_PRESETS',
        ],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: ['saveCareLogsBatch'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['commitBenchEntry'],
      },
      {
        filePath: 'src/hooks/workspaceStore/workspaceRoutes.ts',
        requiredSubstrings: ["| 'bench'"],
      },
      {
        // The commit plan itself lives with the care-log actions since IMP-274; the hook still
        // exposes `commitBenchEntry` and the `bench` route.
        filePath: 'src/hooks/workspaceStore/useCareLogActions.ts',
        requiredSubstrings: ['buildBenchCommitPlan'],
      },
      {
        filePath: 'src/components/BenchScreen.tsx',
        requiredSubstrings: [
          'BenchScreen',
          'evaluateCageAssignmentCapacityWarning',
          'useAsyncSubmitLock',
          'findNextBenchIndex',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['k: { route: ROUTES.bench'],
      },
      {
        filePath: 'src/components/routes/bench.tsx',
        requiredSubstrings: ['BenchScreen', 'id: \'bench\''],
      },
    ],
  },
];
