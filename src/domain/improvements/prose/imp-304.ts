/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-304, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_304: ImprovementProse = {
  summary: '`src/components/developmentScreenStoreProps.ts` is the third consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildDevelopmentScreenProps` takes the shell (minus the narrowed snapshot), backup, sync, photo, species and data facades and returns `ComponentProps<typeof DevelopmentScreen>`. The shell keeps only what belongs to it — the snapshot it already holds, the active species name for `locateConflictsInHerd`, the device capability controller, back-to-settings and the import/export hub. The prompts directory and suggestions backlog stay out of the block because Admin owns both (IMP-296). The wiring moved verbatim, every `void` prefix and the three whole-workspace reset wrappers included: `src/App.tsx` 2,403 -> 2,371 lines, SHA-256 re-pinned in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. Measured: 113 chunks / 642 static edges / 22 cycles, `largestChunkKiB` 375, `precacheEntries` 128 and `precacheKiB` 5,203 are unchanged. Two measured raises: the builder joins the entry chunk, so `boot.maxKiB` 1,218 -> 1,219, and this entry prose moves `dataChunkKiB` 874 -> 877.',
  userIntent: 'The developer console is the one screen that can overwrite, repair and purge the whole workspace, and its wiring was the longest block left in `src/App.tsx`: 36 attributes spanning six facets of the store. A shell that owns that map is exactly where a repair button can be wired to the wrong store key without any type noticing.',
  restorePlaybook: [
    'Screen props builders live in `src/components/` and take only the facades that screen reads; the shell keeps the snapshot, the active species and its own navigation callbacks.',
    'The developer console writes workspace-wide state: keep `runHealthCheckAndRepair`, `purgeCorruptedCachesAndRecover` and the three reset actions in the data and species facades, never inline in the shell.',
    'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.',
  ],
};
