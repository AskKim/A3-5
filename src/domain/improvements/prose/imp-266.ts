/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-266, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_266: ImprovementProse = {
  summary: 'Adds `src/utils/useSpeciesReset.ts`: `useSpeciesReset(speciesName, reset)` runs the caller\'s reset once per species change and on mount, as the copies did, reading the callback through a ref so an inline closure needs no dependency entry and no suppression. The ten effects in BenchScreen, FacilityPenBoard, CoatExplorerSandbox (×2), GrowthAndSurvivalLab, FeedLedgerScreen, BreedingScreen, PairingComparisonMatrix, HerdScreen and SpeciesDashboardScreen call it now, and suppressions fall 3 → 0. Measured: 107 chunks, 635 static edges, 25 cycles, precache 144 entries / 7,185 KiB, boot unchanged at 31 chunks / 1,190 KiB — the shared hook is its own chunk, so `chunkCount` 106 → 107, `staticEdges` 632 → 635 and `precacheEntries` 143 → 144 are recorded raises. `npx tsc --noEmit` and the six screen render suites (66 tests) pass.',
  userIntent: 'Ten screens hand-copied the same "reset local state when the active species changes" effect, each resetting a different field set, and three carried `eslint-disable-line react-hooks/exhaustive-deps` because their reset read values it never declared — so a species switch could keep a stale filter, selection or anchor.',
  restorePlaybook: [
    '`useSpeciesReset(speciesName, reset)` is the only species-switch trigger; a new screen passes its own reset closure rather than copying an effect and its dependency array.',
    'The hook must stay a leaf React module — importing store or domain code into it pulls the species-reset chunk into every screen that resets anything.',
  ],
};
