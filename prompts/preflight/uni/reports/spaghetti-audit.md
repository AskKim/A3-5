# Spaghetti Audit | 2026-12-02T17:04:15Z | freebuff (sweep)

## Verdict

FLAG (flagged=18 unresolved=18)

## Inventory

Re-measured on `b935c9c0`, which is also `FETCH_HEAD` (0 commits ahead of main). Counts are this
run's: line counts from `wc -l`, call counts from a source regex, dead exports and duplication from
the scripts named in `SCOPE`. A count whose method differs from the 15:44 pass says so — the change
is the ruler, not a fix.

[HIGH]
- `src/domain/importers/herdBossImporter.ts:870` — `HerdBossImporter.parse` starts at :870 in a 2,569-line file and still owns the whole import in one object method. Split per CSV family (header, animals, breeding, health), one reader each.
- `src/App.tsx` — 1,939 lines (1,846 at the 15:44 pass) with 14 `useEffect` and seven `fixed inset-0` overlays in one body; it grew this afternoon. Boot-locked (`BOOT_ENTRY_LOCK_CHECKSUMS`), so a split regenerates the hashes in the same commit; the overlays can move to `ShellModals` without touching boot order.
- `src/storage/webSqliteAdapter.ts:406-2470` — `WebSqliteAdapter` is one 2,065-line class body in a 2,471-line file (open/close, migration, rolling save, wipe recovery, corruption notice). One adapter per concern.
- `src/hooks/useWorkspaceStore.ts:347-1721` — 1,375-line store function in a 1,725-line file. Dispatch to the per-area slices already under `hooks/workspaceStore/`.
- `src/native/pedigreeBridge.ts` — 1,190 lines; `PedigreeBridge` (request bookkeeping, blob revokes, diagnostics, listeners) is one class. Split by concern.
- `src/domain/models.ts` — 3,551 lines; the `normalize*` family is executable logic, so this is code, not data.
- `src/domain/pdfExporter.ts:216-974,384-854` — `buildPedigreePdfBytes` 759 and `renderPageStream` 471 in one module; one builder per printed page group.
- `src/domain/reportGenerators.ts:354` — 28-case `switch (ctx.spec.id)` in a 2,973-line file; a report-id → builder map replaces it. `src/domain/sync/syncOutbox.ts:631` — 23-case `switch (op.entity_type)`; `mergeDeltaOperations` 316.
- 15 `.tsx` files are over 2,000 lines: `HerdScreen` 3,135, `EconomicsLedgerScreen` 2,864, `JudgeNotebookScreen` 2,835, `ImportExportHubScreen` 2,823, `DevelopmentScreen` 2,788, `SettingsAndSyncScreen` 2,719, `ClientCrmScreen` 2,691, `FeedLedgerScreen` 2,567, `PedigreeScreen` 2,459, `AnimalEditorModal` 2,447, `SpeciesDashboardScreen` 2,385, `BreedingScreen` 2,373, `ExternalImporterPanel` 2,243, `PrintPreviewModal` 2,045, `DiagnosticsAndSupportPanel` 2,043 — one component per tab or panel.
- 183 exports have no reference outside their declaring file (`src/storage/localSyncChannels.ts` alone holds 4). This run's scan is a reference regex; the 15:44 AST pass measured 261 (165 type-only) with a stricter rule, so the two numbers are not a diff. Delete or drop `export`; `App.tsx` `AppProps` stays (the boot lock pins it).
- 613 eight-line duplication families span 2+ of the 188 files over 300 lines (80 files sit in at least one). The 15:44 pass measured 518 across the whole tree. Concrete copies: `PedigreeScreen` ↔ `PrintPreviewModal` wheel/pinch/pan viewport math, `backupArchive.ts`'s two ~90-line photo-manifest blocks, `useWorkspaceStore`'s sync-action key list repeated in `useSyncActions`.

[MED]
- The transaction trio is still hand-written outside `localSyncChannels.ts`: `storage/crashLogger.ts` 10 `tx.on*` arms, `capturedIdeasStore.ts` 10, `storageProtection.ts` 8, `sqliteIdbPersistence.ts` 7, `engine/storage/browserStorageAdapters.ts` 5. `runTrackedTx` owns every arm in the sync channels (IMP-501) but cannot be imported there without a storage↔storage cycle: move the runner into `@engine/storage`, then delete the copies.
- 27 files import 15+ modules (`useWorkspaceStore` 78, `ImportExportHubScreen` 42, `HerdScreen` 34, `pedigreeAppWiring` 32, `useSyncActions` 28); take narrow hooks from one container. Generated `prose/index` and `entries/index` excluded.
- `src/storage/opfsStorage.ts` 1,745 and `engine/primitives/deviceCapabilityProfile.ts` 1,739 — past the 1,000-line rule with no function over 300 (file-level bloat only).
- Ten components sit in the 1,000–2,000 band the HIGH list skips: `PrintPreviewModal` is now over 2,000 and moved up; `GrowthAndSurvivalLab` 1,764, `HealthReferencePanel` 1,444, `JournalScreen` 1,290, `SchedulerGantt` 1,233, `FacilityPenBoard` 1,226, `SpeciesEditorModal`, `BenchScreen`, `HomeSpeciesScreen`, `MileageTaxPanel`.

[LOW]
- `src/domain/__tests__/reportGenerators.test.ts` — 886 lines with a 493-line `describe` and a 362-line builder; `src/hooks/__tests__/collectionActions.test.tsx` 1,281.
- `src/domain/improvements/rationales.ts` 3,363 lines is documented ledger data (`docs/AGENT_RULES_GENERATED_FILES.md`), so it is excluded from bloat rather than flagged; it is named here so the 3,000-line file in the top-10 list is not mistaken for a missing finding.

[INFO]
- `src/components/SpeciesDashboardScreen.tsx` fell from 3,467 lines at 13:49 to 2,385 — the choke point extraction landed. It is still on the 2,000-line list; the row is now a size, not a 1,100-line inline `.map`.

SCOPE: 1,352 `.ts`/`.tsx` outside `__tests__` (1,116 hand-written + generated ledgers) totalling 242,251 lines | 60 files >1,000 lines (25 `.tsx`), 57 `.tsx` >300, 17 `.tsx` with 6+ `useState(` | dead exports: reference regex over every file (183) | duplication: 8-line trimmed windows in the 188 files >300 lines (613 families, 80 files) | static only: no profiler, no dev server, no browser.

## Unresolved

| # | Finding | Owner action that closes it |
| --- | --- | --- |
| 1 | `herdBossImporter.parse` one 2,569-line method | Split per CSV family |
| 2 | `App.tsx` 1,939 lines, 14 effects, 7 overlays | Move overlays to `ShellModals`, regenerate boot hashes |
| 3 | `WebSqliteAdapter` one 2,065-line class | One adapter per concern |
| 4 | `useWorkspaceStore` 1,375-line store function | Dispatch to `hooks/workspaceStore/` slices |
| 5 | `pedigreeBridge` 1,190-line class | Split bookkeeping / blobs / diagnostics |
| 6 | `models.ts` 3,551 lines of executable normalize logic | Move the `normalize*` family into modules |
| 7 | `pdfExporter` two 400+/700+ line builders | One builder per page group |
| 8 | `reportGenerators` 28-case switch; `syncOutbox` 23-case | id → builder / op → handler maps |
| 9 | 15 `.tsx` over 2,000 lines | One component per tab/panel |
| 10 | 183 unreferenced exports | Delete or drop `export` |
| 11 | 613 cross-file duplication families | Extract the named copies first |
| 12–18 | The 4 MED and 2 LOW rows above | Each row names its own fix |

## Files Changed

None — report-only sweep (this report only).

## Not inspected

No dev server, browser or profiler: spans are brace/regex-matched from signatures, so the function-size figure is a floor, and the dead-export and duplication counts are this run's scan rules, not the AST pass's.

SEVERITY: crit=0 high=11 med=4 low=2 info=1
