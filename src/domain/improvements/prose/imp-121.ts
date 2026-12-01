/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-121, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_121: ImprovementProse = {
  summary: 'First slice of the milestone 5 context split: `hooks/barnStore/syncConflictSlice.tsx` now carries `syncConflicts`, its two actions and a memoised `openConflicts` list on their own context, and `SyncConflictSliceProvider` wraps the hub in `App.tsx`. The hub no longer declares `syncConflicts`, `onResolveSyncConflict` or `onDismissSyncConflict`; it reads the slice, which also means the open list keeps one identity per conflict-array change instead of one per render. `useBarnStore` still returns the same keys, so the contract snapshot is untouched. `selectOpenConflicts` is pure and unit-tested.',
  userIntent: 'The Import/Export hub was handed conflicts and their two actions as props it only forwarded to one panel, so every conflict change re-rendered the whole hub and the derived open-conflict list was rebuilt on every render.',
  restorePlaybook: [
    'Wrap any consumer that needs conflicts in `<SyncConflictSliceProvider>`; it throws outside one, by design.',
    'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
    'Add the next slice the same way: provider at the route, derived lists memoised inside it.',
  ],
};
