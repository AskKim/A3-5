Spaghetti Audit | 2026-12-25T06:55:00Z | freebuff | scorecard-release-check-3-2026-12-25 @ 0.1.0-alpha.4 (10e732051, engine c169fd1)

## Verdict
FLAG (flagged=6 unresolved=6)

## Inventory
CHECKS: python3 scans (file sizes, hook counts, import fan-out, extension census over 724 non-test `src/` TS/TSX files + 186 `packages/engine/src` files; re-checked at 10e732051 after 48 scope files changed since 9bf8663c7); `npx tsx scripts/count-long-functions.ts --threshold=299` (119 functions) and `--threshold=499` (64 functions); `npm run scan:duplicate-helpers` (COUNT 4); `npm run verify:layers` (824 non-test files, 0 cycles)
[HIGH] `src/domain/humanAttentionRegister.ts:1-2605`, `src/components/HerdScreen.tsx:1-1915`, `src/components/AnimalEditorModal.tsx:1-1789` — bloat: 56 non-test TS/TSX files >1,000 lines; 119 functions >299 lines (64 >499): top `src/components/HerdScreen.tsx:195` HerdScreen 1,720, `src/components/AnimalEditorModal.tsx:250` AnimalEditorModal 1,540, `src/App.tsx:126` App 1,512, `src/hooks/useWorkspaceStore.ts:180` useWorkspaceStore 1,459 (split by section in its own work order)
[HIGH] `src/components/HerdScreen.tsx:1-1913`, `src/components/SpeciesDashboardScreen.tsx:1-1065`, `src/components/settings-sync/useSettingsSyncBindings.tsx` — hook bloat: 31 non-test `.tsx` files with >=6 `useState` or >=4 `useEffect`; max `HerdScreen` 22/14, `SpeciesDashboardScreen` 31/3, `SpeciesEditorModal` 24/0, `useSettingsSyncBindings` 21/3, `useBreedingBindings` 16/5 (counts re-measured at 10e732051) (split state per section)
[HIGH] duplicated 8-line windows (counts carried from 2026-12-24T20:06Z: 1,681 cross-file/3,694 sites + 1,127 in-file/2,429 sites, non-test); helper scan now COUNT 4: `src/components/breeding/KindlingCsvImportCard.tsx:28`, `src/domain/importers/conflictResolver.ts:640,769`, `src/domain/pedigreeAnalytics.ts:173` (extract shared helper/markup)
[MED] dead exports (census carried from 2026-12-24T20:06Z: 142 with no reader outside own file, 113 in engine; worst `qrScannerBrowser.ts` 15, `qrPayloadBudget.ts` 7, `crossTabSync.ts` 4); delete after surface review
[MED] `src/hooks/useWorkspaceStore.ts:1-1641`, `src/components/HerdScreen.tsx:1-1913`, `src/App.tsx:1-1638`, `src/components/ImportExportHubScreen.tsx:1-907` — import fan-out/coupling: 107 files import >=10 distinct modules (44 >=15); `useWorkspaceStore` 63, `HerdScreen` 40, `App` 38, `ImportExportHub` 36, `AnimalEditorModal` 34; runtime cycles 0, component→storage 0 (split by concern)
[LOW] `src/app/ports/imageOptimizer.ts:22` vs `src/storage/webImageOptimizer.ts:79` (`detectCurrentDeviceTier`), plus 3 other helper groups in `scan:duplicate-helpers` COUNT 4 — divergent helper names (rename or merge by owner decision)
SCOPE: 944 files scanned (724 non-test `src/` TS/TSX; 186 `packages/engine/src`; 824 non-test TS/TSX across `src`:724 + engine:100) | top-3 functions HerdScreen 1720 · AnimalEditorModal 1540 · App 1512 | duplication families checked: carried 2,808, helper scan COUNT 4 | dead exports: carried 142

## Unresolved
- HIGH bloat: 56 non-test files >1,000 lines and 64 functions >499; a split moves state and call boundaries, so it needs its own work order and gate run.
- HIGH hook bloat: 31 `.tsx` files with >=6 `useState` or >=4 `useEffect`; moving state into hooks changes component contracts.
- HIGH duplicated windows (carried count) and 4 duplicate-helper groups; extraction changes shared contracts.
- MED dead exports (carried count 142, 113 in engine): deleting an export changes a module's public surface and coverage.
- MED import fan-out: 107 files >=10 distinct imports, `useWorkspaceStore` 63; splitting hooks changes state boundaries.
- LOW divergent helper names (4 groups): merging two different bodies is a behaviour change by definition.

## Files Changed
`prompts/preflight/uni/reports/spaghetti-audit.md` — report only; no source file changed. `_triage.md` line added by the sweep.

SEVERITY: crit=0 high=3 med=2 low=1 info=0
