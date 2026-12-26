SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster D (dead exports, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-d.yaml`, id `PREFLIGHT-WARTS-R11-D-DEAD-EXPORTS`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `2cc7a80dd66bb4188fc4a3e01347d9df6e7095b5`.

## PART 1 — FOR HUMANS

### Change

Re-ran the 2026-12-25 spaghetti-audit dead-export measurement on current `main`: a Babel AST pass over production `src/` runtime value exports (type-only exports and tests excluded), with identifier reads checked across `src/`, `scripts/`, `checks/`, `skills/` and `packages/engine/src` (1,853 `.ts`/`.tsx` files; 3,149 runtime exports before edits).

**Candidate count on current `main`: 24** runtime exports had no identifier read in another file. Each candidate was checked for readers the audit cannot see: dynamic import, `import.meta.glob`, registry key, string-built path, test double and source-string test or evidence anchor.

Actions: **2 deleted** (no reader at all), **21 un-exported** (own-file reader only), **1 kept** (pending owner-register decision). Candidate count after the edit: **1 kept, 0 removable**. No indirect reader was found for either deleted name; the dynamically imported modules that hold un-exported names read only other exports, and the two evidence anchor strings in `src/domain/humanAttentionRegister.ts` stay present because those names were un-exported, not removed.

### Deleted (2 names, no reader at all)

| File | Symbol | Evidence |
| --- | --- | --- |
| `src/app/pedigreeCalendarClient.ts` | `getGoogleCalendarRedirectUri` | Own-file reads 0; no other identifier, string, registry, dynamic-import, glob or test reader. |
| `src/hooks/workspaceStore/storeFacades.ts` | `selectShellFacade` | Own-file reads 0; no other identifier, string, registry, dynamic-import, glob or test reader. |

### Un-exported (21 names, own-file reader only)

| File | Symbols |
| --- | --- |
| `src/app/moduleHiderIds.ts` | `SANDBOX_MODULE_OVERRIDES_STORAGE_KEY` |
| `src/app/pedigreeCalendarClient.ts` | `getShippedGoogleCalendarClientId` |
| `src/app/ports/incomingFile.tsx` | `installShareIntakeObserver` |
| `src/components/CalendarImportModal.tsx` | `MAX_ICS_FILE_BYTES`, `MAX_ICS_EVENTS` |
| `src/domain/backupArchive.ts` | `backupZipOversizeWarning` |
| `src/domain/importers/pedigreeImportEngine.ts` | `parseShowLine` |
| `src/domain/models/helpers.ts` | `shiftIsoDateByMonths`, `normalizeClearedCarrierList` |
| `src/domain/promptsCatalog.ts` | `isCataloguedPromptPath` |
| `src/domain/routePaths.ts` | `ROUTE_PATH_SLUGS` |
| `src/hooks/workspaceStore/syncStateSlice.tsx` | `selectPendingOperationCount` |
| `src/hooks/workspaceStore/useShowAndFeedActions.ts` | `applyShowLegDeltasAction`, `saveShowAction` |
| `src/hooks/workspaceStore/useSpeciesOrdering.ts` | `reorderSpeciesCardsUnqueued`, `moveSpeciesHubBlockAction` |
| `src/storage/crashLogStore.ts` | `reportLoggerSelfFailure` |
| `src/storage/sqliteSnapshotReaders.ts` | `MAX_SNAPSHOT_TABLE_ROWS` |
| `src/storage/vetDocsFolder.ts` | `PREFERRED_WIKI_SOURCES_LS_KEY`, `writeLocalVetDocsMeta` |
| `src/storage/webImageOptimizer.ts` | `stripImageMetadataBytes` |

### Kept (1 name with named reader/registry reason)

| File | Symbol | Reason |
| --- | --- | --- |
| `src/domain/pedigreeDepthRules.ts` | `PEDIGREE_QR_GENERATIONS` | Named in the open owner-register row `decision-qr-module-scope` (`src/domain/humanAttentionRegister.ts:826`: should it apply to the share card or be retired); no code reader, kept pending Kim's decision. |

### Checks

- `npx tsc --noEmit` — PASS.
- Focused touched tests (25 files, 370 tests) — PASS.
- `npm run verify:test-baseline` — PASS (7414 tests, none failed).
- `npm run verify:gates` — PASS.
- `npm run build` — PASS; measured keeper precache 121 entries / 4683.19 KiB on the merged tree (base before merging `origin/main` `f2d95dac5`: 121 entries / 4682.58 KiB).
- `npm run verify:chunks` — PASS; measured 107 chunks, 575 static edges, largest code chunk 367 KiB, precache 121 entries / 4686 KiB of 4686 KiB, boot 18 chunks / 1216 KiB on the merged tree.

## PART 2 — FOR AI / DEVELOPERS

- **Scan method:** temporary Babel parser pass using the repo's `@babel/parser` and `@babel/traverse` (no committed script), parsing `src/`, `scripts/`, `checks/`, `skills/` and `packages/engine/src`. Candidate rule: production `src/` runtime `const`/`let`/`var`/`function`/`class`/`enum`/re-export names whose identifier appears in no other file; type-only exports and tests excluded from being candidates but tests counted as readers.
- **Indirect-reader check:** all 24 candidates checked against dynamic `import(...)`, `import.meta.glob`, registry keys, string-built module paths, test doubles/`importOriginal`, source-text test checks and owner-register/evidence anchor strings. No deleted candidate had a reader of any kind.
- **Kept name:** `PEDIGREE_QR_GENERATIONS` stays exported because the owner-register row asks whether it applies or is retired; its only mentions outside its file are docs and that owner-register action string, not running code.
- **Scope:** 17 source files changed (16 with un-exports, plus `pedigreeCalendarClient.ts` and `storeFacades.ts` with deletions; `pedigreeDepthRules.ts` unchanged). No new dependency, no new script, no `as any`, no `@ts-ignore`, no prompt/AGENTS/deploy/budget/keep-off/engine change.
