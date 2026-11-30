import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  listOpfsHerdArchives,
  listOpfsVaultBackups,
  readOpfsPruneSyncWarning,
} from '../../storage/opfsStorage';
import { getPersistedBackupSyncStatus } from '../../storage/localSyncChannels';
import { purgeOpfsTmp } from '../../storage/opfsTempStream';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import {
  checkStorageStatus,
  listRollingSnapshotBackups,
  requestPersistentStorage,
} from '../../storage/storageProtection';
import {
  purgeOpfsTempWorkspaceAction,
  refreshStorageStatusAction,
  refreshVaultAndArchivesAction,
  triggerPersistentStorageRequestAction,
} from '../workspaceStore/useStorageStatus';

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    listOpfsVaultBackups: vi.fn(async () => []),
    listOpfsHerdArchives: vi.fn(async () => []),
    readOpfsPruneSyncWarning: vi.fn(() => null),
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return { ...actual, getPersistedBackupSyncStatus: vi.fn(async () => makeSyncStatus()) };
});

vi.mock('../../storage/opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsTempStream')>();
  return { ...actual, purgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 2, bytesFreed: 512 })) };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    checkStorageStatus: vi.fn(async () => makeStatus({ persisted: false })),
    requestPersistentStorage: vi.fn(async () => makeStatus({ persisted: true })),
    listRollingSnapshotBackups: vi.fn(async () => []),
  };
});

function makeStatus(overrides: Partial<StorageProtectionStatus> = {}): StorageProtectionStatus {
  return {
    supported: true,
    persisted: false,
    usageBytes: 0,
    quotaBytes: 1024,
    percentUsed: 0,
    checkedAtIso: '2026-02-01T00:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
    ...overrides,
  };
}

function makeSyncStatus(): BackupSyncStatus {
  return {
    supported: true,
    configured: false,
    folderName: null,
    configuredAtIso: null,
    permissionState: 'prompt',
    lastPushAtIso: null,
    lastPushFileName: null,
    lastPushError: null,
  };
}

function createDeps() {
  return {
    setStorageStatus: vi.fn(),
    setOpfsVaultBackups: vi.fn(),
    setRollingBackups: vi.fn(),
    setArchivedHerdBundles: vi.fn(),
    setBackupSyncStatus: vi.fn(),
    setPruneSyncWarning: vi.fn(),
    notify: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('refreshVaultAndArchivesAction', () => {
  it('keeps the lists that loaded when another read fails', async () => {
    const deps = createDeps();
    vi.mocked(listOpfsVaultBackups).mockResolvedValueOnce([
      { fileName: 'vault.zip' } as never,
    ]);
    vi.mocked(listRollingSnapshotBackups).mockRejectedValueOnce(new Error('idb closed'));
    vi.mocked(listOpfsHerdArchives).mockResolvedValueOnce([
      { fileName: 'herd.zip' } as never,
    ]);
    vi.mocked(getPersistedBackupSyncStatus).mockResolvedValueOnce(makeSyncStatus());

    await refreshVaultAndArchivesAction(deps);

    expect(deps.setOpfsVaultBackups).toHaveBeenCalledWith([{ fileName: 'vault.zip' }]);
    expect(deps.setRollingBackups).not.toHaveBeenCalled();
    expect(deps.setArchivedHerdBundles).toHaveBeenCalledWith([{ fileName: 'herd.zip' }]);
    expect(readOpfsPruneSyncWarning).toHaveBeenCalled();
  });
});

describe('purgeOpfsTempWorkspaceAction', () => {
  it('refreshes the storage status after purging temp files', async () => {
    const deps = createDeps();

    await purgeOpfsTempWorkspaceAction(deps);

    expect(purgeOpfsTmp).toHaveBeenCalled();
    expect(checkStorageStatus).toHaveBeenCalled();
    expect(deps.setStorageStatus).toHaveBeenCalledWith(makeStatus({ persisted: false }));
  });
});

describe('refreshStorageStatusAction', () => {
  it('returns the status it stored', async () => {
    const deps = createDeps();

    const status = await refreshStorageStatusAction(deps);

    expect(status).toEqual(makeStatus({ persisted: false }));
    expect(deps.setStorageStatus).toHaveBeenCalledWith(status);
  });
});

describe('triggerPersistentStorageRequestAction', () => {
  it('tells the user when the browser grants the lock', async () => {
    const deps = createDeps();

    await triggerPersistentStorageRequestAction(deps);

    expect(requestPersistentStorage).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Persistent local storage lock granted by browser.'
    );
  });

  it('explains the standard-storage fallback instead of failing', async () => {
    const deps = createDeps();
    vi.mocked(requestPersistentStorage).mockResolvedValueOnce(makeStatus({ persisted: false }));

    await triggerPersistentStorageRequestAction(deps);

    expect(deps.notify).toHaveBeenCalledWith(
      'Browser kept standard storage mode. Install to Home Screen to elevate storage protection.'
    );
  });
});
