/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-279, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_279: ImprovementProse = {
  summary: 'Q7 slice 6: `src/hooks/workspaceStore/useEntityAdapters.ts` takes the shared ports, the adapter ref and the render snapshot, builds `animalsCrudAdapter`, `photoMutationAdapter` and `entityCrudPorts`, calls `useAnimalsCrud` and `usePhotoMutations` and returns their eight actions, and owns the conflict-alert acknowledgements, cage save/delete and `assignAnimalToCage`. The three actions with logic of their own (`ignoreAnimalConflictsAction`, `restoreAnimalConflictAlertAction`, `assignAnimalToCageAction`) are plain functions over a narrow nine-method `EntityAdaptersStoragePort`, so `entityAdapters.test.ts` covers them 10/10 without a React renderer (merge an ignored kind and clear attention, keep it while a second kind is active, empty list and unknown animal no-ops, drop one kind and re-raise attention, clear all kinds, missing adapter reported, trimmed cage label with revision and outbox, cleared label, unchanged label short-circuit, offloaded animal refused). `useWorkspaceStore.ts` 5,943 → 5,721 lines and the function 5,511 → 5,290; key set unchanged (`verify:contract` PASS). Measured: 112 chunks / 640 static edges / 25 cycles, largest 354 KiB, precache 142 / 6,427 KiB, registry data 804 KiB against the 830 KiB allowance, boot 31 chunks / 1,195 KiB — `largestChunkKiB` 351 → 354, `precacheKiB` 6,425 → 6,427 and `boot.maxKiB` 1,192 → 1,195 are the measured cost of the slice module, which the store imports eagerly, not prose.',
  userIntent: 'The animal, photo and cage write paths were still wired by hand inside the 5,700-line store hook: three adapter facades, the two animal CRUD sub-hooks and the conflict-alert acknowledgements sat between the species migration block and the breeding block, so exercising the conflict handling meant mounting the whole store.',
  restorePlaybook: [
    'Conflict acknowledgements merge or drop kinds, recompute the conflict summary for the row, then write, record the outbox diff, reload and toast; never skip the summary or the reload.',
    'The three adapter facades stay `useMemo` with only `adapterRef` in the dependency list: their identity must not move when the adapter instance is replaced on a reload.',
    'Cage save/delete stay on `entityCrudController`; anything with cross-entity effects (feed batches, show legs) belongs in its own controller, not here.',
  ],
};
