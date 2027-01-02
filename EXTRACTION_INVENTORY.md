# Extraction Inventory: Framework vs. Domain Modularity

**Date:** 2026-12-24 — header refreshed to the extracted engine and current catalog counts  
**Target Architecture:** Alpha 3 Three-Layer Modularity (`@engine/*`, `@features/*`, `@app/*`) — baseline lock  
**Status:** 100% non-test file classification across `src/domain/`, `src/features/`, `src/app/`, `src/storage/`, and `src/utils/`; boot-entry lock verified; zero domain terms in shared/reusable modules; zero component→storage runtime edges; the engine, features and utils now live in `packages/engine/` (extracted to `AskKim/offline-pwa-engine` at `c169fd1`, published as npm `0.1.0-alpha.5`), and they name no domain/app/storage/hooks/components code in sources or tests. The tree it classifies is the one `npx tsx scripts/list-modules.ts --check` renders: 111 framework/non-content modules and 1045 content-specific ones (1156 total), all accounted for here and in `MODULES.md`.

---

## 0. Phase 1 Audit & Plan Reconciliation

### 0.1 Temporary Plan Cleanup Note
- Completed temporary root plan files (the hygiene, modularity and module-scaffold plans) were removed after all hygiene, decoupling, wrapper contract, and isolated core verification gates passed.

### 0.2 Boot-Entry Lock Baseline (Read-Only Checksums)
The following startup/entry files are locked during the modularity pass to preserve active boot testing and ES2018 boot stability:
- `src/main.tsx` — SHA-256: `b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc`
- `src/App.tsx` — SHA-256: `6dcaf30d07e0be229fffce453c737dc892d699e7665f69bddb8800b7079c70b0`
- `index.html` — SHA-256: `f1315fbddec105706f5aa28cccb939499e606b475bc0e91fdda43d6b79f041c2`
### 0.3 Build & Test Configuration Parity Audit (Read-Only Verified)
- `tsconfig.json`: `"target": "ES2018"`, `"lib": ["ES2018", ...]`, `"exclude": ["dist", "import"]`, path aliases `@engine/*`, `@features/*`, `@app/*` active.
- `tsconfig.engine.json`: Isolated ES2018 verification profile (`npm run verify:engine`) compiling strictly `extractable-engine`, `extractable-feature`, and `extractable-ui-util` with zero domain/app/storage dependencies.
- `vite.config.ts`: `importFolderGuardPlugin()` blocks `/import/` resolution and dev HTTP serving, `server.fs.deny` includes `'import'` and `'import/**'`, `build.target` targets `['es2018', 'chrome68', 'safari12', 'firefox63', 'edge79']`.
- `vitest.config.ts`: `test.exclude` excludes `'import/**'` and `'android-wrapper/**'` with matching `@engine`, `@features`, and `@app` aliases.

### 0.4 Classification Legend
- `extractable-engine` — Zero domain terms, zero `@features/*`/`@app/*`/`components`/`hooks`/`storage` imports; ready for future standalone `engine` (`/engine`) extraction.
- `extractable-feature` — Self-contained reusable feature module in `src/features/`; zero domain terms and zero sibling feature or `@app/*` imports.
- `extractable-ui-util` — Reusable browser/React utility in `src/utils/` with domain-agnostic logic and parameterized defaults.
- `pedigree-domain` — Livestock/pedigree domain logic, Alpha 2 compatibility facades, application composition wiring, or legacy browser storage modules scheduled for later phases.

---

## 1. `src/engine/` & `src/domain/` File-by-File Inventory (319 Non-Test Files: 62 in `src/engine/`, 257 in `src/domain/`)


Entry and prose modules are one group bullet per family in §1.3, so adding an improvement entry updates one count and never grows this list.
Note: `src/engine/` now lives in `AskKim/offline-pwa-engine`, so these numbers describe this list's snapshot rather than a folder in A3-5.
### 1.1 Content-Agnostic Engine Modules (`extractable-engine` — 62 files in `src/engine/`; the two `src/domain/` compatibility shims were retired in IMP-142)
- `src/engine/binaryEncoding.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/desktopBridgeAdapter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/desktopSandboxClient.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/nativeOAuth.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/platformBridge.interface.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/bridge/platformBridge.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/archiveAndCsvUtils.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/contentCodec.interface.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/csvCells.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/icsStamp.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/codecs/textFormats.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/importMetaEnv.d.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/appConfig.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/boundedCache.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/browserRuntimeSurfaces.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/canvasAreaClamp.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/crypto.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/deviceCapabilityProfile.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/deviceCapabilityTiers.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/diagnosticSink.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/engineEventBus.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/genericRegistries.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/genericSync.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/jsonStream.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/localDate.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/pdfDocumentExtractor.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/qrCodec.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/qrDecoder.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/qrMask.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/qrPayloadBudget.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/randomToken.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/sanitization.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/themeColor.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/primitives/weightUnits.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/render/htmlDocument.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/render/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/render/pdfWriter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/browserProbes.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/browserStorageAdapters.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/crossTabSync.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/lanWebRtcTransport.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/lifecycleCoordinator.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/nativeBridgeStorageAdapter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/opfsSahPoolProbe.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/opfsStream.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/resilientStorageAdapter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/schemaMigrator.interface.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/sqliteOpfsVfsAdapter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/sqliteOpfsVfsLoader.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/sqliteWasmStorageAdapter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/storageAdapter.interface.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/storageKeyFilter.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/storageNamespace.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/storageWatch.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/storage/trackedTransaction.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/sync/cloudSyncProvider.interface.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
- `src/engine/sync/index.ts` — `extractable-engine` — Content-agnostic engine primitive, codec, bridge, or storage foundation module.
### 1.2 Alpha 2 Compatibility Facades in `src/domain/` (`pedigree-domain` — 21 files)

- `src/domain/humanAttentionRegister.ts` — `pedigree-domain` — The owner's attention register: rows in one JSON data file (`humanAttentionRegister.data.json`), each anchored to the file and substring that make it true. Consumed by `HumanAttentionRegisterPage` and gated by `scripts/verify-human-register.ts`.

These files preserve 100% of Alpha 2 public exports and domain defaults while delegating engine algorithms to `@engine/primitives/*`:
- `src/domain/archiveInspector.ts` — `pedigree-domain` — Delegates set impact math to `@engine/primitives/genericSync`.
- `src/domain/deviceCapability.ts` — `pedigree-domain` — Delegates hardware/browser classification and gates to `@engine/primitives/deviceCapabilityProfile`.
- `src/domain/encryptedExport.ts` — `pedigree-domain` — Delegates envelope validation, ZIP wrapping, and extraction to `@engine/primitives/crypto`.
- `src/domain/exporters/exporterTypes.ts` — `pedigree-domain` — Binds `GenericExporterDescriptor` to Pedigree snapshot payloads.
- `src/domain/exporters/registry.ts` — `pedigree-domain` — Delegates exporter catalog/registry mechanics to `@engine/primitives/genericRegistries`.
- `src/domain/exporters/registry/shared.ts` — `pedigree-domain` — Pure helpers (`getLocalDateSlug`, `buildCsvDocument`) and shared types for the exporter registry split.
- `src/domain/exporters/registry/builtinExporters.ts` — `pedigree-domain` — Thin entry for `BUILTIN_NON_NATIVE_EXPORTERS` and `PLANNED_EXTERNAL_SCHEMA_TARGETS`; bodies live in `builtinExporterBodies.ts`.
- `src/domain/exporters/registry/catalog.ts` — `pedigree-domain` — Exporter catalog, plugin descriptors, and run helpers (`buildExporterCatalog`, `EXTERNAL_EXPORTERS`, `getExternalExporterById`, etc.).
- `src/domain/importers/importerTypes.ts` — `pedigree-domain` — Binds `GenericPlatformImporter` to Pedigree import previews.
- `src/domain/importers/pdfScanExtractor.ts` — `pedigree-domain` — Delegates PDF extraction to `@engine/primitives/pdfDocumentExtractor`.
- `src/domain/importers/quickFileConverter.ts` — `pedigree-domain` — Converts an outside file to a herd table in memory without saving.
- `src/domain/importers/registry.ts` — `pedigree-domain` — Delegates importer registry mechanics to `@engine/primitives/genericRegistries`.
- `src/domain/inputSanitization.ts` — `pedigree-domain` — Re-exports pure primitives from `@engine/primitives/sanitization` plus domain record sanitizers.
- `src/domain/p2pSyncProtocol.ts` — `pedigree-domain` — Delegates P2P wire/signal codecs to `@engine/primitives/genericSync`.
- `src/domain/shareTargetInbox.ts` — `pedigree-domain` — Cache API key layout where the service worker parks a share-sheet POST until the import hub collects and clears it (IMP-199).
- `src/domain/shareTargetIntake.ts` — `pedigree-domain` — Decides what a share-target POST keeps, names why it refused the rest, and prints the one sentence the worker logs and the page records (IMP-443).
- `src/domain/deepLinkRoutes.ts` — `pedigree-domain` — Allowlist and guard for `?route=` deep links, shared by the boot landing branch and the Android `OPEN_ROUTE` handler (IMP-179).
- `src/domain/routePaths.ts` — `pedigree-domain` — The prerendered path for each deep-linkable screen and the reverse lookup the boot resolver and the offline worker share (IMP-417).
- `src/domain/qrCode.ts` — `pedigree-domain` — Delegates QR matrix/SVG and URL helpers to `@engine/primitives/qrCodec`.
- `src/domain/syncOutbox.ts` — `pedigree-domain` — Delegates outbox ops, LWW comparison, and field diffing to `@engine/primitives/genericSync`.
- `src/domain/syncRetention.ts` — `pedigree-domain` — Pure age-plus-cap retention policy for the sync operation log.
- `src/domain/syncConflictExpiry.ts` — `pedigree-domain` — Pure retention planner for the resolved sync-conflict review log.
- `src/domain/snapshotChecksum.ts` — `pedigree-domain` — Canonical snapshot SHA-256 (payload/order normalized) behind restore checksum verification.
- `src/domain/themePalette.ts` — `pedigree-domain` — Delegates palette math and CSS variable generation to `@engine/primitives/themeColor`.

### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 237 files)
- `src/domain/adminPluginTypes.ts` — `pedigree-domain` — Plain host-prop contracts (`AdminPluginProps` and service slices) shared by the Admin screens and `adminViewHost`.
- `src/domain/adminQuickAdd.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alerts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts/earNumberTattooCollisions.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts/breedingLitter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts/workspaceAnalysisImport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts/concurrentEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalUsage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaBreeds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaIdentity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupDrillStamps.ts` — `pedigree-domain` — Backup Health Drill stamp storage on this device, split from `snapshotCompare.ts` so the vault panel reads and clears stamps without loading the compare code.
- `src/domain/backupDrillReminder.ts` — `pedigree-domain` — Pure helpers for the WO-55 monthly Backup Drill reminder: 30-day UTC threshold, 7-day snooze and safe snooze storage.
- `src/domain/backupArchive/archiveBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive/archiveShared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive/parseMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive/photoEntries.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive/streamingZip.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive/types.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupIntegrity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupTimestampSlug.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVault.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge/exportCanary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge/coldStoreBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge/coldStoreBundleUnpack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge/restoredBundleMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderDividerTabs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/documents.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/batchPrintMarkup.ts` — `pedigree-domain` — Static HTML/CSS templates and the compact 3-generation table builder for batch-print documents.
- `src/domain/batchPrint/fileName.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/generate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/index.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/layouts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint/options.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bench.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections/animalDossiers.ts` — `pedigree-domain` — Per-animal binder dossiers: pedigree, profile and genetics, health and litters, shows, photos and notes.
- `src/domain/binderSections/coverPage.ts` — `pedigree-domain` — Binder cover page: herd totals, workspace standards and breeder transfer certification.
- `src/domain/binderSections/emptyDossierFallback.ts` — `pedigree-domain` — Binder empty-scope notice when the selected scope holds no animals.
- `src/domain/binderSections/shared.ts` — `pedigree-domain` — Shared binder code used by more than one section: photo payload pick, multiline HTML escape, unit labels, pedigree table HTML and document stylesheet.
- `src/domain/binderSections/speciesOverview.ts` — `pedigree-domain` — Binder species overview: herd index, care milestones, species memo, cage directory and shows.
- `src/domain/binderSections/types.ts` — `pedigree-domain` — Public binder section types: paper mode, options, resolved palette, related-animal entries, kinship summary and context.
- `src/domain/bodyConditionScale.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bootEntryLocks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcaseContent.ts` — `pedigree-domain` — Breeder showcase content and style template builders split from `breederShowcase.ts`.
- `src/domain/buyerMessageTemplates.ts` — `pedigree-domain` — Pure buyer message templates (WO-94): placeholder filling, UTC pickup-date checks, sms:/mailto: links and safe template storage.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingPairingEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingTickSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedSpelling.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bulkHerdUpdates.ts` — `pedigree-domain` — Pure, deterministic patch builders for the bulk herd actions: assign a cage, set a status or the For Sale flag, and log one care or weight entry per animal.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport/taskTitlesAndDeepLinks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport/taskIcsBuilder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport/googleCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport/multiSpeciesAgenda.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport/genericIcs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportApply.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportMatching.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSample.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSettings.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportTasks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/shared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/carrierDisclosures.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/coatClearances.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/lineage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/pairingRisk.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/herdFilter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics/pedigreeSubjectGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm/shared.ts` — `pedigree-domain` — Shared types, imports and label helpers for the client CRM split.
- `src/domain/clientCrm/reservations.ts` — `pedigree-domain` — Reservation financial evaluation and suggested agreement number.
- `src/domain/clientCrm/reminders.ts` — `pedigree-domain` — CRM follow-up reminder evaluation.
- `src/domain/clientCrm/waitlist.ts` — `pedigree-domain` — Waitlist match finding.
- `src/domain/clientCrm/csv.ts` — `pedigree-domain` — Client, waitlist and reservation CSV formatters.
- `src/domain/clientCrm/agreement.ts` — `pedigree-domain` — Sales agreement HTML generation.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreGlossary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/csvExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck/shared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck/animalStructureIssues.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck/recordIntegrityIssues.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck/report.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck/repair.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/displayPrefs.ts` — `pedigree-domain` — Local display preferences and privacy-blur masking helper.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/economicsLedger/feed.ts` — `pedigree-domain` — Feed allocation cost helpers (split from `economicsLedger.ts`).
- `src/domain/economicsLedger/margins.ts` — `pedigree-domain` — Per-animal and per-litter profit margins (split from `economicsLedger.ts`).
- `src/domain/economicsLedger/output.ts` — `pedigree-domain` — CSV/HTML output formatters (split from `economicsLedger.ts`).
- `src/domain/economicsLedger/shared.ts` — `pedigree-domain` — Shared types and helpers (split from `economicsLedger.ts`).
- `src/domain/economicsLedger/summaries.ts` — `pedigree-domain` — Species, processing and youth-project summaries (split from `economicsLedger.ts`).
- `src/domain/engineNamePolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/exporters/exporterLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedShoppingList.ts` — `pedigree-domain` — Pure feed-run shopping list builder combining low-stock feed batches and pinned Memo Pad items (WO-119).
- `src/domain/feedBurnRate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/formatTags.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/founderDiversityLabel.ts` — `pedigree-domain` — Plain-English founder diversity label for a candidate pairing (WO-104).
- `src/domain/freshShellReloadKeys.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/fullBinderPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/gcApplicationPacket.ts` — `pedigree-domain` — Pure Grand Champion application packet helper (WO-107 Slice A): animal summary, three leg lines, full-size certificate photo references and a plain-English readiness result that invents nothing.
- `src/domain/genetics/alleleInference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/genotypeParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/pairingSimulation.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/speciesSpecs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/grandChampionLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/shared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/dayMath.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/survival.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/growthSeries.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/chartModel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics/formatting.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthTargetStatus.ts` — `pedigree-domain` — Pure growth target curve status check (WO-103).
- `src/domain/handoverPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReferenceConcerns/shared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReferenceConcerns/vetDocsFolder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReferenceConcerns/vetDocsReminder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReferenceConcerns/wikiReferences.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReferenceConcerns/wikiSources.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/conflictResolution.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/contradictionBuilder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/pedigreeLinkSanitization.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/preexistingMatchIndex.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver/sampleParentImport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvDateWindow.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeRowReader.ts` — `pedigree-domain` — Multi-generation CSV row reader and cell parsers for the universal pedigree importer.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Starter CSV template generator and starter-header matcher; the unused community starter-pack parser and validation helpers were removed.
- `src/domain/importers/evans/evansImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/evans/evansPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/evans/evansReader.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/evans/evansWriter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/evans/evansXml.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/herdBossImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/herdBossNormalization.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/herdBossRunState.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/herdBossSecondaryAndPhotos.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/herdBossTables.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/kindlingCsvImport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeImportEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeImportEngine/shared.ts` — `pedigree-domain` — Shared imports for the pedigree import engine concerns.
- `src/domain/importers/pedigreeImportEngine/textParsing.ts` — `pedigree-domain` — Text parsing helpers (name match, show lines, ancestor cells, sex, species).
- `src/domain/importers/pedigreeImportEngine/types.ts` — `pedigree-domain` — IDs and shared types (entity id, parsed cell meta, scope, state).
- `src/domain/importers/pedigreeImportEngine/state.ts` — `pedigree-domain` — Import state factory and parent-link bookkeeping.
- `src/domain/importers/pedigreeImportEngine/preview.ts` — `pedigree-domain` — Preview builders and merge.
- `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/sharedImportReaders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/taskCsvImport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/interruptedActionNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journal.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journalOnThisDay.ts` — `pedigree-domain` — Pure "On This Day" journal flashback finder and safe guarded photo-attachment storage helpers (WO-111 Slice A).
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/linebreedingMap.ts` — `pedigree-domain` — Shared-ancestor linebreeding map calculations behind the hidden Linebreeding Map view.
- `src/domain/litterGrowthRace.ts` — `pedigree-domain` — Pure 4/6/8-week litter growth race helper for WO-105.
- `src/domain/showTableCard.ts` — `pedigree-domain` — Pure Show-Table Mode card helper for WO-106: ear number, class, variety, sex, weight and placement state, with UTC YYYY-MM-DD date maths and no invented values.
- `src/domain/showHoldStatus.ts` — `pedigree-domain` — Pure show-hold warning helper for WO-108: validates one hold, finds active holds with UTC YYYY-MM-DD date maths, and builds the plain-English warning line for the Pairing Logger.
- `src/domain/showClassTransitions.ts` — `pedigree-domain` — Pure show class age-out transition helper (WO-110): computes Junior/Intermediate change dates from a birth date and lists upcoming transitions within a window.
- `src/domain/litterKitCount.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/lostAndFound.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/milestones.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/animalEditorGuards.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/barnClimate.ts` — `pedigree-domain` — UI-free barn temperature log and user-set alert threshold record types.
- `src/domain/models/breedingDateRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/breedingOutcomePatch.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/animalStatusQueries.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/carrierTraits.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/clockAndIds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/dates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/displayText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/formDrafts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/sampleData.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/schemaAndSnapshots.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/sessionPosition.ts` — `pedigree-domain` — Remembers the last screen, animal and scroll for a day.
- `src/domain/models/helpers/smallHelpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/species.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/speciesRecordCounts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/statusEnums.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers/weights.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/herdRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/ledgerAndModules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/primitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/settingsAndSpecies.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesAgeBounds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPack.interface.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPresets.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/weightInput.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/morningBarnBriefing.ts` — `pedigree-domain` — Pure text builder for the Morning Barn Briefing, reusing the existing task, litter, withdrawal-hold and backup selectors.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/onboarding.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/ownershipAttribution.ts` — `pedigree-domain` — Co-ownership, lease and stud-service attribution formatter with real-date validation (WO-69).
- `src/domain/pairingLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/blankPedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/breedingCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/htmlDocumentPdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfDocument.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfPrimitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/shared.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/bytesWriter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/pageOps.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/cellLayout.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/renderHelpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf/pdfObjects.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/petBirthCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/printPageFill.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfPrintability.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAncestorCell.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator/coiRisk.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator/cycleAndAncestorAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator/pedigreeCompletenessAndHerdMap.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator/pedigreeSlotsAndSheet.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator/speciesCoiEvaluator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeDepthRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoCompare.ts` — `pedigree-domain` — Pure Before & After photo compare helpers: oldest-to-newest order, UTC day gap and honest missing-date labels.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoWatermark.ts` — `pedigree-domain` — Optional photo watermark label and overlay HTML helper (WO-64).
- `src/domain/printCardTranslations.ts` — `pedigree-domain` — Static print-only English, Spanish, French and German labels for pedigree and sale cards.
- `src/domain/printPageBox.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/readOnlySafeMode.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/descendantTree.ts` — `pedigree-domain` — Builds the bounded descendant tree and print poster document for one animal.
- `src/domain/rescueBundleManifest.ts` — `pedigree-domain` — Read-only Rescue Bundle manifest, text redaction and deterministic zip builder (WO-57).
- `src/domain/reportCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/exportFormats.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reportContext.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reportHelpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/birthCalendarReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/breedingReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/crmReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/economicsReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/healthReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/incomeReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/rosterReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/stockReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reports/weightReports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/reportGenerators/reportTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleData.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleData/buildFullPredefinedSampleSnapshot.ts` — `pedigree-domain` — Builds the full initial workspace snapshot seeded with every predefined species.
- `src/domain/sampleData/buildSampleDataForSpecies.ts` — `pedigree-domain` — Builds the complete sample herd bundle for one species: animals, cages, breedings, tasks and logs.
- `src/domain/sampleData/filterSampleBundleForReload.ts` — `pedigree-domain` — Filter for reloading a sample bundle without overwriting edited seed rows; keeps a keeper memo.
- `src/domain/sampleData/sampleAncestors.ts` — `pedigree-domain` — Sample animal parameters, seed bundle shape and the archived ancestor builder.
- `src/domain/sampleData/samplePhoto.ts` — `pedigree-domain` — Inline 96×128 PNG sample photo data URL and its byte size.
- `src/domain/saleSheetExport.ts` — `pedigree-domain` — Offline sale-ready showcase sheet HTML builder for 2 to 8 selected animals (WO-73).
- `src/domain/sampleData/seedSpecs.ts` — `pedigree-domain` — Sample herd seed specifications: species, breeds, varieties, names and deterministic seed IDs.
- `src/domain/sampleDataNudges.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleDataPurge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/ganttPrintSheet.ts` — `pedigree-domain` — Pure UTC clipping and black-and-white landscape HTML builder for the printable 2-week and 30-day Gantt wall schedule.
- `src/domain/scheduler.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/runtimeCacheNames.ts` — `pedigree-domain` — Shared cache names used by the app, service worker and storage layer.
- `src/domain/runtimeCachePrune.ts` — `pedigree-domain` — Pure planner for pruning the service worker's visit caches against the build's shipped-file list.
- `src/domain/scopedCacheFilter.ts` — `pedigree-domain` — Pure path-boundary filter for scoped cache clearing and service-worker unregistration (WO-61).
- `src/domain/showDocuments.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showEntryCheck.ts` — `pedigree-domain` — Pre-flight entry checklist for a show string (WO-88).
- `src/domain/projectReadiness.ts` — `pedigree-domain` — Project readiness checklist scoring for 4-H/FFA project books (WO-98).
- `src/domain/showPackingList.ts` — `pedigree-domain` — Show-day packing checklist and truck-load card (WO-93).
- `src/domain/favoriteTrips.ts` — `pedigree-domain` — Saved favorite trip presets and show-to-mileage draft (WO-96).
- `src/domain/gcLegProgress.ts` — `pedigree-domain` — Read-only GC and leg progress summary for the Shows tracker strip (WO-97).
- `src/domain/showResults.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showsTransfer.ts` — `pedigree-domain` — Show JSON export/import file: kind, version, dated filename, and an import plan reporting rows read and rows added.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesRecordBreakdown.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/stockSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageForecast.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageStress.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/styleTokens.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundleText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/swNavigationPlan.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/subsetExport.ts` — `pedigree-domain` — Pure, cycle-safe subset export helper: collects selected animals plus their linked ancestor trees and builds the portable subset share JSON.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports/backupEnvelope.ts` — `pedigree-domain` — Builds and streams workspace backup JSON envelopes, stripping sample data when asked.
- `src/domain/syncAndExports/backupFileNames.ts` — `pedigree-domain` — Builds clean workspace, species safety and species zip backup file names.
- `src/domain/syncAndExports/merge.ts` — `pedigree-domain` — Merges workspace snapshots record by record, keeping newer rows and preserved photos.
- `src/domain/syncAndExports/parseBackup.ts` — `pedigree-domain` — Parses workspace backup JSON with optional backup stamps and clear refusal messages.
- `src/domain/syncAndExports/platformImport.ts` — `pedigree-domain` — Counts platform import gains and describes the import receipt line.
- `src/domain/syncAndExports/shared.ts` — `pedigree-domain` — Shared merge, orphan-photo and unknown-field helpers for import and export paths.
- `src/domain/syncAndExports/singleAnimalTransfer.ts` — `pedigree-domain` — Builds the single-animal transfer JSON payload from one workspace snapshot.
- `src/domain/syncAndExports/speciesBackup.ts` — `pedigree-domain` — Species backup types and transfer-memo migration helper.
- `src/domain/syncAndExports/syncExportBuildersMarkup.ts` — `pedigree-domain` — Static HTML and CSS builders for formal and blank pedigree documents.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncExportBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/diffing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/merge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/taskDeleteOperations.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskListPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/recurringChore.ts` — `pedigree-domain` — Pure UTC next-due date math, duplicate guard and guarded localStorage sidecar map for repeating barn chores (WO-83).
- `src/domain/taskMaster.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/tasksScreenPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/themePaletteBinder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/themePaletteGoogle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/themePalettePrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/vaultKindLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/weightRangeCheck.ts` — `pedigree-domain` — Pure senior weight range check and safe per-breed bounds storage.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/woolLeaderboard.ts` — `pedigree-domain` — Pure herd-wide fiber yield ranking and shear-due countdown badge.
- `src/domain/workspaceBackupHeader.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — Re-export barrel for the workspace backup parsers under `workspaceBackupParsing/`.
- `src/domain/workspaceBackupParsing/shared.ts` — `pedigree-domain` — Shared backup parsing helpers, date checks and stamp/meta readers.
- `src/domain/workspaceBackupParsing/settings.ts` — `pedigree-domain` — Workspace settings backup parser.
- `src/domain/workspaceBackupParsing/speciesProfiles.ts` — `pedigree-domain` — Species profile backup parser and shipped presets fallback.
- `src/domain/workspaceBackupParsing/animals.ts` — `pedigree-domain` — Animal backup parser with legacy field upgrades and warnings.
- `src/domain/workspaceBackupParsing/herdRecords.ts` — `pedigree-domain` — Housing, breeding, task, care, show and photo backup parser.
- `src/domain/workspaceBackupParsing/operations.ts` — `pedigree-domain` — Feed, ledger, processing, youth-project, wool, mileage, journal and judge backup parser.
- `src/domain/workspaceBackupParsing/clientRegisters.ts` — `pedigree-domain` — Client contact, waitlist and reservation backup parser.
- `src/domain/workspaceTidy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/withdrawalHoldPoster.ts` — `pedigree-domain` — Large-print withdrawal hold wall poster rows and HTML builder.
- `src/domain/vetVisitPacket.ts` — `pedigree-domain` — Veterinary Visit Packet builder and safe one-page print HTML renderer (WO-66).
- `src/domain/dailyBarnWrapUp.ts` — `pedigree-domain` — Pure read-only Today's Wrap-Up summary builder for the dashboard sheet (WO-84).
- `src/domain/fullBinderPack.ts` — `pedigree-domain` — Pure full herd binder pack builder for one printable document (WO-92).
## 2. `src/features/` File-by-File Inventory (30 Non-Test Files — All `extractable-feature`)

- `src/features/index.ts` — `extractable-feature` — Features layer barrel export.
- `src/features/featureModule.interface.ts` — `extractable-feature` — Reusable feature module lifecycle contract (`IFeatureModule`).
- `src/features/featurePluginHost.ts` — `extractable-feature` — Isolated, capability-gated feature plugin host.
- `src/features/backup-vault/index.ts` — `extractable-feature` — Backup vault feature barrel.
- `src/features/backup-vault/portableVault.ts` — `extractable-feature` — SHA-256 verified portable vault export/restore.
- `src/features/csv-exporter/index.ts` — `extractable-feature` — CSV exporter feature barrel.
- `src/features/csv-exporter/csvExporter.ts` — `extractable-feature` — RFC-4180 CSV serializer with formula escaping.
- `src/features/csv-exporter/types.ts` — `extractable-feature` — Generic CSV exporter schema contracts.
- `src/features/csv-importer/index.ts` — `extractable-feature` — CSV importer feature barrel.
- `src/features/csv-importer/csvImporter.ts` — `extractable-feature` — Schema-driven tabular import orchestrator.
- `src/features/csv-importer/csvParser.ts` — `extractable-feature` — Delimited text parser and value normalizers.
- `src/features/csv-importer/types.ts` — `extractable-feature` — Generic CSV importer schema contracts.
- `src/features/document-export/index.ts` — `extractable-feature` — Document export feature barrel.
- `src/features/document-export/htmlPrintPackage.ts` — `extractable-feature` — Printable HTML document packager and platform bridge dispatcher.
- `src/features/reminders/index.ts` — `extractable-feature` — On-device reminders feature barrel (IMP-170).
- `src/features/reminders/reminderSchedule.ts` — `extractable-feature` — Pure reminder schedule builder over dated tasks and milestone offsets: lead reminders, watermark dedupe, snooze deferral, grace/horizon windows and deterministic ordering (IMP-170).
- `src/features/document-export/printStagePresenters.ts` — `extractable-feature` — Pure print-stage presenters lifted out of `PrintPreviewModal`: zoom clamping, `#barn-print-stage` CSS scoping, `@page`/orientation detection, executable-markup stripping and abort detection (IMP-168).
- `src/features/google-calendar/index.ts` — `extractable-feature` — Google Calendar feature barrel.
- `src/features/google-calendar/googleCalendarTransport.ts` — `extractable-feature` — Stateless PKCE OAuth and Google Calendar v3 REST transport with injected state, storage, location and redirect hooks.
- `src/features/ics-calendar/index.ts` — `extractable-feature` — iCalendar feature barrel.
- `src/features/ics-calendar/icsBuilder.ts` — `extractable-feature` — RFC 5545 `.ics` calendar generator.
- `src/features/ics-calendar/icsReader.ts` — `extractable-feature` — Tolerant RFC 5545 reader: unfolding, text unescaping and titled events for the calendar import.
- `src/features/ocr-parser/index.ts` — `extractable-feature` — OCR parser feature barrel.
- `src/features/ocr-parser/ocrTextPipeline.ts` — `extractable-feature` — 2D word-box line grouping and schema-driven field extractor.
- `src/features/qr-scanner/index.ts` — `extractable-feature` — QR scanner feature barrel.
- `src/features/qr-scanner/qrScanner.interface.ts` — `extractable-feature` — QR scanner result, error and outcome contracts.
- `src/features/qr-scanner/qrScanner.ts` — `extractable-feature` — Pure QR image scanner with duplicate suppression.
- `src/features/qr-scanner/qrScannerBrowser.ts` — `extractable-feature` — Optional browser camera and uploaded-image QR adapter.
- `src/features/viewport/index.ts` — `extractable-feature` — Viewport feature barrel.
- `src/features/viewport/zoomFocalPoint.ts` — `extractable-feature` — Zoom-around-a-focal-point projection shared by the pedigree tree and the print preview.

---

## 3. `src/app/` File-by-File Inventory (65 Non-Test Files — All `pedigree-domain`)

- `src/app/index.ts` — `pedigree-domain` — Application layer barrel export.
- `src/app/activeNavParent.ts` — `pedigree-domain` — `ACTIVE_NAV_PARENT` and `resolveActiveNavRoute`: the one nested-route → nav-button map both navigation bars read so a parent stays lit.
- `src/app/appConfig.interface.ts` — `pedigree-domain` — Re-exports the sterilized `IAppConfiguration` contract from `@engine/primitives/appConfig`, keeps `AppRuntimeServices`, and adds the `IPedigreeAppConfiguration` domain fields.
- `src/app/backupNowAction.ts` — `pedigree-domain` — Admin rescue Back Up Now action: hydrates the snapshot, merges OPFS cold-store bundles, blocks an empty export over a non-empty live herd, and streams the existing full workspace backup through the local save with no network.
- `src/app/adminData.ts` — `pedigree-domain` — Unpacks the build-compressed Admin payload (`virtual:admin-data`): the owner register rows with their reviewed-on stamp, the operator markdown pages, the workflow catalog and the suggestion backlog, inflated once when the lazy Admin chunk loads.
- `src/app/adminViewHost.ts` — `pedigree-domain` — Host adapter builders for the Admin cluster: reads app registries, workflow catalog, storage ports and callbacks and returns the plain `AdminPluginProps` slices the Admin routes pass into Prompts, Suggestions, Hide Module Helper, Workflows and Storage Stress.
- `src/app/contentPluginManifest.ts` — `pedigree-domain` — Dependency-free declarative metadata manifest (`id`, `kind`, `defaultStatus`, `routePath`, `deepLinkable`, `modulePath`, `exportName`) for all 29 content modules (18 route-backed screens and 11 route-less panels).
- `src/app/moduleHiderIds.ts` — `pedigree-domain` — Dependency-free leaf: framework/content module ids, the `MODULE_STATUS` hide switch, `HIDDEN_MODULE_IDS` for the build plugin, the ownership map and the shared visibility rule.
- `src/app/moduleCrosstalk.ts` — `pedigree-domain` — `MODULE_TALKS_TO`: for each registered module, the other modules it mounts, reads records from or hands data to, shown as the reference chart's "Talks to" column. Read only by the Admin chart, so the edges stay out of the boot graph.
- `src/app/engineExtractionReport.ts` — `pedigree-domain` — Read-only data behind the “Engine extraction readiness” panel: `EXTRACTION_SURFACES` for the extractable `@engine`/`@features` packages with their proving gate, `moduleExtractionTier` splitting the chart into reusable, app-shell and content, and `summarizeEngineExtraction`/`describeEngineExtraction` counting it from `MODULE_STATUS`. No `fs`, no storage, no screen.
- `src/app/moduleChangelog.ts` — `pedigree-domain` — `MODULE_CHANGELOG_COPY` plus the pure rule behind `verify:changelog-modules`: a newest release may not advertise a module `MODULE_STATUS` hides, must say it is missing, and `npm run changelog:modules -- --write` rewrites the note from the switch. Dependency-free, read by the script only.
- `src/app/moduleSharedCode.ts` — `pedigree-domain` — `MODULE_SHARED_CODE`: the route-less modules whose code is genuinely shared with a staying screen, with the staying importers that keep it. Read only by `verify:module-hidability`, so its prose stays out of the boot graph.
- `src/app/ModuleHider.ts` — `pedigree-domain` — The Module Hider: framework and content module registrations (`status: 'active'`) plus this app's metadata, species and terminology configuration; exports `AppModuleId`, the two id lists the Admin chart is keyed by, `isAppRouteEnabled` and `PEDIGREE_APP_CONFIG` (the two-sided hiding contract itself lives in `adminModuleReference.ts`, off the boot chunk).
- `src/app/uiItemSwitches.ts` — `pedigree-domain` — Central registry (`UI_ITEM_SWITCHES`) for tracked one-off UI item switches, with `where`, `description` and `status`, so module-less controls stay visible on Hide Module Helper.
- `src/app/adminWorkflowCatalog.ts` — `pedigree-domain` — Pure parse and grouping rules for the Admin Workflows catalog: a workflow's `name:`, its `PART 1 — FOR HUMANS` paragraph and its utility group. Shared by the generator and the drift test, so the parse has one home.
- `src/app/adminWorkflows.ts` — `pedigree-domain` — GENERATED catalog: every `.github/workflows/*.yml` with its name, group and human summary, written by `npm run workflows:write` and checked against the YAML by `src/app/__tests__/adminWorkflowsCatalog.test.ts`. The app imports it because the browser cannot read the repo.
- `src/app/installerBuilds.ts` — `pedigree-domain` — Read-only public GitHub API reads and the fresh/stale rule for the Admin Installer builds panel: newest successful Android APK and Windows installer runs on `main`, stale when `main` moved or an expected artifact is expired or missing, newer in-progress run reported plainly, exact run/workflow links, no token and no storage.
- `src/app/adminModuleReference.ts` — `pedigree-domain` — Human copy for the Admin module chart: per-module summary, hide effect, evidence class and driving suite, plus separate AI/person checks (checker name, date, what was exercised) and the chart/summary builders the Admin screen renders. Keyed by `AppModuleId` so registry drift is a typecheck failure.
- `src/app/moduleReferenceTable.ts` — `pedigree-domain` — Raw Admin module reference table: per-module summary, hide effect, evidence class and driving suite, plus checker notes, split from `adminModuleReference.ts` so the chart helpers stay small. Keyed by `AppModuleId` so registry drift is a typecheck failure.
- `src/app/devHmrClientStub.ts` — `pedigree-domain` — The dev-only Vite HMR stand-in served as `/@vite/client`: the exact source string `vite.config.ts` answers with, real `updateStyle`/`removeStyle` (dev CSS injection is part of the module contract, IMP-566) and a socket-free hot context. Exported as a string so the tested text and the served text cannot drift.
- `src/app/animalProfileSchema.ts` — `pedigree-domain` — Domain animal profile schema normalization and JSON serialization.
- `src/app/animalCsvConfig.ts` — `pedigree-domain` — Pedigree animal CSV import/export schemas.
- `src/app/storageStressRun.ts` — `pedigree-domain` — The Admin Storage Stress page's write and remove plans: one database write per table at any size, so a run's cost grows with its rows and not with the square of them.
- `src/app/readOnlySafeModeBackup.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/app/vetDocsReminderShell.ts` — `pedigree-domain` — Shell hook for the vet PDF backup reminder banner: loads `src/storage/vetDocsFolder.ts` dynamically only when healthReference is enabled, so the hidden package stays out of the boot closure, and owns the stored metadata, event listeners and Mark Backed Up / Snooze actions.
- `src/app/readOnlySafeModeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/app/simulatedFaults.ts` — `pedigree-domain` — The Admin Simulate errors page's in-memory fault switch list, the visible SIMULATED marker with its one Stop all simulations button, and the global bridge the storage, connectivity, update and OCR seams read; no fault is persisted and each logs a SIMULATED diagnostic entry.
- `src/app/adminQuickAddPack.ts` — `pedigree-domain` — Admin Quick Add photo-pack cache: parses/validates the public pack, caches it on the device under a fixed virtual Cache API key, and fetches it for the Admin installer builds page.
- `src/app/pedigreeAppWiring.ts` — `pedigree-domain` — Sole composition layer connecting `@engine/*` primitives/storage/bridges and `@features/*` to The Free Pedigree Project domain workflows.
- `src/app/PlatformBridgeContext.tsx` — `pedigree-domain` — React Context provider and `usePlatformBridge()` hook for `IPlatformBridge` dependency injection across UI components.
- `src/app/pedigreeOcrSummary.ts` — `pedigree-domain` — The pedigree app's own OCR field rules on top of the generic extractor in `@features/ocr-parser`, in its own module so the hidden OCR pipeline is loaded at the click that runs a scan and never in the boot closure.
- `src/app/pedigreeTasksIcsFeed.ts` — `pedigree-domain` — The task → `.ics` feed adapter (`buildPedigreeTasksIcsFeed`), in its own module so the boot wiring holds no import of the hideable `@features/ics-calendar`; nothing on the boot path imports it.
- `src/app/pedigreePdfActions.ts` — `pedigree-domain` — Domain PDF certificate export actions binding `src/domain/pdfExporter.ts` to content-agnostic `src/utils/webPdfActions.ts`.
- `src/app/pdfPrintWarningStore.ts` — `pedigree-domain` — The one question a PDF download asks before it builds ("these characters cannot print — go back, or print anyway?"): the request the `@app` PDF actions await and the answer the shell's dialog gives.
- `src/app/saveFailureNoticeStore.ts` — `pedigree-domain` — The last save that failed and the area that owns it, so the short "Not saved." line can stand at the control where the save was made; the store's persistence-failure reporter is its only writer.
- `src/app/localSaveNotice.ts` — `pedigree-domain` — Turns a save notice into the offline truth sentence when the app is not effectively online, reusing `getEffectiveOnlineStatus()` from `src/storage/storageProtection` instead of copying the connectivity rule.
- `src/app/routeHeadMetadata.ts` — `pedigree-domain` — The title and one description sentence `scripts/prerender.ts` writes into every `dist/<route>/` page, kept beside the route list so a new screen cannot ship without its head copy.
- `src/app/pedigreeCalendarClient.ts` — `pedigree-domain` — Domain Google Calendar binding: owns the client ID variable, `'cpcal_'` OAuth state prefix, session keys, redirect URI and token, and binds `WorkspaceTask`/`CalendarSyncSettings` payloads to `@features/google-calendar`.
- `src/app/ports/factoryWipe.ts` — `pedigree-domain` — Factory-reset capability port: the one door the Settings page and the Storage Stress page call to wipe every store in this browser origin, and the reload rule that opens the landing path where the first-run wizard lives.
- `src/app/ports/ideasBacklog.tsx` — `pedigree-domain` — Offline captured-ideas capability port: owns the `src/storage/capturedIdeasStore` import so `SuggestionsBacklogScreen` loads, saves, removes and clears ideas through an injected `IdeasBacklogPort` (IMP-147).
- `src/app/ports/diagnostics.ts` — `pedigree-domain` — Crash/diagnostics capability port: owns the `crashLogger`, `backgroundFreezeCoordinator` and `offThreadWorkerClient` imports so `CrashErrorBoundary`, `DevelopmentErrorBoundary` and `AsyncErrorToastHost` log, summarize and dismiss through `getDiagnosticsPort()` (IMP-151).
- `src/app/ports/imageOptimizer.ts` — `pedigree-domain` — Image-optimization capability port: owns the `webImageOptimizer` import so the animal editor, photo gallery, importer panel, print preview and three screens call `getImageOptimizerPort()` instead of compressing through a storage module (IMP-154).
- `src/app/ports/storageStress.ts` — `pedigree-domain` — Storage facts for the Admin Storage Stress page: owns the `storageProtection`, `storageProbes` and `deviceCapabilityDetector` edges for its pre-run backup, bytes-on-disk report and device line.
- `src/app/ports/adminQuickAddRun.ts` — `pedigree-domain` — Admin Quick Add write path: saves generated `qadd-` animals then photos and clears only the supplied `qadd-` photo and animal ids through the Storage Stress adapter shape.
- `src/app/ports/storageProtection.ts` — `pedigree-domain` — Persistent-storage, connectivity and PWA install capability port; owns the `src/storage/storageProtection` edge for the settings, calendar, health, cloud-folder, crash and diagnostics surfaces, plus read-only database lane and image helpers for the Rescue Bundle (IMP-156, WO-57).
- `src/app/ports/rescueBundle.ts` — `pedigree-domain` — Read-only Rescue Bundle collector: gathers database image, support report, logs, rolling backup, workspace mirror and storage lane summary without writes (WO-57).
- `src/app/ports/localSyncChannels.ts` — `pedigree-domain` — Cross-tab/local sync channel capability port for the scheduler, species dashboard, backup vault and hub screens (IMP-156).
- `src/app/ports/offThreadWorkerClient.ts` — `pedigree-domain` — Off-main-thread worker capability port for the developer console, import hub and external importer (IMP-156).
- `src/app/ports/opfsStorage.ts` — `pedigree-domain` — OPFS cold store/vault storage capability port for the developer console, import hub and backup vault (IMP-156).
- `src/app/ports/cloudAppFolderSync.ts` — `pedigree-domain` — Pass-through port exposing the cloud app-folder sync capability to the app layer (IMP-457).
- `src/app/ports/deviceCapabilityDetector.ts` — `pedigree-domain` — Device capability detection capability port for the developer console, import hub and diagnostics panel (IMP-156).
- `src/app/ports/readAloud.ts` — `pedigree-domain` — Offline Read Aloud capability port: owns the `src/storage/readAloud` edge for the Memo Pad preview control.
- `src/app/ports/voiceInput.tsx` — `pedigree-domain` — Optional browser speech-recognition port for the Memo Pad Dictate button: feature-detects the host API, guards start with `try`, appends spoken text through the textarea, and hides itself when unsupported; it rides the existing excluded lazy chunk and adds no cloud call or bundled model.
- `src/app/ports/databaseLane.ts` — `pedigree-domain` — Database lane capability port for the device capability card, keeping its `databaseStore` edge out of the components.
- `src/app/ports/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Background job freeze/resume capability port for the developer console and import hub (IMP-156).
- `src/app/ports/pwaUpdateManager.ts` — `pedigree-domain` — PWA update lifecycle capability port for the developer console (IMP-156).
- `src/app/ports/storageProbes.ts` — `pedigree-domain` — Storage probe/quota measurement capability port for the developer console (IMP-156).
- `src/app/ports/photoHydration.ts` — `pedigree-domain` — Photo blob hydration and data-url normalisation capability port for the photo gallery and import hub (IMP-156).
- `src/app/ports/weatherForecast.ts` — `pedigree-domain` — Weather forecast lookup capability port for the breeding calendar (IMP-156).
- `src/app/ports/vetDocsFolder.ts` — `pedigree-domain` — Veterinary document folder capability port for the health reference panel (IMP-156).
- `src/app/ports/feedTagOcr.ts` — `pedigree-domain` — Feed-tag OCR capability port for the feed ledger (IMP-156).
- `src/app/ports/pedigreeOcrScanner.ts` — `pedigree-domain` — Pedigree OCR scanning capability port for the pedigree scanner panel (IMP-156).
- `src/app/ports/passphraseCrypto.ts` — `pedigree-domain` — Backup passphrase encryption capability port for the import hub (IMP-156).
- `src/app/ports/p2pLanChannel.ts` — `pedigree-domain` — Peer-to-peer LAN channel capability port for the barn scheduler Gantt (IMP-156).
- `src/app/ports/oauthRedirect.ts` — `pedigree-domain` — Native OAuth redirect capability port: exposes the Android wrapper's `OAUTH_RESULT` subscription to the workspace hooks without importing `src/native` directly.
- `src/app/ports/incomingFile.tsx` — `pedigree-domain` — Incoming-file capability port: subscribes to the bridge's `OPEN_EXTERNAL_FILE` channel and decodes the shell payload, injectable with a provider (IMP-175).
- `src/app/ports/reminders.tsx` — `pedigree-domain` — Reminders capability port: composes the `@features/reminders` schedule with `src/storage/reminderScheduler` delivery, injectable with a provider (IMP-173).
- `src/app/ports/webSqliteMaintenance.ts` — `pedigree-domain` — Web SQLite cache-purge capability port for the crash boundary (IMP-156).
- `src/app/ports/welcomeBackBackups.ts` — `pedigree-domain` — Read-only backup summary port for the welcome-back door: reads OPFS vault and cold-store indexes with the rolling-snapshot port, catching every read to an empty list so no backup is invented.

---

## 4. `src/storage/` File-by-File Inventory (77 Non-Test Files — Phase 3 Storage Alignment)

All legacy browser/worker storage modules are classified `pedigree-domain` in Phases 1–3 (`storageProbes`, `opfsTempStream`, `passphraseCrypto`, `backgroundFreezeCoordinator`, `p2pLanChannel`, `photoHydration`, `localSyncChannels`, `storageProtection`, `cloudAppFolderSync`, and `weatherForecast` delegate engine primitives to `@engine/storage/*` & `@engine/primitives/*`):
- `src/storage/activeWorkspaceAdapter.ts` — `pedigree-domain` — The one open adapter handle: the setter the workspace store calls where it builds the adapter, and the getter the Admin Storage Stress port reads. Two importers, enforced by `verify:active-adapter`.
- `src/storage/archiveAndImport.worker.ts` — `pedigree-domain` — Off-thread `.ZIP` backup and external archive import Web Worker.
- `src/storage/reminderScheduler.ts` — `pedigree-domain` — Persisted reminder opt-in, snoozes, delivered-key watermark and service-worker notification delivery (IMP-173).
- `src/storage/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Page lifecycle freeze/resume flush coordinator facade over `@engine/storage/lifecycleCoordinator`.
- `src/storage/ocrEngineAssets.ts` — `pedigree-domain` — The single `OCR_ENGINE_PATHS` object both tesseract `createWorker` call sites spread, so the engine resolves from the app origin instead of a CDN (IMP-387).
- `src/storage/capturedIdeasStore.ts` — `pedigree-domain` — Local storage store for captured user ideas.
- `src/storage/cloudAppFolderSync.ts` — `pedigree-domain` — File System Access API / OAuth cloud folder sync driver.
- `src/storage/cloudAppFolderSync/shared.ts` — `pedigree-domain` — Shared imports for the cloud app folder sync concerns.
- `src/storage/cloudAppFolderSync/httpHelpers.ts` — `pedigree-domain` — HTTP helpers (fetch, assert, token, paging, op ids).
- `src/storage/cloudAppFolderSync/transports.ts` — `pedigree-domain` — Google Drive and OneDrive app-folder transports.
- `src/storage/cloudAppFolderSync/runner.ts` — `pedigree-domain` — Sync runner and rolling-backup pruning.
- `src/storage/cloudAppFolderSyncClientState.ts` — `pedigree-domain` — Client-state and memory-only OAuth token helpers for optional cloud app-folder sync.
- `src/storage/browserCachePurge.ts` — `pedigree-domain` — Standalone deployment-scoped browser cache and fallback-snapshot cleanup helper.
- `src/storage/coldStoreMigration.ts` — `pedigree-domain` — One-time, chunked move of an older build's offloaded bundles into `/cold`, writing the cold index last and deleting the old folder only after the move finishes.
- `src/storage/bootLog.ts` — `pedigree-domain` — Boot and crash record: one entry per opening and per notice, in a bounded localStorage ring written before the database opens.
- `src/storage/crashLogger.ts` — `pedigree-domain` — Boot crash loop guard and diagnostic ring buffer.
- `src/storage/crashLogStore.ts` — `pedigree-domain` — Re-export barrel for the diagnostic log store concerns under `crashLogStore/`.
- `src/storage/crashLogStore/shared.ts` — `pedigree-domain` — Shared diagnostic types, storage keys, limits, session identity, current route and retention cutoff.
- `src/storage/crashLogStore/selfReport.ts` — `pedigree-domain` — Last-resort logger self-failure fallback and console reporting.
- `src/storage/crashLogStore/eventBus.ts` — `pedigree-domain` — In-memory debug ring and diagnostic-log subscribers.
- `src/storage/crashLogStore/asyncToasts.ts` — `pedigree-domain` — Async error toast queue, timers, deduplication and subscribers.
- `src/storage/crashLogStore/sanitize.ts` — `pedigree-domain` — Shared log-string sanitization.
- `src/storage/crashLogStore/config.ts` — `pedigree-domain` — Stored diagnostic config read and support-email normalization.
- `src/storage/crashLogStore/memory.ts` — `pedigree-domain` — Memory and storage sampling, memory-like error detection and pressure log policy.
- `src/storage/crashLogStore/ringBuffer.ts` — `pedigree-domain` — Console-noise filter, stored-entry normalization, synchronous localStorage ring and emergency session trace.
- `src/storage/crashLogStore/idbLogHistory.ts` — `pedigree-domain` — IndexedDB open, persist, retention prune, read, clear and quota-loss fallback.
- `src/storage/crashLogStore/lifecycle.ts` — `pedigree-domain` — Diagnostics summary, route tracking, config updates and session heartbeat.
- `src/storage/databaseChange.ts` — `pedigree-domain` — The one `storage` change event: the listener set the database owner publishes to after a committed save or a clear, kept apart from the store so a listener does not pull file-system code into its chunk.
- `src/storage/databaseStore.ts` — `pedigree-domain` — The one owner of the saved database image: lane choice (`/db` on OPFS, IndexedDB on an older browser), a save verified by reading it back, the one-time verified migration of the old copy, a `/db`-only reset, and the one `storage` change event every reader follows.
- `src/storage/deviceCapabilityDetector.ts` — `pedigree-domain` — Browser hardware signal probe and capability hook.
- `src/storage/readAloud.ts` — `pedigree-domain` — Thin no-network `window.speechSynthesis` wrapper: support check plus play, pause and stop no-ops when the host has no speech engine.
- `src/storage/factoryWipe.ts` — `pedigree-domain` — The raw factory wipe: releases tracked IndexedDB connections, deletes every database on the origin, unregisters the service worker, deletes every cache, empties `localStorage` and `sessionStorage`, and removes every OPFS entry, reporting any store that refused. No adapter, so a database that will not open cannot refuse the clean-up.
- `src/storage/feedTagOcr.ts` — `pedigree-domain` — Feed tag image OCR runner.
- `src/storage/localSyncChannels.ts` — `pedigree-domain` — Cross-tab mutex/commit bus facade over `@engine/storage/crossTabSync` and directory handle store.
- `src/storage/localSyncFolderHandles.ts` — `pedigree-domain` — Re-export barrel for the storage constants, handle types, device id, IndexedDB core, delta files, counters and folder-sync modules under `localSyncFolderHandles/`; re-exported by `localSyncChannels.ts`.
- `src/storage/localSyncFolderHandles/shared.ts` — `pedigree-domain` — Shared sync storage constants (`STORE_OUTBOX`, `STORE_CONFLICTS`, `STORE_CHECKPOINTS`, `LOGICAL_COUNTER_LS_KEY`, `SYNC_OUTBOX_LOCK_NAME`), `withCrossTabLock`, `reportSyncWriteFailure` and `createReadFailureReporter`.
- `src/storage/localSyncFolderHandles/types.ts` — `pedigree-domain` — Handle and record interfaces (`SyncCheckpointRecord`, `BackupSyncStatus`, `StoredSyncMeta`, `SyncWritableFileStreamLike`, `SyncFileHandleLike`, `SyncDirectoryHandleLike`, `StoredHandleRecord`) plus the test handle override.
- `src/storage/localSyncFolderHandles/deviceId.ts` — `pedigree-domain` — `getOrCreateLocalDeviceId` persistent local device identifier.
- `src/storage/localSyncFolderHandles/indexedDb.ts` — `pedigree-domain` — Sync IndexedDB open/lock helpers (`withSyncIdb`), checkpoint save/clear and outbox append/queue operations.
- `src/storage/localSyncFolderHandles/syncPassphraseAndCounters.ts` — `pedigree-domain` — `EncryptedSyncPassphraseError`, exported-sync counters and the exported-operation trim selection.
- `src/storage/localSyncFolderHandles/deltaFiles.ts` — `pedigree-domain` — Delta payload builder and parsers, UTF-8 byte length and filesystem-safe device segment helpers.
- `src/storage/localSyncFolderHandles/folderHandles.ts` — `pedigree-domain` — Folder picker support, local sync meta, saved handle reads/writes/deletes, permission queries, backup sync status and configure/reauthorize/disconnect paths.
- `src/storage/localSyncFolderHandles/folderSync.ts` — `pedigree-domain` — Backup push, directory sync and resume, picked-directory sync, directory-sync pause checkpoint and file share/download.

- `src/storage/offThreadWorkerClient.ts` — `pedigree-domain` — Main-thread Web Worker RPC client with fallback.
- `src/storage/opfsStorage.ts` — `pedigree-domain` — OPFS `/tmp`, `/backups`, `/cold` vault manager and IDB rescue dumps.
- `src/storage/opfsNamespaceAndCanary.ts` — `pedigree-domain` — Re-export barrel for the OPFS namespace lock, vault index, export canary, rescue dump and inspection concerns under `opfs/`.
- `src/storage/opfs/index.ts` — `pedigree-domain` — Public barrel re-exporting the OPFS namespace lock, vault index, export canary, rescue dump and inspection concerns.
- `src/storage/opfs/shared.ts` — `pedigree-domain` — Shared helpers (UTF-8 byte length, compact stamp, ISO date validation, sort).
- `src/storage/opfs/pruneWarning.ts` — `pedigree-domain` — Backup-sync prune warning state.
- `src/storage/opfs/namespaceLock.ts` — `pedigree-domain` — OPFS namespace lock and effective storage policy.
- `src/storage/opfs/vault.ts` — `pedigree-domain` — Vault index, retention, save and import.
- `src/storage/opfs/canary.ts` — `pedigree-domain` — Idle background export canary.
- `src/storage/opfs/rawDump.ts` — `pedigree-domain` — IndexedDB rescue dumps.
- `src/storage/opfs/inspection.ts` — `pedigree-domain` — Read-only namespace inspection.
- `src/storage/opfsTempStream.ts` — `pedigree-domain` — Streaming OPFS temporary export writer facade over `@engine/storage/opfsStream`.
- `src/storage/p2pLanChannel.ts` — `pedigree-domain` — WebRTC DataChannel peer sync facade over `@engine/storage/lanWebRtcTransport`.
- `src/storage/passphraseCrypto.ts` — `pedigree-domain` — WebCrypto PBKDF2 + AES-256-GCM passphrase encryption facade over `@engine/primitives/crypto`.
- `src/storage/pedigreeOcrScanner.ts` — `pedigree-domain` — Browser `TextDetector` / Tesseract OCR pipeline for pedigree cards.
- `src/storage/photoHydration.ts` — `pedigree-domain` — Bounded LRU photo data URL cache (`@engine/primitives/boundedCache`) and lazy hydration helpers.
- `src/storage/pwaUpdateManager.ts` — `pedigree-domain` — Service Worker registration and update prompt controller.
- `src/storage/storageNamespace.ts` — `pedigree-domain` — BASE_URL storage key and OPFS namespace wrapper over `@engine/storage/storageNamespace`.
- `src/storage/sqliteIdbPersistence.ts` — `pedigree-domain` — IndexedDB persistence, quota recovery, and browser cache purge helpers for `WebSqliteAdapter`.
- `src/storage/sqliteRowMappers.ts` — `pedigree-domain` — SQLite row-to-domain mappers (`mapSettingsRow`, `mapSqliteAnimalRow`, `mapCageRow`, …) that rebuild barn models from query rows for `WebSqliteAdapter`.
- `src/storage/sqliteRowMappers/context.ts` — `pedigree-domain` — Row mapper context, numeric counters and the four fixed-choice sanitizers.
- `src/storage/sqliteRowMappers/settingsRows.ts` — `pedigree-domain` — Workspace settings and species profile row mappers.
- `src/storage/sqliteRowMappers/animalRows.ts` — `pedigree-domain` — Animal, photo, cage, breeding, care-log and show row mappers.
- `src/storage/sqliteRowMappers/feedAndLedgerRows.ts` — `pedigree-domain` — Feed batch, feed allocation, ledger entry and processing log row mappers.
- `src/storage/sqliteRowMappers/recordRows.ts` — `pedigree-domain` — Youth project book, wool harvest, mileage log, journal entry and task row mappers.
- `src/storage/sqliteRowMappers/crmRows.ts` — `pedigree-domain` — Client contact, waitlist entry and animal reservation row mappers.
- `src/storage/sqliteRowMappers/judgeRows.ts` — `pedigree-domain` — Judge club, judge assignment and judge expense row mappers.
- `src/storage/sqliteMutationHelpers.ts` — `pedigree-domain` — Transaction envelope plus generic batch-write and multi-row delete helpers (`runSqliteTransaction`, `writeRowsInTransaction`, `deleteRowsForIds`) shared by every `WebSqliteAdapter` write path.
- `src/storage/sqliteRowWriters.ts` — `pedigree-domain` — SQLite row upsert/delete writers (`upsertSettingsRow`, `upsertAnimalRow`, …) that bind barn models to statements inside `WebSqliteAdapter` transactions.
- `src/storage/sqliteRowWriters/shared.ts` — `pedigree-domain` — Shared imports/types and `queryExistingImageColumnValue` for the SQLite row-writer split.
- `src/storage/sqliteRowWriters/herdRows.ts` — `pedigree-domain` — Settings, species, animal, animal photo and cage upsert writers.
- `src/storage/sqliteRowWriters/breedingAndCareRows.ts` — `pedigree-domain` — Breeding, task, care log, show and journal entry upsert writers.
- `src/storage/sqliteRowWriters/feedRows.ts` — `pedigree-domain` — Feed batch, feed allocation, ledger entry, processing log and youth project book upsert writers.
- `src/storage/sqliteRowWriters/clientsRows.ts` — `pedigree-domain` — Client contact, waitlist entry, animal reservation, wool harvest and mileage log upsert writers.
- `src/storage/sqliteRowWriters/judgeRows.ts` — `pedigree-domain` — Judge club, judge assignment and judge expense upsert writers plus `isKnownAnimalField` and unknown-field helpers.
- `src/storage/sqliteSnapshotReaders.ts` — `pedigree-domain` — Snapshot row readers (`readSnapshotFromDatabase`, `queryObjectsFromDb`, `mapAnimalRow`) that rebuild every barn table into a `WorkspaceSnapshot` for `WebSqliteAdapter`.
- `src/storage/sqliteSchema.ts` — `pedigree-domain` — Canonical SQLite schema DDL (`PEDIGREE_SQLITE_SCHEMA`) shared across SQLite adapters.
- `src/storage/storageAdapter.ts` — `pedigree-domain` — Alpha 2 `StorageAdapter` contract.
- `src/storage/sampleSeedSnapshot.ts` — `pedigree-domain` — The one lazy door to the sample-herd builder for storage callers (IMP-469).
- `src/storage/storageProbes.ts` — `pedigree-domain` — Browser storage quota and probe facade over `@engine/storage/browserProbes`.
- `src/storage/storageProtection.ts` — `pedigree-domain` — Re-export barrel for the full-state, platform bridge, connectivity, storage status, rolling backup and PWA install modules under `storageProtection/`.
- `src/storage/storageProtection/shared.ts` — `pedigree-domain` — Guarded `readStored` and `writeStored` localStorage helpers that never throw when storage is blocked.
- `src/storage/storageProtection/fullState.ts` — `pedigree-domain` — Full-storage banner message and markers, write-failure handlers, the form-draft quota bridge and the iOS missing-bridge warning marker.
- `src/storage/storageProtection/platformBridge.ts` — `pedigree-domain` — Native platform bridge slot, container info query and the captured-ideas backing store seam.
- `src/storage/storageProtection/connectivity.ts` — `pedigree-domain` — Manual Offline Mode toggle, timed connectivity probe, clock-skew recording, connectivity snapshot and React hooks.
- `src/storage/storageProtection/storageStatus.ts` — `pedigree-domain` — Persistent-storage request and quota status reads over `navigator.storage`.
- `src/storage/storageProtection/rollingBackups.ts` — `pedigree-domain` — Rolling IndexedDB backup snapshots: size estimate, save with retention pruning, list, load and delete.
- `src/storage/storageProtection/pwaInstall.ts` — `pedigree-domain` — iOS and Android browser detection, install-reminder rule, standalone detection and the PWA install prompt hook.
- `src/storage/themeColorSync.ts` — `pedigree-domain` — Pins the `theme-color` meta to the app’s own light/dark setting by collapsing the two pre-script `prefers-color-scheme` copies into one (IMP-491).
- `src/storage/vetDocsFolder.ts` — `pedigree-domain` — Local vet document attachment folder storage.
- `src/storage/weatherForecast.ts` — `pedigree-domain` — Local weather advisory cache.
- `src/storage/writeAccounting.ts` — `pedigree-domain` — The running total of database bytes written since a reset, fed by the adapter's one persistence seam and read by the Storage Stress page for its per-run figure.
- `src/storage/imageMetadataStrip.ts` — `pedigree-domain` — Pure byte-level EXIF/XMP/polyglot metadata strippers shared by the image optimizer and its tests.
- `src/storage/webImageOptimizer.ts` — `pedigree-domain` — Offscreen/Canvas WebP/JPEG image compressor.
- `src/storage/webSqliteAdapter.ts` — `pedigree-domain` — Alpha 2 SQLite WASM + IndexedDB barn database engine with optional `IStorageAdapter` backing store seam for iOS `WKWebView`.
- `src/storage/webSqliteAdapter/shared.ts` — `pedigree-domain` — Shared message strings and helpers for the adapter's concern mixins.
- `src/storage/webSqliteAdapter/recoverySync.ts` — `pedigree-domain` — Persisted-store write-epoch sync and backup snapshot recovery mixin.
- `src/storage/webSqliteAdapter/diskPersistence.ts` — `pedigree-domain` — Disk write, mirror fallback and salvage streaming mixin.
- `src/storage/webSqliteAdapter/loads.ts` — `pedigree-domain` — Snapshot, photo and pedigree-neighborhood load mixin.
- `src/storage/webSqliteAdapter/snapshotReplacement.ts` — `pedigree-domain` — Snapshot replacement and newer-database write guard mixin.
- `src/storage/webSqliteAdapter/rawBytes.ts` — `pedigree-domain` — Raw SQLite byte export/import and connection reset mixin.
- `src/storage/webSqliteEntityWrites.ts` — `pedigree-domain` — The abstract base class for the adapter's entity writes: every `save*`/`delete*` method, the shared write helpers and the fallback snapshot mergers (IMP-555).
- `src/storage/webSqliteEntityWritesBody.ts` — `pedigree-domain` — Entity-write base class methods split from `webSqliteEntityWrites.ts`: shared write helpers, fallback mergers and save/delete methods.
- `src/storage/webSqliteAdapter/webSqliteEntityWritesBodyBase.ts` — `pedigree-domain` — Shared entity-write helpers, fallback mergers and settings-through-ledger save/delete methods split from `webSqliteEntityWritesBody.ts`.
- `src/storage/webSqliteAdapter/webSqliteEntityWritesBodyRecords.ts` — `pedigree-domain` — Processing, contact, reservation, wool, mileage, journal and judge entity save/delete methods split from `webSqliteEntityWritesBody.ts`.
- `src/storage/webSqliteSchema.ts` — `pedigree-domain` — The schema version, the forward-only `ALTER TABLE ... ADD COLUMN` ladder, `applySchemaMigrations`, `readSqliteUserVersion` and the newer-build guard, re-exported through the adapter (IMP-552).
- `src/storage/webSqliteRuntime.ts` — `pedigree-domain` — The memoized lazy `sql.js` runtime and WASM URL loader the adapter opens on its first storage call (IMP-552).
- `src/storage/webSqlitePhotoReads.ts` — `pedigree-domain` — The six photo data-URL readers for animal galleries, feed-bag tags and ledger receipts, taking `db` and the fallback snapshot as parameters (IMP-552).

---

## 5. `src/utils/` File-by-File Inventory (19 Non-Test Files — All `extractable-ui-util`)

### 5.1 Reusable UI & Runtime Utilities (`extractable-ui-util` — 19 files)
- `src/utils/browserUiHelpers.ts` — `extractable-ui-util` — Small browser UI helpers shared across screens: one-paint wait, beforeunload guard, state value resolution and parent-signal abort wiring.
- `src/utils/canvasUtils.ts` — `extractable-ui-util` — Pure browser `<canvas>` / `OffscreenCanvas` GPU memory release and safe pixel-area clamping helpers.
- `src/utils/comboboxListPlacement.ts` — `extractable-ui-util` — Pure dropdown-list placement geometry: five-row height cap, below/above choice, and clamping to the visible band above a dialog footer.
- `src/utils/comboboxNav.ts` — `extractable-ui-util` — Pure keyboard navigation state helper for accessible comboboxes.
- `src/utils/es2018Shims.ts` — `extractable-ui-util` — Minimal ES2018 browser compatibility shims (`globalThis`, `allSettled`, `fromEntries`, `flat`/`flatMap`, `Blob` readers).
- `src/utils/freshShellReload.ts` — `extractable-ui-util` — Pure marker and message names for the one stale-shell recovery reload (`?fresh=` address marker, session key, worker precache request/ack) shared by the route loader, the worker and the update manager (IMP-618).
- `src/utils/keeperActionField.tsx` — `extractable-ui-util` — Shared optional "What were you doing?" crash/recovery field component and DOM reader (`CRASH-REPORT-6`).
- `src/utils/lazyRoute.tsx` — `extractable-ui-util` — Content-agnostic code-splitting `lazyNamedRoute`, `RouteLoadingFallback`, and `RouteErrorBoundary` using `--ui-*` tokens and `configureLazyRouteDefaults`.
- `src/utils/loopbackOAuthRedirect.ts` — `extractable-ui-util` — Loopback IPv4 OAuth callback check shared by the calendar and cloud OAuth clients.
- `src/utils/staleShell.ts` — `extractable-ui-util` — Load-time stale-shell check: compares the compiled build stamp (`import.meta.env.VITE_BUILD_COMMIT`) and the running entry chunk with the deployed `/build.json`, so a route is told the copy is older before a chunk fails (IMP-618).
- `src/utils/timingConstants.ts` — `extractable-ui-util` — Named millisecond waits shared by two or more modules (`UI_YIELD_MS`, `BRIEF_FEEDBACK_MS`, `ZOOM_WHEEL_SYNC_MS`, `COPY_CONFIRMATION_MS` and peers).
- `src/utils/useAccessibleDialog.ts` — `extractable-ui-util` — Accessible modal focus trap and Escape-key hook.
- `src/utils/useActionNotice.ts` — `extractable-ui-util` — Placed success/error notice hook with a readable minimum, dismiss, scroll/busy pause, and sticky errors.
- `src/utils/useAsyncSubmitLock.ts` — `extractable-ui-util` — Re-entrancy guard hook for async form submissions.
- `src/utils/useKeyboardInset.ts` — `extractable-ui-util` — Publishes covered viewport height as `--kb-inset` on `<html>` so form-bearing sheets shrink above the on-screen keyboard.
- `src/utils/useVirtualWindow.ts` — `extractable-ui-util` — ES2018 scroll window virtualizer hook for large lists and tables.
- `src/utils/perfTiming.ts` — `extractable-ui-util` — Bounded labeled timing recorder for long operations.
- `src/utils/webFileActions.ts` — `extractable-ui-util` — Bridge-agnostic browser/native binary download and share helpers configured via `configureWebFileBridge`.
- `src/utils/webFileActionsConfig.ts` — `extractable-ui-util` — Small boot-safe store for the browser file bridge and runtime hooks read by the lazily loaded web file actions.
- `src/utils/webPdfActions.ts` — `extractable-ui-util` — Content-agnostic offscreen-canvas raster-to-JPEG encoder and generic `buildAndDownloadPdfDocument` helper.

---

## 6. UI, State Store & Native Shell Boundaries (Reference Summary)
- **UI Components (`src/components/*`):** Domain screens, editors, and modals remaining in the application layer. The Admin Storage Stress page is composed from `src/components/storageStress/` (its run hook, pure helpers and panels), with `StorageStressPage.tsx` keeping the export path. The SpeciesMigrationModal is composed from `src/components/speciesMigration/` (its state/derivations/handlers hook plus target-species picker, preview-and-warning list and footer-action parts), with `SpeciesMigrationModal.tsx` keeping the export path. The LedgerTab is composed from `src/components/economics/ledgerTab/` (its KPI/summary strip, filter bar, ledger table and row rendering, and per-animal/litter margin parts, plus a shared props leaf), with `LedgerTab.tsx` keeping the export path. The WipedStorageRecoveryModal is composed from `src/components/wipedStorageRecovery/` (its shared helpers/constants and props leaf, state/derivations/handlers hook, and warning/explainer, feedback, and picker/upload sections), with `WipedStorageRecoveryModal.tsx` keeping the export path. The PrintPreviewModal is composed from `src/components/printPreview/` (its shared types and pure file-error helper, share/print-save attempt logic, PDF warning banner, zoom/fit hook, print-stage and timer hook, preview stage and footer action row blocks), with `PrintPreviewModal.tsx` keeping the export path and the remaining file-action/share and logo/summary code and header markup for the next split. The AnimalEditorModal is composed from `src/components/animalEditor/` (its shared props/helpers, state/draft/handlers hook, save-validation step handlers, and scrollable form-sections part), with `AnimalEditorModal.tsx` keeping the export path. The CoatExplorerSandbox is composed from `src/components/coatExplorer/` (its single-genotype editor), with `CoatExplorerSandbox.tsx` keeping the export path. The FounderAndHeritabilityPanel is composed from `src/components/founderAndHeritability/` (its birth-year cohort chart and pedigree founder section), with `FounderAndHeritabilityPanel.tsx` keeping the export path.
- **State Store (`src/hooks/useWorkspaceStore.ts`):** Pedigree Zustand store orchestrating domain state and Alpha 3 app wiring.
- **Native Packaging Shells:** `src/native/pedigreeBridge.ts`, `android-wrapper/*` (AndroidX WebView wrapper, `minSdk = 26`, Gradle-parameterized), `ios-wrapper/*` (`WKWebView` native SQLite storage bridge contract preventing 7-day WebKit eviction).

---

## 7. Browser Storage Touchpoints Inventory (Native SQLite Bridge Routing Guide)

Guide for routing persistence through `@engine/bridge/*` and `@engine/storage/nativeBridgeStorageAdapter.ts` to native SQLite in Apple `WKWebView` (preventing 7-day WebKit eviction) and desktop containers:

### 7.1 `localStorage` Touchpoints (Key-Value Browser State)
- `src/hooks/useWorkspaceStore.ts`: `pedigree.lastBackupMeta.v1` (backup timestamp and format metadata) & `pedigree.backupReminderSnoozedUntil.v1` (snoozed reminder expiry).

### 7.2 `sessionStorage` Touchpoints (Tab/Process Lifecycle State)

### 7.3 `IndexedDB` Touchpoints (Browser Relational & Blob Persistence)

### 7.4 `OPFS` (Origin Private File System) Touchpoints

### 7.5 `SQLite WASM` (`sql.js`) Touchpoints
- Native Routing Strategy: Under native Apple `WKWebView` or desktop shells, `NativeBridgeStorageAdapter` intercepts `IStorageAdapter` calls and delegates directly to host native SQLite via `window.webkit.messageHandlers.pedigreeStorage` or desktop IPC, completely bypassing browser WebKit storage eviction.


---

## 8. Delta since 2026-11-24 (appended 2026-11-28)

The file-by-file lists above are the original audit. Modules added or split since then are classified
here so the inventory keeps matching the tree without rewriting the sections above.

### 8.1 `src/engine/` additions (all `extractable-engine`)

- `binaryEncoding.ts` — the encoding helpers moved down from `src/domain/`; the domain shim was
  retired in IMP-142 once every caller imported `@engine/binaryEncoding` directly.
- `primitives/boundedCache.ts`, `primitives/deviceCapabilityProfile.ts` — bounded LRU and hardware-tier
  policy lifted out of `src/storage/`.
- `storage/browserStorageAdapters.ts` — memory and IndexedDB adapters.
- `storage/sqliteWasmStorageAdapter.ts`, `storage/resilientStorageAdapter.ts` — `sql.js` execution and
  the retry/fallback wrapper.
- `storage/opfsStream.ts`, `storage/crossTabSync.ts`, `storage/lifecycleCoordinator.ts`,
  `storage/lanWebRtcTransport.ts`, `storage/browserProbes.ts` — OPFS streaming, cross-tab commit bus,
  background-freeze lifecycle, WebRTC transport and storage probes.
- `bridge/desktopBridgeAdapter.ts` — Electron/Tauri runtime sniffer and delegate.

### 8.2 `src/storage/` split (`pedigree-domain`, browser implementation)

`webSqliteAdapter.ts` now delegates to ten modules that carry no UI concerns of their own, and its remaining class concerns live in six modules under `webSqliteAdapter/` (`shared.ts`, `recoverySync.ts`, `diskPersistence.ts`, `loads.ts`, `snapshotReplacement.ts`, `rawBytes.ts`):
`sqliteSchema.ts` (canonical DDL, shared with the native wrappers), `sqliteIdbPersistence.ts`
(persistence, quota recovery, cache cleanup), `sqliteRowMappers.ts` (row → domain),
`sqliteSnapshotReaders.ts` (SELECTs + snapshot assembly), `sqliteRowWriters.ts` (domain → row),
`sqliteMutationHelpers.ts` (transaction envelope, batch write, multi-row delete),
`webSqliteSchema.ts` (schema version, ALTER ladder, migrations), `webSqliteRuntime.ts` (lazy
`sql.js` loader) and `webSqlitePhotoReads.ts` (the six photo data-URL readers) and `webSqliteEntityWrites.ts` (the `save*`/`delete*` methods it extends). `backgroundFreezeCoordinator.ts`, `opfsTempStream.ts`,
`p2pLanChannel.ts`, `passphraseCrypto.ts` and `storageProbes.ts` are thin domain-wired facades over
`@engine/*`; they stay `pedigree-domain` because they configure app-specific keys and policies.

### 8.3 `src/hooks/workspaceStore/` (new folder, `pedigree-domain`)

Forty-nine modules split out of `useWorkspaceStore.ts`, which closes the series at 1,790 lines
(IMP-332): two pure policy modules (`photoCacheBudget`, `backupReminder`), the restore orchestrator,
rev-keyed species selectors, the typed facades and React-free ports, three context slices
(`syncConflictSlice`, `vaultSlice`, `syncStateSlice`), the `storeNoticeActions` factories behind the
frozen return literal, and thirty-six sub-hooks — the twenty-two from the first pass (`useAnimalsCrud`,
`usePhotoMutations`, `useBreeding`, `useSpeciesProfileActions`, `useReservationSale`, `useAlertDismissals`,
`useCloudSyncActions`, `useOpfsVaultActions`, `useRollingBackupActions`, `useOpfsColdOffload`,
`useSyncConflictResolution`, `useSyncConflictDismissal`, `usePhotoCache`, `useBackupReminderActions`,
`useCareLogActions`, `useSpeciesOrdering`, `useSettingsActions`, `useSpeciesProfileWrites`,
`useSpeciesBackupAndMigration`, `useEntityAdapters`, `useBreedingAndTasks`) plus fourteen added since
(`useShowAndFeedActions`, `useDiagnosticsMaintenance`, `useSpeciesSelection`, `useBackupExports`,
`usePedigreeLookup`, `useCollectionActions`, `useBackupFileTransfers`, `useStorageStatus`,
`useStartupHydration`, `useSnapshotReload`, `useIdleMaintenance`, `useWorkspaceShellEffects`,
`useSyncActions`).
See `src/hooks/workspaceStore/README.md` for the map, the boundary (state, ports, wiring and the
200-key return stay in the store) and the contract rules.

### 8.4 `src/domain/` additions (`pedigree-domain`)

- `improvementClaims.ts` — the orphaned claim-pair helper the decisions-ledger cutover left behind;
  no runtime module imports it.
- `syncRetention.ts` — 120-day window plus 20k hard cap for the sync outbox.
- `syncConflictExpiry.ts` — resolved conflicts expire; unresolved ones never do.
- `moduleCatalog.ts` — classification rules behind `MODULES.md`.

### 8.5 Tooling (`ci-tooling`, outside the runtime layers)

`scripts/verify-chunk-graph.ts` (`verify:chunks`), `scripts/verify-contract-changelog.ts`
(`verify:contract`), `scripts/verify-site-identity.ts` + `scripts/siteIdentity.ts`. The gate map is `scripts/README.md`.

### 8.6 Documentation added

`docs/README.md` (index), `docs/contracts/store-contract.md`, `docs/decisions/0001-destructive-restore.md`,
and the layer READMEs in `src/engine/`, `src/features/`, `src/storage/`, `src/hooks/workspaceStore/`,
`src/domain/` and `scripts/`.

### 8.7 Extraction-readiness closure (IMP-156, IMP-159)

- `src/app/ports/` grew from 4 to 20 capability ports; every remaining component→storage runtime
  import moved behind one of them and `scripts/ui-storage-coupling-budget.json` is now `[]`.
- Three UI tests moved out of the framework layer to sit with the components they exercise:
  `printPreviewFileActions.test.ts`, `printPreviewHelpers.test.ts` and `parentPickerAndMemory.test.ts`
  now live in `src/components/__tests__/`.
- `scripts/rehearse-engine-extraction.ts` (`verify:extraction`) now also fails when any file in
  `src/engine`, `src/features` or `src/utils` — tests included — imports from `src/domain`,
  `src/app`, `src/storage`, `src/hooks` or `src/components`: the reach-back `tsc` cannot see, because
  it skips `__tests__`.

### 8.8 AI Studio sync domain additions

- `src/domain/animalTimeline.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/weatherOverlaySeries.ts` — `pedigree-domain` — Daily barn weather log validation and extreme heat/cold overlay series pure helper (WO-113).
- `src/domain/animalExit.ts` — `pedigree-domain` — Pure exit patch helper for the Record Exit dialog (WO-78).
- `src/domain/fosterPairing.ts` — `pedigree-domain` — Foster-kit pairing helper between simultaneous litters (WO-80).
- `src/domain/animalEditorGeneticsSectionTypes.ts` — `pedigree-domain` — Prop and state types for the animal editor genetics section parts (R10(b)).
- `src/domain/treatmentPresets.ts` — `pedigree-domain` — Saved medication and treatment presets helper (WO-81).
- `src/domain/healthWatchPins.ts` — `pedigree-domain` — Health Watch follow-up pin helper with UTC check-in dates and safe species-scoped storage (WO-86).
- `src/domain/rebreedPrefill.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/backupSafetyCheck.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/parentProductionScorecard.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/litterNameThemes.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/breedingRestWindow.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/mobileNavPrefs.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/ageBadge.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/nestboxPlanner.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/eLegFilters.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/quickJumpIndex.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/quickSnapPhotoTarget.ts` — `pedigree-domain` — Pure helper: chooses the default animal target for a quick-snap photo from the recent and active animals.
- `src/domain/memorialKeepsakeDocument.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/memorialSummary.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/lossTrendSummary.ts` — `pedigree-domain` — Pure helper: cause-of-loss and morbidity trend breakdown by season, age group, and cage zone (WO-90).
- `src/domain/barnSitterSheet.ts` — `pedigree-domain` — Pure helper: privacy-stripped caregiver sheet export ordered by cage row (WO-91).
- `src/domain/blankIntakeSheet.ts` — `pedigree-domain` — Pure helper: printable blank barn intake sheet fields and HTML (WO-109).
- `src/domain/fullBinderPack.ts` — `pedigree-domain` — Pure helper: one-click complete herd binder pack (WO-92).
- `src/domain/quarantineSummary.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/quarantineTimer.ts` — `pedigree-domain` — Pure helper: quarantine/biosecurity isolation timer with UTC date math.
- `src/domain/geneticGoalFinder.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/dataHealthFixers.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/varietyIdentifier.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/cloneLittermateDraft.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/plainEnglishGlossary.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/customSpeciesFields.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/carrierTestCandidates.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/taskZoneFilter.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/duplicateAnimalHint.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/dashboardPresets.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/adjacentAnimalNav.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/memoTemplates.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/sourceBreederDirectory.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/quietHours.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/voiceDictationSupport.ts` — `pedigree-domain` — Pure helper: voice dictation support for barn notes.
- `src/domain/transferPacket.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/qrCardDeepLink.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/compareTwoAnimals.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/seasonalTaskPacks.ts` — `pedigree-domain` — Optional species-neutral seasonal checklist packs with editable items and duplicate-aware task planning.
- `src/domain/barnClimate.ts` — `pedigree-domain` — Pure barn temperature log normalization and user-set high/low alert evaluator with no built-in thresholds.
- `src/domain/calendarFilters.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/feedRecallImpact.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/benchSession.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/taskSnooze.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/savedViews.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/growoutSpaceCalc.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/weanSplitPlan.ts` — `pedigree-domain` — Wean & Split Litter summary and disposition mapping (WO-79).
- `src/domain/penMoveActions.ts` — `pedigree-domain` — Tap-to-move and pen-swap helpers for the facility board (WO-100).
- `src/domain/downsizePreview.ts` — `pedigree-domain` — Read-only what-if downsize capacity and feed preview (WO-102).
- `src/domain/taxPrepBundle.ts` — `pedigree-domain` — Pure annual tax-prep bundle helper (WO-112 Slice A): groups sale/expense records into tax buckets, totals and copy-paste lines.
- `src/domain/ocrDraftSwap.ts` — `pedigree-domain` — OCR draft swap, suspicious-slot checks, zoom and UTC date helpers for the scanned pedigree review (WO-101).
- `src/domain/batchWeightDrafts.ts` — `pedigree-domain` — Bench table-mode draft validation, invalid-row counts and save payload builder (WO-82).
- `src/domain/pedigreeGapFinder.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/sequentialTattooId.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/dashboardQuickActions.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/speciesDueCounts.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/coldStorePeek.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/snapshotCompare.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/localeFormatter.ts` — `pedigree-domain` — Shared device-locale date, time, weekday and month formatter (one place for keeper-visible dates).
- `src/domain/settingsSearchIndex.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/importers/csvMappingRecipes.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/importers/importBatchHistory.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/syncAndExports/thermalLabelPresetTypes.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/syncAndExports/thermalLabelPresets.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/domain/photoOrder.ts` — `pedigree-domain` — Pure gallery display helpers (WO-77): immutable photo move and focal-point class map.
- `src/app/speciesDueCountsStore.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/app/displayPrefsPort.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/storage/displayPrefsStorage.ts` — `pedigree-domain` — Pedigree domain module added by the AI Studio sync.
- `src/utils/quickJumpTrigger.ts` — `extractable-ui-util` — Reusable UI/runtime utility from AI Studio sync.

### 8.9 Read-cost component splits

- `src/components/coatExplorer/SandboxGenotypeEditor.tsx` — `pedigree-domain` — Single-genotype editor split from `CoatExplorerSandbox.tsx`: herd seed, variety presets, prediction readout and locus allele picker grid.
- `src/components/founderAndHeritability/FounderCohortChart.tsx` — `pedigree-domain` — Birth-year cohort trend SVG chart, legend and data table split from `FounderAndHeritabilityPanel.tsx`.
- `src/components/founderAndHeritability/FounderPedigreeSection.tsx` — `pedigree-domain` — Pedigree-mode founder metric strip, scope toggle and ranked ancestor contribution list split from `FounderAndHeritabilityPanel.tsx`.
- `src/components/development/RuntimeSyncPanels.tsx` — `pedigree-domain` — Runtime & Sync workspace implementation moved from `RuntimeSyncWorkspace.tsx`, which keeps the export path.
- `src/components/herd/HerdCareJournalContent.tsx` — `pedigree-domain` — Care and show-leg journal implementation moved from `HerdCareJournal.tsx`, which keeps the export path.
- `src/components/herd/HerdCareJournalForm.tsx` — `pedigree-domain` — Care log entry form and its type-specific fields split from `HerdCareJournalContent.tsx`.
- `src/components/herd/HerdCareJournalHeader.tsx` — `pedigree-domain` — Care journal heading, action buttons and weight trend split from `HerdCareJournalContent.tsx`.
- `src/components/herd/HerdCareJournalHistory.tsx` — `pedigree-domain` — Care journal history rows, delete prompt and paging split from `HerdCareJournalContent.tsx`.
- `src/components/herd/herdCareJournalShared.ts` — `pedigree-domain` — Care journal props type and shared class tokens split from `HerdCareJournalContent.tsx`.
- `src/components/herd/HerdPrintPreviewOverlay.tsx` — `pedigree-domain` — Print preview overlay markup, document choice and toolbar controls split from `HerdOverlaysContent.tsx`.
- `src/components/herd/HerdOverlaysTypes.ts` — `pedigree-domain` — Shared herd overlay prop and preview document types split from `HerdOverlaysContent.tsx`.
- `src/components/keeperHelpDocumentationContent.ts` — `pedigree-domain` — Drafted keeper help topic data split from `keeperHelpDocumentation.ts`: frozen help docs, helper-derived labels and save notices.
- `src/app/moduleReferenceTableData.ts` — `pedigree-domain` — Raw Admin module reference table and row types split from `moduleReferenceTable.ts`: per-module copy, suite, evidence, hide effect, hide note and checker notes.
- `src/app/moduleReferenceTableDataFramework.ts` — `pedigree-domain` — Row types and the framework-module rows of `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: shell plumbing plus import/export integration rows.
- `src/app/moduleReferenceTableDataScreens.ts` — `pedigree-domain` — Content screen and workspace rows of `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: Dashboard through Printable Binder.
- `src/app/moduleReferenceTableDataTools.ts` — `pedigree-domain` — Content tool and feature-pack rows of `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: QR codes through Vet Visit Packet.
- `src/storage/pwaUpdateManagerState.ts` — `pedigree-domain` — Update state record, subscriber set, persisted policy, backup-verified gate flag, dismiss/rearm notice and idle guards split from `pwaUpdateManager.ts`.
- `src/storage/pwaUpdateManagerRemote.ts` — `pedigree-domain` — Uncached manifest polls, upgrade gate reads, deployed build check, worker registration and precache purge, apply reload handshake and status hook split from `pwaUpdateManager.ts`.
- `src/components/external-importer/ImportMappingColumns.tsx` — `pedigree-domain` — Spreadsheet column-mapping preview, saved recipes and column selects split from `ImportMappingSection.tsx`.
- `src/components/calendarImport/CalendarImportSectionsBody.tsx` — `pedigree-domain` — Thin entry re-exporting the calendar import dialog render and helpers from `calendarImportBodyHelpers.tsx`, so `CalendarImportSections.tsx` keeps the same export path.
- `src/components/calendarImport/calendarImportBodyHelpers.tsx` — `pedigree-domain` — Calendar import dialog render (modal shell and chrome, date window, file picker, status and empty states, review list and apply panel), refusal text, empty-file check, animal label helper and no-pairing summary lines moved from `CalendarImportSectionsBody.tsx`.
- `src/components/breeding/pairingLoggerSectionView.tsx` — `pedigree-domain` — Cage-side pairing logger panel (sire and dam pickers, quick-add, date, status, service fee, notes and auto-scheduled task preview) moved from `PairingLoggerSection.tsx`, which keeps the export path.
- `src/domain/exporters/registry/builtinExporterBodies.ts` — `pedigree-domain` — Built-in exporter descriptor metadata and payload bodies split from `builtinExporters.ts`: CSV, pedigree, showcase, binder, report, calendar, HerdBoss, transfer, worksheet and Evans XML exporters.
- `src/components/external-importer/ImportReviewSectionBody.tsx` — `pedigree-domain` — Lifecycle list, custom-species schedule card, conflict resolver, photo optimisation notices and progress bar split from `ImportReviewSection.tsx`.
- `src/components/speciesHubBlocks/tasksBlockContent.tsx` — `pedigree-domain` — Species hub tasks block task rows, checkoff trays and undo helper split from `tasksBlock.tsx`, which keeps the header, forms, Gantt branch and empty notices.
- `src/domain/sampleData/buildSampleDataForSpeciesHerd.ts` — `pedigree-domain` — Sample herd profile, seed spec, age ladder, animals, cages and archived ancestors split from `buildSampleDataForSpecies.ts`.
- `src/domain/sampleData/buildSampleDataForSpeciesRecords.ts` — `pedigree-domain` — Sample herd breedings, tasks, care logs, shows, feed, photo and fleece records split from `buildSampleDataForSpecies.ts`.
- `src/components/keeperHelpDocumentationContentPart1.ts` — `pedigree-domain` — Keeper help topic bodies for Active, Archived, and Retired; Backups, Restore and Backup Copies; Weights and Weigh-ins; and Breeding and Kindling, split from `keeperHelpDocumentationContent.ts`.
- `src/components/keeperHelpDocumentationContentPart2.ts` — `pedigree-domain` — Keeper help topic bodies for Litters and Kits; Tasks and the Master Task List; and Care Journal Entries, split from `keeperHelpDocumentationContent.ts`.
- `src/domain/exporters/registry/builtinExporterBodiesDocuments.ts` — `pedigree-domain` — Spreadsheet, pedigree document, report and calendar exporter bodies split from `builtinExporterBodies.ts`.
- `src/domain/exporters/registry/builtinExporterBodiesExternalSchemas.ts` — `pedigree-domain` — HerdBoss, animal transfer, registry worksheet and Evans XML exporter bodies split from `builtinExporterBodies.ts`.
- `src/components/DeviceCapabilityCardCopy.ts` — `pedigree-domain` — Device capability card class tokens, copy, install guidance and helper functions split from `DeviceCapabilityCardBody.tsx`.
- `src/components/DeviceCapabilityCardTierMatrix.tsx` — `pedigree-domain` — Device types and suggested limits matrix rows split from `DeviceCapabilityCardBody.tsx`.
- `src/domain/importers/herdBossSecondaryRecordRows.ts` — `pedigree-domain` — HerdBoss care, breeding, weight, treatment, notes/tasks, show and media-manifest row importers split from `herdBossSecondaryAndPhotos.ts`.
- `src/components/pedigree/PedigreeCanvasCard.tsx` — `pedigree-domain` — Pedigree canvas node card, genotype and flag overlays, branch expander button and canvas props type split from `PedigreeCanvas.tsx`.
- `src/components/pedigree/PedigreeCanvasView.tsx` — `pedigree-domain` — Pedigree canvas toolbar, legend, zoom and pan viewport, connector paths, generation labels and card layout moved from `PedigreeCanvas.tsx`, which keeps the export path.
- `src/domain/transferPacketCodec.ts` — `pedigree-domain` — Transfer packet constants, types, byte and photo helpers, ancestor-cycle check and packet validation split from `transferPacket.ts`, which re-exports its public names.

### 8.10 Read-cost test splits

- `src/components/__tests__/externalImporterPanel.deep.render.helper.tsx` — `pedigree-domain` — Shared mocks, fixtures and render helpers split from `externalImporterPanel.deep.render.test.tsx`.
- `src/components/__tests__/externalImporterPanel.deep.render.spreadsheet.test.tsx` — `pedigree-domain` — Spreadsheet review tests split from `externalImporterPanel.deep.render.test.tsx`.
- `src/components/__tests__/externalImporterPanel.deep.render.commit.test.tsx` — `pedigree-domain` — Commit, diagnostics and review draft guard tests split from `externalImporterPanel.deep.render.test.tsx`.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.helper.tsx` — `pedigree-domain` — Shared mocks, fixtures, calendar snapshot helper and render helpers split from `settingsAndSyncScreenFlows.render.test.tsx`.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.backupLaunchers.test.tsx` — `pedigree-domain` — Backup, install, launcher and logo flows split from `settingsAndSyncScreenFlows.render.test.tsx`.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.calendar.test.tsx` — `pedigree-domain` — Calendar connection flows split from `settingsAndSyncScreenFlows.render.test.tsx`.
- `src/components/__tests__/herdRegistry.render.helper.tsx` — `pedigree-domain` — Shared mocks, fixtures, cached default workspace and render helpers split from `herdRegistry.render.test.tsx`.
- `src/components/__tests__/herdRegistry.render.care.test.tsx` — `pedigree-domain` — Animal page care log, weight and sample-data flows split from `herdRegistry.render.test.tsx`.
- `src/hooks/__tests__/utilsFeaturesAppResiduals.helper.tsx` — `pedigree-domain` — Shared calendar mock, browser/calendar fixtures and cached sample-snapshot clone helper split from `utilsFeaturesAppResiduals.test.tsx`.
- `src/hooks/__tests__/utilsFeaturesAppResiduals.shims.test.tsx` — `pedigree-domain` — Old-browser shim, blob reader and workspace store residual arms split from `utilsFeaturesAppResiduals.test.tsx`.
- `src/hooks/__tests__/utilsFeaturesAppResiduals.hooks.test.tsx` — `pedigree-domain` — Browser file action, route, keyboard inset, module hider and reload selection residual arms split from `utilsFeaturesAppResiduals.test.tsx`.
- `src/components/__tests__/componentsScreenPanelsResiduals.helper.tsx` — `pedigree-domain` — Shared mocks, cached snapshot clone helpers and render helpers split from `componentsScreenPanelsResiduals.test.tsx`.
- `src/components/__tests__/componentsScreenPanelsResiduals.panels.test.tsx` — `pedigree-domain` — SampleDataNotice, PlatformSpeciesSelector, show-results editor and module badge inspector residual arms split from `componentsScreenPanelsResiduals.test.tsx`.
- `src/components/__tests__/componentsScreenPanelsResiduals.backlog.test.tsx` — `pedigree-domain` — PairingComparisonMatrix and DevelopmentScreen backlog residual arms split from `componentsScreenPanelsResiduals.test.tsx`.
- `src/domain/__tests__/mergeTrain.helper.ts` — `pedigree-domain` — Shared git fixture templates, setup and default drain options split from `mergeTrain.test.ts`; no DOM setup.
- `src/domain/__tests__/mergeTrain.drainerAndLiveDocs.test.ts` — `pedigree-domain` — FIFO drainer part 2 and LIVE_DOCS/docs-only lane tests split from `mergeTrain.test.ts`.
- `src/components/__tests__/diagnosticsAndSupportPanel.deep.helper.ts` — `pedigree-domain` — Shared mocks, fixtures and pure panel prop builder split from `diagnosticsAndSupportPanel.deep.render.test.tsx`; no jsdom environment or render setup.
- `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.part2.test.tsx` — `pedigree-domain` — Diagnostics and support panel deep render maintenance tests and one export flow split from `diagnosticsAndSupportPanel.deep.render.test.tsx`.
- `src/components/__tests__/breedingScreen.deep.helper.ts` — `pedigree-domain` — Shared fixtures, prop builder, decorative icon mock and mock reset split from `breedingScreen.deep.render.test.tsx`; no jsdom directive or render setup.
- `src/components/__tests__/breedingScreen.deep.render.part2.test.tsx` — `pedigree-domain` — BreedingScreen ledger part 2 and litter outcome tests split from `breedingScreen.deep.render.test.tsx`.
- `src/storage/__tests__/storageBacklogResiduals.helper.ts` — `pedigree-domain` — Shared mocks, fixtures, storage module re-exports and cached empty-shell snapshot template split from `storageBacklogResiduals.test.ts`; no jsdom directive or render setup.
- `src/storage/__tests__/storageBacklogResiduals.part2.test.ts` — `pedigree-domain` — Fallback worker, IndexedDB, folder sync and outbox tests split from `storageBacklogResiduals.test.ts`.
- `src/hooks/__tests__/breeding.helper.ts` — `pedigree-domain` — Shared fixtures, dependency builder and storage module re-exports split from `breeding.test.ts`; no jsdom directive or render setup.
- `src/hooks/__tests__/breeding.part2.test.ts` — `pedigree-domain` — Complete-task, optional outcome, kindling CSV and pre-birth kindling tests split from `breeding.test.ts`.
- `src/storage/__tests__/sqliteRowWritersCoverage.helper.ts` — `pedigree-domain` — Shared sql.js setup, schema seed template, row reader and module re-exports split from `sqliteRowWritersCoverage.test.ts`; no jsdom directive or render setup.
- `src/storage/__tests__/sqliteRowWritersCoverage.part2.test.ts` — `pedigree-domain` — SQLite row writer coverage part 2 split from `sqliteRowWritersCoverage.test.ts`.
- `src/components/__tests__/printPreviewModes.render.helper.ts` — `pedigree-domain` — Shared mocks, fixture constants, document strings and ports split from `printPreviewModes.render.test.tsx`; no jsdom directive or render setup.
- `src/components/__tests__/printPreviewModes.render.part2.test.tsx` — `pedigree-domain` — Copy summary, printed stage, option rails, guards and cleanup tests split from `printPreviewModes.render.test.tsx`.
- `src/storage/__tests__/sqliteRowMappersCoverage.helper.ts` — `pedigree-domain` — Shared mapper imports, photo constant and parse harness split from `sqliteRowMappersCoverage.test.ts`; no jsdom directive or render setup.
- `src/storage/__tests__/sqliteRowMappersCoverage.part2.test.ts` — `pedigree-domain` — Feed, ledger, youth, waitlist, wool, journal and judge row mapper tests split from `sqliteRowMappersCoverage.test.ts`.
- `src/components/__tests__/importExportHubModes.render.helper.ts` — `pedigree-domain` — Shared mocks, fixtures, row builders and module re-exports split from `importExportHubModes.render.test.tsx`; no jsdom directive and no render setup.
- `src/components/__tests__/importExportHubModes.render.part2.test.tsx` — `pedigree-domain` — Download, shell file, archive export, cold store preference and section layout tests split from `importExportHubModes.render.test.tsx`.
- `src/components/__tests__/homeSpeciesScreenFlows.render.helper.ts` — `pedigree-domain` — Shared mocks, fixtures, snapshot builders and module re-exports split from `homeSpeciesScreenFlows.render.test.tsx`; no jsdom directive and no render setup.
- `src/components/__tests__/homeSpeciesScreenFlows.render.part2.test.tsx` — `pedigree-domain` — Card alert, empty workspace and redesigned home order tests split from `homeSpeciesScreenFlows.render.test.tsx`.
- `src/components/__tests__/homeSpeciesScreenFlows.node.test.ts` — `pedigree-domain` — DOM-free shell menu source check split from `homeSpeciesScreenFlows.render.test.tsx` into the node project.
