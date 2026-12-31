/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the zero-cloud folder sync behaves the way the screen promises: it
 * reads only peer delta files, writes both its own delta and a master snapshot, and never touches
 * the user's folder unless permission is actually granted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup Sync Folder + peer delta scan (`src/storage/__tests__/localSyncChannelsFolderSync.test.ts`).
 *
 * Exercises `configureBackupSyncFolder`, `reauthorizeBackupSyncFolder`,
 * `disconnectBackupSyncFolder`, `getPersistedBackupSyncStatus`, `pushBackupPayloadToSyncFolder`,
 * `resumePersistedDirectorySyncIfGranted`, `syncWithPickedDirectory` and the named handle store.
 * A directory handle carrying functions cannot be structured-cloned into fake-indexeddb, so
 * handle-first paths use `setBackupSyncHandleForTest`; plain-object handles are persisted.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encryptTextWithPassphrase } from '../passphraseCrypto';
import {
  appendSyncOperationsToIdb,
  clearAllSyncStateInIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  getPersistedBackupSyncStatus,
  loadAllSyncOperationsFromIdb,
  loadNamedDirectoryHandleFromIdb,
  loadSyncCheckpointFromIdb,
  pushBackupPayloadToSyncFolder,
  reauthorizeBackupSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  saveNamedDirectoryHandleToIdb,
  setBackupSyncHandleForTest,
  syncWithPickedDirectory,
  type SyncDirectoryHandleLike,
  type SyncFileHandleLike,
} from '../localSyncChannels';
import type { SyncOperation } from '../../domain/syncOutbox';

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

function deltaText(deviceId: string, ops: SyncOperation[]): string {
  return JSON.stringify({
    format: 'pedigree-delta-v1',
    device_id: deviceId,
    exported_at: '2026-11-30T00:00:00.000Z',
    operations: ops,
  });
}

function fileEntry(name: string, text: () => string, onRead?: () => void): SyncFileHandleLike {
  return {
    kind: 'file',
    name,
    async getFile() {
      onRead?.();
      const value = text();
      return new File([value], name);
    },
  };
}

function writableCapture(writes: Record<string, string>, fileName: string): SyncFileHandleLike {
  return {
    kind: 'file',
    name: fileName,
    async createWritable() {
      let content = '';
      return {
        async write(data: string | Uint8Array | Blob | ArrayBuffer) {
          content += typeof data === 'string' ? data : '[binary]';
        },
        async close() {
          writes[fileName] = content;
        },
      };
    },
  };
}

function syncFolder(
  entries: Array<[string, SyncFileHandleLike]>,
  writes: Record<string, string>
): SyncDirectoryHandleLike {
  return {
    kind: 'directory',
    name: 'Farm Sync',
    async *entries() {
      for (const pair of entries) yield pair;
    },
    async getFileHandle(name: string) {
      return writableCapture(writes, name);
    },
  };
}

// The suite runs in `node`, which has no `window`: the folder picker code reads
// `window.showDirectoryPicker`, and `vi.stubGlobal` writes to `globalThis`, so aliasing the two keeps
// a stubbed picker visible. Hoisted so the alias exists before any module reads it.
vi.hoisted(() => {
  const scope = globalThis as unknown as { window?: unknown };
  if (scope.window === undefined) scope.window = globalThis;
});

// This suite runs in `node`, which has no `localStorage`: install the smallest in-memory `Storage`
// the delta bookkeeping reads and clears.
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

describe('backup sync folder channel', () => {
  beforeEach(async () => {
    installLocalStorageShim();
    localStorage.clear();
    vi.unstubAllGlobals();
    setBackupSyncHandleForTest(null);
    await disconnectBackupSyncFolder();
    await clearAllSyncStateInIdb();
  });

  afterEach(() => {
    setBackupSyncHandleForTest(null);
    vi.unstubAllGlobals();
  });

  it('reads only peer deltas and writes its own delta plus the master snapshot', async () => {
    const writes: Record<string, string> = {};
    const ownReads = vi.fn();
    const corruptReads = vi.fn();
    const dir = syncFolder(
      [
        ['delta_peer-1.json', fileEntry('delta_peer-1.json', () => deltaText('peer-1', [operation('peer-1', 7)]))],
        ['delta_dev-local.json', fileEntry('delta_dev-local.json', () => '{}', ownReads)],
        ['delta_corrupt.json', fileEntry('delta_corrupt.json', () => '{not json', corruptReads)],
        ['delta_no_getter.json', { kind: 'file', name: 'delta_no_getter.json' }],
        ['delta_a_directory.json', { kind: 'directory', name: 'delta_a_directory.json' }],
        ['notes.txt', fileEntry('notes.txt', () => 'ignore me')],
      ],
      writes
    );

    const result = await syncWithPickedDirectory({
      deviceId: 'dev-local',
      localOperations: [operation('dev-local', 3), operation('peer-1', 7)],
      masterBackupJson: '{"animals":[]}',
      dirHandleOverride: dir,
    });

    expect(result.folderName).toBe('Farm Sync');
    expect(result.peerFilesRead).toBe(1);
    expect(result.incomingOps.map((op) => op.op_id)).toEqual(['peer-1-7']);
    expect(result.encryptedPeersSkipped).toBe(0);
    expect(result.wroteEncrypted).toBe(false);
    expect(ownReads).not.toHaveBeenCalled();
    expect(corruptReads).toHaveBeenCalledTimes(1);

    const ownDelta = JSON.parse(writes['delta_dev-local.json']) as {
      format: string;
      operations: SyncOperation[];
    };
    expect(ownDelta.format).toBe('pedigree-delta-v1');
    expect(ownDelta.operations.map((op) => op.op_id)).toEqual(['dev-local-3']);
    expect(writes['pedigree_master_backup.json']).toBe('{"animals":[]}');
    expect(await loadSyncCheckpointFromIdb('directory_sync')).toBeNull();
  });

  it('stops scanning after the peer-file batch limit', async () => {
    const writes: Record<string, string> = {};
    const entries: Array<[string, SyncFileHandleLike]> = [];
    for (let i = 0; i < 51; i++) {
      entries.push([
        `delta_peer-${i}.json`,
        fileEntry(`delta_peer-${i}.json`, () => deltaText(`peer-${i}`, [operation(`peer-${i}`, 1)])),
      ]);
    }

    const result = await syncWithPickedDirectory({
      deviceId: 'dev-local',
      localOperations: [],
      masterBackupJson: '{}',
      dirHandleOverride: syncFolder(entries, writes),
    });

    expect(result.peerFilesRead).toBe(50);
    expect(result.incomingOps).toHaveLength(50);
  });

  it('skips encrypted peers without a passphrase and decrypts them when it matches', async () => {
    const writes: Record<string, string> = {};
    const encrypted = JSON.stringify(
      await encryptTextWithPassphrase(deltaText('peer-secret', [operation('peer-secret', 4)]), 'correct horse', {
        payloadKind: 'delta_log',
        originalFileName: 'delta_peer-secret.json',
      })
    );
    const dir = syncFolder(
      [['delta_peer-secret.json', fileEntry('delta_peer-secret.json', () => encrypted)]],
      writes
    );

    const locked = await syncWithPickedDirectory({
      deviceId: 'dev-local',
      localOperations: [],
      masterBackupJson: '{}',
      dirHandleOverride: dir,
    });
    expect(locked.encryptedPeersSkipped).toBe(1);
    expect(locked.incomingOps).toHaveLength(0);

    const unlocked = await syncWithPickedDirectory({
      deviceId: 'dev-local',
      localOperations: [],
      masterBackupJson: '{"ok":true}',
      passphrase: 'correct horse',
      dirHandleOverride: dir,
    });
    expect(unlocked.encryptedPeersSkipped).toBe(0);
    expect(unlocked.incomingOps.map((op) => op.op_id)).toEqual(['peer-secret-4']);
    expect(unlocked.wroteEncrypted).toBe(true);
    expect(writes['delta_dev-local.json']).not.toContain('"operations"');
    expect(writes['pedigree_master_backup.json']).not.toContain('"ok":true');
  });

  it('refuses to pick a folder when the browser has no directory picker', async () => {
    await expect(
      syncWithPickedDirectory({ deviceId: 'dev-local', localOperations: [], masterBackupJson: '{}' })
    ).rejects.toThrow('This browser cannot open a shared folder directly');

    await expect(configureBackupSyncFolder()).rejects.toThrow(
      'Persisted folder sync is not supported in this browser'
    );
  });

  it('configures, reauthorizes and disconnects a persisted folder', async () => {
    const plainHandle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Farm Sync' };
    vi.stubGlobal('showDirectoryPicker', async () => plainHandle);

    const configured = await configureBackupSyncFolder();
    expect(configured).toMatchObject({
      supported: true,
      configured: true,
      folderName: 'Farm Sync',
      permissionState: 'granted',
    });
    expect((await loadNamedDirectoryHandleFromIdb('backup_sync_folder'))?.folderName).toBe('Farm Sync');

    const requestPermission = vi.fn(async () => 'granted' as const);
    setBackupSyncHandleForTest({ kind: 'directory', name: 'Farm Sync', requestPermission });
    const reauthorized = await reauthorizeBackupSyncFolder();
    expect(requestPermission).toHaveBeenCalledWith({ mode: 'readwrite' });
    expect(reauthorized.permissionState).toBe('granted');

    // The test handle override lives outside storage, so drop it before checking what disconnect left behind.
    setBackupSyncHandleForTest(null);
    const disconnected = await disconnectBackupSyncFolder();
    expect(disconnected).toMatchObject({ supported: true, configured: false, folderName: null });
    expect(await loadNamedDirectoryHandleFromIdb('backup_sync_folder')).toBeNull();
  });

  it('aborts configuration when folder permission is not granted', async () => {
    vi.stubGlobal('showDirectoryPicker', async () => ({
      kind: 'directory' as const,
      name: 'Farm Sync',
      requestPermission: async () => 'prompt' as const,
    }));

    await expect(configureBackupSyncFolder()).rejects.toThrow(
      'Read/write folder permission was not granted.'
    );
    expect((await getPersistedBackupSyncStatus()).configured).toBe(false);
  });

  it('reports unsupported and not-configured status honestly', async () => {
    setBackupSyncHandleForTest(null);
    const unsupported = await getPersistedBackupSyncStatus();
    expect(unsupported).toMatchObject({ supported: false, configured: false, permissionState: 'unsupported' });

    vi.stubGlobal('showDirectoryPicker', async () => ({ kind: 'directory', name: 'Farm Sync' }));
    const unconfigured = await getPersistedBackupSyncStatus();
    expect(unconfigured).toMatchObject({ supported: true, configured: false, permissionState: 'prompt' });
  });

  it('pushes a payload into the archive folder and records the push', async () => {
    const writes: Record<string, string> = {};
    const archiveNames: string[] = [];
    vi.stubGlobal('showDirectoryPicker', async () => ({ kind: 'directory', name: 'Farm Sync' }));
    await configureBackupSyncFolder();

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      async getDirectoryHandle(name, opts) {
        archiveNames.push(`${name}:${String(opts?.create)}`);
        return {
          kind: 'directory',
          name,
          async getFileHandle(fileName) {
            return writableCapture(writes, fileName);
          },
        };
      },
      async getFileHandle(fileName) {
        return writableCapture(writes, fileName);
      },
    });

    const pushed = await pushBackupPayloadToSyncFolder('vault-2026.zip', 'archive-bytes');
    expect(pushed).toEqual({ ok: true });
    expect(archiveNames).toEqual(['pedigree-vault-archive:true']);
    expect(writes['vault-2026.zip']).toBe('archive-bytes');

    const status = await getPersistedBackupSyncStatus();
    expect(status.lastPushFileName).toBe('vault-2026.zip');
    expect(status.lastPushError).toBeNull();
    expect(status.lastPushAtIso).toBeTruthy();
  });

  it('writes through a flat folder handle and reports write failures', async () => {
    const writes: Record<string, string> = {};
    vi.stubGlobal('showDirectoryPicker', async () => ({ kind: 'directory', name: 'Farm Sync' }));
    await configureBackupSyncFolder();

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      async getFileHandle(fileName) {
        return writableCapture(writes, fileName);
      },
    });
    await expect(pushBackupPayloadToSyncFolder('flat.json', '{}')).resolves.toEqual({ ok: true });
    expect(writes['flat.json']).toBe('{}');

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      async getDirectoryHandle(name) {
        return { kind: 'directory', name, async getFileHandle() { return {}; } };
      },
    });
    const failed = await pushBackupPayloadToSyncFolder('broken.json', '{}');
    expect(failed).toMatchObject({ ok: false, skippedReason: 'write_failed' });
    expect(failed.error).toBe(
      'This browser cannot write the backup copy to the sync folder. Reconnect the folder, or download a backup instead.'
    );
    expect((await getPersistedBackupSyncStatus()).lastPushError).toBe(failed.error);
  });

  it('skips a push when unsupported, unconfigured or unauthorized', async () => {
    setBackupSyncHandleForTest(null);
    vi.unstubAllGlobals();
    await expect(pushBackupPayloadToSyncFolder('a.json', '{}')).resolves.toEqual({
      ok: false,
      skippedReason: 'unsupported',
    });

    vi.stubGlobal('showDirectoryPicker', async () => ({ kind: 'directory', name: 'Farm Sync' }));
    await expect(pushBackupPayloadToSyncFolder('a.json', '{}')).resolves.toEqual({
      ok: false,
      skippedReason: 'not_configured',
    });

    await configureBackupSyncFolder();
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      queryPermission: async () => 'prompt' as const,
    });
    await expect(pushBackupPayloadToSyncFolder('a.json', '{}')).resolves.toEqual({
      ok: false,
      skippedReason: 'permission_required',
    });
    expect((await getPersistedBackupSyncStatus()).lastPushError).toContain('re-authorization');
  });

  it('resumes a persisted folder sync only while permission is granted', async () => {
    const writes: Record<string, string> = {};
    setBackupSyncHandleForTest(null);
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-local',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toEqual({ resumed: false, reason: 'no_handle' });

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      queryPermission: async () => 'prompt' as const,
    });
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-local',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toEqual({ resumed: false, reason: 'permission_required', folderName: 'Farm Sync' });

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm Sync',
      queryPermission: async () => 'granted' as const,
      async getFileHandle(name) {
        return writableCapture(writes, name);
      },
    });
    const resumed = await resumePersistedDirectorySyncIfGranted({
      deviceId: 'dev-local',
      localOperations: [operation('dev-local', 9)],
      masterBackupJson: '{"resumed":true}',
    });
    expect(resumed).toMatchObject({ resumed: true, folderName: 'Farm Sync', peerFilesRead: 0 });
    expect(writes['pedigree_master_backup.json']).toBe('{"resumed":true}');
  });

  it('round-trips named directory handles', async () => {
    const handle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Phase A Export' };
    await saveNamedDirectoryHandleToIdb('phase_a_export', handle, 'Phase A Export');

    const loaded = await loadNamedDirectoryHandleFromIdb('phase_a_export');
    expect(loaded?.folderName).toBe('Phase A Export');
    expect(loaded?.handle.name).toBe('Phase A Export');

    await deleteNamedDirectoryHandleFromIdb('phase_a_export');
    expect(await loadNamedDirectoryHandleFromIdb('phase_a_export')).toBeNull();
  });

  it('queues peer operations it already read when a sync pauses in the background', async () => {
    const writes: Record<string, string> = {};
    let hidden = false;
    const dir = syncFolder(
      [
        [
          'delta_peer-2.json',
          fileEntry('delta_peer-2.json', () => deltaText('peer-2', [operation('peer-2', 5)]), () => {
            hidden = true;
          }),
        ],
      ],
      writes
    );

    await expect(
      syncWithPickedDirectory({
        deviceId: 'dev-local',
        localOperations: [],
        masterBackupJson: '{}',
        dirHandleOverride: dir,
        visibilityDoc: { get visibilityState() { return hidden ? 'hidden' : 'visible'; } },
      })
    ).rejects.toThrow('Folder Sync');

    const queued = await loadAllSyncOperationsFromIdb();
    expect(queued.map((op) => op.op_id)).toEqual(['peer-2-5']);
    const checkpoint = await loadSyncCheckpointFromIdb('directory_sync');
    expect(checkpoint).toMatchObject({ taskId: 'directory_sync', peerFilesRead: 1, incomingOpsQueued: 1 });
    expect(writes['delta_dev-local.json']).toBeUndefined();
    expect(await appendSyncOperationsToIdb([], { maxOperations: 1 })).toEqual([]);
  });
});
