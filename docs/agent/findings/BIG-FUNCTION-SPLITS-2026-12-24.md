SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# BIG-FUNCTION-SPLITS — study and move plan — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Job:** study only, no source change. Choose the eight worst functions from the spaghetti audit and write a plan another agent can run without stopping to think.
**Base:** fresh `origin/main` `7d92accb5` on branch `spaghetti/big-function-splits-2026-12-24`; `packages/engine` at `b0d65fc8`.
**Measure:** `npx tsx scripts/count-long-functions.ts --threshold=299`.

## Table

Line numbers are function body lines (start line of the opening brace, end line of the closing brace) on base `7d92accb5`. Caller count is production code only, outside tests and docs: files / call sites (test files in brackets).

| # | Function | File | Lines | Caller count | Verdict | Estimated byte change |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `AnimalEditorModal` | `src/components/AnimalEditorModal.tsx:335-2126` | 1,792 | 4 files / 5 sites [19 test files] | **Split helps** — extract footer, save feedback and warning box | +2.4 KB source; ~+0.3 KB bundle |
| 2 | `GrowthAndSurvivalLab` | `src/components/GrowthAndSurvivalLab.tsx:263-2000` | 1,738 | 1 file / 2 sites [2 test files] | **Split helps** — split the two tabs and three panels | +2 to +4 KiB source |
| 3 | `HerdScreen` | `src/components/HerdScreen.tsx:197-1910` | 1,714 | 1 file / 2 sites [13 test files] | **Stays** — already a composition shell; a cut only shifts lines | 0 B |
| 4 | `App` | `src/App.tsx:126-1637` | 1,512 | 1 prod file / 1 site [4 render tests] | **Stays** — one honest shell sequence, and boot-entry locked | 0 B (owner-sanctioned banner cut: ~−29 KB in App, +30 KB new file) |
| 5 | `useWorkspaceStore` | `src/hooks/useWorkspaceStore.ts:180-1638` | 1,459 | 1 prod call site; 37 prod files import the hook or its type [50 test files] | **Stays** — closed end of a 40-slice split, frozen by boundary tests | 0 B |
| 6 | `BenchScreen` | `src/components/BenchScreen.tsx:130-1476` | 1,347 | 1 file / 2 sites [5 test files] | **Stays** — one honest sequence; shared state across all three bands | 0 B |
| 7 | `HomeSpeciesScreen` | `src/components/HomeSpeciesScreen.tsx:138-1457` | 1,320 | 1 file / 2 sites [6 test files] | **Split helps** — extract species card, Week Ahead agenda and summary strip | +1.5 to +3 KiB source |
| 8 | `SpeciesEditorModal` | `src/components/SpeciesEditorModal.tsx:128-1423` | 1,296 | 3 files / 3 render sites [2 test files] | **Split helps** — extract milestones section and breed-overrides section | +1.5 KB source |

### Count check (pushback)

The job brief says the audit counts 37 functions at 300 lines or more. The audit itself, and the counter on this base, report **117 function bodies over 299 lines** (22 in `.ts`, 95 in `.tsx`; 25 shown by the script, full list 117). The chosen eight are the top eight by body length. Caller weight was checked as a second factor and does not change the set: `App` has 1 production caller, `useWorkspaceStore` has 1 production call site and 37 production files that import its type, `AnimalEditorModal` has the most component callers in the eight (4 files). No shorter function has a caller count high enough to push any of these out of the top eight.

## PART 1 — FOR HUMANS

### What the study found

- **Four of the eight splits help a reader.** In each case the function mixes state and orchestration with closed blocks of markup or closed state clusters. The plan moves those blocks into sibling files in the same layer, so no layer boundary changes.
- **Four stay as they are.** `HerdScreen` is already a shell around extracted children. `useWorkspaceStore` is the closed end of a 40-slice split with contract tests on its exact shape. `BenchScreen` shares one state set across its header, queue and active card. `App` is one honest shell sequence and is SHA-256 locked as a boot-entry file.
- **No plan edits a source file now.** This page is the plan. Each move below ends with `npx tsc --noEmit` passing.
- **No plan touches** `prompts/master_system_prompt.md`, `AGENTS.md`, deploy files, `AskKim/Pedigree`, `AskKim/A3-6`, the `release` branch, or any budget number.

### How to use the move plans

Line numbers are on base `7d92accb5`. After each move, re-find the next block by its declaration name or comment; earlier moves shift later lines. Every new file sits beside the original in the same layer (`components` to `components/<subfolder>`), so no `verify:layers` edge is added. Run `npx tsc --noEmit` after every step, then the named focused tests, then `npm run verify:gates` when the function is done.

## PART 2 — FOR AI / DEVELOPERS

---

### 1. `AnimalEditorModal` — split helps

**File:** `src/components/AnimalEditorModal.tsx` (2,126 lines, 86,822 B). **Body:** lines 335-2126 (1,792 lines).
**Callers:** production — `src/components/herd/HerdOverlays.tsx:53` (lazy import) and `:273` (render); `src/components/HerdScreen.tsx:147-149` (lazy declaration, never rendered here); `src/components/pedigree/PedigreeLinkParentDialog.tsx:44` (import) and `:220` (render); `src/components/breeding/useBreedingBindings.tsx:16` imports `parseMoneyToCents` (used at `:752`). 15 test files import or mock the modal.
**In-file helpers:** `parseMoneyToCents` 144-148 (exported; keep here), `splitIsoDateParts` 150-154, `joinIsoDateParts` 156-173, `describeDeletedAnimal` 176-193, `EditorWarningAction` 195-201, `EditorWarning` 203-259, `AnimalEditorModalProps` 261-303, `FIELD_LABEL_CLASS` 305.
**Already extracted:** `src/components/animalEditor/` holds `useAnimalEditorForm.ts`, `AnimalEditorGeneticsSection.tsx`, `AnimalEditorPhotoSection.tsx`, `AnimalEditorSpeciesFields.tsx`, `AnimalEditorOffloadPrompt.tsx`, `DeleteAnimalDialog.tsx`, `EarNumberCollisionDialog.tsx`, `AnimalEditorCageField.tsx`; `src/components/herd/AnimalEditorSections.tsx` holds 11 section components.

**Section map:** state/hooks 336-472; opened-animal refs + `applyLatestRemoteAnimalToForm` 474-570; photos + discard state 571-621; `handleSelectModalPhotos` 623-681; herd/cage/parent/genetics memos 683-908; genetics handlers 909-974; `executeSave` 975-1127; `checkCapacityThenSave` 1128-1137; `submitAnimalForm` 1138-1207; `submitAnimalEditor` 1208-1212; JSX 1213-2124 (header 1222-1253, offload/deleted branches 1255-1282, form 1284-1775, save feedback 1788-1965, footer 1969-2092, `EarNumberCollisionDialog` 2097-2123).

**Verdict:** split helps, partially. Three closed blocks stand apart from the save orchestration: the footer with its delete flow (~124 lines), save feedback (~178 lines), and the shared warning box (~57 lines). Keep the birth-date/weight/legs field group (1475-1618), the registry/notes group (1689-1775), and `submitAnimalForm`/`executeSave` in the modal: they share the same state and validation order and would only pass 20+ props for no reader gain.

**Step 1 — move `EditorWarning` to `src/components/animalEditor/EditorWarning.tsx`.**
- Cut lines 195-259 (`EditorWarningAction` + `EditorWarning`) verbatim. Export both.
- New file imports: `React`, `type { RefObject } from 'react'`, `type { LucideIcon } from 'lucide-react'`.
- In the modal add `import { EditorWarning } from './animalEditor/EditorWarning';`; drop `type LucideIcon` (line 15) and `type RefObject` (line 16). Keep `AlertCircle`, `AlertTriangle`, `ShieldAlert`.
- Module edge: `components/AnimalEditorModal.tsx` → `components/animalEditor/EditorWarning.tsx` (same layer).
- Check: `npx tsc --noEmit`; `npx vitest run src/components/__tests__/animalEditorModal.render.test.tsx`.

**Step 2 — extract the footer to `src/components/animalEditor/AnimalEditorFooter.tsx`.**
- Move `describeDeletedAnimal` (176-193) and the footer JSX (1969-2092) verbatim.
- Signature: `export function AnimalEditorFooter(props: AnimalEditorFooterProps): React.ReactElement` with `AnimalEditorFooterProps = { ageWarning: string | null; speciesName: string; name: string; isEditing: boolean; initialAnimal: Animal | null; confirmDelete: boolean; setConfirmDelete: (open: boolean) => void; confirmDiscard: boolean; setConfirmDiscard: (open: boolean) => void; confirmDiscardRowRef: RefObject<HTMLDivElement | null>; returnToEditedField: () => void; requestClose: () => void; onClose: () => void; submitLock: ReturnType<typeof useAsyncSubmitLock>; onDelete?: (animal: Animal) => Promise<boolean | void> | boolean | void; deleteSnapshot?: () => WorkspaceSnapshot; onArchive?: (animal: Animal) => Promise<void> | void; setDeletedNotice: (message: string) => void }`.
- New file imports `React`, `Loader2`, `DeleteAnimalDialog`, `countAnimalUsage`, `type AnimalUsage`, `type Animal`, `type WorkspaceSnapshot`, `type useAsyncSubmitLock`.
- In the modal replace the footer with `<AnimalEditorFooter ... />`; drop the `Loader2`, `DeleteAnimalDialog`, `countAnimalUsage` imports.
- Module edge: same-layer component edge.
- Check: `npx tsc --noEmit`; focused `animalEditorModal.render`, `animalEditorModalRefusals.render`, `animalEditor.deep.render`.

**Step 3 — extract save feedback to `src/components/animalEditor/AnimalEditorSaveFeedback.tsx`.**
- Move JSX lines 1788-1965 verbatim (withdrawal status, the two `EditorWarning`s, `concurrentConflict` alert, `submitGuardError` alert).
- Signature: `export function AnimalEditorSaveFeedback(props: AnimalEditorSaveFeedbackProps): React.ReactElement` with `{ activeWithdrawal: AnimalWithdrawalEvaluation | null; status: AnimalStatus; initialAnimal: Animal | null; speciesAnimals: Animal[]; culled: boolean; pendingWithdrawalWarning: WithdrawalDispositionWarning | null; pendingCapacityWarning: CageAssignmentCapacityWarning | null; cagesEnabled: boolean; isSubmitting: boolean; concurrentConflict: { conflictingFields: AnimalConcurrentConflictField[]; mergedRemoteFields: AnimalConcurrentConflictField[]; overwriteFields: AnimalConcurrentConflictField[]; remoteAnimal: Animal | null; message: string; reloadOnly: boolean } | null; submitGuardError: string | null; saveFailureAlertRef: RefObject<HTMLDivElement | null>; onClearWithdrawalWarning: () => void; onConfirmWithdrawalSave: () => void; onClearCapacityWarning: () => void; onConfirmCapacitySave: () => void; onReloadConflictAnimal: () => void; onOverwriteConflictAnimal: () => void; onOpenRecoveryBackups?: () => void }`.
- The modal keeps the `onReloadConflictAnimal` closure (it needs `initialAnimal`, `speciesAnimals`, `onClose`, `applyLatestRemoteAnimalToForm`).
- New file imports `React`, `AlertCircle`, `AlertTriangle`, `ShieldAlert`, `EditorWarning`, `formatReadableDate`, types from `domain/models`, `domain/alerts`, `domain/animalConflicts`.
- In the modal drop the now-unused lucide icons and add the import.
- Module edge: same-layer component edge.
- Check: `npx tsc --noEmit`; focused `animalEditorModal.render`, `animalEditorModalRefusals.render`, `animalEditor.deep.render`, `componentsEditorAndModalResiduals`.

**Risks:** `src/domain/humanAttentionRegister.ts` anchors use `contains` strings (`Save Rabbit` at line ~465 comment, `Rabbit Note` at 1763) and line numbers only in prose `note` fields; keep those strings in place. `parseMoneyToCents` stays exported from `AnimalEditorModal.tsx` because `useBreedingBindings.tsx` imports it. Do not touch `src/App.tsx` boot lock or any budget.
**Byte estimate:** +2.4 KB source; ~+0.3 KB in the built chunk.
**Unrelated finding:** `HerdScreen.tsx:147-149` declares a lazy `AnimalEditorModal` that is never rendered there; the real render is `HerdOverlays.tsx:273`.

---

### 2. `GrowthAndSurvivalLab` — split helps

**File:** `src/components/GrowthAndSurvivalLab.tsx` (2,000 lines). **Body:** lines 263-2000 (1,738 lines).
**Callers:** production — `src/components/GrowthAndSurvivalScreen.tsx:16` (import) and `:64` (render); the route wrapper is `src/components/routes/growth.tsx:16-18`. Tests: `growthAndSurvivalLab.deep.render.test.tsx` (`:209`, `:429`), `growthAndSurvivalLabResiduals.render.test.tsx` (`:201`). No `humanAttentionRegister.ts` anchor.
**In-file helpers:** `nearestChartHit` 113-134, `CHART_HIT_MIN_SIZE_PX`/`CHART_HIT_GAP_PX` 136-137, `spreadChartHitPoints` 145-208, `useSpreadChartHits` 210-254; types `GrowthAndSurvivalLabProps` 73-83, `LabTab`/`ChartMetricMode`/`SurvivalRole` 85-87, `InspectedChartPoint` 89-99, `InspectedSeasonPoint` 101-111.
**Already extracted:** `src/components/breeding/GrowthSurvivalPanels.tsx` holds `GrowthAdgSummaryTable` and `SurvivalParentPerformancePanel` and their pure helpers.

**Section map:** state 277-299; selection/memos/presets 302-578; target editor 580-629; chart geometry/series/hits 632-821; JSX shell/tabs 823-877; TAB 1 (Growth) 878-1630 (picker 881-1047, goal editor 1049-1223, toolbar 1226-1272, chart card 1273-1596, missing-data warning 1598-1615, ADG table 1617-1627); TAB 2 (Survival) 1632-1997.

**Verdict:** split helps. Two independent tabs, a closed goal-curve editor, a picker and a chart render block sit in one body. Existing panels show the pattern. The parent goes from 1,738 to about 700 lines with no behaviour change.

**Step 0 — new file `src/components/breeding/growthChartHits.ts`.**
- Move lines 113-254 unchanged. Export `nearestChartHit`, `spreadChartHitPoints`, `useSpreadChartHits`, `CHART_HIT_MIN_SIZE_PX`, `CHART_HIT_GAP_PX`.
- In the lab replace lines 113-254 with `import { nearestChartHit, useSpreadChartHits } from './breeding/growthChartHits';`; drop the unused `RefObject` import.
- Module edge: `components/GrowthAndSurvivalLab.tsx` → `components/breeding/growthChartHits.ts` (same layer).
- Check: `npx tsc --noEmit`.

**Step 1 — new file `src/components/breeding/GrowthChartPlot.tsx`.**
- Move chart card lines 1273-1596 (324 lines) as `export function GrowthChartPlot(props: GrowthChartPlotProps)`.
- Props: `{ chartModel: ReturnType<typeof buildComparativeGrowthChartModel>; chartMode: ChartMetricMode; speciesProfile: SpeciesProfile; unit: WeightUnit; chartGeom: { width: number; height: number; padL: number; padR: number; padT: number; padB: number; plotW: number; plotH: number; xOfAge: (age: number) => number; yOfVal: (val: number) => number; xTicks: number[]; yTicks: number[] }; plottedSeries: Array<{ animal: Animal; points: Array<{ ageDays: number; dateIso: string; weightGrams: number; segmentAdgGramsPerDay: number | null; label: string; source: 'care_log' | 'profile_weight' }>; color: string }>; inspectedPoint: InspectedChartPoint | null; setInspectedPoint: (p: InspectedChartPoint | null) => void; growthChartRef: RefObject<HTMLDivElement | null>; growthHitTargets: Array<{ key: string; label: string; leftPct: number; topPct: number; info: InspectedChartPoint }> }`.
- Export `ChartMetricMode` and `InspectedChartPoint` from the new file (or a small shared types block) and import them in the lab. Lab keeps toolbar 1226-1272. Module edge: same layer.
- Check: `npx tsc --noEmit`; `growthAndSurvivalLab.deep.render.test.tsx`.

**Step 2 — new file `src/components/breeding/GrowthTargetCurveEditor.tsx`.**
- Move goal editor lines 1049-1223 (175 lines) as `export function GrowthTargetCurveEditor(props)`.
- Props: `{ speciesProfile: SpeciesProfile; unit: WeightUnit; weightMeta: ReturnType<typeof getWeightInputMeta>; chartModel: { targetCurve: TargetWeightPoint[] }; cohortBenchmarkPointCount: number; cohortBenchmarkAvailable: boolean; cohortBenchmarkOn: boolean; setShowCohortBenchmark: (v: boolean) => void; targetCurveAvailable: boolean; targetCurveOn: boolean; setShowTargetCurve: (v: boolean) => void; editingTargetCurve: boolean; setEditingTargetCurve: (v: boolean) => void; openTargetEditor: () => void; draftTargetPoints: Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>; setDraftTargetPoints: React.Dispatch<React.SetStateAction<Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>>>; handleSaveTargetCurve: () => Promise<void>; targetSaveLock: ReturnType<typeof useAsyncSubmitLock> }`.
- State/handlers stay in the lab. Replace lines with `<GrowthTargetCurveEditor ... />`. Module edge: same layer.
- Check: `npx tsc --noEmit`.

**Step 3 — new file `src/components/breeding/GrowthAnimalPicker.tsx`.**
- Move picker block lines 881-1047 (167 lines) as `export function GrowthAnimalPicker(props)`.
- Props: `{ speciesProfile: SpeciesProfile; selectedAnimalIds: string[]; selectedIdSet: Set<string>; candidateAnimals: Animal[]; animals: Animal[]; weightLogCountByAnimalId: Map<string, number>; growthPickerFilterActive: boolean; animalSearch: string; setAnimalSearch: (v: string) => void; animalSexFilter: 'all' | 'Male' | 'Female'; setAnimalSexFilter: (v: 'all' | 'Male' | 'Female') => void; includeArchivedAnimals: boolean; setIncludeArchivedAnimals: (v: boolean) => void; selectionCapNotice: string | null; applyPresetSelection: (preset: 'multi' | 'juniors' | 'littermates' | 'clear') => void; toggleAnimalSelection: (id: string) => void; unit: WeightUnit }`.
- Keep the surrounding left-column `<div className="lg:col-span-4 space-y-4">` in the lab. Module edge: same layer.
- Check: `npx tsc --noEmit`.

**Step 4 — new file `src/components/breeding/GrowthSurvivalTab.tsx`.**
- Move survival state 288-292 (`survivalRole`, `seasonFilter`, `expandedParentKey`, `inspectedSeason`), memos 558-578 (`fullSurvivalEval`, `survivalEval`), `parentSummaries`/`roleLabel` 729-735, `activeParentSummary` 737-744, `seasonChartGeom` 746-771, `seasonHitPoints` 773-817, hook call 820-821, and JSX 1632-1997.
- Signature: `export function GrowthSurvivalTab({ speciesProfile, animals, breedings, careLogs, unit, onOpenBreedingOutcome }: { speciesProfile: SpeciesProfile; animals: Animal[]; breedings: BreedingRecord[]; careLogs: CareLog[]; unit: WeightUnit; onOpenBreedingOutcome?: (record: BreedingRecord) => void }): React.ReactElement`.
- Remove those five setters from the lab's `useSpeciesReset` callback (lines 420-425) and add an identical `useSpeciesReset(speciesProfile.name, ...)` inside the child. Child imports `evaluateLitterSurvivalAndMilestones`, `ParentSurvivalPerformanceSummary`, `chartXAt`, `formatWeight`, `getSpeciesParentLabels`, `SurvivalParentPerformancePanel`, `useSpreadChartHits`, `nearestChartHit`, `RotateCcw`, `X`.
- Lab keeps tab state and tab buttons; renders the child under `{activeTab === 'survival' && (...)}`. Module edge: same layer.
- Check: `npx tsc --noEmit`; both focused tests; `npm run verify:gates`.
**Byte estimate:** +2 to +4 KiB source. No new layer edge.

---

### 3. `HerdScreen` — stays

**File:** `src/components/HerdScreen.tsx` (1,911 lines). **Body:** lines 197-1910 (1,714 lines).
**Callers:** production — `src/components/routes/herd.tsx:16-18` (lazy import) and `:34` (render); props built by `buildHerdScreenProps` in `src/components/herdScreenStoreProps.ts`. 13 test files.
**Section map:** props/store bind 184-209; filters/state 210-322; effects 324-362; add/sample state 364-409; print-preview state 411-477; photo hydration effects 479-703; care-log draft state 704-720; derived selectors 723-953; active animal/logs 955-1057; care-log handlers 1059-1223; four preview openers 1225-1334; JSX 1336-1910 (`AnimalProfileView` 1340-1431, list branch 1432-1830, `HerdOverlays` 1832-1908).

**Verdict:** stays. The function is already a composition shell: `herdSelectors.ts`, `useHerdFilterState.ts`, `AnimalProfileView`, `HerdListCard`, `HerdBulkActionBar`, `HerdCarrierFilter`, `HerdOverlays`, `HerdLegLightbox`, `HerdBatchPrintPreview` and `HerdModalSuspenseBoundary` were extracted earlier. What remains is one honest sequence: state → derived selectors → handlers → one JSX tree. Any further cut (print-preview hook, care-log-form hook, toolbar component) moves 30-50 fields across a file edge and widens the prop contract more than it removes lines. The new module would stay in the same `HerdScreen` chunk. The toolbar also holds two strings pinned by `humanAttentionRegister.ts` anchors (`Search ${speciesProfile.name} by name`, `No breed (${noBreedCount})`), so moving it forces register edits for no reader gain.
**Plan:** none. **Byte change:** 0 B.
**Only if the owner overrules:** extract `src/components/herd/useHerdPrintPreview.ts` and move lines 411-477, 479-703 and 1225-1334; its input interface takes the 14 values listed above (`allAnimals`, `animals`, `careLogs`, `checkedIds`, `filteredAnimals`, `isConstrainedDevice`, `primaryPhotoByAnimalId`, `settings`, `shows`, `snapshot`, `speciesProfile`, `speciesProfiles`, `store`, `woolHarvests`), and it returns the state/setters plus the four openers. Source ≈ +7 KB; chunk ≈ +0.5 to +0.9 KB. Order: create the hook first, then replace the three ranges with one call at line 411, then `npx tsc --noEmit` and the four print/herd tests.

---

### 4. `App` — stays (boot-entry locked)

**File:** `src/App.tsx` (1,638 lines, 69,358 B). **Body:** lines 126-1637 (1,512 lines).
**Callers:** production — `src/main.tsx:4` (import) and `:81` (`<App />`). Render tests: 4 files (`moduleGating.render.test.tsx` 12 renders, `firstRunDeepLinks.render.test.tsx` 5, `offlineBanner.render.test.tsx` 1, `offlineHelperSentence.render.test.tsx` 1). Source-text tests pin `src/App.tsx`: `clockWarningWords.test.ts`, `offlineNoticeWords.test.ts`, `desktopTargetSizes.test.ts`, `modularLayerArchitecture.test.ts`, `bootEntryLock.test.ts`.
**Section map:** hooks 126-144; shell state 145-188; vet-docs effect 190-221; derived values 222-249; back-handler effects 252-308; browser modal history 310-418; boot mark/dialog count/shortcut toast/hidden-route redirect 420-460; global keydown shortcuts 463-569; loading return 571-582; missing-snapshot return 585-632; route gate/context 634-700; nav/footer/shell deps 702-765; header JSX 767-888; main route area + 12 status banners 891-1563; desktop footer 1565-1602; `AppShellModals`/toast/`AsyncErrorToastHost`/`MobileBottomNav` 1604-1633.

**Verdict:** stays. The function is one honest sequence: bridge/store setup → shell state → history/shortcut effects → two early returns → route gate/context → chrome + banners + route mount → modals. Most lines are independent status-banner JSX, not tangled control flow. `src/App.tsx` is SHA-256 locked in `BOOT_ENTRY_LOCK_CHECKSUMS` (`src/domain/bootEntryLocks.ts:24`), enforced by `modularLayerArchitecture.test.ts:192`; `prompts/master_system_prompt.md` and `docs/agent/rules/ARCHITECTURE_PASS.md` say boot files are report-only. The boot budget also has only about 1 KiB of spare room, so a structural move needs a fresh measurement.
**Plan:** none without explicit owner sanction. **Byte change:** 0 B.
**Only if the owner sanctions a boot edit:** move the 12-banner stack (lines 964-1519) into `src/components/AppStatusBanners.tsx` as `export function AppStatusBanners(props: AppStatusBannersProps)` with all store/route/PWA/connectivity/device/vet-docs values and callbacks passed as props (no storage imports in the component; `audit-layers.ts` forbids component→storage). Copy the `APP_TERRACOTTA_*`/`APP_ALERT_*`/`APP_LINK_BUTTON`/`APP_MUTED_NOTE`/`APP_SMALL_MUTED`/`APP_FLEX_ACTION_ROW` constants with it; keep `APP_CENTER_SHELL` and `APP_FOOTER_LINK` in `App.tsx`. Update `clockWarningWords.test.ts` and `offlineNoticeWords.test.ts` to read the new file where the moved ternaries live (the header-pill ternaries stay in App). Run `npm run relock:boot -- --write` to update the checksum and `EXTRACTION_INVENTORY.md §0.2`, then `npx tsc --noEmit`, `npm run verify:gates`, `npm run build`, `npm run verify:budget`, and the App render/source tests. Module edge: `src/App.tsx` → `src/components/AppStatusBanners.tsx` (same direction App already uses for `ShellModals`). App shrinks by about 28-30 KB; the new file is about 29-31 KB; boot closure is roughly unchanged and must be re-measured.

---

### 5. `useWorkspaceStore` — stays

**File:** `src/hooks/useWorkspaceStore.ts` (1,642 lines, 57,627 B). **Body:** lines 180-1638 (1,459 lines).
**Callers:** production — `src/App.tsx:131` calls it; `src/hooks/workspaceStore/storeFacades.ts:23-31` imports the `WorkspaceStore` type and exports 9 facades to 40 production files; 13 production files name the type. 50 test files cover it, including `storeContract.test.ts` (212 returned keys frozen in `storeContract.keys.json`), `storeSliceBoundary.test.ts` (every `useEffect`/`useMemo`/`useCallback` body ≤ 80 lines; `sliceCorePorts`, `enqueueStoreMutation`, `recordOutboxOps`, `reportPersistenceFailure` must stay inline; at least 20 `...sliceCorePorts,` spreads), `storeReplayGate.test.ts`, `slicePorts.test.ts`.
**Section map:** shell state/refs 181-334; persistence primitives 337-472; `useStorageStatus` 474-493; shell effects/route history/startup 495-700; species selection 709-760; backup exports/restore ports 763-806; lookup/reload/slice ports/idle 808-896; slice wiring 898-1340 (35 hooks); diagnostics/notice helpers 1342-1417; frozen 212-key return literal 1419-1638.

**Verdict:** stays. This is the closed end of a 40-slice split; the workspaceStore README declares the boundary closed and the file moved 1,790 → 1,726 → 1,459 body lines. What remains is state declarations, five persistence callbacks, three shell route effects, 33 wiring calls and the frozen return literal. Every hook body is already ≤ 80 lines, and the boundary/contract tests enforce this shape. Extracting wiring groups would move port ownership and hook order out of the one place that shows dependency order. Moving route history would break the "state stays in the store" rule or thread six refs/setters for about 150 cohesive lines, risking the replay-gate ordering tests.
**Plan:** none. **Byte change:** 0 B.
**Only if overruled:** create `src/hooks/workspaceStore/useWorkspaceRouteHistory.ts` exporting `useWorkspaceRouteHistory(deps: WorkspaceRouteHistoryDeps)` returning `{ stepBack }`; move lines 516-668 unchanged, replace with one call at line 516, add the import, update `src/hooks/workspaceStore/README.md` "What stays" group 1 and `src/hooks/README.md`. Net ≈ +0.8 KB tree-wide. Check `npx tsc --noEmit` and the four store tests. Do not touch `src/domain/sampleData.ts`.

---

### 6. `BenchScreen` — stays

**File:** `src/components/BenchScreen.tsx` (1,476 lines). **Body:** lines 130-1476 (1,347 lines).
**Callers:** production — `src/components/routes/bench.tsx:15-17` (lazy import) and `:23-41` (render). 5 test files (`benchScreenFlows.render`, `cagesHiddenModule.render`, `componentsScreenResiduals`, `crossbreedHidden.render`, `reportsJournalBench.render`). `humanAttentionRegister.ts:1933` names the file in a prose note only.
**In-file helpers:** `FOCUS_MODES` 102-108, `benchAvatarCode` 113-119, `BenchScreenProps` 87-100. Child `BenchQuickAddModal` already lives in `src/components/bench/`.
**Section map:** props/hooks/queue filter 131-183; species reset + queue memos 184-303; draft-reset effects 305-335; draft checks 337-398; index select/skip/step 400-425; `commitBenchEntry` 427-503; visibility flags 505-513; JSX 516-1476 (header/filters/progress 517-782, empty state 784-826, active entry card 827-1334, queue list 1336-1455, `BenchQuickAddModal` 1456-1475).

**Verdict:** stays. One honest sequence: the header filters feed the queue, the active row feeds both the entry form and the queue highlight, and one commit handler drives both. The state is shared across all three bands. Extracting the JSX panels would pass 25-35 props each and only shift lines; the only pure helper is already out.
**Plan:** none. **Byte change:** 0 B.

---

### 7. `HomeSpeciesScreen` — split helps

**File:** `src/components/HomeSpeciesScreen.tsx` (1,457 lines). **Body:** lines 138-1457 (1,320 lines).
**Callers:** production — `src/components/routes/home.tsx:28-30` (lazy import) and `:45` (render). 6 test files (`componentsBindingResiduals.test.tsx`, `desktopTargetSizes.test.ts`, `homeBannerCalm.render.test.tsx`, `homeSpeciesScreenFlows.render.test.tsx`, `photoHomeMigration.render.test.tsx`, `alertDismissalRefusal.test.tsx`). `humanAttentionRegister.ts` anchors: line 1029 `!task.linkedBreedingId`, line 1502 `View Breeding Record`, line 1517 `Do Tasks` (paths point at `src/components/HomeSpeciesScreen.tsx`; update paths where the string moves).
**In-file helpers/constants:** `AGENDA_EXPORT_BUTTON_CLASS` 68-69, `HOME_SUMMARY_CELL_CLASS` 71-72, `HomeSpeciesScreenProps` 74-107.
**Section map:** props/guard/state 109-156; `submitFarmName` 157-170; backup wiring 171-194; ids/flags/sample counts 195-208; ignored tasks + active tasks 209-215; summary record memos 217-269; module flags 270-273; record total 274-283; withdrawal map/dismissed keys 284-298; `speciesAlertRows` 299-376; agenda logic 377-410; `handleDropOnCard` 412-431; exportable/filename 431-434; `summaryItems` 437-495; JSX 497-1455 (title 499-519, intro + summary strip 521-616, Week Ahead agenda 618-803, empty-herd CTA 805-833, notices 835-919, onboarding farm-name prompt 921-968, species section 970-1453 with card article 1013-1426 and CTA row 1431-1452).

**Verdict:** split helps. The 414-line species card is a pure presentational block repeated per species from one row object. The Week Ahead agenda (~220 lines with three own state fields) and summary strip (~160 lines with `summaryPicker` state) stand alone. No behaviour change.

**Step 1 — new file `src/components/home/HomeSpeciesCard.tsx`.**
- Export `HomeSpeciesAlertRow` (the mapped row shape with `sp`, `dueAlert`, `dueTasks`, `dueTaskIds`, `showDueTaskAlert`, `arrivingAlert`, `attentionAlert`, `withdrawalAlert`, `memoAlert`, `cagesOccupancy`) and `export function HomeSpeciesCard(props: HomeSpeciesCardProps): React.ReactElement`.
- Move the `<article>` lines 1013-1426 plus the local consts at 1003-1012. Compute `isFirst = index === 0`, `isLast = index === totalSpecies - 1`, `damWord`, `isDragTarget` inside.
- Props: `{ row: HomeSpeciesAlertRow; index: number; totalSpecies: number; sampleCount: number; draggedSpeciesId: string | null; dragOverSpeciesId: string | null; onDragStartCard: () => void; onDragOverCard: () => void; onDragLeaveCard: () => void; onDropCard: () => void; onDragEndCard: () => void; dashboardEnabled: boolean; breedingEnabled: boolean; herdEnabled: boolean; snapshot: WorkspaceSnapshot; onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies']; onMoveSpeciesCard: HomeSpeciesScreenProps['onMoveSpeciesCard']; onClearTaskAlertGroup: HomeSpeciesScreenProps['onClearTaskAlertGroup']; onIgnoreTaskAlerts: HomeSpeciesScreenProps['onIgnoreTaskAlerts']; onOpenWithdrawalHerd?: HomeSpeciesScreenProps['onOpenWithdrawalHerd']; onDismissWithdrawalAlert?: HomeSpeciesScreenProps['onDismissWithdrawalAlert']; onDismissMemoAlert?: HomeSpeciesScreenProps['onDismissMemoAlert'] }`.
- Move the imports it needs (`React`, icons `AlertCircle`, `AlertTriangle`, `ArrowDown`, `ArrowRight`, `ArrowUp`, `ArrowUpToLine`, `Baby`, `GripVertical`, `ShieldAlert`, `StickyNote`, `X`, `isAppRouteEnabled`, `formatReadableDate`, `formatSystemTaskTitle`, `linkedAnimalStatusLabel`, `pluralizeSpeciesLabel`).
- In the parent keep `speciesAlertRows.map((row, index) => <HomeSpeciesCard key={row.sp.id} ... />)`. Update `humanAttentionRegister.ts:1502` and `:1517` paths to `src/components/home/HomeSpeciesCard.tsx`; the `contains` strings stay.
- Module edge: `components/HomeSpeciesScreen.tsx` → `components/home/HomeSpeciesCard.tsx` (same layer).
- Check: `npx tsc --noEmit`; `homeSpeciesScreenFlows.render.test.tsx`.

**Step 2 — new file `src/components/home/HomeWeekAheadAgenda.tsx`.**
- Move state 145-147, `agendaTasks` 377-383, `agenda` 385-410, `exportableTasks`/`exportableCount`/`agendaFilenameHint` 431-434, and JSX 618-803 (186 lines).
- Signature: `export function HomeWeekAheadAgenda({ snapshot, store, tasksEnabled, breedingEnabled, dashboardEnabled, onOpenSpecies, onToggleTaskCompleted, onExportTasksToCalendar }: HomeWeekAheadAgendaProps): React.ReactElement`, with prop types taken from `HomeSpeciesScreenProps`, `WorkspaceSnapshot`, `WorkspaceStore`.
- Move `buildMultiSpeciesAgenda` import and icons `CalendarDays`, `ChevronDown`, `ChevronUp`, `Download`, `Baby` if no longer used in the parent. Parent keeps the `{tasksEnabled && snapshot.speciesProfiles.length > 0 && (...)}` guard (or the component keeps it).
- Update `humanAttentionRegister.ts:1029` path (`!task.linkedBreedingId`) to `src/components/home/HomeWeekAheadAgenda.tsx`.
- Module edge: same layer.
- Check: `npx tsc --noEmit`.

**Step 3 — new file `src/components/home/HomeSummaryStrip.tsx`.**
- Move `summaryPicker` state 153, summary memos 217-269 (keep `activeTasks = snapshot.tasks` at 217 in the parent because `speciesAlertRows` uses it; the child reads `snapshot.tasks` directly), `summaryItems` 437-495, JSX 550-615, and `HOME_SUMMARY_CELL_CLASS`.
- Props: `{ snapshot: WorkspaceSnapshot; breedingEnabled: boolean; tasksEnabled: boolean; showSummaryGrid: boolean; onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies']; onOpenSettings?: HomeSpeciesScreenProps['onOpenSettings']; onHideSummaryGrid: HomeSpeciesScreenProps['onHideSummaryGrid']; onFocusSpeciesHeading: () => void }`.
- Parent keeps `speciesHeadingRef` and passes `() => speciesHeadingRef.current?.focus()`.
- Module edge: same layer.
- Check: `npx tsc --noEmit`; all six focused tests; check `desktopTargetSizes.test.ts` file/line expectations; `npm run verify:gates`.
**Byte estimate:** +1.5 to +3 KiB source. No new layer edge.

---

### 8. `SpeciesEditorModal` — split helps

**File:** `src/components/SpeciesEditorModal.tsx` (1,423 lines). **Body:** lines 128-1423 (1,296 lines).
**Callers:** production — `src/components/SettingsAndSyncScreen.tsx:25` (import) and `:321` (render); `src/components/herd/HerdOverlays.tsx:57` (lazy import) and `:342` (render); `src/components/SpeciesDashboardOverlays.tsx:16` (import) and `:471` (render). 2 test files (`herdOverlays.render`, `speciesEditorModal.deep.render`). `humanAttentionRegister.ts:1978` mentions lines in a prose note only.
**In-file helpers/constants:** `FIELD_LABEL_CLASS` 48, `INPUT_BASE_CLASS` 49, `INPUT_CODE_CLASS` 50, `SMALL_INPUT_CODE_CLASS` 51, `FIELD_LABEL_SM_CLASS` 52, `LIST_GROUP_CLASS` 53, `milestoneRemoveLabel` 63-69, `SpeciesEditorModalProps` 71-99, `DEFAULT_CUSTOM_MILESTONES` 101-114.
**Section map:** hooks/derived 129-143; form state 145-233; `clearBreedOverrideDraft`/`resetToCustomBlank` 235-263; `applyPreset` 265-289; `handleAddMilestone` 291-305; `loadBreedOverrideIntoDraft` 307-324; override guard/save 326-390; `breedSuggestions` 392-395; `submitSpeciesEditor` 397-473; JSX 475-1423 (title 476-503, preset picker 505-560, error 562-569, name/birth 571-608, calendar code 612-637, schedule numbers 639-711, terms/breeds/prefix/unit 713-841, ear-number fieldset 843-914, stillborn fieldset 916-936, milestones 938-1081, breed overrides 1083-1326, delete confirm 1328-1375, footer 1377-1416).

**Verdict:** split helps. Two sections own closed state hunks: milestone rule draft + `handleAddMilestone` (216-221, 291-305, JSX 938-1081) and the breed-override draft/validation block (223-243, 307-395, JSX 1083-1326). Moving them removes about 440 lines and two state clusters. The remaining form is one field sequence and stays.

**Step 1 — new file `src/components/speciesEditor/SpeciesMilestonesSection.tsx`.**
- Move lines 216-221 (rule draft state) and 291-305 (`handleAddMilestone`), and JSX lines 938-1081.
- Signature: `export function SpeciesMilestonesSection({ baseId, milestones, setMilestones, birthEventLabel }: { baseId: string; milestones: SpeciesMilestoneTemplate[]; setMilestones: React.Dispatch<React.SetStateAction<SpeciesMilestoneTemplate[]>>; birthEventLabel: string }): React.ReactElement`.
- Return the moved `<div>`. Move `describeMilestoneOffset`, `TASK_CATEGORIES`, `TASK_PRIORITIES`, `MilestoneRelativeTo`, `TaskCategory`, `TaskPriority`, `Trash2`, `Plus` imports there.
- In the modal replace the section with `<SpeciesMilestonesSection ... />`, delete the moved state/handler and unused imports. Parent keeps `milestones`/`setMilestones` (183-187) for `applyPreset`, `resetToCustomBlank`, `submitSpeciesEditor`.
- Module edge: `components/SpeciesEditorModal.tsx` → `components/speciesEditor/SpeciesMilestonesSection.tsx` (same layer).
- Check: `npx tsc --noEmit`; `speciesEditorModal.deep.render`, `herdOverlays.render`.

**Step 2 — new file `src/components/speciesEditor/SpeciesBreedOverridesSection.tsx`.**
- Move state/handlers 223-243 and 307-390, `breedSuggestions` 392-395, and JSX lines 1083-1326.
- Signature: `export function SpeciesBreedOverridesSection({ baseId, milestones, birthEventLabel, breedOverrides, setBreedOverrides, defaultGestationDays, defaultWeanDays, defaultRebreedDays, defaultMaturityDays, breedSuggestions }: { baseId: string; milestones: SpeciesMilestoneTemplate[]; birthEventLabel: string; breedOverrides: BreedScheduleOverride[]; setBreedOverrides: React.Dispatch<React.SetStateAction<BreedScheduleOverride[]>>; defaultGestationDays: string; defaultWeanDays: string; defaultRebreedDays: string; defaultMaturityDays: string; breedSuggestions: string[] }): React.ReactElement`.
- Replace JSX 1083-1326 with the component; delete moved code and unused imports; keep `breedOverrides`/`setBreedOverrides` in the parent for `applyPreset`, `resetToCustomBlank`, `submitSpeciesEditor`.
- `clearBreedOverrideDraft` moves to the new component. Add `const [overrideResetNonce, setOverrideResetNonce] = useState(0)` in the parent, bump it in `applyPreset` (265-289) and `resetToCustomBlank` (245-263), and pass `key={overrideResetNonce}` to the child so its draft resets on preset change.
- Module edge: same layer.
- Check: `npx tsc --noEmit`; same two tests; `npm run verify:gates`.
**Optional later:** the delete-confirm + footer block (1328-1416) is pure JSX with ~8 props and can move only if the file is still hard to scan.
**Byte estimate:** +1.5 KB source across the two steps.
