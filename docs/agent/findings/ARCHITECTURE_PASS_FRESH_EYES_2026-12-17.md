SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Architecture pass fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/ARCHITECTURE_PASS.md`](../rules/ARCHITECTURE_PASS.md)
on fresh `origin/main` `06556129` (`0655612907d67de96fc52a60d61fd828cc0685e1`). All 456 lines were
read in one pass; no part was skipped. The page has a standing routine (Part 1, from
`ARCHITECTURE_PASS_TEMPLATE.md`) and a dated pass 1 record (Part 2, from `ARCHITECTURE_PASS_1.md`,
measured on 2026-12-12). Each path, file name, command, gate, count, state, row, quote and pointer
was checked against the current tree. The archived source pages in `AskKim/buffy` were fetched from
GitHub raw to check the "kept verbatim" claim. The source page was not edited during the read; docs
only. No code or copy changed. The later fix status is recorded below.

**Result: 21 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 33-35 | "Both bodies are kept verbatim below. Only their heading levels are demoted two levels... no sentence, number, `file:line` reference, command, check or date was summarised away." | Part 2 matches `archive/agent/ARCHITECTURE_PASS_1.md` after the two-level heading demotion. Part 1 does not: 10 link destinations were rewritten when the template moved into this page (for example `./FULL_SWEEP_RUNBOOK.md` in the page vs `../../agent/rules/FULL_SWEEP_RUNBOOK.md` in the template; `../findings/SITE_FIELD_GUIDE.md` vs `../../agent/findings/SITE_FIELD_GUIDE.md`; `SWEEP_RULED_OUT_AND_PHASES.md` vs `./SWEEP_ALREADY_RULED_OUT.md`), and the trailing blank line differs. | "Both bodies are kept verbatim below, except that heading levels are demoted two levels and Part 1's link destinations are rewritten to resolve from this page's folder; no sentence, number, `file:line` reference, command, check or date was summarised away." |
| 74-76, 111-113, 145, 147 | Inline paths and page names: `../../ARCHITECTURE.md`, `../knowledge/05-engine-features-app.md`, `SWEEP_ALREADY_RULED_OUT.md`, `../decisions/decisions.json`, `../../ROADMAP.md`, `platforms/freebuff.md`, `COVERAGE_DARK_LINES.md`, `LANDING_WINDOW.md`, `../plans/suggestions-backlog.md`. | These paths do not exist as written from `docs/agent/rules/`: `docs/ARCHITECTURE.md`, `docs/agent/knowledge`, `docs/agent/rules/SWEEP_ALREADY_RULED_OUT.md`, `docs/agent/decisions`, `docs/ROADMAP.md`, `docs/agent/rules/COVERAGE_DARK_LINES.md`, `docs/agent/rules/LANDING_WINDOW.md` and `docs/agent/plans` are absent. The real files exist at the link targets: root `ARCHITECTURE.md` (`../../../ARCHITECTURE.md`), `docs/knowledge/05-engine-features-app.md` (`../../knowledge/...`), `SWEEP_RULED_OUT_AND_PHASES.md`, `docs/decisions/decisions.json` (`../../decisions/...`), root `ROADMAP.md` (`../../../ROADMAP.md`), `../platforms/freebuff.md`, `COVERAGE.md`, `LANDING.md` and `docs/plans/suggestions-backlog.md` (`../../plans/...`). | Update each inline path or name to the real one: `../../../ARCHITECTURE.md`, `../../knowledge/05-engine-features-app.md`, `SWEEP_RULED_OUT_AND_PHASES.md`, `../../decisions/decisions.json`, `../../../ROADMAP.md`, `../platforms/freebuff.md`, `COVERAGE.md`, `LANDING.md`, `../../plans/suggestions-backlog.md`. |
| 88 | "Composition root — `src/app/`: the route table, `moduleHiderIds.ts`, ports and store wiring." | `src/app/` has no route table: its files include `moduleHiderIds.ts`, `routeHeadMetadata.ts`, `ports`, wiring and stores, but the route table is `src/components/routes/index.tsx` (`ROUTES`:74, `ROUTE_VIEWS`:105, `ROUTE_LABELS`:136) with `WorkspaceRoute` and `ROUTE_TITLES` in `src/hooks/workspaceStore/workspaceRoutes.ts:16,62`. | "**Composition root** — `src/app/` (`moduleHiderIds.ts`, ports and store wiring) with the route table in `src/hooks/workspaceStore/workspaceRoutes.ts` and `src/components/routes/index.tsx`." |
| 185-188 | "Counts are file counts outside `__tests__/`. Size context: `src/domain` 318 files / 110,165 lines, `src/components` 445 / 151,351, `src/hooks` 167 / 46,430, `src/storage` 129 / 46,810, `src/engine` 65 / 21,171, `src/features` 29 / 3,275, `src/app` 72 / 9,128, `src/native` 6 / 3,094." | On 2026-12-17, outside `__tests__/` the counts are `src/domain` 177 files / 76,009 lines, `src/components` 308 / 106,811, `src/hooks` 71 / 18,906, `src/storage` 49 / 22,539, `src/engine` 45 / 12,861, `src/features` 23 / 2,708, `src/app` 64 / 7,378, `src/native` 5 / 1,455. Whole-directory counts (which include tests) are 422 / 133,179, 542 / 182,123, 184 / 52,402, 167 / 58,114, 72 / 22,489, 29 / 3,452, 105 / 14,171 and 6 / 3,290; the page's 29 features and 6 native files match whole-directory totals, not outside-tests totals. All eight numbers are stale either way. | "Counts are file counts outside `__tests__/`; measured on 2026-12-17: `src/domain` 177 files / 76,009 lines, `src/components` 308 / 106,811, `src/hooks` 71 / 18,906, `src/storage` 49 / 22,539, `src/engine` 45 / 12,861, `src/features` 23 / 2,708, `src/app` 64 / 7,378, `src/native` 5 / 1,455 (or mark the figures as the 2026-12-12 tip)." |
| 190-191 | "Ruled out before writing: `SWEEP_ALREADY_RULED_OUT.md` names no entry for any finding below, and the decision row at `docs/decisions/decisions.json` line 81 ("only `@app` wires layers") is the rule these findings measure the tree against..." | `SWEEP_ALREADY_RULED_OUT.md` does not exist; the file is `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`, and it now has IMP-588 at line 150 and IMP-591 at line 151, which findings 1 and 8 meet. `docs/decisions/decisions.json:81` is `"id": "2026-12-04-three-layer-engine-feature-domain-boundary"`; the decision text "only `@app` wires layers" is line 83. | "Ruled out before writing: `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` (it now names IMP-588 and IMP-591, which findings 1 and 8 meet), and the decision row at `docs/decisions/decisions.json` line 83 ("only `@app` wires layers") is the rule these findings measure the tree against..." |
| 201, 394, 399, 405 | Finding 1's list cites `src/hooks/workspaceStore/useSettingsSyncBindings.tsx:346`; the seams table says five screens and hooks "re-apply the open-chore filter themselves (finding 1)"; the component-rules list says `SpeciesDashboardScreen.tsx:490` holds "the open-chore count" and `useSettingsSyncBindings.tsx:346` has "its own open-dated-task rule". | The hook moved to `src/components/settings-sync/useSettingsSyncBindings.tsx`, where line 370 calls `selectOpenTasks(snapshot.tasks, { requireRealDueDate: true })`; the old path is absent (14 files reference the new path). `SpeciesDashboardScreen.tsx:430` calls `countOpenTasks(tasks)`; line 490 no longer holds the count. The fixed block at 216-246 says all eleven sites call the shared helpers, and `openTaskRule.test.ts` passes (7 tests) and scans the source tree, so both the seam row and the component-rules entries describe the pre-fix state. | Update the moved path and line in Finding 1; change the scheduling seam row to "**No** — every site calls the shared open-task rule in `src/domain/models/helpers.ts:1571-1596`, proved by `openTaskRule.test.ts`"; remove the two open-chore entries from the component-rules list (or mark them as the pre-fix copies). |
| 236-243, 252-268 | Finding 2's file:line citations: `helpers.ts` `parseWeightInputToGrams:678`, `formatWeight:624`, `formatWeightArbaLbsOzDot:649`, `formatWeightInputValue:542`; `helpers.ts:688`; `pedigreeOcrParser.ts:329`/`:340`; `growthAnalytics.ts:1025`/`:1036`/`:1046`; `archiveAndCsvUtils.ts:681`/`:710`; fixed-block lines `:329`/`:340`, `:1036`/`:1046`, `:681`/`:709`/`:710`. | Current lines are `formatWeightInputValue:620`, `formatWeight:702`, `formatWeightArbaLbsOzDot:727`, `parseWeightInputToGrams:756`; `pedigreeOcrParser.ts:330` and `:341` now call `gramsFromPoundsOunces`; no conversion constant remains in `helpers.ts` (the 688 copy is gone); `growthAnalytics.ts` conversions sit at 1024-1028 and 1046-1047; `reportHelpers.ts:86` still matches; `archiveAndCsvUtils.ts:28` imports from `../primitives/weightUnits` rather than holding a constant at 681/710. The fixed rule and the `weightUnitSingleSource.test.ts` (6 tests passing) match the page's substance. | Re-anchor the file:line references to the current lines (or mark them as measured on 2026-12-12): `helpers.ts:620,702,727,756`, `pedigreeOcrParser.ts:330,341`, `growthAnalytics.ts:1024-1028,1046-1047`, `archiveAndCsvUtils.ts:28`. |
| 277-285 | Finding 3 says a new route touches `moduleHiderIds.ts:122` (`MODULE_STATUS`), `:77` (`CONTENT_MODULE_IDS`), `:362` (`MODULE_OWNERS`); `src/components/routes/` has "28 there today"; `scripts/reflow-app-routes.ts:74` is the route list "when no link may". | Current lines are `CONTENT_MODULE_IDS:82`, `MODULE_STATUS:140`, `MODULE_OWNERS:510` (also `HIDDEN_MODULE_IDS:214`); `src/components/routes/` has 29 files; `scripts/reflow-app-routes.ts:74` is a comment and the screen list is `APP_ROUTE_PLANS:110`. `workspaceRoutes.ts:16,62`, `routes/index.tsx:74,105,136`, `deepLinkRoutes.ts:16`, `moduleCrosstalk.ts:45` and `moduleSharedCode.ts:49` still match. | Update the line references and counts: `CONTENT_MODULE_IDS:82`, `MODULE_STATUS:140`, `MODULE_OWNERS:510`, "29 files" in `src/components/routes/`, and `APP_ROUTE_PLANS:110` in `reflow-app-routes.ts` (or mark as 2026-12-12). |
| 294-300, 411-425 | Finding 4 and the extraction list cite `src/components/routes/types.ts:23`; `storageProtection.ts` clock-skew helpers at `:644`, `:649`, `:656`; `pwaUpdateManager.ts` `getPwaUpdateState` at `:118`; `breederShowcase.ts:694`–`:701` for `document.getElementById`. | `types.ts` type import is at line 22; `getPwaUpdateState` is at `pwaUpdateManager.ts:131`; `storageProtection.ts` has `computeConnectivityReason:645`, `getRecordedClockSkewMs:657`, `getAdjustedNowMs:662` and `getAdjustedNowIsoUtc:669` (the clock-skew helpers moved off 644/649/656); `breederShowcase.ts` starts the HTML `<script>` at 700 and its `document.getElementById` lines at 702-708. The three React top-level imports (`deviceCapabilityDetector.ts:16`, `storageProtection.ts:11`, `pwaUpdateManager.ts:15`), five top-level `use*` hooks, pure functions (`:102`, `:329`), `deviceCapabilityDetector.ts:384`, `developmentScreenStoreProps.ts:28`, `backupVault.ts:19-21` and the type-only feature imports otherwise match. | Re-anchor these line references: `types.ts:22`, `pwaUpdateManager.ts:131`, `storageProtection.ts:657-669`, `breederShowcase.ts:700-708` (or mark as 2026-12-12). |
| 308-315 | Finding 5 cites `SpeciesEditorModal.tsx:148`, `:151`, `:154` for 114/56/45-day defaults; `SPECIES_SEED_SPECS` at `src/domain/sampleData.ts:115`; `ImportReviewSection.tsx:210`, `:231`, `:252` for the `Math.max(1, Number(input) || 1)` clamps. | The defaults are now at `SpeciesEditorModal.tsx:146` (114), `:149` (56), `:152` (45); `SPECIES_SEED_SPECS` is at `sampleData.ts:118`; the clamps are at `ImportReviewSection.tsx:207`, `:228`, `:249`. The behaviour is unchanged. | Update the line refs to `SpeciesEditorModal.tsx:146,149,152`, `sampleData.ts:118`, `ImportReviewSection.tsx:207,228,249` (or mark as 2026-12-12). The component-rules list at lines 400-401 repeats the same old lines and needs the same update. |
| 324-329 | Finding 6 says `isAppRouteEnabled(` is called from **50** files outside tests and the literals `'feed'`, `'genetics'`, `'judge'` appear in **30** files; it cites `moduleHiderIds.ts:122` (`MODULE_STATUS`), `:170` (`HIDDEN_MODULE_IDS`), `:362` (`MODULE_OWNERS`). | Current counts are **62** files for `isAppRouteEnabled(` outside tests and **45** files for the three literals outside tests. `moduleHiderIds.ts` has `MODULE_STATUS:140`, `HIDDEN_MODULE_IDS:214`, `MODULE_OWNERS:510`; `MODULE_OWNERS` still has the same five entries (`prompts`, `suggestions`, `hider-helper`, `workflows`, `growth`). `moduleCrosstalk.ts:45` still matches. | "**Fifty files**" becomes "**62** files"; "**thirty**" becomes "**45**"; update the line refs to `:140`, `:214`, `:510` (or mark as 2026-12-12). |
| 338-341 | Finding 7 cites `csvExport.ts:62`–`:64` for name-first `Name (Tattoo)` and `showDocuments.ts:110` (`(a.tattoo || a.name)`) plus `:158` (`tattoo || 'UNMARKED'`). | The behaviour still holds, but the lines moved: `csvExport.ts:64-67` builds `Name (Tattoo)` and falls back to name or tattoo; `showDocuments.ts:114` sorts by `(a.tattoo || a.name)` and line 164 prints `animal.tattoo || 'UNMARKED'` without the name. | Update to `csvExport.ts:64-67`, `showDocuments.ts:114` and `:164` (or mark as 2026-12-12). |
| 348-352 | Finding 8 cites the canonical `addDaysIso` at `helpers.ts:177`, the private copy at `calendarImportSample.ts:61`, and says "Two test files carry a third and fourth." | The two definitions are now `helpers.ts:195` and `calendarImportSample.ts:85`. No test file defines `addDaysIso`: tests import the helper from `../models` or `../../domain/models` (for example `addDaysIsoNonFiniteOffset.test.ts:11`). The two-copy finding and the IMP-588 guard still hold. | Update to `helpers.ts:195` and `calendarImportSample.ts:85`; remove or correct the sentence "Two test files carry a third and fourth" (tests now import the canonical helper). |
| 358-365 | Finding 9 cites `toFixed(2)` at `AnimalProfileView.tsx:747`, `PedigreeControlsPanel.tsx:171`, `GeneticsBreakdownSection.tsx:63`, `PairingComparisonMatrix.tsx:711`, `AnimalEditorSections.tsx:962`, and `toFixed(1)` at `HerdListCard.tsx:377`. | Still six components at two precisions, but four lines moved: `AnimalProfileView.tsx:801`, `PedigreeControlsPanel.tsx:164`, `AnimalEditorSections.tsx:1002`, `HerdListCard.tsx:393`; `GeneticsBreakdownSection.tsx:63` and `PairingComparisonMatrix.tsx:711` still match. | Update the four moved line refs (or mark as 2026-12-12). |
| 372-383 | Finding 10 says `sampleData.ts` is a 1,602-line file, cites `SPECIES_SEED_SPECS:115`, and cites `isSampleTestingId` at `helpers.ts:965` and `countSpeciesTestingRecords` at `:973`, used by `onboarding.ts:69`. | `sampleData.ts` is 1,604 lines (`wc -l`); `SPECIES_SEED_SPECS` is at line 118; `isSampleTestingId` is at `helpers.ts:1140` and `countSpeciesTestingRecords` at `:1191`; `onboarding.ts` imports `countSpeciesTestingRecords` at line 31 and uses it at 78, 81 and 222 (line 69 is not a use). The three-file sample split and single-definition claims still hold. | Update to "1,604-line", `SPECIES_SEED_SPECS:118`, `helpers.ts:1140` and `:1191`, and `onboarding.ts:78,81,222` (or mark as 2026-12-12). |
| 390-391 | Seams table Storage row: "`src/storage/` (129 files)" and "80 files under `src/hooks/` import it, and 2 components import it type-only (`types.ts:23`, `developmentScreenStoreProps.ts:28`)"; Domain row: "`src/domain/` (318 files)" and "nothing in `src/domain` imports a component or a hook except one test (`syncConflictExpiry.test.ts:7`)". | Outside `__tests__/`, `src/storage` has 49 files (167 whole-directory) and 39 hooks import storage (84 whole-directory); `types.ts:23` should be `:22` (`developmentScreenStoreProps.ts:28` matches). `src/domain` has 177 files outside `__tests__/` (422 whole-directory); seven domain test files import components or hooks: `breedSpelling.test.ts:11`, `cullCounts.test.ts:32`, `gateScriptsFailClosed.test.ts:61`, `importMessyFiles.test.ts:19`, `keeperSettingsSectionNames.test.ts:22`, `legacyV4FixtureRestore.test.ts:18` and `syncConflictExpiry.test.ts:7`. Domain non-test files still import no component or hook, and domain non-test files still do not import storage. | Update the counts and the type-import line; say "seven tests" and list them, or "a test" without "one" (or mark as 2026-12-12). |
| 392-393 | Importers/exporters row cites `importers/registry.ts:23` and lists `src/features/{csv-importer,csv-exporter,ics-calendar,ocr-parser,backup-vault,document-export}`; PDF row says "`src/domain/pdfExporter.ts` (1,853 lines) with `src/domain/pdf/*`, no outside library" and "nothing imports `src/domain/pdf/*` from outside `src/domain`." | `PLATFORM_IMPORTERS` is at line 22; `src/features/` also has `reminders` and `viewport` directories (eight feature folders total). `pdfExporter.ts` is 56 lines, a re-export facade over the eight files in `src/domain/pdf/`; two component tests import `../../domain/pdf/pedigreePdf` (`crossbreedHidden.render.test.tsx:33`, `woolHiddenModule.render.test.tsx:42`), so the "nothing imports ... from outside `src/domain`" claim is false. The no-outside-library claim and the app wiring / print HTML paths still match. | Update `PLATFORM_IMPORTERS:22`, add `reminders` and `viewport` to the features list, change "1,853 lines" to "56 lines" (facade over `src/domain/pdf/*`), and correct the import claim to "two component tests import `pedigreePdf` directly." |
| 395 | Seams table React components row: "`src/components/` (445 files) with the store in `src/hooks/` (167 files, 63 under `workspaceStore/`)". | Outside `__tests__/`, `src/components` has 308 files (542 whole-directory), `src/hooks` 71 (184 whole-directory), and `src/hooks/workspaceStore` 66 (67 whole-directory). Non-test hooks import no component (0), as stated; three hook test files import components. | Update the counts to current outside-tests (or mark as 2026-12-12): components 308, hooks 71, workspaceStore 66. |
| 403-404 | Component-rules list: `HerdScreen.tsx:261` is a local `isSampleAnimal` wrapper; `herdSelectors.ts:199` re-applies `isSampleTestingId` for the "Sample" filter. | `HerdScreen.tsx:248` still has the local `isSampleAnimal` wrapper. `herdSelectors.ts:199` no longer holds the filter; line 301 is `if (filterKey === 'Sample' && !isSampleRecordAnimal(a)) return false;`, which calls the domain helper `isSampleRecordAnimal` (`helpers.ts:1151`), not `isSampleTestingId`. | Update to `HerdScreen.tsx:248`; change the herdSelectors entry to `herdSelectors.ts:301` and `isSampleRecordAnimal` (or mark as 2026-12-12). |
| 432-437 | Plugin blockers list: `moduleHiderIds.ts:77`, `:122`, `:170`, `:362`; `scripts/reflow-app-routes.ts:74`; "`isAppRouteEnabled(...)` in 50 files"; `importers/registry.ts:23`; and "`thermalCageCard.ts:230` and `facilityBoard.ts:401` filter `snapshot.tasks` directly instead of asking the scheduler". | Current refs/counts: `moduleHiderIds.ts:82,140,214,510`; `reflow-app-routes.ts` screen list is `APP_ROUTE_PLANS:110` (line 74 is a comment); `isAppRouteEnabled(...)` is in 62 files; `importers/registry.ts:22`. `thermalCageCard.ts:198` filters `snapshot.tasks` by species, then line 231 calls `countOpenTasks(scopedTasks)`; `facilityBoard.ts:401` now calls `selectOpenTasks(params.tasks, { speciesName: params.speciesName })`. No direct `!completed` filter remains. `moduleCrosstalk.ts:45` and the render-test assertion (`moduleReferenceScreen.render.test.tsx`) still match, as does the four-departure `verify:module-hidability` rule (`scripts/verify-module-hidability.ts:8`). | Update refs/counts and the direct-read bullet: "`thermalCageCard.ts:198` filters `snapshot.tasks` by species before `countOpenTasks` (:231); `facilityBoard.ts:401` calls `selectOpenTasks`; no direct open-chore filter remains." |
| 456 | Next round line 5: "`isValidYmdIso` is still written twice (`src/domain/scheduler.ts:104`, `src/domain/breedingCalendar.ts:28`)". | It is still written twice, but the two definitions are `src/domain/breedingCalendar.ts:28` and `src/domain/models/helpers.ts:1541`; `scheduler.ts:104` is blank and `scheduler.ts:25-27` imports and re-exports `isValidYmdIso` from `./models`. | "`isValidYmdIso` is still written twice (`src/domain/models/helpers.ts:1541`, `src/domain/breedingCalendar.ts:28`) — small, not fixed here." |

### Fix status (2026-12-17)

All 21 breaks are fixed in `docs/agent/rules/ARCHITECTURE_PASS.md` in commit
`4ab498693a82b482aa659a0e63db71c0f52fe464` (docs only; no app code, copy, archive pages or other
rules pages changed). Each break was re-checked on fresh `origin/main`
`bc2431cbda31f6a0dc1a61e3831c353e0eb471cc` before the edit. Fresh re-check values: `src/app` 64
files / 7,381 lines and `src/native` 5 files / 2,506 lines outside `__tests__/` (the read recorded
7,378 and 1,455); the page now uses the fresh values. The shared open-task rule range is
`helpers.ts:1571-1597` (includes the closing brace). Fixed-block screen readings and browser checks
were not rerun; the page keeps them as the 2026-12-12 record and does not claim they were rerun.

| Break | Lines | Status | Fix commit | What changed |
| --- | --- | --- | --- | --- |
| 1 | 33-35 | fixed | `4ab498693` | States that Part 2 matches the raw page after heading demotion and Part 1 rewrote link destinations. |
| 2 | 74-76, 111-113, 145, 147 | fixed | `4ab498693` | Inline paths and page names corrected to the real files. |
| 3 | 88 | fixed | `4ab498693` | Composition root now names `workspaceRoutes.ts` and `routes/index.tsx` for the route table. |
| 4 | 185-188 | fixed | `4ab498693` | Size context updated to fresh outside-tests counts, including app 64/7,381 and native 5/2,506. |
| 5 | 190-191 | fixed | `4ab498693` | Names `SWEEP_RULED_OUT_AND_PHASES.md`, IMP-588/591 and decisions line 83. |
| 6 | 201, 394, 399, 405 | fixed | `4ab498693` | Hook path/line updated; seam row says No with shared rule; two open-chore component entries removed; Finding 1 SpeciesDashboard bullet updated to line 430. |
| 7 | 236-243, 252-268 | fixed | `4ab498693` | Weight-unit line references re-anchored to current helpers, OCR, growth, report and archive lines. |
| 8 | 277-285 | fixed | `4ab498693` | Route count 29; moduleHiderIds lines 82/140/510; `APP_ROUTE_PLANS:110`. |
| 9 | 294-300, 411-425 | fixed | `4ab498693` | `types.ts:22`, `pwaUpdateManager.ts:131`, clock-skew lines 657/662/669, breederShowcase 700-708. |
| 10 | 308-315 | fixed | `4ab498693` | SpeciesEditor 146/149/152, `sampleData.ts:118`, ImportReview 207/228/249, component list updated. |
| 11 | 324-329 | fixed | `4ab498693` | Counts 62 and 45; moduleHiderIds lines 140/214/510. |
| 12 | 338-341 | fixed | `4ab498693` | `csvExport.ts:64-67`, `showDocuments.ts:114` and `:164`. |
| 13 | 348-352 | fixed | `4ab498693` | `helpers.ts:195`, `calendarImportSample.ts:85`; test-copy sentence replaced with canonical-helper import. |
| 14 | 358-365 | fixed | `4ab498693` | Four moved COI lines updated; component list `HerdListCard.tsx:393`. |
| 15 | 372-383 | fixed | `4ab498693` | 1,604-line file, `SPECIES_SEED_SPECS:118`, helpers 1140/1191, onboarding 78,81,222. |
| 16 | 390-391 | fixed | `4ab498693` | Storage 49 files / 39 hooks; domain 177 files; `types.ts:22`; seven domain tests listed. |
| 17 | 392-393 | fixed | `4ab498693` | `PLATFORM_IMPORTERS:22`; reminders and viewport added; PDF 56 lines / 8 files; two component tests named. |
| 18 | 395 | fixed | `4ab498693` | Components 308, hooks 71, workspaceStore 66. |
| 19 | 403-404 | fixed | `4ab498693` | `HerdScreen.tsx:248`; `herdSelectors.ts:301` calls `isSampleRecordAnimal`. |
| 20 | 432-437 | fixed | `4ab498693` | Module/registry/count refs updated; direct-read bullet now names species filter and shared helpers. |
| 21 | 456 | fixed | `4ab498693` | `isValidYmdIso` definitions at `helpers.ts:1541` and `breedingCalendar.ts:28`. |

### What matched

- Header, SPDX, title `Architecture pass`, both halves (`## PART 1 — FOR HUMANS`, `## PART 2 — FOR AI / DEVELOPERS`),
  the two wrapper headings, the explicit anchors and both Contents links (`#part-1-the-routine`,
  `#part-2-pass-1-dated-record`) match the docs contract and resolve.
- The archived source pages exist in `AskKim/buffy` under `archive/agent/`:
  `archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` and `archive/agent/ARCHITECTURE_PASS_1.md` both
  return HTTP 200 (7,075 and 22,413 bytes). Part 2 matches the raw `ARCHITECTURE_PASS_1.md` after
  the two-level heading demotion; Part 1 matches except the link destinations and trailing blank
  noted above. The page has no old `AskKim/Misc` name and no `AskKim/staging` reference; only
  `AskKim/buffy` at line 38.
- Part 1 routine: all layer paths exist (`src/main.tsx`, `src/App.tsx`, `index.html`,
  `src/domain/bootEntryLocks.ts` with checksums for those three entries, `src/app/moduleHiderIds.ts`,
  `src/domain`, `src/storage`, `src/native`, `@engine/bridge`, `src/engine`, `src/features`,
  `src/components`, `docs/contracts/store-contract.md`); `npm run build`, `verify:chunks`,
  `verify:hidden-omission`, `verify:gates`, `npm run verify` and `verify:module-hidability` exist
  in `package.json`; `AGENTS.md` §5.4 is the goal-closing rule and §8 carries the Landing Authority
  bullet, so both section cites hold; `docs/agent/platforms/freebuff.md` §4.1 exists and names the
  two tunnel/CSP console noise entries; `SWEEP_RULED_OUT_AND_PHASES.md` and `COVERAGE.md` exist at
  the link targets; `WORK_ORDER_PROTOCOL.md` and `PLAN_LIFECYCLE.md` exist.
- Pass 1 ten findings remain present in substance: findings 1 and 2 are fixed as stated (helpers
  and `src/engine/primitives/weightUnits.ts`; `openTaskRule.test.ts` 7 tests and
  `weightUnitSingleSource.test.ts` 6 tests pass; 13 tests total); findings 3-10 are still open in
  substance (static route/module/deep-link lists; three React imports and five top-level `use*`
  hooks in storage; 114/56/45 species defaults and the clamps; 62 gate-switch files and 45
  literal files; name-first CSV vs tattoo-first show entry; duplicate `addDaysIso`; six COI
  `toFixed` components; 1,604-line `sampleData.ts` with purge/nudges files). Findings 1 and 2
  carry the 2026-12-12 fixed blocks, and `SWEEP_RULED_OUT_AND_PHASES.md:150-151` carries the
  IMP-588 and IMP-591 entries they cite.
- Decision row `2026-12-04-three-layer-engine-feature-domain-boundary` exists and says "only
  `@app` wires layers" at `docs/decisions/decisions.json:83` (the line-number break is above).
- Other checks that matched: `src/features/*/*.ts` feature modules import only
  `type { IFeatureModule }` (`backup-vault`, `csv-exporter`, `csv-importer`, `document-export`,
  `ics-calendar`, `ocr-parser`); `backupVault.ts:19-21` imports `@engine/*`; `breederShowcase`
  `document.getElementById` lines sit inside the generated `<script>` text; `deviceCapabilityDetector`
  React import at line 16, `probeWebpEncodeSupport:102`, `detectCurrentDeviceCapability:329`,
  `useDeviceCapability:384`; `storageProtection.ts:11`, `pwaUpdateManager.ts:15`, five top-level
  `use*` hooks; `developmentScreenStoreProps.ts:28`; `moduleHiderIds.ts` `MODULE_OWNERS` still five
  entries; `moduleCrosstalk.ts:45` and its render-test assertion; `moduleSharedCode.ts:49`;
  `deepLinkRoutes.ts:16`; `registries` and exporter arrays exist; `ImportExportHubScreen.tsx`,
  `pedigreePdfActions.ts`, `htmlPrintPackage.ts`, `src/domain/pdf/*` (eight files), `src/domain/pdfExporter.ts`
  facade, and `src/domain/backupVault.ts` paths exist; `verify:module-hidability` requires one of
  four departures; the Next round E7 row exists in `docs/plans/handoff-v4-engine-extraction.yaml:17`
  and the three storage React imports (finding 4) remain open.

### Notes

- All 456 lines were read in one pass; no part was skipped. The page has no Last-Edited
  Timestamp line (the docs audit does not require one); its last change is `a2fe26cb8`
  (2026-12-17 10:15:02 UTC, docs move).
- The pass-1 record is dated 2026-12-12. Its historical statements ("other eight were still open
  when pass 1 closed", "changed nothing in `src/` when written", the fixed-block screen readings)
  were not re-run and are not counted as false; the counts, states and line references above are
  what current tree shows.
- The line-number drift rows fix references in a historical record; a fix may either re-anchor the
  lines against today's tree or mark every pass-1 line number as measured on 2026-12-12.
- `AskKim/staging` is not referenced by this page; the raw archive check used GitHub raw, not a
  browser or a checkout of `AskKim/buffy`.
- The page's "both bodies are kept verbatim" claim refers to text; the link destinations in Part 1
  were retargeted to the right files. The displayed link text still shows the old paths, which is
  the path break above.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `0655612907d67de96fc52a60d61fd828cc0685e1` (`06556129`), fetched
on 2026-12-17 at 10:21 CST. `docs/agent/rules/ARCHITECTURE_PASS.md` is 456 lines / 4,543 words,
last changed in `a2fe26cb8` on 2026-12-17 10:15:02 UTC (docs-move batch 3). Read-only on the
source page during the read; docs only; no code, copy, gate or test changed. The later fix is commit
`4ab498693a82b482aa659a0e63db71c0f52fe464` (see Fix status in Part 1).

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main` | fresh `origin/main` `0655612907d67de96fc52a60d61fd828cc0685e1` |
| `wc -l -w` target | 456 lines, 4,543 words; last commit `a2fe26cb8` |
| Raw archive check | both buffy `archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` and `ARCHITECTURE_PASS_1.md` HTTP 200; Part 2 equal after two-level heading demotion; Part 1 differs on 10 link destinations plus trailing blank |
| Path/existence probe (`node` fs checks) | listed paths exist at targets; missing inline paths confirmed for `docs/ARCHITECTURE.md`, `docs/agent/knowledge`, `docs/agent/rules/SWEEP_ALREADY_RULED_OUT.md`, `docs/agent/decisions`, `docs/ROADMAP.md`, `docs/agent/rules/COVERAGE_DARK_LINES.md`, `docs/agent/rules/LANDING_WINDOW.md`, `docs/agent/plans` |
| Package scripts / AGENTS probe | build, verify, verify:chunks, verify:hidden-omission, verify:gates, verify:module-hidability present; AGENTS §5.4 and §8 headings and §8 Landing Authority bullet read |
| Directory counts probe (`node` fs, excluding `__tests__/` and also whole-directory) | outside tests: domain 177/76,009, components 308/106,811, hooks 71/18,906, storage 49/22,539, engine 45/12,861, features 23/2,708, app 64/7,378, native 5/1,455; whole-directory totals recorded in the table |
| Decisions / sweep probe | decisions.json line 81 id, line 83 decision text; sweep ruled-out entries IMP-588 line 150, IMP-591 line 151 |
| Code probes (`node` line scans) | current line numbers and counts in the breaks table; `types.ts:22`, `pwaUpdateManager.ts:131`, `storageProtection.ts:657/662/669`, `breederShowcase.ts:700-708`, `SpeciesEditorModal.tsx:146/149/152`, `ImportReviewSection.tsx:207/228/249`, `csvExport.ts:64-67`, `showDocuments.ts:114/164`, `helpers.ts:195/620/702/727/756/1140/1191/1541`, `calendarImportSample.ts:85`, `sampleData.ts:118/1604`, `HIDDEN_MODULE_IDS:214`, `MODULE_STATUS:140`, `MODULE_OWNERS:510`, `CONTENT_MODULE_IDS:82`, `PLATFORM_IMPORTERS:22`, `APP_ROUTE_PLANS:110`, `getPwaUpdateState:131`, `isSampleRecordAnimal` helpers:1151, `facilityBoard.ts:401`; counts 62/45; 7 domain tests import components/hooks; 2 component tests import `domain/pdf/pedigreePdf`; `pdfExporter.ts` 56 lines; `src/domain/pdf/` 8 files |
| Focused tests | `npx vitest run src/domain/__tests__/openTaskRule.test.ts src/domain/__tests__/weightUnitSingleSource.test.ts` -> 2 files, 13 tests passed |
| `npm run audit:docs -- --check` | run on this branch before landing; results are in the landing report |
| `npm run verify:agent-doc-links` | run on this branch before landing; results are in the landing report |
| `git diff --check` | run on this branch before landing; results are in the landing report |
| Doc/code reads | `ARCHITECTURE_PASS.md` (all 456 lines), raw buffy `archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` and `ARCHITECTURE_PASS_1.md`, `AGENTS.md` §5.3-§8, `package.json`, `docs/decisions/decisions.json`, `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`, `docs/agent/platforms/freebuff.md` §4.1, `docs/contracts/store-contract.md` existence, `docs/agent/rules/{FULL_SWEEP_RUNBOOK.md,AGENT_READING_MAP.md,COVERAGE.md,WORK_ORDER_PROTOCOL.md,PLAN_LIFECYCLE.md}`, `docs/plans/{suggestions-backlog.md,handoff-v4-engine-extraction.yaml}`, `src/domain/models/helpers.ts`, `src/domain/scheduler.ts`, `src/domain/breedingCalendar.ts`, `src/domain/calendarImportSample.ts`, `src/domain/sampleData.ts`, `src/domain/sampleDataPurge.ts`, `src/domain/sampleDataNudges.ts`, `src/domain/onboarding.ts`, `src/domain/pdfExporter.ts`, `src/domain/pdf/*`, `src/domain/importers/{registry.ts,pedigreeOcrParser.ts}`, `src/domain/exporters/registry.ts`, `src/domain/growthAnalytics.ts`, `src/domain/reportGenerators/reportHelpers.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/primitives/weightUnits.ts`, `src/engine/primitives/weightUnits` test, `src/domain/__tests__/openTaskRule.test.ts`, `src/domain/__tests__/weightUnitSingleSource.test.ts`, `src/app/{index.ts,moduleHiderIds.ts,pedigreeAppWiring.ts,moduleCrosstalk.ts,moduleSharedCode.ts,moduleChangelog.ts,routeHeadMetadata.ts}`, `src/hooks/workspaceStore/{workspaceRoutes.ts,useSettingsSyncBindings.tsx}` (new path under components), `src/components/routes/{index.tsx,types.ts}`, `src/components/{SpeciesDashboardScreen.tsx,SpeciesEditorModal.tsx,ImportReviewSection.tsx,HerdScreen.tsx,AnimalProfileView.tsx,PedigreeControlsPanel.tsx,GeneticsBreakdownSection.tsx,PairingComparisonMatrix.tsx,AnimalEditorSections.tsx,HerdListCard.tsx}`, `src/components/herd/herdSelectors.ts`, `src/storage/{deviceCapabilityDetector.ts,storageProtection.ts,pwaUpdateManager.ts}`, `src/domain/{deepLinkRoutes.ts,csvExport.ts,showDocuments.ts,facilityBoard.ts,backupVault.ts,breederShowcase.ts,alerts.ts,supportBundle.ts,thermalCageCard.ts}`, `src/domain/syncAndExports/thermalCageCard.ts`, `scripts/{reflow-app-routes.ts,verify-module-hidability.ts}`, `src/features/*/*.ts`, `src/domain/importers/registry.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/*` file lists/import scans |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX header, title, intro | match; no Last-Edited Timestamp line (not required by audit) |
| 12-21 | Part 1 summary, pass 1 ten findings, two fixed, other eight open when closed | match as dated history; findings 1/2 tests pass; findings 3-10 still present in substance |
| 23-43 | source table, archive paths in buffy, verbatim claim, disagreement rule | archive files exist HTTP 200; Part 2 verbatim; Part 1 has 10 retargeted links + trailing blank (break 1) |
| 45-50 | Contents links and anchors | match |
| 52-80 | Part 1 intro, what to read instead, link labels and paths | targets exist; inline path/name text wrong on 74-76, 111-113, 145, 147 (break 2); links resolve |
| 82-95 | seven layer order, boot guards, composition root, domain, storage/bridge, engine/features, screens, build output | all dirs/files/scripts exist; route table location wrong at line 88 (break 3) |
| 97-113 | finding bar, counts/does not count, ROADMAP, freebuff §4.1, SWEEP/COVERAGE names | freebuff §4.1 exists; names/paths old (break 2); targets exist |
| 115-130 | record shape, one finding one row one commit, Four lines, Simple line | matches `WORK_ORDER_PROTOCOL.md` schema text; no tree contradiction |
| 132-141 | proof check/screen/width/sentence, AGENTS §5.4, screenshot/console rule | §5.4 exists; §5.4's look is §5.3 at line 109 (phone + desktop console open); no separate break |
| 143-154 | round close, plan delete/claim, five-line next start, suggestions backlog, must-not-become | targets exist; §8 includes Landing Authority; `verify:gates`/`verify` exist; inline paths old (break 2) |
| 158-192 | Part 2 header, source date, method/size context, ruled-out, decision row | raw Part 2 verbatim; size counts stale/method mismatch (break 4); old sweep name, sweep entries and decisions line 81->83 (break 5) |
| 194-275 | findings 1-2 (including fixed blocks) | fixed blocks substantively true; stale moved hook/seam/component rows (break 6); stale line refs in finding 2 (break 7); openTaskRule 7 and weightUnitSingleSource 6 tests pass |
| 277-366 | findings 3-10 | findings remain in substance; F3 refs/count (break 8), F4 line refs (break 9), F5 line refs (break 10), F6 counts/refs (break 11), F7 line refs (break 12), F8 line refs + test-copy claim (break 13), F9 line refs (break 14), F10 lines/counts (break 15) |
| 386-395 | seams table six rows | storage/domain counts and exception (break 16), importers/features/PDF count and import claim (break 17), React component/hook counts (break 18); scheduling row contradiction (break 6) |
| 397-405 | rules a React component holds | stale open-chore entries (break 6), SpeciesEditor/ImportReview/HerdList lines (breaks 10/14), HerdScreen/herdSelectors helper/line (break 19) |
| 407-425 | React-free extraction blockers | three React imports, five hooks, type-only edges, feature imports, backupVault, breederShowcase script text; line refs moved (break 9) |
| 427-438 | plugin blockers | route/module/count/registry/direct-read refs stale and direct filter claim changed (break 20); crosstalk/verify rule match |
| 443-448 | how round was measured / not covered | historical method; no build/browser/sweeps in this read; no contradiction |
| 450-456 | next round five lines | E7 row exists and three React imports open; line 456 isValidYmdIso file/line wrong (break 21) |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
