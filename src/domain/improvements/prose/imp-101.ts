/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-101, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_101: ImprovementProse = {
  summary: 'Adds `src/hooks/barnStore/storeFacades.ts`: nine `Pick<BarnStore, ...>` facades (shell, animal, photo, backup, sync, species, calendar, husbandry, data) plus identity selectors, so consumers can name the slice they use and a domain-crossing call becomes visible in review. Nothing is added to the store object: the runtime surface, key order and `storeContract.keys.json` are unchanged. `WorkspaceStoreFacadeCoverage` is a compile-time `AssertNever<Exclude<keyof BarnStore, WorkspaceStoreFacadeKeys>>`, so a new store key that no facade claims fails the typecheck instead of drifting. Typecheck and the 3-test contract gate pass unchanged.',
  userIntent: 'Let a screen import only the part of the store it needs, without changing the flat return object that the 200-key contract pins.',
  restorePlaybook: [
    'Facades are type-only `Pick`s plus identity selectors; never add runtime keys to the store for them.',
    'When the store gains a key, claim it in exactly one facade or the build fails by design.',
  ],
};
