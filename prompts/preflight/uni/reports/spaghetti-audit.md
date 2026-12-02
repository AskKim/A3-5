# Spaghetti Audit | 2026-12-02T15:44:00Z | freebuff

[HIGH]
- `src/components/SpeciesDashboardScreen.tsx` — 3,467 lines, 60 `useState` (was 3,909 at 13:49; sibling extractions landed). The choke point is a 1,100-line inline `.map((blockId, index) => …)` at :1492 that renders five hub blocks off the screen's own state: one panel per block, order/filter state in a reducer.
- `src/domain/importers/herdBossImporter.ts:870` — `HerdBossImporter.parse` is a 1,698-line object method in a 2,568-line file, the largest function in the repo. Both 2026-12-02 passes flagged only the file size; split it per CSV family (header, animals, breeding, health), one reader each.
- `src/App.tsx:93` — the `App` function is 1,846 lines with 14 `useEffect` and seven `fixed inset-0` overlays in one body. Boot-locked (`BOOT_ENTRY_LOCK_CHECKSUMS`), so a split regenerates those hashes in the same commit; the overlays can move to `ShellModals` without touching boot order.
- `src/storage/webSqliteAdapter.ts:406-2470` — `WebSqliteAdapter` is one 2,065-line class body in a 2,471-line file (open/close, migration, rolling save, wipe recovery, corruption notice); one adapter per concern.
- `src/hooks/useWorkspaceStore.ts:347-1721` — 1,375-line store function in a 1,724-line file; dispatch to the per-area slices under `hooks/workspaceStore/`.
- `src/native/pedigreeBridge.ts:208-1008` — `PedigreeBridge` 801-line class (request bookkeeping, blob revokes, diagnostics, listeners); split by concern.
- `src/domain/models.ts` — 3,552 lines; its `normalize*` family is executable logic, so this is code, not data.
- `src/domain/pdfExporter.ts:216-974,384-854` — `buildPedigreePdfBytes` 759 and `renderPageStream` 471 in one module; one builder per printed page group.
- `src/domain/reportGenerators.ts:354` — 28-case `switch (ctx.spec.id)` in a 2,974-line file; report-id → builder map. `syncOutbox.ts:631` — 23-case `switch (op.entity_type)`; `mergeDeltaOperations` 316.
- Twelve more screens are over 2,000 lines — `HerdScreen`, `EconomicsLedgerScreen` 2,864, `JudgeNotebookScreen` 2,835, `ImportExportHubScreen` 2,823, `SettingsAndSyncScreen` 2,715, `AnimalEditorModal`, `ClientCrmScreen`, `DevelopmentScreen`, `FeedLedgerScreen`, `PedigreeScreen` 2,459, `BreedingScreen`, `ExternalImporterPanel`, `DiagnosticsAndSupportPanel` — one component per tab/panel. 82 `.tsx` files exceed 300 lines, 38 hold 6+ `useState`, 25 exceed 1,000.
- 261 exports are referenced only inside their declaring file (165 interface/type-only; the 13:49 pass measured 169 with a rule that skipped types). Delete or drop `export`; `App.tsx` `AppProps` stays (the boot lock pins it). Worst groups: `hooks/workspaceStore` 29, `engine/primitives` 24, `engine/storage` 16.
- 518 duplication families span 2+ files at an 8-line window (1,528 counted same-file repeats and shorter windows). Concrete copies: `PedigreeScreen`↔`PrintPreviewModal` wheel/pinch/pan viewport math, `backupArchive.ts`'s two ~90-line photo-manifest blocks, and `useWorkspaceStore`'s sync-action key list repeated in `useSyncActions`.

[MED]
- The transaction trio is still hand-written outside `localSyncChannels.ts`: `storage/crashLogger.ts` 10 `tx.on*` arms, `capturedIdeasStore.ts` 10, `storageProtection.ts` 8, `sqliteIdbPersistence.ts` 7, `engine/storage/browserStorageAdapters.ts` 5. `runTrackedTx` now owns every arm in the sync channels (IMP-501) but cannot be imported there without a storage↔storage cycle: move the runner into `@engine/storage`, then delete the copies.
- 28 files import 15+ modules (`useWorkspaceStore` 78, `ImportExportHubScreen` 42, `SpeciesDashboardScreen` 36, `HerdScreen` 34, `pedigreeAppWiring` 32, `useSyncActions` 28) — take narrow hooks from one container; generated `prose/index` 463 and `entries/index` 395 excluded.
- `src/storage/opfsStorage.ts` 1,745 and `engine/primitives/deviceCapabilityProfile.ts` 1,739 — past the 1,000-line rule with no function over 300 (file-level bloat only).
- Ten components sit in the 1,000–2,000 band the HIGH list skips: `PrintPreviewModal` 2,045 (1,861 of it one component), `GrowthAndSurvivalLab` 1,764, `HealthReferencePanel` 1,444, `JournalScreen` 1,290, `SchedulerGantt` 1,233, `FacilityPenBoard` 1,226, `SpeciesEditorModal`, `BenchScreen`, `HomeSpeciesScreen`, `MileageTaxPanel`.

[LOW]
- `src/domain/__tests__/reportGenerators.test.ts` — 886 lines with a 493-line `describe` and a 362-line builder; `src/hooks/__tests__/collectionActions.test.tsx` 1,281.
- `src/domain/improvements/rationales.ts` 3,256 lines is documented ledger data (`docs/AGENT_RULES_GENERATED_FILES.md`), so it is excluded from bloat rather than flagged.

SCOPE: 1,592 src `.ts`/`.tsx` (1,116 hand-written + 476 generated ledgers) measured by an AST scan | 59 non-generated files >1,000 lines (64 with the five generated ledgers) | 82 `.tsx` >300 | 38 with 6+ `useState` | 28 with 15+ imports | 70 top-level functions >300 lines | 518 cross-file 8-line duplication families | 261 dead exports

## Closed since the 13:49:14Z pass
- `src/storage/localSyncChannels.ts` — `runTrackedTx` now settles `valueAtComplete` and `settleOnFailure(error, phase)`, so all 16 call sites lost every hand-written `tx.on*` arm (42 → the 3 the runner installs); store names, modes and abort messages unchanged. IMP-501.
- `DialogShell` — built and adopted by the eight components the audit named (`WipedStorageRecoveryModal`, `SpeciesMigrationModal`, `SpeciesEditorModal`, `SpeciesDashboardScreen`'s show editor, `PrintPreviewModal`, `PWAInstallButton`'s iOS guide, `SettingsAndSyncScreen`'s prompts modal, `MileageTaxPanel`); element tree, classes and ARIA identical, 117 render tests green. IMP-502.
- The fixture row was mislabelled: the copies build `ActiveSpeciesData` (`herdById`, `photosByAnimalId`), not `WorkspaceSnapshot`, and there were 15 across 15 suites, not 13. One `activeDataFrom(snapshot, species?, overrides?)` beside the tests replaced every copy; 189 tests green. IMP-503.

## Not inspected
- No dev server, browser or profiler: spans are brace-matched from signatures, so 70 functions over 300 lines is a floor; the dialog conversions were verified by their render suites, not by eye.

## Ownership note — handoff-structural-spaghetti-2 (2026-12-02)
- The `--force` takeover of `handoff-structural-spaghetti` requested for this pass was moot: that handoff closed at `4fa53596` (plan and claim deleted, IMP-456..IMP-462 landed), so the successor plan only carried the two rows this re-measure still listed.
- Those two rows were then built twice: two chats read the same free list and reserved IMP-496/497 for the transaction arms and the `ActiveSpeciesData` builder in the same hour that IMP-501/503 landed the same fixes. The duplicate claims are deleted; IMP-501 and IMP-503 own the work. A re-measure that names open work should be claimed as a plan before anyone starts on it, or the same slice is paid for twice.
- The successor plan finished at `20dbe3a0`: its rows close against `5ed2bb84` / `0f14ea29` / `70dccbff`, its `DialogShell` row is a recorded cut (the re-measure's own note says focus, labelling and backdrop-close differ per modal, and `useAccessibleDialog` already owns the trap), and plan and claim are deleted per the finished-plan rule. The rows survive in this report and in `20dbe3a0^:docs/plans/handoff-structural-spaghetti-2.yaml`; `handoff-spaghetti-cleanup.yaml` says they stay on `main` as closed rows, which was the intent before that deletion and is not the tree.
- Cost of the run, so the next chat budgets for it: `main` moved under the branch at every boundary, so every rejected push was merged and re-checked rather than forced; the rationale map went red on the merged tip three times as IMP-495..IMP-513 landed faster than its keys, and the chunk budget was re-recorded after those merges. Duplicate work, not merge cost, was the expensive part.
