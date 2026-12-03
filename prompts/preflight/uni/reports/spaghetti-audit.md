Spaghetti Audit | 2026-12-03T02:45:44Z | freebuff

## Verdict
FLAG (flagged=7 unresolved=7)

## Inventory
[HIGH] `src/components/*` — 70 .tsx over 300 lines and 26 over 1,000; 35 .ts over 1,000 (largest: SettingsAndSyncScreen 2,907, ImportExportHubScreen 2,824, JudgeNotebookScreen 2,822) (split by route; one screen per file)
[HIGH] `src/domain/pdfExporter.ts:91-836` — `buildPedigreePdfBytes` is one ~745-line function (table + layout + drawing in one span) (extract section builders)
[HIGH] `src/hooks/useWorkspaceStore.ts:349-1726` — the store hook body is one ~1,377-line function holding every action (move action groups to `workspaceStore/*`)
[HIGH] `src/components/SpeciesDashboardScreen.tsx` — 61 `useState` hooks in one component (61 local states; group into one reducer or screen slice)
[MED] 143 duplicated 8-line windows across 54 non-generated files; densest `src/storage/sqliteRowMappers.ts` (20), `src/components/PedigreeScreen.tsx` (18), the five `workspaceStore/collection*Actions.ts` (17 each) (extract the shared window into a helper)
[MED] 35 helper names defined in more than one file — e.g. `escapeHtml` in `batchPrint.ts`, `binderSections.ts`, `syncAndExports.ts`, `thermalCageCard.ts`; `toUint8Array` in `pedigreeBridge.ts`, `platformBridge.ts`, `desktopBridgeAdapter.ts` (point callers at one canonical helper)
[LOW] `hasCompletedSetup` and `inboxKeyForSlot` are exported and referenced only inside their own file (dead-code candidates; confirm before deleting)
SCOPE: 1923 files scanned | top-3 functions buildPedigreePdfBytes 745, useWorkspaceStore 1,377, buildBlankPedigreePdfBytes 200 | duplication families checked: 143 | dead exports: 2

## Unresolved
- Bloat mass (70 screens >300 lines; 35 .ts >1,000) — owner action: split per screen/route.
- `buildPedigreePdfBytes` 745 lines — owner action: extract section builders.
- `useWorkspaceStore` 1,377 lines — owner action: move action groups beside their slices.
- 61-`useState` dashboard — owner action: reducer/slice.
- 143 duplicate windows / 35 duplicate helper names — owner action: canonical helpers.
- 2 dead-export candidates — owner action: confirm then delete.

## Files Changed
`prompts/preflight/uni/reports/spaghetti-audit.md`

SEVERITY: crit=0 high=4 med=2 low=1 info=0
