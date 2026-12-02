/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync screen lists each of its twelve callbacks once, so a new one cannot
 * be wired into two lists and forgotten in the third.
 * PART 2 — FOR AI / DEVELOPERS: IMP-458, allocated from `claims/IMP-458.json` (claimToken below).
 *
 * `syncStateSlice.tsx` repeated the twelve sync callbacks three times: the provider's destructure,
 * the context value object and the memo dependency list. The value and the dependency list now read
 * one memoised `BackupSyncHandlers` object, and the provider's props keep deriving from
 * `SyncStateSliceValue`, so the public surface of the slice is unchanged.
 */
import type { ImprovementEntry } from '../types';

export const IMP_458: ImprovementEntry = {
  id: 'IMP-458',
  claimToken: '24abd590-cc48-41c0-85d4-0b3550ffbaca',
  title: 'The Sync Slice Lists Its Callbacks Once',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/syncStateSlice.tsx',
    'src/domain/improvements/entries/imp-458.ts',
    'src/domain/improvements/prose/imp-458.ts',
    'src/domain/improvements/claims/IMP-458.json',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/syncStateSlice.tsx',
      requiredSubstrings: ['BackupSyncHandlers', 'onDismissCloudCircuitBreakerWarning'],
      rationale:
        'The handlers object is what keeps the callback list in one place; if the slice goes back to listing each callback in the value and the deps separately, the duplication returns.',
    },
  ],
};
