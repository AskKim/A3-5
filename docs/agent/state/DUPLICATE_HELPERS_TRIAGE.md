SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-29

# Duplicate-helper triage — 2026-12-29

Triaged from the 2026-12-28 full-sweep MED findings: `spaghetti-audit` and `reusability-audit` both
named the `npm run scan:duplicate-helpers` list (COUNT 53 on `origin/main` `234b35186`). Work order
`SWEEP-2026-12-28-MED-LOW`.

## PART 1 — FOR HUMANS

The helper scan lists names that two or more files define with different bodies. The same name in two
files is not always a copy: the app has many small `handleSave`/`handleCopy` handlers, and store
actions that load a unit module and hand the call to it. The scan cannot tell those from a real copy.

This landing merged the one group that was a safe real copy without growing the build: `readRows`
(both CSV importers now use `readCsvFileRows` in `src/domain/inputSanitization.ts`). The scan now
prints COUNT 52. `getDefaultStorage` is a real copy too, but a shared module for it adds one
all-modules build chunk and that build sits at its fixed ceiling, so it stays split for now.

The other 52 groups stay on purpose; Part 2 says why for each one. Run `npm run scan:duplicate-helpers`
to see the live list.

## PART 2 — FOR AI / DEVELOPERS

Run `npm run scan:duplicate-helpers -- --details` to print each body. The 53 groups from the sweep
triage as follows; any group not named as consolidated is a keep, never an unopened copy.

### Consolidated in this landing (1 group, 3 files)

| Group | Canonical home | Files changed |
| --- | --- | --- |
| `readRows` | `src/domain/inputSanitization.ts` (`readCsvFileRows`) | `importers/kindlingCsvImport.ts`, `importers/taskCsvImport.ts` |

`readCsvFileRows` takes the refusal sentences as options because the two importers keep different
wording; the task importer also passes the unclosed-quote sentence, which kindling does not check.
It lives in `inputSanitization.ts` because both importers already import that file: a new shared
module across their two route chunks added a chunk, and the audit-build chunk ceiling is fixed at
143 (`npm run build:audit && npm run verify:audit-budget`).

### Keep — lazy-load delegation wrappers (8 groups)

The store action file defines the same name as the unit module it lazy-loads and delegates to:
`applyShowLegDeltasAction`, `exportSqliteBytesAction`, `importSqliteBytesAction`,
`inspectSqliteRestoreBytesAction`, `restoreAnimalsForUndoAction`, `revertBenchEntryAction`,
`downloadBlobDirect` (hooks wrapper -> `@utils/webFileActions`), `shareTextFileOrDownload`
(`app/pedigreeAppWiring.ts` -> `@utils/webFileActions`). The scan normalises whitespace, so the
wrapper and the unit body differ by construction. Removing the pair would remove the dynamic-import
seam that keeps the chunk split.

### Keep — barrel re-exports (3 groups)

`dumpIndexedDbDatabaseToOpfs`, `dumpRawRecordsToOpfsRecoveryBackup`, `inspectOpfsNamespaces`:
`src/storage/opfs/index.ts` re-exports the implementation from `rawDump.ts` and `inspection.ts`
through typed wrappers. Same pattern, same reason.

### Keep — same name, behaviour differs on purpose (9 groups)

| Group | Why it stays split |
| --- | --- |
| `getDefaultStorage` | Eleven private copies in domain preference files, and the cleanest consolidation candidate. A new shared module imported by all eleven adds one chunk to the all-modules build: local `npm run verify:audit-budget -- --build` measured 143 chunks (at the ceiling) and CI with `DEV_PAGES_REPO` set measured 144, crossing the fixed 143 ceiling. Until a chunk cut frees room, the copies stay; a ceiling raise is out of scope. |
| `safeCents` | `economicsLedger/shared.ts` clamps and rounds any finite number; `judgeNotebook.ts` keeps only positive finite values unrounded. Pointing judge notebook at the ledger helper measured 145 audit-build chunks against the 143 ceiling (`npm run build:audit && npm run verify:audit-budget`), so it stays split; a ceiling raise is out of scope. |
| `normalizeSpeciesKey` | `benchSession.ts` folds whitespace to `_` for a storage key; `dashboardPresets.ts` only trims and lowercases. |
| `storageKeyForSpecies` | `breedingRestWindow.ts` keeps spaces; `nestboxPlanner.ts` replaces them with `-`. Both prefixes and keys are pinned by tests. |
| `openSqliteIdb` | `browserCachePurge.ts` opens the plain database; `sqliteIdbPersistence.ts` also migrates a legacy database. |
| `safeStorage` | `readOnlySafeMode.ts` probes `window.localStorage`; `workspaceStore/pendingKeeperAction.ts` wraps `getSafeLocalStorage` from `@storage/storageProbes`. Different layers. |
| `PwaInstallBanner` | `ShellModals.tsx` is a deliberate no-op stub because boot-locked `src/App.tsx` still mounts it; the real component is `components/PwaInstallBanner.tsx`. |
| `isPlainObject` | Two-line guard in `dataHealthCheck/shared.ts` and `savedViews.ts`; importing across those domain features would couple them for one expression. |
| `utf8ByteLength` | `transferPacket.ts` (domain) and `localSyncFolderHandles/deltaFiles.ts` (storage) agree for every well-formed string; a shared home would add a cross-layer module for eight lines. Candidate only if a third caller appears. |

### Keep — local closures in component scope (30 groups)

Same name, unrelated bodies, never exported: `add`, `byName`, `clean`, `dfs`, `emit`,
`formatParent`, `go`, `handleCancel`, `handleConfirmDelete`, `handleCopy`, `handleDismiss`,
`handleDownload`, `handleExit`, `handleKeyDown`, `handlePointerDown`, `handleResetDefaults`,
`handleSelectPreset`, `handleSelectThermalPreset`, `handleStorage`, `keep`, `notify`, `onKeyDown`,
`onStorage`, `openCalendarImport`, `refresh`, `selectTabAt`, `set`, `sync`, `update`, `walk`.

### Keep — duplicate CSV import card flow (2 groups, candidate)

`handleFile` and `savePlan` in `components/breeding/KindlingCsvImportCard.tsx` and
`components/tasks/TasksCsvImportCard.tsx` follow the same upload/save flow, but kindling keeps the
sample-parent skip and the sentences differ. Not merged here: it is a UI flow change and needs the
browser look check. Recorded as the next candidate if a third card appears.
