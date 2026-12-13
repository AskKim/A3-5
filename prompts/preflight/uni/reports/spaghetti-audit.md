Spaghetti Audit | 2026-12-13T08:39:41Z | freebuff (Buffy) | freebuff/8d772030533401aca52f9401 @ 0.1.0-alpha.3

## Verdict
FLAG (flagged=10 unresolved=7)

## Inventory
[CRIT] `src/components/SpeciesHubBlocks.tsx:29` — value import `{ EMPTY_SYNC_CONFLICTS, NO_CONFLICT_REVIEW }` from `./SpeciesDashboardScreen`, which imports `SpeciesHubBlockMap` back: the only module cycle in `src/` (FIXED this run — type-only import plus explicit member types)
[HIGH] `src/` — 1,280 import bindings imported and never read, across 142 of 1,307 files (FIXED this run — bindings removed, no import statement dropped)
[HIGH] `src/components/economics/{EconomicsHeaderBar,LedgerTab,ProcessingTab,ProjectsTab,EconomicsModals}.tsx` — each extracted section repeats the parent screen's whole import block, 57–70 dead bindings each; `LedgerTab` reads 8 of its 76 (FIXED by the trim above)
[HIGH] `src/` — 51 files over 1,000 lines and 14 functions of 500+ lines: `useWorkspaceStore` 1,422 (`hooks/useWorkspaceStore.ts:164`), `buildSampleDataForSpecies` 1,054 (`domain/sampleData.ts:457`), `LitterOutcomeModal` 817, `useSettingsSyncBindings` 771, `useBreedingBindings` 761 (split by slice or section — not taken, behaviour risk)
[MED] `src/` — 88 exported symbols with no reader outside their own file: `components/ModuleBadgeInspector.tsx` 6, `domain/arbaBreeds.ts` 6, `app/pedigreeAppWiring.ts` 5, `storage/vetDocsFolder.ts` 5, `engine/primitives/themeColor.ts` 4 (delete only after a surface review)
[MED] `src/components/` — 134 cross-file 10-line block families; the densest are duplicated prop shapes, `ClientCrmScreen.tsx:102` = `client-crm/crmTypes.ts:35` and `BreedingCalendarPanel.tsx:61` = `breeding/BreedingCalendarModal.tsx:28` (import the one real type)
[MED] `src/` — 3 byte-identical helper pairs: `parseMoneyToCents` (`AnimalEditorModal.tsx` / `breeding/useBreedingBindings.tsx:526`), `renderInlineTokens` (`JournalScreen.tsx:135` / `SpeciesMemoScreen.tsx:58`), `toBase64Url` (`storage/cloudAppFolderSync.ts:608` / `utils/googleCalendarClient.ts:286`)
[LOW] `src/` — 462 import statements whose every binding is unused: each is a dead module load, so drop only after a side-effect check per target module
[LOW] `src/` — 350 repeated 10-line windows inside one file, e.g. `ClientCrmScreen.tsx:220` = `:734`, `DevelopmentScreen.tsx:692` = `:723`
[LOW] `src/` — 34 helper names defined in two files with different bodies (`parseDollarsToCents`, `safeNonNegNumber`, `getTouchMetrics` …), so one name means two behaviours
SCOPE: 1,307 files scanned (`src/**/*.ts`, `src/**/*.tsx`, tests included) | top-3 functions useWorkspaceStore 1,422 · buildSampleDataForSpecies 1,054 · LitterOutcomeModal 817 | duplication families checked: 134 cross-file + 350 in-file | dead exports: 88 | unused import bindings: 1,280

## Unresolved
- HIGH bloat: 51 files over 1,000 lines, 14 functions of 500+ lines — a split moves state and call boundaries, so it needs its own work order and gate run.
- MED dead exports (88): deleting an export changes a module's public surface and the per-file coverage the CI floor reads.
- MED duplicated prop/type families (134): replacing a section's copied interface with the screen's type changes its declared contract, one file at a time.
- MED identical helper pairs (3): each merge needs a decision on where the one real helper lives (new module, or a cross-screen import).
- LOW wholly-unused import statements (462): dropping the last import of a module can remove a side-effectful load, so each target needs a side-effect check.
- LOW in-file repeated windows (350): each sits inside one long handler and needs a per-site read before extraction.
- LOW divergent helper names (34): merging two different bodies is a behaviour change by definition, so it needs an owner decision.

## Files Changed
`prompts/preflight/uni/reports/spaghetti-audit.md`, `prompts/preflight/uni/reports/_triage.md` — this step. The fixes above landed in their own commit on `src/` (see `docs/plans/workorder-spaghetti-shape-residuals.yaml`).

SEVERITY: crit=1 high=3 med=3 low=3 info=0
