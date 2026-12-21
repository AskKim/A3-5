SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Code review: app and shell chunk (R7), 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Now:** 2026-12-20 10:59 CST
**Base:** fresh `origin/main` `ac46a1d01`, fetched 2026-12-20.

## PART 1 — FOR HUMANS

Fresh-eyes, read-only review of chunk R7: `src/app/` (116 files) plus the five shell files (`index.html`, `src/App.tsx`, `src/main.tsx`, `src/sw.ts`, `src/index.css`) = **121 files**, about **20,744 lines**. `src/app/` holds **59 production TS/TSX files**, **48 test files** with **444 declared tests**, **8 Markdown docs** and **1 JSON data file**. On the baseline, Vitest runs those 48 test files as **445 passing cases** (one declaration expands). No source, test, doc or picture in the chunk was edited, moved or deleted in this round.

### Counts at the top

| Section | Count |
| --- | --- |
| 1. Duplicate groups | **19 groups** |
| 2. Files nothing references and no reader needs | **2 test-only source files** (both remove candidates) |
| 3. Tests that prove nothing a reader would miss | **17 tests** |
| 4. Stale or contradictory statements in the chunk | **17 statements** |
| Broken links named by the last sweep | **12 occurrences, 8 targets** — 6 moved, 1 deleted/retired, 1 wrong link |

The two remove candidates are the second `.ics` builder (`pedigreeTasksIcsFeed.ts`) and the OCR summary rules (`pedigreeOcrSummary.ts`); both are imported only by tests, while the app uses the domain builders and the scanner panel directly. The duplicate groups are spread across calendar re-exports, CSV fields, sex aliases, route visibility, CSS rules, port wrapper boilerplate and test fixtures.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Read-only scan of all 121 files on `ac46a1d01`: import/reference graph across the tracked repo for Section 2; normalized blocks and manual line reads for Sections 1, 3 and 4; recheck of every occurrence in R1's broken-link table against the current tree and history for the link table. Paths and line numbers are on the baseline tip. No fix is applied in this round.

### 1. Duplicate groups — 19 groups

| # | Duplicate group | Copies (file:line) | Better copy / action |
| ---: | --- | --- | --- |
| 1 | Google Calendar transport list imported and re-exported | `src/app/pedigreeCalendarClient.ts:21-74` imports 25 names from `../utils/googleCalendarClient` and re-exports 24; only `pushGenericTasksToGoogleCalendar` is used locally | One direct `export { ... } from '../utils/googleCalendarClient'`; import only the local push helper |
| 2 | Animal CSV keys and headers defined twice | `src/app/animalCsvConfig.ts:46-168` (import mapping) and `:266-286` (headers) repeat the same 19 keys, `name`/`Animal Name` at 48-49 and 267 through `notes` at 164-166 and 285 | Define `ANIMAL_CSV_FIELDS` once at 46 and derive both mappings |
| 3 | Repeated shared-code exporter reasons | `src/app/moduleSharedCode.ts:96,101,106,125,130` repeat the same exporter reason; `keptBy` repeats at `:97,102,107,126,131` | One shared entry/constant; reuse the wording at `:96-97` |
| 4 | Sex alias normalization | `src/app/animalProfileSchema.ts:29-55` (`normalizeAnimalSex`) repeats aliases in `src/domain/models/helpers.ts:302-330` (`normalizeBiologicalSex`) and the richer `src/domain/importers/pedigreeImportEngine.ts:314` (`normalizeSexLoose`); the app copy misses aliases such as `hob`, `tom`, `stud`, `queen`, `bitch` | Keep `normalizeSexLoose` (move it beside the model helper if app cannot import importers) and delegate |
| 5 | Route visibility rule | `src/app/ModuleHider.ts:169-173` (`isRouteVisibleIn`) duplicates the owner/shell/hidden rule in `src/app/moduleHiderIds.ts:615-626` (`isRouteVisibleWithHidden`) | Keep leaf `isRouteVisibleWithHidden`; make the app wrapper delegate to it |
| 6 | Task-to-ICS builder | `src/app/pedigreeTasksIcsFeed.ts:37-67` is a second task-to-ICS builder; the shipped one is `buildIcsCalendarForTasks` at `src/domain/calendarExport.ts:336` (shows, alarms, settings) | Keep the domain builder (`calendarExport.ts:336`); the app copy is a Section 2 remove candidate |
| 7 | App shortcut and footer hint tables | `src/App.tsx:504-522` (`shortcutMap`) and `:705-723` (`footerHints`) repeat route/key/label rows; footer omits economics and differs in labels | Keep `shortcutMap` and derive the filtered footer hints from it |
| 8 | App herd navigation branch | `src/App.tsx:527-538` repeats the picker/single-species logic in `:689-703` (`handlePrimaryNavClick`) | Keep `handlePrimaryNavClick` and call it from the shortcut branch |
| 9 | Safe-area CSS rules | `src/index.css:481-491` (`.safe-area-inline`) and `:499-509` (`.safe-area-header`) have identical declarations and media query; both classes are used at `src/App.tsx:773,880` | One combined selector |
| 10 | `kb-sheet` selector list copied, fallback diverged | `src/index.css:570-577` repeats at `:666-675` and in the fallback at `:752-768`; fallback omits `.kb-sheet-85vh`, used at `src/components/AdminScreen.tsx:531` and `src/components/AdminWorkflowsScreen.tsx:173` | Use the full selector list at `:570-577` in all three places |
| 11 | Port headers and storage re-exports | 17 `src/app/ports/*.ts` headers repeat "The browser implementation stays in `src/storage`…"; 17 ports re-export storage (16 `export *` plus `webSqliteMaintenance.ts:14` `export { purgeStaleBrowserCaches }`) | Keep the sentence once in `src/app/ports/README.md`; use `cloudAppFolderSync.ts:1-15` as the concise header model |
| 12 | Injectable `activePort` block | `src/app/ports/diagnostics.ts:109-124`, `imageOptimizer.ts:35-50`, `reminders.tsx:98-113`, `incomingFile.tsx:358-373` repeat the get/set/reset `activePort` block and private context | Use `imageOptimizer.ts:35-50` as the template or one shared helper |
| 13 | Browser storage-estimate guard | `src/app/ports/storageStress.ts:90-103` (`readUsageBytes`) repeats the guard in `:104-120` (`readStorageEstimate`) | Keep `readStorageEstimate` and have `readUsageBytes` call it |
| 14 | Shared-file intake chain | `src/app/ports/incomingFile.tsx:288-290` and `:323-325` repeat `collectSharedTargetFiles().then(... deliverLaunchedWebFile)` | Keep one helper based on the `:288-290` copy |
| 15 | Changelog hidden-term scan | `src/app/moduleChangelog.ts:324-338` (`analyzeChangelog`) and `:380-389` (`applyChangelogFixes`) repeat the same scan loop | Extract one helper from the `analyzeChangelog` structure (`:324-338`) |
| 16 | Route head descriptions | `src/app/routeHeadMetadata.ts:43-68` repeats 15 descriptions from `scripts/prerender.ts:57-223` (`PRERENDERED_PAGE_COPY`); guarded by `routeHeadMetadata.test.ts` | Make the prerender copy module (or a shared copy module) the single source and import it from metadata |
| 17 | Test source scanners | `src/app/__tests__/adminQuickAddHiding.test.ts:30-48`, `storageStressHiding.test.ts:27-45` and `simulateErrorsHiding.test.ts:26-44` copy `sourceFiles`/`importersOf` | Keep `storageStressHiding.test.ts:27-45` |
| 18 | Test bridge fixtures | `src/app/__tests__/pedigreeAppWiringHooks.test.ts:142-173` and `pedigreeAppWiringRefusals.test.ts:141-172` copy `capabilities`/`makeBridge` | Keep `pedigreeAppWiringRefusals.test.ts:141-172` (supports the OPFS override) |
| 19 | Test config helpers | `src/app/__tests__/moduleHider.test.ts:20-25` (`configWithHidden`) duplicates `:31-38` (`configWithStatus`) | Keep `configWithStatus` |

### 2. Files nothing references and no reader needs — 2 test-only files

| File | What it is | Proof nothing production points at it |
| --- | --- | --- |
| `src/app/pedigreeTasksIcsFeed.ts` | Second task-to-`.ics` adapter. Its own header (`:9-20`) says only tests load it and the shipped feed is `buildIcsCalendarForTasks`; `src/app/README.md:35` says "Tested, but no screen calls it yet" | `git grep -n -E 'pedigreeTasksIcsFeed\|buildPedigreeTasksIcsFeed' -- ':!docs'` returns its own declaration (`:37`) and test import `src/domain/__tests__/alpha3ModularWiring.test.ts:56` (call at `:605`), plus prose only (`src/app/README.md:32,35`, `src/app/pedigreeAppWiring.ts:466`, `EXTRACTION_INVENTORY.md:781`, `MODULES.md:346`). Zero production or script imports |
| `src/app/pedigreeOcrSummary.ts` | OCR field-summary rules over `@features/ocr-parser`; comments (`:10-17`, `src/app/pedigreeAppWiring.ts:470-472`, `src/app/README.md:46`) claim a scan-click loader | `git grep -n -E 'pedigreeOcrSummary\|extractPedigreeOcrSummary' -- ':!docs'` returns its own declaration (`:48`) and test imports `src/app/__tests__/bridgeDiagnosticDelivery.test.ts:27` (call at `:156`) and `src/domain/__tests__/alpha3ModularWiring.test.ts:55` (call at `:640`), plus prose. Zero production or script imports; the real scanner panel imports the domain parser directly at `src/components/PedigreeOcrScannerPanel.tsx:30-35` |

Note: `src/app/adminDocs/RUN_RULES.md`, `RUN_PERMISSIONS.md` and `SOURCES_AND_TRAPS.md` are not raw-imported by app code (`src/components/AdminScreen.tsx:36-38` imports only the other three admin docs), but they are referenced by `docs/README.md` / `decisions.json`, so they are not zero-reference files and are not in the table.

### 3. Tests that prove nothing a reader would miss — 17 tests

| # | Test (file:line) | Weak assertion line | Source line it would have caught | Why a reader would not miss it |
| ---: | --- | --- | --- | --- |
| 1 | `src/app/__tests__/pedigreePdfActionsRefusals.test.ts:172` (`prefers the explicit print-option logo over the settings logo`) | `:180` download call count only | `src/app/pedigreePdfActions.ts:50-55` logo selection | Never inspects the logo; `pedigreePdfActions.test.ts:94-115` already checks the option logo and 360 raster |
| 2 | `pedigreePdfActionsRefusals.test.ts:183` (`skips the logo when the breeder logo is hidden`) | `:191` download call count only | `src/app/pedigreePdfActions.ts:50-55` hidden-logo branch | Same; `pedigreePdfActions.test.ts:117-132` checks hidden and empty logos |
| 3 | `pedigreePdfActionsRefusals.test.ts:266` (`accepts the settings logo, the explicit option logo and a hidden logo`) | `:272-275`, `:284-287`, `:296-299` only `expect.any(Uint8Array)` | `src/app/pedigreePdfActions.ts:97-105` certificate logo branches | Checks only that a PDF downloaded; `pedigreePdfActions.test.ts:222-252` checks explicit, default and hidden logo choices |
| 4 | `pedigreePdfActionsRefusals.test.ts:417` (`skips the header logo and honours the explicit option and settings logos`) | `:424-451` only `expect.any(Uint8Array)` | `src/app/pedigreePdfActions.ts:159-168` blank header/logo branches | Same; `pedigreePdfActions.test.ts:155-178` checks header and logo behaviour |
| 5 | `src/app/__tests__/pedigreeAppWiringRefusals.test.ts:287` (domain storage adapter branches) | `:290,298,301` `.toBeDefined()` | `src/app/pedigreeAppWiring.ts:235-247` branch selection | All three branches could return the default adapter and still pass |
| 6 | `pedigreeAppWiringRefusals.test.ts:495` (iOS native storage route) | `:507` `.toBeDefined()` | `src/app/pedigreeAppWiring.ts:240-245` native backing branch | The native branch could be skipped and the test still passes |
| 7 | `src/app/__tests__/hiddenOmissionPlan.test.ts:129` (owner cascade) | `:134-136` `owned.every(...)` | `src/app/moduleHiderIds.ts:752-760`; payload map `:283-286` has only `ocr-parser` | `hiddenBuildPayloads(['admin'])` is always `[]` today, so the test is vacuous |
| 8 | `src/app/__tests__/clockWarningWords.test.ts:28` (clock anchor search) | `:29-30` `start > -1`, `end > start` | `src/App.tsx:1319,1352` comment anchors | The next tests (`:33,37,43`) slice and assert the same block, so they already fail if an anchor disappears |
| 9 | `src/app/__tests__/devHmrClientStub.test.ts:69` (style helpers not no-ops) | `:70-72` source regex | `src/app/devHmrClientStub.ts:31,41` helper declarations | Behaviour is already evaluated at `:36-52`; this only pins exact source formatting |
| 10 | `src/app/__tests__/rescuePrecache.test.ts:71` (Kim ruling in ceiling reasons) | `:83-85` `/Kim/`, `/2026-12-17/`, `/ADMIN-DEV-BULLETPROOF-1/` | `scripts/chunk-budget.json:56,71` reason prose | Only matches explanatory prose; no precache behaviour |
| 11 | `rescuePrecache.test.ts:88` (Bea Back Up Now ruling) | `:97-100` `/BACKUP-NOW-1/`, `/Bea/` and date | `scripts/chunk-budget.json:56,71` reason prose | Same; only prose in the budget file |
| 12 | `src/app/__tests__/storageStressSites.test.ts:27` (outside tools list) | `:32` `site.url.startsWith('https://')` | `src/app/adminDocs/storageStressSites.json:1-27` | No reachability check; a dead URL passes, contradicting the header's "real link" claim (`:5`) |
| 13 | `storageStressSites.test.ts:36` (full sentences) | `:38-42` capitalization and final period | `src/app/adminDocs/storageStressSites.json:9-26` copy | Static copy style only |
| 14 | `storageStressSites.test.ts:46` (hand-back warning) | `:47-48` notice capitalization and `device` | `src/app/adminDocs/storageStressSites.json:4` notice | Static text only; no page or link behaviour |
| 15 | `src/app/__tests__/incomingFilePortArms.test.tsx:94` (over-limit native payload) | `:108-115` null, no `atob`, log message | `src/app/ports/incomingFile.tsx:98-112` guard | Exact duplicate of `src/app/ports/__tests__/incomingFilePort.test.ts:444-458` |
| 16 | `src/app/ports/__tests__/incomingFilePort.test.ts:640` (injected port reset) | `:649-653` previous/default/get/reset | `src/app/ports/incomingFile.tsx:358-373` active port block | Duplicates the earlier test at `:113-124` in the same file; no extra behaviour |
| 17 | `src/app/__tests__/adminModuleReference.test.ts:158` (legend copy) | `:161-165` legend substring checks | `src/app/adminModuleReference.ts:681-690` legend constants | Checks data strings, not rendering; `src/components/__tests__/moduleReferenceScreen.render.test.tsx:123,128` already checks the rendered legend |

Weak lines inside otherwise useful tests (not counted above): `src/app/__tests__/hiddenOmissionPages.test.ts:78` asserts `missing.length === 0` for an array the test computed at `:72`, while `:77` already asserts one failure; `src/app/__tests__/hiddenAuditBuild.test.ts:27` asserts `ids` is not the same array object as `HIDDEN_MODULE_IDS`, while `:26` already asserts it is `[]`.

### 4. Stale or contradictory statements in the chunk — 17 statements

| # | Where (file:line) | Statement (quote) | Truth in the repo |
| ---: | --- | --- | --- |
| 1 | `src/app/adminDocs/AGENT_EXPECTATIONS.md:7,9,13,23` | "`docs/agent/state/REMAINING_WORK.md` is the queue. It counts every open plan file in `docs/plans/`"; "`npm run plans:index -- --write`"; "`npm run verify:remaining-work`"; "`npm run plans:claim -- claim`" | `docs/agent/state/REMAINING_WORK.md:10-14`: plans live in `AskKim/staging` `plans/`, claims go on the wire, "This page is a signpost, not a plan and not a queue." `docs/agent/rules/WORK_ORDER_PROTOCOL.md:8,18` agrees. `package.json` has no script matching `plan` or `remaining`; `docs/plans/` tracks only `suggestions-backlog.md` |
| 2 | `src/app/adminDocs/RUN_RULES.md:3,8,10` | "A run takes one open plan from `docs/plans/`"; "`docs/plans/claims/` for who holds each one"; "`RUN_PERMISSIONS.md` is the next block down" | Plans and claims live in `AskKim/staging` `plans/` and claims on the wire (`REMAINING_WORK.md:10-14`, `WORK_ORDER_PROTOCOL.md:8,18`). `src/components/AdminScreen.tsx:36-38,148-155,372` raw-imports only `AGENT_EXPECTATIONS.md`, `PRE_RELEASE_DEVICE_VERIFICATION.md` and `PROJECT_RULES.md`, so Admin never renders `RUN_PERMISSIONS.md` |
| 3 | `src/app/adminDocs/PROJECT_RULES.md:4` | "A plan file is taken with `npm run plans:claim -- claim`" | Same truth: staging plans, wire claim (`WORK_ORDER_PROTOCOL.md:8,18`); no `plans:claim` script in `package.json` |
| 4 | `src/app/adminModuleReference.ts:104` | "`AppModuleId` is derived from the two id lists in `./appConfig`" | No `src/app/appConfig.ts`; the id lists are in `src/app/moduleHiderIds.ts` (`FRAMEWORK_MODULE_IDS`, `CONTENT_MODULE_IDS`), re-exported by `src/app/ModuleHider.ts` |
| 5 | `src/app/adminModuleReference.ts:237` | "the `.ics` builder code stays with the boot wiring that imports it" | `src/app/pedigreeAppWiring.ts:466-468`: "Nothing on the boot path imports the feature now." The shipped builder is `buildIcsCalendarForTasks` at `src/domain/calendarExport.ts:336`; `src/app/pedigreeTasksIcsFeed.ts:9-20` has no screen caller |
| 6 | `src/app/adminModuleReference.ts:134`; `src/app/moduleHiderIds.ts:368` | "The guides are not written yet" | `src/components/HelpDocumentationModal.tsx:49-55` defines `KEEPER_HELP_DOCS` with seven drafted docs; its comment says "The modal does not render them yet and keeps its honest notice." Drafted, not absent; not rendered yet |
| 7 | `src/app/README.md:46`; `src/app/pedigreeOcrSummary.ts:14`; `src/app/pedigreeAppWiring.ts:470-472` | "load it at the click that runs a scan" | No production file imports `pedigreeOcrSummary.ts`; only tests do (Section 2). The real panel `src/components/PedigreeOcrScannerPanel.tsx:30-35` imports the domain parser directly |
| 8 | `src/app/README.md:85` | "Nothing imports `app` except `src/hooks` and `src/components`." | `src/sw.ts:42` imports `./app/moduleHiderIds`; `src/App.tsx:43-45` imports `@app/ModuleHider`, `@app/pedigreeAppWiring` and `@app/PlatformBridgeContext` |
| 9 | `src/app/ports/README.md:3-6,47-48` | "re-exports nothing from `src/storage`"; implementations "are injected through `PlatformBridgeContext`" | 17 ports re-export storage (16 `export *` plus `src/app/ports/webSqliteMaintenance.ts:14`); the four `activePort` ports hold module-level state, and no port imports `PlatformBridgeContext` |
| 10 | `src/sw.ts:16,192,307` | "twelve prerendered screen pages" / "the build emits twelve shells" | `src/domain/deepLinkRoutes.ts:16-32` has 15 `DEEP_LINKABLE_ROUTE_NAMES`; six are hidden in `src/app/moduleHiderIds.ts:179,182,184,188,194,199` (`growth`, `economics`, `reports`, `journal`, `shows`, `e-legs`), so the `visibleDeepLinkRoutes` filter at `scripts/prerender.ts:459` yields 9 pages today |
| 11 | `src/sw.ts:373-391` | Comment and route for `improvement-registry-*.js` / `rationales-*.js` diagnostics chunks | No production source emits those chunks: `git grep -n -E 'improvement-registry\|rationales-' -- src` returns only `src/sw.ts` and `src/__tests__/serviceWorker.test.ts`. `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md:773` records their retirement on 2026-12-04 |
| 12 | `src/app/__tests__/adminModuleReference.test.ts:67` | "with `binder` hidden, \"Binder\" now sorts before \"Breeding\"" | The test hides `const hiddenId = 'breeding'` at `:55`; the comment names a different id from the fixture and test |
| 13 | `src/app/__tests__/moduleHider.test.ts:7` | "the shipped registry is all `active`" | The same file at `:51` asserts `MODULE_STATUS.admin === 'hidden'`; `src/app/moduleHiderIds.ts` marks six modules hidden |
| 14 | `src/app/__tests__/hiddenOmissionPages.test.ts:6-9,35` | "twelve prerendered pages"; "four tests, one per rule"; "The real 2026-12-13 shape: 132 precache entries" | The file has five `it` tests (`:60,64,71,81,89`); `ROUTES` has 10 entries (`:20-31`) and `PRECACHED` has 5 entries (`:35-41`) |
| 15 | `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx:12` | "Row D8 of `workorder-coverage-repo-sweep-2`" | `docs/agent/rules/COVERAGE.md:1302` says the plan "closed all eight of its ordered rows and was then deleted"; no such plan file remains in A3-5 |
| 16 | `src/app/__tests__/incomingFilePortArms.test.tsx:6-7` | "a native payload larger than the guard allows" is an arm "that the owning suite never reached" | `src/app/ports/__tests__/incomingFilePort.test.ts:444-458` already tests the over-limit payload, asserting null, no `atob` and the warning log; the new test at `:94-116` duplicates it |
| 17 | `src/app/__tests__/storageStressSites.test.ts:5` | "each row is a real link" | The only link check is `site.url.startsWith('https://')` at `:32`; a dead URL passes. No reachability check exists in the chunk |

### Broken-link recheck — R1's 12 occurrences, 8 targets

All 12 occurrences sit in `src/domain` files (R1's Section 4, not in R7's chunk); each was rechecked against `ac46a1d01` and repository history. **9 occurrences / 6 targets moved** to `AskKim/buffy`, **2 occurrences / 1 target were deleted**, and **1 occurrence / 1 target is a wrong relative link**.

| Target named in R1 | Occurrences (`file:line`) | Verdict | Right target / proof |
| --- | --- | --- | --- |
| `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` | 3 — `src/domain/exporters/exporterLabels.ts:10`; `src/domain/__tests__/exporterLabelsMatchFiles.test.ts:11`; `src/domain/__tests__/exporterFilenameLocalDate.test.ts:11` | **Moved** | `AskKim/buffy` `agent/archive/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` (Batch 6) |
| `docs/agent/findings/MESSY_DATA_2026-12-16.md` | 2 — `src/domain/__tests__/calendarImportMessy4.test.ts:10`; `src/domain/__tests__/calendarImportMessy6.test.ts:10` | **Deleted / retired** | No replacement; retired by `ea885b4aa`; absent from A3-5 and from the `AskKim/buffy` map |
| `COVERAGE_DARK_LINES.md` | 2 — `src/domain/__tests__/backupVaultMergeRefusals.test.ts:16`; `src/domain/__tests__/birthCalendarReportsEdges.test.ts:14` | **Moved** (bare name was also a wrong path) | `AskKim/buffy` `archive/agent/COVERAGE_DARK_LINES.md` (Batch 3); the old A3-5 path was `docs/archive/agent/COVERAGE_DARK_LINES.md` before `a2fe26cb8` |
| `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` | 1 — `src/domain/__tests__/ddRestore1.test.ts:6` | **Moved** | `AskKim/buffy` `agent/archive/state/DATA_DICTIONARY_2026-12-16.md` (Batch 13, `e8ade8730`) |
| `docs/agent/state/open-filter-and-calendar-picker-2026-12-16.md` | 1 — `src/domain/__tests__/calendarImportMatching.test.ts:505` | **Moved** | `AskKim/buffy` `agent/archive/state/open-filter-and-calendar-picker-2026-12-16.md` (Batch 13, `e8ade8730`) |
| `docs/agent/state/species-age-bounds-1-2026-12-19.md` | 1 — `src/domain/models/speciesAgeBounds.ts:10` | **Moved** | `AskKim/buffy` `agent/archive/state/species-age-bounds-1-2026-12-19.md` (Batch 18/20; A3-5 duplicate removed by `250d2611c`) |
| `docs/arba-breeds-and-varieties-2026.md` | 1 — `src/domain/arbaBreeds.ts:11` | **Moved** | `AskKim/buffy` `arba-breeds-and-varieties-2026.md` (Batch 5, `1d812481e` / `bc9db994a`) |
| `./binaryEncoding` | 1 — `src/domain/backupArchive.ts:126` | **Wrong link** | Actual module is `src/engine/binaryEncoding.ts`; it is imported at `src/domain/backupArchive.ts:32` from `@engine/binaryEncoding` |

**What needs Kim.** No decision is required for this report. The two test-only files and the duplicate groups are for a later fix round; the broken-link rows are in `src/domain`, outside this chunk, and were only classified here as asked. Nothing in the chunk or in `docs/agent/findings/` pictures was changed.
