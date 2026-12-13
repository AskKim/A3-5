/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the sync folder says when the local database is missing, blocked, slow or
 * answers twice — the write still commits once, an open that never answers gives up after seven
 * seconds, and a saved folder that cannot be read is reported once so the keeper knows to reconnect
 * it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S6b of `workorder-coverage-repo-sweep-3`, the split of S6. S6 covered the promises made when the
 * browser keeps nothing; this file covers the arms that need a harness:
 * (1) `openSyncIdb` — the database gone between the guard and the open, an open that never answers,
 *     an upgrade that throws, an upgrade blocked by another tab, and a request that answers twice
 *     (a late `onsuccess`, and an error after the promise already settled);
 * (2) the outbox append over a stored row with no `device_id`, a counter collision with blocked
 *     localStorage, and a `getAll` that fails;
 * (3) the checkpoint and named-handle writers with no database at all;
 * (4) `readLocalSyncMeta` over a meta record that is not text and one that is not a folder name, and
 *     the exported-counter map when it is unreadable or not an object;
 * (5) the saved-handle read that fails on both of its arms — the request error and the transaction
 *     abort — and the second report being suppressed;
 * (6) the picker path, the re-authorize path that falls back to it, and the three folder-write
 *     refusals plus the peer file over the size limit.
 *
 * Fixture notes. The open arms need a request the test fires by hand, so `handMadeFactory` returns an
 * `IDBFactory` whose `open` hands back a request the test controls; `handMadeDatabase` does the same
 * for a database and its transaction, completing the transaction on the next microtask so
 * `runTrackedTx` sees a real commit. Where a real store is the point (a stored row, a saved handle)
 * the test uses `fake-indexeddb`'s `IDBFactory`. The one arm that needs the database to vanish
 * between two reads uses a counting `indexedDB` getter: that is the only way to reach the guard,
 * because every public caller checks the database before it calls `withSyncIdb`.
 *
 * Two arms stay dark and are named here rather than forced: the `closed` guard in `withSyncIdb`'s
 * `safeClose` (one caller, one `finally`, so it cannot run twice) and the no-handle answer in
 * `queryHandleReadWritePermission` (both callers check the handle first). No guard is deleted.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { BackgroundPausedError } from '../backgroundFreezeCoordinator';
import { scopeStorageKey } from '../storageNamespace';
import type { SyncOperation } from '../../domain/syncOutbox';
import type {
  SyncCheckpointRecord,
  SyncDirectoryHandleLike,
  SyncFileHandleLike,
} from '../localSyncFolderHandles';
import {
  buildDeltaFilePayload,
  clearSyncCheckpointFromIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  getPersistedBackupSyncStatus,
  loadNamedDirectoryHandleFromIdb,
  pushBackupPayloadToSyncFolder,
  queueSyncOperations,
  reauthorizeBackupSyncFolder,
  saveNamedDirectoryHandleToIdb,
  saveSyncCheckpointToIdb,
  setBackupSyncHandleForTest,
  syncWithPickedDirectory,
} from '../localSyncFolderHandles';

const logDiagnosticEvent = vi.hoisted(() => vi.fn());

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent,
  emitAsyncErrorToast: vi.fn(),
}));

const META_KEY = scopeStorageKey('pedigree.backupSyncMeta.v1');
const COUNTERS_KEY = scopeStorageKey('pedigree.syncExportedCounters.v1');
const DEVICE_KEY = scopeStorageKey('pedigree_device_id_v1');
const LOGICAL_COUNTER_KEY = scopeStorageKey('pedigree_logical_counter_v1');
const IDB_NAME = scopeStorageKey('pedigree_sync_v1');
const DELTA_PEER_NAME = 'delta_dev-peer.json';

function memoryStorage(options?: { throwOnGet?: (key: string) => boolean }): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => {
      if (options?.throwOnGet?.(key)) throw new Error('storage blocked');
      return map.has(key) ? (map.get(key) as string) : null;
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  };
}

function operation(deviceId: string, counter = 1): SyncOperation {
  return {
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: '2026-12-13T00:00:00.000Z',
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

function checkpoint(): SyncCheckpointRecord {
  return {
    taskId: 'directory_sync',
    folderName: 'Farm Sync',
    phase: 'writing_delta',
    peerFilesRead: 0,
    incomingOpsQueued: 0,
    updatedAtIso: '2026-12-13T00:00:00.000Z',
  };
}

interface HandMadeRequest {
  result?: unknown;
  error?: unknown;
  onupgradeneeded?: () => void;
  onblocked?: (event: Event) => void;
  onsuccess?: (event: Event) => void;
  onerror?: () => void;
}

function handMadeFactory(open: () => HandMadeRequest): IDBFactory {
  return { open } as unknown as IDBFactory;
}

/** A database whose one transaction commits on the next microtask, and whose stores record writes. */
function handMadeDatabase(options?: {
  getAll?: (request: { result: unknown[]; onerror?: () => void }) => void;
  get?: (request: { result?: unknown; error?: unknown; onerror?: () => void }) => void;
  abortAfter?: () => boolean;
}): { db: IDBDatabase; puts: unknown[]; deletes: unknown[]; close: () => void } {
  const puts: unknown[] = [];
  const deletes: unknown[] = [];
  const close = vi.fn();
  const db = {
    objectStoreNames: { contains: () => true },
    close,
    transaction: () => {
      const store = {
        put: (value: unknown) => {
          puts.push(value);
        },
        delete: (key: unknown) => {
          deletes.push(key);
        },
        get: () => {
          const request: { result?: unknown; error?: unknown; onsuccess?: () => void; onerror?: () => void } = {
            result: undefined,
            error: null,
          };
          queueMicrotask(() => options?.get?.(request));
          return request;
        },
        getAll: () => {
          const request: { result: unknown[]; error: unknown; onsuccess?: () => void; onerror?: () => void } = {
            result: [],
            error: null,
          };
          queueMicrotask(() => options?.getAll?.(request));
          return request;
        },
      };
      const tx: {
        error: unknown;
        objectStore: () => unknown;
        oncomplete?: () => void;
        onerror?: () => void;
        onabort?: () => void;
      } = { error: null, objectStore: () => store };
      queueMicrotask(() => {
        if (options?.abortAfter?.()) {
          // A request error fires first, then the transaction aborts: the order a real request
          // takes when the store fails under it, and the order that proves the report is made once.
          queueMicrotask(() => {
            tx.error = new Error('transaction aborted by the browser');
            tx.onabort?.();
          });
          return;
        }
        tx.oncomplete?.();
      });
      return tx;
    },
  };
  return { db: db as unknown as IDBDatabase, puts, deletes, close };
}

/** A stream stand-in that keeps what was written. */
function writableFile(): { handle: { createWritable: () => Promise<unknown> }; writes: string[] } {
  const writes: string[] = [];
  return {
    writes,
    handle: {
      createWritable: async () => ({
        write: async (data: string | Uint8Array | Blob | ArrayBuffer) => {
          writes.push(String(data));
        },
        flush: () => undefined,
        close: () => undefined,
      }),
    },
  };
}

beforeEach(() => {
  logDiagnosticEvent.mockReset();
  setBackupSyncHandleForTest(null);
});

afterEach(() => {
  setBackupSyncHandleForTest(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the device name and the export ledger when localStorage is hostile', () => {
  it('names the device for this visit only when the stored name cannot be read', () => {
    vi.stubGlobal('localStorage', memoryStorage({ throwOnGet: (key) => key === DEVICE_KEY }));

    expect(getOrCreateLocalDeviceId()).toMatch(/^dev-[0-9a-z]{1,8}$/i);
  });

  it('treats a ledger that is not an object, and one that cannot be parsed, as no exports yet', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);

    storage.setItem(COUNTERS_KEY, '[]');
    expect(getExportedSyncCounter('dev-a')).toBe(0);

    storage.setItem(COUNTERS_KEY, '{not json');
    expect(getExportedSyncCounter('dev-a')).toBe(0);
  });

  it('writes no export mark for an operation whose counter is not a real number', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);

    const payload = buildDeltaFilePayload('dev-a', [
      { ...operation('dev-a', 4), logical_counter: Number.NaN },
    ]);

    expect(payload.operations).toHaveLength(1);
    expect(storage.getItem(COUNTERS_KEY)).toBeNull();
    expect(getExportedSyncCounter('dev-a')).toBe(0);
  });
});

describe('the sync folder notes when the stored note is not a folder name', () => {
  it('reports no folder when the note names a folder that is not text', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    (globalThis.localStorage as Storage).setItem(META_KEY, JSON.stringify({ folderName: 42 }));

    const status = await getPersistedBackupSyncStatus();

    expect(status.configured).toBe(false);
    expect(status.folderName).toBeNull();
  });

  it('reports no folder when the note cannot be read at all', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    (globalThis.localStorage as Storage).setItem(META_KEY, 'not json at all');

    const status = await getPersistedBackupSyncStatus();

    expect(status.configured).toBe(false);
    expect(status.folderName).toBeNull();
  });
});

describe('a sync database that will not open', () => {
  it('refuses the write when the database is gone between the check and the open', async () => {
    let reads = 0;
    const factory = handMadeFactory(() => {
      throw new Error('the open must not be reached');
    });
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      get: () => {
        reads += 1;
        return reads <= 1 ? factory : undefined;
      },
    });
    try {
      const result = await queueSyncOperations([operation('dev-a')]);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toBe('Sync IndexedDB is unavailable in this browser context.');
      }
    } finally {
      Reflect.deleteProperty(globalThis, 'indexedDB');
    }
  });

  it('gives up on an open that never answers, after the seven-second ceiling', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => ({
        onupgradeneeded: () => undefined,
        onblocked: () => undefined,
        onsuccess: () => undefined,
        onerror: () => undefined,
      }))
    );

    const pending = saveSyncCheckpointToIdb(checkpoint());
    await vi.advanceTimersByTimeAsync(7000);
    await pending;

    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: expect.stringContaining('timed out after 7000ms'),
      })
    );
  });

  it('notes an upgrade blocked by another tab and then commits the write once', async () => {
    const { db, puts } = handMadeDatabase();
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => {
          request.onblocked?.(new Event('blocked'));
          request.onsuccess?.(new Event('success'));
        });
        return request;
      })
    );

    await saveSyncCheckpointToIdb(checkpoint());

    expect(puts).toHaveLength(1);
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('blocked by another tab') })
    );
  });

  it('ignores a second success answer and closes the late database it carries', async () => {
    const { db, puts, close } = handMadeDatabase();
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => {
          request.onsuccess?.(new Event('success'));
          request.onsuccess?.(new Event('success'));
        });
        return request;
      })
    );

    await saveSyncCheckpointToIdb(checkpoint());

    expect(puts).toHaveLength(1);
    // Once from the late answer, once from the normal close after the transaction.
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('ignores an error and a timeout that arrive after the open already answered', async () => {
    vi.useFakeTimers();
    const { db, puts } = handMadeDatabase();
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => {
          request.onsuccess?.(new Event('success'));
          request.error = new Error('too late');
          request.onerror?.();
        });
        return request;
      })
    );

    const pending = saveSyncCheckpointToIdb(checkpoint());
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(7000);
    await pending;

    expect(puts).toHaveLength(1);
    expect(logDiagnosticEvent).not.toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('timed out') })
    );
  });

  it('refuses the write when the database answers with a version error', async () => {
    const request: HandMadeRequest = { result: undefined, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => {
          request.error = Object.assign(new Error('version moved on'), { name: 'VersionError' });
          request.onerror?.();
        });
        return request;
      })
    );

    const result = await queueSyncOperations([operation('dev-a')]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect((result.error as { name?: string }).name).toBe('VersionError');
  });

  it('refuses the write when the schema upgrade itself throws', async () => {
    const request: HandMadeRequest = {
      result: {
        objectStoreNames: { contains: () => false },
        createObjectStore: () => {
          throw new Error('read-only store');
        },
      },
      error: null,
    };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onupgradeneeded?.());
        return request;
      })
    );

    const result = await queueSyncOperations([operation('dev-a')]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe('read-only store');
  });
});

describe('the outbox append over rows it cannot trust', () => {
  async function seedOutbox(rows: unknown[]): Promise<void> {
    const factory = globalThis.indexedDB;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(IDB_NAME, 3);
      request.onupgradeneeded = () => {
        const opened = request.result;
        for (const name of ['sync_outbox', 'sync_conflicts', 'sync_handles', 'sync_checkpoints']) {
          if (!opened.objectStoreNames.contains(name)) {
            opened.createObjectStore(name, { keyPath: name === 'sync_outbox' ? 'op_id' : name === 'sync_conflicts' ? 'conflict_id' : name === 'sync_handles' ? 'key' : 'taskId' });
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('sync_outbox', 'readwrite');
      for (const row of rows) tx.objectStore('sync_outbox').put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }

  it('skips a stored row with no device and numbers a colliding operation past it', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal(
      'localStorage',
      memoryStorage({ throwOnGet: (key) => key === LOGICAL_COUNTER_KEY })
    );
    await queueSyncOperations([operation('dev-a', 1)]);
    await seedOutbox([{ op_id: 'broken-row', entity_type: 'animal' }]);

    const result = await queueSyncOperations([operation('dev-a', 1)]);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.writtenOps[0].logical_counter).toBe(2);
  });

  it('writes every operation as it arrived when the outbox cannot be read first', async () => {
    const { db, puts } = handMadeDatabase({
      getAll: (request) => request.onerror?.(),
    });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    const ops = [operation('dev-a', 1), operation('dev-a', 2)];
    const result = await queueSyncOperations(ops);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.writtenOps.map((op) => op.op_id)).toEqual(['dev-a-1', 'dev-a-2']);
    expect(puts).toHaveLength(2);
  });
});

describe('checkpoints and named handles with and without a database', () => {
  it('answers quietly for a checkpoint when there is no database', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(saveSyncCheckpointToIdb(checkpoint())).resolves.toBeUndefined();
    await expect(clearSyncCheckpointFromIdb('directory_sync')).resolves.toBeUndefined();
  });

  it('answers quietly for a named handle when there is no database', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(
      saveNamedDirectoryHandleToIdb('key', { name: 'Farm Folder' }, 'Farm Folder')
    ).resolves.toBeUndefined();
    await expect(deleteNamedDirectoryHandleFromIdb('key')).resolves.toBeUndefined();
  });

  it('clears one checkpoint through its own transaction', async () => {
    const { db, deletes } = handMadeDatabase();
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    await clearSyncCheckpointFromIdb('directory_sync');

    expect(deletes).toEqual(['directory_sync']);
  });

  it('treats an aborted checkpoint clear as done, so a sync still finishes', async () => {
    const { db } = handMadeDatabase({ abortAfter: () => true });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    await expect(clearSyncCheckpointFromIdb('directory_sync')).resolves.toBeUndefined();
  });

  it('treats an aborted handle delete, and an aborted disconnect, as done', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const { db } = handMadeDatabase({ abortAfter: () => true });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    await expect(deleteNamedDirectoryHandleFromIdb('backup-sync')).resolves.toBeUndefined();
    await expect(disconnectBackupSyncFolder()).resolves.toBeTruthy();
  });

  it('saves, reads back and deletes a named handle in a real store', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    const handle: SyncDirectoryHandleLike = { name: 'Farm Folder' };

    await saveNamedDirectoryHandleToIdb('backup-sync', handle, 'Farm Folder');
    const record = await loadNamedDirectoryHandleFromIdb('backup-sync');
    expect(record?.folderName).toBe('Farm Folder');
    expect(record?.handle.name).toBe('Farm Folder');

    await deleteNamedDirectoryHandleFromIdb('backup-sync');
    await expect(loadNamedDirectoryHandleFromIdb('backup-sync')).resolves.toBeNull();
  });
});

describe('a saved folder handle that cannot be read', () => {
  function databaseWithFailingGet(options: { requestError: boolean; abort: boolean }) {
    return handMadeDatabase({
      get: (request) => {
        if (options.requestError) request.onerror?.();
      },
      abortAfter: () => options.abort,
    });
  }

  it('reports one failure, not two, when the request errors and the transaction aborts', async () => {
    const { db } = databaseWithFailingGet({ requestError: true, abort: true });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    await expect(loadNamedDirectoryHandleFromIdb('backup-sync')).resolves.toBeNull();
    expect(logDiagnosticEvent).toHaveBeenCalledTimes(1);
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('could not be read') })
    );
  });

  it('names an aborted read as an abort the keeper must act on', async () => {
    const { db } = databaseWithFailingGet({ requestError: false, abort: true });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    await expect(loadNamedDirectoryHandleFromIdb('backup-sync')).resolves.toBeNull();
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('read aborted') })
    );
  });

  it('reports no folder when the stored handle read fails, and when the store will not open', async () => {    const { db } = databaseWithFailingGet({ requestError: false, abort: true });
    const aborted: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'window',
      { showDirectoryPicker: async () => ({ name: 'Farm Sync' }) }
    );
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => aborted.onsuccess?.(new Event('success')));
        return aborted;
      })
    );
    const abortedStatus = await getPersistedBackupSyncStatus();
    expect(abortedStatus.configured).toBe(false);
    expect(abortedStatus.permissionState).toBe('prompt');

    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        throw new Error('the database refused to open');
      })
    );
    const unopenableStatus = await getPersistedBackupSyncStatus();
    expect(unopenableStatus.configured).toBe(false);
  });

  it('reports no folder when the stored handle request itself fails', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('window', { showDirectoryPicker: async () => ({ name: 'Farm Sync' }) });
    const { db } = databaseWithFailingGet({ requestError: true, abort: false });
    const request: HandMadeRequest = { result: db, error: null };
    vi.stubGlobal(
      'indexedDB',
      handMadeFactory(() => {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      })
    );

    const status = await getPersistedBackupSyncStatus();

    expect(status.configured).toBe(false);
    expect(status.permissionState).toBe('prompt');
  });
});

describe('the folder picker, its re-authorization and its refusals', () => {
  it('notes a picked folder, and says it is not configured when the handle cannot be kept', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('window', {
      showDirectoryPicker: async () => ({ name: 'Farm Sync Folder' }),
    });

    const status = await configureBackupSyncFolder();

    // The note is written, but a folder that cannot be remembered is not a configured sync: the
    // keeper must pick it again next time, and the status says so rather than pretending.
    expect(storage.getItem(META_KEY)).toContain('Farm Sync Folder');
    expect(status.configured).toBe(false);
    expect(status.folderName).toBeNull();
  });

  it('falls back to the picker when there is no saved folder to re-authorize', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('window', {
      showDirectoryPicker: async () => ({ name: 'Picked Again' }),
    });

    const status = await reauthorizeBackupSyncFolder();

    expect((globalThis.localStorage as Storage).getItem(META_KEY)).toContain('Picked Again');
    expect(status.configured).toBe(false);
  });

  it('refuses a picked folder whose read/write permission is not granted', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('window', {
      showDirectoryPicker: async () => ({
        name: 'Farm Sync Folder',
        requestPermission: async () => 'denied' as const,
      }),
    });

    await expect(configureBackupSyncFolder()).rejects.toThrow(
      'Read/write folder permission was not granted.'
    );
  });

  it('asks for a folder through the picker when the sync is started without one', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    const delta = writableFile();
    const master = writableFile();
    const handle: SyncDirectoryHandleLike = {
      name: 'Picked For Sync',
      getFileHandle: async (name: string) =>
        (name.startsWith('delta_') ? delta.handle : master.handle) as unknown as {
          createWritable?: () => Promise<never>;
        },
    };
    vi.stubGlobal('window', { showDirectoryPicker: async () => handle });

    const result = await syncWithPickedDirectory({
      deviceId: 'dev-a',
      localOperations: [operation('dev-a', 1)],
      masterBackupJson: '{"animals":[]}',
    });

    expect(result.folderName).toBe('Picked For Sync');
    expect(delta.writes).toHaveLength(1);
    expect(master.writes).toEqual(['{"animals":[]}']);
  });

  it('reports a folder permission that now needs the keeper, and writes no file', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const writes: string[] = [];
    setBackupSyncHandleForTest({
      name: 'Farm Sync',
      queryPermission: async () => {
        throw new Error('permission query refused');
      },
      getFileHandle: async () => ({
        createWritable: async () => ({
          write: async (data: string | Uint8Array | Blob | ArrayBuffer) => {
            writes.push(String(data));
          },
          flush: () => undefined,
          close: () => undefined,
        }),
      }),
    });

    const outcome = await pushBackupPayloadToSyncFolder('backup-1.json', '{}');

    expect(outcome).toEqual({ ok: false, skippedReason: 'permission_required' });
    expect(writes).toEqual([]);
    expect((globalThis.localStorage as Storage).getItem(META_KEY)).toBeNull();
  });

  it('refuses a folder that cannot create files, and names the reason', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    (globalThis.localStorage as Storage).setItem(
      META_KEY,
      JSON.stringify({ folderName: 'Farm Sync', configuredAtIso: '2026-12-13T00:00:00.000Z' })
    );
    setBackupSyncHandleForTest({ name: 'Farm Sync', queryPermission: async () => 'granted' });

    const outcome = await pushBackupPayloadToSyncFolder('backup-1.json', '{}');

    expect(outcome.ok).toBe(false);
    expect(outcome.skippedReason).toBe('write_failed');
    expect(outcome.error).toBe('Vault sync directory handle does not support creating files.');
    expect((globalThis.localStorage as Storage).getItem(META_KEY)).toContain(
      'does not support creating files'
    );
  });
});

describe('the directory sync write path', () => {
  it('skips a peer delta file over the size limit and still writes its own', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    const delta = writableFile();
    const master = writableFile();
    const handle: SyncDirectoryHandleLike = {
      name: 'Farm Sync',
      entries: async function* () {
        const entry: [string, SyncFileHandleLike & { getFile: () => Promise<Blob> }] = [
          DELTA_PEER_NAME,
          {
            kind: 'file',
            name: DELTA_PEER_NAME,
            // Only the size is read on this arm: the refusal happens before any byte is loaded.
            getFile: async () => ({ name: DELTA_PEER_NAME, size: 60 * 1024 * 1024 }) as unknown as Blob,
          },
        ];
        yield entry;
      },
      getFileHandle: async (name: string) =>
        (name.startsWith('delta_') ? delta.handle : master.handle) as unknown as {
          createWritable?: () => Promise<never>;
        },
    };

    const result = await syncWithPickedDirectory({
      dirHandleOverride: handle,
      deviceId: 'dev-a',
      localOperations: [operation('dev-a', 1)],
      masterBackupJson: '{"animals":[]}',
    });

    expect(result.peerFilesRead).toBe(0);
    expect(result.incomingOps).toEqual([]);
    expect(delta.writes).toHaveLength(1);
  });

  it('refuses a folder whose delta file cannot be written', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    const handle: SyncDirectoryHandleLike = {
      name: 'Farm Sync',
      getFileHandle: async () => ({}),
    };

    await expect(
      syncWithPickedDirectory({
        dirHandleOverride: handle,
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).rejects.toThrow('Selected sync folder delta handle does not support createWritable().');
  });

  it('refuses a folder whose master copy cannot be written', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    const delta = writableFile();
    const handle: SyncDirectoryHandleLike = {
      name: 'Farm Sync',
      getFileHandle: async (name: string) =>
        (name.startsWith('delta_') ? delta.handle : {}) as unknown as {
          createWritable?: () => Promise<never>;
        },
    };

    await expect(
      syncWithPickedDirectory({
        dirHandleOverride: handle,
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).rejects.toThrow('Selected sync folder master handle does not support createWritable().');
  });

  it('pauses for the background, at the master write, when the tab hides mid-sync', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    vi.stubGlobal('indexedDB', undefined);
    const delta = writableFile();
    const master = writableFile();
    const handle: SyncDirectoryHandleLike = {
      name: 'Farm Sync',
      getFileHandle: async (name: string) =>
        (name.startsWith('delta_') ? delta.handle : master.handle) as unknown as {
          createWritable?: () => Promise<never>;
        },
    };
    let reads = 0;
    const visibilityDoc = {
      get visibilityState() {
        reads += 1;
        return reads <= 1 ? 'visible' : 'hidden';
      },
    };

    await expect(
      syncWithPickedDirectory({
        dirHandleOverride: handle,
        deviceId: 'dev-a',
        localOperations: [operation('dev-a', 1)],
        masterBackupJson: '{"animals":[]}',
        visibilityDoc,
      })
    ).rejects.toBeInstanceOf(BackgroundPausedError);
    expect(delta.writes).toHaveLength(1);
    expect(master.writes).toEqual([]);
  });
});
