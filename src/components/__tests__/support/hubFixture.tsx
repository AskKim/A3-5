// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared fixture for the import/export hub's module tests: the screen mounted in its real provider
 * stack over the predefined sample workspace, with every host callback a spy. Each module test then
 * asserts the surface its own module renders (or the handler group it returns) and nothing else.
 */
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../../domain/__tests__/testFixtures';
import { SyncConflictSliceProvider } from '../../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../../hooks/workspaceStore/syncStateSlice';
import { ImportExportHubScreen } from '../../ImportExportHubScreen';
import type { ColdStoreIndexEntry } from '../../../domain/backupVault';
import type { HubSectionId } from './hubSectionTypes';

export type HubMount = ReturnType<typeof render>;

export interface HubOverrides {
  section?: HubSectionId;
  conflicts?: boolean;
  coldStoreBundles?: ColdStoreIndexEntry[];
  props?: Partial<React.ComponentProps<typeof ImportExportHubScreen>>;
}

export function renderHub({
  section = 'all',
  conflicts = false,
  coldStoreBundles = [],
  props = {},
}: HubOverrides = {}): HubMount {
  cleanup();
  const snapshot = makeCompactSampleSnapshot();
  const syncConflicts = conflicts
    ? [
        {
          id: 'conflict-1',
          entityType: 'animal',
          entityUuid: 'animal-1',
          fieldName: 'name',
          localValue: 'A',
          remoteValue: 'B',
          localTimestamp: '2026-12-02T09:00:00.000Z',
          remoteTimestamp: '2026-12-02T09:00:00.000Z',
          deviceId: 'peer',
          resolved: false,
        },
      ]
    : [];
  return render(
    <SyncConflictSliceProvider
      syncConflicts={syncConflicts as never}
      resolveSyncConflict={async () => undefined}
      dismissSyncConflict={async () => undefined}
    >
      <SyncStateSliceProvider
        backupStatus={null}
        syncOperations={[]}
        backupSyncStatus={null}
        pruneSyncWarning={null}
        storageStatus={null}
        cloudSyncState={null}
        cloudSyncBusy={false}
      >
        <VaultSliceProvider
          opfsSupported
          opfsVaultBackups={[]}
          rollingBackups={[]}
          coldStoreBundles={coldStoreBundles}
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={async () => null}
          onRestoreOpfsVaultBackup={async () => undefined}
          onDeleteOpfsVaultBackup={async () => undefined}
          onRestoreRollingBackup={async () => undefined}
        >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="hub-fixture-device"
            initialSection={section}
            onOpenSettings={vi.fn()}
            recordBackupExport={vi.fn()}
            onUpdateSettings={vi.fn()}
            onApplyPlatformImport={vi.fn(async () => undefined)}
            onImportJson={vi.fn(async () => undefined)}
            onImportBackupArchive={vi.fn(async () => undefined)}
            onImportDeltaOperations={vi.fn(async () => undefined)}
            onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
            onExportSqliteBytes={vi.fn(async () => null)}
            onImportSqliteBytes={vi.fn(async () => undefined)}
            onOpenReports={vi.fn()}
            {...props}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

export const button = (name: RegExp) => screen.getByRole('button', { name });
export const fileInputs = () =>
  Array.from(document.querySelectorAll('input[type="file"]')) as HTMLInputElement[];
export const deltaInput = () =>
  document.querySelector('input[accept=".json,application/json"]') as HTMLInputElement;
export const jsonFile = (name: string, body = '{"ops":[]}') =>
  new File([body], name, { type: 'application/json' });
