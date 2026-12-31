# Current Modules Split: Framework / Non-Content-Specific vs. Content-Specific

Generated dynamically from `src/` via `npm run list:modules` (`src/domain/moduleCatalog.ts`).
Excludes `*.test.ts*` and `__tests__/` files.

This file lists every non-test source file in the app and marks it as reusable framework code or livestock-specific code. It is generated from `src/`, so the counts follow the code and the file is never edited by hand. It is organised in two numbered parts: reusable framework modules first (engine foundation, non-content features, reusable utilities), then content-specific modules (domain engines, app wiring, storage, native bridge, hooks, screens and root entry). Each part has one table per group, with the file path and a short note. The counts and commands below show the shape at a glance. Open the counts first, then the group you need in Part 1 or Part 2; for the live list, run `npm run list:modules`.

## Summary

- **Total Non-Test Source Modules:** 1588
- **Reusable Framework (non-content-specific):** 113 (7.1%)
  - Engine Foundation (`src/engine/`): 62
  - Non-Content Features (`src/features/`): 30
  - Reusable Utilities (`src/utils/`): 21
- **Content-Specific Modules:** 1475 (92.9%)
  - Domain Engines (`src/domain/`): 375
  - App Composition & Configs (`src/app/`): 70
  - Storage Adapters & Workers (`src/storage/`): 108
  - Native Bridge (`src/native/`): 4
  - State Store Hook (`src/hooks/`): 131
  - UI Screens & Modals (`src/components/`): 782
  - Root Entry & Styles (`src/`): 5

```bash
# Print live split module listing
npm run list:modules

# Regenerate MODULES.md from live src/ directory
npx tsx scripts/list-modules.ts --write

# Check zero content-named framework modules & MODULES.md sync
npx tsx scripts/list-modules.ts --check
```

---

## 1. Reusable Framework / Non-Content-Specific Modules (113)

### Engine Foundation (`packages/engine/src/engine/`, `@engine/*`) (62)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/engine/binaryEncoding.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/desktopBridgeAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/desktopSandboxClient.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/nativeOAuth.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/platformBridge.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/platformBridge.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/contentCodec.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/csvCells.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/icsStamp.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/textFormats.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/importMetaEnv.d.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/appConfig.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/boundedCache.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/browserRuntimeSurfaces.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/canvasAreaClamp.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/crypto.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/deviceCapabilityProfile.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/deviceCapabilityTiers.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/diagnosticSink.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/engineEventBus.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/genericRegistries.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/genericSync.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/jsonStream.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/localDate.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/pdfDocumentExtractor.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/qrCodec.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/qrDecoder.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/qrMask.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/qrPayloadBudget.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/randomToken.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/sanitization.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/themeColor.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/weightUnits.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/render/htmlDocument.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/render/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/render/pdfWriter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/browserProbes.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/browserStorageAdapters.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/crossTabSync.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/lanWebRtcTransport.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/lifecycleCoordinator.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/nativeBridgeStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/opfsSahPoolProbe.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/opfsStream.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/resilientStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/schemaMigrator.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/sqliteOpfsVfsAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/sqliteOpfsVfsLoader.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/sqliteWasmStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/storageAdapter.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/storageKeyFilter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/storageNamespace.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/storageWatch.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/trackedTransaction.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/sync/cloudSyncProvider.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/sync/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |

### Non-Content-Specific Feature Modules (`packages/engine/src/features/`, `@features/*`) (30)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/features/backup-vault/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/backup-vault/portableVault.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-exporter/csvExporter.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-exporter/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-exporter/types.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-importer/csvImporter.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-importer/csvParser.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-importer/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/csv-importer/types.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/document-export/htmlPrintPackage.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/document-export/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/document-export/printStagePresenters.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/featureModule.interface.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/featurePluginHost.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/google-calendar/googleCalendarTransport.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/google-calendar/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ics-calendar/icsBuilder.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ics-calendar/icsReader.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ics-calendar/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/ocrTextPipeline.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/qr-scanner/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/qr-scanner/qrScanner.interface.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/qr-scanner/qrScanner.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/qr-scanner/qrScannerBrowser.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/reminderSchedule.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/viewport/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/viewport/zoomFocalPoint.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |

### Reusable Content-Free UI & Runtime Utilities (`src/utils/`) (21)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/utils/browserUiHelpers.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/canvasUtils.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/comboboxListPlacement.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/comboboxNav.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/es2018Shims.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/freshShellReload.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/keeperActionField.tsx` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/lazyRoute.tsx` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/loopbackOAuthRedirect.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/perfTiming.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/quickJumpTrigger.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/staleShell.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/timingConstants.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useAccessibleDialog.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useActionNotice.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useAsyncSubmitLock.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useKeyboardInset.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useVirtualWindow.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/webFileActions.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/webFileActionsConfig.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/webPdfActions.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |

---

## 2. Content-Specific Modules (1475)

### Domain Engines & Compatibility Facades (`src/domain/`) (375)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/domain/adjacentAnimalNav.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/adminPluginTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/adminQuickAdd.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ageBadge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/alerts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/alternativeCertificates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts/breedingLitter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts/concurrentEdit.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts/earNumberTattooCollisions.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts/workspaceAnalysisImport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalEditorGeneticsSectionTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalExit.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalTimeline.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalUsage.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/arbaBreeds.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/arbaIdentity.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/archiveInspector.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/archiveBuilders.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/archiveShared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/parseMerge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/photoEntries.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/streamingZip.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive/types.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupDrillReminder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupDrillStamps.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupIntegrity.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupSafetyCheck.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupStatus.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupTimestampSlug.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVault.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVaultMerge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVaultMerge/coldStoreBundle.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVaultMerge/coldStoreBundleUnpack.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVaultMerge/exportCanary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVaultMerge/restoredBundleMerge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/barnSitterSheet.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/batchPrintMarkup.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/documents.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/fileName.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/generate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/index.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/layouts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint/options.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchWeightDrafts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/bench.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/benchSession.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/animalDossiers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/coverPage.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/emptyDossierFallback.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/speciesOverview.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections/types.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/blankIntakeSheet.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/bodyConditionScale.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/bootEntryLocks.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breederShowcase.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breederShowcaseContent.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingCalendar.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingPairingEdit.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingRestWindow.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingTickSheetPrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedSpelling.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/bulkHerdUpdates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/buyerMessageTemplates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarFilters.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportApply.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportMatching.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportSample.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportSettings.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportTasks.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/carrierDisclosures.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/coatClearances.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/herdFilter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/lineage.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/pairingRisk.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/pedigreeSubjectGenetics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/cloneLittermateDraft.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/cloudAppFolderSync.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/coldStoreGlossary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/coldStoreNotice.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/coldStorePeek.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/compareTwoAnimals.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/csvExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/customSpeciesFields.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dailyBarnWrapUp.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dashboardPresets.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dashboardQuickActions.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dataHealthCheck.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dataHealthFixers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/deepLinkRoutes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/developmentGuardrails.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/deviceCapability.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/displayPrefs.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/downsizePreview.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/duplicateAnimalHint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/encryptedExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/engineNamePolicy.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/exporterLabels.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/exporterTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/registry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/registry/builtinExporters.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/registry/catalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/registry/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/favoriteTrips.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/feedBurnRate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/feedShoppingList.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/formatTags.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/fosterPairing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/founderDiversityLabel.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/freshShellReloadKeys.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/fullBinderPack.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ganttPrintSheet.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/gcApplicationPacket.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/gcLegProgress.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/geneticGoalFinder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/genetics/alleleInference.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/genetics/genotypeParsing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/genetics/pairingSimulation.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/genetics/speciesSpecs.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/geneticsEngine.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/grandChampionLabel.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/growoutSpaceCalc.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/growthTargetStatus.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/handoverPack.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/healthWatchPins.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/humanAttentionRegister.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/imageOptimizationSpec.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importedAnimalCompleteness.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/conflictResolution.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/conflictTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/contradictionBuilder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/pedigreeLinkSanitization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/preexistingMatchIndex.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver/sampleParentImport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvColumnMapper.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvDateWindow.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvMappingRecipes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvPedigreeImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvPedigreeRowReader.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvStarterTemplate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/evans/evansImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/evans/evansPreview.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/evans/evansReader.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/evans/evansWriter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/evans/evansXml.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossNormalization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossRunState.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossSecondaryAndPhotos.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossTables.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/importBatchHistory.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/importerTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/kindlingCsvImport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pdfScanExtractor.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine/preview.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine/state.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine/textParsing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeImportEngine/types.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeOcrParser.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/registry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/sharedImportReaders.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/taskCsvImport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/universalPedigreeImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/inputSanitization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/interruptedActionNotice.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/journalOnThisDay.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/litterGrowthRace.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/litterKitCount.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/litterNameThemes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/lossTrendSummary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/lostAndFound.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/memorialKeepsakeDocument.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/memorialSummary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/memoTemplates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/mileageTaxLog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/milestones.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/mobileNavPrefs.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/animalEditorGuards.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/breedingDateRules.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/breedingOutcomePatch.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/clientRecords.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/animalStatusQueries.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/carrierTraits.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/clockAndIds.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/dates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/displayText.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/formDrafts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/sampleData.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/schemaAndSnapshots.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/smallHelpers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/species.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/speciesRecordCounts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/statusEnums.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/helpers/weights.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/herdRecords.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/ledgerAndModules.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/primitives.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/settingsAndSpecies.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/speciesAgeBounds.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/speciesPack.interface.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/speciesPresets.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/weightInput.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/moduleCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/namingPolicy.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/nestboxPlanner.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ocrDraftSwap.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/onboarding.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ownershipAttribution.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/p2pSyncProtocol.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pairingLabel.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pairingMatrix.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/parentProductionScorecard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/blankPedigreePdf.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/breedingCertificatePdf.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/htmlDocumentPdf.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pdfDocument.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pdfPrimitives.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/bytesWriter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/cellLayout.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/pageOps.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/pdfObjects.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/renderHelpers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pedigreePdf/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/petBirthCertificatePdf.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/printPageFill.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdfExporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdfPrintability.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeAnalysis.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeAnalytics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeAncestorCell.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator/coiRisk.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator/cycleAndAncestorAnalysis.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator/pedigreeCompletenessAndHerdMap.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator/pedigreeSlotsAndSheet.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator/speciesCoiEvaluator.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeDepthRules.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeGapFinder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreePrintStyles.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/penMoveActions.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/photoCompare.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/photoMaintenance.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/photoOrder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/photoWatermark.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/plainEnglishGlossary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/printCardTranslations.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/printPageBox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/projectReadiness.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/promptsCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/quarantineSummary.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/quarantineTimer.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/quickJumpIndex.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/quickSnapPhotoTarget.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/quietHours.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/readOnlySafeMode.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/rebreedPrefill.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/recurringChore.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/releaseCopyAudit.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reportContext.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/birthCalendarReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/breedingReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/crmReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/economicsReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/healthReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/incomeReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/rosterReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/stockReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/weightReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/rescueBundleManifest.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/routePaths.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/runtimeCacheNames.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/runtimeCachePrune.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/saleSheetExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/buildFullPredefinedSampleSnapshot.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/buildSampleDataForSpecies.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/filterSampleBundleForReload.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/sampleAncestors.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/samplePhoto.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData/seedSpecs.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleDataNudges.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleDataPurge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/savedViews.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/scheduler.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/scopedCacheFilter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/seasonalTaskPacks.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sequentialTattooId.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/settingsSearchIndex.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareablePedigreeCard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareTargetInbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareTargetIntake.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showClassTransitions.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showEntryCheck.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showHoldStatus.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showPackingList.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showsTransfer.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showTableCard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/snapshotChecksum.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/snapshotCompare.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sourceBreederDirectory.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesDueCounts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMemo.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMigration.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesRecordBreakdown.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/stockSheetPrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/storageForecast.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/storageStress.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/styleTokens.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/subsetExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/suggestionsBacklog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/supportBundle.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/supportBundleText.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/swNavigationPlan.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/backupEnvelope.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/backupFileNames.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/merge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/parseBackup.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/platformImport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/singleAnimalTransfer.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/speciesBackup.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/syncExportBuildersMarkup.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/thermalLabelPresets.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/thermalLabelPresetTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncConflictExpiry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncExportBuilders.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/conflictTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/diffing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/merge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/taskDeleteOperations.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncRetention.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskListPrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskMaster.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskSnooze.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/tasksScreenPrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskZoneFilter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/themePalette.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/themePaletteGoogle.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/themePalettePrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/transferPacket.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/treatmentPresets.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/upgradeGate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/varietyIdentifier.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/vaultKindLabels.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/vetVisitPacket.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/voiceDictationSupport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/weanSplitPlan.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/weatherOverlaySeries.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/weightRangeCheck.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupHeader.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/animals.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/clientRegisters.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/herdRecords.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/operations.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/settings.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/shared.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing/speciesProfiles.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceTidy.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |

### Application Composition & Configs (`src/app/`, `@app/*`) (70)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/app/activeNavParent.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminData.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminModuleReference.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminQuickAddPack.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminViewHost.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminWorkflowCatalog.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/adminWorkflows.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalCsvConfig.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalProfileSchema.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/appConfig.interface.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/backupNowAction.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/contentPluginManifest.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/devHmrClientStub.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/displayPrefsPort.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/engineExtractionReport.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/index.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/installerBuilds.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/localSaveNotice.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleChangelog.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleCrosstalk.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ModuleHider.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleHiderIds.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleReferenceTable.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleReferenceTableData.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleSharedCode.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pdfPrintWarningStore.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreeAppWiring.ts` | Sole composition root wiring content-agnostic `@engine/*` + `@features/*` to The Free Pedigree Project domain modules. |
| `src/app/pedigreeCalendarClient.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreeOcrSummary.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreePdfActions.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreeTasksIcsFeed.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/PlatformBridgeContext.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/adminQuickAddRun.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/backgroundFreezeCoordinator.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/cloudAppFolderSync.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/databaseLane.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/deviceCapabilityDetector.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/diagnostics.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/factoryWipe.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/feedTagOcr.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/ideasBacklog.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/imageOptimizer.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/incomingFile.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/localSyncChannels.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/oauthRedirect.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/offThreadWorkerClient.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/opfsStorage.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/p2pLanChannel.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/passphraseCrypto.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/pedigreeOcrScanner.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/photoHydration.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/pwaUpdateManager.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/reminders.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/rescueBundle.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/storageProbes.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/storageProtection.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/storageStress.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/vetDocsFolder.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/weatherForecast.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/webSqliteMaintenance.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/welcomeBackBackups.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/readOnlySafeModeBackup.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/readOnlySafeModeGate.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/routeHeadMetadata.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/saveFailureNoticeStore.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/simulatedFaults.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/speciesDueCountsStore.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/storageStressRun.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/uiItemSwitches.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/vetDocsReminderShell.ts` | Application-level species/domain configuration or dependency-injection wiring. |

### Content-Bound Storage Adapters & Workers (`src/storage/`) (108)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/storage/activeWorkspaceAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/archiveAndImport.worker.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/backgroundFreezeCoordinator.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/bootLog.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/browserCachePurge.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/capturedIdeasStore.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync/httpHelpers.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync/runner.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync/transports.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSyncClientState.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/coldStoreMigration.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogger.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/asyncToasts.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/config.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/eventBus.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/idbLogHistory.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/lifecycle.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/memory.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/ringBuffer.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/sanitize.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/selfReport.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogStore/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/databaseChange.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/databaseStore.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/deviceCapabilityDetector.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/displayPrefsStorage.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/factoryWipe.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/feedTagOcr.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/imageMetadataStrip.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncChannels.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/deltaFiles.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/deviceId.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/folderHandles.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/folderSync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/indexedDb.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/syncPassphraseAndCounters.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncFolderHandles/types.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/ocrEngineAssets.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/offThreadWorkerClient.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/canary.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/index.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/inspection.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/namespaceLock.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/pruneWarning.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/rawDump.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfs/vault.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfsNamespaceAndCanary.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfsStorage.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfsTempStream.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/p2pLanChannel.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/passphraseCrypto.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/pedigreeOcrScanner.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/photoHydration.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/pwaUpdateManager.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/reminderScheduler.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sampleSeedSnapshot.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteIdbPersistence.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteMutationHelpers.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/animalRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/context.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/crmRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/feedAndLedgerRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/judgeRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/recordRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers/settingsRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/breedingAndCareRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/clientsRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/feedRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/herdRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/judgeRows.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSchema.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSnapshotReaders.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageNamespace.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProbes.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/connectivity.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/fullState.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/platformBridge.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/pwaInstall.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/rollingBackups.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection/storageStatus.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/themeColorSync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/vetDocsFolder.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/weatherForecast.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webImageOptimizer.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/diskPersistence.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/loads.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/rawBytes.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/recoverySync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/shared.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter/snapshotReplacement.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteEntityWrites.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqlitePhotoReads.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteRuntime.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteSchema.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/writeAccounting.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |

### Content-Specific Native Shell Bridge (`src/native/`) (4)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/native/pedigreeBridge.ts` | Content-specific native Android/iOS WebView container bridge (`pedigreeNative`), consumed via `@engine/bridge` contracts. |
| `src/native/pedigreeBridge/bridge.ts` | App-specific native wrapper bridge adapter. |
| `src/native/pedigreeBridge/factory.ts` | App-specific native wrapper bridge adapter. |
| `src/native/pedigreeBridge/shared.ts` | App-specific native wrapper bridge adapter. |

### Content-Specific State Controller Hook (`src/hooks/`) (131)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/hooks/useKeyboardInset.ts` | Content-specific application state hook. |
| `src/hooks/useLastRouteMemory.ts` | Content-specific application state hook. |
| `src/hooks/useRouteChrome.ts` | Content-specific application state hook. |
| `src/hooks/useSpeciesReset.ts` | Content-specific application state hook. |
| `src/hooks/useTabListKeyboard.ts` | Content-specific application state hook. |
| `src/hooks/useTodayDateIso.ts` | Content-specific application state hook. |
| `src/hooks/useUndoToast.ts` | Content-specific application state hook. |
| `src/hooks/useVoiceDictation.ts` | Content-specific application state hook. |
| `src/hooks/useWorkspaceStore.ts` | Content-specific Zustand/React workspace state store orchestrating species isolation, breeding chore cascades, and persistence. |
| `src/hooks/workspaceStore/animalCrudUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/animalsCrudDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/animalUndo.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupExportDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupExportUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupFileTransferTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupFileTransferUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupImportController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupReminder.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/benchEntryRevert.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/breedingTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/closeKindlingCheckChoresLazy.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionActionDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionArchiveBackupImport.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionBackupImportActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionBackupImportPorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionClientRegisterActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionCrmReminderActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionFinanceActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionJsonBackupImport.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionLogActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionReservationSale.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/deepLinkRouteNotice.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/diagnosticsMaintenanceDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/diagnosticsMaintenanceUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/entityAdaptersDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/entityCrudController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/entityWriteActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/importDownloadedBackupCopy.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/index.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/logBreedingActionLazy.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/opfsVaultDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/opfsVaultUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/paintBeforeWrite.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/pendingKeeperAction.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/pendingKeeperActionLazy.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/photoCacheBudget.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/platformImportApplyTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/restoreOrchestrator.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/showAndFeedActionUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/slicePorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/snapshotReloadActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/snapshotReloadDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/snapshotWritePatch.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesBackupMigrationTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesBackupMigrationUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesDataActionUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesDataTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesSampleActionUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesSelectors.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/startupHydrationTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/startupLanding.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/startupLoad.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/startupSchemaNotice.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storeFacades.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storeNoticeActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storePorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncActionTypes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncBackupFolderActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncCloudActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncColdStoreActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncConflictSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncDeltaActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncStateSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/taskCalendarActionDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/taskCalendarUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useAnimalAndBreedingActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useAnimalsCrud.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupExports.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupFileTransfers.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupReminderActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupRestoreSlice.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBreeding.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBreedingAndTasks.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCageLocationActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCareLogActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCloudSyncActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCollectionActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useEntityAdapters.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useIdleMaintenance.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useMemoAndTaskActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useOpfsColdOffload.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useOpfsVaultActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePedigreeLookup.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePhotoCache.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePhotoMutations.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useReservationSale.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useRollingBackupActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSettingsActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useShowAndFeedActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSnapshotReload.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSnapshotReloadWatchers.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesOrdering.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesProfileActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesProfileWrites.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesSelection.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useStorageStatus.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useStorePersistence.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncConflictDismissal.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncConflictResolution.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncOutbox.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceStoreDataAccess.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceStorePersistence.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceStoreSpeciesView.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceStoreStartup.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceStoreState.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/vaultSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceRoutes.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceShellEffectsDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceShellEffectsUnits.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceStoreConcerns.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceStoreTypes.ts` | Content-specific application state hook. |

### Content-Specific UI Screens & Modals (`src/components/`) (782)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/components/AboutModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ActionNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ActiveSpeciesSwitcher.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminBuildStamp.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminInstallerBuildsPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminQuickAddPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminQuickAddPanelHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminWorkflowsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorBasicFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorCageField.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorCageFieldPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/animalEditorClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorCustomFieldsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorDetailsFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorModalSections.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorOffloadPrompt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorPhotoSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorSaveFeedback.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/animalEditorSaveHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorSpeciesFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/DeleteAnimalDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/EarNumberCollisionDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/EditorWarning.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/genetics/GeneticsCarriersPart.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/genetics/GeneticsGenotypePart.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/genetics/GeneticsLocusBuilderPart.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/genetics/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/Ownership.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorConflictState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorFieldInputs.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorForm.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorGeneticsRules.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorModalController.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorModalState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorModalUnits.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorRules.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditorModalDomainRules.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalPhotoGallery.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/AnimalPhotoEmptyState.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/animalPhotoGalleryTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/AnimalPhotoLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/AnimalPhotoPrimaryPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/AnimalPhotoShowcase.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/AnimalPhotoUploadHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/galleryText.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/photoDisplayPrefs.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/useAnimalPhotoGalleryHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/useAnimalPhotoGalleryHydration.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/animalPhotoGallery/useAnimalPhotoGalleryState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalSubsetExportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AsyncErrorToastHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BackControl.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/backup/BackupCompareModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/backup/BackupSafetyCheckCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchEmptyQueue.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchEntryCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardBcs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardBody.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardCage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardContext.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardNotes.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardTrim.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchEntryCardWeight.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchHeaderSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchHelpers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchQueueList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchQuickAddModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/benchScreenTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/BenchTableMode.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/useBenchScreenDraftState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/useBenchScreenHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/useBenchScreenQueueState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/bench/useBenchScreenState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/BenchScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BenchTreatmentPresetChips.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BootLogPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingCalendarModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingLabsPanels.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingLedgerSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingTickSheetPrintButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GeneticsBreakdownSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GrowthAnimalPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/growthChartHits.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GrowthChartPlot.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GrowthSurvivalPanels.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GrowthSurvivalTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GrowthTargetCurveEditor.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/KindlingCsvImportCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/FosterPairSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/index.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterMilestonesPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeCountsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeDateFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeGrowoutPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeHerdToggle.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/LitterOutcomeOffspringPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/litterOutcome/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/LitterOutcomeModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/NestboxPlannerStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/PairingLoggerSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingLoggerForm.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingOutcomeFormState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingOutcomeModal.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingPairingPreview.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/BreedingCalendarPanelPart1.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/BreedingCalendarPanelPart2.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/BreedingCalendarPanelPart3.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/BreedingCalendarPanelPart4.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/breedingCalendar/useBreedingCalendarPanel.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingCalendarPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendar/MonthGrid.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarImport/CalendarImportSections.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarImport/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarImport/tasks.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarImportModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarImportWrite.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarIntegrationModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarScreen/CalendarAgenda.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarScreen/CalendarDayPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarScreen/CalendarMonthGrid.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarScreen/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/calendarScreen/useCalendarScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CarrierTraitCombobox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/BuyerMessagesPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientCrmHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CompleteSaleDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CrmClientPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CrmOptionList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/crmSelectors.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/crmTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CrmWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/PaymentDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ReservationFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ReservationsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/SourceBreedersPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/WaitlistFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/WaitlistTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ClientCrmScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CloudAppFolderSyncPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/coatExplorer/SandboxGenotypeEditor.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CoatExplorerSandbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColdStoreModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColoredGenotypeDisplay.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColorGeneticsNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/DuplicateAnimalHint.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/GlossaryTermButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/NextTattooChip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/QrCardScannerModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/UndoToastBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/common/VarietyIdentifierModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ConfirmDeletePrompt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CrashErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DailyBarnWrapUpSheet.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/Descendants.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/dev/syncConflictHarness.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DevBuildBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DeveloperRescueLink.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/CapabilityMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/ConsoleWorkspaceTabs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/DestructiveResetLab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/developmentClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/DevelopmentHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/developmentTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/HostTelemetryStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/LogsSupportWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/MaintenanceWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/ReadOnlySafeModePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/RescueBundlePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/RescueBundlePanelPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/runtimeBrowserMatrix.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/RuntimeSyncPanels.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/RuntimeSyncWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/StorageWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/useDevelopmentScreenHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/useDevelopmentScreenState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentErrorBoundaryImpl.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/developmentScreenPorts.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/developmentScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DeviceCapabilityCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsLogViewer.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsMetricsCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsRetentionCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsStorageCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/diagnosticsSupportBundleTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsSupportExportCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/diagnosticsTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/HerdTidyWizardModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/ScopedCacheResetPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/ScopedCacheResetPanelPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/useDiagnosticsBindings.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/useDiagnosticsLogTransfer.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/useDiagnosticsSupportBundle.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/useDiagnosticsSupportLogActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DiagnosticsAndSupportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DialogFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DialogShell.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/EconomicsHeaderBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/EconomicsModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/LedgerEntryModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/ProcessingModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/ProjectBookModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/ReceiptLightboxModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/economicsModals/useEconomicsModals.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerDrafts.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/LedgerTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerTab/LedgerFilterBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerTab/LedgerKpiCards.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerTab/LedgerMargins.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerTab/LedgerTable.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerTab/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ProcessingTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ProjectsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/EconomicsLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/eLegs/ELegsLedgerAndVault.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/eLegs/ELegsLegRow.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/eLegs/eLegsRows.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/eLegs/useELegsScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ELegsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/EmptyWorkspaceNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/EngineExtractionSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ArchiveStagingSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ExternalImporterHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/externalImporterMessages.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/externalImporterStaging.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/externalImporterTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportBatchHistorySection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportCommitSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportMappingColumns.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportMappingSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportPreviewSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportReviewSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ownHerdRosterExport.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/PlatformSpeciesSelector.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/TransferPacketImportSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterArchivePreview.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterCommit.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterDiagnostics.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterSetup.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ExternalImporterPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenAssignment.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenBoardContent.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenEditDraft.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FacilityPenBoard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FacilityPenBoardPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/FactoryResetPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerAllocationsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBatchModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBatchModalFormSections.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBatchModalOcrCapture.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBurnRateCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/feedLedgerDerived.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerInventoryTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/feedLedgerTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedRecallExposureModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/useFeedLedgerBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FeedLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FeedRunListSheet.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FounderAndHeritabilityPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GeneticsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/gettingStarted/GettingStartedSampleEstimateForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/gettingStarted/gettingStartedShared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/gettingStarted/GettingStartedSteps.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/gettingStarted/useGettingStartedScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/GettingStartedScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GrowthAndSurvivalLab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GrowthAndSurvivalScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/HealthReferenceBackupReminder.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/healthReferencePanelStateType.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/HealthReferencePdfFolder.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/HealthReferencePdfList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/useHealthReferencePanel.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/useHealthReferencePanelActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/useHealthReferencePanelActionsFolder.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/useHealthReferencePanelActionsWiki.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/healthReference/useHealthReferencePanelState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HealthReferencePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HealthReferencePanelPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HealthWatchUi.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HelpDocumentationModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/AnimalEditorSections.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/classification.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/identity.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/lineage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/saleLoss.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalEditorSections/visibility.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalExitDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileBreeding.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileCare.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileGallery.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileGenetics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileLineage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileMemorial.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileShows.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/AnimalProfileTop.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/classes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/helpers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/types.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/animalProfile/WeightRangeBadge.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/AnimalProfileView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/AnimalTimelineSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/CompareTwoAnimalsModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdBatchPrintPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdBulkActionBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdBulkActionDialogs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdCareJournal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdCareJournalContent.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdCarrierFilter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdDeferredDialogs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdLegLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdListCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdListCardProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdListCardRow.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdListCardRowDetails.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdModalSuspenseBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdOverlays.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdSaleSheetModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdSavedViewsBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdScreenView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdBulkActionBarSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdFilterBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdListCardSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdListHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdOverlaysSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdPendingDraftBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdProfilePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/HerdToolbarActions.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenView/useHerdScreenView.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdScreenViewPrintImports.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdSelectors.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/LegEntryButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/ParentScorecardCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/ThermalLabelPresetChips.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/TreatmentPresetStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdBreedFilters.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdCareLogForm.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdFilterState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdPhotoHydration.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdPrintState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdScreenInteraction.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdViewData.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/WeightTrendSvg.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HerdScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herdScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HideModuleHelperPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/home/homeClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/home/homeScreenProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/home/HomeSpeciesCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/home/HomeSpeciesCardAlerts.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/home/HomeSummaryStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/home/HomeWeekAheadAgenda.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HomeSpeciesScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/backupSavedSentence.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/backupSentences.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupActionTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupArchiveActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupExportSnapshot.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupImportActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupJsonActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubBackupMessages.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubBackupPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubCalendarImportSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubDirectorySyncTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubExternalImportsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubImportActionsTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubImportsClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubImportsHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubImportsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/hubImportsTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubNativeRestoreSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubRestoreInspectionPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubSyncPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/PrintableReportsButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/RestoreResultCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/TidyPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/transferPreviewSentence.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubBackupActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubDirectorySync.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubImportActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubImportUnits.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HubCardHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HubPageHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HumanAttentionRegisterPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ImageCompressionNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/importExport/ExportersSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/importExport/useImportExportHub.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/importExport/useImportExportHubScreenState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ImportExportHubScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/importExportHubStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/InstallTapNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/editorState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEditorActions.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEditorAttachments.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEditorForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEditorToolbar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEmptyState.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEntryCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEntryDeleteControl.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEntryPhotoControl.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalEntryTimeline.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalHeaderSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalOnThisDayCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalRichTextBody.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalSearchFilterSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/journal/JournalSummaryStats.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/JournalScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeAssignmentModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeClubModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeClubsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeContractsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeExpenseModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeExpensesTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeModalNotesField.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/judgeNotebookTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgePrintPreviews.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeShowsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/judgeStatusTone.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/judgeNotebook/JudgeNotebookDisabledGate.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judgeNotebook/judgeNotebookFormAdapters.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/judgeNotebook/useJudgeNotebookPanels.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judgeNotebook/useJudgeNotebookState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/JudgeNotebookScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/keeperHelpDocumentation.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/keeperHelpDocumentationContent.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/LinebreedingMap.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/LostAndFoundPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MarkdownLite.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageEntryFormBottom.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageEntryFormTop.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageEntryModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageKpiCards.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileagePurposeBreakdown.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageToolbar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/MileageTripList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/useMileageTaxPanel.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/useMileageTaxPanelActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/mileageTax/useMileageTaxPanelState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/MileageTaxPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MobileBottomNav.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MobileBottomNavEnhanced.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleBadgeInspector.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleBadgeInspectorHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleMaintenanceSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleOwned.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleOwnershipInventory.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleReferenceScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PairingComparisonMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/CandidatePickerPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/ComparisonControlsRow.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/ComparisonSummaryStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/ComparisonTableSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/GoalFinderPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/index.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/PairingComparisonMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/PairingComparisonMatrixHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pairingComparisonMatrix/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PdfPrintWarningDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/BlankTemplatePrintPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/EmergencySummaryDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeCanvas.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeControlsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeEmptyState.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeFounderAnalytics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeGapFinderModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeLinkParentDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeOffspringStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/pedigreeScreenHelpers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/pedigreeTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/TransferPacketExportDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeBranchData.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeDialogs.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeHistory.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeLayout.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeZoom.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeHostUiBridge.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/PedigreeOcrScannerPanelPart1.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/PedigreeOcrScannerPanelPart2.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/PedigreeOcrScannerPanelPart3.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/PedigreeOcrScannerPanelPart4.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigreeOcr/usePedigreeOcrScanner.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeOcrScannerPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PhotoCompareDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PrimaryNav.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PrimaryNavEnhanced.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/BatchPrintPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/BinderOptionsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PedigreeStylePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewNotices.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewStage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewToolbar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/printPreviewTypes.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/attempts.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/FooterActionRow.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/HeaderBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/PdfPrintWarningBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/PreviewStageBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/usePrintPreviewFileActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/usePrintPreviewLogoSummary.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/usePrintPreviewPrintStage.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreview/usePrintPreviewZoom.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PrintPreviewButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreviewGestures.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PrintPreviewModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PromptsDirectoryScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PwaInstallBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/quickJump/Results.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/quickJump/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/quickJump/useQuickJumpIndex.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/QuickJumpDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/QuickJumpHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ReadOnlySafeModeBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/RecordField.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ReportsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/EmptyStates.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/ReportsDirectory.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/ReportsPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/ReportTable.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/reportsScreen/useReportsScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/RouteHeading.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/admin.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/bench.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/breeding.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/calendar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/crm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/dashboard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/development.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/e-legs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/economics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/feed.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/genetics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/growth.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/herd.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/hider-helper.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/home.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/importExport.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/index.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/journal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/judge.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/memo.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/pedigree.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/prompts.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/reports.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/settings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/shows.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/suggestions.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/tasks.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/types.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/workflows.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/AdminRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/DevelopmentRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/HiderHelperRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/PromptsRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/SettingsRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/SuggestionsRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routeViews/WorkflowsRouteView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/RunPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SampleDataModuleNote.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SampleDataNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SampleDataNudges.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SampleParentWarning.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SaveFailureNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/saveFailureScope.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SchedulerGantt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/ganttPrintLazy.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/GanttPrintSheetButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/SchedulerGanttChart.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/SchedulerGanttP2pDrawer.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/schedulerGantt/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SearchableParentPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/AppearanceSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/BackupInstallShortcutsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/CalendarSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/calendarSection/CalendarSectionPart1.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/calendarSection/CalendarSectionPart2.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/calendarSection/CalendarSectionPart3.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/calendarSection/CalendarSectionPart4.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/calendarSection/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/DesktopSandboxSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/HealthReferenceCards.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/IdentitySection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/settingsClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/SettingsOverviewPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/SettingsSectionFrame.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/settingsSyncTypes.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/SpeciesStandardsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/StorageForecastCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/StorageForecastCardPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/StorageMemorySection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsAppearanceBindings.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsCalendarImportState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsCalendarIntegration.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsInstallEnvironment.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsSaveFeedback.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsStorageSummary.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsSyncFormState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsViewDerived.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SettingsAndSyncScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settingsScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ShellModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ShortcutsHelpDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/ShowDayPackingSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/ShowsScreenEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/showsScreenFormHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/showsScreenHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/ShowsScreenModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/showsScreenSaveHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/showsScreenState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/showsShared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/ShowsTransferCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/shows/useShowsScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ShowsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SimulateErrorsPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/BackupDrillReminderStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CageOccupantChips.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CageOccupantChipsPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CagesNewCageForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CagesNewCageFormPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CertificateLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/dashboardClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/DashboardLayoutPresetsBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/FirstRunBackupCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/NewTaskForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/PinnedMemoCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/QuickActionThumbBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/QuickSnapPhotoButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SampleHerdTourCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesHeaderPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesListPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesDashboardEmptyState.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesDashboardHubView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesFeedBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesPulseStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowEditorHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowsHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowsList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/TaskCheckoffTray.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/TaskRowChrome.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/TodaysWrapUpLauncher.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/useSpeciesDashboardDerived.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/useSpeciesDashboardFormState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/useSpeciesDashboardHandlers.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/useSpeciesDashboardState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesDashboardScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboardStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/SpeciesCustomFieldsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/speciesEditorClasses.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/SpeciesEditorFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/SpeciesEditorFormFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/SpeciesEditorRulesSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesEditor/useSpeciesEditorForm.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesHubBlocks.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesHubBlocks/otherBlocks.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesHubBlocks/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesHubBlocks/tasksBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMemo/inlineTokens.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMemo/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMemo/SpeciesMemoEditor.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMemo/SpeciesMemoList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMemo/useSpeciesMemoScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesMemoScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMigration/FooterActions.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMigration/MigrationPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMigration/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMigration/TargetSpeciesPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesMigration/useSpeciesMigration.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesMigrationModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/classNames.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/ClearedPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/ConfirmPress.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/EdgeReportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/FailurePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/FinishedReportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/format.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/LastNumbersPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/LastRunPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/lastRunRecord.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/outsideTools.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/OutsideToolsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/ProgressPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/RemoveSetPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/StorageStressHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/stressRows.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/types.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/useStorageStressRun.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/WorkspacePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/storageStress/WriteSetPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/StorageStressPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/StorageWarningBanner.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/suggestions/BacklogSectionsView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/suggestions/IdeaCaptureComposer.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/suggestions/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/suggestions/useSuggestionsBacklogScreen.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SuggestionsBacklogScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SyncConflictHarnessPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasks/TasksCsvImportCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasks/TasksPrintButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/TasksScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/index.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/OverdueTasksPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/RecurringChoreControls.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/SeasonalChecklistPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TaskFormSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TaskListPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TasksHeaderSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TasksScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TasksToolbar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/tasksScreen/TaskZoneFilter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/TeamworkViewerPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/TopMenu.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/UiItemSwitchesSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/unifiedBackupVault/shared.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/unifiedBackupVault/UnifiedBackupVaultCards.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/unifiedBackupVault/UnifiedBackupVaultCompareModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/unifiedBackupVault/UnifiedBackupVaultList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/unifiedBackupVault/useUnifiedBackupVaultController.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/UnifiedBackupVaultPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/VetPacketButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/Watermark.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WeightUnitSelect.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WelcomeBackPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/wipedStorageRecovery/sections.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/wipedStorageRecovery/shared.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/wipedStorageRecovery/useWipedStorageRecovery.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/WipedStorageRecoveryModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WithdrawalPoster.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WithdrawalPosterPluginProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/WoolHarvestPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WoolHarvestPanelPluginProps.ts` | Content-specific React screen, panel, or modal component. |

### Application Entry & Root Styles (`src/*`) (5)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/App.tsx` | Application root entry point or global stylesheet. |
| `src/index.css` | Application root entry point or global stylesheet. |
| `src/main.tsx` | Application root entry point or global stylesheet. |
| `src/sw.ts` | Application root entry point or global stylesheet. |
| `src/virtualModules.d.ts` | Application root entry point or global stylesheet. |
