/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused test for `runTrackedTx`: the shared IndexedDB transaction runner. It must settle from the
 * transaction's own arms, keep the caller's early settle, and always untrack the transaction so the
 * force-release path never sees a finished one.
 */

import { describe, expect, it } from 'vitest';
import { releaseOpenIdbResources } from '@engine/storage/browserProbes';
import { runTrackedTx } from '../localSyncChannels';

type FakeTx = {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: unknown;
  objectStore: (name: string) => { put: (value: unknown) => void };
};

function makeDb(): { db: IDBDatabase; tx: FakeTx } {
  const tx: FakeTx = {
    oncomplete: null,
    onerror: null,
    onabort: null,
    error: null,
    objectStore: () => ({ put: () => {} }),
  };
  const db = { transaction: () => tx } as unknown as IDBDatabase;
  return { db, tx };
}

describe('runTrackedTx', () => {
  it('resolves on complete and leaves nothing tracked', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<void>(db, 'store', 'readwrite', (t) => {
      t.objectStore('store').put({ id: 1 });
    });

    tx.oncomplete?.();

    await expect(promise).resolves.toBeUndefined();
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('rejects with the transaction error', async () => {
    const { db, tx } = makeDb();
    const error = new Error('quota');
    const promise = runTrackedTx<void>(db, 'store', 'readwrite', () => {});

    tx.error = error;
    tx.onerror?.();

    await expect(promise).rejects.toBe(error);
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('rejects with the caller-supplied abort message when the abort has no error', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<void>(db, 'store', 'readwrite', () => {}, 'Sync state clear aborted');

    tx.onabort?.();

    await expect(promise).rejects.toThrow('Sync state clear aborted');
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('resolves the value the caller produces at complete, not the body\'s early settle', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<string>(db, 'store', 'readwrite', () => {}, 'aborted', {
      valueAtComplete: () => 'committed',
    });

    tx.oncomplete?.();

    await expect(promise).resolves.toBe('committed');
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('resolves the caller fallback on abort instead of rejecting', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<string | null>(db, 'store', 'readonly', () => {}, 'aborted', {
      settleOnFailure: (error, phase) =>
        `${phase}:${error instanceof Error ? error.message : 'none'}`,
    });

    tx.error = new Error('quota');
    tx.onabort?.();

    await expect(promise).resolves.toBe('abort:quota');
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('names the error phase when the transaction errors and the caller settles', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<string | null>(db, 'store', 'readonly', () => {}, 'aborted', {
      settleOnFailure: (error, phase) =>
        `${phase}:${error instanceof Error ? error.message : 'none'}`,
    });

    tx.error = new Error('quota');
    tx.onerror?.();

    await expect(promise).resolves.toBe('error:quota');
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });

  it('keeps the value the body settles with, even after complete fires', async () => {
    const { db, tx } = makeDb();
    const promise = runTrackedTx<string | null>(db, 'store', 'readonly', (t, resolve) => {
      void t;
      resolve('row');
    });

    tx.oncomplete?.();

    await expect(promise).resolves.toBe('row');
    expect(releaseOpenIdbResources().transactionsAborted).toBe(0);
  });
});
