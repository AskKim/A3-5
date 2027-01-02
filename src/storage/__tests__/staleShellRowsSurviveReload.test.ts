/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Kim's workspace holds 23,988 rows. This suite writes them into the real
 * database, runs the stale-shell recovery that drops the old build caches, reopens the database the
 * way a reload does, and finds all 23,988 rows still there.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618, part A. A stale route chunk now marks the shell stale, asks the worker for a
 * fresh precache and reloads once. That path must never touch keeper data: the purge is filtered to
 * Workbox / precache caches, and the workspace lives in SQLite bytes behind the vault. SQLite is
 * real here; the vault is a fixture, as in `webSqliteAdapterResiduals`.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { purgePrecacheCaches } from '../pwaUpdateManager';
import { WebSqliteAdapter } from '../webSqliteAdapter';

/** Kim's workspace size, as the diagnostics page reported it. */
const ROWS = 23_988;

/** Minimal vault: a key/value map with the flush hook the adapter asks for. */
class FakeVault implements IStorageAdapter {
  readonly name = 'Test Vault';
  readonly map = new Map<string, Uint8Array | string>();

  get capabilities() {
    return {
      driver: 'memory' as const,
      isPersistent: true,
      supportsBinary: true,
      supportsTransactions: false,
      supportsFlush: true,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    };
  }

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {}
  async getItem(key: string): Promise<Uint8Array | string | null> {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: Uint8Array | string): Promise<void> {
    this.map.set(key, value instanceof Uint8Array ? new Uint8Array(value) : value);
  }
  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }
  async clear(): Promise<void> {
    this.map.clear();
  }
  async keys(): Promise<string[]> {
    return [...this.map.keys()];
  }
  async hasItem(key: string): Promise<boolean> {
    return this.map.has(key);
  }
  async getQuotaInfo(): Promise<{ bytesUsed: number }> {
    return { bytesUsed: 0 };
  }
  async flush(): Promise<void> {}
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the workspace survives the stale-shell reload (IMP-618 A)', () => {
  it('keeps all 23,988 rows after the old build caches are dropped and the page reopens', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const vault = new FakeVault();
    const animals = Array.from({ length: ROWS }, (_, index) => makeAnimal(`row-${index}`));

    const first = new WebSqliteAdapter('rows-before-reload', vault);
    await first.initialize();
    await first.replaceSnapshot(makeEmptySnapshot({ animals }));
    const before = await first.loadSnapshot();
    expect(before.animals).toHaveLength(ROWS);

    // The recovery path: only build output may go. The keeper's rows are not in Cache Storage.
    const deleted: string[] = [];
    vi.stubGlobal('location', { origin: 'https://askkim.github.io' });
    vi.stubGlobal('caches', {
      keys: async () => ['workbox-precache-v2', 'workbox-runtime-abc', 'pedigree-workspace-rows'],
      open: async () => ({ keys: async () => [], delete: async () => false }),
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    });
    const cleared = await purgePrecacheCaches();
    expect(cleared).toBe(2);
    expect(deleted).not.toContain('pedigree-workspace-rows');

    // The far side of the reload: a new adapter opens the same bytes. initialize() already
    // returns the snapshot read from the reopened database, so reuse it for the after check
    // instead of reading all 23,988 rows a second time.
    const second = new WebSqliteAdapter('rows-after-reload', vault);
    const reopened = await second.initialize();
    const after = reopened;

    expect(reopened.animals).toHaveLength(ROWS);
    expect(after.animals).toHaveLength(ROWS);
    const ids = new Set(after.animals.map((animal) => animal.id));
    expect(ids.size).toBe(ROWS);
    expect(ids.has('row-0')).toBe(true);
    expect(ids.has(`row-${ROWS - 1}`)).toBe(true);
  }, 120_000);
});
