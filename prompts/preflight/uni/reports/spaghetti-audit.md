Spaghetti Audit | 2026-12-03T13:20:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3

## Verdict
FLAG (flagged=6 unresolved=6)

## Inventory
[HIGH] `src/` — 13 files over 2,000 lines: 10 `.tsx` (SettingsAndSyncScreen 2,907, ImportExportHubScreen 2,824, JudgeNotebookScreen 2,822, DevelopmentScreen 2,789, ClientCrmScreen 2,670, FeedLedgerScreen 2,559, PedigreeScreen 2,471, BreedingScreen 2,392) and 3 `.ts` (rationales 3,715, models 3,565, geneticsEngine 2,724) (split by route or concern; one screen per file)
[HIGH] `src/components/*` — 90 top-level functions exceed 250 lines; the largest single bodies are SettingsAndSyncScreen 2,634 lines, ImportExportHubScreen 2,582, DevelopmentScreen 2,580, JudgeNotebookScreen 2,496, ClientCrmScreen 2,469 (extract section builders/renderers)
[HIGH] `src/hooks/useWorkspaceStore.ts:349` — `useWorkspaceStore` body is 1,375 lines holding every action (move action groups beside their slices, as `workspaceStore/*` already does for collections)
[MED] 1,108 duplicated 8-line windows forming 541 families across 444 file pairs (≥6 substantive lines per window); densest pair `SpeciesDashboardScreen.tsx` ↔ `SpeciesHubBlocks.tsx` 112 lines, then the three `workspaceStore/collection*Actions.ts` pairs at 63-64 lines each (extract one helper per family)
[MED] 34 helper names defined in more than one source file — `escapeHtml` ×4 (`batchPrint.ts`, `binderSections.ts`, `syncAndExports.ts`, `thermalCageCard.ts`), `toUint8Array` ×3, `parseDollarsToCents` ×2, `diffCalendarDaysIso` ×2, `isValidYmdIso` ×2 (point callers at one canonical helper)
[LOW] `hasCompletedSetup` and `inboxKeyForSlot` are exported with one reference each, both inside their own file (dead-code candidates; confirm before deleting)
SCOPE: 1,522 source files scanned (139 .tsx, 1,383 .ts), 254,526 lines, tests and generated trees excluded | size bands `.tsx` 300/1,000/1,500/2,000 = 69/25/15/10, `.ts` = 143/34/12/3 | 90 functions brace-counted over 250 lines | duplication: 8-line neighbourhoods, ≥6 lines over 10 characters, grouped into families per file pair | 34 duplicate function names

## Unresolved
- 13 files over 2,000 lines — owner action: split by route/concern, starting with SettingsAndSyncScreen and ImportExportHubScreen.
- 90 functions over 250 lines (largest body 2,634) — owner action: extract section builders and renderers.
- `useWorkspaceStore` 1,375-line body — owner action: move action groups into `workspaceStore/*`.
- 541 duplicate families — owner action: canonical helper per family, densest screens first.
- 34 duplicate helper names — owner action: one canonical definition, callers re-pointed.
- 2 dead-export candidates — owner action: confirm then delete.

## Files Changed
`prompts/preflight/uni/reports/spaghetti-audit.md`

SEVERITY: crit=0 high=3 med=2 low=1 info=0
