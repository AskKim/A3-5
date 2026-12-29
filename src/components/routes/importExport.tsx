/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import / Export Hub route: backups, restores, sync and exporters.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy hub screen plus the sync/vault/conflict slice providers it reads from. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { buildImportExportHubStoreProps } from '../importExportHubStoreProps';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const ImportExportHubScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ImportExportHubScreen')['ImportExportHubScreen']>
>(() => import('../ImportExportHubScreen'), 'ImportExportHubScreen', 'Import/Export');

export const importExportRoute = {
  id: 'importExport',
  label: 'Import/Export',
  render: ({
    store,
    snapshot,
    deviceCapability,
    activeSpeciesName,
    importExportInitialSection,
    onConsumeImportExportSection,
    navigate,
  }: RouteRenderContext) => (
    <SyncConflictSliceProvider
      syncConflicts={store.syncConflicts}
      resolveSyncConflict={store.resolveSyncConflict}
      dismissSyncConflict={store.dismissSyncConflict}
    >
      <VaultSliceProvider
        opfsSupported={store.opfsSupported}
        opfsVaultBackups={store.opfsVaultBackups}
        rollingBackups={store.rollingBackups}
        coldStoreBundles={store.coldStoreBundles}
        onSaveManualOpfsVaultBackup={store.saveManualOpfsVaultBackup}
        onCreateVerifiedPreUpgradeBackup={store.createAndVerifyPreUpgradeBackup}
        onRestoreOpfsVaultBackup={store.restoreOpfsVaultBackup}
        onDeleteOpfsVaultBackup={store.deleteOpfsVaultBackupByKey}
        onRestoreRollingBackup={store.restoreRollingBackupByKey}
      >
        <SyncStateSliceProvider
          backupStatus={store.backupStatus}
          syncOperations={store.syncOperations}
          backupSyncStatus={store.backupSyncStatus}
          pruneSyncWarning={store.pruneSyncWarning}
          storageStatus={store.storageStatus}
          cloudSyncState={store.cloudSyncState}
          cloudSyncBusy={store.cloudSyncBusy}
          onConnectBackupSync={store.connectBackupSyncFolder}
          onReauthorizeBackupSync={store.reauthorizeBackupSyncFolder}
          onDisconnectBackupSync={store.disconnectBackupSyncFolder}
          onSyncVaultToSyncNow={store.syncVaultBackupsToSyncNow}
          onDismissPruneWarning={store.dismissPruneSyncWarning}
          onUpdateCloudSyncSettings={store.updateCloudSyncSettings}
          onConnectCloudSyncToken={store.connectCloudSyncAccessToken}
          onDisconnectCloudSync={store.disconnectCloudSync}
          onStartCloudSyncPkce={store.startCloudSyncPkce}
          onRunManualCloudSyncNow={store.runManualCloudSyncNow}
          onResetAndRetryCloudSync={store.resetAndRetryCloudSync}
          onDismissCloudCircuitBreakerWarning={store.dismissCloudCircuitBreakerWarning}
        >
          <ImportExportHubScreen
            {...buildImportExportHubStoreProps({
              store,
              snapshot,
              activeSpeciesName,
              deviceCapability,
              initialSection: importExportInitialSection,
              onConsumedInitialSection: onConsumeImportExportSection,
              navigateToSettings: () => navigate('settings'),
              navigateToReports: () => navigate('reports'),
            })}
            onOpen={(animalId) => {
              store.setSelectedAnimalId(animalId);
              navigate('herd');
            }}
          />
        </SyncStateSliceProvider>
      </VaultSliceProvider>
    </SyncConflictSliceProvider>
  ),
} as const satisfies RouteView;
