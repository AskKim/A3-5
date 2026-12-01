/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-111, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_111: ImprovementProse = {
  summary: 'Milestone 3, second half: `resolveAllSyncConflictsAction` builds one operation per open conflict, merges them together, writes the snapshot and op log once, then marks each conflict resolved. Returns how many were resolved; `resolveSyncConflict` keeps its per-item path. The slice still returns only `resolveSyncConflict` to the store, so the 200-key contract is untouched, and the batched action sits on the same deps seam (`engine`, hydrated-ref fast path) as the single resolver. Four tests cover the single merge, the chosen side, the nothing-open case and a failed merge.',
  userIntent: 'Clearing a review queue of conflicts meant clicking through each one, and each click rewrote the snapshot and the whole operation log — twenty conflicts, twenty full merges.',
  restorePlaybook: [
    'Bulk resolution builds all operations first, merges once, then marks conflicts resolved.',
    'Open conflicts are those with `resolved === false`; never re-resolve an already cleared one.',
  ],
};
