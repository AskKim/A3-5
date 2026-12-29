/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database is the only copy of a breeder's herd, and the app has
 * to survive the ways that copy can go wrong: the SQLite file missing, the file corrupted, another
 * tab having written a newer herd, or the browser having wiped the site's storage entirely. This
 * suite boots the real adapter on a fake IndexedDB store and checks each of those recoveries, plus
 * the two reset buttons, so a silent empty herd cannot pass for a working app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` initialize/recovery routing, the JSON fallback mirror, the cross-tab stale
 * reload, `resetConnection` and `rebuildCleanDatabase`, against real sql.js in memory. The
 * collection writers and the raw export/import path live in `webSqliteAdapterCollections.test.ts`;
 * ephemeral mode lives in `webSqliteAdapterEphemeral.test.ts`.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
} from '../../domain/__tests__/testFixtures';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { markPriorUseSentinelFromSnapshot } from '../opfsStorage';
import { IDB_FALLBACK_SNAPSHOT_KEY, IDB_PRIMARY_KEY } from '../sqliteIdbPersistence';
import * as crashLogger from '../crashLogger';
import * as storageProtection from '../storageProtection';
import * as sqliteIdbPersistence from '../sqliteIdbPersistence';
import { SQLITE_SCHEMA_VERSION } from '../webSqliteSchema';
import { WebSqliteAdapter } from '../webSqliteAdapter';

interface MockRequest<T = unknown> {
  result: T | null;
  error: Error | null;
  onupgradeneeded: (() => void) | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface MockTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: Error | null;
  objectStore: (storeName: string) => {
    get: (key: string) => MockRequest;
    getAll: () => MockRequest<unknown[]>;
    put: (val: unknown, key?: string) => Record<string, never>;
    delete: (key: string) => Record<string, never>;
    clear: () => Record<string, never>;
  };
}

const JUNK_BYTES = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);

function installInMemoryIdb(): Map<string, unknown> {
  const kvStores = new Map<string, Map<string, unknown>>([
    ['sqlite_files', new Map()],
    ['pedigree_rolling_backups', new Map()],
  ]);
  const lsMap = new Map<string, string>();

  const indexedDbMock = {
    open() {
      const req: MockRequest = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        const fakeDb = {
          objectStoreNames: {
            contains: (name: string) => kvStores.has(name),
          },
          close() {},
          transaction() {
            const tx: MockTransaction = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore(storeName: string) {
                let map = kvStores.get(storeName);
                if (!map) {
                  map = new Map();
                  kvStores.set(storeName, map);
                }
                const finish = () => queueMicrotask(() => tx.oncomplete?.());
                return {
                  get(key: string) {
                    const r: MockRequest = {
                      result: null,
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = map!.get(key) ?? null;
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  getAll() {
                    const r: MockRequest<unknown[]> = {
                      result: [],
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = Array.from(map!.values());
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  put(val: unknown, key?: string) {
                    const cloned =
                      val instanceof Uint8Array ? new Uint8Array(val) : structuredClone(val);
                    map!.set(String(key ?? ''), cloned);
                    finish();
                    return {};
                  },
                  delete(key: string) {
                    map!.delete(key);
                    finish();
                    return {};
                  },
                  clear() {
                    map!.clear();
                    finish();
                    return {};
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = fakeDb;
        req.onsuccess?.();
      });
      return req;
    },
  };

  vi.stubGlobal('indexedDB', indexedDbMock);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => lsMap.get(k) ?? null,
    setItem: (k: string, v: string) => lsMap.set(k, String(v)),
    removeItem: (k: string) => lsMap.delete(k),
    clear: () => lsMap.clear(),
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });

  return kvStores.get('sqlite_files')!;
}

function sqliteHeader(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes.slice(0, 5));
}

async function bootEmpty(kv: Map<string, unknown>, tabId: string): Promise<WebSqliteAdapter> {
  const adapter = new WebSqliteAdapter(tabId);
  // A fresh boot no longer seeds sample data; a test that needs records writes them itself.
  await adapter.initialize({ allowSeedFresh: true });
  return adapter;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('WebSqliteAdapter startup recovery', () => {
  it('rebuilds a real SQLite file from the JSON mirror when the primary blob is gone', async () => {
    const kv = installInMemoryIdb();
    kv.set(
      IDB_FALLBACK_SNAPSHOT_KEY,
      structuredClone({
        ...makeEmptySnapshot(),
        animals: [makeAnimal('mirror-1', { name: 'Mirror Survivor' })],
      })
    );

    const adapter = new WebSqliteAdapter('recovery-tab-1');
    const restored = await adapter.initialize();

    expect(restored.animals.map((a) => a.id)).toEqual(['mirror-1']);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
    expect(adapter.engineName).toContain('SQLite');
    expect(sqliteHeader(kv.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
  });

  it('recovers a corrupted primary file from the mirror and explains it to the owner', async () => {
    const kv = installInMemoryIdb();
    const first = await bootEmpty(kv, 'recovery-tab-1');
    await first.replaceSnapshot(makeCompactSampleSnapshot());
    const seeded = await first.loadSnapshot();

    kv.set(IDB_PRIMARY_KEY, JUNK_BYTES);

    const second = new WebSqliteAdapter('recovery-tab-2');
    const restored = await second.initialize();

    expect(restored.animals.length).toBe(seeded.animals.length);
    expect(second.getCorruptionRecoveryNotice()).toContain('could not be read');
    expect(second.getWipedRecoveryContext()).toBeNull();
    expect(sqliteHeader(kv.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
  });

  it('keeps a valid-header primary untouched when it cannot be opened, serving the mirror instead', async () => {
    const kv = installInMemoryIdb();
    const first = await bootEmpty(kv, 'recovery-tab-valid-header-1');
    await first.replaceSnapshot(makeCompactSampleSnapshot());
    const seeded = await first.loadSnapshot();
    const intact = kv.get(IDB_PRIMARY_KEY) as Uint8Array;
    // Valid SQLite header, torn tail: migration/read fails, but the file may hold the newest herd.
    const torn = intact.slice(0, Math.floor(intact.byteLength / 2));
    kv.set(IDB_PRIMARY_KEY, torn);
    const second = new WebSqliteAdapter('recovery-tab-valid-header-2');
    const restored = await second.initialize();
    expect(restored.animals.length).toBe(seeded.animals.length);
    expect(second.getCorruptionRecoveryNotice()).toContain('could not be read');
    expect(kv.get(IDB_PRIMARY_KEY)).toEqual(torn);
  });

  it('pauses auto-seed on a corrupt file with no mirror and reports the corruption', async () => {
    const kv = installInMemoryIdb();
    kv.set(IDB_PRIMARY_KEY, JUNK_BYTES);

    const adapter = new WebSqliteAdapter('recovery-tab-3');
    const snapshot = await adapter.initialize();

    const context = adapter.getWipedRecoveryContext();
    expect(context?.reason).toBe('corrupted_sqlite');
    expect(typeof context?.corruptionError).toBe('string');
    expect((context?.corruptionError ?? '').length).toBeGreaterThan(0);
    expect(snapshot.animals).toEqual([]);
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
  });

  it('starts an empty workspace when the owner accepts a fresh start after corruption', async () => {
    const kv = installInMemoryIdb();
    kv.set(IDB_PRIMARY_KEY, JUNK_BYTES);

    const adapter = new WebSqliteAdapter('recovery-tab-4');
    const snapshot = await adapter.initialize({ allowSeedFresh: true });

    // A fresh start is the user's workspace, not the sample herd; loading samples stays explicit.
    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    const mirror = kv.get(IDB_FALLBACK_SNAPSHOT_KEY) as WorkspaceSnapshot | undefined;
    expect(mirror?.animals).toEqual([]);
  });

  it('never auto-seeds an emptied store when prior-use evidence exists', async () => {
    const kv = installInMemoryIdb();
    const first = await bootEmpty(kv, 'recovery-tab-5');
    await first.replaceSnapshot({ ...makeEmptySnapshot(), speciesProfiles: [] });
    kv.delete(IDB_FALLBACK_SNAPSHOT_KEY);
    markPriorUseSentinelFromSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('keeper-1')],
    });

    const second = new WebSqliteAdapter('recovery-tab-6');
    const snapshot = await second.initialize();

    const context = second.getWipedRecoveryContext();
    expect(context?.reason).toBe('sentinel');
    expect(context?.sentinel?.nonTestingCount).toBeGreaterThan(0);
    expect(snapshot.animals).toEqual([]);
  });
});

describe('WebSqliteAdapter cross-tab and reset transitions', () => {
  it('reloads a herd another tab committed after this tab loaded', async () => {
    const kv = installInMemoryIdb();
    const stale = await bootEmpty(kv, 'recovery-tab-7');
    const writer = new WebSqliteAdapter('recovery-tab-8');
    await writer.initialize();
    await writer.saveAnimal(makeAnimal('cross-tab-1', { name: 'Cross Tab Kid' }));

    expect(await stale.syncFromPersistedStorageIfStale()).toBe(true);
    const reloaded = await stale.loadSnapshot();
    expect(reloaded.animals.some((a) => a.id === 'cross-tab-1')).toBe(true);
    expect(stale.getLoadedEpoch()).toBe(2);
    expect(await stale.syncFromPersistedStorageIfStale()).toBe(false);
  });

  it('falls back to the JSON mirror when the newer primary bytes are corrupt', async () => {
    const kv = installInMemoryIdb();
    const stale = await bootEmpty(kv, 'recovery-tab-9');
    const writer = new WebSqliteAdapter('recovery-tab-10');
    await writer.initialize();
    await writer.replaceSnapshot(makeCompactSampleSnapshot());
    const writerSnapshot = await writer.loadSnapshot();
    await writer.saveSettings({ ...writerSnapshot.settings, workspaceName: 'Mirror Only Farm' });

    kv.set(IDB_PRIMARY_KEY, JUNK_BYTES);

    expect(await stale.syncFromPersistedStorageIfStale()).toBe(true);
    expect(stale.engineName).toBe('Local IndexedDB Store');
    const snapshot = await stale.loadSnapshot();
    expect(snapshot.animals.length).toBeGreaterThan(0);
    expect(stale.getLoadedEpoch()).toBe(3);
  });

  it('reconnects to the persisted database and drops the mirror on resetConnection', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'recovery-tab-11');
    await adapter.saveAnimal(makeAnimal('reset-1', { name: 'Reset Survivor' }));
    expect(kv.has(IDB_FALLBACK_SNAPSHOT_KEY)).toBe(true);

    const snapshot = await adapter.resetConnection();

    expect(snapshot.animals.some((a) => a.id === 'reset-1')).toBe(true);
    expect(kv.has(IDB_FALLBACK_SNAPSHOT_KEY)).toBe(false);
    expect(adapter.getLoadedEpoch()).toBeGreaterThan(0);

    const reopened = new WebSqliteAdapter('recovery-tab-12');
    const reloaded = await reopened.initialize();
    expect(reloaded.animals.some((a) => a.id === 'reset-1')).toBe(true);
  });

  it('rebuildCleanDatabase drops the herd and leaves an empty, loadable workspace', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'recovery-tab-13');
    await adapter.saveAnimal(makeAnimal('rebuild-1', { name: 'Doomed Animal' }));

    const clean = await adapter.rebuildCleanDatabase();

    expect(clean.animals.some((a) => a.id === 'rebuild-1')).toBe(false);
    expect(clean.animals).toEqual([]);
    expect(clean.speciesProfiles.length).toBeGreaterThan(0);
    expect(adapter.getWipedRecoveryContext()).toBeNull();

    const reopened = new WebSqliteAdapter('recovery-tab-14');
    const reloaded = await reopened.initialize();
    expect(reloaded.animals.some((a) => a.id === 'rebuild-1')).toBe(false);
    expect(reloaded.animals).toEqual([]);
  });
});

describe('WebSqliteAdapter failure arms that recovery depends on', () => {
  it('reports an unreadable rolling-backup index instead of failing the recovery search', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('dead-arm-rolling');
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');
    vi.spyOn(storageProtection, 'listRollingSnapshotBackups').mockRejectedValueOnce(
      new Error('rolling index unreadable')
    );

    const snapshot = await adapter.initialize({ allowSeedFresh: true });

    expect(snapshot.animals).toEqual([]);
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: expect.stringContaining('Rolling backup scan failed'),
      })
    );
    diagnostic.mockRestore();
    expect(kv.size).toBeGreaterThan(0);
  });

  it('falls back to the caller default and reports the row when a stored record is malformed JSON', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'dead-arm-json');
    const internals = adapter as unknown as {
      safeParseJson(raw: unknown, fallback: unknown, contextLabel: string): unknown;
    };
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    const parsed = internals.safeParseJson('{ not json', { safe: true }, 'animal row');

    expect(parsed).toEqual({ safe: true });
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('Auto-recovered malformed JSON in animal row'),
      })
    );
    diagnostic.mockRestore();
  });

  it('keeps the recovered snapshot in JSON mode and reports when the fresh SQLite rebuild fails', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'dead-arm-rebuild');
    const snapshot = makeEmptySnapshot();
    const internals = adapter as unknown as {
      tryRestoreIntoFreshSqliteDbLocked(target: WorkspaceSnapshot): Promise<boolean>;
      replaceSnapshotLocked(target: WorkspaceSnapshot, reason: string): Promise<void>;
    };
    internals.replaceSnapshotLocked = () =>
      Promise.reject(new Error('the rebuild write was refused'));
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    const rebuilt = await internals.tryRestoreIntoFreshSqliteDbLocked(snapshot);

    expect(rebuilt).toBe(false);
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('Fresh SQLite rebuild failed'),
      })
    );
    diagnostic.mockRestore();
  });

  it('rejects a database file written by a newer build instead of importing it', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'dead-arm-future');
    const internals = adapter as unknown as {
      SQL: {
        Database: new () => { run(sql: string): void; export(): Uint8Array; close(): void };
      };
    };
    const futureDb = new internals.SQL.Database();
    futureDb.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 1}`);
    const futureBytes = futureDb.export();
    futureDb.close();

    await expect(adapter.importRawSqliteBytes(futureBytes)).rejects.toThrow(
      new RegExp(`written by a newer version of the app \\(schema v${SQLITE_SCHEMA_VERSION + 1}`)
    );
  });

  it('surfaces an IndexedDB delete refusal from the clean rebuild instead of reporting success', async () => {
    const kv = installInMemoryIdb();
    const adapter = await bootEmpty(kv, 'dead-arm-clean');
    vi.spyOn(sqliteIdbPersistence, 'idbDelete').mockRejectedValueOnce(
      new Error('the browser refused the delete')
    );

    await expect(adapter.rebuildCleanDatabase()).rejects.toThrow('the browser refused the delete');
  });
});
