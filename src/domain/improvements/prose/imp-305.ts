/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-305, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_305: ImprovementProse = {
  summary: '`storeFacades.ts` now also exports the shapes screens render (`ActiveSpeciesData`, `BreedingTaskCheckoffAction`, `WorkspaceRoute`), so naming a type no longer means importing the 2,500-line store module. Thirty component files (screens, panels, render suites) and both store-props builders were repointed at the facade door. `scripts/verify-facades.ts` is the rule itself: any file under `src/components/` outside `__tests__` that imports the store fails, and a `*StoreProps.ts` builder that reads no facade fails, wired into `npm run verify` as `verify:facades`. Suites keep the real store on purpose — they build one to render against.',
  userIntent: 'The store facades were advice, not a rule: a component could still import `useWorkspaceStore` for a type or a key no facade claimed, so the seam depended on reviewers noticing. The owner asked for it to be enforceable.',
  restorePlaybook: [
    'A component takes its data from the facades; a shape it merely names is exported from the facade module too, never imported from the store.',
    'A new screen adds a `*StoreProps.ts` builder that reads the facade Picks and returns `ComponentProps<typeof Screen>`, which is the only place the store key to prop mapping belongs.',
    'Tests stay exempt: they build a real store to render against, which is the opposite direction from a component reaching into one.',
  ],
};
