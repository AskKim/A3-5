SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Duplicate helper names, 2026-12-25

**Last-Edited Timestamp:** 2026-12-25
**Job:** duplicate helper name cleanup on fresh `origin/main` `36a63bc25` (branch `spaghetti/helper-names-2026-12-25`, `packages/engine` at `c169fd134`).
**Result:** 12 groups resolved (8 merged, 4 renamed). The duplicate-helper scanner reports 0 groups.

## PART 1 — FOR HUMANS

The helper scanner found 12 groups of functions or arrow helpers declared more than once in `src/` with differing bodies. Each group got one commit. The 8 groups whose bodies matched after whitespace were merged into one helper and every importer was repointed. The 4 groups whose bodies did different jobs were renamed so each name says what it does, and every importer was updated.

No wording, id, label, test selector or behaviour changed. No test was added. No budget number changed.

### Groups

| Helper name | Files | Action | New name |
| --- | --- | --- | --- |
| `webOAuthRedirectPath` | `src/storage/cloudAppFolderSync.ts`, `src/app/pedigreeCalendarClient.ts` | merged | `webOAuthRedirectPath` in `src/utils/loopbackOAuthRedirect.ts` |
| `pad` (3 copies) | `src/domain/models/helpers.ts`, `src/domain/syncAndExports.ts`, `src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx` | merged | `padTwoDigits` in `src/domain/syncAndExports.ts` |
| `isSampleParent` | `src/components/SampleParentWarning.tsx`, `src/components/bench/BenchQuickAddModal.tsx`, `src/components/herd/AnimalEditorSections.tsx` | merged | `isSampleParentId` in `src/components/SampleParentWarning.tsx` |
| `reportReadFailure` | `src/storage/localSyncFolderHandles.ts`, `src/storage/localSyncChannels.ts` | merged | `createReadFailureReporter` in `src/storage/localSyncFolderHandles.ts` |
| `afterPaint` | `src/components/DevelopmentScreen.tsx`, `src/components/WipedStorageRecoveryModal.tsx` | merged | `afterPaint` in `src/utils/browserUiHelpers.ts` |
| `onBeforeUnload` | `src/components/AnimalEditorModal.tsx`, `src/components/SpeciesMemoScreen.tsx` | merged | `onBeforeUnload` in `src/utils/browserUiHelpers.ts` |
| `resolve` | `src/components/animalEditor/useAnimalEditorForm.ts`, `src/components/herd/useHerdFilterState.ts` | merged | `resolveStateUpdate` in `src/utils/browserUiHelpers.ts` (imported as `resolve` in reducers) |
| `abortOnParent` | `src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx` | merged | `createAbortOnParent` in `src/utils/browserUiHelpers.ts` |
| `plural` | `src/components/breeding/KindlingCsvImportCard.tsx`, `src/domain/importers/conflictResolver.ts` | renamed | `formatKindlingCount` (Kindling); `formatCountNoun` (conflict resolver) |
| `fail` | `src/components/breeding/KindlingCsvImportCard.tsx`, `src/storage/storageNamespace.ts` | renamed | `failKindlingImport`; `recordNamespaceFailure` |
| `walk` | `src/domain/importers/conflictResolver.ts`, `src/domain/pedigreeAnalytics.ts` | renamed | `keepSampleParentChain`; `accumulateAncestorBranch` |
| `detectCurrentDeviceTier` | `src/storage/webImageOptimizer.ts`, `src/app/ports/imageOptimizer.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, 5 component test files and `src/app/__tests__/imageOptimizerTierParity.test.ts` | renamed | `detectCurrentDeviceCapabilityTier` (storage); `detectCurrentDeviceTierForPhotos` (app port) |

### Bundle size

The keeper precache must not grow past its ceiling. Measured with `npm run verify:bundle-budget -- --build` (final numbers after merging `origin/main` `95af1daed`):

| Direction | Before (base `36a63bc25`) | After |
| --- | --- | --- |
| Keeper (base `/`) | 123 precache entries / 4659 KiB, boot 18 chunks / 1206 KiB | 123 precache entries / 4661 KiB (ceiling), boot 18 chunks / 1207 KiB |
| Dev preview (base `/A3-5/`) | 131 precache entries / 4994 KiB, boot 18 chunks / 1209 KiB | 131 precache entries / 4996 KiB, boot 18 chunks / 1210 KiB |

`src/utils/browserUiHelpers.ts` is anchored in the boot chunk through a re-export in `src/utils/timingConstants.ts`, so it adds no precache entry. The merged main changes raised the keeper size, and small trims keep the keeper at 4661 KiB, inside the ceiling with 264 bytes to spare. `scripts/chunk-budget.json` was read and not changed: keeper `precacheKiB` 4661, boot 1213; dev preview `precacheKiB` 5017.

### Checks

- `npx tsc --noEmit`: pass.
- Focused tests for changed files: pass.
- `npm run verify:gates`: pass.
- `npm run verify:bundle-budget -- --build`: pass in both directions.
- `npm run audit:docs -- --check`: pass.
- No `prompts/master_system_prompt.md`, `AGENTS.md`, GitHub deploy file, `AskKim/Pedigree`, `AskKim/A3-6`, guarded schema file or budget number was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Scan:** every function declaration and arrow helper declared in non-test `src/` files was compared by name with `scripts/scan-duplicate-helpers.ts`; the full same-name list ended at 0 groups after the 12 commits.
- **Committed groups:** 12 group commits from `41f5371f1` (OAuth) to `efe4584bc` (device tier), plus `0eb29ceda` for byte trims (moved `padTwoDigits` to `src/domain/syncAndExports.ts`, kept `createAbortOnParent` in `browserUiHelpers.ts`, compacted touched helpers).
- **New module:** `src/utils/browserUiHelpers.ts`, anchored through a re-export in `src/utils/timingConstants.ts`; `src/utils/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `KNOWLEDGE_BASE.md` and `docs/agent/rules/AGENT_READING_MAP.md` were updated for it.
- **Merge sync:** `origin/main` `95af1daed` was merged into the branch, conflict fixes updated the refactored `useAnimalEditorModalState.ts` and `AnimalEditorModal.tsx`, and the keeper precache was trimmed from 4662 KiB to 4661 KiB.
- **Files changed:** source files in the table above plus this state page and its index rows in `docs/README.md` and `docs/agent/README.md`.
