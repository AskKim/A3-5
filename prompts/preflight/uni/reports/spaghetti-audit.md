# Spaghetti Audit | 2026-11-30T14:41:29Z | Buffy (Codebuff)

Scope: `src/` (382 TS/TSX files, tests read for usage counts only), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt`. Two-tier: sizes/import fan-out/hook counts/symbol census first; only the suspect files were read.

[HIGH]
- `src/components/SpeciesDashboardScreen.tsx:255-4835` — one 4,835-line component holding 61 `useState` (357-628) — extract task board, reminders and breeding panels into child components owning their own state.
- `src/components/AnimalEditorModal.tsx:130-2651` — 2,651-line modal with 54 `useState` (161-371) — split photo/vault/species sections and move form state into a reducer.
- `src/components/HerdScreen.tsx:239-3638` — 3,638 lines, 44 `useState` (300-839), 9 `useEffect` from 988 — pull filter/sort/bulk-selection into hooks; `WeightTrendSvg`/modal boundary are already extracted, continue that cut.
- `src/hooks/useWorkspaceStore.ts:369-2312` — 105 import lines and 30 domain modules (journal, crm, notebook, mileage, vault, p2p, qr, showResults) with 18 `useEffect` (411-2014) — finish the `useSyncActions`/`useCollectionActions` split for the remaining domains.
- `src/domain/journal.ts:152`, `judgeNotebook.ts:69,136,172`, `mileageTaxLog.ts:152` — identical 8-line `_rev`/`createdAt`/`updatedAt` coercion copied 5× — one `normalizeRecordStamps(obj, ts)` helper.

[MED]
- `src/components/ImportExportHubScreen.tsx:1-3063` — 3,063 lines, 59 imports, 21 domain/storage modules in one screen — split import, export and vault tabs.
- `src/components/DevelopmentScreen.tsx:1-3062` — 3,062-line diagnostics screen duplicating parts of `DiagnosticsAndSupportPanel.tsx` — keep one surface or extract shared panels.
- `src/components/EconomicsLedgerScreen.tsx:1-3049`, `JudgeNotebookScreen.tsx:1-2835`, `SettingsAndSyncScreen.tsx:1-2700`, `ClientCrmScreen.tsx:1-2691`, `FeedLedgerScreen.tsx:1-2557`, `PedigreeScreen.tsx:1-2459` — six more screens past 2,400 lines — extract list/detail/toolbar thirds.
- 31 unused exported symbols, e.g. `src/app/pedigreeAppWiring.ts:219 createPedigreeAppRuntime`, `:556 evaluatePedigreeWorkloadForDevice`, `src/app/ports/incomingFile.tsx:268,273`, `src/app/ports/reminders.tsx:118,124`, `src/components/CalendarIntegrationModals.tsx:25 SignInWithGoogleButton`, `src/domain/geneticsEngine.ts:238 RABBIT_VARIETY_GENOTYPE_PRESETS`, `src/engine/primitives/genericSync.ts:34,50,311` — wire or delete.
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt:1-915` — 915 lines, 38 imports in the WebView host — move intent/file-routing into the existing bridge classes.

[LOW]
- `src/domain/sampleData.ts` + `src/domain/speciesMigration.ts` — 4 shared 8-line row-seeding blocks — one seed builder.
- `src/domain/improvements/registry-part-0*.ts` — repeated boilerplate blocks — generated registry, leave as-is.
- `src/hooks/useWorkspaceStore.ts:411-2014` — 18 sequential `useEffect` subscribe/unsubscribe blocks — one subscription bundle would cut 15 of them.

PASS: no raw IndexedDB in any `.tsx` (all access goes through `@engine/storage/*` adapters), 0 module-level import cycles (Tarjan over 382 files), 0 real type escapes (the 5 `as any` grep hits are registry prose quoting the rule), `src/sw.ts` clean at 165 lines, `public/` has no structural code.
