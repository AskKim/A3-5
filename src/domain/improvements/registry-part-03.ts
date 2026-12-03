/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Part of the list of fixes, continuing from the file before it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Improvement registry entries IMP-035 … IMP-051 (17 entries).
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_03: ImprovementEntry[] = [
  {
    id: 'IMP-035',
    title: 'Batch Cage Card, Compact Mini-Sheet & Pedigree Printing from Herd Multi-Select',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/batchPrint.ts',
      'src/domain/__tests__/batchPrint.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/HerdScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/batchPrint.ts',
        requiredSubstrings: [
          'BATCH_PRINT_LAYOUTS',
          'generateBatchPrintHtml',
          'resolveBatchPrintAnimals',
          'computeBatchPrintPageCount',
          'buildBatchPrintFileName',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['loadAnimalPhotoDataUrlsBatch'],
      },
      {
        filePath: 'src/components/print-preview/BatchPrintPanel.tsx',
        requiredSubstrings: [
          'batchPrintOptions',
          'onChangeBatchPrintOptions',
          'BATCH_PRINT_LAYOUTS',
        ],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['openBatchPrintPreview', 'resolveBatchPrintAnimals'],
      },
      {
        filePath: 'src/components/herd/HerdBulkActionBar.tsx',
        requiredSubstrings: ['Batch Print (', 'openBatchPrintPreview'],
      },
      {
        filePath: 'src/components/herd/HerdBatchPrintPreview.tsx',
        requiredSubstrings: ['generateBatchPrintHtml'],
      },
    ],
  },
  {
    id: 'IMP-036',
    title: 'QR-Coded Cage Cards & Visual Hutch-Row / Facility Pen Board',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/qrCode.ts',
      'src/domain/facilityBoard.ts',
      'src/domain/models.ts',
      'src/domain/batchPrint.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/__tests__/qrCode.test.ts',
      'src/domain/__tests__/facilityBoard.test.ts',
      'src/domain/__tests__/batchPrint.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/FacilityPenBoard.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/qrCode.ts',
        requiredSubstrings: [
          'encodeQrMatrix',
          'renderQrSvg',
          'buildAnimalProfileDeepLink',
          'buildCageBoardDeepLink',
          'parseAppDeepLinkParams',
        ],
      },
      {
        filePath: 'src/domain/facilityBoard.ts',
        requiredSubstrings: [
          'buildFacilityBoardModel',
          'evaluateCageMaintenanceStatus',
          'evaluateCageFeedStatus',
          'buildCageMaintenanceTaskDraft',
          'matchesFacilityBoardFilter',
        ],
      },
      {
        filePath: 'src/domain/batchPrint.ts',
        requiredSubstrings: ['includeQrCodes', 'supportsQrCode', 'buildAnimalProfileDeepLink'],
      },
      {
        filePath: 'src/domain/syncAndExports/thermalCageCard.ts',
        requiredSubstrings: ['ThermalCageCardOptions', 'buildAnimalProfileDeepLink', 'renderQrSvg'],
      },
      {
        filePath: 'src/storage/webSqliteSchema.ts',
        requiredSubstrings: [
          'feed_lot_name',
          'maintenance_interval_days',
          'last_maintenance_date_iso',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
        requiredSubstrings: ['parseAppDeepLinkParams', 'highlightedCageId', 'setHighlightedCageId'],
      },
      {
        filePath: 'src/components/FacilityPenBoard.tsx',
        requiredSubstrings: [
          'FacilityPenBoard',
          'buildCageMaintenanceTaskDraft',
          'onPrintCageCardsForAnimals',
        ],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: [
          'FacilityPenBoard',
          'facilityBoardModel',
          'handlePrintCageCardsForAnimals',
          'highlightedCageId',
        ],
      },
    ],
  },
  {
    id: 'IMP-037',
    title: 'Side-by-Side Multi-Candidate Pairing Comparison Matrix (Breeding Lab)',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/pairingMatrix.ts',
      'src/domain/__tests__/pairingMatrix.test.ts',
      'src/components/PairingComparisonMatrix.tsx',
      'src/components/breeding/PairingLoggerSection.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/breeding/LitterOutcomeModal.tsx',
      'src/components/breeding/useBreedingBindings.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/pairingMatrix.ts',
        requiredSubstrings: [
          'buildPairingComparisonMatrix',
          'selectDefaultMatrixCandidateIds',
          'createSpeciesCoiEvaluator',
          'analyzePairingCarrierRisksFromAnalyses',
          'simulatePairingGenetics',
        ],
      },
      {
        filePath: 'src/components/PairingComparisonMatrix.tsx',
        requiredSubstrings: [
          'PairingComparisonMatrix',
          'buildPairingComparisonMatrix',
          'ColorGeneticsNotice',
          'onLoadPairingInLogger',
        ],
      },
      {
        filePath: 'src/components/breeding/BreedingLabsPanels.tsx',
        requiredSubstrings: ['PairingComparisonMatrix', 'handleLoadPairingFromMatrix'],
      },
    ],
  },
  {
    id: 'IMP-038',
    title: 'Color-Coded Allele Provenance, Unique-Ancestor Dimming & ARBA Registration Flags',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/geneticsEngine.ts',
      'src/domain/pedigreeAnalysis.ts',
      'src/domain/__tests__/pedigreeAnalysis.test.ts',
      'src/components/ColoredGenotypeDisplay.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/breeding/GeneticsBreakdownSection.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/geneticsEngine.ts',
        requiredSubstrings: [
          'analyzeAlleleProvenance',
          'AlleleProvenanceSource',
          'AnimalAlleleProvenanceResult',
        ],
      },
      {
        filePath: 'src/domain/pedigreeAnalysis.ts',
        requiredSubstrings: [
          'isArbaRegistrationSpecies',
          'evaluateAnimalArbaRegistration',
          'analyzePedigreeTree',
        ],
      },
      {
        filePath: 'src/components/ColoredGenotypeDisplay.tsx',
        requiredSubstrings: ['ColoredGenotypeDisplay', 'AlleleProvenanceLegend'],
      },
      {
        filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
        requiredSubstrings: [
          'analyzePedigreeTree',
          'analyzeAlleleProvenance',
          'dimUniqueAncestors',
          'showRegistrationFlags',
          'ColoredGenotypeDisplay',
        ],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['analyzeAlleleProvenance', 'ColoredGenotypeDisplay'],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: ['analyzeAlleleProvenance'],
      },
      {
        filePath: 'src/components/breeding/GeneticsBreakdownSection.tsx',
        requiredSubstrings: [
          'ColoredGenotypeDisplay',
          'AlleleProvenanceLegend',
        ],
      },
    ],
  },
  {
    id: 'IMP-039',
    title: 'Pedigree Print Orientation Toggle, Optional Breeder Logo, ARBA lbs.oz Notation & Direct Offline PDF Export',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/pdfExporter.ts',
      'src/domain/__tests__/pdfExporter.test.ts',
      'src/utils/webPdfActions.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/HerdScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'breederLogoDataUrl',
          'formatWeightArbaLbsOzDot',
          'formatPedigreeWeight',
        ],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: [
          'PedigreePrintOrientation',
          'arbaLbsOzDotNotation',
          'showBreederLogo',
          'workspace-logo',
        ],
      },
      {
        filePath: 'src/domain/pdfExporter.ts',
        requiredSubstrings: ['buildPedigreePdfBytes', 'PdfRasterImage', '/DCTDecode'],
      },
      {
        filePath: 'src/components/print-preview/PreviewToolbar.tsx',
        requiredSubstrings: ['onDownloadPdf', 'Download .PDF'],
      },
      {
        filePath: 'src/components/print-preview/PedigreeStylePanel.tsx',
        requiredSubstrings: ['ARBA lbs.oz (10.04)', 'Portrait (8.5'],
      },
    ],
  },
  {
    id: 'IMP-040',
    title: '8-Generation Pedigree Tree Mode, Custom Print Styling Presets & Shareable HTML Pedigree Cards',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/pedigreeCalculator.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/pdfExporter.ts',
      'src/domain/exporters/exporterTypes.ts',
      'src/domain/exporters/registry.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/PrintPreviewModal.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/ImportExportHubScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'DefaultPedigreeGenerations',
          'PedigreeGenerationDepth',
          'normalizePedigreeGenerationDepth',
          'normalizeDefaultPedigreeGenerations',
        ],
      },
      {
        filePath: 'src/domain/pedigreePrintStyles.ts',
        requiredSubstrings: [
          'PEDIGREE_COLOR_PRESETS',
          'PEDIGREE_BORDER_STYLES',
          'PEDIGREE_LAYOUT_PRESETS',
          'resolvePedigreePrintTheme',
        ],
      },
      {
        filePath: 'src/domain/shareablePedigreeCard.ts',
        requiredSubstrings: [
          'generateShareablePedigreeCardHtml',
          'buildShareablePedigreeCardFileName',
          'ShareablePedigreeCardOptions',
        ],
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ['shareable-pedigree-card', 'generateShareablePedigreeCardHtml'],
      },
      {
        filePath: 'src/components/print-preview/PedigreeStylePanel.tsx',
        requiredSubstrings: [
          'pedigreeDocMode',
          'onChangePedigreeDocMode',
          'PEDIGREE_COLOR_PRESETS',
          'PEDIGREE_BORDER_STYLES',
          'PEDIGREE_LAYOUT_PRESETS',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['Math.min(8, Math.max(0, Math.floor(maxDepth)))', 'MAX_RECORDS = 512'],
      },
    ],
  },
  {
    id: 'IMP-041',
    title: 'Structured Show Placements, Wins, Judge Notes & E-Leg Vault',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/showResults.ts',
      'src/domain/__tests__/showResults.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/binder.ts',
      'src/domain/binderSections.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/pdfExporter.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/exporters/registry.ts',
      'src/domain/speciesMigration.ts',
      'src/domain/syncOutbox.ts',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/HerdScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'ShowAwardCode',
          'SHOW_AWARD_OPTIONS',
          'ShowELegAttachment',
          'ShowAnimalResult',
        ],
      },
      {
        filePath: 'src/domain/showResults.ts',
        requiredSubstrings: [
          'normalizeShowResults',
          'sanitizeShowELegAttachment',
          'computeShowLegDeltas',
          'computeAnimalShowSummary',
        ],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: [
          'normalizeShowResults',
        ],
      },
      {
        filePath: 'src/storage/webSqliteSchema.ts',
        requiredSubstrings: [
          'results_json',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['normalizeShowResults', 'computeShowLegDeltas'],
      },
      {
        filePath: 'src/domain/reportGenerators/reports/stockReports.ts',
        requiredSubstrings: ['computeAnimalShowSummary', 'gcProgress', 'showWins', 'showPoints'],
      },
      {
        filePath: 'src/domain/binderSections.ts',
        requiredSubstrings: ['computeAnimalShowSummary', 'Show Legs / GC Progress'],
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['computeAnimalShowSummary', 'gcProgress.shortLabel'],
      },
      {
        filePath: 'src/domain/pdfExporter.ts',
        requiredSubstrings: ['computeAnimalShowSummary', 'gcProgress.shortLabel'],
      },
      {
        filePath: 'src/domain/shareablePedigreeCard.ts',
        requiredSubstrings: ['computeAnimalShowSummary', 'awardsSummaryText'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['ShowAnimalResult', 'SHOW_AWARD_OPTIONS', 'eLegLightboxRef', 'showSubmitLock'],
      },
      {
        filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
        requiredSubstrings: ['computeAnimalShowSummary', 'subjectShowSummary'],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['computeAnimalShowSummary', 'activeAnimalShowSummary', 'eLegLightboxRef'],
      },
    ],
  },
  {
    id: 'IMP-042',
    title: 'Genetic Variety / Coat Explorer Sandbox (What-If Playground in Breeding Lab)',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/geneticsEngine.ts',
      'src/domain/__tests__/geneticsEngine.test.ts',
      'src/components/CoatExplorerSandbox.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/geneticsEngine.ts',
        requiredSubstrings: [
          'SingleGenotypeEvaluation',
          'evaluateSingleGenotypeSandbox',
          'buildSandboxHypotheticalAnimal',
        ],
      },
      {
        filePath: 'src/components/CoatExplorerSandbox.tsx',
        requiredSubstrings: [
          'CoatExplorerSandbox',
          'evaluateSingleGenotypeSandbox',
          'buildSandboxHypotheticalAnimal',
          'ColorGeneticsNotice',
        ],
      },
      {
        filePath: 'src/components/breeding/BreedingLabsPanels.tsx',
        requiredSubstrings: ['<CoatExplorerSandbox'],
      },
    ],
  },
  {
    id: 'IMP-043',
    title: 'Rate of Gain, Comparative Weight Charts & Litter Survival Curves',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/growthAnalytics.ts',
      'src/domain/__tests__/growthAnalytics.test.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/reportCatalog.ts',
      'src/domain/reportGenerators.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/GrowthAndSurvivalLab.tsx',
      'src/components/breeding/BreedingLabsPanels.tsx',
      'src/components/HerdScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'TargetWeightPoint',
          'normalizeTargetWeightCurve',
          'LitterWeightMilestone',
          'normalizeLitterWeightMilestones',
        ],
      },
      {
        filePath: 'src/domain/growthAnalytics.ts',
        requiredSubstrings: [
          'evaluateLitterSurvivalAndMilestones',
          'buildAnimalGrowthSeries',
          'buildWorkspaceCohortBenchmarkCurve',
          'buildComparativeGrowthChartModel',
          'resolveMeteorologicalSeason',
        ],
      },
      {
        filePath: 'src/storage/webSqliteSchema.ts',
        requiredSubstrings: ['target_weight_curve_json', 'litter_weight_milestones_json'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['updateSpeciesTargetWeightCurve', 'openGrowthCompareForAnimals'],
      },
      {
        filePath: 'src/components/GrowthAndSurvivalLab.tsx',
        requiredSubstrings: [
          'GrowthAndSurvivalLab',
          'buildComparativeGrowthChartModel',
          'evaluateLitterSurvivalAndMilestones',
        ],
      },
      {
        filePath: 'src/components/breeding/BreedingLabsPanels.tsx',
        requiredSubstrings: ['<GrowthAndSurvivalLab'],
      },
      {
        filePath: 'src/components/breeding/useBreedingBindings.tsx',
        requiredSubstrings: ['litterWeightMilestones'],
      },
      {
        filePath: 'src/domain/reportGenerators.ts',
        requiredSubstrings: ['litter-survival-performance-report', 'evaluateLitterSurvivalAndMilestones'],
      },
    ],
  },
  {
    id: 'IMP-044',
    title: 'Feed Inventory Ledger, Tag Lot-Number OCR & Biosecurity Auto-Purge',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/feedInventory.ts',
      'src/domain/feedManufacturerDirectory.ts',
      'src/domain/__tests__/feedInventory.test.ts',
      'src/storage/feedTagOcr.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/FacilityPenBoard.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'FeedBatch',
          'FeedAllocation',
          'FEED_PURGE_WINDOW_OPTIONS',
          'normalizeFeedPurgeWindowDays',
        ],
      },
      {
        filePath: 'src/domain/feedInventory.ts',
        requiredSubstrings: [
          'extractFeedTagDetailsFromOcrText',
          'purgeExpiredFeedTagPhotosPure',
          'traceFeedLotToCagesAndLitters',
          'formatFeedLedgerCsv',
        ],
      },
      {
        filePath: 'src/domain/feedManufacturerDirectory.ts',
        requiredSubstrings: [
          'FEED_MANUFACTURER_DIRECTORY',
          'filterFeedManufacturerDirectory',
          'matchManufacturerForBrand',
        ],
      },
      {
        filePath: 'src/storage/feedTagOcr.ts',
        requiredSubstrings: ['captureFeedTagWithPreCompressionOcr', 'optimizeImageBlob'],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: ['feed_batches', 'feed_allocations', 'saveFeedBatchesBatch'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'saveFeedBatch',
          'logFeedAllocation',
          'runFeedTagBiosecurityAutoPurge',
        ],
      },
      {
        filePath: 'src/components/feed-ledger/useFeedLedgerBindings.tsx',
        requiredSubstrings: [
          'FeedLedgerScreen',
          'captureFeedTagWithPreCompressionOcr',
          'FEED_MANUFACTURER_DIRECTORY',
        ],
      },
      {
        filePath: 'src/components/routes/feed.tsx',
        requiredSubstrings: ['FeedLedgerScreen', 'id: \'feed\''],
      },
    ],
  },
  {
    id: 'IMP-045',
    title: 'Offline Photo Pedigree Scanning & Local OCR Importer',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/importers/pdfScanExtractor.ts',
      'src/domain/importers/pedigreeOcrParser.ts',
      'src/domain/__tests__/pedigreeOcrParser.test.ts',
      'src/storage/pedigreeOcrScanner.ts',
      'src/components/PedigreeOcrScannerPanel.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/external-importer/useExternalImporterBindings.tsx',
      'src/components/ImportExportHubScreen.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/importers/pdfScanExtractor.ts',
        requiredSubstrings: [
          'extractPedigreePdfPages',
          'MAX_PDF_SCAN_BYTES',
          'MAX_PDF_SCAN_PAGES',
        ],
      },
      {
        filePath: 'src/domain/importers/pedigreeOcrParser.ts',
        requiredSubstrings: [
          'PEDIGREE_OCR_SLOT_DESCRIPTORS',
          'parsePedigreeSlotLines',
          'parsePedigreeOcrResult',
          'buildPlatformImportPreviewFromOcrDrafts',
        ],
      },
      {
        filePath: 'src/storage/pedigreeOcrScanner.ts',
        requiredSubstrings: ['scanPedigreeDocumentFile', 'tesseract.js'],
      },
      {
        filePath: 'src/components/PedigreeOcrScannerPanel.tsx',
        requiredSubstrings: [
          'PedigreeOcrScannerPanel',
          'scanPedigreeDocumentFile',
          'buildPlatformImportPreviewFromOcrDrafts',
        ],
      },
      {
        filePath: 'src/components/external-importer/useExternalImporterBindings.tsx',
        requiredSubstrings: ['externalOcrPreview', 'onClearExternalOcrPreview'],
      },
      {
        filePath: 'src/components/hub/HubImportsPanel.tsx',
        requiredSubstrings: ['<PedigreeOcrScannerPanel', 'stagedOcrPreview'],
      },
    ],
  },
  {
    id: 'IMP-046',
    title: 'Local Economic Ledger, Meat/Pelt Processing Yields & 4-H/FFA Project Books',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/economicsLedger.ts',
      'src/domain/__tests__/economicsLedger.test.ts',
      'src/domain/reportCatalog.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/syncOutbox.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/EconomicsLedgerScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'LedgerEntry',
          'LEDGER_CATEGORY_OPTIONS',
          'ProcessingLog',
          'PELT_GRADE_OPTIONS',
          'YouthProjectBook',
        ],
      },
      {
        filePath: 'src/domain/economicsLedger.ts',
        requiredSubstrings: [
          'calculateDressOutPercent',
          'computeAnimalProfitMargins',
          'computeLitterProfitMargins',
          'evaluateSpeciesEconomicsSummary',
          'evaluateProcessingSummary',
          'evaluateYouthProjectSummary',
          'generateYouthProjectReportHtml',
        ],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: [
          'ledger_entries',
          'processing_logs',
          'youth_project_books',
          'saveLedgerEntry',
          'saveProcessingLog',
          'saveYouthProjectBook',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'saveLedgerEntry',
          'saveProcessingLog',
          'saveYouthProjectBook',
        ],
      },
      {
        filePath: 'src/components/EconomicsLedgerScreen.tsx',
        requiredSubstrings: [
          'EconomicsLedgerScreen',
          'generateYouthProjectReportHtml',
          'evaluateSpeciesEconomicsSummary',
        ],
      },
      {
        filePath: 'src/components/routes/economics.tsx',
        requiredSubstrings: ['EconomicsLedgerScreen', 'id: \'economics\''],
      },
    ],
  },
  {
    id: 'IMP-047',
    title: 'Post-Crash Alignment, Ready External Exporters, Feed/Archive Parity & Android WebView Print/Share',
    category: 'stability-pwa',
    source: 'session',
    files: [
      'AGENTS.md',
      '.env.example',
      'package.json',
      'public/version.json',
      'src/domain/upgradeGate.ts',
      'src/domain/speciesMigration.ts',
      'src/domain/archiveInspector.ts',
      'src/domain/exporters/exporterTypes.ts',
      'src/domain/exporters/registry.ts',
      'src/native/pedigreeBridge.ts',
      'src/components/PrintPreviewModal.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/index.css',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt',
      '.github/structure.txt',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['Never Convert PWA Away From React'],
      },
      {
        filePath: 'src/domain/speciesMigration.ts',
        requiredSubstrings: ['feedBatchesMigrated', 'feedAllocationsMigrated'],
      },
      {
        filePath: 'src/domain/archiveInspector.ts',
        requiredSubstrings: [
          'feedBatchCount',
          'feedAllocationCount',
          'ledgerEntryCount',
          'processingLogCount',
          'youthProjectBookCount',
        ],
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ['herdboss-transfer-bundle', 'registry-worksheet-csv', 'binaryContent'],
      },
      {
        filePath: 'src/features/document-export/printStagePresenters.ts',
        requiredSubstrings: ['extractScopedPrintCssFromRules', 'detectDocumentPrintOrientation'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: ['canShareHtmlDocument'],
      },
      {
        filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt',
        requiredSubstrings: ['printFromBridge', 'printHtmlDocument', 'buildPrintAttributes'],
      },
    ],
  },
  {
    id: 'IMP-048',
    title: 'Hybrid Architecture Guardrails & React-Only Web App Lock',
    category: 'ci-tooling',
    source: 'session',
    files: [
      'AGENTS.md',
      'README.md',
      'ARCHITECTURE.md',
      'metadata.json',
      'package.json',
      'index.html',
      'android-wrapper/README.md',
      'android-wrapper/build.gradle.kts',
      'android-wrapper/settings.gradle.kts',
      'android-wrapper/app/build.gradle.kts',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      '.github/structure.txt',
      '.github/workflows/build-android-apk.yml',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'The PWA Must Always Stay React',
          'NEVER recode the site in Kotlin',
        ],
      },
      {
        filePath: 'README.md',
        requiredSubstrings: [
          'The Web App Stays React',
          'Never rewrite the app in Kotlin',
        ],
      },
      {
        filePath: 'ARCHITECTURE.md',
        requiredSubstrings: [
          'Critical Hybrid Architecture Boundary',
          'Never Convert PWA Away From React',
        ],
      },
      {
        filePath: 'metadata.json',
        requiredSubstrings: [
          'React + Vite + TypeScript offline-first PWA',
          'thin hybrid Kotlin WebView shell',
        ],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['React + Vite + TypeScript offline-first PWA'],
      },
      {
        filePath: 'index.html',
        requiredSubstrings: ['NEVER CONVERT THIS PWA AWAY FROM REACT'],
      },
      {
        filePath: 'android-wrapper/README.md',
        requiredSubstrings: [
          'Thin Hybrid Shell ONLY',
          'NEVER convert, rewrite, or recode the web app into Kotlin',
        ],
      },
      {
        filePath: 'android-wrapper/app/build.gradle.kts',
        requiredSubstrings: ['CRITICAL HYBRID BOUNDARY'],
      },
    ],
  },
  {
    id: 'IMP-049',
    title: 'Client CRM, Buyer Waitlist, Reservations & Deposit Reminders',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/clientCrm.ts',
      'src/domain/__tests__/clientCrm.test.ts',
      'src/domain/reportCatalog.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/syncOutbox.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/ClientCrmScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'ClientContact',
          'WaitlistEntry',
          'AnimalReservation',
          'RESERVATION_STATUSES',
          'WAITLIST_STATUSES',
        ],
      },
      {
        filePath: 'src/domain/clientCrm.ts',
        requiredSubstrings: [
          'evaluateReservationFinancials',
          'evaluateCrmFollowUpReminders',
          'findWaitlistMatches',
          'generateSalesAgreementHtml',
          'formatReservationsCsv',
        ],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: [
          'client_contacts',
          'waitlist_entries',
          'animal_reservations',
          'saveClientContact',
          'saveWaitlistEntry',
          'saveAnimalReservation',
        ],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'saveClientContact',
          'saveWaitlistEntry',
          'saveAnimalReservation',
          'completeReservationSale',
          'createCrmReminderTask',
        ],
      },
      {
        filePath: 'src/components/ClientCrmScreen.tsx',
        requiredSubstrings: [
          'ClientCrmScreen',
          'generateSalesAgreementHtml',
          'evaluateCrmFollowUpReminders',
        ],
      },
      {
        filePath: 'src/components/client-crm/WaitlistTab.tsx',
        requiredSubstrings: ['findWaitlistMatches', 'Promote to Hold'],
      },
      {
        filePath: 'src/components/routes/crm.tsx',
        requiredSubstrings: ['ClientCrmScreen', 'id: \'crm\''],
      },
    ],
  },
  {
    id: 'IMP-050',
    title: 'Alternative Certificates, Show Entry/Remark Cards & IAGARB Wool/Fiber Tracking',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/woolFiber.ts',
      'src/domain/alternativeCertificates.ts',
      'src/domain/showDocuments.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/pdfExporter.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/PrintPreviewModal.tsx',
      'src/components/WoolHarvestPanel.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/breeding/BreedingLedgerSection.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/woolFiber.test.ts',
      'src/domain/__tests__/alternativeCertificates.test.ts',
      'src/domain/__tests__/showDocuments.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'WoolHarvest',
          'IagarbScorecard',
          'WOOL_HARVEST_METHODS',
          'normalizeWoolHarvestMethod',
        ],
      },
      {
        filePath: 'src/domain/woolFiber.ts',
        requiredSubstrings: [
          'IAGARB_JUDGING_POSITIONS',
          'computeIagarbScoreTotal',
          'evaluateIagarbEligibility',
          'compute90DayEquivalentGrams',
          'summarizeAnimalWoolHarvests',
        ],
      },
      {
        filePath: 'src/domain/alternativeCertificates.ts',
        requiredSubstrings: [
          'generatePetBirthCertificateHtml',
          'generateBreedingCertificateHtml',
          'buildPetBirthCertificateFileName',
          'buildBreedingCertificateFileName',
        ],
      },
      {
        filePath: 'src/domain/showDocuments.ts',
        requiredSubstrings: [
          'generateShowEntryFormHtml',
          'generateShowRemarkCardsHtml',
          'buildShowEntryMailtoUrl',
          'buildShowEntryPlainTextSummary',
        ],
      },
      {
        filePath: 'src/domain/pedigreePrintStyles.ts',
        requiredSubstrings: ['family_portrait', 'iagarb_angora'],
      },
      {
        filePath: 'src/storage/webSqliteEntityWrites.ts',
        requiredSubstrings: ['wool_harvests', 'saveWoolHarvest', 'deleteWoolHarvest'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['saveWoolHarvest', 'deleteWoolHarvest'],
      },
      {
        filePath: 'src/components/WoolHarvestPanel.tsx',
        requiredSubstrings: [
          'WoolHarvestPanel',
          'onSaveWoolHarvest',
          'IAGARB_JUDGING_POSITIONS',
        ],
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ['generatePetBirthCertificateHtml', 'WoolHarvestPanel'],
      },
      {
        filePath: 'src/components/herd/AnimalProfileView.tsx',
        requiredSubstrings: ['onSaveWoolHarvest', 'WoolHarvestPanel'],
      },
      {
        filePath: 'src/components/BreedingScreen.tsx',
        requiredSubstrings: ['generateBreedingCertificateHtml', 'Breeding Cert'],
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: [
          'generateShowEntryFormHtml',
          'generateShowRemarkCardsHtml',
          'buildShowEntryMailtoUrl',
        ],
      },
    ],
  },
  {
    id: 'IMP-051',
    title: 'Founder Loss / Heritability Analytics, Interactive Barn Scheduler Gantt & LAN P2P Outbox Sync',
    category: 'species-ux',
    source: 'session',
    files: [
      'src/domain/models.ts',
      'src/domain/pedigreeAnalytics.ts',
      'src/domain/scheduler.ts',
      'src/domain/p2pSyncProtocol.ts',
      'src/storage/p2pLanChannel.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/FounderAndHeritabilityPanel.tsx',
      'src/components/SchedulerGantt.tsx',
      'src/components/PedigreeScreen.tsx',
      'src/components/BreedingScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/App.tsx',
      'src/domain/__tests__/pedigreeAnalytics.test.ts',
      'src/domain/__tests__/scheduler.test.ts',
      'src/domain/__tests__/p2pSyncProtocol.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/pedigreeAnalytics.ts',
        requiredSubstrings: [
          'analyzeAnimalFounderContributions',
          'analyzePairingFounderShift',
          'analyzeSpeciesFounderLoss',
          'analyzeSpeciesHeritabilityTrends',
        ],
      },
      {
        filePath: 'src/domain/scheduler.ts',
        requiredSubstrings: [
          'evaluateTaskPriorityEscalation',
          'buildPriorityEscalationUpdates',
          'buildGanttTimeline',
          'shiftTaskDatesByDays',
          'resizeTaskStartDateByDays',
        ],
      },
      {
        filePath: 'src/domain/p2pSyncProtocol.ts',
        requiredSubstrings: [
          'encodeP2pSignalToken',
          'decodeP2pSignalToken',
          'createP2pDeltaWireMessage',
          'parseP2pWireOrDeltaPayload',
          'summarizeTaskReconciliation',
        ],
      },
      {
        filePath: 'src/storage/p2pLanChannel.ts',
        requiredSubstrings: [
          'supportsLanWebRtcP2p',
          'createLanP2pSession',
          'reconcileWithPickedSyncFolder',
        ],
      },
      {
        filePath: 'src/storage/webSqliteSchema.ts',
        requiredSubstrings: ['start_date_iso'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: [
          'rescheduleTask',
          'applySmartTaskEscalations',
          'reconcileP2pOutboxOps',
        ],
      },
      {
        filePath: 'src/components/FounderAndHeritabilityPanel.tsx',
        requiredSubstrings: [
          'FounderAndHeritabilityPanel',
          'analyzeSpeciesFounderLoss',
          'analyzeSpeciesHeritabilityTrends',
        ],
      },
      {
        filePath: 'src/components/SchedulerGantt.tsx',
        requiredSubstrings: [
          'SchedulerGantt',
          'buildGanttTimeline',
          'createLanP2pSession',
        ],
      },
      {
        filePath: 'src/components/pedigree/PedigreeFounderAnalytics.tsx',
        requiredSubstrings: ['FounderAndHeritabilityPanel', 'mode="pedigree"'],
      },
      {
        filePath: 'src/components/breeding/BreedingLabsPanels.tsx',
        requiredSubstrings: ['FounderAndHeritabilityPanel', 'mode="breeding"'],
      },
      {
        filePath: 'src/components/SpeciesHubBlocks.tsx',
        requiredSubstrings: ['SchedulerGantt', 'taskViewMode', 'onReconcileOutboxOps'],
      },
    ],
  },
];
