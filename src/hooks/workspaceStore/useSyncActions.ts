/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync, backup folders, archived herd bundles and the wiped-storage recovery —
 * everything that moves a workspace between devices or brings one back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sync, archive and recovery actions, extracted from `useWorkspaceStore` as a sub-hook (Q7 slice:
 * sync). This file is the small composer; the units live beside it:
 * `syncDeltaActions.ts` (delta merge and P2P reconcile), `syncCloudActions.ts` (cloud folder sync),
 * `syncBackupFolderActions.ts` (pre-upgrade backup and Backup Sync folder) and
 * `syncColdStoreActions.ts` (cold bundles and wipe recovery), with `syncActionTypes.ts` holding
 * the dependency type. The outbox helpers stay in the store because the write queue needs them
 * before any slice exists; these actions consume them through explicit ports so the retry policy
 * has one home.
 */
import type { SyncActionsDeps } from './syncActionTypes';
import { useSyncDeltaActions } from './syncDeltaActions';
import { useSyncCloudActions } from './syncCloudActions';
import { useSyncBackupFolderActions } from './syncBackupFolderActions';
import { useSyncColdStoreActions } from './syncColdStoreActions';

export type { SyncActionsDeps } from './syncActionTypes';

export function useSyncActions(deps: SyncActionsDeps) {
  const delta = useSyncDeltaActions(deps);
  return {
    ...delta,
    ...useSyncCloudActions(deps, delta.importDeltaOperations),
    ...useSyncBackupFolderActions(deps),
    ...useSyncColdStoreActions(deps),
  };
}
