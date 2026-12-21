/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A faster SQLite store that keeps the database in the browser's private file
 * system. It is never loaded unless the browser passes the fast-storage check and the app asks for
 * it by a lazy import; it keeps the same simple get/save/remove rules as every other store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Incremental OPFS SQLite driver (`@engine/storage/sqliteOpfsVfsAdapter.ts`, S1).
 * Implements the unchanged `IStorageAdapter` over `installOpfsSAHPoolVfs` from
 * `@sqlite.org/sqlite-wasm`, with `clearOnInit: false` so a failed or fresh open can never wipe an
 * existing pool. The package is loaded only inside `initialize()` through `await import()`; no
 * static import of the package or of this module is allowed (`verify:layers`, S5). The wasm binary
 * is served from `public/sqlite-wasm/sqlite3.wasm` with no CDN fallback, and its URL follows
 * `import.meta.env.BASE_URL` for subpath builds.
 *
 * The pool stores one SQLite database (`/<namespace>.sqlite`) with a single `kv_store` table:
 * `key TEXT PRIMARY KEY, value BLOB NOT NULL, encoding TEXT NOT NULL` (`utf8` or `binary`).
 * `close()` closes the database handle only; it never calls `removeVfs()` and never deletes the
 * pool directory. The driver is still unreachable from `createResilientStorageAdapter`; the probe
 * branch that can reach it lives in `sqliteOpfsVfsLoader.ts`.
 */
import { bytesToUtf8String, utf8StringToBytes } from '../binaryEncoding';
import type { IStorageAdapter, StorageCapabilities, StorageFilterOptions, StorageQuotaInfo } from './storageAdapter.interface';
import { filterAndSliceKeys } from './storageKeyFilter';
import { probeOpfsSahPoolVfs } from './opfsSahPoolProbe';

const DEFAULT_VFS_NAME = 'opfs-sahpool';
const DEFAULT_CAPACITY = 6;

/** Minimal shape of one sqlite3.oo1 database handle used here (real one comes from sqlite-wasm). */
export interface SahPoolDatabaseLike {
  exec(opts: {
    sql: string;
    bind?: unknown[];
    rowMode?: 'array';
    callback?: (row: unknown[]) => void;
  }): unknown;
  close(): void;
}

/** Minimal shape of the pool utility `installOpfsSAHPoolVfs()` resolves to. */
export interface SahPoolUtilLike {
  OpfsSAHPoolDb: new (filename: string) => SahPoolDatabaseLike;
}

/** Minimal shape of the sqlite3 module needed to install the pool VFS. */
export interface Sqlite3PoolModuleLike {
  installOpfsSAHPoolVfs(opts: {
    clearOnInit?: boolean;
    name?: string;
    directory?: string;
    initialCapacity?: number;
  }): Promise<SahPoolUtilLike>;
}

export interface SqliteOpfsVfsOptions {
  namespace?: string;
  initialCapacity?: number;
  /** Test hook: replaces the lazy `await import('@sqlite.org/sqlite-wasm')` loader. */
  loadSqlite3?: () => Promise<Sqlite3PoolModuleLike>;
  /** Optional override for the served wasm URL; defaults to `<base>sqlite-wasm/sqlite3.wasm`. */
  wasmUrl?: string;
}

function resolveWasmUrl(file: string): string {
  const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
  const base = env?.BASE_URL && env.BASE_URL.trim() !== '' ? env.BASE_URL : '/';
  return `${base.endsWith('/') ? base : `${base}/`}sqlite-wasm/${file}`;
}

export class SqliteOpfsVfsAdapter implements IStorageAdapter {
  public readonly name: string;
  public readonly capabilities: StorageCapabilities = {
    driver: 'opfs',
    isPersistent: true,
    supportsBinary: true,
    supportsTransactions: false,
    supportsFlush: false,
    supportsClose: true,
    supportsQuerying: false,
    supportsStreaming: false,
  };

  private readonly namespace: string;
  private readonly databaseName: string;
  private readonly initialCapacity: number;
  private readonly loadSqlite3?: () => Promise<Sqlite3PoolModuleLike>;
  private readonly wasmUrl?: string;
  private pool: SahPoolUtilLike | null = null;
  private db: SahPoolDatabaseLike | null = null;

  constructor(options: SqliteOpfsVfsOptions = {}) {
    this.namespace = (options.namespace || 'core_kv').replace(/[^a-zA-Z0-9_-]/g, '_');
    this.databaseName = `/${this.namespace}.sqlite`;
    this.initialCapacity = options.initialCapacity ?? DEFAULT_CAPACITY;
    this.loadSqlite3 = options.loadSqlite3;
    this.wasmUrl = options.wasmUrl;
    this.name = `opfs-sahpool:${this.namespace}`;
  }

  public async isSupported(): Promise<boolean> {
    return probeOpfsSahPoolVfs();
  }

  public async initialize(): Promise<void> {
    if (this.db) return;
    if (!probeOpfsSahPoolVfs()) {
      throw new Error('OPFS SAH-pool VFS is not supported in this runtime');
    }
    if (!this.pool) {
      const sqlite3 = await this.loadModule();
      this.pool = await sqlite3.installOpfsSAHPoolVfs({
        clearOnInit: false,
        name: DEFAULT_VFS_NAME,
        directory: `/${this.namespace}.sahpool`,
        initialCapacity: this.initialCapacity,
      });
    }
    const Database = this.pool.OpfsSAHPoolDb;
    this.db = new Database(this.databaseName);
    this.db.exec({
      sql: 'CREATE TABLE IF NOT EXISTS kv_store (key TEXT PRIMARY KEY, value BLOB NOT NULL, encoding TEXT NOT NULL)',
    });
  }

  /** Loads the sqlite-wasm module lazily; static imports of it are refused by verify:layers. */
  private async loadModule(): Promise<Sqlite3PoolModuleLike> {
    if (this.loadSqlite3) return this.loadSqlite3();
    const mod = await import('@sqlite.org/sqlite-wasm');
    const init = mod.default as unknown as (opts: {
      locateFile?: (file: string) => string;
    }) => Promise<Sqlite3PoolModuleLike>;
    const wasmUrl = this.wasmUrl;
    return init({ locateFile: (file) => wasmUrl ?? resolveWasmUrl(file) });
  }

  private requireDb(): SahPoolDatabaseLike {
    if (!this.db) throw new Error('OPFS SAH-pool VFS adapter is not initialized');
    return this.db;
  }

  public async getItem(key: string): Promise<Uint8Array | string | null> {
    let found: Uint8Array | string | null = null;
    this.requireDb().exec({
      sql: 'SELECT encoding, value FROM kv_store WHERE key = ?',
      bind: [key],
      rowMode: 'array',
      callback: (row) => {
        if (found !== null) return;
        const encoding = String(row[0]);
        const raw = row[1];
        const bytes =
          raw instanceof Uint8Array ? raw : new Uint8Array(raw as ArrayLike<number>);
        found = encoding === 'utf8' ? bytesToUtf8String(bytes) : bytes;
      },
    });
    return found;
  }

  public async setItem(key: string, value: Uint8Array | string): Promise<void> {
    const encoding = typeof value === 'string' ? 'utf8' : 'binary';
    const bytes = typeof value === 'string' ? utf8StringToBytes(value) : value;
    this.requireDb().exec({
      sql: 'INSERT INTO kv_store (key, value, encoding) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, encoding = excluded.encoding',
      bind: [key, bytes, encoding],
    });
  }

  public async removeItem(key: string): Promise<void> {
    this.requireDb().exec({ sql: 'DELETE FROM kv_store WHERE key = ?', bind: [key] });
  }

  public async clear(): Promise<void> {
    this.requireDb().exec({ sql: 'DELETE FROM kv_store' });
  }

  public async keys(filter?: StorageFilterOptions): Promise<string[]> {
    const all: string[] = [];
    this.requireDb().exec({
      sql: 'SELECT key FROM kv_store ORDER BY key',
      rowMode: 'array',
      callback: (row) => {
        all.push(String(row[0]));
      },
    });
    return filterAndSliceKeys(all, filter);
  }

  public async hasItem(key: string): Promise<boolean> {
    let found = false;
    this.requireDb().exec({
      sql: 'SELECT 1 FROM kv_store WHERE key = ? LIMIT 1',
      bind: [key],
      rowMode: 'array',
      callback: () => {
        found = true;
      },
    });
    return found;
  }

  public async getQuotaInfo(): Promise<StorageQuotaInfo> {
    let bytesUsed = 0;
    this.requireDb().exec({
      sql: 'SELECT COALESCE(SUM(LENGTH(key) + LENGTH(value)), 0) FROM kv_store',
      rowMode: 'array',
      callback: (row) => {
        bytesUsed = Number(row[0]) || 0;
      },
    });
    return { bytesUsed };
  }

  /** Closes the handle only; the pool directory is never removed here. */
  public async close(): Promise<void> {
    if (!this.db) return;
    this.db.close();
    this.db = null;
  }
}
