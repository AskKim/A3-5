/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real database file for the newer-schema tests, at whatever schema version the
 * test asks for — the same schema the app writes, with no rows.
 * PART 2 — FOR AI / DEVELOPERS: Shared fixture so the hydration test and the mounted-store test boot the
 * same file instead of two hand-built ones. Callers must mock `sql.js/dist/sql-wasm.wasm?url`.
 */

import path from 'node:path';
import initSqlJs from 'sql.js';
import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import { applySchemaMigrations } from '../../../storage/webSqliteSchema';
import { WebSqliteAdapter } from '../../../storage/webSqliteAdapter';
import { IDB_PRIMARY_KEY } from '../../../storage/sqliteIdbPersistence';

const WASM_PATH = path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm');

/** A complete, queryable database at `userVersion` — the schema the app writes, no rows. */
export async function makeSqliteBytes(userVersion: number): Promise<Uint8Array> {
  const SQL = await initSqlJs({ locateFile: () => WASM_PATH, useOldExtensionFunctions: false });
  const db = new SQL.Database();
  try {
    applySchemaMigrations(db);
    db.run(`PRAGMA user_version = ${userVersion};`);
    return db.export();
  } finally {
    db.close();
  }
}

/**
 * The exact stand-in the adapter accepts: one stored database under the primary key, swappable so a
 * later boot can read a different file.
 */
export function makeBackingStore(bytes: Uint8Array): {
  store: IStorageAdapter;
  setBytes: (next: Uint8Array) => void;
} {
  const items = new Map<string, Uint8Array | string>([[IDB_PRIMARY_KEY, bytes]]);
  const store = {
    name: 'TestBackingStore',
    capabilities: {
      driver: 'memory',
      isPersistent: false,
      supportsBinary: true,
      supportsTransactions: true,
      supportsFlush: false,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    },
    isSupported: async () => true,
    initialize: async () => {},
    getItem: async (key: string) => items.get(key) ?? null,
    setItem: async (key: string, value: Uint8Array | string) => {
      items.set(key, value);
    },
    removeItem: async (key: string) => {
      items.delete(key);
    },
    clear: async () => {
      items.clear();
    },
    keys: async () => [...items.keys()],
    hasItem: async (key: string) => items.has(key),
    getQuotaInfo: async () => ({ bytesUsed: 0, bytesAvailable: 0, quotaBytes: 0, percentageUsed: 0 }),
  } as IStorageAdapter;
  return {
    store,
    setBytes: (next) => {
      items.set(IDB_PRIMARY_KEY, next);
    },
  };
}

/** A real adapter, already booted from a database at `userVersion`. */
export async function bootAdapter(userVersion: number, tabId: string): Promise<WebSqliteAdapter> {
  const adapter = new WebSqliteAdapter(tabId, makeBackingStore(await makeSqliteBytes(userVersion)).store);
  await adapter.initialize({ lightweightPhotos: true });
  return adapter;
}
