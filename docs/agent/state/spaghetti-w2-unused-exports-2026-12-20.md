SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — W2 unused-export look, 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Job:** W2 look job (read-only): unused-export scan on fresh `origin/main`, evidence for each symbol, keep reasons and measured coverage effect.
**Base:** fresh `origin/main` `e9fe87d2e` in `AskKim/A3-5`; main moved past the quoted `64518157d`.
**Chat / branch:** Freebuff chat `61d61a3395ed8dab67342250`, branch `freebuff/61d61a3395ed8dab67342250`.

## PART 1 — FOR HUMANS

### What this is

This is a read and report only. No app code was deleted, un-exported or changed. The plan file `docs/plans/workorder-spaghetti-shape-residuals.yaml` is no longer in `A3-5` (moved out in `eb603cd61`), so this page records the result for the owner; there is no plan row or claim to edit here.
Later code change (not this job): commit `60f8ab4c4` removed the 9 dead exports and un-exported the 108 internal-only symbols.

Bo already landed part of W2 on 2026-12-19: `3ef813998` un-exported 27 symbols, `7d183e563` removed the dead `PEDIGREE_APP_CONFIG` re-export, and Bo's wire entries (`251099ca8`, `95be799e0`, `7cec91f36`) record 28 dropped and 85 kept across `ModuleBadgeInspector.tsx`, `arbaBreeds.ts`, `pedigreeAppWiring.ts`, `vetDocsFolder.ts` and `themeColor.ts`. The list below is what is left on top of that work.

### What was found

- **142 runtime exports** are read nowhere outside their own file, across **80 files** (752 production `src/` files checked; 1,782 files scanned in `src/` and `scripts/`, tests included).
- By declaration kind: 76 `const`, 65 `function`, 1 `class`.
- **9 can be deleted** as dead code: no read outside the file, no read inside the file, no dynamic import and no string mention.
- **108 can be un-exported**: read only inside their own file; remove the `export` keyword only. A test move is not needed for these because no other file reads them by identifier. Deleting their bodies would need a check of their own-file callers.
- **25 are kept for owner review**: 23 module files are loaded by dynamic import (8 in production, 15 in tests only) and 2 symbols have string mentions (both are test titles, not lookups).
- **Needs a test move: 2.** `runRecoveryReportAction` has a test reader at `src/components/__tests__/routeErrorReport.render.test.tsx:11`, and `saveShowAction` has a test reader at `src/hooks/__tests__/showAndFeedActions.test.ts:248`.

### Scan method and reconciliation

The scan uses a Babel AST pass over `src/` and `scripts/` TypeScript files (not committed). It lists exported `const`/`let`/`var`/`function`/`class`/`enum` declarations in production `src/` outside `__tests__` and `.test.`/`.spec.` files. Type-only exports (`interface`, `type`, `declare`) are excluded because they emit no runtime code. A symbol is listed when its identifier reads in no other file; comments and string contents do not count as reads. Identifier counts include JSX names. String mentions and dynamic imports are collected as hints.

An earlier regex pass on the same base printed 145. An AST check removed 7 false names (type names picked up after commas in generic type arguments: `ModuleChangelogCopy`, `SharedModuleCode`, `CloudSyncProviderDescriptor`, `DeviceTierDefinition`, `ImageOptimizationPreset`, `ReleaseMilestone`, `GenericDeviceTierDefinition`) and added 4 runtime exports the regex missed (`describeBrowserForSupport`, `redactDiagnosticEntry`, `MAX_BUNDLE_LOG_ENTRIES` in `src/domain/supportBundle.ts`, and the `PlatformBridge` class), giving **142**.

### Safe removals (117 symbols in 63 files)

Every row in the two tables below has **0 identifier reads in other files** and **no dynamic-import or string mention**. The `Own refs` column gives reads inside its own file. Coverage effect is the file percentage before→after if the declaration span is removed; `removed (total/covered)` gives the counts taken out by that hypothetical deletion. `S` statements, `L` lines, `F` functions, `B` branches.

#### Group A — plain delete (9 symbols)

These have 0 own-file reads as well. Deleting the whole declaration is safe under this scan.

| Symbol | Kind | File:lines | Lines | Own refs | Coverage effect if deleted |
| --- | --- | --- | --- | --- | --- |
| `AnimalEditorDuplicateOverride` | function | `src/components/herd/AnimalEditorSections.tsx:180-262` | 83 | 0 | S 88.00→91.67, L 87.76→91.49, F 78.43→83.33, B 74.77→79.21; removed (total/covered) S 4/0, L 4/0, F 3/0, B 6/0 |
| `isOldBodyConditionScale` | function | `src/domain/bodyConditionScale.ts:33-35` | 3 | 0 | S 83.33→90.91, L 90.00→100.00, F 80.00→100.00, B 92.86→92.86; removed (total/covered) S 1/0, L 1/0, F 1/0, B 0/0 |
| `countCalendarImportEventsWithUnreadableDate` | function | `src/domain/calendarImportMatching.ts:193-197` | 5 | 0 | S 94.12→94.70, L 97.74→98.11, F 94.29→100.00, B 89.97→89.97; removed (total/covered) S 2/0, L 1/0, F 2/0, B 0/0 |
| `formatCrossbreedSummary` | function | `src/domain/crossbreedFractions.ts:223-226` | 4 | 0 | S 92.59→95.42, L 95.73→97.39, F 88.89→100.00, B 69.39→72.34; removed (total/covered) S 4/0, L 2/0, F 2/0, B 6/0 |
| `FORMAT_TAG_PREFIX` | const | `src/domain/formatTags.ts:21` | 1 | 0 | S 50.00→33.33, L 66.67→50.00, F 33.33→33.33, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `applySpeciesNamePrefix` | const | `src/domain/models/helpers.ts:667` | 1 | 0 | S 99.64→99.64, L 100.00→100.00, F 100.00→100.00, B 91.71→91.71; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_RECORD_STILLBORN_OFFSPRING` | const | `src/domain/models/settingsAndSpecies.ts:578` | 1 | 0 | S 95.48→95.45, L 99.24→99.24, F 100.00→100.00, B 91.24→91.24; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `inboxKeyForSlot` | function | `src/domain/shareTargetIntake.ts:337-339` | 3 | 0 | S 92.79→93.64, L 96.81→97.85, F 78.57→84.62, B 94.81→94.81; removed (total/covered) S 1/0, L 1/0, F 1/0, B 0/0 |
| `GENERIC_BROWSER_WARN_FLOORS` | const | `src/engine/primitives/deviceCapabilityProfile.ts:21-27` | 7 | 0 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 98.82→98.82; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |

#### Group B — un-export only (108 symbols)

These are read inside their own file (`Own refs` > 0) but nowhere else. The safe action is to remove the `export` keyword only; no test move is needed. The coverage column shows what would happen if the declaration body were deleted instead, which also needs its own-file callers checked.

| Symbol | Kind | File:lines | Lines | Own refs | Coverage effect if deleted |
| --- | --- | --- | --- | --- | --- |
| `ACTIVE_NAV_PARENT` | const | `src/app/activeNavParent.ts:17-19` | 3 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `ADMIN_QUICK_ADD_PACK_CACHE_NAME` | const | `src/app/adminQuickAddPack.ts:17` | 1 | 1 | S 85.71→85.48, L 92.45→92.31, F 100.00→100.00, B 81.82→81.82; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `ADMIN_QUICK_ADD_PACK_CACHE_KEY` | const | `src/app/adminQuickAddPack.ts:18-19` | 2 | 2 | S 85.71→85.48, L 92.45→92.31, F 100.00→100.00, B 81.82→81.82; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `moduleExtractionTier` | function | `src/app/engineExtractionReport.ts:73-77` | 5 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 5/5, L 3/3, F 1/1, B 4/4 |
| `runningBuildCommit` | function | `src/components/AdminBuildStamp.tsx:72-75` | 4 | 2 | S 92.83→92.76, L 96.39→96.35, F 90.32→90.00, B 82.30→81.95; removed (total/covered) S 2/2, L 2/2, F 1/1, B 4/4 |
| `compareBuildManifest` | function | `src/components/AdminBuildStamp.tsx:87-103` | 17 | 1 | S 92.83→93.14, L 96.39→96.15, F 90.32→89.66, B 82.30→81.38; removed (total/covered) S 19/17, L 12/12, F 2/2, B 21/19 |
| `buildJsonCheckUrl` | function | `src/components/AdminBuildStamp.tsx:108-115` | 8 | 1 | S 92.83→92.73, L 96.39→96.34, F 90.32→90.00, B 82.30→82.76; removed (total/covered) S 3/3, L 3/3, F 1/1, B 6/4 |
| `RELOAD_CLEANUP_TIMEOUT_MS` | const | `src/components/AdminBuildStamp.tsx:171` | 1 | 1 | S 92.83→92.79, L 96.39→96.37, F 90.32→90.32, B 82.30→82.30; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `RELOAD_BLOCKED_MESSAGE` | const | `src/components/AdminBuildStamp.tsx:172-173` | 2 | 1 | S 92.83→92.79, L 96.39→96.37, F 90.32→90.32, B 82.30→82.30; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `RELOAD_OFFLINE_MESSAGE` | const | `src/components/AdminBuildStamp.tsx:174-175` | 2 | 1 | S 92.83→92.79, L 96.39→96.37, F 90.32→90.32, B 82.30→82.30; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `SurvivalLitterMilestoneBadges` | function | `src/components/breeding/GrowthSurvivalPanels.tsx:473-490` | 18 | 1 | S 94.44→94.00, L 97.96→97.78, F 95.83→95.45, B 78.82→78.48; removed (total/covered) S 4/4, L 4/4, F 2/2, B 6/5 |
| `runRecoveryReportAction` | function | `src/components/CrashErrorBoundary.tsx:79-102` | 24 | 2 | S 98.94→98.85, L 100.00→100.00, F 95.45→95.24, B 76.19→75.00; removed (total/covered) S 7/7, L 7/7, F 1/1, B 3/3 |
| `dialogScrollCueState` | function | `src/components/DialogShell.tsx:90-108` | 19 | 1 | S 80.56→80.00, L 87.10→88.46, F 100.00→100.00, B 82.35→81.48; removed (total/covered) S 6/5, L 5/4, F 1/1, B 7/6 |
| `formatCentsToInput` | function | `src/components/economics/ledgerDrafts.ts:100-103` | 4 | 6 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 90.00→88.89; removed (total/covered) S 3/3, L 2/2, F 1/1, B 5/5 |
| `countImportFileRows` | function | `src/components/external-importer/useExternalImporterBindings.tsx:156-161` | 6 | 2 | S 99.04→99.04, L 99.73→99.73, F 98.75→98.72, B 89.34→89.26; removed (total/covered) S 3/3, L 3/3, F 2/2, B 2/2 |
| `countImportRowsRead` | function | `src/components/external-importer/useExternalImporterBindings.tsx:164-169` | 6 | 2 | S 99.04→99.04, L 99.73→99.73, F 98.75→98.72, B 89.34→89.55; removed (total/covered) S 3/3, L 3/3, F 2/2, B 4/3 |
| `countSkippedImportRows` | function | `src/components/external-importer/useExternalImporterBindings.tsx:172-179` | 8 | 1 | S 99.04→99.04, L 99.73→99.73, F 98.75→98.73, B 89.34→89.26; removed (total/covered) S 1/1, L 1/1, F 1/1, B 2/2 |
| `animalInHerdScope` | function | `src/components/herd/herdSelectors.ts:69-76` | 8 | 2 | S 98.43→98.39, L 99.33→99.32, F 100.00→100.00, B 95.83→95.75; removed (total/covered) S 5/5, L 3/3, F 1/1, B 4/4 |
| `getExporterCategoryIcon` | function | `src/components/importExport/ExportersSection.tsx:44-57` | 14 | 1 | S 82.14→77.27, L 80.77→75.00, F 66.67→64.29, B 87.93→86.79; removed (total/covered) S 6/6, L 6/6, F 1/1, B 5/5 |
| `HEAVY_SECTION_HEIGHT_THRESHOLD` | const | `src/components/ModuleOwnershipInventory.tsx:89` | 1 | 2 | S 86.90→86.75, L 95.65→95.59, F 100.00→100.00, B 65.00→65.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `READABLE_TREE_VIEWPORT_MAX_WIDTH` | const | `src/components/pedigree/pedigreeTypes.ts:69` | 1 | 2 | S 70.00→68.97, L 80.77→80.00, F 80.00→80.00, B 33.33→33.33; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `READABLE_TREE_ZOOM` | const | `src/components/pedigree/pedigreeTypes.ts:76` | 1 | 1 | S 70.00→68.97, L 80.77→80.00, F 80.00→80.00, B 33.33→33.33; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `STACKED_TREE_VIEWPORT_MAX_WIDTH` | const | `src/components/pedigree/pedigreeTypes.ts:88` | 1 | 1 | S 70.00→68.97, L 80.77→80.00, F 80.00→80.00, B 33.33→33.33; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `showDeleteLossMessage` | function | `src/components/speciesDashboard/SpeciesShowsList.tsx:29-62` | 34 | 1 | S 98.48→100.00, L 98.21→100.00, F 100.00→100.00, B 87.07→87.50; removed (total/covered) S 37/36, L 28/27, F 10/10, B 28/24 |
| `weightFieldGroupLabel` | function | `src/components/WeightUnitSelect.tsx:20-24` | 5 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 2/2, L 2/2, F 1/1, B 8/8 |
| `buildLitterNotes` | function | `src/domain/animalConflicts.ts:242-244` | 3 | 2 | S 94.22→94.21, L 95.77→95.76, F 94.12→94.00, B 86.32→86.32; removed (total/covered) S 1/1, L 1/1, F 1/1, B 0/0 |
| `buildStillbornLitterNotes` | function | `src/domain/animalConflicts.ts:247-249` | 3 | 3 | S 94.22→94.21, L 95.77→95.76, F 94.12→94.00, B 86.32→86.32; removed (total/covered) S 1/1, L 1/1, F 1/1, B 0/0 |
| `BACKUP_EXPORT_GRACE_MS` | const | `src/domain/backupStatus.ts:273` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `canonicalBackupContent` | function | `src/domain/backupStatus.ts:340-372` | 33 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 6/6, L 5/5, F 4/4, B 50/50 |
| `escapeMultilineHtml` | function | `src/domain/binderSections.ts:140-142` | 3 | 8 | S 95.42→95.38, L 95.93→95.90, F 94.74→94.59, B 81.30→81.30; removed (total/covered) S 1/1, L 1/1, F 1/1, B 0/0 |
| `formatUnitLabel` | function | `src/domain/binderSections.ts:144-157` | 14 | 1 | S 95.42→97.60, L 95.93→98.29, F 94.74→94.59, B 81.30→81.82; removed (total/covered) S 6/3, L 6/3, F 1/1, B 5/2 |
| `OLD_BODY_CONDITION_SCALE` | const | `src/domain/bodyConditionScale.ts:16` | 1 | 2 | S 83.33→81.82, L 90.00→88.89, F 80.00→80.00, B 92.86→92.86; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `normalizeBodyConditionScale` | function | `src/domain/bodyConditionScale.ts:22-26` | 5 | 1 | S 83.33→85.71, L 90.00→85.71, F 80.00→75.00, B 92.86→100.00; removed (total/covered) S 5/4, L 3/3, F 1/1, B 12/11 |
| `BREEDING_TICK_SHEET_APP_NAME` | const | `src/domain/breedingTickSheetPrint.ts:35` | 1 | 2 | S 97.96→97.92, L 100.00→100.00, F 100.00→100.00, B 84.09→84.09; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `BREEDING_TICK_SHEET_MARGIN_MM` | const | `src/domain/breedingTickSheetPrint.ts:38` | 1 | 2 | S 97.96→97.92, L 100.00→100.00, F 100.00→100.00, B 84.09→84.09; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `BREEDING_TICK_SHEET_WIDTH_PX` | const | `src/domain/breedingTickSheetPrint.ts:41` | 1 | 3 | S 97.96→97.92, L 100.00→100.00, F 100.00→100.00, B 84.09→84.09; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `buildBreedingTickSheetFileName` | function | `src/domain/breedingTickSheetPrint.ts:178-186` | 9 | 1 | S 97.96→97.83, L 100.00→100.00, F 100.00→100.00, B 84.09→85.71; removed (total/covered) S 3/3, L 3/3, F 1/1, B 2/1 |
| `breedSpellingKey` | function | `src/domain/breedSpelling.ts:17-19` | 3 | 5 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 92.86→92.31; removed (total/covered) S 1/1, L 1/1, F 1/1, B 2/2 |
| `shiftIsoDateByMonths` | function | `src/domain/calendarImportMatching.ts:166-178` | 13 | 2 | S 94.12→94.27, L 97.74→97.67, F 94.29→94.12, B 89.97→90.23; removed (total/covered) S 9/8, L 8/8, F 1/1, B 2/1 |
| `calendarTitleDateKind` | function | `src/domain/calendarImportMatching.ts:405-414` | 10 | 2 | S 94.12→93.91, L 97.74→97.67, F 94.29→94.12, B 89.97→90.17; removed (total/covered) S 11/11, L 8/8, F 1/1, B 14/12 |
| `SPECIES_CALENDAR_CODE_PATTERN` | const | `src/domain/calendarImportSettings.ts:57` | 1 | 1 | S 97.01→96.97, L 100.00→100.00, F 100.00→100.00, B 96.43→96.43; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `normalizeSpeciesCodeKey` | function | `src/domain/calendarImportSettings.ts:72-74` | 3 | 10 | S 97.01→96.97, L 100.00→100.00, F 100.00→100.00, B 96.43→96.30; removed (total/covered) S 1/1, L 1/1, F 1/1, B 2/2 |
| `COLD_STORE_SCAN_PREFIXES` | const | `src/domain/coldStoreGlossary.ts:24` | 1 | 1 | S 96.30→96.15, L 100.00→100.00, F 100.00→100.00, B 80.00→80.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `COLD_STORE_SCAN_ROOT_FILES` | const | `src/domain/coldStoreGlossary.ts:27-34` | 8 | 1 | S 96.30→96.15, L 100.00→100.00, F 100.00→100.00, B 80.00→80.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `COLD_STORE_EXEMPT_PREFIXES` | const | `src/domain/coldStoreGlossary.ts:40-48` | 9 | 1 | S 96.30→96.15, L 100.00→100.00, F 100.00→100.00, B 80.00→80.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `PEDIGREE_WINDOW_DEPTH` | const | `src/domain/crossbreedFractions.ts:23` | 1 | 4 | S 92.59→92.54, L 95.73→95.69, F 88.89→88.89, B 69.39→69.39; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `describeCrossbreedNode` | function | `src/domain/crossbreedFractions.ts:167-220` | 54 | 1 | S 92.59→91.96, L 95.73→95.96, F 88.89→84.62, B 69.39→71.88; removed (total/covered) S 23/22, L 18/17, F 5/5, B 19/10 |
| `CORE_NAME_ALLOW_PREFIXES` | const | `src/domain/engineNamePolicy.ts:30-34` | 5 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `fileExtension` | function | `src/domain/exporters/exporterLabels.ts:26-29` | 4 | 1 | S 81.25→78.57, L 81.25→78.57, F 100.00→100.00, B 47.06→46.67; removed (total/covered) S 2/2, L 2/2, F 1/1, B 2/1 |
| `STARTER_CSV_TEMPLATE_HEADERS` | const | `src/domain/importers/csvStarterTemplate.ts:18-34` | 17 | 2 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 40.74→40.74; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `parseKindlingCsv` | function | `src/domain/importers/kindlingCsvImport.ts:90-176` | 87 | 1 | S 87.13→86.21, L 90.70→89.80, F 100.00→100.00, B 60.00→62.86; removed (total/covered) S 43/38, L 37/34, F 9/9, B 35/20 |
| `isSameLitter` | function | `src/domain/importers/kindlingCsvImport.ts:179-188` | 10 | 1 | S 87.13→87.00, L 90.70→90.59, F 100.00→100.00, B 60.00→58.73; removed (total/covered) S 1/1, L 1/1, F 1/1, B 7/5 |
| `ALPHA_4_MILESTONES` | const | `src/domain/milestones.ts:105-173` | 69 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `ALPHA_5_MILESTONES` | const | `src/domain/milestones.ts:178-203` | 26 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `WEANING_BEFORE_KINDLING_MESSAGE` | const | `src/domain/models/breedingDateRules.ts:25` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `OLDEST_READABLE_BACKUP_SCHEMA_VERSION` | const | `src/domain/models/helpers.ts:1011` | 1 | 1 | S 99.64→99.64, L 100.00→100.00, F 100.00→100.00, B 91.71→91.71; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_SPECIES_HUB_BLOCK_ORDER` | const | `src/domain/models/primitives.ts:336-342` | 7 | 2 | S 97.50→97.48, L 97.92→97.89, F 100.00→100.00, B 96.95→96.95; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_SPECIES_HERD_VIEW` | const | `src/domain/models/settingsAndSpecies.ts:261` | 1 | 1 | S 95.48→95.45, L 99.24→99.24, F 100.00→100.00, B 91.24→91.24; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_CROSSBREED_SETTINGS` | const | `src/domain/models/settingsAndSpecies.ts:502-507` | 6 | 1 | S 95.48→95.45, L 99.24→99.24, F 100.00→100.00, B 91.24→91.24; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `formatPedigreeSheetAncestor` | function | `src/domain/pedigreeCalculator.ts:807-813` | 7 | 4 | S 96.61→96.58, L 99.69→99.69, F 100.00→100.00, B 93.24→93.45; removed (total/covered) S 3/3, L 2/2, F 1/1, B 4/3 |
| `PROMPTS_CATALOG_NON_PROMPT_SEGMENTS` | const | `src/domain/promptsCatalog.ts:41-48` | 8 | 1 | S 93.42→93.38, L 96.97→96.95, F 100.00→100.00, B 90.91→90.91; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `isShowsModuleVisible` | function | `src/domain/reportGenerators.ts:68-70` | 3 | 1 | S 93.75→93.67, L 93.59→93.51, F 100.00→100.00, B 80.26→80.26; removed (total/covered) S 1/1, L 1/1, F 1/1, B 0/0 |
| `settingsAsStorageReadsThem` | function | `src/domain/snapshotChecksum.ts:51-101` | 51 | 1 | S 98.51→98.46, L 100.00→100.00, F 100.00→100.00, B 95.76→98.59; removed (total/covered) S 2/2, L 2/2, F 1/1, B 47/43 |
| `speciesProfilesAsStorageReadsThem` | function | `src/domain/snapshotChecksum.ts:162-178` | 17 | 1 | S 98.51→98.46, L 100.00→100.00, F 100.00→100.00, B 95.76→95.45; removed (total/covered) S 2/2, L 1/1, F 2/2, B 8/8 |
| `STOCK_SHEET_APP_NAME` | const | `src/domain/stockSheetPrint.ts:25` | 1 | 2 | S 97.22→97.14, L 96.97→96.88, F 100.00→100.00, B 74.00→74.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `STOCK_SHEET_MARGIN_MM` | const | `src/domain/stockSheetPrint.ts:28` | 1 | 2 | S 97.22→97.14, L 96.97→96.88, F 100.00→100.00, B 74.00→74.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `STOCK_SHEET_WIDTH_PX` | const | `src/domain/stockSheetPrint.ts:31` | 1 | 3 | S 97.22→97.14, L 96.97→96.88, F 100.00→100.00, B 74.00→74.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `STOCK_SHEET_SHOW_CLASS_CHARS` | const | `src/domain/stockSheetPrint.ts:37` | 1 | 1 | S 97.22→97.14, L 96.97→96.88, F 100.00→100.00, B 74.00→74.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `estimateStockSheetHeightPx` | function | `src/domain/stockSheetPrint.ts:130-133` | 4 | 1 | S 97.22→97.06, L 96.97→96.77, F 100.00→100.00, B 74.00→74.00; removed (total/covered) S 2/2, L 2/2, F 1/1, B 0/0 |
| `buildStockSheetFileName` | function | `src/domain/stockSheetPrint.ts:136-144` | 9 | 1 | S 97.22→96.97, L 96.97→96.67, F 100.00→100.00, B 74.00→75.00; removed (total/covered) S 3/3, L 3/3, F 1/1, B 2/1 |
| `TASK_LIST_PRINT_APP_NAME` | const | `src/domain/taskListPrint.ts:33` | 1 | 2 | S 97.40→97.37, L 100.00→100.00, F 100.00→100.00, B 85.06→85.06; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `TASK_LIST_PRINT_MARGIN_MM` | const | `src/domain/taskListPrint.ts:36` | 1 | 3 | S 97.40→97.37, L 100.00→100.00, F 100.00→100.00, B 85.06→85.06; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `TASK_LIST_PRINT_SHEET_WIDTH_PX` | const | `src/domain/taskListPrint.ts:39` | 1 | 3 | S 97.40→97.37, L 100.00→100.00, F 100.00→100.00, B 85.06→85.06; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `TASK_LIST_PRINT_MAX_PAGES_BEFORE_NOTE` | const | `src/domain/taskListPrint.ts:45` | 1 | 1 | S 97.40→97.37, L 100.00→100.00, F 100.00→100.00, B 85.06→85.06; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `buildTaskListPrintRows` | function | `src/domain/taskListPrint.ts:125-145` | 21 | 1 | S 97.40→97.22, L 100.00→100.00, F 100.00→100.00, B 85.06→84.72; removed (total/covered) S 5/5, L 5/5, F 2/2, B 15/13 |
| `computeTaskListRowsPerPage` | function | `src/domain/taskListPrint.ts:158-163` | 6 | 2 | S 97.40→97.33, L 100.00→100.00, F 100.00→100.00, B 85.06→84.88; removed (total/covered) S 2/2, L 2/2, F 1/1, B 1/1 |
| `countTaskListPrintPages` | function | `src/domain/taskListPrint.ts:166-173` | 8 | 1 | S 97.40→97.26, L 100.00→100.00, F 100.00→100.00, B 85.06→84.52; removed (total/covered) S 4/4, L 3/3, F 1/1, B 3/3 |
| `buildTaskListPrintLongListNote` | function | `src/domain/taskListPrint.ts:176-179` | 4 | 1 | S 97.40→97.33, L 100.00→100.00, F 100.00→100.00, B 85.06→85.06; removed (total/covered) S 2/2, L 2/2, F 1/1, B 0/0 |
| `buildTaskListPrintFileName` | function | `src/domain/taskListPrint.ts:192-200` | 9 | 1 | S 97.40→97.30, L 100.00→100.00, F 100.00→100.00, B 85.06→85.88; removed (total/covered) S 3/3, L 3/3, F 1/1, B 2/1 |
| `TASKS_SCREEN_PRINT_APP_NAME` | const | `src/domain/tasksScreenPrint.ts:31` | 1 | 2 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 84.62→84.62; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `TASKS_SCREEN_PRINT_MARGIN_MM` | const | `src/domain/tasksScreenPrint.ts:34` | 1 | 2 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 84.62→84.62; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `TASKS_SCREEN_PRINT_SHEET_WIDTH_PX` | const | `src/domain/tasksScreenPrint.ts:37` | 1 | 3 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 84.62→84.62; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `buildTasksScreenPrintFileName` | function | `src/domain/tasksScreenPrint.ts:120-128` | 9 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 84.62→86.00; removed (total/covered) S 3/3, L 3/3, F 1/1, B 2/1 |
| `NATIVE_OAUTH_REDIRECT_SCHEME` | const | `src/engine/bridge/nativeOAuth.ts:14` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 50.00→50.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `NATIVE_OAUTH_REDIRECT_PATH` | const | `src/engine/bridge/nativeOAuth.ts:15` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 50.00→50.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_GENERIC_PBKDF2_ITERATIONS` | const | `src/engine/primitives/crypto.ts:332` | 1 | 1 | S 95.41→95.38, L 97.24→97.22, F 100.00→100.00, B 88.46→88.46; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `GENERIC_DEVICE_CAPABILITY_TIERS` | const | `src/engine/primitives/deviceCapabilityTiers.ts:200-308` | 109 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 96.23→96.23; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `nowIsoUtcGeneric` | function | `src/engine/primitives/genericSync.ts:49-51` | 3 | 4 | S 91.54→91.47, L 93.97→93.91, F 100.00→100.00, B 87.05→87.05; removed (total/covered) S 1/1, L 1/1, F 1/1, B 0/0 |
| `PORTABLE_VAULT_FORMAT` | const | `src/features/backup-vault/portableVault.ts:30` | 1 | 3 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_MAX_CSV_BYTES` | const | `src/features/csv-importer/csvParser.ts:14` | 1 | 1 | S 96.15→96.13, L 97.45→97.44, F 100.00→100.00, B 92.41→92.41; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_MAX_CSV_ROWS` | const | `src/features/csv-importer/csvParser.ts:15` | 1 | 1 | S 96.15→96.13, L 97.45→97.44, F 100.00→100.00, B 92.41→92.41; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `documentCanonicalHref` | function | `src/hooks/useRouteChrome.ts:68-83` | 16 | 1 | S 93.75→95.24, L 97.62→100.00, F 100.00→100.00, B 86.96→85.71; removed (total/covered) S 6/5, L 5/4, F 1/1, B 2/2 |
| `syncDocumentHead` | function | `src/hooks/useRouteChrome.ts:89-102` | 14 | 1 | S 93.75→95.00, L 97.62→97.22, F 100.00→100.00, B 86.96→85.71; removed (total/covered) S 8/7, L 6/6, F 1/1, B 9/8 |
| `describeDeletedAnimals` | function | `src/hooks/workspaceStore/useAnimalsCrud.ts:438-492` | 55 | 1 | S 97.88→98.20, L 98.25→98.68, F 91.89→92.00, B 87.03→86.91; removed (total/covered) S 22/21, L 20/19, F 12/11, B 48/42 |
| `updateCareLogAction` | function | `src/hooks/workspaceStore/useCareLogActions.ts:165-203` | 39 | 1 | S 79.83→98.96, L 81.48→98.88, F 75.00→93.75, B 73.91→92.73; removed (total/covered) S 23/0, L 19/0, F 4/0, B 14/0 |
| `OPFS_COLD_STORE_PORT` | const | `src/hooks/workspaceStore/useOpfsColdOffload.ts:40-43` | 4 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `OPFS_VAULT_STORAGE_PORT` | const | `src/hooks/workspaceStore/useOpfsVaultActions.ts:48-56` | 9 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 90.00→90.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `ROLLING_BACKUP_STORAGE_PORT` | const | `src/hooks/workspaceStore/useRollingBackupActions.ts:33-36` | 4 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `confirmGoogleCalendarSyncAction` | function | `src/hooks/workspaceStore/useTaskCalendarActions.ts:207-273` | 67 | 1 | S 97.83→97.47, L 97.69→97.30, F 97.14→97.06, B 93.83→94.74; removed (total/covered) S 26/26, L 25/25, F 1/1, B 24/22 |
| `rescheduleTaskAction` | function | `src/hooks/workspaceStore/useTaskCalendarActions.ts:331-361` | 31 | 1 | S 97.83→97.67, L 97.69→97.52, F 97.14→96.97, B 93.83→93.33; removed (total/covered) S 12/12, L 12/12, F 2/2, B 6/6 |
| `DATABASE_OPFS_NAMESPACE` | const | `src/storage/databaseStore.ts:53` | 1 | 7 | S 84.09→84.00, L 92.36→92.31, F 64.52→64.52, B 78.57→78.57; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DATABASE_PREVIOUS_FILE_NAME` | const | `src/storage/databaseStore.ts:62` | 1 | 2 | S 84.09→84.00, L 92.36→92.31, F 64.52→64.52, B 78.57→78.57; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `SALVAGE_BATCH_ROWS` | const | `src/storage/sqliteSnapshotReaders.ts:95` | 1 | 1 | S 97.78→97.75, L 97.73→97.70, F 100.00→100.00, B 93.33→93.33; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `COMBOBOX_LIST_ROW_HEIGHT_PX` | const | `src/utils/comboboxListPlacement.ts:12` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `COMBOBOX_LIST_MAX_ROWS` | const | `src/utils/comboboxListPlacement.ts:14` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `COMBOBOX_LIST_GAP_PX` | const | `src/utils/comboboxListPlacement.ts:18` | 1 | 1 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `FRESH_RELOAD_MAX_AGE_MS` | const | `src/utils/freshShellReload.ts:27` | 1 | 1 | S 95.45→95.24, L 94.74→94.44, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `actionNoticeDurationMs` | function | `src/utils/useActionNotice.ts:30-33` | 4 | 2 | S 96.77→96.67, L 100.00→100.00, F 100.00→100.00, B 85.19→85.19; removed (total/covered) S 2/2, L 2/2, F 1/1, B 0/0 |

### Keep for owner review (25 symbols) — do not remove without a dynamic check

These are not safe removals yet. **8** have a production dynamic importer, **15** have a test-only dynamic importer, and **2** have only string mentions (test titles). The dynamic-import evidence is module-level: it proves the module is loaded by `import()`, not that the symbol itself is read dynamically. String mentions are test titles, not lookups; they are kept because the rule treats a string mention as a keep hint and this job deletes nothing.

| Symbol | Kind | File:lines | Lines | Own refs | Evidence to keep | Coverage effect if deleted |
| --- | --- | --- | --- | --- | --- | --- |
| `ANIMAL_CSV_FIELDS` | const | `src/app/animalCsvConfig.ts:46-168` | 123 | 1 | dynamic import in production: src/app/pedigreeAppWiring.ts:398,364 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 6/6, L 6/6, F 4/4, B 6/6 |
| `INSTALLER_FETCH_TIMEOUT_MS` | const | `src/app/installerBuilds.ts:415` | 1 | 1 | dynamic import in test: src/app/__tests__/installerBuilds.test.ts:482 | S 84.77→84.71, L 94.47→94.44, F 95.00→95.00, B 73.33→73.33; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `recordSimulatedFaultTrigger` | function | `src/app/simulatedFaults.ts:212-214` | 3 | 0 | dynamic import in test: src/components/__tests__/simulateErrorsPage.render.test.tsx:291,285,260,67 | S 93.26→94.32, L 96.20→97.44, F 77.27→80.95, B 92.86→92.86; removed (total/covered) S 1/0, L 1/0, F 1/0, B 0/0 |
| `resetSimulatedFaultsForTests` | function | `src/app/simulatedFaults.ts:229-231` | 3 | 0 | dynamic import in test: src/components/__tests__/simulateErrorsPage.render.test.tsx:291,285,260,67 | S 93.26→94.32, L 96.20→97.44, F 77.27→80.95, B 92.86→92.86; removed (total/covered) S 1/0, L 1/0, F 1/0, B 0/0 |
| `getSimulatedFaultBridge` | function | `src/app/simulatedFaults.ts:245-248` | 4 | 0 | dynamic import in test: src/components/__tests__/simulateErrorsPage.render.test.tsx:291,285,260,67 | S 93.26→94.32, L 96.20→97.44, F 77.27→80.95, B 92.86→92.86; removed (total/covered) S 1/0, L 1/0, F 1/0, B 0/0 |
| `HERD_PAGE_SIZE` | const | `src/components/HerdScreen.tsx:167` | 1 | 1 | dynamic import in production: src/components/routes/herd.tsx:18 | S 92.16→92.15, L 93.60→93.58, F 93.70→93.70, B 80.37→80.37; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `EMPTY_SYNC_CONFLICTS` | const | `src/components/SpeciesDashboardScreen.tsx:123` | 1 | 1 | dynamic import in production: src/components/routes/dashboard.tsx:18 | S 97.96→97.95, L 100.00→100.00, F 98.31→98.31, B 90.06→90.06; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `NO_CONFLICT_REVIEW` | const | `src/components/SpeciesDashboardScreen.tsx:124` | 1 | 2 | dynamic import in production: src/components/routes/dashboard.tsx:18 | S 97.96→97.95, L 100.00→100.00, F 98.31→100.00, B 90.06→90.06; removed (total/covered) S 1/1, L 1/1, F 1/0, B 0/0 |
| `shiftCsvDateByMonths` | function | `src/domain/importers/csvDateWindow.ts:50-62` | 13 | 2 | dynamic import in test: src/domain/__tests__/csvDateWindow.test.ts:72,59 | S 90.62→91.30, L 96.15→94.44, F 100.00→100.00, B 90.00→92.86; removed (total/covered) S 9/8, L 8/8, F 1/1, B 2/1 |
| `hasCompletedSetup` | function | `src/domain/onboarding.ts:146-148` | 3 | 0 | dynamic import in production: src/hooks/workspaceStore/slicePorts.ts:79 | S 93.20→94.12, L 96.05→97.33, F 89.66→92.86, B 60.75→61.90; removed (total/covered) S 1/0, L 1/0, F 1/0, B 2/0 |
| `describeBrowserForSupport` | function | `src/domain/supportBundle.ts:222-247` | 26 | 2 | dynamic import in production: src/components/CrashErrorBoundary.tsx:230,86; src/components/DevelopmentErrorBoundary.tsx:89; src/storage/offThreadWorkerClient.ts:471 | S 95.10→95.65, L 96.81→96.51, F 100.00→100.00, B 84.68→92.86; removed (total/covered) S 10/9, L 8/8, F 1/1, B 26/14 |
| `redactDiagnosticEntry` | function | `src/domain/supportBundle.ts:250-260` | 11 | 1 | dynamic import in production: src/components/CrashErrorBoundary.tsx:230,86; src/components/DevelopmentErrorBoundary.tsx:89; src/storage/offThreadWorkerClient.ts:471 | S 95.10→94.79, L 96.81→96.63, F 100.00→100.00, B 84.68→84.30; removed (total/covered) S 6/6, L 5/5, F 1/1, B 3/3 |
| `MAX_BUNDLE_LOG_ENTRIES` | const | `src/domain/supportBundle.ts:278` | 1 | 1 | dynamic import in production: src/components/CrashErrorBoundary.tsx:230,86; src/components/DevelopmentErrorBoundary.tsx:89; src/storage/offThreadWorkerClient.ts:471 | S 95.10→95.05, L 96.81→96.77, F 100.00→100.00, B 84.68→84.68; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `PlatformBridge` | class | `src/engine/bridge/platformBridge.ts:320-880` | 561 | 2 | used in code: src/app/pedigreeAppWiring.ts:108 and src/App.tsx:45 (via createPlatformBridge and PlatformBridgeProvider); string mention (14 test titles): src/app/__tests__/bridgeDiagnosticDelivery.test.ts:37; src/domain/__tests__/alpha3ModularWiring.test.ts:216; src/domain/__tests__/deviceCapability.test.ts:389; src/engine/__tests__/engineBacklogResiduals2.test.ts:727,430,364,359,307,258,211,105; src/engine/bridge/__tests__/bridgeConformance.test.ts:370; src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts:85,16 | S 94.72→87.76, L 94.96→88.66, F 97.83→100.00, B 87.10→87.23; removed (total/covered) S 243/237, L 240/234, F 28/27, B 154/134 |
| `CLOUD_SYNC_CLIENT_PORT` | const | `src/hooks/workspaceStore/useCloudSyncActions.ts:48-54` | 7 | 1 | dynamic import in test: src/hooks/__tests__/syncActionsResiduals.test.ts:133 | S 100.00→100.00, L 100.00→100.00, F 100.00→100.00, B 100.00→100.00; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `saveShowAction` | function | `src/hooks/workspaceStore/useShowAndFeedActions.ts:99-137` | 39 | 1 | string mention (1 test title): src/hooks/__tests__/showAndFeedActions.test.ts:248 | S 99.32→99.28, L 100.00→100.00, F 100.00→100.00, B 79.69→79.51; removed (total/covered) S 9/9, L 9/9, F 7/7, B 6/5 |
| `SYNC_RESOLUTION_ENGINE` | const | `src/hooks/workspaceStore/useSyncConflictResolution.ts:40-43` | 4 | 2 | dynamic import in test: src/hooks/__tests__/syncActionsResiduals.test.ts:131 | S 97.14→97.10, L 96.88→96.83, F 100.00→100.00, B 90.91→90.91; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `BOOT_LOG_MAX_STORED_CHARS` | const | `src/storage/bootLog.ts:65` | 1 | 1 | dynamic import in test: src/storage/__tests__/bootLog.test.ts:51 | S 97.47→97.44, L 100.00→100.00, F 100.00→100.00, B 81.69→81.69; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `readBootLogOldestFirst` | function | `src/storage/bootLog.ts:108-120` | 13 | 4 | dynamic import in test: src/storage/__tests__/bootLog.test.ts:51 | S 97.47→97.10, L 100.00→100.00, F 100.00→100.00, B 81.69→81.54; removed (total/covered) S 10/10, L 8/8, F 1/1, B 6/5 |
| `SESSION_STARTED_AT_MS` | const | `src/storage/crashLogStore.ts:126` | 1 | 2 | dynamic import in test: src/storage/__tests__/crashLogStoreArms.test.ts:141; src/storage/__tests__/crashLogStoreInternals.test.ts:99 | S 99.38→99.38, L 99.55→99.55, F 100.00→100.00, B 91.28→91.28; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `DEFAULT_PHOTO_HYDRATION_BATCH_SIZE` | const | `src/storage/photoHydration.ts:254` | 1 | 1 | dynamic import in test: src/storage/__tests__/photoHydrationAndWorker.test.ts:912 | S 99.51→99.51, L 99.44→99.43, F 100.00→100.00, B 98.91→98.91; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `CONSTRAINED_PHOTO_HYDRATION_BATCH_SIZE` | const | `src/storage/photoHydration.ts:255` | 1 | 1 | dynamic import in test: src/storage/__tests__/photoHydrationAndWorker.test.ts:912 | S 99.51→99.51, L 99.44→99.43, F 100.00→100.00, B 98.91→98.91; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `UPDATE_CHECK_TIMEOUT_MS` | const | `src/storage/pwaUpdateManager.ts:56` | 1 | 1 | dynamic import in test: src/storage/__tests__/pwaUpdateManager.test.ts:285,270,263 | S 89.41→89.38, L 91.26→91.23, F 96.92→96.92, B 82.97→82.97; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `GOOGLE_CALENDAR_OAUTH_SCOPES` | const | `src/utils/googleCalendarClient.ts:62-65` | 4 | 1 | dynamic import in test: src/utils/__tests__/lazyGoogleCalendarClient.test.ts:39,31,14 | S 96.69→96.68, L 98.16→98.15, F 100.00→100.00, B 89.59→89.59; removed (total/covered) S 1/1, L 1/1, F 0/0, B 0/0 |
| `resolveGoogleCalendarRedirectUri` | function | `src/utils/googleCalendarClient.ts:393-415` | 23 | 1 | dynamic import in test: src/utils/__tests__/lazyGoogleCalendarClient.test.ts:39,31,14 | S 96.69→96.88, L 98.16→98.12, F 100.00→100.00, B 89.59→90.07; removed (total/covered) S 9/8, L 7/7, F 1/1, B 15/12 |

### Measured coverage effect

Full suite on fresh `e9fe87d2e` with `--coverage`: **873 test files passed, 1 skipped (874); 9,685 tests passed, 5 skipped (9,690); exit 0**. Whole-suite totals: statements 94.99% (59,317 / 62,448), lines 96.20% (54,106 / 56,241), functions 93.14% (12,401 / 13,314), branches 86.25% (52,608 / 60,994).

- **If all 9 Group A declarations are deleted:** 16 statements, 13 lines, 9 functions and 12 branches leave the tree (4 covered statements, 4 covered lines, 0 covered functions, 0 covered branches). Each row above gives its own file before→after.
- **If all 108 Group B exports are only un-exported:** the emitted code is unchanged, so coverage changes by **0** on every metric and every file.
- **If all 117 safe declarations are deleted (Group B too, including own-file caller edits):** 426 statements, 370 lines, 104 functions and 460 branches leave the tree (373 statements, 331 lines, 90 functions and 369 branches covered). Whole-suite totals would move to statements 95.04% (+0.05), lines 96.25% (+0.04), functions 93.19% (+0.05), branches 86.30% (+0.05).
- **Per-file floors:** there is no per-file coverage floor in `vitest.config.ts`; floors are per-area globs. After deleting all 117 safe declarations, every area stays above its floor. Smallest headroom after: `src/features/**` functions 100.00% vs floor 99 (+1.00); `src/components/**` statements 92.31% vs 91 (+1.31); all other area/metric pairs have at least +1.69.
- **Zero-coverage rule:** after all 117 safe deletions, no `src/` file with 50 or more statements falls to 0% statements (`verify:zero-coverage` rule).
- **Biggest per-symbol statement drop:** `FORMAT_TAG_PREFIX` in `src/domain/formatTags.ts` 50.00%→33.33% (-16.67, 1 covered of 1 statement removed). Largest internal-only drop: `getExporterCategoryIcon` in `src/components/importExport/ExportersSection.tsx` 82.14%→77.27% (-4.87).

### What is needed from Kim

1. Pick the action for the 9 plain-delete symbols: delete the whole declaration (report says safe).
2. Pick the action for the 108 un-export candidates: un-export only, or delete the declaration after checking own-file callers.
3. Confirm the 25 keep items, especially `PlatformBridge` (used in code via `src/app/pedigreeAppWiring.ts:108` and `src/App.tsx:45`), `saveShowAction` (test reader at `src/hooks/__tests__/showAndFeedActions.test.ts:248`) and the 3 `simulatedFaults.ts` helpers with test-only dynamic importers.
4. If the W2 plan row should record these results, update it in `AskKim/staging`; the plan file is not in `A3-5`.

## PART 2 — FOR AI / DEVELOPERS

- **Scan scope:** production `src/` runtime exported declarations (76 `const`, 65 `function`, 1 `class`); 752 production files; 1,782 files parsed across `src/` and `scripts/` including tests; `.d.ts` skipped; skip dirs `node_modules`, `import`, `old`, `android-wrapper`. Re-exports without a local declaration (`export { x }`) and default exports are outside this scan.
- **Read test:** any `Identifier` or `JSXIdentifier` node with the same name in another file under `src/` or `scripts/` counts as a read; comments and string contents are not identifiers. This is conservative: type positions and property names count as reads. Identical identifier names in unrelated scopes also count as reads.
- **Own refs:** count of `Identifier`/`JSXIdentifier` nodes with the symbol name in its own file minus 1 for the declaration name.
- **Hints:** string mentions scan `StringLiteral` and `TemplateElement` values in other files with a word-boundary match; dynamic importers resolve `import('...')`, alias specifiers and index files to module paths and are attached to every candidate in that module.
- **Coverage measurement:** fresh full run `npx vitest run --coverage --coverage.reportOnFailure --coverage.reporter=json-summary --coverage.reporter=json --coverage.reportsDirectory=/tmp/w2-cov-fresh`, exit 0; 873 passed / 1 skipped test files, 9,685 passed / 5 skipped tests. Per-symbol removal counts cover `statementMap`, `fnMap` and `branchMap` entries whose start line is inside the symbol declaration span (Babel AST start/end lines, including the `export` line); lines are unique statement start lines. For Group B, deletion also implies editing own-file call sites, whose lines are not included in the per-symbol effect.
- **Area floors (`vitest.config.ts` thresholds):** domain 94/81/95/96, components 91/82/86/92, storage 92/78/91/94, hooks 97/85/96/97, engine 92/84/93/94, features 93/84/99/95, app 89/76/87/89, utils 92/83/93/93 (statements/branches/functions/lines). After all 117 hypothetical safe deletions: domain 96.57/85.56/97.16/97.89; components 92.31/84.74/89.75/93.69; storage 95.47/88.80/95.01/97.03; hooks 98.85/89.14/98.32/99.17; engine 96.46/91.06/97.72/97.08; features 98.10/93.73/100.00/99.38; app 94.03/88.02/95.25/96.65; utils 97.04/92.10/97.61/98.10. All clear their floors. `verify:zero-coverage` uses `MIN_STATEMENTS = 50` and 0% statements; no file would fail after all safe deletions.
- **Prior W2 on main:** commits `3ef813998`, `7d183e563`; wire `docs/agent/team/wire/bo.md` at the 2026-12-19 16:26 CST entry records 28 dropped and 85 kept across five named files. Plan `docs/plans/workorder-spaghetti-shape-residuals.yaml` left in `eb603cd61`.
- **This job:** docs-only state page, README index rows, `LIVE_DOCS.txt` line and wire entry; no app code, tests, `package.json`, gates, ceilings, budget, prompts, deploy files or `AskKim/Pedigree` touched. Temp scanner, scan JSON and coverage output were removed after the report.
- **Limits:** module-level dynamic import is not proof that a symbol is read dynamically; string mentions are test titles, not code lookups; identifier matching is conservative and does not resolve scopes; no deletion was executed, so the coverage numbers are counterfactual measurements from one fresh run.
