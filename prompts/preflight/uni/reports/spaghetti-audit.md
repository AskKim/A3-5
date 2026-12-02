# Spaghetti Audit | 2026-12-02T05:14:39Z | freebuff

[HIGH]
- `src/components/SpeciesDashboardScreen.tsx:191-4073` — one 3,883-line component holding 61 `useState` hooks (extract each dashboard panel with its state; keep only filters in a reducer).
- `src/components/HerdScreen.tsx:236-3137` — 2,902-line component, 44 `useState`, 9 `useEffect` (split registry list / detail / editor into named components).
- `src/components/EconomicsLedgerScreen.tsx:131-2864` — 2,734-line component, 34 `useState` (extract ledger table, toolbar and entry editor).
- `src/components/ImportExportHubScreen.tsx:242-2823` — 2,582-line component, 31 `useState`, 29 store/port imports (one component per hub tab; stop prop-drilling the store).
- `src/components/DevelopmentScreen.tsx:209-2788` — 2,580-line component, 31 `useState` (one subcomponent per diagnostics panel).
- `src/components/AnimalEditorModal.tsx:130-2651` — 2,522-line modal, 54 `useState` (split identity / genotype / photo sections; lift draft state into a reducer).
- `src/components/JudgeNotebookScreen.tsx:325-2835` — 2,511-line component, 24 `useState` (extract notebook sections plus the entry form).
- `src/components/ClientCrmScreen.tsx:200-2691` — 2,492-line component, 20 `useState` (extract contacts, sales and ledger tabs).
- `src/components/SettingsAndSyncScreen.tsx:262-2702` — 2,441-line component, 29 `useState` (one section per settings group).
- `src/components/FeedLedgerScreen.tsx:207-2567` — 2,361-line component, 31 `useState` (extract feed forms and table).
- `src/components/PedigreeScreen.tsx:120-2459` — 2,340-line component, 22 `useState`, 10 `useEffect` (extract tree canvas, toolbar and details panel).
- `src/components/BreedingScreen.tsx:140-2412` — 2,273-line component, 37 `useState` (extract calendar and pairing panels).
- `src/components/ExternalImporterPanel.tsx:114-2217` — 2,104-line component, 27 `useState` (one subcomponent per importer source).
- `src/hooks/useWorkspaceStore.ts:347-1713` — 1,367-line store function (dispatch to the per-area slices already under `hooks/workspaceStore/`).
- `src/domain/binder.ts:637-1812` — 1,176-line `generateSpeciesBinderHtml` (one builder per binder section, then join).
- `src/storage/localSyncChannels.ts:354,618,676,760,794,1040` — the same `tx.oncomplete/untrackTx/resolve/onerror/onabort` block pasted 9× in one 1,686-line file (one `runTrackedTx(store, fn)` helper).
- `src/domain/backupVault.ts:1187,1290` + `models.ts:3151` + `sampleData.ts:1701` + `hooks/workspaceStore/useBackupFileTransfers.ts:253` + `useSpeciesDataActions.ts:226,407` + `useSpeciesSelection.ts:153` — the 30-key empty workspace snapshot literal pasted 8× (one `emptyWorkspaceSnapshot()` factory).
- `src/domain/reportGenerators.ts:354` — 28-case `switch (ctx.spec.id)` dispatcher (report-id → builder map).
- `src/domain/syncOutbox.ts:597` — 23-case `switch (op.entity_type)` dispatcher (handler map keyed by entity).
- 65 functions/spans over 300 lines and 60 files over 1,000 lines (largest 4,073) — 45 further offenders beyond the 20 named above, plus 53 of 102 components over 300 lines and 38 with 6+ `useState` (split by responsibility).

[MED]
- `src/components/AnimalEditorModal.tsx:878` + `ArchivedHerdsModal.tsx:114` + `PrintPreviewModal.tsx:897` + `SpeciesEditorModal.tsx:350` — identical `role="dialog"` wrapper markup in 4 modals (extract one `DialogShell`).
- `src/hooks/workspaceStore/useEntityAdapters.ts:129,183,226` + `useSpeciesProfileWrites.ts:95,147` + `useTaskCalendarActions.ts:273` — the sync-diff envelope (`next/deviceId/nextCounter/timestamp`) hand-built 7× (shared `buildDiffEnvelope`).
- `src/storage/capturedIdeasStore.ts:178,211,244,277` + `src/storage/sqliteIdbPersistence.ts:125,268` — the `finally { untrackDb(); try { db.close()` epilogue repeated 6× (one `closeTrackedDb` helper).
- `src/components/ImportExportHubScreen.tsx:293-297` + `src/hooks/workspaceStore/syncStateSlice.tsx:69-73` — the 11 backup-sync callbacks re-listed by hand in each prop type (pass one `BackupSyncHandlers` object).
- `src/components/BreedingScreen.tsx:361,394` + `src/domain/importers/herdBossImporter.ts:1656` + `src/hooks/workspaceStore/useBreeding.ts:150` — the empty-animal default literal (`birthDateIso: ''`, `weightGrams: 0`, `genotype: []`) pasted 4× (one `createEmptyAnimal`).
- 49 components import 4+ store/port/domain modules (`ImportExportHubScreen` 29, `DevelopmentScreen` 20, `SpeciesDashboardScreen` 17) — take narrow hooks from one container instead of fan-out.
- `src/components/CloudAppFolderSyncPanel.tsx:37`, `DevelopmentScreen.tsx:51`, `ImportExportHubScreen.tsx:136`, `SettingsAndSyncScreen.tsx:109` — components import `../storage/cloudAppFolderSync` directly (expose it through `@app/ports`).
- `src/components/__tests__/*.render.test.tsx` — the ~40-line workspace snapshot fixture literal is copy-pasted 16× across render tests (one `makeSnapshot()` builder).
- `src/domain/improvements/prose/*.ts` — 428 files each repeat the same §PART 2 lazy-load stamp (308 of them one identical block); `candidate` — sibling of the skipped `entries/` ledger, flag only if prose is meant to be per-entry rather than generated.

[LOW]
- `src/app/pedigreeAppWiring.ts:229` — `createPedigreeAppRuntime` exported, referenced nowhere (wire it or drop the export).
- `src/app/pedigreeAppWiring.ts:566` — `evaluatePedigreeWorkloadForDevice` exported, referenced nowhere.
- `src/domain/importedAnimalCompleteness.ts:20` — `IMPORTED_ANIMAL_IDENTITY_FIELDS` exported, referenced nowhere.
- `src/domain/routePaths.ts:26` — `PRERENDERED_ROUTE_NAMES` only re-aliases `DEEP_LINKABLE_ROUTE_NAMES` and is referenced nowhere.
- `src/engine/primitives/genericSync.ts:34` — `GenericSyncConflictEntry` type referenced nowhere.
- `src/engine/primitives/genericSync.ts:50` — `GenericDeltaExportEnvelope` type referenced nowhere.
- `src/engine/primitives/genericSync.ts:311` — `GenericP2pAckMessage` type referenced nowhere.
- `src/engine/primitives/sanitization.ts:65` — `stripControlChars` exported, referenced nowhere.
- `src/storage/localSyncChannels.ts:231` — `allocateNextLogicalCounterLocked` exported, referenced nowhere.
- `src/storage/storageProtection.ts:733` — `isManualOfflineMode` exported, referenced nowhere.
- `src/hooks/__tests__/slicePorts.test.ts:39` — `SliceWiringCoverage` test type referenced nowhere.
- `src/App.tsx:86` — `AppProps` exported but used only inside its own file (drop `export`).

SCOPE: 1515 files scanned (1463 src .ts/.tsx, 39 public, 13 Kotlin) | top-3 functions SpeciesDashboardScreen 3883, HerdScreen 2902, EconomicsLedgerScreen 2734 | duplication families checked: 1584 | dead exports: 12

## Resolution — handoff-structural-spaghetti (2026-12-02)

Landed as IMP-456..IMP-462 (one slice per commit, each with its targeted suite):

| Slice | Entry | Landing |
| --- | --- | --- |
| 11 dead exports deleted | IMP-456 | `101028d8` |
| components off `storage/cloudAppFolderSync` via `@app/ports` | IMP-457 | `0435a017` |
| sync-slice callbacks in one `BackupSyncHandlers` | IMP-458 | `cefe7381` |
| tracked-IndexedDB close via `closeTrackedDb` | IMP-459 | `87a2a843` |
| empty-animal defaults via `createEmptyAnimal` | IMP-460 | `06ea1a29` |
| tracked transaction runner `runTrackedTx` (16 sites) | IMP-461 | `924836a7` |
| outbox envelope `buildDiffEnvelope` (8 sites) | IMP-462 | `23d2d11b` |
| shared test snapshot fixture | already `makeEmptySnapshot` (72 consumers) | no change needed |

Two findings are **not** refactors and were deliberately left alone:

- **Empty-workspace snapshot factory (8 sites).** Built and converted; the suites rejected it because the snapshot *shape* is the contract: `backupVault.test.ts` compares the envelope as a byte-identical `JSON.stringify` stream, the seeded workspace and species view are deep-equalled, and optional arrays must stay absent. A behaviour-identical factory would have to replicate each caller's exact key set and order — no dedupe. Reverted, tree green.
- **`DialogShell` for the four modals.** The wrappers share only `role="dialog"` / `aria-modal` / ref / tabIndex; backdrop-close, labelling (`aria-label` vs `aria-labelledby`), overlay/panel classes and each modal's focus/keyboard hook all differ, so a shell would be a ten-prop pass-through around unchanged logic — cosmetic, with real a11y/focus risk.
