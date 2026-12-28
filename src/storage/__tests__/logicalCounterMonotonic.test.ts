/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A saved sync change is no longer forgotten as "already exported" just
 * because the browser refused one tiny write while saving it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/localSyncChannels.ts` — `allocateNextLogicalCounter` fell back to `Date.now()` when a
 * localStorage write was refused (quota, or a policy that allows reads but not writes), then resumed
 * from the small stored value once writes worked again. The outbox trims only operations at or below
 * `getExportedSyncCounter`, the highest counter a written delta carried, so the operation handed out
 * after recovery carried a counter below that timestamp watermark and became trimmable although no
 * delta had ever carried it: silent loss of a change no other device had seen. The allocation is now
 * monotonic per tab, so a counter can never land under a watermark a delta already recorded.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  allocateNextLogicalCounter,
  buildDeltaFilePayload,
  recordExportedSyncOperations,
  getExportedSyncCounter,
  selectExportedOperationsToTrim,
} from '../localSyncChannels';

const operation = (deviceId: string, counter: number): SyncOperation =>
  ({
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: '2026-12-01T00:00:00.000Z',
    logical_counter: counter,
  } as SyncOperation);

const makeStorage = () => {
  const data = new Map<string, string>();
  const state = { failWrites: false };
  const storage = {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => {
      if (state.failWrites) throw new Error('QuotaExceededError');
      data.set(key, String(value));
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => {
      data.clear();
    },
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size;
    },
  };
  return { storage, state, data };
};

describe('a logical counter never goes backwards under a refused storage write', () => {
  let harness: ReturnType<typeof makeStorage>;

  beforeEach(() => {
    harness = makeStorage();
    vi.stubGlobal('localStorage', harness.storage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps an operation clear of the watermark a delta file already carried', () => {
    const deviceId = 'dev-counter';
    const before = [allocateNextLogicalCounter(), allocateNextLogicalCounter(), allocateNextLogicalCounter()];

    // The browser refuses the tiny counter write, exactly as a full quota or a storage policy does.
    harness.state.failWrites = true;
    const duringRefusal = allocateNextLogicalCounter();
    harness.state.failWrites = false;
    const afterRecovery = allocateNextLogicalCounter();

    // A delta file carried everything issued before the recovery, and nothing after it.
    recordExportedSyncOperations(buildDeltaFilePayload(deviceId, [
      ...[before[0], before[1], before[2]].map((counter) => operation(deviceId, counter)),
      operation(deviceId, duringRefusal),
    ]).operations);
    const watermark = getExportedSyncCounter(deviceId);
    expect(watermark).toBeGreaterThanOrEqual(duringRefusal);

    const unexported = operation(deviceId, afterRecovery);
    const trimmable = selectExportedOperationsToTrim({
      existing: [unexported],
      overflow: 1,
      localDeviceId: deviceId,
      exportedUpTo: watermark,
    });
    // The only operation in the outbox was never carried by a delta, so nothing may be trimmed.
    expect(trimmable).toEqual([]);
    expect(afterRecovery).toBeGreaterThan(watermark);
  });

  it('hands out strictly increasing counters across refusal, recovery and no-storage', () => {
    const issued: number[] = [];
    issued.push(allocateNextLogicalCounter(), allocateNextLogicalCounter());

    harness.state.failWrites = true;
    issued.push(allocateNextLogicalCounter());
    issued.push(allocateNextLogicalCounter());
    harness.state.failWrites = false;
    issued.push(allocateNextLogicalCounter());
    issued.push(allocateNextLogicalCounter());

    vi.stubGlobal('localStorage', undefined);
    issued.push(allocateNextLogicalCounter());
    issued.push(allocateNextLogicalCounter());

    for (let i = 1; i < issued.length; i++) {
      expect(issued[i]).toBeGreaterThan(issued[i - 1]);
    }
  });
});
