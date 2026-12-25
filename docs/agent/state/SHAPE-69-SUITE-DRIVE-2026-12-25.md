SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 69 — every module marked tested, driven by its suite once (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 69 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Every module marked tested driven by its suite once, on a clean checkout. Done when any module whose suite does not drive it is named." Look job: one state page, no app code changed, no test or gate added.

**Base used:** clean checkout of `AskKim/A3-5` `origin/main` **`e936c92687c024504060a537202d2e8e1f228fc2`** (`e936c9268`) on branch `freebuff/ddd1f9de86a4b646068f0abc`; app version `0.1.0-alpha.4`; engine submodule `packages/engine` at its pinned `c169fd134e9545969fc58eef957d659212bfaf93` (`c169fd134`), initialized for the clean checkout; Node `24.22.1`. **Every number below is measured at stamp `e936c9268`.**

## PART 1 — FOR HUMANS

### Short answer

**The repo's marked list is the Admin module chart: `ADMIN_MODULE_REFERENCE` in `src/app/adminModuleReference.ts`.** It has **48 rows (e936c9268)**, and all 48 carry `evidence: 'tested'` with a named suite. Those 48 rows point at **41 unique suite files (e936c9268)**.

On clean `e936c9268`, I ran each of the 41 named suites once, on its own. **41 of 41 suites passed (e936c9268); 624 of 624 tests passed (e936c9268).** Then I read each suite's imports, mocks and render calls to see whether it imports, renders or executes that module's real code.

**45 of 48 rows are driven by their named suite (e936c9268). 3 of 48 rows are not driven (e936c9268): `prompts`, `csv-importer`, `youth-ffa-books`.**

The brief said 47 of 48 rows were untested at the last count. That count was shape 67's row-against-the-build count (1 of 48 rows checked against a build), not a suite-drive count. At the suite level the chart is mostly accurate: 41 of 41 suites pass and 45 of 48 rows have a suite that really runs the module's code. The 3 bad rows are named below.

### What "drives" means here

I counted a row as driven when its named suite **imports, renders or executes the module's own implementation source** — the screen component, domain generator, codec, panel, or the module's real catalog data. I did not count:

- a stub or stand-in;
- a shared helper alone;
- a suite that only checks another module's screen while this module's panel is hidden; or
- a switch forced on while the test never exercises that slice.

I read every suite's import list, `vi.mock` calls, render calls and test names. For a suite that renders a host screen, I checked whether the module's own code actually mounted when the test turned it on.

### The 3 rows whose suite does not drive them

| Module id | Module | Chart path (real code) | Suite the chart names | Result at `e936c9268` | What the suite really exercised | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `prompts` | Prompts Directory | `src/components/PromptsDirectoryScreen.tsx`, `src/domain/promptsCatalog.ts` | `src/domain/__tests__/verifyDecisions.test.ts` | 6/6 pass (`e936c9268`) | Imports only `scripts/verify-decisions.ts`; tests the `docs/decisions/decisions.json` ledger gate. It never imports or renders `PromptsDirectoryScreen` or `promptsCatalog`. | **Not driven** |
| `csv-importer` | CSV importer | `src/domain/importers/csvPedigreeImporter.ts`, `src/components/ExternalImporterPanel.tsx` (and feature CSV paths) | `src/domain/__tests__/herdBossImporter.test.ts` | 8/8 pass (`e936c9268`) | Imports `HerdBossImporter` and `herdBossRunState` only; tests HerdBoss ZIP/CSV import, status normalization and pedigree stubs. It never imports `csvPedigreeImporter` or the CSV importer panel. | **Not driven** |
| `youth-ffa-books` | FFA project books | FFA gate in `src/components/economics/ProjectsTab.tsx` and `EconomicsModals.tsx` | `src/components/__tests__/economicsLedger.render.test.tsx` | 15/15 pass (`e936c9268`) | Forces both youth switches on and renders the economics screen, but its fixture and every action use only a 4-H book (`organization: '4-H'`). It never lists, creates, edits or deletes an FFA book. | **Not driven** |

`youth-4h-books` names the same `economicsLedger.render.test.tsx` suite and **is** driven: that suite lists, edits, deletes and creates the real 4-H book. `herdboss` names the same `herdBossImporter.test.ts` suite and **is** driven.

### Worst row

**`prompts` is the worst row.** Its chart entry points at a decision-ledger test file that contains no prompts code at all, while the real Prompts Directory (`PromptsDirectoryScreen.tsx` and `promptsCatalog.ts`) has no test named by the chart. The suite passes 6/6 at `e936c9268` (after the clean checkout initializes the engine submodule; first run without the submodule failed 1 of 6 on seven missing `packages/engine` paths).

### Verdict per module (48 rows, all numbers at `e936c9268`)

| Module id | Chart title | Chart suite | Suite result at `e936c9268` | How I judged it / what the suite ran | Verdict |
| --- | --- | --- | --- | --- | --- |
| `admin` | Admin | `src/components/__tests__/adminScreen.render.test.tsx` | 12/12 pass (`e936c9268`) | Renders real `AdminScreen`; checks title, tool cards and door callbacks. | Driven |
| `development` | Development console | `src/components/__tests__/developmentConsole.render.test.tsx` | 5/5 pass (`e936c9268`) | Renders real `DevelopmentScreen`; checks storage/runtime/logs/maintenance workspaces and armed resets. | Driven |
| `documentation` | Documentation & Species Guides | `src/components/__tests__/HelpDocumentationModal.test.tsx` | 11/11 pass (`e936c9268`) | Renders real `HelpDocumentationModal`; checks unwritten-guides copy, module data and close controls. | Driven |
| `workflows` | Admin workflows | `src/app/__tests__/adminWorkflowsCatalog.test.ts` | 5/5 pass (`e936c9268`) | Imports real `adminWorkflows` and `adminWorkflowCatalog`; checks catalog data, grouping and parser. `AdminWorkflowsScreen` itself is not rendered. | Driven (catalog/data; screen not rendered) |
| `prompts` | Prompts Directory | `src/domain/__tests__/verifyDecisions.test.ts` | 6/6 pass (`e936c9268`) | Only imports `scripts/verify-decisions.ts`; exercises the decision ledger gate, not prompts code. | **Not driven** |
| `hider-helper` | Hide Module Helper | `src/components/__tests__/hideModuleHelperPage.render.test.tsx` | 6/6 pass (`e936c9268`) | Renders real `HideModuleHelperPage` with real `ModuleHider`. | Driven |
| `hide-module` | Hide Module (Module Hider) | `src/app/__tests__/moduleHider.test.ts` | 7/7 pass (`e936c9268`) | Imports real `ModuleHider`, `moduleHiderIds` and app config; tests visibility, ownership and build status. | Driven |
| `suggestions` | Suggestion Backlog | `src/components/__tests__/suggestionsIdeasPort.render.test.tsx` | 4/4 pass (`e936c9268`) | Renders real `SuggestionsBacklogScreen` through `IdeasBacklogPortProvider`; tests load/save/remove/clear. | Driven |
| `csv-importer` | CSV importer | `src/domain/__tests__/herdBossImporter.test.ts` | 8/8 pass (`e936c9268`) | Imports `HerdBossImporter` and `herdBossRunState` only; no CSV importer code or panel. | **Not driven** |
| `csv-exporter` | CSV exporter | `src/domain/__tests__/csvExport.test.ts` | 11/11 pass (`e936c9268`) | Imports real `domain/csvExport`; tests CSV export output and transfer file. | Driven |
| `backup-vault` | Backup vault | `src/domain/__tests__/backupVault.test.ts` | 13/13 pass (`e936c9268`) | Imports real `domain/backupVault`; tests envelopes, encryption and restore parsing. | Driven |
| `ics-calendar` | ICS calendar | `src/domain/__tests__/calendarExport.test.ts` | 16/16 pass (`e936c9268`) | Imports real `domain/calendarExport`; tests RFC 5545 `.ics`, alarms, task feed and Google links. The `@features/ics-calendar` builder is not imported by this suite. | Driven (domain calendarExport; feature builder not imported) |
| `ocr-parser` | OCR parser | `src/domain/__tests__/pedigreeOcrParser.test.ts` | 6/6 pass (`e936c9268`) | Imports real `pedigreeOcrParser`, `pdfScanExtractor` and layout modules; tests parser output. | Driven |
| `p2p-sync` | LAN device-to-device sync | `src/domain/__tests__/p2pSyncProtocol.test.ts` | 3/3 pass (`e936c9268`) | Imports real `domain/p2pSyncProtocol` and `syncOutbox`; tests delta protocol. | Driven |
| `cloud-sync` | Cloud folder sync | `src/domain/__tests__/cloudAppFolderSync.test.ts` | 6/6 pass (`e936c9268`) | Imports real `domain/cloudAppFolderSync`; tests folder sync payloads. | Driven |
| `herdboss` | HerdBoss transfer | `src/domain/__tests__/herdBossImporter.test.ts` | 8/8 pass (`e936c9268`) | Imports real `HerdBossImporter` and `herdBossRunState`; tests import, statuses and run preparation. | Driven |
| `evans` | Evans XML import and export | `src/domain/__tests__/evansImporterEntry.test.ts` | 2/2 pass (`e936c9268`) | Imports `importers/registry`, then calls the real `EvansXmlImporter.parse` on an invented malformed XML file through the registry's real importer; exercises real Evans entry/preview code, not a stub. No real Evans file. | Driven |
| `pedigree-print` | Formal pedigree certificate | `src/domain/__tests__/exportersRegistry.test.ts` | 5/5 pass (`e936c9268`) | Registry test runs `formal-pedigree-htm`, calling real `generateFormalPedigreeHtml`. | Driven |
| `pedigree-cards` | Share cards & breeder showcase | `src/domain/__tests__/exportersRegistry.test.ts` | 5/5 pass (`e936c9268`) | Registry test runs `shareable-pedigree-card` and `breeder-showcase-html`, calling real builders. | Driven |
| `cage-cards` | Cage, hutch & pen cards | `src/domain/__tests__/batchPrint.test.ts` | 8/8 pass (`e936c9268`) | Imports real `domain/batchPrint`; tests 8-up cage-card pagination, cage data, cut guides and QR toggle. | Driven |
| `binder-export` | Printable binder export | `src/domain/__tests__/exportersRegistry.test.ts` | 5/5 pass (`e936c9268`) | Registry test runs `binder-htm`, calling real `generateSpeciesBinderHtml`. | Driven |
| `report-dto` | Normalized report DTO | `src/domain/__tests__/exportersRegistry.test.ts` | 5/5 pass (`e936c9268`) | Registry test runs `pdf-report-dto-json`, calling real `buildPdfReadyWorkspaceSnapshot`. | Driven |
| `importExport` | Import/Export | `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` | 51/51 pass (`e936c9268`) | Renders real `ImportExportHubScreen`; tests hub backup/restore flows. | Driven |
| `dashboard` | Species Dashboard | `src/components/__tests__/speciesDashboardHub.render.test.tsx` | 28/28 pass (`e936c9268`) | Renders real `SpeciesDashboardScreen`; tests hub blocks and launchers. | Driven |
| `herd` | Herd Registry | `src/components/__tests__/herdRegistry.render.test.tsx` | 55/55 pass (`e936c9268`) | Renders real `HerdScreen`; tests registry, filters, bulk actions and animal page. | Driven |
| `bench` | Bench | `src/components/__tests__/reportsJournalBench.render.test.tsx` | 24/24 pass (`e936c9268`) | Renders real `BenchScreen`; tests cage walk queue and focus mode. | Driven |
| `breeding` | Breeding lab | `src/components/__tests__/breedingScreen.deep.render.test.tsx` | 47/47 pass (`e936c9268`) | Renders real `BreedingScreen`; tests pairing logger, ledger, litter outcome and chores. | Driven |
| `growth` | Growth & Survival Lab | `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx` | 24/24 pass (`e936c9268`) | Renders real `GrowthAndSurvivalLab`; tests growth charts, goal curve and survival rankings. | Driven |
| `pedigree` | Pedigree Explorer | `src/components/__tests__/pedigreeExplorer.render.test.tsx` | 32/32 pass (`e936c9268`) | Imports and renders real `PedigreeScreen` / live generation tree; tests explorer. | Driven |
| `feed` | Feed Ledger | `src/components/__tests__/feedLedger.render.test.tsx` | 14/14 pass (`e936c9268`) | Renders real `FeedLedgerScreen`; tests feed ledger UI. | Driven |
| `economics` | Economics & 4-H Ledger | `src/components/__tests__/economicsLedger.render.test.tsx` | 15/15 pass (`e936c9268`) | Renders real `EconomicsLedgerScreen`; tests ledger, processing and youth tabs. | Driven |
| `crm` | Client CRM & Waitlist | `src/components/__tests__/clientCrm.deep.render.test.tsx` | 13/13 pass (`e936c9268`) | Renders real `ClientCrmScreen`; tests CRM and waitlist flows. | Driven |
| `reports` | Reports | `src/components/__tests__/reportsJournalBench.render.test.tsx` | 24/24 pass (`e936c9268`) | Renders real `ReportsScreen`; tests report catalogue, filters, preview and CSV download. | Driven |
| `memo` | Species memo | `src/domain/__tests__/speciesMemo.test.ts` | 6/6 pass (`e936c9268`) | Imports real `domain/speciesMemo`; tests memo helpers and backup/sync integration. | Driven |
| `journal` | Personal Journal | `src/components/__tests__/journalScreen.deep.render.test.tsx` | 15/15 pass (`e936c9268`) | Renders real `JournalScreen`; tests empty state, editor and filters. | Driven |
| `judge` | Judge's Notebook | `src/components/__tests__/judgeNotebook.render.test.tsx` | 9/9 pass (`e936c9268`) | Renders real `JudgeNotebookScreen`; tests judge notebook UI. | Driven |
| `genetics` | Genetics | `src/domain/__tests__/geneticsEngine.test.ts` | 18/18 pass (`e936c9268`) | Imports real `geneticsEngine`, allele inference and pairing simulation; tests predictions. | Driven |
| `tasks` | Tasks | `src/components/__tests__/tasksScreen.render.test.tsx` | 29/29 pass (`e936c9268`) | Renders real `TasksScreen`; tests task list and actions. | Driven |
| `shows` | Shows & Events | `src/components/__tests__/showsScreen.render.test.tsx` | 29/29 pass (`e936c9268`) | Renders real `ShowsScreen`; tests show ledger and entry documents. | Driven |
| `e-legs` | E-Legs | `src/components/__tests__/eLegsScreen.render.test.tsx` | 14/14 pass (`e936c9268`) | Renders real `ELegsScreen`; tests leg ledger, judges, certificates and care-log legs. | Driven |
| `calendar` | Calendar | `src/components/__tests__/calendarScreen.render.test.tsx` | 8/8 pass (`e936c9268`) | Renders real `CalendarScreen`; tests month view and markers. | Driven |
| `healthReference` | Health Library | `src/domain/__tests__/healthReference.test.ts` | 23/23 pass (`e936c9268`) | Imports real `domain/healthReference`; tests reference data and sanitization. The modal panel is not rendered. | Driven (domain; panel not rendered) |
| `binder` | Binder | `src/domain/__tests__/binder.test.ts` | 8/8 pass (`e936c9268`) | Imports real `domain/binder`; tests binder HTML generator. | Driven |
| `qr-codes` | QR codes & scannable cards | `src/domain/__tests__/qrCode.test.ts` | 6/6 pass (`e936c9268`) | Imports real `domain/qrCode`; tests QR payload/codec. Printed QR surfaces are not rendered by this suite. | Driven (codec; printed surfaces not rendered) |
| `youth-4h-books` | 4-H project books | `src/components/__tests__/economicsLedger.render.test.tsx` | 15/15 pass (`e936c9268`) | Renders real `EconomicsLedgerScreen` with both youth switches forced on; lists, edits, deletes and creates the real 4-H book. | Driven |
| `youth-ffa-books` | FFA project books | `src/components/__tests__/economicsLedger.render.test.tsx` | 15/15 pass (`e936c9268`) | Forces FFA on but uses only a 4-H fixture and 4-H actions; no FFA book is listed, created, edited or deleted. | **Not driven** |
| `cages` | Cages, pens & the facility board | `src/components/__tests__/cagesHiddenModule.render.test.tsx` | 14/14 pass (`e936c9268`) | Renders staying screens; checks hidden state, then a sandbox override switches cages on and mounts the real cage block and cage field. | Driven |
| `wool` | Wool & fiber harvests | `src/components/__tests__/woolHiddenModule.render.test.tsx` | 8/8 pass (`e936c9268`) | Renders `HerdScreen`; hidden state checks, then override-on mounts the real `WoolHarvestPanel` and IAGARB controls; document builders tested hidden and shown. | Driven |

### Commands run (at `e936c9268`)

1. `git fetch origin main` and `git merge --ff-only origin/main` to reach clean `e936c9268`; `git submodule update --init --depth 1` to initialize the pinned engine submodule `c169fd134`.
2. `npm ci --no-audit --no-fund` to install from the lockfile.
3. Ran each of the 41 unique suites once, on its own, with `npx vitest run <suite> --reporter=json --outputFile=...`; 41 suites, 624 tests, all passed (after the engine submodule was present).
4. Read the suites' imports, `vi.mock` lines, render calls and test names to judge each row.

### Next job this revealed

**Next job this revealed:** give `prompts`, `csv-importer` and `youth-ffa-books` a chart suite that drives them, or change their chart rows to `evidence: 'untested'`; start with `prompts`, whose named suite is a decision-ledger test with no prompts code. Follow-up (2026-12-25): those three rows are now marked `untested` in `src/app/adminModuleReference.ts`, and no new suite was added.

## PART 2 — FOR AI / DEVELOPERS

- **Chart and stamp:** `ADMIN_MODULE_REFERENCE` at `src/app/adminModuleReference.ts` has 48 rows all with `evidence: 'tested'`; each names a `suite` path. The 48 rows resolve to 41 unique suite files (all exist at `e936c9268`). Clean checkout base: `origin/main` `e936c92687c024504060a537202d2e8e1f228fc2`; engine submodule `c169fd134e9545969fc58eef957d659212bfaf93`; `appVersion` `0.1.0-alpha.4`; Node `24.22.1`.
- **Suite results at `e936c9268`:** 41/41 suites passed, 624/624 tests passed. Per-suite results are in the table above; shared suites repeat their count on each row they serve (`exportersRegistry.test.ts` 5/5 drives 4 rows; `reportsJournalBench.render.test.tsx` 24/24 drives 2; `economicsLedger.render.test.tsx` 15/15 drives 2 of 3 named rows; `herdBossImporter.test.ts` 8/8 drives `herdboss` and not `csv-importer`).
- **Clean-checkout note:** the first run of `src/domain/__tests__/verifyDecisions.test.ts` failed 1 of 6 because `packages/engine` was an empty submodule and `validateDecisions` found 7 missing `packages/engine/...` paths. After `git submodule update --init --depth 1` checked out pinned `c169fd134`, the same suite passed 6/6. No source or gate changed.
- **Judgment rule:** driven means the named suite imports, renders or executes the module's own source — screen component, domain generator, codec, panel, or the module's real catalog data. A shared host screen alone, a neighbor module's suite, a stub, or a switch forced on without exercising the slice does not count.
- **Non-driving rows:** `prompts` → `verifyDecisions.test.ts` (imports `scripts/verify-decisions.ts` only; no `PromptsDirectoryScreen` or `promptsCatalog`); `csv-importer` → `herdBossImporter.test.ts` (imports `HerdBossImporter`/`herdBossRunState` only; no `csvPedigreeImporter` or `ExternalImporterPanel`); `youth-ffa-books` → `economicsLedger.render.test.tsx` (forces both youth switches on; fixture/actions are 4-H only). Worst row is `prompts`.
- **Files/dirs not touched:** no app code, no test, no gate, cap, ceiling, prompt, `AGENTS.md` or deploy file changed. This page, the two README index rows, the `docs/agent/LIVE_DOCS.txt` line, and the wire entry are the only changes. Scratch results were kept in `/tmp/shape69-results` and removed before landing.
