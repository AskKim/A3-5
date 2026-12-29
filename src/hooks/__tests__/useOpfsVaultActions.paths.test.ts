// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  useOpfsVaultActions,
  type OpfsVaultDeps,
  type OpfsVaultStoragePort,
} from '../workspaceStore/useOpfsVaultActions';

const snapshotOf = (animalCount: number) =>
  ({
    animals: Array.from({ length: animalCount }, (_, index) => ({ id: `a${index}`, status: 'Active' })),
    animalPhotos: [],
    settings: { defaultSpecies: 'Rabbit' },
  } as unknown as WorkspaceSnapshot);

const backupMeta = (): VaultBackupMetadata =>
  ({
    key: 'vault-key-1',
    fileName: 'backup.json',
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: '2026-01-01T00:00:00.000Z',
    createdByAppVersion: '1.0.0',
    workspaceName: 'Test Workspace',
    animalCount: 1,
    photoCount: 0,
    speciesCount: 1,
    byteSize: 100,
    checksumSha256: 'abc',
    source: 'opfs',
  }) as VaultBackupMetadata;

function makeDeps() {
  const port: OpfsVaultStoragePort = {
    isOpfsSupported: vi.fn(() => true),
    saveRollingSnapshotBackup: vi.fn(async () => true),
    saveOpfsVaultBackup: vi.fn(async () => backupMeta()),
    loadOpfsVaultBackup: vi.fn(async () => ({
      migrated: { snapshot: snapshotOf(1), migratedFromVersion: 3, schemaVersion: 3 },
    })),
    readOpfsVaultBackupBlob: vi.fn(async () => ({
      fileName: 'blob.json',
      blob: { size: 10 } as unknown as Blob,
    })),
    deleteOpfsVaultBackup: vi.fn(async () => true),
    downloadBlobDirect: vi.fn(async () => undefined),
  } as unknown as OpfsVaultStoragePort;
  const notify = vi.fn();
  const deps: OpfsVaultDeps = {
    notify,
    reportPersistenceFailure: vi.fn(),
    snapshot: snapshotOf(1),
    snapshotRef: { current: snapshotOf(1) },
    wipedRecoveryDetected: false,
    opfsVaultBackups: [backupMeta()],
    hydrateSnapshotForExport: vi.fn(async (snapshot) => snapshot),
    saveSafetyRollingBackup: vi.fn(async () => {}),
    mirrorToNativeVault: vi.fn(async () => false),
    replaceSnapshot: vi.fn(async () => {}),
    clearPhotoCache: vi.fn(),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => {}),
    clearWipedRecoveryContext: vi.fn(),
    getActiveSpeciesName: () => 'Rabbit',
    setActiveSpeciesName: vi.fn(),
    reloadFromAdapter: vi.fn(async () => {}),
    refreshVaultAndColdStore: vi.fn(async () => {}),
    refreshStorageStatus: vi.fn(),
    recordBackupExport: vi.fn(async () => {}),
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    storage: port,
  };
  return { deps, port, notify };
}

describe('useOpfsVaultActions hook callbacks', () => {
  it('exposes the vault description, download, delete and unqueued restore callbacks', async () => {
    const { deps, port, notify } = makeDeps();
    const { result } = renderHook(() => useOpfsVaultActions(deps));

    expect(result.current.describeOpfsVaultBackup('vault-key-1')?.fileName).toBe('backup.json');
    await result.current.downloadOpfsVaultBackupByKey('vault-key-1');
    expect(port.readOpfsVaultBackupBlob).toHaveBeenCalledWith('vault-key-1');
    expect(notify).toHaveBeenCalledWith('Downloaded backup.json.');

    await result.current.deleteOpfsVaultBackupByKey('vault-key-1');
    expect(port.deleteOpfsVaultBackup).toHaveBeenCalledWith('vault-key-1');
    expect(deps.refreshVaultAndColdStore).toHaveBeenCalled();

    await result.current.restoreOpfsVaultBackupUnqueued('vault-key-1');
    expect(port.loadOpfsVaultBackup).toHaveBeenCalledWith('vault-key-1', expect.anything());
    expect(deps.replaceSnapshot).toHaveBeenCalledTimes(1);
  });
});
