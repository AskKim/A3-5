/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two delta-sync callbacks in useSyncActions listed the same eight dependencies twice; one named list now serves both.
 * PART 2 — FOR AI / DEVELOPERS: IMP-547, allocated from `claims/IMP-547.json` (claimToken below).
 *
 * `importDeltaOperations` and `reconcileP2pOutboxOps` each ended with the identical eight-member
 * dependency array [snapshot, deviceId, enqueueStoreMutation, loadSyncOperationsFromIdbAndIndex,
 * rebuildMaxRevIndex, reloadFromAdapter, notify, reportPersistenceFailure]. The same members, in the
 * same order, are now `deltaSyncDeps` inside `useSyncActions`, and both `useCallback` calls pass it.
 * React compares dependency arrays element by element, so the callbacks invalidate on exactly the
 * same values as before.
 */
import type { ImprovementEntry } from '../types';

export const IMP_547: ImprovementEntry = {
  id: 'IMP-547',
  claimToken: '7015b558-3f9d-4e62-9113-6611b43a6719',
  title: 'One Dependency List For Both Delta-Sync Callbacks',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSyncActions.ts',
    'src/domain/improvements/entries/imp-547.ts',
    'src/domain/improvements/prose/imp-547.ts',
    'src/domain/improvements/claims/IMP-547.json',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
      requiredSubstrings: [
        'const deltaSyncDeps = [',
        'rebuildMaxRevIndex,',
        'deltaSyncDeps\n',
      ],
    },
  ],
};
