/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-149, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_149: ImprovementProse = {
  summary: '`src/hooks/barnStore/useSpeciesProfileActions.ts` now owns `saveSpeciesProfile`: a React-free `saveSpeciesProfileAction(deps, profile)` plus a `useSpeciesProfileActions(deps)` wrapper that memoises on the same scalar dependencies the inline callback used. The slice takes the adapter lazily through `getAdapter()` (the ref is still empty while the store boots), receives `nowIsoUtc` instead of importing the storage clock, and imports only the domain normalisers it needs. `useBarnStore.ts` drops from 6,743 to 6,556 lines and keeps assembling the same 200-key return literal, so `storeContract.keys.json` is untouched. Four new tests cover the plain save, the rename cascade (one snapshot replace that moves animals/settings and re-keys dismissed groups), creation of a new profile, and the persistence-failure path.',
  userIntent: '`useBarnStore` was still a 6,743-line function with no internal seam, so a change to the species editor paid the cost of the whole file and every branch touched the same merge surface. The species save was the largest self-contained workflow left in it (209 lines) and the one with the most branchy rename cascade inside.',
  restorePlaybook: [
    'Keep `speciesProfileAction` React-free and pass adapter access as `getAdapter()`; the adapter ref is null during the first render.',
    'Do not move the `return {` literal out of `useBarnStore` in the same change as a slice move — `storeContract.test.ts` locates it by text and would report a missing literal instead of a diff.',
    'Run the contract test and `npm run verify` after any species rename change; the cascade must still happen in one `replaceSnapshot`.',
  ],
};
