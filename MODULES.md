# Current Modules Split: Framework / Non-Content-Specific vs. Content-Specific

Generated dynamically from `src/` via `npm run list:modules` (`src/domain/moduleCatalog.ts`).
Excludes `*.test.ts*` and `__tests__/` files.

## Summary

- **Total Non-Test Source Modules:** 503
- **Reusable Framework (non-content-specific):** 67 (13.3%)
  - Engine Foundation (`src/engine/`): 35
  - Non-Content Features (`src/features/`): 20
  - Reusable Utilities (`src/utils/`): 12
- **Content-Specific Modules:** 436 (86.7%)
  - Domain Engines (`src/domain/`): 255
  - App Composition & Configs (`src/app/`): 33
  - Storage Adapters & Workers (`src/storage/`): 30
  - Native Bridge (`src/native/`): 1
  - State Store Hook (`src/hooks/`): 52
  - UI Screens & Modals (`src/components/`): 61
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

## 1. Reusable Framework / Non-Content-Specific Modules (67)

### Engine Foundation (`src/engine/`, `@engine/*`) (35)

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
| `src/engine/sync/index.ts` | Content-agnostic engine primitive, codec, bridge, or storage foundation module. |

### Non-Content-Specific Feature Modules (`src/features/`, `@features/*`) (20)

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
| `src/features/ics-calendar/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/ocr-parser/ocrTextPipeline.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/index.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |
| `src/features/reminders/reminderSchedule.ts` | Isolated, content-agnostic reusable feature module (`IFeatureModule` / decoupled service). |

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

## 2. Content-Specific Modules (436)

### Domain Engines & Compatibility Facades (`src/domain/`) (255)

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
| `src/domain/breederShowcase.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/breedingCalendar.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/calendarExport.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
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
| `src/domain/imageOptimizationSpec.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/conflictResolver.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvColumnMapper.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/csvStarterTemplate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/herdBossImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/importerTypes.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pdfScanExtractor.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/pedigreeOcrParser.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/registry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/importers/universalPedigreeImporter.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvementRegistry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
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
| `src/domain/improvements/prose/index.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/rationales.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-01.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-02.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-03.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-04.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/registry-part-05.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/improvements/types.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/inputSanitization.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/journal.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/judgeNotebook.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/ledgerContract.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/mileageTaxLog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/milestones.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/models.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/moduleCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/namingPolicy.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/p2pSyncProtocol.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/pairingMatrix.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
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
| `src/domain/reportCatalog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/reportGenerators.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/sampleData.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/scheduler.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareablePedigreeCard.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/shareTargetInbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showDocuments.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/showResults.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/snapshotChecksum.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMemo.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/speciesMigration.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/suggestionsBacklog.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/supportBundle.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncAndExports.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncConflictExpiry.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncOutbox.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/syncRetention.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/taskMaster.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/themePalette.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/upgradeGate.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |
| `src/domain/woolFiber.ts` | Domain-specific business logic, catalog, or Alpha 2 compatibility facade. |

### Application Composition & Configs (`src/app/`, `@app/*`) (33)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/app/adminModuleReference.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalCsvConfig.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/animalProfileSchema.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/appConfig.interface.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/index.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ModuleHider.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/moduleHiderIds.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreeAppWiring.ts` | Sole composition root wiring content-agnostic `@engine/*` + `@features/*` to The Free Pedigree Project domain modules. |
| `src/app/pedigreeCalendarClient.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/pedigreePdfActions.ts` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/PlatformBridgeContext.tsx` | Application-level species/domain configuration or dependency-injection wiring. |
| `src/app/ports/backgroundFreezeCoordinator.ts` | Application-level species/domain configuration or dependency-injection wiring. |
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

### Content-Bound Storage Adapters & Workers (`src/storage/`) (30)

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
| `src/storage/offThreadWorkerClient.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfsStorage.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/opfsTempStream.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/p2pLanChannel.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/passphraseCrypto.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/pedigreeOcrScanner.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/photoHydration.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/pwaUpdateManager.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/reminderScheduler.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteIdbPersistence.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteMutationHelpers.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowMappers.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteRowWriters.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSchema.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/sqliteSnapshotReaders.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProbes.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/storageProtection.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/vetDocsFolder.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/weatherForecast.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webImageOptimizer.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |
| `src/storage/webSqliteAdapter.ts` | Legacy Pedigree-bound browser storage, sync, OCR, or worker adapter (Phase 3 target). |

### Content-Specific Native Shell Bridge (`src/native/`) (1)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/native/pedigreeBridge.ts` | Content-specific native Android/iOS WebView container bridge (`pedigreeNative`), consumed via `@engine/bridge` contracts. |

### Content-Specific State Controller Hook (`src/hooks/`) (52)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/hooks/useRouteChrome.ts` | Content-specific application state hook. |
| `src/hooks/useWorkspaceStore.ts` | Content-specific Zustand/React workspace state store orchestrating species isolation, breeding chore cascades, and persistence. |
| `src/hooks/workspaceStore/backupImportController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/backupReminder.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/entityCrudController.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/photoCacheBudget.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/restoreOrchestrator.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/slicePorts.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/speciesSelectors.ts` | Content-specific application state hook. |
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
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | Content-specific application state hook. |
| `src/hooks/workspaceStore/vaultSlice.tsx` | Content-specific application state hook. |
| `src/hooks/workspaceStore/workspaceRoutes.ts` | Content-specific application state hook. |

### Content-Specific UI Screens & Modals (`src/components/`) (61)

| Module Path | Purpose / Notes |
| --- | --- |
| `src/components/AboutModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminBuildStamp.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AdminScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AnimalPhotoGallery.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ArchivedHerdsModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/AsyncErrorToastHost.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BenchScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingCalendarPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/BreedingScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CalendarIntegrationModals.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CarrierTraitCombobox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ClientCrmScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CloudAppFolderSyncPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CoatExplorerSandbox.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColoredGenotypeDisplay.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ColorGeneticsNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/CrashErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentErrorBoundary.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DevelopmentScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/developmentScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/DeviceCapabilityCard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/DiagnosticsAndSupportPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/EconomicsLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ExternalImporterPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FacilityPenBoard.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FeedLedgerScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/FounderAndHeritabilityPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/GrowthAndSurvivalLab.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HealthReferencePanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HelpDocumentationModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/HerdScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/herdScreenStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/HomeSpeciesScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ImageCompressionNotice.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ImportExportHubScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/JournalScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/JudgeNotebookScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MarkdownLite.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/MileageTaxPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ModuleReferenceScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PairingComparisonMatrix.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeOcrScannerPanel.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PedigreeScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PrintPreviewModal.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PromptsDirectoryScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/PWAInstallButton.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/ReportsScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/RouteHeading.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SchedulerGantt.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SearchableParentPicker.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SettingsAndSyncScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesDashboardScreen.tsx` | Content-specific React screen, panel, or modal component. |
| `src/components/speciesDashboardStoreProps.ts` | Content-specific React screen, panel, or modal component. |
| `src/components/SpeciesEditorModal.tsx` | Content-specific React screen, panel, or modal component. |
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
