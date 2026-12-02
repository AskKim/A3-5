/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Part of the list of fixes, kept short enough to read in one sitting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Improvement registry entries IMP-052 … IMP-068 (17 entries).
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_04: ImprovementEntry[] = [
  {
    id: 'IMP-052',
    title: 'Post-Import Bootability, Bundle Hygiene, Atomic SQLite Migrations & Memory Hardening',
    category: 'stability-pwa',
    source: 'session',
    files: [
      '.env.example',
      '.github/workflows/build-android-apk.yml',
      'index.html',
      'vite.config.ts',
      'src/main.tsx',
      'src/App.tsx',
      'src/engine/binaryEncoding.ts',
      'src/domain/deviceCapability.ts',
      'src/domain/syncAndExports.ts',
      'src/storage/storageProbes.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/utils/webFileActions.ts',
      'src/utils/useAccessibleDialog.ts',
      'src/components/AnimalPhotoGallery.tsx',
      'src/components/CrashErrorBoundary.tsx',
      'src/components/DevelopmentErrorBoundary.tsx',
      'src/storage/__tests__/postImportHardening.test.ts',
    ],
    invariants: [
      {
        filePath: '.env.example',
        requiredSubstrings: ['# No required environment variables.'],
      },
      {
        filePath: '.github/workflows/build-android-apk.yml',
        requiredSubstrings: ['NODE_ENV: production'],
      },
      {
        filePath: 'index.html',
        requiredSubstrings: ['plus-jakarta-sans-latin.woff2'],
        forbiddenSubstrings: ['fonts.googleapis.com', 'fonts.gstatic.com'],
      },
      {
        filePath: 'public/preflight/boot-guard.js',
        requiredSubstrings: ['indexedDbAvailable'],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['codeSplitting', 'vendor-react', 'vendor-icons', 'vendor-sql'],
      },
      {
        filePath: 'src/engine/binaryEncoding.ts',
        requiredSubstrings: [
          'utf8StringToBytes',
          'bytesToUtf8String',
          'bytesToBase64Pure',
          'base64ToBytesPure',
          'dataUrlToBinary',
          'binaryToDataUrl',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'PRAGMA table_info(',
          'BEGIN TRANSACTION;',
          'ROLLBACK;',
          'this.loadSnapshotUnlocked({ lightweightPhotos: true })',
        ],
      },
      {
        filePath: 'src/storage/storageProbes.ts',
        requiredSubstrings: ['registerIndexedDbOpfsDumper', 'triggerIndexedDbOpfsDump'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: ['shouldBypassOpfsForIosGesture'],
      },
      {
        filePath: 'src/utils/useAccessibleDialog.ts',
        requiredSubstrings: ['getOpenDialogCount', 'subscribeOpenDialogCount'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'subscribeOpenDialogCount',
          '__PEDIGREE_MARK_BOOT_STABLE__',
          'routeKey="calendar-sync-confirm"',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'ensureMaxRevIndexInitialized',
        ],
      },
      {
        // The route-scoped outbox hydration moved into the shell-effects slice (IMP-324).
        filePath: 'src/hooks/workspaceStore/useWorkspaceShellEffects.ts',
        requiredSubstrings: ['usesSyncOperationsRoute'],
        rationale:
          'The outbox is hydrated only on the routes that render it; the guard follows the predicate into the slice so the scope cannot be lost.',
      },
      {
        // The pre-restore inspection moved with its import path into the backup file slice (IMP-293).
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: ["import('../../domain/archiveInspector')"],
      },
      {
        filePath: 'src/components/AnimalPhotoGallery.tsx',
        requiredSubstrings: ['hydratedUrlsRef', 'inFlightPhotoIdsRef'],
      },
    ],
  },
  {
    id: 'IMP-053',
    title: 'v0.1.0-alpha.2 Release Readiness: Targeted Strict TS, Cold-Start Splits, Worker Freeze Trim, Unified PWA+APK Release CI & Prompt Governance',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'tsconfig.json',
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/storage/offThreadWorkerClient.ts',
      '.github/workflows/release.yml',
      'public/version.json',
      'fastlane/metadata/android/en-US/changelogs/1.txt',
      'docs/HOW_TO_CREATE_A_RELEASE.md',
      '.github/WORKFLOWS_GUIDE.md',
      'README.md',
      'prompts/master_system_prompt.md',
      'prompts/start_new_backlog_prompt.md',
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/fix_error_log_prompt.md',
      'src/domain/__tests__/releaseReadiness.test.ts',
    ],
    invariants: [
      {
        filePath: 'tsconfig.json',
        requiredSubstrings: [
          '"noImplicitAny": true',
          '"strictFunctionTypes": true',
          '"useUnknownInCatchVariables": true',
          '"noFallthroughCasesInSwitch": true',
        ],
      },
      {
        filePath: 'src/engine/codecs/archiveAndCsvUtils.ts',
        requiredSubstrings: ['Date.UTC(1899, 11, 30 + serial)'],
      },
      {
        // The conflict resolver stays a cold dynamic import; the platform import path now lives in
        // the backup file slice (IMP-293).
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: ["import('../../domain/importers/conflictResolver')"],
      },
      {
        // The ledger and CRM modules moved into the collection slice with IMP-282.
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: [
          "import('../../domain/economicsLedger')",
          "import('../../domain/clientCrm')",
        ],
        rationale:
          'The ledger and CRM modules must stay dynamic imports wherever their caller lives, or the cold-start split this entry protects is lost.',
      },
      {
        // The P2P protocol moved into the sync slice with IMP-282.
        filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
        requiredSubstrings: ["import('../../domain/p2pSyncProtocol')"],
        rationale:
          'The P2P protocol module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
      },
      {
        // Feed inventory moved into the show/feed slice with IMP-282.
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ["import('../../domain/feedInventory')"],
        rationale:
          'The feed inventory module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
      },
      {
        // The scheduler moved into the task slice with IMP-276; it must stay a dynamic import there.
        filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
        requiredSubstrings: ["import('../../domain/scheduler')"],
        rationale:
          'The scheduler module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
      },
      {
        // `bench` moved into the care-log slice with IMP-274; it must stay a dynamic import there.
        filePath: 'src/hooks/workspaceStore/useCareLogActions.ts',
        requiredSubstrings: ["import('../../domain/bench')"],
        rationale:
          'The bench module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
      },
      {
        filePath: 'src/storage/offThreadWorkerClient.ts',
        requiredSubstrings: [
          'terminateIdleArchiveWorker',
          'archive-worker-freeze-trim',
          'registerFreezeLifecycleListener',
        ],
      },
      {
        filePath: '.github/workflows/release.yml',
        requiredSubstrings: [
          'Verify cross-file version alignment',
          'release-android-apk:',
          'publish-github-release:',
          'release-pwa-dist',
        ],
      },
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: [
          'Plan Lifecycle (Delete on Wrap-Up)',
          'Mandatory Improvement Logging (`IMPROVEMENTS.md` & `src/domain/improvementRegistry.ts`)',
        ],
      },
    ],
  },
  {
    id: 'IMP-054',
    title: 'Zero-Server Breeder Showcase & For-Sale Catalog Exporter',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/inputSanitization.ts',
      'src/domain/breederShowcase.ts',
      'src/domain/exporters/registry.ts',
      'src/domain/syncAndExports.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/components/AnimalEditorModal.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/domain/__tests__/breederShowcase.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'isAnimalAvailableForSale',
          'forSale?: boolean',
          'breederEmail?: string',
        ],
      },
      {
        filePath: 'src/domain/inputSanitization.ts',
        requiredSubstrings: ['sanitizeSafeExternalHttpUrl'],
      },
      {
        filePath: 'src/domain/breederShowcase.ts',
        requiredSubstrings: [
          'buildBreederShowcaseResult',
          'generateBreederShowcaseHtml',
          'buildBreederShowcaseFileName',
        ],
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ['breeder-showcase-html', 'buildBreederShowcaseResult'],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['breederEmail', 'askingPriceCents'],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['SQLITE_SCHEMA_VERSION', 'for_sale', 'asking_price_cents'],
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: ['askingPriceInput', 'saleNotes'],
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['breederEmail', 'showcaseTagline'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['For-Sale Catalog', 'generateBreederShowcaseHtml'],
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['breeder-showcase-html'],
      },
    ],
  },
  {
    id: 'IMP-055',
    title: 'Health Reference Wiki Links, Local Veterinary PDF Folder Pointer & External Backup Reminders',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/healthReference.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/vetDocsFolder.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/HealthReferencePanel.tsx',
      'src/App.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/domain/__tests__/healthReference.test.ts',
      'src/storage/__tests__/vetDocsFolder.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/healthReference.ts',
        requiredSubstrings: [
          'HEALTH_WIKI_REFERENCES',
          'getHealthWikiLinksForSpecies',
          'evaluateVetDocsBackupReminder',
          'filterAndSortVetPdfEntries',
          'normalizeVetDocsFolderMeta',
        ],
      },
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: [
          'saveNamedDirectoryHandleToIdb',
          'loadNamedDirectoryHandleFromIdb',
          'deleteNamedDirectoryHandleFromIdb',
          'queryDirectoryHandleReadPermission',
        ],
      },
      {
        filePath: 'src/storage/vetDocsFolder.ts',
        requiredSubstrings: [
          'VET_DOCS_HANDLE_KEY',
          'VET_DOCS_META_LS_KEY',
          'connectVetDocsFolder',
          'scanVetDocsDirectory',
          'markVetDocsBackedUpNow',
          'clearAllVetDocsFolderState',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['clearAllVetDocsFolderState'],
      },
      {
        filePath: 'src/components/HealthReferencePanel.tsx',
        requiredSubstrings: [
          'HealthReferencePanel',
          'HealthReferenceModal',
          'platformBridge.openExternalUrl',
          'URL.revokeObjectURL',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'HealthReferenceModal',
          'vetDocsReminder.showBanner',
        ],
      },
      {
        filePath: 'src/components/settingsScreenStoreProps.ts',
        requiredSubstrings: ['onOpenHealthReference'],
        rationale:
          'Settings lost its own launcher attribute when the props moved into a builder (IMP-393); without this pin the health library could quietly stop being offered from Settings while every species screen still compiles.',
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['onOpenHealthReference'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['onOpenHealthReference'],
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['onOpenHealthReference'],
      },
    ],
  },
  {
    id: 'IMP-056',
    title: 'Restricted Health Wiki Article Sources Blocklist (House Rabbit Society & Custom Rules)',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/healthReference.ts',
      'src/storage/vetDocsFolder.ts',
      'src/components/HealthReferencePanel.tsx',
      'src/domain/__tests__/healthReference.test.ts',
      'src/storage/__tests__/vetDocsFolder.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/healthReference.ts',
        requiredSubstrings: [
          'DEFAULT_RESTRICTED_WIKI_SOURCES',
          'restricted-house-rabbit-society',
          'findMatchingRestrictedWikiSource',
          'filterAllowedHealthWikiReferences',
          'normalizeRestrictedWikiSources',
        ],
        forbiddenSubstrings: ['wiki-rabbit-hrs'],
      },
      {
        filePath: 'src/storage/vetDocsFolder.ts',
        requiredSubstrings: [
          'RESTRICTED_WIKI_SOURCES_LS_KEY',
          'readRestrictedWikiSources',
          'addCustomRestrictedWikiSource',
          'removeCustomRestrictedWikiSource',
        ],
      },
      {
        filePath: 'src/components/HealthReferencePanel.tsx',
        requiredSubstrings: [
          'Restricted Wiki Sources',
          'findMatchingRestrictedWikiSource',
          'handleAddRestrictedSource',
        ],
      },
    ],
  },
  {
    id: 'IMP-057',
    title: 'Preferred Wiki Sources, English USA (en-US) App Locale & Multi-Language Wiki Filter',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'index.html',
      'vite.config.ts',
      'src/domain/healthReference.ts',
      'src/storage/vetDocsFolder.ts',
      'src/components/HealthReferencePanel.tsx',
      'src/domain/__tests__/healthReference.test.ts',
      'src/storage/__tests__/vetDocsFolder.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          "APP_LOCALE = 'en-US'",
          'APP_LOCALE_METADATA',
          'normalizeBcp47LanguageTag',
          'extractBaseLanguageCode',
        ],
      },
      {
        filePath: 'index.html',
        requiredSubstrings: ['<html lang="en-US">'],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["lang: 'en-US'"],
      },
      {
        filePath: 'src/domain/healthReference.ts',
        requiredSubstrings: [
          'DEFAULT_PREFERRED_WIKI_SOURCES',
          'DEFAULT_ALLOWED_WIKI_LANGUAGES',
          'doesWikiLanguageMatchAllowed',
          'normalizeAllowedWikiLanguages',
          'findMatchingPreferredWikiSource',
          'sortHealthWikiReferencesWithPreferred',
        ],
      },
      {
        filePath: 'src/storage/vetDocsFolder.ts',
        requiredSubstrings: [
          'PREFERRED_WIKI_SOURCES_LS_KEY',
          'ALLOWED_WIKI_LANGUAGES_LS_KEY',
          'readPreferredWikiSources',
          'readAllowedWikiLanguages',
          'setAllowedWikiLanguages',
        ],
      },
      {
        filePath: 'src/components/HealthReferencePanel.tsx',
        requiredSubstrings: [
          'Preferred Wiki Sources',
          'findMatchingPreferredWikiSource',
          'handleAddPreferredSource',
          'APP_LOCALE',
        ],
      },
    ],
  },
  {
    id: 'IMP-058',
    title: 'Breeding Calendar Moon/Holiday/Weather Overlays, Mileage & Tax Report Log & Personal Barn Journal',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/breedingCalendar.ts',
      'src/domain/mileageTaxLog.ts',
      'src/domain/journal.ts',
      'src/storage/weatherForecast.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/BreedingCalendarPanel.tsx',
      'src/components/MileageTaxPanel.tsx',
      'src/components/JournalScreen.tsx',
      'src/components/BreedingScreen.tsx',
      'src/components/EconomicsLedgerScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/breedingCalendar.test.ts',
      'src/domain/__tests__/mileageTaxLog.test.ts',
      'src/domain/__tests__/journal.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/breedingCalendar.ts',
        requiredSubstrings: [
          'computeMoonPhaseForDateIso',
          'getHolidaysForYear',
          'buildBreedingCalendarMonth',
          'formatTemperatureForUnit',
        ],
      },
      {
        filePath: 'src/storage/weatherForecast.ts',
        requiredSubstrings: [
          'searchWeatherLocations',
          'fetchWeeklyWeatherForecast',
          'clearWeatherForecastCache',
        ],
      },
      {
        filePath: 'src/domain/mileageTaxLog.ts',
        requiredSubstrings: [
          'computeMileageLogDeductionCents',
          'evaluateAnnualMileageTaxSummary',
          'exportMileageTaxCsv',
          'generateAnnualMileageTaxHtml',
        ],
      },
      {
        filePath: 'src/domain/journal.ts',
        requiredSubstrings: [
          'normalizeJournalEntry',
          'filterAndSearchJournalEntries',
          'groupJournalEntriesByMonthAndDate',
          'exportJournalMarkdown',
          'generateJournalHtml',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'SQLITE_SCHEMA_VERSION',
          'mileage_logs',
          'journal_entries',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['saveMileageLog', 'deleteMileageLog', 'saveJournalEntry', 'deleteJournalEntry'],
      },
      {
        filePath: 'src/components/routes/journal.tsx',
        requiredSubstrings: ['JournalScreen', 'id: \'journal\''],
      },
    ],
  },
  {
    id: 'IMP-059',
    title: "The Judge's Notebook (Dedicated Show Judge Module)",
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/judgeNotebook.ts',
      'src/storage/storageAdapter.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/inputSanitization.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/backupArchive.ts',
      'src/domain/backupStatus.ts',
      'src/domain/backupVault.ts',
      'src/domain/sampleData.ts',
      'src/domain/speciesMigration.ts',
      'src/domain/dataHealthCheck.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/JudgeNotebookScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/judgeNotebook.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'enableJudgeNotebook?: boolean',
          'JudgeClubContact',
          'JudgeAssignment',
          'JudgeExpense',
        ],
      },
      {
        filePath: 'src/domain/judgeNotebook.ts',
        requiredSubstrings: [
          'detectJudgeDateConflicts',
          'evaluateJudgeAssignmentFinancials',
          'summarizeJudgeNotebook',
          'exportJudgeAssignmentsCsv',
          'generateJudgeContractHtml',
          'generateJudgeSummaryReportHtml',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'SQLITE_SCHEMA_VERSION = 10',
          'judge_clubs',
          'judge_assignments',
          'judge_expenses',
        ],
      },
      {
        filePath: 'src/storage/sqliteSnapshotReaders.ts',
        requiredSubstrings: ['enableJudgeNotebook'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'saveJudgeClub',
          'deleteJudgeClub',
          'saveJudgeAssignment',
          'deleteJudgeAssignment',
          'saveJudgeExpense',
          'deleteJudgeExpense',
        ],
      },
      {
        filePath: 'src/components/JudgeNotebookScreen.tsx',
        requiredSubstrings: [
          'JudgeNotebookScreen',
          'detectJudgeDateConflicts',
          'generateJudgeContractHtml',
          'PrintPreviewModal',
        ],
      },
      {
        filePath: 'src/components/routes/judge.tsx',
        requiredSubstrings: ['JudgeNotebookScreen', 'id: \'judge\''],
      },
    ],
  },
  {
    id: 'IMP-060',
    title: 'Optional Cloud App-Folder Sync (Google Drive AppFolder / OneDrive AppRoot) & 403/507 Quota Circuit Breaker',
    category: 'diagnostics-sync',
    source: 'session',
    files: [
      'src/domain/cloudAppFolderSync.ts',
      'src/storage/cloudAppFolderSync.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/CloudAppFolderSyncPanel.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/cloudAppFolderSync.test.ts',
      'src/storage/__tests__/cloudAppFolderSync.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/cloudAppFolderSync.ts',
        requiredSubstrings: [
          'planIncrementalCloudDeltaChunks',
          'classifyCloudHttpResponse',
          'tripCloudQuotaCircuitBreaker',
          'selectRollingCloudBackupsToPrune',
          'shouldRunAutomatedCloudSync',
        ],
      },
      {
        filePath: 'src/storage/cloudAppFolderSync.ts',
        requiredSubstrings: [
          'memoryTokensByProvider',
          'createGoogleDriveAppFolderTransport',
          'createOneDriveAppRootTransport',
          'runCloudAppFolderSync',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'executeCloudAppFolderSync',
          'scheduleBackgroundCloudSync',
          'resetAndRetryCloudSync',
          'dismissCloudCircuitBreakerWarning',
        ],
      },
      {
        filePath: 'src/components/CloudAppFolderSyncPanel.tsx',
        requiredSubstrings: [
          'CloudAppFolderSyncPanel',
          'Reset Circuit Breaker',
          'Sync Cloud App-Folder Now',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'store.cloudSyncState.circuitBreaker.tripped',
          'store.dismissCloudCircuitBreakerWarning',
        ],
      },
      {
        filePath: 'src/components/routes/importExport.tsx',
        requiredSubstrings: ['cloudSyncState={store.cloudSyncState}'],
      },
    ],
  },
  {
    id: 'IMP-061',
    title: 'Developer Console Tabbed Reorganization, Collapsible Subunits & OPFS/Runtime Telemetry',
    category: 'diagnostics-sync',
    source: 'session',
    files: [
      'src/domain/developmentGuardrails.ts',
      'src/domain/__tests__/developmentGuardrails.test.ts',
      'src/storage/storageProbes.ts',
      'src/storage/opfsTempStream.ts',
      'src/storage/opfsStorage.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/DevelopmentScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/developmentGuardrails.ts',
        requiredSubstrings: [
          'DEVELOPER_CONSOLE_TABS',
          'DEVELOPER_CONSOLE_SUBUNIT_IDS',
          'createDefaultSubunitOpenMap',
          'normalizeDeveloperConsoleTab',
          'computeSnapshotCollectionFootprint',
        ],
      },
      {
        filePath: 'src/storage/storageProbes.ts',
        requiredSubstrings: ['getTrackedActiveResourceCounts'],
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: [
          'inspectOpfsNamespaces',
          'getActiveOpfsHandleCount',
          'getActiveTempFiles',
        ],
      },
      {
        filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
        requiredSubstrings: ['visibleSections', 'collapsible'],
      },
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: [
          'DEVELOPER_CONSOLE_TABS',
          'DEVELOPER_CONSOLE_SUBUNIT_IDS',
          'createDefaultSubunitOpenMap',
          'Open All Sections',
          'inspectOpfsNamespaces',
          'computeSnapshotCollectionFootprint',
          'detectCurrentBrowserCompatibility',
          'getTrackedActiveResourceCounts',
        ],
      },
      {
        filePath: 'src/components/routes/importExport.tsx',
        requiredSubstrings: [
          'syncOperations={store.syncOperations}',
          'backupSyncStatus={store.backupSyncStatus}',
        ],
      },
    ],
  },
  {
    id: 'IMP-062',
    title: 'Alpha-to-Release Optimization: CI & Android APK Hardening, IndexedDB Quota Recovery, Print Stage XSS Sanitization & Sub-500kB Bundle Splits',
    category: 'stability-pwa',
    source: 'session',
    files: [
      '.env.example',
      '.github/workflows/build-android-apk.yml',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt',
      'src/storage/webSqliteAdapter.ts',
      'src/components/PrintPreviewModal.tsx',
      'src/domain/backupVault.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'vite.config.ts',
      'src/utils/__tests__/printPreviewHelpers.test.ts',
      'src/domain/__tests__/releaseReadiness.test.ts',
    ],
    invariants: [
      {
        filePath: '.github/workflows/build-android-apk.yml',
        requiredSubstrings: [
          'Install PWA dependencies & run verification suite',
          'Build production PWA bundle (root path)',
          'NODE_ENV: production',
        ],
      },
      {
        filePath:
          'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt',
        requiredSubstrings: ['resolvedPath == "status.json"'],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['executeIdbWriteWithQuotaRecovery', 'purgeOpfsTmp'],
      },
      {
        filePath: 'src/features/document-export/printStagePresenters.ts',
        requiredSubstrings: ['sanitizePrintStageHtml'],
      },
      {
        filePath: 'src/domain/backupVault.ts',
        requiredSubstrings: ["from '@engine/binaryEncoding'"],
      },
      {
        filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
        requiredSubstrings: ['loadImprovementRegistryModule', "import('../domain/improvementRegistry')"],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: [
          'storage-sqlite',
          'domain-backups',
          'improvement-registry',
          'includeDependenciesRecursively: false',
        ],
      },
    ],
  },
  {
    id: 'IMP-063',
    title: 'Mobile Chrome Dev Preview Boot Memory Guard: Inline Sourcemap Stripping, Direct Lucide Icon ESM & Lazy Error-Boundary Export',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'vite.config.ts',
      'src/components/CrashErrorBoundary.tsx',
      'src/components/DevelopmentErrorBoundary.tsx',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: [
          'devInlineSourcemapStripPlugin',
          'devLucideDirectImportPlugin',
          "exclude: ['lucide-react']",
        ],
      },
      {
        filePath: 'src/components/CrashErrorBoundary.tsx',
        requiredSubstrings: ["import('../domain/syncAndExports')"],
        forbiddenSubstrings: ["from '../domain/syncAndExports'"],
      },
      {
        filePath: 'src/components/DevelopmentErrorBoundary.tsx',
        requiredSubstrings: ["import('../domain/syncAndExports')"],
        forbiddenSubstrings: ["from '../domain/syncAndExports'"],
      },
    ],
  },
  {
    id: 'IMP-064',
    title: 'GitHub Pages Deployment, Subpath Routing & Search Engine Optimization (SEO)',
    category: 'ci-tooling',
    source: 'session',
    files: [
      'index.html',
      'public/robots.txt',
      'public/sitemap.xml',
      'public/404.html',
      '.github/workflows/deploy-pages.yml',
      'README.md',
      'package.json',
    ],
    invariants: [
      {
        filePath: 'index.html',
        requiredSubstrings: [
          '%SITE_URL%',
          'application/ld+json',
          'og:image',
          'twitter:card',
          'rel="canonical"',
        ],
      },
      {
        filePath: 'public/robots.txt',
        requiredSubstrings: ['User-agent: *', 'Sitemap: %SITE_URL%sitemap.xml'],
      },
      {
        filePath: 'public/sitemap.xml',
        requiredSubstrings: ['<loc>%SITE_URL%</loc>'],
      },
      {
        filePath: 'public/404.html',
        requiredSubstrings: ['The Free Pedigree Project - GitHub Pages SPA Fallback'],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['workflow_dispatch', 'dist/robots.txt', 'dist/sitemap.xml'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"homepage": "https://askkim.github.io/Pedigree/"'],
      },
    ],
  },
  {
    id: 'IMP-065',
    title: 'Boot Stability & Stale-Chunk Recovery: 504 Outdated-Dep Auto-Reload, Pre-Boot Error Separation & Safe EOF Sourcemap Stripping',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    files: [
      'vite.config.ts',
      'index.html',
      'public/preflight/boot-guard.js',
      'src/main.tsx',
      'src/utils/lazyRoute.tsx',
      'src/utils/__tests__/lazyRoute.test.ts',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['export function stripDevSourceMapTrailer', 'hasEncoding'],
      },
      {
        filePath: 'public/preflight/boot-guard.js',
        requiredSubstrings: [
          'PREBOOT_RELOAD_KEY',
          'attemptOneShotPreBootReload',
          'handlePreBootTransientFetchFailure',
        ],
      },
      {
        filePath: 'src/main.tsx',
        requiredSubstrings: ['hadActiveController', 'pedigree_dev_sw_cleanup_reload_ts'],
      },
      {
        filePath: 'src/utils/lazyRoute.tsx',
        requiredSubstrings: ['isRecoverableChunkError', 'attemptOneTimeChunkReload'],
      },
    ],
  },
  {
    id: 'IMP-066',
    title:
      'Alpha 3 Modular Core Primitives, Multi-Platform Storage Bridges, Decoupled @features/* Modules & Parameterized Android Wrapper',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    files: [
      'src/engine/primitives/index.ts',
      'src/engine/primitives/sanitization.ts',
      'src/engine/primitives/crypto.ts',
      'src/engine/bridge/platformBridge.ts',
      'src/engine/bridge/desktopBridgeAdapter.ts',
      'src/engine/storage/resilientStorageAdapter.ts',
      'src/engine/storage/nativeBridgeStorageAdapter.ts',
      'src/features/csv-exporter/csvExporter.ts',
      'src/features/backup-vault/portableVault.ts',
      'src/features/document-export/htmlPrintPackage.ts',
      'src/features/ics-calendar/icsBuilder.ts',
      'src/features/ocr-parser/ocrTextPipeline.ts',
      'src/app/ModuleHider.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/hooks/useWorkspaceStore.ts',
      'android-wrapper/app/build.gradle.kts',
      'android-wrapper/settings.gradle.kts',
      'ios-wrapper/BRIDGE_CONTRACT.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/primitives/sanitization.ts',
        requiredSubstrings: ['isSafeObjectKey', 'sanitizeCsvFormulaCell', 'escapeSafeHtml'],
      },
      {
        filePath: 'src/engine/primitives/crypto.ts',
        requiredSubstrings: ['fnv1a64Hex', 'sha256HexPure', 'wrapGenericEncryptedZip'],
      },
      {
        filePath: 'src/engine/bridge/desktopBridgeAdapter.ts',
        requiredSubstrings: ['detectDesktopShellType', 'createDesktopBridgeDelegates'],
      },
      {
        filePath: 'src/engine/bridge/platformBridge.ts',
        requiredSubstrings: [
          'DEFAULT_IOS_STORAGE_REPLY_GLOBAL',
          'handleStorageBridgeResponse',
          'openExternalUrl',
        ],
      },
      {
        filePath: 'src/engine/storage/nativeBridgeStorageAdapter.ts',
        requiredSubstrings: ['return caps.hasNativeBridge;', 'Native storage bridge is not configured'],
      },
      {
        filePath: 'src/engine/storage/resilientStorageAdapter.ts',
        requiredSubstrings: ['if (caps.requiresIosStorageBridge)', 'fnv1a64Hex'],
      },
      {
        filePath: 'src/features/csv-exporter/csvExporter.ts',
        requiredSubstrings: ['exportRecordsToCsv', 'createCsvExporterFeatureModule'],
      },
      {
        filePath: 'src/features/backup-vault/portableVault.ts',
        requiredSubstrings: ['exportPortableVault', 'restorePortableVault', 'createBackupVaultFeatureModule'],
      },
      {
        filePath: 'src/features/document-export/htmlPrintPackage.ts',
        requiredSubstrings: ['buildPrintableHtmlDocument', 'dispatchPrintPackage', 'createDocumentExportFeatureModule'],
      },
      {
        filePath: 'src/features/ics-calendar/icsBuilder.ts',
        requiredSubstrings: ['buildGenericIcsCalendar', 'createIcsCalendarFeatureModule'],
      },
      {
        filePath: 'src/features/ocr-parser/ocrTextPipeline.ts',
        requiredSubstrings: ['groupWordBoxesIntoLines', 'extractStructuredFieldsFromOcr', 'createOcrParserFeatureModule'],
      },
      {
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ['evans-export', 'backup-vault'],
        forbiddenSubstrings: ['fflate', 'sql.js'],
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: [
          'exportAnimalCsvFromStorage',
          'exportPedigreePortableVault',
          'printPedigreeDocument',
          'buildPedigreeTasksIcsFeed',
          'extractPedigreeOcrSummary',
        ],
      },
      {
        filePath: 'android-wrapper/app/build.gradle.kts',
        requiredSubstrings: [
          'minSdk = 26',
          'pedigree.wrapper.appName',
          'pedigree.wrapper.debugPrefsName',
          'pedigree.wrapper.diagnosticsClipLabel',
          'pedigree.wrapper.defaultExportFilename',
        ],
      },
      {
        filePath: 'ios-wrapper/BRIDGE_CONTRACT.md',
        requiredSubstrings: ['NATIVE_STORAGE_OP', '__platformBridgeStorageReceive', '.applicationSupportDirectory'],
      },
    ],
  },
  {
    id: 'IMP-067',
    title: 'Modularity Baseline: Boot-Entry Lock, 100% Extraction Inventory & Pure Shared Primitives Decoupling',
    category: 'stability-pwa',
    source: 'session',
    release: 'alpha-3',
    files: [
      'EXTRACTION_INVENTORY.md',
      'ROADMAP.md',
      'src/domain/improvementRegistry.ts',
      'src/engine/primitives/index.ts',
      'src/engine/primitives/crypto.ts',
      'src/engine/primitives/sanitization.ts',
      'src/engine/primitives/themeColor.ts',
      'src/engine/primitives/qrCodec.ts',
      'src/engine/primitives/genericSync.ts',
      'src/engine/primitives/genericRegistries.ts',
      'src/engine/primitives/deviceCapabilityProfile.ts',
      'src/engine/primitives/pdfDocumentExtractor.ts',
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/domain/importers/pdfScanExtractor.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/utils/es2018Shims.ts',
      'src/utils/useVirtualWindow.ts',
      'src/utils/lazyRoute.tsx',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
    ],
    invariants: [
      {
        filePath: 'EXTRACTION_INVENTORY.md',
        requiredSubstrings: [
          'temporary root plan',
          'extractable-engine',
          'extractable-feature',
          'extractable-ui-util',
          'pedigree-domain',
        ],
      },
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: ['export const BOOT_ENTRY_LOCK_CHECKSUMS', 'src/main.tsx', 'src/App.tsx', 'index.html'],
      },
      {
        filePath: 'src/engine/primitives/index.ts',
        requiredSubstrings: [
          './themeColor',
          './qrCodec',
          './genericSync',
          './genericRegistries',
          './deviceCapabilityProfile',
          './pdfDocumentExtractor',
        ],
      },
      {
        filePath: 'src/engine/codecs/archiveAndCsvUtils.ts',
        requiredSubstrings: ['@engine/primitives/sanitization', '@engine/primitives/genericRegistries'],
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: [
          'wrapPedigreeEncryptedZip',
          'PEDIGREE_P2P_WIRE_CONFIG',
          'buildPedigreeRecordDeepLink',
          'getPedigreeHeavyZipGate',
        ],
      },
      {
        filePath: 'src/utils/es2018Shims.ts',
        requiredSubstrings: ['__coreEs2018Shim'],
        forbiddenSubstrings: ['__pedigreeEs2018Shim'],
      },
      {
        filePath: 'src/utils/lazyRoute.tsx',
        requiredSubstrings: ['configureLazyRouteDefaults', 'ChunkReloadOptions'],
        forbiddenSubstrings: ['Back to All Species'],
      },
    ],
  },
  {
    id: 'IMP-068',
    title: 'AI Studio GitHub Import Fast-Boot, Compact Initial Output & Cold-Start Optimizations',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    files: [
      'AGENTS.md',
      '.npmrc',
      'vite.config.ts',
      'src/domain/__tests__/releaseReadiness.test.ts',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'prompts/master_system_prompt.md',
          'AI Studio GitHub Import Fast-Boot & Compact Output',
          'Minimal Initial Screen Output',
          'Ready: The Free Pedigree Project (port 3000).',
        ],
      },
      {
        filePath: '.npmrc',
        requiredSubstrings: ['legacy-peer-deps=true', 'audit=false', 'fund=false'],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['reportCompressedSize: false'],
        forbiddenSubstrings: ["'tesseract.js',"],
      },
    ],
  },
];
