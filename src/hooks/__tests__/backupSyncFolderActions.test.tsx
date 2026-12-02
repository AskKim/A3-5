// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Backup Sync folder is where a copy of each expiring vault backup lands
 * before the local one is pruned, so every outcome — connected, re-authorized, permission refused,
 * nothing to send — has to say plainly what happened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup Sync folder actions in `useWorkspaceStore` (this file).
 *
 * Four actions wrap the folder channel in `opfsStorage`: connect, re-authorize, disconnect and
 * sync-now. Each one reports through `statusMessage` (success) or `errorMessage` (failure), and
 * the sync-now action forks on the flush result: pushed, permission required, not configured, or
 * nothing to do. A wrong branch leaves a breeder believing backups are copied when they are not,
 * so every branch is asserted through the mounted store with the channel mocked.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

type FlushResult = { pushed: number; failed: number; skippedReason?: 'unsupported' | 'not_configured' | 'permission_required' | 'write_failed' };

/** Controllable stand-in for the folder channel; only the four actions under test are replaced. */
const channel = vi.hoisted(() => ({
  configure: vi.fn(),
  reauthorize: vi.fn(),
  disconnect: vi.fn(),
  flush: vi.fn(),
}));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    configureBackupSyncFolder: () => channel.configure(),
    reauthorizeBackupSyncFolder: () => channel.reauthorize(),
    disconnectBackupSyncFolder: () => channel.disconnect(),
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    flushOpfsBackupsToSyncFolder: () => channel.flush(),
  };
});

function makeStatus(overrides: Partial<BackupSyncStatus> = {}): BackupSyncStatus {
  return {
    supported: true,
    configured: true,
    folderName: 'Herd Backups',
    configuredAtIso: '2026-11-20T10:00:00.000Z',
    permissionState: 'granted',
    lastPushAtIso: null,
    lastPushFileName: null,
    lastPushError: null,
    ...overrides,
  };
}

const flush = (result: FlushResult): FlushResult => result;

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  setOpfsRootResolverForTest(null);
  channel.configure.mockReset();
  channel.reauthorize.mockReset();
  channel.disconnect.mockReset();
  channel.flush.mockReset();
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore() {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return view;
}

describe('Backup Sync folder actions', () => {
  it('reports the folder and the backups copied when connecting', async () => {
    channel.configure.mockResolvedValue(makeStatus());
    channel.flush.mockResolvedValue(flush({ pushed: 2, failed: 0 }));
    const view = await bootStore();

    const returns: Array<BackupSyncStatus | null> = [];
    await act(async () => {
      returns.push(await view.result.current.connectBackupSyncFolder());
    });

    expect(returns[0]?.folderName).toBe('Herd Backups');
    expect(view.result.current.statusMessage).toBe(
      'Connected Backup Sync folder "Herd Backups". Expiring local backups will copy there automatically before pruning. Synced 2 current vault backup(s) into "Herd Backups/pedigree-vault-archive".'
    );
  });

  it('drops the sync sentence when there was nothing to copy yet', async () => {
    channel.configure.mockResolvedValue(makeStatus());
    channel.flush.mockResolvedValue(flush({ pushed: 0, failed: 0 }));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.connectBackupSyncFolder();
    });

    expect(view.result.current.statusMessage).toBe(
      'Connected Backup Sync folder "Herd Backups". Expiring local backups will copy there automatically before pruning.'
    );
  });

  it('returns null and reports a failure when the folder cannot be connected', async () => {
    channel.configure.mockRejectedValue(new Error('picker closed'));
    const view = await bootStore();

    const returns: Array<BackupSyncStatus | null> = [];
    await act(async () => {
      returns.push(await view.result.current.connectBackupSyncFolder());
    });

    expect(returns[0]).toBeNull();
    expect(view.result.current.errorMessage).toContain('Backup Sync folder');
  });

  it('says how many backups a re-authorization copied', async () => {
    channel.reauthorize.mockResolvedValue(makeStatus({ permissionState: 'granted' }));
    channel.flush.mockResolvedValue(flush({ pushed: 3, failed: 0 }));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.reauthorizeBackupSyncFolder();
    });

    expect(view.result.current.statusMessage).toBe(
      'Re-authorized "Herd Backups" and synced 3 vault backup(s).'
    );
  });

  it('says the permission was refused without claiming a sync', async () => {
    channel.reauthorize.mockResolvedValue(makeStatus({ permissionState: 'prompt' }));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.reauthorizeBackupSyncFolder();
    });

    expect(view.result.current.statusMessage).toBe('Folder permission was not granted.');
    expect(channel.flush).not.toHaveBeenCalled();
  });

  it('reports a refused re-authorization instead of claiming the folder is ready', async () => {
    channel.reauthorize.mockRejectedValue(new Error('permission prompt dismissed'));
    const view = await bootStore();

    let result: BackupSyncStatus | null = makeStatus();
    await act(async () => {
      result = await view.result.current.reauthorizeBackupSyncFolder();
    });

    expect(result).toBeNull();
    expect(view.result.current.errorMessage).toContain('re-authorize Backup Sync folder');
    expect(view.result.current.statusMessage ?? '').not.toContain('Re-authorized');
  });

  it('reports a refused disconnect and keeps the previous folder status', async () => {
    channel.disconnect.mockRejectedValue(new Error('the OS refused to revoke the handle'));
    const view = await bootStore();
    // The status hydrates in its own effect, so wait for it before snapshotting: under coverage
    // instrumentation it can still be null here and make the "unchanged" assertion compare null.
    await waitFor(() => expect(view.result.current.backupSyncStatus).not.toBeNull(), {
      timeout: 10_000,
    });
    const before = view.result.current.backupSyncStatus;

    await act(async () => {
      await view.result.current.disconnectBackupSyncFolder();
    });

    expect(view.result.current.errorMessage).toContain('disconnect Backup Sync folder');
    expect(view.result.current.backupSyncStatus).toEqual(before);
    expect(view.result.current.statusMessage).not.toBe('Disconnected Backup Sync folder.');
  });

  it('keeps the disconnected status and says so', async () => {
    channel.disconnect.mockResolvedValue(makeStatus({ configured: false, folderName: null }));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.disconnectBackupSyncFolder();
    });

    expect(view.result.current.statusMessage).toBe('Disconnected Backup Sync folder.');
    expect(view.result.current.backupSyncStatus?.configured).toBe(false);
  });

  it('explains why a manual sync copied nothing', async () => {
    const view = await bootStore();

    channel.flush.mockResolvedValue(flush({ pushed: 0, failed: 0, skippedReason: 'permission_required' }));
    await act(async () => {
      await view.result.current.syncVaultBackupsToSyncNow();
    });
    expect(view.result.current.statusMessage).toBe(
      'Backup Sync folder needs re-authorization before syncing.'
    );

    channel.flush.mockResolvedValue(flush({ pushed: 0, failed: 0, skippedReason: 'not_configured' }));
    await act(async () => {
      await view.result.current.syncVaultBackupsToSyncNow();
    });
    expect(view.result.current.statusMessage).toBe('Connect a Backup Sync folder first.');

    channel.flush.mockResolvedValue(flush({ pushed: 0, failed: 0 }));
    await act(async () => {
      await view.result.current.syncVaultBackupsToSyncNow();
    });
    expect(view.result.current.statusMessage).toBe(
      'Vault backups are already empty or up to date.'
    );

    channel.flush.mockResolvedValue(flush({ pushed: 4, failed: 1 }));
    const synced: FlushResult[] = [];
    await act(async () => {
      synced.push(await view.result.current.syncVaultBackupsToSyncNow());
    });
    expect(synced[0]).toEqual({ pushed: 4, failed: 1 });
    expect(view.result.current.statusMessage).toBe(
      'Synced 4 vault backup(s) to connected Backup Sync folder.'
    );
  });

  it('survives a failing flush without throwing at the caller', async () => {
    const view = await bootStore();
    channel.flush.mockRejectedValue(new Error('disk yanked'));

    const returns: FlushResult[] = [];
    await act(async () => {
      returns.push(await view.result.current.syncVaultBackupsToSyncNow());
    });

    expect(returns[0]).toEqual({ pushed: 0, failed: 0 });
    expect(view.result.current.errorMessage).toContain('Could not sync vault backups');
  });
});
