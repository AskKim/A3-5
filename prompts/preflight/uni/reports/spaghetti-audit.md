# Spaghetti Audit | 2026-12-02T05:33:00Z | Buffy (Codebuff)

Scope: `src/` 385 hand-written `.ts`/`.tsx` (the 803 files under `src/domain/improvements/` are generated registry and excluded by contract), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt` (13 files). Tier 1: per-extension sizes, comment/string-masked brace-matched function spans, case counts, `useState`/`useEffect` counts, 8-line window hashes, export census. Tier 2: windows only, never a whole file. Rerun on the 2026-12-02 tree; the previous report measured a 335-file tree on 2026-11-30.

[HIGH]
- `src/hooks/useWorkspaceStore.ts:346-1713` — one 1,367-line hook, the largest function in hand-written source (105 imports live beside it); the file split started, the function never did (finish extracting the action families, keep only wiring here).
- `src/domain/binder.ts:637-1812` — 1,176-line `generateSpeciesBinderHtml`: every binder page template in one body (one builder per page kind, dispatched).
- `src/domain/syncAndExports.ts:741-1782` — 1,042-line `parseWorkspaceBackupJsonWithStamp`: validation, migration and remap in one body (split by version band).
- `src/hooks/workspaceStore/useCollectionActions.ts:149-1140` — 991-line hook returned as one object of 40+ callbacks (split by entity family; each family is already a separate store).
- `src/components/SpeciesDashboardScreen.tsx:1-4073` — 4,073 lines, 61 `useState`, 3 `useEffect` — task board, reminders and breeding panels still own every cell.
- `src/components/HerdScreen.tsx:1-3139` — 3,139 lines, 44 `useState`, 8 `useEffect` — filter/sort/bulk-selection still inline.

[MED]
- `src/domain/models.ts:1-3509` — 3,509 lines: record types plus the executable `normalize*` family (scanned as code, not exempt data).
- `src/domain/reportGenerators.ts:1-2973` — 28-case dispatcher, now one routing line per case; keep it routed, do not re-inline the body.
- `src/domain/geneticsEngine.ts:1-2723` — 2,723 lines, `inferHiddenAlleles` alone 257 (heredity tables inline).
- 21 files over 2,000 lines and 55 over 1,000: `EconomicsLedgerScreen.tsx` 2,865, `JudgeNotebookScreen.tsx` 2,836, `ImportExportHubScreen.tsx` 2,824, `DevelopmentScreen.tsx` 2,789, `SettingsAndSyncScreen.tsx` 2,703, `ClientCrmScreen.tsx` 2,692, `AnimalEditorModal.tsx` 2,652, `FeedLedgerScreen.tsx` 2,568.
- `src/domain/importers/herdBossImporter.ts:1-2552` — 2,552 lines of column-mapping tables plus parsing (tables in one module, logic in another).
- `src/domain/pdfExporter.ts:215-871` — 656-line `buildPedigreePdfBytes` (+ `renderPageStream`): page layout, font metrics and byte assembly in one function.
- `src/domain/sampleData.ts:1062-1631` — 569-line `buildSampleDataForSpecies`.
- `src/components/FacilityPenBoard.tsx:338-887` — 548-line `renderPenCard` inside the pen board.
- `src/hooks/workspaceStore/useSyncActions.ts:139-671` — 532-line `useSyncActions`.
- `src/domain/speciesMigration.ts:279-748` — 469-line `migrateAnimalsToSpecies`.
- `src/domain/dataHealthCheck.ts:490-890` — 400-line `repairWorkspaceDataHealth` beside the 296-line `analyzeWorkspaceDataHealth`.
- `src/domain/syncOutbox.ts` — 23-case switch in `mergeDeltaOperations` (one function per operation kind).
- `android-wrapper/.../MainActivity.kt:1-919` — 919-line WebView host; intent and file routing belong in the bridge classes that already exist.
- 38 `.tsx` files carry six or more `useState` hooks.

[LOW]
- 774 duplicated 8-line families (603 at the 2026-11-30 run); the largest are the empty-collection snapshot blocks repeated 6× across `domain/backupVault.ts`, also in `domain/models.ts`, `domain/sampleData.ts`, `hooks/workspaceStore/useBackupFileTransfers.ts` and `useSpeciesDataActions.ts` (a shared `emptyWorkspaceCollections()` would cut them, low risk).
- 11 dead-export candidates (declared once, referenced nowhere in `src/`, `scripts/` or tests): `app/pedigreeAppWiring.ts` `createPedigreeAppRuntime` and `evaluatePedigreeWorkloadForDevice`, `domain/importedAnimalCompleteness.ts` `IMPORTED_ANIMAL_IDENTITY_FIELDS`, `domain/routePaths.ts` `PRERENDERED_ROUTE_NAMES`, `domain/shareTargetIntake.ts` `inboxKeyForSlot`, `engine/primitives/genericSync.ts` `GenericSyncConflictEntry`, plus five more — label candidates, since a symbol may be consumed through a barrel or a dynamic import.

PASS: no raw IndexedDB in any `.tsx`; 0 type escapes in source (the seven textual `as any` matches are all generated ledger prose); no sibling-feature import found; `src/sw.ts` 262 lines; generated registries excluded by contract.

SCOPE: 385 hand-written + 13 Kotlin files scanned (1,188 src files including 803 generated) | top-3 functions useWorkspaceStore 1367, generateSpeciesBinderHtml 1176, parseWorkspaceBackupJsonWithStamp 1042 | duplication families checked: 774 | dead exports: 11
