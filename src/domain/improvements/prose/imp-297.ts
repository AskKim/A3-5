/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-297, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_297: ImprovementProse = {
  summary: '`src/components/herdScreenStoreProps.ts` is the second consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildHerdScreenProps` takes the animal, photo, backup, sync, species and husbandry facades and returns `ComponentProps<typeof HerdScreen>`. The herd registry reads no shell key, so the shell facade is deliberately not in its input type; the narrowed snapshot and active species arrive as arguments, and the shell callbacks are the five that belong to `App` (pedigree, withdrawal focus, bench, health reference, constrained device). The wiring moved verbatim, including the `undefined` second argument of `saveAnimal` and every `void` prefix: `src/App.tsx` 2,447 -> 2,403 lines, SHA-256 re-pinned in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. `src/components/__tests__/speciesDashboardStoreProps.test.tsx` (3 cases) pins the first builder against a real store on the in-memory adapter rather than a hand-made stub: the species adapters forward the active species name to `moveSpeciesHubBlock`, `reorderSpeciesHubBlocks`, `locateConflictsInHerd` and `migrateAnimalsSpecies`; `onTogglePinSpecies`, the three species deletes, both highlight clears and `onHideSummaryGrid` return `undefined` while the last one still sends `{ showHomeSummaryGrid: false }` with `{ silent: true }`; and unmodified hand-offs stay the same function reference. Measured: 113 chunks / 644 static edges / 24 cycles, `largestChunkKiB` 374 and `precacheEntries` 143 are unchanged, and `precacheKiB` stays 6,472. Two measured raises come from this change: the builder module joins the entry chunk, so `boot.maxKiB` 1,216 -> 1,217, and the entry prose moves `dataChunkKiB` 857 -> 861. The numeric pins in the previous entry are now shape tokens so the next entry does not break them.',
  userIntent: 'The herd registry was the second screen wired field by field in `src/App.tsx` — 37 attributes, three of them adapters and a settings patch — and the first builder had no test, so the two things a type cannot catch there (which species name an adapter forwards, and whether a `void` wrapper really returns nothing) were unverified.',
  restorePlaybook: [
    'Screen props builders live in `src/components/` and take only the facades that screen reads; a screen that reads no shell key leaves the shell facade out of its input type.',
    'Pin adapter behaviour with spies typed through `vi.fn<SpeciesDashboardStore[\'key\']>()` against a mounted store, never against a cast stub.',
    'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.',
  ],
};
