/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database adapter reports its lane, exports and imports its raw
 * bytes, drops the duplicate JSON mirror, and closes cleanly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lifecycle and byte-transfer methods of `src/storage/webSqliteAdapter.ts` against real sql.js
 * in memory with a stubbed IndexedDB.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installInMemoryIdb } from './support/inMemoryIdb';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { WebSqliteAdapter } from '../webSqliteAdapter';

let tabCounter = 0;

async function bootAdapter(): Promise<WebSqliteAdapter> {
  installInMemoryIdb();
  tabCounter += 1;
  const adapter = new WebSqliteAdapter(`lifecycle-tab-${tabCounter}`);
  await adapter.initialize({ lightweightPhotos: true });
  return adapter;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WebSqliteAdapter lifecycle', () => {
  it('reports the SQLite lane while open and the IndexedDB label after close', async () => {
    const adapter = await bootAdapter();
    expect(adapter.engineName).toBe('Local SQLite (WASM + IndexedDB)');
    expect(adapter.isEphemeralMode()).toBe(false);
    expect(adapter.getLoadedEpoch()).toBeGreaterThanOrEqual(0);
    expect(adapter.getNewerSchemaNotice()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
    expect(adapter.getWipedRecoveryContext()).toBeNull();

    adapter.close();
    expect(adapter.engineName).toBe('Local IndexedDB Store');

    adapter.close();
    expect(adapter.engineName).toBe('Local IndexedDB Store');
  });

  it('closes safely before any database has opened', () => {
    const adapter = new WebSqliteAdapter('never-opened');
    expect(() => adapter.close()).not.toThrow();
    expect(adapter.engineName).toBe('Local IndexedDB Store');
  });

  it('exports raw bytes and returns null after close', async () => {
    const adapter = await bootAdapter();
    await adapter.saveAnimal(makeAnimal('a-1'));

    const bytes = await adapter.exportRawSqliteBytes();
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes!.byteLength).toBeGreaterThan(0);

    adapter.close();
    await expect(adapter.exportRawSqliteBytes()).resolves.toBeNull();
  });

  it('imports exported bytes back into a fresh adapter', async () => {
    const source = await bootAdapter();
    await source.saveAnimal(makeAnimal('a-1', { name: 'Alpha' }));
    const bytes = await source.exportRawSqliteBytes();

    const target = await bootAdapter();
    await target.importRawSqliteBytes(bytes!);

    const snapshot = await target.loadSnapshot({ lightweightPhotos: true });
    expect(snapshot.animals.map((a) => a.id)).toContain('a-1');
    expect(snapshot.animals.find((a) => a.id === 'a-1')?.name).toBe('Alpha');
  });

  it('rejects malformed bytes and keeps the existing database usable', async () => {
    const adapter = await bootAdapter();
    await adapter.saveAnimal(makeAnimal('keep-me'));

    await expect(adapter.importRawSqliteBytes(new Uint8Array([1, 2, 3, 4]))).rejects.toThrow();

    const snapshot = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(snapshot.animals.map((a) => a.id)).toContain('keep-me');
  });

  it('drops the duplicate JSON mirror on request', async () => {
    const adapter = await bootAdapter();
    await adapter.saveAnimal(makeAnimal('a-1'));

    await expect(adapter.releaseDuplicateMirror()).resolves.toBeUndefined();
  });
});
