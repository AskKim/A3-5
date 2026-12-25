/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Fault-injection matrix for the storage write paths a happy-path suite never reaches: a
 * QuotaExceededError at each step of `idbSetAtomic` (the write itself, the temp purge, the
 * fallback-snapshot delete), a mid-transaction IndexedDB abort that is not a quota error, an OPFS
 * root or file handle that rejects instead of opening, and a `navigator.locks` grant that never
 * arrives.
 *
 * `quotaRecoveryAndIdbAdapters.test.ts` covers the recovery helper and the adapters on their own;
 * this file covers the callers that decide *which* cleanup runs, so a regression in the choice of
 * cleanup cannot hide behind a passing helper test.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { withCrossTabLock } from '@engine/storage/crossTabSync';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_STORE_NAME,
  IDB_WRITE_EPOCH_KEY,
  idbGet,
  idbSetAtomic,
} from '../sqliteIdbPersistence';
import {
  listOpfsVaultBackups,
  OpfsDirectoryHandle,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
} from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

type TxOutcome =
  | { kind: 'complete' }
  | { kind: 'error'; error: Error }
  | { kind: 'abort'; error: Error };

interface FakeTxRecord {
  mode: string;
  keys: string[];
  deletes: string[];
  outcome: TxOutcome;
}

interface FakeWriteIdb {
  txs: FakeTxRecord[];
}

function makeQuotaError(message = 'quota exceeded'): Error {
  const err = new Error(message);
  err.name = 'QuotaExceededError';
  return err;
}

/**
 * Writes go through a fresh transaction per attempt, so the outcome list is consumed in call order:
 * entry 0 is the first write attempt, entry 1 the purge's fallback delete, entry 2 the retry, and so
 * on. The last outcome repeats when the list runs out.
 */
function installWriteFakeIdb(outcomes: TxOutcome[]): FakeWriteIdb {
  const txs: FakeTxRecord[] = [];

  const db = {
    objectStoreNames: { contains: () => true },
    close: () => undefined,
    transaction: (storeName: string, mode: string) => {
      if (storeName !== IDB_STORE_NAME) {
        // The diagnostic logger persists to its own store on the same fake factory; it must not
        // consume a write outcome or count as a sqlite attempt.
        const sideTx: Record<string, unknown> = {
          objectStore: () => ({ put: () => undefined, delete: () => undefined, getAll: () => ({}) }),
        };
        setTimeout(() => (sideTx.oncomplete as (() => void) | undefined)?.(), 0);
        return sideTx;
      }
      const outcome = outcomes[Math.min(txs.length, outcomes.length - 1)];
      const record: FakeTxRecord = { mode, keys: [], deletes: [], outcome };
      txs.push(record);
      const store = {
        put: (_value: unknown, key: string) => {
          record.keys.push(key);
        },
        delete: (key: string) => {
          record.deletes.push(key);
        },
      };
      const tx: Record<string, unknown> = { objectStore: () => store };
      setTimeout(() => {
        if (outcome.kind === 'complete') {
          (tx.oncomplete as (() => void) | undefined)?.();
          return;
        }
        tx.error = outcome.error;
        const handler = (outcome.kind === 'abort' ? tx.onabort : tx.onerror) as
          | (() => void)
          | undefined;
        handler?.();
      }, 0);
      return tx;
    },
  };

  vi.stubGlobal('indexedDB', {
    open: () => {
      const req: Record<string, unknown> = {};
      setTimeout(() => {
        req.result = db;
        (req.onsuccess as (() => void) | undefined)?.();
      }, 0);
      return req;
    },
  });

  return { txs };
}

function installReadFakeIdb(outcome: {
  kind: 'success' | 'request-error' | 'abort';
  value?: unknown;
  error?: Error;
}) {
  const db = {
    objectStoreNames: { contains: () => true },
    close: () => undefined,
    transaction: () => {
      const store = {
        get: () => {
          const req: Record<string, unknown> = {};
          setTimeout(() => {
            if (outcome.kind === 'request-error') {
              req.error = outcome.error;
              (req.onerror as (() => void) | undefined)?.();
              return;
            }
            req.result = outcome.value;
            (req.onsuccess as (() => void) | undefined)?.();
          }, 0);
          return req;
        },
      };
      const tx: Record<string, unknown> = { objectStore: () => store };
      if (outcome.kind === 'abort') {
        setTimeout(() => {
          tx.error = outcome.error;
          (tx.onabort as (() => void) | undefined)?.();
        }, 0);
      }
      return tx;
    },
  };

  vi.stubGlobal('indexedDB', {
    open: () => {
      const req: Record<string, unknown> = {};
      setTimeout(() => {
        req.result = db;
        (req.onsuccess as (() => void) | undefined)?.();
      }, 0);
      return req;
    },
  });
}

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('idbSetAtomic quota recovery', () => {
  it('purges the temp hook and retries before deleting the fallback snapshot once the primary commits', async () => {
    const fake = installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'complete' },
      { kind: 'complete' },
    ]);
    const purgeTemp = vi.fn(async () => undefined);

    await expect(
      idbSetAtomic([{ key: IDB_PRIMARY_KEY, value: new Uint8Array([1, 2, 3]) }], purgeTemp)
    ).resolves.toBeUndefined();

    expect(purgeTemp).toHaveBeenCalledTimes(1);
    expect(fake.txs).toHaveLength(3);
    expect(fake.txs[0].keys).toEqual([IDB_PRIMARY_KEY]);
    expect(fake.txs[0].mode).toBe('readwrite');
    // The mirror survives the purge: if the retry fails too, the user still has that copy.
    expect(fake.txs[1].keys).toEqual([IDB_PRIMARY_KEY]);
    expect(fake.txs[2].deletes).toEqual([IDB_FALLBACK_SNAPSHOT_KEY]);
  });

  it('keeps the fallback snapshot when the failed write was not the primary database', async () => {
    const fake = installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'complete' },
    ]);
    const purgeTemp = vi.fn(async () => undefined);

    await expect(
      idbSetAtomic([{ key: IDB_WRITE_EPOCH_KEY, value: { epoch: 7 } }], purgeTemp)
    ).resolves.toBeUndefined();

    expect(purgeTemp).toHaveBeenCalledTimes(1);
    expect(fake.txs).toHaveLength(2);
    expect(fake.txs.flatMap((tx) => tx.deletes)).toEqual([]);
  });

  it('keeps the fallback snapshot when it is part of the same failing batch as the primary', async () => {
    const fake = installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'complete' },
    ]);

    await expect(
      idbSetAtomic([
        { key: IDB_PRIMARY_KEY, value: new Uint8Array([9]) },
        { key: IDB_FALLBACK_SNAPSHOT_KEY, value: { animals: [] } },
      ])
    ).resolves.toBeUndefined();

    expect(fake.txs).toHaveLength(2);
    expect(fake.txs.flatMap((tx) => tx.deletes)).toEqual([]);
  });

  it('still retries when the best-effort temp purge rejects', async () => {
    const fake = installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'complete' },
    ]);
    const purgeTemp = vi.fn(async () => {
      throw new Error('OPFS /tmp purge failed');
    });

    await expect(
      idbSetAtomic([{ key: IDB_WRITE_EPOCH_KEY, value: { epoch: 8 } }], purgeTemp)
    ).resolves.toBeUndefined();

    expect(purgeTemp).toHaveBeenCalledTimes(1);
    expect(fake.txs).toHaveLength(2);
  });

  it('keeps the committed write when the post-retry fallback delete itself aborts', async () => {
    const fake = installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'complete' },
      { kind: 'abort', error: new Error('delete transaction aborted') },
    ]);

    await expect(
      idbSetAtomic([{ key: IDB_PRIMARY_KEY, value: new Uint8Array([4]) }])
    ).resolves.toBeUndefined();

    expect(fake.txs).toHaveLength(3);
    expect(fake.txs[1].keys).toEqual([IDB_PRIMARY_KEY]);
    expect(fake.txs[2].deletes).toEqual([IDB_FALLBACK_SNAPSHOT_KEY]);
  });

  it('surfaces the export-a-backup message when the retry hits the quota again', async () => {
    installWriteFakeIdb([
      { kind: 'error', error: makeQuotaError() },
      { kind: 'error', error: makeQuotaError('second attempt') },
    ]);
    const purgeTemp = vi.fn(async () => undefined);

    await expect(
      idbSetAtomic([{ key: IDB_WRITE_EPOCH_KEY, value: { epoch: 9 } }], purgeTemp)
    ).rejects.toThrow(/quota reached/i);
    expect(purgeTemp).toHaveBeenCalledTimes(1);
  });

  it('propagates a mid-transaction abort that is not a quota error without touching caches', async () => {
    const abortError = new Error('IndexedDB write transaction aborted by the user agent');
    const fake = installWriteFakeIdb([{ kind: 'abort', error: abortError }]);
    const purgeTemp = vi.fn(async () => undefined);

    await expect(
      idbSetAtomic([{ key: IDB_PRIMARY_KEY, value: new Uint8Array([5]) }], purgeTemp)
    ).rejects.toBe(abortError);

    expect(purgeTemp).not.toHaveBeenCalled();
    expect(fake.txs).toHaveLength(1);
    expect(fake.txs.flatMap((tx) => tx.deletes)).toEqual([]);
  });

  it('does no database work at all for an empty batch', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(idbSetAtomic([])).resolves.toBeUndefined();
  });
});

describe('idbGet failure paths', () => {
  it('resolves the stored value from the read transaction', async () => {
    installReadFakeIdb({ kind: 'success', value: { animals: 3 } });

    await expect(idbGet(IDB_PRIMARY_KEY)).resolves.toEqual({ animals: 3 });
  });

  it('rejects with the request error when the read request fails', async () => {
    const readError = new Error('read failed');
    installReadFakeIdb({ kind: 'request-error', error: readError });

    await expect(idbGet(IDB_PRIMARY_KEY)).rejects.toBe(readError);
  });

  it('rejects with the transaction error when the read transaction aborts', async () => {
    const abortError = new Error('read transaction aborted');
    installReadFakeIdb({ kind: 'abort', error: abortError });

    await expect(idbGet(IDB_PRIMARY_KEY)).rejects.toBe(abortError);
  });
});

describe('OPFS handle acquisition failures', () => {
  it('reports OPFS as unavailable and skips the vault when the root resolver rejects', async () => {
    setOpfsRootResolverForTest(async () => {
      throw new Error('Storage policy blocked OPFS');
    });

    await expect(saveOpfsVaultBackup(makeEmptySnapshot(), { kind: 'manual' })).resolves.toBeNull();
    await expect(listOpfsVaultBackups()).resolves.toEqual([]);
  });

  it('returns null when the backups directory handle is refused', async () => {
    const root = {
      kind: 'directory',
      name: '',
      async getDirectoryHandle() {
        throw new Error('backups directory revoked');
      },
      async getFileHandle() {
        throw new Error('backups directory revoked');
      },
      async removeEntry() {
        throw new Error('backups directory revoked');
      },
      async *entries() {
        // No entries: the directory cannot be opened at all.
      },
    } as unknown as OpfsDirectoryHandle;
    setOpfsRootResolverForTest(async () => root);

    await expect(saveOpfsVaultBackup(makeEmptySnapshot(), { kind: 'manual' })).resolves.toBeNull();
  });

  it('propagates a rejected file handle without committing a partial vault file', async () => {
    const revokedError = Object.assign(new Error('file handle revoked'), {
      name: 'NotAllowedError',
    });
    const mock = createInMemoryOpfsMock();
    const guardedRoot: OpfsDirectoryHandle = {
      ...mock.rootHandle,
      async getDirectoryHandle(name: string, options?: { create?: boolean }) {
        const dir = await mock.rootHandle.getDirectoryHandle(name, options);
        if (name !== 'backups') return dir;
        return {
          ...dir,
          async getFileHandle() {
            throw revokedError;
          },
        };
      },
    };
    setOpfsRootResolverForTest(async () => guardedRoot);

    await expect(
      saveOpfsVaultBackup(makeEmptySnapshot(), { kind: 'manual' })
    ).rejects.toBe(revokedError);
    expect(mock.rootNode.dirs.get('backups')?.files.size ?? 0).toBe(0);
  });
});

describe('withCrossTabLock degraded and ordered paths', () => {
  // The hung-lock timeout itself is already asserted in restrictedBrowserAndBfcache.test.ts, so
  // only the fallbacks it does not reach are covered here.
  it('retries a signal-carrying request that throws TypeError without the signal', async () => {
    const request = vi.fn(
      (
        _name: string,
        opts: { mode?: string; signal?: AbortSignal },
        callback: () => Promise<string>
      ) => {
        if (opts.signal) {
          throw new TypeError('AbortSignal is not supported by this implementation');
        }
        return Promise.resolve(callback());
      }
    );
    vi.stubGlobal('navigator', { locks: { request } });
    const task = vi.fn(async () => 'signal-less');

    await expect(withCrossTabLock('signal-fallback-lock', task)).resolves.toBe('signal-less');
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1].signal).toBeUndefined();
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('runs the task directly when Web Locks are unavailable', async () => {
    vi.stubGlobal('navigator', {});
    const task = vi.fn(async () => 'no-locks');

    await expect(withCrossTabLock('restricted-browser-lock', task)).resolves.toBe('no-locks');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('serializes same-name tasks in call order', async () => {
    vi.stubGlobal('navigator', {});
    const order: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const first = withCrossTabLock('fifo-lock', async () => {
      await firstGate;
      order.push('first');
    });
    const second = withCrossTabLock('fifo-lock', async () => {
      order.push('second');
    });

    releaseFirst();
    await Promise.all([first, second]);
    expect(order).toEqual(['first', 'second']);
  });
});
