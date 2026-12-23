# Extraction Inventory: Framework vs. Domain Modularity

**Date:** 2026-12-02 — re-measured against the tree; the 2026-11-28 delta is folded into this pass  
**Target Architecture:** Alpha 3 Three-Layer Modularity (`@engine/*`, `@features/*`, `@app/*`) — baseline lock  
**Status:** 100% non-test file classification across `src/domain/`, `src/features/`, `src/app/`, `src/storage/`, and `src/utils/`; boot-entry lock verified; zero domain terms in shared/reusable modules; zero component→storage runtime edges; `src/engine`, `src/features` and `src/utils` name no domain/app/storage/hooks/components code in sources or tests, so they are extraction-ready. Standalone `engine` (`/engine`) package creation itself is an owner scope decision (ROADMAP §2 places it out of scope for v0.1.0-alpha.3). The tree it classifies is the one `npx tsx scripts/list-modules.ts --check` renders: 67 framework/non-content modules and 1,108 content-specific ones, all accounted for here and in `MODULES.md`.

---

## 0. Phase 1 Audit & Plan Reconciliation

### 0.1 Temporary Plan Cleanup Note
- Completed temporary root plan files (the hygiene, modularity and module-scaffold plans) were removed after all hygiene, decoupling, wrapper contract, and isolated core verification gates passed.

### 0.2 Boot-Entry Lock Baseline (Read-Only Checksums)
The following startup/entry files are locked during the modularity pass to preserve active boot testing and ES2018 boot stability:
- `src/main.tsx` — SHA-256: `b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc`
- `src/App.tsx` — SHA-256: `7e1491053f35d8ee9499c5d7e44faca77f1d5b431eef8a0cf2db35ec08b7ab0c`
- `index.html` — SHA-256: `a05edcb972da94c16bd7fcf19fb46777ed28b37df269d22486e252f771dc351c`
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

## 1. `src/engine/` & `src/domain/` File-by-File Inventory (246 Non-Test Files: 60 in `src/engine/`, 186 in `src/domain/`)


Entry and prose modules are one group bullet per family in §1.3, so adding an improvement entry updates one count and never grows this list.
### 1.1 Content-Agnostic Engine Modules (`extractable-engine` — 60 files in `src/engine/`; the two `src/domain/` compatibility shims were retired in IMP-142)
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

- `src/domain/humanAttentionRegister.ts` — `pedigree-domain` — The owner's attention register: 62 rows across thirteen sections, each anchored to the file and substring that make it true. Consumed by `HumanAttentionRegisterPage` and gated by `scripts/verify-human-register.ts`.

These files preserve 100% of Alpha 2 public exports and domain defaults while delegating engine algorithms to `@engine/primitives/*`:
- `src/domain/archiveInspector.ts` — `pedigree-domain` — Delegates set impact math to `@engine/primitives/genericSync`.
- `src/domain/deviceCapability.ts` — `pedigree-domain` — Delegates hardware/browser classification and gates to `@engine/primitives/deviceCapabilityProfile`.
- `src/domain/encryptedExport.ts` — `pedigree-domain` — Delegates envelope validation, ZIP wrapping, and extraction to `@engine/primitives/crypto`.
- `src/domain/exporters/exporterTypes.ts` — `pedigree-domain` — Binds `GenericExporterDescriptor` to Pedigree snapshot payloads.
- `src/domain/exporters/registry.ts` — `pedigree-domain` — Delegates exporter catalog/registry mechanics to `@engine/primitives/genericRegistries`.
- `src/domain/importers/importerTypes.ts` — `pedigree-domain` — Binds `GenericPlatformImporter` to Pedigree import previews.
- `src/domain/importers/pdfScanExtractor.ts` — `pedigree-domain` — Delegates PDF extraction to `@engine/primitives/pdfDocumentExtractor`.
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
- `src/domain/snapshotChecksum.ts` — `pedigree-domain` — Canonical snapshot SHA-256 (payload/order normalised) behind restore checksum verification.
- `src/domain/themePalette.ts` — `pedigree-domain` — Delegates palette math and CSS variable generation to `@engine/primitives/themeColor`.

### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 165 files)
- `src/domain/adminQuickAdd.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alerts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalUsage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaBreeds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaIdentity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupIntegrity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVault.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bench.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bodyConditionScale.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bootEntryLocks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingPairingEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingTickSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedSpelling.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportApply.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportMatching.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSample.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSettings.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportTasks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreGlossary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/csvExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/engineNamePolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/exporters/exporterLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/formatTags.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/alleleInference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/genotypeParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/pairingSimulation.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/speciesSpecs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/grandChampionLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/handoverPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvDateWindow.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/sharedImportReaders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/interruptedActionNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journal.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/litterKitCount.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/lostAndFound.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/milestones.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/animalEditorGuards.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/breedingDateRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/herdRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/ledgerAndModules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/primitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/settingsAndSpecies.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesAgeBounds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPack.interface.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPresets.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/weightInput.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/onboarding.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/blankPedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/breedingCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/htmlDocumentPdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfDocument.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfPrimitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/petBirthCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/printPageFill.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfPrintability.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAncestorCell.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeDepthRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/printPageBox.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/sampleDataNudges.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleDataPurge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/scheduler.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showDocuments.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showResults.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesRecordBreakdown.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/stockSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageStress.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundleText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/swNavigationPlan.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncExportBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/diffing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/merge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskListPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskMaster.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/tasksScreenPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceTidy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 1103 files)
- `src/domain/adminQuickAdd.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alerts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalUsage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaBreeds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaIdentity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupIntegrity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVault.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bench.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bodyConditionScale.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bootEntryLocks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingPairingEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingTickSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedSpelling.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportApply.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportMatching.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSample.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSettings.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportTasks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreGlossary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/csvExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/engineNamePolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/exporters/exporterLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/formatTags.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/alleleInference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/genotypeParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/pairingSimulation.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/speciesSpecs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/grandChampionLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/handoverPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvDateWindow.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/sharedImportReaders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/interruptedActionNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journal.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/litterKitCount.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/lostAndFound.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/milestones.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/animalEditorGuards.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/breedingDateRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/herdRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/ledgerAndModules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/primitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/settingsAndSpecies.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesAgeBounds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPack.interface.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPresets.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/weightInput.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/onboarding.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/blankPedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/breedingCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/htmlDocumentPdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfDocument.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfPrimitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/petBirthCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/printPageFill.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfPrintability.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAncestorCell.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeDepthRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/printPageBox.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/sampleDataNudges.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleDataPurge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/scheduler.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showDocuments.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showResults.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesRecordBreakdown.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/stockSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageStress.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundleText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/swNavigationPlan.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncExportBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/diffing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/merge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskListPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskMaster.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/tasksScreenPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceTidy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 1069 files)
- `src/domain/adminQuickAdd.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alerts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalUsage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaBreeds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaIdentity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupIntegrity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVault.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bench.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bodyConditionScale.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bootEntryLocks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingPairingEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingTickSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedSpelling.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportApply.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportMatching.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSample.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSettings.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportTasks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreGlossary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/csvExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/engineNamePolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/exporters/exporterLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/formatTags.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/alleleInference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/genotypeParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/pairingSimulation.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/speciesSpecs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/grandChampionLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/handoverPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvDateWindow.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/sharedImportReaders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/interruptedActionNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journal.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/litterKitCount.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/lostAndFound.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/milestones.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/animalEditorGuards.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/breedingDateRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/herdRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/ledgerAndModules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/primitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/settingsAndSpecies.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesAgeBounds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPack.interface.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPresets.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/weightInput.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/onboarding.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/blankPedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/breedingCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/htmlDocumentPdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfDocument.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfPrimitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/petBirthCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/printPageFill.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfPrintability.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAncestorCell.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeDepthRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/printPageBox.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/sampleDataNudges.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleDataPurge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/scheduler.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showDocuments.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showResults.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesRecordBreakdown.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/stockSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageStress.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundleText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/swNavigationPlan.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncExportBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/diffing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/merge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskListPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskMaster.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/tasksScreenPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceTidy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 1053 files)
- `src/domain/adminQuickAdd.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alerts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/animalUsage.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaBreeds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/arbaIdentity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupIntegrity.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVault.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/backupVaultMerge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/batchPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bench.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binder.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/binderSections.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bodyConditionScale.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/bootEntryLocks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingPairingEdit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedingTickSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/breedSpelling.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportApply.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportMatching.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSample.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportSettings.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/calendarImportTasks.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreGlossary.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/coldStoreNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/csvExport.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/engineNamePolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/exporters/exporterLabels.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/formatTags.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/alleleInference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/genotypeParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/pairingSimulation.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/genetics/speciesSpecs.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/grandChampionLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/handoverPack.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/healthReference.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvDateWindow.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/sharedImportReaders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/interruptedActionNotice.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/journal.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/litterKitCount.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/lostAndFound.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/milestones.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/animalEditorGuards.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/breedingDateRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/helpers.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/herdRecords.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/ledgerAndModules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/primitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/settingsAndSpecies.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesAgeBounds.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPack.interface.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/speciesPresets.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/models/weightInput.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/onboarding.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingLabel.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/blankPedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/breedingCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/htmlDocumentPdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfDocument.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pdfPrimitives.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/pedigreePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/petBirthCertificatePdf.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdf/printPageFill.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pdfPrintability.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeAncestorCell.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreeDepthRules.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/printPageBox.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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
- `src/domain/sampleDataNudges.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/sampleDataPurge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/scheduler.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showDocuments.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/showResults.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/speciesRecordBreakdown.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/stockSheetPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/storageStress.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/supportBundleText.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/swNavigationPlan.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncExportBuilders.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/conflictTypes.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/diffing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/syncOutbox/merge.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskListPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/taskMaster.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/tasksScreenPrint.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
- `src/domain/workspaceTidy.ts` — `pedigree-domain` — Domain-specific business logic, catalog, or Alpha 2 compatibility facade.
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

## 3. `src/app/` File-by-File Inventory (62 Non-Test Files — All `pedigree-domain`)

- `src/app/index.ts` — `pedigree-domain` — Application layer barrel export.
- `src/app/activeNavParent.ts` — `pedigree-domain` — `ACTIVE_NAV_PARENT` and `resolveActiveNavRoute`: the one nested-route → nav-button map both navigation bars read so a parent stays lit.
- `src/app/appConfig.interface.ts` — `pedigree-domain` — Re-exports the sterilized `IAppConfiguration` contract from `@engine/primitives/appConfig`, keeps `AppRuntimeServices`, and adds the `IPedigreeAppConfiguration` domain fields.
- `src/app/backupNowAction.ts` — `pedigree-domain` — Admin rescue Back Up Now action: hydrates the snapshot, merges OPFS cold-store bundles, blocks an empty export over a non-empty live herd, and streams the existing full workspace backup through the local save with no network.
- `src/app/adminData.ts` — `pedigree-domain` — Unpacks the build-compressed Admin payload (`virtual:admin-data`): the owner register rows with their reviewed-on stamp and the operator markdown pages, inflated once when the lazy Admin chunk loads.
- `src/app/contentPluginManifest.ts` — `pedigree-domain` — Dependency-free declarative metadata manifest (`id`, `kind`, `defaultStatus`, `routePath`, `deepLinkable`, `modulePath`, `exportName`) for all 25 content modules (18 route-backed screens and 7 route-less panels).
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
- `src/app/devHmrClientStub.ts` — `pedigree-domain` — The dev-only Vite HMR stand-in served as `/@vite/client`: the exact source string `vite.config.ts` answers with, real `updateStyle`/`removeStyle` (dev CSS injection is part of the module contract, IMP-566) and a socket-free hot context. Exported as a string so the tested text and the served text cannot drift.
- `src/app/animalProfileSchema.ts` — `pedigree-domain` — Domain animal profile schema normalization and JSON serialization.
- `src/app/animalCsvConfig.ts` — `pedigree-domain` — Pedigree animal CSV import/export schemas.
- `src/app/storageStressRun.ts` — `pedigree-domain` — The Admin Storage Stress page's write and remove plans: one database write per table at any size, so a run's cost grows with its rows and not with the square of them.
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
- `src/app/ports/installPrompt.tsx` — `pedigree-domain` — Install/offline capability port: owns the `src/storage/storageProtection` import so `PWAInstallButton`/`OfflineIndicator` render from an injected `InstallPromptPort` (IMP-145).
- `src/app/ports/ideasBacklog.tsx` — `pedigree-domain` — Offline captured-ideas capability port: owns the `src/storage/capturedIdeasStore` import so `SuggestionsBacklogScreen` loads, saves, removes and clears ideas through an injected `IdeasBacklogPort` (IMP-147).
- `src/app/ports/diagnostics.ts` — `pedigree-domain` — Crash/diagnostics capability port: owns the `crashLogger`, `backgroundFreezeCoordinator` and `offThreadWorkerClient` imports so `CrashErrorBoundary`, `DevelopmentErrorBoundary` and `AsyncErrorToastHost` log, summarise and dismiss through `getDiagnosticsPort()` (IMP-151).
- `src/app/ports/imageOptimizer.ts` — `pedigree-domain` — Image-optimization capability port: owns the `webImageOptimizer` import so the animal editor, photo gallery, importer panel, print preview and three screens call `getImageOptimizerPort()` instead of compressing through a storage module (IMP-154).
- `src/app/ports/storageStress.ts` — `pedigree-domain` — Storage facts for the Admin Storage Stress page: owns the `storageProtection`, `storageProbes` and `deviceCapabilityDetector` edges for its pre-run backup, bytes-on-disk report and device line.
- `src/app/ports/adminQuickAddRun.ts` — `pedigree-domain` — Admin Quick Add write path: saves generated `qadd-` animals then photos and clears only the supplied `qadd-` photo and animal ids through the Storage Stress adapter shape.
- `src/app/ports/storageProtection.ts` — `pedigree-domain` — Persistent-storage, connectivity and PWA install capability port; owns the `src/storage/storageProtection` edge for the settings, calendar, health, cloud-folder, crash and diagnostics surfaces (IMP-156).
- `src/app/ports/localSyncChannels.ts` — `pedigree-domain` — Cross-tab/local sync channel capability port for the scheduler, species dashboard, backup vault and hub screens (IMP-156).
- `src/app/ports/offThreadWorkerClient.ts` — `pedigree-domain` — Off-main-thread worker capability port for the developer console, import hub and external importer (IMP-156).
- `src/app/ports/opfsStorage.ts` — `pedigree-domain` — OPFS cold store/vault storage capability port for the developer console, import hub and backup vault (IMP-156).
- `src/app/ports/cloudAppFolderSync.ts` — `pedigree-domain` — Pass-through port exposing the cloud app-folder sync capability to the app layer (IMP-457).
- `src/app/ports/deviceCapabilityDetector.ts` — `pedigree-domain` — Device capability detection capability port for the developer console, import hub and diagnostics panel (IMP-156).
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

## 4. `src/storage/` File-by-File Inventory (48 Non-Test Files — Phase 3 Storage Alignment)

All legacy browser/worker storage modules are classified `pedigree-domain` in Phases 1–3 (`storageProbes`, `opfsTempStream`, `passphraseCrypto`, `backgroundFreezeCoordinator`, `p2pLanChannel`, `photoHydration`, `localSyncChannels`, `storageProtection`, `cloudAppFolderSync`, and `weatherForecast` delegate engine primitives to `@engine/storage/*` & `@engine/primitives/*`):
- `src/storage/activeWorkspaceAdapter.ts` — `pedigree-domain` — The one open adapter handle: the setter the workspace store calls where it builds the adapter, and the getter the Admin Storage Stress port reads. Two importers, enforced by `verify:active-adapter`.
- `src/storage/archiveAndImport.worker.ts` — `pedigree-domain` — Off-thread `.ZIP` backup and external archive import Web Worker.
- `src/storage/reminderScheduler.ts` — `pedigree-domain` — Persisted reminder opt-in, snoozes, delivered-key watermark and service-worker notification delivery (IMP-173).
- `src/storage/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Page lifecycle freeze/resume flush coordinator facade over `@engine/storage/lifecycleCoordinator`.
- `src/storage/ocrEngineAssets.ts` — `pedigree-domain` — The single `OCR_ENGINE_PATHS` object both tesseract `createWorker` call sites spread, so the engine resolves from the app origin instead of a CDN (IMP-387).
- `src/storage/capturedIdeasStore.ts` — `pedigree-domain` — Local storage store for captured user ideas.
- `src/storage/cloudAppFolderSync.ts` — `pedigree-domain` — File System Access API / OAuth cloud folder sync driver.
- `src/storage/coldStoreMigration.ts` — `pedigree-domain` — One-time, chunked move of an older build's offloaded bundles into `/cold`, writing the cold index last and deleting the old folder only after the move finishes.
- `src/storage/bootLog.ts` — `pedigree-domain` — Boot and crash record: one entry per opening and per notice, in a bounded localStorage ring written before the database opens.
- `src/storage/crashLogger.ts` — `pedigree-domain` — Boot crash loop guard and diagnostic ring buffer.
- `src/storage/crashLogStore.ts` — `pedigree-domain` — Diagnostic ring buffer, IndexedDB log store, retention pruning, and async error toasts.
- `src/storage/databaseChange.ts` — `pedigree-domain` — The one `storage` change event: the listener set the database owner publishes to after a committed save or a clear, kept apart from the store so a listener does not pull file-system code into its chunk.
- `src/storage/databaseStore.ts` — `pedigree-domain` — The one owner of the saved database image: lane choice (`/db` on OPFS, IndexedDB on an older browser), a save verified by reading it back, the one-time verified migration of the old copy, a `/db`-only reset, and the one `storage` change event every reader follows.
- `src/storage/deviceCapabilityDetector.ts` — `pedigree-domain` — Browser hardware signal probe and capability hook.
- `src/storage/factoryWipe.ts` — `pedigree-domain` — The raw factory wipe: releases tracked IndexedDB connections, deletes every database on the origin, unregisters the service worker, deletes every cache, empties `localStorage` and `sessionStorage`, and removes every OPFS entry, reporting any store that refused. No adapter, so a database that will not open cannot refuse the clean-up.
- `src/storage/feedTagOcr.ts` — `pedigree-domain` — Feed tag image OCR runner.
- `src/storage/localSyncChannels.ts` — `pedigree-domain` — Cross-tab mutex/commit bus facade over `@engine/storage/crossTabSync` and directory handle store.
- `src/storage/localSyncFolderHandles.ts` — `pedigree-domain` — Sync IndexedDB core, delta payloads, device counter, persisted folder handles and File System Access folder sync, re-exported by `localSyncChannels.ts`.
- `src/storage/offThreadWorkerClient.ts` — `pedigree-domain` — Main-thread Web Worker RPC client with fallback.
- `src/storage/opfsStorage.ts` — `pedigree-domain` — OPFS `/tmp`, `/backups`, `/cold` vault manager and IDB rescue dumps.
- `src/storage/opfsNamespaceAndCanary.ts` — `pedigree-domain` — `/backups` namespace lock, vault index, retention and save; export canary, IDB rescue dump and namespace inspection, re-exported by `opfsStorage.ts`.
- `src/storage/opfsTempStream.ts` — `pedigree-domain` — Streaming OPFS temporary export writer facade over `@engine/storage/opfsStream`.
- `src/storage/p2pLanChannel.ts` — `pedigree-domain` — WebRTC DataChannel peer sync facade over `@engine/storage/lanWebRtcTransport`.
- `src/storage/passphraseCrypto.ts` — `pedigree-domain` — WebCrypto PBKDF2 + AES-256-GCM passphrase encryption facade over `@engine/primitives/crypto`.
- `src/storage/pedigreeOcrScanner.ts` — `pedigree-domain` — Browser `TextDetector` / Tesseract OCR pipeline for pedigree cards.
- `src/storage/photoHydration.ts` — `pedigree-domain` — Bounded LRU photo data URL cache (`@engine/primitives/boundedCache`) and lazy hydration helpers.
- `src/storage/pwaUpdateManager.ts` — `pedigree-domain` — Service Worker registration and update prompt controller.
- `src/storage/storageNamespace.ts` — `pedigree-domain` — BASE_URL storage key and OPFS namespace wrapper over `@engine/storage/storageNamespace`.
- `src/storage/sqliteIdbPersistence.ts` — `pedigree-domain` — IndexedDB persistence, quota recovery, and browser cache purge helpers for `WebSqliteAdapter`.
- `src/storage/sqliteRowMappers.ts` — `pedigree-domain` — SQLite row-to-domain mappers (`mapSettingsRow`, `mapSqliteAnimalRow`, `mapCageRow`, …) that rebuild barn models from query rows for `WebSqliteAdapter`.
- `src/storage/sqliteMutationHelpers.ts` — `pedigree-domain` — Transaction envelope plus generic batch-write and multi-row delete helpers (`runSqliteTransaction`, `writeRowsInTransaction`, `deleteRowsForIds`) shared by every `WebSqliteAdapter` write path.
- `src/storage/sqliteRowWriters.ts` — `pedigree-domain` — SQLite row upsert/delete writers (`upsertSettingsRow`, `upsertAnimalRow`, …) that bind barn models to statements inside `WebSqliteAdapter` transactions.
- `src/storage/sqliteSnapshotReaders.ts` — `pedigree-domain` — Snapshot row readers (`readSnapshotFromDatabase`, `queryObjectsFromDb`, `mapAnimalRow`) that rebuild every barn table into a `WorkspaceSnapshot` for `WebSqliteAdapter`.
- `src/storage/sqliteSchema.ts` — `pedigree-domain` — Canonical SQLite schema DDL (`PEDIGREE_SQLITE_SCHEMA`) shared across SQLite adapters.
- `src/storage/storageAdapter.ts` — `pedigree-domain` — Alpha 2 `StorageAdapter` contract.
- `src/storage/sampleSeedSnapshot.ts` — `pedigree-domain` — The one lazy door to the sample-herd builder for storage callers (IMP-469).
- `src/storage/storageProbes.ts` — `pedigree-domain` — Browser storage quota and probe facade over `@engine/storage/browserProbes`.
- `src/storage/storageProtection.ts` — `pedigree-domain` — Persistent storage request and eviction guardrails (decoupled via `configureStorageProtectionBridge` and `@engine/storage/browserProbes`).
- `src/storage/themeColorSync.ts` — `pedigree-domain` — Pins the `theme-color` meta to the app’s own light/dark setting by collapsing the two pre-script `prefers-color-scheme` copies into one (IMP-491).
- `src/storage/vetDocsFolder.ts` — `pedigree-domain` — Local vet document attachment folder storage.
- `src/storage/weatherForecast.ts` — `pedigree-domain` — Local weather advisory cache.
- `src/storage/writeAccounting.ts` — `pedigree-domain` — The running total of database bytes written since a reset, fed by the adapter's one persistence seam and read by the Storage Stress page for its per-run figure.
- `src/storage/webImageOptimizer.ts` — `pedigree-domain` — Offscreen/Canvas WebP/JPEG image compressor.
- `src/storage/webSqliteAdapter.ts` — `pedigree-domain` — Alpha 2 SQLite WASM + IndexedDB barn database engine with optional `IStorageAdapter` backing store seam for iOS `WKWebView`.
- `src/storage/webSqliteEntityWrites.ts` — `pedigree-domain` — The abstract base class for the adapter's entity writes: every `save*`/`delete*` method, the shared write helpers and the fallback snapshot mergers (IMP-555).
- `src/storage/webSqliteSchema.ts` — `pedigree-domain` — The schema version, the forward-only `ALTER TABLE ... ADD COLUMN` ladder, `applySchemaMigrations`, `readSqliteUserVersion` and the newer-build guard, re-exported through the adapter (IMP-552).
- `src/storage/webSqliteRuntime.ts` — `pedigree-domain` — The memoized lazy `sql.js` runtime and WASM URL loader the adapter opens on its first storage call (IMP-552).
- `src/storage/webSqlitePhotoReads.ts` — `pedigree-domain` — The six photo data-URL readers for animal galleries, feed-bag tags and ledger receipts, taking `db` and the fallback snapshot as parameters (IMP-552).

---

## 5. `src/utils/` File-by-File Inventory (16 Non-Test Files — All `extractable-ui-util`)

### 5.1 Reusable UI & Runtime Utilities (`extractable-ui-util` — 16 files)
- `src/utils/canvasUtils.ts` — `extractable-ui-util` — Pure browser `<canvas>` / `OffscreenCanvas` GPU memory release and safe pixel-area clamping helpers.
- `src/utils/comboboxListPlacement.ts` — `extractable-ui-util` — Pure dropdown-list placement geometry: five-row height cap, below/above choice, and clamping to the visible band above a dialog footer.
- `src/utils/comboboxNav.ts` — `extractable-ui-util` — Pure keyboard navigation state helper for accessible comboboxes.
- `src/utils/es2018Shims.ts` — `extractable-ui-util` — Minimal ES2018 browser compatibility shims (`globalThis`, `allSettled`, `fromEntries`, `flat`/`flatMap`, `Blob` readers).
- `src/utils/freshShellReload.ts` — `extractable-ui-util` — Pure marker and message names for the one stale-shell recovery reload (`?fresh=` address marker, session key, worker precache request/ack) shared by the route loader, the worker and the update manager (IMP-618).
- `src/utils/keeperActionField.tsx` — `extractable-ui-util` — Shared optional "What were you doing?" crash/recovery field component and DOM reader (`CRASH-REPORT-6`).
- `src/utils/lazyRoute.tsx` — `extractable-ui-util` — Content-agnostic code-splitting `lazyNamedRoute`, `RouteLoadingFallback`, and `RouteErrorBoundary` using `--ui-*` tokens and `configureLazyRouteDefaults`.
- `src/utils/staleShell.ts` — `extractable-ui-util` — Load-time stale-shell check: compares the compiled build stamp (`import.meta.env.VITE_BUILD_COMMIT`) and the running entry chunk with the deployed `/build.json`, so a route is told the copy is older before a chunk fails (IMP-618).
- `src/utils/useAccessibleDialog.ts` — `extractable-ui-util` — Accessible modal focus trap and Escape-key hook.
- `src/utils/useActionNotice.ts` — `extractable-ui-util` — Placed success/error notice hook with a readable minimum, dismiss, scroll/busy pause, and sticky errors.
- `src/utils/useAsyncSubmitLock.ts` — `extractable-ui-util` — Re-entrancy guard hook for async form submissions.
- `src/utils/useKeyboardInset.ts` — `extractable-ui-util` — Publishes covered viewport height as `--kb-inset` on `<html>` so form-bearing sheets shrink above the on-screen keyboard.
- `src/utils/useVirtualWindow.ts` — `extractable-ui-util` — ES2018 scroll window virtualizer hook for large lists and tables.
- `src/utils/perfTiming.ts` — `extractable-ui-util` — Bounded labelled timing recorder for long operations.
- `src/utils/webFileActions.ts` — `extractable-ui-util` — Bridge-agnostic browser/native binary download and share helpers configured via `configureWebFileBridge`.
- `src/utils/webPdfActions.ts` — `extractable-ui-util` — Content-agnostic offscreen-canvas raster-to-JPEG encoder and generic `buildAndDownloadPdfDocument` helper.

---

## 6. UI, State Store & Native Shell Boundaries (Reference Summary)
- **UI Components (`src/components/*`):** Domain screens, editors, and modals remaining in the application layer.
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

`webSqliteAdapter.ts` now delegates to ten modules that carry no UI concerns of their own:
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
