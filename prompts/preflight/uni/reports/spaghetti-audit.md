# Spaghetti Audit | 2026-11-30T16:01:33Z | Buffy (Codebuff)

Scope: `src/` (335 non-test files, `.ts` and `.tsx`), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt`. Tier 1: file sizes across every extension, brace-matched longest function spans, case counts, hook counts, 8-line window hashes, export census. Tier 2: windows only, around flagged ranges.

[HIGH]
- `src/hooks/useWorkspaceStore.ts:353-2031` — one 1,678-line hook function (the largest in the repo) with 105 imports and 30 domain modules; the file split started, the function never did (finish `useSyncActions`/`useCollectionActions`, keep only wiring here).
- `src/domain/binder.ts:637-1813` — 1,176-line `generateSpeciesBinderHtml`: one function owns every binder page template (one builder per page kind, dispatched).
- `src/domain/syncAndExports.ts:730-1725` — 995-line `parseWorkspaceBackupJson`: validation, migration and remap in one body (split by version band, one function per band).
- `src/hooks/workspaceStore/useCollectionActions.ts:150` — 991-line hook returned as one object of 40+ callbacks (split by entity family; each family is already a separate store).
- `src/components/SpeciesDashboardScreen.tsx:255-4836` — 4,836 lines, 60 `useState`, 3 `useEffect` — the task board, reminders and breeding panels still own every cell (extract each panel with its state).
- `src/components/AnimalEditorModal.tsx:130-2652` — 2,652 lines, 53 `useState` — photo/vault/species sections plus one flat form state (reducer + section children).
- `src/components/HerdScreen.tsx:239-3639` — 3,639 lines, 43 `useState`, 8 `useEffect` — filter/sort/bulk-selection still inline (hooks), 548-line `renderPenCard` lives in `FacilityPenBoard.tsx:340`.

[MED]
- `src/domain/pdfExporter.ts:216` — 759-line `buildPedigreePdfBytes` (and 471-line `renderPageStream` at 384): page layout, font metrics and byte assembly in one function.
- `src/storage/webSqliteAdapter.ts:1-2435` — 2,435 lines with 8 `queryObjects` call sites: storage adapter, schema migration, rescue and photo hydration in one class (split per concern; the rescue path is also a memory finding).
- `src/components/ImportExportHubScreen.tsx:1-3080`, `DevelopmentScreen.tsx:1-3063`, `EconomicsLedgerScreen.tsx:1-3050`, `JudgeNotebookScreen.tsx:1-2836`, `SettingsAndSyncScreen.tsx:1-2701`, `ClientCrmScreen.tsx:1-2692`, `FeedLedgerScreen.tsx:1-2558`, `PedigreeScreen.tsx:1-2460`, `BreedingScreen.tsx:1-2413`, `ExternalImporterPanel.tsx:1-2218`, `PrintPreviewModal.tsx:1-2051`, `DiagnosticsAndSupportPanel.tsx:1-2026` — twelve screens past 2,000 lines, all still one file each (extract list/detail/toolbar thirds).
- `src/domain/importers/herdBossImporter.ts:1-2550` — 2,550 lines of column-mapping tables plus parsing (data tables into one module, logic into another).
- `src/domain/syncOutbox.ts:405` — 316-line `mergeDeltaOperations` behind a 23-case switch in one file (case-per-operation kind, one function each).
- `android-wrapper/.../MainActivity.kt:1-915` — 915 lines / 38 imports in the WebView host; intent and file routing still belong in the bridge classes that already exist.
- 65 exported names referenced nowhere in `src/`, `scripts/` or tests (census now includes types and interfaces, up from the first run's 31 functions): `app/pedigreeAppWiring.ts` alone exports 9, plus the whole `app/ports/incomingFile.tsx` and `app/ports/imageOptimizer.ts` surfaces — wire or delete.

[LOW]
- 603 duplicated 8-line families; the largest are the empty-collection snapshot blocks repeated across `domain/backupVault.ts`, `domain/models.ts`, `domain/sampleData.ts`, `hooks/workspaceStore/useBackupFileTransfers.ts` and `useSpeciesDataActions.ts` (data-shaped; a shared `emptyWorkspaceCollections()` would cut them, low risk).
- `src/domain/reportGenerators.ts:1-3156` — 28-case dispatcher, now one routing line per case (the 2,475-line body is gone; keep it that way, do not re-inline).

PASS: no module-level import cycles, no raw IndexedDB in any `.tsx` (17 `getAll` sites are all in `src/storage/` or `src/domain/`), 0 real type escapes, `src/sw.ts` 165 lines, generated registries excluded by contract.

SCOPE: 335 files scanned | top-3 functions useWorkspaceStore 1678, generateSpeciesBinderHtml 1176, parseWorkspaceBackupJson 995 | duplication families checked: 603 | dead exports: 65
