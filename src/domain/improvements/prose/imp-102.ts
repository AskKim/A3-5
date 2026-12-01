/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-102, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_102: ImprovementProse = {
  summary: 'Extracts `saveAnimal`, `archiveAnimals`, `deleteAnimalsBatch` and `deleteAnimal` into `src/hooks/barnStore/useAnimalsCrud.ts` (~348 lines out of the store). Behaviour is unchanged: saves still reconcile carriers, parse genotypes lazily, merge concurrent edits and refuse with `ConcurrentEditConflictError`; archives still auto-offload retired stock when OPFS is available; deletes still write a safety snapshot first, unlink offspring sire/dam references before removing rows, forget cached photos, clear stale selections and emit a `__delete__` outbox operation per animal. The store passes a stable adapter facade memoised once, so the returned callbacks keep their identity across renders. `useBarnStore.ts` 9,075 → 8,727 lines; 12 new unit tests; the 200-key contract snapshot is untouched.',
  userIntent: 'Keep the four actions that write or remove animal rows together, so the revision and outbox rules are written once instead of four times.',
  restorePlaybook: [
    'Animal mutations live in `barnStore/useAnimalsCrud.ts`; the store supplies a memoised adapter facade and the refs.',
    'Every animal row write needs a matching `diffEntityFieldsToOperations` call with the same `_rev` and timestamp.',
    'Deletes take a safety rolling snapshot before any unlink or removal.',
  ],
};
