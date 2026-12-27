/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync outbox under pressure — what it drops once a delta file has already
 * carried the work, what it refuses to drop when nothing has, and the folder handle a keeper
 * reconnects after a restart.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/localSyncChannels.ts`: the outbox cap's trimming and refusal
 * arms, a wholesale outbox replace, the single-conflict write, the device id, the delta payload a
 * device exports, the named directory-handle store, and the delta reader's shape refusals.
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { getActiveAsyncErrorToasts, resetAsyncErrorToastsForTests } from '../crashLogger';
import {
  appendSyncOperationsToIdb,
  buildDeltaFilePayload,
  clearAllSyncStateInIdb,
  deleteNamedDirectoryHandleFromIdb,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  loadNamedDirectoryHandleFromIdb,
  parseDeltaFileJson,
  recordExportedSyncOperations,
  replaceSyncOperationsInIdb,
  saveNamedDirectoryHandleToIdb,
  saveSyncConflictInIdb,
  setBackupSyncHandleForTest,
  type SyncDirectoryHandleLike,
} from '../localSyncChannels';

function operation(deviceId: string, counter: number): SyncOperation {
  return {
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: new Date(Date.UTC(2026, 11, 1, 0, 0, counter)).toISOString(),
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

function conflict(id: string): SyncConflictEntry {
  return {
    conflict_id: id,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    entity_label: 'Maple',
    field_name: 'weightGrams',
    winning_value: 1,
    winning_device_id: 'device-a',
    winning_timestamp: '2026-12-01T00:00:00.000Z',
    losing_value: 0,
    losing_device_id: 'device-b',
    losing_timestamp: '2026-12-01T00:00:00.000Z',
    detected_at: '2026-12-01T00:00:00.000Z',
    resolved: false,
  };
}

// This suite runs in `node`, which has no `localStorage`: install the smallest in-memory `Storage`
// the outbox bookkeeping reads and clears.
function installLocalStorageShim(): Storage {
  const store = new Map<string, string>();
  const shim: Storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: shim,
    configurable: true,
    writable: true,
  });
  return shim;
}

beforeEach(async () => {
  installLocalStorageShim();
  localStorage.clear();
  resetAsyncErrorToastsForTests();
  setBackupSyncHandleForTest(null);
  await clearAllSyncStateInIdb();
});

describe('the outbox cap — what it is allowed to drop', () => {
  it('keeps every pending operation when no delta file has carried any of them', async () => {
    const localId = getOrCreateLocalDeviceId();

    const written = await appendSyncOperationsToIdb(
      [operation(localId, 1), operation(localId, 2), operation(localId, 3)],
      { maxOperations: 2 }
    );

    expect(written).toHaveLength(3);
    await expect(loadAllSyncOperationsFromIdb()).resolves.toHaveLength(3);
    expect(getActiveAsyncErrorToasts().map((t) => t.title)).toContain('Sync Outbox Is Full');
  });

  it('drops the oldest operations a delta file already exported, and only those', async () => {
    const localId = getOrCreateLocalDeviceId();
    await appendSyncOperationsToIdb([operation(localId, 1), operation(localId, 2)], {
      maxOperations: 10,
    });
    recordExportedSyncOperations([operation(localId, 1), operation(localId, 2)]);

    await appendSyncOperationsToIdb(
      [operation(localId, 3), operation(localId, 4), operation('dev-peer', 1)],
      { maxOperations: 4 }
    );

    const remaining = await loadAllSyncOperationsFromIdb();
    expect(remaining).toHaveLength(4);
    expect(remaining.map((op) => op.op_id).sort()).toEqual(
      [`${localId}-2`, `${localId}-3`, `${localId}-4`, 'dev-peer-1'].sort()
    );
  });

  it('treats a peer-only outbox as untouchable even when it overflows', async () => {
    await appendSyncOperationsToIdb([operation('dev-peer', 1), operation('dev-peer', 2)], {
      maxOperations: 1,
    });

    expect(await loadAllSyncOperationsFromIdb()).toHaveLength(2);
    expect(getActiveAsyncErrorToasts().map((t) => t.title)).toContain('Sync Outbox Is Full');
  });

  it('replaces the whole outbox in one write', async () => {
    await appendSyncOperationsToIdb([
      operation('dev-local', 1),
      operation('dev-local', 2),
      operation('dev-local', 3),
    ]);

    await replaceSyncOperationsInIdb([operation('dev-local', 9)]);

    const remaining = await loadAllSyncOperationsFromIdb();
    expect(remaining.map((op) => op.op_id)).toEqual(['dev-local-9']);
  });

  it('writes one conflict into the review log', async () => {
    await saveSyncConflictInIdb(conflict('conflict-a'));
    await saveSyncConflictInIdb(conflict('conflict-b'));

    const ids = (await loadAllSyncConflictsFromIdb()).map((row) => row.conflict_id);
    expect(ids.sort()).toEqual(['conflict-a', 'conflict-b']);
  });
});

describe('the device id and the delta payload', () => {
  it('keeps one device id for the workspace across calls', () => {
    const first = getOrCreateLocalDeviceId();
    const second = getOrCreateLocalDeviceId();

    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it('exports only this device’s work and records how far a delta has carried it', () => {
    const payload = buildDeltaFilePayload('dev-local', [
      operation('dev-local', 1),
      operation('dev-peer', 4),
      operation('dev-local', 3),
    ]);

    expect(payload.format).toBe('pedigree-delta-v1');
    expect(payload.device_id).toBe('dev-local');
    expect(payload.operations.map((op) => op.op_id)).toEqual(['dev-local-1', 'dev-local-3']);
    expect(getExportedSyncCounter('dev-local')).toBe(0);
    recordExportedSyncOperations(payload.operations);
    expect(getExportedSyncCounter('dev-local')).toBe(3);
  });

  it('exports an empty delta for a device with nothing pending', () => {
    const payload = buildDeltaFilePayload('dev-quiet', []);

    expect(payload.operations).toEqual([]);
    expect(payload.exported_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('the delta reader refuses shapes it cannot apply', () => {
  it('accepts an explicitly empty delta', () => {
    expect(
      parseDeltaFileJson(JSON.stringify({ format: 'pedigree-delta-v1', operations: [] }))
    ).toEqual([]);
  });

  it('refuses a file whose operations field is not a list', () => {
    expect(() => parseDeltaFileJson(JSON.stringify({ operations: 'nope' }))).toThrow(
      /not a valid Pedigree delta log/
    );
  });

  it('keeps the readable operations of a partly damaged file', () => {
    const kept = operation('dev-peer', 7);

    expect(
      parseDeltaFileJson(
        JSON.stringify({ format: 'pedigree-delta-v1', operations: [kept, { op_id: 'broken' }] })
      )
    ).toEqual([kept]);
  });
});

describe('the sync folder handle a keeper reconnects', () => {
  it('saves the directory handle with its folder name and reads it back', async () => {
    const handle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Farm Sync' };

    await saveNamedDirectoryHandleToIdb('backup_sync_handle', handle, 'Farm Sync');

    await expect(loadNamedDirectoryHandleFromIdb('backup_sync_handle')).resolves.toMatchObject({
      key: 'backup_sync_handle',
      folderName: 'Farm Sync',
      handle: { kind: 'directory', name: 'Farm Sync' },
    });
  });

  it('answers null for a handle that was never saved', async () => {
    await expect(loadNamedDirectoryHandleFromIdb('never-configured')).resolves.toBeNull();
  });

  it('forgets the handle when the keeper disconnects the folder', async () => {
    await saveNamedDirectoryHandleToIdb(
      'backup_sync_handle',
      { kind: 'directory', name: 'Farm Sync' },
      'Farm Sync'
    );

    await deleteNamedDirectoryHandleFromIdb('backup_sync_handle');

    await expect(loadNamedDirectoryHandleFromIdb('backup_sync_handle')).resolves.toBeNull();
  });
});
