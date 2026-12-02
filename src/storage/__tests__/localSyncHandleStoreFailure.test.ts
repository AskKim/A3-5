// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A saved sync-folder handle lives in IndexedDB. If that store cannot even be
 * opened (private mode, a blocked upgrade, a corrupted database), the app must treat the folder as
 * unset and write one warning — the user then knows to reconnect the folder instead of wondering why
 * automatic sync stopped with no message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/localSyncChannels.ts` — `loadNamedDirectoryHandleFromIdb()`'s outer catch reports
 * "Saved sync folder handle store could not be opened". It is only reachable when opening the
 * database throws, so this suite drives a fresh module instance (no cached connection) with
 * `indexedDB.open` throwing, and asserts both the warning and the null result.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

describe('sync folder handle store cannot be opened', () => {
  beforeEach(() => {
    vi.resetModules();
    logDiagnosticEventMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the failed open once and treats the folder as unset', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('the handle store is blocked');
    });
    const { loadNamedDirectoryHandleFromIdb } = await import('../localSyncChannels');

    await expect(loadNamedDirectoryHandleFromIdb('backup-sync-handle')).resolves.toBeNull();

    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: 'Saved sync folder handle store could not be opened',
      })
    );
  });
});
