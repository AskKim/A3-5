/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens when the device refuses a save. A full phone must not lose the
 * herd: the write clears the throw-away caches once and tries again, and only when that also fails
 * does the keeper get a sentence they can act on. The rest checks a real IndexedDB round-trip.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/sqliteIdbPersistence.ts`. The write helper takes both the write and the purge as
 * arguments, so the refusal ladder is driven directly; the round-trip uses `fake-indexeddb/auto`,
 * which lives in devDependencies and never ships.
 */

import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import {
  executeIdbWriteWithQuotaRecovery,
  idbDelete,
  idbGet,
  idbSet,
  idbSetAtomic,
} from '../sqliteIdbPersistence';

/** The shape the browser throws when the origin is out of room. */
const quotaError = () => {
  const err = new Error('The quota has been exceeded.');
  err.name = 'QuotaExceededError';
  return err;
};

describe('executeIdbWriteWithQuotaRecovery', () => {
  it('writes once and never purges when the device has room', async () => {
    const writeOnce = vi.fn(async () => undefined);
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: false,
    });
    expect(writeOnce).toHaveBeenCalledTimes(1);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('rethrows an ordinary failure without deleting the caches', async () => {
    const failure = new Error('IndexedDB write transaction aborted.');
    const writeOnce = vi.fn(async () => {
      throw failure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(failure);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('clears caches once and saves on the retry when the device was full', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
    expect(purgeCaches).toHaveBeenCalledTimes(1);
    expect(writeOnce).toHaveBeenCalledTimes(2);
  });

  it('still retries when clearing the caches itself fails', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => {
      throw new Error('CacheStorage is not available');
    });

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
  });

  it('tells the keeper what to do when the device is full even after a purge', async () => {
    const writeOnce = vi.fn(async () => {
      throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    // Not the raw DOMException: the sentence names the two things a keeper can do about a full device.
    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toThrow(
      'Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.'
    );
    expect(purgeCaches).toHaveBeenCalledTimes(1);
  });

  it('keeps an ordinary failure from the retry as it is', async () => {
    let attempts = 0;
    const retryFailure = new Error('IndexedDB connection closed');
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
      throw retryFailure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(
      retryFailure
    );
  });
});

describe('the real IndexedDB store', () => {
  it('saves a value, reads it back and forgets it after a delete', async () => {
    await idbSet('tail-residual-key', { animals: 3 });

    await expect(idbGet<{ animals: number }>('tail-residual-key')).resolves.toEqual({ animals: 3 });

    await idbDelete('tail-residual-key');
    await expect(idbGet('tail-residual-key')).resolves.toBeUndefined();
  });

  it('does nothing when asked to write an empty batch', async () => {
    await expect(idbSetAtomic([])).resolves.toBeUndefined();
    await expect(idbGet('never-written')).resolves.toBeUndefined();
  });
});
