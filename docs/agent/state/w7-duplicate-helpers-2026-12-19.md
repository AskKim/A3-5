SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# W7 duplicate helper cleanup — state page

**Last-Edited Timestamp:** 2026-12-19
**Job:** W7 cleanup job for Bea on fresh `origin/main` `83d64df86`: helper names defined in two or more files with different bodies.
**Base:** fresh `origin/main` `83d64df86` fetched before edits; rebased onto `64518157d` after the pause (no W7 code had landed). Work only in `AskKim/A3-5`; land through the Merge Train.

## PART 1 — FOR HUMANS

The old 2026-12-13 audit counted 34 helper names but had no command to re-run it. This job adds
`npm run scan:duplicate-helpers` (`scripts/scan-duplicate-helpers.ts`): it scans named function
declarations and named function/arrow variables under `src/**/*.ts` and `src/**/*.tsx`, groups by
name across files, and compares bodies after comment and whitespace removal. `-- --with-tests` keeps
test files (the old audit scope); `-- --details` prints the bodies.

**Real count before edits:** 91 non-test source helper names; 361 when test files are included.
**After the safe merges:** 85 non-test names; 355 with tests included.

### Merged safely (same behavior on every call site)

| Name | One shared home | What changed |
| --- | --- | --- |
| `parseDollarsToCents` | `src/domain/models/helpers.ts` | `JudgeNotebookScreen` and `MileageTaxPanel` now import the shared parser; local copies removed. The shared body is the existing `JudgeNotebookScreen` body (same regex, parse, finite/positive check, rounding). |
| `isValidYmdIso` | `src/domain/models/helpers.ts` (already exported) | `breedingCalendar` imports it from `./models` and re-exports the same name, so its public export stays. |
| `xAt` → `chartXAt` | `src/domain/models/helpers.ts` | Both chart panels use one helper with the same one-point-centered / even-spacing formula; local `xAt` copies removed. |
| `sha256HexPure` and nested `rotr` | `src/engine/primitives/crypto.ts` | `backupVaultMerge` now imports the engine helper and re-exports `sha256HexPure`, keeping its public export; the local SHA-256 constants, function and nested `rotr` were removed. |
| `toUint8Array` (engine copies) | `src/engine/binaryEncoding.ts` | `desktopBridgeAdapter` and `platformBridge` use the shared helper; local copies removed. The native bridge copy stays in `src/native/pedigreeBridge.ts` because the native layer cannot import the engine. |
| `detectDelimiter` | `src/engine/codecs/archiveAndCsvUtils.ts` (now exported) | `csvParser` imports the engine helper and its local copy is removed. |

No public export was renamed. No long function body from W1 was touched.

`safeNonNegNumber` in `HerdScreen.tsx` and `WoolHarvestPanel.tsx` (one of the old audit's line-count
examples) had the same normalized body in both files; only formatting and line count differ, so the
new scanner did not list it and W7 left it unchanged. A later SPAGHETTI-W8 landing merged it into
`src/domain/models/helpers.ts`, and both screens now import it from `../domain/models`. `getTouchMetrics`
is listed below because its bodies differ: the pedigree hook uses raw client coordinates while
`printPreviewGestures` converts through `toViewportCoords`.

### Left apart (85 names, with reasons)

The re-scan still lists 85 non-test names. They stay where they are for the reasons below; the
scanner remains the command to list their files and line numbers.

- **Different work under one common name (35):** `add`, `addDaysIso`, `animalLabel`, `at`,
  `canonicalize`, `count`, `countAllSpeciesRecords`, `countSpeciesNonTestingRecords`,
  `countSpeciesTestingRecords`, `createDefaultSubunitOpenMap`, `createMissingSpeciesProfile`,
  `deterministicEntityId`, `diffCalendarDaysIso`, `drawLine`, `drawRect`, `drawText`, `ensureLane`,
  `ensureSpecies`, `escapeCsvCell`, `escapeIcsText`, `escapeRegExp`,
  `exportTimestampedSpeciesBackupAction`, `finalizeHeaders`, `finiteNonNeg`, `finiteNum`,
  `formatBytes`, `formatUtcStamp`, `isZipMagicBytes`, `measure`, `pad`, `push`, `renderAlleleOptions`,
  `renderAncestorCell`, `resolve`, `resolveStorage`. Each pair does different data work, validation,
  defaults, limits, coercion, rendering or return shape. Examples: `escapeCsvCell` uses two different
  length limits; `escapeIcsText` differs on bare CR and coercion; `escapeRegExp` is string-only in
  `supportBundle` and coerces with `String(value ?? '')` in the engine (and importing it added a chunk
  edge over the dev-preview budget); `finalizeHeaders` uses different control-character sanitization;
  `finiteNonNeg`/`finiteNum` differ on rounding, clamping, fallback and sanitized-count behavior;
  `formatBytes` returns `null` in one file and `'not reported'`/KiB units in the other; `isZipMagicBytes`
  checks a prefix in one file and full ZIP magic in the other; `pad` is fixed 2-digit in four files
  and variable-width in `storageStress`; `resolve` includes two local state-setter copies and an
  unrelated Promise resolver; `diffCalendarDaysIso` returns `NaN` in one file and `null` in the other;
  the PDF draw helpers emit different operator layouts; `addDaysIso`, `animalLabel`, `at`,
  `ensureLane`, `ensureSpecies`, `createDefaultSubunitOpenMap`, `deterministicEntityId`,
  `exportTimestampedSpeciesBackupAction`, `count*`, `canonicalize`, `drawText` and `renderAncestorCell`
  each carry different scope or format rules.
- **Local UI callbacks and stateful actions (35):** `cleanup`, `clearOutdatedTasks`, `finish`,
  `finishPinch`, `finishReject`, `flushPinchFrame`, `getTouchMetrics`, `handleApplyStagedPreset`,
  `handleCommit`, `handleConfirmOverCapacityAssign`, `handleExportCsv`,
  `handleInjectDiagnosticTrigger`, `handleKeyDown`, `handlePointerDown`, `handlePointerMove`,
  `handleReset`, `handleRestoreOpfs`, `handleRestoreRolling`, `handleSaveEditedCage`, `handleSubmit`,
  `load`, `logBreedingAction`, `migrateAnimalsSpeciesAction`, `notify`, `onPointerDown`,
  `onTouchMove`, `onTouchStart`, `onWheel`, `publish`, `recordShowLeg`, `run`, `schedule`,
  `setState`, `submitTask`, `sync`. These close over different component state, props, refs and
  handlers; for example `getTouchMetrics` in the pedigree hook uses raw client coordinates while
  `printPreviewGestures` converts through `toViewportCoords` for iframe zoom, and `clearOutdatedTasks`
  / `handleRestore*` / `recordShowLeg` call different callbacks and store actions.
- **Deliberate engine/storage facades (12):** `getSafeLocalStorage`, `getSafeSessionStorage`,
  `probeBroadcastChannelSupport`, `purgeOpfsTmp`, `readTempOpfsFileAsBlob`,
  `registerIndexedDbOpfsDumper`, `resetOpfsProbesForTests`, `supportsLanWebRtcP2p`,
  `triggerIndexedDbOpfsDump`, `withCrossTabLock`, `writeTempOpfsFile`,
  `writeTempOpfsFileStreamed`. The `storageProbes` / `opfsTempStream` / `localSyncFolderHandles` copies
  are thin wrappers that bind storage probe constants or delegate to the engine core; merging them
  would remove the deliberate storage facade boundary.
- **Kept local for a chunk or layer boundary (3):** `readKeeperAction` has an existing shared reader
  in `src/utils/keeperActionField.tsx`, but importing it into `WipedStorageRecoveryModal` added one
  chunk and four static edges (116 chunks / 679 edges against the 115 / 674 dev-preview budget), so
  the one-line local reader stays; `openSaveFailureWarning` is the same DOM focus helper in
  `GettingStartedScreen` and `SaveFailureNotice`, but importing `SaveFailureNotice` would add a
  boot/lazy edge with no neutral shared home, so both local copies stay; `toUint8Array` in
  `src/native/pedigreeBridge.ts` stays because the native bridge cannot import the engine layer.

### Checks

- Focused tests: `src/domain/__tests__/modelsHelpers.test.ts` (including new `parseDollarsToCents`,
  `isValidYmdIso`, `chartXAt` cases), `backupVaultMergeRefusals.test.ts` (new SHA-256 vectors),
  `archiveAndCsvUtilsBranches.test.ts` (new `detectDelimiter` cases),
  `platformBridgeBranches.test.ts` (new `toUint8Array` cases), `csvNumericAndTruncation.test.ts`
  (new delimiter call-site cases), plus `supportBundle.test.ts`, `breedingCalendar.test.ts`,
  `decoupledContracts.test.ts` and `wipedStorageRecoveryReport.render.test.tsx`: 9 files / 115 tests
  pass on the rebased tree.
- `npx tsc --noEmit`: pass.
- `npm run verify:gates`: pass.
- `npm run verify:bundle-budget`: pass in both directions with no ceiling or budget changed — dev
  preview (base `/A3-5/`) 114 chunks / 663 static edges / 133 precache entries / 4953 KiB, boot 23
  chunks / 1217 KiB; keeper (base `/`) 106 chunks / 617 static edges / 126 precache entries / 4602
  KiB, boot 23 chunks / 1213 KiB.
- `npm run scan:duplicate-helpers`: 85 non-test names after edits (91 before); with
  `npm run scan:duplicate-helpers -- --with-tests`: 355 after (361 before).

## PART 2 — FOR AI / DEVELOPERS

- Scan script: `scripts/scan-duplicate-helpers.ts`, npm script `scan:duplicate-helpers`. Default
  scope excludes `__tests__` and `*.test.*`; `--with-tests` includes them; `--details` appends the
  normalized body to each definition line. The scanner compares named function declarations and
  named function/arrow variable declarations in `src/**/*.ts` and `src/**/*.tsx`, ignores `.d.ts`,
  strips comments and collapses whitespace, and reports names in two or more files with at least two
  distinct bodies. Exit 0 always; it prints `COUNT <n>` as the last line.
- Shared homes touched: `src/domain/models/helpers.ts` (`parseDollarsToCents`, `chartXAt`,
  existing `isValidYmdIso`), `src/engine/primitives/crypto.ts` (existing `sha256HexPure`),
  `src/engine/binaryEncoding.ts` (new `toUint8Array`), `src/engine/codecs/archiveAndCsvUtils.ts`
  (existing `detectDelimiter`, now exported). Call sites updated: `JudgeNotebookScreen.tsx`,
  `MileageTaxPanel.tsx`, `FounderAndHeritabilityPanel.tsx`, `GrowthAndSurvivalLab.tsx`,
  `breedingCalendar.ts`, `backupVaultMerge.ts`, `desktopBridgeAdapter.ts`, `platformBridge.ts`,
  `csvParser.ts`.
- Reverted safe-looking merges that broke the bundle graph are not in the tree: `readKeeperAction`
  (new chunk + 4 edges) and `escapeRegExp` (one edge) stay local; `detectDelimiter` was re-tested
  after those reverts and passes the budget, so it stays merged.
- Plan and claim: main moved the open plans out of A3-5 (`eb603cd61`) and dropped the plan
  queue/claims (`df408ca8a`) before this branch landed. The old `docs/plans/workorder-spaghetti-shape-residuals.yaml`
  row update from the pre-rebase commit was therefore dropped with the plan file; the plan now lives
  in `AskKim/staging`, which this A3-5-only job did not touch. The claim was released before landing;
  branch `freebuff/bf002b3d277b211ffee7fd50`, chat `cbf002b`.
