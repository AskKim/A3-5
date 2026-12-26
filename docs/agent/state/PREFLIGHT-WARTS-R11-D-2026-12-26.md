SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster D (dead exports, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-d.yaml`, id `PREFLIGHT-WARTS-R11-D-DEAD-EXPORTS`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `78eaa2a80` after `git submodule update --init` and `npm ci`.

## PART 1 — FOR HUMANS

### Measurement

Re-ran the audit's own export census on current `main`: a Babel parser AST pass over every `.ts`/`.tsx` file in `src/`, `scripts/`, `checks/`, `packages/engine/src/`, `skills/` and root configs (1,856 files). It resolves `@/`, `@domain`, `@app`, `@utils`, `@engine`, `@features` and `@askkim/offline-pwa-engine/*`, counts named, default, namespace, barrel (`export *`) and string-literal dynamic `import()` readers, and excludes type-only exports. Runtime value exports: 3,953.

- **Candidate count before:** **77** exports with no importer in any other file.
- **Candidate count after:** **18** kept exports (1 app constant, 4 chunk-anchor helpers and 13 in the `packages/engine` submodule). 59 candidate names were removed: 20 deleted names and 39 un-exported candidate declarations. In addition, 3 dead re-export entries were deleted and their declarations stay un-exported (`clampTreeZoom`, `resolveOpeningTreeScroll`, `isWireAuthor`), listed under Un-exported only, and 2 more declarations (`getRemindersPort`, `setRemindersPort` in `src/app/ports/reminders.tsx`) were un-exported after a later `main` merge added that port. The two lists therefore hold 20 Deleted names and 41 Un-exported names: 61 names were removed in total, counting each name once (59 candidate names plus those 2), with no name in both lists; the 23 deleted export entries are those 20 deleted names plus the 3 dead re-exports.

### Hidden-reader checks

Each candidate was checked for readers the census cannot see:

- **Dynamic import:** every `import('...')` in `src/`, `scripts/` and `checks/` (510 occurrences) was read; literal module paths mark their exports as reachable. No candidate lives in a dynamically imported module.
- **Vite `import.meta.glob`:** the four `import.meta.glob` sites read only JSON/Markdown files (`storageStressSites.json`, `suggestions-backlog.md` and prompt prose); none matches a candidate module.
- **Registry keys and string-built paths:** a word-boundary text scan of every `.ts`/`.tsx`/`.js`/`.mjs`/`.cjs` file (including JSON/config and tests) for each candidate name; no remaining candidate has a string, registry or test-double mention outside its own file except the kept reader named below.
- **Test doubles:** test files were included in the import census and the text scan, covering `vi.mock` factories and `importOriginal` use.

### Kept names (18) and their reader

| Name | File | Reader |
| --- | --- | --- |
| `afterPaint`, `createAbortOnParent`, `onBeforeUnload`, `resolveStateUpdate` | `src/utils/timingConstants.ts` | Hidden bundle reader: the re-export anchors the shared `browserUiHelpers` module so boot-loaded screens keep one precache chunk; removing it made `verify:bundle-budget` measure 116 dev chunks and 5022 KiB precache, over the 115 / 5021 ceilings. |
| `PEDIGREE_QR_GENERATIONS` | `src/domain/pedigreeDepthRules.ts` | Named in the open owner-register QR question (`src/domain/humanAttentionRegister.ts`); kept by the prior dead-export sweep too. |
| `NATIVE_OAUTH_REDIRECT_URI` | `packages/engine/src/engine/bridge/nativeOAuth.ts` | Public constant of the engine package; the app mirrors its own literal in `src/storage/cloudAppFolderSync.ts`. |
| `MAX_DELIMITED_TABLE_TRUNCATION_DETAILS`, `DEFAULT_DELIMITED_TABLE_MAX_CELL_LENGTH`, `DEFAULT_DELIMITED_TABLE_MAX_HEADER_LENGTH` | `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | Inside the `packages/engine` submodule; no engine commit can land from an A3-5 chat. |
| `DEFAULT_CSV_CELL_MAX_LENGTH` | `packages/engine/src/engine/codecs/textFormats.ts` | Inside the `packages/engine` submodule. |
| `filterAndSliceKeys` | `packages/engine/src/engine/storage/browserStorageAdapters.ts` | Inside the `packages/engine` submodule. |
| `escapeIcsText`, `formatIcsAlarmTrigger` | `packages/engine/src/features/ics-calendar/icsBuilder.ts` | Inside the `packages/engine` submodule. |
| `ControlledImage` | `packages/engine/src/utils/__tests__/controlledImage.ts` | Inside the `packages/engine` submodule. |
| `jsonResponse` | `packages/engine/src/utils/__tests__/jsonResponse.ts` | Inside the `packages/engine` submodule. |
| `appPerfTimings` | `packages/engine/src/utils/perfTiming.ts` | Inside the `packages/engine` submodule. |
| `ACTION_NOTICE_MIN_MS`, `useActionNotice` | `packages/engine/src/utils/useActionNotice.ts` | Inside the `packages/engine` submodule. |

### Deleted names (20 names, no reader at all; 23 export entries removed including 3 dead re-exports named under Un-exported)

- `src/app/appConfig.interface.ts`: `isModuleEnabled` (dead re-export; readers import `@engine/primitives/appConfig` directly).
- `src/components/home/homeClasses.ts`: `ALERT_BTN` (unused constant; `HomeSpeciesCard` defines its own copy).
- `src/components/pedigree/pedigreeTypes.ts`: two dead re-export entries removed (the declarations stay in `usePedigreeScreenBindings.tsx`, now un-exported and listed under Un-exported).
- `src/domain/importers/pdfScanExtractor.ts`: `extractPdfDocumentPages` (dead re-export; the import stays for the wrapper).
- `src/domain/inputSanitization.ts`: `sanitizeCsvFormulaCell`, `escapeRegExp` (dead re-exports; callers import the engine primitives directly).
- `src/native/__tests__/pedigreeBridgeTestHelpers.ts`: `asAdapter` (unused helper).
- `src/storage/databaseStore.ts`: `resetDatabaseChangeForTests` (dead re-export; tests import `./databaseChange` directly).
- `scripts/lib/doc-claims.ts`: `CLAIM_FILE_SKIP_DIRS`, `claimsOnLine`, `renderClaim`, `summary` (unused; the doc-claims CLI and test that read them were pruned).
- `scripts/lib/stagingClaims.ts`: `takeableLine` (unused; its CLI was pruned).
- `scripts/lib/teamAsk.ts`: `askEntryProblems` (unused); dead re-exports `centralStamp`, `isCentralClock`, `oneLine`, `resolveAuthor` (the `isWireAuthor` dead re-export is removed and listed under Un-exported only).
- `scripts/lib/teamWire.ts`: `entryProblems`, `sizeClaimReport`, `newestEntry` (unused).

### Un-exported names (41, internal reader)

- `src/app/ports/reminders.tsx`: `getRemindersPort`, `setRemindersPort`.
- `src/components/CalendarImportModal.tsx`: `MAX_ICS_FILE_BYTES`, `MAX_ICS_EVENTS`.
- `src/components/__tests__/support/economicsFixture.tsx`: `ledgerEntry`, `projectBook`, `workspace`.
- `src/components/__tests__/support/judgeFixture.tsx`: `assignment`, `expense`, `buildWorkspace`.
- `src/components/pedigree/usePedigreeScreenBindings.tsx`: `clampTreeZoom`, `resolveOpeningTreeScroll` (read inside the hook; the dead re-export in `pedigreeTypes.ts` was removed).
- `src/domain/importers/pedigreeImportEngine.ts`: `parseShowLine`.
- `src/domain/promptsCatalog.ts`: `isCataloguedPromptPath`.
- `src/domain/routePaths.ts`: `ROUTE_PATH_SLUGS`.
- `src/hooks/workspaceStore/syncStateSlice.tsx`: `selectPendingOperationCount`.
- `src/hooks/workspaceStore/useSpeciesOrdering.ts`: `reorderSpeciesCardsUnqueued`, `moveSpeciesHubBlockAction`.
- `src/native/__tests__/pedigreeBridgeTestHelpers.ts`: `diagnosticEvents`.
- `src/storage/__tests__/support/collectionFixtures.ts`: `TS`.
- `src/storage/crashLogStore.ts`: `reportLoggerSelfFailure`.
- `src/storage/sqliteSnapshotReaders.ts`: `MAX_SNAPSHOT_TABLE_ROWS` (also named as evidence in `humanAttentionRegister.ts`; the declaration keeps the name).
- `src/utils/__tests__/webFileActionsFixture.ts`: `removeShareApi`.
- `scripts/agent-rules.ts`: `rulesReceiptPath`, `RULES`.
- `scripts/cleanup-failed-branches.ts`: `ISSUE_MARKER`, `ISSUE_LABEL`.
- `scripts/lib/doc-claims.ts`: `DOC_SOURCE_SKIP_DIRS`, `normalise`, `checkablePath`, `saysAbsent`, `scriptExists`, `pageExists`.
- `scripts/lib/teamAsk.ts`: `readAskFiles`, `isAnswered`.
- `scripts/lib/teamWire.ts`: `CHAT_AUTHOR`, `readAuthorFiles`, `isWireAuthor` (read inside `teamWire.ts`; the dead re-export in `teamAsk.ts` was removed).
- `scripts/regen-agent-config.ts`: `DIGEST_PATH`, `SKIP_TABLE_LEDGERS`.
- `scripts/verify-zero-coverage.ts`: `findZeroCovered`.

### Checks

- `npx tsc --noEmit` — PASS.
- Focused unit tests for every touched area (72 files, 751 tests) — PASS.
- `npm run verify:test-baseline` — PASS (7,414 tests, none failed).
- `npm run verify:gates` — PASS.
- `npm run verify:landing-tree` — PASS before push.

## PART 2 — FOR AI / DEVELOPERS

- No code behaviour changed: every edit removes `export`, an unused re-export entry, or an unread declaration only. No reader was deleted with a name.
- No new dependency, script, test, gate, ceiling, prompt, `AGENTS.md`, workflow, deploy file or engine-pin change. Engine-submodule files were not edited.
- Files changed: 30 source/script files, this state page, `docs/README.md`, `docs/agent/LIVE_DOCS.txt`, plus the generated files the commit hook refreshes.
