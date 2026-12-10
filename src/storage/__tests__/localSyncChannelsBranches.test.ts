// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync channel's quiet machinery — the checkpoint that survives a phone
 * putting the app aside, the delta files two devices exchange, the conflict review log, and what a
 * keeper is told when a sync folder cannot be written.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/__tests__/localSyncChannelsBranches.test.ts`
 *
 * The existing `localSyncChannelsCaps`, `localSyncChannelsFolderSync` and
 * `localSyncHandleStoreFailure` suites pin the outbox cap, the folder-sync happy paths and the
 * unreadable handle store. This suite covers the arms they leave dark: checkpoint lifecycle, delta
 * parsing (plain, array form, encrypted, wrong passphrase), conflict deletion and clearing,
 * exported-counter bookkeeping, permission queries, and the refused write / paused-sync paths.
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encryptTextWithPassphrase } from '../passphraseCrypto';
import { BackgroundPausedError } from '../backgroundFreezeCoordinator';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import {
  EncryptedSyncPassphraseError,
  clearAllSyncStateInIdb,
  clearSyncCheckpointFromIdb,
  deleteSyncConflictsFromIdb,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  loadSyncCheckpointFromIdb,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  pushBackupPayloadToSyncFolder,
  queryDirectoryHandleReadPermission,
  queueSyncOperations,
  recordExportedSyncOperations,
  resumePersistedDirectorySyncIfGranted,
  saveSyncCheckpointToIdb,
  selectExportedOperationsToTrim,
  setBackupSyncHandleForTest,
  syncWithPickedDirectory,
  type SyncDirectoryHandleLike,
} from '../localSyncChannels';
import { appendSyncConflictsToIdb, appendSyncOperationsToIdb } from '../localSyncChannels';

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

function plainDelta(ops: SyncOperation[]): string {
  return JSON.stringify({
    format: 'pedigree-delta-v1',
    device_id: 'dev-peer',
    exported_at: '2026-11-30T00:00:00.000Z',
    operations: ops,
  });
}

describe('sync checkpoints', () => {
  beforeEach(async () => {
    localStorage.clear();
    setBackupSyncHandleForTest(null);
    await clearAllSyncStateInIdb();
  });

  it('saves, reads back and clears the pause checkpoint a resume depends on', async () => {
    await saveSyncCheckpointToIdb({
      taskId: 'directory_sync',
      folderName: 'Farm Sync',
      phase: 'scanning_peers',
      peerFilesRead: 2,
      incomingOpsQueued: 3,
      updatedAtIso: '2026-12-03T00:00:00.000Z',
    });

    await expect(loadSyncCheckpointFromIdb('directory_sync')).resolves.toEqual({
      taskId: 'directory_sync',
      folderName: 'Farm Sync',
      phase: 'scanning_peers',
      peerFilesRead: 2,
      incomingOpsQueued: 3,
      updatedAtIso: '2026-12-03T00:00:00.000Z',
    });

    await clearSyncCheckpointFromIdb('directory_sync');
    await expect(loadSyncCheckpointFromIdb('directory_sync')).resolves.toBeNull();
  });

  it('answers null for a task that never checkpointed', async () => {
    await expect(loadSyncCheckpointFromIdb('never-started')).resolves.toBeNull();
  });
});

describe('delta file parsing', () => {
  it('keeps valid operations and drops entries that are not sync operations', () => {
    const kept = operation('dev-peer', 1);

    expect(parseDeltaFileJson(plainDelta([kept, { op_id: 'broken' } as unknown as SyncOperation]))).toEqual([
      kept,
    ]);
    expect(parseDeltaFileJson(JSON.stringify([operation('dev-peer', 2)]))).toEqual([
      operation('dev-peer', 2),
    ]);
  });

  it('refuses a file that is not a delta log, before any operation is applied', () => {
    expect(() => parseDeltaFileJson('{"animals":[]}')).toThrow('not a valid Pedigree delta log');
    expect(() => parseDeltaFileJson('{not json')).toThrow();
  });

  it('asks for the passphrase instead of importing an encrypted delta', async () => {
    const envelope = JSON.stringify(
      await encryptTextWithPassphrase(plainDelta([operation('dev-peer', 5)]), 'correct horse', {
        payloadKind: 'delta_log',
        originalFileName: 'delta_dev-peer.json',
      })
    );

    expect(() => parseDeltaFileJson(envelope)).toThrow(EncryptedSyncPassphraseError);
    try {
      parseDeltaFileJson(envelope);
    } catch (err) {
      expect((err as EncryptedSyncPassphraseError).code).toBe('PASSPHRASE_REQUIRED');
    }

    await expect(parseDeltaFileTextAsync(envelope)).rejects.toMatchObject({
      code: 'PASSPHRASE_REQUIRED',
    });
    await expect(parseDeltaFileTextAsync(envelope, 'wrong horse')).rejects.toMatchObject({
      code: 'PASSPHRASE_INCORRECT',
    });
    await expect(parseDeltaFileTextAsync(envelope, 'correct horse')).resolves.toEqual({
      operations: [operation('dev-peer', 5)],
      wasEncrypted: true,
    });
  });

  it('reports a plain delta as unencrypted', async () => {
    await expect(parseDeltaFileTextAsync(plainDelta([operation('dev-peer', 6)]))).resolves.toEqual({
      operations: [operation('dev-peer', 6)],
      wasEncrypted: false,
    });
  });
});

describe('conflict review log and outbox state', () => {
  beforeEach(async () => {
    localStorage.clear();
    setBackupSyncHandleForTest(null);
    await clearAllSyncStateInIdb();
  });

  it('deletes only the named conflict rows', async () => {
    await appendSyncConflictsToIdb([conflict(1), conflict(2), conflict(3)]);

    await deleteSyncConflictsFromIdb(['conflict-2']);

    const ids = (await loadAllSyncConflictsFromIdb()).map((row) => row.conflict_id);
    expect(ids).toEqual(['conflict-3', 'conflict-1']);
  });

  it('treats an empty delete list as a no-op', async () => {
    await appendSyncConflictsToIdb([conflict(1)]);

    await deleteSyncConflictsFromIdb([]);

    expect((await loadAllSyncConflictsFromIdb()).map((row) => row.conflict_id)).toEqual(['conflict-1']);
  });

  it('clears the outbox and the conflict log together', async () => {
    const local = 'dev-local';
    await appendSyncOperationsToIdb([operation(local, 1)], { maxOperations: 100 });
    await appendSyncConflictsToIdb([conflict(1)]);

    await clearAllSyncStateInIdb();

    await expect(loadAllSyncOperationsFromIdb()).resolves.toEqual([]);
    await expect(loadAllSyncConflictsFromIdb()).resolves.toEqual([]);
  });
});

describe('exported counters and trimming', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('trims only local operations a delta file already carried, oldest first', () => {
    const existing = [
      operation('dev-local', 3),
      operation('dev-local', 1),
      operation('dev-peer', 1),
      operation('dev-local', 2),
    ];

    const trimmed = selectExportedOperationsToTrim({
      existing,
      overflow: 2,
      localDeviceId: 'dev-local',
      exportedUpTo: 2,
    });

    expect(trimmed.map((op) => op.logical_counter)).toEqual([1, 2]);
    expect(
      selectExportedOperationsToTrim({
        existing,
        overflow: 0,
        localDeviceId: 'dev-local',
        exportedUpTo: 9,
      })
    ).toEqual([]);
  });

  it('records the highest exported counter and never moves it backwards', () => {
    expect(getExportedSyncCounter('dev-local')).toBe(0);

    recordExportedSyncOperations([operation('dev-local', 4), operation('dev-peer', 2)]);
    expect(getExportedSyncCounter('dev-local')).toBe(4);
    expect(getExportedSyncCounter('dev-peer')).toBe(2);

    recordExportedSyncOperations([operation('dev-local', 1)]);
    expect(getExportedSyncCounter('dev-local')).toBe(4);

    recordExportedSyncOperations([]);
    recordExportedSyncOperations([{ op_id: 'no-counter' } as SyncOperation]);
    expect(getExportedSyncCounter('dev-local')).toBe(4);
  });
});

describe('sync folder writes and pauses', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.unstubAllGlobals();
    setBackupSyncHandleForTest(null);
    await clearAllSyncStateInIdb();
    Reflect.deleteProperty(window, 'showDirectoryPicker');
  });

  it('denies read permission when there is no handle, and defaults to granted otherwise', async () => {
    await expect(queryDirectoryHandleReadPermission(null)).resolves.toBe('denied');
    await expect(queryDirectoryHandleReadPermission(undefined)).resolves.toBe('denied');
    await expect(queryDirectoryHandleReadPermission({ kind: 'directory' })).resolves.toBe('granted');
    await expect(
      queryDirectoryHandleReadPermission({
        queryPermission: async () => {
          throw new Error('permission store unavailable');
        },
      })
    ).resolves.toBe('prompt');
    await expect(
      queryDirectoryHandleReadPermission({
        queryPermission: async () => 'granted',
      })
    ).resolves.toBe('granted');
  });

  it('refuses to resume when no sync folder was ever connected', async () => {
    await expect(
      resumePersistedDirectorySyncIfGranted({ deviceId: 'dev-local', localOperations: [], masterBackupJson: '{}' })
    ).resolves.toEqual({ resumed: false, reason: 'no_handle' });
  });

  it('refuses to pick a folder in a browser without the directory picker', async () => {
    await expect(
      syncWithPickedDirectory({ deviceId: 'dev-local', localOperations: [], masterBackupJson: '{}' })
    ).rejects.toThrow('Folder Sync API is not supported in this browser');
  });

  it('refuses a folder handle that cannot write files', async () => {
    await expect(
      syncWithPickedDirectory({
        deviceId: 'dev-local',
        localOperations: [],
        masterBackupJson: '{}',
        dirHandleOverride: { kind: 'directory', name: 'Read Only Folder' },
      })
    ).rejects.toThrow('Selected sync folder handle does not support writing files');
  });

  it('reports a write failure when an archive push has no file handle', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Flat Folder',
      queryPermission: async () => 'granted',
    });

    await expect(pushBackupPayloadToSyncFolder('pkg.zip', new Uint8Array([1, 2, 3]))).resolves.toEqual({
      ok: false,
      skippedReason: 'write_failed',
      error: 'Archive sync directory handle does not support creating files.',
    });
  });

  it('reports a write failure when the target file cannot be opened for writing', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Flat Folder',
      queryPermission: async () => 'granted',
      getFileHandle: async () => ({}),
    });

    await expect(pushBackupPayloadToSyncFolder('pkg.zip', 'payload')).resolves.toEqual({
      ok: false,
      skippedReason: 'write_failed',
      error: 'Archive sync file handle does not support createWritable().',
    });
  });

  it('checkpoints the phase it reached and stops when the app is put aside mid-sync', async () => {
    const dirHandle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Farm Sync' };

    await expect(
      syncWithPickedDirectory({
        deviceId: 'dev-local',
        localOperations: [],
        masterBackupJson: '{}',
        dirHandleOverride: dirHandle,
        visibilityDoc: { visibilityState: 'hidden' },
      })
    ).rejects.toBeInstanceOf(BackgroundPausedError);

    await expect(loadSyncCheckpointFromIdb('directory_sync')).resolves.toMatchObject({
      folderName: 'Farm Sync',
      phase: 'writing_delta',
      peerFilesRead: 0,
      incomingOpsQueued: 0,
    });
  });
});

describe('device identity and outbox refusal', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates one device id and keeps it for every later call', () => {
    const first = getOrCreateLocalDeviceId();

    expect(first).toMatch(/^dev-[0-9a-f]{8}$/);
    expect(localStorage.getItem('pedigree_device_id_v1')).toBe(first);
    expect(getOrCreateLocalDeviceId()).toBe(first);
  });

  it('tells the caller the outbox write failed instead of reporting it saved', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('outbox store is blocked');
    });

    const result = await queueSyncOperations([operation('dev-local', 1)], { maxOperations: 10 });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.writtenOps).toEqual([]);
      expect(result.error.message).toContain('outbox store is blocked');
    }
  });
});
