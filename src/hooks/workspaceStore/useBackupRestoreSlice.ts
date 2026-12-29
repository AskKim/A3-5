/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup, restore and wipe wiring that used to sit inside the store, now in
 * one file with nothing else. The store hands it what it needs and gets the same functions back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * This is a wiring seam, not a new slice of behavior. `useSyncActions` and `useBackupFileTransfers`
 * already hold the logic; this module owns the two dependency literals, the
 * `scheduleBackgroundCloudSync` ref hand-off and the order the two hooks run in, so
 * `useWorkspaceStore` keeps only one call. Every returned name is unchanged, which is why
 * `storeContract.keys.json` does not move for this cut.
 *
 * The deps type is an intersection on purpose: the two hooks read the same store values, and the
 * intersection makes the store state each shared key once. Where the two sides type a key differently,
 * the narrower side's type still satisfies the wider one (`Dispatch:setState` accepts the value form,
 * and a `Promise`-returning function satisfies `() => void`), so no adapter or cast is needed.
 */

import { useEffect, type MutableRefObject } from 'react';
import { useBackupFileTransfers, type BackupFileTransfersDeps } from './useBackupFileTransfers';
import { useSyncActions, type SyncActionsDeps } from './useSyncActions';

/**
 * Inputs for the backup, restore and wipe seam.
 *
 * Everything `useSyncActions` reads, plus the three keys only the file-transfer hook needs.
 */
type BackupRestoreSliceDeps = SyncActionsDeps &
  Pick<
    BackupFileTransfersDeps,
    'writeQueueRef' | 'saveSafetyRollingBackup' | 'setImportConflictAlert' | 'getSelection' | 'setHighlightedTaskId'
  > & {
    /** The tab-close handler reads this ref, so the seam keeps it current. */
    scheduleBackgroundCloudSyncRef: MutableRefObject<() => void>;
  };

/**
 * Backups, restores and wipe recovery, wired once.
 *
 * The effect keeps `scheduleBackgroundCloudSync` reachable from the tab-close handler that reads the
 * ref, exactly as it did when it lived in the store.
 */
export function useBackupRestoreSlice(deps: BackupRestoreSliceDeps) {
  const syncActions = useSyncActions(deps);
  const backupFileTransfers = useBackupFileTransfers(deps);

  useEffect(() => {
    deps.scheduleBackgroundCloudSyncRef.current = syncActions.scheduleBackgroundCloudSync;
  }, [deps.scheduleBackgroundCloudSyncRef, syncActions.scheduleBackgroundCloudSync]);

  return { ...syncActions, ...backupFileTransfers };
}
