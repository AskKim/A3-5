# Current Modules Split: Framework / Non-Content-Specific vs. Content-Specific

Generated dynamically from `src/` via `npm run list:modules` (`src/domain/moduleCatalog.ts`).
Excludes `*.test.ts*` and `__tests__/` files.

## Summary

- **Total Non-Test Source Modules:** 1695
- **Reusable Framework (non-content-specific):** 71 (4.2%)
  - Engine Foundation (`src/engine/`): 37
  - Non-Content Features (`src/features/`): 22
  - Reusable Utilities (`src/utils/`): 12
- **Content-Specific Modules:** 1624 (95.8%)
  - Domain Engines (`src/domain/`): 1241
  - App Composition & Configs (`src/app/`): 37
  - Storage Adapters & Workers (`src/storage/`): 37
  - Native Bridge (`src/native/`): 1
  - State Store Hook (`src/hooks/`): 65
  - UI Screens & Modals (`src/components/`): 239
  - Root Entry & Styles (`src/`): 4

```bash
# Print live split module listing
npm run list:modules

# Regenerate MODULES.md from live src/ directory
npx tsx scripts/list-modules.ts --write

# Check zero content-named framework modules & MODULES.md sync
npx tsx scripts/list-modules.ts --check
```

---

## 1. Reusable Framework / Non-Content-Specific Modules (71)

### Engine Foundation (`src/engine/`, `@engine/*`) (37)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/engine/binaryEncoding.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/desktopBridgeAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/platformBridge.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/bridge/platformBridge.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/csvCells.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/codecs/textFormats.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/appConfig.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/boundedCache.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/crypto.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/deviceCapabilityProfile.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/genericRegistries.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/genericSync.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/jsonStream.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/pdfDocumentExtractor.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/qrCodec.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/randomToken.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/sanitization.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/primitives/themeColor.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/render/htmlDocument.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/browserProbes.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/browserStorageAdapters.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/crossTabSync.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/lanWebRtcTransport.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/lifecycleCoordinator.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/nativeBridgeStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/opfsStream.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/resilientStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/sqliteWasmStorageAdapter.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/storageAdapter.interface.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/storage/trackedTransaction.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |
| `src/engine/sync/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |

### Non-Content-Specific Feature Modules (`src/features/`, `@features/*`) (22)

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
| `src/features/ics-calendar/icsBuilder.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ics-calendar/icsReader.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ics-calendar/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/ocrTextPipeline.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/reminderSchedule.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/viewport/zoomFocalPoint.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |

### Reusable Content-Free UI & Runtime Utilities (`src/utils/`) (12)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/utils/canvasUtils.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/comboboxNav.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/es2018Shims.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/googleCalendarClient.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/lazyRoute.tsx` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/perfTiming.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useAccessibleDialog.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useAsyncSubmitLock.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useSpeciesReset.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/useVirtualWindow.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/webFileActions.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |
| `src/utils/webPdfActions.ts` | Content-free browser/React helper or hook extractable alongside engine packages. |

---

## 2. Content-Specific Modules (1624)

### Domain Engines & Compatibility Facades (`src/domain/`) (1241)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/domain/alerts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/alternativeCertificates.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/animalConflicts.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/archiveInspector.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupArchive.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupStatus.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/backupVault.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/batchPrint.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/bench.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binder.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/binderSections.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breederShowcase.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingCalendar.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportMatching.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportSample.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarImportSettings.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/carrierGenetics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/clientCrm.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/cloudAppFolderSync.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/csvExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/dataHealthCheck.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/deepLinkRoutes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/developmentGuardrails.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/deviceCapability.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/economicsLedger.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/encryptedExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/exporterTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/exporters/registry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/facilityBoard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/feedInventory.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/feedManufacturerDirectory.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/formatTags.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/geneticsEngine.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/growthAnalytics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/healthReference.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/humanAttentionRegister.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/imageOptimizationSpec.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importedAnimalCompleteness.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvColumnMapper.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvStarterTemplate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossNormalization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossRunState.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossTables.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/importerTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pdfScanExtractor.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeOcrParser.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/registry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/universalPedigreeImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvementClaims.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvementRegistry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-069.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-070.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-071.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-072.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-073.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-074.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-075.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-076.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-077.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-078.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-079.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-080.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-081.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-082.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-083.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-084.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-085.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-086.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-087.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-088.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-089.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-090.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-091.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-092.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-093.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-094.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-095.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-096.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-097.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-098.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-099.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-100.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-101.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-102.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-103.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-104.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-105.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-106.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-107.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-108.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-109.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-110.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-111.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-112.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-113.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-114.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-115.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-116.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-117.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-118.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-119.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-120.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-121.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-122.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-123.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-124.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-125.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-126.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-127.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-128.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-129.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-130.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-131.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-132.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-133.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-134.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-136.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-137.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-138.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-139.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-140.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-141.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-142.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-143.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-144.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-145.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-146.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-147.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-148.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-149.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-150.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-151.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-152.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-153.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-154.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-155.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-156.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-157.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-158.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-159.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-160.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-161.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-162.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-163.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-164.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-165.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-166.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-167.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-168.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-169.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-170.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-171.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-172.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-173.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-174.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-175.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-176.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-177.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-178.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-179.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-180.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-181.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-182.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-183.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-184.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-185.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-186.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-187.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-188.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-189.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-190.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-191.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-192.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-193.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-194.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-195.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-196.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-197.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-198.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-199.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-200.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-201.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-202.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-203.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-204.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-205.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-206.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-207.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-208.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-209.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-210.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-211.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-212.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-213.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-214.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-215.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-216.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-217.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-218.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-219.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-220.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-221.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-222.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-223.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-224.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-225.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-226.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-227.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-228.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-229.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-230.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-231.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-232.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-233.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-234.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-235.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-236.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-237.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-238.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-239.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-240.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-241.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-242.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-243.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-244.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-245.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-246.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-247.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-248.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-249.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-250.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-251.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-252.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-253.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-254.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-255.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-256.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-257.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-258.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-259.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-260.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-261.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-262.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-263.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-264.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-265.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-266.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-267.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-268.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-269.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-270.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-271.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-272.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-273.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-274.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-275.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-276.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-277.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-278.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-279.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-280.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-281.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-282.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-283.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-284.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-285.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-286.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-287.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-288.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-289.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-290.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-291.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-292.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-293.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-294.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-295.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-296.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-297.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-298.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-299.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-300.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-301.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-302.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-303.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-304.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-305.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-306.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-307.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-308.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-309.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-310.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-311.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-312.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-313.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-314.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-315.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-317.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-318.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-319.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-320.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-321.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-322.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-323.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-325.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-326.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-327.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-328.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-330.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-331.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-332.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-333.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-334.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-335.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-336.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-337.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-338.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-339.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-340.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-341.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-342.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-343.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-344.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-345.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-346.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-347.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-348.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-349.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-350.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-351.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-352.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-353.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-354.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-355.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-356.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-357.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-358.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-359.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-360.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-369.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-370.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-371.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-372.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-373.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-374.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-375.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-376.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-377.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-378.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-379.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-380.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-381.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-382.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-383.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-384.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-385.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-386.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-387.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-388.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-389.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-392.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-393.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-394.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-395.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-396.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-397.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-398.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-399.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-400.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-401.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-402.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-403.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-404.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-406.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-407.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-408.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-409.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-410.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-411.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-412.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-414.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-415.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-416.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-417.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-418.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-419.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-420.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-421.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-422.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-423.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-424.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-425.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-426.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-427.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-428.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-429.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-430.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-431.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-432.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-433.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-434.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-435.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-436.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-437.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-438.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-439.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-440.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-441.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-442.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-443.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-444.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-445.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-446.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-447.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-448.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-449.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-450.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-451.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-452.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-453.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-454.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-455.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-456.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-457.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-458.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-459.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-460.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-461.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-462.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-465.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-466.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-467.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-468.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-469.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-470.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-475.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-476.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-481.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-482.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-483.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-484.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-485.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-486.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-487.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-488.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-489.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-490.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-491.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-492.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-493.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-494.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-495.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-498.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-499.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-500.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-501.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-502.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-503.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-504.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-505.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-506.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-507.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-508.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-509.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-510.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-511.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-512.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-513.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-514.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-515.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-516.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-517.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-520.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-521.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-522.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-523.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-524.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-525.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-527.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-529.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-530.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-531.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-532.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-533.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-534.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-535.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-536.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-537.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-538.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-539.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-540.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-541.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-542.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-543.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-544.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-545.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-546.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-547.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-548.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-549.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-550.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-551.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-552.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-553.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-554.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-555.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-556.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-557.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-558.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-559.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-562.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-563.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-564.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-565.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-566.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-567.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-568.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-569.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-570.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-571.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-573.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-574.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-575.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-576.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-577.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-578.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-579.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-580.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-581.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-582.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-583.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-584.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-585.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-586.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-587.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-588.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-589.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-590.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-591.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-592.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-593.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-594.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-595.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-596.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-597.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-598.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-599.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-600.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-601.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-602.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-603.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-604.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-605.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-606.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-607.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-608.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-609.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-610.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-611.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-612.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-613.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-614.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-615.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-616.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-617.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-618.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-619.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-620.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-621.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-622.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-623.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/imp-624.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/entries/index.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/granularity.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-001.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-002.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-003.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-004.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-005.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-006.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-007.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-008.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-009.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-010.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-011.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-012.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-013.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-014.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-015.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-016.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-017.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-018.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-019.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-020.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-021.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-022.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-023.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-024.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-025.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-026.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-027.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-028.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-029.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-030.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-031.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-032.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-033.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-034.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-035.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-036.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-037.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-038.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-039.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-040.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-041.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-042.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-043.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-044.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-045.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-046.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-047.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-048.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-049.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-050.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-051.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-052.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-053.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-054.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-055.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-056.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-057.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-058.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-059.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-060.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-061.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-062.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-063.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-064.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-065.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-066.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-067.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-068.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-069.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-070.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-071.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-072.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-073.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-074.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-075.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-076.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-077.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-078.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-079.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-080.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-081.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-082.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-083.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-084.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-085.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-086.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-087.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-088.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-089.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-090.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-091.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-092.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-093.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-094.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-095.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-096.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-097.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-098.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-099.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-100.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-101.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-102.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-103.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-104.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-105.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-106.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-107.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-108.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-109.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-110.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-111.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-112.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-113.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-114.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-115.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-116.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-117.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-118.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-119.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-120.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-121.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-122.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-123.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-124.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-125.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-126.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-127.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-128.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-129.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-130.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-131.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-132.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-133.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-134.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-136.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-137.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-138.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-139.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-140.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-141.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-142.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-143.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-144.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-145.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-146.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-147.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-148.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-149.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-150.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-151.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-152.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-153.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-154.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-155.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-156.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-157.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-158.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-159.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-160.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-161.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-162.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-163.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-164.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-165.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-166.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-167.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-168.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-169.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-170.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-171.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-172.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-173.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-174.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-175.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-176.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-177.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-178.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-179.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-180.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-181.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-182.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-183.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-184.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-185.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-186.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-187.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-188.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-189.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-190.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-191.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-192.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-193.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-194.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-195.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-196.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-197.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-198.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-199.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-200.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-201.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-202.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-203.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-204.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-205.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-206.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-207.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-208.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-209.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-210.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-211.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-212.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-213.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-214.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-215.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-216.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-217.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-218.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-219.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-220.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-221.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-222.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-223.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-224.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-225.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-226.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-227.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-228.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-229.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-230.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-231.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-232.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-233.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-234.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-235.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-236.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-237.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-238.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-239.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-240.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-241.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-242.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-243.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-244.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-245.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-246.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-247.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-248.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-249.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-250.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-251.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-252.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-253.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-254.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-255.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-256.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-257.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-258.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-259.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-260.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-261.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-262.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-263.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-264.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-265.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-266.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-267.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-268.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-269.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-270.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-271.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-272.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-273.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-274.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-275.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-276.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-277.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-278.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-279.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-280.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-281.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-282.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-283.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-284.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-285.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-286.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-287.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-288.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-289.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-290.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-291.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-292.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-293.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-294.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-295.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-296.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-297.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-298.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-299.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-300.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-301.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-302.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-303.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-304.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-305.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-306.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-307.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-308.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-309.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-310.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-311.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-312.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-313.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-314.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-315.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-317.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-318.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-319.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-320.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-321.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-322.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-323.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-325.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-326.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-327.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-328.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-330.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-331.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-332.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-333.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-334.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-335.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-336.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-337.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-338.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-339.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-340.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-341.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-342.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-343.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-344.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-345.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-346.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-347.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-348.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-349.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-350.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-351.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-352.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-353.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-354.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-355.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-356.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-357.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-358.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-359.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-360.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-369.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-370.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-371.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-372.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-373.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-374.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-375.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-376.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-377.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-378.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-379.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-380.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-381.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-382.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-383.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-384.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-385.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-386.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-387.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-388.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-389.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-392.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-393.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-394.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-395.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-396.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-397.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-398.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-399.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-400.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-401.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-402.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-403.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-404.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-406.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-407.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-408.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-409.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-410.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-411.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-412.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-414.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-415.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-416.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-417.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-418.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-419.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-420.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-421.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-422.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-423.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-424.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-425.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-426.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-427.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-428.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-429.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-430.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-431.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-432.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-433.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-434.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-435.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-436.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-437.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-438.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-439.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-440.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-441.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-442.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-443.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-444.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-445.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-446.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-447.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-448.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-449.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-450.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-451.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-452.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-453.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-454.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-455.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-456.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-457.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-458.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-459.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-460.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-461.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-462.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-465.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-466.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-467.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-468.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-469.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-470.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-475.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-476.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-481.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-482.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-483.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-484.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-485.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-486.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-487.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-488.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-489.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-490.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-491.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-492.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-493.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-494.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-495.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-498.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-499.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-500.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-501.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-502.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-503.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-504.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-505.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-506.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-507.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-508.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-509.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-510.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-511.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-512.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-513.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-514.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-515.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-516.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-517.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-520.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-521.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-522.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-523.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-524.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-525.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-527.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-529.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-530.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-531.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-532.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-533.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-534.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-535.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-536.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-537.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-538.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-539.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-540.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-541.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-542.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-543.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-544.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-545.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-546.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-547.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-548.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-549.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-550.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-551.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-552.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-553.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-554.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-555.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-556.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-557.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-558.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-559.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-562.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-563.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-564.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-565.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-566.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-567.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-568.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-569.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-570.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-571.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-573.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-574.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-575.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-576.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-577.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-578.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-579.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-580.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-581.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-582.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-583.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-584.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-585.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-586.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-587.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-588.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-589.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-590.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-591.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-592.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-593.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-594.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-595.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-596.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-597.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-598.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-599.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-600.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-601.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-602.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-603.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-604.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-605.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-606.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-607.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-608.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-609.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-610.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-611.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-612.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-613.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-614.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-615.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-616.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-617.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-618.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-619.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-620.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-621.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-622.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-623.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/imp-624.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/prose/index.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/rationales.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-01.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-02.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-03.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-04.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registryBudget.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/topics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/types.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/inputSanitization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/journal.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/judgeNotebook.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ledgerContract.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/mileageTaxLog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/milestones.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models/clientRecords.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/moduleCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/namingPolicy.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/onboarding.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/p2pSyncProtocol.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pairingMatrix.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pdfDocument.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdf/pdfPrimitives.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pdfExporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeAnalysis.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeAnalytics.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreeCalculator.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pedigreePrintStyles.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/photoMaintenance.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/planClaims.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/promptRegistry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/promptsCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/qrCode.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/releaseCopyAudit.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/exportFormats.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reportContext.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reportHelpers.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/birthCalendarReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/breedingReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/crmReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/economicsReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/healthReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/incomeReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/rosterReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/stockReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reports/weightReports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators/reportTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/routePaths.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/scheduler.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareablePedigreeCard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareTargetInbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareTargetIntake.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showDocuments.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showResults.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/snapshotChecksum.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMemo.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMigration.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/suggestionsBacklog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/supportBundle.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports/thermalCageCard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncConflictExpiry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/conflictTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/diffing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox/merge.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncRetention.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskMaster.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/themePalette.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/upgradeGate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/woolFiber.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/workspaceBackupParsing.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |

### Application Composition & Configs (`src/app/`, `@app/*`) (37)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/app/adminModuleReference.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalCsvConfig.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalProfileSchema.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/appConfig.interface.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/devHmrClientStub.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/index.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleChangelog.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ModuleHider.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleHiderIds.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleSharedCode.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreeAppWiring.ts` | Sole composition root wiring content-agnostic `@engine/*` + `@features/*` to The Free Pedigree Project domain modules. |
| `src/app/pedigreeCalendarClient.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreePdfActions.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/PlatformBridgeContext.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/backgroundFreezeCoordinator.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/cloudAppFolderSync.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/deviceCapabilityDetector.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/diagnostics.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/feedTagOcr.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/ideasBacklog.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/imageOptimizer.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/incomingFile.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/installPrompt.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/localSyncChannels.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/offThreadWorkerClient.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/opfsStorage.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/p2pLanChannel.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/passphraseCrypto.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/pedigreeOcrScanner.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/photoHydration.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/pwaUpdateManager.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/reminders.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/storageProbes.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/storageProtection.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/vetDocsFolder.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/weatherForecast.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/webSqliteMaintenance.ts` | Application-level species/domain configuration or dependency-injection wiring. |

### Content-Bound Storage Adapters & Workers (`src/storage/`) (37)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/storage/archiveAndImport.worker.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/backgroundFreezeCoordinator.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/capturedIdeasStore.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/cloudAppFolderSync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/crashLogger.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/deviceCapabilityDetector.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/feedTagOcr.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/localSyncChannels.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/ocrEngineAssets.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/offThreadWorkerClient.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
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
| `src/storage/sqliteRowWriters.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSchema.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSnapshotReaders.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProbes.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/themeColorSync.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/vetDocsFolder.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/weatherForecast.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webImageOptimizer.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteEntityWrites.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqlitePhotoReads.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteRuntime.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteSchema.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |

### Content-Specific Native Shell Bridge (`src/native/`) (1)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/native/pedigreeBridge.ts` | Content-specific native Android/iOS WebView container bridge (`pedigreeNative`), consumed via `@engine/bridge` contracts. |

### Content-Specific State Controller Hook (`src/hooks/`) (65)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/hooks/useKeyboardInset.ts` | Content-specific application state hook. |
| `src/hooks/useLastRouteMemory.ts` | Content-specific application state hook. |
| `src/hooks/useRouteChrome.ts` | Content-specific application state hook. |
| `src/hooks/useWorkspaceStore.ts` | Content-specific Zustand/React workspace state store orchestrating species isolation, breeding chore cascades, and persistence. |
| `src/hooks/workspaceStore/backupImportController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupReminder.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionActionDeps.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionBackupImportActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionClientRegisterActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionCrmReminderActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionFinanceActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/collectionLogActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/deepLinkRouteNotice.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/entityCrudController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/photoCacheBudget.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/restoreOrchestrator.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/slicePorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesSelectors.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/startupSchemaNotice.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storeFacades.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storeNoticeActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/storePorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncConflictSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/syncStateSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useAnimalsCrud.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupExports.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupFileTransfers.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBackupReminderActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBreeding.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useBreedingAndTasks.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCareLogActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCloudSyncActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useCollectionActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useEntityAdapters.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useIdleMaintenance.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useOpfsArchiveOffload.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useOpfsVaultActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePedigreeLookup.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePhotoCache.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/usePhotoMutations.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useReservationSale.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useRollingBackupActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSettingsActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useShowAndFeedActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSnapshotReload.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesOrdering.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesProfileActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesProfileWrites.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSpeciesSelection.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useStorageStatus.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncConflictDismissal.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncConflictResolution.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useSyncOutbox.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/vaultSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceRoutes.ts` | Content-specific application state hook. |

### Content-Specific UI Screens & Modals (`src/components/`) (239)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/components/AboutModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminBuildStamp.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorArchivePrompt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorPhotoSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/AnimalEditorSpeciesFields.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/animalEditor/useAnimalEditorForm.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalPhotoGallery.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ArchivedHerdsModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AsyncErrorToastHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BenchScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingLabsPanels.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/BreedingLedgerSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/GeneticsBreakdownSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/LitterOutcomeModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/PairingLoggerSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/breeding/useBreedingBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingCalendarPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarImportModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarIntegrationModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CarrierTraitCombobox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientCrmHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ClientsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CompleteSaleDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/crmSelectors.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/crmTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/CrmWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/PaymentDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ReservationFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/ReservationsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/WaitlistFormDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/client-crm/WaitlistTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ClientCrmScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CloudAppFolderSyncPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CoatExplorerSandbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColoredGenotypeDisplay.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColorGeneticsNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CrashErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/CapabilityMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/ConsoleWorkspaceTabs.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/DestructiveResetLab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/DevelopmentHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/developmentTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/HostTelemetryStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/LogsSupportWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/MaintenanceWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/runtimeBrowserMatrix.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/development/RuntimeSyncWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/development/StorageWorkspace.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/developmentScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DeviceCapabilityCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsLogViewer.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsMetricsCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsRetentionCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsStorageCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/DiagnosticsSupportExportCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/diagnosticsTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/diagnostics/useDiagnosticsBindings.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DiagnosticsAndSupportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DialogShell.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/EconomicsHeaderBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/EconomicsModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ledgerDrafts.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/LedgerTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ProcessingTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/economics/ProjectsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/EconomicsLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ArchiveStagingSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ExternalImporterHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/externalImporterTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportCommitSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportMappingSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportPreviewSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/ImportReviewSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/PlatformSpeciesSelector.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/external-importer/useExternalImporterBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ExternalImporterPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenAssignment.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/facility/FacilityPenEditDraft.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FacilityPenBoard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerAllocationsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBatchModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerInventoryTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/feedLedgerTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/feed-ledger/useFeedLedgerBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FeedLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FounderAndHeritabilityPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GettingStartedScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GrowthAndSurvivalLab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HealthReferencePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HelpDocumentationModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/AnimalProfileView.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdBatchPrintPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdBulkActionBar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdCareJournal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdCarrierFilter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdLegLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdListCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdModalSuspenseBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/HerdOverlays.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/herdSelectors.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/useHerdFilterState.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/herd/WeightTrendSvg.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HerdScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herdScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HomeSpeciesScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubBackupPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubImportsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/HubSyncPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubBackupActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/hub/useHubImportActions.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HumanAttentionRegisterPage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ImageCompressionNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/importExport/ExportersSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ImportExportHubScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/importExportHubStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/JournalScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeAssignmentModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeClubModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeClubsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeContractsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeExpenseModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeExpensesTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/judgeNotebookTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgePrintPreviews.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/JudgeShowsTab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/judge/judgeStatusTone.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/JudgeNotebookScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MarkdownLite.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MileageTaxPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleReferenceScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PairingComparisonMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/BlankTemplatePrintPreview.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeBreadcrumb.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeCanvas.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeControlsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeEmptyState.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeFounderAnalytics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeLinkParentDialog.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/PedigreeOffspringStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/pedigreeTypes.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeOcrScannerPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/BatchPrintPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/BinderOptionsPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PedigreeStylePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewNotices.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewStage.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/PreviewToolbar.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/print-preview/printPreviewTypes.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/printPreviewGestures.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/PrintPreviewModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PromptsDirectoryScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PWAInstallButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ReportsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/RouteHeading.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/admin.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/bench.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/breeding.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/crm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/dashboard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/development.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/economics.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/feed.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/herd.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/home.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/importExport.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/index.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/journal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/judge.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/memo.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/modules.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/pedigree.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/prompts.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/reports.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/settings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/suggestions.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/routes/types.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SampleDataNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SchedulerGantt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SearchableParentPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/AppearanceSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/BackupInstallShortcutsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/CalendarSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/IdentitySection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/SettingsOverviewPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/settingsSyncTypes.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/SpeciesStandardsSection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/StorageMemorySection.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SettingsAndSyncScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/settingsScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/ShellModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CageOccupantChips.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CagesNewCageForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/CertificateLightbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/NewTaskForm.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesCagesList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesFeedBlock.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesPulseStrip.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowEditorHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowFooter.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowsHeader.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowsList.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/TaskCheckoffTray.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboard/TaskRowChrome.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesDashboardScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboardStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesHubBlocks.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesMemoScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesMigrationModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SuggestionsBacklogScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/UnifiedBackupVaultPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WipedStorageRecoveryModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/WoolHarvestPanel.tsx` | Content-specific React screen, panel, or modal component. |

### Application Entry & Root Styles (`src/*`) (4)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/App.tsx` | Application root entry point or global stylesheet. |
| `src/index.css` | Application root entry point or global stylesheet. |
| `src/main.tsx` | Application root entry point or global stylesheet. |
| `src/sw.ts` | Application root entry point or global stylesheet. |
