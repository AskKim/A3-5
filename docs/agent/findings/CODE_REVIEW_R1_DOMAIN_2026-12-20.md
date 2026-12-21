SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Code review: domain chunk (R1), 2026-12-20

**Last-Edited Timestamp:** 2026-12-21

**State today (2026-12-21):** Five of the 18 duplicate groups are fixed by `e9fde26ad` (merge on `main`): species record count helpers, `createMissingSpeciesProfile`, `isValidYmdIso`, signed calendar-day difference adapters and ISO date parts/month shift. The test `src/domain/__tests__/duplicateCodeSingletons.test.ts` pins the five groups (describe `R1 duplicate code singletons`, test `keeps one implementation for each of the five fixed groups`). Groups 6–18, Section 2's two removable files, Section 3's low-value tests, Section 4's broken links and Section 5 remain as dated findings on the base `ac46a1d01`.

## PART 1 — FOR HUMANS

First report-only pass on Kim's optimization review, domain chunk `src/domain`. Baseline is fresh `origin/main` `ac46a1d01`, fetched 2026-12-20. The chunk holds **442 files**: 437 code files (175 production, 262 tests), 4 README files and 1 JSON data file, **5.33 MB** and **140,572 code lines**. No code or test was changed in this round.

### Counts at the top

| Section | Count |
| --- | --- |
| 1. Duplicate code | **18 groups** |
| 2. Files nothing needs | **3 test-only files** (2 remove candidates, 1 kept only for its guard test) |
| 3. Tests that earn nothing | **16 tests** |
| 4. Broken links and paths | **12 occurrences, 8 unique targets** |
| 5. Token cost for no gain | **17 items** |

No file in the chunk has zero inbound references. Three files are imported only by tests; two of those (a compatibility wrapper and an unused math module) should go, and one (`arbaIdentity.ts`) is kept only because its guard test earns a place. Duplicate code is the largest cost: four species-total helpers are implemented twice, six day-difference helpers repeat the same UTC-day arithmetic, and five PDF builders repeat the same object table.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Read-only scan of all 442 files under `src/domain` on `ac46a1d01`: import/reference graph across the tracked repo for Section 2; normalized function-body and repeated-block matching plus manual line reads for Sections 1, 3 and 5; path extraction with existence checks for Section 4; all 262 test files searched for tautological, duplicate and implementation-echo assertions. Paths are as found; line numbers are the baseline tips. No fix is proposed in this round.

### 1. Duplicate code — 18 groups

Rows 1–5 are fixed by `e9fde26ad` and pinned by `src/domain/__tests__/duplicateCodeSingletons.test.ts`; their file:line copies below are on the base `ac46a1d01`. Rows 6–18 are still open on that base.

| # | Duplicate group | Copies (file:line) | Copy a fix should keep |
| ---: | --- | --- | --- |
| 1 | Species record count helpers (4 pairs) | `countSpeciesTestingRecords`: `src/domain/models/helpers.ts:1214` and `src/domain/speciesRecordBreakdown.ts:267`; `countSpeciesTestingAnimals`: `helpers.ts:1331` and `speciesRecordBreakdown.ts:278`; `countAllSpeciesRecords`: `helpers.ts:1344` and `speciesRecordBreakdown.ts:291`; `countSpeciesNonTestingRecords`: `helpers.ts:1429` and `speciesRecordBreakdown.ts:302` | `speciesRecordBreakdown.ts` (richer per-kind breakdown; let `models/helpers.ts` delegate or re-export) |
| 2 | `createMissingSpeciesProfile` | `src/domain/importers/herdBossNormalization.ts:720`; `src/domain/importers/pedigreeImportEngine.ts:369` | `herdBossNormalization.ts:720` (fuller defaults and milestones; move beside `resolveSpeciesProfile`) |
| 3 | `isValidYmdIso` | `src/domain/breedingCalendar.ts:28`; `src/domain/models/helpers.ts:1566` | `models/helpers.ts:1566` (uses shared `YMD_DATE`) |
| 4 | Signed calendar-day difference (6 copies) | `src/domain/alerts.ts:62`; `src/domain/facilityBoard.ts:164`; `src/domain/scheduler.ts:111`; `src/domain/woolFiber.ts:216`; `src/domain/growthAnalytics.ts:196`; `src/domain/reportGenerators/reportHelpers.ts:16` | `facilityBoard.ts:164` plus its validated day-number helper; wrap differing invalid-input returns instead of blind replacement |
| 5 | ISO date parts and month shift (3 pairs) | `padIsoPart`: `src/domain/calendarImportMatching.ts:104` and `src/domain/importers/csvDateWindow.ts:27`; `parseIsoDateParts`: `calendarImportMatching.ts:108` and `csvDateWindow.ts:31`; `shiftIsoDateByMonths`/`shiftCsvDateByMonths`: `calendarImportMatching.ts:166` and `csvDateWindow.ts:50` | General names in `calendarImportMatching.ts` (move to a shared date helper or import from `csvDateWindow`) |
| 6 | `normalizeSexLoose` | `src/domain/importers/pedigreeOcrParser.ts:290`; `src/domain/importers/pedigreeImportEngine.ts:314` | `pedigreeImportEngine.ts:314` (exported version) |
| 7 | `isZipMagicBytes` | `src/domain/backupVault.ts:351`; `src/domain/backupArchive.ts:1003` | `backupVault.ts:351` (checks all PK variants, not only `PK`) |
| 8 | File slug sanitizer | `src/domain/breederShowcase.ts:113` (`sanitizeShowcaseFileSlug`); `src/domain/exporters/registry.ts:78` (`sanitizeFileSlug`) | `exporters/registry.ts:78` (general name and more callers) |
| 9 | Print ink colour clamp | `src/domain/binder.ts:82` (`ensurePrintSafeInkHex`); `src/domain/pedigreePrintStyles.ts:252` (`ensurePrintInkHex`) | `pedigreePrintStyles.ts:252` (next to `hexToPdfRgb`; move both to `themePalette.ts`) |
| 10 | `PREDEFINED_SPECIES_LOWER` set | `src/domain/onboarding.ts:60`; rebuilt inline at `src/domain/onboarding.ts:299`; `src/domain/backupStatus.ts:109` | One exported constant beside `PREDEFINED_SPECIES_PRESETS` in `models/speciesPresets.ts` |
| 11 | `escapeHtml` forwarding wrappers (4) | `src/domain/syncExportBuilders.ts:70`; `src/domain/binderSections.ts:136`; `src/domain/batchPrint.ts:297`; `src/domain/syncAndExports/thermalCageCard.ts:41` | Shared engine `escapeSafeHtml`; import it directly or keep one domain export |
| 12 | `renderAncestorCell` | `src/domain/syncExportBuilders.ts:217`; `src/domain/binderSections.ts:179`; `src/domain/batchPrint.ts:632` | `syncExportBuilders.ts:217` as base; extract one renderer with options (styling differs slightly) |
| 13 | PDF base object table | `src/domain/pdf/blankPedigreePdf.ts:291`; `src/domain/pdf/petBirthCertificatePdf.ts:258`; `src/domain/pdf/breedingCertificatePdf.ts:341`; `src/domain/pdf/pedigreePdf.ts:1081`; `src/domain/pdf/htmlDocumentPdf.ts:166` | One shared object builder in `pdf/pdfPrimitives.ts`, modeled on `htmlDocumentPdf.ts:166` |
| 14 | PDF theme RGB extraction | `src/domain/pdf/blankPedigreePdf.ts:72`; `src/domain/pdf/petBirthCertificatePdf.ts:79`; `src/domain/pdf/breedingCertificatePdf.ts:89`; `src/domain/pdf/pedigreePdf.ts:122` | One `pdfThemeColors(theme)` helper in `pedigreePrintStyles.ts` (already owns `hexToPdfRgb`) |
| 15 | Pedigree subject genetics header block | `src/domain/syncExportBuilders.ts:327`; `src/domain/binderSections.ts:248`; `src/domain/batchPrint.ts:690`; `src/domain/shareablePedigreeCard.ts:113`; `src/domain/pdf/pedigreePdf.ts:163` | `syncExportBuilders.ts:327` (full carrier options); extract one shared facts helper |
| 16 | Default HTML `metaTags` arrays | 21 arrays in 14 files; repeated examples: `src/domain/batchPrint.ts:589,802,963,1146,1202`; `src/domain/reportGenerators/exportFormats.ts:152`; `src/domain/syncAndExports/thermalCageCard.ts:148`; `src/domain/breederShowcase.ts:891` = `src/domain/shareablePedigreeCard.ts:414`; `src/domain/showDocuments.ts:271,478` = `src/domain/alternativeCertificates.ts:519,245` | One default helper beside `renderHtmlDocument`, with options for orientation and extra tags |
| 17 | `YYYY-MM-DD` date regex constants/literals | Named constants: `src/domain/alerts.ts:295`, `src/domain/showResults.ts:51`, `src/domain/facilityBoard.ts:144`, `src/domain/models/helpers.ts:186`, `src/domain/models/animalEditorGuards.ts:20`, `src/domain/judgeNotebook.ts:41`; inline copies include `breedingCalendar.ts:29`, `taskMaster.ts:282,286`, `workspaceBackupParsing.ts:60` | `YMD_DATE` in `models/helpers.ts:186` (or a small `isYmdDate` helper) |
| 18 | Line-hit scanner skeleton and `MAX_LINE_TEXT` | `src/domain/coldStoreGlossary.ts:50,52,96`; `src/domain/namingPolicy.ts:30,32,45` | `coldStoreGlossary.ts:96` scan loop; extract one shared `findLineHits` helper and keep rule predicates local |

### 2. Files nothing needs — 3 test-only files (2 to remove)

| File | Kind | Evidence | Verdict |
| --- | --- | --- | --- |
| `src/domain/importers/universalPedigreeImporter.ts` | 22-line compatibility re-export | 0 imports from non-test files; 0 script/package/workflow references; imported only by 15 test files (13 domain tests and 2 component tests). Header lines 15-17 say it is kept only for existing test imports; `src/domain/importers/README.md:31` says the app graph does not reach the reader through it. | **Remove wrapper**; repoint the 15 test imports to `csvPedigreeImporter.ts` |
| `src/domain/crossbreedFractions.ts` | 403-line pure math module | 0 production/script/config references; only `src/domain/__tests__/crossbreedFractions.test.ts:22` imports it; all 8 exports have 0 hits outside the module and its test; only README/decision/inventory mentions. Comments at `syncExportBuilders.ts:188` and `pedigreePdf.ts:172` say crossbreed naming is hidden. | **Remove module and its 21-test suite** |
| `src/domain/arbaIdentity.ts` | 34-line constants and rule sentence | 0 production/script/config references; only `src/domain/__tests__/arbaIdentityFields.test.ts:24` imports it; named only by `src/domain/README.md:16`, wire, and generated inventories. Its 7 tests guard hideable-module reachability and vault/export round-trips. | **Keep only for the guard test**, or inline the constants into the test |

Not listed: `src/domain/milestones.ts` is imported only by its own test, but `src/domain/humanAttentionRegister.ts:114` and `scripts/verify-human-register.ts` read it as an evidence anchor, and `scripts/merge-integrity.json` pins it. `src/domain/adminSeenLog.json` is read from `src/components/LostAndFoundPage.tsx:38` through a `?raw` import.

### 3. Tests that earn nothing — 16 tests

| # | File:line | Test | Proof line | Why it earns nothing |
| ---: | --- | --- | --- | --- |
| 1 | `src/domain/__tests__/regenAgentConfig.test.ts:288` | measures exactly the scoped files the gate checks | `:291 expect(FINDINGS_SCOPED).toEqual(SCOPED_RULES.map((rule) => rule.path));` | Source `scripts/regen-agent-config.ts:137` defines `FINDINGS_SCOPED` with that exact expression; `:292` repeats the length already implied by equality. |
| 2 | `src/domain/__tests__/pedigreeDepthRules.test.ts:42` | stops a QR code at three generations | `:43 expect(PEDIGREE_QR_GENERATIONS).toBe(3);` | Source `src/domain/pedigreeDepthRules.ts:39` is `export const PEDIGREE_QR_GENERATIONS = 3;`; only reads back the literal. |
| 3 | `src/domain/__tests__/teamWirePerAuthor.test.ts:53` | signs seven short names, casey and dana included, plus the shared chats file | `:54 expect(WIRE_AUTHORS).toEqual([...]);` | Source `scripts/lib/teamWire.ts:44` defines the same roster; no behavior is exercised. |
| 4 | `src/domain/__tests__/teamAskPerAuthor.test.ts:59` | signs seven short names, casey and dana included | `:60 expect(ASK_AUTHORS).toEqual([...]);` | Source `scripts/lib/teamAsk.ts:55` is `export const ASK_AUTHORS = PERSON_AUTHORS;`; copies the same roster. |
| 5 | `src/domain/__tests__/scriptsExtractionPackages.test.ts:41` | lists the aliased layers and every tree the rehearsal copies | `:42-43 expect(EXTRACTION_LAYERS)... / expect(EXTRACTION_TREES)...` | Source `scripts/lib/extraction-packages.ts:24-36` literally defines these arrays; the test repeats the literals. |
| 6 | `src/domain/__tests__/deepLinkRoutes.test.ts:13` | accepts every advertised route name | `:15 expect(resolveDeepLinkableRouteName(name)).toBe(name);` | Loops over `DEEP_LINKABLE_ROUTE_NAMES` and checks the resolver returns the same item from that same array (`src/domain/deepLinkRoutes.ts:53`). |
| 7 | `src/domain/__tests__/deepLinkRoutes.test.ts:19` | keeps the advertised screens in workspace order | `:20 expect(DEEP_LINKABLE_ROUTE_NAMES).toEqual([...]);` | Full literal copy of the exported constant in `src/domain/deepLinkRoutes.ts:17-33`; no behavior exercised. |
| 8 | `src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts:41` | shows the corruption the guard prevents: a NaN date is unreadable downstream | `:44 expect(Number.isNaN(diffCalendarDaysIso('2026-01-15', 'NaN-NaN-NaN'))).toBe(true);` and `:46 expect(addDaysIso('2026-01-15', Number.NaN)).toBe('');` | `:46` repeats the assertion already made at `:17`; `:44` only proves `Number.isNaN` on a literal invalid string. |
| 9 | `src/domain/__tests__/calendarImportApply.test.ts:248` | reads the status from the title, not from the write site | `:249 expect(calendarTitleBreedingStatus('RAB - bred Buck x Dam')).toBe('Bred');` | Same `calendarTitleBreedingStatus` cases are already pinned in `calendarImportMatching.test.ts:107-114`; this test adds no branch. |
| 10 | `src/domain/__tests__/routePaths.test.ts:29` | names the legacy segment a prerender has to keep serving | `:30 expect(legacyRouteSegments()).toEqual([{ name: 'importExport', legacy: 'importExport' }]);` | `legacyRouteSegments()` maps keys of the one-entry `ROUTE_PATH_SLUGS` literal (`src/domain/routePaths.ts:37-44,51-55`); expected value is the visible constant with itself. |
| 11 | `src/domain/__tests__/conflictResolver.test.ts:38` | builds the documented selection key | `:39 expect(makeConflictSelectionKey('a1', 'name')).toBe('a1::name');` | Only checks the visible one-line join format from `src/domain/importers/conflictResolver.ts:89-94`; other tests exercise the selection map that depends on it. |
| 12 | `src/domain/__tests__/pdfDocument.test.ts:61` | produces a single deterministic byte sequence for the same objects | `:62 expect(Array.from(assemblePdfDocument(objects))).toEqual(Array.from(assemblePdfDocument(objects)));` | Compares one call's output only to the same call on the same objects; xref/order tests at `:21-56` cover the real output. |
| 13 | `src/domain/__tests__/modelsNormalizers.test.ts:518` | passes non-Born statuses through untouched | `:519 expect(formatBreedingStatusForSpecies('Bred')).toBe('Bred');` | Source `src/domain/models/helpers.ts:374` is `if (status !== 'Born') return status;`; the same pass-through branch is already asserted with `'Planned'` in `modelsHelpers.test.ts:147`. |
| 14 | `src/domain/__tests__/modelsNormalizers.test.ts:541` | falls back to Birth when the profile has no label | `:542 expect(formatBreedingStatusForSpecies('Born')).toBe('Born');` | Source `src/domain/models/helpers.ts:374-385` visibly returns `'Born'` for `'Born'` with no matching label. |
| 15 | `src/domain/__tests__/arbaBreeds.test.ts:20` | holds every rabbit and cavy breed from the guide | `:21 expect(Object.keys(ARBA_RABBIT_BREEDS)).toHaveLength(53);` | Only asserts the number of keys in an exported literal table; it never checks a breed name, variety or suggestion behavior. |
| 16 | `src/domain/__tests__/binaryEncoding.test.ts:25` | round-trips UTF-8 strings with native TextEncoder/TextDecoder | `:28 expect(bytesToUtf8String(bytes)).toBe(s);` | Under native globals the helpers are one-line wrappers over `TextEncoder`/`TextDecoder` (`src/engine/binaryEncoding.ts:31-36,80-84`); the next test `:32-54` already covers the pure RFC 3629 fallback. |

### 4. Broken links and paths — 12 occurrences, 8 targets

All 4 README files under `src/domain` resolve every Markdown and relative link; all A3-5 GitHub URLs resolve. The broken references are bare paths in comments and test headers.

| Target | Occurrences (`file:line`) | Proof / destination |
| --- | --- | --- |
| `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` | 3 — `src/domain/exporters/exporterLabels.ts:10`; `src/domain/__tests__/exporterLabelsMatchFiles.test.ts:11`; `src/domain/__tests__/exporterFilenameLocalDate.test.ts:11` | Missing in A3-5; in `AskKim/buffy` `agent/archive/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` (Batch 6) |
| `docs/agent/findings/MESSY_DATA_2026-12-16.md` | 2 — `src/domain/__tests__/calendarImportMessy4.test.ts:10`; `src/domain/__tests__/calendarImportMessy6.test.ts:10` | Missing in A3-5; no buffy map row; retired |
| `COVERAGE_DARK_LINES.md` | 2 — `src/domain/__tests__/backupVaultMergeRefusals.test.ts:16`; `src/domain/__tests__/birthCalendarReportsEdges.test.ts:14` | Bare moved name; real page is `AskKim/buffy` `archive/agent/COVERAGE_DARK_LINES.md` (Batch 3) |
| `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` | 1 — `src/domain/__tests__/ddRestore1.test.ts:6` | Missing in A3-5; in `AskKim/buffy` `agent/archive/state/DATA_DICTIONARY_2026-12-16.md` (Batch 13) |
| `docs/agent/state/open-filter-and-calendar-picker-2026-12-16.md` | 1 — `src/domain/__tests__/calendarImportMatching.test.ts:505` | Missing in A3-5; in `AskKim/buffy` `agent/archive/state/open-filter-and-calendar-picker-2026-12-16.md` (Batch 13) |
| `docs/agent/state/species-age-bounds-1-2026-12-19.md` | 1 — `src/domain/models/speciesAgeBounds.ts:10` | Missing in A3-5; in `AskKim/buffy` `agent/archive/state/species-age-bounds-1-2026-12-19.md` (Batch 20) |
| `docs/arba-breeds-and-varieties-2026.md` | 1 — `src/domain/arbaBreeds.ts:11` | Missing in A3-5; in `AskKim/buffy` `arba-breeds-and-varieties-2026.md` (Batch 5) |
| `./binaryEncoding` | 1 — `src/domain/backupArchive.ts:126` | Wrong relative path; actual module is `src/engine/binaryEncoding.ts`, imported at `backupArchive.ts:32` from `@engine/binaryEncoding` |

### 5. Token cost for no gain — 17 items

| # | Area | Evidence | Why it costs tokens / suggested action |
| ---: | --- | --- | --- |
| 1 | Long file, 1,600+ lines | `src/domain/models/helpers.ts` (1,622 lines, 82 exports, 340 comment lines); `src/domain/sampleData.ts` (1,613 lines, 132 declarations, 2 exports) | Two grab-bag files: helper families in `helpers.ts`; sample generator/data in `sampleData.ts`. Split by dates, weights, species, snapshots, and sample builder. |
| 2 | Long file, 1,230-1,414 lines | `src/domain/binderSections.ts` 1,414; `src/domain/backupArchive.ts` 1,321; `src/domain/workspaceBackupParsing.ts` 1,314; `src/domain/batchPrint.ts` 1,230; no section comments; `workspaceBackupParsing.ts:20` is one 1,499-character import line | Template builders and parser families need paging; split binder page kinds, archive pack/unpack, entity readers, and batch print formats. |
| 3 | Long file, 1,000-1,186 lines | 14 production files: `humanAttentionRegister.ts` 1,186; `pdf/pedigreePdf.ts` 1,124; `healthReference.ts` 1,097; `syncAndExports.ts` 1,095; `importers/pedigreeImportEngine.ts` 1,089; `backupVaultMerge.ts` 1,086; `calendarExport.ts` 1,079; `carrierGenetics.ts` 1,062; `exporters/registry.ts` 1,060; `clientCrm.ts` 1,057; `growthAnalytics.ts` 1,049; `economicsLedger.ts` 1,042; `dataHealthCheck.ts` 1,032; `genetics/speciesSpecs.ts` 1,029; no section comments | Each is over 1,000 lines with no section markers; a reader must page to find one declaration. Split by cohesive family. |
| 4 | Long file, 888-999 lines | `animalConflicts.ts` 992; `pedigreeAnalytics.ts` 957; `judgeNotebook.ts` 946; `breederShowcase.ts` 917; `pedigreeCalculator.ts` 897; `alerts.ts` 896; `syncExportBuilders.ts` 895; `arbaBreeds.ts` 888 | Eight more production files near 1,000 lines; split on next edit, especially static tables and HTML builders. |
| 5 | Long tests | 12 test files 701-1,141 lines: `domainEngineResiduals.test.ts` 1,141; `reportGenerators.test.ts` 1,010; `mergeTrain.test.ts` 1,007; `syncAndExports.test.ts` 1,007; `syncAndExportsBacklog.test.ts` 1,003; plus 7 more from 701-921 | Five test files exceed 1,000 lines; page-sized suites make duplicate coverage hard to see. Split by behavior and remove duplicates. |
| 6 | Copied comment paragraph | Identical 4-line header at lines 8-11 in all 9 `src/domain/reportGenerators/reports/*.ts` files | Repeated ~360-character paragraph × 9, about 3,240 characters. Replace with one short line or state it once. |
| 7 | Repeated prototype comment block | `CROSS-PLATFORM MIGRATION GUARDRAIL:` + `100% pure TypeScript...` in 67 production files, e.g. `breedingCalendar.ts:11`, `binder.ts:10`, `qrCode.ts:15`, `cloudAppFolderSync.ts:22`, `importers/conflictResolver.ts:11` | Two-line boilerplate repeated 67 times. State once in `src/domain/README.md` or a shared header rule. |
| 8 | Copied JSDoc + duplicated functions | `src/domain/models/helpers.ts:1210-1213` vs `src/domain/speciesRecordBreakdown.ts:263-266`; also `:1327-1330` vs `:274-277` and `:1425-1428` vs `:298-301` | Three identical JSDoc blocks and matching count functions; keep one copy and re-export. |
| 9 | Copied long README text | `src/domain/backupArchive.ts:542-553` and `:967-978` | Two 12-line copies of the same backup `README.txt` content (1,075 and 1,051 raw chars, identical after trim). Extract one constant/helper. |
| 10 | Copied PDF boilerplate | Page dictionary lines in `pdf/blankPedigreePdf.ts:297`, `pdf/petBirthCertificatePdf.ts:264`, `pdf/breedingCertificatePdf.ts:347`, `pdf/pedigreePdf.ts:1067,1095`; font objects in `blankPedigreePdf.ts:300-302`, `petBirthCertificatePdf.ts:267-269`, `breedingCertificatePdf.ts:350-352`, `pedigreePdf.ts:1104-1108` | Same 162-character page object and font object strings copied into four exporters; build once in `pdf/pdfDocument.ts`. |
| 11 | Copied print HTML/CSS shell | `:root, html, body` at `breederShowcase.ts:774`, `shareablePedigreeCard.ts:263`, `alternativeCertificates.ts:146,380`; black-ink variants `stockSheetPrint.ts:187`, `breedingTickSheetPrint.ts:233`; viewport meta at `economicsLedger.ts:1038`, `breederShowcase.ts:892`, `showDocuments.ts:272,479`, `shareablePedigreeCard.ts:415`, `alternativeCertificates.ts:246,520` | Same CSS and meta tags pasted across 6 print/HTML files; use one shared print shell constant/helper. |
| 12 | Copied test fixtures | `makeTask` defined 8 times: `alerts.test.ts:25`, `facilityBoard.test.ts:31`, `breedingCalendarArms.test.ts:37`, `taskListPrint.test.ts:31`, `scheduler.test.ts:14`, `tasksScreenPrint.test.ts:21`, `calendarExport.test.ts:24`, `syncAndExportsBacklog.test.ts:132`; `makeCage` 4 times: `alerts:400`, `facilityBoard:17`, `bench:15`, `syncAndExportsBacklog:93`; 1×1 PNG data URI 14 times in 12 files | Repeated fixture builders and data URIs across test files; move to one shared test fixture module. |
| 13 | Repeated literal URL | `src/domain/feedManufacturerDirectory.ts:46,94,126,158,174,190` | Same FDA recalls URL repeated 6 times; extract `RECALL_WATCH_URL` constant. |
| 14 | Repeated long evidence literals | `src/domain/humanAttentionRegister.ts`: Reports note at 660,679,701,723,744,766,785; same KEEPER_WALK path at 664,686,708,730,751,770,792; Shows note 6× at 440-516; Herd note 5× at 548-612 | Same notes/paths pasted per row in a 76,847-byte file; use shared evidence constants or a row factory. |
| 15 | Overlong physical lines | 25 lines >400 chars in 9 files; worst: `workspaceBackupParsing.ts:20` 1,499 chars, `humanAttentionRegister.ts:871` 927, `tasksScreenPrint.ts:185` 788, `importers/herdBossSecondaryAndPhotos.ts:563` 566, `syncExportBuilders.ts:591` 565 | Overlong import lists and inline strings are hard to read, diff and review; split imports and extract template fragments. |
| 16 | Copied slot-map block | 4-line `slotMap` construction in `syncExportBuilders.ts:175`, `binderSections.ts:172`, `batchPrint.ts:330`, `breederShowcase.ts:357`, `shareablePedigreeCard.ts:108`, `pdf/pedigreePdf.ts:155` | Same 129-character block in 6 production files; use one `buildPedigreeSlotMap(slots)` helper. |
| 17 | Copied workspace slug default | 4-line block in `binder.ts:177`, `csvExport.ts:82`, `batchPrint.ts:267`, `syncAndExports.ts:488` | Same 147-character block (`workspaceName` trim plus `my workspace` default); extract one shared helper. |

No fixes were made in this round. Later, `e9fde26ad` fixed the Section 1 rows 1–5 (pinned by `src/domain/__tests__/duplicateCodeSingletons.test.ts`). Follow-up work should start with the remaining duplicate groups and Section 2's two removable files, then remove the low-value tests in Section 3.
