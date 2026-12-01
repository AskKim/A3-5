/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-097, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_097: ImprovementProse = {
  summary: 'Eighth barn-store slice: `src/hooks/barnStore/useSyncConflictDismissal.ts` owns dismissing a sync conflict — find it, mark a resolved copy, persist it, replace it in the React list — and exports the two pure helpers (`buildResolvedSyncConflict`, `markSyncConflictResolved`) that `resolveSyncConflict` now also uses instead of rebuilding the same `{ ...conflict, resolved: true }` mapping inline. Behaviour is unchanged: an unknown conflict id stays a silent no-op with no IndexedDB write, dismissal applies no delta operation and toasts nothing (the toast belongs to resolve), and a failed write propagates without touching the list. The store keeps `syncConflicts` state, `resolveSyncConflict` and the sync runs. `useBarnStore.ts` dropped from 9,199 to 9,195 lines; the 200-key contract snapshot is untouched.',
  userIntent: 'Make the two ways a sync conflict is cleared share one definition of “resolved”, so dismissing and resolving can never disagree about what the settled record looks like.',
  restorePlaybook: [
    'Conflict dismissal lives in `barnStore/useSyncConflictDismissal.ts`; the store supplies the list, its setter and the IndexedDB write.',
    'Dismissal is silent by design — no toast, no delta operation, no barn write. Only `resolveSyncConflict` applies a chosen value.',
    'Use `buildResolvedSyncConflict` + `markSyncConflictResolved` for any new cleared-conflict path instead of rebuilding the mapping.',
  ],
};
