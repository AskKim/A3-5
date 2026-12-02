# Spaghetti Audit | 2026-12-02T05:00:33Z | Buffy (Codebuff)

Scope: `src/` (1,174 non-test `.ts`/`.tsx`, 284 test files), `src/sw.ts`, `public/` (30 files), `android-wrapper/**/*.kt` (13 files) — 1,630 files measured. Tier 1: sizes across every extension, brace-matched function spans, switch-case counts, `useState`/`useEffect`/import counts, 8-line window hashes over `src/` + `scripts/`, export census. Tier 2: windows only, around flagged ranges. Re-measured after the IMP-435..439 splits, so the 2026-11-30 line numbers are gone.

[HIGH]
- `src/components/SpeciesDashboardScreen.tsx:191-4073` — 4,074 lines (was 4,836) with 60 `useState`; the split moved the pulse strip, attention alerts and certificate lightbox out, but the `return (` at 1429 still owns ~2,600 lines of task board, reminders and breeding JSX in one body (extract each panel with its own state, as the three files beside it already do).
- `src/hooks/useWorkspaceStore.ts:347-1713` — one 1,367-line hook (was 1,678) and 78 imports: the file-level split continues, the function still owns sync, collections and species wiring together (finish `useSyncActions`/`useCollectionActions`, leave only composition here).
- `src/domain/syncAndExports.ts:741-1758` — 1,018-line `parseWorkspaceBackupJsonWithStamp`: the old 995-line body was renamed, not split — `parseWorkspaceBackupJson` at 729 is now a 3-line delegate (split by backup version band, one function per band).
- `src/hooks/workspaceStore/useCollectionActions.ts:150-1140` — 991-line hook returned as one object of 40+ callbacks; unchanged since the last run, and each entity family it wraps is already its own store.
- `src/domain/binder.ts:637-1812` — 1,176-line `generateSpeciesBinderHtml` owns every binder page template in one body (one builder per page kind, dispatched).
- `src/components/HerdScreen.tsx:236-3137` — 3,140 lines (was 3,639) and 43 `useState`; care journal and batch preview left, filters/sort/bulk-selection still inline (same hook-extraction recipe as the dashboard).
- `src/components/AnimalEditorModal.tsx:130-2651` — 2,652 lines, 53 `useState`, unchanged: photo/vault/species sections plus one flat form state (reducer plus section children).

[MED]
- 22 files still past 2,000 lines; 45 component bodies past 400 lines, 68 functions past 300, 25 past 1,000: `EconomicsLedgerScreen.tsx` 2,865, `JudgeNotebookScreen.tsx` 2,836, `ImportExportHubScreen.tsx` 2,824, `DevelopmentScreen.tsx` 2,789, `SettingsAndSyncScreen.tsx` 2,703, `ClientCrmScreen.tsx` 2,692, `FeedLedgerScreen.tsx` 2,568, `PedigreeScreen.tsx` 2,460, `BreedingScreen.tsx` 2,413, `ExternalImporterPanel.tsx` 2,218, `PrintPreviewModal.tsx` 2,056, `DiagnosticsAndSupportPanel.tsx` 2,044 — the six splits landed, the other twelve did not (continue the same extract-a-cohesive-section pattern).
- `src/domain/models.ts:1-3510` — 3,510 lines holding 80 top-level `normalize*` functions (calendar, ledger, journal, youth, wool, judge, settings families) in one module (split by settings family; every function is independent).
- `src/components/EconomicsLedgerScreen.tsx:131-2864`, `JudgeNotebookScreen.tsx:325-2835`, `ImportExportHubScreen.tsx:242-2823`, `DevelopmentScreen.tsx:209-2788` — 2,734 / 2,511 / 2,582 / 2,580-line component bodies, each still one `return` per screen.
- `src/domain/importers/universalPedigreeImporter.ts:725-1473` — 749-line `parsePedigreeFiles`: format detection, column mapping and row conversion in one body (dispatch per importer like `reportGenerators.ts` does).
- `src/domain/breederShowcase.ts:210-899` — 690-line `buildBreederShowcaseResult` (one section builder per showcase block).
- `src/domain/sampleData.ts:1063-1631` — 569-line `buildSampleDataForSpecies`; the sample rows and the builder are one module (move the row tables to their own file).
- `src/domain/geneticsEngine.ts:1609-2114` — 506-line `analyzeAlleleProvenance` (per-locus analysis separated from the reporting wrapper).
- `src/components/FacilityPenBoard.tsx:340-887` — 548-line `renderPenCard` arrow component inside the board (extract the card; it was flagged last run and has not moved).
- `src/domain/pdfExporter.ts:216-974` (759) and `:384-854` (471 `renderPageStream`) — page layout, font metrics and byte assembly still share one body (unchanged from the last run).
- `src/storage/webSqliteAdapter.ts:1-2464` — 2,464 lines with 8 `queryObjects` sites: adapter, schema migration, rescue and photo hydration in one class.
- `src/domain/importers/herdBossImporter.ts:1-2553` — 2,553 lines of column-mapping tables plus parsing (data tables into one module, logic into another).
- `src/domain/reportGenerators.ts:354` — 28-case dispatcher, still one routing line per case (stable; do not re-inline the builders).
- `src/domain/syncOutbox.ts:597` — 23-case switch behind `mergeDeltaOperations` (case-per-operation kind, one function each).
- `src/storage/cloudAppFolderSync.ts:821-1227` — 407-line `runCloudAppFolderSync`: manifest diff, transfer and merge in one body.
- `src/App.tsx:90-1907` — 1,818-line `App` component body (boot-locked: report only, never edit for this audit).
- `android-wrapper/.../MainActivity.kt:1-918` — 918 lines / 38 imports in the WebView host; intent and file routing still belong in the bridge classes that exist beside it.

[LOW]
- 788 shared 8-line window families across `src/` + `scripts/` (overlapping: one copied block yields roughly N-7 families) — the real signal is the pair ranking: `BreedingScreen.tsx`<>`CoatExplorerSandbox.tsx` 41, `PedigreeScreen.tsx`<>`PrintPreviewModal.tsx` 38, `domain/deviceCapability.ts`<>`engine/primitives/deviceCapabilityProfile.ts` 37, `useWorkspaceStore.ts`<>`useSyncActions.ts` 33, `HerdScreen.tsx`<>`PedigreeScreen.tsx` 29, `useSpeciesBackupAndMigration.ts`<>`useSpeciesDataActions.ts` 28, `pedigreeOcrParser.ts`<>`universalPedigreeImporter.ts` 27, `sqliteRowMappers.ts`<>`sqliteRowWriters.ts` 23, `JournalScreen.tsx`<>`SpeciesMemoScreen.tsx` 22 (share the copied blocks through a helper, or confirm the engine copy delegates rather than duplicates).
- 11 exported names referenced nowhere in `src/`, `scripts/` or the test tree (down from 65): `pedigreeAppWiring.ts` 2 (`createPedigreeAppRuntime`, `evaluatePedigreeWorkloadForDevice`), `engine/primitives/genericSync.ts` 3 (`GenericSyncConflictEntry`, `GenericDeltaExportEnvelope`, `GenericP2pAckMessage`), plus `IMPORTED_ANIMAL_IDENTITY_FIELDS`, `PRERENDERED_ROUTE_NAMES`, `stripControlChars`, `allocateNextLogicalCounterLocked`, `isManualOfflineMode`, `omitHiddenPayloadsPlugin` — wire or delete.
- 17 `TODO`/`FIXME`/`HACK` matches remain across 7 files, and none is a code marker: five are `src/domain/improvements/` prose or a `forbiddenSubstrings` list, and the other two are `[TODO]` plan-row references in `humanAttentionRegister.ts` and its test (no action).

PASS: no module-level import cycles (`scripts/chunk-cycle-allowlist.json` is `[]`), no raw IndexedDB/SQLite in any `.tsx` (all `getAll`/`openCursor` sites are in `src/storage/` or `src/domain/`), 0 real type escapes (`as any` appears 7 times, all inside registry prose that names the forbidden string), `src/sw.ts` 234 lines (was 165), generated registries and the IMP-435..439 split files excluded by contract and all under 34 KB.

RESOLVED SINCE 2026-11-30: the 65 dead exports are 11 (the whole `app/ports/*` surface is gone), `SpeciesDashboardScreen` 4,836→4,074, `HerdScreen` 3,639→3,140, `useWorkspaceStore` hook 1,678→1,367, and the backup parser now has a 3-line public entry point (`parseWorkspaceBackupJson` at 729) over its 1,018-line body, so callers read one name instead of the whole validation path. STILL OPEN: `useCollectionActions` (991), the backup parser body (995→1,018, renamed rather than split) and `generateSpeciesBinderHtml` (1,176) are unchanged, `renderPenCard` has not moved, and twelve screens past 2,000 lines were untouched by the split.

SCOPE: 1630 files scanned (1174 non-test source, 284 tests, 13 Kotlin, 30 public) | top-3 functions generateSpeciesBinderHtml 1176, parseWorkspaceBackupJsonWithStamp 1018, useCollectionActions 991 | duplication families checked: 788 | dead exports: 11
