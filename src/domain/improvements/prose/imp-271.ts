/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-271, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_271: ImprovementProse = {
  summary: 'Q7 slice 2: `reorderSpeciesCards`, `moveSpeciesCard`, `reorderSpeciesHubBlocks` and `moveSpeciesHubBlock` move to `src/hooks/workspaceStore/useSpeciesOrdering.ts`, and both move directions now come from one pure `moveItemInOrder` helper that returns `null` when the move would change nothing — so a no-op move cannot write a byte-identical list. Card order persists as one `saveSpeciesProfilesBatch` through a narrow `SpeciesOrderingAdapterPort`; hub order stays in `settings.speciesHubBlockOrder` keyed by the trimmed, lower-cased species name. `useWorkspaceStore.ts` 6,350 → 6,230 lines and the function 5,915 → 5,794, key set unchanged (`verify:contract` PASS), `speciesOrdering.test.ts` 8/8 (pure rule, batch rewrite, rejected write, boundary no-op, hub normalisation). Ratchet R7 partial: −307 function lines across slices 1–2.',
  userIntent: 'Reordering a species card and reordering a block on the species hub were two copies of the same eight-line up/down/top computation, living two hundred lines apart inside the 5,900-line store function. A boundary bug fixed in one copy would leave the other one broken.',
  restorePlaybook: [
    'Both orderings go through `moveItemInOrder`; a `null` result means "skip the write", and that is what stops a boundary move from rewriting the whole profile list.',
    'Card order is one batched profile write plus a reload; hub order is a settings patch — do not merge the two storage paths.',
    'Keep the hub-block map key trimmed and lower-cased; `normalizeSpeciesHubBlockOrder` re-adds every missing block.',
  ],
};
