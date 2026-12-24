SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# DEAD-EXPORTS-2 — second dead-export sweep — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Job:** second careful sweep of runtime exports that no file in the repo imports, on fresh `origin/main` `9a73e26ae` with `packages/engine` at `9dc381f40`.
**Branch:** `spaghetti/dead-exports-2-2026-12-24`.
**Scan scope:** 1,922 TypeScript/TSX files (`src/`, `scripts/`, `checks/`, root config files, and `packages/engine/src/`). Parser-AST pass; comments and string contents are not imports.

## PART 1 — FOR HUMANS

### Count

- Recomputed runtime exports with **no file importing them** on base `9a73e26ae`: **175**.
- **Removed: 137** symbols (135 from that base, plus one new strict dead export from merged `origin/main` `c5bf82b04` in `src/storage/databaseStore.ts`, plus one from the second merge `5ec37af53` in `src/storage/storageNamespace.ts`).
  - 124 un-exported (removed the `export` keyword only; the code stays and still runs).
  - 5 deleted because nothing used them inside their own file either.
  - 6 removed from dead re-export statements.
- **Kept: 40** symbols, grouped by reason below.
- Type-only exports (`interface`, `type`, `export type { ... }`) were excluded from the count: they emit no runtime code and are a type-only public surface.

### Removed, by batch

| Batch | Commit | Removed | What |
| --- | --- | --- | --- |
| 1 | `a9693f80a` | 112 | 110 script symbols un-exported (44 files); deleted unused `readCliBase` (`scripts/siteIdentity.ts`) and `fontFailureHint` (`scripts/browser-harness.ts`). |
| 2 | `826d8a9bc` | 23 | 14 app/domain/hook/config symbols un-exported; deleted unused `PHOTO_MEASURED_LADDER_NOTE`, `PHOTO_LADDER_WAITING_TEXT` (`src/app/ports/imageOptimizer.ts`) and `HUMAN_REGISTER_ITEM_IDS` (`src/domain/humanAttentionRegister.ts`); removed 6 dead re-exports (`buildQuickParentAnimal`, `normalizeClearedCarrierList`, `EVANS_XML_PLATFORM_ID`, `EVANS_XML_PLATFORM_NAME`, `DB_WRITE_LOCK_NAME`, `PEDIGREE_SQLITE_SCHEMA`). |

| 3 | `ae78a420b` | 1 | Un-exported `DATABASE_LANE_EPOCH_FILE_NAME` after merging `origin/main` `c5bf82b04`; it is read only inside `src/storage/databaseStore.ts`. |
| 4 | after the second main merge | 1 | Un-exported `getDeploymentScopeUrl`, added by merged `origin/main` `5ec37af53` and read only inside `src/storage/storageNamespace.ts`. |

`KNOWLEDGE_BASE.md` was regenerated with `npm run knowledge:write` and committed alone in `31b0a9bd8` (the base sweep; the later un-export does not change line counts).

### Kept — 40 symbols

| Reason | Count | Symbols / files |
| --- | --- | --- |
| Module reached by a dynamic `import()`, lazy facade, route, worker or test mock (kept as entry-point reachable) | 28 | `CURRENT_POOL_FORMAT_VERSION` (`sqliteOpfsVfsLoader`); `installShareIntakeObserver` (2 tests); `FORCED_ENABLED`, `withForcedEnabledModules` (4 tests); `DevelopmentRouteView`, `SettingsRouteView` (routes); `base64ToBytesPure`, `binaryToDataUrl`, `bytesToBase64Pure`, `dataUrlToBinary` (`backupArchive`, worker/import actions); `APP_SCHEMA_BUILD_TAG`, `buildEmptyFallbackSettings`, `buildEmptyShellSnapshot`, `extractVaultJsonTextFromPayload` (`backupVault`); `importMergeSummaryLines`; `buildSampleSpeciesMemo`; `run` (`closeKindlingCheckChoresLazy`); `logBreedingAction` (`logBreedingActionLazy`); `b`, `c`, `r` (`pendingKeeperAction` boot facade); `selectPendingOperationCount`; `COLD_STORE_MIGRATION_FAILED_NOTICE`, `runStartupColdStoreMigration`; `MAX_IN_MEMORY_DEBUG_ENTRIES`, `getInMemoryDebugEntries`; `buildSampleSeedSnapshot`; `shellManifestUrl` |
| Test-only helper or fixture file (`__tests__`), not app runtime | 8 | `ControlledImage` (engine and `src/utils/__tests__` copies), `jsonResponse` (engine), `ledgerEntry`, `projectBook` (`economicsFixture`), `assignment`, `expense`, `buildWorkspace` (`judgeFixture`) |
| Test reaches the symbol through `vi.mock(..., importOriginal)` rather than an import | 1 | `buildStorageStressSpeciesProfile` (`src/domain/storageStress.ts`) |
| Engine package constant kept without editing the submodule | 1 | `NATIVE_OAUTH_REDIRECT_URI` (`packages/engine/src/engine/bridge/nativeOAuth.ts`) — the app keeps its own literal copy; the submodule is not pushed by this chat |
| Named in an open owner-register row as a pending decision | 1 | `PEDIGREE_QR_GENERATIONS` (`src/domain/pedigreeDepthRules.ts`) |
| Prior kept list names a test title that mentions it | 1 | `saveShowAction` (`src/hooks/workspaceStore/useShowAndFeedActions.ts`) |

### Largest kept groups and why they stay

- **Dynamic-import and lazy-chunk facades (28).** The module is loaded through `import()` from a route, worker or lazy hook, or through a boot facade that calls the short alias. A static import does not exist, so the scan cannot see the reader. Keeping them matches the rule that an export reachable from an entry point is not dead. The four `backupArchive` and four `backupVault` re-exports are the least certain items here: the module is dynamically imported, but no dynamic caller destructures those exact names.
- **Test-only helpers (8).** These files live under `__tests__` and are test entries, not production API. Two engine copies are left untouched because `packages/engine` is a submodule whose remote this chat cannot push.
- **One test-mock symbol (1).** `buildStorageStressSpeciesProfile` is called as `actual.buildStorageStressSpeciesProfile()` inside `vi.mock(..., importOriginal)`; a static scan sees no import.
- **Three narrow single keeps.** `NATIVE_OAUTH_REDIRECT_URI` is a public engine constant mirrored in the app; `PEDIGREE_QR_GENERATIONS` is named in the QR owner-register question; `saveShowAction` is named by a test title and was on the previous kept list.

### Could not decide / left open

- The engine submodule (`packages/engine`) has no write path from this cloud chat. Its runtime dead exports were already gone on current main; the 4 remaining candidates are kept above, not removed.
- No removal broke a caller. `tsc`, `oxlint`, the focused tests after each batch, the full unit suite, `verify:gates` and both bundle-budget directions passed.
- No budget number was edited. On base `9a73e26ae` dev preview measured 4,976 KiB of the 4,982 KiB ceiling and keeper 4,644 KiB of 4,655 KiB; after merging `origin/main` `c5bf82b04` the final tree measured dev preview 4,981 KiB of 4,982 KiB and keeper 4,649 KiB of 4,655 KiB. No code cut was needed.

## PART 2 — FOR AI / DEVELOPERS

- **Method:** Babel parser AST pass over 1,922 `.ts`/`.tsx` files; alias resolution for `@engine/*`, `@features/*`, `@domain/*`, `@app/*`, `@utils/*`, `@/` and `@askkim/offline-pwa-engine/*`; module-level `import()`, namespace imports, string mentions and identifier reads collected as keep hints.
- **Candidates:** 3,594 runtime exports; 175 had zero importers in any other file. All 175 were classified: 135 removed, 40 kept.
- **Verification:** `npm run lint` (`tsc --noEmit`) pass; `npm run lint:code` (oxlint) 0 errors; focused tests pass per batch; `npm test` 852 files / 9,348 tests pass on the merged tree (`849 / 9,324` before the merge); `npm run verify:gates` pass on both trees; `npm run verify:bundle-budget -- --build` pass both directions; `verify:decisions` pass.
