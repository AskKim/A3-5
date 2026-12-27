/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import/Export hub's five data and action hooks, gathered behind one call.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * R10(e): calls `useSyncConflictSlice`, `useVaultSlice`, `useSyncStateSlice`, `useHubBackupActions`
 * and `useHubImportActions` in that relative order, so `ImportExportHubScreen` composes one hook
 * instead of five and no longer imports the store slices or the hub action hooks itself. All
 * arguments and return values pass through unchanged; `syncOperations` for the import actions comes
 * from `useSyncStateSlice`, exactly as it did in the screen.
 */
import { useSyncConflictSlice } from '../../hooks/workspaceStore/syncConflictSlice';
import { useVaultSlice } from '../../hooks/workspaceStore/vaultSlice';
import { useSyncStateSlice } from '../../hooks/workspaceStore/syncStateSlice';
import {
  useHubBackupActions,
  type useHubBackupActionsParams,
} from '../hub/useHubBackupActions';
import {
  useHubImportActions,
  type useHubImportActionsParams,
} from '../hub/useHubImportActions';

export interface UseImportExportHubParams {
  backup: useHubBackupActionsParams;
  imports: Omit<useHubImportActionsParams, 'syncOperations'>;
}

export function useImportExportHub({ backup, imports }: UseImportExportHubParams) {
  const syncConflict = useSyncConflictSlice();
  const vault = useVaultSlice();
  const syncState = useSyncStateSlice();
  const backupActions = useHubBackupActions(backup);
  const importActions = useHubImportActions({
    ...imports,
    syncOperations: syncState.syncOperations,
  });

  return {
    syncConflict,
    vault,
    syncState,
    backup: backupActions,
    imports: importActions,
  };
}
