/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-533, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_533: ImprovementProse = {
  summary:
    'The dashboard screen used to render its hub blocks through an inline `orderedBlockIds.map(...)` of 572 lines that closed over about 120 of the screen\'s bindings — state, memoised derivations, async handlers and props. That map now lives in `SpeciesHubBlocks.tsx` as `SpeciesHubBlockMap`, whose `SpeciesHubBlockDeps` interface names every value the JSX reads. The callback destructures `deps` at the top, so the body below it is the inline map verbatim: the same `<section>` per block, the same keys, props, i18n strings, conditional branches, empty states, drag/reorder wiring and handlers. The screen now builds `hubBlockDeps` once and renders one element. Dashboard suites pass with no assertion edited.',
  userIntent:
    'Make the dashboard screen read as layout and wiring, and give the hub block map one place to live, without changing a single rendered block.',
  restorePlaybook: [
    'Ordering still comes from the screen: `blockIds` is `orderedBlockIds`, so the map renders in whatever order the screen decides. Do not sort inside the module.',
    'Every value the blocks read arrives through `SpeciesHubBlockDeps`; adding one means adding a field and threading it into `hubBlockDeps` at the call site, not reaching back into the screen.',
    'The destructuring at the top of the callback is what keeps the moved JSX unchanged — renaming or reordering it changes which binding a block reads.',
  ],
};
