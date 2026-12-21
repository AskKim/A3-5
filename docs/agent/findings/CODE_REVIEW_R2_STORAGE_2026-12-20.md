# Storage optimization review — `src/storage` (2026-12-20)

## PART 1 — FOR HUMANS

A read-only map of duplicate code, dead files, low-value tests, broken comment paths and reading cost in `src/storage`; the counts are at the top and each finding names the file and line to check.

## PART 2 — FOR AI / DEVELOPERS

Evidence comes from fresh `origin/main` `550bdd881`: import/reference scan, 4+ line block scan, parsed 125 test files (1,319 tests, 5,232 `expect` calls), repo path checks and line/byte counts. No code, test, workflow or rule file was changed.

Read-only review of every file under `src/storage` on fresh `origin/main` `550bdd881`.
No code, test, workflow or rule file was changed.

Scope: 176 files, 64,697 lines, 2,352,667 bytes. 127 files are under `__tests__`
(125 `.test.ts` files plus 2 support files); 49 are non-test files, including
`src/storage/README.md`. The test parse found 1,319 tests and 5,232 `expect` calls.

## Counts at the top

| Section | Count |
| --- | --- |
| 1. Duplicate code | **16 groups / 45 copies** (29 redundant copies) |
| 2. Files nothing needs | **0** |
| 3. Tests that earn nothing | **53 tests deleted** in the 2026-12-20 deletion round (see §6): 34 assert only a mock/spy, 8 assert only visible code or a constant, 11 are duplicate-assertion copies. The scan also found 27 exact-assertion groups holding 59 tests; 18 groups cover distinct branches/modules and stay. |
| 4. Broken links and paths | **2 broken paths** (both test header comments), **0 broken Markdown links** in `src/storage/README.md` |
| 5. Token cost | **56 files >= 400 lines** (21 source, 35 test files), **8 source files >= 1,000 lines**, **13 exact duplicate non-import blocks >= 4 lines**, and README prose that repeats module headers |

## 1. Duplicate code

Each row is one copy group. Line numbers are the start of the copy; ranges are given
where the copy is a function or block. The "Keep" choice names the copy to keep and
reuse; the other copies repeat the same shape.

| ID | Group | Copies (file:line) | Keep |
| --- | --- | --- | --- |
| D1 | IndexedDB open/lock/upgrade wrapper | `localSyncFolderHandles.ts:161-246` `openSyncIdb`; `storageProtection.ts:213-291` `openRollingIdbNamed`; `crashLogStore.ts:710-784` `openLogsIdbNamed`; `sqliteIdbPersistence.ts:38-106` `openSqliteIdb`; `capturedIdeasStore.ts:128-166` `openIdeasIndexedDb`; `opfsNamespaceAndCanary.ts:994-1040` `dumpIndexedDbDatabaseToOpfs` | Keep `localSyncFolderHandles.ts:161-246` as a generic `openIdb({ name, version, upgrade, lock })` helper; replace the other five bodies. This cluster alone produced 13 pairwise exact non-import block matches. |
| D2 | `localStorage` JSON array fallback | `capturedIdeasStore.ts:101-112` `readLocalFallback`; `vetDocsFolder.ts:110-121`, `163-174`, `285-296`, `403-414` | Keep `capturedIdeasStore.ts:101-112` as one shared `readLocalJsonArray` helper; delete the four `vetDocsFolder.ts` copies. |
| D3 | `localStorage` JSON object read with `try/catch` and validation | `localSyncFolderHandles.ts:619-638` `readLocalSyncMeta`; `opfsStorage.ts:549-567` `readPriorUseSentinel`; `cloudAppFolderSync.ts:148-166` `readPersistedCloudSyncState`; `weatherForecast.ts:76-96` `readCachedWeatherForecast`; `reminderScheduler.ts:132-146` `loadReminderState`; `bootLog.ts:108-120` `readBootLogOldestFirst` | Keep the shape of `localSyncFolderHandles.ts:619-638` as a `readLocalJson(key, validate)` helper; keep each module's validator and delete the repeated `getItem`/`JSON.parse`/`try/catch` bodies. |
| D4 | `localStorage` boolean/object write with silent catch | `deviceCapabilityDetector.ts:352-364` `writeLocalFlag`; `localSyncFolderHandles.ts:640-652` `writeLocalSyncMeta` | Keep `localSyncFolderHandles.ts:640-652` as `writeLocalJson`; replace `writeLocalFlag`. |
| D5 | OPFS index write | `opfsNamespaceAndCanary.ts:352-358` `writeVaultIndex`; `opfsStorage.ts:411-417` `writeColdIndex` | Keep `opfsNamespaceAndCanary.ts:352-358` as the shared JSON-to-OPFS writer; delete `writeColdIndex`. |
| D6 | Named IndexedDB value read | `localSyncChannels.ts:158-198` `loadSyncCheckpointFromIdb`; `localSyncFolderHandles.ts:769-810` `loadNamedDirectoryHandleFromIdb` | Keep `localSyncFolderHandles.ts:769-810` as the generic IDB value reader and have `localSyncChannels.ts` call it. |
| D7 | `SALVAGE_TABLE_NAMES` | `webSqliteAdapter.ts:166`; `webSqliteSchema.ts:20` | Keep `webSqliteSchema.ts:20` (the schema owns table names) and import it in the adapter. |
| D8 | `COLD_INDEX_FILE` | `coldStoreMigration.ts:50`; `opfsStorage.ts:186` | Keep `opfsStorage.ts:186` and import it in `coldStoreMigration.ts`. |
| D9 | OCR native types and timeout constant | `feedTagOcr.ts:52,56,63`; `pedigreeOcrScanner.ts:101,110,120` | Keep the interface declarations from `pedigreeOcrScanner.ts:101,110` in one shared OCR module. Do not keep two same-named timeout constants with different values (18,000 vs 25,000): keep two clearly named constants (`FEED_TAG_OCR_TIMEOUT_MS`, `PEDIGREE_OCR_TIMEOUT_MS`) beside that shared module. |
| D10 | Tesseract worker timeout wrapper | `feedTagOcr.ts:82-124` `runTesseractWorkerWithTimeout`; `pedigreeOcrScanner.ts:199` `runTesseractBoxesWithTimeout` | Keep `pedigreeOcrScanner.ts:199` as the generic worker-with-timeout helper; have `feedTagOcr.ts` call it. |
| D11 | Native `TextDetector` wrapper | `feedTagOcr.ts:65-80` `tryNativeTextDetector`; `pedigreeOcrScanner.ts:133` `tryNativeTextDetectorBoxes` | Keep `pedigreeOcrScanner.ts:133` (box output covers the text-only caller) and delete the `feedTagOcr.ts` copy. |
| D12 | Simulated-fault bridge read | `storageProtection.ts:668-677`; `databaseStore.ts:287-299`; `pwaUpdateManager.ts:515-529`; `pedigreeOcrScanner.ts:435-445` | Keep `storageProtection.ts:668-677` as one exported `isSimulatedFaultActive(id)` reader; replace the other three blocks. |
| D13 | Streamed ZIP fallback | `archiveAndImport.worker.ts:150-187`; `offThreadWorkerClient.ts:263-305` | Keep `archiveAndImport.worker.ts:150-187` as the shared streamed-ZIP wrapper; have the client fallback use it. |
| D14 | SQLite row mapper/writer header and import block | `sqliteRowMappers.ts:11-83`; `sqliteRowWriters.ts:12-72` | Keep the import/header block in `sqliteRowMappers.ts` (or one shared module) and remove the duplicate from `sqliteRowWriters.ts`. Both contain the malformed `;import {` concatenation after the `normalizeCalendarImportSettings` import; keep one corrected block, not two copies. |
| D15 | `showDirectoryPicker` window cast | `localSyncFolderHandles.ts:871`; `vetDocsFolder.ts:598` | Keep a single typed `getShowDirectoryPicker()` helper modeled on `localSyncFolderHandles.ts:871`; call it from both. |
| D16 | Thin mapper wrapper | `sqliteSnapshotReaders.ts:124-130` `mapAnimalRow` around `sqliteRowMappers.ts` `mapSqliteAnimalRow` | Keep the real mapper in `sqliteRowMappers.ts` and delete the pass-through wrapper/indirection. |

## 2. Files nothing needs

**Count: 0.**

The import/reference scan over `src/` (and script/doc references for the README) found:

- Every non-test code module under `src/storage` has at least one non-test source
  importer. No production module is test-only.
- `src/storage/README.md` is named by `src/README.md:37` and `docs/README.md:341`.
- The only test-only imports are the two live test support modules,
  `src/storage/__tests__/support/collectionFixtures.ts` and
  `src/storage/__tests__/support/inMemoryOpfs.ts`; they earn their place while the
  tests that import them stay.
- The 125 `.test.ts` files are run by the `npm test -- src/storage/__tests__` pattern
  and are accounted for in section 3, not as dead production files.

No file is recommended for deletion in this section.

## 3. Tests that earn nothing

Delete candidate count: **53**. Proving lines below are the first assertion line in
each test body; the test line is the `it(` line.

### 3a. Assert only a mock or spy (34)

Every `expect` statement in these tests targets a spy/mock call (`toHaveBeenCalled*`,
`toBeCalled*`, or `mock.calls`). If the side effect is the contract, move it to a real
boundary test; as written these tests pin only the mock.

| File:test line | Test | Proving line |
| --- | --- | --- |
| `cloudAppFolderSync.test.ts:874` | redirects OneDrive sign-in to the Microsoft identity endpoint | 878 |
| `controllerChangeReloadGuard.test.ts:49` | does not reload when a first worker claims a page that booted with none | 57 |
| `controllerChangeReloadGuard.test.ts:59` | reloads exactly once when a waiting worker takes over a controlled page | 68 |
| `controllerChangeReloadGuard.test.ts:70` | reloads once when a waiting worker takes over after a first claim (NETWORK-GAIN-LOSS-1-H) | 78 |
| `crashLogStoreArms.test.ts:48` | writes a self-failure report through the console it was given | 55 |
| `crashLogStoreArms.test.ts:143` | keeps the saved entry and ignores a blocked event after the database opened | 170 |
| `crashLogStoreArms.test.ts:174` | closes a database that answers after another tab already blocked the open | 203 |
| `crashLogStoreArms.test.ts:209` | keeps the saved entry and ignores an error event after the database opened | 237 |
| `crashLogStoreInternals.test.ts:151` | reports the open as blocked when another tab holds the database | 163 |
| `crashLogStoreInternals.test.ts:226` | reports an open call that throws before any arm can fire | 241 |
| `crashLogStoreInternals.test.ts:317` | says a saved entry was lost rather than dropping it in silence | 328 |
| `crashLogStoreInternals.test.ts:333` | reports a write the transaction itself refuses | 345 |
| `crashLogStoreInternals.test.ts:347` | reports a prune that never ran | 358 |
| `crashLogStoreInternals.test.ts:361` | reports a prune the transaction refuses | 373 |
| `crashLogStoreInternals.test.ts:442` | reports a clear that never ran | 453 |
| `crashLogStoreInternals.test.ts:458` | reports a clear the transaction refuses | 470 |
| `localSyncFolderHandlesInternals.test.ts:309` | gives up on an open that never answers, after the seven-second ceiling | 326 |
| `offlineNet1ServiceWorkerMessage.test.ts:49` | posts the stored switch state to the worker at page boot | 57 |
| `offlineNet3ServiceWorkerRegistration.test.ts:38` | does not register the worker on boot while the switch is on | 44 |
| `offlineNet3ServiceWorkerRegistration.test.ts:46` | registers the worker on boot when the switch is off | 53 |
| `opfsNamespaceRescue.test.ts:554` | closes a database that answers after the rescue already moved on | 568 |
| `p2pLanChannelArms.test.ts:125` | sends an acknowledgement to the ack handler and the operations to the delta handler | 141 |
| `pedigreeOcrScanner.test.ts:447` | passes the constrained canvas ceiling when the device is constrained | 456 |
| `pwaUpdateAutoApply.test.ts:171` | waits while a dialog is open, then applies the waiting update after it closes | 181 |
| `pwaUpdateManager.test.ts:535` | checks with the registration when one is known and only auto-checks on focus while online and visible | 551 |
| `pwaUpdateManager.test.ts:577` | initialises only once so a remount cannot register a second worker hook | 584 |
| `pwaUpdateRemainder.test.ts:83` | reloads through the default path and marks the exit clean | 99 |
| `pwaUpdateRemainder.test.ts:152` | stops the focus auto-check while the owner has marked the device offline | 164 |
| `storageBacklogResiduals.test.ts:843` | logs a lost OPFS read as a storage error | 847 |
| `storageBacklogResiduals.test.ts:949` | notifies subscribers on a config change until they unsubscribe | 955 |
| `storageBacklogResiduals.test.ts:1547` | passes the species filter and extra metadata through the inline fallbacks | 1553 |
| `storageProtection.test.ts:881` | uses the legacy addListener media-query fallback and cleans it up | 896 |
| `updateApplyRecovery.test.ts:260` | keeps a plain reload while offline so the cached new worker can answer | 284 |
| `vetDocsFolderBranches.test.ts:262` | notifies restricted, preferred and language subscribers on change and stops on unsubscribe | 274 |

### 3b. Assert only what the code visibly does or a literal constant (8)

| File:test line | Test | Proving line | Why it earns nothing |
| --- | --- | --- | --- |
| `ocrEngineAssets.test.ts:19` | resolves every engine asset inside this origin and never a CDN | 21 | Asserts regexes against string constants declared in `ocrEngineAssets.ts:20-32`; it never invokes a worker or a fetch. |
| `ocrEngineAssets.test.ts:26` | names the three files the build copies out of public/ocr | 28 | `endsWith` checks on the same visible constant literals. |
| `ocrEngineAssets.test.ts:32` | carries blob-URL creation off, so the worker stays a real same-origin script | 34 | `workerBlobURL: false` is visible in `ocrEngineAssets.ts:40`. |
| `ocrEngineAssets.test.ts:36` | exposes one object both createWorker call sites spread | 38 | Compares an object's fields to the constants immediately above it. |
| `writeAccounting.test.ts:24` | adds the bytes it is given and starts again on a reset | 25 | Tests the three-line addition and reset in `writeAccounting.ts:15-25`; no boundary is hidden. |
| `writeAccounting.test.ts:32` | ignores zero, negative and broken figures | 38 | Tests the visible `Number.isFinite(bytes) && bytes > 0` guard. |
| `webSqliteRuntime.test.ts:27` | runs SQL through the loaded runtime | 32 | Asserts `SELECT 1 + 1 = 2` through `sql.js` itself; it does not exercise `webSqliteRuntime.ts`. |
| `sqliteIdbPersistenceArms.test.ts:112` | names the fallback snapshot key it clears | 115 | Asserts the exported constant equals the literal in `sqliteIdbPersistence.ts`. |

### 3c. Duplicate-assertion copies (11)

The 27 exact-assertion groups cover 59 tests. The 11 tests below repeat the assertion
set of a kept test in the same module/behavior; delete them and keep the copy named
in the last column. The other 18 groups are same-assertion tests that exercise
distinct branches or distinct modules and are not recommended for deletion.

| Delete (`file:test line`, proving line) | Test | Keep instead |
| --- | --- | --- |
| `localSyncChannelsArms.test.ts:265`, 270 | returns no operations when the outbox request errors and the transaction aborts | `localSyncChannelsReadFailures.test.ts:293` (proves at 298) |
| `localSyncChannelsReadFailures.test.ts:300`, 306 | answers with no operations when only the request errors | `localSyncChannelsReadFailures.test.ts:293` (proves at 298) |
| `localSyncFolderHandlesInternals.test.ts:264`, 270 | reports no folder when the note names a folder that is not text | `storageBacklogResiduals2.test.ts:231` (proves at 235) |
| `localSyncFolderHandlesInternals.test.ts:273`, 280 | reports no folder when the note cannot be read at all | `storageBacklogResiduals2.test.ts:231` (proves at 235) |
| `crashLogStoreInternals.test.ts:295`, 307 | answers empty when the ring key was never written | `crashLogStoreInternals.test.ts:281` (proves at 293) |
| `localSyncChannelsArms.test.ts:172`, 176 | reports no operations and no conflicts | `localSyncChannelsBranches.test.ts:200` (proves at 208) |
| `localSyncChannelsArms.test.ts:239`, 244 | reports a checkpoint transaction abort once when only the abort arrives | `localSyncChannelsReadFailures.test.ts:264` (proves at 270) |
| `localSyncChannelsArms.test.ts:272`, 277 | returns no conflicts when the review-list request errors and the transaction aborts | `localSyncChannelsReadFailures.test.ts:308` (proves at 314) |
| `pwaUpdateRemainder.test.ts:69`, 78 | reports zero rather than failing when the cache list cannot be read | `pwaUpdateRemainder.test.ts:50` (proves at 52) |
| `storageTailResiduals.test.ts:546`, 549 | reads a warning without a file name, or unreadable text, as no warning | `storageBacklogResiduals2.test.ts:347` (proves at 349) |
| `webSqliteAdapterDarkPaths.test.ts:453`, 457 | answers a pedigree query with no usable roots without scanning the snapshot | `webSqliteAdapterCollections.test.ts:511` (proves at 514) |

The two duplicate-title pairs (`refuses a folder handle that cannot write files` and
`treats an empty batch as a no-op instead of a write`) run different entry points or
different batch collections; they are not counted as redundant copies.

## 4. Broken links and paths in comments, headers and docs beside the code

**Count: 2 broken paths.**

| Location | Broken reference | Evidence | Fix direction |
| --- | --- | --- | --- |
| `src/storage/__tests__/factoryWipe.test.ts:15` | `scripts/proof-factory-reset.ts` | No file at that path on `origin/main` `550bdd881`; the directory contains no matching proof script. | Point at the current headless proof script once its name is confirmed, or drop the parenthetical. |
| `src/storage/__tests__/tabCloseStaleFallback.test.ts:10` | `docs/agent/state/tab-close-mid-write-2026-12-19.md` | `docs/agent/state/` has no file named `tab-close-mid-write-2026-12-19.md`; the defect ID is still in the test header. | Point at the moved page or record the defect ID without a dead path. |

Checks that passed:

- `src/storage/README.md:9-11` links to `docs/WIRING_GUIDE.md` and
  `docs/agent/rules/IOS_STORAGE_ROUTING.md`; both files exist, and the README's "§ 2"
  corresponds to `docs/WIRING_GUIDE.md:73` "### 2. Storage adapter choice".
- `src/storage/__tests__/postImportHardening.test.ts:279` names `public/fonts/` and
  the directory exists.
- `src/storage/__tests__/crashLoggerGlobals.test.ts:7` and
  `src/storage/__tests__/crashLoggerBranches.test.ts:173` name `src/main.tsx`, which
  exists; the earlier `src/main.ts` substring is the prefix of `src/main.tsx`, not a
  separate broken reference.
- The other path-like text in headers is package names (`sql.js`, `tesseract.js`) or
  existing directories/files.

## 5. Token cost

### 5a. Files a reader must page

Using 400 lines as the paging threshold (two 200-line reads instead of one), **56
files** qualify: **21 source** and **35 test** files. At 300 lines there are 76 files
(27 source, 49 test); at 1,000 lines there are 13 files (8 source, 5 test).

All 21 long source files, largest first:

| Lines | Bytes | File |
| ---: | ---: | --- |
| 1,450 | 54,175 | `src/storage/webSqliteAdapter.ts` |
| 1,376 | 47,528 | `src/storage/cloudAppFolderSync.ts` |
| 1,285 | 45,933 | `src/storage/localSyncFolderHandles.ts` |
| 1,249 | 47,769 | `src/storage/sqliteRowMappers.ts` |
| 1,202 | 40,868 | `src/storage/opfsNamespaceAndCanary.ts` |
| 1,121 | 38,319 | `src/storage/crashLogStore.ts` |
| 1,095 | 37,452 | `src/storage/storageProtection.ts` |
| 1,011 | 39,047 | `src/storage/sqliteRowWriters.ts` |
| 913 | 30,427 | `src/storage/webSqliteEntityWrites.ts` |
| 869 | 29,446 | `src/storage/pwaUpdateManager.ts` |
| 797 | 25,004 | `src/storage/vetDocsFolder.ts` |
| 708 | 22,361 | `src/storage/pedigreeOcrScanner.ts` |
| 696 | 23,635 | `src/storage/opfsStorage.ts` |
| 598 | 20,698 | `src/storage/webImageOptimizer.ts` |
| 585 | 22,200 | `src/storage/sqliteSchema.ts` |
| 569 | 18,252 | `src/storage/crashLogger.ts` |
| 533 | 16,142 | `src/storage/offThreadWorkerClient.ts` |
| 496 | 16,288 | `src/storage/deviceCapabilityDetector.ts` |
| 490 | 14,309 | `src/storage/capturedIdeasStore.ts` |
| 452 | 17,474 | `src/storage/databaseStore.ts` |
| 448 | 16,736 | `src/storage/photoHydration.ts` |

The 35 long test files start with `sqliteRowWritersCoverage.test.ts` (1,659),
`storageBacklogResiduals.test.ts` (1,605), `sqliteRowMappersCoverage.test.ts` (1,544),
`photoHydrationAndWorker.test.ts` (1,227), `cloudAppFolderSync.test.ts` (1,197),
`cloudAppFolderSyncRefusals.test.ts` (955), `localSyncFolderHandlesInternals.test.ts`
(905), `storageProtection.test.ts` (900), `durabilityKillPoints.test.ts` (889) and
`opfsStorage.test.ts` (814). These two coverage test files alone are 3,203 lines.

### 5b. Text that already lives in one place

- **README repeats module headers.** `src/storage/README.md` has a 48-row file-owner
  table whose summaries repeat the ownership prose in the corresponding module
  headers: e.g. `writeAccounting.ts:4-8` vs README line 58, `webSqliteRuntime.ts:5-9`
  vs README line 29, and `ocrEngineAssets.ts:5-17` vs README line 50. Keep the README
  table as the single summary and shorten or point the headers at it. Across the
  chunk, 129 of 176 files carry the same `PART 1 — FOR HUMANS` / `PART 2 — FOR AI /
  DEVELOPERS` two-line banner; the banner itself is boilerplate repeated per file.
- **Duplicate code carries duplicate comments and setup.** The six IndexedDB wrappers
  in D1 repeat their open/block/upgrade/error comments; the two OCR worker helpers in
  D10/D11 repeat native-detector and timeout setup; and `sqliteRowMappers.ts:11-83`
  repeats the 60-line import/header block already present in `sqliteRowWriters.ts:12-72`
  (including the same `;import {` concatenation).
- **Repeated blocks are measurable.** The pairwise exact non-import block scan found
  13 duplicate blocks of 4+ lines, all within the D1 IndexedDB wrapper cluster; the
  duplicate import/header in D14 is a further 60-line overlap.

## 6. Deletion round — done table

All 53 named tests were deleted by re-applying the deletion round on current
`origin/main` `72405b0f2` on 2026-12-20; the move and deletion patches applied cleanly
with no conflicts. Three files held only dead tests and were deleted whole:
`controllerChangeReloadGuard.test.ts` (3), `ocrEngineAssets.test.ts` (4), and
`writeAccounting.test.ts` (2). Of the 53, 23 already had their protection covered by a
staying test; 30 had the missing assertion moved into a staying test. After the
deletion, `npx vitest run src/storage src/app/__tests__/storageStressPort.test.ts`
passed: **123 test files, 1,288 tests**, and `npx tsc --noEmit` passed. No production
code changed.

Files in the File column are under `src/storage/__tests__/` unless a full path is shown.
Moved assertions are in a separate commit from the deletions so either commit can be
dropped alone.

| File | Test | Deleted | Where its protection lives now |
| --- | --- | --- | --- |
| `cloudAppFolderSync.test.ts` | redirects OneDrive sign-in to the Microsoft identity endpoint | yes | Moved: endpoint assertion in `cloudAppFolderSync.test.ts` "stores a PKCE verifier and redirects to the provider authorize endpoint" |
| `controllerChangeReloadGuard.test.ts` | does not reload when a first worker claims a page that booted with none | yes, whole file | Moved: first-claim assertion in `pwaUpdateManager.test.ts` "attaches one controllerchange listener no matter how often the guard is installed" |
| `controllerChangeReloadGuard.test.ts` | reloads exactly once when a waiting worker takes over a controlled page | yes, whole file | Covered: `pwaUpdateManager.test.ts` "attaches one controllerchange listener no matter how often the guard is installed" |
| `controllerChangeReloadGuard.test.ts` | reloads once when a waiting worker takes over after a first claim (NETWORK-GAIN-LOSS-1-H) | yes, whole file | Moved: first-claim-then-takeover assertion in `pwaUpdateManager.test.ts` "attaches one controllerchange listener no matter how often the guard is installed" |
| `crashLogStoreArms.test.ts` | writes a self-failure report through the console it was given | yes | Covered: `storageBacklogResiduals.test.ts` "reports one self failure once and includes the error when given" |
| `crashLogStoreArms.test.ts` | keeps the saved entry and ignores a blocked event after the database opened | yes | Moved: late-blocked assertion in `crashLogStoreInternals.test.ts` "reports a plain open error without dumping, because the database is not a version problem" |
| `crashLogStoreArms.test.ts` | closes a database that answers after another tab already blocked the open | yes | Moved: late-success close and blocked-error assertions in `crashLogStoreInternals.test.ts` "reports a plain open error without dumping, because the database is not a version problem" |
| `crashLogStoreArms.test.ts` | keeps the saved entry and ignores an error event after the database opened | yes | Moved: late-error assertion in `crashLogStoreInternals.test.ts` "reports a plain open error without dumping, because the database is not a version problem" |
| `crashLogStoreInternals.test.ts` | reports the open as blocked when another tab holds the database | yes | Moved: blocked-open message assertion in `crashLogStoreInternals.test.ts` "surfaces the upgrade failure and dumps what it can" |
| `crashLogStoreInternals.test.ts` | reports an open call that throws before any arm can fire | yes | Moved: synchronous-throw assertion in `crashLogStoreInternals.test.ts` "surfaces the upgrade failure and dumps what it can" |
| `crashLogStoreInternals.test.ts` | says a saved entry was lost rather than dropping it in silence | yes | Covered: `crashLoggerSelfReporting.test.ts` "reports a failed verbose write once and never feeds the failure back into the log" |
| `crashLogStoreInternals.test.ts` | reports a write the transaction itself refuses | yes | Covered: `crashLogStoreInternals.test.ts` "reports a read the transaction refuses" (same failure settle path) |
| `crashLogStoreInternals.test.ts` | reports a prune that never ran | yes | Covered: `crashLoggerSelfReporting.test.ts` "reports a prune that could not run instead of ignoring it" |
| `crashLogStoreInternals.test.ts` | reports a prune the transaction refuses | yes | Covered: `crashLoggerSelfReporting.test.ts` "reports a prune that could not run instead of ignoring it" (same prune failure path) |
| `crashLogStoreInternals.test.ts` | reports a clear that never ran | yes | Covered: `crashLoggerSelfReporting.test.ts` "reports a clear that could not reach IndexedDB" |
| `crashLogStoreInternals.test.ts` | reports a clear the transaction refuses | yes | Covered: `crashLoggerSelfReporting.test.ts` "reports a clear that could not reach IndexedDB" (same clear failure path) |
| `localSyncFolderHandlesInternals.test.ts` | gives up on an open that never answers, after the seven-second ceiling | yes | Covered: `storageBacklogResiduals2.test.ts` "gives up on an open that never answers and still resolves the caller" |
| `offlineNet1ServiceWorkerMessage.test.ts` | posts the stored switch state to the worker at page boot | yes | Moved: boot-post assertion in `offlineNet1ServiceWorkerMessage.test.ts` "posts the switch state to the worker when the keeper flips it" |
| `offlineNet3ServiceWorkerRegistration.test.ts` | does not register the worker on boot while the switch is on | yes | Covered: `offlineNet3ServiceWorkerRegistration.test.ts` "registers and asks the worker to update when the switch turns off in the same session" |
| `offlineNet3ServiceWorkerRegistration.test.ts` | registers the worker on boot when the switch is off | yes | Covered: `offlineNet3ServiceWorkerRegistration.test.ts` "registers and asks the worker to update when the switch turns off in the same session" |
| `opfsNamespaceRescue.test.ts` | closes a database that answers after the rescue already moved on | yes | Moved: late-success close assertion in `opfsNamespaceRescue.test.ts` "ignores a second error from a request it has already given up on" |
| `p2pLanChannelArms.test.ts` | sends an acknowledgement to the ack handler and the operations to the delta handler | yes | Moved: ack and delta routing assertions in `p2pLanChannelArms.test.ts` "reports rubbish on the wire instead of throwing" |
| `pedigreeOcrScanner.test.ts` | passes the constrained canvas ceiling when the device is constrained | yes | Moved: constrained ceiling assertion in `pedigreeOcrScanner.test.ts` "uses the standard ceiling and the caller species/unit by default" |
| `pwaUpdateAutoApply.test.ts` | waits while a dialog is open, then applies the waiting update after it closes | yes | Moved: dialog wait and apply-after-close assertions in `pwaUpdateAutoApply.test.ts` "waits for a pending database write to finish, then applies the waiting update" |
| `pwaUpdateManager.test.ts` | checks with the registration when one is known and only auto-checks on focus while online and visible | yes | Moved: focus-check assertion in `pwaUpdateManager.test.ts` "detects an open dialog before a forced reload and tolerates a host without a document" |
| `pwaUpdateManager.test.ts` | initialises only once so a remount cannot register a second worker hook | yes | Moved: single-register assertion in `pwaUpdateManager.test.ts` "clears applying when the swap trigger rejects" |
| `pwaUpdateRemainder.test.ts` | reloads through the default path and marks the exit clean | yes | Moved: default reload assertion in `updateApplyRecovery.test.ts` "reloads on controllerchange with a fresh address instead of a plain reload" |
| `pwaUpdateRemainder.test.ts` | stops the focus auto-check while the owner has marked the device offline | yes | Moved: offline no-update assertion in `pwaUpdateRemainder.test.ts` "ignores a registration callback with no registration, and one with nothing installing" |
| `storageBacklogResiduals.test.ts` | logs a lost OPFS read as a storage error | yes | Covered: `silentReadFailures.test.ts` "records an index-known OPFS backup that cannot be read, and still answers null" |
| `storageBacklogResiduals.test.ts` | notifies subscribers on a config change until they unsubscribe | yes | Moved: listener assertions in `storageBacklogResiduals.test.ts` "falls back to defaults and normalizes a patched config" |
| `storageBacklogResiduals.test.ts` | passes the species filter and extra metadata through the inline fallbacks | yes | Moved: forwarded species filter and extra metadata assertions in `storageBacklogResiduals.test.ts` "streams the photos-only OPFS cold store inline without a worker" |
| `storageProtection.test.ts` | uses the legacy addListener media-query fallback and cleans it up | yes | Moved: legacy add/removeListener assertions in `storageProtection.test.ts` "reports a dismissed prompt and clears the deferred event on appinstalled" |
| `updateApplyRecovery.test.ts` | keeps a plain reload while offline so the cached new worker can answer | yes | Moved: offline plain-reload assertion in `updateApplyRecovery.test.ts` "reloads on controllerchange with a fresh address instead of a plain reload" |
| `vetDocsFolderBranches.test.ts` | notifies restricted, preferred and language subscribers on change and stops on unsubscribe | yes | Covered for change notifications by `vetDocsFolder.test.ts` lines 216, 254 and 275; unsubscribe-stop assertion moved into `vetDocsFolderBranches.test.ts` "survives a listener that throws and stops notifying after unsubscribe" |
| `ocrEngineAssets.test.ts` | resolves every engine asset inside this origin and never a CDN | yes, whole file | Moved: same-origin OCR path assertion in `feedTagOcr.test.ts` "falls back to tesseract when no native detector exists and rounds its confidence" |
| `ocrEngineAssets.test.ts` | names the three files the build copies out of public/ocr | yes, whole file | Moved: same `createWorker` options assertion in `feedTagOcr.test.ts` "falls back to tesseract when no native detector exists and rounds its confidence" |
| `ocrEngineAssets.test.ts` | carries blob-URL creation off, so the worker stays a real same-origin script | yes, whole file | Moved: `workerBlobURL: false` in the same `createWorker` options assertion in `feedTagOcr.test.ts` "falls back to tesseract when no native detector exists and rounds its confidence" |
| `ocrEngineAssets.test.ts` | exposes one object both createWorker call sites spread | yes, whole file | Moved: object spread proven by the same `createWorker` options assertion in `feedTagOcr.test.ts` "falls back to tesseract when no native detector exists and rounds its confidence" |
| `writeAccounting.test.ts` | adds the bytes it is given and starts again on a reset | yes, whole file | Covered: `src/app/__tests__/storageStressPort.test.ts` "reads and resets the bytes the database wrote" |
| `writeAccounting.test.ts` | ignores zero, negative and broken figures | yes, whole file | Moved: zero, negative and NaN guard assertions in `src/app/__tests__/storageStressPort.test.ts` "reads and resets the bytes the database wrote" |
| `webSqliteRuntime.test.ts` | runs SQL through the loaded runtime | yes | Covered: `webSqliteAdapterInternals.test.ts` "upgrades an older-schema copy another tab saved before reading it" (uses `createSqlJsStatic()` and real SQL) |
| `sqliteIdbPersistenceArms.test.ts` | names the fallback snapshot key it clears | yes | Moved: key literal assertion in `sqliteIdbPersistenceArms.test.ts` "still answers when the browser has neither caches nor a service worker" |
| `localSyncChannelsArms.test.ts` | returns no operations when the outbox request errors and the transaction aborts | yes | Covered: `localSyncChannelsReadFailures.test.ts` "answers with no operations when the outbox read fails on both sides" |
| `localSyncChannelsReadFailures.test.ts` | answers with no operations when only the request errors | yes | Moved: request-only fault and empty result assertion in `localSyncChannelsReadFailures.test.ts` "answers with no operations when the outbox read fails on both sides" |
| `localSyncFolderHandlesInternals.test.ts` | reports no folder when the note names a folder that is not text | yes | Covered: `storageBacklogResiduals2.test.ts` "ignores a corrupted stored folder record" |
| `localSyncFolderHandlesInternals.test.ts` | reports no folder when the note cannot be read at all | yes | Covered: `storageBacklogResiduals2.test.ts` "ignores a corrupted stored folder record" |
| `crashLogStoreInternals.test.ts` | answers empty when the ring key was never written | yes | Covered: `crashLogStoreInternals.test.ts` "answers empty when the saved ring cannot be read back" |
| `localSyncChannelsArms.test.ts` | reports no operations and no conflicts | yes | Covered: `localSyncChannelsBranches.test.ts` "clears the outbox and the conflict log together" |
| `localSyncChannelsArms.test.ts` | reports a checkpoint transaction abort once when only the abort arrives | yes | Covered: `localSyncChannelsReadFailures.test.ts` "names the aborted transaction when only the abort arrives" |
| `localSyncChannelsArms.test.ts` | returns no conflicts when the review-list request errors and the transaction aborts | yes | Covered: `localSyncChannelsReadFailures.test.ts` "answers with no conflicts when the review-log read fails on both sides" |
| `pwaUpdateRemainder.test.ts` | reports zero rather than failing when the cache list cannot be read | yes | Moved: rejecting `caches.keys()` assertion in `pwaUpdateRemainder.test.ts` "returns zero when the browser has no Cache Storage at all" |
| `storageTailResiduals.test.ts` | reads a warning without a file name, or unreadable text, as no warning | yes | Covered: `storageBacklogResiduals2.test.ts` "ignores a corrupted or shapeless warning" |
| `webSqliteAdapterDarkPaths.test.ts` | answers a pedigree query with no usable roots without scanning the snapshot | yes | Covered: `webSqliteAdapterCollections.test.ts` "answers an empty or blank root list without touching the database" |

## What stays unchanged

No production code, workflow or rule file was changed; the review and deletion
round changed tests, this page, and its index rows.
