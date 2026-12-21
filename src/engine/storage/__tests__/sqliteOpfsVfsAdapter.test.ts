/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * S1 acceptance tests: `probeOpfsSahPoolVfs()` answers false for an absent browser surface, false
 * for a throwing getter and true for a present one; `SqliteOpfsVfsAdapter` initializes against a
 * fake VFS with `clearOnInit: false` and round-trips entries; the probe-gated loader returns null
 * without importing the driver when the probe fails and only reaches the driver through its branch.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { probeOpfsSahPoolVfs } from '../opfsSahPoolProbe';
import {
  SqliteOpfsVfsAdapter,
  type SahPoolDatabaseLike,
  type SahPoolUtilLike,
  type Sqlite3PoolModuleLike,
} from '../sqliteOpfsVfsAdapter';
import { createSqliteOpfsVfsAdapterOnProbe } from '../sqliteOpfsVfsLoader';

function stubPresentSurface(): void {
  vi.stubGlobal('Worker', class WorkerStub {});
  vi.stubGlobal('navigator', { storage: { getDirectory: async () => ({}) } });
  vi.stubGlobal('FileSystemFileHandle', {
    prototype: { createSyncAccessHandle: async () => ({}) },
  });
}

function createFakePool(): { pool: SahPoolUtilLike; closed: { value: boolean } } {
  const rows = new Map<string, { value: Uint8Array; encoding: string }>();
  const closed = { value: false };
  class FakeDb implements SahPoolDatabaseLike {
    public exec(opts: {
      sql: string;
      bind?: unknown[];
      rowMode?: 'array';
      callback?: (row: unknown[]) => void;
    }): unknown {
      if (closed.value) throw new Error('database is closed');
      const { sql, bind = [], callback } = opts;
      if (sql.startsWith('CREATE TABLE')) return undefined;
      if (sql.startsWith('INSERT INTO kv_store')) {
        const key = String(bind[0]);
        const value = bind[1] instanceof Uint8Array ? bind[1] : new Uint8Array(bind[1] as ArrayLike<number>);
        rows.set(key, { value, encoding: String(bind[2]) });
        return undefined;
      }
      if (sql.startsWith('DELETE FROM kv_store WHERE key')) {
        rows.delete(String(bind[0]));
        return undefined;
      }
      if (sql.startsWith('DELETE FROM kv_store')) {
        rows.clear();
        return undefined;
      }
      if (sql.startsWith('SELECT encoding, value')) {
        const row = rows.get(String(bind[0]));
        if (row && callback) callback([row.encoding, row.value]);
        return undefined;
      }
      if (sql.startsWith('SELECT key FROM kv_store')) {
        for (const key of [...rows.keys()].sort()) callback?.([key]);
        return undefined;
      }
      if (sql.startsWith('SELECT 1 FROM kv_store')) {
        if (rows.has(String(bind[0]))) callback?.([1]);
        return undefined;
      }
      if (sql.startsWith('SELECT COALESCE(SUM')) {
        let total = 0;
        for (const [key, row] of rows) total += key.length + row.value.byteLength;
        callback?.([total]);
        return undefined;
      }
      throw new Error(`unexpected SQL: ${sql}`);
    }

    public close(): void {
      closed.value = true;
    }
  }
  return { pool: { OpfsSAHPoolDb: FakeDb }, closed };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('probeOpfsSahPoolVfs', () => {
  it('answers false when the required browser surface is absent', () => {
    vi.stubGlobal('Worker', undefined);
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('FileSystemFileHandle', undefined);
    expect(probeOpfsSahPoolVfs()).toBe(false);
  });

  it('answers false when a getter throws in a restricted browser', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    try {
      expect(probeOpfsSahPoolVfs()).toBe(false);
    } finally {
      if (original) Object.defineProperty(globalThis, 'navigator', original);
      else Reflect.deleteProperty(globalThis, 'navigator');
    }
  });

  it('answers true when worker, getDirectory and createSyncAccessHandle are present', () => {
    stubPresentSurface();
    expect(probeOpfsSahPoolVfs()).toBe(true);
  });
});

describe('SqliteOpfsVfsAdapter against a fake VFS', () => {
  it('initializes with clearOnInit false and round-trips entries', async () => {
    stubPresentSurface();
    const { pool, closed } = createFakePool();
    const install = vi.fn(async (_opts: { clearOnInit?: boolean }) => pool);
    const fakeSqlite3: Sqlite3PoolModuleLike = { installOpfsSAHPoolVfs: install };
    const adapter = new SqliteOpfsVfsAdapter({
      namespace: 's1_test',
      loadSqlite3: async () => fakeSqlite3,
    });

    await adapter.initialize();

    expect(install).toHaveBeenCalledTimes(1);
    expect(install.mock.calls[0]?.[0]).toMatchObject({ clearOnInit: false });
    expect(await adapter.isSupported()).toBe(true);
    expect(await adapter.getItem('missing')).toBeNull();

    await adapter.setItem('text-key', 'hello keeper');
    await adapter.setItem('bytes-key', new Uint8Array([1, 2, 3]));
    expect(await adapter.getItem('text-key')).toBe('hello keeper');
    expect(await adapter.getItem('bytes-key')).toEqual(new Uint8Array([1, 2, 3]));
    expect(await adapter.keys()).toEqual(['bytes-key', 'text-key']);
    expect(await adapter.hasItem('text-key')).toBe(true);

    const quota = await adapter.getQuotaInfo();
    expect(quota.bytesUsed).toBeGreaterThan(0);

    await adapter.removeItem('text-key');
    expect(await adapter.hasItem('text-key')).toBe(false);
    await adapter.clear();
    expect(await adapter.keys()).toEqual([]);

    await adapter.close();
    expect(closed.value).toBe(true);
  });

  it('refuses to initialize when the probe answers false', async () => {
    vi.stubGlobal('Worker', undefined);
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('FileSystemFileHandle', undefined);
    const install = vi.fn();
    const adapter = new SqliteOpfsVfsAdapter({
      loadSqlite3: async () => ({ installOpfsSAHPoolVfs: install }),
    });
    await expect(adapter.initialize()).rejects.toThrow('not supported');
    expect(install).not.toHaveBeenCalled();
  });
});

describe('createSqliteOpfsVfsAdapterOnProbe', () => {
  it('returns null without loading the driver when the probe fails', async () => {
    vi.stubGlobal('Worker', undefined);
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('FileSystemFileHandle', undefined);
    expect(await createSqliteOpfsVfsAdapterOnProbe({ namespace: 'probe_no' })).toBeNull();
  });

  it('returns an adapter inside the passing probe branch', async () => {
    stubPresentSurface();
    const { pool } = createFakePool();
    const adapter = await createSqliteOpfsVfsAdapterOnProbe({
      namespace: 'probe_yes',
      loadSqlite3: async () => ({ installOpfsSAHPoolVfs: async () => pool }),
    });
    expect(adapter).toBeInstanceOf(SqliteOpfsVfsAdapter);
    await adapter?.initialize();
    await adapter?.setItem('k', 'v');
    expect(await adapter?.getItem('k')).toBe('v');
  });
});
