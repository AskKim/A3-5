Spaghetti Audit | 2026-12-24T20:06:17Z | freebuff (Buffy) | preflight-alpha4-sweep-2026-12-24 @ 0.1.0-alpha.4 (6344e6f8, engine b0d65fc)

## Verdict
FLAG (flagged=7 unresolved=7)

## Inventory
CHECKS: python3 scans (file sizes, hook counts, import fan-out, unused import bindings, exported-symbol census over 1,924 code files, 8-line window hashes on 809 non-test ts/tsx files); `npx tsx scripts/count-long-functions.ts --threshold=299|499`; `npm run scan:duplicate-helpers` (COUNT 62); `npm run verify:layers` (0 cycles)
[HIGH] `src/domain/humanAttentionRegister.ts:1-2630`, `src/components/AnimalEditorModal.tsx:1-2126`, `src/components/GrowthAndSurvivalLab.tsx:1-2000` — bloat: 92 files >1,000 lines (58 non-test), 117 functions >=300 lines (65 >=500 per threshold run): top `src/hooks/useWorkspaceStore.ts:180-1638` useWorkspaceStore 1,459, `src/components/breeding/useBreedingBindings.tsx:196-1180` 985, `src/domain/sampleData.ts:603-1573` buildSampleDataForSpecies 971, `src/components/settings-sync/useSettingsSyncBindings.tsx:101-1027` 927 (split by section in its own work order)
[HIGH] `src/components/HerdScreen.tsx:1-1911`, `src/components/SpeciesDashboardScreen.tsx:1-1065`, `src/components/external-importer/useExternalImporterBindings.tsx` — hook bloat: 48 .tsx with >=6 useState, 17 with >=4 useEffect; max HerdScreen 44 useState + 14 useEffect (58), SpeciesDashboardScreen 49+3, useSettingsSyncBindings 42+3, useBreedingBindings 41+5, ImportExportHubScreen 34+5 (split state per section)
[HIGH] `src/hooks/workspaceStore/collectionFinanceActions.ts:237`, `collectionCrmReminderActions.ts:114`, `collectionClientRegisterActions.ts:351`, `collectionJudgeNotebookActions.ts:179`, `collectionLogActions.ts:189`, `useBackupFileTransfers.ts:444` — duplicated 8-line windows: 1,681 cross-file families/3,694 sites + 1,127 in-file families/2,429 sites (non-test); worst: workspaceStore action block 15 sites/15 files, feed-ledger boilerplate 9 files (`FeedLedgerScreen.tsx:12-14` and tabs), empty-record fields 8 sites/6 files (`syncAndExports.ts:1109`, `backupVaultMerge.ts:594,713`, `models/helpers.ts`, `useBackupFileTransfers.ts`, `useSpeciesSelection.ts`, `useSpeciesDataActions.ts`) (extract shared helper/markup)
[MED] `packages/engine/src/features/qr-scanner/qrScannerBrowser.ts:49`, `packages/engine/src/engine/primitives/qrPayloadBudget.ts:20`, `packages/engine/src/engine/storage/crossTabSync.ts`, `packages/engine/src/engine/codecs/contentCodec.interface.ts` — dead exports: 142 with no reader outside own file (from 3,887 exported declarations; 113 in engine); worst qrScannerBrowser.ts 15, qrPayloadBudget.ts 7, crossTabSync.ts 4, contentCodec.interface.ts 3, archiveAndCsvUtils.ts 3, diagnosticSink.ts 3, crypto.ts 3 (delete after surface review)
[MED] `src/hooks/useWorkspaceStore.ts:1-1641`, `src/components/HerdScreen.tsx:1-1911`, `src/App.tsx:1-1638`, `src/components/ImportExportHubScreen.tsx:1-907` — import fan-out/coupling: 104 files import >=10 distinct modules (44 >=15); useWorkspaceStore 66 modules, HerdScreen 43, App 38, ImportExportHub 36, AnimalEditorModal 33; runtime cycles 0, type-only cycles 0, cross-feature imports 0 (split by concern)
[LOW] `src/domain/deviceCapability.ts:29-30`, `src/hooks/workspaceStore/useBreeding.ts` — unused import bindings: 3 in 2 files (detectBrowserIdentity/getBrowserPlatformOptions; Animal); wholly-unused import statements 0 (drop after side-effect check)
[LOW] `src/domain/backupStatus.ts:301`, `src/domain/snapshotChecksum.ts:112`, `src/storage/webImageOptimizer.ts:80`, `src/domain/calendarImportSample.ts:77` — divergent helper names: `scan:duplicate-helpers` COUNT 62, e.g. canonicalize (backupStatus:301 vs snapshotChecksum:112), detectCurrentDeviceTier (webImageOptimizer:80 vs app/ports/imageOptimizer:23), addDaysIso (calendarImportSample:77 vs models/helpers:307) (rename or merge by owner decision)
SCOPE: 1,780 files scanned (src/ 1,600 + packages/engine/src/ 180; all extensions: 1,177 .ts, 571 .tsx, 27 .md, 4 .json, 1 .css) | top-3 functions useWorkspaceStore 1459 · useBreedingBindings 985 · buildSampleDataForSpecies 971 | duplication families checked: 2,808 (1,681 cross-file + 1,127 in-file, non-test 8-line) | dead exports: 142 (113 engine)
COMPARE 2026-12-24T17:29: counts re-measured at tip 6344e6f8 + engine alpha.4; all 7 findings remain open, none regressed; counts moved with the refactors since 04:10 (files >1,000 91→92 total, 58 non-test same; hooks 48/17 same; dead exports 142 from this census; unused bindings 3 in 2 files; duplicated windows 1,681+1,127)

## Unresolved
- HIGH bloat: 58 non-test files >1,000 lines and 65 functions >=500; a split moves state and call boundaries, so it needs its own work order and gate run.
- HIGH hook bloat: 48 .tsx with >=6 useState and 17 with >=4 useEffect; moving state into hooks changes component contracts.
- HIGH duplicated windows: 1,681 cross-file + 1,127 in-file 8-line families; extraction of shared record blocks and workspaceStore action blocks changes shared contracts.
- MED dead exports (142, 113 in engine): deleting an export changes a module's public surface and the per-file coverage the CI floor reads.
- MED import fan-out: 104 files >=10 distinct imports, useWorkspaceStore 66; splitting hooks changes state boundaries.
- LOW unused import bindings (3 in 2 files): dropping the last import of a module can remove a side-effectful load, so each target needs a side-effect check.
- LOW divergent helper names (62 groups): merging two different bodies is a behaviour change by definition, so it needs an owner decision.

## Files Changed
`prompts/preflight/uni/reports/spaghetti-audit.md` — report only; no source file changed.

SEVERITY: crit=0 high=3 med=2 low=2 info=0
