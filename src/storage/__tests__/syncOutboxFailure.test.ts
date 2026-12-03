/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a sync-outbox write that cannot commit is reported as a failure
 * instead of being handed back as if it had been saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Outbox honesty (`src/storage/__tests__/syncOutboxFailure.test.ts`).
 *
 * `appendSyncOperationsToIdb` used to swallow the whole transaction error and return the input
 * array, so callers extended their in-memory queue and told the user peer work was "saved safely"
 * while a reload found nothing. It now logs and rethrows; `queueSyncOperations` turns that into a
 * `{ ok: false }` signal the store handles without touching its queue.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

const logDiagnosticEvent = vi.hoisted(() => vi.fn());

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent,
  emitAsyncErrorToast: vi.fn(),
}));

import type { SyncOperation } from '../../domain/syncOutbox';
import { appendSyncOperationsToIdb, queueSyncOperations } from '../localSyncChannels';

function operation(): SyncOperation {
  return {
    op_id: 'op-1',
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: 'device-1',
    timestamp: '2026-12-03T00:00:00.000Z',
    logical_counter: 1,
    field_name: 'name',
    new_value: 'Blocked',
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('sync outbox failure honesty', () => {
  it('rejects a transaction that cannot open instead of returning the ops as written', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('indexeddb blocked');
      },
    });

    await expect(appendSyncOperationsToIdb([operation()])).rejects.toBeInstanceOf(Error);
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'error', category: 'storage' })
    );
  });

  it('gives the caller an ok:false signal and empty operations, never a false success', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('quota exceeded');
      },
    });

    const result = await queueSyncOperations([operation()]);
    expect(result.ok).toBe(false);
    expect(result.writtenOps).toEqual([]);
    if (!result.ok) expect(result.error).toBeInstanceOf(Error);
    expect(logDiagnosticEvent).toHaveBeenCalledTimes(1);
  });
});
