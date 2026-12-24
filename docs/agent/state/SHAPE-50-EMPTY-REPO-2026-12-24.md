SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 50 — empty-repo test on build `4d479735` (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24

**Job:** idle work shape 50 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The empty-repo test: the engine folder in a fresh repository. Done when every file it needed is listed, and the docs said so or are corrected." Look-and-write-one-file job: no work order claimed, no plan row used, no engine change, no test or gate added; manual reading and one empty-repo run.

**Base used:** requested tip `5c2421bd3` did not exist in the fetched repository (`git cat-file -t 5c2421bd3` printed `fatal: Not a valid object name`). Fetched `AskKim/A3-5` `origin/main` **`4d47973553fddedfd0ae666f2fa446dace6d4a9e`** (`4d479735`, 2026-12-24 22:58:34 UTC) and used it. Engine submodule `packages/engine` at **`b0d65fc8cdcb10beeda46da257a0f30b87661b22`** (`v0.1.0-alpha.4`). Shape 49 state page read first: [`SHAPE-49-SECOND-CONSUMER-2026-12-24.md`](./SHAPE-49-SECOND-CONSUMER-2026-12-24.md).

**Repo build stamp at `4d479735` (`npm run build`, base `/`, branch `shape50-work`):** `dist/build.json` → `entry` `assets/index-7CeKZTFL.js`, 377,591 B = 368.74 KiB, sha256 `fe6241a357e016e22a87fdc5f383d66bcdd6a16b390bdf0e7ca0b48db286e26e`; `appVersion 0.1.0-alpha.4`, `builtAt` `2026-12-24T23:08:54.089Z`, `commit 4d479735`, `dev false`; `sw.js` 40,115 B, sha256 `747f82c17899405a8b498267e7004b6d4c660c9cc7c0221b31cb5758f4cf62fe`; PWA precache 122 entries / 4,645.74 KiB.

**Shape 49 overlap, in one line:** Shape 49's root-import break (optional `sql.js` and undeclared `@engine/primitives`) is known and not re-listed; it does not block this empty-folder run because the engine repo's own `tsconfig.json` and `vitest.config.ts` map `@engine`/`@features`, and the run uses the engine's own scripts rather than the root package import.

**Verdict: YES for getting the engine running — NO for the usage recipe as written.** A stranger with only the engine folder in a fresh empty git repository can run the README Quick Verification: `npm ci`, `npm run typecheck`, and `npm run test` all exit 0, with no file from outside the engine folder. But the only "use the engine" recipe under `skills/` cannot run as written in that repo (missing `./appStorage`, `openAppStorage`, `lazyNamedRoute`) and its `npm run build` step does not exist; `CONTRIBUTING.md` also names the wrong project. Those corrections are written below and were **not** applied to the engine repo.

## PART 1 — FOR HUMANS

### What was copied into the fresh repository

- Source: `packages/engine` from `AskKim/A3-5` at `4d479735` (pinned submodule `b0d65fc8`, `v0.1.0-alpha.4`), with its working-tree `package-lock.json`.
- Target: brand-new empty folder `/tmp/shape50-empty`, with `git init`, no other file from `AskKim/A3-5` (no root `package.json`, no root `tsconfig.json`, no `vite.config.ts`, no A3-5 docs or scripts).
- Copied with `.git` and `node_modules` excluded: **219 files**, committed once in the new repo. The working tree stayed clean after the run.
- Node `24.22.1`, npm `11.19.1` (engine `package.json:29-31` says `node >=20`; CI `.github/workflows/ci.yml:24` uses Node 22).

### Commands run, exactly as the README says

README.md:36-40 Quick Verification says:

```bash
npm ci && npm run typecheck && npm run test
```

Run from `/tmp/shape50-empty`:

```bash
npm ci
npm run typecheck
npm run test
```

Output (exit codes and summary lines):

```text
$ npm ci
added 109 packages, and audited 110 packages in 3s
...
found 0 vulnerabilities
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
...
EXIT: 0

$ npm run typecheck

> @askkim/offline-pwa-engine@0.1.0-alpha.4 typecheck
> tsc --noEmit

EXIT: 0

$ npm run test
...
 Test Files  74 passed (74)
      Tests  857 passed (857)
   Duration  7.75s (tests 38%, environment 30%, transform 19%, import 8%, setup 4%, worker 1%)

EXIT: 0
```

`node_modules` after `npm ci`: 109 packages installed, 87 top-level entries, 177 MB. No build command was run: the engine package has no `build` script (`package.json:133-140`).

### Every file, config, and step it needed (12 entries)

Count: **185 files needed** — 5 config files plus 180 files under `src/` — and **4 runtime/install/run steps** (Node, `npm ci`, `typecheck`, `test`). The other 34 copied files were not needed to run. Docs fully named **8 of 12**, partly named **1 of 12**, and missed **3 of 12**.

| # | File, config, or step needed | What it did in the run | Docs named it? | Where it was found / evidence |
| --- | --- | --- | --- | --- |
| 1 | `package.json` | Scripts `typecheck` and `test`; dependency/devDependency versions; `engines.node >=20`; `type: module` | Yes — `scripts/README.md:9` names `package.json`; README:39 and AGENTS:9-12 name its scripts | Copied at repo root |
| 2 | `package-lock.json` | Exact dependency tree for `npm ci` (109 packages) | Partly — `CONTRIBUTING.md:33` says "the committed lockfile", not the filename | Found as the lockfile present at repo root; 95,987 B |
| 3 | `tsconfig.json` | Compiler options and `@engine`/`@features`/`@utils` paths for `tsc --noEmit` | Yes — `CONTRIBUTING.md:58`, `AGENTS.md:26` name `tsconfig.json` | Copied at repo root |
| 4 | `vitest.config.ts` | Test projects, aliases, jsdom setup wiring, coverage settings | No | Found through `package.json:135` (`vitest run`) and the Vitest default config name |
| 5 | `vitest.setup.jsdom.ts` | jsdom cleanup/scroll setup loaded by `vitest.config.ts` | No | Found by reading `vitest.config.ts` (`JSDOM_SETUP` points to it) |
| 6 | `src/engine/` — 113 files | Engine source and tests for typecheck/test | Yes (directory) — `AGENTS.md:23`, `CONTRIBUTING.md:54` | Copied tree; 74 test files across `src/` total |
| 7 | `src/features/` — 45 files | Feature source and tests for typecheck/test | Yes (directory) — `AGENTS.md:23`, `CONTRIBUTING.md:54` | Copied tree |
| 8 | `src/utils/` — 22 files | Optional React hooks/util source and tests for typecheck/test | Yes (directory) — `AGENTS.md:23`, `CONTRIBUTING.md:54` | Copied tree; `src/engine` + `src/features` + `src/utils` = 180 files |
| 9 | Node.js runtime — `>=20` | Runs npm, `tsc`, and Vitest; this run used Node `24.22.1` | No — `package.json:29-31` and `.github/workflows/ci.yml:24` (Node 22) are not quoted in README/CONTRIBUTING/AGENTS | Found from `package.json`; no README line names it |
| 10 | `npm ci` install step | Installed 109 packages into `node_modules/` (177 MB) from the lockfile | Yes — `README.md:39`, `CONTRIBUTING.md:33`, `AGENTS.md:9` | Ran it; exit 0 |
| 11 | `npm run typecheck` run step | Ran `tsc --noEmit` | Yes — `README.md:39`, `AGENTS.md:10` | Ran it; exit 0 |
| 12 | `npm run test` run step | Ran `vitest run`: 74 files, 857 tests | Yes — `README.md:39`, `AGENTS.md:11` | Ran it; exit 0 |

**Not needed for this run (34 copied files):** 11 other root files (`.gitignore`, `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `DCO`, `LICENSE`, `LICENSE-APACHE`, `NOTICE`, `README.md`, `THIRD_PARTY_NOTICES.md`, `showcase.json`), 8 `.github/workflows/*`, 4 `examples/*`, 2 `public/*`, 6 `scripts/*`, 3 `skills/*/SKILL.md`. They came with the engine folder, but `npm ci`, `typecheck`, and `test` did not read them for execution. The full list of all 219 copied files is in the Appendix.

### Doc corrections (read, not applied to the engine repo)

| # | Doc path and line | What the doc said | What is true instead |
| --- | --- | --- | --- |
| 1 | `CONTRIBUTING.md:1,3,7` | `# Contributing to The Free Pedigree Project`, `the The Free Pedigree Project` | The copied repo is `@askkim/offline-pwa-engine` (`package.json:2`; README:1 `# offline-pwa-engine`; repository URL `AskKim/offline-pwa-engine` at package.json:9). The title/body still name the Pedigree app, and line 3 repeats "the The". |
| 2 | `skills/add-offline-sqlite-screen/SKILL.md:8,10,12` | "Create a storage helper in the consuming app's storage folder, importing `openAppStorage` from its app storage module": `import { openAppStorage } from './appStorage';` and `openAppStorage('my_app')` | No `appStorage` file and no `openAppStorage` export exist anywhere in the engine folder (grep found the name only inside this SKILL file). The engine exports adapters such as `MemoryStorageAdapter` from `src/engine/storage/browserStorageAdapters.ts`; this recipe refers to a consuming starter app, not the engine repo alone. |
| 3 | `skills/add-offline-sqlite-screen/SKILL.md:16` | "Add a lazy route in the consuming app's router using `AppRouteDescriptor` ... and the app's `lazyNamedRoute` helper." | No `lazyNamedRoute` helper or file exists in the engine folder (grep found the name only in this SKILL file); there is no app router in the copied repo. |
| 4 | `skills/add-offline-sqlite-screen/SKILL.md:17` | "Verify with `npm run typecheck && npm run test && npm run build`." | `package.json:133-140` has no `build` script. The engine scripts are `typecheck`, `test`, `test:coverage`, `verify:gates`, `verify`, `verify:coverage`; there is no build step in this repo. |
| 5 | `skills/wire-android-bridge-action/SKILL.md:10` | "Match the method signature and JSON envelope in the Android wrapper bridge contract in `AskKim/Pedigree`." | No Android wrapper bridge contract file is in the engine folder or on the copy's file list; a stranger in the fresh repo must fetch another repository (`AskKim/Pedigree`). This is an external dependency, not a local file. |
| 6 | `README.md:36-40` (missing) | Quick Verification names only `npm ci && npm run typecheck && npm run test`, with no Node version and no config file names | `package.json:29-31` requires Node `>=20` (CI uses 22 at `.github/workflows/ci.yml:24`); `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, and `vitest.setup.jsdom.ts` are all needed, and only some are named elsewhere in docs. |
| 7 | `CONTRIBUTING.md:33` (missing filename) | `npm ci # deterministic install from the committed lockfile` | The lockfile is `package-lock.json` (present at the root, 95,987 B); the doc never writes the filename. |

No engine file was edited and no engine repo was changed; the corrections above are recorded for a future engine-docs change, not applied in this shape. `git status --short` in `/tmp/shape50-empty` printed nothing after the run; the pinned submodule in A3-5 remained `b0d65fc8`.

## PART 2 — FOR AI / DEVELOPERS

- **Test method:** copied `packages/engine` working tree at `4d479735` with `.git` and `node_modules` excluded into a new empty git repo (`/tmp/shape50-empty`), committed the 219 files, then ran the README quick verification once: `npm ci`, `npm run typecheck`, `npm run test`.
- **Passing evidence:** `npm ci` exit 0 (109 packages, 0 vulnerabilities); `npm run typecheck` exit 0 (`tsc --noEmit`); `npm run test` exit 0 (74 test files passed, 857 tests passed). No file from `AskKim/A3-5` outside `packages/engine` was used.
- **Not run, by instruction:** `npm run verify`, `npm run verify:coverage`, the four gate scripts, coverage, and `npm run build` (no such script exists) were not run; this was one manual empty-repo run of the README quick command. The 34 non-run files copied with the engine folder are listed below.
- **Build stamp source:** `npm run build` on A3-5 branch `shape50-work` at `4d479735` produced `dist/build.json` (`assets/index-7CeKZTFL.js`, `builtAt 2026-12-24T23:08:54.089Z`, `commit 4d479735`).

## Appendix — all 219 files copied into the fresh repository

```text
.github/workflows/ci.yml
.github/workflows/npm-publish.yml
.github/workflows/pages.yml
.github/workflows/reusable-actionlint.yml
.github/workflows/reusable-community-ops.yml
.github/workflows/reusable-dco.yml
.github/workflows/reusable-license-check.yml
.github/workflows/reusable-npm-publish.yml
.gitignore
AGENTS.md
CHANGELOG.md
CONTRIBUTING.md
DCO
LICENSE
LICENSE-APACHE
NOTICE
README.md
THIRD_PARTY_NOTICES.md
examples/android-bridge.ts
examples/ocr-pass.ts
examples/offline-sqlite.ts
examples/qr-scan.ts
package-lock.json
package.json
public/index.html
public/llms.txt
scripts/README.md
scripts/verify-agent-entry.ts
scripts/verify-opt-in-exports.ts
scripts/verify-pages-showcase.ts
scripts/verify-readme-claims.ts
scripts/verify-shareable-identifiers.ts
showcase.json
skills/add-offline-sqlite-screen/SKILL.md
skills/scan-qr-code/SKILL.md
skills/wire-android-bridge-action/SKILL.md
src/engine/README.md
src/engine/__tests__/appConfigRoutes.test.ts
src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts
src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts
src/engine/__tests__/binaryEncoding.test.ts
src/engine/__tests__/browserFeatureCopy.test.ts
src/engine/__tests__/browserProbesArms.test.ts
src/engine/__tests__/browserStorageAdaptersArms.test.ts
src/engine/__tests__/contentCodecRegistry.test.ts
src/engine/__tests__/decoupledContracts.test.ts
src/engine/__tests__/deviceCapabilityProfile.test.ts
src/engine/__tests__/diagnosticSinkAndEventBus.test.ts
src/engine/__tests__/engineBacklogResiduals.test.ts
src/engine/__tests__/engineBacklogResiduals2.test.ts
src/engine/__tests__/engineTailResiduals.test.ts
src/engine/__tests__/frameworkArchitecture.test.ts
src/engine/__tests__/jsonStream.test.ts
src/engine/__tests__/lifecycleCoordinatorArms.test.ts
src/engine/__tests__/nativeBridgeStorageAdapterRefusals.test.ts
src/engine/__tests__/pdfDocumentExtractorArms.test.ts
src/engine/__tests__/platformBridgeBranches.test.ts
src/engine/__tests__/qrDecoder.test.ts
src/engine/__tests__/qrPayloadBudget.test.ts
src/engine/__tests__/randomToken.test.ts
src/engine/__tests__/schemaMigrator.test.ts
src/engine/__tests__/storageAndCrypto.test.ts
src/engine/__tests__/textFormats.test.ts
src/engine/__tests__/weightUnitsArms.test.ts
src/engine/binaryEncoding.ts
src/engine/bridge/__tests__/bridgeConformance.test.ts
src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts
src/engine/bridge/__tests__/platformBridgeOffline.test.ts
src/engine/bridge/desktopBridgeAdapter.ts
src/engine/bridge/desktopSandboxClient.ts
src/engine/bridge/index.ts
src/engine/bridge/nativeOAuth.ts
src/engine/bridge/platformBridge.interface.ts
src/engine/bridge/platformBridge.ts
src/engine/codecs/archiveAndCsvUtils.ts
src/engine/codecs/contentCodec.interface.ts
src/engine/codecs/csvCells.ts
src/engine/codecs/icsStamp.ts
src/engine/codecs/index.ts
src/engine/codecs/textFormats.ts
src/engine/importMetaEnv.d.ts
src/engine/index.ts
src/engine/primitives/__tests__/pdfDocumentExtractor.test.ts
src/engine/primitives/appConfig.ts
src/engine/primitives/boundedCache.ts
src/engine/primitives/browserRuntimeSurfaces.ts
src/engine/primitives/canvasAreaClamp.ts
src/engine/primitives/crypto.ts
src/engine/primitives/deviceCapabilityProfile.ts
src/engine/primitives/deviceCapabilityTiers.ts
src/engine/primitives/diagnosticSink.ts
src/engine/primitives/engineEventBus.ts
src/engine/primitives/genericRegistries.ts
src/engine/primitives/genericSync.ts
src/engine/primitives/index.ts
src/engine/primitives/jsonStream.ts
src/engine/primitives/localDate.ts
src/engine/primitives/pdfDocumentExtractor.ts
src/engine/primitives/qrCodec.ts
src/engine/primitives/qrDecoder.ts
src/engine/primitives/qrPayloadBudget.ts
src/engine/primitives/randomToken.ts
src/engine/primitives/sanitization.ts
src/engine/primitives/themeColor.ts
src/engine/primitives/weightUnits.ts
src/engine/render/__tests__/htmlDocument.test.ts
src/engine/render/htmlDocument.ts
src/engine/render/index.ts
src/engine/render/pdfWriter.ts
src/engine/storage/README.md
src/engine/storage/__tests__/browserStorageAdapters.test.ts
src/engine/storage/__tests__/closeTrackedDb.test.ts
src/engine/storage/__tests__/lanWebRtcTransport.test.ts
src/engine/storage/__tests__/nativeBridgeStorageKeys.test.ts
src/engine/storage/__tests__/opfsPoolInitSafeguards.test.ts
src/engine/storage/__tests__/opfsStream.test.ts
src/engine/storage/__tests__/opfsStreamWriteHelpers.test.ts
src/engine/storage/__tests__/portableBundleIntegrity.test.ts
src/engine/storage/__tests__/portableBundlePortability.test.ts
src/engine/storage/__tests__/snapshotInterchange.test.ts
src/engine/storage/__tests__/sqliteOpfsVfsAdapter.test.ts
src/engine/storage/__tests__/sqliteWasmStorageAdapterBranches.test.ts
src/engine/storage/__tests__/stagedStorageTransaction.test.ts
src/engine/storage/__tests__/storageNamespace.test.ts
src/engine/storage/__tests__/storageOperationParity.test.ts
src/engine/storage/__tests__/storageWarningLadder.test.ts
src/engine/storage/__tests__/writerLeaseFollower.test.ts
src/engine/storage/browserProbes.ts
src/engine/storage/browserStorageAdapters.ts
src/engine/storage/crossTabSync.ts
src/engine/storage/index.ts
src/engine/storage/lanWebRtcTransport.ts
src/engine/storage/lifecycleCoordinator.ts
src/engine/storage/nativeBridgeStorageAdapter.ts
src/engine/storage/opfsSahPoolProbe.ts
src/engine/storage/opfsStream.ts
src/engine/storage/resilientStorageAdapter.ts
src/engine/storage/schemaMigrator.interface.ts
src/engine/storage/sqliteOpfsVfsAdapter.ts
src/engine/storage/sqliteOpfsVfsLoader.ts
src/engine/storage/sqliteWasmStorageAdapter.ts
src/engine/storage/storageAdapter.interface.ts
src/engine/storage/storageKeyFilter.ts
src/engine/storage/storageNamespace.ts
src/engine/storage/storageWatch.ts
src/engine/storage/trackedTransaction.ts
src/engine/sync/__tests__/cloudSyncProvider.test.ts
src/engine/sync/cloudSyncProvider.interface.ts
src/engine/sync/index.ts
src/features/README.md
src/features/__tests__/featurePluginHost.test.ts
src/features/backup-vault/__tests__/portableVaultCaps.test.ts
src/features/backup-vault/index.ts
src/features/backup-vault/portableVault.ts
src/features/csv-exporter/csvExporter.ts
src/features/csv-exporter/index.ts
src/features/csv-exporter/types.ts
src/features/csv-importer/__tests__/csvDateReading.test.ts
src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts
src/features/csv-importer/__tests__/csvImporterArms.test.ts
src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts
src/features/csv-importer/csvImporter.ts
src/features/csv-importer/csvParser.ts
src/features/csv-importer/index.ts
src/features/csv-importer/types.ts
src/features/document-export/__tests__/htmlPrintPackageArms.test.ts
src/features/document-export/__tests__/printPreviewHelpers.test.ts
src/features/document-export/htmlPrintPackage.ts
src/features/document-export/index.ts
src/features/document-export/printStagePresenters.ts
src/features/featureModule.interface.ts
src/features/featurePluginHost.ts
src/features/google-calendar/googleCalendarTransport.ts
src/features/google-calendar/index.ts
src/features/ics-calendar/__tests__/icsLineFolding.test.ts
src/features/ics-calendar/__tests__/icsReader.test.ts
src/features/ics-calendar/icsBuilder.ts
src/features/ics-calendar/icsReader.ts
src/features/ics-calendar/index.ts
src/features/index.ts
src/features/ocr-parser/__tests__/ocrTextPipelineArms.test.ts
src/features/ocr-parser/index.ts
src/features/ocr-parser/ocrTextPipeline.ts
src/features/qr-scanner/__tests__/qrScanner.test.ts
src/features/qr-scanner/__tests__/qrScannerBrowser.test.ts
src/features/qr-scanner/index.ts
src/features/qr-scanner/qrScanner.interface.ts
src/features/qr-scanner/qrScanner.ts
src/features/qr-scanner/qrScannerBrowser.ts
src/features/reminders/__tests__/reminderSchedule.test.ts
src/features/reminders/index.ts
src/features/reminders/reminderSchedule.ts
src/features/viewport/index.ts
src/features/viewport/zoomFocalPoint.ts
src/utils/README.md
src/utils/__tests__/asyncSubmitLock.test.ts
src/utils/__tests__/asyncSubmitLockHook.test.ts
src/utils/__tests__/canvasUtils.test.ts
src/utils/__tests__/canvasUtilsBranches.test.ts
src/utils/__tests__/comboboxListPlacement.test.ts
src/utils/__tests__/comboboxNav.test.ts
src/utils/__tests__/controlledImage.ts
src/utils/__tests__/jsonResponse.ts
src/utils/__tests__/perfTiming.test.ts
src/utils/__tests__/useKeyboardInset.test.ts
src/utils/__tests__/useVirtualWindowBranches.test.ts
src/utils/__tests__/virtualWindow.test.ts
src/utils/canvasUtils.ts
src/utils/comboboxListPlacement.ts
src/utils/comboboxNav.ts
src/utils/perfTiming.ts
src/utils/useAccessibleDialog.ts
src/utils/useActionNotice.ts
src/utils/useAsyncSubmitLock.ts
src/utils/useKeyboardInset.ts
src/utils/useVirtualWindow.ts
tsconfig.json
vitest.config.ts
vitest.setup.jsdom.ts
```

## Appendix — source of this page

- State page: `docs/agent/state/SHAPE-50-EMPTY-REPO-2026-12-24.md` on branch `shape50-work` off `origin/main` `4d479735`.
- Engine reference: submodule `packages/engine` `b0d65fc8` (`v0.1.0-alpha.4`), read-only; no engine file changed.
