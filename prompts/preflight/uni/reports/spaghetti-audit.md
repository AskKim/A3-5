# Spaghetti Audit | 2026-12-02T13:49:14Z | freebuff

[HIGH]
- `src/components/SpeciesDashboardScreen.tsx` — 3,909 lines, 60 `useState` (largest file in the app; extract each dashboard panel with its own state, keep filters in a reducer).
- 13 more single-component screens over 2,000 lines: `HerdScreen` 3,136 (45 hooks), `EconomicsLedgerScreen` 2,865, `JudgeNotebookScreen` 2,836, `ImportExportHubScreen` 2,824 (30 hooks, 42 imports), `DevelopmentScreen` 2,789, `SettingsAndSyncScreen` 2,716, `ClientCrmScreen` 2,692, `AnimalEditorModal` 2,652 (53 hooks), `FeedLedgerScreen` 2,568, `PedigreeScreen` 2,460 (9 effects), `BreedingScreen` 2,374, `ExternalImporterPanel` 2,244, `DiagnosticsAndSupportPanel` 2,044 (32 hooks) — one component per tab/panel; 82 `.tsx` files exceed 300 lines and 38 hold 6+ `useState`.
- `src/storage/webSqliteAdapter.ts:406-2470` — `WebSqliteAdapter` is one 2,065-line class body in a 2,471-line file (open/close, migration, rolling save, wipe recovery and corruption notice in one class); extract one adapter per concern.
- `src/hooks/useWorkspaceStore.ts:347-1721` — 1,375-line store function; dispatch to the per-area slices already under `hooks/workspaceStore/`.
- `src/domain/models.ts` — 3,552 lines; its `normalize*` family is executable logic, so this is code, not data.
- `src/native/pedigreeBridge.ts:208-1008` — `PedigreeBridge` 801-line class (request bookkeeping, blob revokes, diagnostics and listeners); split by concern.
- `src/domain/pdfExporter.ts:216-974,384-854` — `buildPedigreePdfBytes` 759 lines and `renderPageStream` 471 in one module; one builder per printed page group.
- `src/domain/reportGenerators.ts:354` — 28-case `switch (ctx.spec.id)` dispatcher in a 2,974-line file; report-id → builder map.
- `src/domain/syncOutbox.ts:631` — 23-case `switch (op.entity_type)`; `mergeDeltaOperations` 316; handler map keyed by entity.
- `src/domain/sampleData.ts:1063-1631` — `buildSampleDataForSpecies` 569; `binderSections.ts` 460 + 346; `speciesMigration.ts` 469; `cloudAppFolderSync.ts` 407; `dataHealthCheck.ts` 400; `clientCrm.ts` 327.
- `src/hooks/workspaceStore/useSyncActions.ts:140-692` — 553 lines with 28 imports; `collectionClientRegisterActions.ts:96-398` 303.
- `src/components/FacilityPenBoard.tsx:340-887` — `renderPenCard` 548; `CrashErrorBoundary.tsx:116-479` 364; `sqliteWasmStorageAdapter.ts:50-379` 330; `shareablePedigreeCard.ts:73-403` 331.
- 169 exported symbols are referenced only inside their declaring file (34 `src/domain`, 23 `engine/primitives`, 22 `storage`, 15 `engine/storage`, 13 `app`) — delete or drop `export`; `App.tsx` `AppProps` is in that count and stays (the boot lock pins it).
- 1,528 duplication families span 2+ files once generated ledgers are excluded (`registry-part-*`, `promptRegistry`, `prose/`, `entries/index`, `rationales.ts`).

[MED]
- 8 components now repeat the `role="dialog"` overlay wrapper (`WipedStorageRecoveryModal`, `SpeciesMigrationModal`, `SpeciesEditorModal`, `SpeciesDashboardScreen`, `PrintPreviewModal`, `PWAInstallButton`, `SettingsAndSyncScreen`, `MileageTaxPanel`) — `DialogShell` is still unbuilt; focus, labelling and backdrop-close differ per modal.
- `src/storage/localSyncChannels.ts` still pastes the `tx.oncomplete`/`onerror`/`onabort` trio 11× (:381, :440, :572, :631, :684, :758, :787, :1028, :1124, :1181, :1285) although `runTrackedTx` exists; they differ only in the reject message.
- 13 render tests re-inline the snapshot builder's tail (`careLogs: [], shows: [], …`) instead of `makeEmptySnapshot` (`src/domain/__tests__/testFixtures.ts:82`).
- 33 files import 15+ modules (`useWorkspaceStore` 78, `ImportExportHubScreen` 42, `SpeciesDashboardScreen` 36, `HerdScreen` 34, `pedigreeAppWiring` 32, `useSyncActions` 28) — take narrow hooks from one container; generated `prose/index` 463 and `entries/index` 395 excluded.
- `src/storage/opfsStorage.ts` 1,745 and `engine/primitives/deviceCapabilityProfile.ts` 1,739 — two modules past the 1,000-line rule with no single function over 300 (file-level bloat only).

[LOW]
- `src/domain/__tests__/reportGenerators.test.ts:30-391` — 362-line test builder; `src/hooks/__tests__/collectionActions.test.tsx` 1,281 lines (test-side, candidate).
- `src/domain/improvements/rationales.ts` 3,269 lines is documented ledger data (`docs/AGENT_RULES_GENERATED_FILES.md`), so it is excluded from bloat rather than flagged.
- `src/domain/__tests__/testFixtures.ts:82` already holds the shared snapshot builder, so the remaining fixture copies are a call-site change, not a new helper.

SCOPE: 1,832 files scanned (1,575 src `.ts`/`.tsx`, 7 public, 13 Kotlin) | top-3 functions `WebSqliteAdapter` 2,065, `useWorkspaceStore` 1,375, `PedigreeBridge` 801 | duplication families checked: 1,528 | dead exports: 169

## Re-check since the 05:14:39Z audit (2026-12-02)
- Closed in the tree, confirmed by reference count: components no longer import `storage/cloudAppFolderSync` (IMP-457), `BackupSyncHandlers` 6 refs (IMP-458), `closeTrackedDb` 23 (IMP-459), `createEmptyAnimal` 19 (IMP-460), `runTrackedTx` 29 (IMP-461), `buildDiffEnvelope` 23 (IMP-462).
- Still open, and wider: the tracked-transaction trio (11 copies left beside the helper), `DialogShell` (4 → 8 components), the test snapshot literal (13 tests keep copies beside the fixture).
- Grew since the audit: 64 files over 1,000 lines (was 60), `SpeciesDashboardScreen` 3,883 → 3,909, plus new large modules `webSqliteAdapter.ts` (2,471), `pedigreeBridge.ts` (801-line class) and `DiagnosticsAndSupportPanel.tsx` (2,044).
- Census is wider than the 05:14 one (12): this pass counts interfaces and types too and requires a reference outside the declaring file, so own-file-only exports (`Sha256Stream`, `StreamedVaultBackupJson`) appear now rather than by a change in the code.
- Not inspected: no dev server, browser or profiler; spans are brace-matched from Tier-1 signatures, so 22 spans over 300 is a floor, not a full census.

## Resolution — handoff-structural-spaghetti-2 (2026-12-02)

- [DONE] tracked-transaction arms — IMP-501 (`The Sync Channels Leave Transaction Arms To One Runner`): `runTrackedTx(db, stores, mode, body, abortMessage, { valueAtComplete })` now owns every arm, including the one write that resolves its returned rows. The corrected count: the "11 copies" were **8 bodies plus 6 deliberate arms** — seven bodies re-declared all three arms identically, one re-declared only the completion arm to resolve a value, and six overrides on purpose (three swallow an error by resolving, three `reportReadFailure` and resolve `null`).
- [DONE] "13 render tests re-inline the snapshot builder's tail" — IMP-503 (`The Component Suites Share One ActiveSpeciesData Builder`): the inlined tail is `ActiveSpeciesData`, **not** `WorkspaceSnapshot`; it carries `herdById`, the conflict and COI maps and the testing counters, so `makeEmptySnapshot` can never supply it. `activeDataFrom(snapshot, speciesName)` in `src/components/__tests__/activeSpeciesDataFixture.ts` replaces the copies.
- [DECIDED] `DialogShell` was built as IMP-502, and the evidence that argued against it is why it is a pass-through rather than an owner: this re-measure itself says focus, labelling and backdrop-close differ per modal, so the shell takes `ariaLabel` or `ariaLabelledBy`, an optional `onBackdropDismiss` and a nullable `tabIndex` per call site, and leaves the focus trap, Escape and focus restore in `src/utils/useAccessibleDialog.ts`. A future conversion must keep passing the call site's own accessible name, or the aria wiring changes silently in the deep render suites.
- [PROCESS] The `--force` takeover of `handoff-structural-spaghetti` requested for this pass was moot: that handoff closed at `4fa53596` (plan and claim deleted, IMP-456..IMP-462 landed). Worse, the re-check above listed the two open items with no owner, so two chats independently built the same two fixes in the same hour (IMP-496/497 claims were reserved against the same rows before IMP-501/503 landed). A re-measure that names open work should be handed off as a claimed plan before the work starts, not left as a free list — otherwise the same slice is paid for twice.
