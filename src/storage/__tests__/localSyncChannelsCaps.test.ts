// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the sync stores stop growing, and that the outbox only forgets work
 * a delta file has already carried.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Outbox and conflict caps (`src/storage/__tests__/localSyncChannelsCaps.test.ts`).
 *
 * `sync_outbox` is held to a ceiling and trimmed only from operations whose logical counter is
 * inside a written delta file (`recordExportedSyncOperations`). Peer operations and unexported local
 * ones are never candidates, so a trim can never lose a change no other device has seen. The
 * conflict log is a review record: it keeps the newest window only.
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { getActiveAsyncErrorToasts, resetAsyncErrorToastsForTests } from '../crashLogger';
import {
  appendSyncConflictsToIdb,
  appendSyncOperationsToIdb,
  buildDeltaFilePayload,
  clearAllSyncStateInIdb,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  recordExportedSyncOperations,
} from '../localSyncChannels';

function operation(deviceId: string, counter: number): SyncOperation {
  return {
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: new Date(Date.UTC(2026, 10, 30, 0, 0, counter)).toISOString(),
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

function conflict(index: number): SyncConflictEntry {
  return {
    conflict_id: `conflict-${index}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    entity_label: 'Maple',
    field_name: 'weightGrams',
    winning_value: index,
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-30T00:00:00.000Z',
    losing_value: index - 1,
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-30T00:00:00.000Z',
    detected_at: `2026-11-30T00:00:0${index}.000Z`,
    resolved: false,
  };
}

describe('sync outbox and conflict caps', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetAsyncErrorToastsForTests();
    await clearAllSyncStateInIdb();
  });

  it('records what a delta file carried and trims only those operations', async () => {
    const local = getOrCreateLocalDeviceId();
    await appendSyncOperationsToIdb(
      [operation(local, 1), operation(local, 2), operation(local, 3)],
      { maxOperations: 1000 }
    );
    expect(getExportedSyncCounter(local)).toBe(0);

    // Building the payload proves nothing (Helium 6.7); recording happens only
    // after a write/share succeeds, which is what the folder/share callers do.
    const payload = buildDeltaFilePayload(local, [operation(local, 1), operation(local, 2)]);
    expect(getExportedSyncCounter(local)).toBe(0);
    recordExportedSyncOperations(payload.operations);
    expect(getExportedSyncCounter(local)).toBe(2);

    // Five operations against a cap of four: only counter 1 (exported, oldest) may go.
    await appendSyncOperationsToIdb([operation(local, 4), operation(local, 5)], {
      maxOperations: 4,
    });

    const ids = (await loadAllSyncOperationsFromIdb()).map((op) => op.op_id).sort();
    expect(ids).toEqual([`${local}-2`, `${local}-3`, `${local}-4`, `${local}-5`]);
  });

  it('keeps operations no delta file has carried, even when over the cap', async () => {
    const local = getOrCreateLocalDeviceId();
    await appendSyncOperationsToIdb(
      [operation(local, 1), operation(local, 2), operation(local, 3)],
      { maxOperations: 1000 }
    );

    // Nothing exported: the cap is exceeded but no operation can be proven delivered.
    await appendSyncOperationsToIdb([operation(local, 4)], { maxOperations: 3 });

    const ids = (await loadAllSyncOperationsFromIdb()).map((op) => op.op_id).sort();
    expect(ids).toEqual([`${local}-1`, `${local}-2`, `${local}-3`, `${local}-4`]);

    // An outbox that cannot drain is a visible problem, not a quiet log line.
    const toast = getActiveAsyncErrorToasts().find((n) => n.title === 'Sync Outbox Is Full');
    expect(toast).toBeDefined();
    expect(toast?.severity).toBe('warning');
    expect(toast?.sticky).toBe(true);
    expect(toast?.detail).toContain('nothing was trimmed');
  });

  it('never trims another device operations', async () => {
    const local = getOrCreateLocalDeviceId();
    await appendSyncOperationsToIdb(
      [operation(local, 1), operation(local, 2), operation('peer-device', 1), operation('peer-device', 2)],
      { maxOperations: 1000 }
    );
    recordExportedSyncOperations(buildDeltaFilePayload(local, [operation(local, 1), operation(local, 2)]).operations);

    // Cap of three with five candidates: the two exported local rows go, the peers stay.
    await appendSyncOperationsToIdb([operation(local, 3)], { maxOperations: 3 });

    const ids = (await loadAllSyncOperationsFromIdb()).map((op) => op.op_id).sort();
    expect(ids).toEqual(['peer-device-1', 'peer-device-2', `${local}-3`].sort());
  });

  it('keeps the newest resolved conflicts and drops the oldest beyond the log cap', async () => {
    const resolved = (i: number) => ({ ...conflict(i), resolved: true });
    await appendSyncConflictsToIdb([resolved(1), resolved(2)], { maxEntries: 3 });
    await appendSyncConflictsToIdb([resolved(3)], { maxEntries: 3 });

    let ids = (await loadAllSyncConflictsFromIdb()).map((row) => row.conflict_id);
    expect(ids).toEqual(['conflict-3', 'conflict-2', 'conflict-1']);

    await appendSyncConflictsToIdb([resolved(4)], { maxEntries: 3 });
    ids = (await loadAllSyncConflictsFromIdb()).map((row) => row.conflict_id);
    expect(ids).toEqual(['conflict-4', 'conflict-3', 'conflict-2']);
  });
});
