/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Part of the list of every deliberate fix made to the app, split so the file stays readable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Improvement registry entries IMP-001 … IMP-017 (17 entries).
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_01: ImprovementEntry[] = [
  {
    id: 'IMP-001',
    title: 'Backup Freshness Tracking, Reminders & Clean Human-Readable Exports',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/backupStatus.ts',
      'src/domain/syncAndExports.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/backupStatus.ts',
        requiredSubstrings: ['evaluateBackupStatus', 'formatLocalDateTimeReadable', 'hasNonTestingWorkspaceData'],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['buildCleanBackupFileName', 'exportedAtLocal', 'workspaceSummary'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['recordBackupExport', 'snoozeBackupReminder', 'backupStatus'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['backupStatus.showDismissibleBanner', 'snoozeBackupReminder'],
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['backupStatus', 'recordBackupExport'],
      },
      {
        filePath: 'src/components/settings-sync/BackupInstallShortcutsSection.tsx',
        requiredSubstrings: ['backupStatus', "onOpenImportExportHub('backup')"],
      },
    ],
  },
  {
    id: 'IMP-002',
    title: 'Timestamped Pre-Removal Safety Backups & Non-Testing Record Purge',
    category: 'backup-safety',
    source: 'session',
    files: [
      'src/domain/sampleData.ts',
      'src/domain/syncAndExports.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/SpeciesDashboardScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['SpeciesBackupReason', 'buildSpeciesSafetyBackupFileName', 'exportSpeciesBackupJson'],
      },
      {
        filePath: 'src/domain/sampleData.ts',
        requiredSubstrings: ['countSpeciesNonTestingRecords', 'purgeSpeciesNonTestingDataPure'],
      },
      {
        // The purge moved into the species-data slice with IMP-276; it must stay wired there.
        filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
        requiredSubstrings: ['deleteSpeciesNonTestingData', 'purgeSpeciesNonTestingDataPure'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['countSpeciesNonTestingRecords', 'pre-remove-non-testing', 'pre-remove-species'],
      },
    ],
  },
  {
    id: 'IMP-003',
    title: 'Decluttered Home Species Cards with Targeted Alerts & Arriving-Babies Indicator',
    category: 'alerts-home',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/alerts.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/HomeSpeciesScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['pluralizeSpeciesLabel'],
      },
      {
        filePath: 'src/domain/alerts.ts',
        requiredSubstrings: [
          'evaluateSpeciesDueTasksAlert',
          'evaluateSpeciesArrivingBabiesAlert',
          'buildTaskAlertGroupSignature',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['ignoreTaskAlertsPermanently', 'clearTaskAlertGroup'],
      },
      {
        filePath: 'src/components/HomeSpeciesScreen.tsx',
        requiredSubstrings: ['evaluateSpeciesDueTasksAlert', 'evaluateSpeciesArrivingBabiesAlert'],
      },
    ],
  },
  {
    id: 'IMP-004',
    title: 'Optional Default Species Naming Prefix with Delimiter-Aware Override',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['applyAnimalNamePrefix', 'defaultAnimalPrefix'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['applyAnimalNamePrefix'],
      },
    ],
  },
  {
    id: 'IMP-005',
    title: 'Species Hub Management Relocation, Cross-Species Migration Modal & Herd Pagination',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/speciesMigration.ts',
      'src/components/SpeciesMigrationModal.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/speciesMigration.ts',
        requiredSubstrings: ['expandPedigreeFamilyInSpecies', 'migrateAnimalsToSpecies'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['SpeciesMigrationModal', 'HERD_PAGE_SIZE'],
      },
      {
        filePath: 'src/components/herd/herdSelectors.ts',
        requiredSubstrings: ['sliceVisibleHerdAnimals'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['SpeciesMigrationModal', 'exportTimestampedSpeciesBackup'],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
        requiredSubstrings: ['migrateAnimalsToSpecies', 'SpeciesMigrationOptions'],
      },
    ],
  },
  {
    id: 'IMP-006',
    title: 'Archive-Aware Herd Status & Importer Normalization',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/importers/herdBossImporter.ts',
      'src/domain/syncAndExports.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ["'Archived'", 'isAnimalActive', 'normalizeAnimalStatus'],
      },
      {
        filePath: 'src/domain/importers/herdBossNormalization.ts',
        requiredSubstrings: ['rawArchivedFlag', 'rawActiveFlag'],
      },
    ],
  },
  {
    id: 'IMP-007',
    title: 'Mobile Chrome Crash Prevention, Cycle-Guarded COI & Batch Storage Writes',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'vite.config.ts',
      'src/main.tsx',
      'src/domain/pedigreeCalculator.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['devServiceWorkerCleanupPlugin', 'enabled: false'],
        forbiddenSubstrings: ['devOptions: {\n      enabled: true'],
      },
      {
        filePath: 'src/main.tsx',
        requiredSubstrings: ['import.meta.env.PROD', "navigator.serviceWorker.getRegistrations"],
      },
      {
        filePath: 'src/domain/pedigreeCalculator.ts',
        requiredSubstrings: ['inbreeding(id: string, activeCalls: Set<string> = new Set())'],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: ['saveAnimalsBatch', 'deleteAnimalsBatch', 'deleteTasksBatch'],
      },
    ],
  },
  {
    id: 'IMP-008',
    title: 'Hardcoded Root Base Path & Disabled Dev HMR Config + GitHub Actions CI',
    category: 'ci-tooling',
    source: 'session',
    files: ['vite.config.ts', '.env.example', '.github/workflows/ci.yml', 'package.json'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["const basePath = '/'", 'hmr: false', 'watch: null'],
        forbiddenSubstrings: ['process.env.VITE_BASE_PATH', 'process.env.DISABLE_HMR'],
      },
      {
        filePath: '.env.example',
        requiredSubstrings: ['# No required environment variables.'],
        forbiddenSubstrings: ['VITE_BASE_PATH', 'DISABLE_HMR'],
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:coverage', 'npm run verify:improvements', 'npm run lint', 'npm run build'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"test": "vitest run"', '"verify:improvements": "tsx scripts/verify-improvements.ts"'],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['oven-sh/setup-bun', 'bun run build --base='],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["scope: './'", "start_url: './'", "id: './'"],
      },
    ],
  },
  {
    id: 'IMP-009',
    title: 'Crash Error Boundary, Persistent Crash Log & DB Health Self-Repair',
    category: 'diagnostics-sync',
    source: 'github-preserved',
    files: [
      'src/components/CrashErrorBoundary.tsx',
      'src/storage/crashLogger.ts',
      'src/domain/dataHealthCheck.ts',
      'src/domain/supportBundle.ts',
      'src/storage/storageProtection.ts',
    ],
    invariants: [
      {
        filePath: 'src/main.tsx',
        requiredSubstrings: ['CrashErrorBoundary', 'installGlobalCrashHandlers'],
      },
      {
        filePath: 'src/domain/dataHealthCheck.ts',
        requiredSubstrings: ['analyzeWorkspaceDataHealth', 'repairWorkspaceDataHealth'],
      },
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: ['buildSupportBundleZipArchive'],
      },
    ],
  },
  {
    id: 'IMP-010',
    title: 'Offline Delta Sync Outbox, Conflict Log & Complete ZIP Photo Archive',
    category: 'diagnostics-sync',
    source: 'github-preserved',
    files: [
      'src/domain/syncOutbox.ts',
      'src/storage/localSyncChannels.ts',
      'src/domain/backupArchive.ts',
      'src/components/ImportExportHubScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ['diffEntityFieldsToOperations', 'mergeDeltaOperations'],
      },
      {
        filePath: 'src/domain/backupArchive.ts',
        requiredSubstrings: ['buildCompleteBackupZipArchive', 'parseBackupArchiveInput'],
      },
    ],
  },
  {
    id: 'IMP-011',
    title: 'Durable App Improvement Registry & GitHub-Overwrite Drift Verifier',
    category: 'ci-tooling',
    source: 'session',
    files: [
      'src/domain/improvementRegistry.ts',
      'scripts/verify-improvements.ts',
      'IMPROVEMENTS.md',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/domain/__tests__/improvementRegistry.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: [
          'IMPROVEMENTS_REGISTRY',
          'evaluateImprovementInvariants',
          'formatImprovementsMarkdown',
          'buildImprovementsRecoveryJson',
        ],
      },
      {
        filePath: 'scripts/verify-improvements.ts',
        requiredSubstrings: ['evaluateImprovementInvariants', 'IMPROVEMENTS_REGISTRY'],
      },
      {
        filePath: 'src/components/diagnostics/useDiagnosticsBindings.ts',
        requiredSubstrings: ['IMPROVEMENTS_REGISTRY'],
      },
      {
        filePath: 'src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx',
        requiredSubstrings: ['formatImprovementsMarkdown', 'buildImprovementsRecoveryJson'],
      },
    ],
  },
  {
    id: 'IMP-012',
    title: 'Startup Self-Healing, Lazy Firebase Auth Guard & Corrective Action Logging',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/utils/googleCalendarClient.ts',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['normalizeRufusLevel'],
      },
      {
        // The outbox's startup recovery log moved with the revision index (IMP-334 sync-outbox slice).
        filePath: 'src/hooks/workspaceStore/useSyncOutbox.ts',
        requiredSubstrings: ['Corrective action:'],
      },
      {
        // The startup's all-settled reads moved into the storage slice with IMP-294.
        filePath: 'src/hooks/workspaceStore/useStorageStatus.ts',
        requiredSubstrings: ['Promise.allSettled'],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['safeParseJson', 'Corrective action:'],
      },
      {
        filePath: 'src/utils/googleCalendarClient.ts',
        requiredSubstrings: ['initGoogleCalendarAuth', 'Corrective action:'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['Local Database Recovery Needed'],
      },
    ],
  },
  {
    id: 'IMP-013',
    title: 'Mobile Memory Hardening, Accessibility & Universal Pedigree Importer',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/domain/importers/universalPedigreeImporter.ts',
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/domain/importers/registry.ts',
      'src/domain/pedigreeCalculator.ts',
      'src/domain/dataHealthCheck.ts',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/importers/universalPedigreeImporter.ts',
        requiredSubstrings: ['UniversalPedigreeImporter', 'parseEvansHtmlEntry', 'MULTI_GEN_COLUMN_SPECS'],
      },
      {
        filePath: 'src/engine/codecs/archiveAndCsvUtils.ts',
        requiredSubstrings: ['decodeTextBytes', 'detectUnbommedUtf16', 'validateAndFormatYmd'],
      },
      {
        filePath: 'src/domain/importers/registry.ts',
        requiredSubstrings: ['UniversalPedigreeImporter'],
      },
      {
        filePath: 'src/domain/pedigreeCalculator.ts',
        requiredSubstrings: ['visitedPath: Set<string> = new Set()'],
      },
      {
        filePath: 'src/components/external-importer/ImportReviewSection.tsx',
        requiredSubstrings: ['role="progressbar"'],
      },
      {
        filePath: 'src/components/external-importer/ArchiveStagingSection.tsx',
        requiredSubstrings: ['effectiveParseError'],
      },
    ],
  },
  {
    id: 'IMP-014',
    title: 'Species Tattoo/Sex Conflict Guardrails, Override & Import Conflict Alerts',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/animalConflicts.ts',
      'src/domain/dataHealthCheck.ts',
      'src/components/AnimalEditorModal.tsx',
      'src/components/breeding/PairingLoggerSection.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/breeding/LitterOutcomeModal.tsx',
      'src/components/breeding/useBreedingBindings.tsx',
      'src/components/HerdScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/domain/__tests__/animalConflictsAndHealth.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/animalConflicts.ts',
        requiredSubstrings: [
          'findSameSexDuplicateTattooCollisions',
          'isOverrideConfirmationValid',
          'analyzeWorkspaceAnimalConflicts',
        ],
      },
      {
        filePath: 'src/domain/dataHealthCheck.ts',
        requiredSubstrings: ['duplicateTattooAnimalsCount', 'parentSexMismatchCount'],
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: ['findSameSexDuplicateTattooCollisions', 'isOverrideConfirmationValid'],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: ['isOverrideConfirmationValid', 'isLitterOverrideConfirmed'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['conflicts_first', 'setSortBy'],
      },
      {
        filePath: 'src/components/herd/AnimalProfileView.tsx',
        requiredSubstrings: ['duplicateTattooPeers'],
      },
      {
        filePath: 'src/components/herd/herdSelectors.ts',
        requiredSubstrings: ['conflicts_first', 'getConflictSortPriority'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'ignoreAnimalConflicts',
          'restoreAnimalConflictAlert',
          'importConflictAlert',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['store.importConflictAlert', 'locateConflictsInHerd'],
      },
    ],
  },
  {
    id: 'IMP-015',
    title: '5-Tier Device Capability Detection & Adaptive Memory Cautions',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/domain/deviceCapability.ts',
      'src/storage/deviceCapabilityDetector.ts',
      'src/components/DeviceCapabilityCard.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/App.tsx',
      'src/domain/__tests__/deviceCapability.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/deviceCapability.ts',
        requiredSubstrings: [
          'DEVICE_CAPABILITY_TIERS',
          'classifyDeviceCapability',
          'evaluateWorkloadForTier',
        ],
      },
      {
        filePath: 'src/storage/deviceCapabilityDetector.ts',
        requiredSubstrings: ['useDeviceCapability', 'readBrowserHardwareSignals'],
      },
      {
        filePath: 'src/components/DeviceCapabilityCard.tsx',
        requiredSubstrings: ['DeviceCapabilityCard', 'evaluateWorkloadForTier'],
      },
      {
        filePath: 'src/components/HomeSpeciesScreen.tsx',
        requiredSubstrings: ['DeviceCapabilityCard'],
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['DeviceCapabilityCard'],
      },
      {
        filePath: 'src/components/external-importer/ImportMappingSection.tsx',
        requiredSubstrings: ['evaluateWorkloadForTier'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['useDeviceCapability'],
      },
    ],
  },
  {
    id: 'IMP-016',
    title: 'Route-Level Code Splitting with Retry & Chunk Error Boundary',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/utils/lazyRoute.tsx',
      'src/App.tsx',
      'src/utils/__tests__/lazyRoute.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/utils/lazyRoute.tsx',
        requiredSubstrings: [
          'lazyNamedRoute',
          'loadWithSingleRetry',
          'RouteErrorBoundary',
          'RouteLoadingFallback',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['RouteErrorBoundary', 'RouteLoadingFallback'],
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['ROUTE_VIEWS: Record<WorkspaceRoute, RouteView>'],
      },
    ],
  },
  {
    id: 'IMP-017',
    title: 'On-Demand Full-Resolution Photo Hydration & Off-Thread `.ZIP`/Import Worker',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'src/storage/photoHydration.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/storage/archiveAndImport.worker.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/AnimalPhotoGallery.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/storage/__tests__/photoHydrationAndWorker.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/storage/photoHydration.ts',
        requiredSubstrings: [
          'BoundedPhotoDataCache',
          'stripPhotoDataUrlsFromSnapshot',
          'hydrateSnapshotWithPhotoDataUrls',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'lightweightPhotos',
          'loadAnimalPhotoDataUrl',
          'loadAnimalPhotoDataUrlsBatch',
        ],
      },
      {
        filePath: 'src/storage/archiveAndImport.worker.ts',
        requiredSubstrings: [
          'buildCompleteBackupZipArchive',
          'buildPhotosOnlyZipArchive',
          'parseBackupArchiveInput',
        ],
      },
      {
        filePath: 'src/storage/offThreadWorkerClient.ts',
        requiredSubstrings: [
          'buildCompleteBackupZipOffThread',
          'parseExternalImportOffThread',
          'buildImporterWorkerSnapshot',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['loadAnimalPhotoDataUrl', 'hydrateSnapshotForExport'],
      },
      {
        filePath: 'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
        requiredSubstrings: ['buildCompleteBackupZipToOpfsTmpOffThread'],
      },
      {
        filePath: 'src/components/AnimalPhotoGallery.tsx',
        requiredSubstrings: ['onLoadFullPhoto', 'activePhotoSrc'],
      },
      {
        filePath: 'src/components/external-importer/useExternalImporterBindings.tsx',
        requiredSubstrings: ['parseExternalImportOffThread', 'isParsingArchive'],
      },
      {
        filePath: 'src/hooks/workspaceStore/usePhotoCache.ts',
        requiredSubstrings: ['BoundedPhotoDataCache', 'loadAnimalPhotoDataUrlWith'],
      },
    ],
  },
];
