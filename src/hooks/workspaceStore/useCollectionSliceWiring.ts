/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects ledgers, contacts, reservations, records, judges and backup import to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of `useCollectionActions`, moved from `useWorkspaceStore.ts` unchanged.
 */
import type { SliceCorePorts } from './slicePorts';
import { useCollectionActions } from './useCollectionActions';
import type { StoreState } from './storeTypes';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;
type EntityCrudPorts = ReturnType<typeof import('./useEntityAdapters').useEntityAdapters>['entityCrudPorts'];

interface CollectionSliceWiringDeps {
  state: StoreState;
  sliceCorePorts: SliceCorePorts;
  entityCrudPorts: EntityCrudPorts;
  saveSafetyRollingBackup: BackupExports['saveSafetyRollingBackup'];
  refreshVaultAndColdStore: () => Promise<void>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
}

export function useCollectionSliceWiring({
  state,
  sliceCorePorts,
  entityCrudPorts,
  saveSafetyRollingBackup,
  refreshVaultAndColdStore,
  clearLocalSyncAndBackupReminderState,
}: CollectionSliceWiringDeps) {
  const {
    adapterRef,
    snapshot,
    photoCacheRef,
    activeSpeciesNameRef,
    setWipedRecoveryContext,
    setImportConflictAlert,
  } = state;

  return useCollectionActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    snapshot,
    photoCacheRef,
    saveSafetyRollingBackup,
    refreshVaultAndColdStore,
    activeSpeciesNameRef,
    clearLocalSyncAndBackupReminderState,
    setWipedRecoveryContext,
    setImportConflictAlert,
  });
}
