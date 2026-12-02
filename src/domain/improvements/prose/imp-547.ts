/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-547, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_547: ImprovementProse = {
  summary:
    '`src/hooks/workspaceStore/useSyncActions.ts` ended `importDeltaOperations` and `reconcileP2pOutboxOps` with byte-identical eight-member dependency arrays. That list is now `const deltaSyncDeps = [snapshot, deviceId, enqueueStoreMutation, loadSyncOperationsFromIdbAndIndex, rebuildMaxRevIndex, reloadFromAdapter, notify, reportPersistenceFailure]` in the hook body, and both `useCallback` calls pass it, so the two callbacks keep the same invalidation inputs without a second copy to drift.',
  userIntent:
    'Answer the audit\'s sync-action duplication row against the code: no cross-file key list exists, but the in-file duplicate forced by the same sync dependencies is gone.',
  restorePlaybook: [
    'The order and membership are untouched: `snapshot`, `deviceId`, `enqueueStoreMutation`, `loadSyncOperationsFromIdbAndIndex`, `rebuildMaxRevIndex`, `reloadFromAdapter`, `notify`, `reportPersistenceFailure`.',
    '`deltaSyncDeps` is rebuilt on each render, exactly as each inline array was, so React compares the same values in the same positions.',
    '`useWorkspaceStore.ts:923` keeps its own seven-member array; it shares five members but not the set, so it is deliberately not folded in.',
  ],
};
