/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Row 7 of `handoff-error-logging`: "I couldn't read it" must stop being the same value as "there
 * is nothing there". Each case below makes a read fail for a record the app believes exists and
 * asserts the diagnostics log records it while the caller still gets its null, so nothing throws.
 */
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

import { readOpfsFileBytes } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from '../crashLogger';
import { loadSyncCheckpointFromIdb } from '../localSyncChannels';
import { readOpfsVaultBackupBlob, setOpfsRootResolverForTest } from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.restoreAllMocks();
  logDiagnosticEventMock.mockClear();
});

describe('silent read failures', () => {
  it('records an unreadable sync checkpoint and still answers "no checkpoint"', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('IndexedDB blocked');
    });

    const checkpoint = await loadSyncCheckpointFromIdb('task-row7');

    expect(checkpoint).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: 'Sync checkpoint store could not be opened',
      })
    );
  });

  it('records an index-known OPFS backup that cannot be read, and still answers null', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);
    const backups = await opfs.rootHandle.getDirectoryHandle('backups', { create: true });
    const indexHandle = await backups.getFileHandle('vault-index.json', { create: true });
    if (!indexHandle.createWritable) throw new Error('Mock file handle cannot create a writable');
    const writable = await indexHandle.createWritable();
    await writable.write(
      JSON.stringify([{ key: 'known-backup', fileName: 'known-backup.json' }])
    );
    await writable.close();

    const blob = await readOpfsVaultBackupBlob('known-backup');

    expect(blob).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        category: 'storage',
        message: 'Saved OPFS vault backup could not be read',
      })
    );
  });

  it('lets a caller that knows the file should exist hear the engine read failure', async () => {
    const opfs = createInMemoryOpfsMock();
    const seen: unknown[] = [];

    const bytes = await readOpfsFileBytes(opfs.rootHandle, 'missing.bin', (error) =>
      seen.push(error)
    );

    expect(bytes).toBeNull();
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBeInstanceOf(Error);
  });

  it('leaves a caller that does not pass a reporter with the same silent null', async () => {
    const opfs = createInMemoryOpfsMock();

    await expect(readOpfsFileBytes(opfs.rootHandle, 'missing.bin')).resolves.toBeNull();
    expect(logDiagnosticEventMock).not.toHaveBeenCalled();
  });
});
