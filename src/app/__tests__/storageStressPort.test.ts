/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small door the Storage Stress page uses to ask about free space, the
 * bytes a run wrote, and the duplicate copy Clear deletes. A browser that refuses the estimate is
 * reported as "not reported", never as zero.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The real `STORAGE_STRESS_STORAGE_PORT` (`@app/ports/storageStress`) with the browser's estimate
 * and the two storage calls stubbed at their modules. The page's own tests mock this port, so these
 * methods need their own coverage and their own line.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setActiveWorkspaceAdapter } from '../../storage/activeWorkspaceAdapter';
import { recordDatabaseBytesWritten } from '../../storage/writeAccounting';
import { STORAGE_STRESS_STORAGE_PORT } from '../ports/storageStress';

const stubs = vi.hoisted(() => ({ deleted: [] as string[], purged: 0 }));

vi.mock('../../storage/opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsTempStream')>();
  return {
    ...actual,
    purgeOpfsTmp: async () => {
      stubs.purged += 1;
    },
  };
});

function installStorageEstimate(estimate: () => Promise<StorageEstimate>): void {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate },
  });
}

beforeEach(() => {
  stubs.deleted.length = 0;
  stubs.purged = 0;
});

afterEach(() => {
  Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined });
  setActiveWorkspaceAdapter(null);
});

describe('the storage stress port', () => {
  it('reports usage and quota together', async () => {
    installStorageEstimate(async () => ({ usage: 123, quota: 456 }));
    await expect(STORAGE_STRESS_STORAGE_PORT.readStorageEstimate()).resolves.toEqual({
      usageBytes: 123,
      quotaBytes: 456,
    });
  });

  it('answers "not reported" when the browser refuses or omits the figures', async () => {
    installStorageEstimate(async () => {
      throw new Error('refused');
    });
    await expect(STORAGE_STRESS_STORAGE_PORT.readStorageEstimate()).resolves.toBeNull();
    await expect(STORAGE_STRESS_STORAGE_PORT.readUsageBytes()).resolves.toBeNull();

    installStorageEstimate(async () => ({ usage: undefined, quota: undefined }));
    await expect(STORAGE_STRESS_STORAGE_PORT.readStorageEstimate()).resolves.toBeNull();

    installStorageEstimate(async () => ({ usage: Number.NaN, quota: 456 }));
    await expect(STORAGE_STRESS_STORAGE_PORT.readStorageEstimate()).resolves.toBeNull();
  });

  it('reads and resets the bytes the database wrote', () => {
    STORAGE_STRESS_STORAGE_PORT.resetRunBytesWritten();
    expect(STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten()).toBe(0);
    recordDatabaseBytesWritten(1024);
    recordDatabaseBytesWritten(2048);
    expect(STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten()).toBe(3072);
    STORAGE_STRESS_STORAGE_PORT.resetRunBytesWritten();
    expect(STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten()).toBe(0);
    // Moved protection: zero, negative and broken figures never count.
    recordDatabaseBytesWritten(0);
    recordDatabaseBytesWritten(-10);
    recordDatabaseBytesWritten(Number.NaN);
    expect(STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten()).toBe(0);
  });

  it('releases the duplicate mirror through the open adapter and the scratch files', async () => {
    setActiveWorkspaceAdapter({
      releaseDuplicateMirror: async () => {
        stubs.deleted.push('mirror');
      },
    });

    await STORAGE_STRESS_STORAGE_PORT.releaseStressCopies();

    expect(stubs.deleted).toEqual(['mirror']);
    expect(stubs.purged).toBe(1);
    setActiveWorkspaceAdapter(null);
  });

  it('still purges scratch files when no adapter is open', async () => {
    setActiveWorkspaceAdapter(null);
    await STORAGE_STRESS_STORAGE_PORT.releaseStressCopies();
    expect(stubs.deleted).toEqual([]);
    expect(stubs.purged).toBe(1);
  });
});
